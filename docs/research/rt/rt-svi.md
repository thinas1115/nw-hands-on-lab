# rt-svi: SVI・L3 スイッチでの VLAN 間ルーティング

## 1. 定義・規格
SVI（Switch Virtual Interface）は、スイッチの 1 つの VLAN を、ルーティング機能から見た 1 つのインターフェイス（Vlan10 など）として表したもの（Cisco Catalyst 9300 / 3750 Configuration Guide）。SVI に IP アドレスを付けると、その VLAN の端末のデフォルトゲートウェイになり、ルーティングを有効にした L3 スイッチは SVI 同士の間でパケットを転送する（VLAN 間ルーティング）。Cisco の機能で、規格ではない。

## 2. できること・制約
- VLAN ごとに SVI を作り、L3 スイッチ 1 台で複数の VLAN の間を転送する。ルータに VLAN の数だけポートやサブインターフェイスを用意しなくてよい。
  - 制約: 1 つの VLAN に作れる SVI は 1 つ（Cisco Catalyst 9300 ガイド）。
- SVI に管理用の IP を付け、スイッチの管理アクセス（SSH・SNMP）に使う。既定で VLAN 1 の SVI がある（同ガイド）。
- SVI の状態（up / down）は、その VLAN に動いているポートがあるかで決まる（autostate）。
  - 制約: VLAN のポートが全部 down、または VLAN が VLAN データベースにないと SVI は down で、その VLAN のゲートウェイが応答しない。

## 3. 使用例（一般的な構成）
- 構成: 拠点の L3 スイッチ L3SW1。VLAN 10（社員 192.168.10.0/24）、VLAN 20（プリンタ 192.168.20.0/24）。各 VLAN のアクセスポートが L3SW1 につながる。
- 設定（L3SW1、要点）:
  ```
  ip routing
  vlan 10
  vlan 20
  interface Vlan10
   ip address 192.168.10.1 255.255.255.0
   no shutdown
  interface Vlan20
   ip address 192.168.20.1 255.255.255.0
   no shutdown
  ```
- 結果: `show ip interface brief` に Vlan10・Vlan20 が up / up。`show ip route` に 192.168.10.0/24・192.168.20.0/24 が C（直結）。PC（ゲートウェイ 192.168.10.1）からプリンタ 192.168.20.50 へ届く。

## 4. 導入の目的（ないと起きる問題）
- VLAN を分けた後、VLAN 間を転送する機器がないと、部署間・プリンタへの通信ができない。
- ルータ 1 台で全 VLAN を折り返す構成（ルータ・オン・ア・スティック）では、ルータのリンク 1 本に VLAN 間の通信が集中する。
- SVI の状態の条件を知らないと、「Vlan20 が down」の原因（VLAN 未作成・ポートが全部 down）を探せない。

## 5. 動作
- SVI の作成: `interface vlan <番号>` で作られ、IP アドレスを付けて `no shutdown`（Cisco Catalyst 9300 ガイド）。
- line state が up になる条件（Cisco Catalyst 3750 Software Configuration Guide「SVI Autostate Exclude」）:
  1. VLAN がスイッチの VLAN データベースにあり、active。
  2. VLAN インターフェイスがあり、管理上 down（shutdown）でない。
  3. その VLAN に、リンクが up で STP のフォワーディング状態の L2 ポート（アクセスまたはトランク）が 1 つ以上ある。
- `switchport autostate exclude` を付けたポートは、SVI の状態の判断から外れる（同ガイド）。
- ルーティング: ルーティングを有効（Cisco は `ip routing`）にした L3 スイッチは、各 SVI のネットワークを直結経路として経路表に載せ、宛先の SVI の VLAN へ転送する。
- ルーテッドポート: `no switchport` で物理ポートをルータのポートのように使う。L2 のプロトコル（STP など）は動かない（同ガイド）。上位のルータや他の L3 スイッチとのリンクに使う。

## 6. 類似技術との違い
- SVI とルーテッドポート: SVI は VLAN（複数のポート）の代表の仮想 IF、ルーテッドポートは物理ポート 1 つの L3 IF。
- L3 スイッチの VLAN 間ルーティングとルータ・オン・ア・スティック: 後者はルータの 1 つの物理ポートにサブインターフェイス（802.1Q）を作って折り返す。
- 管理用 SVI（L2 スイッチ）と VLAN 間ルーティングの SVI: L2 スイッチの SVI は自分の管理用で、他の VLAN へ転送しない（L2 スイッチはデフォルトゲートウェイを設定する）。

## 7. 適用箇所と対向で合わせる設定
- 端末のデフォルトゲートウェイ = SVI の IP、マスクも合わせる（ts-host）。
- SVI の VLAN を、端末のいるアクセススイッチまでのトランクで許可する（l2-trunk）。
- 冗長化するときは 2 台の L3 スイッチの SVI に FHRP（ha-fhrp）。
- 上位（本社・WAN）への経路: L3 スイッチにスタティック／OSPF で上位への経路を持たせ、上位にも各 SVI のネットワークへの経路を持たせる（rt-static・rt-ospf-adj）。

## 8. 確認方法
- `show ip interface brief`: Interface 列の Vlan10、Status（up / down / administratively down）と Protocol（up / down）。
- `show interfaces Vlan20`: 1 行目の「Vlan20 is up, line protocol is down」など。
- `show vlan brief`: VLAN が存在し active か、その VLAN にどのポートがあるか。
- `show interfaces trunk`: トランクで VLAN が許可・フォワーディングか。
- `show ip route connected`: SVI のネットワークが C で載っているか。

## 9. 図にする動作
1. SVI とは: L3 スイッチの中で VLAN 10 と VLAN 20 のそれぞれに仮想の IF（Vlan10・Vlan20）があり、その間をルーティングする様子。
2. VLAN 間の通信の流れ: PC → Vlan10（ゲートウェイ）→ Vlan20 → プリンタ。
3. SVI が up になる 3 つの条件と、VLAN のポートが全部 down で SVI が down になる前後。
4. ルータ・オン・ア・スティックと L3 スイッチの比較。
5. SVI とルーテッドポート（上位へのリンク）の使い分け。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- `ip routing` を入れずに SVI を作り、VLAN 間を転送しない。
- VLAN を作らずに `interface vlan 20` だけ作り、SVI が down のまま。
- SVI を作ったが shutdown のまま（administratively down）。
- アクセススイッチへのトランクで VLAN を許可しておらず、L3 スイッチにその VLAN の up のポートがない。

## 11. 出典
- Cisco: Interface and Hardware Components Configuration Guide, Cisco IOS XE 17.15.x (Catalyst 9300 Switches) — Configuring Interface Characteristics（SVI の定義、1 VLAN に 1 SVI、既定の VLAN 1 の SVI、ルーテッドポート、autostate exclude）
- Cisco: Catalyst 3750 Switch Software Configuration Guide, Cisco IOS Release 15.0(2)SE and Later — Configuring Interface Characteristics（SVI の line state が up になる条件、ルーティングの有効化）
- 出典なし（一般的な構成として書いたもの）: ルータ・オン・ア・スティックとの比較、show の行の読み方。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 1-8・2-3 の空の節）。経路選択の原理（rt-principle）に直結経路はあるが、SVI の節はない。
- 抜け: 全部（新規）。
