# sec-harden: 機器のハードニング（管理アクセスの保護）

## 1. 定義・規格
ハードニングは、ルータ・スイッチ自体への不正なアクセスや設定変更を防ぐために、管理アクセスの経路・プロトコル・認証を絞り、使わない機能を止める作業。Cisco の Guide to Harden Cisco IOS Devices が管理プレーン・制御プレーン・データプレーンに分けて項目を挙げている。関連規格は SSH（RFC 4251〜4254）、SNMPv3（RFC 3411〜3418、USM は RFC 3414）、TACACS+（RFC 8907）、RADIUS（RFC 2865）。

## 2. できること・制約
- 管理アクセスを SSH だけにし、送信元を管理セグメントに絞る（VTY の access-class）。
  - 制約: 絞り込みを誤ると自分も入れなくなる。コンソールからの復旧手段を用意する。
- AAA で管理者を認証サーバ（TACACS+・RADIUS）で認証し、誰がどのコマンドを実行したかを記録する。
  - 制約: 認証サーバに届かないときに備え、ローカルユーザーを予備に設定する。
- SNMP を v3（認証・暗号化あり）にし、v1/v2c のコミュニティを止める。
  - 制約: 監視サーバ側も v3 のユーザー・鍵に合わせて変更が要る。

## 3. 使用例（一般的な構成）
- 構成: ルータ R1。管理セグメント 10.9.0.0/24、TACACS+ サーバ 10.9.0.20、監視サーバ 10.9.0.30。
- 設定（R1、要点）:
  ```
  hostname R1
  ip domain name example.local
  crypto key generate rsa modulus 2048
  ip ssh version 2
  username admin privilege 15 secret 9 <ハッシュ>
  aaa new-model
  aaa authentication login default group tacacs+ local
  aaa authorization exec default group tacacs+ local
  aaa accounting commands 15 default start-stop group tacacs+
  access-list 10 permit 10.9.0.0 0.0.0.255
  line vty 0 4
   access-class 10 in
   transport input ssh
   exec-timeout 10 0
  snmp-server group NMS v3 priv
  snmp-server user nms1 NMS v3 auth sha <鍵> priv aes 128 <鍵>
  no ip http server
  service password-encryption
  ```
- 結果: 管理セグメントからの SSH だけ受け付け、TACACS+ で認証、実行したコマンドを TACACS+ に記録。TACACS+ に届かないときは admin で入れる。SNMP は v3 の認証・暗号化あり。

## 4. 導入の目的（ないと起きる問題）
- Telnet はパスワードも設定内容も平文で流れ、途中で読まれる。
- 共有の管理者パスワードでは、誰が設定を変えたか追えない。退職者のパスワードも変え続ける必要がある。
- SNMP v2c のコミュニティは平文で、読み書き（RW）のコミュニティが漏れると設定を変えられる。

## 5. 動作
- SSH（v2）の接続手順: TCP 22 → バージョン文字列の交換 → 鍵交換（DH/ECDH、ホスト鍵で署名）→ 暗号化した通信路でユーザー認証（パスワード・公開鍵）→ チャネル（シェル）を開く。初回はクライアントがホスト鍵のフィンガープリントを確かめる。
- VTY の access-class: VTY への TCP 接続の送信元アドレスを ACL で照合し、一致しなければ接続を拒否する。
- AAA の順序: `group tacacs+ local` は TACACS+ サーバに届かないときだけ local を使う。サーバが「拒否」を返したときは local を使わない。
- TACACS+ と RADIUS: TACACS+ は TCP 49、パケットの本体全体を暗号化し、認証・認可・アカウンティングを分ける（コマンドごとの認可ができる）。RADIUS は UDP 1812/1813、パスワード属性だけを隠ぺいし、認証と認可を 1 つの応答で返す。
- SNMPv3 のセキュリティレベル: noAuthNoPriv / authNoPriv / authPriv。USM はユーザーごとの鍵で認証（HMAC-SHA など）・暗号化（AES など）し、時刻と engineID で古いメッセージの再送を拒否する。
- パスワードの保存: `secret 9`（scrypt）や `secret 8`（PBKDF2）は一方向のハッシュ。`service password-encryption`（type 7）は簡単に元に戻せる。

