# ops-log: syslog / ログ管理

## 1. 定義・規格
syslog は、機器で起きた出来事（IF のダウン、ネイバーの切断、ログイン）をメッセージとして記録し、ログサーバへ送る仕組み。メッセージ形式は RFC 5424（従来の BSD 形式は RFC 3164）、UDP 514 で送る（RFC 5426）。TLS で送る方式は RFC 5425。

## 2. できること・制約
- 機器の出来事を時刻付きで記録し、障害の後で順序を追える。
  - 制約: 機器内のバッファは容量が小さく、古いものから上書きされる。再起動で消える。
- 重大度（0〜7）で、送る・残すメッセージを選べる。
  - 制約: 指定したレベルより下（数値が大きい）のメッセージは送られない。debugging（7）は量が多く、本番では使わない。
- ログサーバに集めて長期間保管し、全機器を横断して検索できる。
  - 制約: UDP の syslog は届いたか確認しないので、途中で欠けても分からない。

## 3. 使用例（一般的な構成）
- 構成: ログサーバ LOG1（10.9.0.20）に全機器のログを集める。機器の時計は NTP で合わせる。
- 設定（ルータ R1）:
  ```
  service timestamps log datetime msec localtime show-timezone
  logging buffered 64000 informational
  logging host 10.9.0.20
  logging trap informational
  logging source-interface Loopback0
  ```
- 結果: R1 のレベル 0〜6 のメッセージが、送信元 Loopback0 のアドレスで LOG1 に届く。各行にミリ秒単位の時刻とタイムゾーンが付き、他の機器のログと時刻で並べられる。

## 4. 導入の目的（ないと起きる問題）
- 機器が再起動するとバッファのログが消え、障害の直前に何が起きたかが分からない。
- 機器ごとにログを見に行く必要があり、複数の機器にまたがる障害の順序が追えない。
- 時刻が付いていない・時計がずれているログは、他の機器のログと突き合わせられない。

## 5. 動作
- メッセージの形（Cisco IOS）: `*Dec 20 10:15:02.123 JST: %LINEPROTO-5-UPDOWN: Line protocol on Interface Gi0/1, changed state to down`。% の後ろが「機能（facility）-重大度-種類（mnemonic）」。
- 重大度: 0 emergencies、1 alerts、2 critical、3 errors、4 warnings、5 notifications、6 informational、7 debugging。
- PRI: 送信時の先頭に付く値。PRI = ファシリティ × 8 + 重大度（例: local7 = 23、重大度 5 → 23 × 8 + 5 = 189、<189>）。
- 送る先ごとにレベルを決める: logging console / logging buffered / logging monitor（vty）/ logging trap（ログサーバ）。
- 時刻: service timestamps がないと、起動からの経過時間（例: 2w3d）が付く。時刻の前の * は時計が NTP で同期していないことを示す（Cisco IOS）。

## 6. 類似技術との違い
- syslog と SNMP Trap: どちらも機器から送る通知。syslog は文字列で人が読む記録、Trap は OID と値で監視サーバが処理する。
- UDP と TCP / TLS: UDP 514 は欠けても分からない。TCP（RFC 6587）や TLS（RFC 5425、TCP 6514）は届いたことを確かめられる。
- ログとフロー情報: ログは機器の出来事、NetFlow は通信の内訳。ACL の log は通信ごとにログを出すので量が多い。

## 7. 適用箇所と対向で合わせる設定
- 全機器で、ログサーバのアドレス・送るレベル・送信元 IF をそろえる。
- NTP で時計を合わせ、タイムゾーンの表記（localtime か UTC か）を全機器でそろえる。
- 途中の FW・ACL で UDP 514 を許可する。ログサーバの保管期間は社内規程に合わせる。

## 8. 確認方法
- `show logging`: 先頭の Console logging / Buffer logging / Trap logging のレベル、Logging to 10.9.0.20 の行の messages lines logged と dropped の数、その下にバッファのメッセージ。
- `show clock detail`: Time source is NTP か。
- ログサーバ側で、送信元アドレスごとに受信できているか。

## 9. 図にする動作
1. syslog とは: 機器が出来事をログサーバに送り、サーバに集めて保管する。
2. 1 行のログの読み方（時刻 / 機能 / 重大度 / 種類 / 本文）。
3. 重大度 0〜7 と、送るレベルを決めたときに送られる範囲。
4. 時刻がずれたログを並べたときと、NTP で合わせたログを並べたときの比較。
5. 送り先ごとのレベル（console / buffered / trap）。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- logging trap のレベルを warnings にしていて、IF のダウン（重大度 3）は届くが、ネイバーの変化（重大度 5）がサーバに届かない。
- 送信元 IF を指定せず、経路によって送信元アドレスが変わり、サーバで機器を識別できない。
- タイムゾーンの設定が機器でばらばらで、ログの時刻が 9 時間ずれる。
- console にも debugging を出し、CPU 使用率が上がる。

## 11. 出典
- RFC 5424 The Syslog Protocol
- RFC 3164 The BSD syslog Protocol
- RFC 5426 Transmission of Syslog Messages over UDP
- Cisco IOS Network Management Configuration Guide: Troubleshooting and Fault Management（System Message Logging）

## 12. 教材の今の節と抜け
- 今: 基本[重大度 / ログの読み方 / ログの保管]、仕組み[PRI とファシリティ / 送る方式]
- 抜け: 「syslog とは」の図、時刻をそろえたログの比較、送り先ごとのレベル、使用例の構成。
