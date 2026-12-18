// 教材の「詳しく」欄: 冗長化（FHRP・トラッキング・切替時間）
(function () {
  const { svg, t, box, arrow, wire, note, dev, pkt, seq, table, term, steps, ok, ng, panels, side, bar, C } = NW.K;

  // ---------------------------------------------------------------- ha-fhrp
  const fhrpcmp = svg(720, 344, table(20, 6, [150, 175, 175, 180], [
    ['', 'HSRP', 'VRRP', 'GLBP'],
    ['規格', 'Cisco 独自', '標準（RFC 5798）', 'Cisco 独自'],
    ['役割の名前', 'Active / Standby', 'Master / Backup', 'AVG / AVF'],
    ['仮想 MAC', ['0000.0c07.acXX（v1）', '0000.0c9f.fXXX（v2）'], '0000.5e00.01XX', '0007.b400.XXYY'],
    ['Hello の既定', 'Hello 3 秒 / Hold 10 秒', '広告 1 秒（約 3.6 秒で切替）', 'Hello 3 秒 / Hold 10 秒'],
    ['preempt の既定', '!無効', '有効', '無効'],
    ['負荷分散', 'VLAN ごとに Active を分ける', 'VLAN ごとに Master を分ける', '1 つの仮想 IP で自動に分ける'],
  ], { rh: 38, size: 12, boldCol: 0, mono: [] }) + note(20, 284, 680, ['他社の機器と組むときは VRRP です。', 'HSRP から VRRP に移すときは、preempt の既定が逆なので切替の動きが変わります。']), 'HSRP・VRRP・GLBP の違い');

  // VLAN ごとに Active を分ける
  const split = (() => {
    let s = '';
    s += dev(200, 50, 'l3', 'CORE1', { sub: 'VLAN 10 の Active・STP ルート' }) + dev(520, 50, 'l3', 'CORE2', { sub: 'VLAN 20 の Active・STP ルート' }) + dev(360, 230, 'switch', 'ACC1');
    s += wire(232, 50, 488, 50, { w: 3, c: 'p' });
    s += wire(210, 100, 340, 216, { w: 2.5 }) + wire(510, 100, 380, 216, { w: 2.5 });
    s += side(340, 216, 210, 100, { c: 'b', w: 2.5, off: 14, trim: [8, 10], label: 'VLAN 10', size: 12, along: true, loff: 10 });
    s += side(380, 216, 510, 100, { c: 'g', w: 2.5, off: -14, trim: [8, 10], label: 'VLAN 20', size: 12, along: true, loff: 10 });
    s += table(20, 290, [130, 180, 180, 190], [
      ['VLAN', 'STP ルート', 'HSRP の Active', '片方が落ちたら'],
      ['10（社員）', 'CORE1（priority 4096）', 'CORE1（priority 110）', 'CORE2 が両方を受け持つ'],
      ['20（電話）', 'CORE2（priority 4096）', 'CORE2（priority 110）', 'CORE1 が両方を受け持つ'],
    ], { rh: 30, size: 12, boldCol: 0 });
    s += note(20, 392, 680, ['普段は両方の CORE とアップリンクを使えます。', '片方が落ちたときに 1 台ですべての通信を処理できるかは、帯域の見積もりで確かめます。']);
    return svg(720, 458, s, 'VLAN ごとに Active を分ける');
  })();

  // ---------------------------------------------------------------- ha-track
  // decrement の計算
  const decr = (() => {
    let s = t(20, 16, 'R1（priority 110）と R2（priority 100）。WAN が落ちたときの R1 の priority', { size: 12, bold: true });
    const rows = [['decrement 5', 105, 'r', '!R1 が Active のまま（105 > 100）'], ['decrement 20', 90, 'g', 'R2 が Active になる（90 < 100）']];
    const X = v => 180 + v * 2.4;
    rows.forEach(([n, v, c, l], i) => {
      const y = 40 + i * 56;
      s += t(20, y + 21, n, { size: 12, bold: true }) + box(180, y, X(v) - 180, 30, String(v), { c, bold: true, size: 13 }) + t(X(112), y + 20, l, { size: 12 });
    });
    s += `<line x1="${X(100)}" y1="30" x2="${X(100)}" y2="${40 + 2 * 56}" stroke="${C.purple}" stroke-width="2" stroke-dasharray="5 3"/>` + t(X(100), 166, 'R2 の 100', { size: 11, anchor: 'middle', fill: C.purple, bold: true });
    s += note(20, 184, 680, ['decrement は「下げた後に相手を下回る値」にします。', 'R1 110・R2 100 なら 11 以上で、余裕を見て 20 にすることが多いです。', '!R2 側に preempt が無いと、priority が逆転しても Active は替わりません。', 'WAN を 2 本 track するときは、1 本のダウンで Active を渡すのか、', '2 本ともダウンしたら渡すのかを決めて値を割り振ります。']);
    return svg(720, 320, s, 'decrement の決め方');
  })();

  // 戻りを遅らせる
  const delay = (() => {
    let s = '';
    const X = sec => 180 + sec * 4.8; // 0〜100 秒
    const wave = (y, pts, c) => `<polyline points="${pts.map(([sec, up]) => `${X(sec)},${up ? y : y + 30}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5"/>`;
    const step = arr => arr.flatMap(([sec, up], i) => i === 0 ? [[sec, up]] : [[sec, arr[i - 1][1]], [sec, up]]);
    s += t(20, 40, 'WAN の状態', { size: 12, bold: true }) + t(150, 30, 'up', { size: 10, fill: C.sub, anchor: 'end' }) + t(150, 60, 'down', { size: 10, fill: C.sub, anchor: 'end' });
    s += wave(26, step([[0, 1], [10, 0], [18, 1], [24, 0], [30, 1], [34, 0], [40, 1], [100, 1]]), C.red);
    s += t(20, 110, 'track（delay up 60）', { size: 12, bold: true }) + t(150, 100, 'up', { size: 10, fill: C.sub, anchor: 'end' }) + t(150, 130, 'down', { size: 10, fill: C.sub, anchor: 'end' });
    s += wave(96, step([[0, 1], [10, 0], [100, 0], [100, 1]]), C.green);
    s += wave(96, [[10, 0], [100, 0]], C.green);
    s += `<line x1="${X(40)}" y1="70" x2="${X(40)}" y2="150" stroke="${C.gray}" stroke-dasharray="3 3"/><line x1="${X(100)}" y1="70" x2="${X(100)}" y2="150" stroke="${C.gray}" stroke-dasharray="3 3"/>`;
    s += arrow(X(40) + 4, 160, X(100) - 4, 160, { c: 'k', start: true, label: '最後に戻ってから 60 秒、安定を確かめてから戻す', size: 11, ly: 16 });
    s += `<line x1="180" y1="196" x2="${X(100)}" y2="196" stroke="${C.sub}"/>` + [0, 20, 40, 60, 80, 100].map(v => t(X(v), 212, v + ' 秒', { size: 10, fill: C.sub, anchor: 'middle' })).join('');
    s += note(20, 228, 680, ['回線がダウンと復旧を繰り返すと（フラップ）、そのたびに切替が起きて通信が止まります。', 'track に delay up を付けると、落ちたらすぐ切り替え、戻るのは安定してからにできます。']);
    return svg(720, 284, s, '戻りを遅らせてフラップを防ぐ');
  })();

  // ---------------------------------------------------------------- ha-converge
  const breakdown = svg(720, 260, table(20, 6, [230, 130, 110, 110, 100], [
    ['障害の種類', '検知', '計算', '反映', '合計'],
    [['ケーブルが抜けた', '（リンクダウン）'], '約 0.05 秒', '約 0.1 秒', '約 0.3 秒', '約 0.5 秒'],
    [['途中の装置の故障', '（OSPF の Dead 待ち）'], '!40 秒', '約 0.1 秒', '約 0.3 秒', '!約 40 秒'],
    [['同じ障害で BFD あり', '（300ms × 3）'], '約 0.9 秒', '約 0.1 秒', '約 0.3 秒', '約 1.3 秒'],
  ], { rh: 44, size: 12, boldCol: 0, hl: (i) => i === 3 ? 'g' : null }) + note(20, 196, 680, ['数字は目安です。切替時間のほとんどは「気付くまで」で決まり、計算と反映は機器の性能と経路の数で変わります。', '!リンクダウンする試験だけで合格にすると、2 行目の障害で要件を満たせないことに気付けません。']), '検知の違いで切替時間がどう変わるか');

  // 連続データで測る
  const measure = svg(720, 300, table(20, 6, [210, 170, 300], [
    ['測り方', '分かる細かさ', 'メモ'],
    ['ping（1 秒間隔）', '1 秒', '落ちた数 × 1 秒。Windows の既定'],
    ['ping -i 0.1（Linux）', '0.1 秒', '短い間隔は root 権限が要ることがある'],
    ['トラジェネ・iperf（UDP）', '1 ミリ秒', '1 秒に 1,000 個送り、失った数を数える'],
  ], { rh: 34, size: 12, boldCol: 0 }) + t(20, 166, '計算例', { size: 12, bold: true }) + box(20, 176, 210, 44, ['1 秒に 1,000 個', '送り続ける'], { c: 'b', size: 12 }) + arrow(232, 198, 268, 198, { c: 'k', w: 2 }) + box(270, 176, 180, 44, ['切替中に', '350 個失った'], { c: 'r', size: 12 }) + arrow(452, 198, 488, 198, { c: 'k', w: 2 }) + box(490, 176, 210, 44, ['止まった時間', '350 ÷ 1,000 = 0.35 秒'], { c: 'g', size: 12, bold: true }) + note(20, 238, 680, ['要件が「1 秒以内」なら、1 秒間隔の ping では合否を判断できません。要件より 1 桁細かく測れる方法を選びます。']), '細かく測る');

  NW.addLearnDeep({
    'ha-fhrp': {
      '仮想 IP': [{ h: 'HSRP・VRRP・GLBP の違い', fig: fhrpcmp, body: `<p>どれも「2 台以上で 1 つの GW を受け持つ」仕組みですが、既定の動きが少しずつ違います。特に preempt の既定は HSRP と VRRP で逆です。</p><p class="pt">PC の ARP テーブルには仮想 MAC が入ります。キャプチャで 0000.0c07.ac や 0000.5e00.01 で始まる MAC を見たら、FHRP の仮想 MAC です。</p>` }],
      'STP とそろえる': [{ h: 'VLAN ごとに Active を分ける', fig: split, body: `<p>すべての VLAN を片方の CORE に集めると、もう片方は普段は転送に使われません。VLAN ごとに STP のルートと HSRP の Active を交互に割り当てると、普段から両方を使えます。</p>`, cfg: [['CORE1（VLAN 10 の主）', ['spanning-tree vlan 10 priority 4096', 'spanning-tree vlan 20 priority 8192', 'interface Vlan10', ' standby 10 ip 10.1.10.1', ' standby 10 priority 110', ' standby 10 preempt', 'interface Vlan20', ' standby 20 ip 10.1.20.1', ' standby 20 preempt']]] }],
    },
    'ha-track': {
      '上流の障害を伝える': [{ h: 'decrement の決め方', fig: decr, body: `<p>track で下げる値（decrement）は、相手の priority を下回るように決めます。足りないと、WAN が落ちても Active が替わらず、通信が止まったままになります。</p>`, cfg: [['WAN の状態で priority を下げる', ['track 1 interface Gi0/0 line-protocol', 'interface Vlan10', ' standby 10 priority 110', ' standby 10 preempt', ' standby 10 track 1 decrement 20']]] }],
      'IP SLA': [{ h: '戻りを遅らせる', fig: delay, body: `<p>回線が不安定なとき、track が上下するたびに切替と切り戻しが起き、そのたびに通信が止まります。落ちたときはすぐ切り替え、戻るのは安定してからにします。</p>`, cfg: [['戻りを 60 秒遅らせる', ['track 1 ip sla 1 reachability', ' delay down 3 up 60']]] }],
    },
    'ha-converge': {
      '切替時間の内訳': [{ h: '検知の違いで切替時間がどう変わるか', fig: breakdown, body: `<p>同じ構成でも、障害の種類で切替時間は 100 倍近く変わります。設計書には、障害の種類ごとに見積もりを書きます。</p>` }],
      '実測する': [{ h: '細かく測る', fig: measure, body: `<p>1 秒より短い切替を確かめるときは、ping ではなく、一定の速さでパケットを送り続けて失った数を数えます。</p><p>行きと帰りで止まる時間が違うことがあるので、両方向に流して測ります。</p>` }],
    },
  });
})();
