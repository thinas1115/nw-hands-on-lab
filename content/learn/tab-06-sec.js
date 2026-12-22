// 教材の役割タブ（仕組み・構築・設計）: セキュリティ
// 表 1 枚に説明を詰めず、構成図・処理の流れ・前後のコマ・計算の図に分けて、図ごとに説明を付ける
(function () {
  const { svg, t, box, arrow, wire, side, dev, note, noteH, term, termH, termAt, termNums, termNumBelow, panels, zone, num, ng, ok, seq, bits, pkt, C } = NW.K;

  // パケットのヘッダの札。rows = [[項目, 値, 色?], ...]。色を付けた行は書き換わった値
  const chip = (x, y, w, rows, o = {}) => {
    const h = rows.length * 17 + 10;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" stroke="${o.c ? NW.K.C[o.c] || C.line : C.line}"/>`
      + rows.map(([k, v, c], i) => t(x + 8, y + 19 + i * 17, k, { size: 11, fill: C.sub, halo: false })
        + t(x + (o.kw || 46), y + 19 + i * 17, v, { size: 11, mono: true, bold: !!c, fill: c ? { b: C.blue, r: C.red, g: C.green, a: C.amber }[c] : C.ink, halo: false })).join('');
  };
  const chipH = n => n * 17 + 10;

  // ================================================================ sec-nat
  // --- 仕組み 1: 処理の順番（向きごとに、各段階で見えるアドレス）
  const natPipe = (() => {
    // 1 コマ: PC ─ [R1: 4 段] ─ Web。dir = 1（inside→outside、左から右）/ -1（outside→inside、右から左）
    const stage = (y, labels, chips, dir) => {
      const X = [88, 230, 372, 514], W = 128;
      let s = box(78, y + 26, 574, 148, null, { c: 'w', r: 10 });
      s += t(84, y + 20, 'Gi0/1（ip nat inside）', { size: 11, fill: C.sub }) + t(646, y + 20, 'Gi0/0（ip nat outside）', { size: 11, fill: C.sub, anchor: 'end' });
      s += t(365, y + 20, 'R1', { size: 12, bold: true, anchor: 'middle' });
      s += dev(48, y + 66, 'pc', 'PC') + dev(676, y + 66, 'server', 'Web');
      s += wire(70, y + 66, 78, y + 66) + wire(652, y + 66, 658, y + 66);
      const order = dir > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
      order.forEach((xi, k) => {
        const [lab, c] = labels[k];
        s += box(X[xi], y + 42, W, 46, lab, { c, bold: true, size: 12 });
        s += chip(X[xi], y + 100, W, chips[k], { kw: 46 });
        if (k < 3) { const nx = X[order[k + 1]]; s += dir > 0 ? arrow(X[xi] + W + 2, y + 65, nx - 2, y + 65, { c: 'k' }) : arrow(X[xi] - 2, y + 65, nx + W + 2, y + 65, { c: 'k' }); }
      });
      return s;
    };
    const P = panels(2, { dir: 'v', y: 4, h: 206, heads: ['① inside → outside（PC から外へ）: ルーティングの後で NAT', '② outside → inside（外から PC への戻り）: NAT の後でルーティング'], tones: ['b', 'g'] });
    let s = P.s;
    s += stage(P.ys[0] + 20, [['受信 ACL', 'k'], ['ルーティング', 'k'], [['NAT', '送信元を変換'], 'b'], ['送信 ACL', 'k']], [
      [['送信元', '10.1.10.5'], ['宛先', '198.51.100.7']],
      [['送信元', '10.1.10.5'], ['宛先', '198.51.100.7']],
      [['送信元', '203.0.113.1', 'b'], ['宛先', '198.51.100.7']],
      [['送信元', '203.0.113.1', 'b'], ['宛先', '198.51.100.7']],
    ], 1);
    s += stage(P.ys[1] + 20, [['受信 ACL', 'k'], [['NAT', '宛先を戻す'], 'g'], ['ルーティング', 'k'], ['送信 ACL', 'k']], [
      [['送信元', '198.51.100.7'], ['宛先', '203.0.113.1']],
      [['送信元', '198.51.100.7'], ['宛先', '10.1.10.5', 'g']],
      [['送信元', '198.51.100.7'], ['宛先', '10.1.10.5', 'g']],
      [['送信元', '198.51.100.7'], ['宛先', '10.1.10.5', 'g']],
    ], -1);
    return svg(720, P.ys[1] + P.h + 8, s, 'R1 の中で ACL・ルーティング・NAT が処理される順番（IOS）');
  })();

  // --- 仕組み 1 の 2 枚目: outside の受信 ACL にどちらのアドレスを書くか
  const natAclAddr = (() => {
    const P = panels(2, { arrow: false, dir: 'v', y: 4, h: 150, heads: ['✕ 受信 ACL に内側のアドレス（10.1.30.10）を書いた', '✓ 受信 ACL に外側のアドレス（203.0.113.10）を書いた'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 28, okk = i === 1;
      s += dev(652, y + 52, 'pc', '外部の利用者', { sub: '198.51.100.20' });
      s += box(392, y + 20, 212, 64, null, { c: 'w', r: 8 }) + t(400, y + 14, 'R1 Gi0/0（outside）', { size: 11, fill: C.sub });
      s += box(402, y + 30, 192, 44, okk ? ['permit tcp any', 'host 203.0.113.10 eq 443'] : ['permit tcp any', 'host 10.1.30.10 eq 443'], { c: okk ? 'g' : 'r', size: 11 });
      s += arrow(628, y + 52, 596, y + 52, { c: 'b' });
      s += chip(444, y + 92, 150, [['宛先', '203.0.113.10']], { kw: 40 });
      if (okk) {
        s += arrow(402, y + 52, 312, y + 52, { c: 'g' }) + box(212, y + 30, 98, 44, ['NAT', '宛先を変換'], { c: 'g', bold: true, size: 12 });
        s += arrow(210, y + 52, 92, y + 52, { c: 'g' }) + dev(56, y + 52, 'server', 'Web', { sub: '10.1.30.10' });
        s += chip(212, y + 92, 150, [['宛先', '10.1.30.10', 'g']], { kw: 40 });
      } else {
        s += t(360, y + 46, 'どの行にも一致しない', { size: 12, bold: true, fill: C.red, anchor: 'end' }) + t(360, y + 64, '→ 暗黙の deny で破棄', { size: 12, fill: C.red, anchor: 'end' });
        s += ng(378, y + 58);
      }
    });
    return svg(720, P.ys[1] + P.h + 8, s, '外から来る通信を許可する ACL（Gi0/0 の in）');
  })();

  // --- 仕組み 2: PAT の変換表（2 台が同じ送信元ポートを使ったとき）
  const patTable = (() => {
    let s = '';
    s += dev(50, 60, 'pc', 'PC-A', { sub: '10.1.10.5' }) + dev(50, 190, 'pc', 'PC-B', { sub: '10.1.10.6' });
    s += dev(340, 112, 'router', 'R1（NAPT）', { sub: '外側 203.0.113.1' }) + dev(664, 112, 'server', 'Web', { sub: '198.51.100.7' });
    s += wire(72, 60, 310, 104) + wire(72, 190, 310, 120) + wire(370, 112, 646, 112);
    s += chip(110, 2, 190, [['送信元', '10.1.10.5:51000'], ['宛先', '198.51.100.7:443']], { kw: 44 });
    s += chip(110, 196, 190, [['送信元', '10.1.10.6:51000'], ['宛先', '198.51.100.7:443']], { kw: 44 });
    s += chip(420, 40, 196, [['送信元', '203.0.113.1:51000', 'b'], ['宛先', '198.51.100.7:443']], { kw: 44 });
    s += chip(420, 140, 196, [['送信元', '203.0.113.1:1024', 'a'], ['宛先', '198.51.100.7:443']], { kw: 44 });
    s += t(420, 32, 'PC-A: 元のポート 51000 が空いているのでそのまま', { size: 11, fill: C.blue });
    s += t(420, 200, 'PC-B: 51000 は使用中 → 同じ範囲の先頭から空きを探す', { size: 11, fill: C.amber });
    const y = 262;
    s += term(20, y, 680, [
      '#R1# show ip nat translations',
      'Pro Inside global       Inside local      Outside local     Outside global',
      'tcp 203.0.113.1:51000   10.1.10.5:51000   198.51.100.7:443  198.51.100.7:443',
      '!tcp 203.0.113.1:1024    10.1.10.6:51000   198.51.100.7:443  198.51.100.7:443',
    ], { size: 11.5 });
    s += t(20, y + termH(4) + 20, ['Inside local = 変換前（PC の実アドレス）、Inside global = 変換後（外から見えるアドレス）', 'Outside local / global は宛先側。送信元だけを変換する NAPT では同じ値になる'], { size: 11, fill: C.sub, lh: 17 });
    return svg(720, y + termH(4) + 46, s, '2 台が同じ送信元ポートで外へ出たときの変換表');
  })();

  // --- 仕組み 2 の 2 枚目: 戻りのパケットと、表に無い宛先
  const patReturn = (() => {
    const P = panels(2, { arrow: false, dir: 'v', y: 4, h: 150, heads: ['① Web からの戻り: 変換表に一致 → 宛先を元に戻して PC-B へ', '② 外から始まる通信・行が消えた後の戻り: 変換表に一致しない'], tones: ['g', 'r'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 28, hit = i === 0;
      s += dev(664, y + 50, 'server', hit ? 'Web' : '外部のホスト', { sub: hit ? '198.51.100.7' : '192.0.2.99' });
      s += dev(340, y + 50, 'router', 'R1', {}) + wire(370, y + 50, 646, y + 50);
      s += side(646, y + 50, 370, y + 50, { off: 12, c: hit ? 'g' : 'r' });
      s += chip(420, y + 72, 200, hit ? [['送信元', '198.51.100.7:443'], ['宛先', '203.0.113.1:1024']] : [['送信元', '192.0.2.99:40000'], ['宛先', '203.0.113.1:3389']], { kw: 44 });
      if (hit) {
        s += dev(50, y + 50, 'pc', 'PC-B', { sub: '10.1.10.6' }) + wire(72, y + 50, 310, y + 50) + side(310, y + 50, 72, y + 50, { off: 12, c: 'g' });
        s += chip(100, y + 72, 196, [['送信元', '198.51.100.7:443'], ['宛先', '10.1.10.6:51000', 'g']], { kw: 44 });
      } else {
        s += box(40, y + 22, 230, 56, ['宛先は R1 自身の IP として扱う', '（どの PC にも転送されない）'], { c: 'r', size: 12 });
        s += arrow(308, y + 50, 272, y + 50, { c: 'r' });
      }
    });
    return svg(720, P.ys[1] + P.h + 8, s, '外から来たパケットと変換表');
  })();

  // --- 仕組み 2 の 3 枚目: 行が消えるタイマ（時間軸）
  const patTimer = (() => {
    const X0 = 150, X1 = 690, x = v => X0 + (X1 - X0) * v;
    let s = '';
    const row = (y, name, sub, evs, gapFrom, gapTo, gapLab, endLab, c) => {
      s += t(20, y + 4, name, { bold: true }) + t(20, y + 20, sub, { size: 11, fill: C.sub });
      s += `<line x1="${X0}" y1="${y}" x2="${X1}" y2="${y}" stroke="${C.line}" stroke-width="2"/>`;
      evs.forEach(([v, lab]) => { s += `<line x1="${x(v)}" y1="${y - 8}" x2="${x(v)}" y2="${y + 8}" stroke="${C.blue}" stroke-width="2"/>` + t(x(v), y - 14, lab, { size: 11, anchor: 'middle', fill: C.blue }); });
      s += `<rect x="${x(gapFrom)}" y="${y - 5}" width="${x(gapTo) - x(gapFrom)}" height="10" fill="${NW.K.C[c + 'L'] || C.amberL}" stroke="${NW.K.C[c] || C.amber}"/>`;
      s += t((x(gapFrom) + x(gapTo)) / 2, y + 24, gapLab, { size: 11, anchor: 'middle', fill: NW.K.C[c] || C.amber, bold: true });
      s += t(x(gapTo), y - 14, endLab, { size: 11, anchor: 'middle', fill: C.red, bold: true }) + `<line x1="${x(gapTo)}" y1="${y - 8}" x2="${x(gapTo)}" y2="${y + 8}" stroke="${C.red}" stroke-width="2"/>`;
    };
    row(40, 'TCP', '', [[0.02, 'SYN'], [0.3, 'データ'], [0.48, 'FIN']], 0.48, 0.62, 'finrst-timeout 60 秒', '行を削除', 'amber');
    row(110, 'UDP', '', [[0.02, '送信'], [0.12, '応答']], 0.12, 0.72, 'udp-timeout 300 秒', '行を削除', 'amber');
    s += `<line x1="${x(0.86)}" y1="102" x2="${x(0.86)}" y2="118" stroke="${C.red}" stroke-width="2"/>` + t(x(0.86), 96, '次の応答', { size: 11, anchor: 'middle', fill: C.red }) + ng(x(0.86), 140);
    s += t(X0, 162, '!間隔の長いアプリ（例: 10 分ごと）の戻りは、行が消えた後に届くので破棄される', { size: 11 });
    row(214, 'DNS（UDP 53）', '', [[0.02, '問い合わせ'], [0.1, '応答']], 0.1, 0.24, 'dns-timeout 60 秒', '行を削除', 'amber');
    s += t(20, 270, 'FIN も RST も来ないまま止まった TCP は、tcp-timeout（既定 86,400 秒 = 24 時間）まで行が残り、その間ポートを使い続けます。', { size: 11, fill: C.sub });
    return svg(720, 282, s, '変換表の行が消えるまで（IOS の既定値。時間軸は目安）');
  })();

  // --- 構築 1: PAT の 4 行が何に効くか（構成図に設定を重ねる）
  const patCfgMap = (() => {
    let s = '';
    s += zone(20, 40, 270, 196, 'LAN 192.168.60.0/24', 'b');
    s += dev(70, 92, 'pc', 'PC', { sub: '192.168.60.21' }) + dev(70, 172, 'pc', 'PC', { sub: '192.168.60.22' }) + dev(220, 145, 'switch', '');
    s += wire(92, 92, 188, 140) + wire(92, 172, 188, 150) + wire(252, 145, 400, 145) + wire(460, 145, 606, 145);
    s += dev(430, 145, 'router', 'BR6-RT01') + dev(650, 145, 'isp', 'ISP');
    s += t(300, 137, 'Gi0/1', { size: 11, fill: C.sub }) + t(300, 162, '192.168.60.1', { size: 11, fill: C.sub });
    s += t(480, 137, 'Gi0/0', { size: 11, fill: C.sub }) + t(480, 162, '203.0.113.1/30', { size: 11, fill: C.sub });
    const tag = (x, y, w, l, c) => box(x, y, w, 26, l, { c, size: 11.5, bold: true });
    const dl = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C[c]}" stroke-dasharray="3 2"/>`;
    s += tag(272, 70, 120, 'ip nat inside', 'b') + dl(316, 96, 316, 124, 'blue');
    s += tag(470, 70, 130, 'ip nat outside', 'a') + dl(496, 96, 496, 124, 'amber');
    s += tag(20, 254, 290, 'ACL NAT-SRC: permit 192.168.60.0 0.0.0.255', 'b') + dl(150, 254, 150, 236, 'blue');
    s += tag(330, 254, 370, 'ip nat inside source list NAT-SRC interface Gi0/0 overload', 'a') + dl(530, 254, 530, 168, 'amber');
    return svg(720, 286, s, 'NAPT の 4 行が効く場所');
  })();

  // --- 構築 1 の 2 枚目: 誤ったときに起きること
  const patMiss = (() => {
    const P = panels(2, { dir: 'v', arrow: false, y: 4, h: 200, heads: ['✕ inside と outside を逆に設定した', '✕ overload を付けなかった'], tones: ['r', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 30;
    s += dev(60, y + 40, 'pc', 'PC', { sub: '192.168.60.21' }) + dev(330, y + 40, 'router', 'BR6-RT01') + dev(640, y + 40, 'isp', 'ISP');
    s += wire(82, y + 40, 300, y + 40) + wire(360, y + 40, 596, y + 40);
    s += t(280, y + 30, 'outside', { size: 11, fill: C.red, bold: true, anchor: 'end' }) + t(380, y + 30, 'inside', { size: 11, fill: C.red, bold: true });
    s += side(360, y + 40, 596, y + 40, { off: 12, c: 'r', ng: true, trim: [10, 34] });
    s += chip(380, y + 62, 200, [['送信元', '192.168.60.21'], ['', '（変換されない）']], { kw: 44 });
    s += t(40, y + 140, 'inside → outside の向きにならないので変換されない。ISP はプライベートアドレスの送信元を破棄する', { size: 11, fill: C.sub });
    y = P.ys[1] + 30;
    s += dev(60, y + 18, 'pc', 'PC-1', { sub: '192.168.60.21' }) + dev(60, y + 92, 'pc', 'PC-2', { sub: '192.168.60.22' }) + dev(330, y + 62, 'router', 'BR6-RT01') + dev(640, y + 62, 'isp', 'ISP');
    s += wire(82, y + 18, 300, y + 58) + wire(82, y + 92, 300, y + 66) + wire(360, y + 62, 596, y + 62);
    s += chip(390, y + 4, 200, [['PC-1', '→ 203.0.113.1', 'g']], { kw: 44 });
    s += chip(390, y + 92, 200, [['PC-2', '割り当てるアドレスが無い', 'r']], { kw: 44 });
    s += t(40, y + 160, 'overload が無いと 1 アドレスを 1 台にしか割り当てない（ポートで多重化しない）。2 台目から外へ出られない', { size: 11, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, 'NAPT の設定を誤ったときの動き');
  })();

  // --- 構築 2: 投入後の確認（ping の送信元で結果が変わる）
  const patPing = (() => {
    const P = panels(2, { arrow: false, dir: 'v', y: 4, h: 132, heads: ['✕ ping 8.8.8.8 … 送信元は Gi0/0（203.0.113.1）。NAT を通らずに成功する', '✓ ping 8.8.8.8 source gi0/1 … 送信元は 192.168.60.1。変換されて成功する'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 30, good = i === 1;
      s += dev(200, y + 40, 'router', 'BR6-RT01') + dev(620, y + 40, 'isp', 'インターネット');
      s += wire(230, y + 40, 588, y + 40) + side(230, y + 40, 588, y + 40, { off: 12, c: good ? 'g' : 'k', trim: [10, 30] });
      s += chip(250, y + 58, 260, good ? [['送信元', '192.168.60.1 → 203.0.113.1', 'g']] : [['送信元', '203.0.113.1（変換なし）']], { kw: 44 });
      s += t(30, y + 36, good ? 'LAN 側の IF を' : '外側 IF の', { size: 11, fill: C.sub }) + t(30, y + 52, good ? '送信元にする' : 'アドレスを使う', { size: 11, fill: C.sub });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '変換の確認に使う ping');
  })();

  // --- 構築 2 の 2 枚目: show の読み方
  const patShow = (() => {
    let s = '';
    const ntL = [
      '#BR6-RT01# show ip nat translations',
      'Pro Inside global         Inside local         Outside local    Outside global',
      '!icmp 203.0.113.1:3      192.168.60.1:3       8.8.8.8:3        8.8.8.8:3',
      '#BR6-RT01# show ip nat statistics',
      'Total active translations: 1 (0 static, 1 dynamic; 1 extended)',
      '!Outside interfaces:',
      '!  GigabitEthernet0/0',
      '!Inside interfaces:',
      '!  GigabitEthernet0/1',
      'Hits: 5  Misses: 1',
    ];
    s += term(20, 4, 680, ntL, { size: 11.5 });
    // 読む語に下線を引き、行の高さで右の番号へ（NW.K.termNums）
    s += termNums(termAt(20, 4, 11.5), ntL, [[[[2, 5, 38]], 1], [[[5], [6], [7], [8]], 2], [[[9]], 3]], { x: 600 });
    const y = termH(10) + 18;
    s += num(32, y + 8, 1) + t(50, y + 12, 'Inside local が LAN 側のアドレス、Inside global が外側 IF のアドレスになっている', { size: 12 });
    s += num(32, y + 34, 2) + t(50, y + 38, 'Outside / Inside の IF が設計どおり（逆なら ip nat inside / outside の付け間違い）', { size: 12 });
    s += num(32, y + 60, 3) + t(50, y + 64, 'Misses は新しい行を作った回数。通信を流すたびに増え続けて Hits が増えないなら変換に失敗している', { size: 12 });
    return svg(720, y + 76, s, '投入後に見る 2 つの show');
  })();

  // --- 設計 1: ポートの見積もり（計算の流れ）
  const patCalc = (() => {
    let s = '';
    const X0 = 20, W = 680;
    s += t(X0, 20, '1 アドレスで使えるポート（TCP・UDP それぞれ）: 1024〜65535 = 64,512', { bold: true });
    s += box(X0, 30, W, 30, null, { c: 'b', r: 3 });
    for (let i = 1; i < 64; i++) s += `<line x1="${X0 + W * i / 64.5}" y1="31" x2="${X0 + W * i / 64.5}" y2="59" stroke="${C.blue}" stroke-opacity="0.35"/>`;
    s += t(X0 + W / 2, 50, '1,000 ポートずつ区切ると 64 区画', { size: 12, anchor: 'middle', bold: true, fill: C.blue, halo: false });
    s += t(X0, 88, '1 人がピーク時に同時に使うポート: 1,000（ブラウザ・アプリの同時接続を測った値）', { size: 12 });
    const st = [['64,512 ÷ 1,000', '≒ 64 人 / アドレス'], ['利用者 500 人 ÷ 64', '≒ 8 アドレス'], ['増員・ピーク超えの余裕', '16 アドレス（/28）を申請']];
    st.forEach(([a, b], i) => { const x = X0 + i * 232; s += box(x, 104, 216, 54, [a, b], { c: i === 2 ? 'g' : 'k', size: 12, bold: i === 2 }); if (i < 2) s += arrow(x + 218, 131, x + 230, 131, { c: 'k' }); });
    s += t(X0, 186, '!ポートが足りなくなると、既存の通信は続いたまま新しい接続だけが失敗する（「一部のサイトだけ開かない」）', { size: 12 });
    return svg(720, 196, s, '必要なグローバルアドレスの数');
  })();

  // --- 設計 1 の 2 枚目: ログの量（セッションごと / ポートブロックごと）
  const patLog = (() => {
    const P = panels(2, { dir: 'v', arrow: false, y: 4, h: 136, heads: ['セッションごとに記録: 1 人 1 日 2,000 行 × 500 人 = 1,000,000 行 / 日', 'ポートブロックごとに記録（512 ポート単位）: 1 人 1 日 数行 × 500 人 ≒ 2,000 行 / 日'], tones: ['a', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 40;
    s += term(34, y, 652, ['10:00:01 NAT 10.1.10.5:51000 -> 203.0.113.1:1024  198.51.100.7:443', '10:00:01 NAT 10.1.10.5:51002 -> 203.0.113.1:1025  198.51.100.8:443', '10:00:02 NAT 10.1.10.6:49152 -> 203.0.113.1:1026  192.0.2.10:443', '…（接続のたびに 1 行）'], { size: 11 });
    y = P.ys[1] + 40;
    s += box(34, y, 214, 24, '10.1.10.5: 1024〜1535', { c: 'g', size: 11, r: 2 }) + box(252, y, 214, 24, '10.1.10.6: 1536〜2047', { c: 'g', size: 11, r: 2 }) + box(470, y, 214, 24, '10.1.10.7: 2048〜2559', { c: 'g', size: 11, r: 2 });
    s += term(34, y + 36, 652, ['09:00:12 BLOCK 10.1.10.5 -> 203.0.113.1 ports 1024-1535 allocated', '18:30:40 BLOCK 10.1.10.5 -> 203.0.113.1 ports 1024-1535 released'], { size: 11 });
    return svg(720, P.ys[1] + P.h + 8, s, '変換ログの量');
  })();


  // ================================================================ sec-acl
  // --- 仕組み 1: ACL の 1 行がヘッダのどこを見るか
  const aclMap = (() => {
    let s = '';
    const tok = [['permit', 70, 'g'], ['tcp', 52, 'b'], ['10.1.10.0 0.0.0.255', 170, 'b'], ['host 10.1.30.10', 140, 'b'], ['eq 443', 80, 'b']];
    let x = 40; const tx = [];
    tok.forEach(([l, w, c]) => { s += box(x, 24, w, 30, l, { c, size: 12, bold: true }); tx.push(x + w / 2); x += w + 10; });
    s += t(40, 16, 'ACL の 1 行', { size: 11, fill: C.sub });
    const F = [['Protocol', '6（TCP）', 92], ['送信元 IP', '10.1.10.37', 120], ['宛先 IP', '10.1.30.10', 120], ['送信元ポート', '51000', 104], ['宛先ポート', '443', 92], ['フラグ', 'SYN', 92]];
    x = 40; const fx = [];
    const y = 168;
    F.forEach(([n, v, w], i) => { const used = [0, 1, 2, 4].includes(i); s += box(x, y, w, 44, [n, v], { c: used ? 'b' : 'k', size: 11, fill: used ? undefined : '#fff' }); fx.push(x + w / 2); x += w; });
    s += `<path d="M40,${y + 50} v6 h332 v-6 M376,${y + 50} v6 h284 v-6" fill="none" stroke="${C.mute}"/>` + t(206, y + 72, 'IP ヘッダ', { size: 11, bold: true, fill: C.sub, anchor: 'middle' }) + t(518, y + 72, 'TCP ヘッダ', { size: 11, bold: true, fill: C.sub, anchor: 'middle' });
    [[1, 0], [2, 1], [3, 2], [4, 4]].forEach(([a, b]) => { s += `<line x1="${tx[a]}" y1="56" x2="${fx[b]}" y2="${y - 2}" stroke="${C.blue}" stroke-dasharray="4 3" stroke-width="1.4"/>`; });
    s += t(fx[3], y - 8, 'この行では見ない', { size: 11, anchor: 'middle', fill: C.sub }) + t(fx[5], y - 8, 'この行では見ない', { size: 11, anchor: 'middle', fill: C.sub });
    s += t(tx[0], 74, '全部一致したら', { size: 11, anchor: 'middle', fill: C.green }) + t(tx[0], 90, 'この行で決まる', { size: 11, anchor: 'middle', fill: C.green });
    return svg(720, y + 82, s, 'ACL の 1 行と、照合するヘッダの値');
  })();

  // --- 仕組み 1 の 2 枚目: ワイルドカードで比べるオクテット
  const aclWild = (() => {
    let s = '';
    const X = [150, 290, 430, 570], W = 120;
    const row = (y, label, vals, opt = {}) => { s += t(20, y + 21, label, { size: 12, bold: true }); vals.forEach((v, i) => { s += box(X[i], y, W, 32, v, { c: opt.c ? opt.c[i] : 'k', size: 13, bold: true, fill: opt.fill }); }); };
    row(10, 'ACL のアドレス', ['10', '1', '10', '0'], { c: ['b', 'b', 'b', 'k'] });
    row(50, 'ワイルドカード', ['0', '0', '0', '255'], { c: ['b', 'b', 'b', 'k'] });
    s += X.map((x, i) => t(x + W / 2, 100, i < 3 ? '0 → 比べる' : '255 → 見ない', { size: 11, anchor: 'middle', fill: i < 3 ? C.blue : C.sub })).join('');
    row(116, '10.1.10.37', ['10', '1', '10', '37'], { c: ['g', 'g', 'g', 'k'] });
    s += ok(700, 138);
    row(160, '10.1.11.5', ['10', '1', '11', '5'], { c: ['g', 'g', 'r', 'k'] });
    s += ng(700, 182);
    s += t(20, 218, 'ワイルドカードはビット単位です。0 のビットだけを比べるので、0.0.0.255 は「先頭 24 ビットが一致すればよい」の意味になります。', { size: 11, fill: C.sub });
    return svg(720, 228, s, 'ワイルドカードで比べる範囲');
  })();

  // --- 仕組み 1 の 3 枚目: established は状態を見ていない
  const aclEst = (() => {
    const P = panels(2, { dir: 'v', arrow: false, y: 4, h: 168, heads: ['① サーバからの本当の戻り: ACK が立っている → 許可', '② 外から作った ACK 付きのパケット: これも ACK が立っている → 許可されてしまう'], tones: ['g', 'r'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 28;
      s += dev(60, y + 46, 'pc', 'PC', { sub: '10.1.10.5' }) + dev(640, y + 46, i ? 'pc' : 'server', i ? '外部のホスト' : 'サーバ', { sub: i ? '192.0.2.66' : '10.1.30.10' });
      s += box(250, y + 18, 210, 56, ['in: permit tcp any eq 443', '10.1.10.0 0.0.0.255 established'], { c: 'w', size: 11 });
      s += wire(82, y + 46, 250, y + 46) + wire(460, y + 46, i ? 616 : 622, y + 46);
      s += side(i ? 616 : 622, y + 46, 460, y + 46, { off: 12, c: i ? 'r' : 'g' }) + side(250, y + 46, 82, y + 46, { off: 12, c: i ? 'r' : 'g' });
      s += chip(250, y + 86, 210, [['送信元', i ? '192.0.2.66:443' : '10.1.30.10:443'], ['フラグ', 'ACK']], { kw: 44 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'established が見ているのはフラグだけ');
  })();

  // --- 仕組み 2: 断片化されたパケットの中身
  const fragShape = (() => {
    let s = '';
    s += t(20, 18, '元のパケット（3,000 バイト）を MTU 1500 の区間で送る', { size: 12, bold: true });
    s += box(20, 28, 60, 30, 'IP 20', { c: 'k', r: 0, size: 11 }) + box(80, 28, 60, 30, 'TCP 20', { c: 'b', r: 0, size: 11 }) + box(140, 28, 560, 30, 'データ 2,960', { c: 'w', r: 0, size: 11 });
    const fr = [['断片 1', 'オフセット 0・MF=1', [['TCP 20', 60, 'b'], ['データ 1,460', 220, 'w']]], ['断片 2', 'オフセット 185・MF=1', [['データ 1,480', 280, 'w']]], ['断片 3', 'オフセット 370・MF=0', [['データ 20', 70, 'w']]]];
    fr.forEach(([n, o, parts], i) => {
      const y = 90 + i * 52;
      s += t(20, y + 19, n, { size: 12, bold: true }) + box(80, y, 60, 30, 'IP 20', { c: 'k', r: 0, size: 11 });
      let x = 140; parts.forEach(([l, w, c]) => { s += box(x, y, w, 30, l, { c, r: 0, size: 11 }); x += w; });
      s += t(x + 12, y + 19, o, { size: 11, fill: C.sub });
    });
    s += t(150, 258, 'ポート番号（TCP ヘッダ）があるのは断片 1 だけ。オフセットは 8 バイト単位（1,480 ÷ 8 = 185）', { size: 11, fill: C.sub });
    return svg(720, 268, s, '断片化されたパケット');
  })();

  // --- 仕組み 2 の 2 枚目: 断片ごとに ACL を上から照合する
  const fragTrace = (() => {
    let s = '';
    const L = [['10', 'deny tcp any host 10.1.30.10 eq 23'], ['20', 'permit tcp any host 10.1.30.10 eq 443'], ['30', '（暗黙の deny ip any any）']];
    const ly = i => 50 + i * 62;
    L.forEach(([n, l], i) => { s += box(20, ly(i), 300, 40, null, { c: 'w' }) + t(32, ly(i) + 25, n, { size: 12, bold: true, fill: C.sub }) + t(62, ly(i) + 25, l, { size: 11.5, mono: true }); });
    s += t(20, 32, 'ACL（Telnet だけを止めたつもり）', { size: 12, bold: true });
    const col = (x, title, res) => {
      s += t(x + 80, 32, title, { size: 12, bold: true, anchor: 'middle' });
      res.forEach(([lab, c], i) => {
        if (!lab) return;
        s += box(x, ly(i) + 4, 160, 32, lab, { c, size: 11.5, bold: c !== 'k' });
        if (i < res.length - 1 && res[i + 1][0]) s += arrow(x + 80, ly(i) + 37, x + 80, ly(i + 1) + 3, { c: 'k' });
      });
    };
    col(360, '断片 1（ポート 23 あり）', [['一致 → deny', 'r'], [null], [null]]);
    col(540, '断片 2・3（ポートなし）', [['判断できず次の行へ', 'k'], ['L3 が一致 → permit', 'a'], [null]]);
    s += t(20, 250, '!Telnet の断片 2・3 は通り抜ける。先頭に deny ip any host 10.1.30.10 fragments を置くと、2 個目以降の断片を止められる', { size: 11.5 });
    return svg(720, 262, s, '断片ごとの照合');
  })();

  // --- 仕組み 3: TCAM は全エントリを同時に比べる
  const tcamLook = (() => {
    let s = '';
    s += chip(20, 90, 190, [['送信元', '10.1.10.37'], ['宛先', '10.1.30.10'], ['宛先ポート', '443']], { kw: 70 });
    s += t(20, 80, '照合するパケットの値', { size: 11, bold: true, fill: C.sub });
    const E = [['0', 'deny 10.1.20.0/24 → any', 0], ['1', 'permit 10.1.10.0/24 → 10.1.30.10:443', 1], ['2', 'permit 10.1.10.0/24 → 10.1.30.0/24', 1], ['3', 'deny any → 10.1.30.0/24', 1], ['4', 'permit any → any', 1]];
    E.forEach(([n, l, m], i) => {
      const y = 20 + i * 44;
      s += box(330, y, 370, 34, null, { c: i === 1 ? 'g' : m ? 'a' : 'w' }) + t(342, y + 22, n, { size: 11, bold: true, fill: C.sub }) + t(366, y + 22, l, { size: 11.5, mono: true, halo: false });
      s += `<line x1="212" y1="${118}" x2="328" y2="${y + 17}" stroke="${m ? C.amber : C.line}" stroke-width="1.3"/>`;
    });
    s += t(330, 250, '一致した 1〜4 のうち、番号の小さい 1 を採用（ACL の上の行）', { size: 11.5, fill: C.green, bold: true });
    s += t(20, 276, '全エントリを 1 回で比べるので、行が何行あっても転送の速さは変わらない。行の数で効くのは TCAM の容量', { size: 11, fill: C.sub });
    return svg(720, 286, s, 'TCAM での照合');
  })();

  // --- 仕組み 3 の 2 枚目: 書き方で増えるエントリ
  const tcamGrow = (() => {
    const P = panels(2, { dir: 'v', arrow: false, y: 4, h: 160, heads: ['object-group: 送信元 3 個 × 宛先 4 個 → 12 エントリ', 'ポートの範囲 range 1000 1999 → 値とマスクの組 7 エントリ'], tones: ['a', 'a'] });
    let s = P.s;
    let y = P.ys[0] + 40;
    ['10.1.10.0/24', '10.1.11.0/24', '10.1.12.0/24'].forEach((a, i) => { s += box(36, y + i * 40, 130, 30, a, { c: 'b', size: 11 }); });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s += box(230 + c * 118, y + r * 40, 108, 30, `.30.${10 + c} 宛て`, { c: 'a', size: 11 });
    s += t(198, y + 59, '×', { size: 18, anchor: 'middle', bold: true, fill: C.sub });
    y = P.ys[1] + 40;
    const R = [['1000〜1007', 8], ['1008〜1023', 16], ['1024〜1535', 512], ['1536〜1791', 256], ['1792〜1919', 128], ['1920〜1983', 64], ['1984〜1999', 16]];
    R.forEach(([l, n], i) => { const x = 36 + i * 94; s += box(x, y, 88, 44, [l, `${n} 個`], { c: 'a', size: 11 }); });
    s += t(36, y + 72, '範囲を 2 のべき乗の塊に分け、塊ごとに 1 エントリ。機種によっては L4 演算子（LOU）の資源を使って 1 エントリで済ませる', { size: 11, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, '書き方で増える TCAM のエントリ');
  })();

  // --- 設計 1: 通信の経路で、制御できる場所が決まる
  const aclPlace = (() => {
    let s = '';
    s += dev(650, 50, 'cloud', 'インターネット') + dev(500, 50, 'fw', 'FW') + dev(330, 120, 'l3', '') + t(316, 98, 'CORE（L3 スイッチ）', { size: 12, bold: true, anchor: 'middle' });
    s += zone(20, 220, 200, 120, 'VLAN 10 利用者', 'k') + zone(240, 220, 260, 120, '', 'b') + t(490, 238, 'VLAN 30 サーバ', { size: 12, bold: true, fill: C.blue, halo: false, anchor: 'end' }) + zone(520, 220, 180, 120, '', 'p') + t(690, 238, 'VLAN 99 管理', { size: 12, bold: true, fill: C.purple, halo: false, anchor: 'end' });
    s += dev(90, 290, 'pc', 'PC') + dev(330, 290, 'server', 'SV1') + dev(440, 290, 'server', 'SV2') + dev(610, 290, 'switch', '管理 IF');
    const L = [[606, 50, 528, 50], [472, 60, 362, 112], [330, 134, 330, 266], [298, 120, 104, 270], [362, 120, 596, 274]];
    L.forEach(a => { s += wire(...a); });
    s += side(...L[0], { off: -12, c: 'r' }) + side(...L[1], { off: -12, c: 'r' }) + side(...L[2], { off: -14, c: 'r', trim: [4, 8] });
    s += num(430, 66, 1, 'r');
    s += side(104, 270, 298, 120, { off: 12, c: 'a', trim: [16, 10] }) + side(...L[4], { off: 12, c: 'a', trim: [10, 16] });
    s += num(178, 160, 2, 'a') + num(500, 168, 2, 'a');
    s += arrow(352, 290, 420, 290, { c: 'p', start: true }) + num(386, 272, 3, 'p');
    s += t(20, 370, '① インターネット → SV1: FW を通る → FW のルールで制御できる', { size: 12, fill: C.red });
    s += t(20, 392, '② 利用者 → 管理 VLAN: CORE で折り返して FW を通らない → CORE の ACL で制御する', { size: 12, fill: C.amber });
    s += t(20, 414, '③ SV1 ↔ SV2（同じ VLAN）: ルータも FW も通らない → ホストの FW・マイクロセグメンテーション', { size: 12, fill: C.purple });
    return svg(720, 424, s, '通信の経路と、制御できる場所');
  })();

  // ================================================================ sec-fw
  // 3 台を横に並べる小さな構成（PC ─ FW ─ サーバ）
  const pfs = (y, o = {}) => dev(60, y, 'pc', 'PC', { sub: o.pc || '10.1.10.5' }) + dev(360, y, 'fw', 'FW') + dev(660, y, 'server', 'サーバ', { sub: o.sv || '198.51.100.7' })
    + wire(82, y, 332, y) + wire(388, y, 642, y);
  // --- 仕組み 1: セッションができて、使われて、消えるまで
  const fwLife = (() => {
    const P = panels(3, { dir: 'v', y: 4, h: 156, heads: ['① PC → SYN: ルールを評価して、許可ならセッションを作る', '② 以降のパケット（両方向）: セッション表と照合する。ルールは見ない', '③ FIN / RST: 終了中にして、短いタイマの後に削除する'], tones: ['b', 'g', 'k'] });
    let s = P.s;
    const row = (y, st, tm, c) => box(240, y, 240, 44, [`10.1.10.5:51000 ⇔ 198.51.100.7:443`, `状態 ${st}・タイマ ${tm}`], { c, size: 11 });
    let y = P.ys[0] + 64;
    s += pfs(y) + side(82, y, 332, y, { off: -12, c: 'b' }) + t(200, y - 20, 'SYN', { size: 11, bold: true, fill: C.blue, anchor: 'middle' });
    s += side(388, y, 642, y, { off: -12, c: 'b' }) + t(515, y - 20, 'SYN', { size: 11, bold: true, fill: C.blue, anchor: 'middle' });
    s += row(y + 38, '初期', '30 秒', 'b');
    y = P.ys[1] + 64;
    s += pfs(y) + side(642, y, 388, y, { off: 12, c: 'g' }) + t(515, y - 20, 'SYN/ACK', { size: 11, bold: true, fill: C.green, anchor: 'middle' });
    s += side(332, y, 82, y, { off: 12, c: 'g' }) + t(200, y - 20, 'SYN/ACK', { size: 11, bold: true, fill: C.green, anchor: 'middle' });
    s += row(y + 38, '確立', '1 時間（無通信）', 'g');
    y = P.ys[2] + 64;
    s += pfs(y) + side(82, y, 332, y, { off: -12, c: 'k' }) + side(388, y, 642, y, { off: -12, c: 'k' }) + t(200, y - 20, 'FIN', { size: 11, bold: true, fill: C.sub, anchor: 'middle' }) + t(515, y - 20, 'FIN', { size: 11, bold: true, fill: C.sub, anchor: 'middle' });
    s += row(y + 38, '終了中', '数十秒 → 削除', 'k');
    return svg(720, P.ys[2] + P.h + 8, s, 'TCP の通信と、FW のセッション表の 1 行');
  })();

  // --- 仕組み 1 の 2 枚目: 経路が非対称だと戻りが廃棄される
  const fwAsym = (() => {
    let s = '';
    s += dev(60, 130, 'pc', 'PC') + dev(200, 130, 'l3', 'CORE') + dev(380, 60, 'fw', 'FW-A') + dev(380, 200, 'fw', 'FW-B') + dev(560, 130, 'router', 'R1') + dev(670, 130, 'server', 'サーバ');
    s += wire(82, 130, 168, 130) + wire(232, 124, 352, 64) + wire(232, 136, 352, 196) + wire(408, 64, 532, 124) + wire(408, 196, 532, 136) + wire(590, 130, 652, 130);
    s += side(232, 124, 352, 64, { off: -12, c: 'b' }) + side(408, 64, 532, 124, { off: -12, c: 'b' });
    s += t(290, 70, 'SYN', { size: 11, bold: true, fill: C.blue, anchor: 'end' });
    s += box(320, 2, 120, 22, 'セッションあり', { c: 'b', size: 11 });
    s += side(532, 136, 408, 196, { off: -12, c: 'r', ng: true, trim: [10, 22] });
    s += t(486, 196, 'SYN/ACK', { size: 11, bold: true, fill: C.red });
    s += box(320, 238, 120, 22, 'セッションなし', { c: 'r', size: 11 });
    s += t(20, 290, '!R1 の経路で戻りが FW-B を通ると、FW-B にはセッションが無いので SYN/ACK を破棄する（TCP が確立しない）', { size: 11.5 });
    return svg(720, 300, s, '行きと戻りで別の FW を通ったとき');
  })();

  // --- 仕組み 2: show conn の 1 行
  const fwConn = (() => {
    const cnL = ['#FW# show conn address 10.1.10.5 detail', 'TCP outside: 198.51.100.7/443 inside: 10.1.10.5/51000,', '    flags UIO , idle 5s, uptime 2m10s, timeout 1h0m, bytes 48213'];
    let s = term(20, 4, 680, cnL, { size: 12 });
    // 読む語に下線。① は行の高さで右へ、同じ行の ②〜④ は真下へ番号を出す（NW.K.termNums / termNumBelow）
    const cnA = termAt(20, 4, 12), yb = 4 + termH(3) + 18;
    s += termNums(cnA, cnL, [[[[1]], 1]], { x: 600 });
    s += termNumBelow(cnA, cnL[2], 2, 4, 13, 2, yb) + termNumBelow(cnA, cnL[2], 2, 16, 23, 3, yb) + termNumBelow(cnA, cnL[2], 2, 39, 51, 3, yb) + termNumBelow(cnA, cnL[2], 2, 53, 64, 4, yb);
    const y = termH(3) + 52;
    const L = [['5 タプル', 'プロトコル・両端のアドレスとポート。戻りのパケットはこの組で照合する'], ['flags', 'U = 確立、I = 内側から受信あり、O = 外側から受信あり（ASA の表記）'], ['idle / timeout', '最後のパケットからの時間と、削除までのアイドルタイマ'], ['bytes', 'このセッションで転送した量']];
    L.forEach(([k, v], i) => { s += num(32, y + i * 28 + 4, i + 1) + t(50, y + i * 28 + 8, k, { size: 12, bold: true }) + t(160, y + i * 28 + 8, v, { size: 12 }); });
    s += t(20, y + 4 * 28 + 14, 'このほか、両方向の次に期待するシーケンス番号とウィンドウ、NAT の対応（変換前と変換後）も持っている', { size: 11, fill: C.sub });
    return svg(720, y + 4 * 28 + 24, s, 'セッション表の 1 行（ASA の例）');
  })();

  // --- 仕組み 2 の 2 枚目: シーケンス番号の範囲で偽装を見分ける
  const fwSeqWin = (() => {
    let s = '';
    const X0 = 40, X1 = 680, x = v => X0 + (X1 - X0) * v, A = 110;
    s += `<line x1="${X0}" y1="${A}" x2="${X1}" y2="${A}" stroke="${C.line}" stroke-width="2"/>` + t(X1, A + 30, 'シーケンス番号 →', { size: 11, fill: C.sub, anchor: 'end' });
    s += `<rect x="${x(0.35)}" y="${A - 10}" width="${x(0.6) - x(0.35)}" height="20" fill="${C.greenL}" stroke="${C.green}"/>`;
    s += t(x(0.35), A + 30, '次に期待する番号', { size: 11, fill: C.green, anchor: 'middle' }) + t(x(0.6), A + 30, '＋ ウィンドウ', { size: 11, fill: C.green, anchor: 'middle' });
    const pk = (v, l1, l2, c, y) => `<line x1="${x(v)}" y1="${y + 6}" x2="${x(v)}" y2="${A + 10}" stroke="${C[c]}" stroke-width="2"/>` + t(x(v), y - 12, l1, { size: 11, bold: true, fill: C[c], anchor: 'middle' }) + t(x(v), y + 2, l2, { size: 11, fill: C[c], anchor: 'middle' });
    s += pk(0.12, '古い再送', '範囲外 → 破棄', 'red', 56) + pk(0.47, 'データ', '範囲内 → 通す', 'green', 56) + pk(0.85, '偽装 RST', '範囲外 → 破棄', 'red', 56);
    s += t(20, 176, '外から RST を送って通信を切る攻撃は、正しい番号を当てないと範囲外として破棄される', { size: 11, fill: C.sub });
    return svg(720, 186, s, 'シーケンス番号の範囲の確認');
  })();

  // --- 設計 1: FW の冗長化方式
  const fwHaFig = (() => {
    const P = panels(3, { dir: 'v', arrow: false, y: 4, h: 190, heads: ['Active / Standby: 1 台が転送、もう 1 台はセッションを同期して待機', 'Active / Active: コンテキスト（仮想 FW）ごとに Active を分ける', 'クラスタ: 複数台で 1 台として動き、フローごとに担当の台を決める'], tones: ['b', 'p', 't'] });
    let s = P.s;
    const two = (y, a, b, ay = 44) => dev(300, y + 40, 'fw', a[0]) + dev(300, y + 112, 'fw', b[0]) + t(340, y + ay, a[1], { size: 11, fill: a[2] }) + t(340, y + 116, b[1], { size: 11, fill: b[2] })
      + `<line x1="300" y1="${y + 76}" x2="300" y2="${y + 92}" stroke="${C.amber}" stroke-width="2" stroke-dasharray="4 3"/>` + t(290, y + 88, '同期', { size: 11, fill: C.amber, anchor: 'end' });
    let y = P.ys[0] + 30;
    s += two(y, ['FW-1', 'Active: 全セッションを処理', C.blue], ['FW-2', 'Standby: 同期済みのセッションを持って待機', C.sub], 16);
    s += dev(80, y + 40, 'cloud', '外') + dev(620, y + 40, 'l3', '内') + wire(124, y + 40, 272, y + 40) + wire(328, y + 40, 588, y + 40) + side(124, y + 40, 272, y + 40, { off: -12, c: 'b' }) + side(328, y + 40, 588, y + 40, { off: -12, c: 'b' });
    y = P.ys[1] + 30;
    s += two(y, ['FW-1', 'ctx A: Active / ctx B: Standby', C.purple], ['FW-2', 'ctx A: Standby / ctx B: Active', C.purple]);
    s += t(40, y + 40, '1 台が止まると、', { size: 11, fill: C.red }) + t(40, y + 56, '残りの 1 台が A と B の', { size: 11, fill: C.red }) + t(40, y + 72, '両方を処理する', { size: 11, fill: C.red });
    y = P.ys[2] + 30;
    s += dev(180, y + 60, 'fw', 'FW-1') + dev(360, y + 60, 'fw', 'FW-2') + dev(540, y + 60, 'fw', 'FW-3');
    s += `<rect x="130" y="${y + 20}" width="460" height="92" rx="10" fill="none" stroke="${C.teal}" stroke-dasharray="6 4"/>` + t(140, y + 14, 'クラスタ（外からは 1 台）', { size: 11, fill: C.teal, bold: true });
    s += arrow(388, y + 54, 512, y + 54, { c: 'a' }) + t(450, y + 46, '担当の台へ転送', { size: 11, fill: C.amber, anchor: 'middle' });
    s += t(360, y + 140, 'パケットが担当でない台に来ると、クラスタ用のリンクで担当の台へ送る（そのための帯域が要る）', { size: 11, fill: C.sub, anchor: 'middle' });
    return svg(720, P.ys[2] + P.h + 8, s, 'FW の冗長化方式');
  })();

  // ================================================================ sec-vpn
  // --- 仕組み 1: IKEv2 の 4 メッセージ
  const ikeMsgs = (() => {
    const s = seq([['拠点ルータ BR1', 130], ['本社ルータ HQ', 590]], [
      ['拠点ルータ BR1', '本社ルータ HQ', '① IKE_SA_INIT 要求: 暗号方式の候補・DH の公開値・Nonce', 'b'],
      ['本社ルータ HQ', '拠点ルータ BR1', '② IKE_SA_INIT 応答: 選んだ方式・DH の公開値・Nonce', 'b'],
      ['拠点ルータ BR1', '拠点ルータ BR1', '両側が DH から同じ鍵を計算 → ここから先は暗号化', 'k'],
      ['拠点ルータ BR1', '本社ルータ HQ', '③ IKE_AUTH 要求: ID・認証データ・IPsec SA の候補・暗号化する範囲', 'g'],
      ['本社ルータ HQ', '拠点ルータ BR1', '④ IKE_AUTH 応答: ID・認証データ・選んだ IPsec SA・範囲', 'g'],
    ], { y: 4, gap: 34 });
    return svg(720, 4 + 30 + 5 * 34 + 14, s, 'IKEv2: 4 メッセージで最初の IPsec SA までできる');
  })();

  // --- 仕組み 1 の 2 枚目: できあがる SA
  const ikeSas = (() => {
    let s = '';
    s += dev(70, 110, 'router', 'BR1', { sub: '203.0.113.2' }) + dev(650, 110, 'router', 'HQ', { sub: '198.51.100.1' });
    s += box(120, 40, 480, 34, 'IKE SA（1 本・双方向）: 鍵の更新・死活確認（DPD）・SA の削除に使う', { c: 'b', size: 11.5 });
    s += arrow(120, 110, 600, 110, { c: 'g' }) + t(360, 102, 'IPsec SA（BR1 → HQ）SPI 0x1A2B3C4D', { size: 11.5, anchor: 'middle', fill: C.green, bold: true });
    s += arrow(600, 140, 120, 140, { c: 'g' }) + t(360, 160, 'IPsec SA（HQ → BR1）SPI 0x5E6F7A8B', { size: 11.5, anchor: 'middle', fill: C.green, bold: true });
    s += t(20, 196, 'IPsec SA は向きごとに 1 本ずつ。受け側は ESP ヘッダの SPI で、どの SA の鍵で復号するかを決める', { size: 11, fill: C.sub });
    return svg(720, 206, s, 'IKEv2 の後にできる SA');
  })();

  // --- 仕組み 1 の 3 枚目: 途中に NAT があるとき（NAT-T）
  const ikeNatT = (() => {
    const P = panels(2, { dir: 'v', arrow: false, y: 4, h: 140, heads: ['途中に NAT が無い: IKE は UDP 500、データは ESP（プロトコル番号 50）', '途中に NAT がある: IKE_AUTH から UDP 4500 に移り、ESP も UDP 4500 に入れて送る'], tones: ['k', 'a'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 86;
      s += dev(60, y, 'router', 'BR1') + dev(660, y, 'router', 'HQ') + wire(90, y, 630, y);
      if (i) { s += dev(250, y, 'router', 'NAT') + t(250, y - 28, 'ポートを書き換える', { size: 11, fill: C.amber, anchor: 'middle' }); }
      s += box(380, y - 40, 200, 24, i ? 'UDP 4500 ＋ ESP' : 'IP ＋ ESP（ポートなし）', { c: i ? 'a' : 'k', size: 11 });
    });
    s += t(20, P.ys[1] + P.h + 24, 'ESP にはポート番号が無いので、NAPT の装置は変換できない。UDP に入れると、ポートで変換できる', { size: 11, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 34, s, 'NAT 越えの IPsec（NAT-T）');
  })();

  // --- 運用: どこで止まったか
  const ikeStop = (() => {
    let s = '';
    const X = [90, 270, 450, 630], M = [['IKE_SA_INIT', '要求 / 応答'], ['（暗号化の開始）', ''], ['IKE_AUTH', '要求 / 応答'], ['IPsec SA', 'できる']];
    M.forEach(([a, b], i) => { s += box(X[i] - 75, 20, 150, 44, b ? [a, b] : a, { c: i === 3 ? 'g' : 'b', size: 11.5, bold: true }); if (i < 3) s += arrow(X[i] + 77, 42, X[i + 1] - 77, 42, { c: 'k' }); });
    const F = [[0, '応答が来ない', 'UDP 500 / 4500 の遮断、相手のアドレスの誤り'], [0, 'NO_PROPOSAL_CHOSEN', '暗号・完全性・DH グループが不一致'], [2, 'AUTHENTICATION_FAILED', '事前共有鍵・ID（アドレス・FQDN）が不一致'], [2, 'TS_UNACCEPTABLE', '暗号化する範囲が両端で一致しない']];
    F.forEach(([k, n, why], i) => {
      const y = 92 + i * 52, x = X[k];
      s += (F.findIndex(f => f[0] === k) === i ? `<line x1="${x}" y1="66" x2="${x}" y2="${y - 6}" stroke="${C.red}" stroke-dasharray="3 3"/>` : '') + ng(x, y + 14);
      s += t(x + 18, y + 8, n, { size: 12, bold: true, fill: C.red }) + t(x + 18, y + 26, why, { size: 11, fill: C.sub });
    });
    return svg(720, 92 + 4 * 52 + 6, s, 'どこで止まったか、何が返ってきたか');
  })();
  const ikeShow = (() => {
    let s = term(20, 4, 680, ['#BR1# show crypto ikev2 sa', 'Tunnel-id Local              Remote             fvrf/ivrf   Status', '1         203.0.113.2/500  198.51.100.1/500   none/none   IN-NEG', '#BR1# show logging | include IKEV2', '!%IKEV2-5-RECV_CONNECTION_REQUEST ... ', '!%IKEV2-3-NEG_ABORT: Negotiation aborted due to ERROR: Auth exchange failed'], { size: 11.5 });
    const y = termH(6) + 22;
    s += t(20, y, 'IN-NEG のまま進まない = ネゴシエーション中で止まっている。READY になれば IKE SA はできている', { size: 11.5 });
    s += t(20, y + 22, 'ログの Auth exchange failed → 止まったのは IKE_AUTH。鍵か ID を両端で突き合わせる', { size: 11.5 });
    return svg(720, y + 32, s, '止まった段階を show とログで見る');
  })();

  // --- 仕組み 2: ESP の形式（ビット配置）と、増えるバイト数
  const espFmt = (() => {
    let s = bits(24, [
      [['SPI（どの IPsec SA か）', 32]],
      [['シーケンス番号（再送攻撃の検出）', 32]],
      [['IV（暗号方式で長さが決まる）', 32]],
      [['元の IP パケット（暗号化）', 32, 'b']],
      [['パディング', 16, 'b'], ['Pad Length', 8, 'b'], ['Next Header', 8, 'b']],
      [['ICV（完全性チェック値）', 32]],
    ], { hl: true });
    s += t(700, 24 + 6 * 30 + 18, '青 = 暗号化される部分', { size: 11, fill: C.blue, anchor: 'end' });
    return svg(720, 24 + 6 * 30 + 28, s, 'ESP のパケット形式（トンネルモード）');
  })();
  const espSize = (() => {
    let s = '';
    const sc = 0.4, bar = (y, parts) => { let x = 20; parts.forEach(([l, n, c]) => { const w = n * sc; s += box(x, y, w, 30, w > 60 ? l : '', { c, r: 0, size: 11 }); x += w; }); return x; };
    s += t(20, 16, '元のパケット 1,500 バイト', { size: 12, bold: true });
    bar(24, [['IP 20 ＋ TCP 20 ＋ データ 1,460', 1500, 'w']]);
    s += t(20, 82, 'ESP で包むと（AES-CBC・SHA の例）', { size: 12, bold: true });
    const e = bar(90, [['新 IP 20', 20, 'k'], ['ESP 8', 8, 'b'], ['IV 16', 16, 'k'], ['元のパケット 1,500', 1500, 'g'], ['', 18, 'g'], ['ICV 12', 12, 'k']]);
    s += t(e + 8, 110, '≒ 1,574', { size: 12, bold: true, fill: C.red }) + t(20, 140, '↑ 先頭: 新 IP 20 ＋ ESP 8 ＋ IV 16', { size: 11, fill: C.sub }) + t(e, 140, '末尾: パディング・ICV 12 ↑', { size: 11, fill: C.sub, anchor: 'end' }).replace('y="140"', 'y="158"');
    s += `<line x1="${20 + 1500 * sc}" y1="66" x2="${20 + 1500 * sc}" y2="130" stroke="${C.red}" stroke-dasharray="4 3"/>` + t(20 + 1500 * sc, 146, 'MTU 1500', { size: 11, fill: C.red, anchor: 'middle' });
    s += t(20, 176, ['1,500 を超えるので断片化される（DF ビットが立っていれば破棄）。', 'トンネル IF の MTU を 1400、TCP の MSS を 1360 にして、元のパケットを最初から小さくしておく'], { size: 11, fill: C.sub, lh: 18 });
    return svg(720, 210, s, '暗号化で増えるバイト数と MTU');
  })();

  // --- 設計: 拠点間 VPN の方式
  const vpnKinds = (() => {
    const P = panels(4, { dir: 'v', arrow: false, y: 4, h: 150, heads: ['ポリシーベース: ACL に一致した通信を暗号化する', 'ルートベース（VTI）: トンネル IF を作り、ルーティングで通す通信を決める', 'DMVPN: ハブとスポーク。スポーク間は必要なときに直接トンネルを作る', 'SD-WAN: コントローラが設定と経路を配り、アプリごとに回線を選ぶ'], tones: ['k', 'b', 'p', 't'] });
    let s = P.s;
    let y = P.ys[0] + 72;
    s += dev(80, y, 'router', 'BR1') + dev(640, y, 'router', 'HQ') + wire(110, y, 610, y, { dash: true });
    s += box(210, y - 42, 300, 26, 'crypto ACL: 10.2.0.0/16 → 10.0.0.0/8', { c: 'k', size: 11 });
    s += t(360, y + 24, '範囲を変えるたびに両端の ACL を直す', { size: 11, fill: C.sub, anchor: 'middle' });
    y = P.ys[1] + 72;
    s += dev(80, y, 'router', 'BR1') + dev(640, y, 'router', 'HQ') + `<rect x="110" y="${y - 8}" width="500" height="16" rx="8" fill="${C.blueL}" stroke="${C.blue}"/>` + t(360, y + 4, 'Tunnel0（IPsec で保護）', { size: 11, anchor: 'middle', fill: C.blue, halo: false });
    s += t(360, y - 22, 'OSPF / BGP をトンネル上で流す → 通す通信は経路で決まる', { size: 11, fill: C.sub, anchor: 'middle' });
    y = P.ys[2] + 40;
    s += dev(360, y + 14, 'router', 'HUB') + dev(150, y + 78, 'router', 'SP1') + dev(570, y + 78, 'router', 'SP2');
    s += wire(332, y + 22, 178, y + 70) + wire(388, y + 22, 542, y + 70) + wire(182, y + 82, 538, y + 82, { dash: true, c: 'p' });
    s += t(360, y + 76, '必要なときだけ直接のトンネル', { size: 11, fill: C.purple, anchor: 'middle' });
    y = P.ys[3] + 30;
    s += box(310, y + 2, 100, 26, 'コントローラ', { c: 't', size: 11 }) + dev(150, y + 70, 'router', '拠点') + dev(570, y + 70, 'router', 'DC');
    s += wire(180, y + 62, 540, y + 62, { c: 'b' }) + wire(180, y + 78, 540, y + 78, { c: 'a' });
    s += t(360, y + 56, '閉域網', { size: 11, fill: C.blue, anchor: 'middle' }) + t(360, y + 94, 'インターネット', { size: 11, fill: C.amber, anchor: 'middle' });
    s += `<line x1="330" y1="${y + 28}" x2="190" y2="${y + 52}" stroke="${C.teal}" stroke-dasharray="3 2"/><line x1="390" y1="${y + 28}" x2="530" y2="${y + 52}" stroke="${C.teal}" stroke-dasharray="3 2"/>`;
    return svg(720, P.ys[3] + P.h + 8, s, '拠点間 VPN の方式');
  })();

  // ================================================================ sec-nac
  // PC ─ スイッチ ─ RADIUS
  const nacTopo = (y, o = {}) => dev(60, y, 'pc', 'PC', { sub: o.pc ?? '00:1b:21:3a:4f:10' }) + dev(330, y, 'switch', 'ACC-SW01', { sub: 'Gi1/0/5' }) + dev(640, y, 'server', 'RADIUS', { sub: '10.0.9.10' })
    + wire(82, y, 298, y) + wire(362, y, 622, y);
  // --- 仕組み 1: 2 つの区間で EAP の包み方が違う
  const eapWrap = (() => {
    let s = nacTopo(50);
    s += t(190, 30, 'EAPOL', { size: 12, bold: true, fill: C.blue, anchor: 'middle' }) + t(490, 30, 'RADIUS（UDP 1812）', { size: 12, bold: true, fill: C.purple, anchor: 'middle' });
    s += pkt(40, 120, [['宛先 01-80-C2-00-00-03', 170, 'k'], ['タイプ 0x888E', 100, 'k'], ['EAP', 60, 'b']], { size: 11 });
    s += pkt(356, 160, [['IP / UDP 1812', 110, 'k'], ['Access-Request', 110, 'p'], ['EAP-Message 属性', 120, 'b']], { size: 11 });
    s += t(40, 168, 'イーサネットのフレームに直接入れる（IP アドレスは不要）', { size: 11, fill: C.sub });
    s += t(356, 208, 'EAP の中身はそのまま属性に入れて中継する', { size: 11, fill: C.sub });
    s += `<line x1="${40 + 300}" y1="152" x2="${356 + 280}" y2="158" stroke="${C.green}" stroke-dasharray="4 3"/>`;
    return svg(720, 218, s, 'EAP を運ぶ 2 つの区間');
  })();
  // --- 仕組み 1 の 2 枚目: 認証の前後でポートが通すもの
  const nacPort = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 140, heads: ['① 認証の前: ポートは EAPOL だけを通す', '② Access-Accept（VLAN 20）を受けた後: ポートを VLAN 20 に入れて全部通す'], tones: ['r', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 74;
    s += nacTopo(y, { pc: '' }) + side(82, y, 298, y, { off: -12, c: 'b' }) + t(190, y - 20, 'EAPOL → 通す', { size: 11, fill: C.blue, anchor: 'middle' });
    s += side(82, y, 298, y, { off: 14, c: 'r', ng: true, trim: [10, 30] }) + t(150, y + 48, 'DHCP・ARP などは破棄', { size: 11, fill: C.red, anchor: 'middle' });
    y = P.ys[1] + 74;
    s += nacTopo(y, { pc: '' }) + side(82, y, 298, y, { off: -12, c: 'g' }) + t(190, y - 20, 'DHCP・業務の通信', { size: 11, fill: C.green, anchor: 'middle' });
    s += box(400, y + 14, 200, 24, 'Gi1/0/5: Authorized・VLAN 20', { c: 'g', size: 11 });
    return svg(720, P.ys[1] + P.h + 8, s, '認証の前後でポートが通すもの');
  })();
  // --- 仕組み 1 の 3 枚目: やり取り（PEAP の例）
  const eapSeq = (() => {
    const s = seq([['PC', 90], ['ACC-SW01', 330], ['RADIUS', 600]], [
      ['ACC-SW01', 'PC', 'EAP-Request / Identity（リンクアップで送る）', 'b'],
      ['PC', 'ACC-SW01', 'EAP-Response / Identity: user01', 'b'],
      ['ACC-SW01', 'RADIUS', 'Access-Request（EAP を格納）', 'p'],
      ['RADIUS', 'ACC-SW01', 'Access-Challenge（PEAP 開始）', 'p'],
      ['ACC-SW01', 'ACC-SW01', '⋮ TLS とパスワードの検証を数往復中継', 'k'],
      ['RADIUS', 'ACC-SW01', 'Access-Accept（VLAN 20 の属性）', 'g'],
      ['ACC-SW01', 'PC', 'EAP-Success', 'g'],
    ], { y: 4, gap: 32 });
    return svg(720, 4 + 30 + 7 * 32 + 14, s, '802.1X のやり取り（PEAP の例）');
  })();

  // --- 仕組み 2: Access-Request の属性はどこから来るか
  const radReq = (() => {
    let s = nacTopo(50, {});
    const A = [['User-Name（1）', 'user01', 'PC が名乗った Identity'], ['Calling-Station-Id（31）', '00-1B-21-3A-4F-10', 'PC の MAC アドレス'], ['NAS-Port-Id（87）', 'GigabitEthernet1/0/5', '認証したスイッチのポート'], ['NAS-IP-Address（4）', '10.0.1.21', 'スイッチ自身のアドレス'], ['EAP-Message（79）', '（EAP の中身）', 'PC とのやり取りをそのまま']];
    s += t(400, 122, 'Access-Request の属性', { size: 12, bold: true, fill: C.purple });
    A.forEach(([n, v, from], i) => { const y = 132 + i * 30; s += box(400, y, 300, 26, null, { c: 'p', r: 3 }) + t(408, y + 18, n, { size: 11, bold: true, halo: false }) + t(692, y + 18, v, { size: 11, mono: true, anchor: 'end', halo: false }) + t(390, y + 18, from, { size: 11, fill: C.sub, anchor: 'end' }); });
    s += t(20, 300, 'RADIUS はこれらの値でポリシー（どの VLAN に入れるか、認証方式は何か）を選ぶ', { size: 11, fill: C.sub });
    return svg(720, 310, s, 'スイッチが RADIUS に送る属性');
  })();
  // --- 仕組み 2 の 2 枚目: 動的 VLAN は 3 つの属性がそろったときだけ
  const radVlan = (() => {
    const P = panels(2, { dir: 'v', arrow: false, y: 4, h: 136, heads: ['✓ Tunnel 系の 3 属性がそろっている → VLAN 20 に入る', '✕ Tunnel-Medium-Type が欠けている → 設定どおりの VLAN（10）のまま'], tones: ['g', 'r'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 40;
      const A = [['Tunnel-Type（64）', '13（VLAN）'], ['Tunnel-Medium-Type（65）', '6（802）'], ['Tunnel-Private-Group-ID（81）', '20']];
      A.forEach(([n, v], k) => { const miss = i === 1 && k === 1; s += box(40, y + k * 30, 380, 26, null, { c: miss ? 'r' : 'g', r: 3, dash: miss }) + t(50, y + k * 30 + 18, n, { size: 11, bold: true, halo: false, fill: miss ? C.red : C.ink }) + t(410, y + k * 30 + 18, miss ? '（無い）' : v, { size: 11, mono: true, anchor: 'end', halo: false, fill: miss ? C.red : C.ink }); });
      s += arrow(430, y + 40, 500, y + 40, { c: i ? 'r' : 'g' }) + box(510, y + 22, 180, 36, i ? 'Gi1/0/5: VLAN 10' : 'Gi1/0/5: VLAN 20', { c: i ? 'r' : 'g', size: 12, bold: true });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'Access-Accept で VLAN を割り当てる');
  })();
  // --- 仕組み 2 の 3 枚目: 共有鍵の不一致
  const radKey = (() => {
    let s = nacTopo(60);
    s += side(362, 60, 622, 60, { off: -12, c: 'p' }) + t(490, 34, 'Access-Request', { size: 11, fill: C.purple, anchor: 'middle' });
    s += side(622, 60, 362, 60, { off: -14, c: 'r', ng: true, trim: [10, 40] }) + t(500, 104, 'Message-Authenticator が合わない → 破棄', { size: 11, fill: C.red, anchor: 'middle' });
    s += term(20, 140, 680, ['#ACC-SW01# show radius statistics', '            Auth.', 'Requests:     12', '!Responses:     0', '!Timeouts:     12', '%RADIUS-4-RADIUS_DEAD: RADIUS server 10.0.9.10:1812 is not responding.'], { size: 11.5 });
    s += t(20, 140 + termH(6) + 18, '!スイッチからは「応答が無い」と見える。RADIUS 側のログには鍵の不一致（Invalid Message-Authenticator）が出る', { size: 11.5 });
    return svg(720, 140 + termH(6) + 28, s, 'スイッチと RADIUS の共有鍵が違うとき');
  })();

  // --- 設計: 端末の種類ごとに方式を決める
  const nacPlan = (() => {
    let s = '';
    const L = [['pc', '社員の PC', 'EAP-TLS（証明書）', 'b', 'VLAN 20 業務'], ['phone', 'プリンタ・電話', 'MAB（MAC アドレス）', 'a', 'VLAN 30（ACL で宛先を絞る）'], ['pc', 'ゲスト', 'Web 認証', 'p', 'VLAN 90（インターネットだけ）']];
    L.forEach(([k, n, m, c, v], i) => {
      const y = 40 + i * 86;
      s += dev(60, y + 10, k, n) + arrow(110, y + 10, 200, y + 10, { c: 'k' }) + box(206, y - 10, 200, 40, m, { c, size: 12, bold: true }) + arrow(410, y + 10, 470, y + 10, { c }) + box(476, y - 10, 224, 40, v, { c, size: 11.5 });
    });
    s += box(206, 286, 494, 34, '認証できなかった端末 → 隔離 VLAN（修復用のサーバだけ通す）', { c: 'r', size: 11.5 });
    s += t(20, 342, 'MAC は偽装できるので、MAB の端末は通信できる宛先を ACL・VLAN で絞っておく', { size: 11, fill: C.sub });
    return svg(720, 352, s, '端末の種類ごとの認証方式と、入れる VLAN');
  })();
  const peapRisk = (() => {
    let s = '';
    s += dev(70, 70, 'pc', 'PC', { sub: '証明書を検証しない設定' }) + dev(340, 70, 'ap', '偽の AP', { sub: '同じ SSID' }) + dev(620, 70, 'server', '攻撃者の RADIUS');
    s += wire(92, 70, 316, 70) + wire(364, 70, 602, 70);
    s += side(92, 70, 316, 70, { off: -12, c: 'r' }) + side(364, 70, 602, 70, { off: -12, c: 'r' });
    s += t(470, 42, 'パスワードのハッシュ（MSCHAPv2）', { size: 11, fill: C.red, anchor: 'middle' });
    s += t(20, 150, '!PEAP は、端末が RADIUS のサーバ証明書を検証して初めて安全。検証しないと、偽の AP にパスワードのハッシュを渡す', { size: 11.5 });
    s += t(20, 170, 'サーバ証明書の検証と、接続してよいサーバ名を、端末の設定（グループポリシー・MDM）で配る', { size: 11, fill: C.sub });
    return svg(720, 180, s, 'PEAP で証明書を検証しない端末');
  })();

  // ================================================================ sec-harden
  // --- 仕組み 1: SSH の接続手順（段階でまとめる）
  const sshFlow = (() => {
    const s = seq([['クライアント', 130], ['R1', 590]], [
      ['クライアント', 'R1', '① TCP 22 で接続、バージョン文字列 SSH-2.0-…', 'k'],
      ['クライアント', 'R1', '② KEXINIT: 使える鍵交換・ホスト鍵・暗号・MAC の一覧（R1 も送る）', 'b'],
      ['クライアント', 'R1', '③ 鍵交換の公開値', 'b'],
      ['R1', 'クライアント', '③ ホスト鍵・公開値・署名', 'b'],
      ['クライアント', 'クライアント', '→ ホスト鍵を known_hosts と照合し、署名を検証', 'a'],
      ['クライアント', 'R1', '④ ここから暗号化。USERAUTH（パスワード / 公開鍵）', 'g'],
      ['R1', 'クライアント', '④ USERAUTH_SUCCESS → シェルを開く', 'g'],
    ], { y: 4, gap: 32 });
    return svg(720, 4 + 30 + 7 * 32 + 14, s, 'SSH の接続手順');
  })();
  const sshHost = (() => {
    const P = panels(2, { dir: 'v', arrow: false, y: 4, h: 134, heads: ['✓ R1 のホスト鍵が known_hosts と一致 → そのまま接続', '✕ 間に別の機器が入った（または R1 を交換した）→ ホスト鍵が違うと警告'], tones: ['g', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 68;
    s += dev(70, y, 'pc', 'クライアント') + dev(640, y, 'router', 'R1') + wire(92, y, 610, y) + box(250, y - 34, 220, 26, 'SHA256:Qm4x…（記録と一致）', { c: 'g', size: 11 });
    y = P.ys[1] + 68;
    s += dev(70, y, 'pc', 'クライアント') + dev(360, y, 'router', '別の機器') + dev(640, y, 'router', 'R1') + wire(92, y, 330, y) + wire(390, y, 610, y, { dash: true });
    s += box(130, y + 14, 180, 26, 'SHA256:Zt9p…（違う）', { c: 'r', size: 11 });
    return svg(720, P.ys[1] + P.h + 8, s, 'ホスト鍵の照合');
  })();
  // --- 運用: SSH が止まった段階
  const sshStop = (() => {
    let s = '';
    const X = [90, 270, 450, 630], M = ['TCP 22 の接続', 'KEXINIT（方式の合意）', '鍵交換・ホスト鍵', 'ユーザ認証'];
    M.forEach((a, i) => { s += box(X[i] - 80, 20, 160, 36, a, { c: 'b', size: 11.5, bold: true }); if (i < 3) s += arrow(X[i] + 82, 38, X[i + 1] - 82, 38, { c: 'k' }); });
    const F = [[0, 'Connection refused / timed out', ['VTY の ACL、transport input に ssh が無い、', 'RSA 鍵が無く SSH が無効']], [1, 'no matching key exchange method', ['古い機器が diffie-hellman-group1-sha1', 'しか使えない']], [2, 'HOST IDENTIFICATION HAS CHANGED', ['機器の交換・鍵の作り直し、', 'またはなりすまし']], [3, 'Permission denied', ['パスワード誤り、AAA の拒否・', 'AAA サーバに届かない']]];
    F.forEach(([k, n, why], i) => {
      const x = X[k], y = 84 + (i % 2) * 70;
      s += `<line x1="${x}" y1="58" x2="${x}" y2="${y - 4}" stroke="${C.red}" stroke-dasharray="3 3"/>` + ng(x, y + 12);
      s += t(x - 80, y + 34, n, { size: 11, bold: true, fill: C.red }) + t(x - 80, y + 50, why, { size: 10.5, fill: C.sub, lh: 14 });
    });
    return svg(720, 236, s, 'SSH のエラーと止まった段階');
  })();
  // --- 仕組み 2: TACACS+ と RADIUS
  const aaaEnc = (() => {
    let s = '';
    s += t(20, 18, 'TACACS+（TCP 49）', { size: 12, bold: true });
    s += pkt(20, 26, [['ヘッダ 12', 120, 'k'], ['本体（ユーザ名・パスワード・コマンド）全体を暗号化', 560, 'b']], { size: 11 });
    s += t(20, 90, 'RADIUS（UDP 1812 / 1813）', { size: 12, bold: true });
    s += pkt(20, 98, [['ヘッダ 20', 120, 'k'], ['User-Name', 130, 'w'], ['User-Password', 130, 'b'], ['NAS-IP-Address', 150, 'w'], ['…', 150, 'w']], { size: 11 });
    s += t(20, 152, '青 = 隠れる部分。RADIUS で隠すのはパスワードの属性だけで、ユーザ名などは平文で読める', { size: 11, fill: C.sub });
    return svg(720, 162, s, '暗号化される範囲');
  })();
  const aaaCmd = (() => {
    const s = seq([['管理者', 90], ['R1', 330], ['TACACS+', 600]], [
      ['管理者', 'R1', 'configure terminal', 'b'],
      ['R1', 'TACACS+', '認可の要求: user01 が configure terminal', 'p'],
      ['TACACS+', 'R1', '許可', 'g'],
      ['管理者', 'R1', 'reload', 'b'],
      ['R1', 'TACACS+', '認可の要求: user01 が reload', 'p'],
      ['TACACS+', 'R1', '拒否 → R1 は実行しない', 'r'],
      ['R1', 'TACACS+', 'アカウンティング: 誰がいつ何を入力したか', 'k', { dash: true }],
    ], { y: 4, gap: 30 });
    return svg(720, 4 + 30 + 7 * 30 + 14, s, 'TACACS+ はコマンドごとに認可できる');
  })();
  // --- 仕組み 3: SNMPv3
  const snmpLv = (() => {
    let s = '';
    const R = [['noAuthNoPriv', 'ユーザ名だけ', 'w', 'w', '使わない'], ['authNoPriv', 'HMAC で改ざんを検出', 'b', 'w', '値は平文で読める'], ['authPriv', 'HMAC ＋ AES で暗号化', 'b', 'b', '通常はこれ']];
    R.forEach(([n, d, a, p, use], i) => {
      const y = 20 + i * 54;
      s += t(20, y + 22, n, { size: 12, bold: true, mono: true }) + pkt(160, y, [['ヘッダ', 70, 'k'], ['認証パラメータ', 140, a], ['PDU（OID と値）', 200, p]], { size: 11 });
      s += t(580, y + 14, d, { size: 11 }) + t(580, y + 30, use, { size: 11, fill: i === 2 ? C.green : C.sub, bold: i === 2 });
    });
    s += t(20, 186, '青 = 守られている部分。v2c のコミュニティ名は平文で流れるので、読み取りでも v3 の authPriv を使う', { size: 11, fill: C.sub });
    return svg(720, 196, s, 'SNMPv3 のセキュリティレベル');
  })();
  const snmpKey = (() => {
    let s = '';
    s += box(20, 30, 150, 34, 'パスワード', { c: 'k', size: 12 }) + box(20, 80, 150, 34, 'engineID（機器ごと）', { c: 'k', size: 12 });
    s += arrow(172, 47, 250, 66, { c: 'k' }) + arrow(172, 97, 250, 78, { c: 'k' }) + box(256, 52, 120, 40, 'ハッシュ', { c: 'b', size: 12, bold: true }) + arrow(378, 72, 440, 72, { c: 'b' }) + box(446, 52, 250, 40, 'この機器専用の鍵', { c: 'g', size: 12, bold: true });
    s += t(20, 146, 'engineID を変える（機器の交換・設定のし直し）と鍵が変わるので、SNMPv3 のユーザを作り直す', { size: 11, fill: C.sub });
    s += t(20, 166, 'メッセージには送信側の起動回数と時刻が入っていて、150 秒より古いものは破棄される（再送攻撃の対策）', { size: 11, fill: C.sub });
    return svg(720, 176, s, 'SNMPv3 の鍵の作り方');
  })();
  // --- 構築: 基準を全台で確かめ続ける
  const hardenLoop = (() => {
    let s = '';
    const B = [['基準', ['SSH v2 だけ・VTY の ACL', 'AAA・SNMPv3 authPriv', '不要なサービスの無効化']], ['全台の設定を取得', ['毎日、構成管理の', 'ツールで収集']], ['基準と突き合わせ', ['機器ごとに', '外れた項目を出す']], ['報告・修正', ['外れた機器を直す', '例外は理由と期限を記録']]];
    B.forEach(([h, d], i) => { const x = 20 + i * 176; s += box(x, 20, 160, 30, h, { c: i === 0 ? 'b' : 'k', size: 12, bold: true }) + t(x + 8, 70, d, { size: 11, fill: C.sub, lh: 16 }); if (i < 3) s += arrow(x + 162, 35, x + 174, 35, { c: 'k' }); });
    s += term(20, 130, 680, ['BR6-RT01   NG  line vty 0 4: transport input telnet ssh', 'BR6-RT01   NG  snmp-server community public RO', 'CORE-SW01  OK', 'ACC-SW07   例外  SSH v1 のみ（機種の制約、2027-03 更改予定）'], { size: 11.5 });
    return svg(720, 130 + termH(4) + 8, s, '基準を全台で確かめ続ける');
  })();

  NW.addLearnTab({
    'sec-nac': {
      mech: {
        lead: '802.1X で PC・スイッチ・RADIUS の間を流れるメッセージと、RADIUS の属性。',
        secs: [
          { h: 'EAP のやり取り', parts: [
            { fig: eapWrap, body: `<p>802.1X では、PC とスイッチの間と、スイッチと RADIUS の間で、EAP の運び方が違います。</p>
              <ul><li><b>PC ⇔ スイッチ</b>: EAPOL。イーサネットのフレームに直接入れるので、PC はまだ IP アドレスを持っていなくてよい。</li>
              <li><b>スイッチ ⇔ RADIUS</b>: RADIUS の EAP-Message 属性に入れる。</li></ul>
              <p>スイッチは EAP の中身を解釈せずに中継します。そのため、EAP の方式（PEAP・EAP-TLS など）を変えても、スイッチの設定は変わりません。</p>` },
            { fig: nacPort, body: `<p>認証が終わるまで、ポートは EAPOL 以外を通しません。DHCP も通らないので、認証に失敗した PC は 169.254.x.x のアドレスになります。</p>
              <p>RADIUS が Access-Accept を返すと、ポートは Authorized になり、属性で指定された VLAN に入ります。</p>` },
            { fig: eapSeq, body: `<p>PEAP では、PC と RADIUS の間で TLS のトンネルを作り、その中でパスワードを検証します。数往復するので、ログでは Access-Challenge が何回か続いた後に Accept か Reject が出ます。</p>`,
              cfg: [['認証の状態を見る', ['show access-session interface Gi1/0/5 details', 'show radius statistics', 'debug radius authentication']]] },
          ] },
          { h: 'RADIUS の属性', parts: [
            { fig: radReq, body: `<p>RADIUS のメッセージは属性の並びです。スイッチは PC から受けた Identity に、MAC アドレスやポートの情報を加えて送ります。RADIUS はこれらの値で、どのポリシーを当てるかを選びます。</p>` },
            { fig: radVlan, body: `<p>VLAN を割り当てるには、Tunnel-Type・Tunnel-Medium-Type・Tunnel-Private-Group-ID の 3 つの属性がそろっている必要があります。1 つでも欠けると認証は成功するのに、ポートは設定どおりの VLAN のままです。</p>` },
            { fig: radKey, body: `<p>スイッチと RADIUS の共有鍵が違うと、RADIUS は Message-Authenticator の検査で要求を破棄します。スイッチからは応答が無いように見えるので、RADIUS 側のログで理由を確かめます。</p>` },
          ] },
        ],
      },
      design: {
        lead: '端末の種類ごとに認証方式を選ぶ判断。',
        secs: [
          { h: '認証方式', parts: [
            { fig: nacPlan, body: `<p>1 つの方式で全端末をそろえるのは難しいので、端末の種類ごとに方式と、入れる VLAN を決めます。</p>
              <ul><li><b>EAP-TLS</b>: 端末の証明書で認証します。最も強いですが、証明書を配る仕組み（PKI・MDM）が要ります。</li>
              <li><b>MAB</b>: 802.1X を使えないプリンタ・電話などに限ります。MAC は偽装できるので、通信できる範囲を絞ります。</li>
              <li><b>Web 認証</b>: ゲスト向け。認証前でも DNS・DHCP を通す必要があります。</li></ul>
              <p>認証できなかった端末をどう扱うか（隔離 VLAN に入れるか、ポートを閉じるか）も、方式と一緒に決めます。</p>` },
            { fig: peapRisk, body: `<p>ID とパスワードで認証する PEAP（MSCHAPv2）は、端末が RADIUS のサーバ証明書を検証することが前提です。検証しない設定の端末は、同じ SSID の偽の AP に接続し、パスワードのハッシュを渡してしまいます。</p>` },
          ] },
        ],
      },
    },
    'sec-harden': {
      mech: {
        lead: 'SSH の接続手順、TACACS+ と RADIUS の違い、SNMPv3 のセキュリティの仕組み。',
        secs: [
          { h: 'SSH の接続手順', parts: [
            { fig: sshFlow, body: `<p>SSH は、① 接続 → ② 方式の合意 → ③ 鍵交換とホスト鍵の検証 → ④ ユーザ認証 の順に進みます。パスワードは暗号化が始まった後に送られます。</p>
              <p>② では、クライアント側の優先順で、両方が使える方式を選びます。共通の方式が無いとここで止まります。</p>` },
            { fig: sshHost, body: `<p>クライアントは、初めて接続した機器のホスト鍵を known_hosts に記録し、次からはそれと照合します。違っていれば警告して止まります。</p>
              <p>警告を確かめずに消すと、なりすましの機器に接続しても気付けません。機器の交換・鍵の作り直しの記録と照らしてから known_hosts を更新します。</p>` },
          ] },
          { h: 'TACACS+ と RADIUS', parts: [
            { fig: aaaEnc, body: `<p>どちらも AAA サーバとの通信に使うプロトコルですが、暗号化される範囲が違います。TACACS+ は本体全体を、RADIUS はパスワードの属性だけを隠します。</p>` },
            { fig: aaaCmd, body: `<p>TACACS+ は認証と認可が分かれているので、コマンドを入力するたびに実行してよいかを問い合わせられます。アカウンティングで、誰がいつ何を入力したかも残ります。機器へのログインには TACACS+、ネットワークへの接続（802.1X・VPN）には RADIUS を使うのが一般的です。</p>` },
          ] },
          { h: 'SNMPv3', parts: [
            { fig: snmpLv, body: `<p>SNMPv3 はユーザごとに、認証（HMAC）と暗号化（AES）を設定します。authNoPriv では改ざんは検出できますが、値は平文で読めます。</p>` },
            { fig: snmpKey, body: `<p>SNMPv3 の鍵は、パスワードと機器の engineID から作ります（鍵のローカライズ）。同じパスワードでも機器ごとに鍵が変わるので、1 台の鍵が漏れても他の機器には使えません。</p>` },
          ] },
        ],
      },
      ops: {
        lead: 'SSH で機器に入れないときに、どの段階で止まったかを見分ける。',
        secs: [
          { h: 'SSH のエラー', parts: [
            { fig: sshStop, body: `<p>エラーの文言から、どの段階で止まったかが分かります。TCP の接続で止まるなら機器側の受け付けの設定、KEXINIT なら方式、ホスト鍵なら機器の交換や鍵の作り直しの有無、ユーザ認証なら AAA を確かめます。</p>`,
              cfg: [['鍵とバージョンを見る', ['show ip ssh', 'show crypto key mypubkey rsa', 'crypto key generate rsa modulus 2048']]] },
          ] },
        ],
      },
      build: {
        lead: 'ハードニングの基準を決め、全台がそれを満たしていることを確かめ続ける仕組み。',
        secs: [
          { h: '基準と確認', parts: [
            { fig: hardenLoop, body: `<p>ハードニングは、設定した時点ではなく、その後も基準を満たし続けているかが問題になります。基準は文書（CIS ベンチマークや社内の標準）にまとめ、全台の設定と自動で突き合わせます。1 台ずつの目視では、追加した機器や設定の変更で外れたものに気付けません。</p>
              <p>基準から外す機器（古い機種で SSH v2 が使えないなど）は、理由と期限を記録して例外として管理します。</p>` },
          ] },
        ],
      },
    },
    'sec-vpn': {
      mech: {
        lead: 'IKEv2 のメッセージのやり取りでできる SA、NAT 越え、ESP のパケット形式と増えるバイト数。',
        secs: [
          { h: 'IKEv2 のやり取り', parts: [
            { fig: ikeMsgs, body: `<p>IKEv2 は 2 往復で最初の IPsec SA まで作ります。</p>
              <ul><li><b>IKE_SA_INIT</b>（①②）: 暗号方式を決め、DH で両側に同じ鍵を作ります。この時点では相手が誰かはまだ確かめていません。</li>
              <li><b>IKE_AUTH</b>（③④）: 暗号化した上で ID と認証データ（事前共有鍵や証明書から計算した値）を交換し、相手を確かめます。同時に IPsec SA と暗号化する範囲（トラフィックセレクタ）を決めます。</li></ul>
              <p>IKEv1 はフェーズ 1（メインモード 6 メッセージ）とフェーズ 2（クイックモード 3 メッセージ）に分かれていました。</p>` },
            { fig: ikeSas, body: `<p>やり取りの結果、制御用の IKE SA が 1 本と、データ用の IPsec SA が向きごとに 1 本ずつできます。鍵の更新（CREATE_CHILD_SA）と死活確認・削除（INFORMATIONAL）は、IKE SA の上でやり取りします。</p>` },
            { fig: ikeNatT, body: `<p>IKE_SA_INIT に、自分が見ているアドレスとポートから計算した値（NAT 検出）を入れます。相手が受け取った値と合わなければ途中に NAT があると判断し、IKE_AUTH から UDP 4500 に移ります。</p>
              <p>途中の FW では、NAT が無ければ UDP 500 と ESP（プロトコル 50）、NAT があれば UDP 500 と 4500 を許可します。</p>` },
          ] },
          { h: 'ESP のパケット形式', parts: [
            { fig: espFmt, body: `<p>ESP は元の IP パケット全体を暗号化し、新しい IP ヘッダを付けて送ります（トンネルモード）。受信側は SPI でどの SA かを判断し、シーケンス番号で再送された古いパケットを破棄します。</p>
              <p>完全性の検査（ICV）の範囲は ESP ヘッダから ESP トレーラまでで、新しい IP ヘッダは含みません。</p>` },
            { fig: espSize, body: `<p>暗号化すると、新しい IP ヘッダ・ESP ヘッダ・IV・パディング・ICV の分だけパケットが大きくなります（方式により 50〜70 バイトほど）。元のパケットが 1,500 バイトだと、回線の MTU を超えます。</p>
              <p>トンネルの MTU を小さくし、TCP の MSS も合わせて下げておくと、端末が最初から小さいパケットを送るので断片化が起きません。</p>`,
              cfg: [['トンネル IF の MTU と MSS', ['interface Tunnel0', ' ip mtu 1400', ' ip tcp adjust-mss 1360']]] },
          ] },
        ],
      },
      ops: {
        lead: 'VPN がつながらないときに、どの段階で止まったかを見分ける。',
        secs: [
          { h: '止まった所と原因', parts: [
            { fig: ikeStop, body: `<p>IKEv2 は失敗の理由を通知（Notify）で相手に返すので、受けた側のログに止まった段階と理由が出ます。応答そのものが来ないときは、IKE の通信が途中で止められていることを先に疑います。</p>` },
            { fig: ikeShow, body: `<p>まず IKE SA の状態を見て、IKE_SA_INIT の段階で止まっているのか、IKE SA はできて IPsec SA だけができないのかを分けます。次にログで、どの通知が返ったかを確かめます。</p>`,
              cfg: [['IKEv2 の状態を見る', ['show crypto ikev2 sa detailed', 'show crypto ipsec sa', 'debug crypto ikev2']]] },
          ] },
        ],
      },
      design: {
        lead: '拠点間 VPN の方式の選び方。',
        secs: [
          { h: '拠点間 VPN の方式', parts: [
            { fig: vpnKinds, body: `<p>拠点の数、拠点どうしの通信の有無、回線の数で方式を選びます。</p>
              <ul><li><b>ポリシーベース</b>: 拠点が少なく、暗号化する範囲が変わらない所。範囲を ACL で持つので、拠点の追加や範囲の変更のたびに両端を直します。</li>
              <li><b>ルートベース（VTI）</b>: 動的ルーティングを流したい所、他社機器との接続。経路の変更だけで通す通信を変えられます。</li>
              <li><b>DMVPN</b>: 拠点が多く、拠点どうしの通信もある所。ハブの設定を拠点ごとに増やさずに済みます。</li>
              <li><b>SD-WAN</b>: 複数の回線（閉域網とインターネット）を使い分ける所。回線の品質を見て、アプリごとに経路を切り替えます。</li></ul>` },
          ] },
        ],
      },
    },
    'sec-fw': {
      mech: {
        lead: 'ステートフル FW が TCP のやり取りに合わせてセッションを作り、状態を確かめて、削除するまでの動き。',
        secs: [
          { h: 'セッションの状態', parts: [
            { fig: fwLife, body: `<p>FW がルールを評価するのは、セッションを作る最初のパケット（TCP なら SYN）だけです。許可したらセッション表に 1 行を作り、以降は両方向のパケットをその行と照合します。戻りのパケットを許可するルールを書かなくてよいのはこのためです。</p>
              <p>セッションは状態ごとにタイマを持ちます。確立前の初期状態は短く（ASA の既定で 30 秒）、SYN だけを大量に送る攻撃で表が埋まらないようにしています。確立後は無通信のまま過ぎると削除され、FIN・RST を見た後は短い時間で削除されます。</p>` },
            { fig: fwAsym, body: `<p>セッションは FW ごとに持つので、行きと戻りで別の FW を通ると、戻りを受けた FW にはセッションがありません。SYN 無しで届いた SYN/ACK は状態に合わないので破棄されます。</p>
              <p>冗長構成では、行きと戻りが同じ FW を通るように経路を揃えるか、FW の間でセッションを同期します。</p>` },
          ] },
          { h: 'セッション表の中身', parts: [
            { fig: fwConn, body: `<p>セッション表の 1 行は、5 タプルだけでなく、状態・タイマ・転送量を持っています。障害の切り分けでは、目的の通信のセッションがあるか、flags が確立になっているかを最初に見ます。</p>
              <p>UDP と ICMP には接続の状態がありません。FW は最初のパケットでセッションを作り、UDP はアイドルタイマで、ICMP Echo は応答が戻った時点で削除します。</p>` },
            { fig: fwSeqWin, body: `<p>FW は TCP のシーケンス番号が、相手が受け取れる範囲（次に期待する番号からウィンドウの大きさまで）に入っているかも確かめます。ルールで許可されている通信でも、範囲外のパケットは破棄されます。</p>
              <p class="pt">途中の機器がシーケンス番号を書き換える構成（一部の負荷分散装置など）では、正しいパケットが範囲外と判断されることがあります。その通信だけ番号の確認を外す設定が機種ごとにあります。</p>` },
          ] },
        ],
      },
      design: {
        lead: 'FW の冗長化方式と、切替で失われるもの・同期の設計。',
        secs: [
          { h: '冗長化の方式', parts: [
            { fig: fwHaFig, body: `<ul><li><b>Active / Standby</b>: 処理能力は 1 台分です。同期済みのセッションは切替後も続きます。</li>
              <li><b>Active / Active</b>: 平常時は 2 台で分担しますが、1 台が止まると残りの 1 台で全部を処理します。平常時の負荷を、合計で 1 台分以下に抑えておきます。</li>
              <li><b>クラスタ</b>: 台を足して処理能力を増やせます。担当でない台に来たパケットを転送するクラスタ用のリンクの帯域を見積もります。</li></ul>
              <p>どの方式でも、同期されないセッションは切替で切れます。HTTP のような短いセッションは既定で同期しない機種もあるので、同期の対象を確かめます。切替試験では、通信を流したまま切り替えて、続くセッションと切れるセッションを確かめます。</p>
              <p class="pt">同期用のリンクが切れて両方が Active になると、同じ IP と MAC を 2 台が持ちます。同期用のリンクは冗長化し、監視の対象にします。</p>` },
          ] },
        ],
      },
    },
    'sec-acl': {
      mech: {
        lead: 'ACL の 1 行がパケットのどの値を見るか、断片化されたパケットの扱い、スイッチのハードウェア（TCAM）での照合。',
        secs: [
          { h: '照合する項目', parts: [
            { fig: aclMap, body: `<p>ACL の 1 行は、IP ヘッダと TCP・UDP ヘッダの値を比べる条件の組です。行に書いた条件がすべて一致したときに、その行の permit / deny で決まります。書いていない値（この行では送信元ポートとフラグ）は見ません。</p>
              <p>行は上から順に比べ、最初に一致した行で決まります。どの行にも一致しなければ、最後の暗黙の deny で破棄されます。</p>` },
            { fig: aclWild, body: `<p>アドレスはワイルドカードと組で書きます。ワイルドカードの 0 のビットだけを比べ、1 のビットは見ません。</p>
              <p>サブネットマスクとは 0 と 1 が逆です。/24 なら 0.0.0.255、/26 なら 0.0.0.63 です。マスクの値をそのまま書くと、比べる範囲が逆になり、意図しない通信に一致します。</p>` },
            { fig: aclEst, body: `<p>established は「ACK か RST のフラグが立っている」ことだけを見ます。通信の前後関係（PC が先に SYN を送ったか）は覚えていません。</p>
              <p>そのため、外から ACK を立てて作ったパケット（②）も通ります。戻りの通信を、行き来の状態を見て通したいときはステートフル FW を使います。</p>` },
          ] },
          { h: '断片化されたパケット', parts: [
            { fig: fragShape, body: `<p>MTU より大きいパケットは、IP ヘッダを付け直して断片に分けられます。TCP・UDP のヘッダは元のパケットの先頭にあるので、ポート番号を持つのは断片 1 だけです。</p>
              <p>2 個目以降の断片を見分けるのは、IP ヘッダのフラグメントオフセット（0 以外）です。</p>` },
            { fig: fragTrace, body: `<p>Cisco の ACL は、2 個目以降の断片を次のように扱います。</p>
              <ul><li>L4 の条件（ポート）を持つ <b>deny</b> の行: 判断できないので一致とみなさず、次の行へ進む。</li>
              <li>L4 の条件を持つ <b>permit</b> の行: L3（アドレス）が一致すれば許可する。</li>
              <li><code>fragments</code> を付けた行: 2 個目以降の断片にだけ一致する。</li></ul>
              <p>2 個目以降の断片だけでは受け側で組み立てられないので、通常の通信では問題になりません。断片だけを大量に送る攻撃を止めたいときに、先頭に fragments の deny を置きます。</p>` },
          ] },
          { h: 'TCAM での照合', parts: [
            { fig: tcamLook, body: `<p>L3 スイッチは ACL を TCAM（値とマスクの組を並べたメモリ）のエントリに変換し、パケットの値と全エントリを同時に比べます。一致したエントリのうち番号の小さいもの（ACL の上の行）を採用します。</p>
              <p>ソフトウェアで上から順に比べるルータと違い、行の数で転送の速さは変わりません。</p>` },
            { fig: tcamGrow, body: `<p>TCAM の 1 エントリは「値とマスク」の 1 組なので、1 行で書いた ACL が複数のエントリに展開されることがあります。</p>
              <ul><li>object-group は、送信元と宛先の組み合わせの数だけ展開されます。</li>
              <li>ポートの範囲は、マスクで表せる塊（2 のべき乗の大きさ）に分けられます。</li>
              <li>log を付けた行は、一致したパケットを CPU に送ります（レート制限あり）。</li></ul>
              <p class="pt">容量を超えると、ACL が適用できない・CPU で処理して遅くなるなど、機種ごとに動きが変わります。大きな ACL を入れる前に使用率を確かめます。</p>`,
              cfg: [['TCAM の使用率を見る（機種によりコマンドが違う）', ['show platform hardware fed switch active fwd-asic resource tcam utilization', 'show hardware access-list resource utilization']]] },
          ] },
        ],
      },
      design: {
        lead: '通信の制御を ACL・FW・ホストのどこに持たせるかの判断。',
        secs: [
          { h: '制御する場所', parts: [
            { fig: aclPlace, body: `<p>通信を止められるのは、その通信が通る場所だけです。まず通信ごとの経路を描き、どこを通るかで制御の場所を決めます。</p>
              <ul><li><b>FW</b>: ゾーン間・インターネットとの境界。状態を見て戻りを通し、アプリの識別やログも取れます。FW を通らない通信（②・③）は止められません。</li>
              <li><b>L3 スイッチの ACL</b>: VLAN 間の大まかな制御（管理 VLAN へは管理端末だけ、など）。状態を持たないので戻りの行が要り、TCAM の容量に上限があります。</li>
              <li><b>ホストの FW・マイクロセグメンテーション</b>: 同じセグメント内の端末どうし。端末ごとの管理が要り、製品・基盤に依存します。</li></ul>
              <p>境界の FW だけでは、内側に入られた後の横の移動を止められません。重要なサーバのセグメントは FW を通る位置に置くか、スイッチの ACL で入口を絞ります。ACL と FW で同じルールを二重に持つと変更のたびに両方を直すことになるので、大まかな制御と細かい制御で役割を分けます。</p>` },
          ] },
        ],
      },
    },
    'sec-nat': {
      mech: {
        lead: 'IOS で ACL・ルーティング・NAT が処理される順番と、NAPT が変換表でヘッダを書き換える仕組み。',
        secs: [
          { h: '処理の順番', parts: [
            { fig: natPipe, body: `<p>R1 の中では、受信した IF の ACL から送信する IF の ACL まで、決まった順番で処理されます。NAT がルーティングの前か後かは、パケットの向きで変わります。</p>
              <ul><li><b>inside → outside</b>: ルーティングで出口を決めてから、送信元を変換します。ルーティングと受信 ACL が見るのは変換前のアドレス（10.1.10.5）です。</li>
              <li><b>outside → inside</b>: 先に宛先を元に戻してから、ルーティングします。ルーティングが見るのは変換後の内側のアドレス（10.1.10.5）なので、R1 には内側のサブネットへの経路が必要です。</li></ul>
              <p>どちらの向きでも、送信 ACL は変換後のアドレスを見ます。図の札は、その段階の処理が見るアドレスです。</p>` },
            { fig: natAclAddr, body: `<p>外から内側のサーバへの通信（静的 NAT）を許可するとき、outside IF の受信 ACL が見るのは、まだ変換していない外側のアドレス 203.0.113.10 です。サーバの実アドレス 10.1.30.10 を書くと、どの行にも一致せず暗黙の deny で破棄されます。</p>
              <p class="pt">ASA（8.3 以降）などの FW は、受信 ACL に変換前の実アドレスを書く機種もあります。機種ごとに、ACL がどの段階のアドレスを見るかを確かめます。</p>` },
          ] },
          { h: 'NAPT の変換表', parts: [
            { fig: patTable, body: `<p>NAPT は、送信元の IP とポートの組を書き換え、その対応を変換表の 1 行として持ちます。</p>
              <p>IOS は元の送信元ポートをそのまま使おうとします。別の PC がすでにそのポートを使っていれば、同じ範囲（0〜511・512〜1023・1024〜65535）の先頭から空いているポートを選びます。PC-B の 51000 が 1024 になったのはこのためです。</p>
              <p>IP とポートを書き換えるので、IP ヘッダと TCP・UDP ヘッダのチェックサムも計算し直します。</p>` },
            { fig: patReturn, body: `<p>戻りのパケットは、宛先（203.0.113.1:1024）で変換表を引き、一致した行の Inside local（10.1.10.6:51000）に宛先を書き換えて転送します。</p>
              <p>外から始まる通信には一致する行がありません。宛先は R1 自身のアドレスとして扱われ、内側の PC には届きません。外から内側へ通すには、静的 NAT（ポートフォワード）で行をあらかじめ作ります。</p>
              <p class="pt">FTP（PORT コマンド）や SIP のように、パケットの中身に IP とポートを書くプロトコルは、ヘッダだけ変換しても通りません。中身も書き換える ALG が必要です。</p>` },
            { fig: patTimer, body: `<p>行は、通信の終わりを見てから、または最後のパケットから一定時間たつと削除されます。削除された後に届いた戻りのパケットは、② と同じく一致する行が無いので PC に届きません。</p>
              <p>UDP で長い間隔の通信をするアプリ（例: 10 分ごとの通知）は、udp-timeout（既定 300 秒）より間隔が長いと戻りが届かなくなります。アプリ側でキープアライブを短くするか、そのポートだけタイマを延ばします。</p>`,
              cfg: [['変換表とタイマを見る・変える', ['show ip nat translations verbose', 'show ip nat statistics', 'ip nat translation udp-timeout 900', 'ip nat translation tcp-timeout 3600']]] },
          ] },
        ],
      },
      build: {
        lead: 'NAPT の 4 行（inside・outside・ACL・変換規則）の入れ方と、変換されたことの確かめ方。',
        secs: [
          { h: '設定値と根拠', parts: [
            { fig: patCfgMap, body: `<p>NAPT の設定は 4 行で、それぞれ効く場所が違います。</p>
              <ol><li><b>ip nat inside / outside</b>: IF ごとに、内側か外側かを決めます。変換は inside で受けて outside から出るパケットにだけ行われます。</li>
              <li><b>変換対象の ACL</b>: 変換する送信元を LAN のサブネットだけに絞ります。any にすると、VPN で本社へ送る通信など、変換してはいけない送信元まで変換されます。</li>
              <li><b>変換規則</b>: 変換後のアドレス（ここでは外側 IF の IP）と、overload（ポートで多重化する）の指定です。</li></ol>` },
            { fig: patMiss, body: `<p>どちらも設定は受け付けられ、エラーは出ません。投入後の確認で見つけます。</p>
              <p>inside と outside を逆にすると、<code>show ip nat statistics</code> の Outside interfaces に LAN 側の IF が出ます。overload を付け忘れると、1 台目は通り、2 台目以降が外へ出られないので、作業直後の確認を 1 台だけで済ませると見逃します。</p>` },
          ] },
          { h: '投入後の確認', parts: [
            { fig: patPing, body: `<p>ルータから ping で確かめるときは、送信元を LAN 側の IF にします。送信元を指定しない ping は外側 IF のアドレスから出るので、NAT が無くても成功し、変換の確認になりません。</p>
              <p>できれば LAN 側の PC から試験先へ通信し、PC 側でも結果を確かめます。</p>` },
            { fig: patShow, body: `<p>ping の後で変換表と統計を見ます。番号は図の番号です。</p>
              <ol><li>変換表に行ができ、送信元が LAN 側から外側 IF のアドレスに変わっていること。</li>
              <li>IF の向きが設計どおりであること。</li>
              <li>Hits（既存の行に一致した回数）が増えていること。</li></ol>
              <p>あわせて <code>show access-lists NAT-SRC</code> で、変換対象の ACL のヒット数が増えているかを見ます。</p>` },
          ] },
        ],
        cmds: [['show ip nat translations', '変換表'], ['show ip nat statistics', 'IF の向き・ヒット・ミス'], ['clear ip nat translation *', '変換表を消す（作業時間中のみ。通信が切れる）']],
        pitfalls: ['inside と outside を逆にする。', 'ルータ自身から送信元を指定せずに ping して、変換を確認したつもりになる。', '1 台だけで確認して、overload の付け忘れに気づかない。'],
      },
      design: {
        lead: 'NAPT・CGNAT で必要なアドレスの数と、変換のログの設計。',
        secs: [
          { h: 'ポートの見積もり', parts: [
            { fig: patCalc, body: `<p>グローバルアドレスの数は、利用者の数ではなく、ピーク時に同時に使うポートの数で決まります。</p>
              <p>1 人あたりの同時接続数は、使うアプリで大きく変わります。既存の環境の <code>show ip nat statistics</code> や FW のセッション数から、ピーク時の値を測って決めます。</p>
              <p>ポート不足は既存の通信には影響せず、新しい接続だけが失敗します。変換の失敗数（Misses の増え方や、機種ごとの割り当て失敗のカウンタ）を監視します。</p>` },
            { fig: patLog, body: `<p>通信の記録を求められる環境では、「この時刻にこの公開アドレス・ポートを使っていたのは誰か」に答えるために、変換のログを残します。</p>
              <p>セッションごとに記録すると、ログは接続の数だけ増えます。利用者ごとにポートのブロックを割り当てる方式（CGNAT で使う）にすると、記録は割り当てと返却の時だけになり、量を大きく減らせます。その代わり、1 人が使えるポートの数はブロックの大きさで上限が決まります。</p>` },
          ] },
        ],
      },
    },
  });
})();
