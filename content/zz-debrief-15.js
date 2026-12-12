// 解説: content/15-physical.js（物理層）
NW.setDebriefs({
  'l1-module-install-check': {
    why: `<p>光モジュール（SFP / SFP+）は、スイッチに挿すとスイッチが中の情報（メーカー、型番、シリアル番号、対応速度）を読み取ります。対応していない部品だと判断すると、ポートを err-disabled（エラーで自動停止）にします。外見が同じでも、中の情報で区別されます。</p>
<div class="calc">Te1/1/3: ランプ 緑 → status connected → Rx -2.4 dBm（範囲 -1.0〜-9.9 の中）→ PID SFP-10G-SR（設計どおり）→ 10G 全二重 → エラー 0 ＝ OK
Te1/1/4: ランプ 黄 → status err-disabled（Reason: gbic-invalid）
          → ログ %PHY-4-UNSUPPORTED_TRANSCEIVER → PID SFP-10G-SR-CMP（互換品）＝ NG
復旧: 純正 SFP-10G-SR に交換 → shutdown / no shutdown → connected、Rx -2.9 dBm
受信パワーの見方: -2.9 dBm は「1mW の約 51%」の強さ。閾値の範囲内なら正常（マイナスが普通）</div>
<p>チェックの順番は、外から見える状態から機器の中の情報へ進みます。ランプで大まかな状態をつかみ、status でリンクの状態、transceiver で光の強さ、inventory で部品、最後に速度とエラーを見ます。1 つでも NG があれば、そこで止めて原因を調べます。</p>`,
    qa: [
      `<b>設問1（順番）</b> ランプ → show interfaces status → show interfaces transceiver detail → show inventory → 速度・デュプレックス → err-disabled・ログ・エラーカウンタ、の順です。現地の作業員にランプを見てもらう間に、リモートで status を確認する、のように並行して進めることもあります。`,
      `<b>設問2（チェック結果）</b> Te1/1/3 は connected / SFP-10G-SR / OK、Te1/1/4 は err-disabled / SFP-10G-SR-CMP / NG です。Te1/1/4 の status の Type 欄も「unsupported」になっています。`,
      `<b>設問3（原因）</b> 正解は「対応していない互換品を挿したため gbic-invalid で err-disabled」です。TX / RX の逆や対向の停止なら notconnect（ランプ消灯）になり、err-disabled（ランプ黄）にはなりません。速度の設定違いなら、リンクしないか notconnect になります。`,
      `<b>設問4（復旧）</b> 作業員に純正品へ交換してもらい、shutdown → no shutdown で err-disabled を解除します。交換前に no shutdown しても、同じモジュールならすぐ err-disabled に戻ります。<code>service unsupported-transceiver</code> は互換品を使えるようにする隠しコマンドですが、メーカー保守の対象外になるので使いません。`,
      `<b>設問5（受信パワー）</b> -2.9 dBm は正常範囲です。dBm はマイナスが普通で、0 dBm が 1mW です。設置直後の値を作業記録に残しておくと、後で汚れや劣化で下がったときに比べられます。`,
    ],
    field: `<ol><li>作業前に、挿すモジュールの型番が設計書と同じか、現物のラベルで確認してもらいます。倉庫の在庫には互換品や別の型番が混ざっていることがあります。</li>
<li>モジュールを挿す → ベールを上げて固定 → 光コネクタのキャップを外し、端面を確認してから挿す、の順で作業してもらいます。</li>
<li>リモート側では、挿した直後から <code>show logging</code> を見て、UNSUPPORTED_TRANSCEIVER や err-disable のログが出ないか確認します。</li>
<li>status、transceiver（Tx / Rx）、inventory（PID・シリアル）の結果を作業記録に残します。シリアル番号は保守契約の登録にも使います。</li>
<li>最後に、対向の機器でも同じチェックをします（片側だけ確認して終わらない）。</li></ol>`,
    pit: [
      `ランプが点いたことだけで「完了」とする。黄色の点灯は異常のことがあります。`,
      `err-disabled を shutdown / no shutdown だけで直そうとする。原因（互換品）が残っていればすぐに戻ります。`,
      `隠しコマンドで互換品を使えるようにして、保守の対象外のまま本番で使い続ける。`,
      `片側のスイッチだけ確認して、対向の受信パワーやエラーを見ない。`,
    ],
    ref: `<ul><li><code>show interfaces status</code>、<code>show interfaces status err-disabled</code>、<code>show interfaces transceiver detail</code>、<code>show inventory</code>、<code>show logging</code></li>
<li><code>errdisable recovery cause gbic-invalid</code>（自動復旧。使うかどうかは運用で決める）</li>
<li>SFF-8472（SFP の診断情報 DOM の規格）、SFF-8431（SFP+）</li>
<li>図解: SFP / SFP+、モジュールの形と速度、光コネクタ、光ファイバの種類、ランプ、受信パワー</li></ul>`,
  },

  'l1-fiber-txrx-swap': {
    why: `<p>光ファイバの通信は、1 本で片方向だけです。スイッチ 1 ポートにつき送信（TX）用と受信（RX）用の 2 本を使い、相手の TX を自分の RX に、自分の TX を相手の RX につなぎます（たすき掛け）。どこかで 1 回入れ替わる必要があり、途中の成端箱やパッチケーブルの組み合わせで入れ替わりが 2 回起きると、TX 同士がつながってしまいます。</p>
<div class="calc">修正前: CORE-SW01 Tx -2.0 / Rx -40.0、ACC-SW30 Tx -1.8 / Rx -40.0
  → 両端とも光は出ているのに、両端とも受信ゼロ ＝ TX 同士・RX 同士がつながっている
  （片方のモジュール故障なら、故障した側の Tx が異常になるか、片側だけ受信できる）
修正後: CORE-SW01 Rx -4.1、ACC-SW30 Rx -4.4
損失: -1.8 −（-4.1）＝ 2.3 dB（パッチ 2 本＋成端箱 2 か所＋構内 300m）
  接続 4 か所 × 約 0.5 dB ＝ 2.0 dB ＋ SMF 0.3km × 0.4 dB/km ≒ 0.1 dB → 計算と合う
LR の余裕: Low Warn -14.4 まで 10 dB 以上</div>`,
    qa: [
      `<b>設問1（事実）</b> 正解は 1〜3 番目です。Tx 正常、Rx が -40 dBm（受信なし）、モジュールの種類は両端とも LR でファイバ（SMF）と合っています。リンクが上がらないと、CRC はカウントされません。`,
      `<b>設問2（原因）</b> 正解は「TX と RX が逆」です。モジュールの故障なら片側だけの症状になるはずで、SR と LR の違いは inventory で否定できます。光が強すぎる場合は Rx が High Alarm を超えて表示されます（-40 は弱すぎる側の値です）。`,
      `<b>設問3（修正）</b> 片側の LC 2 連のクリップを外して左右を入れ替えてもらいます。モジュールの交換は効果がありません（作業員に頼んでも直らない様子を確認できます）。両側を入れ替えると元に戻るので、片側だけです。`,
      `<b>設問4（損失）</b> 2.3 dB です。相手の送信パワーから自分の受信パワーを引きます。dB の差なので、そのまま引き算で計算できます。`,
    ],
    field: `<ol><li>新設の光リンクが両端とも上がらないときは、まず両端の Tx / Rx を見ます。「両端とも Tx 正常・Rx なし」なら TX / RX の逆、「片側だけ Rx なし」ならその向きのファイバの断線や未接続を疑います。</li>
<li>作業員には「どちらの建物側で入れ替えるか」をはっきり伝えます。両側で同時に入れ替えると元に戻ります。</li>
<li>可視光源（赤色のレーザーを出す検査器）を片側から入れ、反対側でどちらのコネクタが光るかを見ると、TX / RX の組み合わせを確認できます（光を直接見ないように注意）。</li>
<li>成端箱のポート番号（A1 / B1 など）と、どちらが送信側かを図面に書いておくと、次の工事で迷いません。</li></ol>`,
    pit: [
      `「リンクしない ＝ モジュール故障」と考えて交換を繰り返す。`,
      `両方の建物で同時にクリップを入れ替え、元に戻してしまう。`,
      `光が出ているかを確かめようとして、コネクタの先をのぞき込む（LR はレーザーで目を傷めます）。`,
      `直ったあとに受信パワーを記録せず、後の劣化に気付けない。`,
    ],
    ref: `<ul><li><code>show interfaces transceiver detail</code>、<code>show interfaces status</code>、<code>show inventory</code></li>
<li>TIA-568（光ファイバの極性 A-B の考え方）</li>
<li>図解: 光の TX / RX、光コネクタ、受信パワー</li></ul>`,
  },

  'l1-fiber-dirty-connector': {
    why: `<p>光コネクタの端面（コアは直径 50µm）に、ほこりや皮脂が付くと、光の一部がさえぎられたり反射したりして、受信パワーが下がります。受信パワーが閾値を下回ると、ビットの誤りが増えてフレームが壊れ（CRC エラー）、受信側で捨てられます。リンクは上がったままなので、気付きにくい障害です。</p>
<div class="calc">DIST-SW01 → SRV-SW05: Tx -2.4 / Rx -10.6 → 損失 8.1 dB（Low Warn -9.9 を下回る）
SRV-SW05 → DIST-SW01: Tx -2.5 / Rx -3.0 → 損失 0.5 dB（正常）
OM4 20m ＋ 接続 3〜4 か所の目安: 1〜1.5 dB → 片方向だけ約 7 dB 余計に失われている
7 dB ＝ 光の強さが約 1/5 になった状態
CRC: SRV-SW05 の input 側だけ 184 万件 → 「SRV-SW05 が受ける向き」の問題
清掃後: Rx -2.9（損失 0.5 dB）、clear counters 後の CRC 0、入力 4.6G → 6.8G</div>
<p>エラーは受信側に出ます。どちらの機器の input にエラーが出ているかと、どちら向きの損失が大きいかを合わせると、問題のある向きと区間を絞り込めます。</p>`,
    qa: [
      `<b>設問1（区間と向き）</b> SRV-SW05 Te1/1/1 の CRC と Rx power low warning が出ていて、DIST-SW01 Te1/0/20 側はエラー 0 です。光は送信側から受信側への片方向ずつなので、悪いのは DIST-SW01 → SRV-SW05 の向きです。`,
      `<b>設問2（損失）</b> 8.1 dB です。-2.4 −（-10.6）。逆向きは 0.5 dB なので、問題があるのは DIST-SW01 → SRV-SW05 の 1 本だけです。`,
      `<b>設問3（遅くなった理由）</b> 正解は「CRC エラーで壊れたフレームが捨てられ、TCP の再送で遅くなった」です。速度は 10G のままで、リンクも切れていません（切れていればログに LINK-3-UPDOWN が出ます）。`,
      `<b>設問4（清掃の手順）</b> スコープで見る → 清掃 → もう一度見る → 差込口も清掃して挿す → 受信パワーとカウンタを確認、の順です。見ずに清掃すると、取れたかどうかが分かりません。`,
      `<b>設問5（修正）</b> 作業員にスコープで汚れの場所を特定してもらい、清掃してもらいます。SFP の交換では直らず、汚れたコネクタで新しい SFP の差込口まで汚してしまいます。確認は clear counters の後、数分おいて CRC が増えないことを見ます（累計の値だけでは、直ったかどうか分かりません）。`,
      `<b>設問6（再発防止）</b> 正解は 1〜3 番目です。キャップと挿す前の検査、受信パワーの閾値ログの監視、CRC の監視です。閾値を下げてログを消すのは、問題を隠すだけです。`,
    ],
    field: `<ol><li>光リンクで CRC が増えていたら、両端の <code>show interfaces transceiver detail</code> で Tx / Rx を見て、向きごとの損失を計算します。</li>
<li>損失が大きい向きの区間（パッチ、パッチパネル、差込口）を、スコープで順番に見てもらいます。</li>
<li>清掃は専用のクリーナー（ワンクリック式、リール式）で行い、清掃後にもう一度スコープで確認します。</li>
<li>清掃しても戻らない場合は、パッチケーブルの交換（曲げや傷）、SFP の交換の順に進めます。</li>
<li>clear counters の後、数分〜数十分おいて CRC が増えないこと、受信パワーが設置時の値に近いことを確認し、記録します。</li></ol>`,
    pit: [
      `CRC の累計値だけを見て「まだエラーがある」と判断する（clear counters で増え方を見ます）。`,
      `汚れたコネクタのまま SFP を交換し、新しい SFP まで汚す。`,
      `息を吹きかける、ティッシュや服で拭く。汚れが広がったり、繊維が残ったりします。`,
      `工事でケーブルを抜き差ししたあと、受信パワーを確認しない。`,
      `閾値のログ（Rx power low warning）を監視の対象にしておらず、何日も気付かない。`,
    ],
    ref: `<ul><li><code>show interfaces transceiver detail</code>、<code>show interfaces counters errors</code>、<code>clear counters</code>、<code>show logging | include SFF8472</code></li>
<li>IEC 61300-3-35（光コネクタ端面の検査の基準）</li>
<li>図解: 受信パワー、光コネクタ</li></ul>`,
  },
});
