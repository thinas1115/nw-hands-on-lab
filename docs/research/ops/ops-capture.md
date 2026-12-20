# ops-capture: パケットキャプチャ解析

## 1. 定義・規格
パケットキャプチャは、伝送路を流れるパケットを複製して記録し、ヘッダと内容を解析して通信の状態を確かめる方法。記録形式は pcap / pcapng、解析ツールは Wireshark・tcpdump。スイッチでの複製はポートミラーリング（Cisco では SPAN、リモートは RSPAN / ERSPAN）。

## 2. できること・制約
- 実際に流れたパケットを見て、通信がどこまで届いているかを確かめる。
  - 制約: 取った場所を通ったパケットしか見えない。経路の途中で失われたかは、複数の場所で取って比べる。
- TCP の 3 ウェイハンドシェイク・再送・ウィンドウを見て、遅さや切断の原因を調べる。
  - 制約: 暗号化された通信（TLS）は、ペイロードの中身は見えない。
- SPAN で、スイッチの他のポートの通信を複製して取る。
  - 制約: 宛先ポートの帯域を超えると複製の一部が失われる。複製の失敗は送信元の通信には影響しない。

## 3. 使用例（一般的な構成）
- 構成: スイッチ ACC1 の Gi1/0/10（サーバ SV1、10.1.30.10）の通信を、Gi1/0/48 に接続した解析用 PC で取る。
- 設定（ACC1）:
  ```
  monitor session 1 source interface Gi1/0/10 both
  monitor session 1 destination interface Gi1/0/48
  ```
- 解析: Wireshark で表示フィルタ `ip.addr==10.1.30.10 && tcp.port==443`、再送だけを見るときは `tcp.analysis.retransmission`。
- 結果: SV1 の送受信の複製が Gi1/0/48 に出る。クライアントの SYN に SV1 が SYN-ACK を返しているか、再送がどの向きで起きているかが分かる。

## 4. 導入の目的（ないと起きる問題）
- 「つながらない」「遅い」の原因が NW か端末か分からず、担当の間で切り分けが進まない。
- FW が通信を破棄したのか、サーバが応答していないのかを区別できない。
- 再送やウィンドウの縮小による遅さを、利用率のグラフだけでは見つけられない。

## 5. 動作
- SPAN: 送信元ポート（または VLAN）の受信（rx）・送信（tx）・両方（both）のフレームを、宛先ポートへ複製する。宛先ポートは通常の通信をしない。
- 表示フィルタとキャプチャフィルタ: キャプチャフィルタ（BPF、例: host 10.1.30.10）は取る時点で絞る。表示フィルタ（例: ip.addr==10.1.30.10）は取った後の表示を絞る。
- TCP の確立: SYN → SYN-ACK → ACK。応答がないと SYN が再送される（Linux は 1, 2, 4… 秒の間隔）。RST が返ると相手側で拒否されている。
- 再送の検出（Wireshark の tcp.analysis）: 同じシーケンス番号のセグメントが再び送られると Retransmission、重複 ACK が 3 回続いた後の再送は Fast Retransmission。

## 6. 類似技術との違い
- SPAN と TAP: TAP は伝送路に挿入する機器で、すべてのフレーム（エラーフレームも）を複製する。SPAN はスイッチの機能で、負荷が高いと複製を落とす。
- キャプチャと NetFlow: キャプチャはパケットそのもの、NetFlow は通信の要約（誰がどこへ何バイト）。
- 機器内のキャプチャ（monitor capture / Embedded Packet Capture）: スイッチやルータの上で直接取る。解析用 PC を接続できない場所で使う。

## 7. 適用箇所と対向で合わせる設定
- 取る場所: 問題の区間の両端（例: FW の内側と外側、クライアント側とサーバ側）で同時に取ると、どこで失われたかが分かる。
- 両端で取るときは、機器と解析 PC の時刻を NTP で合わせる。
- SPAN の宛先ポートの速度は、送信元の合計より大きくする。

## 8. 確認方法
- ACC1: `show monitor session 1`（Source Ports の Both、Destination Ports）。
- Wireshark: 統計 → 会話（Conversations）で通信相手ごとの量、Expert Information で再送・重複 ACK の数。
- 区間の両端のキャプチャで、同じパケット（IP ID や TCP のシーケンス番号）が両方にあるか。

## 9. 図にする動作
1. パケットキャプチャとは: 流れるパケットを複製して記録し、解析する。
2. SPAN: 送信元ポートのフレームを宛先ポートへ複製する。
3. 取る場所で見えるものが違う（FW の内側と外側）。
4. TCP の確立がどこで止まるか（SYN だけ / RST / 再送）。
5. Fast Retransmission（重複 ACK 3 回 → 再送）。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- 片側だけで取り、パケットが届いていないのか、相手が応答しないのかを判断する。
- 送信元に VLAN 全体を指定し、宛先ポートの帯域を超えて複製が欠ける。それを NW のパケット損失と誤解する。
- サーバ自身で取ったキャプチャの TCP チェックサムエラー（NIC のオフロード）を異常と判断する。

## 11. 出典
- Wireshark User's Guide（Display Filters、Expert Information、TCP Analysis）
- RFC 9293 Transmission Control Protocol (TCP)
- RFC 5681 TCP Congestion Control（Fast Retransmit）
- Cisco Catalyst Network Management Configuration Guide: Configuring SPAN and RSPAN

## 12. 教材の今の節と抜け
- 今: 基本[SPAN / Wireshark の画面 / TCP の流れ]、仕組み[高速再送]
- 抜け: 「パケットキャプチャとは」の図、取る場所で見えるもの（FW の内側と外側）、使用例の構成。
