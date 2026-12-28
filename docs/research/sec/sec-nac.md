# sec-nac: 802.1X（ポート認証）

## 1. 定義・規格
IEEE 802.1X は、スイッチ・無線 AP のポートに接続した端末を認証し、認証に成功するまで通常の通信を通さないポートベースのアクセス制御の規格（IEEE 802.1X-2020）。端末（サプリカント）とスイッチ（オーセンティケータ）の間は EAPOL（EAP over LAN、Ethertype 0x888E）、スイッチと認証サーバ（RADIUS サーバ）の間は RADIUS（RFC 2865）に EAP を載せて運ぶ（RFC 3579）。認証方式は EAP の種類（EAP-TLS、PEAP など）で決まる。

## 2. できること・制約
- 認証に成功した端末のポートだけを開き、未認証の端末は EAPOL 以外の通信ができない。
  - 制約: 端末に 802.1X のサプリカントが必要。プリンタ・電話など対応しない機器は MAB（MAC アドレス認証）を使う。
- RADIUS サーバが返す属性で、ポートの VLAN（動的 VLAN）や ACL を端末ごとに変える。
  - 制約: 動的 VLAN の VLAN はスイッチに存在している必要がある。
- 認証失敗・サーバ停止時の動作（制限 VLAN、critical VLAN）を決められる。
  - 制約: 認証サーバが全台止まると、critical の設定がない限り新しい端末は接続できない。

## 3. 使用例（一般的な構成）
- 構成: アクセススイッチ SW1 の Gi1/0/1〜24 に社員の PC。RADIUS サーバ 10.9.0.10。認証に成功した社員 PC は VLAN 10、ゲストは VLAN 99。
- 設定（SW1、要点）:
  ```
  aaa new-model
  aaa authentication dot1x default group radius
  aaa authorization network default group radius
  radius server RAD1
   address ipv4 10.9.0.10 auth-port 1812 acct-port 1813
   key Rad1usKey
  dot1x system-auth-control
  interface range GigabitEthernet1/0/1 - 24
   switchport mode access
   switchport access vlan 99
   authentication port-control auto
   mab
   dot1x pae authenticator
  ```
- 結果: PC が EAP-TLS で認証に成功すると、RADIUS サーバの Access-Accept に入った Tunnel-Private-Group-Id = 10 でポートが VLAN 10 になる。`show access-session interface Gi1/0/1 details` に Status: Authorized、Vlan Policy: 10。

## 4. 導入の目的（ないと起きる問題）
- 壁の LAN ポートに挿せば誰の機器でも社内の VLAN に入れる。持ち込みの PC や不正な機器が社内のサーバに到達できる。
- 端末の所属（部署・役割）で VLAN を分けるとき、ポートごとに手で VLAN を設定し、席替えのたびに変更が要る。

## 5. 動作
- ポートの状態: 認証前は unauthorized（EAPOL・CDP・STP 以外は破棄）。Access-Accept を受けると authorized になり通常の通信を通す。
- 流れ（EAP-TLS の例）:
  1. スイッチが EAP-Request/Identity を送る（または端末が EAPOL-Start）。
  2. 端末が EAP-Response/Identity。スイッチはそれを RADIUS Access-Request の EAP-Message 属性に入れてサーバへ送る。
  3. サーバとの間で EAP のやり取り（TLS のハンドシェイク）を Access-Challenge / Access-Request で繰り返す。スイッチは中身を見ずに中継する。
  4. 成功するとサーバが Access-Accept（EAP-Success、VLAN の属性）を返し、スイッチが端末に EAP-Success を送ってポートを開く。
- 動的 VLAN の属性（RFC 3580）: Tunnel-Type = VLAN（13）、Tunnel-Medium-Type = 802（6）、Tunnel-Private-Group-Id = VLAN 番号または名前。
- RADIUS の共有鍵: スイッチとサーバで同じ鍵を設定する。鍵は Response Authenticator の計算とパスワード属性の隠ぺいに使う。鍵が違うとサーバは要求を破棄する（スイッチ側では応答なしのタイムアウトに見える）。
- MAB: 一定時間 EAPOL の応答がない端末は、MAC アドレスをユーザー名にして RADIUS で認証する。
- 再認証・タイマ: 端末の応答待ち（tx-period 既定 30 秒 × 回数）の後に MAB に移る。
- EAP はスイッチが中身を解釈せずに中継する（RFC 3579 1.2 の pass-through）。方式を変えるときに変えるのは、端末と RADIUS サーバ。

