# ha-fhrp: FHRP（HSRP / VRRP）

## 1. 定義・規格
FHRP（First Hop Redundancy Protocol）は、複数のルータ・L3 スイッチで 1 つの仮想 IP アドレスと仮想 MAC アドレスを共有し、端末のデフォルトゲートウェイを冗長化するプロトコル。HSRP は Cisco 独自（RFC 2281 は Informational で HSRPv1 を記述）、VRRP は IETF 標準（VRRPv3: RFC 9568、RFC 5798 を置き換え）。

## 2. できること・制約
- 端末の設定（デフォルトゲートウェイ 1 つ）を変えずに、ゲートウェイの機器が止まっても別の機器が仮想 IP を引き継ぐ。
  - 制約: 引き継ぐまでに、Hello が届かなくなってからの待ち時間（HSRP 既定 10 秒、VRRPv3 既定 約 3 秒）がかかる。
- priority で平常時に転送する機器（HSRP: Active、VRRP: Master）を決め、preempt で復旧後に戻す。
  - 制約: 1 グループで転送するのは 1 台。上り方向の負荷分散は VLAN ごとに Active を分ける（または GLBP）。
- track で上流の IF や到達性を見て priority を下げ、切り替える（ha-track）。
  - 制約: track を付けないと、上流の回線が切れても Active のまま。

## 3. 使用例（一般的な構成）
- 構成: コア L3 スイッチ 2 台（CORE1・CORE2）が VLAN 10（10.1.10.0/24）のゲートウェイ。仮想 IP 10.1.10.1、CORE1 = 10.1.10.2、CORE2 = 10.1.10.3。
- 設定（CORE1）:
  ```
  interface Vlan10
   ip address 10.1.10.2 255.255.255.0
   standby version 2
   standby 10 ip 10.1.10.1
   standby 10 priority 110
   standby 10 preempt
   standby 10 track 1 decrement 20
  ```
- 結果: 平常時は CORE1（priority 110）が Active で、端末の 10.1.10.1 宛のフレームを受ける。CORE1 が止まると、Hold（10 秒）後に CORE2 が Active になり、仮想 MAC から Gratuitous ARP を出す。CORE1 が戻ると preempt で Active に戻る。

## 4. 導入の目的（ないと起きる問題）
- 端末のデフォルトゲートウェイは 1 つしか設定できない。ゲートウェイの機器が 1 台だと、その機器が止まると VLAN の全端末がほかのサブネットと通信できなくなる。
- ゲートウェイを 2 台にしても FHRP がないと、端末ごとにゲートウェイの IP を書き換える必要がある。

## 5. 動作
- 仮想 MAC: HSRPv1 0000.0c07.acXX（XX = グループ番号）、HSRPv2 0000.0c9f.fXXX、VRRP 0000.5e00.01XX（XX = VRID）。端末の ARP には仮想 MAC で応答する。
- Hello: HSRPv1 は 224.0.0.2（UDP 1985）、HSRPv2 は 224.0.0.102、VRRP は 224.0.0.18（IP プロトコル 112）。
- タイマ（既定）: HSRP Hello 3 秒、Hold 10 秒。VRRPv3 Advertisement 1 秒、Master_Down_Interval = 3 × Advertisement + Skew_Time（Skew = (256 − priority) × Advertisement / 256）。
- 選出: priority の大きい方（既定 100）、同じなら IP アドレスの大きい方。VRRP は仮想 IP を自分の実アドレスとして持つ機器（owner）が priority 255。
- preempt: HSRP は既定で無効、VRRP は既定で有効。無効のままだと、priority が高い機器が復旧しても Active に戻らない。
- 切替: Standby（Backup）は Hold の間 Hello を受けないと Active になり、仮想 MAC を送信元にした Gratuitous ARP を出す。スイッチの MAC アドレステーブルが新しい Active のポートに更新される。
- track: 監視対象が Down になると priority を decrement だけ下げる。相手の priority より低くなり、相手に preempt があると切り替わる。

