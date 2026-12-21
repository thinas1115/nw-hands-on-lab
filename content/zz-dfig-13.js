// 解説の図: content/zz-debrief-13.js の課題（測定・キャプチャ）
(function () {
  const { t, C, box, arrow, wire, zone, ng, ok, num, table, seq, steps } = NW.K, K = NW.K, { cmp, chain, node, ln, fl, mark, at, tag } = NW.DF;
  // 横棒。rows = [[名前, 値, 色, 右の文字]]
  const hbars = (x, y, rows, scale, o = {}) => rows.map(([n, v, c, r], i) => { const yy = y + i * (o.gap || 34), lw = o.lw || 120;
    return t(x, yy + 15, n, { size: 11 }) + box(x + lw, yy, Math.max(2, v * scale), 22, '', { c, r: 0 }) + t(x + lw + Math.max(2, v * scale) + 6, yy + 15, r, { size: 11, fill: c === 'r' ? C.red : C.ink, bold: true }); }).join('');

  // 重複 IP の構成
  const dup = (x, y, fixed) => {
    const core = node(x + 240, y + 40, 'l3', 'CORE-SW01', { sub: fixed ? 'ARP: .101 → PC、.25 → 複合機' : '!ARP .25 の MAC が入れ替わる' }), acc = node(x + 240, y + 150, 'switch', 'ACC-SW03'),
      pc = node(x + 90, y + 250, 'pc', 'PC-ACC12', { sub: fixed ? '10.30.0.101（DHCP）' : '!10.30.0.25（DHCP）' }), mfp = node(x + 390, y + 250, 'server', 'MFP-3F', { sub: fixed ? '10.30.0.25（固定）' : '!10.30.0.25（固定）' });
    let s = core.s + acc.s + pc.s + mfp.s + ln(core, acc) + ln(acc, pc, { label: 'Gi0/12', along: true }) + ln(acc, mfp, { label: 'Gi0/20', along: true });
    if (!fixed) s += fl(pc, acc, { c: 'r', label: '3c:52:82:4a:11:07', off: 16, loff: -16 }) + fl(mfp, acc, { c: 'r', label: '00:80:92:5c:33:a1', off: -16, loff: -16 });
    return s;
  };

  // トンネル経由の 5 台
  const mtu = (x, y, o = {}) => chain(x + 35, y + 60, 130, [['router', 'BR-RT09', o.br || 'Tunnel0 1400'], ['router', 'HQ-VPN', '10.0.254.1'], ['fw', 'FW-HQ', o.fw], ['server', 'FILE-SRV02']], { labels: ['IPsec'] });

  NW.setDebriefFigs({
    'iperf-wan-acceptance': [{ fig: cmp('TCP 1 本の速度の上限は ウィンドウ ÷ RTT。回線の太さではなく、ウィンドウと遅延で決まることがある', [
      { head: 'TCP は 1 往復（RTT 18ms）の間に 1 ウィンドウ分しか送れない', tone: 'k', h: 230, draw: (x, y) => seq([['TEST-BR05', x + 80], ['SRV-PERF', x + 400]], [
        ['TEST-BR05', 'SRV-PERF', 'データ 64KB（ウィンドウ分）', 'b'],
        ['TEST-BR05', 'TEST-BR05', '→ ACK を待つ（送れない）', 'r'],
        ['SRV-PERF', 'TEST-BR05', 'ACK（18ms 後）', 'g'],
        ['TEST-BR05', 'SRV-PERF', '次の 64KB', 'b'],
      ], { y: y + 10, gap: 36 }),
        note: ['64KB 固定: 65,536 × 8 = 524,288bit ÷ 0.018s ≒ 29.1Mbps。「Windows のコピーで 25M」も同じ原因です。', '100M を 1 本で使い切るのに必要なウィンドウ（帯域遅延積 BDP）= 100Mbps × 0.018s = 1,800,000bit = 225KB。'] },
      { head: '測り方ごとの結果: 回線の上限を見るには、測り方が先に頭打ちしないこと', tone: 'k', h: 220, draw: (x, y) => hbars(x + 20, y + 14, [['TCP 1 本 64KB', 28, 'a', '約 28M（ウィンドウ ÷ RTT）'], ['TCP 並列 8 本', 95, 'g', '約 95M（回線で頭打ち）'], ['UDP 95M', 95, 'g', '損失 0% → 合格'], ['UDP 120M', 96, 'r', '約 96M 着、損失 20%']], 2.2, { gap: 40 }),
        note: ['iperf3 -c 10.0.0.60 -P 8（並列）、-u -b 95M（UDP）、-R（逆方向）。', 'UDP は指定したレートで送り続けるので、回線を超えた分は捨てられます: (120 − 96) ÷ 120 = 20%。', '合格基準は「契約の 90〜95% で損失 0%」。超過時の挙動は参考として記録します。'] },
      { head: '受け入れ試験の手順', tone: 'g', h: 300, draw: (x, y) => steps([
        [1, 'ping で RTT と損失の基準値', '本社まで約 18ms'],
        [2, 'TCP 1 本で上り・下り（-R）', '上りと下りは別々に問題が出ることがある'],
        [3, 'TCP 並列で上り・下り', '回線の上限まで出るか'],
        [4, 'UDP で契約の 90〜95%', '損失 0% か'],
      ], { x: x + 20, w: 440, y: y + 14, gap: 66 }),
        note: ['iperf3 で回線の上限まで出ることを確認できれば、回線は正常です。', '拠点への説明: コピーは TCP 1 本なのでウィンドウ ÷ RTT で頭打ちする。コピーの並列化やウィンドウ設定を見直す。'] },
    ]) }],
    'capture-arp-duplicate-ip': [{ fig: cmp('IP が重複すると同じ IP に 2 つの MAC が ARP で応答し、GW の ARP テーブルが後から来た方で上書きされる', [
      { head: '今回: DHCP が複合機の固定 IP .25 を PC-ACC12 に払い出した', tone: 'r', h: 340, draw: (x, y) => dup(x, y, false),
        note: ['GW が .25 を引き直すたびに、応答した MAC で上書きされ、通信先が 2 台の間で入れ替わります。PC も複合機も「時々つながらない」状態になります。', '確認: CORE-SW01 で show ip arp 10.30.0.25 を繰り返すと MAC が変わる、ログの DUPADDR、show ip dhcp binding で .25 が PC に割り当て済み。'] },
      { head: 'キャプチャ（PC-ACC12 の NIC）: Gratuitous ARP に別の MAC が応答', tone: 'r', h: 200, draw: (x, y) => seq([['PC-ACC12', x + 70], ['MFP-3F', x + 410]], [
        ['PC-ACC12', 'PC-ACC12', 'DHCP ACK で 10.30.0.25 を取得', 'k'],
        ['PC-ACC12', 'MFP-3F', 'ARP（ブロードキャスト）: 10.30.0.25 は誰？', 'b'],
        ['MFP-3F', 'PC-ACC12', 'ARP 応答: .25 は 00:80:92:5c:33:a1', 'r'],
      ], { y: y + 10, gap: 40 }),
        note: ['本来は応答が無いはずの問い合わせです。', 'Wireshark は「duplicate use of 10.30.0.25 detected!」と表示します。', 'MAC の先頭 3 バイト（OUI）00:80:92 から、複合機のメーカーと分かります。'] },
      { head: '原因と修正: 除外範囲が .1〜.9 だけで、固定 IP の .25 が配布範囲に入っていた', tone: 'g', h: 200, draw: (x, y) => { const px = n => x + 20 + n * 1.72; let s = '';
        [[1, 9, '除外 .1-.9', 'w'], [10, 99, '追加の除外 .10-.99（固定 IP 用）', 'g'], [100, 254, '配布 .100-.254', 'k']].forEach(([a, b, l, c], i) => { s += box(px(a), y + 30, px(b + 1) - px(a), 30, '', { c, r: 0 }) + t((px(a) + px(b + 1)) / 2, y + 84 + (i === 0 ? 16 : 0), l, { size: 11, anchor: 'middle' }); });
        return s + wire(px(25.5), y + 24, px(25.5), y + 66, { c: 'r', w: 2 }) + t(px(25.5), y + 18, '.25 複合機', { size: 11, anchor: 'middle', fill: C.red }) + t(x + 20, y + 150, 'ip dhcp excluded-address 10.30.0.10 10.30.0.99', { size: 11, fill: C.green, bold: true }); },
        note: ['複合機の電源が切れている間に払い出したので、DHCP サーバの事前確認（ping）もすり抜けました。', '除外範囲を足しても既存のリースは残るので、PC で ipconfig /release → /renew（または clear ip dhcp binding 10.30.0.25）。'] },
    ]) }],
    'capture-ospf-hello': [{ fig: cmp('Hello の Hello / Dead 間隔・エリア・マスクなどが一致しないと、受け取った側は捨てる', [
      { head: '今回: BR-RT07 の Hello が 5 / Dead 20。双方の Hello は届いているが、互いに捨てる', tone: 'r', h: 240, draw: (x, y) => seq([['HQ-RT02', x + 80], ['BR-RT07', x + 400]], [
        ['HQ-RT02', 'HQ-RT02', '224.0.0.5 へ Hello を送る', 'k'],
        ['HQ-RT02', 'BR-RT07', 'Hello 10 / Dead 40、Active Neighbor なし', 'b', { x: true }],
        ['BR-RT07', 'HQ-RT02', 'Hello 5 / Dead 20、Active Neighbor なし', 'b', { x: true }],
        ['BR-RT07', 'HQ-RT02', '（5 秒ごとに繰り返す）', 'b', { x: true, dash: true }],
      ], { y: y + 10, gap: 40 }),
        note: ['相手の Router ID が Active Neighbor 欄に載らないので、Init にも進まず DBD（msg type 2）も出ません。', 'Hello が双方から届いているので、L1/L2・IP・マルチキャスト（224.0.0.5）は通っています。', '確認: キャプチャのフィルタ ospf → Hello Packet の Hello Interval と Router Dead Interval。'] },
      { head: 'Hello の中身を並べて比べる', tone: 'k', h: 210, draw: (x, y) => table(x + 20, y + 10, [150, 130, 130], [['Hello の項目', 'HQ-RT02', 'BR-RT07'], ['Hello Interval', '10', '5'], ['Router Dead Interval', '40', '20'], ['Area ID', '0', '0'], ['Network Mask', '255.255.255.252', '255.255.255.252'], ['Active Neighbor', 'なし', 'なし']], { rh: 28, size: 11, hl: (i, j) => (i === 1 || i === 2) && j ? 'r' : null }),
        note: ['赤の行が不一致です。'] },
      { head: '修正: BR-RT07 の Gi0/0 に ip ospf hello-interval 10 / dead-interval 40', tone: 'g', h: 230, draw: (x, y) => seq([['HQ-RT02', x + 80], ['BR-RT07', x + 400]], [
        ['BR-RT07', 'HQ-RT02', 'Hello 10 / 40', 'g'],
        ['HQ-RT02', 'BR-RT07', 'Hello 10 / 40、Active Neighbor: BR-RT07', 'g'],
        ['HQ-RT02', 'BR-RT07', 'DBD → LSR / LSU', 'b'],
        ['HQ-RT02', 'HQ-RT02', '→ FULL', 'g'],
      ], { y: y + 10, gap: 38 }),
        note: ['本社側を拠点に合わせると、本社につながる他拠点との設定がばらばらになるので、拠点側を直します。', '確認: HQ-RT02 の show ip ospf neighbor で FULL。'] },
    ]) }],
    'capture-tcp-mtu-blackhole': [{ fig: cmp('トンネルの IP MTU は 1500 より小さい。PMTUD の ICMP を FW が捨てると、大きいパケットだけが届かない', [
      { head: '今回: サーバの 1500 バイト（DF 付き）がトンネル入口で捨てられ、ICMP 3/4 は FW-HQ で止まる', tone: 'r', h: 230, draw: (x, y) => { const c = mtu(x, y, { fw: '!ICMP を deny' });
        return c.s + c.go(3, 2, { c: 'b', label: '1500 DF' }) + c.go(2, 1, { c: 'b' }) + c.go(1, 0, { c: 'r', ng: true, trim: [8, 30] }) + c.go(1, 2, { c: 'a', ng: true, trim: [8, 30] }) + t(c.X[1] + 10, y + 140, 'ICMP 3/4（MTU 1400）→ FW で破棄', { size: 11, fill: C.amber }) + t(x + 20, y + 180, '1400 以下のパケットは通るので「一覧は出るがダウンロードが止まる」', { size: 11, fill: C.sub }); },
        note: ['HQ-VPN は DF 付きの 1500 をトンネル（1400）に入れられないので捨て、ICMP Fragmentation Needed（type 3 code 4、MTU 1400）を送信元へ返します。', '先週の整理で FW-HQ がこの ICMP を拒否するようになり、サーバは理由が分からないまま同じサイズで再送を続けます（PMTU ブラックホール）。', '確認: PC のキャプチャで 3 ウェイハンドシェイクは成功、SYN の MSS は双方 1460、サーバの再送が続く。'] },
      { head: 'パケットの大きさとトンネル IP MTU 1400', tone: 'k', h: 230, draw: (x, y) => { const sc = 0.22; let s = '';
        [['MSS 1460', 1500, 'r', 'TCP 1460 + IP 20 + TCP ヘッダ 20 = 1500 → 入らない'], ['MSS 1360', 1400, 'g', '1360 + 40 = 1400 → 入る'], ['ping -s 1372', 1400, 'g', '1372 + ICMP 8 + IP 20 = 1400 → 入る']].forEach(([n, v, c, r], i) => { const yy = y + 20 + i * 50; s += t(x + 20, yy + 15, n, { size: 11 }) + box(x + 110, yy, v * sc, 20, '', { c, r: 0 }) + t(x + 110, yy + 36, r, { size: 11, fill: c === 'r' ? C.red : C.ink }); });
        return s + wire(x + 110 + 1400 * sc, y + 10, x + 110 + 1400 * sc, y + 44, { c: 'b', dash: true }) + wire(x + 110 + 1400 * sc, y + 64, x + 110 + 1400 * sc, y + 94, { c: 'b', dash: true }) + t(x + 110 + 1400 * sc + 4, y + 8, 'IP MTU 1400', { size: 11, fill: C.blue }); },
        note: ['ping -M do（DF 付き）で 1372 と 1472 を送ると、通る大きさの境目を確かめられます。'] },
      { head: '修正: BR-RT09 の Tunnel0 に ip tcp adjust-mss 1360（SYN の MSS を書き換える）', tone: 'g', h: 200, draw: (x, y) => seq([['PC-BR09', x + 60], ['BR-RT09', x + 240], ['FILE-SRV02', x + 420]], [
        ['PC-BR09', 'BR-RT09', 'SYN MSS 1460', 'b'],
        ['BR-RT09', 'FILE-SRV02', 'SYN MSS 1360（書き換え）', 'g'],
        ['FILE-SRV02', 'BR-RT09', 'SYN-ACK MSS 1460', 'b'],
        ['BR-RT09', 'PC-BR09', 'SYN-ACK MSS 1360', 'g'],
      ], { y: y + 10, gap: 34 }),
        note: ['1360 = 1400 − IP 20 − TCP 20。両端が最初から 1400 以下で送るので、ICMP に頼りません。', 'あわせて FW-HQ で ICMP unreachable（少なくとも type 3 code 4）の許可を戻し、全拠点のトンネルで adjust-mss を標準設定にします。'] },
    ]) }],
    'rfc2544-router-throughput': [{ fig: cmp('小さいフレームは 1 秒あたりの処理数（pps）の上限に、大きいフレームは回線の帯域の上限に先に当たる', [
      { head: 'フレーム長ごとの pps: 1G の理論値と、この機器の上限 300,000 pps', tone: 'k', h: 230, draw: (x, y) => { const sc = 280 / 1488095; let s = '';
        [[64, 1488095], [256, 452898], [512, 234962], [1518, 81274]].forEach(([f, p], i) => { const yy = y + 20 + i * 40, m = Math.min(p, 300000);
          s += t(x + 20, yy + 15, `${f}B`, { size: 11 }) + box(x + 70, yy, p * sc, 22, '', { c: 'w', r: 0 }) + box(x + 70, yy, m * sc, 22, '', { c: p > 300000 ? 'r' : 'g', r: 0 }) + t(x + 76 + Math.max(p, 300000) * sc, yy + 15, p > 300000 ? `理論 ${p.toLocaleString()} → 300,000 で頭打ち` : `${p.toLocaleString()}（ワイヤーレート）`, { size: 10, fill: p > 300000 ? C.red : C.ink }); });
        return s + wire(x + 70 + 300000 * sc, y + 10, x + 70 + 300000 * sc, y + 176, { c: 'b', dash: true }) + t(x + 70 + 300000 * sc, y + 192, '機器の上限 30 万 pps', { size: 11, anchor: 'middle', fill: C.blue }); },
        note: ['1G の理論最大 pps = 10^9 ÷ ((フレーム長 + 20) × 8)。20 はプリアンブル 8 + フレーム間ギャップ 12。', '1 パケットの処理の手間は大きさにあまり関係しないので、小さいフレームほど pps の上限に先に当たります。', '境目: 10^9 ÷ 8 ÷ 300,000 − 20 ≒ 397 バイト以上でワイヤーレート。'] },
      { head: 'bps に直すと: 64B は 153.6Mbps、1518B は約 987Mbps', tone: 'k', h: 170, draw: (x, y) => table(x + 20, y + 10, [80, 110, 120, 130], [['フレーム長', '転送 pps', '転送 Mbps（L2）', '決まる要因'], ['64B', '300,000', '153.6', 'pps の上限'], ['256B', '300,000', '614.4', 'pps の上限'], ['512B', '234,962', 'ワイヤーレート', '回線の帯域'], ['1518B', '81,274', '約 987', '回線の帯域']], { rh: 26, size: 11 }),
        note: ['300,000 × 64 × 8 = 153.6Mbps。', '64 バイトでワイヤーレートが出ないのは一般的で、要件に無ければそれだけで不合格にはしません。'] },
      { head: '要件で判定: IMIX（平均 353.8 バイト）700Mbps は約 25 万 pps で上限内 → 損失 0%', tone: 'g', h: 170, draw: (x, y) => hbars(x + 20, y + 14, [['IMIX 700M', 247000, 'g', '約 247,000 pps'], ['IMIX 900M', 318000, 'r', '約 32 万 pps → 損失'], ['音声 300 通話', 30000, 'g', '30,000 pps（上限の 1 割）']], 0.0006, { gap: 36, lw: 96 }),
        note: ['IMIX の最大 ≒ 300,000 × 353.8 × 8 ≒ 849Mbps なので、要件の 600Mbps は満たせる見込みです。', 'FW・暗号化を無効にした条件の値なので、本番の設定で再試験します。'] },
    ]) }],
  });
})();
