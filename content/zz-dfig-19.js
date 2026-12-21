// 解説の図: content/zz-debrief-19.js の課題（Lv4 リード）
(function () {
  const { t, C, box, arrow, wire, ng, table, term, termAt, termMark, steps } = NW.K, K = NW.K, { cmp, node, ln, fl, tag, mark } = NW.DF;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(m => { let [i, c0, c1, col] = m;
    if (typeof c0 === 'string') { const str = lines[i].replace(/^[#!]/, ''), w0 = c0; col = c1; let k = -1; for (let n = 0; n <= (m[3] || 0); n++) k = str.indexOf(w0, k + 1); c0 = k; c1 = k + w0.length; }
    return termMark(A, lines[i], i, c0, c1, null, { color: col }); }).join(''); };

  // DC のコアと DC-ACC-SW21。st = 'loop' | 'cut'
  const dc = (x, y, st) => { const c1 = node(x + 90, y + 40, 'l3', 'CORE-SW01'), c2 = node(x + 390, y + 40, 'l3', 'CORE-SW02'), a = node(x + 240, y + 170, 'switch', 'DC-ACC-SW21', { sub: st === 'loop' ? '!bpdufilter（上り 2 本）' : '切り離し中' });
    let s = c1.s + c2.s + a.s + ln(c1, c2, { label: 'Po1', w: 3, c: st === 'loop' ? 'r' : 'k', ly: st === 'loop' ? 18 : -8 });
    if (st === 'loop') s += ln(a, c1, { c: 'r', label: 'Gi1/0/21 FWD', along: true, off: 10 }) + ln(a, c2, { c: 'r', label: 'Gi1/0/21 FWD', along: true, off: 10 }) + fl(c1, c2, { c: 'r', off: -14 }) + fl(c2, a, { c: 'r', off: -14 }) + fl(a, c1, { c: 'r', off: -14 });
    else s += ln(a, c1, { c: 'r', dash: true, label: 'A さん: ケーブルを抜く', along: true, off: 10, at: 0.45 }) + ln(a, c2, { c: 'r', dash: true, label: 'B さん: shutdown', along: true, off: 10, at: 0.55 }) + mark(a, c1, 0.7) + mark(a, c2, 0.7);
    return s; };

  // 横棒。rows = [[名前, 値, 色, 右の文字]]
  const hbars = (x, y, rows, scale) => rows.map(([n, v, c, r], i) => { const yy = y + i * 34;
    return t(x, yy + 15, n, { size: 11, bold: true }) + box(x + 40, yy, Math.max(3, v * scale), 22, '', { c, r: 0 }) + t(x + 46 + Math.max(3, v * scale), yy + 15, r, { size: 11, fill: c === 'r' ? C.red : C.ink, bold: true }); }).join('');

  NW.setDebriefFigs({
    'ops-major-incident-command': [{ fig: cmp('指揮者は自分で原因を探さず、影響を早く止める・人を迷わせない・関係者を待たせないための判断をする', [
      { head: '09:08 最初の 5 分: 役割を決め、連絡の場を作り、次の連絡時刻を伝える', tone: 'k', h: 250, draw: (x, y) => { const c = [x + 240, y + 110];
          let s = box(c[0] - 80, c[1] - 22, 160, 44, ['指揮者（あなた）', '電話会議'], { c: 'b', size: 11, bold: true });
          [[x + 20, y + 14, ['A さん（DC 常駐）', '現地の確認・作業']], [x + 320, y + 14, ['B さん（本社）', 'リモートで機器を調査']], [x + 20, y + 176, ['C さん', 'サーバチームとの窓口']], [x + 320, y + 176, ['ヘルプデスク', '「次の連絡は 9:30」']]].forEach(([bx, by, l]) => {
            s += box(bx, by, 140, 44, l, { c: 'k', size: 11 }) + wire(bx + 70, by < c[1] ? by + 46 : by - 2, c[0] + (bx < c[0] ? -40 : 40), by < c[1] ? c[1] - 24 : c[1] + 24, { c: 'k' }); });
          return s; },
        note: ['指揮者が調査に入ると、現場からの報告を受けて判断する人がいなくなります。', 'コアの再起動は、原因が分からないまま全社を数分止め、原因が残っていれば同じ状態に戻ります。'] },
      { head: '09:14 MAC フラップ: DC-ACC-SW21 の bpdufilter でループ', tone: 'r', h: 330, draw: (x, y) => dc(x, y, 'loop') + cli(x + 20, y + 240, 440, ['%SW_MATM-4-MACFLAP_NOTIF: Host ... in vlan 10', '  is flapping between port Po1 and port Gi1/0/21'], [[1, 'Po1', C.red], [1, 'Gi1/0/21', C.red]]),
        note: ['bpdufilter のポートは BPDU を送りも受けもしないので、STP がループを見つけられず、両コアにつながった 2 本とも FWD になります。', 'ブロードキャストが回り続け、コアの CPU が上がって全社の通信が止まりました。'] },
      { head: 'ループを切る: 現地とリモートの両方から同時に手を打つ', tone: 'g', h: 250, draw: (x, y) => dc(x, y, 'cut'),
        note: ['CPU 99% の機器では、リモートの操作が効かないことがあります。片方が効かなくても止められるように両方から打ちます。', '止めた後の確認（CPU、MAC フラップのログ、業務システムへの疎通）を先に準備しておくと、回復をすぐ判断できます。'] },
      { head: '09:22 戻すか、残すか: 切り離したままにし、新会計システムは延期', tone: 'k', h: 180, draw: (x, y) => table(x + 20, y + 14, [150, 140, 150], [['選択肢', '業務への影響', 'リスク'], ['切り離したまま', ['新会計の開始が', '数時間〜1 日遅れる'], '小さい'], ['bpdufilter を消して', ['予定どおり 10:00', 'に開始'], ['他の問題は未確認', '全社の再停止']]], { rh: 44, size: 11, hl: (i, j) => i === 2 && j === 2 ? 'r' : null }),
        note: ['業務部門の要望には、影響とリスクを並べて説明し、合意を取ります。判断を保留するのは指揮者の役割を放棄することになります。'] },
      { head: '時刻ごとの判断', tone: 'k', h: 350, draw: (x, y) => steps([['09:05', '全社で業務システム・メールが不通', ''], ['09:08', '役割分担、電話会議', 'ヘルプデスクに「次の連絡 9:30」'], ['09:14', '原因: ループ（bpdufilter）', '現地とリモートの両方から切る'], ['09:22', 'CPU 30% 台に回復', '切り離したまま、新会計は延期'], ['09:30', '全社向け第 1 報', '起きたこと・今の状態・お願い・次の連絡時刻'], ['10:30', '収束', '記録の保存、報告書と振り返りの段取り']], { x: x + 20, w: 440, y: y + 6, gap: 54 }).replace(/font-size="16"/g, 'font-size="11"'),
        note: ['第 1 報に原因の技術的な説明は要りません。次の連絡時刻を書くことで問い合わせが減ります。', 'DC-ACC-SW21 の再接続は、収束後に通常の変更として計画します。'] },
    ]) }],
    'design-wan-proposal-decision': [{ fig: cmp('採否は承認済みの要件に照らして決める。要件を満たさない案は外し、残った案のリスクは採用の条件で抑える', [
      { head: '回線障害による年間停止時間（要件: 60 分以内）', tone: 'k', h: 190, draw: (x, y) => { const X0 = x + 60, lim = X0 + 60; let s = '';
          [['A', 525.6, 'r', '526 分（1 回線 99.9%）'], ['B', 13.1, 'g', '13 分（2 回線 99.5%）'], ['C', 26.3, 'g', '26 分（99.5% と LTE 99.0%）']].forEach(([n, v, c, r], i) => { const yy = y + 20 + i * 34, w = Math.min(v, 220);
            s += t(x + 20, yy + 15, n, { size: 11, bold: true }) + box(X0, yy, w, 22, '', { c, r: 0 }) + (v > 220 ? `<path d="M${X0 + 150},${yy - 3} l6,28 M${X0 + 158},${yy - 3} l6,28" stroke="#fff" stroke-width="4"/>` : '') + t(Math.max(X0 + w, lim) + 8, yy + 15, r, { size: 11, fill: c === 'r' ? C.red : C.ink, bold: true }); });
          return s + `<line x1="${lim}" y1="${y + 12}" x2="${lim}" y2="${y + 116}" stroke="${C.amber}" stroke-width="1.5" stroke-dasharray="4 3"/>` + t(lim, y + 132, '要件 60 分', { size: 10, anchor: 'middle', fill: C.amber, bold: true }) + t(x + 20, y + 152, '横の長さは分に比例（A は途中を省略）', { size: 10, fill: C.sub }); },
        note: ['1 年 = 525,600 分。A: 525,600 × (1 − 0.999) = 525.6 分。', 'B: 両方止まる確率 = 0.005 × 0.005 = 0.000025 → 13.1 分。C: 0.005 × 0.01 = 0.00005 → 26.3 分。', 'A は 1 回線あたりの品質が一番良くても、1 回線なので要件を大きく超えます。'] },
      { head: '並列の計算が成り立つのは、2 本が独立に故障する場合だけ', tone: 'a', h: 230, draw: (x, y) => { const br = node(x + 60, y + 90, 'router', '拠点'), a = node(x + 400, y + 40, 'cloud', '事業者 X'), b = node(x + 400, y + 150, 'cloud', '事業者 Y');
          return br.s + a.s + b.s + box(x + 170, y + 60, 120, 70, ['同じ電柱', '管路・局舎'], { c: 'a', size: 11 }) + wire(br.x + 30, br.y - 6, x + 170, y + 80) + wire(br.x + 30, br.y + 6, x + 170, y + 110) + wire(x + 290, y + 80, a.x - 46, a.y) + wire(x + 290, y + 110, b.x - 46, b.y) + ng(x + 318, y + 85) + ng(x + 318, y + 134) + t(x + 230, y + 158, '工事の誤切断・局舎の停電', { size: 11, anchor: 'middle', fill: C.red }) + t(x + 230, y + 174, '→ 2 本同時に止まる', { size: 11, anchor: 'middle', fill: C.red }); },
        note: ['計算の前提（回線の独立）を、採用の条件として事業者に確かめます。', '別事業者でも、同じ電柱や管路、同じ局舎を通っていれば 2 本同時に止まります。'] },
      { head: '要件ごとの評価: 1〜4 をすべて満たすのは B だけ', tone: 'k', h: 240, draw: (x, y) => { const R = [['要件', 'A', 'B', 'C'], ['1 停止 60 分以内', '× 526 分', '○ 13 分', '○ 26 分'], ['2 障害時 50Mbps', '× 0', '○ 200Mbps', '× 20Mbps'], ['3 拠点から直接（SSE）', '× DC 経由', '○', '○'], ['4 年 2,400 万円以内', '× 2,650', '○ 2,180', '○ 1,890'], ['5 運用 2 名', '○ 今と同じ', ['△ 新規導入', '（初年度代行）'], ['△ 新規導入', '（代行なし）']]];
          return table(x + 20, y + 14, [140, 100, 100, 100], R, { rh: 32, size: 11, hl: (i, j) => i && j ? ({ '×': 'r', '○': 'g', '△': 'a' })[[].concat(R[i][j])[0][0]] : null }); },
        note: ['C の LTE は 20Mbps で、40 名規模の拠点で Web 会議と業務システムを続けるには足りません。', '要件 5（運用 2 名）は B のリスクとして、採用の条件で抑えます。'] },
      { head: '判断: B を条件付きで採用', tone: 'g', h: 250, draw: (x, y) => steps([[1, '回線の独立を確かめる', '電柱・管路・局舎が別か、事業者に確認'], [2, '段階的に導入する', '先行拠点で問題が出たら止める（見直しの条件）'], [3, '運用の引き継ぎ計画', '初年度の運用代行の間に 2 名へ移す'], [4, '旧回線を残す並行期間', '切り戻せるようにする']], { x: x + 20, w: 440, y: y + 6, gap: 52 }),
        note: ['判断の記録には、結論・比較・不採用の理由・条件・見直しの条件を書きます。後から「なぜ A ではないのか」と聞かれたときに答えられるようにするためです。', 'SSE の例外はセキュリティ基準の変更で、ネットワークチームだけでは決められません。'] },
    ]) }],
  });
})();
