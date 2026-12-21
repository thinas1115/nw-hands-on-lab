// 解説の図: content/zz-debrief-07.js の課題
(function () {
  const { t, C, box, arrow, wire, zone, ok, ng } = NW.K, { cmp, chain, node, ln, fl, mark } = NW.DF;
  // 横棒（値、色、ラベル）。scale = 1px あたりの値
  const bars = (x, y, rows, scale, o = {}) => rows.map(([n, v, c, lab], i) => { const yy = y + i * (o.gap || 46), w = Math.max(4, v / scale);
    return t(x, yy + 12, n, { size: 11, bold: true }) + box(x, yy + 18, w, 16, null, { c, r: 2, sw: 1 }) + t(x + w + 8, yy + 31, lab, { size: 11, fill: c === 'r' ? C.red : C.sub }); }).join('');
  NW.setDebriefFigs({
    'test-viewpoint-coverage': [{ fig: cmp('試験項目表の良し悪しは数ではなく「要件と観点がどれだけ埋まっているか」', [
      { head: '要件 → 観点 → 試験。後輩の表にあるのは機能だけ（可用性は #5 だけで基準なし）', tone: 'r', h: 300, draw: (x, y) => {
        const R = [['VLAN・DHCP・無線認証など', '機能', '#1〜#4, #6（正常系だけ）', 'k'], ['稼働率 99.95%・切替 60 秒以内', '可用性', '#5 のみ、基準なし', 'a'], ['ピーク 600Mbps / 800 ユーザ', '性能', 'なし', 'r'], ['5 分以内に検知・日次バックアップ', '運用保守', 'なし', 'r'], ['土曜夜間 2 時間以内', '移行性', 'なし', 'r']];
        return t(x + 20, y + 22, '要件', { size: 11, bold: true, fill: C.sub }) + t(x + 210, y + 22, '観点', { size: 11, bold: true, fill: C.sub }) + t(x + 300, y + 22, '後輩の表', { size: 11, bold: true, fill: C.sub })
          + R.map(([r, v, e, c], i) => { const yy = y + 34 + i * 48; return box(x + 20, yy, 170, 34, r, { c: 'w', size: 10 }) + arrow(x + 190, yy + 17, x + 208, yy + 17, { c: 'k', w: 1.3 }) + box(x + 210, yy, 70, 34, v, { c: 'w', size: 11, bold: true }) + arrow(x + 280, yy + 17, x + 298, yy + 17, { c: 'k', w: 1.3 }) + box(x + 300, yy, 160, 34, e, { c: c === 'k' ? 'w' : c, size: 10 }); }).join('');
      }, note: ['非機能（性能・可用性・運用保守・セキュリティ・移行性・環境）がほぼありません。', '期待結果も「通信できる」のような書き方で、誰が判定しても同じになる基準になっていません。', '網羅は「構成要素 × 観点」のマトリクスでセルごとに要否と理由を決めて作ります。'] },
      { head: '可用性の基準の例: 切替 60 秒以内 = 5 pps の ping で 300 発以内', tone: 'k', h: 150, draw: (x, y) => box(x + 20, y + 36, 130, 36, '要件: 切替 60 秒以内', { c: 'w', size: 11 }) + arrow(x + 150, y + 54, x + 178, y + 54, { c: 'k' }) + box(x + 180, y + 36, 110, 36, '60 秒 × 5 pps', { c: 'w', size: 11 }) + arrow(x + 290, y + 54, x + 318, y + 54, { c: 'k' }) + box(x + 320, y + 36, 150, 36, '基準: ロス 300 発以内', { c: 'g', size: 11, bold: true }),
        note: ['各機器・リンクの障害と復旧の両方で断時間を計測し、この数で合否を出します。'] },
      { head: '境界値（DHCP のプール 230 台分）: 230 台目まで払い出し、231 台目は払い出されない', tone: 'k', h: 160, draw: (x, y) => { const X = v => x + 20 + v * 1.7;
        return box(X(0), y + 40, 230 * 1.7, 30, '1〜230 台目: 払い出される', { c: 'g', size: 11 }) + box(X(230), y + 40, 30, 30, '231', { c: 'r', size: 10, bold: true }) + t(X(230) + 15, y + 92, '!払い出されない', { size: 11, anchor: 'middle' }) + t(X(230) + 15, y + 108, '!監視でアラート', { size: 11, anchor: 'middle' }); },
        note: ['1 台の取得確認は正常系だけです。境界の前後（230 と 231）を試し、溢れたときに監視で気付けるかまで見ます。'] },
    ]) }],
    'test-nfr-performance': [{ fig: cmp('性能要件は「実測 × 成長率 × 余裕」で数値にし、同じ条件で測ったカタログ値と比べる', [
      { head: 'スループット: 要件 900Mbps は脅威防御スループット 1.2Gbps と比べる', tone: 'k', h: 190, draw: (x, y) => bars(x + 20, y + 14, [['要件 600Mbps × 1.5', 900, 'b', '900 Mbps'], ['脅威防御スループット（IPS・AV 有効、IMIX）', 1200, 'g', '1.2 Gbps → 比べる相手（余裕 25%）'], ['FW スループット', 10000, 'k', '10 Gbps → 比べない']], 30),
        note: ['IPS・アンチウイルスを有効にするとパケットの中身まで検査するので、処理能力は FW だけのときより大きく落ちます。', 'FW スループット 10Gbps はセキュリティ機能なし・大きいパケットでの値です。'] },
      { head: '同時セッション: 800 ユーザ × 150 × 1.5 = 180,000（試験は余裕 20% で約 22 万）', tone: 'k', h: 140, draw: (x, y) => ['800 ユーザ', '× 150', '× 1.5（3 年後）', '= 180,000'].map((s, i) => box(x + 20 + i * 112, y + 30, 100, 36, s, { c: i === 3 ? 'b' : 'w', size: 11, bold: i === 3 })).join(''),
        note: ['新規セッションの確立レート（CPS）もあわせて確かめます。朝の一斉ログインは同時数より CPS で詰まることがあります。'] },
      { head: '単一 TCP の上限 ≒ ウィンドウ ÷ RTT。1 本の iperf3 では回線より先に測定方法が限界になる', tone: 'a', h: 200, draw: (x, y) => { const c = chain(x + 60, y + 70, 360, [['pc', '送信側'], ['server', '受信側']]);
        return c.s + c.go(0, 1, { c: 'b', label: '65,535 バイト送ったら ACK を待つ' }) + c.go(1, 0, { c: 'g', label: 'ACK（RTT 10ms 後）', ly: 15 }) + t(x + 20, y + 150, '65,535 × 8 ÷ 0.01 秒 = 52,428,000 bit/s ≒ 52.4 Mbps', { size: 12, bold: true }); },
        note: ['RTT 10ms の区間では、ウィンドウ 64KB の TCP 1 本は 52.4Mbps までしか出ません。', '性能試験は並列ストリーム（-P）やウィンドウ拡大で、測定側が先に頭打ちにならないようにします。', '同時に CPU・メモリ、セッション数と CPS、ドロップカウンタ、前後スイッチの IF エラーを記録します。'] },
    ]) }],
    'test-nfr-availability': [{ fig: cmp('稼働率は許容停止時間に直し、直列・並列で計算する。共通の原因で同時に落ちるものは冗長ではない', [
      { head: '許容停止時間（年間）: 99.95% は 262.8 分', tone: 'k', h: 190, draw: (x, y) => bars(x + 20, y + 14, [['99.9%', 525.6, 'k', '525.6 分'], ['99.95%（今回の要件）', 262.8, 'b', '262.8 分（約 4.4 時間）'], ['99.99%', 52.6, 'k', '52.6 分']], 1.6),
        note: ['365 × 24 × 60 × (1 − 0.9995) = 525,600 × 0.0005 = 262.8 分。', '計画停止（ファーム更新など）を含むかで設計が大きく変わるので、要件定義で確かめます。'] },
      { head: '直列と並列: 回線を 2 本にしても、FW 1 台がボトルネック', tone: 'r', h: 200, draw: (x, y) => {
        let s = box(x + 20, y + 30, 90, 30, '回線1 99.5%', { c: 'w', size: 11 }) + box(x + 20, y + 80, 90, 30, '回線2 99.5%', { c: 'w', size: 11 }) + `<path d="M${x + 110},${y + 45} h16 V${y + 95} h-16 M${x + 126},${y + 70} h18" fill="none" stroke="${C.gray}" stroke-width="1.6"/>`;
        s += box(x + 144, y + 55, 90, 30, 'FW 99.9%', { c: 'r', size: 11, bold: true }) + wire(x + 234, y + 70, x + 254, y + 70) + box(x + 254, y + 55, 100, 30, 'コア 99.999%', { c: 'w', size: 11 });
        return s + t(x + 20, y + 140, '並列: 1 − (1 − 0.995)² = 99.9975%', { size: 11 }) + t(x + 20, y + 160, '直列: 99.9975% × 99.9% × 99.999% ≒ 99.897%（< 99.95%）', { size: 11, fill: C.red, bold: true });
      }, note: ['並列は「どちらか一方が生きていれば OK」、直列は「全部が動いて初めて OK」です。', '直列に 1 台だけの FW があると、全体は FW の 99.9% より上がりません。'] },
      { head: '単一障害点: FW 1 台、同じ局舎・管路の 2 回線、同じ PDU からの給電', tone: 'r', h: 310, draw: (x, y) => {
        let s = zone(x + 20, y + 10, 440, 50, '同じ局舎・同じ引込み管路', 'r');
        const r1 = node(x + 150, y + 100, 'router', 'WAN-RT01'), r2 = node(x + 330, y + 100, 'router', 'WAN-RT02'), fw = node(x + 240, y + 180, 'fw', 'FW01', { sub: '!1 台' });
        s += r1.s + r2.s + fw.s + wire(x + 150, y + 60, x + 150, y + 82, { label: '回線1', lx: -22, ly: 4 }) + wire(x + 330, y + 60, x + 330, y + 82, { label: '回線2', lx: 22, ly: 4 }) + ln(r1, fw) + ln(r2, fw);
        return s + box(x + 20, y + 240, 440, 28, '各機器 電源ユニット 1 個・同じラックの同じ PDU から給電', { c: 'r', size: 11 });
      }, note: ['並列の計算が成り立つのは、2 つの故障が独立しているときだけです。工事事故や局舎障害では 2 回線が同時に落ちます。', '同じ PDU が落ちれば冗長ペアも同時に止まります。電源ユニットの二重化と別系統の PDU が要ります。'] },
    ]) }],
    'test-nfr-ops-security-exec': [{ fig: cmp('試験項目表の合否基準に対して、設定と動作を 1 つずつ確かめる（NG は S1・S3・O1）', [
      { head: 'BR-CORE01 の試験結果', tone: 'k', h: 250, draw: (x, y) => {
        const R = [['S1', 'vty が telnet も受ける', 'NG'], ['S2', 'access-class MGMT', 'OK'], ['S3', 'community public RO が残る', 'NG'], ['S4', 'no ip http server', 'OK'], ['S5', 'login block-for', 'OK'], ['O1', 'NTP .INIT. / stratum 16 / reach 0', 'NG'], ['O2', 'syslog 10.0.100.50 informational', 'OK'], ['O3', 'archive 1440 分（1 日）', 'OK']];
        return R.map(([id, d, r], i) => { const cx = x + 20 + (i % 2) * 226, cy = y + 14 + Math.floor(i / 2) * 52; return box(cx, cy, 218, 42, [`${id}  ${r}`, d], { c: r === 'NG' ? 'r' : 'g', size: 11, align: 'left' }); }).join('');
      }, note: ['設定を読むだけでなく、MGMT-PC から実際に telnet するなど、動作で確かめられるものは動作で確かめます。', 'S1 は vty 0 4 と 5 15 の両方に transport input ssh、S3 は no snmp-server community public RO（no snmp-server は v3 の監視まで止める）。'] },
      { head: 'O1: NTP サーバの IP のタイプミス（.132、正しくは .123）', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 70, y + 62, 330, [['l3', 'BR-CORE01', '!ntp server 10.0.100.132'], ['server', 'NTP サーバ', '10.0.100.123']]);
        return c.s + c.go(0, 1, { c: 'r', label: '.132 宛（応答なし）', trim: [10, 30], ng: true }); },
        note: ['show ntp associations で .INIT.・stratum 16・reach 0 なら同期していません。', 'syslog と操作ログの時刻が信用できず、障害解析で機器間のログを並べられないので、運用保守上は重大な NG です。是正後は同期まで数分待って再試験します。'] },
    ]) }],
    'test-plan-from-requirements': [{ fig: cmp('要件と試験項目のひも付け（トレーサビリティ）で抜けを見つける', [
      { head: '要件 R1〜R8 と試験 T01〜T10: 試験の無い要件は R4・R7・R8', tone: 'r', h: 350, draw: (x, y) => {
        const M = { R1: ['T01', 'T02', 'T09'], R2: ['T03', 'T04'], R3: ['T05', 'T10'], R4: [], R5: ['T06', 'T07'], R6: ['T08'], R7: [], R8: [] };
        const RY = i => y + 20 + i * 36, TY = i => y + 14 + i * 29;
        let s = '';
        Object.entries(M).forEach(([r, ts], i) => { ts.forEach(tt => { const j = +tt.slice(1) - 1; s += wire(x + 100, RY(i) + 13, x + 320, TY(j) + 11, { c: 'k' }); }); });
        Object.keys(M).forEach((r, i) => { s += box(x + 30, RY(i), 70, 26, r, { c: M[r].length ? 'w' : 'r', size: 11, bold: true }); });
        for (let j = 0; j < 10; j++) s += box(x + 320, TY(j), 70, 22, 'T' + String(j + 1).padStart(2, '0'), { c: 'w', size: 10 });
        return s + t(x + 410, y + 140, '!R4 応答時間', { size: 11 }) + t(x + 410, y + 158, '!R7 拡張性', { size: 11 }) + t(x + 410, y + 176, '!R8 移行性', { size: 11 });
      }, note: ['要件 → 試験の向きで見ると「試験されていない要件」、試験 → 要件の向きで見ると「何のためか分からない試験」が見つかります。', '非機能の要件ほど抜けやすくなります。'] },
      { head: 'R5 の机上計算: ポーリング 60 秒・3 回連続失敗でアラート → 最悪 3〜4 分', tone: 'k', h: 190, draw: (x, y) => {
        const X = s => x + 40 + s * 2; let g = arrow(x + 30, y + 70, x + 460, y + 70, { c: 'k', w: 1.4 }) + t(x + 460, y + 90, '秒', { size: 10, anchor: 'end', fill: C.sub });
        [[0, '成功', 'g'], [60, '失敗 1', 'r'], [120, '失敗 2', 'r'], [180, '失敗 3 → アラート', 'r']].forEach(([s, l, c]) => { g += `<circle cx="${X(s)}" cy="${y + 70}" r="5" fill="${c === 'g' ? C.green : C.red}"/>` + t(X(s), y + 52, l, { size: 11, anchor: 'middle', fill: c === 'g' ? C.green : C.red }) + t(X(s), y + 92, String(s), { size: 10, anchor: 'middle', fill: C.sub }); });
        return g + t(X(4), y + 118, '▲ 成功の直後に障害', { size: 11, fill: C.red }) + t(x + 30, y + 140, '60 + 60 + 60 = 180 秒 ＋ タイムアウト分', { size: 11, bold: true });
      }, note: ['障害を起こして検知時間を実測し、ポーリング設定から最悪値も机上で出します。'] },
      { head: '300 拠点は全部試験できない: 回線種別・機種・構成パターンでタイプに分け、代表で試験する', tone: 'k', h: 150, draw: (x, y) => box(x + 20, y + 36, 110, 40, '300 拠点', { c: 'w', bold: true }) + arrow(x + 130, y + 56, x + 168, y + 56, { c: 'k' }) + box(x + 170, y + 36, 130, 40, ['タイプ分け', '回線・機種・構成'], { c: 'w', size: 11 }) + arrow(x + 300, y + 56, x + 338, y + 56, { c: 'k' }) + box(x + 340, y + 36, 120, 40, ['タイプごとの', '代表拠点で試験'], { c: 'b', size: 11 }),
        note: ['代表の選び方の根拠も試験計画に書きます。'] },
    ]) }],
  });
})();
