# ops-init: 機器の初期設定（キッティング）

## 1. 定義・規格
初期設定（キッティング）は、新しい NW 機器を設置する前に、管理に必要な共通の設定（ホスト名、管理 IP とデフォルトルート、SSH、管理者の認証、時刻、ログの送り先）を入れ、遠隔から管理できる状態にする作業。設定の内容はパラメータシート（design-param）の値で決まる。SSH は RFC 4251〜4254、管理者の認証は AAA（Cisco IOS の場合 `aaa new-model` で有効化）と RADIUS（RFC 2865）、時刻は NTP（RFC 5905、svc-ntp）、ログは syslog（RFC 5424、ops-log）。本メモは Cisco IOS XE の場合を書く。

## 2. できること・制約
- 管理 IP と SSH を設定すると、以後の作業を遠隔から行える。
  - 制約: RSA 鍵の生成にはホスト名とドメイン名が要る（Cisco「Configure Secure Shell on Routers and Switches」。未設定だと「No hostname specified」「No domain specified」）。
- 管理者のログインを RADIUS で認証すると、管理者の追加・削除をサーバ 1 か所で行え、誰がログインしたかがサーバに残る。
  - 制約: RADIUS サーバに届かないときに備えて、ローカルのユーザーを予備の方式に入れておく必要がある。
- NTP と syslog を入れると、ログの時刻がそろい、ログがサーバに残る。
  - 制約: 時刻が合う前のログは機器の起動時刻からの経過時間や誤った時刻になる。
- 共通の設定をテンプレートにして、全台に同じ値を入れられる。
  - 制約: 機器ごとに違う値（ホスト名、管理 IP）を取り違えると、同じアドレスの機器が 2 台になる。

## 3. 使用例（一般的な構成）
- 構成: 新しい拠点スイッチ SW-BR12-01 を、管理 VLAN 99（192.0.2.0/24、ゲートウェイ 192.0.2.1）に置く。RADIUS サーバ 198.51.100.10、NTP サーバ 198.51.100.20、syslog サーバ 198.51.100.30。
- 設定（コンソールで入れる要点）:
  ```
  hostname SW-BR12-01
  ip domain name example.jp
  username localadmin privilege 15 secret ********
  aaa new-model
  radius server RAD1
   address ipv4 198.51.100.10 auth-port 1812 acct-port 1813
   key ********
  aaa authentication login default group radius local
  aaa authorization exec default group radius local
  interface Vlan99
   ip address 192.0.2.112 255.255.255.0
  ip default-gateway 192.0.2.1
  crypto key generate rsa modulus 2048
  ip ssh version 2
  line vty 0 15
   transport input ssh
  ntp server 198.51.100.20
  logging host 198.51.100.30
  service timestamps log datetime msec localtime
  ```
- 結果: 作業 PC から `ssh <自分のアカウント>@192.0.2.112` で、RADIUS のアカウントでログインできる。`show ip ssh` に `SSH Enabled - version 2.0`、`show ntp status` に `Clock is synchronized`。

## 4. 導入の目的（ないと起きる問題）
- 管理 IP・SSH がないと、設置後の作業のたびに現地でコンソールをつなぐ必要がある。
- 全台にローカルの同じパスワードを入れると、担当者の異動のたびに全台で変える必要があり、誰が作業したかも分からない。
- 時刻がずれていると、複数の機器のログを並べて障害の順序を追えない。
- 機器ごとに設定の項目が違うと、監視・バックアップ・認証の一部が漏れる（ある機器だけ syslog が届かない、など）。

## 5. 動作
- SSH: 機器は TCP 22 で待ち受ける。接続時に機器の RSA 鍵で鍵交換とサーバ認証を行い、その後ユーザーを認証する。`transport input ssh` の VTY は Telnet を受け付けない。
- AAA のメソッドリスト（Cisco「Configuring Authentication」）: `aaa authentication login default group radius local` は、先に RADIUS で認証し、RADIUS サーバが応答しない（ERROR）ときだけローカルのユーザーで認証する。RADIUS サーバが拒否した（FAIL）ときは、ローカルに進まずログインを拒否する。`default` のリストは、別名のリストを指定していないすべての回線（コンソール・VTY）に適用される。
- `aaa new-model` を入れると、AAA の設定が回線のログイン方式より優先される。メソッドリストを入れる前に `aaa new-model` だけ入れると、VTY のログインがローカルのユーザーで認証される（Cisco SSH の文書）。
- 管理 IP: L2 スイッチは管理 VLAN の SVI に IP を付け、他のネットワークへは `ip default-gateway` で送る（ルーティングしない機器の場合）。L3 スイッチ・ルータは `ip route 0.0.0.0 0.0.0.0` かルーティングプロトコルで経路を持つ。

