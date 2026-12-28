# sec-vpn: IPsec VPN

## 1. 定義・規格
IPsec VPN は、IP パケットを暗号化・認証して別の IP ヘッダで包み（トンネルモード）、インターネットなどを経由して拠点間や端末と拠点の間を接続する方式。IPsec のアーキテクチャは RFC 4301、暗号化と認証のヘッダは ESP（RFC 4303）、鍵交換は IKEv2（RFC 7296）、NAT 越えは NAT-T（RFC 3948、UDP 4500）。

## 2. できること・制約
- 拠点間 VPN: 拠点のルータ・FW どうしでトンネルを張り、拠点の LAN 間の通信を暗号化して運ぶ。
  - 制約: ESP は IP の上に乗るので、カプセル化の分（50〜70 バイト程度）だけ MTU が減る。大きいパケットは断片化か破棄になる。
- リモートアクセス VPN: 端末のクライアントと拠点の VPN 装置の間でトンネルを張る（IPsec IKEv2 や SSL/TLS VPN）。
  - 制約: 端末の台数分の SA と、端末に払い出すアドレスプールが要る。
- ポリシーベース（暗号 ACL で対象を決める）とルートベース（トンネル IF に経路を向ける、VTI）。
  - 制約: ポリシーベースでは両端の暗号 ACL（Traffic Selector）が一致しないと SA ができない。

## 3. 使用例（一般的な構成）
- 構成: 本社 HQ（LAN 10.1.0.0/16、外部 203.0.113.1）と拠点 BR1（LAN 10.2.1.0/24、外部 198.51.100.1）を IKEv2 + ESP のルートベース VPN で接続。
- 設定（HQ、要点）:
  ```
  crypto ikev2 proposal P1
   encryption aes-cbc-256
   integrity sha256
   group 19
  crypto ikev2 profile BR1
   match identity remote address 198.51.100.1 255.255.255.255
   authentication local pre-share
   authentication remote pre-share
   keyring local KR
  crypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac
   mode tunnel
  crypto ipsec profile VPN
   set transform-set TS
   set ikev2-profile BR1
  interface Tunnel1
   ip address 172.31.0.1 255.255.255.252
   ip mtu 1400
   ip tcp adjust-mss 1360
   tunnel source GigabitEthernet0/1
   tunnel destination 198.51.100.1
   tunnel mode ipsec ipv4
   tunnel protection ipsec profile VPN
  ip route 10.2.1.0 255.255.255.0 Tunnel1
  ```
- 結果: 10.1.0.0/16 と 10.2.1.0/24 の間の通信は Tunnel1 に入り、外側の宛先 198.51.100.1 の ESP パケットになる。`show crypto ikev2 sa` が READY、`show crypto ipsec sa` の encaps / decaps が増える。

## 4. 導入の目的（ないと起きる問題）
- 専用線・閉域網を使わずに拠点をつなぐと、インターネット上で通信の内容が読まれたり書き換えられたりする。
- プライベートアドレスの LAN どうしは、インターネットに経路がないので、そのままでは通信できない。

## 5. 動作
- IKEv2 の 2 段階:
  - IKE_SA_INIT（2 メッセージ）: 暗号方式の提案と選択、DH 鍵交換、nonce。ここで IKE SA の鍵ができる。
  - IKE_AUTH（2 メッセージ、暗号化済み）: 相手の認証（事前共有鍵・証明書）、最初の Child SA（IPsec SA）の方式と Traffic Selector の合意。
  - 以後、CREATE_CHILD_SA で SA の追加・鍵の更新（rekey）、INFORMATIONAL で DPD・削除。
- IKEv1 との違い: IKEv1 は Phase 1（Main Mode 6 メッセージ）と Phase 2（Quick Mode 3 メッセージ）。
- SA は片方向。1 つの Child SA は送信用と受信用の 2 つの SPI を持つ。寿命（例: 3600 秒、または通信量）が来る前に作り直す。
- ESP トンネルモードのパケット: 新しい IP ヘッダ（送信元・宛先は両端の外部アドレス、プロトコル 50）→ ESP ヘッダ（SPI、シーケンス番号）→ 暗号化された元の IP パケット＋ESP トレーラ → ICV（認証値）。NAT-T では新しい IP ヘッダと ESP の間に UDP 4500 のヘッダが入る。
- アンチリプレイ: 受信側はシーケンス番号を見て、すでに受けた番号や古すぎる番号のパケットを破棄する。
- DPD: 一定時間通信がないとき、相手が生きているかを INFORMATIONAL で確かめ、応答がなければ SA を消す。
- TLS: 信頼できる順序どおりのデータの流れ（TCP）の上で、サーバの認証（クライアントは任意）、暗号化、改ざんの検知を行う（RFC 8446 1 章）。SSL-VPN と HTTPS が使う。

