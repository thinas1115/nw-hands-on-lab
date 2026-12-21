# ops-lifecycle: 機器のライフサイクル

## 1. 定義・規格
機器のライフサイクル管理は、NW 機器を導入から運用・保守・更改・廃棄まで計画的に管理すること。メーカーが発表する販売終了（EoS: End of Sale）、ソフトウェア保守終了、サポート終了（LDoS / EoL: Last Date of Support）の日付を台帳で管理し、故障時の交換（RMA: Return Material Authorization）と OS の更新を手順化する。

## 2. できること・制約
- 機器ごとの保守期限を台帳で管理し、更改の予算と計画を前もって立てる。
  - 制約: EoL を過ぎた機器は、故障しても交換品が出ず、脆弱性の修正も出ない。
- RMA で故障した機器を交換品に入れ替え、バックアップの設定を戻す。
  - 制約: 交換品の OS のバージョンが元の機器と違うことが多い。設定のバックアップが古いと復旧できない。
- OS を更新し、不具合や脆弱性を修正する。
  - 制約: 更新には再起動が必要で、冗長構成でも片系ずつ行う。新しい版に別の不具合がある場合がある。

## 3. 使用例（一般的な構成）
- 構成: コアスイッチ CORE1 / CORE2（冗長ペア）の OS を 17.6.4 から 17.9.5 へ更新する。台帳には機種、シリアル番号、OS、保守契約の期限、EoL を記録している。
- 手順（抜粋）:
  ```
  事前: show version / show redundancy / show ip ospf neighbor を保存
  1. CORE2 に新しい OS を転送し、MD5 を確認（verify /md5 flash:...）
  2. CORE2 の HSRP を Standby にした状態で再起動、新しい OS で起動を確認
  3. 事後確認後、CORE1 も同じ手順
  ```
- 結果: 片系ずつ更新するので、通信は HSRP と OSPF で残りの 1 台を通り続ける。台帳の OS の欄を 17.9.5 に更新する。

## 4. 導入の目的（ないと起きる問題）
- 保守期限が切れた機器が故障し、交換品が手に入らず長時間止まる。
- 脆弱性のある OS を使い続け、修正版が出ても適用できない。
- 交換品に設定を戻す手順がなく、復旧に時間がかかる。

## 5. 動作
- メーカーの発表（Cisco の例）: EoL 告知 → EoS（販売終了日）→ ソフトウェア保守の終了 → LDoS（サポート最終日、通常 EoS の 5 年後）。
- RMA の流れ: 故障の切り分け → メーカー（保守業者）へ申請（シリアル番号、show tech の出力）→ 交換品の到着（契約により翌営業日・4 時間など）→ 現地で交換 → OS をそろえる → 設定を戻す → 事後確認 → 故障品の返却。
- OS の更新: 新しい OS イメージを転送 → ハッシュ値（MD5 / SHA512）をメーカーの公開値と照合 → boot system で起動イメージを指定 → 保存 → 再起動 → show version で確認。
- OS の版の選び方: メーカーの推奨版（Cisco の Suggested Release、☆の付いた版）、既知の不具合（Bug Search）、保守期限を見て選ぶ。
- ファイル転送（Lv1 の段: 版の確認と転送）: TFTP は UDP の上で動く簡単なファイル転送で、サーバは 69 番で要求を受け、512 バイトのブロックごとに ACK を待つ。512 バイト未満のブロックで転送の終わりを示す。ログインやアクセス制御の仕組みはない（RFC 1350）。SCP は SSH の上で転送するため、認証と暗号化がある。
- Install mode の更新（Cisco Catalyst 9400 Release Notes 17.12「Upgrading the Switch Software」）: `install remove inactive` で古いファイルを消す → `copy tftp://...` で新しい OS イメージをフラッシュへ → `boot system flash:packages.conf` → `install add file flash:<ファイル名> activate commit` → `show install summary` と `show version` で確認。`show install summary` の状態は I（Inactive）、U（Activated & Uncommitted）、C（Activated & Committed）、D（Deactivated & Uncommitted）。`install rollback to committed` で最後に commit した版へ戻す。

