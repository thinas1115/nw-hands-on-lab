# base-model: OSI/TCP-IP モデルとカプセル化

## 1. 定義・規格
OSI 参照モデルは、通信の機能を 7 つの層に分け、層ごとの役割と、隣の層とのやり取りを決めた枠組み（ISO/IEC 7498-1）。TCP/IP モデルは、インターネットで使うプロトコル群を 4 層（リンク・インターネット・トランスポート・アプリケーション）に分けたもの（RFC 1122）。カプセル化は、上の層のデータに各層のヘッダを付けて下の層に渡す処理。

## 2. できること・制約
- 障害の切り分けを層の順に進められる（L1: リンクが up か → L2: MAC・VLAN → L3: 経路 → L4: ポート）。
  - 制約: 実際のプロトコルは層をまたぐ（ARP は L2 と L3 の間、TLS は L4 と L7 の間）。層の番号は目安。
- 機器がどの層のヘッダまで見て転送するかを説明できる（L2 スイッチは MAC、ルータは IP、FW は L4 まで）。
  - 制約: L3 スイッチ・FW・ロードバランサは複数の層を処理する。機器の種類と層は 1 対 1 ではない。
- MTU と MSS の関係を、ヘッダの大きさから計算できる。
  - 制約: トンネル（GRE・IPsec・VXLAN）を通る区間ではヘッダが増え、MTU が小さくなる。

## 3. 使用例（一般的な構成）
- 構成: PC 10.1.10.21（VLAN 10）→ SW1 → R1（GW 10.1.10.1）→ WAN → R2 → Web サーバ 10.2.20.10:443。
- 動作: PC は HTTPS のデータに TCP ヘッダ（送信元ポート 50123、宛先 443）、IP ヘッダ（10.1.10.21 → 10.2.20.10）、Ethernet ヘッダ（宛先 MAC は GW の MAC）を付けて送る。SW1 は Ethernet ヘッダだけを見て R1 のポートへ転送する。R1 は Ethernet ヘッダを外し、IP の宛先で経路を引き、TTL を 1 減らし、WAN 側の新しい L2 ヘッダを付けて送る。IP アドレスとポート番号は途中で変わらない（NAT がない場合）。
- MTU: Ethernet の MTU 1500 で、IP ヘッダ 20 + TCP ヘッダ 20 を引くと MSS は 1460。

## 4. 導入の目的（ないと起きる問題）
- 層の区別がないと、「ping は通るが Web が開かない」（L3 は正常、L4 以上で拒否）のような症状を、どこから調べればよいか決められない。
- カプセル化を知らないと、トンネル区間で MTU が足りず、大きいパケットだけが届かない障害（ping は通るがファイル転送が止まる）を説明できない。

## 5. 動作
- 送信側: アプリケーションのデータ → TCP/UDP ヘッダ（ポート番号、シーケンス番号）→ IP ヘッダ（送信元・宛先 IP、TTL、プロトコル番号 6/17）→ Ethernet ヘッダ（宛先・送信元 MAC、EtherType 0x0800）と FCS。
- 受信側: Ethernet ヘッダの EtherType で IP と判定 → IP ヘッダのプロトコル番号で TCP と判定 → TCP の宛先ポートでアプリケーションを決める（逆カプセル化）。
- ルータを越えるとき: L2 ヘッダは区間ごとに付け直す（送信元 MAC はルータの出力 IF、宛先 MAC は次のホップ）。IP ヘッダは TTL が 1 減り、ヘッダチェックサムが再計算される。
- MTU と MSS: MTU は L2 のペイロードの最大（IP パケットの最大長、Ethernet で 1500）。MSS は TCP のデータ部分の最大で、SYN に載せて相手に伝える（IPv4・オプションなしで MTU − 40）。DF ビットが付いたパケットが MTU を超えると、ルータは破棄して ICMP Type 3 Code 4（Fragmentation Needed）を返す（パス MTU 探索、RFC 1191）。

### 各層の担当（OSI 参照モデル）
- L7 アプリケーション: アプリケーションが OSI の通信環境を使うための唯一の手段を提供する（7.1.2）。
- L6 プレゼンテーション: アプリケーション間でやり取りする情報の表現を扱う（7.2.2）。
- L5 セッション: 協調する相手とのやり取りを組織し、同期させる手段を提供する（7.3.2）。
- L4 トランスポート: 両端の間でデータを透過に転送し、上の層を転送の詳細から切り離す（7.4.2）。
- L3 ネットワーク: システム間のネットワークコネクションの確立・維持・解放の手段、経路選択と中継（7.5.2）。
- L2 データリンク: 物理層で起きる誤りの検出と回復、隣接ノード間の転送。
- L1 物理: 物理媒体の上でビット列を送受信する。
- 各層（最上位を除く）は、すぐ上の層にサービスを提供する（5.2.2.3）。同じ層同士の協調はプロトコルが定める（5.2.2.7）。モデルはサービスとプロトコル自体を定めない（1.18）。

