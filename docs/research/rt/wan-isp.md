# wan-isp: インターネット回線と ISP 接続の種類（PPPoE・IPoE・固定 IP）

## 1. 定義・規格
企業の拠点がインターネットにつなぐときの、アクセス回線（日本では NTT 東西のフレッツ光が多い）の上で ISP と接続する方式。主に次の 2 つ。
- PPPoE: Ethernet の上で PPP のセッションを張り、ISP の認証（ユーザー名・パスワード）を受けてアドレスをもらう方式（RFC 2516）。フレッツでは IPv4 の接続に使う（NTT 東日本「IP 通信網サービスのインタフェース」第三分冊）。
- IPoE: PPP を使わず、IPv6 のネットワークに直接つなぐ方式。IPv4 は IPv6 の中に入れて運ぶ（DS-Lite: RFC 6333、MAP-E: RFC 7597）。
固定 IP は、ISP が契約者に決まった IPv4 アドレス（1 個、または /29 などのブロック）を割り当てるサービスで、PPPoE で提供されることが多い。

## 2. できること・制約
- PPPoE: ISP のユーザー名・パスワードで認証し、ISP の IPv4 アドレスを受け取る。固定 IP の契約なら毎回同じアドレス。
  - 制約: PPPoE と PPP のヘッダで 8 バイト使うので、MTU は 1492 以下（RFC 2516）。フレッツの IPv4 通信の MTU は 1454 バイト（NTT 東日本 インタフェース資料）。網側の PPPoE の設備が混雑する時間帯に速度が落ちることがある。
- IPoE（IPv6）: PPPoE の設備を通らないので、PPPoE の混雑の影響を受けない。フレッツの IPoE の IPv6 の MTU は 1500 バイト。
  - 制約: IPv4 は DS-Lite・MAP-E のトンネルで運ぶ。DS-Lite は IPv4 の NAT を事業者側（AFTR）で行い、MAP-E は 1 つの IPv4 アドレスを複数の契約者でポート番号の範囲を分けて共有する。外から自社の機器へ IPv4 で接続を始めることはできない（ポート開放・公開サーバに使えない）。
- 固定 IP: 外から自社の VPN ルータ・公開サーバに IPv4 で接続できる。
  - 制約: 契約が別（費用がかかる）。PPPoE の制約（MTU・混雑）はそのまま。

## 3. 使用例（一般的な構成）
- 構成: 拠点ルータ BR-R12 の Gi0/0/0 を ONU（またはホームゲートウェイ）につなぎ、固定 IP 1 個の ISP 契約で PPPoE 接続する。割り当ては 203.0.113.12/32。拠点の LAN は 10.12.0.0/24。
- 設定（BR-R12、Cisco IOS XE の場合の要点）:
  ```
  interface GigabitEthernet0/0/0
   no ip address
   pppoe enable group global
   pppoe-client dial-pool-number 1
  interface Dialer1
   ip address negotiated
   ip mtu 1454
   ip tcp adjust-mss 1414
   encapsulation ppp
   dialer pool 1
   ppp chap hostname user@isp.example.jp
   ppp chap password ********
   ip nat outside
  ip route 0.0.0.0 0.0.0.0 Dialer1
  ```
- 結果: `show pppoe session` に UP のセッション、`show ip interface brief` の Dialer1 に 203.0.113.12。拠点の PC から NAT（sec-nat）を通ってインターネットに出る。

## 4. 導入の目的（ないと起きる問題）
- 方式を知らないと、拠点の VPN の設計で「IPoE の IPv4（DS-Lite・MAP-E）で外から VPN を受ける」構成を選び、接続できない。
- PPPoE の MTU を考えないと、ping は通るのに大きいパケットの通信（Web の一部、ファイル転送）だけが止まる（ip-mtu）。
- 回線と ISP が別の契約だと知らないと、障害時に連絡先を誤る（回線は NTT 東西、ISP は ISP 事業者）。

## 5. 動作
- PPPoE の手順（RFC 2516）:
  1. Discovery: 端末（ルータ）が PADI をブロードキャスト → 網側の装置（AC）が PADO → 端末が PADR → AC が PADS でセッション ID を通知。Discovery のフレームの EtherType は 0x8863。
  2. Session: EtherType 0x8864 で PPP を運ぶ。LCP で MRU などを決め、CHAP か PAP で ISP の認証を受け、IPCP で IPv4 アドレス（と DNS）を受け取る。
  3. 切断: どちらかが PADT を送る。
- PPPoE のヘッダは 6 バイト、PPP のプロトコル ID が 2 バイト。MRU は 1492 を超えてネゴシエーションしてはならない（RFC 2516）。
- フレッツのセッション数（NTT 東日本 インタフェース資料）: フレッツ 光ネクストは基本 2 セッション、ビジネスタイプで最大 20。フレッツ 光クロスは最大 2。
- DS-Lite（RFC 6333）: 自社側の機器（B4）が IPv4 のパケットを IPv6 に入れて事業者の AFTR に送る。AFTR がトンネルを終端し、IPv4 の NAT（NAT44）を行う。IPv6 のヘッダ 40 バイト分 MTU が減る。
- MAP-E（RFC 7597）: 自社側の機器（CE）が、割り当てられたポート番号の範囲（PSID で決まる）の中で NAPT を行い、IPv4 を IPv6 に入れて BR に送る。1 つの IPv4 アドレスを複数の CE で共有する。

