// 試験観点（test-coverage）を深める: 試験工程（単体・結合・総合）と、一般的な NW 構築の試験観点表の例、
// 試験項目 1 行の書き方とエビデンス。docs/research/design/test-coverage.md の「図にする動作」6〜8
(function () {
  const { svg, t, box, wire, arrow, dev, term, termH, termAt, termMark, table, panels, note, noteH, wrap, zone, esc, C } = NW.K;
  // 折り返し。先頭 * の太字の行は、折り返した後の行も太字のままにする
  const wrapLines = (lines, w) => lines.flatMap(l => { const b = l.startsWith('*'); return [].concat(wrap(b ? l.slice(1) : l, w)).map(y => b ? '*' + y : y); });
  const L = NW.learn['test-coverage'];
  if (!L) { console.warn('test-coverage の教材がありません'); return; }

  // ================================================================ 試験工程とは（V 字）
  const vModel = (() => {
    let s = '';
    const top = 26, rowH = 70, bw = 210, bh = 46;
    s += t(20, 14, '設計（作るものを決める）', { size: 12, bold: true }) + t(700, 14, '試験（作ったものを確かめる）', { size: 12, bold: true, anchor: 'end' });
    const Ls = [['要件定義', '業務・非機能要件（稼働率・帯域）'], ['基本設計', '構成・冗長方式・アドレス'], ['詳細設計', 'パラメータシート（機器ごとの値）']];
    const Rs = [['総合試験', '要件定義書の項目をシステム全体で'], ['結合試験', '結線して接続・経路・切替'], ['単体試験', '機器 1 台ごとに（結線前）']];
    const labels = ['要件の数値・業務を満たすか', '構成・経路・冗長が設計どおりか', '値のとおりか'];
    const lx = i => 20 + i * 40, rx = i => 490 - i * 40, yy = i => top + i * rowH;
    for (let i = 0; i < 3; i++) {
      s += box(lx(i), yy(i), bw, bh, Ls[i], { c: 'w', size: 12 }) + box(rx(i), yy(i), bw, bh, Rs[i], { c: 'b', size: 12 });
      const y = yy(i) + bh / 2;
      s += arrow(rx(i) - 2, y, lx(i) + bw + 4, y, { c: 'b', dash: true });
      s += t((lx(i) + bw + rx(i)) / 2, y - 8, labels[i], { size: 11, anchor: 'middle', fill: C.blue });
      if (i < 2) s += arrow(lx(i) + bw / 2, yy(i) + bh, lx(i + 1) + bw / 2, yy(i + 1) - 2, { c: 'k' }) + arrow(rx(i + 1) + bw / 2, yy(i + 1), rx(i) + bw / 2, yy(i) + bh + 2, { c: 'k' });
    }
    const by = top + 3 * rowH;
    s += box(255, by, 210, bh, ['構築', 'キッティング（設定投入）'], { c: 'k', size: 12, bold: true });
    s += arrow(lx(2) + bw / 2, yy(2) + bh, 290, by - 2, { c: 'k' }) + arrow(430, by, rx(2) + bw / 2, yy(2) + bh + 2, { c: 'k' });
    const ny = by + bh + 18;
    const lines = wrapLines(['*試験観点は、何を確かめるかの切り口。試験種別（ルーティング試験・冗長化試験など）と、観点（正常・異常・障害・復旧）で表す。', '試験観点表は、工程ごとに「試験種別・観点・試験項目・機器・コマンド・見る箇所・合格の基準」を 1 行ずつ並べた表。', '機器の設置と結線は、単体試験のあと結合試験の前に行う。総合試験のあとに、発注者が受入試験を行う。'], 670);
    s += note(20, ny, 680, lines);
    return svg(720, ny + noteH(lines.length) + 6, s, '設計の工程と試験の工程の対応');
  })();

  // ================================================================ 工程ごとの範囲（3 コマ）
  // 単体: 結線前の機器 1 台（キッティング）。結合: 全機器を結線した状態で、接続・プロトコルの状態・通信と経路・障害時の切替。総合: 要件定義書の項目をシステム全体で
  const scope = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 260, heads: ['単体試験: 機器 1 台ごと（結線する前）', '結合試験: 全機器を結線した状態で（基本設計どおりか）', '総合試験: システム全体で（要件定義書の項目を満たすか）'] });
    let s = P.s;
    const notes = [
      ['*キッティング後、結線前に', '*1 台ずつ確かめる。', 'ハードウェア試験', '設定照合（パラメータシート', '　との diff）', '管理アクセス試験', '保守端末は機器に直結する。'],
      ['*全機器を結線して、基本設計', '*どおりかを確かめる。', '接続試験', 'プロトコル試験', 'ルーティング試験', '疎通試験', '経路試験', 'サービス試験', '冗長化試験（例: CORE1 の電源断）'],
      ['*要件定義書の項目を、', '*システム全体で確かめる。', '業務試験', '性能試験', '運用試験', 'セキュリティ試験', '長時間試験'],
    ];
    P.ys.forEach((y0, k) => {
      const cy = y0 + 144, c = { c: 'k' };
      if (k === 2) s += zone(28, cy - 78, 462, 168, null, 'b');
      // 結線（単体は結線前なので描かない）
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
      if (k === 1) s += t(287, cy - 52, '✕', { size: 16, bold: true, fill: C.red, anchor: 'middle' }) + t(300, cy - 58, '例: CORE1 の電源断', { size: 11, fill: C.red });
      s += dev(60, cy, 'pc', 'PC') + dev(150, cy, 'switch', 'SW1') + dev(260, cy - 42, 'l3', 'CORE1') + dev(260, cy + 42, 'l3', 'CORE2') + dev(355, cy, 'router', 'RT1') + dev(445, cy, 'cloud', '本社', { sub: '業務サーバ' });
      s += note(500, y0 + 40, 196, notes[k]);
    });
    return svg(720, P.ys[2] + P.h + 6, s, '工程ごとに確かめる範囲');
  })();

  // ================================================================ 試験項目 1 行と、その結果（エビデンス）
  const itemRow = (() => {
    let s = '';
    const rows = [['欄', 'この項目の記入例'], ['No', 'IT-04'], ['工程', '結合試験'], ['試験種別', 'プロトコル試験'], ['観点', '正常'], ['試験項目', 'SW1–CORE1 間の Po1 で、LACP で 2 本のメンバがどちらも束ねられている'], ['前提', 'SW1・CORE1 に Po1 の設定を投入済み、Gi1/0/49・Gi1/0/50 を結線済み'], ['機器', 'SW1'], ['コマンド', 'show etherchannel summary'], ['見る箇所', 'Group 1 の行の Port-channel 列と Ports 列'], ['合格の基準', 'Po1 が (SU)、Gi1/0/49 と Gi1/0/50 がどちらも (P)']];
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

  // ================================================================ 一般的な試験観点表（HTML の表）
  // コマンド・操作の列: ' / ' で区切った手順に番号を付け、`...` をコードにする
  const steps = c => { const a = c.split(' / ').map(x => esc(x).replace(/`([^`]+)`/g, '<code>$1</code>')); return a.length > 1 ? a.map((x, i) => `${i + 1}. ${x}`).join('<br>') : a[0]; };
  // 列: No / 試験種別 / 観点 / 試験項目 / 機器 / コマンド・操作 / 見る箇所 / 合格の基準（1 列 1 意味）
  // 観点は 正常（設計どおりに動く）/ 異常（拒否されるべきものが拒否される）/ 障害（故障を起こしたときの切替）/ 復旧（故障から戻したときの切り戻し）
  const vt = (rows) => `<div class="learn-vt-wrap"><table class="learn-vt"><tr><th>No</th><th>試験種別</th><th>観点</th><th>試験項目</th><th>機器</th><th>コマンド・操作</th><th>見る箇所</th><th>合格の基準</th></tr>${rows.map(r => `<tr>${r.map((c, j) => `<td>${j === 5 ? steps(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  // 試験種別の一覧（工程 / 試験種別 / 確かめること / 主なコマンド）
  const KINDS = [
    ['単体', 'ハードウェア試験', '型番・シリアル番号、電源ユニット・ファンの状態', '`show inventory` / `show environment all`'],
    ['単体', '設定照合', '投入した設定がパラメータシートと一致し、不要な設定がない。再起動後も残る', '`show running-config`（設定ファイルと diff）'],
    ['単体', '管理アクセス試験', '保守端末から SSH でログインできる', '`ssh`'],
    ['結合', '接続試験', '結線が結線表どおり、速度・デュプレックス、エラーが増えない', '`show cdp neighbors` / `show interfaces status` / `show interfaces`'],
    ['結合', 'プロトコル試験', 'L2 と冗長のプロトコル（LACP・VLAN トランク・STP・HSRP）の状態が設計どおり', '`show etherchannel summary` / `show interfaces trunk` / `show spanning-tree` / `show standby brief`'],
    ['結合', 'ルーティング試験', 'OSPF の隣接、経路表の経路と次のホップ、経路の広告が設計どおり', '`show ip ospf neighbor` / `show ip route`'],
    ['結合', '疎通試験', '通信の表の通信が許可・拒否のとおり', '`ping` / `show access-lists`'],
    ['結合', '経路試験', '実際の通信が、行きも戻りも設計どおりの機器を通る', '`tracert -d` / `traceroute`'],
    ['結合', 'サービス試験', 'DHCP・NAT などの機能が設計どおり', '`ipconfig /all` / `show ip dhcp binding`'],
    ['結合', '冗長化試験', 'リンク断・機器断・電源断で切り替わり、復旧で切り戻る。断時間が要件以内', '`ping -t`（損失数） / `show standby brief` / `tracert -d`'],
    ['総合', '業務試験', '業務アプリのログイン・更新ができる', 'ブラウザで操作'],
    ['総合', '性能試験', '要件の帯域が出る', '`iperf3`'],
    ['総合', '運用試験', '監視の通知、syslog、時刻、設定のバックアップとリストア', '監視サーバの画面 / `show ntp status`'],
    ['総合', 'セキュリティ試験', '許可していない端末から管理アクセスできない', '`ssh` / `show access-lists`'],
    ['総合', '長時間試験', '24 時間の連続通信で損失・エラーがない', '`ping -t` / `show interfaces`'],
  ];
  const kindTable = `<div class="learn-vt-wrap"><table class="learn-vt kinds"><tr><th>工程</th><th>試験種別</th><th>確かめること</th><th>主なコマンド・操作</th></tr>${KINDS.map(r => `<tr>${r.map((c, j) => `<td>${j === 3 ? c.split(' / ').map(x => esc(x).replace(/`([^`]+)`/g, '<code>$1</code>')).join('<br>') : esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const UT = [
    ['UT-01', 'ハードウェア試験', '正常', '型番・シリアル番号が発注どおり', '全機器', '`show inventory`', 'PID と SN', '機器一覧の型番・シリアル番号と一致'],
    ['UT-02', 'ハードウェア試験', '正常', '電源ユニット・ファンが正常', '全機器', '`show environment all`', 'Power Supply と Fan の Status 列', 'すべて OK（Good）'],
    ['UT-03', 'ハードウェア試験', '正常', 'OS のバージョンが設計どおり', '全機器', '`show version`', '1 行目の Version', 'パラメータシートの版数と一致'],
    ['UT-04', '設定照合', '正常', '投入した設定がパラメータシートどおり', '全機器', '`show running-config`', '全行（パラメータシートから作った設定ファイルと diff を取る）', '差分なし'],
    ['UT-05', '設定照合', '正常', '再起動後も設定が残る', '全機器', '`copy running-config startup-config` / `reload` / `show running-config`', '全行（再起動前の出力と diff を取る）', '差分なし'],
    ['UT-06', '設定照合', '正常', '使わないポートが閉塞されている', 'SW1', '`show interfaces status`', '未使用ポートの行の Status 列', 'disabled'],
    ['UT-07', '管理アクセス試験', '正常', '保守端末から SSH でログインできる', '全機器', '保守端末を管理ポートに直結 / `ssh admin@<管理 IP>`', 'ログインの結果', 'パスワード認証のあとプロンプトが出る'],
  ];
  const IT = [
    ['IT-01', '接続試験', '正常', '結線が結線表どおり', '全機器', '`show cdp neighbors`', 'Device ID・Local Intrfce・Port ID 列', '結線表の対向機器・自ポート・対向ポートと一致'],
    ['IT-02', '接続試験', '正常', '速度・デュプレックスが設計どおり', '全機器', '`show interfaces status`', '使用ポートの行の Duplex 列と Speed 列', 'a-full・a-1000（設計が固定なら full・1000）'],
    ['IT-03', '接続試験', '正常', 'インタフェースのエラーが増えない', '全機器', '試験の前に `show interfaces` / 試験の後に `show interfaces`', 'input errors・CRC・output errors', '試験の前後で増加なし'],
    ['IT-04', 'プロトコル試験', '正常', 'LACP で 2 本のメンバがどちらも束ねられている', 'SW1', '`show etherchannel summary`', 'Group 1 の行の Port-channel 列と Ports 列', 'Po1 が (SU)、Gi1/0/49・Gi1/0/50 が (P)'],
    ['IT-05', 'プロトコル試験', '正常', 'トランクに設計した VLAN だけが通る', 'SW1', '`show interfaces trunk`', 'Vlans allowed and active in management domain の Po1 の行', '10,20,99 だけ'],
    ['IT-06', 'プロトコル試験', '正常', 'VLAN 10 のルートブリッジが CORE1', 'SW1', '`show spanning-tree vlan 10`', 'Root ID の Address', 'CORE1 の MAC アドレス'],
    ['IT-07', 'プロトコル試験', '正常', 'ループになる経路の 1 か所がブロックされている', 'CORE2', '`show spanning-tree vlan 10`', 'SW1 向きのポートの行の Role 列と Sts 列', 'Altn・BLK'],
    ['IT-08', 'プロトコル試験', '正常', 'HSRP で CORE1 が Active、CORE2 が Standby', 'CORE1・CORE2', '`show standby brief`', 'Vl10 の行の State 列', 'CORE1 が Active、CORE2 が Standby'],
    ['IT-09', 'ルーティング試験', '正常', 'OSPF で RT1 とネイバーが確立している', 'CORE1・CORE2', '`show ip ospf neighbor`', 'RT1 のルータ ID の行の State 列', 'FULL'],
    ['IT-10', 'ルーティング試験', '正常', '本社の経路を OSPF で受信している', 'CORE1・CORE2', '`show ip route 10.1.30.0`', 'Known via の行と、次のホップ', '"ospf 1" で学習、次のホップが RT1'],
    ['IT-11', 'ルーティング試験', '正常', '拠点の経路を本社側へ広告し、RT1 は CORE1 を優先する', 'RT1', '`show ip route 10.2.10.0`', '次のホップの行', '次のホップが CORE1（10.2.0.2）だけ（CORE2 経由はコストが大きく載らない）'],
    ['IT-12', '疎通試験', '正常', '拠点 PC から本社の業務サーバに届く', 'PC（10.2.10.21）', '`ping 10.1.30.10`', 'Ping statistics の行の Lost', 'Lost = 0（4 回とも応答あり）'],
    ['IT-13', '疎通試験', '異常', 'ゲスト VLAN から社内には届かない', 'ゲスト PC（10.2.20.5）・CORE1', 'ゲスト PC で `ping 10.1.30.10` / CORE1 で `show access-lists GUEST-IN`', 'PC: Ping statistics の Lost / CORE1: deny 行の matches', 'Lost = 4（応答なし）、deny 行の matches が 4 増える'],
    ['IT-14', '経路試験', '正常', '拠点 PC から本社への行きの通信が CORE1 と RT1 を通る', 'PC（10.2.10.21）', '`tracert -d 10.1.30.10`', '1 ホップ目と 2 ホップ目のアドレス', '1 ホップ目が CORE1 の VLAN 10 の実アドレス 10.2.10.2、2 ホップ目が RT1（10.2.0.1）'],
    ['IT-15', '経路試験', '正常', '本社から拠点 PC への戻りの通信も CORE1 を通る', '業務サーバ（10.1.30.10）', '`tracert -d 10.2.10.21`', '拠点 PC の 1 つ前のホップ', 'CORE1 の RT1 側アドレス 10.2.0.2（CORE2 の 10.2.0.6 なら行きと戻りが違う経路）'],
    ['IT-16', 'サービス試験', '正常', 'PC が DHCP でアドレスを取得できる', 'PC・CORE1', 'PC で `ipconfig /all` / CORE1 で `show ip dhcp binding`', 'IPv4 アドレス・デフォルトゲートウェイ・DNS サーバ', '配布範囲のアドレス、GW 10.2.10.1、DNS が設計どおり'],
    ['IT-17', '冗長化試験', '障害', '電源ケーブルを 1 本抜いても稼働する', 'CORE1・CORE2', 'PS1 の電源ケーブルを抜く / `show environment power`', 'PS1 と PS2 の Status 列', 'PS1 が Bad・PS2 が Good で、機器は再起動しない'],
    ['IT-18', '冗長化試験', '障害', 'LAG のメンバ 1 本の断で通信が続く', 'PC・SW1', 'PC で `ping -t 10.1.30.10` を流し続ける / SW1 の Gi1/0/49 のケーブルを抜く / SW1 で `show etherchannel summary`', 'PC: Request timed out の行の数 / SW1: Group 1 の行の Ports 列', '損失 1 回以内、Gi1/0/49 が (D)、Po1 は (SU) のまま'],
    ['IT-19', '冗長化試験', '障害', 'RT1–CORE1 のリンク断で、経路が CORE2 経由に変わる', 'PC・CORE1', 'PC で `ping -t 10.1.30.10` を流し続ける / RT1–CORE1 のケーブルを抜く / PC で `tracert -d 10.1.30.10`', 'PC: Request timed out の行の数 / tracert の 2 ホップ目と 3 ホップ目', '損失 3 回以内（リンク断はすぐ検知され、OSPF が経路を計算し直す）、2 ホップ目が CORE2、3 ホップ目が RT1 の CORE2 側アドレス 10.2.0.5'],
    ['IT-20', '冗長化試験', '障害', 'CORE1 の電源断で CORE2 に切り替わる', 'PC・CORE2', 'PC で `ping -t 10.1.30.10` を流し続ける / CORE1 の電源を切る / CORE2 で `show standby brief`', 'PC: Request timed out の行の数 / CORE2: Vl10 の行の State 列', '損失 3 回以内（要件: 切替 3 秒以内）、CORE2 が Active'],
    ['IT-21', '冗長化試験', '復旧', 'CORE1 の復旧で CORE1 に切り戻る', 'PC・CORE1', 'PC で `ping -t 10.1.30.10` を流し続ける / CORE1 の電源を入れる / CORE1 で `show standby brief`', 'PC: Request timed out の行の数 / CORE1: Vl10 の行の State 列', '損失 3 回以内、preempt で CORE1 が Active'],
  ];
  const ST = [
    ['ST-01', '業務試験', '正常', '業務システムにログインし、データを更新できる', 'PC', 'ブラウザで業務システムを開き、ログイン・更新', '画面の表示', 'ログインと更新ができる'],
    ['ST-02', '性能試験', '正常', '拠点と本社の間のスループット', '拠点 PC・本社の試験サーバ', '試験サーバで `iperf3 -s` / 拠点 PC で `iperf3 -c 10.1.30.50 -t 30 -P 4`', '最後の [SUM] 行の receiver の Bitrate', '要件の 100 Mbits/sec 以上'],
    ['ST-03', '運用試験', '障害', 'リンク断を監視サーバが検知する', 'SW1・監視サーバ', 'SW1 の Gi1/0/49 で `shutdown`', '監視サーバの SNMP トラップ（linkDown）の受信と通知', '1 分以内に受信し、担当者に通知が届く'],
    ['ST-04', '運用試験', '正常', 'syslog が届き、時刻が合っている', 'CORE1・syslog サーバ', 'CORE1 で `configure terminal` / `end`', 'syslog サーバの %SYS-5-CONFIG_I の行と時刻', '受信し、時刻のずれが 1 秒以内'],
    ['ST-05', '運用試験', '正常', 'NTP サーバと同期している', '全機器', '`show ntp status`', '1 行目（Clock is synchronized）と stratum', 'synchronized'],
    ['ST-06', '運用試験', '正常', '設定を取得して、予備機に戻せる', '管理サーバ・予備機', '管理サーバで設定を取得 / 予備機に設定を戻す / 予備機で `show running-config`', '取得した設定と、予備機の設定の diff', '差分なし（機器名・管理 IP を除く）'],
    ['ST-07', 'セキュリティ試験', '異常', '許可していない端末から管理アクセスできない', '業務 PC・CORE1', '業務 PC で `ssh 10.2.99.2` / CORE1 で `show access-lists VTY-IN`', 'PC: ssh の結果 / CORE1: deny 行の matches', '接続できず、deny 行の matches が増える'],
    ['ST-08', '長時間試験', '正常', '24 時間の連続通信で損失がない', 'PC・全機器', 'PC で `ping -t 10.1.30.10` を 24 時間流す / 開始と終了で `show interfaces`', 'PC: Ping statistics の Lost / 全機器: input errors・CRC', '損失 0、エラーの増加なし'],
  ];

  // 節「観点マトリクス」の後ろに「一般的な試験観点表」、その後ろに「試験項目の書き方と記録」
  NW.addSecAfter('test-coverage', '観点マトリクス', { h: '一般的な試験観点表（単体・結合・総合）', parts: [{ fig: scope, memo: 'test-coverage:7', body: {
    need: '観点マトリクスで「冗長」「運用」の列を作っても、工程ごとに何を確かめるかが決まっていないと、同じ確認を何度も行ったり、1 台の設定の誤りを全体の試験で初めて見つけたりします。',
    what: '試験を 3 つの工程に分け、工程ごとに観点と試験項目を表にします。単体試験は結線前の機器 1 台ずつ、設定をパラメータシートと照合します。結合試験は全機器を結線した状態で、接続試験・プロトコル試験・ルーティング試験・疎通試験・経路試験・サービス試験・冗長化試験に分けて、基本設計どおりかを確かめます。総合試験は要件定義書の項目を、業務試験・性能試験・運用試験・セキュリティ試験・長時間試験に分けて、システム全体で確かめます。試験種別の一覧と、工程ごとの観点表を下に置きます。下の 3 つの表は、拠点（PC・SW1・CORE1/CORE2・RT1）を構築するときの一般的な例です。',
    result: '設定の誤りは単体試験で、機器間の不一致や切替の不具合は結合試験で、要件（帯域・監視・業務の通信）を満たさないことは総合試験で見つかり、NG の原因をその工程の範囲に絞って探せます。監視・ログ・時刻を結合試験に入れる案件もあるので、どの工程で行うかは試験計画書で決めます。',
    check: '各表の「機器」「コマンド・操作」「見る箇所」の列が、実際に試験で実行するコマンドと出力の位置です。結果はすべて出力を保存して残します。',
  } }] });
  const sec = L.secs.find(x => x.h === '一般的な試験観点表（単体・結合・総合）');
  sec.parts.push(
    { h: '試験種別の一覧', body: kindTable },
    { h: '単体試験の観点表（機器 1 台ごと、結線前）', body: vt(UT) },
    { h: '結合試験の観点表（接続・プロトコル・ルーティング・疎通・経路・サービス・冗長化）', body: vt(IT) },
    { h: '総合試験の観点表（システム全体）', body: vt(ST) },
  );
  NW.addSecAfter('test-coverage', '一般的な試験観点表（単体・結合・総合）', { h: '試験項目の書き方と記録', fig: itemRow, memo: 'test-coverage:8', body: {
    need: '試験項目が「LAG を確認する」だけだと、人によって見るコマンドと合格の基準が変わります。結果を「OK」とだけ書くと、後から何を見て合格にしたかを示せません。',
    what: '試験項目 1 行に、前提・機器・コマンド・見る箇所・合格の基準を書きます。実施したら出力をファイルに保存し（エビデンス）、結果欄に合否とファイル名を書きます。',
    result: '別の人が行っても同じ判定になり、障害が起きたときに「構築時にはこの状態だった」と出力で比べられます。',
    check: '試験項目書の全行に、合否とエビデンスのファイル名があるか。NG の行は、是正の内容と再試験の結果が同じ行（または再試験の行）に残っているか。',
  } });

  // 先頭に「試験工程とは」
  NW.addLearnIntro({ 'test-coverage': [{ h: '試験の工程と試験観点とは', fig: vModel, memo: 'test-coverage:6', body: {
    need: 'NW の構築では、要件・基本設計・パラメータシートと段階的に決めたことを、構築のあとにすべて確かめる必要があります。まとめて最後に試すと、NG が出たときに原因が設定・結線・設計のどこにあるのか分かりません。',
    what: '設計の工程ごとに対応する試験の工程を決めます。詳細設計（パラメータシート）は単体試験で、基本設計（構成・冗長方式・通信の要件）は結合試験で、要件定義（業務の通信・帯域・運用などの要件）は総合試験で確かめます。',
    result: '小さい範囲から順に確かめるので、総合試験で NG が出ても、単体・結合で確かめ済みの部分を除いて原因を探せます。',
    check: '試験計画書に工程ごとの範囲と開始の条件（前の工程の NG がすべて是正済み）が書いてあるか。',
  } }] });

  // 概要の要点とつまずきに足す
  L.lead = L.lead.replace('</ul>', '<li>試験は単体（結線前の機器 1 台）→ 結合（全機器を結線して接続・プロトコル・ルーティング・経路・冗長化の各試験）→ 総合（要件定義書の項目をシステム全体で）の順に行います。</li><li>試験項目には機器・コマンド・見る箇所・合格の基準を書き、出力をエビデンスとして残します。</li></ul>');
  L.pitfalls = (L.pitfalls || []).concat([
    '単体試験を省き、設定の誤りを結合試験の疎通 NG から探す（原因の範囲が広く、切り分けに時間がかかる）。',
    '試験項目に「確認する」とだけ書き、見る箇所と合格の基準を書かない。',
    '冗長の試験で、通信を流さずに機器を止める（断時間を測れない）。',
  ]);
})();
