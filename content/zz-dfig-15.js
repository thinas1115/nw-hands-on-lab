// 解説の図: content/zz-debrief-15.js の課題（物理層）
(function () {
  const { t, C, box, arrow, wire, ng, ok, table, term, termAt, termMark, steps } = NW.K, K = NW.K, { cmp, node, ln, fl, tag } = NW.DF;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(m => { let [i, c0, c1, col] = m;
    if (typeof c0 === 'string') { const str = lines[i].replace(/^[#!]/, ''), w0 = c0; col = c1; let k = -1; for (let n = 0; n <= (m[3] || 0); n++) k = str.indexOf(w0, k + 1); c0 = k; c1 = k + w0.length; }
    return termMark(A, lines[i], i, c0, c1, null, { color: col }); }).join(''); };

  // 受信パワーの目盛り（0 〜 -20 dBm）。th = [High Warn, Low Warn, Low Alarm]、marks = [[値, 文字, 色]]（-20 より小さい値は右端に寄せる）
  const dbm = (x, y, w, th, marks) => { const px = v => x + w * Math.min(-v, 20) / 20; let s = '';
    const segs = [[0, th[0], 'a'], [th[0], th[1], 'g'], [th[1], th[2], 'a'], [th[2], -20, 'r']];
    segs.forEach(([a, b, c]) => { s += box(px(a), y, px(b) - px(a), 16, '', { c, r: 0 }); });
    for (let v = 0; v >= -20; v -= 4) s += `<line x1="${px(v)}" y1="${y + 16}" x2="${px(v)}" y2="${y + 21}" stroke="${C.sub}"/>` + t(px(v), y + 33, String(v), { size: 10, anchor: 'middle', fill: C.sub });
    s += t(x + w + 16, y + 33, 'dBm', { size: 10, fill: C.sub });
    [[th[1], 'Low Warn ' + th[1]], [th[2], 'Low Alarm ' + th[2]]].forEach(([v, l], i) => { s += t(px(v), y + 48 + i * 13, '↑ ' + l, { size: 10, fill: C.sub }); });
    marks.forEach(([v, l, c], i) => { const mx = v < -20 ? px(-20) : px(v); s += `<path d="M${mx - 6},${y - 12} L${mx + 6},${y - 12} L${mx},${y - 2} Z" fill="${({ g: C.green, r: C.red, a: C.amber, b: C.blue })[c] || C.ink}"/>` + t(mx, y - 17 - (i % 2) * 14, l, { size: 11, anchor: v < -14 ? 'end' : 'middle', bold: true, fill: c === 'r' ? C.red : c === 'g' ? C.green : C.ink }); });
    return s; };

  // 2 台の光ポート（TX / RX）と 2 本のファイバ。cross = true なら正しいたすき掛け
  const txrx = (x, y, cross, a = 'CORE-SW01', b = 'ACC-SW30') => {
    const L = x + 20, R = x + 360; let s = box(L, y, 90, 74, '', { c: 'w' }) + box(R, y, 90, 74, '', { c: 'w' }) + t(L + 45, y - 8, a, { size: 12, bold: true, anchor: 'middle' }) + t(R + 45, y - 8, b, { size: 12, bold: true, anchor: 'middle' });
    s += box(L + 50, y + 10, 36, 22, 'TX', { size: 11, c: 'k' }) + box(L + 50, y + 42, 36, 22, 'RX', { size: 11, c: 'k' }) + box(R + 4, y + 10, 36, 22, cross ? 'RX' : 'TX', { size: 11, c: 'k' }) + box(R + 4, y + 42, 36, 22, cross ? 'TX' : 'RX', { size: 11, c: 'k' });
    const c = cross ? 'g' : 'r';
    s += cross ? arrow(L + 88, y + 21, R + 2, y + 21, { c, w: 2 }) : arrow(L + 112, y + 21, R - 22, y + 21, { c, w: 2, start: true });
    s += arrow(R + 2, y + 53, L + 88, y + 53, { c: cross ? 'g' : 'w', w: 2, end: cross, dash: !cross });
    if (!cross) s += ng(L + 101, y + 27) + ng(R - 11, y + 27) + t(x + 235, y + 13, 'TX 同士: 光が相手の受信部に入らない', { size: 11, anchor: 'middle', fill: C.red }) + t(x + 235, y + 76, 'RX 同士: 光が流れない', { size: 11, anchor: 'middle', fill: C.sub });
    else s += t(x + 235, y + 13, 'TX → 相手の RX', { size: 11, anchor: 'middle', fill: C.green }) + t(x + 235, y + 76, '相手の TX → RX', { size: 11, anchor: 'middle', fill: C.green });
    return s; };

  NW.setDebriefFigs({
    'l1-module-install-check': [{ fig: cmp('光モジュールを挿した後は、外から見える状態から機器の中の情報へ順に確かめ、NG が出たらそこで止める', [
      { head: 'チェックの順番', tone: 'k', h: 360, draw: (x, y) => steps([[1, 'ランプ（作業員に見てもらう）', '緑 = リンクアップ、黄 = err-disabled、消灯 = リンクなし'], [2, 'show interfaces status', 'connected / notconnect / err-disabled'], [3, 'show interfaces transceiver detail', '光パワー（Tx / Rx dBm）がしきい値の範囲内か'], [4, 'show inventory', '挿した部品の型番（PID）が設計どおりか'], [5, '速度・デュプレックス', '10G 全二重'], [6, 'err-disabled・ログ・エラーカウンタ', 'show logging、CRC の増加なし']], { x: x + 20, w: 440, y: y + 6, gap: 54 }),
        note: ['ランプは現地でしか見えないので、作業員にランプを見てもらう間にリモートで 2 の status を見る、のように並行して進めることもあります。'] },
      { head: 'Te1/1/3: すべて OK', tone: 'g', h: 230, draw: (x, y) => { const a = node(x + 70, y + 40, 'switch', 'ACC-SW12', { sub: 'Te1/1/3' }), b = node(x + 390, y + 40, 'switch', 'DIST-SW01', { sub: 'Te1/0/12' });
        return a.s + b.s + ln(a, b, { c: 'g', label: 'OM4', ly: -8 }) + cli(x + 20, y + 110, 440, ['Te1/1/3  connected  trunk  full  10G  SFP-10G-SR', 'Rx -2.4 dBm（範囲 -1.0 〜 -9.9）', 'PID: SFP-10G-SR'], [[0, 'connected', C.green], [1, '-2.4', C.green], [2, 'SFP-10G-SR', C.green]]); },
        note: ['status、受信パワー、型番、速度のどれも設計どおりです。', '設置直後の受信パワーを作業記録に残しておくと、後で汚れや劣化で下がったときに比べられます。'] },
      { head: 'Te1/1/4: 互換品（SFP-10G-SR-CMP）で err-disabled（gbic-invalid）', tone: 'r', h: 250, draw: (x, y) => { const a = node(x + 70, y + 40, 'switch', 'ACC-SW12', { sub: '!Te1/1/4' }), b = node(x + 390, y + 40, 'switch', 'DIST-SW02', { sub: 'Te1/0/12' });
        return a.s + b.s + ln(a, b, { c: 'r', dash: true }) + ng(x + 230, y + 46) + tag(x + 104, y + 8, 'ランプ 黄', 'a') + cli(x + 20, y + 110, 440, ['Te1/1/4  err-disabled  trunk  auto  auto  unsupported', '%PHY-4-UNSUPPORTED_TRANSCEIVER: ... Te1/1/4', 'Reason: gbic-invalid', 'PID: SFP-10G-SR-CMP'], [[0, 'err-disabled', C.red], [1, 'UNSUPPORTED_TRANSCEIVER', C.red], [2, 'gbic-invalid', C.red], [3, 'SFP-10G-SR-CMP', C.red]]); },
        note: ['スイッチは挿された部品の中の情報（メーカー・型番）を読み、対応していない部品ならポートを err-disabled にします。外見が同じでも区別されます。', 'TX / RX の逆や対向の停止なら notconnect（ランプ消灯）になり、err-disabled にはなりません。'] },
      { head: '復旧: 純正 SFP-10G-SR に交換 → shutdown / no shutdown', tone: 'g', h: 200, draw: (x, y) => { const a = node(x + 70, y + 40, 'switch', 'ACC-SW12', { sub: 'Te1/1/4' }), b = node(x + 390, y + 40, 'switch', 'DIST-SW02', { sub: 'Te1/0/12' });
        return a.s + b.s + ln(a, b, { c: 'g', label: 'OM4', ly: -8 }) + cli(x + 20, y + 110, 440, ['Te1/1/4  connected  trunk  full  10G  SFP-10G-SR', 'Rx -2.9 dBm'], [[0, 'connected', C.green], [1, '-2.9', C.green]]); },
        note: ['交換前に no shutdown しても、同じモジュールならすぐ err-disabled に戻ります。', 'service unsupported-transceiver（互換品を通す隠しコマンド）はメーカー保守の対象外になるので使いません。'] },
      { head: '受信パワーの読み方（SFP-10G-SR）', tone: 'k', h: 150, draw: (x, y) => dbm(x + 20, y + 50, 400, [-1.0, -9.9, -11.9], [[-2.4, 'Te1/1/3 -2.4', 'g'], [-2.9, 'Te1/1/4（交換後）-2.9', 'g']]),
        note: ['0 dBm が 1mW。マイナスが普通で、-3 dB で半分、-10 dB で 1/10 の強さです。', '-2.9 dBm は 1mW の約 51%。しきい値の範囲内（緑）なら正常です。'] },
    ]) }],
    'l1-fiber-txrx-swap': [{ fig: cmp('光ファイバは 1 本で片方向。相手の TX を自分の RX へ、途中のどこかで 1 回だけ入れ替わる必要がある', [
      { head: '今回: 入れ替わりが 2 回起き、TX 同士・RX 同士がつながっている', tone: 'r', h: 260, draw: (x, y) => txrx(x, y + 26, false) + cli(x + 20, y + 140, 440, ['CORE-SW01 Te1/0/5  Tx  -2.0  Rx -40.0 dBm', 'ACC-SW30  Te1/1/1  Tx  -1.8  Rx -40.0 dBm'], [[0, '-2.0', C.green], [0, '-40.0', C.red], [1, '-1.8', C.green], [1, '-40.0', C.red]]),
        note: ['両端とも光は出ている（Tx 正常）のに、両端とも受信がない（Rx -40 dBm）。これが TX / RX 逆の見え方です。', 'モジュールの故障なら、故障した側の Tx が異常になるか、片側だけ受信できます。', '確認: show interfaces transceiver detail（両端）、show inventory（両端とも SFP-10G-LR）。'] },
      { head: '修正: 片側の LC 2 連のクリップを外し、左右を入れ替える', tone: 'g', h: 230, draw: (x, y) => txrx(x, y + 26, true) + cli(x + 20, y + 140, 440, ['CORE-SW01 Te1/0/5  Rx -4.1 dBm', 'ACC-SW30  Te1/1/1  Rx -4.4 dBm'], [[0, '-4.1', C.green], [1, '-4.4', C.green]]),
        note: ['両側を入れ替えると元に戻るので、片側だけです。', 'モジュールを交換しても直りません。'] },
      { head: '損失の計算（ACC-SW30 → CORE-SW01）', tone: 'k', h: 210, draw: (x, y) => { const segs = [['パッチ', 0.5], ['成端箱', 0.5], ['SMF 300m', 0.1], ['成端箱', 0.5], ['パッチ', 0.5]]; let s = t(x + 20, y + 24, 'ACC-SW30 Tx -1.8', { size: 11, bold: true }), cx = x + 20;
          segs.forEach(([n, v]) => { s += box(cx, y + 40, 80, 40, [n, (v === 0.1 ? '約 0.1' : '約 ' + v) + ' dB'], { size: 10, c: 'k' }); cx += 88; });
          s += t(x + 460, y + 24, 'CORE-SW01 Rx -4.1', { size: 11, bold: true, anchor: 'end' });
          return s + t(x + 20, y + 110, '損失 = 送信 − 受信 = -1.8 − (-4.1) = 2.3 dB', { size: 12, bold: true }) + t(x + 20, y + 132, '目安 = 接続 4 か所 × 0.5 + 0.3km × 0.4 dB/km ≒ 2.1 dB → 合う', { size: 11, fill: C.sub }); },
        note: ['計算と合えば、途中に余計な損失（汚れ・曲げ）はありません。', 'LR の Low Warn -14.4 dBm まで 10 dB 以上の余裕があります。'] },
    ]) }],
    'l1-fiber-dirty-connector': [{ fig: cmp('コネクタ端面の汚れで受信パワーが下がると CRC エラーが増える。リンクは上がったままなので気付きにくい', [
      { head: '今回: DIST-SW01 → SRV-SW05 の向きだけ損失 8.1 dB', tone: 'r', h: 250, draw: (x, y) => { const a = node(x + 70, y + 60, 'switch', 'DIST-SW01', { sub: 'Te1/0/20' }), b = node(x + 400, y + 60, 'switch', 'SRV-SW05', { sub: 'Te1/1/1' });
        return a.s + b.s + ln(a, b) + fl(a, b, { c: 'r', label: 'Tx -2.4 → Rx -10.6（損失 8.1 dB）' }) + fl(b, a, { c: 'g', ly: 18, label: 'Tx -2.5 → Rx -3.0（損失 0.5 dB）' })
          + cli(x + 20, y + 140, 440, ['#SRV-SW05# show interfaces Te1/1/1 | include CRC', '  1843920 input errors, 1843920 CRC'], [[1, '1843920 CRC', C.red]]); },
        note: ['エラーは受信側に出ます。CRC が出ているのは SRV-SW05 の input だけ、損失が大きいのも SRV-SW05 が受ける向きだけ。2 つを合わせて、悪い向きと区間が DIST-SW01 → SRV-SW05 の 1 本に絞れます。', 'OM4 20m と接続 3〜4 か所の目安は 1〜1.5 dB。約 7 dB 余計に失われ、光パワーは約 1/5 です。'] },
      { head: '受信パワー: SRV-SW05 の Rx -10.6 は Low Warn -9.9 を下回る', tone: 'r', h: 150, draw: (x, y) => dbm(x + 20, y + 50, 400, [-1.0, -9.9, -11.9], [[-3.0, 'DIST-SW01 Rx -3.0', 'g'], [-10.6, 'SRV-SW05 Rx -10.6', 'r']]),
        note: ['ビットの誤りが増えてフレームが壊れ（CRC エラー）、受信側で捨てられます。TCP の再送でバックアップが遅くなりました。速度は 10G のままです。'] },
      { head: '清掃の手順', tone: 'k', h: 300, draw: (x, y) => steps([[1, 'ファイバスコープで端面を見る', '汚れの場所（どのコネクタか）を特定する'], [2, '清掃する', 'クリーナーで端面をふく'], [3, 'もう一度スコープで見る', '取れたことを確かめる（見ずに清掃すると取れたか分からない）'], [4, '差込口も清掃して挿す', 'SFP やパッチパネルの差込口'], [5, '受信パワーとカウンタを見る', 'clear counters の後、数分おいて CRC が増えないこと']], { x: x + 20, w: 440, y: y + 6, gap: 54 }),
        note: ['SFP の交換では直りません。汚れたコネクタで新しい SFP の差込口まで汚します。'] },
      { head: '清掃後: Rx -2.9 dBm、CRC 増加なし、転送 4.6G → 6.8G', tone: 'g', h: 190, draw: (x, y) => { const a = node(x + 70, y + 60, 'switch', 'DIST-SW01'), b = node(x + 400, y + 60, 'switch', 'SRV-SW05');
        return a.s + b.s + ln(a, b) + fl(a, b, { c: 'g', label: 'Tx -2.4 → Rx -2.9（損失 0.5 dB）' }) + cli(x + 20, y + 120, 440, ['  0 input errors, 0 CRC  （clear counters の 5 分後）'], [[0, '0 CRC', C.green]]); },
        note: ['累計の値だけでは直ったか分からないので、clear counters の後に増えないことを見ます。', '再発防止: 挿す前のスコープ検査とキャップ、受信パワーのしきい値ログと CRC の監視。'] },
    ]) }],
  });
})();
