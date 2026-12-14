# NW Hands-on Lab（ネットワーク実務ハンズオン学習ポータル）

<p align="center">
  <a href="https://thinas1115.github.io/nw-hands-on-lab/"><b>▶ ブラウザで開く（GitHub Pages 版）</b></a><br>
  <code>https://thinas1115.github.io/nw-hands-on-lab/</code><br>
  インストール・登録・ログイン不要。開いたらすぐ課題を始められます。
</p>

実務に近い「設計」「試験」「トラブルシュート」「作業（構築・変更・交換）」の課題を、ブラウザ内の CLI シミュレータで解く学習ポータルです。実機・仮想ルータ・サーバは要りません。

![トップ画面: 全体の進み具合と続きの課題、ステージごとの課題カード](docs/img/home.png)

- 課題 89 本（9 ステージ）。Lv1: 15 / Lv2: 30 / Lv3: 29 / Lv4: 15、トラブルシュート 49 / 設計 22 / 試験 11 / 作業 7
- 計算ドリル 7 種、NW エンジニアのスキルマップ 10 分野 58 項目、部品の図解

## 課題を解く

### 状況と構成図を読み、CLI で調べて直す
左に状況と構成図、右に IOS 風の CLI があります。機器のタブを切り替えてログインし、`show` コマンドで調べ、`conf t` から設定を直します。省略形、Tab 補完、`| include` も使えます。

![課題画面: 左に状況と構成図、右の CLI で show vlan brief と show interfaces trunk を実行したところ](docs/img/lab-cli.png)

構成図は物理構成と論理構成（VLAN / サブネット）をタブで切り替えられ、⤢ で拡大できます。

### 設問に答える
回答形式は選択・複数選択・入力・修正（CLI）に加え、表に記入（自動採点）、並べ替え、記述（観点の自動判定＋模範解答）があります。下は設計課題で表に記入する例です。

![設計課題の設問: VLAN ID、ポート範囲、description を表に記入して採点する](docs/img/tasks.png)

### 解説で原理と現場の手順を確認する
課題を終えると解説が開きます。全課題で「なぜそうなるか（課題の数値で説明）/ 設問ごとの正誤の理由 / 現場の手順 / よくある誤り / 関連コマンド・RFC」の 5 部構成です。

![解説: なぜそうなるか、設問ごとの解説](docs/img/debrief.png)

### 測定ツールとパケットキャプチャ
iperf3、トラフィックジェネレータ（tgen、RFC 2544）、Wireshark 風のキャプチャ（表示フィルタ・詳細ツリー）を使う課題があります。

![パケットキャプチャ: OSPF Hello の一覧と詳細ツリーで Hello Interval を確認したところ](docs/img/capture.png)

## 計算ドリル
サブネット、必要ホスト数、ワイルドカード、集約、最長一致、ACL 評価、光の損失と受信パワーの 7 種をランダムに出題します。答え合わせのあと、出題された数値を使った計算手順と暗算向けの別解を表示します。

<table>
  <tr>
    <td width="50%"><img src="docs/img/drills.png" alt="計算ドリルの一覧"></td>
    <td width="50%"><img src="docs/img/drill.png" alt="サブネット計算の答え合わせ: 計算手順と別解"></td>
  </tr>
</table>

## スキルマップ
NW エンジニアのスキルを 10 分野 58 項目に整理し、各課題・ドリルを対応付けています。Lv ごとの到達度（そのスキルに対応する Lv1〜k の課題を全部終えると Lv k 習得）と、次にやるとよい 1 課題を表示します。

![スキルマップ: Lv1〜4 の習得数、次の 1 課題、分野ごとの項目](docs/img/skills.png)

レベルは「その課題を自力で解ける人の現場での立場」の目安です。

| Lv | 立場 | 実務年数の目安 |
|---|---|---|
| Lv1 | 運用・保守担当 | 0〜1 年 |
| Lv2 | 構築担当 | 1〜3 年 |
| Lv3 | 設計・試験担当 | 3〜5 年 |
| Lv4 | リード・アーキテクト | 5 年〜 |

