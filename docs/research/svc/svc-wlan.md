# svc-wlan: 無線 LAN

## 1. 定義・規格
無線 LAN は、IEEE 802.11 で規定された電波による LAN で、端末（STA）がアクセスポイント（AP）に接続し、AP が有線 LAN へフレームを中継する。規格は IEEE 802.11-2020 と各拡張（Wi-Fi 4 = 802.11n、Wi-Fi 5 = 802.11ac、Wi-Fi 6/6E = 802.11ax、Wi-Fi 7 = 802.11be）。暗号化・認証は WPA2（802.11i、CCMP）・WPA3（SAE）。

## 2. できること・制約
- ケーブルなしで端末をつなぎ、AP 間を移動しても通信を続ける（ローミング）。
  - 制約: 同じチャネルの端末・AP は電波を交互に使う（CSMA/CA）ので、1 台の AP の実効スループットはリンク速度の半分程度以下で、台数で分け合う。
- 2.4 GHz・5 GHz・6 GHz の周波数帯を使い分ける。
  - 制約: 2.4 GHz で重ならないチャネルは 1・6・11 の 3 つだけ。5 GHz の一部（W53・W56）は気象レーダーを検知すると DFS でチャネルを変える。
- WLC（無線 LAN コントローラ）で多数の AP の設定・チャネル・出力を集中管理する。
  - 制約: AP と WLC の間の通信（CAPWAP）が切れると、構成によっては AP が端末を受け付けなくなる。

## 3. 使用例（一般的な構成）
- 構成: オフィスのフロアに AP を 6 台、WLC 1 台。SSID「CORP」（WPA2/WPA3-Enterprise、802.1X、VLAN 10）と「GUEST」（WPA2-Personal、VLAN 99）。5 GHz を主に使い、チャネル 36・40・44・48・149・153 に割り当てる。
- 結果: 端末は CORP に 802.1X で接続し VLAN 10 に入る。隣り合う AP は別のチャネルなので互いに干渉しにくい。端末が席を移動すると、電波の強い AP に再接続（ローミング）する。

## 4. 導入の目的（ないと起きる問題）
- ノート PC・スマートフォンが席や会議室を移動するたびにケーブルを挿し直す必要がある。
- AP を置いても、チャネル・出力の設計をしないと、AP 同士が同じチャネルで干渉し、「つながるが遅い」状態になる。

## 5. 動作
- 接続の手順: AP が Beacon（SSID・対応速度・暗号方式）を約 100 ms ごとに送る → 端末が Probe Request / Response で AP を探す → 認証（Open System）→ アソシエーション → 802.1X / PSK による鍵の確立（4-way ハンドシェイク）→ データ。
- 4-way ハンドシェイク: PMK（802.1X で得た鍵か、PSK から作る鍵）から、端末と AP がフレームの暗号化に使う PTK を作る。グループ宛て用は GTK。
- CSMA/CA: 送信前にチャネルが空いているかを確かめ、ランダムな待ち時間（バックオフ）の後に送る。ユニキャストのフレームは ACK を受けて成功とする。
- ローミング: 端末が今の AP の信号（RSSI）が下がったと判断して、別の AP に再アソシエーションする。判断は端末側が行う。802.11r（高速ローミング）で鍵の確立を短縮する。
- WLC 構成: AP は CAPWAP（UDP 5246/5247）で WLC とトンネルを張り、設定を受け取る。端末のデータは WLC まで運ぶ（セントラル）か、AP から直接スイッチへ出す（ローカル）。
- 一次切り分けで見る、端末が通信できるまでの段（Cisco「Understand Traffic Flow in Foreign Anchor Mobility」の 9800 のデバッグに出る状態遷移）: S_CO_ASSOCIATING（アソシエーション）→ S_CO_L2_AUTH_IN_PROGRESS（802.1X / PSK の認証）→ S_CO_IP_LEARN_IN_PROGRESS（端末の IP の学習、DHCP）→ S_CO_RUN（通信できる）。どの段で止まっているかで、電波・SSID の問題（アソシエーションまで行かない）、認証の問題（L2 認証で止まる）、DHCP・VLAN の問題（IP の学習で止まる）に分ける。
- SSID はネットワークの名前で、複数の AP が同じ SSID を出せる。BSSID は AP の無線ごと・SSID ごとの識別子（MAC アドレスと同じ形）。

