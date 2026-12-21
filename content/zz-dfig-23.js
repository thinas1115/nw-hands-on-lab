// 解説の図: content/23-lv2-gap.js の課題（スキルツリー Lv2 の空の節）
(function () {
  const { t, C, box, arrow, line, pkt } = NW.K, { cmp, chain, tag } = NW.DF;
  const FC = { r: C.red, g: C.green, b: C.blue, k: C.sub };
  // chain の i → j の矢印と、その上（右向き）・下（左向き）の文字
  const go2 = (c, y0, i, j, label, col = 'b', o = {}) => c.go(i, j, Object.assign({ c: col }, o)) + (label ? t((c.X[i] + c.X[j]) / 2, j > i ? y0 - 26 : y0 + 34, label, { size: 11, anchor: 'middle', fill: FC[col] }) : '');
  // 横に並ぶ手順の箱。st = 'ok' | 'ng' | 'k'
  const stepsRow = (x, y, items) => items.map(([a, b, st], i) => box(x + i * 112, y, 100, 46, b ? [a, b] : [a], { c: st === 'ng' ? 'r' : st === 'ok' ? 'g' : 'k', size: 11 }) + (i < items.length - 1 ? arrow(x + 101 + i * 112, y + 23, x + 111 + i * 112, y + 23, { c: 'k' }) : '')).join('');

  NW.setDebriefFigs({
    'kitting-ssh-gateway': [{ fig: cmp('本社から SSH で入るには、届くこと（ゲートウェイ）と SSH が動くこと（鍵）の両方が要る', [
      { head: '今: ゲートウェイがなく、RSA 鍵もない', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 50, y + 80, 190, [['pc', '作業 PC', '10.9.0.20'], ['router', 'BR-R14', '192.0.2.1'], ['switch', 'SW-BR14-01', '!SSH Disabled']]);
        return c.s + go2(c, y + 80, 0, 2, 'TCP 22（SYN）', 'b') + c.go(2, 1, { c: 'r', ng: true, trim: [4, 60], off: -16 }) + t((c.X[1] + c.X[2]) / 2, y + 118, '応答の送り先がない', { size: 11, anchor: 'middle', fill: C.red }); },
        note: ['show ip route: Default gateway is not set。10.9.0.20 は別のネットワークなので応答を返せません。', 'show ip ssh: SSH Disabled。ドメイン名がないので RSA 鍵を作れていません。'] },
      { head: '修正: ドメイン名 → RSA 鍵 → ゲートウェイ', tone: 'g', h: 150, draw: (x, y) => stepsRow(x + 20, y + 30, [['ip domain name', 'example.jp', 'ok'], ['crypto key', 'generate rsa', 'ok'], ['ip default-', 'gateway', 'ok'], ['保存', 'write memory', 'k']]),
        note: ['show ip ssh: SSH Enabled - version 2.0。', 'Test-NetConnection: PingSucceeded True、TcpTestSucceeded True。'] },
    ]) }],
    'pppoe-dialer-pool': [{ fig: cmp('物理 IF と Dialer は、dial-pool の番号で結ばれて PPPoE を始める', [
      { head: '今: Gi0/0/0 がプール 1 に入っていない → PADI を送らない', tone: 'r', h: 180, draw: (x, y) => {
        let s = box(x + 20, y + 20, 160, 56, ['Gi0/0/0（ONU 側）', '!pppoe-client なし'], { c: 'r', size: 11 }) + box(x + 250, y + 20, 180, 56, ['Dialer1', 'dialer pool 1'], { c: 'k', size: 11 });
        s += t(x + 215, y + 52, '✕', { size: 16, bold: true, fill: C.red, anchor: 'middle' });
        s += t(x + 20, y + 110, 'show ip interface brief: Gi0/0/0 up / up、Dialer1 unassigned', { size: 11, fill: C.sub });
        return s; },
        note: ['ONU とのリンクは上がっています（Gi0/0/0 up / up）。', 'Dialer1 は相手がいなくても up に見えます（spoofing）。', '!前の機種の Gi0/0 の設定が、新しい IF 名に書き換えられていませんでした。'] },
      { head: '修正後: PPPoE のセッション → CHAP → IPCP で 203.0.113.16', tone: 'g', h: 160, draw: (x, y) => stepsRow(x + 10, y + 30, [['Gi0/0/0', 'dial-pool 1', 'ok'], ['PADI〜PADS', 'セッション', 'ok'], ['CHAP', 'ISP の認証', 'ok'], ['IPCP', '203.0.113.16', 'ok']]),
        note: ['interface Gi0/0/0 に pppoe enable group global と pppoe-client dial-pool-number 1。', 'Virtual-Access2 がセッションの PPP の IF です。'] },
    ]) }],
    'pppoe-mss-blackhole': [{ fig: cmp('MSS 1460 のままだと、サーバのデータ（1500 バイト）が PPPoE の区間（1454）を通れない', [
      { head: '今: SYN-ACK の MSS 1460 → 1500 バイトのデータが途中で捨てられる', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 40, y + 80, 200, [['pc', 'PC-17'], ['router', 'BR-R17', 'Dialer1 MTU 1454'], ['server', 'サーバ', '203.0.113.80']], { labels: ['', ''] });
        return c.s + go2(c, y + 80, 0, 2, 'SYN（MSS 1460）', 'b') + c.go(2, 1, { c: 'r', ng: true, off: -16, trim: [4, 30] }) + t((c.X[1] + c.X[2]) / 2, y + 118, 'データ 1500 バイト', { size: 11, anchor: 'middle', fill: C.red }); },
        note: ['ACK や小さいページは 1454 以下なので通ります。', 'ICMP Type 3 Code 4 がサーバに届かないので、サーバは大きいまま再送を続けます（PMTU ブラックホール）。'] },
      { head: '修正後: BR-R17 が SYN と SYN-ACK の MSS を 1414 に書き換える', tone: 'g', h: 220, draw: (x, y) => { const c = chain(x + 40, y + 80, 200, [['pc', 'PC-17'], ['router', 'BR-R17', 'adjust-mss 1414'], ['server', 'サーバ']]);
        return c.s + go2(c, y + 80, 1, 2, 'SYN（MSS 1414）', 'g') + go2(c, y + 80, 1, 0, 'SYN-ACK（MSS 1414）', 'g') + pkt(x + 30, y + 146, [['IP 20', 50, 'k'], ['TCP 20', 50, 'k'], ['データ 1414', 220, 'g']]) + t(x + 360, y + 166, '= 1454', { size: 11, fill: C.green, bold: true }); },
        note: ['1414 = 1454 − 40（IP 20 + TCP 20）。', '両端が 1414 以下で送るので、IP パケットは 1454 に収まります。'] },
    ]) }],
    'ipvpn-ce-advertise': [{ fig: cmp('CE が PE に渡していない経路は、キャリアの網を通って他の拠点に届かない', [
      { head: '今: HQ-CE1 が 10.0.50.0/24 を広告していない', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 40, y + 80, 190, [['router', 'HQ-CE1', '10.0.50.0/24 あり'], ['cloud', 'IP-VPN'], ['router', 'BR12-CE', '!経路なし']]);
        return c.s + go2(c, y + 80, 0, 1, '10.0.0.0・10.0.10.0・10.0.20.0', 'b') + tag(x + 10, y + 148, 'network 10.0.50.0 なし', 'r'); },
        note: ['PE とは Established、HQ-CE1 は 10.0.50.0/24 を OSPF で知っています。', 'advertised-routes は 3 つだけです。', '!BR12-CE は Destination net unreachable を返します。'] },
      { head: '修正後: network 10.0.50.0 mask 255.255.255.0 → BR12-CE まで届く', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 40, y + 80, 190, [['router', 'HQ-CE1'], ['cloud', 'IP-VPN'], ['router', 'BR12-CE', 'B 10.0.50.0/24']]);
        return c.s + go2(c, y + 80, 0, 2, '10.0.50.0/24 を広告', 'g'); },
        note: ['BR12-CE: Known via "bgp 65012"、AS Hops 2（64512 と 65001）。', 'network 文は、同じマスクの経路が経路表にあるときに広告します。'] },
    ]) }],
    'vti-recursive-routing': [{ fig: cmp('トンネルの宛先への経路がトンネル自身を向くと、トンネルが落ちて上がるを繰り返す', [
      { head: '今: 203.0.113.0/24 を Tunnel1 の上の OSPF で学習 → 宛先 203.0.113.1 が Tunnel1 へ', tone: 'r', h: 220, draw: (x, y) => stepsRow(x + 10, y + 30, [['Tunnel1 up', 'OSPF FULL', 'k'], ['203.0.113.0/24', 'via Tunnel1', 'ng'], ['RECURDOWN', 'Tunnel1 down', 'ng'], ['経路が消え', 'また up', 'k']]) + line(x + 396, y + 78, x + 60, y + 80, { c: 'k', via: [[x + 396, y + 120], [x + 60, y + 120]] }) + t(x + 228, y + 140, '数十秒おきに繰り返す', { size: 11, anchor: 'middle', fill: C.sub }),
        note: ['/24 はデフォルトルート（/0）より長いので、外側の宛先への経路に選ばれます。', '!包んだパケットをまたトンネルに入れることになり、ルータがトンネルを止めます。'] },
      { head: '修正後: 203.0.113.1/32 を物理 IF 側のスタティックで置く', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 40, y + 80, 380, [['router', 'BR12-R1', '198.51.100.12'], ['router', 'HQ-R1', '203.0.113.1']], { colors: ['g'] });
        return c.s + t((c.X[0] + c.X[1]) / 2, y + 60, '外側: 203.0.113.1/32 → 198.51.100.1（static）', { size: 11, anchor: 'middle', fill: C.green }) + t((c.X[0] + c.X[1]) / 2, y + 104, 'DMZ（203.0.113.10 など）は /24 で Tunnel1 へ', { size: 11, anchor: 'middle', fill: C.sub }); },
        note: ['/32 は /24 より長いので、外側の宛先はいつも物理 IF から出ます。', 'show ip ospf neighbor で FULL が続き、ログに RECURDOWN が出ないことを確かめます。'] },
    ]) }],
  });
})();
