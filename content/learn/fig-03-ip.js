// IP アドレッシングの図: docs/research/ip/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組（parts）や節に memo: 'ip-subnet:2' のように、メモのどの項目の図かを書く（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, pkt, table, term, panels, zone, ok, ng, num, C } = NW.K;
  const L = id => NW.learn[id];
  const sec = (id, h) => L(id).secs.find(x => x.h === h);
  // 既存の節に、メモの項目番号を付ける
  const tag = (id, h, m) => { const s = sec(id, h); if (s) s.memo = m; else console.warn('節が見つかりません:', id, h); };
  // 既存の節の後ろに図の組を足す
  const append = (id, h, parts) => { const s = sec(id, h); if (!s) return console.warn('節が見つかりません:', id, h);
    const own = s.fig || s.body || s.cfg ? [{ fig: s.fig, body: s.body, cfg: s.cfg, memo: s.memo }] : [];
    parts.forEach((q, i) => { q.body = NW.body4(q.body, `${id} ${h} / 追加 ${i + 1}`); });
    s.parts = own.concat(s.parts || [], parts); delete s.fig; delete s.body; delete s.cfg; delete s.memo; };
  const after = (id, h, s) => { const a = L(id).secs, i = a.findIndex(x => x.h === h); if (s.body !== undefined || s.fig) s.body = NW.body4(s.body, `${id} ${s.h}`); (s.parts || []).forEach((q, k) => { q.body = NW.body4(q.body, `${id} ${s.h} / 図 ${k + 1}`); }); a.splice(i < 0 ? a.length : i + 1, 0, s); };
  // 8 ビットの箱。hl = 色を付ける桁の数（先頭から）、c = 色
  const bits8 = (x, y, b, hl, c = 'b') => b.split('').map((d, i) => box(x + i * 26, y, 24, 26, d, { c: i < hl ? c : 'w', size: 13, bold: true, r: 3 })).join('');

  // ================================================================ ip-subnet
  // サブネットとは: 送信元が宛先を同じサブネットかどうかで、直接送るか GW に渡すかを決める
  const judge = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 186, heads: ['① 宛先 10.1.0.20 は同じサブネット（10.1.0.0/25）→ 相手に直接送る', '② 宛先 10.1.0.140 は別のサブネット（10.1.0.128/26）→ デフォルトゲートウェイに渡す'] });
    let s = P.s;
    let y = P.ys[0] + 92;
    s += dev(110, y, 'pc', 'PC-A', { sub: '10.1.0.50/25' }) + dev(360, y, 'switch', 'L2 SW') + dev(610, y, 'pc', 'PC-B', { sub: '10.1.0.20/25' });
    s += wire(134, y, 328, y) + wire(392, y, 586, y);
    s += side(134, y, 586, y, { off: -34, c: 'b', trim: [4, 4] }) + t(360, y - 44, '宛先 IP 10.1.0.20、宛先 MAC = PC-B', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(360, y + 74, 'ARP で 10.1.0.20（相手そのもの）の MAC を調べて、フレームを PC-B に直接送る', { size: 11.5, anchor: 'middle' });
    y = P.ys[1] + 92;
    s += dev(90, y, 'pc', 'PC-A', { sub: '10.1.0.50/25' }) + dev(270, y, 'switch', 'L2 SW') + dev(450, y, 'l3', 'GW', { sub: 'Vlan10: 10.1.0.1' }) + dev(630, y, 'phone', '電話', { sub: '10.1.0.140/26' });
    s += wire(114, y, 238, y) + wire(302, y, 418, y) + wire(482, y, 608, y);
    s += side(114, y, 418, y, { off: -34, c: 'b', trim: [4, 4] }) + t(266, y - 44, '宛先 IP 10.1.0.140、宛先 MAC = GW', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(482, y, 608, y, { off: -34, c: 'b', trim: [4, 4] }) + t(545, y - 44, 'GW がルーティング', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(360, y + 74, 'ARP で調べるのは GW 10.1.0.1 の MAC。宛先 IP は 10.1.0.140 のまま', { size: 11.5, anchor: 'middle' });
    return svg(720, P.ys[1] + P.h + 8, s, '直接送るか、ゲートウェイに渡すか');
  })();

  // AND の計算で、同じサブネットかどうかを判定する
  const andFig = (() => {
    let s = '';
    const row = (y, label, pre, b, dec, o = {}) => t(20, y + 18, label, { size: 12, bold: o.bold }) + box(200, y, 84, 26, pre, { c: 'w', size: 12, mono: true }) + bits8(292, y, b, o.hl ?? 0, o.c) + t(510, y + 18, dec, { size: 12, bold: o.bold, fill: o.fill || C.ink });
    s += t(292, 20, '第 4 オクテット（2 進数）', { size: 11, fill: C.sub }) + t(510, 20, '10 進', { size: 11, fill: C.sub });
    s += row(32, '自分の IP', '10.1.0.', '00110010', '.50');
    s += row(64, '自分のマスク /25', '255.255.255.', '10000000', '.128', { hl: 1, c: 'k' });
    s += `<line x1="200" y1="98" x2="500" y2="98" stroke="${C.ink}" stroke-width="1.5"/>` + t(190, 116, 'AND', { size: 11, anchor: 'end', fill: C.sub });
    s += row(102, '→ 自分のネットワーク', '10.1.0.', '00000000', '10.1.0.0', { hl: 1, bold: true });
    s += row(156, '宛先の IP', '10.1.0.', '10001100', '.140');
    s += row(188, '自分のマスク /25', '255.255.255.', '10000000', '.128', { hl: 1, c: 'k' });
    s += `<line x1="200" y1="222" x2="500" y2="222" stroke="${C.ink}" stroke-width="1.5"/>` + t(190, 240, 'AND', { size: 11, anchor: 'end', fill: C.sub });
    s += row(226, '→ 宛先のネットワーク', '10.1.0.', '10000000', '10.1.0.128', { hl: 1, bold: true });
    s += box(20, 276, 680, 34, '10.1.0.0 と 10.1.0.128 は違う → 別のサブネットなので、デフォルトゲートウェイに渡す', { c: 'b', size: 12.5, bold: true });
    s += t(20, 336, '判定に使うのは送信元の自分のマスクだけ。相手のマスクは見ない（相手のマスクは分からない）。', { size: 11.5, fill: C.sub });
    return svg(720, 350, s, '同じサブネットかの判定（AND の計算）');
  })();

  // VLSM: 大きい順に割り当てるか、小さい順か
  const vlsmOrder = (() => {
    const X = v => 40 + v * 640 / 256;
    const P = panels(2, { dir: 'v', arrow: false, h: 168, heads: ['① 大きい順（/25 → /26 → /28 → /31）: 未使用の範囲が 1 つにまとまる', '② 小さい順（/31 → /28 → /26 → /25）: 境界に合わせるたびに、使えない範囲が残る'], tones: ['g', 'r'] });
    let s = P.s;
    const seg = (y, a, b, label, c) => box(X(a), y, X(b) - X(a), 40, b - a >= 28 ? label : '', { c, size: 11, bold: true, r: 0 });
    const scale = y => [0, 64, 128, 192, 256].map(v => t(X(v), y, String(v), { size: 10.5, anchor: 'middle', fill: C.sub })).join('') + t(X(0) - 4, y + 16, '第 4 オクテット', { size: 10, fill: C.sub });
    let y = P.ys[0] + 52;
    s += seg(y, 0, 128, 'VLAN 10 /25', 'w') + seg(y, 128, 192, 'VLAN 20 /26', 'w') + seg(y, 192, 208, '/28', 'w') + seg(y, 208, 210, '', 'w') + seg(y, 210, 256, '未使用', 'g');
    s += scale(y + 58) + t(X(200), y - 6, 'VLAN 99', { size: 10.5, anchor: 'middle' }) + t(X(209), y + 54, '/31', { size: 10.5, anchor: 'middle' });
    s += t(X(233), y + 74, '.210〜.255（続く /24 も空き）', { size: 11, anchor: 'middle', fill: C.green });
    y = P.ys[1] + 52;
    s += seg(y, 0, 2, '', 'w') + seg(y, 2, 16, '', 'r') + seg(y, 16, 32, '', 'w') + seg(y, 32, 64, '使えない', 'r') + seg(y, 64, 128, 'VLAN 20 /26', 'w') + seg(y, 128, 256, 'VLAN 10 /25', 'w');
    s += scale(y + 58) + t(X(1), y - 6, '/31', { size: 10.5, anchor: 'middle' }) + t(X(24), y - 6, 'VLAN 99 /28', { size: 10.5, anchor: 'middle' });
    s += t(X(36), y + 74, '.2〜.15 と .32〜.63 が空くが、/26 以上は入らない', { size: 11, fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, '割り当ての順番と未使用の範囲');
  })();

  // マスクの打ち間違い: 一部の宛先にだけ届かない
  const maskMiss = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 214, heads: ['① PC-A のマスクを /24 と打ち間違えた（正しくは /25）', '② 同じ PC-A から、10.1.0.0/24 の外（例 10.2.0.10）へは届く'], tones: ['r', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 96;
    s += dev(90, y, 'pc', 'PC-A', { sub: '10.1.0.50/24（誤り）' }) + dev(270, y, 'switch', 'L2 SW') + dev(450, y, 'l3', 'GW', { sub: '10.1.0.1' }) + dev(630, y, 'phone', '電話', { sub: '10.1.0.140/26' });
    s += wire(114, y, 238, y) + wire(302, y, 418, y) + wire(482, y, 608, y);
    s += side(114, y, 238, y, { off: -34, c: 'r', trim: [4, 4] }) + t(176, y - 46, 'ARP: 10.1.0.140 の MAC は？', { size: 11.5, anchor: 'middle', fill: C.red });
    s += t(360, y - 44, '10.1.0.140 は 10.1.0.0/24 の中 → 直接送ろうとする', { size: 11.5, anchor: 'start', fill: C.red });
    s += ng(360, y + 66) + t(376, y + 66, '電話は VLAN 20 にいるので ARP に応答しない → 届かない', { size: 11.5, fill: C.red });
    y = P.ys[1] + 96;
    s += dev(90, y, 'pc', 'PC-A', { sub: '10.1.0.50/24（誤り）' }) + dev(270, y, 'switch', 'L2 SW') + dev(450, y, 'l3', 'GW', { sub: '10.1.0.1' }) + dev(630, y, 'server', 'サーバ', { sub: '10.2.0.10' });
    s += wire(114, y, 238, y) + wire(302, y, 418, y) + wire(482, y, 610, y);
    s += side(114, y, 418, y, { off: -34, c: 'g', trim: [4, 4] }) + side(482, y, 610, y, { off: -34, c: 'g', trim: [4, 4] });
    s += t(266, y - 46, '10.2.0.10 は別のサブネット → GW へ', { size: 11.5, anchor: 'middle', fill: C.green });
    s += ok(240, y + 66) + t(256, y + 66, '届く。そのため「一部の宛先だけ届かない」症状になる', { size: 11.5, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, 'マスクを打ち間違えたとき');
  })();

  // 使用例: 10.1.0.0/23 を VLAN に割り当てる
  const useSub = (() => {
    let s = '';
    s += dev(360, 60, 'router', 'WAN ルータ', { sub: 'Gi0/0: 10.1.0.209/31' });
    s += dev(360, 190, 'l3', 'L3 SW', { sub: 'Gi1/0/48: 10.1.0.208/31' });
    s += wire(360, 77, 360, 176, { w: 2 }) + t(372, 132, 'ルータ間リンク 10.1.0.208/31', { size: 11 });
    const V = [[130, 'VLAN 10（PC 120 台）', '10.1.0.0/25', 'GW 10.1.0.1'], [360, 'VLAN 20（電話 50 台）', '10.1.0.128/26', 'GW 10.1.0.129'], [590, 'VLAN 99（管理 10 台）', '10.1.0.192/28', 'GW 10.1.0.193']];
    V.forEach(([x, a, b, c]) => { s += wire(360, 237, x, 290, { w: 1.5 }) + box(x - 105, 290, 210, 62, [a, b, c], { c: 'w', size: 11.5 }); });
    s += t(20, 386, '10.1.0.0/23 の中で、大きい順に割り当てた結果（第 4 オクテット 0〜255 の範囲）', { size: 11.5, fill: C.sub });
    const X = v => 40 + v * 640 / 256;
    [[0, 128, '/25 VLAN 10'], [128, 192, '/26 VLAN 20'], [192, 208, '/28'], [208, 210, ''], [210, 256, '未使用']].forEach(([a, b, l]) => { s += box(X(a), 398, X(b) - X(a), 34, l, { c: 'w', size: 11, r: 0 }); });
    [0, 128, 192, 208, 256].forEach(v => { s += t(X(v), 448, String(v), { size: 10.5, anchor: 'middle', fill: C.sub }); });
    return svg(720, 462, s, '10.1.0.0/23 の割り当て');
  })();

  { const S = L('ip-subnet');
    S.lead = 'IPv4 アドレス 32 bit を、プレフィックス長（/n）でネットワーク部とホスト部に分けたものがサブネットです。送信元は、宛先が同じサブネットなら直接、違えばデフォルトゲートウェイに送ります。'
      + '<ul class="lead-pts"><li>プレフィックス長が決まると、ネットワークアドレス・ブロードキャスト・使えるホスト数（2<sup>32−n</sup> − 2）が決まります。/31（ルータ間リンク）と /32（ループバック）は例外です。</li><li>サブネットはブロックサイズ（2<sup>32−n</sup>）の倍数の位置から始まります。</li><li>VLSM では、用途ごとに違う長さのサブネットを大きい順に割り当てます。</li><li>マスクを打ち間違えると、一部の宛先だけに届かなくなります。</li></ul>'; }

  NW.addLearnIntro({ 'ip-subnet': [{ h: 'サブネットとは', parts: [
    { fig: judge, memo: 'ip-subnet:2', body: {
      need: 'PC は、宛先が同じ LAN（同じ VLAN）にいるのか、ルータの先にいるのかを判定しないと、フレームの宛先 MAC アドレスを決められません。',
      what: 'サブネットは、IP アドレスのうちネットワーク部が同じアドレスの範囲です。PC は自分の IP とマスクから自分のサブネットを求め、宛先がその中にあるかどうかを調べます。',
      result: '同じサブネットなら、ARP で相手の MAC を調べて直接送ります。別のサブネットなら、ARP で調べるのはデフォルトゲートウェイの MAC で、宛先 IP はそのままでフレームを GW に渡します。',
      check: 'PC で <code>ipconfig</code>（Windows）か <code>ip addr</code> と <code>ip route</code>（Linux）を実行し、IP・マスク（/n）・デフォルトゲートウェイを見ます。<code>arp -a</code> で、直接送った相手と GW の MAC が学習されているかを見ます。',
    } },
    { fig: andFig, memo: 'ip-subnet:1', body: {
      need: '同じサブネットかどうかは、10 進の見た目では分からないことがあります（10.1.0.50 と 10.1.0.140 は /24 なら同じ、/25 なら別）。',
      what: 'IP アドレスとマスクをビットごとに AND すると、ネットワーク部だけが残ります。送信元は「自分の IP AND 自分のマスク」と「宛先 IP AND 自分のマスク」を比べます。',
      result: '2 つの結果が同じなら同じサブネット、違えば別のサブネットです。判定に使うのは送信元のマスクだけなので、送信元のマスクを間違えると判定も間違います。',
      check: 'ルータでは <code>show ip route connected</code> の C の行で、IF ごとのサブネット（ネットワークアドレス/n）を見ます。',
    } },
  ] }] });

  tag('ip-subnet', 'ブロックで考える', 'ip-subnet:3');
  append('ip-subnet', '必要台数から決める（VLSM）', [{ fig: vlsmOrder, memo: 'ip-subnet:4', body: {
    need: 'VLSM で長さの違うサブネットを並べるとき、各サブネットはブロックサイズの倍数の位置からしか始められません。',
    what: '大きいサブネットから先に、境界に合わせて詰めて割り当てます。',
    result: '大きい順なら、未使用の範囲が後ろに 1 つにまとまり、後から大きいサブネットも追加できます。小さい順だと、境界に合わせるたびに使えない範囲が間に残り、合計の空きは同じでも大きいサブネットを追加できなくなります。',
    check: 'アドレス台帳で、未使用の範囲が連続しているかを見ます。機器では <code>show ip route 10.1.0.0 255.255.254.0 longer-prefixes</code> で、範囲内のサブネットの並びを見ます。',
  } }]);
  after('ip-subnet', '必要台数から決める（VLSM）', { h: 'マスクを打ち間違えたとき', fig: maskMiss, memo: 'ip-subnet:5', body: {
    need: 'PC やサーバのマスクを打ち間違えても、IP アドレスが正しければ多くの通信は届くため、設定の誤りに気付きにくいです。',
    what: 'マスクが短すぎる（/25 のつもりで /24）と、本来は別のサブネットにある宛先を、同じサブネットにあると判定します。',
    result: 'その宛先には GW を使わず ARP で直接探しますが、相手は別の VLAN にいるので応答がなく届きません。範囲外の宛先へは GW 経由で届くので、「一部の宛先だけ届かない」症状になります。',
    check: '届かない端末で <code>ipconfig</code> のサブネットマスクを見ます。<code>arp -a</code> に宛先の IP が「不完全」のまま残っていれば、GW を使わずに直接探しています。',
  } });
  after('ip-subnet', 'マスクを打ち間違えたとき', { h: '使用例: フロアの VLAN に割り当てる', fig: useSub, memo: 'ip-subnet:6', body: {
    need: '1 つのフロアに PC・電話・機器管理の VLAN と、上位へのルータ間リンクがあり、使えるアドレスは 10.1.0.0/23 だけです。',
    what: '必要な台数に、ネットワークアドレス・ブロードキャスト・GW・予備の分を足して、大きい順に割り当てます。PC 120 台 → /25、電話 50 台 → /26、管理 10 台 → /28、ルータ間リンク → /31。',
    result: 'VLAN 10 の PC（10.1.0.50/25）が電話（10.1.0.140）宛に送ると、別のサブネットなので GW 10.1.0.1 に渡されます。.210 以降は連続した空きとして残ります。',
    check: 'L3 SW で <code>show ip interface brief</code>（各 VLAN IF のアドレス）と <code>show ip route connected</code>（各サブネット）を見ます。',
  }, cfg: [['設定例: L3 SW の VLAN IF', ['interface Vlan10', ' ip address 10.1.0.1 255.255.255.128', 'interface Vlan20', ' ip address 10.1.0.129 255.255.255.192', 'interface Vlan99', ' ip address 10.1.0.193 255.255.255.240', 'interface GigabitEthernet1/0/48', ' no switchport', ' ip address 10.1.0.208 255.255.255.254']]] });

  // ================================================================ ip-plan
  const rtr = (x, y, name, sub) => dev(x, y, 'router', name, { sub });
  // 集約しない場合と、した場合の本社の経路表
  const summCmp = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 176, heads: ['① 集約しない: 大阪の VLAN ごとの経路が、本社の経路表に 1 本ずつ入る', '② 大阪の ABR で 10.2.0.0/16 に集約: 本社の経路表は 1 本'], tones: ['k', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 74;
      s += rtr(110, y, '大阪 ABR', i ? 'area 1 range 10.2.0.0/16' : '') + rtr(390, y, '本社', '');
      s += wire(140, y, 360, y, { w: 2 }) + side(140, y, 360, y, { off: -16, c: 'b', trim: [6, 6] });
      s += t(250, y - 26, i ? 'Type 3 LSA 1 つ' : 'Type 3 LSA 4 つ', { size: 11.5, anchor: 'middle', fill: C.blue });
      const rows = i ? ['#本社# show ip route ospf', 'O IA  10.2.0.0/16 [110/20]'] : ['#本社# show ip route ospf', 'O IA  10.2.10.0/24 [110/20]', 'O IA  10.2.20.0/24 [110/20]', 'O IA  10.2.30.0/24 [110/20]', 'O IA  10.2.99.0/24 [110/20]'];
      s += term(470, P.ys[i] + 40, 230, rows, { size: 10.5 });
      s += t(20, P.ys[i] + P.h - 14, i ? '大阪に VLAN を足しても、本社の経路表は変わらない' : '大阪に VLAN を足すたびに、本社・他拠点の経路表が増える', { size: 11.5, fill: i ? C.green : C.ink });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '集約の有無と本社の経路表');
  })();

  // 集約できる範囲（境界に合う 4 つ / またぐ 4 つ）
  const boundary = (() => {
    const X = v => 60 + v * 75;
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 10.2.0.0〜10.2.3.0 の 4 つ: /22 の境界（第 3 オクテット 0, 4, 8）にちょうど収まる', '② 10.2.1.0〜10.2.4.0 の 4 つ: /22 の境界をまたぐので、1 本にまとまらない'], tones: ['g', 'r'] });
    let s = P.s;
    [[0, [0, 1, 2, 3]], [1, [1, 2, 3, 4]]].forEach(([i, used]) => {
      const y = P.ys[i] + 50;
      s += [0, 4].map(b => `<rect x="${X(b)}" y="${y - 8}" width="${X(b + 4) - X(b)}" height="56" rx="4" fill="none" stroke="${C.gray}" stroke-dasharray="5 4"/>` + t((X(b) + X(b + 4)) / 2, y - 14, `10.2.${b}.0/22`, { size: 11, anchor: 'middle', fill: C.sub })).join('');
      for (let v = 0; v < 8; v++) s += box(X(v) + 4, y, 67, 40, `.${v}`, { c: used.includes(v) ? (i ? 'r' : 'g') : 'w', size: 12, bold: used.includes(v) });
      s += t(X(0), y + 64, '第 3 オクテット（10.2.x.0/24）', { size: 10.5, fill: C.sub });
      s += t(700, y + 64, i ? '/22 2 本、または /21（使っていない .0・.5〜.7 も含む）になる' : '10.2.0.0/22 の 1 本で広告できる', { size: 11.5, anchor: 'end', fill: i ? C.red : C.green });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '集約できる範囲');
  })();

  // 集約した範囲の中のサブネットが止まったとき（Null0）
  const null0 = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 190, heads: ['① 平常時: 10.2.30.5 宛は、本社 → 大阪 ABR → VLAN 30 と届く', '② 大阪の VLAN 30 が止まった: 本社の集約経路は残り、大阪 ABR の Null0 で廃棄'], tones: ['k', 'r'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 74;
      s += rtr(110, y, '本社', '10.2.0.0/16 → 大阪') + rtr(380, y, '大阪 ABR', '') + dev(620, y, 'switch', 'VLAN 30', { sub: '10.2.30.0/24' });
      s += wire(140, y, 350, y, { w: 2 }) + wire(410, y, 588, y, { w: 2, c: i ? 'r' : 'k', dash: !!i });
      s += side(140, y, 350, y, { off: -16, c: 'b', trim: [6, 6] }) + t(245, y - 26, '宛先 10.2.30.5', { size: 11.5, anchor: 'middle', fill: C.blue });
      if (!i) s += side(410, y, 588, y, { off: -16, c: 'b', trim: [6, 6] });
      else s += ng(380, y + 64) + t(396, y + 64, ['10.2.30.0/24 は経路表から消え、', '10.2.0.0/16 → Null0 に一致して廃棄'], { size: 11.5, fill: C.red });
      if (!i) s += t(380, y + 64, 'ABR の経路表: 10.2.30.0/24（最長一致）→ VLAN 30 へ', { size: 11.5, anchor: 'middle' });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '集約範囲の中のサブネットが止まったとき');
  })();

  // 他拠点のサブネットが範囲に混ざったとき
  const misFwd = (() => {
    let s = '';
    s += rtr(360, 60, '本社', '') + rtr(150, 220, '大阪 ABR', '集約 10.2.0.0/16') + rtr(570, 220, '福岡 ABR', '集約 10.4.0.0/16');
    s += wire(340, 74, 172, 204, { w: 2 }) + wire(380, 74, 548, 204, { w: 2 });
    s += box(470, 290, 200, 46, ['10.2.50.0/24（福岡の VLAN）', '大阪の範囲から誤って払い出し'], { c: 'r', size: 11 }) + wire(570, 260, 570, 290, { w: 1.5 });
    s += side(340, 74, 172, 204, { off: 16, c: 'r', trim: [10, 12] }) + t(150, 120, '10.2.50.10 宛は 10.2.0.0/16 に一致 → 大阪へ', { size: 11.5, fill: C.red });
    s += ng(150, 300) + t(150, 324, '大阪 ABR の Null0 で廃棄', { size: 11.5, anchor: 'middle', fill: C.red });
    s += t(570, 140, '福岡の集約 10.4.0.0/16 には', { size: 11.5, anchor: 'middle' }) + t(570, 156, '10.2.50.0/24 が入らず、広告されない', { size: 11.5, anchor: 'middle' });
    return svg(720, 350, s, '他拠点のサブネットが範囲に混ざったとき');
  })();

  { const S = L('ip-plan');
    S.lead = 'アドレス計画は、拠点・用途ごとにどのアドレス範囲を使うかを先に決め、上位のルータで 1 本の経路にまとめられる（集約できる）ように割り当てる設計です。'
      + '<ul class="lead-pts"><li>拠点ごとに連続した範囲を割り当てると、拠点の経路を 1 本（例 10.2.0.0/16）で広告できます。</li><li>集約すると、拠点の中のサブネットの増減が他拠点の経路表に伝わりません。ただし止まったサブネット宛の通信は、集約したルータまで届いて廃棄されます。</li><li>範囲に他拠点のサブネットが混ざると、その宛先は誤った拠点へ送られます。</li><li>他社・クラウドと範囲が重なると、VPN でつないだときに経路が衝突します。</li></ul>'; }

  tag('ip-plan', '階層で払い出す', 'ip-plan:5');
  append('ip-plan', '集約', [{ fig: summCmp, memo: 'ip-plan:1', body: {
    need: '拠点の VLAN ごとの経路をそのまま広告すると、拠点や VLAN が増えるたびに、本社と他拠点の経路表が増えます。',
    what: '拠点の境界のルータ（OSPF なら ABR）で、拠点の範囲 10.2.0.0/16 を 1 本の経路として広告します（<code>area 1 range 10.2.0.0 255.255.0.0</code>）。',
    result: '本社の経路表には 10.2.0.0/16 の 1 本だけが入ります。大阪の中で VLAN を足しても、他拠点の経路表は変わりません。',
    check: '本社で <code>show ip route ospf</code> を実行し、大阪の経路が O IA 10.2.0.0/16 の 1 行だけかを見ます。',
  } }]);
  append('ip-plan', '集約できる払い出し方', [{ fig: boundary, memo: 'ip-plan:2', body: {
    need: '同じ数のサブネットでも、並び方によって 1 本に集約できる場合とできない場合があります。',
    what: '集約できるのは、/n の範囲（ブロックサイズの倍数から始まる連続した範囲）にちょうど収まるときだけです。/22 は第 3 オクテットで 4 つ分なので、0・4・8 から始まる範囲になります。',
    result: '10.2.0.0〜10.2.3.0 は 10.2.0.0/22 の 1 本になります。10.2.1.0〜10.2.4.0 は境界をまたぐので、/22 が 2 本になるか、使っていない範囲まで含む /21 になります。',
    check: 'アドレス台帳で、拠点の範囲が境界から始まっているかを見ます。集約したルータで <code>show ip route 10.2.0.0 255.255.252.0 longer-prefixes</code> を実行し、範囲内のサブネットを見ます。',
  } }]);
  after('ip-plan', '集約できる払い出し方', { h: '集約したあとの廃棄', parts: [
    { fig: null0, memo: 'ip-plan:3', body: {
      need: '集約経路は、範囲の中のサブネットが 1 つでも残っていれば広告され続けます。止まったサブネット宛の通信も、集約したルータまで届きます。',
      what: '集約したルータ（Cisco IOS の OSPF の ABR・EIGRP・BGP）は、ループを防ぐために、集約範囲への Null0 の経路（discard route）を自動で入れます。',
      result: '止まったサブネット宛のパケットは、最長一致で 10.2.0.0/16 → Null0 だけに一致し、大阪 ABR で廃棄されます。本社と大阪の間を行き来するループにはなりません。',
      check: '大阪 ABR で <code>show ip route 10.2.0.0 255.255.0.0 longer-prefixes</code> を実行し、O 10.2.0.0/16 is a summary, Null0 の行と、残っているサブネットを見ます。',
    } },
    { fig: misFwd, memo: 'ip-plan:4', body: {
      need: '拠点の範囲を決めても、払い出しの誤りで他の拠点の範囲からサブネットを使ってしまうことがあります。',
      what: '大阪の範囲 10.2.0.0/16 から、福岡の VLAN に 10.2.50.0/24 を払い出した場合です。福岡は自分の範囲 10.4.0.0/16 だけを集約して広告します。',
      result: '10.2.50.0/24 はどこからも広告されないので、本社は 10.2.50.10 宛を 10.2.0.0/16 に一致させて大阪へ送り、大阪 ABR の Null0 で廃棄されます。',
      check: '本社で <code>show ip route 10.2.50.10</code> を実行し、意図した拠点（福岡）の経路で一致しているかを見ます。台帳の払い出しと機器の設定を突き合わせます。',
    } },
  ] });

  // ================================================================ ip-v6
  const { seq } = NW.K;
  // SLAAC の流れ（DAD を含む）
  const slaacFull = svg(720, 404, seq([['PC', 110], ['LAN の他の機器', 360], ['ルータ', 610]], [
    ['PC', 'PC', '① リンクローカルアドレス fe80::a1b2:c3ff:fed4:e5f6 を作る', 'k'],
    ['PC', 'LAN の他の機器', '② NS（DAD）: このアドレスを使っている機器は？', 'b'],
    ['LAN の他の機器', 'LAN の他の機器', '応答なし → 使ってよい', 'k'],
    ['PC', 'ルータ', '③ RS: 宛先 ff02::2（全ルータ）', 'b'],
    ['ルータ', 'PC', '④ RA: 2001:db8:1:10::/64、ルータの寿命 1800 秒、M=0 O=1', 'b'],
    ['PC', 'PC', '⑤ プレフィックス + インターフェース ID でグローバルアドレスを作る', 'k'],
    ['PC', 'LAN の他の機器', '⑥ NS（DAD）: 2001:db8:1:10::… を使っている機器は？', 'b'],
    ['PC', 'PC', '⑦ 使用開始。デフォルトゲートウェイ = ルータの fe80::1（RA の送信元）', 'k'],
    ['PC', 'ルータ', '⑧ O=1 なので DHCPv6 で DNS サーバを問い合わせる', 'b'],
  ], { y: 6, gap: 40 }), 'SLAAC でアドレスが付くまで');

  // ARP（ブロードキャスト）と NS（要請ノードマルチキャスト）
  const ndArp = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 266, heads: ['① IPv4 の ARP: 宛先 MAC はブロードキャスト。全部の端末が受け取って中を見る', '② IPv6 の NS: 宛先は要請ノードマルチキャスト。対象の端末の NIC だけが受け取る'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 132;
      s += dev(80, y, 'pc', 'PC-A', { sub: i ? '2001:db8:1:10::50' : '10.1.10.50' }) + dev(250, y, 'switch', 'L2 SW');
      s += wire(104, y, 218, y) + side(104, y, 218, y, { off: -22, c: 'b', trim: [4, 4] });
      s += t(161, y - 34, i ? 'NS: ::20 の MAC は？' : 'ARP: .20 の MAC は？', { size: 11, anchor: 'middle', fill: C.blue });
      [[-70, i ? '::10' : '.10', false], [0, i ? '::11' : '.11', false], [70, i ? '::20（対象）' : '.20（対象）', true]].forEach(([dy, a, tgt], k) => {
        const hy = y + dy, sy = y + (k - 1) * 8;
        s += dev(470, hy, 'pc', '') + wire(282, sy, 446, hy) + side(282, sy, 446, hy, { off: -10, c: 'b', trim: [40, 8] });
        const take = !i || tgt;
        s += t(500, hy - 2, [a, take ? (tgt ? '受け取って応答する' : '受け取って中を見る') : 'NIC で破棄（OS に渡さない）'], { size: 11, fill: take ? (tgt ? C.green : C.ink) : C.sub });
      });
      s += t(20, P.ys[i] + P.h - 12, i ? '宛先 MAC 33:33:ff:00:00:20。スイッチは全ポートに送るが、参加していない NIC は受け取らない' : '宛先 MAC ff:ff:ff:ff:ff:ff。同じ VLAN の全端末の CPU が ARP を処理する', { size: 11, fill: C.sub });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'ARP と NS の宛先の違い');
  })();

  // RA の M / O フラグと、端末がどこから何を取るか
  const moFlags = (() => {
    const F = [['① M=0 O=0', 'アドレス: SLAAC / DNS: RA の RDNSS / GW: RA', false, false], ['② M=0 O=1', 'アドレス: SLAAC / DNS: DHCPv6（ステートレス）/ GW: RA', false, true], ['③ M=1', 'アドレス: DHCPv6（ステートフル）/ DNS: DHCPv6 / GW: RA', true, true]];
    const P = panels(3, { dir: 'v', arrow: false, h: 150, heads: F.map(f => f[0] + '（' + f[1].split(' / ')[0] + '）') });
    let s = P.s;
    F.forEach(([h, res, M, D], i) => {
      const y = P.ys[i] + 74;
      s += dev(110, y, 'l3', 'ルータ') + dev(360, y, 'pc', 'PC') + dev(610, y, 'server', 'DHCPv6 サーバ');
      s += wire(142, y, 336, y) + wire(384, y, 592, y, { dash: !D });
      s += side(142, y, 336, y, { off: -14, c: 'b', trim: [6, 6] }) + t(239, y - 24, 'RA（' + h.slice(2) + (i === 0 ? '、RDNSS' : '') + '）', { size: 11, anchor: 'middle', fill: C.blue });
      if (D) s += side(592, y, 384, y, { off: 14, c: 'b', trim: [6, 6] }) + t(488, y - 24, M ? 'アドレスと DNS' : 'DNS だけ', { size: 11, anchor: 'middle', fill: C.blue });
      else s += t(488, y - 14, '使わない', { size: 11, anchor: 'middle', fill: C.sub });
      s += t(20, P.ys[i] + P.h - 12, res, { size: 11.5 });
    });
    return svg(720, P.ys[2] + P.h + 8, s, 'RA の M / O フラグ');
  })();

  // デュアルスタックの端末が IPv6 と IPv4 のどちらで接続するか
  const dualPick = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 220, heads: ['① AAAA と A の両方が返った: IPv6 で接続する', '② IPv6 の経路が途中で切れている: IPv6 の接続を待たずに IPv4 でも接続する'], tones: ['k', 'r'] });
    let s = P.s;
    s += seq([['PC', 110], ['DNS', 360], ['Web サーバ', 610]], [
      ['PC', 'DNS', 'AAAA? / A?', 'b'],
      ['DNS', 'PC', 'AAAA 2001:db8:5::10 / A 192.0.2.10', 'b'],
      ['PC', 'Web サーバ', 'IPv6 で接続（RFC 6724: IPv6 を優先）', 'g'],
    ], { y: P.ys[0] + 40, gap: 40 });
    s += seq([['PC', 110], ['DNS', 360], ['Web サーバ', 610]], [
      ['PC', 'PC', 'AAAA と A は ① と同じく取得済み', 'k'],
      ['PC', 'Web サーバ', 'IPv6 で接続（応答がない）', 'r', { x: true }],
      ['PC', 'PC', '約 250 ms 待っても応答がない（RFC 8305）', 'k'],
      ['PC', 'Web サーバ', 'IPv4 で接続', 'g'],
    ], { y: P.ys[1] + 40, gap: 40 });
    return svg(720, P.ys[1] + P.h + 8, s, 'IPv6 と IPv4 のどちらで接続するか');
  })();

  // 使用例: /48 を VLAN ごとの /64 に分け、デュアルスタックで配る
  const useV6 = (() => {
    let s = '';
    s += box(240, 20, 240, 40, ['回線事業者から 2001:db8:1::/48'], { c: 'w', bold: true, size: 12 });
    [[110, 'VLAN 10', '2001:db8:1:10::/64'], [360, 'VLAN 20', '2001:db8:1:20::/64'], [610, 'VLAN 99', '2001:db8:1:99::/64']].forEach(([x, a, b]) => { s += wire(360, 60, x, 96, { w: 1.5 }) + box(x - 100, 96, 200, 44, [a, b], { c: 'w', size: 11.5 }); });
    s += t(20, 170, 'サブネット ID（4 つ目のブロック）を VLAN 番号にそろえる', { size: 11.5, fill: C.sub });
    s += dev(150, 260, 'l3', 'L3 SW', { sub: 'Vlan10' }) + dev(560, 260, 'pc', 'PC');
    s += wire(182, 260, 536, 260, { w: 2 });
    s += box(40, 320, 250, 82, ['10.1.10.1/24', '2001:db8:1:10::1/64', 'fe80::1（リンクローカル）', 'RA: M=0 O=1'], { c: 'w', size: 11, align: 'left' });
    s += box(430, 320, 270, 82, ['10.1.10.50/24（DHCP）', '2001:db8:1:10:… /64（SLAAC）', '一時アドレス 2001:db8:1:10:…（RFC 8981）', 'GW: fe80::1 / 10.1.10.1'], { c: 'w', size: 11, align: 'left' });
    s += side(182, 260, 536, 260, { off: -14, c: 'b', trim: [6, 6] }) + t(359, 236, 'RA でプレフィックスと GW', { size: 11, anchor: 'middle', fill: C.blue });
    return svg(720, 412, s, '/48 の分け方と配られるアドレス');
  })();

  { const S = L('ip-v6');
    S.lead = 'IPv6 は 128 bit のアドレスを使う IP です。LAN は /64 で分け、端末はルータの RA からプレフィックスとデフォルトゲートウェイを受け取り、アドレスを自分で作ります（SLAAC）。ARP の代わりに ICMPv6 の近隣探索（ND）を使います。'
      + '<ul class="lead-pts"><li>/64 のサブネットに 2<sup>64</sup> 個のアドレスがあり、NAT なしで各機器にグローバルアドレスを付けられます。外からの通信の制御は FW のルールで行います。</li><li>デフォルトゲートウェイは RA でしか配られません（DHCPv6 では配らない）。</li><li>1 つの IF にリンクローカル・グローバル・一時アドレスが同時に付きます。</li><li>ICMPv6 を止めると ND と PMTUD が動かず、通信できなくなります。</li></ul>'; }
  tag('ip-v6', 'アドレスの形', 'ip-v6:1');
  { const s2 = sec('ip-v6', 'SLAAC と RA'); s2.fig = slaacFull; s2.memo = 'ip-v6:2'; s2.body = NW.body4({
    need: 'IPv6 の端末に、アドレス・プレフィックス長・デフォルトゲートウェイを 1 台ずつ手で設定するのは現実的ではありません。',
    what: 'SLAAC（RFC 4862）では、ルータが RA でプレフィックス（/64）を知らせ、端末がそのプレフィックスと自分のインターフェース ID からアドレスを作ります。使う前に DAD（重複アドレス検出）で、同じアドレスの機器がいないかを NS で確かめます。',
    result: '端末はグローバルアドレスを自分で付け、RA を送ったルータのリンクローカルアドレスをデフォルトゲートウェイにします。RA が届かない VLAN では、端末はリンクローカルアドレスしか持たず、IPv6 で外に出られません。',
    check: 'ルータで <code>show ipv6 interface Vlan10</code> を実行し、ND advertised reachable time と、Hosts use stateless autoconfig for addresses の行を見ます。PC で <code>ipconfig</code>（Windows）を実行し、IPv6 アドレスとデフォルトゲートウェイ（fe80:: で始まる）を見ます。',
  }, 'ip-v6 SLAAC と RA'); }
  after('ip-v6', 'SLAAC と RA', { h: 'M / O フラグと DHCPv6', fig: moFlags, memo: 'ip-v6:4', body: {
    need: 'SLAAC だけでは、DNS サーバのアドレスを配れない端末があります。アドレスを台帳どおりに固定で配りたい場合もあります。',
    what: 'RA の M フラグ（Managed）が 1 なら、アドレスを DHCPv6 で取ります。O フラグ（Other）が 1 なら、アドレス以外（DNS など）を DHCPv6 で取ります。DNS は RA の RDNSS オプション（RFC 8106）でも配れます。',
    result: 'M=1 で DHCPv6 サーバ（またはリレー）がないと、アドレスが付かない端末が出ます。どの組み合わせでも、デフォルトゲートウェイは RA で配られます。',
    check: 'ルータで <code>show ipv6 interface Vlan10</code> の Hosts use DHCP to obtain routable addresses（M=1）/ other config（O=1）の行を見ます。PC で <code>ipconfig /all</code> の DHCPv6 IAID と DNS サーバを見ます。',
  }, cfg: [['設定例: O=1（DNS を DHCPv6 で配る）', ['interface Vlan10', ' ipv6 address 2001:db8:1:10::1/64', ' ipv6 nd other-config-flag', ' ipv6 dhcp relay destination 2001:db8:1:99::53']]] });
  after('ip-v6', 'アドレスの種類', { h: 'ARP の代わり（近隣探索）', fig: ndArp, memo: 'ip-v6:3', body: {
    need: 'IPv6 でも、同じリンクの相手に送るには相手の MAC アドレスが必要です。IPv6 には ARP もブロードキャストもありません。',
    what: '近隣探索（ND、RFC 4861）の NS（Neighbor Solicitation）で MAC を問い合わせ、相手が NA（Neighbor Advertisement）で答えます。NS の宛先は、調べたいアドレスの下位 24 bit から作る要請ノードマルチキャスト（ff02::1:ffXX:XXXX）です。',
    result: '同じ VLAN の全端末が処理する ARP と違い、NS は対象の端末の NIC だけが受け取ります。他の端末は NIC で破棄するので、CPU で処理しません。',
    check: 'ルータで <code>show ipv6 neighbors</code>（IPv6 Address、Link-layer Addr、State: REACH / STALE / INCMP）を見ます。Linux では <code>ip -6 neigh</code>。',
  } });
  append('ip-v6', 'デュアルスタック', [{ fig: dualPick, memo: 'ip-v6:5', body: {
    need: 'デュアルスタックの端末は、宛先に IPv6 と IPv4 のどちらでも接続できる場合、どちらかを選ぶ必要があります。',
    what: '端末は DNS に AAAA（IPv6）と A（IPv4）の両方を問い合わせ、両方が返れば IPv6 を優先します（RFC 6724）。IPv6 の接続が応答しないときは、少し待って IPv4 でも接続を始めます（Happy Eyeballs、RFC 8305）。',
    result: 'IPv6 の経路や FW の設定が漏れていると、毎回 IPv6 の接続が失敗してから IPv4 で接続するので、表示が遅くなります。IPv6 の不具合が「遅い」という症状で現れます。',
    check: 'PC で <code>nslookup -type=AAAA 宛先</code> を実行し、AAAA が返るかを見ます。<code>ping -6</code> と <code>ping -4</code>、<code>tracert -6</code> で、IPv6 の経路が通っているかを確かめます。',
  } }]);
  after('ip-v6', 'デュアルスタック', { h: '使用例: /48 を VLAN に割り当てる', fig: useV6, memo: 'ip-v6:6', body: {
    need: '回線事業者から 2001:db8:1::/48 を割り当てられた本社で、既存の IPv4 の VLAN に IPv6 を足します。',
    what: 'VLAN ごとに /64 を割り当て、サブネット ID（4 つ目のブロック）を VLAN 番号にそろえます。L3 SW の VLAN IF に IPv4 と IPv6 の両方のアドレスを設定し、O=1 で DNS を DHCPv6 で配ります。',
    result: 'PC は RA を受けて SLAAC でアドレスを作り、GW を fe80::1 にします。AAAA のある宛先には IPv6、ない宛先には IPv4 で接続します。',
    check: 'L3 SW で <code>show ipv6 interface brief</code>、PC で <code>ipconfig /all</code>（IPv6 アドレス、一時 IPv6 アドレス、リンクローカル、デフォルトゲートウェイ）を見ます。',
  }, cfg: [['設定例: L3 SW の VLAN 10', ['ipv6 unicast-routing', 'interface Vlan10', ' ip address 10.1.10.1 255.255.255.0', ' ipv6 address 2001:db8:1:10::1/64', ' ipv6 address fe80::1 link-local', ' ipv6 nd other-config-flag']]] });
})();
