# sec-macsec: MACsec・TrustSec

## 1. 定義・規格
- MACsec は、隣り合う 2 台の機器の間のリンクで、イーサネットのフレームを暗号化・改ざん検知する L2 の暗号化（IEEE 802.1AE）。ポートから出るフレームを暗号化し、入るフレームを復号する。リンクごと（ホップごと）に暗号化と復号を行う（Cisco の文書）。
  - 鍵の交換は MKA（MACsec Key Agreement、IEEE 802.1X-2010）で行う。
- TrustSec は、利用者や機器をセキュリティグループに分け、ネットワークの入口でパケットにグループの番号（SGT、Security Group Tag、16 ビット）を付け、出口の機器で送信元と宛先のグループの組み合わせで許可・拒否する Cisco の仕組み。ポリシーは SGACL で書く（Cisco TrustSec の設定ガイド）。
- スキルツリーではサブ「端末接続の制御」に置く。端末の認証（802.1X・MAC 認証）は sec-nac、Port Security は l2-sec。

## 2. できること・制約
- MACsec で、建物の間・フロアの間の配線のようにタップされうる区間のフレームを暗号化できる。
  - 制約: 暗号化されるのはリンクの区間だけ。両端の機器の中では平文になる（IPsec のような端から端までの暗号化ではない）。
  - 制約: フレームに最大 32 バイト（最小 16 バイト）のヘッダ（SecTAG）と ICV が付き、MTU が足りないと大きいパケットが落ちる（Cisco の文書）。
- TrustSec で、IP アドレスではなくグループ（社員・委託先・監視カメラなど）で通信を許可・拒否できる。
  - 制約: 経路上の機器が SGT をフレームに付けて運べる（インラインタギング）か、SXP でアドレスとグループの対応を伝える必要がある。
  - 制約: グループの割り当ては認証サーバ（Cisco ISE）が行う。ISE のない網では使えない。

## 3. 使用例（一般的な構成）
- MACsec: 本社の 2 つの建物を結ぶ光ファイバで、コアスイッチ CORE1（Te1/1/1）と別棟のスイッチ BLD2-SW1（Te1/1/1）の間を、事前共有鍵（PSK）の MACsec で暗号化する。
  ```
  key chain MKA-KEY macsec
   key 01
    cryptographic-algorithm aes-256-cmac
    key-string <64 桁の 16 進数>
  mka policy MKA-POL
   macsec-cipher-suite gcm-aes-256
  interface TenGigabitEthernet1/1/1
   macsec network-link
   mka policy MKA-POL
   mka pre-shared-key key-chain MKA-KEY
  ```
  - 結果: `show mka sessions` の Status が `Secured`。両端で鍵名（CKN）と鍵（CAK）が一致しないと Secured にならない。
- TrustSec: 802.1X で認証した社員の PC に SGT 10（Employees）、委託先の PC に SGT 20（Contractors）を ISE が割り当てる。サーバ室の手前のスイッチで、SGT 20 から財務サーバ（SGT 30）への通信を SGACL で拒否する。

## 4. 導入の目的（ないと起きる問題）
- MACsec がないと、建物の間や共用部の配線で、フレームを傍受・改ざんされても検知できない。
- IP アドレスで書く ACL だけで利用者の区分を分けると、利用者の席やアドレスが変わるたびに ACL を書き直す。VLAN を区分ごとに分けると VLAN の数と ACL が増える（出典なし）。

## 5. 動作
- MKA（Cisco の文書）:
  - CAK（Connectivity Association Key）は長期の鍵、CKN はその名前。PSK の場合は両端に同じ CAK と CKN を設定する。802.1X の場合は認証の結果から CAK を作る。
  - 鍵サーバ（Key Server）を選ぶ: Key Server の priority が小さい方（既定 0）。同じなら SCI の大きい方。
  - 鍵サーバが CAK から SAK（Secure Association Key）を作って配り、SAK でフレームを暗号化する。SAK は定期的に変わる。
  - MKA のフレームは EAPoL（EtherType 0x888E）で送る。
- MACsec のフレーム（Cisco の文書）: 宛先・送信元の MAC アドレスの後に SecTAG（8〜16 バイト、8 バイトの SCI は省略可）が入り、データは暗号化され、最後に ICV（8〜16 バイト、暗号方式で決まる）が付く。合計で最大 32 バイト増える。
- TrustSec（Cisco の設定ガイド）:
  1. 分類: 端末が 802.1X で認証されると、認証サーバがセキュリティグループを決め、入口のスイッチがその端末のパケットに SGT を対応付ける。
  2. 伝達: SGT を扱えるハードウェアの機器は、フレームに SGT を付けて次の機器に送る。扱えない機器は SXP で「IP アドレスと SGT の対応」をピアに伝える。
  3. 適用: 出口の機器が、送信元の SGT と宛先のグループの組み合わせで SGACL を適用する。

