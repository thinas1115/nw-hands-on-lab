# rt-tunnel: トンネル（GRE・VTI）で VPN 越しに OSPF を通す

## 1. 定義・規格
トンネルは、パケットを別の IP ヘッダで包んで（カプセル化して）2 台のルータの間で運び、その 2 台を 1 本のリンクでつないだように扱う仕組み。ルータにはトンネル IF（`interface Tunnel1`）ができ、IP アドレスを付けてルーティングプロトコルを動かせる。
- GRE（Generic Routing Encapsulation、RFC 2784）: 4 バイトの GRE ヘッダと外側の IPv4 ヘッダ（プロトコル番号 47）で包む。暗号化はしない。IP のマルチキャスト（OSPF の Hello）や IP 以外のプロトコルも運べる。
- VTI（IPsec Virtual Tunnel Interface、Cisco）: IPsec で暗号化するトンネルを IF として扱う。GRE のヘッダなしで IP のユニキャストとマルチキャストを運ぶ（Cisco「IPsec Virtual Tunnel Interfaces」）。

## 2. できること・制約
- トンネル IF の上で OSPF・BGP などのルーティングプロトコルを動かし、拠点間の経路を自動でやり取りできる。
  - 制約: トンネルの外側（tunnel destination）への経路は、トンネルの外（物理 IF）で持つ必要がある。トンネル上のルーティングプロトコルで学習すると再帰ルーティングでトンネルが落ちる。
- GRE over IPsec か VTI で、インターネットの上でも暗号化して運べる。
  - 制約: GRE だけでは暗号化されない。
- トンネルを IF として扱えるので、ACL・QoS・NAT を IF に付けられ、経路を変えるだけで通信をトンネルに入れられる（暗号化の対象を ACL で決めなくてよい）。
  - 制約: ヘッダが増えるので、トンネルの MTU が減る（GRE 24 バイト、IPsec はさらに。ip-mtu）。

## 3. 使用例（一般的な構成）
- 構成: 本社ルータ HQ-R1（インターネット側 203.0.113.1）と拠点ルータ BR12-R1（同 198.51.100.12）を、インターネット越しの VTI で結ぶ。トンネルのアドレスは 172.31.12.0/30。本社 LAN 10.0.0.0/16、拠点 LAN 10.12.0.0/24 を OSPF で交換する。
- 設定（BR12-R1、要点。IPsec のプロファイル IPSEC-PROF は sec-vpn の設定）:
  ```
  interface Tunnel1
   ip address 172.31.12.2 255.255.255.252
   ip mtu 1400
   ip tcp adjust-mss 1360
   ip ospf 1 area 0
   tunnel source GigabitEthernet0/0/0
   tunnel destination 203.0.113.1
   tunnel mode ipsec ipv4
   tunnel protection ipsec profile IPSEC-PROF
  interface GigabitEthernet0/0/1
   ip address 10.12.0.1 255.255.255.0
   ip ospf 1 area 0
  ip route 0.0.0.0 0.0.0.0 198.51.100.1
  ```
- 結果: `show ip ospf neighbor` に HQ-R1 が FULL（Interface Tunnel1）。拠点の経路表に 10.0.0.0/16 が OSPF で Tunnel1 経由で載る。トンネルの外側の宛先 203.0.113.1 へは、デフォルトルートで物理 IF から出る。

## 4. 導入の目的（ないと起きる問題）
- ポリシーベースの IPsec（crypto map、sec-vpn）だけでは、トンネルが IF にならないので OSPF の Hello（マルチキャスト）を運べず、拠点を追加するたびに暗号化の対象の ACL と経路を両端に手で書く。
- 経路を手で書くと、回線の切り替え（冗長化）が自動で行われない。
- 閉域網（wan-closed）の代わりや予備にインターネット VPN を使うとき、本社の経路制御（OSPF）と一体で扱えない。

## 5. 動作
- GRE のカプセル化（RFC 2784、Cisco の文書）: 元の IP パケットに GRE ヘッダ（4 バイト。C ビット、Ver = 0、Protocol Type = 0x800 で中身が IPv4）を付け、外側の IPv4 ヘッダ（送信元 = tunnel source、宛先 = tunnel destination、プロトコル 47）を付ける。合計 24 バイト増える。
- VTI: `tunnel mode ipsec ipv4` で、トンネル IF から出る IP パケットを IPsec（ESP）で暗号化する。経路でトンネル IF に向けた通信が暗号化の対象になる（crypto map の ACL は不要）。
- トンネル IF の状態: tunnel destination への経路があれば up になる（GRE の場合。キープアライブを設定しなければ、対向が止まっていても up のまま）。VTI は IPsec の SA ができると up になる。
- 再帰ルーティング（Cisco「%TUN-5-RECURDOWN」の文書）: tunnel destination への最適な経路がトンネル IF 自身を向くと、GRE のパケットをまたトンネルに入れることになりループする。ルータは `%TUN-5-RECURDOWN: Tunnel0 temporarily disabled due to recursive routing` を出してトンネルを一時的に落とし、条件が続くと up / down を繰り返す。対策は、tunnel destination へのより長いプレフィックスの経路（/32 のスタティック）を物理 IF 側に置くか、外側のアドレスをトンネル上のルーティングプロトコルで広告しない。
- OSPF をトンネルの上で動かすとき: トンネル IF のネットワークタイプは point-to-point（Cisco IOS の GRE の既定）。両端の IP MTU をそろえる（DBD の MTU 不一致）。

