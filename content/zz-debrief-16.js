// 解説: content/16-ops-lv1.js（Lv1 の運用作業）
NW.setDebriefs({
  'ops-alert-first-response': {
    why: `<p>アラートは「機器で何が起きたか」を知らせるだけで、「利用者が困っているか」は教えてくれません。一次対応で最初に決めるのはサービス影響の有無で、それによって連絡の手段と急ぎ具合が変わります。</p>
<div class="calc">リンクダウン: ACC-SW05 Gi1/0/50 ⇔ CORE-SW02 Gi1/0/5（同じリンクの両端、1 件の障害）
  残った系: ACC-SW05 Gi1/0/49 → CORE-SW01 Gi1/0/5 が connected、STP は Gi1/0/49 が Root FWD
  利用者側: MON01 → ACC-SW05 管理 IP 10.2.0.105 ping OK、2F 複合機 10.2.20.31 ping OK
  光: 両端とも Tx -2 dBm 前後（送っている）、Rx -40 dBm（届いていない）、flap なし
  → サービス影響なし・冗長なし → 30 分以内にメールとチケット（02:14 発生 → 02:44 まで）
FW01 CPU 85%: LOG-EXPORT（02:00 開始の定期ジョブ）、02:24 時点で 14〜15% に低下
  → 手順書の「02:00〜02:30 に 15 分以内に下がる」に当たる → 経過観察（記録のみ）</div>
<p>同じ時刻に複数のアラートが届いたら、まず「同じ事象の両端か」「別の事象か」を分けます。リンクの両端のアラートは 1 件の障害として扱い、時間帯も原因も違う FW01 の CPU は別件として判断します。</p>`,
    qa: [
      `<b>設問1（アラートごとの判断）</b> リンクダウンは「影響なし・メールとチケット」、FW01 は「影響なし・経過観察」です。影響なしと言えるのは、残った Gi1/0/49 が Root FWD で、利用者側の機器（2F の複合機）まで ping が通っているからです。ACC-SW05 の管理 IP への ping だけでは、スイッチ自体は生きていても利用者の VLAN が通っているかまでは分かりません。FW01 は CPU が上がっている時間帯と、LOG-EXPORT という原因のプロセスと、下がってきていることの 3 つを見て、手順書の経過観察の条件に当てはまることを確かめます。`,
      `<b>設問2（連絡文）</b> 手順書にある 6 項目（発生時刻・対象・影響・確認したこと・未確認のこと・次の連絡予定）を、受け取った人が電話で聞き返さなくて済むように書きます。件名に「サービス影響なし」を入れると、受け取った SE が読む前に急ぎ具合を判断できます。「冗長なしの状態」と書き、もう片系が落ちたら電話する、と次の動きを決めておくことも大事です。FW01 の件は別件として 1 行で添え、記録に残します。`,
      `<b>設問3（翌朝までに見ておくこと）</b> 正解は 1・2・4 です。片系断の間は、残った系（ACC-SW05 Gi1/0/49 ⇔ CORE-SW01 Gi1/0/5）のアラートが 2F 全断に直結するので、メールではなく電話の対象になります。チケットには再確認の時刻と結果を追記し、作業予定表で残った系に触る作業がないかを確認します。3 の shutdown / no shutdown は手順書にない操作で、監視当番が独断でやると、万一残った系に影響したときに説明できません。`,
    ],
    field: `<ol><li>アラートを受けたら、最初に時刻を確認し、手順書の連絡期限（今回は発生から 30 分）を計算しておきます。</li>
<li>同じ時刻のアラートをまとめ、リンクの両端・同じ機器の関連するアラートは 1 件として扱います。</li>
<li>残った系の状態（status、STP、ルーティング）と、利用者側の機器への疎通を確認して、サービス影響を判断します。</li>
<li>手順書の連絡手段で連絡し、チケットを起票します。電話した場合も、内容はチケットに残します。</li>
<li>次の連絡予定の時刻に再確認し、チケットに追記します。状況が変わったら（残った系もダウン、利用者からの申告など）連絡手段を上げます。</li></ol>`,
    pit: [
      `Critical のアラートだからと、影響を確かめずに夜中に電話する。手順書の判断基準は重要度ではなくサービス影響です。`,
      `機器の管理 IP に ping が通ることだけで「影響なし」と判断する。利用者の VLAN や GW まで確かめます。`,
      `リンクの両端のアラートを 2 件の障害として別々に連絡し、受け取った人を混乱させる。`,
      `定期ジョブの CPU 上昇を毎回エスカレーションする。逆に、時間帯を外れた上昇や下がらない場合は、経過観察で済ませずに連絡します。`,
      `原因を調べようとして、手順書にない操作（shutdown、clear、reload）をする。`,
    ],
    ref: `<ul><li><code>show interfaces status</code>、<code>show spanning-tree vlan &lt;VLAN&gt;</code>、<code>show logging | include &lt;IF&gt;</code>、<code>show interfaces &lt;IF&gt; transceiver detail</code></li>
<li><code>show standby brief</code>（GW がどちらにあるか）</li>
<li><code>show processes cpu sorted</code>、<code>show processes cpu history</code></li></ul>`,
  },
  'ops-rma-replace': {
    why: `<p>故障機の交換（RMA）は、「同じ型番の箱を入れる」だけでは終わりません。OS・設定・配線の 3 つを故障前と同じにし、最後に故障前の状態と比べて一致したことを確かめて完了です。</p>
<div class="calc">代替機: C9200L-48P、IOS XE 17.6.4（台帳は 17.9.4）、ホスト名 Switch、設定なし
1. OS: install add file flash:cat9k_lite_iosxe.17.09.04.spa.bin activate commit → 再起動 → 17.9.4
2. 設定: copy tftp://10.99.0.10/ACC-SW08-confg running-config → write memory
   （17.6.4 のまま流すと 2 行が受け付けられない: power inline police action errdisable など）
3. 配線: タグのとおり Gi1/0/1〜16、47、48 を挿す
4. 比較: 故障前 connected 19 ポート（1〜17、47、48）→ 交換後 18 ポート、Gi1/0/17 だけ notconnect
   → 作業員が確認: タグの取れたケーブルが床に落ちていた → Gi1/0/17 に挿して connected</div>
<p>順番には理由があります。OS の更新は再起動を伴うので、保存していない設定は消えます。古い OS で設定を流すと、そのバージョンにないコマンドが落ちます。工場出荷時の設定のままケーブルを挿すと、全ポートが VLAN 1 で 2 台のコアにつながります。</p>`,
    qa: [
      `<b>設問1（交換作業の順番）</b> 型番・OS の確認 → OS を合わせる → 設定を戻して保存 → ケーブルを挿す → 故障前と比べる、の順です。OS を後にすると、戻した設定を保存していなければ再起動で消え、保存していても古い OS で入らなかった行は戻りません。ケーブルを先に挿すと、設定が入る前の代替機がネットワークにつながってしまいます。`,
      `<b>設問2（OS を合わせる）</b> <code>show version</code> で 17.6.4 を確認し、<code>show flash: | include .bin</code> で 17.09.04 のイメージがあることを確かめてから <code>install add file … activate commit</code> を実行します。代替機は保守ベンダーの在庫にあった時点の OS で届くので、台帳のバージョンと違うことが普通です。`,
      `<b>設問3（設定を戻す）</b> <code>copy tftp://10.99.0.10/ACC-SW08-confg running-config</code> の後に <code>write memory</code> で保存します。<code>copy … startup-config</code> の後に <code>reload</code> する方法でも構いません。確認はホスト名と、ログ・SNMP の送信先が入ったことです。送信先が入っていないと、交換後の機器が監視から外れたままになります。`,
      `<b>設問4（交換前との違い）</b> Gi1/0/17 です。業務席の 1〜16 とアップリンクの 47・48 は connected に戻りましたが、故障前に複合機がつながっていた 17 だけ notconnect です。交換作業の前に故障前の状態の記録（監視サーバのデータや、定期取得の show コマンド）を探しておくと、この比較ができます。`,
      `<b>設問5（元の状態に戻す）</b> 作業員に Gi1/0/17 のケーブルを確認してもらうと、タグが取れたケーブルが床に落ちていました。複合機につながっていることを確かめて Gi1/0/17 に挿し、connected・a-100（複合機は 100M）になったことを確認します。`,
    ],
    field: `<ol><li>作業前: 代替機の型番、台帳の OS バージョン、最新の設定バックアップ、故障前の状態の記録をそろえます。</li>
<li>現地: 作業員に代替機をラックに取り付けて電源を入れてもらい、コンソールをつなぎます。ケーブルはまだ挿しません。</li>
<li>OS を台帳に合わせ、設定を戻して保存します。<code>show running-config</code> でホスト名・管理 IP・ログ・SNMP を確認します。</li>
<li>作業員にタグのとおりケーブルを挿してもらい、<code>show interfaces status</code>、<code>show cdp neighbors</code> を故障前と比べます。</li>
<li>違いがあれば作業員と一緒に確認し、一致したら監視で機器が見えていることを確認します。</li>
<li>作業記録に旧機と代替機のシリアル番号を残し、台帳を更新します。故障機は手順に沿ってベンダーに返送します。</li></ol>`,
    pit: [
      `代替機の OS を確認せずに設定を流し、受け付けられなかった行に気付かない。`,
      `設定を running-config に流したまま保存せず、OS の更新や停電で消える。`,
      `ケーブルを挿す前に設定を入れ忘れ、VLAN 1 のまま 2 台のコアにつながる。`,
      `「設定が入って、アップリンクが上がった」で完了にする。複合機や電話のように、故障前に何がつながっていたかを比べないと気付けません。`,
      `台帳のシリアル番号を更新し忘れ、次の故障のときに保守契約の確認で手間取る。`,
    ],
    ref: `<ul><li><code>show version</code>、<code>show inventory</code>、<code>show flash:</code></li>
<li><code>install add file &lt;イメージ&gt; activate commit</code>（IOS XE のインストールモード）</li>
<li><code>copy tftp://&lt;サーバ&gt;/&lt;ファイル&gt; running-config</code>、<code>write memory</code></li>
<li><code>show interfaces status</code>、<code>show cdp neighbors</code></li></ul>`,
  },
  'ops-standard-change': {
    why: `<p>定型変更は「手順書どおりに打つ」だけでなく、手順書の事前確認で「前提と違う」ことに気付いたら止まるところまでが作業です。依頼書・台帳・実際の接続は、ずれていることがよくあります。</p>
<div class="calc">依頼: Gi1/0/21・22 を VLAN 20 → 30（3F-21、3F-22 の席）
事前確認: Gi1/0/21 description 3F-21、VLAN 20、MAC 1 個（PC）→ 前提どおり
          Gi1/0/22 description 3F-MFP-02、VLAN 20、MAC 1 個（複合機メーカーの MAC）→ 前提と違う
判断: Gi1/0/21 だけ作業、Gi1/0/22 は保留して依頼者に確認
事後確認: PC-3F21 で ipconfig /renew → 10.3.30.64 取得 → ping 10.3.30.1 OK → write memory</div>
<p>Gi1/0/22 を依頼書どおり変更すると、営業部の複合機が経理の VLAN に移り、営業部から印刷できなくなります。依頼書が間違っているのか、台帳が古いのかは作業者には分からないので、依頼者に確認します。</p>`,
    qa: [
      `<b>設問1（事前確認の記録）</b> Gi1/0/21 は 3F-21 / VLAN 20 / MAC 1 個、Gi1/0/22 は 3F-MFP-02 / VLAN 20 / MAC 1 個です。<code>show interfaces description</code>、<code>show interfaces status</code>、<code>show mac address-table interface</code> で確認します。MAC の OUI（先頭 3 オクテット）を見ると、PC か複合機かの見当もつきます。`,
      `<b>設問2（Gi1/0/22 をどうするか）</b> 正解は「Gi1/0/22 は作業せず依頼者に確認、Gi1/0/21 は作業してよい」です。手順書の「依頼書の内容と違う場合は作業せず、依頼者に確認する」に当たります。前提どおりの 21 まで止めると、依頼者の席替えが遅れるだけです。複合機を別ポートに移すのは依頼にない作業で、営業部への影響も確認していません。`,
      `<b>設問3（Gi1/0/21 の変更と事後確認）</b> <code>interface Gi1/0/21</code> → <code>switchport access vlan 30</code> で変更し、PC で <code>ipconfig /renew</code> の後に <code>ping 10.3.30.1</code> で GW への疎通を確かめ、<code>write memory</code> で保存します。<code>interface range Gi1/0/21 - 22</code> でまとめて変更すると、複合機のポートまで変わってしまいます。`,
      `<b>設問4（作業記録と完了連絡）</b> 実施したこと（21 を 30 に変更・保存・事後確認の結果）と、実施しなかったこと（22）とその理由、依頼者にお願いしたいこと（3F-22 の席のポート番号）を分けて書きます。「一部保留」を件名に入れると、依頼者が完了したと思い込むのを防げます。`,
    ],
    field: `<ol><li>作業前日までに依頼書と台帳を突き合わせ、ずれがあればその時点で依頼者に確認します。</li>
<li>作業当日、事前確認の結果（description・状態・VLAN・MAC）を記録します。前提と違えばそのポートは作業しません。</li>
<li>1 ポートずつ設定を入れ、変更後の VLAN と MAC の学習を確認します。</li>
<li>端末で IP アドレスを取り直してもらい、GW への疎通を確かめます。</li>
<li>保存し、作業記録を書いて依頼者に連絡します。保留したものは次の作業日を調整します。</li></ol>`,
    pit: [
      `依頼書のポート番号だけを見て、description や MAC を確認しない。`,
      `<code>interface range</code> で複数ポートをまとめて変更し、1 つだけ前提が違うことに気付かない。`,
      `VLAN を変えただけで完了にする。PC は古いアドレスのままで、利用者から「つながらない」と連絡が来ます。`,
      `保留したことを作業記録に書かず、依頼者は 2 席とも終わったと思っている。`,
    ],
    ref: `<ul><li><code>show interfaces status</code>、<code>show interfaces description</code>、<code>show mac address-table interface &lt;IF&gt;</code></li>
<li><code>switchport access vlan &lt;VLAN&gt;</code>、<code>write memory</code></li>
<li>PC: <code>ipconfig /renew</code>、<code>ping &lt;GW&gt;</code></li></ul>`,
  },
});
