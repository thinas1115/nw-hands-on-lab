// L2 の図: docs/research/l2/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
// 1 枚の図が 2 項目を別々のコマで描いているときは memo: 'id:2,id:3' と並べる
(function () {
  const { svg, t, box, wire, arrow, side, dev, term, termH, termAt, termNums, table, panels, flowV, ng, ok, seq, num, zone, pkt, C } = NW.K;
  const L = id => NW.learn[id];
  const append = NW.addPartsAfter, after = NW.addSecAfter;
  const lbl = (x, y, s, o = {}) => t(x, y, s, Object.assign({ size: 11, fill: C.sub }, o));
  const lead = (id, s, pts) => { L(id).lead = s + '<ul class="lead-pts">' + pts.map(p => `<li>${p}</li>`).join('') + '</ul>'; };
  const tag = (id, tab, h, m, idx = 0) => {
    const T = tab === 'base' ? L(id) : (NW.learnTab[id] || {})[tab], s = T && T.secs.find(x => x.h === h);
    if (!s) { console.warn('節が見つかりません:', id, tab, h); return; }
    if (s.fig) s.memo = m; else if (s.parts && s.parts[idx]) s.parts[idx].memo = m; else console.warn('図のない節です:', id, tab, h);
  };
  // 出力の行に番号を付け、下に番号ごとの説明を並べる。marks は NW.K.termNums の形（[[[行, 開始列, 終了列], ...], 番号]）
  const readOut = (lines, marks, notes, o = {}) => {
    const w = o.w || 590; let s = term(20, 10, w, lines, { size: 11 });
    s += termNums(termAt(20, 10, 11), lines, marks.map(([sp, n]) => [sp, n, (notes[n - 1] || [])[1] === 'a' ? 'a' : 'b']), { x: w + 30 });
    const y0 = 10 + termH(lines.length) + 30;
    notes.forEach(([l, c], i) => { s += num(32, y0 + i * 26, i + 1) + t(52, y0 + 4 + i * 26, l, { size: 12, fill: c === 'r' ? C.red : c === 'a' ? C.amber : C.ink }); });
    return { s, h: y0 + notes.length * 26 + 4 };
  };
  // スイッチの前面（ポートの並び）。ports = [[x, 番号, 色], ...]
  const front = (x, y, w, name, ports) => box(x, y, w, 40, null, { c: 'k' }) + t(x + 10, y - 8, name, { size: 12, bold: true }) + ports.map(([px, n, c]) => box(px - 14, y + 8, 28, 24, String(n), { c: c || 'w', size: 11, bold: true })).join('');

  // ================================================================ l2-vlan
  const vlanFlood = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 236, heads: ['① 宛先 MAC（PC-C）が MAC アドレステーブルにある: Gi1/0/3 だけへ送る', '② 宛先 MAC がテーブルにない・ブロードキャスト: VLAN 10 の他のポートすべてへ'], tones: ['k', 'a'] });
    let s = P.s;
    const PX = [100, 180, 260, 360, 440, 520];
    P.ys.forEach((y, i) => {
      s += front(60, y + 60, 500, 'SW1', PX.map((x, k) => [x, k + 1, k < 3 ? 'b' : 'w']));
      PX.forEach((x, k) => { s += dev(x, y + 170, 'pc', 'PC-' + 'ABCDEF'[k]) + wire(x, y + 100, x, y + 150, { c: 'k' }); });
      s += lbl(180, y + 226, 'VLAN 10（Gi1/0/1〜3）', { anchor: 'middle', fill: C.blue }) + lbl(440, y + 226, 'VLAN 20（Gi1/0/4〜6）', { anchor: 'middle' });
      s += side(100, y + 150, 100, y + 100, { off: 12, c: 'b', trim: [4, 4] });
      if (!i) s += side(260, y + 100, 260, y + 150, { off: 12, c: 'b', trim: [4, 4] });
      else s += side(180, y + 100, 180, y + 150, { off: 12, c: 'a', trim: [4, 4] }) + side(260, y + 100, 260, y + 150, { off: 12, c: 'a', trim: [4, 4] }) + [360, 440, 520].map(x => ng(x + 22, y + 130)).join('');
      s += table(580, y + 44, [52, 62], [['MAC', 'ポート'], ['PC-A', '1'], ['PC-C', i ? '（なし）' : '3']], { size: 11, rh: 24, hl: (r, c) => (r === 2 && i ? 'a' : null) });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '同じ VLAN の中での転送');
  })();

  const voice = (() => {
    let s = '';
    s += dev(100, 110, 'switch', 'SW1', { sub: 'Gi1/0/5' }) + dev(380, 110, 'phone', 'IP 電話') + dev(620, 112, 'pc', 'PC');
    s += wire(134, 110, 352, 110, { c: 'k', w: 2 }) + wire(408, 110, 596, 110, { c: 'k', w: 2 });
    s += arrow(140, 36, 350, 36, { c: 'k', dash: true }) + lbl(245, 26, 'CDP / LLDP: 音声 VLAN は 20', { anchor: 'middle' });
    s += pkt(160, 50, [['タグ VLAN 20', 100, 'b'], ['音声', 70, 'w']], { h: 24, size: 11 }) + arrow(330, 86, 160, 86, { c: 'b', w: 2 });
    s += pkt(160, 124, [['タグなし', 70, 'w'], ['PC のデータ', 100, 'w']], { h: 24, size: 11 }) + arrow(330, 160, 160, 160, { c: 'k', w: 2 });
    s += pkt(430, 124, [['タグなし', 70, 'w'], ['PC のデータ', 100, 'w']], { h: 24, size: 11 }) + arrow(600, 160, 430, 160, { c: 'k', w: 2 });
    s += lbl(470, 196, '電話は PC のフレームをタグなしのまま中継する', { anchor: 'middle' });
    s += t(20, 232, ['SW1 はタグ 20 のフレームを VLAN 20（電話）、タグなしのフレームを VLAN 10（PC）として扱う', '*1 つのポートで、電話は VLAN 20、PC は VLAN 10 に分かれる。電話は CDP / LLDP で 20 を知る'], { size: 12, lh: 21 });
    s += term(20, 278, 680, ['interface Gi1/0/5', ' switchport mode access', ' switchport access vlan 10', ' switchport voice vlan 20'], { size: 11.5 });
    return svg(720, 278 + termH(4) + 10, s, '音声 VLAN: 1 つのポートで電話と PC を分ける');
  })();

  const unused = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 未使用ポートが VLAN 10 のまま有効: 持ち込みの PC が業務の VLAN に入る', '② VLAN 999（どこにもつながらない）に入れて shutdown: リンクが上がらない'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(140, y + 80, 'switch', 'SW1', { sub: 'Gi1/0/41' }) + dev(560, y + 84, 'pc', '持ち込み PC');
      s += wire(174, y + 80, 534, y + 80, { c: i ? 'k' : 'r', dash: !!i, w: 2 });
      s += t(354, y + 64, i ? 'access vlan 999 / shutdown → down' : 'access vlan 10 / no shutdown → up', { size: 11.5, anchor: 'middle', fill: i ? C.green : C.red }) + (i ? ng(354, y + 86) : '');
      s += t(354, y + (i ? 140 : 112), i ? '誤って no shutdown しても VLAN 999 には GW も DHCP もない' : 'DHCP で 10.1.10.x を受け、社内のサーバに届く', { size: 11.5, anchor: 'middle', fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '未使用ポートの扱い');
  })();

  const showVlan = (() => {
    const r = readOut(['#SW1# show vlan brief', 'VLAN Name        Status    Ports', '10   OFFICE      active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4', '20   VOICE       active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4', '999  UNUSED      active    Gi1/0/41, Gi1/0/42, Gi1/0/43', '', '#SW1# show interfaces Gi1/0/5 switchport', 'Administrative Mode: static access', 'Operational Mode: static access', 'Access Mode VLAN: 10 (OFFICE)', 'Voice VLAN: 20 (VOICE)'],
      [[[[2, 27], [3, 27], [4, 27]], 1], [[[8]], 2], [[[9]], 3], [[[10]], 4]],
      [['VLAN ごとの所属ポート。トランクのポートはここに出ない（show interfaces trunk で見る）'], ['Operational Mode: 実際に動いているモード。static access ならアクセスポート'], ['Access Mode VLAN: タグなしのフレームを入れる VLAN（PC）'], ['Voice VLAN: タグ付きで受ける電話の VLAN']]);
    return svg(720, r.h, r.s, 'VLAN の所属を出力で確かめる');
  })();

  const useVlan = (() => {
    let s = '';
    s += dev(360, 60, 'l3', 'CORE1') + box(120, 40, 150, 40, ['SVI Vlan10', '10.1.10.1'], { c: 'b', size: 11 }) + box(450, 40, 150, 40, ['SVI Vlan20', '10.1.20.1'], { c: 'w', size: 11 });
    s += wire(272, 60, 326, 60, { c: 'k', dash: true }) + wire(394, 60, 448, 60, { c: 'k', dash: true });
    s += dev(360, 190, 'switch', '3F-SW1') + wire(360, 116, 360, 176, { c: 'k', w: 2.4 }) + lbl(372, 150, 'トランク（VLAN 10, 20）');
    s += dev(160, 300, 'pc', 'PC', { sub: '10.1.10.21 / VLAN 10' }) + dev(360, 300, 'phone', '電話', { sub: '10.1.20.31 / VLAN 20' }) + box(500, 280, 200, 40, ['Gi1/0/41〜48', 'VLAN 999 / shutdown'], { c: 'w', size: 11, dash: true });
    s += wire(180, 280, 330, 204, { c: 'k' }) + wire(360, 284, 360, 222, { c: 'k' }) + wire(540, 278, 392, 204, { c: 'k', dash: true });
    s += t(20, 380, ['PC からのブロードキャスト（ARP・DHCP）は VLAN 10 の中だけに届く', '*PC から電話の VLAN への通信は、CORE1 の SVI Vlan10 → Vlan20 を通る（ここで ACL をかけられる）'], { size: 12, lh: 21 });
    return svg(720, 420, s, '3F のアクセススイッチの VLAN');
  })();

  lead('l2-vlan', 'VLAN は、スイッチをブロードキャストが届く範囲（ブロードキャストドメイン）ごとに論理的に分ける技術です（IEEE 802.1Q、VLAN ID 1〜4094）。アクセスポートは 1 つの VLAN だけに所属し、タグなしのフレームを送受信します。', [
    'ブロードキャストと、宛先が不明なフレームは、同じ VLAN のポートにだけ届きます。', 'VLAN が違う端末同士は、L3（SVI・ルータ）を通って通信します。ACL や FW はそこでかけます。', '音声 VLAN で、1 つのポートの電話（タグ付き）と PC（タグなし）を分けます。', '未使用ポートは使わない VLAN に入れて shutdown します。']);
  tag('l2-vlan', 'base', 'VLAN でスイッチを分ける', 'l2-vlan:1');
  tag('l2-vlan', 'base', 'ブロードキャストが届く範囲', 'l2-vlan:2');
  tag('l2-vlan', 'base', 'VLAN 同士の通信', 'l2-vlan:3');
  append('l2-vlan', 'ブロードキャストが届く範囲', [{ fig: vlanFlood, memo: 'l2-vlan:4', body: {
    need: 'スイッチが宛先のポートを知らないフレームを、すべてのポートに送ると、関係のない VLAN の端末にも届きます。',
    what: 'スイッチは VLAN ごとに MAC アドレステーブルを持ちます。宛先 MAC が表にあればそのポートだけへ、なければ同じ VLAN の受信ポート以外すべてへ送ります（フラッディング）。',
    result: 'フラッディングでも VLAN 20 のポートには届きません。宛先が応答すると、その MAC が表に登録され、以後はそのポートだけに送ります。',
    check: '<code>show mac address-table vlan 10</code> で、宛先の MAC が登録されているかを見ます。',
  } }]);
  after('l2-vlan', 'VLAN 同士の通信', { h: '音声 VLAN', fig: voice, memo: 'l2-vlan:5', body: {
    need: '机のポートは 1 つで、IP 電話の後ろに PC をつなぎます。電話と PC を同じ VLAN にすると、音声の優先制御や ACL を分けられません。',
    what: 'ポートにアクセス VLAN（PC 用）と音声 VLAN（電話用）を設定します。電話は CDP / LLDP で音声 VLAN を知り、自分のフレームにタグを付けて送ります。PC のフレームは電話がタグなしのまま中継します。',
    result: '1 つのポートで、電話は VLAN 20、PC は VLAN 10 に入ります。',
    check: '<code>show interfaces Gi1/0/5 switchport</code> の Access Mode VLAN と Voice VLAN、<code>show cdp neighbors</code> で電話が見えていることを確かめます。',
  } });
  after('l2-vlan', '音声 VLAN', { h: '未使用ポートの扱い', fig: unused, memo: 'l2-vlan:6', body: {
    need: '空いているポートが業務の VLAN のまま有効だと、持ち込みの PC やスイッチをつなぐだけで社内のネットワークに入れます。',
    what: '未使用ポートは、どこにもつながっていない VLAN（GW も DHCP もない VLAN 999 など）に入れ、shutdown します。',
    result: 'ケーブルをつないでもリンクが上がらず、誤って有効にしても業務のネットワークには届きません。',
    check: '<code>show interfaces status</code> で Status が disabled、Vlan が 999 になっているかを見ます。',
  } });
  after('l2-vlan', '未使用ポートの扱い', { h: '所属の確かめ方', fig: showVlan, memo: 'l2-vlan:7', body: {
    need: '端末が通信できないとき、ポートが正しい VLAN に入っているかを最初に確かめます。',
    what: '<code>show vlan brief</code> で VLAN ごとの所属ポートを、<code>show interfaces switchport</code> でポートのモードとアクセス VLAN・音声 VLAN を見ます。',
    result: 'ポートが別の VLAN に入っている、トランクになっている（show vlan brief に出ない）といった設定の誤りが分かります。',
    check: '端末のポートで Operational Mode が static access、Access Mode VLAN が設計どおりかを見ます。',
  } });
  after('l2-vlan', '所属の確かめ方', { h: '使用例: 3F のアクセススイッチ', fig: useVlan, memo: 'l2-vlan:8', body: {
    need: '3F の業務 PC と IP 電話を収容します。PC と電話でアドレスと制御を分け、空きポートは使えないようにします。',
    what: '業務 PC は VLAN 10（10.1.10.0/24）、電話は VLAN 20（10.1.20.0/24）、未使用ポートは VLAN 999 で shutdown。GW は CORE1 の SVI です。',
    result: 'ブロードキャストは VLAN ごとに分かれ、VLAN の間の通信は CORE1 の SVI を通るので、そこで ACL をかけられます。',
    check: '3F-SW1 で <code>show vlan brief</code>、CORE1 で <code>show ip interface brief | include Vlan</code> を見ます。',
  } });

  // ================================================================ l2-trunk
  const trunkTag = (() => {
    let s = '';
    s += dev(60, 170, 'pc', 'PC-A', { sub: 'VLAN 10' }) + dev(240, 170, 'switch', 'SW1') + dev(480, 170, 'switch', 'SW2') + dev(660, 170, 'pc', 'PC-B', { sub: 'VLAN 10' });
    s += wire(84, 168, 206, 168, { c: 'k' }) + wire(274, 168, 446, 168, { c: 'b', w: 3 }) + wire(514, 168, 636, 168, { c: 'k' });
    s += lbl(145, 196, 'アクセス', { anchor: 'middle' }) + t(360, 196, 'トランク', { size: 11.5, anchor: 'middle', bold: true, fill: C.blue }) + lbl(575, 196, 'アクセス', { anchor: 'middle' });
    s += pkt(20, 60, [['MAC', 50, 'w'], ['タイプ', 50, 'w'], ['IP …', 50, 'w']], { h: 26, size: 10.5 });
    s += pkt(240, 60, [['MAC', 50, 'w'], ['VLAN 10', 60, 'b'], ['タイプ', 50, 'w'], ['IP …', 50, 'w']], { h: 26, size: 10.5 });
    s += pkt(530, 60, [['MAC', 50, 'w'], ['タイプ', 50, 'w'], ['IP …', 50, 'w']], { h: 26, size: 10.5 });
    s += t(240, 120, 'SW1 がタグを挿入', { size: 11.5, anchor: 'middle', fill: C.blue }) + t(480, 120, 'SW2 がタグを外す', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += arrow(240, 126, 240, 148, { c: 'b' }) + arrow(480, 126, 480, 148, { c: 'b' });
    s += t(20, 258, ['アクセスポートで受けたフレームは、受けたポートの VLAN に入る。トランクへ送るときにその VLAN 番号のタグを挿入する', '*対向はタグの番号で VLAN を判断し、アクセスポートへ送るときにタグを外す。端末はタグを扱わない'], { size: 12, lh: 21 });
    return svg(720, 302, s, 'タグの挿入と削除');
  })();

  const showTrunk = (() => {
    const r = readOut(['#SW1# show interfaces trunk', 'Port      Mode   Encapsulation  Status    Native vlan', 'Gi1/1/1   on     802.1q         trunking  999', '', 'Port      Vlans allowed on trunk', 'Gi1/1/1   10,20,99', '', 'Port      Vlans allowed and active in management domain', 'Gi1/1/1   10,20,99', '', 'Port      Vlans in spanning tree forwarding state and not pruned', 'Gi1/1/1   10,20,99'],
      [[[[2, 32, 40], [2, 42, 45]], 1], [[[5, 10, 18]], 2], [[[8, 10, 18]], 3], [[[11, 10, 18]], 4]],
      [['Status trunking: トランクとして動いている。Native vlan: タグなしで送る VLAN（両端で同じか）'], ['許可 VLAN: 設定した値。新しい VLAN はここに追加が要る'], ['許可されていて、このスイッチに VLAN が作られているもの'], ['STP で転送中のもの。ここにない VLAN はこのトランクを通らない', 'a']]);
    return svg(720, r.h, r.s, 'show interfaces trunk の 4 つの表');
  })();

  const useTrunk = (() => {
    let s = '';
    s += dev(130, 70, 'switch', '3F-SW1', { sub: 'Gi1/1/1' }) + dev(590, 70, 'l3', 'CORE1', { sub: 'Gi1/0/3' }) + wire(164, 70, 556, 70, { c: 'b', w: 3 });
    s += t(360, 54, 'trunk / allowed 10,20,99 / native 999 / nonegotiate（両端）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(20, 150, 'VLAN 30 を追加する作業', { size: 12.5, bold: true });
    s += term(20, 162, 330, ['#3F-SW1(config-if)# switchport trunk', '#   allowed vlan add 30', '#3F-SW1# show interfaces trunk', 'Port      Vlans allowed on trunk', '!Gi1/1/1   10,20,30,99'], { size: 11 });
    s += term(370, 162, 330, ['#3F-SW1(config-if)# switchport trunk', '#   allowed vlan 30', '#3F-SW1# show interfaces trunk', 'Port      Vlans allowed on trunk', '!Gi1/1/1   30'], { size: 11 });
    s += t(185, 286, '✓ add 付き: 既存の 10,20,99 に 30 を足す', { size: 11.5, anchor: 'middle', fill: C.green }) + t(535, 286, '✕ add なし: 30 だけになり 3F の全端末が停止', { size: 11.5, anchor: 'middle', fill: C.red });
    s += t(20, 318, '*CORE1 側にも同じ add を入れる。変更の前後で show interfaces trunk を取り、許可 VLAN を比べる', { size: 12 });
    return svg(720, 334, s, '3F-SW1 と CORE1 のトランク');
  })();

  lead('l2-trunk', 'トランクは、1 本のリンクで複数の VLAN のフレームを運ぶポートです。フレームに 802.1Q タグ（4 バイト、VLAN ID 12 ビット）を挿入して、どの VLAN のフレームかを対向に伝えます（IEEE 802.1Q）。', [
    '両端でモード（trunk）、許可 VLAN、ネイティブ VLAN をそろえます。', '許可 VLAN の追加は <code>switchport trunk allowed vlan add 30</code>。add なしだと既存の VLAN が外れます。', 'ネイティブ VLAN は使っていない VLAN にし、両端で同じ値にします。', '<code>show interfaces trunk</code> の 4 つ目の表に出ない VLAN は、そのトランクを通りません。']);
  tag('l2-trunk', 'base', 'トランクと 802.1Q タグ', 'l2-trunk:1');
  tag('l2-trunk', 'mech', 'タグの形式', 'l2-trunk:3');
  tag('l2-trunk', 'base', '許可 VLAN', 'l2-trunk:4');
  tag('l2-trunk', 'base', '許可 VLAN の変え方', 'l2-trunk:5');
  tag('l2-trunk', 'base', 'ネイティブ VLAN', 'l2-trunk:6');
  append('l2-trunk', 'トランクと 802.1Q タグ', [{ fig: trunkTag, memo: 'l2-trunk:2', body: {
    need: 'スイッチ間のリンクに VLAN 10 と 20 のフレームが混ざると、受けた側はどの VLAN のフレームか区別できません。',
    what: '送る側のスイッチがトランクへ送るときに 802.1Q タグ（VLAN 番号）を挿入し、受けた側がタグの番号で VLAN を判断します。アクセスポートへ送るときにタグを外します。',
    result: '1 本のリンクで複数の VLAN を運べます。端末はタグを扱わないので、端末の設定は VLAN を意識しません。',
    check: 'トランク上のフレームをタグ付きのまま記録できると、Wireshark の詳細に 802.1Q Virtual LAN の行と ID が出ます（この節の最後の図）。',
  } }]);
  after('l2-trunk', 'ネイティブ VLAN', { h: 'show interfaces trunk の読み方', fig: showTrunk, memo: 'l2-trunk:7', body: {
    need: '新しい VLAN の端末だけが別のスイッチと通信できないとき、途中のトランクで止まっていないかを確かめます。',
    what: '<code>show interfaces trunk</code> は、モード・ネイティブ VLAN、許可 VLAN、作られている VLAN、STP で転送中の VLAN の 4 つの表を出します。',
    result: 'VLAN が 2 つ目の表にない（許可漏れ）、3 つ目にない（VLAN を作っていない）、4 つ目にない（STP でブロック）のどれかで、原因が分かります。',
    check: '途中のすべてのトランクで、対象の VLAN が 4 つ目の表まで出ているかを順に見ます。',
  } });
  after('l2-trunk', 'show interfaces trunk の読み方', { h: '使用例: VLAN を追加する作業', fig: useTrunk, memo: 'l2-trunk:8', body: {
    need: '3F-SW1 と CORE1 の間のトランクに、新しい VLAN 30 を追加します。既存の VLAN 10・20・99 は止められません。',
    what: '両端で <code>switchport trunk allowed vlan add 30</code> を入れ、変更前後に <code>show interfaces trunk</code> を取ります。',
    result: 'add 付きなら許可 VLAN は 10,20,30,99 になります。add を付け忘れると 30 だけになり、3F の全端末の通信が止まります。',
    check: '変更後の許可 VLAN の一覧を、変更前の一覧に 30 を足したものと比べます。',
  } });

  // ================================================================ l2-arp
  const garp = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 216, heads: ['① IP アドレスの重複検出: 使う前に「この IP を使っている人はいるか」を送る', '② HSRP の切替: 新しい Active が GARP で、仮想 MAC が自分の先にあると知らせる'], tones: ['r', 'b'] });
    let s = P.s;
    let y = P.ys[0];
    s += dev(120, y + 90, 'pc', '新しい PC', { sub: '10.1.10.50 を設定' }) + dev(360, y + 90, 'switch', 'SW1') + dev(600, y + 90, 'pc', '既存の PC', { sub: '10.1.10.50（使用中）' });
    s += wire(144, y + 88, 326, y + 88) + wire(394, y + 88, 576, y + 88);
    s += side(150, y + 88, 326, y + 88, { off: -12, c: 'b', trim: [4, 4] }) + side(394, y + 88, 570, y + 88, { off: -12, c: 'b', trim: [4, 4] }) + t(360, y + 50, 'ARP: 10.1.10.50 を使っている人は？（ブロードキャスト）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(570, y + 88, 394, y + 88, { off: -12, c: 'r', trim: [4, 4] }) + side(326, y + 88, 150, y + 88, { off: -12, c: 'r', trim: [4, 4] }) + t(360, y + 136, '応答: 10.1.10.50 は自分（MAC bbbb）→ 新しい PC は使わない', { size: 11.5, anchor: 'middle', fill: C.red });
    y = P.ys[1];
    s += dev(110, y + 64, 'l3', 'CORE1', { sub: '停止' }) + ng(160, y + 52) + dev(110, y + 146, 'l3', 'CORE2', { sub: 'Active に' }) + dev(360, y + 110, 'switch', 'SW1') + dev(600, y + 126, 'pc', 'PC', { sub: 'GW 10.1.10.1' });
    s += wire(144, y + 70, 326, y + 104, { c: 'r', dash: true }) + wire(144, y + 140, 326, y + 116) + wire(394, y + 110, 576, y + 122);
    s += side(144, y + 140, 326, y + 116, { off: 12, c: 'b', trim: [6, 6] }) + t(190, y + 168, 'GARP: 10.1.10.1 は 0000.0c07.ac0a', { size: 11.5, fill: C.blue });
    s += table(420, y + 34, [130, 130], [['0000.0c07.ac0a', 'ポート'], ['切替前', 'Gi1/0/1（CORE1）'], ['GARP の後', 'Gi1/0/2（CORE2）']], { size: 11, rh: 22, hl: (r, c) => (r === 2 ? 'b' : null) });
    return svg(720, P.ys[1] + P.h + 8, s, 'GARP（Gratuitous ARP）の 2 つの使い方');
  })();

  const useArp = (() => {
    let s = '';
    s += dev(90, 80, 'pc', 'PC-A', { sub: '10.1.10.21 / aaaa.aaaa.0021' }) + dev(360, 80, 'switch', 'SW1') + dev(620, 80, 'l3', 'CORE1', { sub: 'Vlan10 10.1.10.1' });
    s += wire(114, 78, 326, 78) + wire(394, 78, 586, 78) + lbl(312, 100, 'Gi1/0/5', { anchor: 'end' }) + lbl(408, 100, 'Gi1/1/1');
    s += side(118, 78, 586, 78, { off: -16, c: 'b', trim: [4, 6] }) + t(360, 40, '宛先 MAC 00aa.bb00.0001（GW）・宛先 IP 10.2.20.10', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(20, 160, 'PC-A の ARP テーブル', { size: 12, bold: true }) + table(20, 170, [100, 120], [['IP', 'MAC'], ['10.1.10.1', '00aa.bb00.0001']], { size: 11, rh: 24 });
    s += t(250, 160, 'SW1 の MAC アドレステーブル', { size: 12, bold: true }) + table(250, 170, [120, 80], [['MAC', 'ポート'], ['aaaa.aaaa.0021', 'Gi1/0/5'], ['00aa.bb00.0001', 'Gi1/1/1']], { size: 11, rh: 24, hl: (r, c) => (r === 1 ? 'b' : null) });
    s += t(480, 160, 'CORE1 の ARP テーブル', { size: 12, bold: true }) + table(480, 170, [100, 120], [['IP', 'MAC'], ['10.1.10.21', 'aaaa.aaaa.0021']], { size: 11, rh: 24, hl: (r, c) => (r === 1 ? 'b' : null) });
    s += t(20, 268, ['10.2.20.10 は別のサブネットなので、PC-A は GW 10.1.10.1 の MAC を ARP で調べて送る', '*「10.1.10.21 はどのポートか」: CORE1 の ARP で MAC を調べ、SW1 の MAC アドレステーブルでそのポートを調べる（青）'], { size: 12, lh: 21 });
    return svg(720, 310, s, 'PC-A から本社のサーバへ');
  })();

  lead('l2-arp', 'MAC 学習は、スイッチが受けたフレームの送信元 MAC と受信ポートを MAC アドレステーブルに登録する動作です。ARP は、同じサブネットの IP アドレスから MAC アドレスを調べるプロトコルです（RFC 826）。', [
    'スイッチは宛先 MAC が表にあればそのポートだけへ、なければ同じ VLAN の全ポートへ送ります。', 'ARP の要求はブロードキャスト、応答はユニキャストです。', '別のサブネットの宛先には、GW の MAC を ARP で調べて送ります。宛先 IP は変えません。', 'MAC アドレステーブルのエントリは既定 300 秒、ルータの ARP は既定 4 時間で消えます（Cisco IOS）。']);
  tag('l2-arp', 'base', 'MAC アドレスと ARP とは', 'l2-arp:1');
  tag('l2-arp', 'base', 'MAC アドレステーブル', 'l2-arp:2,l2-arp:3');
  tag('l2-arp', 'base', 'ARP の流れ', 'l2-arp:4');
  tag('l2-arp', 'base', 'GW の MAC に送るとき', 'l2-arp:5');
  tag('l2-arp', 'base', 'MAC から接続ポートを探す', 'l2-arp:7');
  after('l2-arp', 'GW の MAC に送るとき', { h: 'GARP（Gratuitous ARP）', fig: garp, memo: 'l2-arp:6', body: {
    need: '同じ IP アドレスを 2 台が使うと、ARP の応答が入れ替わり、通信が届いたり届かなかったりします。GW が切り替わったときは、スイッチの MAC アドレステーブルが古いポートを指したままになります。',
    what: 'GARP は、自分の IP について自分で送る ARP です。IP を使い始める前に送って重複を確かめ、HSRP の切替では新しい Active が仮想 MAC を載せて送ります。',
    result: '重複があれば応答が返り、端末はそのアドレスを使いません。切替では、スイッチが仮想 MAC のポートを新しい Active の方へ更新し、PC の ARP テーブルは変えずに通信が続きます。',
    check: 'キャプチャで送信元 IP と宛先 IP が同じ ARP（GARP）を見ます。重複は Windows のイベントログ（IP アドレスの競合）や、ルータの <code>%IP-4-DUPADDR</code> で分かります。',
  } });
  after('l2-arp', 'MAC から接続ポートを探す', { h: '使用例: PC-A から本社のサーバへ', fig: useArp, memo: 'l2-arp:8', body: {
    need: 'PC-A（10.1.10.21）から本社のサーバ 10.2.20.10 に接続します。あわせて、PC-A がどのポートにつながっているかを調べます。',
    what: 'PC-A は GW の MAC を ARP で調べて、宛先 MAC を GW にしたフレームを送ります。SW1 は ARP の要求を受けたときに PC-A の MAC を Gi1/0/5 として学習しています。',
    result: 'CORE1 の ARP テーブルから PC-A の MAC が、SW1 の MAC アドレステーブルからそのポート Gi1/0/5 が分かります。',
    check: 'CORE1 で <code>show ip arp 10.1.10.21</code>、SW1 で <code>show mac address-table address aaaa.aaaa.0021</code> を実行します。',
  } });

  // ================================================================ l2-stp
  const rootElect = (() => {
    let s = '';
    const D = [[180, 70, 'CORE1', '24586', '00aa.0000.0001'], [540, 70, 'CORE2', '28682', '00aa.0000.0002'], [360, 200, 'SW1', '32778', '0011.2233.0001']];
    s += wire(214, 70, 506, 70) + wire(200, 92, 330, 184) + wire(520, 92, 390, 184);
    D.forEach(([x, y, n, p, m], i) => { s += dev(x, y, 'switch', n) + t(x, y + 50, ['priority ' + p, m], { size: 11, anchor: 'middle', lh: 15, fill: i ? C.sub : C.green }); });
    s += t(360, 46, 'BPDU で互いのブリッジ ID を知らせる', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += table(20, 290, [110, 110, 160, 300], [['', 'priority', 'MAC', '結果'], ['CORE1', '24586', '00aa.0000.0001', '最も小さい → ルートブリッジ'], ['CORE2', '28682', '00aa.0000.0002', ''], ['SW1', '32778', '0011.2233.0001', 'MAC は最も小さいが、priority で負ける']], { size: 11.5, rh: 26, hl: (r, c) => (r === 1 ? 'g' : null) });
    s += t(20, 410, ['ブリッジ ID = priority（4096 単位）+ VLAN 番号 + MAC。priority を先に、同じなら MAC を比べ、小さい方が勝つ', 'VLAN 10 の priority 24586 は、設定値 24576 + VLAN 番号 10', '*priority を設定しないと全台 32778 になり、MAC の最も小さいスイッチがルートになる'], { size: 12, lh: 21 });
    return svg(720, 474, s, 'ルートブリッジの選出: ブリッジ ID の小さいスイッチ');
  })();

  const rootGuard = (() => {
    const P = panels(2, { dir: 'v', h: 180, heads: ['① 平常: CORE1 がルート。CORE1 の ACC1 向きのポートに Root Guard', '② ACC1 の先に priority 0 のスイッチがつながる: CORE1 がそのポートをブロック'], tones: ['k', 'r'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(110, y + 90, 'l3', 'CORE1', { sub: 'ルート（24576）' }) + dev(370, y + 90, 'switch', 'ACC1') + (i ? dev(620, y + 90, 'switch', '持ち込み SW', { sub: 'priority 0' }) : '');
      s += wire(144, y + 90, 336, y + 90, { c: i ? 'r' : 'k', dash: !!i }) + (i ? wire(404, y + 90, 586, y + 90) : '');
      s += box(150, y + 46, 110, 24, 'Root Guard', { c: 'b', size: 11 }) + lbl(268, y + 62, 'Gi1/0/3');
      if (i) s += side(586, y + 90, 404, y + 90, { off: -12, c: 'r', trim: [4, 4] }) + side(336, y + 90, 150, y + 90, { off: -12, c: 'r', trim: [4, 30], ng: true }) + t(495, y + 72, 'BPDU（priority 0）', { size: 11, anchor: 'middle', fill: C.red }) + t(180, y + 152, 'root-inconsistent（ブロック）。ルートは CORE1 のまま', { size: 11.5, fill: C.red });
    });
    s += term(20, P.ys[1] + P.h + 16, 680, ['%SPANTREE-2-ROOTGUARD_BLOCK: Root guard blocking port GigabitEthernet1/0/3 on VLAN0010.'], { size: 11 });
    return svg(720, P.ys[1] + P.h + 16 + termH(1) + 8, s, 'Root Guard: 下流からのルートの乗っ取りを止める');
  })();

  const showStp = (() => {
    const r = readOut(['#SW1# show spanning-tree vlan 10', '  Root ID    Priority    24586', '             Address     00aa.0000.0001', '             Cost        4', '             Port        25 (GigabitEthernet1/1/1)', '  Bridge ID  Priority    32778  (priority 32768 sys-id-ext 10)', '             Address     0011.2233.0001', 'Interface        Role Sts Cost   Prio.Nbr Type', 'Gi1/0/1          Desg FWD 4      128.1    P2p Edge', 'Gi1/1/1          Root FWD 4      128.25   P2p', 'Gi1/1/2          Altn BLK 4      128.26   P2p'],
      [[[[1, 13], [2, 13]], 1], [[[3, 13], [4, 13]], 2], [[[5, 13, 30], [6, 13]], 3], [[[9, 17, 25]], 4], [[[10, 17, 25]], 5]],
      [['Root ID: ルートブリッジの priority と MAC（CORE1 か）'], ['Cost・Port: ルートまでのコストと、ルートへ向かうポート'], ['Bridge ID: 自分の priority と MAC'], ['Root FWD: ルートポート、転送中'], ['Altn BLK: 代替ポート、ブロック中（ルートポートの予備）', 'a']]);
    return svg(720, r.h, r.s, 'show spanning-tree の読み方');
  })();

  const useStp = (() => {
    let s = '';
    s += dev(180, 60, 'l3', 'CORE1', { sub: 'ルート 24576 / HSRP Active' }) + dev(540, 60, 'l3', 'CORE2', { sub: 'セカンダリ 28672' }) + dev(360, 200, 'switch', 'SW1');
    s += wire(214, 60, 506, 60, { c: 'k' }) + wire(196, 110, 330, 186, { c: 'g', w: 2.6 }) + wire(524, 110, 390, 186, { c: 'r', dash: true });
    s += t(250, 170, 'Gi1/1/1 Root FWD', { size: 11, anchor: 'end', fill: C.green }) + t(470, 170, 'Gi1/1/2 Altn BLK', { size: 11, fill: C.red });
    s += dev(250, 320, 'pc', 'PC') + dev(470, 320, 'pc', 'PC') + wire(266, 300, 340, 222) + wire(454, 300, 380, 222);
    s += t(360, 290, 'PortFast + BPDU Guard', { size: 11, anchor: 'middle', fill: C.sub });
    s += t(20, 386, ['CORE1 をルート、CORE2 をセカンダリにし、HSRP の Active も CORE1 にそろえる', '*SW1 の CORE1 向きのリンクが切れると、Altn の Gi1/1/2 がすぐ Root になり転送を始める（1 秒未満）'], { size: 12, lh: 21 });
    return svg(720, 430, s, 'コア 2 台とアクセススイッチの STP');
  })();

  lead('l2-stp', 'STP は、冗長な経路を持つ L2 ネットワークで一部のポートをブロックし、ループのない木構造にするプロトコルです（IEEE 802.1D）。RSTP（802.1w）は提案と合意で切替を 1 秒未満にしたもので、Cisco の Rapid PVST+ は VLAN ごとに RSTP を動かします。', [
    'ルートブリッジはブリッジ ID（priority + VLAN + MAC）の小さいスイッチです。priority でコアに固定します。', '各スイッチはルートへのコストが最小のポートをルートポート、予備を代替ポート（ブロック）にします。', 'リンク障害では、代替ポートがすぐルートポートになります。', '端末ポートに PortFast と BPDU Guard、コアの下向きに Root Guard を入れます。']);
  tag('l2-stp', 'base', 'ループとブロードキャストストーム', 'l2-stp:1');
  tag('l2-stp', 'base', 'ルートブリッジとポートの役割', 'l2-stp:2,l2-stp:6');
  tag('l2-stp', 'mech', 'ポートの役割の決め方', 'l2-stp:4');
  tag('l2-stp', 'mech', '提案と合意', 'l2-stp:5');
  tag('l2-stp', 'base', 'ルートブリッジの設計', 'l2-stp:7');
  tag('l2-stp', 'base', '端末側のポートの保護', 'l2-stp:8');
  append('l2-stp', 'ルートブリッジとポートの役割', [{ fig: rootElect, memo: 'l2-stp:3', body: {
    need: 'ループのない木構造を作るには、全スイッチが同じ 1 台をルートブリッジとして選ぶ必要があります。',
    what: '各スイッチは BPDU で自分のブリッジ ID を送り、受けた BPDU と比べて最も小さいものをルートとします。priority を先に比べ、同じなら MAC を比べます。',
    result: '全スイッチが同じルートを選びます。priority を設定しないと、MAC が最も小さい（古い機種のことが多い）スイッチがルートになります。',
    check: '各スイッチの <code>show spanning-tree vlan 10</code> の Root ID の Address が、全台で同じ MAC になっているかを見ます。',
  } }]);
  append('l2-stp', '端末側のポートの保護', [{ fig: rootGuard, memo: 'l2-stp:9', body: {
    need: 'アクセススイッチの先に priority の小さいスイッチがつながると、それがルートになり、コア間のリンクがブロックされてトラフィックが遠回りします。',
    what: 'Root Guard を入れたポートは、今のルートより優先度の高い BPDU を受けると、そのポートを root-inconsistent（ブロック）にします。',
    result: 'ルートは CORE1 のまま変わりません。優先度の高い BPDU が来なくなると、ポートは自動で戻ります。',
    check: '<code>show spanning-tree inconsistentports</code> と、ログの <code>%SPANTREE-2-ROOTGUARD_BLOCK</code> を見ます。',
  } }]);
  after('l2-stp', '端末側のポートの保護', { h: 'show spanning-tree の読み方', fig: showStp, memo: 'l2-stp:10', body: {
    need: 'STP の状態は、どれがルートで、どのポートがブロックされているかを出力で確かめないと分かりません。',
    what: '<code>show spanning-tree vlan 10</code> は、ルートの ID、ルートまでのコストとポート、自分の ID、ポートごとの役割と状態を出します。',
    result: 'Root ID が設計どおりのコアか、ブロック（Altn BLK）が設計どおりのポートかを確かめられます。',
    check: 'Root ID の Address がコアの MAC か、Altn BLK のポートが CORE2 向きのアップリンクかを見ます。',
  } });
  after('l2-stp', 'show spanning-tree の読み方', { h: '使用例: コア 2 台とアクセススイッチ', fig: useStp, memo: 'l2-stp:11', body: {
    need: 'アクセススイッチ 1 を CORE1・CORE2 の両方に 1 本ずつつなぎます。ループを防ぎ、どちらかのリンクが切れても通信を続けます。',
    what: 'Rapid PVST+ で、CORE1 を <code>root primary</code>、CORE2 を <code>root secondary</code> にします。SW1 の端末ポートには PortFast と BPDU Guard を入れます。',
    result: 'SW1 の CORE1 向きがルートポート、CORE2 向きが代替ポート（ブロック）になります。CORE1 向きが切れると 1 秒未満で CORE2 向きに切り替わります。',
    check: 'SW1 の <code>show spanning-tree vlan 10</code> で Gi1/1/1 が Root FWD、Gi1/1/2 が Altn BLK になっていることを見ます。',
  } });

  // ================================================================ l2-lag
  const useLag = (() => {
    let s = '';
    s += dev(130, 80, 'switch', 'SW1') + dev(590, 80, 'l3', 'CORE1');
    s += wire(164, 70, 556, 70, { c: 'b', w: 2.4 }) + wire(164, 90, 556, 90, { c: 'g', w: 2.4 });
    s += `<ellipse cx="200" cy="80" rx="10" ry="20" fill="none" stroke="${C.sub}" stroke-width="2"/><ellipse cx="520" cy="80" rx="10" ry="20" fill="none" stroke="${C.sub}" stroke-width="2"/>`;
    s += lbl(200, 116, 'Po1', { anchor: 'middle', fill: C.ink }) + lbl(520, 116, 'Po1', { anchor: 'middle', fill: C.ink });
    s += t(360, 62, 'Gi1/1/1: PC-A ↔ 10.2.20.10', { size: 11, anchor: 'middle', fill: C.blue }) + t(360, 108, 'Gi1/1/2: PC-B ↔ 10.2.20.10', { size: 11, anchor: 'middle', fill: C.green });
    s += term(20, 140, 680, ['#SW1# show etherchannel summary', 'Group  Port-channel  Protocol    Ports', '!1      Po1(SU)       LACP        Gi1/1/1(P)  Gi1/1/2(P)'], { size: 11 });
    s += t(20, 140 + termH(3) + 26, ['両端 channel-group 1 mode active、Po1 はトランク（VLAN 10, 20）、ハッシュは src-dst-ip', '*通信ごとに送信元・宛先 IP のハッシュで 2 本に分かれる。1 本を抜くと、残りの 1 本で Po1 は up のまま'], { size: 12, lh: 21 });
    return svg(720, 140 + termH(3) + 70, s, 'SW1 と CORE1 を 1G × 2 本で束ねる');
  })();

  tag('l2-lag', 'base', '束ねるとどうなるか', 'l2-lag:1,l2-lag:2');
  tag('l2-lag', 'base', '振り分け（ハッシュ）', 'l2-lag:3');
  tag('l2-lag', 'base', 'LACP のモード', 'l2-lag:4', 1);
  tag('l2-lag', 'base', '使う場面と、両端でそろえる値', 'l2-lag:5');
  tag('l2-lag', 'base', 'LAG と LACP の違い', 'l2-lag:6');
  tag('l2-lag', 'mech', 'ハッシュによる振り分け', 'l2-lag:7');
  tag('l2-lag', 'base', '状態の確認', 'l2-lag:8');
  after('l2-lag', '状態の確認', { h: '使用例: SW1 と CORE1 を束ねる', fig: useLag, memo: 'l2-lag:9', body: {
    need: 'フロアの SW1 と CORE1 の間を 1G × 2 本でつなぎます。STP にブロックさせずに 2 本とも使い、1 本の障害でも通信を続けます。',
    what: '両端で 2 本を <code>channel-group 1 mode active</code> にし、Port-channel1 をトランクにします。振り分けは <code>port-channel load-balance src-dst-ip</code> です。',
    result: '<code>show etherchannel summary</code> で Po1(SU)、メンバが両方 (P) になり、PC ごとの通信が 2 本に分かれます。',
    check: 'メンバごとの <code>show interfaces Gi1/1/1</code> の output rate を比べ、偏りがないかを見ます。',
  } });

  // ================================================================ l2-sec
  const secWhat = (() => {
    let s = '';
    s += dev(80, 170, 'switch', 'ACC1', { sub: '端末ポート' });
    const R = [[50, 'ポートセキュリティ', '持ち込みのハブで 2 台目以上の MAC'], [130, 'DHCP Snooping', '持ち込みの DHCP サーバの応答'], [210, 'DAI', 'GW の IP をかたる ARP（なりすまし）'], [290, 'ストーム制御', 'ループ・異常な端末の大量のブロードキャスト']];
    R.forEach(([y, f, th]) => { s += wire(114, 170, 200, y + 20, { c: 'k' }) + box(200, y, 170, 40, f, { c: 'b', bold: true, size: 12 }) + side(640, y + 20, 372, y + 20, { off: 0, c: 'r', trim: [0, 2] }) + t(420, y + 12, th, { size: 11.5, fill: C.red }) + t(420, y + 46, '→ 破棄・ポート停止', { size: 11, fill: C.sub }); });
    s += t(20, 370, '*どれもアクセススイッチの端末ポート（untrusted）で動き、上位（trusted）のポートでは検査しない', { size: 12 });
    return svg(720, 386, s, 'L2 セキュリティの 4 つの機能と、止めるもの');
  })();

  const binding = (() => {
    let s = seq([['PC-A', 90], ['ACC1', 360], ['DHCP サーバ', 620]], [
      ['PC-A', 'DHCP サーバ', 'Discover（ブロードキャスト）', 'b'],
      ['DHCP サーバ', 'PC-A', 'Offer（trusted のポートから届く → 通す）', 'g'],
      ['PC-A', 'DHCP サーバ', 'Request', 'b'],
      ['DHCP サーバ', 'PC-A', 'ACK 10.1.10.21（リース 86400 秒）', 'g'],
      ['ACC1', 'ACC1', 'ACK の中身を表に登録', 'g', { bold: true }],
    ], { gap: 34 });
    s += term(20, 232, 680, ['#ACC1# show ip dhcp snooping binding', 'MacAddress         IpAddress    Lease(sec)  Type           VLAN  Interface', '!AA:AA:AA:AA:00:21  10.1.10.21   86400       dhcp-snooping  10    GigabitEthernet1/0/5'], { size: 11 });
    s += t(20, 232 + termH(3) + 24, '*この表（MAC・IP・VLAN・ポート）を、DAI と IP Source Guard が検査に使う', { size: 12 });
    return svg(720, 232 + termH(3) + 40, s, 'DHCP Snooping のバインディング表ができる流れ');
  })();

  const trustMiss = (() => {
    const P = panels(2, { dir: 'v', h: 160, heads: ['① アップリンクの trust の設定漏れ: 正規の DHCP サーバの Offer も破棄される', '② アップリンクを trust にした: Offer が通り、PC がアドレスを受ける'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(90, y + 86, 'pc', 'PC', { sub: i ? '10.1.10.21' : '169.254.x.x' }) + dev(300, y + 84, 'switch', 'ACC1') + dev(480, y + 84, 'l3', 'CORE1') + dev(640, y + 84, 'server', 'DHCP');
      s += wire(104, y + 82, 266, y + 82) + wire(334, y + 84, 446, y + 84) + wire(514, y + 84, 622, y + 84);
      s += box(340, y + 40, 80, 22, i ? 'trust' : 'untrust', { c: i ? 'g' : 'r', size: 11, bold: true }) + lbl(380, y + 108, 'Gi1/1/1', { anchor: 'middle' });
      const c = i ? 'g' : 'r'; s += side(622, y + 84, 514, y + 84, { off: -12, c, trim: [4, 4] }) + side(446, y + 84, 334, y + 84, { off: -12, c, trim: [4, i ? 4 : 30], ng: !i }) + (i ? side(266, y + 84, 104, y + 84, { off: -12, c, trim: [4, 6] }) : '') + t(560, y + 70, 'Offer', { size: 11, anchor: 'middle', fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'trust の設定漏れ');
  })();

  const errdis = (() => {
    const r = readOut(['#ACC1# show interfaces status err-disabled', 'Port       Name   Status        Reason', '!Gi1/0/12          err-disabled  psecure-violation', '', '#ACC1# show port-security interface Gi1/0/12', 'Port Status              : Secure-shutdown', 'Violation Mode           : Shutdown', 'Maximum MAC Addresses    : 2', 'Last Source Address:Vlan : cccc.cccc.0003:10', 'Security Violation Count : 1'],
      [[[[2, 32, 49]], 1], [[[7]], 2], [[[8]], 3]],
      [['Reason: 止まった理由（psecure-violation・bpduguard・dhcp-rate-limit など）'], ['許可した数'], ['違反した MAC（3 台目）。この機器を外してから戻す', 'a']]);
    let s = r.s;
    const y = r.h + 10;
    s += flowV([['理由を確かめる', 'k'], ['原因の機器を外す', 'k'], ['shutdown → no shutdown', 'g']], [[0, 0, 'show interfaces status err-disabled の Reason'], [1, 1, '持ち込みのハブ・スイッチ・DHCP サーバを外す'], [2, 2, '自動で戻すなら errdisable recovery cause psecure-violation']], { y, bw: 210, gap: 54, bh: 34 });
    return svg(720, y + 54 * 3, s, 'err-disabled の確認と戻し方');
  })();

  const useSec = (() => {
    let s = '';
    s += dev(360, 60, 'l3', 'CORE1') + dev(600, 60, 'server', 'DHCP', { sub: '10.0.0.53' }) + wire(394, 60, 582, 60);
    s += dev(360, 180, 'switch', '3F-SW1') + wire(360, 116, 360, 166, { c: 'k', w: 2 }) + box(376, 124, 70, 22, 'trust', { c: 'g', size: 11, bold: true }) + lbl(452, 140, 'Gi1/1/1');
    s += dev(150, 300, 'pc', 'PC', { sub: 'Gi1/0/5: 10.1.10.21' }) + dev(570, 300, 'router', '家庭用ルータ', { sub: 'Gi1/0/12（持ち込み）' });
    s += wire(170, 280, 330, 194) + wire(548, 286, 392, 194);
    s += side(548, 286, 392, 194, { off: -12, c: 'r', trim: [8, 26], ng: true }) + t(520, 228, 'Offer 192.168.1.x', { size: 11, fill: C.red });
    s += side(360, 116, 360, 166, { off: -14, c: 'g', trim: [4, 4] }) + side(330, 194, 170, 280, { off: -12, c: 'g', trim: [4, 6] }) + t(170, 232, 'Offer 10.1.10.21', { size: 11, anchor: 'end', fill: C.green });
    s += t(20, 380, ['端末ポートは untrusted で、ポートセキュリティ（最大 2）・ストーム制御 1%・DHCP の受信 15 pps を設定', '*持ち込みのルータの Offer は破棄され、PC は正規のサーバから 10.1.10.x を受ける'], { size: 12, lh: 21 });
    return svg(720, 422, s, '3F のアクセススイッチの L2 セキュリティ');
  })();

  lead('l2-sec', 'L2 セキュリティは、アクセススイッチの端末ポートで、不正な端末の接続・なりすまし・大量のフレームを止める機能の総称です。ポートセキュリティ・DHCP Snooping・DAI・ストーム制御などで、メーカーの機能として実装されています。', [
    'どれも端末ポート（untrusted）で動き、アップリンク（trusted）では検査しません。', 'アップリンクの trust を設定し忘れると、正規の DHCP サーバの応答も破棄されます。', 'DAI は DHCP Snooping の表（MAC・IP・ポート）で ARP を検査します。', '止まったポートは err-disabled になります。理由を確かめ、原因を外してから戻します。']);
  NW.addLearnIntro({ 'l2-sec': [{ h: 'L2 セキュリティとは', fig: secWhat, memo: 'l2-sec:1', body: {
    need: 'アクセススイッチの空きポートや机のポートには、誰でもケーブルをつなげます。持ち込みの機器や設定の誤りで、同じ VLAN の全端末の通信が止まることがあります。',
    what: 'スイッチが端末ポートで受けたフレームを検査し、許可した数を超える MAC、信頼しないポートからの DHCP の応答、表と合わない ARP、しきい値を超えるブロードキャストを破棄します。',
    result: '持ち込みの機器による障害やなりすましを、端末に一番近いスイッチで止められます。',
    check: '<code>show port-security</code>、<code>show ip dhcp snooping statistics</code>、<code>show ip arp inspection statistics</code>、<code>show storm-control</code> の破棄の数を見ます。',
  } }] });
  tag('l2-sec', 'base', 'ポートセキュリティ', 'l2-sec:2');
  tag('l2-sec', 'base', 'DHCP Snooping', 'l2-sec:3');
  tag('l2-sec', 'base', 'Dynamic ARP Inspection', 'l2-sec:5');
  tag('l2-sec', 'base', 'ストーム制御', 'l2-sec:6');
  append('l2-sec', 'DHCP Snooping', [{ fig: binding, memo: 'l2-sec:4', body: {
    need: 'DAI や IP Source Guard で「この ARP・このパケットの送信元は正しいか」を判定するには、どの端末にどの IP が割り当てられたかの記録が要ります。',
    what: 'DHCP Snooping は、trusted のポートから届いた ACK を見て、MAC・IP・VLAN・ポート・リース時間をバインディング表に登録します。',
    result: 'DHCP で受けた端末ごとに表の行ができ、DAI はこの表と合わない ARP を破棄します。',
    check: '<code>show ip dhcp snooping binding</code> で、端末の MAC と IP、ポートが登録されているかを見ます。',
  } }]);
  after('l2-sec', 'ストーム制御', { h: 'trust の設定漏れ', fig: trustMiss, memo: 'l2-sec:7', body: {
    need: 'DHCP Snooping を有効にすると、すべてのポートが untrusted になります。正規の DHCP サーバがあるアップリンクも例外ではありません。',
    what: 'アップリンクに <code>ip dhcp snooping trust</code> を入れないと、正規のサーバの Offer も untrusted のポートから来たものとして破棄されます。',
    result: '全端末がアドレスを受けられず、169.254.x.x（APIPA）になります。trust を入れると Offer が通ります。',
    check: '<code>show ip dhcp snooping</code> の Interface 一覧で、アップリンクが Trusted yes になっているかを見ます。',
  } });
  after('l2-sec', 'trust の設定漏れ', { h: 'err-disabled の確認と戻し方', fig: errdis, memo: 'l2-sec:8', body: {
    need: 'ポートセキュリティ・BPDU Guard・DHCP の受信の上限などに違反すると、ポートは err-disabled になり、端末は通信できなくなります。',
    what: '<code>show interfaces status err-disabled</code> で止まった理由を確かめ、原因の機器を外してから <code>shutdown</code> → <code>no shutdown</code> で戻します。',
    result: '原因を外さずに戻すと、すぐに再び err-disabled になります。',
    check: '戻した後に <code>show interfaces status</code> で connected になり、<code>show port-security interface</code> の Violation Count が増えないことを見ます。',
  } });
  after('l2-sec', 'err-disabled の確認と戻し方', { h: '使用例: 3F のアクセススイッチ', fig: useSec, memo: 'l2-sec:9', body: {
    need: '3F の端末ポートに、持ち込みの家庭用ルータがつながれました。このルータが DHCP で 192.168.1.x を配ると、受けた PC は社内に届かなくなります。',
    what: '3F-SW1 で DHCP Snooping と DAI を VLAN 10 で有効にし、アップリンク Gi1/1/1 だけを trust にします。端末ポートにはポートセキュリティとストーム制御を入れます。',
    result: '家庭用ルータの Offer は Gi1/0/12 で破棄され、PC は正規のサーバ 10.0.0.53 から 10.1.10.x を受けます。',
    check: '<code>show ip dhcp snooping statistics</code> の破棄の数が増え、<code>show ip dhcp snooping binding</code> に PC の行があることを見ます。',
  } });

  // ================================================================ l2-stack
  const stackFail = (() => {
    const P = panels(2, { dir: 'v', h: 220, heads: ['① 平常: メンバ 1 がアクティブ（設定・経路の計算）、メンバ 2 がスタンバイ', '② メンバ 1 が停止: メンバ 2 がアクティブになり、メンバ 3 がスタンバイになる'], tones: ['k', 'b'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      const role = i ? [['停止', 'r'], ['アクティブ（引き継ぎ）', 'b'], ['スタンバイ（新しく選出）', 'b']] : [['アクティブ', 'b'], ['スタンバイ', 'k'], ['メンバ', 'k']];
      [0, 1, 2].forEach(k => { const yy = y + 50 + k * 54; s += dev(200, yy + 14, 'switch', '') + t(250, yy + 19, 'メンバ ' + (k + 1), { size: 12, bold: true }) + t(330, yy + 19, role[k][0], { size: 12, fill: role[k][1] === 'r' ? C.red : role[k][1] === 'b' ? C.blue : C.sub, bold: role[k][1] !== 'k' }); });
      s += `<path d="M168,${y + 64} h-24 v108 h24 M168,${y + 118} h-24" fill="none" stroke="${C.sub}" stroke-width="2"/>` + lbl(80, y + 122, 'スタック', { anchor: 'middle' }) + lbl(80, y + 138, 'ケーブル', { anchor: 'middle' });
      if (i) s += ng(240, y + 70) + t(530, y + 112, ['メンバ 2・3 のポートは', '通信を続ける', '（NSF/SSO 対応の機種）'], { size: 11.5, lh: 18 });
      else s += t(530, y + 122, ['管理 IP・コンフィグは', '1 つ。アクティブが', '全台を制御する'], { size: 11.5, lh: 18 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'スタックのアクティブの切替');
  })();

  const peerLoop = (() => {
    let s = '';
    s += dev(200, 70, 'switch', 'SW-A') + dev(520, 70, 'switch', 'SW-B') + wire(234, 66, 486, 66, { c: 'k', w: 3 }) + lbl(360, 56, 'ピアリンク', { anchor: 'middle' });
    s += dev(360, 230, 'server', 'サーバ', { sub: 'Po10（SW-A と SW-B）' }) + dev(640, 230, 'pc', '機器 X', { sub: 'SW-B だけに接続' });
    s += wire(214, 104, 344, 206) + wire(506, 104, 376, 206) + wire(540, 104, 626, 208);
    s += `<ellipse cx="360" cy="166" rx="74" ry="14" fill="none" stroke="${C.sub}" stroke-width="2"/>`;
    s += side(344, 206, 214, 104, { off: 12, c: 'b', trim: [4, 8] }) + t(210, 168, '① ブロードキャスト', { size: 11, anchor: 'end', fill: C.blue });
    s += side(234, 78, 486, 78, { off: 14, c: 'b', trim: [4, 4] }) + t(360, 112, '② ピアリンクで SW-B へ', { size: 11, anchor: 'middle', fill: C.blue });
    s += side(540, 104, 626, 208, { off: -12, c: 'g', trim: [10, 18] }) + t(620, 150, '③ 送る', { size: 11, fill: C.green });
    s += side(506, 104, 376, 206, { off: 12, c: 'r', trim: [10, 40], ng: true }) + t(470, 196, '④ Po10 には送らない', { size: 11, fill: C.red });
    s += t(20, 320, ['ピアリンクから受けたフレームは、両方のスイッチにメンバのある MC-LAG ポート（Po10）へ送らない', '*Po10 へは SW-A がもう送っている。SW-B からも送るとサーバに 2 つ届き、ループの元になる'], { size: 12, lh: 21 });
    return svg(720, 364, s, 'ピアリンクのループ防止');
  })();

  const coreFail = (() => {
    const P = panels(2, { dir: 'v', h: 200, heads: ['① 平常: SW1 は Po10 の 2 本とも使う', '② CORE1 が停止: LACP で CORE1 向きのメンバが外れ、CORE2 向きの 1 本で続ける'], tones: ['k', 'b'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(220, y + 64, 'l3', 'CORE1', { sub: i ? '停止' : '' }) + dev(500, y + 64, 'l3', 'CORE2') + wire(254, y + 64, 466, y + 64, { c: i ? 'r' : 'k', dash: !!i, w: 2.4 }) + lbl(360, y + 54, 'ピアリンク', { anchor: 'middle' });
      s += dev(360, y + 166, 'switch', 'SW1') + wire(236, y + 98, 340, y + 152, { c: i ? 'r' : 'g', w: 2.4, dash: !!i }) + wire(484, y + 98, 380, y + 152, { c: 'g', w: 2.4 });
      s += `<ellipse cx="360" cy="${y + 136}" rx="56" ry="10" fill="none" stroke="${C.sub}" stroke-width="2"/>` + lbl(430, y + 140, 'Po10');
      if (i) s += ng(266, y + 46) + t(560, y + 150, ['Po10 は up のまま', 'STP の再計算は起きない'], { size: 11.5, lh: 18, fill: C.green });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'コア 1 台が停止したとき');
  })();

  const upgrade = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① スタック: 新しい OS は全台同時に再起動する（全体が数分止まる構成が多い）', '② MC-LAG: 1 台ずつ再起動し、その間はもう 1 台で通信する'], tones: ['r', 'g'] });
    let s = P.s;
    const X = m => 160 + m * 50;
    P.ys.forEach((y, i) => {
      s += wire(X(0), y + 126, X(10), y + 126, { c: 'k' }) + [0, 2, 4, 6, 8, 10].map(m => lbl(X(m), y + 142, m + ' 分', { anchor: 'middle' })).join('');
      const rows = i ? [['CORE1', [[5, 9, 'r', '更新・再起動']]], ['CORE2', [[0, 4, 'r', '更新・再起動']]]] : [['メンバ 1〜3', [[2, 8, 'r', '全台で再起動']]]];
      rows.forEach(([n, bars], k) => { const yy = y + 44 + k * 36; s += t(30, yy + 18, n, { size: 12, bold: true }) + box(X(0), yy, X(10) - X(0), 26, null, { c: 'g' }); bars.forEach(([a, b, c, l]) => { s += box(X(a), yy, X(b) - X(a), 26, l, { c, size: 11 }); }); });
      if (!i) s += t(160, y + 112, '!この間はスタック配下の全ポートが通信できない', { size: 11.5 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'OS の更新: スタックと MC-LAG の違い');
  })();

  const useStack = (() => {
    let s = '';
    s += zone(150, 44, 420, 136, null) + lbl(162, 172, 'vPC ドメイン 10', { fill: C.ink });
    s += dev(230, 96, 'l3', 'CORE1', { sub: 'role priority 100' }) + dev(490, 96, 'l3', 'CORE2', { sub: 'role priority 200' });
    s += wire(264, 92, 456, 92, { c: 'k', w: 3 }) + lbl(360, 82, 'ピアリンク Po1（10G × 2）', { anchor: 'middle' });
    s += dev(640, 96, 'switch', 'MGMT-SW') + wire(230, 82, 640, 82, { c: 'k', dash: true, via: [[230, 26], [640, 26]] }) + wire(524, 100, 606, 100, { c: 'k', dash: true }) + lbl(430, 18, 'キープアライブ（mgmt0 10.9.0.11 ↔ 10.9.0.12、ピアリンクと別の経路）', { anchor: 'middle' });
    s += dev(360, 250, 'switch', 'SW1', { sub: 'Po10（LACP active）' }) + wire(246, 182, 340, 236, { c: 'g', w: 2.4 }) + wire(474, 182, 380, 236, { c: 'g', w: 2.4 });
    s += `<ellipse cx="360" cy="214" rx="56" ry="10" fill="none" stroke="${C.sub}" stroke-width="2"/>`;
    s += term(20, 310, 680, ['#CORE1# show vpc', 'Peer status                       : peer adjacency formed ok', 'vPC keep-alive status             : peer is alive', 'id    Port   Status Consistency Reason', '!10    Po10   up     success     success'], { size: 11 });
    return svg(720, 310 + termH(5) + 10, s, 'コアの vPC とアクセススイッチ');
  })();

  lead('l2-stack', 'スタックは複数台のスイッチを専用ケーブルでつなぎ 1 台として管理・転送する技術、MC-LAG（Cisco vPC、Arista MLAG など）は 2 台が制御を別に持ったまま、対向からは 1 台に見える LAG を作る技術です。どちらもメーカー独自で、対向は通常の LACP です。', [
    '2 台に分けたリンクを 1 つの LAG にし、STP にブロックさせずに両方使います。', 'スタックは制御が 1 つ（設定も 1 つ）、OS の更新は全台同時に再起動します。', 'MC-LAG は制御が 2 つで、1 台ずつ更新できます。2 台で設定をそろえる必要があります。', 'MC-LAG のキープアライブはピアリンクと別の経路にします。']);
  tag('l2-stack', 'base', 'MC-LAG（vPC / MLAG）', 'l2-stack:1');
  tag('l2-stack', 'mech', 'MC-LAG の仕組み', 'l2-stack:3');
  tag('l2-stack', 'base', 'ピアリンクとキープアライブ', 'l2-stack:6');
  append('l2-stack', 'スタック', [{ fig: stackFail, memo: 'l2-stack:2', body: {
    need: 'スタックは 1 台のアクティブが全台を制御するので、アクティブが止まったときに制御を引き継ぐ仕組みが要ります。',
    what: 'スタンバイがアクティブの状態を同期しておき、アクティブが止まると引き継ぎます。残りのメンバから新しいスタンバイを選びます。',
    result: 'NSF/SSO に対応した機種では、引き継ぎの間もメンバ 2・3 のポートの転送は続きます。止まったメンバのポートは通信できません。',
    check: '<code>show switch</code> の Role（Active / Standby / Member）と State（Ready）を見ます。',
  } }]);
  append('l2-stack', 'MC-LAG（vPC / MLAG）', [{ fig: peerLoop, memo: 'l2-stack:4', body: {
    need: 'ピアリンクは MAC の同期と、片側にしかつながっていない機器への通信に使います。ピアリンクから来たフレームを MC-LAG ポートへ送ると、同じフレームが 2 回届きます。',
    what: 'ピアリンクから受けたフレームは、両方のスイッチにメンバのある MC-LAG ポートへは送りません。片側にしかつながっていない機器へは送ります。',
    result: 'サーバには SW-A からの 1 つだけが届き、機器 X には SW-B から届きます。',
    check: 'NX-OS では <code>show vpc</code> で各 vPC が up、ピアリンクが up であることを見ます。',
  } }, { fig: coreFail, memo: 'l2-stack:5', body: {
    need: 'コア 1 台の停止や再起動のたびに STP の再計算が起きると、アクセススイッチ配下の通信が止まります。',
    what: 'SW1 からは Po10 という 1 つの LAG なので、CORE1 が止まると LACP で CORE1 向きのメンバが外れ、CORE2 向きのメンバだけで転送を続けます。',
    result: 'Po10 は up のままで、STP の再計算は起きません。帯域は 1 本分になります。',
    check: 'SW1 の <code>show etherchannel summary</code> で、Po10 が (SU) のまま、CORE1 向きのメンバが (D) になっていることを見ます。',
  } }]);
  after('l2-stack', 'ピアリンクとキープアライブ', { h: 'OS の更新', fig: upgrade, memo: 'l2-stack:7', body: {
    need: 'コアの OS の更新は定期的に必要です。更新のたびに配下の全通信が止まると、作業の時間帯が限られます。',
    what: 'スタックは制御が 1 つなので、新しい OS は全台同時に再起動して適用する構成が多いです。MC-LAG は 2 台が別々なので、1 台ずつ更新できます。',
    result: 'MC-LAG では片側の再起動の間、もう 1 台で通信を続けられます。スタックでは、再起動の間スタック配下の通信が止まります。',
    check: '作業計画に、再起動の順番と、各段階で通信が続いているかの確認（<code>show vpc</code>、対向の <code>show etherchannel summary</code>）を書きます。',
  } });
  after('l2-stack', 'OS の更新', { h: '使用例: コアの vPC', fig: useStack, memo: 'l2-stack:8', body: {
    need: 'コアに CORE1・CORE2 を置き、アクセススイッチ 1 を両方につなぎます。STP のブロックなしで 2 本とも使い、コア 1 台の停止でも通信を続けます。',
    what: 'vPC ドメイン 10 を作り、ピアリンクは 10G × 2 本の Po1、キープアライブは管理ネットワーク（mgmt0）にします。SW1 側は通常の LACP の Po10 です。',
    result: '<code>show vpc</code> で peer adjacency formed ok、peer is alive、Po10 が up・success になります。',
    check: '<code>show vpc consistency-parameters vpc 10</code> で、2 台の設定の不一致がないことを見ます。',
  } });
})();
