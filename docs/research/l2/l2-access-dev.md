# l2-access-dev: 端末に合わせたアクセスポート（PoE・音声 VLAN・AP）

## 1. 定義・規格
アクセスポートにつなぐ端末の種類（PC、IP 電話、無線 AP、カメラ）に合わせて、給電（PoE）と VLAN の持たせ方を決めること。PoE（Power over Ethernet）は LAN ケーブルで端末に電力を送る仕組みで、IEEE 802.3af（PoE）・802.3at（PoE+）・802.3bt で規格化されている。音声 VLAN は、IP 電話の音声を 802.1Q タグ付きで別の VLAN に、電話の後ろの PC のデータをタグなしでアクセス VLAN に流す設定（Cisco Catalyst 9300 VLAN Configuration Guide）。

## 2. できること・制約
- PoE で、電源を取れない天井の AP や机上の IP 電話に LAN ケーブルで給電する。
  - 制約: スイッチ全体の給電容量（パワーバジェット）を超えると給電を拒否する（Cisco PoE ガイド）。端末の要求する電力のクラスに、ポートの規格が足りないと動かない。
- 音声 VLAN で、1 本のケーブル・1 ポートに IP 電話と PC をつなぎ、音声とデータを別の VLAN・別の優先度で扱う。
  - 制約: 電話に音声 VLAN を伝える仕組み（CDP、LLDP-MED）に電話が対応している必要がある。
- AP のポートは、AP の動作方式に合わせてアクセス（管理 VLAN 1 つ）かトランク（SSID ごとの VLAN を AP で出す場合）にする。
  - 制約: トランクで許可していない VLAN の SSID は通信できない（l2-trunk）。

## 3. 使用例（一般的な構成）
- 構成: 拠点スイッチ SW1（PoE+ 対応）。Gi1/0/1〜24 に IP 電話、電話の PC ポートに社員 PC。データ VLAN 10、音声 VLAN 20。
- 設定（SW1、要点）:
  ```
  interface range GigabitEthernet1/0/1 - 24
   switchport mode access
   switchport access vlan 10
   switchport voice vlan 20
   trust device cisco-phone
   power inline auto
  ```
- 結果: 電話は PoE で起動し、CDP で音声 VLAN 20 を受け取り、音声をタグ付き（VLAN 20）で送る。PC のフレームはタグなしで VLAN 10 に入る。`show power inline Gi1/0/1` で Oper の on と電力のクラス、`show interfaces Gi1/0/1 switchport` で Access Mode VLAN: 10、Voice VLAN: 20。

## 4. 導入の目的（ないと起きる問題）
- 電源コンセントのない天井や机に AP・電話を置けない。置いても AC アダプタの抜けで止まる。
- 電話と PC を同じ VLAN にすると、PC の大量のデータ通信と音声が同じキューに入り、音声の品質の設計（QoS）ができない。
- ポートごとの端末の種類を考えずに設定すると、AP のポートをアクセスにして SSID の VLAN が通らない、給電の上限で AP が起動しない、という障害が出る。

## 5. 動作
- PoE（Cisco Catalyst 9300 Interface and Hardware Components Configuration Guide「Configuring Power over Ethernet」）:
  - 検出: ポートが no shutdown・PoE 有効（既定）で、IEEE 準拠または Cisco 独自の受電機器（PD）を検出すると、給電を始める。
  - 分類: 検出した IEEE の機器を消費電力のクラスに分ける。クラスごとの機器が必要とする最大電力（同ガイド Table 1）: クラス 0 = 15.4 W、1 = 4 W、2 = 7 W、3 = 15.4 W、4 = 30 W、5 = 45 W、6 = 60 W、7 = 75 W、8 = 90 W。
  - 802.3at（PoE+）は、ポートあたりの最大を 15.4 W から 30 W に上げる。Cisco UPOE は 4 対で最大 60 W。
  - 交渉: CDP の電力交渉メッセージ、または LLDP の電力 TLV で必要な電力を伝え合う。
  - 給電の方式: `power inline auto`（既定。予算の範囲で先着順）、`power inline static`（予め電力を確保）、`power inline never`（給電しない）。
  - 予算超過: 給電を拒否し、syslog を出し、予算を定期的に確かめて再試行する。
