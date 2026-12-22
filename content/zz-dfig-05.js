// 解説の図: content/zz-debrief-05.js の課題
(function () {
  const { t, C, box, arrow, wire, ng, ok } = NW.K, { cmp, chain, node, ln, fl, mark, tw } = NW.DF;
  // ACL の行を上から並べ、パケットが最初に一致した行で止まる様子を描く。rows = [[行, マッチ数, 状態 'hit' | 'skip' | 'none']]
  const acl = (x, y, pktLabel, rows, o = {}) => {
    let s = box(x + 10, y + 14, 200, 30, pktLabel, { c: 'b', size: 11, bold: true });
    rows.forEach(([line, cnt, st], i) => {
      const ry = y + 66 + i * 40, c = st === 'hit' ? (o.hitColor || 'r') : st === 'skip' ? 'w' : 'k';
      s += box(x + 10, ry, 350, 30, line, { c, size: 11, align: 'left', dash: st === 'skip' }) + t(x + 372, ry + 19, cnt, { size: 11, fill: C.sub });
    });
    const hit = rows.findIndex(r => r[2] === 'hit');
    s += arrow(x + 110, y + 44, x + 110, y + 64 + hit * 40, { c: hit ? 'k' : (o.hitColor || 'r'), w: 1.6 });
    return s + t(x + 372, y + 52, 'matches', { size: 10, fill: C.sub });
  };
  NW.setDebriefFigs({
    'acl-guest-dns': [{ fig: cmp('ACL は上の行から比べ、最初に一致した行で処理を終える', [
      { head: '今回: DNS（10.0.100.53 宛 UDP/53）が 10 行目の社内宛て deny に先に一致する', tone: 'r', h: 280, draw: (x, y) => acl(x, y, 'GUEST-PC → 10.0.100.53 UDP/53', [
        ['10 deny ip 10.50.0.0 0.0.0.255 10.0.0.0 0.255.255.255', '18234', 'hit'],
        ['20 permit udp any host 10.0.100.53 eq domain', '0', 'skip'],
        ['30 permit ip any any', '99102', 'none'],
        ['（暗黙の deny ip any any）', '', 'none']]),
        note: ['宛先 10.0.100.53 は 10.0.0.0/8 に含まれるので、10 行目に一致して deny で終わります。20 行目は評価されません。', 'Web が見られないのは、Web 通信（30 行目で許可）の前の名前解決が落ちているからです。', '確認: CORE-SW01 の show access-lists GUEST-IN の行末のマッチ数。許可したつもりの行が 0 なら、前の行で先に一致しています。'] },
      { head: '修正: 5 番で DNS の permit を 10 行目より前に入れ、20 行目は no 20 で消す', tone: 'g', h: 280, draw: (x, y) => acl(x, y, 'GUEST-PC → 10.0.100.53 UDP/53', [
        ['5 permit udp 10.50.0.0 0.0.0.255 host 10.0.100.53 eq domain', '', 'hit'],
        ['10 deny ip 10.50.0.0 0.0.0.255 10.0.0.0 0.255.255.255', '', 'skip'],
        ['30 permit ip any any', '', 'none'],
        ['（暗黙の deny ip any any）', '', 'none']], { hitColor: 'g' }),
        note: ['ip access-list extended GUEST-IN の中でシーケンス番号を付けて入れます。番号を付けないと末尾（40 番）に追加され、やはり 10 行目の後ろになります。', '社内宛ては引き続き 10 行目で拒否されます。'] },
    ]) }],
    'acl-design-server': [{ fig: cmp('サーバ保護 ACL は「具体的な許可 → サーバ宛ての残りを拒否 → それ以外は許可」の 3 段', [
      { head: 'Vlan10 の inbound ACL で、どの通信が通るか', tone: 'k', h: 320, draw: (x, y) => {
        const u = node(x + 60, y + 140, 'pc', 'ユーザ', { sub: '10.10.0.0/24' }), sw = node(x + 190, y + 140, 'l3', 'L3 スイッチ', { sub: 'Vlan10 in' });
        const S = [['Web 10.100.0.10', 'TCP 80 / 443 許可', 'g'], ['DNS 10.100.0.53', 'UDP・TCP 53 許可', 'g'], ['File 10.100.0.20', 'TCP 445 経理 /26 のみ', 'g'], ['他のサーバ宛て', 'deny（要件 5）', 'r'], ['インターネット・他拠点', 'permit（要件 6）', 'g']];
        let s = u.s + sw.s + ln(u, sw);
        S.forEach(([n, p, c], i) => { const yy = y + 36 + i * 52; s += box(x + 320, yy - 19, 150, 38, [n, p], { c: c === 'r' ? 'r' : 'w', size: 11 }) + arrow(x + 224, y + 140, x + 318, yy, { c, w: 1.6 }); });
        return s;
      }, note: ['許可する通信を具体的に書き、サーバセグメント宛ての残りを deny、最後に permit ip 10.10.0.0 0.0.0.255 any を置きます。', '最後の permit が無いと暗黙の deny でインターネットまで止まります。'] },
      { head: '経理チーム 10.10.0.0〜63 は /26（ワイルドカード 0.0.0.63）', tone: 'k', h: 170, draw: (x, y) => {
        const X = v => x + 20 + v * 1.7;
        return box(X(0), y + 50, 64 * 1.7, 34, ['0〜63 経理', '445 許可'], { c: 'g', size: 11 }) + box(X(64), y + 50, 192 * 1.7, 34, '64〜255（445 は deny）', { c: 'w', size: 11 })
          + [[0, 'start', 0], [63, 'end', -3], [64, 'start', 3], [255, 'end', 0]].map(([v, a, d]) => t((v === 63 ? X(64) : v === 255 ? X(256) : X(v)) + d, y + 104, String(v), { size: 10, anchor: a, fill: C.sub })).join('')
          + t(x + 20, y + 130, '64 アドレス = /26 → 255.255.255.255 − 255.255.255.192 = 0.0.0.63', { size: 11 });
      }, note: ['ワイルドカードは「ブロックサイズ − 1」です。0.0.0.64 は誤り。', '境界の確認: 10.10.0.63 は許可、10.10.0.64 は後ろの deny で拒否。'] },
      { head: 'ACL は戻りを覚えない: Vlan10 の inbound ACL は戻りパケットを評価しない', tone: 'a', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['pc', 'ユーザ'], ['l3', 'L3 スイッチ', 'Vlan10 in に ACL'], ['server', 'サーバ']]);
        return c.s + c.go(0, 1, { c: 'b', label: '評価する（in）' }) + c.go(2, 1, { c: 'k', label: '戻り', ly: 15 }) + c.go(1, 0, { c: 'k', label: '評価しない（out）', ly: 15 }); },
        note: ['IOS の ACL はステートレスで、セッションを覚えて戻りを自動許可する機能はありません。', 'ユーザ側 SVI の inbound に付けると、戻りは Vlan10 の outbound を通るのでこの ACL は関係しません。'] },
    ]) }],
    'nat-inside-missing': [{ fig: cmp('NAT は ip nat inside の IF で受け、ip nat outside の IF から出るパケットだけを変換する', [
      { head: '既存の VLAN 10: Gi0/1.10 は ip nat inside', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['pc', 'VLAN 10 の PC'], ['router', 'EDGE-RT01', 'Gi0/1.10 inside'], ['isp', 'ISP']]);
        return c.s + c.go(0, 1, { c: 'b', label: '送信元 10.10.0.x' }) + c.go(1, 2, { c: 'g', label: '203.0.113.2:ポート' }); },
        note: ['inside で受けて outside（Gi0/0）から出るので、NAT-SRC（10.0.0.0/8）に一致した送信元が 203.0.113.2 に変換されます（NAPT）。'] },
      { head: '新設の VLAN 40: Gi0/1.40 に ip nat inside が無い', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['pc', 'VLAN 40 の PC'], ['router', 'EDGE-RT01', '!Gi0/1.40 inside なし'], ['isp', 'ISP']]);
        return c.s + c.go(0, 1, { c: 'b', label: '送信元 10.40.0.15' }) + c.go(1, 2, { c: 'r', label: '10.40.0.15 のまま', trim: [10, 30], ng: true }); },
        note: ['NAT-SRC に含まれていても、受けた IF が inside でなければ変換されません。', '送信元がプライベートアドレスのまま ISP に出て、ISP で捨てられます。', '社内（他 VLAN）宛ては inside → inside で元々 NAT しないので、社内だけは通ります。'] },
      { head: '修正: interface Gi0/1.40 に ip nat inside', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['pc', 'VLAN 40 の PC'], ['router', 'EDGE-RT01', 'Gi0/1.40 inside'], ['isp', 'ISP']]);
        return c.s + c.go(0, 1, { c: 'b', label: '送信元 10.40.0.15' }) + c.go(1, 2, { c: 'g', label: '203.0.113.2:4101' }); },
        note: ['確認: show ip nat translations の Inside local に 10.40.0.x、Inside global に 203.0.113.2:ポート。show ip nat statistics の Inside interfaces に Gi0/1.40。'] },
    ]) }],
    'dhcp-relay-missing': [{ fig: cmp('DHCP DISCOVER はブロードキャスト。ルータを越えるには SVI のリレー（ip helper-address）が要る', [
      { head: '今回: Vlan30 に ip helper-address が無い', tone: 'r', h: 180, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['pc', '5F の PC', '0.0.0.0'], ['l3', 'CORE-SW01', '!Vlan30 helper なし'], ['server', 'DHCP01', '10.0.100.67']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'DISCOVER 255.255.255.255' }) + c.go(1, 2, { c: 'r', trim: [10, 30], ng: true }); },
        note: ['端末はまだアドレスを持たないので、DISCOVER は送信元 0.0.0.0・宛先 255.255.255.255 で送られます。', 'ブロードキャストは SVI を越えないので DHCP01 に届かず、PC は 169.254.x.x（APIPA）になります。', '確認: Vlan20 と Vlan30 の show running-config interface を並べる。DHCP01 のスコープ統計で 5F に要求が来ていない。'] },
      { head: '修正: Vlan30 に ip helper-address 10.0.100.67', tone: 'g', h: 200, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['pc', '5F の PC'], ['l3', 'CORE-SW01', 'Vlan30 10.1.30.1'], ['server', 'DHCP01', '10.0.100.67']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'DISCOVER（BC）' }) + c.go(1, 2, { c: 'b', label: 'giaddr=10.1.30.1' }) + c.go(2, 1, { c: 'g', label: 'OFFER', ly: 15 }) + c.go(1, 0, { c: 'g', label: 'OFFER', ly: 15 }); },
        note: ['SVI が DISCOVER を受け、DHCP サーバ宛てのユニキャストに作り直して転送します。', 'giaddr に受けた SVI のアドレス 10.1.30.1 が入り、サーバは giaddr で 10.1.30.0/24 のスコープを選びます。', '確認: PC で ipconfig /renew → 10.1.30.x。'] },
    ]) }],
    'dns-stale-cache': [{ fig: cmp('nslookup は OS のキャッシュを使わない。ping やブラウザは OS のキャッシュを使う', [
      { head: '今回: 同じ PC で nslookup は新 IP、ping は旧 IP になる', tone: 'r', h: 260, draw: (x, y) => {
        let s = box(x + 20, y + 30, 120, 32, 'nslookup', { c: 'w', size: 12, bold: true }) + box(x + 20, y + 150, 120, 32, 'ping・ブラウザ', { c: 'w', size: 12, bold: true });
        s += box(x + 180, y + 138, 150, 56, ['OS の DNS キャッシュ', 'portal → 10.0.100.30', '残り 61234 秒'], { c: 'a', size: 11 });
        const dns = node(x + 410, y + 46, 'server', 'DNS', { sub: '10.0.100.80 を返す' }), old = node(x + 410, y + 166, 'server', '旧サーバ', { sub: '!10.0.100.30（停止）' });
        s += dns.s + old.s + arrow(x + 142, y + 46, x + 388, y + 46, { c: 'g', label: '直接問い合わせる' }) + arrow(x + 142, y + 166, x + 178, y + 166, { c: 'b' }) + arrow(x + 332, y + 166, x + 368, y + 166, { c: 'r' }) + ng(x + 380, y + 172);
        return s;
      }, note: ['DNS の応答には TTL（キャッシュしてよい秒数）が付いていて、Windows の DNS Client は TTL の間、結果を覚えます。', 'nslookup はキャッシュを使わず DNS サーバに直接聞くので新 IP、ping は OS のキャッシュの旧 IP に接続します。', '確認: ipconfig /displaydns の Time To Live（残り秒数）。61234 秒 ≒ 17 時間。応急処置は ipconfig /flushdns。'] },
      { head: '移行の計画: 今の TTL 以上前に TTL を 300 に下げ、移行後に戻す', tone: 'g', h: 190, draw: (x, y) => {
        const P = [[30, 'TTL 86400 → 300', '移行の 1 日以上前'], [180, 'A レコード変更', '移行日'], [330, '最大 5 分で新 IP', 'キャッシュは最大 300 秒']], Y = y + 80;
        let s = arrow(x + 20, Y, x + 460, Y, { c: 'k', w: 1.6 }) + t(x + 460, Y + 20, '時間', { size: 10, anchor: 'end', fill: C.sub });
        P.forEach(([px, a, b], i) => { s += `<circle cx="${x + px + 40}" cy="${Y}" r="5" fill="${i === 1 ? C.blue : C.gray}"/>` + t(x + px + 40, Y - 16, a, { size: 11, anchor: 'middle', bold: true }) + t(x + px + 40, Y + 22, b, { size: 10, anchor: 'middle', fill: C.sub }); });
        return s + t(x + 20, Y + 64, '当日に TTL を下げても、長い TTL ですでにキャッシュされた分は消えない', { size: 11, fill: C.red });
      }, note: ['元の TTL が 86400（1 日）なら、移行の 1 日以上前に 300 に下げておくと、移行時点で各端末のキャッシュは最大 300 秒になります。', '移行後は TTL を元に戻します。TTL 0 はキャッシュされずサーバ負荷が上がり、機器によっては正しく扱いません。'] },
    ]) }],
  });
})();
