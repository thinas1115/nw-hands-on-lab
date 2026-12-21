# sec-copp: CoPP（コントロールプレーン保護）

## 1. 定義・規格
CoPP（Control Plane Policing）は、ルータ・スイッチ自身宛てのパケット（ルーティングプロトコル、管理のアクセス、ARP、ICMP など）を、CPU に渡す前に種類ごとに分け、許可・レート制限・破棄する機能。転送するだけのパケット（通過の通信）には適用しない。
- RFC 6192 Protecting the Router Control Plane（2011 年、Informational）: 正当な自分宛ての通信を洗い出し、それ以外を転送プレーンのフィルタで破棄するかレートを制限する方法と、Cisco IOS の設定例（付録 A.1）。
- Cisco IOS では `control-plane` に `service-policy input` で QoS の policy-map を適用する。Catalyst 9000 では既定で system-cpp-policy が適用されている（Cisco の文書）。

## 2. できること・制約
- CPU 宛ての大量のパケット（攻撃、ループ、設定の誤り）があっても、ルーティングプロトコルと管理のアクセスを続けられる。
  - 制約: CoPP は自分宛てのパケットだけを守る。通過の通信の攻撃は ACL・FW で止める。
- 種類ごとにレートを決め、ICMP や ARP が多くても OSPF・BGP の分は落ちないようにできる。
  - 制約: レートを小さくし過ぎると、正当な ARP や ICMP まで落ちる。
- クラスごとの破棄の数（カウンタ）で、CPU 宛ての通信の異常を確かめられる。
  - 制約: 送信元のなりすましは止められない（RFC 6192 4 章。BCP 38 などの入口のフィルタを使う）。

## 3. 使用例（一般的な構成）
- 構成: 本社のインターネット接続ルータ HQ-R1。ISP と eBGP（ピア 203.0.113.1）、社内と OSPF、管理セグメント 10.0.99.0/24 から SSH と SNMP。
- 設定（要点、RFC 6192 付録 A.1 の形）:
  ```
  ip access-list extended COPP-BGP
   permit tcp host 203.0.113.1 any eq bgp
   permit tcp host 203.0.113.1 eq bgp any
  ip access-list extended COPP-MGMT
   permit tcp 10.0.99.0 0.0.0.255 any eq 22
   permit udp 10.0.99.0 0.0.0.255 any eq snmp
  ip access-list extended COPP-ICMP
   permit icmp any any
  class-map match-any COPP-BGP
   match access-group name COPP-BGP
  class-map match-any COPP-MGMT
   match access-group name COPP-MGMT
  class-map match-any COPP-ICMP
   match access-group name COPP-ICMP
  policy-map COPP
   class COPP-BGP
   class COPP-MGMT
   class COPP-ICMP
    police 500000 conform-action transmit exceed-action drop
   class class-default
    police 250000 conform-action transmit exceed-action drop
  control-plane
   service-policy input COPP
  ```
  （OSPF のクラスも同じ形で足す）
- 結果: インターネットから HQ-R1 宛ての ICMP や不明な通信が大量に来ても、500 kbps・250 kbps を超えた分は CPU に届く前に破棄され、BGP と SSH は続く。

## 4. 導入の目的（ないと起きる問題）
- ルータの制御プレーンはソフトウェアで動き、転送用の ASIC より処理できる量が少ない（RFC 6192 1 章）。自分宛ての大量のパケットで CPU が埋まると、OSPF・BGP の Hello やキープアライブを処理できず、隣接が落ちて経路が消える。
- 管理の SSH が応答しなくなり、障害の切り分けができなくなる。
- L2 のループで ARP が大量に来ると、スイッチの CPU が埋まり、同じスイッチの他のプロトコルにも影響する。

## 5. 動作
- RFC 6192 の考え方（3 章）:
  1. 自分宛ての正当な通信を洗い出す（ルーティングプロトコルのピア、管理の端末、DNS・NTP・RADIUS のサーバ）。
  2. 種類ごとにクラスを作り、許可するもの・レートを制限するもの（ICMP など）を決める。
  3. 残り（class-default）を制限するか破棄する。
