# dc-cloud: データセンタ・クラウド接続

## 1. 定義・規格
データセンタ（DC）の NW は、サーバ間の通信を多数の経路で運ぶリーフ・スパイン（Clos）構成と、L3 の NW の上に L2 を延ばす VXLAN（RFC 7348）・EVPN（RFC 7432、RFC 8365）で作るのが一般的。クラウド接続は、社内の NW とクラウドの仮想 NW（AWS の VPC、Azure の VNet）を、専用線サービス（AWS Direct Connect、Azure ExpressRoute）またはインターネット VPN（IPsec）でつなぎ、BGP で経路を交換すること。

## 2. できること・制約
- リーフ・スパインで、どのサーバ間も同じホップ数で通信し、ECMP ですべてのスパインを使う。
  - 制約: リーフとスパインの間はすべてつなぐので、スパインのポート数がリーフの台数の上限になる。
- VXLAN で、L3 の NW（アンダーレイ）の上に L2 のセグメント（オーバーレイ）を延ばす。STP を使わない。
  - 制約: 50 バイトのヘッダが付くので、アンダーレイの MTU を 1550 以上（一般に 9000 前後）にする。
- EVPN で、VTEP の間で MAC・IP の対応を BGP で配り、不明なユニキャストのフラッディングを減らす。
  - 制約: BGP の設計（ルートリフレクタ、route target）が必要。
- クラウドと専用線・VPN でつなぎ、BGP で経路を交換し、主副を切り替える。
  - 制約: クラウド側で受け取る経路数に上限がある（AWS の Direct Connect の private VIF は 100 経路など）。

## 3. 使用例（一般的な構成）
- 構成: 本社ルータ HQ-R1（AS 65001）が AWS と Direct Connect（主）とサイト間 VPN（副）でつながる。VPC は 10.100.0.0/16、AWS 側の AS は 64512。
- 設定（HQ-R1、抜粋）:
  ```
  router bgp 65001
   neighbor 169.254.10.1 remote-as 64512      ! Direct Connect
   neighbor 169.254.20.1 remote-as 64512      ! VPN（トンネル 1）
   address-family ipv4
    network 10.1.0.0 mask 255.255.0.0
    neighbor 169.254.10.1 route-map DX-IN in      ! local-preference 200 で行きを Direct Connect に
  ```
- 結果: 行き（社内 → VPC）は local-preference の高い Direct Connect の経路を使う。帰り（VPC → 社内）は、AWS が同じ 10.1.0.0/16 を Direct Connect と VPN から受け、Direct Connect を優先する。Direct Connect が切れると BGP のネイバーが落ち、両方向とも VPN 側の経路で通信が続く。

## 4. 導入の目的（ないと起きる問題）
- 3 層構成（コア・ディストリビューション・アクセス）の DC で、サーバ間の通信が増え、上位の機器と STP でブロックされたリンクがボトルネックになる。
- 仮想マシンを別のラックへ移すと、IP アドレスを変えなければならない（L2 が延びていない）。
- クラウドとの接続が 1 本だけで、切れると業務が止まる。主副の経路を決めず、行きと帰りで違う回線を通る。

## 5. 動作
- リーフ・スパイン: 各リーフはすべてのスパインにつながる。リーフ間の通信はリーフ → スパイン → リーフの 2 ホップ。アンダーレイは OSPF や eBGP で、等コストの経路を ECMP で分散する。
- VXLAN: VTEP（リーフ）が L2 フレームに VXLAN ヘッダ（VNI 24 ビット = 約 1600 万）、UDP（宛先ポート 4789）、外側の IP・Ethernet ヘッダを付けて、宛先の VTEP へ送る。付加は 50 バイト。
- EVPN の経路タイプ: Type 2（MAC / IP の通知）、Type 3（BUM を受け取る VTEP の通知、IMET）、Type 5（IP プレフィックス、RFC 9136）。VTEP は Type 2 で相手の MAC と VTEP の対応を学習する。
- クラウドとの BGP: Direct Connect・VPN とも、クラウド側の仮想ゲートウェイと eBGP を張る。AWS は同じ経路を複数の接続から受けた場合、Direct Connect を VPN より優先し、同じ種類の中では AS パスの短い経路を選ぶ。

