// 基本タブの先頭に置く「〇〇とは」の導入: 基礎・物理層・L2
// 用語は使う前に「何か」を図で示し、値は「どの機器の、どのコマンドの、どこに出るか」を示す
(function () {
  const { svg, t, box, wire, side, dev, pkt, table, panels, ok, ng, C } = NW.K;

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
    s += fr(40, P.ys[1] + 42, true) + ng(600, P.ys[1] + 64) + t(618, P.ys[1] + 62, '廃棄', { size: 11.5, fill: C.red });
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
    'l1-media': [{ h: 'リンクを作る部品', fig: linkParts, body: `<p>ポート同士をつなぐリンクは、光ならポート・光モジュール（SFP や QSFP）・コネクタ（LC）・ファイバでできています。光モジュールは、スイッチの電気信号を光に変えて送り、受けた光を電気信号に戻す部品です。</p>
      <p>ファイバは送信用と受信用の 2 心で 1 組です。A の送信が B の受信につながるように、途中で送信と受信が入れ替わります。</p>
      <p>UTP（LAN ケーブル）なら、ポートに直接 RJ45 のコネクタを挿します。部品の写真は <a href="#/parts">部品の図解</a> にあります。</p>
      <p>リンクが上がらないときや光が弱いときは、この部品を順に確かめます。両端の光モジュールの規格がそろっているか、ファイバの種類（シングルモード・マルチモード）が合っているか、送信と受信が入れ替わってつながっているか、コネクタの端面が汚れていないかです。</p>` }],
    'l1-counters': [{ h: 'インターフェースのカウンタとは', parts: [
      { fig: cntWhere, body: `<p>リンクが遅い・通信が途切れるといった問い合わせを受けたとき、ポートで何が起きているかを数字で確かめる手段がカウンタです。どのポートの、どちら向きで、何が起きているかを絞り込めます。</p>
        <p>カウンタは、ポートが受信したフレーム（input）と送信したフレーム（output）を、ポートごと・方向ごとに数えた値です。数は機器の起動時（または <code>clear counters</code> の実行時）から積み上がります。</p>
        <p>リンクの片側の送信は、もう片側の受信です。A から B へのフレームに誤りが起きると、増えるのは SW-B の input 側のカウンタです。</p>
        <p>値は、そのポートを持つ機器で <code>show interfaces Gi1/0/5</code> を実行して見ます（読みどころは次の節）。監視サーバは同じ値を SNMP で定期的に取得しています。</p>` },
      { fig: crcWhat, body: `<p>CRC エラーは、受信したフレームの FCS（Frame Check Sequence）が、受信側で計算した値と一致しなかった数です。送信側はフレームの中身から CRC という計算方法で 4 バイトの値を求めて末尾に付け、受信側は同じ計算をして比べます。</p>
        <p>一致しないフレームは、どこかのビットが伝送中に変わっています。受信側はそのフレームを廃棄し、CRC（input errors にも含まれる）を 1 増やします。</p>` },
    ] }],
    'l2-arp': [{ h: 'MAC アドレスと ARP とは', fig: macWhat, body: `<p>同じネットワークの中では、フレームの宛先は MAC アドレスで指定します。スイッチは宛先 MAC を見て、どのポートに出すかを決めます。</p>
      <p>PC はアプリや DNS から宛先の IP アドレスを知りますが、それだけではフレームを作れません。ARP で「この IP アドレスの MAC アドレスは何か」を問い合わせ、答えを ARP テーブルに入れてから送ります。ARP の応答が返ってこなければ、PC はフレームを作れず、ping は「要求がタイムアウト」になります。</p>
      <p>ARP テーブルは「IP アドレス → MAC アドレス」の対応で、PC とルータが持ちます。MAC アドレステーブルは「MAC アドレス → 出すポート」の対応で、スイッチが持ちます。どちらも図の下のコマンドで中身を見られます。</p>
      <p>この 2 つの表をたどると、IP アドレスしか分からない端末が、どのスイッチのどのポートにつながっているかを探せます（この先の節）。</p>` }],
  });
})();
