# rt-mcast: マルチキャスト（IGMP・PIM）

## 1. 定義・規格
マルチキャストは、1 台の送信元から、受信を希望した複数の端末へ同じパケットを 1 本ずつ複製せずに届ける IP の通信方式。宛先はグループアドレス（224.0.0.0/4）で、端末は IGMP で「このグループを受信したい」とルータに伝え、ルータどうしは PIM で配信の木（ツリー）を作る。
- IGMPv3: RFC 9776（2025 年、RFC 3376 を置き換え）。IPv4 のプロトコル番号 2、TTL 1 で送る。
- PIM-SM（Sparse Mode）: RFC 7761。Hello は ALL-PIM-ROUTERS（224.0.0.13）に送る。
- IGMP スヌーピング: RFC 4541（スイッチがどのポートに受信者がいるかを学習する）。
- アドレスの範囲（RFC 5771）: 224.0.0.0/24 はリンク内の制御用でルータが転送しない、232.0.0.0/8 は SSM 専用、239.0.0.0/8 は組織内で使う（RFC 2365）。

## 2. できること・制約
- 映像配信・株価配信・機器の一斉配信のように、同じデータを多くの端末に送るとき、送信元と回線の負荷が受信者の数に比例して増えない。
  - 制約: UDP なので再送はない。欠けたデータの扱いはアプリケーション側で決める。
- IGMP スヌーピングで、L2 スイッチが受信者のいるポートだけに流す。
  - 制約: スヌーピングがないと、スイッチはマルチキャストをブロードキャストと同じく全ポートに流す（RFC 4541 1 章）。
- PIM-SM で、受信者のいる方向にだけ配信の木を延ばす。
  - 制約: PIM-SM には RP（Rendezvous Point）が必要（SSM を除く）。RP のアドレスを全ルータでそろえる。
- 制約: ユニキャストの経路表（RPF）に従って木を作るので、経路が非対称だと RPF の確認で破棄される。

## 3. 使用例（一般的な構成）
- 構成: 本社のサーバ室の配信サーバ 10.0.50.10 が、グループ 239.1.1.1 で社内放送の映像を送る。本社コア CORE1、WAN ルータ HQ-R1、拠点ルータ BR31-R1、拠点の受信 PC（VLAN 10、10.31.10.0/24）。RP は CORE1 のループバック 10.0.255.1。
- 設定（全ルータ・L3 スイッチ）:
  ```
  ip multicast-routing
  ip pim rp-address 10.0.255.1
  interface GigabitEthernet0/0/0
   ip pim sparse-mode
  interface Vlan10
   ip pim sparse-mode
  ```
- 結果: 拠点の PC が IGMP の Report を送ると、BR31-R1 が RP に向けて (*,239.1.1.1) の Join を送り、映像が RP 経由で届く。その後、BR31-R1 は送信元に向けて (10.0.50.10,239.1.1.1) の Join を送り、最短経路の木に切り替わる。

## 4. 導入の目的（ないと起きる問題）
- ユニキャストで 100 台に配信すると、送信元から同じデータを 100 本送り、WAN の帯域を 100 倍使う。
- IGMP スヌーピングのないスイッチでは、受信していない端末のポートにもマルチキャストが流れ、ポートの帯域を使う。
- PIM を設定していないルータは、マルチキャストを別のセグメントに転送しない（拠点に届かない）。

## 5. 動作
- IGMP（RFC 9776）:
  - ルータ（Querier）は General Query を 224.0.0.1 に送る。端末は受信したいグループを Version 3 Membership Report で 224.0.0.22 に送る。
  - 同じセグメントに複数のルータがいると、IP アドレスの小さいルータが Querier になる（6.6.2 節）。
  - IGMPv3 は送信元を指定できる（INCLUDE / EXCLUDE）。SSM（232.0.0.0/8）で使う。
- IGMP スヌーピング（RFC 4541 2.1 節）: スイッチは Report を受けたポートを、そのグループの受信者のポートとして学習する。Query が来たポートをルータのポートとする。224.0.0.X 宛ては全ポートに流す。Report の来ていないグループは、ルータのポートだけに送る（実装によっては全ポート）。
- PIM-SM（RFC 7761 3 章）:
  1. 受信側の DR が RP に向けて (*,G) の Join を送り、RP を根とする共有の木ができる。
  2. 送信側の DR は、データを Register メッセージに入れてユニキャストで RP に送る。RP が送信元に向けて (S,G) の Join を送り、ネイティブのマルチキャストが届くと Register-Stop を返す。
  3. 受信側の DR は、送信元に向けて (S,G) の Join を送り、最短経路の木（SPT）に切り替える。RP 経由の分は (S,G,rpt) の Prune で止める。
- RPF の確認（RFC 7761 4.2 節、Cisco の文書）: マルチキャストのパケットが、ユニキャストの経路表で送信元に向かう IF から入ってきたかを確かめる。違う IF から来たパケットは破棄する（ループ防止）。
- MAC アドレス（RFC 1112 6.4 節）: グループアドレスの下位 23 ビットを 01-00-5E-00-00-00 に入れる。28 ビットのうち 5 ビットが落ちるので、32 個のグループが同じ MAC アドレスになる（RFC 4541 2.1.2 節）。

