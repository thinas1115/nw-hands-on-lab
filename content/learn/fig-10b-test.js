// 試験観点（test-coverage）を深める: NW 構築の試験の工程と試験の分類（出典つき）、試験観点表の記入例、
// 試験項目 1 行の書き方とエビデンス。docs/research/design/test-coverage.md の「図にする動作」6〜8
// 試験の分類と工程の名前は、下の SRC の資料にあるものだけを使う。記入例（機器・コマンド・値）はこの教材の構成に合わせた例で、出典はない
(function () {
  const { svg, t, box, wire, arrow, dev, term, termH, termAt, termMark, table, panels, note, noteH, wrap, zone, esc, C } = NW.K;
  // 折り返し。先頭 * の太字の行は、折り返した後の行も太字のままにする
  const wrapLines = (lines, w) => lines.flatMap(l => { const b = l.startsWith('*'); return [].concat(wrap(b ? l.slice(1) : l, w)).map(y => b ? '*' + y : y); });
  const L = NW.learn['test-coverage'];
  if (!L) { console.warn('test-coverage の教材がありません'); return; }

  // 出典（記号 → 資料）
  const SRC = [
    ['書籍', 'みやたひろし『インフラ/ネットワークエンジニアのためのネットワーク「動作試験」入門』SB クリエイティブ（章・節の見出し）', 'https://www.sbcr.jp/product/4815609207/'],
    ['Qiita', 'ネットワーク～単体試験・結合試験～', 'https://qiita.com/m-yoshimura/items/9d91e4d2397bff5c163f'],
    ['forcenet', 'ネットワークの設計書に書く項目（試験仕様書の節）', 'https://forcenet.jp/reference/design/network-design-documents/'],
    ['it-enjoy', 'ネットワーク機器の動作試験項目とは？', 'https://www.it-enjoy.com/entry/2026/06/24/211352'],
    ['kuwamakurano', 'ネットワーク機器のテストは何をしている？現場で実際にやっている3つの試験', 'https://www.kuwamakurano98.com/network-testing-overview'],
    ['JANOG', 'JANOG37.5「やっておこう？あんな試験こんな試験」', 'https://www.janog.gr.jp/meeting/janog37.5/doc/janog37.5_test-bof-hiraya.pdf'],
  ];
  const srcList = `<ul class="learn-src">${SRC.map(([k, n, u]) => `<li>[${esc(k)}] <a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>`;

  // ================================================================ 試験の工程と、合否の基準を取る資料
  // 工程の名前と順序は書籍の章（単体試験 → 結合試験 → 障害試験 → 性能試験・長期安定化試験）。
  // 合否の基準の資料は forcenet（パラメータシート = 単体の照合の基準、通信の表 = 結合の項目、非機能要件の時間・量 = 障害・性能の合格の基準）
  const vModel = (() => {
    let s = '';
    s += t(20, 14, '作業と試験の順序', { size: 12, bold: true }) + t(300, 14, '合否の基準（比べる値）を取る資料', { size: 12, bold: true });
    const rows = [
      ['キッティング（設定投入）', 'k', null, 'パラメータシートの値を機器に投入する'],
      ['単体試験', 'b', ['パラメータシート', '（設定の表示の結果と、値がすべて一致する）']],
      ['設置・結線', 'k', null, '機器を設置し、ケーブルをつなぐ'],
      ['結合試験', 'b', ['通信の表', '（通す通信と止める通信）']],
      ['障害試験', 'b', ['非機能要件の時間・量', '（切り替わるまでの時間など）']],
      ['性能試験・長期安定化試験', 'b', ['非機能要件の時間・量', '（必要な通信量など）']],
    ];
    const hOf = r => r[2] ? Math.max(44, r[2].length * 19 + 16) : 40;
    let y = 28;
    rows.forEach((r, i) => {
      const [name, c, docs, txt] = r, h = hOf(r), cy = y + h / 2;
      s += box(20, cy - 20, 220, 40, name, { c, size: 12, bold: c === 'b' });
      if (docs) {
        s += box(300, y, 400, h, null, { c: 'w' }) + t(312, y + 22, docs.map((d, k) => k ? d : '*' + d), { size: 11.5, lh: 19, halo: false });
        s += arrow(298, cy, 244, cy, { c: 'b' }) + t(271, cy - 6, '基準', { size: 11, anchor: 'middle', fill: C.blue });
      } else s += t(300, cy + 4, txt, { size: 11.5, fill: C.sub });
      const ny = y + h + 16;
      if (i < rows.length - 1) s += arrow(130, cy + 20, 130, ny + hOf(rows[i + 1]) / 2 - 22, { c: 'k' });
      y = ny;
    });
    const lines = wrapLines(['*「設計どおりか」では合否を決められない。比べる値を、資料のどの項目から取るかを試験項目ごとに書く。', '工程の名前と順序: 書籍の章の見出し。基準の資料: forcenet（基本設計書の要件番号で試験項目の漏れを確かめる、とも書いている）。'], 670);
    s += note(20, y + 4, 680, lines);
    return svg(720, y + 4 + noteH(lines.length) + 6, s, '試験の工程と、合否の基準を取る資料');
  })();

  // ================================================================ 工程ごとに確かめる範囲（4 コマ）。記入例の構成
  const scope = (() => {
    const P = panels(4, { dir: 'v', arrow: false, h: 230, heads: ['単体試験: 機器 1 台ごと（結線する前）', '結合試験: 全機器を結線した状態で', '障害試験: リンク・機器・電源を止めて、切替と復旧', '性能試験・長期安定化試験: 通信量と、長時間の安定'] });
    let s = P.s;
    const notes = [
      ['*キッティングのあと、結線前に', '*1 台ずつ確かめる。', 'コンソールログイン試験', 'OS バージョン試験', 'パラメータ実装試験', 'インターフェース試験', 'ネットワークログイン試験', 'バックアップ試験・リストア試験'],
      ['*全機器を結線して確かめる。', 'インターフェース試験・VLAN 試験', 'IP アドレス試験', 'ルーティング試験', 'リンク冗長化機能試験', 'STP 冗長化機能試験', 'FHRP 冗長化機能試験', '運用管理系試験'],
      ['*止めたときの切替と、', '*戻したときの動きを確かめる。', 'LAG 障害試験', 'STP 障害試験', 'FHRP 障害試験', '（例: CORE1 の電源断）'],
      ['*通信量の要件と、', '*長時間の安定を確かめる。', '性能試験（スループット）', '長期安定化試験（24 時間）'],
    ];
    P.ys.forEach((y0, k) => {
      const cy = y0 + 130, c = { c: 'k' };
      if (k > 0) {
        s += wire(82, cy, 118, cy, c);
        s += wire(182, cy - 10, 228, cy - 38, c) + wire(182, cy - 3, 228, cy - 31, c);   // Po1（2 本）
        s += wire(182, cy + 6, 228, cy + 34, c);
        s += wire(288, cy - 28, 288, cy + 28, c);                                        // CORE1–CORE2
        s += wire(292, cy - 42, 331, cy - 10, c) + wire(292, cy + 42, 331, cy + 10, c);
        s += wire(385, cy, 401, cy, c);
        s += t(204, cy - 34, 'Po1', { size: 11, anchor: 'end', fill: C.sub, bold: true });
      }
      if (k === 0) [[60, cy, 58, 60], [150, cy, 76, 56], [260, cy - 42, 76, 56], [260, cy + 42, 76, 56], [355, cy, 72, 56]].forEach(([x, y, w, h]) => { s += zone(x - w / 2, y - h / 2 + 2, w, h, null, 'b'); });
      if (k === 2) s += t(300, cy - 54, '✕', { size: 16, bold: true, fill: C.red, anchor: 'middle' }) + t(312, cy - 60, '電源断', { size: 11, fill: C.red });
      s += dev(60, cy, 'pc', 'PC') + dev(150, cy, 'switch', 'SW1') + dev(260, cy - 42, 'l3', 'CORE1') + dev(260, cy + 42, 'l3', 'CORE2') + dev(355, cy, 'router', 'RT1') + dev(445, cy, 'cloud', '本社', { sub: '試験サーバ' });
      s += note(500, y0 + 36, 196, notes[k]);
    });
    return svg(720, P.ys[3] + P.h + 6, s, '工程ごとに確かめる範囲（記入例の構成）');
  })();

  // ================================================================ 試験項目 1 行と、その結果（エビデンス）
  const itemRow = (() => {
    let s = '';
    const rows = [['欄', 'この項目の記入例'], ['No', 'IT-04'], ['工程', '結合試験'], ['試験名', 'リンク冗長化機能試験'], ['観点', '正常'], ['試験項目', 'SW1–CORE1 間の Po1 で、LACP で 2 本のメンバがどちらも束ねられている'], ['前提', 'SW1・CORE1 に Po1 の設定を投入済み、Gi1/0/49・Gi1/0/50 を結線済み'], ['機器', 'SW1'], ['コマンド', 'show etherchannel summary'], ['見る箇所', 'Group 1 の行の Port-channel 列と Ports 列'], ['合格の基準', 'Po1 が (SU)、Gi1/0/49 と Gi1/0/50 がどちらも (P)'], ['基準の資料', 'パラメータシート（Po1 のメンバのポート）']];
    s += table(20, 0, [130, 550], rows, { rh: 28, size: 12, boldCol: 0 });
    const ty = rows.length * 28 + 40;
    const out = ['#SW1#show etherchannel summary', 'Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        S - Layer2      U - in use', '', 'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------', '1      Po1(SU)         LACP      Gi1/0/49(P) Gi1/0/50(P)'];
    s += t(20, ty - 10, 'SW1 で実行した結果（エビデンスとして保存する）', { size: 12, bold: true });
    s += term(20, ty, 440, out);
    const A = termAt(20, ty), bot = ty + termH(out.length);
    s += termMark(A, out[7], 7, 33, 56, '② メンバの状態: (P) = 束ねられている', { down: bot + 24, bold: true, sub: '(s)(I)(D) なら不合格。対向の mode・速度を見直す' });
    s += termMark(A, out[7], 7, 7, 14, '① Po1 の状態: (SU) = L2 で使用中', { down: bot + 76, bold: true, sub: '(SD) なら不合格' });
    const ny = bot + 126;
    const lines = wrapLines(['*判定: ① が (SU)、② が 2 本とも (P) なので合格。結果欄に「OK」と、保存した出力のファイル名を書く。', '見る箇所と合格の基準が書いてあるので、別の人が行っても同じ判定になる。'], 670);
    s += note(20, ny, 680, lines);
    return svg(720, ny + noteH(lines.length) + 6, s, '試験項目の 1 行と、その結果');
  })();

  // ================================================================ 試験の分類（出典ごとの有無）
  // ✓ = その資料に試験の名前（章・節・見出し・本文の分類）としてある。△ = 独立した試験ではなく、別の試験の中の項目としてある
  const CLS = [
    ['単体試験', '✓', '✓', '✓', '✓', '✓', '✓（単体検証試験）'],
    ['結合試験', '✓', '✓', '✓', '✓', '✓', '✓（構成（結合）検証試験）'],
    ['障害試験', '✓', '△（結合試験の中）', '✓', '✓', '✓', ''],
    ['性能試験', '✓', '✓（その他）', '✓', '✓', '', '△（単体検証試験の Performance）'],
    ['長期安定化試験', '✓', '', '', '△（性能試験の中、長時間の安定性）', '', '△（単体検証試験の Aging）'],
    ['運用試験', '△（結合試験の運用管理系試験）', '△（結合試験の中）', '✓', '△（結合試験の中）', '△（結合試験の中）', '✓'],
    ['切り戻し・移行試験', '', '', '✓（切り戻し試験）', '✓（移行試験）', '', ''],
    ['脆弱性の確認', '', '✓（ペネトレーション試験）', '', '✓（脆弱性確認）', '', ''],
  ];
  const clsTable = `<div class="learn-vt-wrap"><table class="learn-vt kinds src"><tr><th>試験</th>${SRC.map(([k]) => `<th>${esc(k)}</th>`).join('')}</tr>${CLS.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  // 書籍の章ごとの試験名（節の見出しのまま。「〇〇のポイント」「実際の現場では」は除く）
  const BOOK = [
    ['単体試験', '外観試験、ラベル試験、電源投入試験、LED 試験、コンソールログイン試験、コンソールログインタイムアウト試験、ネットワークログイン試験、ネットワークログインタイムアウト試験、起動確認試験、ストレージ試験、OS バージョン試験、ライセンス試験、インターフェース試験、パラメータ実装試験、バックアップ試験、リストア試験'],
    ['結合試験', 'インターフェース試験、VLAN 試験、IP アドレス試験、ルーティング試験、アドレス変換（NAT）試験、ファイアウォール試験、サーバー負荷分散試験、運用管理系試験、リンク冗長化機能試験、NIC 冗長化機能試験、MLAG 冗長化機能試験、STP 冗長化機能試験、ループ防止機能試験、FHRP 冗長化機能試験、ファイアウォール冗長化機能試験、負荷分散装置冗長化機能試験'],
    ['障害試験', 'LAG 障害試験、NIC 障害試験、MLAG 障害試験、STP 障害試験、FHRP 障害試験、ファイアウォール障害試験、負荷分散装置障害試験'],
    ['性能試験・長期安定化試験', '性能試験、長期安定化試験'],
  ];
  const bookTable = `<div class="learn-vt-wrap"><table class="learn-vt kinds book"><tr><th>章</th><th>節の試験名</th></tr>${BOOK.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;

  // ================================================================ 試験観点表の記入例（HTML の表）
  // コマンド・操作の列: ' / ' で区切った手順に番号を付け、`...` をコードにする
  const steps = c => { const a = c.split(' / ').map(x => esc(x).replace(/`([^`]+)`/g, '<code>$1</code>')); return a.length > 1 ? a.map((x, i) => `${i + 1}. ${x}`).join('<br>') : a[0]; };
  // 列: No / 試験名 / 観点 / 試験項目 / 機器 / コマンド・操作 / 見る箇所 / 合格の基準 / 基準の資料（1 列 1 意味）
  // 試験名は書籍の節の見出し。書籍にないものは名前の後ろに出典の記号を付ける。観点は 正常 / 異常（止めるべき通信が止まる）/ 障害 / 復旧
  const vt = (rows) => `<div class="learn-vt-wrap"><table class="learn-vt"><tr><th>No</th><th>試験名</th><th>観点</th><th>試験項目</th><th>機器</th><th>コマンド・操作</th><th>見る箇所</th><th>合格の基準</th><th>基準の資料</th></tr>${rows.map(r => `<tr>${r.map((c, j) => `<td>${j === 5 ? steps(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const UT = [
    ['UT-01', 'コンソールログイン試験', '正常', 'コンソールからログインできる', '全機器', '保守端末をコンソールポートに直結 / ユーザ名とパスワードを入力', 'プロンプトの表示', '特権モードのプロンプト（CORE1#）が出る', 'パラメータシート（ローカルユーザ）'],
    ['UT-02', 'OS バージョン試験', '正常', 'OS のバージョンが指定どおり', '全機器', '`show version`', '1 行目の Version', '指定の版数と一致', 'パラメータシート（OS の版）'],
    ['UT-03', 'パラメータ実装試験', '正常', '投入した設定がパラメータシートどおり', '全機器', '`show running-config`', '全行（パラメータシートから作った設定ファイルと diff を取る）', '差分なし', 'パラメータシート'],
    ['UT-04', 'インターフェース試験', '正常', '使わないポートが閉塞されている', 'SW1', '`show interfaces status`', '未使用ポートの行の Status 列', 'disabled', 'パラメータシート（ポート一覧）'],
    ['UT-05', 'ネットワークログイン試験', '正常', '管理ポートから SSH でログインできる', '全機器', '保守端末を管理ポートに直結 / `ssh admin@<管理 IP>`', 'ログインの結果', 'パスワード認証のあとプロンプトが出る', 'パラメータシート（管理 IP・ユーザ）'],
    ['UT-06', 'バックアップ試験', '正常', '設定を保守端末に保存できる', '全機器', '`copy running-config tftp://<保守端末>/CORE1.cfg`', '保存したファイル', 'running-config と差分なし', '試験計画書（バックアップの手順）'],
    ['UT-07', 'リストア試験', '正常', '保存した設定を戻せる', '全機器', '保存したファイルを startup-config に戻す / `reload` / `show running-config`', '全行（保存したファイルと diff を取る）', '差分なし', '試験計画書（リストアの手順）'],
  ];
  const IT = [
    ['IT-01', 'インターフェース試験', '正常', '結線が結線表どおり', '全機器', '`show cdp neighbors`', 'Device ID・Local Intrfce・Port ID 列', '対向機器・自ポート・対向ポートが一致', '結線表'],
    ['IT-02', 'インターフェース試験', '正常', '速度・デュプレックス', '全機器', '`show interfaces status`', '使用ポートの行の Duplex 列と Speed 列', 'a-full・a-1000（固定の指定なら full・1000）', 'パラメータシート（IF の速度）'],
    ['IT-03', 'インターフェース試験', '正常', 'インターフェースのエラーが増えない', '全機器', '試験の前に `show interfaces` / 試験の後に `show interfaces`', 'input errors・CRC・output errors', '試験の前後で増加なし', '試験計画書'],
    ['IT-04', 'リンク冗長化機能試験', '正常', 'SW1–CORE1 間の Po1 で、LACP で 2 本のメンバがどちらも束ねられている', 'SW1', '`show etherchannel summary`', 'Group 1 の行の Port-channel 列と Ports 列', 'Po1 が (SU)、Gi1/0/49・Gi1/0/50 が (P)', 'パラメータシート（Po1 のメンバ）'],
    ['IT-05', 'VLAN 試験', '正常', 'トランクに指定した VLAN だけが通る', 'SW1', '`show interfaces trunk`', 'Vlans allowed and active in management domain の Po1 の行', '10,20,99 だけ', 'パラメータシート（許可 VLAN）'],
    ['IT-06', 'IP アドレス試験', '正常', 'VLAN 10 の SVI のアドレスと状態', 'CORE1', '`show ip interface brief`', 'Vlan10 の行の IP-Address・Status・Protocol 列', '10.2.10.2、up、up', 'パラメータシート（IP アドレス）'],
    ['IT-07', 'STP 冗長化機能試験', '正常', 'VLAN 10 のルートブリッジが CORE1', 'SW1', '`show spanning-tree vlan 10`', 'Root ID の Address', 'CORE1 の MAC アドレス', 'パラメータシート（STP の優先度）'],
    ['IT-08', 'STP 冗長化機能試験', '正常', 'ループになる経路の 1 か所がブロックされている', 'CORE2', '`show spanning-tree vlan 10`', 'SW1 向きのポートの行の Role 列と Sts 列', 'Altn・BLK', '詳細設計書（ブロックするポート）'],
    ['IT-09', 'FHRP 冗長化機能試験', '正常', 'HSRP で CORE1 が Active、CORE2 が Standby', 'CORE1・CORE2', '`show standby brief`', 'Vl10 の行の State 列', 'CORE1 が Active、CORE2 が Standby', 'パラメータシート（HSRP の優先度）'],
    ['IT-10', 'ルーティング試験', '正常', 'OSPF で RT1 とネイバーが確立している', 'CORE1・CORE2', '`show ip ospf neighbor`', 'RT1 のルータ ID の行の State 列', 'FULL', 'パラメータシート（OSPF）'],
    ['IT-11', 'ルーティング試験', '正常', '本社の経路を OSPF で受信している', 'CORE1・CORE2', '`show ip route 10.1.30.0`', 'Known via の行と、次のホップ', '"ospf 1" で学習、次のホップが RT1', '詳細設計書（経路表の期待値）'],
    ['IT-12', 'ルーティング試験', '正常', 'RT1 は拠点への経路で CORE1 を優先する', 'RT1', '`show ip route 10.2.10.0`', '次のホップの行', '次のホップが CORE1（10.2.0.2）だけ', 'パラメータシート（OSPF のコスト）'],
    ['IT-13', 'ルーティング試験', '正常', '拠点 PC から本社への行きの通信が CORE1 と RT1 を通る', 'PC（10.2.10.21）', '`tracert -d 10.1.30.10`', '1 ホップ目と 2 ホップ目のアドレス', '1 ホップ目が 10.2.10.2（CORE1）、2 ホップ目が 10.2.0.1（RT1）', '通信の表（通る機器）'],
    ['IT-14', 'ルーティング試験', '正常', '本社から拠点 PC への戻りの通信も CORE1 を通る', '業務サーバ（10.1.30.10）', '`tracert -d 10.2.10.21`', '拠点 PC の 1 つ前のホップ', '10.2.0.2（CORE1 の RT1 側）', '通信の表（通る機器）'],
    ['IT-15', '疎通確認 [kuwamakurano・it-enjoy]', '正常', '拠点 PC から本社の業務サーバに届く', 'PC（10.2.10.21）', '`ping 10.1.30.10`', 'Ping statistics の行の Lost', 'Lost = 0', '通信の表（通す通信）'],
    ['IT-16', 'アクセス制御 [it-enjoy]', '異常', 'ゲスト VLAN から社内には届かない', 'ゲスト PC（10.2.20.5）・CORE1', 'ゲスト PC で `ping 10.1.30.10` / CORE1 で `show access-lists GUEST-IN`', 'PC: Ping statistics の Lost / CORE1: deny 行の matches', 'Lost = 4、deny 行の matches が 4 増える', '通信の表（止める通信）'],
    ['IT-17', '運用管理系試験', '正常', 'syslog がサーバに届く', 'CORE1・syslog サーバ', 'CORE1 で `configure terminal` / `end`', 'syslog サーバの %SYS-5-CONFIG_I の行', '受信している', 'パラメータシート（syslog サーバ）'],
    ['IT-18', '運用管理系試験', '正常', 'NTP サーバと同期している', '全機器', '`show ntp status`', '1 行目', 'Clock is synchronized', 'パラメータシート（NTP サーバ）'],
    ['IT-19', '運用管理系試験', '正常', 'リンク断の SNMP トラップが監視サーバに届く', 'SW1・監視サーバ', 'SW1 の Gi1/0/49 で `shutdown`', '監視サーバのトラップの一覧', 'linkDown を受信している', 'パラメータシート（SNMP）'],
  ];
  const FT = [
    ['FT-01', 'LAG 障害試験', '障害', 'Po1 のメンバ 1 本の断で通信が続く', 'PC・SW1', 'PC で `ping -t 10.1.30.10` を流し続ける / SW1 の Gi1/0/49 のケーブルを抜く / SW1 で `show etherchannel summary`', 'PC: Request timed out の行の数 / SW1: Group 1 の行の Ports 列', '途切れ回数が基準以内、Gi1/0/49 が (D)、Po1 は (SU) のまま', '非機能要件（切替の時間）'],
    ['FT-02', 'LAG 障害試験', '復旧', 'メンバを戻すと再び束ねられる', 'PC・SW1', 'ping を流したまま Gi1/0/49 のケーブルを戻す / `show etherchannel summary`', 'PC: Request timed out の行の数 / SW1: Ports 列', '途切れ回数が基準以内、Gi1/0/49 が (P)', '非機能要件（切替の時間）'],
    ['FT-03', 'STP 障害試験', '障害', 'Po1 の両方の断で、CORE2 経由に切り替わる', 'PC・CORE2', 'PC で `ping -t 10.1.30.10` を流し続ける / Gi1/0/49・Gi1/0/50 のケーブルを抜く / CORE2 で `show spanning-tree vlan 10`', 'PC: Request timed out の行の数 / CORE2: SW1 向きのポートの Role 列と Sts 列', '途切れ回数が基準以内、Desg・FWD に変わる', '非機能要件（切替の時間）'],
    ['FT-04', 'FHRP 障害試験', '障害', 'CORE1 の電源断で CORE2 が Active になる', 'PC・CORE2', 'PC で `ping -t 10.1.30.10` を流し続ける / CORE1 の電源を切る / CORE2 で `show standby brief`', 'PC: Request timed out の行の数 / CORE2: Vl10 の行の State 列', '途切れ回数が基準以内、CORE2 が Active', '非機能要件（切替の時間）'],
    ['FT-05', 'FHRP 障害試験', '復旧', 'CORE1 の復旧で CORE1 が Active に戻る', 'PC・CORE1', 'ping を流したまま CORE1 の電源を入れる / CORE1 で `show standby brief`', 'PC: Request timed out の行の数 / CORE1: Vl10 の行の State 列', '途切れ回数が基準以内、CORE1 が Active', 'パラメータシート（preempt）・非機能要件'],
    ['FT-06', 'リンク障害 [it-enjoy]', '障害', 'RT1–CORE1 のリンク断で、経路が CORE2 経由に変わる', 'PC', 'PC で `ping -t 10.1.30.10` を流し続ける / RT1–CORE1 のケーブルを抜く / PC で `tracert -d 10.1.30.10`', 'PC: Request timed out の行の数 / tracert の 2・3 ホップ目', '途切れ回数が基準以内、2 ホップ目が CORE2、3 ホップ目が 10.2.0.5（RT1 の CORE2 側）', '非機能要件（切替の時間）・通信の表'],
    ['FT-07', '電源モジュール障害 [it-enjoy]', '障害', '電源ケーブルを 1 本抜いても稼働する', 'CORE1・CORE2', 'PS1 の電源ケーブルを抜く / `show environment power`', 'PS1 と PS2 の Status 列', 'PS1 が Bad・PS2 が Good で、機器は再起動しない', '基本設計書（電源の冗長）'],
  ];
  const PT = [
    ['PT-01', '性能試験', '正常', '拠点と本社の間のスループット', '拠点 PC・本社の試験サーバ', '試験サーバで `iperf3 -s` / 拠点 PC で `iperf3 -c 10.1.30.50 -t 30 -P 4`', '最後の [SUM] 行の receiver の Bitrate', '要件の値以上（例: 100 Mbits/sec）', '非機能要件（通信量）'],
    ['PT-02', '長期安定化試験', '正常', '24 時間の連続通信で損失・エラーがない', 'PC・全機器', 'PC で `ping -t 10.1.30.10` を 24 時間流す / 開始と終了で `show interfaces`', 'PC: Ping statistics の Lost / 全機器: input errors・CRC', '損失 0、エラーの増加なし', '試験計画書'],
  ];

  // 節「観点マトリクス」の後ろに「NW 構築の試験の分類（出典つき）」と「試験観点表の記入例」、その後ろに「試験項目の書き方と記録」
  // 表だけの組は 4 欄の本文にならないので、節を足したあとで parts に入れる
  NW.addSecAfter('test-coverage', '観点マトリクス', { h: 'NW 構築の試験の分類（出典つき）', parts: [] });
  L.secs.find(x => x.h === 'NW 構築の試験の分類（出典つき）').parts.push(
    { h: '資料ごとの試験の分類', body: `<p>NW 構築の試験の分類を、公開されている 6 つの資料で比べた表です。✓ はその資料に試験の名前としてあるもの、△ は別の試験の中の項目としてあるもの、空欄はその資料にないものです。単体試験・結合試験は 6 つすべてに、障害試験は 5 つ（うち 1 つは結合試験の中の項目）に、性能試験は 5 つ（うち 1 つは単体検証試験の中の項目）にあります。「総合試験」という工程名は、この 6 つの資料にはありません。</p>${clsTable}${srcList}` },
    { h: '書籍の章ごとの試験名', body: `<p>書籍（みやたひろし『ネットワーク「動作試験」入門』）の目次にある試験名です。下の記入例の「試験名」の列は、この名前を使っています。書籍にない名前は、名前の後ろに [出典] を付けています。</p>${bookTable}` },
  );
  NW.addSecAfter('test-coverage', 'NW 構築の試験の分類（出典つき）', { h: '試験観点表の記入例（単体・結合・障害・性能）', parts: [{ fig: scope, memo: 'test-coverage:7', body: {
    need: '試験の分類だけでは、どの機器でどのコマンドを実行し、出力のどこを見て合格にするかが決まりません。',
    what: '書籍の章の順（単体試験 → 結合試験 → 障害試験 → 性能試験・長期安定化試験）に、試験名・観点・試験項目・機器・コマンド・見る箇所・合格の基準・基準の資料を 1 行ずつ書きます。下の 4 つの表は、この図の拠点（PC・SW1・CORE1/CORE2・RT1）を例にした記入例です。',
    result: '試験名の列で分類の抜けを、観点の列で正常・異常・障害・復旧の偏りを見つけられます。基準の資料の列で、合格の基準がどの資料のどの値から来ているかを追えます。',
    check: '記入例の機器・コマンド・値はこの教材の構成に合わせた例で、出典はありません。試験名と工程の分け方だけが、上の資料に基づいています。',
  } }] });
  const sec = L.secs.find(x => x.h === '試験観点表の記入例（単体・結合・障害・性能）');
  sec.parts.push(
    { h: '単体試験（記入例）', body: vt(UT) },
    { h: '結合試験（記入例）', body: vt(IT) },
    { h: '障害試験（記入例）', body: vt(FT) },
    { h: '性能試験・長期安定化試験（記入例）', body: vt(PT) },
  );
  NW.addSecAfter('test-coverage', '試験観点表の記入例（単体・結合・障害・性能）', { h: '試験項目の書き方と記録', fig: itemRow, memo: 'test-coverage:8', body: {
    need: '試験項目が「LAG を確認する」だけだと、人によって見るコマンドと合格の基準が変わります。結果を「OK」とだけ書くと、後から何を見て合格にしたかを示せません。',
    what: '試験項目 1 行に、前提・機器・コマンド・見る箇所・合格の基準・基準の資料を書きます。実施したら出力をファイルに保存し（エビデンス）、結果欄に合否とファイル名を書きます。',
    result: '別の人が行っても同じ判定になり、障害が起きたときに「構築時にはこの状態だった」と出力で比べられます。',
    check: '試験項目書の全行に、合否とエビデンスのファイル名があるか。NG の行は、是正の内容と再試験の結果が残っているか。',
  } });

  // 先頭に「試験の工程と試験観点とは」
  NW.addLearnIntro({ 'test-coverage': [{ h: '試験の工程と試験観点とは', fig: vModel, memo: 'test-coverage:6', body: {
    need: '試験の合否を「設計どおりか」で決めようとすると、比べる値（HSRP の優先度、OSPF のコスト、止める通信、切替の時間）が決まらず、人によって判定が変わります。',
    what: '試験を単体試験 → 結合試験 → 障害試験 → 性能試験・長期安定化試験の順に行い、工程ごとに合否の基準を取る資料を決めます。単体試験はパラメータシート、結合試験は通信の表、障害試験と性能試験は非機能要件の時間や量の数値です。',
    result: '合格の基準が資料の具体的な値になり、別の人が試験しても同じ判定になります。',
    check: '試験観点表の各行に、合格の基準とその資料（パラメータシートの項目、通信の表の行、要件の番号）が書いてあるか。',
  } }] });

  // 概要の要点とつまずきに足す
  L.lead = L.lead.replace('</ul>', '<li>NW 構築の試験は、単体試験 → 結合試験 → 障害試験 → 性能試験・長期安定化試験の順に行います（書籍の章の順）。</li><li>試験項目には機器・コマンド・見る箇所・合格の基準と、その基準を取った資料を書き、出力をエビデンスとして残します。</li></ul>');
  L.pitfalls = (L.pitfalls || []).concat([
    '単体試験を省き、設定の誤りを結合試験の疎通 NG から探す。',
    '試験項目に「確認する」とだけ書き、見る箇所と合格の基準を書かない。',
    '障害試験で、通信を流さずに機器を止める（途切れ回数を数えられない）。',
  ]);
})();
