// 解説: content/23-lv2-gap.js（スキルツリー Lv2 の空の節）
NW.setDebriefs({
  'kitting-ssh-gateway': {
    why: `<p>本社から機器を管理するには、管理 IP に届くこと（L3）と、SSH のサーバが動いていること（L4〜L7）の両方が要ります。ip routing を入れていない L2 スイッチは、自分の管理 IP から別のネットワークへ返すときに ip default-gateway を使います。SSH のサーバは RSA 鍵がないと動かず、IOS は「ホスト名.ドメイン名」を鍵の名前にするので、ドメイン名が先に要ります。</p>
<div class="calc">シートと照合: ホスト名 一致、ドメイン名 未設定、Vlan99 一致、ゲートウェイ 未設定、aaa 一致、NTP / syslog 一致
show ip ssh: SSH Disabled - version 1.99（RSA 鍵がない）
show ip route: Default gateway is not set（10.9.0.20 への応答を送れない）
→ ip domain name example.jp → crypto key generate rsa modulus 2048 → ip default-gateway 192.0.2.1
→ show ip ssh: SSH Enabled - version 2.0、Test-NetConnection: PingSucceeded True、TcpTestSucceeded True</div>`,
    qa: [
      `<b>設問1（照合）</b> 未設定は ドメイン名 と デフォルトゲートウェイ の 2 つです。`,
      `<b>設問2（RSA 鍵）</b> 鍵の名前にドメイン名を使うので、ドメイン名がないと鍵を作れません。`,
      `<b>設問3（ping が届かない）</b> L2 スイッチは別のネットワークへの応答を ip default-gateway に送ります。その設定がないので本社に返せません。`,
      `<b>設問4（修正）</b> ドメイン名 → 鍵 → ゲートウェイを入れて保存し、作業 PC から TCP 22 を確かめます。`,
      `<b>設問5（RADIUS とローカル）</b> RADIUS が応答しないときだけローカルに進みます。拒否されたときは進みません。`,
    ],
    field: `<ol><li>キッティングの前に、パラメータシートの値をそろえておきます（ホスト名・管理 IP・ゲートウェイ・各サーバのアドレス）。</li>
<li>入れたあとは、<code>show running-config</code> をシートと 1 行ずつ照合します。</li>
<li>SSH は <code>show ip ssh</code> が <code>SSH Enabled - version 2.0</code> になったことを、管理アクセスは本社の作業 PC からの TCP 22 で確かめます。</li>
<li>RADIUS は <code>test aaa group radius &lt;ユーザー&gt; &lt;パスワード&gt; new-code</code> で試し、<code>show aaa servers</code> で State UP を見ます。ローカルのユーザーも 1 つ残します。</li>
<li>設置の前に <code>copy running-config startup-config</code> で保存します。</li></ol>`,
    pit: [
      'ip ssh version 2 を入れただけで SSH が使えると思う（RSA 鍵がないと動かない）。',
      'コンソールで同じ VLAN のゲートウェイに ping が通ったので、本社からも入れると思う。',
      'aaa new-model の後にローカルのユーザーを作らず、RADIUS が止まったときに入れなくなる。',
      'ホスト名を後から変えて、鍵の名前と合わなくなる（鍵を作り直す）。',
    ],
    ref: `<ul><li><code>show ip ssh</code>、<code>show ip route</code>（ip routing のない L2 スイッチ）、<code>show aaa servers</code></li>
<li>Cisco: Configure Secure Shell on Routers and Switches</li>
<li>Cisco: Authentication Configuration Guide — Configuring Authentication（方式のリスト、ERROR と FAIL）</li></ul>`,
  },
  'pppoe-dialer-pool': {
    why: `<p>PPPoE は、物理 IF（ONU 側）で PPPoE のセッションを作り、その上の PPP を Dialer インターフェイスで扱います。物理 IF の <code>pppoe-client dial-pool-number 1</code> と Dialer の <code>dialer pool 1</code> が同じ番号で結ばれて、はじめて PADI を送ります。Dialer は相手がいなくても up に見える（spoofing）ので、up / up だけではつながっているか判断できません。</p>
<div class="calc">show ip interface brief: Gi0/0/0 up / up（ONU とのリンクは正常）、Dialer1 unassigned（アドレスを受け取っていない）
Dialer1: dialer pool 1 あり　Gi0/0/0: pppoe-client dial-pool-number 1 なし
前の機種の Gi0/0 の設定が、新しい IF 名 Gi0/0/0 に書き換えられていなかった
→ Gi0/0/0 に pppoe enable group global・pppoe-client dial-pool-number 1 → Dialer1 203.0.113.16（IPCP）</div>`,
    qa: [
      `<b>設問1（Dialer1）</b> unassigned です。PPPoE のセッションと IPCP が終わるまでアドレスはありません。`,
      `<b>設問2（どの段か）</b> 物理リンクは上がっています。PPPoE の Discovery が始まっていないので、ルータの PPPoE の設定を確かめます。`,
      `<b>設問3（原因）</b> Gi0/0/0 に PPPoE の設定がなく、Dialer1 のプール 1 に物理 IF が入っていません。`,
      `<b>設問4（修正）</b> Gi0/0/0 に pppoe enable group global と pppoe-client dial-pool-number 1 を入れて保存します。`,
      `<b>設問5（連絡先）</b> ONU とのリンクや光回線の不具合は回線事業者です。台帳の回線 ID を確かめて連絡します。`,
    ],
    field: `<ol><li>交換・機種の入れ替えで設定を流すときは、IF 名の対応表を作り、置き換えた後の設定を全部の行で確かめます。流したときの <code>% Invalid input</code> も見ます。</li>
<li>PPPoE は 物理 IF（up / up）→ PPPoE のセッション（<code>show pppoe session</code>）→ Dialer のアドレス（<code>show ip interface brief</code>）の順に確かめます。</li>
<li>上がらないときは <code>debug ppp negotiation</code>・<code>debug ppp authentication</code> で、LCP と認証のどこで止まったかを見ます。</li>
<li>連絡先: 物理リンク・ONU は回線事業者、認証・アドレスは ISP。</li></ol>`,
    pit: [
      'Dialer1 が up / up なので、PPPoE はつながっていると判断する（spoofing）。',
      'すぐに ISP に「認証が通らない」と連絡する（ルータが PADI を送っていない）。',
      'LAN 側が使えるので、設定は全部入ったと思う。',
    ],
    ref: `<ul><li><code>show ip interface brief</code>、<code>show interfaces Dialer1</code>、<code>show pppoe session</code></li>
<li>RFC 2516（PPPoE）</li>
<li>Cisco: DSL Point to Point Protocol over Ethernet（Document ID 200590。padi timer expired の例）</li></ul>`,
  },
  'pppoe-mss-blackhole': {
    why: `<p>TCP の両端は、接続の開始（SYN と SYN-ACK）で MSS（受け取れるデータの最大）を伝え合い、相手の MSS 以下の大きさでデータを送ります。PC とサーバはどちらも MTU 1500 の Ethernet にいるので MSS 1460 を伝えますが、途中の PPPoE の区間は 1454 までしか通れません。超えたパケットに対する ICMP Type 3 Code 4 がサーバに届かないと、サーバは大きいまま再送を続けます（PMTU ブラックホール）。</p>
<div class="calc">ping -f -l 1426: 通る　1427: Packet needs to be fragmented but DF set.　→ 1426 + 28 = 1454（経路の MTU）
キャプチャ: SYN MSS 1460 → SYN-ACK MSS 1460 → Client Hello → ACK（Len=0）→ データが来ない → 21 秒後に RST
サーバのデータ: 1460 + 40 = 1500 > 1454 → PPPoE の区間を通れない
ip tcp adjust-mss 1414（= 1454 − 40）→ SYN-ACK MSS 1414 → データ Len=1414 で届く</div>`,
    qa: [
      `<b>設問1（経路の MTU）</b> 1426 + 28 = 1454 バイトです。`,
      `<b>設問2（キャプチャ）</b> サーバは MSS 1460 に合わせて 1500 バイトのパケットを送り、PPPoE の区間を通れません。`,
      `<b>設問3（修正）</b> Dialer1 に <code>ip tcp adjust-mss 1414</code> を入れ、通過する SYN の MSS を書き換えます。`,
      `<b>設問4（直った後）</b> SYN-ACK の MSS は 1414 に書き換えられています。`,
      `<b>設問5（ping）</b> 32 バイトの ping は小さいので通ります。MTU の問題は大きいパケットだけに出ます。`,
    ],
    field: `<ol><li>「つながるのに途中で止まる」「一部のサイトだけ」は MTU を疑い、PC から <code>ping -f -l</code> で通る最大の大きさを探します。</li>
<li>キャプチャで SYN・SYN-ACK の MSS と、データの入ったパケットが届いているかを見ます。</li>
<li>PPPoE の Dialer は <code>ip mtu 1454</code> と <code>ip tcp adjust-mss 1414</code> を組で入れます。トンネルなら <code>ip mtu 1400</code> と <code>ip tcp adjust-mss 1360</code>。</li>
<li>自社の FW・ACL で ICMP Type 3 Code 4 を止めていないかも確かめます。</li></ol>`,
    pit: [
      'ping が通るので経路の問題ではないと判断する。',
      'MSS を MTU と同じ値（1454）にする（IP と TCP のヘッダの 40 を引き忘れる）。',
      'ルータの入れ替えで ip tcp adjust-mss を移し忘れる。',
      'ICMP をすべて遮断する ACL を入れて、PMTUD を止める。',
    ],
    ref: `<ul><li><code>ping -f -l</code>（Windows）、<code>show ip interface Dialer1 | include MTU</code>、<code>show running-config interface Dialer1</code></li>
<li>RFC 1191（Path MTU Discovery）、RFC 792（ICMP Type 3 Code 4）</li>
<li>Cisco: Resolve IPv4 Fragmentation, MTU, MSS, and PMTUD Issues with GRE and IPsec（Document ID 25885）</li></ul>`,
  },
  'ipvpn-ce-advertise': {
    why: `<p>IP-VPN では、自社の CE はキャリアの PE とだけ BGP で経路をやり取りし、PE どうしがキャリアの網の中で経路を運びます。CE が広告していない経路は、回線と BGP のピアが正常でも、ほかの拠点の CE には届きません。network 文は、同じ経路（同じマスク）が経路表にあるときに、その経路を BGP に入れて広告します。</p>
<div class="calc">PC-BR12: Reply from 10.12.0.1: Destination net unreachable.（BR12-CE に経路がない）
BR12-CE: show ip route 10.0.50.10 → % Network not in table
HQ-CE1: PE と Established、10.0.50.0/24 は OSPF で経路表にある、advertised-routes は 3 つで 10.0.50.0/24 がない
→ router bgp 65001 に network 10.0.50.0 mask 255.255.255.0 → BR12-CE に Known via "bgp 65012"、AS Hops 2</div>`,
    qa: [
      `<b>設問1（ping）</b> BR12-CE が経路を持たず、ICMP で到達不能を返しています。`,
      `<b>設問2（HQ-CE1）</b> Established / ある / いない です。`,
      `<b>設問3（原因）</b> HQ-CE1 の router bgp に、新しいサブネットの network 文がありません。`,
      `<b>設問4（修正）</b> network 10.0.50.0 mask 255.255.255.0 を足し、BR12-CE の経路表で確かめます。`,
      `<b>設問5（キャリアに連絡）</b> PE とのピアが上がらず、PE への ping も届かないときです。`,
    ],
    field: `<ol><li>拠点から届かないときは、拠点側から経路を順にたどります: 拠点の CE の経路表 → 本社の CE が広告しているか → 本社の中の経路。</li>
<li>本社の CE: <code>show ip bgp summary</code>（ピアと受け取った経路の数）、<code>show ip bgp neighbors &lt;PE&gt; advertised-routes</code>（渡している経路）。</li>
<li>サブネットを新設する作業の手順書に、CE の network 文（または再配布の対象）の追加と、拠点の CE での確認を入れておきます。</li>
<li>キャリアの範囲（PE・網の中）を疑うのは、ピアが上がらないとき、自社が広告しているのに他拠点の CE に届かないときです。回線 ID を台帳で確かめて連絡します。</li></ol>`,
    pit: [
      '回線が up で BGP も Established なので、経路も全部届いていると思う。',
      'network 文のマスクを経路表と違う値で書き、広告されない（同じマスクが経路表に要る）。',
      'すぐにキャリアに「経路が届かない」と連絡する（自社の CE が渡していない）。',
    ],
    ref: `<ul><li><code>show ip bgp summary</code>、<code>show ip bgp neighbors &lt;IP&gt; advertised-routes</code>、<code>show ip route bgp</code></li>
<li>RFC 4364（BGP/MPLS IP VPN）、RFC 4271（BGP-4）</li></ul>`,
  },
  'vti-recursive-routing': {
    why: `<p>トンネルは、元のパケットを外側の IP ヘッダで包み、外側の宛先（tunnel destination）に送ります。外側の宛先への経路がトンネル自身を向くと、包んだパケットをまたトンネルに入れることになるので、ルータはトンネルを止めます（再帰ルーティング）。トンネルの上で OSPF などを動かしているときは、外側の宛先を含む経路をトンネルの中から学習しないようにします。</p>
<div class="calc">トンネルが上がる → OSPF FULL → 203.0.113.0/24 を via Tunnel1 で学習（/24 はデフォルトの /0 より長い）
→ 外側の宛先 203.0.113.1 への経路が Tunnel1 → %TUN-5-RECURDOWN → トンネルが落ちる → OSPF の経路が消える
→ デフォルトルートでまた上がる …（数十秒おきに繰り返す）
ip route 203.0.113.1 255.255.255.255 198.51.100.1（/32 は /24 より長い）→ 外側の宛先はいつも物理 IF へ</div>`,
    qa: [
      `<b>設問1（宛先への経路）</b> Tunnel1 です。OSPF の 203.0.113.0/24 が、デフォルトルートより長いので選ばれています。`,
      `<b>設問2（RECURDOWN）</b> 外側の宛先への経路がトンネル自身を向いたので、ルータがトンネルを止めました。`,
      `<b>設問3（原因）</b> HQ-R1 の OSPF に追加した network 203.0.113.0 0.0.0.255 area 0 が、トンネルの宛先を含む経路を拠点に広告しています。`,
      `<b>設問4（修正）</b> BR12-R1 に、トンネルの宛先への /32 のスタティックルートを物理 IF 側に足します。`,
      `<b>設問5（確かめ方）</b> 宛先への経路が static の /32、OSPF が FULL のまま、時間を置いても RECURDOWN が出ないことを見ます。`,
    ],
    field: `<ol><li>トンネルが一定の間隔で落ちるときは、ログの <code>%TUN-5-RECURDOWN</code> と <code>%OSPF-5-ADJCHG</code> の時刻を並べて見ます。</li>
<li><code>show ip route &lt;tunnel destination&gt;</code> の出力 IF が物理 IF かを確かめます。</li>
<li>直し方は 2 つ: 外側の宛先への /32 を物理 IF 側に置く、または外側のアドレスを含む経路をトンネルの上で広告しない（network 文・フィルタ）。</li>
<li>トンネルの上に経路を広告する変更は、外側のアドレスの範囲と重ならないかを、変更の前に確かめます。</li></ol>`,
    pit: [
      'IPsec の鍵や回線を疑って、経路表を見ない。',
      '1 回の ping が通ったので直ったと判断する（数十秒おきに繰り返す）。',
      '本社の変更を戻せば直るが、DMZ に届けたいという目的も消える。',
    ],
    ref: `<ul><li><code>show ip route &lt;IP&gt;</code>、<code>show interfaces Tunnel1</code>、<code>show ip ospf neighbor</code>、<code>show logging</code></li>
<li>Cisco: %TUN-5-RECURDOWN の原因と対策の文書（Document ID 22327）</li>
<li>RFC 2784（GRE）</li></ul>`,
  },
});
