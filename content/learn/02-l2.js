// 教材: L2 スイッチング
(function () {
  const { svg, steps, seq, t, box, line, arrow, wire, num, note, dev, pkt, table, term, termAt, callout, zone, bar, ok, ng, panels, side, C } = NW.K;
  const VC = { 10: 'b', 20: 'g', 30: 'a', 99: 'k' };
  // スイッチの前面（ポートの色 = VLAN）。ports = [[番号, vlan], ...]
  const front = (x, y, ports, o = {}) => `<rect x="${x}" y="${y}" width="${o.w || ports.length * 46 + 20}" height="50" rx="5" fill="#334155"/>` + (o.name ? t(x + 10, y - 6, o.name, { bold: true }) : '')
    + ports.map(([n, v], i) => `<rect x="${x + 14 + i * 46}" y="${y + 12}" width="32" height="26" rx="3" fill="${v ? NW.K.C[{ b: 'blueL', g: 'greenL', a: 'amberL', k: 'grayL', r: 'redL' }[VC[v] || 'k']] : '#0f172a'}" stroke="${v ? NW.K.C[{ b: 'blue', g: 'green', a: 'amber', k: 'gray', r: 'red' }[VC[v] || 'k']] : '#64748b'}" stroke-width="2"/>` + t(x + 30 + i * 46, y + 30, String(n), { size: 11, anchor: 'middle', bold: true, fill: v ? C.ink : '#94a3b8' })).join('');

  // ---------------------------------------------------------------- VLAN
  const vlan1 = svg(720, 290, `
    ${zone(70, 115, 230, 90, '', 'b')}${zone(360, 115, 230, 90, '', 'g')}
    ${front(170, 40, [[1, 10], [2, 10], [3, 10], [4, 20], [5, 20], [6, 20], [7, 99], [8, 99]], { name: 'SW1（1 台）' })}
    ${[0, 1, 2].map(i => dev(110 + i * 70, 150, 'pc', `PC-${'ABC'[i]}`) + wire(110 + i * 70, 130, 200 + i * 46, 90, { c: 'b' })).join('')}
    ${[0, 1, 2].map(i => dev(400 + i * 70, 150, 'pc', `PC-${'DEF'[i]}`) + wire(400 + i * 70, 130, 338 + i * 46, 90, { c: 'g' })).join('')}
    ${t(185, 228, 'VLAN 10（営業）', { anchor: 'middle', bold: true, fill: C.blue })}${t(475, 228, 'VLAN 20（開発）', { anchor: 'middle', bold: true, fill: C.green })}
    ${t(600, 70, 'VLAN 99', { size: 11, fill: C.sub })}${t(600, 84, '（未使用）', { size: 11, fill: C.sub })}
    ${note(20, 244, 680, ['同じ VLAN のポート同士だけが L2 でつながります。VLAN ごとに、別々のスイッチがあるのと同じ動きになります。'])}`, 'VLAN（1 台のスイッチを論理的に分ける）');

  const bcast = svg(720, 250, `
    ${front(170, 30, [[1, 10], [2, 10], [3, 10], [4, 20], [5, 20], [6, 20]], {})}
    ${dev(110, 150, 'pc', 'PC-A', { sub: '送信元' })}${dev(200, 150, 'pc', 'PC-B')}${dev(290, 150, 'pc', 'PC-C')}
    ${dev(400, 150, 'pc', 'PC-D')}${dev(490, 150, 'pc', 'PC-E')}${dev(580, 150, 'pc', 'PC-F')}
    ${arrow(110, 128, 200, 82, { c: 'r', w: 2.5 })}
    ${arrow(246, 82, 200, 128, { c: 'r', w: 2.5 })}${arrow(292, 82, 290, 128, { c: 'r', w: 2.5 })}
    ${[400, 490, 580].map(x => ng(x, 112)).join('')}
    ${t(20, 236, 'PC-A のブロードキャスト（ARP など）は VLAN 10 のポートにだけ届き、VLAN 20 には出ていきません。', { size: 12, bold: true })}`, 'ブロードキャストが届く範囲 = VLAN');

  const intervlan = svg(720, 290, `
    ${dev(360, 40, 'l3', 'L3 スイッチ', { sub: '' })}
    ${wire(290, 28, 328, 36, { dash: true })}${wire(430, 28, 392, 36, { dash: true })}
    ${box(170, 6, 120, 44, ['SVI Vlan10', '10.1.10.1'], { c: 'b', size: 11 })}${box(430, 6, 120, 44, ['SVI Vlan20', '10.1.20.1'], { c: 'g', size: 11 })}
    ${dev(160, 200, 'pc', 'PC-A', { sub: '10.1.10.11 / VLAN 10' })}${dev(560, 200, 'pc', 'PC-D', { sub: '10.1.20.21 / VLAN 20' })}
    ${arrow(180, 176, 300, 80, { c: 'b', w: 2.5, label: '① GW へ', lx: -30 })}
    ${arrow(420, 80, 540, 176, { c: 'g', w: 2.5, label: '② 別 VLAN へルーティング', lx: 60 })}
    ${note(20, 256, 680, ['VLAN をまたぐ通信は、必ずルータか L3 スイッチを通ります（L2 だけでは届きません）。'])}`, 'VLAN 同士の通信はルーティングが必要');

  // ---------------------------------------------------------------- トランク
  const trunk = svg(720, 300, `
    ${dev(90, 60, 'switch', 'SW1')}${dev(630, 60, 'switch', 'SW2')}
    <rect x="126" y="52" width="468" height="16" rx="8" fill="#f1f5f9" stroke="${C.sub}"/>
    ${t(360, 40, 'トランク（1 本のリンクで複数の VLAN を運ぶ）', { anchor: 'middle', bold: true })}
    ${[['10', 'b', 170], ['20', 'g', 300], ['30', 'a', 430]].map(([v, c, x]) => box(x, 52, 90, 16, `VLAN ${v}`, { c, size: 10, r: 8 })).join('')}
    ${t(20, 124, 'トランク上のフレームには「どの VLAN か」を示すタグ（802.1Q）が入る', { bold: true })}
    ${pkt(40, 140, [['宛先 MAC', 100, 'g'], ['送信元 MAC', 100, 'g'], ['802.1Q タグ', 110, 'b', 'VLAN ID = 10'], ['タイプ', 70, 'g'], ['IP パケット', 200, 'k']])}
    ${callout(355, 186, 380, 214, '4 バイトのタグ。中の 12 ビットが VLAN 番号（1〜4094）', { size: 11 })}
    ${note(20, 230, 680, ['アクセスポート（PC 側）はタグなし、トランク（スイッチ同士）はタグ付き。', 'スイッチは入ってきたアクセスポートの VLAN 番号をタグに書き、相手は外して該当 VLAN のポートへ出します。'])}`, 'トランクと 802.1Q タグ');

  const allowed = svg(720, 270, `
    ${dev(90, 60, 'switch', 'SW1', { sub: 'allowed 10,20,30' })}${dev(630, 60, 'switch', 'SW2', { sub: 'allowed 10,20' })}
    ${wire(126, 60, 594, 60, { w: 3 })}
    ${arrow(140, 40, 580, 40, { c: 'b', label: 'VLAN 10 ✓' })}
    ${arrow(140, 90, 580, 90, { c: 'g', label: 'VLAN 20 ✓', ly: 16 })}
    ${arrow(140, 126, 440, 126, { c: 'a', label: 'VLAN 30', ly: -6 })}${ng(462, 132)}${t(480, 130, 'SW2 が受け取らない', { size: 12, fill: C.red, bold: true })}
    ${note(20, 164, 680, ['許可 VLAN（allowed vlan）は、トランク上を通してよい VLAN のリストです。', '両端のリストに入っている VLAN だけが通ります。片側に足し忘れると、その VLAN だけ通信できません。', '!ポートは up / up のままなので、ランプやリンク状態では気付けません。'])}`, '許可 VLAN（両端で許可している VLAN だけが通る）');

  const addcmd = (() => {
    const VC = { 10: 'b', 20: 'g', 30: 'p' };
    // トランクの絵: 両端のスイッチと、通る VLAN の線（cut は切れた VLAN）
    const trunk = (x, y, w, ok, cut = []) => {
      let s = box(x, y, 34, 16 + 20 * (ok.length + cut.length), 'SW1', { c: 'k', size: 10, bold: true }) + box(x + w - 34, y, 34, 16 + 20 * (ok.length + cut.length), 'SW2', { c: 'k', size: 10, bold: true });
      [...ok, ...cut].forEach((v, k) => {
        const yy = y + 18 + k * 20, isCut = cut.includes(v);
        s += isCut ? wire(x + 34, yy, x + w - 34, yy, { c: 'r', dash: true }) + t(x + w / 2, yy + 4, '✕ VLAN ' + v + ' 切断', { size: 10, anchor: 'middle', bold: true, fill: C.red }) : wire(x + 34, yy, x + w - 34, yy, { c: VC[v], w: 2.5 }) + t(x + w / 2, yy - 2, 'VLAN ' + v, { size: 10, anchor: 'middle', bold: true, fill: { b: C.blue, g: C.green, p: C.purple }[VC[v]] });
      });
      return s;
    };
    let s = t(20, 14, '例: VLAN 10,20 を許可しているトランクに VLAN 30 を足したい', { bold: true });
    s += box(20, 30, 200, 236, null, { c: 'k' }) + t(32, 52, '作業前', { bold: true }) + trunk(32, 120, 176, [10, 20]);
    s += t(32, 210, 'allowed vlan 10,20', { size: 11, mono: true });
    s += `<path d="M226,148 l14,0" stroke="${C.gray}" stroke-width="2.5"/><path d="M240,88 l0,120" stroke="${C.gray}" stroke-width="2.5"/>`;
    s += arrow(240, 88, 256, 88, { c: 'k' }) + arrow(240, 208, 256, 208, { c: 'k' });
    s += box(262, 30, 438, 116, null, { c: 'r' }) + t(274, 50, '✕ switchport trunk allowed vlan 30', { bold: true, fill: C.red, mono: true, size: 12 }) + trunk(274, 62, 230, [30], [10, 20]) + t(516, 92, ['→ リストが「30 だけ」', '→ 10,20 が一斉に切れる'], { size: 11, fill: C.red, bold: true });
    s += box(262, 154, 438, 116, null, { c: 'g' }) + t(274, 174, '✓ switchport trunk allowed vlan add 30', { bold: true, fill: C.green, mono: true, size: 12 }) + trunk(274, 186, 230, [10, 20, 30]) + t(516, 216, ['→ 今のリストに 30 を足す', '→ 10,20,30 になる'], { size: 11, fill: C.green, bold: true });
    return svg(720, 340, s + note(20, 282, 680, ['外すときは remove を使います（switchport trunk allowed vlan remove 30）。', '作業前に show interfaces trunk で今のリストを記録し、作業後に同じコマンドで比べます。']), '許可 VLAN を変えるときの書き方');
  })();

  const native = svg(720, 260, `
    ${dev(90, 60, 'switch', 'SW1', { sub: 'native vlan 1' })}${dev(630, 60, 'switch', 'SW2', { sub: 'native vlan 99' })}
    ${wire(126, 60, 594, 60, { w: 3 })}
    ${arrow(140, 46, 580, 46, { c: 'r', label: 'タグなしで送る（VLAN 1 のつもり）' })}
    ${t(360, 84, 'SW2 は VLAN 99 として受け取る → 別の VLAN に混ざる', { anchor: 'middle', size: 12, fill: C.red, bold: true })}
    ${note(20, 136, 680, ['ネイティブ VLAN は「トランク上でタグを付けずに送る VLAN」です。', '両端で番号が違うと、別の VLAN にフレームが混ざります（CDP がミスマッチを警告します）。', '運用では両端を同じ、使っていない番号にそろえます。'])}`, 'ネイティブ VLAN（両端で同じ番号にする）');

  // ---------------------------------------------------------------- MAC / ARP
  const mac = (() => {
    const P = panels(3, { dir: 'v', y: 4, h: 256, heads: ['① A が B 宛てに送った', '② スイッチは B の場所を知らない', '③ B が A に返事をした'], tones: ['b', 'a', 'g'] });
    const msg = [['送信元 MAC aaaa を、受けた', 'ポート Gi0/1 と一緒に覚える（学習）。'], ['宛先 bbbb は表に無いので、', '受けたポート以外の全部へコピー', '（フラッディング）。C にも届く。'], ['送信元 bbbb を Gi0/2 で覚える。', '宛先 aaaa は表にあるので Gi0/1 だけへ。', '以後 A⇔B は C に届かない。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i], S = x + 200, X = [x + 70, S, x + 330], Y = y + 190, top = y + 102, bot = Y - 28;
      s += dev(S, y + 60, 'switch', 'SW1');
      ['A', 'B', 'C'].forEach((n, k) => { s += dev(X[k], Y, 'pc', 'PC-' + n, { sub: n.toLowerCase().repeat(4) + ' / Gi0/' + (k + 1) }); });
      const p = k => [S + (X[k] - S) * 0.16, top, X[k], bot];
      [0, 1, 2].forEach(k => { const [a, b, c, d] = p(k); s += wire(a, b, c, d); });
      // 通信の向きは線と平行な矢印で示す。矢印は三角形の外側（C 側は右）に置き、他の線と交わらないようにする
      const go = (k, up, c, dash) => { const [a, b, cc, d] = p(k), off = k === 0 ? 14 : -14; return up ? side(cc, d, a, b, { c, w: 3, dash, off: -off, trim: [6, 8] }) : side(a, b, cc, d, { c, w: 3, dash, off, trim: [8, 6] }); };
      if (i === 0) s += go(0, true, 'b');
      if (i === 1) s += go(1, false, 'a', true) + go(2, false, 'a', true);
      if (i === 2) s += go(1, true, 'g') + go(0, false, 'g');
      s += note(x + 410, y + 40, 258, msg[i]);
      const rows = [['MAC', 'ポート'], ['aaaa', 'Gi0/1']];
      if (i === 2) rows.push(['bbbb', 'Gi0/2']);
      s += t(x + 410, y + 142, 'MAC アドレステーブル', { size: 12, bold: true, fill: C.sub });
      s += table(x + 410, y + 150, [100, 158], rows, { rh: 24, size: 12, hl: (r) => (i === 0 && r === 1) || (i === 2 && r === 2) ? 'b' : null });
    });
    return svg(720, 3 * 256 + 2 * 24 + 8, s, 'MAC アドレステーブル（送信元 MAC を学習し、宛先 MAC で転送先を決める）');
  })();

  const arp = svg(720, 290, `
    ${seq([['PC-A 10.1.1.10', 120, 'b'], ['スイッチ', 360, 'g'], ['GW 10.1.1.1', 600, 'a']], [
      ['PC-A 10.1.1.10', 'GW 10.1.1.1', '① ARP 要求（ブロードキャスト）: 10.1.1.1 の MAC は？', 'r'],
      ['GW 10.1.1.1', 'PC-A 10.1.1.10', '② ARP 応答（ユニキャスト）: 10.1.1.1 の MAC は gggg', 'g'],
      ['PC-A 10.1.1.10', 'PC-A 10.1.1.10', '③ ARP テーブルに「10.1.1.1 = gggg」を記録（数分〜4 時間保持）', 'k'],
      ['PC-A 10.1.1.10', 'GW 10.1.1.1', '④ 宛先 MAC gggg でデータを送る', 'b'],
    ], { y: 6, gap: 44 })}
    ${note(20, 222, 680, ['ARP は「IP アドレスから MAC アドレスを調べる」仕組みです。', '応答が来ないと、PC は相手に送れません（ping は「要求がタイムアウト」になります）。'])}`, 'ARP（IP アドレスから MAC アドレスを調べる）');

  const gwdec = svg(720, 300, `
    ${box(240, 6, 240, 40, '宛先 IP は自分と同じネットワーク？', { c: 'k', bold: true })}
    ${arrow(300, 46, 160, 96, { c: 'g', label: 'はい', lx: -20 })}${arrow(420, 46, 560, 96, { c: 'r', label: 'いいえ', lx: 20 })}
    ${box(40, 96, 260, 56, ['宛先の IP を ARP で調べ、', '相手の MAC に直接送る'], { c: 'g' })}
    ${box(420, 96, 280, 56, ['デフォルトゲートウェイの IP を', 'ARP で調べ、GW の MAC に送る'], { c: 'r' })}
    ${t(20, 186, '例: PC 10.1.1.10/24、GW 10.1.1.1', { bold: true })}
    ${table(20, 196, [200, 230, 250], [['宛先', '判断', 'ARP で調べる相手'], ['10.1.1.50', '同じ 10.1.1.0/24', '10.1.1.50'], ['10.2.2.20', '別のネットワーク', '10.1.1.1（GW）']], { rh: 28 })}`, 'PC はどの MAC 宛てに送るか');

  const trace = svg(720, 290, `
    ${dev(80, 50, 'l3', 'CORE', { sub: 'ARP: 10.1.1.55 = 5555' })}
    ${dev(330, 50, 'switch', 'DIST1')}${dev(580, 50, 'switch', 'ACC3')}${dev(580, 180, 'pc', '探している PC')}
    ${wire(112, 50, 296, 50)}${wire(366, 50, 546, 50)}${wire(580, 90, 580, 158)}
    ${t(204, 40, 'Gi1/0/2', { size: 11, anchor: 'middle', fill: C.sub })}${t(456, 40, 'Gi0/24', { size: 11, anchor: 'middle', fill: C.sub })}${t(596, 120, 'Gi0/7', { size: 11, fill: C.sub })}
    ${steps([[1, 'CORE: show ip arp 10.1.1.55', 'MAC 5555 が分かる'], [2, 'CORE: show mac address-table address 5555', 'Gi1/0/2 → 隣は DIST1（CDP で確認）'], [3, 'DIST1 → ACC3 と同じ手順で辿る', 'アクセスポート（Gi0/7）に着いたら終わり']], { y: 110, w: 520, gap: 56 })}`, 'MAC アドレスから接続ポートを探す');

  // ---------------------------------------------------------------- STP
  const loop = svg(720, 284, `
    ${dev(360, 40, 'switch', 'SW1')}${dev(200, 190, 'switch', 'SW2')}${dev(520, 190, 'switch', 'SW3')}
    ${wire(340, 56, 220, 174, { w: 2 })}${wire(380, 56, 500, 174, { w: 2 })}${wire(236, 190, 484, 190, { w: 2 })}
    ${side(340, 56, 220, 174, { c: 'r', w: 2.5, off: -14, trim: [18, 18] })}${side(236, 190, 484, 190, { c: 'r', w: 2.5, off: -14, trim: [18, 18] })}${side(500, 174, 380, 56, { c: 'r', w: 2.5, off: -14, trim: [18, 18] })}
    ${t(360, 130, ['ブロードキャストが', '回り続け、増え続ける'], { anchor: 'middle', bold: true, fill: C.red })}
    ${note(20, 238, 680, ['冗長のために輪（ループ）を作ると、ブロードキャストが永遠に回ります（ブロードキャストストーム）。'], 'r')}`, 'STP がないとどうなるか');

  const roles = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 250, heads: ['① 平常', '② SW1–SW3 間のリンクが切れた後'], tones: ['k', 'r'] });
    const tag = (x, y, l, c) => box(x - 14, y - 10, 28, 20, l, { c, size: 11, bold: true });
    const msg = [['SW1 がルートブリッジ。', 'SW2・SW3 はルート向きのポートが R。', 'SW2–SW3 のリンクは、SW3 側の', 'ポートを A（代替）にしてブロックし、', 'ループを切る。'],
      ['SW3 の R（SW1 向き）が切れたので、', '予備だった A が R になり転送を始める。', 'RSTP なら 1 秒未満〜数秒で切り替わる。', 'SW3 は SW2 経由で SW1 に届く。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i], T = [x + 210, y + 68], L = [x + 80, y + 196], R = [x + 340, y + 196];
      s += dev(T[0], T[1], 'switch', 'SW1', { sub: 'ルートブリッジ' }) + dev(L[0], L[1], 'switch', 'SW2', { sub: 'priority 32768' }) + dev(R[0], R[1], 'switch', 'SW3', { sub: 'priority 32768' });
      // 線は機器の枠から始め、ポートの役割（R/D/A）は線の外側、ポート寄りに置く
      const e1 = [T[0] - 32, T[1] + 8, L[0] + 16, L[1] - 14], e2 = [T[0] + 32, T[1] + 8, R[0] - 16, R[1] - 14], e3 = [L[0] + 32, L[1], R[0] - 32, R[1]];
      const at = (e, f, off) => { const [x1, y1, x2, y2] = e, l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l; return [x1 + (x2 - x1) * f - uy * off, y1 + (y2 - y1) * f + ux * off]; };
      const tagAt = (e, f, off, l, c) => { const [px, py] = at(e, f, off); return tag(px, py, l, c); };
      s += wire(...e1, { w: 2.5, c: 'g' });
      s += i === 0 ? wire(...e2, { w: 2.5, c: 'g' }) : wire(...e2, { w: 2, c: 'r', dash: true }) + ng(...at(e2, 0.5, 0).map((v, k) => v + (k ? 6 : 0)));
      s += wire(...e3, i === 0 ? { w: 2.5, c: 'k', dash: true } : { w: 2.5, c: 'g' });
      s += tagAt(e1, 0.16, 20, 'D', 'g') + tagAt(e1, 0.84, 20, 'R', 'b') + tagAt(e3, 0.1, -18, 'D', 'g');
      if (i === 0) s += tagAt(e2, 0.16, -20, 'D', 'g') + tagAt(e2, 0.84, -20, 'R', 'b') + tagAt(e3, 0.9, -18, 'A', 'r') + t(x + 210, L[1] + 22, 'ブロック', { size: 12, anchor: 'middle', fill: C.red, bold: true });
      else s += tagAt(e3, 0.9, -18, 'R', 'b') + t(x + 210, L[1] + 22, '転送を始める', { size: 12, anchor: 'middle', fill: C.green, bold: true });
      s += note(x + 420, y + 50, 250, msg[i]);
    });
    const H = 2 * 250 + 24 + 4;
    return svg(720, H + 84, s + note(20, H + 12, 680, ['R = ルートポート（ルートへの一番近い出口）　D = 指定ポート（そのリンクで転送を受け持つ側）', 'A = 代替ポート（ブロック。予備として待機し、障害時に転送へ切り替わる）', 'ルートブリッジは priority（同じなら MAC アドレス）が一番小さいスイッチが選ばれます。']), 'ルートブリッジとポートの役割');
  })();

  const rootdesign = svg(720, 300, `
    ${t(180, 14, '✕ priority を設定しない場合', { bold: true, fill: C.red, anchor: 'middle' })}${t(540, 14, '✓ コアをルートに固定', { bold: true, fill: C.green, anchor: 'middle' })}
    ${dev(100, 60, 'l3', 'CORE1')}${dev(260, 60, 'l3', 'CORE2')}${dev(180, 200, 'switch', 'ACC（古い機器）', { sub: 'MAC が一番小さい → ルート' })}
    ${wire(130, 66, 230, 66)}${wire(118, 100, 168, 186, { c: 'k' })}${wire(242, 100, 192, 186, { c: 'k' })}
    ${t(180, 52, 'コア間がブロック', { anchor: 'middle', size: 11, fill: C.red, bold: true })}${ng(180, 76)}
    ${t(180, 270, 'コア同士の通信がアクセス SW を経由する', { anchor: 'middle', size: 12, fill: C.red })}
    <line x1="360" y1="20" x2="360" y2="280" stroke="${C.line}"/>
    ${dev(460, 60, 'l3', 'CORE1', { sub: 'priority 4096（プライマリ）' })}${dev(620, 60, 'l3', 'CORE2', { sub: 'priority 8192（セカンダリ）' })}${dev(540, 200, 'switch', 'ACC')}
    ${wire(490, 60, 590, 60, { c: 'g', w: 2.5 })}${wire(484, 114, 528, 186, { c: 'g', w: 2 })}${wire(596, 114, 552, 186, { c: 'k', dash: true })}
    ${t(540, 270, 'ブロックはアクセス SW の片方のアップリンクになる', { anchor: 'middle', size: 12, fill: C.green })}`, 'ルートブリッジは設計して決める');

  const guards = svg(720, 290, `
    ${dev(360, 36, 'l3', 'CORE（ルート）')}${dev(200, 140, 'switch', 'ACC1')}${dev(520, 140, 'switch', 'ACC2')}
    ${wire(328, 44, 220, 124)}${wire(392, 44, 500, 124)}
    ${dev(120, 240, 'pc', 'PC')}${dev(280, 240, 'switch', '持ち込み SW')}${dev(520, 240, 'server', 'サーバ')}
    ${wire(170, 150, 130, 220)}${wire(230, 150, 270, 224)}${wire(520, 180, 520, 214)}
    ${[[162, 164], [238, 165], [296, 68], [424, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${C.blue}"/>`).join('')}
    <line x1="164" y1="168" x2="172" y2="186" stroke="${C.blue}" stroke-width="1.2"/><line x1="236" y1="169" x2="228" y2="186" stroke="${C.blue}" stroke-width="1.2"/>
    ${box(162, 186, 76, 30, ['PortFast +', 'BPDU Guard'], { c: 'b', size: 10 })}
    ${ng(258, 208)}${box(282, 196, 112, 24, 'BPDU 受信 → 遮断', { c: 'r', size: 10, bold: true })}
    ${box(196, 50, 90, 22, 'Root Guard', { c: 'b', size: 10 })}${box(434, 50, 90, 22, 'Root Guard', { c: 'b', size: 10 })}`, '端末側のポートの保護');

  // ---------------------------------------------------------------- LAG
  const lag = svg(720, 270, `
    ${dev(110, 80, 'switch', 'SW1')}${dev(610, 80, 'switch', 'SW2')}
    ${wire(146, 68, 574, 68, { w: 2.5 })}${wire(146, 92, 574, 92, { w: 2.5 })}
    <ellipse cx="200" cy="80" rx="14" ry="26" fill="none" stroke="${C.purple}" stroke-width="2"/><ellipse cx="520" cy="80" rx="14" ry="26" fill="none" stroke="${C.purple}" stroke-width="2"/>
    ${t(200, 126, 'Po1', { anchor: 'middle', bold: true, fill: C.purple })}${t(520, 126, 'Po1', { anchor: 'middle', bold: true, fill: C.purple })}
    ${t(360, 60, 'Gi0/1 ── 1G', { anchor: 'middle', size: 11, fill: C.sub })}${t(360, 110, 'Gi0/2 ── 1G', { anchor: 'middle', size: 11, fill: C.sub })}
    ${note(20, 150, 680, ['複数の物理ポートを 1 本の論理ポート（Port-channel、Po）として束ねます。', '・帯域: 合計 2G 分を複数の通信で分け合える', '・冗長: 1 本切れても残りで通信が続く', '・STP からは 1 本に見えるので、どちらもブロックされない'])}`, 'リンクアグリゲーション（複数の物理リンクを 1 本の論理リンクとして使う）');

  const lacp = svg(720, 260, `
    ${table(20, 10, [150, 150, 380], [
      ['SW1 の mode', 'SW2 の mode', '結果'],
      ['active', 'active', '✓ 束ねられる（LACP をお互いに送る）'],
      ['active', 'passive', '✓ 束ねられる（片方が送れば良い）'],
      ['passive', 'passive', '✕ どちらも待つだけで束ねられない'],
      ['on（LACP なし）', 'active', '✕ 片側だけ LACP。束ならない・ループの危険'],
    ], { rh: 32, hl: i => i === 1 || i === 2 ? 'g' : i ? 'r' : null })}
    ${note(20, 180, 680, ['LACP は束ねる相手と条件を確認し合うプロトコルです。両側 active なら、両側から LACP を送ります。', 'メンバの速度・デュプレックス・VLAN 設定が他と違うと、そのポートだけ suspended（s）で外されます。'])}`, 'LACP のモードの組み合わせ');

  const hash = svg(720, 290, `
    ${dev(80, 110, 'switch', 'SW1')}${dev(640, 110, 'switch', 'SW2')}
    ${wire(116, 90, 604, 90, { w: 3, c: 'k' })}${wire(116, 130, 604, 130, { w: 3, c: 'k' })}
    ${t(360, 76, 'メンバ 1（1G）', { anchor: 'middle', size: 11, fill: C.sub })}${t(360, 152, 'メンバ 2（1G）', { anchor: 'middle', size: 11, fill: C.sub })}
    ${arrow(140, 84, 580, 84, { c: 'b', w: 2.5 })}${arrow(140, 96, 580, 96, { c: 'g', w: 2.5 })}${arrow(140, 124, 580, 124, { c: 'a', w: 2.5 })}
    ${t(150, 30, ['通信 A（青）・B（緑）→ メンバ 1', '通信 C（黄）→ メンバ 2'], { size: 12 })}
    ${note(20, 176, 680, ['どのメンバを使うかは、送信元・宛先の MAC や IP からの計算（ハッシュ）で決まります。', '!1 つの通信（同じ送信元と宛先）は必ず 1 本のメンバしか使いません。', '1G × 2 本の LAG でも、1 本の iperf の結果は 1G が上限です。複数の通信で合計が 2G になります。', '偏りが大きいときは、ハッシュの計算に使う項目（port-channel load-balance）を見直します。'])}`, '振り分け（ハッシュ）: 1 つの通信は 1 本のメンバに固定される');

  // 引き出し線は語の下から真下に出し、名前は枠の下に置く（右へ斜めに引くと、同じ行の他の語の上を通ってどれを指すか分からない）
  const ecA = termAt(20, 0, 11), ecW = (n, len) => ecA.col(n) + len * 0.3 * 11, ecY = ecA.row(7) + 8;
  const ecsum = svg(720, 300, `
    ${term(20, 0, 440, ['#SW1# show etherchannel summary', 'Flags:  D - down  P - bundled in port-channel', '        s - suspended  I - stand-alone', '        S - Layer2  U - in use', '', 'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+---------------', '!1      Po1(SU)         LACP      Gi0/1(P) Gi0/2(s)'], { size: 11 })}
    ${callout(ecW(7, 7), ecY, ecW(7, 7), 164, 'Po1(SU): L2 で使用中', { size: 11, dx: ecA.col(7) - ecW(7, 7), dy: 12 })}
    ${callout(ecW(33, 8), ecY, ecW(33, 8), 186, 'Gi0/1(P): 束に入っている', { size: 11, fill: C.green, bold: true, dx: ecA.col(33) - ecW(33, 8), dy: 12 })}
    ${callout(ecW(42, 8), ecY, ecW(42, 8), 164, 'Gi0/2(s): 外されている', { size: 11, fill: C.red, bold: true, dx: ecA.col(42) - ecW(42, 8), dy: 12 })}
    ${note(20, 212, 680, ['(s) や (I) のメンバがあると、帯域と冗長が足りない状態です。リンクは up なので気付きにくく、', '監視で「メンバ数」を見ておきます。外れた原因は、速度・VLAN・mode の違いを両端で比べます。'])}`, 'show etherchannel summary の見方');

  // ---------------------------------------------------------------- L2 セキュリティ
  const portsec = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 312, heads: ['① 登録済みの PC だけがつながっている', '② ハブをつないで PC を持ち込んだ'], tones: ['g', 'r'] });
    const msg = [['Gi0/5 は最大 1 台。最初の PC の MAC を', '覚えて、通常どおり転送する。'], ['!2 台目の MAC が来た時点でポートごと', '!止まる（err-disabled）。登録済みの', '!PC も通信できなくなる。', '戻すには原因を外してから', 'shutdown → no shutdown。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i], C0 = x + 200;
      s += dev(C0, y + 62, 'switch', 'ACC1', { sub: 'Gi0/5（最大 1 台）' });
      if (i === 0) {
        s += dev(C0, y + 222, 'pc', 'PC（登録済み）') + wire(C0, y + 108, C0, y + 198, { c: 'g', w: 3 });
        s += box(C0 + 20, y + 138, 100, 24, 'Gi0/5 up', { c: 'g', size: 12, bold: true });
      } else {
        const H = y + 190, Py = y + 262, Lx = x + 70, Rx = x + 330;
        s += dev(C0, H, 'switch', '小型ハブ') + dev(Lx, Py, 'pc', 'PC（登録済み）') + dev(Rx, Py, 'pc', '持ち込み PC');
        s += wire(C0, y + 108, C0, H - 14, { c: 'r', dash: true }) + ng(C0, y + 154);
        s += wire(C0 - 32, H + 8, Lx + 24, Py - 16) + wire(C0 + 32, H + 8, Rx - 24, Py - 16);
        // 持ち込み PC の MAC がハブを通って ACC1 に届き、ポートが止まる
        s += side(Rx - 24, Py - 16, C0 + 32, H + 8, { c: 'r', w: 3, off: -14, trim: [8, 22] }) + side(C0, H - 14, C0, y + 108, { c: 'r', w: 3, off: 14, trim: [6, 6] });
        s += t(Rx + 34, Py - 2, '2 台目の MAC', { size: 12, fill: C.red, bold: true });
        s += box(C0 + 26, y + 120, 150, 24, 'Gi0/5 err-disabled', { c: 'r', size: 12, bold: true });
      }
      s += note(x + 420, y + 50, 250, msg[i]);
    });
    return svg(720, 2 * 312 + 24 + 8, s, 'ポートセキュリティ（決めた台数を超える MAC を拒否する）');
  })();

  const snoop = svg(720, 300, `
    ${dev(360, 40, 'switch', 'ACC1', { sub: 'DHCP Snooping 有効' })}
    ${dev(110, 170, 'server', '正規の DHCP', { sub: '（上位側）' })}${dev(610, 170, 'server', '誤って置かれた', { sub: '家庭用ルータ' })}${dev(360, 190, 'pc', 'PC')}
    ${wire(326, 54, 130, 146, { c: 'k', w: 2 })}${wire(394, 54, 590, 146, { c: 'k', w: 2 })}${wire(360, 90, 360, 168)}
    ${box(238, 40, 60, 22, 'trust', { c: 'g', size: 11, bold: true })}${box(422, 40, 70, 22, 'untrust', { c: 'r', size: 11, bold: true })}
    ${side(130, 146, 326, 54, { c: 'g', w: 2.5, off: 16, trim: [24, 44] })}${t(226, 150, 'OFFER ✓ 通す', { size: 12, fill: C.green, bold: true })}
    ${side(590, 146, 394, 54, { c: 'r', w: 2.5, off: -16, trim: [24, 80], ng: true })}${t(494, 150, 'OFFER ✕ 廃棄する', { size: 12, fill: C.red, bold: true, anchor: 'end' })}
    ${note(20, 244, 680, ['信頼するポート（上り）以外から来た DHCP の応答を廃棄します。', 'DAI や IP Source Guard の元になる表（binding）も作ります。'])}`, 'DHCP Snooping（不正な DHCP サーバの応答を廃棄する）');

  const dai = svg(720, 340, `
    ${dev(100, 50, 'pc', 'PC-A', { sub: '10.1.1.10 / aaaa' })}${dev(360, 50, 'switch', 'ACC1', { sub: 'DAI 有効' })}${dev(620, 50, 'l3', 'GW', { sub: '10.1.1.1' })}
    ${dev(360, 230, 'pc', '攻撃者', { sub: 'MAC eeee' })}
    ${wire(124, 50, 326, 50)}${wire(394, 50, 588, 50)}${wire(360, 104, 360, 208)}
    ${side(360, 208, 360, 104, { c: 'r', off: 22, trim: [4, 24], ng: true, label: '「10.1.1.1 は eeee」と偽の ARP', lx: 110, ly: 4 })}
    ${note(20, 294, 680, ['DHCP Snooping の表（どの IP にどの MAC が割り当てられたか）と合わない ARP を廃棄し、通信の横取りを防ぎます。'])}`, 'Dynamic ARP Inspection（偽の ARP を廃棄する）');

  const storm = svg(720, 260, `
    ${(() => { const X = i => 60 + i * 55, Y = v => 190 - v * 1.5; const vals = [8, 10, 9, 12, 70, 110, 115, 112, 14, 10, 9, 8];
      let s = `<line x1="50" y1="190" x2="700" y2="190" stroke="${C.sub}"/><line x1="50" y1="20" x2="50" y2="190" stroke="${C.sub}"/>`;
      s += `<line x1="50" y1="${Y(30)}" x2="700" y2="${Y(30)}" stroke="${C.red}" stroke-dasharray="6 4"/>` + t(700, Y(30) - 6, 'しきい値（例: 帯域の 1%）', { size: 11, anchor: 'end', fill: C.red, bold: true });
      s += vals.map((v, i) => `<rect x="${X(i) - 16}" y="${Y(Math.min(v, 30))}" width="32" height="${190 - Y(Math.min(v, 30))}" fill="#bfdbfe"/>` + (v > 30 ? `<rect x="${X(i) - 16}" y="${Y(v)}" width="32" height="${Y(30) - Y(v)}" fill="#fecaca"/>` : '')).join('');
      s += t(X(6), Y(115) - 8, '超えた分は廃棄する', { size: 12, anchor: 'middle', fill: C.red, bold: true });
      s += t(56, 16, 'ブロードキャストの量', { size: 11, fill: C.sub }); return s; })()}
    ${t(20, 220, ['ループや故障した NIC がブロードキャストを大量に出しても、ポートごとに上限で止め、他の通信を守ります。', '止めずに shutdown させる設定（action shutdown）にすることもあります。'], { size: 12 })}`, 'ストーム制御（ブロードキャストの量に上限を付ける）');

  // ---------------------------------------------------------------- スタック / MC-LAG
  const stack = svg(720, 270, `
    ${zone(160, 10, 400, 170, 'スタック = 論理的に 1 台', 'b')}
    ${[0, 1, 2].map(i => `<rect x="200" y="${40 + i * 44}" width="320" height="32" rx="4" fill="${C.grayL}" stroke="${C.gray}" stroke-width="1.5"/>` + t(214, 61 + i * 44, `メンバ ${i + 1}${i === 0 ? '（アクティブ: 設定と管理を担当）' : i === 1 ? '（スタンバイ）' : ''}`, { size: 12, bold: i === 0 })).join('')}
    <path d="M520,56 q30,0 30,44 q0,44 -30,44" fill="none" stroke="${C.purple}" stroke-width="3"/><path d="M200,56 q-30,0 -30,44 q0,44 30,44" fill="none" stroke="${C.purple}" stroke-width="3"/>
    ${t(580, 104, 'スタックケーブル', { size: 11, fill: C.purple, bold: true })}
    ${note(20, 196, 680, ['管理 IP も設定ファイルも 1 つ。ポート名は「メンバ番号/0/ポート」（Gi2/0/5 = メンバ 2 の 5 番）。', 'メンバ 1 台が壊れても、残りのメンバのポートは通信を続けます。'])}`, 'スタック（複数台を 1 台として扱う）');

  const mlag = svg(720, 310, `
    ${t(180, 14, 'STP の冗長', { bold: true, anchor: 'middle' })}${t(540, 14, 'MC-LAG（vPC / MLAG）', { bold: true, anchor: 'middle' })}
    ${dev(100, 60, 'l3', 'CORE1')}${dev(260, 60, 'l3', 'CORE2')}${dev(180, 200, 'switch', 'ACC')}
    ${wire(130, 60, 230, 60)}${wire(122, 100, 168, 186, { c: 'g', w: 2.5 })}${wire(238, 100, 192, 186, { c: 'r', dash: true, w: 2 })}
    ${t(250, 140, 'ブロック', { size: 11, fill: C.red, bold: true })}
    ${t(180, 260, ['上り 2 本のうち 1 本は待機', '切替は STP の収束待ち'], { anchor: 'middle', size: 12 })}
    <line x1="360" y1="20" x2="360" y2="290" stroke="${C.line}"/>
    ${dev(460, 60, 'l3', 'CORE1')}${dev(620, 60, 'l3', 'CORE2')}${dev(540, 200, 'switch', 'ACC')}
    ${wire(490, 54, 590, 54, { c: 'p', w: 3 })}${t(540, 44, 'ピアリンク', { size: 11, anchor: 'middle', fill: C.purple, bold: true })}
    ${wire(482, 100, 528, 186, { c: 'g', w: 2.5 })}${wire(598, 100, 552, 186, { c: 'g', w: 2.5 })}
    <ellipse cx="540" cy="166" rx="40" ry="12" fill="none" stroke="${C.purple}" stroke-width="2"/>${t(590, 160, 'Po1', { bold: true, fill: C.purple })}
    ${t(540, 260, ['別々の 2 台に 1 つの LAG を張る', '両方のリンクで転送、STP のブロックなし'], { anchor: 'middle', size: 12 })}`, 'MC-LAG（2 台にまたがる LAG）');

  const split = (() => {
    const P = panels(3, { dir: 'v', y: 4, h: 236, heads: ['① 平常', '② ピアリンクだけ切れた', '③ ピアリンクもキープアライブも切れた'], tones: ['k', 'a', 'r'] });
    const msg = [['ピアリンクで設定と MAC を同期し、', 'キープアライブで相手の状態を確かめる。', 'ACC からは 1 本の LAG に見え、', '両方のリンクで転送する。'],
      ['キープアライブで相手が動作していると', '分かるので、セカンダリ（CORE2）が', 'vPC のポートを止める。', 'ACC は CORE1 側のリンクだけで', '通信を続ける。'],
      ['!お互いに「相手が落ちた」と判断し、', '!両方がプライマリとして動く', '!（スプリットブレイン）。MAC の学習や', '!STP がばらばらになり不安定になる。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i], A = x + 100, B = x + 300, S = x + 200, Y = y + 92, Z = y + 196;
      s += dev(A, Y, 'l3', 'CORE1', { sub: i === 1 ? 'プライマリ' : '' }) + dev(B, Y, 'l3', 'CORE2', { sub: i === 1 ? 'セカンダリ: vPC ポート停止' : '' }) + dev(S, Z, 'switch', 'ACC');
      // キープアライブ（上を回る細い点線）とピアリンク（太い紫）
      s += wire(A, Y - 16, B, Y - 16, { c: i === 2 ? 'r' : 'k', dash: true, via: [[A, y + 50], [B, y + 50]] }) + (i === 2 ? ng(S + 110, y + 56) : '') + t(S, y + 44, 'キープアライブ', { size: 11, anchor: 'middle', fill: i === 2 ? C.red : C.sub });
      s += i === 0 ? wire(A + 36, Y, B - 36, Y, { c: 'p', w: 4 }) : wire(A + 36, Y, B - 36, Y, { c: 'r', dash: true }) + ng(S, Y + 6);
      s += t(S, Y + 18, 'ピアリンク', { size: 11, anchor: 'middle', fill: i === 0 ? C.purple : C.red, bold: true });
      s += wire(A + 10, Y + 48, S - 20, Z - 18, { c: 'g', w: 3 });
      s += i === 1 ? wire(B - 10, Y + 48, S + 20, Z - 18, { c: 'r', dash: true }) : wire(B - 10, Y + 48, S + 20, Z - 18, { c: 'g', w: 3 });
      s += `<ellipse cx="${S}" cy="${Z - 26}" rx="34" ry="9" fill="none" stroke="${C.purple}" stroke-width="2"/>`;
      s += note(x + 420, y + 48, 250, msg[i]);
    });
    const H = 3 * 236 + 2 * 24 + 4;
    return svg(720, H + 62, s + note(20, H + 12, 680, ['対策: ピアリンクは別々のラインカードの 2 本以上、キープアライブはピアリンクと別の経路（管理ポートなど）で通す。']), 'MC-LAG のピアリンクとキープアライブ');
  })();

  NW.addLearn({
    'l2-vlan': {
      lead: 'VLAN は 1 台のスイッチを論理的に分ける仕組みです。同じ VLAN のポート同士だけが L2 でつながり、VLAN をまたぐにはルーティングが必要です。',
      secs: [
        { h: 'VLAN でスイッチを分ける', fig: vlan1, body: `<p>ポートごとに「何番の VLAN に入るか」を決めます。部署や用途（PC・電話・サーバ・ゲスト）ごとに分けるのが普通です。</p><p>使っていないポートは、どこにも通じない VLAN に入れて shutdown しておきます。</p>` },
        { h: 'ブロードキャストが届く範囲', fig: bcast, body: `<p>ARP や DHCP の要求はブロードキャストで送られ、同じ VLAN の全ポートに届きます。VLAN を分けると、この範囲が小さくなります。</p><p class="pt">「DHCP でアドレスが取れない」障害では、PC のポートが正しい VLAN に入っているかをまず確認します。</p>` },
        { h: 'VLAN 同士の通信', fig: intervlan, body: `<p>VLAN ごとに別のネットワーク（サブネット）を割り当て、L3 スイッチの SVI（<code>interface Vlan10</code>）をゲートウェイにします。</p><p>別 VLAN との通信は必ず SVI を通るので、ここに ACL を置いて制限することもできます。</p>` },
      ],
      cmds: [
        ['show vlan brief', 'VLAN の一覧と、各 VLAN に入っているアクセスポート'],
        ['show interfaces Gi0/5 switchport', 'そのポートのモード（access / trunk）と VLAN 番号'],
        ['switchport mode access / switchport access vlan 10', 'ポートを VLAN 10 のアクセスポートにする'],
        ['show ip interface brief | include Vlan', 'SVI の IP と状態'],
      ],
      pitfalls: [
        'VLAN を作らずにポートに割り当てる。機種によっては VLAN が自動で作られず、ポートが通信できません（show vlan brief に出るか確認）。',
        'SVI が down のまま。その VLAN で転送しているポート（up して STP でも転送状態）が 1 つも無いと SVI も上がりません。VLAN 自体を作っていないときも同じです。',
        'ポートの VLAN を変えたのに、PC が古い IP アドレスのまま。PC 側で IP を取り直します。',
      ],
    },
    'l2-trunk': {
      lead: 'スイッチ同士は 1 本のリンク（トランク）で複数の VLAN を運びます。VLAN の区別は 802.1Q タグで行い、通してよい VLAN は両端でそろえます。',
      secs: [
        { h: 'トランクと 802.1Q タグ', fig: trunk, body: `<p>アクセスポートは 1 つの VLAN だけ、トランクは複数の VLAN を運びます。トランクを通るフレームには VLAN 番号のタグが付きます。</p><p>キャプチャで VLAN タグが見えるのはトランク上だけです。</p>` },
        { h: '許可 VLAN', fig: allowed, body: `<p>「新しい VLAN を作ったのに、隣のスイッチのポートだけ通信できない」ときは、途中のトランクの許可 VLAN に入っているかを確認します。</p><p>経路上のすべてのトランク（両端とも）で確認が必要です。</p>` },
        { h: '許可 VLAN の変え方', fig: addcmd, body: `<p>本番で一番多い事故の 1 つです。<code>add</code> を付け忘れると、他の VLAN が全部切れます。</p><p class="pt">作業手順書には、実際に入力するコマンドをそのまま書き、レビューで add / remove を確認します。</p>` },
        { h: 'ネイティブ VLAN', fig: native, body: `<p>タグなしで送る VLAN です。両端で違うと、別の VLAN の通信が混ざったり STP が止めたりします。</p><p>セキュリティの観点から、ネイティブ VLAN は使っていない番号にし、ユーザの VLAN にはしません。</p>` },
      ],
      cmds: [
        ['show interfaces trunk', 'トランクのポート、ネイティブ VLAN、許可 VLAN、実際に転送している VLAN'],
        ['switchport trunk allowed vlan add 30', '許可 VLAN に 30 を足す'],
        ['switchport trunk allowed vlan remove 30', '許可 VLAN から 30 を外す'],
        ['switchport trunk native vlan 999', 'ネイティブ VLAN を変える（両端で同じ値）'],
      ],
      pitfalls: [
        '<code>add</code> を付けずに上書きする。既存の VLAN が全部切れます。',
        '片側のスイッチだけ許可 VLAN を足す。両端・経路上の全トランクで足します。',
        'VLAN 自体を作り忘れる。許可 VLAN にあっても、VLAN が無いと「Vlans in spanning tree forwarding state」に出ません。',
      ],
    },
    'l2-arp': {
      lead: 'スイッチは MAC アドレスを覚えて振り分け、PC は ARP で相手（または GW）の MAC を調べてから送ります。どちらの表も「どこにいるか」を探す手がかりになります。',
      secs: [
        { h: 'MAC アドレステーブル', fig: mac, body: `<p>スイッチは受けたフレームの送信元 MAC とポートを覚え、宛先 MAC を見て出すポートを決めます。知らない宛先は全ポートに送ります（フラッディング）。</p><p>覚えた内容は通信が無いと 5 分（既定値）で消えます。</p>` },
        { h: 'ARP の流れ', fig: arp, body: `<p>IP で送る前に、相手の MAC を知る必要があります。ARP 要求はブロードキャスト、応答はユニキャストです。</p><p>Cisco のルータで ping の 1 発目だけ落ちる（<code>.!!!!</code>）のは、ARP の応答を待つ間、その 1 発を廃棄するためです。2 発目からは MAC が分かっているので届きます。</p>` },
        { h: 'GW の MAC に送るとき', fig: gwdec, body: `<p>宛先が別のネットワークなら、PC は GW の MAC を調べて GW に渡します。PC のサブネットマスクや GW の設定が間違っていると、ここで失敗します。</p><p class="pt">「同じフロアの PC とは通信できるのに、他とはできない」は GW 周りを疑います。</p>` },
        { h: 'MAC から接続ポートを探す', fig: trace, body: `<p>IP アドレスしか分からない機器の場所を探す、現場でよくある作業です。ARP で MAC を調べ、MAC テーブルで出口のポートを辿ります。</p><p>出口が別のスイッチにつながるポート（トランク）なら、隣のスイッチで同じことを繰り返します。</p>` },
      ],
      cmds: [
        ['show mac address-table address 0011.2233.4455', 'その MAC をどの VLAN・どのポートで覚えているか'],
        ['show mac address-table interface Gi0/5', 'そのポートの先にいる MAC'],
        ['show ip arp 10.1.1.55', 'IP に対応する MAC（ルータ・L3 スイッチで）'],
        ['show cdp neighbors Gi0/24', 'そのポートの先の機器名（辿るときの次の行き先）'],
        ['arp -a', 'PC の ARP テーブル（Windows / Mac）'],
      ],
      pitfalls: [
        'トランクポートの MAC を「その機器のポート」と思い込む。トランクの先にはたくさんの MAC が見えます。',
        'MAC テーブルに出ないから「いない」と判断する。通信が止まって 5 分で消えるので、ping を打ってから見ます。',
        'IP の重複。同じ IP に対して ARP の応答が 2 つ来ると、通信が不安定になります（キャプチャで確認）。',
      ],
    },
    'l2-stp': {
      lead: 'STP はループになっているリンクのうち 1 本をブロックして、ブロードキャストが回り続けるのを防ぎます。どのスイッチを中心（ルートブリッジ）にするかは設計で決めます。',
      secs: [
        { h: 'ループとブロードキャストストーム', fig: loop, body: `<p>L2 のフレームには「回数制限」（IP の TTL のようなもの）が無いので、ループすると止まりません。数秒で回線とスイッチの CPU が埋まり、そのネットワーク全体が止まります。</p>` },
        { h: 'ルートブリッジとポートの役割', fig: roles, body: `<p>まず全スイッチの中からルートブリッジを 1 台選び、各スイッチは「ルートへの一番近い道」以外の余分な道をブロックします。</p><p>ブロックしたポートは予備です。使っているリンクが切れると、RSTP なら 1 秒未満〜数秒、従来の STP なら 30〜50 秒で転送を始めます。</p>` },
        { h: 'ルートブリッジの設計', fig: rootdesign, body: `<p>何も設定しないと priority が全部同じなので、MAC アドレスが一番小さい（古い機器のことが多い）スイッチがルートになります。</p><p>コアスイッチの priority を下げて、ルート（とその予備）を明示的に決めます。</p><p class="pt">新しい機器を追加したらルートが移った、という障害は、priority を設定していないと起きます。</p>` },
        { h: '端末側のポートの保護', fig: guards, body: `<ul><li><b>PortFast</b>: 端末のポートを待たずにすぐ転送させる（PC の DHCP が間に合うように）。</li><li><b>BPDU Guard</b>: PortFast のポートに STP の信号（BPDU）が来たら止める。勝手なスイッチの接続とループを防ぐ。</li><li><b>Root Guard</b>: 下位側からルートを奪おうとする BPDU が来たら、そのポートを止める（root-inconsistent、来なくなれば戻る）。</li></ul>` },
      ],
      cmds: [
        ['show spanning-tree vlan 10', 'ルートブリッジの ID、自分のポートの役割（Root / Desg / Altn）と状態（FWD / BLK）'],
        ['show spanning-tree root', '全 VLAN のルートブリッジと、そこへのコスト・ポート'],
        ['spanning-tree vlan 10 priority 4096', 'このスイッチを VLAN 10 のルートにする（4096 の倍数）'],
        ['show spanning-tree detail | include ieee|from|occur', 'トポロジ変更の回数と、最後に起きた時刻・ポート'],
      ],
      pitfalls: [
        'STP を止めて（no spanning-tree）解決しようとする。ループした瞬間にネットワーク全体が止まります。',
        'トポロジ変更（TCN）が頻発しているのに気付かない。PortFast の付け忘れで、PC の電源を入れるたびにトポロジ変更になり、MAC テーブルが消されて（従来の STP は保持時間が 15 秒に縮む）フラッディングが増えます。',
        'HSRP のアクティブと STP のルートが別のスイッチになっている。通信が遠回りします（FHRP の教材を参照）。',
      ],
    },
    'l2-lag': {
      lead: '複数の物理ポートを 1 本の論理ポートとして束ね、帯域と冗長を得ます。LACP で両端の条件を確かめ合い、通信ごとに使うメンバを振り分けます。',
      secs: [
        { h: '束ねると何が良いか', fig: lag, body: `<p>STP の冗長は片方のリンクを止めて予備にしますが、LAG なら全部のメンバを同時に使えます。</p><p>設定は物理ポートに <code>channel-group 1 mode active</code> を入れ、VLAN などの設定は Port-channel 側に入れます。</p>` },
        { h: 'LACP のモード', fig: lacp, body: `<p>LACP は相手と「束ねてよいか」を確認します。<code>on</code>（LACP なし）は確認しないので、片側だけの設定ミスでループや片方向の通信になることがあります。</p>` },
        { h: '振り分け（ハッシュ）', fig: hash, body: `<p>パケットの順番が入れ替わらないように、1 つの通信は 1 本のメンバに固定されます。</p><p class="pt">「10G × 2 の LAG なのに、ファイル転送が 10G しか出ない」は正常な動作です。</p>` },
        { h: '状態の確認', fig: ecsum, body: `<p>LAG は 1 本外れても通信が続くので、障害に気付きにくいです。メンバの状態は定期的に確認し、監視でもメンバ数を見ます。</p>` },
      ],
      cmds: [
        ['show etherchannel summary', '各 Po の状態とメンバ（P = 使用中、s = 外れている、D = down）'],
        ['show lacp neighbor', 'LACP の相手の情報（相手のポート番号や機器）'],
        ['show etherchannel load-balance', '振り分けに使う項目（src-dst-ip など）'],
        ['channel-group 1 mode active', '物理ポートを Po1 のメンバにして LACP を有効にする'],
      ],
      pitfalls: [
        'メンバの物理ポートに直接 VLAN 設定を入れる。Po 側の設定と食い違ってメンバが外れます。',
        '両端でメンバの組み合わせが違う（片側は Gi0/1-2、反対側は Gi0/1 と Gi0/3）。',
        'LAG の帯域を合計で考えて、1 本の大きな通信が速くなると期待する。',
      ],
    },
    'l2-sec': {
      lead: 'アクセスポートには、つないでよい機器・正規の DHCP サーバの応答・正しい ARP だけを通す設定を入れます。L2 の中の不正やミスは、L3 の ACL では止められないためです。',
      secs: [
        { h: 'ポートセキュリティ', fig: portsec, body: `<p>1 ポートにつなげる MAC の数（や MAC そのもの）を決め、違反したらポートを止めます（err-disabled）。</p><p>違反時の動作は shutdown（止める）、restrict（違反した通信だけ廃棄して記録）、protect（廃棄するだけ）から選びます。</p>` },
        { h: 'DHCP Snooping', fig: snoop, body: `<p>誤って持ち込まれた家庭用ルータが DHCP サーバになり、PC に間違った GW を配る事故を防ぎます。</p><p>上位スイッチや DHCP サーバにつながるポートだけを trust にします。</p>` },
        { h: 'Dynamic ARP Inspection', fig: dai, body: `<p>GW になりすます偽の ARP（ARP スプーフィング）を止めます。DHCP Snooping の表を使うので、固定 IP の機器には別途許可の登録が必要です。</p>` },
        { h: 'ストーム制御', fig: storm, body: `<p>ポートごとにブロードキャストやマルチキャストの量に上限を付けます。ループが起きたときに、影響をそのポートの範囲に抑えられます。</p>` },
      ],
      cmds: [
        ['show port-security interface Gi0/5', 'ポートセキュリティの設定、学習した MAC、違反回数'],
        ['show interfaces status err-disabled', 'err-disabled になっているポートと理由'],
        ['show ip dhcp snooping binding', 'DHCP で配られた IP・MAC・ポートの表'],
        ['show storm-control', 'ストーム制御のしきい値と今の量'],
      ],
      pitfalls: [
        'err-disabled のポートを、原因を取り除かずに戻す。すぐ同じ理由で止まります。',
        'DHCP Snooping で上り側を trust にし忘れ、全員が IP を取れなくなる。',
        'IP 電話と PC を 1 ポートにつないでいるのに、最大 MAC 数を 1 にする（電話の分も数えます）。',
      ],
    },
    'l2-stack': {
      lead: 'スタックは複数台を 1 台として扱う仕組み、MC-LAG は別々の 2 台にまたがって LAG を組む仕組みです。どちらも STP のブロックを使わずに冗長を作れます。',
      secs: [
        { h: 'スタック', fig: stack, body: `<p>設定・管理が 1 台分で済み、メンバをまたいで LAG も組めます。アクセスやディストリビューションでよく使います。</p><p>ただし OS は 1 つなので、OS の更新は全メンバ同時（全体の再起動）になるのが基本です。</p>` },
        { h: 'MC-LAG（vPC / MLAG）', fig: mlag, body: `<p>2 台のコアは別々の機器（設定も OS も別）のまま、下位からは 1 台に見せて LAG を張ります。片方ずつ OS 更新ができるのが利点です。</p><p>名前はメーカーで違います（Cisco Nexus は vPC、Arista は MLAG など）。</p>` },
        { h: 'ピアリンクとキープアライブ', fig: split, body: `<p>2 台の連携が崩れると、両方がプライマリとして動き、通信が不安定になります。ピアリンクとキープアライブは、同時に切れない作りにします。</p>` },
      ],
      cmds: [
        ['show switch', 'スタックのメンバ番号、役割（Active / Standby / Member）、状態'],
        ['show switch stack-ports', 'スタックケーブルの状態'],
        ['show vpc（Nexus）', 'ピアリンク・キープアライブ・各 vPC の状態'],
        ['show redundancy', '冗長構成の切り替わり履歴'],
      ],
      pitfalls: [
        'スタックのメンバ交換で、新しいメンバの OS バージョンが違い、スタックに入れない。',
        'MC-LAG の 2 台で設定（VLAN や LAG 番号）が揃っていない。片方の vPC が止まります。',
        'キープアライブをピアリンクと同じ経路に通し、両方同時に切れる。',
      ],
    },
  });
})();
