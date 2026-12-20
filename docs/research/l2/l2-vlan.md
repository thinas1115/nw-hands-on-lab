# l2-vlan: VLAN / アクセスポート

## 1. 定義・規格
VLAN は、1 台（または複数台）のスイッチを、ブロードキャストが届く範囲（ブロードキャストドメイン）ごとに論理的に分ける技術。VLAN ID は 1〜4094（IEEE 802.1Q）。アクセスポートは、1 つの VLAN だけに所属し、タグを付けないフレームを送受信するポート。

## 2. できること・制約
- 部署・用途（業務 PC・電話・サーバ・管理）ごとに L2 の範囲を分けられる。ブロードキャストは同じ VLAN の中だけに届く。
  - 制約: VLAN が違う端末同士は、L3（ルータ・L3 スイッチの SVI）を通らないと通信できない。
- VLAN の間の通信を、L3 の ACL や FW で制御できる。
  - 制約: 同じ VLAN の中の通信は L3 を通らないので、ACL や FW では制御できない（Private VLAN などが要る）。
- 配線を変えずに、ポートの設定だけで所属を変えられる。
  - 制約: VLAN を複数のスイッチにまたがらせると、STP の範囲とループの影響も広がる。

## 3. 使用例（一般的な構成）
- 構成: 3F のアクセス SW（3F-SW1）。業務 PC は VLAN 10（10.1.10.0/24）、IP 電話は VLAN 20（10.1.20.0/24）、未使用ポートは VLAN 999（どこにもつながらない）。GW はコア SW の SVI（Vlan10 10.1.10.1、Vlan20 10.1.20.1）。
- 設定:
  ```
  vlan 10
   name OFFICE
  interface range Gi1/0/1 - 40
   switchport mode access
   switchport access vlan 10
   switchport voice vlan 20
   spanning-tree portfast
  interface range Gi1/0/41 - 48
   switchport mode access
   switchport access vlan 999
   shutdown
  ```
- 結果: PC からのブロードキャスト（ARP・DHCP）は VLAN 10 の中だけに届く。PC から電話の VLAN への通信は、コア SW の SVI を通る。

## 4. 導入の目的（ないと起きる問題）
- 全端末が 1 つの VLAN にいると、ブロードキャスト（ARP・DHCP など）がすべての端末に届き、端末数が増えるほど処理が増える。ループが起きたときの影響も全体に及ぶ。
- 部署・用途の間の通信を制御できない（業務 PC から管理用のネットワークに直接届く）。
- 未使用ポートを業務 VLAN に残すと、空いているポートに持ち込みの機器をつなぐだけで社内に入れる。

## 5. 動作
- スイッチはポートごとに所属 VLAN を持ち、MAC アドレステーブルを VLAN ごとに持つ（VLAN・MAC・ポートの組）。
- アクセスポートで受けたフレームは、そのポートの VLAN のフレームとして扱う。宛先 MAC がテーブルにあればそのポートへ、なければ（ブロードキャストも）同じ VLAN の他のポートすべてへ送る（フラッディング）。他の VLAN のポートには送らない。
- 別の VLAN への通信: 端末は宛先が別のサブネットなので、GW（SVI）の MAC 宛てに送る。L3 スイッチがルーティングして、宛先の VLAN に送り直す。
- ボイス VLAN: 電話は CDP/LLDP でボイス VLAN を知り、タグ付き（VLAN 20）で送る。PC はタグなし（VLAN 10）。
- VLAN 1 は既定の VLAN で、削除できない。制御プロトコル（CDP・VTP など）も使う。

## 6. 類似技術との違い
- VLAN とサブネット: VLAN は L2 の範囲、サブネットは L3 のアドレス範囲。通常は 1 VLAN = 1 サブネットで設計する。
- アクセスポートとトランクポート（l2-trunk）: アクセスは 1 VLAN・タグなし、トランクは複数 VLAN・タグ付き。
- VLAN と VRF: VLAN は L2 を分け、VRF は L3 の経路表を分ける。

## 7. 適用箇所と対向で合わせる設定
- VLAN ID と用途の対応を、全スイッチで同じにする（VLAN 10 はどこでも業務 PC）。
- 端末側のポート: `switchport mode access` を明示する（DTP でトランクにならないように）。
- GW の SVI と DHCP（ip helper-address）を、VLAN ごとに用意する。

## 8. 確認方法
- `show vlan brief`（VLAN ごとの名前と所属ポート。トランクのポートは表示されない）。
- `show interfaces Gi1/0/5 switchport`（Administrative Mode・Operational Mode・Access Mode VLAN・Voice VLAN）。
- `show mac address-table vlan 10`（VLAN 10 で学習した MAC とポート）。

## 9. 図にする動作
1. VLAN とは: 1 台のスイッチを VLAN 10 と VLAN 20 に分けた構成。
2. ブロードキャストが同じ VLAN のポートだけに届く（VLAN 20 のポートには届かない）。
3. VLAN の間の通信は GW（SVI）を通る流れ。
4. 宛先 MAC がテーブルにあるとき（そのポートだけ）と、ないとき（同じ VLAN にフラッディング）。
5. ボイス VLAN: 1 つのポートで電話はタグ付き、PC はタグなし。
6. 未使用ポートを使わない VLAN に入れて shutdown する。
7. `show vlan brief` と `show interfaces switchport` の読み方。
8. 使用例の構成（3 章の 3F-SW1 とコア SW）。

## 10. よくある誤り
- `switchport access vlan` で存在しない VLAN を指定する（Cisco IOS では VLAN が自動で作られるが、他のスイッチやトランクの許可 VLAN に追加されていない）。
- VLAN を作ったが、GW の SVI やトランクの許可 VLAN に追加し忘れる。
- 未使用ポートを VLAN 1 のまま有効にしておく。

## 11. 出典
- IEEE 802.1Q Bridges and Bridged Networks
- Cisco Catalyst 9300 VLAN Configuration Guide（Configuring VLANs、Voice VLAN）
- Cisco: Best Practices for Catalyst Series Switches（未使用ポート、VLAN 1）

## 12. 教材の今の節と抜け
- 今: 基本[VLAN でスイッチを分ける / ブロードキャストが届く範囲 / VLAN 同士の通信]、mech[転送の手順]、design[L2 の範囲]
- 抜け: 「〇〇とは」の導入、テーブルにないときのフラッディング、ボイス VLAN、未使用ポートの扱い、確認コマンドの読み方、使用例。
