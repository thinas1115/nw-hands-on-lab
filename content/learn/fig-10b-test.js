// 試験観点（test-coverage）を深める: NW 構築の試験の種類（官公庁の調達仕様書・JANOG・JPNIC の比較）、試験観点表の記入例、
// 試験項目 1 行の書き方とエビデンス。docs/research/design/test-coverage.md の「図にする動作」6〜8
// 試験の種類と確認項目の名前は、下の KIND・ITEM の資料（本文を読んだもの）にあるものだけを使い、名前の後ろに [出典] を付ける。
// 記入例（機器・コマンド・値）、観点の 4 分類（正常・異常・障害・復旧）、基準の資料の列は独自の整理で、出典はない
(function () {
  const { svg, t, box, wire, arrow, dev, term, termH, termAt, termMark, table, panels, note, noteH, wrap, zone, esc, C } = NW.K;
  // 折り返し。先頭 * の太字の行は、折り返した後の行も太字のままにする
  const wrapLines = (lines, w) => lines.flatMap(l => { const b = l.startsWith('*'); return [].concat(wrap(b ? l.slice(1) : l, w)).map(y => b ? '*' + y : y); });
  const L = NW.learn['test-coverage'];
  if (!L) { console.warn('test-coverage の教材がありません'); return; }

  // 出典（記号 → 資料）。試験の種類を比べる資料（KIND）と、試験項目・測り方の資料（ITEM）
  const KIND = [
    ['開成町', '開成町 新庁舎ネットワークシステム等構築業務委託 調達仕様書（2019）', 'https://www.town.kaisei.kanagawa.jp/div/zaimu/pdf/tyousyaNW/NW-siyosyo.pdf'],
    ['三重県', '三重県情報ネットワーク 設計・構築・運用保守業務 詳細仕様書', 'http://www.pref.mie.lg.jp/common/content/001193290.pdf'],
    ['守口市', '守口市 庁内ネットワーク更新業務実施事業 構築仕様書（2026）', 'https://www.city.moriguchi.osaka.jp/material/files/group/7/02_r8chounainetwork_shiyousho_kouchiku_.pdf'],
    ['長久手市', '長久手市 庁内ネットワーク機器更新事業 仕様書（2021）', 'https://www.city.nagakute.lg.jp/material/files/group/4/02_network-shiyousho.pdf'],
    ['沖縄国保連', '沖縄県国民健康保険団体連合会 情報系・検索系 NW 機器更改及び構築等 調達仕様書（2022）', 'https://www.okikoku.or.jp/official/upload/2022/05/11_choutatsushiyousyo_20220520.pdf'],
    ['防災庁', 'デジタル庁 防災庁のガバメントソリューションサービスへの移行に係るネットワーク環境構築及び保守 調達仕様書（2026）', 'https://www.digital.go.jp/assets/contents/node/basic_page/field_ref_resources/a6ef7176-6cb9-42fe-bf1a-a70322f49800/27d912f3/20260814_procurement_public_notice_outline_04.pdf'],
    ['JANOG27.5', 'JANOG27.5「ネットワーク機器のベンチマーキング試験」（NTT コミュニケーションズ・シスコシステムズ）', 'https://www.janog.gr.jp/meeting/janog27.5/doc/janog27_5-benchmark-pub-nishizuka.pdf'],
    ['JANOG37.5', 'JANOG37.5「やっておこう？あんな試験こんな試験」', 'https://www.janog.gr.jp/meeting/janog37.5/doc/janog37.5_test-bof-hiraya.pdf'],
    ['IW2019', 'Internet Week 2019「ネットワーク機器検証のベストプラクティス」（JPNIC）', 'https://www.nic.ad.jp/ja/materials/iw/2019/proceedings/s12/s12-ohkubo.pdf'],
  ];
  const ITEM = [
    ['Cisco HA', 'Cisco Campus Network High Availability Recovery Design Guide（障害と復旧の試験）', 'https://www3-realm.cisco.com/en/US/docs/solutions/Enterprise/Campus/HA_recovery_DG/campusRecovery.pdf'],
    ['RFC 2544', 'RFC 2544 Benchmarking Methodology for Network Interconnect Devices', 'https://www.rfc-editor.org/rfc/rfc2544.html'],
    ['RFC 6349', 'RFC 6349 Framework for TCP Throughput Testing', 'https://rfc-editor.org/rfc/rfc6349.html'],
    ['RFC 6815', 'RFC 6815 Applicability Statement for RFC 2544: Use on Production Networks Considered Harmful', 'https://www.rfc-editor.org/rfc/rfc6815.html'],
  ];
  const srcList = list => `<ul class="learn-src">${list.map(([k, n, u]) => `<li>[${esc(k)}] <a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>`;

  // 試験の構成図（PC・SW1・CORE1/CORE2・RT1・本社）。zones: 機器ごとの枠
  const topo = (cy, o = {}) => {
    const c = { c: 'k' };
    let s = '';
    s += wire(82, cy, 118, cy, c);
    s += wire(182, cy - 10, 228, cy - 38, c) + wire(182, cy - 3, 228, cy - 31, c);   // Po1（2 本）
    s += wire(182, cy + 6, 228, cy + 34, c);
    s += wire(288, cy - 28, 288, cy + 28, c);                                        // CORE1–CORE2
    s += wire(292, cy - 42, 331, cy - 10, c) + wire(292, cy + 42, 331, cy + 10, c);
    s += wire(385, cy, 401, cy, c);
    s += t(204, cy - 34, 'Po1', { size: 11, anchor: 'end', fill: C.sub, bold: true });
    if (o.zones) [[60, cy, 58, 60], [150, cy, 76, 56], [260, cy - 42, 76, 56], [260, cy + 42, 76, 56], [355, cy, 72, 56]].forEach(([x, y, w, h]) => { s += zone(x - w / 2, y - h / 2 + 2, w, h, null, 'b'); });
    if (o.down) s += t(300, cy - 54, '✕', { size: 16, bold: true, fill: C.red, anchor: 'middle' }) + t(312, cy - 60, '電源断', { size: 11, fill: C.red });
    if (o.flow) s += arrow(60, cy - 78, 440, cy - 78, { c: 'b' }) + t(250, cy - 86, o.flow, { size: 11, anchor: 'middle', fill: C.blue, bold: true });
    s += dev(60, cy, 'pc', 'PC') + dev(150, cy, 'switch', 'SW1') + dev(260, cy - 42, 'l3', 'CORE1') + dev(260, cy + 42, 'l3', 'CORE2') + dev(355, cy, 'router', 'RT1') + dev(445, cy, 'cloud', '本社', { sub: o.sub || '業務サーバ' });
    return s;
  };

  // ================================================================ 開成町の調達仕様書が定める試験の種類（§7(3) 試験設計）
  const vModel = (() => {
    const P = panels(4, { dir: 'v', arrow: false, h: 230, heads: ['単体試験', '結合試験', '通信試験', '業務試験'] });
    let s = P.s;
    const notes = [
      ['*「ハードウェア単体の', '*動作確認及び設定値', '*の確認」', '（§7(3)①）'],
      ['*「ネットワークの構築後', '*（機器を相互に接続', '*した状態）に、各機器', '*のインターフェース及び', '*プロトコル等の状態確認」', '（§7(3)②）'],
      ['*「ネットワークを介した', '*通信可否の確認」', 'アクセス SW・AP に', 'つないだ試験端末から', 'GW・サーバ等へ PING', '（§7(3)③）'],
      ['*「ネットワークを利用', '*している業務システム', '*の検証」', '（§7(3)④）'],
    ];
    const opt = [{ zones: true }, {}, { flow: 'PING（試験端末 → サーバ）' }, { flow: '業務システムの通信' }];
    P.ys.forEach((y0, k) => { s += topo(y0 + 140, opt[k]) + note(500, y0 + 36, 196, notes[k]); });
    const lines = wrapLines(['*開成町の調達仕様書（§7(3) 試験設計）は、この 4 つの試験の手順書を作ることを求め、それぞれの範囲を「」の文で定めている。', '図の構成（機器名）は記入例のための独自の構成で、仕様書の構成ではない。'], 670);
    const ny = P.ys[3] + P.h + 10;
    s += note(20, ny, 680, lines);
    return svg(720, ny + noteH(lines.length) + 6, s, '開成町の調達仕様書が定める試験の種類');
  })();

  // ================================================================ 障害試験と性能試験で確かめる範囲（記入例の構成）
  const scope = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 250, heads: ['障害試験: 止めたときと、戻したとき', '性能試験: 通信の量'] });
    let s = P.s;
    const notes = [
      ['*障害と復旧 [Cisco HA]', 'リンク断（2 心とも、', 'Tx 側だけ、Rx 側だけ）', '機器の電源断', 'それぞれの復旧', '*切替の時間 [Cisco HA]', '損失したパケット数', '× 送信の間隔'],
      ['*TCP スループット', '*[RFC 6349]', '端末間で TCP を流す', '*機器の転送性能', '*[RFC 2544]', 'Throughput・Latency・', 'Frame loss rate ほか', '隔離した試験環境で', '測る [RFC 6815]'],
    ];
    const opt = [{ down: true, sub: '試験サーバ' }, { flow: 'TCP（iperf3）', sub: '試験サーバ' }];
    P.ys.forEach((y0, k) => { s += topo(y0 + 140, opt[k]) + note(500, y0 + 36, 196, notes[k]); });
    return svg(720, P.ys[1] + P.h + 6, s, '障害試験と性能試験で確かめること（記入例の構成）');
  })();

  // ================================================================ 試験項目 1 行と、その結果（エビデンス）
  const itemRow = (() => {
    let s = '';
    const rows = [['欄', 'この項目の記入例'], ['No', 'IT-04'], ['試験の種類', '結合試験'], ['確認項目', 'インターフェース及びプロトコル等の状態確認 [開成町]'], ['観点', '正常'], ['試験項目', 'SW1–CORE1 間の Po1 で、LACP で 2 本のメンバがどちらも束ねられている'], ['前提', 'SW1・CORE1 に Po1 の設定を投入済み、Gi1/0/49・Gi1/0/50 を結線済み'], ['機器', 'SW1'], ['コマンド', 'show etherchannel summary'], ['見る箇所', 'Group 1 の行の Port-channel 列と Ports 列'], ['合格の基準', 'Po1 が (SU)、Gi1/0/49 と Gi1/0/50 がどちらも (P)'], ['基準の資料', 'パラメータシート（Po1 のメンバのポート）※']];
    s += table(20, 0, [130, 550], rows, { rh: 28, size: 12, boldCol: 0 });
    const ty = rows.length * 28 + 40;
    const out = ['#SW1#show etherchannel summary', 'Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        S - Layer2      U - in use', '', 'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------', '1      Po1(SU)         LACP      Gi1/0/49(P) Gi1/0/50(P)'];
    s += t(20, ty - 10, 'SW1 で実行した結果（エビデンスとして保存する）', { size: 12, bold: true });
    s += term(20, ty, 440, out);
    const A = termAt(20, ty), bot = ty + termH(out.length);
    s += termMark(A, out[7], 7, 33, 56, '② メンバの状態: (P) = 束ねられている', { down: bot + 24, bold: true, sub: '(s)(I)(D) なら不合格。対向の mode・速度を見直す' });
    s += termMark(A, out[7], 7, 7, 14, '① Po1 の状態: (SU) = L2 で使用中', { down: bot + 76, bold: true, sub: '(SD) なら不合格' });
    const ny = bot + 126;
    const lines = wrapLines(['*判定: ① が (SU)、② が 2 本とも (P) なので合格。結果欄に「OK」と、保存した出力のファイル名を書く。', '見る箇所と合格の基準が書いてあるので、別の人が行っても同じ判定になる。', '※ 欄の組み方と記入例の値は独自の整理。守口市の仕様書は、試験ごとに目的・前提条件・手順・期待結果・合否判定基準を明記することを求めている。'], 670);
    s += note(20, ny, 680, lines);
    return svg(720, ny + noteH(lines.length) + 6, s, '試験項目の 1 行と、その結果');
  })();

  // ================================================================ 試験の分類（出典ごとの有無）
  // ✓ = その資料に試験の名前（工程・試験計画書の項目）としてある。△ = 独立した試験ではなく、別の試験の中の項目や検証の観点としてある
  const CLS = [
    ['単体試験', '✓', '✓（単体テスト）', '✓', '', '✓（単体/結合テスト）', '', '✓', '✓（単体検証試験）', '✓（ルータ単体試験）'],
    ['結合試験', '✓', '✓（結合テスト）', '✓', '', '✓（単体/結合テスト）', '✓（結合テスト）', '✓', '✓（構成（結合）検証試験）', '✓'],
    ['通信・接続試験', '✓（通信試験）', '✓（通信テスト）', '✓（接続試験）', '', '', '', '△（結合試験の中の接続試験）', '', ''],
    ['機能試験', '', '', '', '✓', '', '', '', '', '△（検証の観点「機能要件」）'],
    ['総合試験', '', '✓（総合テスト）', '✓', '', '', '✓（総合テスト）', '', '', ''],
    ['障害試験', '', '✓（障害テスト）', '✓', '✓（故障試験）', '', '', '△（結合試験の中）', '△（構成（結合）検証試験の中）', ''],
    ['冗長切替試験', '', '', '✓', '', '', '', '', '', ''],
    ['性能試験', '', '△（性能を確かめる試験計画）', '△（試験項目「通信性能」）', '✓（性能試験（負荷試験など））', '', '✓（負荷試験）', '△（単体試験の中の性能検証）', '△（単体検証試験の Performance）', '△（検証の観点「性能・スケーラビリティ」）'],
    ['長時間の安定性', '', '', '', '', '', '', '', '△（単体検証試験の Aging）', ''],
    ['運用試験', '', '✓（運用テスト）', '✓（運用テスト（顧客受入テスト））', '✓', '✓（運用テスト）', '✓（試験運用）', '△（結合試験の中）', '✓', '△（検証の観点「運用要件」）'],
    ['業務試験', '✓', '', '', '', '', '', '', '', ''],
    ['脆弱性の確認', '', '', '✓（脆弱性診断）', '', '', '✓（脆弱性検査）', '△（単体試験の中のセキュリティ検証）', '', ''],
  ];
  const clsTable = `<div class="learn-vt-wrap"><table class="learn-vt kinds src"><tr><th>試験</th>${KIND.map(([k]) => `<th>${esc(k)}</th>`).join('')}</tr>${CLS.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;

  // ================================================================ 試験観点表の記入例（HTML の表）
  // コマンド・操作の列: ' / ' で区切った手順に番号を付け、`...` をコードにする
  const steps = c => { const a = c.split(' / ').map(x => esc(x).replace(/`([^`]+)`/g, '<code>$1</code>')); return a.length > 1 ? a.map((x, i) => `${i + 1}. ${x}`).join('<br>') : a[0]; };
  // 列: No / 確認項目 / 観点 / 試験項目 / 機器 / コマンド・操作 / 見る箇所 / 合格の基準 / 基準の資料（1 列 1 意味）
  // 確認項目の名前は資料にあるもの（後ろに出典）。観点（正常 / 異常 / 障害 / 復旧）は独自の整理
  const vt = (rows) => `<div class="learn-vt-wrap"><table class="learn-vt"><tr><th>No</th><th>確認項目 [出典]</th><th>観点</th><th>試験項目</th><th>機器</th><th>コマンド・操作</th><th>見る箇所</th><th>合格の基準</th><th>基準の資料</th></tr>${rows.map(r => `<tr>${r.map((c, j) => `<td>${j === 5 ? steps(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const UT = [
    ['UT-01', '設定値の確認 [開成町]', '正常', '投入した設定がパラメータシートどおりで、余計な設定がない', '全機器', '`show running-config`', '全行（パラメータシートから作った設定ファイルと diff を取る）', '差分なし', 'パラメータシート'],
    ['UT-02', 'ハードウェア単体の動作確認 [開成町]', '正常', '電源ユニット・ファンが正常', '全機器', '`show environment all`', 'Power Supply と Fan の Status 列', 'すべて OK（Good）', '機器の取扱説明書'],
    ['UT-03', 'ハードウェア単体の動作確認 [開成町]', '正常', 'コンソールからログインできる', '全機器', '保守端末をコンソールポートに直結 / ユーザ名とパスワードを入力', 'プロンプトの表示', '特権モードのプロンプト（CORE1#）が出る', 'パラメータシート（ローカルユーザ）'],
    ['UT-04', 'ハードウェア単体の動作確認 [開成町]', '正常', '搭載したモジュールが認識されている', '全機器', '`show inventory`', 'NAME と PID の行', '発注した型番のモジュールがすべて出る', '機器一覧'],
    ['UT-05', 'ハードウェア単体の動作確認 [開成町]', '正常', '起動時にエラーのログが出ていない', '全機器', '`show logging`', 'バッファのログの重大度（%FACILITY-n-）', '重大度 0〜3 のログがない', '試験計画書'],
    ['UT-06', '設定値の確認 [開成町]', '正常', '再起動後に、投入した設定で起動する', '全機器', '`copy running-config startup-config` / `reload` / `show running-config`', '全行（再起動前の出力と diff を取る）', '差分なし', 'パラメータシート'],
  ];
  const IT = [
    ['IT-01', 'インターフェース等の状態確認 [開成町]', '正常', '結線が結線表どおり', '全機器', '`show cdp neighbors`', 'Device ID・Local Intrfce・Port ID 列', '対向機器・自ポート・対向ポートが一致', '結線表'],
    ['IT-02', 'インターフェース等の状態確認 [開成町]', '正常', '速度・デュプレックス', '全機器', '`show interfaces status`', '使用ポートの行の Duplex 列と Speed 列', 'a-full・a-1000（固定の指定なら full・1000）', 'パラメータシート（IF の速度）'],
    ['IT-03', 'インターフェース等の状態確認 [開成町]', '正常', 'インターフェースのエラーが増えない', '全機器', '試験の前に `show interfaces` / 試験の後に `show interfaces`', 'input errors・CRC・output errors', '試験の前後で増加なし', '試験計画書'],
    ['IT-04', 'プロトコル等の状態確認 [開成町]', '正常', 'SW1–CORE1 間の Po1 で、LACP で 2 本のメンバがどちらも束ねられている', 'SW1', '`show etherchannel summary`', 'Group 1 の行の Port-channel 列と Ports 列', 'Po1 が (SU)、Gi1/0/49・Gi1/0/50 が (P)', 'パラメータシート（Po1 のメンバ）'],
    ['IT-05', 'インターフェース等の状態確認 [開成町]', '正常', 'トランクに指定した VLAN だけが通る', 'SW1', '`show interfaces trunk`', 'Vlans allowed and active in management domain の Po1 の行', '10,20,99 だけ', 'パラメータシート（許可 VLAN）'],
    ['IT-06', '冗長構成動作 [守口市]', '正常', 'VLAN 10 のルートブリッジが CORE1', 'SW1', '`show spanning-tree vlan 10`', 'Root ID の Address', 'CORE1 の MAC アドレス', 'パラメータシート（STP の優先度）'],
    ['IT-07', '冗長構成動作 [守口市]', '正常', 'ループになる経路の 1 か所がブロックされている', 'CORE2', '`show spanning-tree vlan 10`', 'SW1 向きのポートの行の Role 列と Sts 列', 'Altn・BLK', '詳細設計書（ブロックするポート）'],
    ['IT-08', '冗長構成動作 [守口市]', '正常', 'HSRP で CORE1 が Active、CORE2 が Standby', 'CORE1・CORE2', '`show standby brief`', 'Vl10 の行の State 列', 'CORE1 が Active、CORE2 が Standby', 'パラメータシート（HSRP の優先度）'],
    ['IT-09', 'ルーティング機能 [守口市]', '正常', 'OSPF で RT1 とネイバーが確立している', 'CORE1・CORE2', '`show ip ospf neighbor`', 'RT1 のルータ ID の行の State 列', 'FULL', 'パラメータシート（OSPF）'],
    ['IT-10', 'ルーティング機能 [守口市]', '正常', '本社の経路を OSPF で受信している', 'CORE1・CORE2', '`show ip route 10.1.30.0`', 'Known via の行と、次のホップ', '"ospf 1" で学習、次のホップが RT1', '詳細設計書（経路表の期待値）'],
    ['IT-11', 'ルーティング機能 [守口市]', '正常', 'RT1 は拠点への経路で CORE1 を優先する', 'RT1', '`show ip route 10.2.10.0`', '次のホップの行', '次のホップが CORE1（10.2.0.2）だけ', 'パラメータシート（OSPF のコスト）'],
    ['IT-12', 'ルーティング機能 [守口市]', '正常', '拠点 PC から本社への行きの通信が CORE1 と RT1 を通る', 'PC（10.2.10.21）', '`tracert -d 10.1.30.10`', '1 ホップ目と 2 ホップ目のアドレス', '1 ホップ目が 10.2.10.2（CORE1）、2 ホップ目が 10.2.0.1（RT1）', '通信の表'],
    ['IT-13', 'ルーティング機能 [守口市]', '正常', '本社から拠点 PC への戻りの通信も CORE1 を通る', '業務サーバ（10.1.30.10）', '`tracert -d 10.2.10.21`', '拠点 PC の 1 つ前のホップ', '10.2.0.2（CORE1 の RT1 側）', '通信の表'],
    ['IT-14', '通信試験（PING 疎通）[開成町]', '正常', '拠点 PC から本社の業務サーバに届く', 'PC（10.2.10.21）', '`ping 10.1.30.10`', 'Ping statistics の行の Lost', 'Lost = 0', '通信の表（許可する通信）'],
    ['IT-15', 'セキュリティ設定 [守口市]', '異常', 'ゲスト VLAN から社内には届かない', 'ゲスト PC（10.2.20.5）・CORE1', 'ゲスト PC で `ping 10.1.30.10` / CORE1 で `show access-lists GUEST-IN`', 'PC: Ping statistics の Lost / CORE1: deny 行の matches', 'Lost = 4、deny 行の matches が 4 増える', '通信の表（止める通信）'],
    ['IT-16', '運用管理機能 [守口市]', '正常', '管理 PC から SSH でログインできる', '管理 PC・全機器', '`ssh admin@<管理 IP>`', 'ログインの結果', 'パスワード認証のあとプロンプトが出る', 'パラメータシート（管理 IP・ユーザ）'],
    ['IT-17', '運用管理機能 [守口市]', '正常', 'syslog がサーバに届く', 'CORE1・syslog サーバ', 'CORE1 で `configure terminal` / `end`', 'syslog サーバの %SYS-5-CONFIG_I の行', '受信している', 'パラメータシート（syslog サーバ）'],
    ['IT-18', '運用管理機能 [守口市]', '正常', 'NTP サーバと同期している', '全機器', '`show ntp status`', '1 行目', 'Clock is synchronized', 'パラメータシート（NTP サーバ）'],
    ['IT-19', '運用管理機能 [守口市]', '正常', 'リンク断の SNMP トラップが監視サーバに届く', 'SW1・監視サーバ', 'SW1 の Gi1/0/49 で `shutdown`', '監視サーバのトラップの一覧', 'linkDown を受信している', 'パラメータシート（SNMP）'],
    ['IT-20', 'バックアップ・リストア試験 [沖縄国保連]', '正常', '設定を管理サーバに取得し、予備機に戻せる', '管理サーバ・予備機', '管理サーバで設定を取得 / 予備機に設定を戻す / 予備機で `show running-config`', '取得した設定と、予備機の設定の diff', '差分なし（機器名・管理 IP を除く）', '試験計画書'],
  ];
  const FT = [
    ['FT-01', 'リンク断 [Cisco HA]', '障害', 'Po1 のメンバ 1 本の断で通信が続く', 'PC・SW1', 'PC で `ping -t 10.1.30.10` を流し続ける / SW1 の Gi1/0/49 のケーブルを抜く / SW1 で `show etherchannel summary`', 'PC: Request timed out の行の数 / SW1: Group 1 の行の Ports 列', '途切れ回数が基準以内、Gi1/0/49 が (D)、Po1 は (SU) のまま', '非機能要件（切替の時間）'],
    ['FT-02', 'リンクの復旧 [Cisco HA]', '復旧', 'メンバを戻すと再び束ねられる', 'PC・SW1', 'ping を流したまま Gi1/0/49 のケーブルを戻す / `show etherchannel summary`', 'PC: Request timed out の行の数 / SW1: Ports 列', '途切れ回数が基準以内、Gi1/0/49 が (P)', '非機能要件（切替の時間）'],
    ['FT-03', 'リンク断 [Cisco HA]', '障害', 'Po1 の両方の断で、STP により CORE2 経由に切り替わる', 'PC・CORE2', 'PC で `ping -t 10.1.30.10` を流し続ける / Gi1/0/49・Gi1/0/50 のケーブルを抜く / CORE2 で `show spanning-tree vlan 10`', 'PC: Request timed out の行の数 / CORE2: SW1 向きのポートの Role 列と Sts 列', '途切れ回数が基準以内、Desg・FWD に変わる', '非機能要件（切替の時間）'],
    ['FT-04', 'リンク断 [Cisco HA]', '障害', 'RT1–CORE1 のリンク断で、経路が CORE2 経由に変わる', 'PC', 'PC で `ping -t 10.1.30.10` を流し続ける / RT1–CORE1 のケーブルを抜く / PC で `tracert -d 10.1.30.10`', 'PC: Request timed out の行の数 / tracert の 2・3 ホップ目', '途切れ回数が基準以内、2 ホップ目が CORE2、3 ホップ目が 10.2.0.5（RT1 の CORE2 側）', '非機能要件（切替の時間）・通信の表'],
    ['FT-05', '機器の電源断 [Cisco HA]', '障害', 'CORE1 の電源断で CORE2 が Active になる', 'PC・CORE2', 'PC で `ping -t 10.1.30.10` を流し続ける / CORE1 の電源を切る / CORE2 で `show standby brief`', 'PC: Request timed out の行の数 / CORE2: Vl10 の行の State 列', '途切れ回数が基準以内、CORE2 が Active', '非機能要件（切替の時間）'],
    ['FT-06', '機器の復旧 [Cisco HA]', '復旧', 'CORE1 の復旧で CORE1 が Active に戻る', 'PC・CORE1', 'ping を流したまま CORE1 の電源を入れる / CORE1 で `show standby brief`', 'PC: Request timed out の行の数 / CORE1: Vl10 の行の State 列', '途切れ回数が基準以内、CORE1 が Active', 'パラメータシート（preempt）・非機能要件'],
    ['FT-07', '—（独自の整理）', '障害', '電源ケーブルを 1 本抜いても稼働する', 'CORE1・CORE2', 'PS1 の電源ケーブルを抜く / `show environment power`', 'PS1 と PS2 の Status 列', 'PS1 が Bad・PS2 が Good で、機器は再起動しない', '基本設計書（電源の冗長）'],
  ];
  const PT = [
    ['PT-01', 'TCP スループット [RFC 6349]', '正常', '拠点と本社の間のスループット', '拠点 PC・本社の試験サーバ', '試験サーバで `iperf3 -s` / 拠点 PC で `iperf3 -c 10.1.30.50 -t 30 -P 4`', '最後の [SUM] 行の receiver の Bitrate', '要件の値以上（例: 100 Mbits/sec）', '非機能要件（通信の量）'],
    ['PT-02', '長時間の安定性（Aging）[JANOG37.5]', '正常', '24 時間の連続通信で損失・エラーがない', 'PC・全機器', 'PC で `ping -t 10.1.30.10` を 24 時間流す / 開始と終了で `show interfaces`', 'PC: Ping statistics の Lost / 全機器: input errors・CRC', '損失 0、エラーの増加なし', '試験計画書'],
  ];

  // 節「観点マトリクス」の後ろに「NW 構築の試験の分類（出典つき）」と「試験観点表の記入例」、その後ろに「試験項目の書き方と記録」
  // 表だけの組は 4 欄の本文にならないので、節を足したあとで parts に入れる
  NW.addSecAfter('test-coverage', '観点マトリクス', { h: 'NW 構築の試験の分類（出典つき）', parts: [] });
  L.secs.find(x => x.h === 'NW 構築の試験の分類（出典つき）').parts.push(
    { h: '資料ごとの試験の分類', body: `<p>NW 構築の試験の種類を、本文を読んだ官公庁・団体の調達仕様書 6 つと、JANOG・Internet Week の発表 3 つで比べた表です。✓ はその資料に試験の名前としてあるもの、△ は別の試験の中の項目や検証の観点としてあるもの、空欄はその資料にないものです。結合試験は 9 つのうち 8 つ、単体試験は 7 つにあります。障害試験は 3 つに試験の名前として、2 つに別の試験の中の項目としてあります。総合試験は 3 つにあります。NW 構築の試験の種類と中身を全国共通で定めた規格は見つかりませんでした。試験の種類と中身は、調達仕様書ごとに発注者が定めています。</p>${clsTable}${srcList(KIND)}` },
  );
  NW.addSecAfter('test-coverage', 'NW 構築の試験の分類（出典つき）', { h: '試験観点表の記入例（単体・結合・障害・性能）', parts: [{ fig: scope, memo: 'test-coverage:7', body: {
    need: '試験の分類だけでは、どの機器でどのコマンドを実行し、出力のどこを見て合格にするかが決まりません。',
    what: '試験の種類（単体試験・結合試験・障害試験・性能試験）ごとに、確認項目・観点・試験項目・機器・コマンド・見る箇所・合格の基準・基準の資料を 1 行ずつ書きます。下の 4 つの表は、この図の拠点（PC・SW1・CORE1/CORE2・RT1）を例にした記入例です。障害試験は通信を流したまま止め、損失したパケット数から切替の時間を出します（Cisco の設計ガイドの方法）。ping を 1 秒間隔で流す記入例では、時間は 1 秒単位でしか分かりません。',
    result: '確認項目の列で抜けを、観点の列で正常・異常・障害・復旧の偏りを見つけられます。基準の資料の列で、合格の基準がどの資料のどの値から来ているかを追えます。',
    check: '確認項目の名前と試験の種類だけが、資料に基づいています（名前の後ろの [ ] が出典）。障害試験の項目と切替の時間の出し方は Cisco の設計ガイド、性能試験の測り方は RFC によります。記入例の機器・コマンド・値、観点の 4 分類、基準の資料の列は独自の整理で、出典はありません。',
  } }] });
  const sec = L.secs.find(x => x.h === '試験観点表の記入例（単体・結合・障害・性能）');
  sec.parts.push(
    { h: '単体試験（記入例）', body: vt(UT) },
    { h: '結合試験（記入例）', body: vt(IT) },
    { h: '障害試験（記入例）', body: vt(FT) },
    { h: '性能試験（記入例）', body: vt(PT) },
    { h: '確認項目の出典', body: `<p>開成町・守口市・沖縄国保連・JANOG37.5 は上の比較表の資料です。障害試験と性能試験の確認項目は次の資料によります。RFC 2544 の試験は隔離した試験環境で行うもので、運用中のネットワークでは使いません（RFC 6815）。</p>${srcList(ITEM)}` },
  );
  NW.addSecAfter('test-coverage', '試験観点表の記入例（単体・結合・障害・性能）', { h: '試験項目の書き方と記録', fig: itemRow, memo: 'test-coverage:8', body: {
    need: '試験項目が「LAG を確認する」だけだと、人によって見るコマンドと合格の基準が変わります。結果を「OK」とだけ書くと、後から何を見て合格にしたかを示せません。',
    what: '試験項目 1 行に、前提・機器・コマンド・見る箇所・合格の基準・基準の資料を書きます。実施したら出力をファイルに保存し（エビデンス）、結果欄に合否とファイル名を書きます。',
    result: '別の人が行っても同じ判定になり、障害が起きたときに「構築時にはこの状態だった」と出力で比べられます。',
    check: '試験項目書の全行に、合否とエビデンスのファイル名があるか。NG の行は、是正の内容と再試験の結果が残っているか。',
  } });

  // 先頭に「試験の種類と試験観点とは」
  NW.addLearnIntro({ 'test-coverage': [{ h: '試験の種類と試験観点とは', fig: vModel, memo: 'test-coverage:6', body: {
    need: '「単体試験」「結合試験」という名前は NW 構築の調達仕様書でも使われますが、何をどの状態で確かめるかを全国共通で定めた規格はありません。試験の範囲を決めずに始めると、機器 1 台で確かめることと、接続した状態で確かめることが混ざります。',
    what: '開成町の NW 構築の調達仕様書は、単体試験を「ハードウェア単体の動作確認及び設定値の確認」、結合試験を「機器を相互に接続した状態」での「インターフェース及びプロトコル等の状態確認」と定めています。続けて、試験端末から PING で通信可否を確かめる通信試験と、業務システムを確かめる業務試験を置いています。',
    result: '試験の種類ごとに、機器 1 台か、接続した状態か、端末からの通信か、という前提がそろいます。試験観点表は、この種類ごとに確認項目を並べて作ります。',
    check: '試験計画書（試験手順書）に、試験の種類ごとの範囲と合否判定基準が書いてあるか。守口市の仕様書は、試験ごとに目的・前提条件・手順・期待結果・合否判定基準を明記することを求めています。',
  } }] });

  // 概要の要点とつまずきに足す
  L.lead = L.lead.replace('</ul>', '<li>NW 構築の調達仕様書は、単体試験（機器単体の動作と設定値）と結合試験（機器を接続した状態での IF・プロトコルの状態）などに分けて試験を求めます。種類の分け方は仕様書ごとに違います（比較は本文の表）。</li><li>試験項目には機器・コマンド・見る箇所・合格の基準と、その基準を取った資料を書き、出力をエビデンスとして残します。</li></ul>');
  L.pitfalls = (L.pitfalls || []).concat([
    '単体試験を省き、設定の誤りを結合試験の疎通 NG から探す。',
    '試験項目に「確認する」とだけ書き、見る箇所と合格の基準を書かない。',
    '障害試験で、通信を流さずに機器を止める（途切れ回数を数えられない）。',
  ]);
})();
