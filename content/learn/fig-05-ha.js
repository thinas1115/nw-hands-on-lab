// 冗長化の図: docs/research/ha/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, term, termH, panels, flowV, ok, ng, seq, note, bar, C } = NW.K;
  const L = id => NW.learn[id];
  const tag = NW.memoTag, append = NW.addPartsAfter, after = NW.addSecAfter;
  const l3 = (x, y, name, sub) => dev(x, y, 'l3', name, { sub });

  // ================================================================ ha-fhrp
  // FHRP とは: 端末に書けるゲートウェイは 1 つ
  const fhrpWhy = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 236, heads: ['① FHRP なし: PC の GW は CORE1 の実アドレス 10.1.10.2', '② FHRP あり: PC の GW は 2 台で共有する仮想 IP 10.1.10.1'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i];
      s += l3(140, y + 74, 'CORE1', '10.1.10.2') + l3(400, y + 74, 'CORE2', '10.1.10.3') + dev(270, y + 176, 'pc', 'PC-1', { sub: 'GW = ' + (i ? '10.1.10.1' : '10.1.10.2') });
      s += wire(172, y + 74, 368, y + 74, { c: 'r', dash: true }) + wire(158, y + 88, 252, y + 158, { c: 'r', dash: true }) + wire(382, y + 88, 288, y + 158);
      s += ng(174, y + 54);
      if (i) s += side(288, y + 158, 382, y + 88, { off: -14, c: 'g', trim: [6, 8] });
      else s += side(252, y + 158, 158, y + 88, { off: 14, c: 'r', trim: [6, 30], ng: true });
      s += t(470, y + 70, i ? ['CORE1 が止まると、CORE2 が', '仮想 IP 10.1.10.1 を引き継ぐ。', 'PC の設定は変えずに通信できる'] : ['CORE1 が止まると、PC の GW が', 'なくなる。CORE2 は動いているが、', 'PC は 10.1.10.2 にしか送らない'], { size: 12, lh: 20, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'ゲートウェイが 1 つしか書けない端末と FHRP');
  })();

  // 仮想 IP と仮想 MAC: ARP に Active だけが応答する
  const arpFig = (() => {
    let s = seq([['CORE1 Active', 110], ['PC-1', 360], ['CORE2 Standby', 610]], [
      ['PC-1', 'CORE1 Active', 'ARP 要求: 10.1.10.1 の MAC は？', 'b'],
      ['PC-1', 'CORE2 Standby', 'ARP 要求（ブロードキャスト）', 'b'],
      ['CORE1 Active', 'PC-1', 'ARP 応答: 0000.0c9f.f00a（仮想 MAC）', 'g', { bold: true }],
      ['CORE2 Standby', 'CORE2 Standby', '応答しない', 'k'],
    ], { gap: 40 });
    const y = 30 + 4 * 40 + 24;
    s += term(20, y, 400, ['C:\\> arp -a 10.1.10.1', '  インターネット アドレス  物理アドレス', '!  10.1.10.1             00-00-0c-9f-f0-0a'], { size: 11.5 });
    s += t(440, y + 18, ['PC の ARP テーブルに入るのは仮想 MAC。', 'どちらの機器が Active でも、', 'PC の ARP の内容は変わらない'], { size: 12, lh: 19 });
    return svg(720, y + termH(3) + 10, s, '仮想 IP の ARP に Active が仮想 MAC で応答する');
  })();

  // 切替: Hold 経過 → Active → Gratuitous ARP → スイッチの MAC テーブル
  const garp = (() => {
    const P = panels(3, { dir: 'v', h: 214, heads: ['① CORE1 が停止。CORE2 に Hello が届かない', '② Hold（10 秒）経過で CORE2 が Active になり、Gratuitous ARP を送る', '③ ACC の MAC アドレステーブルで、仮想 MAC のポートが変わる'], tones: ['r', 'k', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += l3(90, y + 66, 'CORE1', i ? 'Init（停止中）' : 'Active → 停止') + l3(310, y + 66, 'CORE2', i ? 'Active' : 'Standby') + dev(200, y + 160, 'switch', 'ACC');
      s += wire(122, y + 66, 278, y + 66, { c: 'r', dash: true }) + wire(106, y + 80, 184, y + 146, { c: 'r', dash: true }) + wire(294, y + 80, 216, y + 146);
      s += t(126, y + 136, 'Gi1/0/1', { size: 10.5, fill: C.sub, anchor: 'end' }) + t(274, y + 136, 'Gi1/0/2', { size: 10.5, fill: C.sub });
      s += ng(124, y + 46);
    });
    let y = P.ys[0];
    s += t(380, y + 60, ['CORE2 は 3 秒ごとの Hello を待つ。', 'Hold（10 秒）の間に 1 つも届かないと、', 'Active が止まったと判断する'], { size: 12, lh: 20 });
    y = P.ys[1];
    s += side(294, y + 80, 216, y + 146, { off: -14, c: 'b', trim: [6, 8] });
    s += t(380, y + 56, ['Gratuitous ARP（ブロードキャスト）', '送信元 MAC: 0000.0c9f.f00a（仮想 MAC）', '送信元 IP: 10.1.10.1（仮想 IP）', 'ログ: %HSRP-5-STATECHANGE: Vlan10 Grp 10', '      state Standby -> Active'], { size: 12, lh: 20 });
    y = P.ys[2];
    s += term(350, y + 42, 340, ['ACC# show mac address-table address 0000.0c9f.f00a', 'Vlan  Mac Address     Type     Ports', '!  10  0000.0c9f.f00a  DYNAMIC  Gi1/0/2'], { size: 10.5 });
    s += t(350, y + 140, ['切替前は Gi1/0/1（CORE1 側）だった行が', 'Gi1/0/2 に変わり、PC の通信は CORE2 へ届く'], { size: 12, lh: 20, fill: C.green });
    return svg(720, P.ys[2] + P.h + 8, s, 'Active が止まってから通信が CORE2 に届くまで');
  })();

  // 使用例: コア 2 台の HSRP
  const useFhrp = (() => {
    let s = '';
    s += l3(170, 60, 'CORE1', '10.1.10.2 / Pri 110') + l3(470, 60, 'CORE2', '10.1.10.3 / Pri 100') + dev(320, 170, 'switch', 'ACC');
    s += wire(202, 60, 438, 60) + wire(188, 74, 302, 156) + wire(452, 74, 338, 156);
    s += box(255, 16, 130, 26, '仮想 IP 10.1.10.1', { c: 'b', size: 11.5, bold: true });
    [200, 320, 440].forEach((x, i) => { s += dev(x, 272, 'pc', 'PC-' + (i + 1)) + wire(320 + (x - 320) * 0.15, 184, x, 254); });
    s += t(560, 286, 'VLAN 10（10.1.10.0/24）', { size: 11.5, fill: C.sub });
    s += t(560, 304, 'GW = 10.1.10.1', { size: 11.5, fill: C.sub });
    s += term(20, 330, 680, ['CORE1# show standby brief', '                     P indicates configured to preempt.', 'Interface   Grp  Pri P State   Active          Standby         Virtual IP', '!Vl10        10   110 P Active  local           10.1.10.3       10.1.10.1'], { size: 11 });
    return svg(720, 330 + termH(4) + 8, s, 'コア 2 台で VLAN 10 のゲートウェイを冗長化する');
  })();

  { const S = L('ha-fhrp');
    S.lead = 'FHRP（HSRP・VRRP）は、2 台以上のルータ・L3 スイッチで 1 つの仮想 IP と仮想 MAC を共有し、端末のデフォルトゲートウェイを冗長化するプロトコルです。'
      + '<ul class="lead-pts"><li>端末のゲートウェイは仮想 IP のまま、Active（VRRP では Master）が止まると別の機器が引き継ぎます。</li><li>引き継ぐまでに Hold の時間（HSRP 既定 10 秒、VRRPv3 既定 約 3 秒）がかかります。</li><li>1 グループで転送するのは 1 台です。負荷を分けるには VLAN ごとに Active を分けます。</li><li>上流の回線の障害は、track を付けないと切替のきっかけになりません（ha-track）。</li><li>HSRP は Cisco 独自で preempt が既定で無効、VRRP は RFC 9568 の標準で preempt が既定で有効です。</li></ul>'; }
  NW.addLearnIntro({ 'ha-fhrp': [{ h: 'FHRP とは', parts: [
    { fig: fhrpWhy, body: {
      need: '端末に設定できるデフォルトゲートウェイは 1 つです。ゲートウェイの機器を 2 台にしても、端末が CORE1 の実アドレスを向いていれば、CORE1 が止まった時点で VLAN の全端末がほかのサブネットと通信できなくなります。',
      what: 'FHRP は、2 台で 1 つの仮想 IP（10.1.10.1）を共有し、そのとき Active の機器が仮想 IP 宛ての通信を受けます。端末のゲートウェイには仮想 IP を設定します。',
      result: 'CORE1 が止まっても CORE2 が仮想 IP を引き継ぐので、端末の設定を変えずに通信が続きます。',
      check: '<code>show standby brief</code>（HSRP）や <code>show vrrp brief</code>（VRRP）の State 列で、どちらが Active（Master）かを見ます。',
    } },
    { fig: arpFig, memo: 'ha-fhrp:1', body: {
      need: '仮想 IP を引き継いでも、端末の ARP テーブルに古い機器の MAC が残っていれば、端末は止まった機器にフレームを送り続けます。',
      what: '仮想 IP には仮想 MAC（HSRPv2 は 0000.0c9f.fXXX、VRRP は 0000.5e00.01XX、XX はグループ番号）を対応させ、端末の ARP 要求には Active だけが仮想 MAC で応答します。',
      result: '端末の ARP テーブルには仮想 MAC が入るので、Active が入れ替わっても端末の ARP を書き換える必要がありません。',
      check: '端末で <code>arp -a</code> を実行し、ゲートウェイの物理アドレスが仮想 MAC（00-00-0c-9f-f0-0a など）になっているかを見ます。',
    } },
  ] }] });
  append('ha-fhrp', '切替の流れ', [{ fig: garp, memo: 'ha-fhrp:2', body: {
    need: 'CORE2 が Active になっても、アクセススイッチの MAC アドレステーブルで仮想 MAC が CORE1 側のポートに向いたままだと、端末のフレームは止まった CORE1 へ送られます。',
    what: 'Standby は Hold の間 Hello を受けないと Active になり、仮想 MAC を送信元にした Gratuitous ARP をブロードキャストします。',
    result: 'スイッチはこのフレームで仮想 MAC を新しい Active のポートで学習し直すので、端末の通信は CORE2 に届きます。通信が止まるのは、CORE1 の停止から Hold が切れるまでの間です。',
    check: 'CORE2 で <code>show standby Vlan10</code> の State、ログの <code>%HSRP-5-STATECHANGE</code> を見ます。アクセススイッチで <code>show mac address-table address 0000.0c9f.f00a</code> の Ports 列が CORE2 側に変わったかを見ます。',
  } }]);
  tag('ha-fhrp', 'priority と preempt', 'ha-fhrp:3');
  tag('ha-fhrp', 'STP とそろえる', 'ha-fhrp:4');
  after('ha-fhrp', 'STP とそろえる', { h: '使用例: コア 2 台の HSRP', fig: useFhrp, memo: 'ha-fhrp:5', body: {
    need: 'コア L3 スイッチ 2 台（CORE1・CORE2）が VLAN 10 のゲートウェイで、平常時は CORE1 で転送し、CORE1 が止まったときだけ CORE2 に切り替えます。',
    what: '両方に同じグループ 10・仮想 IP 10.1.10.1 を設定し、CORE1 の priority を 110 にして preempt を付けます。CORE2 は既定の 100 のままです。',
    result: '平常時は CORE1 が Active で、CORE1 が止まると Hold（10 秒）後に CORE2 が Active になります。CORE1 が戻ると preempt で CORE1 が Active に戻ります。',
    check: 'CORE1 で <code>show standby brief</code> を実行し、Pri が 110、P（preempt）があり、State が Active、Standby 列が 10.1.10.3、Virtual IP が 10.1.10.1 かを見ます。',
  }, cfg: [['CORE1（CORE2 は ip address 10.1.10.3、priority なし）', ['interface Vlan10', ' ip address 10.1.10.2 255.255.255.0', ' standby version 2', ' standby 10 ip 10.1.10.1', ' standby 10 priority 110', ' standby 10 preempt']]] });

  // ================================================================ ha-track
  // track の流れ: IF ダウン → track Down → priority → 切替
  const trackFlow = svg(720, 5 * 66 + 4, flowV([['Gi1/0/1 ダウン', 'r'], ['track 1 が Down', 'r'], ['priority 110 → 90', 'a'], ['CORE2 が Active', 'g'], ['上流へは CORE2 経由', 'g']], [
    [0, 0, ['CORE1 の上流 IF（WAN1 向け）がダウンする', '%LINK-3-UPDOWN: Interface GigabitEthernet1/0/1, changed state to down']],
    [1, 1, ['track 1 interface Gi1/0/1 line-protocol が Down に変わる', '%TRACK-6-STATE: 1 interface Gi1/0/1 line-protocol Up -> Down']],
    [2, 2, 'standby 10 track 1 decrement 20 で、CORE1 の priority が 110 − 20 = 90 になる'],
    [3, 3, ['CORE2（100）の方が大きく、CORE2 に preempt があるので Active になる', '%HSRP-5-STATECHANGE: Vlan10 Grp 10 state Standby -> Active（CORE2）']],
    [4, 4, '端末の 10.1.10.1 宛ては CORE2 が受け、CORE2 の上流から出る'],
  ], { bw: 150, gap: 66, nw: 500 }), 'track で HSRP の Active が切り替わるまで');

  // BFD: Dead 40 秒を待つ場合と、0.9 秒で隣接を落とす場合
  const bfdTl = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['① BFD なし: OSPF は Dead（40 秒）が切れるまで隣接を保つ', '② BFD あり: 300 ms × 3 回届かないと BFD が Down、すぐ OSPF に知らせる'], tones: ['r', 'g'] });
    let s = P.s;
    const axis = (y, max, step, unit, sc) => { let a = wire(60, y, 60 + max * sc, y, { c: 'k' }); for (let v = 0; v <= max + 1e-9; v += step) a += wire(60 + v * sc, y - 4, 60 + v * sc, y + 4, { c: 'k' }) + t(60 + v * sc, y + 18, (Math.round(v * 10) / 10) + unit, { size: 10.5, anchor: 'middle', fill: C.sub }); return a; };
    let y = P.ys[0] + 100, sc = 14;
    s += axis(y, 40, 10, ' 秒', sc);
    s += wire(60, y - 60, 60, y, { c: 'r' }) + t(66, y - 48, '障害（IF は up のまま）', { size: 11.5, fill: C.red });
    [10, 20, 30].forEach(v => { s += t(60 + v * sc, y - 12, '✕', { size: 13, anchor: 'middle', bold: true, fill: C.red }); });
    s += t(60 + 20 * sc, y - 30, 'Hello（10 秒ごと）が届かない', { size: 11, anchor: 'middle', fill: C.sub });
    s += wire(60 + 40 * sc, y - 60, 60 + 40 * sc, y, { c: 'k' }) + t(60 + 40 * sc - 6, y - 48, 'Dead 切れ → 隣接 Down、SPF', { size: 11.5, anchor: 'end', bold: true });
    s += t(40, P.ys[0] + P.h - 14, 'この 40 秒の間、ルータは止まった経路へ転送し続ける', { size: 11.5, fill: C.red });
    y = P.ys[1] + 100; sc = 280;
    s += axis(y, 2, 0.3, ' 秒', sc);
    s += wire(60, y - 60, 60, y, { c: 'r' }) + t(66, y - 48, '障害', { size: 11.5, fill: C.red });
    [0.3, 0.6, 0.9].forEach(v => { s += t(60 + v * sc, y - 12, '✕', { size: 13, anchor: 'middle', bold: true, fill: C.red }); });
    s += wire(60 + 0.9 * sc, y - 60, 60 + 0.9 * sc, y - 26, { c: 'g' }) + t(60 + 0.9 * sc + 6, y - 48, 'BFD Down → OSPF の隣接 Down、SPF', { size: 11.5, bold: true, fill: C.green });
    s += t(40, P.ys[1] + P.h - 14, 'ログ: %OSPF-5-ADJCHG: ... from FULL to DOWN, Neighbor Down: BFD node down', { size: 11.5, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, '同じ障害での検知時間（OSPF の Dead と BFD）');
  })();

  // 使用例: CORE1 の上流 IF を track
  const useTrack = (() => {
    let s = '';
    s += dev(120, 50, 'router', 'WAN1') + dev(360, 50, 'router', 'WAN2');
    s += l3(120, 170, 'CORE1', 'Pri 110 → 90') + l3(360, 170, 'CORE2', 'Pri 100');
    s += wire(120, 90, 120, 156, { c: 'r', dash: true }) + wire(360, 90, 360, 156) + wire(152, 170, 328, 170);
    s += t(130, 108, 'Gi1/0/1', { size: 11, fill: C.sub }) + ng(120, 134);
    s += t(440, 120, ['上流 IF Gi1/0/1 のダウンで', 'CORE1 の priority が 90 になり、', 'CORE2 が Active になる'], { size: 12, lh: 19 });
    s += term(20, 240, 680, ['CORE1# show track 1', 'Track 1', '  Interface GigabitEthernet1/0/1 line-protocol', '!  Line protocol is Down (hw down)', '    1 change, last change 00:00:12', '  Tracked by:', '    HSRP Vlan10 10'], { size: 11 });
    s += term(20, 240 + termH(7) + 10, 680, ['CORE1# show standby brief', 'Interface   Grp  Pri P State    Active          Standby         Virtual IP', '!Vl10        10   90  P Standby  10.1.10.3       local           10.1.10.1'], { size: 11 });
    return svg(720, 240 + termH(7) + 10 + termH(3) + 8, s, '上流 IF のダウンで HSRP が切り替わったあとの表示');
  })();

  { const S = L('ha-track');
    S.lead = 'track は、IF の状態や IP SLA の結果を監視し、Down になったときに HSRP の priority を下げたり、スタティックルートを消したりする機能です。BFD は隣の機器との転送経路の故障を 1 秒未満で検知するプロトコルです。'
      + '<ul class="lead-pts"><li>FHRP は LAN 側の Hello しか見ないので、上流の回線が切れても track がないと Active のままです。</li><li>IF の監視は自分のポートのダウンしか分かりません。その先の障害は IP SLA で ping を送って確かめます。</li><li>BFD（300 ms × 3 など）は OSPF・BGP・スタティックに障害を知らせ、Dead タイマを待たずに経路を切り替えます。</li><li>戻りが早すぎると切替を繰り返すので、track の delay up で戻りを遅らせます。</li></ul>'; }
  tag('ha-track', '上流の障害を伝える', 'ha-track:1');
  append('ha-track', '上流の障害を伝える', [{ fig: trackFlow, memo: 'ha-track:2', body: {
    need: 'HSRP の Hello は LAN 側で届き続けるので、CORE1 の上流 IF が切れても、HSRP だけでは CORE1 が Active のままです。',
    what: 'track オブジェクトが上流 IF の状態を見て、Down になると HSRP の priority を decrement の値だけ下げます。',
    result: 'CORE1 の priority が CORE2 より低くなり、CORE2 に preempt があれば CORE2 が Active になります。decrement は、下げた値が相手の priority を下回るように決めます（110 − 20 = 90 &lt; 100）。',
    check: 'CORE1 で <code>show track 1</code> の状態（Line protocol is Down）と Tracked by、<code>show standby brief</code> の Pri 列（90）と State 列を見ます。',
  } }]);
  tag('ha-track', 'IP SLA', 'ha-track:3');
  append('ha-track', 'BFD', [{ fig: bfdTl, memo: 'ha-track:4', body: {
    need: '途中にキャリアの L2 装置がある回線では、対向の障害でも自分の IF は up のままです。OSPF は Dead（既定 40 秒）が切れるまで隣接を保ち、その間は止まった経路へ転送します。',
    what: 'BFD は隣の機器と短い間隔（例: 300 ms）で制御パケットを送り合い、決めた回数（例: 3 回）続けて届かないとセッションを Down にして、登録した OSPF・BGP に知らせます。',
    result: 'OSPF は BFD の通知を受けてすぐ隣接を落とし、SPF で別の経路に切り替えます。検知は約 0.9 秒で、Dead の 40 秒を待ちません。',
    check: '<code>show bfd neighbors</code> の State（Up / Down）と、OSPF のログ <code>Neighbor Down: BFD node down</code> を見ます。',
  } }]);
  after('ha-track', '何を見て切り替えるか', { h: '使用例: 上流 IF を track する', fig: useTrack, memo: 'ha-track:5', body: {
    need: 'コア 2 台（CORE1・CORE2）が VLAN 10 の HSRP で、CORE1 の上流 IF Gi1/0/1 が WAN1 につながっています。Gi1/0/1 が切れたら、上流へは CORE2 経由で出したい構成です。',
    what: 'CORE1 に Gi1/0/1 の line-protocol を見る track 1 を作り、HSRP に decrement 20 で登録します。CORE2 にも preempt を付けます。',
    result: 'Gi1/0/1 がダウンすると CORE1 の priority が 90 になり、CORE2（100）が Active になります。Gi1/0/1 が戻ると priority が 110 に戻り、CORE1 の preempt で CORE1 が Active に戻ります。',
    check: 'CORE1 で <code>show track 1</code> の Line protocol と Tracked by（HSRP Vlan10 10）、<code>show standby brief</code> の Pri（90）・State（Standby）・Active 列（10.1.10.3）を見ます。',
  }, cfg: [['CORE1', ['track 1 interface GigabitEthernet1/0/1 line-protocol', 'interface Vlan10', ' standby 10 priority 110', ' standby 10 preempt', ' standby 10 track 1 decrement 20']]] });

  // ================================================================ ha-converge
  // 検知の違いで切替時間がどれだけ変わるか
  const convCmp = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 140, heads: ['① BFD なし: 検知は OSPF の Dead 40 秒', '② BFD あり: 検知は 300 ms × 3 = 0.9 秒'], tones: ['r', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 50;
    s += bar(40, y, 640, 30, [[40 / 41, 'r', '検知 40 秒（Dead を待つ）'], [1 / 41, 'b', '']]);
    s += t(680, y + 50, '計算・FIB 書き換え 約 1 秒 → 合計 約 41 秒', { size: 11.5, anchor: 'end' });
    y = P.ys[1] + 50;
    s += bar(40, y, 640, 30, [[0.9 / 1.9, 'a', '検知 0.9 秒'], [0.05 / 1.9, 'k', ''], [0.95 / 1.9, 'b', '計算・FIB 書き換え 約 1 秒']]);
    s += t(40 + 640 * 0.9 / 1.9, y + 50, 'SPF 開始まで 50 ms', { size: 11, fill: C.sub, anchor: 'middle' }) + t(680, y + 50, '合計 約 2 秒', { size: 11.5, anchor: 'end', bold: true, fill: C.green });
    s += t(40, P.ys[1] + P.h + 30, '横の長さはそれぞれの合計に合わせている（① と ② で 1 秒の長さが違う）', { size: 11.5, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 40, s, '同じ障害での切替時間の内訳（BFD なし・あり）');
  })();

  // STP と RSTP: ルートポートが切れたときのポートの状態
  const stpCmp = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 220, heads: ['① STP（802.1D）: SW3 の Gi0/2 はブロッキングから 2 段階を経てフォワーディング', '② RSTP（802.1w）: 代替ポート（Alternate）がすぐフォワーディング'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(110, y + 64, 'switch', 'SW1') + t(150, y + 60, 'ルートブリッジ', { size: 11, fill: C.sub }) + dev(70, y + 170, 'switch', 'SW3') + dev(200, y + 170, 'switch', 'SW2');
      s += wire(96, y + 78, 76, y + 156, { c: 'r', dash: true }) + ng(72, y + 118) + wire(124, y + 78, 190, y + 156) + wire(102, y + 170, 168, y + 170);
      s += t(104, y + 192, 'Gi0/2', { size: 10.5, fill: C.sub });
      const x0 = 260, sc = i ? 0 : 7;
      if (!i) {
        s += box(x0, y + 60, 80, 30, 'ブロッキング', { c: 'k', size: 11 }) + box(x0 + 80, y + 60, 20 * sc, 30, 'Max Age 20 秒', { c: 'w', size: 11 }) + box(x0 + 80 + 20 * sc, y + 60, 15 * sc, 30, 'リスニング 15 秒', { c: 'a', size: 11 }) + box(x0 + 80 + 35 * sc, y + 60, 15 * sc, 30, 'ラーニング 15 秒', { c: 'a', size: 11 });
        s += t(x0, y + 118, ['Gi0/2 はリスニング・ラーニング（各 15 秒）を経て', 'フォワーディングになる（30 秒）。BPDU が届かなく', 'なるだけの間接の障害では、先に Max Age 20 秒を待つ（50 秒）。', 'この間 SW3 の配下は通信できない'], { size: 11.5, lh: 19, fill: C.red });
      } else {
        s += box(x0, y + 60, 120, 30, 'Alternate', { c: 'k', size: 11 }) + arrow(x0 + 124, y + 75, x0 + 164, y + 75, { c: 'k' }) + box(x0 + 170, y + 60, 150, 30, 'フォワーディング', { c: 'g', size: 11, bold: true });
        s += t(x0, y + 118, ['ルートポートのリンクダウンを検知すると、', 'Alternate の Gi0/2 をすぐルートポートにして', 'フォワーディングにする（1 秒未満）'], { size: 11.5, lh: 19, fill: C.green });
      }
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'ルートポートが切れたときの STP と RSTP の切替');
  })();

  // 0.1 秒間隔の ping で切替時間を測る
  const pingMs = (() => {
    let s = term(20, 10, 450, ['$ ping -i 0.1 -O 10.1.20.21', '64 bytes from 10.1.20.21: icmp_seq=120 time=0.8 ms', '!no answer yet for icmp_seq=121', '!no answer yet for icmp_seq=122', '!  ...（icmp_seq=129 まで同じ）', '64 bytes from 10.1.20.21: icmp_seq=130 time=0.9 ms', '^C', '--- 10.1.20.21 ping statistics ---', '600 packets transmitted, 591 received, 1.5% packet loss'], { size: 11 });
    s += t(490, 40, ['応答がない icmp_seq: 121〜129', '欠落 9 個 × 0.1 秒 = 約 0.9 秒', '', '測れる細かさは送る間隔まで。', '1 秒間隔の ping では、0.9 秒の', '切替は欠落 0〜1 個になり、', '見積もりと比べられない'], { size: 12, lh: 20 });
    return svg(720, 10 + termH(9) + 10, s, '0.1 秒間隔の ping の欠落数から切替時間を求める');
  })();

  // 使用例: WAN 2 回線の OSPF に BFD と SPF の待ち時間
  const useConv = (() => {
    let s = '';
    s += dev(110, 110, 'l3', 'CORE1') + dev(300, 50, 'router', 'WAN1') + dev(300, 180, 'router', 'WAN2') + dev(480, 50, 'switch', 'キャリア L2') + dev(640, 110, 'router', 'BR1');
    s += wire(140, 100, 270, 56) + wire(140, 120, 270, 174) + wire(332, 50, 448, 50) + wire(512, 56, 610, 100, { c: 'r', dash: true }) + wire(332, 180, 610, 120);
    s += ng(560, 66);
    s += side(140, 120, 270, 174, { off: 14, c: 'g', trim: [10, 10] }) + side(332, 180, 610, 120, { off: 14, c: 'g', trim: [10, 30] });
    s += t(470, 198, '切替後: WAN2 経由', { size: 11.5, fill: C.green });
    s += t(300, 98, '主の経路', { size: 11, fill: C.sub, anchor: 'middle' }) + t(300, 228, '予備の経路', { size: 11, fill: C.sub, anchor: 'middle' });
    s += term(20, 250, 680, ['WAN1# show logging | include ADJCHG', '!*Dec 20 10:15:02.412: %OSPF-5-ADJCHG: Process 1, Nbr 10.255.0.9 on Gi0/1', '!                 from FULL to DOWN, Neighbor Down: BFD node down', 'CORE1# show ip route 10.2.1.0', '  Known via "ospf 1", distance 110, metric 101', '!  * 10.0.0.6, from 10.255.0.9, via GigabitEthernet0/2（WAN2 側）'], { size: 11 });
    return svg(720, 250 + termH(6) + 8, s, 'WAN1 の先の障害で WAN2 経由に切り替わる');
  })();

  { const S = L('ha-converge');
    S.lead = '収束（切替）時間は、障害が起きてから全ルータの転送先が新しい経路にそろうまでの時間です。検知・通知・計算・FIB の書き換えの合計で、多くは検知のタイマで決まります。'
      + '<ul class="lead-pts"><li>リンクダウンする障害はすぐ検知できます。IF が up のままの障害は、Hello・Dead などのタイマが切れるまで検知できません。</li><li>BFD で検知を 1 秒未満にし、SPF・LSA の待ち時間（throttle）を短くすると、合計が数秒以内になります。</li><li>STP（802.1D）は 30〜50 秒、RSTP は 1 秒未満です。</li><li>見積もった時間は、0.1 秒間隔の ping などで実測して確かめます。</li></ul>'; }
  tag('ha-converge', '切替時間の内訳', 'ha-converge:1');
  append('ha-converge', '代表的なタイマ', [{ fig: convCmp, memo: 'ha-converge:2', body: {
    need: 'タイマの表だけでは、どの段階を短くすれば切替時間が縮むのかが分かりません。',
    what: '同じ障害（WAN1 の先の障害で、自分の IF は up のまま）で、検知を OSPF の Dead に任せる場合と BFD で行う場合の内訳を並べます。',
    result: '計算と FIB の書き換えはどちらも約 1 秒で、差は検知の 40 秒と 0.9 秒です。切替時間を縮めるには、まず検知を速くします。',
    check: 'ログの時刻で段階を分けます。障害の時刻、<code>%OSPF-5-ADJCHG</code>（隣接 Down）の時刻、<code>show ip route</code> で新しい経路に変わった時刻を比べます。',
  } }, { fig: stpCmp, memo: 'ha-converge:3', body: {
    need: 'L2 の区間で STP（802.1D）を使っていると、L3 の切替を速くしても、L2 の切替に 30〜50 秒かかります。',
    what: 'STP はルートポートを失うと、ポートをリスニング・ラーニング（各 15 秒）を経てフォワーディングにします。RSTP は事前に Alternate（代替ポート）を決めておき、ルートポートのリンクダウンを検知するとすぐ Alternate をフォワーディングにします。',
    result: 'RSTP では切替が 1 秒未満になります。間接的な障害（BPDU が来なくなるだけ）でも、Hello 2 秒 × 3 回の約 6 秒で検知します。',
    check: '<code>show spanning-tree vlan 10</code> の Role 列（Root / Altn）と Sts 列（FWD / BLK）、<code>show spanning-tree summary</code> の Mode（rapid-pvst）を見ます。',
  } }]);
  append('ha-converge', '実測する', [{ fig: pingMs, memo: 'ha-converge:4', body: {
    need: '1 秒間隔の ping では、1 秒未満の切替は 0 か 1 個の欠落にしかならず、見積もりどおりかを判定できません。',
    what: '0.1 秒間隔で ping を送り続け（Linux の <code>ping -i 0.1 -O</code>）、切替の間に応答がなかった個数を数えます。',
    result: '欠落の個数 × 間隔が切替時間です。9 個欠落なら約 0.9 秒で、見積もり（検知 0.9 秒 + 計算・反映）と比べて合否を判定します。',
    check: 'ping の末尾の statistics（transmitted と received の差）と、no answer yet の行の icmp_seq で欠落の範囲を見ます。往路と復路で経路が違う場合は、両方向から測ります。',
  } }]);
  after('ha-converge', '実測する', { h: '使用例: WAN 2 回線の切替を速くする', fig: useConv, memo: 'ha-converge:5', body: {
    need: '本社のコアと WAN ルータ 2 台が OSPF で、拠点への経路は WAN1 経由が主、WAN2 経由が予備です。WAN1 の回線はキャリアの L2 装置を通るので、先の障害では IF が up のままです。',
    what: '全ルータの WAN 側 IF に BFD（300 ms × 3）を設定して OSPF に登録し、SPF と LSA の最初の待ち時間を 50 ms にします。',
    result: 'BFD が約 0.9 秒で障害を検知して OSPF の隣接を落とし、50 ms 後に SPF を計算して、約 1〜2 秒で WAN2 経由に切り替わります。BFD なしでは Dead の 40 秒を待ちます。',
    check: 'WAN1 のログで <code>Neighbor Down: BFD node down</code> の時刻を、CORE1 の <code>show ip route 10.2.1.0</code> で via が WAN2 側になったことを見ます。0.1 秒間隔の ping で実測します。',
  }, cfg: [['全ルータ', ['interface GigabitEthernet0/1', ' bfd interval 300 min_rx 300 multiplier 3', ' ip ospf bfd', 'router ospf 1', ' timers throttle spf 50 200 5000', ' timers throttle lsa 50 200 5000']]] });
})();
