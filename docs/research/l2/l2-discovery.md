# l2-discovery: CDP / LLDP（隣接機器の検出と構成図との照合）

## 1. 定義・規格
CDP（Cisco Discovery Protocol）と LLDP（Link Layer Discovery Protocol）は、機器が自分の情報（機器名・ポート名・機能・管理アドレスなど）を直接つながった隣の機器へ定期的に送り、受け取った側が「どのポートの先に何がつながっているか」を表にする L2 のプロトコル。CDP は Cisco 独自、LLDP は IEEE 802.1AB の標準でメーカーを問わない（Cisco Catalyst 9200 Interface and Hardware Components Configuration Guide）。

## 2. できること・制約
- 自分のポートの先にある機器の名前と、相手側のポート名が分かる。構成図・ポート表と実際の接続を照合できる。
  - 制約: データリンク層だけで動き（Cisco CDP ガイド「runs over the data-link layer only」）、直接つながった隣の機器しか分からない。間にメディアコンバータや CDP/LLDP を話さない機器があると見えない。
- 相手の管理アドレス・機種（Platform）・機能（Router / Switch / Phone など）が分かる。
  - 制約: 相手が送信を止めていれば何も出ない。
- LLDP-MED で、IP 電話に音声 VLAN（Network Policy TLV）や給電量（Power Management TLV）を伝える（同ガイド）。
  - 制約: 相手の端末が LLDP-MED に対応している必要がある。
- CDP / LLDP のどちらも、受け取った情報は保持時間（holdtime）が過ぎると消える。
  - 制約: 抜いたケーブルの情報は holdtime の間は残る。

## 3. 使用例（一般的な構成）
- 構成: 拠点のアクセススイッチ SW2 の Gi1/0/48 が、上位のディストリビューションスイッチ DS1 の Gi1/0/12 に接続されている（構成図の記載）。SW2 の Gi1/0/10 に他社製の無線 AP（AP-3F-01）。
- 設定: CDP は Cisco 機器で既定有効のため設定なし。他社製 AP を見るため SW2 で LLDP を有効にする:
  ```
  lldp run
  ```
- 結果: SW2 で `show cdp neighbors` に Device ID: DS1、Local Intrfce: Gi 1/0/48、Port ID: Gi 1/0/12 の行。`show lldp neighbors` に AP-3F-01、Local Intf: Gi1/0/10 の行。構成図の「SW2 Gi1/0/48 ― DS1 Gi1/0/12」と一致する。

## 4. 導入の目的（ないと起きる問題）
- 構成図やポート表が実際の接続と違っていても気づけず、障害時に違うポート・違う機器を調べる。
- 現地作業でケーブルを差し替えたとき、正しい対向に入ったかをその場で確かめられない（ランプの点灯だけでは対向が分からない）。
- 他社製の AP・電話がどのポートにいるかを探すのに、MAC アドレスを 1 台ずつ追う必要がある。

## 5. 動作
- CDP（Cisco Catalyst 9300 Network Management Configuration Guide「Configuring Cisco Discovery Protocol」）:
  - 既定: グローバル・インターフェイスとも有効、送信間隔（timer）60 秒、保持時間（holdtime）180 秒、CDPv2 有効。
  - 送信内容に、SNMP を受けられるアドレスを少なくとも 1 つ含める。受信側は holdtime の間その情報を保持する。
  - コマンド: `cdp run` / `no cdp run`（全体）、`cdp enable` / `no cdp enable`（ポート）、`cdp timer`、`cdp holdtime`。
