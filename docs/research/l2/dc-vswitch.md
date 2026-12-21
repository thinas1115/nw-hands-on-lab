# dc-vswitch: サーバ仮想化と仮想スイッチ

## 1. 定義・規格
仮想スイッチは、仮想化ホスト（ハイパーバイザ）の中で動くソフトウェアの L2 スイッチ。ホストの中の仮想マシン（VM）の仮想 NIC を仮想ポートにつなぎ、ホストの物理 NIC（アップリンク）を通して外の物理スイッチにつなぐ。ここでは VMware vSphere の標準スイッチ（vSphere Standard Switch）の用語で書く。
- vSphere の文書: 標準スイッチは「物理のイーサネットスイッチとほぼ同じように動き」、どの VM がどの仮想ポートにつながっているかを把握して転送する。
- VLAN のタグは IEEE 802.1Q だけを扱う（Broadcom KB 311540）。

## 2. できること・制約
- 1 台の物理サーバの上の多くの VM を、ポートグループごとに別の VLAN に入れられる。
  - 制約: 物理スイッチの側のポートをトランクにして、同じ VLAN を許可しておく必要がある。
- 2 本以上の物理 NIC をアップリンクにすると、チーミングで冗長化と負荷分散ができる。
  - 制約: IP ハッシュの負荷分散は、物理スイッチ側に EtherChannel（静的）を組む必要がある。LACP は分散スイッチ（vSphere Distributed Switch）の機能（vSphere の文書の章立て）。
- 同じホストの同じポートグループの VM どうしは、物理スイッチを通らずに通信する（出典なし）。
  - 制約: その通信は物理スイッチのキャプチャや ACL では見えない。

## 3. 使用例（一般的な構成）
- 構成: 本社のサーバ室の仮想化ホスト ESX01。物理 NIC vmnic0・vmnic1 をアクセススイッチ SRV-SW1 の Gi1/0/1・Gi1/0/2 につなぐ。ポートグループ「業務 VLAN 20」（VLAN ID 20）、「管理 VLAN 99」（VLAN ID 99）。
- 物理スイッチ側（SRV-SW1、Gi1/0/1 と Gi1/0/2 で同じ設定。Broadcom KB の例をもとに作成）:
  ```
  interface GigabitEthernet1/0/1
   switchport mode trunk
   switchport trunk allowed vlan 20,99
   switchport nonegotiate
   spanning-tree portfast trunk
  ```
- 結果: ESX01 のポートグループで VLAN 20 のタグが付いて出て、SRV-SW1 のトランクで VLAN 20 として扱われる。vmnic0 が切れると、vmnic1 に切り替わる。

## 4. 導入の目的（ないと起きる問題）
- 仮想スイッチを知らないと、「サーバのポートはつながっているが VM だけ通信できない」障害で、物理スイッチだけを見て原因が分からない。
- ポートグループの VLAN ID と物理スイッチのトランクの許可 VLAN の食い違いは、物理スイッチの show だけでは見つからない。
- チーミングの方式と物理スイッチ側の設定が合わないと、片方向だけ通信できる・MAC アドレスがポート間を移動する、という症状になる（出典なし）。

## 5. 動作
- VLAN のタグの付け方（vSphere の文書）:
  - EST（External Switch Tagging）: ポートグループの VLAN ID 0。タグは物理スイッチが付ける（物理スイッチ側はアクセスポート）。
  - VST（Virtual Switch Tagging）: VLAN ID 1〜4094。仮想スイッチがホストから出る前にタグを付ける（物理スイッチ側はトランク）。
  - VGT（Virtual Guest Tagging）: VLAN ID 4095。VM の OS がタグを付ける（VM の中に 802.1Q のドライバが要る）。
- ネイティブ VLAN（Broadcom KB）: VST でネイティブ VLAN はサポートされない。物理スイッチのネイティブ VLAN と同じ VLAN ID をポートグループに付けると、タグなしで来たフレームをホストが破棄する。
- チーミングの負荷分散: 既定は「発信元の仮想ポートに基づいたルート」（Broadcom KB で推奨）。VM ごとに使うアップリンクが決まる。IP ハッシュは物理スイッチの EtherChannel が要る。
- 障害の検知: リンクの状態だけで見る方式と、ビーコンを送り合う方式。切り替え時に物理スイッチへ通知する設定（Notify Switches）で、物理スイッチの MAC アドレステーブルを更新させる（vSphere の文書）。
- DTP は扱わない（Broadcom KB。物理スイッチ側で `switchport nonegotiate`）。

