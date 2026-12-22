// 解説: content/26-sub-gap.js（スキルツリーのサブの空の節）
NW.setDebriefs({
  'portsec-phone-max1': {
    why: `<p>Port Security は、ポートで学習してよい MAC アドレスの数（maximum、既定 1）を超えると違反として扱います。電話の後ろに PC をつなぐ席では、電話（音声 VLAN）と PC（データ VLAN）の 2 つの MAC アドレスが同じポートに来ます。violation restrict は、違反したフレームを破棄してログとカウンタを残し、ポートは止めません。そのため「電話は使えるのに PC だけ通信できない」形で現れます。</p>
<div class="calc">show port-security interface Gi1/0/12: Maximum 1、Total 1、Violation Mode Restrict、Violation Count 184
show mac address-table interface Gi1/0/12: VLAN 110 の電話 00d7.8f21.0a12 だけ
ログ: PSECURE_VIOLATION … 6c4b.9012.3c41（PC）
→ maximum 2 にすると PC が VLAN 10 で学習され、DHCP でアドレスを受け取る</div>`,
    qa: [
      `<b>設問1（許可している数）</b> 1。既定値なので running-config に行がありません。`,
      `<b>設問2（何が起きているか）</b> 電話で上限に達し、PC のフレームが restrict で破棄されています。`,
      `<b>設問3（原因の特定）</b> Gi1/0/12 の maximum が既定の 1 のまま。電話の席の標準（2）にそろっていません。`,
      `<b>設問4（修正）</b> <code>switchport port-security maximum 2</code>。`,
      `<b>設問5（違反時の動作）</b> shutdown なら err-disabled になり、電話も止まります。`,
    ],
    field: `<ol><li>「ポートは up なのに一部の端末だけ通信できない」ときは、<code>show port-security interface</code> の Violation Count と Violation Mode を見ます。</li>
<li>電話の席・PC だけの席など、席の種類ごとのポートの標準の設定を決め、電話を追加する作業の手順にポートの設定の変更を入れます。</li>
<li>変更の後、<code>show mac address-table interface</code> で電話と PC の両方の MAC アドレスが、それぞれの VLAN で学習されていることを確かめます。</li></ol>`,
    pit: [
      'ポートが up で err-disabled でもないので、Port Security を疑わない。',
      'maximum の行が running-config にないので、制限がないと思い込む（既定は 1）。',
      'err-disabled の原因を確かめずに shutdown / no shutdown を繰り返す（shutdown モードの場合）。',
    ],
    ref: `<ul><li><code>show port-security interface</code>、<code>show port-security</code>、<code>show mac address-table interface</code>、ログの PSECURE_VIOLATION</li>
<li>調査メモ docs/research/l2/l2-sec.md（違反時の動作 protect / restrict / shutdown、よくある誤り）</li></ul>`,
  },
  'macsec-ckn-mismatch': {
    why: `<p>MKA は、両端に設定した CAK（鍵）と CKN（鍵の名前）で相手を見つけ、鍵サーバが SAK（暗号化に使う鍵）を配ります。CKN か CAK のどちらかが違うと相手が見つからず、Status は Init のままで、MACsec のフレームをやり取りできません。リンクは up なので、リンクの状態だけを見ると原因に気付けません。</p>
<div class="calc">CORE1: CKN 01、Status Init、MACsec-Peers 0、Peer-RxSCI 0000.0000.0000/0000
BLD2-SW1: CKN 1（保守品に入れ直したとき key 1 と書いた）
→ BLD2-SW1 の鍵チェーンを key 01（同じ CAK）にすると Secured、Live Peers 1 peer</div>`,
    qa: [
      `<b>設問1（どの段で止まっているか）</b> MKA が Init のままで、相手が見つかっていません。`,
      `<b>設問2（食い違い）</b> BLD2-SW1 の CKN は 1。CORE1 の 01 と別の鍵名です。`,
      `<b>設問3（修正）</b> BLD2-SW1 の鍵チェーンを key 01 にします。`,
      `<b>設問4（交換の手順）</b> バックアップから戻し、確認の項目に Status: Secured を入れます。`,
      `<b>設問5（MTU）</b> 最大 32 バイトの増加を見込み、両端の MTU をそろえ、大きいパケットで試します。`,
    ],
    field: `<ol><li>MACsec の区間で通信できないときは、リンクの状態の次に両端の <code>show mka sessions</code> の Status・Peer・CKN を比べます。</li>
<li>故障機の交換では、設定を手で入れ直さず、交換前の機器のバックアップから戻します。鍵の値は保管庫の手順で入れます。</li>
<li>交換の後の確認の項目に、MKA の Status: Secured と Live Peer を入れます。</li></ol>`,
    pit: [
      'リンクが up なので、MACsec の区間が通信できていると判断する。',
      'CKN を 10 進数の番号のように扱い、01 と 1 を同じと考える。',
      '鍵の値を手順書や作業のチャットに平文で残す。',
    ],
    ref: `<ul><li><code>show mka sessions</code>、<code>show mka sessions interface … detail</code>、<code>show mka statistics</code></li>
<li>調査メモ docs/research/sec/sec-macsec.md（MKA・CKN と CAK、フレームの増加、よくある誤り）</li></ul>`,
  },
  'copp-ntp-class-default': {
    why: `<p>CoPP は、機器自身宛ての通信をクラスに分けて許可・制限・破棄します。どのクラスの ACL にも一致しない通信は class-default に入ります。class-default を破棄にすると、洗い出しから漏れた自分宛ての通信（NTP・RADIUS・DNS の応答など）が CPU に届かなくなります。NTP は 64〜1024 秒ごとの少ない通信なので、数える期間が短いと漏れに気付けません。</p>
<div class="calc">show ntp status: unsynchronized、show ntp associations: 10.0.99.10 reach 0
COPP-MGMT: SSH（22）と SNMP だけ → NTP（UDP 123）は class-default の drop
→ COPP-MGMT に permit udp host 10.0.99.10 any eq ntp を足すと reach が増え、同期する</div>`,
    qa: [
      `<b>設問1（時刻の状態）</b> 同期できていません。NTP サーバからの応答が届いていません。`,
      `<b>設問2（どこで破棄されているか）</b> NTP がどのクラスにもなく、class-default の drop で破棄されています。`,
      `<b>設問3（修正）</b> COPP-MGMT に NTP サーバからの UDP 123 を許可します。`,
      `<b>設問4（ほかの漏れ）</b> RADIUS と DNS の応答。syslog は送るだけです。`,
      `<b>設問5（入れ方の順）</b> 洗い出し → 全部許可して数える → 足す → 既定を制限 → 確かめる。`,
    ],
    field: `<ol><li>CoPP の作業の後は、ルーティングと管理アクセスだけでなく、NTP の同期・RADIUS のログイン・名前解決も確かめます。</li>
<li>全部許可して数える段は、周期の長い通信も入るよう、何日か取ります。</li>
<li>class-default を制限・破棄にした後は、<code>show policy-map control-plane</code> の class-default のパケット数を定期的に見ます。</li></ol>`,
    pit: [
      'BGP・OSPF・SSH が動いているので、CoPP の漏れはないと判断する。',
      '数える期間を短くして、周期の長い通信（NTP など）を見落とす。',
      '通過する通信を CoPP で止めようとする（通過の通信は ACL・FW で扱う）。',
    ],
    ref: `<ul><li><code>show policy-map control-plane</code>、<code>show ntp status</code>、<code>show ntp associations</code></li>
<li>RFC 6192 Protecting the Router Control Plane、調査メモ docs/research/sec/sec-copp.md</li></ul>`,
  },
  'sdwan-app-route-design': {
    why: `<p>SD-WAN では、WAN Edge が回線ごとの TLOC（color で区別）の間にトンネルを張り、トンネルごとに BFD で損失・遅延・ジッタを測ります。アプリケーションごとに SLA のしきい値と優先する color を決めると、しきい値を超えたときに別のトンネルに移ります。閉域網のように届かない組み合わせのある color には restrict を付けます。</p>
<div class="calc">基幹・電話: mpls を優先、損失 1%・遅延 150 ms（電話はジッタ 30 ms）を超えたら biz-internet
Microsoft 365: biz-internet から拠点で直接出す（ローカルブレイクアウト）
そのほかの Web: 本社のプロキシへ（オーバーレイの中を通る）
mpls に restrict、回線側の FW は制御の接続とトンネルの UDP を通す</div>`,
    qa: [
      `<b>設問1（トンネルの組み合わせ）</b> mpls に restrict を付け、同じ color の間だけトンネルを張ります。`,
      `<b>設問2（アプリケーションごとの経路）</b> 基幹・電話は mpls・本社、M365 は biz-internet・拠点、その他の Web は本社のプロキシ。`,
      `<b>設問3（品質が落ちたとき）</b> SLA を超えたので biz-internet のトンネルに移ります。`,
      `<b>設問4（回線側の FW）</b> 制御の接続とトンネルの UDP。`,
      `<b>設問5（期待しすぎない）</b> 回線と出口以外の遅延は SD-WAN では直りません。`,
    ],
    field: `<ol><li>color の付け方を全拠点で同じ表にし、拠点ごとの差を作りません。</li>
<li>SLA のしきい値は、アプリケーションの要件（基幹・電話の損失・遅延・ジッタ）から決めて設計書に書きます。</li>
<li>拠点の回線側の FW・NAT の許可は、製品の文書のポートで事前に確かめます。</li></ol>`,
    pit: [
      'color の付け方が拠点ごとに違い、トンネルの張れない組み合わせが出る。',
      'SLA のしきい値を要件から決めず、切り替わりが頻繁に起きる。',
      'SD-WAN にすれば SaaS や拠点 LAN の遅延も直ると思い込む。',
    ],
    ref: `<ul><li>Cisco Catalyst SD-WAN Design Guide（TLOC・color・restrict、BFD、AAR）</li>
<li>調査メモ docs/research/rt/wan-sdwan.md</li></ul>`,
  },
  'eigrp-passive-wan': {
    why: `<p>EIGRP は Hello を送り合って隣接を作ります。<code>passive-interface</code> を付けた IF では Hello を送受信しないので、隣接ができません。<code>passive-interface default</code> で全 IF を passive にし、隣接を作る IF だけ <code>no passive-interface</code> にするひな形では、IF の名前が違う機器に流用すると WAN 側も passive のまま残ります。</p>
<div class="calc">HQ-R1・BR22-R1: show ip eigrp neighbors に相手がいない、WAN の ping は通る
BR22-R1 show ip protocols: Passive Interface(s) に Gi0/0/0（WAN）と Gi0/0/1（LAN）
→ no passive-interface Gi0/0/0 で隣接ができ、HQ-R1 に 10.22.0.0/24 が D（AD 90）</div>`,
    qa: [
      `<b>設問1（隣接の状態）</b> 両方とも相手が載っていません。`,
      `<b>設問2（原因の特定）</b> WAN の Gi0/0/0 が passive です。`,
      `<b>設問3（修正）</b> <code>no passive-interface GigabitEthernet0/0/0</code>。`,
      `<b>設問4（スタブにする理由）</b> Query が全拠点に広がり、SIA で隣接が落ちるのを防ぎます。`,
      `<b>設問5（移行中の経路）</b> D EX（AD 170）になり、OSPF（AD 110）の経路が優先されます。`,
    ],
    field: `<ol><li>隣接ができないときは、IP の到達性 → AS 番号・K 値 → passive の IF の順に確かめます（<code>show ip protocols</code> で一度に見られます）。</li>
<li>ひな形を流用するときは、IF の名前が出てくる行（passive・network・サマリ）を新しい機器の IF の名前で確かめます。</li>
<li>拠点ルータはスタブにして、Query が広がる範囲を小さくします。</li></ol>`,
    pit: [
      'WAN の ping が通るので、EIGRP も問題ないと考える。',
      'passive-interface default のひな形で、隣接を作る IF の no passive-interface を忘れる。',
      '移行中に D EX と O の経路のどちらが使われるかを確かめない。',
    ],
    ref: `<ul><li><code>show ip eigrp neighbors</code>、<code>show ip protocols</code>、<code>show ip eigrp interfaces</code></li>
<li>RFC 7868 Cisco's Enhanced Interior Gateway Routing Protocol、調査メモ docs/research/rt/rt-eigrp.md</li></ul>`,
  },
  'mcast-pim-missing-hop': {
    why: `<p>PIM-SM では、受信者のいるルータが RP に向けて (*,G) の Join を、PIM の隣接を通して 1 ホップずつ送ります。経路の途中のルータの IF に <code>ip pim sparse-mode</code> がないと、そこで PIM の隣接ができず、Join が先に届きません。ユニキャストの経路と ping は問題ないので、PIM の隣接を見ないと気付けません。</p>
<div class="calc">BR31-R1: IGMP の 239.1.1.1（Vlan10）あり、(*,239.1.1.1) あり、(S,G) なし、転送 0
BR31-R1 show ip pim neighbor: なし（RPF nbr は 172.16.31.1 = HQ-R1）
HQ-R1 show ip pim interface: Gi0/0/0・Gi0/0/2 だけ（BR31 向けの Gi0/0/3 がない）
→ Gi0/0/3 に ip pim sparse-mode で隣接ができ、(10.0.50.10,239.1.1.1) に T が付く</div>`,
    qa: [
      `<b>設問1（受信側）</b> 参加は届いているが、送信元のエントリがなく映像が届いていません。`,
      `<b>設問2（どこで止まっているか）</b> HQ-R1 の Gi0/0/3 に PIM がなく、隣接がありません。`,
      `<b>設問3（修正）</b> HQ-R1 の Gi0/0/3 に <code>ip pim sparse-mode</code>。`,
      `<b>設問4（張り替えの手順）</b> IF の設定を丸ごと移し、PIM の隣接と受信を確かめます。`,
      `<b>設問5（ほかに映らない原因）</b> RP の不一致、RPF、TTL、224.0.0.X のグループ。`,
    ],
    field: `<ol><li>受信側のルータから、<code>show ip igmp groups</code> → <code>show ip mroute</code> の RPF nbr → その隣のルータの <code>show ip pim neighbor</code> と、送信元（または RP）の方向へ 1 台ずつたどります。</li>
<li>回線の張り替えや IF の変更では、旧 IF の設定をすべて新しい IF に移し、マルチキャストを使う区間では PIM の隣接を確認の項目に入れます。</li></ol>`,
    pit: [
      'ユニキャストの ping とルーティングが正常なので、経路の問題ではないと判断する。',
      '受信側のルータだけを見て、途中のルータの PIM を確かめない。',
      'ルータごとに RP のアドレスが違う。',
    ],
    ref: `<ul><li><code>show ip igmp groups</code>、<code>show ip mroute</code>、<code>show ip mroute count</code>、<code>show ip pim neighbor</code>、<code>show ip pim interface</code>、<code>show ip pim rp mapping</code></li>
<li>RFC 7761 PIM-SM、調査メモ docs/research/rt/rt-mcast.md</li></ul>`,
  },
});
