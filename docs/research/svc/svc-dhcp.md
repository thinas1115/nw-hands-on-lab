# svc-dhcp: DHCP

## 1. 定義・規格
DHCP（Dynamic Host Configuration Protocol）は、端末の起動時に IP アドレス・サブネットマスク・デフォルトゲートウェイ・DNS サーバなどの設定をサーバから自動で配るプロトコル。DHCPv4 は RFC 2131（オプションは RFC 2132）、リレーエージェントの情報オプション（Option 82）は RFC 3046。UDP 67（サーバ）・68（クライアント）。

## 2. できること・制約
- 端末に IP アドレスと設定を自動で割り当て、使われなくなったアドレスはリース期間の満了で回収する。
  - 制約: サーバに届かないと、端末は 169.254.0.0/16（APIPA）などのアドレスになり通信できない。
- DHCP リレー（ip helper-address）で、別のサブネットにある 1 台のサーバから複数の VLAN に配る。
  - 制約: DISCOVER はブロードキャストなので、リレーがない VLAN からはルータを越えて届かない。
- 予約（MAC アドレスやクライアント ID で固定アドレスを配る）、オプション（DNS、NTP、TFTP など）を配る。
  - 制約: 同じ VLAN に別の DHCP サーバ（持ち込みの家庭用ルータなど）があると、端末が誤った設定を受ける（DHCP スヌーピングで防ぐ）。

## 3. 使用例（一般的な構成）
- 構成: L3 スイッチ CORE1 が VLAN 10（10.1.10.0/24）のゲートウェイ 10.1.10.1。DHCP サーバは別のサーバセグメントの 10.9.0.30。
- 設定（CORE1）:
  ```
  interface Vlan10
   ip address 10.1.10.1 255.255.255.0
   ip helper-address 10.9.0.30
  ```
- サーバ側のスコープ: 10.1.10.0/24、配布範囲 10.1.10.100〜10.1.10.250、ルータ 10.1.10.1、DNS 10.9.0.53、リース 8 日。
- 結果: VLAN 10 の端末の DISCOVER を CORE1 がユニキャストで 10.9.0.30 へ中継し、giaddr = 10.1.10.1 からサーバが 10.1.10.0/24 のスコープを選んで配る。

## 4. 導入の目的（ないと起きる問題）
- 端末ごとに手で IP アドレスを設定すると、重複や入力の誤りが起き、端末の移動・入れ替えのたびに設定し直す必要がある。
- DNS サーバやゲートウェイを変えるとき、全端末の設定を変更することになる。

## 5. 動作
- DORA: DISCOVER（クライアント → ブロードキャスト）→ OFFER（サーバ → 候補のアドレス）→ REQUEST（クライアント → 受け取るアドレスをブロードキャストで通知）→ ACK（サーバ → 確定）。
- リース: 期間の 50%（T1）でクライアントは元のサーバへユニキャストで REQUEST して延長する。87.5%（T2）までに応答がなければブロードキャストで任意のサーバに延長を求める。
- リレー: ルータは受信したブロードキャストの DISCOVER の giaddr に受信 IF のアドレスを入れ、helper-address へユニキャストで送る。サーバは giaddr のサブネットに合うスコープからアドレスを選び、応答を giaddr へ返す。
- 重複の確認: サーバは配る前に ping で使われていないかを確かめる実装が多い。クライアントは ACK の後に Gratuitous ARP で確かめ、重複していれば DECLINE を送る。
- 不要になったアドレスは RELEASE で返す。サーバは NAK で REQUEST を拒否する（別のサブネットに移った端末など）。
- REQUEST には選んだサーバの識別子（option 54）を入れてブロードキャストする。選ばれなかったサーバは、これを見て自分の OFFER が断られたと判断する（RFC 2131 3.1）。

## 6. 類似技術との違い
- DHCP と SLAAC（IPv6）: SLAAC はルータ広告（RA）のプレフィックスから端末が自分でアドレスを作る。DHCPv6 はサーバが配る。
- 動的割り当てと予約: 予約は同じ端末に常に同じアドレスを配る（プリンタなど）。
- DHCP リレーと DHCP サーバ機能（ルータ自身で配る）: 小さい拠点はルータ自身の DHCP サーバ機能、大きい環境は集中サーバとリレー。

## 7. 適用箇所と対向で合わせる設定
- ゲートウェイの SVI に helper-address。サーバにはその VLAN のサブネットのスコープ（giaddr と一致するもの）。
- スコープのルータ（Option 3）を、その VLAN のゲートウェイ（FHRP の仮想 IP）に合わせる。
- 途中の FW・ACL で UDP 67/68 を許可する。DHCP スヌーピングを使うなら、アップリンクを trust にする。

## 8. 確認方法
- 端末: Windows `ipconfig /all`（DHCP 有効、IPv4 アドレス、リース取得日時・期限、DHCP サーバ）。
- ルータ（IOS の DHCP サーバ）: `show ip dhcp binding`（IP address / Client-ID / Lease expiration / Type）、`show ip dhcp pool`（Total addresses / Leased addresses）、`show ip dhcp conflict`。
- リレー: `show ip interface Vlan10 | include Helper`、`debug ip dhcp server packet`（リレーの中継の様子）。
- サーバ側のリースの一覧と、スコープの使用率。

## 9. 図にする動作
1. DHCP とは: 端末が起動時にアドレスと設定をサーバから受け取る。
2. DORA の 4 メッセージ（ブロードキャストとユニキャスト、送信元・宛先アドレス）。
3. DHCP リレー: giaddr を入れてユニキャストで中継し、サーバが giaddr でスコープを選ぶ。
4. リースの延長（T1 50%・T2 87.5%・満了）の時間軸。
5. 不正な DHCP サーバが同じ VLAN にあるときに端末が誤った設定を受ける様子。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。
7. DHCP サーバが 2 台あるときの DORA（REQUEST もブロードキャストで送る理由）。

## 10. よくある誤り
- helper-address を付け忘れ、サーバと別のサブネットの端末にアドレスが配られない。
- スコープのデフォルトゲートウェイが FHRP の仮想 IP ではなく実アドレス。
- スコープの範囲に、固定で設定したサーバ・プリンタのアドレスを含める（重複）。
- スコープが足りず（/24 で 150 台分など）、増えた端末にアドレスが配られない。

## 11. 出典
- RFC 2131 Dynamic Host Configuration Protocol
- RFC 2132 DHCP Options and BOOTP Vendor Extensions
- RFC 3046 DHCP Relay Agent Information Option
- Cisco IOS IP Addressing: DHCP Configuration Guide（Configuring the Cisco IOS DHCP Relay Agent、DHCP Server）

## 12. 教材の今の節と抜け
- 今: 基本[DORA / DHCP リレー / スコープ]、仕組み[メッセージ形式 / オプション]、設計[サーバの冗長化]
- 抜け: 「DHCP とは」の図、リースの延長、不正な DHCP サーバ、show ip dhcp binding の読む列。
