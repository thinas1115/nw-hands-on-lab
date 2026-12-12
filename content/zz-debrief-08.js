// 解説: content/08-l2ip-ext.js
NW.setDebriefs({
  'l2-find-port-by-mac': {
    why: `<p>L2 スイッチは IP アドレスを見ていないので、IP から直接ポートは分かりません。手がかりは 2 段階です。まず GW（CORE-SW01 の Vlan30）の ARP テーブルで IP → MAC を引き、次に各スイッチの MAC アドレステーブルで MAC → ポートを引きます。</p>
<p>MAC アドレステーブルは「その MAC を送信元とするフレームがどのポートから入ってきたか」の記録です。CORE-SW01 から見ると、3F の端末のフレームはすべて ACC-SW03 へのトランク Gi1/0/3 から入ってくるので、Gi1/0/3 で学習していても端末が直結しているわけではありません。CDP で Gi1/0/3 の先が ACC-SW03 だと確かめ、ACC-SW03 でもう一度引くと、アクセスポート Gi0/18 で学習しています。アクセスポートで学習していれば、そこが接続ポートです。</p>`,
    qa: [
      `<b>設問1（MAC アドレス）</b> CORE-SW01 の <code>show ip arp 10.3.30.77</code> で 3c52.82aa.0f19 が分かります。ACC-SW03 は L2 なので ARP テーブルにこの端末は載りません。ARP のエントリは通信が止まると消える（IOS の既定は 4 時間）ので、端末が通信しているうちに控えておきます。`,
      `<b>設問2（接続先の特定）</b> 正解は「CDP で Gi1/0/3 の先を確認し、その機器の MAC テーブルを調べる」です。Gi1/0/3 を止めると 3F 全体が断になります。全ポートを順に止めるのは業務影響が大きく、時間もかかります。ARP をクリアしても場所は分かりません。`,
      `<b>設問3（遮断と確認）</b> ACC-SW03 の Gi0/18 を shutdown し、Status が disabled になったこと、MAC テーブルから消えたことを確認して保存します。台帳では空席のポートだったので、description に遮断理由と依頼番号を残します（例: <code>description BLOCKED SEC-1234</code>）。理由が残っていないと、後日別の担当者が「空席なのに shutdown されている」と戻してしまいます。`,
    ],
    field: `<ol><li>依頼を受けたら、まず IP・時刻・依頼番号を控えます。遮断はセキュリティ担当の判断を受けて行い、勝手に範囲を広げません。</li>
<li>GW で ARP → MAC、MAC テーブル → ポート、トランクなら CDP/LLDP で隣へ、を繰り返します。</li>
<li>アクセスポートにたどり着いたら、そのポートの MAC 数（<code>show mac address-table interface</code>）も見ます。複数の MAC が出る場合は、その先にハブや無線ルータがつながっています。</li>
<li>遮断後、セキュリティ担当に「ポート・時刻・MAC」を報告し、端末の回収や調査につなげます。</li></ol>`,
    pit: [
      `CORE の MAC テーブルで出たトランクポートを止めて、フロア全体を断にする。`,
      `MAC の先頭 3 バイト（OUI）を確認しない。メーカーが分かると、私物 PC か業務機か、IP 電話の裏の PC か、といった見当が付きます。`,
      `遮断した記録を残さない。ポートの description と作業記録の両方に書きます。`,
      `IP 電話の PC ポートの先に端末がある場合、電話と同じアクセスポートで 2 つの MAC が見えます。電話ごと止めてよいかを確認せずに shutdown する。`,
    ],
    ref: `<ul><li><code>show ip arp 10.3.30.77</code>、<code>show mac address-table address 3c52.82aa.0f19</code>、<code>show cdp neighbors</code>（<code>show lldp neighbors</code>）</li>
<li>恒久対策: 未使用ポートの shutdown、802.1X / MAB による接続制御、DHCP Snooping と IP Source Guard</li></ul>`,
  },

  'l2-portsec-errdisable': {
    why: `<p>Port Security の sticky は、最初につながった端末の MAC を自動で登録し、running-config に書き込む機能です。Gi0/7 は「最大 1 台、sticky、違反時 shutdown」なので、故障した旧 PC の MAC 00e0.4c68.1d02 が登録されたままでした。代替機をつなぐと、その MAC 9c7b.ef01.22aa は 2 台目とみなされ、違反（psecure-violation）でポートが err-disabled になりました。err-disabled はリンクを落とすので、PC からはリンクランプが消えて見えます。</p>
<p>復旧の順番が大事です。旧 MAC の登録を消さずに shutdown → no shutdown をしても、代替機のフレームが届いた瞬間にまた違反になります。</p>`,
    qa: [
      `<b>設問1（状況の確認）</b> 正しいのは「psecure-violation で err-disabled」「sticky の MAC は旧 PC のもの」「代替機の MAC が 2 台目として違反」です。ケーブル断なら Status は notconnect で、ログに PSECURE は出ません。`,
      `<b>設問2（復旧）</b> <code>clear port-security sticky interface Gi0/7</code> で旧 MAC を消し、Gi0/7 を shutdown → no shutdown で err-disabled から戻します。代替機の MAC が新たに sticky で登録され、Secure-up になります。sticky の MAC は running-config に入るので、<code>write memory</code> しないと再起動後に旧 MAC に戻ります。Port Security 自体を外すのは、経理部のポートに何でもつなげる状態にするので不可です。`,
      `<b>設問3（運用の改善）</b> 正解は「端末交換の手順に旧 MAC の削除と新 MAC の登録を入れる」です。Port Security をやめる、Maximum を 100 にする、はどちらも制限の意味がなくなります。errdisable recovery の自動復旧は、旧 MAC が残っている限り違反と復旧を繰り返すだけです。台数が多い職場なら 802.1X への移行を検討します。`,
    ],
    field: `<ol><li>「リンクランプが点かない」と聞いたら、ケーブルより先に <code>show interfaces status err-disabled</code> を見ます。Reason 列で原因が分かります（psecure-violation、bpduguard、link-flap、udld など）。</li>
<li>psecure なら <code>show port-security interface</code> と <code>show port-security address</code> で、登録済み MAC と違反した MAC を確認します。違反した MAC が本当に正規の代替機か（キッティング記録と照合）を確かめてから登録を消します。</li>
<li>原因を取り除いてから shutdown / no shutdown、確認、保存の順で作業します。</li></ol>`,
    pit: [
      `原因を取り除かずに shutdown / no shutdown を繰り返す。`,
      `<code>clear port-security all</code> のようにスイッチ全体の登録を消してしまう。他のポートでも誰でもつなげる状態になります。`,
      `保存を忘れ、次の停電や再起動で旧 MAC に戻る。`,
      `違反した MAC を確認せずに通す。不正端末だった場合、Port Security の意味がありません。`,
    ],
    ref: `<ul><li><code>show interfaces status err-disabled</code>、<code>show port-security interface Gi0/7</code>、<code>show port-security address</code></li>
<li><code>clear port-security sticky interface Gi0/7</code>、<code>errdisable recovery cause psecure-violation</code>（使う場合は理由と間隔を決めて）</li>
<li>IEEE 802.1X（ポートベース認証）</li></ul>`,
  },

  'l1-fiber-mismatch': {
    why: `<p>10G の光モジュールは、波長と対応するファイバの種類が決まっています。SFP-10G-SR は 850nm でマルチモードファイバ（MMF、OM3 で 300m まで）、SFP-10G-LR は 1310nm でシングルモードファイバ（SMF、10km まで）用です。CORE-SW01 が LR、DIST-SW02 が SR で、波長が違うので受信側で信号として認識できません。両端の受信パワーが Low Alarm を大きく下回り（-21.4dBm、-25.9dBm）、リンクは notconnect のままです。</p>
<p>リンクが上がっていないので、CRC などのエラーカウンタは増えません。エラーが 0 なのは「品質が良い」ではなく「フレームが一つも届いていない」ことを意味します。</p>
<div class="calc">交換後の区間損失 = 相手の送信パワー − 自分の受信パワー
  = (−2.6 dBm) − (−3.2 dBm) = 0.6 dB
OM3 の損失 約 3.5dB/km × 0.025km ≒ 0.09dB ＋ コネクタ 2 か所（0.3〜0.5dB/か所）→ 妥当な範囲</div>`,
    qa: [
      `<b>設問1（事実の確認）</b> 正しいのは「CORE-SW01 は LR」「DIST-SW02 は SR」「両側とも受信パワーが Low Alarm を下回る」です。<code>show inventory</code> と <code>show interfaces status</code> の Type 列で種別が分かります。CRC はリンクダウン中なので 0 です。`,
      `<b>設問2（交換するもの）</b> 正解は「CORE-SW01 の SFP を SR に交換」です。配線が MMF なので、MMF 用の SR に揃えます。DIST-SW02 を LR に揃えると、SMF 用のモジュールを MMF につなぐことになり規格外です（短距離だとたまたまリンクすることがありますが、モード分散で品質が保証されません）。パッチを OM4 にしてもモジュールの不一致は直りません。抜き差しも同様です。`,
      `<b>設問3（受信レベルの判断）</b> 0.6dB が正解です。dBm の差がそのまま dB の損失になります。OM3 25m とコネクタ 2 か所なら妥当で、受信 -3.2dBm は Low Warn（-7.3 前後）から十分離れています。`,
    ],
    field: `<ol><li>光リンクが上がらないときは、両端で <code>show interfaces status</code> の Type、<code>show inventory</code>、<code>show interfaces transceiver detail</code> を見ます。</li>
<li>受信パワーで判断します: 無信号（-30 前後や -40）→ 未接続、Tx/Rx の取り違え、モジュール違い。弱い（Low Warn 付近）→ 端面の汚れ、曲げ、長すぎる配線、ファイバ種別違い。強すぎる（High Alarm 超え）→ 短距離に長距離用モジュール。</li>
<li>Tx/Rx の取り違えは、両端の受信がどちらも無信号になります。LC コネクタの向きを入れ替えて確認してもらいます。</li>
<li>協力会社の作業報告と実際の配線・モジュールを照合し、台帳（両端のポート、ファイバ種別、モジュール型番）を更新します。</li></ol>`,
    pit: [
      `片側のモジュールだけ見て判断する。必ず両端の型番を確認します。`,
      `受信パワーの値だけ見て、しきい値（Low Warn / Low Alarm）を見ない。しきい値はモジュールごとに違います。`,
      `MMF の OM 種別（OM1/OM2 はオレンジ、OM3/OM4 はアクア、SMF は黄色の被覆が一般的）を確認しない。OM1 では 10G-SR は 33m までしか届きません。`,
      `端面を清掃せずにモジュールを交換して回る。光の不具合の多くはコネクタの汚れです。`,
    ],
    ref: `<ul><li><code>show interfaces transceiver detail</code>、<code>show inventory</code>、<code>show interfaces Te1/0/1 status</code></li>
<li>IEEE 802.3ae（10GBASE-SR/LR）、ISO/IEC 11801（OM3/OM4/OS2）</li>
<li>光パワーメーターと端面検査スコープ（現地作業員に依頼）</li></ul>`,
  },

  'ipv6-ra-missing': {
    why: `<p>SLAAC では、ルータが RA（Router Advertisement、ICMPv6 タイプ 134）でプレフィックス（2001:db8:10:10::/64）を配り、ホストはそのプレフィックスにインタフェース ID を付けて自分のアドレスを作ります。デフォルトゲートウェイも RA の送信元（ルータのリンクローカル fe80::1）になります。</p>
<p>IOS は <code>ipv6 unicast-routing</code> がないと IPv6 をホストとして扱い、インタフェースにアドレスを付けても RA を送りません。全ルータのマルチキャストグループ FF02::2 にも参加しません。そのため PC には自分で作ったリンクローカル（fe80::...）しか付かず、グローバル宛ての経路もないので ping は「General failure」になっていました。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「ipv6 unicast-routing が有効でなく RA を送っていない」です。<code>show ipv6 interface vlan 10</code> に「ND router advertisements are sent」の行がなく、FF02::2 に参加していません。プレフィックス長は /64 で正しく、PC は SLAAC 設定です。GW がリンクローカルなのは IPv6 では普通で、問題ではありません。`,
      `<b>設問2（修正と確認）</b> グローバル設定で <code>ipv6 unicast-routing</code> を入れると RA が出始め、PC に 2001:db8:10:10:: のアドレス（EUI-64 またはランダムな ID と一時アドレス）と GW fe80::1%12 が付きます。<code>netsh interface ipv6 show route</code> で ::/0 の経路が fe80::1 に向いていることも確認できます。`,
      `<b>設問3（IPv6 の基本）</b> 正しいのは「ND でアドレス解決」「M フラグが 1 ならアドレスは DHCPv6」「SLAAC は /64 前提」です。ICMPv6 を全部止めると ND・RA・Packet Too Big（PMTUD）が止まり、通信できなくなります。FW では RFC 4890 を参考に必要なタイプを許可します。`,
    ],
    field: `<ol><li>IPv6 でアドレスが付かないときは、端末で <code>ipconfig</code> を見て「リンクローカルだけ」か「グローバルも付いているが GW がない」かを分けます。</li>
<li>ルータ側で <code>show ipv6 interface</code> の RA 関連の行（送信間隔、M/O フラグ、Hosts use stateless autoconfig）を確認します。</li>
<li>DNS サーバの配布方法（RA の RDNSS か、ステートレス DHCPv6 か）を決め、OS ごとの対応を確認します。</li>
<li>試行環境でも RA Guard、IPv6 の ACL、監視（IPv6 での死活監視）を IPv4 と同じ水準で用意します。</li></ol>`,
    pit: [
      `インタフェースに IPv6 アドレスを付けただけで、<code>ipv6 unicast-routing</code> を入れ忘れる。`,
      `/64 以外（/80 など）のプレフィックスで SLAAC を使おうとする。`,
      `IPv6 の ACL を作らず、IPv4 では止めている通信が IPv6 では素通りになる。`,
      `不正な RA（私物ルータや Windows の共有機能）で端末が別の GW を向く。アクセススイッチで RA Guard を入れます。`,
    ],
    ref: `<ul><li><code>ipv6 unicast-routing</code>、<code>show ipv6 interface vlan 10</code>、<code>show ipv6 neighbors</code>、<code>show ipv6 route</code></li>
<li>Windows: <code>ipconfig</code>、<code>netsh interface ipv6 show route</code>、<code>ping -6</code></li>
<li>RFC 4861（ND）、RFC 4862（SLAAC）、RFC 8415（DHCPv6）、RFC 8106（RDNSS）、RFC 6105（RA Guard）、RFC 4890（ICMPv6 のフィルタ指針）</li></ul>`,
  },

  'l2-mac-flap-loop': {
    why: `<p>会議室の床下ハブを介して、ACC-SW07 の Gi0/15 と Gi0/16 がつながってしまいました。ふつうは ACC-SW07 が自分の BPDU を Gi0/16 で受け取り、片方をブロックします。ところが <code>spanning-tree portfast edge bpdufilter default</code> が入っていたため、PortFast のポートは BPDU を送らず、受けた BPDU も無視しました。STP がループに気付かないので、ブロードキャストが Gi0/15 → ハブ → Gi0/16 → ACC-SW07 → Gi0/15 と回り続けます。</p>
<p>回っているフレームは CORE-SW01 にも Gi1/0/7 から入ってきます。サーバ（Po1 の先）の MAC を送信元とするブロードキャストがループで戻ってくると、CORE-SW01 は同じ MAC を Po1 と Gi1/0/7 で交互に学習します。これが MACFLAP のログです。入力 812Mbps・110 万 pps のブロードキャストと CPU 98% で、3F 全体の通信が数秒おきに途切れていました。</p>`,
    qa: [
      `<b>設問1（ループ箇所の特定）</b> 正解は「Gi1/0/7 の先（ACC-SW07 配下）でループし、同じ MAC が Gi1/0/7 と Po1 を行き来」です。Po1 はコア間リンクで、MAC がそこと行き来しているのはループで戻ってきたフレームのためです。CPU 故障や DHCP 障害では MACFLAP やブロードキャストの急増は説明できません。`,
      `<b>設問2（原因）</b> 正しいのは「Gi0/15 と Gi0/16 に大量のブロードキャスト（2 ポートがつながっている）」と「BPDU Filter が既定で有効」です。BPDU Guard は無効でした（有効なら Gi0/16 が err-disable になってループは起きません）。デュプレックス不一致ではブロードキャストは増えません。`,
      `<b>設問3（ループを止める）</b> Gi0/15 か Gi0/16 のどちらかを shutdown します。アップリンク Gi0/1 を止めてもループは止まりますが、3F 全体が断になります。止めたあとは CORE-SW01 でブロードキャスト数、MACFLAP ログ、CPU が落ち着いたことを確認します（5 分平均の値はすぐには下がらないので、5 秒値を見ます）。`,
      `<b>設問4（再発防止）</b> <code>no spanning-tree portfast edge bpdufilter default</code> と <code>spanning-tree portfast edge bpduguard default</code> を入れて保存します。BPDU Guard なら、エッジポートで BPDU を受けた時点でポートを止めるので、同じ配線ミスがあってもループになる前に止まります。`,
    ],
    field: `<ol><li>「フロア全体が断続的に止まる」「CPU が高い」「MACFLAP が大量」はループを疑います。</li>
<li>MAC が行き来しているポートのうち、下流（アクセス方向）をたどります。ブロードキャストの増え方（<code>show interfaces | include broadcast</code> を 2 回取って差分）で、どのポートから大量に入っているかを見ます。</li>
<li>原因ポートを止めて止血し、アップリンクは止めません。</li>
<li>落ち着いたら原因（配線、設定）を直し、現地で配線を確認してから戻します。</li>
<li>ストーム制御（<code>storm-control broadcast level</code>）を入れておくと、ループ時の被害を抑えられます。</li></ol>`,
    pit: [
      `BPDU Filter をエッジポートに全面適用する。ループ防止の仕組みを自分で止めることになります。`,
      `ループ中に遠隔からの作業を続け、管理通信も止まって手が出せなくなる。CPU が高いときは、まずコンソールや OOB で入ることを考えます。`,
      `MACFLAP のログに出た「Po1」を原因と見て、コア間リンクを止めてしまう。`,
      `止血したあと現地の配線を確認しないまま no shutdown して、再発させる。`,
    ],
    ref: `<ul><li><code>show logging | include MACFLAP</code>、<code>show interfaces | include broadcast</code>、<code>show processes cpu sorted</code>、<code>show spanning-tree summary</code></li>
<li><code>spanning-tree portfast edge bpduguard default</code>、<code>storm-control broadcast level 1.00</code>、<code>errdisable recovery</code></li>
<li>IEEE 802.1D / 802.1w</li></ul>`,
  },

  'lag-hash-iperf': {
    why: `<p>LAG は 1 つのフローを複数のメンバーに分けて送りません。どのメンバーで送るかは、フレームのヘッダから計算したハッシュ値で決まり、同じフローは常に同じメンバーに載ります（パケットの順番を守るため）。DIST-SW01 は <code>src-dst-ip</code>（送信元 IP と宛先 IP だけ）でハッシュしていたので、NAS-01（10.20.0.11）→ BK-SRV01（10.20.0.50）の通信は IP の組が 1 つしかなく、並列 4 ストリームにしても全部が同じメンバーに載りました。</p>
<div class="calc">変更前: ハッシュ = f(10.20.0.11, 10.20.0.50) → 4 ストリームとも同じメンバー → 上限 1G（実測 約 970Mbps）
変更後: ハッシュ = f(IP, IP, 送信元ポート, 宛先ポート) → ストリームごとにポートが違うので分散 → 約 1.9Gbps
1 ストリームのまま: どちらの設定でも 1 本のメンバー分（約 940Mbps）が上限</div>
<p>ハッシュの偏りは確率的なので、4 ストリームでも 3 対 1 に分かれることがあります。ストリーム数を増やすほど均等に近づきます。</p>`,
    qa: [
      `<b>設問1（現状の測定）</b> BK-SRV01 で <code>iperf3 -s</code>、NAS-01 で <code>iperf3 -c 10.20.0.50 -P 4</code> を実行し、[SUM] の sender が 約 970Mbps です。DIST-SW01 で Gi1/0/11・12 の rate を見ると、片方だけに流れています。`,
      `<b>設問2（原因）</b> 正解は「ハッシュが src-dst-ip で、IP の組が 1 つなので同じメンバーに載る」です。<code>show etherchannel summary</code> で 2 本とも (P) なので suspended ではありません。BK-SRV01 は 10G で接続されています。iperf3 の不具合ではなく、LAG の仕様どおりの動きです。`,
      `<b>設問3（改善と再測定）</b> <code>port-channel load-balance src-dst-mixed-ip-port</code>（機種によってキーワードは違います）で L4 ポートもハッシュに入れ、もう一度 <code>-P 4</code> で測って 約 1.9Gbps になること、両メンバーの rate が上がることを確認します。この設定はスイッチ全体の LAG に効くので、本番では他の LAG への影響も考えて作業時間を決めます。`,
      `<b>設問4（1 ストリームの上限）</b> 約 940Mbps です。1 フローは 1 本のメンバーにしか載らないので、ハッシュを変えても 1G を超えません。バックアップソフトの並列ストリーム数を増やす、10G で接続する、といった対策を合わせて検討します。`,
    ],
    field: `<ol><li>「LAG なのに 1 本分しか出ない」と言われたら、通信の組（送信元・宛先が何組あるか）と、スイッチのハッシュ方式（<code>show etherchannel load-balance</code>）をまず確認します。</li>
<li>メンバーごとの rate（<code>show interfaces Gi1/0/11 | include rate</code>）で偏りを確認します。</li>
<li>ハッシュは送信側の機器の設定で決まります。NAS → スイッチ方向は NAS の bond（Transmit Hash Policy）、スイッチ → BK-SRV01 方向はスイッチの設定が効きます。方向ごとに確認します。</li>
<li>性能を測るときは iperf3 の並列数・方向（<code>-R</code>）・時間を揃えて、変更前後で比べます。</li></ol>`,
    pit: [
      `LAG にすれば 1 本の通信も速くなると思い込む。`,
      `片方向だけ測って判断する。戻り方向は相手の機器のハッシュ設定で決まります。`,
      `<code>-P 1</code> で測って「ハッシュを変えても効果がない」と判断する。`,
      `ハッシュ方式をスイッチ全体で変えると、他の LAG の分散も変わることを考えない。`,
    ],
    ref: `<ul><li><code>show etherchannel load-balance</code>、<code>port-channel load-balance src-dst-mixed-ip-port</code>、<code>show interfaces Gi1/0/11 | include rate</code></li>
<li>Linux: <code>cat /proc/net/bonding/bond0</code>（Transmit Hash Policy: layer2 / layer3+4）、<code>iperf3 -c &lt;宛先&gt; -P 4</code></li>
<li>IEEE 802.1AX（LACP）</li></ul>`,
  },

  'stack-mlag-design': {
    why: `<p>スタック（StackWise など）は複数台を 1 台として動かす方式で、制御プレーン（設定、ルーティング、STP の計算）が 1 つです。管理は楽ですが、ソフトウェアを更新するときは方式によって全メンバーを同時に再起動する必要があり、その間は全断になります（ISSU に対応した機種と構成なら避けられます）。</p>
<p>MC-LAG（vPC、MLAG など）は 2 台がそれぞれ独立した制御プレーンを持ち、ピアリンクで状態を同期して、アクセス側からは 2 台にまたがる 1 本の LAG に見せます。1 台ずつ再起動できるので、月 1 回のソフトウェア更新でも、もう 1 台で通信を続けられます。代わりに管理対象は 2 台になり、ピアリンクやキープアライブの設計が必要です。</p>
<p>要件のうち「更新時に 1 秒以上止めない」が最も重いので、MC-LAG が合います。「設定・監視対象を少なく」は、設定テンプレートと自動化で補います。</p>`,
    qa: [
      `<b>設問1（方式の比較）</b> 正しいのは「スタックは制御プレーンが 1 つ」「MC-LAG は 2 台が独立した制御プレーン」「スタックの更新は方式によって全体の再起動が必要」の 3 つです。MC-LAG の特徴は、まさにアクセス側から 2 台のコアへの LAG が組めることなので、4 つ目は誤りです。`,
      `<b>設問2（要件に合う方式）</b> 正解は MC-LAG です。ISSU 非対応のスタックは更新で全断になります。STP の 2 台構成のままではアップリンクの片方がブロックされ、要件の「両方使いたい」を満たしません。1 台＋ホットスタンバイは切替に時間がかかり、手作業も入ります。`,
      `<b>設問3（MC-LAG の設計で決めること）</b> 正しいのは「ピアリンクの帯域と本数」「キープアライブの経路をピアリンクと別にする」「片側にしかつながらない機器（オーファンポート）の扱い」です。STP は MC-LAG でも誤配線の保険として有効のままにするので、4 つ目は誤りです。ピアリンクとキープアライブが同時に切れると、2 台とも自分がプライマリだと判断するスプリットブレインが起きるので、別経路にします。`,
      `<b>設問4（ピアリンクの媒体）</b> 正解は DAC または AOC です。5m 程度の隣接ラックなら安く、消費電力も小さくなります。LR4 や ZR は長距離用で、費用も消費電力も見合いません。Cat6A UTP は 100G には使えません。`,
      `<b>設問5（方式設計のまとめ）</b> 観点は、MC-LAG の採用理由（無停止更新）、ピアリンク、キープアライブ、アクセス側の LACP、FHRP の扱い、1 台ずつの更新手順、STP を残すことの 7 点です。模範解答と比べて足りない観点を自分でチェックしてください。`,
    ],
    field: `<ol><li>方式選定は要件の優先度で決めます。要件ごとに「スタック／MC-LAG のどちらが満たすか」を表にし、選ばなかった方式の理由も設計書に残します。</li>
<li>MC-LAG ではピアリンク断、キープアライブ断、両方断、片系再起動、の組み合わせ試験を必ず行い、どちらが役割を譲るかを確認します。</li>
<li>ピアリンクの帯域は、片側のアップリンクが全部落ちたときに迂回する量を見込んで決めます。</li>
<li>更新手順は「待機側から更新 → 切替確認 → もう一方を更新 → 切り戻り確認」で、各段階で連続 ping とセッション維持を見ます。</li></ol>`,
    pit: [
      `「管理が楽だから」とスタックを選び、更新時の全断を要件と照らし合わせない。`,
      `ピアリンクとキープアライブを同じケーブルや同じモジュールに載せる。`,
      `MC-LAG だから STP は不要と考えて無効にする。誤配線でループになったとき止められません。`,
      `片側にしかつながらない機器（オーファンポート）を考えず、ピアリンク断のときにその機器が孤立する。`,
    ],
    ref: `<ul><li>Cisco: StackWise Virtual / vPC、Arista: MLAG、Juniper: MC-LAG など（ベンダーで名称と細かい挙動が違う）</li>
<li>IEEE 802.1AX（LACP）。MC-LAG 自体は各ベンダーの独自実装です。</li>
<li>メーカーの設計ガイドで、ピアリンク断時の動作とオーファンポートの扱いを確認します。</li></ul>`,
  },
});
