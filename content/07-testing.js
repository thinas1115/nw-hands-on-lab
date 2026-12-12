(function () {
  const P = CLI.pat;
  const num = (v, target, tol) => { const n = parseFloat(String(v).replace(/[,，\s]/g, '').replace(/[^\d.\-]/g, '')); return !isNaN(n) && Math.abs(n - target) <= tol; };

  // ---------------------------------------------------------------- A. 試験観点の網羅
  const coverage = {
    id: 'test-viewpoint-coverage', stage: 7, level: 3, type: 'test', time: '30分',
    title: '試験観点を洗い出す（機能・非機能）',
    skills: ['試験観点', '非機能要求グレード', '正常系/異常系/境界値', '試験レベル'],
    scenario: `
      <p>新拠点 LAN（L3 コア 2 台・アクセス 6 台・無線 AP 20 台・UTM 1 台・WAN 2 回線）を構築します。後輩が作った試験項目表のレビューと、観点の補完を任されました。</p>
      <p>顧客との要件定義書には、機能要件（VLAN 構成、DHCP、無線認証、インターネット接続 など）に加えて、以下の<b>非機能要件</b>が書かれています。</p>
      <ul><li>年間稼働率 99.95% 以上、単一障害で業務停止しないこと、切替時間 60 秒以内</li>
      <li>ピーク時 600Mbps / 800 ユーザで業務アプリの応答に支障がないこと、3 年後 1.5 倍まで機器追加なしで対応</li>
      <li>障害を 5 分以内に監視センタで検知できること、設定は日次でバックアップ</li>
      <li>管理アクセスは管理セグメントからの SSH のみ、操作ログを 1 年保管</li>
      <li>既存拠点からの移行時、業務停止は土曜夜間の 2 時間以内</li></ul>`,
    material: `<div class="section-title" style="margin-top:12px">後輩の試験項目表（抜粋）</div>
      <table class="t"><tr><th>#</th><th>分類</th><th>試験項目</th><th>期待結果</th></tr>
      <tr><td>1</td><td>L2</td><td>各 VLAN の端末から GW へ ping</td><td>応答あり</td></tr>
      <tr><td>2</td><td>DHCP</td><td>各 VLAN の端末で IP 取得</td><td>取得できる</td></tr>
      <tr><td>3</td><td>無線</td><td>社員 SSID に 802.1X で接続</td><td>接続できる</td></tr>
      <tr><td>4</td><td>Internet</td><td>Web サイト閲覧</td><td>閲覧できる</td></tr>
      <tr><td>5</td><td>冗長</td><td>CORE-SW01 電源断</td><td>通信できる</td></tr>
      <tr><td>6</td><td>ACL</td><td>ゲスト VLAN から社内サーバへアクセス</td><td>アクセスできない</td></tr></table>`,
    tasks: [
      { kind: 'multi', title: '非機能要件の識別', q: '次のうち<b>非機能要件</b>に分類されるものをすべて選んでください。',
        options: ['ゲスト SSID の端末は社内セグメントにアクセスできないこと', '単一機器の故障で業務が停止しないこと', 'ピーク時 600Mbps を処理できること', '社員は 802.1X 認証で無線に接続すること', '障害を 5 分以内に検知できること', '3 年後のユーザ数 1.5 倍に機器追加なしで対応できること', '移行時の業務停止は 2 時間以内'],
        answer: [1, 2, 4, 5, 6],
        explain: '「何ができるか」が機能要件、「どの程度の品質で（どれだけ速く・止まらず・守られて・運用しやすく）」が非機能要件です。ゲスト遮断や 802.1X は<b>機能としてのセキュリティ</b>（アクセス制御の仕様）なので機能要件に分類するのが一般的です。一方「管理アクセスの制限」「操作ログ保管」などはセキュリティの非機能要求として扱われます。' },
      { kind: 'multi', title: '観点のフレームワーク', q: 'IPA の「非機能要求グレード」で定義されている<b>大項目</b>をすべて選んでください。（網羅性チェックの軸として、NW の試験設計でもよく使われます）',
        options: ['可用性', '性能・拡張性', '運用・保守性', '移行性', 'セキュリティ', 'システム環境・エコロジー', 'ユーザビリティ', 'コスト'],
        answer: [0, 1, 2, 3, 4, 5],
        explain: '6 大項目: 可用性 / 性能・拡張性 / 運用・保守性 / 移行性 / セキュリティ / システム環境・エコロジー（設置環境・電源・消費電力・温度など）。<b>移行性</b>と<b>システム環境</b>は試験から漏れやすい観点です（例: 移行リハーサル、ラックの電源容量・片系電源での稼働）。' },
      { kind: 'multi', title: '後輩の項目表に足りない観点', q: '上の試験項目表について、<b>不足している観点</b>として指摘すべきものをすべて選んでください。',
        options: ['期待結果が定性的（「通信できる」）で、合否判定の基準（断時間 60 秒以内 等）が無い', '冗長試験が「障害」のみで、「復旧（切り戻り）」が無い。また電源断以外の故障モード（リンク断、プロセス停止、網内断）が無い', '異常系・否定系が少ない（例: 未認証端末が無線に接続できないこと、DHCP スコープ枯渇時の挙動）', '性能（スループット・同時セッション・遅延）の試験が無い', '運用保守性（監視検知、ログ、バックアップ/リストア）の試験が無い', '移行性（移行手順のリハーサル、所要時間、切り戻し）の試験が無い', '試験項目の数が少なすぎるので、とにかく 100 項目以上にする'],
        answer: [0, 1, 2, 3, 4, 5],
        explain: '項目数ではなく<b>観点の網羅</b>が重要です。要件（特に非機能要件）一つひとつに対して「どの試験で確認するか」をひも付けて（トレーサビリティ）、漏れを潰します。' },
      { kind: 'choice', title: '網羅の作り方', q: '試験観点を漏れなく洗い出す方法として最も適切なものは？',
        options: ['経験者の頭の中にあるチェックリストに頼る', '「構成要素（機器・リンク・プロトコル・サービス）」×「観点（機能 正常/異常/境界、性能、可用性、運用保守、セキュリティ、拡張性、移行性）」のマトリクスを作り、セルごとに試験要否と理由を判断する', '前回案件の試験項目表をそのままコピーする', 'ベンダーの機能一覧をすべて試験する'],
        answer: 1, explain: 'マトリクスで「やらない」セルにも<b>理由（例: ベンダー試験で担保済み、要件外）</b>を書いておくと、レビュー時に網羅性を説明できます。前回案件のコピーは、構成・要件の差分が漏れの原因になります。' },
      { kind: 'choice', title: '境界値の観点', q: 'ユーザ VLAN の DHCP スコープは 10.1.10.21〜10.1.10.250（230 個）です。境界値・異常系の観点で追加すべき試験として最も適切なものは？',
        options: ['端末 1 台で IP が取れることを確認する', '230 台目まで払い出せること、231 台目で払い出されない（枯渇時の端末挙動と DHCP サーバ/監視のアラート）ことを、DHCP 負荷ツール等で確認する', 'DHCP サーバを再起動する', 'リース期間を 1 分にする'],
        answer: 1, explain: '境界値（上限ちょうど・上限+1）と、そのとき<b>運用側が気付けるか</b>（スコープ使用率の監視アラート）までセットで確認すると、機能・運用保守の両観点をカバーできます。' },
      { kind: 'multi', title: '試験レベルの区別', q: '次のうち、<b>総合試験（システム全体として要件を満たすかの試験）</b>で実施するのが適切なものをすべて選んでください。',
        options: ['ピーク相当の負荷をかけた状態での業務アプリ応答時間の確認', '各スイッチの各ポートのリンクアップ確認', '負荷をかけた状態での冗長切替（性能×可用性の組み合わせ）', '監視センタで障害アラートが 5 分以内に上がることの確認（監視システムとの連携）', 'コンフィグのタイプミスの有無の確認'],
        answer: [0, 2, 3],
        explain: 'ポート単位のリンク確認やコンフィグ確認は単体試験レベル。総合試験では<b>要件の観点で E2E に</b>確認し、特に「負荷中の切替」「監視連携」など組み合わせの試験が重要です。' },
    ],
    debrief: `
      <h3>試験観点チェックリスト（NW 向け）</h3>
      <table class="t"><tr><th>観点</th><th>例</th></tr>
      <tr><td>機能（正常/異常/境界）</td><td>疎通、VLAN 分離、DHCP 取得/枯渇、認証成功/失敗、ACL 許可/拒否</td></tr>
      <tr><td>性能・拡張性</td><td>スループット、同時セッション、遅延/ジッタ、テーブル容量（MAC/ARP/経路/NAT）、ポート・帯域の余裕、増設手順</td></tr>
      <tr><td>可用性</td><td>機器/リンク/電源/プロセス/網内の各故障と復旧、切替時間、長時間安定性、計画停止（FW 更新）時の影響</td></tr>
      <tr><td>運用・保守性</td><td>監視検知（SNMP/syslog/トラップ）、時刻同期、バックアップ/リストア、ログ保管、保守交換手順</td></tr>
      <tr><td>セキュリティ</td><td>管理アクセス制限、認証/認可/アカウンティング、不要サービス停止、パスワード保護、脆弱性</td></tr>
      <tr><td>移行性</td><td>移行手順リハーサル、所要時間、切り戻し、並行稼働時の経路・アドレス重複</td></tr>
      <tr><td>システム環境</td><td>電源容量、片系電源、温度、ラック・配線、消費電力</td></tr></table>
      <p>合否基準は<b>定量的に</b>（数値・回数・時間）。「通信できる」ではなく「5pps の連続 ping でロス 300 発（60 秒）以内」のように書きます。</p>`,
  };

  // ---------------------------------------------------------------- B. 性能・拡張性
  const perf = {
    id: 'test-nfr-performance', stage: 7, level: 4, type: 'test', time: '35分',
    title: '性能・拡張性の試験設計と合否基準の定量化',
    skills: ['性能試験', 'スループット/セッション', 'TCP ウィンドウ/BDP', '拡張性'],
    scenario: `
      <p>本社のインターネット出口に UTM（FW/IPS/アンチウイルス統合装置）を導入します。要件と前提は以下です。</p>
      <ul><li>ユーザ数 800 名。実測で 1 ユーザあたり平均同時セッション数は <b>150</b></li>
      <li>現状ピーク時のインターネット帯域は <b>600Mbps</b>、回線は 1Gbps</li>
      <li>3 年後にユーザ数・トラフィックとも <b>1.5 倍</b>になっても機器更改なしで対応すること</li>
      <li>IPS・アンチウイルスは全通信に適用する</li>
      <li>拠点〜本社間の RTT は最大 10ms</li></ul>
      <p>UTM のカタログ値: FW スループット 10Gbps、<b>脅威防御スループット 1.2Gbps</b>（IMIX）、最大同時セッション 400 万。</p>`,
    tasks: [
      { kind: 'input', title: '同時セッション数の要件', q: '3 年後に必要な同時セッション数はいくつですか？（数値のみ）',
        check: v => num(v, 180000, 0) || '800 × 150 × 1.5 を計算しましょう。',
        answerText: '180,000（800 × 150 × 1.5）',
        explain: '試験ではこれに余裕（例: +20%）を見た約 22 万セッションを負荷ツールで生成し、<b>新規セッション確立レート（CPS）</b>も合わせて確認します。セッション数だけ満たしていても、朝の一斉ログイン時の CPS 不足で詰まるケースがあります。' },
      { kind: 'input', title: 'スループットの要件', q: '3 年後のピーク時に UTM が処理すべきスループット（Mbps）は？',
        check: v => num(v, 900, 0) || '現状ピーク × 成長率で計算します。',
        answerText: '900 Mbps',
        explain: '600Mbps × 1.5 = 900Mbps。カタログの<b>脅威防御スループット（1.2Gbps）</b>と比較すべきで、FW スループット（10Gbps）と比べてはいけません。IPS/AV を有効にすると性能は桁で落ちます。' },
      { kind: 'choice', title: '試験条件', q: 'スループット試験の条件として最も適切なものは？',
        options: ['UTM のポリシーを any-any 許可・セキュリティ機能無効にして、1518 バイト固定長で測定', '本番と同じポリシー・IPS/AV 有効の状態で、実トラフィックに近いパケット長混在（IMIX、HTTP/HTTPS 主体）とセッション数を同時にかけて測定', 'iperf の単一 TCP ストリームで測定', '業務時間中に本番トラフィックを流して測定'],
        answer: 1, explain: '性能は条件で大きく変わります。<b>本番と同じ機能・ポリシー・トラフィック特性</b>で測らないと、導入後に「カタログ値が出ない」問題になります。HTTPS 復号を使うならその条件も必須です。' },
      { kind: 'input', title: '測定方法の注意点', q: '拠点 PC から iperf の<b>単一 TCP ストリーム</b>で測ったところ、帯域が全然出ません。TCP ウィンドウサイズが 64KB（65,535 バイト）、RTT 10ms のとき、理論上の最大スループットは約何 Mbps ？（小数第1位まで）',
        check: v => num(v, 52.4, 0.15) || 'スループット上限 ≒ ウィンドウサイズ(bit) ÷ RTT(秒)',
        answerText: '約 52.4 Mbps（65,535 × 8 ÷ 0.01）',
        explain: '1 本の TCP は「ウィンドウ分送ったら ACK を待つ」ため、上限 = ウィンドウ ÷ RTT。回線や UTM の性能ではなく<b>測定方法の限界</b>です。性能試験では並列ストリーム（<code>iperf3 -P 8</code>）、ウィンドウ拡大、専用負荷装置を使い、測定系がボトルネックになっていないことを確認します。' },
      { kind: 'multi', title: '同時に記録すべき指標', q: 'スループット試験中に、合否判定とエビデンスのために<b>同時に記録すべき</b>ものをすべて選んでください。',
        options: ['UTM の CPU / メモリ使用率', '同時セッション数と新規セッション確立レート', 'パケットロス・ドロップカウンタ', '遅延・ジッタ（特に音声/Web 会議への影響）', 'UTM 前後のスイッチのインターフェースエラー', '試験に使った PC の OS バージョンとブラウザ'],
        answer: [0, 1, 2, 3, 4],
        explain: '「900Mbps 出た」だけでは不十分で、そのとき CPU が 95% なら余裕なし（不合格に近い）と判断できます。合否基準の例: <b>「900Mbps・22 万セッション負荷時に、ロス 0.01% 未満、CPU 70% 未満、遅延増加 5ms 未満」</b>。' },
      { kind: 'multi', title: '拡張性の試験', q: '「3 年後 1.5 倍まで機器更改なし」という拡張性要件を確認するための試験・確認として適切なものをすべて選んでください。',
        options: ['1.5 倍負荷（＋余裕）での性能試験', 'MAC/ARP/経路/NAT テーブルなど各リソースの上限値と、1.5 倍時の想定使用量の比較（机上＋負荷試験）', '空きポート数・空きスロット・ライセンス上限の確認', 'アクセススイッチ増設手順を試験環境で実施し、既存通信に影響がない（無停止）ことの確認', '現状負荷での性能だけを確認'],
        answer: [0, 1, 2, 3],
        explain: '拡張性は「性能の余裕」だけでなく、<b>物理（ポート・電源・ラック）・論理（テーブル・ライセンス）・作業性（無停止で増設できるか）</b>の 3 面で確認します。' },
    ],
    debrief: `<h3>性能試験設計のテンプレート</h3><ol><li>要件の数値化（現状実測 × 成長率 × 余裕率）</li><li>比較すべきカタログ値の特定（機能有効時の値か？）</li><li>試験条件の定義（機能・ポリシー・トラフィック特性・セッション数・測定時間）</li><li>測定系の妥当性確認（ツールがボトルネックでないか）</li><li>合否基準（スループット・ロス・遅延・CPU・メモリ）を数値で</li><li>エビデンス（グラフ、カウンタ、設定）の取得</li></ol>`,
  };

  // ---------------------------------------------------------------- C. 可用性
  const avail = {
    id: 'test-nfr-availability', stage: 7, level: 4, type: 'test', time: '30分',
    title: '可用性要件の定量化と単一障害点の洗い出し',
    skills: ['稼働率計算', 'SPOF', '故障モード', '長時間試験'],
    scenario: `
      <p>コールセンタ拠点の NW 更改です。顧客要件は「<b>年間稼働率 99.95% 以上</b>、単一障害で業務停止しないこと、障害時の切替は 60 秒以内」。</p>
      <p>提案構成は以下です。</p>`,
    topology: `
     キャリアA 回線1 ──┐            ┌── キャリアA 回線2
                     [WAN-RT01]   [WAN-RT02]
                          └──┬──────┘
                          [FW01]  ← 1台
                             │
                 [CORE-SW01]═══[CORE-SW02]   (各機器 電源ユニット1個、
                      │   ＼   ／   │         同じラックの同じ PDU から給電)
                    [ACC-SW01..10]
  ※ 回線1/回線2 は同じ局舎・同じ引込み管路を経由`,
    tasks: [
      { kind: 'input', title: '許容停止時間', q: '年間稼働率 99.95% の場合、年間に許容される停止時間は何分ですか？（小数第1位まで、1年=365日）',
        check: v => num(v, 262.8, 0.2) || '365 × 24 × 60 × (1 − 0.9995)',
        answerText: '262.8 分（約 4.4 時間）',
        explain: '99.9% なら 525.6 分（約 8.8 時間）、99.99% なら 52.6 分。<b>計画停止（ファーム更新など）を含むかどうか</b>も要件定義で必ず確認します。' },
      { kind: 'input', title: '冗長化の効果', q: '稼働率 99.5% の回線を 2 本並列（どちらか一方が生きていれば OK、故障は独立と仮定）にしたときの稼働率は何 % ？（小数第4位まで）',
        check: v => num(v, 99.9975, 0.00006) || '並列系の稼働率 = 1 − (1 − A)²',
        answerText: '99.9975 %',
        explain: '1 − 0.005² = 0.999975。ただしこれは「故障が独立」の場合です。同じ局舎・同じ管路を通る回線は、工事事故や局舎障害で<b>同時に</b>落ちる（共通原因故障）ため、この計算は成り立ちません。' },
      { kind: 'multi', title: '単一障害点（SPOF）', q: '提案構成の SPOF（または共通原因で同時に失われるリスク）として指摘すべきものをすべて選んでください。',
        options: ['FW01 が 1 台のみ', '回線 1/2 が同一キャリア・同一局舎・同一管路（物理的な経路冗長になっていない）', '全機器が電源ユニット 1 個、かつ同じ PDU から給電', 'CORE-SW が 2 台ある', 'アクセススイッチ配下の端末は 1 本接続（端末単位では SPOF だが、要件上は許容されるかを確認すべき）'],
        answer: [0, 1, 2, 4],
        explain: '論理構成図だけでなく、<b>電源系統・物理経路・キャリア・ラック</b>まで追うのが SPOF 洗い出しのコツです。アクセス〜端末間の SPOF は業務要件次第（コールセンタの席 1 つの停止を許容するか）で、合意事項として明記します。' },
      { kind: 'multi', title: '故障モードの網羅', q: '可用性試験で模擬すべき故障モードをすべて選んでください。',
        options: ['機器の電源断（筐体全体）', '電源ユニット片系の故障（冗長電源の場合）', 'リンク断（ケーブル抜線・SFP 抜去）', 'リンクは up のまま通信不能（対向のプロセス停止、網内断）', '機器の再起動後の自動復帰（設定保存漏れがないか）', '障害復旧時の切り戻り（2 回目の断が無いか）'],
        answer: [0, 1, 2, 3, 4, 5],
        explain: '特に「リンク up のまま通信不能」は検知方式（キープアライブ、BFD、IP SLA）の妥当性を確認する重要な試験です。' },
      { kind: 'choice', title: '長時間試験', q: '切替試験とは別に、構築後に 72 時間程度の<b>長時間試験（ランニング/エージング試験）</b>を行う主な目的は？',
        options: ['作業時間を稼ぐため', '初期不良（ハードウェア）や、メモリリーク・ルートフラップ・まれなエラー増加など、短時間の試験では表面化しない不安定要因を検出するため', 'ライセンスの有効化を待つため', 'ログを大量に貯めるため'],
        answer: 1, explain: '長時間試験では連続 ping のロス、インターフェースエラーの増分、CPU/メモリの推移、syslog の異常を定点観測し、「開始時と終了時の差分」で判定します。' },
    ],
    debrief: `<h3>可用性の試験設計の流れ</h3><ol><li>要件の数値化（稼働率→許容停止時間、切替時間、計画停止の扱い）</li><li>SPOF 洗い出し（論理・物理・電源・キャリア・ラック・人/手順）</li><li>故障モード×構成要素で試験項目化（障害・復旧の両方）</li><li>期待値（切替時間＝検知タイマ＋収束時間）を設計値から算出</li><li>長時間試験で安定性を確認</li></ol>`,
  };

  // ---------------------------------------------------------------- D. 運用保守・セキュリティの試験実施（CLI）
  const vty = a => a.has('ssh') ? 'transport input ssh' : 'transport input ssh telnet';
  const opsSec = {
    id: 'test-nfr-ops-security-exec', stage: 7, level: 3, type: 'test', time: '35分',
    title: '運用保守性・セキュリティの試験を実機で実施する',
    skills: ['試験実施', 'SSH/AAA', 'NTP', 'SNMPv3', 'syslog', 'エビデンス'],
    scenario: `
      <p>導入前の総合試験で、拠点コアスイッチ BR-CORE01 の<b>非機能（運用保守性・セキュリティ）</b>試験を担当します。試験項目表に従って実機を確認し、合否を判定してください。NG があれば是正し、再試験まで実施します。</p>`,
    material: `<div class="section-title" style="margin-top:12px">試験項目表</div>
      <table class="t"><tr><th>#</th><th>観点</th><th>試験項目</th><th>合否基準</th></tr>
      <tr><td>S1</td><td>セキュリティ</td><td>管理アクセスのプロトコル</td><td>SSHv2 のみ受け付け、Telnet は不可</td></tr>
      <tr><td>S2</td><td>セキュリティ</td><td>管理アクセス元の制限</td><td>管理セグメント 10.99.0.0/24 からのみ許可</td></tr>
      <tr><td>S3</td><td>セキュリティ</td><td>SNMP</td><td>SNMPv3 (authPriv) のみ。v1/v2c コミュニティが存在しない</td></tr>
      <tr><td>S4</td><td>セキュリティ</td><td>不要サービス</td><td>HTTP/HTTPS サーバ機能が無効</td></tr>
      <tr><td>S5</td><td>セキュリティ</td><td>ログイン試行制限</td><td>60 秒以内に 5 回失敗で 120 秒ブロック</td></tr>
      <tr><td>O1</td><td>運用保守</td><td>時刻同期</td><td>NTP サーバ 10.0.100.123 と同期していること</td></tr>
      <tr><td>O2</td><td>運用保守</td><td>syslog 転送</td><td>10.0.100.50 へ informational 以上を転送</td></tr>
      <tr><td>O3</td><td>運用保守</td><td>設定バックアップ</td><td>設定変更時と日次で自動バックアップ</td></tr></table>`,
    cli: {
      devices: {
        'BR-CORE01': {
          suggest: ['show running-config | section line vty', 'show ip ssh', 'show access-lists MGMT', 'show snmp community', 'show snmp user', 'show running-config | include ip http', 'show running-config | include login', 'show ntp status', 'show ntp associations', 'show running-config | include ntp', 'show logging | include Logging to|Trap', 'show archive'],
          outputs: {
            'show running-config | section line vty': a => `line vty 0 4
 access-class MGMT in
 login local
 ${vty(a)}
line vty 5 15
 access-class MGMT in
 login local
 ${vty(a)}`,
            'show ip ssh': 'SSH Enabled - version 2.0\nAuthentication methods:publickey,keyboard-interactive,password\nAuthentication timeout: 60 secs; Authentication retries: 3',
            'show access-lists MGMT': 'Standard IP access list MGMT\n    10 permit 10.99.0.0, wildcard bits 0.0.0.255 (2311 matches)\n    20 deny   any log (12 matches)',
            'show snmp community': a => a.has('snmp') ? '' : `Community name: ILMI
Community Index: cisco0
Community SecurityName: ILMI
storage-type: read-only  active

Community name: public
Community Index: cisco1
Community SecurityName: public
storage-type: nonvolatile        active`,
            'show snmp user': 'User name: nms-v3\nEngine ID: 800000090300F87B204B1C01\nstorage-type: nonvolatile        active\nAuthentication Protocol: SHA\nPrivacy Protocol: AES128\nGroup-name: NMS-RO',
            'show running-config | include snmp-server': a => `snmp-server group NMS-RO v3 priv read NMS-VIEW access MGMT
snmp-server view NMS-VIEW iso included${a.has('snmp') ? '' : '\nsnmp-server community public RO'}
snmp-server host 10.0.100.60 version 3 priv nms-v3`,
            'show running-config | include ip http': 'no ip http server\nno ip http secure-server',
            'show running-config | include login': 'login block-for 120 attempts 5 within 60\nlogin on-failure log\nlogin on-success log',
            'show ntp status': a => a.has('ntp') ? `Clock is synchronized, stratum 3, reference is 10.0.100.123
nominal freq is 286.1023 Hz, actual freq is 286.1011 Hz, precision is 2**21
reference time is E9A3C2B1.1F2A3B4C (14:31:02.121 JST Fri Dec 11 2026)
clock offset is 0.4211 msec, root delay is 1.82 msec` : `Clock is unsynchronized, stratum 16, no reference clock
nominal freq is 286.1023 Hz, actual freq is 286.1023 Hz, precision is 2**21
reference time is 00000000.00000000 (09:00:00.000 JST Mon Jan 1 1900)`,
            'show ntp associations': a => a.has('ntp') ? `
  address         ref clock       st   when   poll reach  delay  offset   disp
*~10.0.100.123    133.243.238.164  2     12     64   377  1.820   0.421  1.012
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured` : `
  address         ref clock       st   when   poll reach  delay  offset   disp
 ~10.0.100.132    .INIT.          16      -     64     0  0.000   0.000 15937.
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured`,
            'show running-config | include ntp': a => a.has('ntp') ? 'ntp server 10.0.100.123\nntp source Vlan99' : 'ntp server 10.0.100.132\nntp source Vlan99',
            'ping 10.0.100.123': '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/1/2 ms',
            'ping 10.0.100.132': '.....\nSuccess rate is 0 percent (0/5)',
            'show logging | include Logging to|Trap': 'Trap logging: level informational, 312 message lines logged\n    Logging to 10.0.100.50  (udp port 514, audit disabled,\n          link up),\n          312 message lines logged',
            'show archive': `Archive feature information
The maximum archive configurations allowed is 14.
There are currently 9 archive configurations saved.
The next archive file will be named scp://backup@10.0.100.70/BR-CORE01/-<timestamp>-10
 Archive #  Name
   1        scp://backup@10.0.100.70/BR-CORE01/-Dec-03-02-00-00.123-1
   ...
   9        scp://backup@10.0.100.70/BR-CORE01/-Dec-11-02-00-00.441-9 <- Most Recent`,
            'show running-config | section archive': 'archive\n path scp://backup@10.0.100.70/BR-CORE01/\n write-memory\n time-period 1440',
          },
        },
        'MGMT-PC': {
          type: 'pc', label: 'MGMT-PC (10.99.0.10)',
          suggest: ['ssh admin@10.1.255.1', 'telnet 10.1.255.1', 'Test-NetConnection 10.1.255.1 -Port 23'],
          outputs: {
            'ssh admin@10.1.255.1': 'Password:\nBR-CORE01#   （SSH ログイン成功）',
            'telnet 10.1.255.1': a => a.has('ssh') ? 'Connecting To 10.1.255.1...Could not open connection to the host, on port 23: Connect failed' : '\nUser Access Verification\n\nUsername:   ← Telnet で接続できてしまう',
            'Test-NetConnection 10.1.255.1 -Port 23': a => `ComputerName     : 10.1.255.1\nRemotePort       : 23\nTcpTestSucceeded : ${a.has('ssh') ? 'False' : 'True'}`,
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev === 'BR-CORE01' && /^no snmp-server$/.test(full)) { if (!sim.trapsHit.includes('snmpall')) sim.trapsHit.push('snmpall'); return '「no snmp-server」は SNMP を全停止します。v3 の監視まで止まり、監視センタで機器ダウン扱いになります。'; }
      },
      fixes: [
        { id: 'ssh', test: s => ['0 4', '5 15'].every(r => s.log.some(l => l.dev === 'BR-CORE01' && new RegExp(`^line? vty ${r} / tr\\S* in\\S* ssh$`).test((l.ctx ? l.ctx + ' / ' : '') + l.line))) },
        { id: 'snmp', device: 'BR-CORE01', any: [/^no snmp-server community public( ro)?$/] },
        { id: 'ntp', device: 'BR-CORE01', all: [/^ntp server 10\.0\.100\.123$/, /^no ntp server 10\.0\.100\.132$/] },
      ],
    },
    tasks: [
      { kind: 'multi', title: '試験実施と合否判定', q: '実機（BR-CORE01 と MGMT-PC）で確認し、<b>NG</b> の試験項目をすべて選んでください。',
        options: ['S1 管理アクセスのプロトコル', 'S2 管理アクセス元の制限', 'S3 SNMP', 'S4 不要サービス', 'S5 ログイン試行制限', 'O1 時刻同期', 'O2 syslog 転送', 'O3 設定バックアップ'],
        answer: [0, 2, 5],
        hint: '<code>show running-config | section line vty</code>、<code>show snmp community</code>、<code>show ntp associations</code> などを確認し、MGMT-PC から telnet も試してみましょう。',
        explain: 'S1: vty が <code>transport input ssh telnet</code> で Telnet を受け付ける。S3: v2c コミュニティ <code>public</code> が残っている（初期設定の消し忘れ）。O1: NTP サーバの IP が 10.0.100.<b>132</b> とタイプミスで同期していない（stratum 16）。<br>時刻がずれていると syslog のタイムスタンプが信用できず、<b>障害解析・監査ログとしての価値がなくなる</b>ので、運用保守上は重大な NG です。' },
      { kind: 'fix', title: '是正と再試験', q: 'NG 項目をすべて是正し、<b>NG だった項目の再試験</b>（NTP の同期確認を含む）を行ったうえで設定を保存してください。',
        fixes: ['ssh', 'snmp', 'ntp'], verify: { device: 'BR-CORE01', cmd: /^show ntp (status|associations)$/, label: 'BR-CORE01 で <code>show ntp status</code>' }, save: 'BR-CORE01', noTrap: ['snmpall'],
        failMsg: 'まだ是正されていない NG 項目があります。vty は 0-4 と 5-15 の両方、SNMP は v2c コミュニティのみ削除（v3 は残す）、NTP は誤ったサーバの削除と正しいサーバの設定、です。',
        explain: '<pre>line vty 0 4\n transport input ssh\nline vty 5 15\n transport input ssh\nno snmp-server community public RO\nno ntp server 10.0.100.132\nntp server 10.0.100.123</pre>vty は<b>全レンジ</b>に設定しないと、5〜15 番から Telnet できる穴が残ります。是正後は MGMT-PC から Telnet が拒否されることも再試験しましょう。' },
      { kind: 'multi', title: 'エビデンス', q: '試験成績書に残すエビデンスとして適切なものをすべて選んでください。',
        options: ['判定に使った show コマンドの出力（実施日時・機器名が分かる形で）', 'MGMT-PC からの SSH 成功 / Telnet 拒否の画面', 'NG → 是正内容 → 再試験結果の記録', '試験者の感想（問題なさそう）', '最終的な running-config'],
        answer: [0, 1, 2, 4],
        explain: 'エビデンスは「第三者が見て合否を再判定できる」ものを。NG と是正の履歴を残すと、同じ不備を他拠点に水平展開して潰せます。' },
      { kind: 'choice', title: '試験設計の改善', q: '今回の NG（初期設定の残骸、タイプミス、vty の一部レンジ漏れ）を、今後の案件で<b>構築段階で</b>減らす方法として最も効果的なものは？',
        options: ['試験担当を増やす', '標準コンフィグのテンプレート化・パラメータシート化と、投入後のコンフィグを期待値と機械的に突合するチェック（自動化）を導入する', '試験項目を減らす', '熟練者だけで構築する'],
        answer: 1, explain: '非機能（特にセキュリティ・運用保守）の設定は機器・拠点ごとにほぼ共通です。テンプレート＋自動チェックで「試験で見つける」から「作り込まない」へ寄せるのが効率的です。' },
    ],
    debrief: `<h3>運用保守・セキュリティ試験の典型項目</h3><ul><li>管理アクセス: SSH のみ、アクセス元制限、AAA（認証・認可・アカウンティング）、セッションタイムアウト、バナー</li><li>監視: SNMP（v3）・トラップ受信、syslog 到達、監視システム側でのアラート発報・復旧通知</li><li>時刻: NTP 同期（全機器が同一ソース）、タイムゾーン</li><li>バックアップ/リストア: 取得だけでなく<b>リストアして復旧できること</b>まで</li><li>保守: 機器交換手順（設定流し込み）、ファーム更新手順と影響</li></ul>`,
  };

  // ---------------------------------------------------------------- E. 要件から試験項目表（総合）
  const trace = {
    id: 'test-plan-from-requirements', stage: 7, level: 4, type: 'test', time: '35分',
    title: '【総合】要件定義から試験項目と合否基準を設計する',
    skills: ['トレーサビリティ', '合否基準の定量化', '非機能試験設計'],
    scenario: `
      <p>全国 300 拠点を本社 DC に接続する WAN 更改案件の試験計画を作成します。要件定義書（抜粋）は以下です。</p>`,
    material: `<table class="t"><tr><th>ID</th><th>区分</th><th>要件</th></tr>
      <tr><td>R1</td><td>機能</td><td>各拠点は主回線（閉域網）と副回線（インターネット VPN）で DC に接続する</td></tr>
      <tr><td>R2</td><td>可用性</td><td>主回線障害時、業務通信は 60 秒以内に副回線へ切り替わること。復旧時は自動で主回線に戻ること</td></tr>
      <tr><td>R3</td><td>性能</td><td>DC の VPN 集約装置は 300 拠点の同時接続を処理できること（ピーク合計 2Gbps）</td></tr>
      <tr><td>R4</td><td>性能</td><td>拠点〜DC 間の業務システム応答時間は現行と同等以下（現行平均 120ms）</td></tr>
      <tr><td>R5</td><td>運用保守</td><td>拠点ルータの障害（ダウン・回線断）を 5 分以内に監視センタで検知できること</td></tr>
      <tr><td>R6</td><td>セキュリティ</td><td>ネットワーク機器への操作ログ（誰が・いつ・何を）を 1 年間保管すること</td></tr>
      <tr><td>R7</td><td>拡張性</td><td>拠点追加時に既存拠点の通信を停止しないこと</td></tr>
      <tr><td>R8</td><td>移行性</td><td>1 拠点あたりの切替作業による業務停止は 30 分以内</td></tr></table>`,
    tasks: [
      { kind: 'choice', title: 'R2 の試験設計', q: 'R2（切替・切り戻り）の試験項目と合否基準として最も適切なものは？',
        options: ['主回線のケーブルを抜き、副回線で通信できればOK', '主回線の物理断・論理断（網内断模擬）それぞれで、業務通信相当の連続 ping/アプリ通信の断時間を計測し 60 秒以内であること。主回線復旧時に自動で戻り、切り戻り時の断時間も記録・基準内であること。代表拠点タイプ（回線種別・機種）ごとに実施', '主回線の論理断だけ試験すればよい', '副回線の帯域を測定する'],
        answer: 1, explain: '「物理断/論理断」「切替/切り戻り」「断時間の定量基準」「拠点タイプの代表選定」が揃っていることがポイントです。300 拠点全数で試験できないので、<b>代表選定の根拠</b>（構成パターンの網羅）を試験計画に書きます。' },
      { kind: 'choice', title: 'R3 の試験設計', q: 'R3（VPN 集約装置の性能）の試験として最も適切なものは？',
        options: ['3 拠点を実際に接続して確認する', '負荷ツール/シミュレータで 300 拠点相当（＋余裕）のトンネルを確立し、合計 2Gbps 超のトラフィックをかけた状態で、トンネル維持・ロス・CPU/メモリが基準内であることを確認。全トンネル同時再接続（DC 側障害からの復旧時）の所要時間も確認', 'カタログ値が 5Gbps なので試験不要', '夜間の本番トラフィックで確認する'],
        answer: 1, explain: '見落としがちなのが<b>「全拠点の一斉再接続」</b>。DC 側の装置再起動・回線復旧時に 300 トンネルが同時にネゴシエーションし、CPU が張り付いて復旧に何十分もかかる事例があります。可用性と性能の組み合わせ観点です。' },
      { kind: 'choice', title: 'R4 の合否基準', q: 'R4 の合否基準の書き方として最も適切なものは？',
        options: ['体感で遅くないこと', '代表 5 拠点から業務システムの主要 3 画面の応答時間を各 30 回測定し、平均が 120ms 以下かつ 95 パーセンタイルが現行値以下であること（測定条件・時間帯を明記）', 'ping の RTT が 120ms 以下', '回線帯域が現行以上であること'],
        answer: 1, explain: '要件の指標（アプリ応答時間）で、<b>測定方法・回数・統計値・条件</b>を定義します。ping RTT は参考値にはなりますが、アプリの応答時間（サーバ処理・TCP 往復回数を含む）とは別物です。' },
      { kind: 'multi', title: 'R5 / R6 の試験', q: 'R5（監視検知）・R6（操作ログ保管）を満たすことを確認する試験として適切なものをすべて選んでください。',
        options: ['拠点ルータの電源断・回線断を発生させ、監視センタでアラートが上がるまでの時間を計測（5 分以内）。復旧通知も確認', '監視のポーリング間隔・リトライ回数から、最悪検知時間を机上で算出し 5 分以内であることを確認', '機器への CLI 操作が AAA accounting / syslog としてログサーバに「ユーザ名・時刻・コマンド」付きで記録されることを確認', 'ログサーバの保管設定（ローテーション・容量）が 1 年分を満たすことを確認（容量見積もり含む）', '監視サーバにログインできることを確認'],
        answer: [0, 1, 2, 3],
        explain: '例: ポーリング 60 秒 × 3 回失敗でアラートなら最悪 4 分弱。「実測」と「机上の最悪値」の両方を示すと説得力があります。ログは「記録される」だけでなく<b>保管期間を満たす容量・設定</b>まで確認します。' },
      { kind: 'input', title: 'トレーサビリティ', q: '試験計画のトレーサビリティ表で、各試験項目に対応する要件 ID が次のようになっていました。<pre>T01: R1   T02: R1   T03: R2   T04: R2   T05: R3\nT06: R5   T07: R5   T08: R6   T09: R1   T10: R3</pre>試験項目が<b>1つもひも付いていない要件</b>はいくつありますか？（数値）',
        check: v => num(v, 3, 0) || 'R1〜R8 のうち、表に登場しない ID を数えましょう。',
        answerText: '3 つ（R4, R7, R8）',
        explain: 'R4（応答時間）、R7（拡張性: 無停止での拠点追加）、R8（移行性: 切替作業の所要時間）が未カバー。<b>非機能要件ほど抜けやすい</b>のがわかります。要件→試験、試験→要件の双方向でチェックしましょう。' },
      { kind: 'multi', title: '未カバー要件の試験', q: '未カバーだった R7・R8 の試験として適切なものをすべて選んでください。',
        options: ['R7: 試験環境（または本番の代表拠点追加時）に新拠点を追加する手順を実施し、既存拠点との間で連続 ping/アプリ通信を流して断が無いことを確認', 'R7: DC 側の集約装置の設定変更がセッションリセットを伴わないこと（設定反映方式）を確認', 'R8: 移行手順のリハーサルを試験環境で行い、手順ごとの所要時間と業務停止時間を計測（30 分以内）。切り戻し手順・所要時間も確認', 'R8: パイロット拠点で本番移行を行い、実績時間を以降の拠点の計画にフィードバック', 'R7/R8 は運用で対処するので試験不要'],
        answer: [0, 1, 2, 3],
        explain: '移行性は「リハーサル → パイロット → 本展開」と段階的に検証するのが一般的です。拡張性は<b>設定反映時に既存セッションが切れる機器・設定方式</b>（例: 一部機器の ACL・暗号マップの全再適用）がないかの確認が肝です。' },
    ],
    debrief: `<h3>試験計画書の骨子</h3><ol><li>試験の目的・範囲・試験レベル（単体/結合/総合/受入）</li><li>試験環境（本番/検証環境、負荷装置、代表拠点の選定根拠）</li><li><b>要件トレーサビリティ表</b>（要件 ↔ 試験項目）</li><li>試験項目ごとの手順・期待値・<b>定量的な合否基準</b>・エビデンス</li><li>非機能: 性能（条件・指標）、可用性（故障モード×要素、障害・復旧）、運用保守（監視・ログ・バックアップ/リストア）、セキュリティ、拡張性、移行性</li><li>中断・再開基準、NG 時の扱い（是正・再試験・水平展開）</li><li>体制・スケジュール</li></ol>`,
  };

  NW.addLabs([coverage, perf, avail, opsSec, trace]);
})();
