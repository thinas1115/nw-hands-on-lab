// ランダム出題の計算ドリル
(function () {
  const { ip2n, n2ip } = ACL;
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[R(0, a.length - 1)];
  const mask = p => p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
  const ipEq = (a, b) => ip2n(a.trim()) === ip2n(b);
  const randIp = () => {
    const f = pick([10, 172, 192]);
    if (f === 10) return n2ip(((10 << 24) | (R(0, 255) << 16) | (R(0, 255) << 8) | R(0, 255)) >>> 0);
    if (f === 172) return n2ip(((172 << 24) | (R(16, 31) << 16) | (R(0, 255) << 8) | R(0, 255)) >>> 0);
    return n2ip(((192 << 24) | (168 << 16) | (R(0, 255) << 8) | R(0, 255)) >>> 0);
  };
  const drills = [];
  // ---- 解説用ヘルパ（問題の数値を使って手順を組み立てる） ----
  const oct = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const bin8 = v => v.toString(2).padStart(8, '0');
  const ord = i => `第${i + 1}オクテット`;
  const steps = (title, arr) => `<div class="steps-title">${title}</div><ol class="steps">${arr.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const c = t => `<code>${t}</code>`;
  // /p のマスクがどう決まるか（区切りのあるオクテットに注目）
  function maskSteps(p) {
    const m = mask(p), oi = Math.floor((p - 1) / 8), bits = p - 8 * oi, mo = oct(m)[oi];
    const full = oi > 0 ? `${ord(0)}〜${ord(oi - 1)}はすべて 1（255）、` : '';
    return { oi, mo, blk: 256 - mo, text: `/${p} は先頭 ${p} bit が 1。${full}${ord(oi)}は上位 ${bits} bit が 1 → ${c(bin8(mo))} = ${mo}。マスクは ${c(n2ip(m))}` };
  }
  function addrRange(spec) {
    if (spec.any) return 'any（すべて）';
    if (!spec.wc) return `host ${n2ip(spec.addr)}`;
    return `${n2ip(spec.addr)} 〜 ${n2ip((spec.addr | spec.wc) >>> 0)}`;
  }

  drills.push({ id: 'subnet', name: 'サブネット計算', desc: 'IP/プレフィックスからネットワーク・ブロードキャスト・ホスト範囲を求める', gen() {
    const ip = randIp(), p = R(17, 30), m = mask(p), n = ip2n(ip);
    const net = (n & m) >>> 0, bc = (net | (~m >>> 0)) >>> 0;
    return {
      q: `<code>${ip}/${p}</code> について答えてください。` + `<div class="drill-fig">${subnetFig(ip, p, false)}</div>`,
      fields: [
        { label: 'サブネットマスク', answer: n2ip(m), eq: ipEq },
        { label: 'ネットワークアドレス', answer: n2ip(net), eq: ipEq },
        { label: 'ブロードキャスト', answer: n2ip(bc), eq: ipEq },
        { label: '最初のホスト', answer: n2ip(net + 1), eq: ipEq },
        { label: '最後のホスト', answer: n2ip(bc - 1), eq: ipEq },
        { label: '使用可能ホスト数', answer: String(2 ** (32 - p) - 2) },
      ],
      explain: (() => {
        const ms = maskSteps(p), v = oct(n)[ms.oi], q = Math.floor(v / ms.blk), no = q * ms.blk;
        return `<div class="drill-fig">${subnetFig(ip, p, true)}</div>` + steps('計算手順', [
          ms.text,
          ms.blk === 1 ? `${ord(ms.oi)}まではすべてネットワーク部。ホスト部は${ord(ms.oi + 1)}以降（256 アドレス単位）`
            : `ブロックサイズ = 256 − ${ms.mo} = <b>${ms.blk}</b>。${ord(ms.oi)}は ${ms.blk} 刻みで区切られる（0, ${ms.blk}, ${ms.blk * 2}, …）`,
          `${ord(ms.oi)}の値 ${v} ÷ ${ms.blk} = ${q} 余り ${v % ms.blk} → 直前の境界は ${q} × ${ms.blk} = <b>${no}</b>`,
          `ネットワークアドレス = ${ord(ms.oi)}を ${no}、それより後ろを 0 にする → ${c(n2ip(net))}`,
          `ブロードキャスト = 次の境界 ${no + ms.blk} − 1 = ${no + ms.blk - 1}、それより後ろを 255 にする → ${c(n2ip(bc))}`,
          `ホスト範囲 = ネットワーク + 1 〜 ブロードキャスト − 1 → ${c(n2ip(net + 1))} 〜 ${c(n2ip(bc - 1))}`,
          `ホスト数 = 2^(32 − ${p}) − 2 = ${2 ** (32 - p)} − 2 = <b>${2 ** (32 - p) - 2}</b>（ネットワークとブロードキャストの 2 つは端末に使えない）`,
        ]);
      })(),
      alt: (() => {
        const ms = maskSteps(p), edge = 8 * (ms.oi + 1), diff = edge - p, blk = 2 ** diff, v = oct(n)[ms.oi], no = Math.floor(v / blk) * blk;
        return steps('別解（暗算向け: オクテット境界との差）', [
          `/${p} を、すぐ後ろのオクテット境界 /${edge} と比べる: ${edge} − ${p} = ${diff} → 2^${diff} = <b>${blk}</b> がブロックサイズ（${ord(ms.oi)}の刻み）。マスクの${ord(ms.oi)}は 256 − ${blk} = ${256 - blk}`,
          `${ord(ms.oi)}の ${v} 以下で ${blk} の倍数のうち最大のもの = <b>${no}</b> がネットワーク、${no} + ${blk} − 1 = <b>${no + blk - 1}</b> がブロードキャストの${ord(ms.oi)}`,
          `ホスト数は 2^(32 − ${p}) − 2 = <b>${2 ** (32 - p) - 2}</b>。覚え方: /24 = 254、1 bit 短くなるごとに倍（/23 = 510、/22 = 1022）、1 bit 長くなるごとに半分（/25 = 126、/26 = 62）`,
        ]);
      })(),
    };
  } });

  drills.push({ id: 'hosts', name: '必要ホスト数 → プレフィックス', desc: '要件のホスト数（＋将来分）を収容できる最小のサブネットを選ぶ', gen() {
    const need = pick([R(3, 14), R(15, 62), R(63, 250), R(251, 1000), R(1001, 4000)]);
    let p = 30; while (2 ** (32 - p) - 2 < need) p--;
    return {
      q: `ホストが <b>${need} 台</b>（GW・機器アドレス込み）必要なセグメントを、最小のサブネットで設計します。`,
      fields: [
        { label: 'プレフィックス長', answer: '/' + p, eq: (a, b) => a.replace(/\s|\//g, '') === b.slice(1) },
        { label: 'サブネットマスク', answer: n2ip(mask(p)), eq: ipEq },
        { label: '使用可能ホスト数', answer: String(2 ** (32 - p) - 2) },
      ],
      explain: (() => {
        const h = 32 - p, ms = maskSteps(p);
        const tries = [];
        if (h - 1 >= 2) tries.push(`ホスト部 ${h - 1} bit: 2^${h - 1} − 2 = ${2 ** (h - 1) - 2} → ${need} 台に<b>足りない</b>`);
        tries.push(`ホスト部 ${h} bit: 2^${h} − 2 = ${2 ** h - 2} → ${need} 台を<b>収容できる</b>`);
        return steps('計算手順', [
          `使えるアドレス数は 2^(ホスト部 bit 数) − 2（ネットワークとブロードキャストを除く）。これが ${need} 以上になる最小のホスト部を探す`,
          ...tries,
          `プレフィックス長 = 32 − ${h} = <b>/${p}</b>`,
          ms.text,
        ]) + '<div class="small">実務では将来の増設分（30〜50% 程度）を見込んで、1段大きいサブネットにすることも多いです。</div>';
      })(),
      alt: (() => {
        const tbl = [[30, 2], [29, 6], [28, 14], [27, 30], [26, 62], [25, 126], [24, 254], [23, 510], [22, 1022], [21, 2046], [20, 4094]];
        const row = tbl.map(([pp, hh]) => pp === p ? `<b>/${pp} = ${hh}</b>` : `/${pp} = ${hh}`).join('、');
        return steps('別解（暗算向け: /24 = 254 を基準にする）', [
          `よく使う値を覚えておく: ${row}`,
          `${need} 台以上を収容できる最小の行を探す → <b>/${p}</b>（${2 ** (32 - p) - 2} 台）`,
          `考え方: /24（254 台）から 1 bit 短くするごとに 2 倍、1 bit 長くするごとに半分。「必要数 + 2 以上の 2 のべき乗」を探しても同じ（${need} + 2 = ${need + 2} → 2^${32 - p} = ${2 ** (32 - p)}）`,
        ]);
      })(),
    };
  } });

  drills.push({ id: 'wildcard', name: 'ワイルドカードマスク', desc: 'ACL / OSPF network 文に書くワイルドカードを求める', gen() {
    const p = R(16, 30), m = mask(p), base = (ip2n(randIp()) & m) >>> 0, wc = (~m) >>> 0;
    const asRange = Math.random() < 0.5;
    return {
      q: asRange ? `<code>${n2ip(base)}</code> 〜 <code>${n2ip((base | wc) >>> 0)}</code> の範囲に一致する ACL 指定（アドレス＋ワイルドカード）は？`
        : `<code>${n2ip(base)}/${p}</code> を ACL で指定するときのワイルドカードマスクは？`,
      fields: asRange ? [
        { label: 'アドレス', answer: n2ip(base), eq: ipEq },
        { label: 'ワイルドカード', answer: n2ip(wc), eq: ipEq },
      ] : [{ label: 'ワイルドカード', answer: n2ip(wc), eq: ipEq }],
      explain: (() => {
        const mo = oct(m), wo = oct(wc);
        const first = asRange ? [
          `範囲のアドレス数 = ${n2ip((base | wc) >>> 0)} − ${n2ip(base)} + 1 = ${wc + 1} 個 = 2^${32 - p} → 下位 ${32 - p} bit が「何でもよい」= /${p} 相当`,
          `アドレスには範囲の先頭 ${c(n2ip(base))} を書く（/${p} の境界に乗っていることを確認）`,
          `/${p} のマスクは ${c(n2ip(m))}`,
        ] : [`/${p} のマスクは ${c(n2ip(m))}`];
        return steps('計算手順', [
          ...first,
          `ワイルドカード = 255.255.255.255 − マスク。オクテットごとに ${mo.map((x, i) => `255 − ${x} = ${wo[i]}`).join('、')}`,
          `答え: ${c(n2ip(wc))}（0 のビットは「一致必須」、1 のビットは「何でもよい」）`,
        ]);
      })(),
      alt: (() => {
        const ms = maskSteps(p), edge = 8 * (ms.oi + 1), blk = 2 ** (edge - p);
        return steps('別解（暗算向け: ブロックサイズ − 1）', [
          `/${p} のブロックサイズは ${edge} − ${p} = ${edge - p} → 2^${edge - p} = ${blk}（${ord(ms.oi)}）`,
          `ワイルドカードの${ord(ms.oi)} = ブロックサイズ − 1 = <b>${blk - 1}</b>。それより前のオクテットは 0、後ろは 255`,
          `→ ${c(n2ip(wc))}。範囲で考えると「先頭アドレス + ワイルドカード = 最後のアドレス」になる`,
        ]);
      })(),
    };
  } });

  drills.push({ id: 'summary', name: '経路集約', desc: '連続したネットワーク群を1本の集約経路にまとめる', gen() {
    const cnt = pick([2, 4, 8]), p = R(22, 26), blk = 2 ** (32 - p);
    const sp = p - Math.log2(cnt), sm = mask(sp);
    const base = (ip2n(randIp()) & sm) >>> 0;
    const nets = []; for (let k = 0; k < cnt; k++) nets.push(`${n2ip(base + k * blk)}/${p}`);
    return {
      q: `次のネットワークを過不足なく 1 本に集約してください。<pre>${nets.join('\n')}</pre>`,
      fields: [
        { label: '集約ネットワーク', answer: n2ip(base), eq: ipEq },
        { label: 'プレフィックス長', answer: '/' + sp, eq: (a, b) => a.replace(/\s|\//g, '') === b.slice(1) },
      ],
      explain: (() => {
        const k = Math.log2(cnt), keep = sp - 16;
        const rows = []; for (let j = 0; j < cnt; j++) {
          const n = base + j * blk, o = oct(n), bits = bin8(o[2]) + bin8(o[3]);
          const fmt = bits.split('').map((ch, i) => (i === 8 ? ' ' : '') + (i < keep ? `<u>${ch}</u>` : ch)).join('');
          rows.push(`${o[0]}.${o[1]}.${fmt}   (${n2ip(n)}/${p})`);
        }
        return steps('計算手順', [
          `${cnt} 個 = 2^${k} 個のネットワークなので、元の /${p} より ${k} bit 短い <b>/${sp}</b> が候補`,
          `${ord(2)}・${ord(3)}を 2 進で並べる。下線の先頭 ${sp} bit（${ord(2)}の上位 ${keep} bit まで）が全ネットワークで共通:<pre class="bits">${rows.join('\n')}</pre>`,
          `共通部分を残して後ろを 0 にする → ${c(n2ip(base))}/${sp}`,
          `過不足の確認: /${sp} は 2^(32 − ${sp}) = ${2 ** (32 - sp)} アドレス = /${p}（${blk} アドレス）× ${cnt} 個とちょうど同じ。先頭が /${sp} の境界に乗っているので余分な範囲を含まない`,
        ]);
      })(),
      alt: (() => {
        const total = cnt * blk, unitOct = total >= 256 ? 2 : 3, unit = total >= 256 ? total / 256 : total;
        const o = oct(base)[unitOct];
        return steps('別解（暗算向け: 個数とブロック境界）', [
          `集約後のプレフィックス = ${p} − log2(${cnt}) = ${p} − ${Math.log2(cnt)} = <b>/${sp}</b>（個数が 2 のべき乗であることが前提）`,
          `集約後の大きさは ${cnt} × ${blk} = ${total} アドレス = ${ord(unitOct)}で <b>${unit}</b> 刻み`,
          `先頭ネットワークの${ord(unitOct)} ${o} が ${unit} で割り切れるか確認: ${o} ÷ ${unit} = ${o / unit} → 割り切れるので <b>${c(n2ip(base) + '/' + sp)}</b> で過不足なし（割り切れない場合は 1 本にまとめると余分な範囲を含む）`,
        ]);
      })(),
    };
  } });

  drills.push({ id: 'lpm', name: '最長一致によるルーティング', desc: 'ルーティングテーブルと宛先から、使われる経路（ネクストホップ）を判断する', gen() {
    const a = R(1, 200), b = R(0, 200);
    const routes = [
      { pfx: '0.0.0.0/0', nh: '203.0.113.1', ad: 1, src: 'S*' },
      { pfx: `10.${a}.0.0/16`, nh: '10.0.12.2', ad: 110, src: 'O' },
      { pfx: `10.${a}.${b}.0/24`, nh: '10.0.13.3', ad: 110, src: 'O IA' },
      { pfx: `10.${a}.${b}.128/25`, nh: '10.0.14.4', ad: 20, src: 'B' },
      { pfx: `10.${a}.${b}.192/26`, nh: 'Null0', ad: 1, src: 'S' },
      { pfx: `10.${a}.${b + 1 > 255 ? 0 : b + 1}.0/24`, nh: '10.0.15.5', ad: 1, src: 'S' },
    ];
    const dst = pick([`10.${a}.${b}.${R(1, 127)}`, `10.${a}.${b}.${R(129, 191)}`, `10.${a}.${b}.${R(193, 254)}`, `10.${a}.${R(0, 255)}.${R(1, 254)}`, `10.${(a + 7) % 255}.${b}.5`, `10.${a}.${b + 1 > 255 ? 0 : b + 1}.${R(1, 254)}`]);
    const dn = ip2n(dst);
    let best = null;
    for (const r of routes) { const [n, p] = r.pfx.split('/'); if (((dn ^ ip2n(n)) & mask(+p)) === 0 && (!best || +p > +best.pfx.split('/')[1])) best = r; }
    const table = routes.map(r => `${r.src.padEnd(5)} ${r.pfx.padEnd(18)} [${r.ad}/0] via ${r.nh}`).join('\n');
    return {
      q: `ルータのルーティングテーブルが次のとき、宛先 <code>${dst}</code> のパケットはどこへ転送されますか？<pre>${table}</pre>`,
      fields: [{ label: 'ネクストホップ', answer: best.nh, options: [...new Set(routes.map(r => r.nh))], eq: (a, b) => a === b }],
      explain: (() => {
        const lines = routes.map(r => {
          const [n, p] = r.pfx.split('/'); const masked = n2ip((dn & mask(+p)) >>> 0);
          const ok = masked === n;
          return `${c(r.pfx)}: 宛先を /${p} でマスク → ${masked} ${ok ? '= 一致 ✔' : `≠ ${n}（不一致）`}`;
        });
        return steps('判断手順', [
          `各経路について、宛先 ${c(dst)} をその経路のプレフィックス長でマスクし、ネットワークアドレスと一致するかを見る:<ul>${lines.map(x => `<li>${x}</li>`).join('')}</ul>`,
          `一致した経路のうち、プレフィックスが最も長い ${c(best.pfx)} を使う（<b>最長一致</b>）→ ネクストホップ <b>${best.nh}</b>${best.nh === 'Null0' ? '（Null0 なので破棄される）' : ''}`,
          `AD（[ ] 内の左の数字）は、同じプレフィックス長の経路が複数のルーティングソースから来たときにだけ比べる。ここでは使わない`,
        ]);
      })(),
      alt: (() => {
        const sorted = routes.slice().sort((x, y) => +y.pfx.split('/')[1] - +x.pfx.split('/')[1]);
        const rng = r => { const [n, pp] = r.pfx.split('/'); const nn = ip2n(n); return `${n2ip(nn)} 〜 ${n2ip((nn | (~mask(+pp) >>> 0)) >>> 0)}`; };
        const hit = sorted.find(r => r === best);
        return steps('別解（長い経路から順に「範囲」で見る）', [
          `経路をプレフィックスの長い順に並べ、それぞれのアドレス範囲に直す:<ul>${sorted.map(r => `<li>${c(r.pfx)}: ${rng(r)}${r === hit ? ' ← 最初に宛先を含む' : ''}</li>`).join('')}</ul>`,
          `上から見て最初に ${c(dst)} を含む経路が答え → <b>${best.nh}</b>。長い順に見ているので、最初に見つかったものが最長一致になる`,
        ]);
      })(),
    };
  } });

  drills.push({ id: 'acl', name: 'ACL の評価', desc: 'ACL の上から順に評価し、パケットの許可/拒否と一致行を判断する', gen() {
    const s = R(10, 40), sv = R(100, 120);
    const acl = [
      `10 permit tcp 10.${s}.0.0 0.0.255.255 host 10.${sv}.0.10 eq 443`,
      `20 deny   tcp 10.${s}.8.0 0.0.7.255 10.${sv}.0.0 0.0.255.255 eq 22`,
      `30 permit udp any host 10.${sv}.0.53 eq 53`,
      `40 permit tcp 10.${s}.0.0 0.0.15.255 10.${sv}.0.0 0.0.0.255 range 20 23`,
      `50 deny   ip 10.${s}.0.0 0.0.255.255 10.${sv}.0.0 0.0.255.255`,
      `60 permit icmp any any`,
    ];
    const pkts = [
      { proto: 'tcp', src: `10.${s}.${R(8, 15)}.${R(1, 254)}`, dst: `10.${sv}.0.${R(1, 254)}`, dport: 22 },
      { proto: 'tcp', src: `10.${s}.${R(0, 7)}.${R(1, 254)}`, dst: `10.${sv}.0.${R(1, 254)}`, dport: 22 },
      { proto: 'tcp', src: `10.${s}.${R(16, 255)}.${R(1, 254)}`, dst: `10.${sv}.0.10`, dport: 443 },
      { proto: 'udp', src: `10.${R(50, 90)}.1.1`, dst: `10.${sv}.0.53`, dport: 53 },
      { proto: 'tcp', src: `10.${s}.${R(0, 30)}.${R(1, 254)}`, dst: `10.${sv}.${R(0, 2)}.20`, dport: pick([21, 23, 80]) },
      { proto: 'icmp', src: `10.${s}.1.1`, dst: `10.${sv}.0.10` },
      { proto: 'udp', src: `10.${R(50, 90)}.1.1`, dst: `10.${sv}.0.54`, dport: 53 },
    ];
    const pk = pick(pkts);
    const r = ACL.evaluate(ACL.parse(acl.join('\n')), pk);
    const lineAns = r.index < 0 ? '暗黙のdeny' : String(acl[r.index].split(' ')[0]);
    return {
      q: `次の ACL がインバウンドに適用されています。<pre>${acl.join('\n')}</pre>パケット: <code>${pk.proto.toUpperCase()} ${pk.src} → ${pk.dst}${pk.dport ? ' dport ' + pk.dport : ''}</code>`,
      fields: [
        { label: '結果', answer: r.action, options: ['permit', 'deny'], eq: (a, b) => a === b },
        { label: '一致する行', answer: lineAns, options: ['10', '20', '30', '40', '50', '60', '暗黙のdeny'], eq: (a, b) => a === b },
      ],
      explain: (() => {
        const entries = ACL.parse(acl.join('\n'));
        const sN = ip2n(pk.src), dN = ip2n(pk.dst);
        const why = [];
        for (let k = 0; k < entries.length; k++) {
          const e = entries[k];
          let reason = null;
          if (e.proto !== 'ip' && e.proto !== pk.proto) reason = `プロトコルが ${e.proto} ではない（パケットは ${pk.proto}）`;
          else if (!(e.src.any || ((sN ^ e.src.addr) & ~e.src.wc) === 0)) reason = `送信元 ${pk.src} が ${addrRange(e.src)} の範囲外`;
          else if (!(e.dst.any || ((dN ^ e.dst.addr) & ~e.dst.wc) === 0)) reason = `宛先 ${pk.dst} が ${addrRange(e.dst)} の範囲外`;
          else if ((e.proto === 'tcp' || e.proto === 'udp') && e.dport) {
            const d = e.dport, okp = d.op === 'eq' ? pk.dport === d.p : d.op === 'range' ? pk.dport >= d.p && pk.dport <= d.p2 : true;
            if (!okp) reason = `宛先ポート ${pk.dport} が ${d.op === 'range' ? `range ${d.p}-${d.p2}` : `${d.op} ${d.p}`} に一致しない`;
          }
          const seq = acl[k].split(' ')[0];
          if (reason) why.push(`行 ${seq}: ${reason} → 次の行へ`);
          else { why.push(`行 ${seq}: プロトコル・送信元（${addrRange(e.src)}）・宛先（${addrRange(e.dst)}）・ポートがすべて一致 → <b>${e.action}</b>。ここで評価終了`); break; }
        }
        if (r.index < 0) why.push('どの行にも一致しないので、末尾の<b>暗黙の deny</b> で破棄');
        return steps('評価手順（上から順に、最初に一致した行で決まる）', why)
          + '<div class="small">ワイルドカードの範囲は「アドレス 〜 アドレス + ワイルドカード」で求められます（例: 10.20.8.0 0.0.7.255 → 10.20.8.0 〜 10.20.15.255）。</div>';
      })(),
      alt: (() => {
        const entries = ACL.parse(acl.join('\n'));
        const rows = entries.map((e, k) => `${acl[k].split(' ')[0]}: ${e.proto} ${addrRange(e.src)} → ${addrRange(e.dst)}${e.dport ? (e.dport.op === 'range' ? ` port ${e.dport.p}-${e.dport.p2}` : ` port ${e.dport.p}`) : ''} → ${e.action}`);
        const cand = entries.map((e, k) => (e.proto === 'ip' || e.proto === pk.proto) ? acl[k].split(' ')[0] : null).filter(Boolean);
        return steps('別解（先にワイルドカードを範囲に直し、プロトコルで候補を絞る）', [
          `各行を「範囲」に書き直す:<ul>${rows.map(x => `<li>${x}</li>`).join('')}</ul>`,
          `パケットは ${pk.proto.toUpperCase()} なので、候補は行 ${cand.join(', ')}（ip はすべてのプロトコルに一致）`,
          `候補を上から順に、送信元 → 宛先 → ポートの順で照合し、最初に一致した行で決まる → <b>${r.index < 0 ? '暗黙の deny' : '行 ' + lineAns + ' で ' + r.action}</b>`,
        ]);
      })(),
    };
  } });

  // ---- 光の区間図と dBm 目盛り（optloss 用。ans=true で解説用に値を書き込む） ----
  const FONT = "font-family=\"'Segoe UI','Hiragino Sans','Noto Sans JP',Meiryo,sans-serif\"";
  const tx_ = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 12}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.bold ? ' font-weight="700"' : ''} fill="${o.fill || '#1e293b'}">${s}</text>`;
  const svgBox = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" style="max-width:100%;height:auto;display:block" ${FONT}><rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;
  // ---- サブネットの図（subnet 用。ans=true で解説用に bit 値とブロックを書き込む） ----
  function subnetFig(ip, p, ans) {
    const n = ip2n(ip), o = oct(n), X = 40, U = 20, bx = X + U * p, H = !ans ? 124 : p % 8 ? 256 : 164;
    let b = '';
    for (let i = 0; i < 32; i++) {
      const net = i < p, x = X + U * i;
      b += `<rect x="${x}" y="40" width="${U}" height="28" fill="${net ? '#dbeafe' : '#fff'}" stroke="${net ? '#93c5fd' : '#cbd5e1'}"/>`;
      if (ans) b += `<text x="${x + U / 2}" y="59" font-size="12" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" fill="#1e293b">${(n >>> (31 - i)) & 1}</text>`;
    }
    for (let k = 0; k <= 4; k++) b += `<line x1="${X + 160 * k}" y1="36" x2="${X + 160 * k}" y2="72" stroke="#475569" stroke-width="1.5"/>`;
    for (let k = 0; k < 4; k++) b += tx_(X + 160 * k + 80, 30, String(o[k]), { anchor: 'middle', bold: true, size: 14 });
    b += `<line x1="${bx}" y1="34" x2="${bx}" y2="80" stroke="#2563eb" stroke-width="2.5"/>` + tx_(bx, 94, `/${p}`, { anchor: 'middle', bold: true, size: 13, fill: '#1d4ed8' });
    const br = (x1, x2, s, anchor) => `<path d="M${x1 + 1},76 v6 H${x2 - 1} v-6" fill="none" stroke="#94a3b8"/>` + tx_(anchor === 'end' ? x2 : (x1 + x2) / 2, 114, s, { anchor: anchor || 'middle', size: 12, fill: '#334155' });
    b += br(X, bx, `ネットワーク部（先頭 ${p} bit）`) + br(bx, X + 640, `ホスト部（残り ${32 - p} bit）`, 'end');
    if (ans) {
      const oi = Math.floor((p - 1) / 8), blk = 2 ** (8 * (oi + 1) - p), v = o[oi], no = Math.floor(v / blk) * blk, S = 2.5;
      if (blk > 1) {
        const lx = t => X + t * S, ly = 196;
        b += tx_(X, 146, `第${oi + 1}オクテット（0〜255）を ${blk} 刻みのブロックに分け、値 ${v} が入るブロックを探す`, { size: 12.5, bold: true });
        b += `<rect x="${lx(no)}" y="${ly - 12}" width="${blk * S}" height="24" fill="#dbeafe" stroke="#2563eb"/>`;
        b += `<line x1="${lx(0)}" y1="${ly}" x2="${lx(256)}" y2="${ly}" stroke="#64748b" stroke-width="1.5"/>`;
        if (256 / blk <= 32) for (let t = 0; t <= 256; t += blk) b += `<line x1="${lx(t)}" y1="${ly - 6}" x2="${lx(t)}" y2="${ly + 6}" stroke="#64748b"/>`;
        else b += [0, 256].map(t => `<line x1="${lx(t)}" y1="${ly - 6}" x2="${lx(t)}" y2="${ly + 6}" stroke="#64748b"/>`).join('');
        b += tx_(lx(0) - 6, ly + 4, '0', { anchor: 'end', size: 11, fill: '#64748b' }) + tx_(lx(256) + 6, ly + 4, '256', { size: 11, fill: '#64748b' });
        b += `<path d="M${lx(v + 0.5) - 5},${ly - 22} h10 l-5,8 z" fill="#1e293b"/>` + tx_(lx(v + 0.5), ly - 26, `${v}`, { anchor: 'middle', bold: true, size: 12 });
        b += tx_(lx(no) - 2, ly + 28, `${no}`, { anchor: 'end', size: 12, bold: true, fill: '#1d4ed8' }) + tx_(lx(no + blk) + 2, ly + 28, `${no + blk - 1}`, { size: 12, bold: true, fill: '#1d4ed8' });
        b += tx_(X, 244, `ネットワーク = ${no}（ブロックの先頭）、ブロードキャスト = ${no + blk - 1}（ブロックの最後）`, { size: 12, fill: '#334155' });
      } else {
        b += tx_(X, 146, `/${p} はオクテットの境界。第${oi + 1}オクテットまでがネットワーク部、それより後ろが 0〜255 のホスト部`, { size: 12.5, bold: true });
      }
    }
    return svgBox(720, H, b);
  }
  const optDefs = `<defs><marker id="opt-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#ea580c"/></marker><marker id="opt-ahg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#94a3b8"/></marker><marker id="opt-ab" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1d4ed8"/></marker></defs>`;
  function optPath(o, ans) {
    const sw = (x, name, port) => `<rect x="${x}" y="34" width="150" height="74" rx="6" fill="#f1f5f9" stroke="#64748b"/>${tx_(x + 75, 26, name, { anchor: 'middle', bold: true, size: 13 })}`
      + `<rect x="${port === 'tx' ? x + 104 : x + 4}" y="58" width="42" height="26" rx="2" fill="#cbd5e1" stroke="#475569"/>${tx_(port === 'tx' ? x + 125 : x + 25, 75, 'SFP', { anchor: 'middle', size: 10 })}`
      + tx_(port === 'tx' ? x + 50 : x + 100, 66, port === 'tx' ? 'Tx（送信）' : 'Rx（受信）', { anchor: 'middle', bold: true, size: 12 })
      + tx_(port === 'tx' ? x + 50 : x + 100, 84, `${port === 'tx' ? o.tx : o.rx} dBm`, { anchor: 'middle', bold: true, size: 13, fill: '#1d4ed8' });
    const conn = x => `<rect x="${x - 6}" y="65" width="12" height="12" rx="2" fill="#2563eb" stroke="#1e3a8a"/>`;
    const pp = x => `<rect x="${x - 14}" y="56" width="28" height="30" rx="3" fill="#e2e8f0" stroke="#64748b"/>${conn(x)}`;
    const lossTxt = ans ? `区間の損失 = Tx − Rx = ${o.tx} − (${o.rx}) = <tspan fill="#b91c1c">${o.loss.toFixed(1)} dB</tspan>` : '区間の損失 = Tx − Rx = <tspan fill="#b91c1c">? dB</tspan>（これを求める）';
    return svgBox(720, 214, `${optDefs}
      ${sw(20, 'A 側スイッチ', 'tx')}${sw(550, 'B 側スイッチ', 'rx')}
      <line x1="170" y1="71" x2="527" y2="71" stroke="#ea580c" stroke-width="3" marker-end="url(#opt-ah)"/>
      ${conn(184)}${pp(262)}${pp(458)}${conn(536)}
      ${tx_(178, 104, 'コネクタ', { anchor: 'start', size: 10.5, fill: '#475569' })}${tx_(262, 104, 'パッチパネル', { anchor: 'middle', size: 10.5, fill: '#475569' })}
      ${tx_(360, 62, 'ファイバ（光の向き A → B）', { anchor: 'middle', size: 11.5, fill: '#c2410c', bold: true })}
      ${tx_(458, 104, 'パッチパネル', { anchor: 'middle', size: 10.5, fill: '#475569' })}${tx_(542, 104, 'コネクタ', { anchor: 'end', size: 10.5, fill: '#475569' })}
      <line x1="544" y1="124" x2="176" y2="124" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 3" marker-end="url(#opt-ahg)"/>
      ${tx_(360, 140, '反対向き（B の Tx → A の Rx）は別の 1 本。今回は見ない', { anchor: 'middle', size: 10.5, fill: '#64748b' })}
      <path d="M125,154 v10 H595 v-10" fill="none" stroke="#1d4ed8" stroke-width="1.5"/>
      ${tx_(360, 184, lossTxt, { anchor: 'middle', size: 14, bold: true })}
      ${tx_(360, 204, '光はコネクタ・パッチパネル・ファイバを通るたびに少しずつ弱くなる。その合計が「区間の損失」', { anchor: 'middle', size: 11, fill: '#475569' })}`);
  }
  function optScale(o, ans) {
    const lo = -20, X = v => 50 + (v / lo) * 620, y = ans ? 132 : 54;
    const zone = (a, b, fill, stroke, label) => `<rect x="${X(a)}" y="${y - 14}" width="${X(b) - X(a)}" height="28" fill="${fill}"/>${tx_((X(a) + X(b)) / 2, y + 4, label, { anchor: 'middle', size: 12, bold: true, fill: stroke })}`;
    const ticks = [...Array(11)].map((_, i) => -2 * i).map(v => `<line x1="${X(v)}" y1="${y + 14}" x2="${X(v)}" y2="${y + 19}" stroke="#64748b"/>${tx_(X(v), y + 31, v, { anchor: 'middle', size: 10.5, fill: '#475569' })}`).join('');
    const thr = (v, label, anchor) => `<line x1="${X(v)}" y1="${y - 20}" x2="${X(v)}" y2="${y + 14}" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 2"/>${tx_(X(v) + (anchor === 'end' ? -4 : 4), y + 50, `${label} ${v}`, { anchor, size: 11.5, bold: true })}`;
    let marks = '';
    if (ans) {
      const zc = o.judge === '正常' ? '#15803d' : o.judge === 'Warn' ? '#a16207' : '#b91c1c';
      marks = `<path d="M${X(o.tx)},${y - 15} l-6,-9 h12 z" fill="#475569"/>${tx_(X(o.tx), y - 30, `Tx ${o.tx}`, { anchor: X(o.tx) < 90 ? 'start' : 'middle', size: 11.5, bold: true, fill: '#475569' })}
        <path d="M${X(o.rx)},${y - 15} l-7,-11 h14 z" fill="${zc}"/>${tx_(X(o.rx), y - 50, `Rx ${o.rx} → ${o.judge}`, { anchor: X(o.rx) > 600 ? 'end' : 'middle', size: 12.5, bold: true, fill: zc })}
        <line x1="${X(o.tx)}" y1="${y - 80}" x2="${X(o.rx)}" y2="${y - 80}" stroke="#1d4ed8" stroke-width="1.5" marker-start="url(#opt-ab)" marker-end="url(#opt-ab)"/>
        ${tx_((X(o.tx) + X(o.rx)) / 2, y - 89, `損失 ${o.loss.toFixed(1)} dB`, { anchor: 'middle', size: 12, bold: true, fill: '#1d4ed8' })}`;
    }
    const foot = ans ? `Rx が${o.judge === '正常' ? '緑（Low Warn より左）' : o.judge === 'Warn' ? '黄（Low Warn と Low Alarm の間）' : '赤（Low Alarm より右）'}に入ったので <tspan font-weight="700">${o.judge}</tspan>`
      : 'B 側の Rx がどの色の範囲に入るかで判定する（緑 = 正常、黄 = Warn、赤 = Alarm）';
    return svgBox(720, y + 92, `${optDefs}
      ${tx_(50, 18, '← 強い光', { size: 11.5, fill: '#475569' })}${tx_(670, 18, '弱い光 →', { size: 11.5, fill: '#475569', anchor: 'end' })}${tx_(360, 18, 'dBm の目盛り（0 dBm = 1 mW。マイナスが大きいほど弱い）', { anchor: 'middle', size: 11.5, bold: true })}
      ${zone(0, o.warn, '#dcfce7', '#15803d', '正常')}${zone(o.warn, o.alarm, '#fef3c7', '#a16207', 'Warn')}${zone(o.alarm, lo, '#fee2e2', '#b91c1c', 'Alarm')}
      <line x1="${X(0)}" y1="${y + 14}" x2="${X(lo)}" y2="${y + 14}" stroke="#64748b"/>${ticks}
      ${thr(o.warn, 'Low Warn', 'end')}${thr(o.alarm, 'Low Alarm', 'start')}${marks}
      ${tx_(360, y + 80, foot, { anchor: 'middle', size: 12, fill: '#1e293b' })}`);
  }

  drills.push({ id: 'optloss', name: '光の損失と受信パワーの判定', desc: '両端の送信・受信パワーから区間の損失を出し、閾値と比べて判定する', gen() {
    const mod = pick([
      { name: 'SFP-10G-SR（MMF）', warn: -9.9, alarm: -11.9, tx: [-3.0, -1.5] },
      { name: 'SFP-10G-LR（SMF）', warn: -14.4, alarm: -16.4, tx: [-3.0, -1.0] },
    ]);
    const r1 = x => Math.round(x * 10) / 10;
    const tx = r1(mod.tx[0] + Math.random() * (mod.tx[1] - mod.tx[0]));
    const kind = pick(['ok', 'ok', 'warn', 'alarm']);
    const loss = kind === 'ok' ? r1(0.5 + Math.random() * 3) : kind === 'warn' ? r1(tx - mod.warn + 0.3 + Math.random() * 1.2) : r1(tx - mod.alarm + 0.5 + Math.random() * 2);
    const rx = r1(tx - loss);
    const judge = rx > mod.warn ? '正常' : rx > mod.alarm ? 'Warn' : 'Alarm';
    const o = { tx, rx, loss, judge, warn: mod.warn, alarm: mod.alarm };
    return {
      q: `${mod.name} の区間です。A 側の送信パワー（Tx）は <b>${tx} dBm</b>、B 側の受信パワー（Rx）は <b>${rx} dBm</b> でした。B 側モジュールの閾値は Low Warn ${mod.warn} dBm、Low Alarm ${mod.alarm} dBm です。`
        + `<div class="drill-fig">${optPath(o, false)}${optScale(o, false)}</div>`,
      fields: [
        { label: '区間の損失（dB、小数第 1 位）', answer: loss.toFixed(1), eq: (a, b) => Math.abs(parseFloat(a) - parseFloat(b)) < 0.05 },
        { label: '判定（正常 / Warn / Alarm）', answer: judge, eq: (a, b) => a.trim().toLowerCase() === b.toLowerCase() },
      ],
      explain: `<div class="drill-fig">${optPath(o, true)}${optScale(o, true)}</div>` + steps('計算手順', [
        `損失 = 送信側の Tx − 受信側の Rx = ${tx} − (${rx}) = <b>${loss.toFixed(1)} dB</b>。向きをそろえる（A の Tx と B の Rx の組）`,
        `受信パワー ${rx} dBm を閾値と比べる: Low Warn ${mod.warn} より${rx > mod.warn ? '大きい' : '小さい'}、Low Alarm ${mod.alarm} より${rx > mod.alarm ? '大きい' : '小さい'} → <b>${judge}</b>`,
        judge === '正常' ? '正常でも、設置時の値として記録しておく（後で下がったときに比べられる）' : 'コネクタの汚れ・曲げ・パッチの本数を疑う。片方向だけ悪いなら、その向きの光の通り道（送信側コネクタ → パッチパネル → 受信側コネクタ）を順に見る',
      ]) + '<div class="small">dBm は 1mW を基準にした対数なので、損失は引き算で出せます。−40 dBm 前後は「光が届いていない」値です。</div>',
    };
  } });

  NW.drills = drills;
})();
