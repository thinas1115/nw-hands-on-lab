# ops-eem: EEM（機器上の自動処理）

## 1. 定義・規格
EEM（Embedded Event Manager）は、Cisco IOS / IOS XE の機器の中で、決めたイベント（syslog のメッセージ、トラッキングの状態の変化、タイマ、カウンタの値など）が起きたときに、決めた動作（CLI のコマンド、syslog の出力、メールなど）を自動で実行する機能。設定は `event manager applet` で書く（Cisco の文書）。
- 規格はない（Cisco の機能）。

## 2. できること・制約
- 障害が起きた瞬間の `show` の出力を、自動でフラッシュに保存できる（人が気付いてログインする前に状態が変わる障害の調査）。
  - 制約: 既定の実行時間は 20 秒。長い処理は `maxrun` で延ばす（Cisco の文書）。
- トラッキング（ha-track）の状態の変化で、設定を変えたりログを出したりできる。
  - 制約: 機器の中で動くので、機器が止まると動かない。網全体の判断は監視サーバで行う。
- 定期実行（cron の形のタイマ）で、毎日決まった時刻にコマンドを実行できる。
- 制約: AAA のコマンド認可を使っている機器では、EEM のコマンドも認可される。認可されるユーザを指定するか、`authorization bypass` を付ける（Cisco の文書）。
- 制約: 何度も起きるイベントに付けると、同時に多く実行される。`ratelimit` を付ける（Cisco の文書）。

## 3. 使用例（一般的な構成）
- 構成: 本社のインターネット接続ルータ HQ-R1。ISP への到達性を IP SLA（ha-track）で監視し、track 10 が down になったとき、その時点の経路表と IF の状態をフラッシュに保存して syslog を出す。
- 設定:
  ```
  event manager applet ISP-DOWN
   event track 10 state down
   action 0010 syslog msg "track 10 down: saving show output"
   action 0020 cli command "enable"
   action 0030 cli command "show ip route | append flash:isp-down.txt"
   action 0040 cli command "show interfaces GigabitEthernet0/0/0 | append flash:isp-down.txt"
  ```
- 結果: 回線が切れた時刻の経路表と IF の状態が `flash:isp-down.txt` に残る。後でログインして `more flash:isp-down.txt` で読む。

## 4. 導入の目的（ないと起きる問題）
- 数秒で回復する障害（瞬断、CPU の一時的な高負荷）は、人がログインしたときには状態が戻っていて、原因の手掛かりが残らない。
- 夜間に起きた障害の、その時点の状態が分からない。
- 決まった時刻の作業（設定の保存、カウンタの記録）を人が行うと、漏れる。

## 5. 動作
- applet の構成（Cisco の文書）: 1 つの `event`（何が起きたら）と、複数の `action`（何をする）。
- イベントの例:
  - `event syslog pattern "<正規表現>"`: syslog のメッセージに一致したとき。
  - `event track 10 state down`: トラッキングの状態が変わったとき。
  - `event timer cron cron-entry "0 18 * * *"`: 毎日 18 時。`event timer watchdog time 300`: 300 秒ごと。
  - `event interface name Te2/1/9 parameter transmit_rate_pps entry-op ge entry-val 100`: IF のカウンタの値。
  - `event snmp oid ...`: SNMP の OID の値。
  - `event none`: 手動（`event manager run <名前>` で実行）。
- action の順序: ラベルを英数字の文字列として昇順に並べて実行する。`action 120` は `action 13` より先に実行されるので、`0010`・`0020` のように桁をそろえる（Cisco の文書）。
- 出力の長い `show` を実行するときは、先に `term len 0`（Cisco の文書。EEM はプロンプトが返るのを待つ）。

## 6. 類似技術との違い
- EEM と監視サーバ（ops-monitor）: 監視サーバは網の外から状態を集めて通知する。EEM は機器の中でイベントの直後に動作する。両方を使う。
- EEM と Ansible（ops-auto）: Ansible はサーバから多くの機器に設定を配る。EEM は 1 台の機器の中のイベントで動く。
- EEM とトラッキング（ha-track）: トラッキングは状態を監視して、スタティックルートや HSRP の優先度に反映する。EEM はトラッキングの状態の変化をきっかけに、任意のコマンドを実行する。
- applet と Tcl のポリシー: applet は設定の中に書く。Tcl のポリシーはファイルに書き、複雑な処理に使う（出典なし）。

## 7. 適用箇所と対向で合わせる設定
- syslog のパターン: 機器の OS の版で、メッセージの文字列が同じか確かめる。
- AAA のコマンド認可: `authorization bypass` を付けるか、認可されるユーザを指定する。
- 保存先のフラッシュの容量: `append` で追記し続けると埋まる（出典なし）。
- syslog サーバ: EEM の `action syslog` のメッセージを監視の対象に入れる。

## 8. 確認方法
- `show running-config | section event manager`: applet の設定。
- `show event manager policy registered`: 登録された applet とイベント（Cisco のコマンド名、出力は確かめていない。出典なし）。
- `show event manager history events`: 実行された時刻（同上）。
- `more flash:isp-down.txt`: 保存した出力。
- テスト: `event none` の applet を作り、`event manager run <名前>` で action だけを試す。

## 9. 図にする動作
1. EEM とは: イベント（track down）→ action（syslog・show の保存）が機器の中で自動で実行される（人がログインする場合との比較、2 コマ）。
2. イベントの種類: syslog・track・タイマ・IF のカウンタ。
3. action の順序: ラベルが文字列で並ぶ（120 が 13 より先、0010 形式で直す、2 コマ）。
4. 瞬断の障害で、回復した後に残る記録（前後 2 コマ）。
5. 使用例の構成（3 章の HQ-R1・ISP・track 10）。

## 10. よくある誤り
- action のラベルの桁をそろえず、意図しない順番で実行される。
- AAA のコマンド認可がある機器で `authorization bypass` を付けず、コマンドが拒否される。
- 何度も出る syslog に付けて `ratelimit` がなく、同じ applet が多く同時に動く。
- syslog のパターンを OS の版の違うメッセージで書き、一致しない。
- 出力を `append` で保存し続け、フラッシュの容量を使い切る（出典なし）。

## 11. 出典
- Cisco: Best Practices and Useful Scripts for EEM（Document ID 216091。イベントの例 syslog pattern・track・timer cron・watchdog・SNMP OID・IF のカウンタ・none、action cli・syslog・mail、ラベルの昇順の並び、authorization bypass、既定 20 秒と maxrun、ratelimit、term len 0、show の出力をフラッシュに保存する例）
- 出典なし（一般的な構成として書いたもの）: 使用例の値（文書の例をもとに作った）、`action cli command "enable"`、applet と Tcl のポリシーの違い、フラッシュの容量、`show event manager` の確認のコマンドの出力。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーのサブ「自動化・容量」の空の節）。トラッキングは ha-track、syslog は ops-log、Ansible は ops-auto にある。
- 抜け: 全部（新規）。
