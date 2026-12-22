// 解説の図: content/zz-debrief-09.js の課題
(function () {
  const { t, C, box, arrow, wire, zone, ng, num, term, termH, termAt, termMark } = NW.K, { cmp, chain, node, ln, fl, mark, at, tag } = NW.DF;
  // 大阪拠点 → DC の 4 台。last = 宛先の名前と補足、br = BR-RT01 の補足
  const osk = (x, y, last, br) => chain(x + 30, y + 50, 140, [['pc', 'PC-OSK', '10.50.1.21'], ['router', 'BR-RT01', br], ['router', 'DC-RT01', '10.0.0.2'], ['server', last[0], last[1]]]);
  // CLI 出力（size 11）を置き、i 行目の c0〜c1 文字目に下線を引く
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(([i, c0, c1, col]) => termMark(A, lines[i], i, c0, c1, null, { color: col })).join(''); };

  // OSPF の 3 台（A-RT01 と DC-CORE01・DC-CORE02、宛先セグメント）。cost = [Te0/1, Te1/0/2, Gi0/2, Vlan200]、path = '10G' | '1G'
  const ospf3 = (x, y, cost, path, c) => {
    const a = node(x + 60, y + 120, 'router', 'A-RT01'), c1 = node(x + 250, y + 40, 'l3', 'DC-CORE01'), c2 = node(x + 250, y + 200, 'l3', 'DC-CORE02');
    let s = a.s + c1.s + c2.s + ln(a, c1, { w: 3, label: '10G', along: true }) + ln(c1, c2, { w: 3, label: '10G', lx: 26, ly: 4 }) + ln(a, c2, { label: '1G', along: true, off: -16 });
    s += wire(c2.x + 34, c2.y, x + 340, c2.y) + box(x + 340, c2.y - 15, 124, 30, '10.200.1.0/24', { c: 'w', size: 11 }) + t(x + 312, c2.y - 8, 'Vlan200', { size: 11, anchor: 'middle', fill: C.sub });
    // コストは出す側の IF に付く
    const [p1, q1] = at(a, c1, 0.22), [p2, q2] = at(a, c2, 0.22);
    s += tag(p1 - 10, q1 - 22, `Te0/1 ${cost[0]}`, 'k', { anchor: 'end' }) + tag(p2 - 10, q2 + 24, `Gi0/2 ${cost[2]}`, 'k', { anchor: 'end' }) + tag(c1.x + 40, c1.y + 50, `Te1/0/2 ${cost[1]}`) + tag(x + 340, c2.y + 34, `Vlan200 ${cost[3]}`);
    s += path === '10G' ? fl(a, c1, { c, off: 16 }) + fl(c1, c2, { c, off: -16 }) : fl(a, c2, { c, off: -16 });
    return s;
  };

  // EDGE-RT01 と 2 回線。pbr = PBR を付けた IF の名前、flows = [[from, to, 色, ラベル, ✕]]
  const edge = (x, y, pbr, flows, o = {}) => {
    const g = node(x + 50, y + 40, 'pc', 'ゲスト', { sub: '10.30.0.0/24' }), w = node(x + 50, y + 190, 'pc', '業務', { sub: '10.10.0.0/24' }), e = node(x + 230, y + 115, 'router', 'EDGE-RT01'),
      i1 = node(x + 410, y + 40, 'cloud', 'ISP1', { sub: 'デフォルトルート' }), i2 = node(x + 410, y + 190, 'cloud', 'ISP2', { sub: '198.51.100.1' });
    const N = { g, w, e, i1, i2 };
    let s = g.s + w.s + e.s + i1.s + i2.s + ln(g, e, { label: 'Gi0/1.30', along: true, off: -18 }) + ln(w, e, { label: 'Gi0/1.10', along: true }) + ln(e, i1, { label: 'Gi0/0', along: true, off: -18 }) + ln(e, i2, { label: 'Gi0/2', along: true, c: o.down ? 'r' : 'k', dash: o.down });
    if (o.down) s += mark(e, i2, 0.75);
    s += tag(e.x, y + 16, `ip policy: ${pbr}`, pbr === 'Gi0/0' ? 'r' : 'g', { anchor: 'middle' });
    flows.forEach(([a, b, c, label, x2]) => { s += fl(N[a], N[b], { c, label, off: a === 'w' || b === 'i2' ? 16 : -16, loff: b === 'i2' ? -16 : undefined, ng: x2, trim: x2 ? [8, 26] : undefined }); });
    return s;
  };

  // VRF の表（直結経路）。rows = [[VRF, 経路, IF, 色]]
  const vrfTab = (x, y, rows) => NW.K.table(x, y, [96, 110, 60], [['VRF', '直結経路', 'IF']].concat(rows.map(r => r.slice(0, 3))), { rh: 24, size: 11, hl: (i, j) => i && rows[i - 1][3] && j === 1 ? rows[i - 1][3] : null });
  const shared = (x, y, bDown) => {
    const a = node(x + 50, y + 40, 'pc', 'テナント A', { sub: '10.1.1.10' }), b = node(x + 50, y + 170, 'pc', 'テナント B', { sub: '10.1.1.10' }), r = node(x + 200, y + 105, 'router', 'SHARED-RT01');
    return a.s + b.s + r.s + ln(a, r, { label: 'Gi0/2', along: true }) + ln(b, r, { label: 'Gi0/3', along: true, c: bDown ? 'r' : 'k', dash: bDown }) + (bDown ? fl(b, r, { c: 'r', ng: true, trim: [8, 50], off: 16 }) : '');
  };

  // キャリアの IP-VPN（大阪 CE → PE → 東京 CE）。p1 / p2 = 各区間の AS_PATH
  const vpn = (x, y, p1, p2, c2, o = {}) => { const c = chain(x + 30, y + 50, 190, [['router', '大阪 CE', 'AS 65010'], ['cloud', 'キャリア網', 'AS 64600'], ['router', '東京 CE', o.sub || 'AS 65010']]);
    return c.s + c.go(0, 1, { c: 'b', label: p1 }) + c.go(1, 2, { c: c2, label: p2, ng: c2 === 'r', trim: c2 === 'r' ? [10, 30] : undefined }); };

  NW.setDebriefFigs({
    'pc-traceroute-isolate': [{ fig: cmp('tracert は TTL を 1 ずつ増やし、各ホップのルータが返す ICMP で経路をたどる', [
      { head: '既存サーバ 10.200.1.20 宛て: 3 ホップ目で宛先に届く', tone: 'g', h: 260, draw: (x, y) => { const c = osk(x, y, ['既存サーバ', '10.200.1.20']);
        return c.s + [0, 1, 2].map(i => c.go(i, i + 1, { c: 'g' })).join('') + [1, 2, 3].map(i => num(c.X[i], y + 16, i, 'g')).join('')
          + cli(x + 20, y + 130, 440, ['#C:\\> tracert 10.200.1.20', '  1    <1 ms  <1 ms  <1 ms  10.50.1.1', '  2     9 ms   9 ms   9 ms  10.0.0.2', '  3     9 ms   9 ms  10 ms  10.200.1.20']); },
        note: ['TTL=1 のパケットは BR-RT01 で TTL が 0 になり、BR-RT01 が ICMP Time Exceeded を返します。これが 1 行目です。', 'TTL=2 で DC-RT01、TTL=3 で宛先が応答します。', 'tracert の行番号 = 何台目のルータか、です。'] },
      { head: '新設 FS-NEW 10.200.5.10 宛て: 1 台目の BR-RT01 が Net Unreachable を返す', tone: 'r', h: 260, draw: (x, y) => { const c = osk(x, y, ['FS-NEW', '10.200.5.10'], '!10.200.5.0/24 なし'); const L = ['#C:\\> tracert 10.200.5.10', '  1    <1 ms  <1 ms  <1 ms  10.50.1.1', '  2  10.50.1.1  reports: Destination net unreachable.'];
        return c.s + c.go(0, 1, { c: 'b' }) + c.go(1, 0, { c: 'r', label: 'Unreachable' }) + cli(x + 20, y + 130, 440, L, [[2, 5, 14, C.red]]); },
        note: ['!2 行目の送信元が 10.50.1.1（BR-RT01）で、内容が Destination net unreachable です。', 'BR-RT01 自身が「宛先への経路が無い」と答えています。DC-RT01 まで届いていれば 10.0.0.2 が出ます。', '確認: BR-RT01 の show ip route static。10.200.1.0/24 と 10.200.2.0/24 だけで、10.200.5.0/24 がありません。'] },
      { head: '修正: BR-RT01 に ip route 10.200.5.0 255.255.255.0 10.0.0.2', tone: 'g', h: 190, draw: (x, y) => { const c = osk(x, y, ['FS-NEW', '10.200.5.10'], '10.200.5.0/24 → 10.0.0.2');
        return c.s + [0, 1, 2].map(i => c.go(i, i + 1, { c: 'g' })).join(''); },
        note: ['tracert の 3 行目に 10.200.5.10 が出れば直っています。write memory で保存します。', 'デフォルトルートで済ませると、拠点のインターネット通信まで DC へ流れるので使いません。'] },
    ]) }],
    'ospf-reference-bandwidth': [{ fig: cmp('OSPF のコスト = 参照帯域 ÷ IF の帯域（1 未満は 1）。出す側の IF のコストを足していく', [
      { head: '既定（参照帯域 100Mbps）: 10G も 1G もコスト 1。少ないホップの 1G 直結が選ばれる', tone: 'r', h: 290, draw: (x, y) => ospf3(x, y, [1, 1, 1, 1], '1G', 'r'),
        note: ['100M ÷ 10G = 0.01、100M ÷ 1G = 0.1 で、どちらも 1 になります。', '10G 経路: Te0/1 1 + Te1/0/2 1 + Vlan200 1 = 3', '!1G 直結: Gi0/2 1 + Vlan200 1 = 2 → こちらが選ばれる', '確認: A-RT01 の show ip route 10.200.1.0 の metric 2 と via Gi0/2、各機器の show ip ospf interface brief の Cost 列。'] },
      { head: '修正: 3 台とも auto-cost reference-bandwidth 100000（100Gbps）', tone: 'g', h: 290, draw: (x, y) => ospf3(x, y, [10, 10, 100, 100], '10G', 'g'),
        note: ['10G = 100000 ÷ 10000 = 10、1G（Vlan200 の SVI も既定 1G）= 100 です。', '10G 経路: 10 + 10 + 100 = 120 → 選ばれる', '1G 直結: 100 + 100 = 200', '参照帯域は全ルータでそろえます。機器ごとに違うと、同じ 10G でもコストが 1 と 10 に分かれ、設計どおりに計算できません。'] },
    ]) }],
    'redist-route-map': [{ fig: cmp('redistribute static subnets は、そのルータのスタティックをすべて OSPF の外部経路にする', [
      { head: '今回: route-map なし。3 本とも Type-5 LSA で全拠点に配られる', tone: 'r', h: 300, draw: (x, y) => {
        const br = node(x + 60, y + 50, 'router', 'BR-RT01〜20'), hq = node(x + 240, y + 50, 'router', 'HQ-RT01');
        let s = br.s + hq.s + ln(br, hq, { label: 'OSPF area 0' }) + fl(hq, br, { c: 'r', label: 'Type-5 ×3', off: 16 });
        [['172.20.0.0/16 取引先', 'k'], ['192.168.100.0/24 OOB', 'r'], ['10.0.0.0/8 → Null0', 'r']].forEach(([l, c], i) => { s += wire(hq.x + 30, hq.y - 10 + i * 10, x + 300, y + 22 + i * 30) + box(x + 300, y + 10 + i * 30, 164, 24, l, { c: c === 'r' ? 'r' : 'w', size: 11, align: 'left' }); });
        const L = ['#BR-RT01# show ip route ospf | include E2', 'O E2  10.0.0.0/8 [110/20] via 10.254.0.1', 'O E2  172.20.0.0/16 [110/20] via 10.254.0.1', 'O E2  192.168.100.0/24 [110/20] via 10.254.0.1'];
        return s + t(x + 300, y + 114, 'HQ-RT01 のスタティック', { size: 11, fill: C.sub }) + cli(x + 20, y + 150, 440, L, [[1, 6, 16, C.red], [3, 6, 22, C.red]]);
      }, note: ['拠点ルータには O E2（外部経路、メトリック 20 は再配布の既定値）が 3 本載ります。', '!OOB 管理網 192.168.100.0/24 に拠点から到達できてしまう（監査指摘）。', '!10.0.0.0/8 → Null0 が配られると、経路の無い 10.x 宛てが HQ まで運ばれて捨てられ、拠点で Unreachable が返らなくなる。', '確認: HQ-RT01 の show ip ospf database external の Link ID。'] },
      { head: '修正: route-map で permit したものだけを再配布（最後に暗黙の deny）', tone: 'g', h: 250, draw: (x, y) => {
        let s = box(x + 180, y + 10, 140, 200, null, { c: 'w' }) + t(x + 250, y + 30, 'route-map', { size: 11, anchor: 'middle', bold: true }) + t(x + 250, y + 46, 'STATIC-TO-OSPF', { size: 11, anchor: 'middle', bold: true })
          + t(x + 190, y + 100, 'permit 10:', { size: 11 }) + t(x + 190, y + 114, 'prefix-list PARTNER', { size: 11, fill: C.green }) + t(x + 250, y + 160, '暗黙の deny', { size: 11, fill: C.red, anchor: 'middle' });
        [['172.20.0.0/16', 1], ['192.168.100.0/24', 0], ['10.0.0.0/8', 0]].forEach(([l, ok], i) => { const yy = y + 80 + i * 50;
          s += box(x + 20, yy - 12, 130, 24, l, { c: 'w', size: 11 }) + (ok ? arrow(x + 150, yy, x + 340, yy, { c: 'g' }) + box(x + 344, yy - 12, 118, 24, 'Type-5 → 拠点', { c: 'g', size: 11 }) : arrow(x + 150, yy, x + 172, yy, { c: 'r' }) + ng(x + 162, yy - 12)); });
        return s;
      }, note: ['ip prefix-list PARTNER seq 5 permit 172.20.0.0/16', 'route-map STATIC-TO-OSPF permit 10 / match ip address prefix-list PARTNER', 'redistribute static subnets route-map STATIC-TO-OSPF', '確認: 拠点の show ip route ospf | include E2 が 172.20.0.0/16 の 1 行だけになる。後からスタティックを足しても勝手に配られません。'] },
    ]) }],
    'pbr-guest-isp2': [{ fig: cmp('PBR は ip policy を付けた IF で「受信」したパケットにだけ効く', [
      { head: '今回: PBR が ISP1 側の Gi0/0 に付いている。ゲストはデフォルトルートで ISP1 へ', tone: 'r', h: 270, draw: (x, y) => edge(x, y, 'Gi0/0', [['g', 'e', 'b'], ['e', 'i1', 'r', 'ゲストも ISP1']]),
        note: ['ゲストのパケットを受信するのは Gi0/1.30 で、そこには PBR がありません。通常のルーティング（デフォルトルート → ISP1）で出ていきます。', 'Gi0/0 で受信するのはインターネットからの戻り（宛先は NAT 後のアドレス）なので、ACL GUEST（送信元 10.30.0.0/24）に一致しません。', '確認: show ip policy の Interface 列が Gi0/0、show route-map GUEST-PBR の Policy routing matches: 0 packets。'] },
      { head: '修正: Gi0/0 から外し、Gi0/1.30 に ip policy route-map GUEST-PBR', tone: 'g', h: 270, draw: (x, y) => edge(x, y, 'Gi0/1.30', [['g', 'e', 'b'], ['e', 'i2', 'g', 'ゲスト'], ['w', 'e', 'b'], ['e', 'i1', 'b', '業務']]),
        note: ['ACL GUEST の 10 行目（社内 10.0.0.0/8 宛ては deny）に当たる通信は、PBR の対象外で通常のルーティングになります。', '20 行目（その他 permit）に当たる通信はネクストホップ 198.51.100.1（ISP2）へ。', 'PBR はルーティングの前、NAT（inside → outside）はルーティングの後なので、ゲストは ISP2 側 Gi0/2 のアドレスで NAT されます。', '確認: Policy routing matches の packets が増える。'] },
      { head: 'ISP2 の障害（track 2 が Down）: ネクストホップが無効になり、通常のルーティングで ISP1 へ', tone: 'a', h: 270, draw: (x, y) => edge(x, y, 'Gi0/1.30', [['g', 'e', 'b'], ['e', 'i1', 'g', 'ゲスト']], { down: true }),
        note: ['set ip next-hop verify-availability 198.51.100.1 1 track 2 なので、track が Down の間は PBR のネクストホップを使いません。', 'track を付けない set ip next-hop は、ネクストホップの ARP が解決できる限り送り続けます。ISP2 の先の障害ではゲストが通信できなくなります。', '確認: show track 2 の State。'] },
    ]) }],
    'vrf-ip-removed': [{ fig: cmp('VRF は 1 台のルータの中に別々の経路表を持たせる。IF はどれか 1 つの VRF に属する', [
      { head: '正常: テナント A と B が同じ 10.1.1.0/24 を別のテーブルで使う', tone: 'g', h: 280, draw: (x, y) => shared(x, y, false) + vrfTab(x + 200, y + 168, [['TENANT-A', '10.1.1.0/24', 'Gi0/2'], ['TENANT-B', '10.1.1.0/24', 'Gi0/3']]),
        note: ['IF のアドレスと直結経路は、その IF が属する VRF のテーブルに入ります。', 'テーブルが別なので、同じアドレス帯を重ねて使えます。', '確認: show ip vrf interfaces（IF と VRF とアドレスの対応）、show ip route vrf TENANT-B。'] },
      { head: '今回: ip address の後に vrf forwarding を入れた → Gi0/3 のアドレスが消えた', tone: 'r', h: 380, draw: (x, y) => { const L = ['#SHARED-RT01# show archive log config all', ' 42  ip address 10.1.1.1 255.255.255.0', ' 43  vrf forwarding TENANT-B', '!% Interface GigabitEthernet0/3 IPv4 disabled', '!  and address(es) removed due to enabling VRF'];
        return cli(x + 20, y + 8, 440, L) + shared(x, y + 90, true) + vrfTab(x + 200, y + 258, [['TENANT-A', '10.1.1.0/24', 'Gi0/2'], ['TENANT-B', 'なし', '-', 'r']]); },
        note: ['IOS は、アドレスのある IF に vrf forwarding を入れると、グローバルのテーブルから外すためにアドレスを削除します。', '!作業ログ（show archive log config all）に「IPv4 disabled and address(es) removed」が出ています。', 'Gi0/3 は TENANT-B に属していますが IP unassigned で、TENANT-B のテーブルに 10.1.1.0/24 がありません。', '確認: show ip interface brief の Gi0/3 が unassigned。'] },
      { head: '修正: Gi0/3 に ip address 10.1.1.1 255.255.255.0 を入れ直し、ping vrf TENANT-B で確認', tone: 'g', h: 200, draw: (x, y) => {
        return cli(x + 20, y + 20, 440, ['#SHARED-RT01# ping vrf TENANT-B 10.1.1.10', 'Success rate is 100 percent (5/5)']) + t(x + 24, y + 96, '正しい順: vrf forwarding → ip address', { size: 12, bold: true, fill: C.green }) + t(x + 24, y + 120, 'ping vrf TENANT-A 10.1.1.10 も成功する（A の端末が応答）', { size: 11, fill: C.red }) + t(x + 24, y + 138, '→ VRF を取り違えると「直った」と誤判定する', { size: 11, fill: C.red }); },
        note: ['VRF を指定しない ping はグローバルのテーブルを使うので、10.1.1.0/24 がそもそもありません。', 'どの VRF で確認したかを作業記録に残します。', 'show ip route もグローバルだけです。VRF は show ip route vrf TENANT-B で見ます。'] },
    ]) }],
    'carrier-l3vpn-migration': [{ fig: cmp('全拠点が同じ AS 65010 だと、他拠点の経路の AS_PATH に自分の AS が入っている', [
      { head: '何もしない: 東京 CE は AS_PATH に自 AS 65010 を見つけ、ループとみなして捨てる', tone: 'r', h: 150, draw: (x, y) => vpn(x, y, '65010', '64600 65010', 'r', { sub: '!自 AS あり → 破棄' }),
        note: ['eBGP は、受け取った経路の AS_PATH に自分の AS があれば破棄します（ループ防止）。ピアは張れていて、キャリアも広告していますが、受け取った時点で捨てます。', '確認: 東京 CE の show ip bgp neighbors 〈PE〉 received-routes と show ip bgp の差。'] },
      { head: 'as-override（キャリア側）: PE が 65010 を自分の AS に書き換える', tone: 'g', h: 150, draw: (x, y) => vpn(x, y, '65010', '64600 64600', 'g'),
        note: ['新キャリアが as-override に対応しているかを契約前に確認します。'] },
      { head: 'allowas-in（CE 側）: 自 AS を 1 回まで許可して受け取る', tone: 'g', h: 150, draw: (x, y) => vpn(x, y, '65010', '64600 65010', 'g', { sub: 'allowas-in 1' }),
        note: ['キャリアが as-override に対応しないときの CE 側の設定です。全拠点の CE に入れます。'] },
      { head: '並行稼働中: 本社と DC が両方の網につながり、旧網の拠点と新網の拠点を中継する', tone: 'b', h: 300, draw: (x, y) => {
        const a = node(x + 130, y + 50, 'cloud', 'キャリア A（現行）'), b = node(x + 350, y + 50, 'cloud', 'キャリア B（新網）'), o = node(x + 60, y + 190, 'router', '切替前の拠点'), n = node(x + 420, y + 190, 'router', '切替後の拠点'), hq = node(x + 240, y + 190, 'router', '本社 / DC', { sub: '両網に接続' });
        return a.s + b.s + o.s + n.s + hq.s + ln(o, a) + ln(hq, a) + ln(hq, b) + ln(n, b) + fl(o, a, { c: 'b', off: 16 }) + fl(a, hq, { c: 'b', off: 16 }) + fl(hq, b, { c: 'b', off: 16 }) + fl(b, n, { c: 'b', off: 16 });
      }, note: ['拠点宛ての経路は、その拠点がいる網からしか来ないので、自然に正しい網が選ばれます。', '本社・DC 自身のように両網から届く宛先は、LOCAL_PREF で優先網を明示します。しないと行きと戻りで別の網を通ることがあります。', 'キャリア同士の直結は通常ないので、中継点（本社と DC の 2 か所）の帯域を見積もります。'] },
      { head: '1 拠点の切替: 新網を先に有効にし、経路を確かめてから現行網を止める', tone: 'k', h: 170, draw: (x, y) => { const B = [['切替前の', '記録'], ['新網ピア', '有効化'], ['経路受信', 'を確認'], ['現行網', 'ピア停止'], ['切替後', 'の確認']]; let s = '';
        B.forEach((l, i) => { s += box(x + 20 + i * 90, y + 40, 76, 46, l, { c: i === 2 ? 'b' : 'w', size: 11 }) + (i < 4 ? arrow(x + 96 + i * 90, y + 63, x + 108 + i * 90, y + 63, { c: 'k', w: 1.4 }) : ''); });
        return s + t(x + 20, y + 116, '記録 = 経路数と疎通結果。切替後に同じ項目で比べる', { size: 11, fill: C.sub }); },
        note: ['現行網を先に止めると、新網に問題があったときに通信断になります。', '切り戻しの判断基準は「何分以内に何が起きたら」と具体的に書きます。'] },
    ]) }],
  });
})();