## 6. 類似技術との違い
- SSID と BSSID: SSID はネットワークの名前、BSSID は AP の無線 IF（周波数帯ごと）の MAC アドレス。
- 2.4 GHz と 5 GHz と 6 GHz: 届く距離（2.4 GHz が長い）、チャネルの数（5・6 GHz が多い）、干渉源（2.4 GHz は電子レンジ・Bluetooth）。
- WPA2-Personal（PSK）と WPA2/WPA3-Enterprise（802.1X）: 共通のパスフレーズか、ユーザーごとの認証か。
- 自律型 AP とコントローラ型: AP ごとに設定するか、WLC で集中管理するか。

## 7. 適用箇所と対向で合わせる設定
- AP の接続先スイッチのポート: AP がローカルで VLAN を出す構成ならトランク（SSID の VLAN を許可）、セントラルならアクセスポート。PoE の給電能力。
- 端末と AP で暗号方式（WPA2・WPA3）と認証方式を合わせる。古い端末が WPA3 に対応しないことがある。
- 隣り合う AP のチャネルを別にする。出力を上げすぎず、端末側の送信出力と釣り合う範囲にする。

## 8. 確認方法
- WLC（Cisco 9800）: `show ap summary`（AP の名前・モデル・IP・状態）、`show wireless client summary`（MAC・AP・WLAN・状態・プロトコル）、`show ap dot11 5ghz summary`（チャネル・出力）。
- 端末: Windows `netsh wlan show interfaces`（SSID、BSSID、無線の種類、チャネル、受信速度・送信速度、シグナル %）。
- サイトサーベイ・Wi-Fi アナライザで、場所ごとの RSSI（−67 dBm 以上を目安）とチャネルの重なり。
- 一次切り分け: 端末の利用者に SSID・場所（どの AP の近く）・時刻を聞き、WLC で端末の MAC を引いて状態（Run か、IP の学習・認証で止まっているか）、接続先の AP、RSSI を見る。端末の ipconfig で 169.254.x.x なら IP の学習（DHCP）で止まっている（ip-addr）。

## 9. 図にする動作
1. 無線 LAN とは: 端末が電波で AP に接続し、AP が有線 LAN に中継する。
2. 2.4 GHz のチャネルの重なり（1・6・11 だけが重ならない）。
3. AP の配置とチャネルの割り当て（隣り合う AP を別チャネルに）。
4. 接続の手順（Beacon → Probe → 認証 → アソシエーション → 4-way ハンドシェイク）。
5. ローミング: 端末が移動し、RSSI の強い AP に再接続する。
6. 一次切り分け: 端末が通信できるまでの段（アソシエーション → 認証 → IP の学習 → Run）と、どの段で止まったかで疑う箇所。
7. 使用例の構成（3 章の機器・SSID・VLAN・チャネル）。
8. 2 台の AP が同じ SSID と別々の BSSID を出し、端末が移動する。

## 10. よくある誤り
- 2.4 GHz で 1・6・11 以外のチャネルを使い、隣のチャネルと重なって干渉する。
- AP の出力を最大にし、端末からの電波が AP に届かない（片方向だけ届く）。
- AP の接続ポートのトランクで SSID の VLAN を許可していない。
- 5 GHz の DFS チャネルで、レーダー検知のたびに通信が止まる。
- 「無線がつながらない」の一報で、SSID・場所・端末を聞かずに AP の再起動から始める。

## 11. 出典
- IEEE 802.11-2020 Wireless LAN Medium Access Control (MAC) and Physical Layer (PHY) Specifications
- Wi-Fi Alliance: WPA3 Specification
- Cisco Catalyst 9800 Series Wireless Controller Software Configuration Guide
- 総務省 電波法関係の無線 LAN の周波数帯（5.2/5.3/5.6 GHz 帯の DFS）
- Cisco: Understand Traffic Flow in Foreign Anchor Mobility（Catalyst 9800、デバッグに出る端末の状態遷移 S_CO_ASSOCIATING → S_CO_L2_AUTH_IN_PROGRESS → S_CO_IP_LEARN_IN_PROGRESS → S_CO_RUN）
- Cisco Enterprise Mobility 3.0 Design Guide（WLC と AP の役割、SSID と VLAN の対応、BSSID）

## 12. 教材の今の節と抜け
- 今: 基本[2.4GHz 帯のチャネル / AP の配置とチャネル / WLC とローミング]、仕組み[接続の手順 / 鍵の種類]、設計[設計で決めること]
- 抜け: 「無線 LAN とは」の図、ローミングの前後、netsh wlan show interfaces の読む位置。
- スキルツリー 1-11（無線 LAN の基本）・1-13（無線の一次切り分け）の段として、一次切り分けの節がない。
