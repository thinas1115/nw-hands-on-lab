# svc-qos: QoS

## 1. 定義・規格
QoS（Quality of Service）は、パケットを種類（クラス）に分け、混雑したリンクの出力で、クラスごとに送信の順番・帯域・破棄の優先度を変える仕組み。IP ヘッダの DSCP は RFC 2474、DiffServ の構成は RFC 2475、EF は RFC 3246、AF は RFC 2597。L2 の優先度は IEEE 802.1Q の PCP（CoS）。

## 2. できること・制約
- 出力 IF のキューが混んだとき、音声などのクラスを先に送り、遅延とジッタを小さくする（優先キュー、LLQ）。
  - 制約: 帯域そのものは増えない。混んでいないリンクでは効果がない。
- クラスごとに最低帯域を保証する（CBWFQ）。
  - 制約: 優先キューに入れすぎると、ほかのクラスが送れなくなる（優先キューは上限を付ける）。
- 受信時に DSCP を付け直し（マーキング）、ポリシングで上限を超える分を破棄・付け替える。
  - 制約: マーキングを信用する境界（trust boundary）を決めないと、端末が勝手に高い優先度を付ける。

## 3. 使用例（一般的な構成）
- 構成: 拠点ルータ R1 の WAN 回線 100 Mbit/s。IP 電話（DSCP EF）と業務アプリ（AF31）、その他（0）。
- 設定（R1、要点）:
  ```
  class-map match-any VOICE
   match dscp ef
  class-map match-any BIZ
   match dscp af31
  policy-map WAN-OUT
   class VOICE
    priority percent 20
   class BIZ
    bandwidth percent 40
   class class-default
    fair-queue
  interface GigabitEthernet0/1
   service-policy output WAN-OUT
  ```
- 結果: WAN が混んでも、音声は優先キューで先に送られ（20 Mbit/s まで）、業務アプリは 40 Mbit/s を保証される。残りの帯域は他のクラスが使う。

## 4. 導入の目的（ないと起きる問題）
- 大きなファイル転送で WAN のキューが埋まると、音声のパケットがキューで待たされ、遅延・ジッタ・破棄で通話が途切れる。
- 重要な業務アプリと動画の閲覧が同じ扱いになり、業務アプリが遅くなる。

## 5. 動作
- 分類とマーキング: 入口（アクセススイッチ・ルータの受信 IF）で ACL・NBAR などで分類し、DSCP（6 bit、IP ヘッダの ToS バイトの上位）を付ける。EF = 46、AF31 = 26、CS3 = 24、既定 = 0。
- キューイング: 出力 IF の送信が詰まると、パケットはクラスごとのキューに入り、スケジューラが順番を決める。優先キュー（LLQ）は常に先に送り、ほかのキューは bandwidth の比率で送る。
- 破棄: キューが一杯になると末尾から破棄する（テールドロップ）。WRED はキューが埋まり始めた段階で、低い優先度のパケットから確率的に破棄し、TCP の送信量を下げる。
- シェーピング: 契約速度より速い IF（1 Gbit/s の IF で 100 Mbit/s 契約）では、shape で出力を 100 Mbit/s に抑えてから、その中で QoS を効かせる（キューを自分の機器に作る）。
- ポリシング: 上限を超えたパケットを破棄するか、DSCP を下げる。

## 6. 類似技術との違い
- 優先キュー（LLQ）と帯域保証（CBWFQ）: 先に送るか、比率で送るか。
- シェーピングとポリシング: 超えた分をキューで待たせるか、破棄・付け替えるか。
- DSCP と CoS: L3（IP ヘッダ）と L2（802.1Q タグ）の優先度。タグのない区間では CoS は運ばれない。
- QoS と帯域の増速: QoS は混雑時の配分を変えるだけで、平均の使用率が回線速度を超えるなら増速が必要。

## 7. 適用箇所と対向で合わせる設定
- 経路上の全機器で同じクラスの定義（DSCP の値）を使う。WAN の事業者がマーキングを書き換えないか確かめる。
- 混雑するのは速い区間から遅い区間へ出る所（LAN → WAN）なので、そこの出力に付ける。対向側（本社 → 拠点の向き）にも付ける。
- 信用する境界: IP 電話は信用し、PC のマーキングは付け直す。

## 8. 確認方法
- `show policy-map interface Gi0/1 output`（クラスごとの Classified packets、Match、Queueing の queue limit / (queue depth/total drops/no-buffer drops)、Priority の Exceeded drops）。
- `show interfaces Gi0/1`（Total output drops、output queue の長さ）。
- キャプチャで DSCP の値（Differentiated Services Field: 0xb8 = EF）を確かめる。

## 9. 図にする動作
1. QoS とは: 混雑した出力 IF で、音声を先に送る。
2. 分類とマーキング: 入口で DSCP を付け、経路上の機器がその値でクラスを決める。
3. キューイング: クラスごとのキューとスケジューラ（優先キュー・帯域の比率）。
4. キューが一杯になったときのテールドロップと WRED。
5. シェーピング: 1 Gbit/s の IF から 100 Mbit/s の回線へ出す前に出力を抑える。
6. 使用例の構成（3 章の機器・設定の結果、show policy-map の読む位置）。

## 10. よくある誤り
- 混雑しない LAN 側に QoS を設定し、混雑する WAN 側の出力に設定しない。
- IF が回線契約より速いのにシェーピングをせず、混雑が事業者の網の中で起きて QoS が効かない。
- 優先キューに上限なしで多くのトラフィックを入れ、ほかのクラスが送れない。
- 途中の機器が DSCP を 0 に書き換えて、下流でクラスが分からない。

## 11. 出典
- RFC 2474 Definition of the Differentiated Services Field (DS Field) in the IPv4 and IPv6 Headers
- RFC 2475 An Architecture for Differentiated Services
- RFC 3246 An Expedited Forwarding PHB、RFC 2597 Assured Forwarding PHB Group
- RFC 4594 Configuration Guidelines for DiffServ Service Classes
- Cisco IOS QoS Configuration Guide: Modular QoS CLI、Congestion Management

## 12. 教材の今の節と抜け
- 今: 基本[分類とマーキング / キューイング / QoS が効く場所]、仕組み[送信の順番 / 溢れたときの破棄]、設計[クラスの決め方]
- 抜け: 「QoS とは」の図、シェーピング、show policy-map interface の読む位置。