## 6. 類似技術との違い
- GRE と VTI: GRE は暗号化なしで IP 以外も運べる。VTI は IPsec で暗号化し、IP（ユニキャスト・マルチキャスト）だけを運ぶ。GRE の 24 バイトのヘッダがない（Cisco の文書）。
- GRE over IPsec と VTI: GRE over IPsec は GRE のパケットを IPsec で暗号化する（ヘッダが二重）。VTI は GRE のヘッダなしで暗号化する。
- ポリシーベース（crypto map）とルートベース（VTI）の IPsec: ポリシーベースは ACL に一致した通信を暗号化する。ルートベースは経路でトンネル IF に向けた通信を暗号化する。
- トンネルと閉域網: 閉域網はキャリアの網で拠点を結ぶサービス。トンネルは自社のルータどうしでインターネットの上に張る。

## 7. 適用箇所と対向で合わせる設定
- 両端で: トンネルのアドレス（同じサブネット）、tunnel source と tunnel destination（互いに相手の外側のアドレス）、tunnel mode、IPsec のプロファイル（暗号方式・鍵、sec-vpn）。
- 両端で: `ip mtu` と `ip tcp adjust-mss`、OSPF のエリア・Hello・Dead（rt-ospf-adj）。
- 外側の経路: tunnel destination へ物理 IF から出る経路（デフォルトルートか /32 のスタティック）。
- FW: GRE（プロトコル 47）、IPsec（UDP 500・4500、ESP = プロトコル 50）を通す。

## 8. 確認方法
- `show interfaces Tunnel1`（`Tunnel1 is up, line protocol is up`、`Tunnel source ... destination ...`、`Tunnel protocol/transport`）。
- `show ip interface brief | include Tunnel`（up/up）。
- `show ip ospf neighbor`（相手が FULL、Interface が Tunnel1）、`show ip route ospf`（相手の拠点の経路が Tunnel1 経由）。
- `show ip route 203.0.113.1`（tunnel destination への経路が物理 IF を向いているか。Tunnel1 を向いていれば再帰ルーティング）。
- `show crypto ipsec sa interface Tunnel1`（VTI の場合、encaps / decaps の数が増えているか）。
- ログ: `%TUN-5-RECURDOWN`、`%OSPF-5-ADJCHG`。

## 9. 図にする動作
1. トンネルとは: 2 台のルータの間に論理的な 1 本のリンク（Tunnel1）ができ、その上で OSPF の隣接を張る。
2. GRE のカプセル化: 元のパケットに GRE ヘッダと外側の IP ヘッダが付く（中と外のアドレスの違い）。
3. VTI: 経路でトンネルに向けた通信が暗号化される（crypto map の ACL との違い、2 コマ）。
4. OSPF の Hello がトンネルを通り、相手の LAN の経路がトンネル経由で載る。
5. 再帰ルーティング: tunnel destination への経路がトンネル自身を向いてループし、トンネルが落ちる流れと、/32 のスタティックで直した後（2 コマ）。
6. ヘッダが増えて MTU が減る（ip-mtu へのつなぎ）。
7. 使用例の構成（3 章の HQ-R1・BR12-R1 と VTI）。

## 10. よくある誤り
- トンネルの外側のアドレス（tunnel destination を含むネットワーク）を、トンネルの上の OSPF でも広告し、再帰ルーティングでトンネルが up / down を繰り返す。
- tunnel source と tunnel destination を両端で取り違える（自分の外側のアドレスを destination に書く）。
- GRE だけでインターネットを通し、暗号化されていない。
- トンネルの `ip mtu` を片側だけ変え、OSPF が ExStart で止まる。
- GRE のキープアライブを設定せず、対向が止まってもトンネルが up のままで、経路が切り替わらない（OSPF の Dead で切り替わるまで待つ）。

## 11. 出典
- RFC 2784 Generic Routing Encapsulation (GRE)（ヘッダのフィールド、Protocol Type 0x800、IPv4 のプロトコル番号 47）
- Cisco: Resolve IPv4 Fragmentation, MTU, MSS, and PMTUD Issues with GRE and IPsec（Document ID 25885。GRE で 24 バイト増える）
- Cisco: Security for VPNs with IPsec Configuration Guide, Cisco IOS 15.2S — IPsec Virtual Tunnel Interfaces（ルーティングできる IF、crypto map の ACL が不要、GRE の 24 バイトがない、IP のユニキャストとマルチキャストだけ、設定例 `tunnel mode ipsec ipv4`・`tunnel protection ipsec profile`）
- Cisco: %TUN-5-RECURDOWN の原因と対策の文書（Document ID 22327。再帰ルーティングの原因、メッセージ、/32 のスタティックでの対策）
- 出典なし（一般的な構成として書いたもの）: 使用例の値、外側のアドレスをトンネル上で広告しないという対策、トンネル IF が up になる条件（GRE は destination への経路、VTI は SA）と GRE のキープアライブの扱い、GRE のトンネル IF の OSPF のネットワークタイプ。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 2-8 の空の節）。IPsec の IKE・SA は sec-vpn、OSPF の隣接は rt-ospf-adj にある。
- 抜け: 全部（新規）。
