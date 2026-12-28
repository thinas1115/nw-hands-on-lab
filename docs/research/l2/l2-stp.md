# l2-stp: STP / RSTP

## 1. 定義・規格
STP（Spanning Tree Protocol）は、冗長な経路を持つ L2 ネットワークで、一部のポートをブロックしてループのない木構造にするプロトコル（IEEE 802.1D）。RSTP（Rapid STP）は、ポートの役割と提案・合意の手順で、切替を数秒から 1 秒未満に短くしたもの（IEEE 802.1w、現在は 802.1Q に統合）。Cisco の Rapid PVST+ は VLAN ごとに RSTP を動かす実装。

## 2. できること・制約
- スイッチ間を冗長に配線しても、ループ（ブロードキャストストーム・MAC フラップ）を防げる。
  - 制約: ブロックしたリンクは平常時に使われない（帯域の半分が待機）。VLAN ごとにルートを分けるか、LAG・MC-LAG で両方を使う。
- リンクやスイッチの障害時に、ブロックしていたポートを転送に切り替えて通信を戻す。
  - 制約: 802.1D は 30〜50 秒かかる。RSTP でも、ポイントツーポイントでない（半二重）リンクや、相手が 802.1D のときは遅い。
- ルートブリッジの位置を設計で決められる（priority）。
  - 制約: 決めないと、MAC アドレスの一番小さい（古い機種のことが多い）スイッチがルートになり、トラフィックが遠回りする。

## 3. 使用例（一般的な構成）
- 構成: CORE1・CORE2（L3 スイッチ）の下に、アクセス SW1 を両方へ 1 本ずつ接続。VLAN 10・20。
- 設定:
  ```
  spanning-tree mode rapid-pvst
  ! CORE1
  spanning-tree vlan 10,20 root primary      ! priority 24576
  ! CORE2
  spanning-tree vlan 10,20 root secondary    ! priority 28672
  ! SW1 の端末ポート
  interface range Gi1/0/1 - 40
   spanning-tree portfast
   spanning-tree bpduguard enable
  ```
- 結果: CORE1 がルート。SW1 の CORE1 向き（Gi1/1/1）がルートポート、CORE2 向き（Gi1/1/2）は代替ポート（Alternate、ブロック）。CORE1 向きのリンクが切れると、Gi1/1/2 がすぐにルートポートになり転送を始める（1 秒未満）。

## 4. 導入の目的（ないと起きる問題）
- L2 にループがあると、ブロードキャストが TTL なしで回り続けてリンクの帯域を使い切る（ブロードキャストストーム）。スイッチの MAC テーブルの同じ MAC のポートが頻繁に変わり（MAC フラップ）、CPU 使用率が上がり、その VLAN のすべての通信が止まる。
- 端末側で利用者が 2 つのポートをケーブルでつないだだけでも、ループになる。

## 5. 動作
- ルートブリッジの選出: BPDU に含まれるブリッジ ID（priority 4 ビット × 4096 + VLAN 番号 + MAC）が一番小さいスイッチ。priority の既定は 32768。
- ポートの役割（RSTP）:
  - ルートポート: ルートまでのコスト（パスコスト。1G = 4、10G = 2、IEEE の短い方式）が最小のポート。同じなら、送ってきた相手のブリッジ ID、ポート ID の小さい方。
  - 指定ポート: 各セグメントで、ルートに近い側のポート（ルートのポートはすべて指定ポート）。
  - 代替ポート: ルートポートの予備（ブロック）。
  - バックアップポート: 同じセグメントへの 2 本目（ハブ接続時、まれ）。
- ポートの状態（RSTP）: Discarding・Learning・Forwarding。
- 提案と合意（RSTP）: 指定ポートになるポートが Proposal を送り、相手は自分の他のポートを一度ブロック（Sync）してから Agreement を返す。タイマを待たずに Forwarding になる（ポイントツーポイントリンクのとき）。
- BPDU: ルートが Hello 2 秒ごとに送り、各スイッチが中継する（RSTP では各スイッチが 2 秒ごとに送る）。3 回（6 秒）受けないと、隣の障害と判定する。
- トポロジ変更: Forwarding になったポートがあると TC（Topology Change）を広げ、各スイッチが MAC テーブルのエントリを消して学習し直す。
- 保護機能: PortFast（端末ポートをすぐ Forwarding）、BPDU Guard（PortFast のポートで BPDU を受けたら err-disabled）、Root Guard（そのポートの先からより優先度の高い BPDU を受けたら root-inconsistent でブロック）。

