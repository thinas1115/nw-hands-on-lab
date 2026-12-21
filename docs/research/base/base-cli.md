# base-cli: 機器への接続と CLI（コンソール・SSH・モード・show の読み方）

## 1. 定義・規格
CLI（Command-Line Interface）は、ネットワーク機器にコマンドを文字で入力して設定・状態確認を行う操作方法。機器への接続はコンソールポート（シリアル、機器 1 台に直接）と、IP で届く VTY 回線（SSH、TCP 22）の 2 通り。SSH は RFC 4251 の規格群（暗号化した遠隔ログインのプロトコル）で、サーバは通常 TCP 22 で待ち受ける（RFC 4253 4.1）。CLI のモード・コマンド体系はメーカーごとに異なり、本メモは Cisco IOS / IOS XE の場合を書く。

## 2. できること・制約
- コンソールで、IP 設定がない初期状態の機器や、ネットワーク経由で届かなくなった機器に接続できる。
  - 制約: 機器の前（またはコンソールサーバ）にいる必要がある。1 ポートに 1 接続。
- SSH で、管理 IP に届けば遠隔から接続できる。通信は暗号化される。
  - 制約: 管理 IP・ホスト名・ドメイン名・RSA 鍵・ユーザーの設定が先に要る。経路や ACL で管理 IP に届かないと使えない。
- show コマンドで、設定（running-config）と状態（IF・経路・テーブル）を読める。出力は `| include` などで絞れる。
  - 制約: 正規表現は大文字・小文字を区別する（Cisco の CLI ガイド）。
- モードを分けて、閲覧だけの利用者と設定変更をする管理者の操作を分けられる。

## 3. 使用例（一般的な構成）
- 構成: 作業 PC から拠点スイッチ SW1（管理 IP 192.0.2.11）へ SSH で接続し、ポート Gi1/0/5 の状態を見る。初回の設定は作業 PC と SW1 のコンソールポートをケーブルで結んで行う。
- 端末エミュレータの設定（コンソール）: 9600 bps、データ 8 ビット、パリティなし、ストップ 1 ビット、フロー制御なし（Catalyst 9300 ハードウェア設置ガイド）。
- 設定（SW1、SSH を使えるようにする要点）:
  ```
  hostname SW1
  ip domain name example.jp
  username netadmin privilege 15 secret ********
  crypto key generate rsa modulus 2048
  ip ssh version 2
  line vty 0 15
   login local
   transport input ssh
  ```
- 結果: 作業 PC から `ssh netadmin@192.0.2.11` で SW1# のプロンプトが出る。`show interfaces status | include Gi1/0/5` で Gi1/0/5 の行だけが出る。

## 4. 導入の目的（ないと起きる問題）
- モードを知らないと、設定モードに入らずに設定コマンドを打ち「% Invalid input」で止まる、または `end` せずに show を打てず作業が進まない。
- コンソールで接続できないと、管理 IP が設定されていない新しい機器や、設定ミスで遠隔から届かなくなった機器を復旧できない。
- show の出力のどこを読むかを知らないと、状態を確かめたつもりで別の行・別の IF を見て誤った報告をする。
- 作業の入力と出力をログに残さないと、作業後に何を打ったかを確かめられない。

## 5. 動作
- モード（Cisco IOS XE、Catalyst 9300 Command Reference「Using the Command-Line Interface」）:
  | モード | プロンプト | 入り方 | 出方 |
  |---|---|---|---|
  | ユーザー EXEC | `Switch>` | 接続した直後 | logout / quit |
  | 特権 EXEC | `Switch#` | ユーザー EXEC で `enable` | `disable` |
  | グローバル設定 | `Switch(config)#` | 特権 EXEC で `configure terminal` | `exit` / `end` / Ctrl-Z |
  | インターフェイス設定 | `Switch(config-if)#` | グローバル設定で `interface <IF名>` | `exit`（1 段戻る）/ `end`（特権 EXEC へ） |
  | ライン設定 | `Switch(config-line)#` | `line vty 0 15` / `line console 0` | 同上 |
