// 解説の図: content/zz-debrief-18.js の課題（Lv3 の障害対応・報告）
(function () {
  const { t, C, box, arrow, ng, table, term, termAt, termMark, steps } = NW.K, K = NW.K, { cmp, chain, node, ln, fl, tag, acl } = NW.DF;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(m => { let [i, c0, c1, col] = m;
    if (typeof c0 === 'string') { const str = lines[i].replace(/^[#!]/, ''), w0 = c0; col = c1; let k = -1; for (let n = 0; n <= (m[3] || 0); n++) k = str.indexOf(w0, k + 1); c0 = k; c1 = k + w0.length; }
    return termMark(A, lines[i], i, c0, c1, null, { color: col }); }).join(''); };

  // EDGE-RT01 から ISP-B のループバックまで
  const isp = (x, y) => chain(x + 50, y + 50, 190, [['router', 'EDGE-RT01', 'Lo0 10.255.0.1'], ['router', 'ISP-B 接続', '198.51.100.254'], ['router', 'ISP-B ピア', 'Lo 198.51.100.1']]);

  // BGP の 4 段。st = 各段の状態 'r' | 'g' | 'w'
  const stages = (x, y, st) => { const L = [['1', 'セッションが確立する', 'show ip bgp summary の State'], ['2', '自分の BGP テーブルにある', 'show ip bgp 203.0.113.0'], ['3', '出力ポリシーを通る', 'advertised-routes に出る'], ['4', '相手の入力ポリシーを通る', 'Looking Glass で見える']];
    return steps(L, { x: x + 20, w: 330, y: y + 6, gap: 52 }) + st.map((c, i) => c === 'w' ? '' : tag(x + 362, y + 26 + i * 52, c === 'r' ? '原因あり' : '問題なし', c)).join(''); };

  // FW 2 台の構成。ret = 帰りの FW（'A' | 'B'）
  const fw2 = (x, y, ret, who) => { const core = node(x + 60, y + 120, 'l3', 'CORE-SW01'), a = node(x + 220, y + 40, 'fw', 'FW-A'), b = node(x + 220, y + 210, 'fw', 'FW-B'), rt = node(x + 370, y + 120, 'router', 'SRV-RT', { sub: '業務システムへ' });
    let s = core.s + a.s + b.s + rt.s + ln(core, a) + ln(core, b) + ln(a, rt) + ln(b, rt);
    s += fl(core, a, { c: 'g', label: 'SYN', off: -14 }) + fl(a, rt, { c: 'g', off: -14 });
    if (ret === 'A') s += fl(rt, a, { c: 'g', label: 'SYN-ACK', off: -14, loff: -20 }) + fl(a, core, { c: 'g', off: -14 });
    else s += fl(rt, b, { c: 'r', label: 'SYN-ACK', off: 14, ng: true, trim: [10, 30] });
    return s; };

  // 時系列の軸（08:30〜09:30）。ev = [[分, レベル, 文字, 色]]
  const tl = (x, y) => { const px = m => x + 40 + (m - 510) * 6, ay = y + 200; let s = `<line x1="${px(510)}" y1="${ay}" x2="${px(570)}" y2="${ay}" stroke="${C.sub}" stroke-width="1.5"/>`;
    s += box(px(520), ay + 6, px(565) - px(520), 18, '影響 45 分', { c: 'r', size: 10, r: 2 });
    [510, 525, 540].forEach(m => { s += t(px(m), ay + 40, `0${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`.slice(-5), { size: 10, anchor: 'middle', fill: C.sub }); });
    // 上の段は早い順に高く、下の段は遅い順に浅く置き、引き出し線が他の文字を通らないようにする
    const ev = [[520, 3, '08:40 影響開始（VOICE のドロップ）', 'r'], [527, 2, '08:47 アラート（利用率 95%）', 'k'], [529, 1, '08:49 アラート（VOICE ドロップ）見落とし', 'a'], [532, 0, '08:52 最初の申告', 'k'], [555, -3, '09:15 原因特定', 'k'], [560, -2, '09:20 切り戻し', 'k'], [565, -1, '09:25 復旧', 'g']];
    ev.forEach(([m, l, lab, c]) => { const ly = l >= 0 ? ay - 30 - l * 26 : ay + 36 - l * 24, col = { r: C.red, g: C.green, a: C.amber, k: C.ink }[c]; s += `<line x1="${px(m)}" y1="${ay}" x2="${px(m)}" y2="${l >= 0 ? ly + 4 : ly - 12}" stroke="${col}" stroke-dasharray="3 2"/><circle cx="${px(m)}" cy="${ay}" r="3.5" fill="${col}"/>` + t(px(m) + 4, ly, lab, { size: 11, fill: col, bold: c !== 'k' }); });
    return s + box(x + 20, y + 4, 250, 24, '前日 12/11 22:10 CHG-0412（QoS の変更）', { c: 'k', size: 11 }) + t(x + 280, y + 21, '→ 約 10 時間後', { size: 11, fill: C.sub }); };

  // 出力キュー。voice = 'pq' | 'bw'
  const q = (x, y, voice) => { const lanes = [['VOICE', voice === 'pq' ? '優先キュー（20%）' : '5% 保証のキュー', voice === 'pq' ? 'g' : 'r'], ['VIDEO', '25% 保証', 'k'], ['その他', '残り', 'k']];
    let s = '';
    lanes.forEach(([n, d, c], i) => { const ly = y + 20 + i * 46; s += t(x + 20, ly + 18, n, { size: 11, bold: true }) + box(x + 80, ly, 170, 28, d, { c, size: 11 });
      const full = voice === 'bw' && i === 0; for (let k = 0; k < (full ? 6 : 2); k++) s += box(x + 230 - k * 22, ly + 32, 18, 8, '', { c: full ? 'r' : 'k', r: 1 });
      s += arrow(x + 252, ly + 14, x + 330, y + 80, { c: i === 0 ? (voice === 'pq' ? 'g' : 'r') : 'k', w: i === 0 ? 2 : 1.4 }); });
    s += box(x + 332, y + 62, 110, 36, ['WAN Gi0/0/0', '100Mbps'], { c: 'k', size: 11 });
    if (voice === 'bw') s += t(x + 80, y + 170, '入りきらない音声は捨てる', { size: 11, fill: C.red, bold: true }) + ng(x + 64, y + 176);
    return s; };

  NW.setDebriefFigs({
    'bgp-second-isp-no-advert': [{ fig: cmp('BGP の経路が相手に届くまでには 4 段ある。直しても見えないときは、どの段まで進んだかを順に確かめる', [
      { head: '4 段のうち、1 段目と 3 段目に原因があった', tone: 'k', h: 240, draw: (x, y) => stages(x, y, ['r', 'g', 'r', 'w']),
        note: ['2 つ目の原因（3 段目）は、1 つ目を直してセッションが上がるまで確かめようがありません。'] },
      { head: '1 段目: ebgp-multihop がなく、TCP SYN が TTL 1 で出て途中で捨てられる', tone: 'r', h: 260, draw: (x, y) => { const c = isp(x, y);
          return c.s + c.go(0, 1, { c: 'b', label: 'TCP SYN TTL 1' }) + c.go(1, 2, { c: 'r', ng: true, trim: [10, 80] }) + t(c.X[1] + 40, y + 18, 'TTL 0 になり転送しない', { size: 11, fill: C.red }) + cli(x + 20, y + 140, 440, ['#EDGE-RT01# show ip bgp neighbors 198.51.100.1', '  BGP state = Idle', '  External BGP neighbor not directly connected', '  Outgoing TTL 1'], [[1, 'Idle', C.red], [2, 'not directly connected', C.red], [3, 'TTL 1', C.red]]); },
        note: ['eBGP は既定で TTL 1 で送ります。ループバック同士だと間に 198.51.100.254 が 1 台あるので、そこで TTL が 0 になり捨てられます。', 'ping は TTL 255 で送るので通ります。ping が通ってもセッションが上がらないのはこのためです。'] },
      { head: '修正: neighbor 198.51.100.1 ebgp-multihop 2 → Established', tone: 'g', h: 210, draw: (x, y) => { const c = isp(x, y);
          return c.s + c.go(0, 1, { c: 'g', label: 'TCP SYN TTL 2' }) + c.go(1, 2, { c: 'g', label: 'TTL 1' }) + cli(x + 20, y + 140, 440, ['  BGP state = Established'], [[0, 'Established', C.green]]); },
        note: ['disable-connected-check は TTL を変えないので、間にルータが 1 台ある今回は足りません。'] },
      { head: '3 段目: prefix-list が /25 で、/24 の経路が暗黙の deny に一致', tone: 'r', h: 230, draw: (x, y) => acl(x, y, '経路 203.0.113.0/24（Local / best）', [['ip prefix-list OWN-TO-ISPB seq 5 permit 203.0.113.0/25', '', 'skip'], ['（暗黙の deny）', '', 'hit']], { w: 360 }) + t(x + 30, y + 166, 'advertised-routes: 0 件', { size: 11, bold: true, fill: C.red }),
        note: ['prefix-list は長さまで一致しないと当たりません。/24 は /25 の行に一致せず、route-map の暗黙の deny で止まります。', 'BGP テーブルにはあり（2 段目は問題なし）、advertised-routes が 0 件なので、出口のポリシーで止まっていると分かります。ISP-A 用の OWN-TO-ISPA は /24 です。'] },
      { head: '修正: seq 10 permit 203.0.113.0/24 を足し、/25 の行を消す', tone: 'g', h: 210, draw: (x, y) => acl(x, y, '経路 203.0.113.0/24', [['ip prefix-list OWN-TO-ISPB seq 10 permit 203.0.113.0/24', '', 'hit'], ['（暗黙の deny）', '', 'none']], { w: 360, hit: 'g' }) + t(x + 30, y + 166, 'advertised-routes: 1 件 → Looking Glass に AS65010 の経路', { size: 11, bold: true, fill: C.green }),
        note: ['最終確認は自分の advertised-routes だけでなく、相手側（Looking Glass）で見えることまで確かめます。', 'route-map を外すとフルルートを ISP-B に送り、上限（100 経路）でセッションが切れるうえ、自社が ISP 間の中継になる危険があります。'] },
    ]) }],
    'fw-asymmetric-return': [{ fig: cmp('FW-A と FW-B はセッション表が別。行きが FW-A、帰りが FW-B だと、FW-B は戻りを捨てる', [
      { head: '今回: PC-20（営業 10.1.20.33）→ 10.50.0.10:443 の帰りだけ FW-B を通る', tone: 'r', h: 400, draw: (x, y) => fw2(x, y, 'B', 'PC-20（営業）→ 10.50.0.10:443') + cli(x + 20, y + 290, 440, ['#SRV-RT# show ip route static', 'S  10.0.0.0/8 [1/0] via 10.50.255.1（FW-A）', 'S  10.1.20.0/24 [1/0] via 10.50.255.2（FW-B）', '#FW-B: %ASA-6-106015: Deny TCP (no connection) ... flags SYN ACK'], [[2, '10.1.20.0/24', C.red], [2, '10.50.255.2', C.red], [3, 'no connection', C.red]]),
        note: ['行きは CORE-SW01 の経路で FW-A へ。FW-A は SYN を通してセッションを作ります。', '帰りは SRV-RT の経路で決まります。10.1.20.0/24 → FW-B が 10.0.0.0/8 → FW-A より長いので優先されます。', 'FW-B はセッションのない SYN-ACK を捨て、FW-A は SYN-ACK が来ないので 30 秒で SYN Timeout。'] },
      { head: '総務（10.1.10.15）宛ては 10.0.0.0/8 で FW-A に戻る → 正常', tone: 'g', h: 300, draw: (x, y) => fw2(x, y, 'A', 'PC（総務）→ 10.50.0.10:443'),
        note: ['総務と比べると、営業だけ違う経路を通っていることがはっきりします。', '「特定のフロアだけ」「ping も TCP も通らない」「FW のログに no connection」がそろったら非対称ルーティングを疑います。'] },
      { head: '修正: no ip route 10.1.20.0 255.255.255.0 10.50.255.2（一時迂回の残り）', tone: 'g', h: 300, draw: (x, y) => fw2(x, y, 'A', 'PC-20（営業）→ 10.50.0.10:443'),
        note: ['CHG-0388 で入れた一時迂回の 2 行のうち、解除で 10.1.10.0/24 の 1 行しか消していませんでした。', 'FW-B の状態検査を外すのは、戻りを検査せずに通すことになり、原因（経路の非対称）も残ります。'] },
    ]) }],
    'ops-incident-report': [{ fig: cmp('障害報告書は、何が起きて、もう大丈夫なのか、今後どうするのかを 1 回読んで分かるように書く', [
      { head: '時系列: 影響の始まりは申告（08:52）ではなくドロップが出始めた 08:40', tone: 'k', h: 340, draw: (x, y) => tl(x, y),
        note: ['申告は利用者が気付いてから届くので、影響の始まりより遅れます。監視のグラフで VOICE のドロップが出始めた時刻を使います。', '08:49 の VOICE ドロップのアラートは出ていましたが、Warning で利用率のアラートと区別されず見落とされました。'] },
      { head: '変更前: VOICE は priority percent 20（優先キュー）', tone: 'g', h: 200, draw: (x, y) => q(x, y, 'pq'),
        note: ['priority は遅延の少ない専用キューで、他のクラスより先に送ります。'] },
      { head: 'CHG-0412 の後: VOICE が bandwidth percent 5（5Mbps 保証のキュー）に', tone: 'r', h: 330, draw: (x, y) => q(x, y, 'bw') + cli(x + 20, y + 196, 440, ['#WAN-RT01# show policy-map interface Gi0/0/0 output class VOICE', '  30 second offered rate 9812000 bps, drop rate 4211000 bps', '  (queue depth/total drops/no-buffer drops) 64/218871/0', '  bandwidth 5% (5000 kbps)'], [[1, 'drop rate 4211000 bps', C.red], [2, '218871', C.red], [3, 'bandwidth 5%', C.red]]),
        note: ['bandwidth は混雑時の最低保証で、優先して送るわけではありません。朝の混雑で約 9.8Mbps の音声が 5Mbps 分のキューであふれ、約 4.2Mbps 分が捨てられました。', '作業は夜間で回線が混雑しておらず、事後確認は VIDEO クラスの値だけだったので気付けませんでした。'] },
      { head: '原因ごとに対策を立てる（担当と期限を付ける）', tone: 'k', h: 220, draw: (x, y) => table(x + 20, y + 14, [170, 50, 230], [['原因', '分類', '対策'], ['直接の原因（設定の誤り）', '暫定', '09:20 configure replace で作業前に戻す'], ['元の要件（VIDEO 増）が残る', '恒久', 'VIDEO の帯域を VOICE を変えずに再設計'], ['作業で気付けなかった', '恒久', '手順書に全クラスの差分確認を追加'], ['検知が遅れた', '恒久', 'VOICE ドロップのアラートを Critical に']], { rh: 30, size: 11 }),
        note: ['暫定対策は「今の影響を止める」、恒久対策は「同じ原因で再発しない」ための対策です。', '「気を付ける」「注意を徹底する」のような、何をするのか分からない対策は書きません。'] },
    ]) }],
  });
})();
