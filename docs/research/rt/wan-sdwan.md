# wan-sdwan: SD-WAN

## 1. 定義・規格
SD-WAN は、拠点の間を複数の下回りの回線（閉域網・インターネットなど）の上のトンネルで結び、アプリケーションごとのポリシーでどの回線を使うかを決めるサービス・製品。設定と経路・ポリシーは、各拠点の機器ではなくコントローラから配る。
- MEF 70.2（SD-WAN Service Attributes and Service Framework）: 「1 つ以上の Underlay Connectivity Service（UCS）の上にオーバーレイの網を作る接続サービス」（6 章）。アプリケーションのフロー（Application Flow）とポリシーで転送先の UCS を決める（6 章・7.11 節）。運ぶ単位は IP パケット（6.2 節）。
- 製品ごとに用語と仕組みが違う。ここでは Cisco Catalyst SD-WAN の用語で書く（Cisco Catalyst SD-WAN Design Guide）。

## 2. できること・制約
- 閉域網とインターネットの両方を使い、アプリケーションごとに回線を選べる（例: 基幹システムは閉域網、SaaS はインターネット）。
  - 制約: 回線を選ぶ基準（損失・遅延・ジッタの閾値）は自分で決めて設定する。
- 各トンネルの損失・遅延・ジッタを BFD で測り、閾値を超えた回線から別の回線へアプリケーションの通信を移す（Application-Aware Routing）。
  - 制約: 測るのはトンネルの区間の値。拠点の LAN や SaaS 側の遅延は含まない。
- 拠点の機器の設定をコントローラから一括で配り、新しい拠点の機器を回線につなぐだけで設定を受け取れる。
  - 制約: コントローラとの制御の接続が切れると、新しい設定やポリシーは配られない（既存のトンネルでの転送は続く。出典なし）。
- 制約: 製品が変わると、用語・設定・確認のコマンドがすべて変わる。

## 3. 使用例（一般的な構成）
- 構成: 本社と拠点 40 か所。各拠点の WAN Edge は、キャリアの閉域網（color `mpls`）とインターネット（color `biz-internet`）の 2 回線を持つ。本社にコントローラ（Manager・Controller・Validator）。
- ポリシー（要点）: 基幹システム（10.0.20.0/24 宛て）は `mpls` を優先し、損失 1%・遅延 150 ms を超えたら `biz-internet` に移す。Microsoft 365 は拠点の `biz-internet` から直接出す。
- 結果: 閉域網の品質が落ちると、基幹システムの通信がインターネット上のトンネルに移る。閉域網の回線が切れても、両方の回線のトンネルが張られているので、経路の再計算を待たずに移る。

## 4. 導入の目的（ないと起きる問題）
- 閉域網だけの網では、SaaS の通信も本社の出口に集まり、本社の回線と FW が混雑する（sec-saas）。
- 拠点ごとに IPsec と経路を手で設定すると（sec-vpn・rt-tunnel）、拠点が数十を超えたとき、設定の変更と誤りの確認に時間がかかる。
- 回線が切れていないが損失の多い状態（品質の劣化）は、ルーティングプロトコルでは検知できず、通信が劣化した回線に残る。

## 5. 動作
- 構成要素（Cisco Catalyst SD-WAN Design Guide）:
  - SD-WAN Manager: 管理プレーン。GUI で設定・監視する。
  - SD-WAN Controller: 制御プレーン。各 WAN Edge と接続し、OMP で経路とポリシーを配る（ルートリフレクタとして動く）。
  - SD-WAN Validator: オーケストレーション。WAN Edge を認証し、NAT の内側の機器どうしがつながれるようにする。
  - WAN Edge: データプレーン。転送・暗号化・QoS を行う。
- OMP（Overlay Management Protocol）: BGP に似た構造で、WAN Edge と Controller の間を DTLS か TLS で結び、プレフィックス・TLOC・暗号鍵・ポリシーを運ぶ。
- TLOC: WAN Edge の回線の端点。システム IP・color・カプセル化（IPsec か GRE）の 3 つで識別する。
- データプレーン: WAN Edge は各回線で他の WAN Edge の TLOC に IPsec のトンネルを張る。既定では全 TLOC に張ろうとし、`restrict` を付けた color は同じ color の TLOC にだけ張る（閉域網で使う）。
- BFD: 各トンネルで常に動き、無効にできない。損失・遅延・ジッタと切断を測る。
- Application-Aware Routing: SLA クラス（損失・遅延・ジッタの閾値）を決め、BFD の測定値が SLA を満たすトンネルにアプリケーションの通信を送る。
- VPN の番号: VPN 0 はトランスポート（回線側）で、制御の接続はここから張る。VPN 512 は管理用でオーバーレイに載らない。サービス VPN（拠点 LAN 側）は 1〜511 を使う。

