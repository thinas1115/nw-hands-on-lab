# NW Hands-on Lab（ネットワーク実務ハンズオン学習ポータル）

<p align="center">
  <a href="https://thinas1115.github.io/nw-hands-on-lab/"><b>▶ ブラウザで開く（GitHub Pages 版）</b></a><br>
  <code>https://thinas1115.github.io/nw-hands-on-lab/</code><br>
  インストール・登録・ログイン不要。開いたらすぐ課題を始められます。
</p>

ネットワークの現場で起きる場面（「つながらない」の問い合わせ、拠点の構築、切替試験の計画、障害の対応指揮など）を課題にして、ブラウザの中の IOS 風 CLI で手を動かして練習する学習ポータルです。実機・仮想ルータ・サーバは要りません。

![トップページ: 左に説明と数字、右に課題の問い合わせ文と、その課題の CLI で show interfaces status を実行したところ](docs/img/top.png)

## こんな人向け
- ネットワークの仕事を始めたばかりで、`show` の出力の読み方や切り分けの順番を身につけたい
- 構築・設計・試験を任されるようになり、根拠を持って設定値や試験項目を決められるようになりたい
- 実機や検証環境がなくても、手を動かして練習したい

課題は Lv1〜Lv3 の 95 本。Lv1 は実機を触ったことがない人でも、部品の見た目や図解から入れるようにしています。

## 始め方
1. 上の「ブラウザで開く」からサイトを開きます。
2. 最初の画面の右側に、実際の課題の CLI があります。下のコマンドのボタンを押すと、スイッチの出力が返ってきます。まずは雰囲気をつかんでください。
3. 「最初の課題から始める」を押すと、Lv1 の課題が開きます。あとは課題を順に進めるだけです。
4. 次に来たときは、画面の一番上の「続きから」で前回の続きに戻れます。

どの課題から始めるか迷ったら、上のメニューの「スキルツリー」で推奨の学ぶ順を見てください。「ロードマップ」では全課題を、Lv・種別（作業・トラブルシュート・設計・試験）で絞り込めます。

## できること
- **課題**: 問い合わせや作業依頼を受けて、構成図を読み、CLI で調べ、設定を直して確認します。終わると解説が読めます。
- **教材**: VLAN、OSPF、NAT など 58 のスキルを、図を中心に説明しています（下で紹介します）。
- **計算ドリル**: サブネットやワイルドカードなどの計算を、数値を変えて何度でも練習できます。
- **スキルマップ**: どのスキルがどこまで身についたか、次に何をやるとよいかが分かります。
- **部品の図解**: 光モジュールやコネクタなど、現場で触る部品の見た目と見分け方です。

## 図で学べる教材
VLAN、STP、OSPF、BGP、NAT、DHCP など 58 のスキルすべてに、図を中心にした教材ページがあります（図は全部で 192 枚）。文章を読み込む前に、まず図で「何が起きているか」をつかめるようにしています。

