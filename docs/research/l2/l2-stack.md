# l2-stack: スタック / MC-LAG

## 1. 定義・規格
スタックは、複数台のスイッチを専用のケーブルでつなぎ、1 台のスイッチとして管理・転送する技術（Cisco StackWise・StackWise Virtual、Juniper Virtual Chassis など、メーカー独自）。MC-LAG（Multi-Chassis LAG）は、2 台のスイッチが制御プレーンを別に持ったまま、対向からは 1 台に見える LAG を作る技術（Cisco vPC、Arista MLAG など、メーカー独自。対向は通常の LACP）。

## 2. できること・制約
- 2 台に分けたリンクを 1 つの LAG にでき、STP にブロックさせずに両方のリンクを使える（どちらの方式も）。
  - 制約: 2 台の間の接続（スタックケーブル・ピアリンク）とその設計が必要。
- スタック: 管理 IP・設定ファイルが 1 つで、運用が 1 台分。
  - 制約: 制御プレーンが 1 つなので、ソフトウェアの更新は全台同時（再起動で全体が止まる構成が多い）。アクティブの障害時に制御の切替が起きる。
- MC-LAG: 各スイッチが独立した制御プレーンを持ち、1 台ずつ再起動・更新できる。
  - 制約: 設定は 2 台それぞれに入れ、両方で整合を取る必要がある。ピアリンクとキープアライブが両方切れると、両方が自分を主と判断する（スプリットブレイン）。

## 3. 使用例（一般的な構成）
- 構成: コアに CORE1・CORE2（vPC ドメイン 10）。ピアリンクは 10G × 2 本の Po1、キープアライブは管理ネットワーク（mgmt0、10.9.0.11 ↔ 10.9.0.12）。アクセス SW1 は CORE1・CORE2 へ 1 本ずつ、SW1 側では通常の LACP の Po10。
- 設定（CORE1、Cisco NX-OS）:
  ```
  vpc domain 10
   role priority 100
   peer-keepalive destination 10.9.0.12 source 10.9.0.11 vrf management
  interface port-channel1
   switchport mode trunk
   vpc peer-link
  interface port-channel10
   switchport mode trunk
   vpc 10
  ```
- 結果: SW1 からは Po10 の 2 本がどちらも転送（STP のブロックなし）。CORE1 が停止すると、SW1 は CORE2 向きの 1 本で通信を続ける。

## 4. 導入の目的（ないと起きる問題）
- 2 台のコアへ通常の 2 本でつなぐと、STP が片方をブロックし、帯域は半分、切替時に STP の再計算が起きる。
- 1 台のコアへ LAG にすると、そのコアが止まれば全体が止まる。

## 5. 動作
- スタック: 1 台がアクティブ（制御プレーン）、1 台がスタンバイ、残りはメンバ。アクティブが全台の経路・MAC テーブルを作り、各メンバに配る。アクティブが止まるとスタンバイが引き継ぐ（NSF/SSO 対応機種ではデータの転送を続ける）。スタックケーブルはリング状につなぎ、1 本切れても通信できる。
- MC-LAG:
  - 2 台が同じ System ID で LACPDU を送るので、対向は 1 台の相手と LAG を組んでいると判断する。
  - ピアリンクで MAC テーブル・ARP の情報を同期し、片側にしかつながっていない機器への通信を運ぶ。
  - ループ防止: ピアリンクから受けたフレームは、両方の機器にメンバのある MC-LAG ポートへは送らない（相手側から送るため）。
  - キープアライブ: ピアリンクとは別の経路で相手の生存を確かめる。ピアリンクだけが切れたとき、相手が生きていればセカンダリ側が MC-LAG のポートを止め、両方が転送する状態を防ぐ。
- 2 台とも FHRP の Active として動く（vPC では peer-gateway など、両方で GW の MAC 宛てを処理する）。

