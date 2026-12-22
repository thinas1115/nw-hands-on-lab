// 解説: content/05-services.js
NW.setDebriefs({
  'acl-guest-dns': {
    why: `<p>ACL は上の行から順にパケットと比べ、最初に一致した行の permit/deny で処理を終えます。後ろにもっと具体的な行があっても、そこまで評価されません。最後の行の後ろには、表示されない「deny ip any any」（暗黙の deny）があります。</p>
<div class="calc">GUEST-PC → 10.0.100.53 UDP/53 を GUEST-IN で評価
  10 deny ip 10.50.0.0/24 → 10.0.0.0/8      宛先 10.0.100.53 は 10.0.0.0/8 に含まれる → 一致 → deny で終了
  20 permit udp any → host 10.0.100.53 eq 53  評価されない（0 matches）
show access-lists のマッチ数: 10 行目 18234 / 20 行目 0 / 30 行目 99102
→ 「許可したつもりの行が 0」は、前の行で先に一致している合図</div>
<p>Web が見られない原因は、Web 通信そのもの（30 行目で許可）ではなく、その前の名前解決が 10 行目で落ちていることです。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「20 行目より前に 10 行目の社内宛て deny に一致する」です。DNS サーバ停止なら社内の他の端末も名前解決できません。ACL は <code>ip access-group GUEST-IN in</code> で inbound に正しく付いています。インターネット宛ては 30 行目の permit ip any any で許可されていて、暗黙の deny までは来ません（ping 93.184.215.14 も通ります）。`,
      `<b>設問2（修正）</b> <code>ip access-list extended GUEST-IN</code> の中で <code>5 permit udp 10.50.0.0 0.0.0.255 host 10.0.100.53 eq domain</code> を 10 行目より前に挿入し、役に立たない 20 行目は <code>no 20</code> で消します。シーケンス番号を付けずに書くと末尾（40 番）に追加され、やはり 10 行目の後ろになります。<code>no ip access-list extended GUEST-IN</code> で消して作り直すと、作り直すまでの間は「存在しない ACL」扱いで全通信が許可され、来客から社内に入れる状態になります。確認は nslookup の成功に加えて、社内ファイルサーバへの 445 や ping が引き続き遮断されていること、DNS サーバへの DNS 以外（RDP など）も遮断されていることまで見ます。`,
      `<b>設問3（レビュー観点）</b> 正解は「要件を試験パターン表（許可すべき通信・拒否すべき通信）にして、ACL を上から評価して突き合わせる」です。行数が少なくても順序の誤りは目視で見落とします。permit ip any any を最後に入れるのは、今回のように「社内は拒否、それ以外は許可」の要件でしか正しくありません。ログは事後に分かるだけで、事前の防止にはなりません。`,
    ],
    field: `<ol><li>ACL を作る前に、許可すべき通信と拒否すべき通信を表にします（送信元・宛先・プロトコル・ポート・期待結果）。例外（DNS 許可）を先に、包括的な拒否を後に並べます。</li>
<li>適用中の ACL の修正は、シーケンス番号での挿入・削除で行います。大きく変えるときは別名で新しい ACL を作り、<code>ip access-group</code> を付け替えます（付け替えは 1 コマンドで瞬時に切り替わります）。</li>
<li>適用後は試験パターン表の通りに端末から試験し、<code>show access-lists</code> のマッチ数が意図した行で増えているかを見ます。</li>
<li>DNS は UDP/53 に加えて TCP/53 も使います（応答が大きいとき、DNSSEC など）。許可するなら両方入れます。</li></ol>`,
    pit: [
      `シーケンス番号を付けずに行を追加し、末尾に入って効かない。`,
      `ACL を丸ごと消して作り直す。IOS では存在しない ACL を参照する IF は全許可になります（機種によっては全拒否）。`,
      `マッチ数 0 の行を「まだ通信が来ていないだけ」と思い込む。`,
      `nslookup だけ確認して、社内への遮断が保たれているかを確認しない。`,
    ],
    ref: `<ul><li><code>show access-lists GUEST-IN</code>、<code>show ip interface Vlan50</code>、<code>clear access-list counters</code></li>
<li><code>ip access-list extended GUEST-IN</code> → <code>5 permit ...</code> / <code>no 20</code>、<code>ip access-list resequence GUEST-IN 10 10</code></li>
<li>練習: <a href="#/drill/acl">ACL 評価ドリル</a></li></ul>`,
  },

  'acl-design-server': {
    why: `<p>サーバ保護 ACL は「許可する通信を具体的に書く → サーバセグメント宛ての残りを拒否 → それ以外（インターネット・他拠点）は許可」の 3 段で組み立てます。要件 6 で「サーバセグメント以外は制御対象外」なので、最後に permit が必要です。これが無いと暗黙の deny でインターネットまで止まります。</p>
<div class="calc">経理チーム 10.10.0.0〜10.10.0.63 = 64 アドレス = /26
  ワイルドカード = 255.255.255.255 − 255.255.255.192 = 0.0.0.63
  境界の確認: 10.10.0.63 → 一致（許可）、10.10.0.64 → 不一致（後ろの deny で拒否）
行の並び（一例）
  permit tcp 10.10.0.0 0.0.0.255 host 10.100.0.10 eq 80 / 443   要件1
  permit udp・tcp 10.10.0.0 0.0.0.255 host 10.100.0.53 eq 53   要件2
  permit tcp 10.10.0.0 0.0.0.63 host 10.100.0.20 eq 445          要件3
  permit icmp 10.10.0.0 0.0.0.255 10.100.0.0 0.0.0.255          要件4
  deny ip 10.10.0.0 0.0.0.255 10.100.0.0 0.0.0.255              要件5
  permit ip 10.10.0.0 0.0.0.255 any                             要件6</div>`,
    qa: [
      `<b>設問1（ACL の作成）</b> 自動試験 13 件は、境界値（10.10.0.63 と 64）、同じサーバの許可ポートと非許可ポート（Web の 443/80 と 22、DNS の 53 と 3389）、サーバセグメント外の通信を含めてあります。よくある NG は、経理範囲を 0.0.0.64 と書く（ワイルドカードは「ブロックサイズ − 1」）、TCP/53 の許可漏れ、最後の permit 漏れでインターネットまで止まる、の 3 つです。最後の行を <code>permit ip any any</code> ではなく送信元 10.10.0.0/24 に限定すると、送信元を偽ったパケットも落とせます。`,
      `<b>設問2（適用の注意）</b> 正解は「戻りパケットは Vlan10 の outbound を通るので、この inbound ACL では評価されない」です。IOS の ACL はステートレスで、セッションを覚えて戻りを自動許可する機能はありません。もしサーバ側 SVI の outbound に付ける設計なら、戻りはユーザ側から見た inbound なので関係しませんが、サーバ → ユーザの通信（例: サーバからの通知）は別途考える必要があります。適用する IF と方向で、評価されるパケットが変わります。`,
    ],
    field: `<ol><li>要件を通信マトリクス（送信元 / 宛先 / プロトコル / ポート / 許可・拒否）にします。</li>
<li>試験パターン表を作ります。境界値（範囲の端と 1 つ外）、許可ポートと非許可ポートの両方、対象外の通信を必ず入れます。</li>
<li>ACL を書いて、パターン表を上から机上で評価します（本ラボの自動試験と同じ作業）。</li>
<li>適用位置と方向を決めます。送信元に近い IF の inbound が基本です。</li>
<li>適用後、同じパターン表で実機試験し、<code>show access-lists</code> のマッチ数も記録します。</li></ol>`,
    pit: [
      `ワイルドカードをサブネットマスクで書く（0.0.0.192 など）。`,
      `DNS の TCP/53、ICMP の許可を忘れ、障害切り分けのときに困る。`,
      `最後の permit を忘れて、インターネットや他拠点への通信を止める。`,
      `ステートレスな ACL で戻りを考えずに outbound 側にも同じ ACL を付け、応答が落ちる。`,
    ],
    ref: `<ul><li><code>ip access-list extended</code>、<code>ip access-group X in</code>、<code>show access-lists</code></li>
<li>ポート名: www=80、443 は名前なし（https は機種による）、domain=53</li>
<li>練習: <a href="#/drill/acl">ACL 評価ドリル</a>、<a href="#/drill/wildcard">ワイルドカード計算</a></li></ul>`,
  },

  'nat-inside-missing': {
    why: `<p>IOS の NAT は、<code>ip nat inside</code> の IF で受信し、<code>ip nat outside</code> の IF から出ていくパケットだけを変換します。NAT 対象 ACL（NAT-SRC）に送信元が含まれていても、受信した IF が inside でなければ変換されません。</p>
<div class="calc">VLAN40 の PC 10.40.0.15 → 93.184.215.14:443
  受信 IF Gi0/1.40: ip nat inside なし → NAT 対象外 → 送信元 10.40.0.15 のまま ISP へ
  ISP はプライベートアドレスを破棄（戻りも来ない）
修正後  Gi0/1.40 inside → NAT-SRC 10.0.0.0/8 に一致 → 203.0.113.2:4101 に変換
show ip nat statistics: Inside interfaces に Gi0/1.40 が加わり、translations が増える</div>
<p>社内（他 VLAN）への通信は inside → inside なので、もともと NAT されません。だから「社内は通るのにインターネットだけ通らない」になります。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「Gi0/1.40 に ip nat inside が無い」です。NAT-SRC は 10.0.0.0/8 なので 10.40.0.0/24 も含まれます。outside は Gi0/0 に設定済みで、既存 VLAN は通っています。NAPT のポート枯渇なら既存 VLAN も影響を受け、<code>show ip nat statistics</code> のエラーやログに出ます。`,
      `<b>設問2（修正と確認）</b> <code>interface Gi0/1.40</code> → <code>ip nat inside</code> を入れます。<code>show ip nat translations</code> の Inside local に 10.40.0.x が現れ、Inside global が 203.0.113.2:ポート番号になっていれば変換されています。ルータから <code>ping 8.8.8.8 source Gi0/1.40</code> でも確認できます（送信元を inside の IF にすると NAT が効きます）。`,
    ],
    field: `<ol><li>インターネットに出られない申告では、まず <code>show ip nat statistics</code> で Inside/Outside の IF 一覧、NAT ルール、変換数を確認します。</li>
<li>次に該当端末のアドレスで <code>show ip nat translations | include 10.40.0.</code> を見て、変換エントリがあるか確認します。無ければ inside 指定か NAT 対象 ACL、あれば戻りや ISP 側を疑います。</li>
<li>VLAN 新設の手順書には付帯設定のチェックリスト（ip nat inside、ip helper-address、ACL、HSRP、監視登録）を入れます。</li></ol>`,
    pit: [
      `NAT 対象 ACL だけ見て「範囲に入っているから NAT されているはず」と判断する。`,
      `inside と outside を逆に付ける。`,
      `<code>debug ip nat</code> を本番で無条件に有効にする。変換数が多いと CPU を圧迫します（ACL で対象を絞る）。`,
    ],
    ref: `<ul><li><code>show ip nat statistics</code>、<code>show ip nat translations</code>、<code>clear ip nat translation *</code></li>
<li><code>ip nat inside</code> / <code>ip nat outside</code>、<code>ip nat inside source list NAT-SRC interface Gi0/0 overload</code></li>
<li>RFC 3022（NAPT）、RFC 1918（プライベートアドレス）、NAT の詳しい課題は Stage 5 の NAT 課題群</li></ul>`,
  },

  'dhcp-relay-missing': {
    why: `<p>DHCP の最初のメッセージ DISCOVER は、端末にまだ IP アドレスが無いので、送信元 0.0.0.0、宛先 255.255.255.255 のブロードキャストで送られます。ブロードキャストはルータ（L3 スイッチの SVI）を越えないので、別セグメントの DHCP01 には届きません。</p>
<p><code>ip helper-address</code>（DHCP リレー）を設定すると、SVI が DISCOVER を受け取り、DHCP サーバ宛てのユニキャストに作り直して転送します。このとき giaddr（Gateway IP Address）に受信した SVI のアドレス 10.1.30.1 を入れます。サーバは giaddr を見て、10.1.30.0/24 のスコープから払い出します。</p>
<div class="calc">PC-5F  0.0.0.0:68 → 255.255.255.255:67  DISCOVER（ブロードキャスト）
Vlan30 helper なし → ここで終わり → PC は 169.254.x.x（APIPA）
Vlan30 helper あり → 10.1.30.1 → 10.0.100.67:67（giaddr=10.1.30.1）
DHCP01 → 10.1.30.1 へ OFFER → SVI が PC へ転送
スコープ統計: 5F-USER InUse 0 → 41</div>`,
    qa: [
      `<b>設問1（原因の特定）</b> 正常な Vlan20 と Vlan30 の running-config を並べると、Vlan30 にだけ ip helper-address がありません。DHCP01 の統計で 10.1.30.0/24 のスコープに要求が来ていないことも裏付けになります。`,
      `<b>設問2（仕組みの理解）</b> 正解は「DISCOVER はブロードキャストでルータを越えない」です。DHCP は UDP（67/68）で、TCP ではありません。DHCP サーバは giaddr でスコープを選ぶので、別 VLAN からの要求を拒否するわけではありません。ARP は関係しません（端末はまだ IP を持っていません）。`,
      `<b>設問3（修正と確認）</b> Vlan30 に <code>ip helper-address 10.0.100.67</code> を追加し、PC-5F で <code>ipconfig /renew</code> を実行して 10.1.30.x が取れることを確認します。Vlan20 の設定と見比べれば、helper の有無の差がすぐ分かります。DHCP サーバを 2 台にしている場合は helper-address を 2 行入れます。`,
    ],
    field: `<ol><li>169.254.x.x は「DHCP の応答が来なかった」の意味です。L2（VLAN・トランク）、L3（helper、経路）、サーバ（スコープ）の順に見ます。</li>
<li>同じ構成で正常な VLAN（今回の Vlan20）と設定を並べて比べると早いです。</li>
<li>サーバ側では、スコープの存在・有効化に加えて、払い出し数（InUse）が増えているかを見ると、要求が届いているかが分かります。</li>
<li>途中に FW がある場合は UDP 67/68 の許可と、サーバ → giaddr の戻り経路を確認します。</li></ol>`,
    pit: [
      `サーバのスコープだけ確認して「サーバ側は問題ない」で止まる。`,
      `helper-address をクライアント側ではなくサーバ側の SVI に設定する。`,
      `DHCP Snooping を有効にしている環境で、trust ポートの設定や option 82 の扱いでリレーが落ちる。`,
      `helper-address は DHCP 以外の UDP ブロードキャスト（TFTP、DNS、NetBIOS など既定 8 種）も転送することを忘れる。不要なら <code>no ip forward-protocol udp X</code> で止めます。`,
    ],
    ref: `<ul><li><code>show running-config interface Vlan30</code>、<code>show ip dhcp relay statistics</code>（機種による）、<code>debug ip dhcp server packet</code></li>
<li><code>ip helper-address 10.0.100.67</code></li>
<li>Windows: <code>ipconfig /renew</code>、<code>Get-DhcpServerv4ScopeStatistics</code></li>
<li>RFC 2131（DHCP）、RFC 1542（リレーと giaddr）</li></ul>`,
  },

  'dns-stale-cache': {
    why: `<p>DNS の応答には TTL（キャッシュしてよい秒数）が付いていて、端末の OS（Windows の DNS Client サービス）は TTL の間、結果をキャッシュします。ブラウザや ping などのアプリは OS のキャッシュを使うので、DNS サーバのレコードを変えても、TTL が切れるまでは古い IP に接続し続けます。</p>
<p>nslookup は OS のキャッシュを使わず、直接 DNS サーバに問い合わせる診断ツールです。そのため nslookup では新しい IP、ping では古い IP という結果になります。</p>
<div class="calc">ipconfig /displaydns の Time To Live: 61234 秒
  61234 ÷ 3600 ≒ 17 時間 → あと約 17 時間は旧 IP 10.0.100.30 を使い続ける
元の TTL が 86400（1 日）なら、移行の 1 日以上前に TTL を 300 に下げておけば
  移行時点で各端末のキャッシュは最大 300 秒 → 最大 5 分で新 IP に切り替わる</div>`,
    qa: [
      `<b>設問1（なぜ結果が違うのか）</b> 正解は「nslookup は OS のキャッシュを使わず直接問い合わせ、ping は OS のキャッシュを使う」です。DNS サーバは同じ 10.0.100.53 です（ipconfig /all で確認できます）。ping も hosts ファイルの次に DNS（キャッシュ）を使います。DNS サーバのレコードは正しく更新されています。`,
      `<b>設問2（キャッシュの残り時間）</b> 61234 秒（約 17 時間）です。<code>ipconfig /displaydns</code> の Time To Live は残り秒数で、時間とともに減っていきます。`,
      `<b>設問3（応急処置）</b> <code>ipconfig /flushdns</code> でキャッシュを消すと、次の ping で DNS サーバに問い合わせ直して新 IP になります。台数が多いときは、旧 IP を新サーバにも一時的に付ける、旧サーバ側でリダイレクトする、などで移行期間を吸収します。`,
      `<b>設問4（移行計画の改善）</b> 正解は「現在の TTL 以上前に TTL を短くし、移行後に戻す」です。当日 TTL を下げても、すでに長い TTL でキャッシュされた分は消えません。TTL を 0 にするとキャッシュされず DNS サーバの負荷が上がり、機器によっては 0 を正しく扱いません。hosts 配布は後で必ず消し忘れが出ます。`,
    ],
    field: `<ol><li>まず IP アドレス直指定で到達できるかを確認し、ネットワークの問題か名前解決の問題かを分けます。</li>
<li>名前解決は、アプリと同じ経路の方法（ping の表示 IP、<code>Resolve-DnsName</code>、<code>ipconfig /displaydns</code>）で確認します。nslookup は DNS サーバの応答確認用です。</li>
<li>hosts ファイル、DNS サフィックス、ブラウザ自身の DNS キャッシュ、プロキシ（PAC）の影響も確認します。</li>
<li>IP 変更を伴う移行計画には「TTL 短縮（現在の TTL 以上前）→ 移行 → 確認後 TTL を戻す」を入れます。</li></ol>`,
    pit: [
      `nslookup の結果だけで「名前解決は正常」と判断する。`,
      `移行当日に TTL を下げて安心する。`,
      `ブラウザ（Chrome など）が独自に DNS キャッシュを持つことを忘れる（chrome://net-internals/#dns）。`,
      `DNS サーバ側のキャッシュ（フォワーダ・キャッシュサーバ）にも古いレコードが残ることを忘れる。`,
    ],
    ref: `<ul><li><code>nslookup</code>、<code>Resolve-DnsName</code>、<code>ipconfig /displaydns</code>、<code>ipconfig /flushdns</code>、Linux は <code>dig</code>、<code>resolvectl flush-caches</code></li>
<li>RFC 1034 / 1035（DNS、TTL）、RFC 2308（ネガティブキャッシュ）</li></ul>`,
  },
});