- 音声 VLAN（Cisco Catalyst 9300 VLAN Configuration Guide「Configuring Voice VLANs」）:
  - スイッチは CDP で電話に音声の送り方（音声 VLAN のタグ付き など）を指示する。
  - 設定: `switchport voice vlan {vlan-id | dot1p | none | untagged}`、電話の検出に合わせた信頼は `trust device cisco-phone`。
  - 音声 VLAN を設定すると PortFast が自動で有効になる。
  - Port Security と併用するとき、最大 MAC 数はアクセス VLAN の最大 + 2（電話が最大 2 つの MAC を使う）。音声 VLAN には静的な MAC を設定できない。

## 6. 類似技術との違い
- 音声 VLAN とトランク: 音声 VLAN のポートはアクセスポートのまま、音声だけタグ付きで受ける。トランクは複数の VLAN をタグ付きで運ぶポート（l2-trunk）。
- PoE（802.3af）と PoE+（802.3at）・802.3bt: ポートあたりの最大電力が違う（15.4 W → 30 W → それ以上）。
- 音声 VLAN と QoS: 音声 VLAN は VLAN を分けるだけ。キューで優先するのは QoS の設定（svc-qos）。

## 7. 適用箇所と対向で合わせる設定
- 電話: 音声 VLAN 番号（CDP / LLDP-MED で受け取る）、PoE のクラス。
- AP: ポートのモード（アクセス／トランク）と VLAN を AP の動作方式（WLC 経由かローカルか）に合わせる（svc-wlan）。給電のクラス（AP の型番の要求電力）。
- スイッチ全体: 給電容量と、接続する PD の合計。

## 8. 確認方法
- `show power inline`: ポートごとの Admin（auto / static / never）、Oper（on / off）、Power（割り当て W）、Device（CDP で分かった機器名）、Class。
- `show power inline` の先頭（またはモジュールの集計）: Available / Used / Remaining（W）。
- `show interfaces Gi1/0/1 switchport`: Administrative Mode、Access Mode VLAN、Voice VLAN。
- `show cdp neighbors Gi1/0/1 detail` / `show lldp neighbors detail`: 電話の機種。
- syslog: 給電拒否のメッセージ（予算超過）。

## 9. 図にする動作
1. PoE とは: スイッチが LAN ケーブルで AP・電話に給電する様子（電源コンセントなし）。
2. 給電の流れ（検出 → 分類 → 交渉 → 給電）。
3. パワーバジェット: 予算の残りが足りず、後から挿した AP が給電を拒否される前後。
4. 音声 VLAN とは: 1 ポートに電話と PC、音声はタグ付き VLAN 20、PC はタグなし VLAN 10 で流れる様子。
5. スイッチが CDP で電話に音声 VLAN を伝える流れ。
6. AP のポート: アクセス（管理 VLAN のみ）とトランク（SSID ごとの VLAN）の違い。
7. 使用例の構成（3 章の機器・VLAN・設定の結果）。

## 10. よくある誤り
- AP の要求電力のクラスに足りない PoE のポート・スイッチにつなぎ、AP が起動しない／機能を落として起動する。
- 給電容量を確かめずに AP や電話を増やし、後から挿した機器に給電されない。
- 音声 VLAN を作っていない（VLAN データベースにない）、または上位のトランクで許可していない。
- Port Security の最大 MAC 数を 1 のままにして電話と PC で違反になる。

## 11. 出典
- Cisco: Interface and Hardware Components Configuration Guide, Cisco IOS XE Dublin 17.11.x (Catalyst 9300 Switches) — Configuring Power over Ethernet（検出・分類・クラスの表・給電方式・予算超過・show power inline）
- Cisco: VLAN Configuration Guide, Cisco IOS XE 17.13.x (Catalyst 9300 Switches) — Configuring Voice VLANs（音声 VLAN の目的・CDP での指示・設定・Port Security との併用）
- Cisco: Interface and Hardware Components Configuration Guide (Catalyst 9200) — Configuring LLDP, LLDP-MED（Network Policy TLV・Power Management TLV）
- 出典なし（一般的な構成として書いたもの）: AP のポートをアクセス／トランクにする判断。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 1-5 の空の節）。VLAN の教材（l2-vlan）にアクセスポートはあるが、PoE・音声 VLAN の節はない。
- 抜け: 全部（新規）。
