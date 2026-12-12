// 測定・解析ツールのシミュレーション: iperf3、トラフィックジェネレータ (tgen)、パケットキャプチャ (Wireshark 風)。
// 結果は課題ごとに定義された「経路モデル」から計算する。実機の挙動の要点（TCP ウィンドウ/RTT、
// LAG のハッシュ、QoS の優先制御、輻輳、MTU）を再現することが目的で、数値は目安。
(function () {
  const NW = window.NW || (window.NW = {});

  // ---------------------------------------------------------------- 共通
  function num(s) {
    // 10M / 1.5G / 64K / 800k -> 値 (bit/s または byte)。単位なしはそのまま
    const m = String(s).trim().match(/^([\d.]+)\s*([kKmMgG]?)/);
    if (!m) return NaN;
    const mul = { '': 1, k: 1e3, K: 1024, m: 1e6, M: 1e6, g: 1e9, G: 1e9 }[m[2]];
    return parseFloat(m[1]) * mul;
  }
  function seeded(seed) { let x = seed % 2147483647; if (x <= 0) x += 2147483646; return () => (x = x * 16807 % 2147483647) / 2147483647; }
  function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function fmtBytes(b) {
    if (b >= 1024 ** 3) return (b / 1024 ** 3).toFixed(2) + ' GBytes';
    if (b >= 1024 ** 2) { const v = b / 1024 ** 2; return (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + ' MBytes'; }
    if (b >= 1024) return (b / 1024).toFixed(1) + ' KBytes';
    return b.toFixed(0) + ' Bytes';
  }
  function fmtRate(bps) {
    if (bps >= 1e9) return (bps / 1e9).toFixed(2) + ' Gbits/sec';
    if (bps >= 1e6) return (bps / 1e6).toFixed(1) + ' Mbits/sec';
    if (bps >= 1e3) return (bps / 1e3).toFixed(0) + ' Kbits/sec';
    return bps.toFixed(2) + ' bits/sec';
  }
  const pad = (s, n) => String(s).padStart(n);
  const padR = (s, n) => String(s).padEnd(n);

  // ---------------------------------------------------------------- iperf3
  // 機器定義: iperf: { ip: '10.1.10.50', targets: { '10.0.5.20': model | (sim, opts) => model } }
  // model: { mbps, rtt, loss, win, lag: {members, memberMbps, hash: 'l3'|'l4'}, pmtuBlackhole, mtu,
  //          server: '機器名' (iperf3 -s が必要), jitter, udpMbps, refuse: 'メッセージ' }
  function parseIperf(t) {
    const a = t.split(' ').slice(1);
    const o = { P: 1, t: 10, u: false, R: false };
    for (let i = 0; i < a.length; i++) {
      const k = a[i], v = a[i + 1];
      if (k === '-s' || k === '--server') o.server = true;
      else if (k === '-c' || k === '--client') { o.host = v; i++; }
      else if (k === '-p' || k === '--port') { o.port = +v; i++; }
      else if (k === '-P' || k === '--parallel') { o.P = Math.max(1, Math.min(32, parseInt(v) || 1)); i++; }
      else if (k === '-t' || k === '--time') { o.t = Math.max(1, Math.min(30, parseInt(v) || 10)); i++; }
      else if (k === '-u' || k === '--udp') o.u = true;
      else if (k === '-b' || k === '--bitrate' || k === '--bandwidth') { o.b = num(v); i++; }
      else if (k === '-R' || k === '--reverse') o.R = true;
      else if (k === '-w' || k === '--window') { o.w = num(v); i++; }
      else if (k === '-M' || k === '--set-mss') { o.M = parseInt(v); i++; }
      else if (k === '-l' || k === '--length') { o.l = num(v); i++; }
      else if (k === '-S' || k === '--tos') { o.tos = parseInt(v); i++; }
      else if (k === '-i' || k === '--interval') { i++; }
      else if (k === '-h' || k === '--help') o.help = true;
      else if (k === '-V' || k === '--verbose' || k === '-4' || k === '--forceflush') { /* 無視 */ }
      else o.bad = k;
    }
    return o;
  }
  const IPERF_HELP = `Usage: iperf3 [-s|-c host] [options]
  -c, --client <host>   クライアントとして host へ接続
  -s, --server          サーバとして待ち受け (port 5201)
  -t, --time <sec>      測定時間 (既定 10 秒、このシミュレータでは最大 30)
  -P, --parallel <n>    並列ストリーム数
  -R, --reverse         逆方向 (サーバ→クライアント) を測定
  -u, --udp             UDP で送信 (-b で送信レート指定、既定 1M)
  -b, --bitrate <n>[KMG] 送信レート (UDP)
  -w, --window <n>[KM]  TCP ウィンドウ (ソケットバッファ) サイズ
  -M, --set-mss <n>     TCP MSS を指定
  -l, --length <n>      送信バッファ長 (UDP では 1 データグラムのサイズ)
  -S, --tos <n>         IP TOS 値 (DSCP EF = 184)`;

  function iperf(sim, name, t) {
    const d = sim.dev[name].def;
    const conf = d.iperf || {};
    const o = parseIperf(t);
    if (o.help) return IPERF_HELP;
    if (o.bad) return `iperf3: invalid option -- '${o.bad}'\n` + IPERF_HELP;
    sim.iperfServers = sim.iperfServers || new Set();
    if (o.server) {
      sim.iperfServers.add(name);
      return `-----------------------------------------------------------\nServer listening on 5201 (test #1)\n-----------------------------------------------------------\n（サーバとして待ち受け中。クライアント側の機器タブから iperf3 -c で接続してください）`;
    }
    if (!o.host) return 'iperf3: parameter error - must either be a client (-c) or server (-s)\n\n' + IPERF_HELP;
    let m = (conf.targets || {})[o.host];
    if (typeof m === 'function') m = m(sim, o);
    if (!m) return `iperf3: error - unable to connect to server - server may have stopped running or use a different port, firewall issue, etc.: No route to host`;
    if (typeof m === 'string') return m;
    if (m.refuse) return m.refuse;
    if (m.server && !sim.iperfServers.has(m.server)) return `iperf3: error - unable to connect to server - server may have stopped running or use a different port, firewall issue, etc.: Connection refused\n（${m.server} で iperf3 -s を起動していません）`;
    sim.vars.iperfRuns = (sim.vars.iperfRuns || 0) + 1;
    const rnd = seeded(hashStr(t) + sim.vars.iperfRuns * 7919);
    const localIp = conf.ip || '10.0.0.10';
    const rtt = (m.rtt || 1) / 1000;
    const head = [`Connecting to host ${o.host}, port 5201`];
    if (o.R) head.push('Reverse mode, remote host ' + o.host + ' is sending');
    const ports = Array.from({ length: o.P }, (_, i) => 50400 + Math.floor(rnd() * 9000) + i);
    const ids = ports.map((_, i) => 5 + i * 2);
    ports.forEach((p, i) => head.push(`[${pad(ids[i], 3)}] local ${localIp} port ${p} connected to ${o.host} port 5201`));

    // ---- UDP
    if (o.u) {
      const b = o.b || 1e6;
      const len = o.l || 1448;
      const cap = (m.udpMbps || m.mbps) * 1e6 / o.P;
      const lines = [...head, '[ ID] Interval           Transfer     Bitrate         Total Datagrams'];
      const perSec = b / 8;
      for (let s = 0; s < o.t; s++) for (let i = 0; i < o.P; i++) {
        const tx = perSec * (0.995 + rnd() * 0.01);
        lines.push(`[${pad(ids[i], 3)}] ${pad(s.toFixed(2), 6)}-${(s + 1).toFixed(2).padEnd(6)} sec  ${pad(fmtBytes(tx), 12)}  ${pad(fmtRate(tx * 8), 15)}  ${Math.round(tx / len)}`);
      }
      const recvRate = Math.min(b, cap) * (1 - (m.loss || 0));
      const lossPct = Math.max(0, 1 - recvRate / b) * 100;
      const total = Math.round(b / 8 / len * o.t);
      const congested = b > cap;
      const jitter = (m.jitter || 0.05) + (congested ? (m.queueJitter || 2.5) * (0.7 + rnd() * 0.6) : rnd() * 0.05);
      lines.push('- - - - - - - - - - - - - - - - - - - - - - - - -', '[ ID] Interval           Transfer     Bitrate         Jitter    Lost/Total Datagrams');
      for (let i = 0; i < o.P; i++) {
        lines.push(`[${pad(ids[i], 3)}]   0.00-${o.t.toFixed(2)}  sec  ${pad(fmtBytes(b / 8 * o.t), 12)}  ${pad(fmtRate(b), 15)}  0.000 ms  0/${total} (0%)  sender`);
        const lost = Math.round(total * lossPct / 100);
        lines.push(`[${pad(ids[i], 3)}]   0.00-${(o.t + rtt).toFixed(2)}  sec  ${pad(fmtBytes(recvRate / 8 * o.t), 12)}  ${pad(fmtRate(recvRate), 15)}  ${jitter.toFixed(3)} ms  ${lost}/${total} (${lossPct < 0.01 ? 0 : lossPct.toFixed(lossPct < 1 ? 2 : 0)}%)  receiver`);
      }
      lines.push('', 'iperf Done.');
      return lines.join('\n');
    }

    // ---- TCP
    const mtu = m.mtu || 1500;
    const mssOs = o.M || m.mss || (mtu - 40);
    const blackhole = m.pmtuBlackhole && (mssOs + 40 > m.pmtuBlackhole);
    const win = o.w || m.win || 4 * 1024 * 1024;
    const perStreamWin = win * 8 / rtt;               // ウィンドウ / RTT
    const loss = m.loss || 0;
    const mathis = loss > 0 ? (mssOs * 8 / rtt) * (1.22 / Math.sqrt(loss)) : Infinity;
    const streamCap = Math.min(perStreamWin, mathis);
    // 経路の容量をストリームに配分（LAG はハッシュでメンバーに振り分け）
    let alloc;
    if (m.lag) {
      const members = Array.from({ length: m.lag.members }, () => []);
      ports.forEach((p, i) => {
        const h = m.lag.hash === 'l4' ? hashStr(localIp + o.host + p) : hashStr(localIp + o.host);
        members[h % m.lag.members].push(i);
      });
      alloc = new Array(o.P).fill(0);
      const memberCap = m.lag.memberMbps * 1e6;
      const totalCap = (m.mbps || m.lag.memberMbps * m.lag.members) * 1e6;
      members.forEach(list => { if (!list.length) return; const share = Math.min(memberCap, totalCap) / list.length; list.forEach(i => { alloc[i] = Math.min(share, streamCap); }); });
      sim.vars.lagMembersUsed = members.filter(l => l.length).length;
    } else {
      const cap = m.mbps * 1e6;
      // 窓で頭打ちのストリームの余りを他へ回す（max-min 公平）
      alloc = new Array(o.P).fill(0); let rest = cap; let open = [...Array(o.P).keys()];
      while (open.length) {
        const share = rest / open.length; const next = [];
        for (const i of open) { if (streamCap <= share) { alloc[i] = streamCap; rest -= streamCap; } else next.push(i); }
        if (next.length === open.length) { next.forEach(i => alloc[i] = share); break; }
        open = next;
      }
    }
    const congested = alloc.reduce((a, b) => a + b, 0) >= (m.mbps || 1e9) * 1e6 * 0.97;
    const lines = [...head];
    const showEach = o.P <= 4;
    lines.push(`[ ID] Interval           Transfer     Bitrate         ${o.R ? '' : 'Retr  Cwnd'}`.trimEnd());
    const tot = new Array(o.P).fill(0), retr = new Array(o.P).fill(0);
    for (let s = 0; s < o.t; s++) {
      let sum = 0, sumR = 0;
      for (let i = 0; i < o.P; i++) {
        let r = alloc[i] * (0.96 + rnd() * 0.06);
        if (s === 0) r *= 0.82;                        // スロースタート
        let rr = congested ? Math.round(rnd() * 6 * (m.retrScale || 1)) : (loss > 0 ? Math.round(rnd() * 3) : 0);
        if (blackhole) { r = s === 0 ? 14600 * 8 : 0; rr = s === 0 ? 0 : (s < 6 ? 1 : 0); }
        tot[i] += r / 8; retr[i] += rr; sum += r; sumR += rr;
        const cwnd = blackhole ? 2.83 * 1024 : Math.min(win, r / 8 * rtt * 1.15 + mssOs * 10);
        if (showEach) lines.push(`[${pad(ids[i], 3)}] ${pad(s.toFixed(2), 6)}-${(s + 1).toFixed(2).padEnd(6)} sec  ${pad(fmtBytes(r / 8), 12)}  ${pad(fmtRate(r), 15)}${o.R ? '' : `  ${pad(rr, 4)}   ${pad(fmtBytes(cwnd), 10)}`}`);
      }
      if (o.P > 1) lines.push(`[SUM] ${pad(s.toFixed(2), 6)}-${(s + 1).toFixed(2).padEnd(6)} sec  ${pad(fmtBytes(sum / 8), 12)}  ${pad(fmtRate(sum), 15)}${o.R ? '' : `  ${pad(sumR, 4)}`}`);
      if (o.P > 1 && showEach) lines.push('- - - - - - - - - - - - - - - - - - - - - - - - -');
    }
    if (!showEach) lines.splice(head.length + 1, 0, `（ストリーム数が多いため途中経過は [SUM] のみ表示）`);
    lines.push('- - - - - - - - - - - - - - - - - - - - - - - - -', '[ ID] Interval           Transfer     Bitrate         Retr');
    let sT = 0, sR = 0;
    for (let i = 0; i < o.P; i++) {
      sT += tot[i]; sR += retr[i];
      lines.push(`[${pad(ids[i], 3)}]   0.00-${o.t.toFixed(2)}  sec  ${pad(fmtBytes(tot[i]), 12)}  ${pad(fmtRate(tot[i] * 8 / o.t), 15)}  ${pad(retr[i], 4)}             sender`);
      lines.push(`[${pad(ids[i], 3)}]   0.00-${(o.t + rtt).toFixed(2)}  sec  ${pad(fmtBytes(tot[i] * 0.995), 12)}  ${pad(fmtRate(tot[i] * 0.995 * 8 / (o.t + rtt)), 15)}                  receiver`);
    }
    if (o.P > 1) {
      lines.push(`[SUM]   0.00-${o.t.toFixed(2)}  sec  ${pad(fmtBytes(sT), 12)}  ${pad(fmtRate(sT * 8 / o.t), 15)}  ${pad(sR, 4)}             sender`);
      lines.push(`[SUM]   0.00-${(o.t + rtt).toFixed(2)}  sec  ${pad(fmtBytes(sT * 0.995), 12)}  ${pad(fmtRate(sT * 0.995 * 8 / (o.t + rtt)), 15)}                  receiver`);
    }
    sim.vars.lastIperf = { host: o.host, P: o.P, mbps: sT * 8 / o.t / 1e6, udp: false, M: o.M, w: o.w, R: o.R };
    lines.push('', 'iperf Done.');
    return lines.join('\n');
  }

  // ---------------------------------------------------------------- トラフィックジェネレータ
  // 機器定義: tgen: { ports: '説明', path: (sim) => model }
  // model: { lineMbps, mbps (ボトルネック), latency (ms), queueMs, ppsLimit,
  //          qos: null | { classes: [{ name, match: s => bool, priority: Mbps(上限) } | { name, match, pct }] } }
  const DSCP = { ef: 46, af41: 34, af31: 26, af21: 18, af11: 10, cs6: 48, cs5: 40, cs3: 24, cs2: 16, cs1: 8, be: 0, default: 0, '0': 0 };
  const DSCP_NAME = Object.fromEntries(Object.entries(DSCP).filter(([k]) => !['be', '0', 'default'].includes(k)).map(([k, v]) => [v, k.toUpperCase()]));
  DSCP_NAME[0] = 'BE';
  const IMIX = 353.8; // 64:570:1518 = 7:4:1 の平均
  const TGEN_HELP = `tgen - トラフィックジェネレータ（ポート1: 送信 / ポート2: 受信、対向は構成図のとおり）
  tgen show                                  定義済みストリームの一覧
  tgen add <名前> rate=<N>M size=<バイト|imix> dscp=<ef|af41|af31|af21|cs3|be> [proto=udp|tcp]
  tgen del <名前> | tgen clear               ストリームの削除
  tgen run [duration=<秒>]                   全ストリームを同時に送信し、結果を表示
  tgen rfc2544 [sizes=64,128,256,512,1024,1280,1518] [loss=0]
                                             フレーム長ごとのスループット（損失 0% で通る最大レート）を測定
  ※ rate はフレーム（L2）ベース。size は Ethernet フレーム長（FCS 含む）`;

  function tgenStreams(sim, name) { sim.vars.tgen = sim.vars.tgen || {}; return (sim.vars.tgen[name] = sim.vars.tgen[name] || []); }
  function parseKv(parts) { const o = {}; for (const p of parts) { const [k, v] = p.split('='); if (v !== undefined) o[k] = v; } return o; }

  // 各ストリームの受信レート・遅延を計算（QoS: 完全優先 + 帯域比率、無ければ FIFO で比例配分）
  function tgenCompute(model, streams) {
    const cap = model.mbps;
    const res = streams.map(s => ({ s, offered: s.rate, rx: s.rate, lat: model.latency || 1, jit: 0.02, cls: '-' }));
    const totalOffered = streams.reduce((a, s) => a + s.rate, 0);
    // フレームレート上限 (pps)
    let ppsScale = 1;
    if (model.ppsLimit) {
      const pps = streams.reduce((a, s) => a + s.rate * 1e6 / ((s.size === 'imix' ? IMIX : s.size) * 8), 0);
      if (pps > model.ppsLimit) ppsScale = model.ppsLimit / pps;
    }
    const q = model.queueMs || 20;
    if (model.qos && model.qos.classes) {
      const classes = model.qos.classes.map(c => ({ ...c, members: c.match ? res.filter(r => c.match(r.s)) : [], offered: 0 }));
      const rest = res.filter(r => !classes.some(c => c.members.includes(r)));
      const dflt = classes.find(c => c.default) || classes[classes.length - 1];
      dflt.members.push(...rest);
      classes.forEach(c => { c.offered = c.members.reduce((a, r) => a + r.offered * ppsScale, 0); });
      let remain = cap;
      // 完全優先（ポリサー上限あり）
      for (const c of classes.filter(c => c.priority != null)) {
        const give = Math.min(c.offered, c.priority, remain);
        c.got = give; remain -= give; c.prio = true;
      }
      // 帯域比率（未使用分は他クラスへ再配分）
      let open = classes.filter(c => c.priority == null);
      const pctSum = () => open.reduce((a, c) => a + c.pct, 0);
      let pool = remain;
      while (open.length) {
        const ps = pctSum(); const next = [];
        for (const c of open) { const share = pool * c.pct / ps; if (c.offered <= share) { c.got = c.offered; } else next.push(c); }
        const used = open.filter(c => !next.includes(c)).reduce((a, c) => a + c.got, 0);
        if (next.length === open.length) { next.forEach(c => c.got = pool * c.pct / ps); break; }
        pool -= used; open = next;
      }
      for (const c of classes) {
        const ratio = c.offered ? c.got / c.offered : 1;
        const cong = ratio < 0.999;
        for (const r of c.members) {
          r.cls = c.name; r.rx = r.offered * ppsScale * ratio;
          r.lat = (model.latency || 1) + (c.prio ? 0.3 : cong ? q : (totalOffered > cap ? q * 0.15 : 0.2));
          r.jit = c.prio ? 0.05 : cong ? q * 0.25 : 0.1;
          if (c.prio && c.offered > c.priority) { r.lat = (model.latency || 1) + 0.3; r.jit = 0.08; }
        }
      }
    } else {
      const ratio = Math.min(1, cap / (totalOffered * ppsScale));
      for (const r of res) {
        r.rx = r.offered * ppsScale * ratio; r.cls = 'FIFO';
        const cong = totalOffered * ppsScale > cap * 0.98;
        r.lat = (model.latency || 1) + (cong ? q : totalOffered > cap * 0.8 ? q * 0.3 : 0.2);
        r.jit = cong ? q * 0.3 : 0.05;
      }
    }
    return res;
  }

  function tgen(sim, name, t) {
    const d = sim.dev[name].def;
    const parts = t.split(' ');
    const sub = parts[1] || 'help';
    const streams = tgenStreams(sim, name);
    if (sub === 'help' || sub === '-h' || sub === '--help') return TGEN_HELP;
    if (sub === 'show') {
      if (!streams.length) return 'ストリームは未定義です。tgen add で追加してください。';
      return 'Name         Rate      Size   DSCP   Proto\n' + streams.map(s => `${padR(s.name, 12)} ${pad(s.rate + 'M', 7)}   ${pad(s.size, 5)}  ${padR(s.dscpName, 5)}  ${s.proto}`).join('\n');
    }
    if (sub === 'clear') { streams.length = 0; return 'すべてのストリームを削除しました。'; }
    if (sub === 'del') { const i = streams.findIndex(s => s.name === parts[2]); if (i < 0) return `% ストリーム ${parts[2]} はありません`; streams.splice(i, 1); return `ストリーム ${parts[2]} を削除しました。`; }
    if (sub === 'add') {
      const nm = parts[2];
      if (!nm || nm.includes('=')) return '% 書式: tgen add <名前> rate=<N>M size=<バイト|imix> dscp=<ef|af31|be...>';
      const kv = parseKv(parts.slice(3));
      const rate = num(kv.rate || '1M') / 1e6;
      if (!(rate > 0)) return '% rate の指定が不正です（例: rate=20M）';
      const size = (kv.size || '512').toLowerCase() === 'imix' ? 'imix' : parseInt(kv.size || '512');
      if (size !== 'imix' && (size < 64 || size > 9216)) return '% size は 64〜9216 または imix';
      const dk = (kv.dscp || 'be').toLowerCase();
      const dscp = DSCP[dk] != null ? DSCP[dk] : parseInt(dk);
      if (isNaN(dscp)) return '% dscp の指定が不正です（ef / af41 / af31 / af21 / cs3 / be または数値）';
      const s = { name: nm, rate, size, dscp, dscpName: DSCP_NAME[dscp] || String(dscp), proto: (kv.proto || 'udp').toLowerCase() };
      const i = streams.findIndex(x => x.name === nm);
      if (i >= 0) streams[i] = s; else streams.push(s);
      return `ストリーム ${nm} を${i >= 0 ? '更新' : '追加'}しました: ${rate}Mbps, ${size}${size === 'imix' ? '' : 'B'}, DSCP ${s.dscpName}`;
    }
    const model = d.tgen && (typeof d.tgen.path === 'function' ? d.tgen.path(sim) : d.tgen.path);
    if (!model) return '% このラボでは送信先が定義されていません';
    if (sub === 'run') {
      if (!streams.length) return '% ストリームがありません。tgen add で追加してください。';
      const dur = parseInt(parseKv(parts.slice(2)).duration || '30');
      const res = tgenCompute(model, streams);
      sim.vars.tgenRuns = (sim.vars.tgenRuns || 0) + 1;
      sim.vars.lastTgen = res.map(r => ({ name: r.s.name, dscp: r.s.dscp, offered: r.offered, rx: r.rx, loss: r.offered ? (1 - r.rx / r.offered) * 100 : 0, lat: r.lat }));
      const rnd = seeded(hashStr(t) + sim.vars.tgenRuns);
      const rows = res.map(r => {
        const loss = r.offered ? Math.max(0, (1 - r.rx / r.offered) * 100) : 0;
        const lat = r.lat * (0.95 + rnd() * 0.1);
        return `${padR(r.s.name, 10)} ${padR(r.s.dscpName, 5)} ${pad(r.offered.toFixed(1), 8)} ${pad(r.rx.toFixed(1), 8)} ${pad(loss < 0.005 ? '0.00' : loss.toFixed(2), 7)} ${pad(lat.toFixed(2), 8)} ${pad((lat + r.jit * 3 + (loss > 0 ? model.queueMs || 20 : 0) * 0.4).toFixed(2), 8)} ${pad(r.jit.toFixed(2), 7)}  ${r.cls}`;
      });
      const tot = res.reduce((a, r) => a + r.offered, 0), totRx = res.reduce((a, r) => a + r.rx, 0);
      return `送信開始 (duration ${dur}s) ... 完了\n\nStream     DSCP  Tx Mbps  Rx Mbps  Loss %  Avg ms   Max ms   Jitter  Class\n${'-'.repeat(84)}\n${rows.join('\n')}\n${'-'.repeat(84)}\n合計       ${pad(tot.toFixed(1), 14)} ${pad(totRx.toFixed(1), 8)}\n（Class 列は対向機器のキュー分類。FIFO は QoS 未適用）`;
    }
    if (sub === 'rfc2544') {
      const kv = parseKv(parts.slice(2));
      const sizes = (kv.sizes || '64,128,256,512,1024,1280,1518').split(',').map(Number).filter(n => n >= 64);
      const line = model.lineMbps || 1000;
      sim.vars.rfc2544 = true;
      const rows = sizes.map(sz => {
        const linePps = line * 1e6 / ((sz + 20) * 8);           // プリアンブル+IFG 20B
        let pps = linePps;
        if (model.ppsLimit) pps = Math.min(pps, model.ppsLimit);
        pps = Math.min(pps, model.mbps * 1e6 / ((sz + 20) * 8));
        const mbps = pps * sz * 8 / 1e6;
        return `${pad(sz, 6)}  ${pad(Math.round(linePps).toLocaleString('en-US'), 12)}  ${pad(Math.round(pps).toLocaleString('en-US'), 12)}  ${pad(mbps.toFixed(1), 9)}  ${pad((pps / linePps * 100).toFixed(1), 7)}`;
      });
      return `RFC 2544 スループット試験（損失 ${kv.loss || 0}% 基準、各サイズ 60 秒 × 二分探索）\n\nFrame  理論最大 pps   結果 pps       Mbps(L2)  回線比 %\n${'-'.repeat(60)}\n${rows.join('\n')}`;
    }
    return TGEN_HELP;
  }

  // ---------------------------------------------------------------- パケット生成ヘルパー
  // パケット: { t, src, dst, proto, len, info, f: {フィールド: 値|値[]}, tree: [[見出し, [子...]], ...] }
  const W = {};
  function frame(o) {
    const len = o.len || 60;
    const f = { 'frame.len': len, 'eth.src': o.smac, 'eth.dst': o.dmac, 'eth.addr': [o.smac, o.dmac] };
    const tree = [[`Frame: ${len} bytes on wire (${len * 8} bits)`, [`Arrival Time: Dec 11, 2026 ${o.clock || ''}`, `Frame Length: ${len} bytes`]],
      [`Ethernet II, Src: ${o.smac}, Dst: ${o.dmac}`, [`Destination: ${o.dmac}`, `Source: ${o.smac}`, `Type: ${o.etype || 'IPv4 (0x0800)'}`]]];
    if (o.vlan) { f['vlan.id'] = o.vlan; tree.push([`802.1Q Virtual LAN, PRI: ${o.pcp || 0}, DEI: 0, ID: ${o.vlan}`, [`ID: ${o.vlan}`]]); }
    return { f, tree, len };
  }
  function ipLayer(base, o, proto, protoName) {
    const ttl = o.ttl || 64;
    const dscp = o.dscp || 0;
    Object.assign(base.f, { ip: 1, 'ip.src': o.src, 'ip.dst': o.dst, 'ip.addr': [o.src, o.dst], 'ip.ttl': ttl, 'ip.proto': proto, 'ip.len': base.len - 14, 'ip.flags.df': o.df ? 1 : 0, 'ip.dsfield.dscp': dscp });
    base.tree.push([`Internet Protocol Version 4, Src: ${o.src}, Dst: ${o.dst}`, [
      `Differentiated Services Field: DSCP ${dscp}${dscp && DSCP_NAME[dscp] ? ' (' + DSCP_NAME[dscp] + ')' : ''}`,
      `Total Length: ${base.len - 14}`, `Flags: ${o.df ? '0x2, Don\'t fragment' : '0x0'}`, `Time to Live: ${ttl}`, `Protocol: ${protoName} (${proto})`, `Source Address: ${o.src}`, `Destination Address: ${o.dst}`]]);
  }
  W.arp = (o) => {
    const req = o.op === 'request';
    const b = frame({ ...o, dmac: req ? 'ff:ff:ff:ff:ff:ff' : o.dmac, len: 60, etype: 'ARP (0x0806)' });
    Object.assign(b.f, { arp: 1, 'arp.opcode': req ? 1 : 2, 'arp.src.hw_mac': o.smac, 'arp.src.proto_ipv4': o.sip, 'arp.dst.proto_ipv4': o.tip });
    b.tree.push([`Address Resolution Protocol (${req ? 'request' : 'reply'})`, [`Opcode: ${req ? 'request (1)' : 'reply (2)'}`, `Sender MAC address: ${o.smac}`, `Sender IP address: ${o.sip}`, `Target MAC address: ${req ? '00:00:00:00:00:00' : o.dmac}`, `Target IP address: ${o.tip}`]]);
    return { ...b, src: o.smac, dst: req ? 'Broadcast' : o.dmac, proto: 'ARP', info: req ? `Who has ${o.tip}? Tell ${o.sip}` : `${o.sip} is at ${o.smac}`, t: o.t };
  };
  const DHCPT = { Discover: 1, Offer: 2, Request: 3, Decline: 4, ACK: 5, NAK: 6, Release: 7, Inform: 8 };
  W.dhcp = (o) => {
    const len = o.len || 342;
    const b = frame({ ...o, len });
    const client = ['Discover', 'Request', 'Release', 'Inform', 'Decline'].includes(o.type);
    const src = o.src || (client && !o.giaddr ? '0.0.0.0' : o.server || '0.0.0.0');
    const dst = o.dst || (client ? '255.255.255.255' : (o.giaddr && o.giaddr !== '0.0.0.0' ? o.giaddr : '255.255.255.255'));
    ipLayer(b, { ...o, src, dst, ttl: o.ttl || (client ? 128 : 64) }, 17, 'UDP');
    const sport = client && !o.relayed ? 68 : 67, dport = client ? 67 : (o.relayed ? 67 : 68);
    Object.assign(b.f, { udp: 1, 'udp.srcport': sport, 'udp.dstport': dport, 'udp.port': [sport, dport], dhcp: 1, bootp: 1, 'dhcp.option.dhcp': DHCPT[o.type], 'dhcp.ip.your': o.yiaddr || '0.0.0.0', 'dhcp.ip.relay': o.giaddr || '0.0.0.0', 'dhcp.hw.mac_addr': o.cmac, 'dhcp.id': o.xid });
    b.tree.push([`User Datagram Protocol, Src Port: ${sport}, Dst Port: ${dport}`, [`Source Port: ${sport}`, `Destination Port: ${dport}`]]);
    const opts = [`Option: (53) DHCP Message Type (${o.type})`];
    if (o.serverId) opts.push(`Option: (54) DHCP Server Identifier (${o.serverId})`);
    if (o.reqIp) opts.push(`Option: (50) Requested IP Address (${o.reqIp})`);
    if (o.lease) opts.push(`Option: (51) IP Address Lease Time (${o.lease})`);
    if (o.mask) opts.push(`Option: (1) Subnet Mask (${o.mask})`);
    if (o.router) { opts.push(`Option: (3) Router`, ); b.f['dhcp.option.router'] = o.router; opts[opts.length - 1] += ` (${o.router})`; }
    if (o.dns) { opts.push(`Option: (6) Domain Name Server (${[].concat(o.dns).join(', ')})`); b.f['dhcp.option.domain_name_server'] = [].concat(o.dns); }
    if (o.domain) opts.push(`Option: (15) Domain Name (${o.domain})`);
    if (client) opts.push('Option: (55) Parameter Request List', 'Option: (61) Client identifier');
    opts.push('Option: (255) End');
    b.tree.push([`Dynamic Host Configuration Protocol (${o.type})`, [`Message type: ${client ? 'Boot Request (1)' : 'Boot Reply (2)'}`, `Transaction ID: ${o.xid}`, `Client IP address: ${o.ciaddr || '0.0.0.0'}`, `Your (client) IP address: ${o.yiaddr || '0.0.0.0'}`, `Relay agent IP address: ${o.giaddr || '0.0.0.0'}`, `Client MAC address: ${o.cmac}`, ['Options', opts]]]);
    return { ...b, src, dst, proto: 'DHCP', info: `DHCP ${o.type} - Transaction ID ${o.xid}`, t: o.t };
  };
  W.dns = (o) => {
    const len = o.len || (o.response ? 120 : 76);
    const b = frame({ ...o, len });
    ipLayer(b, o, 17, 'UDP');
    const sport = o.response ? 53 : o.sport, dport = o.response ? o.sport : 53;
    const qtype = o.qtype || 'A';
    Object.assign(b.f, { udp: 1, 'udp.srcport': sport, 'udp.dstport': dport, 'udp.port': [sport, dport], dns: 1, 'dns.id': o.id, 'dns.qry.name': o.qname, 'dns.qry.type': qtype, 'dns.flags.response': o.response ? 1 : 0, 'dns.flags.rcode': o.rcode || 0 });
    if (o.answers) b.f['dns.a'] = o.answers;
    b.tree.push([`User Datagram Protocol, Src Port: ${sport}, Dst Port: ${dport}`, [`Source Port: ${sport}`, `Destination Port: ${dport}`]]);
    const rc = { 0: 'No error', 2: 'Server failure', 3: 'No such name', 5: 'Refused' }[o.rcode || 0];
    const kids = [`Transaction ID: 0x${o.id.toString(16).padStart(4, '0')}`, `Flags: ${o.response ? `0x8180 Standard query response, ${rc}` : '0x0100 Standard query'}`, ['Queries', [`${o.qname}: type ${qtype}, class IN`]]];
    if (o.answers && o.answers.length) kids.push(['Answers', o.answers.map(a => `${o.qname}: type ${qtype}, class IN, ${qtype === 'AAAA' ? 'aaaa' : 'addr'} ${a}${o.ttlAns != null ? ', TTL ' + o.ttlAns : ''}`)]);
    b.tree.push([`Domain Name System (${o.response ? 'response' : 'query'})`, kids]);
    const info = o.response ? `Standard query response 0x${o.id.toString(16).padStart(4, '0')}${o.rcode ? ' ' + rc : ''} ${qtype} ${o.qname}${(o.answers || []).map(a => ` ${qtype} ${a}`).join('')}` : `Standard query 0x${o.id.toString(16).padStart(4, '0')} ${qtype} ${o.qname}`;
    return { ...b, src: o.src, dst: o.dst, proto: 'DNS', info, t: o.t };
  };
  W.tcp = (o) => {
    const flags = o.flags || 'A';
    const hdr = 20 + (flags.includes('S') ? 12 : 12);
    const plen = o.plen || 0;
    const len = Math.max(60, 14 + 20 + hdr + plen);
    const b = frame({ ...o, len });
    ipLayer(b, o, 6, 'TCP');
    const F = { S: 'SYN', A: 'ACK', P: 'PSH', F: 'FIN', R: 'RST' };
    const fl = [...flags].map(c => F[c]).filter(Boolean);
    Object.assign(b.f, { tcp: 1, 'tcp.srcport': o.sport, 'tcp.dstport': o.dport, 'tcp.port': [o.sport, o.dport], 'tcp.seq': o.seq || 0, 'tcp.ack': o.ack || 0, 'tcp.len': plen, 'tcp.window_size': o.win || 64240,
      'tcp.flags.syn': flags.includes('S') ? 1 : 0, 'tcp.flags.ack': flags.includes('A') ? 1 : 0, 'tcp.flags.fin': flags.includes('F') ? 1 : 0, 'tcp.flags.reset': flags.includes('R') ? 1 : 0, 'tcp.flags.push': flags.includes('P') ? 1 : 0, 'tcp.stream': o.stream || 0 });
    if (o.mss) b.f['tcp.options.mss_val'] = o.mss;
    const kids = [`Source Port: ${o.sport}`, `Destination Port: ${o.dport}`, `[Stream index: ${o.stream || 0}]`, `[TCP Segment Len: ${plen}]`, `Sequence Number: ${o.seq || 0}    (relative sequence number)`, `Acknowledgment Number: ${o.ack || 0}    (relative ack number)`, `Flags: ${fl.join(', ')}`, `Window: ${o.win || 64240}`];
    if (o.mss) kids.push(['Options', [`Maximum segment size: ${o.mss} bytes`, ...(o.wscale != null ? [`Window scale: ${o.wscale}`] : []), 'SACK permitted']]);
    const an = [];
    if (o.analysis) {
      for (const a of [].concat(o.analysis)) {
        b.f['tcp.analysis.' + a] = 1; b.f['tcp.analysis.flags'] = 1;
        an.push({ retransmission: 'This frame is a (suspected) retransmission', duplicate_ack: 'This is a TCP duplicate ack', lost_segment: 'Previous segment(s) not captured', zero_window: 'TCP Zero Window', window_full: 'TCP window full', fast_retransmission: 'This frame is a (suspected) fast retransmission' }[a] || a);
      }
      kids.push(['[SEQ/ACK analysis]', ['[Expert Info (Note/Warning): ' + an.join(' / ') + ']']]);
    }
    if (o.rtt != null) kids.push(`[The RTT to ACK the segment was: ${o.rtt} seconds]`);
    b.tree.push([`Transmission Control Protocol, Src Port: ${o.sport}, Dst Port: ${o.dport}, Seq: ${o.seq || 0}${flags.includes('A') ? ', Ack: ' + (o.ack || 0) : ''}, Len: ${plen}`, kids]);
    let proto = 'TCP';
    if (o.app === 'tls' && plen) { b.f.tls = 1; proto = 'TLSv1.3'; b.tree.push(['Transport Layer Security', [o.appInfo || 'TLSv1.3 Record Layer: Application Data Protocol: Hypertext Transfer Protocol']]); }
    if (o.app === 'http' && plen) { b.f.http = 1; proto = 'HTTP'; b.tree.push(['Hypertext Transfer Protocol', [o.appInfo || '']]); }
    const pre = an.length ? `[${{ retransmission: 'TCP Retransmission', duplicate_ack: 'TCP Dup ACK', lost_segment: 'TCP Previous segment not captured', zero_window: 'TCP ZeroWindow', fast_retransmission: 'TCP Fast Retransmission', window_full: 'TCP Window Full' }[[].concat(o.analysis)[0]]}] ` : '';
    const info = o.appInfo && proto !== 'TCP' ? pre + o.appInfo : `${pre}${o.sport} → ${o.dport} [${fl.join(', ')}] Seq=${o.seq || 0}${flags.includes('A') ? ' Ack=' + (o.ack || 0) : ''} Win=${o.win || 64240} Len=${plen}${o.mss ? ' MSS=' + o.mss : ''}${o.wscale != null ? ' WS=' + 2 ** o.wscale : ''}`;
    return { ...b, src: o.src, dst: o.dst, proto, info, t: o.t };
  };
  W.icmp = (o) => {
    const len = o.len || 98;
    const b = frame({ ...o, len });
    ipLayer(b, o, 1, 'ICMP');
    const names = { '8/0': 'Echo (ping) request', '0/0': 'Echo (ping) reply', '3/4': 'Destination unreachable (Fragmentation needed)', '3/1': 'Destination unreachable (Host unreachable)', '3/3': 'Destination unreachable (Port unreachable)', '3/13': 'Destination unreachable (Communication administratively filtered)', '11/0': 'Time-to-live exceeded (Time to live exceeded in transit)', '5/1': 'Redirect (Redirect for host)' };
    const k = `${o.type}/${o.code || 0}`;
    Object.assign(b.f, { icmp: 1, 'icmp.type': o.type, 'icmp.code': o.code || 0 });
    const kids = [`Type: ${o.type}`, `Code: ${o.code || 0}`];
    if (o.type === 8 || o.type === 0) kids.push(`Identifier (BE): ${o.id || 1}`, `Sequence Number (BE): ${o.seq || 1}`);
    if (o.mtu) { kids.push(`MTU of next hop: ${o.mtu}`); b.f['icmp.mtu'] = o.mtu; }
    b.tree.push([`Internet Control Message Protocol`, kids]);
    const info = (names[k] || `Type ${o.type}`) + (o.type === 8 || o.type === 0 ? `  id=0x${(o.id || 1).toString(16).padStart(4, '0')}, seq=${o.seq || 1}, ttl=${o.ttl || 64}${o.noReply ? ' (no response found!)' : ''}` : '') + (o.mtu ? ` (MTU ${o.mtu})` : '');
    return { ...b, src: o.src, dst: o.dst, proto: 'ICMP', info, t: o.t };
  };
  W.ospf = (o) => {
    const isHello = (o.msg || 'hello') === 'hello';
    const len = o.len || (isHello ? 94 : 66);
    const b = frame({ ...o, dmac: o.dmac || '01:00:5e:00:00:05', len });
    ipLayer(b, { ...o, dst: o.dst || '224.0.0.5', ttl: 1, dscp: 48 }, 89, 'OSPF');
    const MT = { hello: 1, dbd: 2, lsr: 3, lsu: 4, lsack: 5 };
    Object.assign(b.f, { ospf: 1, 'ospf.msg': MT[o.msg || 'hello'], 'ospf.srcrouter': o.rid, 'ospf.area_id': o.area || '0.0.0.0' });
    const hdr = [`Version: 2`, `Message Type: ${{ hello: 'Hello Packet (1)', dbd: 'DB Description (2)', lsr: 'LS Request (3)', lsu: 'LS Update (4)', lsack: 'LS Acknowledge (5)' }[o.msg || 'hello']}`, `Source OSPF Router: ${o.rid}`, `Area ID: ${o.area || '0.0.0.0'}${o.area === '0.0.0.0' || !o.area ? ' (Backbone)' : ''}`, `Auth Type: ${o.auth || 'Null (0)'}`];
    const tree = [['OSPF Header', hdr]];
    if (isHello) {
      Object.assign(b.f, { 'ospf.hello.hello_interval': o.hello || 10, 'ospf.hello.router_dead_interval': o.dead || 40, 'ospf.hello.network_mask': o.mask || '255.255.255.252', 'ospf.hello.active_neighbor': o.nbrs || [] });
      tree.push(['OSPF Hello Packet', [`Network Mask: ${o.mask || '255.255.255.252'}`, `Hello Interval [sec]: ${o.hello || 10}`, `Router Priority: ${o.prio != null ? o.prio : 1}`, `Router Dead Interval [sec]: ${o.dead || 40}`, `Designated Router: ${o.dr || '0.0.0.0'}`, `Backup Designated Router: ${o.bdr || '0.0.0.0'}`, ...(o.nbrs || []).map(n => `Active Neighbor: ${n}`)]]);
    } else if (o.msg === 'dbd') {
      b.f['ospf.db.interface_mtu'] = o.mtu;
      tree.push(['OSPF DB Description', [`Interface MTU: ${o.mtu}`, `DB Description: ${o.dbflags || '0x07 (I, M, MS)'}`, `DD Sequence: ${o.ddseq || 1}`]]);
    }
    b.tree.push(['Open Shortest Path First', tree]);
    const info = isHello ? 'Hello Packet' : { dbd: 'DB Description', lsr: 'LS Request', lsu: 'LS Update', lsack: 'LS Acknowledge' }[o.msg];
    return { ...b, src: o.src, dst: o.dst || '224.0.0.5', proto: 'OSPF', info, t: o.t };
  };
  W.udp = (o) => {
    const len = o.len || 214;
    const b = frame({ ...o, len });
    ipLayer(b, o, 17, 'UDP');
    Object.assign(b.f, { udp: 1, 'udp.srcport': o.sport, 'udp.dstport': o.dport, 'udp.port': [o.sport, o.dport] });
    b.tree.push([`User Datagram Protocol, Src Port: ${o.sport}, Dst Port: ${o.dport}`, [`Source Port: ${o.sport}`, `Destination Port: ${o.dport}`, `Length: ${len - 34}`]]);
    let proto = o.protoName || 'UDP';
    if (o.rtp) { Object.assign(b.f, { rtp: 1, 'rtp.seq': o.rtp.seq, 'rtp.ssrc': o.rtp.ssrc }); proto = 'RTP'; b.tree.push(['Real-Time Transport Protocol', [`Payload type: ITU-T G.711 PCMU (0)`, `Sequence number: ${o.rtp.seq}`, `Timestamp: ${o.rtp.ts}`, `Synchronization Source identifier: 0x${o.rtp.ssrc}`]]); }
    if (o.syslog) { b.f.syslog = 1; proto = 'Syslog'; b.tree.push(['Syslog message', [o.syslog]]); }
    if (o.ntp) { b.f.ntp = 1; proto = 'NTP'; b.tree.push(['Network Time Protocol', o.ntp]); }
    return { ...b, src: o.src, dst: o.dst, proto, info: o.info || `${o.sport} → ${o.dport} Len=${len - 42}`, t: o.t };
  };
  W.raw = (o) => { const b = frame(o); Object.assign(b.f, o.fields || {}); b.tree.push(...(o.tree || [])); return { ...b, src: o.src, dst: o.dst, proto: o.proto, info: o.info, t: o.t }; };

  // ---------------------------------------------------------------- 表示フィルタ
  // 対応: フィールド存在 / == != > < >= <= / contains / && || ! and or not / 括弧 / CIDR (ip.addr==10.0.0.0/24)
  function tokenize(s) {
    const re = /\s*(\(|\)|&&|\|\||!=|==|>=|<=|>|<|!|"[^"]*"|[A-Za-z0-9_.:\/-]+)/y;
    const out = []; let m; re.lastIndex = 0;
    while (re.lastIndex < s.length) {
      const before = re.lastIndex;
      m = re.exec(s);
      if (!m) { if (/^\s*$/.test(s.slice(before))) break; throw new Error(`"${s.slice(before).trim()}" を解釈できません`); }
      out.push(m[1]);
    }
    return out;
  }
  function ipToInt(ip) { const p = ip.split('.').map(Number); return p.length === 4 && p.every(x => x >= 0 && x <= 255) ? ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3] : null; }
  function cmpVal(a, op, b) {
    if (a == null) return false;
    const sa = String(a).toLowerCase(), sb = String(b).toLowerCase().replace(/^"|"$/g, '');
    if (op === 'contains') return sa.includes(sb);
    if (/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(sb) && (op === '==' || op === '!=')) {
      const [net, len] = sb.split('/'); const ai = ipToInt(sa), ni = ipToInt(net);
      if (ai == null) return false;
      const mask = len == 0 ? 0 : (~0 << (32 - len)) >>> 0;
      const r = ((ai & mask) >>> 0) === ((ni & mask) >>> 0);
      return op === '==' ? r : !r;
    }
    const na = Number(sa), nb = Number(sb.startsWith('0x') ? parseInt(sb, 16) : sb);
    const numeric = !isNaN(na) && !isNaN(nb) && sa !== '' && sb !== '';
    const A = numeric ? na : sa, B = numeric ? nb : sb;
    switch (op) { case '==': return A === B; case '!=': return A !== B; case '>': return A > B; case '<': return A < B; case '>=': return A >= B; case '<=': return A <= B; }
    return false;
  }
  const ALIAS = { bootp: 'dhcp', 'ip.port': 'tcp.port' };
  function compileFilter(src) {
    src = (src || '').trim();
    if (!src) return () => true;
    const toks = tokenize(src); let i = 0;
    const peek = () => toks[i], take = () => toks[i++];
    function expr() { let l = andE(); while (peek() === '||' || (peek() || '').toLowerCase() === 'or') { take(); const r = andE(); const L = l; l = p => L(p) || r(p); } return l; }
    function andE() { let l = notE(); while (peek() === '&&' || (peek() || '').toLowerCase() === 'and') { take(); const r = notE(); const L = l; l = p => L(p) && r(p); } return l; }
    function notE() {
      if (peek() === '!' || (peek() || '').toLowerCase() === 'not') { take(); const e = notE(); return p => !e(p); }
      if (peek() === '(') { take(); const e = expr(); if (take() !== ')') throw new Error('括弧が閉じていません'); return e; }
      return cmp();
    }
    function cmp() {
      let field = take();
      if (!field || /^[()&|!=<>]/.test(field)) throw new Error('フィールド名が必要です');
      field = ALIAS[field.toLowerCase()] || field.toLowerCase();
      if (!/^[a-z][a-z0-9_.]*$/.test(field)) throw new Error(`"${field}" はフィールド名ではありません`);
      let op = peek();
      if (op && (op.toLowerCase() === 'eq')) op = '==';
      if (op && ['==', '!=', '>', '<', '>=', '<=', 'contains', 'eq', 'ne'].includes(op.toLowerCase())) {
        take(); const opn = { eq: '==', ne: '!=' }[op.toLowerCase()] || op.toLowerCase();
        const val = take(); if (val == null) throw new Error('比較する値がありません');
        return p => { const v = p.f[field]; if (v === undefined) return opn === '!=' ? false : false; return [].concat(v).some(x => cmpVal(x, opn, val)); };
      }
      return p => p.f[field] !== undefined && p.f[field] !== 0 && p.f[field] !== '0' ? true : (p.f[field] === 0 && !/\.flags\.|analysis/.test(field) && !/^(ospf|dns)\./.test(field) ? true : false);
    }
    const fn = expr();
    if (i < toks.length) throw new Error(`"${toks[i]}" の位置で構文エラー`);
    return fn;
  }

  NW.tools = { iperf, tgen, tgenCompute, W, compileFilter, fmtRate };
})();
