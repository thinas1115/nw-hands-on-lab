// スキルツリーのサブの空の節を埋める新しいスキルの教材（Issue #135）: EIGRP・マルチキャスト・SD-WAN。
// 中身は docs/research/rt/rt-eigrp.md・rt-mcast.md・wan-sdwan.md。
// 図は「図にする動作」の 1 項目に 1 枚で、節に memo: '<スキルID>:<番号>' を書く（tools/memo_figs.js）。
(function () {
  const { svg, t, box, line, wire, arrow, side, dev, table, seq, term, termH, termAt, termNums, panels, zone, ng, ok, pkt, C } = NW.K;
  const S = (h, memo, fig, body, o = {}) => Object.assign({ h, memo, fig, body: NW.body4(body, h) }, o);
  const code = s => `<code>${s}</code>`;
  const L = {};
  const HW = { router: 30, switch: 32, l3: 32, fw: 28, pc: 22, server: 18, cloud: 44, isp: 44, phone: 24, ap: 24 };
  const cl = (k, d) => k === 'cloud' || k === 'isp' ? (d < 0 ? 44 : 38) : HW[k];
  const FC = { b: C.blue, g: C.green, r: C.red, k: C.sub };
  // 横一列の機器と、その間のケーブル。devs = [[x, kind, name, sub], ...]
  const row = (y, devs, o = {}) => {
    let s = devs.map(([x, k, n, sub]) => dev(x, y, k, n, { sub })).join('');
    for (let i = 0; i + 1 < devs.length; i++) { const [x1, k1] = devs[i], [x2, k2] = devs[i + 1]; s += wire(x1 + cl(k1, 1), y, x2 - cl(k2, -1), y, { c: (o.c || [])[i] || 'k', dash: (o.dash || [])[i] }); }
    return s;
  };
  // devs[i] から devs[j] への、ケーブルと平行な矢印と文字。off 負は上、正は下
  const flow = (y, devs, i, j, label, c = 'b', o = {}) => {
    const [x1, k1] = devs[i], [x2, k2] = devs[j], d = x2 > x1 ? 1 : -1;
    const off = o.off ?? -18;
    return side(x1 + d * cl(k1, d), y, x2 - d * cl(k2, -d), y, Object.assign({ c, trim: [4, 4] }, o, { off: off * d })) + (label ? t((x1 + x2) / 2, y + off + (off < 0 ? -8 : 18), label, { size: 11.5, anchor: 'middle', fill: FC[c] }) : '');
  };
  // 2 点を結ぶケーブル（機器の縁で止める）。r1・r2 は機器の中心からの距離
  const link = (x1, y1, x2, y2, r1, r2, o = {}) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; return wire(x1 + ux * r1, y1 + uy * r1, x2 - ux * r2, y2 - uy * r2, o); };
  const linkArrow = (x1, y1, x2, y2, r1, r2, o = {}) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; return side(x1 + ux * r1, y1 + uy * r1, x2 - ux * r2, y2 - uy * r2, Object.assign({ trim: [4, 4] }, o)); };

  // ================================================================ rt-eigrp
  const eigrpWhat = (() => {
    const P = panels(2, { dir: 'v', h: 200, heads: ['① EIGRP: 隣接が知らせた距離に、自分からその隣接までのコストを足す', '② OSPF: 全ルータが同じ地図（LSDB）を持ち、自分で最短経路を計算する'], tones: ['b', 'k'], arrow: false });
    let s = P.s, y = P.ys[0] + 100;
    const A = [[90, 'router', 'R1'], [330, 'router', 'R2'], [580, 'switch', '10.21.0.0/24']];
    s += row(y, A);
    s += flow(y, A, 1, 0, '「10.21.0.0/24 は 2816」（R2 の距離 = RD）', 'b', { off: -22 });
    s += t(210, y + 30, 'リンクのコスト 256', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += box(30, y + 48, 360, 30, 'R1 の距離 = 2816 + 256 = 3072', { c: 'b', size: 12, bold: true });
    y = P.ys[1] + 96;
    const B = [[90, 'router', 'R1'], [330, 'router', 'R2'], [580, 'router', 'R3']];
    s += row(y, B);
    s += flow(y, B, 1, 0, 'LSA（リンクの情報）', 'k', { off: -22 }) + flow(y, B, 2, 1, 'LSA', 'k', { off: -22 });
    s += t(330, y + 60, '3 台とも同じ LSDB を持ち、それぞれが SPF で自分からの最短経路を計算する', { size: 11.5, anchor: 'middle', fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, 'EIGRP の経路の選び方（OSPF との違い）');
  })();
  const eigrpNbr = (() => {
    const P = panels(2, { dir: 'v', h: 150, heads: ['① AS 番号と K 値が一致 → 隣接になる', '② AS 番号が違う（100 と 200） → 隣接にならない'], tones: ['g', 'r'], arrow: false });
    let s = P.s;
    [[0, 100, 'g'], [1, 200, 'r']].forEach(([i, as2, c]) => {
      const y = P.ys[i] + 76, D = [[150, 'router', 'HQ-R1', 'AS 100・K1=K3=1'], [560, 'router', 'BR21-R1', `AS ${as2}・K1=K3=1`]];
      s += row(y, D);
      s += side(180, y, 530, y, { c: 'k', off: -16, trim: [6, 6] }) + t(355, y - 26, 'Hello（224.0.0.10、5 秒ごと）', { size: 11.5, anchor: 'middle', fill: C.sub });
      s += side(530, y, 180, y, { c: 'k', off: -16, trim: [6, 6] });
      s += i === 0 ? ok(300, y + 54) + t(316, y + 52, '隣接（Hold 15 秒）', { size: 12, fill: C.green, bold: true }) : ng(260, y + 56) + t(276, y + 52, 'AS が違うので隣接にならない', { size: 12, fill: C.red, bold: true });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'EIGRP の隣接の条件');
  })();
  // R1 と 3 台の隣接 A・B・C、宛先 10.21.0.0/24
  const fsNet = (x0, y0, o = {}) => {
    const R1 = [x0 + 70, y0 + 110], N = [[x0 + 260, y0 + 30, 'A'], [x0 + 260, y0 + 110, 'B'], [x0 + 260, y0 + 190, 'C']], D = [x0 + 460, y0 + 110];
    let s = dev(R1[0], R1[1], 'router', 'R1') + dev(D[0], D[1], 'switch', '10.21.0.0/24');
    N.forEach(([x, y, n], i) => {
      const c = (o.c || [])[i] || 'k', down = (o.down || []).includes(i);
      s += dev(x, y, 'router', n) + link(R1[0], R1[1], x, y, 30, 30, { c: down ? 'r' : c, dash: down }) + link(x, y, D[0], D[1], 30, 34, { c: 'k' });
      if (down) s += ng((R1[0] + x) / 2 - 12, (R1[1] + y) / 2 - 6);
    });
    return s;
  };
  const eigrpFs = (() => {
    let s = fsNet(20, 0, { c: ['b', 'g', 'k'] });
    const rows = [['隣接', 'RD（隣接の距離）', 'R1 からの距離', 'RD < FD（3072）か', '役割'], ['A', '2816', '3072（最小）', '―', 'Successor'], ['B', '2560', '3584', '2560 < 3072 ○', 'Feasible Successor'], ['C', '3328', '4096', '3328 ≥ 3072 ✕', '予備にならない']];
    s += table(20, 250, [70, 140, 130, 170, 170], rows, { rh: 30, hl: (i, j) => i === 1 && j === 4 ? 'b' : i === 2 && j === 4 ? 'g' : i === 3 && j === 3 ? 'r' : null });
    s += t(20, 386, ['FD（Feasible Distance）は、R1 からの距離の最小値 3072。隣接の RD が FD より小さければ、', 'その隣接は宛先まで R1 を通らない（ループしない）ので、予備の経路（Feasible Successor）にできる。'], { size: 12 });
    return svg(720, 420, s, 'FD・RD と Feasibility Condition');
  })();
  const eigrpSwitch = (() => {
    const P = panels(2, { dir: 'v', h: 290, heads: ['① A が落ち、Feasible Successor（B）がある → 問い合わせずにすぐ B へ', '② A が落ち、Feasible Successor がない → Active になり、隣接に Query を送って待つ'], tones: ['g', 'r'] });
    let s = P.s;
    s += fsNet(20, P.ys[0] + 34, { c: ['k', 'g', 'k'], down: [0] });
    s += t(510, P.ys[0] + 120, ['経路は Passive のまま', 'B を Successor にする', '（Query を送らない）'], { size: 12, fill: C.green });
    const y = P.ys[1] + 34;
    s += fsNet(20, y, { down: [0] });
    s += linkArrow(90, y + 110, 280, y + 110, 30, 30, { c: 'r', off: -12 }) + linkArrow(90, y + 110, 280, y + 190, 30, 30, { c: 'r', off: -12 });
    s += t(40, y + 160, 'Query（B と C へ）', { size: 11.5, fill: C.red });
    s += t(510, y + 14, ['経路は Active（使えない）', 'B・C から Reply が', '揃うまで待つ', '3 分（Cisco）続くと SIA で', '隣接をリセット'], { size: 12, fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, '最適経路の隣接が落ちたとき');
  })();
  const eigrpStub = (() => {
    const P = panels(2, { dir: 'v', h: 254, heads: ['① スタブなし: 本社の経路が消えると、全拠点に Query が広がる', '② 拠点を eigrp stub にする: 拠点には Query を送らない'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 70, H = [160, y + 65], Bs = [[560, y], [560, y + 65], [560, y + 130]];
      s += dev(H[0], H[1], 'router', 'HQ-R1', { sub: '10.0.50.0/24 が消えた' });
      Bs.forEach(([x, yy], k) => {
        s += dev(x, yy, 'router', `BR2${k + 1}-R1`, { sub: i ? 'stub' : '' }) + link(H[0], H[1], x, yy, 30, 30);
        if (i === 0) s += linkArrow(H[0], H[1], x, yy, 30, 30, { c: 'r', off: -12 });
      });
      s += t(40, y + 140, i === 0 ? 'Query を 3 拠点へ' : 'Query を送らない', { size: 12, fill: i ? C.green : C.red, bold: true });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'EIGRP スタブ');
  })();
  const eigrpVar = (() => {
    let s = fsNet(20, 0, { c: ['b', 'g', 'k'] });
    s += box(520, 60, 180, 100, ['variance 2', '', '使う上限 = 3072 × 2', '= 6144 未満'], { c: 'b', size: 12 });
    const rows = [['隣接', 'R1 からの距離', '6144 未満か', 'Feasible Successor か', '負荷分散に使うか'], ['A', '3072', '○', 'Successor', '使う'], ['B', '3584', '○', '○', '使う'], ['C', '4096', '○', '✕（RD 3328 ≥ FD）', '使わない']];
    s += table(20, 250, [70, 130, 110, 200, 170], rows, { rh: 30, hl: (i, j) => j === 4 ? (i === 3 ? 'r' : i ? 'g' : null) : null });
    s += t(20, 386, 'C は距離が上限より小さいが、Feasible Successor でないので使わない（Cisco の文書）。', { size: 12 });
    return svg(720, 400, s, 'variance: 不等コスト負荷分散');
  })();
  const eigrpMig = (() => {
    let s = '';
    const y = 70;
    s += dev(120, y, 'router', 'BR21-R1', { sub: '拠点（EIGRP のまま）' }) + dev(380, y, 'router', 'HQ-R1', { sub: 'EIGRP と OSPF の両方' }) + dev(620, y, 'l3', 'CORE1', { sub: 'OSPF に移行済み' });
    s += wire(150, y, 350, y, { c: 'k' }) + wire(410, y, 588, y, { c: 'k' });
    s += t(250, y - 14, 'EIGRP AS 100', { size: 11.5, anchor: 'middle', fill: C.sub }) + t(500, y - 14, 'OSPF エリア 0', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += t(20, y + 76, 'HQ-R1 が同じ宛先 10.21.0.0/24 を 2 つのプロトコルから受け取ったとき、AD（管理距離）の小さい方を経路表に入れる', { size: 12, bold: true });
    const rows = [['経路の種類', '表示', 'AD', 'どこから来たか'], ['EIGRP 内部', 'D', '90', 'EIGRP の中で広告された経路'], ['OSPF', 'O', '110', 'OSPF の中で広告された経路'], ['EIGRP 外部', 'D EX', '170', 'OSPF などから EIGRP に再配布された経路']];
    s += table(20, y + 92, [140, 90, 70, 380], rows, { rh: 30, hl: (i, j) => i === 1 && j < 3 ? 'g' : null });
    s += t(20, y + 236, ['10.21.0.0/24 は EIGRP 内部（90）で選ばれる。OSPF から EIGRP に再配布した経路は D EX（170）になり、', 'OSPF（110）より優先されない。移行中は両方の経路表を見て、どちらで載っているかを確かめる。'], { size: 12 });
    return svg(720, y + 276, s, 'OSPF への移行中の経路の選ばれ方（AD）');
  })();
  const eigrpEx = (() => {
    let s = '';
    const D = [[120, 'router', 'HQ-R1', '172.16.21.1'], [400, 'router', 'BR21-R1', '172.16.21.2・stub'], [620, 'switch', '拠点 LAN', '10.21.0.0/24']];
    s += zone(20, 10, 680, 110, 'EIGRP AS 100', 'k') + row(66, D);
    const V = ['#HQ-R1#show ip eigrp topology 10.21.0.0/24', 'P 10.21.0.0/24, 1 successors, FD is 3072', '        via 172.16.21.2 (3072/2816), GigabitEthernet0/0/1', '#HQ-R1#show ip route 10.21.0.0', 'D     10.21.0.0/24 [90/3072] via 172.16.21.2, 00:12:41, Gi0/0/1'];
    const y0 = 140, A = termAt(20, y0);
    s += term(20, y0, 560, V);
    const l1 = V[1], l2 = V[2], l4 = V[4];
    s += termNums(A, V, [[[[1, 0, 1]], 1], [[[2, l2.indexOf('('), l2.indexOf(')') + 1]], 3], [[[4, 0, 1], [4, l4.indexOf('['), l4.indexOf(']') + 1]], 4, 'g']], { x: 600 });
    s += termNums(A, V, [[[[1, l1.indexOf('FD'), l1.length]], 2]], { x: 632 });
    s += t(20, y0 + termH(V.length) + 24, ['① P = Passive（Successor がいて使える）　② FD = HQ-R1 からの最小の距離', '③ (その隣接を通った距離 / 隣接の RD)　④ 経路表に D（EIGRP 内部、AD 90）で載る'], { size: 12 });
    return svg(720, y0 + termH(V.length) + 64, s, '使用例: 本社と拠点の EIGRP');
  })();

  L['rt-eigrp'] = {
    lead: 'EIGRP は Cisco が作った距離ベクトル型のルーティングプロトコルです（RFC 7868）。隣接が知らせた距離に自分のコストを足して経路を選び、ループしない予備の経路を前もって持ちます。'
      + '<ul class="lead-pts"><li>新しい網では OSPF を使うことが多く、EIGRP は既存網の運用と OSPF への移行で読みます。</li><li>隣接には AS 番号と K 値の一致が必要です。</li><li>予備の経路（Feasible Successor）があれば、問い合わせずに切り替わります。</li><li>拠点ルータは stub にして Query の範囲を狭めます。</li></ul>',
    secs: [
      S('EIGRP とは', 'rt-eigrp:1', eigrpWhat, {
        need: '古い網で、経路表に D や D EX の経路が並んでいても、どこから来たのか、なぜその経路が選ばれたのかを読めないと、障害の切り分けが止まります。',
        what: 'EIGRP（Enhanced Interior Gateway Routing Protocol）は、隣接ルータが知らせた宛先までの距離（Reported Distance、RD）に、自分からその隣接までのコストを足して経路を選ぶ距離ベクトル型の IGP です（RFC 7868）。OSPF のように全体の地図は持ちません。',
        result: '図の R1 は、R2 が知らせた 2816 にリンクの 256 を足した 3072 を、10.21.0.0/24 までの距離にします。',
        check: code('show ip route eigrp') + ' で D の経路を、' + code('show ip eigrp topology') + ' で隣接ごとの距離を見ます。',
      }),
      S('隣接の確立', 'rt-eigrp:2', eigrpNbr, {
        need: '隣接にならないと経路を交換しません。設定を見比べずに再起動を繰り返しても直りません。',
        what: 'EIGRP は Hello を 224.0.0.10（IP プロトコル番号 88）に 5 秒ごとに送ります。Hold Time の既定は Hello の 3 倍の 15 秒です。AS 番号と K 値（メトリックの係数）が一致すると隣接になります（RFC 7868 5.3.2・6.1 節）。',
        result: '② のように AS 番号が 100 と 200 では、Hello は届いても隣接になりません。',
        check: code('show ip eigrp neighbors') + ' に相手のアドレスと IF が載るか、' + code('show ip protocols') + ' で AS 番号と K 値を見ます。',
      }, { cfg: [['BR21-R1', ['router eigrp 100', ' network 10.21.0.0 0.0.0.255', ' network 172.16.21.0 0.0.0.3']]] }),
      S('FD・RD と Feasibility Condition', 'rt-eigrp:3', eigrpFs, {
        need: '隣接が落ちたときにすぐ切り替わるかどうかは、予備の経路を前もって持っているかで決まります。',
        what: 'FD（Feasible Distance）は自分から宛先までの最小の距離、RD は隣接が知らせた距離です。隣接の RD が自分の FD より小さいこと（Feasibility Condition）を満たせば、その隣接は自分を通らずに宛先に届くので、ループしない予備の経路（Feasible Successor）になります（RFC 7868 2.2・3.2 節）。',
        result: '図では A が Successor（今使う次ホップ）、B が Feasible Successor です。C は RD 3328 が FD 3072 以上なので予備になりません。',
        check: code('show ip eigrp topology') + ' の via 行の (距離/RD) を、FD と比べます。',
      }),
      S('切り替えと Active', 'rt-eigrp:4', eigrpSwitch, {
        need: 'Feasible Successor がないと、切り替えに時間がかかり、問い合わせの応答が遅いと隣接まで落ちます。',
        what: 'Successor の隣接が落ちたとき、Feasible Successor があれば問い合わせずにそれを使います（Passive のまま）。なければ経路は Active になり、隣接に Query を送って Reply を待ちます。Active が 3 分続くと Stuck-in-Active（SIA）となり、応答しない隣接をリセットします（RFC 7868 4.4.1 節、Cisco の実装）。',
        result: '① はすぐ B に切り替わり、② は Reply が揃うまでこの宛先に届きません。',
        check: code('show ip eigrp topology active') + ' で Active の経路を、ログの ' + code('%DUAL-5-NBRCHANGE') + ' で隣接のリセットを見ます。',
      }),
      S('スタブ', 'rt-eigrp:5', eigrpStub, {
        need: '拠点が多い網では、本社の経路が 1 本消えただけで全拠点に Query が広がり、応答の遅れから SIA で隣接が落ちることがあります。',
        what: '拠点ルータに ' + code('eigrp stub') + ' を設定すると、拠点ルータは隣接にスタブであることを知らせ、本社のルータはそこに Query を送りません（Cisco の設定ガイド）。',
        result: 'Query は本社の中だけで処理され、拠点の数が増えても切り替えの範囲が広がりません。拠点に送る経路を減らすには、本社側で集約を設定します（スタブだけでは減りません）。',
        check: '本社で ' + code('show ip eigrp neighbors detail') + ' を実行し、拠点ルータに Stub Peer と表示されるかを見ます。',
      }, { cfg: [['BR21-R1', ['router eigrp 100', ' eigrp stub connected summary']]] }),
      S('variance（不等コスト負荷分散）', 'rt-eigrp:6', eigrpVar, {
        need: '距離の違う 2 本の回線を、片方を待機にせず両方使いたい場面があります。',
        what: code('variance n') + ' は、最小の距離の n 倍未満の経路も負荷分散に使います。ただし Feasible Successor の経路だけです（Cisco の文書）。',
        result: 'variance 2 では上限 6144 未満の A・B を使い、C は上限未満でも Feasible Successor でないので使いません。',
        check: code('show ip route 10.21.0.0') + ' で、次ホップが 2 つ載り、それぞれの traffic share count を見ます。',
      }),
      S('OSPF への移行と AD', 'rt-eigrp:7', eigrpMig, {
        need: '移行中は EIGRP と OSPF が同じルータで動き、同じ宛先を両方から受け取ります。どちらが使われるかを読み違えると、切り替えの確認を誤ります。',
        what: 'ルータは同じ宛先の経路をプロトコルから複数受け取ると、AD（管理距離）の小さい方を経路表に入れます。EIGRP 内部は 90、OSPF は 110、EIGRP 外部（再配布された経路）は 170 です（Cisco の FAQ の ' + code('Distance: internal 90 external 170') + '）。',
        result: '移行の順番によって、OSPF の経路が D EX より優先される、EIGRP 内部が OSPF より優先される、という違いが出ます。再配布は rt-redist の範囲です。',
        check: code('show ip route 10.21.0.0') + ' の先頭の文字（D / O / D EX）と [AD/メトリック] を見ます。',
      }),
      S('使用例: 本社と拠点の EIGRP', 'rt-eigrp:8', eigrpEx, {
        need: '本社 HQ-R1 と拠点 BR21-R1 が EIGRP の AS 100 で経路を交換している既存網です。',
        what: 'HQ-R1 の ' + code('show ip eigrp topology') + ' で、拠点 LAN 10.21.0.0/24 が Passive で、Successor が 1 つ、FD が 3072 であることを読みます。',
        result: '経路表には D（AD 90、メトリック 3072）で載ります。BR21-R1 は stub なので、本社の別の経路が消えても Query は来ません。',
        check: '①〜④ を、' + code('show ip eigrp topology') + ' と ' + code('show ip route') + ' の出力で確かめます。',
      }),
    ],
    cmds: [
      ['show ip eigrp neighbors', '隣接のアドレス・IF・Hold・Uptime'],
      ['show ip eigrp topology', '宛先ごとの P / A、FD、via 行の (距離/RD)'],
      ['show ip route eigrp', 'D（AD 90）と D EX（AD 170）の経路'],
      ['show ip protocols', 'AS 番号、K 値、AD、スタブ'],
    ],
    pitfalls: [
      '両端で AS 番号を変えて設定し、隣接にならない。',
      '拠点をスタブにせず、本社の経路が 1 本消えただけで多くの拠点に Query が広がる。',
      'variance を設定すれば、Feasible Successor でない経路も使われると思い込む。',
      '移行中、OSPF から再配布した D EX（170）と OSPF（110）の優先を読み違える。',
    ],
  };

  // ================================================================ rt-mcast
  const mcWhat = (() => {
    const P = panels(2, { dir: 'v', h: 220, heads: ['① ユニキャスト: 受信者の数だけ送信元が同じデータを送る', '② マルチキャスト: 送信元は 1 本だけ送り、ルータ・スイッチが必要な所で複製する'], tones: ['k', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 110, S0 = [80, y], R = [300, y], Ps = [[560, y - 60], [560, y], [560, y + 60]];
      s += dev(S0[0], S0[1], 'server', '配信サーバ') + dev(R[0], R[1], 'router', 'ルータ') + link(S0[0], S0[1], R[0], R[1], 18, 30);
      Ps.forEach(([x, yy], k) => { s += dev(x, yy, 'pc', '') + t(x + 30, yy + 4, `受信 PC ${k + 1}`, { size: 11.5 }) + link(R[0], R[1], x, yy, 30, 24); });
      if (i === 0) { [-12, 0, 12].forEach(d => { s += line(104, y + d - 4, 264, y + d - 4, { c: 'r', w: 1.4 }); }); s += t(184, y - 30, '同じデータを 3 本', { size: 11.5, fill: C.red, anchor: 'middle' }); }
      else { s += side(98, y, 270, y, { c: 'g', off: -14, trim: [4, 4] }) + t(184, y - 30, '1 本（宛先 239.1.1.1）', { size: 11.5, fill: C.green, anchor: 'middle' }); s += t(300, y + 54, 'ここで 3 つに複製', { size: 11.5, fill: C.green, anchor: 'middle' }); }
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'マルチキャストとは');
  })();
  const mcIgmp = (() => {
    let s = '';
    s += seq([['ルータ（Querier）', 150], ['受信 PC', 450]], [
      ['ルータ（Querier）', '受信 PC', 'Membership Query（宛先 224.0.0.1）', 'k'],
      ['受信 PC', 'ルータ（Querier）', 'Report: 239.1.1.1 を受信したい（宛先 224.0.0.22）', 'b'],
      ['ルータ（Querier）', 'ルータ（Querier）', 'この IF に 239.1.1.1 の受信者がいると記録', 'g'],
    ], { y: 10, gap: 42 });
    s += t(20, 196, ['IGMP は端末とルータの間のプロトコル（IPv4 のプロトコル番号 2、TTL 1）。ルータは定期的に Query を', '送り、端末は受信したいグループを Report で答える。同じセグメントに複数のルータがいれば、', 'IP アドレスの小さい方が Querier になる。'], { size: 12 });
    return svg(720, 256, s, 'IGMP: 受信したいグループをルータに伝える');
  })();
  const mcSnoop = (() => {
    const P = panels(2, { dir: 'v', h: 230, heads: ['① IGMP スヌーピングなし: 全ポートに流す（ブロードキャストと同じ）', '② IGMP スヌーピングあり: Report を受けたポートとルータのポートだけ'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 120, Sw = [330, y];
      s += dev(100, y, 'router', 'ルータ') + wire(130, y, 298, y, { c: 'k' }) + dev(Sw[0], Sw[1], 'switch', 'ACC-1F');
      s += side(130, y, 298, y, { c: 'b', off: -14, trim: [4, 4] }) + t(214, y - 26, '239.1.1.1', { size: 11.5, fill: C.blue, anchor: 'middle' });
      const Ps = [[560, y - 56, '受信 PC'], [560, y, 'PC（受信しない）'], [560, y + 56, 'PC（受信しない）']];
      Ps.forEach(([x, yy, n], k) => {
        const go = i === 0 || k === 0;
        s += dev(x, yy, 'pc', '') + t(x + 30, yy + 4, n, { size: 11.5 }) + link(Sw[0], Sw[1], x, yy, 32, 24);
        if (go) s += linkArrow(Sw[0], Sw[1], x, yy, 32, 24, { c: i === 0 && k ? 'r' : 'g', off: -10 });
      });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'IGMP スヌーピング');
  })();
  // 送信元 - DR(S) - RP - DR(R) - 受信 PC。三角形に近い配置
  const pimNet = (x0, y0) => {
    const N = { S: [x0 + 60, y0 + 170], DS: [x0 + 190, y0 + 170], RP: [x0 + 340, y0 + 50], DR: [x0 + 500, y0 + 170], PC: [x0 + 630, y0 + 170], M: [x0 + 340, y0 + 170] };
    let s = dev(N.S[0], N.S[1], 'server', '送信元', { sub: '10.0.50.10' }) + dev(N.DS[0], N.DS[1], 'router', 'DR（送信側）') + dev(N.RP[0], N.RP[1], 'router', 'RP', { sub: '10.0.255.1' }) + dev(N.M[0], N.M[1], 'router', 'R-M') + dev(N.DR[0], N.DR[1], 'router', 'DR（受信側）') + dev(N.PC[0], N.PC[1], 'pc', '受信 PC');
    s += link(...N.S, ...N.DS, 18, 30) + link(...N.DS, ...N.RP, 30, 30) + link(...N.RP, ...N.DR, 30, 30) + link(...N.DS, ...N.M, 30, 30) + link(...N.M, ...N.DR, 30, 30) + link(...N.DR, ...N.PC, 30, 22);
    return { s, N };
  };
  const mcShared = (() => {
    const { s: s0, N } = pimNet(20, 0);
    let s = s0;
    s += linkArrow(...N.DR, ...N.RP, 30, 30, { c: 'b', off: 12 }) + t(N.DR[0] + 4, N.RP[1] + 56, '(*,239.1.1.1) Join', { size: 11.5, fill: C.blue });
    s += linkArrow(...N.DS, ...N.RP, 30, 30, { c: 'k', off: -12, dash: true }) + t(N.DS[0] - 110, N.RP[1] + 56, 'Register（ユニキャスト）', { size: 11.5, fill: C.sub });
    s += linkArrow(...N.RP, ...N.DR, 30, 30, { c: 'g', off: 12 });
    s += t(20, 254, ['受信側の DR は RP に向けて (*,G) の Join を送り、RP を根とする共有の木を作る。送信側の DR は、データを', 'Register に入れて RP にユニキャストで送り、RP が共有の木に流す（RFC 7761 3.1 節）。'], { size: 12 });
    return svg(720, 294, s, 'PIM-SM の共有の木（RP 経由）');
  })();
  const mcSpt = (() => {
    const P = panels(2, { dir: 'v', h: 270, heads: ['① 最初: 送信元 → DR（送信側）→ RP → DR（受信側）', '② (S,G) の Join で最短経路の木（SPT）に切り替え、RP 経由は Prune で止める'], tones: ['k', 'g'] });
    let s = P.s;
    let { s: a, N } = pimNet(20, P.ys[0] + 30); s += a;
    s += linkArrow(...N.DS, ...N.RP, 30, 30, { c: 'b', off: -12 }) + linkArrow(...N.RP, ...N.DR, 30, 30, { c: 'b', off: -12 });
    ({ s: a, N } = pimNet(20, P.ys[1] + 30)); s += a;
    s += linkArrow(...N.DR, ...N.M, 30, 30, { c: 'g', off: -14 }) + t(N.M[0] + 80, N.M[1] + 36, '(S,G) Join', { size: 11.5, fill: C.green, anchor: 'middle' });
    s += linkArrow(...N.DS, ...N.M, 30, 30, { c: 'g', off: -14 }) + linkArrow(...N.M, ...N.DR, 30, 30, { c: 'g', off: -14 }) + t(N.M[0], N.M[1] - 30, 'データ（最短経路）', { size: 11.5, fill: C.green, anchor: 'middle' });
    s += linkArrow(...N.DR, ...N.RP, 30, 30, { c: 'k', off: 12, dash: true }) + t(N.DR[0] + 4, N.RP[1] + 56, '(S,G,rpt) Prune', { size: 11.5, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, '最短経路の木への切り替え');
  })();
  const mcRpf = (() => {
    const P = panels(2, { dir: 'v', h: 210, heads: ['① 送信元に向かう IF（Gi0/1）から来た → 転送する', '② 別の IF（Gi0/2）から来た → 破棄する（ループ防止）'], tones: ['g', 'r'], arrow: false });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 115, R = [360, y];
      s += dev(R[0], R[1], 'router', 'R1') + dev(100, y - 40, 'router', 'R-A') + dev(100, y + 40, 'router', 'R-B') + dev(620, y, 'router', 'R-C');
      s += link(100, y - 40, ...R, 30, 30) + link(100, y + 40, ...R, 30, 30) + link(...R, 620, y, 30, 30);
      s += t(240, y - 36, 'Gi0/1', { size: 11, fill: C.sub }) + t(240, y + 48, 'Gi0/2', { size: 11, fill: C.sub });
      s += t(420, y - 50, '送信元 10.0.50.10 への経路は Gi0/1（R-A）', { size: 11.5, fill: C.sub });
      if (i === 0) s += linkArrow(100, y - 40, ...R, 30, 30, { c: 'g', off: -12 }) + side(390, y, 590, y, { c: 'g', off: -14, trim: [4, 4] }) + t(490, y - 26, '転送', { size: 11.5, fill: C.green, anchor: 'middle' });
      else s += linkArrow(100, y + 40, ...R, 30, 58, { c: 'r', off: 12, ng: true });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'RPF の確認');
  })();
  const mcMac = (() => {
    let s = '';
    const bitsOf = n => n.toString(2).padStart(8, '0');
    const R = [['239.1.1.1', [239, 1, 1, 1]], ['239.129.1.1', [239, 129, 1, 1]]];
    s += t(20, 20, 'グループアドレスの下位 23 ビットを、01-00-5E-00-00-00 の下位 23 ビットに入れる（RFC 1112 6.4 節）', { size: 12, bold: true });
    R.forEach(([ip, o], i) => {
      const y = 50 + i * 90, b = o.map(bitsOf);
      s += t(20, y + 18, ip, { size: 13, bold: true, mono: true });
      // 2 オクテット目の先頭ビットは MAC に入らない
      s += t(150, y + 18, `${b[0].slice(0, 4)}`, { size: 13, mono: true, fill: C.sub });
      s += t(190, y + 18, `${b[0].slice(4)}.`, { size: 13, mono: true, fill: C.red, bold: true });
      s += t(270, y + 18, b[1][0], { size: 13, mono: true, fill: C.red, bold: true });
      s += t(282, y + 18, `${b[1].slice(1)}.${b[2]}.${b[3]}`, { size: 13, mono: true, fill: C.blue });
      s += arrow(400, y + 30, 400, y + 52, { c: 'k' }) + t(410, y + 46, 'MAC アドレス 01-00-5E-01-01-01', { size: 12.5, bold: true, fill: C.blue });
    });
    s += t(20, 240, ['先頭の 4 ビット 1110（灰色）はマルチキャストを示す。残り 28 ビットのうち赤の 5 ビットは MAC アドレスに', '入らない。そのため 239.1.1.1 と 239.129.1.1 のように 32 個のグループが同じ MAC アドレスになる。'], { size: 12 });
    return svg(720, 276, s, 'グループアドレスと MAC アドレスの対応');
  })();
  const mcEx = (() => {
    let s = '';
    const y = 60;
    const D = [[70, 'server', '配信サーバ', '10.0.50.10'], [220, 'l3', 'CORE1', 'RP 10.0.255.1'], [380, 'router', 'HQ-R1'], [530, 'router', 'BR31-R1'], [660, 'pc', '受信 PC', 'VLAN 10']];
    s += row(y, D);
    s += t(455, y - 26, 'WAN', { size: 11.5, fill: C.sub, anchor: 'middle' });
    const V = ['#BR31-R1#show ip mroute 239.1.1.1', '(10.0.50.10, 239.1.1.1), 00:03:12/00:02:58, flags: T', '  Incoming interface: Tunnel1, RPF nbr 172.31.31.1', '  Outgoing interface list:', '    Vlan10, Forward/Sparse, 00:03:12/00:02:41'];
    const y0 = 130, A = termAt(20, y0);
    s += term(20, y0, 470, V);
    s += termNums(A, V, [[[[1, 0, V[1].indexOf(',', 12)]], 1], [[[2, V[2].indexOf('Tunnel1'), V[2].indexOf(',')], [2, V[2].indexOf('RPF'), V[2].length]], 3], [[[4, 4, V[4].indexOf(',', 12)]], 4, 'g']], { x: 510 });
    s += termNums(A, V, [[[[1, V[1].lastIndexOf('T'), V[1].length]], 2, 'g']], { x: 542 });
    s += t(20, y0 + termH(V.length) + 24, ['① (送信元, グループ) のエントリ　② T = 最短経路の木（SPT）で受けている', '③ 受ける IF と RPF の隣接（送信元に向かう経路と一致）　④ 受信者のいる Vlan10 に転送している'], { size: 12 });
    return svg(720, y0 + termH(V.length) + 64, s, '使用例: 社内放送の映像を拠点で受ける');
  })();

  L['rt-mcast'] = {
    lead: 'マルチキャストは、1 台の送信元から、受信を希望した複数の端末へ同じデータを届ける IP の通信方式です。宛先はグループアドレス（224.0.0.0/4）です。'
      + '<ul class="lead-pts"><li>端末は IGMP で、受信したいグループをルータに伝えます。</li><li>L2 スイッチは IGMP スヌーピングで、受信者のいるポートだけに流します。</li><li>ルータどうしは PIM-SM で配信の木を作ります。RP のアドレスを全ルータでそろえます。</li><li>ルータは RPF の確認で、送信元に向かう IF から来たパケットだけを転送します。</li></ul>',
    secs: [
      S('マルチキャストとは', 'rt-mcast:1', mcWhat, {
        need: '社内放送の映像を 100 台の PC にユニキャストで送ると、送信元から同じデータを 100 本送り、WAN の帯域も 100 倍使います。',
        what: 'マルチキャストは、宛先をグループアドレス（例 239.1.1.1）にして送信元が 1 本だけ送り、経路の途中のルータ・スイッチが受信者のいる方向にだけ複製して届ける方式です。組織の中で使うグループは 239.0.0.0/8 です（RFC 5771）。',
        result: '送信元と回線の負荷が、受信者の数に比例して増えません。UDP なので再送はなく、欠けたデータの扱いはアプリケーションが決めます。',
        check: '受信側のルータの ' + code('show ip igmp groups') + ' と、' + code('show ip mroute') + ' のエントリを見ます。',
      }),
      S('IGMP', 'rt-mcast:2', mcIgmp, {
        need: 'ルータは、自分の IF の先に、どのグループを受信したい端末がいるかを知らないと転送できません。',
        what: 'IGMP は端末とルータの間のプロトコルです。ルータ（Querier）は Membership Query を 224.0.0.1 に送り、端末は受信したいグループを Report で 224.0.0.22 に送ります（RFC 9776）。',
        result: 'ルータは IF ごとに受信者のいるグループを記録し、そのグループを PIM でほかのルータから受け取ります。',
        check: code('show ip igmp groups') + ' で、グループ・IF・Last Reporter（最後に Report を送った端末）を見ます。',
      }),
      S('IGMP スヌーピング', 'rt-mcast:3', mcSnoop, {
        need: 'L2 スイッチはそのままでは、マルチキャストをブロードキャストと同じく全ポートに流します（RFC 4541 1 章）。受信しない端末のポートも帯域を使います。',
        what: 'IGMP スヌーピングは、スイッチが IGMP の Report を見て、そのグループの受信者がいるポートを学習し、そこだけに流す機能です。Query が来たポートはルータのポートとして扱います（RFC 4541 2.1 節）。',
        result: '受信 PC のポートとルータのポートだけに流れます。224.0.0.X の宛先は、スヌーピングがあっても全ポートに流します。',
        check: 'スイッチで ' + code('show ip igmp snooping groups') + ' を実行し、グループと受信者のポートを見ます。',
      }),
      S('PIM-SM の共有の木', 'rt-mcast:4', mcShared, {
        need: '受信者のいる拠点のルータは、送信元がどこにいるかを知りません。どこかで送信元と受信者を出会わせる必要があります。',
        what: 'PIM-SM では、全ルータで決めた RP（Rendezvous Point）を出会う場所にします。受信側の DR は RP に向けて (*,G) の Join を送り、送信側の DR はデータを Register に入れて RP にユニキャストで送ります（RFC 7761 3.1 節）。',
        result: 'データは RP を根とする共有の木で受信者に届きます。RP のアドレスがルータごとに違うと、木がつながりません。',
        check: code('show ip pim rp mapping') + ' で、グループと RP の対応を全ルータで見比べます。',
      }, { cfg: [['全ルータ・L3 スイッチ', ['ip multicast-routing', 'ip pim rp-address 10.0.255.1', 'interface GigabitEthernet0/0/0', ' ip pim sparse-mode']]] }),
      S('最短経路の木への切り替え', 'rt-mcast:5', mcSpt, {
        need: 'RP を経由すると、送信元と受信者の間の最短経路より遠回りになることがあります。',
        what: '受信側の DR は、データが届いて送信元が分かると、送信元に向けて (S,G) の Join を送り、最短経路の木（SPT）を作ります。SPT で届き始めたら、RP 経由の分を (S,G,rpt) の Prune で止めます（RFC 7761 3.3 節）。',
        result: 'データは R-M を通る最短経路で届き、RP の負荷も減ります。',
        check: code('show ip mroute') + ' の (S,G) のエントリにフラグ T（SPT）が付いているかを見ます。',
      }),
      S('RPF の確認', 'rt-mcast:6', mcRpf, {
        need: 'マルチキャストは宛先が複数なので、ルータの間で同じパケットが回り続けるおそれがあります。',
        what: 'ルータは、マルチキャストのパケットが、ユニキャストの経路表で送信元に向かう IF から入ってきたかを確かめます（RPF の確認）。違う IF から来たパケットは破棄します（RFC 7761 4.2 節、Cisco の文書）。',
        result: '経路が非対称で、送信元への経路と実際に届く IF が違うと、正しいパケットまで破棄されます。',
        check: code('show ip mroute') + ' の Incoming interface と RPF nbr、' + code('show ip mroute count') + ' の RPF failed の数を見ます。',
      }),
      S('グループアドレスと MAC アドレス', 'rt-mcast:7', mcMac, {
        need: 'スイッチやキャプチャでは、マルチキャストのフレームを MAC アドレスで見ます。IP のグループとの対応が分からないと読めません。',
        what: 'グループアドレスの下位 23 ビットを、MAC アドレス 01-00-5E-00-00-00 の下位 23 ビットに入れます（RFC 1112 6.4 節）。',
        result: 'グループアドレスの 28 ビットのうち 5 ビットが入らないので、32 個のグループが同じ MAC アドレスになります（RFC 4541 2.1.2 節）。',
        check: 'キャプチャの宛先 MAC アドレス 01:00:5e:xx:xx:xx と、IP の宛先のグループを見比べます。',
      }),
      S('使用例: 社内放送の映像を拠点で受ける', 'rt-mcast:8', mcEx, {
        need: '本社の配信サーバ 10.0.50.10 が 239.1.1.1 で送る映像を、拠点 BR31 の PC で受ける構成です。RP は CORE1 です。',
        what: '拠点の PC が IGMP の Report を送ると、BR31-R1 が RP に (*,G) の Join を送り、データが届いた後は送信元に向けて (S,G) の Join を送ります。',
        result: 'BR31-R1 の ' + code('show ip mroute 239.1.1.1') + ' に、SPT（T）で受け、Vlan10 に転送しているエントリが出ます。',
        check: '①〜④ を出力で確かめます。届かないときは、経路上のルータの ' + code('show ip pim neighbor') + ' から順に見ます。',
      }),
    ],
    cmds: [
      ['show ip igmp groups', '受信者のいるグループと IF'],
      ['show ip igmp snooping groups', 'スイッチのグループと受信者のポート'],
      ['show ip pim neighbor', 'PIM の隣接'],
      ['show ip pim rp mapping', 'グループと RP の対応'],
      ['show ip mroute', '(*,G)・(S,G)、フラグ、Incoming・RPF nbr、Outgoing'],
      ['show ip mroute count', 'グループごとのパケット数、RPF failed'],
    ],
    pitfalls: [
      '経路の途中のルータの 1 台だけ ip pim sparse-mode を付け忘れ、そこで止まる。',
      'ルータごとに RP のアドレスが違う。',
      '経路が非対称で、RPF の確認でパケットが破棄される。',
      '送信元の TTL が 1 で、最初のルータを越えない。',
      '224.0.0.X のグループを業務の配信に使う（ルータは転送しない）。',
    ],
  };

  // ================================================================ wan-sdwan
  const sdWhat = (() => {
    const P = panels(2, { dir: 'v', h: 230, heads: ['① 拠点ごとの IPsec と経路: 拠点ごとに手で設定し、回線は経路で選ぶ', '② SD-WAN: コントローラが配り、アプリケーションと回線の品質で選ぶ'], tones: ['k', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 120;
    s += dev(100, y, 'router', '本社') + dev(600, y - 50, 'router', '拠点 A') + dev(600, y + 50, 'router', '拠点 B');
    s += link(100, y, 600, y - 50, 30, 30, { dash: true }) + link(100, y, 600, y + 50, 30, 30, { dash: true });
    s += t(350, y - 52, 'IPsec・経路（拠点 A 用の設定）', { size: 11.5, fill: C.sub, anchor: 'middle' }) + t(350, y + 66, 'IPsec・経路（拠点 B 用の設定）', { size: 11.5, fill: C.sub, anchor: 'middle' });
    y = P.ys[1] + 150;
    s += box(260, P.ys[1] + 40, 200, 36, 'コントローラ', { c: 'b', bold: true });
    s += dev(100, y, 'router', '本社') + dev(600, y, 'router', '拠点');
    s += wire(130, y - 8, 570, y - 8, { c: 'k' }) + wire(130, y + 8, 570, y + 8, { c: 'k' });
    s += t(350, y - 16, '閉域網の上のトンネル', { size: 11.5, fill: C.sub, anchor: 'middle' }) + t(350, y + 24, 'インターネットの上のトンネル', { size: 11.5, fill: C.sub, anchor: 'middle' });
    s += line(300, P.ys[1] + 78, 120, y - 22, { c: 'b', dash: true }) + line(420, P.ys[1] + 78, 580, y - 22, { c: 'b', dash: true });
    s += t(470, P.ys[1] + 60, '設定・経路・ポリシーを配る', { size: 11.5, fill: C.blue });
    return svg(720, P.ys[1] + P.h + 8, s, 'SD-WAN とは');
  })();
  const sdParts = (() => {
    let s = '';
    s += box(40, 20, 200, 50, ['SD-WAN Manager', '管理（GUI）'], { c: 'k', size: 12 }) + box(260, 20, 200, 50, ['SD-WAN Controller', '制御（OMP で経路・ポリシー）'], { c: 'b', size: 12 }) + box(480, 20, 200, 50, ['SD-WAN Validator', '認証・NAT の越え方'], { c: 'k', size: 12 });
    const y = 230;
    s += dev(170, y, 'router', 'WAN Edge（本社）') + dev(550, y, 'router', 'WAN Edge（拠点）');
    [[170, y], [550, y]].forEach(([x]) => { s += line(360, 72, x, y - 22, { c: 'b', dash: true, arrow: false }); });
    s += t(360, 160, 'DTLS / TLS（制御の接続）', { size: 11.5, fill: C.blue, anchor: 'middle' });
    s += wire(200, y, 520, y, { c: 'g', w: 2.4 }) + t(360, y - 12, 'IPsec のトンネル（データ）', { size: 11.5, fill: C.green, anchor: 'middle' });
    s += t(20, y + 62, ['Controller は WAN Edge から受け取った経路・TLOC・鍵をほかの WAN Edge に配る（ルートリフレクタとして動く）。', 'データは Controller を通らず、WAN Edge どうしの IPsec のトンネルで運ぶ（Cisco Catalyst SD-WAN Design Guide）。'], { size: 12 });
    return svg(720, y + 100, s, 'SD-WAN の構成要素');
  })();
  const sdTloc = (() => {
    const P = panels(2, { dir: 'v', h: 240, heads: ['① 既定: 各回線から相手の全 TLOC へトンネルを張ろうとする', '② mpls に restrict: mpls は相手の mpls とだけ張る'], tones: ['k', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y0 = P.ys[i] + 50;
      const T = [[170, y0 + 20, 'mpls'], [170, y0 + 130, 'biz-internet'], [550, y0 + 20, 'mpls'], [550, y0 + 130, 'biz-internet']];
      s += t(60, y0 + 80, '拠点 A', { size: 13, bold: true }) + t(620, y0 + 80, '拠点 B', { size: 13, bold: true });
      T.forEach(([x, y, n]) => { s += box(x - 60, y - 16, 120, 32, n, { c: 'k', size: 12 }); });
      const L1 = [[0, 2, 'g'], [1, 3, 'g'], [0, 3, i ? null : 'r'], [1, 2, i ? null : 'r']];
      L1.forEach(([a, b, c]) => { if (!c) return; const [x1, y1] = T[a], [x2, y2] = T[b]; s += wire(x1 + 60, y1, x2 - 60, y2, { c, dash: c === 'r' }); });
      if (!i) s += t(360, y0 + 176, '赤の破線: 閉域網からインターネットの TLOC には届かない（張れずに失敗し続ける）', { size: 11.5, fill: C.red, anchor: 'middle' });
    });
    s += t(20, P.ys[1] + P.h + 26, 'TLOC = 回線の端点（システム IP・color・カプセル化の 3 つで識別）。color は mpls・biz-internet などの決まった語。', { size: 12 });
    return svg(720, P.ys[1] + P.h + 40, s, 'TLOC と color、restrict');
  })();
  const sdAar = (() => {
    const P = panels(2, { dir: 'v', h: 190, heads: ['① mpls の損失 0.2%・遅延 30 ms: SLA（損失 1%・遅延 150 ms）を満たす → mpls', '② mpls の損失 3%: SLA を満たさない → biz-internet のトンネルへ移す'], tones: ['k', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 100;
      s += dev(100, y, 'router', '拠点') + dev(600, y, 'router', '本社', { sub: '基幹 10.0.20.0/24' });
      s += wire(130, y - 22, 570, y - 22, { c: i ? 'r' : 'k' }) + wire(130, y + 22, 570, y + 22, { c: 'k' });
      s += t(350, y - 32, i ? 'mpls（BFD: 損失 3%）' : 'mpls（BFD: 損失 0.2%）', { size: 11.5, fill: i ? C.red : C.sub, anchor: 'middle' }) + t(350, y + 42, 'biz-internet（BFD: 損失 0%）', { size: 11.5, fill: C.sub, anchor: 'middle' });
      s += i ? side(130, y + 22, 570, y + 22, { c: 'g', off: -10, trim: [6, 6] }) : side(130, y - 22, 570, y - 22, { c: 'b', off: 10, trim: [6, 6] });
      s += t(350, y + (i ? -1 : 8), '基幹システムの通信', { size: 11.5, fill: i ? C.green : C.blue, anchor: 'middle', bold: true });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'BFD での測定と Application-Aware Routing');
  })();
  const sdDia = (() => {
    let s = '';
    const y = 90;
    s += dev(90, y, 'pc', '拠点の PC') + dev(250, y, 'router', 'WAN Edge', { sub: '拠点' }) + dev(600, y - 50, 'router', 'WAN Edge', { sub: '本社' }) + dev(600, y + 70, 'cloud', 'インターネット', { sub: 'Microsoft 365' });
    s += wire(112, y, 220, y, { c: 'k' }) + link(250, y, 600, y - 50, 30, 30, { c: 'k' }) + link(250, y, 600, y + 70, 30, 44, { c: 'k' });
    s += linkArrow(250, y, 600, y - 50, 30, 30, { c: 'b', off: -12 }) + t(420, y - 72, '社内宛て: トンネルで本社へ', { size: 11.5, fill: C.blue, anchor: 'middle' });
    s += linkArrow(250, y, 600, y + 70, 30, 44, { c: 'g', off: 12 }) + t(400, y + 84, 'SaaS: 拠点の回線から直接', { size: 11.5, fill: C.green, anchor: 'middle' });
    s += t(20, y + 130, 'SaaS の宛先の決め方・DNS・FW の許可は、SaaS 向けの出口（sec-saas）と同じ考え方。', { size: 12 });
    return svg(720, y + 150, s, 'SD-WAN でのローカルブレイクアウト');
  })();
  const sdEx = (() => {
    let s = zone(20, 10, 220, 260, '拠点（40 か所）', 'k') + zone(480, 10, 220, 260, '本社', 'k');
    s += dev(130, 140, 'router', 'WAN Edge');
    s += dev(590, 200, 'router', 'WAN Edge') + box(510, 40, 160, 60, ['Manager・Controller', 'Validator'], { c: 'b', size: 12 });
    s += dev(360, 80, 'cloud', '閉域網', { sub: 'color mpls・restrict' }) + dev(360, 220, 'cloud', 'インターネット', { sub: 'color biz-internet' });
    s += link(130, 140, 360, 80, 30, 44) + link(130, 140, 360, 220, 30, 44) + link(360, 80, 590, 200, 38, 30) + link(360, 220, 590, 200, 38, 30);
    s += t(20, 300, ['基幹システム（10.0.20.0/24 宛て）は mpls を優先し、損失 1%・遅延 150 ms を超えたら biz-internet に移す。', 'Microsoft 365 は拠点の biz-internet から直接出す。設定とポリシーは本社のコントローラから全拠点に配る。'], { size: 12 });
    return svg(720, 340, s, '使用例: 2 回線の拠点 40 か所');
  })();

  L['wan-sdwan'] = {
    lead: 'SD-WAN は、拠点の間を複数の回線（閉域網・インターネット）の上のトンネルで結び、アプリケーションごとのポリシーでどの回線を使うかを決める仕組みです。設定と経路・ポリシーはコントローラから配ります（MEF 70.2）。'
      + '<ul class="lead-pts"><li>製品ごとに用語と設定が違います。ここでは Cisco Catalyst SD-WAN の用語で書きます。</li><li>各トンネルの損失・遅延・ジッタを BFD で測り、閾値を超えた回線から通信を移します。</li><li>回線の端点（TLOC）は color で区別し、閉域網には restrict を付けます。</li></ul>',
    secs: [
      S('SD-WAN とは', 'wan-sdwan:1', sdWhat, {
        need: '拠点ごとに IPsec と経路を手で設定すると、拠点が数十を超えたときに変更と確認に時間がかかります。回線が切れずに品質だけ落ちた状態は、ルーティングプロトコルでは検知できません。',
        what: 'SD-WAN は、1 つ以上の下回りの回線（Underlay Connectivity Service）の上にオーバーレイの網を作り、アプリケーションのフローとポリシーで回線を選ぶサービスです（MEF 70.2 6 章）。設定はコントローラから全拠点に配ります。',
        result: '閉域網とインターネットの両方を使い、アプリケーションごとに回線を選べます。拠点の機器は回線につなぐだけで設定を受け取れます。',
        check: 'コントローラの画面で、拠点ごとの制御の接続とトンネルの状態を見ます。',
      }),
      S('構成要素', 'wan-sdwan:2', sdParts, {
        need: '障害時に、管理の画面・経路の配布・データの転送のどこで止まっているかを分けて考える必要があります。',
        what: 'Manager は管理（GUI）、Controller は制御（OMP で経路・TLOC・鍵・ポリシーを配る）、Validator は WAN Edge の認証と NAT の内側の機器どうしの接続を受け持ちます。WAN Edge はデータの転送・暗号化・QoS を行います（Cisco Catalyst SD-WAN Design Guide）。',
        result: 'Controller との接続が切れても、データは WAN Edge どうしのトンネルで運ばれます。新しい設定やポリシーは配られません。',
        check: 'WAN Edge で ' + code('show sdwan control connections') + ' を実行し、Controller と Validator との接続を見ます。',
      }),
      S('TLOC と color', 'wan-sdwan:3', sdTloc, {
        need: '閉域網とインターネットは互いに届かないので、組み合わせを決めずにトンネルを張ろうとすると、張れないトンネルが残ります。',
        what: 'TLOC は WAN Edge の回線の端点で、システム IP・color・カプセル化の 3 つで識別します。既定では、各回線から相手の全 TLOC にトンネルを張ろうとします。color に ' + code('restrict') + ' を付けると、同じ color の TLOC とだけ張ります（Cisco Catalyst SD-WAN Design Guide）。',
        result: '② では mpls どうしと biz-internet どうしのトンネルだけになります。全拠点で同じ回線に同じ color を付けます。',
        check: code('show sdwan bfd sessions') + ' で、トンネルごとの相手と color、状態を見ます。',
      }),
      S('BFD と Application-Aware Routing', 'wan-sdwan:4', sdAar, {
        need: '回線が切れていないが損失の多い状態では、通信は劣化した回線に残ります。',
        what: '各トンネルで BFD が常に動き、損失・遅延・ジッタを測ります。SLA クラス（閾値）を決めておくと、測定値が SLA を満たすトンネルにアプリケーションの通信を送ります（Application-Aware Routing）。',
        result: '② のように mpls の損失が 3% になると、基幹システムの通信は biz-internet のトンネルに移ります。測るのはトンネルの区間だけで、拠点の LAN や SaaS 側の遅延は含みません。',
        check: code('show sdwan app-route statistics') + ' で、トンネルごとの損失・遅延・ジッタを見ます。',
      }),
      S('ローカルブレイクアウト', 'wan-sdwan:5', sdDia, {
        need: 'SaaS の通信も本社に集めると、本社の回線と FW が混雑します。',
        what: 'SD-WAN では、SaaS の宛先だけを拠点の WAN Edge のインターネット回線から直接出し、社内宛てはトンネルで本社に送るポリシーを全拠点に配れます。',
        result: 'SaaS は拠点から最短で出ます。宛先の決め方・DNS・FW の許可は sec-saas と同じです。',
        check: '拠点の PC で ' + code('tracert -d') + ' を実行し、SaaS の宛先への最初の経路が拠点の回線から出ていることを見ます。',
      }),
      S('使用例: 2 回線の拠点 40 か所', 'wan-sdwan:6', sdEx, {
        need: '拠点 40 か所が、閉域網とインターネットの 2 回線を持つ構成です。',
        what: '閉域網の color は mpls（restrict）、インターネットは biz-internet にします。基幹システムは mpls を優先し、SLA を外れたら biz-internet に移します。',
        result: '閉域網の品質が落ちる・回線が切れると、基幹システムの通信は経路の再計算を待たずに移ります。',
        check: '本社のコントローラの画面で、拠点ごとのトンネルとアプリケーションの経路を見ます。',
      }),
    ],
    cmds: [
      ['show sdwan control connections', 'Controller・Validator との制御の接続'],
      ['show sdwan omp routes', 'OMP で受け取った経路'],
      ['show sdwan bfd sessions', 'トンネルごとの BFD の状態と color'],
      ['show sdwan app-route statistics', 'トンネルごとの損失・遅延・ジッタ'],
    ],
    pitfalls: [
      '拠点ごとに color の付け方が違い、トンネルが張られない組み合わせが出る。',
      '閉域網の color に restrict を付けず、届かない TLOC へのトンネルを張ろうとし続ける。',
      '回線側の FW でコントローラへの通信やトンネルの UDP を許可していない。',
      'SD-WAN にすれば拠点 LAN や SaaS 側の遅延も改善すると思い込む。',
    ],
  };

  NW.addLearn(L);
})();