## 6. 類似技術との違い
- スタックと MC-LAG: スタックは制御プレーンが 1 つ（1 台に見える）、MC-LAG は制御プレーンが 2 つ（LAG の部分だけ 1 台に見える）。
- MC-LAG と LAG（l2-lag）: LAG は同じ 2 台の間、MC-LAG は 1 台と 2 台の間。
- MC-LAG と EVPN マルチホーミング（ESI-LAG）: EVPN で同じことを BGP の経路で行う標準の方式（RFC 7432）。DC で使われる。

## 7. 適用箇所と対向で合わせる設定
- MC-LAG の 2 台でそろえる値: ドメイン ID、MC-LAG のポートの設定（VLAN・LACP・MTU）、STP の設定。NX-OS では `show vpc consistency-parameters` で不一致を検出する（Type 1 の不一致は vPC が止まる）。
- 対向（アクセス SW）は通常の LACP の LAG（active）。
- キープアライブはピアリンクと別の経路（管理ネットワーク）にする。
- スタック: メンバの機種・ソフトウェアのバージョンをそろえる。

## 8. 確認方法
- スタック: `show switch`（Switch#・Role（Active/Standby/Member）・Priority・State Ready）、`show switch stack-ports`（スタックポートの Ok/Down）。
- MC-LAG（NX-OS）: `show vpc`（Peer status: peer adjacency formed ok、vPC keep-alive status: peer is alive、各 vPC の Status up・Consistency success）、`show vpc consistency-parameters vpc 10`。
- 対向: `show etherchannel summary`（Po10 のメンバが両方 `(P)`）、`show lacp neighbor`（2 本の対向の System ID が同じ）。

## 9. 図にする動作
1. スタック / MC-LAG とは: 2 台のコアへのリンクを 1 つの LAG にして、STP にブロックさせない構成（通常の 2 本との比較）。
2. スタック: アクティブ・スタンバイ・メンバと、アクティブ障害時の切替。
3. MC-LAG: 2 台が同じ System ID で LACPDU を送り、対向は 1 台の相手と判断する。
4. ピアリンクのループ防止（ピアリンクから受けたフレームを MC-LAG ポートに送らない）。
5. コア 1 台の停止: 対向は残りの 1 本で通信を続ける 2 コマ。
6. ピアリンクだけの断: キープアライブで相手の生存を確かめ、セカンダリが MC-LAG のポートを止める。
7. スタックと MC-LAG の更新（全台同時の再起動と、1 台ずつ）。
8. 使用例の構成（3 章の CORE1・CORE2・SW1）。
9. スタックと MC-LAG とは: 制御が 1 つ（スタック）と 2 つ（MC-LAG）の構成の比較。

## 10. よくある誤り
- キープアライブをピアリンクの上に通し、ピアリンクの障害で両方が切れる。
- 2 台で MC-LAG のポートの設定（許可 VLAN）が違い、consistency の不一致でポートが止まる。
- スタックのソフトウェア更新で全台が再起動することを、作業計画に入れない。
- 片側にしかつながっていない機器（シングルアタッチ）の通信がピアリンクを通ることを考えず、ピアリンクの帯域が足りない。

## 11. 出典
- Cisco Nexus 9000 Series NX-OS Interfaces Configuration Guide（Configuring vPCs）
- Cisco: vPC Best Practices Design Guide
- Cisco Catalyst 9300 Stack Manager and High Availability Configuration Guide（StackWise）
- IEEE 802.1AX（対向の LACP）、RFC 7432 BGP MPLS-Based Ethernet VPN（マルチホーミング）

## 12. 教材の今の節と抜け
- 今: 基本[スタック / MC-LAG（vPC / MLAG） / ピアリンクとキープアライブ]、mech[MC-LAG の仕組み]、design[冗長化の方式]
- 抜け: 「〇〇とは」の導入（通常の 2 本との比較）、同じ System ID の動作、ピアリンクのループ防止、ピアリンク断の動作、更新の違い、確認コマンド、使用例。
