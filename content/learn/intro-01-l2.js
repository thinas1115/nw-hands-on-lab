// 基本タブの先頭に置く「〇〇とは」の導入: 基礎・物理層・L2
// 用語は使う前に「何か」を図で示し、値は「どの機器の、どのコマンドの、どこに出るか」を示す
(function () {
  const { svg, t, box, wire, arrow, side, dev, pkt, table, panels, ok, ng, C } = NW.K;

  // ================================================================ base-model: OSI 参照モデルとは
  const osiRoles = (() => {
    const rows = [
      ['7 アプリケーション', 'アプリが通信で使う機能を提供する', '例: HTTP で Web ページを要求する'],
      ['6 プレゼンテーション', 'データの表し方を両端でそろえる', '例: 文字コード、圧縮、暗号化'],
      ['5 セッション', 'アプリ同士のやり取りの進め方を管理する', '例: やり取りの開始、同期、終了'],
      ['4 トランスポート', '相手の機器の中の、目的のアプリまで届ける', '例: TCP のポート番号 443、届かない分の再送'],
      ['3 ネットワーク', '別のネットワークにある相手の機器まで届ける', '例: IP アドレスで経路を選ぶ'],
      ['2 データリンク', '同じネットワークの中で、次の機器まで届ける', '例: Ethernet の MAC アドレス'],
      ['1 物理', '0 と 1 を電気信号・光・電波にして送る', '例: LAN ケーブル、光ファイバ'],
    ];
    const Y = 44, H = 42, G = 8, end = Y + 7 * (H + G) - G;
    let s = t(118, 14, 'PC（送信側）', { bold: true, anchor: 'middle' }) + t(602, 14, 'Web サーバ（受信側）', { bold: true, anchor: 'middle' }) + t(360, 14, '各層の担当', { bold: true, anchor: 'middle' });
    rows.forEach(([n, role, ex], i) => {
      const y = Y + i * (H + G), c = 'L' + (7 - i);
      s += box(44, y, 148, H, n, { c, bold: true }) + box(528, y, 148, H, n, { c, bold: true });
      s += t(360, y + 17, role, { size: 12, bold: true, anchor: 'middle' }) + t(360, y + 35, ex, { size: 11.5, anchor: 'middle', fill: C.sub });
    });
    s += arrow(26, Y, 26, end, { c: 'k', w: 2 }) + arrow(694, end, 694, Y, { c: 'k', w: 2 });
    s += arrow(118, end, 602, end, { c: 'k', w: 2, via: [[118, end + 26], [602, end + 26]] });
    s += t(360, end + 18, 'ケーブル・光ファイバ・電波', { size: 11.5, anchor: 'middle' });
    s += t(20, end + 58, ['送信側は上の層から下の層へ順に渡し、受信側は下の層から上の層へ順に渡す', '同じ番号の層同士は、同じ決まり（プロトコル）に従って処理する'], { size: 12, lh: 21 });
    return svg(720, end + 92, s, 'Web ページを開くときの、7 つの層の担当');
  })();

  const osiSwap = (() => {
    const P = panels(2, { dir: 'v', h: 124, heads: ['有線 LAN でつないでいるとき', '無線 LAN に変えたとき'] });
    let s = P.s;
    const row = (y, L2, L1, a, b) => {
      [['L7', 'HTTP'], ['L4', 'TCP'], ['L3', 'IP'], ['L2', L2], ['L1', L1]].forEach(([c, n], i) => { const x = 40 + i * 130; s += t(x + 60, y + 48, c, { size: 11.5, bold: true, anchor: 'middle', fill: C.sub }) + box(x, y + 54, 120, 32, n, { c, bold: true }); });
      const br = (x1, x2, str) => { s += `<path d="M${x1},${y + 92} v6 H${x2} v-6" fill="none" stroke="${C.gray}"/>` + t((x1 + x2) / 2, y + 114, str, { size: 11.5, anchor: 'middle' }); };
      br(40, 420, a); br(430, 680, b);
    };
    row(P.ys[0], 'Ethernet', 'LAN ケーブル', 'アプリと IP の部分', '隣の機器までの部分');
    row(P.ys[1], '無線 LAN', '電波', '変更なし。同じブラウザで同じページが開く', 'この 2 つの層だけを取り替える');
    const y = P.ys[1] + P.h + 24;
    s += t(20, y, 'L5・L6 は省略。つなぎ直しで PC の IP アドレスの値が変わることはあるが、IP というプロトコルは同じ', { size: 12 });
    return svg(720, y + 12, s, '有線 LAN から無線 LAN に変えたときに、取り替わる層');
  })();

  NW.addLearnIntro({
    'base-model': [{ h: 'OSI 参照モデルとは', parts: [
      { fig: osiRoles, memo: 'base-model:9', body: {
        need: '離れた機器のアプリ同士が通信するには、信号の送り方、隣の機器への渡し方、宛先までの経路、データの形式など、多くの決まりが必要です。1 つにまとめると、作るのも、故障した所を探すのも難しくなります。',
        what: 'OSI 参照モデルは、通信に必要な働きを 7 つの層に分け、各層の担当を決めた枠組みです。下の層は、すぐ上の層のために働きます。たとえば L3 は「宛先の機器まで届ける」ことを担当し、L4 はそれを使って「目的のアプリまで届ける」ことを担当します。',
        result: '通信の話を「どの層のことか」で分けられます。ケーブルの断線は L1、経路の誤りは L3、ポート番号の拒否は L4 の問題です。OSI 参照モデルは整理のための枠組みで、機器に設定するプロトコルの名前ではありません。',
        check: '「L2」「L3」「レイヤ 3」という言葉が出てきたら、この図の番号の層を指しています。L は Layer（層）の頭文字です。',
      } },
      { h: '層に分ける理由', fig: osiSwap, memo: 'base-model:10', body: {
        need: '層に分かれていないと、LAN ケーブルを無線に変えるだけで、ブラウザや Web サーバも作り直すことになります。',
        what: '各層は、下の層が何を使って届けるかを知らずに動くように分けてあります。隣の層との受け渡しの形が同じなら、1 つの層の中身だけを取り替えられます。',
        result: '有線を無線に変えても、取り替わるのは L1 と L2 だけです。HTTP・TCP・IP はそのまま使えます。障害のときも、正常な層と異常な層を分けて調べられます。',
        check: '有線では開くページが無線で開かないなら、違いのある L1・L2（電波、無線 LAN の接続）と、つなぎ直しで変わる IP アドレスの設定から調べます。',
      } },
    ] }],
  });
  NW.learn['base-model'].thumb = osiRoles;

  // ================================================================ l1-media: リンクを作る部品
  const linkParts = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 136, heads: ['光ファイバでつなぐ場合', 'UTP（LAN ケーブル）でつなぐ場合（100m まで）'] });
    let s = P.s;
    // 光
    let y = P.ys[0] + 62;
    s += box(40, y - 26, 110, 52, ['スイッチ A', 'のポート'], { c: 'w', bold: true });
    s += box(150, y - 16, 70, 32, 'SFP', { c: 'k', bold: true });
    s += box(570, y - 26, 110, 52, ['スイッチ B', 'のポート'], { c: 'w', bold: true });
    s += box(500, y - 16, 70, 32, 'SFP', { c: 'k', bold: true });
    s += box(220, y - 16, 22, 32, null, { c: 'w' }) + box(478, y - 16, 22, 32, null, { c: 'w' });
    s += wire(242, y - 8, 478, y - 8, { c: 'k', w: 2.5 }) + wire(242, y + 8, 478, y + 8, { c: 'k', w: 2.5 });
    s += t(360, y - 16, 'ファイバ（送信用と受信用の 2 心）', { size: 11.5, anchor: 'middle' });
    s += t(40, y + 50, 'SFP', { size: 11.5, bold: true }) + t(76, y + 50, '光モジュール（電気信号 ⇔ 光）', { size: 11.5 });
    s += box(380, y + 38, 14, 16, null, { c: 'w' }) + t(402, y + 50, 'LC', { size: 11.5, bold: true }) + t(426, y + 50, 'ファイバのコネクタ', { size: 11.5 });
    // UTP
    y = P.ys[1] + 62;
    s += box(40, y - 26, 110, 52, ['スイッチ A', 'のポート'], { c: 'w', bold: true }) + box(570, y - 26, 110, 52, ['スイッチ B', 'のポート'], { c: 'w', bold: true });
    s += box(150, y - 12, 30, 24, null, { c: 'w' }) + box(540, y - 12, 30, 24, null, { c: 'w' });
    s += wire(180, y, 540, y, { c: 'k', w: 3 });
    s += t(360, y - 10, 'UTP ケーブル（8 心、カテゴリ 5e / 6 / 6A）', { size: 11.5, anchor: 'middle' });
    s += t(165, y + 40, 'RJ45', { size: 11.5, anchor: 'middle', bold: true, fill: C.green }) + t(555, y + 40, 'RJ45', { size: 11.5, anchor: 'middle', bold: true, fill: C.green });
    s += t(360, y + 40, 'モジュールは不要（ポートが電気信号をそのまま送る）', { size: 11, anchor: 'middle', fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, 'リンクを作る部品');
  })();

  // ================================================================ l1-counters: カウンタとは / CRC とは
  const cntWhere = (() => {
    let s = '';
    s += dev(90, 60, 'switch', 'SW-A', { sub: 'Gi1/0/1' }) + dev(630, 60, 'switch', 'SW-B', { sub: 'Gi1/0/5' });
    s += wire(126, 60, 594, 60, { w: 2 });
    s += side(126, 60, 594, 60, { off: -14, c: 'b', w: 2.2 });
    s += t(360, 36, '① A → B のフレーム: SW-A の output と SW-B の input で数える', { size: 11.5, anchor: 'middle', fill: C.blue, bold: true });
    s += side(594, 60, 126, 60, { off: -14, c: 'k', w: 2.2 });
    s += t(360, 102, '② B → A のフレーム: SW-B の output と SW-A の input で数える', { size: 11.5, anchor: 'middle', fill: C.sub, bold: true });
    const tb = (x, name, hi) => t(x, 136, name, { size: 12, bold: true }) + table(x, 146, [90, 230], [
      ['方向', 'カウンタ（出力の表記）'],
      ['input', ['packets input', 'input errors / CRC / runts']],
      ['output', ['packets output', 'output errors / output drops']],
    ], { rh: 44, size: 11.5, boldCol: 0, mono: [1], hl: (i) => i ? hi[i - 1] : null });
    s += tb(20, 'SW-A の Gi1/0/1 のカウンタ', [null, 'b']);
    s += tb(380, 'SW-B の Gi1/0/5 のカウンタ', ['b', null]);
    return svg(720, 290, s, 'カウンタはどこで数えているか');
  })();

  const crcWhat = (() => {
    let s = '';
    const fr = (x, y, bad) => pkt(x, y, [['宛先 MAC', 90, 'w'], ['送信元 MAC', 100, 'w'], ['タイプ', 60, 'w'], [bad ? 'データ（1 ビット反転）' : 'データ', 220, bad ? 'r' : 'w'], ['FCS', 60, 'k']], { size: 11.5 });
    s += t(20, 20, '送信側: フレームの中身から計算した値（FCS、4 バイト）を末尾に付けて送る', { size: 12, bold: true });
    s += fr(40, 32, false);
    s += t(610, 52, '→ 伝送路へ', { size: 11, fill: C.sub });
    const P = panels(2, { dir: 'v', arrow: false, y: 86, h: 112, heads: ['① 伝送路で誤りが起きなかった', '② 伝送中にビットが反転した（ケーブル・光の劣化、デュプレックス不一致など）'], tones: ['g', 'r'] });
    s += P.s;
    s += fr(40, P.ys[0] + 42, false) + ok(600, P.ys[0] + 64) + t(618, P.ys[0] + 62, '受け取る', { size: 11.5, fill: C.green });
    s += t(40, P.ys[0] + 98, '受信側が同じ計算をした値と FCS が一致する', { size: 11.5, fill: C.sub });
    s += fr(40, P.ys[1] + 42, true) + ng(600, P.ys[1] + 64) + t(618, P.ys[1] + 62, '破棄', { size: 11.5, fill: C.red });
    s += t(40, P.ys[1] + 98, '計算した値と FCS が一致しない → 受信側の CRC（input errors）が 1 増える', { size: 11.5, fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, 'CRC エラーとは');
  })();

  // ================================================================ l2-arp: MAC アドレスと ARP とは
  const macWhat = (() => {
    let s = '';
    s += t(20, 20, 'PC が送るフレーム（L2 のヘッダの中に L3 のパケットが入る）', { size: 12, bold: true });
    s += pkt(30, 32, [['宛先 MAC', 100, 'k'], ['送信元 MAC', 100, 'k'], ['宛先 IP', 100, 'w'], ['送信元 IP', 100, 'w'], ['データ', 200, 'w'], ['FCS', 60, 'w']], { size: 11.5 });
    s += t(130, 80, 'スイッチはここを見て転送する', { size: 11.5, anchor: 'middle' }) + t(330, 80, 'ルータはここを見て転送する', { size: 11.5, anchor: 'middle' });
    s += t(20, 114, 'MAC アドレス: NIC ごとに付いた 48 ビットの値（例 aaaa.bbbb.0001）。同じネットワークの中で相手を指定する', { size: 11.5 });
    s += t(20, 134, 'IP アドレス: ネットワークをまたいで相手を指定する値。PC は宛先 IP は分かっていても、宛先 MAC を調べないと送れない', { size: 11.5 });
    const T = (x, title, cmd, rows, c) => box(x, 156, 330, 160, null, { c: 'w' }) + t(x + 12, 178, title, { size: 12, bold: true })
      + t(x + 12, 196, cmd, { size: 11, mono: true, fill: C.sub }) + table(x + 12, 206, [150, 156], rows, { rh: 30, size: 11.5, mono: [0, 1] });
    s += T(20, 'ARP テーブル（PC・ルータが持つ）', 'arp -a / show ip arp', [['IP アドレス', 'MAC アドレス'], ['10.1.1.1', 'gggg.gggg.0001'], ['10.1.1.20', 'bbbb.bbbb.0001']], 'b');
    s += T(370, 'MAC アドレステーブル（スイッチが持つ）', 'show mac address-table', [['MAC アドレス', 'ポート'], ['gggg.gggg.0001', 'Gi1/0/24'], ['bbbb.bbbb.0001', 'Gi1/0/2']], 'g');
    return svg(720, 326, s, 'MAC アドレスと ARP');
  })();

  NW.addLearnIntro({
    'l1-media': [{ h: 'リンクを作る部品', fig: linkParts, body: {
      need: 'リンクが上がらない・光が弱いといった障害は、ポートとポートの間にある部品のどれかが原因です。どんな部品でできているかを知らないと、どこを確かめればよいかが分かりません。',
      what: '光のリンクは、ポート・光モジュール（SFP や QSFP）・コネクタ（LC）・ファイバでできています。光モジュールはスイッチの電気信号を光に変えて送り、受けた光を電気信号に戻します。ファイバは送信用と受信用の 2 心で 1 組で、A の送信が B の受信につながるように途中で入れ替わります。UTP（LAN ケーブル）なら、ポートに直接 RJ45 のコネクタを挿します。部品の写真は <a href="#/parts">部品の図解</a> にあります。',
      result: '両端の光モジュールの規格、ファイバの種類（シングルモード・マルチモード）、送信と受信の向き、コネクタの端面の汚れのどれか 1 つでも合わないと、リンクは上がらないか、エラーが出ます。',
      check: '<code>show interfaces transceiver</code> で両端の送信・受信の光パワーを、<code>show inventory</code> で挿さっている光モジュールの型番を見ます。',
    } }],
    'l1-counters': [{ h: 'IF のカウンタとは', parts: [
      { fig: cntWhere, body: {
        need: 'リンクが遅い・通信が途切れるといった問い合わせを受けたとき、ポートで何が起きているかを数字で確かめる手段が要ります。',
        what: 'IF（インターフェース）は、ポートなど通信の出入口のことです。カウンタは、ポートが受信したフレーム（input）と送信したフレーム（output）を、ポートごと・方向ごとに数えた値です。数は機器の起動時（または <code>clear counters</code> の実行時）から積み上がります。',
        result: 'リンクの片側の送信は、もう片側の受信です。A から B へのフレームに誤りが起きると、増えるのは SW-B の input 側のカウンタなので、どのポートの、どちら向きで問題が起きているかを絞り込めます。',
        check: 'そのポートを持つ機器で <code>show interfaces Gi1/0/5</code> を実行して見ます（読みどころは次の節）。監視サーバは同じ値を SNMP で定期的に取得しています。',
      } },
      { fig: crcWhat, body: {
        need: 'ケーブルや光の劣化があると、フレームのビットが伝送中に変わります。変わったフレームをそのまま受け取ると、壊れたデータが上の層に渡ってしまいます。',
        what: '送信側はフレームの中身から CRC という計算方法で 4 バイトの値（FCS、Frame Check Sequence）を求めて末尾に付け、受信側は同じ計算をして比べます。',
        result: '一致しないフレームは受信側で破棄され、CRC エラー（input errors にも含まれる）が 1 増えます。破棄されたフレームは TCP の再送になるので、利用者には「遅い」と見えます。',
        check: '受信した側の機器で <code>show interfaces</code> の「input errors, ... CRC」の行を見ます。',
      } },
    ] }],
    'l2-arp': [{ h: 'MAC アドレスと ARP とは', fig: macWhat, body: {
      need: 'PC はアプリや DNS から宛先の IP アドレスを知りますが、同じネットワークの中では、フレームの宛先は MAC アドレスで指定します。宛先の MAC アドレスが分からないと、フレームを作れません。',
      what: 'ARP は「この IP アドレスの MAC アドレスは何か」をブロードキャストで問い合わせ、答えを ARP テーブル（IP アドレス → MAC アドレス）に入れる仕組みです。ARP テーブルは PC とルータが持ちます。スイッチは受けたフレームの送信元 MAC とポートを MAC アドレステーブル（MAC アドレス → 出すポート）に記録し、宛先 MAC を見て出すポートを決めます。',
      result: 'ARP の応答が返ってこなければ、PC はフレームを作れず、ping は「要求がタイムアウト」になります。また 2 つの表をたどると、IP アドレスしか分からない端末が、どのスイッチのどのポートにつながっているかを探せます（この先の節）。',
      check: 'ルータや L3 スイッチで <code>show ip arp</code>、スイッチで <code>show mac address-table</code>、PC で <code>arp -a</code> を実行して見ます。',
    } }],
  });
})();
