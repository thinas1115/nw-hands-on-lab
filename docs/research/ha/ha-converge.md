# ha-converge: 切替時間（収束）

## 1. 定義・規格
収束（コンバージェンス）は、障害や復旧のあとに、関係するすべての機器の転送表が新しいトポロジに合った状態になるまでの過程。切替時間は、障害の発生から通信が戻るまでの時間で、検知・通知・計算・転送表の書き換えの合計になる。

## 2. できること・制約
- 内訳ごとにタイマや方式を選んで、切替時間を目標（例: 1 秒以内）に収められる。
  - 制約: 検知を速くすると誤検知と CPU 負荷が増える。計算の待ち（SPF の throttle）を短くすると、障害が続いたときに計算を繰り返す。
- 実測で、設計どおりの時間で切り替わるかを確かめられる。
  - 制約: ping の間隔（既定 1 秒、Windows）より細かい時間は測れない。細かく測るにはトラフィックジェネレータで欠落したパケット数を数える。

## 3. 使用例（一般的な構成）
- 構成: 本社のコア 2 台と WAN ルータ 2 台が OSPF。拠点への経路は WAN1 経由が主、WAN2 経由が予備。
- 設定（全ルータ）:
  ```
  interface GigabitEthernet0/1
   bfd interval 300 min_rx 300 multiplier 3
   ip ospf bfd
  router ospf 1
   timers throttle spf 50 200 5000
   timers throttle lsa 50 200 5000
  ```
- 結果: WAN1 の回線（L2 スイッチ経由で IF は up のまま）の障害を BFD が約 0.9 秒で検知し、OSPF の隣接を落とす。LSA の生成と SPF の計算が 50 ms 後に始まり、約 1〜2 秒で WAN2 経由に切り替わる。BFD なしでは Dead 40 秒を待つ。

## 4. 導入の目的（ないと起きる問題）
- 既定のタイマのままだと、IF が up のまま起きる障害の検知に OSPF で最大 40 秒、BGP で最大 180 秒かかり、その間通信が止まる。
- 切替時間の内訳を知らないと、どのタイマを短くすれば目標に届くのかが分からない。

## 5. 動作
- 内訳: ①検知（IF ダウン: 数 ms〜、BFD: interval × multiplier、Hello/Dead: 数十秒）②通知（LSA の生成と flooding、BGP の UPDATE/WITHDRAW）③計算（SPF、BGP のベストパス）④転送表の書き換え（RIB → FIB、ハードウェアへの書き込み、経路数に比例）。
- IF ダウンの検知: 光の受信が止まるとすぐに down になる。carrier-delay（既定は機種による）と debounce があると遅れる。
- OSPF: LSA throttle（初回の待ち、次からの待ち、最大の待ち）、SPF throttle（同）。Cisco IOS の既定は spf 5000 10000 10000（ms）の機種が多い（バージョンで異なる）。
- STP: 802.1D は最大 50 秒（Max Age 20 + Forward Delay 15 × 2）、RSTP（802.1w）は proposal/agreement で 1 秒未満〜数秒。
- FHRP: HSRP 既定 Hold 10 秒、ミリ秒タイマにすると 1 秒未満。
- BGP: Hold 180 秒（既定）、BFD で 1 秒未満。経路数が多いと FIB の書き換えに時間がかかる（BGP PIC で予備の経路を先に FIB に入れておく）。

## 6. 類似技術との違い
- 収束時間と切替時間: 切替時間は利用者から見た通信の断の時間、収束時間は全機器の表が揃うまで。
- 検知を速くする方法（BFD）と、計算を速くする方法（SPF throttle）と、計算を省く方法（LFA・BGP PIC の予備経路を先に入れる）。

## 7. 適用箇所と対向で合わせる設定
- BFD の間隔、OSPF の Hello/Dead は両端で合わせる。
- 目標の切替時間は、いちばん遅い内訳で決まる（BFD を入れても STP が 802.1D なら 30〜50 秒）。経路上のすべての層で揃える。

## 8. 確認方法
- 実測: 端末から 0.1 秒間隔の ping（Linux `ping -i 0.1`）か、トラフィックジェネレータで送り、障害の前後で欠落したパケット数 × 送信間隔 ≒ 切替時間。
- `show ip ospf | include SPF`（SPF schedule delay、Minimum hold time、Maximum wait time）、`show ip ospf statistics`（SPF の実行時間）。
- `show bfd neighbors`、`show spanning-tree summary`（Mode rapid-pvst）。
- ログの時刻（`%OSPF-5-ADJCHG ... from FULL to DOWN`、`%BFD-6-BFD_SESS_DESTROYED`）を NTP でそろえた機器間で比べる。

## 9. 図にする動作
1. 切替時間の内訳（検知 → 通知 → 計算 → FIB 書き換え）を時間の軸で並べる。
2. 同じ障害で、BFD なし（Dead 40 秒）と BFD あり（0.9 秒）の比較。
3. STP（802.1D 30〜50 秒）と RSTP（1 秒未満）の切替の比較。
4. 実測: 0.1 秒間隔の ping の欠落数から切替時間を求める。
5. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- BFD を入れたが、STP や FHRP の既定タイマがそのままで、全体の切替時間が変わらない。
- 1 秒間隔の ping で「1 回落ちた = 1 秒」と判断する（実際は 0〜2 秒）。
- 復旧時（切り戻し）の時間を測らない。preempt delay がないと、経路が揃う前に戻って断が起きる。
- 機器の時刻がずれたままログを並べる。

## 11. 出典
- RFC 5880 / 5881 BFD
- Cisco IOS IP Routing: OSPF Configuration Guide（OSPF Shortest Path First Throttling、OSPF Link-State Advertisement Throttling）
- IEEE 802.1D-2004（RSTP を含む）
- Cisco: Understanding Rapid Spanning Tree Protocol (802.1w)（Document ID 24062）

## 12. 教材の今の節と抜け
- 今: 基本[切替時間の内訳 / 代表的なタイマ / 実測する]、仕組み[収束の内訳]、設計[目標の決め方]
- 抜け: 「収束とは」（何が揃えば通信が戻るか）、BFD 有無の時間の比較、ping の間隔と測定の誤差、切り戻しの時間。
