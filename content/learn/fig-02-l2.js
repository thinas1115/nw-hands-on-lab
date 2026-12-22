// 表や文章だけで説明していた節に、図を足す: 物理層・L2
// 仕組み・流れ・用語は図で示し、表は値の一覧として後ろに残す
(function () {
  const { svg, t, box, wire, arrow, side, dev, pkt, table, panels, zone, ok, ng, num, C } = NW.K;

  // 2 台のスイッチを 2 本のリンクでつなぐ（LAG の図の共通部品）。y = 上のリンクの高さ
  const pair = (x1, x2, y, o = {}) => {
    let s = dev(x1, y + 14, 'switch', o.a || 'SW1', { sub: o.asub }) + dev(x2, y + 14, 'switch', o.b || 'SW2', { sub: o.bsub });
    s += wire(x1 + 36, y + 4, x2 - 36, y + 4, { w: 2, c: o.c1 || 'k' }) + wire(x1 + 36, y + 24, x2 - 36, y + 24, { w: 2, c: o.c2 || 'k' });
    return s;
  };
  const po = (x, y, label) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="20" fill="none" stroke="${C.purple}" stroke-width="2"/>` + t(x, y + 36, label, { size: 11, anchor: 'middle', bold: true, fill: C.purple });

  // ================================================================ l2-lag: 束ねるとどうなるか
  const lagWhat = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 160, heads: ['① 束ねずに 2 本でつなぐと、STP が 1 本をブロックする', '② Port-channel に束ねると、1 本の論理ポートとして扱われる', '③ メンバが 1 本切れても、Port-channel は up のまま'], tones: ['k', 'g', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 66;
    s += pair(120, 600, y, { c2: 'r' }) + `<line x1="156" y1="${y + 24}" x2="564" y2="${y + 24}" stroke="#fff" stroke-width="3"/>` + wire(156, y + 24, 564, y + 24, { w: 2, c: 'r', dash: true }) + ng(360, y + 30);
    s += t(360, y - 12, 'Gi0/1: 転送に使う', { size: 11.5, anchor: 'middle' }) + t(360, y + 60, 'Gi0/2: ブロック（使えるのは 1 本、1G）', { size: 11.5, anchor: 'middle', fill: C.red });
    y = P.ys[1] + 66;
    s += pair(120, 600, y, { c1: 'g', c2: 'g' }) + po(190, y + 14, 'Po1') + po(530, y + 14, 'Po1');
    s += t(360, y - 12, 'STP・VLAN の設定からは Po1 の 1 本に見える', { size: 11.5, anchor: 'middle' }) + t(360, y + 60, '2 本とも転送に使う（合計 2G、1 つの通信は 1G まで）', { size: 11.5, anchor: 'middle', fill: C.green });
    y = P.ys[2] + 66;
    s += pair(120, 600, y, { c1: 'g', c2: 'r' }) + po(190, y + 14, 'Po1') + po(530, y + 14, 'Po1') + ng(420, y + 30);
    s += t(360, y - 12, 'Po1 は up のまま、残りの 1 本で通信が続く', { size: 11.5, anchor: 'middle', fill: C.green }) + t(360, y + 60, 'STP の再計算は起きない（帯域は 1G に減る）', { size: 11.5, anchor: 'middle' });
    return svg(720, P.ys[2] + P.h + 8, s, '束ねるとどうなるか');
  })();

  // ================================================================ l2-lag: LACP とは
  const lacpWhat = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 172, heads: ['① 両端が LACPDU を送り合う（1 秒または 30 秒ごと、メンバのポートごと）', '② 自分と相手の値がそろったポートを、1 本の論理ポート（Port-channel）に束ねる', '③ 相手の System ID や Key が違うポートは束ねない（配線ミス・設定の違い）'], tones: ['k', 'g', 'r'] });
    let s = P.s;
    // ①
    let y = P.ys[0] + 84;
    s += pair(80, 640, y);
    s += side(116, y + 4, 604, y + 4, { off: -12, c: 'b' }) + side(604, y + 24, 116, y + 24, { off: -12, c: 'b' });
    s += box(170, y - 46, 210, 24, 'LACPDU（SW1: System ID 1, Key 1）', { c: 'b', size: 10.5 });
    s += box(340, y + 50, 210, 24, 'LACPDU（SW2: System ID 2, Key 5）', { c: 'b', size: 10.5 });
    // ②
    y = P.ys[1] + 64;
    s += pair(80, 640, y, { c1: 'g', c2: 'g' }) + po(150, y + 14, 'Po1') + po(570, y + 14, 'Po1');
    s += ok(330, y + 62) + t(346, y + 60, '2 本とも束ねる', { size: 11.5, fill: C.green });
    // ③
    y = P.ys[2] + 52;
    s += dev(80, y + 24, 'switch', 'SW1') + dev(520, y + 4, 'switch', 'SW2') + dev(640, y + 58, 'switch', 'SW3', { sub: '配線ミス' });
    s += wire(116, y + 14, 484, y + 4, { w: 2, c: 'g' }) + wire(116, y + 34, 604, y + 58, { w: 2, c: 'r' });
    s += t(300, y + 2, 'Gi0/1: 相手は System ID 2 → 束ねる', { size: 11, anchor: 'middle', fill: C.green });
    s += t(330, y + 70, 'Gi0/2: 相手は System ID 3 → 束ねない（suspended）', { size: 11, anchor: 'middle', fill: C.red });
    return svg(720, P.ys[2] + P.h + 8, s, 'LACP とは');
  })();

  // ================================================================ l2-lag: LAG と LACP の違い
  const lagVsLacp = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 184, heads: ['① mode on（静的 LAG）: 設定だけで束ねる。相手とは何も送り合わない', '② mode active / passive（LACP）: LACPDU を送り合い、相手を確かめてから束ねる', '③ mode on のまま 1 本だけ別のスイッチに配線すると、そのまま束に入る'], tones: ['k', 'g', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 70;
    s += pair(120, 600, y) + po(190, y + 14, 'Po1') + po(530, y + 14, 'Po1');
    s += t(360, y - 14, '両端に channel-group 1 mode on', { size: 11.5, anchor: 'middle' }) + t(360, y + 80, '相手の確認なし。両端に同じ設定を入れれば束になる', { size: 11.5, anchor: 'middle' });
    y = P.ys[1] + 70;
    s += pair(120, 600, y, { c1: 'g', c2: 'g' }) + po(190, y + 14, 'Po1') + po(530, y + 14, 'Po1');
    s += side(226, y + 4, 494, y + 4, { off: -11, c: 'b', trim: [0, 0] }) + side(494, y + 24, 226, y + 24, { off: -11, c: 'b', trim: [0, 0] });
    s += t(360, y - 14, 'LACPDU', { size: 11.5, anchor: 'middle', fill: C.blue, bold: true }) + t(360, y + 80, '相手の確認とメンバの監視を LACP が行う（IEEE 802.1AX、旧 802.3ad）', { size: 11.5, anchor: 'middle' });
    y = P.ys[2] + 56;
    s += dev(120, y + 24, 'switch', 'SW1', { sub: 'Po1: mode on' }) + dev(600, y + 4, 'switch', 'SW2') + dev(600, y + 76, 'switch', 'SW3');
    s += wire(156, y + 14, 564, y + 4, { w: 2, c: 'g' }) + wire(156, y + 34, 564, y + 76, { w: 2, c: 'r' });
    s += po(192, y + 24, '');
    s += t(380, y - 4, 'Gi0/1 → SW2（正しい配線）', { size: 11, anchor: 'middle', fill: C.green });
    s += t(330, y + 100, 'Gi0/2 → SW3（配線ミス）も Po1 に入り、通信が振り分けられる', { size: 11, anchor: 'middle', fill: C.red });
    s += ng(470, y + 74);
    return svg(720, P.ys[2] + P.h + 8, s, 'LAG と LACP の違い');
  })();

  // ================================================================ l2-lag: active / passive
  const modesFig = (() => {
    const M = [['active', 'active', 1, 1, 'g', '両側が LACPDU を送る → 束ねる'], ['active', 'passive', 1, 2, 'g', 'passive は受けてから返す → 束ねる'], ['passive', 'passive', 0, 0, 'r', 'どちらも相手を待つだけ → 束ねない'], ['on', 'active', 0, 1, 'r', '両端の状態が食い違う']];
    const P = panels(4, { dir: 'v', arrow: false, h: 160, heads: ['① active と active', '② active と passive', '③ passive と passive', '④ on（LACP なし）と active'], tones: M.map(m => m[4]) });
    let s = P.s;
    M.forEach(([a, b, sa, sb, tone, res], i) => {
      const y = P.ys[i] + 62;
      s += pair(120, 600, y, { asub: 'mode ' + a, bsub: 'mode ' + b });
      if (sa) s += side(156, y + 4, 564, y + 4, { off: -11, c: 'b' });
      if (sb) s += side(564, y + 24, 156, y + 24, { off: -11, c: 'b', dash: sb === 2 });
      if (sb === 2) s += t(360, y + 52, '返す', { size: 11, anchor: 'middle', fill: C.blue });
      if (sa === 1 && sb === 1) s += t(360, y - 12, 'LACPDU', { size: 11, anchor: 'middle', fill: C.blue, bold: true });
      if (i === 1) s += t(360, y - 12, 'LACPDU', { size: 11, anchor: 'middle', fill: C.blue, bold: true });
      if (i === 2) s += t(360, y - 6, 'LACPDU を誰も送らない', { size: 11, anchor: 'middle', fill: C.sub });
      if (i === 3) s += t(360, y + 52, 'LACPDU（on の側は返さない）', { size: 11, anchor: 'middle', fill: C.blue }) + t(360, y - 6, 'SW1 は束ねて転送、SW2 は束ねない', { size: 11, anchor: 'middle', fill: C.red });
      s += (tone === 'g' ? ok(220, P.ys[i] + 146) : ng(220, P.ys[i] + 146)) + t(236, P.ys[i] + 145, res, { size: 11.5, fill: tone === 'g' ? C.green : C.red, bold: true });
    });
    return svg(720, P.ys[3] + P.h + 8, s, 'active と passive');
  })();

  // mode の値の一覧（値の一覧なので表）
  const modeTab = svg(720, 6 * 30 + 20, table(20, 10, [130, 190, 360], [
    ['mode', 'プロトコル', '動き'],
    ['active', 'LACP', '自分から LACPDU を送る'],
    ['passive', 'LACP', '相手の LACPDU を受けたときだけ返す'],
    ['on', 'なし', 'LACPDU を送らずに束ねる（静的 LAG）'],
    ['desirable', 'PAgP（Cisco 独自）', '自分から PAgP のフレームを送る'],
    ['auto', 'PAgP（Cisco 独自）', '相手の PAgP を受けたときだけ返す'],
  ], { rh: 30 }), 'channel-group の mode の値');

  // ================================================================ l2-lag: 使う場面と、両端でそろえる値
  const useFig = (() => {
    const P = panels(4, { dir: 'v', arrow: false, h: 170, heads: ['① スイッチ同士: フロアのスイッチと上位のスイッチの間を束ねる', '② サーバ・NAS とスイッチ: NIC 2 枚を束ねる', '③ メンバの速度・VLAN が違うと、そのポートは束から外れる', '④ MTU が違っても束にはなるが、大きいパケットは届かない'], tones: ['k', 'k', 'r', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 68;
    s += pair(120, 600, y, { a: 'アクセススイッチ', b: 'コアスイッチ', c1: 'g', c2: 'g' }) + po(190, y + 14, 'Po1') + po(530, y + 14, 'Po1');
    s += t(360, y - 12, 'フロアの PC の通信を 2 本に振り分ける', { size: 11.5, anchor: 'middle' }) + t(360, y + 80, '1 本切れても、フロアの通信は残りの 1 本で続く', { size: 11.5, anchor: 'middle' });
    y = P.ys[1] + 68;
    s += dev(120, y + 14, 'server', '', {}) + t(120, y + 70, 'サーバ・NAS', { size: 12, anchor: 'middle', bold: true }) + t(120, y + 85, 'bond0（NIC 2 枚）', { size: 11, anchor: 'middle', fill: C.sub });
    s += dev(600, y + 14, 'switch', 'SW', { sub: 'Po10' });
    s += wire(138, y + 4, 564, y + 4, { w: 2, c: 'g' }) + wire(138, y + 24, 564, y + 24, { w: 2, c: 'g' }) + po(176, y + 14, '') + po(530, y + 14, '');
    s += t(380, y - 16, 'サーバ側: Linux の bonding（mode 802.3ad）、Windows の NIC チーミング（LACP）', { size: 11, anchor: 'middle' });
    s += t(360, y + 80, '複数のクライアントからの通信を 2 本に振り分ける', { size: 11.5, anchor: 'middle' });
    y = P.ys[2] + 68;
    s += pair(120, 600, y, { c1: 'g', c2: 'r' }) + po(190, y + 14, 'Po1') + po(530, y + 14, 'Po1');
    s += t(360, y - 12, 'Gi0/1: 10G、trunk（VLAN 10,20）→ 束ねる', { size: 11, anchor: 'middle', fill: C.green });
    s += t(360, y + 80, 'Gi0/2: 1G（速度が違う）、または VLAN が違う → 外す（suspended）', { size: 11, anchor: 'middle', fill: C.red });
    y = P.ys[3] + 68;
    s += dev(120, y + 14, 'server', '') + t(120, y + 70, 'サーバ・NAS', { size: 12, anchor: 'middle', bold: true }) + t(120, y + 85, 'MTU 9000', { size: 11, anchor: 'middle', fill: C.sub });
    s += dev(600, y + 14, 'switch', 'SW', { sub: 'Po10: MTU 1500' });
    s += wire(138, y + 4, 564, y + 4, { w: 2, c: 'g' }) + wire(138, y + 24, 564, y + 24, { w: 2, c: 'g' }) + po(176, y + 14, '') + po(530, y + 14, '');
    s += side(150, y - 10, 494, y - 10, { off: 0, c: 'r', trim: [0, 0], ng: true });
    s += t(320, y - 20, '9000 バイトのパケット', { size: 11, anchor: 'middle', fill: C.red });
    s += t(360, y + 62, 'LACP は MTU を確かめないので、大きいパケットだけ破棄される', { size: 11, anchor: 'middle', fill: C.red });
    return svg(720, P.ys[3] + P.h + 8, s, '使う場面と、両端でそろえる値');
  })();

  // ================================================================ l2-lag: ハッシュ
  const hashFig = (() => {
    let s = '';
    const F = [['フロー A: 10.1.1.10 → 10.9.9.1', 'b', 0], ['フロー B: 10.1.1.11 → 10.9.9.1', 'g', 1], ['フロー C: 10.1.1.12 → 10.9.9.2', 'a', 1]];
    F.forEach(([l, c, m], i) => { const y = 30 + i * 46; s += box(20, y, 230, 30, l, { c: 'w', size: 11 }) + arrow(250, y + 15, 300, 95, { c: 'k' }); });
    s += box(300, 70, 150, 50, ['ハッシュ計算', '（送信元 IP, 宛先 IP）'], { c: 'w', bold: true, size: 11.5 });
    s += t(375, 140, '結果の値 % メンバ数', { size: 11, anchor: 'middle', fill: C.sub });
    s += box(560, 36, 140, 42, ['メンバ 1（Gi0/1）', 'A'], { c: 'w', size: 11.5 }) + box(560, 112, 140, 42, ['メンバ 2（Gi0/2）', 'B と C'], { c: 'w', size: 11.5 });
    s += arrow(450, 84, 560, 57, { c: 'k', w: 2 }) + arrow(450, 100, 560, 124, { c: 'k', w: 2 }) + arrow(450, 112, 560, 144, { c: 'k', w: 2 });
    s += t(20, 196, '同じフローは毎回同じメンバへ出る。メンバ 1 には A だけ、メンバ 2 には B と C が乗り、本数が同じでも量が偏る', { size: 11.5, fill: C.sub });
    return svg(720, 208, s, 'ハッシュによる振り分け');
  })();

  // ================================================================ l2-lag: ECMP とは
  const ecmpFig = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['LAG: 同じ相手との複数のリンクを 1 本のリンクとして使う（L2）', 'ECMP: 同じ宛先へのコストが同じ経路を、別々の相手へ同時に使う（L3）'] });
    let s = P.s;
    let y = P.ys[0] + 56;
    s += pair(140, 580, y) + po(210, y + 14, 'Po1') + po(510, y + 14, 'Po1');
    s += t(360, y - 8, '相手は 1 台。2 本で 1 つの IF', { size: 11.5, anchor: 'middle' });
    s += box(410, y + 76, 290, 28, 'SW1 の MAC アドレステーブル: 出口は Po1 の 1 つ', { c: 'p', size: 11 });
    y = P.ys[1] + 40;
    s += dev(110, y + 50, 'router', 'R1') + dev(360, y + 10, 'router', 'R2') + dev(360, y + 96, 'router', 'R3') + box(560, y + 36, 130, 30, '10.0.0.0/24', { c: 'w', size: 11.5 });
    s += wire(140, y + 44, 330, y + 14, { w: 2 }) + wire(140, y + 58, 330, y + 92, { w: 2 }) + wire(390, y + 14, 560, y + 44, { w: 2 }) + wire(390, y + 92, 560, y + 60, { w: 2 });
    s += t(220, y + 14, 'コスト 20', { size: 11, fill: C.sub }) + t(220, y + 100, 'コスト 20', { size: 11, fill: C.sub });
    s += box(450, y + 96, 240, 28, 'R1 の経路表: ネクストホップ R2 と R3 の 2 つ', { c: 'b', size: 11 });
    return svg(720, P.ys[1] + P.h + 8, s, 'LAG と ECMP の違い');
  })();

  // ================================================================ l2-stack: MC-LAG
  const mclagFig = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 226, heads: ['① サーバからは 1 台に見える（2 台が同じ System ID で LACP を送る）', '② 片方で学習した MAC を、ピアリンクでもう片方に同期する', '③ 片側のリンクが落ちたときだけ、ピアリンクを通る'], tones: ['k', 'k', 'r'] });
    let s = P.s;
    const base = (y, o = {}) => {
      let g = zone(150, y, 420, 70, '', 'p') + t(586, y + 30, ['System ID は', '2 台で同じ値'], { size: 11, fill: C.purple, lh: 16 });
      g += dev(220, y + 30, 'switch', 'SW-A') + dev(500, y + 30, 'switch', 'SW-B');
      g += wire(256, y + 24, 464, y + 24, { w: 2.5, c: 'p' }) + t(360, y + 16, 'ピアリンク', { size: 11, anchor: 'middle', fill: C.purple });
      g += dev(360, y + 140, 'server', 'サーバ');
      g += wire(230, y + 72, 336, y + 124, { w: 2, c: o.l || 'k' }) + wire(490, y + 72, 384, y + 124, { w: 2, c: o.r || 'k', dash: o.rdown });
      return g;
    };
    let y = P.ys[0] + 42;
    s += base(y) + `<ellipse cx="360" cy="${y + 104}" rx="64" ry="11" fill="none" stroke="${C.purple}" stroke-width="2"/>` + t(436, y + 108, 'Po10（1 つの LAG）', { size: 11, bold: true, fill: C.purple });
    y = P.ys[1] + 42;
    s += base(y);
    s += box(30, y + 92, 140, 58, ['SW-A の MAC', 'アドレステーブル', 'aaaa → Po10'], { c: 'w', size: 11 }) + box(550, y + 92, 140, 58, ['SW-B の MAC', 'アドレステーブル', 'aaaa → Po10'], { c: 'w', size: 11 });
    s += side(256, y + 24, 464, y + 24, { off: 14, c: 'b' }) + t(360, y + 56, '同期', { size: 11, anchor: 'middle', fill: C.blue, bold: true });
    y = P.ys[2] + 42;
    s += base(y, { r: 'r', rdown: true }) + ng(446, y + 92);
    s += box(560, y + 110, 130, 40, ['SW-B に届いた', 'サーバ宛て'], { c: 'r', size: 11 });
    s += side(464, y + 24, 256, y + 24, { off: -14, c: 'r' }) + t(360, y + 56, 'ピアリンクで SW-A へ', { size: 11, anchor: 'middle', fill: C.red, bold: true });
    return svg(720, P.ys[2] + P.h + 8, s, 'MC-LAG の仕組み');
  })();

  // ================================================================ l2-stp: ポートの役割の決め方
  const stpRoles = (() => {
    let s = '';
    const R = [360, 50], A = [150, 240], B = [570, 240];
    s += dev(R[0], R[1], 'switch', 'SW1（ルート）', { sub: 'priority 4096' }) + dev(A[0], A[1], 'switch', 'SW2', { sub: 'priority 32768' }) + dev(B[0], B[1], 'switch', 'SW3', { sub: 'priority 32768（MAC が大きい）' });
    s += wire(326, 66, 176, 222, { w: 2 }) + wire(394, 66, 544, 222, { w: 2 }) + wire(186, 240, 534, 240, { w: 2, c: 'r', dash: true });
    s += t(236, 150, 'コスト 4', { size: 11, fill: C.sub, anchor: 'end' }) + t(484, 150, 'コスト 4', { size: 11, fill: C.sub });
    const tag = (x, y, l, c) => box(x - 22, y - 11, 44, 22, l, { c, size: 11, bold: true });
    s += tag(282, 122, 'DP', 'w') + tag(438, 122, 'DP', 'w') + tag(200, 196, 'RP', 'w') + tag(520, 196, 'RP', 'w') + tag(222, 240, 'DP', 'w') + tag(498, 240, 'ALT', 'r');
    s += ng(460, 246);
    s += t(360, 318, 'SW2 と SW3 の間: ルートまでのコストは同じ 4 → Bridge ID の小さい SW2 側が DP、SW3 側はブロック', { size: 11, anchor: 'middle' });
    s += t(20, 346, 'RP（ルートポート）: ルートへ一番近いポート。ルート以外の各スイッチに 1 つ', { size: 11.5 });
    s += t(20, 366, 'DP（指定ポート）: そのリンクでルートへ近い側。ルートのポートはすべて DP', { size: 11.5 });
    s += t(20, 386, 'ALT（代替ポート）: RP でも DP でもないポート。ブロックしてループを切る', { size: 11.5, fill: C.red });
    return svg(720, 396, s, 'ポートの役割が決まる例');
  })();

  // ================================================================ l2-sec: DHCP スヌーピングと DAI
  const snoopFig = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 222, heads: ['DHCP スヌーピング: untrust のポートから来た DHCP の応答を破棄し、払い出しを記録する', 'DAI: ARP の送信元 MAC・IP が記録と合わなければ破棄する'] });
    let s = P.s;
    let y = P.ys[0] + 50;
    s += dev(360, y + 20, 'switch', 'SW1') + dev(620, y + 20, 'server', '正規の DHCP');
    s += wire(396, y + 20, 596, y + 20, { w: 2 }) + t(496, y + 12, 'trust', { size: 11, anchor: 'middle', bold: true });
    s += dev(150, y + 120, 'pc', 'PC-A', { sub: 'MAC aaaa' }) + dev(540, y + 120, 'server', '不正な DHCP');
    s += wire(176, y + 104, 336, y + 38, { w: 2 }) + wire(518, y + 100, 384, y + 38, { w: 2 });
    s += t(236, y + 62, 'untrust', { size: 11, fill: C.sub, anchor: 'end' }) + t(416, y + 84, 'untrust', { size: 11, fill: C.sub, anchor: 'end' });
    s += side(518, y + 100, 384, y + 38, { off: 14, c: 'r', trim: [24, 40], ng: true });
    s += t(566, y + 118, 'Offer → 破棄', { size: 11.5, fill: C.red, bold: true });
    s += box(20, y - 14, 220, 50, ['記録（バインディングテーブル）', 'aaaa / 10.1.1.10 / Gi0/1'], { c: 'w', size: 11 });
    y = P.ys[1] + 50;
    s += dev(360, y + 20, 'switch', 'SW1') + box(470, y - 4, 220, 50, ['記録: aaaa = 10.1.1.10', 'bbbb = 10.1.1.20'], { c: 'w', size: 11 });
    s += dev(150, y + 120, 'pc', 'PC-B', { sub: 'MAC bbbb' });
    s += wire(176, y + 104, 336, y + 38, { w: 2 });
    s += side(176, y + 104, 336, y + 38, { off: -14, c: 'r', trim: [14, 36], ng: true });
    s += box(330, y + 100, 360, 46, ['ARP「10.1.1.1 の MAC は bbbb」（GW になりすまし）', '→ 記録に bbbb = 10.1.1.1 が無いので破棄'], { c: 'r', size: 11 });
    return svg(720, P.ys[1] + P.h + 8, s, 'DHCP スヌーピングと DAI の動き');
  })();

  // ================================================================ l2-vlan: L2 の範囲
  const l2ScopeFig = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 160, heads: ['L2 をコアまで（L3 の境界はコア）', 'L3 の境界をディストリビューションに置く', 'ルーテッドアクセス（L3 の境界はアクセス）'] });
    let s = P.s;
    const tier = (y, edge) => {
      const ly = [y, y + 42, y + 84];
      let g = '';
      // 塗る範囲 = L2（境界より下）
      const top = edge === 0 ? ly[0] + 16 : edge === 1 ? ly[1] + 16 : ly[2] + 16;
      if (edge < 2) g += `<rect x="40" y="${top}" width="640" height="${ly[2] + 22 - top}" rx="8" fill="${C.amberL}" fill-opacity="0.6" stroke="none"/>`;
      g += box(300, ly[0] - 12, 120, 26, 'コア', { c: edge === 0 ? 'b' : 'w', size: 11.5, bold: true });
      [200, 520].forEach(x => { g += box(x - 72, ly[1] - 12, 144, 26, 'ディストリビューション', { c: edge === 1 ? 'b' : 'w', size: 10.5 }); g += wire(x, ly[1] - 12, x < 360 ? 330 : 390, ly[0] + 14, { w: 1.6 }); });
      [110, 290, 430, 610].forEach(x => { g += box(x - 50, ly[2] - 12, 100, 26, 'アクセス', { c: edge === 2 ? 'b' : 'w', size: 11 }); g += wire(x, ly[2] - 12, x < 360 ? 200 : 520, ly[1] + 14, { w: 1.6 }); });
      return g;
    };
    P.ys.forEach((y, i) => { s += tier(y + 46, i); });
    s += t(20, P.ys[2] + P.h + 22, '青い機器にゲートウェイがある。黄色の範囲が 1 つの L2。ルーテッドアクセスでは L2 はアクセスの中だけ', { size: 11, fill: C.sub });
    return svg(720, P.ys[2] + P.h + 34, s, 'L3 の境界の置き場所と L2 の範囲');
  })();

  // ================================================================ l1-counters: 処理の順番とカウンタ
  const pipeFig = (() => {
    let s = '';
    const st = [['PHY', '信号 → ビット', ['symbol', 'FEC corrected']], ['MAC', 'FCS・長さを検査', ['CRC', 'runts / giants']], ['受信バッファ', 'メモリに書く', ['overrun', 'ignored']], ['転送処理', '出口を決める', ['input queue', 'drops']], ['送信キュー', '出口で順番待ち', ['output drops']], ['MAC 送信', '送り出す', ['collisions']]];
    const W = 104, G = 11.2;
    st.forEach(([n, d, c], i) => {
      const x = 20 + i * (W + G);
      s += box(x, 40, W, 48, [n, d], { c: 'w', size: 11 });
      s += box(x, 116, W, 44, c, { c: 'r', size: 10.5, ink: C.red });
      s += wire(x + W / 2, 88, x + W / 2, 116, { c: 'r', dash: true });
      if (i < 5) s += arrow(x + W, 64, x + W + G, 64, { c: 'k' });
    });
    s += t(20, 26, '受信（input）', { size: 12, bold: true }) + t(20 + 4 * (W + G), 26, '送信（output）', { size: 12, bold: true });
    s += t(20, 182, '赤い枠: その段階で破棄・検出したときに 1 増えるカウンタ（show interfaces の表記）', { size: 11, fill: C.sub });
    return svg(720, 192, s, 'フレームの処理の順番とカウンタ');
  })();

  // ================================================================ l1-duplex: パラレル検出
  const parFig = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 110, heads: ['① SW1 は 100M 全二重に固定。オートネゴシエーションの FLP を送らない', '② SW2（auto）は FLP が来ないので、信号の形から速度だけを検出する（パラレル検出）', '③ 全二重かどうかは分からないので、規格どおり半二重を選ぶ → 不一致'], tones: ['k', 'a', 'r'] });
    let s = P.s;
    P.ys.forEach((y0, i) => {
      const y = y0 + 62;
      s += dev(110, y, 'switch', 'SW1', { sub: '100 / full 固定' }) + dev(610, y, 'switch', 'SW2', { sub: i < 2 ? 'auto' : 'auto → 100 / half' });
      s += wire(146, y, 574, y, { w: 2, c: i === 2 ? 'r' : 'k' });
      if (i === 0) s += side(146, y, 574, y, { off: -12, c: 'k' }) + t(360, y - 20, '100M の信号（FLP なし）', { size: 11, anchor: 'middle' });
      if (i === 1) s += box(270, y - 32, 180, 24, '速度 = 100M ✓ / 二重 = ?', { c: 'a', size: 11 });
      if (i === 2) s += t(360, y - 10, 'full と half の不一致（負荷をかけるとエラー）', { size: 11.5, anchor: 'middle', fill: C.red, bold: true });
    });
    return svg(720, P.ys[2] + P.h + 8, s, '片方だけ固定したときに起きること');
  })();

  // ================================================================ l2-stack: 冗長化の方式
  const redundFig = (() => {
    const P = panels(4, { dir: 'v', arrow: false, h: 176, heads: ['STP: 2 本のうち 1 本をブロック', 'スタック ＋ LAG: 2 台を 1 台として扱う（制御部は 1 つ）', 'MC-LAG ＋ LAG: 2 台は別々の機器のまま、LAG だけ 1 つ', 'ルーテッドアクセス: 2 本とも L3 のリンク（ECMP）'] });
    let s = P.s;
    P.ys.forEach((y0, i) => {
      const y = y0 + 50;
      if (i === 1) s += zone(190, y - 24, 340, 68, '', 'k');
      s += dev(240, y, 'switch', i === 3 ? 'DIST1（L3）' : 'DIST1') + dev(480, y, 'switch', i === 3 ? 'DIST2（L3）' : 'DIST2') + dev(360, y + 92, 'switch', 'アクセス');
      s += wire(250, y + 42, 338, y + 76, { w: 2 }) + wire(470, y + 42, 382, y + 76, { w: 2, c: i === 0 ? 'r' : 'k', dash: i === 0 });
      if (i === 0) s += wire(276, y, 444, y, { w: 2 }) + ng(446, y + 74) + t(540, y + 96, '片方は待機（帯域は半分）', { size: 11, fill: C.red });
      if (i === 1) s += wire(276, y, 444, y, { w: 3, c: 'k' }) + t(600, y + 4, 'スタックケーブル', { size: 11, fill: C.sub }) + `<ellipse cx="360" cy="${y + 62}" rx="46" ry="9" fill="none" stroke="${C.purple}" stroke-width="2"/>`;
      if (i === 2) s += wire(276, y, 444, y, { w: 2.5, c: 'p' }) + t(600, y + 4, 'ピアリンク', { size: 11, fill: C.purple }) + `<ellipse cx="360" cy="${y + 62}" rx="46" ry="9" fill="none" stroke="${C.purple}" stroke-width="2"/>`;
      if (i === 3) s += wire(276, y, 444, y, { w: 2 }) + t(540, y + 96, '2 本とも使う（STP なし）', { size: 11, fill: C.sub });
    });
    return svg(720, P.ys[3] + P.h + 8, s, 'アクセスの上位を冗長にする 4 つの方式');
  })();

  // LAG の基本タブの 1 つ目の節は、図と説明文を差し替える（詳しく欄と設定例はそのまま）
  { const sec = NW.learn['l2-lag'].secs.find(x => x.h === '束ねると何が良いか');
    sec.h = '束ねるとどうなるか'; sec.fig = lagWhat;
    sec.body = NW.body4({
      need: 'スイッチ同士を 2 本でつないでも、そのままでは STP がループと判断して 1 本をブロックするので、通信に使えるのは 1 本だけです。',
      what: 'LAG（リンクアグリゲーション）は、複数の物理ポートを Port-channel という 1 つの論理ポートに束ねる仕組みです。束ねると、STP や VLAN の設定からは 1 本のポートとして扱われます。設定は、物理ポートに <code>channel-group 1 mode active</code> を入れて束ね、VLAN などの設定は <code>interface Port-channel1</code> 側に入れます。',
      result: 'ブロックされずに全部のメンバで転送でき、帯域はメンバの合計になります（1 つの通信が使えるのは 1 本分。振り分けの節）。メンバが 1 本切れても Port-channel は up のままで、残りのメンバで通信が続き、STP の再計算も起きません。',
      check: '<code>show etherchannel summary</code> で、Po1 が (SU)、各メンバが (P)（束ねられている）になっているかを見ます。メンバが切れても通信は止まらないので、監視でメンバの数も見ておきます。',
    }, 'l2-lag 束ねるとどうなるか'); }

  // LAG の要点（ひとことで）と、LAG と LACP の違い・モード・使う場面の節
  { const L = NW.learn['l2-lag'];
    L.lead = 'LAG（リンクアグリゲーション。Cisco の機器では EtherChannel と呼びます）は、複数の物理ポートを Port-channel という 1 つの論理ポートに束ねる仕組みです。LACP は、その束を相手と確かめながら組み、監視する標準のプロトコル（IEEE 802.1AX、旧 802.3ad）です。'
      + '<ul class="lead-pts"><li>メンバが 1 本切れても、残りのメンバで通信が続きます。</li><li>帯域はメンバの合計になります。ただし 1 つの通信（フロー）は 1 本分の速度までです。</li><li>STP にブロックされず、全部のメンバを同時に使えます。</li><li>スイッチ同士のほか、サーバ・NAS とスイッチの間でも使います。</li></ul>';
    const at = h => L.secs.findIndex(x => x.h === h) + 1;
    L.secs.splice(at('束ねるとどうなるか'), 0, { h: 'LAG と LACP の違い', fig: lagVsLacp, body: NW.body4({
      need: 'LAG を組む方法は 2 つあります。設定だけで束ねる方法（mode on、静的 LAG）と、LACP を使う方法（mode active / passive）です。どちらでも Port-channel はできますが、相手を確かめるかどうかが違います。',
      what: 'LAG は束ねた論理ポート（Port-channel）そのものを指し、LACP はその束を組んで監視するためのプロトコルです。LACP は IEEE 802.1AX（旧 IEEE 802.3ad）で決められた標準なので、メーカーの違うスイッチ同士や、サーバ・NAS とスイッチの間でも使えます。',
      result: 'mode on は相手と何も送り合わないので、配線ミスや片側だけの設定でもそのまま束に入れ、通信が届かなくなったりループになったりします。LACP なら、相手を確かめたポートだけを束に入れ、LACPDU が届かなくなったメンバは外します。相手が LACP に対応していない場合を除き、LACP を使います。',
      check: '<code>show etherchannel summary</code> の Protocol 列で、Port-channel が LACP で組まれているか（mode on なら「-」）を見ます。',
    }, 'l2-lag LAG と LACP の違い') });
    const m = L.secs.find(x => x.h === 'LACP のモード');
    m.fig = modesFig;
    m.body = NW.body4({
      need: 'LACP を有効にするモードには active と passive があります。どちらを入れるかで、自分から LACPDU を送るかどうかが変わります。',
      what: 'active は自分から LACPDU を送り、passive は相手から LACPDU を受けたときだけ返します。LACP はやり取りが始まらないと束ねないので、少なくとも片側が active である必要があります。',
      result: '両側 passive では誰も送らず、Port-channel は up しません。片側が on（LACP なし）だと、on の側は束ねて転送し、active の側は LACPDU が返ってこないので束ねず、両端の状態が食い違います。両側 active にそろえておけば、どちらの機器を先に設定しても束になります。',
      check: '<code>show lacp neighbor</code> に相手が出ていれば、LACPDU が届いています。出ていないときは、相手の mode と、リンクが up かを確かめます。',
    }, 'l2-lag LACP のモード / active と passive');
    L.secs.splice(at('LACP のモード'), 0, { h: '使う場面と、両端でそろえる値', fig: useFig, body: NW.body4({
      need: 'LAG はスイッチ同士だけでなく、サーバや NAS とスイッチの間でも使います。どちらも、両端の設定がそろっていないと束にならない、または束になっても通信が届かないことがあります。',
      what: 'スイッチ同士では、両端に channel-group を入れて Port-channel を作ります。サーバ・NAS では OS の機能（Linux の bonding の mode 802.3ad、Windows の NIC チーミングの LACP）で NIC を束ね、スイッチ側は LACP の Port-channel にします。',
      result: 'メンバの速度・デュプレックス・VLAN（access の VLAN、trunk の allowed VLAN）が他のメンバと違うと、そのポートは束から外れます（suspended）。MTU は LACP では確かめないので、サーバとスイッチで違っても束は up のままで、大きいパケットだけが破棄されます。',
      check: 'スイッチで <code>show etherchannel summary</code>（メンバの状態）と <code>show interfaces Port-channel10</code>（MTU）を、Linux のサーバで <code>cat /proc/net/bonding/bond0</code>（相手の情報とメンバの状態）を見て、両端の値を比べます。',
    }, 'l2-lag 使う場面') });
  }

  NW.addLearnFigs({
    'l2-lag': {
      base: { 'LACP のモード': [{ fig: lacpWhat, body: {
        need: 'Port-channel に束ねたポートは 1 本として扱われるので、束ねたポートの先が同じ相手につながっていることが前提です。しかし、それは設定だけでは分かりません。LACP を使わずに束ねる（mode on）と、1 本だけ別のスイッチに配線してしまったとき、その機器へもフレームが振り分けられて通信が届かなくなったり、ループになったりします。',
        what: 'LACP（Link Aggregation Control Protocol）は、この確認を自動で行うプロトコルです。メンバにするポートごとに LACPDU というフレームを相手と送り合い、自分の機器を示す System ID と、ポートのグループを示す Key を知らせ合います。',
        result: '両端の値がそろったポートだけが Port-channel に入り、通信に使われます。相手が違う・設定が違うポートは束ねずに外します（suspended）。LACPDU が届かなくなったポート（光の片芯断など）も束から外れるので、片方向しか通らないリンクに通信を流し続けることもありません。',
        check: '<code>show lacp neighbor</code> で相手の System ID と Key を、<code>show etherchannel summary</code> でメンバの状態（P = 束ねている、s = 外した）を見ます。',
      } }] },
      mech: { 'ハッシュによる振り分け': [{ fig: hashFig, body: {
        need: 'LAG の 2 本のどちらにフレームを出すかは、スイッチがフレームごとに決めます。ただし同じ通信のフレームが別々のメンバに出ると、届く順番が入れ替わり、TCP の再送や速度の低下の原因になります。',
        what: 'そこでスイッチは、送信元・宛先の IP などからハッシュ値を計算し、メンバの数で割った余りで出口を決めます。同じ通信（フロー）は毎回同じ値になるので、同じメンバから出ます。',
        result: '1 つのフローは 1 本分の速度しか出ず、フローの数が少ないとメンバの使用率が偏ります。偏っているときは、ハッシュに使う値（load-balance の方式）を、流れている通信の中身に合わせて変えます。',
        check: '<code>show etherchannel load-balance</code> で今の方式を、<code>show interfaces</code> で各メンバの output rate を比べて偏りを見ます。',
      } }] },
      design: { 'LAG と ECMP': [{ fig: ecmpFig, body: {
        need: '複数のリンクを同時に使って帯域と冗長を得る方法は、LAG のほかに ECMP があります。どちらを使うかは、つなぐ相手が 1 台か、別々の複数台かで決まります。',
        what: 'ECMP（Equal Cost Multi-Path）はルーティングの動きです。同じ宛先へのコストが同じ経路が複数あると、ルータは経路表にネクストホップを複数載せ、フローごとに振り分けて同時に使います。',
        result: '片方の経路が落ちると、ルーティングプロトコルがその経路を消し、残りの経路だけに流します。L3 の区間では各リンクを別々のサブネットにして ECMP で使うと、障害の検知と迂回をルーティングプロトコル（BFD と組み合わせる）にそろえられます。',
        check: '<code>show ip route 10.0.0.0</code> で、同じ宛先にネクストホップが 2 つ（via R2、via R3）載っているかを見ます。',
      } }] },
    },
    'l2-stack': {
      mech: { 'MC-LAG の仕組み': [{ fig: mclagFig, body: {
        need: 'サーバやアクセススイッチを上位の 2 台につないで冗長にするとき、2 台に別々につなぐと STP がどちらかのリンクをブロックし、帯域は半分になります。上位の 1 台に LAG でつなげば 2 本とも使えますが、その 1 台が止まると全部止まります。',
        what: 'MC-LAG（vPC・MLAG など）は、別々の 2 台のスイッチが同じ System ID で LACP を送り、下の機器から 1 台に見せる仕組みです。下の機器は普通の LAG として 2 本を束ねます（LACP は <a href="#/learn/l2-lag">LAG の教材</a>）。2 台はピアリンクで MAC アドレステーブルなどを同期し、どちらに届いたフレームでも同じ LAG へ転送できるようにしています。',
        result: '下の機器は 2 本とも使え、片側のリンクや上位の 1 台が止まっても残りのリンクで通信が続きます。普段の通信はピアリンクを通らず、片側のリンクが落ちたときだけ通ります。',
        check: '上位の 2 台で <code>show vpc</code>（NX-OS）や <code>show mlag</code>（EOS）を実行し、ピアリンクとキープアライブが up、各 LAG が両側で up かを見ます。',
      } }] },
      design: { '冗長化の方式': [{ fig: redundFig, body: {
        need: 'アクセススイッチを上位の 2 台につなぐのは、上位の 1 台やリンクが止まっても通信を続けるためです。方式によって、普段 2 本とも使えるか、上位の障害でどれだけ止まるか、OS の更新を 1 台ずつできるかが変わります。',
        what: 'STP は 1 本をブロックします。スタックは 2 台を 1 台として扱い、LAG で 2 本とも使います。MC-LAG は 2 台が別々の機器のまま LAG を組みます。ルーテッドアクセスは L2 をアクセスの中に閉じ、2 本の L3 リンクを ECMP で使います。',
        result: 'STP は普段の帯域が半分です。スタックは制御部が 1 つなので OS の更新が全体に影響します。MC-LAG とルーテッドアクセスは、2 本とも使え、1 台ずつ更新できます。',
        check: '採用した方式で、上位 1 台の停止・リンク断・OS 更新のそれぞれで通信が何秒止まるかを、切替試験で測って確かめます。',
      } }] },
    },
    'l2-stp': {
      mech: { 'ポートの役割の決め方': [{ fig: stpRoles, body: {
        need: 'スイッチ同士を冗長につなぐとループができ、ブロードキャストが回り続けてネットワークが止まります。',
        what: 'STP は、ループになるリンクのうち必要なポートだけをブロックして、ループのない形にします。まずルートブリッジ（Bridge ID が一番小さいスイッチ）を 1 台決め、各スイッチはルートへ一番近いポートをルートポート（RP）にします。リンクごとにルートへ近い側のポートが指定ポート（DP）になり、どちらでもないポートを代替ポート（ALT）としてブロックします。コストが同じときに比べる値は下の表のとおりです。',
        result: 'ブロックしたポートは、ほかのリンクが切れたときに転送を始める予備になります。どのポートがブロックされるかはこの決め方で予測でき、意図しないポートがブロックされているときは、ルートの優先度やコストの設定で変えます。',
        check: '<code>show spanning-tree vlan 10</code> の Role 列（Root / Desg / Altn）と Sts 列（FWD / BLK）で、各ポートの役割と状態を見ます。',
      } }] },
    },
    'l2-sec': {
      mech: { '判定の中身': [{ fig: snoopFig, body: {
        need: '利用者のポートに家庭用のルータなどがつながると、そこから DHCP の応答が出て、周りの PC が間違ったゲートウェイを受け取ります。また ARP の応答を偽って GW になりすますと、他人の通信を自分の PC に向けられます。',
        what: 'DHCP スヌーピングは、DHCP サーバの応答を受けてよいポート（trust、正規のサーバや上位へのポート）を決め、それ以外（untrust）から来た応答を破棄します。同時に、正規のサーバが払い出した MAC・IP・ポートの組をバインディングテーブルに記録します。DAI（Dynamic ARP Inspection）は、untrust のポートで受けた ARP の送信元 MAC と IP をこの記録と比べ、記録に無い組み合わせを破棄します。',
        result: '不正な DHCP サーバや ARP のなりすましがあっても、利用者の PC には届きません。一方で、固定 IP の機器は記録に載らないので、許可を入れておかないと ARP が破棄されて通信できなくなります。',
        check: '<code>show ip dhcp snooping binding</code> で記録を、<code>show ip dhcp snooping statistics</code> と <code>show ip arp inspection statistics</code> で破棄した数を見ます。',
      } }] },
    },
    'l2-vlan': {
      design: { 'L2 の範囲': [{ fig: l2ScopeFig, body: {
        need: '1 つの VLAN の中は 1 つの L2 です。ブロードキャストとループの影響はその範囲全体に届き、STP もその範囲で動きます。どこまでを 1 つの L2 にするかは、設計で決める必要があります。',
        what: 'L2 の範囲は、ゲートウェイ（SVI やルーテッドポート）を置いた機器、つまり L3 の境界で区切られます。ゲートウェイを 2 台に置く場合は FHRP で冗長化します（<a href="#/learn/ha-fhrp">FHRP の教材</a>）。',
        result: '境界を上（コア）に置くほど、同じ VLAN をどのスイッチにも出せる代わりに、1 回のループで止まる範囲が広がります。境界を下（アクセス）に置くほど影響範囲は小さくなり STP も要らなくなりますが、同じ VLAN を別のスイッチに出せなくなります。',
        check: '<code>show ip interface brief</code> で SVI がどの機器にあるか、<code>show vlan brief</code> と <code>show interfaces trunk</code> で各 VLAN がどのスイッチまで出ているかを確かめます。',
      } }] },
    },
    'l1-counters': {
      mech: { '処理の順番とカウンタ': [{ fig: pipeFig, body: {
        need: 'エラーや破棄のカウンタが増えていても、名前だけでは原因が光やケーブルなのか、機器の処理能力なのか、輻輳なのかが分かりません。',
        what: 'カウンタは、ポートの中の処理の段階ごとに付いています。受信したフレームは PHY → MAC → 受信バッファ → 転送処理の順に処理され、出口の送信キューを経て送り出されます。図の赤い枠が、各段階で破棄・検出したときに増えるカウンタです。',
        result: 'どの段階のカウンタが増えているかで、原因が物理層（PHY・MAC）、処理能力（バッファ・CPU）、出口の輻輳（送信キュー）のどれかを分けられます。',
        check: '<code>show interfaces</code> と <code>show interfaces counters errors</code> の出力に、図の名前のまま出ます。',
      } }] },
    },
    'l1-duplex': {
      ops: { '片方だけ固定したとき': [{ fig: parFig, body: {
        need: '速度とデュプレックスを片側だけ固定すると、リンクは上がり ping も通るのに、負荷をかけると遅くなる不一致が起きます。',
        what: 'オートネゴシエーションは、FLP（Fast Link Pulse）というパルスの並びで、対応する速度と全二重・半二重を送り合います。固定した側は FLP を送らないので、auto の側は信号の形から速度だけを判断し（パラレル検出）、全二重かどうかは分からないため規格どおり半二重を選びます。',
        result: '固定した側は全二重、auto の側は半二重になり、半二重の側で衝突（late collision）、全二重の側で CRC が増えます。直すときは、両側を auto にそろえるか、両側を同じ値で固定します。',
        check: '両端で <code>show interfaces status</code> の Duplex 列を見ます（a-full / a-half の a はオートネゴシエーションで決まった値）。',
      } }] },
    },
  });

  NW.learn['l2-lag'].secs.find(x => x.h === 'LACP のモード').parts.push({ fig: modeTab, body: NW.body4({
    need: 'channel-group の mode の値で、LACP を使うか、自分から送るかが決まります。',
    what: 'active と passive は LACP、on はプロトコルなしです。desirable と auto は Cisco 独自の PAgP で、Cisco の機器同士でしか束ねられません。',
    result: '他社のスイッチやサーバとつなぐこともあるので、新しく組む LAG は LACP の active にそろえます。',
    check: '<code>show running-config interface Gi1/0/47</code> の channel-group の行で mode を、<code>show etherchannel summary</code> の Protocol 列（LACP / PAgP / -）で使っているプロトコルを見ます。',
  }, 'l2-lag LACP のモード / mode の値') });
})();