## 6. 類似技術との違い
- ユニキャスト・ブロードキャスト・マルチキャスト: ユニキャストは 1 台宛て、ブロードキャストはセグメントの全台宛て（ルータは転送しない）、マルチキャストは受信を希望した端末宛て（ルータが PIM で転送する）。
- IGMP と PIM: IGMP は端末とルータの間、PIM はルータどうし。
- IGMP スヌーピングと IGMP: スヌーピングは L2 スイッチが IGMP を見て転送先を絞る機能。スイッチは IGMP のメッセージを生成しない（Querier を除く）。
- PIM-SM と SSM: PIM-SM は RP を使い、受信者は送信元を知らなくてよい。SSM は受信者が送信元を IGMPv3 で指定し、RP を使わない（232.0.0.0/8）。
- 共有の木（*,G）と最短経路の木（S,G）: 前者は RP を根にする、後者は送信元を根にする。

## 7. 適用箇所と対向で合わせる設定
- 全ルータ・L3 スイッチで: `ip multicast-routing`、配信が通る IF に `ip pim sparse-mode`、同じ RP のアドレス（`ip pim rp-address`）。
- 受信者のいる VLAN の L2 スイッチ: IGMP スヌーピング（Catalyst では既定で有効、出典なし）。ルータのいない VLAN では Querier を設定する。
- FW を通す場合: PIM（プロトコル 103、出典なし）と IGMP、マルチキャストのデータを許可する。
- 送信元のアプリケーション: TTL を経路のルータの数より大きくする（Cisco の文書。TTL が小さいと途中のルータで破棄される）。

## 8. 確認方法
- `show ip igmp groups`（受信側のルータ）: グループ 239.1.1.1 と受信者のいる IF、Last Reporter。
- `show ip pim neighbor`: PIM の隣接。
- `show ip pim rp mapping`: グループと RP の対応。
- `show ip mroute 239.1.1.1`: `(*, 239.1.1.1)` と `(10.0.50.10, 239.1.1.1)` のエントリ、フラグ（S = Sparse、C = Connected、T = SPT、J = Join SPT、F = Register、P = Pruned）、`Incoming interface` と `RPF nbr`、`Outgoing interface list`（Cisco の文書）。
- `show ip mroute count`: グループごとのパケット数（増えているか、RPF failed の数）。
- `show ip igmp snooping groups`（L2 スイッチ）: グループと受信者のポート。

## 9. 図にする動作
1. マルチキャストとは: 1 本の送信が、受信を希望した端末にだけ届く（ユニキャストで 3 本送る場合との比較、2 コマ）。
2. IGMP: 端末が Report を送り、ルータが Query を送る。
3. IGMP スヌーピング: スヌーピングがない場合は全ポート、ある場合は受信者のポートだけ（2 コマ）。
4. PIM-SM の共有の木: 受信側から RP へ (*,G) の Join、送信側から RP へ Register。
5. 最短経路の木への切り替え: (S,G) の Join と、RP 経由の Prune（前後 2 コマ）。
6. RPF の確認: 送信元に向かう IF から来たパケットだけを転送する（違う IF から来たパケットは破棄する）。
7. グループアドレスと MAC アドレスの対応（下位 23 ビット）。
8. 使用例の構成（3 章の配信サーバ・CORE1（RP）・HQ-R1・BR31-R1・受信 PC）。

## 10. よくある誤り
- 経路の途中のルータの 1 台だけ `ip pim sparse-mode` を付け忘れ、そこで配信が止まる（`show ip pim neighbor` に載らない）。
- ルータごとに RP のアドレスが違う。
- 経路が非対称で、RPF の確認でパケットが破棄される（`show ip mroute count` の RPF failed が増える）。
- 送信元の TTL が 1 で、最初のルータで破棄される。
- ルータのいない VLAN で IGMP スヌーピングだけを有効にし、Querier がいないためグループの学習が切れる（出典なし）。
- 224.0.0.X のグループを業務の配信に使い、ルータを越えない。

## 11. 出典
- RFC 9776 Internet Group Management Protocol, Version 3（RFC 3376 を置き換え。メッセージの種類、Report の宛先 224.0.0.22、Query の宛先 224.0.0.1、Querier の選出、INCLUDE / EXCLUDE、プロトコル番号 2 と TTL 1）
- RFC 7761 Protocol Independent Multicast - Sparse Mode (PIM-SM): Protocol Specification (Revised)（3.1〜3.3 節 共有の木・Register・SPT への切り替え、4.2 節 RPF、4.3.1 節 Hello と 224.0.0.13）
- RFC 4541 Considerations for IGMP and MLD Snooping Switches（1 章 スヌーピングのない場合の転送、2.1.1・2.1.2 節 転送の規則、224.0.0.X の扱い、MAC アドレスの重なり）
- RFC 5771 IANA Guidelines for IPv4 Multicast Address Assignments（224.0.0.0/24、232.0.0.0/8、239.0.0.0/8）
- RFC 1112 Host Extensions for IP Multicasting（6.4 節 下位 23 ビットを 01-00-5E-00-00-00 に入れる）
- Cisco: IP Multicast: PIM Configuration Guide, Cisco IOS Release 15S — Configuring Basic IP Multicast（`ip multicast-routing`、`ip pim sparse-mode`、`ip pim rp-address`、`ip pim ssm default`、確認のコマンド）
- Cisco: IP Multicast Troubleshooting Guide（Document ID 16450。`show ip mroute` のフラグと Incoming interface・RPF nbr・Outgoing interface list、RPF の確認、TTL）
- 出典なし（一般的な構成として書いたもの）: 使用例の値、Catalyst の IGMP スヌーピングの既定、PIM のプロトコル番号 103（RFC 7761 の読み取れた範囲になかった）、Querier がいない VLAN でのグループの学習。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーのサブ「経路制御の応用」の空の節）。ブロードキャストと ARP は l2-arp、ユニキャストの経路表は rt-principle にある。
- 抜け: 全部（新規）。
