// 解説: content/25-lv3-gap.js（スキルツリー Lv3 の空の節）
NW.setDebriefs({
  'breakout-fw-exchange-deny': {
    why: `<p>ローカルブレイクアウトは、PAC（アプリが直接出すかを決める）と、拠点の FW（その通信を通すかを決める）の 2 か所の設定でできています。PAC で DIRECT にした宛先を FW で許可していないと、通信は拠点の FW の最後の deny で拒否されます。Teams のメディアは IP アドレスとポートで、Exchange Online は URL と IP アドレスで公開されているので、どちらも宛先の一覧から FW の許可を作ります。</p>
<div class="calc">PC-21: nslookup → 52.96.88.146（拠点の DNS 10.12.0.1）、Test-NetConnection 443 → TcpTestSucceeded False
BR12-FW: %ASA-4-106023 Deny tcp ... dst outside:52.96.88.146/443 [0x2f6b9a40] → line 3 deny ip any any log
INSIDE_IN: Teams のメディア（52.112.0.0/14・52.122.0.0/15 の UDP 3478〜3481）だけ
→ line 3 に permit tcp 10.12.0.0/24 → 52.96.0.0/14 eq https → TcpTestSucceeded True、Built outbound</div>`,
    qa: [
      `<b>設問1（どこで止まっているか）</b> 名前は解決でき、TCP 443 が BR12-FW の最後の deny で拒否されています。`,
      `<b>設問2（設計の漏れ）</b> PAC で DIRECT にした宛先を FW でも許可すること。PAC・FW・プロキシを同じ一覧から作ります。`,
      `<b>設問3（修正）</b> deny より上に Exchange Online の宛先への HTTPS を許可します。`,
      `<b>設問4（名前を引く場所）</b> 本社の DNS で引くと、本社に近い入口に接続します。`,
      `<b>設問5（一覧が変わったとき）</b> PAC・拠点の FW・本社のプロキシの迂回の 3 つを同じ版にそろえます。`,
    ],
    field: `<ol><li>切替の設計書に、宛先の一覧の版と、PAC・FW・プロキシのそれぞれに入れる値を並べて書きます。</li>
<li>切替の試験には、Teams だけでなく、PAC で DIRECT にした宛先ごとの接続（<code>Test-NetConnection &lt;宛先&gt; -Port 443</code>）と、拠点の FW の拒否のログの確認を入れます。</li>
<li>拠点の DNS が拠点の出口から名前を引いていることを <code>nslookup</code> で確かめます。</li>
<li>一覧の更新を定期的に確かめる担当と手順を決めます。</li></ol>`,
    pit: [
      'Teams が安定したので、切替が終わったと判断する。',
      'PAC だけを変えて、拠点の FW の許可を入れない。',
      '一覧のうち 1 つのアドレスだけを許可して、ほかのアドレスに解決されたときにまた拒否される。',
      '拠点から出しているのに、名前は本社の DNS で引いたままにする。',
    ],
    ref: `<ul><li><code>Test-NetConnection</code>、<code>nslookup</code>、ASA の <code>show access-list</code>・<code>show logging</code>（106023 / 302013）</li>
<li>Microsoft Learn: Managing Microsoft 365 endpoints / Microsoft 365 network connectivity principles / Microsoft 365 URLs and IP address ranges</li>
<li>MDN Web Docs: Proxy Auto-Configuration (PAC) file</li></ul>`,
  },
  'c2-host-trace-isolate': {
    why: `<p>外部からの通報にある送信元は、NAPT で変換した後のアドレスです。社内の端末は、FW のログにある NAT の前のアドレスから、L3 の機器の ARP の表で MAC アドレスを、スイッチの MAC アドレスの表でポートを引いてたどります。封じ込めは、手順書と判断者の承認に従い、端末の中の情報を失わない方法（隔離 VLAN）で行い、変更の前後を記録に残します。</p>
<div class="calc">FW01: 302013 ... to inside:10.3.0.57/52114 (203.0.113.10/52114)
CORE1: show ip arp 10.3.0.57 → 00aa.bb12.3457（Vlan30）、MAC の表 → Gi1/0/24、CDP → ACC-3F
ACC-3F: MAC の表 → Gi1/0/14（3F-DESK-14）
→ Gi1/0/14 を switchport access vlan 999 → FW01 の show conn は 0</div>`,
    qa: [
      `<b>設問1（社内のアドレス）</b> 10.3.0.57。302013 の inside の実アドレスです。`,
      `<b>設問2（端末までたどる）</b> 00aa.bb12.3457 → ACC-3F → Gi1/0/14。`,
      `<b>設問3（封じ込めの手段）</b> 隔離 VLAN に移します。電源を切ると調べる情報が失われます。`,
      `<b>設問4（隔離）</b> Gi1/0/14 を VLAN 999 に移して保存し、変更の前後を記録します。`,
      `<b>設問5（次に調べること）</b> 宛先を FW でログ付きで拒否し、ほかの端末をログとフローで遡って調べます。`,
    ],
    field: `<ol><li>通報を受けたら、時刻・通報元・宛先・送信元のアドレスを記録してから調べ始めます。</li>
<li>FW のログ → ARP → MAC アドレスの表 → CDP / LLDP → ポートの順にたどり、各段の出力を保存します。</li>
<li>封じ込めの手段は手順書に従い、判断者の承認を得てから実施します。</li>
<li>隔離の後も、ほかの端末を調べ、セキュリティの担当・判断者に経過を報告します。</li></ol>`,
    pit: [
      '通報の 203.0.113.10 で社内を探す（NAPT の後のアドレス）。',
      'CORE1 の MAC アドレスの表に出た Gi1/0/24 を、端末のポートだと思う（アップリンク）。',
      '利用者に電源を切らせる、またはケーブルを抜かせる。',
      '変更の前の設定と時刻を残さずに隔離する。',
    ],
    ref: `<ul><li>ASA の <code>show logging</code>（302013）・<code>show conn address</code>、<code>show ip arp</code>、<code>show mac address-table address</code>、<code>show cdp neighbors</code></li>
<li>NIST SP 800-61 Rev. 3（RS.MI-01 封じ込め、RS.AN-07 証拠の完全性と来歴、RS.CO-02 通知）</li>
<li>NIST SP 800-61 Rev. 2（ホストの時刻を NTP でそろえる）</li></ul>`,
  },
  'param-sheet-review-pair': {
    why: `<p>冗長ペアのパラメータシートには、台ごとに違う値（ホスト名・実 IP・priority）と、ペアや全台で同じでなければならない値（仮想 IP・トランクの許可 VLAN・OSPF のタイマ・共通のサーバ）があります。同じであるべき値を機器ごとの列に 2 回書くと、片方だけ違う値を書く誤りが起きます。レビューでは、対になる値の一致と、基本設計の方針との一致を確かめます。</p>
<div class="calc">仮想 IP: CORE1 10.0.10.1、CORE2 10.0.10.254 → 要修正（方針 10.0.10.1）
Po1 の許可 VLAN: CORE1 10,20,99、CORE2 10,20 → 要修正（方針 10・20・99）
syslog: CORE1 10.0.99.20、CORE2 10.0.99.21 → 要修正（同じサーバ）
priority 110 / 100、OSPF 0 / 10 → 問題なし</div>`,
    qa: [
      `<b>設問1（レビュー）</b> 要修正は仮想 IP・許可 VLAN・syslog の 3 つです。priority は違っていてよい値です。`,
      `<b>設問2（項目の分け方）</b> ホスト名と実 IP は機器ごと、仮想 IP・NTP・syslog は共通にします。`,
      `<b>設問3（返し方）</b> 項目・今の値・正しい値・根拠を一覧にして返し、再レビューします。`,
      `<b>設問4（機械的に見つける）</b> ペアで同じであるべき項目の一覧を持ち、2 列の値を比べます。`,
    ],
    field: `<ol><li>シートの様式を決めるときに、共通の項目（テンプレート）と機器ごとの項目を分けます。</li>
<li>冗長ペアで同じであるべき項目の一覧（仮想 IP・グループ番号・許可 VLAN・LACP・OSPF のタイマ・認証鍵）を様式に付けます。</li>
<li>レビューの指摘は一覧にして残し、直した版で再レビューしてから構築業者に渡します。</li></ol>`,
    pit: [
      '台ごとに違う priority を「不一致」として直させる。',
      '共通の値を機器ごとの列に書き、片方だけ更新する。',
      '指摘を口頭で伝え、直ったかを確かめない。',
      '基本設計の方針と照らさず、2 台の値が同じかどうかだけを見る（2 台とも方針と違うことがある）。',
    ],
    ref: `<ul><li><code>show standby brief</code>、<code>show interfaces trunk</code>、<code>show running-config | include logging host</code></li></ul>`,
  },
});
