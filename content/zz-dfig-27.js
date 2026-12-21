// 解説の図: content/27-sub-gap-2.js の課題（スキルツリーのサブの空の節 2/2）
(function () {
  const { t, C, box, arrow, ng } = NW.K, { cmp, chain, node, ln, fl, mark, at, tag } = NW.DF;
  // 縦に並べた箱。rows = [[文字, 色], ...]
  const col = (x, y, w, rows, o = {}) => rows.map(([s, c], i) => box(x, y + i * (o.g || 34), w, 26, s, { c: c || 'k', size: 11, align: o.align })).join('');

  // リーフ・スパイン（LEAF1 が左、LEAF2 が右、SPINE1 が上、SPINE2 が下）。bad = SPINE1⇔LEAF2 の MTU が 1500
  //  フロー 1 は上（SPINE1）、フロー 2 は下（SPINE2）を通る
  const fabric = (x, y, bad) => {
    const l1 = node(x + 60, y + 120, 'l3', 'LEAF1', { sub: 'SRV-A' }), l2 = node(x + 400, y + 120, 'l3', 'LEAF2', { sub: 'SRV-B' });
    const s1 = node(x + 230, y + 24, 'l3', 'SPINE1'), s2 = node(x + 230, y + 196, 'l3', 'SPINE2');
    const lab = (a, b, str, dy, c) => { const [mx, my] = at(a, b, 0.5); return t(mx, my + dy, str, { size: 11, anchor: 'middle', fill: c || C.sub }); };
    let s = [s1, s2, l1, l2].map(n => n.s).join('');
    s += ln(l1, s1) + ln(l1, s2) + ln(s2, l2) + ln(s1, l2, bad ? { c: 'r', w: 2.4 } : { c: 'g', w: 2.4 });
    s += lab(l1, s1, '9216', 22) + lab(l1, s2, '9216', -10) + lab(s2, l2, '9216', -10) + lab(s1, l2, bad ? '1500' : '9216', 22, bad ? C.red : C.green);
    return { s, s1, s2, l1, l2 };
  };

  NW.setDebriefFigs({
    'vswitch-vlan30-trunk': [{ fig: cmp('仮想スイッチがタグ 30 を付けて出すので、物理スイッチのトランクで VLAN 30 を許可する', [
      { head: '今: ESX01 向けの 2 ポートの許可 VLAN は 20,99。タグ 30 のフレームは SRV-SW1 で破棄', tone: 'r', h: 190, draw: (x, y) => {
        const c = chain(x + 60, y + 80, 180, [['server', 'ESX01', 'VM-VLAN30（VST）'], ['switch', 'SRV-SW1', '!Gi1/0/1-2: 20,99'], ['l3', 'CORE1', 'SVI 30']]);
        return c.s + c.go(0, 1, { c: 'r', ng: true, trim: [4, 30], off: -32 }) + tag(x + 150, y + 18, 'タグ 30', 'r', { anchor: 'middle' }); },
        note: ['esxcfg-vswitch -l: VM-VLAN30 の VLAN ID 30。', 'show interfaces trunk: Gi1/0/1・Gi1/0/2 の許可 VLAN 20,99。', '!show mac address-table vlan 30 に APP-VM3 がない。'] },
      { head: '修正後: 2 ポートに allowed vlan add 30。APP-VM3 が Gi1/0/1 で学習される', tone: 'g', h: 190, draw: (x, y) => {
        const c = chain(x + 60, y + 80, 180, [['server', 'ESX01', 'VM-VLAN30（VST）'], ['switch', 'SRV-SW1', 'Gi1/0/1-2: 20,30,99'], ['l3', 'CORE1', 'SVI 30']]);
        return c.s + c.go(0, 2, { c: 'g', trim: [4, 4], off: -32 }) + tag(x + 150, y + 18, 'タグ 30', 'g', { anchor: 'middle' }); },
        note: ['add を付けないと許可 VLAN が 30 だけになり、VLAN 20 と 99 が止まる。', 'vmnic1（Gi1/0/2）に切り替わったときのため、両方のポートを直す。'] },
    ]) }],
    'vxlan-underlay-mtu': [{ fig: cmp('VXLAN で 50 バイト増えた大きいパケットは、MTU 1500 の区間で破棄される', [
      { head: '今: SPINE1⇔LEAF2 だけ MTU 1500。SPINE1 を通るフローの大きいパケットが届かない', tone: 'r', h: 290, draw: (x, y) => {
        const f = fabric(x, y, true);
        return f.s + fl(f.l1, f.s1, { c: 'r' }) + fl(f.s1, f.l2, { c: 'r', ng: true, trim: [0, 30] }) + fl(f.l1, f.s2, { c: 'g', off: 16 }) + fl(f.s2, f.l2, { c: 'g', off: 16 }) + t(x + 120, y + 30, 'フロー 1', { size: 11, fill: C.red, anchor: 'end' }) + t(x + 120, y + 226, 'フロー 2', { size: 11, fill: C.green, anchor: 'end' }); },
        note: ['ping と SSH（小さいパケット）は通る。', 'SPINE1: ping 10.1.3.1 df-bit packet-size 1550 が 0/5。', 'LEAF2 Eth1/49・SPINE1 Eth1/2: MTU 1500（標準 9216）。', '両端が同じ 1500 なので OSPF は FULL のまま。'] },
      { head: '修正後: 両端を mtu 9216。どちらのスパインを通っても 1550 バイトが届く', tone: 'g', h: 290, draw: (x, y) => {
        const f = fabric(x, y, false);
        return f.s + fl(f.l1, f.s1, { c: 'g' }) + fl(f.s1, f.l2, { c: 'g' }) + fl(f.l1, f.s2, { c: 'g', off: 16 }) + fl(f.s2, f.l2, { c: 'g', off: 16 }) + t(x + 120, y + 30, 'フロー 1', { size: 11, fill: C.green, anchor: 'end' }) + t(x + 120, y + 226, 'フロー 2', { size: 11, fill: C.green, anchor: 'end' }); },
        note: ['片側だけを変えている間は、MTU の大きい側が Exchange、小さい側が ExStart で止まる。', '確認の項目に、張り替えた区間の DF ビットの大きい ping を入れる。'] },
    ]) }],
    'cloud-dx-vpn-design': [{ fig: cmp('行きは local-preference、帰りは AWS の Direct Connect の優先で、両方向とも Direct Connect を使う', [
      { head: '通常: 行きも帰りも Direct Connect', tone: 'b', h: 230, draw: (x, y) => {
        const r = node(x + 70, y + 100, 'router', 'HQ-R1', { sub: 'AS 65001' }), a = node(x + 400, y + 100, 'cloud', 'AWS', { sub: 'AS 64512・VPC' });
        let s = r.s + a.s;
        s += box(x + 175, y + 20, 130, 26, 'Direct Connect（主）', { c: 'g', size: 11 }) + box(x + 175, y + 150, 130, 26, 'VPN（副）', { c: 'k', size: 11 });
        s += NW.K.wire(x + 100, y + 90, x + 175, y + 33, { c: 'g', w: 2.4 }) + NW.K.wire(x + 305, y + 33, x + 352, y + 86, { c: 'g', w: 2.4 });
        s += t(x + 240, y + 64, '行き: local-preference 200', { size: 11, fill: C.green, anchor: 'middle' }) + t(x + 240, y + 80, '帰り: AWS が Direct Connect を優先', { size: 11, fill: C.green, anchor: 'middle' });
        s += NW.K.wire(x + 100, y + 112, x + 175, y + 163, { dash: true }) + NW.K.wire(x + 305, y + 163, x + 356, y + 114, { dash: true });
        return s; },
        note: ['両方に同じ 10.1.0.0/16 を広報する（長さをそろえる）。', '拠点の /24 は 140 個。private VIF の上限 100 を超えないよう集約する。'] },
      { head: 'Direct Connect が切れたとき: ネイバーが落ち、両方向とも VPN の経路', tone: 'g', h: 230, draw: (x, y) => {
        const r = node(x + 70, y + 100, 'router', 'HQ-R1', { sub: 'AS 65001' }), a = node(x + 400, y + 100, 'cloud', 'AWS', { sub: 'AS 64512・VPC' });
        let s = r.s + a.s;
        s += box(x + 175, y + 20, 130, 26, 'Direct Connect（断）', { c: 'r', size: 11 }) + box(x + 175, y + 150, 130, 26, 'VPN（副）', { c: 'g', size: 11 });
        s += NW.K.wire(x + 100, y + 90, x + 175, y + 33, { c: 'r', dash: true }) + NW.K.wire(x + 305, y + 33, x + 352, y + 86, { c: 'r', dash: true }) + ng(x + 330, y + 66);
        s += NW.K.wire(x + 100, y + 112, x + 175, y + 163, { c: 'g', w: 2.4 }) + NW.K.wire(x + 305, y + 163, x + 356, y + 114, { c: 'g', w: 2.4 }) + t(x + 240, y + 136, '行きも帰りも VPN', { size: 11, fill: C.green, anchor: 'middle' });
        return s; },
        note: ['VPN のトンネルと BGP は普段から張っておく。', '試験では、行きは show ip bgp 10.100.0.0、帰りは AWS 側のルートテーブルで確かめ、戻したときに主に戻ることまで見る。'] },
    ]) }],
    'restconf-https-missing': [{ fig: cmp('RESTCONF は HTTPS（443）のサーバの上で動く。restconf だけでは 443 で待ち受けない', [
      { head: '今: 830（NETCONF）は接続できるが、443 は Connection refused', tone: 'r', h: 200, draw: (x, y) => {
        const c = chain(x + 80, y + 90, 300, [['server', 'AUTO01', '10.0.99.30'], ['l3', 'CORE1', '!ip http secure-server なし']]);
        return c.s + c.go(0, 1, { c: 'g', off: -16, label: 'SSH 830（NETCONF）' }) + c.go(0, 1, { c: 'r', off: 18, ng: true, trim: [0, 30], label: 'HTTPS 443（RESTCONF）' }); },
        note: ['nc -zv 10.0.99.1 443: Connection refused（CORE1 に届いたが待ち受けていない）。', 'ACL の MGMT は 443 を許可している。'] },
      { head: '修正後: ip http secure-server → HTTP 200 と JSON', tone: 'g', h: 200, draw: (x, y) => {
        const c = chain(x + 80, y + 90, 300, [['server', 'AUTO01', '10.0.99.30'], ['l3', 'CORE1', 'ip http secure-server']]);
        return c.s + c.go(0, 1, { c: 'g', off: -16, label: 'GET …/ietf-interfaces:interfaces' }) + c.go(1, 0, { c: 'g', off: -18 }) + t(x + 230, y + 126, 'HTTP 200・JSON', { size: 11, fill: C.green, anchor: 'middle' }); },
        note: ['interface は配列。[0] では Gi1/0/1 しか見ないので、全要素の enabled を見る。', '401 は認証の失敗、404 は対応していないモデルの URL。'] },
    ]) }],
    'eem-applet-review': [{ fig: cmp('action はラベルを文字列として昇順に実行する。120 は 13 より先', [
      { head: '今: 10 → 120 → 13 → 14。enable の前に show ip route を実行する', tone: 'r', h: 200, draw: (x, y) => {
        let s = t(x + 40, y + 16, '実行される順', { size: 11, fill: C.sub });
        s += col(x + 40, y + 28, 330, [['10　syslog msg "track 10 down …"'], ['120　show ip route | append flash:…', 'r'], ['13　enable'], ['14　show interfaces Gi0/0/0 | append flash:…']]);
        s += t(x + 380, y + 79, '!enable より先', { size: 11, anchor: 'start' });
        return s; },
        note: ['"120" と "13" は 1 文字目が同じで、2 文字目の "2" が "3" より小さい。'] },
      { head: '修正後: 0010・0020・0030・0040 に桁をそろえる', tone: 'g', h: 200, draw: (x, y) => {
        let s = t(x + 40, y + 16, '実行される順', { size: 11, fill: C.sub });
        s += col(x + 40, y + 28, 330, [['0010　syslog msg "track 10 down …"'], ['0020　enable', 'g'], ['0030　show ip route | append flash:…'], ['0040　show interfaces Gi0/0/0 | append flash:…']]);
        return s; },
        note: ['コマンドの認可がある機器では authorization bypass を付ける。', '試すときは event none の applet を event manager run で実行する。'] },
    ]) }],
    'genai-ospf-prompt-check': [{ fig: cmp('送る前にデータを分類し、AI の回答は文書と機器で確かめる', [
      { head: '送る前: 規程に従って行ごとに分ける', tone: 'b', h: 230, draw: (x, y) => {
        let s = col(x + 20, y + 10, 300, [['hostname BR12-R1', 'b'], ['enable secret 9 $9$…', 'r'], ['snmp-server community Br12mon RO', 'r'], ['ip address 172.16.12.2 255.255.255.252', 'b'], ['ip ospf hello-interval 5']], { align: 'start' });
        [['置き換える', C.blue], ['送らない', C.red], ['送らない', C.red], ['置き換える', C.blue], ['そのまま', C.sub]].forEach(([w, c], i) => { s += t(x + 336, y + 28 + i * 34, w, { size: 11, fill: c }); });
        return s; },
        note: ['パスワードのハッシュ・SNMP のコミュニティ・鍵は送らない。', 'ホスト名と社内のアドレスは置き換える（マスクと対向との関係は残す）。'] },
      { head: '回答を受けた後: 「Dead の既定は 30 秒」を確かめる', tone: 'g', h: 200, draw: (x, y) => {
        let s = box(x + 20, y + 20, 150, 44, ['AI の回答', '!Dead の既定 30 秒'], { c: 'r', size: 11 });
        s += box(x + 230, y + 0, 200, 40, ['文書: Hello 10 秒・Dead 40 秒'], { c: 'k', size: 11 });
        s += box(x + 230, y + 60, 200, 52, ['両端の show ip ospf interface', 'BR12-R1 Hello 5、HQ-R1 Hello 10'], { c: 'g', size: 11 });
        s += arrow(x + 170, y + 36, x + 226, y + 22, { c: 'k' }) + arrow(x + 170, y + 50, x + 226, y + 82, { c: 'k' });
        return s; },
        note: ['もっともらしいが誤った内容（Confabulation）を、文書とコマンドで見つける。', '設定案も手順書も、人が作ったものと同じレビューを通す。'] },
    ]) }],
  });
})();