<table>
  <tr>
    <td width="33%"><a href="https://thinas1115.github.io/nw-hands-on-lab/#/learn/l2-trunk"><img src="docs/img/learn/l2-trunk.png" alt="トランクと 802.1Q タグ"></a><br><sub>トランクと 802.1Q タグ</sub></td>
    <td width="33%"><a href="https://thinas1115.github.io/nw-hands-on-lab/#/learn/l2-stp"><img src="docs/img/learn/l2-stp.png" alt="STP がないとどうなるか"></a><br><sub>STP がないとどうなるか</sub></td>
    <td width="33%"><a href="https://thinas1115.github.io/nw-hands-on-lab/#/learn/rt-ospf-adj"><img src="docs/img/learn/rt-ospf-adj.png" alt="OSPF 隣接の状態遷移と、止まる場所ごとの原因"></a><br><sub>OSPF 隣接の状態遷移と、止まる場所ごとの原因</sub></td>
  </tr>
  <tr>
    <td width="33%"><a href="https://thinas1115.github.io/nw-hands-on-lab/#/learn/rt-bgp-policy"><img src="docs/img/learn/rt-bgp-policy.png" alt="BGP のベストパスの選び方"></a><br><sub>BGP のベストパスの選び方</sub></td>
    <td width="33%"><a href="https://thinas1115.github.io/nw-hands-on-lab/#/learn/sec-nat"><img src="docs/img/learn/sec-nat.png" alt="NAPT で 1 つの外側 IP を大勢で使う"></a><br><sub>NAPT で 1 つの外側 IP を大勢で使う</sub></td>
    <td width="33%"><a href="https://thinas1115.github.io/nw-hands-on-lab/#/learn/svc-dhcp"><img src="docs/img/learn/svc-dhcp.png" alt="DHCP の 4 つのやり取り（DORA）"></a><br><sub>DHCP の 4 つのやり取り（DORA）</sub></td>
  </tr>
</table>

図の横には設定コマンドの例（コピーできます）があり、ページの最後には、よく使う確認コマンド、よくある誤り、そのスキルを練習できる課題へのリンクがあります。課題で詰まったときは、課題ページから該当する教材に直接飛べます。

<table>
  <tr>
    <td width="50%"><img src="docs/img/learn.png" alt="教材の一覧: 分野ごとに各スキルの図のサムネイル"></td>
    <td width="50%"><img src="docs/img/learn-page.png" alt="教材ページ: VLAN / アクセスポートの図と設定例"></td>
  </tr>
</table>

## ロードマップ
全課題の一覧です。Lv の順（Lv1 → Lv2 → Lv3）に並び、同じ Lv の中は種別（作業・トラブルシュート・設計・試験）で分かれています。Lv・種別・未完了だけ、などで絞り込めます。推奨の学ぶ順は「スキルツリー」にあります。

![ロードマップ: 進み具合、続きから、絞り込み、Stage ごとの課題カード](docs/img/roadmap.png)

## 課題を解く

### 状況と構成図を読み、CLI で調べて直す
左に状況と構成図、右に IOS 風の CLI があります。機器のタブを切り替えてログインし、`show` コマンドで調べ、`conf t` から設定を直します。省略形、Tab 補完、`| include` も使えます。

![課題画面: 左に状況と構成図、右の CLI で show vlan brief と show interfaces trunk を実行したところ](docs/img/lab-cli.png)

構成図は物理構成と論理構成（VLAN / サブネット）をタブで切り替えられ、⤢ で拡大できます。トラブルシュートの課題では、答えのヒントにならないよう、その課題で扱う技術は終わるまで隠してあります。

### 設問に答える
設問には、選んで答えるもの、値を入力するもの、CLI で設定を直すもののほか、表を埋めるもの、手順を並べ替えるもの、文章で書くもの（模範解答と見比べる）があります。下は設計課題で表を埋める例です。

![設計課題の設問: VLAN ID、ポート範囲、description を表に記入して採点する](docs/img/tasks.png)

### 詰まったら教材へ
同じ設問で 2 回間違えると、答えを見る前に読むとよい教材へのリンクが出ます。課題ページのスキル名の横の「📘 教材」からもいつでも開けます。

![2 回不正解のあと: 答えを見る前に教材で確認する、のリンク](docs/img/learn-hint.png)

### 解説で原理と現場の手順を確認する
課題を終えると解説が読めます。なぜそうなるか（課題の数値を使って説明）、設問ごとの正誤の理由、現場での進め方と判断基準、よくある誤り、関連コマンドが書いてあります。

### 測定ツールとパケットキャプチャ
iperf3 での帯域測定、トラフィックジェネレータ（RFC 2544）、Wireshark のようなパケットキャプチャを使う課題もあります。

![パケットキャプチャ: OSPF Hello の一覧と詳細ツリーで Hello Interval を確認したところ](docs/img/capture.png)

