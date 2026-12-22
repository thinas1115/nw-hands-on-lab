// 解説の図: content/26-sub-gap.js の課題（スキルツリーのサブの空の節）
(function () {
  const { t, C, box, arrow, wire, side, ng } = NW.K, { cmp, chain, tag } = NW.DF;
  const FC = { r: C.red, g: C.green, b: C.blue, k: C.sub };
  // 縦に並べた箱（表の代わり）。rows = [[文字, 色], ...]
  const col = (x, y, w, rows, o = {}) => rows.map(([s, c], i) => box(x, y + i * (o.g || 34), w, 26, s, { c: c || 'k', size: 11, align: o.align })).join('');

  NW.setDebriefFigs({
    'portsec-phone-max1': [{ fig: cmp('電話と PC の 2 つの MAC アドレスが来るポートは、maximum を 2 にする', [
      { head: '今: maximum 1。電話の MAC アドレスで上限に達し、PC のフレームは restrict で破棄', tone: 'r', h: 190, draw: (x, y) => {
        const c = chain(x + 50, y + 80, 150, [['pc', 'PC', '6c4b.9012.3c41'], ['phone', 'IP 電話', '00d7.8f21.0a12'], ['switch', '3F-SW1', 'Gi1/0/12']]);
        return c.s + c.go(0, 2, { c: 'r', ng: true, trim: [4, 40], off: -32 }) + tag(x + 350, y + 18, 'VLAN 110: 電話（学習済み 1/1）', 'k', { anchor: 'middle' }) + t(x + 120, y + 36, 'VLAN 10', { size: 11, fill: C.red, anchor: 'middle' }); },
        note: ['show port-security interface Gi1/0/12: Maximum 1、Total 1、Violation Mode Restrict、Violation Count が増える。', '!PC の MAC アドレスは表に載らず、ログに PSECURE_VIOLATION が出る。', 'ポートは up のまま（restrict）なので電話は使える。'] },
      { head: '修正後: maximum 2。電話（VLAN 110）と PC（VLAN 10）を学習', tone: 'g', h: 190, draw: (x, y) => {
        const c = chain(x + 50, y + 80, 150, [['pc', 'PC', '6c4b.9012.3c41'], ['phone', 'IP 電話', '00d7.8f21.0a12'], ['switch', '3F-SW1', 'Gi1/0/12']]);
        return c.s + c.go(0, 2, { c: 'g', trim: [4, 4], off: -32 }) + t(x + 120, y + 36, 'VLAN 10', { size: 11, fill: C.green, anchor: 'middle' }) + tag(x + 350, y + 18, '学習済み 2/2', 'g', { anchor: 'middle' }); },
        note: ['switchport port-security maximum 2（電話の席の標準。Gi1/0/11 と同じ）。', 'shutdown（既定）だったら、違反の時点でポートが err-disabled になり電話も止まる。'] },
    ]) }],
    'macsec-ckn-mismatch': [{ fig: cmp('MKA は CKN と CAK が両端で一致した相手とだけセッションを作る', [
      { head: '今: CKN が 01 と 1 で違う → 相手が見つからず Init', tone: 'r', h: 180, draw: (x, y) => {
        const c = chain(x + 70, y + 80, 300, [['l3', 'CORE1', 'CKN 01'], ['switch', 'BLD2-SW1', '!CKN 1（交換後に手で入力）']]);
        return c.s + c.go(0, 1, { c: 'k', trim: [8, 8] }) + t(x + 220, y + 50, 'MKA（相手が見つからない）', { size: 11, fill: C.red, anchor: 'middle' }); },
        note: ['show mka sessions: Status Init、MACsec-Peers 0、Peer-RxSCI 0000.0000.0000/0000。', 'リンクは up なので、リンクの状態だけでは気付けない。'] },
      { head: '修正後: BLD2-SW1 の鍵チェーンを key 01 に → Secured', tone: 'g', h: 180, draw: (x, y) => {
        const c = chain(x + 70, y + 80, 300, [['l3', 'CORE1', 'CKN 01・鍵サーバ'], ['switch', 'BLD2-SW1', 'CKN 01']]);
        return c.s + c.go(0, 1, { c: 'g', trim: [8, 8] }) + t(x + 220, y + 50, 'SAK を配る → Secured', { size: 11, fill: C.green, anchor: 'middle' }); },
        note: ['Status Secured、Live Peers 1 peer。', '交換では設定をバックアップから戻し、確認の項目に Status: Secured を入れる。'] },
    ]) }],
    'copp-ntp-class-default': [{ fig: cmp('どのクラスにも一致しない自分宛ての通信は class-default に入る', [
      { head: '今: NTP の応答（UDP 123）は class-default の drop で破棄', tone: 'r', h: 230, draw: (x, y) => {
        let s = box(x + 20, y + 80, 120, 40, ['NTP の応答', '10.0.99.10 → UDP 123'], { c: 'b', size: 11 });
        s += col(x + 200, y + 20, 170, [['COPP-BGP'], ['COPP-OSPF'], ['COPP-MGMT（SSH・SNMP）'], ['COPP-ICMP'], ['class-default: drop', 'r']]);
        s += arrow(x + 140, y + 100, x + 196, y + 169, { c: 'r', via: [[x + 170, y + 100], [x + 170, y + 169]] }) + ng(x + 392, y + 175);
        return s; },
        note: ['show ntp associations: reach 0、show ntp status: unsynchronized。', 'class-default のパケット数が増えている。', '!数える段が 1 時間で、64 秒ごとの NTP に気付けなかった。'] },
      { head: '修正後: COPP-MGMT に NTP サーバからの UDP 123 を許可', tone: 'g', h: 200, draw: (x, y) => {
        let s = box(x + 20, y + 60, 120, 40, ['NTP の応答', '10.0.99.10 → UDP 123'], { c: 'b', size: 11 });
        s += col(x + 200, y + 20, 200, [['COPP-MGMT（SSH・SNMP・NTP）', 'g'], ['class-default: drop']]);
        s += arrow(x + 140, y + 80, x + 196, y + 33, { c: 'g', via: [[x + 170, y + 80], [x + 170, y + 33]] });
        return s; },
        note: ['permit udp host 10.0.99.10 any eq ntp → reach が増え、同期する。', 'RADIUS・DNS の応答など、ほかに問い合わせて応答を受ける通信もクラスにする。'] },
    ]) }],
    'sdwan-app-route-design': [{ fig: cmp('アプリケーションごとに優先する color と出口を決め、SLA を超えたら別のトンネルへ', [
      { head: '通常: 基幹・電話は mpls、Microsoft 365 は拠点から直接', tone: 'b', h: 230, draw: (x, y) => {
        let s = box(x + 20, y + 90, 110, 40, '拠点 WAN Edge', { c: 'k', size: 11, bold: true });
        s += box(x + 200, y + 30, 120, 32, '閉域網（mpls）', { c: 'k', size: 11 }) + box(x + 200, y + 150, 120, 32, 'インターネット', { c: 'k', size: 11 }) + box(x + 380, y + 90, 80, 40, '本社', { c: 'k', size: 11, bold: true });
        s += wire(x + 130, y + 100, x + 200, y + 46) + wire(x + 130, y + 120, x + 200, y + 166) + wire(x + 320, y + 46, x + 380, y + 100) + wire(x + 320, y + 166, x + 380, y + 120);
        s += t(x + 260, y + 22, '基幹・電話', { size: 11, fill: C.blue, anchor: 'middle', bold: true }) + t(x + 260, y + 200, 'Microsoft 365（拠点から直接）', { size: 11, fill: C.blue, anchor: 'middle', bold: true });
        return s; },
        note: ['mpls に restrict（閉域網 ⇔ インターネットのトンネルを張らない）。', 'そのほかの Web は、オーバーレイの中を通って本社のプロキシへ。'] },
      { head: '閉域網の損失が 2%（SLA 1% 超え）→ 基幹・電話は biz-internet のトンネルへ', tone: 'g', h: 200, draw: (x, y) => {
        let s = box(x + 20, y + 80, 110, 40, '拠点 WAN Edge', { c: 'k', size: 11, bold: true });
        s += box(x + 200, y + 20, 120, 32, ['閉域網（損失 2%）'], { c: 'r', size: 11 }) + box(x + 200, y + 140, 120, 32, 'インターネット', { c: 'g', size: 11 }) + box(x + 380, y + 80, 80, 40, '本社', { c: 'k', size: 11, bold: true });
        s += wire(x + 130, y + 90, x + 200, y + 36, { c: 'r', dash: true }) + wire(x + 130, y + 110, x + 200, y + 156, { c: 'g', w: 2.4 }) + wire(x + 320, y + 36, x + 380, y + 90, { c: 'r', dash: true }) + wire(x + 320, y + 156, x + 380, y + 110, { c: 'g', w: 2.4 });
        return s; },
        note: ['BFD でトンネルごとに損失・遅延・ジッタを測り、しきい値を超えたアプリケーションを移す。', '両方のトンネルが張られているので、経路の再計算を待たない。'] },
    ]) }],
    'eigrp-passive-wan': [{ fig: cmp('passive の IF では Hello を送らないので、隣接ができない', [
      { head: '今: passive-interface default で、WAN の Gi0/0/0 も passive', tone: 'r', h: 180, draw: (x, y) => {
        const c = chain(x + 60, y + 80, 170, [['router', 'HQ-R1', '172.16.22.1'], ['router', 'BR22-R1', '!Gi0/0/0 passive'], ['switch', '拠点 LAN', 'Gi0/0/1 passive']]);
        return c.s + c.go(0, 1, { c: 'r', ng: true, trim: [4, 30] }) + t(x + 145, y + 52, 'Hello', { size: 11, fill: C.red, anchor: 'middle' }); },
        note: ['show ip eigrp neighbors: 両方とも相手がいない（WAN の ping は通る）。', 'show ip protocols の Passive Interface(s) に Gi0/0/0。'] },
      { head: '修正後: no passive-interface Gi0/0/0（LAN 側は passive のまま）', tone: 'g', h: 180, draw: (x, y) => {
        const c = chain(x + 60, y + 80, 170, [['router', 'HQ-R1', '172.16.22.1'], ['router', 'BR22-R1', 'スタブ'], ['switch', '拠点 LAN', 'Gi0/0/1 passive']]);
        return c.s + c.go(0, 1, { c: 'g', trim: [4, 4] }) + t(x + 145, y + 52, 'Hello・経路', { size: 11, fill: C.green, anchor: 'middle' }); },
        note: ['HQ-R1 に 10.22.0.0/24 が D（AD 90）で載る。', 'スタブなので、本社の経路が消えても BR22-R1 に Query は来ない。'] },
    ]) }],
    'mcast-pim-missing-hop': [{ fig: cmp('Join は PIM の隣接を 1 ホップずつ RP へ進む。途中に PIM のない IF があると止まる', [
      { head: '今: HQ-R1 の Gi0/0/3 に PIM がなく、BR31-R1 の Join が先に届かない', tone: 'r', h: 190, draw: (x, y) => {
        const c = chain(x + 50, y + 90, 130, [['l3', 'CORE1', 'RP'], ['router', 'HQ-R1', '!Gi0/0/3 PIM なし'], ['router', 'BR31-R1', '(*,G) あり'], ['pc', '受信 PC', 'IGMP 参加']]);
        return c.s + c.go(2, 1, { c: 'r', ng: true, trim: [4, 30] }) + t(x + 245, y + 60, '(*,239.1.1.1) Join', { size: 11, fill: C.red, anchor: 'middle' }) + c.go(3, 2, { c: 'b' }) + t(x + 375, y + 60, 'Report', { size: 11, fill: C.blue, anchor: 'middle' }); },
        note: ['BR31-R1: show ip pim neighbor が空、(S,G) がなく転送 0。', 'HQ-R1: show ip pim interface に Gi0/0/3 がない（回線の張り替えで IF が変わった）。'] },
      { head: '修正後: Gi0/0/3 に ip pim sparse-mode → RP 経由で届き、送信元の木（T）に切り替わる', tone: 'g', h: 190, draw: (x, y) => {
        const c = chain(x + 50, y + 90, 130, [['l3', 'CORE1', 'RP'], ['router', 'HQ-R1', 'Gi0/0/3 PIM'], ['router', 'BR31-R1', '(S,G) T'], ['pc', '受信 PC']]);
        return c.s + c.go(0, 3, { c: 'g', trim: [4, 4] }) + t(x + 245, y + 60, '映像 239.1.1.1', { size: 11, fill: C.green, anchor: 'middle' }); },
        note: ['張り替えでは IF の設定を丸ごと移し、PIM の隣接と受信を確認の項目に入れる。'] },
    ]) }],
  });
})();
