# l2-sec: L2 セキュリティ

## 1. 定義・規格
アクセススイッチのポートで、不正な端末の接続・なりすまし・大量のフレームを止める機能の総称。主なものは、ポートセキュリティ（ポートで許可する MAC の数と値を制限）、DHCP Snooping（信頼しないポートからの DHCP サーバの応答を破棄し、割り当ての表を作る）、DAI（Dynamic ARP Inspection、DHCP Snooping の表と合わない ARP を破棄）、ストーム制御（ブロードキャスト・マルチキャストの量を制限）。いずれもメーカーの機能で、IEEE の単一の規格ではない（802.1X は sec-nac で扱う）。

## 2. できること・制約
- ポートセキュリティ: 1 ポートに接続できる端末の数を制限し、許可していない MAC を止める。
  - 制約: MAC は偽装できる。認証が必要なら 802.1X を使う。
- DHCP Snooping: 利用者が持ち込んだ DHCP サーバ（家庭用ルータなど）が配るアドレスを止める。
  - 制約: アップリンクを trust にし忘れると、正規の DHCP サーバの応答も止まる。
- DAI: ARP のなりすまし（GW の IP を自分の MAC として応答する）を止める。
  - 制約: 固定 IP の端末は DHCP Snooping の表にないので、ARP ACL で許可するか、そのポートを trust にする必要がある。
- ストーム制御: ループや異常な端末によるブロードキャストの量を制限する。
  - 制約: ループの原因は止めない。STP と組み合わせる。

## 3. 使用例（一般的な構成）
- 構成: 3F-SW1。端末ポート Gi1/0/1-40（VLAN 10）、アップリンク Gi1/1/1（CORE1、その先に DHCP サーバ 10.0.0.53）。
- 設定:
  ```
  ip dhcp snooping
  ip dhcp snooping vlan 10
  ip arp inspection vlan 10
  interface range Gi1/0/1 - 40
   switchport port-security
   switchport port-security maximum 2
   switchport port-security violation restrict
   storm-control broadcast level 1.00
   ip dhcp snooping limit rate 15
  interface Gi1/1/1
   ip dhcp snooping trust
   ip arp inspection trust
  ```
- 結果: Gi1/0/12 に持ち込まれた家庭用ルータが DHCP OFFER を出すと、SW1 が破棄する（`show ip dhcp snooping statistics` の dropped が増える）。PC は正規のサーバから 10.1.10.x を受ける。

## 4. 導入の目的（ないと起きる問題）
- 持ち込みの DHCP サーバが 192.168.1.x を配ると、受け取った端末は GW に届かず通信できなくなる。
- ARP のなりすましで、同じ VLAN の端末の通信が攻撃者の端末を経由する（中間者攻撃）。
- 空きポートに持ち込みのスイッチをつなぐと、複数の端末が社内に入れる。
- ループや異常な端末のブロードキャストで、その VLAN の全端末の通信が止まる。

## 5. 動作
- ポートセキュリティ: 学習した MAC の数が maximum を超えると違反。違反時の動作は protect（破棄のみ）、restrict（破棄 + ログ・カウンタ）、shutdown（既定、ポートを err-disabled）。sticky で学習した MAC を設定に保存できる。
- DHCP Snooping: untrusted ポートで受けた DHCP サーバのメッセージ（OFFER・ACK）を破棄する。trusted ポートで受けた ACK から、MAC・IP・VLAN・ポート・リース時間をバインディング表に登録する。untrusted ポートで受けた DHCP の量が limit rate を超えるとポートを err-disabled にする。
- DAI: untrusted ポートで受けた ARP の送信元 MAC と送信元 IP を、バインディング表と比べ、合わなければ破棄してログを出す。
- ストーム制御: 1 秒ごとにブロードキャストの量を測り、帯域の何 % を超えたら、その秒の残りのブロードキャストを破棄する（action shutdown でポートを止めることもできる）。
- err-disabled からの戻し: `shutdown` → `no shutdown`、または `errdisable recovery cause psecure-violation` で自動復旧。