## 6. 類似技術との違い
- MACsec と IPsec（sec-vpn）: MACsec は L2 のリンクごとで、隣接する 2 台の間だけ。IPsec は L3 で、ルータを越えて端から端まで。MACsec はハードウェアで回線速度のまま暗号化することが多い（出典なし）。
- MACsec と 802.1X（sec-nac）: 802.1X は端末を認証してポートを開くか決める。MACsec は認証の後の通信を暗号化する。802.1X の結果から MACsec の鍵を作ることもできる。
- SGT と VLAN: VLAN は L2 の区切りで、通信を分けるにはルータか FW の ACL が要る。SGT はパケットに付くグループの番号で、VLAN やアドレスと関係なく適用する。
- SGACL と通常の ACL（sec-acl）: 通常の ACL は IP アドレスとポートで書く。SGACL は送信元と宛先のグループの組み合わせに対してポートを書く。

## 7. 適用箇所と対向で合わせる設定
- MACsec の両端で: CKN と CAK（PSK）、暗号方式（`macsec-cipher-suite`）、confidentiality offset。
- MACsec の区間の MTU: 両端と経路上で 32 バイトの増加を見込む。
- TrustSec: 認証サーバ（ISE）でのグループの割り当て、経路上の機器のインラインタギングか SXP、SGACL のマトリクス。

## 8. 確認方法
- `show mka sessions` / `show mka sessions interface Te1/1/1 detail`: Status（`Secured` が正常。`Init` のままは鍵の不一致など）、Key Server、暗号方式、Live Peer。
- `show macsec summary`: IF ごとの送信と受信の SC。
- `show macsec interface Te1/1/1`: 暗号方式（`GCM-AES-256`）、ICV の長さ、SA ごとのパケット数。
- `show mka statistics`: エラーのカウンタ（`SAK Cipher Mismatch` など）。
- TrustSec: `show cts role-based permissions`（SGACL のマトリクス）、`show cts role-based sgt-map all`（IP アドレスと SGT の対応）（Cisco の文書の命名。出力は確かめていない）。

## 9. 図にする動作
1. MACsec とは: リンクの区間だけ暗号化され、両端の機器の中では平文（IPsec の端から端までとの比較、2 コマ）。
2. MACsec のフレーム: SecTAG と ICV が付き、最大 32 バイト増える。
3. MKA: CKN と CAK が一致すると鍵サーバが SAK を配り Secured になる（一致しない場合は Init のまま、2 コマ）。
4. TrustSec とは: 入口で SGT を付け、出口で送信元と宛先のグループで許可・拒否する。
5. SGT の伝達: インラインタギングと SXP（2 コマ）。
6. 使用例の構成（3 章の CORE1・BLD2-SW1 の MACsec と、TrustSec のグループ）。

## 10. よくある誤り
- 両端で CKN か CAK を変えて設定し、MKA の Status が `Init` のまま（鍵の 0 埋めの扱いが機種で違う例もある。Cisco の文書）。
- 両端で暗号方式が違う。
- MACsec の区間の MTU に 32 バイトの増加を見込まず、大きいパケットだけ落ちる。
- MACsec を端から端までの暗号化だと思い込み、途中のスイッチの中は平文であることを考えていない。
- TrustSec の経路の途中に SGT を扱えない機器があり、SXP も設定しておらず、出口で SGT が分からない。

## 11. 出典
- Cisco: Troubleshoot MACsec on Catalyst 9000（Document ID 216849。IEEE 802.1AE、ポートごとの暗号化、MKA と IEEE 802.1X-2010、CAK・CKN・SAK、鍵サーバの選出、PSK の設定例、最大 32 バイトのヘッダ、SecTAG と ICV の長さ、EAPoL 0x888E、確認のコマンドと出力、CKN の不一致と鍵の 0 埋め、SAK Cipher Mismatch）
- Cisco: Cisco TrustSec Switch Configuration Guide — Cisco TrustSec Overview（入口での分類、16 ビットの番号、出口での SGACL、SXP、認証サーバによる割り当て、802.1X、802.1AE）
- 出典なし（一般的な構成として書いたもの）: 使用例の値とグループの例、VLAN と ACL で区分を分ける場合の問題、MACsec がハードウェアで回線速度のまま暗号化すること、TrustSec の確認のコマンドの出力。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーのサブ「端末接続の制御」の空の節）。802.1X・MAC 認証は sec-nac、IPsec は sec-vpn にある。
- 抜け: 全部（新規）。