## 6. 類似技術との違い
- HSRP と VRRP: 役割名（Active/Standby と Master/Backup）、既定の preempt、タイマ、仮想 MAC、標準か独自か。VRRP は実アドレスを仮想 IP にできる（owner）。
- GLBP: 1 つの仮想 IP に複数の仮想 MAC を割り当て、端末ごとに別の機器へ振り分ける（Cisco 独自）。
- FHRP とフローティングスタティック: FHRP は端末のゲートウェイの冗長化、フローティングはルータの経路の予備。
- FHRP とスタック・MLAG（VSS・vPC）: スタックは 2 台を 1 台として動かすので FHRP がいらない構成もある。vPC では HSRP の両方が転送する。

## 7. 適用箇所と対向で合わせる設定
- 同じグループの機器どうしで合わせる: グループ番号（VRID）、仮想 IP、バージョン、認証、タイマ（短くした場合）。
- STP のルートブリッジと Active を同じ機器にする（ブロックされたリンクを経由しないように）。VLAN ごとに Active を分けるなら STP のルートも同じように分ける。
- preempt を使うときは、復旧直後に経路が揃う前に戻らないよう delay（HSRP: preempt delay minimum）を設定する。

## 8. 確認方法
- `show standby brief`（Interface / Grp / Pri / P（preempt）/ State / Active / Standby / Virtual IP の列）。
- `show standby Vlan10`（Hello 時間、Hold 時間、Active router、Standby router、track の状態、状態の変化回数）。
- `show vrrp brief`（VRRP の Group / Pri / Own / State / Master addr）。
- 端末で `arp -a`（ゲートウェイの MAC が仮想 MAC か）。スイッチで `show mac address-table address 0000.0c9f.f00a`（仮想 MAC が今の Active のポートにあるか）。
- ログ: `%HSRP-5-STATECHANGE: Vlan10 Grp 10 state Standby -> Active`。

## 9. 図にする動作
1. 仮想 IP と仮想 MAC: 端末は 10.1.10.1 を ARP し、Active が仮想 MAC で応答する。
2. Active の故障で切り替わる流れ（Hello が届かない → Hold 経過 → Standby が Active → Gratuitous ARP → スイッチの MAC テーブル更新）の数コマ。
3. preempt の有無: CORE1 が復旧したときに Active が戻る場合と戻らない場合。
4. STP のルートと Active が別の機器のときに、上りの通信がブロックされたリンクを避けて遠回りする例。
5. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- HSRP で preempt を付け忘れ、priority を上げても Active が変わらない。
- 2 台でグループ番号・バージョン・認証が違い、両方が Active になる（Hello を互いに破棄）。
- STP のルートと Active が違う機器で、トラフィックがスイッチ間のリンクを余計に通る。
- 両方の機器の実アドレスや仮想 IP の重複。
- track を付けず、上流の回線が切れても Active のままで通信が止まる。

## 11. 出典
- RFC 9568 Virtual Router Redundancy Protocol (VRRP) Version 3 for IPv4 and IPv6（2024、RFC 5798 を置き換え）
- RFC 2281 Cisco Hot Standby Router Protocol (HSRP)
- Cisco IOS First Hop Redundancy Protocols Configuration Guide（Configuring HSRP: 既定 Hello 3 秒・Hold 10 秒、priority 100、preempt 無効）
- Cisco: Understand and Troubleshoot HSRP Problems in Catalyst Switch Networks（Document ID 10583）

## 12. 教材の今の節と抜け
- 今: 基本[仮想 IP / 切替の流れ / priority と preempt / STP とそろえる]、構築[投入の順番 / 切替の確認]、仕組み[HSRP と VRRP の中身 / Active が入れ替わるまで]、設計[方式の選び方]
- 抜け: 「FHRP とは」（ゲートウェイが 1 つしか書けない端末の制約）、仮想 MAC と ARP、Gratuitous ARP とスイッチの MAC テーブル更新、preempt の既定値の違い、両方 Active になる誤り。
