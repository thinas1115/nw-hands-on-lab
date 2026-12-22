// 解説: content/21-lv1-gap.js（スキルツリー Lv1 の空の節を埋めた課題）
NW.setDebriefs({
  'cli-console-first-check': {
    why: `<p>管理 IP のない機器には、ネットワーク経由（SSH）では入れません。コンソールポートは IP を使わずに直接つなぐ口なので、初期設定や管理 IP が使えないときの入口になります。入ったあとは、プロンプトの末尾でモードを確かめ、show で状態を読み、設定を変えたら保存します。</p>
<div class="calc">コンソール: 9600 bps・8 ビット・パリティなし・ストップ 1・フロー制御なし（Catalyst 9300 の既定）
SW-OSK-01&gt;   ユーザ EXEC → enable → SW-OSK-01#   特権 EXEC → configure terminal → SW-OSK-01(config)#
Gi1/0/5: Status connected（リンク up）、Vlan 10（アクセスポート）
設定 → running-config（すぐ反映、再起動で消える）→ copy running-config startup-config で保存</div>`,
    qa: [
      `<b>設問1（通信設定）</b> 9600 bps・8 ビット・パリティなし・ストップ 1 ビット・フロー制御なしです。速度が違うと文字化けするか何も出ないので、まず速度を疑います。`,
      `<b>設問2（モード）</b> <code>enable</code> です。<code>&gt;</code> のユーザ EXEC では見られる情報が限られ、設定もできません。`,
      `<b>設問3（エラー）</b> <code>inclde</code> の綴りが誤りです。<code>^</code> は機器が解釈できなくなった文字を指します。<code>interface</code> や <code>Gi1/0/5</code> のような省略は、ほかの語と区別できる範囲で受け付けられます。`,
      `<b>設問4（状態の記録）</b> connected / 10 です。| include は語を含む行だけを出すので、列の見出しは | なしの出力で確かめます。`,
      `<b>設問5（description と保存）</b> interface の下で <code>description OSK-PC-05</code> を入れ、<code>copy running-config startup-config</code> で保存します。保存しないと再起動で消えます。`,
    ],
    field: `<ol><li>接続前: コンソールケーブル（USB またはロールオーバー）と、ターミナルソフトの COM ポート・速度を確かめます。</li>
<li>接続: Enter を押してプロンプトが出るかを見ます。出なければ速度とポートを見直します。</li>
<li>作業ログ: ターミナルソフトのログ保存を有効にしてから作業します。報告と切り戻しの根拠になります。</li>
<li>確認: 変更の前後で同じ show を取り、違いが手順書の変更だけであることを見ます。</li>
<li>保存: 変更後に保存し、<code>show running-config</code> で反映を確かめます。</li></ol>`,
    pit: [
      'コンソールの速度を 115200 などにして、何も表示されないのを機器の故障と判断する。',
      '<code>&gt;</code> のままで設定しようとして、コマンドが通らない。',
      '設定を保存せずに作業を終え、再起動（停電・保守）で設定が消える。',
      '| include の結果だけを記録して、どの列の値かを取り違える。',
    ],
    ref: `<ul><li><code>enable</code>、<code>configure terminal</code>、<code>show interfaces status | include &lt;語&gt;</code>、<code>show running-config interface &lt;IF&gt;</code>、<code>copy running-config startup-config</code></li>
<li>Cisco Catalyst 9300 Series Switches Hardware Installation Guide（コンソールの既定）、Command Reference「Using the Command-Line Interface」</li></ul>`,
  },
  'cdp-diagram-check': {
    why: `<p>CDP（Cisco Discovery Protocol）は、隣り合う機器どうしが自分の機器名・ポート・機種を送り合うプロトコルです。<code>show cdp neighbors</code> を見れば、ケーブルを目で追わなくても、自分のどのポートが相手のどの機器のどのポートにつながっているかが分かります。作業前に構成図と照合すれば、図の誤りや配線の誤りで別のケーブルを抜く事故を防げます。</p>
<div class="calc">構成図: Gi1/0/48 ⇔ DS1 Gi1/0/12、Gi1/0/47 ⇔ DS2 Gi1/0/12
CDP   : Gi1/0/48 ⇔ DS1 Gig 1/0/12（一致）、Gi1/0/47 ⇔ DS2 Gig 1/0/11（不一致）
→ 手順書どおり作業を止めて報告（どちらが正しいかは設定・台帳を持つ人が判断）
LLDP: Catalyst では既定で無効（lldp run で有効）。CDP は既定で有効</div>`,
    qa: [
      `<b>設問1（接続先の記録）</b> Gi1/0/48 → DS1 Gi1/0/12、Gi1/0/47 → DS2 Gi1/0/11 です。Local Intrfce が自分、Device ID と Port ID が相手です。`,
      `<b>設問2（違い）</b> Gi1/0/47 の相手のポートが Gi1/0/11 で、構成図の Gi1/0/12 と違います。`,
      `<b>設問3（対応）</b> 作業を止めて、CDP の出力を添えて報告します。自分の判断で挿し替えると、DS2 側のポートの設定の違いで通信が止まるおそれがあります。`,
      `<b>設問4（LLDP）</b> Catalyst では LLDP は既定で無効で、<code>lldp run</code> で有効にします。他社の機器との接続では両側で LLDP を使います。`,
    ],
    field: `<ol><li>作業前: 作業対象のポートについて、<code>show cdp neighbors</code> の出力を保存します。</li>
<li>照合: 構成図の「自ポート・相手機器・相手ポート」と 1 行ずつ比べます。</li>
<li>不一致: 作業を止め、出力を添えて依頼元に報告します。構成図と台帳の修正は担当者が行います。</li>
<li>他社の機器: <code>show lldp neighbors</code> を見ます。表示されなければ、両側で LLDP が有効かを確かめます。</li>
<li>作業後: 同じ show を取り、作業前と同じ隣接に戻ったことを確かめます。</li></ol>`,
    pit: [
      'Local Intrfce と Port ID を取り違え、相手のポートを自分のポートとして記録する。',
      '構成図の方が正しいと決めつけて、配線を挿し替える。',
      'LLDP の表示がないことを、ケーブルの不良と判断する。',
      'CDP の Holdtme が減り続けている（相手からの情報が届いていない）古い行を、今の接続と思い込む。',
    ],
    ref: `<ul><li><code>show cdp neighbors [detail]</code>、<code>show lldp neighbors [detail]</code>、<code>lldp run</code></li>
<li>Cisco Catalyst 9300 CDP 設定ガイド（既定で有効、送信 60 秒・保持 180 秒）、Catalyst 9200 LLDP 設定ガイド（既定で無効）</li></ul>`,
  },
  'mask-and-network': {
    why: `<p>端末は、宛先が自分と同じネットワークかどうかを、自分のアドレスとマスクの AND で決めます。同じなら ARP で直接探し、違えば GW に渡します。マスクを誤ると、別の VLAN の相手を同じネットワークだと思い込み、GW に渡さずに ARP で探して失敗します。</p>
<div class="calc">設計 /27 = 255.255.255.224 = 11111111.11111111.11111111.11100000
PC-A 10.1.5.40: 40 = 00101000 AND 11100000 = 00100000 = 32 → 10.1.5.32/27
複合機 10.1.5.70: 70 = 01000110 AND 11100000 = 01000000 = 64 → 10.1.5.64/27（別のネットワーク → GW へ）
PC-B 10.1.5.45 / 255.255.255.0 → 10.1.5.0/24（70 も含む → ARP で直接探す → 応答なし）
→ 「Reply from 10.1.5.45: Destination host unreachable.」（自分が ARP に失敗）</div>`,
    qa: [
      `<b>設問1（2 進数）</b> 224 = 11100000 です。128 + 64 + 32 の 3 桁が 1 です。`,
      `<b>設問2（AND）</b> PC-A 10.1.5.32、PC-B 10.1.5.0、複合機 10.1.5.64 です。PC-B だけが複合機を同じネットワークと判断します。`,
      `<b>設問3（原因）</b> PC-B のマスクが 255.255.255.0 になっています。本社のサーバは 10.1.5.0/24 の外なので GW 経由で届き、症状が「隣の VLAN だけ」に出ます。`,
      `<b>設問4（修正）</b> マスクを 255.255.255.224 にします。直したあと <code>route print -4</code> の On-link の行が 10.1.5.32 / 255.255.255.224 になります。`,
    ],
    field: `<ol><li>範囲を見る: 届かない相手と届く相手を分けます（同じ VLAN、隣の VLAN、本社）。</li>
<li>端末の設定: <code>ipconfig</code> のアドレス・マスク・GW を、拠点の設計と比べます。</li>
<li>計算: 自分と相手のアドレスをマスクで AND し、端末から見て同じネットワークかを確かめます。</li>
<li>メッセージ: 「Reply from 自分: Destination host unreachable」は、自分が ARP に失敗したという意味です。</li>
<li>再発防止: 固定 IP の端末は DHCP の予約に切り替えるか、設定の手順書に設計の値を載せます。</li></ol>`,
    pit: [
      '/27 の境界を 10 進数のまま考え、10.1.5.45 と 10.1.5.70 が同じネットワークだと思い込む。',
      'マスクを見ずに GW だけを確かめる（GW は正しいので気づかない）。',
      '本社に届くことから「PC の設定は正しい」と判断する。',
    ],
    ref: `<ul><li><code>ipconfig</code>、<code>route print -4</code>、<code>netsh interface ipv4 set address</code></li>
<li>RFC 4632（CIDR とプレフィックス長）、RFC 1122（ホストの転送の判断）</li></ul>`,
  },
  'voice-vlan-seat-move': {
    why: `<p>IP 電話は、スイッチから PoE で給電を受け、CDP（または LLDP-MED）で音声 VLAN の番号を受け取り、音声のフレームにその VLAN のタグを付けて送ります。電話の後ろの PC はタグなしでデータ VLAN に入ります。ポートに音声 VLAN の設定がないと、電話は給電されて起動はしても、音声 VLAN に入れずアドレスを取れません。</p>
<div class="calc">Gi1/0/9: power inline Oper on 6.3 W（Class 2）→ 給電は正常
CDP: SEP00EBD5A1B2C3（Capability P = Phone）→ 電話は見えている
switchport: Access Mode VLAN 10、Voice VLAN none ← Gi1/0/5 は Voice VLAN 20
MAC: 電話の 00eb.d5a1.b2c3 が VLAN 10 だけ → 音声 VLAN に入れていない
修正: interface Gi1/0/9 / switchport voice vlan 20 → 電話の MAC が VLAN 20 にも出る</div>`,
    qa: [
      `<b>設問1（事実）</b> 給電あり、CDP の相手は電話、音声 VLAN なし、PC は VLAN 10、の 4 つです。電話は VLAN 20 に入れていません。`,
      `<b>設問2（原因）</b> Gi1/0/9 に <code>switchport voice vlan 20</code> がありません。<code>show vlan brief</code> の VLAN 20 の並びにも Gi1/0/9 がありません。`,
      `<b>設問3（修正）</b> Gi1/0/9 に音声 VLAN 20 を入れて保存し、MAC アドレステーブルで電話の MAC が VLAN 20 に出ることを確かめます。`,
      `<b>設問4（再発防止）</b> 席のポートは範囲ごとに同じ設定（データ VLAN・音声 VLAN・PortFast）にそろえ、パラメータシートの IF の行で管理します。`,
    ],
    field: `<ol><li>給電: <code>show power inline &lt;IF&gt;</code> の Oper と Power を見ます。off や faulty なら給電の問題です。</li>
<li>隣接: <code>show cdp neighbors &lt;IF&gt;</code>（他社の電話は <code>show lldp neighbors</code>）で電話が見えるかを見ます。</li>
<li>VLAN: <code>show interfaces &lt;IF&gt; switchport</code> の Access Mode VLAN と Voice VLAN を、同じ用途のポートと比べます。</li>
<li>MAC: <code>show mac address-table interface &lt;IF&gt;</code> で、電話の MAC が音声 VLAN にいるかを見ます。</li>
<li>修正後: 電話の画面で登録できたことを利用者に確かめてもらいます。</li></ol>`,
    pit: [
      '電話が起動しないと聞いて PoE だけを疑い、音声 VLAN を見ない。',
      '音声 VLAN を入れずに、電話のポートを trunk にする。',
      '席 5 番の設定を確かめずに、Gi1/0/9 だけを見て正しい値が分からない。',
    ],
    ref: `<ul><li><code>show power inline</code>、<code>show cdp neighbors</code>、<code>show interfaces &lt;IF&gt; switchport</code>、<code>show mac address-table interface &lt;IF&gt;</code>、<code>switchport voice vlan</code></li>
<li>Cisco Catalyst 9300 PoE 設定ガイド・音声 VLAN 設定ガイド</li></ul>`,
  },
  'address-kind-triage': {
    why: `<p>アドレスの範囲を見るだけで、どこで問題が起きているかの見当がつきます。169.254.0.0/16 は DHCP に失敗したときの自動設定、社内の設計にないプライベートアドレスは社外の機器が DHCP を配っている可能性、100.64.0.0/10 は ISP の CGN の内側のアドレスです。</p>
<div class="calc">PC-11  169.254.37.120 / 255.255.0.0、GW なし → APIPA（RFC 3927）→ DHCP の応答なし（VLAN・リレー・DHCP サーバ）
PC-22  192.168.1.23、GW 192.168.1.1   → プライベート（RFC 1918）だが社内設計（10.0.0.0/8）の外 → 持ち込みのルータを疑う
BR-RT05 Gi0/0 100.67.12.34 / 255.192.0.0 → 共有アドレス 100.64.0.0/10（RFC 6598）→ 外から始まる通信は届かない</div>`,
    qa: [
      `<b>設問1（種類）</b> PC-11 は APIPA、PC-22 はプライベート、BR-RT05 は共有アドレスです。`,
      `<b>設問2（PC-22）</b> 床のジャックの先に、社外の機器（持ち込みの無線ルータなど）がつながっている可能性が高いです。スイッチのそのポートの MAC アドレステーブルで、複数の MAC が見えるかも確かめます。`,
      `<b>設問3（BR-RT05）</b> 共有アドレスなので、インターネットから BR-RT05 宛てに通信を始められません。固定 IP のサービスか、本社からの VPN 経由にする判断を Lv2 以上の担当に上げます。`,
    ],
    field: `<ol><li>アドレスを聞く: 利用者に <code>ipconfig</code> を実行してもらい、アドレス・マスク・GW を確かめます。</li>
<li>範囲で分ける: APIPA なら DHCP、設計外のプライベートなら社外の機器、設計どおりなら経路や名前解決へ進みます。</li>
<li>APIPA: スイッチのポートの VLAN、DHCP リレー、DHCP サーバの空きを順に見ます。</li>
<li>社外の機器: スイッチのポートの MAC の数と、現地の機器を確かめます。</li>
<li>共有アドレス: ISP の契約（固定 IP の有無）を確かめ、担当者に上げます。</li></ol>`,
    pit: [
      '169.254.x.x を見て PC の故障と判断する（DHCP の問題の可能性が高い）。',
      '192.168.x.x はプライベートだから社内のアドレスだと思い込む。',
      '100.64.x.x をグローバルアドレスと思い込み、ポートフォワードで解決しようとする。',
    ],
    ref: `<ul><li><code>ipconfig</code>、<code>show ip interface brief</code>、<code>show dhcp lease</code></li>
<li>RFC 1918（プライベート）、RFC 6598（共有アドレス）、RFC 3927（IPv4 リンクローカル）</li></ul>`,
  },
  'pc-static-dns': {
    why: `<p>名前で開けず IP では開けるなら、経路やサーバではなく名前解決の問題です。Windows はアドレスを DHCP で受け取りながら、DNS サーバだけを手で指定できます。社外の DNS（8.8.8.8）は社内の名前を知らないので、社内システムの名前だけが引けなくなります。</p>
<div class="calc">ping 10.0.20.15 → 応答あり（経路・サーバは正常）
ipconfig /all → DHCP Enabled: Yes、DNS Servers: 8.8.8.8（DHCP が配る 10.0.0.53 / 54 ではない）
nslookup kintai.corp.example.jp → Server: dns.google、Non-existent domain
nslookup kintai.corp.example.jp 10.0.0.53 → 10.0.20.15（社内の DNS は正しい）
修正: netsh interface ipv4 set dnsservers name="Ethernet" source=dhcp</div>`,
    qa: [
      `<b>設問1（事実）</b> IP では届く、問い合わせ先は 8.8.8.8、社内の DNS は正しく答える、アドレスは DHCP、の 4 つです。サーバは止まっていません。`,
      `<b>設問2（原因）</b> PC-HR03 の DNS サーバが手で 8.8.8.8 に設定されています。DHCP Enabled が Yes でも、DNS Servers の行は別に見ます。`,
      `<b>設問3（修正）</b> DNS サーバを DHCP から受け取る設定に戻します。古い失敗がキャッシュに残っていれば <code>ipconfig /flushdns</code> で消します。`,
    ],
    field: `<ol><li>IP と名前を分ける: アドレスで ping・接続できるかを確かめます。できるなら名前解決を調べます。</li>
<li>問い合わせ先: <code>ipconfig /all</code> の DNS Servers と、<code>nslookup</code> の Server 行を見ます。</li>
<li>比べる: 社内の DNS を指定した <code>nslookup 名前 10.0.0.53</code> で、正しい答えが返るかを見ます。</li>
<li>修正: 端末の設定なら DHCP に戻します。DHCP が配る値が誤っていれば DHCP のオプションを担当者に上げます。</li></ol>`,
    pit: [
      'IP で開けることを確かめずに、サーバやネットワークの障害として上げる。',
      'DHCP Enabled: Yes を見て、DNS も DHCP の値だと思い込む。',
      'nslookup の Server 行を見ずに、答えだけを見る。',
    ],
    ref: `<ul><li><code>ipconfig /all</code>、<code>nslookup &lt;名前&gt; [サーバ]</code>、<code>ipconfig /flushdns</code>、<code>netsh interface ipv4 set dnsservers</code></li>
<li>Microsoft ipconfig・nslookup のドキュメント</li></ul>`,
  },
  'svi-vlan-not-created': {
    why: `<p>SVI（interface Vlan30）は、L3 スイッチがその VLAN のゲートウェイになるための論理的な IF です。IP を設定しただけでは up にならず、VLAN が存在し、その VLAN で使える up のポートが 1 つ以上あるときに up になります。VLAN を作らずにポートと SVI だけを設定すると、ポートは Inactive、SVI は down / down のままです。</p>
<div class="calc">show ip interface brief: Vlan30 10.1.30.1 down / down（administratively down ではない）
show vlan brief: VLAN 30 がない
show interfaces Gi1/0/21 switchport: Access Mode VLAN: 30 (Inactive)
修正: vlan 30 → Gi1/0/21 が VLAN 30 で使える → Vlan30 up / up → PC-30 から GW に届く</div>`,
    qa: [
      `<b>設問1（状態）</b> down / down です。shutdown されている場合は administratively down と出ます。`,
      `<b>設問2（条件）</b> VLAN が VLAN データベースにあり、その VLAN の up のポート（アクセスポートか、その VLAN を通すトランク）が 1 つ以上あることです。`,
      `<b>設問3（原因）</b> L3SW1 に VLAN 30 がありません。ポートの Access Mode VLAN が 30 (Inactive) なのが手がかりです。`,
      `<b>設問4（修正）</b> <code>vlan 30</code> で VLAN を作り、名前をパラメータシートに合わせます。保存して、Vlan30 が up / up になったことを確かめます。`,
    ],
    field: `<ol><li>GW の状態: <code>show ip interface brief</code> で SVI の Status / Protocol を見ます。</li>
<li>VLAN: <code>show vlan brief</code> にその VLAN があり、ポートが並んでいるかを見ます。</li>
<li>ポート: <code>show interfaces &lt;IF&gt; switchport</code> の Access Mode VLAN に (Inactive) がないかを見ます。</li>
<li>修正後: SVI が up / up になり、端末から GW に ping が返ることを確かめます。</li></ol>`,
    pit: [
      'SVI の IP の設定だけを見て「設定は入っている」と判断する。',
      'down / down を shutdown と取り違えて、<code>no shutdown</code> だけを入れる。',
      'トランクの先にしかポートがない場合に、上位のトランクの許可 VLAN を確かめない。',
    ],
    ref: `<ul><li><code>show ip interface brief</code>、<code>show vlan brief</code>、<code>show interfaces &lt;IF&gt; switchport</code>、<code>vlan &lt;ID&gt;</code>、<code>interface Vlan&lt;ID&gt;</code></li>
<li>Cisco Catalyst 9300 インターフェイス設定ガイド（SVI が up になる条件）</li></ul>`,
  },
  'tcp-port-two-servers': {
    why: `<p>ping は ICMP で IP の到達性を確かめるだけで、アプリケーションのポートに接続できるかは分かりません。TCP の接続は、クライアントの SYN にサーバが SYN/ACK を返して始まります。サーバがそのポートで待ち受けていなければ RST が返って接続はすぐに失敗し、途中の FW が破棄すれば何も返らずにクライアントは再送して時間切れになります。</p>
<div class="calc">PC-25: ping 両方 OK、Test-NetConnection -Port 443 は両方 TcpTestSucceeded False
WEB-A: ss -lnt に :443 なし → Web のサービスが止まっている → サーバ担当へ
WEB-B: ss -lnt に 0.0.0.0:443 LISTEN あり
FW01 : Deny tcp src inside:192.168.10.25 dst dmz:10.0.10.22/443 by access-group "inside_in" → FW 担当へ</div>`,
    qa: [
      `<b>設問1（ping と TCP）</b> IP では届いているが、TCP 443 の接続はできていない、です。`,
      `<b>設問2（場所）</b> WEB-A は待ち受けなしでサーバ、WEB-B は待ち受けありで FW が止めています。`,
      `<b>設問3（連絡先）</b> WEB-A はサーバ担当、WEB-B は FW 担当に、確かめた出力を添えて伝えます。`,
    ],
    field: `<ol><li>IP: <code>ping</code> で到達性を見ます。</li>
<li>ポート: <code>Test-NetConnection &lt;IP&gt; -Port &lt;番号&gt;</code>（Windows）で TCP の接続を見ます。</li>
<li>サーバ: <code>ss -lnt</code>（Linux）・<code>netstat -an</code>（Windows）で、そのポートを LISTEN しているかを見ます。</li>
<li>途中: FW のログで、送信元・宛先・ポートの Deny がないかを見ます。</li>
<li>報告: 止まっている場所ごとに担当者を分け、出力を添えて伝えます。</li></ol>`,
    pit: [
      'ping が通ることを、アプリケーションに接続できることと同じと判断する。',
      '2 台とも同じ症状なので、原因も同じだと決めつける。',
      'FW のログを見ずに、サーバの再起動を依頼する。',
    ],
    ref: `<ul><li><code>Test-NetConnection -Port</code>、<code>ss -lnt</code>、<code>netstat -an</code>、FW の <code>show logging</code></li>
<li>RFC 9293（TCP）、RFC 6335（ポート番号の範囲）</li></ul>`,
  },
  'traceroute-loop-report': {
    why: `<p>ルータはパケットを転送するたびに TTL を 1 減らし、0 になったら破棄して送信元に ICMP Time Exceeded を返します。tracert はこれを使い、TTL を 1 から増やして途中のルータを順に応答させます。2 台のルータが互いに相手へ送り合う経路の誤りがあると、tracert に 2 つのアドレスが交互に並び、ping には Time Exceeded（TTL expired in transit）が返ります。</p>
<div class="calc">BR-R1: 0.0.0.0/0 → 172.16.0.2（HQ-R1）
HQ-R1: 10.0.80.0/24 → 172.16.0.1（BR-R1）← 誤り。正しくは 10.0.1.2（CORE）
tracert: 1 192.168.10.1 → 2 172.16.0.2 → 3 172.16.0.1 → 4 172.16.0.2 → …（交互）
ping: TTL 128 で出たパケットが 2 台の間で 0 になり、HQ-R1 が Time Exceeded を返す</div>`,
    qa: [
      `<b>設問1（交互のアドレス）</b> 172.16.0.1 と 172.16.0.2 です。BR-R1 と HQ-R1 の間を行き来しています。`,
      `<b>設問2（ping）</b> TTL が 0 になったところで HQ-R1 が Time Exceeded を返しています。経路がない場合の「Destination net unreachable」とは違います。`,
      `<b>設問3（原因）</b> HQ-R1 の 10.0.80.0/24 のスタティックルートのネクストホップが 172.16.0.1（拠点）になっています。`,
      `<b>設問4（報告）</b> 事実（tracert の表示、両ルータの show ip route）、原因と考える設定、正しいと考える値を分けて伝えます。`,
    ],
    field: `<ol><li>範囲: 届く宛先と届かない宛先を比べます（既存サーバは届く）。</li>
<li>tracert: どの段で止まるか、同じアドレスが繰り返すかを見ます。</li>
<li>経路: 繰り返す 2 台で、その宛先の <code>show ip route &lt;宛先&gt;</code> のネクストホップを見ます。</li>
<li>報告: 出力を添え、変更は経路の担当者に依頼します。</li></ol>`,
    pit: [
      'tracert が 30 段まで続くのを、回線の遅延と判断する。',
      'TTL expired を、宛先の応答や経路なしと取り違える。',
      '片方のルータの経路だけを見て、正しいと判断する。',
    ],
    ref: `<ul><li><code>tracert -d</code>、<code>ping</code>、<code>show ip route &lt;宛先&gt;</code>、<code>show ip route static</code></li>
<li>RFC 792（ICMP Time Exceeded）、Microsoft tracert のドキュメント</li></ul>`,
  },
  'param-sheet-verify': {
    why: `<p>パラメータシートは機器ごとの設定値の表で、設定照合では項目ごとに実機の show と比べます。照合の担当は、食い違いを見つけて項目・シートの値・実機の値を並べて報告し、直すのは設定の担当です。</p>
<div class="calc">ホスト名・管理 IP・VLAN・Gi1/0/5 → 一致
Gi1/0/7 : シート access VLAN 10・voice 20 ／ 実機 Access Mode VLAN 20・Voice VLAN none → 不一致
Gi1/0/48: シート 許可 10,20,99 ／ 実機 Vlans allowed on trunk 10,20 → 不一致（管理 VLAN 99 が通らない）</div>`,
    qa: [
      `<b>設問1（照合）</b> 不一致は Gi1/0/7 と Gi1/0/48 の許可 VLAN の 2 つです。`,
      `<b>設問2（報告）</b> 項目・シートの値・実機の値を並べ、show の出力を添えて報告します。自分で直したり、シートを実機に合わせたりはしません。`,
      `<b>設問3（確かめ方）</b> <code>show interfaces trunk</code> の Vlans allowed on trunk を見ます。対向の DS1 でも同じ行を見ます。`,
    ],
    field: `<ol><li>準備: シートの項目ごとに、見る show を決めておきます（照合表）。</li>
<li>照合: 1 項目ずつ実機の値を書き、一致・不一致を付けます。範囲の行（Gi1/0/1〜24）は複数のポートを見ます。</li>
<li>報告: 不一致の項目を、シートの値と実機の値を並べて報告します。</li>
<li>再照合: 直ったと連絡が来たら、同じ show で確かめ、対になる値は対向でも見ます。</li></ol>`,
    pit: [
      '範囲の行を 1 ポートだけ見て一致とする。',
      '不一致を自分で直し、照合の記録を残さない。',
      'シートを実機に合わせて書き換え、設計の誤りか設定の誤りかを分けない。',
    ],
    ref: `<ul><li><code>show running-config | include hostname</code>、<code>show running-config interface Vlan99</code>、<code>show vlan brief</code>、<code>show interfaces &lt;IF&gt; switchport</code>、<code>show interfaces trunk</code></li>
<li>人事院・守口市の NW 調達仕様書（パラメータシートを成果物とする）</li></ul>`,
  },
});
