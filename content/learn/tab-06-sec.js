// 教材の役割タブ（仕組み・構築・設計）: セキュリティ
// 表 1 枚に説明を詰めず、構成図・処理の流れ・前後のコマ・計算の図に分けて、図ごとに説明を付ける
(function () {
  const { svg, t, box, arrow, wire, side, dev, note, noteH, term, termH, panels, zone, num, ng, ok, C } = NW.K;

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
        s += t(360, y + 46, 'どの行にも一致しない', { size: 12, bold: true, fill: C.red, anchor: 'end' }) + t(360, y + 64, '→ 暗黙の deny で廃棄', { size: 12, fill: C.red, anchor: 'end' });
        s += ng(378, y + 58);
      }
    });
    return svg(720, P.ys[1] + P.h + 8, s, '外から来る通信を許可する ACL（Gi0/0 の in）');
  })();

  // --- 仕組み 2: PAT の変換表（2 台が同じ送信元ポートを使ったとき）
  const patTable = (() => {
    let s = '';
    s += dev(50, 60, 'pc', 'PC-A', { sub: '10.1.10.5' }) + dev(50, 190, 'pc', 'PC-B', { sub: '10.1.10.6' });
    s += dev(340, 112, 'router', 'R1（PAT）', { sub: '外側 203.0.113.1' }) + dev(664, 112, 'server', 'Web', { sub: '198.51.100.7' });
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
    s += t(20, y + termH(4) + 20, ['Inside local = 変換前（PC の実アドレス）、Inside global = 変換後（外から見えるアドレス）', 'Outside local / global は宛先側。送信元だけを変換する PAT では同じ値になる'], { size: 11, fill: C.sub, lh: 17 });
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
    s += t(X0, 162, '!間隔の長いアプリ（例: 10 分ごと）の戻りは、行が消えた後に届くので廃棄される', { size: 11 });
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
    return svg(720, 286, s, 'PAT の 4 行が効く場所');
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
    s += t(40, y + 140, 'inside → outside の向きにならないので変換されない。ISP はプライベートアドレスの送信元を廃棄する', { size: 11, fill: C.sub });
    y = P.ys[1] + 30;
    s += dev(60, y + 18, 'pc', 'PC-1', { sub: '192.168.60.21' }) + dev(60, y + 92, 'pc', 'PC-2', { sub: '192.168.60.22' }) + dev(330, y + 62, 'router', 'BR6-RT01') + dev(640, y + 62, 'isp', 'ISP');
    s += wire(82, y + 18, 300, y + 58) + wire(82, y + 92, 300, y + 66) + wire(360, y + 62, 596, y + 62);
    s += chip(390, y + 4, 200, [['PC-1', '→ 203.0.113.1', 'g']], { kw: 44 });
    s += chip(390, y + 92, 200, [['PC-2', '割り当てるアドレスが無い', 'r']], { kw: 44 });
    s += t(40, y + 160, 'overload が無いと 1 アドレスを 1 台にしか割り当てない（ポートで多重化しない）。2 台目から外へ出られない', { size: 11, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, 'PAT の設定を誤ったときの動き');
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
    s += term(20, 4, 680, [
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
    ], { size: 11.5 });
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

  NW.addLearnTab({
    'sec-nat': {
      mech: {
        lead: 'IOS で ACL・ルーティング・NAT が処理される順番と、PAT が変換表でヘッダを書き換える仕組み。',
        secs: [
          { h: '処理の順番', parts: [
            { fig: natPipe, body: `<p>R1 の中では、受信した IF の ACL から送信する IF の ACL まで、決まった順番で処理されます。NAT がルーティングの前か後かは、パケットの向きで変わります。</p>
              <ul><li><b>inside → outside</b>: ルーティングで出口を決めてから、送信元を変換します。ルーティングと受信 ACL が見るのは変換前のアドレス（10.1.10.5）です。</li>
              <li><b>outside → inside</b>: 先に宛先を元に戻してから、ルーティングします。ルーティングが見るのは変換後の内側のアドレス（10.1.10.5）なので、R1 には内側のサブネットへの経路が必要です。</li></ul>
              <p>どちらの向きでも、送信 ACL は変換後のアドレスを見ます。図の札は、その段階の処理が見るアドレスです。</p>` },
            { fig: natAclAddr, body: `<p>外から内側のサーバへの通信（静的 NAT）を許可するとき、outside IF の受信 ACL が見るのは、まだ変換していない外側のアドレス 203.0.113.10 です。サーバの実アドレス 10.1.30.10 を書くと、どの行にも一致せず暗黙の deny で廃棄されます。</p>
              <p class="pt">ASA（8.3 以降）などの FW は、受信 ACL に変換前の実アドレスを書く機種もあります。機種ごとに、ACL がどの段階のアドレスを見るかを確かめます。</p>` },
          ] },
          { h: 'PAT の変換表', parts: [
            { fig: patTable, body: `<p>PAT は、送信元の IP とポートの組を書き換え、その対応を変換表の 1 行として持ちます。</p>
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
        lead: 'PAT の 4 行（inside・outside・ACL・変換規則）の入れ方と、変換されたことの確かめ方。',
        secs: [
          { h: '設定値と根拠', parts: [
            { fig: patCfgMap, body: `<p>PAT の設定は 4 行で、それぞれ効く場所が違います。</p>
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
        lead: 'PAT・CGNAT で必要なアドレスの数と、変換のログの設計。',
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
