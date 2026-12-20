// セキュリティの図: docs/research/sec/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, term, termH, table, panels, flowV, ok, ng, seq, pkt, zone, bar, C } = NW.K;
  const L = id => NW.learn[id];
  const tag = NW.memoTag, append = NW.addPartsAfter, after = NW.addSecAfter;
  const rtr = (x, y, name, sub) => dev(x, y, 'router', name, { sub });
  const lbl = (x, y, s, o = {}) => t(x, y, s, Object.assign({ size: 11, fill: C.sub }, o));

  // ================================================================ sec-acl
  // ACL とは: IF に付けた ACL がパケットを上から照合する
  const aclWhat = (() => {
    let s = '';
    s += dev(70, 70, 'pc', 'PC-A', { sub: '10.1.10.5' }) + dev(70, 210, 'pc', 'PC-B', { sub: '10.1.10.6' }) + rtr(330, 140, 'R1') + dev(630, 70, 'server', 'SRV1', { sub: '10.1.20.10' }) + dev(630, 210, 'server', 'SRV2', { sub: '10.1.20.20' });
    s += wire(94, 72, 302, 132) + wire(94, 208, 302, 148) + wire(360, 132, 610, 76) + wire(360, 148, 610, 204);
    s += side(94, 72, 302, 132, { off: -14, c: 'g', trim: [8, 8] }) + side(360, 132, 610, 76, { off: -14, c: 'g', trim: [8, 8] });
    s += side(94, 208, 302, 148, { off: 14, c: 'r', trim: [8, 40], ng: true });
    s += t(190, 64, 'tcp/443 → 許可', { size: 11.5, fill: C.green, anchor: 'middle' }) + t(196, 238, 'tcp/22 → 破棄', { size: 11.5, fill: C.red });
    s += lbl(296, 200, 'Gi0/0（in）', { anchor: 'end' }) + lbl(370, 182, 'Gi0/1');
    s += term(20, 270, 440, ['ip access-list extended TO-SRV', ' 10 permit tcp 10.1.10.0 0.0.0.255 host 10.1.20.10 eq 443', ' 20 deny   ip 10.1.10.0 0.0.0.255 10.1.20.0 0.0.0.255', ' 30 permit ip any any', 'interface GigabitEthernet0/0', ' ip access-group TO-SRV in'], { size: 10.5 });
    s += t(480, 292, ['*PC-A → SRV1 tcp/443', '行 10 に一致 → 許可', '', '*PC-B → SRV2 tcp/22', '!行 20 に一致 → 破棄'], { size: 12, lh: 19 });
    return svg(720, 270 + termH(6) + 8, s, 'Gi0/0 で受けたパケットを ACL で照合する');
  })();

  // ワイルドカードのビット
  const wcBits = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 140, heads: ['① 10.1.10.0 0.0.0.255: 第 4 オクテットは全ビット無視', '② 10.1.10.0 0.0.0.63: 第 4 オクテットの上位 2 bit まで比較'] });
    let s = P.s;
    const cells = (x, y, bits, kind) => bits.split('').map((b, i) => kind === 'cmp'
      ? box(x + i * 30, y, 28, 22, b === '0' ? '比較' : '無視', { c: b === '0' ? 'b' : 'w', size: 10, bold: b === '0' })
      : box(x + i * 30, y, 28, 22, b, { c: 'w', size: 12, bold: true })).join('');
    [['00111111'.replace(/./g, '1'), '0.0.0.255', '10.1.10.0 〜 10.1.10.255（256 個）'], ['00111111', '0.0.0.63', '10.1.10.0 〜 10.1.10.63（64 個）']].forEach(([wc, w, range], i) => {
      const y = P.ys[i] + 42;
      s += t(40, y + 16, 'アドレス', { size: 12 }) + t(180, y + 16, '10 . 1 . 10 .', { size: 12, mono: true }) + cells(300, y, '00000000');
      s += t(40, y + 46, 'ワイルドカード', { size: 12 }) + t(180, y + 46, ' 0 . 0 .  0 .', { size: 12, mono: true }) + cells(300, y + 30, wc);
      s += t(40, y + 76, '照合', { size: 12, bold: true }) + t(180, y + 76, '24 bit すべて比較', { size: 11.5, fill: C.blue }) + cells(300, y + 60, wc, 'cmp');
      s += t(560, y + 46, ['一致する範囲', '*' + range.split('（')[0], '（' + range.split('（')[1]], { size: 11.5, lh: 18 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'ワイルドカードの 0 は比較、1 は無視');
  })();

  // in と out の照合の位置
  const aclDir = svg(720, 5 * 60 + 4, flowV([['Gi0/0 で受信', 'k'], ['in の ACL', 'b'], ['ルーティング', 'k'], ['out の ACL', 'b'], ['Gi0/1 から送信', 'k']], [
    [0, 0, 'PC-A からのパケット（宛先 10.1.20.10）を Gi0/0 で受ける'],
    [1, 1, 'Gi0/0 に in で付けた ACL で照合する。deny ならここで破棄し、経路表は引かない'],
    [2, 2, '宛先で経路表を引き、出力 IF（Gi0/1）を決める'],
    [3, 3, 'Gi0/1 に out で付けた ACL で照合する。R1 自身が送るパケット（OSPF の Hello、ping）は照合しない'],
    [4, 4, 'Gi0/1 から送信する'],
  ], { bw: 150, gap: 60, nw: 500 }), 'ルータの中で in と out の ACL を照合する位置');

  // 戻りのパケット（ステートレス）
  const aclRet = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 206, heads: ['① Gi0/1 の in の ACL に戻りを許可する行がない', '② 戻りの行を足す: permit tcp host 10.1.20.10 eq 443 10.1.10.0 0.0.0.255'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 90, 'pc', 'PC-A', { sub: '10.1.10.5' }) + rtr(340, y + 90, 'R1') + dev(620, y + 90, 'server', 'SRV1', { sub: '10.1.20.10' });
      s += wire(104, y + 90, 310, y + 90) + wire(370, y + 90, 600, y + 90) + lbl(378, y + 58, 'Gi0/1（in: FROM-SRV）');
      s += side(104, y + 90, 310, y + 90, { off: -16, c: 'b', trim: [8, 8] }) + side(370, y + 90, 600, y + 90, { off: -16, c: 'b', trim: [8, 8] }) + t(220, y + 62, 'SYN（宛先 tcp/443）', { size: 11.5, anchor: 'middle', fill: C.blue });
      if (i) s += side(600, y + 90, 370, y + 90, { off: -16, c: 'g', trim: [8, 8] }) + side(310, y + 90, 104, y + 90, { off: -16, c: 'g', trim: [8, 8] }) + t(220, y + 128, 'SYN/ACK が届く', { size: 11.5, anchor: 'middle', fill: C.green });
      else s += side(600, y + 90, 370, y + 90, { off: -16, c: 'r', trim: [8, 34], ng: true }) + t(490, y + 132, 'SYN/ACK（送信元 tcp/443）', { size: 11.5, anchor: 'middle', fill: C.red });
      s += t(40, y + 164, i ? ['戻りのパケットに一致する行があるので通る。', '戻り用の行は送信元ポート（eq 443）で絞り、ほかの通信は許可しない'] : ['ACL は行きを許可したかを見ない。戻りのパケットも上から照合し、', '一致する行がないので暗黙の deny で破棄する（TCP の接続ができない）'], { size: 11.5, lh: 18, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '戻りのパケットも ACL で照合する');
  })();

  // 行の順番の誤り
  const aclOrder = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 範囲の広い deny が上: tcp/443 も行 10 で破棄される', '② 範囲の狭い permit を上にする: tcp/443 は行 10 で許可'], tones: ['r', 'g'] });
    let s = P.s;
    const dn = 'deny ip 10.1.10.0 0.0.0.255 10.1.20.0 0.0.0.255', pm = 'permit tcp 10.1.10.0 0.0.0.255 host 10.1.20.10 eq 443';
    P.ys.forEach((y, i) => {
      s += box(30, y + 50, 200, 36, '10.1.10.5 → 10.1.20.10:443', { c: 'b', size: 11, bold: true }) + arrow(232, y + 62, 266, y + 58, { c: 'k' });
      s += box(270, y + 42, 420, 30, '10 ' + (i ? pm : dn), { c: i ? 'g' : 'r', size: 11, bold: true, align: 'left' }) + box(270, y + 80, 420, 30, '20 ' + (i ? dn : pm), { c: 'w', size: 11, align: 'left' });
      s += t(270, y + 136, i ? '行 10 に一致して許可。ほかのサーバ宛ては行 20 で破棄される' : '行 10 に一致した時点で照合を終えるので、行 20 の permit は使われない', { size: 11.5, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '行の順番で結果が変わる');
  })();

  // 使用例
  const useAcl = (() => {
    let s = '';
    s += dev(80, 60, 'pc', '社員セグメント', { sub: '10.1.10.0/24' }) + rtr(340, 60, 'R1') + dev(620, 60, 'server', 'SRV1', { sub: '10.1.20.10' });
    s += wire(104, 60, 310, 60) + wire(370, 60, 600, 60) + lbl(300, 46, 'Gi0/0（in: TO-SRV）', { anchor: 'end' }) + lbl(380, 46, 'Gi0/1');
    s += t(620, 132, 'サーバセグメント 10.1.20.0/24', { size: 11, fill: C.sub, anchor: 'middle' });
    s += term(20, 146, 680, ['R1# show ip access-lists TO-SRV', 'Extended IP access list TO-SRV', '!    10 permit tcp 10.1.10.0 0.0.0.255 host 10.1.20.10 eq 443 (1520 matches)', '    20 deny ip 10.1.10.0 0.0.0.255 10.1.20.0 0.0.0.255 (37 matches)', '    30 permit ip any any (98211 matches)', 'R1# show ip interface GigabitEthernet0/0 | include access list', '  Outgoing access list is not set', '!  Inbound  access list is TO-SRV'], { size: 11 });
    return svg(720, 146 + termH(8) + 8, s, '社員セグメントからサーバへの HTTPS だけを許可する');
  })();

  { const S = L('sec-acl');
    S.lead = 'ACL は、送信元・宛先アドレス、プロトコル、ポート番号を条件にした行を上から順に照合し、最初に一致した行の permit / deny でパケットを転送するか破棄するかを決める仕組みです。'
      + '<ul class="lead-pts"><li>どの行にも一致しないパケットは、最後の暗黙の deny で破棄されます。</li><li>状態を持たない（ステートレス）ので、戻りのパケットも行で許可します。</li><li>IF の in（ルーティングの前）か out（ルーティングの後）に付けます。</li><li>ルートマップ・NAT・VTY の対象選びにも使い、その場合の deny は「対象にしない」の意味です。</li></ul>'; }
  NW.addLearnIntro({ 'sec-acl': [{ h: 'ACL とは', fig: aclWhat, memo: 'sec-acl:1', body: {
    need: 'ルータは経路があればどの宛先にも転送します。セグメントを分けても、社員の PC からサーバの管理ポート（SSH など）へ誰でも到達できます。',
    what: 'ACL は IF に付けた行の並びで、パケットの送信元・宛先・プロトコル・ポートを上から照合し、最初に一致した行の動作（permit / deny）を使います。',
    result: 'PC-A の HTTPS は行 10 で許可され、PC-B の SSH は行 20 で破棄されます。サーバセグメント以外への通信は行 30 で許可されます。',
    check: '<code>show ip access-lists TO-SRV</code> で各行の matches（一致したパケット数）を、<code>show ip interface Gi0/0</code> の Inbound access list で付いている ACL を見ます。',
  } }] });
  tag('sec-acl', '評価の順序', 'sec-acl:2');
  append('sec-acl', '評価の順序', [{ fig: aclOrder, memo: 'sec-acl:6', body: {
    need: '許可したい通信を下の行に追加したのに、通信が通らないことがあります。',
    what: 'ACL は最初に一致した行で照合を終えます。範囲の広い deny が上にあると、その範囲に含まれる通信は下の permit まで届きません。',
    result: '範囲の狭い行（host、ポート指定）を上に、範囲の広い行を下に並べます。① の順では tcp/443 も破棄され、行 20 の matches は 0 のままです。',
    check: '<code>show ip access-lists</code> で、許可したい通信を流したときにどの行の matches が増えるかを見ます。',
  } }]);
  append('sec-acl', 'ワイルドカード', [{ fig: wcBits, memo: 'sec-acl:3', body: {
    need: 'サブネットマスクと同じ感覚で 255.255.255.0 と書くと、意図と逆の範囲になります。',
    what: 'ワイルドカードは 32 bit のうち、0 のビットはアドレスと一致することを求め、1 のビットは値を問わない（無視する）指定です。',
    result: '0.0.0.255 は第 4 オクテットを全部無視するので /24 の 256 個、0.0.0.63 は上位 2 bit まで比較するので /26 の 64 個に一致します。',
    check: '<code>show ip access-lists</code> の行の表記（10.1.10.0, wildcard bits 0.0.0.63 など）を見ます。',
  } }]);
  append('sec-acl', '付ける場所と向き', [{ fig: aclDir, memo: 'sec-acl:4', body: {
    need: 'in と out のどちらに付けるかで、照合するパケットとタイミングが変わります。',
    what: 'in の ACL は受信した直後、経路表を引く前に照合します。out の ACL は出力 IF が決まった後、送信する前に照合します。',
    result: 'in で破棄すると経路表を引く処理をしません。out の ACL はルータ自身が送るパケットを照合しないので、ルータからの ping は out の deny で止まりません。',
    check: '<code>show ip interface Gi0/0 | include access list</code> の Inbound / Outgoing の行で、どちらに付いているかを見ます。',
  } }]);
  after('sec-acl', '付ける場所と向き', { h: '戻りのパケット', fig: aclRet, memo: 'sec-acl:5', body: {
    need: 'サーバ側の IF にも ACL を付けると、行きを許可した通信が成立しないことがあります。',
    what: 'ACL は状態を持たず、パケットを 1 つずつ照合します。戻りのパケット（SYN/ACK）は送信元と宛先が逆なので、行きの行には一致しません。',
    result: '戻りに一致する行がないと暗黙の deny で破棄され、TCP の接続ができません。戻りの行を送信元ポート（eq 443）で絞って足すか、状態を持つ FW を使います（sec-fw）。',
    check: 'サーバ側 IF の <code>show ip access-lists FROM-SRV</code> で戻りの行の matches が増えるかを見ます。増えない場合は、最後に <code>deny ip any any log</code> を置いてログで破棄を確かめます。',
  } });
  after('sec-acl', '安全な変更', { h: '使用例: サーバへの HTTPS だけ許可する', fig: useAcl, memo: 'sec-acl:7', body: {
    need: '社員セグメント 10.1.10.0/24 からサーバセグメント 10.1.20.0/24 へは、SRV1（10.1.20.10）の HTTPS だけを許可し、インターネットなどほかの宛先は止めない構成です。',
    what: '拡張 ACL TO-SRV を作り、送信元に近い R1 の Gi0/0 に in で付けます。行 10 で HTTPS を許可、行 20 でサーバセグメントを拒否、行 30 で残りを許可します。',
    result: 'SRV1 の HTTPS は行 10、ほかのサーバ宛ては行 20、インターネット宛ては行 30 に一致します。',
    check: '<code>show ip access-lists TO-SRV</code> の行ごとの matches と、<code>show ip interface Gi0/0</code> の Inbound access list を見ます。',
  }, cfg: [['R1', ['ip access-list extended TO-SRV', ' 10 permit tcp 10.1.10.0 0.0.0.255 host 10.1.20.10 eq 443', ' 20 deny   ip 10.1.10.0 0.0.0.255 10.1.20.0 0.0.0.255', ' 30 permit ip any any', 'interface GigabitEthernet0/0', ' ip access-group TO-SRV in']]] });

  // ================================================================ sec-nat
  // NAT とは: 送信元を書き換え、戻りを元に戻す
  const natWhat = (() => {
    let s = '';
    s += dev(80, 56, 'pc', 'PC', { sub: '192.168.1.20' }) + rtr(380, 56, 'R1') + dev(660, 56, 'server', 'Web', { sub: '198.51.100.5' });
    s += wire(104, 56, 350, 56) + wire(410, 56, 640, 56) + lbl(340, 44, 'Gi0/0 inside', { anchor: 'end' }) + lbl(420, 44, 'Gi0/1 outside');
    s += t(210, 140, 'inside 側（PC と R1 の間）', { size: 12, bold: true, anchor: 'middle' }) + t(550, 140, 'outside 側（R1 とインターネットの間）', { size: 12, bold: true, anchor: 'middle' });
    [60, 400].forEach(x => { s += lbl(x + 75, 162, '送信元', { anchor: 'middle' }) + lbl(x + 225, 162, '宛先', { anchor: 'middle' }); });
    s += t(20, 188, '行き', { size: 12, bold: true }) + pkt(60, 170, [['192.168.1.20:51000', 150, 'w'], ['198.51.100.5:443', 150, 'w']], { size: 11 }) + arrow(364, 185, 396, 185, { c: 'b' }) + pkt(400, 170, [['203.0.113.2:51000', 150, 'b'], ['198.51.100.5:443', 150, 'w']], { size: 11 });
    s += t(20, 236, '戻り', { size: 12, bold: true }) + pkt(60, 218, [['198.51.100.5:443', 150, 'w'], ['192.168.1.20:51000', 150, 'b']], { size: 11 }) + arrow(396, 233, 364, 233, { c: 'b' }) + pkt(400, 218, [['198.51.100.5:443', 150, 'w'], ['203.0.113.2:51000', 150, 'w']], { size: 11 });
    s += term(20, 266, 680, ['R1# show ip nat translations', 'Pro  Inside global      Inside local        Outside local     Outside global', 'tcp  203.0.113.2:51000  192.168.1.20:51000  198.51.100.5:443  198.51.100.5:443'], { size: 11 });
    return svg(720, 266 + termH(3) + 8, s, 'R1 が送信元を書き換え、変換表で戻りを元に戻す');
  })();

  // 静的 NAPT と、変換表にない外からの通信
  const natIn = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 外から 203.0.113.2:443: 静的 NAPT の行で 192.168.1.10:443 に変換', '② 外から 203.0.113.2:22: 変換表に行がないので変換しない'], tones: ['g', 'r'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(90, y + 80, 'cloud', 'インターネット') + rtr(370, y + 80, 'R1', '203.0.113.2') + dev(630, y + 80, 'server', 'Web', { sub: '192.168.1.10' });
      s += wire(128, y + 80, 340, y + 80) + wire(400, y + 80, 610, y + 80);
      s += side(128, y + 80, 340, y + 80, { off: -16, c: i ? 'b' : 'g', trim: [8, 8] }) + t(234, y + 52, i ? '宛先 203.0.113.2:22' : '宛先 203.0.113.2:443', { size: 11.5, anchor: 'middle', fill: i ? C.blue : C.green });
      if (i) s += side(400, y + 80, 610, y + 80, { off: -16, c: 'r', trim: [8, 150], ng: true }) + t(470, y + 116, ['内部には届かない', '（R1 自身宛てとして扱う）'], { size: 11.5, lh: 17, fill: C.red });
      else s += side(400, y + 80, 610, y + 80, { off: -16, c: 'g', trim: [8, 8] }) + t(505, y + 52, '宛先 192.168.1.10:443', { size: 11.5, anchor: 'middle', fill: C.green });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '外から始まる通信が内部に届くのは、静的 NAT の行がある宛先だけ');
  })();

  // 処理順（両方向）
  const natOrd = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 140, heads: ['① inside → outside（PC からインターネットへ）', '② outside → inside（インターネットから PC への戻り）'] });
    let s = P.s;
    const rows = [
      [['in の ACL（Gi0/0）', '送信元 192.168.1.20'], ['ルーティング', '出力 IF を Gi0/1 に決める'], ['NAT（送信元を変換）', '192.168.1.20 → 203.0.113.2'], ['out の ACL（Gi0/1）', '送信元 203.0.113.2']],
      [['in の ACL（Gi0/1）', '宛先 203.0.113.2（変換前）'], ['NAT（宛先を戻す）', '203.0.113.2 → 192.168.1.20'], ['ルーティング', '192.168.1.20 で出力 IF を決める'], ['out の ACL（Gi0/0）', '宛先 192.168.1.20']],
    ];
    rows.forEach((r, i) => { const y = P.ys[i] + 46;
      r.forEach(([h, sub], k) => { const x = 20 + k * 175;
        s += box(x + 6, y, 150, 34, h, { c: h.startsWith('NAT') ? 'b' : 'k', size: 11.5, bold: true }) + t(x + 81, y + 56, sub, { size: 11, anchor: 'middle', fill: C.sub });
        if (k < 3) s += arrow(x + 158, y + 17, x + 179, y + 17, { c: 'k' }); });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'NAT・ACL・ルーティングの処理順（Cisco IOS）');
  })();

  // VPN 宛てを NAT から外さないとき
  const natVpn = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 176, heads: ['① 拠点宛ても NAT する: 暗号 ACL に一致せず、トンネルに入らない', '② 拠点宛てを NAT の対象から外す: 暗号 ACL に一致して ESP で送る'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += lbl(95, y + 46, '送信元', { anchor: 'middle' }) + lbl(205, y + 46, '宛先', { anchor: 'middle' }) + lbl(465, y + 46, '送信元', { anchor: 'middle' }) + lbl(575, y + 46, '宛先', { anchor: 'middle' });
      s += pkt(40, y + 52, [['10.1.1.10', 110, 'w'], ['10.2.0.5', 110, 'w']], { size: 11.5 }) + arrow(266, y + 67, 404, y + 67, { c: 'k', label: i ? 'NAT しない' : 'NAT（送信元を変換）', size: 11 });
      s += pkt(410, y + 52, [[i ? '10.1.1.10' : '203.0.113.1', 110, i ? 'w' : 'r'], ['10.2.0.5', 110, 'w']], { size: 11.5 });
      s += t(40, y + 116, '暗号 ACL（permit ip 10.1.0.0 0.0.255.255 10.2.0.0 0.0.255.255）と照合 → ' + (i ? '一致' : '一致しない'), { size: 11.5, fill: i ? C.green : C.red });
      s += t(40, y + 140, i ? 'ESP で包んで拠点ルータ（198.51.100.1）へ送る' : 'トンネルに入らず平文でインターネットへ出る。10.2.0.5 への経路はインターネットになく届かない', { size: 11.5, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '拠点宛ての通信を NAT するかどうか');
  })();

  // ポートが足りなくなる
  const natPort = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 300 台 × 同時 200 セッション = 60,000: 1 アドレスの約 64,000 に収まる', '② 400 台 × 同時 200 セッション = 80,000: 約 16,000 セッションが変換できない'], tones: ['a', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 52;
    s += lbl(40, y - 8, '203.0.113.2 のポート（1024〜65535）') + bar(40, y, 640, 30, [[60000 / 64512, 'a', '使用中 60,000'], [4512 / 64512, 'w', '']]);
    s += t(40, y + 62, '新しい接続は変換できるが、残りは約 4,500。端末が増えると足りなくなる', { size: 11.5, fill: C.amber });
    y = P.ys[1] + 52;
    s += lbl(40, y - 8, '203.0.113.2 のポート（1024〜65535）') + bar(40, y, 640, 30, [[1, 'r', '使用中 64,512（空きなし）']]);
    s += t(40, y + 62, '空きポートがない間、新しい接続の SYN は変換されず、接続に失敗する。外部アドレスを 2 つにする', { size: 11.5, fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, '1 つの外部アドレスで使えるポートの数');
  })();

  // 使用例
  const useNat = (() => {
    let s = '';
    s += dev(70, 50, 'pc', 'PC', { sub: '192.168.1.20' }) + dev(70, 170, 'server', 'Web', { sub: '192.168.1.10' }) + rtr(350, 110, 'R1') + dev(620, 110, 'cloud', 'インターネット');
    s += wire(94, 54, 320, 104) + wire(90, 166, 320, 116) + wire(380, 110, 582, 110);
    s += lbl(330, 178, 'Gi0/0 inside（PC・Web 側）', { anchor: 'middle' }) + lbl(388, 98, 'Gi0/1 outside 203.0.113.2');
    s += term(20, 230, 680, ['R1# show ip nat translations', 'Pro  Inside global      Inside local        Outside local       Outside global', 'tcp  203.0.113.2:443    192.168.1.10:443    ---                 ---', '!tcp  203.0.113.2:443    192.168.1.10:443    198.51.100.7:50122  198.51.100.7:50122', '!tcp  203.0.113.2:51000  192.168.1.20:51000  198.51.100.5:443    198.51.100.5:443'], { size: 11 });
    s += t(20, 230 + termH(5) + 20, ['1 行目は静的 NAPT の設定そのもの（常にある）。2 行目は外から Web への接続、3 行目は PC からの接続で、', '通信ごとに作られ、タイムアウト（TCP は 24 時間、FIN・RST の後は短い）で消える'], { size: 11.5, lh: 18 });
    return svg(720, 230 + termH(5) + 50, s, '端末の動的 NAPT と、Web サーバの公開');
  })();

  { const S = L('sec-nat');
    S.lead = 'NAT は、ルータ・FW がパケットの IP アドレス（NAPT ではポート番号も）を書き換え、変換の対応を変換表に持って、戻りのパケットを元に戻す仕組みです（RFC 3022）。'
      + '<ul class="lead-pts"><li>プライベートアドレスの端末が、グローバルアドレスでインターネットと通信できます。</li><li>動的 NAPT（Cisco の overload、PAT）では多数の端末が 1 つのアドレスを共有し、ポートで区別します。1 アドレスで同時に約 64,000 です。</li><li>外から始まる通信が届くのは、静的 NAT・静的 NAPT を設定した宛先だけです。</li><li>ACL・ルーティングとの処理順で、どのアドレス（変換前か後か）で書くかが決まります。</li></ul>'; }
  NW.addLearnIntro({ 'sec-nat': [{ h: 'NAT とは', fig: natWhat, memo: 'sec-nat:1', body: {
    need: 'RFC 1918 のプライベートアドレスはインターネットに経路が広告されないので、そのまま送ると戻りのパケットが届きません。',
    what: 'R1 は inside から outside へ出るパケットの送信元を自分のアドレス（203.0.113.2）に書き換え、その対応を変換表に記録します。戻りのパケットは変換表を引いて宛先を元のアドレスに戻します。',
    result: 'PC はプライベートアドレスのまま Web サーバと通信できます。Web サーバからは 203.0.113.2 との通信に見えます。',
    check: '<code>show ip nat translations</code> の Inside local（PC の実アドレス）と Inside global（変換後）の列を見ます。',
  } }] });
  tag('sec-nat', 'PAT（送信元 NAT）', 'sec-nat:2');
  append('sec-nat', '静的 NAT（ポートフォワード）', [{ fig: natIn, memo: 'sec-nat:3', body: {
    need: '動的 NAPT の行は内側から始まった通信でしか作られないので、外から内部のサーバへは届きません。',
    what: '静的 NAT・静的 NAPT は、設定した時点で変換表に常に行があり、外から始まる通信も変換します。',
    result: '203.0.113.2:443 宛ては 192.168.1.10:443 に変換されて Web に届きます。行のないポート（22 など）宛ては変換されず、R1 自身宛てとして扱われるので、内部には届きません。',
    check: '<code>show ip nat translations</code> で、Outside global が --- の静的な行があるかを見ます。外部から接続し、相手のアドレスの行が増えるかを見ます。',
  } }]);
  append('sec-nat', 'NAT と ACL の処理順', [{ fig: natOrd, memo: 'sec-nat:4', body: {
    need: 'outside 側の ACL を内部のアドレスで書くと、公開サーバへの通信が許可されません。',
    what: 'Cisco IOS では、inside → outside はルーティングの後に NAT、outside → inside はルーティングの前に NAT を行います。ACL は in が最初、out が最後です。',
    result: 'outside 側の in の ACL は変換前（203.0.113.2）、inside 側の out の ACL は変換後（192.168.1.20）のアドレスで書きます。機種によって順番が違うので（ASA 8.3 以降は ACL に実アドレス）、機種の資料で確かめます。',
    check: '<code>show ip access-lists</code> の matches が増える行と、<code>show ip nat translations</code> の行を同じ通信で見比べます。',
  } }]);
  append('sec-nat', 'VPN 宛ては NAT から外す', [{ fig: natVpn, memo: 'sec-nat:5', body: {
    need: 'インターネット向けの NAT を設定した後に拠点間 VPN を足すと、拠点宛ての通信がトンネルに入らないことがあります。',
    what: '本社ルータは NAT の後のアドレスで暗号 ACL（IPsec の対象）を照合します。拠点宛ても NAT すると、送信元が 203.0.113.1 になり、暗号 ACL（10.1.0.0/16 → 10.2.0.0/16）に一致しません。',
    result: 'NAT の対象を決める ACL で拠点宛て（10.2.0.0/16）を deny して変換から外すと、暗号 ACL に一致し、ESP で拠点へ送られます。',
    check: '<code>show crypto ipsec sa</code> の #pkts encaps が増えるか、<code>show ip nat translations</code> に拠点宛ての行がないかを見ます。',
  } }]);
  after('sec-nat', 'VPN 宛ては NAT から外す', { h: 'ポートの数', fig: natPort, memo: 'sec-nat:6', body: {
    need: '動的 NAPT で端末を増やし続けると、ある時点から一部の端末だけ新しい接続に失敗するようになります。',
    what: '動的 NAPT は通信ごとに外部アドレスのポートを 1 つ使います。1 つのアドレスで使えるのは 1024〜65535 の約 64,000 です。',
    result: '同時セッションの合計がポートの数を超えると、空きが出るまで新しい接続を変換できません。端末数 × 1 台あたりの同時セッション数で見積もり、足りなければ外部アドレスを増やします（プール）。',
    check: '<code>show ip nat statistics</code> の Total active translations を見ます。外部アドレスごとの行の数は <code>show ip nat translations | count 203.0.113.2</code> で数えます。',
  } });
  after('sec-nat', 'ポートの数', { h: '使用例: 端末の NAPT とサーバの公開', fig: useNat, memo: 'sec-nat:7', body: {
    need: 'R1 の Gi0/0（inside）に 192.168.1.0/24、Gi0/1（outside）が 203.0.113.2 でプロバイダへつながります。端末はインターネットへ出て、Web サーバ 192.168.1.10:443 は外から接続できるようにします。',
    what: '端末は Gi0/1 のアドレスで動的 NAPT（overload）し、Web サーバは Gi0/1 のアドレスのポート 443 で静的 NAPT します。',
    result: 'PC の通信は 203.0.113.2:51000 などに変換され、外から 203.0.113.2:443 への接続は 192.168.1.10:443 に届きます。',
    check: '<code>show ip nat translations</code> で、静的な行（Outside が ---）と、通信ごとの行の Inside local / Inside global を見ます。',
  }, cfg: [['R1', ['interface GigabitEthernet0/0', ' ip nat inside', 'interface GigabitEthernet0/1', ' ip nat outside', 'access-list 1 permit 192.168.1.0 0.0.0.255', 'ip nat inside source list 1 interface GigabitEthernet0/1 overload', 'ip nat inside source static tcp 192.168.1.10 443 interface GigabitEthernet0/1 443']]] });

  // ================================================================ sec-fw
  // ステートフル FW とは: ACL との比較
  const fwWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 210, heads: ['① ACL（ステートレス）: 行きと戻りの両方に行が要る', '② ステートフル FW: 行きのポリシーだけで、戻りはセッション表で通る'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 84, 'pc', 'PC', { sub: '10.1.10.11' }) + dev(340, y + 84, i ? 'fw' : 'router', i ? 'FW1' : 'R1') + dev(620, y + 84, 'server', 'Web', { sub: '198.51.100.7' });
      s += wire(104, y + 84, 310, y + 84) + wire(370, y + 84, 600, y + 84);
      s += side(104, y + 84, 310, y + 84, { off: -16, c: 'b', trim: [8, 8] }) + side(370, y + 84, 600, y + 84, { off: -16, c: 'b', trim: [8, 8] }) + t(220, y + 56, '行き（宛先 tcp/443）', { size: 11.5, anchor: 'middle', fill: C.blue });
      s += side(600, y + 84, 370, y + 84, { off: -16, c: 'g', trim: [8, 8] }) + side(310, y + 84, 104, y + 84, { off: -16, c: 'g', trim: [8, 8] }) + t(490, y + 124, '戻り（送信元 tcp/443）', { size: 11.5, anchor: 'middle', fill: C.green });
      s += t(40, y + 162, i ? ['ポリシー: inside → outside、tcp/443 を許可（1 行）', 'セッション表: 10.1.10.11:51000 ⇔ 198.51.100.7:443（戻りはこの行に一致して通る）'] : ['行き: permit tcp 10.1.10.0 0.0.0.255 any eq 443', '戻り: permit tcp any eq 443 10.1.10.0 0.0.0.255（戻り用の行を別に書く）'], { size: 11.5, lh: 19 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'ACL とステートフル FW の戻りの扱い');
  })();

  // TCP の状態とセッション表の行
  const fwTcp = (() => {
    let s = seq([['PC', 90], ['FW1', 300], ['Web', 640]], [
      ['PC', 'Web', 'SYN（10.1.10.11:51000 → 198.51.100.7:443）', 'b'],
      ['FW1', 'FW1', 'ポリシーで許可 → 行を作る', 'k'],
      ['Web', 'PC', 'SYN/ACK', 'b'],
      ['PC', 'Web', 'ACK', 'b'],
      ['FW1', 'FW1', '状態: 確立（以後ポリシーを見ない）', 'g'],
      ['PC', 'Web', 'データ', 'b'],
      ['Web', 'PC', 'データ', 'b'],
      ['PC', 'Web', 'FIN', 'b'],
      ['Web', 'PC', 'FIN', 'b'],
      ['FW1', 'FW1', '状態: 終了 → 行を削除', 'k'],
    ], { gap: 30 });
    const y = 30 + 10 * 30 + 20;
    s += term(20, y, 680, ['FW1# show conn', '1 in use, 12 most used', '!TCP outside 198.51.100.7:443 inside 10.1.10.11:51000, idle 0:00:02, bytes 18342, flags UIO'], { size: 11 });
    s += t(20, y + termH(3) + 20, 'flags の U は確立、I は入りのデータ、O は出のデータを通したことを示す（Cisco ASA）', { size: 11.5, fill: C.sub });
    return svg(720, y + termH(3) + 30, s, 'TCP の状態とセッション表の行');
  })();

  // 冗長化とセッション同期
  const fwSync = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 220, heads: ['① セッション同期なし: FW2 に行がなく、確立済みの通信が切れる', '② セッション同期あり: FW2 にも同じ行があり、通信が続く'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(60, y + 110, 'pc', 'PC') + dev(230, y + 62, 'fw', 'FW1', { sub: '' }) + dev(230, y + 168, 'fw', 'FW2') + dev(410, y + 110, 'server', 'Web');
      s += wire(82, y + 104, 202, y + 66, { c: 'r', dash: true }) + wire(82, y + 116, 202, y + 162) + wire(258, y + 66, 390, y + 104, { c: 'r', dash: true }) + wire(258, y + 162, 390, y + 116);
      s += wire(230, y + 102, 230, y + 148, { dash: true }) + lbl(238, y + 130, '同期用');
      s += t(266, y + 44, '✕', { size: 18, bold: true, fill: C.red });
      if (i) s += side(82, y + 116, 202, y + 162, { off: 14, c: 'g', trim: [8, 8] }) + side(258, y + 162, 390, y + 116, { off: 14, c: 'g', trim: [8, 8] });
      else s += side(82, y + 116, 202, y + 162, { off: 14, c: 'r', trim: [8, 34], ng: true });
      s += t(470, y + 70, i ? ['FW1 のセッション表を同期用リンクで', 'FW2 に送っておく。', 'FW2 にも 10.1.10.11:51000 ⇔', '198.51.100.7:443 の行があるので、', '確立済みの通信が続く'] : ['FW1 が止まり FW2 が Active になる。', 'FW2 のセッション表に、FW1 で', '始まった通信の行がない。', '確立済みの TCP のパケットは', 'SYN ではないので破棄される'], { size: 12, lh: 20, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'Active/Standby の FW とセッション同期');
  })();

  // 使用例
  const useFw = (() => {
    let s = '';
    s += zone(20, 70, 200, 120, 'inside 10.1.0.0/16') + zone(480, 10, 220, 110, 'outside') + zone(480, 140, 220, 110, 'DMZ 172.16.1.0/24');
    s += dev(120, 136, 'pc', '社員 PC') + dev(340, 136, 'fw', 'FW1') + dev(590, 70, 'cloud', 'インターネット') + dev(590, 196, 'server', 'Web', { sub: '172.16.1.10' });
    s += wire(144, 136, 312, 136) + wire(368, 128, 552, 76) + wire(368, 144, 572, 192);
    s += table(20, 270, [110, 110, 120, 140, 200], [['送信元ゾーン', '宛先ゾーン', '宛先', 'サービス', '動作'], ['inside', 'outside', 'any', 'HTTP、HTTPS、DNS', '許可'], ['outside', 'DMZ', '172.16.1.10', 'HTTPS', '許可'], ['DMZ', 'inside', 'any', 'any', '拒否']], { hl: (r, c) => c === 4 && r > 0 ? (r === 3 ? 'r' : 'g') : null });
    s += term(20, 380, 680, ['FW1# show conn address 172.16.1.10', '!TCP outside 203.0.113.50:50812 dmz 172.16.1.10:443, idle 0:00:01, bytes 5120, flags UIOB'], { size: 11 });
    return svg(720, 380 + termH(2) + 8, s, '社内・インターネット・DMZ の 3 ゾーンのポリシー');
  })();

  { const S = L('sec-fw');
    S.lead = 'ステートフル FW は、通過する通信をセッション（送信元・宛先アドレス、プロトコル、ポートの組）ごとにセッション表に記録し、ポリシーで許可した行きと、そのセッションの戻りだけを通す機器です。'
      + '<ul class="lead-pts"><li>行きを許可すれば、戻りはセッション表で通ります。ACL のように戻りの行は書きません。</li><li>セッション表にないパケット（外から始まる通信、途中から来た TCP）は破棄します。</li><li>行きと戻りが同じ FW を通らないと（非対称ルーティング）、戻りが破棄されます。</li><li>ゾーン（inside・outside・DMZ）の組ごとにポリシーを書きます。</li></ul>'; }
  NW.addLearnIntro({ 'sec-fw': [{ h: 'ステートフル FW とは', fig: fwWhat, memo: 'sec-fw:1', body: {
    need: 'ACL で戻りを許可するには、送信元ポート 443 からクライアントの任意のポート宛てを広く開ける行が要り、その行に一致する外からの通信も通ってしまいます。',
    what: 'ステートフル FW は、ポリシーで許可した最初のパケットでセッション表に行を作り、2 番目以降のパケットと戻りのパケットはこの行と照合して通します。',
    result: 'ポリシーは行きの 1 行だけで、戻りは自分が通した通信に限って通ります。セッション表にない外からのパケットは破棄されます。',
    check: 'Cisco ASA なら <code>show conn</code> で、通信ごとの行（プロトコル、両端のアドレス:ポート、idle、flags）を見ます。',
  } }] });
  tag('sec-fw', 'ステートフル検査', 'sec-fw:2');
  tag('sec-fw', 'ゾーン', 'sec-fw:3');
  append('sec-fw', 'ステートフル検査', [{ fig: fwTcp, memo: 'sec-fw:4', body: {
    need: 'セッション表の行がいつ作られ、いつ消えるかが分からないと、長い無通信で接続が切れる原因や、表の上限の見積もりができません。',
    what: 'TCP は SYN をポリシーで照合して行を作り、3 ウェイハンドシェイクが終わると確立、FIN・RST で終了して行を消します。UDP・ICMP は最初のパケットで行を作り、無通信が続くとアイドルタイムアウトで消します。',
    result: 'SYN 以外で始まる TCP のパケットや、順序の合わないパケットは破棄されます。アイドルタイムアウト（ASA 既定: TCP 1 時間、UDP 2 分）を超えて無通信のアプリケーションは、次のパケットで切れます。',
    check: '<code>show conn</code> の idle（最後のパケットからの時間）と flags を見ます。破棄の理由は <code>show asp drop</code> の tcp-not-syn などで見ます。',
  } }]);
  tag('sec-fw', '非対称ルーティング', 'sec-fw:5');
  after('sec-fw', 'ポリシーの書き方', { h: '冗長化とセッション同期', fig: fwSync, memo: 'sec-fw:6', body: {
    need: 'FW を 2 台にしても、切り替わった FW が今までの通信を知らなければ、切替の瞬間に確立済みの通信がすべて切れます。',
    what: 'Active/Standby の 2 台は、Active のセッション表を同期用リンクで Standby に送り続けます（ASA の stateful failover など）。',
    result: '切り替わった FW2 にも同じ行があるので、確立済みの TCP がそのまま通ります。同期しないと、SYN 以外のパケットとして破棄され、アプリケーションの再接続が要ります。',
    check: 'ASA なら <code>show failover</code> の Stateful Failover Logical Update Statistics（xmit・rcv の数）と、Standby で <code>show conn count</code> が Active と同じくらいかを見ます。',
  } });
  after('sec-fw', '冗長化とセッション同期', { h: '使用例: 3 ゾーンのポリシー', fig: useFw, memo: 'sec-fw:7', body: {
    need: '社内（inside）、インターネット（outside）、公開 Web サーバを置く DMZ の 3 つを FW1 でつなぎます。Web サーバが侵入されても、社内には入れないようにします。',
    what: 'ゾーンの組ごとに、inside → outside は Web と DNS、outside → DMZ は Web サーバの HTTPS だけ許可し、DMZ → inside は拒否します。',
    result: '社員の Web 閲覧と、外から Web サーバへの HTTPS が通ります。戻りはセッション表で通ります。Web サーバから社内へは、どのポートも通りません。',
    check: '<code>show conn address 172.16.1.10</code> で Web サーバへのセッション、<code>show access-list</code> の hitcnt でポリシーの行ごとの一致数を見ます。',
  } });
  // ================================================================ sec-vpn
  const br = (x1, x2, y, label, c = 'k') => wire(x1, y, x2, y, { c }) + wire(x1, y - 6, x1, y, { c }) + wire(x2, y - 6, x2, y, { c }) + t((x1 + x2) / 2, y + 16, label, { size: 11, anchor: 'middle', fill: c === 'b' ? C.blue : C.sub });
  // ESP トンネルモードのパケット形式と NAT-T
  const espFmt = (() => {
    let s = '';
    s += t(40, 30, '① ESP トンネルモード', { size: 12, bold: true });
    s += pkt(40, 40, [['新 IP（proto 50）', 120, 'w'], ['ESP（SPI・Seq）', 110, 'w'], ['元の IP', 90, 'b'], ['TCP・データ', 150, 'b'], ['ESP トレーラ', 90, 'b'], ['ICV', 60, 'w']], { size: 11 });
    s += br(270, 600, 84, '暗号化する範囲（外から読めない）', 'b') + br(160, 600, 124, '認証する範囲（ICV で改ざんを検出）');
    s += t(40, 176, '② NAT-T（途中に NAT があるとき）: UDP 4500 のヘッダを足す', { size: 12, bold: true });
    s += pkt(40, 186, [['新 IP（proto 17）', 120, 'w'], ['UDP 4500', 70, 'w'], ['ESP（SPI・Seq）', 110, 'w'], ['元の IP', 80, 'b'], ['TCP・データ', 120, 'b'], ['ESP トレーラ', 90, 'b'], ['ICV', 60, 'w']], { size: 11 });
    s += br(340, 630, 230, '暗号化する範囲', 'b');
    s += t(40, 270, '新 IP ヘッダの送信元・宛先は両端のルータの外部アドレス（203.0.113.1 → 198.51.100.1）', { size: 11.5, fill: C.sub });
    return svg(720, 284, s, 'ESP のパケット形式');
  })();

  // IKEv2 のやり取り
  const ikev2 = (() => {
    let s = seq([['本社 HQ', 110], ['拠点 BR1', 610]], [
      ['本社 HQ', '拠点 BR1', 'IKE_SA_INIT 要求: 暗号方式の提案・DH 公開値・nonce', 'b'],
      ['拠点 BR1', '本社 HQ', 'IKE_SA_INIT 応答: 選んだ方式・DH 公開値・nonce', 'b'],
      ['本社 HQ', '本社 HQ', '両端で IKE SA の鍵ができる。以後のメッセージは暗号化する', 'k'],
      ['本社 HQ', '拠点 BR1', 'IKE_AUTH 要求: ID・認証値・Child SA の提案・TS', 'b'],
      ['拠点 BR1', '本社 HQ', 'IKE_AUTH 応答: ID・認証値・選んだ方式・TS', 'b'],
      ['本社 HQ', '本社 HQ', 'IKE SA と最初の Child SA（IPsec SA）ができ、ESP で送れる', 'g'],
    ], { gap: 40 });
    s += t(20, 30 + 6 * 40 + 34, ['TS（Traffic Selector）: 暗号化する通信の範囲（10.1.0.0/16 ⇔ 10.2.1.0/24）', 'IKEv1 は Phase 1（Main Mode 6 メッセージ）と Phase 2（Quick Mode 3 メッセージ）。IKEv2 は 4 メッセージ'], { size: 11.5, lh: 19, fill: C.sub });
    return svg(720, 30 + 6 * 40 + 60, s, 'IKEv2 の 2 つの交換（UDP 500）');
  })();

  // SA は片方向
  const saDir = (() => {
    let s = '';
    s += rtr(110, 60, 'HQ', '203.0.113.1') + rtr(610, 60, 'BR1', '198.51.100.1') + wire(140, 60, 580, 60);
    s += side(140, 60, 580, 60, { off: -16, c: 'b', trim: [10, 10] }) + t(360, 34, 'HQ → BR1 の SA（SPI 0xC1A2B3D4）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(580, 60, 140, 60, { off: -16, c: 'b', trim: [10, 10] }) + t(360, 100, 'BR1 → HQ の SA（SPI 0x5E6F7A8B）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += term(20, 130, 680, ['HQ# show crypto ipsec sa', '   local  ident (addr/mask/prot/port): (10.1.0.0/255.255.0.0/0/0)', '   remote ident (addr/mask/prot/port): (10.2.1.0/255.255.255.0/0/0)', '!    #pkts encaps: 15230, #pkts encrypt: 15230, #pkts digest: 15230', '!    #pkts decaps: 14876, #pkts decrypt: 14876, #pkts verify: 14876', '     inbound esp sas:', '!      spi: 0x5E6F7A8B(1584364171)', '     outbound esp sas:', '!      spi: 0xC1A2B3D4(3248665556)'], { size: 11 });
    return svg(720, 130 + termH(9) + 8, s, 'Child SA は送信用と受信用の 2 つ');
  })();

  // 止まる場所と原因
  const vpnFail = svg(720, 4 * 80 + 4, flowV([['IKE_SA_INIT', 'k'], ['IKE_AUTH', 'k'], ['Child SA 確立', 'g'], ['ESP の送受信', 'k']], [
    [0, 0, ['!方式（暗号・整合性・DH グループ）が合わない → NO_PROPOSAL_CHOSEN', '!UDP 500 が途中で止められている → 応答がなく再送だけ']],
    [1, 1, ['!事前共有鍵・ID が合わない → AUTHENTICATION_FAILED', '!暗号化する範囲（TS）が合わない → TS_UNACCEPTABLE']],
    [2, 2, 'show crypto ikev2 sa が READY、show crypto ipsec sa に inbound / outbound の SPI がある'],
    [3, 3, ['!#pkts encaps だけ増え decaps が 0 → 相手からの ESP が届かない', '!（相手側の経路、NAT からの除外、途中の FW の ESP・UDP 4500）']],
  ], { bw: 150, gap: 80, nw: 500 }), 'IPsec VPN が止まる段階と、debug・show に出る原因');

  // MTU と MSS
  const vpnMtu = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 140, heads: ['① 1500 バイトのパケットをそのまま包む: 回線の MTU 1500 を超える', '② TCP MSS を 1360 にする: 包んでも 1500 以内'], tones: ['r', 'g'] });
    let s = P.s;
    const sc = 0.4, mark = y => wire(40 + 1500 * sc, y - 14, 40 + 1500 * sc, y + 44, { c: 'r', dash: true }) + t(40 + 1500 * sc, y - 18, '回線の MTU 1500', { size: 11, anchor: 'middle', fill: C.red });
    let y = P.ys[0] + 56;
    s += bar(40, y, 1600 * sc, 30, [[1500 / 1600, 'b', '元のパケット 1500'], [73 / 1600, 'r', ''], [27 / 1600, 'w', '']]) + mark(y);
    s += t(40, y + 56, 'ESP・新 IP ヘッダなど約 60〜80 バイトが増えて約 1573。断片化されるか、DF ビットがあると破棄される', { size: 11.5, fill: C.red });
    y = P.ys[1] + 56;
    s += bar(40, y, 1600 * sc, 30, [[1400 / 1600, 'b', '元のパケット 1400（TCP データ 1360 + ヘッダ 40）'], [73 / 1600, 'k', ''], [127 / 1600, 'w', '']]) + mark(y);
    s += t(40, y + 56, '包んだ後も約 1473 で 1500 以内。ip tcp adjust-mss 1360 で SYN の MSS を書き換える', { size: 11.5, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, 'カプセル化で増える分と MTU');
  })();

  // 使用例
  const useVpn = (() => {
    let s = '';
    s += dev(60, 70, 'server', 'HQ LAN', { sub: '10.1.0.0/16' }) + rtr(210, 70, 'HQ', '203.0.113.1') + dev(360, 70, 'cloud', 'インターネット') + rtr(510, 70, 'BR1', '198.51.100.1') + dev(660, 70, 'pc', 'BR1 LAN', { sub: '10.2.1.0/24' });
    s += wire(80, 70, 180, 70) + wire(240, 70, 316, 70) + wire(398, 70, 480, 70) + wire(540, 70, 636, 70);
    s += `<rect x="246" y="52" width="228" height="36" rx="18" fill="none" stroke="${C.blue}" stroke-width="1.6" stroke-dasharray="6 4"/>` + t(380, 40, 'Tunnel1（172.31.0.1 ⇔ 172.31.0.2、IPsec）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += term(20, 140, 680, ['HQ# show crypto ikev2 sa', ' Tunnel-id Local               Remote              fvrf/ivrf  Status', '!1         203.0.113.1/500     198.51.100.1/500    none/none  READY', 'HQ# show crypto session', 'Interface: Tunnel1', '!Session status: UP-ACTIVE', 'HQ# show ip route 10.2.1.0', '!S     10.2.1.0/24 is directly connected, Tunnel1'], { size: 11 });
    return svg(720, 140 + termH(8) + 8, s, '本社と拠点を IKEv2 のルートベース VPN でつなぐ');
  })();

  { const S = L('sec-vpn');
    S.lead = 'IPsec VPN は、IP パケットを暗号化・認証して別の IP ヘッダで包み（トンネルモード）、インターネットを経由して拠点間や端末と拠点の間をつなぐ方式です。'
      + '<ul class="lead-pts"><li>鍵と方式は IKEv2（RFC 7296、UDP 500）で両端が決め、データは ESP（RFC 4303、IP プロトコル 50）で運びます。</li><li>両端で暗号方式・認証（事前共有鍵など）・暗号化する範囲を合わせないと、SA ができません。</li><li>SA は片方向なので、送信用と受信用の 2 つができます。</li><li>包む分だけ MTU が減るので、TCP の MSS を下げます。</li></ul>'; }
  tag('sec-vpn', 'IPsec の仕組み', 'sec-vpn:1');
  append('sec-vpn', 'IPsec の仕組み', [{ fig: espFmt, memo: 'sec-vpn:3', body: {
    need: 'パケットのどこが暗号化され、どこが読めるのかが分からないと、途中の FW で何を許可するか、キャプチャで何が見えるかを判断できません。',
    what: 'トンネルモードの ESP は、元の IP パケット全体を暗号化し、その前に ESP ヘッダ（SPI・シーケンス番号）と新しい IP ヘッダを付け、最後に ICV（認証値）を付けます。',
    result: '途中の機器から見えるのは新 IP ヘッダ（両端の外部アドレス、プロトコル 50）と SPI だけです。途中に NAT があると、ESP にはポートがないので、UDP 4500 で包む NAT-T を使います。',
    check: '外側でキャプチャし、ESP（ip.proto == 50）か UDP 4500 のパケットに SPI があることを見ます。<code>show crypto ipsec sa</code> の in use settings（Tunnel、UDP-Encaps）で方式を見ます。',
  } }]);
  append('sec-vpn', 'IKE の 2 段階', [{ fig: ikev2, memo: 'sec-vpn:2', body: {
    need: '暗号化に使う鍵を、両端があらかじめ持っておくことはできません。インターネット上で鍵と方式を安全に決める手順が必要です。',
    what: 'IKEv2 は、IKE_SA_INIT で方式を選んで DH で鍵の元を共有し、暗号化した IKE_AUTH で相手を認証して、データ用の Child SA（IPsec SA）の方式と範囲を決めます。',
    result: '4 つのメッセージで IKE SA と最初の Child SA ができ、ESP でデータを送れるようになります。どちらの交換で止まったかで、原因の範囲が分かります。',
    check: '<code>show crypto ikev2 sa</code> の Status が READY か、<code>debug crypto ikev2</code> でどの交換のどのエラーかを見ます。',
  } }, { fig: saDir, memo: 'sec-vpn:4', body: {
    need: '「VPN は上がっているのに片方向しか通らない」とき、どちらの向きで止まっているかを分けて見る必要があります。',
    what: 'Child SA は片方向で、HQ → BR1 の SA と BR1 → HQ の SA がそれぞれ別の SPI を持ちます。HQ の outbound の SPI は BR1 の inbound の SPI と同じです。',
    result: '送信の数（encaps）と受信の数（decaps）を別に数えられます。encaps だけ増えて decaps が増えないなら、BR1 → HQ の向きで止まっています。',
    check: 'HQ で <code>show crypto ipsec sa</code> の #pkts encaps / decaps と inbound / outbound の spi を、BR1 の表示と突き合わせます。',
  } }]);
  after('sec-vpn', 'IKE の 2 段階', { h: '止まる段階と原因', fig: vpnFail, memo: 'sec-vpn:5', body: {
    need: 'VPN が上がらないとき、設定を端から見比べるだけでは時間がかかります。',
    what: 'IKE_SA_INIT・IKE_AUTH・ESP の送受信のどの段階で止まっているかを、show と debug で特定します。段階ごとに起きる原因は決まっています。',
    result: 'NO_PROPOSAL_CHOSEN なら方式、AUTHENTICATION_FAILED なら鍵・ID、TS_UNACCEPTABLE なら範囲、encaps だけ増えるなら相手側か途中の経路、と調べる先を絞れます。',
    check: '<code>show crypto ikev2 sa</code>、<code>show crypto ipsec sa</code>、<code>debug crypto ikev2</code> を両端で見ます。',
  } });
  after('sec-vpn', '止まる段階と原因', { h: 'MTU と MSS', fig: vpnMtu, memo: 'sec-vpn:6', body: {
    need: 'VPN を通すと、ping や小さな通信は通るのに、大きいファイルの転送や一部の HTTPS だけが止まることがあります。',
    what: 'ESP で包むと、新 IP ヘッダ・ESP ヘッダ・IV・トレーラ・ICV で約 60〜80 バイト増えます。元が 1500 バイトだと、回線の MTU 1500 を超えます。',
    result: '超えたパケットは断片化されるか、DF ビット付きなら破棄されます。トンネル IF に ip mtu 1400 と ip tcp adjust-mss 1360 を設定すると、TCP の大きさが包んだ後も 1500 以内になります。',
    check: '<code>ping 10.2.1.10 size 1500 df-bit</code> と size 1400 で通るかを比べます。<code>show interfaces Tunnel1</code> の MTU を見ます。',
  } });
  after('sec-vpn', 'MTU と MSS', { h: '使用例: 本社と拠点のルートベース VPN', fig: useVpn, memo: 'sec-vpn:7', body: {
    need: '本社（LAN 10.1.0.0/16、外部 203.0.113.1）と拠点 BR1（LAN 10.2.1.0/24、外部 198.51.100.1）を、インターネット経由で暗号化してつなぎます。',
    what: 'IKEv2（AES-256、SHA-256、DH グループ 19、事前共有鍵）と ESP で、トンネル IF（VTI）を使うルートベースの VPN にします。拠点宛ての経路は Tunnel1 に向けます。',
    result: '10.1.0.0/16 と 10.2.1.0/24 の間の通信は Tunnel1 に入り、外側の宛先 198.51.100.1 の ESP パケットになります。',
    check: '<code>show crypto ikev2 sa</code> が READY、<code>show crypto session</code> が UP-ACTIVE、<code>show crypto ipsec sa</code> の encaps / decaps が両方増えるかを見ます。',
  }, cfg: [['HQ（要点）', ['crypto ikev2 proposal P1', ' encryption aes-cbc-256', ' integrity sha256', ' group 19', 'crypto ipsec profile VPN', ' set transform-set TS', ' set ikev2-profile BR1', 'interface Tunnel1', ' ip address 172.31.0.1 255.255.255.252', ' ip mtu 1400', ' ip tcp adjust-mss 1360', ' tunnel source GigabitEthernet0/1', ' tunnel destination 198.51.100.1', ' tunnel mode ipsec ipv4', ' tunnel protection ipsec profile VPN', 'ip route 10.2.1.0 255.255.255.0 Tunnel1']]] });

  // ================================================================ sec-nac
  // 802.1X とは: 認証の前後のポート
  const nacWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['① 認証前（unauthorized）: EAPOL 以外は破棄', '② 認証後（authorized）: 通常の通信を通す'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 90, 'pc', 'PC-1') + dev(340, y + 90, 'switch', 'SW1', { sub: 'Gi1/0/1' }) + dev(610, y + 90, 'cloud', '社内ネットワーク');
      s += wire(104, y + 90, 306, y + 90) + wire(374, y + 90, 566, y + 90);
      s += side(104, y + 90, 306, y + 90, { off: -16, c: 'g', trim: [8, 8] }) + t(205, y + 62, 'EAPOL（認証のやり取り）', { size: 11.5, anchor: 'middle', fill: C.green });
      if (i) s += side(104, y + 90, 306, y + 90, { off: 16, c: 'g', trim: [8, 8] }) + side(374, y + 90, 566, y + 90, { off: 16, c: 'g', trim: [8, 8] }) + t(470, y + 128, 'DHCP・ARP・HTTP なども通る', { size: 11.5, anchor: 'middle', fill: C.green });
      else s += side(104, y + 90, 306, y + 90, { off: 16, c: 'r', trim: [8, 34], ng: true }) + t(190, y + 128, 'DHCP・ARP・HTTP', { size: 11.5, anchor: 'middle', fill: C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '認証の前後でポートが通すもの');
  })();

  // 3 者の役割と区間
  const nacRoles = (() => {
    let s = '';
    s += dev(90, 60, 'pc', 'PC-1', { sub: 'サプリカント' }) + dev(360, 60, 'switch', 'SW1', { sub: 'オーセンティケータ' }) + dev(630, 60, 'server', 'RADIUS', { sub: '認証サーバ 10.9.0.10' });
    s += wire(114, 60, 326, 60) + wire(394, 60, 610, 60);
    s += box(90, 130, 270, 32, 'EAPOL（Ethertype 0x888E、L2 フレーム）', { c: 'w', size: 11.5 }) + box(360, 130, 270, 32, 'RADIUS（UDP 1812、IP パケット）', { c: 'w', size: 11.5 });
    s += box(90, 176, 540, 32, 'EAP（認証の中身。SW1 は EAPOL と RADIUS の間で載せ替えて中継するだけ）', { c: 'b', size: 11.5, bold: true });
    return svg(720, 218, s, '端末・スイッチ・認証サーバと、それぞれの区間で運ぶもの');
  })();

  // EAP のやり取り
  const eapSeq = (() => {
    const s = seq([['PC-1', 90], ['SW1', 360], ['RADIUS', 630]], [
      ['SW1', 'PC-1', 'EAP-Request/Identity', 'b'],
      ['PC-1', 'SW1', 'EAP-Response/Identity（user1）', 'b'],
      ['SW1', 'RADIUS', 'Access-Request（EAP-Message）', 'b'],
      ['RADIUS', 'SW1', 'Access-Challenge（EAP-Request/TLS）', 'b'],
      ['SW1', 'PC-1', 'EAP-Request/TLS', 'b'],
      ['PC-1', 'SW1', 'EAP-Response/TLS', 'b'],
      ['SW1', 'SW1', '… TLS が終わるまで繰り返す', 'k'],
      ['RADIUS', 'SW1', 'Access-Accept（EAP-Success、VLAN 10）', 'g', { bold: true }],
      ['SW1', 'PC-1', 'EAP-Success', 'g', { bold: true }],
      ['SW1', 'SW1', 'Gi1/0/1 を authorized にする', 'g'],
    ], { gap: 34 });
    return svg(720, 30 + 10 * 34 + 14, s, 'EAP-TLS のやり取り');
  })();

  // 動的 VLAN
  const dynVlan = (() => {
    let s = '';
    s += dev(60, 60, 'server', 'RADIUS') + table(110, 10, [210, 90], [['Access-Accept の属性', '値'], ['Tunnel-Type (64)', 'VLAN (13)'], ['Tunnel-Medium-Type (65)', '802 (6)'], ['Tunnel-Private-Group-Id (81)', '10']], { hl: (r, c) => r === 3 ? 'b' : null });
    s += arrow(416, 62, 556, 62, { c: 'b', label: 'Access-Accept', size: 11 }) + dev(600, 62, 'switch', 'SW1', { sub: 'Gi1/0/1: VLAN 99 → 10' });
    s += term(20, 132, 680, ['SW1# show access-session interface Gi1/0/1 details', '            Interface:  GigabitEthernet1/0/1', '          MAC Address:  0050.56aa.0101', '            User-Name:  user1', '!               Status:  Authorized', 'Server Policies:', '!           Vlan Group:  Vlan: 10', 'Method status list:', '       Method           State', '        dot1x           Authc Success'], { size: 11 });
    return svg(720, 132 + termH(10) + 8, s, 'Access-Accept の属性でポートの VLAN を変える');
  })();

  // MAB
  const mab = svg(720, 5 * 62 + 4, flowV([['EAP-Request', 'k'], ['応答なし', 'a'], ['MAB に移る', 'b'], ['Access-Request', 'k'], ['Access-Accept', 'g']], [
    [0, 0, 'プリンタを Gi1/0/5 につなぐと、SW1 が EAP-Request/Identity を送る（30 秒ごとに再送）'],
    [1, 1, 'プリンタは 802.1X に対応しないので応答しない。既定では再送を待つ間（約 90 秒）通信できない'],
    [2, 2, 'プリンタが送った最初のフレームの送信元 MAC アドレス（0050.56aa.0202）を使う'],
    [3, 3, 'MAC アドレスをユーザー名とパスワードにして RADIUS に送る（User-Name = 005056aa0202）'],
    [4, 4, 'RADIUS に登録した MAC アドレスなら許可。ポートは authorized になり、返された VLAN に入る'],
  ], { bw: 150, gap: 62, nw: 500 }), '802.1X に応答しない端末を MAC アドレスで認証する（MAB）');

  // 使用例
  const useNac = (() => {
    let s = '';
    s += dev(80, 60, 'pc', 'PC-1', { sub: '社員の PC' }) + dev(80, 170, 'pc', 'PC-2', { sub: '未登録の PC' }) + dev(330, 115, 'switch', 'SW1') + dev(600, 115, 'server', 'RADIUS', { sub: '10.9.0.10' });
    s += wire(104, 64, 298, 108) + wire(104, 166, 298, 122) + wire(364, 115, 580, 115);
    s += lbl(150, 74, 'Gi1/0/1 → VLAN 10', { fill: C.green }) + lbl(150, 178, 'Gi1/0/2 → VLAN 99 のまま', { fill: C.red });
    s += term(20, 230, 680, ['SW1# show access-session', 'Interface    MAC Address     Method  Domain  Status  Fg  Session ID', '!Gi1/0/1      0050.56aa.0101  dot1x   DATA    Auth        0A0A0A0B0000001A', 'Gi1/0/2      0050.56aa.0303  dot1x   UNKNOWN Unauth      0A0A0A0B0000001B', 'SW1# show aaa servers', 'RADIUS: id 1, priority 1, host 10.9.0.10, auth-port 1812, acct-port 1813', '!     State: current UP, duration 86400s, previous duration 0s', '     Authen: request 152, timeouts 0, failover 0, retransmission 0'], { size: 11 });
    return svg(720, 230 + termH(8) + 8, s, 'アクセススイッチで社員の PC を認証する');
  })();

  { const S = L('sec-nac');
    S.lead = 'IEEE 802.1X は、スイッチや無線 AP のポートにつないだ端末を認証し、成功するまで通常の通信を通さないポート単位のアクセス制御です。'
      + '<ul class="lead-pts"><li>端末（サプリカント）とスイッチの間は EAPOL、スイッチと認証サーバの間は RADIUS で、中身の EAP を運びます。</li><li>認証サーバが返す属性で、ポートの VLAN を端末ごとに変えられます（動的 VLAN）。</li><li>802.1X に対応しないプリンタ・電話は MAB（MAC アドレス認証）で通します。</li><li>スイッチとサーバで共有鍵が違うと、サーバは応答せず、スイッチではタイムアウトに見えます。</li></ul>'; }
  NW.addLearnIntro({ 'sec-nac': [{ h: '802.1X とは', fig: nacWhat, memo: 'sec-nac:1', body: {
    need: '壁の LAN ポートに挿せば、持ち込みの PC でも社内の VLAN に入り、サーバに到達できます。',
    what: '802.1X のポートは、認証が終わるまで unauthorized で、EAPOL（認証のやり取り）以外のフレームを破棄します。認証サーバが許可すると authorized になります。',
    result: '認証に成功した端末だけが DHCP でアドレスを取り、社内と通信できます。失敗した端末は、ポートにつないでも通信できません。',
    check: '<code>show access-session interface Gi1/0/1 details</code> の Status（Authorized / Unauthorized）を見ます。',
  } }] });
  append('sec-nac', '802.1X の流れ', [{ fig: nacRoles, memo: 'sec-nac:2', body: {
    need: '認証に失敗したとき、端末・スイッチ・サーバのどこを調べるかは、それぞれの区間で何を運んでいるかが分からないと決められません。',
    what: '端末とスイッチの間は EAPOL（L2 のフレーム）、スイッチと認証サーバの間は RADIUS（UDP 1812）で、どちらも中身の EAP を運びます。スイッチは EAP の中身を見ずに載せ替えます。',
    result: '端末とサーバの間で認証方式（EAP-TLS・PEAP）を合わせ、スイッチとサーバの間で共有鍵と IP アドレスを合わせます。',
    check: '端末側は <code>show access-session</code> の Method（dot1x / mab）、サーバ側は RADIUS サーバの認証ログ、区間の確認は <code>test aaa group radius</code> で行います。',
  } }, { fig: eapSeq, memo: 'sec-nac:3', body: {
    need: '認証の途中で止まったとき、どのメッセージまで進んだかが分からないと原因を絞れません。',
    what: 'スイッチが Identity を要求し、端末の応答を Access-Request でサーバに送ります。サーバは Access-Challenge で EAP の要求を返し、TLS のハンドシェイクが終わるまで繰り返します。',
    result: '最後にサーバが Access-Accept（EAP-Success と VLAN などの属性）を返し、スイッチは端末に EAP-Success を送ってポートを authorized にします。拒否なら Access-Reject です。',
    check: 'RADIUS サーバの認証ログで、どのメッセージで止まったか（証明書の検証失敗など）を見ます。スイッチでは <code>show access-session interface Gi1/0/1 details</code> の Method status list を見ます。',
  } }]);
  append('sec-nac', '動的 VLAN', [{ fig: dynVlan, memo: 'sec-nac:4', body: {
    need: '席替えのたびに、ポートごとの VLAN を手で変更するのは手間がかかり、誤りも起きます。',
    what: 'RADIUS サーバは Access-Accept に Tunnel-Type = VLAN、Tunnel-Medium-Type = 802、Tunnel-Private-Group-Id = VLAN 番号の 3 つの属性を入れます（RFC 3580）。',
    result: 'スイッチはその VLAN にポートを入れるので、どのポートにつないでも、ユーザーの所属で決めた VLAN になります。VLAN がスイッチになければ認証は失敗扱いになります。',
    check: '<code>show access-session interface Gi1/0/1 details</code> の Server Policies の Vlan Group と、<code>show vlan brief</code> でポートの VLAN を見ます。',
  } }]);
  tag('sec-nac', 'RADIUS の共有鍵', 'sec-nac:5');
  after('sec-nac', 'RADIUS の共有鍵', { h: 'MAB（802.1X に応答しない端末）', fig: mab, memo: 'sec-nac:6', body: {
    need: 'プリンタ・IP 電話・監視カメラなどは 802.1X のサプリカントを持たないので、802.1X だけのポートでは通信できません。',
    what: 'スイッチは EAP の要求に応答がない端末について、送信元 MAC アドレスをユーザー名にして RADIUS で認証します（MAB）。',
    result: 'RADIUS に登録した MAC アドレスの機器は、802.1X なしで通信できます。MAC アドレスは偽装できるので、MAB の端末には狭い VLAN・ACL を返します。',
    check: '<code>show access-session interface Gi1/0/5 details</code> の Method status list で mab が Authc Success かを見ます。',
  } });
  after('sec-nac', 'MAB（802.1X に応答しない端末）', { h: '使用例: アクセススイッチの 802.1X', fig: useNac, memo: 'sec-nac:7', body: {
    need: 'アクセススイッチ SW1 の Gi1/0/1〜24 に社員の PC をつなぎ、認証に成功した PC は VLAN 10、それ以外は VLAN 99 に置きます。RADIUS サーバは 10.9.0.10 です。',
    what: 'SW1 で AAA と RADIUS サーバを設定し、ポートに authentication port-control auto と mab を付けます。ポートの既定の VLAN は 99 にします。',
    result: '社員の PC は EAP-TLS で認証され、Access-Accept の属性で VLAN 10 に入ります。未登録の PC は Unauth のままです。',
    check: '<code>show access-session</code> の Status 列（Auth / Unauth）、<code>show aaa servers</code> の State（UP）と timeouts の数を見ます。',
  }, cfg: [['SW1（要点）', ['aaa new-model', 'aaa authentication dot1x default group radius', 'aaa authorization network default group radius', 'radius server RAD1', ' address ipv4 10.9.0.10 auth-port 1812 acct-port 1813', ' key Rad1usKey', 'dot1x system-auth-control', 'interface range GigabitEthernet1/0/1 - 24', ' switchport mode access', ' switchport access vlan 99', ' authentication port-control auto', ' mab', ' dot1x pae authenticator']]] });

  // ================================================================ sec-harden
  // ハードニングとは: 管理アクセスの経路
  const hardWhat = (() => {
    let s = '';
    s += rtr(360, 170, 'R1');
    const items = [[90, 60, 'pc', '管理 PC', ['SSH（TCP 22）だけ受ける', '送信元を管理セグメントに限る']], [90, 270, 'server', '監視サーバ', ['SNMPv3（認証・暗号化）', 'v2c のコミュニティは消す']], [630, 60, 'pc', 'ブラウザ', ['HTTP サーバは止める', '（no ip http server）']], [630, 270, 'pc', 'コンソール端末', ['ローカルユーザーで認証', '無操作で切断（exec-timeout）']]];
    items.forEach(([x, y, k, n, lines]) => { s += dev(x, y, k, n) + t(x, y + (k === 'server' ? 58 : 54), lines, { size: 11, lh: 16, anchor: 'middle', fill: C.sub }); });
    s += wire(114, 70, 330, 160, { label: 'SSH', along: true, size: 11 }) + wire(110, 262, 330, 180, { label: 'SNMP', along: true, size: 11 }) + wire(606, 70, 390, 160, { label: 'HTTP', along: true, size: 11 }) + wire(390, 180, 606, 262) + t(500, 206, 'コンソールケーブル', { size: 11, fill: C.sub });
    return svg(720, 350, s, '機器への管理アクセスの経路と、それぞれで絞ること');
  })();

  // Telnet と SSH
  const telSsh = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 110, heads: ['① Telnet（TCP 23）: ログインの文字がそのまま流れる', '② SSH（TCP 22）: 鍵交換の後はすべて暗号化される'], tones: ['r', 'g'] });
    let s = P.s;
    s += pkt(40, P.ys[0] + 46, [['IP', 60, 'w'], ['TCP 23', 70, 'w'], ['Username: admin  Password: Passw0rd', 380, 'r']], { size: 11.5 });
    s += t(40, P.ys[0] + 96, '途中でキャプチャすると、ユーザー名・パスワード・設定の表示がそのまま読める', { size: 11.5, fill: C.red });
    s += pkt(40, P.ys[1] + 46, [['IP', 60, 'w'], ['TCP 22', 70, 'w'], ['暗号化されたデータ（読めない）', 380, 'w']], { size: 11.5 });
    s += t(40, P.ys[1] + 96, 'パスワードもコマンドの結果も、外から読めない', { size: 11.5, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, '同じログインを Telnet と SSH で送ったとき');
  })();

  // SSH の接続手順
  const sshSeq = (() => {
    const s = seq([['管理 PC', 110], ['R1', 610]], [
      ['管理 PC', 'R1', 'TCP 22 の接続', 'k'],
      ['管理 PC', 'R1', 'バージョン: SSH-2.0-OpenSSH_9.6', 'b'],
      ['R1', '管理 PC', 'バージョン: SSH-2.0-Cisco-1.25', 'b'],
      ['管理 PC', 'R1', '鍵交換（ECDH の公開値）', 'b'],
      ['R1', '管理 PC', '鍵交換の応答 + ホスト鍵 + 署名', 'b'],
      ['管理 PC', '管理 PC', 'ホスト鍵のフィンガープリントを確かめる（初回）', 'a'],
      ['管理 PC', 'R1', 'ユーザー認証（admin / パスワード、暗号化済み）', 'g'],
      ['R1', '管理 PC', '認証成功', 'g'],
      ['管理 PC', 'R1', 'チャネルを開き、シェルを起動', 'g'],
    ], { gap: 34 });
    return svg(720, 30 + 9 * 34 + 14, s, 'SSH（v2）の接続手順');
  })();

  // AAA の方式リストの順序
  const aaaOrder = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 130, heads: ['① TACACS+ が許可を返す → ログインできる', '② TACACS+ が拒否を返す → ログインできない（local は使わない）', '③ TACACS+ に届かない（タイムアウト）→ local の admin で認証する'], tones: ['g', 'r', 'a'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 70, 'pc', '運用者') + rtr(340, y + 70, 'R1') + dev(610, y + 70, 'server', 'TAC1', { sub: '' });
      s += wire(104, y + 70, 310, y + 70) + wire(370, y + 70, 590, y + 70, i === 2 ? { c: 'r', dash: true } : {});
      s += side(104, y + 70, 310, y + 70, { off: -14, c: 'b', trim: [8, 8] }) + t(205, y + 48, 'ssh admin@R1', { size: 11, anchor: 'middle', fill: C.blue });
      if (i < 2) s += side(370, y + 70, 590, y + 70, { off: -14, c: 'b', trim: [8, 8] }) + side(590, y + 70, 370, y + 70, { off: -14, c: i ? 'r' : 'g', trim: [8, 8] }) + t(480, y + 48, '問い合わせ（TCP 49）', { size: 11, anchor: 'middle', fill: C.blue }) + t(480, y + 102, i ? '応答: FAIL' : '応答: PASS', { size: 11.5, anchor: 'middle', bold: true, fill: i ? C.red : C.green });
      else s += side(370, y + 70, 590, y + 70, { off: -14, c: 'r', trim: [8, 120], ng: true }) + t(480, y + 102, '応答なし → 次の方式（local）へ', { size: 11.5, anchor: 'middle', bold: true, fill: C.amber });
    });
    s += t(20, P.ys[2] + P.h + 22, 'aaa authentication login default group tacacs+ local の場合', { size: 11.5, fill: C.sub });
    return svg(720, P.ys[2] + P.h + 32, s, 'AAA の方式リストで次の方式を使うとき');
  })();

  // TACACS+ と RADIUS の暗号化の範囲
  const tacRad = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 104, heads: ['① TACACS+（TCP 49）: 本体をすべて暗号化', '② RADIUS（UDP 1812）: User-Password だけを隠ぺい'] });
    let s = P.s;
    s += pkt(40, P.ys[0] + 46, [['IP', 50, 'w'], ['TCP 49', 70, 'w'], ['TACACS+ ヘッダ', 120, 'w'], ['本体（ユーザー名・パスワード・コマンド）: 暗号化', 400, 'b']], { size: 11 });
    s += pkt(40, P.ys[1] + 46, [['IP', 50, 'w'], ['UDP 1812', 70, 'w'], ['RADIUS ヘッダ', 110, 'w'], ['User-Name（平文）', 130, 'w'], ['User-Password（隠ぺい）', 160, 'b'], ['ほかの属性（平文）', 120, 'w']], { size: 11 });
    return svg(720, P.ys[1] + P.h + 8, s, '認証サーバとの通信で保護される範囲');
  })();

  // SNMPv3 のセキュリティレベル
  const snmpLv = (() => {
    let s = '';
    [['noAuthNoPriv', '認証なし', '平文', 'ユーザー名だけで受け付ける。内容も読める（v2c と同じ）', 'r'], ['authNoPriv', 'HMAC-SHA', '平文', '改ざんとなりすましは防ぐが、取得した値は読める', 'a'], ['authPriv', 'HMAC-SHA', 'AES で暗号化', '改ざん・なりすましを防ぎ、内容も読めない', 'g']].forEach(([lv, a, p, d, c], i) => {
      const y = 20 + i * 80;
      s += t(40, y + 20, lv, { size: 12.5, bold: true, mono: true });
      s += pkt(180, y, [['SNMPv3 ヘッダ（ユーザー名）', 170, 'w'], ['認証: ' + a, 130, i ? 'b' : 'w'], ['PDU（OID と値）: ' + p, 220, i === 2 ? 'b' : 'w']], { size: 11 });
      s += t(180, y + 50, d, { size: 11.5, fill: { r: C.red, a: C.amber, g: C.green }[c] });
    });
    return svg(720, 250, s, 'SNMPv3 のセキュリティレベル');
  })();

  // 使用例
  const useHard = (() => {
    let s = '';
    s += dev(80, 50, 'pc', '管理 PC', { sub: '10.9.0.50' }) + rtr(360, 50, 'R1') + dev(640, 50, 'server', 'TAC1', { sub: '10.9.0.20' });
    s += wire(104, 50, 330, 50) + wire(390, 50, 620, 50) + t(220, 38, 'SSH', { size: 11, anchor: 'middle', fill: C.sub }) + t(505, 38, 'TACACS+', { size: 11, anchor: 'middle', fill: C.sub });
    s += term(20, 120, 680, ['R1# show ip ssh', '!SSH Enabled - version 2.0', 'Authentication timeout: 120 secs; Authentication retries: 3', 'R1# show running-config | section line vty', 'line vty 0 4', '! access-class 10 in', ' exec-timeout 10 0', '! transport input ssh', 'R1# show tacacs', '            Server address: 10.9.0.20', '!             Socket opens:         42', '   Failed Connect Attempts:          0'], { size: 11 });
    return svg(720, 120 + termH(12) + 8, s, 'SSH・VTY の ACL・TACACS+ を設定した後の表示');
  })();

  { const S = L('sec-harden');
    S.lead = 'ハードニングは、ルータ・スイッチ自体への不正なアクセスや設定変更を防ぐため、管理アクセスの経路・プロトコル・認証を絞り、使わない機能を止める作業です。'
      + '<ul class="lead-pts"><li>管理アクセスは SSH（v2）だけにし、VTY の access-class で送信元を管理セグメントに絞ります。</li><li>AAA で管理者を TACACS+ などで個人ごとに認証し、実行したコマンドを記録します。サーバに届かないときのためにローカルユーザーを残します。</li><li>SNMP は v3 の authPriv にし、v2c のコミュニティを消します。</li><li>HTTP サーバなど使わないサービスは止めます。</li></ul>'; }
  NW.addLearnIntro({ 'sec-harden': [{ h: 'ハードニングとは', fig: hardWhat, memo: 'sec-harden:1', body: {
    need: '機器には SSH・Telnet・SNMP・HTTP・コンソールと複数の入口があり、1 つでも開いていると、そこから設定を読まれたり変えられたりします。',
    what: '入口ごとに、使うプロトコル（暗号化するもの）、受け付ける送信元、認証の方法を決め、使わない入口は止めます。',
    result: '管理 PC からの SSH と監視サーバからの SNMPv3 だけが受け付けられ、ほかの経路からは機器に入れなくなります。',
    check: '<code>show ip ssh</code>、<code>show running-config | section line vty</code>、<code>show snmp user</code>、<code>show ip http server status</code> で入口ごとの設定を見ます。',
  } }] });
  tag('sec-harden', '管理アクセス', 'sec-harden:4');
  append('sec-harden', '管理アクセス', [{ fig: telSsh, memo: 'sec-harden:2', body: {
    need: 'Telnet で機器に入ると、同じセグメントでキャプチャできる人に、パスワードと設定が読まれます。',
    what: 'Telnet はキー入力も表示もそのまま TCP 23 で送ります。SSH は最初に鍵交換をして、その後のユーザー認証とすべてのやり取りを暗号化します。',
    result: 'SSH にするとパスワードもコマンドの結果も外から読めません。VTY で transport input ssh にすると Telnet の接続は拒否されます。',
    check: '<code>show ip ssh</code> で SSH Enabled - version 2.0 を、別の端末から Telnet で接続して拒否されるかを見ます。',
  } }, { fig: sshSeq, memo: 'sec-harden:3', body: {
    need: 'SSH が「つながらない」とき、どの段階で止まったかが分からないと、鍵・方式・認証のどれを直すか決められません。',
    what: 'SSH はバージョンの交換、鍵交換（ホスト鍵での署名を含む）、ユーザー認証、チャネルの順に進みます。初回はクライアントがホスト鍵のフィンガープリントを確かめます。',
    result: '鍵交換の方式が合わないと鍵交換で、RSA 鍵がないと接続直後に、パスワードが違うと認証で止まります。ホスト鍵が以前と違うと、クライアントが警告して止めます。',
    check: '管理 PC で <code>ssh -v admin@R1</code> の出力で止まった段階を、R1 で <code>show ip ssh</code> と <code>debug ip ssh</code> を見ます。',
  } }]);
  append('sec-harden', 'AAA', [{ fig: aaaOrder, memo: 'sec-harden:5', body: {
    need: '認証サーバが止まると、誰も機器に入れなくなるおそれがあります。逆に、サーバが拒否した人がローカルユーザーで入れてしまうのも困ります。',
    what: '方式リスト（group tacacs+ local）は、前の方式から応答がないときだけ次の方式を使います。サーバが拒否（FAIL）を返したときは次の方式を使いません。',
    result: 'TACACS+ が動いている間はサーバの判断どおり、TACACS+ に届かないときだけローカルの admin で入れます。ローカルユーザーを作らずに aaa new-model を入れると、サーバが止まったときに入れません。',
    check: '<code>show tacacs</code> の Socket opens と Failed Connect Attempts、ログの <code>%TAC+</code> を見ます。<code>test aaa group tacacs+ user1 Passw0rd new-code</code> で認証を試します。',
  } }, { fig: tacRad, memo: 'sec-harden:6', body: {
    need: '機器と認証サーバの間の通信が読まれると、管理者のユーザー名や実行したコマンドが分かってしまいます。',
    what: 'TACACS+ はヘッダの後ろの本体をすべて暗号化します。RADIUS はパスワード属性だけを共有鍵で隠ぺいし、ユーザー名などのほかの属性は平文です。',
    result: '機器の管理者の認証・コマンドの認可と記録には、本体を暗号化し、認証・認可・アカウンティングを分けられる TACACS+ が向きます。802.1X・VPN の利用者の認証には RADIUS を使います。',
    check: '機器と認証サーバの間でキャプチャし、RADIUS の User-Name が読めること、TACACS+ の本体が読めないことを確かめます。',
  } }]);
  after('sec-harden', '基本項目', { h: 'SNMPv3 のセキュリティレベル', fig: snmpLv, memo: 'sec-harden:7', body: {
    need: 'SNMP v2c のコミュニティは平文で流れ、読み書き（RW）のコミュニティが漏れると、設定を変えられます。',
    what: 'SNMPv3 はユーザーごとに鍵を持ち、セキュリティレベルを noAuthNoPriv（認証なし）、authNoPriv（認証あり）、authPriv（認証と暗号化）から選びます。',
    result: 'authPriv にすると、なりすまし・改ざんを防ぎ、取得した値も外から読めません。監視サーバ側も同じユーザー・方式・鍵に合わせます。',
    check: '<code>show snmp user</code> の Authentication Protocol と Privacy Protocol、<code>show snmp group</code> の security model（v3 priv）を見ます。',
  } });
  after('sec-harden', 'SNMPv3 のセキュリティレベル', { h: '使用例: 管理アクセスの設定', fig: useHard, memo: 'sec-harden:8', body: {
    need: 'ルータ R1 を、管理セグメント 10.9.0.0/24 からの SSH だけで管理し、管理者は TACACS+ サーバ 10.9.0.20 で個人ごとに認証します。',
    what: 'SSH v2 を有効にし、VTY を transport input ssh と access-class 10 で絞ります。AAA で TACACS+ を先、local を後にし、実行したコマンドを TACACS+ に記録します。',
    result: '管理セグメントからの SSH だけが受け付けられ、TACACS+ で認証されます。TACACS+ に届かないときはローカルの admin で入れます。',
    check: '<code>show ip ssh</code>、<code>show running-config | section line vty</code>、<code>show tacacs</code> の Socket opens を見ます。',
  }, cfg: [['R1（要点）', ['ip domain name example.local', 'crypto key generate rsa modulus 2048', 'ip ssh version 2', 'username admin privilege 15 secret <パスワード>', 'aaa new-model', 'aaa authentication login default group tacacs+ local', 'aaa accounting commands 15 default start-stop group tacacs+', 'access-list 10 permit 10.9.0.0 0.0.0.255', 'line vty 0 4', ' access-class 10 in', ' transport input ssh', ' exec-timeout 10 0', 'snmp-server group NMS v3 priv', 'no ip http server']]] });
})();
