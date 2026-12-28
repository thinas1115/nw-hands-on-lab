# l2-arp: MAC 学習 / ARP

## 1. 定義・規格
MAC 学習は、スイッチが受けたフレームの送信元 MAC アドレスと受信ポートを MAC アドレステーブルに登録する動作（IEEE 802.1Q のフィルタリングデータベース）。ARP（Address Resolution Protocol）は、同じサブネットの IP アドレスから MAC アドレスを調べるプロトコル（RFC 826）。

## 2. できること・制約
- スイッチは学習した MAC のポートだけにフレームを送るので、他のポートに不要なフレームが届かない。
  - 制約: テーブルにない宛先と、ブロードキャストは同じ VLAN の全ポートへフラッディングする。エージングタイム（Cisco IOS の既定 300 秒）の間に通信がないと、エントリは消える。
- ARP で、IP アドレスだけ知っている相手の MAC を調べて送れる。
  - 制約: ARP は同じサブネットの中だけ。別のサブネットの宛先には、GW の MAC を ARP で調べて GW に送る。ARP には認証がなく、なりすましができる（l2-sec の DAI）。

## 3. 使用例（一般的な構成）
- 構成: PC-A 10.1.10.21（MAC aaaa.aaaa.0021）が SW1 の Gi1/0/5、GW は CORE1 の Vlan10 10.1.10.1（MAC 00aa.bb00.0001）。PC-A から本社のサーバ 10.2.20.10 へ通信する。
- 動作: PC-A は 10.2.20.10 が別のサブネットなので、GW 10.1.10.1 の MAC を ARP で調べる（ブロードキャスト）。CORE1 が応答し、PC-A は宛先 MAC 00aa.bb00.0001・宛先 IP 10.2.20.10 で送る。SW1 は ARP 要求を受けたときに aaaa.aaaa.0021 を Gi1/0/5 として学習している。
- 調査: 「この IP の端末はどこのポートか」は、CORE1 の `show ip arp 10.1.10.21` で MAC を調べ、SW1 の `show mac address-table address aaaa.aaaa.0021` でポートを調べる。

## 4. 導入の目的（ないと起きる問題）
- 宛先の MAC が分からないと、Ethernet のフレームを作れず送信できない。GW の ARP が解決できないと、別のサブネットへの通信がすべて止まる。
- MAC 学習がないと、スイッチはすべてのフレームを全ポートに送ることになる（リピータハブと同じ）。

## 5. 動作
- MAC 学習: フレームを受けると、送信元 MAC・VLAN・受信ポートをテーブルに登録する（すでにあれば時刻を更新、別のポートなら移す）。宛先 MAC で引き、あればそのポートへ、なければ同じ VLAN の受信ポート以外へフラッディング。
- ARP 要求: 宛先 MAC ff:ff:ff:ff:ff:ff（ブロードキャスト）、「10.1.10.1 の MAC は？送信元は 10.1.10.21 / aaaa.aaaa.0021」。
- ARP 応答: 該当するホストだけがユニキャストで応答する。要求を受けたホストは、要求の送信元の IP と MAC を自分の ARP テーブルに登録する。
- ARP テーブルの保持時間: Cisco IOS の既定 4 時間、Windows は数十秒〜数分（到達可能性の確認で変わる）。
- GARP（Gratuitous ARP）: 自分の IP について自分で送る ARP。IP の重複検出と、FHRP の切替時に新しい MAC を周りに知らせるのに使う。
- 送信先の判定: 宛先 IP が自分のサブネット内なら宛先そのものの MAC、外なら GW の MAC を使う。
- 宛先 MAC の種類: ユニキャスト（1 台）、ブロードキャスト（ff:ff:ff:ff:ff:ff、同じ VLAN の全機器）、マルチキャスト（IPv4 は 01:00:5e で始まる。グループに入っていない機器は受けても処理しない）。

## 6. 類似技術との違い
- MAC アドレステーブルと ARP テーブル: MAC テーブルはスイッチが持つ「MAC → ポート」、ARP テーブルは IP を持つ機器（PC・ルータ・L3 スイッチ）が持つ「IP → MAC」。
- ARP と IPv6 の ND（Neighbor Discovery、RFC 4861）: IPv6 では ICMPv6 の Neighbor Solicitation / Advertisement で同じことを行う（マルチキャストを使う）。
- Proxy ARP: ルータが別のサブネットの IP について、自分の MAC で代わりに応答する動作。

## 7. 適用箇所と対向で合わせる設定
- 端末の GW とサブネットマスクを、実際の GW のアドレスとサブネットに合わせる（マスクを誤ると、GW に送るべき宛先に ARP を出して届かない）。
- MAC のエージングタイム（300 秒）と ARP の保持時間（4 時間）の差で、片方向の通信がフラッディングになる場合がある（非対称ルーティングの構成）。

## 8. 確認方法
- スイッチ: `show mac address-table address aaaa.aaaa.0021`（VLAN・MAC・Type DYNAMIC・Ports）、`show mac address-table interface Gi1/0/5`、`show mac address-table count`。
- ルータ・L3 スイッチ: `show ip arp 10.1.10.21`（Protocol・Address・Age (min)・Hardware Addr・Type・Interface。Age が `-` は自分の IF）。
- PC: `arp -a`（Windows）、`ip neigh`（Linux）。
- パケットキャプチャで `arp` を表示フィルタにして、要求と応答の組を見る。

## 9. 図にする動作
1. MAC アドレスと ARP とは: IP から MAC を調べてフレームを作る流れ。
2. MAC 学習: 受けたフレームの送信元 MAC とポートを登録する前後。
3. 宛先 MAC がテーブルにないとき（フラッディング）と、あるとき（そのポートだけ）。
4. ARP の要求（ブロードキャスト）と応答（ユニキャスト）のシーケンス。
5. 別のサブネットの宛先: GW の MAC を ARP で調べ、宛先 IP はそのまま送る。
6. GARP: IP の重複検出と、FHRP の切替時の通知。
7. IP からポートを探す手順（CORE1 の ARP → SW1 の MAC テーブル）。
8. 使用例の構成（3 章の PC-A・SW1・CORE1）。
9. ユニキャスト・ブロードキャスト・マルチキャストが、どの機器に届くかの 3 コマ。

## 10. よくある誤り
- 端末のサブネットマスクを誤り、別のサブネットの宛先に直接 ARP を出す。
- MAC テーブルの「ポート」を見て、そこが端末のポートだと判断する（アップリンクのポートで学習している場合は、次のスイッチを調べる）。
- ARP のキャッシュが残っていて、機器を入れ替えた直後に通信できない（`clear arp-cache` が要る）。

## 11. 出典
- RFC 826 An Ethernet Address Resolution Protocol
- RFC 5227 IPv4 Address Conflict Detection（GARP・ARP Probe）
- IEEE 802.1Q（Filtering Database、エージング）
- Cisco Catalyst 9300 Layer 2 Configuration Guide（MAC アドレステーブル、エージングタイムの既定 300 秒）
- Cisco IOS IP Addressing Configuration Guide（ARP、既定の保持時間 4 時間）

## 12. 教材の今の節と抜け
- 今: 基本[MAC アドレスと ARP とは / MAC アドレステーブル / ARP の流れ / GW の MAC に送るとき / MAC から接続ポートを探す]、mech[ARP パケット]
- 抜け: フラッディングの図、GARP、確認コマンドの出力の読み方、使用例。