- 段階的に入れる（RFC 6192 3.3 節）: 最初は全部を許可して通信を数え、クラスを足し、最後に既定のクラスを破棄にする。最初から破棄にすると、洗い出しに漏れた通信（必要なプロトコル）が止まる。
- フィルタは転送プレーンにある（3.2 節）: 破棄したパケットは CPU との間の帯域も使わない。クラスごとのカウンタは、異常の調査に使える。
- Catalyst 9000（Cisco の文書）: CPU に送るパケットを種類ごとのキュー（ARP、Routing Control、ICMP など）に分け、キューごとの policer で制限する。既定の system-cpp-policy が適用されていて、変えられるのはクラスのレートだけ。

## 6. 類似技術との違い
- CoPP と IF の ACL（sec-acl）: IF の ACL はその IF を通るすべての通信に適用する。CoPP は IF に関係なく自分宛ての通信だけに適用する。
- CoPP とハードニング（sec-harden）: ハードニングは不要なサービスを止め、管理のアクセスを絞る（`access-class` など）。CoPP はそれでも届く自分宛ての通信の量を制限する。
- CoPP と QoS（ポリシング）: 同じ police の書き方を使うが、QoS は通過の通信、CoPP は CPU 宛ての通信に適用する。

## 7. 適用箇所と対向で合わせる設定
- インターネット接続ルータ、コア・ディストリビューションの L3 スイッチ。
- 対向の値と合わせるもの: BGP のピアのアドレス、OSPF の隣接のサブネット、管理セグメントのアドレス、NTP・SNMP・RADIUS のサーバのアドレス。これが変わったら CoPP の ACL も変える。
- レート: 機器の CPU 性能と、正当な通信の量（カウンタで測る）から決める。

## 8. 確認方法
- Cisco IOS: `show policy-map control-plane`（クラスごとの一致したパケット数、conform と exceed の数）。exceed が増えているクラスが、制限を超えた通信。
- Catalyst 9000: `show platform hardware fed switch active qos queue stats internal cpu policer`（キューごとの名前、レート、Drop の bytes と frames）。何回か実行して Drop が増え続けているかを見る（Cisco の文書）。
- 隣接が落ちたときに、CPU の使用率（`show processes cpu sorted`）と合わせて CoPP の破棄を確かめる。

## 9. 図にする動作
1. CoPP とは: 通過の通信と自分宛ての通信の違い、自分宛てだけが CoPP で分けられて CPU に届く。
2. CoPP がない場合: 大量の ICMP で CPU が埋まり、OSPF の Hello が処理されず隣接が落ちる（前後 2 コマ）。
3. クラスごとの扱い: BGP・管理は許可、ICMP はレート制限、残りは制限か破棄。
4. 段階的に入れる: 全部許可して数える → クラスを足す → 既定を破棄（3 コマ）。
5. カウンタの読み方: `show policy-map control-plane` の exceed の数。
6. 使用例の構成（3 章の HQ-R1、ISP・社内・管理セグメント）。

## 10. よくある誤り
- 洗い出しに漏れたプロトコル（NTP、RADIUS、BFD など）があり、class-default で破棄されて止まる。
- BGP のピアのアドレスを変えたのに CoPP の ACL を直さず、ピアが張れない。
- ICMP のレートを小さくし過ぎ、監視の ping が落ちて誤った障害の通知が出る（出典なし）。
- 通過の通信の攻撃を CoPP で止めようとする。
- Catalyst 9000 の system-cpp-policy のキューを無効にし、CPU が過負荷になる（Cisco の文書の注意）。

## 11. 出典
- RFC 6192 Protecting the Router Control Plane（1 章 制御プレーンがソフトウェアで動くこと、3.1 節 許可する通信とレートの例、3.2 節 転送プレーンのフィルタとカウンタ、3.3 節 段階的に入れる、4 章 なりすましは止められない、付録 A.1 Cisco IOS の設定例）
- Cisco: Troubleshoot Control Plane Operations on Catalyst 9000 Switches（Document ID 221841。既定の system-cpp-policy、キューごとの policer、`show platform hardware fed ... cpu policer` の列と例、レートの変更、キューを無効にするときの注意）
- 出典なし（一般的な構成として書いたもの）: 使用例の値（RFC の例をもとに作った）、監視の ping の誤った通知、`show processes cpu sorted` との組み合わせ。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーでは置き場所が決まっていない）。ハードニングは sec-harden、ACL は sec-acl、ポリシングは svc-qos にある。
- 抜け: 全部（新規）。
