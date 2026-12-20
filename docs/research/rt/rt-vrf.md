# rt-vrf: VRF / MPLS L3VPN

## 1. 定義・規格
VRF（Virtual Routing and Forwarding）は、1 台のルータの中に独立した経路表と転送表を複数作り、IF ごとにどの経路表を使うかを決める機能。MPLS L3VPN（BGP/MPLS IP VPN、RFC 4364）は、通信事業者などが PE ルータの VRF と MP-BGP（RFC 4760）・MPLS のラベルを使い、複数の顧客の拠点間の経路を、重なったアドレスのまま分けて転送する方式。

## 2. できること・制約
- 同じアドレス（例 10.0.0.0/8）を使う複数の網を、1 台のルータの中で混ぜずに扱える。
  - 制約: VRF どうしは既定では通信できない。つなぐには経路のリーク（route-target の import、スタティック）か、FW を経由させる。
- 管理網・業務網・ゲスト網などを経路のレベルで分ける（VRF-lite: MPLS を使わず、VRF とサブインターフェースだけで分ける）。
  - 制約: VRF-lite で複数のルータをまたぐときは、ルータ間のリンクを VRF ごとに用意（VLAN のサブインターフェース）し、VRF ごとにルーティングを動かす必要がある。
- L3VPN では、顧客は自社の拠点ルータ（CE）で PE と経路を交換するだけで、拠点間の経路を事業者網が運ぶ。
  - 制約: 事業者網の中の経路と冗長は事業者が決める。顧客側から見えるのは PE と CE の間だけ。

## 3. 使用例（一般的な構成）
- 構成: 本社の L3 スイッチで、業務網（VRF なし = global）と機器管理網（VRF MGMT）を分ける。管理用の VLAN 99 と、監視サーバのある VLAN 999 だけを MGMT に入れる。
- 設定:
  ```
  vrf definition MGMT
   address-family ipv4
  interface Vlan99
   vrf forwarding MGMT
   ip address 10.99.0.1 255.255.255.0
  interface Vlan999
   vrf forwarding MGMT
   ip address 10.99.9.1 255.255.255.0
  ip route vrf MGMT 0.0.0.0 0.0.0.0 10.99.9.254
  logging host 10.99.9.10 vrf MGMT
  ```
- 結果: 業務網の経路表（show ip route）には 10.99.0.0/16 がなく、業務網の PC から機器の管理アドレスへは経路がないので届かない。監視サーバは VRF MGMT の中で機器と通信する。syslog も MGMT から送られる。

## 4. 導入の目的（ないと起きる問題）
- 合併・委託先の網など、アドレスが重なる網を 1 つの経路表に入れると、どちらかの経路しか使えない。
- 管理網と業務網を ACL だけで分けると、ACL の誤りで経路ごと見えてしまう。経路表を分ければ、経路がない網へは転送されない。

## 5. 動作
- VRF の作成と割り当て（Cisco IOS）: `vrf definition A` → `address-family ipv4` → IF に `vrf forwarding A`（既存の IP アドレスは削除されるので、後から付け直す）。
- 各 VRF は自分の RIB / FIB を持ち、その VRF の IF で受けたパケットは、その VRF の経路表だけで転送される。
- L3VPN の要素（RFC 4364）:
  - CE（顧客のルータ）、PE（事業者の境界ルータ、VRF を持つ）、P（事業者網の中のルータ、顧客の経路を持たない）。
  - RD（Route Distinguisher）: 顧客の IPv4 経路の前に付ける 8 バイトの値。RD + IPv4 = VPNv4 アドレスになり、顧客間でアドレスが重なっても MP-BGP の中で別の経路として扱える。経路をどの VRF に入れるかは決めない。
  - RT（Route Target）: 経路に付ける拡張コミュニティ。PE は export で RT を付けて送り、受け取った経路の RT が自分の VRF の import と一致すれば、その VRF に入れる。拠点間の接続関係（フルメッシュ、ハブアンドスポーク）は RT で決める。
  - ラベル: PE は VPN ラベル（どの VRF 宛か）を MP-BGP で配り、事業者網の中は LDP（RFC 5036）などで配った転送ラベル（相手の PE 宛）を外側に付ける。P ルータは外側のラベルだけを見て転送する。
