// Stage 9: 性能測定・パケット解析（iperf3 / キャプチャ / トラフィックジェネレータ）
(function () {
  const P = CLI.pat;
  const W = () => NW.tools.W;
  const near = (v, x, tol) => { const n = parseFloat(String(v).replace(/,/g, '')); return n >= x * (1 - tol) && n <= x * (1 + tol); };

  // ---------------------------------------------------------------- WAN 回線の受け入れ試験（iperf3）
  const wanModel = (s, o) => ({ mbps: 100, udpMbps: 96, rtt: 18, server: 'SRV-PERF', win: 4 * 1024 * 1024 });
  const wanAccept = {
    id: 'iperf-wan-acceptance', stage: 9, level: 2, type: 'test', time: '30分',
    title: '新しい WAN 回線（100M）の受け入れ試験を iperf3 で行う',
    skills: ['iperf3', 'TCP ウィンドウ', '帯域遅延積', '受け入れ試験'],
    scenario: `
      <p>拠点 BR05 の WAN を 100Mbps（帯域保証型）に増速しました。開通後の受け入れ試験として、拠点の試験用 PC（TEST-BR05、Linux）から本社の測定用サーバ SRV-PERF（10.0.0.60、Linux）へ iperf3 で測定します。本社までの RTT は約 18ms です。</p>
      <p>拠点の担当者から「Windows のファイルコピーでは 25Mbps くらいしか出ない、回線がおかしいのでは」と言われています。iperf3 の結果と合わせて説明できるようにしてください。</p>
      <p>iperf3 は SRV-PERF で <code>iperf3 -s</code> を起動してから、TEST-BR05 で <code>iperf3 -c 10.0.0.60</code> を実行します。主なオプション: <code>-P</code> 並列数、<code>-w</code> ウィンドウサイズ、<code>-u -b 90M</code> UDP で指定レート、<code>-R</code> 逆方向（サーバ→クライアント）。</p>`,
    topology: `
   [TEST-BR05 10.50.0.10] ── [BR-RT05] ══ WAN 100M (RTT 約18ms) ══ [HQ-RT01] ── [SRV-PERF 10.0.0.60]`,
    cli: {
      devices: {
        'TEST-BR05': {
          type: 'linux', prompt: 'tester@test-br05:~', label: 'TEST-BR05 (試験用 PC)',
          iperf: { ip: '10.50.0.10', targets: { '10.0.0.60': wanModel } },
          outputs: {
            'ping -c 4 10.0.0.60': `PING 10.0.0.60 56(84) bytes of data.
64 bytes from 10.0.0.60: icmp_seq=1 ttl=61 time=18.4 ms
64 bytes from 10.0.0.60: icmp_seq=2 ttl=61 time=18.1 ms
64 bytes from 10.0.0.60: icmp_seq=3 ttl=61 time=18.2 ms
64 bytes from 10.0.0.60: icmp_seq=4 ttl=61 time=18.3 ms

--- 10.0.0.60 ping statistics ---
4 packets transmitted, 4 received, 0% packet loss, time 3004ms
rtt min/avg/max/mdev = 18.1/18.2/18.4/0.1 ms`,
            'ip -br addr': 'ens192   UP   10.50.0.10/24',
          },
        },
        'SRV-PERF': {
          type: 'linux', prompt: 'root@srv-perf:~', label: 'SRV-PERF (測定用サーバ)',
          iperf: { ip: '10.0.0.60', targets: {} },
          outputs: { 'ip -br addr': 'ens160   UP   10.0.0.60/24' },
        },
        'BR-RT05': {
          suggest: ['show interfaces Gi0/0 | include BW|rate|drops', 'show policy-map interface Gi0/0'],
          outputs: {
            'show interfaces Gi0/0 | include BW|rate|drops': (a, s) => `  MTU 1500 bytes, BW 100000 Kbit/sec, DLY 10 usec,
  Input queue: 0/375/0/0 (size/max/drops/flushes); Total output drops: 0
  5 minute input rate ${s.vars.lastIperf && s.vars.lastIperf.R ? Math.round(s.vars.lastIperf.mbps * 1e6) : 120000} bits/sec
  5 minute output rate ${s.vars.lastIperf && !s.vars.lastIperf.R ? Math.round(s.vars.lastIperf.mbps * 1e6) : 98000} bits/sec`,
            'show policy-map interface Gi0/0': ' GigabitEthernet0/0\n\n  Service-policy output: WAN-SHAPE\n    Class-map: class-default (match-any)\n      shape (average) cir 100000000',
          },
        },
      },
    },
    tasks: [
      { kind: 'input', title: 'Windows 相当の条件で測る', q: 'Windows のファイルコピーと同じく、TCP ウィンドウが 64KB 固定の状態を再現します。<code>iperf3 -c 10.0.0.60 -w 64K</code> の結果（sender の Bitrate）は約何 Mbps ですか？（整数、±15% で判定）',
        placeholder: '例: 30', check: v => near(v, 28, 0.15) || '最終行（sender）の Bitrate を入力します。SRV-PERF で iperf3 -s を先に起動します。',
        answerText: '約 28 Mbps（64KB × 8 ÷ 0.018s ≒ 29Mbps）', explain: '1 本の TCP は、ACK が返るまでウィンドウ分しか送れません。上限は <b>ウィンドウ ÷ RTT</b> = 65,536 × 8 ÷ 0.018 ≒ 29Mbps。回線の帯域ではなく、ウィンドウと遅延で頭打ちになっています。' },
      { kind: 'input', title: '帯域遅延積（BDP）', q: '100Mbps × RTT 18ms の帯域遅延積は何 KB ですか？（1KB = 1,000 バイトで計算、整数）',
        placeholder: '例: 100', check: v => near(v, 225, 0.03) || '100,000,000 × 0.018 ÷ 8 をバイトで求め、1,000 で割ります。',
        answerText: '225 KB', explain: '100,000,000 × 0.018 = 1,800,000 bit = 225,000 バイト。1 本の TCP で 100M を出すには、225KB 以上のウィンドウが必要です。' },
      { kind: 'multi', title: '回線の帯域を確認する測り方', q: '回線が 100M 出ることを確認できる測り方をすべて選んでください。実際に実行して確かめましょう。',
        options: ['<code>iperf3 -c 10.0.0.60 -P 8 -w 64K</code>（64KB のまま並列 8 本）', '<code>iperf3 -c 10.0.0.60</code>（OS 既定のウィンドウ自動調整に任せる）', '<code>iperf3 -c 10.0.0.60 -t 5</code>（測定時間を短くする）', '<code>iperf3 -c 10.0.0.60 -u -b 95M</code>（UDP で 95M を流し、損失率を見る）'],
        answer: [0, 1, 3], explain: '並列にすると合計で 8 倍まで伸び、回線の上限で頭打ちになります。Linux の既定ではウィンドウが自動で大きくなるので 1 本でも 90M 台が出ます。UDP は TCP の制御がないので、指定レートを流して<b>損失率</b>と<b>ジッタ</b>で評価します。測定時間を短くしても上限は変わりません（むしろ立ち上がりの影響が大きくなる）。' },
      { kind: 'input', title: 'UDP での確認', q: '<code>iperf3 -c 10.0.0.60 -u -b 120M</code> で、契約を超えるレートを流したときの受信側（receiver）の損失率は約何 % ですか？（整数、±5 ポイント）',
        placeholder: '例: 10', check: v => { const n = parseFloat(v); return (n >= 15 && n <= 25) || 'receiver 行の Lost/Total の右側にある (xx%) を入力します。'; },
        answerText: '約 20%（120M 送って約 96M しか届かない）', explain: '超過分は BR-RT05 のシェーパ（またはキャリア側）で捨てられます。受け入れ試験では「契約帯域ちょうど〜少し下（90〜95M）で損失 0%」を確認し、超過時の挙動は参考値として記録します。' },
      { kind: 'order', title: '受け入れ試験の手順', q: '受け入れ試験の手順を正しい順に並べてください。',
        items: ['ping で RTT と損失を確認（基準値を取る）', 'TCP 1 本・既定ウィンドウで上り下り（-R）を測る', 'TCP 並列（-P 4〜8）で上り下りを測る', 'UDP で契約帯域の 90〜95% を流し、損失・ジッタを確認', '結果を試験成績書に記録し、拠点担当へ説明'],
        explain: '片方向だけでなく <code>-R</code> で逆方向も測ります。キャリアの回線は上りと下りで別々に問題が出ることがあります。' },
      { kind: 'choice', title: '拠点担当への説明', q: '「ファイルコピーで 25Mbps しか出ない」への説明として正しいのは？',
        options: ['回線の不良なのでキャリアに調査を依頼する', '1 本の TCP は ウィンドウ ÷ RTT で上限が決まる。iperf3 では回線の上限（約 95M）まで出ることを確認したので、回線は正常。コピーの並列化やウィンドウ設定（SMB の設定等）を見直す', 'QoS で絞られている', 'MTU が小さい'],
        answer: 1, explain: '遠い拠点ほど RTT が大きく、1 本の TCP の速度は落ちます。回線帯域を増やしても 1 本あたりの速度は上がらない、という点を数字で説明できると話が早いです。' },
    ],
    debrief: `<h3>iperf3 で受け入れ試験をするときのポイント</h3><ul><li>TCP 1 本の上限 = ウィンドウ ÷ RTT。BDP（帯域 × RTT）以上のウィンドウがないと回線帯域を使い切れない。</li><li>上り・下り（<code>-R</code>）の両方を測る。並列数・ウィンドウ・時間を成績書に必ず書く（条件が違うと比較できない）。</li><li>UDP は損失率とジッタで評価。契約帯域を超えると損失が出るのは正常。</li><li>測定用 PC の性能（CPU、NIC）がボトルネックにならないか、ローカル同士でも測っておく。</li></ul>`,
  };

  // ---------------------------------------------------------------- IP アドレス重複（キャプチャで ARP を見る）
  const pcMac = '3c:52:82:4a:11:07', prMac = '00:80:92:5c:33:a1', gwMac = '00:1e:7a:10:30:01';
  const dupIp = {
    id: 'capture-arp-duplicate-ip', stage: 9, level: 2, type: 'trouble', time: '25分',
    title: '新しい PC が数分おきにつながらなくなる（キャプチャで確認）',
    skills: ['ARP', 'IP アドレス重複', 'DHCP 除外範囲', 'パケットキャプチャ'],
    scenario: `
      <p>経理フロア（VLAN 30、10.30.0.0/24）に新しい PC（PC-ACC12）を設置したところ、「数分おきに通信が途切れる」と連絡がありました。同じ頃から、フロアの複合機でも「スキャンの送信が時々失敗する」という声が出ています。</p>
      <p>PC-ACC12 と CORE-SW01（VLAN 30 の GW 兼 DHCP サーバ）にログインできます。PC の NIC でキャプチャ（📡）も取れます。</p>`,
    topology: `
   [PC-ACC12] ── Gi0/12 [ACC-SW03] ── [CORE-SW01] Vlan30 10.30.0.1/24（DHCP）
   [複合機 MFP-3F] ── Gi0/20 [ACC-SW03]`,
    cli: {
      vars: { renewed: false },
      devices: {
        'PC-ACC12': {
          type: 'pc', label: 'PC-ACC12',
          outputs: {
            'ipconfig /all': (a, s) => `
Ethernet adapter Ethernet:
   Physical Address. . . . . . . . . : 3C-52-82-4A-11-07
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : ${s.vars.renewed && a.has('excl') ? '10.30.0.101' : '10.30.0.25'}(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.30.0.1
   DHCP Server . . . . . . . . . . . : 10.30.0.1`,
            'arp -a': `
Interface: 10.30.0.25 --- 0x7
  Internet Address      Physical Address      Type
  10.30.0.1             00-1e-7a-10-30-01     dynamic`,
            'ipconfig /release': (a, s) => { s.vars.renewed = false; return '\nEthernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . :'; },
            'ipconfig /renew': (a, s) => { s.vars.renewed = true; return `
Ethernet adapter Ethernet:
   IPv4 Address. . . . . . . . . . . : ${a.has('excl') ? '10.30.0.101' : '10.30.0.25'}
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.30.0.1`; },
            'ping 10.30.0.1': (a, s) => s.vars.renewed && a.has('excl') ? `
Pinging 10.30.0.1 with 32 bytes of data:
Reply from 10.30.0.1: bytes=32 time<1ms TTL=255
Reply from 10.30.0.1: bytes=32 time<1ms TTL=255
Reply from 10.30.0.1: bytes=32 time<1ms TTL=255
Reply from 10.30.0.1: bytes=32 time<1ms TTL=255` : `
Pinging 10.30.0.1 with 32 bytes of data:
Reply from 10.30.0.1: bytes=32 time<1ms TTL=255
Request timed out.
Request timed out.
Reply from 10.30.0.1: bytes=32 time<1ms TTL=255`,
          },
        },
        'CORE-SW01': {
          suggest: ['show ip arp 10.30.0.25', 'show logging | include DUPADDR|duplicate', 'show ip dhcp binding 10.30.0.25', 'show running-config | section dhcp', 'show mac address-table address 0080.925c.33a1'],
          outputs: {
            'show ip arp 10.30.0.25': (a, s) => `Protocol  Address          Age (min)  Hardware Addr   Type   Interface\nInternet  10.30.0.25              0   ${(s.vars.flip = !s.vars.flip) ? '0080.925c.33a1' : '3c52.824a.1107'}  ARPA   Vlan30`,
            'show logging | include DUPADDR|duplicate': `*Dec 11 09:41:12: %IP-4-DUPADDR: Duplicate address 10.30.0.25 on Vlan30, sourced by 0080.925c.33a1
*Dec 11 09:47:55: %IP-4-DUPADDR: Duplicate address 10.30.0.25 on Vlan30, sourced by 3c52.824a.1107`,
            'show ip dhcp binding 10.30.0.25': `Bindings from all pools not associated with VRF:
IP address      Client-ID/              Lease expiration        Type       State      Interface
                Hardware address/
                User name
10.30.0.25      013c.5282.4a11.07       Dec 12 2026 09:40 AM    Automatic  Active     Vlan30`,
            'show running-config | section dhcp': a => `ip dhcp excluded-address 10.30.0.1 10.30.0.9${a.has('excl') ? '\nip dhcp excluded-address 10.30.0.10 10.30.0.99' : ''}
ip dhcp pool VLAN30
 network 10.30.0.0 255.255.255.0
 default-router 10.30.0.1
 dns-server 10.0.0.53 10.0.0.54`,
            'show mac address-table address 0080.925c.33a1': `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  30    0080.925c.33a1    DYNAMIC     Po3`,
            'show ip dhcp conflict': '（記録なし: 割り当て時に ping 応答がなかったため、競合として検出されていません）',
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev === 'CORE-SW01' && /^no ip dhcp pool vlan30$/.test(full)) { sim.trapsHit.push('pool'); return '⚠ プールを消すと VLAN 30 の全端末がリース更新できなくなります。'; }
      },
      fixes: [
        { id: 'excl', device: 'CORE-SW01', any: [/^ip dhcp excluded-address 10\.30\.0\.(10|1\d|2[0-5]) 10\.30\.0\.(2[5-9]|[3-9]\d)$/] },
      ],
    },
    capture: {
      hint: '表示フィルタの例: <code>arp</code> / <code>arp.src.proto_ipv4==10.30.0.25</code> / <code>arp.duplicate-address-detected</code> / <code>eth.addr==00:80:92:5c:33:a1</code>',
      points: [{
        id: 'pc', label: 'PC-ACC12 の NIC（起動直後〜数分間）',
        desc: 'PC の起動直後からの送受信です。ブロードキャストの ARP も見えます。',
        packets: sim => {
          const w = W(); const fixed = sim.applied.has('excl') && sim.vars.renewed;
          const myIp = fixed ? '10.30.0.101' : '10.30.0.25';
          const L = [
            w.dhcp({ t: 0.000, type: 'Discover', cmac: pcMac, smac: pcMac, dmac: 'ff:ff:ff:ff:ff:ff', xid: '0x5d10aa02' }),
            w.dhcp({ t: 0.003, type: 'Offer', cmac: pcMac, smac: gwMac, dmac: 'ff:ff:ff:ff:ff:ff', server: '10.30.0.1', xid: '0x5d10aa02', yiaddr: myIp, serverId: '10.30.0.1', lease: '1 day', mask: '255.255.255.0', router: '10.30.0.1', dns: ['10.0.0.53', '10.0.0.54'] }),
            w.dhcp({ t: 0.010, type: 'Request', cmac: pcMac, smac: pcMac, dmac: 'ff:ff:ff:ff:ff:ff', xid: '0x5d10aa02', reqIp: myIp, serverId: '10.30.0.1' }),
            w.dhcp({ t: 0.013, type: 'ACK', cmac: pcMac, smac: gwMac, dmac: 'ff:ff:ff:ff:ff:ff', server: '10.30.0.1', xid: '0x5d10aa02', yiaddr: myIp, serverId: '10.30.0.1', lease: '1 day', mask: '255.255.255.0', router: '10.30.0.1', dns: ['10.0.0.53', '10.0.0.54'] }),
            // Gratuitous ARP（重複チェック）
            w.arp({ t: 0.020, op: 'request', smac: pcMac, sip: myIp, tip: myIp }),
          ];
          if (!fixed) {
            const r = w.arp({ t: 0.021, op: 'reply', smac: prMac, dmac: pcMac, sip: '10.30.0.25', tip: '10.30.0.25' });
            r.f['arp.duplicate-address-detected'] = 1;
            r.tree.push(['[Duplicate IP address detected for 10.30.0.25 (00:80:92:5c:33:a1) - also in use by 3c:52:82:4a:11:07]', ['[Expert Info (Warning/Sequence): Duplicate IP address configured]']]);
            r.info += ' (duplicate use of 10.30.0.25 detected!)';
            L.push(r);
          }
          L.push(w.arp({ t: 1.002, op: 'request', smac: pcMac, sip: myIp, tip: '10.30.0.1' }));
          L.push(w.arp({ t: 1.003, op: 'reply', smac: gwMac, dmac: pcMac, sip: '10.30.0.1', tip: myIp }));
          if (!fixed) {
            // GW がアドレスを引き直すと複合機が応答して奪い合いになる
            L.push(w.arp({ t: 182.40, op: 'request', smac: gwMac, sip: '10.30.0.1', tip: '10.30.0.25' }));
            L.push(w.arp({ t: 182.401, op: 'reply', smac: pcMac, dmac: gwMac, sip: '10.30.0.25', tip: '10.30.0.1' }));
            const r2 = w.arp({ t: 182.402, op: 'reply', smac: prMac, dmac: gwMac, sip: '10.30.0.25', tip: '10.30.0.1' });
            r2.f['arp.duplicate-address-detected'] = 1; r2.info += ' (duplicate use of 10.30.0.25 detected!)';
            L.push(r2);
            for (let k = 0; k < 3; k++) L.push(w.tcp({ t: 183.1 + k * 0.6, smac: pcMac, dmac: gwMac, src: '10.30.0.25', dst: '10.0.0.20', sport: 51744, dport: 445, flags: 'PA', seq: 4381, ack: 902, plen: 120, analysis: 'retransmission' }));
          }
          return L;
        },
      }],
    },
    tasks: [
      { kind: 'input',
        title: 'キャプチャで原因を見る',
        q: '📡 キャプチャを取り、PC-ACC12 のアドレス 10.30.0.25 に関係する ARP を見てください。PC-ACC12 以外に、10.30.0.25 として応答している機器の MAC アドレスを答えてください。',
        accept: [/00[:\-]?80[:\-]?92[:\-]?5c[:\-]?33[:\-]?a1|0080\.925c\.33a1/i],
        answerText: '00:80:92:5c:33:a1（PC-ACC12 とは別の機器が 10.30.0.25 を使っている）',
        placeholder: '例: 00:11:22:33:44:55',
        hint: 'PC が IP を取った直後の Gratuitous ARP（自分の IP を問い合わせる ARP）への応答を見ます。',
        explain: 'PC が IP 取得直後に出す Gratuitous ARP に、別の MAC（00:80:92 から始まる＝複合機メーカーの OUI）が応答しています。Wireshark は「duplicate use of 10.30.0.25 detected!」と表示します。' },
      { kind: 'multi', title: 'スイッチ側の裏付け', q: 'CORE-SW01 で確認できることをすべて選んでください。',
        options: ['<code>show ip arp 10.30.0.25</code> を繰り返すと MAC アドレスが入れ替わる', 'DUPADDR のログが出ている', 'DHCP は 10.30.0.25 を PC-ACC12 に割り当てている', 'DHCP の除外範囲に 10.30.0.25 が含まれている'],
        answer: [0, 1, 2], explain: '除外範囲は 10.30.0.1〜.9 だけで、複合機に固定で設定した .25 が DHCP の配布範囲に入っていました。複合機の電源が切れていた時間に払い出したため、DHCP の重複チェック（ping）もすり抜けています。' },
      { kind: 'fix', title: '再発防止と復旧', q: '固定 IP 用に 10.30.0.10〜10.30.0.99 を DHCP の除外範囲にし、PC-ACC12 で <code>ipconfig /release</code> → <code>ipconfig /renew</code> して別のアドレスを取り直してください。設定は保存します。',
        fixes: ['excl'], verify: { device: 'PC-ACC12', cmd: /^ping 10\.30\.0\.1$/, when: s => s.vars.renewed, label: 'PC-ACC12 で再取得後に <code>ping 10.30.0.1</code>' }, save: 'CORE-SW01', noTrap: ['pool'],
        explain: '<pre>ip dhcp excluded-address 10.30.0.10 10.30.0.99</pre>既存のリースは除外範囲を足しても自動では消えません。PC 側で取り直すか、<code>clear ip dhcp binding 10.30.0.25</code> で解放します。複合機など固定 IP の機器は、管理表と除外範囲の両方で管理します。' },
    ],
    debrief: `<h3>IP アドレス重複の見つけ方</h3><ul><li>症状: 「時々つながらない」「2 台が交互に不調」。ARP テーブルの MAC が入れ替わる。</li><li>キャプチャ: 1 つの IP に 2 つの MAC が応答（Wireshark は <code>arp.duplicate-address-detected</code> を付ける）。</li><li>MAC の先頭 3 バイト（OUI）でメーカーが分かる。<code>show mac address-table address</code> でポートをたどる。</li><li>対策: 固定 IP の範囲を DHCP から除外し、台帳で管理。DHCP Snooping + DAI があれば偽の ARP 応答も止められる。</li></ul>`,
  };

  // ---------------------------------------------------------------- OSPF Hello の不一致（キャプチャ）
  const r1Mac = '00:1e:7a:a0:00:01', r2Mac = '50:0f:80:b2:11:02';
  const ospfHello = {
    id: 'capture-ospf-hello', stage: 9, level: 2, type: 'trouble', time: '25分',
    title: 'ルータ交換後に OSPF のネイバーが上がらない（キャプチャで確認）',
    skills: ['OSPF ネイバー', 'Hello/Dead タイマー', 'パケットキャプチャ'],
    scenario: `
      <p>拠点 BR07 のルータを新機種 BR-RT07 に交換しました。設定は他拠点のテンプレートを元に作成しています。交換後、本社側 HQ-RT02 との OSPF ネイバーが確立せず、拠点の経路が本社に載りません。</p>
      <p>HQ-RT02 と BR-RT07 にログインできます。2 台の間のリンク（Gi0/1 ― Gi0/0、10.255.7.0/30）にはミラーポートがあり、キャプチャ（📡）も取れます。</p>`,
    topology: `
   [HQ-RT02] Gi0/1 10.255.7.1/30 ──（ミラー）── 10.255.7.2/30 Gi0/0 [BR-RT07] ── 10.70.0.0/24`,
    cli: {
      vars: { hello: 5, dead: 20 },
      devices: {
        'HQ-RT02': {
          suggest: ['show ip ospf neighbor', 'show ip ospf interface Gi0/1', 'show logging | include OSPF'],
          outputs: {
            'show ip ospf neighbor': (a, s) => a.has('timer') ? `Neighbor ID     Pri   State           Dead Time   Address         Interface
10.255.0.7        0   FULL/  -        00:00:37    10.255.7.2      GigabitEthernet0/1` : '（ネイバーなし）',
            'show ip ospf interface Gi0/1': a => `GigabitEthernet0/1 is up, line protocol is up
  Internet Address 10.255.7.1/30, Area 0, Attached via Network Statement
  Process ID 1, Router ID 10.255.0.2, Network Type POINT_TO_POINT, Cost: 1
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5
  Neighbor Count is ${a.has('timer') ? 1 : 0}, Adjacent neighbor count is ${a.has('timer') ? 1 : 0}`,
            'show logging | include OSPF': a => a.has('timer') ? '*Dec 11 14:22:08: %OSPF-5-ADJCHG: Process 1, Nbr 10.255.0.7 on GigabitEthernet0/1 from LOADING to FULL, Loading Done' : '（OSPF に関するログなし）',
          },
        },
        'BR-RT07': {
          suggest: ['show ip ospf neighbor', 'show ip ospf interface Gi0/0', 'show running-config interface Gi0/0', 'debug ip ospf hello'],
          outputs: {
            'show ip ospf neighbor': (a, s) => a.has('timer') ? `Neighbor ID     Pri   State           Dead Time   Address         Interface
10.255.0.2        0   FULL/  -        00:00:35    10.255.7.1      GigabitEthernet0/0` : '（ネイバーなし）',
            'show ip ospf interface Gi0/0': (a, s) => `GigabitEthernet0/0 is up, line protocol is up
  Internet Address 10.255.7.2/30, Area 0, Attached via Interface Enable
  Process ID 1, Router ID 10.255.0.7, Network Type POINT_TO_POINT, Cost: 1
  Timer intervals configured, Hello ${s.vars.hello}, Dead ${s.vars.dead}, Wait ${s.vars.dead}, Retransmit 5`,
            'show running-config interface Gi0/0': (a, s) => `interface GigabitEthernet0/0
 description To-HQ-RT02
 ip address 10.255.7.2 255.255.255.252
 ip ospf network point-to-point${s.vars.hello !== 10 ? '\n ip ospf hello-interval ' + s.vars.hello : ''}${s.vars.dead !== 40 ? '\n ip ospf dead-interval ' + s.vars.dead : ''}
 ip ospf 1 area 0
end`,
            'debug ip ospf hello': (a, s) => a.has('timer') ? 'OSPF hello debugging is on\n（不一致のメッセージは出ていません）' : `OSPF hello debugging is on
*Dec 11 14:10:02: OSPF-1 HELLO Gi0/0: Rcv hello from 10.255.0.2 area 0 10.255.7.1
*Dec 11 14:10:02: OSPF-1 HELLO Gi0/0: Mismatched hello parameters from 10.255.7.1
*Dec 11 14:10:02: OSPF-1 HELLO Gi0/0: Dead R 40 C ${s.vars.dead}, Hello R 10 C ${s.vars.hello}`,
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev !== 'BR-RT07') return;
        let m;
        if ((m = full.match(/^int\S* gi0\/0 \/ ip ospf hello-interval (\d+)$/))) sim.vars.hello = +m[1];
        else if (/^int\S* gi0\/0 \/ no ip ospf hello-interval( \d+)?$/.test(full)) { sim.vars.hello = 10; if (sim.vars.deadAuto !== false) sim.vars.dead = 40; }
        else if ((m = full.match(/^int\S* gi0\/0 \/ ip ospf dead-interval (\d+)$/))) { sim.vars.dead = +m[1]; sim.vars.deadAuto = false; }
        else if (/^int\S* gi0\/0 \/ no ip ospf dead-interval( \d+)?$/.test(full)) { sim.vars.dead = sim.vars.hello * 4; sim.vars.deadAuto = true; }
        else if (/^int\S* gi0\/0 \/ shut\S*$/.test(full)) { sim.trapsHit.push('shut'); return '⚠ 拠点の唯一の WAN を止めると、リモートでログインしている自分も切れます。'; }
        if (/^ip ospf hello-interval (\d+)$/.test(full.split(' / ').pop()) && !/^int\S* gi0\/0/.test(full)) return '（このインタフェースは本社とのリンクではありません）';
      },
      fixes: [{ id: 'timer', test: s => s.vars.hello === 10 && s.vars.dead === 40 }],
    },
    capture: {
      hint: '表示フィルタの例: <code>ospf</code> / <code>ospf.srcrouter==10.255.0.7</code> / <code>ospf.hello.hello_interval!=10</code> / <code>ip.src==10.255.7.2</code>',
      points: [{
        id: 'link', label: 'HQ-RT02 Gi0/1 ― BR-RT07 Gi0/0 間（ミラー、約 40 秒間）',
        desc: '2 台の間を流れる OSPF パケットです。',
        packets: sim => {
          const w = W(); const ok = sim.vars.hello === 10 && sim.vars.dead === 40;
          const L = [];
          for (let t = 0.5; t < 40; t += 10) L.push(w.ospf({ t, smac: r1Mac, src: '10.255.7.1', rid: '10.255.0.2', hello: 10, dead: 40, nbrs: ok ? ['10.255.0.7'] : [] }));
          const h = sim.vars.hello;
          for (let t = 1.2; t < 40; t += h) L.push(w.ospf({ t, smac: r2Mac, src: '10.255.7.2', rid: '10.255.0.7', hello: h, dead: sim.vars.dead, nbrs: ok ? ['10.255.0.2'] : [] }));
          if (ok) {
            L.push(w.ospf({ t: 1.25, msg: 'dbd', smac: r2Mac, src: '10.255.7.2', dst: '10.255.7.1', dmac: r1Mac, rid: '10.255.0.7', mtu: 1500 }));
            L.push(w.ospf({ t: 1.26, msg: 'dbd', smac: r1Mac, src: '10.255.7.1', dst: '10.255.7.2', dmac: r2Mac, rid: '10.255.0.2', mtu: 1500 }));
            L.push(w.ospf({ t: 1.30, msg: 'lsu', smac: r1Mac, src: '10.255.7.1', dst: '224.0.0.5', rid: '10.255.0.2' }));
          }
          return L.sort((x, y) => x.t - y.t);
        },
      }],
    },
    tasks: [
      { kind: 'input', title: 'Hello を比べる', q: '📡 キャプチャを取り、<code>ospf</code> でフィルタして各ルータの Hello の詳細を開いてください。BR-RT07（Source OSPF Router 10.255.0.7）の Hello Interval は何秒ですか？',
        placeholder: '例: 10', check: v => parseInt(v) === 5 || '詳細ツリーの「OSPF Hello Packet」→ Hello Interval を見ます。',
        answerText: '5 秒（Dead 20 秒）', explain: 'HQ-RT02 は Hello 10 / Dead 40、BR-RT07 は Hello 5 / Dead 20 です。OSPF はこの 2 つが一致しないとネイバーになりません。テンプレートの元にした拠点が、短いタイマーを使う設計だったようです。' },
      { kind: 'multi', title: 'キャプチャから分かること', q: '不一致の状態のキャプチャから読み取れることをすべて選んでください。',
        options: ['どちらの Hello にも Active Neighbor が入っていない（相手を認識していない）', 'BR-RT07 の Hello は 5 秒間隔で出ている', 'DB Description（DBD）の交換まで進んでいる', 'Hello 自体は双方から届いている（L1/L2 と IP は通っている）'],
        answer: [0, 1, 3], hint: '<code>ospf.hello.hello_interval!=10</code> や <code>ospf.msg==2</code> でフィルタしてみましょう。',
        explain: 'Hello が届いているので、リンク・IP・エリア番号までは問題ありません。パラメータ不一致の Hello は捨てられるため、Active Neighbor に相手が載らず、DBD に進みません。' },
      { kind: 'fix', title: '修正', q: 'BR-RT07 の Gi0/0 のタイマーを本社側に合わせ（Hello 10 / Dead 40）、ネイバーが FULL になることを確認してください。設定は保存します。',
        fixes: ['timer'], verify: { device: 'HQ-RT02', cmd: /^show ip ospf neighbor$/, label: 'HQ-RT02 で <code>show ip ospf neighbor</code>' }, save: 'BR-RT07', noTrap: ['shut'],
        explain: '<pre>interface GigabitEthernet0/0\n no ip ospf hello-interval\n no ip ospf dead-interval</pre>（既定値 10 / 40 に戻す）。hello-interval だけ変えると dead は自動で 4 倍になりますが、dead を明示している場合は両方直します。修正後のキャプチャでは Active Neighbor と DBD の交換が見えます。' },
    ],
    debrief: `<h3>OSPF ネイバーが上がらないときのチェック</h3><ul><li>Hello が両方向に出ているか（キャプチャ、<code>debug ip ospf hello</code>）</li><li>一致が必要な項目: エリア ID、Hello/Dead、サブネットマスク（ブロードキャスト型）、認証、スタブフラグ、MTU（DBD 交換時）</li><li>テンプレートで作った設定は、接続先との「対になる値」を確認してから投入する</li></ul>`,
  };

  // ---------------------------------------------------------------- PMTU ブラックホール（キャプチャ + iperf3）
  const pc2 = 'f4:8e:38:12:9a:40', brGw = '00:1e:7a:50:00:01';
  const mtuModel = (s) => ({ mbps: 50, rtt: 12, server: 'FILE-SRV02', pmtuBlackhole: s.applied.has('mss') ? null : 1400, mss: s.applied.has('mss') ? 1360 : undefined });
  const mtu = {
    id: 'capture-tcp-mtu-blackhole', stage: 9, level: 4, type: 'trouble', time: '40分',
    title: 'VPN 経由で小さいページは開くのにファイル転送が止まる',
    skills: ['MTU / MSS', 'PMTUD', 'TCP 再送', 'パケットキャプチャ', 'iperf3', 'IPsec'],
    scenario: `
      <p>拠点 BR09 は、インターネット VPN（GRE over IPsec、トンネルの IP MTU 1400）で本社とつながっています。先週、本社のファイアウォール FW-HQ のポリシーを整理しました。その後から「社内 Web の一覧画面は出るが、添付ファイルのダウンロードやファイルサーバのコピーが途中で止まる」と連絡がありました。</p>
      <p>拠点の PC-BR09（Linux）、BR-RT09、FW-HQ にログインできます。PC-BR09 の NIC のキャプチャ（📡）と、iperf3（本社 FILE-SRV02 10.0.0.70 で <code>iperf3 -s</code> を起動済みにする必要あり）が使えます。</p>`,
    topology: `
   [PC-BR09 10.90.0.20] ── [BR-RT09] Tunnel0 (IP MTU 1400) ══ Internet (IPsec) ══ [HQ-VPN 内側 10.0.254.1] ── [FW-HQ] ── [FILE-SRV02 10.0.0.70]`,
    cli: {
      devices: {
        'PC-BR09': {
          type: 'linux', prompt: 'user@pc-br09:~', label: 'PC-BR09',
          iperf: { ip: '10.90.0.20', targets: { '10.0.0.70': mtuModel } },
          outputs: {
            'ping -c 3 -M do -s 1472 10.0.0.70': `PING 10.0.0.70 (10.0.0.70) 1472(1500) bytes of data.

--- 10.0.0.70 ping statistics ---
3 packets transmitted, 0 received, 100% packet loss, time 2030ms`,
            'ping -c 3 -M do -s 1372 10.0.0.70': `PING 10.0.0.70 (10.0.0.70) 1372(1400) bytes of data.
1380 bytes from 10.0.0.70: icmp_seq=1 ttl=60 time=12.4 ms
1380 bytes from 10.0.0.70: icmp_seq=2 ttl=60 time=12.2 ms
1380 bytes from 10.0.0.70: icmp_seq=3 ttl=60 time=12.3 ms`,
            'ping -c 3 10.0.0.70': `64 bytes from 10.0.0.70: icmp_seq=1 ttl=60 time=12.1 ms
64 bytes from 10.0.0.70: icmp_seq=2 ttl=60 time=12.3 ms
64 bytes from 10.0.0.70: icmp_seq=3 ttl=60 time=12.2 ms`,
            'ip link show ens33': '2: ens33: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP',
          },
        },
        'FILE-SRV02': { type: 'linux', prompt: 'root@file-srv02:~', label: 'FILE-SRV02', iperf: { ip: '10.0.0.70', targets: {} }, outputs: { 'ip link show ens160': '2: ens160: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500' } },
        'BR-RT09': {
          suggest: ['show interfaces Tunnel0 | include MTU|mtu', 'show running-config interface Tunnel0', 'show ip traffic | include fragment|unreachable'],
          outputs: {
            'show interfaces Tunnel0 | include MTU|mtu': '  MTU 17862 bytes, BW 100 Kbit/sec, DLY 50000 usec,\n  Tunnel transport MTU 1476 bytes\n  （IP MTU は running-config の ip mtu 1400 を参照）',
            'show running-config interface Tunnel0': a => `interface Tunnel0
 ip address 172.16.9.2 255.255.255.252
 ip mtu 1400${a.has('mss') ? '\n ip tcp adjust-mss 1360' : ''}
 tunnel source GigabitEthernet0/0
 tunnel destination 203.0.113.10
 tunnel protection ipsec profile VPN
end`,
            'show ip traffic | include fragment|unreachable': '  Frags: 0 reassembled, 0 timeouts, 0 couldn\'t reassemble\n         0 fragmented, 0 fragments, 0 couldn\'t fragment\n  ICMP sent: 0 redirects, 2 unreachable\n  （ダウンロード方向の大きいパケットは本社側 HQ-VPN のトンネル入口で落ちるため、BR-RT09 では数えられません）',
          },
        },
        'FW-HQ': {
          suggest: ['show logging | include icmp', 'show access-list OUTSIDE-IN | include icmp'],
          outputs: {
            'show logging | include icmp': '%FW-4-106023: Deny icmp src outside:10.0.254.1 dst inside:10.0.0.70 (type 3, code 4) by access-group "OUTSIDE-IN"\n%FW-4-106023: Deny icmp src outside:10.0.254.1 dst inside:10.0.0.70 (type 3, code 4) by access-group "OUTSIDE-IN"',
            'show access-list OUTSIDE-IN | include icmp': 'access-list OUTSIDE-IN line 12 extended permit icmp any any echo-reply (hitcnt=8812)\naccess-list OUTSIDE-IN line 13 extended permit icmp any any echo (hitcnt=902)\n（2026/12/04 の整理で「icmp any any unreachable」の行を削除）',
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev === 'BR-RT09' && /^int\S* tu0 \/ ip mtu 1500$/.test(full)) { sim.trapsHit.push('mtu'); return '⚠ トンネルの外側（IPsec + GRE）のヘッダ分を考えると 1500 は入りません。下位で断片化や廃棄が起きます。'; }
      },
      fixes: [{ id: 'mss', device: 'BR-RT09', any: [/^int\S* tu0 \/ ip tcp adjust-mss 13[0-6]\d$/] }],
    },
    capture: {
      hint: '表示フィルタの例: <code>tcp.analysis.retransmission</code> / <code>tcp.flags.syn==1</code> / <code>tcp.len>1300</code> / <code>icmp</code>',
      points: [{
        id: 'pc', label: 'PC-BR09 の NIC（ファイルのダウンロード中）',
        desc: 'PC から FILE-SRV02 へ HTTPS（443）でファイルをダウンロードしたときの通信です。',
        packets: sim => {
          const w = W(); const ok = sim.applied.has('mss');
          const mss = ok ? 1360 : 1460; const S = '10.0.0.70', C = '10.90.0.20';
          const o = { smac: brGw, dmac: pc2, src: S, dst: C, sport: 443, dport: 40122, ttl: 60, df: true };
          const i = { smac: pc2, dmac: brGw, src: C, dst: S, sport: 40122, dport: 443, df: true };
          const L = [
            w.tcp({ t: 0, ...i, flags: 'S', mss: 1460, wscale: 7, win: 64240 }),
            w.tcp({ t: 0.012, ...o, flags: 'SA', ack: 1, mss: ok ? 1360 : 1460, wscale: 7, win: 65160 }),
            w.tcp({ t: 0.0121, ...i, flags: 'A', seq: 1, ack: 1 }),
            w.tcp({ t: 0.013, ...i, flags: 'PA', seq: 1, ack: 1, plen: 517, app: 'tls', appInfo: 'Client Hello' }),
            w.tcp({ t: 0.026, ...o, flags: 'PA', seq: 1, ack: 518, plen: 280, app: 'tls', appInfo: 'Server Hello, Change Cipher Spec, Application Data' }),
            w.tcp({ t: 0.027, ...i, flags: 'PA', seq: 518, ack: 281, plen: 120, app: 'tls', appInfo: 'Application Data (GET /files/report.pdf)' }),
          ];
          if (ok) {
            let seq = 281;
            for (let k = 0; k < 6; k++) { L.push(w.tcp({ t: 0.040 + k * 0.0003, ...o, flags: 'A', seq, ack: 638, plen: mss, app: 'tls', appInfo: 'Application Data' })); seq += mss; if (k % 2) L.push(w.tcp({ t: 0.0525 + k * 0.0003, ...i, flags: 'A', seq: 638, ack: seq })); }
          } else {
            // 1460 バイトのセグメントがトンネルで落ち、ICMP は FW で止まって届かない
            L.push(w.tcp({ t: 0.039, ...o, flags: 'PA', seq: 281, ack: 638, plen: 210, app: 'tls', appInfo: 'Application Data' }));
            L.push(w.tcp({ t: 0.039, ...i, flags: 'A', seq: 638, ack: 491 }));
            const rt = [0.25, 0.75, 1.75, 3.75, 7.75];
            for (const r of rt) L.push(w.tcp({ t: 0.039 + r, ...i, flags: 'A', seq: 638, ack: 491, analysis: r === rt[0] ? undefined : 'duplicate_ack' }));
            L.push(w.tcp({ t: 15.9, ...i, flags: 'RA', seq: 638, ack: 491 }));
          }
          return L.sort((x, y) => x.t - y.t);
        },
      }, {
        id: 'srv', label: 'FILE-SRV02 の NIC（同じダウンロード）',
        desc: 'サーバ側から見た同じ通信です。',
        packets: sim => {
          const w = W(); const ok = sim.applied.has('mss');
          const S = '10.0.0.70', C = '10.90.0.20'; const sm = '00:50:56:9a:00:70', fwm = '00:1e:7a:ff:00:01';
          const o = { smac: sm, dmac: fwm, src: S, dst: C, sport: 443, dport: 40122, df: true };
          const i = { smac: fwm, dmac: sm, src: C, dst: S, sport: 40122, dport: 443, df: true, ttl: 60 };
          const L = [
            w.tcp({ t: 0, ...i, flags: 'S', mss: ok ? 1360 : 1460, wscale: 7, win: 64240 }),
            w.tcp({ t: 0.0001, ...o, flags: 'SA', ack: 1, mss: 1460, wscale: 7, win: 65160 }),
          ];
          if (ok) L.push(w.tcp({ t: 0.013, ...o, flags: 'A', seq: 281, ack: 638, plen: 1360, app: 'tls', appInfo: 'Application Data' }));
          else {
            L.push(w.tcp({ t: 0.013, ...o, flags: 'A', seq: 491, ack: 638, plen: 1460, app: 'tls', appInfo: 'Application Data' }));
            for (const [k, r] of [0.21, 0.63, 1.47, 3.15, 6.51].entries()) L.push(w.tcp({ t: 0.013 + r, ...o, flags: 'A', seq: 491, ack: 638, plen: 1460, analysis: 'retransmission', app: 'tls', appInfo: 'Application Data' }));
          }
          return L;
        },
      }],
    },
    tasks: [
      { kind: 'multi', title: 'キャプチャで症状を確認', q: '📡 PC 側とサーバ側の両方でキャプチャを取り、比べてください。正しいものをすべて選んでください。',
        options: ['3 ウェイハンドシェイクと TLS のハンドシェイク（小さいパケット）は成功している', 'サーバは 1460 バイトのセグメントを何度も再送しているが、PC 側には届いていない', 'PC 側には ICMP Fragmentation needed（type 3 code 4）が届いている', 'SYN で双方が通知している MSS は 1460'],
        answer: [0, 1, 3], hint: 'サーバ側で <code>tcp.analysis.retransmission</code>、PC 側で <code>tcp.len>1300</code> や <code>icmp</code> を試します。',
        explain: '小さいパケットは通り、大きいパケットだけが消えるのが MTU 問題の典型です。ダウンロード方向では、サーバが送る DF ビット付きの 1500 バイトのパケットが本社側 HQ-VPN のトンネル（IP MTU 1400）に入らず、そこで捨てられます。PC 側には ICMP も届いていません。' },
      { kind: 'locate',
        title: '原因の特定',
        q: 'PMTUD（経路 MTU 探索）が働かない理由について、各機器のログを調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'FW-HQ',
        where: [/icmp|fragment|フラグメント|type ?3|unreachable|到達不能/i],
        answerText: 'トンネル入口が返す ICMP Fragmentation needed を、FW-HQ が先週の整理で拒否するようになった',
        hint: '<code>show logging | include icmp</code>（FW-HQ）',
        explain: 'ルータは「入らないので MTU を下げて送り直して」という ICMP type 3 code 4 を返しますが、FW がそれを捨てるので、サーバは同じサイズで再送を続けます（PMTU ブラックホール）。' },
      { kind: 'input', title: 'iperf3 で影響を見る', q: 'FILE-SRV02 で <code>iperf3 -s</code> を起動し、PC-BR09 から <code>iperf3 -c 10.0.0.70</code> を実行してください。sender の Bitrate はどうなりましたか？（数値と単位、例: 12 Kbits/sec）',
        placeholder: '例: 12 Kbits/sec', check: v => /kbit|kbps|^\s*[0-9.]+\s*k/i.test(v) || /^0(\.0+)?\s*(m|bit)/i.test(v) || 'ほぼ流れていない（Kbits/sec の桁）はずです。単位まで入力してください。',
        answerText: '数十 Kbits/sec 以下（ほぼ流れない）', explain: 'セッションは張れるのに転送がほぼ止まります。<code>iperf3 -c 10.0.0.70 -M 1360</code> で MSS を小さくして測ると、正常な速度が出ることも確認できます。' },
      { kind: 'fix', title: '対処', q: 'FW のポリシーを戻す承認には時間がかかります。拠点側でできる対処として、BR-RT09 の Tunnel0 で TCP の MSS を書き換え（1360）、iperf3 で速度が戻ったことを確認してください。設定は保存します。',
        fixes: ['mss'], verify: { device: 'PC-BR09', cmd: /^iperf3 -c 10\.0\.0\.70( .*)?$/, label: 'PC-BR09 で <code>iperf3 -c 10.0.0.70</code> を再実行' }, save: 'BR-RT09', noTrap: ['mtu'],
        explain: '<pre>interface Tunnel0\n ip tcp adjust-mss 1360</pre>1400（トンネル IP MTU）− 20（IP）− 20（TCP）= 1360。SYN の MSS を書き換えるので、両端は最初から 1360 以下で送ります。UDP や ICMP には効かないため、FW で ICMP type 3 code 4 を許可する修正も別途進めます。' },
      { kind: 'design', title: '恒久対策と再発防止', q: '恒久対策と、FW のポリシー整理で同じことを起こさないための対策をまとめてください。',
        points: [
          { label: 'FW で ICMP Unreachable（type 3、特に code 4）を許可に戻す', kw: /(type ?3|code ?4|unreachable|fragmentation|icmp.*許可)/i },
          { label: 'トンネル（VPN）全拠点で adjust-mss を標準設定にする', kw: /(adjust-mss|mss).*(標準|全拠点|テンプレート)|(標準|全拠点|テンプレート).*(adjust-mss|mss)/i },
          { label: 'ICMP を一律に止めない、という方針をルール化（ポリシー整理の基準）', kw: /(方針|ルール|基準|ガイドライン)/ },
          { label: 'ポリシー変更後の試験に「大きいパケット（DF 付き ping、ファイル転送）」を入れる', kw: /(df|-M do|大きい|ファイル転送|1472|1372).*(試験|確認|テスト)|(試験|確認|テスト).*(df|大きい|ファイル転送)/i },
          { label: '削除する行の hitcnt を見てから消す', kw: /hitcnt|ヒット/i },
        ],
        model: `<ul><li>FW-HQ: <code>permit icmp any any unreachable</code>（少なくとも type 3 code 4）を戻す。</li><li>VPN トンネルは全拠点で <code>ip tcp adjust-mss 1360</code> を標準設定に入れる（テンプレート化）。</li><li>ICMP の扱いを方針化: echo は制限してよいが、unreachable / time-exceeded は通す。</li><li>ポリシー変更後の確認項目に「DF 付き大きい ping（1372/1472）」「ファイル転送」を追加。</li><li>削除する行は hitcnt と用途を確認してから消す。</li></ul>` },
    ],
    debrief: `<h3>MTU 問題の見分け方</h3><ul><li>「ログイン画面や一覧は出る、ダウンロードやコピーで止まる」「ping は通る」→ まず MTU を疑う。</li><li><code>ping -M do -s 1472</code>（Windows は <code>ping -f -l 1472</code>）でサイズを変えて通る上限を探す。</li><li>キャプチャ: 大きいセグメントの再送が続き、ICMP type 3 code 4 が来ていない。</li><li>対策: ICMP unreachable を通す（PMTUD を生かす）＋ トンネルで MSS を書き換える（UDP には効かない点に注意）。</li></ul>`,
  };

  // ---------------------------------------------------------------- RFC 2544 で拠点ルータの性能を評価
  const rfcModel = (s) => ({ mbps: 1000, lineMbps: 1000, latency: 0.08, queueMs: 4, ppsLimit: 300000 });
  const rfc = {
    id: 'rfc2544-router-throughput', stage: 9, level: 3, type: 'test', time: '30分',
    title: '拠点ルータ候補の性能を RFC 2544 で評価する',
    skills: ['RFC 2544', 'pps と bps', 'IMIX', 'トラフィックジェネレータ', '機器選定'],
    scenario: `
      <p>拠点ルータの更改候補 RT-CAND（カタログ値「ファイアウォールスループット 1Gbps」）を検証します。要件は次のとおりです。</p>
      <ul><li>拠点の WAN は 1G 回線。<b>実トラフィック（IMIX 相当）で 600Mbps 以上</b>を転送できること</li>
      <li>拠点で 64 バイト中心の通信（IP 電話や監視のポーリング）が多い時間帯でも、音声 300 通話分（片方向 100pps × 300 = 3 万 pps）を余裕で処理できること</li></ul>
      <p>検証室で、トラフィックジェネレータ TGEN-LAB のポート 1 → RT-CAND → ポート 2 で試験します。<code>tgen help</code> で使い方を確認できます。</p>`,
    topology: `
   [TGEN-LAB port1] ── 1G ── Gi0/0 [RT-CAND] Gi0/1 ── 1G ── [TGEN-LAB port2]`,
    cli: {
      devices: {
        'TGEN-LAB': {
          type: 'linux', prompt: 'tester@tgen-lab:~', label: 'TGEN-LAB (トラフィックジェネレータ)',
          tgen: { path: rfcModel },
          outputs: {},
        },
        'RT-CAND': {
          suggest: ['show platform hardware throughput level', 'show processes cpu sorted | include CPU', 'show version | include uptime|Model'],
          outputs: {
            'show platform hardware throughput level': 'The current throughput level is 1000000 kb/s',
            'show processes cpu sorted | include CPU': (a, s) => `CPU utilization for five seconds: ${s.vars.rfc2544 || s.vars.lastTgen ? '99%/97%' : '3%/0%'}; one minute: ${s.vars.rfc2544 || s.vars.lastTgen ? '96%' : '4%'}; five minutes: 12%`,
            'show version | include uptime|Model': 'RT-CAND uptime is 2 hours, 11 minutes\nModel Number                       : RT-CAND-1100',
          },
        },
      },
    },
    tasks: [
      { kind: 'input', title: '64 バイトの結果', q: 'TGEN-LAB で <code>tgen rfc2544</code> を実行してください。64 バイトフレームでの結果は何 Mbps（L2）ですか？（小数 1 桁まで、±3%）',
        placeholder: '例: 500.0', check: v => near(v, 153.6, 0.03) || '64 の行の「Mbps(L2)」列を入力します。',
        answerText: '153.6 Mbps（30 万 pps）', explain: 'カタログの 1Gbps は大きいフレーム（1518 バイト等）での値です。小さいフレームでは、帯域ではなく<b>1 秒あたりに処理できるパケット数（pps）</b>で頭打ちになります。結果の pps 列がどのサイズでも 300,000 で止まっていることを確認しましょう。' },
      { kind: 'input', title: 'pps から計算する', q: 'この機器の上限が 30 万 pps だとすると、IMIX（平均 約 354 バイト）での最大スループットは約何 Mbps ですか？（整数、±5%）',
        placeholder: '例: 700', check: v => near(v, 849, 0.05) || '300,000 × 平均フレーム長 × 8 で求めます。',
        answerText: '約 849 Mbps', explain: '300,000 pps × 353.8 バイト × 8 ≒ 849Mbps。要件の 600Mbps は満たせそうです。計算で見当を付けてから、実際に流して確認します。' },
      { kind: 'choice', title: 'IMIX で実測', q: '<code>tgen add mix rate=700M size=imix</code> を追加して <code>tgen run</code> してください。結果は？',
        options: ['損失 0% で 700Mbps 転送できた', '約 150Mbps しか出なかった', '約 50% 損失した', 'ルータが再起動した'],
        answer: 0, explain: 'IMIX の 700M は約 25 万 pps なので、上限の 30 万 pps 以内です。続けて <code>tgen clear</code> → <code>tgen add mix rate=900M size=imix</code> で、上限を超えたときの損失も見ておくと、余裕の度合いが分かります。' },
      { kind: 'multi', title: '評価と報告', q: '試験結果の評価として正しいものをすべて選んでください。',
        options: ['IMIX 600Mbps の要件は満たす（約 850Mbps まで損失なし）', '64 バイトで 1G 出ないので不合格', '音声 3 万 pps は上限 30 万 pps の 1 割で、余裕がある', 'この試験は FW・暗号化（IPsec）を無効にした状態なので、本番と同じ機能を有効にした条件でも再試験が必要'],
        answer: [0, 2, 3], explain: '64 バイトで回線速度が出ないのは一般的で、それだけで不合格にはしません。要件は「実トラフィックで 600M」なので、IMIX の結果で判断します。暗号化・FW・NAT・QoS を有効にすると pps 性能は大きく落ちることが多いので、本番の設定で再試験します。' },
      { kind: 'table', title: '試験成績書', q: '試験成績書の表を埋めてください（数値は試験結果から、単位は Mbps または pps）。',
        cols: [{ key: 'val', label: '結果', placeholder: '数値' }, { key: 'judge', label: '判定（OK/NG/参考）', placeholder: 'OK / NG / 参考' }],
        rows: [{ label: '64B スループット (Mbps)' }, { label: '1518B スループット (Mbps)' }, { label: '最大 pps' }, { label: 'IMIX 700M 損失率 (%)' }],
        check: rows => {
          const err = {};
          const n = i => parseFloat(String(rows[i].val || '').replace(/,/g, ''));
          const j = i => String(rows[i].judge || '').trim().toUpperCase();
          if (!(n(0) >= 145 && n(0) <= 160)) err[0] = '64 の行の Mbps(L2)';
          else if (!/参考/.test(rows[0].judge || '')) err[0] = '64B は要件に直接ない値なので「参考」とします（要件は IMIX 600M と 3 万 pps）';
          if (!(n(1) >= 970 && n(1) <= 990)) err[1] = '1518 の行（ほぼワイヤーレート）';
          if (!(n(2) >= 290000 && n(2) <= 310000)) err[2] = '結果 pps の上限値';
          if (!(n(3) >= 0 && n(3) < 0.01) || String(rows[3].val || '').trim() === '') err[3] = 'tgen run の Loss %';
          else if (j(3) !== 'OK') err[3] = '要件（600M 以上）に対する判定';
          return Object.keys(err).length ? { errors: err, msg: '赤い行を見直してください' } : true;
        },
        explain: '成績書には、フレームサイズ・試験時間・損失の判定基準（0%）・機器の設定（有効にした機能）を必ず書きます。条件が書いていない数値は、他の機種と比べられません。' },
    ],
    debrief: `<h3>RFC 2544 の読み方</h3><ul><li>スループット試験は「損失 0% で通せる最大レート」をフレームサイズごとに二分探索で求める。</li><li>理論最大 pps = 回線速度 ÷ ((フレーム長 + 20) × 8)。20 はプリアンブル + IFG。1G で 64B なら 1,488,095 pps。</li><li>小さいフレームで頭打ち → pps（CPU / 転送エンジン）が上限。大きいフレームで頭打ち → 帯域が上限。</li><li>カタログ値は条件（フレーム長・有効な機能）を必ず確認する。本番と同じ機能を有効にして測る。</li></ul>`,
  };

  NW.addLabs([wanAccept, dupIp, ospfHello, mtu, rfc]);
})();