## 計算ドリル
サブネット、必要ホスト数、ワイルドカード、経路集約、最長一致、ACL の評価、光の損失と受信パワーの 7 種類です。毎回数値が変わるので何度でも練習できます。答え合わせのあとに、その問題の数値を使った計算手順と、暗算で解くやり方が出ます。

<table>
  <tr>
    <td width="50%"><img src="docs/img/drills.png" alt="計算ドリルの一覧"></td>
    <td width="50%"><img src="docs/img/drill.png" alt="サブネット計算の答え合わせ: 計算手順と別解"></td>
  </tr>
</table>

## スキルマップ
ネットワークエンジニアに必要なスキルを 10 分野 58 項目に分け、課題を終えるごとにどこまで身についたかを表示します。次にやるとよい課題も 1 つ出るので、迷ったらここから選べます。スキルを選ぶと、練習できる課題・ドリルと教材が開けます。

![スキルマップ: Lv ごとの課題数と到達、次の 1 課題、分野ごとの項目](docs/img/skills.png)

Lv は「その課題を自分で解けたら、現場でどこまで任されるか」の目安で、スキルツリーの人材像と同じ段です（詳しくは [docs/persona.md](docs/persona.md)）。課題のもう 1 つの分類は種別（その課題で何をするか）です。

| Lv | 人材像 |
|---|---|
| Lv1 | 拠点 LAN の一次対応ができる |
| Lv2 | 本社と拠点のネットワークを 1 人で任せられる |
| Lv3 | 企業ネットワーク全体の詳細設計と、難しい障害を任せられる |

## 部品の図解
光モジュール（SFP / QSFP）、光コネクタ（LC / SC / MPO）、光ファイバ（SMF / MMF）、LAN ケーブルのカテゴリ、ポートのランプ、受信パワーの読み方などを、写真と図で説明しています。触ったことがない部品も、ここで見た目を確認できます。

![部品の図解: 光モジュールの実物写真](docs/img/parts.jpg)

写真は Wikimedia Commons の CC BY-SA 3.0 / 4.0 の写真を縮小して `img/parts/` に置いています（作者・ライセンス・出典は図の下と `img/parts/CREDITS.md` に記載）。図は SVG で自作しています。

## 進捗の保存
- 進捗（課題の完了・設問の回答、ドリルの正答数）は**ブラウザの localStorage** に保存されます。サーバには送られません。
- 保存はブラウザ・端末ごとです。別の PC やスマホ、別のブラウザとは共有されません。アカウントの仕組みはないので、同じ URL を開いた人同士で進捗が混ざることもありません。
- GitHub Pages 版と、手元で `index.html` を直接開いた場合は別々に保存されます。
- ブラウザのサイトデータ（Cookie とサイトデータ）を消すと進捗も消えます。シークレットウィンドウではウィンドウを閉じると消えます。
- ロードマップの「進捗をすべてリセット」、各課題の「この課題の進捗をリセット」で消せます。

## 手元で動かす
`git clone` して `index.html` をブラウザ（Chrome / Edge / Firefox / Safari）で開くだけです。ビルドやサーバは要りません。

## 開発者向け

