# rt-ospf-adj: OSPF 隣接・LSA

## 1. 定義・規格
OSPF（Open Shortest Path First、IPv4 は OSPFv2 RFC 2328、IPv6 は OSPFv3 RFC 5340）は、同じエリアのルータどうしがリンクの状態（LSA）を交換して同じデータベース（LSDB）を持ち、各ルータが SPF（ダイクストラ）で最短経路を計算するリンクステート型のルーティングプロトコル。隣接（adjacency）は、LSDB を同期する相手として確立した関係。

## 2. できること・制約
- リンクの障害を LSA で全ルータに知らせ、各ルータが経路を計算し直す。
  - 制約: 障害の検知は Hello と Dead（既定 40 秒）か IF のダウンに頼る。速くするには BFD（ha-track）。
- マルチアクセス網（Ethernet）では DR/BDR を選び、LSA の交換を DR に集める。
  - 制約: DR 以外どうし（DROTHER）は 2-Way で止まり、Full にならない（正常）。
- 隣接が確立する条件が多い（下の 4 章）。どれか 1 つが合わないと、ログが出ないまま隣接しないことがある。

## 3. 使用例（一般的な構成）
- 構成: 本社のコアスイッチ 2 台（CORE1・CORE2）と WAN ルータ 2 台が、同じ VLAN 100（10.255.100.0/24）の上で OSPF エリア 0 を動かす。
- 設定（CORE1）:
  ```
  router ospf 1
   router-id 10.255.255.1
   passive-interface default
   no passive-interface Vlan100
   network 10.0.0.0 0.255.255.255 area 0
  interface Vlan100
   ip ospf priority 200
  ```
- 結果: CORE1 が DR、CORE2（`ip ospf priority 100`）が BDR になる（WAN ルータは既定の 1）。WAN ルータは DR・BDR と Full、WAN ルータどうしは 2-Way（DROTHER）。端末側の VLAN は passive なので Hello を出さないが、サブネットは広告される。

## 4. 導入の目的（ないと起きる問題）
- スタティックでは、ルータの数・リンクが増えると経路の追加・変更が追いつかず、障害時の迂回も手で行うことになる。
- 隣接が確立しないと、その先の経路は一切学習されない。隣接のどの段階で止まっているかで原因が絞れる。

## 5. 動作
- パケット（IP プロトコル番号 89）: Hello、DBD（Database Description）、LSR（Link State Request）、LSU（Link State Update）、LSAck。Hello の宛先は 224.0.0.5（全 OSPF ルータ）。DR/BDR 宛は 224.0.0.6。
- Hello で一致が必要な値（RFC 2328 10.5）: エリア ID、Hello 間隔、Dead 間隔、ネットワークマスク（ポイントツーポイント以外）、オプションの E ビット（スタブエリアの設定）。ほかに認証の種類と鍵が一致しないと Hello が破棄される。ルータ ID は重複してはいけない。
- 既定のタイマ（Cisco IOS）: ブロードキャスト・ポイントツーポイントは Hello 10 秒 / Dead 40 秒、NBMA は 30 / 120 秒。
- 状態（RFC 2328 10.1、Cisco 13685）:
  - Down → Init（相手の Hello を受けたが、自分のルータ ID が相手の Hello に載っていない）→ 2-Way（自分の ID が載った Hello を受けた。双方向を確認）。
  - マルチアクセス網では 2-Way の時点で DR/BDR を選ぶ。DR・BDR とだけ次に進む。
  - ExStart（DBD のシーケンス番号と、どちらが送る側（primary）かをルータ ID の大小で決める）→ Exchange（LSA のヘッダだけを DBD で送り合う）→ Loading（足りない LSA を LSR で要求し、LSU で受け取る）→ Full（LSDB が一致）。
- DR/BDR の選出: OSPF プライオリティが大きいルータ、同じならルータ ID が大きいルータ。プライオリティ 0 は DR にならない。プリエンプトしない（後から優先度の高いルータが来ても、今の DR は変わらない）。
- DBD の MTU: DBD には IF の MTU が入っていて、受信側は自分の MTU より大きい値の DBD を受け取らない。MTU が違うと、MTU の小さい側が ExStart、大きい側が Exchange で止まる（Cisco 13684）。`ip ospf mtu-ignore` はこの確認を止めるだけで、大きいパケットの廃棄は解消しない。
- ネットワークタイプ: broadcast（DR あり）、point-to-point（DR なし、2 台だけのリンクで設定すると隣接が速い）。両端で揃えないと、Hello 間隔の違いや DR の有無で隣接が不安定になる。
- passive-interface: その IF で Hello を送受信しない。IF のサブネットは LSA で広告する。
- ルータ ID: `router-id` の設定値 → ループバック IF の一番大きい IP → 動いている IF の一番大きい IP の順に決まる。変えても、プロセスの再起動か機器の再起動まで反映されない（Cisco 23862）。
- コスト: 基準の帯域（Cisco の既定 100 Mbps）÷ IF の帯域。1 未満は 1。`auto-cost reference-bandwidth` で全台そろえて変える。

