// 解説: content/03-routing.js
NW.setDebriefs({
  'rt-static-return': {
    why: `<p>IP の通信は往復です。行きのパケットは BR-RT01 のデフォルトルートで HQ-RT01 に届き、サーバまで行きます。サーバの応答は宛先 172.16.10.x で戻ってきますが、HQ-RT01 には 172.16.10.0/24 の経路がありません。最長一致で残るのはデフォルトルート（0.0.0.0/0 → 10.0.0.254、本社コア方向）なので、応答は拠点ではなく本社コアへ戻されてしまいます。</p>
<p>BR-RT01 から送信元を指定せずに ping すると、送信元は出口の Gi0/0 のアドレス 10.255.0.2 になります。10.255.0.0/30 は HQ-RT01 の直結ネットワークなので戻ってこられます。これが「ルータからは通るのに PC からは通らない」の理由です。</p>
<div class="calc">HQ-RT01 で 172.16.10.5 宛ての経路を探す
  172.16.20.0/24 → 一致しない
  10.0.100.0/24 など → 一致しない
  0.0.0.0/0 → 一致（/0）→ 10.0.0.254（本社コア）へ ✕
修正後: 172.16.10.0/24 → 一致（/24）→ 10.255.0.2（BR-RT01）へ ○</div>`,
    qa: [
      `<b>設問1（原因箇所）</b> 正解は「HQ-RT01 に 172.16.10.0/24 の戻り経路がない」です。<code>show ip route 172.16.10.0</code> を実行すると 0.0.0.0/0 のエントリが返ってきます。BR-RT01 のデフォルトルートは正しく行きは届いています。サーバの GW が誤っていれば、他の拠点（172.16.20.0/24）からも届かないはずです。帯域不足では ping が全部落ちることはありません。`,
      `<b>設問2（なぜルータからは通るのか）</b> 正解は「送信元指定なしの ping は出口 IF の 10.255.0.2 が送信元になり、本社側はその戻り経路を知っている」です。source 指定でも ICMP の種類は同じ Echo です。Gi0/1 は up/up です。拠点 PC の FW はルータから送信元指定した ping には関係しません。`,
      `<b>設問3（修正と確認）</b> HQ-RT01 に <code>ip route 172.16.10.0 255.255.255.0 10.255.0.2</code> を入れ、BR-RT01 から <code>ping 10.0.100.10 source Gi0/1</code> で確認します。ネクストホップを 10.0.0.254 にすると、また本社コアへ戻されるだけです。既存拠点 172.16.20.0/24 の設定と並べると、開通手順書から戻り経路の手順が抜けていたことが分かります。`,
    ],
    field: `<ol><li>開通試験は「端末と同じ条件」で行います。ルータからの ping は必ず LAN 側の IF を送信元に指定します（<code>ping X source Gi0/1</code>）。</li>
<li>行きの経路を各ホップで確認したら、戻りの経路も各ホップで <code>show ip route &lt;送信元&gt;</code> を確認します。</li>
<li>traceroute で全ホップ応答なし、または途中から応答なしのときは、行きではなく戻りの経路を疑います。応答（Time Exceeded）も送信元宛てに戻ってくるので、戻り経路がないとどのホップからも返ってきません。</li>
<li>スタティックで拠点を増やす運用では、開通手順書に「本社側の戻り経路追加」を必ず入れ、作業後に送信元指定の ping で確認します。</li></ol>`,
    pit: [
      `ルータから送信元を指定せずに ping して「開通確認 OK」とする。`,
      `戻り経路を入れたつもりで、ネクストホップを間違える（本社コア方向など）。`,
      `本社の手前に FW がある構成で、戻りだけ別の経路を通り、FW のステートフル検査で落とされる（非対称経路）。`,
      `拠点が増えても全拠点をスタティックで管理し続ける。拠点アドレスを集約できる設計（拠点全体を 172.16.0.0/16 など）か、OSPF/BGP による動的経路を検討します。`,
    ],
    ref: `<ul><li><code>ping 10.0.100.10 source Gi0/1</code>、<code>traceroute 10.0.100.10 source Gi0/1</code>、<code>show ip route 172.16.10.0</code></li>
<li><code>ip route 172.16.10.0 255.255.255.0 10.255.0.2</code></li>
<li>RFC 1812（ルータの要件、最長一致）</li></ul>`,
  },

  'rt-floating-static': {
    why: `<p>ルーティングテーブル（RIB）に入る経路は、まずプレフィックスが最も長いものが選ばれます。同じプレフィックスが複数の情報源から来たときだけ、AD（Administrative Distance、情報源の優先度）の小さい方が RIB に入ります。OSPF は 110、スタティックは既定で 1 です。</p>
<p>フローティングスタティックは、この仕組みを使って「同じプレフィックス・AD を 111 以上」にしたスタティックです。平常時は OSPF（110）が勝ち、スタティックは RIB に入らずに待機します。主回線が切れて OSPF の 10.0.0.0/8 が消えると、待機していたスタティックが RIB に入ります。主回線が戻れば OSPF が再び勝ち、自動で主回線に戻ります。</p>
<div class="calc">平常時（10.0.100.10 宛て）
  OSPF  10.0.0.0/8  AD 110  ← RIB に入る
  Static 10.0.0.0/8 AD 250  ← 待機
別案（/16 にした場合）
  Static 10.0.0.0/16 AD 250 ← /16 の方が長いので AD に関係なく優先 → 平常時から副回線</div>`,
    qa: [
      `<b>設問1（コマンド設計）</b> <code>ip route 10.0.0.0 255.0.0.0 192.168.255.1 250</code> のように AD を 111〜254 で付けます。慣例的に 200 や 250 がよく使われます。AD を省略すると 1 になり、OSPF より優先されて平常時から副回線を使います。255 は「使わない経路」の意味で RIB に入りません。`,
      `<b>設問2（最長一致の注意点）</b> 正解は「副回線（/16 の方が長いので AD に関係なく優先）」です。AD の比較は同じプレフィックス同士だけで行われます。10.0.100.10 は /8 と /16 の両方に一致し、長い /16 が選ばれます。ECMP は同じプレフィックス・同じ AD・同じメトリックのときだけです。`,
      `<b>設問3（切替条件の検証）</b> 正解は「OSPF の Dead タイマ（既定 40 秒）満了でネイバーが落ち、フローティングスタティックが有効になる」です。物理リンクが up のままでも、Hello が届かなくなるので OSPF が検知します。主経路がスタティックの場合はこうはならず、IP SLA と track で到達性を監視する必要があります。40 秒が長すぎるなら、Hello/Dead を短くするか BFD を使います。`,
    ],
    field: `<ol><li>主経路が動的ルーティング（OSPF/BGP）なら、それ自体のキープアライブで論理断も検知できます。主経路がスタティックなら、IP SLA＋track が必須です。</li>
<li>フローティングスタティックは主経路と同じプレフィックスで書きます。主回線で 0.0.0.0/0 も受けているので、デフォルトルートのバックアップも必要かを決めます。その場合、トンネルの宛先（IPsec の対向グローバル IP）への経路がデフォルトルートに頼っていると再帰的な問題が起きるので、トンネル宛先には ISP 向けのホストルートを別に入れておきます。</li>
<li>切替試験では、物理断・論理断・切り戻りの 3 つで、連続 ping の断時間を測ります。</li></ol>`,
    pit: [
      `AD を付け忘れ、平常時から副回線を使う。`,
      `主経路とプレフィックス長が違うスタティックを入れ、最長一致で平常時も副回線に流れる。`,
      `主経路もスタティックで、物理 up のまま網内断になると切り替わらない。`,
      `副回線側の戻り経路（本社から拠点への経路）を忘れ、片方向だけ切り替わる。`,
    ],
    ref: `<ul><li>主な AD（Cisco）: Connected 0、Static 1、eBGP 20、EIGRP 90、OSPF 110、IS-IS 115、RIP 120、iBGP 200</li>
<li><code>ip route 10.0.0.0 255.0.0.0 192.168.255.1 250</code>、<code>show ip route 10.0.100.10</code>、<code>ip sla</code> / <code>track</code></li>
<li>計算ドリル「最長一致」</li></ul>`,
  },

  'ospf-mtu-exstart': {
    why: `<p>OSPF のネイバーは Down → Init → 2-Way → ExStart → Exchange → Loading → Full と進みます。ExStart と Exchange は、お互いの LSDB の目次（DBD パケット）を交換する段階です。DBD にはインタフェースの IP MTU が入っていて、受け取った側は「相手の MTU が自分より大きければ DBD を受け取らない」というチェックをします（RFC 2328 10.6）。</p>
<p>HQ-RT01 は IP MTU 1500、BR-RT02 は 1400 でした。BR-RT02 は HQ-RT01 の DBD（MTU 1500）を受け取らずに捨てるので、BR-RT02 は EXSTART に残って DBD を送り直し続け、HQ-RT01 は EXCHANGE に進んだまま止まります。BR-RT02 の debug に出る「Nbr 1.1.1.1 has larger interface MTU」と「Retransmitting DBD」がその記録です。</p>
<p>キャリアの網は 1400 を超える IP パケットを通さないので、超えたものは網内で捨てられます。HQ-RT01 を 1500 のままにすると、OSPF だけでなく大きな業務パケットも届きません。</p>`,
    qa: [
      `<b>設問1（状態遷移の意味）</b> 正解は「MTU の不一致」です。Hello/Dead、エリア ID、認証、サブネットの不一致は Hello の段階で弾かれるので、ネイバー一覧に出てこないか、INIT から進みません。EXSTART/EXCHANGE で止まるのは MTU 不一致かルータ ID の重複が代表的です。`,
      `<b>設問2（修正）</b> HQ-RT01 の Gi0/2 に <code>ip mtu 1400</code> を入れて両端を揃えます。<code>ip mtu</code> を入れていなければ、<code>interface</code> 配下の <code>mtu 1400</code> でも IP MTU は 1400 になります。ただし L2 の MTU も下がり、IP 以外のプロトコルにも効くので、IP だけを揃えたいときは <code>ip mtu</code> を使います。修正後は <code>show ip ospf neighbor</code> で FULL、<code>show ip route ospf</code> で 172.16.30.0/24 などが入ったことを確認します。`,
      `<b>設問3（mtu-ignore を選ばない理由）</b> 正解は「HQ 側が 1500 のまま大きなパケットを送ると網内で捨てられ、LSA の再送や業務通信のブラックホールを起こす」です。mtu-ignore は比較を省くだけで、実際に通せるサイズは変わりません。IOS は mtu-ignore をサポートしています。コストやネイバー確立の速さとは関係ありません。なお mtu-ignore は DBD を捨てている側（MTU の小さい BR-RT02）に入れないと効かず、HQ-RT01 に入れても隣接は上がりません。`,
    ],
    field: `<ol><li>ネイバーがどの状態で止まっているかで原因の範囲が決まります。一覧に出ない・INIT なら Hello の条件、EXSTART/EXCHANGE なら MTU か RID、LOADING なら LSA の受け渡し（品質や MTU）を見ます。</li>
<li>両端で <code>show ip ospf interface</code> と <code>show ip interface | include MTU</code> を比べ、<code>debug ip ospf adj</code> で理由を確認します（本番では対象を絞り、終わったら <code>undebug all</code>）。</li>
<li>キャリアの MTU 制約があるときは、IP MTU を合わせるだけでなく TCP の MSS（<code>ip tcp adjust-mss 1360</code>）も調整し、DF 付きの大きい ping（<code>ping 10.254.1.2 size 1400 df-bit</code>）で通るサイズを確かめます。</li></ol>`,
    pit: [
      `<code>ip ospf mtu-ignore</code> で隣接だけ上げて終わりにする。`,
      `<code>mtu</code>（L2）と <code>ip mtu</code>（L3）を取り違える。`,
      `片側の業者任せにして、対向の設定値を確認しない。回線更改では両端の設定値を同じ表で管理します。`,
      `OSPF は上がったので OK として、大きいパケットの疎通（ファイル転送など）を確認しない。`,
    ],
    ref: `<ul><li><code>show ip ospf neighbor</code>、<code>show ip ospf interface Gi0/2</code>、<code>debug ip ospf adj</code>、<code>ping … size 1400 df-bit</code></li>
<li><code>ip mtu 1400</code>、<code>ip tcp adjust-mss 1360</code></li>
<li>RFC 2328（OSPFv2）10.1 ネイバーの状態、10.6 DBD の MTU チェック</li></ul>`,
  },

  'ospf-passive-default': {
    why: `<p><code>passive-interface</code> にしたインタフェースでは OSPF の Hello を送受信しません。インタフェースのネットワーク自体は OSPF で広告されますが、その先のルータとネイバーにはなりません。<code>passive-interface default</code> は全インタフェースを passive にするので、ネイバーが必要な IF だけ <code>no passive-interface</code> で外す必要があります。</p>
<p>作業者は手順書どおり Gi0/1 を no passive にしましたが、実際のアップリンクは Gi0/0 で、Gi0/1 は shutdown 中の未使用ポートでした。Gi0/0 が passive のままなので CORE-RT01 とのネイバーが落ち、DIST-RT01 は本社の経路とデフォルトルートを失いました。3F/4F の通信は DIST-RT01 で行き先がなくなっています。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「アップリンク Gi0/0 が passive のまま」です。<code>show ip protocols</code> の Passive Interface(s) に Gi0/0 があり、<code>show cdp neighbors</code> で CORE-RT01 につながっているのは Gi0/0 です。network 文（10.0.0.0/8）は全 IF を含んでいて正しく、Vlan30/40 も OSPF に入っています。CORE-RT01 の停止や RID 重複なら、passive の設定とは無関係に別の兆候（ログなど）が出ます。`,
      `<b>設問2（修正）</b> <code>router ospf 1</code> 配下で <code>no passive-interface GigabitEthernet0/0</code> を入れます。<code>no passive-interface default</code> で戻すとネイバーは上がりますが、ユーザセグメントに Hello が出る状態に戻るので監査要件を満たしません。修正後はネイバー FULL、経路受信、<code>ping 10.0.100.10 source Vlan30</code> を確認し、不要な <code>no passive-interface Gi0/1</code> も後で消しておきます。`,
    ],
    field: `<ol><li>作業前に <code>show ip ospf neighbor</code>、<code>show cdp neighbors</code>、<code>show ip route ospf | count</code> などで現状を取得します。</li>
<li>手順書に書かれた IF 名を、実機のネイバー情報と突き合わせてから作業します。</li>
<li>投入後すぐにネイバー数と経路数が作業前と同じかを確認し、違えばその場で切り戻します。</li>
<li>夜間作業でも、確認は作業者自身が行い、利用者の申告を待ちません。</li></ol>`,
    pit: [
      `手順書の IF 名を信じて、実機で裏を取らない。機種更改で IF 名が変わっていることもあります。`,
      `<code>passive-interface default</code> を入れる前に、no passive にする IF の一覧を作らない。`,
      `障害時に <code>no passive-interface default</code> で戻して終わりにし、監査要件を満たさない状態のまま放置する。`,
      `不要になった設定（今回の Gi0/1 の no passive）を残し、次の担当者を混乱させる。`,
    ],
    ref: `<ul><li><code>show ip protocols | section ospf</code>、<code>show ip ospf interface brief</code>、<code>show cdp neighbors</code></li>
<li><code>passive-interface default</code>、<code>no passive-interface GigabitEthernet0/0</code></li>
<li>RFC 2328（OSPFv2）</li></ul>`,
  },

  'ospf-area-design': {
    why: `<p>単一エリアの OSPF では、どこか 1 本の回線がフラップするたびに、エリア内の全ルータが LSA を受け取って SPF を計算し直します。エリアを分けると、エリアの中の変化（LSA タイプ 1・2）はそのエリアに閉じ、他のエリアには ABR が作る要約（タイプ 3）だけが届きます。さらに ABR で集約すると、他のエリアには集約経路 1 本しか見えず、拠点の回線が落ちても集約経路は変わらないので、他のエリアでは何も起きません。</p>
<div class="calc">集約の計算
  10.10.0.0〜10.10.3.0 の /24 が 4 つ → 4 = 2^2 → /24 − 2 = /22 → 10.10.0.0/22
  将来 6 拠点 → 8 = 2^3 を確保 → /24 − 3 = /21 → 10.10.0.0/21（10.10.0.0〜10.10.7.255）
  マスク: /21 = 255.255.248.0（第3オクテット 256 − 8 = 248）
参照帯域 10000Mbps のときのコスト: 10G = 1、1G = 10、100M = 100</div>
<p>集約の裏返しとして、京都の回線が落ちても他のエリアには見えません。本社から 10.10.1.5 宛てのパケットは集約経路で ABR まで来て、ABR が自動で作る Null0（集約範囲の破棄経路）で捨てられます。Null0 がないと、ABR が持っているデフォルトルートなどに流れてループすることがあります。</p>`,
    qa: [
      `<b>設問1（集約経路）</b> 10.10.0.0/22 です。4 拠点を過不足なく含む最小のブロックです。/21 にすると、まだ使っていない 10.10.4.0〜10.10.7.255 も含んでしまいます。`,
      `<b>設問2（将来拡張）</b> 10.10.0.0/21 です。6 拠点は 2 のべき乗に切り上げて 8 個分を確保します。拠点追加のたびに集約経路を変えると、他のエリアのルータすべてに変更が伝わります。`,
      `<b>設問3（ABR の設定）</b> <code>area 10 range 10.10.0.0 255.255.248.0</code> です。エリア間の集約は ABR の <code>area range</code>、外部経路（再配布）の集約は ASBR の <code>summary-address</code> と使い分けます。`,
      `<b>設問4（集約時の注意点）</b> 正解は「集約経路で ABR に送られ、ABR の Null0 で破棄される」です。本社ルータは集約経路しか知らないので、京都の断には気付きません。ICMP unreachable を返すのは ABR（Null0）で、本社ルータではありません。ループは Null0 があるので起きません。`,
      `<b>設問5（コスト設計）</b> <code>auto-cost reference-bandwidth 10000</code> です（単位は Mbps）。既定の 100 では 100M 以上がすべてコスト 1 になり、10G と 100M が同じコストになります。参照帯域は全ルータで同じ値に揃えないと、ルータごとにコストの見え方がずれて非対称な経路になります。`,
    ],
    field: `<ol><li>アドレスの払い出しとエリア設計はセットで考えます。エリア境界で集約できるように、エリアごとにまとまったブロックを予約します。</li>
<li>拠点が多いエリアは stub / totally stubby にして、外部経路やエリア間経路の LSA を減らすことも検討します。</li>
<li>集約すると個別拠点の断が他エリアから見えなくなるので、拠点の死活は監視サーバから直接確認する、といった監視側の対策を入れます。</li>
<li>参照帯域の変更はコストが全部変わるので、全ルータで同じ日に、経路の変化を確認しながら入れます。</li></ol>`,
    pit: [
      `集約範囲を大きく取りすぎて、他のエリアのアドレスまで含めてしまう（重複した集約で経路が吸い込まれる）。`,
      `集約だけ設計して、アドレスの予約をしない。後から追加した拠点が集約範囲の外になる。`,
      `参照帯域を一部のルータだけ変える。`,
      `集約後、拠点断を他エリアのルーティングで検知できると思い込んで、監視や切替の設計を誤る。`,
    ],
    ref: `<ul><li><code>area 10 range 10.10.0.0 255.255.248.0</code>、<code>summary-address</code>（ASBR）、<code>auto-cost reference-bandwidth 10000</code></li>
<li><code>show ip ospf database summary</code>、<code>show ip route 10.10.0.0 255.255.248.0</code>（Null0 の確認）</li>
<li>RFC 2328（OSPFv2）、計算ドリル「経路集約」</li></ul>`,
  },
});
