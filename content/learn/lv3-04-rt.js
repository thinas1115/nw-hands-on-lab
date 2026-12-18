// 教材 Lv3（仕組み）: ルーティング
(function () {
  const { svg, t, box, wire, note, noteH, pkt, seq, table, C } = NW.K;

  // ビット配置の図（RFC の図と同じ 32 ビット幅）。rows = [[[名前, ビット数, 色], ...], ...]
  const BW = 20, X0 = 40;
  const bits = (y, rows) => [0, 8, 16, 24, 31].map(b => t(X0 + b * BW + (b === 31 ? BW : 0), y - 6, String(b), { size: 10, fill: C.sub, anchor: b === 31 ? 'end' : 'start' })).join('')
    + rows.map((r, i) => pkt(X0, y + i * 30, r.map(([n, b, c]) => [n, b * BW, c]), { size: 11 })).join('');

  // ---------------------------------------------------------------- パケットと共通ヘッダ
  const ospfHdr = svg(720, 440,
    t(20, 16, 'OSPF の共通ヘッダ（24 バイト、全パケットに付く）', { size: 12, bold: true }) +
    bits(44, [
      [['Version = 2', 8], ['Type（1〜5）', 8, 'b'], ['Packet length', 16]],
      [['Router ID（送信したルータ）', 32, 'b']],
      [['Area ID（送信した IF のエリア）', 32, 'b']],
      [['Checksum', 16], ['AuType（認証の種類）', 16]],
      [['Authentication（64 ビット）', 32]],
      [['', 32]],
    ]) +
    table(20, 236, [60, 230, 390], [
      ['Type', '名前', '役割'],
      ['1', 'Hello', 'ネイバーの発見と維持、DR / BDR の選出'],
      ['2', 'Database Description（DBD）', 'LSDB に持っている LSA のヘッダの一覧を交換する'],
      ['3', 'Link State Request（LSR）', 'DBD を見て足りない・古い LSA を要求する'],
      ['4', 'Link State Update（LSU）', 'LSA の本体を送る（要求への応答と、変化の通知の両方）'],
      ['5', 'Link State Ack（LSAck）', 'LSU を受け取ったことを返す'],
    ], { rh: 32, size: 12, mono: [0], boldCol: 1 }),
    'OSPF パケットの形式と 5 つの種類');

  // ---------------------------------------------------------------- Hello
  const hello = svg(720, 568,
    t(20, 16, 'Hello の本体（共通ヘッダの後ろ）', { size: 12, bold: true }) +
    bits(44, [
      [['Network Mask', 32, 'a']],
      [['HelloInterval', 16, 'a'], ['Options', 8, 'a'], ['Rtr Pri', 8]],
      [['RouterDeadInterval', 32, 'a']],
      [['Designated Router（DR）', 32]],
      [['Backup Designated Router（BDR）', 32]],
      [['Neighbor（Hello を受け取れている相手の Router ID）…', 32, 'g']],
    ]) +
    t(20, 246, '黄色の項目と、共通ヘッダの Area ID・認証は、両端で一致しないとネイバーになりません。', { size: 11, fill: C.sub }) +
    table(20, 258, [200, 220, 260], [
      ['項目', '一致しないとき', '補足'],
      ['Area ID', 'Hello を破棄（ネイバー表に出ない）', 'ログ: mismatched area ID'],
      ['HelloInterval / DeadInterval', 'Hello を破棄', '既定 10 / 40 秒（NBMA は 30 / 120）'],
      ['Network Mask', 'Hello を破棄', 'ポイントツーポイントでは比べない'],
      ['Options の E ビット', 'Hello を破棄', 'スタブエリアの設定がずれている'],
      ['認証（種類と鍵）', 'Hello を破棄', 'ログ: authentication mismatch'],
      ['Neighbor に自分が無い', '相手は Init のまま', '片方向の通信（ACL・L2 の問題）'],
      ['MTU', 'Hello では比べない', '次の DBD で比べる'],
    ], { rh: 32, size: 12, boldCol: 0, hl: (i) => i === 6 ? 'g' : i === 7 ? 'b' : null }) +
    note(20, 524, 680, ['Rtr Pri が 0 のルータは DR / BDR になりません。DR と BDR の欄が 0.0.0.0 なら、まだ選ばれていません。']),
    'Hello の項目と、ネイバーになる条件');

  // ---------------------------------------------------------------- DBD の交換
  const dbd = (() => {
    const A = [['R1（RID 1.1.1.1）', 170], ['R2（RID 2.2.2.2）', 470]];
    const msgs = [
      ['R1（RID 1.1.1.1）', 'R2（RID 2.2.2.2）', 'Hello（Neighbor: なし）', 'k'],
      ['R2（RID 2.2.2.2）', 'R2（RID 2.2.2.2）', '→ Init（R1 を見つけた）', 'k'],
      ['R2（RID 2.2.2.2）', 'R1（RID 1.1.1.1）', 'Hello（Neighbor: 1.1.1.1）', 'k'],
      ['R1（RID 1.1.1.1）', 'R1（RID 1.1.1.1）', '→ 2-Way、続けて ExStart', 'k'],
      ['R1（RID 1.1.1.1）', 'R2（RID 2.2.2.2）', 'DBD  I・M・MS  seq=500（空）', 'a'],
      ['R2（RID 2.2.2.2）', 'R1（RID 1.1.1.1）', 'DBD  I・M・MS  seq=8000（空）', 'a'],
      ['R1（RID 1.1.1.1）', 'R1（RID 1.1.1.1）', '→ RID が小さいのでスレーブ。Exchange', 'a'],
      ['R1（RID 1.1.1.1）', 'R2（RID 2.2.2.2）', 'DBD  M  seq=8000（LSA ヘッダ）', 'b'],
      ['R2（RID 2.2.2.2）', 'R1（RID 1.1.1.1）', 'DBD  MS  seq=8001（LSA ヘッダ）', 'b'],
      ['R1（RID 1.1.1.1）', 'R2（RID 2.2.2.2）', 'DBD  seq=8001（M なし = 送り終わり）', 'b'],
      ['R1（RID 1.1.1.1）', 'R1（RID 1.1.1.1）', '→ Loading（足りない LSA がある）', 'g'],
      ['R1（RID 1.1.1.1）', 'R2（RID 2.2.2.2）', 'LSR（足りない LSA の指定）', 'g'],
      ['R2（RID 2.2.2.2）', 'R1（RID 1.1.1.1）', 'LSU（LSA の本体）', 'g'],
      ['R1（RID 1.1.1.1）', 'R2（RID 2.2.2.2）', 'LSAck', 'g'],
      ['R1（RID 1.1.1.1）', 'R1（RID 1.1.1.1）', '→ Full（LSDB がそろった）', 'g'],
    ];
    let s = seq(A, msgs, { y: 4, gap: 30 });
    const y1 = 4 + 30 + msgs.length * 30 + 22;
    s += t(20, y1 + 6, 'DBD の本体', { size: 12, bold: true });
    s += bits(y1 + 30, [[['Interface MTU', 16, 'r'], ['Options', 8], ['0 0 0 0 0 I M MS', 8, 'a']], [['DD sequence number', 32]], [['LSA ヘッダ（20 バイト）…', 32, 'b']]]);
    s += note(20, y1 + 136, 680, ['I = 最初の DBD、M = まだ続きがある、MS = 自分がマスタ。', '最初は両方がマスタを名乗り、RID の大きい方がマスタになります。', 'スレーブはマスタの seq をそのまま返して確認応答にします（DBD は 1 往復ずつ進む）。', '!受け取った DBD の Interface MTU が自分の MTU より大きいと、その DBD を破棄します。', '!そのため MTU が違うと ExStart / Exchange から先に進みません（Hello は通るのでネイバー表には出る）。']);
    return svg(720, y1 + 136 + noteH(5) + 6, s, 'ネイバーが Full になるまでのやり取り（ポイントツーポイント）');
  })();

  // ---------------------------------------------------------------- LSA の新旧とフラッディング
  const lsa = svg(720, 568,
    t(20, 16, 'LSA ヘッダ（20 バイト。DBD・LSR・LSAck はこのヘッダだけを運ぶ）', { size: 12, bold: true }) +
    bits(44, [
      [['LS age（秒）', 16, 'a'], ['Options', 8], ['LS type', 8, 'b']],
      [['Link State ID', 32, 'b']],
      [['Advertising Router', 32, 'b']],
      [['LS sequence number', 32, 'a']],
      [['LS checksum', 16, 'a'], ['length', 16]],
    ]) +
    t(20, 216, '青の 3 項目で「どの LSA か」が決まり、黄色の項目で「どちらが新しいか」を決めます。', { size: 11, fill: C.sub }) +
    table(20, 228, [60, 250, 370], [
      ['順番', '比べる項目', '新しいと判断する方'],
      ['1', 'LS sequence number', '大きい方（0x80000001 から始まり、作り直すたびに +1）'],
      ['2', 'LS checksum', '大きい方'],
      ['3', 'LS age が MaxAge（3600 秒）か', 'MaxAge の方（削除の通知として扱う）'],
      ['4', 'LS age の差が 15 分を超えるか', 'age が小さい方。15 分以内なら同じ LSA とみなす'],
    ], { rh: 32, size: 12, mono: [0] }) +
    table(20, 400, [230, 110, 340], [
      ['タイマ', '値', '意味'],
      ['LSRefreshTime', '30 分', '変化が無くても、作った LSA を seq +1 で出し直す'],
      ['MaxAge', '60 分', 'age がここまで来た LSA は LSDB から消す'],
      ['RxmtInterval', '5 秒', 'LSAck が返らない LSU を再送する間隔'],
    ], { rh: 30, size: 12, mono: [1], boldCol: 0 }) +
    note(20, 528, 680, ['LSU を受け取ったルータは、新しい LSA なら LSDB に入れて LSAck を返し、受け取った IF 以外へ転送します。']),
    'LSA の識別と新旧の判断');

  // ---------------------------------------------------------------- SPF
  const spf = (() => {
    const N = { R1: [100, 130], R2: [340, 50], R3: [340, 210], R4: [580, 130] };
    const tree = ['R1-R3', 'R3-R2', 'R2-R4'];
    const edges = [['R1', 'R2', 10], ['R1', 'R3', 5], ['R3', 'R2', 2], ['R2', 'R4', 10], ['R3', 'R4', 20]];
    let s = '';
    edges.forEach(([a, b, c]) => {
      const [x1, y1] = N[a], [x2, y2] = N[b], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      const on = tree.includes(a + '-' + b);
      s += wire(x1 + ux * 30, y1 + uy * 16, x2 - ux * 30, y2 - uy * 16, { c: on ? 'g' : 'k', w: on ? 3.5 : 1.8 });
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      s += a === 'R3' && b === 'R2' ? t(mx + 12, my + 4, 'コスト ' + c, { size: 12, bold: true, fill: on ? C.green : C.ink })
        : t(mx + uy * 18, my - ux * 18 + 4, 'コスト ' + c, { size: 12, bold: true, anchor: 'middle', fill: on ? C.green : C.ink });
    });
    s += NW.K.dev(N.R1[0], N.R1[1], 'router', '') + t(N.R1[0], N.R1[1] + 34, 'R1（計算する側）', { anchor: 'middle', bold: true });
    s += NW.K.dev(N.R2[0], N.R2[1], 'router', '') + t(N.R2[0] + 36, N.R2[1] + 4, 'R2', { bold: true });
    s += NW.K.dev(N.R3[0], N.R3[1], 'router', '') + t(N.R3[0] + 36, N.R3[1] + 4, 'R3', { bold: true });
    s += NW.K.dev(N.R4[0], N.R4[1], 'router', '') + t(N.R4[0], N.R4[1] + 34, 'R4', { anchor: 'middle', bold: true });
    s += t(470, 236, '緑 = 計算でできた最短経路の木', { size: 11, fill: C.green, bold: true });
    s += table(20, 262, [60, 170, 450], [
      ['手順', '確定する（最短が決まる）', '候補の表（宛先: 合計コスト・ネクストホップ）'],
      ['0', 'R1: 0', 'R2: 10（R2）、R3: 5（R3）'],
      ['1', 'R3: 5', 'R2: 5 + 2 = 7（R3）に更新、R4: 5 + 20 = 25（R3）'],
      ['2', 'R2: 7', 'R4: 7 + 10 = 17（R3）に更新'],
      ['3', 'R4: 17', '候補なし。終了'],
    ], { rh: 32, size: 12, mono: [0], hl: (i, j) => i > 0 && j === 1 ? 'g' : null });
    s += note(20, 432, 680, ['候補の中からコストが最小のものを 1 つ確定し、その先のリンクで候補を更新する、を繰り返します（ダイクストラ法）。', 'R1 から R4 へは、直接つながる R2 経由（10 + 10 = 20）ではなく、R3 → R2 → R4（17）を使います。', 'ネクストホップは R3 です。LSA が変わるたびにこの計算をやり直すので、', 'Cisco では spf の開始を遅らせるタイマ（timers throttle spf）で計算の回数を抑えます。']);
    return svg(720, 432 + noteH(4) + 6, s, 'SPF の計算（R1 から見た最短経路）');
  })();

  NW.addLearnLv({
    'rt-ospf-adj': {
      lv3: {
        lead: 'OSPF のパケットの中身と、ネイバーが Full になるまで・LSA が広がるまで・経路を計算するまでの内部の動きです。<code>debug ip ospf adj</code> やキャプチャの出力を、この順番で読めるようになることが目標です。',
        secs: [
          { h: 'パケットの種類と共通ヘッダ', fig: ospfHdr, body: `<p>OSPF は TCP / UDP を使わず、IP の上に直接載ります（プロトコル番号 89）。宛先は 224.0.0.5（全 OSPF ルータ）と 224.0.0.6（DR と BDR）で、TTL は 1 です。</p><p>再送や順番の管理は OSPF が自分で行います。LSU には LSAck、DBD には次の DBD が確認応答になります。</p>` },
          { h: 'Hello で確かめる項目', fig: hello, body: `<p>Hello は既定で 10 秒ごとに送り、DeadInterval（既定 40 秒）の間 Hello が届かなければネイバーを Down にします。</p><p>相手の Hello の Neighbor 欄に自分の Router ID が入っていれば、双方向に通信できていることが分かり、2-Way になります。</p>`, cfg: [['Hello の不一致を確かめる', ['show ip ospf interface Gi0/1', '! Timer intervals configured, Hello 10, Dead 40', 'debug ip ospf hello', '! Mismatched hello parameters from 10.0.0.2']]] },
          { h: 'DBD の交換と状態遷移', fig: dbd, body: `<p>ブロードキャストのネットワークでは、DR / BDR 以外のルータ同士は 2-Way で止まり、DBD を交換しません（DROTHER 同士）。これは正常です。</p><p>DBD はマスタが seq を進め、スレーブが同じ seq で応答する、という 1 往復ずつの交換です。片方の LSA が多いときは、DBD が何往復も続きます。</p>`, cfg: [['MTU の不一致で ExStart から進まないとき', ['show ip ospf neighbor', '! 2.2.2.2  1  EXSTART/  -  ...', 'interface Gi0/1', ' mtu 1500                ! 両端で同じ値にそろえる（根本対処）', ' ip ospf mtu-ignore      ! 比べない設定（一時しのぎ）']]] },
          { h: 'LSA の新旧とフラッディング', fig: lsa, body: `<p>同じ LSA が複数の経路から届いても、ヘッダの値で新旧を比べて、新しいものだけを LSDB に入れて転送します。古いものは捨てるので、フラッディングがループしません。</p><p>ルータが LSA を消したいときは、age を MaxAge にした LSA を流します。</p>` },
          { h: 'SPF の計算', fig: spf, body: `<p>全ルータが同じ LSDB を持ち、それぞれが自分を根にして最短経路の木を計算します。計算の結果からネクストホップを決め、ルーティングテーブルに入れます。</p><p>エリアの外の経路（Type 3・5 の LSA）は、この木の計算の後で、ABR・ASBR までのコストを足して求めます。</p>` },
        ],
      },
    },
  });
  // ================================================================ BGP ピア
  const bgpHdr = svg(720, 420,
    t(20, 16, 'BGP の共通ヘッダ（19 バイト）', { size: 12, bold: true }) +
    bits(44, [
      [['Marker（16 バイト、すべて 1）', 32]],
      [['…', 32]],
      [['…', 32]],
      [['…', 32]],
      [['Length（ヘッダを含む全長）', 16], ['Type', 8, 'b'], ['本体 …', 8, 'w']],
    ]) +
    table(20, 214, [60, 170, 450], [
      ['Type', '名前', '役割'],
      ['1', 'OPEN', 'TCP がつながった直後に 1 回だけ送り、AS 番号・Hold Time・機能を伝える'],
      ['2', 'UPDATE', '経路の広告と取り消し'],
      ['3', 'NOTIFICATION', 'エラーを伝えて、セッションを切る'],
      ['4', 'KEEPALIVE', 'UPDATE が無い間もセッションを維持する（ヘッダだけの 19 バイト）'],
      ['5', 'ROUTE-REFRESH', '相手に経路の再送を要求する（clear ip bgp soft in で使う）'],
    ], { rh: 32, size: 12, mono: [0], boldCol: 1 }),
    'BGP メッセージの形式と種類');

  const bgpOpen = svg(720, 420,
    t(20, 16, 'OPEN の本体', { size: 12, bold: true }) +
    bits(44, [
      [['Version = 4', 8], ['My AS（2 バイト）', 16, 'a'], ['Hold Time', 8, 'a']],
      [['Hold Time（続き）', 8, 'a'], ['BGP Identifier（Router ID）', 24, 'b']],
      [['BGP Identifier（続き）', 8, 'b'], ['Opt Parm Len', 8], ['Optional Parameters（ケーパビリティ）…', 16, 'g']],
    ]) +
    table(20, 150, [170, 510], [
      ['項目', '中身と決まり方'],
      ['My AS', ['neighbor remote-as と違うと NOTIFICATION（Bad Peer AS）で切る。', '4 バイト AS は My AS に 23456 を入れ、ケーパビリティで本当の値を送る']],
      ['Hold Time', ['両者の小さい方を使う（Cisco の既定 180 秒）。KEEPALIVE はその 1/3', '（60 秒）ごと。0 は「KEEPALIVE を使わない」、1・2 秒は不正']],
      ['BGP Identifier', ['Router ID。同じ値だと NOTIFICATION で切る。', 'TCP が両方向から同時につながったときは、ID の大きい側が張った接続を残す']],
      ['ケーパビリティ', ['1 = マルチプロトコル（IPv6・VPNv4 など）、2 = ROUTE-REFRESH、', '65 = 4 バイト AS。両方が送ったものだけが使える']],
    ], { rh: 50, size: 12, boldCol: 0, hl: (i) => i === 2 ? 'a' : null }),
    'OPEN で決まること');

  const bgpFsm = (() => {
    const A = [['R1（AS 65001）', 170], ['R2（AS 65002）', 470]];
    const msgs = [
      ['R1（AS 65001）', 'R1（AS 65001）', 'Idle → Connect（TCP 179 番へ接続を試みる）', 'k'],
      ['R1（AS 65001）', 'R2（AS 65002）', 'TCP SYN（宛先ポート 179）', 'k'],
      ['R2（AS 65002）', 'R1（AS 65001）', 'TCP SYN/ACK', 'k'],
      ['R1（AS 65001）', 'R2（AS 65002）', 'TCP ACK', 'k'],
      ['R1（AS 65001）', 'R2（AS 65002）', 'OPEN（AS 65001、Hold 180、ID 1.1.1.1）', 'a'],
      ['R1（AS 65001）', 'R1（AS 65001）', '→ OpenSent', 'a'],
      ['R2（AS 65002）', 'R1（AS 65001）', 'OPEN（AS 65002、Hold 90、ID 2.2.2.2）', 'a'],
      ['R1（AS 65001）', 'R1（AS 65001）', '→ OpenConfirm（Hold は小さい方の 90 秒）', 'a'],
      ['R1（AS 65001）', 'R2（AS 65002）', 'KEEPALIVE', 'b'],
      ['R2（AS 65002）', 'R1（AS 65001）', 'KEEPALIVE', 'b'],
      ['R1（AS 65001）', 'R1（AS 65001）', '→ Established（UPDATE を交換し始める）', 'g'],
      ['R2（AS 65002）', 'R1（AS 65001）', 'UPDATE（経路）', 'g'],
    ];
    let s = seq(A, msgs, { y: 4, gap: 30 });
    const y1 = 4 + 30 + msgs.length * 30 + 22;
    s += table(20, y1, [190, 490], [
      ['止まっている状態', '考えられる原因'],
      ['Idle', ['相手への経路が無い、neighbor shutdown、最大経路数を超えて止まった', '（Idle (PfxCt)）、NOTIFICATION を受けた直後']],
      ['Active', ['TCP がつながらない。ACL・FW で 179 番が止まっている、', '相手の neighbor の宛先と送信元（update-source）が合っていない']],
      ['OpenSent / OpenConfirm', ['OPEN の中身が合わない（AS 番号・Router ID・認証）。', 'NOTIFICATION で切られて Idle に戻り、Active との間を繰り返す']],
    ], { rh: 50, size: 12, boldCol: 0 });
    s += note(20, y1 + 214, 680, ['「Active」は動いているという意味ではなく、TCP の接続を待ち受けている（張れていない）状態です。', 'show ip bgp summary の State/PfxRcd 欄に数字が出ていれば Established です。']);
    return svg(720, y1 + 214 + noteH(2) + 6, s, 'セッションができるまでのやり取りと状態');
  })();

  const bgpNotif = svg(720, 412,
    table(20, 6, [60, 200, 420], [
      ['コード', '名前', '主なサブコードと、よくある原因'],
      ['1', 'Message Header Error', 'ヘッダの長さ・種類の誤り（実装の不具合）'],
      ['2', 'OPEN Message Error', ['2 = Bad Peer AS（remote-as の誤り）、', '3 = Bad BGP Identifier、6 = Hold Time が不正']],
      ['3', 'UPDATE Message Error', ['属性の形式誤り。属性を正しく解釈できない', '機器が経路を受けたとき']],
      ['4', 'Hold Timer Expired', ['Hold Time の間 KEEPALIVE も UPDATE も届かない', '（回線断・CPU の高負荷・MTU の不一致）']],
      ['5', 'Finite State Machine Error', '状態に合わないメッセージを受けた'],
      ['6', 'Cease', ['1 = 最大経路数を超えた、2 = 管理者による停止、', '4 = 管理者によるリセット']],
    ], { rh: 46, size: 12, mono: [0], boldCol: 1, hl: (i) => i === 4 ? 'r' : null }) +
    note(20, 338, 680, ['ログには「%BGP-3-NOTIFICATION: received from neighbor 10.0.0.2 4/0 (hold time expired)」のように', 'コード/サブコードで出ます。sent（自分が送った）か received（相手から受けた）かで、', 'どちら側の判断で切れたかが分かります。']),
    'NOTIFICATION のコード');

  const bgpUpd = svg(720, 470,
    pkt(20, 30, [['Withdrawn Len', 110, 'r'], ['Withdrawn Routes（取り消す経路）', 200, 'r'], ['Attr Len', 80, 'a'], ['Path Attributes', 130, 'a'], ['NLRI（広告する経路）', 160, 'g']], { size: 11 }) +
    t(20, 18, 'UPDATE の本体（取り消しと広告を 1 つのメッセージで運ぶ）', { size: 12, bold: true }) +
    t(20, 86, 'NLRI の経路はすべて、同じ Path Attributes を持つ。属性が違う経路は別の UPDATE で送る。', { size: 11, fill: C.sub }) +
    table(20, 104, [200, 250, 230], [
      ['属性の分類', '属性（型番号）', '意味'],
      [['周知・必須', '（全実装が理解し、必ず付ける）'], ['ORIGIN（1）・AS_PATH（2）・', 'NEXT_HOP（3）'], ['欠けていると UPDATE Message Error', '（NEXT_HOP は IPv4 の経路で必須）']],
      [['周知・任意', '（全実装が理解する）'], ['LOCAL_PREF（5）・', 'ATOMIC_AGGREGATE（6）'], ['LOCAL_PREF は', 'iBGP の中だけで渡す']],
      ['オプション・伝搬する', ['AGGREGATOR（7）・', 'COMMUNITY（8）'], ['理解しない機器も、そのまま', '次へ渡す（Partial ビットを立てる）']],
      ['オプション・伝搬しない', 'MED（4）', ['隣の AS には渡すが、', 'その AS から先へは渡さない']],
    ], { rh: 50, size: 12, boldCol: 0 }) +
    note(20, 370, 680, ['iBGP で受けた経路は、ほかの iBGP ピアへ広告しません（AS 内のループ防止）。そのため iBGP は', 'フルメッシュかルートリフレクタが必要です。eBGP で受けた経路を iBGP へ渡すとき、NEXT_HOP は', '書き換わらないので、受け取る側が隣の AS のアドレスへの経路を持っていないと使えません（next-hop-self で対処）。']),
    'UPDATE の構成と経路属性');

  // ================================================================ BGP ベストパス
  const bestpath = svg(720, 530,
    t(20, 16, '前提: NEXT_HOP に到達できない経路は、比べる前に候補から外れる', { size: 12, bold: true, fill: C.red }) +
    table(20, 28, [40, 220, 100, 320], [
      ['順', '比べる項目', '選ぶ方', '補足'],
      ['1', 'Weight（Cisco 独自）', '大きい方', ['そのルータの中だけで使う。', '既定 0、自分で作った経路は 32768']],
      ['2', 'LOCAL_PREF', '大きい方', 'AS の中で共有。既定 100。出口の選択に使う'],
      ['3', '自分で作った経路か', '自分で作った方', 'network・redistribute・aggregate-address'],
      ['4', 'AS_PATH の長さ', '短い方', 'プリペンドで長くして、入ってくる通信を寄せる'],
      ['5', 'ORIGIN', 'IGP < EGP < ?', 'i（network）が ?（redistribute）より優先'],
      ['6', 'MED', '小さい方', '既定では、同じ隣接 AS から来た経路の間だけで比べる'],
      ['7', 'eBGP か iBGP か', 'eBGP', ''],
      ['8', 'NEXT_HOP までの IGP メトリック', '小さい方', 'ホットポテト（近い出口から出す）'],
      ['9', 'eBGP で受けた時刻', '古い方', '経路のフラップで出口が変わらないように'],
      ['10', 'Router ID', '小さい方', 'RR 経由なら ORIGINATOR_ID を使う'],
      ['11', 'ネイバーのアドレス', '小さい方', ''],
    ], { rh: 35, size: 12, mono: [0], boldCol: 1, hl: (i) => i === 2 || i === 4 ? 'b' : null }) +
    note(20, 456, 680, ['上から順に比べ、差がついた所で決まります。下の項目は、上の項目がすべて同じときだけ使われます。', '設計で使うのは主に 2（出ていく通信を LOCAL_PREF で決める）と 4（入ってくる通信を AS_PATH で寄せる）です。', 'show ip bgp 10.0.0.0/8 の出力の最後の行に、選ばれた経路と理由（best #1 など）が出ます。']),
    'ベストパスの選び方（Cisco IOS の順番）');

  NW.addLearnLv({
    'rt-bgp-peer': {
      lv3: {
        lead: 'BGP のメッセージの形式、TCP のセッションができるまでの状態遷移、OPEN で決まること、セッションを切るときの NOTIFICATION、UPDATE が運ぶ経路属性です。<code>show ip bgp neighbors</code> とログの読み方の根拠になります。',
        secs: [
          { h: 'メッセージの種類とヘッダ', fig: bgpHdr, body: `<p>BGP は TCP の 179 番を使います。経路の再送や順番は TCP に任せるので、OSPF のような Ack のメッセージはありません。</p><p>変化が無い間は UPDATE を送らず、KEEPALIVE だけでセッションを保ちます（定期的に全経路を送り直さない）。</p>` },
          { h: 'OPEN で決まること', fig: bgpOpen, body: `<p>OPEN の内容が合わないと、相手は NOTIFICATION を返してセッションを切ります。ケーパビリティは、両方が送ったものだけが使えるので、片方だけ IPv6 の address-family を有効にしても、IPv6 の経路は交換されません。</p>` },
          { h: 'セッションの状態遷移', fig: bgpFsm, body: `<p>セッションが Established にならないときは、止まっている状態から、TCP の問題か、OPEN の中身の問題かを切り分けます。</p>`, cfg: [['TCP の接続元を Loopback にそろえる（iBGP）', ['router bgp 65001', ' neighbor 2.2.2.2 remote-as 65001', ' neighbor 2.2.2.2 update-source Loopback0']]] },
          { h: 'NOTIFICATION のコード', fig: bgpNotif, body: `<p>BGP はエラーを見つけると、NOTIFICATION を送ってから TCP を切ります。ログのコード/サブコードを見れば、原因の種類がすぐに分かります。</p>` },
          { h: 'UPDATE と経路属性', fig: bgpUpd, body: `<p>UPDATE は「この属性を持つ、この経路」を運ぶメッセージです。属性は理解する範囲と伝搬するかどうかで 4 つに分かれ、オプションの属性は対応していない機器でも扱いが決まっています。</p>` },
        ],
      },
    },
    'rt-bgp-policy': {
      lv3: {
        lead: 'BGP が同じ宛先の複数の経路から 1 つを選ぶ順番（ベストパス）です。ポリシーで変える属性が、この順番のどこで効くかを押さえます。',
        secs: [
          { h: 'ベストパスの順番', fig: bestpath, body: `<p>ベストパスに選ばれた経路だけがルーティングテーブルに入り、ほかのピアに広告されます（maximum-paths を設定しない限り 1 本）。</p><p>MED は隣接 AS が違う経路の間では比べません。比べるには <code>bgp always-compare-med</code> が必要です。</p>`, cfg: [['経路を選んだ理由を見る', ['show ip bgp 203.0.113.0/24', '!  Paths: (2 available, best #1, table default)', '!  65010 65020, (received & used)', '!    Origin IGP, localpref 200, valid, external, best']]] },
        ],
      },
    },
  });

})();
