// 解説: content/18-lv3-ops.js（Lv3 の障害対応）
NW.setDebriefs({
  'bgp-second-isp-no-advert': {
    why: `<p>BGP で経路が相手に届くまでには、「セッションが確立する」「自分の BGP テーブルに経路がある」「出力ポリシーを通る」「相手の入力ポリシーを通る」の 4 段があります。今回は 1 段目と 3 段目に 1 つずつ原因がありました。</p>
<div class="calc">1 段目: neighbor 198.51.100.1（ループバック）、update-source Loopback0、ebgp-multihop なし
   → TCP SYN を TTL 1 で送る → 198.51.100.254 で TTL 0 になり捨てられる → Idle
   （ping は TTL 255 なので通る）→ ebgp-multihop 2 で Established
2 段目: show ip bgp 203.0.113.0 → Local / best（network 文と RIB が一致、問題なし）
3 段目: route-map TO-ISPB → prefix-list OWN-TO-ISPB seq 5 permit 203.0.113.0/25
   → /24 の経路は /25 の行に一致しない → route-map の暗黙の deny → advertised-routes 0 件
   → seq 10 permit 203.0.113.0/24 を足して /25 を消す → 1 件、LG-ISPB に AS65010 直接の経路</div>
<p>2 つ目の原因は、1 つ目を直してセッションが上がるまで確かめようがありません。「直したのにまだ見えない」ときは、4 段のどこまで進んだかを順に確かめます。</p>`,
    qa: [
      `<b>設問1（1 つ目の原因）</b> neighbor 198.51.100.1 に ebgp-multihop がありません。<code>show ip bgp neighbors</code> の「External BGP neighbor not directly connected」「Outgoing TTL 1」、Looking Glass の「TCP SYN received with TTL 1」で分かります。ルートも ping も問題ないので、TTL に気付くかがポイントです。`,
      `<b>設問2（1 つ目の修正）</b> <code>neighbor 198.51.100.1 ebgp-multihop 2</code> を入れます。<code>disable-connected-check</code> は TTL を変えないので、今回のように間にルータ（198.51.100.254）が 1 台ある場合は足りません。`,
      `<b>設問3（2 つ目の原因）</b> prefix-list OWN-TO-ISPB が 203.0.113.0/25 です。BGP テーブルにはあり（Local / best）、advertised-routes は 0 件なので、出口のポリシーで止まっていると分かります。OWN-TO-ISPA は /24 で、ISP-A には出ていることとも合います。`,
      `<b>設問4（2 つ目の修正と最終確認）</b> /24 の行を足し、/25 の行を消します。最終確認は自分の advertised-routes だけでなく、相手側（Looking Glass）で見えることまで確かめます。route-map を外すとフルルートを ISP-B に送ってしまい、ISP-B の上限（100 経路）でセッションが切れるうえ、自社が ISP 間の中継になる危険があります。`,
      `<b>設問5（再発防止）</b> 正解は 1・2・3・5 です。広告する経路を自分と相手の両方で確かめる、ISP ごとのポリシーを並べてレビューする、受信側に maximum-prefix を付ける、の組み合わせです。出力の route-map を付けずに始めるのは、トランジットの事故の典型的な原因です。`,
    ],
    field: `<ol><li>相手側の情報（接続条件、Looking Glass、相手の担当者）を最初にそろえます。ISP の Looking Glass は相手から自分がどう見えているかを確かめる一番早い手段です。</li>
<li>セッションの状態を確かめます。Idle / Active なら、到達性（ルート・ping）→ TTL（multihop）→ 送信元（update-source）→ AS 番号・認証、の順に見ます。</li>
<li>確立したら、BGP テーブル（network 文と RIB の一致）→ advertised-routes → 相手で見えるか、の順に見ます。</li>
<li>ポリシーを変えたら、soft clear か自動の再評価を待ち、もう一度 advertised-routes と相手側を見ます。</li>
<li>作業の最後に、受信経路数・送信経路数を記録しておき、後で変化に気付けるようにします。</li></ol>`,
    pit: [
      `ping が通るので「到達性は問題ない」と判断し、TTL 1 の制約を見落とす。`,
      `セッションが Established になったところで作業完了にし、広告されているかを見ない。`,
      `経路が出ないので route-map を外して試す。フルルートを流してしまう。`,
      `prefix-list の /24 と /25、ge / le の意味を取り違える。`,
      `相手の Looking Glass を見ずに、自分の設定だけで「広告している」と判断する。`,
    ],
    ref: `<ul><li><code>show ip bgp summary</code>、<code>show ip bgp neighbors &lt;IP&gt;</code>、<code>show ip bgp neighbors &lt;IP&gt; advertised-routes</code>、<code>show ip bgp &lt;prefix&gt;</code></li>
<li><code>show ip prefix-list</code>、<code>show route-map</code>、<code>clear ip bgp &lt;IP&gt; soft out</code></li>
<li><code>neighbor ebgp-multihop</code>、<code>neighbor update-source</code>、<code>neighbor maximum-prefix</code></li>
<li>RFC 4271（BGP-4）、RFC 7454（BGP 運用のセキュリティ、経路フィルタ）</li></ul>`,
  },
  'fw-asymmetric-return': {
    why: `<p>ステートフル FW は、通した通信をセッション表に覚え、その戻りだけを通します。FW-A と FW-B は別々のセッション表を持っているので、行きが FW-A、帰りが FW-B を通ると、FW-B は「始まりを見ていない戻り」として捨てます。</p>
<div class="calc">行き: PC-20 10.1.20.33 → CORE-SW01（10.50.0.0/16 → 10.0.255.1 FW-A）→ FW-A（SYN を通しセッション作成）→ SRV-RT → 10.50.0.10
帰り: 10.50.0.10 → SRV-RT（10.1.20.0/24 → 10.50.255.2 FW-B、/24 が /8 より優先）
      → FW-B: SYN-ACK だがセッションなし → %ASA-6-106015 Deny TCP (no connection) … flags SYN ACK
      → FW-A: SYN-ACK が来ないので 30 秒で SYN Timeout
総務 10.1.10.15 宛て: SRV-RT の 10.0.0.0/8 → FW-A → 行きと帰りがそろうので正常
原因: CHG-0388 で入れた 2 行のうち、解除で 1 行（10.1.10.0/24）しか消していない</div>
<p>症状が「特定のフロアだけ」「ping も TCP も通らない」「FW のログに no connection」の 3 つがそろったら、非対称ルーティングを疑います。</p>`,
    qa: [
      `<b>設問1（行きと帰りの経路）</b> 行き FW-A、帰り FW-B、総務への帰りは FW-A です。行きは CORE-SW01 のルート、帰りは SRV-RT のルートで決まるので、両方の機器で宛先ごとに引きます。総務と比べることで、営業だけ違う経路を通っていることがはっきりします。`,
      `<b>設問2（原因の特定）</b> SRV-RT の <code>ip route 10.1.20.0 255.255.255.0 10.50.255.2</code> です。変更履歴に、昨夜の一時迂回で 2 行入れて 1 行しか消していない記録があります。FW-B の設定には問題がなく、FW-B は設計どおり「セッションのない戻り」を捨てているだけです。`,
      `<b>設問3（修正と確認）</b> 一時迂回の残りを消して、10.0.0.0/8 → FW-A の経路に戻します。10.1.20.0/24 → FW-A を足しても通りますが、設計にない経路が増えます。FW-B の状態検査を外すのは、戻りを検査せずに通すことになり、原因（経路の非対称）も残ります。`,
      `<b>設問4（恒久対策）</b> 正解は 1・2・4・5 です。作業の確認、事後確認の範囲、設計（同期するクラスタ、切り替え単位）、監視（106015 の急増）で対策します。今回の構成のように FW を独立で 2 台置くなら、経路の対称性を守る仕組みが必要です。`,
    ],
    field: `<ol><li>症状の範囲を確かめ、正常な通信と比べます（営業はだめ、総務は正常）。</li>
<li>行きと帰りの経路を、両端に近い機器でそれぞれ引きます。行きのルートだけ見て安心しないことが大事です。</li>
<li>FW のログで、セッションの作成（Built）と終了理由（SYN Timeout）、別の FW での no connection を確かめます。</li>
<li>非対称の原因（経路）を変更履歴と突き合わせて特定し、設計どおりの経路に戻します。</li>
<li>利用者の端末でつながることを確かめ、FW の no connection ログが止まったことも確認します。</li></ol>`,
    pit: [
      `行きの経路（tracert）だけを見て、帰りの経路を確かめない。tracert は行きの経路しか表示しません。`,
      `FW のポリシーを疑って、許可ルールを足してしまう。ポリシーではなくセッション表の問題です。`,
      `FW の状態検査を外したり、TCP state bypass を入れたりして「つながった」で終わる。`,
      `一時迂回の解除で、入れた行と消した行を数えない。`,
    ],
    ref: `<ul><li>Cisco ASA: <code>show conn address &lt;IP&gt;</code>、<code>show logging</code>（%ASA-6-106015 no connection、%ASA-6-302014 Teardown … SYN Timeout）</li>
<li><code>show ip route &lt;IP&gt;</code>、<code>show archive log config all</code></li>
<li>ステートフル FW の冗長化: Active/Standby（セッション同期）、Active/Active クラスタ、経路による対称化（ECMP なら対称ハッシュ）</li></ul>`,
  },
  'ops-incident-report': {
    why: `<p>障害報告書は、読む人（部長、情報システム部門）が「何が起きて、もう大丈夫なのか、今後どうするのか」を 1 回読んで分かるように書きます。そのために、記録を集めて時系列を組み、原因と対策を分けて書きます。</p>
<div class="calc">12/11 22:10 CHG-0412: VOICE の priority percent 20 → bandwidth percent 5（VIDEO を 15→25% にする作業の中で）
12/12 08:40 WAN 出力 93Mbps、VOICE のドロップ 1,204（影響開始。データで最初に影響が見えた時刻）
      08:47 監視アラート（利用率 95%）← 最初の検知
      08:49 監視アラート（VOICE ドロップ）← 出ていたが見落とし
      08:52 最初の申告（HD-8812）
      09:15 原因特定 → 09:20 configure replace（暫定対策）→ 09:25 VOICE ドロップ 0（復旧）
影響時間: 08:40〜09:25 = 45 分</div>
<p>原因は「直接の原因（設定の誤り）」だけでなく、「なぜ作業のときに気付けなかったか」「なぜ検知が遅れたか」まで書きます。恒久対策はその 2 つに対して立てます。</p>`,
    qa: [
      `<b>設問1（時系列）</b> 22:10 / 08:40 / 08:47 / 09:15 / 09:20 / 09:25 です。影響の始まりは申告の時刻（08:52）ではなく、監視のグラフで VOICE のドロップが出始めた 08:40 です。申告は利用者が気付いてから届くので、影響の始まりより遅れます。`,
      `<b>設問2（直接の原因）</b> WAN-RT01 の policy-map WAN-OUT で、class VOICE の priority percent 20 が bandwidth percent 5 に置き換わっていました。priority は遅延の少ない専用キュー、bandwidth は混雑時の最低保証です。音声が 5Mbps のキューに入り、朝の混雑であふれて捨てられました。`,
      `<b>設問3（対策の分類）</b> 切り戻しだけが暫定対策で、残り 3 つは恒久対策です。VIDEO の帯域を増やすという元の要件は残っているので、作り直して再実施するまでが対応に入ります。暫定対策で止めたままにすると、同じ作業がまた別の人の手で行われたときに同じことが起きます。`,
      `<b>設問4（障害報告書）</b> 概要・影響・時系列・原因・暫定対策・恒久対策の順で書きます。恒久対策には担当と期限を付けます。「気を付ける」「注意を徹底する」のような、何をするのかが分からない対策は書きません。`,
    ],
    field: `<ol><li>障害対応中から、チャットやチケットに時刻つきで記録を残しておきます（後から思い出して書くと時刻がずれます）。</li>
<li>報告書を書く前に、ログ・監視・チケット・変更履歴・チャットを集め、時系列を 1 つの表にします。</li>
<li>影響（時間・範囲・件数）を数字で書きます。</li>
<li>原因は「直接の原因」「作業で気付けなかった理由」「検知が遅れた理由」に分けて書きます。人を責める書き方はしません。</li>
<li>恒久対策に担当と期限を付け、終わるまで追いかけます。他の拠点・機器に同じ問題がないかの確認（水平展開）も入れます。</li></ol>`,
    pit: [
      `影響の始まりを申告の時刻にして、影響時間を短く書いてしまう。`,
      `原因を「作業者のミス」で終わらせ、なぜ作業や確認で気付けなかったかを書かない。`,
      `恒久対策が「注意する」「ダブルチェックする」だけで、何をどう変えるかがない。`,
      `暫定対策（切り戻し）で完了にし、元の要件（VIDEO の帯域）を忘れる。`,
      `見落としたアラート（08:49 の VOICE ドロップ）に触れず、監視の改善が対策に入らない。`,
    ],
    ref: `<ul><li><code>show archive log config all</code>、<code>show logging</code>、<code>configure replace &lt;ファイル&gt;</code></li>
<li><code>show policy-map interface &lt;IF&gt; output</code>（クラスごとのドロップ）</li>
<li>QoS: <code>priority</code>（LLQ、遅延重視）と <code>bandwidth</code>（CBWFQ、最低保証）の違い。音声は EF（DSCP 46）を LLQ に入れるのが一般的（RFC 3246、RFC 4594）</li></ul>`,
  },
});
