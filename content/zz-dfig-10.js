// 解説の図: content/zz-debrief-10.js の課題
(function () {
  const { t, C, box, arrow, wire, zone, ng, ok, num, seq, table, term, termAt, termMark, bar } = NW.K, { cmp, chain, node, ln, fl, mark, at, tag } = NW.DF;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(([i, c0, c1, col]) => termMark(A, lines[i], i, c0, c1, null, { color: col })).join(''); };

  // PC・CORE-SW01・DNS・ポータル。dns = PC が使う DNS（'10.0.0.35' | '10.0.0.53'）
  const dnsNet = (x, y, dns) => {
    const bad = dns === '10.0.0.35';
    const pc = node(x + 50, y + 110, 'pc', 'PC-SALES', { sub: '10.20.0.57' }), sw = node(x + 200, y + 110, 'l3', 'CORE-SW01', { sub: 'DHCP サーバ兼 GW' }),
      d = node(x + 410, y + 40, 'server', '社内 DNS', { sub: '10.0.0.53' }), p = node(x + 410, y + 190, 'server', 'ポータル', { sub: '10.0.0.80' });
    let s = pc.s + sw.s + d.s + p.s + ln(pc, sw) + ln(sw, d) + ln(sw, p);
    s += tag(x + 20, y + 22, `DHCP ACK  Option 6 (DNS) = ${dns}`, bad ? 'r' : 'g');
    s += fl(sw, p, { c: 'g', label: 'IP 直指定 → 届く', off: 16, loff: -16 });
    if (bad) s += box(x + 290, y + 96, 92, 40, ['10.0.0.35', '該当機器なし'], { c: 'r', size: 10, dash: true }) + arrow(sw.x + 34, sw.y, x + 286, sw.y, { c: 'r' }) + t(x + 388, y + 121, '応答なし', { size: 11, fill: C.red });
    else s += fl(sw, d, { c: 'g', label: 'DNS 応答あり', off: -16 });
    return s;
  };

  // 802.1X の 3 者（端末・スイッチ・RADIUS サーバ）
  const A3 = (x) => [['PC（Gi0/5）', x + 70], ['ACC-SW21', x + 220], ['NPS02', x + 370]];

  // QoS の 4 台
  const qosNet = (x, y, acc, rt) => chain(x + 40, y + 50, 125, [['phone', 'IP 電話', 'EF でマーク'], ['switch', 'ACC-BR03', acc], ['router', 'BR-RT03', rt], ['cloud', 'キャリア網', '契約 50M']]);
  // 帯域の横棒。scale = 1M あたりの px
  const bw = (x, y, parts, scale, label) => bar(x, y, parts.reduce((a, p) => a + p[0], 0) * scale, 22, parts.map(([v, c, l]) => [v / parts.reduce((a, p) => a + p[0], 0), c, l])) + t(x, y - 6, label, { size: 11, fill: C.sub });

  // 2.4GHz のチャネル（中心 2412 + 5(n-1) MHz、幅 約 22MHz）
  const ch24 = (x, y, hl) => { const fx = f => x + 20 + (f - 2400) * 5.2; let s = wire(fx(2400), y + 110, fx(2484), y + 110);
    for (let n = 1; n <= 13; n++) { const c = 2412 + 5 * (n - 1), on = hl.includes(n), col = on ? C.blue : '#cbd5e1';
      s += `<path d="M${fx(c - 11)},${y + 110} Q${fx(c)},${y + (on ? 20 : 40)} ${fx(c + 11)},${y + 110}" fill="none" stroke="${col}" stroke-width="${on ? 2.4 : 1.2}"/>` + t(fx(c), y + 128, String(n), { size: 11, anchor: 'middle', fill: on ? C.blue : C.sub, bold: on }); }
    return s + t(fx(2400), y + 148, '2.4GHz のチャネル番号（間隔 5MHz、1 チャネルの幅 約 22MHz）', { size: 11, fill: C.sub }); };

  NW.setDebriefFigs({
    'dhcp-dns-option-wrong': [{ fig: cmp('DHCP は IP アドレスと一緒に GW（Option 3）と DNS サーバ（Option 6）を配る', [
      { head: '今回: Option 6 が 10.0.0.35（53 の打ち間違い）。名前解決だけ失敗する', tone: 'r', h: 300, draw: (x, y) => dnsNet(x, y, '10.0.0.35'),
        note: ['PC は存在しない 10.0.0.35 に DNS の問い合わせを 2 秒おきに再送し、応答は 1 つも返りません。', 'IP 直指定で届くのは、アドレス・GW・経路は正しいからです。', '確認: PC のキャプチャでフィルタ dhcp → DHCP ACK の Option 6、フィルタ dns → 10.0.0.35 宛ての query だけで response が無い。CORE-SW01 の show running-config | section dhcp。'] },
      { head: '修正: ip dhcp pool VLAN20 → dns-server 10.0.0.53 10.0.0.54、PC で ipconfig /renew', tone: 'g', h: 300, draw: (x, y) => dnsNet(x, y, '10.0.0.53'),
        note: ['作業ログから元は 2 台配っていたので、2 台とも戻します。', '確認: PC で ipconfig /all の DNS Servers、nslookup portal.corp.local。'] },
      { head: 'DHCP を直しても、各 PC はリースを更新するまで古い DNS を使い続ける（例: リース 1 日）', tone: 'a', h: 200, draw: (x, y) => { const X = h => x + 100 + h * 14; let s = wire(X(0), y + 150, X(24), y + 150) + [0, 6, 12, 18, 24].map(h => t(X(h), y + 166, `${h}h`, { size: 11, anchor: 'middle', fill: C.sub })).join('');
        s += wire(X(3), y + 22, X(3), y + 150, { dash: true }) + t(X(3) + 4, y + 18, '設定を修正', { size: 11, fill: C.sub });
        [['PC-A', 3, 'renew'], ['PC-B', 8, '自動更新'], ['PC-C', 15, '自動更新']].forEach(([n, r, l], i) => { const yy = y + 40 + i * 34;
          s += t(x + 20, yy + 15, n, { size: 11 }) + box(X(0), yy, X(r) - X(0), 20, '', { c: 'r', r: 0 }) + box(X(r), yy, X(24) - X(r), 20, '', { c: 'g', r: 0 }) + t(X(r) + 4, yy + 15, l, { size: 10, fill: C.green, halo: false }); });
        return s; },
        note: ['赤 = 10.0.0.35 を使っている時間、緑 = 10.0.0.53 に切り替わった後。', '自動の更新はリース期間の半分（T1）ごとなので、自然に直るまで最大で半日ほどかかります。', '急ぐときは ipconfig /renew と ipconfig /flushdns を案内します。'] },
    ]) }],
    'dot1x-radius-key': [{ fig: cmp('スイッチとサーバの間の RADIUS は共有鍵で保護される。鍵が違うとサーバはパケットを黙って捨てる', [
      { head: '正常: Access-Request に Access-Accept が返り、ポートが通信可能になる', tone: 'g', h: 210, draw: (x, y) => seq(A3(x), [
        ['PC（Gi0/5）', 'ACC-SW21', 'EAPOL（ID・パスワード）', 'b'],
        ['ACC-SW21', 'NPS02', 'Access-Request', 'b'],
        ['NPS02', 'ACC-SW21', 'Access-Accept', 'g'],
        ['ACC-SW21', 'ACC-SW21', 'Gi0/5 を Auth に', 'g'],
      ], { y: y + 10, gap: 34 }), note: ['スイッチ（オーセンティケータ）は、端末の認証情報を RADIUS サーバに中継するだけです。', 'サーバは受け取ったパケットの Authenticator を共有鍵で検証してから処理します。'] },
      { head: '今回: 共有鍵が違う。サーバは検証に失敗して破棄、スイッチはタイムアウトを重ねて DEAD 判定', tone: 'r', h: 360, draw: (x, y) => { const L = ['#ACC-SW21# show aaa servers', '  State: current DEAD, duration 3h22m', '  Authen: request 1822, timeouts 1822', '    Response: accept 0, reject 0'];
        return seq(A3(x), [
          ['PC（Gi0/5）', 'ACC-SW21', 'EAPOL', 'b'],
          ['ACC-SW21', 'NPS02', 'Access-Request', 'b', { x: true }],
          ['NPS02', 'NPS02', '検証失敗で破棄', 'r'],
          ['ACC-SW21', 'NPS02', '再送（タイムアウト）', 'b', { x: true, dash: true }],
          ['ACC-SW21', 'ACC-SW21', '5 秒で 3 回 → DEAD', 'r'],
        ], { y: y + 10, gap: 34 }) + cli(x + 20, y + 226, 440, L, [[1, 17, 21, C.red], [3, 14, 22, C.red], [3, 24, 32, C.red]]); },
        note: ['!応答が 1 つも無い（accept 0 / reject 0）= 通信か鍵の問題です。', 'NPS02 のイベントログ「Authenticator 属性が無効」が鍵の不一致を示します。', '修正: radius server NPS02 → key N3tw0rk!Key を平文で入れ直す（key 7 は暗号化表示）。test aaa group radius user01 Passw0rd new-code で単体試験。'] },
      { head: '比較: パスワードの誤りなら Access-Reject が返り、サーバは UP のまま', tone: 'a', h: 200, draw: (x, y) => seq(A3(x), [
        ['ACC-SW21', 'NPS02', 'Access-Request', 'b'],
        ['NPS02', 'ACC-SW21', 'Access-Reject', 'a'],
        ['ACC-SW21', 'ACC-SW21', '%DOT1X-5-FAIL', 'a'],
      ], { y: y + 10, gap: 34 }), note: ['show aaa servers の Response: reject が増え、State は UP です。', '全員が一斉に失敗し、reject が 0 なら、利用者側ではなくスイッチとサーバの間を疑います。'] },
    ]) }],
    'ipsec-phase1-mismatch': [{ fig: cmp('IKEv1 の IPsec は 2 段階。Phase 1 で IKE SA、その保護下の Phase 2 で IPsec SA を作る', [
      { head: '確立の流れ（show crypto isakmp sa / show crypto ipsec sa で段階を見る）', tone: 'k', h: 230, draw: (x, y) => seq([['BR-RT12', x + 70], ['HQ-VPN01', x + 410]], [
        ['BR-RT12', 'HQ-VPN01', 'Phase 1（Main Mode）: 暗号・ハッシュ・認証・DH', 'b'],
        ['HQ-VPN01', 'BR-RT12', '合意 → IKE SA（QM_IDLE）', 'g'],
        ['BR-RT12', 'HQ-VPN01', 'Phase 2（Quick Mode）: 暗号化対象（Proxy ID）', 'b'],
        ['HQ-VPN01', 'BR-RT12', '一致 → IPsec SA（encaps / decaps が増える）', 'g'],
      ], { y: y + 10, gap: 40 }), note: ['Phase 1 の提案は全項目が一致しないと合意されません。', 'Phase 2 の Proxy ID は両端で鏡像（自分の local = 相手の remote）になっている必要があります。'] },
      { head: '今回 1: Phase 1 の DH グループが拠点 2・本社 14 で不一致 → MM_NO_STATE', tone: 'r', h: 190, draw: (x, y) => table(x + 20, y + 14, [130, 150, 150], [['Phase 1 の項目', 'BR-RT12', 'HQ-VPN01'], ['暗号化', 'AES256', 'AES256'], ['ハッシュ', 'SHA256', 'SHA256'], ['認証', '事前共有鍵', '事前共有鍵'], ['DH グループ', '2', '14']], { rh: 26, size: 11, hl: (i, j) => i === 4 && j ? 'r' : null }),
        note: ['確認: show crypto isakmp sa の state が MM_NO_STATE、show logging に「phase 1 SA policy not acceptable」。', '修正は拠点側 crypto isakmp policy 10 → group 14。本社はテンプレートなので変えません（他拠点が落ちる）。', '鍵の不一致なら提案は合意でき、MM_KEY_EXCH 付近で止まります。'] },
      { head: '今回 2: Phase 2 の暗号化対象が鏡像になっていない → invalid id info', tone: 'r', h: 190, draw: (x, y) => { const B = (bx, by, l, c) => box(bx, by, 150, 30, l, { c, size: 11 });
        let s = t(x + 115, y + 14, 'BR-RT12', { size: 12, bold: true, anchor: 'middle' }) + t(x + 375, y + 14, 'HQ-VPN01', { size: 12, bold: true, anchor: 'middle' })
          + B(x + 40, y + 30, 'local 10.12.0.0/24', 'w') + B(x + 40, y + 100, 'remote 10.0.0.0/8', 'r') + B(x + 300, y + 30, 'local 10.0.0.0/16', 'w') + B(x + 300, y + 100, 'remote 10.12.0.0/24', 'w');
        s += wire(x + 190, y + 45, x + 300, y + 115, { c: 'g' }) + wire(x + 190, y + 115, x + 300, y + 45, { c: 'r', dash: true }) + ok(x + 214, y + 50) + ng(x + 214, y + 106);
        return s + t(x + 40, y + 160, '修正: ACL VPN-HQ の宛先を 10.0.0.0 0.0.255.255 に（古い /8 の行は消す）', { size: 11, fill: C.green }); },
        note: ['拠点の remote（/8）と本社の local（/16）が違うので、Quick Mode が失敗します。', '確認: show logging の「Recvd packet with invalid id info」、show crypto ipsec sa の local ident / remote ident。', '直ると show crypto ipsec sa の #pkts encaps / decaps が増えます。'] },
    ]) }],
    'qos-voice-policy': [{ fig: cmp('QoS はキューが溜まる場所でしか効かない。契約 50M の回線は、ルータで 50M にシェーピングしてから優先制御する', [
      { head: '今回: trust が無く EF が 0 に書き換わり、WAN IF に service-policy も無い。キャリアが音声も同じ割合で捨てる', tone: 'r', h: 290, draw: (x, y) => { const c = qosNet(x, y, '!trust なし: EF → 0', '!service-policy なし');
        return c.s + c.go(0, 1, { c: 'b' }) + c.go(1, 2, { c: 'b' }) + c.go(2, 3, { c: 'b', label: '82M（1G で出る）' })
          + bw(x + 20, y + 170, [[2, 'b', ''], [48, 'k', '50M まで送られる'], [32, 'r', '捨てられる 32M']], 5.2, 'キャリアの入口: voice 2M + bulk 80M = 82M、50M を超えた分は区別なく廃棄')
          + t(x + 20, y + 222, '捨てられる割合 = (82 − 50) ÷ 82 ≒ 39%（voice も 39%）', { size: 11, fill: C.red, bold: true }); },
        note: ['ルータの出口は物理 1G なので空いて見え、キューが溜まらず優先制御が働きません。', '確認: tgen run の voice 行 Loss %、BR-RT03 の show policy-map interface Gi0/0 が空、ACC-BR03 の show mls qos interface Gi0/5 が not trusted。'] },
      { head: '修正: ACC-BR03 Gi0/5・Gi0/24 に mls qos trust dscp、BR-RT03 Gi0/0 に service-policy output WAN-SHAPE', tone: 'g', h: 290, draw: (x, y) => { const c = qosNet(x, y, 'trust dscp: EF のまま', 'shape 50M + LLQ');
        return c.s + c.go(0, 1, { c: 'b' }) + c.go(1, 2, { c: 'b' }) + c.go(2, 3, { c: 'g', label: '50M 以内' })
          + bw(x + 20, y + 170, [[2, 'g', ''], [48, 'k', 'bulk 48M']], 5.2, 'BR-RT03 の出口 50M: voice 2M は LLQ で先に全量、残り 48M を他のクラスで分ける')
          + t(x + 20, y + 222, 'bulk の超過 32M はルータで捨てる。voice のロス 0%', { size: 11, fill: C.green, bold: true }); },
        note: ['キャリアに捨てられる前に、自分で 50M に並べ替えて送ります。', '片方だけでは直りません。シェーピングだけなら音声を見分けられず、trust だけならキャリアで捨てられます。', '確認: show policy-map interface Gi0/0 の VOICE (LLQ) の packets、tgen run で voice の Loss 0%。'] },
      { head: '追加試験: voice を 15M にすると LLQ の上限 10M を超えた 5M が捨てられ、他クラスは守られる', tone: 'a', h: 150, draw: (x, y) => bw(x + 20, y + 40, [[10, 'g', '10M'], [40, 'k', '他のクラス 40M']], 5.2, 'BR-RT03 の出口 50M（緑 = voice）') + bw(x + 20 + 50 * 5.2 + 10, y + 40, [[5, 'r', '5M']], 5.2, '') + t(x + 20 + 50 * 5.2 + 10, y + 82, 'voice の超過分を廃棄', { size: 11, fill: C.red }),
        note: ['LLQ は輻輳時に上限を超えた分を捨て、他のクラスの帯域を取り上げません。', 'G.711 1 通話 ≒ 87kbps なので、10M は約 100 通話分。同時通話数の上限として運用に伝えます。'] },
    ]) }],
    'wlan-channel-design': [{ fig: cmp('無線 LAN は 1 つのチャネルを AP と端末で分け合う。隣の AP と重ならないチャネルを使い、AP 1 台の端末数を見積もる', [
      { head: '2.4GHz: 重ならないのは 1 / 6 / 11', tone: 'g', h: 190, draw: (x, y) => ch24(x, y, [1, 6, 11]),
        note: ['チャネル間隔 5MHz に対して幅が約 22MHz あるので、5 つ離さないと重なります。', '1 / 7 / 13 も技術的には可能ですが、12・13ch を使えない海外仕様の端末があります。'] },
      { head: '5GHz（日本）: チャネル幅を広げると使えるチャネルの数が減る', tone: 'k', h: 230, draw: (x, y) => { let s = '';
        [['20MHz', 20], ['40MHz', 10], ['80MHz', 5], ['160MHz', 2]].forEach(([w, n], i) => { const yy = y + 20 + i * 40; s += t(x + 20, yy + 16, w, { size: 11 }) + box(x + 80, yy, n * 14, 24, '', { c: i < 2 ? 'b' : 'w', r: 0 }) + t(x + 88 + n * 14, yy + 16, `${n}ch`, { size: 11, bold: true }); });
        return s + t(x + 20, y + 182, 'W52 4ch + W53 4ch + W56 12ch = 20ch（20MHz 幅）', { size: 11, fill: C.sub }); },
        note: ['160MHz は 1 台あたりは速くなりますが、2 チャネルしか無いので隣の AP と必ず重なります。', 'オフィスでは 20 または 40MHz にしてチャネル数を確保します。', 'W53 / W56 は DFS（レーダー検知で一時停止）がありますが、チャネル数のため一般に使います。144ch は 2019 年の追加で、対応機器のみです。'] },
      { head: 'AP 台数: 容量だけの下限と、面積・接続数からの台数の両方を見る', tone: 'k', h: 170, draw: (x, y) => { let s = '';
        [['容量', 5, '240 台 × 3Mbps ÷ 150Mbps/台 = 4.8 → 5 台'], ['接続数', 8, '240 台 ÷ 30 台/AP = 8 台'], ['面積', 12, '1,200㎡ ÷ 100〜150㎡ = 8〜12 台']].forEach(([n, v, l], i) => { const yy = y + 16 + i * 42;
          s += t(x + 20, yy + 16, n, { size: 11, bold: true }) + box(x + 76, yy, v * 14, 24, `${v === 12 ? '8〜12' : v}`, { c: 'w', size: 11, r: 0 }) + t(x + 84 + v * 14, yy + 16, l, { size: 11, fill: C.sub }); });
        return s; },
        note: ['容量の 5 台は下限で、壁や会議室、1 台の同時接続の上限を入れると 10 台前後になります。', '設置後はサイトサーベイで電波の実測を行います。'] },
      { head: 'SSID は最小限: 社員は 802.1X で VLAN を割り当て、ゲストは別 SSID・別 VLAN', tone: 'g', h: 270, draw: (x, y) => {
        const ap = node(x + 80, y + 100, 'ap', 'AP'), e = node(x + 300, y + 40, 'l3', '社内', { sub: '認証結果で部署の VLAN' }), g = node(x + 300, y + 170, 'cloud', 'インターネットのみ');
        return ap.s + e.s + g.s + ln(ap, e, { label: 'SSID 社員（802.1X）', along: true }) + ln(ap, g, { label: 'SSID ゲスト（別 VLAN）', along: true, off: -16 }) + t(x + 20, y + 236, 'ゲストはクライアント分離（端末どうしの通信を止める）', { size: 11, fill: C.sub }); },
        note: ['SSID ごとにビーコン（100ms 間隔、最も遅い速度）が出るので、SSID を増やすと通信に使える時間が減ります。', '部署の分離は SSID を分けず、802.1X の認証結果で VLAN を割り当てます。'] },
    ]) }],
    'lb-healthcheck-design': [{ fig: cmp('ロードバランサ（LB）は VIP で受けて背後のサーバに振り分ける。正常の判定・振り分け先の固定・戻り経路を設計する', [
      { head: 'ヘルスチェックの深さ: DB に接続できないサーバを見分けられるのは HTTPS /health だけ', tone: 'k', h: 220, draw: (x, y) => {
        const lb = node(x + 60, y + 100, 'lb', 'LB'); let s = lb.s;
        [['OS', 'ICMP', 'g'], ['Web サーバ（443）', 'TCP 443', 'g'], ['アプリ', 'HTTPS GET /health', 'b'], ['DB 接続', '', 'r']].forEach(([l, chk, c], i) => { const yy = y + 20 + (3 - i) * 44;
          s += box(x + 300, yy, 150, 36, l, { c: i === 3 ? 'r' : 'w', size: 11 }) + (chk ? arrow(x + 94, y + 100 + (1 - i) * 10, x + 296, yy + 18, { c: c === 'b' ? 'b' : 'k', label: chk, along: true, at: 0.62 }) : t(x + 292, yy + 22, 'DB に接続できない', { size: 11, fill: C.red, anchor: 'end' })); });
        return s; },
        note: ['ICMP や TCP 443 では、OS と Web サーバが動いていれば「正常」と判定し、アプリが DB に接続できない状態を見落とします。', 'ヘルスチェック用 URL を HTTPS で取得し、応答コード 200 と本文 OK を確認します。'] },
      { head: 'セッション維持: 拠点のプロキシ経由では全員が同じ送信元 IP に見える → Cookie で振り分け先を固定', tone: 'k', h: 250, draw: (x, y) => {
        const px = node(x + 60, y + 100, 'router', 'プロキシ', { sub: '送信元 IP は 1 つ' }), lb = node(x + 220, y + 100, 'lb', 'LB', { sub: 'TLS 終端' }); let s = px.s + lb.s + ln(px, lb);
        [0, 1, 2].forEach(i => { const sv = node(x + 410, y + 34 + i * 62, 'server', '', {}); s += sv.s + wire(lb.x + 30, lb.y, sv.x - 18, sv.y, { c: i === 0 ? 'r' : 'g' }); });
        return s + t(x + 150, y + 18, 'IP で維持: 全員が 1 台へ（赤）', { size: 11, fill: C.red }) + t(x + 150, y + 206, 'Cookie で維持: 利用者ごとに分散（緑）', { size: 11, fill: C.green }); },
        note: ['ログイン状態をサーバのメモリに持つので、同じ利用者は同じサーバに送る必要があります。', 'HTTPS の中の Cookie を読むには、LB で TLS を終端します（証明書を LB に置く）。'] },
      { head: '戻り経路: SNAT なしでサーバの GW が LB でないと、応答が LB を通らず TCP が成立しない', tone: 'r', h: 200, draw: (x, y) => { const c = chain(x + 50, y + 60, 190, [['pc', '端末'], ['lb', 'LB', 'VIP'], ['server', 'Web']]);
        return c.s + c.go(0, 1, { c: 'b' }) + c.go(1, 2, { c: 'b', label: '送信元 = 端末' }) + `<path d="M${c.X[2]},${y + 110} Q${c.X[1]},${y + 170} ${c.X[0]},${y + 104}" fill="none" stroke="${C.red}" stroke-width="1.8" stroke-dasharray="6 4"/>` + ng(c.X[0] + 40, y + 140) + t(c.X[1], y + 166, '直接戻る（非対称）', { size: 11, anchor: 'middle', fill: C.red }); },
        note: ['端末は VIP に送ったのに、サーバの IP から応答が来るので受け付けません。'] },
      { head: 'SNAT あり: 送信元を LB に変換するので必ず LB を通って戻る。端末 IP は X-Forwarded-For で渡す', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 50, y + 60, 190, [['pc', '端末'], ['lb', 'LB', 'SNAT'], ['server', 'Web', 'ログに XFF']]);
        return c.s + c.go(0, 1, { c: 'b' }) + c.go(1, 2, { c: 'b', label: '送信元 = LB' }) + c.go(2, 1, { c: 'g' }) + c.go(1, 0, { c: 'g' }); },
        note: ['アクセスログに端末 IP を残すには、LB が HTTP ヘッダ X-Forwarded-For に元の送信元を入れ、サーバ側でその値を記録します。'] },
      { head: 'メンテナンス: drain（無効化）で新規を止め、既存セッションが終わってから停止', tone: 'g', h: 150, draw: (x, y) => { const B = [['Web1 を', 'drain'], ['既存セッション', 'の終了を待つ'], ['OS 更新', '再起動'], ['/health 正常', '→ 有効化']]; let s = '';
        B.forEach((l, i) => { s += box(x + 20 + i * 112, y + 30, 96, 46, l, { c: 'w', size: 11 }) + (i < 3 ? arrow(x + 116 + i * 112, y + 53, x + 130 + i * 112, y + 53, { c: 'k', w: 1.4 }) : ''); }); return s; },
        note: ['いきなり止めると、そのサーバにいた利用者のログイン状態が消えます。', 'ヘルスチェックを止めても振り分けは止まりません。'] },
    ]) }],
  });
})();
