# rt-eigrp: EIGRP（既存網の運用と OSPF への移行）

## 1. 定義・規格
EIGRP（Enhanced Interior Gateway Routing Protocol）は、Cisco が作った距離ベクトル型の IGP。隣接ルータから受け取った距離（Reported Distance）に自分からその隣接までのコストを足して経路を選び、DUAL（Diffusing Update Algorithm）でループのない予備の経路をあらかじめ持つ。仕様は RFC 7868（Informational、2016 年）で公開されている。
- IP プロトコル番号 88。IPv4 では 224.0.0.10、IPv6 では FF02::A のマルチキャストで Hello と Update を送る（RFC 7868 4 章・6.1 節）。
- 企業網では、Cisco 製ルータだけで組んだ古い網に残っていることがある。新しく組む網では OSPF を使うことが多い（出典なし。スキルツリーのサブ「経路制御の応用」に置いた理由）。

## 2. できること・制約
- 予備の経路（Feasible Successor）を事前に持ち、最適経路の隣接が落ちたときに問い合わせなしで切り替えられる。
  - 制約: 予備の経路の条件（Feasibility Condition）を満たす隣接がないと、経路は Active になり隣接に Query を送って待つ（遅い）。
- `variance` で、コストの違う経路にも負荷分散できる（不等コスト負荷分散）。
  - 制約: 使えるのは Feasible Successor の経路だけ（Cisco の文書）。
- スタブ（`eigrp stub`）にした拠点ルータには Query が送られず、本社側の Active の範囲が狭くなる。
  - 制約: スタブは経路の広告を減らすだけではない。拠点に送る経路を減らすには、本社側で集約を設定する（Cisco の文書）。
- 制約: Cisco 以外の機器で動かない場合がある。マルチベンダーの網では OSPF を使う。

## 3. 使用例（一般的な構成）
- 構成: 本社ルータ HQ-R1 と拠点ルータ BR21-R1 が EIGRP の AS 100 で経路を交換している既存網。本社 LAN 10.0.0.0/16、拠点 LAN 10.21.0.0/24、WAN 172.16.21.0/30。本社は今後 OSPF に移す予定。
- 設定（BR21-R1）:
  ```
  router eigrp 100
   network 10.21.0.0 0.0.0.255
   network 172.16.21.0 0.0.0.3
   passive-interface GigabitEthernet0/0/1
   eigrp stub connected summary
  ```
- 結果: `show ip eigrp neighbors` に HQ-R1（172.16.21.1）が載る。HQ-R1 の経路表に 10.21.0.0/24 が `D`（AD 90）で載る。BR21-R1 はスタブなので、本社の別の経路が消えても BR21-R1 に Query は来ない。

## 4. 導入の目的（ないと起きる問題）
- 既存網の EIGRP を読めないと、障害時に `show ip route` の `D` / `D EX` の経路がどこから来たか分からず、切り分けが止まる。
- OSPF へ移行するとき、EIGRP と OSPF を同じルータで並べて動かす期間がある。AD（EIGRP 内部 90、OSPF 110、EIGRP 外部 170）を知らないと、どちらの経路が使われるかを読み違える。
- スタブにしていない拠点が多い網では、1 本の経路が消えたときに全ルータへ Query が広がり、応答の遅れから Stuck-in-Active（SIA）で隣接が落ちる。

## 5. 動作
- 隣接の確立（RFC 7868 5.3 節、Cisco の設定ガイド）: Hello を 5 秒ごとに送る（低速の NBMA では 60 秒）。Hold Time の既定は Hello の 3 倍（15 秒）。K 値（メトリックの係数）が一致しないと隣接にならない。AS 番号も一致が必要（RFC 7868 6.1 節）。新しい隣接は pending の状態から、ユニキャストとマルチキャストの両方で届くことを確かめて確立する。
- パケットの種類（RFC 7868 4 章）: Hello（ACK を含む）、Update、Query（SIA-Query を含む）、Reply（SIA-Reply を含む）、Request。
- メトリック（RFC 7868 5.6.1.1 節、classic）: `metric = 256 × (K1×BW + K2×BW/(256−LOAD) + K3×DELAY) × K5/(REL+K4)`。既定は K1 = K3 = 1、他は 0 なので `256 × (BW + DELAY)`。BW は経路上の最小の帯域（kbps）で 10^7 を割った値、DELAY は出 IF の遅延（10 マイクロ秒単位）の合計。
- DUAL の用語（RFC 7868 2.2・3.2 節）:
  - Reported Distance（RD）: 隣接が広告する、隣接から宛先までの距離。
  - Feasible Distance（FD）: 経路が最後に Passive になったときの最小の距離。
  - Feasibility Condition: 隣接の RD が自分の FD より小さいこと。満たせば、その隣接を通ってもループしない。
  - Successor: 今使っている次ホップ。Feasible Successor: Feasibility Condition を満たす予備の次ホップ。
  - Passive: Successor がいて使える状態。Active: Successor がなく、隣接に Query を送って計算中の状態。
- SIA（RFC 7868 2.2・4.4.1 節）: Active が 3 分続くと SIA（Cisco の実装）。半分の 90 秒で SIA-Query を送り、応答がなければ応答しない隣接をリセットする。
- 不等コスト負荷分散（Cisco の文書）: `variance n` で、最小メトリックの n 倍未満の経路も使う。Feasible Successor でない経路は使わない。