## 部品の図解
光モジュール（SFP / QSFP）の実物写真と見分け方、ポートに挿したところ、LC / SC / MPO、SMF / MMF、UTP カテゴリ、ポートのランプ、光の TX / RX、受信パワーの読み方をまとめています。物理層の課題の本文からも開けます。

![部品の図解: 光モジュールの実物写真](docs/img/parts.jpg)

写真は Wikimedia Commons の CC BY-SA 3.0 / 4.0 の写真を縮小して `img/parts/` に置いています（作者・ライセンス・出典は図の下と `img/parts/CREDITS.md` に記載）。図は SVG で自作しています。

## 進捗の保存
- 進捗（課題の完了・設問の回答、ドリルの正答数）は**ブラウザの localStorage** に保存されます。サーバには送られません。
- 保存はブラウザ・端末ごとです。別の PC やスマホ、別のブラウザとは共有されません。アカウントの仕組みはないので、同じ URL を開いた人同士で進捗が混ざることもありません。
- GitHub Pages 版と、手元で `index.html` を直接開いた場合は別々に保存されます。
- ブラウザのサイトデータ（Cookie とサイトデータ）を消すと進捗も消えます。シークレットウィンドウではウィンドウを閉じると消えます。
- トップ画面の「進捗をすべてリセット」、各課題の「この課題の進捗をリセット」で消せます。

## 手元で動かす
`git clone` して `index.html` をブラウザ（Chrome / Edge / Firefox / Safari）で開くだけです。ビルドやサーバは要りません。

## 開発者向け

### ファイル
- `js/cli.js` CLI シミュレータ（IOS 風、省略形・Tab 補完・| include 等）
- `js/acl.js` 拡張 ACL のパーサ/評価器（ACL 課題の採点・ドリル）
- `js/nettools.js` iperf3 / tgen / パケットキャプチャ
- `js/app.js` 画面・進捗管理 / `js/drills.js` ドリル / `js/figures.js` 部品の図解
- `js/registry.js` ステージ・レベル定義（`NW.levels`）
- `js/skillmap.js` スキルマップ定義と課題・ドリルの対応表
- `content/*.js` 課題データ（`NW.addLabs([...])` で追加）、`content/zz-debrief-NN.js` 解説
- `topologies/*.yaml` 構成図ソース（nwdsl）／ `tools/build_topologies.py` 生成スクリプト
- `docs/img/` この README のスクリーンショット

### 構成図の再生成（任意）
構成図は [nwdsl](https://github.com/thinas1115/nwdsl) で描き、`content/topologies.js` に SVG を生成済みなので、閲覧には nwdsl は不要です。`topologies/*.yaml` を編集したときだけ次を実行します。

```
pip install -e ../nwdsl   # nwdsl の clone 先
python tools/build_topologies.py
```

構成図の書き方の決まり:
- 物理図: ケーブルに `speed` / `media`（例 1G UTP Cat6）とポート名だけを書き、VLAN やトランクなど論理情報は書かない。範囲を絞った図は `views[].note` で「※ ○○のみ記載」と明記する。IP 電話と PC は別ノードで SW → 電話 → PC の順につなぐ。
- 論理図: `layers: [logical]`、`show_l3: all` で VLAN/サブネットのセグメントに端末をぶら下げる（物理ケーブルと混在させない）。
- LAG は `links[].lag: Po1` をメンバーごとに付ける（メンバーを個別に描き、楕円と Po 番号でまとめる）。無線は `type: wireless`。

### 変更の進め方
- 変更は Issue を立て、Issue に紐づくブランチ・PR で行います。
- 画面や課題文、構成図など見た目・表現が変わる PR は、変更した表現ごとに変更前後の比較画像（左: main、右: PR）を PR 説明に貼ります。