## 6. 類似技術との違い
- STP（802.1D）と RSTP（802.1w）: 802.1D は Listening 15 秒 + Learning 15 秒（+ Max Age 20 秒）で 30〜50 秒、RSTP は提案と合意で 1 秒未満。
- PVST+ / Rapid PVST+ と MST（802.1s）: PVST+ は VLAN ごとに 1 つの STP、MST は複数の VLAN をインスタンスにまとめる。
- STP と LAG・MC-LAG（l2-lag、l2-stack）: LAG・MC-LAG は複数のリンクを 1 本の論理リンクにして、STP にブロックさせずに両方使う。

## 7. 適用箇所と対向で合わせる設定
- 全スイッチで同じモード（rapid-pvst または mst）。混在すると、境界で 802.1D 互換の遅い動作になる。
- ルートブリッジはコア（GW のある L3 スイッチ）、セカンダリはもう 1 台のコア。FHRP の Active とルートを同じ機器にする。
- 端末ポートに PortFast と BPDU Guard、ルートの位置を守るためコアの下向きのポートに Root Guard。

## 8. 確認方法
- `show spanning-tree vlan 10`（Root ID の Priority・Address・`This bridge is the root`、各ポートの Role（Root/Desg/Altn）・Sts（FWD/BLK）・Cost）。
- `show spanning-tree summary`（モード、PortFast・BPDU Guard の既定、ブロックしているポートの数）。
- `show spanning-tree detail | include ieee|occur|from|is exec`（トポロジ変更の回数と、最後の変更がどのポートから来たか）。
- ループの兆候: `%SW_MATM-4-MACFLAP_NOTIF`（MAC フラップ）、IF の input rate の急増、CPU 使用率。

## 9. 図にする動作
1. ループとは: 冗長な配線でブロードキャストが回り続ける動作（ブロードキャストストーム、MAC フラップ）。
2. STP とは: ポートを 1 つブロックして木構造にした構成。
3. ルートブリッジの選出（ブリッジ ID の比較）。
4. ポートの役割の決め方（ルートポート → 指定ポート → 代替ポート、コストの計算）。
5. 提案と合意のシーケンス（Proposal → Sync → Agreement → Forwarding）。
6. リンク障害時の切替: 代替ポートがルートポートになる 2 コマ。
7. ルートの位置を決めなかったとき（古いスイッチがルートになり遠回り）と、決めたとき。
8. PortFast + BPDU Guard: 端末ポートでスイッチをつないだら err-disabled。
9. Root Guard: 下流から優先度の高い BPDU を受けてブロック。
10. `show spanning-tree` の出力の読み方。
11. 使用例の構成（3 章の CORE1・CORE2・SW1）。
12. スイッチ同士が BPDU を送り合う図と、BPDU の中の比較に使う値（ルートの ID・コスト・送信元の ID・ポートの ID）。
13. RSTP のポートの 3 つの状態（Discarding・Learning・Forwarding）と、BPDU 受信・MAC 学習・転送の可否。

## 10. よくある誤り
- ルートブリッジを設計せず、既定のまま運用する。
- FHRP の Active と STP のルートを別の機器にして、トラフィックがコア間を往復する。
- スイッチ間のポートに PortFast を設定する（ループの原因）。
- STP を止める（`no spanning-tree vlan`）。

## 11. 出典
- IEEE 802.1D-2004（STP・RSTP）、IEEE 802.1Q-2022（MSTP、Clause 13）
- Cisco: Understand Rapid Spanning Tree Protocol (802.1w)（Document ID 24062）
- Cisco: Spanning Tree PortFast BPDU Guard Enhancement（Document ID 10586）、Spanning Tree Protocol Root Guard Enhancement（Document ID 10588）
- Cisco Catalyst 9300 Layer 2 Configuration Guide（Configuring Spanning Tree Protocol）

## 12. 教材の今の節と抜け
- 今: 基本[ループとブロードキャストストーム / ルートブリッジとポートの役割 / ルートブリッジの設計 / 端末側のポートの保護]、mech[BPDU の形式 / ポートの役割の決め方 / 提案と合意]、design[方式とルートの置き方]
- 抜け: 「〇〇とは」の導入、障害時の切替のコマ、ルートを決めなかったときの遠回り、Root Guard の図、`show spanning-tree` の読み方、使用例。
