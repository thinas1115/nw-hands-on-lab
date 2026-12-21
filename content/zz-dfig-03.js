// 解説の図: content/zz-debrief-03.js の課題
(function () {
  const { t, C, box, table, seq, zone, wire, arrow, ng } = NW.K, { cmp, chain, node, ln, fl, mark, tag } = NW.DF;
  // 拠点 PC 〜 サーバの 5 台
  const path5 = (x, y, o = {}) => chain(x + 36, y + 62, 100, [['pc', '拠点 PC', '172.16.10.5'], ['router', 'BR-RT01'], ['router', 'HQ-RT01', o.hq], ['l3', '本社コア'], ['server', 'サーバ', '10.0.100.10']]);
  // RIB の表（経路・AD・状態）
  const rib = (x, y, rows, hl) => table(x, y, [150, 70, 70, 140], [['経路', '情報源', 'AD', 'RIB']].concat(rows), { rh: 24, size: 11, hl });
  NW.setDebriefFigs({
    'rt-static-return': [{ fig: cmp('IP の通信は往復。戻りの経路は戻り側のルータが決める', [
      { head: '行き: 拠点 PC → サーバ（BR-RT01 のデフォルトルートで HQ-RT01 へ）', tone: 'g', h: 170, draw: (x, y) => { const c = path5(x, y);
        return c.s + [0, 1, 2, 3].map(i => c.go(i, i + 1, { c: 'b', trim: [6, 6] })).join(''); },
        note: ['宛先 10.0.100.10 は BR-RT01 のデフォルトルートで HQ-RT01 に渡り、サーバまで届きます。'] },
      { head: '戻り: HQ-RT01 に 172.16.10.0/24 が無く、0.0.0.0/0 で本社コアへ返してしまう', tone: 'r', h: 190, draw: (x, y) => { const c = path5(x, y, { hq: '!172.16.10.0/24 なし' });
        return c.s + c.go(4, 3, { c: 'b', trim: [6, 6] }) + c.go(3, 2, { c: 'b', trim: [6, 6] }) + c.go(2, 3, { c: 'r', label: '0.0.0.0/0', trim: [6, 6] }) + c.go(2, 1, { c: 'r', trim: [6, 30], ng: true }); },
        note: ['サーバの応答の宛先は 172.16.10.5。HQ-RT01 で最長一致に残るのはデフォルトルート（→ 10.0.0.254、本社コア）だけです。', '応答は拠点ではなく本社コアへ戻されます。', '確認: HQ-RT01 の show ip route 172.16.10.0 で 0.0.0.0/0 のエントリが返る。'] },
      { head: 'BR-RT01 から送信元を指定せずに ping: 送信元は 10.255.0.2 なので戻れる', tone: 'a', h: 190, draw: (x, y) => { const c = path5(x, y, { hq: '10.255.0.0/30 は直結' });
        return c.s + [1, 2, 3].map(i => c.go(i, i + 1, { c: 'b', trim: [6, 6] })).join('') + [4, 3, 2].map(i => c.go(i, i - 1, { c: 'g', trim: [6, 6] })).join(''); },
        note: ['送信元を指定しない ping は、出口 IF（Gi0/0）の 10.255.0.2 が送信元になります。', '10.255.0.0/30 は HQ-RT01 の直結ネットワークなので応答は戻ります。これが「ルータからは通るのに PC からは通らない」理由です。', '確認は ping 10.0.100.10 source Gi0/1 で PC と同じ送信元にします。'] },
      { head: '修正: HQ-RT01 に ip route 172.16.10.0 255.255.255.0 10.255.0.2', tone: 'g', h: 170, draw: (x, y) => { const c = path5(x, y, { hq: '172.16.10.0/24 → BR' });
        return c.s + [4, 3, 2, 1].map(i => c.go(i, i - 1, { c: 'g', trim: [6, 6] })).join(''); },
        note: ['/24 の方が /0 より長いので、応答は 10.255.0.2（BR-RT01）へ戻ります。'] },
    ]) }],
    'rt-floating-static': [{ fig: cmp('AD は同じプレフィックスどうしでだけ比べる。フローティングスタティックはこれを使って待機する', [
      ['平常時: OSPF（AD 110）が RIB に入り、AD 250 のスタティックは待機', 'g', 0],
      ['主回線の障害: OSPF の 10.0.0.0/8 が消え、待機していたスタティックが RIB に入る', 'a', 1],
      ['別案（スタティックを 10.0.0.0/16 にした場合）: 平常時から副回線を使ってしまう', 'r', 2],
    ].map(([head, tone, k]) => ({ head, tone, h: 290, draw: (x, y) => {
      const br = node(x + 60, y + 80, 'router', 'BR-RT05'), c1 = node(x + 240, y + 40, 'cloud', '閉域網（主回線）'), c2 = node(x + 240, y + 130, 'cloud', 'インターネット VPN'), hq = node(x + 420, y + 80, 'router', '本社');
      const main = k === 1 ? { c: 'r', dash: true } : {};
      let s = br.s + c1.s + c2.s + hq.s + ln(br, c1, main) + ln(c1, hq, main) + ln(br, c2, { label: 'Tunnel1', along: true }) + ln(c2, hq);
      s += k === 0 ? fl(br, c1, { c: 'b' }) : fl(br, c2, { c: k === 1 ? 'b' : 'r', off: 16 });
      if (k === 1) s += mark(c1, hq, 0.5);
      const rows = k === 2 ? [['10.0.0.0/8', 'OSPF', '110', '入る'], ['10.0.0.0/16', 'Static', '250', '入る（/16 が長い）']]
        : [['10.0.0.0/8', 'OSPF', '110', k === 1 ? '消える' : '入る'], ['10.0.0.0/8', 'Static', '250', k === 1 ? '入る' : '待機']];
      return s + rib(x + 20, y + 180, rows, (i, j) => i === 0 ? null : k === 2 && i === 2 ? 'r' : (k === 1 ? i === 2 : i === 1) && j === 3 ? 'g' : null);
    }, note: [
      ['同じ 10.0.0.0/8 が 2 つの情報源から来ているので、AD の小さい OSPF（110）が RIB に入ります。', 'スタティック ip route 10.0.0.0 255.0.0.0 192.168.255.1 250 は RIB に入らずに待機します。'],
      ['主回線が切れると、Hello が届かなくなり Dead タイマ（既定 40 秒）でネイバーが落ちます。', 'OSPF の経路が消え、待機していた AD 250 のスタティックが RIB に入って Tunnel1 へ送ります。主回線が戻れば OSPF が再び勝ちます。'],
      ['10.0.100.10 は /8 と /16 の両方に一致し、長い /16 が選ばれます。AD は比べません。', 'AD を 250 にしても平常時から副回線になります。'],
    ][k] }))) }],
    'ospf-mtu-exstart': [{ fig: cmp('DBD に載る IP MTU が相手より大きいと、受け取った側は DBD を捨てる', [
      { head: '今回: HQ-RT01 は IP MTU 1500、BR-RT02 は 1400', tone: 'r', h: 300, draw: (x, y) => seq([['HQ-RT01（1500）', x + 90], ['BR-RT02（1400）', x + 340]], [
        ['HQ-RT01（1500）', 'BR-RT02（1400）', 'Hello（2-Way まで進む）', 'k'],
        ['HQ-RT01（1500）', 'BR-RT02（1400）', 'DBD（MTU 1500）', 'r', { x: true }],
        ['BR-RT02（1400）', 'HQ-RT01（1500）', 'DBD（MTU 1400）', 'b'],
        ['BR-RT02（1400）', 'HQ-RT01（1500）', 'DBD を送り直す（Retransmitting DBD）', 'b', { dash: true }],
        ['HQ-RT01（1500）', 'HQ-RT01（1500）', '→ EXCHANGE で止まる', 'r'],
        ['BR-RT02（1400）', 'BR-RT02（1400）', '→ EXSTART で止まる', 'r'],
      ], { y: y + 14, gap: 34 }),
        note: ['ExStart と Exchange は LSDB の目次（DBD）を交換する段階です。', 'BR-RT02 は相手の MTU（1500）が自分（1400）より大きいので、HQ-RT01 の DBD を捨てます（RFC 2328 10.6）。', 'HQ-RT01 は BR-RT02 の DBD を受け取れるので EXCHANGE に進みますが、BR-RT02 は EXSTART に残ります。', '確認: show ip ospf neighbor の State 列。BR-RT02 の debug に「Nbr 1.1.1.1 has larger interface MTU」。'] },
      { head: 'mtu-ignore を選ばない理由: 網は 1400 を超える IP パケットを通さない', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['router', 'HQ-RT01', 'IP MTU 1500'], ['cloud', '広域イーサ', '1400 まで'], ['router', 'BR-RT02', 'IP MTU 1400']]);
        return c.s + c.go(0, 1, { c: 'r', label: '1500 バイト', trim: [8, 30], ng: true }); },
        note: ['mtu-ignore は比べるのを省くだけで、通せる大きさは変わりません。', '1400 を超える LSA や業務パケットは網内で捨てられます。'] },
      { head: '修正: HQ-RT01 の Gi0/2 に ip mtu 1400（両端をそろえる）', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 380, [['router', 'HQ-RT01', 'IP MTU 1400'], ['router', 'BR-RT02', 'IP MTU 1400']]);
        return c.s + c.go(0, 1, { c: 'g', label: 'DBD（MTU 1400）' }) + c.go(1, 0, { c: 'g', label: 'DBD（MTU 1400）', ly: 15 }); },
        note: ['両端が 1400 になると DBD を受け取り合い、Exchange → Loading → FULL まで進みます。', '確認: 両方の show ip ospf neighbor で FULL。'] },
    ]) }],
    'ospf-passive-default': [{ fig: cmp('passive にした IF は Hello を送受信しない（ネットワークの広告は続く）', [
      ['意図: アップリンク Gi0/0 だけ no passive、ユーザ VLAN は passive', 'g', 0],
      ['実際: no passive にしたのは未使用の Gi0/1。Gi0/0 は passive のまま', 'r', 1],
    ].map(([head, tone, k]) => ({ head, tone, h: 330, draw: (x, y) => {
      const core = node(x + 200, y + 36, 'router', 'CORE-RT01'), dist = node(x + 200, y + 150, 'l3', 'DIST-RT01'), v30 = node(x + 90, y + 250, 'pc', 'Vlan30（3F）'), v40 = node(x + 310, y + 250, 'pc', 'Vlan40（4F）');
      let s = core.s + dist.s + v30.s + v40.s + ln(dist, v30, { dash: true }) + ln(dist, v40, { dash: true })
        + t(x + 22, y + 210, 'passive', { size: 11, fill: C.sub }) + t(x + 380, y + 210, 'passive', { size: 11, fill: C.sub, anchor: 'end' });
      s += wire(x + 234, y + 150, x + 300, y + 150, { dash: true }) + t(x + 306, y + 147, 'Gi0/1（shutdown）', { size: 11 }) + (k ? t(x + 306, y + 163, '!no passive', { size: 11 }) : '');
      if (k === 0) s += ln(core, dist, { label: 'Gi0/0', lx: 48, ly: 4 }) + fl(dist, core, { c: 'g', off: -16, label: 'Hello', along: false, lx: -30, ly: 4 }) + fl(core, dist, { c: 'g', off: -16 });
      else s += ln(core, dist, { label: 'Gi0/0 passive', lx: 52, ly: 4, c: 'r', lc: C.red }) + mark(core, dist, 0.5);
      return s;
    }, note: [
      ['passive-interface default は全 IF を passive にするので、ネイバーが要る IF だけ no passive-interface で外します。', 'passive の IF のネットワーク（10.30.0.0/24 など）は OSPF で広告され続けます。Hello だけが止まります。'],
      ['手順書の Gi0/1 は shutdown 中の未使用ポートで、実際のアップリンクは Gi0/0 でした。', 'Gi0/0 で Hello が止まり CORE-RT01 とのネイバーが落ち、DIST-RT01 は本社の経路とデフォルトルートを失いました。', '確認: DIST-RT01 の show ip protocols の Passive Interface(s) に Gi0/0、show cdp neighbors で CORE-RT01 が Gi0/0。'],
    ][k] }))) }],
    'ospf-area-design': [{ fig: cmp('エリアを分けて ABR で集約すると、拠点の回線の変化が他のエリアに伝わらない', [
      { head: '単一エリア: 京都の回線のフラップで、全ルータが SPF を計算し直す', tone: 'r', h: 230, draw: (x, y) => {
        let s = zone(x + 20, y + 14, 440, 170, 'area 0（全拠点）', 'k');
        const R = [[90, 70, '本社'], [210, 70, '東京'], [330, 70, '仙台'], [90, 140, '大阪'], [210, 140, '京都'], [330, 140, '福岡']].map(([a, b, n]) => node(x + a, y + b, 'router', n));
        s += R.map(n => n.s).join('') + ln(R[0], R[1]) + ln(R[1], R[2]) + ln(R[0], R[3]) + ln(R[3], R[4], { c: 'r', dash: true }) + ln(R[4], R[5]);
        return s + R.map(n => t(n.x + 34, n.y - 12, 'SPF', { size: 10, bold: true, fill: C.red })).join('');
      }, note: ['1 つのエリアでは、どこか 1 本の回線の変化（LSA タイプ 1・2）が全ルータに届き、全ルータが SPF を計算し直します。', '拠点が 40 を超えると、どこかのフラップで常に再計算が起きます。'] },
      { head: 'マルチエリア＋集約: 京都のフラップは area 10 の中だけ。area 0 には集約経路 1 本だけ', tone: 'g', h: 250, draw: (x, y) => {
        let s = zone(x + 20, y + 40, 252, 150, 'area 0', 'k') + zone(x + 174, y + 8, 286, 196, 'area 10（関西）', 'k');
        const hq = node(x + 80, y + 104, 'router', '本社', { sub: '10.10.0.0/21 だけ' }), abr = node(x + 222, y + 104, 'router', 'KANSAI-ABR'), k1 = node(x + 330, y + 60, 'router', '大阪'), k2 = node(x + 410, y + 60, 'router', '京都'), k3 = node(x + 370, y + 150, 'router', '神戸');
        s += hq.s + abr.s + k1.s + k2.s + k3.s + ln(hq, abr) + ln(abr, k1) + ln(k1, k2, { c: 'r', dash: true }) + ln(abr, k3);
        s += fl(abr, hq, { c: 'b', off: 16 }) + t(k2.x + 32, k2.y - 14, 'SPF', { size: 10, bold: true, fill: C.red }) + t(k1.x + 32, k1.y - 14, 'SPF', { size: 10, bold: true, fill: C.red });
        return s;
      }, note: ['エリアの中の変化はそのエリアに閉じ、他のエリアには ABR が作る要約（LSA タイプ 3）だけが届きます。', 'ABR の area 10 range 10.10.0.0 255.255.248.0 で集約すると、拠点の回線が落ちても集約経路は変わらないので、area 0 では何も起きません。'] },
      { head: '集約の範囲: 今の 4 拠点は /22、将来の 6 拠点分は /21', tone: 'k', h: 200, draw: (x, y) => {
        const N = ['大阪', '京都', '神戸', '奈良', '和歌山', '滋賀', '空き', '空き'], w = 54;
        let s = N.map((n, i) => box(x + 20 + i * w, y + 70, w, 40, [`10.10.${i}`, n], { c: i < 4 ? 'b' : i < 6 ? 'a' : 'w', size: 10 })).join('');
        s += `<path d="M${x + 20},${y + 58} v-8 h${4 * w} v8" fill="none" stroke="${C.blue}" stroke-width="1.6"/>` + t(x + 20 + 2 * w, y + 42, '10.10.0.0/22（4 = 2²）', { size: 11, anchor: 'middle', bold: true, fill: C.blue });
        s += `<path d="M${x + 20},${y + 122} v8 h${8 * w} v-8" fill="none" stroke="${C.gray}" stroke-width="1.6"/>` + t(x + 20 + 4 * w, y + 148, '10.10.0.0/21（8 = 2³、255.255.248.0）', { size: 11, anchor: 'middle', bold: true });
        return s;
      }, note: ['/24 が 4 つなら 4 = 2² で /24 − 2 = /22。', '将来 6 拠点は 2 のべき乗に切り上げて 8 = 2³、/24 − 3 = /21 を最初から確保します。', '集約経路を後から変えると、他のエリアの全ルータに変更が伝わります。'] },
      { head: '集約の裏返し: 京都が落ちても本社は気付かず、ABR の Null0 で捨てられる', tone: 'a', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['router', '本社', '10.10.0.0/21 だけ'], ['router', 'KANSAI-ABR', 'Null0（集約の破棄経路）'], ['router', '京都', '!回線断']]);
        return c.s + c.go(0, 1, { c: 'b', label: '10.10.1.5 宛' }) + c.go(1, 2, { c: 'r', trim: [10, 56], ng: true }); },
        note: ['本社は集約経路で ABR まで送り、ABR が自動で作る Null0 で捨てられます。', 'Null0 が無いと、ABR のデフォルトルートなどに流れてループすることがあります。'] },
    ]) }],
  });
})();