- PE と CE の間のルーティング: スタティック、eBGP、OSPF など。PE の中では VRF ごとのプロセス（address-family ipv4 vrf A）で動く。

## 6. 類似技術との違い
- VRF と VLAN: VLAN は L2 のブロードキャストドメインを分ける。VRF は L3 の経路表を分ける。VRF-lite ではリンクを VLAN で分け、VLAN ごとに VRF を割り当てる。
- RD と RT: RD は経路を区別するための値、RT はどの VRF に入れるかを決める値。同じ値を設定することが多いので混同しやすい。
- L3VPN と L2VPN（VPLS、EVPN）: L3VPN は事業者と経路を交換する。L2VPN は拠点間を L2 でつなぎ、事業者は顧客の経路を持たない。
- L3VPN と IPsec VPN（sec-vpn）: L3VPN は事業者網の中で分ける（暗号化しない）。IPsec はインターネット上で暗号化する。

## 7. 適用箇所と対向で合わせる設定
- VRF-lite: リンクの両端で、同じ VLAN（サブインターフェース）を同じ VRF に割り当てる。ルーティングも VRF ごとに設定する。
- L3VPN: 拠点の CE と PE の間で、ルーティングの方式・AS 番号（eBGP）・アドレスを事業者の仕様に合わせる。事業者の網の中の RD / RT は事業者が決める。
- VRF の中で使う管理系の通信（ping、SNMP、syslog、TACACS+、NTP）は、送信元の VRF を指定する必要がある（`ping vrf MGMT`、`logging host x.x.x.x vrf MGMT`）。

## 8. 確認方法
- `show vrf`（VRF 名、RD、所属する IF）。
- `show ip route vrf A`（VRF A の経路表）。`show ip route` は既定の経路表（global）だけを表示する。
- `ping vrf A 10.1.1.1`、`traceroute vrf A 10.1.1.1`。
- PE: `show bgp vpnv4 unicast all`（Route Distinguisher ごとの経路）、`show bgp vpnv4 unicast vrf A 10.1.1.0`（RT、ラベル）、`show mpls forwarding-table`、`show mpls ldp neighbor`。

## 9. 図にする動作
1. 1 台のルータの中に経路表が 2 つあり、同じ 10.0.0.0/8 を別々に持つ。
2. IF ごとに VRF が決まり、受けたパケットはその VRF の経路表だけで転送される。
3. VRF-lite で 2 台のルータをまたぐ（サブインターフェースで VRF ごとのリンク）。
4. L3VPN: CE → PE（VRF）→ P → PE → CE の経路の流れ（MP-BGP、RD・RT）。
5. L3VPN のパケット: 2 段のラベル（外側 = 転送ラベル、内側 = VPN ラベル）が付いて事業者網を通り、PE で外れる流れ。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- `vrf forwarding` を後から入れて、IF の IP アドレスが消える。
- `show ip route` に経路がないと判断し、VRF の経路表を見ていない。
- 管理系の通信（syslog・SNMP・NTP）で VRF の指定を忘れ、届かない。
- RD と RT を同じものと考え、RT の import / export を合わせずに経路が入らない。

## 11. 出典
- RFC 4364 BGP/MPLS IP Virtual Private Networks (VPNs)
- RFC 4760 Multiprotocol Extensions for BGP-4
- RFC 4360 BGP Extended Communities Attribute（Route Target）
- RFC 5036 LDP Specification
- RFC 3031 Multiprotocol Label Switching Architecture
- Cisco IOS XE: MPLS Layer 3 VPNs Configuration Guide

## 12. 教材の今の節と抜け
- 今: 基本[VRF / MPLS L3VPN / 設定の落とし穴]、仕組み[L3VPN の経路とラベル]、リード[分ける方式の選び方]
- 抜け: 「VRF とは」（経路表を分けると何に困らなくなるか）、VRF-lite で複数台をまたぐ構成、VRF 間の通信の方法、管理系の通信の VRF 指定、RD と RT の違いを分けた図。