## 6. 類似技術との違い
- コンソールと SSH: コンソールは IP を使わない機器への直接の接続で、初期設定の最初はコンソールで行う。SSH は管理 IP の設定後に使う（base-cli）。
- RADIUS と TACACS+: 管理者のログインにはどちらも使える。TACACS+ は入力したコマンドごとの認可と記録ができる（sec-harden）。RADIUS は利用者の認証（802.1X、sec-nac）と同じサーバを使える。
- ローカルユーザーと RADIUS: ローカルは機器ごとに持つ。RADIUS はサーバ 1 か所で管理する。ローカルは RADIUS に届かないときの予備に残す。
- 初期設定と構築: 初期設定は全台共通の管理の設定。VLAN・経路などの機器ごとの設定は構築の作業で入れる。

## 7. 適用箇所と対向で合わせる設定
- RADIUS サーバ側: 機器の送信元 IP（NAS の IP）と共有鍵を登録する。機器の送信元 IP を固定するときは `ip radius source-interface Vlan99`。
- 管理 VLAN とゲートウェイ: 上位のスイッチ・ルータで管理 VLAN をトランクに通し、ゲートウェイを用意する。
- NTP・syslog サーバ: 管理 VLAN から届く経路と ACL。
- パラメータシートの値（ホスト名、管理 IP、各サーバのアドレス）と、投入した設定を一致させる。

## 8. 確認方法
- `show running-config | include hostname|ip domain|ip default-gateway`（ホスト名・ドメイン名・ゲートウェイ）。
- `show ip interface brief | include Vlan99`（管理 IP と up/up）。
- `show ip ssh`（`SSH Enabled - version 2.0`）、`show ssh`（接続中の SSH セッション）。
- `show aaa servers`（RADIUS サーバの State: UP、Authen の request と accept）。`test aaa group radius <ユーザー> <パスワード> new-code`（RADIUS でのログインの試験）。
- `show ntp status`（`Clock is synchronized`）、`show ntp associations`（同期先に `*`）。
- `show logging`（`Logging to 198.51.100.30` の行と、送ったメッセージ数）。

## 9. 図にする動作
1. 初期設定とは: 設置前にコンソールで管理の設定を入れ、以後は SSH で遠隔から作業する流れ。
2. 管理 IP: 管理 VLAN の SVI とデフォルトゲートウェイで、作業 PC から届く経路。
3. SSH の前提: ホスト名・ドメイン名 → RSA 鍵 → ip ssh version 2 → VTY の transport input ssh。
4. 管理者ログインの認証: 機器が RADIUS サーバに問い合わせる流れ（Access-Request → Accept）。
5. メソッドリスト: RADIUS が応答しないときだけローカルに進み、拒否のときは進まない（2 コマ）。
6. NTP と syslog: 全台の時刻がそろい、ログが 1 台のサーバに集まる。
7. 使用例の構成（3 章の SW-BR12-01 と各サーバ）。

## 10. よくある誤り
- ローカルのユーザーを作らずに `aaa authentication login default group radius` だけを入れ、RADIUS に届かないときにログインできなくなる。
- `aaa new-model` を入れた直後に、VTY のログイン方式が変わって作業中の接続から入れなくなる（作業はコンソールで行い、別の接続でログインを試してから終える）。
- RADIUS サーバに機器の IP を登録していない、または機器の送信元 IP が登録と違う。
- ドメイン名を入れずに `crypto key generate rsa` を打ってエラーになる。
- L2 スイッチに `ip default-gateway` を入れず、同じ VLAN の中からしか管理できない。
- テンプレートのホスト名・管理 IP を書き換え忘れる。

## 11. 出典
- Cisco: Configure Secure Shell on Routers and Switches（Document ID 4145。ホスト名・ドメイン名・`crypto key generate rsa`・`ip ssh version 2`・`transport input ssh`、`show ip ssh` の `SSH Enabled - version 2.0`）
- Cisco: Authentication Configuration Guide, Cisco IOS 15.2S — Configuring Authentication（メソッドリストの順、ERROR のときだけ次の方式、FAIL では止まる、default リストの適用範囲、`aaa new-model`）
- RFC 4251〜4254（SSH）、RFC 2865（RADIUS）、RFC 5905（NTP）、RFC 5424（syslog）
- 出典なし（一般的な構成として書いたもの）: キッティングという作業の範囲、パラメータシートとの照合、使用例の値、`aaa authorization exec`・`ip radius source-interface` の行、L2 スイッチの `ip default-gateway`。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 2-1 の空の節）。SSH の設定は base-cli、RADIUS は sec-nac、NTP は svc-ntp、syslog は ops-log にそれぞれある。
- 抜け: 全部（新規）。初期設定として一続きにした流れと、管理者ログインの RADIUS 認証のメソッドリスト。
