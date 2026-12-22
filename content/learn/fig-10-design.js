// 設計・試験・移行の図: docs/research/design/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, term, termH, table, panels, flowV, ng, ok, seq, bar, num, zone, pkt, C } = NW.K;
  const L = id => NW.learn[id];
  const tag = NW.memoTag, append = NW.addPartsAfter, after = NW.addSecAfter;
  const lbl = (x, y, s, o = {}) => t(x, y, s, Object.assign({ size: 11, fill: C.sub }, o));
  const lead = (id, s, pts) => { L(id).lead = s + '<ul class="lead-pts">' + pts.map(p => `<li>${p}</li>`).join('') + '</ul>'; };
  // 役割タブ（仕組み・設計など）の節に memo だけを付ける
  const tabTag = (id, tab, h, m) => { const T = (NW.learnTab[id] || {})[tab], s = T && T.secs.find(x => x.h === h); if (s) s.memo = m; else console.warn('節が見つかりません:', id, tab, h); };

  // ================================================================ ops-monitor

  // ================================================================ req-nfr
  const nfrWhat = (() => {
    let s = '';
    s += box(20, 10, 320, 40, '機能要件（何をするか）', { c: 'k', bold: true, size: 13 }) + box(380, 10, 320, 40, '非機能要件（どれだけ・どのように）', { c: 'b', bold: true, size: 13 });
    const rows = [['拠点から本社のシステムが使える', '年間の停止 53 分以内、切替 3 秒以内'], ['拠点からインターネットに出られる', 'ピーク時の利用率 70% 以下、遅延 50 ms 以内'], ['機器を監視する', '24 時間監視、検知から 15 分以内に連絡'], ['管理者が機器に接続できる', 'SSH のみ、操作ログを 1 年保管']];
    rows.forEach(([a, b], i) => { const y = 64 + i * 48; s += box(20, y, 320, 38, a, { c: 'w', size: 12 }) + box(380, y, 320, 38, b, { c: 'w', size: 12 }) + arrow(342, y + 19, 378, y + 19, { c: 'k' }); });
    s += t(20, 280, ['機能要件だけだと「つながる」構成は作れるが、冗長の範囲・回線の太さ・監視の作り方は決まらない', '*非機能要件の数値から、構成と試験の合否の基準が決まる'], { size: 12, lh: 21 });
    return svg(720, 312, s, '同じ機能に対して、どれだけ・どのようにを決める');
  })();

  const toNum = (() => {
    let s = '';
    const rows = [['「止まらないように」', '稼働率 99.99%、単一故障で切替 3 秒以内', '機器・回線の冗長化、HSRP・BFD'], ['「速く」', '拠点 100 Mbps、ピーク利用率 70% 以下', '回線の帯域、QoS'], ['「将来も使える」', '5 年で拠点 30・帯域 2 倍', 'ポート数・機種の上限'], ['「ちゃんと監視」', '検知から 15 分以内に連絡', '監視項目・通知の経路']];
    s += t(20, 16, 'あいまいな言葉', { size: 12, bold: true }) + t(230, 16, '数値の要件', { size: 12, bold: true }) + t(500, 16, '決まる設計', { size: 12, bold: true });
    rows.forEach(([a, b, c], i) => { const y = 28 + i * 54; s += box(20, y, 180, 40, a, { c: 'a', size: 12 }) + arrow(202, y + 20, 226, y + 20, { c: 'k' }) + box(230, y, 240, 40, b, { c: 'b', size: 11.5 }) + arrow(472, y + 20, 496, y + 20, { c: 'k' }) + box(500, y, 200, 40, c, { c: 'w', size: 11.5 }); });
    s += t(20, 254, '数値にすると、試験でその値を測って合否を判定できる。根拠（止まると何が困るか）も一緒に残す', { size: 11.5 });
    return svg(720, 268, s, 'あいまいな言葉を数値にする');
  })();

  const avBars = (() => {
    let s = '';
    const rows = [['99.9%', 8.76 * 60, '年 8.76 時間'], ['99.99%', 52.6, '年 52.6 分'], ['99.999%', 5.3, '年 5.3 分']];
    const sc = 480 / (8.76 * 60);
    rows.forEach(([a, m, l], i) => { const y = 20 + i * 56; s += t(20, y + 22, a, { size: 14, bold: true }) + box(110, y, Math.max(m * sc, 3), 34, null, { c: 'r' }) + t(110 + Math.max(m * sc, 3) + 8, y + 22, l, { size: 12, fill: C.red }); });
    s += t(20, 196, ['年間の停止時間 = (1 − 稼働率) × 8,760 時間', '*9 が 1 つ増えるごとに、許される停止時間は 1/10 になる。費用（冗長・保守契約・運用）は大きく増える'], { size: 12, lh: 22 });
    return svg(720, 240, s, '稼働率と年間の許容停止時間');
  })();

  const useNfr = (() => {
    let s = '';
    s += zone(20, 10, 330, 220, '本社: 99.99%（年 53 分以内）', 'b') + zone(370, 10, 330, 220, '拠点: 99.9%（年 8.8 時間以内）', 'k');
    s += dev(110, 70, 'router', 'HQ-R1') + dev(260, 70, 'router', 'HQ-R2') + dev(110, 160, 'l3', 'CORE1') + dev(260, 160, 'l3', 'CORE2') + wire(110, 112, 110, 136) + wire(260, 112, 260, 136) + wire(134, 160, 236, 160) + wire(132, 112, 240, 140) + wire(238, 112, 130, 140);
    s += dev(440, 60, 'cloud', '閉域網') + dev(630, 60, 'cloud', 'LTE');
    s += dev(535, 140, 'router', 'BR1') + wire(514, 128, 478, 66, { c: 'k' }) + wire(556, 128, 588, 66, { c: 'k', dash: true }) + lbl(496, 116, '主回線', { anchor: 'end' }) + lbl(578, 116, '副回線');
    s += t(390, 196, ['機器は 1 台、回線は冗長化', '機器の故障は予備機を翌営業日に交換'], { size: 11.5, lh: 18 });
    s += t(20, 256, ['*本社は機器・回線とも冗長化。拠点は回線だけ冗長化し、機器は予備機と保守契約で MTTR を決める', '試験では「単一故障で切替 3 秒以内」を本社の各機器・回線で測って判定する'], { size: 11.5, lh: 21 });
    return svg(720, 296, s, '要件の数値から決まる構成');
  })();

  lead('req-nfr', '非機能要件は、システムが「何をするか」ではなく「どれだけ・どのように」動くかを決める要件です。可用性・性能・拡張性・運用保守性・移行性・セキュリティを、測れる数値で合意します（IPA「非機能要求グレード」）。', [
    '6 つの分類で、決め忘れの要件を探します。', 'あいまいな言葉を数値にすると、設計と試験の合否の基準になります。', '年間の停止時間 = (1 − 稼働率) × 8,760 時間。99.9% は 8.76 時間、99.99% は 53 分です。', '直列の稼働率は掛け算、並列は 1 − (1 − A)(1 − B) です。']);
  NW.addLearnIntro({ 'req-nfr': [{ h: '非機能要件とは', fig: nfrWhat, memo: 'req-nfr:1', body: {
    need: '「拠点から本社のシステムが使える」だけで作ると、止まったときの時間や速さで、後から利用者と食い違います。',
    what: '非機能要件は、機能ごとに「どれだけ止まってよいか」「どれだけの量・速さか」「どう運用するか」を数値で決めます。',
    result: '数値から冗長の範囲・回線の帯域・監視の作り方が決まり、試験の合否もその数値で判定できます。',
    check: '要件の各項目に、数値・測り方・根拠があるかを見ます。',
  } }] });
  tag('req-nfr', '6 つの分類', 'req-nfr:2');
  append('req-nfr', '数字にする', [{ fig: toNum, memo: 'req-nfr:3', body: {
    need: '「止まらないように」「速く」のままでは、設計者ごとに冗長の範囲や帯域が違い、試験でも合否が決まりません。',
    what: 'あいまいな言葉を、測れる数値（稼働率・切替時間・帯域・利用率・連絡までの時間）に置き換え、根拠と一緒に合意します。',
    result: '数値から設計（冗長化、HSRP・BFD、回線の帯域、監視項目）が決まり、試験ではその値を測って判定できます。',
    check: '要件定義書の各項目が数値と測り方で書かれているか、設計書の各構成がどの要件から来たかを見ます。',
  } }]);
  tag('req-nfr', '稼働率の計算', 'req-nfr:5');
  append('req-nfr', '稼働率の計算', [{ fig: avBars, memo: 'req-nfr:4', body: {
    need: '稼働率の数値だけでは、どれだけの停止が許されるのかが伝わりません。',
    what: '年間の停止時間 = (1 − 稼働率) × 8,760 時間で、稼働率を許容停止時間に直します。',
    result: '99.9% なら年 8.76 時間、99.99% なら年 52.6 分、99.999% なら年 5.3 分です。9 が 1 つ増えるごとに停止時間は 1/10 になり、構成と費用が大きく変わります。',
    check: '運用開始後、監視の記録から実際の停止時間を集計し、要件と比べます。計画停止を含めるかの定義も確かめます。',
  } }]);
  after('req-nfr', '稼働率の計算', { h: '使用例: 本社と拠点の要件から決まる構成', fig: useNfr, memo: 'req-nfr:6', body: {
    need: '本社と拠点 20 か所の WAN を更改します。本社は全社の業務が止まり、拠点は 40 名程度が止まります。',
    what: '本社は稼働率 99.99%（年 53 分）・単一故障で切替 3 秒以内、拠点は 99.9%（年 8.8 時間）と決め、帯域・監視・セキュリティも数値で決めます。',
    result: '本社は機器・回線とも冗長化、拠点は回線だけ冗長化して機器は予備機で対応、と要件から構成が決まります。',
    check: '要件と構成の対応表、試験仕様書の合否の基準（切替 3 秒以内など）が要件の数値と一致しているかを見ます。',
  } });

  // ================================================================ test-coverage
  const eqPart = (() => {
    let s = '';
    const X = v => 40 + v * 2.2;
    s += t(20, 16, 'ACL: 10.1.10.0/26（.0〜.63）からだけ許可', { size: 12.5, bold: true });
    s += bar(X(0), 40, X(64) - X(0), 32, [[1, 'g', '許可される範囲']]) + bar(X(64), 40, X(256) - X(64), 32, [[1, 'r', '拒否される範囲']]);
    [[0, '.0'], [64, '.64'], [128, '.128'], [192, '.192'], [255, '.255']].forEach(([v, l]) => { s += lbl(X(v), 92, l, { anchor: 'middle' }); });
    s += num(X(30), 120, 1, 'g') + t(X(30), 146, '.30 を 1 つ', { size: 11.5, anchor: 'middle', fill: C.green }) + num(X(160), 120, 2, 'r') + t(X(160), 146, '.160 を 1 つ', { size: 11.5, anchor: 'middle', fill: C.red });
    s += t(20, 184, ['同じ動きをする値の集まり（許可の範囲・拒否の範囲）から代表を 1 つずつ選ぶ（同値分割）', '*256 個すべてを試さなくても、2 つの試験で両方の動きを確かめられる。範囲の端は境界値の試験で別に確かめる'], { size: 12, lh: 22 });
    return svg(720, 226, s, '同値分割: 範囲ごとに代表を選ぶ');
  })();

  const useCov = (() => {
    let s = '';
    s += box(20, 20, 220, 60, ['SEC-03', '拠点 PC から業務サーバへの', 'HTTPS のみ許可'], { c: 'b', size: 11.5 });
    const T = [['T-031 正常', '10.2.10.21 → 10.1.30.10:443', '許可', 'g'], ['T-032 異常', '10.2.10.21 → 10.1.30.10:22', '拒否', 'r'], ['T-033 境界', '10.2.10.255 → :443 / 10.2.11.0 → :443', '許可 / 拒否', 'a'], ['T-034 異常', '10.2.20.5（別 VLAN）→ :443', '拒否', 'r']];
    T.forEach(([id, c, r, col], i) => { const y = 10 + i * 52; s += wire(240, 50, 290, y + 20, { c: 'k' }) + box(290, y, 410, 40, null, { c: 'w' }) + t(300, y + 17, id, { size: 11.5, bold: true, halo: false }) + t(300, y + 33, c, { size: 11, halo: false }) + t(690, y + 26, r, { size: 12, bold: true, anchor: 'end', fill: ({ g: C.green, r: C.red, a: C.amber })[col], halo: false }); });
    s += t(20, 240, ['*要件 1 つに、正常・異常・境界の試験を結び付ける', 'T-033 は、ワイルドカードマスクを 0.0.1.255 と誤って書いた場合に 10.2.11.0 が許可されて見つかる'], { size: 11.5, lh: 21 });
    return svg(720, 280, s, '要件 SEC-03 と試験項目');
  })();

  lead('test-coverage', '試験観点の網羅は、試験の対象と観点（正常・異常・境界・冗長・性能・運用）を表にして漏れと偏りを見つけることです。トレーサビリティは、要件と試験を ID で結び、すべての要件が試験で確かめられていることを示すことです。', [
    '観点マトリクスの空いているマスが、試験していない組み合わせです。', '試験のない要件・要件のない試験を、ID の対応表で見つけます。', '同値分割で範囲ごとに代表を選び、境界値で範囲の端とその外側を試します。', '許可されることだけでなく、拒否されることも確かめます。']);
  tag('test-coverage', '観点マトリクス', 'test-coverage:1');
  tag('test-coverage', 'トレーサビリティ', 'test-coverage:2');
  tag('test-coverage', '正常・異常・境界', 'test-coverage:4');
  append('test-coverage', '正常・異常・境界', [{ fig: eqPart, memo: 'test-coverage:3', body: {
    need: '値の範囲を持つ設定（ACL・プレフィックスリスト・VLAN の範囲）を、すべての値で試すことはできません。',
    what: '同じ動きをする値の集まり（許可される範囲、拒否される範囲）に分け、それぞれから代表を 1 つずつ選んで試します。範囲の端とその外側は、境界値の試験で別に試します。',
    result: '少ない試験で、許可と拒否の両方の動きを確かめられます。境界値と組み合わせると、マスクの書き間違いも見つかります。',
    check: '試験の結果を ACL の各行の matches の増加で確かめます（<code>show access-lists</code>）。',
  } }]);
  after('test-coverage', '正常・異常・境界', { h: '使用例: ACL の要件と試験', fig: useCov, memo: 'test-coverage:5', body: {
    need: '拠点の ACL（10.2.10.0/24 から本社 10.1.30.0/24 の TCP 443 だけを許可）の試験項目を作ります。',
    what: '要件 SEC-03 に、正常（443 が許可）、異常（22 が拒否、別 VLAN が拒否）、境界（範囲の最後のアドレスと、範囲の外の最初のアドレス）の試験を結び付けます。',
    result: '1 つの要件に 4 つの試験が対応し、トレーサビリティの表で SEC-03 が確かめられていることを示せます。',
    check: '各試験の結果を、端末での通信の可否と ACL の該当行の matches で記録します。',
  } });

  // ================================================================ test-perf
  const perfWhat = (() => {
    let s = '';
    s += dev(90, 70, 'server', 'TG port1', { sub: '送信' }) + dev(360, 70, 'fw', 'FW1（試験対象）') + dev(630, 70, 'server', 'TG port2', { sub: '受信' });
    s += wire(114, 70, 332, 70) + wire(388, 70, 606, 70);
    s += side(114, 70, 332, 70, { off: -16, c: 'b', trim: [8, 8] }) + side(388, 70, 606, 70, { off: -16, c: 'b', trim: [8, 8] });
    s += t(223, 40, '1518 バイト × 60 秒', { size: 11.5, anchor: 'middle', fill: C.blue }) + t(497, 40, '届いた数を数える', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += table(20, 130, [160, 170, 170, 160], [['フレーム', '送った数（60 秒）', '届いた数', '損失率'], ['1518 バイト 100%', '4,876,440', '4,876,440', '0%'], ['64 バイト 100%', '89,285,700', '37,500,000', '58%']], { size: 11.5, rh: 28, hl: (r) => (r === 2 ? 'r' : null) });
    s += t(20, 236, '*送った数と届いた数を比べ、損失が出ない最大のレート（スループット）・遅延・損失率を、決めた条件で測る', { size: 12 });
    return svg(720, 252, s, 'ジェネレータから試験対象を通して送り、届いた数と比べる');
  })();

  const measSys = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 事前確認: ジェネレータのポートを直結し、全フレームサイズで 100% 流れることを確かめる', '② 途中のスイッチが 1G: FW1 の前で上限になり、FW1 の性能を測れない'], tones: ['g', 'r'] });
    let s = P.s;
    s += dev(150, P.ys[0] + 80, 'server', 'TG port1') + dev(550, P.ys[0] + 80, 'server', 'TG port2') + wire(174, P.ys[0] + 80, 526, P.ys[0] + 80, { c: 'g', w: 2.4 }) + t(350, P.ys[0] + 70, '10G 直結: 損失 0（測定系の上限 ≧ 10G）', { size: 11.5, anchor: 'middle', fill: C.green });
    const y = P.ys[1] + 80;
    s += dev(90, y, 'server', 'TG port1') + dev(270, y, 'switch', 'SW（1G）') + dev(450, y, 'fw', 'FW1（10G）') + dev(630, y, 'server', 'TG port2');
    s += wire(114, y, 242, y) + wire(298, y, 422, y, { c: 'r', w: 2.4 }) + wire(478, y, 606, y);
    s += lbl(178, y - 10, '10G', { anchor: 'middle' }) + t(360, y - 10, '1G が上限', { size: 11.5, anchor: 'middle', fill: C.red }) + lbl(542, y - 10, '10G', { anchor: 'middle' });
    s += t(40, P.ys[1] + 138, '結果が 1 Gbps で頭打ちになり、FW1 の性能が 1 Gbps に見える', { size: 11.5, fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, '測定系の上限を先に確かめる');
  })();

  const binSearch = (() => {
    let s = '';
    const X = i => 100 + i * 100, Y = r => 200 - r * 1.7;
    s += wire(80, Y(0), 680, Y(0), { c: 'k' }) + wire(80, Y(0), 80, Y(100), { c: 'k' });
    [0, 50, 100].forEach(r => { s += lbl(72, Y(r) + 4, r + '%', { anchor: 'end' }); });
    const tr = [[100, 0], [50, 1], [75, 0], [62.5, 1], [68.75, 0], [65.6, 1]];
    tr.forEach(([r, okk], i) => { s += `<circle cx="${X(i)}" cy="${Y(r)}" r="7" fill="${okk ? C.green : C.red}"/>` + t(X(i) + 12, Y(r) + (okk ? 22 : -8), r + '%' + (okk ? ' 損失なし' : ' 損失あり'), { size: 11, fill: okk ? C.green : C.red }) + lbl(X(i), Y(0) + 18, (i + 1) + ' 回目', { anchor: 'middle' }); if (i) s += wire(X(i - 1), Y(tr[i - 1][0]), X(i), Y(r), { c: 'k', dash: true }); });
    s += t(20, 250, ['損失あり → 今のレートと「損失なしの最大」の中間へ下げる。損失なし → 「損失ありの最小」との中間へ上げる', '*幅が決めた精度（例: 0.5%）以下になったら終える。結果は 65.6%（損失なしの最大）'], { size: 11.5, lh: 21 });
    return svg(720, 292, s, '二分探索でスループットを求める（1 回 60 秒）');
  })();

  const ppsFig = (() => {
    let s = '';
    const W = 600, unit = W / (5 * 1538);
    s += t(20, 16, '1 Gbps のリンクで同じ時間に送れるフレーム', { size: 12.5, bold: true });
    let x = 80;
    s += t(20, 50, '1518', { size: 12, bold: true });
    for (let i = 0; i < 5; i++) { s += box(x, 32, 1518 * unit, 28, null, { c: 'b', r: 2 }) + box(x + 1518 * unit, 32, 20 * unit, 28, null, { c: 'k', r: 0 }); x += 1538 * unit; }
    x = 80; s += t(20, 104, '64', { size: 12, bold: true });
    for (let i = 0; i < 91; i++) { s += `<rect x="${x}" y="86" width="${64 * unit}" height="28" fill="${C.blueL}" stroke="${C.blue}" stroke-width="0.6"/>` + `<rect x="${x + 64 * unit}" y="86" width="${20 * unit}" height="28" fill="${C.grayL}"/>`; x += 84 * unit; }
    s += t(20, 148, ['1 フレームごとにプリアンブル 8 バイトとフレーム間ギャップ 12 バイト（灰色）が付く', '最大 pps = 10^9 ÷ ((フレーム長 + 20) × 8)', '*1518 バイト: 81,274 pps　64 バイト: 1,488,095 pps（18 倍）', '機器はフレームごとに宛先を調べるので、小さいフレームほど処理の数が多く、先に上限に達する'], { size: 12, lh: 21 });
    return svg(720, 236, s, 'フレームサイズと 1 秒あたりのフレーム数（pps）');
  })();

  const tcpWin = (() => {
    let s = seq([['送信側', 140], ['受信側', 540]], [['送信側', '受信側', '64 KB を送る（ウィンドウ分）', 'b'], ['送信側', '送信側', 'ウィンドウを使い切ったので ACK を待つ（RTT 10 ms）', 'a'], ['受信側', '送信側', 'ACK（受信した）', 'g'], ['送信側', '受信側', '次の 64 KB を送る', 'b']], { gap: 36 });
    s += t(20, 228, ['10 ms に 64 KB しか送れない: 65,536 × 8 ÷ 0.01 ≒ 52 Mbps（回線が 1 Gbps でも）', '*帯域を使い切るには ウィンドウ ≧ 帯域 × RTT（BDP）。1 Gbps × 10 ms = 1.25 MB', '試験では iperf3 の -w（ウィンドウ）や -P（並列数）を変えて、回線と TCP の上限を分けて測る'], { size: 12, lh: 21 });
    return svg(720, 294, s, '1 本の TCP の上限はウィンドウと RTT で決まる');
  })();

  const usePerf = (() => {
    let s = '';
    s += dev(90, 50, 'server', 'TG port1') + dev(360, 50, 'fw', 'FW1') + dev(630, 50, 'server', 'TG port2') + wire(114, 50, 332, 50) + wire(388, 50, 606, 50) + lbl(300, 40, 'inside', { anchor: 'end' }) + lbl(420, 40, 'outside');
    s += table(20, 110, [180, 500], [['条件', '値'], ['フレームサイズ', '64 / 128 / 256 / 512 / 1024 / 1280 / 1518'], ['1 回の測定', '60 秒、損失 0 の最大レートを二分探索'], ['FW1 の設定', '本番と同じ（ACL・NAT・ログ）'], ['事前確認', 'TG の直結で全サイズ 100%']], { size: 11.5, rh: 26 });
    s += t(20, 264, '結果（損失 0 の最大レート）', { size: 12, bold: true });
    s += lbl(20, 290, '1518') + bar(80, 276, 600, 22, [[1, 'g', '100%（1 Gbps）']]) + lbl(20, 320, '64') + bar(80, 306, 600, 22, [[0.42, 'a', '42%（約 62 万 pps）'], [0.58, 'w', '']]);
    return svg(720, 340, s, 'FW1 のスループット試験（要件: 1518 バイトで 1 Gbps、損失なし）');
  })();

  lead('test-perf', '性能試験は、機器や区間のスループット・遅延・パケット損失を、決めた条件（フレームサイズ・方向・時間）で測り、要件と比べて合否を判定する試験です（RFC 2544、TCP は RFC 6349）。', [
    '測定系（ジェネレータ・途中のスイッチ）が試験対象より速いことを、直結で先に確かめます。', 'スループットは、損失が出ない最大のレートを二分探索で求めます。', '小さいフレームほど 1 秒あたりのフレーム数が多く、機器の処理の上限に先に達します。', '1 本の TCP のスループットは ウィンドウ ÷ RTT が上限です。']);
  NW.addLearnIntro({ 'test-perf': [{ h: '性能試験とは', fig: perfWhat, memo: 'test-perf:1', body: {
    need: 'カタログの性能値は最良の条件（大きいフレーム、機能を外した状態）の値で、実際の通信での性能は分かりません。',
    what: 'トラフィックジェネレータから試験対象を通してフレームを送り、送った数と届いた数を比べます。フレームサイズ・レート・時間を決めて、損失が出ない最大のレートを求めます。',
    result: '1518 バイトでは 100% 流れても、64 バイトでは 58% が失われる、のように、条件ごとの性能が分かります。',
    check: 'ジェネレータの結果で、フレームサイズごとの Tx / Rx のフレーム数と損失率を見ます。',
  } }] });
  append('test-perf', '測定系', [{ fig: measSys, memo: 'test-perf:2', body: {
    need: '試験の結果が要件を下回っても、試験対象ではなく測定系（ジェネレータ・途中のスイッチ・ケーブル）の上限のことがあります。',
    what: '試験の前に、ジェネレータのポートを直結して全フレームサイズで測り、測定系だけで 100% 流れることを確かめます。途中に機器を置く場合は、その機器の速度も確かめます。',
    result: '途中に 1G のスイッチがあると、結果が 1 Gbps で頭打ちになり、10G の FW1 の性能を測れません。',
    check: '直結での測定結果を試験記録に残し、試験の構成図に各区間の速度を書きます。',
  } }]);
  after('test-perf', 'フレームサイズ', { h: 'スループットの探し方', fig: binSearch, memo: 'test-perf:3', body: {
    need: '損失が出ない最大のレートを 1% ずつ上げて探すと、1 回 60 秒の測定を何十回も繰り返すことになります。',
    what: 'RFC 2544 のスループットは、決めたレートで一定時間送り、損失があればレートを下げ、なければ上げる二分探索で求めます。',
    result: '100% → 50% → 75% → 62.5% → 68.75% → 65.6% と 6 回で、損失なしの最大 65.6% に絞れます。',
    check: 'ジェネレータの試行ごとのレートと損失、最後の「損失なしの最大」の値を見ます。',
  } });
  append('test-perf', 'フレームサイズ', [{ fig: ppsFig, memo: 'test-perf:4', body: {
    need: '同じ 1 Gbps でも、小さいフレームでは機器が処理しなければならないフレームの数が大きく増えます。',
    what: '各フレームにはプリアンブルとフレーム間ギャップの 20 バイトが付きます。1 秒あたりの最大フレーム数は 10^9 ÷ ((フレーム長 + 20) × 8) です。',
    result: '64 バイトは 1,488,095 pps で、1518 バイトの 81,274 pps の 18 倍です。小さいフレームで処理の上限に達する機器が多いので、全サイズで測ります。',
    check: 'ジェネレータのフレームサイズごとの結果と、試験中の機器の CPU（<code>show processes cpu</code>）を見ます。',
  } }]);
  append('test-perf', 'TCP と遅延', [{ fig: tcpWin, memo: 'test-perf:5', body: {
    need: '遠い拠点との間で「回線が遅い」と言われても、回線の帯域ではなく TCP のウィンドウと遅延で決まっていることがあります。',
    what: 'TCP は ACK を待たずにウィンドウの分まで送れます。ウィンドウを使い切ると、ACK が返る RTT の間は送れません。そのため 1 本の TCP の上限は ウィンドウ ÷ RTT です。',
    result: 'ウィンドウ 64 KB・RTT 10 ms なら約 52 Mbps が上限です。1 Gbps を使い切るには 1.25 MB 以上のウィンドウが要ります。',
    check: 'iperf3 の結果の Bitrate と、<code>-w</code>（ウィンドウ）・<code>-P</code>（並列数）を変えたときの違い、ping の RTT を見ます。',
  } }]);
  after('test-perf', 'スループットの探し方', { h: '使用例: FW のスループット試験', fig: usePerf, memo: 'test-perf:6', body: {
    need: '新しい FW1 が「1518 バイトで 1 Gbps、損失なし」の要件を満たすかを試験します。',
    what: 'TG の port1 → FW1 の inside → outside → port2 で、7 つのフレームサイズを 60 秒ずつ、二分探索で測ります。FW1 の ACL・NAT・ログは本番と同じにし、事前に TG の直結で測定系を確かめます。',
    result: '1518 バイトは 100% で合格です。64 バイトは 42% で、小さいパケットの多い通信では FW1 の処理数が上限になると分かります。',
    check: 'ジェネレータのサイズごとの結果と、試験中の FW1 の CPU・セッション数を記録します。',
  } });

  // ================================================================ test-ha
  const coreTopo = (y, o = {}) => {
    let s = dev(340, y + 46, 'router', 'WAN-R') + dev(200, y + 120, 'l3', 'CORE1', { sub: o.s1 || '' }) + dev(480, y + 120, 'l3', 'CORE2', { sub: o.s2 || '' }) + dev(340, y + 200, 'switch', 'ACC1');
    const w = (a, b, c, d, k) => wire(a, b, c, d, (o.w || {})[k] || { c: 'k' });
    return s + w(318, y + 58, 222, y + 106, 'u1') + w(362, y + 58, 458, y + 106, 'u2') + w(222, y + 140, 318, y + 186, 'd1') + w(458, y + 140, 362, y + 186, 'd2');
  };
  const haWhat = (() => {
    const P = panels(2, { dir: 'v', h: 260, heads: ['① 故障前: 通信は CORE1（HSRP Active）を通る', '② CORE1 の電源を切る: CORE2 が Active になり、通信が CORE2 を通る'], tones: ['k', 'b'] });
    let s = P.s;
    s += coreTopo(P.ys[0] + 10, { s1: 'Active', s2: 'Standby', w: { u1: { c: 'b', w: 3 }, d1: { c: 'b', w: 3 } } });
    s += coreTopo(P.ys[1] + 10, { s1: '電源断', s2: 'Active', w: { u1: { c: 'r', dash: true }, d1: { c: 'r', dash: true }, u2: { c: 'b', w: 3 }, d2: { c: 'b', w: 3 } } }) + ng(150, P.ys[1] + 124);
    s += t(528, P.ys[1] + 200, ['ジェネレータの損失', '31,200 フレーム ÷ 10,000 fps', '*= 停止 3.12 秒'], { size: 11.5, lh: 19 });
    return svg(720, P.ys[1] + P.h + 8, s, '実際に故障させて、切替と停止時間を測る');
  })();

  const modes = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 290, heads: ['① CORE1 の電源断: CORE2 が Hello を受けなくなる', '② CORE1 のアップリンクだけ断: HSRP の Hello は届くので、そのままでは切り替わらない', '③ ACC1 と CORE1 の間のケーブル断: ACC1 のリンクがダウンする'], tones: ['r', 'a', 'r'] });
    let s = P.s;
    s += coreTopo(P.ys[0] + 30, { s1: '電源断', w: { u1: { c: 'r', dash: true }, d1: { c: 'r', dash: true } } }) + ng(150, P.ys[0] + 154);
    s += coreTopo(P.ys[1] + 30, { w: { u1: { c: 'r', dash: true } } }) + ng(282, P.ys[1] + 104);
    s += coreTopo(P.ys[2] + 30, { w: { d1: { c: 'r', dash: true } } }) + ng(282, P.ys[2] + 188);
    s += t(526, P.ys[0] + 120, ['CORE2 は hold time（3 秒）の間', 'Hello を受けないと、', 'Active になる'], { size: 11.5, lh: 19 });
    s += t(526, P.ys[1] + 120, ['track でアップリンクを見て', 'priority を 110 → 90 に下げ、', 'CORE2（100）に Active を', '渡す設定が要る'], { size: 11.5, lh: 19, fill: C.amber });
    s += t(526, P.ys[2] + 120, ['ACC1 はリンクダウンを検知し、', 'すぐに CORE2 側を使う', '（数十 ms）'], { size: 11.5, lh: 19 });
    return svg(720, P.ys[2] + P.h + 8, s, '故障モードごとに、検知する仕組みが違う');
  })();

  const expBars = (() => {
    let s = '';
    const X = v => 165 + (Math.log10(v) + 2) * 128;
    s += wire(X(0.01), 250, X(100), 250, { c: 'k' });
    [[0.01, '10 ms'], [0.1, '100 ms'], [1, '1 秒'], [10, '10 秒'], [100, '100 秒']].forEach(([v, l]) => { s += wire(X(v), 246, X(v), 254, { c: 'k' }) + lbl(X(v), 270, l, { anchor: 'middle' }); });
    const rows = [['リンクダウン', 0.05, '約 50 ms', 'g'], ['BFD 50 ms × 3', 0.15, '150 ms', 'g'], ['HSRP hold 3 秒', 3, '3 秒', 'a'], ['HSRP 既定 hold 10 秒', 10, '10 秒', 'a'], ['OSPF 既定 Dead 40 秒', 40, '40 秒', 'r']];
    rows.forEach(([n, v, l, c], i) => { const y = 14 + i * 44; s += t(20, y + 20, n, { size: 11.5, bold: true }) + box(X(0.01), y + 4, X(v) - X(0.01), 24, null, { c }) + t(X(v) + 8, y + 21, l, { size: 11.5 }); });
    s += t(20, 296, '*期待値 = 検知の時間 + 経路の再計算・ARP の更新の時間。検知の仕組みで桁が変わる（横軸は対数）', { size: 11.5 });
    return svg(720, 310, s, '検知の仕組みごとの期待値');
  })();

  const measure = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 130, heads: ['① ping 1 秒間隔: 3 回失敗 → 停止は 2〜4 秒のどこか', '② ジェネレータ 10,000 fps: 損失 31,200 → 3.12 秒（0.1 ms 単位）'], tones: ['a', 'g'] });
    let s = P.s;
    const X = v => 60 + v * 100;
    P.ys.forEach((y, i) => {
      const yy = y + 76;
      s += box(X(1.4), yy - 24, X(4.52) - X(1.4), 20, null, { c: 'r' }) + t((X(1.4) + X(4.52)) / 2, yy - 10, '実際の停止 3.12 秒', { size: 11, anchor: 'middle', fill: C.red, halo: false });
      s += wire(X(0), yy, X(6), yy, { c: 'k' });
      for (let v = 0; v <= 6; v++) s += lbl(X(v), yy + 40, v + ' 秒', { anchor: 'middle' });
      if (!i) for (let v = 0; v <= 6; v++) { const lost = v >= 2 && v <= 4; s += `<circle cx="${X(v)}" cy="${yy + 14}" r="6" fill="${lost ? C.red : C.green}"/>`; }
      else for (let v = 0; v <= 6; v += 0.05) { const lost = v > 1.4 && v < 4.52; s += `<line x1="${X(v)}" y1="${yy + 6}" x2="${X(v)}" y2="${yy + 22}" stroke="${lost ? C.red : C.green}" stroke-width="1.6"/>`; }
    });
    return svg(720, P.ys[1] + P.h + 8, s, '停止時間の測り方と精度');
  })();

  const failback = (() => {
    let s = '';
    const X = v => 60 + v * 2.4;
    s += wire(X(0), 120, X(260), 120, { c: 'k' });
    for (let v = 0; v <= 240; v += 60) s += wire(X(v), 116, X(v), 124, { c: 'k' }) + lbl(X(v), 140, v + ' 秒', { anchor: 'middle' });
    s += t(20, 24, 'CORE1', { size: 12, bold: true }) + bar(X(0), 30, X(180) - X(0), 26, [[1, 'k', '電源投入・起動']]) + bar(X(180), 30, X(240) - X(180), 26, [[1, 'a', 'preempt delay 60 秒']]) + box(X(240), 30, X(260) - X(240), 26, 'Active', { c: 'b', size: 11, bold: true });
    s += t(20, 84, 'CORE2', { size: 12, bold: true }) + bar(X(0), 90, X(240) - X(0), 26, [[1, 'b', 'Active のまま通信を処理']]) + box(X(240), 90, X(260) - X(240), 26, 'Stby', { c: 'k', size: 11 });
    s += t(20, 176, ['起動直後の CORE1 は、OSPF のネイバーや経路がまだ整っていない。すぐに Active を取り返すと、', '!その間の通信が失われる（preempt に delay を付けない場合）', '*delay 60 秒の後に Active が戻ると、戻るときの停止は 0.05 秒（試験で実測した値）'], { size: 12, lh: 21 });
    return svg(720, 240, s, '切り戻り: 故障した機器が戻るときの動き');
  })();

  const useHa = (() => {
    let s = '';
    s += term(20, 10, 680, ['#CORE1(config-if)# standby 10 ip 10.1.10.1', '#CORE1(config-if)# standby 10 timers 1 3', '#CORE1(config-if)# standby 10 priority 110', '#CORE1(config-if)# standby 10 preempt delay minimum 60'], { size: 11 });
    let y = 10 + termH(4) + 10;
    s += t(20, y + 14, '故障前', { size: 12, bold: true }) + t(370, y + 14, 'CORE1 の電源断の後', { size: 12, bold: true });
    s += term(20, y + 22, 330, ['#CORE2# show standby brief', 'Interface Grp Pri P State', 'Vl10       10 100 P Standby'], { size: 10.5 }) + term(370, y + 22, 330, ['#CORE2# show standby brief', 'Interface Grp Pri P State', '!Vl10       10 100 P Active'], { size: 10.5 });
    y += 22 + termH(3) + 12;
    s += table(20, y, [180, 150, 150, 200], [['試験', '期待値', '実測', '判定（要件 5 秒以内）'], ['CORE1 の電源断', '約 3 秒', '3.12 秒', '合格'], ['CORE1 の電源投入', '0 秒に近い', '0.05 秒', '合格']], { size: 11.5, rh: 26 });
    return svg(720, y + 3 * 26 + 8, s, 'コアスイッチの切替試験（HSRP hello 1 秒・hold 3 秒）');
  })();

  lead('test-ha', '冗長切替試験は、冗長構成の機器・回線を実際に故障させ、通信が期待どおりに切り替わるか、停止時間が要件内か、復旧時に元に戻るか（切り戻り）を確かめる試験です。', [
    '電源断・アップリンク断・ケーブル断では、検知する仕組みが違います。故障モードごとに試験します。', '期待する停止時間をタイマから計算し、実測と比べます。', '1 秒間隔の ping では 1 秒未満の要件を判定できません。ジェネレータの損失数から求めます。', '故障した機器が戻るとき（切り戻り）も試験します。']);
  NW.addLearnIntro({ 'test-ha': [{ h: '冗長切替試験とは', fig: haWhat, memo: 'test-ha:1', body: {
    need: '冗長構成を作っても、設定の誤り（preempt なし、track の誤り）で切り替わらないことが、本番の故障で初めて分かることがあります。',
    what: '通信を流しながら、機器の電源断やケーブルの抜去で実際に故障させ、通信がもう一方を通るか、止まった時間がどれだけかを測ります。',
    result: 'CORE1 の電源断で CORE2 が Active になり、停止 3.12 秒で要件（5 秒以内）を満たすと確かめられます。',
    check: '故障の前後の <code>show standby brief</code>、ジェネレータの損失フレーム数を見ます。',
  } }] });
  append('test-ha', '故障モードと期待値', [{ fig: modes, memo: 'test-ha:2', body: {
    need: '電源断だけを試験すると、アップリンクだけが切れたときに切り替わらない設定の誤りを見落とします。',
    what: '機器・IF・回線のどこが・どのように故障するかを洗い出し、それぞれをどの仕組み（Hello の途絶、リンクダウン、track）が検知するかを書きます。',
    result: 'アップリンクだけの断では HSRP の Hello が届き続けるので、track で priority を下げる設定がないと通信が止まったままになると分かります。',
    check: '故障モードごとに、切替後の <code>show standby brief</code> と <code>show track</code> を見ます。',
  } }]);
  after('test-ha', '故障モードと期待値', { h: '期待値の計算', fig: expBars, memo: 'test-ha:3', body: {
    need: '期待値を計算せずに試験すると、合格しても想定と違う仕組みで切り替わっていることに気付きません。',
    what: '検知の時間（リンクダウンは数十 ms、BFD は間隔 × 回数、HSRP は hold、OSPF は Dead）に、経路の再計算や ARP の更新の時間を足して期待値にします。',
    result: 'HSRP hold 3 秒の構成なら期待値は約 3 秒です。実測が 40 秒なら、HSRP ではなく OSPF の Dead で切り替わっているなど、想定と違う動きを疑います。',
    check: '各機器のタイマ（<code>show standby</code> の Hello time / Hold time、<code>show ip ospf interface</code> の Dead、<code>show bfd neighbors</code>）を見ます。',
  } });
  after('test-ha', '期待値の計算', { h: '停止時間の測り方', fig: measure, memo: 'test-ha:4', body: {
    need: '停止時間の要件が数秒以下だと、測り方の精度が足りずに合否を判定できないことがあります。',
    what: 'ping は間隔ごとにしか結果が出ないので、精度は ±1 間隔です。ジェネレータは一定レートで送り続け、損失フレーム数 ÷ レートで停止時間を求めます。',
    result: '1 秒間隔の ping で 3 回失敗なら停止は 2〜4 秒のどこかです。10,000 fps のジェネレータなら 31,200 フレームの損失から 3.12 秒と分かります。',
    check: 'ジェネレータの損失フレーム数と送信レート、ping なら間隔と連続した失敗の数を記録します。',
  } });
  after('test-ha', '停止時間の測り方', { h: '切り戻り', fig: failback, memo: 'test-ha:5', body: {
    need: '故障した機器が復旧したとき、Active を取り返す瞬間に再び通信が止まることがあります。',
    what: 'preempt を設定すると、priority の高い機器は復旧後に Active を取り返します。delay を付けると、起動後に経路が整うまで待ってから取り返します。',
    result: 'delay 60 秒の後に CORE1 が Active に戻り、戻るときの停止は 0.05 秒でした。delay がないと、経路が整う前に Active になり、その間の通信が失われます。',
    check: '電源投入から Active に戻るまでの <code>%HSRP-5-STATECHANGE</code> のログの時刻と、ジェネレータの損失を見ます。',
  } });
  after('test-ha', '切り戻り', { h: '使用例: コアスイッチの切替試験', fig: useHa, memo: 'test-ha:6', body: {
    need: 'コアスイッチ CORE1 / CORE2 の構成が「単一の機器故障で切替 5 秒以内」を満たすかを試験します。',
    what: 'HSRP を hello 1 秒・hold 3 秒、CORE1 を priority 110・preempt delay 60 秒にし、10,000 fps の通信を流しながら CORE1 の電源を切り、戻します。',
    result: '電源断は 3.12 秒（期待値約 3 秒）、電源投入は 0.05 秒で、どちらも合格です。期待値と実測が近いので、想定どおり HSRP の hold で切り替わったと判断できます。',
    check: '<code>show standby brief</code> の State、ジェネレータの損失フレーム数、<code>%HSRP-5-STATECHANGE</code> の時刻を記録します。',
  } });

  // ================================================================ test-opsec
  const opsecWhat = (() => {
    let s = '';
    s += dev(360, 130, 'router', 'R1') + dev(620, 70, 'server', 'NMS') + dev(620, 190, 'server', 'LOG1') + dev(90, 70, 'pc', '管理 PC', { sub: '10.9.0.5' }) + dev(90, 190, 'pc', '業務 PC', { sub: '10.1.10.21' });
    s += wire(384, 124, 596, 76) + wire(384, 136, 596, 184) + wire(114, 76, 336, 124) + wire(114, 184, 336, 136);
    s += t(450, 82, 'Trap が届く', { size: 11.5, fill: C.green }) + t(450, 190, 'syslog が届く', { size: 11.5, fill: C.green });
    s += t(160, 82, 'SSH: ログインできる', { size: 11.5, fill: C.green }) + t(160, 190, '!SSH: 拒否される', { size: 11.5 });
    s += t(470, 30, '運用の試験: 出来事を起こして、知らせが届くか', { size: 12, bold: true, anchor: 'middle' }) + t(200, 30, 'セキュリティの試験: 拒否されるか', { size: 12, bold: true, anchor: 'middle' });
    s += t(20, 264, '*設定を見るだけでなく、実際に出来事を起こして届くか、許可しない操作を実際に行って拒否されるかを確かめる', { size: 12 });
    return svg(720, 280, s, '運用の仕組みとセキュリティの制限を、実際に動かして確かめる');
  })();

  const opTest = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 180, heads: ['① 初回: R1 の Gi0/2 を shutdown → Trap は届き、syslog は届かない（NG）', '② 是正（logging source-interface Loopback0）後の再試験: 両方届く（OK）'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(120, y + 96, 'router', 'R1') + dev(560, y + 64, 'server', 'NMS') + dev(560, y + 136, 'server', 'LOG1');
      s += wire(144, y + 90, 536, y + 64) + wire(144, y + 102, 536, y + 136, i ? {} : { c: 'r', dash: true });
      s += t(340, y + 66, 'Trap linkDown', { size: 11.5, anchor: 'middle', fill: C.green }) + (i ? t(340, y + 142, '%LINK-5-CHANGED', { size: 11.5, anchor: 'middle', fill: C.green }) : t(300, y + 146, '!%LINK-5-CHANGED（送信元が許可リストにない）', { size: 11.5, anchor: 'middle' }) + ng(500, y + 132));
    });
    return svg(720, P.ys[1] + P.h + 8, s, '運用の試験: 障害を起こして通知とログが届くか');
  })();

  const mgmt = (() => {
    let s = '';
    s += dev(400, 110, 'router', 'R1') + t(420, 62, 'vty: access-class MGMT / SSH のみ', { size: 11, anchor: 'middle', fill: C.sub });
    const r = [[40, '管理 PC 10.9.0.5 → SSH', 'g', 'ログインできる'], [110, '業務 PC 10.1.10.21 → SSH', 'r', '拒否（MGMT の deny）'], [180, '管理 PC 10.9.0.5 → Telnet', 'r', '拒否（transport input ssh）']];
    r.forEach(([y, a, c, res]) => { s += box(20, y - 18, 220, 36, a, { c: 'w', size: 11.5 }) + (c === 'g' ? arrow(240, y, 372, 106, { c: 'g' }) : side(240, y, y < 150 ? 376 : 392, y < 150 ? 110 : 136, { off: 0, c: 'r', trim: [2, 30], ng: true })) + t(470, y + 4, res, { size: 11.5, fill: c === 'g' ? C.green : C.red }); });
    s += t(20, 236, '*許可する送信元・方式で成功し、許可しない送信元・方式で失敗することの両方を確かめる', { size: 12 });
    return svg(720, 252, s, '管理アクセスの試験');
  })();

  const denyReason = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 拒否の理由が ACL: deny の行の matches が試験の前後で増えている', '② 別の理由で失敗: matches が増えていない（届いていない）'], tones: ['g', 'r'] });
    let s = P.s;
    s += term(36, P.ys[0] + 40, 648, ['#R1# show access-lists MGMT', 'Standard IP access list MGMT', '    10 permit 10.9.0.0, wildcard bits 0.0.0.255 (14 matches)', '!    20 deny   any log (3 matches)   ← 試験前は 0', '%SEC-6-IPACCESSLOGNP: list MGMT denied 0 10.1.10.21 -> 0.0.0.0, 1 packet'], { size: 10.5 });
    s += term(36, P.ys[1] + 40, 648, ['#R1# show access-lists MGMT', 'Standard IP access list MGMT', '    10 permit 10.9.0.0, wildcard bits 0.0.0.255 (14 matches)', '!    20 deny   any log (0 matches)'], { size: 10.5 });
    s += t(36, P.ys[1] + 150, '業務 PC から R1 への経路がなく、SSH が R1 に届いていない。拒否の試験としては合格にできない', { size: 11.5, fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, '拒否された理由をカウンタとログで確かめる');
  })();

  const useOpsec = (() => {
    let s = '';
    s += table(20, 10, [60, 290, 60, 270], [['ID', '試験', '結果', '是正と再試験'], ['OP-01', 'Gi0/2 を shutdown → Trap と syslog が届く', 'NG', 'source-interface を設定、12/18 再試験 OK'], ['OP-02', 'show clock detail が Time source is NTP', 'OK', ''], ['SC-01', '管理 PC から SSH でログイン', 'OK', ''], ['SC-02', '業務 PC から SSH → 拒否、matches 増加', 'OK', ''], ['SC-03', '管理 PC から Telnet → 拒否', 'OK', '']], { size: 11.5, rh: 28, hl: (r, c) => (r === 1 && c === 2 ? 'r' : null) });
    s += t(20, 196, ['*NG の記録は消さずに残し、原因・是正・再試験の日付と結果を追記する', '何を直したかが記録に残ることで、試験の結果が信頼できる'], { size: 12, lh: 21 });
    return svg(720, 240, s, 'R1 の運用保守・セキュリティ試験の記録');
  })();

  lead('test-opsec', '運用保守試験は、監視・ログ・時刻同期・バックアップが実際の出来事で動く（通知が届く・記録が残る）かを確かめる試験です。セキュリティ試験は、許可されていない場所・方法からの操作が拒否されることを確かめる試験です。', [
    '設定を見るだけでなく、障害を起こして通知とログが届くかを確かめます。', '許可される操作と、拒否される操作の両方を試験します。', '拒否された理由を、ACL の matches とログで確かめます。', 'NG の記録は消さずに、是正と再試験の結果を追記します。']);
  NW.addLearnIntro({ 'test-opsec': [{ h: '運用保守・セキュリティ試験とは', fig: opsecWhat, memo: 'test-opsec:1', body: {
    need: '監視やログを設定しただけでは、本番の障害で通知が届くかは分かりません。管理アクセスの制限の漏れも、設定を見ただけでは見落とします。',
    what: '運用の試験では出来事（IF の shutdown など）を起こして、監視サーバと syslog サーバに届くかを確かめます。セキュリティの試験では、許可しない送信元・方式で実際に接続して、拒否されるかを確かめます。',
    result: '本番前に、通知が届かない・制限が効いていない、という問題を見つけて直せます。',
    check: '監視サーバと syslog サーバの受信の記録、機器の <code>show access-lists</code> の matches、ログインのログを見ます。',
  } }] });
  append('test-opsec', '運用の仕組みの試験', [{ fig: opTest, memo: 'test-opsec:2', body: {
    need: 'syslog を設定しても、送信元のアドレスが syslog サーバの許可リストと違うと、ログは届きません。',
    what: 'R1 の IF を shutdown して、NMS に Trap、LOG1 に syslog が届くかを、それぞれのサーバで確かめます。',
    result: 'Trap は届き、syslog は届かない（NG）と分かりました。送信元を Loopback0 に固定して再試験し、両方届くことを確かめます。',
    check: 'NMS の Trap の受信履歴、LOG1 の送信元ごとの受信、R1 の <code>show logging</code> の Logging to の行を見ます。',
  } }]);
  append('test-opsec', 'セキュリティの試験', [{ fig: mgmt, memo: 'test-opsec:3', body: {
    need: '管理 PC から SSH でログインできることだけを確かめると、業務 PC からもログインできる、Telnet が有効、という漏れに気付きません。',
    what: '許可する送信元（管理セグメント）・方式（SSH）で成功すること、許可しない送信元・方式（業務 PC、Telnet）で失敗することを、それぞれ実際に接続して確かめます。',
    result: '業務 PC からの SSH は vty の ACL で、管理 PC からの Telnet は transport input ssh で拒否されることを確かめられます。',
    check: '<code>show line vty 0 4</code> の Allowed input transports、<code>show access-lists MGMT</code> の matches を見ます。',
  } }, { fig: denyReason, memo: 'test-opsec:4', body: {
    need: '接続できなかった結果だけでは、ACL で拒否されたのか、経路がなくて届いていないのかを区別できません。',
    what: '試験の前後で <code>show access-lists</code> の deny の行の matches を比べ、増えていれば ACL で拒否されています。deny の行に log を付けると、拒否した送信元がログに出ます。',
    result: 'matches が増えていない場合は、パケットが R1 に届いていないので、拒否の試験としては合格にできません。',
    check: '<code>show access-lists MGMT</code> の各行の matches、<code>%SEC-6-IPACCESSLOG</code> で始まるログを見ます。',
  } }]);
  tag('test-opsec', '是正と再試験', 'test-opsec:5');
  after('test-opsec', '是正と再試験', { h: '使用例: R1 の試験の記録', fig: useOpsec, memo: 'test-opsec:6', body: {
    need: 'ルータ R1 の監視・ログ・時刻・管理アクセスを、運用開始の前に試験します。',
    what: '運用の試験（OP）とセキュリティの試験（SC）を項目に分け、結果を記録します。NG は原因を調べて是正し、再試験の日付と結果を追記します。',
    result: 'OP-01 は syslog の送信元の設定漏れで NG でしたが、是正後の再試験で OK になりました。記録から、何を直したかが分かります。',
    check: '試験記録で、NG の項目に原因・是正・再試験の結果が書かれているかを見ます。',
  } });

  // ================================================================ mig-design
  const migWhat = (() => {
    let s = '';
    s += dev(150, 120, 'fw', 'FW-OLD', { sub: '旧' }) + dev(570, 120, 'fw', 'FW-NEW', { sub: '新' });
    s += arrow(190, 110, 530, 110, { c: 'b', w: 2.4 }) + t(360, 100, '切替（当日の作業枠）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += arrow(530, 136, 190, 136, { c: 'a', dash: true }) + t(360, 156, '切り戻し（判定が NG のとき）', { size: 11.5, anchor: 'middle', fill: C.amber });
    const k = [['方式', '一斉か段階か'], ['段取り', 'TTL 短縮・リハーサル'], ['判定', '時刻・基準・判定者'], ['切り戻し', '旧を残す・手順']];
    k.forEach(([h, d], i) => { s += box(20 + i * 172, 210, 160, 50, [h, d], { c: 'w', size: 11.5 }); });
    s += t(20, 290, '*移行は当日の作業より、方式・段取り・判定・切り戻しを先に決めることが中心になる', { size: 12 });
    return svg(720, 306, s, '旧から新へ、決めた手順で切り替える');
  })();

  const bigPhase = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 一斉移行: 1 晩で 4 拠点すべてを新 WAN に切り替える', '② 段階移行: 1 週目は BR1・BR2 だけ。新旧が混在する期間がある'], tones: ['k', 'k'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      ['BR1', 'BR2', 'BR3', 'BR4'].forEach((n, k) => { const nw = !i || k < 2; s += box(40 + k * 120, y + 50, 100, 36, n + (nw ? '（新）' : '（旧）'), { c: nw ? 'b' : 'w', size: 12, bold: true }); });
      s += t(540, y + 64, i ? ['新旧の間の経路が要る', '（本社で両方の WAN を', 'つなぐ）'] : ['問題が出ると全拠点に', '影響し、切り戻しも', '全拠点'], { size: 11.5, lh: 18, fill: i ? C.blue : C.amber });
      s += t(40, y + 128, i ? '1 回の影響は 2 拠点。混在の期間の経路を設計し、試験する必要がある' : '作業は 1 回で済むが、影響の範囲が最も大きい', { size: 11.5 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '一斉移行と段階移行');
  })();

  const ttlTl = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 当日に TTL を 300 にし、すぐに A レコードを変える', '② 7 日前に TTL を 300 にしておき、当日 A レコードを変える'], tones: ['r', 'g'] });
    let s = P.s;
    const X = h => 60 + h * 22;
    P.ys.forEach((y, i) => {
      const yy = y + 90;
      s += wire(X(0), yy, X(26), yy, { c: 'k' });
      [0, 6, 12, 18, 24].forEach(h => { s += wire(X(h), yy - 4, X(h), yy + 4, { c: 'k' }) + lbl(X(h), yy + 20, h === 0 ? '22:00 変更' : '+' + h + ' 時間', { anchor: 'middle' }); });
      if (!i) s += bar(X(0), yy - 34, X(24) - X(0), 24, [[1, 'r', 'TTL 86400 でキャッシュした利用者は最大 24 時間 旧アドレスへ']]);
      else s += bar(X(0), yy - 34, X(5 / 60) - X(0) + 4, 24, [[1, 'g', '']]) + t(X(0) + 12, yy - 16, '5 分以内に全員が新アドレスへ（TTL 300 のキャッシュ）', { size: 11.5, fill: C.green });
      s += t(40, y + 138, i ? '元の TTL（1 日）より前に短くしておくと、当日のキャッシュはすべて TTL 300 になっている' : 'TTL を短くした応答がキャッシュに入るのは、古い TTL が切れた後', { size: 11.5, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'DNS の TTL の短縮は、元の TTL より前に入れる');
  })();

  const dayTl = (() => {
    let s = '';
    const X = m => 60 + m * 5;
    s += wire(X(0), 110, X(120), 110, { c: 'k' });
    for (let m = 0; m <= 120; m += 30) s += wire(X(m), 106, X(m), 114, { c: 'k' }) + lbl(X(m), 130, ['22:00', '22:30', '23:00', '23:30', '24:00'][m / 30], { anchor: 'middle' });
    s += bar(X(0), 70, X(30) - X(0), 30, [[1, 'b', '切替']]) + bar(X(30), 70, X(60) - X(30), 30, [[1, 'g', '事後確認']]) + box(X(60), 70, X(120) - X(60), 30, '切り戻しの時間（リハーサルで 45 分）', { c: 'a', dash: true, size: 11.5 });
    s += wire(X(60), 40, X(60), 110, { c: 'r', w: 2 }) + t(X(60), 32, '23:00 判定', { size: 12, anchor: 'middle', bold: true, fill: C.red });
    s += t(20, 168, ['判定の時刻 = 作業枠の終わり − 切り戻しの所要時間（リハーサルで測った値）', '*判定の時刻・基準（事後確認がすべて OK）・判定者は、当日ではなく計画の段階で決める', '基準を満たさなければ、原因が分からなくても判定の時刻に切り戻す'], { size: 12, lh: 22 });
    return svg(720, 238, s, '当日の時間軸と判定の時刻');
  })();

  const useMig = (() => {
    let s = '';
    s += dev(80, 80, 'cloud', 'インターネット') + dev(330, 40, 'fw', 'FW-OLD', { sub: '203.0.113.10' }) + dev(330, 140, 'fw', 'FW-NEW', { sub: '203.0.113.20' }) + dev(600, 90, 'server', 'Web');
    s += wire(120, 76, 302, 44, { c: 'k', dash: true }) + wire(120, 86, 302, 136, { c: 'b', w: 2.4 }) + wire(358, 44, 576, 84, { c: 'k', dash: true }) + wire(358, 136, 576, 96, { c: 'b', w: 2.4 });
    s += term(20, 210, 680, ['#$ dig www.example.jp', ';; ANSWER SECTION:', '!www.example.jp.        300     IN      A       203.0.113.20'], { size: 11 });
    s += t(20, 210 + termH(3) + 22, ['7 日前に TTL を 86400 → 300 に短縮。当日 22:00 に経路を FW-NEW へ寄せ、A レコードを 203.0.113.20 に変更', '切り戻し: 経路と A レコードを戻す（TTL 300 なので 5 分で反映）。FW-OLD は判定が終わるまで残す'], { size: 11.5, lh: 20 });
    return svg(720, 210 + termH(3) + 56, s, '本社の FW を入れ替え、公開 Web のアドレスを変える');
  })();

  lead('mig-design', '移行設計は、今の NW から新しい NW へ、業務への影響を要件内に抑えて切り替えるための方式・段取り・判定基準・切り戻しを決めることです。', [
    '一斉移行は作業が 1 回で済み、段階移行は影響が小さい代わりに新旧の混在の期間を設計します。', 'DNS の TTL は、元の TTL より前に短くしておきます。', 'IP を変えずに機器を入れ替えると、周りの ARP テーブルに旧 MAC が残ります（Gratuitous ARP で更新）。', '判定の時刻 = 作業枠の終わり − 切り戻しの所要時間。基準と判定者は計画の段階で決めます。']);
  NW.addLearnIntro({ 'mig-design': [{ h: '移行設計とは', fig: migWhat, memo: 'mig-design:1', body: {
    need: '当日に手順の誤りや所要時間の超過が分かり、作業枠内に切替も切り戻しもできない、という事態になります。',
    what: '移行の方式（一斉か段階か）、段取り（TTL の短縮、リハーサル）、判定（時刻・基準・判定者）、切り戻し（旧を残す、手順）を、当日より前に決めます。',
    result: '当日は決めた手順と判定に沿って進めるだけになり、問題が出ても作業枠内に切り戻せます。',
    check: '移行計画書に 4 つの項目が書かれているか、リハーサルの所要時間が作業枠に収まるかを見ます。',
  } }] });
  append('mig-design', '移行の方式', [{ fig: bigPhase, memo: 'mig-design:2', body: {
    need: '移行の方式を決めずに進めると、影響の範囲と、途中の状態で必要な設計が決まりません。',
    what: '一斉移行は全体を 1 回の作業枠で切り替えます。段階移行は拠点やセグメントごとに順に切り替え、途中は新旧が混在します。',
    result: '一斉は作業回数が少ない代わりに影響が全体に及びます。段階は 1 回の影響が小さい代わりに、混在の期間の経路を設計し、試験する必要があります。',
    check: '段階移行では、混在の期間に新旧の拠点の間で通信できるか（経路表と疎通）を、各段階の事後確認に入れます。',
  } }]);
  after('mig-design', '段取り', { h: 'DNS の TTL を先に短くする', fig: ttlTl, memo: 'mig-design:3', body: {
    need: 'TTL 86400 のまま名前の向き先を変えると、利用者の DNS キャッシュに古いアドレスが最大 1 日残ります。',
    what: 'リゾルバは応答を TTL の秒数だけキャッシュします。TTL を短くした応答がキャッシュに入るのは、古い TTL が切れた後なので、元の TTL より前に短縮しておきます。',
    result: '7 日前に TTL を 300 にしておけば、当日 A レコードを変えてから 5 分以内に全員が新しいアドレスに接続します。切り戻しも 5 分で反映します。',
    check: '<code>dig www.example.jp</code> の ANSWER SECTION の TTL の値（300 か）と、返ってくるアドレスを見ます。',
  } });
  tag('mig-design', 'キャッシュに残る古い情報', 'mig-design:4');
  after('mig-design', 'DNS の TTL を先に短くする', { h: '当日の時間軸と判定', fig: dayTl, memo: 'mig-design:5', body: {
    need: '判定の時刻を決めずに作業すると、問題の調査を続けているうちに切り戻す時間がなくなります。',
    what: '作業枠の終わりから、リハーサルで測った切り戻しの所要時間を引いた時刻を判定の時刻にします。判定の基準と判定者も計画の段階で決めます。',
    result: '23:00 の判定で基準を満たさなければ、原因が分からなくても切り戻し、24:00 までに元の状態に戻せます。',
    check: '移行計画書の判定の時刻・基準・判定者、リハーサルの記録の切り戻しの所要時間を見ます。',
  } });
  after('mig-design', '当日の時間軸と判定', { h: '使用例: FW の入れ替えと公開 Web のアドレス変更', fig: useMig, memo: 'mig-design:6', body: {
    need: '本社の FW を FW-OLD から FW-NEW に入れ替え、公開 Web の www.example.jp のアドレスを 203.0.113.10 から 203.0.113.20 に変えます。',
    what: '7 日前に TTL を 86400 から 300 に短縮し、前日にリハーサルの結果で手順と時間を確定します。当日 22:00 に経路を FW-NEW に寄せて A レコードを変え、23:00 に判定します。',
    result: '外部の利用者のキャッシュは 5 分以内に新しいアドレスに替わります。問題があれば経路と A レコードを戻し、5 分で元に戻せます。',
    check: '<code>dig</code> の TTL とアドレス、外部からの Web の接続、FW-NEW のセッション数を見ます。',
  } });

  // ================================================================ dc-cloud
  const dcWhat = (() => {
    let s = '';
    s += zone(20, 20, 300, 290, 'データセンタ（リーフ・スパイン）');
    s += dev(120, 100, 'l3', '') + dev(220, 100, 'l3', '') + t(120, 74, 'Spine1', { size: 12, anchor: 'middle', bold: true }) + t(220, 74, 'Spine2', { size: 12, anchor: 'middle', bold: true });
    [70, 170, 270].forEach((x, i) => { s += dev(x, 200, 'switch', 'Leaf' + (i + 1)); [120, 220].forEach(sx => { s += wire(x + (sx > x ? 10 : sx < x ? -10 : 0), 186, sx, 116, { c: 'k' }); }); s += dev(x, 266, 'server', ''); });
    s += dev(420, 150, 'router', 'HQ-R1', { sub: 'AS 65001' }) + wire(244, 104, 396, 144, { c: 'k' });
    s += dev(630, 240, 'cloud', 'VPC 10.100.0.0/16') + dev(630, 60, 'cloud', 'SaaS');
    s += wire(444, 158, 588, 232, { c: 'b', w: 2.6 }) + wire(440, 168, 594, 252, { c: 'k', dash: true, via: [[480, 296]] });
    s += t(526, 182, '専用線（主）', { size: 11.5, fill: C.blue }) + t(450, 318, 'インターネット VPN（副）', { size: 11.5, fill: C.sub }) + wire(444, 142, 588, 68, { c: 'k' }) + t(512, 136, 'SaaS への出口', { size: 11.5, fill: C.sub });
    return svg(720, 334, s, 'DC の NW と、社内とクラウドの接続');
  })();

  const evpn2 = (() => {
    let s = seq([['VM1', 60], ['Leaf1', 200], ['Spine（RR）', 370], ['Leaf3', 520]], [
      ['VM1', 'Leaf1', 'フレーム（送信元 MAC aa:aa、IP 10.10.1.11）', 'b'],
      ['Leaf1', 'Leaf1', 'MAC を学習', 'k'],
      ['Leaf1', 'Spine（RR）', 'BGP Update Type 2', 'b', { bold: true }],
      ['Spine（RR）', 'Leaf3', '反射（MAC aa:aa、IP、VTEP 10.0.0.1、VNI 10010）', 'b'],
      ['Leaf3', 'Leaf3', 'aa:aa → 10.0.0.1 を登録', 'g'],
      ['Leaf3', 'Leaf1', 'VM3 → VM1 は VXLAN でユニキャスト（フラッディングしない）', 'g'],
    ], { gap: 34 });
    return svg(720, 250, s, 'EVPN の Type 2 で、相手の MAC と VTEP の対応を受け取る');
  })();

  const dxFail = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 平常: 行きも帰りも Direct Connect（主）を通る', '② Direct Connect の断: BGP ピアが落ち、両方向とも VPN（副）へ'], tones: ['k', 'b'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(110, y + 90, 'router', 'HQ-R1') + dev(600, y + 90, 'cloud', 'VPC');
      s += wire(134, y + 82, 560, y + 82, { c: i ? 'r' : 'b', w: i ? 1.8 : 3, dash: !!i, via: [[200, y + 56], [500, y + 56]] }) + wire(134, y + 98, 560, y + 98, { c: i ? 'b' : 'k', w: i ? 3 : 1.8, dash: !i, via: [[200, y + 124], [500, y + 124]] });
      s += lbl(350, y + 48, 'Direct Connect（local-preference 200）', { anchor: 'middle' }) + lbl(350, y + 142, 'サイト間 VPN（local-preference 100）', { anchor: 'middle' });
      if (i) s += ng(350, y + 62);
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'クラウドとの主副の切替');
  })();

  const useDc = (() => {
    let s = '';
    s += term(20, 10, 680, ['#HQ-R1(config)# router bgp 65001', '#HQ-R1(config-router)#  neighbor 169.254.10.1 remote-as 64512', '#HQ-R1(config-router)#  neighbor 169.254.20.1 remote-as 64512', '#HQ-R1(config-router)#  address-family ipv4', '#HQ-R1(config-router-af)#   network 10.1.0.0 mask 255.255.0.0', '#HQ-R1(config-router-af)#   neighbor 169.254.10.1 route-map DX-IN in'], { size: 11 });
    const y = 10 + termH(6) + 10;
    s += term(20, y, 680, ['#HQ-R1# show ip bgp 10.100.0.0', 'BGP routing table entry for 10.100.0.0/16', 'Paths: (2 available, best #1)', '  64512', '!    169.254.10.1 from 169.254.10.1, localpref 200, valid, external, best', '  64512', '    169.254.20.1 from 169.254.20.1, localpref 100, valid, external'], { size: 11 });
    return svg(720, y + termH(7) + 8, s, '本社と VPC を Direct Connect（主）と VPN（副）でつなぐ');
  })();

  lead('dc-cloud', 'データセンタの NW は、サーバ間の通信を多数の経路で運ぶリーフ・スパインと、L3 の NW の上に L2 を延ばす VXLAN（RFC 7348）・EVPN（RFC 7432）で作るのが一般的です。クラウドとは専用線サービスやインターネット VPN でつなぎ、BGP で経路を交換します。', [
    'リーフ・スパインでは、どのサーバ間も 2 ホップで、ECMP ですべてのスパインを使います。', 'VXLAN は L2 のフレームに 50 バイトのヘッダを付けて UDP 4789 で運ぶので、アンダーレイの MTU を大きくします。', 'EVPN は BGP で MAC・IP と VTEP の対応を配り、フラッディングを減らします。', 'クラウドとの主副は、行きと帰りの両方の経路を決めます。']);
  NW.addLearnIntro({ 'dc-cloud': [{ h: 'DC・クラウド接続とは', fig: dcWhat, memo: 'dc-cloud:1', body: {
    need: 'サーバ間の通信が多い DC では、3 層構成の上位の機器がボトルネックになります。クラウドとの接続が 1 本だけだと、切れたときに業務が止まります。',
    what: 'DC はリーフ・スパインで横に広げ、L2 が要るところは VXLAN / EVPN で延ばします。社内とクラウドは専用線（主）と VPN（副）でつなぎ、BGP で経路を交換します。SaaS への通信は出口を決めます。',
    result: 'DC 内のどのサーバ間も同じホップ数で通信でき、クラウドとの接続は片方が切れても BGP で切り替わります。',
    check: 'DC では <code>show ip route</code> の ECMP の経路の数、クラウドとは <code>show ip bgp summary</code> のネイバーの状態を見ます。',
  } }] });
  tag('dc-cloud', 'リーフ・スパイン', 'dc-cloud:2');
  tabTag('dc-cloud', 'mech', 'VXLAN', 'dc-cloud:3');
  append('dc-cloud', 'VXLAN / EVPN', [{ fig: evpn2, memo: 'dc-cloud:4', body: {
    need: 'VXLAN だけでは、宛先の MAC がどの VTEP の後ろにあるかを、フラッディングで学習します。リーフの数が増えると BUM の通信が増えます。',
    what: 'EVPN では、リーフが学習した MAC・IP を BGP の Type 2 の経路にして、VTEP のアドレスと VNI を付けて送ります。スパインがルートリフレクタとして他のリーフに配ります。',
    result: 'Leaf3 は VM1 の MAC aa:aa が VTEP 10.0.0.1 の後ろにあることを、通信の前に知っています。VM3 から VM1 への通信は最初から VXLAN のユニキャストで送られます。',
    check: 'NX-OS では <code>show bgp l2vpn evpn</code> の Type 2 の経路、<code>show l2route evpn mac all</code> で MAC と VTEP の対応を見ます。',
  } }]);
  append('dc-cloud', 'クラウドとの接続', [{ fig: dxFail, memo: 'dc-cloud:5', body: {
    need: '主副の回線を用意しても、行きと帰りの経路の優先を決めないと、行きは専用線・帰りは VPN のように違う回線を通ります。',
    what: '社内からクラウドへの行きは、専用線から受けた経路の local-preference を高くして選ばせます。クラウドからの帰りは、AWS が同じ経路を専用線と VPN から受けた場合に専用線を優先します。',
    result: '平常は両方向とも専用線を通ります。専用線が切れると BGP ピアが落ち、両方向とも VPN の経路に切り替わります。',
    check: '<code>show ip bgp 10.100.0.0</code> の best の経路と localpref、クラウド側のルートテーブルの経路の出口を見ます。',
  } }]);
  tag('dc-cloud', 'SaaS への出口', 'dc-cloud:6');
  after('dc-cloud', 'SaaS への出口', { h: '使用例: 本社と VPC の接続', fig: useDc, memo: 'dc-cloud:7', body: {
    need: '本社ルータ HQ-R1（AS 65001）と AWS の VPC 10.100.0.0/16 を、Direct Connect（主）とサイト間 VPN（副）でつなぎます。',
    what: '両方の接続で AWS 側（AS 64512）と eBGP を張り、本社の 10.1.0.0/16 を広報します。Direct Connect から受けた経路には route-map で local-preference 200 を付けます。',
    result: '10.100.0.0/16 への経路は、localpref 200 の Direct Connect 側が best になります。Direct Connect が切れると VPN 側の経路が best になります。',
    check: '<code>show ip bgp 10.100.0.0</code> の Paths と best の行、<code>show ip bgp summary</code> の各ネイバーの State/PfxRcd を見ます。',
  } });
})();
