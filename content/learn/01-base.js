// 教材: 基礎・物理層
(function () {
  const { svg, steps, t, box, line, arrow, wire, num, note, dev, pkt, table, term, termAt, callout, zone, bar, ok, ng, panels, side, C } = NW.K;

  // ---------------------------------------------------------------- OSI / TCP-IP
  const layers = [
    ['7 アプリケーション', 'k', 'HTTP / DNS / SSH / SNMP', 'データ', 'サーバ・PC のアプリ'],
    ['6 プレゼンテーション', 'k', '文字コード・暗号化（TLS）', 'データ', ''],
    ['5 セッション', 'k', '接続の開始と終了', 'データ', ''],
    ['4 トランスポート', 'k', 'TCP / UDP（ポート番号）', 'セグメント', 'FW・ロードバランサ'],
    ['3 ネットワーク', 'k', 'IP（IP アドレス）/ ICMP', 'パケット', 'ルータ・L3 スイッチ'],
    ['2 データリンク', 'k', 'Ethernet（MAC）/ VLAN', 'フレーム', 'L2 スイッチ'],
    ['1 物理', 'k', 'ケーブル・光・電気信号', 'ビット', 'ケーブル・SFP'],
  ];
  const osi = svg(720, 330, `
    ${t(30, 14, 'OSI 参照モデル', { bold: true, fill: C.sub })}${t(214, 14, 'TCP/IP', { bold: true, fill: C.sub })}${t(320, 14, '主なプロトコル', { bold: true, fill: C.sub })}${t(530, 14, '呼び名', { bold: true, fill: C.sub })}${t(600, 14, '主に見る機器', { bold: true, fill: C.sub })}
    ${layers.map(([n, c, p, pdu, d], i) => box(20, 24 + i * 40, 170, 34, n, { c, bold: true }) + t(320, 46 + i * 40, p) + t(530, 46 + i * 40, pdu, { bold: true, fill: C.sub }) + t(600, 46 + i * 40, d, { size: 11 })).join('')}
    ${box(200, 24, 100, 114, 'アプリケーション', { c: 'k', size: 11 })}
    ${box(200, 144, 100, 34, 'トランスポート', { c: 'k', size: 11 })}
    ${box(200, 184, 100, 34, 'インターネット', { c: 'k', size: 11 })}
    ${box(200, 224, 100, 74, 'リンク', { c: 'k', size: 11 })}
    ${t(20, 322, '下の層ほど物理（ケーブル・信号）に近く、上の層ほどアプリに近い。切り分けは L1 から順に確かめるのが基本です。', { size: 12 })}`, '7 つの層と、それぞれに出てくるもの');

  const encap = svg(720, 312, `
    ${t(20, 10, '送る側は上から下へ、ヘッダを 1 つずつ前に付けていく（受ける側は逆に外していく）', { size: 12, fill: C.sub })}
    ${t(20, 44, 'L7', { bold: true, fill: C.sub })}${pkt(260, 26, [['データ（例: HTTP の要求）', 300, 'a']])}
    ${t(20, 94, 'L4', { bold: true, fill: C.sub })}${pkt(200, 76, [['TCP', 60, 'p', '20 バイト'], ['データ', 300, 'a']])}
    ${t(20, 158, 'L3', { bold: true, fill: C.sub })}${pkt(140, 140, [['IP', 60, 'k', '20 バイト'], ['TCP', 60, 'p'], ['データ', 300, 'a']])}
    ${t(20, 222, 'L2', { bold: true, fill: C.sub })}${pkt(60, 204, [['Ethernet', 80, 'g', '14 バイト'], ['IP', 60, 'k'], ['TCP', 60, 'p'], ['データ', 300, 'a'], ['FCS', 50, 'g', '4 バイト']])}
    ${arrow(230, 58, 230, 74, { c: 'k' })}${arrow(170, 108, 170, 138, { c: 'k' })}${arrow(100, 172, 100, 202, { c: 'k' })}
    ${t(20, 278, ['Ethernet ヘッダには MAC アドレス、IP ヘッダには IP アドレス、TCP ヘッダにはポート番号が入ります。', '末尾の FCS は誤り検出用の値です。届いた側で計算が合わないと CRC エラーとして廃棄されます。'], { size: 12 })}`, 'カプセル化（各層でヘッダを前に付けて送る）');

  // ルータを越えると MAC は変わり、IP は変わらない
  const hdr = (x, y, smac, dmac, sip, dip, hl) => box(x, y, 190, 70, null, { c: 'w' })
    + t(x + 8, y + 18, `宛先 MAC  ${dmac}`, { size: 11, mono: true, fill: hl ? C.red : C.ink, bold: hl })
    + t(x + 8, y + 33, `送信元MAC ${smac}`, { size: 11, mono: true, fill: hl ? C.red : C.ink, bold: hl })
    + t(x + 8, y + 50, `宛先 IP   ${dip}`, { size: 11, mono: true, fill: C.blue })
    + t(x + 8, y + 65, `送信元IP  ${sip}`, { size: 11, mono: true, fill: C.blue });
  const hop = svg(720, 300, `
    ${dev(70, 50, 'pc', 'PC', { sub: '10.1.1.10 / MAC aa' })}
    ${dev(360, 50, 'router', 'ルータ', { sub: '' })}
    ${t(300, 100, 'MAC r1 / r2', { size: 11, fill: C.sub })}
    ${dev(650, 50, 'server', 'サーバ', { sub: '10.2.2.20 / MAC bb' })}
    ${wire(94, 50, 328, 50, { w: 2 })}${wire(392, 50, 630, 50, { w: 2 })}
    ${t(200, 40, '区間 ①', { anchor: 'middle', bold: true, fill: C.sub })}${t(510, 40, '区間 ②', { anchor: 'middle', bold: true, fill: C.sub })}
    ${hdr(110, 130, 'aa', 'r1', '10.1.1.10', '10.2.2.20', true)}
    ${hdr(420, 130, 'r2', 'bb', '10.1.1.10', '10.2.2.20', true)}
    ${arrow(305, 165, 415, 165, { c: 'r', label: 'ルータが付け替え' })}
    ${note(20, 222, 680, ['MAC アドレスは「同じ L2 の中で次に渡す相手」なので、ルータを越えるたびに付け替わります。', 'IP アドレスは「最終的な送り元と宛先」なので、途中で変わりません（NAT を除く）。', 'PC は宛先が別のネットワークなら、デフォルトゲートウェイ（ルータ）の MAC 宛てに送ります。'])}`, 'ルータを越えると MAC は変わり、IP は変わらない');

  const mtu = svg(720, 320, `
    ${t(20, 14, 'Ethernet の 1 フレームに入る IP パケットの最大長 = MTU（通常 1500 バイト）', { bold: true })}
    ${pkt(20, 26, [['IP 20', 70, 'k'], ['TCP 20', 70, 'p'], ['データ（= MSS） 1460', 480, 'a']])}
    ${t(650, 46, '= 1500', { bold: true })}
    ${t(20, 80, 'TCP が 1 回に送るデータの最大長が MSS。1500 − 20（IP）− 20（TCP）= 1460 バイト', { size: 12, fill: C.sub })}
    ${t(20, 118, 'VPN（IPsec）を通ると、外側にヘッダが足される', { bold: true })}
    ${pkt(20, 130, [['暗号化ヘッダ 約 70', 120, 'r'], ['IP 20', 70, 'k'], ['TCP 20', 70, 'p'], ['データ 1460', 360, 'a']])}
    ${t(650, 150, '> 1500 ✕', { bold: true, fill: C.red })}${t(20, 186, ['!合計が 1500 を超えるので、分割（フラグメント）されるか、DF ビットが立っていれば廃棄される。', '!ping は通るのに Web やファイル転送だけ止まる、という症状になりやすい。'], { size: 12 })}
    ${t(20, 238, '対策: MSS を小さくしてデータ側を詰める（例: ip tcp adjust-mss 1360）', { bold: true, fill: C.green })}
    ${pkt(20, 250, [['暗号化ヘッダ 約 70', 120, 'r'], ['IP 20', 70, 'k'], ['TCP 20', 70, 'p'], ['データ 1360', 300, 'a']])}
    ${t(590, 270, '≤ 1500 ✓', { bold: true, fill: C.green })}
    ${t(20, 306, '（図の長さは目安です）', { size: 11, fill: C.sub })}`, 'MTU と MSS（VPN を通すと大きいパケットだけが通らなくなる理由）');

  // ---------------------------------------------------------------- ケーブル・光
  const dist = svg(720, 290, `
    ${t(20, 10, '10G で使うときの届く距離の目安（横軸は対数）', { size: 12, fill: C.sub })}
    ${(() => { const X = m => 170 + Math.log10(m) * 100; let s = '';
      [[1, '1m'], [10, '10m'], [100, '100m'], [1000, '1km'], [10000, '10km'], [40000, '40km']].forEach(([m, l]) => { s += `<line x1="${X(m)}" y1="24" x2="${X(m)}" y2="236" stroke="#e2e8f0"/>` + t(X(m), 254, l, { size: 11, anchor: 'middle', fill: C.sub }); });
      [['DAC（銅の直結ケーブル）', 7, 'k', 'ラック内'], ['UTP Cat6A（RJ45）', 100, 'k', '10GBASE-T'], ['MMF OM3 + SR', 300, 't', '10GBASE-SR'], ['MMF OM4 + SR', 400, 't', '10GBASE-SR'], ['SMF + LR', 10000, 'a', '10GBASE-LR'], ['SMF + ER', 40000, 'r', '10GBASE-ER']].forEach(([n, m, c, sub], i) => {
        const y = 30 + i * 34; s += t(20, y + 16, n, { size: 12, bold: true }) + `<rect x="170" y="${y}" width="${X(m) - 170}" height="22" rx="3" fill="${NW.K.C[{ k: 'grayL', t: 'tealL', a: 'amberL', r: 'redL' }[c]]}" stroke="${NW.K.C[{ k: 'gray', t: 'teal', a: 'amber', r: 'red' }[c]]}"/>` + t(X(m) + 6, y + 15, sub, { size: 11, fill: C.sub });
      }); return s; })()}
    ${t(20, 280, 'フロア内・ラック間は MMF、建物間や局舎までは SMF、ラック内のサーバは DAC、という使い分けが多いです。', { size: 12 })}`, 'ケーブルの種類と届く距離');

  const combo = svg(720, 320, `
    ${t(20, 10, 'モジュール・ファイバ・相手のモジュールの 3 つがそろって初めてリンクが上がる', { size: 12, fill: C.sub })}
    ${[['SR', 't', 'MMF（水色）', 't', 'SR', 't', true, ''],
       ['LR', 'a', 'SMF（黄色）', 'a', 'LR', 'a', true, ''],
       ['SR', 't', 'SMF（黄色）', 'a', 'SR', 't', false, 'ファイバの種類違い。エラーかリンクダウン'],
       ['SR', 't', 'MMF（水色）', 't', 'LR', 'a', false, '両端の波長違い（850nm / 1310nm）'],
       ['10G-SR', 't', 'MMF（水色）', 't', '1G-SX', 'k', false, '速度が違う。基本はリンクしない']].map(([a, ac, f, fc, b, bc, good, why], i) => {
        const y = 28 + i * 50;
        return box(20, y, 80, 32, a, { c: ac, bold: true }) + `<rect x="100" y="${y + 12}" width="180" height="8" rx="4" fill="${fc === 't' ? '#22d3ee' : '#facc15'}"/>` + t(190, y + 8, f, { size: 11, anchor: 'middle', fill: C.sub })
          + box(280, y, 80, 32, b, { c: bc, bold: true }) + (good ? ok(390, y + 23) : ng(390, y + 23)) + t(410, y + 21, good ? 'リンクする' : why, { size: 12, fill: good ? C.green : C.red });
      }).join('')}
    ${note(20, 284, 680, ['型番の SR / LR はモジュールのラベルと show inventory で確認します。'])}`, 'モジュールとファイバの組み合わせ');

  const budget = svg(720, 270, `
    ${box(20, 40, 110, 50, ['送信側 SFP', 'Tx −2.0 dBm'], { c: 'b', bold: true })}
    ${box(160, 46, 60, 38, ['コネクタ', '−0.5'], { c: 'k', size: 11 })}
    ${box(240, 46, 84, 38, ['パッチパネル', '−0.5'], { c: 'k', size: 11 })}
    <rect x="344" y="60" width="186" height="10" rx="5" fill="#22d3ee"/>${t(437, 50, 'MMF 100m −0.3', { size: 11, anchor: 'middle' })}
    ${box(550, 46, 60, 38, ['コネクタ', '−0.5'], { c: 'k', size: 11 })}
    ${box(630, 40, 80, 50, ['受信側', 'Rx ?'], { c: 'k', bold: true })}
    ${wire(130, 65, 160, 65)}${wire(220, 65, 240, 65)}${wire(324, 65, 344, 65)}${wire(530, 65, 550, 65)}${wire(610, 65, 630, 65)}
    ${t(20, 130, '受信パワー = 送信パワー − 区間の損失の合計', { bold: true, size: 14 })}
    ${t(20, 156, '= −2.0 − (0.5 + 0.5 + 0.3 + 0.5) = −3.8 dBm', { size: 14, mono: true, fill: C.blue })}
    ${note(20, 178, 680, ['受信パワーがモジュールの「正常範囲」（例: SR は −1.0 〜 −9.9 dBm）に入っていれば OK です。', 'コネクタが 1 か所汚れているだけで 3〜5 dB 増え、受信が弱すぎる側に落ちることがあります。', '3 dB 下がると光の強さは半分、10 dB 下がると 1/10 です。'])}`, '光の損失の考え方（パワーバジェット）');

  const install = svg(720, 290, steps([
    [1, 'ランプ', 'リンクしたら緑。消灯なら光が届いていない（未接続・TX/RX の逆・相手が停止）'],
    [2, 'show interfaces status', 'connected / notconnect / err-disabled と、速度・Type（10GBase-SR など）'],
    [3, 'show interfaces transceiver', '送受信の光パワー（dBm）と温度。Rx が範囲外なら光の経路を疑う'],
    [4, 'show inventory', 'モジュールの型番とシリアル。発注どおりの型番か'],
    [5, 'show logging', 'unsupported transceiver（非対応のモジュール）や err-disable の記録'],
  ]), '取り付け後に見る順番');

  // ---------------------------------------------------------------- デュプレックス
  const duplex = svg(720, 270, `
    ${t(20, 14, '半二重（half）: 送信と受信を交互に行う', { bold: true })}
    ${dev(60, 70, 'switch', 'A')}${dev(400, 70, 'switch', 'B')}
    <rect x="96" y="60" width="268" height="20" fill="#f1f5f9" stroke="${C.line}"/>
    ${arrow(110, 70, 230, 70, { c: 'b', w: 3 })}${arrow(350, 70, 250, 70, { c: 'r', w: 3 })}
    ${t(240, 52, '同時に送るとぶつかる（コリジョン）', { size: 11, anchor: 'middle', fill: C.red, bold: true })}
    ${t(460, 64, ['昔のハブ（リピータ）の時代の方式。', '送る前に空いているか確かめ、', 'ぶつかったら待って送り直す。'], { size: 12 })}
    ${t(20, 150, '全二重（full）: 送信と受信を同時に行う', { bold: true })}
    ${dev(60, 210, 'switch', 'A')}${dev(400, 210, 'switch', 'B')}
    <rect x="96" y="192" width="268" height="14" fill="#f1f5f9" stroke="${C.line}"/><rect x="96" y="212" width="268" height="14" fill="#f1f5f9" stroke="${C.line}"/>
    ${arrow(110, 199, 350, 199, { c: 'b', w: 3 })}${arrow(350, 219, 110, 219, { c: 'g', w: 3 })}
    ${t(460, 204, ['スイッチ同士・PC とスイッチは今はこれ。', '同時に送ってもぶつからない。', '1G 以上は実際には全二重だけで使う。'], { size: 12 })}`, '半二重と全二重');

  const nego = svg(720, 300, `
    ${table(20, 10, [150, 150, 200, 180], [
      ['A 側の設定', 'B 側の設定', '結果', '判定'],
      ['auto', 'auto', '1000 / full で合う', '✓ 推奨'],
      ['1000 / full 固定', '1000 / full 固定', '1000 / full', '✓ 両側固定なら可'],
      ['100 / full 固定', 'auto', 'B は 100 / half になる', '✕ 不一致'],
      ['auto', '100 / full 固定', 'A は 100 / half になる', '✕ 不一致'],
    ], { rh: 32, hl: (i) => i === 3 || i === 4 ? 'r' : i ? 'g' : null })}
    ${note(20, 190, 680, ['オートネゴは、両側が auto のときに対応できる速度とデュプレックスを交換して決める仕組みです。', '片側だけ固定すると、固定側はネゴシエーションに応じないので、auto 側は速度だけ信号から判別し、', 'デュプレックスは判別できないので half（半二重）を選びます。', '!「片側固定・片側 auto」が、不一致の一番多い原因です。'])}`, 'オートネゴシエーションの組み合わせ（片側だけ固定すると不一致になる）');

  const mismatch = svg(720, 290, `
    ${dev(110, 60, 'switch', 'SW1', { sub: '100 / full 固定' })}${dev(560, 60, 'switch', 'SW2', { sub: 'auto → 100 / half' })}
    ${wire(144, 60, 526, 60, { w: 2 })}
    ${t(335, 50, 'リンクは上がる・ping も通る', { anchor: 'middle', size: 12, fill: C.green, bold: true })}
    ${t(335, 78, '負荷をかけると遅い・フレームが廃棄される', { anchor: 'middle', size: 12, fill: C.red, bold: true })}
    ${box(30, 120, 300, 104, null, { c: 'b' })}${t(44, 142, 'full 側（SW1）に出るカウンタ', { bold: true, fill: C.blue })}
    ${t(44, 164, ['CRC / input errors が増える', 'runts（短すぎるフレーム）が増える', '→ 相手が途中で送信をやめたフレームが届く'], { size: 12, lh: 19 })}
    ${box(390, 120, 300, 104, null, { c: 'r' })}${t(404, 142, 'half 側（SW2）に出るカウンタ', { bold: true, fill: C.red })}
    ${t(404, 164, ['late collision が増える', 'collisions / deferred が増える', '→ 送信中に相手から届いて衝突と判断'], { size: 12, lh: 19 })}
    ${t(20, 252, ['両側の show interfaces を並べて、片側に CRC、反対側に late collision があればデュプレックス不一致をまず疑います。', '直すときは両側を auto にそろえる（または両側を同じ値で固定）。片側だけ変えると一時的に切れます。'], { size: 12 })}`, '不一致のときに出る症状');

  // ---------------------------------------------------------------- IF カウンタ
  const ifLines = [
      '#SW1# show interfaces Gi1/0/5',
      'GigabitEthernet1/0/5 is up, line protocol is up',
      '  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX',
      '  5 minute input rate 412000 bits/sec, 60 packets/sec',
      '  Input queue: 0/2000/0/0 (size/max/drops/flushes)',
      '!     2385 input errors, 2380 CRC, 0 frame, 0 overrun',
      '     0 runts, 0 giants, 0 throttles',
      '     Total output drops: 15320',
      '     0 output errors, 0 collisions, 0 interface resets',
      '     0 late collision, 0 deferred',
      '  Last clearing of "show interface" counters 1d02h',
  ];
  const ifA = termAt(20, 0, 11);
  // [行, 下線の開始列, 終了列, 説明, 書式, 補足]
  const ifMarks = [
    [1, 28, 47, '① up / up なら L1・L2 は動いている', {}],
    [2, 2, 23, '② 速度とデュプレックス', {}],
    [5, 5, 32, '③ 受信側の品質エラー', { bold: true, fill: C.red }, 'CRC = FCS が合わないフレームを受信'],
    [7, 5, 30, '④ 送信キューでの廃棄（出口の輻輳）', { bold: true }],
    [8, 22, 34, '⑤ 半二重のときだけ増える', {}],
    [10, 36, 50, '⑥ いつから数えた値か', { bold: true }],
  ];
  const showint = svg(720, 330, `
    ${term(20, 0, 470, ifLines, { size: 11 })}
    ${ifMarks.map(([row, c0, c1, label, o, sub]) => {
      // 指す語に下線を引き、線は行の文字の終わりから同じ高さで右の説明へ（斜めにしない）
      const y = ifA.row(row), u = ifA.row(row) + 9, end = ifA.col(ifLines[row].replace(/^[#!]/, '').length) + 6;
      return `<line x1="${ifA.col(c0)}" y1="${u}" x2="${ifA.col(c1)}" y2="${u}" stroke="${o.fill || '#94a3b8'}" stroke-width="1.5"/>`
        + callout(end, y, 500, y, label, { size: 11, ...o }) + (sub ? t(504, y + 18, sub, { size: 11, fill: o.fill || C.sub }) : '');
    }).join('')}
    ${note(20, 230, 680, ['カウンタは機器の起動時（または clear counters した時）からの合計です。', '「2380 CRC」だけでは、昔のものか今増えているのか分かりません。', '!必ず時間をおいて 2 回取り、増えた分（増分）で判断します。', 'Input の値は「このポートで受けた」側の問題、Output の値は「このポートから出す」側の問題です。'])}`, 'show interfaces の読みどころ');

  const errtab = svg(720, 275, `
    ${table(20, 10, [140, 230, 310], [
      ['カウンタ', '何が起きているか', 'まず疑うもの'],
      ['CRC / input errors', 'FCS が合わないフレームを受信した', 'ケーブル・光の弱さ・デュプレックス不一致'],
      ['runts', '短すぎるフレーム（64 バイト未満）', 'デュプレックス不一致・衝突'],
      ['giants', '長すぎるフレーム', '両端の MTU 違い'],
      ['late collision', '送信の途中で衝突', 'デュプレックス不一致（自分が half）'],
      ['output drops', '出口のキューがあふれて廃棄した', '帯域不足・瞬間的な集中（輻輳）'],
      ['input queue drops', 'CPU 宛ての処理待ちがあふれた', 'CPU 負荷・ブロードキャストストーム'],
      ['interface resets', 'ポートがリセットされた', 'キープアライブ失敗・ケーブル抜け'],
    ], { rh: 32, size: 11.5, boldCol: 0 })}`, 'カウンタの種類と原因');

  const delta = svg(720, 270, `
    ${(() => { let s = ''; const X = i => 70 + i * 100, Y = v => 200 - v * 0.06;
      s += `<line x1="60" y1="200" x2="680" y2="200" stroke="${C.sub}"/><line x1="60" y1="30" x2="60" y2="200" stroke="${C.sub}"/>`;
      const vals = [2380, 2380, 2380, 2380, 2380, 2380];
      const vals2 = [0, 140, 600, 1300, 2050, 2700];
      s += `<polyline points="${vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="${C.green}" stroke-width="2.5"/>`;
      s += `<polyline points="${vals2.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="${C.red}" stroke-width="2.5"/>`;
      ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25'].forEach((l, i) => { s += t(X(i), 218, l, { size: 11, anchor: 'middle', fill: C.sub }); });
      s += t(X(0) + 4, Y(2380) - 8, 'ポート A: 増えていない（ずっと 2380）', { size: 12, fill: C.green, bold: true });
      s += t(X(5) - 6, Y(2700) - 8, 'ポート B: 増え続けている', { size: 12, fill: C.red, bold: true, anchor: 'end' });
      s += t(66, 26, 'CRC の累計', { size: 11, fill: C.sub });
      return s; })()}
    ${t(20, 248, '同じ「CRC 2380」でも、A は過去に起きたもの、B は今まさに起きている障害です。', { size: 12, bold: true })}`, '累計ではなく増分で見る');

  const which = svg(720, 250, `
    ${dev(90, 60, 'switch', 'SW-A')}${dev(560, 60, 'switch', 'SW-B')}
    ${arrow(126, 52, 522, 52, { c: 'r', w: 2.5, label: 'A → B の向きの光・信号が悪い' })}
    ${arrow(522, 72, 126, 72, { c: 'g', w: 2.5, label: 'B → A は問題なし', ly: 18 })}
    ${box(440, 110, 250, 46, ['SW-B の input errors / CRC が増加'], { c: 'r', bold: true })}
    ${box(30, 110, 250, 46, ['SW-A はエラーなし'], { c: 'g' })}
    ${note(20, 176, 680, ['受信側（input）にエラーが出たら、誤りが起きているのは「相手から自分へ」の向きです。', '疑う順: 相手の送信（SFP）→ ケーブル・コネクタ → 自分の受信（SFP）。光なら両端の Tx / Rx の dBm を比べます。'])}`, 'どちら向きの問題かを見分ける');

  NW.addLearn({
    'base-model': {
      lead: '通信は「層」に分けて考えます。どの層の問題かが分かると、見るべき機器とコマンドが決まります。',
      secs: [
        { h: '7 つの層と TCP/IP', fig: osi, body: `<p>現場では OSI の番号で話します。「L2 の問題」「L3 スイッチ」「L4 のポート番号」などです。</p><ul><li><b>L1</b>: ケーブル・光・ランプ。リンクが上がるか。</li><li><b>L2</b>: 同じ VLAN の中で MAC アドレスで届ける。スイッチの仕事。</li><li><b>L3</b>: 別のネットワークへ IP アドレスで届ける。ルータの仕事。</li><li><b>L4</b>: TCP / UDP とポート番号。FW が許可・拒否を判断する材料。</li></ul><p class="pt">切り分けは L1 → L2 → L3 → L4 の順に「ここまでは正常」を積み上げます。</p>` },
        { h: 'カプセル化', fig: encap, body: `<p>アプリのデータに、TCP、IP、Ethernet の順にヘッダを前に付けて送ります。受け取った側は外側から外して中身を取り出します。</p><p>パケットキャプチャ（Wireshark）の詳細画面は、この重なりを上から順に並べたものです。</p>` },
        { h: 'ルータを越えたときに変わるもの', fig: hop, body: `<p>宛先が別のネットワークのとき、PC はまずデフォルトゲートウェイ宛てにフレームを送ります。ルータは Ethernet ヘッダを外し、次の区間用の MAC を付け直して送ります。</p><p class="pt">キャプチャを取る場所によって MAC が違うのはこのためです。IP は同じなので、通信を追うときは IP とポート番号で探します。</p>` },
        { h: 'MTU と MSS', fig: mtu, body: `<p><b>MTU</b> は 1 フレームに入る IP パケットの最大長、<b>MSS</b> は TCP が 1 回に載せるデータの最大長です。</p><p>VPN やトンネルを通すと外側にヘッダが増えるので、そのままでは 1500 を超えます。小さい ping は通るのに、大きなデータを送る通信（Web・ファイル転送）だけ止まるのが典型的な症状です。</p><p>確認は「DF ビットを立てた大きい ping」で、どのサイズから通らないかを調べます。</p>` },
      ],
      cmds: [
        ['ping 10.2.2.20 size 1500 df-bit', 'IOS で 1500 バイトの IP パケットを分割禁止で送る。通らなければ途中に MTU の小さい区間がある'],
        ['ping -f -l 1472 10.2.2.20', 'Windows で同じ確認（1472 + ICMP 8 + IP 20 = 1500）'],
        ['show interfaces Gi0/0 | include MTU', 'ポートの MTU'],
        ['show ip interface Gi0/0 | include MTU|TCP', 'IP MTU と adjust-mss の値'],
      ],
      pitfalls: [
        '「ping が通るから NW は正常」と判断してしまう。ping は小さいパケットなので、MTU の問題は ping では見えません。',
        'MTU を片側だけ変える。OSPF は MTU が違うと隣接が上がりません（ExStart で止まる）。',
        'L2 と L3 の役割を混ぜる。同じ VLAN 内は MAC で届くのでルータを通りません。',
      ],
    },
    'l1-media': {
      lead: '距離と速度でケーブルとモジュールを選び、両端の組み合わせをそろえます。つないだ後はランプと光パワーで確認します。',
      secs: [
        { h: 'ケーブルの種類と届く距離', fig: dist, body: `<p>同じ 10G でも、ケーブル（ファイバ）の種類によって届く距離が大きく違います。</p><ul><li><b>UTP（LAN ケーブル）</b>: 100m まで。カテゴリで速度が決まる。</li><li><b>MMF（マルチモード）</b>: 数百 m。フロア内やサーバ室で使う。</li><li><b>SMF（シングルモード）</b>: km 単位。建物間・キャリア接続。</li></ul><p>見た目は <a href="#/parts">部品の図解</a> に写真があります。</p>` },
        { h: 'モジュールとファイバの組み合わせ', fig: combo, body: `<p>SR は 850nm の光で MMF 用、LR は 1310nm の光で SMF 用です。両端のモジュールの種類と、間のファイバの種類が全部そろわないとリンクしません。</p><p class="pt">SR 同士を SMF でつないだ場合は「一応リンクするがエラーが出る」こともあり、見落としやすいです。</p>` },
        { h: '光の損失（パワーバジェット）', fig: budget, body: `<p>光は区間を通るたびに少しずつ弱くなります。コネクタ 1 か所で 0.3〜0.75 dB、ファイバは長さに比例して減ります。</p><p>受信パワー（Rx）は <code>show interfaces transceiver</code> で見られます。モジュールごとに決まった正常範囲と比べます。</p><p>計算ドリル「光の損失と受信パワーの判定」で練習できます。</p>` },
        { h: '取り付けた後の確認', fig: install, body: `<p>モジュールを挿して終わりではなく、この順で確認して記録します。</p><p>設置直後の受信パワーを記録しておくと、後で少しずつ悪くなったとき（コネクタの汚れなど）に比べられます。</p>` },
      ],
      cmds: [
        ['show interfaces status', 'ポートの状態（connected / notconnect / err-disabled）、速度、Type（モジュールの種類）'],
        ['show interfaces transceiver', '光の送受信パワー（dBm）、温度、電圧'],
        ['show interfaces transceiver detail', '上に加えて、モジュールごとの Warning / Alarm の閾値'],
        ['show inventory', 'モジュールの型番（PID）とシリアル番号'],
      ],
      pitfalls: [
        'SR と LR を取り違える。見た目はほぼ同じなので、ラベルと show inventory で確認します。',
        'TX と RX の逆つなぎ。両端ともリンクダウンし、Rx が −40 dBm 前後（光が来ていない）になります。',
        'コネクタの汚れ。抜いたら必ずキャップ、挿す前に清掃します。',
      ],
      links: [['#/parts', '部品の図解（写真・コネクタ・ランプ）']],
    },
    'l1-duplex': {
      lead: '速度とデュプレックスは両側を auto にそろえるのが基本です。片側だけ固定すると、リンクは上がるのに遅くなる「デュプレックス不一致」になります。',
      secs: [
        { h: '半二重と全二重', fig: duplex, body: `<p><b>全二重（full）</b>は送信と受信を同時にできます。今のスイッチや PC は普通これです。</p><p><b>半二重（half）</b>はどちらか片方しか送れず、同時に送ると衝突（コリジョン）します。</p>` },
        { h: 'オートネゴシエーションの組み合わせ', fig: nego, body: `<p>auto の機器は相手と信号をやり取りして、両方が使える一番良い速度・デュプレックスを選びます。</p><p>相手が固定だとネゴシエーションの応答が無いので、auto 側は速度だけ信号から合わせ、デュプレックスは half を選びます。</p><p class="pt">設定方針は「両側 auto」か「両側同じ値で固定」。片側だけ固定はしません。</p>` },
        { h: '不一致のときの症状', fig: mismatch, body: `<p>リンクが上がり、ping も通るので見落としやすい障害です。通信量が増えると、full 側には CRC と runts、half 側には late collision が増えます。</p><p>ユーザからは「ファイルのコピーが遅い」「たまに切れる」と言われることが多いです。</p>` },
      ],
      cmds: [
        ['show interfaces status', 'Duplex / Speed 列。a-full / a-1000 の a は auto で決まった値'],
        ['show interfaces Gi1/0/5', 'Full-duplex / Half-duplex の表示と、CRC・late collision のカウンタ'],
        ['speed auto / duplex auto', 'ポートを auto に戻す（インターフェース設定モード）'],
      ],
      pitfalls: [
        '相手側（サーバや古い機器）が固定になっているのに気付かない。自分の側の表示が a-half なら、相手は固定の可能性が高いです。',
        '片側だけ直す。直す側のポートは一度リンクが切れるので、作業時間と影響を伝えてから行います。',
      ],
    },
    'l1-counters': {
      lead: 'インターフェースのエラーカウンタは、種類で原因の見当を付け、増分で今起きているかを判断します。',
      secs: [
        { h: 'show interfaces の読みどころ', fig: showint, body: `<p>見る場所は決まっています。状態（up / up）、速度とデュプレックス、input errors と CRC、output drops、最後にカウンタをクリアした時刻です。</p><p class="pt">「Last clearing」が never なら、起動してからずっとの累計です。</p>` },
        { h: 'カウンタの種類と原因', fig: errtab, body: `<p>CRC は「受信したフレームの FCS が合わなかった」ことしか分かりません。ケーブル・光・デュプレックスのどれかを、他のカウンタや光パワーと合わせて絞り込みます。</p><p><b>output drops</b> は品質の問題ではなく混雑の問題です。対策は帯域の増強や QoS になります。</p>` },
        { h: '累計ではなく増分で見る', fig: delta, body: `<p>同じ値でも、増えているかどうかで意味がまったく違います。数分おいて 2 回取り、差を見ます。</p><p>影響範囲が大きい本番機では、<code>clear counters</code> を勝手に実行しないでください。監視の傾向グラフが途切れることがあります。</p>` },
        { h: 'どちら向きの問題かを見分ける', fig: which, body: `<p>カウンタは「このポートで受けたもの」と「このポートから出したもの」に分かれています。受信側でエラーが出たら、相手から自分への向きが悪いということです。</p><p>両端のカウンタと光パワーを並べると、誤りが起きている区間と向きが分かります。</p>` },
      ],
      cmds: [
        ['show interfaces Gi1/0/5', 'すべてのカウンタと、最後にクリアした時刻'],
        ['show interfaces counters errors', '全ポートのエラーカウンタを一覧で比べる'],
        ['show interfaces Gi1/0/5 | include CRC|drops|collision', '必要な行だけ見る（2 回取って増分を出す）'],
        ['clear counters Gi1/0/5', 'そのポートのカウンタを 0 に戻す（作業前に記録を取ってから）'],
      ],
      pitfalls: [
        '累計値を見て「エラーが多い」と判断する。何か月も前の工事のときのエラーかもしれません。',
        'output drops をケーブル不良と考えて交換してしまう。drops は混雑で、ケーブルでは直りません。',
        '片側だけ見る。CRC が出ていない側のケーブルや SFP が原因のこともあります。',
      ],
    },
  });
})();