### ファイル
- `js/cli.js` CLI シミュレータ（IOS 風、省略形・Tab 補完・| include 等）
- `js/acl.js` 拡張 ACL のパーサ/評価器（ACL 課題の採点・ドリル）
- `js/nettools.js` iperf3 / tgen / パケットキャプチャ
- `js/app.js` 画面（トップ・ロードマップ・課題・教材など）と進捗管理 / `js/drills.js` ドリル / `js/figures.js` 部品の図解
- `js/learnkit.js` 教材の図の部品（`NW.K`）と設定例の登録（`NW.addLearnCfg`）
- `js/registry.js` ステージ・種別
- `content/zz-roles.js` 課題ごとの Lv・測るスキル、種別の説明と並び順（`NW.lvDef` / `NW.labTag` / `NW.typeOrder`）
- `js/skilltree.js` / `js/treelayout.js` スキルツリーのデータと配置
- `js/skillmap.js` スキルマップ定義と課題・ドリルの対応表
- `content/*.js` 課題データ（`NW.addLabs([...])` で追加）、`content/zz-debrief-NN.js` 解説
- `content/learn/*.js` 教材（`NW.addLearn({...})`）、`content/learn/zz-cfg-*.js` 教材の設定例
- `topologies/*.yaml` 構成図ソース（nwdsl）／ `tools/build_topologies.py` 生成スクリプト
- `docs/img/` この README のスクリーンショット

### 構成図の再生成（任意）
構成図は [nwdsl](https://github.com/thinas1115/nwdsl) で描き、`content/topologies.js` に SVG を生成済みなので、閲覧には nwdsl は不要です。`topologies/*.yaml` を編集したときだけ次を実行します。生成に使う nwdsl のコミットは `tools/build_topologies.py` の `NWDSL_COMMIT` に固定しています（nwdsl を上げると全図の見た目が変わるため、上げるときは全図を比較してから固定を更新します）。

```
git -C ../nwdsl checkout afa0503   # NWDSL_COMMIT と同じコミット
pip install -e ../nwdsl            # nwdsl の clone 先
python tools/build_topologies.py
```

構成図の書き方の決まり:
- 物理図: ケーブルに `speed` / `media`（例 1G UTP Cat6）とポート名だけを書き、VLAN やトランクなど論理情報は書かない。範囲を絞った図は `views[].note` で「※ ○○のみ記載」と明記する。IP 電話と PC は別ノードで SW → 電話 → PC の順につなぐ。
- 論理図: `layers: [logical]`、`show_l3: all` で VLAN/サブネットのセグメントに端末をぶら下げる（物理ケーブルと混在させない）。
- LAG は `links[].lag: Po1` をメンバごとに付ける（メンバを個別に描き、楕円と Po 番号でまとめる）。無線は `type: wireless`。
- ルーティング: OSPF エリアは `domains[].members` に `"機器:IF"` を並べて線に沿った帯で示し、ネイバーは `type: logical` の線（`description` に「OSPF 隣接 (FULL)」など）で書く。link 側に `domain` を付けると `description` が出なくなるので、状態やサブネットを線に書きたいときは付けない。BGP の AS は拠点名に書くか `domains[].members` に機器を並べる。
- 凡例: 課題ページの図は横幅が限られるので、`build_topologies.py` が各ビューに `legend: bottom` を付けて凡例を図の下に置きます（YAML に `legend` を書いたビューはそちらが優先）。
- 停止中・故障中の機器は `devices[].status: down`（箱が赤枠と✕印になり、つながる線は赤破線）。抜線中のケーブルだけなら `links[].status: down`。

### 変更の進め方
- 変更は Issue を立て、Issue に紐づくブランチ・PR で行います。
- 教材の本文から節・図・説明文を減らしたり「詳しく」へ移したりする PR は、PR 説明に 1 件ずつ理由を書きます。理由がないとチェックが失敗します（[docs/learn-diff.md](docs/learn-diff.md)）。
- 教材の説明の順番と、前提になる用語の説明の抜けは `node tools/learn_order.js` で確かめます。用語を説明する節の一覧は `content/glossary.js` です（[docs/learn-order.md](docs/learn-order.md)）。
- 同じものは同じ言葉で呼びます。使う言葉は [docs/terms.md](docs/terms.md) の一覧にあり、`node tools/terms.js` で確かめられます。PR ごとに自動でも走ります。
- 画面や課題文、構成図など見た目・表現が変わる PR は、変更した表現ごとに変更前後の比較画像（左: main、右: PR）を PR 説明に貼ります。
