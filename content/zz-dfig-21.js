// 解説の図: content/21-lv1-gap.js の課題（スキルツリー Lv1 の空の節）
(function () {
  const { t, C, box, arrow, wire, term, termAt, termMark, table, num } = NW.K, { cmp, chain, node, ln, fl, tag } = NW.DF;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(([i, c0, c1, col]) => termMark(A, lines[i], i, c0, c1, null, { color: col })).join(''); };

  const FC = { r: C.red, g: C.green, b: C.blue, k: C.sub };
  // chain の i → j の矢印と、その上（右向き）・下（左向き）の文字
  const go2 = (c, y0, i, j, label, col = 'b') => c.go(i, j, { c: col }) + (label ? t((c.X[i] + c.X[j]) / 2, j > i ? y0 - 26 : y0 + 34, label, { size: 11, anchor: 'middle', fill: FC[col] }) : '');
  // chain の i と i+1 の間の線に、両端のポート名を置く
  const ports = (c, y0, i, a, b, col = C.sub) => t(c.X[i] + c.half[i] + 4, y0 - 6, a, { size: 10, fill: col }) + t(c.X[i + 1] - c.half[i + 1] - 4, y0 - 6, b, { size: 10, fill: col, anchor: 'end' });

  NW.setDebriefFigs({
    'cli-console-first-check': [{ fig: cmp('コンソールで入り、モードを切り替えて確認・設定・保存する', [
      { head: 'コンソール接続（IP を使わない）: 9600 bps・8 ビット・パリティなし・ストップ 1', tone: 'k', h: 150, draw: (x, y) => { const c = chain(x + 70, y + 56, 300, [['pc', '作業 PC'], ['switch', 'SW-OSK-01', '管理 IP なし']], { labels: ['コンソールケーブル'] });
        return c.s; },
        note: ['速度が合わないと、文字化けするか何も表示されません。', 'SSH は管理 IP と経路が要るので、初期設定の前は使えません。'] },
      { head: 'モード: > → enable → # → configure terminal → (config)#', tone: 'b', h: 170, draw: (x, y) => { const B = [['SW-OSK-01>', 'ユーザ EXEC'], ['SW-OSK-01#', '特権 EXEC（show・保存）'], ['SW-OSK-01(config)#', '設定']];
        let s = ''; B.forEach(([p, d], i) => { s += box(x + 20 + i * 150, y + 30, 136, 50, [p, d], { c: i === 1 ? 'b' : 'k', size: 11 }) + (i < 2 ? arrow(x + 158 + i * 150, y + 55, x + 168 + i * 150, y + 55, { c: 'k' }) : ''); });
        return s + t(x + 163, y + 104, 'enable', { size: 11, anchor: 'middle', fill: C.blue, mono: true }) + t(x + 313, y + 104, 'configure terminal', { size: 11, anchor: 'middle', fill: C.blue, mono: true }); },
        note: ['プロンプトの末尾で今のモードが分かります。', 'show interfaces status や保存は特権 EXEC で行います。'] },
      { head: '設定は running-config に入る。保存しないと再起動で消える', tone: 'g', h: 170, draw: (x, y) => cli(x + 20, y + 20, 440, ['#SW-OSK-01(config-if)#description OSK-PC-05', '#SW-OSK-01#copy running-config startup-config', 'Destination filename [startup-config]?', '[OK]'], [[1, 11, 45, C.green]]),
        note: ['copy running-config startup-config（または write memory）で保存します。', '確認: show running-config interface Gi1/0/5 に description の行が出ること。'] },
    ]) }],
    'cdp-diagram-check': [{ fig: cmp('show cdp neighbors の行と、構成図の行を 1 本ずつ照合する', [
      { head: '構成図の記載', tone: 'k', h: 150, draw: (x, y) => { const c = chain(x + 50, y + 60, 195, [['l3', 'DS1'], ['switch', 'SW-OSK-01'], ['l3', 'DS2']]);
        return c.s + ports(c, y + 60, 0, 'Gi1/0/12', 'Gi1/0/48') + ports(c, y + 60, 1, 'Gi1/0/47', 'Gi1/0/12'); },
        note: ['作業前に、このとおりにつながっているかを CDP で確かめます。'] },
      { head: 'CDP の結果: Gi1/0/47 の相手は DS2 の Gi1/0/11', tone: 'r', h: 150, draw: (x, y) => { const c = chain(x + 50, y + 60, 195, [['l3', 'DS1'], ['switch', 'SW-OSK-01'], ['l3', 'DS2']], { colors: ['g', 'r'] });
        return c.s + ports(c, y + 60, 0, 'Gi1/0/12', 'Gi1/0/48', C.green) + ports(c, y + 60, 1, 'Gi1/0/47', 'Gi1/0/11', C.red); },
        note: ['Device ID・Port ID が相手、Local Intrfce が自分です。', '!構成図と違うので、作業を止めて報告します（自分で挿し替えない）。'] },
    ]) }],
    'mask-and-network': [{ fig: cmp('端末はアドレスとマスクの AND で、宛先が自分のネットワークかを決める', [
      { head: 'PC-B の今の設定（/24）: 10.1.5.70 を同じネットワークと判断し、ARP で直接探す', tone: 'r', h: 200, draw: (x, y) => {
        let s = table(x + 20, y + 10, [120, 140, 170], [['', '第 4 オクテット', 'ネットワーク'], ['PC-B .45', '00101101', '10.1.5.0/24'], ['マスク /24', '00000000', ''], ['複合機 .70', '01000110', '10.1.5.0/24 の中']], { rh: 26, size: 11, mono: [1], hl: (i, j) => i === 3 && j === 2 ? 'r' : null });
        return s + t(x + 20, y + 140, '!→ GW に渡さず ARP → 応答なし → Destination host unreachable', { size: 11 }); },
        note: ['Reply from 10.1.5.45（自分）: Destination host unreachable は、自分が ARP に失敗したという意味です。', '本社のサーバは 10.1.5.0/24 の外なので、GW 経由で届きます。'] },
      { head: '修正後（/27 = 255.255.255.224）: 10.1.5.70 は別のネットワーク → GW 10.1.5.33 に渡す', tone: 'g', h: 200, draw: (x, y) => {
        let s = table(x + 20, y + 10, [120, 140, 170], [['', '第 4 オクテット', 'AND の結果'], ['PC-B .45', '00101101', '00100000 = 32'], ['マスク /27', '11100000', ''], ['複合機 .70', '01000110', '01000000 = 64']], { rh: 26, size: 11, mono: [1, 2], hl: (i, j) => (i === 1 || i === 3) && j === 2 ? 'g' : null });
        return s + t(x + 20, y + 140, '10.1.5.32/27 と 10.1.5.64/27 → 違うネットワーク → GW へ', { size: 11, fill: C.green }); },
        note: ['マスクの 1 の桁だけを残すのが AND です。', '確認: route print -4 の On-link の行が 10.1.5.32 / 255.255.255.224。'] },
    ]) }],
    'voice-vlan-seat-move': [{ fig: cmp('電話は CDP で音声 VLAN を受け取り、タグ付きで送る。PC はタグなしでデータ VLAN', [
      { head: 'Gi1/0/9（音声 VLAN なし）: 電話も VLAN 10 に入り、音声用のアドレスを取れない', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 50, y + 60, 200, [['switch', 'SW-OSK-01', '!Voice VLAN: none'], ['phone', 'IP 電話', 'PoE 6.3 W'], ['pc', 'PC']]);
        return c.s + go2(c, y + 60, 1, 0, '電話 VLAN 10', 'r') + go2(c, y + 60, 2, 1, 'PC VLAN 10', 'g'); },
        note: ['給電（Oper on）と CDP（Capability P）は正常です。', '!電話は音声 VLAN を知らされず、DHCP で止まります。'] },
      { head: '修正: switchport voice vlan 20 → 電話の MAC が VLAN 20 にも出る', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 50, y + 60, 200, [['switch', 'SW-OSK-01', 'Voice VLAN: 20'], ['phone', 'IP 電話'], ['pc', 'PC']]);
        return c.s + go2(c, y + 60, 1, 0, '電話 VLAN 20', 'g') + go2(c, y + 60, 2, 1, 'PC VLAN 10', 'g'); },
        note: ['確認: show mac address-table interface Gi1/0/9 で、電話の MAC 00eb.d5a1.b2c3 が VLAN 20 に出ること。'] },
    ]) }],
    'address-kind-triage': [{ fig: cmp('アドレスの範囲で、まず疑う場所が決まる', [
      { head: '3 件の振り分け', tone: 'k', h: 200, draw: (x, y) => table(x + 20, y + 10, [100, 140, 190], [['機器', 'アドレス', '種類'], ['PC-11', '169.254.37.120', 'APIPA（RFC 3927）'], ['PC-22', '192.168.1.23', 'プライベート（設計外）'], ['BR-RT05', '100.67.12.34', '共有アドレス（RFC 6598）']], { rh: 30, size: 11, mono: [1] }),
        note: ['PC-11: DHCP の応答がない → VLAN・リレー・DHCP サーバ。', 'PC-22: 社内の 10.0.0.0/8 ではない → 社外の機器が DHCP を配っている。', 'BR-RT05: CGN の内側 → 外から始まる通信は届かない。'] },
      { head: 'PC-22: 床のジャックの先の持ち込みルータからアドレスを受け取っている', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 60, 180, [['switch', '5F スイッチ'], ['router', '持ち込みルータ', '!192.168.1.1'], ['pc', 'PC-22', '192.168.1.23']]);
        return c.s + go2(c, y + 60, 1, 2, 'DHCP Offer', 'r'); },
        note: ['スイッチのそのポートに、複数の MAC が見えるかも確かめます（show mac address-table interface）。'] },
    ]) }],
    'pc-static-dns': [{ fig: cmp('名前で開けず IP で開けるなら、問い合わせている DNS サーバを見る', [
      { head: '今: DNS サーバが手で 8.8.8.8 → 社内の名前を知らない', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 70, y + 60, 320, [['pc', 'PC-HR03'], ['cloud', 'dns.google', '8.8.8.8']]);
        return c.s + go2(c, y + 60, 0, 1, 'kintai.corp.example.jp は？', 'b') + go2(c, y + 60, 1, 0, 'Non-existent domain', 'r'); },
        note: ['nslookup の Server 行が dns.google です。', 'DHCP Enabled: Yes でも、DNS だけ手で設定できます。'] },
      { head: '修正: DNS を DHCP から受け取る → 10.0.0.53 が 10.0.20.15 を返す', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 70, y + 60, 320, [['pc', 'PC-HR03'], ['server', 'DNS', '10.0.0.53']]);
        return c.s + go2(c, y + 60, 0, 1, 'kintai.corp.example.jp は？', 'b') + go2(c, y + 60, 1, 0, '10.0.20.15', 'g'); },
        note: ['netsh interface ipv4 set dnsservers name="Ethernet" source=dhcp', '確認: ipconfig /all の DNS Servers が 10.0.0.53 / 10.0.0.54。'] },
    ]) }],
    'svi-vlan-not-created': [{ fig: cmp('SVI は、VLAN があり、その VLAN の up のポートがあるときに up になる', [
      { head: '今: VLAN 30 がない → Gi1/0/21 は Inactive → Vlan30 は down / down', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 80, y + 60, 280, [['pc', 'PC-30', '10.1.30.21'], ['l3', 'L3SW1', '!Vlan30 down / down']], { labels: ['Gi1/0/21（Inactive）'], colors: ['r'], dash: [true] });
        return c.s + tag(x + 360, y + 130, 'show vlan brief に 30 なし', 'r', { anchor: 'middle' }); },
        note: ['switchport access vlan 30 を入れても、VLAN 30 そのものがないとポートは使えません。', 'administratively down（shutdown）ではありません。'] },
      { head: '修正: vlan 30 → ポートが VLAN 30 で使える → Vlan30 up / up', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 80, y + 60, 280, [['pc', 'PC-30', '10.1.30.21'], ['l3', 'L3SW1', 'Vlan30 up / up']]);
        return c.s + go2(c, y + 60, 0, 1, 'ping 10.1.30.1', 'g') + t((c.X[0] + c.X[1]) / 2, y + 78, 'Gi1/0/21（VLAN 30）', { size: 11, anchor: 'middle', fill: C.sub }); },
        note: ['確認: show ip interface brief の Vlan30、PC-30 から GW への ping。'] },
    ]) }],
    'tcp-port-two-servers': [{ fig: cmp('ping が通っても、TCP のポートに接続できるとは限らない', [
      { head: 'WEB-A: 443 で待ち受けていない → SYN に RST が返り、すぐ失敗', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 80, y + 60, 300, [['pc', 'PC-25'], ['server', 'WEB-A', '!:443 LISTEN なし']]);
        return c.s + go2(c, y + 60, 0, 1, 'SYN（宛先 443）', 'b') + go2(c, y + 60, 1, 0, 'RST', 'r'); },
        note: ['サーバの ss -lnt に :443 がありません。Web のサービスが止まっています。', '連絡先: サーバ担当。'] },
      { head: 'WEB-B: FW01 が Deny → 何も返らず、再送して時間切れ', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 50, y + 60, 180, [['pc', 'PC-25'], ['fw', 'FW01', '!Deny 443'], ['server', 'WEB-B', ':443 LISTEN']]);
        return c.s + c.go(0, 1, { c: 'b', ng: true, trim: [4, 30] }) + t((c.X[0] + c.X[1]) / 2, y + 34, 'SYN（宛先 443）', { size: 11, anchor: 'middle', fill: C.blue }); },
        note: ['FW01 のログ: Deny tcp src inside:192.168.10.25 dst dmz:10.0.10.22/443 by access-group "inside_in"。', '連絡先: FW 担当（ログを添付）。'] },
    ]) }],
    'traceroute-loop-report': [{ fig: cmp('2 台が互いに相手へ送る経路だと、TTL が 0 になるまで行き来する', [
      { head: 'BR-R1 はデフォルトルートで HQ-R1 へ、HQ-R1 は 10.0.80.0/24 を BR-R1 へ送り返す', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 60, y + 70, 190, [['pc', 'PC-OSK'], ['router', 'BR-R1', '172.16.0.1'], ['router', 'HQ-R1', '172.16.0.2']]);
        return c.s + go2(c, y + 70, 1, 2, 'BR-R1: 0.0.0.0/0 → .2', 'r') + go2(c, y + 70, 2, 1, 'HQ-R1: 10.0.80.0/24 → .1', 'r'); },
        note: ['tracert に 172.16.0.1 と 172.16.0.2 が交互に出ます。', 'ping は TTL が 0 になったところで HQ-R1 が Time Exceeded を返します（TTL expired in transit）。'] },
      { head: '正しいネクストホップ: HQ-R1 から CORE（10.0.1.2）へ', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 60, 190, [['router', 'BR-R1'], ['router', 'HQ-R1'], ['l3', 'CORE', '10.0.1.2']]);
        return c.s + go2(c, y + 60, 0, 1, '0.0.0.0/0', 'g') + go2(c, y + 60, 1, 2, '10.0.80.0/24 → 10.0.1.2', 'g'); },
        note: ['既存の 10.0.20.0/24 はネクストホップ 10.0.1.2 なので届いています。', '変更は経路の担当者に、出力を添えて依頼します。'] },
    ]) }],
    'param-sheet-verify': [{ fig: cmp('項目ごとに、シートの値と show の値を並べて照合する', [
      { head: '照合の結果: 不一致は 2 項目', tone: 'k', h: 220, draw: (x, y) => table(x + 20, y + 10, [110, 160, 170], [['項目', 'シート', '実機（show）'], ['Gi1/0/5', 'VLAN 10・voice 20', 'VLAN 10・voice 20'], ['Gi1/0/7', 'VLAN 10・voice 20', 'VLAN 20・voice なし'], ['Gi1/0/48', '許可 10,20,99', '許可 10,20']], { rh: 32, size: 11, hl: (i, j) => i >= 2 && j === 2 ? 'r' : i === 1 && j === 2 ? 'g' : null }),
        note: ['Gi1/0/7: show interfaces Gi1/0/7 switchport の Access Mode VLAN と Voice VLAN。', 'Gi1/0/48: show interfaces trunk の Vlans allowed on trunk。', '照合の担当は直さずに、項目・シートの値・実機の値を並べて報告します。'] },
    ]) }],
  });
})();
