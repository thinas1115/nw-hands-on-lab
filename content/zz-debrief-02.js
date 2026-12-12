// 解説: content/02-stp-lag.js
NW.setDebriefs({
  'stp-root-design': {
    why: `<p>ルートブリッジはブリッジ ID が最も小さいスイッチに決まります。ブリッジ ID は「プライオリティ（4096 刻み）＋VLAN 番号（sys-id-ext）」と「MAC アドレス」を並べた値で、プライオリティが同じなら MAC の小さい方が勝ちます。今回は全台 32768 なので、MAC が一番小さい ACC-SW01（0019.e7a0.1100、古い機種）がルートになってしまいます。</p>
<p>ルートが決まると、各スイッチはルートまでのコストが最小のポートをルートポートにし、残りのループになる経路をブロックします。Rapid PVST+ は VLAN ごとに別々に計算するので、VLAN 10 と VLAN 20 でルートを分ければアップリンクを VLAN ごとに使い分けられます。</p>
<div class="calc">ショート方式のコスト: 1G = 4、2G の Po = 3、10G = 2
VLAN 10（ルート = CORE-SW01）で ACC-SW02 から見たコスト
  CORE-SW01 向き: 4                ← ルートポート
  CORE-SW02 経由: 4 + 3（Po1） = 7  ← 代替ポート（破棄）</div>
<p>HSRP のアクティブと STP のルートを VLAN ごとに揃えるのは、端末から GW までの L2 経路を最短にするためです。揃っていないと、VLAN 10 の通信がいったん CORE-SW02 に上がり、Po1 を横切って CORE-SW01（HSRP アクティブ）へ流れます。</p>`,
    qa: [
      `<b>設問1（既定値のままのリスク）</b> 正解は ACC-SW01 です。プライオリティが全台 32768+10 で同じなので MAC で決まり、0019.e7a0.1100 が最小です。ルートは必ず 1 台選ばれるので「選出されない」はありません。アクセスがルートになると、ACC-SW02・03 の通信がコアから ACC-SW01 を経由する形になり、1G のアップリンクに集中します。`,
      `<b>設問2（ルートの設計値）</b> CORE-SW01 に <code>spanning-tree vlan 10 priority 4096</code>、<code>spanning-tree vlan 20 priority 8192</code>、CORE-SW02 はその逆が模範解答です。値は 4096 の倍数しか入りません。<code>root primary</code> マクロは「その時点のルートより少し小さい値（多くは 24576）」を入れるだけなので、後から 24576 未満の機器がつながると負けます。値を明示しておけば、設計書と実機の突合もしやすくなります。`,
      `<b>設問3（ブロッキングの予測）</b> 正解は「CORE-SW02 へのアップリンク」です。上の計算のとおり CORE-SW01 直結が 4、CORE-SW02 経由が 7 なので、CORE-SW02 側が代替ポートになります。VLAN 20 では逆になり、2 本のアップリンクに VLAN ごとに負荷が分かれます。「両方フォワーディング」はループ、「両方ブロッキング」は ACC-SW02 の孤立で、どちらも STP が正常なら起きません。`,
      `<b>設問4（エッジポートの保護）</b> 正解は PortFast と BPDU Guard です。PortFast で端末接続時の Listening/Learning 待ち（従来 STP で約 30 秒、DHCP のタイムアウト原因）をなくし、BPDU Guard で端末ポートにスイッチがつながったら err-disable にします。Root Guard はコアのダウンリンク（アクセス方向）に入れて、配下からルートを奪われないようにするもので、端末ポートの設定ではありません。アクセスで priority 0 を入れたら、そのアクセスがルートになってしまいます。`,
      `<b>設問5（試験設計）</b> 正解は「ルートポートを抜線して、連続 ping の断時間・代替ポートの FWD 遷移・復旧時の切り戻りを確認する」です。全ポート FWD は、冗長構成ではループの兆候です。CORE-SW01 の再起動は試験項目として有効ですが、「復旧後に疎通があれば OK」では断時間と期待値が定義されていません。hello 間隔の確認は設定値の確認で、収束の試験にはなりません。RSTP の代替ポートからの切替は、リンクダウン検知から 1 秒未満が目安です。`,
    ],
    field: `<ol><li>設計書に VLAN ごとの「ルート／セカンダリルート／プライオリティ値」と「HSRP のアクティブ」を同じ表で書きます。</li>
<li>導入時に <code>show spanning-tree root</code> で全 VLAN のルートが設計どおりか、各アクセスの <code>show spanning-tree vlan X</code> でルートポートと代替ポートが予想どおりかを確認します。</li>
<li>障害試験ではアップリンク抜線・コア再起動・コア間 Po のメンバー断を行い、端末から GW への連続 ping で断時間を測ります。</li>
<li>新しいスイッチを追加するときは、プライオリティを 32768 より大きく（例: 61440）するか、少なくともコアより大きいことを確認してから接続します。</li></ol>`,
    pit: [
      `「32768 のままでもコアの MAC が小さいはず」と思い込む。機種の世代や筐体によって MAC はまちまちです。`,
      `<code>root primary</code> マクロで済ませ、設計書に値が残らない。`,
      `HSRP のアクティブだけを VLAN ごとに分け、STP のルートを揃え忘れる。コア間リンクに無駄な往復が発生します。`,
      `端末ポートに PortFast だけ入れて BPDU Guard を入れない。持ち込みスイッチやループで STP が揺れます。`,
      `コア間をリンク 1 本にする。そのリンクが落ちると STP の再計算が全 VLAN で走るので、LAG にします。`,
    ],
    ref: `<ul><li><code>spanning-tree vlan 10 priority 4096</code>、<code>show spanning-tree root</code>、<code>show spanning-tree vlan 10</code></li>
<li><code>spanning-tree portfast</code>、<code>spanning-tree bpduguard enable</code>、<code>spanning-tree guard root</code></li>
<li>IEEE 802.1D（STP）、IEEE 802.1w（RSTP、現在は 802.1D-2004 に統合）、Cisco Rapid PVST+</li></ul>`,
  },

  'stp-root-moved': {
    why: `<p>CORE-SW01 には設計書どおりのプライオリティが入っておらず、全台 32768 のままでした。そこへ MAC 0011.2133.5e00 の中古スイッチ WH-SW01 がつながり、ブリッジ ID が一番小さくなったので VLAN 10・20 のルートを奪いました（ログの ROOTCHANGE、ルートの Address、Cost 8、Root Port Gi1/0/24）。</p>
<p>ルートが倉庫側に移ると、各スイッチはルートまでの最短経路を選び直します。CORE-SW01 自身も倉庫方向の Gi1/0/24 をルートポートにし、Gi1/0/2 を代替ポートにしました。本社の通信は、倉庫を経由する遠回りの経路を通ることになり、1G のリンクが 900Mbps 超で飽和していました。トポロジ変更のたびに MAC テーブルもフラッシュされ、一時的なフラッディングが起きます。「全体的に遅い」「Web 会議が途切れる」はその結果です。</p>
<p>物流担当が 2 本つないだことで WH-SW01 と ACC-SW05 の間にループもできていますが、こちらは STP がブロックしているのでストームにはなっていません。</p>`,
    qa: [
      `<b>設問1（事実の確認）</b> 正しいのは「ルートが WH-SW01 になっている」「CORE-SW01 にプライオリティが設定されていない」「Gi1/0/24 がルートポートで大量のトラフィックが流れている」の 3 つです。<code>show spanning-tree vlan 10</code> に「Spanning tree enabled protocol rstp」と出ているので STP は動いています。`,
      `<b>設問2（ルートの奪還）</b> <code>spanning-tree vlan 10,20 priority 4096</code> のように値を明示します。<code>root primary</code> マクロは 24576 を入れるので WH-SW01（32768）には勝てますが、後から 24576 未満の機器が来たら負けるため不合格にしています。投入するとまたトポロジ変更が起きますが、障害中なので即時実施が妥当です。投入後は <code>show spanning-tree root</code> で Root Port が空欄（自分がルート）になったことを確認します。`,
      `<b>設問3（コア側の再発防止）</b> CORE-SW01 Gi1/0/24 に <code>spanning-tree guard root</code> を入れます。このポートで自分より優位な BPDU を受けると、ポートを root-inconsistent（ブロック）にし、優位な BPDU が止まると自動で戻ります。BPDU Guard と違い、配下にスイッチがあること自体は許します。`,
      `<b>設問4（運用面の再発防止）</b> 正しいのは「エッジポートに BPDU Guard を全面適用」「設計値と実機の定期突合」「機器持ち込みのルール周知」です。STP を無効にすると、今回のように 2 本つながれた時点でブロードキャストストームになり、全断します。`,
    ],
    field: `<ol><li>「全体的に遅い」「複数部署から一斉に」という申告では、まず <code>show spanning-tree root</code> でルートの位置を確認します。数秒で済み、STP 起因かどうかがすぐ分かります。</li>
<li><code>show logging | include SPANTREE</code> の ROOTCHANGE と時刻、<code>show spanning-tree detail</code> のトポロジ変更回数と発生元ポートで、変化の起点をたどります。</li>
<li>ルートを取り戻したら、WH-SW01 を撤去（または切り離し）し、Root Guard を入れます。</li>
<li>最後に設計書と実機の突合をして、同じように抜けている設定が他にないか確認します。</li></ol>`,
    pit: [
      `「設計書ではルートは CORE-SW01」と信じて、実機の確認を後回しにする。`,
      `ルートを奪った機器のポートを先に shutdown してしまい、何が起きたかの記録（ログ、トポロジ変更の起点）を取らない。止血が先でも、ログは控えておきます。`,
      `Root Guard をアクセスの端末ポートに入れる、またはコアのコア間リンク（正規のルート方向）に入れてしまい、正常な BPDU まで拒否する。`,
      `STP の問題を帯域不足と誤認し、回線増速の検討を始める。`,
    ],
    ref: `<ul><li><code>show spanning-tree root</code>、<code>show spanning-tree vlan 10 detail</code>、<code>show logging | include SPANTREE</code></li>
<li><code>spanning-tree vlan 10,20 priority 4096</code>、<code>spanning-tree guard root</code>、<code>show spanning-tree inconsistentports</code></li>
<li>IEEE 802.1D / 802.1w</li></ul>`,
  },

  'lag-member-suspended': {
    why: `<p>EtherChannel は複数のポートを 1 本の論理リンクとして扱うので、メンバーは同じ条件でないと束ねられません。速度、デュプレックス、アクセス／トランクのモード、許可 VLAN、ネイティブ VLAN などが Po と一致している必要があります。先月の作業で Gi0/2 だけ許可 VLAN を 10,20 に変えたため、ログに「vlan mask is different」と出て Gi0/2 が suspended（s）になりました。</p>
<p>LAG は 1 本残っていれば通信できるので、利用者からの苦情は出ません。帯域が 2G から 1G に減り、冗長もなくなった状態が 1 か月続いていました。<code>show interfaces Po1 | include BW</code> の 1000000 Kbit/sec が、メンバー 1 本分であることを示しています。</p>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「Gi0/2 の許可 VLAN が Po1／Gi0/1 と違う」です。ログと running-config の比較で確定します。LACP モードの不一致なら両方 active なので当てはまりません（on と active の組み合わせなら、そもそもネゴが成立しません）。速度が 100M なら <code>show interfaces status</code> に出ますし、ログの理由も違います。DIST-SW01 側も LACP で Gi1/0/5 が束ねられているので、LACP 無効ではありません。`,
      `<b>設問2（修正）</b> Po1 か Gi0/2 で許可 VLAN を 10,20,30 に揃えます。おすすめは <code>interface Po1</code> 側で設定することです。Po に入れた設定は全メンバーに反映されるので、メンバー間の不整合が起きません。修正後は ACC-SW03 と DIST-SW01 の両方で <code>show etherchannel summary</code> を見て、両端とも (P) になったことを確認します。`,
      `<b>設問3（監視設計）</b> 正解は「メンバーの状態と Po の帯域、または EC 系の syslog」です。Po1 の ping は 1 本でも通るので検知できません。CPU や MTU は無関係です。SNMP なら Po の ifSpeed（ifHighSpeed）やメンバーの ifOperStatus、LACP の状態を監視します。`,
    ],
    field: `<ol><li>帯域が設計の半分、という時点で LAG のメンバー欠けを疑い、<code>show etherchannel summary</code> を両端で見ます。</li>
<li>フラグの読み方: P = 束ねられている、s = suspended（設定不整合）、I = stand-alone（相手が LACP を話していない）、D = down、H = ホットスタンバイ。</li>
<li>suspended なら <code>show logging | include EC</code> で理由を見て、メンバーと Po の running-config を比べます。</li>
<li>修正は Po 側で行い、作業後に両端の summary と Po の BW を確認します。</li></ol>`,
    pit: [
      `メンバーの物理ポートに個別に設定変更を入れる。運用ルールとして「メンバーは触らず Po で変更」と決めておきます。`,
      `LACP を使わず <code>channel-group 1 mode on</code> で組む。相手側の設定ミスや誤配線を検知できず、ループやブラックホールの原因になります。`,
      `冗長系の監視を疎通監視だけにする。冗長が欠けた状態は「通信できている」ので、別に監視しないと気付けません。`,
      `片側だけ直して確認する。対向の DIST-SW01 でも (P) になっているかを見ます。`,
    ],
    ref: `<ul><li><code>show etherchannel summary</code>、<code>show lacp neighbor</code>、<code>show interfaces Po1 | include BW</code>、<code>show logging | include EC</code></li>
<li><code>channel-group 1 mode active</code>（LACP）／ <code>mode passive</code></li>
<li>IEEE 802.1AX（旧 802.3ad、LACP）</li></ul>`,
  },
});
