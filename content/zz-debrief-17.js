// 解説: content/17-lv2-ops.js（Lv2 の構築・変更・切り分け）
NW.setDebriefs({
  'l2-newfloor-noip': {
    why: `<p>DHCP でアドレスが取れるまでには、端末 → アクセスポート → トランク → SVI（リレー）→ DHCP サーバ → スコープの選択、と何段もあります。今回はそのうち 2 か所が間違っていて、手前の 1 つを直すまで、奥の 1 つは症状として見えませんでした。</p>
<div class="calc">直す前: PC → Gi1/0/1（Access VLAN 40 が Inactive）で止まる → DHCP01 のログに 4F からの要求なし
1 つ目を直した後: PC → ACC-SW09 → トランク → CORE-SW01 Vlan40（10.1.4.1）→ リレー → DHCP01
   ログ: DHCPDISCOVER … via 10.1.4.1: network 10.1.4.0/24: no free leases
   サーバは giaddr 10.1.4.1 から 10.1.4.0/24 のスコープを探す → 登録は 10.1.40.0/24 だけ → 応答しない
2 つ目を直した後: via 10.1.40.1 → 10.1.40.0/24 のスコープから 10.1.40.21 を払い出し</div>
<p>原因が 1 つ見つかって直しても症状が残るときは、「直したところまでは通るようになったか」を確かめてから、その先を調べます。今回なら、1 つ目を直した後に CORE-SW01 で VLAN 40 の MAC が見え、DHCP01 のログに要求が届いたことで、L2 は直ったと判断できます。</p>`,
    qa: [
      `<b>設問1（1 つ目の原因）</b> ACC-SW09 に VLAN 40 がありません。<code>show interfaces Gi1/0/1 switchport</code> で「Access Mode VLAN: 40 (Inactive)」、ログに「Access VLAN 40 does not exist」、トランクの「allowed」には 40 があるのに「allowed and active」にはありません。作業者は「ポートを VLAN 40 に割り当てた」だけで、VLAN そのものを作り忘れています。`,
      `<b>設問2（1 つ目の修正）</b> <code>vlan 40</code> と <code>name 4F-USER</code> で作ります。作ると Gi1/0/1〜40 が動き出し、PC の MAC が VLAN 40 で学習されます。CORE-SW01 でも VLAN 40 の MAC が見えるようになります。`,
      `<b>設問3（2 つ目の原因）</b> CORE-SW01 の Vlan40 が 10.1.4.1/24 です。DHCP01 のログの「via 10.1.4.1」と「network 10.1.4.0/24」で分かります。helper-address は Vlan30 と同じ 10.1.99.10 で正しく、サーバのスコープ 10.1.40.0/24 も正しいので、ずれているのは SVI のアドレスです。`,
      `<b>設問4（2 つ目の修正と最終確認）</b> <code>ip address 10.1.40.1 255.255.255.0</code> を入れ直し、PC で <code>ipconfig /renew</code> の後に <code>ping 10.1.40.1</code> で確かめます。最後は必ず利用者の端末で確認します。helper-address を消して入れ直すような操作は不要で、消すと要求がサーバに届かなくなります。`,
      `<b>設問5（報告）</b> 原因は 2 つとも報告します。どちらも、作業後に新しい VLAN の端末で IP 取得と GW への ping を 1 回やれば見つかったものなので、再発防止は作業手順書の事後確認に入れることです。「2 人でやる」は確認項目がなければ同じ見落としをします。`,
    ],
    field: `<ol><li>症状の範囲を確かめます（4F だけ、3F は正常）。範囲が新しい VLAN と一致すれば、昨夜の作業との関係を疑います。</li>
<li>端末に近い側から順に、ポート（VLAN の割り当てと状態）→ トランク → SVI → サーバ、と確かめます。</li>
<li>1 つ直したら、どこまで通るようになったかを確かめます（MAC の学習、サーバのログ）。</li>
<li>症状が残れば、その先を同じように調べます。最後は利用者の端末で確認します。</li>
<li>報告には原因をすべて書き、作業手順書の事後確認に足りなかった項目を伝えます。</li></ol>`,
    pit: [
      `1 つ目を直して症状が残ったとき、1 つ目の直し方が悪かったと思い込み、同じところを何度も触る。`,
      `DHCP の問題をすぐサーバ側のせいにする。サーバのログに要求が届いているか、どこ経由（via）かを見れば、ネットワーク側かサーバ側かが分かります。`,
      `トランクの「allowed」だけを見て VLAN が通っていると判断する。「allowed and active」まで見ます。`,
      `最後の確認を CORE-SW01 からの ping だけで済ませる。利用者の端末で IP 取得まで見ます。`,
    ],
    ref: `<ul><li><code>show vlan brief</code>、<code>show interfaces &lt;IF&gt; switchport</code>、<code>show interfaces trunk</code>、<code>show mac address-table</code></li>
<li><code>show ip interface &lt;SVI&gt;</code>（アドレスと Helper address）</li>
<li>RFC 2131（DHCP）、RFC 3046（リレーエージェント情報）。giaddr でスコープを選ぶ動作</li></ul>`,
  },
  'ops-uplink-move-procedure': {
    why: `<p>手順書は、書いた本人ではなく、当日作業する人が迷わず進めて、迷わず止められるように書きます。そのために、コマンドは全文、確認は「何を見て、どうなっていれば OK か」、切り戻しは「いつ、何を見たら戻すか」まで書きます。</p>
<div class="calc">今の設定（写す元）: CORE-SW01 Gi1/0/7 = description DL-ACC-SW07 / native 999 / allowed 10,20,30,99 / mode trunk / storm-control broadcast level 5.00
                      ACC-SW07 Gi1/0/49 = description UL-CORE-SW01 / native 999 / allowed 10,20,30,99 / mode trunk
影響: Gi1/0/49 を抜く → RSTP で Gi1/0/50（CORE-SW02 側、Altn）が Root に → 1 秒未満の瞬断
     新リンクがつながる → Te1/1/1（コスト 2）が Gi1/0/50（コスト 4）より良いので Root に → また 1 秒未満
事後確認の基準: Te1/1/1 が 10G connected・Root FWD、MAC 数 79 前後、CRC 増加なし、監視端末へ ping OK</div>
<p>新しいポートの設定は、設計書ではなく今動いているポートの running-config から写します。今回の storm-control のように、後から足された設定は設計書に残っていないことが多いからです。</p>`,
    qa: [
      `<b>設問1（新しいポートに入れる設定）</b> description・native VLAN 999・許可 VLAN 10,20,30,99 を両側に入れ、CORE-SW01 側には storm-control broadcast level 5.00 も入れます。ACC-SW07 側にはその他の設定はありません。許可 VLAN に管理用の 99 を入れ忘れると、移設後に ACC-SW07 が監視から見えなくなります。`,
      `<b>設問2（作業の流れ）</b> 事前確認 → 新ポートの設定 → ケーブル差し替え → 事後確認 → 旧ポートを止めて保存、の順です。旧ポートは新リンクの事後確認が終わるまで残しておき、切り戻しのときにケーブルを戻すだけで済むようにします。`,
      `<b>設問3（切り戻しの判断基準）</b> 正解は 1・2・3 です。リンクアップしない、疎通や MAC 数が戻らない、エラーが増え続ける、はどれも数値や時間で判断できます。description は作業の中で直すもので、ケーブルを抜いた瞬間の 1 回の ping 落ちは想定どおりの影響です。想定内の影響を手順書に書いておくと、作業者が慌てて切り戻すのを防げます。`,
      `<b>設問4（手順書を書く）</b> 雛形の 5 項目を埋めます。特に、作業員への依頼は「どのケーブル（タグ）を抜いて、どのポートからどのポートへつなぐか」まで書きます。切り戻しには判断の時刻（作業枠の終わりから逆算した時刻）を入れ、それを過ぎたら原因を調べずに戻すと決めておきます。`,
    ],
    field: `<ol><li>今の設定と状態を show で集めます（running-config、STP、MAC 数、IF のエラー）。</li>
<li>影響を考えます。冗長構成でも、切り替わる瞬間の瞬断は書いておきます。</li>
<li>雛形に沿って、コマンドを全文で書きます。コピーして貼れば動く形にします。</li>
<li>事後確認の合格基準を、事前確認で記録する値と比べられる形で書きます。</li>
<li>切り戻しの判断基準（時間・数値）と手順を書き、レビューに出します。</li></ol>`,
    pit: [
      `設計書から設定を写し、後から足された設定（storm-control、QoS、説明の変更など）が抜ける。`,
      `「疎通確認」とだけ書き、どこからどこへ、何を見て OK とするかを書かない。`,
      `旧ポートを先に shutdown し、新リンクに問題があったときに戻す先がなくなる。`,
      `切り戻しの判断を「問題があれば」と書き、作業者がその場で迷う。`,
      `冗長構成だから影響なしと書き、切り替わり時の瞬断を伝えずに監視チームを驚かせる。`,
    ],
    ref: `<ul><li><code>show running-config interface &lt;IF&gt;</code>、<code>show interfaces status</code>、<code>show spanning-tree vlan &lt;VLAN&gt;</code>、<code>show mac address-table count</code></li>
<li><code>show interfaces &lt;IF&gt; transceiver</code>、<code>show interfaces &lt;IF&gt; | include CRC</code></li>
<li>STP のコスト（IEEE 802.1D-1998 の短いコスト）: 1G = 4、10G = 2</li></ul>`,
  },
  'ops-branch-build': {
    why: `<p>構築は、下の層から順に設定し、層ごとに確かめながら進めます。全部入れてから試験すると、つながらなかったときにどこが悪いのかが分かりにくくなります。</p>
<div class="calc">L2: ACC-SW01 VLAN 10/20・アクセスポート・Gi1/0/48 trunk(10,20) ⇔ CORE-SW01 Gi1/0/1 trunk(10,20)
  → 確認: show interfaces trunk の allowed and active に 10,20
L3（LAN）: CORE-SW01 ip routing、Vlan10/20/99 の SVI、helper 10.20.99.10、Gi1/0/10 VLAN 99
  → 確認: PC-A 10.20.10.101、PC-B 10.20.20.101 を取得、SRV01 へ ping
L3（WAN）: Gi1/0/24 10.20.255.1/30 ⇔ Gi0/0/1 10.20.255.2/30、OSPF area 0
  BR-RT01: ip route 0.0.0.0/0 → 203.0.113.1、default-information originate
  → 確認: OSPF FULL、CORE-SW01 に O*E2 0.0.0.0/0、BR-RT01 に O 10.20.10.0/24 など（戻りの経路）
NAT: inside Gi0/0/1 / outside Gi0/0/0、ACL 1 = 10.20.0.0/16、overload
  → 確認: PC から 8.8.8.8 へ ping、Inside global 203.0.113.2</div>
<p>インターネットへの通信には、行きの経路（CORE-SW01 のデフォルトルート）、戻りの経路（BR-RT01 が 10.20.10.0/24 を知っていること）、NAT の 3 つがそろう必要があります。どれか 1 つ欠けても ping は通らないので、tracert でどこまで届くかを見ると切り分けが早くなります。</p>`,
    qa: [
      `<b>設問1（ACC-SW01 の設定）</b> VLAN を作り、<code>interface range</code> でアクセスポートをまとめて設定し、Gi1/0/48 を trunk にして許可 VLAN を 10,20 に絞ります。許可 VLAN を指定しないと、将来 CORE-SW01 に作った VLAN まで全部流れてきます。`,
      `<b>設問2（CORE-SW01 の LAN）</b> つまずきやすいのは <code>ip routing</code> と、サーバポート Gi1/0/10 の VLAN 99 です。<code>ip routing</code> がないと、SVI にアドレスがあっても VLAN をまたいだ転送をしないので、DHCP リレーもサーバへの ping も通りません。リレー先は SVI ごとに入れます（Vlan99 には不要）。`,
      `<b>設問3（ルータ向けリンク・OSPF・NAT）</b> CORE-SW01 の Gi1/0/24 は <code>no switchport</code> でルーテッドポートにしてからアドレスを入れます。BR-RT01 の IF は工場出荷時に shutdown なので <code>no shutdown</code> が要ります。<code>default-information originate</code> は BR-RT01 自身がデフォルトルートを持っていないと配られません。CORE-SW01 の OSPF に SVI のネットワークを含めないと、BR-RT01 が戻りの経路を知らず、NAT まで正しくても応答が返りません。`,
      `<b>設問4（試験結果の記録）</b> 10.20.10.101、10.20.20.101、FULL、O*E2、203.0.113.2 です。試験の記録には、OK / NG だけでなく確認した値を残します。O*E2 の「*」はデフォルトルートの候補、「E2」は OSPF の外部経路（タイプ 2）を表します。`,
    ],
    field: `<ol><li>パラメータシートを機器ごとの投入コマンドに書き下し、別の人にレビューしてもらいます（当日その場で考えない）。</li>
<li>投入前に、各機器の工場出荷時の状態（OS バージョン、既存の設定）を確かめて記録します。</li>
<li>L2 → L3（LAN）→ L3（WAN）→ NAT・セキュリティの順に投入し、層ごとに確認してから次へ進みます。</li>
<li>試験項目どおりに確かめ、値を記録します。NG なら、その層に戻って直します。</li>
<li>全機器を保存し、running-config を取得してパラメータシートと突き合わせます。最後に完成図書（構成図・パラメータシート・試験結果）を更新します。</li></ol>`,
    pit: [
      `L3 スイッチで <code>ip routing</code> を入れ忘れ、SVI は up なのに VLAN 間が通らない。`,
      `ルータの IF の <code>no shutdown</code> を忘れる（スイッチと違い、工場出荷時は shutdown）。`,
      `デフォルトルートだけ設定し、ルータ側に LAN への戻りの経路がない。`,
      `NAT の inside / outside を逆に付ける、または ACL が内部のアドレスを含んでいない。`,
      `全部入れてから試験し、つながらないときに 3 台のどこが悪いか分からなくなる。`,
      `保存を忘れ、停電や再起動で構築した設定が消える。`,
    ],
    ref: `<ul><li><code>show vlan brief</code>、<code>show interfaces trunk</code>、<code>show ip interface brief</code>、<code>show ip route</code>、<code>show ip ospf neighbor</code>、<code>show ip nat translations</code></li>
<li>PC: <code>ipconfig /renew</code>、<code>ping</code>、<code>tracert</code></li>
<li>RFC 2328（OSPFv2）、RFC 3022（NAT / NAPT）</li></ul>`,
  },
});
