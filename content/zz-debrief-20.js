// 解説: content/20-role-build.js
NW.setDebriefs({
  'build-ospf-from-sheet': {
    why: `<p>OSPF は、network 文のアドレスとワイルドカードに一致した IF を OSPF に入れ、その IF で Hello を送受信します。passive にした IF は経路として広告しますが、Hello は送りません。今回のシートでは、Gi0/0 で本社とネイバーを張り、Vlan10 と Loopback0 は経路として広告するだけです。</p>
<div class="calc">network 文と IF の対応（ワイルドカードの 0 のビットだけを比べる）
  network 10.5.0.0 0.0.0.3     → 10.5.0.0〜10.5.0.3 → Gi0/0 10.5.0.2 が入る
  network 10.5.10.0 0.0.0.255  → 10.5.10.0〜10.5.10.255 → Vlan10 10.5.10.1 が入る
  network 10.255.0.5 0.0.0.0   → 10.255.0.5 の 1 個だけ → Loopback0 が入る
  network 10.0.0.0 0.255.255.255 のような広い範囲 → 今ある IF も、今後追加する IF もすべて入る</div>
<p>ルータ ID を固定しないと、Loopback の有無や IF のアドレスで自動に決まり、再起動後に変わることがあります。シートでルータ ID を指定しているのはそのためです。</p>`,
    qa: [
      `<b>設問1（設定と確認）</b> router-id 10.255.0.5、network 文 3 行（すべて area 0）、<code>passive-interface Vlan10</code> を入れます。<code>show ip ospf neighbor</code> で 10.255.0.1 が FULL、<code>show ip route ospf</code> で 10.0.0.0/16 とデフォルトルートを受け取っていれば、本社と経路を交換できています。passive-interface default ＋ <code>no passive-interface Gi0/0</code> でも同じ結果になりますが、シートの書き方にそろえる方が、後でシートと実機を突き合わせやすくなります。`,
      `<b>設問2（確認項目）</b> ネイバー・受け取った経路・passive・LAN を送信元にした ping の 4 つです。ネイバーが FULL でも、Vlan10 を network 文に入れ忘れると本社から拠点 LAN へ戻れません。LAN を送信元にした ping は、その抜けを見つけるための確認です。稼働時間は今回の作業と関係しません。`,
      `<b>設問3（中止条件）</b> 正解は「中止して切り戻し、状態とログを添えて設計担当へ連絡」です。EXSTART で止まるのは MTU の不一致が多い原因ですが、<code>ip ospf mtu-ignore</code> や本社側の MTU 変更は設計の変更にあたり、Lv1 の構築担当が判断することではありません。もう 5 分待つのは、手順書の中止条件を自分で延ばすことになります。`,
    ],
    field: `<ol><li>作業前に <code>show ip interface brief</code> で IF のアドレスがシートと一致していることを確かめます。ここが違うと network 文が一致しません。</li>
<li>シートの値をそのまま入力し、入れたあと <code>show running-config | section router ospf</code> をシートと 1 行ずつ突き合わせます。</li>
<li>確認項目の結果は、出力をそのまま作業記録に貼ります。「確認した」とだけ書くと、後で何を見たかが分かりません。</li>
<li>中止条件に当たったら、自分で原因を直そうとせず、手順書どおり切り戻して報告します。報告には時刻、ネイバーの状態、ログを付けます。</li></ol>`,
    pit: ['シートにない広い network 文（10.0.0.0 0.255.255.255 など）を入れる。後で追加した IF まで OSPF に入り、意図しないネイバーが張れる。', 'ネイバー FULL だけを見て、LAN の network 文の抜けに気づかない。', 'Gi0/0 を passive にしてネイバーが張れない。', 'router-id を入れたのに、すでにネイバーがある状態で反映されないことを見落とす（<code>clear ip ospf process</code> が必要。新規構築では先に router-id を入れる）。'],
    ref: `<ul><li><code>router ospf 1</code> / <code>router-id</code> / <code>network &lt;アドレス&gt; &lt;ワイルドカード&gt; area &lt;ID&gt;</code> / <code>passive-interface</code></li>
<li><code>show ip ospf neighbor</code> / <code>show ip ospf interface brief</code> / <code>show ip protocols</code> / <code>show ip route ospf</code></li>
<li>RFC 2328（OSPFv2）</li></ul>`,
  },
  'build-pat-from-sheet': {
    why: `<p>IOS の NAT は、inside の IF で受けて outside の IF から出るパケットのうち、ACL に一致した送信元を変換します。overload を付けると、送信元のポート番号も変換して、外側のアドレス 1 つを複数の端末で共有します（NAPT）。</p>
<div class="calc">変換の例（PC 192.168.60.21 → 198.51.100.10:443）
  変換前  送信元 192.168.60.21:51000
  変換後  送信元 203.0.113.62:51000（ポートが使用中なら別の番号へ）
  変換表  Inside local 192.168.60.21:51000 ↔ Inside global 203.0.113.62:51000
overload なし → Inside global のアドレス 1 つを 1 台が専有し、2 台目は変換できない</div>`,
    qa: [
      `<b>設問1（設定と確認）</b> Gi0/0 に <code>ip nat inside</code>、Gi0/1 に <code>ip nat outside</code>、<code>access-list 10 permit 192.168.60.0 0.0.0.255</code>、<code>ip nat inside source list 10 interface GigabitEthernet0/1 overload</code> の 4 つです。LAN 側を送信元にした ping のあと、<code>show ip nat translations</code> に 203.0.113.62 への変換が載れば完了です。ルータ自身の Gi0/1 から送る ping は変換されないので、確認には使えません。`,
      `<b>設問2（変換表が空のとき）</b> <code>show ip nat statistics</code> で inside / outside の IF が正しいか、Misses が増えているかを見ます。<code>show access-lists 10</code> のヒット数が 0 なら、ACL の範囲が端末の送信元と合っていません。ISP への問い合わせや再起動は、設定を確かめてからです。`,
    ],
    field: `<ol><li>作業前に、デフォルトルートが ISP 側（203.0.113.61）へ向いていることを <code>show ip route 0.0.0.0</code> で確かめます。</li>
<li>4 つの設定を入れたら、<code>show running-config | include ip nat|access-list</code> でシートと突き合わせます。</li>
<li>確認は LAN 側を送信元にした ping と、変換表・ACL のヒット数の 3 点を記録します。</li>
<li>拠点の端末からの Web 閲覧など、利用者側での確認が手順書にあれば、それも結果を残します。</li></ol>`,
    pit: ['inside と outside を逆に設定する。', 'overload を付け忘れ、最初の 1 台しか外へ出られない。', '変換対象の ACL を any にして、変換してはいけない送信元まで変換する。', 'ルータ自身から ping して「通った」と判断する（ルータ発のパケットは inside を通らないので変換されない）。'],
    ref: `<ul><li><code>ip nat inside</code> / <code>ip nat outside</code> / <code>ip nat inside source list &lt;ACL&gt; interface &lt;IF&gt; overload</code></li>
<li><code>show ip nat translations</code> / <code>show ip nat statistics</code> / <code>clear ip nat translation *</code></li>
<li>RFC 3022（NAT / NAPT）</li></ul>`,
  },
  'build-bgp-isp-peer': {
    why: `<p>BGP は、ネイバーを設定した時点で TCP 179 番の接続を始め、OPEN を交換して確立すると、すぐに UPDATE で経路を送り合います。受信のフィルタがない状態で確立すると、ISP が送るフルルート（約 95 万経路）をすべて受け取り、メモリの小さい機種では処理が止まります。フィルタはセッションを上げる前に入れておく必要があります。</p>
<div class="calc">network 文で広告される条件
  network 203.0.113.0 mask 255.255.255.0
  → RIB に 203.0.113.0/24 が「完全に同じ長さで」あるときだけ BGP テーブルに入る
  → 社内では /24 を細かく分けて使っているので、/24 そのものは RIB にない
  → ip route 203.0.113.0 255.255.255.0 Null0 で、常に存在する /24 を作る
受信の制限は 2 段
  prefix-list ISP-A-IN permit 0.0.0.0/0 … デフォルトルートだけを受け取る
  maximum-prefix 100 … フィルタの誤りで大量に届いたらセッションを止める</div>`,
    qa: [
      `<b>設問1（設定値）</b> 広告は 203.0.113.0/24 の 1 本、受信は 0.0.0.0/0 の 1 本、広告のための経路は Null0 宛ての /24 です。ISP がフルルートしか送れないので、受信を絞るのはこちら側の役割です。`,
      `<b>設問2（投入の順番）</b> prefix-list と Null0 経路を先に作り、remote-as の直後に <code>neighbor shutdown</code> を入れてからフィルタと maximum-prefix を設定し、最後に <code>no neighbor shutdown</code> で上げます。remote-as を入れた瞬間に接続が始まるので、フィルタを後から入れる順番にすると、その間にフルルートを受け取ります。`,
      `<b>設問3（構築）</b> <code>show ip bgp summary</code> の State/PfxRcd が 1、advertised-routes が 203.0.113.0/24 の 1 本なら、受信も広告も決めたとおりです。prefix-list を後から変えたときは <code>clear ip bgp 198.51.100.1 soft</code> で反映します。`,
      `<b>設問4（事後確認）</b> 5 つすべてです。こちらの advertised-routes に出ていても、ISP 側でフィルタされていれば外からは届きません。ISP の NOC に受信状況を確かめてもらうのは、開通時の確認として一般的です。`,
    ],
    field: `<ol><li>ISP からの接続情報（AS、ピアアドレス、割り当てブロック、送られる経路、MD5 認証の有無）を設定値の表にまとめ、根拠と一緒に残します。</li>
<li>作業手順書には、投入順と、各段階で見る出力・期待値、中止条件（例: PfxRcd が 1 以外、メモリ使用率が 70% を超える）を書きます。</li>
<li>開通時は ISP の担当者と電話をつないだ状態で、こちらの <code>no neighbor shutdown</code> と、ISP 側の受信確認を合わせて行います。</li>
<li>作業後、外部から自社のアドレスへの到達（Looking Glass など）を確認します。</li></ol>`,
    pit: ['受信フィルタを入れる前にセッションを上げ、フルルートでメモリが枯渇する。', 'network 文だけ入れて Null0 経路を入れず、何も広告されない。', '広告のフィルタを入れず、後で 2 本目の ISP や再配布を足したときに他社の経路を広告してしまう（トランジット）。', 'maximum-prefix を付けず、フィルタの誤り 1 つで大量受信を止められない。'],
    ref: `<ul><li><code>neighbor &lt;IP&gt; remote-as</code> / <code>shutdown</code> / <code>prefix-list &lt;名前&gt; in|out</code> / <code>maximum-prefix &lt;数&gt;</code></li>
<li><code>show ip bgp summary</code> / <code>show ip bgp neighbors &lt;IP&gt; advertised-routes</code> / <code>clear ip bgp &lt;IP&gt; soft</code></li>
<li>RFC 4271（BGP-4）、RFC 7454（BGP Operations and Security）</li></ul>`,
  },
  'design-hsrp-params': {
    why: `<p>HSRP は、同じグループ番号のルータ同士で Hello を交換し、priority の大きい方が Active になって仮想 IP と仮想 MAC に応答します。preempt がないと、priority の大きいルータが再起動から戻っても Active を取り戻しません。</p>
<div class="calc">ルールの当てはめ
  VLAN 10（偶数） グループ 10  仮想 IP 10.1.10.1  SW01 110 / SW02 100
  VLAN 20（偶数） グループ 20  仮想 IP 10.1.20.1  SW01 110 / SW02 100
  VLAN 31（奇数） グループ 31  仮想 IP 10.1.31.1  SW01 100 / SW02 110
  VLAN 45（奇数） グループ 45  仮想 IP 10.1.45.1  SW01 100 / SW02 110</div>`,
    qa: [
      `<b>設問1（パラメータシート）</b> グループ番号は VLAN ID、仮想 IP は .1、偶数は SW01 が 110、奇数は SW02 が 110 です。既定値の 100 は設定しなくても同じ値ですが、シートには明記しておくと、投入後の <code>show standby brief</code> との突き合わせがしやすくなります。`,
      `<b>設問2（設定行）</b> <code>standby 31 priority 110</code> です。VLAN 31 は奇数なので CORE-SW02 が Active になります。グループ番号を省略すると 0 になり、ルールと合いません。`,
      `<b>設問3（ルールの意図）</b> VLAN ごとに Active を 2 台へ分け、外向きの通信を分散するためです。STP のルートブリッジを HSRP の Active と同じ側にそろえないと、通信がコア間のリンクを余計に通るので、そのような関連する値は設計担当に確認します。`,
    ],
    field: `<ol><li>ルールの文言をそのまま当てはめ、判断に迷うケース（VLAN ID が 1 や 4094、既存の VLAN と番号が重なるなど）は自分で決めずに設計担当へ確認します。</li>
<li>パラメータシートには、決めた値と一緒に「どのルールの何番を当てはめたか」を書くと、レビューが早くなります。</li>
<li>STP のルートブリッジや、track の対象など、HSRP と組み合わせる値も同じ VLAN の行にまとめておきます。</li></ol>`,
    pit: ['偶数・奇数の当てはめを逆にする。', '仮想 IP と実 IP の割り当て（.1 / .2 / .3）を取り違える。', 'preempt の記載を落とし、障害復旧後に Active が戻らない。', 'HSRP の Active と STP のルートブリッジが別々の機器になる。'],
    ref: `<ul><li><code>standby &lt;グループ&gt; ip</code> / <code>priority</code> / <code>preempt</code></li>
<li><code>show standby brief</code></li>
<li>RFC 2281（HSRP）</li></ul>`,
  },
  'build-ospf-template-review': {
    why: `<p>テンプレートは同じ内容を多数の機器に入れるので、1 つの誤りが全拠点に広がります。今回の 5 つの指摘は、どれも 1 台なら気づきにくく、20 台に入れてから問題になるものです。</p>
<div class="calc">reference-bandwidth の違いによるコストのずれ
  本社 10000 Mbps 基準: 100M 回線 = 10000 / 100 = 100
  拠点 1000 Mbps 基準:  100M 回線 = 1000 / 100  = 10
  → 同じ回線でも機器によってコストが 10 倍違い、行きと帰りで違う経路を選ぶ</div>`,
    qa: [
      `<b>設問1（指摘）</b> network 文の範囲、ルータ ID、reference-bandwidth、認証鍵の扱い、確認と中止条件の 5 つです。hello-interval は対向と同じ既定値なので問題ありません。指摘しなくてよい点を指摘すると、本当に直すべき点が埋もれます。`,
      `<b>設問2（展開の進め方）</b> 最初の 1 拠点で確認項目をすべて満たすことを確かめてからテンプレートを確定します。実機で初めて分かる差（IF 名の違い、OS の版による既定値の違い）を、残りの 19 拠点に持ち込まないためです。`,
      `<b>設問3（レビューコメント）</b> 指摘とどう直すかを組にして書きます。「network 文が広い」だけでなく「passive-interface default と 4 行の network 文にする」まで書くと、作成者がそのまま直せます。`,
    ],
    field: `<ol><li>レビューでは、テンプレートの各行が「設計のどの値から来ているか」を確かめます。設計書にない値（今回の reference-bandwidth 1000 など）は、作成者に根拠を聞きます。</li>
<li>拠点ごとに変わる値（アドレス、ルータ ID、鍵）は変数にし、パラメータシートから入れる形にします。</li>
<li>確認項目と中止条件、切り戻し手順もテンプレートの一部としてレビューします。</li>
<li>指摘は重要度（展開を止めるもの / 直してから展開するもの / 次回でよいもの）を付けて返します。</li></ol>`,
    pit: ['構文の誤りだけを見て、設計との整合（コスト・ルータ ID）を見ない。', '指摘だけ書いて、どう直すかを書かない。', '1 拠点目の結果を見ずに全拠点へ展開する。', '鍵やパスワードの入ったテンプレートを共有リポジトリに置く。'],
    ref: `<ul><li><code>auto-cost reference-bandwidth</code> / <code>passive-interface default</code> / <code>router-id</code></li>
<li><code>ip ospf authentication message-digest</code>（新しい機種では <code>ip ospf authentication key-chain</code> と HMAC-SHA も使える）</li>
<li>RFC 2328（OSPFv2）、RFC 5709（OSPFv2 HMAC-SHA 認証）</li></ul>`,
  },
  'lead-cutover-go-nogo': {
    why: `<p>Go / No-Go の判定は、試験の合否の数ではなく、「残っている問題の原因が分かっているか」「対策が確かめられているか」「失敗したときに戻せるか」「延期した場合のリスクはどうか」で決めます。今回は、不合格 1 件の原因と回避策が分かっていて、切り戻しも確かめてあります。延期すると保守切れの期間に入るので、条件を付けて実施するのが妥当です。</p>
<div class="calc">切り戻しの判断時刻の逆算
  作業枠の終わり           05:00
  − 想定外の作業のための余裕 15 分 → 04:45
  − 切り戻し後の確認       20 分 → 04:25
  − 切り戻し               25 分 → 04:00 ← この時刻までに切り戻すかを決める
  業務部門の確認要員は 03:00 まで → 業務の確認を 03:00 までに終える段取りが前提</div>`,
    qa: [
      `<b>設問1（判定）</b> 条件付き Go です。不合格が 1 件でもあれば No-Go とすると、原因が特定済みで回避策もある問題のために、保守切れのリスクを取ることになります。一方、本番機に回避策を入れていない状態で無条件に Go とすると、試験で確かめた構成と本番の構成が違ったまま実施することになります。`,
      `<b>設問2（判断時刻）</b> 05:00 から 25 + 20 + 15 = 60 分を引いて 04:00 です。判断時刻を決めておかないと、作業が遅れたときに「もう少しで直りそう」と続けてしまい、業務開始までに戻せなくなります。`,
      `<b>設問3（当日までに確かめること）</b> 回避策の本番投入と確認、判断時刻と判断者の共有、業務部門の確認時刻、夜間バッチとの重なりの 4 つです。OS の更新は試験していない変更なので、前日に入れるべきではありません。`,
      `<b>設問4（判定の記録）</b> 判定、根拠、条件、受け入れたリスク、判断した人を残します。後から「なぜ実施したか」を説明できる記録にするためです。`,
    ],
    field: `<ol><li>判定会の前に、試験結果の不合格項目ごとに「原因・対策・残るリスク」を 1 行にまとめておきます。</li>
<li>判定は Go / 条件付き Go / No-Go のどれかにし、条件付きの場合は「条件を満たせなかったら No-Go」まで決めます。</li>
<li>当日の判断時刻・判断者・連絡手段を、作業者全員と業務部門に共有します。</li>
<li>判定の記録は、プロジェクトの関係者が後から読める場所に残します。</li></ol>`,
    pit: ['不合格の数だけで判定する。', '延期した場合のリスク（保守切れ、次の作業枠までの期間）を比べない。', '切り戻しの判断時刻を決めず、作業の遅れをそのまま引きずる。', '判定を PM や上位者に預け、技術的な根拠を残さない。'],
    ref: `<ul><li>移行計画書の判定基準（Go / No-Go の条件、判断時刻、判断者）</li>
<li>ITIL の変更管理（変更諮問委員会 CAB、変更の承認と記録）</li></ul>`,
  },
});