- LLDP（Cisco Catalyst 9200 Interface and Hardware Components Configuration Guide「Configuring LLDP, LLDP-MED, and Wired Location Service」）:
  - 既定: Cisco Catalyst では全体で無効。有効にすると送信間隔 30 秒、保持時間 120 秒、再初期化の待ち 2 秒。
  - 送る情報（基本管理 TLV）: ポートの説明、システム名、システムの説明、システムの機能、管理アドレス。
  - LLDP-MED の TLV: Network Policy（音声 VLAN など）、Power Management（給電量の交渉）、Inventory（ハードウェア・ソフトウェア・シリアル番号）、Location。
  - コマンド: `lldp run`（全体で有効）、`lldp holdtime`、`show lldp neighbors [IF] [detail]`。
  - 同ガイドの注意: CDP と LLDP を両方動かすとき、CDP で給電の交渉をするポートでは LLDP を無効にする。

## 6. 類似技術との違い
- CDP と LLDP: CDP は Cisco 独自で Cisco 機器は既定有効、LLDP は IEEE 802.1AB の標準で他社製の機器とも情報を交換できる（Catalyst では既定無効）。
- CDP/LLDP と MAC アドレステーブル: MAC アドレステーブルはそのポートで受信したフレームの送信元 MAC だけ（l2-arp）。CDP/LLDP は機器名・ポート名まで分かるが、直接つながった隣だけ。
- CDP/LLDP と ARP テーブル: ARP は IP と MAC の対応（L3 の隣）。CDP/LLDP は L2 の物理的な隣。

## 7. 適用箇所と対向で合わせる設定
- 両端で同じプロトコル（CDP 同士、LLDP 同士）が有効である必要がある。他社製の機器との間は LLDP。
- 外部（ISP の回線終端装置、インターネットに向いたポート）では、機器名やバージョンが相手に見えるため無効にすることがある（`no cdp enable` / `no lldp transmit`）。

## 8. 確認方法
- `show cdp neighbors`: Device ID（相手の機器名）、Local Intrfce（自分のポート）、Holdtme、Capability（R / S / P など）、Platform、Port ID（相手のポート）。
- `show cdp neighbors Gi1/0/48 detail`: 相手の IP アドレス、Platform、Version、Native VLAN、Duplex。
- `show lldp neighbors`: Device ID、Local Intf、Hold-time、Capability、Port ID。
- `show lldp neighbors detail`: System Name、Port id、Management Addresses、MED の情報。
- 構成図・ポート表の「自機器 ポート ― 相手機器 ポート」と、上の Local と Device ID / Port ID の組を照合する。

## 9. 図にする動作
1. CDP / LLDP とは: 隣り合う機器が自分の機器名・ポート名を送り合い、受け取った側に「自分のポート ― 相手の機器・ポート」の表ができる様子。
2. 直接つながった隣だけが見える（間に CDP/LLDP を話さない機器があると見えない）。
3. holdtime: ケーブルを抜いた後も holdtime の間は表に残り、過ぎると消える前後。
4. 構成図と show cdp neighbors の照合（一致する行と、構成図と違う行）。
5. LLDP-MED で IP 電話に音声 VLAN と給電量を伝える様子。
6. 使用例の構成（3 章の機器・ポート・出力）。

## 10. よくある誤り
- 他社製の機器との間で CDP だけを見て「何もつながっていない」と判断する（LLDP が無効）。
- Device ID と Port ID の向きを取り違え、相手のポートを自分のポートとして構成図に書く。
- ケーブルを抜いた直後に表に残っている行を、今もつながっていると判断する（holdtime）。
- 外部に向いたポートで CDP/LLDP を有効のままにし、機器名・バージョンを外に送る。

## 11. 出典
- Cisco: Network Management Configuration Guide, Cisco IOS XE Cupertino 17.9.x (Catalyst 9300 Switches) — Configuring Cisco Discovery Protocol（定義、既定値、コマンド）
- Cisco: Interface and Hardware Components Configuration Guide, Cisco IOS XE Cupertino 17.7.x (Catalyst 9200 Switches) — Configuring LLDP, LLDP-MED, and Wired Location Service（定義、既定値、TLV、LLDP-MED、コマンド）
- 出典なし（一般的な運用として書いたもの）: 外部向けポートで無効にする運用、show cdp neighbors の列名。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 1-3 の空の節）。
- 抜け: 全部（新規）。
