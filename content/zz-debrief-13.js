// 解説: content/13-measure.js
NW.setDebriefs({
  'iperf-wan-acceptance': {
    why: `<p>TCP は、相手から ACK（受け取った通知）が返ってくる前に送れる量が、ウィンドウサイズで決まっています。1 往復（RTT）の間に送れるのは 1 ウィンドウ分だけなので、TCP 1 本の速度の上限は「ウィンドウ ÷ RTT」です。回線がどれだけ太くても、この上限を超えられません。</p>
<div class="calc">ウィンドウ 64KB 固定・RTT 18 ms
  65,536 byte × 8 = 524,288 bit ÷ 0.018 s ≒ 29.1 Mbps → 実測 約 28 Mbps（「コピーで 25M」と同じ原因）
回線 100M を TCP 1 本で使い切るのに必要なウィンドウ（帯域遅延積 BDP）
  100,000,000 bit/s × 0.018 s = 1,800,000 bit ÷ 8 = 225,000 byte = 225 KB
並列 8 本（64KB のまま）: 29 × 8 = 233 Mbps 相当 → 回線の 100M で頭打ち（約 95M）
UDP 120M: 回線は約 96M まで → (120 − 96) ÷ 120 = 20% 損失</div>
<p>受け入れ試験の目的は「回線が契約どおりの帯域を出せるか」の確認です。測定方法（TCP 1 本、ウィンドウ）が先に頭打ちしていないことを確かめてから、回線の良し悪しを判断します。</p>`,
    qa: [
      `<b>設問1（Windows 相当の条件）</b> 約 28 Mbps です。64KB ÷ 18 ms の計算値（29 Mbps）とほぼ同じで、回線ではなくウィンドウと遅延で決まっています。`,
      `<b>設問2（BDP）</b> 225 KB です。ウィンドウがこれより小さいと、1 本の TCP では 100M に届きません。Linux や新しい Windows はウィンドウを自動で大きくしますが、アプリやファイル共有の設定で小さく固定されていることがあります。`,
      `<b>設問3（回線の帯域を確認する測り方）</b> 正解は「並列 8 本」「OS 既定のウィンドウ自動調整」「UDP 95M で損失率を見る」の 3 つです。測定時間を短くしても上限は変わらず、むしろ TCP の立ち上がり（スロースタート）の影響で低めに出ます。`,
      `<b>設問4（UDP での確認）</b> 約 20% の損失です。UDP は送信側が指定したレートで送り続けるので、回線の上限を超えた分はシェーパやキャリアで捨てられます。受け入れ試験では「契約の 90〜95% で損失 0%」を合格基準にし、超過時の挙動は参考として記録します。`,
      `<b>設問5（手順）</b> ping で RTT と損失の基準値 → TCP 1 本で上り下り（-R）→ TCP 並列で上り下り → UDP で契約の 90〜95% → 記録と説明、の順です。上りと下りは別々に問題が出ることがあるので両方測ります。`,
      `<b>設問6（拠点担当への説明）</b> 正解は「1 本の TCP はウィンドウ ÷ RTT で上限が決まる。iperf3 で回線の上限まで出ることは確認済みなので回線は正常。コピーの並列化やウィンドウ設定を見直す」です。キャリアに調査を依頼しても、回線に問題は見つかりません。`,
    ],
    field: `<ol><li>測定用のサーバと PC は、できるだけ回線の両端に近いところに置き、途中の機器（FW、プロキシ）の影響を減らします。</li>
<li>まず ping で RTT を測り、BDP を計算しておきます。TCP 1 本の結果がウィンドウ ÷ RTT 付近で止まっていたら、測定方法の限界です。</li>
<li>TCP は並列（<code>-P 4〜8</code>）、UDP は契約帯域の 90〜95% で測り、上り下り（<code>-R</code>）とも記録します。</li>
<li>成績書には、測定条件（ツールのバージョン、オプション、測定時間、時間帯、RTT）を書きます。条件の無い数値は比べられません。</li></ol>`,
    pit: [
      `TCP 1 本の結果だけで「回線が遅い」と判断する。`,
      `UDP で回線速度以上を流し、損失が出たのを不良と判断する。`,
      `片方向だけ測り、逆方向の問題を見逃す。`,
      `測定用 PC の NIC やディスク、CPU が先に頭打ちしていることに気付かない。`,
    ],
    ref: `<ul><li><code>iperf3 -s</code>、<code>iperf3 -c X -P 8</code>、<code>-w 64K</code>、<code>-R</code>、<code>-u -b 95M</code>、<code>-t 30</code></li>
<li>RFC 6349（TCP スループット試験の方法）、RFC 7323（ウィンドウスケーリング）</li></ul>`,
  },

  'capture-arp-duplicate-ip': {
    why: `<p>IP アドレスが重複すると、同じ IP に 2 台の MAC が ARP で応答します。GW やスイッチの ARP テーブルは、最後に届いた応答の MAC で上書きされるので、通信先が 2 台の間で入れ替わり、どちらも「時々つながらない」状態になります。</p>
<div class="calc">PC-ACC12 は DHCP で 10.30.0.25 を取得 → 取得直後に Gratuitous ARP（自分の IP を問い合わせる ARP）
  「10.30.0.25 は誰？」→ 応答: 00:80:92:5c:33:a1（複合機）← 本来は応答が無いはず
OUI（MAC の先頭 3 バイト）00:80:92 → 複合機のメーカー
DHCP の除外範囲 10.30.0.1〜.9 だけ → 固定 IP の複合機 .25 が配布範囲に入っていた
複合機の電源が切れている間に払い出したため、DHCP サーバの事前確認（ping）もすり抜けた</div>`,
    qa: [
      `<b>設問1（キャプチャで原因を見る）</b> 正解は「10.30.0.25 として応答している MAC が 2 つある」です。Wireshark は「duplicate use of 10.30.0.25 detected!」と表示します。GW は ARP に応答していて、DHCP の Offer も返っています。ARP が大量に出ているわけではなく、ループではありません。`,
      `<b>設問2（スイッチ側の裏付け）</b> 正解は「show ip arp 10.30.0.25 を繰り返すと MAC が入れ替わる」「DUPADDR のログ」「DHCP は .25 を PC-ACC12 に割り当てている」の 3 つです。除外範囲は .1〜.9 で、.25 は含まれていません。それが原因です。`,
      `<b>設問3（再発防止と復旧）</b> <code>ip dhcp excluded-address 10.30.0.10 10.30.0.99</code> を追加し、PC で <code>ipconfig /release</code> → <code>/renew</code> で別のアドレスを取り直します。除外範囲を足しても既存のリースは消えないので、PC 側で取り直すか <code>clear ip dhcp binding 10.30.0.25</code> で解放します。プール自体を消して作り直すと、全端末のリース情報が消えます。`,
    ],
    field: `<ol><li>「時々つながらない」「2 台が交互に不調」は重複を疑い、GW で <code>show ip arp &lt;IP&gt;</code> を何度か実行して MAC が入れ替わるかを見ます。</li>
<li>MAC の OUI でメーカーを調べ、<code>show mac address-table address &lt;MAC&gt;</code> でポートをたどって機器を特定します。</li>
<li>固定 IP の機器は台帳で管理し、その範囲を DHCP の除外範囲にします。</li>
<li>DHCP Snooping と DAI（Dynamic ARP Inspection）を入れると、DHCP で取得していない機器の ARP 応答を止められます（固定 IP 機器は静的バインディングが必要）。</li></ol>`,
    pit: [
      `PC の NIC 不良と思い込んで交換する。`,
      `除外範囲を追加しただけで、すでに払い出したリースが残っていることを忘れる。`,
      `固定 IP の機器を台帳に載せず、DHCP の範囲と重ねる。`,
    ],
    ref: `<ul><li><code>show ip arp 10.30.0.25</code>、<code>show ip dhcp binding</code>、<code>show logging | include DUPADDR</code>、<code>show mac address-table address</code></li>
<li>Wireshark: <code>arp.duplicate-address-detected</code>、<code>arp.src.proto_ipv4==10.30.0.25</code></li>
<li>RFC 826（ARP）、RFC 5227（IPv4 アドレス重複検出）</li></ul>`,
  },

  'capture-ospf-hello': {
    why: `<p>OSPF のルータは Hello パケットを定期的にマルチキャスト（224.0.0.5）で送り、隣のルータを見つけます。Hello には Hello 間隔、Dead 間隔、エリア ID、サブネットマスク、認証などが入っていて、これらが一致しない Hello は受け取った側で捨てられます。捨てられるので、相手の Router ID が Hello の Active Neighbor 欄に載らず、ネイバーは Init にも進みません。</p>
<div class="calc">キャプチャの Hello
  HQ-RT02 (10.255.0.2)  Hello 10 / Dead 40  Active Neighbor: なし
  BR-RT07 (10.255.0.7)  Hello 5  / Dead 20  Active Neighbor: なし（5 秒ごとに出ている）
→ Hello は双方から届いている = L1/L2、IP、マルチキャストは通っている
→ 不一致で捨てられているので DBD（msg type 2）には進まない
修正後: 両方 10/40 → Active Neighbor に相手が載る → DBD → LSU → FULL</div>`,
    qa: [
      `<b>設問1（Hello を比べる）</b> 5 秒です（Dead 20 秒）。Wireshark の詳細ツリーの OSPF Hello Packet に Hello Interval と Router Dead Interval が表示されます。`,
      `<b>設問2（キャプチャから分かること）</b> 正解は「どちらの Hello にも Active Neighbor が無い」「BR-RT07 は 5 秒間隔」「Hello 自体は双方から届いている」の 3 つです。不一致の間は DBD まで進みません。`,
      `<b>設問3（修正）</b> BR-RT07 の Gi0/0 で <code>ip ospf hello-interval 10</code> と <code>ip ospf dead-interval 40</code> を設定します（Hello を 10 にすると Dead は既定で 4 倍の 40 になる機種もありますが、明示しておくと確実です）。本社側を拠点に合わせると、本社に接続する他拠点との設定がばらばらになります。`,
    ],
    field: `<ol><li>ネイバーが上がらないときは、<code>show ip ospf interface</code> を両側で並べ、エリア、タイマ、ネットワークタイプ、MTU、認証を比べます。</li>
<li>キャプチャが取れるなら、Hello の中身を直接比べるのが早く確実です。Hello が片方からしか見えないなら、L2 やマルチキャストの問題です。</li>
<li>機器交換用のテンプレートは、接続先（本社）の設定と照合してから使います。</li></ol>`,
    pit: [
      `Hello だけ合わせて Dead を合わせ忘れる。`,
      `ネットワークタイプによってタイマの既定値が違うことを忘れる。broadcast と point-to-point は Hello 10 / Dead 40、non-broadcast と point-to-multipoint は 30 / 120。`,
      `ネイバーが上がらない原因を MTU と決めつける。MTU 不一致は ExStart/Exchange で止まり、Hello の段階では上がります。`,
    ],
    ref: `<ul><li><code>show ip ospf neighbor</code>、<code>show ip ospf interface Gi0/0</code>、<code>debug ip ospf hello</code></li>
<li><code>ip ospf hello-interval 10</code>、<code>ip ospf dead-interval 40</code></li>
<li>Wireshark: <code>ospf</code>、<code>ospf.msg==1</code>（Hello）、<code>ospf.msg==2</code>（DBD）</li>
<li>RFC 2328 10.5（Hello の受信処理）</li></ul>`,
  },

  'capture-tcp-mtu-blackhole': {
    why: `<p>VPN トンネルは、元のパケットに GRE や IPsec のヘッダを付けて送るので、中に入れられるパケットの大きさ（IP MTU）が 1500 より小さくなります。今回は 1400 です。TCP は SYN で MSS（1 セグメントのデータ量）を伝え合い、通常は 1460（1500 − IP 20 − TCP 20）で送ります。</p>
<p>DF ビット（分割禁止）付きの 1500 バイトのパケットがトンネルに入らないと、ルータはパケットを捨てて送信元に ICMP Fragmentation Needed（type 3 code 4、「MTU を下げて」）を返します。送信元はこれを受けてサイズを下げます（PMTUD）。この ICMP を途中の FW が捨てると、送信元は理由が分からないまま同じサイズで再送を続けます（PMTU ブラックホール）。</p>
<div class="calc">トンネル IP MTU 1400
  通るパケット  : ping -M do -s 1372 → 1372 + ICMP 8 + IP 20 = 1400 ○
  通らないパケット: ping -M do -s 1472 → 1500 ×
  TCP の大きいセグメント 1460 + 40 = 1500 ×（HQ-VPN のトンネル入口で廃棄）
  ICMP type 3 code 4（HQ-VPN 10.0.254.1 → サーバ）→ FW-HQ が deny → サーバに届かない
adjust-mss 1360 = 1400 − IP 20 − TCP 20
  BR-RT09 が SYN / SYN-ACK の MSS を 1360 に書き換え → 両端が最初から 1400 以下で送る</div>`,
    qa: [
      `<b>設問1（キャプチャで症状を確認）</b> 正解は「3 ウェイハンドシェイクと TLS ハンドシェイクは成功」「サーバは 1460 バイトのセグメントを再送し続け、PC に届かない」「SYN の MSS は双方 1460」の 3 つです。PC 側に ICMP type 3 code 4 は届いていません（届くべきなのはサーバ側で、それも FW で止まっています）。`,
      `<b>設問2（原因）</b> 正解は「トンネル入口が返す ICMP Fragmentation Needed を、FW-HQ が整理で拒否するようになった」です。トンネルの MTU 1400 は正しい設計値で、ICMP が届けば PMTUD でサイズを合わせられます。IPsec の鍵交換が失敗していれば小さいパケットも通りません。PC の NIC が 1500 なのは普通です。`,
      `<b>設問3（iperf3 で影響を見る）</b> 数十 Kbits/sec 以下で、ほぼ流れません。セッションは張れて小さいパケットは通るのに、大きいセグメントが全部消えるためです。<code>-M 1360</code> で MSS を小さくすると正常な速度が出るので、MTU の問題だと切り分けられます。`,
      `<b>設問4（対処）</b> BR-RT09 の Tunnel0 に <code>ip tcp adjust-mss 1360</code> を入れます。adjust-mss はルータを通る SYN の MSS を書き換えるので、拠点側の 1 台で両方向に効きます。<code>ip mtu 1500</code> に上げると、外側の IPsec + GRE ヘッダが入らず、下位で分割や廃棄が起きます。adjust-mss は TCP にしか効かないので、FW で ICMP type 3 を許可に戻す対応も進めます。`,
      `<b>設問5（恒久対策）</b> FW で ICMP unreachable（特に code 4）を許可に戻す、全拠点のトンネルで adjust-mss を標準化、ICMP を一律に止めない方針、ポリシー変更後に大きいパケットの試験を入れる、削除する行の hitcnt を確認する、が入っていれば十分です。`,
    ],
    field: `<ol><li>「ログイン画面や一覧は出る、ダウンロードやコピーで止まる」「ping は通る」は、まず MTU を疑います。</li>
<li>DF 付き ping のサイズを変えて、通る上限を探します（Linux <code>ping -M do -s 1472</code>、Windows <code>ping -f -l 1472</code>）。1472 + 28 = 1500 です。</li>
<li>キャプチャで、大きいセグメントの再送が続いていないか、ICMP type 3 code 4 が届いているかを見ます。</li>
<li>VPN トンネルでは adjust-mss を標準設定にし、FW では ICMP の echo は制限しても unreachable / time-exceeded は通す方針にします。</li></ol>`,
    pit: [
      `「セキュリティのため ICMP は全部止める」ポリシーで PMTUD を壊す。`,
      `トンネルの ip mtu を 1500 にして直そうとする。`,
      `adjust-mss で直ったので終わりにして、UDP（DNS の大きい応答、VPN 内の別の VPN など）で同じ問題が残る。`,
      `ping のデフォルトサイズ（32/56 バイト）で疎通確認して「問題なし」と判断する。`,
    ],
    ref: `<ul><li><code>ping -M do -s 1472</code>（Linux）、<code>ping -f -l 1472</code>（Windows）、<code>iperf3 -c X -M 1360</code></li>
<li><code>ip mtu 1400</code>、<code>ip tcp adjust-mss 1360</code>、<code>show ip traffic</code></li>
<li>Wireshark: <code>tcp.analysis.retransmission</code>、<code>icmp.type==3 &amp;&amp; icmp.code==4</code>、<code>tcp.options.mss_val</code></li>
<li>RFC 1191（PMTUD）、RFC 2923（PMTUD の問題）、RFC 4821（PLPMTUD）、RFC 4890（ICMP をフィルタするときの指針）</li></ul>`,
  },

  'rfc2544-router-throughput': {
    why: `<p>ルータの転送性能には 2 つの上限があります。1 秒あたりに処理できるパケット数（pps、CPU や転送エンジンで決まる）と、回線の帯域（bps）です。パケットの処理はヘッダを見て行き先を決める作業なので、1 パケットあたりの手間は大きさにあまり関係しません。そのため、小さいフレームではパケット数が多くなって pps の上限に先に当たり、大きいフレームでは帯域の上限に先に当たります。</p>
<div class="calc">イーサネットの 1 フレームは、フレーム長 + 20 バイト（プリアンブル 8 + フレーム間ギャップ 12）を回線上で使う
1G 回線の理論最大 pps = 1,000,000,000 ÷ ((フレーム長 + 20) × 8)
  64B:   1e9 ÷ (84 × 8)   = 1,488,095 pps → この機器の上限 300,000 pps で頭打ち
         300,000 × 64 × 8 = 153.6 Mbps（L2）← 64 バイトは pps で決まる
  256B:  1e9 ÷ (276 × 8)  = 452,898 pps → 300,000 で頭打ち → 614.4 Mbps
  512B:  1e9 ÷ (532 × 8)  = 234,962 pps → 上限以下なのでワイヤーレート
  1518B: 1e9 ÷ (1538 × 8) = 81,274 pps → 81,274 × 1518 × 8 ≒ 987 Mbps（L2）← 帯域で決まる
  境目: 300,000 pps でワイヤーレートになるのは 1e9 ÷ 8 ÷ 300,000 − 20 ≒ 397 バイト以上
IMIX（64:570:1518 = 7:4:1、平均 353.8 バイト）
  最大 ≒ 300,000 × 353.8 × 8 ≒ 849 Mbps　700M は 700e6 ÷ (353.8 × 8) ≒ 247,000 pps → 上限内</div>`,
    qa: [
      `<b>設問1（64 バイトの結果）</b> 153.6 Mbps です。pps の列がどのサイズでも 300,000 で止まっていることから、この機器の上限は帯域ではなくパケット処理数だと分かります。`,
      `<b>設問2（pps から計算する）</b> 約 849 Mbps です。300,000 × 353.8 × 8。要件の 600 Mbps を満たせる見込みが立ちます。計算で見当を付けてから実測すると、結果の妥当性も判断できます。`,
      `<b>設問3（IMIX で実測）</b> 損失 0% で 700 Mbps 転送できます。約 25 万 pps で、上限の 30 万 pps 以内だからです。900 Mbps（約 32 万 pps）に上げると上限を超えて損失が出るので、余裕の度合いも確認できます。`,
      `<b>設問4（評価と報告）</b> 正解は「IMIX 600M の要件は満たす」「音声 3 万 pps は上限の 1 割で余裕がある」「FW・暗号化を無効にした条件なので本番の設定で再試験が必要」の 3 つです。64 バイトでワイヤーレートが出ないのは一般的で、要件に 64 バイトのワイヤーレートが無い以上、それだけで不合格にはしません。`,
      `<b>設問5（試験成績書）</b> 64B 153.6（参考）、1518B 約 987（参考または OK）、最大 pps 300,000、IMIX 700M の損失 0%（OK）です。64B は要件に直接対応しない値なので「参考」とし、合否は要件に対応する IMIX と pps の行で判断します。`,
    ],
    field: `<ol><li>性能試験の前に、要件を「どのトラフィック（パケット長の分布）で何 bps・何 pps」に直します。</li>
<li>RFC 2544 のスループット試験は、フレームサイズごとに「損失 0% で通せる最大レート」を二分探索で求めます。試験時間（例: 60 秒）と許容損失（0%）を記録します。</li>
<li>カタログ値は、フレーム長と有効な機能（FW、IPsec、NAT、QoS）を確認して比べます。「FW スループット 1G」は大きいフレームでの値であることがほとんどです。</li>
<li>試験中は機器の CPU 使用率も記録します。今回のように CPU が 99% に張り付く場合、管理通信（SSH、SNMP、ルーティングプロトコル）にも影響が出ないかを確認します。</li>
<li>本番と同じ機能を有効にして再試験し、その結果で合否を判断します。</li></ol>`,
    pit: [
      `64 バイトの結果だけ見て「1G 出ないので不合格」とする。`,
      `1518 バイトの結果だけ見て「1G 出るので合格」とする。小さいパケットの多い時間帯に溢れます。`,
      `L1（プリアンブル・IFG 込み）と L2 の Mbps を混ぜて比べる。`,
      `機能を無効にした状態の結果を本番の性能として報告する。`,
    ],
    ref: `<ul><li><code>tgen rfc2544</code>、<code>tgen add mix rate=700M size=imix</code>、<code>tgen run</code>、<code>show processes cpu sorted</code></li>
<li>RFC 2544（ベンチマーク手法: スループット・遅延・フレーム損失・バック to バック）、RFC 1242（用語の定義）、RFC 6985（IMIX の表記）、RFC 9411（NGFW のベンチマーク）</li></ul>`,
  },
});
