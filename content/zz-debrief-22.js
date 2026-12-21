// 解説: content/22-lv1-gap-2.js（スキルツリー Lv1 で課題がなかった段）
NW.setDebriefs({
  'layer-headers-router': {
    why: `<p>送信側は、データに TCP（L4）、IPv4（L3）、Ethernet（L2）のヘッダを順に付けて送ります（カプセル化）。Ethernet のヘッダは同じネットワークの中で次の機器に届けるためのもので、ルータを通るたびに付け直されます。IPv4 のヘッダは最後の宛先まで同じで、ルータは TTL を 1 減らすだけです。</p>
<div class="calc">A（PC-21 の NIC）: 送信元 MAC 3c:52:82:61:0a:15（PC-21）→ 宛先 MAC 00:1e:7a:21:00:01（BR-R1 Gi0/0）、10.20.1.21 → 10.0.20.10、TTL 128、TCP 51522 → 80
B（BR-R1 Gi0/1）: 送信元 MAC 00:1e:7a:21:00:02（BR-R1 Gi0/1）→ 宛先 MAC 00:1e:7a:10:00:02（HQ-R1）、10.20.1.21 → 10.0.20.10、TTL 127、TCP 51522 → 80
変わる: 送信元 MAC・宛先 MAC・TTL　　変わらない: 送信元 IP・宛先 IP・ポート番号</div>`,
    qa: [
      `<b>設問1（書き換わるヘッダ）</b> 送信元 MAC、宛先 MAC、TTL の 3 つです。IP アドレスとポート番号は変わりません。`,
      `<b>設問2（A の宛先 MAC）</b> PC-21 のデフォルトゲートウェイである BR-R1 Gi0/0 の MAC です。宛先が別のネットワークのとき、端末はゲートウェイの MAC を ARP で調べて宛先にします。`,
      `<b>設問3（受信側の順）</b> Ethernet の Type（0x0800）→ IPv4 の Protocol（6）→ TCP の宛先ポート（80）の順に見て、渡す先を決めます。`,
      `<b>設問4（層の順の切り分け）</b> ping が通れば L1〜L3 は動いています。次は L4 で、TCP 80 に接続できるかを確かめます。`,
    ],
    field: `<ol><li>層の順に見る: リンク（L1）→ 同じネットワークの機器との通信・ARP（L2）→ 経路・ping（L3）→ ポートへの接続（L4）→ アプリケーションの応答（L7）。</li>
<li>キャプチャでは、パケットの詳細ツリーの上から Ethernet II・Internet Protocol・TCP の順に開きます。上が外側のヘッダです。</li>
<li>ルータの前後で比べるときは、IP アドレスとポートで同じ通信を見つけ、MAC と TTL の違いを確かめます。</li></ol>`,
    pit: [
      'ルータを越えても MAC アドレスが変わらないと思い、遠くの機器の MAC を探す。',
      '宛先 MAC がゲートウェイなのを見て、宛先を間違えて送っていると判断する。',
      'ping が通らないときに、ケーブルから順に調べずアプリケーションの設定から見る。',
    ],
    ref: `<ul><li>Wireshark の表示フィルタ <code>eth.addr</code>・<code>ip.addr</code>・<code>tcp.port</code></li>
<li><code>arp -a</code>（Windows）、<code>show arp</code>・<code>show interfaces</code>（IOS）</li>
<li>RFC 791（IPv4、TTL）、RFC 894（Ethernet 上の IP）</li></ul>`,
  },
  'duplex-status-read': {
    why: `<p>オートネゴシエーションは、両端が対応する速度と Duplex を伝え合い、共通の最も高い組み合わせを選ぶ仕組みです（IEEE 802.3 Clause 28）。片方を固定にすると、その機器はネゴシエーションの情報を送りません。auto の側は信号から速度だけを判定し、Duplex は半二重を選びます。これで全二重と半二重がつながると、リンクは up して ping も通りますが、通信量が増えると衝突と再送で遅くなります。</p>
<div class="calc">show interfaces status: Gi1/0/10 a-half a-100（a- はオートネゴシエーションで決まった値）
プリンタ: 100Mbps / 全二重 固定　スイッチ: speed auto / duplex auto
スイッチ（半二重）: late collision 3170、collisions 9512 → 相手の送信を衝突と判定
プリンタ（全二重）: 途中で止まったフレームを受けて CRC エラー・ラントが増える</div>`,
    qa: [
      `<b>設問1（status）</b> Duplex は a-half、Speed は a-100 です。ほかのポートは a-full / a-1000 です。`,
      `<b>設問2（a-）</b> オートネゴシエーションで決まった値です。固定にしたポートは a- なしで表示されます。`,
      `<b>設問3（カウンタ）</b> 半二重のスイッチ側で late collision が増え、受信のエラーは 0 です。リンクは up しています。`,
      `<b>設問4（報告）</b> 値とカウンタを添えて、両端の方式をそろえる必要があることを報告します。どちらにそろえるかは手順書・担当者が決めます。`,
    ],
    field: `<ol><li><code>show interfaces status</code> で、Duplex と Speed が周りのポートと違わないかを見ます。</li>
<li><code>show interfaces Gi1/0/10</code> の <code>Half-duplex, 100Mb/s</code> の行と、<code>collisions</code>・<code>late collision</code>・<code>CRC</code> の値を見ます。</li>
<li>両端の設定を確かめます（スイッチは <code>show running-config interface</code>、相手は機器の設定画面や作業メモ）。</li>
<li>直すときは両端 auto（一般的）か両端固定で同じ値にします。片側だけ固定にはしません。</li></ol>`,
    pit: [
      'ping が通るので、Duplex の不一致を見逃す。',
      'CRC だけを見てケーブル不良と判断し、対向の late collision を見ない。',
      'スイッチ側だけ auto に戻して直ったと思う（相手が固定のままなら同じ結果）。',
    ],
    ref: `<ul><li><code>show interfaces status</code>、<code>show interfaces &lt;IF&gt;</code>、<code>show interfaces &lt;IF&gt; counters errors</code></li>
<li>IEEE 802.3 Clause 28（Auto-Negotiation）</li>
<li>Cisco: Troubleshoot Cisco Catalyst Switches to NIC Compatibility Issues</li></ul>`,
  },
  'dot1x-status-read': {
    why: `<p>802.1X は、ポートにつないだ端末を RADIUS サーバで認証し、成功するまで通常の通信を通さない仕組みです。認証前のポートは Unauthorized で、DHCP も通らないので端末はアドレスを受け取れません。認証に失敗したときは、サーバが拒否した（reject）のか、サーバが応答しない（timeout）のかで、疑う場所が変わります。</p>
<div class="calc">show interfaces Gi1/0/7 status: connected（ケーブル・リンクは正常）
show access-session interface Gi1/0/7 details: Status Unauthorized、dot1x Authc Failed
show aaa servers: RAD1 State UP、timeouts 0、reject 18（サーバは応答して拒否している）
ほかの席: Auth → スイッチと RAD1 の設定・経路は正常
→ 新しい PC の証明書・アカウント・802.1X の設定を疑い、RAD1 の認証ログで理由を確かめる</div>`,
    qa: [
      `<b>設問1（Status）</b> Unauthorized です。認証の EAPOL 以外は通りません。`,
      `<b>設問2（事実）</b> リンクは up、RAD1 は UP で timeouts 0、reject あり、dot1x は Authc Failed です。RAD1 は止まっていません。`,
      `<b>設問3（疑う場所）</b> ほかの PC は認証されているので、新しい PC 側（証明書・アカウント・サプリカントの設定）を疑います。`,
      `<b>設問4（対応）</b> ポート、MAC、時刻、状態を添えて RADIUS の担当者に認証ログの確認を依頼します。認証を外したり、RAD1 を再起動したりはしません。`,
    ],
    field: `<ol><li>リンク: <code>show interfaces &lt;IF&gt; status</code> が connected か。</li>
<li>認証の状態: <code>show access-session interface &lt;IF&gt; details</code> の Status と Method status list。</li>
<li>サーバとの通信: <code>show aaa servers</code> の State（UP / DEAD）、timeouts、reject。</li>
<li>拒否なら端末側か RADIUS のポリシー、タイムアウトなら経路か共有鍵、と分けて担当者に上げます。</li></ol>`,
    pit: [
      'ケーブルやポートの故障を疑い、ポートを shutdown / no shutdown する。',
      '急ぐあまり、ポートの 802.1X を外して認証なしで使わせる。',
      'reject と timeout を区別せずに「RADIUS の障害」として上げる。',
    ],
    ref: `<ul><li><code>show access-session</code>、<code>show access-session interface &lt;IF&gt; details</code>、<code>show aaa servers</code></li>
<li>IEEE 802.1X-2020、RFC 2865（RADIUS）、RFC 3579（RADIUS と EAP）</li>
<li>Cisco IEEE 802.1X Port-Based Authentication Configuration Guide（Catalyst）</li></ul>`,
  },
  'lag-summary-read': {
    why: `<p>LAG（EtherChannel）は、複数の物理リンクを 1 本の論理リンク（Port-channel）として使う仕組みです。メンバが 1 本でも残れば論理リンクは続くので、1 本が切れても利用者からは問い合わせが来ません。ただし帯域は減り、残りが切れると通信が止まるので、冗長性が失われた状態として報告します。</p>
<div class="calc">show etherchannel summary: Po1(SU)　Gi1/1/1(P)　Gi1/1/2(D)
S = Layer2、U = in use、P = bundled in port-channel、D = down
show interfaces Po1 | include BW: 1000000 Kbit/sec（2 本なら 2000000）
show interfaces Gi1/1/2 status: notconnect（1000BaseLX SFP）→ 物理リンクの問題</div>`,
    qa: [
      `<b>設問1（フラグ）</b> Po1 = SU、Gi1/1/1 = P、Gi1/1/2 = D です。D は物理リンクの down で、LACP の条件不一致の s・I とは違います。`,
      `<b>設問2（影響）</b> Gi1/1/1 で通信は続いていて、帯域は 1 本分です。Gi1/1/1 も切れると 3F は通信できなくなります。`,
      `<b>設問3（報告）</b> 時刻、IF、今の状態、確認が必要な場所（対向・SFP の受信レベル・ケーブル）を報告します。Po1 を張り直すと残りの通信も止まります。`,
    ],
    field: `<ol><li><code>show etherchannel summary</code> で Po とメンバの括弧の中を見ます。</li>
<li>D なら物理リンク: <code>show interfaces &lt;IF&gt; status</code>、ログ、光なら <code>show interfaces &lt;IF&gt; transceiver</code> の受信レベル。</li>
<li>s・I なら設定や LACP の問題: メンバの設定の違い、対向のモードを確かめます（Lv2）。</li>
<li>報告: 何本中何本で動いているか、帯域、残りが切れたときの影響。</li></ol>`,
    pit: [
      '利用者に影響がないので、報告せずに翌日に回す。',
      'Po1 を shutdown / no shutdown して、残っているメンバの通信まで止める。',
      'D（物理リンクの down）と s（suspended）を区別せずに、LACP の設定を変える。',
    ],
    ref: `<ul><li><code>show etherchannel summary</code>、<code>show interfaces Po1</code>、<code>show interfaces &lt;IF&gt; status</code></li>
<li>IEEE 802.1AX（Link Aggregation）</li>
<li>Cisco Catalyst EtherChannel Configuration Guide</li></ul>`,
  },
  'acl-hit-direction-read': {
    why: `<p>ACL は、インターフェイスに付けた方向（in / out）でパケットを照合し、上の行から順に見て最初に一致した行の permit / deny で決めます。どの行にも一致しないパケットは、表示されない最後の行（暗黙の deny）で破棄されます。各行の matches は一致したパケットの数なので、試す前と後で増えた行が、その通信を止めている行です。</p>
<div class="calc">show ip interface Vlan20: Outgoing access list is TO-SRV（Vlan20 から送り出すときに照合）
PC-15 → 10.1.20.30 TCP 443:
  行 10 permit tcp 10.1.10.0/24 → host 10.1.20.20 eq 443 … 宛先が違うので一致しない
  行 20 permit udp any → host 10.1.20.53 eq domain … 一致しない
  行 30 deny ip 10.1.10.0/24 → 10.1.20.0/24 … 一致 → 破棄（matches が増える）</div>`,
    qa: [
      `<b>設問1（場所と方向）</b> Vlan20 の out に TO-SRV です。サーバ VLAN に送り出すパケットを照合します。`,
      `<b>設問2（一致した行）</b> 行 30 です。Test-NetConnection の前後で matches が増えます。`,
      `<b>設問3（暗黙の deny）</b> どの行の matches も増えません。暗黙の deny は表示されません。`,
      `<b>設問4（報告）</b> 機器・IF・方向・ACL 名・一致した行と確かめ方を報告します。ACL は自分で変えず、申請して変更してもらいます。`,
    ],
    field: `<ol><li>経路上の L3 の機器で、<code>show ip interface &lt;IF&gt; | include access list</code> を見て、ACL の付いた IF と方向を確かめます。</li>
<li><code>show ip access-lists &lt;名前&gt;</code> の matches を記録し、端末から試し、もう一度見て増えた行を探します。</li>
<li>どの行も増えないときは、暗黙の deny か、別の機器・別の方向の ACL を疑います。</li></ol>`,
    pit: [
      'in と out を逆に読み、送信元と宛先を取り違える。',
      'matches の多い行を原因と思う（前から数えている値なので、増えた行を見る）。',
      'deny の行を消して直そうとし、ほかのサーバへの通信まで許可する。',
    ],
    ref: `<ul><li><code>show ip access-lists</code>、<code>show ip interface &lt;IF&gt;</code>、<code>Test-NetConnection &lt;IP&gt; -Port &lt;番号&gt;</code></li>
<li>Cisco IOS Security Configuration Guide: IP Access Lists</li></ul>`,
  },
  'wlan-client-triage': {
    why: `<p>無線 LAN の端末は、SSID の電波を見つける → AP にアソシエーションする → 認証（802.1X や PSK）と鍵の確立 → DHCP で IP アドレスを受け取る、の順で通信できるようになります。「つながらない」の一報でも、どの段で止まっているかで、疑う場所と連絡先が変わります。</p>
<div class="calc">PC-W01: State disconnected、show networks に CORP-WLAN なし → 電波・SSID（AP の範囲外）
PC-W02: SSID CORP-WLAN、Signal 84%、State authenticating → 802.1X の認証（古いパスワード）
PC-W03: State connected、IPv4 169.254.88.17（APIPA）→ DHCP・VLAN</div>`,
    qa: [
      `<b>設問1（止まっている段）</b> PC-W01 = A（電波・SSID）、PC-W02 = B（認証）、PC-W03 = C（IP の学習）です。`,
      `<b>設問2（PC-W02）</b> 保存したプロファイルの古いパスワードで認証を繰り返して拒否されている可能性が高いです。RADIUS の認証ログで確かめます。`,
      `<b>設問3（連絡先）</b> 電波は無線の担当（AP の配置）、認証は RADIUS、IP は DHCP と VLAN です。全 AP の再起動はしません。`,
    ],
    field: `<ol><li>利用者に、SSID・場所（近くの AP）・時刻・端末を聞きます。</li>
<li>端末で <code>netsh wlan show interfaces</code> の State・SSID・Signal、<code>netsh wlan show networks</code> の SSID の一覧を見ます。</li>
<li><code>ipconfig</code> で 169.254.x.x なら DHCP の応答を受け取れていません。</li>
<li>止まった段で連絡先を決め、MAC・時刻・場所を添えて上げます。WLC では端末の MAC で状態（Run か、認証・IP の学習で止まっているか）を確かめます。</li></ol>`,
    pit: [
      'どの段で止まっているかを確かめずに、AP の再起動から始める。',
      'Signal が高いので問題ないと判断し、認証の段を見落とす。',
      '169.254.x.x を見て、無線の電波の問題と判断する。',
    ],
    ref: `<ul><li><code>netsh wlan show interfaces</code>、<code>netsh wlan show networks</code>、<code>ipconfig</code>（Windows）</li>
<li>IEEE 802.11、IEEE 802.1X、RFC 3927（169.254.0.0/16）</li>
<li>Cisco Catalyst 9800 の <code>show wireless client summary</code></li></ul>`,
  },
});
