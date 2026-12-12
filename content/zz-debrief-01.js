// 解説: content/01-l2.js
NW.setDebriefs({
  'l2-access-vlan': {
    why: `<p>PC の 169.254.83.21 は APIPA（RFC 3927 のリンクローカルアドレス）です。Windows は DHCP Discover を数回送って Offer が来ないと、169.254.0.0/16 から自分でアドレスを付けます。つまり「NIC はリンクアップしていて送信はできたが、DHCP の応答が戻ってこなかった」という状態です。</p>
<p>DHCP Discover はブロードキャストなので、届く範囲はポートの所属 VLAN で決まります。Gi0/12 は <code>switchport access vlan</code> が無いので既定の VLAN 1 に入っていました。VLAN 1 にはリレー（ip helper-address）を設定した SVI がなく、アップリンク Gi0/1 のトランクも 20,99 しか許可していないため、Discover はスイッチの外に出られません。MAC アドレステーブルで PC の MAC（a4bb.6d21.7f0c）が VLAN 1 で学習されていたのが、その裏付けです。</p>`,
    qa: [
      `<b>設問1（症状から推定）</b> 正解は「DHCP の応答がなく APIPA が付いた」です。GW が誤っているなら IP 自体は 10.3.20.x で取れているはずです。NIC 無効なら <code>ipconfig</code> に「Media disconnected」と出ます。重複なら Windows が「IP アドレスの競合」を出し、アドレスは 10.3.20.x のままになるので、どれも表示と合いません。`,
      `<b>設問2（原因の特定）</b> 正解は「Gi0/12 が VLAN 1 に所属」です。<code>show interfaces status</code> で Gi0/12 だけ Vlan 列が 1、正常な Gi0/11 と running-config を比べると access vlan 20 / mode access が抜けています。リンクダウンなら Status が notconnect、トランクで VLAN 20 が漏れているなら Gi0/10・11 の営業 PC も通信できないはず、ポートセキュリティなら err-disabled か violation のログが出るはずで、いずれも事実と合いません。`,
      `<b>設問3（復旧と確認）</b> VLAN を直しただけでは PC は APIPA のままです。Windows は APIPA の状態でも 5 分ごとに DHCP を再試行しますが、利用者を待たせないよう <code>ipconfig /renew</code> を実行してもらいます。10.3.20.57 が取れて GW 10.3.20.1 に ping が通ることを確かめてから <code>write memory</code> します。確認は「設定が入ったか」ではなく「利用者の端末で通信できるか」で判断します。`,
    ],
    field: `<ol><li>まず範囲を絞る: 同じ VLAN の他の席（Gi0/10・11）は正常 → VLAN 20 の GW・DHCP・アップリンクは生きている。問題はこのポート固有と見当を付けます。</li>
<li>L1: <code>show interfaces status</code> で connected か。notconnect ならケーブル・パッチの番号違いを疑います。</li>
<li>L2: 所属 VLAN（Vlan 列）、<code>show mac address-table interface</code> でどの VLAN で MAC を学習しているか。</li>
<li>正常ポートと比較: <code>show running-config interface</code> を並べて差分を取るのが一番早い方法です。</li>
<li>修正後は端末で IP 再取得 → GW ping → 業務アプリまで確認し、保存してから台帳を更新します。</li></ol>`,
    pit: [
      `<code>switchport access vlan 20</code> だけ入れて <code>switchport mode access</code> を入れ忘れる。既定の dynamic モードのままだと、相手が DTP を話す機器ならトランクになり得ます。アクセスポートは mode access を明示します。`,
      `未使用ポートを VLAN 1・no shutdown のまま放置する。このスイッチでも Gi0/4〜9 は VLAN 999 に退避されていたのに、Gi0/12 などは VLAN 1 のままでした。未使用ポートは shutdown＋未使用 VLAN に統一し、開通作業で「VLAN 設定・no shutdown・台帳更新」を一組でやります。`,
      `VLAN を直したあと PC 側の再取得を案内せず、「直したのにつながらない」と二度目の問い合わせになる。`,
      `パッチパネルの台帳を信じ切る。ポートを特定するときは <code>show mac address-table address &lt;PCのMAC&gt;</code> で実際の接続ポートを確認します。`,
    ],
    ref: `<ul><li><code>show interfaces status</code> / <code>show vlan brief</code> / <code>show mac address-table interface Gi0/12</code></li>
<li><code>show running-config interface Gi0/12</code>（正常ポートと比較）</li>
<li>Windows: <code>ipconfig /all</code>、<code>ipconfig /release</code>・<code>/renew</code></li>
<li>RFC 3927（IPv4 リンクローカル: 169.254.0.0/16）、RFC 2131（DHCP）</li></ul>`,
  },

  'ip-vlsm-design': {
    why: `<p>サブネットはブロックサイズ（2 のべき乗）の倍数から始まらないといけません。/24 なら 256 の倍数、/25 なら 128 の倍数、/26 なら 64 の倍数です。大きいブロックから先頭に詰めていくと、前のブロックの終わりが必ず次のブロックの境界になるので、境界ずれと隙間が出ません。</p>
<div class="calc">必要数 → 最小プレフィックス（使えるホスト数 = 2^(32−p) − 2）
SALES  200 → /24 (254)    GUEST 120 → /25 (126)    DEV 100 → /25 (126)
SERVER  50 → /26 (62)     MGMT   20 → /27 (30)     WAN    2 → /30 (2)
合計: 256 + 128 + 128 + 64 + 32 + 4 + 4 = 616 アドレス（/22 = 1,024 の約 60%）</div>
<p>小さい順に詰めると、たとえば WAN1 10.20.0.0/30 の次に SALES /24 を置けるのは 10.20.1.0 になり、10.20.0.4〜10.20.0.255 が細切れの空きとして残ります。</p>`,
    qa: [
      `<b>設問1（割り当て表）</b> 採点は「要件を満たす最小のプレフィックスか」「ネットワーク境界に整列しているか」「/22 の範囲内か」「重複がないか」の 4 点です。DEV 100 台を /26（62）にすると足りず、/24 にすると最小ではないので不合格になります。WAN は /30 のほか /31（RFC 3021）も可にしています。`,
      `<b>設問2（空き領域）</b> 模範解答の割り当てでは 10.20.2.104 以降が空きです。10.20.2.104 は 8 の倍数なので /29 から、10.20.2.112 が /28、10.20.2.128 が /25 と細切れになり、10.20.3.0〜10.20.3.255 は丸ごと空いているので最大は 10.20.3.0/24 です。`,
      `<b>設問3（増加への備え）</b> 正解は「SALES を最初から /23 で確保」です。リース期間を短くしてもアドレスの総数は増えません。セカンダリアドレスは 1 つの VLAN に 2 つのサブネットが乗るため、DHCP のスコープ設計や ACL・切り分けが複雑になり、恒久策には向きません。/22 全体を SALES に回すと拠点の他のセグメントを別ブロックで申請することになり、拠点を 1 つの経路に集約できなくなります。/23 にしても残りの 10.20.2.0/23 に他のセグメントがすべて収まります。`,
    ],
    field: `<ol><li>必要数を数えるときは端末だけでなく、GW（HSRP なら仮想 IP＋実 IP 2 つで 3 個）、スイッチの管理 IP、プリンタ、AP、将来の増分を入れます。</li>
<li>大きい順に並べて先頭から詰め、最後に空きを一覧にします。空きは将来のセグメント追加（IP 電話、監視カメラなど）に使うので、まとまった形で残すのが理想です。</li>
<li>拠点ブロック（10.20.0.0/22）の中に全セグメントを収め、本社やほかの拠点には /22 の 1 経路で広告できるようにします。</li>
<li>来客用などセキュリティレベルの違うセグメントは、ACL や FW で書きやすい境界にします（例: 来客用を /25 の先頭に揃える）。</li></ol>`,
    pit: [
      `「使えるホスト数」を 2^(32−p) で数えて、ネットワークアドレスとブロードキャスト分の 2 を引き忘れる（/25 は 128 ではなく 126）。`,
      `GW や FHRP 用のアドレスを必要数に入れ忘れる。HSRP を使うと 1 セグメントで 3 個使います。`,
      `将来増分が見えているのに最小で割り当て、2 年後にリナンバリングになる。IP の変更は端末、DHCP、ACL、FW、監視、DNS まで影響し、作業量が大きくなります。`,
      `P2P リンクに /24 を使ってアドレスを浪費する、あるいはループバックや管理用のアドレスを計画から漏らす。`,
    ],
    ref: `<ul><li>計算ドリル「必要ホスト数 → プレフィックス」「サブネット計算」</li>
<li>RFC 1918（プライベートアドレス）、RFC 3021（P2P リンクでの /31）、RFC 4632（CIDR）</li>
<li>IP アドレス管理台帳（IPAM）に割り当てと空きを記録し、払い出しの重複を防ぎます。</li></ul>`,
  },

  'l2-trunk-allowed': {
    why: `<p>802.1Q トランクでは、許可リストにない VLAN のフレームは送信側でタグを付けて送らず、受信側でも捨てます。そのため VLAN は<b>両端の許可リストに入っていて初めて通ります</b>。FLOOR2-SW は 10,20,30,99 を許可していましたが、CORE-SW01 の Gi1/0/2 は 10,20,99 だけでした。2F の電話が出すフレームは FLOOR2-SW から Gi0/1 に送られても、CORE-SW01 が捨てるので VLAN 30 の GW（10.1.30.1）に届きません。2F 内の電話同士は同じスイッチ内で折り返すので通信できていました。</p>
<p><code>switchport trunk allowed vlan 30</code> は「許可リストを 30 だけに置き換える」コマンドです。<code>add</code> を付けないと 10・20・99 が外れ、2F の PC・プリンタ・管理通信が即座に止まります。</p>`,
    qa: [
      `<b>設問1（原因の特定）</b> 正解は「CORE-SW01 側のトランクで VLAN 30 が許可されていない」です。FLOOR2-SW の <code>show vlan brief</code> に VLAN 30 はあり、ポートにも voice vlan 30 が入っています。ネイティブ VLAN は両端 99 で一致しており、不一致なら CDP の native VLAN mismatch のログが出ます。CORE-SW01 には Vlan30 10.1.30.1 の SVI が up/up であります。`,
      `<b>設問2（既存 VLAN を止めずに復旧）</b> <code>switchport trunk allowed vlan add 30</code> が正解です。<code>allowed vlan 10,20,30,99</code> と全部書き直すのも結果は同じですが、書き間違えると既存 VLAN が切れるので、追加は add、削除は remove の差分コマンドを使います。確認は CORE-SW01 から 2F の電話（10.1.30.21）への ping と、<code>show mac address-table vlan 30</code> で電話の MAC が Gi1/0/2 で学習されたことで見ます。ping の 1 発目が落ちる（.!!!!）のは ARP 解決のためで、問題ありません。`,
      `<b>設問3（再発防止）</b> 有効なのは「手順書に全文記載して add の有無をレビュー」「新 VLAN の end-to-end 疎通確認」「作業前後の show interfaces trunk の差分比較」です。<code>allowed vlan all</code> に統一すると追加漏れは起きなくなりますが、不要な VLAN のブロードキャストや STP の影響がすべてのトランクに広がり、障害の影響範囲も大きくなるので採りません。`,
    ],
    field: `<ol><li>「同じスイッチ内は通る、スイッチをまたぐと通らない」なら、まずスイッチ間（トランク）を疑います。</li>
<li><code>show interfaces trunk</code> を両端で取り、「allowed」「allowed and active」「forwarding and not pruned」の 3 段を見ます。allowed にあって active にない場合は VLAN 自体が未作成、forwarding にない場合は STP でブロックされています。</li>
<li>修正は差分コマンドで入れ、投入前に「今のリスト」をメモしておきます（切り戻しのため）。</li>
<li>確認は新しい VLAN の疎通と、既存 VLAN（10・20）が壊れていないことの両方を見ます。</li></ol>`,
    pit: [
      `片側のスイッチだけ見て「VLAN 30 は許可されている」と判断する。`,
      `<code>switchport trunk allowed vlan 30</code> と add を付けずに打つ。現場で非常に多い事故で、遠隔作業なら管理 VLAN も切れて戻せなくなります。`,
      `VLAN 作成とアクセスポート割り当てだけを作業項目にし、経路上のすべてのトランク（コア・ディストリ・アクセス）への追加を手順書に書かない。`,
      `作業後の確認を「新 VLAN の ping」だけにして、既存 VLAN の確認を省く。`,
    ],
    ref: `<ul><li><code>show interfaces trunk</code>、<code>show vlan brief</code>、<code>show mac address-table vlan 30</code></li>
<li><code>switchport trunk allowed vlan add 30</code> / <code>remove</code> / <code>except</code></li>
<li>IEEE 802.1Q（VLAN タグ）</li></ul>`,
  },

  'l2-default-gateway': {
    why: `<p>PC は宛先が自分のサブネット（192.168.10.0/24）の中か外かを、IP アドレスとマスクで判断します。プリンタ 192.168.10.50 は中なので、プリンタの MAC を ARP で調べて直接送ります。会計サーバ 10.0.100.10 は外なので、デフォルトゲートウェイの MAC を ARP で調べて GW に渡します。</p>
<p>この PC の GW は 192.168.10.254 になっていましたが、その IP を持つ機器はいません。ARP に誰も答えないので、PC は送信先の MAC が決まらず、自分自身から「Destination host unreachable」を返していました。<code>arp -a</code> に .254 の行がないこと、<code>tracert</code> の 1 ホップ目が自分自身であることがその証拠です。正しい GW は 192.168.10.1 で、ARP テーブルの MAC 00-00-0c-07-ac-0a は HSRP グループ 10 の仮想 MAC です。</p>`,
    qa: [
      `<b>設問1（事実の整理）</b> 正しいのは「同一セグメント内の通信は正常」「192.168.10.254 は ARP に応答しない」「正しい GW 192.168.10.1 とは通信できる」の 3 つです。Windows の ping は自分から返した unreachable も「Received = 4」と数えるので、統計だけ見て成功と勘違いしないこと。会計サーバの停止は、他の経理 PC（DHCP）が問題なく使えているので可能性は低いです。`,
      `<b>設問2（修正）</b> <code>netsh interface ipv4 set address name="Ethernet" static 192.168.10.23 255.255.255.0 192.168.10.1</code> で GW を直し、<code>ping 10.0.100.10</code> と <code>tracert -d 10.0.100.10</code> で 1 ホップ目が 192.168.10.1 になったことを確認します。TTL=127 は Windows サーバ（初期値 128）から 1 ホップ経由で戻ってきたことを示します。`,
      `<b>設問3（再発防止）</b> 正解は「DHCP に切り替え、固定したい場合は DHCP 予約」です。手順書の強調は入力ミスを減らしますがなくせません。.254 も応答させるのは、誤った設定を正しい設定として扱うことになり、台帳とずれます。別 VLAN を作っても入力ミスは防げません。`,
    ],
    field: `<ol><li>「同じセグメントには届く、他のセグメントに届かない」と聞いたら、まず端末の GW 設定と GW への ping を確認します。</li>
<li>ping のメッセージで切り分けます: 自分の IP から unreachable → 自分が ARP 解決できない、ルータの IP から unreachable → 途中のルータに経路がない、timed out → パケットは出たが戻ってこない（宛先停止、FW、戻り経路）。</li>
<li><code>arp -a</code> で GW の MAC が引けているか、<code>route print -4</code> で 0.0.0.0 のゲートウェイを確認します。</li>
<li>固定 IP の端末は台帳と照合し、可能なら DHCP 予約に移します。</li></ol>`,
    pit: [
      `ping の「Received = 4, Lost = 0」を見て疎通できていると判断する（中身が unreachable なら失敗）。`,
      `サブネットマスクの誤り（/16 にしている等）を見落とす。マスクが広すぎると、本来 GW に渡すべき宛先にも直接 ARP してしまい、同じような症状になります。`,
      `OS 再インストールや NIC 交換のあとに固定 IP を手入力し、DNS サーバや DNS サフィックスの設定も漏れる。`,
    ],
    ref: `<ul><li>Windows: <code>ipconfig</code>、<code>arp -a</code>、<code>route print -4</code>、<code>tracert -d</code>、<code>netsh interface ipv4 set address</code></li>
<li>ARP: RFC 826、HSRP v1 の仮想 MAC 0000.0c07.acXX（XX はグループ番号）</li></ul>`,
  },

  'l2-duplex-mismatch': {
    why: `<p>オートネゴシエーション（IEEE 802.3 Clause 28）は、両端が自分の対応速度・デュプレックスを広告し合って決めます。FS01 を 100/Full 固定にすると、FS01 は広告を出さなくなります。スイッチは信号から速度（100M）だけは判別できます（パラレルディテクション）が、デュプレックスは分からないので、規格どおり <b>Half</b> を選びます。</p>
<p>結果としてスイッチは Half（送信中に受信があると衝突とみなして送り直す）、FS01 は Full（いつでも送る）で動きます。FS01 がスイッチの送信中に送ると、スイッチは 64 バイトを過ぎてからの衝突（late collision）として送信を中断し、壊れたフレームを受けた FS01 側では受信エラー（RX errors 33,912）が増えます。小さい ping は衝突しにくく通るため、「ping は通るがコピーが遅い」という症状になります。</p>
<div class="calc">スイッチ側: Half-duplex, 100Mb/s / late collision 47,998 / collisions 120,334
FS01 側:   Speed 100Mb/s, Duplex Full, Auto-negotiation off / RX errors 33,912</div>`,
    qa: [
      `<b>設問1（状況の判断）</b> 正解は「デュプレックス不一致」です。決め手は、スイッチの late collision の多さと、FS01 の Auto-negotiation: off です。ケーブル不良なら CRC/FCS エラーが中心になり、スイッチ側の CRC は 0 でした。err-disabled ならリンクは connected になりません。MTU 不一致は L2 のスイッチ間ではフレームの破棄（giants）として出るもので、衝突は起きません。`,
      `<b>設問2（恒久対策）</b> FS01 を <code>ethtool -s eth0 autoneg on</code> で戻すと、両端が 1000/Full で決まります。カウンタは累積なので、<code>clear counters Gi0/12</code> をしてから少し時間を置いて増分を見ます。累積値のままでは、過去のエラーなのか今も増えているのか区別できません。ethtool の変更は再起動で消えるので、NetworkManager や ifcfg の設定にも反映します。`,
      `<b>設問3（設計ルール）</b> 正解は「原則両端オートネゴ、固定するなら両端同じ値で台帳に明記」です。1000BASE-T はオートネゴシエーションが必須で、全ポート 100 固定にすると 1G が使えません。片側だけ固定は今回の事故そのものです。ギガビットの Half は事実上使われません。`,
    ],
    field: `<ol><li>「ping は通るが遅い」は L1/L2 の品質か MTU を疑います。</li>
<li>スイッチで <code>show interfaces</code> の Duplex/Speed と、エラーカウンタ（CRC、late collision、input errors、output drops）を見ます。<code>show interfaces status</code> の a-half のように「a-」が付くのはネゴで決まった値です。</li>
<li>相手側（サーバ）でも <code>ethtool</code> や <code>ip -s link</code> で設定と受信エラーを確認します。片側だけ見ても、どちらが固定かは分かりません。</li>
<li>対処後はカウンタをクリアし、実際にファイルコピーをして増分がないことを確かめます。</li></ol>`,
    pit: [
      `「スイッチが Half なのでスイッチを Full 固定にする」。これでも動きますが、今度はサーバ側を将来オートに戻したときに同じ事故が起きます。両端の方針を揃えます。`,
      `累積カウンタだけを見て「エラーが多い＝今も起きている」と判断する、またはクリアせずに「直った」と判断する。`,
      `NIC 交換や OS 再構築のときに「念のため」の固定設定を入れ、手順書にもレビューにも載らない。`,
      `CRC が増えている側を原因と決めつける。CRC は Full 側（受ける側）に出ることが多く、原因の機器を示すとは限りません。`,
    ],
    ref: `<ul><li>スイッチ: <code>show interfaces Gi0/12</code>、<code>show interfaces Gi0/12 counters errors</code>、<code>clear counters Gi0/12</code></li>
<li>Linux: <code>ethtool eth0</code>、<code>ethtool -s eth0 autoneg on</code>、<code>ip -s link show eth0</code></li>
<li>IEEE 802.3 Clause 28（オートネゴシエーション）、Clause 40（1000BASE-T）</li></ul>`,
  },
});