## 6. 類似技術との違い
- SSH と Telnet: 暗号化と相手機器の確認（ホスト鍵）の有無。
- TACACS+ と RADIUS: 上の 5 章。機器の管理者には TACACS+、ネットワーク利用者（802.1X・VPN）には RADIUS が多い。
- VTY の access-class と CoPP・インフラ ACL: access-class は VTY 接続だけ。CoPP は機器宛てのパケット全体の量を制限する。
- SNMPv2c と v3: 認証・暗号化の有無、コミュニティとユーザー。

## 7. 適用箇所と対向で合わせる設定
- 機器と TACACS+ サーバで共有鍵、機器の送信元 IP（ip tacacs source-interface）、サーバ側の機器の登録。
- 監視サーバと SNMPv3 のユーザー名・認証方式・暗号方式・鍵・セキュリティレベル。
- 管理セグメントのアドレスと VTY の ACL・SNMP の ACL。
- 変更前にコンソールや別セッションを確保し、`reload in 10` を仕掛けてから投入する。

## 8. 確認方法
- `show ip ssh`（SSH Enabled - version 2.0、タイムアウト、認証の再試行回数）。`show ssh`（接続中のセッションの方式・ユーザー）。
- `show running-config | section line vty`（transport input ssh、access-class）。
- `show tacacs`（サーバごとの Socket opens / closes、Total Packets、Failed Connect Attempts）。
- `show snmp user`（User name、Authentication Protocol、Privacy Protocol）。
- 外部から `ssh -v admin@R1`（鍵交換の方式、ホスト鍵）。Telnet で接続して拒否されるか。

## 9. 図にする動作
1. ハードニングとは: 機器への管理アクセスの経路（SSH・SNMP・HTTP・コンソール）と、それぞれで絞る項目。
2. Telnet と SSH で同じログインのパケットが平文か暗号化かの違い。
3. SSH の接続手順（バージョン交換 → 鍵交換 → ユーザー認証 → チャネル）。
4. VTY の access-class で管理セグメント以外からの接続が拒否される様子。
5. AAA の順序（TACACS+ に届かないとき local を使う、拒否のときは使わない）。
6. TACACS+ と RADIUS の暗号化する範囲の違い。
7. SNMPv3 のセキュリティレベル（noAuthNoPriv / authNoPriv / authPriv）。
8. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- aaa new-model を投入した直後にローカルユーザーがなく、VTY・コンソールに入れなくなる。
- VTY の ACL を管理セグメントに絞ったが、自分の作業端末が別のセグメントで切断される。
- RSA 鍵を作らず SSH が有効にならない（ip domain name も必要）。
- SNMP を v3 にしたが、v2c のコミュニティを残している。
- type 7 のパスワードを暗号化されていると思い、設定ファイルを外に出す。

## 11. 出典
- Cisco: Cisco Guide to Harden Cisco IOS Devices（Document ID 13608）
- RFC 4253 The Secure Shell (SSH) Transport Layer Protocol、RFC 4252 Authentication Protocol
- RFC 8907 The Terminal Access Controller Access-Control System Plus (TACACS+) Protocol
- RFC 3414 User-based Security Model (USM) for SNMPv3
- Cisco IOS Security Configuration Guide: Secure Shell Configuration Guide、Configuring Authentication（AAA の方式リスト）

## 12. 教材の今の節と抜け
- 今: 基本[管理アクセス / AAA / 基本項目]、仕組み[SSH の接続手順 / TACACS+ と RADIUS / SNMPv3]、運用[SSH のエラー]、構築[基準と確認]
- 抜け: 「ハードニングとは」の図（管理アクセスの経路の全体）、Telnet と SSH の比較の図、access-class の動作、AAA の方式リストの順序（届かないときと拒否のとき）、show tacacs の読む位置。
