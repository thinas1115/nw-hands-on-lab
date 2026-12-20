# l2-trunk: トランク (802.1Q)

## 1. 定義・規格
トランクは、1 本のリンクで複数の VLAN のフレームを運ぶポート。フレームに 802.1Q タグ（4 バイト、うち VLAN ID 12 ビット）を挿入して、どの VLAN のフレームかを対向に伝える（IEEE 802.1Q）。ネイティブ VLAN は、トランク上でタグを付けずに送る VLAN。

## 2. できること・制約
- スイッチ間を 1 本（または LAG 1 つ）で結び、複数の VLAN を通せる。
  - 制約: 許可 VLAN に入っていない VLAN は通らない。全 VLAN の通信が 1 本のリンクの帯域を共有する。
- 許可 VLAN を絞り、必要な VLAN だけを通せる。
  - 制約: 許可 VLAN を変えるコマンドを誤ると（`add` を付け忘れる）、それまで通っていた VLAN がすべて止まる。
- ネイティブ VLAN で、タグを扱えない機器とつなげる。
  - 制約: 両端でネイティブ VLAN が違うと、VLAN をまたいでフレームが届く（VLAN の混在）。

## 3. 使用例（一般的な構成）
- 構成: 3F-SW1 の Gi1/1/1 と CORE1 の Gi1/0/3 をトランクで接続。VLAN 10（業務）・20（電話）・99（管理）を通す。ネイティブ VLAN は使っていない VLAN 999。
- 設定（両端）:
  ```
  interface Gi1/1/1
   switchport mode trunk
   switchport trunk native vlan 999
   switchport trunk allowed vlan 10,20,99
   switchport nonegotiate
  ```
- 変更: VLAN 30 を追加するときは `switchport trunk allowed vlan add 30`。`add` なしで `allowed vlan 30` と入れると、VLAN 10・20・99 が許可から外れ、3F の全端末が止まる。

## 4. 導入の目的（ないと起きる問題）
- トランクがないと、VLAN ごとにスイッチ間のケーブルとポートが必要になる。
- 許可 VLAN を絞らないと、すべての VLAN のブロードキャストと STP がすべてのスイッチに届き、障害の影響範囲が広がる。

## 5. 動作
- 送信: アクセスポートで受けたタグなしのフレームを、トランクへ送るときに VLAN ID のタグを挿入する（送信元 MAC の後ろ、TPID 0x8100 + PCP 3 ビット + DEI 1 ビット + VLAN ID 12 ビット）。FCS は再計算する。
- 受信: タグの VLAN ID を読み、その VLAN のフレームとして転送する。アクセスポートへ送るときにタグを外す。
- ネイティブ VLAN: そのフレームだけタグなしで送る。タグなしで受けたフレームはネイティブ VLAN のものとして扱う。
- 許可 VLAN: 許可されていない VLAN のフレームは、そのトランクから送らず、受けても破棄する。
- DTP（Cisco 独自）: `switchport mode dynamic auto/desirable` のポートは、対向と DTP を交換してトランクになるかを決める。`switchport nonegotiate` で DTP を止める。

## 6. 類似技術との違い
- トランク（802.1Q）と LAG（l2-lag）: トランクは複数の VLAN を 1 本で運ぶ設定、LAG は複数の物理リンクを 1 本の論理リンクにまとめる設定。LAG をトランクにすることが多い。
- ISL と 802.1Q: ISL は Cisco 独自でフレーム全体を包む方式。現在の機種は 802.1Q だけ。
- QinQ（802.1ad）: タグをもう 1 つ重ねて、通信事業者が顧客の VLAN をまとめて運ぶ方式。

## 7. 適用箇所と対向で合わせる設定
- 両端でそろえる値: モード（両端 trunk）、許可 VLAN、ネイティブ VLAN。
- ネイティブ VLAN は使っていない VLAN にし、業務の VLAN にしない。
- 許可 VLAN の変更は `add` / `remove` で行い、変更前後に `show interfaces trunk` を取る。

## 8. 確認方法
- `show interfaces trunk`（Mode・Encapsulation・Status・Native vlan、`Vlans allowed on trunk`、`Vlans allowed and active in management domain`、`Vlans in spanning tree forwarding state and not pruned`）。
- `show interfaces Gi1/1/1 switchport`（Operational Mode: trunk、Trunking Native Mode VLAN）。
- ネイティブ VLAN の不一致は CDP が検出し、`%CDP-4-NATIVE_VLAN_MISMATCH` のログが出る。

## 9. 図にする動作
1. トランクとは: スイッチ 2 台の間で VLAN 10・20 を 1 本で運ぶ構成。
2. タグの挿入と削除: アクセスポートで受け、トランクでタグを付け、対向のアクセスポートで外す。
3. 802.1Q タグの位置とフィールド（TPID・PCP・DEI・VLAN ID）。
4. 許可 VLAN: 許可されていない VLAN のフレームがトランクで止まる。
5. `add` の付け忘れ: 変更前（10,20,99）→ 変更後（30 だけ）で他の VLAN が止まる 2 コマ。
6. ネイティブ VLAN の不一致: 片側 1・片側 999 で、タグなしのフレームが別の VLAN に届く。
7. `show interfaces trunk` の 4 つの表の読み方。
8. 使用例の構成（3 章の 3F-SW1 と CORE1）。

## 10. よくある誤り
- `switchport trunk allowed vlan 30`（`add` なし）で既存の VLAN を止める。
- 新しい VLAN を作ったが、途中のトランクの許可 VLAN に追加していない。
- ネイティブ VLAN を両端で違う値にする。
- 端末側のポートを dynamic のままにして、トランクになる。

## 11. 出典
- IEEE 802.1Q（タグの形式、9.6 VLAN Tag Control Information）
- Cisco Catalyst 9300 VLAN Configuration Guide（Configuring VLAN Trunks）
- Cisco: Configure InterVLAN Routing with Catalyst Switches（トランクの確認）

## 12. 教材の今の節と抜け
- 今: 基本[トランクと 802.1Q タグ / 許可 VLAN / 許可 VLAN の変え方 / ネイティブ VLAN]、mech[タグの形式]
- 抜け: 「〇〇とは」の導入、タグの挿入と削除の流れ、ネイティブ VLAN 不一致の動作、`show interfaces trunk` の読み方、使用例。
