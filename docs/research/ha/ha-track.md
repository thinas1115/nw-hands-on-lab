# ha-track: 障害の検知と追従（track・IP SLA・BFD）

## 1. 定義・規格
track は、IF の状態・経路の有無・IP SLA の結果などのオブジェクトを監視し、その Up/Down に応じて FHRP の priority やスタティックルートを変える機能（Cisco IOS の Enhanced Object Tracking）。IP SLA は ICMP echo などのプローブを定期的に送って到達性・遅延を測る機能。BFD（RFC 5880 / 5881）は、隣接する 2 台の間で短い間隔の制御パケットを交換し、転送経路の故障をミリ秒単位で検知するプロトコル。

## 2. できること・制約
- 自分の IF 以外の障害（上流の回線・対向の先）を、FHRP の切替やスタティックルートの削除に反映できる。
  - 制約: 監視している対象しか分からない。監視先の選び方を誤ると、障害でも Down にならない・障害でないのに Down になる。
- IP SLA で、回線の先の機器まで実際にパケットが届くかを確かめられる。
  - 制約: 周期（既定 60 秒、短くして 5 秒など）とタイムアウトの分だけ検知が遅れる。プローブの宛先が 1 台だと、その機器の停止でも切り替わる。
- BFD でルーティングプロトコル・スタティックの切替を 1 秒未満にできる。
  - 制約: 両端の機器が BFD に対応している必要がある。CPU で処理する機種では短い間隔で誤検知する。

## 3. 使用例（一般的な構成）
- 構成: コア L3 スイッチ 2 台（CORE1・CORE2）が VLAN 10 の HSRP。CORE1 の上流 IF Gi1/0/1 が WAN ルータ WAN1 につながる。
- 設定（CORE1）:
  ```
  track 1 interface GigabitEthernet1/0/1 line-protocol
  interface Vlan10
   standby 10 priority 110
   standby 10 preempt
   standby 10 track 1 decrement 20
  ```
- 結果: Gi1/0/1 がダウンすると track 1 が Down になり、CORE1 の priority が 110 − 20 = 90 になる。CORE2（100）が preempt で Active になり、端末の通信は CORE2 から上流に出る。

## 4. 導入の目的（ないと起きる問題）
- FHRP は相手の Hello しか見ていないので、Active の上流の回線が切れても Active のままで、端末の通信は Active で止まる。
- スタティックルートは自分の IF が up のままなら消えないので、対向の先の障害では予備の経路に切り替わらない（rt-static）。
- OSPF・BGP の Hello / Dead（OSPF 既定 10/40 秒、BGP 既定 60/180 秒）だけでは、検知に数十秒〜数分かかる。

## 5. 動作
- track の種類: `interface ... line-protocol`（IF の up/down）、`ip route 0.0.0.0/0 reachability`（経路が RIB にあるか）、`ip sla 1 reachability`（IP SLA の結果）。複数をまとめる `track list boolean and/or`。
- track の delay: `delay down 5 up 30` で、状態が変わってから反映するまでの待ち時間を決める（フラップで行き来しないように）。
- IP SLA: `frequency`（送る間隔、秒）、`timeout`（応答を待つ時間、ミリ秒）、`threshold`。応答がないと return code が Timeout になり、track が Down になる。
- BFD: 両端が `bfd interval 300 min_rx 300 multiplier 3` などを交換し、multiplier 回続けて受からないと Down と判定する（例: 300 ms × 3 = 900 ms）。BFD の Down をクライアント（OSPF・BGP・スタティック・HSRP）に通知し、隣接や経路をすぐに落とす。
- BFD の echo モード: 自分宛のパケットを相手に折り返させ、相手の転送経路も確かめる。

## 6. 類似技術との違い
- track と FHRP の Hello: Hello は FHRP 機器どうしの生存確認、track は FHRP 以外の対象の確認。
- IP SLA と BFD: IP SLA は何ホップ先でもよく、周期は秒単位。BFD は隣接する機器（または multihop の相手）との間で、ミリ秒単位。
- BFD とルーティングプロトコルのタイマ短縮: タイマを短くすると Hello を CPU で処理する負荷が増える。BFD はハードウェアで処理する機種が多い。
- UDLD: 光ファイバの片方向リンクを検知する（L1/L2）。

## 7. 適用箇所と対向で合わせる設定
- BFD は両端で有効にし、間隔を合わせる（遅い方に合わせて動く）。
- IP SLA の宛先は、監視したい経路を通ってしか届かないアドレスにする。送信元 IF を指定する。
- HSRP の decrement は、下げた後の priority が相手より小さくなる値にする。相手に preempt を付ける。

## 8. 確認方法
- `show track 1`（State Up/Down、変化の回数と時刻、Tracked by: HSRP Vlan10 10 など）。
- `show standby Vlan10`（Track object 1 state Down decrement 20、Priority 90 (configured 110)）。
- `show ip sla statistics 1`（Latest operation return code、Number of failures）。
- `show bfd neighbors detail`（State Up、Holddown、Registered protocols: OSPF CEF）。

## 9. 図にする動作
1. track なし: 上流の IF が切れても HSRP の Active が変わらず、通信が止まる。
2. track あり: 上流の IF ダウン → track Down → priority 110 → 90 → CORE2 が Active、の数コマ。
3. IP SLA: 回線の先の機器への ping が失敗して track が Down になる（自分の IF は up のまま）。
4. BFD: 300 ms × 3 で検知し、OSPF の隣接をすぐに落とす流れと、Dead 40 秒を待つ場合の比較。
5. 使用例の構成（3 章の機器・アドレス・設定の結果）。
6. track と BFD とは: 監視するもの → track の Up/Down → 変わるもの、と BFD の検知。

## 10. よくある誤り
- decrement が小さく、下げても相手の priority を下回らない。
- 相手に preempt がなく、priority が下がっても切り替わらない。
- IP SLA の宛先が予備経路でも届き、track が Down にならない。
- BFD を片側だけ有効にしている。
- delay を付けず、フラップのたびに切り替わる。

## 11. 出典
- Cisco IOS IP Application Services Configuration Guide: Configuring Enhanced Object Tracking
- Cisco IOS IP SLAs Configuration Guide
- RFC 5880 Bidirectional Forwarding Detection (BFD)、RFC 5881 BFD for IPv4 and IPv6 (Single Hop)
- Cisco IOS IP Routing: BFD Configuration Guide

## 12. 教材の今の節と抜け
- 今: 基本[上流の障害を伝える / IP SLA / BFD / 何を見て切り替えるか]、仕組み[タイマと切替時間]
- 抜け: 「track とは」（FHRP・スタティックが見ていない障害）、decrement と preempt の組み合わせの数値例、track の delay、BFD の interval × multiplier、IP SLA の宛先の選び方。