## 6. 類似技術との違い
- リーフ・スパインと 3 層構成: 3 層は南北（利用者 ⇔ サーバ）の通信向け、リーフ・スパインは東西（サーバ ⇔ サーバ）の通信向け。
- VXLAN と VLAN: VLAN は 12 ビット（4094 個）で L2 の NW の中だけ。VXLAN は 24 ビットで L3 を越えて延ばせる。
- 専用線サービスとインターネット VPN: 専用線は帯域と遅延が安定し費用が高い。VPN はインターネットを経由するので費用は低いが、品質はインターネットに依存する。
- SaaS の出口: 本社からまとめて出す構成と、拠点から直接出す構成（ローカルブレイクアウト）。直接出す場合は、セキュリティの検査をクラウドのサービス（SSE）や拠点の機器で行う。

## 7. 適用箇所と対向で合わせる設定
- VXLAN: すべての VTEP で、VNI と VLAN の対応、アンダーレイの MTU をそろえる。
- EVPN: route target・route distinguisher の付け方、ルートリフレクタ（スパイン）とのネイバー。
- クラウド: BGP の AS 番号、ネイバーのアドレス（169.254.x.x のリンクローカル）、認証の鍵、広報する経路。VPN の場合は IPsec の暗号方式と事前共有鍵も合わせる。

## 8. 確認方法
- アンダーレイ: `show ip route` で、他のリーフの Loopback へスパインの数だけ ECMP の経路があるか。
- VXLAN / EVPN（NX-OS）: `show nve peers`（相手の VTEP と State Up）、`show bgp l2vpn evpn`（Type 2 / 3 の経路）。
- クラウド: `show ip bgp summary`（ネイバーの State/PfxRcd）、`show ip bgp 10.100.0.0`（Direct Connect 経由が best か）。クラウド側のルートテーブル。

## 9. 図にする動作
1. DC・クラウド接続とは: DC のリーフ・スパインと、社内とクラウドを専用線・VPN でつなぐ全体像。
2. リーフ・スパインと ECMP（リーフ間の 2 ホップの経路が複数）。
3. VXLAN のカプセル化（元のフレーム + VXLAN + UDP + IP + Ethernet、50 バイト）。
4. EVPN の Type 2 で、VTEP が相手の MAC と VTEP の対応を学習する。
5. クラウドとの主副の切替（Direct Connect が切れて VPN へ）。
6. SaaS への出口（本社から出す / 拠点から直接出す）。
7. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- アンダーレイの MTU を 1500 のままにし、VXLAN でカプセル化した大きなフレームが破棄される。
- クラウドとの主副で、行き（社内 → クラウド）だけ主を決め、帰り（クラウド → 社内）の経路を決めない。
- クラウドへ広報する経路が上限を超え、BGP のネイバーが落ちる。
- 拠点から SaaS へ直接出す構成で、セキュリティの検査をしない経路ができる。

## 11. 出典
- RFC 7348 Virtual eXtensible Local Area Network (VXLAN)
- RFC 7432 BGP MPLS-Based Ethernet VPN
- RFC 8365 A Network Virtualization Overlay Solution Using EVPN
- RFC 9136 IP Prefix Advertisement in EVPN
- AWS Direct Connect User Guide / AWS Site-to-Site VPN User Guide（経路の優先順位、経路数の上限）
- Microsoft Azure ExpressRoute Documentation

## 12. 教材の今の節と抜け
- 今: 基本[リーフ・スパイン / VXLAN / EVPN / クラウドとの接続 / SaaS への出口]、仕組み[VXLAN / EVPN の経路タイプ]、設計[クラウドとの経路]
- 抜け: 「DC・クラウド接続とは」の全体像、主副の切替、使用例の構成。
