# base-icmp: ICMP（ping・traceroute と TTL）

## 1. 定義・規格
ICMP（Internet Control Message Protocol、RFC 792）は、IP の転送で起きた問題（宛先に届かない、TTL が 0 になった など）を送信元に知らせる、および到達性を確かめる（Echo）ための IP の制御用メッセージ。ping は ICMP Echo / Echo Reply で到達性と往復時間を、traceroute は TTL を 1 から増やして途中のルータから ICMP Time Exceeded を返させ、経路を調べる。

## 2. できること・制約
- ping で、宛先まで IP で届くかと往復時間を確かめる。
  - 制約: 途中の FW・ACL や宛先が ICMP を落とすと、届いていても応答がない。ping が通ってもアプリケーションのポート（TCP/UDP）に届くとは限らない（base-l4）。
- traceroute で、宛先までに通るルータを順に確かめ、どこで止まるかを調べる。
  - 制約: 途中のルータが ICMP Time Exceeded を返さない設定・レート制限だと、その段は * になる（転送はしていることがある）。戻りの経路は表示されない。
- 宛先到達不能（Destination Unreachable）のコードで、止まった理由（経路がない・ポートがない・断片化が必要）を知る。

## 3. 使用例（一般的な構成）
- 構成: 拠点 PC 192.168.10.25 → 拠点 L3SW（192.168.10.1）→ 拠点ルータ R1 → WAN → 本社ルータ HQ-R1 → サーバ 10.0.0.80。
- 確認（PC、Windows）: `tracert 10.0.0.80`
- 結果: 1 段目 192.168.10.1、2 段目 R1、3 段目 HQ-R1、4 段目 10.0.0.80。3 段目以降が * で続くなら、R1 から先（WAN か本社側）で止まっている。

## 4. 導入の目的（ないと起きる問題）
- 「つながらない」のとき、どの区間で止まっているかを特定できず、全機器を順に調べることになる。
- ping の結果の記号（. と U など）を読めないと、「応答がない」と「到達不能を返された」を区別できない。
- ICMP を FW で一律に止めると、PMTU 探索に要る「断片化が必要」（Type 3 Code 4）も止まり、大きなパケットだけ届かない障害になる（ip-mtu）。

## 5. 動作
- 主な ICMP のタイプ（RFC 792）: Echo Reply 0、Destination Unreachable 3、Source Quench 4、Redirect 5、Echo 8、Time Exceeded 11、Parameter Problem 12。
- Destination Unreachable のコード（RFC 792）: 0 ネットワーク到達不能、1 ホスト到達不能、2 プロトコル到達不能、3 ポート到達不能、4 断片化が必要だが DF が立っている、5 ソースルート失敗。
- TTL: ルータはパケットを転送するたびに TTL を減らし、0 になったパケットを破棄して送信元に Time Exceeded（Type 11 Code 0）を返す（RFC 792）。
- ICMP のエラーについて ICMP は送らない（RFC 792、エラーの連鎖を防ぐ）。
- Cisco IOS の ping（Cisco「Understanding the Ping and Traceroute Commands」）: 既定で 100 バイトの Echo を 5 回、応答の待ち時間は 2 秒。表示の記号: `!` 応答あり、`.` 待ち時間内に応答なし、`U` 宛先到達不能を受信、`Q` Source Quench、`M` 断片化できない、`?` 不明なパケット、`&` パケットの寿命切れ。
- Cisco IOS の traceroute（同文書）: UDP のデータグラムを宛先の使われていないポートへ、TTL = 1 から TTL ごとに 3 個送る。途中のルータから Time Exceeded、宛先から Port Unreachable が返ると終わる。表示: `*` 応答なし、`A` 管理上の禁止（ACL など）、`H` ホスト到達不能、`N` ネットワーク到達不能、`P` プロトコル到達不能、`U` ポート到達不能。
- Windows の tracert（Microsoft Learn）: ICMP Echo Request を TTL = 1 から 1 ずつ増やして送る。最大ホップ数の既定は 30（/h）、待ち時間の既定は 4000 ミリ秒（/w）。

## 6. 類似技術との違い
- Cisco の traceroute（UDP）と Windows の tracert（ICMP Echo）: 送るパケットが違う。FW が UDP だけ、または ICMP だけを通す環境では、片方だけ結果が出る。
- ping と traceroute: ping は宛先までの到達性、traceroute は途中の段ごとの応答。
- ICMP と TCP/UDP: ICMP はポート番号を持たない（base-l4）。

## 7. 適用箇所と対向で合わせる設定
- 監視・切り分けに使う区間の FW・ACL で、Echo / Echo Reply と、Time Exceeded・Destination Unreachable（特に Type 3 Code 4）を許可する。
- 監視サーバから ping で死活監視する機器は、監視サーバからの Echo を ACL で許可する（ops-monitor）。

## 8. 確認方法
- Cisco `ping 10.0.0.80`: 結果の行（`!!!!!` / `.....` / `U.U.U`）と「Success rate is 100 percent (5/5)」の行。
- Cisco `ping 10.0.0.80 source Vlan10`: 送信元を指定して、戻りの経路も含めて確かめる。
- Cisco `traceroute 10.0.0.80` / Windows `tracert 10.0.0.80`: 各段のアドレスと、* や記号が出始める段。
- `show ip traffic`（ICMP の送受信の数）。

## 9. 図にする動作
1. ICMP とは: ルータや宛先が、届かなかった理由を送信元へ返す様子。
2. ping の Echo と Echo Reply の往復。
3. TTL: ルータを通るたびに 1 減り、0 になったルータが Time Exceeded を返す。
4. traceroute: TTL = 1、2、3 と増やし、各段のルータが順に応答する流れ。
5. ping の結果の記号（! . U）が出る場面の違い。
6. 途中で止まる経路の traceroute（ある段から * が続く）。
7. 使用例の構成（3 章の機器・アドレス・結果）。

## 10. よくある誤り
- 途中の段が * なのを、そこで止まっていると判断する（その先の段が応答していれば転送はしている）。
- ping の送信元を指定せず、ルータの出口 IF のアドレスから送って「通る」と判断する（端末の VLAN からの戻りの経路は確かめていない）。
- ICMP を一律に破棄し、PMTU 探索が止まる（ip-mtu）。

## 11. 出典
- RFC 792 Internet Control Message Protocol（タイプ・コード、TTL が 0 のときの破棄、ICMP について ICMP を送らない）
- Cisco: Understanding the Ping and Traceroute Commands（Document ID 12778、記号の意味、既定値、traceroute の UDP の動作）
- Microsoft Learn: tracert（Windows Commands、ICMP Echo を使う、既定値）
- 出典なし（一般的な運用として書いたもの）: 途中の段の * の解釈、ICMP を FW で許可する種類。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 1-9 の空の節）。切り分け手法（ts-method）で ping・traceroute を使うが、ICMP と TTL の節はない。
- 抜け: 全部（新規）。
