# l1-counters: IF カウンタと品質障害の読解

## 1. 定義・規格
IF カウンタは、インターフェースが送受信したフレーム数・バイト数と、エラー・破棄の数を、機器の起動時（または clear 時）から数えた値。IF-MIB（RFC 2863）の ifInErrors・ifInDiscards・ifOutDiscards などとして SNMP でも読める。Ethernet 固有のエラーは EtherLike-MIB（RFC 3635、dot3StatsFCSErrors など）。

## 2. できること・制約
- エラーの種類から、原因が物理層（ケーブル・光）か、デュプレックス不一致か、帯域不足かを切り分けられる。
  - 制約: カウンタは累計。いつ増えたかは、時間を置いて 2 回読んで差（増分）を取らないと分からない。
- 受信側のエラー（CRC）から、問題が対向から自分への向きにあると分かる。
  - 制約: 自分の送信が原因のエラーは、自分ではなく対向の受信カウンタに出る。両端を見る必要がある。

## 3. 使用例（一般的な構成）
- 構成: SW1 の Te1/1/1 と CORE1 の Te1/0/5 を 10GBASE-SR で接続。利用者から「ファイルコピーが遅い」。
- 確認: SW1 で `show interfaces Te1/1/1` を 2 回（60 秒間隔）読むと、input errors と CRC が 1,200 → 1,560（60 秒で 360 増）。CORE1 側の Te1/0/5 の output errors は 0、`show interfaces transceiver` で SW1 の Rx パワーが −11.8 dBm（Low Warning −9.9 dBm を下回る）。
- 判断: CORE1 → SW1 の向きのファイバかコネクタの損失。SW1 側のコネクタを清掃して Rx −3.0 dBm に戻り、CRC の増加が止まった。

## 4. 導入の目的（ないと起きる問題）
- カウンタを読まないと、「遅い」「ときどき切れる」という症状の原因が物理層にあるのか、設定や帯域にあるのか判断できない。
- 累計の値だけを見ると、過去の工事のときに増えた値を今の障害と誤って判断する。

## 5. 動作
- 受信の処理順（Cisco IOS の場合）: フレームを受ける → 長さを確かめる（64 バイト未満は runts、1518 超は giants）→ FCS を計算して合わなければ CRC（input errors にも加算）→ 受信バッファに空きがなければ overrun / no buffer → 上位で処理。
- 送信: 出力キューに空きがなければ output drops（Total output drops）。半二重でのコリジョンは collisions、64 バイト以降のコリジョンは late collision。
- 各カウンタが増える主な原因:
  - CRC: ケーブル・コネクタ・光の損失、対向のデュプレックス不一致。
  - runts: デュプレックス不一致、コリジョン。
  - late collision: デュプレックス不一致、ケーブル長の超過（半二重）。
  - input queue drops / overrun: 機器の CPU や受信処理の上限。
  - output drops: 出力 IF の帯域不足（速い IF から遅い IF へ、マイクロバースト）。
- `clear counters Gi1/0/1` で 0 に戻せる。`Last clearing of "show interface" counters` で最後に 0 にした時刻が分かる。

## 6. 類似技術との違い
- errors と discards（drops）: errors はフレームが正しく受信できなかったもの（FCS など）、discards は正しいフレームを、キューの空きがない・ACL などの理由で破棄したもの。
- input errors と CRC: input errors は runts・giants・CRC・frame・overrun などの合計。CRC はその内訳の 1 つ。
- 受信側と送信側: 自分の input errors は、対向からこちらへの向きの問題。自分の output errors は、自分の送信側の問題。

## 7. 適用箇所と対向で合わせる設定
- 両端の IF を同じ時間に読む（片側だけでは向きが分からない）。
- 監視では、カウンタの値ではなく増分（5 分あたりの増え方）に閾値を設定する。

## 8. 確認方法
- `show interfaces Gi1/0/1`: `5 minute input rate`、`input errors, CRC, frame, overrun, ignored`、`runts, giants`、`output errors, collisions, interface resets`、`late collision`、`Total output drops`、`Last clearing of "show interface" counters`。
- `show interfaces Gi1/0/1 counters errors`（Align-Err・FCS-Err・Xmit-Err・Rcv-Err・UnderSize・OutDiscards を表で）。
- `show interfaces transceiver`（光の Rx パワー）。
- SNMP で ifInErrors・ifOutDiscards を定期的に取得してグラフにする。

## 9. 図にする動作
1. カウンタとは: 機器の IF ごとに、受信・送信・エラーを数えている位置。
2. `show interfaces` の出力のどこに何のカウンタがあるか（番号付き）。
3. 受信の処理順と、どの段階で破棄したら何のカウンタが増えるか。
4. 累計と増分: 2 回読んで差を取る。
5. 向きの見分け: 自分の input errors は対向からの向き、対向の input errors は自分からの向き。
6. 帯域不足の output drops（10G から 1G へ）とマイクロバースト。
7. 使用例の構成（3 章の SW1 と CORE1）。

## 10. よくある誤り
- 累計の値だけを見て判断する（増えているかを確かめない）。
- 片側だけを見て、原因の向きを誤る。
- output drops をケーブル不良と判断する（帯域不足の症状）。
- 清掃・交換の前後でカウンタを clear せず、効果が確かめられない。

## 11. 出典
- RFC 2863 The Interfaces Group MIB、RFC 3635 Ethernet-like Interface Types MIB
- Cisco: Troubleshoot Switch Port and Interface Problems（Document ID 12027、各カウンタの意味と原因）
- Cisco: Understand the Output of show interfaces（Cisco IOS）

## 12. 教材の今の節と抜け
- 今: 基本[インターフェースのカウンタとは / show interfaces の読みどころ / カウンタの種類と原因 / 累計ではなく増分で見る / どちら向きの問題かを見分ける]、mech[処理の順番とカウンタ]
- 抜け: output drops（帯域不足）の図、`counters errors` の読み方、使用例。