## 6. 類似技術との違い
- 回線と ISP: アクセス回線（フレッツ光）は物理的な接続とフレッツ網、ISP はインターネットへの接続とアドレス。契約も障害の連絡先も別。
- PPPoE と IPoE: PPPoE は PPP のセッションと認証があり、IPv4 を直接使える。IPoE は IPv6 で、IPv4 はトンネルで運ぶ。
- 固定 IP と動的 IP: 動的は接続のたびにアドレスが変わることがある。外から接続を受ける用途（VPN の受け側、公開サーバ）には固定 IP を使う。
- DS-Lite と MAP-E: DS-Lite は NAT を事業者側で行う。MAP-E は自社側の機器でポートの範囲を限った NAT を行う。
- インターネット回線と閉域網: インターネットは不特定の相手とつながる。閉域網（wan-closed）は契約した拠点どうしだけがつながる。

## 7. 適用箇所と対向で合わせる設定
- PPPoE: ISP から通知されたユーザー名・パスワード（認証方式は CHAP か PAP）。
- MTU・MSS: Dialer の `ip mtu` をフレッツの値（1454）以下に、TCP の MSS を MTU − 40 以下にする（ip-mtu）。
- NAT: 内側の LAN と Dialer を inside / outside にする（sec-nat）。
- IPoE: 事業者の方式（DS-Lite・MAP-E）に対応したルータか、事業者が提供する装置を使う。

## 8. 確認方法
- `show pppoe session`（セッションの状態 UP、セッション ID、使っている IF）。
- `show ip interface brief`（Dialer1 のアドレスと up/up）。
- `show interfaces Dialer1`（MTU、BW、入出力のレート）。
- PPPoE が上がらないとき: `debug ppp negotiation`・`debug ppp authentication`（LCP・認証の失敗）。PADI を送っても PADO が返らないときは、Discovery の段で止まっている（Cisco の文書の例は、PPPoE を有効にした IF の設定漏れで `padi timer expired`）。
- IPoE: ルータの IPv6 のアドレス・経路と、トンネルの状態（機種ごとのコマンド）。

## 9. 図にする動作
1. 回線と ISP の関係: 拠点ルータ → ONU → フレッツ網 → ISP → インターネット。
2. PPPoE の Discovery（PADI → PADO → PADR → PADS）と、Session で PPP の認証・IPCP。
3. PPPoE のヘッダで MTU が 1500 から減る（6 + 2 バイト、フレッツは 1454）。
4. IPoE（DS-Lite）: IPv4 を IPv6 に入れて AFTR へ、AFTR で NAT。
5. IPoE（MAP-E）: 自社のルータがポートの範囲を限って NAT し、BR へ。
6. 固定 IP と IPoE の IPv4: 外から VPN の接続を受けられるか（2 コマ）。
7. 使用例の構成（3 章の BR-R12 と固定 IP）。

## 10. よくある誤り
- 拠点間 VPN の受け側を、IPoE の IPv4（DS-Lite・MAP-E）の回線にして接続できない。
- Dialer の MTU・MSS を設定せず、一部の Web サイトやファイル転送だけ止まる。
- ISP の認証情報を誤り、`debug ppp authentication` を見ずに回線の障害として連絡する。
- 回線の障害を ISP に、ISP の障害を回線事業者に連絡する。

## 11. 出典
- RFC 2516 A Method for Transmitting PPP Over Ethernet (PPPoE)（PADI・PADO・PADR・PADS・PADT、EtherType 0x8863 / 0x8864、ヘッダ 6 + 2 バイト、MRU 1492）
- NTT 東日本「IP 通信網サービスのインタフェース」第三分冊 第 46 版（PPPoE は RFC 2516 に従う、IPv4 の MTU 1454、IPoE の IPv6 の MTU 1500、PAP / CHAP、PPPoE のセッション数）
- RFC 6333 Dual-Stack Lite（B4・AFTR、AFTR で NAT44、IPv6 ヘッダ 40 バイト分の MTU）
- RFC 7597 Mapping of Address and Port with Encapsulation (MAP-E)（ポートの範囲を限った NAPT、PSID、BR）
- Cisco: DSL Point to Point Protocol over Ethernet（Document ID 200590。`pppoe-client dial-pool-number`、Dialer、`ppp chap`、`ip tcp adjust-mss`、`show pppoe session`、debug）
- 出典なし（一般的な構成として書いたもの）: 使用例の値、「回線と ISP は別の契約」という運用上の整理、固定 IP サービスの一般的な提供形態。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 2-7 の空の節）。NAT は sec-nat、PMTUD は base-model にある。
- 抜け: 全部（新規）。
