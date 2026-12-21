// 解説: content/10-services-ext.js
NW.setDebriefs({
  'dhcp-dns-option-wrong': {
    why: `<p>PC は DHCP で IP アドレスと一緒に、デフォルトゲートウェイ（Option 3）や DNS サーバ（Option 6）を受け取ります。DHCP プールの dns-server が 10.0.0.35 になっていたので、PC は存在しない DNS サーバに問い合わせ続け、名前解決だけ失敗していました。IP 直指定で届くのは、経路や GW は正しいからです。</p>
<div class="calc">キャプチャ（フィルタ dhcp）  DHCP ACK  Option 6 Domain Name Server = 10.0.0.35
キャプチャ（フィルタ dns）   10.20.0.57 → 10.0.0.35  Standard query A portal.corp.local（2 秒おきに再送）
                            応答なし（No. の対になる response が 1 つもない）
                            途中の portal.corp.local.corp.local は DNS サフィックスを付けた再試行
作業ログ  no dns-server 10.0.0.53 10.0.0.54 → dns-server 10.0.0.35（53 と 35 の打ち間違い）</div>
<p>DHCP の設定を直しても、PC は次にリースを更新するまで古い DNS サーバを使い続けます。リース期間が 1 日なら、半分の 12 時間ごとに更新を試みるので、自然に直るまで最大半日程度かかります。</p>`,
    qa: [
      `<b>設問1（キャプチャで確認）</b> 正解は「10.0.0.35 に問い合わせているが応答が 1 つも返ってこない」です。No such name（NXDOMAIN）なら、DNS サーバは動いていて名前が無いという意味なので、応答パケットが見えます。問い合わせ自体はキャプチャに出ています。TTL 0 の応答も見えません。`,
      `<b>設問2（修正と確認）</b> <code>ip dhcp pool VLAN20</code> → <code>dns-server 10.0.0.53 10.0.0.54</code> に直し、PC で <code>ipconfig /renew</code> の後に nslookup します。作業ログから元は 2 台配っていたことが分かるので、冗長のため 2 台とも戻します。間違った 10.0.0.35 は、dns-server を入れ直すと置き換わります。`,
      `<b>設問3（影響範囲）</b> 正解は「リース更新ごとに VLAN20 の端末が順に誤った DNS を受け取った」「修正後もリースを更新しない端末は自動では直らない」「失敗結果がキャッシュに残ることがあるので flushdns も案内」の 3 つです。VLAN10 は別のプールで、正しい 10.0.0.53 を配っています。`,
    ],
    field: `<ol><li>「IP では届くが名前で届かない」ときは、<code>ipconfig /all</code> で DNS サーバのアドレスを見て、そのアドレスが正しいかを確認します。</li>
<li><code>nslookup 名前</code> で、どのサーバに聞いて何が返るか（タイムアウト / NXDOMAIN / 誤った IP）を確認します。</li>
<li>キャプチャでは DNS の問い合わせと応答の有無、応答の RCODE を見ます。DHCP の ACK を見ると、配られた値が分かります。</li>
<li>DHCP の設定を変えたら、リース時間から全端末に反映されるまでの時間を見積もり、急ぐ場合は利用者に <code>ipconfig /renew</code> を案内します。</li></ol>`,
    pit: [
      `DNS サーバ側を調べ始めて、端末に配られている値を確認しない。`,
      `DHCP を直しただけで「解決」と連絡し、端末側の反映待ちを説明しない。`,
      `dns-server を 1 台だけにして、DNS サーバの冗長を失う。`,
    ],
    ref: `<ul><li><code>ipconfig /all</code>、<code>ipconfig /renew</code>、<code>nslookup</code>、<code>show running-config | section ip dhcp pool</code>、<code>show ip dhcp binding</code></li>
<li>Wireshark フィルタ: <code>dhcp</code>、<code>dns</code>、<code>dns.flags.response==0</code>、<code>dns.flags.rcode!=0</code></li>
<li>RFC 2131（DHCP、T1 = リースの 50% で更新）、RFC 2132（Option 3 Router / Option 6 DNS）</li></ul>`,
  },

  'dot1x-radius-key': {
    why: `<p>802.1X では、スイッチ（オーセンティケータ）が端末の認証情報を RADIUS サーバに中継します。スイッチとサーバの間は共有鍵（shared secret）で保護されていて、サーバは受け取ったパケットの Message-Authenticator などを共有鍵で検証します。鍵が違うと検証に失敗し、サーバはパケットを黙って捨てます。</p>
<p>スイッチから見ると「応答が来ない」ので、タイムアウトを繰り返し、dead-criteria（5 秒で 3 回）を満たすとサーバを DEAD と判定します。パスワードが違う場合は Access-Reject が返るので、症状が違います。</p>
<div class="calc">鍵の不一致   スイッチ → Access-Request → サーバ「検証失敗」→ 破棄 → タイムアウト → DEAD
パスワード誤り スイッチ → Access-Request → サーバ → Access-Reject → %DOT1X-5-FAIL（サーバは UP のまま）
show aaa servers: Response accept 0 / reject 0、timeouts 1822 → 応答が 1 つも無い = 通信か鍵の問題</div>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「共有鍵が一致せず、サーバが破棄、スイッチは DEAD 判定」です。パスワードの一斉失効なら Reject が返り、サーバは UP のままです。dot1x がポートで無効なら認証自体が始まりません。RADIUS のポートが 1645 の旧番号なら、サーバのイベントログに Authenticator のエラーは出ません。`,
      `<b>設問2（修正と確認）</b> <code>radius server NPS02</code> → <code>key N3tw0rk!Key</code> で入れ直します（key 7 は暗号化表示なので、平文で入れ直すと正しい値になります）。<code>test aaa group radius ユーザ パスワード new-code</code> でスイッチ単体から試験し、<code>show authentication sessions</code> で Auth を確認します。端末側は再認証のタイミングまで待つか、<code>clear authentication sessions</code> で再認証させます。`,
      `<b>設問3（設計の改善）</b> 正解は「サーバを 2 台登録」「全台 DEAD 時の動作（critical VLAN など）を決める」「DEAD を監視アラートにする」の 3 つです。Port Security に戻すと、認証の仕組みそのものを捨てることになります。全台 DEAD 時に通すか止めるかは、セキュリティ要件と業務影響で決めます。`,
    ],
    field: `<ol><li>802.1X の申告では、まず Reject（認証情報の問題）か Timeout/DEAD（サーバとの通信・鍵の問題）かを分けます。<code>show aaa servers</code> の accept/reject/timeouts が手がかりです。</li>
<li><code>test aaa</code> でスイッチ単体から試験し、端末やサプリカントの問題と切り分けます。</li>
<li>サーバ側のログ（NPS のイベントログ、ISE の Live Logs）は、理由がそのまま書いてあることが多いので、早めにサーバ担当に確認します。</li>
<li>サーバ更改は、サーバ側のクライアント登録（スイッチの IP と鍵）とスイッチ側の設定を 1 台で試験してから全台に展開します。</li></ol>`,
    pit: [
      `鍵をコピー＆ペーストして、末尾の空白や全角文字が混ざる。`,
      `サーバ側に RADIUS クライアントとしてスイッチの IP を登録し忘れる（症状は鍵の不一致と同じく無応答）。`,
      `RADIUS サーバを 1 台だけ登録し、メンテナンスのたびに全員が認証できなくなる。`,
      `critical VLAN などの「全台 DEAD 時の動作」を決めずに導入する。`,
    ],
    ref: `<ul><li><code>show authentication sessions</code>、<code>show aaa servers</code>、<code>test aaa group radius</code>、<code>show logging | include RADIUS|DOT1X</code></li>
<li><code>radius server X</code> / <code>key</code>、<code>radius-server dead-criteria</code>、<code>authentication event server dead action authorize vlan X</code></li>
<li>RFC 2865（RADIUS）、RFC 3579（EAP over RADIUS、Message-Authenticator）、IEEE 802.1X</li></ul>`,
  },

  'ipsec-phase1-mismatch': {
    why: `<p>IKEv1 の IPsec は 2 段階で確立します。Phase 1（Main Mode）で暗号化・ハッシュ・認証方式・DH グループを合意して IKE SA を作り、その保護下で Phase 2（Quick Mode）で実際にデータを暗号化する IPsec SA を作ります。Phase 2 では「どの通信を暗号化するか（Proxy ID）」も両端で一致している必要があります。</p>
<div class="calc">Phase 1 の比較     拠点: AES256 / SHA256 / PSK / DH group 2   本社: ... / DH group 14
                   1 項目でも違えば「policy not acceptable」→ MM_NO_STATE
Phase 2 の Proxy ID 拠点 local 10.12.0.0/24  remote 10.0.0.0/8（0.255.255.255）
                   本社 local 10.0.0.0/16   remote 10.12.0.0/24
                   鏡像になっていない → invalid id info → Quick Mode 失敗
修正後             拠点 10.12.0.0/24 ⇔ 10.0.0.0/16、本社 10.0.0.0/16 ⇔ 10.12.0.0/24 → encaps/decaps が増える</div>`,
    qa: [
      `<b>設問1（Phase 1 の原因）</b> 正解は「DH グループが拠点 2・本社 14 で一致しない」です。MM_NO_STATE とログの「phase 1 SA policy not acceptable」は提案の不一致を示します。事前共有鍵の不一致なら提案は合意でき、MM_KEY_EXCH 付近で止まって別のエラーが出ます。回線断なら相手からの応答自体がありません。Phase 2 は Phase 1 ができるまで始まりません。`,
      `<b>設問2（Phase 1 の修正）</b> <code>crypto isakmp policy 10</code> → <code>group 14</code> を入れます。本社側は全拠点共通のテンプレートなので変えません（変えると他の拠点が落ちます）。<code>show crypto isakmp sa</code> で QM_IDLE（Phase 1 完了）になります。group 2（1024 bit）は現在は弱いとされ、使うべきではありません。`,
      `<b>設問3（Phase 2 の修正）</b> 暗号化対象 ACL VPN-HQ の宛先を 10.0.0.0/16（0.0.255.255）に直します。<code>no 10</code> で古い行を消して <code>20 permit ip 10.12.0.0 0.0.0.255 10.0.0.0 0.0.255.255</code> を入れます。古い行を残すと、/8 の方で一致して Proxy ID がずれたままになります。<code>show crypto ipsec sa</code> の encaps と decaps が両方増えれば、行きと戻りの両方が暗号化されています。`,
    ],
    field: `<ol><li>VPN が上がらないときは、まず Phase 1 か Phase 2 かを分けます（<code>show crypto isakmp sa</code> の state、<code>show crypto ipsec sa</code> の SA の有無）。</li>
<li>Phase 1: 両端の <code>show crypto isakmp policy</code> を並べ、暗号化・ハッシュ・認証・DH・ライフタイムを比べます。次に事前共有鍵、ピアアドレス、UDP 500/4500 の到達性。</li>
<li>Phase 2: 暗号化対象 ACL が鏡像か、transform-set が一致するか、PFS の有無が同じかを比べます。</li>
<li>確立後は <code>show crypto ipsec sa</code> の encaps/decaps を見ます。encaps だけ増えて decaps が 0 なら、相手側の戻りが暗号化されていません（相手の ACL や経路）。</li>
<li>協力会社に設定を任せる場合は、パラメータシートを渡し、投入後のコンフィグを突き合わせてから開通試験します。</li></ol>`,
    pit: [
      `本社側を拠点に合わせて変え、他拠点の VPN を落とす。`,
      `暗号化対象 ACL を「広めにしておけば安全」と考え、相手と一致しなくなる。`,
      `NAT の対象から VPN の通信を除外し忘れ、暗号化対象に一致しなくなる（NAT 課題を参照）。`,
      `ライフタイムの違いは多くの実装で短い方に合わせて確立するため、気付かないまま運用する（相互接続では揃えておく）。`,
    ],
    ref: `<ul><li><code>show crypto isakmp sa</code>、<code>show crypto ipsec sa</code>、<code>show crypto isakmp policy</code>、<code>debug crypto isakmp</code></li>
<li><code>crypto isakmp policy 10</code> / <code>group 14</code>、<code>crypto map</code>、<code>ip access-list extended</code></li>
<li>RFC 2409（IKEv1）、RFC 7296（IKEv2）、RFC 4301（IPsec アーキテクチャ）、RFC 3526（DH group 14 = 2048 bit MODP）</li></ul>`,
  },

  'qos-voice-policy': {
    why: `<p>回線の物理速度は 1G でも、契約帯域は 50M で、超えた分はキャリア側で捨てられます。ルータから見ると 1G の出口は空いているのでキューは溜まらず、QoS（優先制御）は働きません。キャリアの入口で、音声もバックアップも同じ割合で捨てられます。</p>
<p>そこで、ルータの出口で自分から 50M にシェーピングし、50M の中で LLQ（音声を最優先で送るキュー）を使います。キャリアに捨てられる前に、自分で優先順位をつけて並べ替える仕組みです。さらに、音声が EF のマークのままルータに届く必要があります。アクセススイッチで <code>mls qos</code> が有効なのに trust が無いと、DSCP は 0 に書き換えられ、ルータは音声を見分けられません。</p>
<div class="calc">修正前  voice 2M + bulk 80M = 82M → キャリアで 50M に制限（FIFO）
        捨てられる割合 = (82 − 50) ÷ 82 ≒ 39% → 音声も 39% ロス
修正後  50M にシェーピング → VOICE（EF）は LLQ 10M 以内なので全量送信、ロス 0%
        bulk は 50 − 2 = 48M を BUSINESS/default で分け、超過分はルータで捨てる
G.711 1 通話 ≒ 87 kbps（ヘッダ込み）→ LLQ 10M で約 100 通話分</div>`,
    qa: [
      `<b>設問1（現状を測る）</b> voice のロスは約 39% です。QoS が無いので、超過分は音声も含めて同じ割合で捨てられます。遅延も 100 ms 以上に増え、通話にはなりません。`,
      `<b>設問2（原因）</b> 正解は「WAN IF に service-policy が無い」「ACC-BR03 で DSCP を信頼していない」の 2 つです。policy-map の priority は 10000 kbps（10M）で設計どおりです。回線の物理速度は 1G です。回線交換工事で IF の設定を入れ直したときに service-policy が抜けたと考えられます。`,
      `<b>設問3（原因の特定 2 つ目）</b> 1 つ目の原因（WAN IF の service-policy 未適用、または ACC-BR03 の trust 漏れ）のもう一方です。<code>show mls qos interface</code> で trust が not trusted、<code>show policy-map interface</code> で何も出ない、の両方を確かめます。`,
      `<b>設問4（修正と再測定）</b> BR-RT03 の Gi0/0 に <code>service-policy output WAN-SHAPE</code>、ACC-BR03 の Gi0/5 と Gi0/24 に <code>mls qos trust dscp</code> を入れ、tgen run で voice のロスが 0% になることを確認します。片方だけでは直りません。シェーピングだけなら音声を見分けられず、trust だけならキャリアで捨てられます。`,
      `<b>設問5（試験の追加）</b> 正解は「voice を 15M にして、LLQ の上限 10M を超えた分が捨てられ、他クラスの帯域が守られることを確認」です。LLQ は輻輳時に上限を超えた分を捨て、他のクラスを飢えさせません。この上限は同時通話数の上限として運用に伝えます。`,
    ],
    field: `<ol><li>QoS は「マーキング（または信頼）→ 分類 → キューイング」が端から端まで揃っているかを、区間ごとに確認します。</li>
<li>契約帯域が物理速度より小さい回線（帯域保証型、ベストエフォートの上限付き）は、出口でシェーピングが必須です。</li>
<li>確認は <code>show policy-map interface</code> で各クラスの matched と drops を見ます。VOICE の matched が 0 なら、手前でマークが消えています。</li>
<li>トラフィックジェネレータで、音声相当と大容量のストリームを同時に流し、クラスごとのロス・遅延を測って効果を確認します。</li>
<li>回線工事や機器交換の手順書には、QoS 設定の再投入と確認を入れておきます。</li></ol>`,
    pit: [
      `物理速度 1G の IF に QoS ポリシーだけ付け、シェーピングしない。`,
      `スイッチで <code>mls qos</code> を有効にして trust を入れ忘れ、全部 DSCP 0 にする。`,
      `LLQ の帯域を大きく取りすぎ、他のクラスを圧迫する。`,
      `IF の帯域表示（bandwidth 50000）だけで、実際のシェーピングがされていると思い込む。`,
    ],
    ref: `<ul><li><code>show policy-map interface Gi0/0</code>、<code>show mls qos interface</code>、<code>show interfaces | include drops</code></li>
<li><code>shape average 50000000</code>、<code>priority 10000</code>、<code>bandwidth remaining percent</code>、<code>mls qos trust dscp</code></li>
<li>RFC 2474（DSCP）、RFC 3246（EF）、RFC 2597（AF）、RFC 4594（DiffServ のサービスクラス設計）</li></ul>`,
  },

  'wlan-channel-design': {
    why: `<p>無線 LAN は 1 つのチャネルを AP と端末で分け合う共有媒体で、同じチャネルの電波が届く範囲では同時に 1 台しか送信できません。そのため、隣の AP と重ならないチャネルを使うこと、AP 1 台に乗る端末数と帯域を見積もることが設計の中心になります。</p>
<div class="calc">2.4GHz: チャネル間隔 5MHz、1 チャネルの幅 約 20MHz → 重ならないのは 5 つ離れた 1 / 6 / 11
5GHz（日本）: W52 4ch + W53 4ch + W56 12ch = 20ch（20MHz 幅。144ch は 2019 年に追加され、対応機器のみ）
  40MHz 幅 → 10ch、80MHz 幅 → 5ch、160MHz 幅 → 2ch → 幅を広げると隣接 AP が同じチャネルになる
容量: 240 台 × 3 Mbps = 720 Mbps ÷ 150 Mbps/台 = 4.8 → 5 台（容量だけの下限）
面積: 1,200㎡ ÷ 1 台 100〜150㎡ ≒ 8〜12 台、1 台の同時接続 30 台程度とすると 240 ÷ 30 = 8 台 → 10 台前後</div>`,
    qa: [
      `<b>設問1（2.4GHz のチャネル）</b> 正解は 1 / 6 / 11 です。1 / 2 / 3 は重なって干渉します。日本では 13ch まで使えるので 1 / 7 / 13 も技術的には可能ですが、海外仕様の端末が 12・13ch を使えないことがあり、1 / 6 / 11 が一般的です。全部 6 だと同一チャネル干渉で全 AP が帯域を分け合うことになります。`,
      `<b>設問2（5GHz のチャネル幅）</b> 正解は「20 または 40MHz にしてチャネル数を確保する」です。160MHz は 1 台は速くなりますが、使えるチャネルが 2 つ程度になり、隣の AP と必ず重なります。DFS チャネル（W53/W56）はレーダー検知で一時停止することがありますが、チャネル数を確保するため一般に使います（停止に備え、近くに空港・気象レーダーがあるかを確認）。`,
      `<b>設問3（AP 台数）</b> 容量からの下限は 5 台です。これは容量だけの計算で、面積（壁・会議室）や AP 1 台あたりの接続数の上限を加えると 10 台前後になります。`,
      `<b>設問4（SSID の設計）</b> 正解は「SSID は最小限」「社員は 802.1X、ゲストは別 SSID・別 VLAN でインターネットのみ」「ゲストはクライアント分離」の 3 つです。SSID ごとにビーコン（100 ms 間隔、最も遅い速度で送信）が出るので、SSID を増やすと通信に使える時間が減ります。部署の分離は 802.1X の認証結果で VLAN を割り当てる方法で行います。`,
      `<b>設問5（設計のまとめ）</b> AP 台数（容量と面積の両方）、チャネルと出力、SSID と認証、ローミング（802.11r/k/v）、PoE（給電規格と容量）、サイトサーベイ（事前と事後）が入っていれば十分です。`,
    ],
    field: `<ol><li>要件を数字にします（同時接続数、1 台あたりの帯域、用途、面積と間取り）。</li>
<li>図面でシミュレーション（予測サーベイ）を行い、AP の配置と台数を決めます。目標値（例: RSSI −67 dBm 以上、SNR 25 dB 以上）を決めておきます。</li>
<li>チャネルと出力は、AP の自動調整（RRM）を使う場合も、DFS の動作や 2.4GHz の停止など方針を決めます。</li>
<li>スイッチ側は PoE 給電規格（802.3at 30W / 802.3bt）と給電容量の合計を確認します。</li>
<li>設置後に実測サーベイで目標値を満たすか確認し、会議室など混む場所は Web 会議を同時に流して試験します。</li></ol>`,
    pit: [
      `容量だけで AP 台数を決め、壁の多いエリアで電波が届かない。`,
      `AP の出力を最大にして、端末側の電波（出力が小さい）が AP に届かない「片通行」を作る。`,
      `SSID を部署ごとに作り、ビーコンだけで帯域を使い切る。`,
      `PoE の給電容量を確認せず、AP が増えたときに給電が足りなくなる。`,
    ],
    ref: `<ul><li>IEEE 802.11ax（Wi-Fi 6）/ 802.11be（Wi-Fi 7）、802.11r/k/v（ローミング）、WPA3-Enterprise</li>
<li>電波法の 5GHz 帯区分（W52/W53/W56、W53・W56 は DFS）、6GHz 帯（Wi-Fi 6E）</li>
<li>IEEE 802.3at / 802.3bt（PoE+ / PoE++）</li></ul>`,
  },

  'lb-healthcheck-design': {
    why: `<p>ロードバランサ（LB）は、利用者が接続する仮想 IP（VIP）で受けて、背後の複数サーバに振り分けます。設計の要点は、どのサーバが「サービスとして正常か」をどう判定するか（ヘルスチェック）、同じ利用者をどう同じサーバに送るか（セッション維持）、戻りのパケットが必ず LB を通るか（SNAT か経路設計）の 3 つです。</p>
<div class="calc">ヘルスチェックの深さ
  ICMP      OS が動いている
  TCP 443   Web サーバのプロセスが待ち受けている
  HTTPS /health → 200 + 本文 "OK"   アプリが DB まで含めて正常 ← 要件に合う
戻り経路
  SNAT あり  端末 → VIP → LB（送信元を LB に変換）→ サーバ → LB → 端末   必ず LB を通る
  SNAT なし  サーバの GW が LB でないと、サーバ → 端末へ直接戻り TCP が成立しない（非対称）</div>`,
    qa: [
      `<b>設問1（ヘルスチェック）</b> 正解は「ヘルスチェック用 URL を HTTPS で取得し、応答コードと内容を確認」です。ping や TCP 接続では、OS や Web サーバは生きていてアプリが DB に接続できない、という状態を検出できません。ヘルスチェックなしでは、落ちたサーバにも振り分け続けます。`,
      `<b>設問2（セッション維持）</b> 正解は「Cookie によるセッション維持」です。拠点からプロキシや NAT を経由すると、多数の利用者が同じ送信元 IP に見え、IP でのセッション維持では 1 台に偏ります。ラウンドロビンだけではログイン状態が保てません。HTTPS で Cookie を扱うには LB で TLS を終端する必要があります。`,
      `<b>設問3（SNAT と端末 IP）</b> 正解は「SNAT で戻り経路が保証される」「端末 IP は X-Forwarded-For で渡す」「SNAT しないなら戻りが LB を通る経路設計が必要」の 3 つです。SNAT しても HTTPS は使えます。`,
      `<b>設問4（メンテナンス）</b> 正解は「無効化（drain）で新規を止め、既存セッションが終わってから停止」です。いきなり止めると、そのサーバにいた利用者のログイン状態が消えます。ヘルスチェックを止めても振り分けは止まりません。`,
      `<b>設問5（設計のまとめ）</b> L7 ヘルスチェック、Cookie によるセッション維持（TLS 終端）、SNAT と X-Forwarded-For、証明書の配置と更新管理、LB 自体の冗長（2 台、セッション同期）、drain を使ったメンテナンス手順が入っていれば十分です。`,
    ],
    field: `<ol><li>アプリ担当と、ヘルスチェック URL の仕様（何を確認して何を返すか）、セッション維持の要否、タイムアウト値を決めます。</li>
<li>戻り経路の方式（SNAT か、サーバの GW を LB にするか）を最初に決めます。SNAT なら、サーバのログやアクセス制御が端末 IP を使っていないか確認します。</li>
<li>TLS を LB で終端する場合は、証明書の更新期限を監視対象に入れます。</li>
<li>試験では、サーバ 1 台のアプリ停止でそのサーバが外れること、drain 中に既存利用者が切れないこと、LB の切替でセッションが維持されることを確認します。</li></ol>`,
    pit: [
      `ヘルスチェックを TCP だけにして、アプリ異常のサーバに振り続ける。`,
      `送信元 IP のセッション維持で、NAT 配下の拠点全員が 1 台に偏る。`,
      `SNAT を入れたことで、サーバ側の IP 制限やログが LB のアドレスだけになる。`,
      `LB の証明書の期限切れで全サービスが止まる。`,
    ],
    ref: `<ul><li>振り分け方式: ラウンドロビン、最小接続数、重み付け</li>
<li>HTTP ヘッダ: X-Forwarded-For、Forwarded（RFC 7239）</li>
<li>RFC 8446（TLS 1.3）</li></ul>`,
  },
});
