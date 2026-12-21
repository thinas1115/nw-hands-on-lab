// 本文で触れている画面・出力を図で見せる（画面を見せずに「詳細画面は〜」と書いていた箇所）
// Wireshark の詳細（中段のペイン）は、層ごとのヘッダが外側から 1 行ずつ並ぶ。行の文字は Wireshark の表示に合わせる
(function () {
  const { svg, t, note, C } = NW.K;
  const MONO = 0.6, FS = 11.5, LH = 19;
  // rows: [字下げ, 文字, 層の名前（その行から始まる層）, 強調]
  const pane = (title, rows, layers, lines, figTitle) => {
    const x = 20, y = 10, w = 520, h = 34 + rows.length * LH + 8;
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" stroke="${C.line}"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="24" rx="4" fill="#f1f5f9"/>` + t(x + 10, y + 17, title, { size: 11, fill: C.sub, halo: false });
    rows.forEach(([ind, str, , hl], i) => {
      const ty = y + 44 + i * LH, mark = ind ? '' : '▾ ';
      if (hl) s += `<rect x="${x + 4}" y="${ty - 14}" width="${w - 8}" height="${LH}" fill="#dbeafe"/>`;
      s += t(x + 12 + ind * 16, ty, mark + str, { size: FS, mono: true, halo: false, fill: hl ? C.blue : C.ink, bold: !ind });
    });
    // 右に層の括弧
    layers.forEach(([from, to, label]) => {
      const y1 = y + 44 + from * LH - 11, y2 = y + 44 + to * LH + 2, bx = x + w + 14;
      s += `<path d="M${bx},${y1} h8 V${y2} h-8" fill="none" stroke="${C.gray}"/>` + t(bx + 16, (y1 + y2) / 2 + 4, label, { size: 12, bold: true });
    });
    const ny = y + h + 16;
    s += note(20, ny, 680, lines);
    return svg(720, ny + lines.length * 19 + 22, s, figTitle);
  };

  NW.addPartsAfter('base-model', 'カプセル化', [{ h: 'Wireshark の詳細で見る重なり', fig: pane('Wireshark: パケットの詳細（中段）', [
    [0, 'Frame 12: 74 bytes on wire (592 bits)'],
    [0, 'Ethernet II, Src: 52:54:00:12:34:56, Dst: 00:00:0c:9f:f0:0a'],
    [1, 'Type: IPv4 (0x0800)', null, true],
    [0, 'Internet Protocol Version 4, Src: 10.1.1.10, Dst: 10.2.2.20'],
    [1, 'Differentiated Services Field: 0x00 (DSCP: CS0, ECN: Not-ECT)'],
    [1, 'Flags: 0x2, Don\'t fragment'],
    [1, 'Time to Live: 128'],
    [1, 'Protocol: TCP (6)', null, true],
    [0, 'Transmission Control Protocol, Src Port: 50123, Dst Port: 443'],
  ], [[1, 2, 'L2 Ethernet'], [3, 7, 'L3 IP'], [8, 8, 'L4 TCP']], [
    '上から Ethernet → IP → TCP の順に、外側のヘッダから並びます。▾ の行がヘッダ、字下げした行がその中の値です。',
    '青の行が「次に何が入っているか」を示す値です（Type 0x0800 → IPv4、Protocol 6 → TCP）。',
    'Frame の行は Wireshark が付ける記録の情報で、パケットのヘッダではありません。',
  ], 'Wireshark のパケットの詳細と層の対応'), body: {
    need: 'キャプチャを開いても、どの行がどの層のヘッダか分からないと、前の図の Type・プロトコル番号・TTL・DSCP を読めません。',
    what: 'Wireshark の中段（パケットの詳細）は、1 つのフレームを外側のヘッダから順に、層ごとに 1 行ずつ表示します。各行を開くと、そのヘッダの中の値が並びます。',
    result: 'Ethernet II の Type、Internet Protocol Version 4 の Protocol・Time to Live・Differentiated Services Field、Transmission Control Protocol の Dst Port を、この順に読めば、受信側が渡す先を決める順番どおりに追えます。',
    check: 'Wireshark の上段の一覧でパケットを選ぶと、中段にこの表示が出ます。行の左の ▸ を押すと開きます。',
  } }]);

  NW.addPartsAfter('l2-trunk', 'トランクと 802.1Q タグ', [{ h: 'Wireshark の詳細で見る 802.1Q タグ', fig: pane('Wireshark: タグ付きのフレームの詳細', [
    [0, 'Ethernet II, Src: 52:54:00:aa:01:21, Dst: 00:00:0c:9f:f0:6e'],
    [1, 'Type: 802.1Q Virtual LAN (0x8100)', null, true],
    [0, '802.1Q Virtual LAN, PRI: 5, DEI: 0, ID: 110'],
    [1, '101. .... .... .... = Priority: Voice, < 10ms latency and jitter (5)'],
    [1, '...0 .... .... .... = DEI: Ineligible'],
    [1, '.... 0000 0110 1110 = ID: 110', null, true],
    [1, 'Type: IPv4 (0x0800)'],
    [0, 'Internet Protocol Version 4, Src: 10.1.110.21, Dst: 10.9.0.50'],
  ], [[0, 1, 'Ethernet'], [2, 6, '802.1Q タグ'], [7, 7, 'IP']], [
    'Ethernet の Type が 0x8100 のとき、その後ろの 4 バイトが 802.1Q タグです。',
    'タグの行を開くと、PCP（Priority）・DEI・VLAN ID が 16 ビットのどの位置かと一緒に出ます。ID: 110 は VLAN 110 です。',
    'タグの後ろの Type（0x0800）が、タグがないときの Ethernet の Type と同じ役目をします。',
  ], 'Wireshark の 802.1Q タグの行'), body: {
    need: 'トランクの通信をキャプチャしても、タグのどの行に VLAN 番号と優先度が出るかが分からないと、VLAN の取り違えや CoS の値を確かめられません。',
    what: 'Wireshark は Type 0x8100 のフレームで、Ethernet II の行の次に 802.1Q Virtual LAN の行を出し、その中に Priority（PCP）・DEI・ID（VLAN ID）を表示します。',
    result: 'ID の値で、そのフレームがどの VLAN として運ばれているか、Priority の値で CoS がいくつか分かります。',
    check: 'タグ付きのまま記録したキャプチャで、パケットを選んで中段の 802.1Q Virtual LAN の行を開きます。表示フィルタ <code>vlan.id == 110</code> でその VLAN だけに絞れます。',
  } }]);

  // svc-lb: 応答の Set-Cookie を curl で見る
  const curl = (() => {
    const L = ['$ curl -sI https://www.example.co.jp/cart', 'HTTP/1.1 200 OK', 'Content-Type: text/html; charset=UTF-8', '!Set-Cookie: LBSRV=web2; Path=/; HttpOnly', 'Cache-Control: no-store'];
    let s = NW.K.term(20, 10, 680, L, { size: 12 });
    const h = 10 + NW.K.termH(L.length) + 14;
    s += note(20, h, 680, ['-I は応答のヘッダだけを表示します。LB が付けた Cookie（ここでは LBSRV=web2）が Set-Cookie の行に出ます。', 'Cookie の名前と値の形は LB の製品と設定で決まります（LBSRV は例です）。']);
    return svg(720, h + 2 * 19 + 22, s, 'curl で応答の Set-Cookie を見る');
  })();
  NW.addPartsAfter('svc-lb', 'セッション維持', [{ h: '応答の Set-Cookie を確かめる', fig: curl, body: {
    need: 'Cookie でセッション維持をしているつもりでも、LB が Cookie を付けていなければ、要求ごとに別のサーバへ振り分けられます。',
    what: 'LB は最初の応答に Set-Cookie のヘッダを足して、振り分け先を示す Cookie を利用者に渡します。',
    result: '応答に LB の Cookie が入っていれば、以後の要求はその値で同じサーバに送られます。入っていなければ、LB のセッション維持の設定（プロファイル）が仮想サーバに付いていません。',
    check: '<code>curl -sI</code> で VIP の URL に要求を送り、応答の Set-Cookie の行を見ます。',
  } }]);
})();
