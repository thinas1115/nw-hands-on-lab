# ops-config: 設定管理・バックアップ

## 1. 定義・規格
設定管理は、機器の設定を保存・世代管理し、変更の差分を確認し、必要なときに以前の設定へ戻せるようにする運用。Cisco IOS では running-config（動作中）、startup-config（NVRAM、起動時に読む）、外部サーバのバックアップの 3 か所に設定がある。規格はなく、機器ごとの機能（archive、configure replace）とバックアップの仕組みで行う。

## 2. できること・制約
- running-config を startup-config に保存し、再起動後も同じ設定で起動させる。
  - 制約: 保存していない変更は、再起動・電源断で消える。
- 設定を外部サーバ（TFTP / SCP / SFTP）に定期的に保存し、機器の故障時に戻す。
  - 制約: バックアップの時点より後の変更は含まれない。取得の失敗に気付かないと古いまま残る。
- 作業前後の設定の差分を取り、変えた行だけを確かめる。
  - 制約: 差分は設定の文字列の違い。動作が変わったかは show コマンドで確かめる。
- configure replace で、保存した設定に置き換える（切り戻し）。
  - 制約: 置き換え先のファイルが、その機器の OS で受け付けられる完全な設定である必要がある。

## 3. 使用例（一般的な構成）
- 構成: ルータ R1 の設定を、変更のたびに機器内（flash:）と SCP サーバ BK1（10.9.0.30）へ保存する。
- 設定（R1）:
  ```
  archive
   path flash:archive/R1-cfg
   write-memory
   time-period 1440
  ```
- 作業の流れ: 作業前に `copy running-config flash:pre-0101.cfg`、変更、`show archive config differences flash:pre-0101.cfg system:running-config` で差分確認、`write memory`。
- 結果: write memory のたびに flash:archive/R1-cfg-1、-2… の世代が残り、1 日 1 回も自動で残る。問題があれば `configure replace flash:pre-0101.cfg` で作業前に戻せる。

## 4. 導入の目的（ないと起きる問題）
- 保存を忘れた変更が、次の再起動で消え、障害の原因になる。
- 機器を交換したときに戻す設定がなく、ゼロから作り直す。
- 誰がいつ何を変えたかが分からず、障害の原因を変更履歴から追えない。

## 5. 動作
- copy running-config startup-config（write memory）: running-config の内容を NVRAM に書く。起動時は startup-config を読み込んで running-config を作る。
- archive: write-memory を指定すると保存のたびに、time-period を指定すると一定時間ごとに、running-config の世代を path に残す。maximum で残す数を決める（既定 10、上限 14）。
- show archive config differences A B: 2 つの設定の差分を、+（B にだけある行）と −（A にだけある行）で表示する（Contextual Config Diffs）。
- configure replace: 置き換え先と running-config の差分を計算し、足りない行を追加し、余分な行を no で消す。list を付けると適用した行を表示する。time 分を付けると、その時間内に configure confirm がなければ元の設定へ戻る。

## 6. 類似技術との違い
- copy ファイル running-config と configure replace: copy はファイルの行を今の設定に足す（マージ）だけで、余分な行は消えない。configure replace は余分な行も消す。
- 機器内の archive と外部のバックアップ: archive は機器の故障で flash と一緒に失われる。外部サーバのバックアップと組み合わせる。
- 手動のバックアップと構成管理ツール（RANCID、Oxidized など）: ツールは全機器の設定を定期的に取得し、差分を履歴として残す。

## 7. 適用箇所と対向で合わせる設定
- 全機器で、バックアップの送り先・方式（SCP / SFTP を推奨）・世代数をそろえる。
- 機器の管理 ACL と途中の FW で、バックアップサーバとの通信（SCP は TCP 22）を許可する。
- 交換用の機器は、バックアップを取った機器と同じ OS のバージョンにしてから戻す。

## 8. 確認方法
- `show archive`: 保存された世代の一覧（The maximum archive configurations allowed、各世代のファイル名）。
- `show archive config differences flash:pre-0101.cfg system:running-config`: + と − の行。
- `show startup-config` の先頭行（Last configuration change と NVRAM config last updated の時刻）を比べ、保存漏れがないか。

## 9. 図にする動作
1. 設定管理とは: running-config・startup-config・外部バックアップの 3 か所と、それぞれの間のコピー。
2. 保存しないで再起動したときに変更が消える流れ。
3. 作業前後の差分の読み方（+ と −）。
4. copy（マージ）と configure replace（置き換え）の結果の違い。
5. configure replace time と configure confirm による自動の切り戻し。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- 作業の最後に write memory をせず、次の再起動で作業が消える。
- 切り戻しを copy flash: running-config で行い、作業で足した行が残る。
- バックアップの取得が失敗していることに気付かず、数か月前の設定しか残っていない。
- バックアップファイルにパスワードやコミュニティ名が入ったまま、権限のない人が読める場所に置く。

## 11. 出典
- Cisco IOS Configuration Fundamentals Configuration Guide: Configuration Replace and Configuration Rollback
- Cisco IOS Configuration Fundamentals Configuration Guide: Contextual Configuration Diff Utility

## 12. 教材の今の節と抜け
- 今: 基本[3 つの設定 / 差分 / 切り戻し]、構築[configure replace]
- 抜け: 「設定管理とは」の図、保存しないで再起動した流れ、copy と configure replace の結果の違い、configure confirm、使用例の構成。