## 6. 類似技術との違い
- SD-WAN と IPsec VPN（sec-vpn・rt-tunnel）: IPsec VPN は拠点ごとに設定し、経路で回線を選ぶ。SD-WAN はコントローラから配り、アプリケーションと回線の品質で選ぶ。SD-WAN のトンネル自体も IPsec。
- SD-WAN と閉域網（wan-closed）: 閉域網はキャリアのサービス（下回りの回線）。SD-WAN はその上に張るオーバーレイ。閉域網を SD-WAN の 1 本の回線として使う。
- オーバーレイとアンダーレイ: アンダーレイは下回りの回線と、そこでの IP の到達性。オーバーレイはその上のトンネルと、拠点 LAN の経路。
- Application-Aware Routing と PBR（rt-pbr）: PBR は ACL に一致した通信の次ホップを固定する。Application-Aware Routing は回線の測定値で移す。

## 7. 適用箇所と対向で合わせる設定
- 各 WAN Edge で: システム IP、サイト ID、回線ごとの color（全拠点で同じ意味の color を使う）、Validator のアドレス、証明書。
- 回線側の FW・NAT: WAN Edge の間の IPsec（UDP。ポートは製品の文書で確認）と、コントローラへの DTLS / TLS を通す。
- 閉域網の color には `restrict` を付け、インターネットの TLOC にトンネルを張ろうとしないようにする。
- SLA クラスの閾値: アプリケーションの要件（音声なら遅延・ジッタ）から決める。

## 8. 確認方法（Cisco Catalyst SD-WAN の場合）
- Manager の GUI: 拠点ごとの制御の接続、トンネルの状態、アプリケーションの経路。
- WAN Edge の CLI: `show sdwan control connections`（Controller・Validator との接続）、`show sdwan omp routes`（OMP で受け取った経路）、`show sdwan bfd sessions`（トンネルごとの BFD の状態と color）、`show sdwan app-route statistics`（トンネルごとの損失・遅延・ジッタ）（コマンド名は Cisco の文書の命名で、出力は確かめていない。出典なし）。

## 9. 図にする動作
1. SD-WAN とは: 2 本の回線（閉域網・インターネット）の上のトンネルで拠点を結び、アプリケーションごとに回線を選ぶ（拠点ごとの IPsec との比較、2 コマ）。
2. 構成要素: Manager・Controller・Validator と WAN Edge、制御の接続とデータのトンネル。
3. TLOC と color: 回線ごとの端点と、`restrict` で同じ color の間だけトンネルを張る。
4. BFD での測定と Application-Aware Routing: 閉域網の損失が閾値を超え、基幹システムの通信がインターネットのトンネルに移る（前後 2 コマ）。
5. ローカルブレイクアウト: SaaS は拠点のインターネットから直接出る（sec-saas へのつなぎ）。
6. 使用例の構成（3 章の本社・拠点・2 回線・コントローラ）。

## 10. よくある誤り
- 拠点ごとに color の付け方が違い、トンネルが張られない組み合わせが出る。
- 閉域網の color に `restrict` を付けず、閉域網からインターネットの TLOC へのトンネルを張ろうとして失敗し続ける。
- 回線側の FW でコントローラへの通信やトンネルの UDP を許可しておらず、制御の接続が張れない。
- SLA の閾値をアプリケーションの要件から決めず、回線の切り替わりが頻繁に起きる（出典なし）。
- SD-WAN にすれば拠点 LAN や SaaS 側の遅延も改善すると思い込む。

## 11. 出典
- MEF 70.2 SD-WAN Service Attributes and Service Framework（6 章 UCS の上のオーバーレイ、Application Flow とポリシーで転送、6.2 節 IP パケット、7.8 節 SD-WAN Edge、7.10 節 Tunnel Virtual Connection、7.11 節 ポリシーで UCS を選ぶ）
- Cisco Catalyst SD-WAN Design Guide（構成要素と役割、OMP、TLOC、IPsec のトンネル、BFD、restrict、color、Application-Aware Routing、VPN 0・512・1〜511）
- 出典なし（一般的な構成として書いたもの）: 使用例の値と SLA の閾値、コントローラとの接続が切れたときの転送の扱い、CLI の確認のコマンドの出力、SLA の閾値の決め方の誤り。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーのサブ「WAN の応用」の空の節）。IPsec VPN は sec-vpn、トンネルは rt-tunnel、閉域網は wan-closed、SaaS の出口は sec-saas にある。
- 抜け: 全部（新規）。