## 6. 類似技術との違い
- 802.1X と MAB: MAB は MAC アドレスだけで認証する（偽装できる）。
- 802.1X とポートセキュリティ: ポートセキュリティは学習できる MAC アドレスの数・値を制限するだけで、認証サーバを使わない（l2-sec）。
- RADIUS と TACACS+: ネットワーク利用者の認証には RADIUS、機器の管理者の認証・コマンド認可には TACACS+ を使うことが多い（sec-harden）。
- EAP-TLS と PEAP: EAP-TLS は端末とサーバの両方の証明書で認証、PEAP はサーバ証明書で TLS を張りその中でパスワード認証。

## 7. 適用箇所と対向で合わせる設定
- スイッチと RADIUS サーバで共有鍵・ポート（1812/1813）・スイッチの送信元アドレス（サーバに登録した NAS の IP）を合わせる。
- 端末とサーバで EAP の方式・証明書（端末がサーバ証明書の発行元を信頼しているか）を合わせる。
- 動的 VLAN で返す VLAN をスイッチに作り、アップリンクのトランクで許可する。
- サーバ停止時の動作（critical VLAN）と、電話・プリンタの MAB の登録。

## 8. 確認方法
- `show access-session interface Gi1/0/1 details`（Status: Authorized / Unauthorized、Method status list の dot1x / mab の Authc Success / Failed、Vlan Policy）。
- `show authentication sessions`（旧コマンド、同じ内容）。
- `test aaa group radius user1 Passw0rd new-code`（スイッチから RADIUS サーバへの到達と共有鍵の確認）。
- `show aaa servers`（RADIUS サーバの State、Requests / Responses / Timeouts の数）。Timeouts だけ増えるときは共有鍵の不一致か到達性。
- RADIUS サーバ側の認証ログ（失敗の理由）。

## 9. 図にする動作
1. 802.1X とは: 認証前のポートは EAPOL しか通さず、認証後に通常の通信を通す様子。
2. 端末・スイッチ・RADIUS サーバの 3 者の役割と、EAPOL と RADIUS で運ぶ区間。
3. EAP のやり取り（Identity → Challenge の繰り返し → Accept → Success）。
4. Access-Accept の属性で動的 VLAN が割り当てられる様子。
5. 共有鍵が違うときにサーバが応答せず、スイッチでタイムアウトに見える様子。
6. 802.1X に応答しない端末が MAB に移る流れ。
7. 使用例の構成（3 章の機器・アドレス・設定の結果）。
8. スイッチ・WLC・VPN 装置から 1 台の RADIUS サーバへの問い合わせ。
9. EAP-TLS と PEAP で、端末とサーバが示すもの。

## 10. よくある誤り
- スイッチと RADIUS サーバの共有鍵の不一致、サーバに NAS として登録した IP とスイッチの送信元 IP の不一致。
- 動的 VLAN の VLAN がスイッチやアップリンクのトランクにない。
- 電話・プリンタを MAB に登録せず接続できない。
- aaa new-model の投入で、VTY のログイン方式が変わり管理アクセスできなくなる。

## 11. 出典
- IEEE 802.1X-2020 Port-Based Network Access Control
- RFC 2865 Remote Authentication Dial In User Service (RADIUS)
- RFC 3579 RADIUS Support For Extensible Authentication Protocol (EAP)
- RFC 3580 IEEE 802.1X RADIUS Usage Guidelines（動的 VLAN の属性）
- RFC 5216 The EAP-TLS Authentication Protocol
- Cisco: IEEE 802.1X Port-Based Authentication Configuration Guide（Catalyst）、MAC Authentication Bypass Deployment Guide

## 12. 教材の今の節と抜け
- 今: 基本[802.1X の流れ / 動的 VLAN / RADIUS の共有鍵]、仕組み[EAP のやり取り / RADIUS の属性]、設計[認証方式]
- 抜け: 「802.1X とは」（認証前後のポートの違い）の図、EAPOL と RADIUS の区間、MAB への移行、show access-session の読む位置、show aaa servers の Timeouts。