- ヘルプと補完: `?` でそのモードで使えるコマンドの一覧。Tab でコマンド名を補完。他と区別できる文字数まで省略できる（`sh int st` = `show interfaces status`）。
- `no` を付けると機能を無効化・設定を消す。`default` で既定値に戻す。
- 出力の絞り込み: `show ... | include <正規表現>`（一致する行だけ）、`| exclude`（一致しない行だけ）、`| begin`（一致した行から後ろ）。
- 履歴: 既定で 10 行を保持し、↑キーまたは Ctrl-P で前のコマンドを呼び出す。
- エラーの表示（同ガイド Table 3）: `% Ambiguous command`（省略しすぎ）、`% Incomplete command.`（引数が足りない）、`% Invalid input detected at '^' marker.`（^ の位置が誤り）。
- running-config と startup-config: 設定は入力した時点で running-config（メモリ上）に反映される。`copy running-config startup-config`（または `write memory`）で保存しないと、再起動で消える。
- SSH の前提（Cisco「Configure SSH on Routers」）: ホスト名、ローカルユーザー、ドメイン名、RSA 鍵を作り、VTY で `login local` と `transport input ssh`。`show ip ssh` で SSH のバージョンと設定、`show ssh` で接続中のセッション。

## 6. 類似技術との違い
- コンソールと SSH: コンソールは機器に直接つなぐシリアル接続で、IP 設定に依存しない。SSH は IP で届く必要があり、暗号化された遠隔接続。
- SSH と Telnet: Telnet は通信が暗号化されない。`transport input ssh` で Telnet を受け付けない設定にする（sec-harden）。
- running-config と startup-config: 前者は今動いている設定、後者は次の起動で読む設定。
- 特権 EXEC とグローバル設定: 前者は show・copy・reload など機器の操作、後者は設定の変更。

## 7. 適用箇所と対向で合わせる設定
- コンソール: 端末エミュレータの通信速度・データビット・パリティ・ストップビットを機器に合わせる（不一致だと文字化けか何も表示されない）。
- SSH: 作業 PC から機器の管理 IP へ届く経路と、VTY に掛けた ACL で作業 PC の IP を許可。機器のユーザー名・パスワード（または RADIUS / TACACS+ の設定）。
- 作業ログ: 端末エミュレータ（Tera Term・PuTTY など）のログ取得を作業の前に開始する。

## 8. 確認方法
- 今のモード: プロンプトの末尾（`>` / `#` / `(config)#` / `(config-if)#`）。
- 機器名とバージョン: `show version` の先頭行（IOS XE のバージョン）と uptime の行。
- 接続中のセッション: `show users`（自分の回線が vty か con か）、`show ssh`。
- IF の一覧: `show ip interface brief`（Interface / IP-Address / Status / Protocol の列）、`show interfaces status`（Port / Name / Status / Vlan / Duplex / Speed / Type の列）。
- 保存の有無: `show running-config` と `show startup-config` を比べる、または `show archive config differences`（ops-config）。

## 9. 図にする動作
1. CLI とは: 作業 PC から機器へコンソール（直結）と SSH（ネットワーク経由）の 2 通りで接続する様子。
2. モードの移り方（> → enable → # → configure terminal → (config)# → interface → (config-if)# と、exit / end で戻る）。
3. SSH 接続の前提（管理 IP に届く・VTY で SSH を許可・ユーザー）と、どれか欠けたときに接続が止まる位置。
4. show の出力を `| include` で絞る前後。
5. running-config と startup-config（保存しないと再起動で消える前後）。
6. エラー表示の 3 種類と ^ の位置。
7. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- 特権 EXEC で設定コマンドを打つ／設定モードで show を打ち `% Invalid input`（設定モードからは `do show ...`）。
- 設定を保存せずに作業を終え、再起動で設定が戻る。
- `interface range` の範囲を誤り、意図しないポートまで変更する。
- `transport input ssh` だけ入れて RSA 鍵を作らず、SSH で接続できない。
- 作業ログを取り忘れ、作業後に入力内容を確かめられない。

## 11. 出典
- Cisco: Command Reference, Cisco IOS XE Bengaluru 17.6.x (Catalyst 9300 Switches) — Using the Command-Line Interface（モード、ヘルプ、no / default、出力の絞り込み、履歴、エラー表示）
- Cisco: Configure SSH on Routers（Document ID 4145、SSH の前提と VTY の設定、show ip ssh / show ssh）
- Cisco: Catalyst 9300 Series Switches Hardware Installation Guide — Configuring the Switch（コンソールポートの種類と端末の設定値）
- RFC 4251 The Secure Shell (SSH) Protocol Architecture（Abstract、3 つの構成要素）
- RFC 4253 The Secure Shell (SSH) Transport Layer Protocol（4.1 TCP 22）
- 出典なし（Cisco IOS の一般的な操作として書いたもの）: running-config と startup-config の保存（copy running-config startup-config）、設定モードからの do show、show users・show ip interface brief の列名。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 1-2 の空の節）。CLI の操作は課題の CLI シミュレータで使っているが、教材ページはない。
- 抜け: 全部（新規）。
