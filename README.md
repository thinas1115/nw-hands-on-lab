# NW Hands-on Lab（ネットワーク実務ハンズオン学習ポータル）

実務に即した「設計」「試験」「トラブルシュート」「作業（構築・変更・交換）」の課題を、ブラウザ内の CLI シミュレータで解く学習ポータルです。
実機・仮想ルータ・サーバ・インストール・ネット接続は一切不要です。

## 起動方法
`index.html` をブラウザ（Chrome / Edge / Firefox / Safari）で開くだけです（ダブルクリックで OK）。
進捗はブラウザの localStorage に保存されます。

## 構成
- 課題 89 本（9 ステージ、Lv1: 15 / Lv2: 30 / Lv3: 29 / Lv4: 15、トラブルシュート 49 / 設計 22 / 試験 11 / 作業 7）
- 部品の図解（#/parts）: 光モジュールの実物写真、SFP / QSFP の形と見分け方、スイッチのポートに挿したところ、LC / SC / MPO、SMF / MMF、UTP カテゴリ、ポートのランプ、光の TX / RX、受信パワーの読み方。物理層の課題の本文からも開ける
  - 図は SVG を自作。写真は Wikimedia Commons の CC BY-SA 3.0 / 4.0 の写真を縮小して `img/parts/` に置いている（作者・ライセンス・出典は図の下と `img/parts/CREDITS.md` に記載）。写真の利用条件は各ライセンスに従う
- 解説は全課題で「なぜそうなるか（課題の数値で計算）/ 設問ごとの正誤の理由 / 現場の手順 / よくある誤り / 関連コマンド・RFC」の 5 部構成（content/zz-debrief-NN.js）
  - Stage 1 L2/IP（VLAN、トランク、GW/ARP、デュプレックス）
  - Stage 2 STP/LAG（ルート設計、ルート奪取障害、LACP suspended）
  - Stage 3 ルーティング（戻り経路、フローティングスタティック、OSPF MTU/passive、エリア設計）
  - Stage 4 BGP（iBGP update-source、next-hop-self、マルチホーミング設計）
  - Stage 5 セキュリティ/サービス（ACL 順序、ACL 設計の自動試験、NAT、DHCP リレー、DNS キャッシュ）
  - NAT（Stage 5）: ポートフォワードと NAT / ACL の処理順（原因 2 つ）、ヘアピン、VPN の NAT 除外、PAT ポート枯渇、SIP ALG（キャプチャ）、重複アドレスの接続設計
  - 物理層（Stage 1）: モジュール取り付け後のチェック、光リンクが上がらない原因の見分け方（TX/RX 逆・波長違い・片側断）、コネクタの汚れ（現地作業員へはチャット端末 ONSITE で依頼）
  - Stage 6 冗長化・試験・運用（HSRP トラッキング、切替試験計画、手順書レビュー、複合障害）
  - Stage 7 試験設計（試験観点の網羅性、非機能要件: 性能・可用性・運用保守/セキュリティ、要件からの試験計画とトレーサビリティ）
  - Stage 8 ネットワーク設計（フロア VLAN と description・拠点 IP 計画・WAN 帯域/回線選定・監視・FW ゾーン・コア冗長・要件からの基本設計・移行・BFD・IPv6）
  - Stage 9 性能測定・パケット解析（iperf3 受け入れ試験、ARP で IP 重複、OSPF Hello、PMTU ブラックホール、RFC 2544）
  - Stage 1〜6 にも追加（MAC からポート特定、Port Security、IPv6 RA、ループ、LAG ハッシュ、スタック/MC-LAG、traceroute、参照帯域、再配布、PBR、VRF、L3VPN 移行、DHCP オプション、802.1X、IPsec、QoS、無線、LB、NTP、事後確認、HSRP preempt、archive、SSH 化、Ansible）
- 計算ドリル 7 種（ランダム出題）: サブネット、必要ホスト数、ワイルドカード、集約、最長一致、ACL 評価、光の損失と受信パワーの判定。答え合わせ後に、出題された数値を使った計算手順（式・2 進表記・判断理由）を表示します。
- レベル定義: 各課題の Lv1〜4 は「その課題を自力で解ける人の現場での立場」の目安です（Lv1 運用・保守担当 0〜1年 / Lv2 構築担当 1〜3年 / Lv3 設計・試験担当 3〜5年 / Lv4 リード・アーキテクト 5年〜）。定義は `js/registry.js` の `NW.levels`、表示は「使い方」タブ。

- スキルマップ（ヘッダの「スキルマップ」タブ）: NW エンジニアのスキル 10 分野 58 項目。各課題・ドリルを対応付け、演習済み／着手中／未着手／教材なしを色分け表示します。課題ページのタグから該当スキルへ飛べます。
- 測定・解析ツール: iperf3、トラフィックジェネレータ（tgen、RFC 2544）、Wireshark 風キャプチャ（表示フィルタ・詳細ツリー）。`js/nettools.js`。
- 回答形式: 選択・複数選択・入力・修正（CLI）に加え、表に記入（自動採点）、並べ替え、記述（観点の自動判定＋模範解答）。
- ロードマップの絞り込み（Lv・種別・進捗）、計算ドリルの別解（暗算向け）。
- 構成図: 52 課題に nwdsl で描いた SVG 構成図（物理／論理／経路のタブ、⤢拡大、nwdsl ソース表示）。

## 構成図の再生成（任意）
構成図は `content/topologies.js` に生成済みなので、普段は不要です。`topologies/*.yaml`（nwdsl 形式）を編集したときだけ、nwdsl をインストールした Python で次を実行します。

```
pip install -e ../nwdsl   # nwdsl の clone 先
python tools/build_topologies.py
```

冗長ペアの横並び、`links[].status: down` の ✕ 表示、`role: client` などは nwdsl 側に追加した機能を使っています（[thinas1115/nwdsl](https://github.com/thinas1115/nwdsl) の main に取り込み済み）。nwdsl は `git clone` して `pip install -e <clone先>` で入れます。

構成図の書き方の決まり:
- 物理図: ケーブルに `speed` / `media`（例 1G UTP Cat6）とポート名だけを書き、VLAN やトランクなど論理情報は書かない。範囲を絞った図は `views[].note` で「※ ○○のみ記載」と明記する。IP 電話と PC は別ノードで SW → 電話 → PC の順につなぐ。
- 論理図: `layers: [logical]`、`show_l3: all` で VLAN/サブネットのセグメントに端末をぶら下げる（物理ケーブルと混在させない）。
- LAG は `links[].lag: Po1` をメンバーごとに付ける（メンバーを個別に描き、楕円と Po 番号でまとめる）。無線は `type: wireless`。

## ファイル
- `js/cli.js` CLI シミュレータ（IOS 風、省略形・Tab 補完・| include 等）
- `js/acl.js` 拡張 ACL のパーサ/評価器（ACL 課題の採点・ドリル）
- `js/app.js` 画面・進捗管理 / `js/drills.js` ドリル
- `content/*.js` 課題データ（`NW.addLabs([...])` で追加できます）
- `js/skillmap.js` スキルマップ定義と課題・ドリルの対応表
- `topologies/*.yaml` 構成図ソース（nwdsl）／ `tools/build_topologies.py` 生成スクリプト

## 変更の進め方
- 変更は Issue を立て、Issue に紐づくブランチ・PR で行います。
- 画面や課題文、構成図など見た目・表現が変わる PR は、変更した表現ごとに変更前後の比較画像（左: main、右: PR）を PR 説明に貼ります。