## 6. 類似技術との違い
- ポートセキュリティと 802.1X（sec-nac）: ポートセキュリティは MAC の数と値だけを見る。802.1X は認証サーバで利用者・端末を認証する。
- DHCP Snooping と DAI: DHCP Snooping は DHCP のメッセージを検査し、表を作る。DAI はその表で ARP を検査する。DAI は DHCP Snooping の表がないと動かない。
- ストーム制御と STP: STP はループを作らせない、ストーム制御はループが起きたときの量を制限する。
- IP Source Guard: 同じ表で、IP パケットの送信元 IP を検査する。

## 7. 適用箇所と対向で合わせる設定
- 端末ポート（untrusted）にだけ入れ、アップリンク（DHCP サーバ・GW がある方向）は trust にする。
- DHCP サーバ・GW 側では、Option 82 の扱い（SW1 が Option 82 を付けると、サーバや relay が破棄する場合がある）を合わせる。`no ip dhcp snooping information option` で付けないことが多い。
- 固定 IP の機器（プリンタなど）がある VLAN で DAI を使うときは、ARP ACL を用意する。

## 8. 確認方法
- `show port-security interface Gi1/0/12`（Port Status: Secure-up / Secure-shutdown、Violation Mode、Maximum MAC Addresses、Security Violation Count）。
- `show ip dhcp snooping`（有効な VLAN、trusted のポート）、`show ip dhcp snooping binding`（MAC・IP・Lease・VLAN・Interface）、`show ip dhcp snooping statistics`。
- `show ip arp inspection statistics vlan 10`（Forwarded・Dropped・DHCP Drops）、ログ `%SW_DAI-4-DHCP_SNOOPING_DENY`。
- `show interfaces status err-disabled`（Reason: psecure-violation、dhcp-rate-limit、bpduguard）。
- `show storm-control Gi1/0/12`（Upper・Lower・Current）。

## 9. 図にする動作
1. L2 セキュリティとは: アクセススイッチの端末ポートで止める 4 つの機能と、それぞれが止めるもの。
2. ポートセキュリティ: 許可した数を超えた MAC で違反、shutdown で err-disabled になる 2 コマ。
3. 持ち込みの DHCP サーバ: Snooping なしで端末が誤ったアドレスを受ける例と、untrusted で OFFER を破棄する例。
4. DHCP Snooping のバインディング表ができる流れ（trusted のポートで受けた ACK から）。
5. ARP のなりすまし（GW の IP を偽る）と、DAI が表と比べて破棄する動作。
6. ストーム制御: 1 秒ごとの量が閾値を超えた分を破棄する。
7. trust の設定漏れで、正規の DHCP サーバの応答も止まる例。
8. err-disabled の確認と戻し方。
9. 使用例の構成（3 章の 3F-SW1）。

## 10. よくある誤り
- アップリンクを trust にし忘れ、全端末がアドレスを受けられない。
- DAI を有効にしたが、固定 IP の機器の ARP が破棄される。
- ポートセキュリティの maximum を 1 にして、IP 電話の後ろの PC（2 台目の MAC）で違反になる。
- err-disabled の原因を確かめずに `no shutdown` だけを繰り返す。

## 11. 出典
- Cisco Catalyst 9300 Security Configuration Guide（Port Security、DHCP Snooping、Dynamic ARP Inspection、Storm Control）
- RFC 3046 DHCP Relay Agent Information Option（Option 82）
- RFC 7513 Source Address Validation Improvement (SAVI) Solution for DHCP（考え方の参考）

## 12. 教材の今の節と抜け
- 今: 基本[ポートセキュリティ / DHCP Snooping / Dynamic ARP Inspection / ストーム制御]、mech[判定の中身]、design[入れる場所と機能]
- 抜け: 「〇〇とは」の導入、攻撃・障害の動作（持ち込み DHCP、ARP なりすまし）を図で、バインディング表ができる流れ、trust の設定漏れの例、err-disabled の確認、使用例。
