# ts-logs: ログ・変更履歴からの原因追跡

## 1. 定義・規格
ログ・変更履歴からの原因追跡は、複数の機器のログ（syslog）、監視の通知、設定の変更履歴（archive log、構成管理ツール）を同じ時間軸に並べ、障害の最初の出来事と、その直前の変更を見つける作業。前提として全機器の時計が NTP（RFC 5905）で合っていること。

## 2. できること・制約
- 複数の機器のログを時刻で並べ、どの機器で何が最初に起きたかを特定する。
  - 制約: 機器の時計がずれていると、順序が逆に見える。時刻の形式（UTC / 現地時刻、ミリ秒の有無）がそろっていないと並べられない。
- 変更履歴から、障害の直前に入った変更を見つける。
  - 制約: 変更履歴を記録していないと、誰が何を変えたか分からない。
- ログサーバで、時刻の範囲・機器・キーワードで絞り込む。
  - 制約: 重大度の設定で送っていないメッセージは、サーバにない。

## 3. 使用例（一般的な構成）
- 症状: 10:20 ごろから拠点 BR1 の通信が断続的に切れると利用者から連絡。
- ログを並べた結果（全機器 NTP 同期済み、JST）:
  ```
  10:12:03.118 CORE1 %PARSER-5-CFGLOG_LOGGEDCMD: User:ope1 logged command:interface Gi1/0/1
  10:12:05.402 CORE1 %PARSER-5-CFGLOG_LOGGEDCMD: User:ope1 logged command:ip ospf hello-interval 5
  10:12:41.990 BR1   %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.1 on Gi0/0 from FULL to DOWN, Neighbor Down: Dead timer expired
  10:20 ごろ  利用者からの連絡
  ```
- 結果: 最初の出来事は 10:12:41 の BR1 のネイバー切断で、その 36 秒前に CORE1 で Hello 間隔の変更が入っていた。CORE1 の変更を戻すとネイバーが FULL に戻る。

## 4. 導入の目的（ないと起きる問題）
- 利用者からの連絡の時刻（障害から数分〜数十分後）を起点に調べ、最初の出来事を見落とす。
- 機器ごとにログを見ても、どの機器の出来事が原因で、どれが結果かが分からない。
- 直前の変更が原因なのに、変更の記録がなく、長時間の切り分けになる。

## 5. 動作
- 時系列をそろえる: 各機器のログの時刻の形式とタイムゾーンを確かめ、NTP と同期していたか（Cisco IOS では時刻の前の * は同期していない）を確かめてから並べる。
- 最初の出来事を探す: 利用者の連絡より前にさかのぼり、最も早い異常のログを探す。その後のログは結果（連鎖）であることが多い。
- 変更履歴（Cisco IOS の archive log config）: logging enable で、設定モードで入力したコマンドを、ユーザ名と時刻付きで記録する。notify syslog で syslog にも出す（%PARSER-5-CFGLOG_LOGGEDCMD）。
- 絞り込み: 時刻の範囲 → 機器 → 重大度・キーワード（ADJCHG、UPDOWN、CFGLOG）の順に絞る。

## 6. 類似技術との違い
- ログとアラート: 監視のアラートは検知の時刻、ログは出来事の時刻。アラートは数分遅れることがある。
- archive log config と設定のバックアップ: archive log は入力したコマンドの記録（誰がいつ）、バックアップは設定全体の世代（何が変わったか）。
- AAA のアカウンティング（TACACS+）: コマンドの記録を外部サーバに送る。機器が再起動しても残る。

## 7. 適用箇所と対向で合わせる設定
- 全機器で NTP のサーバ・タイムゾーン・ログの時刻の形式（service timestamps log datetime msec localtime show-timezone）をそろえる。
- 全機器で archive log config を有効にし、syslog に送る（notify syslog）か、TACACS+ のアカウンティングで記録する。

## 8. 確認方法
- `show logging`: バッファのログ。時刻の前に * があれば時計が同期していない。
- `show archive log config all`: 入力されたコマンドの一覧（idx、sess、user@line、Logged command）。
- `show clock detail`: Time source is NTP か。
- ログサーバ: 時刻の範囲と機器で絞った検索結果。

## 9. 図にする動作
1. 原因追跡とは: 複数の機器のログと変更履歴を 1 本の時間軸に並べる。
2. 利用者の連絡の時刻と、最初の出来事の時刻の差。
3. 時計がずれた機器のログで順序が逆に見える例と、NTP で合わせた後の例。
4. archive log config の記録（誰が・いつ・何を入力したか）。
5. ログの絞り込みの順序（時刻 → 機器 → キーワード）。
6. 使用例の構成（3 章のログの並び）。

## 10. よくある誤り
- 利用者の連絡の時刻から調べ始め、その前の出来事を見ない。
- 時刻の前の * を見落とし、同期していない機器の時刻で順序を判断する。
- タイムゾーンが違うログ（UTC と JST）をそのまま並べる。
- 最後に出たログ（結果）を原因と判断する。

## 11. 出典
- Cisco IOS Configuration Fundamentals Configuration Guide: Configuration Change Notification and Logging（archive log config）
- RFC 5424 The Syslog Protocol（TIMESTAMP の形式）
- RFC 5905 Network Time Protocol Version 4

## 12. 教材の今の節と抜け
- 今: 基本[時系列をそろえる / 変更履歴 / ログの絞り込み]、運用[時刻の表示]
- 抜け: 「原因追跡とは」の図、時計のずれで順序が逆に見える例、archive log config の記録、使用例の構成。
