# rt-ospf-design: OSPF エリア・集約・コスト設計

## 1. 定義・規格
OSPF のルータをエリアに分け、エリア間では詳細な LSA の代わりに要約した経路だけを流すようにする設計と、リンクのコスト（メトリック）の決め方。規格は RFC 2328（エリア、LSA の種類）、RFC 3101（NSSA）。

## 2. できること・制約
- エリアを分けると、エリア内のリンクの変化は他のエリアで SPF の再計算を起こさない（Type 3 の経路の更新だけになる）。
  - 制約: エリア 0（バックボーン）を中心にした 2 階層だけ。非バックボーンのエリアどうしは、必ずエリア 0 を経由する。
- ABR で集約（`area range`）すると、他のエリアに流れる経路が減る。
  - 制約: 集約できるのは ABR（エリア間）と ASBR（外部経路、`summary-address`）だけ。エリアの中では集約できない。
- コストで、どのリンクを優先して使うかを決める。
  - 制約: 既定の参照帯域は 100 Mbps なので、100M 以上のリンク（1G・10G・100G）はすべてコスト 1 になり、区別されない。

## 3. 使用例（一般的な構成）
- 構成: 本社（エリア 0）と、拠点ごとのエリア（大阪 = エリア 1、福岡 = エリア 2）。拠点ルータが ABR。リンクは 10G・1G が混在。
- 設定（全ルータ共通と、大阪の ABR）:
  ```
  router ospf 1
   auto-cost reference-bandwidth 100000   ! 全ルータで同じ値。100G = 1、10G = 10、1G = 100
   area 1 stub                            ! 大阪エリアの全ルータ
   area 1 stub no-summary                 ! ABR だけ（totally stubby にする）
   area 1 range 10.2.0.0 255.255.0.0      ! ABR だけ
  ```
- 結果: 大阪エリアの中のルータには、エリア内の経路とデフォルトルート（ABR が出す Type 3）だけが入る。本社・福岡には大阪の経路が 10.2.0.0/16 の 1 本で入る（福岡は 10.4.0.0/16）。10G と 1G のリンクがあれば 10G（コスト 10）を優先して使う。

## 4. 導入の目的（ないと起きる問題）
- ルータが数百台の 1 エリアでは、どこかのリンクが上下するたびに全ルータが SPF を計算し直し、LSDB も大きくなる。
- コストを設計しないと、10G と 1G のリンクが同じコストになり、意図しない経路や ECMP になる。

## 5. 動作
- LSA の種類（OSPFv2）:
  - Type 1 Router LSA: 各ルータが出す。自分のリンク。エリア内だけ。
  - Type 2 Network LSA: DR が出す。マルチアクセス網につながるルータの一覧。エリア内だけ。
  - Type 3 Summary LSA: ABR が出す。他のエリアのプレフィックスとコスト。
  - Type 4 ASBR Summary LSA: ABR が出す。ASBR への到達コスト。
  - Type 5 AS External LSA: ASBR が出す。再配布した外部経路。スタブ系のエリアには入らない。
  - Type 7 NSSA External LSA: NSSA の中の ASBR が出し、ABR が Type 5 に変換する。
- エリアの種類（Cisco IOS の設定）: 通常、stub（Type 5 を入れず、デフォルトルートを入れる）、totally stubby（`area 1 stub no-summary`、Type 3 も入れない）、NSSA（外部経路を Type 7 で持てるスタブ）。
- 経路の優先順位（RFC 2328 16.4、RFC 3101）: エリア内（O）> エリア間（O IA）> 外部 Type 1（E1 / N1）> 外部 Type 2（E2 / N2）。この順位はコストより先に比べる。
- 外部経路の E1 と E2: E2（Cisco の既定）は ASBR が付けたコストのまま（途中のコストを足さない）。E1 は途中のコストを足す。
- コスト = 参照帯域 / IF の帯域（小数は切り捨て、最小 1）。`auto-cost reference-bandwidth 100000`（Mbps、100G を 1 にする）。全ルータで同じ値にしないと、ルータごとに経路の計算がずれる。`ip ospf cost` で IF ごとに直接指定もできる。
- 仮想リンク: エリア 0 につながっていないエリアを、別のエリア経由で一時的にエリア 0 につなぐ。設計では使わない前提にする。

## 6. 類似技術との違い
- OSPF のエリアと IS-IS のレベル: IS-IS も 2 階層（L1 / L2）だが、エリアの境界がリンクではなくルータにある。
- 集約とフィルタ: 集約は細かい経路の代わりに 1 本を広告、フィルタ（`area filter-list`）は特定の Type 3 を出さない。
- コストと帯域の自動計算: 自動計算は IF の bandwidth の値を使う。サブインターフェースや回線の契約速度と IF の物理速度が違うときは、手でコストを決める。

## 7. 適用箇所と対向で合わせる設定
- エリアの種類（stub / NSSA）は、そのエリアの全ルータで同じ設定にする（Hello の E / N ビットで確認され、違うと隣接しない）。
- 参照帯域は全ルータで同じ値。
- 集約範囲は ip-plan のアドレス計画と合わせる（エリアごとに連続した範囲）。

## 8. 確認方法
- `show ip ospf`（Area BACKBONE(0)、エリアごとの SPF 実行回数、エリアの種類、Reference bandwidth unit is 100 mbps）。
- `show ip ospf database`（Router Link States (Area 0)、Summary Net Link States、Type-5 AS External Link States の各見出しで LSA の種類と数）。
- `show ip route ospf`（O / O IA / O E1 / O E2 / O N2 の区別と [110/コスト]）。
- `show ip ospf interface brief`（IF ごとの Area、Cost、State）。

## 9. 図にする動作
1. エリア 0 と非バックボーンエリア、ABR・ASBR の位置。
2. LSA の種類ごとに、どこで作られどのエリアまで届くか（Type 1/2 はエリア内、3 はエリア間、5 は全エリア、スタブには入らない）。
3. エリアの種類ごとに、エリアに入る LSA の違い。
4. 集約前後の他エリアの経路表。
5. 参照帯域 100M のままの 1G と 10G（どちらもコスト 1）と、参照帯域を上げた場合。
6. E1 と E2 のコストの数え方の違い。
7. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- 参照帯域を一部のルータだけ変える。
- エリア内のルータで集約しようとする。
- stub の設定をエリアの一部のルータにだけ入れて隣接しない。
- エリア 0 が分断される（エリア 0 のリンク障害で、エリア間の経路が届かなくなる）。

## 11. 出典
- RFC 2328 OSPF Version 2（3 Splitting the AS into Areas、12.4 Originating LSAs、16.4 Calculating AS external routes）
- RFC 3101 The OSPF Not-So-Stubby Area (NSSA) Option
- Cisco IOS IP Routing: OSPF Configuration Guide（area range、auto-cost reference-bandwidth、stub / NSSA）

## 12. 教材の今の節と抜け
- 今: 基本[エリア / コストと参照帯域 / ABR での集約]、構築[テンプレートに入れるもの / 展開の進め方]、仕組み[LSA の種類と広がる範囲 / 経路の種類と優先順位]、設計[エリアの分け方]
- 抜け: 「エリアとは」（分けないと起きる問題）、エリアの種類ごとに入る LSA の違い、E1 と E2、エリア 0 の分断、エリアの種類の不一致で隣接しないこと。
