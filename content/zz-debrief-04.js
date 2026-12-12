// 解説: content/04-bgp.js
NW.setDebriefs({
  'bgp-ibgp-update-source': {
    why: `<p>BGP は TCP 179 の上で動きます。TCP 接続を受けた側は、接続元の IP アドレスが <code>neighbor</code> に登録したアドレスと一致するかを見て、一致しなければ「知らない相手」として接続を拒否します。</p>
<p>EDGE-RT01 は update-source を指定していないので、2.2.2.2 宛ての TCP SYN を出すときの送信元は、経路表で出口になる Gi0/3 のアドレス 10.0.12.1 になります。EDGE-RT02 が待っているのは 1.1.1.1 からの接続なので拒否します。逆方向も同じで、EDGE-RT02 が 1.1.1.1 宛てに出す接続（送信元 2.2.2.2）は、EDGE-RT01 の neighbor 2.2.2.2 と一致するので受け付けるはずに見えますが、EDGE-RT01 側は自分が出す接続も受ける接続も「ローカルアドレス 10.0.12.1 のセッション」として扱おうとするため、衝突して確立しません。両側の送信元をループバックにそろえて初めて確立します。</p>
<div class="calc">修正前  EDGE-RT01 → 10.0.12.1:xxxxx → 2.2.2.2:179   EDGE-RT02「neighbor 10.0.12.1 は無い」→ 拒否
修正後  EDGE-RT01 → 1.1.1.1:xxxxx  → 2.2.2.2:179   EDGE-RT02「neighbor 1.1.1.1 と一致」→ Established
show tcp brief で 1.1.1.1.179 ⇔ 2.2.2.2.51233 ESTAB が見えれば成立</div>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「update-source が無く、10.0.12.1 から接続しているため拒否される」です。AS 番号は両側とも 65001 で一致しています（show run で確認できます）。<code>ping 2.2.2.2 source Loopback0</code> が通るので、ループバック間の経路はあります。ACL で 179 が落ちているなら RST ではなくタイムアウトになり、debug に「unknown peer 10.0.12.1」とは出ません。`,
      `<b>設問2（修正と確認）</b> <code>router bgp 65001</code> の下に <code>neighbor 2.2.2.2 update-source Loopback0</code> を追加します。<code>show ip bgp summary</code> の State/PfxRcd 列が「Active」から数字（受信経路数）に変われば確立です。Active は「TCP 接続を試みているがつながらない」状態で、正常ではありません。Idle は「接続を試みてもいない」（経路が無い、手動 shutdown など）状態です。`,
      `<b>設問3（ループバックでピアを張る理由）</b> 正解は「物理リンクが切れても IGP で迂回でき、ピアが落ちない」です。設定行数はむしろ増えます（update-source の分）。AD は iBGP 200、eBGP 20 で、ピアのアドレスとは関係ありません。ルートリフレクタの要否は iBGP ルータの台数で決まります。`,
    ],
    field: `<ol><li>ピアが上がらないときは、まず <code>show ip bgp summary</code> の State を見ます。Idle なら経路やコンフィグ、Active なら TCP 接続が拒否・遮断されていると見当を付けます。</li>
<li><code>ping &lt;neighbor&gt; source &lt;update-source の IF&gt;</code> で、BGP と同じ送信元で疎通するか確認します。</li>
<li>両側の <code>show run | section router bgp</code> を並べ、neighbor アドレス・remote-as・update-source・password・ebgp-multihop を 1 行ずつ突き合わせます。</li>
<li>それでも分からなければ <code>show ip bgp neighbors X</code> の Last reset 理由、<code>show logging</code> の NOTIFICATION（エラーコード/サブコード）を見ます。debug は本番では対象を絞って短時間だけ使います。</li>
<li>確立後は受信・広告経路数が想定どおりか（<code>received-routes</code> / <code>advertised-routes</code>）まで見て完了とします。</li></ol>`,
    pit: [
      `片側だけ update-source を入れて「設定済み」と判断する。ループバックピアは両側の設定が必要です。`,
      `eBGP をループバックで張るときに <code>ebgp-multihop 2</code>（または <code>disable-connected-check</code>）を忘れる。eBGP は既定で TTL 1 のため、直結以外のアドレスには届きません。`,
      `ループバックを IGP に広告し忘れる。BGP のネクストホップや TCP の宛先に到達できず、ピアも経路も使えません。`,
      `State 列の「Active」を「動いている」と読み違える。`,
    ],
    ref: `<ul><li><code>show ip bgp summary</code>、<code>show ip bgp neighbors 2.2.2.2</code>、<code>show tcp brief</code>、<code>ping 2.2.2.2 source Loopback0</code></li>
<li><code>neighbor 2.2.2.2 update-source Loopback0</code>、<code>neighbor X ebgp-multihop 2</code></li>
<li>RFC 4271（BGP-4、FSM の Idle/Connect/Active/OpenSent/OpenConfirm/Established）、RFC 4486（Cease サブコード、6/5 = Connection Rejected）</li></ul>`,
  },

  'bgp-next-hop-self': {
    why: `<p>eBGP で受け取った経路を iBGP ピアに渡すとき、BGP は NEXT_HOP 属性を書き換えません。CORE-RT01 に届いた 192.0.2.0/24 の NEXT_HOP は、パートナー側ルータの 172.31.0.1 のままです。</p>
<p>BGP は「ネクストホップに到達できる経路」しか best に選びません。CORE-RT01 は 172.31.0.0/30 を知らない（IGP に載せていない）ので、経路は <b>inaccessible</b> となり、best（&gt;）が付かず、ルーティングテーブルにも入りません。<code>show ip bgp</code> に経路があるのに通信できないのはこのためです。</p>
<div class="calc">修正前  * i 192.0.2.0  next hop 172.31.0.1 (inaccessible) → best なし → RIB なし
修正後  *>i 192.0.2.0  next hop 10.0.0.1                 → best → RIB (AD 200) に入る
CORE-RT01 は 10.0.0.1 を直結で知っているので到達可能</div>
<p>next-hop-self を設定しても、すでに CORE-RT01 に送った経路はそのままです。BGP は変化があったときに差分だけ送るので、設定変更を反映するには経路を送り直させる（ソフトリセット）必要があります。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「iBGP ではネクストホップが書き換わらず、172.31.0.1 に到達できない」です。<code>show ip bgp 192.0.2.0</code> に「(inaccessible)」「no best path」と出ているのが決め手です。AS パスは 64999 だけでループはありません。LocPrf は 100 の既定値で、比べる相手の経路も無いので関係ありません。BGP が止まっていれば経路自体が届きません。`,
      `<b>設問2（修正と反映）</b> <code>neighbor 10.0.0.2 next-hop-self</code> を入れたあと、<code>clear ip bgp 10.0.0.2 soft out</code> で経路を送り直します。soft を付けない <code>clear ip bgp 10.0.0.2</code> はピアを一度切るので、そのピアから学んだ経路がすべて消え、本番では通信断になります。最近の IOS は route refresh に対応しているので、相手側で <code>soft in</code> を実行しても反映できます。`,
      `<b>設問3（別解の評価）</b> 正解は「動作はするが、外部セグメントを IGP に載せるとエッジの変化が IGP に波及し、拠点ごとに同様の対応が必要になる」です。OSPF は /30 も問題なく広告できます。BGP 経路が OSPF に再配布されるわけではありません。どちらも実務にありますが、外部のアドレスを社内 IGP に持ち込まない方が影響範囲を小さくできます。`,
    ],
    field: `<ol><li>「BGP テーブルにはあるのに通信できない」ときは、<code>show ip bgp &lt;prefix&gt;</code> で best の有無と、ネクストホップに inaccessible が付いていないかをまず見ます。</li>
<li>ネクストホップが外部アドレスなら、エッジで next-hop-self を使うのが一般的です。ルートリフレクタ構成では、RR ではなく各エッジ（クライアント）に入れます。</li>
<li>ポリシー変更（next-hop-self、route-map、prefix-list）後は <code>clear ip bgp X soft out</code>（送信側）または <code>soft in</code>（受信側）で反映し、<code>advertised-routes</code> と相手の <code>show ip bgp</code> で確認します。</li>
<li>作業手順書のコマンドに、soft の付け忘れがないかを事前レビューで確認します。</li></ol>`,
    pit: [
      `設定しただけで反映されたと思い込み、相手側で確認しない。`,
      `<code>clear ip bgp *</code>（soft なし）を本番で実行し、全ピアを切る。`,
      `iBGP の他の制約を忘れる。AS パスに自 AS は付かず、iBGP で学んだ経路は別の iBGP ピアへ再広告されないので、フルメッシュかルートリフレクタが必要です。`,
      `ネクストホップの到達性を、BGP 経路自身（再帰）で解決しようとして経路が不安定になる。`,
    ],
    ref: `<ul><li><code>show ip bgp</code>、<code>show ip bgp 192.0.2.0</code>、<code>show ip bgp neighbors 10.0.0.2 advertised-routes</code>、<code>show ip route 192.0.2.0</code></li>
<li><code>neighbor 10.0.0.2 next-hop-self</code>、<code>clear ip bgp 10.0.0.2 soft out</code></li>
<li>RFC 4271 5.1.3（NEXT_HOP）、RFC 2918（Route Refresh）、RFC 4456（ルートリフレクタ）</li></ul>`,
  },

  'bgp-multihoming-design': {
    why: `<p>BGP で制御できるのは「自分がどの経路を使うか」だけです。送信方向（自社 → インターネット）は自社のルータが経路を選ぶので、Local Preference（自 AS 内で共有される優先度、大きい方が優先）で確実に ISP-A を選ばせられます。</p>
<p>受信方向（インターネット → 自社）は、世界中の他の AS が自社の経路をどちら経由で選ぶかで決まります。こちらからは、ISP-B 側に出す経路の AS-PATH を長く見せて「ISP-B 経由は遠い」と思わせる（プリペンド）ことしかできません。他の AS は AS-PATH 長より先に自分の Local Preference を見るので、100% ISP-A にはなりません。</p>
<div class="calc">外部 AS から見た 198.51.100.0/24
  ISP-A 経由: 64500 65010                    （AS-PATH 長 2）
  ISP-B 経由: 64510 65010 65010 65010 65010  （AS-PATH 長 5）
  → LP が同じ AS は ISP-A 経由を選ぶ。ISP-B と直接つながる顧客 AS は LP で ISP-B を選ぶことがある</div>
<p>トランジット防止はアウトバウンドフィルタで行います。フィルタが無いと、ISP-A から受け取ったフルルートを ISP-B に広告し、世界中の通信の一部が自社経由になります（ルートリーク）。</p>`,
    qa: [
      `<b>設問1（送信方向）</b> 正解は Local Preference です。MED は隣接 AS に「こちらの入口を使って」と伝える属性で、受信方向用です。AS-PATH プリペンドも受信方向用です。Origin は経路の生成方法を表す属性で、意図的な制御には使いません。1 台構成なら Weight でも同じ動きになりますが、Weight はそのルータ内だけで有効なので、エッジ 2 台に増やすと効かなくなります。`,
      `<b>設問2（受信方向）</b> 正解は「ISP-B へ広告する経路に AS-PATH プリペンド」です。ISP-B から受信する経路の LP を下げても、送信方向が変わるだけです。MED は同じ隣接 AS への複数リンク間で比べる属性なので、異なる ISP 間では基本的に比較されません。ISP-B に広告しないと、ISP-A 障害時に受信できなくなり、要件の「障害時は継続」を満たしません。`,
      `<b>設問3（プリペンドの書式）</b> <code>set as-path prepend 65010 65010 65010</code> と自社の AS 番号を並べます。他社の AS 番号を入れると、その AS はループ検知で経路を捨てます。回数は 2〜3 回が多く、増やしても他 AS の LP 設定には勝てないので効果は頭打ちです。`,
      `<b>設問4（トランジット防止）</b> <code>ip prefix-list OWN seq 10 permit 198.51.100.0/24</code> を作り、両 ISP への out 方向に適用します。ISP-B 側は route-map で「match OWN → プリペンド」とし、route-map の末尾の暗黙 deny で他の経路は出ません。as-path アクセスリスト <code>^$</code>（自 AS 発の経路のみ）を併用すると、さらに確実です。`,
      `<b>設問5（試験項目）</b> 正解は「広告経路の確認」「Looking Glass でプリペンドの見え方」「ISP-A 断時の切替と断時間」「復旧時の切り戻し」の 4 つです。「受信の 100% が ISP-A」は他 AS のポリシー次第なので期待値にできません。試験では「大部分が ISP-A」とし、NetFlow や回線の使用率で実測します。`,
    ],
    field: `<ol><li>要件を「送信方向」「受信方向」「障害時」「トランジット防止」に分け、それぞれ使う手段を決めます（送信: LP、受信: プリペンド/コミュニティ、防止: out フィルタ）。</li>
<li>ISP によっては BGP コミュニティで「自社経路の LP を ISP 内で下げる」機能があり、プリペンドより確実に効きます。契約時に ISP のコミュニティ一覧を確認します。</li>
<li>フルルート受信ならルータのメモリ（IPv4 約 100 万経路）と、<code>maximum-prefix</code> の上限設定を確認します。</li>
<li>導入試験では、まず <code>advertised-routes</code> で自社経路のみ出ていることを確認してから、外部の Looking Glass や RIPE RIS で見え方を確認します。切替試験は片方の BGP を shutdown して、断時間と経路の収束を測ります。</li></ol>`,
    pit: [
      `out 方向のフィルタを入れずにピアを上げ、ルートリークを起こす。必ずフィルタ → ピア確立の順で作業します。`,
      `受信方向を LP で制御しようとする（LP は自 AS 内の出口選択にしか効きません）。`,
      `プリペンドに相手の AS 番号を入れる、または 10 回以上付けて経路が汚く見える。`,
      `ISP-A 復旧時の戻りを試験しない。LP で制御していれば自動で戻りますが、戻る瞬間の断も測っておきます。`,
    ],
    ref: `<ul><li><code>show ip bgp neighbors X advertised-routes</code>、<code>show ip bgp regexp _64510_</code>、<code>show ip bgp 198.51.100.0</code></li>
<li><code>set local-preference 200</code>、<code>set as-path prepend</code>、<code>ip prefix-list</code>、<code>ip as-path access-list 1 permit ^$</code>、<code>neighbor X maximum-prefix</code></li>
<li>RFC 4271 9.1（経路選択）、RFC 1997（コミュニティ）、RFC 7908（ルートリークの定義）、RFC 9234（ロールによるリーク防止）</li></ul>`,
  },
});
