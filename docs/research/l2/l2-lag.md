# l2-lag: リンクアグリゲーション (LACP)

## 1. 定義・規格
リンクアグリゲーション（LAG）は、同じ 2 台の機器の間の複数の物理リンクを、1 本の論理リンクとして扱う技術。LACP（Link Aggregation Control Protocol）は、両端が LACPDU を交換して、束ねてよいリンクを決め、状態を監視するプロトコル（IEEE 802.1AX、旧 802.3ad）。Cisco では EtherChannel / Port-channel と呼ぶ。

## 2. できること・制約
- 帯域を増やせる（1G × 4 本で論理 4G）。
  - 制約: 1 つのフロー（同じ送信元・宛先の組）は 1 本のリンクしか使わないので、1 フローの速度はメンバ 1 本分が上限。
- メンバの 1 本が切れても、残りで通信を続けられる（STP の再計算が起きない）。
  - 制約: 束ねられるのは同じ 2 台の間だけ（2 台に分けるには MC-LAG やスタック、l2-stack）。
- STP からは 1 本のリンクに見えるので、どのメンバもブロックされない。
  - 制約: 静的 LAG（mode on）では、対向の設定誤りや片方向の障害を検知できず、ループやフレームの消失になる。

## 3. 使用例（一般的な構成）
- 構成: アクセス SW1 と CORE1 を 1G × 2 本（Gi1/1/1-2 ↔ Gi1/0/1-2）で接続。Port-channel1 をトランクにする。
- 設定（両端）:
  ```
  interface range Gi1/1/1 - 2
   channel-group 1 mode active
  interface Port-channel1
   switchport mode trunk
   switchport trunk allowed vlan 10,20
  port-channel load-balance src-dst-ip
  ```
- 結果: `show etherchannel summary` で `Po1(SU)`、メンバが `Gi1/1/1(P) Gi1/1/2(P)`。PC ごとの通信が送信元・宛先 IP のハッシュで 2 本に振り分けられる。1 本を抜くと、残りの 1 本ですべてを運ぶ（1 秒未満で切り替わる）。

## 4. 導入の目的（ないと起きる問題）
- 2 本を LAG にせずにつなぐと、STP が 1 本をブロックし、帯域は 1 本分のまま。
- 静的 LAG で片側だけ設定を誤ると、ループやフレームの消失が起き、検知されない。LACP なら束ねずに `(I)` や `(s)` で止まる。

## 5. 動作
- LACPDU: 各メンバで定期的に送る（fast 1 秒 / slow 30 秒、既定は slow）。System ID（priority + MAC）、Key（束ねるグループ）、Port の状態（Actor State: Activity・Timeout・Aggregation・Synchronization・Collecting・Distributing）を含む。
- モード: active は自分から LACPDU を送る。passive は受けたときだけ応答する。active-active・active-passive は束ねる。passive-passive は誰も送らないので束ねない。on は LACP を使わない静的 LAG（対向も on が必要）。
- 束ねる条件: メンバの速度・デュプレックス・VLAN 設定（アクセスの VLAN、トランクの許可 VLAN・ネイティブ VLAN）が同じで、対向の System ID と Key が同じこと。違うメンバは suspended（`(s)`）や独立（`(I)`）になる。
- 障害の検知: LACPDU を 3 回受けないと（slow で 90 秒、fast で 3 秒）メンバを外す。物理リンクのダウンはすぐ外す。
- ハッシュ: 送信側が、フレームのヘッダ（MAC・IP・L4 ポート）からハッシュ値を計算し、メンバを選ぶ。同じフローはいつも同じメンバ（順序が入れ替わらない）。受信側は自分のハッシュで返すので、行きと帰りで違うメンバを使うことがある。

## 6. 類似技術との違い
- LAG と LACP: LAG は束ねた状態（論理リンク）、LACP は束ねるかを決めるプロトコル。LACP なしの LAG が静的 LAG（mode on）。
- LACP と PAgP: PAgP は Cisco 独自の同じ目的のプロトコル（desirable / auto）。
- LAG と ECMP: LAG は L2 で同じ 2 台の間の複数リンク、ECMP は L3 で同じコストの複数の経路（ネクストホップが別でもよい）。

## 7. 適用箇所と対向で合わせる設定
- 両端でそろえる値: LACP のモード（少なくとも片側 active）、メンバの速度・デュプレックス、トランク設定（許可 VLAN・ネイティブ VLAN）、MTU。
- ハッシュの方式は送信側ごとに設定する（両端で違っても束ねられる）。拠点間のように宛先が少ない通信では、L4 ポートまで含めると振り分けが偏りにくい。
- メンバ数は 2・4・8 本にする（ハッシュの分配が均等になる。機種による）。

## 8. 確認方法
- `show etherchannel summary`（Port-channel の状態 `(SU)`、メンバの状態 `(P)` 束ねている、`(I)` 独立、`(s)` suspended、`(D)` down）。
- `show lacp neighbor`（対向の System ID・Port・Key・State）、`show lacp internal`（自分の State）。
- `show etherchannel load-balance`（ハッシュの方式）、`show interfaces Gi1/1/1` の output rate をメンバごとに比べる（偏りの確認）。
- `show interfaces Po1`（論理リンクの帯域 BW 2000000 Kbit）。

## 9. 図にする動作
1. LAG とは: 2 本を 1 本の論理リンクとして扱い、STP がブロックしない構成。
2. 束ねたときの動作: 1 本が切れても残りで続く（2 コマ）。
3. 1 フローは 1 本: ハッシュで同じメンバを使う。
4. LACP のモードの組み合わせ（active/passive の 4 コマ）。
5. 束ねる条件が合わないメンバが suspended になる例。
6. 静的 LAG（on）の片側だけの設定でループになる例と、LACP で止まる例。
7. ハッシュの方式による振り分けの偏り（宛先 1 つの通信が 1 本に集まる）。
8. `show etherchannel summary` の読み方。
9. 使用例の構成（3 章の SW1 と CORE1）。

## 10. よくある誤り
- メンバごとに設定を変える（片方だけトランクの許可 VLAN を変える）。設定は Port-channel 側で行う。
- 1 フローの速度がメンバ 1 本分しか出ないことを、障害と判断する。
- 両端を passive にして束ならない。
- 静的 LAG（on）を使い、片方向の障害を検知できない。

## 11. 出典
- IEEE 802.1AX-2020 Link Aggregation
- Cisco Catalyst 9300 Layer 2 Configuration Guide（Configuring EtherChannels）
- Cisco: Understand EtherChannel Load Balance and Redundancy on Catalyst Switches（Document ID 12023）

## 12. 教材の今の節と抜け
- 今: 基本[束ねるとどうなるか / LAG と LACP の違い / LACP のモード / 使う場面と、両端でそろえる値 / 振り分け（ハッシュ） / 状態の確認]、mech[LACP の情報 / ハッシュによる振り分け]、design[LAG と ECMP]
- 抜け: suspended になる例、静的 LAG でループになる例、振り分けの偏り、使用例。