## 6. 類似技術との違い
- EIGRP と OSPF: OSPF はリンクステート型で、エリア内の全ルータが同じトポロジを持って最短経路を計算する。EIGRP は隣接から受け取った距離で選ぶ。OSPF は標準（RFC 2328）でマルチベンダー。
- Successor と Feasible Successor: 前者は経路表に載る次ホップ、後者は経路表に載らない予備（`variance` を設定した場合を除く）。
- 内部経路（`D`、AD 90）と外部経路（`D EX`、AD 170）: 外部経路は他のプロトコルから再配布された経路（Cisco の文書）。
- classic モード（`router eigrp 100`）と named モード（`router eigrp NAME` + `address-family ipv4 autonomous-system 100`）: named モードは 64 ビットのメトリックを使う（Cisco の設定ガイド）。

## 7. 適用箇所と対向で合わせる設定
- 両端で: AS 番号、K 値、認証（使う場合はキー）、同じサブネット。
- Hello と Hold Time は一致しなくても隣接になる（相手の Hold Time で判断する）が、そろえておく（出典なし）。
- 拠点ルータ: `eigrp stub`。本社側: 拠点向けの集約（`ip summary-address eigrp`）。
- OSPF への移行中: EIGRP と OSPF の間の再配布（rt-redist）と、どちらの経路を使うかを AD で決める。

## 8. 確認方法
- `show ip eigrp neighbors`: 隣接のアドレス、IF、Hold、Uptime。載っていなければ AS・K 値・サブネットを確認する。
- `show ip eigrp topology`: 宛先ごとに `P`（Passive）か `A`（Active）、`successors` の数、`FD is ...`。その下の `via 172.16.21.1 (3072/2816)` の括弧内は、その隣接を通った距離 / 隣接の RD（出力例は Cisco の FAQ の形）。
- `show ip route eigrp`: `D` と `D EX` の経路、`[90/3072]` の AD とメトリック。
- `show ip protocols`: `Distance: internal 90 external 170`、K 値、スタブの設定。
- ログ: `%DUAL-5-NBRCHANGE`（隣接の up / down、SIA の場合は理由に stuck in active）。

## 9. 図にする動作
1. EIGRP とは: 隣接から受け取った距離（RD）に自分のコストを足して経路を選ぶ（OSPF との違い、2 コマ）。
2. 隣接の確立: Hello を 224.0.0.10 に送り、AS と K 値が一致すると隣接になる（一致しない例との比較）。
3. FD・RD と Feasibility Condition: 3 台の隣接の RD を比べ、Successor と Feasible Successor が決まる。
4. 切り替え: Successor の隣接が落ちたとき、Feasible Successor があればすぐ切り替わり、なければ Active になって Query を送る（2 コマ）。
5. スタブ: 拠点をスタブにすると Query が拠点に送られない（前後 2 コマ）。
6. `variance`: Feasible Successor の経路だけが負荷分散に加わる。
7. OSPF への移行: 同じルータで EIGRP と OSPF が動く期間、AD で経路が選ばれる（D 90、O 110、D EX 170）。
8. 使用例の構成（3 章の HQ-R1・BR21-R1、AS 100）。

## 10. よくある誤り
- 両端で AS 番号を変えて設定し、隣接にならない。
- 拠点をスタブにせず、本社の経路が 1 本消えただけで多くの拠点に Query が広がり、SIA で隣接が落ちる。
- `variance` を設定したのに、Feasible Successor でない経路が使われると思い込む。
- OSPF への移行中、OSPF から EIGRP に再配布した経路（`D EX`、AD 170）と OSPF の経路（AD 110）の優先を読み違える。
- `passive-interface` を WAN 側に付けて隣接が張れない。

## 11. 出典
- RFC 7868 Cisco's Enhanced Interior Gateway Routing Protocol (EIGRP)（4 章 パケットの種類と 224.0.0.10、2.2・3.2 節 DUAL の用語、5.3.2 節 Hello 5 秒・Hold 3 倍・K 値の一致、4.4.1 節 SIA 3 分・SIA-Query 90 秒、5.5 節 K 値の既定、5.6.1.1 節 メトリックの式、6.1 節 プロトコル番号 88・AS の一致）
- Cisco: IP Routing: EIGRP Configuration Guide, Cisco IOS Release 15S — Configuring EIGRP（スタブの動作と集約、Hello と Hold の既定、named モード、passive-interface）
- Cisco: How Does Unequal Cost Path Load Balancing (Variance) Work in IGRP and EIGRP?（Document ID 13677。variance n、Feasible Successor でない経路は使わない）
- Cisco: Enhanced Interior Gateway Routing Protocol (EIGRP) Frequently Asked Questions（Document ID 13681。`Distance: internal 90 external 170`、`show ip eigrp topology` の出力例、SIA の原因）
- 出典なし（一般的な構成として書いたもの）: 使用例の値、企業網で EIGRP が既存網に残るという位置付け、Hello と Hold を両端でそろえること、via 行の括弧内の読み方（RFC の FD・RD の定義と出力例から読んだもの）。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーのサブ「経路制御の応用」の空の節）。再配布は rt-redist、AD は rt-principle にある。
- 抜け: 全部（新規）。