## 6. 類似技術との違い
- 標準スイッチと分散スイッチ: 標準スイッチはホストごとに設定する。分散スイッチは vCenter で複数のホストに同じ設定を配り、LACP も使える。
- 仮想スイッチと物理スイッチ: 仮想スイッチは STP を動かさない（アップリンクどうしでループを作らない作り、出典なし）。物理スイッチの側では、サーバ向けのポートを PortFast（トランクの場合は `portfast trunk`）にする。
- ポートグループと VLAN: ポートグループは仮想ポートの設定の組（VLAN ID、チーミング、セキュリティ）。VLAN そのものではない。
- 仮想スイッチと VXLAN（dc-vxlan）: 仮想スイッチは 1 台のホストの中の L2。VXLAN は L3 の網の上でホストをまたぐ L2 を作る。

## 7. 適用箇所と対向で合わせる設定
- 仮想化ホストと物理スイッチの間で: ポートグループの VLAN ID と物理スイッチのトランクの許可 VLAN、ネイティブ VLAN を業務の VLAN と重ねない、チーミングの方式と EtherChannel の有無。
- 物理スイッチ: `switchport nonegotiate`、`spanning-tree portfast trunk`。
- MTU（ストレージや vMotion でジャンボフレームを使う場合）: 仮想スイッチ・VMkernel・物理スイッチをそろえる（出典なし）。

## 8. 確認方法
- 物理スイッチ: `show interfaces trunk`（許可 VLAN）、`show mac address-table interface Gi1/0/1`（VM の MAC アドレスが学習されているか）、`show cdp neighbors`（ホストが CDP を送る設定なら見える）。
- 仮想化ホスト（vSphere Client）: ポートグループの VLAN ID、仮想スイッチのアップリンクと有効・スタンバイ、チーミングの方式。ESXi の CLI では `esxcfg-vswitch -l`（Broadcom KB の `esxcfg-vswitch -p ... -v ...` と同じコマンドの一覧表示、出典なし）。

## 9. 図にする動作
1. 仮想スイッチとは: ホストの中に VM・仮想ポート・ポートグループ・アップリンクがあり、物理スイッチのトランクにつながる。
2. VLAN のタグの付け方: EST・VST・VGT で、タグを付ける場所が違う（3 コマ）。
3. VLAN ID の食い違い: ポートグループの VLAN 30 が物理スイッチのトランクで許可されておらず、VM だけ通信できない（前後 2 コマ）。
4. ネイティブ VLAN と VST: タグなしのフレームが破棄される。
5. チーミング: 発信元の仮想ポートに基づく振り分けと、アップリンクの切り替え（2 コマ）。
6. 使用例の構成（3 章の ESX01・SRV-SW1）。

## 10. よくある誤り
- ポートグループに VLAN を足したのに、物理スイッチのトランクの許可 VLAN に足していない。
- 物理スイッチのネイティブ VLAN と同じ VLAN ID をポートグループに付ける。
- チーミングを IP ハッシュにしたのに物理スイッチ側に EtherChannel がない（またはその逆）。
- サーバ向けのトランクで DTP が動いている、PortFast がなくアップリンクの切り替え後の通信開始が遅い。
- 同じホストの VM どうしの通信を、物理スイッチのキャプチャで探す。

## 11. 出典
- VMware vSphere 8.0 Networking — VLAN Configuration（EST・VST・VGT と VLAN ID 0・1〜4094・4095）
- VMware vSphere 7.0 Update 3 Networking Guide（標準スイッチは物理スイッチとほぼ同じように動く、ポートグループとアップリンク、IP ハッシュには EtherChannel が要る、障害の検知、Notify Switches、セキュリティのポリシー、LACP は分散スイッチの章）
- Broadcom KB 311540 Sample configuration of virtual switch VLAN tagging (VST Mode)（802.1Q だけ、物理スイッチのトランクの設定例、DTP 非対応、ネイティブ VLAN は非対応、チーミングは発信元の仮想ポート ID を推奨、esxcfg-vswitch）
- 出典なし（一般的な構成として書いたもの）: 使用例の値、同じホストの VM どうしは物理スイッチを通らないこと、仮想スイッチが STP を動かさないこと、チーミングの不一致の症状、ジャンボフレームの MTU、`esxcfg-vswitch -l`。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーのサブ「DC・クラウド」の空の節）。VLAN とトランクは l2-vlan・l2-trunk、LAG は l2-lag にある。
- 抜け: 全部（新規）。
