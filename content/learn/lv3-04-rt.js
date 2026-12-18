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
})();