## 6. 類似技術との違い
- EoS と EoL: EoS は新規の販売が終わる日、EoL（LDoS）はサポートが終わる日。EoS 後も数年はサポートがある。
- RMA と予備機: RMA はメーカーから交換品を取り寄せる。予備機（スペア）を自社で持てば、到着を待たずに交換できる。
- OS の更新と ISSU: ISSU（In-Service Software Upgrade）は冗長構成のスーパーバイザ間で、通信を止めずに OS を更新する機能。

## 7. 適用箇所と対向で合わせる設定
- 台帳（機種、シリアル番号、OS、保守契約、設置場所）を、機器の実際の値（show inventory、show version）と合わせる。
- 冗長ペアは同じ OS の版にそろえる（版が違うと冗長の機能が動かない機種がある）。
- 交換品は、元の機器と同じ OS・同じライセンスにしてから設定を戻す。

## 8. 確認方法
- `show version`: System image file（起動したイメージ）、バージョン、uptime。
- `show inventory`: PID（機種）と SN（シリアル番号）。台帳との照合や RMA の申請に使う。
- `verify /md5 flash:<ファイル>`: 転送したイメージのハッシュ値。
- `show boot`（または show running-config | include boot）: 次に起動するイメージ。
- `show install summary`: パッケージの State（C = 起動中で確定、U = 起動中で未確定）。
- `dir flash:`: 転送したファイルの有無とサイズ、フラッシュの空き。

## 9. 図にする動作
1. ライフサイクルとは: 導入 → 運用 → EoS → EoL → 更改の時間軸。
2. RMA の流れ（申請 → 交換 → OS をそろえる → 設定を戻す → 確認）。
3. 冗長ペアの OS 更新を片系ずつ行い、通信がもう片系を通る様子。
4. OS イメージのハッシュ値を照合する手順。
5. ファイル転送: TFTP（UDP 69、認証なし）と SCP（SSH、認証・暗号化あり）で機器に OS イメージを転送する様子。
6. show version と show install summary で今の版と次に起動する版を読む位置。
7. 使用例の構成（3 章の機器・手順・結果）。

## 10. よくある誤り
- 交換品の OS を確かめずに設定を戻し、コマンドが受け付けられずに一部の設定が抜ける。
- boot system を変えずに再起動し、古い OS で起動する。
- 冗長ペアを同時に再起動し、通信が止まる。
- 台帳を更新せず、保守期限やシリアル番号が実際と違う。
- フラッシュの空きを確かめずに転送を始め、途中で失敗する。
- TFTP サーバ側のファイルの置き場所・権限を確かめずに転送し、エラーになる（TFTP はログインがないため、書き込みを許可しないサーバが多い、RFC 1350）。

## 11. 出典
- Cisco End-of-Life Policy（EoS / EoL / LDoS の定義）
- Cisco Software Download: Suggested Release
- Cisco IOS XE Software Upgrade Guide（Install mode / Bundle mode）
- RFC 1350 The TFTP Protocol (Revision 2)（UDP、ポート 69、512 バイトのブロック、認証なし）
- Cisco: Release Notes for Cisco Catalyst 9400 Series Switches, Cisco IOS XE Dublin 17.12.x — Upgrading the Switch Software（install mode の手順、show install summary の状態、install rollback）

## 12. 教材の今の節と抜け
- 今: 基本[ライフサイクル / RMA / OS 更新]、リード[OS のバージョン]
- 抜け: 「ライフサイクルとは」の時間軸、冗長ペアの OS 更新の流れ、ハッシュ値の照合、使用例の構成。
- スキルツリー 1-14（ファイル転送・OS の版）の段として、TFTP / SCP と show install summary の節がない。
