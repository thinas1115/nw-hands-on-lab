// 解説: content/27-sub-gap-2.js（スキルツリーのサブの空の節 2/2）
NW.setDebriefs({
  'vswitch-vlan30-trunk': {
    why: `<p>仮想スイッチのポートグループに VLAN ID 1〜4094 を付けると（VST）、仮想スイッチが VM のフレームにタグを付けて物理 NIC から出します。物理スイッチのポートはトランクで、そのタグの VLAN を許可しておく必要があります。許可していない VLAN のフレームは物理スイッチで破棄され、VM の MAC アドレスも学習されません。物理スイッチのポートは up のままなので、「ポートは正常なのに VM だけ通信できない」形で現れます。</p>
<div class="calc">ESX01: esxcfg-vswitch -l → VM-VLAN30 の VLAN ID 30（VST）
SRV-SW1: show interfaces trunk → Gi1/0/1・Gi1/0/2 の許可 VLAN 20,99（30 がない）
SRV-SW1: show mac address-table vlan 30 → CORE1 の SVI（Gi1/0/48）だけ
→ 2 ポートに switchport trunk allowed vlan add 30 → APP-VM3 が Gi1/0/1 で学習され、ゲートウェイに届く</div>`,
    qa: [
      `<b>設問1（ポートグループの VLAN）</b> VLAN ID 30 の VST。仮想スイッチがタグ 30 を付けます。`,
      `<b>設問2（物理スイッチの側）</b> ESX01 向けの 2 ポートが VLAN 30 を許可していません。`,
      `<b>設問3（原因の特定）</b> SRV-SW1 の Gi1/0/1・Gi1/0/2 の許可 VLAN に 30 がない。`,
      `<b>設問4（修正）</b> <code>switchport trunk allowed vlan add 30</code> を 2 ポートに。<code>add</code> を忘れると 20 と 99 が消えます。`,
      `<b>設問5（2 ポートとも直す理由）</b> vmnic0 が切れると、APP-VM3 は vmnic1（Gi1/0/2）に移ります。`,
      `<b>設問6（ほかに確かめること）</b> ネイティブ VLAN との重なり、チーミングと EtherChannel の組み合わせ、同じホストの中の通信。`,
    ],
    field: `<ol><li>ポートグループを足す依頼を受けたら、そのホストのアップリンクがつながる物理スイッチのポートをすべて洗い出し、許可 VLAN に同じ VLAN を足します。</li>
<li>許可 VLAN を変えるときは <code>add</code> / <code>remove</code> を使い、作業の前後で <code>show interfaces trunk</code> を記録します。</li>
<li>変更の後、<code>show mac address-table vlan</code> で VM の MAC アドレスが学習されたことを確かめます。</li></ol>`,
    pit: [
      'ポートが up なので、物理スイッチには問題がないと判断する。',
      '<code>switchport trunk allowed vlan 30</code> と書き、ほかの VLAN を消す。',
      '今 VM が使っているアップリンクのポートだけを直し、切り替わった後に止まる。',
    ],
    ref: `<ul><li>ESXi: <code>esxcfg-vswitch -l</code>（ポートグループと VLAN ID）。SRV-SW1: <code>show interfaces trunk</code>、<code>show mac address-table vlan 30</code></li>
<li>調査メモ docs/research/l2/dc-vswitch.md（EST・VST・VGT、チーミング、よくある誤り）</li></ul>`,
  },
  'vxlan-underlay-mtu': {
    why: `<p>VXLAN は、元のフレームに外側の Ethernet・IP・UDP・VXLAN ヘッダを付けて送るので、IPv4 で外側のタグがなければ 50 バイト増えます。アンダーレイの IF の MTU が 1500 のままの区間があると、カプセル化した大きいパケットはその区間で破棄されます。リーフからスパインへは ECMP でフローごとに経路が決まるので、その区間を通るフローだけが止まります。</p>
<div class="calc">LEAF1: ping 10.255.0.2 source loopback0 df-bit packet-size 1550 → 0/5（このフローは SPINE1 を通る）
SPINE1: ping 10.1.1.1 df-bit packet-size 1550 → 5/5、ping 10.1.3.1 df-bit packet-size 1550 → 0/5
LEAF2 Eth1/49・SPINE1 Eth1/2: MTU 1500（標準は 9216）、両端が同じなので OSPF は FULL
→ 両端を mtu 9216 → 両方のスパインの区間で 1550 バイトが通る</div>`,
    qa: [
      `<b>設問1（症状から考える）</b> 大きいパケットだけが MTU の足りない区間で破棄され、ECMP でその区間を通るフローだけが止まります。`,
      `<b>設問2（どの区間か）</b> SPINE1 と LEAF2 の間です。`,
      `<b>設問3（MTU の値）</b> 1500。<code>mtu</code> の行がありません。`,
      `<b>設問4（OSPF が FULL の理由）</b> 両端が同じ 1500 なので、DBD の MTU の確認では食い違いになりません。`,
      `<b>設問5（修正）</b> SPINE1 Eth1/2 と LEAF2 Eth1/49 を <code>mtu 9216</code>。片側だけの間は隣接が外れます。`,
      `<b>設問6（作業の確認の項目）</b> MTU の値、DF ビットの大きい ping、OSPF と ECMP の経路。mtu-ignore では直りません。`,
    ],
    field: `<ol><li>「小さいパケットは通るのに大きい転送が止まる」ときは、DF ビットを立てた大きい ping で区間ごとに通る大きさを確かめます。</li>
<li>IF を新しいポートに移すときは、旧 IF の設定を MTU も含めて丸ごと移し、ファブリックの標準の値の一覧と照らし合わせます。</li>
<li>確認の項目に、張り替えた区間の大きい ping を入れます。OSPF の状態だけでは、両端が同じ値の MTU の設定漏れは見つかりません。</li></ol>`,
    pit: [
      'ping（小さいパケット）が通るので、アンダーレイには問題がないと判断する。',
      'OSPF が FULL なので MTU はそろっていると考える（両端が同じ 1500 でも FULL になる）。',
      'MTU の食い違いを <code>ip ospf mtu-ignore</code> で済ませる。',
    ],
    ref: `<ul><li>NX-OS: <code>show interface ethernet1/49</code>（MTU）、<code>show ip ospf neighbors</code>、<code>show ip route 10.255.0.2</code>（ECMP）、<code>ping … df-bit packet-size 1550</code></li>
<li>RFC 7348（VXLAN のカプセル化、4.3 節の MTU）、調査メモ docs/research/l2/dc-vxlan.md・design/dc-cloud.md・rt/rt-ospf-adj.md</li></ul>`,
  },
  'cloud-dx-vpn-design': {
    why: `<p>BGP では、自分の AS から出ていく方向（行き）は自分で受け取る経路の属性（local-preference）で決め、入ってくる方向（帰り）は相手の AS が選びます。AWS は同じ経路を Direct Connect と VPN の両方から受けると Direct Connect を優先するので、両方に同じ長さの経路を広報すれば、帰りも Direct Connect になります。private VIF で受け取れる経路には上限（100）があるので、社内の経路は集約して広報します。</p>
<div class="calc">行き: Direct Connect から受けた 10.100.0.0/16 に local-preference 200（VPN は既定の 100）
帰り: 両方に 10.1.0.0/16 を広報 → AWS は Direct Connect を優先
拠点の /24 が 140 個 → そのまま広報すると上限 100 を超える → 10.1.0.0/16 に集約
Direct Connect が切れる → ネイバーが落ちて経路が消え、両方向とも VPN の経路を使う</div>`,
    qa: [
      `<b>設問1（行きの主・副）</b> Direct Connect から受け取る経路に local-preference 200。`,
      `<b>設問2（帰りの経路）</b> 両方に同じ 10.1.0.0/16 を広報し、AWS の Direct Connect の優先に任せます。`,
      `<b>設問3（ネイバーごとの設定）</b> Direct Connect: 200・10.1.0.0/16、VPN: 100（既定）・10.1.0.0/16。`,
      `<b>設問4（広報する経路の数）</b> 140 個は上限 100 を超えるので集約します。`,
      `<b>設問5（切れたときの動き）</b> 主のネイバーが落ちて経路が消え、副の経路が残ります。`,
      `<b>設問6（切替の試験）</b> 通常時・停止時・復旧時に、行きと帰りの両方を確かめます。`,
    ],
    field: `<ol><li>設計書に、行きと帰りのそれぞれで主の回線を決める設定（local-preference、広報する経路）を書きます。</li>
<li>広報する経路の数を数え、クラウド側の上限と比べます。拠点を足したときも数が変わらないよう集約します。</li>
<li>切替の試験では、行きは自社のルータの BGP の表、帰りはクラウド側のルートテーブルで確かめます。</li></ol>`,
    pit: [
      '行きだけ local-preference で主を決め、帰りの経路を決めない。',
      'VPN 側にだけ細かい経路を広報し、帰りが VPN になる。',
      '拠点の経路をそのまま広報し、上限を超えて BGP のネイバーが落ちる。',
    ],
    ref: `<ul><li><code>show ip bgp summary</code>、<code>show ip bgp 10.100.0.0</code>、クラウド側のルートテーブル</li>
<li>AWS Direct Connect User Guide・AWS Site-to-Site VPN User Guide（経路の優先順位、経路数の上限）、調査メモ docs/research/design/dc-cloud.md</li></ul>`,
  },
  'restconf-https-missing': {
    why: `<p>RESTCONF は、機器の HTTPS のサーバの上で動く API です。Cisco IOS XE では <code>restconf</code> に加えて <code>ip http secure-server</code> が要ります。HTTPS のサーバが動いていないと TCP 443 で待ち受けず、接続は Connection refused になります。NETCONF は SSH の 830 で、別に動きます。</p>
<div class="calc">AUTO01: nc -zv 10.0.99.1 443 → Connection refused、nc -zv 10.0.99.1 830 → succeeded
CORE1: restconf・netconf-yang はある、ip http secure-server がない（ACL は 443 を許可）
→ ip http secure-server → HTTP 200 と JSON が返る
JSON の interface は配列 → [0] では最初の 1 つしか見ない</div>`,
    qa: [
      `<b>設問1（どのポートが開いているか）</b> 830 は接続でき、443 は CORE1 が待ち受けていません。`,
      `<b>設問2（原因の特定）</b> <code>ip http secure-server</code> がありません。`,
      `<b>設問3（修正）</b> <code>ip http secure-server</code>。HTTP（80）は無効のままです。`,
      `<b>設問4（スクリプトの不具合）</b> 配列の最初の 1 つしか見ていません。`,
      `<b>設問5（ステータスコード）</b> 401 は認証の失敗、404 は機器が対応していないモデルの URL。`,
      `<b>設問6（運用の決まり）</b> 管理セグメントからだけ、証明書を確かめる、認証情報をスクリプトに書かない。`,
    ],
    field: `<ol><li>API で接続できないときは、まず TCP のポートに届くか（Connection refused かタイムアウトか）を確かめ、次に HTTP のステータスコードを見ます。</li>
<li>API を有効にする作業の手順書に、機器の設定（<code>restconf</code>・<code>ip http secure-server</code>・<code>netconf-yang</code>）と、自動化サーバからの接続の確認を入れます。</li>
<li>スクリプトの出力は、機器の <code>show</code> と 1 回は突き合わせてから運用に使います。</li></ol>`,
    pit: [
      '<code>restconf</code> だけを設定し、<code>ip http secure-server</code> を入れない。',
      'Connection refused を ACL の拒否と思い込み、ACL ばかり見る。',
      'JSON の配列を 1 つのオブジェクトとして扱う。',
    ],
    ref: `<ul><li>AUTO01: <code>nc -zv</code>、スクリプトの HTTP のステータスコード。CORE1: <code>show running-config | include http|restconf|netconf</code></li>
<li>RFC 8040（RESTCONF）、RFC 6241（NETCONF）、RFC 7950（YANG）、調査メモ docs/research/ops/ops-api.md</li></ul>`,
  },
  'eem-applet-review': {
    why: `<p>EEM の applet は、1 つの event と複数の action でできています。action はラベルを英数字の文字列として昇順に並べて実行するので、「120」は「13」より先です。<code>enable</code> の前に特権のコマンドを実行することになり、保存に失敗します。ラベルは 0010・0020 のように桁をそろえます。AAA のコマンド認可がある機器では EEM のコマンドも認可されるので、<code>authorization bypass</code> か認可されるユーザの指定が要ります。</p>
<div class="calc">書いた順: 10 → 120 → 13 → 14
実行される順（文字列の昇順）: "10" → "120" → "13" → "14"
→ show ip route（120）が enable（13）より先に実行される
直し方: action 0010 syslog / 0020 enable / 0030 show ip route / 0040 show interfaces</div>`,
    qa: [
      `<b>設問1（実行される順）</b> 10 → 120 → 13 → 14。`,
      `<b>設問2（順序の問題）</b> enable の前に show ip route を実行します。ラベルの桁をそろえます。`,
      `<b>設問3（ほかの指摘）</b> authorization bypass、フラッシュの容量、term len 0。`,
      `<b>設問4（試し方）</b> <code>event none</code> の applet を <code>event manager run</code> で実行します。`,
      `<b>設問5（何度も起きるイベント）</b> <code>ratelimit</code> を付け、syslog のパターンを OS の版で確かめます。`,
    ],
    field: `<ol><li>applet のレビューでは、action のラベルの桁、認可、実行時間（既定 20 秒）、保存先の容量を見ます。</li>
<li>本番に入れる前に、同じ action を <code>event none</code> の applet で試し、保存したファイルを <code>more flash:</code> で確かめます。</li>
<li>EEM の <code>action syslog</code> のメッセージを、syslog サーバの監視の対象に入れます。</li></ol>`,
    pit: [
      'action のラベルを 10・13・120 のように桁をそろえずに付ける。',
      'コマンドの認可がある機器で <code>authorization bypass</code> を付けない。',
      'イベントを起こして試すために、本番の回線を抜く。',
    ],
    ref: `<ul><li><code>show running-config | section event manager</code>、<code>event manager run</code>、<code>more flash:isp-down.txt</code></li>
<li>Cisco: Best Practices and Useful Scripts for EEM（Document ID 216091）、調査メモ docs/research/ops/ops-eem.md</li></ul>`,
  },
  'genai-ospf-prompt-check': {
    why: `<p>生成 AI に設定やログを送るときは、送る前にデータを分類します。パスワードのハッシュ・SNMP のコミュニティ・鍵は送らず、ホスト名と社内のアドレスは置き換えます。AI の回答は、もっともらしいが誤った内容を含むことがあるので（Confabulation）、値は文書で、状態は機器のコマンドで確かめます。</p>
<div class="calc">送らない: enable secret、snmp-server community
置き換える: hostname、ip address（マスクと対向との関係は残す）
そのまま: ip ospf hello-interval 5
AI の回答「Dead の既定は 30 秒」→ 文書では 40 秒（Hello 10 秒）
両端の show ip ospf interface → BR12-R1 だけ Hello 5 秒、HQ-R1 は 10 秒</div>`,
    qa: [
      `<b>設問1（送る前の分類）</b> パスワードとコミュニティは送らない、ホスト名とアドレスは置き換える。`,
      `<b>設問2（プロンプト）</b> データの分類・ペルソナ・指示・出力の形式がそろったもの。`,
      `<b>設問3（出力の確かめ方）</b> 既定値を文書で、Hello と Dead を両端のコマンドで確かめます。`,
      `<b>設問4（本番に入れる前）</b> コマンドを確かめ、同じ変更管理のレビューを通します。`,
      `<b>設問5（エージェント型 AI の権限）</b> 読み取りだけに絞り、記録を残します。`,
    ],
    field: `<ol><li>生成 AI に貼る前に、<code>show running-config</code> の該当行（secret・password・community・key）を消し、ホスト名とアドレスを置き換えます。</li>
<li>プロンプトで出力の形式（表と列）を決め、回答のコマンドと値を一つずつ文書と機器で確かめます。</li>
<li>AI の出力から作った設定・手順書も、人が作ったものと同じレビューを通します。</li></ol>`,
    pit: [
      '<code>show running-config</code> をそのまま社外の生成 AI に貼る。',
      'AI の回答の既定値やコマンドを、文書や機器で確かめずに使う。',
      'エージェント型 AI に設定変更の権限まで与える。',
    ],
    ref: `<ul><li>NIST AI 600-1（Confabulation、Data Privacy、automation bias）、CCNA 200-301 v2.0 の 5.1・5.2</li>
<li>調査メモ docs/research/ops/ops-genai.md、rt/rt-ospf-adj.md（Hello と Dead の既定値）</li></ul>`,
  },
});
