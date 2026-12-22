// 「詳しく」欄から本文へ移す節（Issue: 重要な説明が「詳しく」に埋もれている）
// 基準: 本文 = そのスキルの基本の仕組み・定義・本文が前提にしている用語。
//       詳しく = 実務で実際に気になる点（例外・設計上の判断・事例・機種ごとの差）。
// 詳しく欄（content/learn/deep-*.js）に登録された項目を、読み込み後にここで取り出して本文の図の組に入れる。
// 図はそのまま使い、本文は 4 欄（NW.body4）で書き直す。
// 1 件ごと: [スキルID, 詳しくがある節, 詳しくの見出し, { to: 入れる節（省略時は同じ節）, sec: { h, after }（新しい節にする）, body: 4 欄 }]
(function () {
  const take = (id, h, dh) => {
    const s = NW.learn[id] && NW.learn[id].secs.find(x => x.h === h);
    const i = s && (s.deep || []).findIndex(d => d.h === dh);
    if (!s || i < 0) { console.warn('本文へ移す詳しくが見つかりません:', id, h, dh); return null; }
    const [d] = s.deep.splice(i, 1);
    if (!s.deep.length) delete s.deep;
    return d;
  };
  NW.promoteDeep = list => list.forEach(([id, h, dh, o]) => {
    const d = take(id, h, dh); if (!d) return;
    if (o.sec) NW.addSecAfter(id, o.sec.after, { h: o.sec.h, fig: d.fig, body: o.body, cfg: d.cfg, deep: o.sec.deep });
    else NW.addPartsAfter(id, o.to || h, [{ h: o.h || dh, fig: d.fig, body: o.body, cfg: d.cfg }]);
  });

  NW.promoteDeep([
    // ---------------------------------------------------------------- base-model
    ['base-model', '7 つの層と TCP/IP', 'IP ヘッダの中身', { to: 'カプセル化', body: {
      need: 'traceroute・ACL・QoS の結果を読むときは、それぞれが IP ヘッダのどの値を使っているかが分からないと、結果の意味を判断できません。',
      what: 'IPv4 ヘッダ（RFC 791、オプションなしで 20 バイト）には、送信元・宛先 IP のほかに、TTL・プロトコル番号・DSCP（RFC 2474 で ToS の上位 6 ビットを定義し直したもの）・DF ビットなどが入っています。',
      result: 'TTL はルータを越えるたびに減り、0 になると破棄されます。traceroute はこれを使って経路を調べます。ACL の <code>permit tcp</code> / <code>permit udp</code> はプロトコル番号（6 / 17）で、QoS は DSCP で通信を見分けます。',
      check: 'Wireshark でパケットを選び、詳細画面の Internet Protocol Version 4 を開くと、Time to Live・Protocol・Differentiated Services Field・Flags（Don\'t fragment）の値が見えます。',
    } }],
    ['base-model', 'ルータを越えたときに変わるもの', 'ARP を含めた一連の流れ', { body: {
      need: 'キャプチャする区間で MAC が違う理由や、ping の 1 発目だけが落ちる理由は、ルータが 1 つのパケットに何をしているかを順に追わないと説明できません。',
      what: 'ルータは、宛先 MAC が自分宛てのフレームから IP パケットを取り出し、経路表で出力 IF とネクストホップを決め、TTL を 1 減らしてヘッダチェックサムを計算し直し、ネクストホップの MAC を宛先にした新しいフレームで送ります。ネクストホップの MAC が ARP テーブルに無ければ、先に ARP 要求を出します。',
      result: '送信元・宛先 IP は変わらず、MAC は区間ごとに付け替わります。Cisco IOS のルータは ARP の応答を待つ間のパケットを破棄するので、最初の ping が 1 発だけ落ちます（<code>.!!!!</code>）。',
      check: 'ルータで <code>show ip arp</code> のネクストホップの行、PC で <code>arp -a</code> のゲートウェイの行を見ます。両方の区間でキャプチャすると、宛先 IP は同じで宛先 MAC だけが違うことが分かります。',
    } }],
    ['base-model', 'MTU と MSS', 'Path MTU Discovery とブラックホール', { body: {
      need: '小さい ping は通るのに Web やファイル転送だけが止まる症状は、送り元が経路の途中の小さい MTU に合わせる仕組みが働いていないときに起きます。',
      what: 'Path MTU Discovery（IPv4 は RFC 1191）では、送り元が DF ビットを立てて送ります（TCP の通信は通常 DF 付きです）。次の区間の MTU を超えたルータはパケットを破棄し、ICMP Destination Unreachable（Fragmentation Needed、type 3 code 4）に次の区間の MTU を入れて返します。送り元はその値まで小さくして送り直します。',
      result: '途中の FW がこの ICMP を破棄していると、送り元は小さくできず、大きいパケットだけが届きません（PMTUD ブラックホール）。ルータの <code>ip tcp adjust-mss</code> で SYN の MSS を書き換えると、ICMP に頼らず最初から小さく送らせられます。ただし TCP にしか効きません。',
      check: 'PC から <code>ping -f -l 1472 宛先</code>（Windows）で DF 付きの大きい ping を送り、通らなくなるサイズを探します。キャプチャで ICMP type 3 code 4 が返ってきているかを見ます。',
    } }],
    ['base-model', 'MTU と MSS', 'ヘッダが増える場面と目安', { body: {
      need: 'トンネルや PPPoE で増えるヘッダの量が分からないと、IF の MTU と MSS をいくつにすればよいか決められません。',
      what: '区間ごとに足されるヘッダの量を足して、経路で一番小さい MTU を求めます。MSS は MTU から IP と TCP のヘッダを引いた値で、IPv4 なら MTU − 40（IP 20 + TCP 20）、IPv6 なら MTU − 60（IP 40 + TCP 20）です。',
      result: '一番小さい区間に合わせて MTU と MSS を設定すると、大きいパケットも分割や破棄なしで届きます。',
      check: 'トンネルのあるルータで <code>show interfaces Tunnel0</code> の Tunnel transport MTU の行、<code>show running-config interface Tunnel0</code> の <code>ip mtu</code> と <code>ip tcp adjust-mss</code> を見ます。',
    } }],
    // ---------------------------------------------------------------- l1-media
    ['l1-media', 'ケーブルの種類と届く距離', 'UTP のカテゴリと光の規格名', { body: {
      need: 'UTP はカテゴリで速度が決まり、光はモジュールの型番でファイバの種類が決まります。対応が分からないと、必要な速度と距離に合う部品を選べません。',
      what: 'UTP の 100 m は、壁の中の配線 90 m と両端のパッチコードを合わせた全長です。光の規格名は「速度 GBASE-方式 レーン数」の形で、S は 850 nm で MMF、L は 1310 nm で SMF、末尾の 4 は 4 レーンを表します。',
      result: '100GBASE-SR4 は MMF の 8 芯（送信 4 ＋ 受信 4）、100GBASE-LR4 は SMF の 2 芯に 4 つの波長を重ねて使います。型番から、敷設するファイバの種類と芯数が決まります。',
      check: 'スイッチで <code>show interfaces status</code> の Type 欄と <code>show inventory</code> の PID でモジュールの規格を、ケーブルの外被の印字でカテゴリとファイバの種類を見ます。',
    } }],
    ['l1-media', '光の損失（パワーバジェット）', '受けられる範囲と過入力', { body: {
      need: '区間の損失がどこまでならリンクするかが分からないと、コネクタやパッチパネルを何か所まで入れてよいか、受信パワーの値が正常かを判断できません。',
      what: 'パワーバジェットは、送信パワーの最小値から受信感度（受けられる最小のパワー）を引いた値で、区間で失ってよい損失の上限です。受信パワーには上限もあり、超えると受信側が飽和します（過入力）。',
      result: '区間の損失の合計がパワーバジェットを超えると、受信パワーが受信感度を下回り、エラーやリンク断になります。短い区間に長距離用のモジュールを使うと、上限を超えてエラーになります。',
      check: '<code>show interfaces transceiver detail</code> の Optical Receive Power の値と、同じ行の Low Alarm / High Alarm のしきい値を比べます。工事のときに光パワーメータや OTDR で測った値とも比べます。',
    } }],
    // ---------------------------------------------------------------- l1-duplex
    ['l1-duplex', '半二重と全二重', 'late collision が異常な理由', { body: {
      need: 'デュプレックス不一致で half 側に late collision が増える理由は、半二重の送り方を知らないと説明できません。',
      what: '半二重の Ethernet は CSMA/CD（IEEE 802.3）で送ります。送る前に伝送路が空いているかを確かめ（キャリアセンス）、送信中に衝突を検出したら送信を止め、ランダムな時間待って送り直します。衝突は、最初の 64 バイトを送り終えるまでに検出される設計です。',
      result: '64 バイトを送った後の衝突（late collision）は、規格どおりに組んだ半二重の伝送路では起きません。1G 以上のリンクは実際には全二重で使うので、late collision はほぼデュプレックス不一致を示します。',
      check: '<code>show interfaces Gi0/5</code> の late collision と collisions のカウンタ、<code>show interfaces status</code> の Duplex 欄（a-half / a-full）を見ます。',
    } }],
    // ---------------------------------------------------------------- l2-vlan / l2-trunk / l2-stp / l2-sec
    ['l2-vlan', 'VLAN 同士の通信', 'SVI・サブ IF・ルーテッドポート', { body: {
      need: 'VLAN 間の通信をどの機器のどの IF で転送させるかで、性能の上限と、IF が down になる条件が変わります。',
      what: 'VLAN 間の転送には、ルータのサブ IF（トランク 1 本に VLAN ごとの論理 IF、<code>encapsulation dot1Q</code>）、L3 スイッチの SVI（<code>interface Vlan10</code>）、ルーテッドポート（<code>no switchport</code> で IP を付けたポート）の 3 つの形があります。',
      result: 'SVI はハードウェアで転送するので速く、ルータのサブ IF はルータの処理性能とトランク 1 本の帯域が上限です。SVI は、その VLAN が作られていて、その VLAN で転送状態のポートが 1 つ以上ないと up になりません。',
      check: '<code>show ip interface brief</code> の Vlan10 の Status / Protocol、<code>show vlan brief</code> のその VLAN のポート、<code>show interfaces trunk</code> でその VLAN を通すトランクを見ます。',
    } }],
    ['l2-trunk', 'トランクと 802.1Q タグ', 'タグの中の情報', { h: '802.1Q タグの中身', body: {
      need: 'キャプチャでタグを読むときや、VLAN 番号の範囲・L2 の優先度を決めるときは、タグのどこに何が入っているかを知る必要があります。',
      what: '802.1Q タグ（IEEE 802.1Q）は送信元 MAC の後ろに入る 4 バイトで、TPID（0x8100）、PCP（3 ビット、CoS 値 0〜7）、DEI（1 ビット）、VLAN ID（12 ビット）でできています。',
      result: 'VLAN ID は 12 ビットなので 0〜4095 で、0 と 4095 は予約のため、使えるのは 1〜4094 です。PCP は L3 の DSCP とは別の値なので、トランクを越えて QoS を効かせるときは、どちらの値を信用するか（trust）を決めます。',
      check: 'トランクのポートでキャプチャし、Wireshark の 802.1Q Virtual LAN の ID と Priority を見ます。',
    } }],
    ['l2-stp', 'ルートブリッジとポートの役割', 'ルートポートの決まり方とコスト', { body: {
      need: 'ルートブリッジが決まった後、各スイッチがどのポートでルートに向かい、どのポートをブロックするかは、コストの比べ方を知らないと予想できません。',
      what: '各スイッチは、ルートまでのパスコスト（通るポートのコストの合計）が最小のポートをルートポートにします。コストが同じなら、相手のブリッジ ID、相手のポート ID の小さい順に比べます。ポートのコストは速度から決まります。',
      result: 'priority の表示には VLAN 番号が足されます（拡張システム ID、VLAN 10 なら 4096 が 4106）。10G 以上のリンクが混ざる網では、全スイッチで <code>spanning-tree pathcost method long</code> にそろえます。',
      check: '<code>show spanning-tree vlan 10</code> の Root ID の Cost と Port（ルートポート）、Interface の一覧の Role（Root / Altn）と Cost の列、<code>show spanning-tree summary</code> の Pathcost method を見ます。',
    } }],
    ['l2-sec', 'ポートセキュリティ', 'MAC の学習方法', { body: {
      need: 'ポートセキュリティで許可する MAC をどう決めるかで、再起動した後や端末を入れ替えたときの動きが変わります。',
      what: '許可する MAC の決め方には、動的（最初に来た MAC を学習し、再起動で消える）、sticky（学習した MAC を running-config に書き込む）、静的（MAC を手で書く）があります。',
      result: 'sticky は startup-config に保存すれば、再起動後も同じ端末だけを許可します。端末を交換したときは、古い MAC を消さないと新しい端末が違反になります。IP 電話の裏に PC をつなぐポートでは、電話と PC の両方を最大数に数えます。',
      check: '<code>show port-security interface Gi0/5</code> の Maximum MAC Addresses・Sticky MAC Addresses・Last Source Address、<code>show port-security address</code> の学習した MAC と Type を見ます。',
    } }],
    // ---------------------------------------------------------------- ip-subnet
    ['ip-subnet', '2 進数で見る', '/30・/31・/32', { body: {
      need: 'ルータ同士のリンクやループバックに、ユーザの VLAN と同じ長さのサブネットを割り当てると、アドレスを無駄に使います。',
      what: 'ポイントツーポイントのリンクは相手が 1 台なので、使えるアドレスが 2 個の /30 で足ります。/31（RFC 3021）はネットワークアドレスとブロードキャストを持たず、2 個とも機器に付けます。/32 はアドレス 1 個で、ループバックに使います。',
      result: '/31 にすると、リンク 1 本あたり 2 アドレスで済みます。対向の機器が /31 を受け付けるかは、設計の段階で確かめます。',
      check: '<code>show ip route connected</code> の C の行で、リンクの IF に /30 や /31 のサブネットが入っているかを見ます。',
    } }],
    ['ip-subnet', '早見表', '決まった用途のアドレス', { body: {
      need: '機器や PC のアドレスを見ても、その範囲が何に使われるものかを知らないと、DHCP の失敗やキャリアの NAT に気付けません。',
      what: '用途が決まっているアドレスの範囲があります。プライベートアドレス 10.0.0.0/8・172.16.0.0/12・192.168.0.0/16（RFC 1918）、リンクローカル 169.254.0.0/16（RFC 3927）、共有アドレス 100.64.0.0/10（RFC 6598、キャリアの NAT 用）などです。',
      result: 'PC のアドレスが 169.254.x.x なら、DHCP でアドレスを受け取れていません。ルータの WAN 側が 100.64.x.x なら、キャリアの NAT の内側にいるので、外から始まる通信は届きません。',
      check: 'PC で <code>ipconfig</code> の IPv4 アドレス、ルータで <code>show ip interface brief</code> の WAN 側の IP-Address を見ます。',
    } }],
    // ---------------------------------------------------------------- rt-bgp-policy
    ['rt-bgp-policy', 'ベストパスの選び方', 'show ip bgp の読み方', { body: {
      need: 'BGP で同じ宛先を複数受けたとき、どれが選ばれているかを見ないと、ポリシーが効いているかを確かめられません。',
      what: 'BGP は同じプレフィックスの経路からベストパスを 1 本選び、経路表に入れます。<code>show ip bgp</code> の行頭の <code>*</code> は有効な経路、<code>&gt;</code> はベストパス、<code>i</code> は iBGP で受けた経路を表します。',
      result: '<code>&gt;</code> の付いた行の Next Hop が、実際の転送に使われます。LocPrf と Path の列を並べて読むと、どの属性で選ばれたかの見当が付きます。',
      check: '<code>show ip bgp</code> の各行の先頭（<code>*&gt;</code>）と Next Hop・LocPrf・Path の列、<code>show ip bgp 203.0.113.0</code> の best の表示を見ます。',
    } }],
    ['rt-bgp-policy', 'フィルタ', 'prefix-list の ge と le', { body: {
      need: '経路フィルタは、アドレスの範囲だけでなくプレフィックス長も条件にしないと、/16 の集約経路とその中の細かい /24 を区別できません。',
      what: 'prefix-list は「プレフィックス/長さ」で比べる範囲を決め、ge（以上）と le（以下）で一致させる長さを指定します。ge・le を書かなければ、その長さちょうどの経路だけが一致します。どの行にも一致しない経路は拒否されます。',
      result: '<code>permit 10.1.0.0/16 le 24</code> は、10.1.0.0/16 の範囲の /16〜/24 の経路に一致します。自社のプレフィックスだけを出す、細かすぎる経路を受けない、といった条件を 1 行で書けます。',
      check: '<code>show ip prefix-list</code> の各行の hit count、<code>show ip bgp neighbors 192.0.2.1 advertised-routes</code> で実際に出している経路を見ます。',
    } }],
    // ---------------------------------------------------------------- sec-nat
    ['sec-nat', 'NAPT（送信元 NAT）', '変換表の読み方', { h: '4 つのアドレスの呼び方', body: {
      need: '<code>show ip nat translations</code> の 4 つの列が何を指すかが分からないと、変換の行を見ても、どのアドレスがどう変わったかを読めません。',
      what: 'Cisco の NAT は、アドレスを inside / outside（どちら側の機器のアドレスか）と local / global（内側から見た値か、外側から見た値か）の組み合わせで呼びます。Inside local は内側の機器に付けたアドレス、Inside global はそれを外に見せるアドレス、Outside global は外側の機器に付いているアドレス、Outside local は内側から見た外側の機器のアドレスです。',
      result: '送信元だけを変換する NAPT では、Outside local と Outside global は同じ値になります。Inside local と Inside global の組で、どの端末がどのアドレスとポートに変換されたかが分かります。',
      check: '<code>show ip nat translations</code> の Inside global・Inside local・Outside local・Outside global の列を見ます。',
    } }],
    // ---------------------------------------------------------------- svc-qos
    ['svc-qos', 'キューイング', 'よく使う DSCP の値', { to: '分類とマーキング', body: {
      need: '拠点や機器ごとに DSCP の値の意味が違うと、途中の機器で別のクラスに入り、優先度が変わってしまいます。',
      what: 'DSCP は IP ヘッダの 6 ビットの値（RFC 2474）で、値ごとに転送の扱いが決まっています。EF（46、RFC 3246）は遅延の小さい転送、AFxy（RFC 2597）は帯域を保証するクラス x と破棄の優先度 y、CS は従来の IP precedence と互換の値です。どの通信にどの値を使うかは RFC 4594 が推奨を示しています。',
      result: 'RFC 4594 をもとに社内の表を決め、全拠点・全機器で共通にすると、どこを通っても同じクラスで扱われます。',
      check: '<code>show policy-map interface Gi0/1 output</code> のクラスごとの一致数、キャプチャの Differentiated Services Field の値を見ます。',
    } }],
    ['svc-qos', 'QoS が効く場所', 'ポリシングとシェーピング', { sec: { h: 'ポリシングとシェーピング', after: 'キューイング' }, body: {
      need: '回線の契約帯域に合わせるときや、ある通信の帯域に上限を付けるとき、超えた分を捨てるか待たせるかで、TCP の通信の速さと遅延が変わります。',
      what: 'ポリシングは、決めた速度を超えたパケットを破棄（または DSCP を書き換え）し、バッファにためません。シェーピングは、超えたパケットをキューにためて、後の時間に送ります。シェーピングは出力のキューなので出力にだけ付け、入力に付けられるのはポリシングだけです。',
      result: 'ポリシングは遅延を増やしませんが、破棄された TCP は再送して速度を落とします。シェーピングは破棄を減らしますが、キューで待つ分だけ遅延が増えます。',
      check: '<code>show policy-map interface Gi0/1 output</code> で、police の行の conformed / exceeded のパケット数、shape の行の target shape rate とキューの破棄数を見ます。',
    } }],
    // ---------------------------------------------------------------- ops-lifecycle
    ['ops-lifecycle', 'ライフサイクル', 'EoL の各時点', { h: 'EoL の告知に書かれる日付', body: {
      need: '「EoL」の 1 語で済ませると、販売が終わる日と、修正版やサポートが受けられなくなる日を取り違え、更改が間に合いません。',
      what: 'EoL（End of Life）は 1 つの日付ではなく、製品の販売とサポートを終えるまでの手続きです。メーカーは EoL の告知で、販売終了日（End of Sale）、ソフトウェアの修正版の提供終了日、脆弱性修正の終了日、サポート終了日（Last Date of Support）を発表します。',
      result: 'Cisco の EoL ポリシーでは、告知は通常、販売終了日の 6 か月前で、ハードウェアのサポートは販売終了日から 5 年です。Catalyst 3850 の告知では、修正版の提供は販売終了の 1 年後に、脆弱性修正とサポートは 5 年後に終わります。更改は、脆弱性修正の終了日とサポート終了日のうち早い方に間に合わせます。',
      check: 'メーカーの EoL の告知（Cisco は製品ごとの End-of-Sale and End-of-Life Announcement）の日付の表を、機器の台帳の機種（<code>show inventory</code> の PID）ごとに記録します。',
    } }],
    // ---------------------------------------------------------------- req-nfr
    ['req-nfr', '稼働率の計算', '停止時間と MTBF・MTTR', { body: {
      need: '稼働率の目標を決めても、故障を減らすのと復旧を速くするのとで、どちらが効くかが分からないと、構成と保守契約を決められません。',
      what: '稼働率は MTBF ÷（MTBF ＋ MTTR）で計算します。MTBF は故障から次の故障までの平均時間、MTTR は故障してから復旧するまでの平均時間です。',
      result: 'MTTR には、予備機の有無や保守契約の駆け付け時間が入ります。MTBF が同じでも、MTTR を短くすると稼働率が上がることを、計算で確かめられます。',
      check: '監視の記録から、機器ごとの故障の回数と、故障から復旧までの時間を集計し、MTBF と MTTR を出します。',
    } }],
  ]);
})();
