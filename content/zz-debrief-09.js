// 解説: content/09-routing-ext.js
NW.setDebriefs({
  'pc-traceroute-isolate': {
    why: `<p>tracert（Windows）/ traceroute は、TTL を 1, 2, 3… と増やしながらパケットを送ります。ルータは TTL を 1 減らして 0 になったら捨て、送信元に ICMP Time Exceeded を返します。この返事を並べると、宛先までに通ったルータが順番に分かります。</p>
<p>途中のルータが宛先への経路を持っていないときは、Time Exceeded ではなく ICMP Destination Unreachable（Net Unreachable）を返します。今回の「2 10.50.1.1 reports: Destination net unreachable」は、<b>1 ホップ目の BR-RT01 自身が</b>「10.200.5.10 への経路が無い」と言っているという意味です。</p>
<div class="calc">tracert 10.200.1.20（既存）  1: 10.50.1.1 → 2: 10.0.0.2 → 3: 10.200.1.20   届く
tracert 10.200.5.10（新設）  1: 10.50.1.1 → BR-RT01 が Net Unreachable          止まる
→ 2 本を並べると「1 ホップ目の後」で分かれている = BR-RT01 の経路表の違い
BR-RT01 のスタティック: 10.200.1.0/24, 10.200.2.0/24 のみ（10.200.5.0/24 なし）</div>`,
    qa: [
      `<b>設問1（どこで止まっているか）</b> 正解は「BR-RT01 が宛先への経路を持っていない」です。DC-RT01 に経路が無いなら、2 ホップ目に 10.0.0.2 が出てから止まるはずです。FS-NEW の FW が ICMP を落としているなら、DC-RT01 までは見えて最後が <code>* * *</code> になります。WAN 断なら既存サーバへの tracert も 2 ホップ目で止まります。`,
      `<b>設問2（経路の追加）</b> <code>ip route 10.200.5.0 255.255.255.0 10.0.0.2</code> を追加し、PC-OSK から tracert で 3 ホップ目に 10.200.5.10 が出ることを確認します。デフォルトルートを入れると拠点のインターネット通信（ローカルブレイクアウト）まで DC へ流れるので不可です。追加後は <code>write memory</code> で保存します。`,
    ],
    field: `<ol><li>「一部の宛先だけ届かない」と聞いたら、届く宛先と届かない宛先の両方に tracert し、どのホップから違うかを見ます。</li>
<li>Destination net unreachable はそのホップ自身に経路が無い、<code>* * *</code> の連続は ICMP 遮断・戻り経路なし・宛先停止のどれか、と読み分けます。</li>
<li>経路が無いルータで <code>show ip route &lt;宛先&gt;</code> を確認し、他の同種セグメント（10.200.1.0/24）の設定と比べます。</li>
<li>サーバセグメント新設時の手順書には「全拠点ルータへの経路反映」と「各拠点からの疎通確認」を入れます。</li></ol>`,
    pit: [
      `tracert が止まった次のホップを原因と決めつける。Unreachable を返したのは表示されたアドレスのルータ自身です。`,
      `Windows の tracert は ICMP Echo、Cisco/Linux の traceroute は UDP を使うことを知らず、FW の許可内容で結果が変わるのを見落とす。`,
      `とりあえずデフォルトルートで解決し、意図しない経路（インターネット宛ての DC 経由）を作る。`,
    ],
    ref: `<ul><li><code>tracert 10.200.5.10</code>（Windows）、<code>traceroute 10.200.5.10 source Gi0/1</code>（IOS）、<code>show ip route 10.200.5.10</code>、<code>show ip route static</code></li>
<li>RFC 792（ICMP Type 3 Destination Unreachable / Type 11 Time Exceeded）、RFC 1393（traceroute）</li></ul>`,
  },

  'ospf-reference-bandwidth': {
    why: `<p>OSPF のコストは「参照帯域 ÷ インターフェースの帯域」で、1 未満は 1 になります。IOS の既定の参照帯域は 100Mbps なので、100M 以上のリンクはすべてコスト 1 になり、10G と 1G の区別がつきません。区別がつかないと、コストの合計はホップ数と同じになり、ホップの少ない 1G 直結が選ばれます。</p>
<div class="calc">既定（参照帯域 100M）
  10G 経路: Te0/1 1 + Te1/0/2 1 + Vlan200 1 = 3
  1G 直結 : Gi0/2 1 + Vlan200 1             = 2   ← 選ばれる
参照帯域 100000（100G）に変更後
  10G = 100000/10000 = 10、1G = 100000/1000 = 100（Vlan200 の SVI も既定 1G で 100）
  10G 経路: 10 + 10 + 100 = 120   ← 選ばれる
  1G 直結 : 100 + 100     = 200</div>
<p>コストは「パケットを出す側のインターフェース」で加算されます。A-RT01 から見た経路は、A-RT01 の出口、DC-CORE01 の出口、DC-CORE02 の宛先セグメントの順に足します。参照帯域が機器ごとに違うと、同じ 10G でも機器によってコストが 1 だったり 10 だったりして、設計どおりに計算できなくなります。</p>`,
    qa: [
      `<b>設問1（現状のコスト）</b> 3 です。100M ÷ 10G = 0.01 は 1 に切り上げなので、3 区間とも 1 です。1G 直結は 1+1 = 2 なので、こちらが選ばれて 1G 回線に全通信が乗りました。`,
      `<b>設問2（参照帯域の変更）</b> 3 台すべてで <code>router ospf 1</code> → <code>auto-cost reference-bandwidth 100000</code> を入れます。A-RT01 だけ変えても今回は経路が変わりますが（10+1+1=12 と 100+1=101）、他のルータから見たコストは古い基準のままで、別の経路で同じ問題が残ります。IOS が「全ルータで揃えて」と警告を出すのはそのためです。`,
      `<b>設問3（別の方法）</b> 正解は「1G 回線の両端に <code>ip ospf cost 100</code>」です。passive-interface にすると隣接が張れず、バックアップとして使えません。bandwidth を 10G にすると、コストは変わりますが QoS や監視の帯域計算も狂います。OSPF を止めると切替が手動になります。`,
    ],
    field: `<ol><li>OSPF 導入時に、ネットワーク内で最も速いリンク以上の参照帯域（例: 100G なら 100000、400G 時代なら 400000）を決め、全ルータで揃えます。</li>
<li>途中で変更する場合は、作業中に機器ごとの基準がずれて経路が一時的に変わります。影響の少ない時間帯に、全台を短時間で続けて変更します。</li>
<li>変更前後で <code>show ip ospf interface brief</code> のコストと、主要な宛先の <code>show ip route</code> を記録して比べます。</li>
<li>「使用率が偏っている」アラートでは、まず経路（どの IF から出ているか）とコストを確認します。</li></ol>`,
    pit: [
      `1 台だけ参照帯域を変えて終わる。`,
      `SVI や Port-channel の帯域を誤解する。SVI は既定 1G、Port-channel はメンバーの合計で、メンバーが減るとコストも変わります（設定次第）。`,
      `<code>bandwidth</code> コマンドで速度表示を変えてコストを調整する。帯域を使う他の機能（QoS、EIGRP、監視）まで変わります。`,
      `バックアップ回線のコストを決めず、たまたまホップ数で主系が選ばれている状態のまま運用する。`,
    ],
    ref: `<ul><li><code>show ip ospf interface brief</code>、<code>show ip protocols</code>、<code>show ip route 10.200.1.0</code></li>
<li><code>auto-cost reference-bandwidth 100000</code>、<code>ip ospf cost 100</code></li>
<li>RFC 2328（OSPFv2、コストの定義はインターフェースの出力側）</li></ul>`,
  },

  'redist-route-map': {
    why: `<p><code>redistribute static subnets</code> は「そのルータにあるスタティックルートすべて」を OSPF の外部経路（Type-5 LSA、E2）として広告します。HQ-RT01 には取引先 172.20.0.0/16 の他に、OOB 管理網 192.168.100.0/24 と、BGP 集約用の 10.0.0.0/8 → Null0 があるので、3 つとも全拠点に配られています。</p>
<p>route-map を付けると、route-map で permit された経路だけが再配布されます。route-map の最後には暗黙の deny があるので、「許可するものだけを書く」形にできます。</p>
<div class="calc">修正前  Type-5: 10.0.0.0/8, 172.20.0.0/16, 192.168.100.0/24  → 拠点に O E2 が 3 本
修正後  Type-5: 172.20.0.0/16                               → 拠点に O E2 が 1 本
E2 のメトリック 20 は再配布の既定値（内部コストを加算しない）</div>
<p>10.0.0.0/8 → Null0 が拠点に広告されると、拠点は「経路の無い 10.x 宛て」をすべて HQ へ送り、HQ で捨てられます。拠点ルータで Unreachable が返らなくなるので、切り分けが難しくなります。</p>`,
    qa: [
      `<b>設問1（影響の確認）</b> 正解は 172.20.0.0/16、192.168.100.0/24、10.0.0.0/8 の 3 つです。<code>show ip ospf database external</code> の Link ID に 3 つとも出ています。10.200.1.0/24 は OSPF の内部経路（O）で、再配布とは関係ありません。`,
      `<b>設問2（route-map で絞る）</b> <code>ip prefix-list PARTNER seq 5 permit 172.20.0.0/16</code>、<code>route-map STATIC-TO-OSPF permit 10</code> / <code>match ip address prefix-list PARTNER</code>、<code>redistribute static subnets route-map STATIC-TO-OSPF</code> の 3 つが必要です。prefix-list を書いただけ、route-map を作っただけでは再配布の動作は変わりません。BR-RT01 で O E2 が 172.20.0.0/16 だけになったことを確認します。`,
      `<b>設問3（再配布の原則）</b> 正解は「必ず route-map などで対象を明示し、設計書に書く」です。経路数が少なくても、後からスタティックを足した人は再配布の存在に気付きません。双方向再配布ではタグを付けて戻さないようにしないと、経路のループやフラップが起きます。Null0 の集約経路は、意図した場所（BGP など）以外に出してはいけません。`,
    ],
    field: `<ol><li>再配布の設定を見たら、まず route-map の有無を確認します。無ければ「今あるもの全部」が対象です。</li>
<li>受け側（拠点）の <code>show ip route ospf</code> と、送り側の <code>show ip ospf database external</code> で、実際に何が広告されているかを一覧にします。</li>
<li>許可リスト方式（prefix-list で permit したものだけ）で route-map を作ります。投入順は prefix-list → route-map → redistribute の route-map 指定です。逆順にすると、空の route-map が付いた瞬間に全部 deny され、必要な経路まで消えます。</li>
<li>変更後は受け側のテーブルで、消えるべき経路が消え、残るべき経路が残っていることを確認します。</li></ol>`,
    pit: [
      `redistribute に存在しない route-map 名を指定する（IOS では一致なし扱いで何も再配布されない）。`,
      `<code>subnets</code> を付け忘れる。クラスフルな経路しか再配布されません（古い IOS）。`,
      `双方向再配布でタグを使わず、経路がプロトコル間を回る。`,
      `管理用ネットワークを経路で隠すだけで安心する。ACL や VRF でのアクセス制御も必要です。`,
    ],
    ref: `<ul><li><code>show ip ospf database external</code>、<code>show ip route ospf</code>、<code>show route-map</code>、<code>show ip prefix-list</code></li>
<li><code>redistribute static subnets route-map X</code>、<code>set tag</code> / <code>match tag</code></li>
<li>RFC 2328（Type-5 AS-External-LSA、E1/E2）</li></ul>`,
  },

  'pbr-guest-isp2': {
    why: `<p>通常のルーティングは宛先アドレスだけで出口を決めます。PBR（Policy Based Routing）は、送信元などの条件で出口を変える仕組みで、<code>ip policy route-map</code> を付けたインターフェースで<b>受信した</b>パケットにだけ効きます。</p>
<p>ゲストのパケットは Gi0/1.30 で受信して Gi0/0（ISP1）から出ます。PBR が Gi0/0 に付いていると、Gi0/0 で受信するのはインターネットからの戻りパケット（宛先が NAT 後のグローバルアドレス）だけで、ACL GUEST（送信元 10.30.0.0/24）に一致しません。そのため matches は 0 のままでした。</p>
<div class="calc">修正前  Gi0/1.30 受信（10.30.0.x → インターネット）→ PBR なし → 既定経路 → ISP1
         Gi0/0 受信（インターネット → 203.0.113.x）→ PBR あり → ACL 不一致 → 0 packets
修正後  Gi0/1.30 受信 → ACL 10: 社内宛て deny（通常ルーティング）
                       → ACL 20: その他 permit → next-hop 198.51.100.1（track 2 が Up のとき）</div>
<p>PBR はルーティングの前に処理され、NAT（inside → outside）はルーティングの後に処理されます。ゲストの通信は ISP2 側の Gi0/2（ip nat outside）から出るので、ISP2 のアドレスで NAT されます。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「PBR が受信側でない Gi0/0 に付いている」です。<code>show ip policy</code> で適用 IF が分かります。ACL GUEST の範囲は正しく、track 2 は Up です。NAT はルーティングの後なので、PBR の判定には影響しません。`,
      `<b>設問2（修正）</b> Gi0/0 から <code>no ip policy route-map GUEST-PBR</code> で外し、Gi0/1.30 に <code>ip policy route-map GUEST-PBR</code> を付けます。<code>show route-map GUEST-PBR</code> の Policy routing matches が増えれば効いています。Gi0/0 に残すと無駄な処理が増えるだけでなく、後から ACL を変えたときに戻りパケットが一致して想定外の転送をするおそれがあります。`,
      `<b>設問3（障害時の動作）</b> 正解は「track が Down の間は次ホップが無効になり、通常のルーティング（ISP1）で転送される」です。<code>verify-availability ... track</code> を付けない <code>set ip next-hop</code> は、次ホップが ARP で解決できる限り送り続けるので、ISP2 の先の障害ではゲストが通信できなくなります。`,
    ],
    field: `<ol><li>PBR を設計するときは「どの IF で受けたパケットに効かせるか」を最初に決めます。ルータ自身が出すパケット（syslog、NTP など）は <code>ip local policy route-map</code> が必要です。</li>
<li>次ホップの死活は IP SLA（ICMP echo を ISP2 の先の安定した宛先へ）と track で見て、Down 時に通常のルーティングへ戻すようにします。</li>
<li>確認は <code>show ip policy</code>、<code>show route-map</code> の matches、ゲスト端末からの traceroute（2 ホップ目が ISP2 側になること）で行います。</li>
<li>PBR は show ip route に出ないため、障害時に気付かれにくい設定です。構成図と設計書に必ず書いておきます。</li></ol>`,
    pit: [
      `PBR を出口側（WAN 側）に付ける。`,
      `ACL の deny 行を「破棄」と誤解する。PBR の ACL で deny は「PBR の対象外 = 通常のルーティング」です。`,
      `track を付けず、ISP2 障害時にゲストだけ全断する。`,
      `PBR で振り分けた後の NAT（出口 IF のアドレス）を考慮せず、ISP2 側の NAT 設定を忘れる。`,
    ],
    ref: `<ul><li><code>show ip policy</code>、<code>show route-map GUEST-PBR</code>、<code>show track 2</code>、<code>show ip sla statistics</code></li>
<li><code>ip policy route-map</code>、<code>ip local policy route-map</code>、<code>set ip next-hop verify-availability A 1 track N</code></li></ul>`,
  },

  'vrf-ip-removed': {
    why: `<p>VRF は 1 台のルータの中にルーティングテーブルを複数持たせる機能です。インターフェースはどれか 1 つの VRF に属し、そのアドレスと直結経路はその VRF のテーブルに入ります。IOS では、すでに IP アドレスがあるインターフェースに <code>vrf forwarding</code> を入れると、グローバルのテーブルからアドレスを外すために <b>IP アドレスを削除</b>します。作業ログの「IPv4 disabled and address(es) removed」がそのメッセージです。</p>
<div class="calc">投入順  ip address 10.1.1.1/24 → vrf forwarding TENANT-B
結果    Gi0/3: VRF TENANT-B、IP unassigned → TENANT-B のテーブルに 10.1.1.0/24 なし
正しい順 vrf forwarding TENANT-B → ip address 10.1.1.1/24</div>
<p>テナント A と B が同じ 10.1.1.0/24 を使えるのは、テーブルが分かれているからです。そのぶん確認コマンドも VRF を指定しないと、意図しないテーブルを見ることになります。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「IP アドレスの後に vrf forwarding を入れたため削除された」です。<code>show ip vrf interfaces</code> で Gi0/3 が TENANT-B に属しているので、VRF は定義済みです。アドレス重複は VRF が分かれているので問題ありません。Protocol は up なので shutdown でもありません。`,
      `<b>設問2（復旧と確認）</b> Gi0/3 に <code>ip address 10.1.1.1 255.255.255.0</code> を入れ直し、<code>ping vrf TENANT-B 10.1.1.10</code> で確認して保存します。VRF を指定しない <code>ping 10.1.1.10</code> はグローバルのテーブルを使うので、そもそも 10.1.1.0/24 がありません。`,
      `<b>設問3（確認コマンドの注意）</b> 正解は「ping vrf で確認し、どの VRF で確認したかを記録する」です。<code>ping vrf TENANT-A 10.1.1.10</code> はテナント A の端末が応答して成功するので、VRF を取り違えると「直った」と誤判定します。<code>show ip route</code> はグローバルだけで、VRF は <code>show ip route vrf X</code> で見ます。`,
    ],
    field: `<ol><li>VRF 収容作業の手順書は「vrf forwarding → ip address → no shutdown」の順に固定し、既存 IF を移す場合は「アドレスが消えるので入れ直す」と明記します。</li>
<li>作業中に出たメッセージは、警告も含めて作業ログに残し、作業後に見直します。</li>
<li>作業後確認は <code>show ip vrf interfaces</code>（IF と VRF とアドレスの対応）、<code>show ip route vrf X</code>、<code>ping vrf X</code> をセットで行います。</li>
<li>投入履歴は <code>archive</code> / <code>log config</code> を有効にしておくと後から追えます。</li></ol>`,
    pit: [
      `VRF を指定しない ping で確認する。`,
      `別の VRF の同じアドレスが応答して、正常と誤判定する。`,
      `IPv6 アドレスも同様に消えることを忘れる（<code>vrf definition</code> で IPv6 を使う場合）。`,
      `HSRP/VRRP の設定も IP アドレスと一緒に消えることがあり、入れ直しが漏れる。`,
    ],
    ref: `<ul><li><code>show ip vrf interfaces</code>、<code>show ip route vrf TENANT-B</code>、<code>ping vrf TENANT-B 10.1.1.10</code>、<code>show archive log config all</code></li>
<li><code>vrf definition</code> / <code>ip vrf</code>、<code>vrf forwarding</code></li>
<li>RFC 4364（BGP/MPLS IP VPN、VRF の考え方）</li></ul>`,
  },

  'carrier-l3vpn-migration': {
    why: `<p>キャリアの IP-VPN（MPLS L3VPN）では、各拠点の CE ルータとキャリアの PE ルータが eBGP で経路を交換し、キャリア網の中で他拠点へ配られます。全拠点が同じ AS 65010 だと、他拠点の経路の AS_PATH は「（キャリア AS） 65010」になります。受け取った拠点ルータは自分の AS 65010 を見つけ、eBGP のループ防止で経路を捨てます。</p>
<div class="calc">大阪の経路が東京 CE に届くとき
  何もしない   AS_PATH: 64600 65010  → 東京 CE「自 AS を含む」→ 破棄
  as-override  AS_PATH: 64600 64600  → PE が 65010 をキャリア AS に書き換え → 受信
  allowas-in   AS_PATH: 64600 65010  → CE 側で自 AS を 1 回まで許可 → 受信</div>
<p>並行稼働中は、本社・DC が両方の網の経路を持ちます。切替前の拠点は現行網からしか経路が来ず、切替後の拠点は新網からしか来ないので、拠点宛ては自然に正しい網が選ばれます。両網に存在する宛先（本社・DC 自身）は LOCAL_PREF で優先網を明示しないと、行きと戻りで別の網を通ることがあります。</p>`,
    qa: [
      `<b>設問1（同一 AS の問題）</b> 正解は「自 AS を見つけてループとみなし破棄する」です。ピアは張れますし、キャリアも経路を広告しますが、CE が受け取った時点で捨てます。対策はキャリア側の as-override か CE 側の allowas-in で、新キャリアがどちらに対応しているかを契約前に確認します。`,
      `<b>設問2（並行稼働中の経路選択）</b> 正解は「経路の受信元で自然に決まり、両網から受ける宛先は LOCAL_PREF で優先網を明示する」です。何もしないと、本社・DC 間などは AS_PATH 長やルータ ID で決まり、意図と違う網を通ることがあります。新網の経路を全部捨てると切替後の拠点に届きません。スタティックで向けると、切替前の拠点に届かなくなります。`,
      `<b>設問3（網間の中継）</b> 正解は「本社/DC で両網を中継する」「中継点の帯域を見積もる」です。キャリア同士の直結は通常提供されません。拠点間通信を止めると業務影響が出ます。中継点が 1 か所だと単一障害点になるので、本社と DC の 2 か所で中継できるとよいです。`,
      `<b>設問4（1 拠点の切替手順）</b> 事前準備 → 作業開始連絡と切替前の記録 → 新網ピア有効化と経路受信確認 → 現行網ピア停止 → 切替後確認 → 撤去依頼、の順です。現行網を先に止めると、新網に問題があったときに通信断になります。切替前の記録（経路数、疎通結果）がないと、切替後の結果が正常かどうか比べられません。`,
      `<b>設問5（移行計画）</b> 切替順（パイロット → 小規模 → 大規模）、切り戻しの判断基準と手順、as-override/allowas-in、中継点の帯域と冗長、並行期間の監視、切替後の試験項目が入っていれば十分です。切り戻しの判断基準は「何分以内に何が起きたら」と具体的に書きます。`,
    ],
    field: `<ol><li>契約前に新キャリアへ確認する項目: PE-CE のルーティング方式、as-override の提供、受信経路数の上限、QoS のクラスとマーキング、MTU。</li>
<li>パイロット拠点で 1 拠点分の手順を実際に通し、所要時間と確認項目を確定してから横展開します。</li>
<li>並行期間は両網の BGP ピア状態と受信経路数を監視し、「拠点数と経路数が一致するか」を毎日確認します。</li>
<li>現行回線は切替後すぐに撤去せず、切り戻しの期限（例: 翌営業日）まで残します。</li></ol>`,
    pit: [
      `as-override の有無を確認せずに契約し、切替当日に経路が受け取れない。`,
      `並行期間の網間中継を忘れ、切替済み拠点と未切替拠点が通信できない。`,
      `本社・DC で優先網を決めず、行きと戻りで網が違う非対称通信が FW で落ちる。`,
      `新網の QoS クラスのマーキングが現行と違い、IP 電話の品質が落ちる。`,
    ],
    ref: `<ul><li><code>show ip bgp summary</code>、<code>show ip bgp neighbors X received-routes</code>、<code>show ip bgp regexp</code></li>
<li><code>neighbor X allowas-in 1</code>（CE）、<code>neighbor X as-override</code>（PE）、<code>set local-preference</code></li>
<li>RFC 4364（BGP/MPLS IP VPN）、RFC 4271（AS_PATH によるループ検出）</li></ul>`,
  },
});