## 6. 類似技術との違い
- リンクステート（OSPF・IS-IS）とディスタンスベクタ（RIP）: リンクステートは全体の地図（LSDB）を持って自分で計算、ディスタンスベクタは隣から受け取った経路とメトリックだけを使う。
- 隣接（Full）と近隣（2-Way）: 近隣は Hello で互いを認識した状態、隣接は LSDB を同期した状態。
- OSPF と BGP: OSPF は組織内（IGP）、BGP は AS 間・大規模な経路の制御（EGP）。

## 7. 適用箇所と対向で合わせる設定
- 両端で合わせる: エリア ID、Hello / Dead、サブネットとマスク、認証、エリアの種類（stub / NSSA）、ネットワークタイプ、MTU。
- ルータ ID は全ルータで一意。ループバックのアドレスを `router-id` で明示する。
- 端末だけがつながる IF は passive-interface にする（不正な OSPF ルータとの隣接を防ぐ）。

## 8. 確認方法
- `show ip ospf neighbor`: Neighbor ID（相手のルータ ID）、Pri、State（FULL/DR、FULL/BDR、2WAY/DROTHER、EXSTART など）、Dead Time（0 に近づくと Hello が届いていない）、Address、Interface。
- `show ip ospf interface Gi0/1`: Area、Network Type、Cost、State（DR / BDR / DROTHER / POINT_TO_POINT）、Timer intervals（Hello 10, Dead 40）、Neighbor Count と Adjacent neighbor count。
- `debug ip ospf adj`、`debug ip ospf hello`（不一致の値がログに出る。例 Mismatched hello parameters）。
- ログ: `%OSPF-5-ADJCHG: Process 1, Nbr 2.2.2.2 on Gi0/1 from LOADING to FULL, Loading Done`。

## 9. 図にする動作
1. 状態遷移を 1 段ずつ（Hello の中身が変わっていく）。
2. DR/BDR: 4 台のマルチアクセス網で、DR・BDR とは Full、DROTHER どうしは 2-Way。
3. MTU 不一致: 小さい側が大きい DBD を受け取らず、ExStart と Exchange で止まる 2 台の状態。
4. Hello の値の不一致: どの値が違うと、どの状態で止まるか（Init で止まる、2-Way に進まない等）。
5. passive-interface: Hello を出さないが、サブネットは広告される。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。
7. OSPF とは: Hello で隣接 → LSA で LSDB を同期 → SPF で経路表、の 3 コマ。
8. ルータの IF とループバック IF、ルータ ID の決まる順番。
9. エリア 0 とエリア 1、境界の ABR。
10. IF の速度とコスト（基準の帯域が既定のときと変えたとき）。
11. 2 台の設定の後に、隣接（FULL）と経路（O の行）を順に確かめる。

## 10. よくある誤り
- DROTHER どうしの 2-Way を障害と判断する。
- MTU 不一致を mtu-ignore だけで済ませる。
- ルータ ID の重複（機器のコピー設定）で、LSA が上書きされ合う。
- 片側だけ point-to-point にする。

## 11. 出典
- RFC 2328 OSPF Version 2（10.1 Neighbor states、10.5 Receiving Hello Packets、10.6 Receiving Database Description Packets、9.4 Electing the DR）
- RFC 5340 OSPF for IPv6
- Cisco: OSPF Neighbor States（Document ID 13685）
- Cisco: Why Are OSPF Neighbors Stuck in Exstart/Exchange State?（Document ID 13684）
- Cisco: Troubleshooting Duplicate Router IDs with OSPF（Document ID 23862）

## 12. 教材の今の節と抜け
- 今: 基本[状態遷移 / Hello で確かめ合う項目 / passive-interface]、構築[設定値と根拠 / 投入前後の確認]、仕組み[パケットの種類と共通ヘッダ / Hello で確かめる項目 / DBD の交換と状態遷移 / LSA の新旧とフラッディング / SPF の計算]、設計[障害の検知方法]
- 抜け: 「OSPF とは」（リンクステートと LSDB、スタティックとの違い）、DR/BDR の選出とプリエンプトしないこと、ネットワークタイプの不一致、ルータ ID の重複、show ip ospf neighbor の各列の読み方。
