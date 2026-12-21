// 解説: content/24-lv2-gap-2.js（スキルツリー Lv2 で課題がなかった段）
NW.setDebriefs({
  'branch-param-sheet-fill': {
    why: `<p>パラメータシートは、基本設計の規則（アドレスの割り当て・命名・採番）を機器ごとの値に展開した表です。規則から機械的に埋められる値は、計算の手順を残しておけば誰が埋めても同じ値になります。決まっていない値は、仮の値で埋めずに「未定」と確認事項で管理します。</p>
<div class="calc">10.20.0.0/22 = 10.20.0.0〜10.20.3.255（/24 が 4 つ）
1 つ目 10.20.0.0/24 利用者 VLAN 10（GW 10.20.0.1、DHCP .101〜.200 = 100 個）
2 つ目 10.20.1.0/24 音声 VLAN 20　3 つ目 10.20.2.0/24 予備
4 つ目 10.20.3.0/24 管理 VLAN 99（GW 10.20.3.1、SW-BR20-01 .11、SW-BR20-02 .12）</div>`,
    qa: [
      `<b>設問1（シート）</b> /22 を先頭から /24 に分け、4 つ目を管理に使います。3 つ目は予備なので管理は 10.20.3.0/24 です。`,
      `<b>設問2（配る数）</b> 200 − 101 + 1 = 100 個です。両端を含めて数えます。`,
      `<b>設問3（決まっていない値）</b> 「未定」と書き、確認先と期限を確認事項の一覧に載せます。仮の値はそのまま設定される危険があります。`,
      `<b>設問4（ゲートウェイ）</b> L2 スイッチの管理 IP は VLAN 99 にあるので、ゲートウェイは 10.20.3.1 です。`,
    ],
    field: `<ol><li>シートを埋める前に、基本設計の規則（割り当て・命名・採番）を表の上に書き写しておきます。</li>
<li>計算で出す値（サブネット・ゲートウェイ・管理 IP）は、規則と照らして 2 人目が確かめます。</li>
<li>決まっていない値は「未定」とし、確認事項の一覧に「確認先・期限・決まったら直す行」を書きます。</li>
<li>決まって値を入れたら、シートの版を上げて、変更した行が分かるようにして渡し直します。</li></ol>`,
    pit: [
      '/22 の 3 つ目と 4 つ目を取り違え、管理 VLAN に予備のサブネットを書く。',
      'DHCP の範囲の個数を 200 − 101 = 99 と数える（両端を含めない）。',
      '開通前の回線の値を、ほかの拠点の値で仮に埋めて、そのまま設定される。',
      'L2 スイッチのゲートウェイに、利用者 VLAN のゲートウェイを書く。',
    ],
    ref: `<ul><li>人事院「ネットワークシステムの更改整備及び運用・保守業務一式 調達仕様書（案）」（4.1.3 設計、5.1 成果物）</li>
<li>守口市「庁内ネットワーク更新業務実施事業 構築仕様書」（13 成果物）</li></ul>`,
  },
  'l3sw-ip-routing-build': {
    why: `<p>SVI は VLAN に付けた L3 のインターフェイスです。SVI が up / up でも、Catalyst は <code>ip routing</code> を有効にするまでルータとして動かず、自分宛て以外のパケットを別の VLAN に転送しません。このとき <code>show ip route</code> は経路の一覧ではなく、L2 スイッチと同じ「Default gateway is not set」を表示します。</p>
<div class="calc">show ip interface brief: Vlan10 10.21.0.1 up / up、Vlan20 10.21.1.1 up / up
show ip route: Default gateway is not set（ルーティングが無効）
PC-A → 10.21.0.1: 応答あり（L3SW-21 自身宛て）　PC-A → 10.21.1.31: Request timed out
→ ip routing → C 10.21.0.0/24、C 10.21.1.0/24 → Reply TTL=127（1 回ルーティング）</div>`,
    qa: [
      `<b>設問1（SVI）</b> up / up です。SVI は VLAN と up のポートがあれば上がります。`,
      `<b>設問2（show ip route）</b> ip routing が無効で、L3SW-21 はルータとして動いていません。`,
      `<b>設問3（修正）</b> <code>ip routing</code> を入れて保存し、PC-A から 10.21.1.31 に ping します。`,
      `<b>設問4（上流への経路）</b> ip routing の後は ip default-gateway は使われないので、デフォルトルートかルーティングプロトコルを使い、上流にも戻りの経路を置きます。`,
    ],
    field: `<ol><li>L3 スイッチを組むときは、SVI を作る前に <code>ip routing</code> を入れ、<code>show ip route</code> に C の経路が出ることを確かめます。</li>
<li>VLAN ごとに、端末からゲートウェイ（SVI）と、別の VLAN の端末の両方に ping します。</li>
<li>ルータのサブインターフェイスから移すときは、上流のルータの戻りの経路も同じ作業で切り替えます。</li></ol>`,
    pit: [
      'SVI が up / up なので、ルーティングもできていると思う。',
      'ゲートウェイ（SVI）に ping が届いたので、VLAN 間も通ると思う。',
      'ip routing を入れた後も ip default-gateway で上流に出ようとする。',
      '上流のルータに、拠点の VLAN への戻りの経路を入れ忘れる。',
    ],
    ref: `<ul><li><code>show ip interface brief</code>、<code>show ip route</code></li>
<li>Cisco: Interface and Hardware Components Configuration Guide (Catalyst 9300) — Configuring Interface Characteristics（SVI）</li>
<li>Cisco: Catalyst 3750 Switch Software Configuration Guide — Configuring Interface Characteristics（SVI の line state、ルーティングの有効化）</li></ul>`,
  },
  'fw-rule-below-deny': {
    why: `<p>FW のポリシー（ASA の ACL）は上の行から照合し、最初に一致した行で許可か拒否かが決まります。行番号を付けずに <code>access-list</code> を追加すると末尾に入るので、すでに <code>deny ip any any</code> があると、その下のルールには一致しません。hitcnt（一致した回数）とログに出るハッシュ値で、どの行が通信を止めているかが分かります。</p>
<div class="calc">show access-list OUTSIDE_IN: line 3 deny ip any any log（hitcnt=88412、0x0ac38d55）
line 4 permit tcp any host 10.50.0.20 eq https（hitcnt=0）
%ASA-4-106023 ... by access-group "OUTSIDE_IN" [0x0ac38d55, 0x0] → line 3 で拒否
→ 末尾の行を消し、line 3 に入れ直す → hitcnt が増え、ログが Built inbound TCP connection に</div>`,
    qa: [
      `<b>設問1（hitcnt）</b> line 4、hitcnt=0 です。一度も一致していません。`,
      `<b>設問2（一致しない理由）</b> ログのハッシュ 0x0ac38d55 は line 3 の deny です。上の行で決まるので line 4 に届きません。`,
      `<b>設問3（修正）</b> <code>no access-list OUTSIDE_IN extended permit ...</code> で消し、<code>access-list OUTSIDE_IN line 3 extended permit ...</code> で入れ直します。`,
      `<b>設問4（確かめ方）</b> 作業前に行の並びを見て、入れる行番号を手順書に書き、作業後は hitcnt とログで確かめます。`,
    ],
    field: `<ol><li>ルールを足す前に <code>show access-list &lt;名前&gt;</code> で行の並びを見て、deny や同じ宛先を含む広いルールの位置を確かめます。</li>
<li>手順書には、入れるルールと行番号（<code>line N</code>）を書きます。</li>
<li>作業後は、利用者に試してもらいながら、追加した行の hitcnt が増えることと、ログに Built が出ることを確かめます。</li>
<li>ASA 8.3 以降は、NAT の前の公開アドレスではなく、サーバの実アドレスを ACL に書きます。</li></ol>`,
    pit: [
      '行番号を付けずに追加して、deny の下に入る。',
      'ルールを追加したことで作業を終え、hitcnt を見ない。',
      'ACL に公開アドレス（NAT の後）を書く（ASA 8.3 以降は実アドレス）。',
      'ログの 106023 を見て「FW の不具合」と考え、ハッシュ値で行を特定しない。',
    ],
    ref: `<ul><li><code>show access-list</code>（hitcnt とハッシュ値）、<code>show logging</code>（106023 / 302013）</li>
<li>Cisco Secure Firewall ASA Series Firewall CLI Configuration Guide（Access Control Lists）</li>
<li>Cisco: ASA packet-tracer コマンドリファレンス</li></ul>`,
  },
  'ospf-default-from-bgp': {
    why: `<p>IOS の OSPF は、<code>redistribute</code> で他のプロトコルの経路を外部経路（Type 5）として広告しますが、デフォルトルート（0.0.0.0/0）は再配布の対象に入れても広告しません。デフォルトルートを OSPF に流すのは <code>default-information originate</code> です。always を付けなければ、自分がデフォルトルートを持っている間だけ広告します。</p>
<div class="calc">EDGE-R1: show ip bgp summary → 203.0.113.1 PfxRcd 1、show ip route 0.0.0.0 → Known via "bgp 65001"
CORE1: show ip route 0.0.0.0 → % Network not in table（OSPF の隣接は FULL）
EDGE-R1 の router ospf 1: redistribute bgp 65001 subnets のみ
→ default-information originate → CORE1: O*E2 0.0.0.0/0 via 10.0.255.1</div>`,
    qa: [
      `<b>設問1（どこで切れているか）</b> EDGE-R1 は BGP でデフォルトルートを持ち、CORE1 は持っていません。隣接は FULL なので、広告していないのが原因です。`,
      `<b>設問2（再配布で流れない理由）</b> OSPF の redistribute はデフォルトルートを広告しません。default-information originate を使います。`,
      `<b>設問3（修正）</b> EDGE-R1 の router ospf 1 に default-information originate を入れ、CORE1 で O*E2 を確かめます。`,
      `<b>設問4（always）</b> always は自分がデフォルトを失っても広告するので、出口が 2 つあるときは付けません。`,
    ],
    field: `<ol><li>出口を切り替える作業では、出口のルータだけでなく、社内のコア（CORE1）の <code>show ip route 0.0.0.0</code> まで手順書の確認に入れます。</li>
<li>ISP からデフォルトルートだけを受けるときは、redistribute bgp は使わず default-information originate だけにします。</li>
<li>出口が 2 つのときは always を付けず、BGP のピアを片方止めて、社内のデフォルトルートの向きが変わることを試験します。</li></ol>`,
    pit: [
      'redistribute bgp を入れたので、デフォルトルートも流れると思う。',
      '出口のルータの経路表だけを見て、作業を終える。',
      '出口が 2 つなのに always を付け、ISP 側が切れた出口に社内の通信が向かう。',
      'ISP からフルルートを受けるようになったとき、redistribute bgp のまま社内に大量の経路を流す。',
    ],
    ref: `<ul><li><code>show ip route 0.0.0.0</code>、<code>show ip route ospf</code>、<code>show ip bgp summary</code></li>
<li>Cisco IOS IP Routing: Protocol-Independent Configuration Guide（Redistribution）</li>
<li>Cisco: Redistributing Routing Protocols（Document ID 8606）</li>
<li>RFC 2328 OSPF Version 2, 2.3 Use of external routing information</li></ul>`,
  },
  'os-upgrade-boot-system': {
    why: `<p>bundle モードの Catalyst は、<code>show boot</code> の BOOT variable に書かれたファイルで起動します。新しいイメージを flash: に転送しただけでは BOOT variable は変わらないので、再起動しても古い版で起動します。転送したファイルは MD5 をメーカーの値と照合し、boot system を新しいファイルだけにして保存してから再起動します。</p>
<div class="calc">show version: Version 17.06.04、System image file is "flash:cat9k_iosxe.17.06.04.SPA.bin"
dir flash: に 17.09.05 のファイルあり　verify /md5 → メーカーの値と一致
show boot: BOOT variable = flash:cat9k_iosxe.17.06.04.SPA.bin;
→ no boot system ... → boot system flash:cat9k_iosxe.17.09.05.SPA.bin → write memory → 再起動</div>`,
    qa: [
      `<b>設問1（今の版）</b> 17.6.4 です。Version の行と System image file の両方で確かめます。`,
      `<b>設問2（照合）</b> 一致です。転送したファイルは壊れていません。`,
      `<b>設問3（理由）</b> BOOT variable が古いファイルのままでした。`,
      `<b>設問4（修正）</b> 古い boot system を消し、新しいファイルを入れて保存し、show boot で確かめます。`,
      `<b>設問5（順番）</b> 片系ずつ。CORE2 が新しい版で元の状態に戻ったことを確かめてから CORE1 に進み、最後に台帳を更新します。`,
    ],
    field: `<ol><li>作業前: 今の版（show version）、flash: の空き、メーカーの推奨版と MD5、冗長の状態（HSRP・OSPF）を記録します。</li>
<li>転送後: <code>verify /md5</code> で照合し、<code>show boot</code> を新しいファイルだけにして保存します。</li>
<li>再起動後: show version の版、OSPF の隣接、HSRP の状態を作業前の記録と比べます。</li>
<li>切り戻し: 古いイメージを flash: に残しておき、boot system を戻して再起動する手順を手順書に書きます。</li>
<li>install モードの機器は <code>install add file ... activate commit</code> を使い、boot system は packages.conf のままにします。</li></ol>`,
    pit: [
      'ファイルを転送して再起動しただけで、版を確かめない。',
      'boot system に新しいファイルを足し、古い行を先に残す。',
      'MD5 を照合せずに再起動して、壊れたイメージで起動しない。',
      '冗長ペアの 2 台を同じ時間帯に再起動する。',
    ],
    ref: `<ul><li><code>show version</code>、<code>show boot</code>、<code>verify /md5</code>、<code>dir flash:</code></li>
<li>Cisco IOS XE Software Upgrade Guide（Install mode / Bundle mode）</li>
<li>Cisco: Release Notes for Cisco Catalyst 9400 Series Switches, IOS XE 17.12.x — Upgrading the Switch Software</li>
<li>Cisco Software Download: Suggested Release</li></ul>`,
  },
  'ledger-update-after-rma': {
    why: `<p>構成台帳は、機器ごとの機種・シリアル番号・OS の版・管理 IP・接続先を記録した表で、保守契約や障害の調査の元になります。故障機の交換（RMA）では、機種が同じでもシリアル番号は必ず変わり、OS の版は交換品に入っていた版になることがあります。交換の後は、実機の show の出力と台帳を照合して更新します。</p>
<div class="calc">show inventory: PID C9200L-24P-4G（一致）、SN JAE25120ABC（台帳 JAE24410K2C → 不一致）
show version: 17.6.4（台帳 17.9.5 → 不一致）
show ip interface brief: Vlan99 10.12.99.11（一致）　show cdp neighbors: Gig 1/0/28 → BR12-R1 Gig 0/0/1（一致）</div>`,
    qa: [
      `<b>設問1（照合）</b> 不一致はシリアル番号と OS の 2 つです。設定は戻っています。`,
      `<b>設問2（シリアル番号）</b> JAE25120ABC（show inventory の SN）です。`,
      `<b>設問3（台帳のほかに）</b> 保守契約のシリアル番号の切り替えと、OS をそろえる作業の計画です。`,
      `<b>設問4（手順の見直し）</b> 交換後の確認に、SN と OS の版の記録と連絡を入れます。`,
    ],
    field: `<ol><li>交換の手順書の確認項目に、<code>show inventory</code> の SN と <code>show version</code> の版を記録する欄を設けます。</li>
<li>台帳の担当は、作業記録の値と台帳を照合し、違う行を更新して版を上げます。</li>
<li>保守契約はシリアル番号で登録されていることが多いので、保守業者に切り替えを依頼します。</li>
<li>交換品の OS がほかの機器と違うときは、OS 更新の作業を計画します。</li></ol>`,
    pit: [
      '機種が同じなので、台帳の行を変えない。',
      '保守契約のシリアル番号を切り替えず、次の故障で保守を受けられない。',
      '「通信 OK」の作業記録だけで終わり、値を残さない。',
      '交換品の OS の版がほかとそろっていないことに気付かない。',
    ],
    ref: `<ul><li><code>show inventory</code>、<code>show version</code>、<code>show cdp neighbors</code></li>
<li>IPA 情報処理技術者試験 ネットワークスペシャリスト試験 シラバス Ver4.1（構成管理）</li></ul>`,
  },
  'span-source-direction': {
    why: `<p>SPAN は、送信元ポートのフレームを複製して宛先ポートに送る機能です。向きは送信元ポートから見て、rx は受信したフレーム、tx は送信するフレーム、both は両方です。サーバがつながるポートで rx だけを取ると、サーバが送ったフレームだけが映り、サーバ宛てのフレームは映りません。</p>
<div class="calc">show monitor session 1: Source Ports RX Only: Gi1/0/10、Destination Ports Gi1/0/48
キャプチャ: 送信元 10.1.30.10 のパケット（SYN-ACK・ACK・Server Hello）だけ
→ monitor session 1 source interface Gi1/0/10 both → 両方向が映る
SYN（0.000000）→ SYN-ACK（0.000300）= 0.3 ミリ秒</div>`,
    qa: [
      `<b>設問1（映っている向き）</b> SV1（10.1.30.10）が送ったパケットだけです。`,
      `<b>設問2（理由）</b> Source が RX Only で、Gi1/0/10 が受信したフレームだけを複製しています。`,
      `<b>設問3（修正）</b> <code>monitor session 1 source interface Gi1/0/10 both</code>（both は既定なので省略できる）。`,
      `<b>設問4（応答までの時間）</b> 0.3 ミリ秒です。接続の段階では遅れていません。`,
    ],
    field: `<ol><li>SPAN を設定したら、キャプチャを取る前に <code>show monitor session</code> で送信元・向き・宛先を確かめます。</li>
<li>取り始めたら、行きと戻りの両方のパケットが映っていることを最初に確かめます（SYN と SYN-ACK）。</li>
<li>宛先ポートは SPAN の間、通常の通信をしないので、解析用 PC 専用のポートにします。</li>
<li>調査が終わったら <code>no monitor session 1</code> で消し、作業記録に残します。</li></ol>`,
    pit: [
      'rx / tx の向きを、サーバから見た向きと取り違える。',
      '片方向しか映っていないキャプチャで、「応答がない」と判断する。',
      '宛先ポートにほかの機器をつないだまま SPAN を設定する。',
      '調査の後、SPAN を消し忘れる。',
    ],
    ref: `<ul><li><code>show monitor session</code></li>
<li>Cisco Catalyst Network Management Configuration Guide: Configuring SPAN and RSPAN</li>
<li>Wireshark User's Guide（Display Filters）</li>
<li>RFC 9293 Transmission Control Protocol (TCP)</li></ul>`,
  },
});
