// 解説: content/06-ha-ops.js
NW.setDebriefs({
  'hsrp-track-failover': {
    why: `<p>HSRP は、同じ VLAN にいる 2 台が hello を交換し、priority の高い方が Active として仮想 IP（10.1.10.1）と仮想 MAC に応答する仕組みです。HSRP が見ているのは「相手の hello が届くか」だけで、アップリンクが切れて自分がインターネットに出られなくなっても、VLAN10 の SVI が生きている限り Active のままです。</p>
<p>トラッキングは「指定した IF や IP SLA が落ちたら priority を下げる」機能です。ただし priority が下がっても、相手（Standby）に preempt が無いと「今の Active が生きている限り奪わない」ので切り替わりません。切替には「下げる側のトラッキング」と「奪う側の preempt」の両方が必要です。</p>
<div class="calc">修正前  CORE-SW01 110（track なし）  CORE-SW02 100（preempt なし）→ SW01 が Active のまま
track のみ CORE-SW01 110 − 20 = 90 < 100、でも SW02 に preempt なし → 切り替わらない
両方     CORE-SW01 90  CORE-SW02 100 + preempt → SW02 が Active
         USER-PC の tracert 1 ホップ目が 10.1.10.2 → 10.1.10.3 に変わる
decrement は「相手の priority を確実に下回る値」: 110 − 10 = 100 は同点 → IP の大きい方が勝つので不確実</div>`,
    qa: [
      `<b>設問1（一つ目の原因）</b> 正解は「CORE-SW01 にトラッキングが無く priority が下がらない」です。hello タイマは切替の速さに関係するだけで、切り替わらない理由にはなりません。CORE-SW02 の priority 100 は設計どおりです。仮想 IP は両機で 10.1.10.1 に揃っています。`,
      `<b>設問2（設計どおりに切り替える）</b> CORE-SW01 に <code>track 1 interface Gi1/0/48 line-protocol</code> と <code>standby 10 track 1 decrement 20</code>、CORE-SW02 に <code>standby 10 preempt</code> を入れます。片方だけでは切り替わりません。decrement を 10 にすると 100 対 100 の同点になり、IP アドレスの大きい方（.3 の SW02）が勝つので今回はたまたま切り替わりますが、設計としては不確実なので 11 以上にします。`,
    ],
    field: `<ol><li>FHRP の設計書には「何を監視して（トラッキング対象）」「いくつ下げて」「相手が preempt で奪う」の 3 点を書きます。</li>
<li>トラッキング対象はアップリンクの line-protocol が基本です。上流の機器の先で切れるケースまで拾いたいときは、IP SLA で上流の宛先に ping を打ち、その結果を track します。</li>
<li>preempt は両機に入れ、<code>preempt delay minimum 60</code> などで起動直後のルーティング・STP の収束を待ってから奪うようにします。</li>
<li>HSRP の Active と STP のルートブリッジを同じ機器にそろえ、トラフィックが無駄に機器間リンクを渡らないようにします。</li>
<li>試験は、端末から連続 ping を打ちながら障害と復旧の両方を行い、断時間を記録します。</li></ol>`,
    pit: [
      `トラッキングだけ入れて、相手の preempt を忘れる。`,
      `decrement を相手との差ちょうど（同点になる値）にする。`,
      `preempt delay を入れず、復旧直後のまだ経路が無い状態で奪い返してブラックホールを作る。`,
      `HSRP のバージョン（v1/v2）やグループ番号が両機で違い、両方 Active になる。`,
    ],
    ref: `<ul><li><code>show standby brief</code>、<code>show standby vlan 10</code>、<code>show track</code></li>
<li><code>track 1 interface Gi1/0/48 line-protocol</code>、<code>standby 10 track 1 decrement 20</code>、<code>standby 10 preempt delay minimum 60</code>、<code>track 2 ip sla 2 reachability</code></li>
<li>RFC 2281（HSRP）、RFC 5798（VRRPv3）</li></ul>`,
  },

  'test-failover-plan': {
    why: `<p>冗長化の試験は「切り替わったか」だけでなく、「何秒で切り替わったか」を数値で判定します。端末から一定間隔で ping を打ち続け、損失した数 × 間隔で断時間を出します。期待値は、各プロトコルが障害を検知するまでの時間から計算します。</p>
<div class="calc">ping 間隔 0.2 秒 = 5 pps → 損失 1 発 = 0.2 秒
HSRP（hold 3 秒）  機器の電源断 → 相手は hello が 3 秒途絶えて検知 → 3 × 5 = 最大 15 発
OSPF（dead 40 秒） リンクが up のままの網内断 → 40 秒後に検知 → 40 × 5 = 最大 200 発
LACP メンバ断      リンクダウンで即時にハッシュ再計算 → 0〜数発
WAN 物理断         リンクダウンで即時に OSPF 隣接ダウン → 数発
結果 C: 85 発 = 85 ÷ 5 = 17 秒 → preempt で戻った瞬間に 17 秒止まっている = NG</div>
<p>リンクダウンを伴う障害は機器がすぐ気付きますが、リンクが up のまま先で切れる障害は、hello などのタイマが切れるまで気付けません。この差を期待値に反映します。</p>`,
    qa: [
      `<b>設問1（手順の組み立て）</b> 正解は「事前状態取得 → 計測開始 → 障害 → 切替後の状態取得 → 復旧 → 切り戻り後の状態取得 → 事前との比較」です。計測を障害の後に始めると断時間が測れません。ログを後でまとめて見る方法は、どの時点の状態か分からなくなります。最後に事前状態と比べて「元どおりに戻ったか」を確認しないと、E のような取り残しを見逃します。`,
      `<b>設問2（期待値 1）</b> 15 発です。電源断では hello が止まり、Standby 側は hold time 3 秒で引き継ぎます。3 秒 × 5 pps = 15 発。実際は Gratuitous ARP でスイッチの MAC アドレステーブルが更新されるまでの時間などが加わるので、判定基準は「15 発程度以内」のように幅を持たせます。`,
      `<b>設問3（期待値 2）</b> 200 発です。網内断ではリンクが up のままなので、OSPF の dead interval 40 秒が切れるまで隣接が落ちず、その間は切れた回線に送り続けます。40 秒 × 5 pps = 200 発。業務で許容できないなら、BFD（数百 ms で検知）か OSPF タイマ短縮を設計段階で入れます。`,
      `<b>設問4（結果判定）</b> NG は C と E です。A（LACP 1 本で 1 発）、B（電源断で 14 発 < 15）、D（物理断で 3 発）は期待値の範囲です。C は preempt delay 60 秒で戻ったこと自体は設計どおりですが、戻った瞬間に 17 秒止まっています。CORE-SW01 の経路や STP が戻りきっていない、delay が足りない、などを調べます。E は preempt があるのに CORE-SW01 に戻っておらず、設定か試験手順に問題があります。`,
      `<b>設問5（試験の網羅性）</b> 正解は「冗長要素（機器・リンク・プロトコル）を列挙し、障害と復旧の組み合わせで項目化する」です。過去事例やベンダー推奨は抜けを補う材料として使います。ランダムな抜線では、試験していない組み合わせが分かりません。`,
    ],
    field: `<ol><li>構成図から冗長要素を全部書き出します（コア 2 台、LACP メンバ、コア間リンク、WAN 2 回線、電源 2 系統など）。</li>
<li>要素ごとに「障害」と「復旧」の試験を作り、操作方法（抜線、shutdown、電源断）、計測方法、期待値（数値）、判定基準、確認コマンドを書きます。</li>
<li>期待値はタイマ値から計算し、根拠も書いておきます（例: HSRP hold 3 秒 × 5 pps = 15 発）。</li>
<li>試験中は事前・障害中・復旧後の 3 時点で <code>show standby brief</code>、<code>show spanning-tree</code>、<code>show ip route</code> などを取得し、エビデンスとして残します。</li>
<li>NG が出たら、その場で原因を推定して再試験するか、持ち帰るかを試験責任者が判断します。</li></ol>`,
    pit: [
      `「切り替わったので OK」と、断時間を測らずに判定する。`,
      `障害試験だけ行い、復旧（切り戻り）試験をしない。復旧時の方が断が長いことはよくあります。`,
      `物理断と網内断を同じ期待値で扱う。`,
      `ping の間隔を 1 秒で打ち、1 秒未満の断を測れない。`,
    ],
    ref: `<ul><li>Windows: <code>ping -t</code>（間隔 1 秒固定）。0.2 秒間隔は専用ツールや Linux の <code>ping -i 0.2</code></li>
<li><code>show standby brief</code>、<code>show etherchannel summary</code>、<code>show ip ospf neighbor</code>、<code>show logging</code></li>
<li>RFC 5880（BFD）</li></ul>`,
  },

  'test-procedure-review': {
    why: `<p>作業手順書のレビューは、「書いてあるコマンドが正しいか」と「書いていないことに抜けがないか」の両方を見ます。特に、既存の通信に影響するコマンドと、事前確認・事後確認・切り戻しの有無が重要です。</p>
<div class="calc">手順 4: switchport trunk allowed vlan 60
  実行前 Gi1/0/6 の許可 VLAN: 例えば 1,10,20
  実行後 Gi1/0/6 の許可 VLAN: 60 だけ（置き換え）→ 6F 既存の VLAN 10, 20 が全断
正しくは switchport trunk allowed vlan add 60 → 1,10,20,60</div>
<p>手順書の「影響: なし」は、作業内容から影響範囲を考えた結果として書くものです。営業時間中に既存トランクを触る作業で、根拠なしに「影響なし」と書くのはリスク評価をしていないのと同じです。</p>`,
    qa: [
      `<b>設問1（指摘事項）</b> name を付けている以外のすべてが指摘対象です。add 漏れによる既存 VLAN の切断、事前確認なし、事後確認なし（既存 VLAN の確認も含む）、切り戻し手順と判断基準なし、DHCP リレーなど付帯設定の漏れの可能性、営業時間中なのに影響なしとした根拠なし。「問題があれば都度判断する」は、判断基準が無いのと同じです。`,
      `<b>設問2（手順の修正）</b> <code>switchport trunk allowed vlan add 60</code> です。手順書には、実行前後に <code>show interfaces Gi1/0/6 trunk</code> で許可 VLAN を確認する行も入れます。`,
      `<b>設問3（切り戻し判断）</b> 正解は「事前に決めた判断時刻・基準に従って切り戻す。延長するなら既存影響が無いことを確認したうえで承認を得る」です。作業者 1 人の判断で枠を超えると、影響が出たときの連絡や責任の範囲が崩れます。翌日に回すなら、中途半端な設定を残さず切り戻してからにします。再起動は原因不明のまま影響を広げるだけです。`,
    ],
    field: `<ol><li>手順書の型: 概要（目的・日時・影響範囲・作業者と確認者）→ 事前準備（コンフィグのバックアップ、事前状態の取得）→ 作業手順（投入コマンドを全文、各手順の確認ポイント）→ 事後確認（新規の確認 + 既存の非劣化確認）→ 切り戻し手順と判断基準（時刻・条件・承認者）→ 連絡体制。</li>
<li>レビューでは、既存設定を「置き換える」コマンド（allowed vlan、ip address、ACL の再作成など）を重点的に探します。</li>
<li>VLAN 追加のような定型作業は、付帯設定（HSRP、helper-address、ACL、NAT、監視登録）をチェックリスト化して手順書テンプレートに入れておきます。</li>
<li>営業時間中の作業は 2 名体制（作業者と確認者）を基本にします。</li></ol>`,
    pit: [
      `コマンドの文法だけ見て、既存への影響を見ない。`,
      `事後確認で新 VLAN の疎通だけ見て、既存 VLAN の確認を省く。`,
      `切り戻し手順を「逆のコマンドを入れる」とだけ書き、具体的なコマンドを書かない。`,
      `作業者が 1 人で、投入ミスに誰も気付けない。`,
    ],
    ref: `<ul><li><code>show interfaces Gi1/0/6 trunk</code>、<code>show vlan brief</code>、<code>show running-config interface Vlan60</code></li>
<li><code>switchport trunk allowed vlan add / remove</code></li>
<li>ITIL の変更管理（変更要求、承認、切り戻し計画）</li></ul>`,
  },

  'final-branch-smb': {
    why: `<p>原因が 2 つ重なった障害です。1 つ目は経路、2 つ目は ACL で、どちらも「一部の宛先・一部の送信元だけ」に効く設定でした。</p>
<div class="calc">1 つ目: HQ-RT01 の最長一致
  10.0.100.20 → 10.0.100.16/28（static → 撤去済み旧 FW 10.0.99.254）/28 が /24 より長いので優先 → 届かない
  10.0.100.10 → /28 の範囲（.16〜.31）外 → OSPF の 10.0.100.0/24 → 届く
  /28 = 16 アドレス: 10.0.100.16〜10.0.100.31 に .20 は含まれ、.10 は含まれない
2 つ目: HQ-CORE01 の SERVER-PROTECT（Vlan100 の out）
  172.16.20.15 → 10.0.100.20:445
  10 permit 10.0.0.0/16 → 不一致（送信元 172.16.x）
  20 permit 172.16.10.0/24 → 不一致（京都だけ）
  30 permit 443 → 不一致　40 permit icmp → 不一致（TCP）
  50 deny ip any any log → 一致 → ログに denied 172.16.20.15(51022) -> 10.0.100.20(445)</div>
<p>1 つ目を直すと ping は通る（ACL の 40 行目で ICMP は許可）ので、「直った」と思いやすい状態になります。アプリと同じポートで確認して初めて 2 つ目が見えます。</p>`,
    qa: [
      `<b>設問1（第 1 の原因）</b> 正解は「撤去済み旧 FW 宛ての暫定スタティック /28 が最長一致で優先される」です。OSPF の /24 は受信していて、10.0.100.10 は OSPF で届いています。CPU 高負荷や WAN 断なら、ポータルにも届かないはずです。tracert が 2 ホップ目（HQ-RT01）の後で止まるのも、HQ-RT01 が誤った方向に送っているためです。`,
      `<b>設問2（第 1 の原因を除去）</b> <code>no ip route 10.0.100.16 255.255.255.240 10.0.99.254</code> で暫定経路を消し、OSPF の /24 に任せます。ネクストホップを 10.0.0.2 に向け直しても動きますが、不要な経路が残り、次の変更でまた事故の元になります。`,
      `<b>設問3（第 2 の原因を除去）</b> HQ-CORE01 の SERVER-PROTECT に <code>25 permit tcp 172.16.20.0 0.0.0.255 host 10.0.100.20 eq 445</code> を、deny（50 行目）より前に挿入します。シーケンス番号を省略すると 60 番になり、deny の後ろで効きません。ACL を丸ごと消すとサーバ保護が外れます。<code>permit ip any any</code> を入れるのも保護ポリシー違反です。実務では、神戸からの SMB 利用が本当に承認されたものかを確認してから許可します。`,
      `<b>設問4（振り返り）</b> 正解は「範囲を持つ設定（最長一致・ACL）を疑う」「変更履歴と発生時期を突き合わせる」「ping が通ってもアプリが通るとは限らない」の 3 つです。1 つ目を直した時点で完了報告すると、ユーザはまだ使えず、二度手間の報告になります。`,
    ],
    field: `<ol><li>症状の範囲を確定します。誰が（神戸）、どこへ（FS01 だけ）、何が（SMB、ping も）、いつから（今朝）。正常な比較対象（ポータル、京都）を見つけます。</li>
<li>tracert で止まる場所を見て、その機器で <code>show ip route</code> を正常な宛先と比べます。</li>
<li>経路が直ったら、アプリと同じポートで確認します（<code>Test-NetConnection -Port 445</code>）。ping だけで判断しません。</li>
<li>フィルタは <code>show access-lists</code> のマッチ数と、deny ログ（<code>show logging | include SEC</code>）で、どの行で落ちているかを確定します。</li>
<li>昨夜・先週の作業記録や <code>show archive log config all</code> を見て、症状と関係しそうな変更を洗い出します。</li>
<li>すべて直したら、ユーザ視点（神戸の PC から \\\\FS01 を開く）で最終確認し、京都など他拠点に影響が無いことも確認してから報告します。</li></ol>`,
    pit: [
      `1 つ直した時点で完了報告する。`,
      `ACL の deny を見つけて <code>permit ip any any</code> で解決する。`,
      `移行用の暫定設定を「後で消す」とだけ決めて、誰がいつ消すかを決めない。`,
      `京都は正常だから ACL は関係ない、と送信元の違いを見落とす。`,
    ],
    ref: `<ul><li><code>show ip route 10.0.100.20</code>、<code>show archive log config all</code>、<code>show access-lists SERVER-PROTECT</code>、<code>show logging | include SEC</code></li>
<li>Windows: <code>tracert -d</code>、<code>Test-NetConnection X -Port 445</code></li></ul>`,
  },
});
