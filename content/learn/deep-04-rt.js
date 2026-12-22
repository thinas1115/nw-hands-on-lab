// 教材の「詳しく」欄: ルーティング（原理・スタティック・OSPF・BGP・再配布・PBR・VRF）
(function () {
  const { svg, t, box, arrow, wire, note, dev, pkt, seq, table, term, termH, steps, ok, ng, panels, side, zone, C } = NW.K;

  // ---------------------------------------------------------------- rt-principle
  // 再帰参照
  const recur = svg(720, 296, steps([
    [1, '宛先 10.9.1.5 を引く', '一致: S 10.9.0.0/16 via 172.16.0.2（次の行き先が直結ではない）', 'b'],
    [2, '172.16.0.2 を引き直す', '一致: O 172.16.0.0/30 via 10.0.0.2', 'b'],
    [3, '10.0.0.2 を引き直す', '一致: C 10.0.0.0/30 は Gi0/1 に直結 → 出口が決まる', 'g'],
  ], { gap: 56 }) + note(20, 190, 680, ['スタティックの next-hop や BGP の next-hop は、こうして経路表を何度か引き直して出口を決めます。', 'これを再帰参照といいます。', '!途中の OSPF の経路が消えると、それを頼りにしているスタティックや BGP の経路もまとめて使えなくなります。']), '経路を引き直す（再帰参照）');

  // 比べる順番
  const order = (() => {
    let s = t(20, 16, 'R1 が 10.1.1.5 宛てを送るときの候補', { size: 12, bold: true });
    s += table(20, 28, [210, 70, 70, 100, 230], [
      ['経路', '長さ', 'AD', 'メトリック', '結果'],
      ['S 10.0.0.0/8', '/8', '1', '—', '① 長さで負け'],
      ['iBGP 10.1.1.0/24', '/24', '200', '—', '② AD で負け'],
      ['O 10.1.1.0/24 via R2', '/24', '110', '20', '③ 使われる'],
      ['O 10.1.1.0/24 via R3', '/24', '110', '30', '③ メトリックで負け'],
    ], { rh: 32, size: 12, mono: [0], hl: (i) => i === 3 ? 'g' : null });
    [['① プレフィックス長（長い方）', 'b'], ['② AD（小さい方）', 'a'], ['③ メトリック（小さい方）', 'g']].forEach(([l, c], i) => {
      s += box(20 + i * 240, 206, 200, 40, l, { c, bold: true, size: 12 });
      if (i < 2) s += arrow(222 + i * 240, 226, 258 + i * 240, 226, { c: 'k', w: 2 });
    });
    s += note(20, 264, 680, ['長さ・AD・メトリックが全部同じ経路が複数あれば、全部を経路表に入れて通信を分けます（ECMP）。', 'メトリックは同じプロトコルの中でしか比べません。OSPF のコストと BGP の MED は比べられません。']);
    return svg(720, 320, s, '比べる順番');
  })();

  // ---------------------------------------------------------------- rt-static
  // next-hop と出口の書き方
  const nhform = svg(720, 270, table(20, 6, [320, 210, 150], [
    ['書き方', '動き', '使う場面'],
    ['ip route 10.2.0.0 255.255.0.0 10.0.0.2', ['next-hop の MAC を', 'ARP で 1 回調べる'], '普通はこれ'],
    ['ip route 10.2.0.0 255.255.0.0 Gi0/1', ['宛先ごとに ARP を出す', '（相手の proxy ARP が前提）'], ['ポイントツーポイント', '回線やトンネルだけ']],
    ['ip route 10.2.0.0 255.255.0.0 Gi0/1 10.0.0.2', ['出口と next-hop を両方固定。', 'ポートが down で確実に消える'], ['ほかの出口に', '切り替えたくないとき']],
  ], { rh: 44, size: 11, mono: [0] }) + note(20, 196, 680, ['!イーサネットで出口だけを書くと、宛先ごとに ARP が出て ARP テーブルが膨れます。', '!相手が proxy ARP を止めていると届きません。インターネット向けのデフォルトルートでは特に避けます。']), 'next-hop と出口の書き方');

  // IP SLA と track
  const sla = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 240, heads: ['① ポートは up のまま、先で切れた', '② IP SLA で回線の先を監視する'], tones: ['r', 'g'] });
    const msg = [['回線 A のポートは up のまま、', 'ISP の中で切れている。', '!経路は消えないので、', '!通信は回線 A に送られて', '!廃棄される。'],
      ['回線 A の先（ISP の機器）へ', '5 秒ごとに ping を送る。', '応答が無くなると track が down し、', '回線 A の経路が消えて、', '回線 B（AD 250）に切り替わる。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i];
      s += dev(x + 70, y + 125, 'router', 'R1') + dev(x + 230, y + 70, 'isp', '回線 A') + dev(x + 230, y + 180, 'isp', '回線 B（AD 250）') + dev(x + 380, y + 125, 'server', '本社');
      s += wire(x + 98, y + 115, x + 186, y + 76, { w: 2 }) + wire(x + 98, y + 135, x + 186, y + 176, { w: 2 });
      s += wire(x + 268, y + 76, x + 360, y + 113, { c: 'r', dash: true }) + wire(x + 268, y + 176, x + 360, y + 137, { w: 2 });
      if (i === 0) {
        s += side(x + 98, y + 115, x + 186, y + 76, { c: 'r', w: 2.5, off: -12, trim: [6, 6] });
        s += side(x + 268, y + 76, x + 360, y + 113, { c: 'r', w: 2.5, off: -12, trim: [6, 50], ng: true });
      } else {
        s += ng(x + 314, y + 101);
        s += side(x + 98, y + 135, x + 186, y + 176, { c: 'g', w: 2.5, off: 12, trim: [6, 6] });
        s += side(x + 268, y + 176, x + 360, y + 137, { c: 'g', w: 2.5, off: 12, trim: [6, 10] });
      }
      s += note(x + 420, y + 44, 250, msg[i]);
    });
    return svg(720, 2 * 240 + 24 + 8, s, 'IP SLA と track で回線の先の障害を検知する');
  })();

  // ---------------------------------------------------------------- rt-ospf-adj
  const ospfst = svg(720, 328, table(20, 6, [170, 510], [
    ['止まっている状態', 'よくある原因'],
    ['一覧に出ない', ['Hello が届かない（passive、ACL、network 文の範囲外）、', 'または Hello の項目が違う（エリア・サブネット・タイマー・認証）']],
    ['INIT', ['相手の Hello は来るが、自分の Hello が相手に届いていない', '（片方向の ACL、マルチキャストを落とす装置）']],
    ['2WAY', ['DR / BDR でない同士（DROTHER）なら正常。', 'それ以外で止まるなら、全員が priority 0 で DR がいない']],
    ['EXSTART / EXCHANGE', ['!MTU の不一致（大きい DBD を受け取れない）、', 'ルータ ID の重複']],
    ['LOADING', 'LSA の要求に答えが返らない（途中でパケットが壊れる・落ちる）'],
    ['FULL', '正常。DR / BDR とはここまで進む'],
  ], { rh: 44, size: 12, boldCol: 0, hl: (i) => i === 6 ? 'g' : null }), '止まった状態から原因を絞る');

  // DR と BDR
  const drbdr = (() => {
    const R = [['R1', 'DR（priority 100）'], ['R2', 'BDR（priority 50）'], ['R3', 'DROTHER'], ['R4', 'DROTHER']];
    let s = '';
    R.forEach(([n, sub], i) => { const x = 130 + i * 150; s += dev(x, 40, 'router', n, { sub }) + wire(x, 92, x, 120, { w: 2 }); });
    s += wire(70, 120, 650, 120, { w: 3 }) + t(360, 140, 'スイッチでつながった同じセグメント', { size: 11, anchor: 'middle', fill: C.sub });
    const rows = [['', 'R1（DR）', 'R2（BDR）', 'R3', 'R4'], ['R1（DR）', '—', 'FULL', 'FULL', 'FULL'], ['R2（BDR）', 'FULL', '—', 'FULL', 'FULL'], ['R3', 'FULL', 'FULL', '—', '2WAY'], ['R4', 'FULL', 'FULL', '2WAY', '—']];
    s += table(20, 156, [120, 140, 140, 140, 140], rows, { rh: 28, size: 12, boldCol: 0, hl: (i, j) => i > 0 && j > 0 ? ({ FULL: 'g', '2WAY': 'a' })[rows[i][j]] || null : null });
    s += note(20, 306, 680, ['DROTHER 同士が 2WAY なのは正常です（LSA は DR を通して交換する）。', 'ルータ 2 台だけのリンクは ip ospf network point-to-point にすると、DR を選ばずにすぐ FULL になります。']);
    return svg(720, 360, s, 'DR と BDR');
  })();

  // ---------------------------------------------------------------- rt-ospf-design
  const lsa = svg(720, 392, t(20, 14, 'LSA の種類（よく見るもの）', { size: 12, bold: true }) + table(20, 24, [70, 130, 250, 230], [
    ['Type', '出す機器', '中身', '届く範囲'],
    ['1', '全ルータ', '自分のリンクとコスト', 'そのエリアの中'],
    ['2', 'DR', 'セグメントにつながるルータの一覧', 'そのエリアの中'],
    ['3', 'ABR', '別のエリアのネットワーク', '他のエリアへ'],
    ['4', 'ABR', 'ASBR の場所', '他のエリアへ'],
    ['5', 'ASBR', '再配布した外部の経路', 'OSPF 全体（stub 系を除く）'],
    ['7', 'NSSA の ASBR', 'NSSA の中の外部経路', 'NSSA の中（ABR で 5 に変える）'],
  ], { rh: 28, size: 12, boldCol: 0 }) + t(20, 244, 'エリアの種類', { size: 12, bold: true }) + table(20, 254, [150, 290, 240], [
    ['種類', 'エリアに入れない LSA', '向いている場所'],
    ['stub', 'Type 5（外部経路）', '出口が 1 つの拠点'],
    ['totally stubby', 'Type 3・5（デフォルトだけ入る）', '経路表を最小にしたい小さな拠点'],
    ['NSSA', 'Type 5（中の外部経路は Type 7 で出す）', '拠点に別の出口がある'],
  ], { rh: 30, size: 12, boldCol: 0 }), 'LSA とエリアの種類');

  // LAG のメンバが減るとコストが変わる
  const lagcost = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 236, heads: ['① 普段: Po1（10G × 2）を通る', '② メンバが 1 本切れた: コストが上がって経路が移る'], tones: ['k', 'a'] });
    const msg = [['参照帯域 100G のとき、', 'Po1（20G）はコスト 5。', 'R3 経由は 4 + 4 = 8。', 'コストの小さい Po1 を通る。'],
      ['!メンバが 1 本切れると Po1 は 10G、', '!コストは 10 に上がる。', '通信は R3 経由（8）に移る。', 'メンバが戻ると Po1 に戻るので、', '断と復旧のたびに経路が切り替わる。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i];
      s += dev(x + 60, y + 100, 'router', 'R1') + dev(x + 350, y + 100, 'router', 'R2') + dev(x + 205, y + 170, 'router', 'R3', { sub: '25G + 25G' });
      s += wire(x + 90, y + 94, x + 320, y + 94, { c: 'g', w: 2.5 });
      s += i === 0 ? wire(x + 90, y + 106, x + 320, y + 106, { c: 'g', w: 2.5 }) : wire(x + 90, y + 106, x + 320, y + 106, { c: 'r', dash: true }) + ng(x + 205, y + 112);
      s += `<ellipse cx="${x + 105}" cy="${y + 100}" rx="7" ry="14" fill="none" stroke="${C.purple}" stroke-width="1.8"/>`;
      s += wire(x + 82, y + 113, x + 178, y + 160, { w: 2 }) + wire(x + 232, y + 160, x + 328, y + 113, { w: 2 });
      if (i === 0) s += side(x + 90, y + 94, x + 320, y + 94, { c: 'b', w: 2.5, off: -14, trim: [24, 10], label: 'Po1: 20G → コスト 5', size: 11 });
      else {
        s += t(x + 205, y + 66, 'Po1: 10G → コスト 10', { size: 11, anchor: 'middle', fill: C.red, bold: true });
        s += side(x + 82, y + 113, x + 178, y + 160, { c: 'g', w: 2.5, off: 13, trim: [6, 6] }) + side(x + 232, y + 160, x + 328, y + 113, { c: 'g', w: 2.5, off: 13, trim: [6, 6] });
      }
      s += note(x + 420, y + 44, 250, msg[i]);
    });
    return svg(720, 2 * 236 + 24 + 8, s, 'LAG のメンバが減るとコストが変わる');
  })();

  // ---------------------------------------------------------------- rt-bgp-peer
  const bgpst = svg(720, 330, table(20, 6, [180, 180, 320], [
    ['State', '意味', 'よくある原因'],
    ['Idle', '接続しようとしていない', ['neighbor の書き間違い、shutdown 中、', '相手の IP への経路が無い']],
    ['Active', ['TCP の接続を試しては', '失敗している'], ['TCP 179 が届かない（ACL・FW）、', 'update-source が違う、相手側に設定が無い']],
    ['OpenSent / OpenConfirm', ['TCP はつながり、', '条件を確かめている'], ['AS 番号の不一致、', '認証（MD5）の不一致']],
    ['Established', '経路を交換中', ['正常。State 欄には', '受けた経路の数が出る']],
  ], { rh: 44, size: 12, boldCol: 0, hl: (i) => i === 4 ? 'g' : null }) + note(20, 236, 680, ['!「Active」は動いている意味ではなく、接続に失敗し続けている状態です。', 'Idle (Admin) は shutdown 中、Idle (PfxCt) は受けた経路の数が上限（maximum-prefix）を', '超えて止まった状態です。']), '止まった状態から原因を絞る');

  // フルメッシュとルートリフレクタ
  const rr = (() => {
    const P = panels(2, { y: 4, h: 236, heads: ['① フルメッシュ（4 台で 6 本）', '② ルートリフレクタ（3 本）'], tones: ['k', 'b'] });
    let s = P.s;
    const [x1, x2] = P.xs, y = P.ys[0];
    // ① 四角に並べて全部を結ぶ
    const Q = [[x1 + 80, y + 85, 'R1'], [x1 + 246, y + 85, 'R2'], [x1 + 80, y + 185, 'R3'], [x1 + 246, y + 185, 'R4']];
    Q.forEach(([px, py, n], k) => { s += dev(px, py, 'router', '') + t(px, k < 2 ? py - 24 : py + 34, n, { size: 12, bold: true, anchor: 'middle' }); });
    s += wire(x1 + 110, y + 85, x1 + 216, y + 85) + wire(x1 + 110, y + 185, x1 + 216, y + 185) + wire(x1 + 80, y + 102, x1 + 80, y + 168) + wire(x1 + 246, y + 102, x1 + 246, y + 168);
    s += wire(x1 + 104, y + 98, x1 + 222, y + 172) + wire(x1 + 222, y + 98, x1 + 104, y + 172);
    // ② RR に集める
    const rx = x2 + 163;
    s += dev(rx, y + 85, 'router', '') + t(rx, y + 61, 'RR', { size: 12, bold: true, anchor: 'middle' });
    [x2 + 60, x2 + 163, x2 + 266].forEach((cx, k) => { s += dev(cx, y + 185, 'router', '') + t(cx, y + 219, 'R' + (k + 2), { size: 12, bold: true, anchor: 'middle' }) + wire(rx + (cx - rx) * 0.2, y + 102, cx - (cx - rx) * 0.1, y + 168, { c: 'b', w: 2 }); });
    s += note(20, 254, 680, ['iBGP で受けた経路は、別の iBGP の相手には渡しません（AS の中のループを防ぐため）。', 'そのため全員と張るか、ルートリフレクタ（RR）に経路を中継させます。', 'フルメッシュは n 台で n(n−1)/2 本。10 台なら 45 本で、1 台足すたびに全台の設定が要ります。']);
    return svg(720, 334, s, 'フルメッシュとルートリフレクタ');
  })();

  // ---------------------------------------------------------------- rt-bgp-policy
  const bgptab = svg(720, 372, term(20, 6, 680, [
    '#R1# show ip bgp',
    '     Network          Next Hop         Metric LocPrf Weight Path',
    '!*>   203.0.113.0/24   198.51.100.1          0    200      0 64500 64510 i',
    ' *                     192.0.2.1             0             0 64600 64510 i',
    ' *>i  10.10.0.0/16     10.255.0.3            0    100      0 i',
  ]) + table(20, 112, [160, 520], [
    ['記号・列', '意味'],
    ['**', '使える経路（next-hop に届く）'],
    ['>', 'ベストパス。これだけが経路表に入る'],
    ['i（左端）', 'iBGP で受けた経路'],
    ['LocPrf', 'Local Preference。空欄は既定の 100 として比べる'],
    ['Path の最後', 'i = network 文で出した経路、? = 再配布した経路'],
  ], { rh: 28, size: 12, mono: [0] }) + note(20, 296, 680, ['203.0.113.0/24 は 2 本受けていますが、ISP-A（198.51.100.1）側に LocPrf 200 を付けているので上が選ばれます。', 'LocPrf で差がついたので、AS-PATH の長さまでは比べていません。']), 'show ip bgp の読み方');

  // AS-PATH プリペンド
  const prepend = (() => {
    let s = '';
    s += dev(100, 140, 'router', '自社 R1', { sub: 'AS 65001' }) + dev(330, 62, 'isp', 'ISP-A（AS 64500）') + dev(330, 218, 'isp', 'ISP-B（AS 64600）') + dev(580, 140, 'cloud', '相手の AS');
    s += wire(130, 130, 286, 70, { w: 2 }) + wire(130, 150, 286, 212, { w: 2, label: 'プリペンド 2 回', along: true, off: -16, size: 11, lc: C.amber });
    s += wire(368, 70, 536, 132, { w: 2 }) + wire(368, 212, 536, 148, { w: 2 });
    s += side(536, 132, 368, 70, { c: 'g', w: 2.5, off: 13, trim: [8, 8] }) + side(286, 70, 130, 130, { c: 'g', w: 2.5, off: 13, trim: [8, 8] });
    s += t(460, 74, '入ってくる通信', { size: 11, fill: C.green, bold: true, anchor: 'middle' });
    s += table(20, 266, [440, 240], [
      ['相手が受け取る AS-PATH', '長さ'],
      ['ISP-A 経由: 64500 65001', '2 → こちらが選ばれる'],
      ['ISP-B 経由: 64600 65001 65001 65001', '4'],
    ], { rh: 28, size: 12, mono: [0], hl: (i) => i === 1 ? 'g' : null });
    s += t(20, 370, '!相手が /24 など細かい経路を別に受けていれば、AS-PATH より先に最長一致で決まります。', { size: 12 });
    return svg(720, 382, s, 'AS-PATH プリペンドの効き方');
  })();

  // prefix-list の ge / le
  const plist = svg(720, 330, table(20, 6, [320, 360], [
    ['prefix-list の書き方', '一致するもの'],
    ['permit 10.1.0.0/16', '10.1.0.0/16 ちょうどだけ'],
    ['permit 10.1.0.0/16 le 24', '10.1.0.0/16 の中で、長さ /16〜/24'],
    ['permit 10.1.0.0/16 ge 24', '10.1.0.0/16 の中で、長さ /24〜/32'],
    ['permit 10.1.0.0/16 ge 20 le 24', '10.1.0.0/16 の中で、長さ /20〜/24'],
    ['permit 0.0.0.0/0', 'デフォルトルートだけ'],
    ['permit 0.0.0.0/0 le 32', '全部'],
  ], { rh: 30, size: 12, mono: [0] }) + note(20, 228, 680, ['!最後に何も書かないと、残りは全部拒否です。', '!ISP から受ける経路を絞るときに、デフォルトルートの許可を書き忘れやすいです。', '出す経路は自社のプレフィックスだけを permit し、受ける経路ではプライベートアドレスと', '自社のアドレスを deny します。']), 'prefix-list の ge と le');

  // ---------------------------------------------------------------- rt-redist
  // tag で戻りを止める
  const tagloop = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 252, heads: ['① tag なし: 戻した経路が回る', '② tag で止める'], tones: ['r', 'g'] });
    const msg = [['BR1 が拠点の 10.5.0.0/16 を', 'OSPF に入れる。BR2 には', 'RIP（AD 120）と OSPF（AD 110）の', '両方から届き、OSPF 側を選ぶ。', '!BR2 は BR1 経由の遠回りを使い、', '!RIP 側へ戻すとループする。'],
      ['BR1 は入れるときに tag 100 を付ける。', 'BR2 は tag 100 の経路を', 'RIP へ戻さない。', '反対向きも、別の tag で', '同じように止める。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i];
      s += zone(x + 10, y + 40, 112, 200, 'OSPF', 'b') + zone(x + 256, y + 40, 140, 200, 'RIP', 'a');
      s += dev(x + 60, y + 140, 'router', 'コア') + dev(x + 190, y + 85, 'router', 'BR1') + dev(x + 190, y + 195, 'router', 'BR2', i === 1 ? { sub: 'tag 100 は戻さない' } : {}) + dev(x + 320, y + 140, 'router', '拠点', { sub: '10.5.0.0/16' });
      s += wire(x + 86, y + 128, x + 162, y + 95) + wire(x + 86, y + 152, x + 162, y + 185) + wire(x + 218, y + 95, x + 294, y + 128) + wire(x + 218, y + 185, x + 294, y + 152);
      if (i === 1) s += t(x + 190, y + 58, 'tag 100 を付ける', { size: 11, anchor: 'middle', fill: C.green, bold: true });
      s += side(x + 294, y + 128, x + 218, y + 95, { c: 'a', w: 2.2, off: 12, trim: [6, 6] }) + side(x + 162, y + 95, x + 86, y + 128, { c: 'a', w: 2.2, off: 12, trim: [6, 6] });
      s += side(x + 86, y + 152, x + 162, y + 185, { c: i === 0 ? 'r' : 'a', w: 2.2, off: 12, trim: [6, 6] });
      s += i === 0 ? side(x + 218, y + 185, x + 294, y + 152, { c: 'r', w: 2.2, off: 12, trim: [6, 6] }) : side(x + 218, y + 185, x + 294, y + 152, { c: 'r', w: 2.2, off: 12, trim: [6, 44], ng: true });
      s += note(x + 420, y + 44, 250, msg[i]);
    });
    return svg(720, 2 * 252 + 24 + 8, s, 'tag で戻りを止める');
  })();

  // E1 と E2
  const e1e2 = (() => {
    let s = '';
    s += dev(100, 130, 'router', 'R1') + dev(330, 60, 'router', 'ASBR-A', { sub: 'metric 20 で入れる' }) + dev(330, 200, 'router', 'ASBR-B', { sub: 'metric 10 で入れる' }) + dev(580, 130, 'cloud', '外部', { sub: '10.8.0.0/16' });
    s += wire(128, 120, 300, 66, { w: 2, label: 'コスト 10', along: true, size: 11 }) + wire(128, 140, 300, 194, { w: 2, label: 'コスト 50', along: true, off: -14, size: 11 });
    s += wire(360, 60, 536, 122, { w: 2 }) + wire(360, 200, 536, 138, { w: 2 });
    s += table(20, 262, [220, 220, 240], [
      ['', 'E2（既定）', 'E1'],
      ['ASBR-A 経由', '20', '10 + 20 = 30 ← 使う'],
      ['ASBR-B 経由', '10 ← 使う', '50 + 10 = 60'],
    ], { rh: 28, size: 12, boldCol: 0, hl: (i, j) => (i === 1 && j === 2) || (i === 2 && j === 1) ? 'g' : null });
    s += note(20, 358, 680, ['E2 は OSPF の中のコストを足さないので、遠い ASBR-B が選ばれます。', '!出口が複数あって近い方を使わせたいときは E1 にするか、両方の metric をそろえます。']);
    return svg(720, 412, s, 'E1 と E2 の違い');
  })();

  // ---------------------------------------------------------------- rt-pbr
  const pbrfail = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 224, heads: ['① 行き先の先で切れても、PBR は送り続ける', '② track で監視し、落ちたら通常の経路で送る'], tones: ['r', 'g'] });
    const msg = [['ゲストの通信は PBR で', 'ゲスト用回線へ送る。', '回線の先で切れても、', 'next-hop が見えている間は', '!PBR は送り続け、', '!ゲストの通信はすべて廃棄される。'],
      ['next-hop を track 付きで書く。', 'IP SLA の ping が届かなくなると', 'その next-hop は使われず、', '普通の経路（メイン回線）で', '送られる。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i];
      s += dev(x + 50, y + 120, 'pc', 'ゲスト PC') + dev(x + 175, y + 120, 'router', 'R1') + dev(x + 330, y + 68, 'isp', 'ゲスト用回線') + dev(x + 330, y + 178, 'isp', 'メイン回線');
      s += t(x + 330, y + 112, '先で切れている', { size: 11, anchor: 'middle', fill: C.red, bold: true });
      s += wire(x + 72, y + 120, x + 145, y + 120, { w: 2 }) + wire(x + 200, y + 109, x + 286, y + 74, { w: 2 }) + wire(x + 200, y + 131, x + 286, y + 172, { w: 2 });
      s += side(x + 72, y + 120, x + 145, y + 120, { c: 'b', w: 2.2, off: -12, trim: [4, 6] });
      s += i === 0 ? side(x + 200, y + 109, x + 286, y + 74, { c: 'r', w: 2.2, off: -12, trim: [6, 34], ng: true }) : side(x + 200, y + 131, x + 286, y + 172, { c: 'g', w: 2.2, off: 12, trim: [6, 8] });
      s += note(x + 420, y + 44, 250, msg[i]);
    });
    return svg(720, 2 * 224 + 24 + 8, s, '行き先が落ちたときの動き');
  })();

  // ---------------------------------------------------------------- rt-vrf
  const rdrt = svg(720, 344, t(20, 14, '網の中を通るパケット（ラベル 2 枚）', { size: 12, bold: true }) + pkt(20, 26, [['外側ラベル', 150, 'a', '出口の PE まで運ぶ'], ['内側ラベル', 150, 'b', 'どの VRF に渡すか'], ['お客さまの IP パケット', 380, 'k', '中身はそのまま']]) + table(20, 92, [130, 290, 260], [
    ['', '役割', '例'],
    ['RD', ['同じアドレスを網の中で', '区別するための前置き'], ['65000:1:10.1.0.0/24', '65000:2:10.1.0.0/24']],
    ['RT（export）', ['経路に付ける属性', '（拡張コミュニティ）'], '65000:1'],
    ['RT（import）', ['その RT の付いた経路を', '自分の VRF に取り込む'], '65000:1'],
  ], { rh: 44, size: 12, boldCol: 0, mono: [2] }) + note(20, 282, 680, ['RD は区別するためだけの番号で、どの VRF に入るかは RT で決まります。', 'RT の import を足すと、別の VRF の経路も取り込めます（共通のサーバだけ見せる、など）。']), 'RD・RT とラベル');

  NW.addLearnDeep({
    'rt-principle': {
      '最長一致': [{ h: '経路を引き直す（再帰参照）', fig: recur, body: `<p>経路表の next-hop が直結していないときは、その next-hop をもう一度経路表で引きます。実際の転送は CEF がこの結果をまとめて持っているので、パケットのたびに引き直すわけではありません。</p><p><code>show ip cef 10.9.1.5</code> で、最後にどの出口・どの next-hop が選ばれたかを確かめられます。</p>` }],
      'AD（アドミニストレーティブディスタンス）': [{ h: '比べる順番', fig: order, body: `<p>経路は「長さ → AD → メトリック」の順に選ばれます。AD とメトリックは、同じプレフィックスを複数の方法で知ったときに、経路表に入れる行を決めるためのものです。</p>` }],
    },
    'rt-static': {
      '戻りの経路': [{ h: 'next-hop と出口の書き方', fig: nhform, body: `<p>スタティックルートには next-hop の IP を書くのが基本です。出口のインターフェースだけを書く形は、ポイントツーポイントの回線やトンネル向けで、イーサネットでは思わぬ動きをします。</p>` }],
      '切り替わる流れ': [{ h: 'IP SLA と track', fig: sla, body: `<p>ポートが up のまま先で切れる障害（キャリアの中継区間の断など）では、スタティックルートは消えません。回線の先にある機器へ ping を送り続け、応答が無くなったら経路を消す仕組みを足します。</p><p class="pt">ping の宛先には、回線 A 向きの /32 のスタティックも書きます。書かないと、回線 B に切り替わった後に ping が回線 B 経由で届いてしまい、track が戻って回線 A の経路が復活し、切り替わりを繰り返します。</p>`, cfg: [['回線 A の先を ping で監視する', ['ip sla 1', ' icmp-echo 203.0.113.1 source-interface Gi0/0', ' frequency 5', 'ip sla schedule 1 life forever start-time now', 'track 1 ip sla 1 reachability', 'ip route 203.0.113.1 255.255.255.255 198.51.100.1', 'ip route 10.0.0.0 255.0.0.0 198.51.100.1 track 1', 'ip route 10.0.0.0 255.0.0.0 192.0.2.1 250']]] }],
    },
    'rt-ospf-adj': {
      '状態遷移': [{ h: '止まった状態から原因を絞る', fig: ospfst, body: `<p><code>show ip ospf neighbor</code> の State 欄を見れば、どの段階で止まっているかが分かり、原因はかなり絞れます。</p>` }],
      'Hello で確かめ合う項目': [{ h: 'DR と BDR', fig: drbdr, body: `<p>スイッチでつながったセグメントでは、全員が全員と FULL になると LSA のやり取りが増えるので、代表（DR）と予備（BDR）を決めます。ほかのルータは DR / BDR とだけ FULL になります。</p><p class="pt">DR は、後から priority の高いルータが来ても入れ替わりません。決めた機器を DR にしたいときは、OSPF を起動する順番も手順書に書きます。</p>`, cfg: [['ルータ 2 台だけのリンク', ['interface Gi0/1', ' ip ospf network point-to-point']]] }],
    },
    'rt-ospf-design': {
      'エリア': [{ h: 'LSA とエリアの種類', fig: lsa, body: `<p>エリアを分けると、エリアの外へは Type 3 の「ネットワークの一覧」だけが出ていきます。stub 系のエリアにすると、さらに外部経路を入れずにデフォルトルートで済ませられます。</p><p><code>show ip ospf database</code> で、どの Type の LSA がいくつあるかを見ると、エリアの設計どおりになっているかを確かめられます。</p>` }],
      'コストと参照帯域': [{ h: 'LAG のメンバが減るとコストが変わる', fig: lagcost, body: `<p>LAG（Po）の帯域は、動いているメンバの合計で計算されます。参照帯域を大きくしてコストに帯域の差が出るようにすると、メンバが 1 本切れただけでコストが変わり、経路が移ることがあります。</p><p class="pt">移したくないときは、Po に <code>ip ospf cost</code> で固定の値を書きます。帯域が減ったら避けたいときは自動のままにします。どちらにするかは設計で決めます。</p>` }],
    },
    'rt-bgp-peer': {
      'ピアの状態': [{ h: '止まった状態から原因を絞る', fig: bgpst, body: `<p><code>show ip bgp summary</code> の State/PfxRcd 欄に、数字ではなく状態名が出ているピアは経路を交換していません。</p>` }],
      'eBGP と iBGP': [{ h: 'フルメッシュとルートリフレクタ', fig: rr, body: `<p>iBGP の台数が増えたら RR を置き、ほかのルータは RR とだけ張ります。RR が止まると経路が配られなくなるので、RR は 2 台にして、クライアントは両方と張ります。</p>`, cfg: [['RR 側の設定（クライアントごと）', ['router bgp 65001', ' neighbor 10.255.0.2 remote-as 65001', ' neighbor 10.255.0.2 update-source Loopback0', ' neighbor 10.255.0.2 route-reflector-client']]] }],
    },
    'rt-bgp-policy': {
      'ベストパスの選び方': [{ h: 'show ip bgp の読み方', fig: bgptab, body: `<p>BGP は同じ宛先を複数受けると、ベストパスの 1 本だけを経路表に入れます。どれが選ばれたかは、行頭の「&gt;」で分かります。</p><p>なぜその経路が選ばれたかは、<code>show ip bgp 203.0.113.0</code> で宛先ごとに詳しく見られます。</p>` }],
      '出ていく通信と入ってくる通信': [{ h: 'AS-PATH プリペンドの効き方', fig: prepend, body: `<p>入ってくる通信は相手の AS が選ぶので、こちらにできるのは、使いたくない側の経路を相手に選ばれにくくすることです。よく使うのが、使いたくない側に出す経路の AS-PATH に自分の AS 番号を追加して長くするプリペンドです。</p><p>相手が Local Preference で決めている場合は、プリペンドは効きません。ISP によっては BGP コミュニティで相手側の LP を変えられるので、ISP の資料を確かめます。</p>`, cfg: [['ISP-B へ出す経路の AS-PATH を長くする', ['route-map TO-ISPB permit 10', ' set as-path prepend 65001 65001', 'router bgp 65001', ' neighbor 192.0.2.1 route-map TO-ISPB out']]] }],
      'フィルタ': [{ h: 'prefix-list の ge と le', fig: plist, body: `<p>BGP の経路フィルタには prefix-list を使います。ACL と違って、プレフィックスの長さまで条件にできます。</p>` }],
    },
    'rt-redist': {
      '再配布': [{ h: 'E1 と E2 の違い', fig: e1e2, body: `<p>再配布した経路には、入れるときに決めた値（seed metric）が付きます。E2 はこの値だけで比べ、E1 は OSPF の中のコストを足して比べます。</p>` }],
      '相互再配布のループ': [{ h: 'tag で戻りを止める', fig: tagloop, body: `<p>境界のルータが 2 台以上あると、片方が入れた経路がもう片方から元の側へ戻ってきます。AD の違いで、境界のルータ自身が遠回りの経路を選ぶこともあります。</p><p>入れるときに tag を付け、反対側の境界で「その tag は戻さない」と書くのが一般的です。</p>`, cfg: [['BR1: 入れるときに tag を付ける', ['route-map RIP-TO-OSPF permit 10', ' set tag 100', 'router ospf 1', ' redistribute rip subnets route-map RIP-TO-OSPF']], ['BR2: tag 100 は戻さない', ['route-map OSPF-TO-RIP deny 10', ' match tag 100', 'route-map OSPF-TO-RIP permit 20', 'router rip', ' redistribute ospf 1 metric 3 route-map OSPF-TO-RIP']]] }],
    },
    'rt-pbr': {
      '設定の形': [{ h: '行き先が落ちたときの動き', fig: pbrfail, body: `<p>PBR の next-hop が直結のネットワークに見えている限り、その先が切れていても PBR は送り続けます。回線の先まで監視するには、IP SLA と track を組み合わせます。</p><p class="pt">落ちたときに普通の経路で送ってよいか（ゲストの通信がメイン回線を通ってよいか）は、設計で決めておきます。通したくない場合は、track が down になったら廃棄する書き方にします。</p>`, cfg: [['track 付きの next-hop', ['route-map GUEST permit 10', ' match ip address GUEST-NET', ' set ip next-hop verify-availability 203.0.113.1 1 track 1', 'interface Gi0/2', ' ip policy route-map GUEST']]] }],
    },
    'rt-vrf': {
      'MPLS L3VPN': [{ h: 'RD・RT とラベル', fig: rdrt, body: `<p>キャリアの網の中では、お客さまごとに同じアドレスが使われていても区別できるように、経路に RD を付けて運びます。どのお客さまの VRF に入れるかは RT で決めます。</p><p>パケットには 2 枚のラベルが付きます。外側は出口の PE まで運ぶため、内側は出口の PE がどの VRF に渡すかを決めるためです。</p>` }],
    },
  });
})();
