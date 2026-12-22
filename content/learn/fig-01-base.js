// 基礎・物理層の図: docs/research/base/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, line, wire, arrow, side, dev, term, termH, termAt, termNums, termNumBelow, table, panels, flowV, ng, ok, seq, num, zone, pkt, C } = NW.K;
  const L = id => NW.learn[id];
  const append = NW.addPartsAfter, after = NW.addSecAfter;
  const lbl = (x, y, s, o = {}) => t(x, y, s, Object.assign({ size: 11, fill: C.sub }, o));
  const lead = (id, s, pts) => { L(id).lead = s + '<ul class="lead-pts">' + pts.map(p => `<li>${p}</li>`).join('') + '</ul>'; };
  // 既存の節に memo を付ける。図の組（parts）の節は idx 番目の組に付ける。tab は base（基本タブ）か役割タブの名前
  const tag = (id, tab, h, m, idx = 0) => {
    const T = tab === 'base' ? L(id) : (NW.learnTab[id] || {})[tab], s = T && T.secs.find(x => x.h === h);
    if (!s) { console.warn('節が見つかりません:', id, tab, h); return; }
    if (s.fig) s.memo = m; else if (s.parts && s.parts[idx]) s.parts[idx].memo = m; else console.warn('図のない節です:', id, tab, h);
  };
  // 文字列の中の部分の x 座標（term の等幅 11px、1 文字 6.6px）

  // ================================================================ base-model
  const demux = (() => {
    let s = '';
    s += t(20, 18, '受信したフレーム', { size: 12, bold: true });
    s += pkt(20, 28, [['Ethernet', 190, 'L2'], ['IP', 190, 'L3'], ['TCP', 190, 'L4'], ['データ', 70, 'L7'], ['FCS', 40, 'L2']]);
    const rows = [[115, ['EtherType = 0x0800', '→ IPv4 の処理へ']], [305, ['プロトコル番号 = 6', '→ TCP の処理へ']], [495, ['宛先ポート = 443', '→ Web サーバのプロセスへ']]];
    rows.forEach(([cx, l], i) => { s += arrow(cx, 60, cx, 96, { c: 'b' }) + box(cx - 85, 98, 170, 52, null, { c: 'w' }) + t(cx, 120, l, { size: 12, anchor: 'middle', lh: 19 }); if (i < 2) s += arrow(cx + 87, 124, cx + 103, 124, { c: 'k' }); });
    s += t(20, 182, ['各ヘッダには「次に何が入っているか」を示す値がある。受信側はその値で、次に渡す処理を決める', '*Ethernet の EtherType → IP のプロトコル番号（TCP 6 / UDP 17 / ICMP 1）→ TCP・UDP の宛先ポート'], { size: 12, lh: 21 });
    return svg(720, 226, s, '受信側が渡す先を決める順番');
  })();

  const devLayers = (() => {
    const W = 110, H = 34, G = 4, Y = 90, xs = [30, 210, 390, 580], top = [7, 2, 3, 7];
    const y = n => Y + (7 - n) * (H + G), base = y(1) + H + 22;
    let s = dev(85, 26, 'pc', 'PC') + dev(265, 26, 'switch', 'L2 スイッチ') + dev(445, 26, 'router', 'ルータ') + dev(635, 26, 'server', 'Web サーバ');
    xs.forEach((x, i) => { for (let n = top[i]; n >= 1; n--) s += box(x, y(n), W, H, null, { c: 'L' + n }) + t(x + W / 2, y(n) + 15, 'L' + n, { size: 12, bold: true, anchor: 'middle', halo: false }); });
    // データの通り: 両端は 7 層すべて、途中の機器は処理する層まで上がって下りる
    const up = i => xs[i] + 16, dn = i => xs[i] + W - 16, turn = n => y(n) + 25;
    s += line(dn(0), y(7) + 8, up(3), y(7) + 8, { c: 'k', w: 2, end: true, via: [[dn(0), base], [up(1), base], [up(1), turn(2)], [dn(1), turn(2)], [dn(1), base], [up(2), base], [up(2), turn(3)], [dn(2), turn(3)], [dn(2), base], [up(3), base]] });
    s += t(265, y(3) + 6, ['宛先 MAC アドレスを見て', '出力ポートを決める'], { size: 11.5, anchor: 'middle', lh: 17 });
    s += t(445, y(4) + 6, ['宛先 IP アドレスを見て', '次の送り先を決める'], { size: 11.5, anchor: 'middle', lh: 17 });
    s += t(20, base + 28, '矢印は PC が送ったデータの流れ。途中の機器は、必要な層まで取り出して判断し、また下の層へ渡して送り出す', { size: 12 });
    return svg(720, base + 40, s, '機器ごとの、処理する層');
  })();

  const layerTs = (() => {
    let s = flowV([['L1: リンクは up か', 'g'], ['L2: MAC・VLAN', 'g'], ['L3: ping は通るか', 'g'], ['L4: TCP 443 に接続', 'r'], ['L7: アプリの応答', 'k']], [
      [0, 0, 'SW1# show interfaces Gi1/0/5 → up / up'],
      [1, 1, 'R1# show ip arp 10.1.10.21 → PC の MAC がある'],
      [2, 2, 'PC> ping 10.2.20.10 → 応答あり'],
      [3, 3, '!PC> Test-NetConnection 10.2.20.10 -Port 443 → 失敗。途中の FW の拒否を疑う'],
      [4, 4, 'L4 で止まっているので、ここはまだ調べない'],
    ], { bw: 190, gap: 56 });
    s += t(20, 300, '*下の層が正常と確かめてから上の層へ進む。「ping は通る」は L3 までが正常という意味', { size: 12 });
    return svg(720, 316, s, 'ping は通るが Web が開かない: 下の層から順に確かめる');
  })();

  const useModel = (() => {
    let s = '';
    const xs = [60, 180, 300, 420, 540, 660];
    s += dev(60, 60, 'pc', 'PC') + dev(180, 60, 'switch', 'SW1') + dev(300, 60, 'router', 'R1') + dev(420, 56, 'cloud', 'WAN') + dev(540, 60, 'router', 'R2') + dev(660, 60, 'server', 'Web');
    s += wire(84, 58, 148, 58) + wire(212, 58, 270, 58) + wire(330, 58, 380, 58) + wire(458, 58, 510, 58) + wire(570, 58, 642, 58);
    s += t(180, 20, '区間 ①', { size: 11.5, anchor: 'middle', bold: true, fill: C.blue }) + t(600, 20, '区間 ②', { size: 11.5, anchor: 'middle', bold: true, fill: C.blue });
    const hl = (r, c) => (c === 1 && [1, 2, 5].includes(r) ? 'b' : null);
    s += table(20, 120, [110, 220], [['区間 ①', 'PC → R1'], ['宛先 MAC', 'R1 の Gi0/0'], ['送信元 MAC', 'PC'], ['IP', '10.1.10.21 → 10.2.20.10'], ['TCP', '50123 → 443'], ['TTL', '128']], { size: 11.5, hl });
    s += table(370, 120, [110, 220], [['区間 ②', 'R2 → Web'], ['宛先 MAC', 'Web サーバ'], ['送信元 MAC', 'R2 の Gi0/1'], ['IP', '10.1.10.21 → 10.2.20.10'], ['TCP', '50123 → 443'], ['TTL', '126']], { size: 11.5, hl });
    s += t(20, 300, ['青: 区間で変わる値。MAC はルータを越えるたびに付け直し、TTL は 1 つずつ減る', 'IP アドレスとポート番号は途中で変わらない（NAT がない場合）', '*Ethernet の MTU 1500 から IP 20・TCP 20 を引いて、MSS は 1460 バイト'], { size: 12, lh: 21 });
    return svg(720, 362, s, 'PC から Web サーバまでのヘッダ');
  })();

  lead('base-model', 'OSI 参照モデルは、ネットワークの通信に必要な働きを 7 つの層に分けて整理した枠組みです（ISO/IEC 7498-1）。「L2 スイッチ」「L3 の障害」の L2・L3 は、この層の番号です。', [
    '実際の通信で使う TCP/IP は、インターネットのプロトコルを 4 つの層に分けたものです（RFC 1122）。送信側は各層のヘッダを付けて（カプセル化）、受信側は外して上の層に渡します。', '障害は層の順に切り分けます（L1 リンク → L2 MAC・VLAN → L3 経路 → L4 ポート）。', 'ルータを越えると MAC は付け直し、IP アドレスとポートは変わりません（NAT がない場合）。', 'MSS = MTU − 40（IP 20 + TCP 20）。トンネルの区間ではヘッダが増え、MTU が小さくなります。', 'DF 付きで MTU を超えたパケットは破棄され、ICMP Fragmentation Needed が返ります。']);
  tag('base-model', 'base', '7 つの層と TCP/IP', 'base-model:1');
  append('base-model', '7 つの層と TCP/IP', [{ h: '機器ごとの、処理する層', fig: devLayers, memo: 'base-model:11', body: {
    need: '「L2 スイッチ」「L3 の機器」と言われたとき、その機器がパケットのどこを見て転送しているかが分からないと、調べる項目を決められません。',
    what: '途中の機器は、転送に必要な層までだけを処理します。L2 スイッチは L2 の宛先 MAC アドレスを見て出力ポートを決め、ルータは L3 の宛先 IP アドレスを見て次の送り先を決めます。',
    result: 'この構成では、L4 から上は両端の PC とサーバだけが処理します（FW やロードバランサが途中にあれば、L4 以上も見ます）。このため、スイッチとルータが正常に転送していても、サーバのアプリが止まっていれば Web ページは開きません。',
    check: 'スイッチでは <code>show mac address-table</code> の Mac Address と Ports の列、ルータでは <code>show ip route</code> の宛先のネットワークと <code>via</code> の後ろのアドレスが、転送の判断に使う値です。',
  } }]);
  tag('base-model', 'base', 'ルータを越えたときに変わるもの', 'base-model:3');
  tag('base-model', 'base', 'MTU と MSS', 'base-model:5');
  tag('base-model', 'mech', 'パス MTU 探索', 'base-model:6');
  tag('base-model', 'base', 'カプセル化', 'base-model:2');
  append('base-model', 'カプセル化', [{ fig: demux, memo: 'base-model:4', body: {
    need: '受信したフレームの中身が IP か ARP か、TCP か UDP かが分からないと、どの処理に渡すかを決められません。',
    what: '各ヘッダは次に入っているものを値で示します。Ethernet の EtherType（0x0800 = IPv4、0x0806 = ARP）、IP のプロトコル番号（6 = TCP、17 = UDP）、TCP・UDP の宛先ポート（443 = HTTPS）です。',
    result: '受信側はこの順に値を見て、最後に宛先ポートで受け取るプロセスを決めます。FW が「L4 まで見る」とは、この宛先ポートまでを見て判定するという意味です。',
    check: 'Wireshark でパケットを開き、Ethernet II の Type、Internet Protocol の Protocol、Transmission Control Protocol の Destination Port を見ます。',
  } }]);
  after('base-model', 'MTU と MSS', { h: '層の順に切り分ける', fig: layerTs, memo: 'base-model:7', body: {
    need: '「Web が開かない」だけでは、ケーブル・VLAN・経路・FW・サーバのどこが原因か分かりません。',
    what: '下の層から順に、各層が正常かをコマンドで確かめます。L1 は IF の状態、L2 は MAC・ARP、L3 は ping、L4 は宛先ポートへの接続です。',
    result: 'ping が通って TCP 443 だけが失敗するなら、L3 までは正常で、L4 で止めている機器（FW・ACL）かサーバのサービスに絞れます。',
    check: '各層の結果を記録し、最初に失敗した層から調べます。PC では <code>Test-NetConnection 10.2.20.10 -Port 443</code>（Windows）や <code>curl -v https://10.2.20.10</code> で L4 以上を確かめます。',
  } });
  after('base-model', '層の順に切り分ける', { h: '使用例: PC から Web サーバまで', fig: useModel, memo: 'base-model:8', body: {
    need: '拠点の PC 10.1.10.21 から、本社の Web サーバ 10.2.20.10 の HTTPS（443）に接続します。途中に SW1・R1・WAN・R2 があります。',
    what: 'PC は宛先が別のサブネットなので、宛先 MAC を R1 にしてフレームを送ります。R1・R2 は L2 ヘッダを付け直し、TTL を 1 減らして転送します。',
    result: 'IP アドレスとポート番号は PC からサーバまで同じです。区間 ② の宛先 MAC はサーバ、送信元 MAC は R2、TTL は 126 になります。',
    check: 'PC とサーバの両方でキャプチャを取り、MAC と TTL が違い、IP とポートが同じことを確かめます。',
  } });

  // ================================================================ l1-media
  const fiberCore = (() => {
    let s = '';
    const row = (y, core, rays, name, lines) => {
      s += `<circle cx="80" cy="${y}" r="46" fill="#f1f5f9" stroke="${C.sub}" stroke-width="1.5"/><circle cx="80" cy="${y}" r="${core}" fill="${C.blueL}" stroke="${C.blue}" stroke-width="1.5"/>`;
      s += lbl(80, y + 64, '断面（クラッド 125 µm）', { anchor: 'middle' });
      s += `<rect x="170" y="${y - 30}" width="220" height="60" fill="#f1f5f9" stroke="${C.sub}"/><rect x="170" y="${y - core * 0.55}" width="220" height="${core * 1.1}" fill="${C.blueL}" stroke="${C.blue}" stroke-width="1"/>` + rays;
      s += t(410, y - 22, name, { size: 12.5, bold: true }) + t(410, y, lines, { size: 11.5, lh: 18 });
    };
    // MMF: 複数のモードがコアの中を反射しながら進む
    const z = (y0, a, n, c) => { let p = `M170,${y0}`; const step = 220 / n; for (let i = 1; i <= n; i++) p += ` L${170 + step * i},${y0 + (i % 2 ? a : 0)}`; return `<path d="${p}" fill="none" stroke="${c}" stroke-width="1.6"/>`; };
    row(70, 20, z(70 - 10, 20, 6, C.blue) + z(70 - 6, 12, 10, C.blue) + `<line x1="170" y1="70" x2="390" y2="70" stroke="${C.blue}" stroke-width="1.6"/>`, 'MMF（OM3 / OM4）', ['コア 50 µm。光が複数の経路（モード）で進む', '850 nm。10GBASE-SR で OM3 300 m、OM4 400 m']);
    row(220, 5, `<line x1="170" y1="220" x2="390" y2="220" stroke="${C.blue}" stroke-width="2"/>`, 'SMF（OS2）', ['コア 約 9 µm。光の経路は 1 つ', '1310 nm。10GBASE-LR で 10 km、ER で 40 km']);
    s += t(20, 316, ['*MMF はモードごとに届く時間がずれるので、速度が上がるほど届く距離が短くなる', 'SMF は経路が 1 つでずれが小さく、長距離に使う。モジュールは SMF 用（LR）と MMF 用（SR）で別'], { size: 12, lh: 21 });
    return svg(720, 360, s, 'MMF と SMF のコアと、光の進み方');
  })();

  const txrx = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['① 正しい接続: A の Tx を B の Rx へ、B の Tx を A の Rx へ（クロス）', '② Tx 同士をつないだ: 両方の Rx に光が届かず、リンクが up しない'], tones: ['g', 'r'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 98, 'switch', 'SW-A') + dev(640, y + 98, 'switch', 'SW-B');
      s += box(130, y + 54, 60, 28, 'Tx', { c: 'k', bold: true, size: 12 }) + box(130, y + 100, 60, 28, 'Rx', { c: 'k', bold: true, size: 12 });
      s += box(530, y + 54, 60, 28, 'Tx', { c: 'k', bold: true, size: 12 }) + box(530, y + 100, 60, 28, 'Rx', { c: 'k', bold: true, size: 12 });
      if (!i) s += arrow(192, y + 68, 526, y + 114, { c: 'g', w: 2.2 }) + arrow(528, y + 68, 194, y + 114, { c: 'g', w: 2.2 }) + t(360, y + 156, 'Rx に光が届く → リンク up', { size: 11.5, anchor: 'middle', fill: C.green });
      else s += wire(192, y + 68, 528, y + 68, { c: 'r' }) + side(192, y + 68, 528, y + 68, { off: -10, c: 'r', trim: [6, 26], ng: true }) + side(528, y + 68, 192, y + 68, { off: -10, c: 'r', trim: [6, 26], ng: true }) + wire(192, y + 114, 528, y + 114, { c: 'r', dash: true }) + t(360, y + 156, '光が Tx に入り、Rx には何も届かない → down（Rx パワー −40 dBm 前後）', { size: 11.5, anchor: 'middle', fill: C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '光の Tx と Rx はクロスでつなぐ');
  })();

  const domTx = ['#SW1# show interfaces Te1/1/1 transceiver detail', '          Optical Tx   High Alarm  High Warn  Low Warn  Low Alarm', 'Port      Power(dBm)   Threshold   Threshold  Threshold Threshold', 'Te1/1/1     -2.3          1.7        -1.3      -7.3     -11.3'];
  const domRx = ['          Optical Rx   High Alarm  High Warn  Low Warn  Low Alarm', 'Port      Power(dBm)   Threshold   Threshold  Threshold Threshold', '!Te1/1/1     -3.1          2.0        -1.0      -9.9     -13.9'];
  const domFig = (() => {
    let s = term(20, 10, 680, domTx, { size: 11 });
    const y1 = 10 + termH(4), y2 = y1 + 40;
    // 値に下線を引き、真下に番号（NW.K.termNumBelow）
    const at = (line, part) => [line.replace(/^[#!]/, '').indexOf(part), line.replace(/^[#!]/, '').indexOf(part) + part.length];
    s += termNumBelow(termAt(20, 10, 11), domTx[3], 3, ...at(domTx[3], '-2.3'), 1, y1 + 16);
    s += term(20, y2, 680, domRx, { size: 11 });
    const y3 = y2 + termH(3);
    const rxA = termAt(20, y2, 11);
    s += termNumBelow(rxA, domRx[2], 2, ...at(domRx[2], '-3.1'), 2, y3 + 16) + termNumBelow(rxA, domRx[2], 2, ...at(domRx[2], '-9.9'), 3, y3 + 16) + termNumBelow(rxA, domRx[2], 2, ...at(domRx[2], '-13.9'), 4, y3 + 16);
    const y0 = y3 + 58;
    [['送信パワー: 自分のモジュールが出している光。下がると自分のモジュールの劣化', 'k'], ['受信パワー: 対向から届いた光。対向の送信 − 区間の損失', 'k'], ['Low Warning: これを下回ると警告。CRC が増え始める値に近い', 'a'], ['Low Alarm: これを下回るとアラーム。受信できなくなる', 'r']].forEach(([l, c], i) => { s += num(32, y0 + i * 26, i + 1) + t(52, y0 + 4 + i * 26, l, { size: 12, fill: c === 'k' ? C.ink : c === 'a' ? C.amber : C.red }); });
    s += t(20, y0 + 116, '*Rx −3.1 dBm は Low Warning −9.9 より 6.8 dB 大きい。この差が小さくなっていないかを定期的に見る', { size: 12 });
    return svg(720, y0 + 130, s, 'DOM の値を show interfaces transceiver で読む');
  })();

  const useMedia = (() => {
    let s = '';
    s += zone(20, 20, 330, 190, 'A 棟') + zone(530, 20, 170, 190, 'B 棟（3 km 先）');
    s += dev(90, 120, 'switch', '1F-SW1', { sub: 'Te1/1/1' }) + dev(270, 120, 'l3', 'CORE1', { sub: 'Te1/0/1 ・ Te1/0/2' }) + dev(615, 120, 'l3', 'B-CORE', { sub: 'Te1/0/1' });
    s += wire(124, 120, 236, 120, { c: 'b', w: 2.4 }) + wire(304, 120, 581, 120, { c: 'b', w: 2.4 });
    s += t(180, 76, ['10GBASE-SR', '↔ SR', 'OM4 150 m'], { size: 11.5, anchor: 'middle', lh: 15 }) + t(440, 84, ['10GBASE-LR ↔ LR', 'OS2（SMF）3 km'], { size: 11.5, anchor: 'middle', lh: 17 });
    s += table(20, 230, [150, 260, 270], [['区間', '損失の見積もり', '取り付け後の Rx'], ['1F-SW1 ↔ CORE1', '0.15 km × 3 + コネクタ 2 × 0.5 = 1.45 dB', '−3.1 dBm（Low Warn −9.9）OK'], ['CORE1 ↔ B-CORE', '3 km × 0.35 + コネクタ 2 × 0.5 = 2.05 dB', '−4.6 dBm（Low Warn −14.1）OK']], { size: 11.5, rh: 28 });
    return svg(720, 330, s, '建物内は MMF と SR、建物間は SMF と LR');
  })();

  lead('l1-media', 'L1（物理層）の部品は、ケーブル（UTP・光ファイバ）と、スイッチのポートに挿して電気と光を変換するトランシーバ（SFP+・QSFP28 など）です。規格は IEEE 802.3（10GBASE-SR/LR など）と、モジュールの形状を決める MSA です。', [
    'MMF（コア 50 µm、850 nm、SR）は建物内の数百 m、SMF（コア約 9 µm、1310 nm、LR）は km 単位の距離に使います。', '両端のモジュールの種類（SR と SR、LR と LR）とファイバの種類をそろえます。', '光は Tx を対向の Rx につなぎます（クロス）。', '取り付け後は DOM で Rx パワーが Low Warning より十分大きいことを確かめます。']);
  tag('l1-media', 'base', 'リンクを作る部品', 'l1-media:1');
  tag('l1-media', 'base', '光の損失（パワーバジェット）', 'l1-media:4');
  tag('l1-media', 'base', 'モジュールとファイバの組み合わせ', 'l1-media:6');
  append('l1-media', 'リンクを作る部品', [{ fig: txrx, memo: 'l1-media:3', body: {
    need: '光ファイバは送信（Tx）と受信（Rx）で 2 本を使います。Tx を対向の Tx につなぐと、どちらの Rx にも光が届きません。',
    what: 'デュプレックス LC のケーブルは、片側の Tx を対向の Rx につなぐ向き（クロス）で作られています。パッチパネルをまたぐと、途中で向きが入れ替わることがあります。',
    result: '正しくクロスしていればリンクが up します。Tx 同士だとリンクは down のままで、両端の Rx パワーは −40 dBm 前後（光なし）を示します。',
    check: '<code>show interfaces transceiver</code> の Rx パワーを両端で見ます。両方とも光がないなら、片側のコネクタの左右を入れ替えて確かめます。',
  } }]);
  append('l1-media', 'ケーブルの種類と届く距離', [{ fig: fiberCore, memo: 'l1-media:2', body: {
    need: '光ファイバには MMF と SMF があり、同じ 10G でも届く距離と使うモジュールが違います。種類を取り違えるとリンクが up しないか、エラーが出ます。',
    what: 'MMF はコアが 50 µm と太く、光が複数の経路（モード）で進みます。SMF はコアが約 9 µm と細く、光の経路は 1 つです。',
    result: 'MMF は安価な 850 nm のモジュール（SR）で数百 m まで、SMF は 1310 nm（LR）で 10 km まで届きます。建物内は MMF、建物間は SMF が一般的です。',
    check: 'ケーブルの外被の色（OM3/OM4 は水色、OS2 は黄色が一般的）と外被に書かれた種類、<code>show interfaces status</code> の Type 欄（10GBase-SR / LR）を見ます。',
  } }]);
  append('l1-media', '取り付けた後の確認', [{ fig: domFig, memo: 'l1-media:5', body: {
    need: 'リンクが up していても、受信パワーが下限に近いと、温度や汚れのわずかな変化で CRC エラーが出始めます。',
    what: 'モジュールは DOM（SFF-8472）で温度・電圧・送信パワー・受信パワーを測り、しきい値（High/Low の Alarm と Warning）も持っています。',
    result: '受信パワーと Low Warning の差を見ると、損失にどれだけ余裕があるかが分かります。差が小さければ、清掃やケーブルの交換を計画します。',
    check: '<code>show interfaces Te1/1/1 transceiver detail</code> の Optical Rx Power の行と、その行の Low Warn・Low Alarm の値を比べます。',
  } }]);
  after('l1-media', '取り付けた後の確認', { h: '使用例: 建物内と建物間の 10G', fig: useMedia, memo: 'l1-media:7', body: {
    need: '1F のアクセススイッチをコアスイッチに 10G で接続します（150 m、既設は OM4）。別棟のコアスイッチとは 3 km 離れています。',
    what: '建物内は OM4 と 10GBASE-SR、建物間は OS2 と 10GBASE-LR を両端に使います。損失をファイバとコネクタの合計で見積もります。',
    result: 'どちらも見積もりの損失が小さく、取り付け後の Rx パワーは Low Warning より 6 dB 以上大きい値でした。',
    check: '両端で <code>show interfaces transceiver detail</code> の Rx パワーを記録し、運用中の基準値にします。',
  } });

  // ================================================================ l1-duplex
  const autoneg = (() => {
    let s = seq([['SW1（auto）', 140], ['PC（auto）', 580]], [
      ['SW1（auto）', 'PC（auto）', 'FLP: 1000 全二重・100 全二重・100 半二重・10 全二重・10 半二重', 'b'],
      ['PC（auto）', 'SW1（auto）', 'FLP: 100 全二重・100 半二重・10 全二重・10 半二重', 'b'],
      ['SW1（auto）', 'SW1（auto）', '共通で最も高いのは 100 全二重', 'g', { bold: true }],
      ['PC（auto）', 'PC（auto）', '同じ規則で 100 全二重', 'g', { bold: true }],
    ], { gap: 40 });
    s += t(20, 226, ['リンクが確立する前に、FLP（Fast Link Pulse）で対応する速度・デュプレックスを伝え合う', '*両端が同じ一覧から同じ優先順位で選ぶので、結果は必ず一致する（100 全二重 / 100 全二重）'], { size: 12, lh: 21 });
    return svg(720, 268, s, 'オートネゴシエーション: 伝え合って、共通で最も高いものを選ぶ');
  })();

  const mismatch = (() => {
    const P = panels(2, { dir: 'v', h: 214, heads: ['① 全二重の SW1 は、SW2 から受信中でも自分のフレームを送る', '② 半二重の SW2 はコリジョンと判定して送信を止め、SW1 には途中までのフレームが届く'], tones: ['k', 'r'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(90, y + 96, 'switch', 'SW1', { sub: 'full（固定）' }) + dev(630, y + 96, 'switch', 'SW2', { sub: 'a-half' }) + wire(124, y + 96, 596, y + 96, { c: 'k', w: 2 });
      if (!i) {
        s += box(420, y + 60, 120, 24, 'SW2 → SW1', { c: 'b', size: 11 }) + arrow(410, y + 72, 360, y + 72, { c: 'b' });
        s += box(180, y + 110, 120, 24, 'SW1 → SW2', { c: 'b', size: 11 }) + arrow(310, y + 122, 360, y + 122, { c: 'b' });
        s += t(360, y + 168, '同じリンクの上で、両方向のフレームが同時に流れる', { size: 11.5, anchor: 'middle' });
      } else {
        s += box(400, y + 60, 60, 24, '途中まで', { c: 'r', size: 11 }) + ng(380, y + 78);
        s += box(180, y + 110, 120, 24, 'SW1 → SW2', { c: 'b', size: 11 });
        s += t(34, y + 174, ['SW1: 短く FCS の合わない', 'フレームを受信 → CRC・runts +1'], { size: 11.5, fill: C.red, lh: 17 });
        s += t(686, y + 174, ['SW2: 送信中に受信 →', 'late collision +1、再送'], { size: 11.5, anchor: 'end', fill: C.red, lh: 17 });
      }
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'デュプレックスの不一致で起きること');
  })();

  const statLines = ['#SW1# show interfaces status', 'Port      Name      Status     Vlan  Duplex  Speed  Type', 'Gi1/0/9   PC-23     connected  10    a-full  a-1000 10/100/1000BaseTX', '!Gi1/0/10  PRINTER   connected  10    a-half  a-100  10/100/1000BaseTX', 'Gi1/0/11  SRV-01    connected  10      full   1000  10/100/1000BaseTX'];
  const statFig = (() => {
    let s = term(20, 10, 580, statLines, { size: 11 });
    // Duplex・Speed の値に下線を引き、行の高さで右の番号へ（NW.K.termNums）
    s += termNums(termAt(20, 10, 11), statLines, [[[[2, 38, 50]], 1], [[[3, 38, 49]], 2, 'r'], [[[4, 40, 50]], 3]], { x: 608 });
    const y0 = 10 + termH(5) + 46;
    [['a- 付き: オートネゴシエーションで決まった値。a-full a-1000 なら正常'], ['a-half / a-100: 1G 対応の端末なのに 100 半二重。対向が固定で、パラレル検出で決まった疑い'], ['a なし: このポートに速度・デュプレックスを固定で設定している']].forEach(([l], i) => { s += num(32, y0 + i * 26, i + 1, i === 1 ? 'r' : 'b') + t(52, y0 + 4 + i * 26, l, { size: 12, fill: i === 1 ? C.red : C.ink }); });
    return svg(720, y0 + 80, s, 'show interfaces status の Duplex・Speed を読む');
  })();

  const useDuplex = (() => {
    const P = panels(2, { dir: 'v', h: 160, heads: ['① 変更前: SW1 は auto、プリンタは 100 全二重の固定 → SW1 が a-half になる', '② 変更後: SW1 も 100 全二重に固定 → 両端 full、エラーが増えなくなる'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(120, y + 84, 'switch', 'SW1', { sub: i ? 'Gi1/0/10: 100 / full（固定）' : 'Gi1/0/10: a-100 / a-half' }) + dev(600, y + 84, 'server', 'プリンタ', { sub: '100 / full（固定）' });
      s += wire(154, y + 84, 580, y + 84, { c: i ? 'g' : 'r', w: 2, dash: !i });
      s += t(360, y + 70, i ? '60 秒で late collision +0、FCS +0' : '60 秒で SW1 の late collision +214、プリンタ側の FCS エラー増加', { size: 11.5, anchor: 'middle', fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '古いプリンタとの接続');
  })();

  lead('l1-duplex', 'デュプレックスは、送信と受信を同時に行う（全二重）か交互に行う（半二重）かの方式です。オートネゴシエーション（IEEE 802.3 Clause 28）は、両端が対応する速度・デュプレックスを伝え合い、共通の最も高い組み合わせを選びます。', [
    '両端 auto か、両端固定で同じ値にします。片側だけ固定にしません。', '片側固定・片側 auto では、auto 側が半二重を選び、不一致になります。', '不一致でもリンクは up し、ping も通ります。負荷がかかると半二重側で late collision、全二重側で CRC・runts が増えます。', '<code>show interfaces status</code> の a-full は auto で決まった値、full は固定の値です。']);
  tag('l1-duplex', 'base', '半二重と全二重', 'l1-duplex:1');
  tag('l1-duplex', 'ops', '片方だけ固定したとき', 'l1-duplex:3');
  tag('l1-duplex', 'base', '不一致のときの症状', 'l1-duplex:5');
  append('l1-duplex', 'オートネゴシエーションの組み合わせ', [{ fig: autoneg, memo: 'l1-duplex:2', body: {
    need: '速度とデュプレックスを手で合わせると、機器の入れ替えや設定漏れのたびに不一致が起きます。',
    what: '両端が auto なら、リンクの確立前に FLP で対応する組み合わせを伝え合い、優先順位（1000 全二重 > 1000 半二重 > 100 全二重 > …）で共通の最も高いものを選びます。',
    result: '両端が同じ一覧から同じ規則で選ぶので、結果は必ず一致します。1000BASE-T ではオートネゴシエーションが必須です。',
    check: '<code>show interfaces status</code> で両端が a-full・同じ速度になっていることを見ます。',
  } }]);
  append('l1-duplex', '不一致のときの症状', [{ fig: mismatch, memo: 'l1-duplex:4', body: {
    need: 'デュプレックスが不一致でもリンクは up し、少量の通信では症状が出ないので、原因に気づきにくい障害です。',
    what: '全二重側は受信中でも送信します。半二重側は送信中に受信すると、それをコリジョンと判定して送信を止め、待ってから再送します。',
    result: '半二重側では late collision が、全二重側では途中で止まったフレームを受けて CRC と runts が増えます。再送が重なり、負荷がかかるほど速度が落ちます。',
    check: '両端で <code>show interfaces</code> の late collision と CRC・runts を比べます。片側だけ見るとケーブル不良と誤って判断します。',
  } }]);
  after('l1-duplex', '不一致のときの症状', { h: 'show interfaces status の読み方', fig: statFig, memo: 'l1-duplex:6', body: {
    need: '設定を見ただけでは、実際にどの速度・デュプレックスで動いているかが分かりません。',
    what: '<code>show interfaces status</code> の Duplex と Speed は、今動いている値です。先頭の a- は、オートネゴシエーションで決まった値であることを示します。',
    result: '1G 対応の機器なのに a-half や a-100 になっているポートは、対向が固定になっている疑いがあります。',
    check: '一覧から a-half のポートを探し、そのポートの <code>show interfaces</code> で late collision が増えているかを見ます。',
  } });
  after('l1-duplex', 'show interfaces status の読み方', { h: '使用例: 古いプリンタとの接続', fig: useDuplex, memo: 'l1-duplex:7', body: {
    need: 'SW1 の Gi1/0/10 につないだ古いプリンタ（100 全二重の固定）で、印刷が遅いという問い合わせがありました。',
    what: 'SW1 側は auto だったので、パラレル検出で a-100・a-half になっていました。プリンタの設定を auto に戻せないので、SW1 側も <code>speed 100</code>・<code>duplex full</code> に固定します。',
    result: '両端が 100 全二重になり、late collision と FCS エラーの増加が止まりました。',
    check: '変更前後で 60 秒の間隔を空けて <code>show interfaces Gi1/0/10</code> を 2 回取り、エラーの増分を比べます。',
  } });

  // ================================================================ l1-counters
  const outDrops = (() => {
    let s = '';
    s += dev(80, 90, 'l3', 'CORE1') + dev(360, 90, 'switch', 'SW1') + dev(640, 90, 'server', 'SRV1');
    s += wire(114, 90, 326, 90, { c: 'k', w: 3 }) + wire(394, 90, 620, 90, { c: 'k', w: 1.6 });
    s += t(220, 74, '10G で受信', { size: 11.5, anchor: 'middle' }) + t(510, 74, '1G で送信（Gi1/0/20）', { size: 11.5, anchor: 'middle' });
    [0, 1, 2, 3, 4, 5].forEach(i => { s += `<rect x="${150 + i * 24}" y="104" width="20" height="14" fill="${C.blueL}" stroke="${C.blue}"/>`; });
    s += t(220, 136, '数 ms に集中したバースト', { size: 11, anchor: 'middle', fill: C.blue });
    s += `<rect x="392" y="128" width="104" height="22" fill="none" stroke="${C.sub}"/>` + [0, 1, 2, 3].map(i => `<rect x="${394 + i * 25}" y="130" width="22" height="18" fill="${C.blueL}" stroke="${C.blue}"/>`).join('');
    s += `<rect x="500" y="130" width="22" height="18" fill="${C.redL}" stroke="${C.red}"/><rect x="526" y="130" width="22" height="18" fill="${C.redL}" stroke="${C.red}"/>`;
    s += lbl(444, 168, '出力キュー', { anchor: 'middle' }) + t(536, 172, '空きがない → 破棄', { size: 11, anchor: 'middle', fill: C.red });
    const lines = ['#SW1# show interfaces Gi1/0/20', '  ...', '!  Input queue: 0/2000/0/0 (size/max/drops/flushes); Total output drops: 48213', '  5 minute output rate 412000000 bits/sec, 41300 packets/sec'];
    s += term(20, 196, 680, lines, { size: 11 });
    s += t(20, 196 + termH(4) + 24, ['*5 分平均は 41%（412 Mbps）でも、ms 単位のバースト（マイクロバースト）で出力キューの空きがなくなり破棄される', 'エラーではなく帯域の不足。対策は出力側の帯域を上げる、QoS のキューを調整する'], { size: 12, lh: 21 });
    return svg(720, 196 + termH(4) + 70, s, 'output drops: 速い IF から遅い IF へ送るときの破棄');
  })();

  const useCnt = (() => {
    const P = panels(2, { dir: 'v', h: 200, heads: ['① 調査: SW1 の CRC が 60 秒で +360、SW1 の Rx が −11.8 dBm（Low Warning −9.9 未満）', '② 対処: SW1 側のコネクタを清掃 → Rx −3.0 dBm、CRC の増分 0'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(120, y + 70, 'switch', 'SW1', { sub: 'Te1/1/1' }) + dev(600, y + 70, 'l3', 'CORE1', { sub: 'Te1/0/5' }) + wire(154, y + 70, 566, y + 70, { c: 'k', w: 2 });
      s += side(560, y + 70, 160, y + 70, { off: -14, c: i ? 'g' : 'r', trim: [6, 6] }) + t(360, y + 46, i ? 'CORE1 → SW1 の向き: 損失が戻った' : 'CORE1 → SW1 の向きで損失が大きい', { size: 11.5, anchor: 'middle', fill: i ? C.green : C.red });
      s += table(20, y + 120, [150, 190, 170, 150], [['', 'CRC（60 秒の増分）', 'Rx パワー', '対向の output errors'], ['SW1 Te1/1/1', i ? '+0' : '1,200 → 1,560（+360）', i ? '−3.0 dBm' : '−11.8 dBm', '0（CORE1 側）']], { size: 11.5, rh: 28, hl: (r, c) => (r === 1 && (c === 1 || c === 2) ? (i ? 'g' : 'r') : null) });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '「ファイルコピーが遅い」を IF カウンタで調べる');
  })();

  lead('l1-counters', 'IF カウンタは、IF（インターフェース）が送受信したフレーム数と、エラー・破棄の数を、起動時（または clear 時）から数えた値です。SNMP でも IF-MIB（RFC 2863）の ifInErrors などとして読めます。', [
    'カウンタは累計です。時間を置いて 2 回読み、増分で判断します。', '自分の input errors（CRC）は、対向から自分への向きの問題です。両端を見ます。', 'CRC はケーブル・光・デュプレックス不一致、output drops は帯域の不足です。', '光のリンクの CRC は、<code>show interfaces transceiver</code> の Rx パワーと合わせて見ます。']);
  tag('l1-counters', 'base', 'IF のカウンタとは', 'l1-counters:1');
  tag('l1-counters', 'base', 'show interfaces の読みどころ', 'l1-counters:2');
  tag('l1-counters', 'mech', '処理の順番とカウンタ', 'l1-counters:3');
  tag('l1-counters', 'base', '累計ではなく増分で見る', 'l1-counters:4');
  tag('l1-counters', 'base', 'どちら向きの問題かを見分ける', 'l1-counters:5');
  after('l1-counters', 'カウンタの種類と原因', { h: 'output drops と帯域の不足', fig: outDrops, memo: 'l1-counters:6', body: {
    need: '10G で受けた通信を 1G のポートへ送るとき、短い時間に集中すると、出力キューに入りきらずに破棄されます。CRC と違い、ケーブルは正常です。',
    what: '出力 IF のキューに空きがないとき、スイッチはフレームを破棄して Total output drops を 1 増やします。',
    result: '5 分平均の利用率が低くても、ms 単位のバースト（マイクロバースト）で output drops が増えます。TCP は再送するので、利用者には「遅い」と見えます。',
    check: '<code>show interfaces Gi1/0/20</code> の Total output drops の増分と、5 minute output rate を見ます。増え続けるなら、帯域の増強か QoS のキューの調整を検討します。',
  } });
  after('l1-counters', 'どちら向きの問題かを見分ける', { h: '使用例: ファイルコピーが遅い', fig: useCnt, memo: 'l1-counters:7', body: {
    need: 'SW1 配下の利用者から「本社へのファイルコピーが遅い」と連絡がありました。SW1 と CORE1 は 10GBASE-SR で接続しています。',
    what: 'SW1 の Te1/1/1 で <code>show interfaces</code> を 60 秒間隔で 2 回取り、CRC の増分を見ます。両端の Rx パワーも見ます。',
    result: 'CRC が SW1 側だけで増え、SW1 の Rx パワーが Low Warning を下回っていたので、CORE1 → SW1 の向きの損失と判断しました。SW1 側のコネクタを清掃して直りました。',
    check: '清掃の前後で、それぞれ 60 秒間隔で 2 回読んで増分を取り、増分が 0 になったことと、Rx パワーが戻ったことを記録します。',
  } });
})();