## 6. 類似技術との違い
- OSI 7 層と TCP/IP 4 層: OSI の L5〜L7 は TCP/IP ではアプリケーション層 1 つ。L1・L2 はリンク層 1 つ（RFC 1122）。現場では「L2」「L3」「L4」「L7」と OSI の番号で呼ぶ。
- MTU と MSS: MTU は IP パケット全体、MSS は TCP のデータ部分。MSS は TCP にしかない。
- フレーム・パケット・セグメント: L2 の単位がフレーム、L3 がパケット、L4（TCP）がセグメント（UDP はデータグラム）。

## 7. 適用箇所と対向で合わせる設定
- MTU はリンクの両端で合わせる（OSPF は MTU が違うと隣接が EXSTART で止まる）。
- トンネルの区間では `ip tcp adjust-mss` で MSS を下げる（GRE なら 1436 前後、IPsec なら 1360 前後が一般的）。

## 8. 確認方法
- `show interfaces Gi0/1` の `MTU 1500 bytes`。
- PC で `ping -f -l 1472 10.2.20.10`（Windows、DF 付き 1472 + 28 = 1500）。通らなければ経路のどこかで MTU が 1500 未満。
- パケットキャプチャで各層のヘッダを展開する（Wireshark の Ethernet II / Internet Protocol / Transmission Control Protocol の行）。
- TCP の SYN の Options 欄の `Maximum segment size`。

## 9. 図にする動作
1. 7 つの層と TCP/IP 4 層の対応、各層の機器とヘッダ。
2. カプセル化: データに TCP → IP → Ethernet のヘッダが付く順と、受信側で外す順。
3. ルータを越えたとき: L2 ヘッダが付け直され、IP は TTL だけ変わる（2 区間を並べる）。
4. 受信側が EtherType → プロトコル番号 → ポート番号で渡す先を決める流れ。
5. MTU と MSS の関係（1500 = IP 20 + TCP 20 + データ 1460）と、トンネルで MTU が減る例。
6. DF 付きの大きいパケットが MTU の小さい区間で破棄され、ICMP Fragmentation Needed が返る流れ（パス MTU 探索）。
7. 層の順に切り分ける例（ping は通るが Web が開かない）。
8. 使用例の構成（3 章の PC → R1 → R2 → Web サーバ）。
9. OSI 参照モデルとは: 送信側と受信側の 7 層、各層の担当、データが下りて上がる流れ。
10. 層に分ける理由: 有線 LAN を無線 LAN に変えたとき、L1・L2 だけが取り替わり、L3 から上は変わらない（前後の 2 コマ）。
11. 機器ごとの、処理する層: L2 スイッチは L2、ルータは L3 まで、PC とサーバは L7 まで。
12. PC から Web サーバまでの 3 つの宛先（宛先 MAC は区間ごと、宛先 IP とポートは端から端まで）。
13. 同じネットワークの相手（スイッチだけ）と、別のネットワークの相手（デフォルトゲートウェイを通る）の 2 コマ。

## 10. よくある誤り
- ルータを越えても MAC アドレスが変わらないと思う（MAC は区間ごとに変わる）。
- MTU と MSS を同じ値で設定する（MSS は MTU − 40）。
- トンネル区間の MTU を考えずに、大きいパケットだけ届かない障害を見逃す。
- ICMP をすべて FW で遮断し、パス MTU 探索が動かなくなる。

## 11. 出典
- ISO/IEC 7498-1 OSI Basic Reference Model（1.18・5.2・7.1.2 を確認）
- IS 12373 Part 1:1987（ISO 7498:1984 と同じ内容のインド規格。7.2.2〜7.5.2 を確認）: https://law.resource.org/pub/in/bis/S04/is.12373.1.1987.pdf
- Oracle: Transport Interfaces Programming Guide（7 層の説明、下の層が上の層にサービスを提供すること）: https://docs.oracle.com/cd/E19504-01/802-5886/intro-45828/index.html
- Microsoft: Windows network architecture and the OSI model（L1〜L4 の説明）: https://learn.microsoft.com/en-us/windows-hardware/drivers/network/windows-network-architecture-and-the-osi-model
- RFC 1122 Requirements for Internet Hosts — Communication Layers
- RFC 791 IP、RFC 9293 TCP（MSS オプション）、RFC 1191 Path MTU Discovery
- IEEE 802.3（Ethernet フレーム、MTU 1500）
- Cisco: Resolve IPv4 Fragmentation, MTU, MSS, and PMTUD Issues with GRE and IPsec（Document ID 25885）

## 12. 教材の今の節と抜け
- 今: 基本[OSI 参照モデルとは / 7 つの層と TCP/IP / カプセル化 / ルータを越えたときに変わるもの / MTU と MSS]、mech[イーサネットフレーム / TCP ヘッダ / パス MTU 探索]
- 抜け: 受信側で渡す先を決める流れ（EtherType・プロトコル番号・ポート）、トンネルで MTU が減る例、層の順に切り分ける例、使用例。
