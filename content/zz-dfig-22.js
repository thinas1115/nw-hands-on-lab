// 解説の図: content/22-lv1-gap-2.js の課題（スキルツリー Lv1 で課題がなかった段）
(function () {
  const { t, C, box, arrow, wire, dev, table, ng } = NW.K, { cmp, chain, tag, acl } = NW.DF;
  const FC = { r: C.red, g: C.green, b: C.blue, k: C.sub };
  // chain の i → j の矢印と、その上（右向き）・下（左向き）の文字
  const go2 = (c, y0, i, j, label, col = 'b', o = {}) => c.go(i, j, Object.assign({ c: col }, o)) + (label ? t((c.X[i] + c.X[j]) / 2, j > i ? y0 - 26 : y0 + 34, label, { size: 11, anchor: 'middle', fill: FC[col] }) : '');

  // 2 台を 2 本のリンクで結ぶ（LAG）。st = ['ok' | 'down', ...]
  const lag2 = (x, y, st, labs) => {
    const xa = x + 70, xb = x + 380;
    let s = dev(xa, y, 'l3', 'DS1') + dev(xb, y, 'switch', 'SW-OSK-02', { sub: '3F' });
    [-7, 7].forEach((dy, i) => { s += wire(xa + 32, y + dy, xb - 32, y + dy, { c: st[i] === 'down' ? 'r' : 'g', dash: st[i] === 'down' }); });
    s += `<ellipse cx="${xb - 52}" cy="${y}" rx="8" ry="16" fill="none" stroke="${C.sub}" stroke-width="1.4"/>`;
    s += t((xa + xb) / 2, y - 16, labs[0], { size: 11, anchor: 'middle', fill: st[0] === 'down' ? C.red : C.green });
    s += t((xa + xb) / 2, y + 26, labs[1], { size: 11, anchor: 'middle', fill: st[1] === 'down' ? C.red : C.green });
    if (st[1] === 'down') s += ng((xa + xb) / 2 + 70, y + 13);
    return s;
  };

  NW.setDebriefFigs({
    'layer-headers-router': [{ fig: cmp('Ethernet のヘッダは区間ごとに付け直し、IP のヘッダは TTL だけ変わる', [
      { head: '同じ SYN を 2 か所でキャプチャした', tone: 'k', h: 150, draw: (x, y) => { const c = chain(x + 50, y + 60, 190, [['pc', 'PC-21', '10.20.1.21'], ['router', 'BR-R1'], ['router', 'HQ-R1']], { colors: ['b', 'b'] });
        return c.s + t((c.X[0] + c.X[1]) / 2, y + 40, '区間 A', { size: 12, anchor: 'middle', fill: C.blue, bold: true }) + t((c.X[1] + c.X[2]) / 2, y + 40, '区間 B（広域イーサネット）', { size: 12, anchor: 'middle', fill: C.blue, bold: true }); },
        note: ['A は PC-21 の NIC、B は BR-R1 Gi0/1 のミラーです。', '宛先の WEB01（10.0.20.10）は HQ-R1 の先にあります。'] },
      { head: 'ヘッダの値: 変わったのは MAC アドレス 2 つと TTL', tone: 'b', h: 230, draw: (x, y) => table(x + 20, y + 10, [110, 165, 165], [['項目', '区間 A', '区間 B'], ['送信元 MAC', 'PC-21', 'BR-R1 Gi0/1'], ['宛先 MAC', 'BR-R1 Gi0/0', 'HQ-R1 Gi0/1'], ['送信元 IP', '10.20.1.21', '10.20.1.21'], ['宛先 IP', '10.0.20.10', '10.0.20.10'], ['TTL', '128', '127'], ['宛先ポート', '80', '80']], { rh: 26, size: 11, hl: (i, j) => j === 2 && [1, 2, 5].includes(i) ? 'b' : null }),
        note: ['L2（Ethernet）: 同じネットワークの次の機器に届けるためのヘッダ。ルータが区間ごとに付け直します。', 'L3（IP）: 最後の宛先まで同じ。ルータは TTL を 1 減らします。', 'L4（TCP）: ポート番号は変わりません。'] },
    ]) }],
    'duplex-status-read': [{ fig: cmp('片側固定・片側 auto だと、auto の側は半二重を選ぶ', [
      { head: '今: スイッチ a-half（auto）、プリンタ 全二重 固定 → 衝突と再送', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 80, y + 70, 300, [['switch', 'SW-SOM-01', '!a-half a-100'], ['pc', 'PRN-02', '100 / 全二重 固定']], { labels: [''] });
        return c.s + go2(c, y + 70, 0, 1, 'スイッチが送信中', 'b') + go2(c, y + 70, 1, 0, '全二重なので同時に送る', 'r') + tag(c.X[0], y + 140, 'late collision 3170', 'r', { anchor: 'middle' }); },
        note: ['プリンタは固定なので、ネゴシエーションの情報を送りません。', 'スイッチは信号から速度（100）だけ判定し、Duplex は半二重を選びます。', '!半二重のスイッチは、プリンタの送信を衝突と判定して止め、再送します。'] },
      { head: '直し方: 両端を同じ方式にする（両端 auto が一般的）', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 80, y + 70, 300, [['switch', 'SW-SOM-01', 'a-full a-1000'], ['pc', 'PRN-02', 'auto']], { colors: ['g'] });
        return c.s + t((c.X[0] + c.X[1]) / 2, y + 50, '両端 auto → 共通の最も高い組み合わせ', { size: 11, anchor: 'middle', fill: C.green }); },
        note: ['プリンタを auto に戻すか、スイッチ側も speed 100 / duplex full に固定します。どちらにするかは手順書・担当者が決めます。', '確認: show interfaces status の Duplex 欄が full（a-full）。'] },
    ]) }],
    'dot1x-status-read': [{ fig: cmp('認証の失敗は「拒否された」か「サーバが応答しない」かで疑う場所が変わる', [
      { head: '今: RAD1 が応答して拒否（reject）→ 端末側を疑う', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 50, y + 70, 190, [['pc', 'PC-KR07', '入れ替えた PC'], ['switch', 'SW-KR-01', '!Gi1/0/7 Unauthorized'], ['server', 'RAD1', 'State UP']]);
        return c.s + go2(c, y + 70, 0, 1, 'EAPOL', 'b') + go2(c, y + 70, 1, 2, 'Access-Request', 'b') + go2(c, y + 70, 2, 1, 'Access-Reject', 'r'); },
        note: ['show aaa servers: State UP、timeouts 0、reject が増える。', 'ほかの席の PC は Auth なので、スイッチと RAD1 は正常です。', '連絡先: RADIUS の担当者（認証ログで拒否の理由を見る）。'] },
      { head: '比較: RAD1 が応答しない（止まっている・共有鍵が違う）→ 経路・サーバを疑う', tone: 'k', h: 190, draw: (x, y) => { const c = chain(x + 50, y + 70, 190, [['pc', 'PC'], ['switch', 'SW-KR-01', 'Unauthorized'], ['server', 'RAD1', '!State DEAD']]);
        return c.s + go2(c, y + 70, 0, 1, 'EAPOL', 'b') + c.go(1, 2, { c: 'b', ng: true, trim: [4, 30] }) + t((c.X[1] + c.X[2]) / 2, y + 44, 'Access-Request', { size: 11, anchor: 'middle', fill: C.blue }); },
        note: ['show aaa servers: timeouts が増え、State が DEAD になります。', 'この場合はどの席の PC も認証できなくなります。'] },
    ]) }],
    'lag-summary-read': [{ fig: cmp('メンバが 1 本残れば Po1 は使える。ただし帯域は半分で、冗長性がない', [
      { head: '正常: Po1(SU)　Gi1/1/1(P)　Gi1/1/2(P)　BW 2000000 Kbit/sec', tone: 'g', h: 150, draw: (x, y) => lag2(x, y + 60, ['ok', 'ok'], ['Gi1/1/1 (P)', 'Gi1/1/2 (P)']),
        note: ['2 本を 1 本の論理リンク Po1 として使います。', 'STP は Po1 を 1 本と見るので、どちらもブロックしません。'] },
      { head: '今: Po1(SU)　Gi1/1/1(P)　Gi1/1/2(D)　BW 1000000 Kbit/sec', tone: 'r', h: 170, draw: (x, y) => lag2(x, y + 60, ['ok', 'down'], ['Gi1/1/1 (P)', 'Gi1/1/2 (D) notconnect']),
        note: ['Po1 は Gi1/1/1 だけで通信を続けるので、問い合わせは来ません。', '!Gi1/1/1 も切れると、3F は拠点のほかの場所と通信できなくなります。', 'D は物理リンクの down です。対向・SFP の Rx パワー・ケーブルを確かめます。'] },
    ]) }],
    'acl-hit-direction-read': [{ fig: cmp('ACL は付いた IF と方向で照合し、上の行から見て最初に一致した行で決まる', [
      { head: 'TO-SRV は Vlan20 の out: サーバ VLAN に送り出すときに照合する', tone: 'k', h: 170, draw: (x, y) => { const c = chain(x + 40, y + 70, 200, [['pc', 'PC-15', '10.1.10.15'], ['l3', 'L3SW1'], ['server', 'KINTAI2', '10.1.20.30']]);
        return c.s + tag((c.X[1] + c.X[2]) / 2, y + 100, 'Vlan20 out: TO-SRV', 'b', { anchor: 'middle' }) + c.go(0, 2, { c: 'b', ng: true, trim: [4, 40] }) + t((c.X[0] + c.X[1]) / 2, y + 44, 'TCP 443', { size: 11, anchor: 'middle', fill: C.blue }); },
        note: ['show ip interface Vlan20 の Outgoing access list is TO-SRV で確かめます。', 'ルーティングの後、Vlan20 から出るところで照合します。'] },
      { head: 'PC-15 → 10.1.20.30 TCP 443 は行 30 に一致して破棄（試すたびに matches が増える）', tone: 'r', h: 250, draw: (x, y) => acl(x + 10, y + 6, 'PC-15 → 10.1.20.30 TCP 443', [['10 permit tcp 10.1.10.0/24 → host 10.1.20.20 eq 443', '5121', 'skip'], ['20 permit udp any → host 10.1.20.53 eq domain', '2048', 'skip'], ['30 deny ip 10.1.10.0/24 → 10.1.20.0/24', '212 → 216', 'hit'], ['40 permit ip any any', '88412', 'none']], { w: 330 }),
        note: ['ワイルドカード 0.0.0.255 は /24 と同じ範囲です（図では /24 と書いています）。', '行 10 は 10.1.20.20 だけを許可しているので、新しいサーバには一致しません。', '!増えた行が、その通信を止めている行です。'] },
    ]) }],
    'wlan-client-triage': [{ fig: cmp('無線 LAN は段を順に進んで通信できるようになる。止まった段で連絡先が決まる', [
      { head: '接続の段と、3 台が止まっている場所', tone: 'k', h: 210, draw: (x, y) => {
        const B = [['A 電波・SSID', 'アソシエーション'], ['B 認証', '802.1X'], ['C IP の学習', 'DHCP'], ['通信できる', '']];
        let s = '';
        B.forEach(([a, b], i) => { s += box(x + 14 + i * 112, y + 20, 98, 46, b ? [a, b] : [a], { c: i === 3 ? 'g' : 'k', size: 11 }) + (i < 3 ? arrow(x + 113 + i * 112, y + 43, x + 125 + i * 112, y + 43, { c: 'k' }) : ''); });
        [['PC-W01', 'disconnected・SSID 見えず'], ['PC-W02', 'authenticating'], ['PC-W03', '169.254.88.17']].forEach(([p, v], i) => {
          const cx = x + 63 + i * 112; s += arrow(cx, y + 106, cx, y + 70, { c: 'r' }) + t(cx, y + 122, p, { size: 11, anchor: 'middle', fill: C.red, bold: true }) + t(cx, y + 138 + (i % 2) * 16, v, { size: 10, anchor: 'middle', fill: C.red });
        });
        return s; },
        note: ['PC-W01: 倉庫の奥に CORP-WLAN の電波が届いていない → 無線の担当（AP の配置）。', 'PC-W02: Signal 84% でも認証で止まる → 古いパスワード、RADIUS の認証ログ。', 'PC-W03: connected でも 169.254 → DHCP・VLAN の担当。'] },
    ]) }],
  });
})();
