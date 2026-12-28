// ルーティングの図: docs/research/rt/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, table, term, panels, flowV, ok, ng, num, seq, zone, note, pkt, C } = NW.K;
  const L = id => NW.learn[id];
  const tag = NW.memoTag, append = NW.addPartsAfter, after = NW.addSecAfter;
  const rtr = (x, y, name, sub) => dev(x, y, 'router', name, { sub });

  // ================================================================ rt-principle
  // 3 段階: プロトコルの中 → AD → 最長一致
  const stages = (() => {
    const P = panels(3, { dir: 'v', h: 150, heads: ['① 各プロトコルの中で選ぶ（メトリック）', '② RIB に入れる経路を選ぶ（AD）', '③ 転送するときに選ぶ（最長一致）'] });
    let s = P.s;
    let y = P.ys[0] + 44;
    s += box(40, y, 270, 30, 'OSPF: 10.1.1.0/24 via R2 コスト 20', { c: 'b', size: 11.5, bold: true }) + box(40, y + 40, 270, 30, 'OSPF: 10.1.1.0/24 via R3 コスト 30', { c: 'w', size: 11.5 });
    s += box(420, y, 270, 30, 'スタティック: 10.1.1.0/24 via R4', { c: 'w', size: 11.5 }) + box(420, y + 40, 270, 30, 'BGP: 10.0.0.0/8 via R5', { c: 'w', size: 11.5 });
    s += t(175, y + 92, 'OSPF の中では、コストの小さい R2 経由を選ぶ', { size: 11.5, anchor: 'middle' }) + t(555, y + 92, 'スタティック・BGP も、それぞれ 1 つ', { size: 11.5, anchor: 'middle' });
    y = P.ys[1] + 44;
    s += box(40, y, 270, 30, 'OSPF: 10.1.1.0/24 [110/20]', { c: 'w', size: 11.5 }) + box(40, y + 40, 270, 30, 'スタティック: 10.1.1.0/24 [1/0]', { c: 'b', size: 11.5, bold: true });
    s += arrow(320, y + 35, 410, y + 35, { c: 'k' }) + term(420, y, 270, ['RIB（show ip route）', 'S  10.1.1.0/24 [1/0] via R4', 'B  10.0.0.0/8 [20/0] via R5'], { size: 11 });
    s += t(175, y + 92, '同じ 10.1.1.0/24 なので、AD の小さいスタティックが入る', { size: 11.5, anchor: 'middle' });
    y = P.ys[2] + 44;
    s += box(40, y + 18, 200, 34, '宛先 10.1.1.5', { c: 'b', size: 12, bold: true }) + arrow(240, y + 35, 300, y + 35, { c: 'k' });
    s += box(310, y, 380, 30, '10.1.1.0/24 に一致（24 bit）→ これを使う', { c: 'b', size: 11.5, bold: true }) + box(310, y + 40, 380, 30, '10.0.0.0/8 にも一致（8 bit）→ 使わない', { c: 'w', size: 11.5 });
    s += t(360, y + 92, 'この段階では AD もメトリックも見ない。一致する中で最も長いプレフィックスを使う', { size: 11.5, anchor: 'middle' });
    return svg(720, P.ys[2] + P.h + 8, s, '1 つの宛先で追う 3 つの段階');
  })();

  // AD: 同じプレフィックスを 2 つの情報源から知ったとき
  const adPick = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 10.2.0.0/16 を OSPF（AD 110）とスタティック（AD 1）の両方で知っている', '② スタティックを消すと、OSPF の経路が RIB に入る'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 46;
      s += box(40, y, 250, 30, 'OSPF 10.2.0.0/16 [110/20]', { c: i ? 'b' : 'w', size: 11.5, bold: !!i }) + box(40, y + 42, 250, 30, i ? '（スタティックは削除済み）' : 'スタティック 10.2.0.0/16 [1/0]', { c: i ? 'w' : 'b', size: 11.5, bold: !i });
      s += arrow(300, y + 36, 380, y + 36, { c: 'k' }) + term(390, y + 4, 300, ['R1# show ip route 10.2.0.0', i ? 'O  10.2.0.0/16 [110/20] via 10.0.12.2' : 'S  10.2.0.0/16 [1/0] via 10.0.13.3'], { size: 11 });
      s += t(40, P.ys[i] + P.h - 12, i ? 'OSPF の経路は LSDB に残っていたので、すぐ RIB に入る' : 'OSPF の経路は show ip route に出ない（show ip ospf database には残る）', { size: 11.5, fill: C.sub });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '同じプレフィックスを 2 つの方法で知ったとき');
  })();

  // 再帰検索: BGP のネクストホップ → IGP の経路 → 出力 IF
  const recur = (() => {
    let s = '';
    s += rtr(90, 70, 'R1', '') + rtr(330, 70, 'R2', '') + rtr(570, 70, 'R3', 'Lo0: 10.255.255.3') + dev(680, 70, 'cloud', '');
    s += wire(120, 70, 300, 70, { w: 2 }) + wire(360, 70, 540, 70, { w: 2 }) + wire(600, 70, 636, 70, { w: 2 });
    s += t(210, 60, 'Gi0/1', { size: 11, anchor: 'middle', fill: C.sub }) + t(680, 112, 'ISP', { size: 11, anchor: 'middle', fill: C.sub });
    s += flowV([['宛先 198.51.100.7', 'b'], ['BGP の経路', 'k'], ['ネクストホップを引き直す', 'k'], ['出力 IF が決まる', 'b']], [
      [0, 0, 'R1 が転送するパケット'],
      [1, 1, 'B 198.51.100.0/24 via 10.255.255.3（iBGP。R3 のループバック）。出力 IF は書かれていない'],
      [2, 2, '10.255.255.3 を RIB で引く → O 10.255.255.3/32 via 10.0.12.2, Gi0/1（OSPF）'],
      [3, 3, 'Gi0/1 から 10.0.12.2（R2）の MAC 宛に送る（CEF はこの結果を FIB に入れておく）'],
    ], { y: 150, bw: 180, gap: 64, nw: 460 });
    return svg(720, 150 + 4 * 64 + 10, s, 'ネクストホップの再帰検索');
  })();

  // 往路と復路が別の経路
  const asym = (() => {
    let s = '';
    s += dev(70, 150, 'pc', 'PC-A', { sub: '10.1.1.10' }) + rtr(210, 150, 'R1', '') + rtr(400, 60, 'R2', '') + dev(400, 240, 'fw', 'FW') + rtr(590, 150, 'R4', '') + dev(680, 150, 'server', 'SV', { sub: '10.2.2.20' });
    s += wire(94, 150, 180, 150) + wire(236, 138, 374, 72) + wire(236, 162, 372, 228) + wire(426, 72, 564, 138) + wire(428, 228, 564, 162) + wire(620, 150, 662, 150);
    s += side(236, 138, 374, 72, { off: -14, c: 'b' }) + side(426, 72, 564, 138, { off: -14, c: 'b' }) + t(400, 22, '往路: R1 の経路表で R2 経由', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(564, 162, 428, 228, { off: -14, c: 'r', ng: true, trim: [10, 30] }) + t(560, 236, '復路: R4 の経路表で FW 経由', { size: 11.5, fill: C.red });
    s += t(400, 300, 'FW は往路のセッションを見ていないので、戻りのパケットを破棄する', { size: 11.5, anchor: 'middle', fill: C.red });
    return svg(720, 316, s, '往路と復路が別の経路を通るとき');
  })();

  // 使用例: 拠点ルータの経路表と、宛先ごとの出口
  const usePrin = (() => {
    let s = '';
    s += term(20, 10, 680, ['R1# show ip route', 'S*    0.0.0.0/0 [1/0] via 203.0.113.1', 'O     10.0.0.0/16 [110/20] via 10.255.1.1, GigabitEthernet0/1', 'O     10.0.5.0/24 [110/30] via 10.255.1.1, GigabitEthernet0/1'], { size: 11.5 });
    s += rtr(330, 210, 'R1', '拠点ルータ') + dev(610, 150, 'cloud', '') + t(610, 196, '閉域網（本社）', { size: 11.5, anchor: 'middle' }) + dev(610, 290, 'cloud', '') + t(610, 336, 'インターネット', { size: 11.5, anchor: 'middle' });
    s += wire(360, 200, 566, 156, { w: 2 }) + wire(360, 222, 566, 286, { w: 2 }) + t(470, 164, 'Gi0/1', { size: 11, fill: C.sub }) + t(470, 280, 'Gi0/0', { size: 11, fill: C.sub });
    [[130, '10.0.5.10', ['10.0.5.0/24（最長一致）', '→ Gi0/1 閉域網']], [200, '10.0.8.10', ['10.0.0.0/16', '→ Gi0/1 閉域網']], [270, '8.8.8.8', ['0.0.0.0/0', '→ Gi0/0 インターネット']]].forEach(([y, d, r]) => { s += box(20, y - 16, 120, 30, d, { c: 'b', size: 11.5, bold: true }) + t(150, y - 3, r, { size: 11 }); });
    return svg(720, 350, s, '拠点ルータの経路表と宛先ごとの出口');
  })();

  { const S = L('rt-principle');
    S.lead = 'ルーティングは、ルータが受け取ったパケットの宛先 IP アドレスを経路表と照合し、次に渡す相手（ネクストホップ）と出力 IF を決める処理です。'
      + '<ul class="lead-pts"><li>宛先に一致する経路のうち、最も細かい（プレフィックス長が長い）経路を使います（最長一致）。宛先しか見ないので、送信元で出口を変えるには PBR が必要です。</li><li>同じプレフィックスを複数の方法で知ったときは、AD の小さいものだけを経路表に入れます。AD はそのルータの中だけの値です。</li><li>同じ情報源・同じメトリックの経路が複数あれば、ECMP で同時に使います（1 つのフローは 1 本）。</li><li>往路と復路は、それぞれのルータの経路表で別々に決まります。</li></ul>'; }
  NW.addLearnIntro({ 'rt-principle': [{ h: 'ルーティングとは', fig: stages, memo: 'rt-principle:1', body: {
    need: '同じ宛先への経路を、OSPF・スタティック・BGP など複数の方法で知っていることがあります。どの経路で転送されるかが分からないと、「スタティックを入れたのに効かない」「OSPF の経路が表に出ない」の原因が分かりません。',
    what: '経路の選択は 3 段階で、それぞれ別の場面で行われます。① 各プロトコルの中でメトリックで選ぶ、② RIB に入れるときに AD で選ぶ、③ 転送するときに最長一致で選ぶ。',
    result: '③ では AD もメトリックも見ないので、AD の大きい経路でもプレフィックスが長ければ使われます（10.1.1.0/24 の OSPF は、10.0.0.0/8 のスタティックより優先）。',
    check: '<code>show ip route 10.1.1.5</code> で、その宛先に使う経路（Routing entry for、Known via、distance、metric）を見ます。<code>show ip cef 10.1.1.5</code> で実際の転送先を見ます。',
  } }] });
  tag('rt-principle', '最長一致', 'rt-principle:2');
  append('rt-principle', 'AD（アドミニストレーティブディスタンス）', [{ fig: adPick, memo: 'rt-principle:3', body: {
    need: '移行作業などで、同じプレフィックスを OSPF とスタティックの両方で知る状態が起きます。',
    what: 'RIB に入れるときに、同じプレフィックス・同じ長さの経路が複数あれば、AD の小さいもの 1 つだけを入れます。',
    result: 'スタティック（AD 1）が入っている間、OSPF の経路は show ip route に出ません。スタティックを消すと、LSDB に残っていた OSPF の経路がすぐに RIB に入ります。',
    check: '<code>show ip route 10.2.0.0</code> の Known via で、どの情報源の経路が入っているかを見ます。OSPF 側にあるかは <code>show ip ospf database</code> で見ます。',
  } }]);
  after('rt-principle', '経路表の読み方', { h: 'ネクストホップの再帰検索', fig: recur, memo: 'rt-principle:4', body: {
    need: 'BGP の経路や、ネクストホップだけを指定したスタティックには、出力 IF が書かれていません。そのままでは、どの IF から出すかが決まりません。',
    what: 'ルータは、ネクストホップのアドレスをもう一度 RIB で引き、そのアドレスへの経路の出力 IF を使います（再帰検索）。CEF はこの結果を事前に FIB に入れておきます。',
    result: 'ネクストホップへの経路（IGP の経路）がなくなると、BGP の経路も使えなくなります。iBGP でネクストホップが外部のアドレスのままだと、内部のルータには経路がなく使えません（next-hop-self）。',
    check: '<code>show ip route 198.51.100.7</code> で via のアドレスを、<code>show ip route 10.255.255.3</code> でネクストホップへの経路を、<code>show ip cef 198.51.100.7</code> で最終的な出力 IF を見ます。',
  } });
  after('rt-principle', 'ネクストホップの再帰検索', { h: '往路と復路', fig: asym, memo: 'rt-principle:5', body: {
    need: '行きの経路だけを確かめて、通信できると判断してしまうことがあります。',
    what: '往路は送信側から順に各ルータの経路表で、復路は受信側から順に各ルータの経路表で、別々に決まります。',
    result: '往路と復路が別の経路を通ると（非対称）、途中のステートフルな FW はセッションの片側しか見ないので、戻りのパケットを破棄します。復路の経路がないと、往路が届いても通信は成立しません。',
    check: '両方向から <code>traceroute</code> を実行し、通過するルータを比べます。FW のログで、セッションのない戻りのパケットを破棄した記録を見ます。',
  } });
  after('rt-principle', '往路と復路', { h: '使用例: 拠点ルータの経路表', fig: usePrin, memo: 'rt-principle:6', body: {
    need: '拠点ルータは、本社への閉域網（OSPF）と、インターネット回線（デフォルトルート）の 2 つの出口を持ちます。',
    what: '閉域網の経路は OSPF で受け取り、インターネットへはスタティックのデフォルトルート（0.0.0.0/0）を入れます。',
    result: '10.0.5.10 宛は /24、10.0.8.10 宛は /16 に一致して閉域網へ、8.8.8.8 宛はどちらにも一致しないのでデフォルトルートでインターネットへ出ます。',
    check: '<code>show ip route 10.0.8.10</code> のように、宛先ごとに一致する経路を確かめます。',
  } });

  // ================================================================ rt-static
  // 対向の先で障害が起きても、スタティックは消えない
  const remote = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 176, heads: ['① 平常時: R1 の Gi0/1 はキャリアの L2 装置につながり、その先に本社の R2', '② R2 が止まった: R1 の Gi0/1 は up のまま。スタティックは消えず、通信は止まる'], tones: ['k', 'r'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 84;
      s += rtr(90, y, 'R1', 'Gi0/1 up') + dev(330, y, 'switch', 'キャリアの L2 装置') + rtr(560, y, 'R2', '10.255.1.1');
      s += wire(120, y, 298, y, { w: 2 }) + wire(362, y, 530, y, { w: 2, c: i ? 'r' : 'k', dash: !!i });
      s += side(120, y, 298, y, { off: -16, c: 'b', trim: [6, 6] }) + side(362, y, 530, y, i ? { off: -16, c: 'r', trim: [6, 70], ng: true } : { off: -16, c: 'b', trim: [6, 6] });
      s += t(40, P.ys[i] + P.h - 14, i ? 'R1 の経路表: S 10.0.0.0/16 via 10.255.1.1 は残る（IF が up で、ネクストホップも直結のサブネット）' : 'R1 の経路表: S 10.0.0.0/16 via 10.255.1.1', { size: 11.5, fill: i ? C.red : C.ink });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '対向の先の障害とスタティック');
  })();

  // IP SLA + track で主経路を消す流れ
  const sla = flowV([['IP SLA', 'k'], ['track 1', 'k'], ['主経路', 'r'], ['予備経路', 'g'], ['復旧', 'k']], [
    [0, 0, 'R1 が主回線経由で本社の 10.0.0.1 に 5 秒ごとに ping。応答がないと Timeout'],
    [1, 1, 'track 1 ip sla 1 reachability が Down に変わる（ログ %TRACK-6-STATE: 1 ip sla 1 reachability Up -> Down）'],
    [2, 2, 'ip route 10.0.0.0 255.255.0.0 10.255.1.1 track 1 が RIB から消える'],
    [3, 3, 'AD 250 の予備のスタティック（172.16.0.1 経由）が RIB に入る'],
    [4, 4, 'ping が応答すると track 1 が Up に戻り、主経路が RIB に戻る'],
  ], { bw: 130, gap: 62, nw: 520 });
  const slaFig = svg(720, 5 * 62 + 4, sla, 'IP SLA と track で切り替わる流れ');

  // 出力 IF だけを指定したスタティック
  const ifOnly = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 196, heads: ['① ip route 10.2.0.0 255.255.0.0 GigabitEthernet0/1（IF だけ）', '② ip route 10.2.0.0 255.255.0.0 GigabitEthernet0/1 10.255.1.1（IF とネクストホップ）'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 74;
      s += rtr(90, y, 'R1', '') + rtr(400, y, 'R2', '10.255.1.1');
      s += wire(120, y, 370, y, { w: 2 }) + side(120, y, 370, y, { off: -16, c: 'b', trim: [6, 6] });
      s += t(245, y - 26, i ? 'ARP: 10.255.1.1 の MAC は？（1 回だけ）' : 'ARP: 10.2.0.5 の MAC は？ 10.2.0.6 は？ …', { size: 11, anchor: 'middle', fill: C.blue });
      if (!i) s += t(245, y + 40, 'R2 は proxy ARP で自分の MAC を返す', { size: 11, anchor: 'middle', fill: C.sub });
      s += term(470, y - 40, 220, i ? ['R1# show arp', '10.255.1.1  R2 の MAC'] : ['R1# show arp', '10.2.0.5   R2 の MAC', '10.2.0.6   R2 の MAC', '10.2.0.7   R2 の MAC …'], { size: 10.5 });
      s += t(40, P.ys[i] + P.h - 14, i ? 'ARP はネクストホップの 1 件だけ' : '宛先ごとに ARP の項目が増える。R2 が proxy ARP を返さないと届かない', { size: 11.5, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '出力 IF だけを指定したとき');
  })();

  // 使用例: 主回線と予備回線
  const useStatic = (() => {
    let s = '';
    s += rtr(100, 160, 'R1（拠点）', '') + dev(360, 70, 'cloud', '') + t(360, 116, '閉域網（主）', { size: 11.5, anchor: 'middle' }) + dev(360, 250, 'cloud', '') + t(360, 296, 'インターネット VPN（予備）', { size: 11.5, anchor: 'middle' }) + dev(620, 160, 'l3', '本社コア', { sub: '10.0.0.1' });
    s += wire(128, 150, 316, 76, { w: 2, c: 'g' }) + wire(398, 76, 590, 150, { w: 2, c: 'g' }) + wire(128, 172, 316, 256, { w: 2, dash: true }) + wire(398, 256, 590, 172, { w: 2, dash: true });
    s += t(30, 50, ['主: AD 1、track 1', '（ネクストホップ 10.255.1.1）'], { size: 11, fill: C.green }) + t(30, 290, ['予備: AD 250', '（トンネルの対向 172.16.0.1）'], { size: 11 });
    s += t(470, 40, 'IP SLA: 10.0.0.1 へ 5 秒ごとに ping', { size: 11, fill: C.blue });
    return svg(720, 316, s, '主回線と予備回線のスタティック');
  })();

  { const S = L('rt-static');
    S.lead = 'スタティックルートは、管理者が手で入れる経路です。宛先とネクストホップ（または出力 IF）を指定します。フローティングスタティックは、AD を大きくした予備の経路で、主経路が経路表から消えたときだけ使われます。'
      + '<ul class="lead-pts"><li>ルーティングプロトコルなしで経路を決められます。経路の追加・変更は手作業です。</li><li>経路表から消えるのは、出力 IF がダウンしたときか、ネクストホップに届く経路がなくなったときだけです。対向の先の障害では消えません。</li><li>IP SLA と track、または BFD と組み合わせると、対向の先の障害でも主経路を消して予備に切り替えられます。</li><li>往路と復路の両方に経路が必要です。</li></ul>'; }
  tag('rt-static', '戻りの経路', 'rt-static:1');
  tag('rt-static', 'フローティングスタティック', 'rt-static:2');
  append('rt-static', '切り替わる流れ', [{ fig: remote, memo: 'rt-static:3', body: {
    need: '主回線と R1 の間にキャリアの L2 装置がある回線では、本社側のルータや回線の先が止まっても、R1 の IF はリンクアップのままです。',
    what: 'スタティックは、出力 IF がダウンするか、ネクストホップに届く経路がなくなったときだけ経路表から消えます。ネクストホップ 10.255.1.1 は直結のサブネットの中なので、IF が up の間は有効と判定されます。',
    result: '主経路が残ったままなので、フローティングの予備経路は経路表に入らず、通信は止まったままになります。',
    check: '<code>show ip route static</code> で主経路が残っているか、<code>show ip arp 10.255.1.1</code> でネクストホップの ARP が Incomplete になっていないかを見ます。',
  } }, { fig: slaFig, memo: 'rt-static:4', body: {
    need: '対向の先の障害でも予備に切り替えるには、主回線を通って本社まで届くかを、ルータ自身が定期的に確かめる必要があります。',
    what: 'IP SLA で本社の機器に定期的に ping を送り、track で結果を追います。主経路に track を付けておくと、track が Down の間はその経路を RIB から消します。',
    result: 'ping の応答がなくなると、主経路が消えて AD 250 の予備経路が RIB に入ります。応答が戻ると主経路も戻ります。',
    check: '<code>show ip sla statistics 1</code>（Latest operation return code: OK / Timeout）、<code>show track 1</code>（Reachability is Up / Down、変化の回数）、<code>show ip route static</code> を見ます。',
  } }]);
  after('rt-static', '切り替わる流れ', { h: '出力 IF だけを指定したとき', fig: ifOnly, memo: 'rt-static:5', body: {
    need: 'スタティックは、ネクストホップの代わりに出力 IF だけを指定しても設定できます。Ethernet で使うと、思わぬ動作になります。',
    what: '出力 IF だけの経路では、範囲内の宛先がすべてその IF に直結していると扱われ、ルータは宛先ごとに ARP を出します。',
    result: '対向ルータが proxy ARP で自分の MAC を返せば届きますが、ARP の項目が宛先の数だけ増えます。proxy ARP を返さない対向では届きません。Ethernet では IF とネクストホップの両方を書きます（Cisco 118263）。',
    check: '<code>show ip route static</code> で経路に via（ネクストホップ）があるか、<code>show arp</code> で宛先ごとの項目が増えていないかを見ます。',
  } });
  after('rt-static', '出力 IF だけを指定したとき', { h: '使用例: 主回線と予備回線', fig: useStatic, memo: 'rt-static:6', body: {
    need: '拠点ルータに主回線（閉域網）と予備回線（インターネット VPN）があり、主回線の先の障害でも予備に切り替えたい構成です。',
    what: '主経路に track 1 を付け、IP SLA で本社コア 10.0.0.1 への ping を主回線から送ります。予備経路は AD 250 のフローティングスタティックにします。',
    result: '平常時は主経路（AD 1）だけが RIB に入ります。ping が失敗すると track 1 が Down になり、主経路が消えて予備経路が入ります。本社側にも同じ構成で戻りの経路を入れます。',
    check: '<code>show track 1</code> と <code>show ip route 10.0.0.0</code> で、今使っている経路を見ます。',
  }, cfg: [['設定例: R1（拠点）', ['ip sla 1', ' icmp-echo 10.0.0.1 source-interface GigabitEthernet0/1', ' frequency 5', 'ip sla schedule 1 life forever start-time now', 'track 1 ip sla 1 reachability', 'ip route 10.0.0.0 255.255.0.0 10.255.1.1 track 1', 'ip route 10.0.0.0 255.255.0.0 172.16.0.1 250']]] });

  // ================================================================ rt-ospf-adj
  // Hello の中身が変わりながら Full まで進む
  const adjSeq = svg(720, 34 + 13 * 34 + 14, seq([['R1（1.1.1.1）', 110], ['R2（2.2.2.2）', 470]], [
    ['R2（2.2.2.2）', 'R1（1.1.1.1）', 'Hello（近隣リスト: なし）', 'b'],
    ['R1（1.1.1.1）', 'R1（1.1.1.1）', 'R1 から見た R2: Init（自分の ID がまだ載っていない）', 'k'],
    ['R1（1.1.1.1）', 'R2（2.2.2.2）', 'Hello（近隣リスト: 2.2.2.2）', 'b'],
    ['R2（2.2.2.2）', 'R2（2.2.2.2）', 'R2: 2-Way', 'k'],
    ['R2（2.2.2.2）', 'R1（1.1.1.1）', 'Hello（近隣リスト: 1.1.1.1）', 'b'],
    ['R1（1.1.1.1）', 'R1（1.1.1.1）', 'R1: 2-Way（ブロードキャスト網ならここで DR/BDR を選ぶ）', 'k'],
    ['R2（2.2.2.2）', 'R1（1.1.1.1）', 'DBD（ExStart: ID の大きい R2 が primary）', 'b'],
    ['R1（1.1.1.1）', 'R2（2.2.2.2）', 'DBD（Exchange: 持っている LSA のヘッダ）', 'b'],
    ['R2（2.2.2.2）', 'R1（1.1.1.1）', 'DBD（Exchange: 持っている LSA のヘッダ）', 'b'],
    ['R1（1.1.1.1）', 'R2（2.2.2.2）', 'LSR（Loading: 足りない LSA を要求）', 'b'],
    ['R2（2.2.2.2）', 'R1（1.1.1.1）', 'LSU（LSA の本体）', 'b'],
    ['R1（1.1.1.1）', 'R2（2.2.2.2）', 'LSAck', 'b'],
    ['R1（1.1.1.1）', 'R1（1.1.1.1）', 'Full（LSDB が一致）', 'g', { bold: true }],
  ], { y: 6, gap: 34 }), 'Hello と DBD のやり取り');

  // DR / BDR の選出と、LSA の流れ
  const drFig = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 250, heads: ['① priority が大きい順に DR・BDR。DROTHER どうしは 2-Way のまま', '② WAN2 のリンクが変化: DR・BDR（224.0.0.6）に送り、DR が全ルータ（224.0.0.5）に送る'] });
    let s = P.s;
    const y0 = P.ys[0] + 20, sw = [360, y0 + 105];
    s += dev(sw[0], sw[1], 'switch', 'VLAN 100');
    [[120, 60, 'CORE1', 'priority 200 → DR'], [600, 60, 'CORE2', 'priority 100 → BDR'], [120, 190, 'WAN1', 'priority 1 → DROTHER'], [600, 190, 'WAN2', 'priority 1 → DROTHER']].forEach(([x, y, n, sub]) => { s += rtr(x, y0 + y - 20, n, sub) + wire(x + (x < 360 ? 30 : -30), y0 + y - 20, sw[0] + (x < 360 ? -32 : 32), sw[1]); });
    s += t(360, y0 + 160, 'WAN1 と WAN2 は 2-Way', { size: 11, anchor: 'middle', fill: C.sub }) + t(360, y0 + 176, '（Full になるのは DR・BDR とだけ）', { size: 11, anchor: 'middle', fill: C.sub });
    s += seq([['WAN2', 80], ['CORE1（DR）', 270], ['CORE2（BDR）', 460], ['WAN1', 640]], [
      ['WAN2', 'CORE1（DR）', 'LSU → 224.0.0.6', 'b'],
      ['WAN2', 'CORE2（BDR）', 'BDR も同じ LSU を受け取る', 'b'],
      ['CORE1（DR）', 'WAN1', 'LSU → 224.0.0.5（全ルータ）', 'b'],
      ['WAN1', 'CORE1（DR）', 'LSAck', 'b'],
    ], { y: P.ys[1] + 44, gap: 40 });
    return svg(720, P.ys[1] + P.h + 8, s, 'DR と BDR');
  })();

  // MTU が違うとき
  const mtuFig = (() => {
    let s = '';
    s += rtr(110, 70, 'R1', 'MTU 1500') + rtr(610, 70, 'R2', 'MTU 1400') + wire(140, 70, 580, 70, { w: 2 });
    s += side(140, 70, 580, 70, { off: -16, c: 'r', trim: [6, 80], ng: true }) + t(330, 40, 'DBD（MTU 1500）: R2 は自分の MTU より大きいので受け取らない', { size: 11, anchor: 'middle', fill: C.red });
    s += side(580, 70, 140, 70, { off: -16, c: 'b', trim: [6, 6] }) + t(360, 110, 'DBD（MTU 1400）: R1 は受け取る', { size: 11, anchor: 'middle', fill: C.blue });
    s += term(20, 150, 330, ['R1# show ip ospf neighbor', 'Neighbor ID  Pri  State', '2.2.2.2        1  EXCHANGE/DR'], { size: 11 }) + term(370, 150, 330, ['R2# show ip ospf neighbor', 'Neighbor ID  Pri  State', '1.1.1.1        1  EXSTART/BDR'], { size: 11 });
    s += t(20, 250, 'MTU の大きい R1 は EXCHANGE、小さい R2 は EXSTART で止まる（Cisco 13684）。数分ごとに DOWN からやり直す', { size: 11.5, fill: C.red });
    return svg(720, 262, s, 'MTU が違うとき');
  })();

  // Hello の値が違う / 片方向だけ届く
  const helloMis = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 200, heads: ['① Hello の値が違う（例 Dead 40 と Dead 20）: どちらも Hello を破棄。ネイバーの一覧に出ない', '② R1 → R2 の Hello だけ ACL で止まる: R1 には R2 が Init で見え、R2 には何も見えない'], tones: ['r', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 70;
    s += rtr(110, y, 'R1', 'Hello 10 / Dead 40') + rtr(610, y, 'R2', 'Hello 5 / Dead 20') + wire(140, y, 580, y, { w: 2 });
    s += side(140, y, 580, y, { off: -14, c: 'r', trim: [6, 50], ng: true }) + side(580, y, 140, y, { off: -14, c: 'r', trim: [6, 50], ng: true });
    s += term(130, y + 52, 460, ['R1# debug ip ospf hello', 'OSPF-1 HELLO Gi0/1: Mismatched hello parameters from 10.0.12.2', 'OSPF-1 HELLO Gi0/1: Dead R 20 C 40, Hello R 5 C 10'], { size: 10.5 });
    y = P.ys[1] + 70;
    s += rtr(110, y, 'R1', '') + rtr(610, y, 'R2', '') + wire(140, y, 580, y, { w: 2 });
    s += side(140, y, 580, y, { off: -14, c: 'r', trim: [6, 80], ng: true }) + t(330, y - 24, 'R1 の Hello（ACL で破棄）', { size: 11, anchor: 'middle', fill: C.red });
    s += side(580, y, 140, y, { off: -14, c: 'b', trim: [6, 6] }) + t(360, y + 34, 'R2 の Hello は届く', { size: 11, anchor: 'middle', fill: C.blue });
    s += term(130, y + 54, 460, ['R1# show ip ospf neighbor', '2.2.2.2   1   INIT/DROTHER   00:00:35   10.0.12.2   Gi0/1'], { size: 10.5 });
    return svg(720, P.ys[1] + P.h + 8, s, 'Hello が合わないとき');
  })();

  // 使用例: 本社のコアと WAN ルータ
  const useAdj = (() => {
    let s = '';
    s += dev(360, 150, 'switch', 'VLAN 100', { sub: '10.255.100.0/24' });
    [[120, 60, 'CORE1', 'priority 200（DR）'], [600, 60, 'CORE2', 'priority 100（BDR）'], [120, 240, 'WAN1', 'priority 1'], [600, 240, 'WAN2', 'priority 1']].forEach(([x, y, n, sub]) => { s += rtr(x, y, n, sub) + wire(x + (x < 360 ? 30 : -30), y, 360 + (x < 360 ? -32 : 32), 150); });
    s += t(360, 30, '端末の VLAN（passive）は図から省略', { size: 11, anchor: 'middle', fill: C.sub });
    s += term(20, 310, 680, ['WAN1# show ip ospf neighbor', 'Neighbor ID     Pri   State           Dead Time   Address         Interface', '10.255.255.1    200   FULL/DR         00:00:36    10.255.100.1    Vlan100', '10.255.255.2    100   FULL/BDR        00:00:33    10.255.100.2    Vlan100', '10.255.255.4      1   2WAY/DROTHER    00:00:38    10.255.100.4    Vlan100'], { size: 11 });
    return svg(720, 420, s, '本社のコアと WAN ルータ');
  })();

  { const S = L('rt-ospf-adj');
    S.lead = 'OSPF は、同じエリアのルータどうしがリンクの状態（LSA）を交換して同じデータベース（LSDB）を持ち、各ルータが最短経路を計算するルーティングプロトコルです。LSDB を同期する相手との関係を隣接（Full）と呼びます。'
      + '<ul class="lead-pts"><li>リンクの障害を LSA で全ルータに知らせ、各ルータが経路を計算し直します。検知は Hello / Dead（既定 10 / 40 秒）か IF のダウンです。</li><li>エリア・タイマ・マスク・認証・エリアの種類が両端で合わないと、Hello が破棄されて隣接しません。</li><li>Ethernet では DR・BDR を選び、DR 以外どうし（DROTHER）は 2-Way のまま（正常）です。</li><li>MTU が違うと ExStart / Exchange で止まります。</li></ul>'; }
  append('rt-ospf-adj', '状態遷移', [{ fig: adjSeq, memo: 'rt-ospf-adj:1', body: {
    need: '状態の名前だけでは、2 台の間で何が起きて次の状態に進むのかが分かりません。',
    what: 'Hello の近隣リストに自分のルータ ID が載ると 2-Way、DBD で送る側を決めると ExStart、LSA のヘッダを交換すると Exchange、足りない LSA を LSR / LSU で取ると Loading、LSDB が一致すると Full です。',
    result: '止まっている状態から、どのパケットが届いていないかが分かります（Init なら相手に自分の Hello が届いていない、ExStart / Exchange なら DBD が受け取られていない）。',
    check: '<code>show ip ospf neighbor</code> の State 列と、<code>debug ip ospf adj</code> のログ（%OSPF-5-ADJCHG ... from LOADING to FULL）を見ます。',
  } }]);
  NW.addSecAfter('rt-ospf-adj', '状態遷移', { h: 'DR と BDR', fig: drFig, memo: 'rt-ospf-adj:2', body: {
    need: 'Ethernet のように多数のルータが同じセグメントにつながると、全部のルータどうしで LSDB を同期すると LSA の交換が台数の 2 乗で増えます。',
    what: 'セグメントごとに DR（Designated Router）と BDR を選び、各ルータは DR・BDR とだけ Full になります。選出は OSPF priority が大きい順、同じならルータ ID が大きい順です。priority 0 は DR にならず、後から priority の大きいルータが来ても DR は変わりません。',
    result: 'リンクの変化は DR・BDR 宛（224.0.0.6）に送られ、DR がセグメントの全ルータ（224.0.0.5）に送ります。DROTHER どうしの 2-Way は正常です。',
    check: '<code>show ip ospf interface Vlan100</code> の State（DR / BDR / DROTHER）と Designated Router の行、<code>show ip ospf neighbor</code> の FULL/DR、2WAY/DROTHER を見ます。',
  }, cfg: [['設定例: DR にしたいルータ', ['interface Vlan100', ' ip ospf priority 200']]] });
  append('rt-ospf-adj', 'Hello で確かめ合う項目', [{ fig: helloMis, memo: 'rt-ospf-adj:4', body: {
    need: 'Hello の値が合わないときと、Hello が片方向しか届かないときでは、止まる状態が違います。',
    what: 'Hello で一致が必要な値（エリア・Hello / Dead・マスク・認証・エリアの種類）が違うと、受信側はその Hello を破棄します。片方向だけ届くと、受けた側は相手を Init として記録します。',
    result: '値が違う場合は、どちらのルータのネイバーの一覧にも出ません。片方向の場合は、受けた側にだけ INIT で出ます。',
    check: '<code>debug ip ospf hello</code> の Mismatched hello parameters の行（R = 受け取った値、C = 自分の値）、<code>show ip ospf neighbor</code> の State を見ます。',
  } }, { fig: mtuFig, memo: 'rt-ospf-adj:3', body: {
    need: 'Hello の値がすべて合っていても、IF の MTU が違うと隣接が Full になりません。',
    what: 'DBD には送信側の IF の MTU が入っていて、受信側は自分の MTU より大きい値の DBD を受け取りません（RFC 2328 10.6）。',
    result: 'MTU の小さい側は ExStart、大きい側は Exchange で止まり、数分ごとに Down からやり直します。<code>ip ospf mtu-ignore</code> はこの確認を止めるだけで、大きいパケットが破棄される状態は変わらないので、MTU をそろえます。',
    check: '両方で <code>show ip ospf neighbor</code>（EXSTART / EXCHANGE）と <code>show interfaces Gi0/1</code> の MTU の行を見ます。',
  } }]);
  tag('rt-ospf-adj', 'passive-interface', 'rt-ospf-adj:5');
  NW.addSecAfter('rt-ospf-adj', 'passive-interface', { h: '使用例: 本社のコアと WAN ルータ', fig: useAdj, memo: 'rt-ospf-adj:6', body: {
    need: '本社のコアスイッチ 2 台と WAN ルータ 2 台が、同じ VLAN 100 で OSPF エリア 0 を動かします。端末の VLAN では Hello を出しません。',
    what: 'CORE1 を priority 200、CORE2 を priority 100 にして DR・BDR を決めます。passive-interface default で全 IF を passive にし、VLAN 100 だけ no passive-interface にします。',
    result: 'WAN ルータは DR・BDR と Full、WAN ルータどうしは 2-Way になります。端末の VLAN のサブネットは広告されますが、その VLAN に OSPF の Hello は出ません。',
    check: 'WAN1 で <code>show ip ospf neighbor</code> を実行し、FULL/DR・FULL/BDR・2WAY/DROTHER を見ます。',
  }, cfg: [['設定例: CORE1', ['router ospf 1', ' router-id 10.255.255.1', ' passive-interface default', ' no passive-interface Vlan100', ' network 10.0.0.0 0.255.255.255 area 0', 'interface Vlan100', ' ip ospf priority 200']]] });
  // ================================================================ rt-ospf-design
  // エリアとは: 分けないとき・分けたときの SPF の範囲
  const areaWhy = (() => {
    const H = 300, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① 全部エリア 0: 拠点 1 の回線が切れたとき', '② エリアを 3 つに分けたとき: 同じ回線が切れたとき'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const c1 = 230, c2 = 490, cy = Y + 86, by = Y + 196, B = [110, 270, 450, 610];
      if (i === 0) s += zone(40, Y + 40, 640, 196, 'LSA が届き、SPF を計算し直す範囲（全ルータ）', 'a');
      else s += zone(150, Y + 40, 420, 91, 'エリア 0', 'k') + zone(40, Y + 150, 300, 86, 'エリア 1', 'a') + zone(380, Y + 150, 300, 86, 'エリア 2', 'k');
      s += wire(c1 + 30, cy, c2 - 30, cy);
      s += wire(c1 - 15, cy + 38, B[0] + 15, by - 16, { c: 'r', dash: true }) + ng(c1 - 15 - 0.3 * (c1 - B[0] - 30), cy + 38 + 0.3 * (by - 16 - cy - 38) + 6);
      s += wire(c1 + 15, cy + 38, B[1] - 8, by - 17) + wire(c2 - 15, cy + 38, B[2] + 8, by - 17) + wire(c2 + 15, cy + 38, B[3] - 15, by - 16);
      s += rtr(c1, cy, i ? 'CORE1（ABR）' : 'CORE1') + rtr(c2, cy, i ? 'CORE2（ABR）' : 'CORE2');
      B.forEach((x, k) => { s += rtr(x, by, '拠点' + (k + 1)); });
      s += t(40, Y + 258, i ? ['SPF を計算し直すのはエリア 1（黄色の範囲）のルータだけ。エリア 0・2 には、ABR が作る', 'Type 3（エリア間の経路）の変化だけが届く。ABR で集約していれば、エリア 0・2 の経路表は変わらない。'] : ['拠点 1 の回線の LSA（Type 1）が全ルータに届き、全ルータが SPF を計算し直す。', 'ルータが 100 台なら 100 台とも計算し、LSDB も全ルータが全リンク分を持つ。'], { size: 12, lh: 19 });
    });
    return svg(720, P.ys[1] + H + 8, s, 'エリアに分けたときの SPF の範囲');
  })();

  // ABR と ASBR の位置
  const abrAsbr = (() => {
    let s = zone(20, 80, 200, 120, 'エリア 1', 'k') + zone(285, 80, 150, 120, 'エリア 0', 'k') + zone(500, 80, 200, 120, 'エリア 2', 'k');
    const y = 150;
    s += dev(360, 36, 'cloud', 'ISP（BGP）');
    s += wire(110, y, 220, y) + wire(280, y, 330, y) + wire(390, y, 440, y) + wire(500, y, 610, y) + wire(360, y - 17, 360, 62);
    s += rtr(110, y, 'R1') + rtr(250, y, '') + rtr(360, y, '') + rtr(470, y, '') + rtr(610, y, 'R2');
    s += t(250, 222, 'ABR1', { size: 12, anchor: 'middle', bold: true }) + t(470, 222, 'ABR2', { size: 12, anchor: 'middle', bold: true }) + t(392, 127, 'ASBR', { size: 12, bold: true });
    s += note(20, 240, 680, ['ABR: 2 つ以上のエリアに IF を持つルータ。エリアの経路を Type 3 にして隣のエリアへ出す。', 'ASBR: OSPF の外の経路（BGP・スタティック・接続先の別プロトコル）を再配布するルータ。', '　　　Type 5 で全エリアへ出す（stub・NSSA のエリアには入らない）。', 'エリア 1・2 どうしの通信も、必ずエリア 0 を通る。']);
    return svg(720, 340, s, 'ABR と ASBR の位置');
  })();

  // LSA の種類と届く範囲
  const lsaScope = (() => {
    let s = zone(20, 80, 195, 100, 'エリア 1（標準）', 'k') + zone(285, 80, 150, 100, 'エリア 0', 'k') + zone(505, 80, 195, 100, 'エリア 2（stub）', 'k');
    const y = 135;
    s += dev(360, 36, 'cloud', 'ISP');
    s += wire(110, y, 220, y) + wire(280, y, 330, y) + wire(390, y, 440, y) + wire(500, y, 610, y);
    s += rtr(110, y, 'R1') + rtr(250, y, '') + rtr(360, y, '') + rtr(470, y, '') + rtr(610, y, 'R2') + wire(360, y - 17, 360, 62);
    s += t(250, 205, 'ABR1', { size: 12, anchor: 'middle', bold: true }) + t(470, 205, 'ABR2', { size: 12, anchor: 'middle', bold: true }) + t(392, 112, 'ASBR', { size: 12, bold: true });
    const row = (ry, head, bars) => t(20, ry - 8, head, { size: 12, bold: true }) + bars.map(([x1, x2, l, c]) => box(x1, ry, x2 - x1, 28, l, { c: c || 'b', size: 11.5 })).join('');
    s += row(250, 'エリア 1 のルータとリンクの情報', [[20, 215, 'Type 1・2（エリア 1 の中だけ）']]);
    s += row(312, 'エリア 1 の経路を、ほかのエリアへ', [[250, 435, 'Type 3（ABR1 が作る）'], [470, 700, 'Type 3（ABR2 が作り直す）']]);
    s += row(374, 'ASBR がどこにあるか', [[20, 250, 'Type 4（ABR1 が作る）']]);
    s += row(436, 'ISP の経路（ASBR が再配布）', [[20, 435, 'Type 5（ASBR が作り、エリア 0・1 へ）']]) + ng(476, 456) + t(495, 455, 'stub のエリア 2 には入らない', { size: 11.5, fill: C.red });
    s += t(20, 500, ['エリア 2 には Type 5 の代わりに、ABR2 が作る Type 3 のデフォルトルート（0.0.0.0/0）が入る。', 'ASBR はエリア 0 にあるので、エリア 0 のルータは Type 1 から位置が分かる。エリア 1 には ABR1 が Type 4 で知らせる。'], { size: 12, lh: 19 });
    return svg(720, 530, s, 'LSA を作るルータと届く範囲');
  })();

  // エリアの種類ごとに入る LSA
  const areaTypes = (() => {
    const list = [
      ['① 標準エリア（設定なし）', [1, 1, 1], '自動では入らない', null],
      ['② stub（area 1 stub）', [1, 0, 0], 'ABR が Type 3 で入れる', null],
      ['③ totally stubby（ABR で area 1 stub no-summary）', [0, 0, 0], 'ABR が Type 3 で入れる', null],
      ['④ NSSA（area 1 nssa）', [1, 0, 0], '自動では入らない', 'Type 7'],
      ['⑤ totally NSSA（ABR で area 1 nssa no-summary）', [0, 0, 0], 'ABR が Type 3 で入れる', 'Type 7'],
    ];
    const names = ['Type 3（他エリアの経路）', 'Type 4（ASBR の位置）', 'Type 5（外部の経路）'];
    let s = '', Y = 0;
    list.forEach(([head, pass, def, t7]) => {
      const H = t7 ? 208 : 174, P = panels(1, { y: Y, h: H, heads: [head] });
      s += P.s + t(40, Y + 48, 'エリア 0 にある LSA', { size: 11.5, fill: C.sub }) + t(380, Y + 48, 'エリア 1 に入る LSA', { size: 11.5, fill: C.sub });
      s += `<rect x="282" y="${Y + 40}" width="22" height="${H - 52}" rx="4" fill="${C.grayL}" stroke="${C.line}"/>` + t(293, Y + H - 2, 'ABR', { size: 11, anchor: 'middle', bold: true, fill: C.sub });
      names.forEach((n, k) => {
        const ry = Y + 58 + k * 30;
        s += box(40, ry, 200, 24, n, { c: 'w', size: 11.5 });
        s += pass[k] ? arrow(244, ry + 12, 376, ry + 12, { c: 'b' }) + box(380, ry, 200, 24, n, { c: 'b', size: 11.5 })
          : arrow(244, ry + 12, 270, ry + 12, { c: 'r' }) + ng(318, ry + 18) + t(380, ry + 17, '入らない', { size: 11.5, fill: C.sub });
      });
      const dy = Y + 162;
      s += t(40, dy, 'デフォルトルート', { size: 11.5, bold: true }) + t(380, dy, def, { size: 11.5, fill: def.startsWith('ABR') ? C.blue : C.sub });
      if (t7) {
        const ry = Y + 174;
        s += box(380, ry, 200, 24, 'Type 7（エリア 1 の ASBR）', { c: 'b', size: 11.5 }) + arrow(376, ry + 12, 244, ry + 12, { c: 'b' }) + box(40, ry, 200, 24, 'Type 5（ABR が変換）', { c: 'w', size: 11.5 });
      }
      Y += H + 20;
    });
    return svg(720, Y, s, 'エリアの種類ごとに、エリアに入る LSA');
  })();

  // E1 と E2
  const e1e2 = (() => {
    const H = 330, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① E2（既定）: 外部のメトリックだけで比べる', '② E1（metric-type 1）: 社内のコストを足して比べる'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const r = [90, Y + 125], A = [300, Y + 75], Bp = [300, Y + 180];
      s += wire(r[0] + 30, r[1] - 8, A[0] - 30, A[1] + 6, { c: i ? 'k' : 'b', w: i ? 1.8 : 3 }) + wire(r[0] + 30, r[1] + 8, Bp[0] - 30, Bp[1] - 6, { c: i ? 'b' : 'k', w: i ? 3 : 1.8 });
      s += t(185, Y + 86, 'コスト 100', { size: 11.5, anchor: 'middle' }) + t(185, Y + 180, 'コスト 10', { size: 11.5, anchor: 'middle' });
      s += wire(A[0] + 30, A[1], 396, A[1]) + wire(Bp[0] + 30, Bp[1], 396, Bp[1]);
      s += rtr(r[0], r[1], 'R1') + rtr(A[0], A[1], 'ASBR-A') + rtr(Bp[0], Bp[1], 'ASBR-B');
      s += dev(440, A[1], 'cloud', 'ISP-A') + dev(440, Bp[1], 'cloud', 'ISP-B');
      s += t(500, A[1] + 4, '0.0.0.0/0 をメトリック 20 で再配布', { size: 11.5 }) + t(500, Bp[1] + 4, '0.0.0.0/0 をメトリック 30 で再配布', { size: 11.5 });
      const L = i ? ['ASBR-A 経由: 100 + 20 = 120', 'ASBR-B 経由: 10 + 30 = 40', '40 が小さいので、ASBR-B を使う'] : ['ASBR-A 経由: 20', 'ASBR-B 経由: 30', '20 が小さいので、ASBR-A を使う'];
      s += t(40, Y + 240, L.slice(0, 2), { size: 12, lh: 19 }) + t(40, Y + 280, L[2], { size: 12, bold: true, fill: C.blue }) + (i ? '' : t(40, Y + 300, '社内のコスト 100 と 10 は比べない', { size: 12, fill: C.sub }));
      s += term(380, Y + 232, 300, ['R1# show ip route 0.0.0.0', i ? 'O*E1  0.0.0.0/0 [110/40]' : 'O*E2  0.0.0.0/0 [110/20]', i ? '      via 10.0.2.2, Gi0/2' : '      via 10.0.1.2, Gi0/1'], { size: 11 });
    });
    return svg(720, P.ys[1] + H + 8, s, 'E1 と E2 で選ぶ出口が変わる例');
  })();

  // 参照帯域 100M のままと、上げたとき
  const costCmp = (() => {
    const H = 290, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① 参照帯域 100M（既定）: 10G も 1G もコスト 1', '② 参照帯域 100G（auto-cost reference-bandwidth 100000）'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const y = Y + 110, top = Y + 66, bot = Y + 154;
      s += wire(127, y - 8, 593, y - 8, { via: [[200, top], [520, top]] }) + wire(127, y + 8, 593, y + 8, { via: [[200, bot], [520, bot]] });
      s += t(360, top - 8, i ? '10G　コスト 10' : '10G　コスト 1', { size: 12, anchor: 'middle', bold: true }) + t(360, bot + 20, i ? '1G　コスト 100' : '1G　コスト 1', { size: 12, anchor: 'middle', bold: true, fill: i ? C.ink : C.red });
      s += side(230, top, 490, top, { off: 14, c: 'b' }) + (i ? '' : side(230, bot, 490, bot, { off: -14, c: 'r' }));
      s += t(360, y + 4, i ? 'すべてのフローが 10G。1G は 10G が切れたときだけ使う' : 'フローごとに 10G と 1G に振り分けられる（ECMP）', { size: 12, anchor: 'middle', fill: i ? C.blue : C.red });
      s += rtr(100, y, 'R1') + rtr(620, y, 'R2');
      s += term(40, Y + 196, 640, i ? ['R1# show ip route ospf', 'O     10.2.0.0/16 [110/20] via 10.0.1.2, 00:01:10, TenGigabitEthernet0/1']
        : ['R1# show ip route ospf', 'O     10.2.0.0/16 [110/2] via 10.0.1.2, 00:01:10, TenGigabitEthernet0/1', '                  [110/2] via 10.0.2.2, 00:01:10, GigabitEthernet0/2'], { size: 11 });
    });
    return svg(720, P.ys[1] + H + 8, s, '10G と 1G が並んでいるとき');
  })();

  // 集約の前後で、ほかのエリアの経路表
  const sumRt = (() => {
    const H = 290, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① 集約なし: 拠点の /24 が 1 本ずつ届く', '② ABR で area 1 range 10.2.0.0 255.255.252.0'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const y = Y + 72;
      s += wire(130, y, 300, y) + wire(360, y, 530, y);
      s += rtr(100, y, '拠点', '10.2.0.0/24〜10.2.3.0/24') + rtr(330, y, 'ABR') + rtr(560, y, 'CORE', 'エリア 0');
      s += t(215, y - 10, 'エリア 1', { size: 11.5, anchor: 'middle', fill: C.sub }) + t(445, y - 10, i ? 'Type 3 × 1' : 'Type 3 × 4', { size: 11.5, anchor: 'middle', fill: C.blue });
      if (!i) {
        s += term(330, Y + 140, 350, ['CORE# show ip route ospf', 'O IA  10.2.0.0/24 [110/20] via 10.0.0.2', 'O IA  10.2.1.0/24 [110/20] via 10.0.0.2', 'O IA  10.2.2.0/24 [110/20] via 10.0.0.2', '!O IA  10.2.3.0/24 [110/20] via 10.0.0.2'], { size: 11 });
        s += t(40, Y + 160, ['拠点の 10.2.3.0/24 が切れると、', 'CORE の黄色の行が消える。', 'エリア 0・2 の全ルータで', '経路表が変わる。'], { size: 12, lh: 19 });
      } else {
        s += term(330, Y + 140, 350, ['CORE# show ip route ospf', '!O IA  10.2.0.0/22 [110/20] via 10.0.0.2'], { size: 11 });
        s += term(330, Y + 200, 350, ['ABR# show ip route 10.2.0.0 255.255.252.0', 'O  10.2.0.0/22 is a summary, Null0'], { size: 11 });
        s += t(40, Y + 160, ['10.2.3.0/24 が切れても、', '範囲の中の経路が 1 本でも残っていれば', 'ABR は /22 を出し続けるので、', 'CORE の経路表は変わらない。', 'ABR には Null0 の経路が入る', '（範囲内の存在しない宛先は破棄）。'], { size: 12, lh: 19 });
      }
    });
    return svg(720, P.ys[1] + H + 8, s, '集約の前後の CORE の経路表');
  })();

  // 使用例: 本社と拠点のエリア
  const useDes = (() => {
    let s = zone(170, 30, 380, 104, 'エリア 0（本社）', 'k') + zone(20, 232, 280, 116, 'エリア 1（大阪: totally stubby）', 'k') + zone(420, 232, 280, 116, 'エリア 2（福岡）', 'k');
    const C1 = [270, 90], C2 = [450, 90], OA = [150, 190], FA = [570, 190], OR = [150, 290], FR = [570, 290];
    s += wire(C1[0] + 30, C1[1], C2[0] - 30, C2[1], { label: '10G　コスト 10', ly: -8 });
    s += wire(C1[0] - 16, C1[1] + 38, OA[0] + 16, OA[1] - 15) + wire(C2[0] - 20, C2[1] + 38, OA[0] + 30, OA[1] - 6);
    s += wire(C2[0] + 16, C2[1] + 38, FA[0] - 16, FA[1] - 15);
    s += t(196, 156, '10G　コスト 10', { size: 11, anchor: 'end' }) + t(330, 190, '1G　コスト 100', { size: 11, anchor: 'middle' }) + t(528, 150, '10G　コスト 10', { size: 11 });
    s += wire(OA[0], OA[1] + 38, OR[0], OR[1] - 17) + wire(FA[0], FA[1] + 38, FR[0], FR[1] - 17);
    s += rtr(C1[0], C1[1], 'CORE1') + rtr(C2[0], C2[1], 'CORE2') + rtr(OA[0], OA[1], 'OSA-ABR') + rtr(FA[0], FA[1], 'FUK-ABR') + rtr(OR[0], OR[1], 'OSA-R', '10.2.1.0/24') + rtr(FR[0], FR[1], 'FUK-R', '10.4.1.0/24');
    s += term(20, 360, 330, ['OSA-R# show ip route ospf', 'O*IA  0.0.0.0/0 [110/11] via 10.2.255.1', 'O     10.2.2.0/24 [110/20] via 10.2.255.1'], { size: 11 });
    s += term(370, 360, 330, ['CORE1# show ip route ospf', 'O IA  10.2.0.0/16 [110/20] via 10.0.10.2', 'O IA  10.4.0.0/16 [110/30] via 10.0.0.2'], { size: 11 });
    return svg(720, 432, s, '本社・大阪・福岡のエリア');
  })();

  { const S = L('rt-ospf-design');
    S.lead = 'OSPF のエリアは、LSA を交換し SPF を計算する範囲を区切る単位です。エリア 0（バックボーン）を中心に、ほかのエリアは ABR でエリア 0 につなぎます。'
      + '<ul class="lead-pts"><li>リンクの変化で SPF を計算し直すのは、そのエリアのルータだけになります。エリアの外には ABR が作る Type 3 だけが出ます。</li><li>ABR で集約すると、エリアの中の変化はエリアの外の経路表に出ません。集約できるかはアドレス計画で決まります。</li><li>stub・NSSA にすると外部経路（Type 5）を入れず、デフォルトルートで済ませられます。エリアの種類はエリア内の全ルータでそろえます。</li><li>コストは参照帯域 ÷ IF の帯域です。既定の 100M のままだと 100M 以上は全部コスト 1 なので、参照帯域を全ルータで同じ値に上げます。</li></ul>'; }
  NW.addLearnIntro({ 'rt-ospf-design': [{ h: 'OSPF のエリアとは', fig: areaWhy, body: {
    need: 'エリアが 1 つだと、どこかのリンクが切れたり戻ったりするたびに、LSA が全ルータに届き、全ルータが SPF を計算し直します。LSDB も全ルータが全リンク分を持ちます。',
    what: 'エリアは LSA（Type 1・2）を交換して SPF を計算する範囲です。エリアの境界のルータ（ABR）が、エリアの経路を Type 3 にまとめて隣のエリアへ出します。',
    result: 'リンクの変化で SPF を計算し直すのはそのエリアのルータだけになり、エリアの外には経路の変化だけが届きます。ABR で集約していれば、それも届きません。',
    check: '<code>show ip ospf</code> の Area の欄にある「SPF algorithm executed N times」を、エリアごと・ルータごとに比べます。',
  } }] });
  append('rt-ospf-design', 'エリア', [{ fig: abrAsbr, memo: 'rt-ospf-design:1', body: {
    need: 'エリアを分けると、エリアの境界のルータと、OSPF の外の経路を入れるルータで、作る LSA と役割が変わります。',
    what: 'ABR は 2 つ以上のエリアに IF を持つルータ、ASBR は BGP やスタティックの経路を OSPF に再配布するルータです。エリア 0 以外のエリアは、必ず ABR でエリア 0 につなぎます。',
    result: 'エリア 1 からエリア 2 への通信は、ABR1 → エリア 0 → ABR2 を通ります。ISP の経路は ASBR から Type 5 で全エリアに広がります。',
    check: '<code>show ip ospf border-routers</code> で、ルータ ID ごとに ABR / ASBR と、どのエリアで見えているかを確認します。',
  } }]);
  after('rt-ospf-design', 'エリア', { h: 'LSA の種類と届く範囲', fig: lsaScope, memo: 'rt-ospf-design:2', body: {
    need: 'どの LSA がどこまで届くかが分からないと、エリアや stub にしたときに、どのルータの LSDB と経路表が変わるのかが分かりません。',
    what: 'Type 1（ルータ）・2（ネットワーク）はエリアの中だけ。Type 3 は ABR がエリアの経路を隣のエリアへ出すもので、次の ABR が作り直します。Type 4 は ASBR の位置、Type 5 は外部の経路で、stub 以外の全エリアに届きます。',
    result: 'エリア 1 の中のリンクの変化は、エリア 0・2 には Type 3 の変化としてだけ届きます。stub のエリア 2 には外部経路が入らず、デフォルトルートだけが入ります。',
    check: '<code>show ip ospf database</code> の Router Link States（Area 1）、Summary Net Link States、Type-5 AS External Link States の見出しごとに、どのエリアに何があるかを見ます。',
  } });
  after('rt-ospf-design', 'LSA の種類と届く範囲', { h: 'エリアの種類', fig: areaTypes, memo: 'rt-ospf-design:3', body: {
    need: '拠点のエリアのルータは出口がエリア 0 の方向にしかないので、外部経路や他エリアの経路を 1 本ずつ持っても、使う出口は同じです。',
    what: 'stub は Type 4・5 を入れず、ABR がデフォルトルートを入れます。totally stubby は Type 3 も入れません。NSSA は stub と同じですが、エリアの中の ASBR が Type 7 で外部経路を出せて、ABR が Type 5 に変換します。',
    result: 'エリアの中のルータの LSDB と経路表が小さくなり、外部経路の変化でも計算し直しません。エリアの種類は Hello で確かめられるので、エリア内の全ルータで同じ設定にしないと隣接しません。',
    check: '<code>show ip ospf</code> の Area の欄（It is a stub area / It is a NSSA area）と、<code>show ip route ospf</code> の O*IA 0.0.0.0/0 の行を見ます。',
  }, cfg: [['設定例: totally stubby（エリア 1 の全ルータ）', ['router ospf 1', ' area 1 stub', '! ABR だけ: area 1 stub no-summary']]] });
  after('rt-ospf-design', 'エリアの種類', { h: 'E1 と E2（外部経路のメトリック）', fig: e1e2, memo: 'rt-ospf-design:6', body: {
    need: '同じ外部経路（デフォルトルートなど）を 2 台の ASBR が再配布すると、各ルータはどちらの ASBR を使うかを外部経路のメトリックで決めます。',
    what: 'E2（既定）は再配布したときのメトリックだけで比べ、ASBR までの社内のコストは足しません。E1 は ASBR までのコストを足して比べます。E2 で値が同じなら、ASBR までのコストが小さい方を使います。',
    result: 'E2 では、社内で遠回りになる ASBR を全ルータが使うことがあります。近い出口を使わせたいときは E1 にするか、再配布のメトリックを拠点ごとに変えます。',
    check: '<code>show ip route 0.0.0.0</code> の O*E1 / O*E2 と [110/メトリック]、<code>show ip ospf database external</code> の Metric Type と Metric の行を見ます。',
  }, cfg: [['設定例: ASBR-B で E1 として再配布', ['router ospf 1', ' default-information originate metric 30 metric-type 1']]] });
  append('rt-ospf-design', 'コストと参照帯域', [{ fig: costCmp, memo: 'rt-ospf-design:5', body: {
    need: '10G と 1G のリンクが同じ宛先に並んでいるとき、参照帯域が 100M のままだと、どちらもコスト 1 になります。',
    what: 'コスト = 参照帯域 ÷ IF の帯域（1 未満は 1）です。参照帯域を 100G（100000 Mbps）にすると、10G は 10、1G は 100 になります。',
    result: '既定のままだと ECMP で 1G にもフローが振り分けられ、1G の帯域を超えると破棄されます。参照帯域を上げると 10G だけを使い、1G は 10G が切れたときの迂回路になります。',
    check: '<code>show ip ospf interface brief</code> の Cost 列と、<code>show ip route ospf</code> の via の行数（2 行なら ECMP）を見ます。',
  } }]);
  append('rt-ospf-design', 'ABR での集約', [{ fig: sumRt, memo: 'rt-ospf-design:4', body: {
    need: '集約しないと、拠点の /24 が 1 本切れるたびに、エリア 0・2 の全ルータの経路表から 1 行消えます。',
    what: 'ABR に area 1 range を書くと、範囲の中のエリア 1 の経路を 1 本の Type 3 にまとめて出します。範囲の中の経路が 1 本でも残っていれば、集約経路を出し続けます。',
    result: 'CORE の経路表は 10.2.0.0/22 の 1 行になり、拠点の /24 が切れても変わりません。ABR には Null0 への集約経路が入り、範囲の中の存在しない宛先はループせずに破棄されます。',
    check: 'CORE で <code>show ip route ospf</code> の O IA の行、ABR で <code>show ip route 10.2.0.0 255.255.252.0</code> の「is a summary, Null0」を見ます。',
  } }]);
  after('rt-ospf-design', 'ABR での集約', { h: '使用例: 本社と拠点のエリア', fig: useDes, memo: 'rt-ospf-design:7', body: {
    need: '本社（エリア 0）に大阪・福岡の拠点をつなぎます。大阪のルータには ISP の経路や福岡の経路を持たせず、10G と 1G の 2 本では 10G を使わせます。',
    what: '大阪をエリア 1（totally stubby）にして ABR で 10.2.0.0/16 に集約します。福岡も 10.4.0.0/16 に集約します。参照帯域は全ルータで 100G にそろえます。',
    result: 'OSA-R の経路表はエリア 1 の経路とデフォルトルートだけになります。CORE1 には大阪・福岡が 1 本ずつ入ります。OSA-ABR は CORE1 との 10G（コスト 10）を使い、CORE2 との 1G（コスト 100）は迂回路になります。',
    check: 'OSA-R と CORE1 で <code>show ip route ospf</code>、OSA-ABR で <code>show ip ospf interface brief</code> の Cost 列を見ます。',
  }, cfg: [['設定例: OSA-ABR', ['router ospf 1', ' auto-cost reference-bandwidth 100000', ' area 1 stub no-summary', ' area 1 range 10.2.0.0 255.255.0.0']], ['設定例: OSA-R', ['router ospf 1', ' auto-cost reference-bandwidth 100000', ' area 1 stub']]] });
  // ================================================================ rt-bgp-peer
  const upd = (x, y, w, lines, c) => box(x, y, w, lines.length * 16 + 12, lines, { c: c || 'w', size: 11 });
  // BGP とは: OSPF を組織の間で使ったとき / BGP
  const bgpWhat = (() => {
    const H = 290, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① 自社と ISP を 1 つの OSPF でつないだとき', '② BGP: AS の間では、宛先と通ってきた AS の並びだけを渡す'] });
    let s = P.s;
    { const Y = P.ys[0];
      s += zone(30, Y + 40, 660, 170, 'LSA が届き、SPF を計算し直す範囲（自社の R1・R2 と ISP の P1〜P4）', 'a');
      s += wire(150, Y + 103, 150, Y + 147) + wire(180, Y + 86, 330, Y + 86) + wire(390, Y + 86, 540, Y + 86) + wire(570, Y + 103, 570, Y + 147);
      s += wire(390, Y + 164, 540, Y + 164, { c: 'r', dash: true }) + ng(465, Y + 170) + wire(360, Y + 103, 360, Y + 147);
      s += rtr(150, Y + 86, 'R1') + rtr(150, Y + 164, 'R2') + rtr(360, Y + 86, 'P1') + rtr(360, Y + 164, 'P2') + rtr(570, Y + 86, 'P3') + rtr(570, Y + 164, 'P4');
      s += t(40, Y + 236, ['ISP の社内のリンク（P2–P4）が切れても、自社の R1・R2 が SPF を計算し直す。', '受け取る経路・出す経路を選ぶこともできない（同じエリアの LSDB は全ルータで同じ）。'], { size: 12, lh: 19, fill: C.red }); }
    { const Y = P.ys[1], y = Y + 105, X = [115, 360, 605];
      s += zone(20, Y + 40, 190, 120, 'AS 64496', 'k') + zone(265, Y + 40, 190, 120, 'AS 64500（ISP）', 'k') + zone(510, Y + 40, 190, 120, 'AS 65001（自社）', 'k');
      s += wire(X[0] + 30, y, X[1] - 30, y) + wire(X[1] + 30, y, X[2] - 30, y);
      s += side(X[0] + 30, y, X[1] - 30, y, { off: -14, c: 'b' }) + side(X[1] + 30, y, X[2] - 30, y, { off: -14, c: 'b' });
      s += rtr(X[0], y, 'R', '192.0.2.0/24') + rtr(X[1], y, 'ISP-R') + rtr(X[2], y, 'R1');
      s += upd(140, Y + 172, 200, ['UPDATE: 192.0.2.0/24', 'AS_PATH 64496'], 'b') + upd(385, Y + 172, 200, ['UPDATE: 192.0.2.0/24', 'AS_PATH 64500 64496'], 'b');
      s += t(40, Y + 244, ['相手の AS の中のリンクは見えず、中の変化で計算し直さない。TCP 179 で 1 対 1 につなぎ、', '受け取る経路・出す経路を AS ごとに選べる。AS_PATH に自分の AS があれば受け取らない（ループ防止）。'], { size: 12, lh: 19 }); }
    return svg(720, P.ys[1] + H + 8, s, '組織の間で経路を交換するとき');
  })();

  // 状態遷移: 正常と Active
  const bgpSeq = (() => {
    const A = 'R1（10.0.0.1）', B = 'ISP-R（10.0.0.2）', H1 = 10 * 30 + 92, H2 = 5 * 30 + 92;
    const P1 = panels(1, { y: 0, h: H1, heads: ['① 正常: TCP の接続 → OPEN → KEEPALIVE → Established'] }), P2 = panels(1, { y: H1 + 20, h: H2, heads: ['② TCP 179 が ACL で破棄されるとき: Active で止まる'] });
    let s = P1.s + P2.s;
    s += seq([[A, 150], [B, 470]], [
      [A, B, 'SYN（宛先ポート 179）', 'b'], [B, A, 'SYN-ACK', 'b'], [A, B, 'ACK', 'b'],
      [A, A, 'TCP が確立 → OpenSent', 'k'],
      [A, B, 'OPEN（AS 65001・保持時間 180・ルータ ID）', 'b'], [B, A, 'OPEN（AS 64500・保持時間 180・ルータ ID）', 'b'],
      [A, A, 'AS 番号を照合 → OpenConfirm', 'k'], [A, B, 'KEEPALIVE', 'b'], [B, A, 'KEEPALIVE', 'b'],
      [A, A, 'Established（UPDATE で経路を交換）', 'g', { bold: true }],
    ], { y: 40, gap: 30 });
    s += seq([[A, 150], [B, 470]], [
      [A, B, 'SYN（宛先ポート 179）', 'b', { x: true }],
      [A, A, '応答がない → Active（相手からの接続を待つ）', 'r', { bold: true }],
      [B, A, 'SYN（宛先ポート 179）', 'b', { x: true }],
      [A, A, 'ConnectRetry（既定 120 秒）ごとに Connect と Active を繰り返す', 'k'],
      [A, A, 'show ip bgp summary の State/PfxRcd 列: Active', 'r'],
    ], { y: H1 + 60, gap: 30 });
    return svg(720, H1 + 20 + H2 + 8, s, 'ピアが Established になるまで');
  })();

  // eBGP と iBGP で変わる値
  const ebgpIbgp = (() => {
    const y = 110, X = [70, 270, 470, 650];
    let s = zone(195, 40, 350, 120, 'AS 65001（自社）', 'k');
    s += wire(X[0] + 30, y, X[1] - 30, y) + wire(X[1] + 30, y, X[2] - 30, y, { dash: true }) + wire(X[2] + 30, y, X[3] - 30, y);
    s += side(X[0] + 30, y, X[1] - 30, y, { off: -14, c: 'b' }) + side(X[1] + 30, y, X[2] - 30, y, { off: -14, c: 'b' }) + side(X[2] + 30, y, X[3] - 30, y, { off: -14, c: 'b' });
    s += t(170, 84, 'eBGP', { size: 12, anchor: 'middle', bold: true }) + t(370, 84, 'iBGP', { size: 12, anchor: 'middle', bold: true }) + t(560, 84, 'eBGP', { size: 12, anchor: 'middle', bold: true });
    s += rtr(X[0], y, 'ISP-A', 'AS 64500') + rtr(X[1], y, 'R1') + rtr(X[2], y, 'R2') + rtr(X[3], y, 'ISP-B', 'AS 64510');
    s += upd(75, 180, 190, ['192.0.2.0/24', 'AS_PATH 64500', 'NEXT_HOP 203.0.113.1', 'IP の TTL 1（直結）']);
    s += upd(275, 180, 190, ['192.0.2.0/24', 'AS_PATH 64500（そのまま）', 'NEXT_HOP 203.0.113.1', '（そのまま）', 'IP の TTL 255'], 'b');
    s += upd(475, 180, 215, ['192.0.2.0/24', 'AS_PATH 65001 64500', '（自分の AS を先頭に足す）', 'NEXT_HOP 198.51.100.2', '（R2 の IF に変える）', 'IP の TTL 1（直結）']);
    s += t(20, 310, ['eBGP: AS をまたぐ。AS_PATH に自分の AS を足し、NEXT_HOP を自分の IF に変える。既定の TTL は 1。', 'iBGP: 同じ AS の中。AS_PATH も NEXT_HOP も変えない（NEXT_HOP は next-hop-self で変える）。'], { size: 12, lh: 19 });
    return svg(720, 346, s, 'UPDATE の値が変わる所');
  })();

  // next-hop-self の有無
  const nhsCmp = (() => {
    const H = 230, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① next-hop-self なし', '② R1 で neighbor 10.255.0.2 next-hop-self'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const y = Y + 66;
      s += wire(130, y, 330, y, { label: 'eBGP 203.0.113.0/30', ly: -8 }) + wire(390, y, 590, y, { dash: true, label: 'iBGP', ly: -8 });
      s += rtr(100, y, 'ISP-R', '203.0.113.1') + rtr(360, y, 'R1', 'lo0 10.255.0.1') + rtr(620, y, 'R2', 'lo0 10.255.0.2');
      s += term(40, Y + 130, 640, i ? ['R2# show ip bgp', '     Network          Next Hop            Metric LocPrf Weight Path', '!*>i  192.0.2.0        10.255.0.1               0    100      0 64500 i', 'R2# show ip route 192.0.2.0', 'B     192.0.2.0/24 [200/0] via 10.255.0.1']
        : ['R2# show ip bgp', '     Network          Next Hop            Metric LocPrf Weight Path', '!* i  192.0.2.0        203.0.113.1              0    100      0 64500 i', 'R2# show ip route 192.0.2.0', '% Network not in table'], { size: 11 });
    });
    return svg(720, P.ys[1] + H + 8, s, 'R2 の BGP テーブルと経路表');
  })();

  // iBGP のスプリットホライズン
  const splitH = (() => {
    const H = 226, P = panels(3, { dir: 'v', arrow: false, h: H, heads: ['① iBGP を R1–R2、R2–R3 だけで張ったとき', '② フルメッシュ: R1–R3 も張る', '③ ルートリフレクタ: R2 を RR、R1・R3 をクライアントにする'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const y = Y + 90, X = [200, 390, 580];
      s += dev(70, y, 'cloud', 'ISP') + wire(108, y, X[0] - 30, y);
      s += wire(X[0] + 30, y, X[1] - 30, y, { dash: true }) + wire(X[1] + 30, y, X[2] - 30, y, { dash: true });
      s += side(X[0] + 30, y, X[1] - 30, y, { off: -14, c: 'b' });
      if (i === 0) s += side(X[1] + 30, y, X[2] - 30, y, { off: -14, c: 'r', ng: true, trim: [10, 34] });
      if (i === 1) s += wire(X[0], y + 38, X[2], y + 38, { dash: true, via: [[X[0], y + 66], [X[2], y + 66]] }) + side(X[0] + 40, y + 66, X[2] - 40, y + 66, { off: 14, c: 'b' });
      if (i === 2) s += side(X[1] + 30, y, X[2] - 30, y, { off: -14, c: 'b' });
      s += rtr(X[0], y, 'R1') + rtr(X[1], y, i === 2 ? 'R2（RR）' : 'R2') + rtr(X[2], y, 'R3');
      s += (i === 1 ? t(390, y + 96, '192.0.2.0/24', { size: 11, anchor: 'middle', fill: C.sub }) : t(470, Y + 50, '192.0.2.0/24', { size: 11, anchor: 'middle', fill: C.sub })) + t(295, Y + 50, '192.0.2.0/24', { size: 11, anchor: 'middle', fill: C.sub });
      const msg = [['R2 は iBGP で受けた経路を、ほかの iBGP の相手に送らない（ループ防止）。', 'R3 は 192.0.2.0/24 を知らない。'], ['R1 が R3 にも直接送る。ルータが n 台なら、セッションは n(n-1)/2 本。'], ['RR の R2 は、クライアントから受けた経路をほかのクライアントへ送る（反射）。', 'セッションは RR とクライアントの間だけで済む。']][i];
      s += t(40, Y + (i === 1 ? 212 : 176), msg, { size: 12, lh: 19, fill: i ? C.ink : C.red });
    });
    return svg(720, P.ys[2] + H + 8, s, 'iBGP で受けた経路を、ほかの iBGP の相手に送るか');
  })();

  // update-source: リンク障害のとき
  const updFail = (() => {
    const H = 236, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① 相手のリンク A の IP（10.0.12.2）で張ったとき', '② ループバック（10.255.0.2）どうしで張ったとき'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const y = Y + 110, top = Y + 66, bot = Y + 154;
      s += wire(127, y - 8, 593, y - 8, { via: [[200, top], [520, top]], c: 'r', dash: true }) + wire(127, y + 8, 593, y + 8, { via: [[200, bot], [520, bot]] });
      s += ng(360, top + 6) + t(360, top - 10, 'リンク A（10.0.12.0/30）', { size: 11.5, anchor: 'middle' }) + t(360, bot + 22, 'リンク B（10.0.21.0/30）', { size: 11.5, anchor: 'middle' });
      if (i) s += side(230, bot, 490, bot, { off: -14, c: 'b' }) + t(360, bot - 26, 'BGP（TCP 179）は OSPF がリンク B に切り替えて届く', { size: 11.5, anchor: 'middle', fill: C.blue });
      else s += t(360, y + 4, '10.0.12.2 への経路がなくなり、BGP の相手に届かない', { size: 11.5, anchor: 'middle', fill: C.red });
      s += rtr(100, y, 'R1', 'lo0 10.255.0.1') + rtr(620, y, 'R2', 'lo0 10.255.0.2');
      s += t(40, Y + 210, i ? 'セッションは切れず、受けた経路もそのまま。両方のループバックに OSPF で届くことが前提。' : 'リンク B が使えるのに、保持時間（既定 180 秒）が過ぎるとセッションが切れ、受けた経路が消える。', { size: 12, fill: i ? C.ink : C.red });
    });
    return svg(720, P.ys[1] + H + 8, s, 'リンク A が切れたとき');
  })();

  // 使用例: 2 つの ISP とつなぐ境界ルータ
  const useBgp = (() => {
    const B1 = [200, 180], B2 = [520, 180];
    let s = zone(60, 130, 560, 110, 'AS 65001（自社）', 'k');
    s += dev(200, 50, 'cloud', 'ISP-A（AS 64500）') + dev(520, 50, 'cloud', 'ISP-B（AS 64510）');
    s += wire(200, 90, 200, B1[1] - 17) + wire(520, 90, 520, B2[1] - 17) + wire(B1[0] + 30, B1[1], B2[0] - 30, B2[1], { dash: true });
    s += t(208, 118, 'eBGP 203.0.113.1', { size: 11 }) + t(528, 118, 'eBGP 192.0.2.1', { size: 11 }) + t(360, 172, 'iBGP（Loopback0 どうし）', { size: 11, anchor: 'middle' });
    s += rtr(B1[0], B1[1], 'BR1', 'lo0 10.255.255.11') + rtr(B2[0], B2[1], 'BR2', 'lo0 10.255.255.12');
    s += term(20, 262, 680, ['BR1# show ip bgp summary', 'Neighbor        V    AS MsgRcvd MsgSent  Up/Down  State/PfxRcd', '10.255.255.12   4 65001     812     815  12:03:41             1', '203.0.113.1     4 64500     820     811  12:04:02             1',
      'BR1# show ip bgp neighbors 203.0.113.1 advertised-routes', '     Network          Next Hop            Metric LocPrf Weight Path', ' *>  198.51.100.0     0.0.0.0                  0         32768 i'], { size: 11 });
    s += t(20, 424, ['State/PfxRcd が数字なら Established で、その数が受け取った経路の数（ISP-A からはデフォルトルートだけ）。', 'ISP-A に出しているのは自社の 198.51.100.0/24 だけ。'], { size: 12, lh: 19 });
    return svg(720, 462, s, 'BR1・BR2 と 2 つの ISP');
  })();

  { const S = L('rt-bgp-peer');
    S.lead = 'BGP は、AS（組織ごとのネットワーク）の間で経路を交換するルーティングプロトコルです（RFC 4271）。TCP 179 で相手と 1 対 1 につなぎ、宛先のプレフィックスと、通ってきた AS の並び（AS_PATH）などの属性を UPDATE で渡します。'
      + '<ul class="lead-pts"><li>ISP やクラウドとの接続、複数の ISP を使うマルチホームで使います。相手の AS の中のリンクは見えません。</li><li>受け取る経路・出す経路を相手ごとにフィルタや属性で決められます。</li><li>AS をまたぐ eBGP と、AS の中で外部の経路を配る iBGP があります。iBGP はループバックどうしで張り、NEXT_HOP に届くことが必要です。</li><li>iBGP で受けた経路はほかの iBGP の相手に送らないので、フルメッシュかルートリフレクタにします。</li><li>状態が Active なら、相手と TCP でつながっていません。</li></ul>'; }
  NW.addLearnIntro({ 'rt-bgp-peer': [{ h: 'BGP とは', fig: bgpWhat, body: {
    need: 'OSPF で他の組織とつなぐと、相手の社内のリンクの変化でも自社のルータが計算し直し、受け取る経路を選ぶこともできません。',
    what: '<b>AS</b> は、1 つの組織が管理するネットワークのまとまりで、番号で区別します。OSPF のように 1 つの AS の中で使うものを <b>IGP</b> と呼びます。BGP は AS の間で、宛先のプレフィックスと AS_PATH などの属性だけを、TCP 179 の 1 対 1 のセッションで渡します。各 AS は受け取る経路・出す経路をフィルタと属性で決めます。',
    result: '相手の AS の中の変化は、経路の追加・削除としてだけ届きます。AS_PATH に自分の AS が入っている経路は受け取らないので、AS の間でループしません。',
    check: '<code>show ip bgp summary</code> で相手ごとの状態と受け取った経路の数、<code>show ip bgp</code> で受け取った経路と AS_PATH（Path 列）を見ます。',
  } }] });
  append('rt-bgp-peer', 'eBGP と iBGP', [{ fig: ebgpIbgp, memo: 'rt-bgp-peer:2', body: {
    need: 'eBGP と iBGP では、経路を渡すときに書き換える属性と、セッションの張り方が違います。',
    what: 'eBGP は AS_PATH の先頭に自分の AS を足し、NEXT_HOP を自分の IF のアドレスに変えます。既定の TTL は 1 なので直結の相手と張ります。iBGP は AS_PATH も NEXT_HOP も変えず、TTL 255 で直結でない相手とも張れます。',
    result: 'iBGP で受けた経路の NEXT_HOP は ISP 側の IP のままなので、AS の中のルータがそこに届かないと経路を使えません（next-hop-self の節）。',
    check: '<code>show ip bgp 192.0.2.0</code> の AS_PATH の行と「from」「Next Hop」、<code>show ip bgp neighbors</code> の「External link」/「Internal link」の行を見ます。',
  } }]);
  append('rt-bgp-peer', 'ピアの状態', [{ fig: bgpSeq, memo: 'rt-bgp-peer:1', body: {
    need: '状態の名前だけでは、Active で止まっているときに何が届いていないのかが分かりません。',
    what: 'BGP は先に TCP 179 の接続を作り、OPEN で AS 番号・保持時間・ルータ ID を交換し、KEEPALIVE を受けると Established になります。TCP がつながらないと Connect と Active を繰り返します。',
    result: 'Active は TCP の接続ができていない状態です（相手の IP に届かない、ACL で 179 が破棄、送信元 IP が相手の neighbor の設定と違う）。OPEN の値が違うと NOTIFICATION を送って Idle に戻ります。',
    check: '<code>show ip bgp summary</code> の State/PfxRcd 列、<code>show ip bgp neighbors 10.0.0.2</code> の「BGP state =」と「Last reset」の行を見ます。',
  } }]);
  append('rt-bgp-peer', 'update-source', [{ fig: updFail, memo: 'rt-bgp-peer:5', body: {
    need: '2 台の間にリンクが 2 本あるとき、相手の物理 IF の IP で iBGP を張ると、そのリンクが切れただけでセッションが切れます。',
    what: 'ループバックはリンクが切れても down しません。ループバックどうしで張り、送信元も update-source Loopback0 でループバックにすると、OSPF が残ったリンクに経路を切り替えます。',
    result: 'リンクが 1 本切れても BGP のセッションと受けた経路はそのままです。物理 IF の IP で張ると、保持時間が過ぎた時点で経路がすべて消えます。',
    check: '<code>show ip bgp neighbors 10.255.0.2</code> の「Local host:」（送信元の IP）と「Up for」、<code>show ip bgp summary</code> の Up/Down 列を見ます。',
  } }]);
  append('rt-bgp-peer', 'next-hop-self', [{ fig: nhsCmp, memo: 'rt-bgp-peer:3', body: {
    need: 'R2 が iBGP で受けた経路の NEXT_HOP は ISP-R の 203.0.113.1 のままです。ISP とのリンクを OSPF に入れていないと、R2 はそこに届きません。',
    what: 'R1 で R2 に対して next-hop-self を設定すると、R1 は NEXT_HOP を自分のループバック（10.255.0.1）に書き換えて渡します。',
    result: 'NEXT_HOP に届かない経路はベストにならず（&gt; が付かない）、経路表に入りません。next-hop-self を付けると *&gt;i になり、経路表に B の行が入ります。',
    check: 'R2 で <code>show ip bgp</code> の行頭の記号（*&gt;i か * i）と Next Hop 列、<code>show ip route 192.0.2.0</code> を見ます。',
  } }]);
  after('rt-bgp-peer', 'next-hop-self', { h: 'iBGP のスプリットホライズン', fig: splitH, memo: 'rt-bgp-peer:4', body: {
    need: 'iBGP は AS_PATH を変えないので、AS の中でループしても AS_PATH で検出できません。',
    what: 'そのため iBGP で受けた経路は、ほかの iBGP の相手に送りません。全ルータに配るには、全ルータどうしで iBGP を張る（フルメッシュ）か、ルートリフレクタ（RR）を置いて RR が経路を反射します。',
    result: 'iBGP を一部だけで張ると、経路が届かないルータが出ます。RR にすると、ルータが増えてもセッションは RR とクライアントの間だけで済みます。',
    check: 'R3 で <code>show ip bgp</code> に経路があるか、RR で <code>show ip bgp neighbors 10.255.0.3</code> の「Route-Reflector Client」の行を見ます。',
  }, cfg: [['設定例: R2 を RR にする', ['router bgp 65001', ' neighbor 10.255.0.1 route-reflector-client', ' neighbor 10.255.0.3 route-reflector-client']]] });
  after('rt-bgp-peer', 'iBGP のスプリットホライズン', { h: '使用例: 2 つの ISP とつなぐ境界ルータ', fig: useBgp, memo: 'rt-bgp-peer:6', body: {
    need: '本社のインターネットの出口を 2 台のルータと 2 つの ISP にして、どちらかが止まっても通信できるようにします。',
    what: 'BR1 は ISP-A、BR2 は ISP-B と eBGP を張り、BR1 と BR2 はループバックどうしで iBGP を張ります。ISP にはプレフィックスリストで自社のアドレスだけを出し、ISP からはデフォルトルートだけを受けます。',
    result: 'BR1 が受けたデフォルトルートは、NEXT_HOP を BR1 にして BR2 に渡ります。自社の 198.51.100.0/24 は両方の ISP から広告されます。',
    check: 'BR1 で <code>show ip bgp summary</code> の State/PfxRcd 列、<code>show ip bgp neighbors 203.0.113.1 advertised-routes</code> を見ます。',
  }, cfg: [['設定例: BR1', ['router bgp 65001', ' neighbor 203.0.113.1 remote-as 64500', ' neighbor 10.255.255.12 remote-as 65001', ' neighbor 10.255.255.12 update-source Loopback0', ' neighbor 10.255.255.12 next-hop-self', ' address-family ipv4', '  network 198.51.100.0 mask 255.255.255.0', '  neighbor 203.0.113.1 prefix-list OWN-ONLY out', '  neighbor 203.0.113.1 prefix-list DEFAULT-ONLY in']]] });
  // ================================================================ rt-bgp-policy
  // 2 つの ISP とつないだ自社（左）、ISP の雲（中）、相手の AS のルータ（右）
  const twoIsp = (Y, o = {}) => {
    const B1 = [110, Y + 80], B2 = [110, Y + 180], A = [360, Y + 80], B = [360, Y + 180], X = [600, Y + 130];
    let s = zone(40, Y + 40, 150, 186, '自社 AS 65001', 'k');
    s += wire(B1[0] + 30, B1[1], A[0] - 44, A[1]) + wire(B2[0] + 30, B2[1], B[0] - 44, B[1]);
    s += wire(A[0] + 38, A[1], X[0] - 28, X[1] - 9) + wire(B[0] + 38, B[1], X[0] - 28, X[1] + 9);
    s += rtr(B1[0], B1[1], 'BR1') + rtr(B2[0], B2[1], 'BR2') + dev(A[0], A[1], 'cloud', 'ISP-A（AS 64500）') + dev(B[0], B[1], 'cloud', 'ISP-B（AS 64510）') + rtr(X[0], X[1], o.xName || 'AS 64496 のルータ');
    return { s, B1, B2, A, B, X };
  };
  const inOutFig = (() => {
    const H = 300, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① 出ていく通信（自社 → 192.0.2.0/24）: 自社のルータが出口を選ぶ', '② 入ってくる通信（192.0.2.0/24 → 自社）: 相手の AS のルータが入口を選ぶ'] });
    let s = P.s;
    { const g = twoIsp(P.ys[0]); s += g.s;
      s += side(g.B1[0] + 30, g.B1[1], g.A[0] - 44, g.A[1], { off: -14, c: 'b' }) + side(g.A[0] + 38, g.A[1], g.X[0] - 28, g.X[1] - 9, { off: -14, c: 'b' });
      s += t(40, P.ys[0] + 254, ['BR1・BR2 は ISP-A 経由・ISP-B 経由の 2 つの経路を受け、ベストパスの順番で 1 つを選ぶ。', 'LOCAL_PREF などの値は自社のルータで設定するので、出口は自社で決められる。'], { size: 12, lh: 19 }); }
    { const g = twoIsp(P.ys[1]); s += g.s;
      s += side(g.X[0] - 28, g.X[1] - 9, g.A[0] + 38, g.A[1], { off: 14, c: 'b' }) + side(g.A[0] - 44, g.A[1], g.B1[0] + 30, g.B1[1], { off: 14, c: 'b' });
      s += t(40, P.ys[1] + 254, ['198.51.100.0/24 への 2 つの経路から、AS 64496 のルータが自分の設定で選ぶ。自社にできるのは、', '出す経路の AS_PATH を長くする（プリペンド）、MED を付ける、細かいプレフィックスを片方だけに出すこと。'], { size: 12, lh: 19 }); }
    return svg(720, P.ys[1] + H + 8, s, '通信の向きと、経路を選ぶルータ');
  })();

  // ベストパスの順番を 2 経路で比べる
  const bestCmp = (() => {
    const rows = ['Weight（大きい方。Cisco 独自、そのルータだけ）', 'LOCAL_PREF（大きい方）', '自分で出した経路（network・aggregate）', 'AS_PATH の長さ（短い方）', 'ORIGIN（i → e → ? の順）', 'MED（小さい方。同じ AS から受けた経路どうし）', 'eBGP を iBGP より優先', 'NEXT_HOP までの IGP のメトリック（小さい方）', 'ルータ ID の小さい相手'];
    const cases = [
      ['① ポリシーなし: 7 番目で決まる', [['0', '0'], ['100', '100'], ['いいえ', 'いいえ'], ['2', '2'], ['i', 'i'], ['（別の AS）', '（別の AS）'], ['iBGP', 'eBGP']], 6, 'B'],
      ['② BR1 で ISP-A の経路に LOCAL_PREF 200: 2 番目で決まる', [['0', '0'], ['200', '100']], 1, 'A'],
    ];
    const H = 30 + 50 + rows.length * 30 + 12;
    let s = t(20, 18, 'BR2 が持つ 192.0.2.0/24 の 2 つの経路: A = BR1 から iBGP で受けた（ISP-A 経由）、B = ISP-B から eBGP で受けた', { size: 12 }), Y = 34;
    cases.forEach(([head, vals, win, who]) => {
      const P = panels(1, { y: Y, h: H, heads: [head] });
      s += P.s + t(40, Y + 50, '比べる項目（上から順）', { size: 11.5, fill: C.sub }) + t(415, Y + 50, '経路 A', { size: 11.5, anchor: 'middle', fill: C.sub }) + t(535, Y + 50, '経路 B', { size: 11.5, anchor: 'middle', fill: C.sub });
      rows.forEach((r, k) => {
        const y = Y + 60 + k * 30, done = k > win, dec = k === win;
        s += box(40, y, 310, 26, `${k + 1}. ${r}`, { c: dec ? 'b' : 'w', size: 11, align: 'left', ink: done ? C.mute : undefined, bold: dec });
        if (done) { s += t(475, y + 17, '比べない', { size: 11, anchor: 'middle', fill: C.mute }); return; }
        const [a, b] = vals[k];
        s += box(360, y, 110, 26, a, { c: dec && who === 'A' ? 'b' : 'w', size: 11, bold: dec && who === 'A' }) + box(480, y, 110, 26, b, { c: dec && who === 'B' ? 'b' : 'w', size: 11, bold: dec && who === 'B' });
        s += t(600, y + 17, dec ? `${who} に決まる` : '同じ → 次へ', { size: 11.5, fill: dec ? C.blue : C.sub, bold: dec });
      });
      Y += H + 20;
    });
    return svg(720, Y, s, 'ベストパスを上から順に比べる');
  })();

  // LOCAL_PREF が AS の中に伝わる
  const lpProp = (() => {
    const B1 = [200, 160], B2 = [520, 160], CO = [360, 270];
    let s = zone(40, 110, 640, 210, '自社 AS 65001', 'k');
    s += dev(200, 46, 'cloud', 'ISP-A') + dev(520, 46, 'cloud', 'ISP-B');
    s += wire(200, 70, 200, B1[1] - 17) + wire(520, 70, 520, B2[1] - 17);
    s += wire(B1[0] + 30, B1[1], B2[0] - 30, B2[1], { dash: true }) + wire(B1[0] + 16, B1[1] + 38, CO[0] - 20, CO[1] - 14, { dash: true }) + wire(B2[0] - 16, B2[1] + 38, CO[0] + 20, CO[1] - 14, { dash: true });
    s += side(B1[0] + 30, B1[1], B2[0] - 30, B2[1], { off: -14, c: 'b' }) + t(360, B1[1] - 24, 'iBGP: 0.0.0.0/0 LOCAL_PREF 200', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(214, 104, '① route-map で LOCAL_PREF 200', { size: 11.5, fill: C.blue }) + t(534, 104, 'LOCAL_PREF 100（既定）', { size: 11.5, fill: C.sub });
    s += rtr(B1[0], B1[1], 'BR1') + rtr(B2[0], B2[1], 'BR2') + rtr(CO[0], CO[1], 'CORE');
    s += t(480, 236, ['② BR2: BR1 からの 200 と、', '自分の eBGP の 100 を比べて', 'BR1 経由を選ぶ'], { size: 11.5, lh: 17 });
    s += t(80, 250, ['③ CORE も BR1 経由を選ぶ'], { size: 11.5 });
    s += term(20, 340, 680, ['BR2# show ip bgp', '     Network          Next Hop            Metric LocPrf Weight Path', '!*>i  0.0.0.0          10.255.255.11            0    200      0 64500 i', ' *    0.0.0.0          192.0.2.1                0             0 64510 i'], { size: 11 });
    s += t(20, 446, ['LOCAL_PREF は iBGP で AS の中の全ルータに渡るので、全ルータが同じ出口（BR1 → ISP-A）を選ぶ。', 'eBGP の相手（ISP）には渡さない。'], { size: 12, lh: 19 });
    return svg(720, 482, s, 'LOCAL_PREF 200 が AS の中に伝わる流れ');
  })();

  // プリペンドで入口が変わる
  const prepFig = (() => {
    const H = 344, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① プリペンドなし: AS_PATH の長さが同じ', '② BR2 で ISP-B に出す経路に 65001 を 3 回足す'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const g = twoIsp(Y); s += g.s;
      if (i) s += side(g.X[0] - 28, g.X[1] - 9, g.A[0] + 38, g.A[1], { off: 14, c: 'b' }) + side(g.A[0] - 44, g.A[1], g.B1[0] + 30, g.B1[1], { off: 14, c: 'b' });
      s += box(40, Y + 262, 310, 28, 'ISP-A 経由: 64500 65001（長さ 2）', { c: i ? 'b' : 'w', size: 11.5, bold: !!i });
      s += box(370, Y + 262, 310, 28, i ? 'ISP-B 経由: 64510 65001 65001 65001 65001（長さ 5）' : 'ISP-B 経由: 64510 65001（長さ 2）', { c: 'w', size: 11.5 });
      s += t(40, Y + 318, i ? 'AS 64496 のルータは短い ISP-A 経由を選ぶ。入ってくる通信は ISP-A から入る。' : 'AS 64496 のルータは、ORIGIN・MED・ルータ ID などの後の項目で選ぶ。どちらから入るかは自社で決まらない。', { size: 12, fill: i ? C.blue : C.ink });
      s += t(40, Y + 254, 'AS 64496 のルータが受け取る 198.51.100.0/24 の AS_PATH', { size: 11.5, fill: C.sub });
    });
    return svg(720, P.ys[1] + H + 8, s, 'AS 64496 から見た AS_PATH');
  })();

  // 経路リーク
  const leakFig = (() => {
    const H = 250, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① BR2 で ISP-B に出す経路を絞っていないとき', '② BR2 で prefix-list OWN-ONLY out（自社の 198.51.100.0/24 だけ）'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const y = Y + 110, A = [80, y], B1 = [260, y], B2 = [460, y], B = [640, y];
      s += wire(A[0] + 38, y, B1[0] - 30, y) + wire(B1[0] + 30, y, B2[0] - 30, y, { dash: true }) + wire(B2[0] + 30, y, B[0] - 44, y);
      s += side(A[0] + 38, y, B1[0] - 30, y, { off: -14, c: 'b' }) + side(B1[0] + 30, y, B2[0] - 30, y, { off: -14, c: 'b' });
      s += t(170, y - 30, '192.0.2.0/24', { size: 11, anchor: 'middle', fill: C.sub }) + t(360, y - 30, '192.0.2.0/24', { size: 11, anchor: 'middle', fill: C.sub });
      if (i) {
        s += side(B2[0] + 30, y, B[0] - 44, y, { off: -14, c: 'r', ng: true, trim: [10, 40] }) + t(550, y - 50, '192.0.2.0/24 は出さない', { size: 11, anchor: 'middle', fill: C.red });
        s += side(B2[0] + 30, y, B[0] - 44, y, { off: 16, c: 'b' }) + t(550, y + 40, '198.51.100.0/24 だけ', { size: 11, anchor: 'middle', fill: C.blue });
      } else {
        s += side(B2[0] + 30, y, B[0] - 44, y, { off: -14, c: 'r' }) + t(550, y - 30, '192.0.2.0/24', { size: 11, anchor: 'middle', fill: C.red });
        s += side(B[0] - 44, y, B2[0] + 30, y, { off: -16, c: 'r' }) + side(B2[0] - 30, y, B1[0] + 30, y, { off: -16, c: 'r' }) + side(B1[0] - 30, y, A[0] + 38, y, { off: -16, c: 'r' });
        s += t(360, y + 62, 'ISP-B の利用者から 192.0.2.0/24 への通信が、自社の回線を通る', { size: 11.5, anchor: 'middle', fill: C.red });
      }
      s += dev(A[0], y, 'cloud', 'ISP-A') + rtr(B1[0], y, 'BR1') + rtr(B2[0], y, 'BR2') + dev(B[0], y, 'cloud', 'ISP-B');
      s += t(40, Y + 220, i ? 'ISP から受けた経路は、ほかの ISP に出さない。受ける側もプレフィックスリストで必要な経路だけにする。' : '自社が ISP-A と ISP-B の間を中継する AS（トランジット）になり、自社の回線の帯域を使われる。', { size: 12, fill: i ? C.ink : C.red });
    });
    return svg(720, P.ys[1] + H + 8, s, 'ISP-A から受けた経路を ISP-B に出すと');
  })();

  // 使用例: ISP-A を主、ISP-B を予備
  const usePol = (() => {
    const B1 = [200, 180], B2 = [520, 180];
    let s = zone(60, 130, 600, 110, '自社 AS 65001', 'k');
    s += dev(200, 50, 'cloud', 'ISP-A（主）') + dev(520, 50, 'cloud', 'ISP-B（予備）');
    s += wire(200, 76, 200, B1[1] - 17) + wire(520, 76, 520, B2[1] - 17) + wire(B1[0] + 30, B1[1], B2[0] - 30, B2[1], { dash: true, label: 'iBGP', ly: -8 });
    s += side(200, 76, 200, B1[1] - 17, { off: -16, c: 'b' }) + side(200, B1[1] - 17, 200, 76, { off: -16, c: 'b' });
    s += t(228, 112, '出る・入る通信とも ISP-A', { size: 11.5, fill: C.blue }) + t(548, 112, 'ISP-A が止まったときだけ', { size: 11.5, fill: C.sub });
    s += rtr(B1[0], B1[1], 'BR1', 'LOCAL_PREF 200（受信）') + rtr(B2[0], B2[1], 'BR2', 'プリペンド 3 回（送信）');
    s += term(20, 262, 680, ['BR2# show ip bgp', '     Network          Next Hop            Metric LocPrf Weight Path', '!*>i  0.0.0.0          10.255.255.11            0    200      0 64500 i', ' *    0.0.0.0          192.0.2.1                0             0 64510 i',
      'BR2# show ip bgp neighbors 192.0.2.1 advertised-routes', '     Network          Next Hop            Metric LocPrf Weight Path', ' *>  198.51.100.0     0.0.0.0                  0         32768 65001 65001 65001 i'], { size: 11 });
    s += t(20, 424, 'ISP-A の回線が切れると BR1 の経路が消え、BR2 の ISP-B 経由がベストになる。入ってくる通信も ISP-B 経由だけになる。', { size: 12 });
    return svg(720, 442, s, 'ISP-A を主、ISP-B を予備にした構成');
  })();

  { const S = L('rt-bgp-policy');
    S.lead = 'BGP のポリシーは、同じ宛先に複数の経路があるときにどれを使うか（ベストパス）と、どの経路を受け取り・出すかを、属性とフィルタで決める設定です。'
      + '<ul class="lead-pts"><li>ベストパスは Weight → LOCAL_PREF → AS_PATH の長さ → … の順に比べ、差がついた項目で決まります。</li><li>出ていく通信の出口は、自社のルータで LOCAL_PREF を変えて決めます。LOCAL_PREF は iBGP で AS の中に伝わります。</li><li>入ってくる通信の入口は相手の AS が選ぶので、AS_PATH のプリペンドや MED で働きかけることしかできません。</li><li>ISP から受けた経路を別の ISP に出さないよう、出す経路はプレフィックスリストで自社のアドレスだけにします。</li><li>ポリシーを変えたら <code>clear ip bgp 相手 soft</code> で経路を出し直します。</li></ul>';
    S.secs = S.secs.filter(x => x.h !== '出ていく通信と入ってくる通信');
    const f = S.secs.find(x => x.h === 'フィルタ'); f.fig = leakFig; f.memo = 'rt-bgp-policy:5'; f.body = NW.body4({
      need: '2 つの ISP とつなぐと、BR1 が ISP-A から受けた経路は iBGP で BR2 に届きます。BR2 が出す経路を絞らないと、それを ISP-B にも出します。',
      what: 'ISP-B は自社を経由して 192.0.2.0/24 に届くと判断し、ISP-B の利用者の通信が自社の回線を通ります（経路リーク）。出す経路をプレフィックスリストで自社のプレフィックスだけにして防ぎます。',
      result: 'フィルタがあると、ISP-B には 198.51.100.0/24 だけが出ます。受ける側も、受け取る経路をプレフィックスリストと maximum-prefix で決めておきます。',
      check: 'BR2 で <code>show ip bgp neighbors 192.0.2.1 advertised-routes</code> に自社のプレフィックスだけが出ているかを見ます。',
    }, 'rt-bgp-policy フィルタ'); }
  NW.addLearnIntro({ 'rt-bgp-policy': [{ h: 'BGP のポリシーとは', fig: inOutFig, memo: 'rt-bgp-policy:1', body: {
    need: '2 つの ISP とつなぐと、同じ宛先への経路が 2 つになります。どちらを使うかを決めないと、ベストパスの後ろの方の項目で決まり、出口と入口が意図しない ISP になります。',
    what: '出ていく通信は自社のルータがベストパスで出口を選ぶので、受け取った経路の LOCAL_PREF を変えて決めます。入ってくる通信は相手の AS のルータが選ぶので、自社が出す経路の AS_PATH や MED を変えて働きかけます。',
    result: '出口は自社の設定どおりになります。入口は相手の設定次第なので、プリペンドしても全部の通信が切り替わるとは限りません。',
    check: '<code>show ip bgp</code> の行頭の &gt;（ベスト）と LocPrf・Path 列、外から入る通信は ISP 側の Looking Glass やトラフィックの量で確かめます。',
  } }] });
  append('rt-bgp-policy', 'ベストパスの選び方', [{ fig: bestCmp, memo: 'rt-bgp-policy:2', body: {
    need: '属性の順番の一覧だけでは、実際の 2 つの経路でどの項目で決まったのかが分かりません。',
    what: 'ルータは同じプレフィックスの経路を上の項目から比べ、差がついた項目で 1 つに決めます。値が同じなら次の項目に進みます。',
    result: 'ポリシーがないと、BR2 は 7 番目の「eBGP を優先」で自分の ISP-B を選びます。BR1 で LOCAL_PREF 200 を付けると、2 番目で BR1 経由に決まります。',
    check: '<code>show ip bgp 192.0.2.0</code> で経路ごとの localpref・weight・AS_PATH と「best」の表示を見ます。',
  } }]);
  after('rt-bgp-policy', 'ベストパスの選び方', { h: 'LOCAL_PREF が AS の中に伝わる', fig: lpProp, memo: 'rt-bgp-policy:3', body: {
    need: '出口を ISP-A にするには、BR1 だけでなく BR2 や CORE も ISP-A 経由を選ぶ必要があります。',
    what: 'BR1 で ISP-A から受けた経路に LOCAL_PREF 200 を付けると、iBGP で AS の中の全ルータに 200 のまま渡ります。BR2 は BR1 からの 200 と、自分が ISP-B から受けた 100 を比べます。',
    result: 'AS の中の全ルータが BR1 → ISP-A を選びます。BR2 の ISP-B 経由の経路は、BR1 の経路が消えたときに使われます。',
    check: 'BR2 で <code>show ip bgp</code> の LocPrf 列と行頭の &gt;、CORE で <code>show ip route 0.0.0.0</code> の via を見ます。',
  }, cfg: [['設定例: BR1', ['route-map FROM-ISP-A permit 10', ' set local-preference 200', 'router bgp 65001', ' address-family ipv4', '  neighbor 203.0.113.1 route-map FROM-ISP-A in']]] });
  after('rt-bgp-policy', 'LOCAL_PREF が AS の中に伝わる', { h: 'AS_PATH プリペンドで入口を寄せる', fig: prepFig, memo: 'rt-bgp-policy:4', body: {
    need: '入ってくる通信は相手の AS のルータが選ぶので、LOCAL_PREF では変えられません。',
    what: '予備にしたい ISP-B に出す経路の AS_PATH に、自分の AS 番号を余分に足します（プリペンド）。相手の AS のルータから見ると、ISP-B 経由の AS_PATH が長くなります。',
    result: 'AS_PATH の長さで選ぶ AS は ISP-A 経由を選びます。相手が LOCAL_PREF で ISP-B を優先していると、プリペンドしても変わりません。',
    check: 'BR2 で <code>show ip bgp neighbors 192.0.2.1 advertised-routes</code> の Path 列（65001 65001 65001 i）を見ます。',
  }, cfg: [['設定例: BR2', ['route-map TO-ISP-B permit 10', ' match ip address prefix-list OWN-ONLY', ' set as-path prepend 65001 65001 65001', 'router bgp 65001', ' address-family ipv4', '  neighbor 192.0.2.1 route-map TO-ISP-B out']]] });
  after('rt-bgp-policy', 'フィルタ', { h: '使用例: ISP-A を主、ISP-B を予備にする', fig: usePol, memo: 'rt-bgp-policy:6', body: {
    need: '2 つの ISP のうち ISP-A を主、ISP-B を予備にして、平常時は出る通信も入る通信も ISP-A を通します。',
    what: 'BR1 で ISP-A から受けた経路に LOCAL_PREF 200、BR2 で ISP-B に出す経路に 65001 を 3 回プリペンドします。両方の ISP に出す経路は OWN-ONLY で自社のアドレスだけにします。',
    result: '平常時は両方向とも ISP-A を通ります。ISP-A の回線が切れると、BR1 の経路が消えて両方向とも ISP-B に切り替わります。',
    check: 'BR2 で <code>show ip bgp</code>（*&gt;i が BR1 経由）と <code>show ip bgp neighbors 192.0.2.1 advertised-routes</code> の Path 列を見ます。',
  } });
  // ================================================================ rt-redist
  // 再配布とは: BGP の経路が OSPF の E2 として社内に広がる
  const rdWhat = (() => {
    const y = 110, X = [80, 260, 460, 640];
    let s = zone(195, 34, 505, 136, 'OSPF（社内）', 'k');
    s += wire(X[0] + 38, y, X[1] - 30, y) + wire(X[1] + 30, y, X[2] - 30, y) + wire(X[2] + 30, y, X[3] - 30, y);
    s += side(X[0] + 38, y, X[1] - 30, y, { off: -14, c: 'b' }) + side(X[1] + 30, y, X[2] - 30, y, { off: -14, c: 'b' }) + side(X[2] + 30, y, X[3] - 30, y, { off: -14, c: 'b' });
    s += num(150, 76, 1) + t(163, 80, 'BGP', { size: 11.5, fill: C.blue }) + num(320, 76, 2) + t(333, 80, 'Type 5（E2）', { size: 11.5, fill: C.blue }) + num(520, 76, 3) + t(533, 80, 'Type 5', { size: 11.5, fill: C.blue });
    s += dev(X[0], y, 'cloud', 'クラウド', { sub: 'AS 64512' }) + rtr(X[1], y, 'BR', 'ASBR') + rtr(X[2], y, 'CORE') + rtr(X[3], y, 'R2');
    s += t(20, 200, '① BR が BGP で 172.16.0.0/16 を受け、経路表に B の経路として入る', { size: 12 }) + term(40, 210, 640, ['BR# show ip route 172.16.0.0', 'B     172.16.0.0/16 [20/0] via 169.254.0.1, 00:12:40'], { size: 11 });
    s += t(20, 278, '② BR の redistribute bgp 65001 subnets で、Type 5 の LSA（メトリック 20、E2）にして OSPF に出す', { size: 12 }) + term(40, 288, 640, ['BR# show ip ospf database external 172.16.0.0', '  Link State ID: 172.16.0.0 (External Network Number )', '  Metric Type: 2 (Larger than any link state path)   Metric: 20'], { size: 11 });
    s += t(20, 374, '③ 社内のルータには O E2 として入る（E2 は社内のコストを足さないので、どこでも 20）', { size: 12 }) + term(40, 384, 640, ['R2# show ip route ospf', 'O E2  172.16.0.0/16 [110/20] via 10.0.23.1, 00:12:38, GigabitEthernet0/1'], { size: 11 });
    return svg(720, 438, s, 'BGP の経路を OSPF に再配布する流れ');
  })();

  // RIB に入っていない経路は再配布されない
  const rdRib = (() => {
    let s = box(20, 60, 230, 34, 'BGP: 172.16.0.0/16（AD 20）', { c: 'w', size: 11.5 }) + box(20, 110, 230, 34, 'スタティック: 172.16.0.0/16（AD 1）', { c: 'b', size: 11.5, bold: true });
    s += t(20, 46, 'BR が知っている経路', { size: 11.5, fill: C.sub });
    s += arrow(254, 102, 300, 102, { c: 'k' }) + term(306, 60, 394, ['BR# show ip route 172.16.0.0', 'S     172.16.0.0/16 [1/0] via 169.254.0.1', '（BGP の経路は AD が大きいので入らない）'], { size: 11 });
    s += t(20, 186, 'redistribute bgp 65001 subnets が取り込むのは、経路表にある B の経路だけ', { size: 12, bold: true });
    s += box(20, 200, 230, 34, 'redistribute bgp', { c: 'w', size: 11.5 }) + arrow(254, 217, 290, 217, { c: 'r' }) + ng(304, 223) + t(330, 222, '172.16.0.0/16 は OSPF に入らない', { size: 12, fill: C.red });
    s += box(20, 250, 230, 34, 'redistribute static', { c: 'w', size: 11.5 }) + arrow(254, 267, 320, 267, { c: 'b' }) + t(330, 272, '172.16.0.0/16 が OSPF に入る（スタティックとして）', { size: 12, fill: C.blue });
    s += t(20, 316, ['show ip bgp には 172.16.0.0/16 があり、> も付いているのに、OSPF には出ない。', '経路表で、どのプロトコルの経路として入っているかを先に確かめる。'], { size: 12, lh: 19 });
    return svg(720, 350, s, '経路表を通して再配布される');
  })();

  // 相互再配布で経路が戻る
  const rdLoop = (() => {
    const H = 270, heads = ['① BR1: RIP の 10.9.0.0/16 を OSPF に再配布する', '② BR2: RIP（AD 120）と OSPF E2（AD 110）の両方で知り、OSPF の経路を使う', '③ BR2: OSPF → RIP の再配布で、10.9.0.0/16 を RIP 側に出し直す'];
    const P = panels(3, { dir: 'v', h: H, heads });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const R9 = [110, Y + 120], B1 = [360, Y + 72], B2 = [360, Y + 172], CO = [600, Y + 120];
      s += zone(30, Y + 40, 280, 176, 'RIP（古い拠点網）', 'k') + zone(410, Y + 40, 280, 176, 'OSPF（本社）', 'k');
      s += wire(R9[0] + 28, R9[1] - 10, B1[0] - 30, B1[1] + 6) + wire(R9[0] + 28, R9[1] + 10, B2[0] - 30, B2[1] - 6) + wire(B1[0] + 28, B1[1] + 8, CO[0] - 28, CO[1] - 10) + wire(B2[0] + 28, B2[1] - 8, CO[0] - 28, CO[1] + 10);
      if (i === 0) s += side(B1[0] + 28, B1[1] + 8, CO[0] - 28, CO[1] - 10, { off: -14, c: 'b' }) + t(640, Y + 84, 'Type 5（E2）', { size: 11.5, anchor: 'middle', fill: C.blue });
      if (i === 1) { s += side(CO[0] - 28, CO[1] + 10, B2[0] + 28, B2[1] - 8, { off: -14, c: 'b' }) + t(470, Y + 192, 'Type 5（E2）', { size: 11.5, fill: C.blue });
        s += side(B2[0] + 28, B2[1] - 8, CO[0] - 28, CO[1] + 10, { off: -14, c: 'r' }) + side(CO[0] - 28, CO[1] - 10, B1[0] + 28, B1[1] + 8, { off: 14, c: 'r' }); }
      if (i === 2) s += side(B2[0] - 30, B2[1] - 6, R9[0] + 28, R9[1] + 10, { off: -14, c: 'r' }) + t(140, Y + 196, 'RIP: 10.9.0.0/16（BR2 から）', { size: 11.5, fill: C.red });
      s += rtr(R9[0], R9[1], 'R9', '10.9.0.0/16') + rtr(B1[0], B1[1], 'BR1') + rtr(B2[0], B2[1], 'BR2') + rtr(CO[0], CO[1], 'CORE');
      s += t(40, Y + 244, ['RIP の経路が OSPF の全ルータに届く。BR2 にも Type 5 が届く。', 'BR2 は 10.9.0.0/16 宛を R9 に直接送らず、CORE → BR1 経由で送る（遠回り）。', 'RIP のルータに BR2 経由の 10.9.0.0/16 が届く。経路が消えるときに BR1・BR2 の間でループする。'][i], { size: 12, fill: i ? C.red : C.ink });
    });
    return svg(720, P.ys[2] + H + 8, s, '2 台で相互に再配布したとき');
  })();

  // タグで戻りを止める
  const rdTag = (() => {
    const R9 = [110, 130], B1 = [360, 82], B2 = [360, 182], CO = [600, 130];
    let s = zone(30, 50, 280, 176, 'RIP', 'k') + zone(410, 50, 280, 176, 'OSPF', 'k');
    s += wire(R9[0] + 28, R9[1] - 10, B1[0] - 30, B1[1] + 6) + wire(R9[0] + 28, R9[1] + 10, B2[0] - 30, B2[1] - 6) + wire(B1[0] + 28, B1[1] + 8, CO[0] - 28, CO[1] - 10) + wire(B2[0] + 28, B2[1] - 8, CO[0] - 28, CO[1] + 10);
    s += side(B1[0] + 28, B1[1] + 8, CO[0] - 28, CO[1] - 10, { off: -14, c: 'b' }) + side(CO[0] - 28, CO[1] + 10, B2[0] + 28, B2[1] - 8, { off: -14, c: 'b' });
    s += side(B2[0] - 30, B2[1] - 6, R9[0] + 28, R9[1] + 10, { off: -14, c: 'r', ng: true, trim: [10, 120] });
    s += rtr(R9[0], R9[1], 'R9', '10.9.0.0/16') + rtr(B1[0], B1[1], 'BR1') + rtr(B2[0], B2[1], 'BR2') + rtr(CO[0], CO[1], 'CORE');
    s += t(420, 34, '① BR1: RIP → OSPF で tag 120 を付ける', { size: 11.5, fill: C.blue }) + t(20, 254, '② BR2: OSPF → RIP で tag 120 の経路を deny するので、RIP に戻らない', { size: 12, fill: C.red });
    s += term(20, 270, 680, ['BR2# show ip route 10.9.0.0', 'Routing entry for 10.9.0.0/16', '  Known via "ospf 1", distance 110, metric 20', '!  Tag 120, type extern 2, forward metric 10'], { size: 11 });
    s += t(20, 380, ['BR2 が 10.9.0.0/16 を R9 に直接送るには、さらに BR2 で OSPF の外部経路の AD を', 'RIP より大きくする（distance ospf external 130）。'], { size: 12, lh: 19 });
    return svg(720, 416, s, 'tag 120 の経路を戻さない');
  })();

  // 使用例
  const useRd = (() => {
    const BR = [200, 110], CO = [400, 110], R2 = [600, 110], BS = [400, 230];
    let s = zone(150, 40, 550, 128, 'OSPF（社内）', 'k');
    s += dev(70, 110, 'cloud', 'ISP', { sub: 'BGP: 0.0.0.0/0' }) + wire(108, 110, BR[0] - 30, 110) + wire(BR[0] + 30, 110, CO[0] - 30, 110) + wire(CO[0] + 30, 110, R2[0] - 30, 110) + wire(CO[0], CO[1] + 54, BS[0], BS[1] - 17);
    s += rtr(BR[0], BR[1], 'BR', 'default-information') + rtr(CO[0], CO[1], 'CORE', 'redistribute static') + rtr(R2[0], R2[1], 'R2') + rtr(BS[0], BS[1], '拠点（スタティック）', '10.9.0.0/16');
    s += t(410, 186, 'CORE: ip route 10.9.0.0 255.255.0.0 10.0.9.2', { size: 11, fill: C.sub });
    s += term(20, 290, 680, ['R2# show ip route ospf', 'O*E2  0.0.0.0/0 [110/1] via 10.0.23.1, 00:20:11, GigabitEthernet0/1', 'O E2  10.9.0.0/16 [110/20] via 10.0.23.1, 00:20:11, GigabitEthernet0/1', 'R2# show ip route 10.9.0.0 | include Tag', '  Tag 100, type extern 2, forward metric 1'], { size: 11 });
    s += t(20, 414, ['デフォルトルートは BR が BGP で受けている間だけ OSPF に出る（default-information originate）。', 'route-map STATIC-TO-OSPF の prefix-list に一致しないスタティックは OSPF に入らない。'], { size: 12, lh: 19 });
    return svg(720, 452, s, 'ISP のデフォルトルートと拠点のスタティックを OSPF に入れる');
  })();

  { const S = L('rt-redist');
    S.lead = '再配布は、あるルーティングプロトコル（またはスタティック・直結）で経路表に入った経路を、別のルーティングプロトコルの経路として広告する機能です。'
      + '<ul class="lead-pts"><li>BGP で受けたクラウドの経路や、拠点へのスタティックを社内の OSPF に入れるときに使います。OSPF では外部経路（Type 5、E2）になります。</li><li>取り込まれるのは、経路表にそのプロトコルの経路として入っているものだけです。</li><li>メトリックの単位がプロトコルごとに違うので、再配布するときに値を決めます（OSPF の既定は 20）。</li><li>2 か所で相互に再配布すると、経路が元のプロトコルに戻って遠回りやループになります。tag と route-map で戻りを止めます。</li></ul>'; }
  NW.addLearnIntro({ 'rt-redist': [{ h: '再配布とは', fig: rdWhat, memo: 'rt-redist:1', body: {
    need: 'BGP で受けたクラウドの経路は BR だけが知っています。社内の OSPF のルータは、そのままではクラウド宛の経路を持ちません。',
    what: 'BR で redistribute bgp を設定すると、BR の経路表にある B の経路を、OSPF の外部経路（Type 5 の LSA）として社内に広告します。network 文は自分の IF のサブネットを広告するもので、他のプロトコルの経路は広告しません。',
    result: '社内のルータに O E2 172.16.0.0/16 が入り、BR に向けて転送します。E2 は社内のコストを足さないので、メトリックはどのルータでも 20 です。',
    check: 'BR で <code>show ip ospf database external</code> の Link State ID と Metric Type、社内のルータで <code>show ip route ospf</code> の O E2 の行を見ます。',
  } }] });
  after('rt-redist', '再配布', { h: '経路表にない経路は再配布されない', fig: rdRib, memo: 'rt-redist:2', body: {
    need: 'BGP で受けた経路を redistribute bgp で OSPF に入れたのに、一部の経路が OSPF に出ないことがあります。',
    what: '再配布は BGP テーブルや LSDB からではなく、経路表から取り込みます。同じプレフィックスを AD の小さいスタティックでも知っていると、経路表には S の経路が入り、B の経路は経路表にありません。',
    result: 'redistribute bgp ではその経路は OSPF に出ません。スタティックとして出したいなら redistribute static を使い、BGP の経路として出したいならスタティックを消します。',
    check: 'BR で <code>show ip route 172.16.0.0</code> の先頭のコード（S / B）、<code>show ip ospf database external 172.16.0.0</code> に LSA があるかを見ます。',
  } });
  append('rt-redist', '相互再配布のループ', [{ fig: rdLoop, memo: 'rt-redist:3', body: {
    need: 'RIP と OSPF の境界にルータを 2 台置き、両方で相互に再配布すると、一方が OSPF に入れた経路を、もう一方が RIP に戻します。',
    what: 'BR2 は 10.9.0.0/16 を RIP（AD 120）と OSPF E2（AD 110）の両方で知り、AD の小さい OSPF の経路を経路表に入れます。経路表にある OSPF の経路は、OSPF → RIP の再配布で RIP に出ます。',
    result: 'BR2 から R9 への通信が BR1 経由の遠回りになり、RIP 側にも BR2 経由の経路が出ます。元の経路が消えるときに BR1・BR2 の間でループし、TTL が 0 になるまで転送されます。',
    check: 'BR2 で <code>show ip route 10.9.0.0</code> の Known via の行（ospf か rip か）、<code>traceroute 10.9.0.1</code> で BR1 を通っていないかを見ます。',
  } }]);
  append('rt-redist', 'route-map で絞る', [{ fig: rdTag, memo: 'rt-redist:4', body: {
    need: '相互再配布では、自分の境界ルータが入れた経路を、もう一方の境界ルータが元のプロトコルに戻さないようにする必要があります。',
    what: 'BR1 で RIP → OSPF の再配布のときに tag 120 を付けます。tag は OSPF の外部経路に入ったまま運ばれ、BR2 の OSPF → RIP の route-map で match tag 120 を deny にします。',
    result: 'RIP から来た経路は RIP に戻りません。BR2 が R9 へ直接送るようにするには、OSPF の外部経路の AD を RIP より大きくします。',
    check: 'BR2 で <code>show ip route 10.9.0.0</code> の Tag の行、<code>show ip rip database</code> に 10.9.0.0/16 が BR2 から出ていないかを見ます。',
  }, cfg: [['設定例: BR1・BR2 の両方', ['route-map RIP-TO-OSPF permit 10', ' set tag 120', 'route-map OSPF-TO-RIP deny 10', ' match tag 120', 'route-map OSPF-TO-RIP permit 20', 'router ospf 1', ' redistribute rip subnets route-map RIP-TO-OSPF', 'router rip', ' redistribute ospf 1 metric 2 route-map OSPF-TO-RIP']]] }]);
  after('rt-redist', 'route-map で絞る', { h: '使用例: ISP のデフォルトルートと拠点のスタティック', fig: useRd, memo: 'rt-redist:5', body: {
    need: '社内の OSPF のルータに、インターネットへのデフォルトルートと、スタティックでつないでいる拠点（10.9.0.0/16）の経路を持たせます。',
    what: 'BR で default-information originate を設定し、BGP で受けたデフォルトルートを OSPF に出します。CORE ではスタティックを route-map で 10.9.0.0/16 だけに絞り、tag 100 を付けて再配布します。',
    result: '社内のルータに O*E2 0.0.0.0/0 と O E2 10.9.0.0/16（tag 100）が入ります。route-map に一致しないスタティックは OSPF に入りません。',
    check: 'R2 で <code>show ip route ospf</code> と <code>show ip route 10.9.0.0</code> の Tag の行、CORE で <code>show ip ospf database external</code> を見ます。',
  }, cfg: [['設定例: BR', ['router ospf 1', ' default-information originate']], ['設定例: CORE', ['ip prefix-list STATIC-SITES permit 10.9.0.0/16', 'route-map STATIC-TO-OSPF permit 10', ' match ip address prefix-list STATIC-SITES', ' set tag 100', 'router ospf 1', ' redistribute static subnets route-map STATIC-TO-OSPF']]] });
  // ================================================================ rt-pbr
  // 拠点ルータ R1、上に閉域網、下にインターネット回線、左に端末（Y はコマの上端）
  const pbrTopo = (Y, o = {}) => {
    const R = [300, Y + 125], A = [590, Y + 72], B = [590, Y + 178];
    let s = '';
    (o.pcs || [['ゲスト PC', '10.1.50.5', Y + 125]]).forEach(([n, ip, py]) => { s += wire(104, py + (py < R[1] ? 4 : py > R[1] ? -4 : 0), R[0] - 30, R[1] + (py < R[1] ? -8 : py > R[1] ? 8 : 0)) + dev(80, py, 'pc', n, { sub: ip }); });
    s += wire(R[0] + 28, R[1] - 8, A[0] - 44, A[1] + 4, o.aBad ? { c: 'r', dash: true } : {}) + wire(R[0] + 28, R[1] + 8, B[0] - 44, B[1] - 4, o.bBad ? { c: 'r', dash: true } : {});
    s += rtr(R[0], R[1], 'R1') + dev(A[0], A[1], 'cloud', '閉域網（本社へ）') + dev(B[0], B[1], 'cloud', 'インターネット回線');
    return { s, R, A, B };
  };
  const toA = (g, c) => side(g.R[0] + 28, g.R[1] - 8, g.A[0] - 44, g.A[1] + 4, { off: -14, c });
  const toB = (g, c) => side(g.R[0] + 28, g.R[1] + 8, g.B[0] - 44, g.B[1] - 4, { off: 14, c });

  const pbrWhat = (() => {
    const g = pbrTopo(0, { pcs: [['社員 PC', '10.1.10.5', 60], ['ゲスト PC', '10.1.50.5', 190]] });
    let s = g.s;
    s += side(104, 64, g.R[0] - 30, g.R[1] - 8, { off: -14, c: 'k' }) + toA(g, 'k');
    s += side(104, 186, g.R[0] - 30, g.R[1] + 8, { off: 14, c: 'b' }) + toB(g, 'b');
    s += t(330, 40, '経路表どおり（0.0.0.0/0 → 閉域網）', { size: 11.5, fill: C.sub }) + t(330, 242, 'PBR: 送信元 10.1.50.0/24 → 203.0.113.1', { size: 11.5, fill: C.blue });
    s += t(20, 282, ['どちらの PC も宛先は同じ 198.51.100.10。経路表は宛先しか見ないので、両方とも閉域網に出る。', 'R1 の Vlan50 に PBR を付けると、送信元がゲストの VLAN の通信だけをインターネット回線に出す。'], { size: 12, lh: 19 });
    return svg(720, 322, s, '同じ宛先でも、送信元で出口を変える');
  })();

  // route-map の評価順
  const pbrOrder = (() => {
    const L0 = 40, LW = 300, RX = 410, RW = 280, rows = [
      [['① Vlan50 でパケットを受信', '（ip policy route-map PBR-GUEST）'], null],
      ['② seq 10 permit: match ip address GUEST', ['set ip next-hop 203.0.113.1 で転送', '（経路表は見ない）'], 'b'],
      ['③ seq 20 deny: match ip address OFFICE', '経路表で転送（PBR しない）', 'k'],
      ['④ どの seq にも一致しない', '経路表で転送（PBR しない）', 'k'],
    ];
    let s = '';
    rows.forEach(([l, r, c], i) => {
      const y = 20 + i * 80;
      s += box(L0, y, LW, 40, l, { c: i ? 'w' : 'b', size: 11.5, bold: !i });
      if (i < rows.length - 1) s += arrow(L0 + LW / 2, y + 40, L0 + LW / 2, y + 80, { c: 'k' }) + (i ? t(L0 + LW / 2 + 8, y + 64, '一致しない', { size: 11, fill: C.sub }) : '');
      if (r) s += arrow(L0 + LW, y + 20, RX - 4, y + 20, { c: c === 'b' ? 'b' : 'k' }) + (i < 3 ? t((L0 + LW + RX) / 2, y + 12, '一致', { size: 11, anchor: 'middle', fill: C.sub }) : '') + box(RX, y, RW, 40, r, { c: c === 'b' ? 'b' : 'w', size: 11.5, bold: c === 'b' });
    });
    s += t(20, 356, ['ACL の deny に当たった通信は「一致しない」になり、次の seq に進む。', 'route-map の deny の seq に一致した通信と、最後まで一致しなかった通信は、通常の経路表で転送される（破棄されない）。'], { size: 12, lh: 19 });
    return svg(720, 396, s, 'PBR の route-map を上から評価する');
  })();

  // next-hop と default next-hop
  const pbrNh = (() => {
    const H = 280, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① set ip next-hop 203.0.113.1', '② set ip default next-hop 203.0.113.1'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const g = pbrTopo(Y + 10); s += g.s;
      s += side(104, Y + 135, g.R[0] - 30, Y + 135, { off: -14, c: 'b' });
      if (i) s += toA(g, 'b') + toB(g, 'k'); else s += toB(g, 'b');
      s += t(40, Y + 240, i ? ['宛先 10.2.0.5 は経路表に 10.0.0.0/8 があるので、経路表どおり閉域網（青）。', '宛先 198.51.100.10 はデフォルトルートしかないので、PBR でインターネット回線（灰）。']
        : ['宛先 10.2.0.5 も 198.51.100.10 も、経路表を見ずにインターネット回線に出る。', 'R1 の経路表: O 10.0.0.0/8 via 閉域網、S* 0.0.0.0/0 via 閉域網'], { size: 12, lh: 19 });
    });
    return svg(720, P.ys[1] + H + 8, s, 'ゲスト PC から 2 つの宛先へ');
  })();

  // 往路だけに効く PBR と FW
  const pbrAsym = (() => {
    const PC = [60, 150], R1 = [200, 150], R2 = [540, 150], SV = [660, 150], FW = [370, 226];
    let s = wire(PC[0] + 24, PC[1], R1[0] - 30, R1[1]) + wire(R2[0] + 30, R2[1], SV[0] - 20, SV[1]);
    s += wire(R1[0] + 26, R1[1] - 9, R2[0] - 26, R2[1] - 9, { via: [[260, 80], [480, 80]] });
    s += wire(R1[0] + 26, R1[1] + 9, FW[0] - 20, FW[1], { via: [[260, 226]] }) + wire(FW[0] + 20, FW[1], R2[0] - 26, R2[1] + 9, { via: [[480, 226]] });
    s += t(370, 72, '回線 A', { size: 11.5, anchor: 'middle' }) + side(280, 80, 460, 80, { off: 14, c: 'b' }) + t(370, 112, 'SYN（R1 の PBR で回線 A へ）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(476, 226, 424, 226, { off: 14, c: 'r', ng: true, trim: [4, 4] }) + t(500, 290, 'SYN-ACK（R2 の経路表で回線 B へ）', { size: 11.5, anchor: 'middle', fill: C.red });
    s += dev(PC[0], PC[1], 'pc', 'PC', { sub: '10.1.10.5' }) + rtr(R1[0], R1[1], 'R1') + rtr(R2[0], R2[1], 'R2') + dev(SV[0], SV[1], 'server', 'サーバ', { sub: '10.2.0.10' }) + dev(FW[0], FW[1], 'fw', 'FW');
    s += t(300, 246, '回線 B', { size: 11.5, anchor: 'middle' });
    s += term(20, 306, 680, ['FW# show logging | include 106015', '%ASA-6-106015: Deny TCP (no connection) from 10.2.0.10/443 to 10.1.10.5/51234', '               flags SYN ACK on interface outside'], { size: 11 });
    s += t(20, 396, ['PBR は R1 で受けた往路にだけ効く。戻りは R2 の経路表で決まるので回線 B を通り、', 'FW は SYN を見ていないので SYN-ACK を破棄する。戻りの R2 にも同じ PBR を入れるか、FW を両方の経路に置く。'], { size: 12, lh: 19 });
    return svg(720, 434, s, '往路と復路で通る回線が違うとき');
  })();

  // verify-availability と track
  const pbrTrack = (() => {
    const H = 330, P = panels(2, { dir: 'v', h: H, heads: ['① track 2 が Up: ゲストの通信はインターネット回線へ', '② インターネット回線の先で障害: track 2 が Down になり、経路表どおりに戻る'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const g = pbrTopo(Y + 10); s += g.s;
      s += side(104, Y + 135, g.R[0] - 30, Y + 135, { off: -14, c: 'b' }) + (i ? toA(g, 'b') + ng(638, Y + 70 + 108) : toB(g, 'b'));
      s += t(420, Y + 56, 'IP SLA 2: 203.0.113.1 へ ping', { size: 11, fill: C.sub, anchor: 'end' });
      s += term(40, Y + 228, 640, i ? ['R1# show route-map PBR-GUEST | include Set|next-hop', '    ip next-hop verify-availability 203.0.113.1 10 track 2  [down]', 'R1# show track 2 | include Reachability', '  Reachability is Down']
        : ['R1# show route-map PBR-GUEST | include Set|next-hop', '    ip next-hop verify-availability 203.0.113.1 10 track 2  [up]', 'R1# show track 2 | include Reachability', '  Reachability is Up'], { size: 11 });
    });
    return svg(720, P.ys[1] + H + 8, s, 'track が Down になると PBR の set を使わない');
  })();

  // 使用例
  const useP = (() => {
    const g = pbrTopo(0, { pcs: [['業務 PC', 'VLAN 10', 60], ['ゲスト PC', 'VLAN 50', 190]] });
    let s = g.s;
    s += side(104, 64, g.R[0] - 30, g.R[1] - 8, { off: -14, c: 'k' }) + toA(g, 'k') + side(104, 186, g.R[0] - 30, g.R[1] + 8, { off: 14, c: 'b' }) + toB(g, 'b');
    s += t(330, 40, '業務: 経路表どおり（社内もインターネットも本社経由）', { size: 11.5, fill: C.sub }) + t(330, 242, 'ゲスト: 宛先によらずインターネット回線', { size: 11.5, fill: C.blue });
    s += term(20, 262, 680, ['R1# show ip policy', 'Interface      Route map', 'Vlan50         PBR-GUEST', 'R1# show route-map PBR-GUEST | include matches', '  Policy routing matches: 15230 packets, 9876543 bytes'], { size: 11 });
    s += t(20, 382, ['ゲストの通信は社内宛（10.0.0.0/8）でもインターネット回線に出て、閉域網には入らない。', 'track 2 が Down の間は経路表どおり閉域網に出るので、ゲストから社内への通信は ACL で別に止める。'], { size: 12, lh: 19 });
    return svg(720, 420, s, 'ゲスト VLAN だけインターネット回線に出す');
  })();

  { const S = L('rt-pbr');
    S.lead = 'PBR（ポリシーベースルーティング）は、受信した IF に付けた route-map で、送信元などの条件に一致したパケットだけを経路表とは別の行き先に転送する機能です。'
      + '<ul class="lead-pts"><li>経路表は宛先しか見ないので、送信元・ポート番号で出口を変えたいときに使います。</li><li>一致しなかったパケットは、通常の経路表で転送されます。</li><li>効くのは受信した IF に付けた方向だけです。戻りの通信は相手側の経路表で決まるので、非対称になることがあります。</li><li>行き先の回線が止まったときの動作を、verify-availability と track で決めておきます。</li></ul>'; }
  NW.addLearnIntro({ 'rt-pbr': [{ h: 'PBR とは', fig: pbrWhat, memo: 'rt-pbr:1', body: {
    need: '経路表は宛先だけで出口を決めるので、同じ宛先への通信を送信元ごとに別の回線へ出すことができません。',
    what: 'PBR は受信した IF に route-map を付け、match（ACL で送信元などを指定）に一致したパケットを、set で指定したネクストホップに転送します。',
    result: 'ゲストの VLAN から来た通信だけがインターネット回線に出て、社員の通信は経路表どおり閉域網に出ます。',
    check: '<code>show ip policy</code> で IF と route-map の対応、<code>show route-map PBR-GUEST</code> の Policy routing matches の数が増えるかを見ます。',
  } }] });
  append('rt-pbr', '設定の形', [{ fig: pbrOrder, memo: 'rt-pbr:2', body: {
    need: 'route-map に複数の seq や deny があると、どのパケットが PBR の対象になり、どれが経路表で転送されるのかが分かりにくくなります。',
    what: 'route-map は seq の小さい順に評価し、最初に一致した seq で決まります。permit の seq なら set の行き先へ、deny の seq なら PBR をせずに経路表で転送します。',
    result: 'どの seq にも一致しないパケットも経路表で転送されます。PBR の route-map の deny は破棄ではありません。',
    check: '<code>show route-map PBR-GUEST</code> で seq ごとの Policy routing matches の数を見ます。',
  } }]);
  after('rt-pbr', '設定の形', { h: 'set ip next-hop と set ip default next-hop', fig: pbrNh, memo: 'rt-pbr:3', body: {
    need: '社内宛の通信は閉域網、それ以外はインターネット回線、のように経路表と組み合わせたいときは、set ip next-hop では足りません。',
    what: 'set ip next-hop は経路表より先に使われます。set ip default next-hop は、経路表に宛先の明示的な経路（デフォルトルート以外）がないときだけ使われます。',
    result: 'default next-hop にすると、経路表に 10.0.0.0/8 がある社内宛は閉域網、デフォルトルートしかない宛先はインターネット回線に出ます。',
    check: '<code>show route-map</code> の Set clauses の行（ip next-hop / ip default next-hop）と、<code>show ip route 10.2.0.5</code> を見ます。',
  } });
  after('rt-pbr', 'set ip next-hop と set ip default next-hop', { h: '往路と復路が違う回線を通るとき', fig: pbrAsym, memo: 'rt-pbr:4', body: {
    need: 'PBR で往路の回線を変えても、戻りの通信は相手側のルータの経路表で決まります。',
    what: 'R1 の PBR で SYN が回線 A を通り、サーバの SYN-ACK は R2 の経路表で回線 B を通ります。回線 B の FW は SYN を見ていないので、セッションのない SYN-ACK として破棄します。',
    result: 'TCP の接続ができません。戻りの R2 にも PBR を入れて同じ回線に戻すか、FW を通る経路を往復でそろえます。',
    check: 'FW のログ（ASA なら %ASA-6-106015 Deny TCP (no connection) ... flags SYN ACK）と、R2 で <code>show ip route 10.1.10.0</code> の出力 IF を見ます。',
  } });
  after('rt-pbr', '往路と復路が違う回線を通るとき', { h: 'verify-availability と track', fig: pbrTrack, memo: 'rt-pbr:5', body: {
    need: 'インターネット回線の先が止まっても R1 の IF は up のままなので、PBR はゲストの通信を止まった回線に送り続けます。',
    what: 'IP SLA で 203.0.113.1 に ping を送り、track 2 で結果を追います。set ip next-hop verify-availability に track 2 を付けると、track が Down の間はその set を使いません。',
    result: 'track 2 が Down の間、ゲストの通信は経路表どおり閉域網に出ます。閉域網に出したくない場合は、別に ACL で止めます。',
    check: '<code>show track 2</code> の Reachability の行、<code>show route-map PBR-GUEST</code> の verify-availability の行の [up] / [down] を見ます。',
  }, cfg: [['設定例: R1', ['ip sla 2', ' icmp-echo 203.0.113.1 source-interface Gi0/2', ' frequency 5', 'ip sla schedule 2 life forever start-time now', 'track 2 ip sla 2 reachability', 'route-map PBR-GUEST permit 10', ' set ip next-hop verify-availability 203.0.113.1 10 track 2']]] });
  after('rt-pbr', 'verify-availability と track', { h: '使用例: ゲスト VLAN だけインターネット回線に出す', fig: useP, memo: 'rt-pbr:6', body: {
    need: '拠点のゲスト VLAN 50（10.1.50.0/24）の通信を、閉域網に入れずにインターネット回線から出します。',
    what: 'ACL GUEST で送信元 10.1.50.0/24 を指定し、route-map PBR-GUEST でインターネット回線の 203.0.113.1 をネクストホップにします。Vlan50 に ip policy route-map で付けます。',
    result: 'ゲストの通信は宛先によらずインターネット回線に出て、インターネット側で NAT されます。業務 VLAN の通信は経路表どおりです。',
    check: '<code>show ip policy</code>、<code>show route-map PBR-GUEST</code> の Policy routing matches、ゲスト PC から <code>tracert</code> で 1 ホップ目の次が回線のアドレスかを見ます。',
  }, cfg: [['設定例: R1', ['ip access-list extended GUEST', ' permit ip 10.1.50.0 0.0.0.255 any', 'route-map PBR-GUEST permit 10', ' match ip address GUEST', ' set ip next-hop verify-availability 203.0.113.1 10 track 2', 'interface Vlan50', ' ip policy route-map PBR-GUEST']]] });
  // ================================================================ rt-vrf
  const vrfWhat = (() => {
    const H = 250, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① VRF なし: 経路表が 1 つなので、同じサブネットを 2 つの IF に設定できない', '② VRF あり: VRF ごとに経路表があり、同じ 10.1.1.0/24 を別々に持てる'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      const R = [270, Y + 130];
      s += wire(94, Y + 88, R[0] - 28, R[1] - 9) + wire(94, Y + 172, R[0] - 28, R[1] + 9, i ? {} : { c: 'r', dash: true });
      s += dev(70, Y + 84, 'pc', '本社 LAN', { sub: '10.1.1.0/24' }) + dev(70, Y + 168, 'pc', '子会社 LAN', { sub: '10.1.1.0/24' }) + rtr(R[0], R[1], 'R1');
      s += t(200, Y + 84, i ? 'Gi0/1（vrf HQ）' : 'Gi0/1', { size: 11, anchor: 'middle', fill: C.sub }) + t(200, Y + 194, i ? 'Gi0/2（vrf SUB）' : 'Gi0/2', { size: 11, anchor: 'middle', fill: C.sub });
      if (!i) s += ng(190, Y + 166) + term(340, Y + 70, 350, ['R1(config)# interface Gi0/2', 'R1(config-if)# ip address 10.1.1.1 255.255.255.0', '!% 10.1.1.0 overlaps with GigabitEthernet0/1'], { size: 11 });
      else s += term(340, Y + 46, 350, ['R1# show ip route vrf HQ | begin Gateway', 'C  10.1.1.0/24 is directly connected, Gi0/1', 'S* 0.0.0.0/0 [1/0] via 192.168.1.2'], { size: 11 }) + term(340, Y + 128, 350, ['R1# show ip route vrf SUB | begin Gateway', 'C  10.1.1.0/24 is directly connected, Gi0/2', 'S* 0.0.0.0/0 [1/0] via 192.168.2.2'], { size: 11 });
    });
    return svg(720, P.ys[1] + H + 8, s, '1 台のルータに経路表を 2 つ持つ');
  })();

  // IF ごとに VRF が決まり、その VRF の経路表だけを引く
  const vrfIf = (() => {
    const H = 250, P = panels(2, { dir: 'v', arrow: false, h: H, heads: ['① Gi0/1（vrf HQ）で 10.2.0.5 宛を受けたとき', '② Gi0/2（vrf SUB）で 10.2.0.5 宛を受けたとき'] });
    let s = P.s;
    P.ys.forEach((Y, i) => {
      s += box(200, Y + 44, 320, 186, '', { c: 'w' }) + t(212, Y + 62, 'R1', { size: 12, bold: true });
      s += box(230, Y + 74, 260, 52, ['vrf HQ の経路表', '10.2.0.0/16 via 192.168.1.2（Gi0/3）'], { c: i ? 'w' : 'b', size: 11.5, bold: !i });
      s += box(230, Y + 154, 260, 52, ['vrf SUB の経路表', '172.16.0.0/16 via 192.168.2.2（Gi0/4）'], { c: i ? 'b' : 'w', size: 11.5, bold: !!i });
      s += t(40, Y + 94, 'Gi0/1（vrf HQ）', { size: 11, fill: C.sub }) + t(40, Y + 174, 'Gi0/2（vrf SUB）', { size: 11, fill: C.sub }) + t(560, Y + 94, 'Gi0/3（vrf HQ）', { size: 11, fill: C.sub }) + t(560, Y + 174, 'Gi0/4（vrf SUB）', { size: 11, fill: C.sub });
      if (!i) s += arrow(40, Y + 100, 226, Y + 100, { c: 'b' }) + arrow(494, Y + 100, 680, Y + 100, { c: 'b' }) + t(40, Y + 122, '宛先 10.2.0.5', { size: 11, fill: C.blue });
      else s += arrow(40, Y + 180, 226, Y + 180, { c: 'b' }) + t(40, Y + 202, '宛先 10.2.0.5', { size: 11, fill: C.blue }) + ng(510, Y + 186) + t(530, Y + 222, ['vrf SUB に 10.2.0.0/16 がない', '→ 破棄（vrf HQ は見ない）'], { size: 11, lh: 15, fill: C.red });
    });
    return svg(720, P.ys[1] + H + 8, s, '受けた IF の VRF の経路表だけを引く');
  })();

  // VRF-lite: サブインターフェースで 2 台をまたぐ
  const vrfLite = (() => {
    const R1 = [190, 150], R2 = [530, 150];
    let s = wire(R1[0] + 30, R1[1] - 7, R2[0] - 30, R2[1] - 7, { c: 'b', w: 2.2 }) + wire(R1[0] + 30, R1[1] + 7, R2[0] - 30, R2[1] + 7, { c: 'k', w: 2.2 });
    s += t(360, 126, 'Gi0/0.10（VLAN 10）vrf HQ　192.168.10.0/30', { size: 11, anchor: 'middle', fill: C.blue }) + t(360, 182, 'Gi0/0.20（VLAN 20）vrf SUB　192.168.20.0/30', { size: 11, anchor: 'middle', fill: C.sub });
    s += wire(94, 84, R1[0] - 26, R1[1] - 10, { c: 'b' }) + wire(94, 214, R1[0] - 26, R1[1] + 10) + wire(R2[0] + 26, R2[1] - 10, 626, 84, { c: 'b' }) + wire(R2[0] + 26, R2[1] + 10, 626, 214);
    s += dev(70, 80, 'pc', '本社 LAN', { sub: 'vrf HQ 10.1.1.0/24' }) + dev(70, 210, 'pc', '子会社 LAN', { sub: 'vrf SUB 10.1.1.0/24' }) + dev(650, 80, 'pc', '本社 LAN', { sub: 'vrf HQ 10.1.2.0/24' }) + dev(650, 210, 'pc', '子会社 LAN', { sub: 'vrf SUB 10.1.2.0/24' });
    s += rtr(R1[0], R1[1], 'R1') + rtr(R2[0], R2[1], 'R2');
    s += t(360, 214, '物理は Gi0/0 の 1 本（802.1Q トランク）', { size: 11.5, anchor: 'middle' });
    s += term(20, 280, 680, ['R1# show ip route vrf SUB ospf', 'O     10.1.2.0/24 [110/2] via 192.168.20.2, 00:05:12, GigabitEthernet0/0.20', 'R1# show ip ospf neighbor', 'Neighbor ID  Pri State     Dead Time  Address        Interface', '10.255.0.2     1 FULL/DR   00:00:35   192.168.10.2   GigabitEthernet0/0.10', '10.255.0.2     1 FULL/DR   00:00:33   192.168.20.2   GigabitEthernet0/0.20'], { size: 11 });
    s += t(20, 422, 'VRF ごとにサブ IF と OSPF のプロセスを分ける。経路も隣接も VRF ごとに独立している。', { size: 12 });
    return svg(720, 440, s, 'VRF ごとにサブ IF で 2 台をつなぐ');
  })();

  // L3VPN の経路の流れ（RD と RT）
  const l3Route = (() => {
    const y = 120, X = [60, 220, 360, 500, 660];
    let s = zone(160, 40, 400, 120, 'キャリアの網（AS 65000）', 'k');
    s += wire(X[0] + 30, y, X[1] - 30, y) + wire(X[1] + 30, y, X[2] - 30, y) + wire(X[2] + 30, y, X[3] - 30, y) + wire(X[3] + 30, y, X[4] - 30, y);
    s += wire(X[1] + 24, y - 12, X[3] - 24, y - 12, { dash: true, via: [[X[1] + 24, 78], [X[3] - 24, 78]] }) + t(360, 72, 'MP-BGP（VPNv4）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(X[1] + 30, 78, X[3] - 30, 78, { off: 12, c: 'b' });
    s += rtr(X[0], y, 'CE1', 'A 社 本社') + rtr(X[1], y, 'PE1') + rtr(X[2], y, 'P') + rtr(X[3], y, 'PE2') + rtr(X[4], y, 'CE2', 'A 社 拠点');
    s += num(30, 194, 1) + t(46, 199, 'CE1 → PE1（vrf A）: 10.1.0.0/16 を BGP で渡す', { size: 12 });
    s += num(30, 224, 2) + t(46, 229, 'PE1: RD 65000:1 を付けて VPNv4 の経路にし、RT 65000:100 と VPN ラベル 30 を付けて PE2 へ', { size: 12 });
    s += box(60, 244, 300, 46, ['65000:1:10.1.0.0/16', 'RT 65000:100　ラベル 30　NEXT_HOP PE1'], { c: 'b', size: 11 }) + box(380, 244, 300, 46, ['65000:2:10.1.0.0/16（B 社の同じアドレス）', 'RT 65000:200　ラベル 31　NEXT_HOP PE1'], { c: 'w', size: 11 });
    s += num(30, 318, 3) + t(46, 323, 'PE2（vrf A は import RT 65000:100）: RT が一致する経路だけを vrf A に入れる', { size: 12 });
    s += ok(210, 344) + t(228, 343, 'A 社の経路 → vrf A に入る', { size: 11.5, fill: C.green }) + ng(530, 344) + t(548, 343, 'B 社の経路 → 入らない', { size: 11.5, fill: C.red });
    s += num(30, 374, 4) + t(46, 379, 'PE2 → CE2: 10.1.0.0/16 を BGP で渡す', { size: 12 });
    s += t(20, 412, ['RD は同じアドレスの経路を VPNv4 の中で別の経路として区別する値。RT はどの VRF に入れるかを決める値。'], { size: 12 });
    return svg(720, 430, s, '経路が CE1 から CE2 に届くまで');
  })();

  // L3VPN のパケット: 2 段のラベル
  const l3Pkt = (() => {
    const y = 70, X = [60, 220, 360, 500, 660];
    let s = zone(160, 20, 400, 100, 'キャリアの網', 'k');
    s += wire(X[0] + 30, y, X[1] - 30, y) + wire(X[1] + 30, y, X[2] - 30, y) + wire(X[2] + 30, y, X[3] - 30, y) + wire(X[3] + 30, y, X[4] - 30, y);
    [[4, 3, 1], [3, 2, 2], [2, 1, 3], [1, 0, 4]].forEach(([a, b, n]) => { s += side(X[a] - 30, y, X[b] + 30, y, { off: 14, c: 'b' }) + num((X[a] + X[b]) / 2, y + 36, n); });
    s += rtr(X[0], y, 'CE1', '10.1.0.0/16') + rtr(X[1], y, 'PE1') + rtr(X[2], y, 'P') + rtr(X[3], y, 'PE2') + rtr(X[4], y, 'CE2');
    const rows = [
      ['① CE2 → PE2', [['IP 宛先 10.1.0.5', 150, 'w'], ['データ', 70, 'w']], 'vrf A の経路表で PE1 の 65000:1:10.1.0.0/16 が見つかる'],
      ['② PE2 → P', [['ラベル 16', 90, 'b'], ['ラベル 30', 90, 'w'], ['IP 宛先 10.1.0.5', 150, 'w'], ['データ', 70, 'w']], '外側 = PE1 までの転送ラベル、内側 = VPN ラベル'],
      ['③ P → PE1', [['ラベル 30', 90, 'w'], ['IP 宛先 10.1.0.5', 150, 'w'], ['データ', 70, 'w']], 'PE1 の手前の P が外側のラベルを外す（PHP）'],
      ['④ PE1 → CE1', [['IP 宛先 10.1.0.5', 150, 'w'], ['データ', 70, 'w']], 'PE1 は VPN ラベル 30 で vrf A と決め、ラベルを外して CE1 へ'],
    ];
    rows.forEach(([h, f, n], i) => { const ry = 156 + i * 66; s += t(20, ry + 20, h, { size: 12, bold: true }) + pkt(130, ry, f, { size: 11 }) + t(130, ry + 48, n, { size: 11.5, fill: C.sub }); });
    s += t(20, 432, 'P は外側のラベルだけを見て転送し、お客さまの IP アドレスは見ない。', { size: 12 });
    return svg(720, 450, s, 'CE2 から 10.1.0.5 へのパケット');
  })();

  // 使用例: 管理網を VRF MGMT に分ける
  const useVrf = (() => {
    const SW = [360, 140];
    let s = zone(20, 40, 210, 180, 'global（業務）', 'k') + zone(500, 40, 200, 236, 'vrf MGMT', 'b');
    s += wire(114, 140, SW[0] - 34, SW[1]) + wire(SW[0] + 34, SW[1] - 8, 580, 92) + wire(SW[0] + 34, SW[1] + 8, 580, 194);
    s += side(114, 140, SW[0] - 34, SW[1], { off: -14, c: 'b' }) + side(SW[0] + 34, SW[1] - 8, 580, 92, { off: -14, c: 'r', ng: true, trim: [10, 118] });
    s += dev(90, 140, 'pc', '業務 PC', { sub: 'VLAN 10' }) + dev(SW[0], SW[1], 'l3', 'コア L3 スイッチ') + dev(620, 90, 'server', '監視サーバ', { sub: '10.99.9.10' }) + dev(620, 200, 'switch', '機器の管理 IF');
    s += t(620, 158, 'VLAN 999', { size: 11, anchor: 'middle', fill: C.sub }) + t(560, 250, 'VLAN 99 10.99.0.0/24', { size: 11, anchor: 'middle', fill: C.sub });
    s += term(20, 292, 680, ['SW# show ip route 10.99.0.1', '% Network not in table', 'SW# show ip route vrf MGMT | begin Gateway', 'S*    0.0.0.0/0 [1/0] via 10.99.9.254', 'C     10.99.0.0/24 is directly connected, Vlan99', 'C     10.99.9.0/24 is directly connected, Vlan999'], { size: 11 });
    s += t(20, 434, ['業務の経路表に 10.99.0.0/16 がないので、業務 PC から機器の管理アドレスには届かない。', '監視サーバと機器は vrf MGMT の中で通信し、syslog も vrf MGMT から送る。'], { size: 12, lh: 19 });
    return svg(720, 474, s, '管理用の VLAN を vrf MGMT に入れる');
  })();

  { const S = L('rt-vrf');
    S.lead = 'VRF（Virtual Routing and Forwarding）は、1 台のルータや L3 スイッチの中に、独立した経路表を複数持たせる機能です。IF ごとにどの VRF に属するかを決めます。'
      + '<ul class="lead-pts"><li>VRF が違う IF の間では、設定しなければ通信できません。同じアドレスを VRF ごとに重ねて使えます。</li><li>受けたパケットは、受けた IF の VRF の経路表だけで転送されます。</li><li>複数台をまたぐときは、VRF ごとにサブ IF などでリンクを分けます（VRF-lite）。キャリアの閉域網（MPLS L3VPN）は、PE が VRF でお客さまを分けます。</li><li>VRF ごとに ping・SNMP・syslog などの送信元を指定する必要があります。</li></ul>'; }
  NW.addLearnIntro({ 'rt-vrf': [{ h: 'VRF とは', fig: vrfWhat, memo: 'rt-vrf:1', body: {
    need: '経路表が 1 つだと、同じサブネットを 2 つの IF に設定できず、合併した会社どうしや検証網のようにアドレスが重なる網を 1 台に収容できません。分けたい網どうしも経路表で互いに見えます。',
    what: 'VRF は 1 台の中に別々の経路表を作ります。IF に vrf forwarding を設定すると、その IF の直結経路・スタティック・ルーティングプロトコルの経路は、その VRF の経路表にだけ入ります。',
    result: '本社と子会社の 10.1.1.0/24 を 1 台のルータに収容でき、VRF の間では設定しない限り通信できません。',
    check: '<code>show vrf</code> で VRF と IF の対応、<code>show ip route vrf HQ</code> で VRF ごとの経路表を見ます。',
  } }] });
  append('rt-vrf', 'VRF', [{ fig: vrfIf, memo: 'rt-vrf:2', body: {
    need: 'VRF を使うと、同じ宛先でもどの経路表を引くかで転送先が変わります。',
    what: 'ルータは受けた IF の VRF を見て、その VRF の経路表だけで宛先を引きます。ほかの VRF の経路表に経路があっても使いません。',
    result: 'vrf SUB の IF で受けた 10.2.0.5 宛は、vrf SUB に経路がないので破棄されます。ping も VRF を指定しないと global の経路表で送られます。',
    check: '<code>show ip route vrf SUB 10.2.0.5</code>、<code>ping vrf HQ 10.2.0.5</code> のように VRF を指定して確かめます。',
  } }]);
  after('rt-vrf', 'VRF', { h: 'VRF-lite で 2 台をまたぐ', fig: vrfLite, memo: 'rt-vrf:3', body: {
    need: 'VRF は 1 台の中の分け方なので、2 台のルータをつなぐリンクが 1 本だと、そのリンクをどの VRF に入れるかで片方の VRF しかつながりません。',
    what: '物理リンクを 802.1Q のトランクにして、VRF ごとにサブ IF（VLAN）を作ります。OSPF も VRF ごとにプロセスを分けて、それぞれの VRF の中で経路を交換します。',
    result: 'VRF HQ と SUB は、2 台をまたいでも別々の経路表のまま通信できます。VRF を増やすたびに、サブ IF とルーティングの設定を全ルータに足します。',
    check: '<code>show ip ospf neighbor</code> で VRF ごとのサブ IF に隣接があるか、<code>show ip route vrf SUB</code> で相手側の経路を見ます。',
  }, cfg: [['設定例: R1', ['interface Gi0/0.10', ' encapsulation dot1Q 10', ' vrf forwarding HQ', ' ip address 192.168.10.1 255.255.255.252', 'interface Gi0/0.20', ' encapsulation dot1Q 20', ' vrf forwarding SUB', ' ip address 192.168.20.1 255.255.255.252', 'router ospf 10 vrf HQ', ' network 192.168.10.0 0.0.0.3 area 0', 'router ospf 20 vrf SUB', ' network 192.168.20.0 0.0.0.3 area 0']]] });
  append('rt-vrf', 'MPLS L3VPN', [{ fig: l3Route, memo: 'rt-vrf:4', body: {
    need: 'キャリアの網には多数のお客さまがいて、同じ 10.1.0.0/16 を使うお客さまもいます。PE どうしで経路を交換するとき、お客さまごとに区別する必要があります。',
    what: 'PE はお客さまごとに VRF を持ち、MP-BGP で経路に RD を付けて VPNv4 の経路にします。RT は経路をどの VRF に入れるかを決める値で、受けた PE は import の RT と一致する経路だけを VRF に入れます。',
    result: 'A 社の経路は A 社の VRF にだけ入り、同じアドレスの B 社の経路とは混ざりません。',
    check: 'PE で <code>show bgp vpnv4 unicast all</code> の Route Distinguisher ごとの経路、<code>show ip route vrf A</code>、<code>show vrf detail A</code> の Import / Export RT を見ます。',
  } }, { fig: l3Pkt, memo: 'rt-vrf:5', body: {
    need: 'キャリアの網の中の P ルータはお客さまの VRF を持たないので、お客さまの IP アドレスでは転送できません。',
    what: 'PE2 は 2 段のラベルを付けます。外側は PE1 まで運ぶ転送ラベル（LDP などで決まる）、内側は PE1 で VRF を決める VPN ラベル（MP-BGP で受けた値）です。P は外側のラベルだけで転送します。',
    result: 'PE1 の手前で外側が外れ（PHP）、PE1 は VPN ラベルで vrf A と決めて CE1 に送ります。お客さまどうしでアドレスが重なっていても正しい VRF に届きます。',
    check: 'PE2 で <code>show ip cef vrf A 10.1.0.5 detail</code> の label の行（2 つのラベル）、<code>show mpls forwarding-table</code> を見ます。',
  } }]);
  after('rt-vrf', '設定の落とし穴', { h: '使用例: 機器の管理網を VRF に分ける', fig: useVrf, memo: 'rt-vrf:6', body: {
    need: '業務網の PC から機器の管理アドレス（SSH・SNMP）に届かないようにし、監視サーバからだけ管理できるようにします。',
    what: 'コアの L3 スイッチで vrf MGMT を作り、管理用の VLAN 99 と監視サーバの VLAN 999 だけを MGMT に入れます。MGMT のデフォルトルートと syslog の送信先も VRF を指定して設定します。',
    result: '業務網の経路表に 10.99.0.0/16 がないので、業務 PC から管理アドレスには届きません。監視サーバと機器は MGMT の中で通信します。',
    check: '<code>show ip route 10.99.0.1</code>（global にない）、<code>show ip route vrf MGMT</code>、<code>ping vrf MGMT 10.99.9.10</code> を見ます。',
  }, cfg: [['設定例: コア L3 スイッチ', ['vrf definition MGMT', ' address-family ipv4', 'interface Vlan99', ' vrf forwarding MGMT', ' ip address 10.99.0.1 255.255.255.0', 'interface Vlan999', ' vrf forwarding MGMT', ' ip address 10.99.9.1 255.255.255.0', 'ip route vrf MGMT 0.0.0.0 0.0.0.0 10.99.9.254', 'logging host 10.99.9.10 vrf MGMT']]] });
})();
