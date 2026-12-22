// 解説の図: content/zz-debrief-14.js の課題（NAT）
(function () {
  const { t, C, box, arrow, wire, zone, ng, ok, num, table, seq } = NW.K, K = NW.K, { cmp, chain, node, ln, fl, mark, at, tag, acl } = NW.DF;
  // 処理の段（左から右へ）。stages = [[名前, 色]]、pkts = 各段の後のパケット（[送信元, 宛先, 色]）
  const pipe = (x, y, stages, pkts, o = {}) => { const w = o.w || 96, g = o.g || 28, fs = o.fs || 11; let s = '';
    stages.forEach(([n, c], i) => { const bx = x + i * (w + g); s += box(bx, y, w, 40, n, { c: c || 'w', size: fs, bold: true });
      if (i < stages.length - 1) s += arrow(bx + w + 2, y + 20, bx + w + g - 2, y + 20, { c: 'k', w: 1.4 }); });
    pkts.forEach(([a, b, c], i) => { if (!a) return; const bx = x + i * (w + g); s += t(bx + w / 2, y + 60, a, { size: 10, anchor: 'middle', fill: c === 'r' ? C.red : C.ink }) + t(bx + w / 2, y + 74, '→ ' + b, { size: 10, anchor: 'middle', fill: c === 'r' ? C.red : C.ink }); });
    return s; };

  // 公開 Web の構成。to = NAT の転送先（'10' | '20'）
  const pub = (x, y, to, c) => { const e = node(x + 50, y + 80, 'pc', 'EXT-PC', { sub: '198.51.100.77' }), r = node(x + 230, y + 80, 'router', 'EDGE-RT01', { sub: '公開 203.0.113.5' }),
      w1 = node(x + 410, y + 30, 'server', 'WEB01', { sub: '!.10（停止）' }), w2 = node(x + 410, y + 150, 'server', 'WEB02', { sub: '.20（新）' });
    return e.s + r.s + w1.s + w2.s + ln(e, r) + ln(r, w1, { dash: true }) + ln(r, w2) + fl(e, r, { c: 'b', label: '443' }) + (to === '10' ? fl(r, w1, { c: 'r', ng: true, trim: [8, 34] }) : fl(r, w2, { c: 'g', off: 16 })) + tag(r.x, y + 160, `NAT → 192.168.10.${to}:443`, c, { anchor: 'middle' }); };

  // SIP の 3 者
  const A3 = x => [['電話 301', x + 60], ['BR-RT20', x + 240], ['クラウド PBX', x + 410]];

  NW.setDebriefFigs({
    'nat-acl-order': [{ fig: cmp('外 → 内のパケットは 受信 ACL → NAT（宛先の変換）→ ルーティング の順。ACL は変換前のアドレスで書く', [
      { head: '原因 1: 受信 ACL の 10 行目が変換後の宛先 192.168.10.20 で書かれていて一致しない', tone: 'r', h: 250, draw: (x, y) => acl(x, y, '198.51.100.77 → 203.0.113.5:443（変換前）', [
        ['10 permit tcp any host 192.168.10.20 eq 443', '0', 'skip'],
        ['20 deny ip any any log', '増える', 'hit'],
      ], { w: 320 }) + t(x + 30, y + 170, 'ACL で止まるので NAT まで届かない', { size: 11, fill: C.red, bold: true }),
        note: ['ACL を評価する時点では、宛先はまだ公開アドレス 203.0.113.5 です。', '確認: show access-lists OUTSIDE-IN で 10 行目のマッチ数が 0、20 行目だけ増える。拒否ログの宛先が 203.0.113.5(443)。', '修正: 5 permit tcp any host 203.0.113.5 eq 443 を番号指定で挿入し、no 10。ACL を外して直すと、その間はすべて通ります。'] },
      { head: '原因 2: ACL を直すと NAT まで届くが、転送先が停止した WEB01（.10）のまま', tone: 'a', h: 250, draw: (x, y) => pub(x, y, '10', 'r'),
        note: ['ACL だけ直してもまだタイムアウトします。原因が 2 つ重なっていて、1 つ目を直すまで 2 つ目は見えません。', '確認: show ip nat translations に Outside 198.51.100.77:51544 の行が出る（= ACL は通った）が、Inside local が 192.168.10.10:443。'] },
      { head: '修正後: 転送先を 192.168.10.20 に直す → HTTP/2 200', tone: 'g', h: 250, draw: (x, y) => pub(x, y, '20', 'g'),
        note: ['社内から WEB02 に直接つなぐ確認では ACL も NAT も通らないので、どちらの誤りも見つかりません。公開サーバの作業は社外側から確認します。'] },
      { head: 'show ip nat translations の列', tone: 'k', h: 170, draw: (x, y) => table(x + 20, y + 10, [100, 136, 208], [['列', '値', '意味'], ['Inside global', '203.0.113.5:443', '社内機器を外から見たアドレス'], ['Inside local', '192.168.10.20:443', '社内機器に実際に付いているアドレス'], ['Outside local', '198.51.100.77:51544', '相手（内から見た）'], ['Outside global', '198.51.100.77:51544', '相手（外から見た）']], { rh: 26, size: 11 }),
        note: ['inside / outside は機器が NAT のどちら側にいるか、local / global はどちら側から見たアドレスか、です。', '相手のアドレスは変換していないので、Outside の 2 列は同じ値です。'] },
    ]) }],
    'nat-hairpin-dns': [{ fig: cmp('IOS の静的 NAT は、outside で受けたパケットの宛先しか変換しない。社内から公開アドレスに送ると変換されない', [
      { head: '今回: PC-01 → 203.0.113.5 は inside の Gi0/1 で受けるので宛先が変わらず、外へ出ていく', tone: 'r', h: 260, draw: (x, y) => { const pc = node(x + 60, y + 50, 'pc', 'PC-01', { sub: '192.168.10.51' }), w = node(x + 60, y + 170, 'server', 'WEB02', { sub: '192.168.10.20' }), r = node(x + 250, y + 110, 'router', 'EDGE-RT01', { sub: 'Gi0/1 inside' }), i = node(x + 420, y + 110, 'cloud', 'インターネット');
        return pc.s + w.s + r.s + i.s + ln(pc, r) + ln(w, r) + ln(r, i) + fl(pc, r, { c: 'b', label: '宛先 203.0.113.5' }) + fl(r, i, { c: 'r', ng: true, trim: [8, 34], label: '変換なし' }); },
        note: ['PC は DNS（インターネットの答え）で www.example.co.jp = 203.0.113.5 を得て、GW の EDGE-RT01 へ送ります。', 'ルータは 203.0.113.5 を外側の直結ネットワーク宛てとして送り出し、WEB02 には届きません。', '確認: nslookup が 203.0.113.5、Test-NetConnection 192.168.10.20 -Port 443 は成功。'] },
      { head: '修正: スプリット DNS（社内 DNS01 では www.example.co.jp = 192.168.10.20）', tone: 'g', h: 260, draw: (x, y) => { const pc = node(x + 60, y + 110, 'pc', 'PC-01'), d = node(x + 300, y + 30, 'server', 'DNS01', { sub: '192.168.10.53' }), w = node(x + 300, y + 170, 'server', 'WEB02', { sub: '192.168.10.20' });
        return pc.s + d.s + w.s + ln(pc, d) + ln(pc, w) + fl(pc, d, { c: 'b', label: 'www は？ → .20', off: -16 }) + fl(pc, w, { c: 'g', label: '同じサブネットへ直接', off: 16, loff: -16 }); },
        note: ['DNS01 に www.example.co.jp だけのゾーンを作り、@ の A レコードを 192.168.10.20 にします。example.co.jp 全体を作ると、MX など他のレコードも社内で持つ必要が出ます。', 'PC にキャッシュされた 203.0.113.5 は ipconfig /flushdns で消します。', 'ルータでヘアピン NAT を組む方法は、送信元もルータのアドレスに変換する必要があり、ルータの負荷が増え、WEB02 のログは全員がルータのアドレスになります。'] },
    ]) }],
    'nat-vpn-exemption': [{ fig: cmp('IOS の内 → 外は NAT（送信元の変換）が先、crypto map の暗号化の判定が後', [
      { head: '今回: 本社宛ても NAPT で 198.51.100.15 に変換され、暗号化対象 ACL VPN-HQ に一致しない', tone: 'r', h: 170, draw: (x, y) => pipe(x + 10, y + 20, [['PC から受信', 'w'], ['NAT-SRC: 10', 'r'], ['VPN-HQ と比較', 'w'], ['暗号化されない', 'r']], [['10.15.0.21', '10.0.5.20'], ['198.51.100.15', '10.0.5.20', 'r'], ['不一致', 'インターネットへ', 'r']], { w: 98, g: 18 }),
        note: ['NAT-SRC 10 permit ip 10.15.0.0 0.0.0.255 any に本社宛ても一致します。', '確認: show crypto isakmp sa は QM_IDLE（Phase 1 は確立）、show crypto ipsec sa の #pkts encaps: 0、show ip nat translations に 10.0.5.20 宛ての行。'] },
      { head: '修正: NAT-SRC の先頭に 5 deny ip 10.15.0.0 0.0.0.255 10.0.0.0 0.0.255.255', tone: 'g', h: 230, draw: (x, y) => pipe(x + 10, y + 20, [['本社宛て', 'w'], ['NAT-SRC: 5 deny', 'g'], ['VPN-HQ に一致', 'g'], ['暗号化', 'g']], [['10.15.0.21', '10.0.5.20'], ['10.15.0.21', '10.0.5.20'], ['', '']], { w: 98, g: 18 })
          + pipe(x + 10, y + 120, [['インターネット宛て', 'w'], ['NAT-SRC: 10', 'k'], ['VPN-HQ 不一致', 'w'], ['NAPT で外へ', 'k']], [['10.15.0.21', '8.8.8.8'], ['198.51.100.15', '8.8.8.8'], ['', '']], { w: 98, g: 18, fs: 10 }),
        note: ['NAT の ACL の deny は「破棄」ではなく「変換しない」です。', 'NAT 除外と暗号化対象は組なので、片方を変えたらもう片方も見直します。', '修正後は古い変換が残ることがあるので、該当行を消すか clear ip nat translation *（利用の少ない時間）。'] },
    ]) }],
    'nat-pat-exhaustion': [{ fig: cmp('NAPT は 1 つのグローバルアドレスを送信元ポートで分ける。1 アドレス・1 プロトコルあたり 64,512 ポートまで', [
      { head: '今回: 203.0.113.2 の 1 個だけ。始業時に変換が 64,503 で上限、新しい通信にポートを割り当てられない', tone: 'r', h: 190, draw: (x, y) => { const sc = 280 / 260000; let s = '';
        [['使えるポート', 64512, 'k', '64,512（1024〜65535）'], ['ピーク時の変換', 64503, 'r', '64,503 → Misses 218,840'], ['必要な数', 80000, 'a', '2,000 名 × 40 = 80,000']].forEach(([n, v, c, l], i) => { const yy = y + 16 + i * 40; s += t(x + 20, yy + 15, n, { size: 11 }) + box(x + 120, yy, v * sc, 22, '', { c, r: 0 }) + t(x + 126 + v * sc, yy + 15, l, { size: 11, fill: c === 'r' ? C.red : C.ink }); });
        return s; },
        note: ['確認: show ip nat statistics の変換数と Misses、ログの %NAT-6-ADDR_ALLOC_FAILURE（08:52〜08:58）。', '「特定の時間だけ」「多くのセッションを張るサイトだけ」は枯渇でよく見る症状です。昼にはセッション数が減るので起きません。'] },
      { head: '修正: 未使用の 203.0.113.17〜.20 でプールを作り overload → 4 × 64,512 = 258,048', tone: 'g', h: 190, draw: (x, y) => { const sc = 280 / 260000; let s = '';
        [['使えるポート', 258048, 'g', '258,048'], ['ピーク時の変換', 81244, 'k', '81,244、Misses 0']].forEach(([n, v, c, l], i) => { const yy = y + 16 + i * 40; s += t(x + 20, yy + 15, n, { size: 11 }) + box(x + 120, yy, v * sc, 22, '', { c, r: 0 }) + t(x + 126 + v * sc, yy + 15, l, { size: 11, fill: C.ink }); });
        return s + t(x + 20, y + 120, 'ip nat pool PAT-POOL 203.0.113.17 203.0.113.20 netmask 255.255.255.248', { size: 11, fill: C.green }) + t(x + 20, y + 140, 'ip nat inside source list NAT-SRC pool PAT-POOL overload', { size: 11, fill: C.green }); },
        note: ['最低限は 80,000 ÷ 64,512 = 1.24 → 2 アドレス。割り当て済みの 4 個で約 3 倍の余裕。', 'overload を付けないと 1 対 1 の動的 NAT になり、4 人しか同時に使えません。', 'ip nat translation udp-timeout 86400 は既定の 300 秒に戻し、使い終わった UDP のポートを早く空けます。変換数も監視します。'] },
    ]) }],
    'nat-sip-alg-capture': [{ fig: cmp('NAT が書き換えるのは IP ヘッダとポートだけ。SIP の本文（SDP の c= と m=）にある音声の宛先は変わらない', [
      { head: '今回: SIP ALG を無効にしたので、200 OK の c= が 192.168.30.31 のまま PBX に届く', tone: 'r', h: 230, draw: (x, y) => seq([['電話 301', x + 60], ['クラウド PBX', x + 420]], [
        ['クラウド PBX', '電話 301', 'INVITE（c=203.0.113.50 m=audio 30000）', 'b'],
        ['電話 301', 'クラウド PBX', '200 OK（c=192.168.30.31 m=audio 16384）', 'r'],
        ['電話 301', 'クラウド PBX', 'RTP（こちらの声）→ 届く', 'g'],
        ['クラウド PBX', '電話 301', 'RTP 宛先 192.168.30.31 → 届かない', 'r', { x: true }],
      ], { y: y + 10, gap: 38 }),
        note: ['間の BR-RT20（ALG 無効）は IP ヘッダの送信元だけを 198.51.100.20 に変換し、SDP の中は変えません。', '相手には声が届き、こちらには相手の声が聞こえない（片通話）。信号（SIP）と音声（RTP）は別々の通信です。', '確認: BR-RT20 外側のキャプチャ、フィルタ sip → 200 OK の Connection Information が 192.168.30.31。フィルタ rtp → 電話 → PBX の向きしかない。'] },
      { head: '修正: ip nat service sip udp port 5060（ALG を有効に戻す）', tone: 'g', h: 230, draw: (x, y) => seq(A3(x), [
        ['電話 301', 'BR-RT20', '200 OK（c=192.168.30.31）', 'b'],
        ['BR-RT20', 'クラウド PBX', '200 OK（c=198.51.100.20）', 'g'],
        ['クラウド PBX', 'BR-RT20', 'RTP → 198.51.100.20', 'g'],
        ['BR-RT20', '電話 301', 'RTP → 192.168.30.31', 'g'],
      ], { y: y + 10, gap: 38 }),
        note: ['ALG は SDP の中のアドレスを書き換え、RTP 用の変換（198.51.100.20:16384 ↔ 192.168.30.31:16384）も用意します。', '端末や PBX の NAT 対策（STUN、SBC など）と ALG を併用すると二重に書き換えて壊れるので、どちらか一方にそろえます。TLS で暗号化された SIP は ALG では直せません。'] },
    ]) }],
    'nat-overlap-merge': [{ fig: cmp('同じ 192.168.1.0/24 どうしは相手を区別できない。お互いに相手を別のアドレスに見せる NAT をそれぞれのルータで行う', [
      { head: 'NAT なし: PC は宛先 192.168.1.10 を自分のサブネットと判断し、ルータに送らない', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 50, y + 60, 190, [['pc', 'A 社 PC', '192.168.1.50'], ['router', 'A-RT'], ['cloud', 'VPN']]);
        return c.s + t(x + 20, y + 140, '宛先 192.168.1.10 → 自分の LAN に ARP で探す → A 社の .10（無い）', { size: 11, fill: C.red }) + c.go(0, 1, { c: 'r', ng: true, trim: [10, 40], label: '送られない' }); },
        note: ['ルータの経路をどう書いても、パケットがルータまで来ないので区別できません。'] },
      { head: 'NAT あり: A 社から B 社は 10.202.1.0/24、B 社から A 社は 10.201.1.0/24 に見える', tone: 'g', h: 230, draw: (x, y) => { const c = chain(x + 30, y + 50, 135, [['pc', 'A 社 PC'], ['router', 'A-RT'], ['router', 'B-RT'], ['server', 'B-SRV']]); let s = c.s + t((c.X[1] + c.X[2]) / 2, y + 70, 'IPsec', { size: 11, anchor: 'middle', fill: C.sub }) + [0, 1, 2].map(i => c.go(i, i + 1, { c: 'b' })).join('');
        [['①', '192.168.1.50', '10.202.1.10'], ['②', '10.201.1.50', '10.202.1.10'], ['③', '10.201.1.50', '192.168.1.10']].forEach(([n, a, b], i) => { const cx = (c.X[i] + c.X[i + 1]) / 2; s += t(cx, y + 124, n, { size: 12, anchor: 'middle', bold: true }) + t(cx, y + 142, a, { size: 10, anchor: 'middle' }) + t(cx, y + 156, '→ ' + b, { size: 10, anchor: 'middle' }); });
        return s + t(x + 20, y + 190, 'A-RT は送信元を、B-RT は宛先を変換（ホスト部はそのまま）', { size: 11, fill: C.sub }); },
        note: ['A-RT: ip nat inside source static network 192.168.1.0 10.201.1.0 /24（実際は route-map で宛先が 10.202.1.0/24 のときだけ）。', 'VPN の暗号化対象は変換後の 10.201.1.0/24 ⇔ 10.202.1.0/24。', '各社のルータは自分の側の変換だけを持つので、両社の担当が別々に作業できます。DNS は変換後のアドレスで引けるようにします。'] },
    ]) }],
  });
})();