## 6. 類似技術との違い
- IPsec VPN と SSL/TLS VPN: SSL VPN は TCP/UDP 443 の上で動き、リモートアクセスで使われることが多い。
- IPsec と GRE: GRE は暗号化しない汎用のトンネル。GRE over IPsec でマルチキャスト（OSPF など）を運ぶ。
- ポリシーベースとルートベース（VTI）: 対象を暗号 ACL で決めるか、経路で決めるか。ルートベースはルーティングプロトコルを流せる。
- IPsec VPN と閉域網（IP-VPN、広域イーサネット）: 閉域網は通信事業者の網で分離し、暗号化はしない。

## 7. 適用箇所と対向で合わせる設定
- IKE の方式（暗号・認証・DH グループ・PRF）、認証方式と事前共有鍵、相手の ID。
- IPsec（Child SA）の方式（ESP の暗号・認証）、PFS の DH グループ、SA の寿命。
- Traffic Selector（ポリシーベースでは暗号 ACL の送信元・宛先を両端で鏡写しに）。
- 経路の外側: UDP 500・4500 と ESP（プロトコル 50）が途中の FW・ACL で許可されているか。NAT の対象から VPN 宛てを外す（sec-nat）。
- トンネル IF の ip mtu と TCP MSS の調整。

## 8. 確認方法
- `show crypto ikev2 sa`（Tunnel-id / Local / Remote / Status。READY で IKE SA が確立）。IKEv1 は `show crypto isakmp sa`（QM_IDLE で確立）。
- `show crypto ipsec sa`（local ident / remote ident が Traffic Selector、#pkts encaps / #pkts decaps が暗号化・復号したパケット数、inbound / outbound の spi）。encaps だけ増えて decaps が 0 なら、相手からの戻りが届いていない。
- `show crypto session`（UP-ACTIVE / UP-NO-IKE / DOWN）。
- `debug crypto ikev2`（方式の不一致は NO_PROPOSAL_CHOSEN、Traffic Selector の不一致は TS_UNACCEPTABLE、認証失敗は AUTHENTICATION_FAILED）。

## 9. 図にする動作
1. IPsec VPN とは: 拠点の LAN 間のパケットを暗号化し、外部アドレスの IP ヘッダで包んでインターネットを通す。
2. IKEv2 の 2 段階（IKE_SA_INIT、IKE_AUTH）のやり取り。
3. ESP トンネルモードのパケットの形式（新しい IP ヘッダ・ESP ヘッダ・暗号化部分・ICV）と NAT-T の UDP ヘッダ。
4. SA は片方向で、送信用と受信用の SPI がある様子。
5. 止まる場所と原因（IKE_SA_INIT で方式不一致、IKE_AUTH で認証失敗・TS 不一致、確立後に encaps だけ増える）。
6. カプセル化で MTU が減り、大きいパケットが通らない様子と MSS の調整。
7. 使用例の構成（3 章の機器・アドレス・設定の結果）。
8. 両端が持つ同じ内容の SA と、SPI で SA を選ぶ動作。
9. TLS で方式と証明書をやり取りし、暗号化した通信を始めるまで。

## 10. よくある誤り
- 両端で暗号方式・DH グループ・寿命・事前共有鍵が合っていない。
- ポリシーベースで暗号 ACL が鏡写しになっていない。
- VPN 宛ての通信が NAT され、暗号 ACL に一致しない。
- 途中の FW で UDP 500/4500・ESP を許可していない。
- MTU を考慮せず、ping は通るが大きいファイル転送や HTTPS が止まる。

## 11. 出典
- RFC 4301 Security Architecture for the Internet Protocol
- RFC 4303 IP Encapsulating Security Payload (ESP)
- RFC 7296 Internet Key Exchange Protocol Version 2 (IKEv2)
- RFC 3948 UDP Encapsulation of IPsec ESP Packets
- Cisco IOS Security Configuration Guide: FlexVPN and Internet Key Exchange Version 2、IPsec Virtual Tunnel Interfaces
- Cisco: IPsec Troubleshooting: Understanding and Using debug Commands（Document ID 5409）
- RFC 8446 The Transport Layer Security (TLS) Protocol Version 1.3

## 12. 教材の今の節と抜け
- 今: 基本[IPsec の仕組み / IKE の 2 段階 / リモートアクセス VPN]、仕組み[IKEv2 のやり取り / ESP のパケット形式]、運用[止まった所と原因]、設計[拠点間 VPN の方式]
- 抜け: 「IPsec VPN とは」の図（LAN 間のパケットが包まれて通る）、SA が片方向、show crypto ipsec sa の encaps / decaps の読み方、MTU と MSS。
