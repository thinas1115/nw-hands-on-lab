// 拡充課題: 冗長化・試験・運用（Stage 6）
(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- NTP 未同期でログ時刻がずれる
  const ntp = {
    id: 'ntp-log-timestamp', stage: 6, level: 1, type: 'trouble', time: '15分',
    title: '障害調査でログの時刻が合わない（NTP 未同期）',
    skills: ['NTP', 'syslog タイムスタンプ', '時刻同期の確認'],
    scenario: `
      <p>昨日の障害の振り返りで、各機器のログを時系列に並べようとしたところ、ACC-SW09 のログだけ時刻が <code>*Mar 1 00:12:33</code> のようになっていて突き合わせられませんでした。</p>
      <p>社内の NTP サーバは <b>10.0.0.123</b>（台帳より）です。ACC-SW09 にログインして、時刻同期を直してください。設定は保存します。</p>`,
    topology: `
   [ACC-SW09 10.9.0.9] ── ... ── [NTP サーバ 10.0.0.123]`,
    cli: {
      devices: {
        'ACC-SW09': {
          suggest: ['show clock', 'show ntp status', 'show ntp associations', 'show running-config | include ntp|clock|timestamps', 'show logging | include LINK'],
          outputs: {
            'show clock': a => a.has('ntp') ? '14:22:05.123 JST Fri Dec 11 2026' : '*00:41:52.311 JST Mon Mar 1 1993',
            'show ntp status': a => a.has('ntp') ? `Clock is synchronized, stratum 3, reference is 10.0.0.123
nominal freq is 286.1023 Hz, actual freq is 286.1011 Hz, precision is 2**21
reference time is EB2F1A33.1F7CED91 (14:21:39.123 JST Fri Dec 11 2026)
clock offset is 0.4120 msec, root delay is 1.22 msec` : `Clock is unsynchronized, stratum 16, no reference clock
nominal freq is 286.1023 Hz, actual freq is 286.1023 Hz, precision is 2**21
reference time is 00000000.00000000 (09:00:00.000 JST Mon Jan 1 1900)`,
            'show ntp associations': a => a.has('ntp') ? `  address         ref clock       st   when   poll reach  delay  offset   disp
*~10.0.0.123      133.243.238.164  2     26     64   377  1.221   0.412  0.188
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured` : `  address         ref clock       st   when   poll reach  delay  offset   disp
 ~10.0.0.132      .INIT.          16      -   1024     0  0.000   0.000 15937.
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured`,
            'show running-config | include ntp|clock|timestamps': a => `service timestamps log datetime msec localtime show-timezone
clock timezone JST 9 0
ntp server ${a.has('ntp') ? '10.0.0.123' : '10.0.0.132'}`,
            'show logging | include LINK': a => a.has('ntp') ? `Dec 11 14:22:31.004 JST: %LINK-3-UPDOWN: Interface GigabitEthernet0/14, changed state to up` : `*Mar  1 00:12:33.118 JST: %LINK-3-UPDOWN: Interface GigabitEthernet0/14, changed state to down
*Mar  1 00:12:35.402 JST: %LINK-3-UPDOWN: Interface GigabitEthernet0/14, changed state to up`,
            'ping 10.0.0.123': '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/1/2 ms',
            'ping 10.0.0.132': '.....\nSuccess rate is 0 percent (0/5)',
          },
        },
      },
      onConfig(sim, dev, full) { if (/^no ntp server 10\.0\.0\.132$/.test(full)) sim.vars.oldGone = true; },
      fixes: [{ id: 'ntp', device: 'ACC-SW09', any: [/^ntp server 10\.0\.0\.123( prefer)?$/] }],
    },
    tasks: [
      { kind: 'multi', title: '状態の確認', q: '確認できる事実をすべて選んでください。',
        options: ['ログ時刻の先頭の「*」は、時刻が同期していない（信頼できない）ことを示す', 'NTP サーバの設定が 10.0.0.132 になっていて、台帳の 10.0.0.123 と違う', 'ntp associations の reach が 0（一度も応答を受けていない）', 'タイムゾーンの設定がない'],
        answer: [0, 1, 2], hint: '<code>show ntp status</code>、<code>show ntp associations</code>、<code>show running-config | include ntp</code>',
        explain: '<code>*</code> 付きの時刻は「未同期」の印です。reach は直近 8 回の応答をビットで表し、377（8 進数）で全回成功、0 は応答なしです。' },
      { kind: 'fix', title: '修正と確認', q: 'NTP サーバを正しいアドレスに直し（誤ったサーバは削除）、同期したことを確認してください。設定は保存します。',
        fixes: ['ntp'], verify: { device: 'ACC-SW09', cmd: /^show (ntp status|ntp associations|clock)$/, label: '<code>show ntp status</code> で synchronized を確認' }, save: 'ACC-SW09',
        explain: '<pre>no ntp server 10.0.0.132\nntp server 10.0.0.123</pre>同期には数分かかることがあります。NTP サーバは 2 台以上指定するのが基本です。' },
      { kind: 'choice', title: 'なぜ時刻同期が必要か', q: '時刻同期が運用で重要な理由として、最も直接的なものは？',
        options: ['機器の性能が上がる', '複数機器のログを時系列で突き合わせて、障害の発生順序や原因を特定するため（証跡としての信頼性も必要）', '設定の保存に必要', 'SNMP が動かないから'],
        answer: 1, explain: 'ログの時刻がずれていると、「どの機器で何が先に起きたか」が分かりません。証明書の有効期限判定や認証（Kerberos など）でも時刻のずれは障害の原因になります。' },
    ],
    debrief: `<h3>時刻同期の確認ポイント</h3><ul><li><code>show ntp status</code>（synchronized / stratum）と <code>show ntp associations</code>（* が付いたサーバ、reach）。</li><li>ログのタイムスタンプは <code>service timestamps log datetime msec localtime show-timezone</code> で、ミリ秒とタイムゾーンまで出す。</li><li>監視で「NTP 未同期」を検知できるようにしておく。</li></ul>`,
  };

  // ---------------------------------------------------------------- 作業前後の比較（Lv1 試験）
  const pre = `CORE-SW01# show interfaces status | include connected
Gi1/0/1   DL-ACC-SW01   connected    trunk   a-full a-1000
Gi1/0/2   DL-ACC-SW02   connected    trunk   a-full a-1000
Gi1/0/3   DL-ACC-SW03   connected    trunk   a-full a-1000
Gi1/0/10  SRV-FILE01    connected    100     a-full a-1000
Gi1/0/11  SRV-PRINT01   connected    100     a-full a-1000
Te1/1/1   UL-WAN-RT01   connected    routed    full   10G

CORE-SW01# show ip route summary | include Total|ospf
ospf 1          0           24          2112        3456
Total           12          31          3512        5120

CORE-SW01# show standby brief
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   110 P Active  local           10.1.10.3       10.1.10.1
Vl20        20   100 P Standby 10.1.20.3       local           10.1.20.1`;
  const post = `CORE-SW01# show interfaces status | include connected
Gi1/0/1   DL-ACC-SW01   connected    trunk   a-full a-1000
Gi1/0/2   DL-ACC-SW02   connected    trunk   a-full a-1000
Gi1/0/3   DL-ACC-SW03   connected    trunk   a-half a-100
Gi1/0/10  SRV-FILE01    connected    100     a-full a-1000
Te1/1/1   UL-WAN-RT01   connected    routed    full   10G

CORE-SW01# show ip route summary | include Total|ospf
ospf 1          0           24          2112        3456
Total           12          31          3512        5120

CORE-SW01# show standby brief
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   110 P Active  local           10.1.10.3       10.1.10.1
Vl20        20   100 P Standby 10.1.20.3       local           10.1.20.1`;
  const postCheck = {
    id: 'post-check-compare', stage: 6, level: 1, type: 'test', time: '15分',
    title: '作業前後の確認結果を比べて OK / NG を判定する',
    skills: ['事前事後確認', '差分の読み取り', '作業判定'],
    scenario: `
      <p>夜間に CORE-SW01 の OS 更新（再起動あり）を行いました。手順書どおり、作業前と作業後に同じコマンドで状態を記録しています。作業後の結果を作業前と比べて、作業完了としてよいか判定してください。</p>`,
    material: `<div class="section-title" style="margin-top:12px">作業前の記録</div><pre class="topo">${pre}</pre><div class="section-title">作業後の記録</div><pre class="topo">${post}</pre>`,
    tasks: [
      { kind: 'multi', title: '差分の読み取り', q: '作業前と作業後で変わっている点をすべて選んでください。',
        options: ['Gi1/0/3（ACC-SW03 向け）が 1000M/全二重から 100M/半二重になっている', 'Gi1/0/11（SRV-PRINT01）が connected の一覧から消えている', 'OSPF の経路数が減っている', 'HSRP のアクティブが入れ替わっている'],
        answer: [0, 1], explain: '経路数と HSRP は作業前と同じです。比較は「全行を目で追う」より、テキスト比較ツール（diff）を使うと見落としが減ります。' },
      { kind: 'choice', title: '判定', q: 'この作業の判定として適切なのは？',
        options: ['OK。経路と HSRP が同じなので問題ない', 'NG（または要対応）。差分 2 件について原因を確認し、解消するか、影響なしと説明できるまで作業完了にしない', 'OK。再起動後は速度が変わることがある', '判定できないので翌日に持ち越す'],
        answer: 1, explain: '作業前後で差分が出たら、原因を確認するまで完了にしません。Gi1/0/3 はオートネゴの失敗（ケーブル・ポート不良の可能性）、Gi1/0/11 はサーバ側の問題か再起動後のリンク不良が考えられます。' },
      { kind: 'order', title: '差分が出たときの対応', q: '差分が見つかったときの対応を、順に並べてください。',
        items: ['差分を作業責任者に報告し、作業の継続・中断を判断してもらう', '該当ポートの詳細（show interfaces、ログ）を確認して原因を切り分ける', '対処（ポートのリセット、ケーブル確認の依頼など）または切り戻しを実施する', 'もう一度事後確認を取り、作業前と一致することを確認する', '作業報告書に差分・原因・対処を記録する'] },
    ],
    debrief: `<h3>事前事後確認のコツ</h3><ul><li>同じコマンド・同じ順序で取得し、テキスト比較（diff）で差分を出す。</li><li>「変わるはずのもの（OS バージョン、稼働時間）」と「変わってはいけないもの（IF 状態、経路数、冗長状態）」を手順書で分けておく。</li><li>差分は必ず報告する。自己判断で「たぶん大丈夫」としない。</li></ul>`,
  };

  // ---------------------------------------------------------------- HSRP preempt がない
  const hsrpPreempt = {
    id: 'hsrp-preempt-missing', stage: 6, level: 2, type: 'trouble', time: '20分',
    title: 'コアの再起動後、GW がスタンバイ側に残ったまま戻らない',
    skills: ['HSRP', 'preempt', 'STP ルートとの整合'],
    scenario: `
      <p>昨夜、CORE-SW01 を保守で再起動しました。今朝から監視で「CORE-SW01 と CORE-SW02 の間の Po1 の使用率が高い」とアラートが出ています。</p>
      <p>設計では VLAN 10 の HSRP アクティブと STP ルートはどちらも CORE-SW01 です。CORE-SW01 にログインして確認・修正してください。</p>`,
    topology: `
   [CORE-SW01] Vlan10 10.1.10.2 (HSRP pri 110, STP root) ═ Po1 ═ [CORE-SW02] Vlan10 10.1.10.3 (pri 100)
         └──────────── [ACC-SW01..] ────────────┘   VIP 10.1.10.1`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show standby brief', 'show running-config interface Vlan10', 'show spanning-tree vlan 10 | include Root|This bridge', 'show logging | include HSRP', 'show interfaces Po1 | include rate'],
          outputs: {
            'show standby brief': a => `                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   110 ${a.has('pre') ? 'P Active  local           10.1.10.3' : '  Standby 10.1.10.3       local    '}       10.1.10.1`,
            'show running-config interface Vlan10': a => `interface Vlan10
 ip address 10.1.10.2 255.255.255.0
 standby version 2
 standby 10 ip 10.1.10.1
 standby 10 priority 110${a.has('pre') ? '\n standby 10 preempt delay minimum 60' : ''}
end`,
            'show spanning-tree vlan 10 | include Root|This bridge': `  Root ID    Priority    4106
             This bridge is the root`,
            'show logging | include HSRP': a => `*Dec 10 23:12:40: %HSRP-5-STATECHANGE: Vlan10 Grp 10 state Speak -> Standby${a.has('pre') ? '\n*Dec 11 09:41:02: %HSRP-5-STATECHANGE: Vlan10 Grp 10 state Standby -> Active' : ''}`,
            'show interfaces Po1 | include rate': a => a.has('pre') ? '  5 minute input rate 42100000 bits/sec\n  5 minute output rate 39800000 bits/sec' : '  5 minute input rate 1712000000 bits/sec\n  5 minute output rate 1688000000 bits/sec',
          },
        },
      },
      fixes: [{ id: 'pre', device: 'CORE-SW01', any: [/^int\S* vlan10 \/ st\S* 10 pree\S*( delay min\S* \d+)?$/] }],
    },
    tasks: [
      { kind: 'choice', title: '原因', q: 'なぜ CORE-SW01 がアクティブに戻らないのですか？',
        options: ['CORE-SW01 のプライオリティが低い', 'CORE-SW01 に preempt が設定されていないため、優先度が高くても、既にアクティブな CORE-SW02 から役割を奪わない', 'HSRP のバージョンが違う', 'Vlan10 がダウンしている'],
        answer: 1, hint: '<code>show standby brief</code> の P 列',
        explain: 'HSRP は既定で preempt しません。再起動で一度スタンバイ側に移ったアクティブは、preempt がないと戻りません。' },
      { kind: 'choice', title: 'Po1 の使用率が上がった理由', q: 'アクティブが CORE-SW02 のままだと、なぜ Po1 の使用率が上がるのですか？',
        options: ['HSRP の Hello が増えるため', 'STP のルート（＝アクセスからの L2 経路）は CORE-SW01 なので、端末→GW の通信が CORE-SW01 を経由して Po1 を渡り、CORE-SW02 で L3 処理されるため', 'CORE-SW02 の性能が低いため', 'ARP が増えるため'],
        answer: 1, explain: 'STP で決まる L2 の経路と、HSRP で決まる L3 の出口がずれると、コア間リンクを余計に通ります。だから設計で両者を揃えています。' },
      { kind: 'fix', title: '修正', q: 'CORE-SW01 に preempt を設定し（再起動直後の経路収束を待つ遅延も付ける）、アクティブに戻ったことを確認してください。設定は保存します。',
        fixes: ['pre'], verify: { device: 'CORE-SW01', cmd: /^show standby brief$/, label: '<code>show standby brief</code>' }, save: 'CORE-SW01',
        explain: '<pre>interface Vlan10\n standby 10 preempt delay minimum 60</pre>delay を付けないと、再起動直後（OSPF やアップリンクがまだ上がっていない状態）でアクティブを奪い、通信が一時的に途切れることがあります。' },
    ],
    debrief: `<h3>FHRP の設計・運用のポイント</h3><ul><li>preempt は「戻したい側」に設定し、delay で収束を待つ。</li><li>アクティブと STP ルートを VLAN ごとに揃える。</li><li>保守の事後確認に <code>show standby brief</code> を入れ、作業前と同じ役割に戻ったことを確かめる。</li></ul>`,
  };

  // ---------------------------------------------------------------- archive で変更差分を見て戻す
  const archive = {
    id: 'archive-diff-rollback', stage: 6, level: 2, type: 'trouble', time: '25分',
    title: '昨夜の ACL 整理のあと、プリンタに印刷できない',
    skills: ['configuration archive', '変更履歴', '差分確認', '部分的な切り戻し'],
    scenario: `
      <p>今朝から「3F のプリンタ（VLAN 30）から印刷サーバへの印刷ジョブが届かない」と連絡がありました。昨夜、CORE-SW01 で「不要な ACL 行の整理」作業がありました。作業者は不在です。</p>
      <p>CORE-SW01 は archive（設定の自動保存と変更ログ）を有効にしています。変更内容を特定して、必要な行だけを戻してください。<b>整理で消した他の行は不要と確認済み</b>なので戻しません。</p>`,
    topology: `
   VLAN30 プリンタ 10.30.0.0/24 ── Vlan30 (ACL VLAN30-IN in) [CORE-SW01] ── 10.0.5.20 印刷サーバ (TCP 9100 / 515)`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show archive', 'show archive log config all', 'show archive config differences flash:archive-Dec-10-21-58-11-14 system:running-config', 'show access-lists VLAN30-IN'],
          outputs: {
            'show archive': `Archive feature information
Archive path: flash:archive-
Maximum number of archive files: 14
 1        flash:archive-Dec-09-22-00-02-12
 2        flash:archive-Dec-10-21-58-11-14
 3        flash:archive-Dec-10-23-31-40-15 <- Most Recent`,
            'show archive log config all': ` idx   sess           user@line      Logged command
  201     33    ope03@vty0     |ip access-list extended VLAN30-IN
  202     33    ope03@vty0     | no 30 permit udp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq snmp
  203     33    ope03@vty0     | no 40 permit tcp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq 9100
  204     33    ope03@vty0     | no 60 permit tcp 10.30.0.0 0.0.0.255 host 10.0.9.9 eq telnet
  205     33    ope03@vty0     |exit`,
            'show archive config differences flash:archive-Dec-10-21-58-11-14 system:running-config': a => `!Contextual Config Diffs:
ip access-list extended VLAN30-IN
 -30 permit udp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq snmp${a.has('acl') ? '' : '\n -40 permit tcp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq 9100'}
 -60 permit tcp 10.30.0.0 0.0.0.255 host 10.0.9.9 eq telnet`,
            'show access-lists VLAN30-IN': a => `Extended IP access list VLAN30-IN
    10 permit udp any any eq bootps
    20 permit udp 10.30.0.0 0.0.0.255 host 10.0.0.53 eq domain${a.has('acl') ? '\n    40 permit tcp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq 9100 (12 matches)' : ''}
    50 permit tcp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq 515
    70 deny ip any any log (${a.has('acl') ? '311' : '2812'} matches)`,
            'show logging | include SEC-6': `*Dec 11 08:58:21: %SEC-6-IPACCESSLOGP: list VLAN30-IN denied tcp 10.30.0.41(49152) -> 10.0.5.20(9100), 12 packets`,
          },
        },
      },
      traps: [{ id: 'replace', device: 'CORE-SW01', match: /^conf\S* rep\S* /, message: 'configure replace は設定全体を前日の状態に戻します。整理で消した不要な行（telnet 許可など）まで戻ってしまいます。' }],
      fixes: [{ id: 'acl', device: 'CORE-SW01', any: [/^ip acc\S* ext\S* vlan30-in \/ 40 permit tcp 10\.30\.0\.0 0\.0\.0\.255 host 10\.0\.5\.20 eq 9100$/] }],
    },
    tasks: [
      { kind: 'multi', title: '変更内容の特定', q: '昨夜の作業で削除された ACL 行をすべて選んでください。',
        options: ['30: 印刷サーバへの SNMP (udp 161)', '40: 印刷サーバへの TCP 9100（RAW 印刷）', '50: 印刷サーバへの TCP 515（LPR）', '60: 10.0.9.9 への telnet'],
        answer: [0, 1, 3], hint: '<code>show archive log config all</code> か <code>show archive config differences ...</code>',
        explain: 'archive log には「誰が・いつ・何を」投入したかが残ります。differences は 2 つの設定の差分です。ログ（<code>show logging | include SEC-6</code>）には、9100 番宛てが deny された記録もあります。' },
      { kind: 'fix', title: '必要な行だけ戻す', q: '印刷に必要な行（TCP 9100）だけを元の行番号で戻し、ACL にヒットすることを確認してください。設定は保存します。',
        fixes: ['acl'], verify: { device: 'CORE-SW01', cmd: /^show access-lists vlan30-in$/, label: '<code>show access-lists VLAN30-IN</code>' }, save: 'CORE-SW01', noTrap: ['replace'],
        explain: '<pre>ip access-list extended VLAN30-IN\n 40 permit tcp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq 9100</pre>SNMP（プリンタの状態監視）は印刷サーバが使っている可能性もあるため、印刷担当に確認するよう報告に書き添えます。' },
      { kind: 'choice', title: '再発防止', q: '「不要な行の整理」作業の手順として足りなかったものは？',
        options: ['ACL の行番号を付け直すこと', '削除前に各行のヒット数・ログを確認し、利用者（システム担当）に使用有無を確認すること、および事後の疎通確認', 'ACL を使わないこと', '作業を昼間に行うこと'],
        answer: 1, explain: 'ヒット数が 0 でない行は使われている可能性があります。「使っていない」根拠（ヒット数、通信ログ、システム担当の確認）を手順書に残してから消します。' },
    ],
    debrief: `<h3>archive の活用</h3><pre>archive\n path flash:archive-\n write-memory\n log config\n  logging enable\n  hidekeys</pre><ul><li><code>show archive log config all</code>: 投入コマンドの履歴（誰が・どの行から）</li><li><code>show archive config differences A B</code>: 2 つの設定の差分</li><li><code>configure replace</code>: 設定全体の切り戻し。一部だけ戻したいときは使わない。</li></ul>`,
  };

  // ---------------------------------------------------------------- SSH 化（鍵を作る前に telnet を止めない）
  const ssh = {
    id: 'ssh-hardening', stage: 6, level: 2, type: 'trouble', time: '20分',
    title: '監査指摘: telnet で管理できるスイッチを SSH のみにする',
    skills: ['SSH', 'VTY のアクセス制限', '機器ハードニング', '作業順序'],
    scenario: `
      <p>監査で「ACC-SW11 が telnet で管理でき、どこからでもログインを試せる」と指摘されました。今日中に、<b>SSH のみ</b>・<b>管理セグメント（10.99.0.0/24）からのみ</b>ログインできるようにします。</p>
      <p>あなたは管理セグメントの端末から <b>telnet で</b> ACC-SW11 に入っています。作業の順序を間違えると、自分が締め出されて現地対応が必要になります。ACL MGMT-ONLY は既に作成済みです。</p>`,
    topology: `
   管理端末 10.99.0.15 ── (telnet で接続中) ── [ACC-SW11 10.11.0.11]`,
    cli: {
      vars: { key: false, sshOnly: false, acl: false, locked: false },
      devices: {
        'ACC-SW11': {
          suggest: ['show ip ssh', 'show running-config | section line vty', 'show access-lists MGMT-ONLY', 'show users', 'show crypto key mypubkey rsa'],
          outputs: {
            'show ip ssh': (a, s) => s.vars.key ? 'SSH Enabled - version 2.0\nAuthentication methods:publickey,keyboard-interactive,password\nAuthentication timeout: 120 secs; Authentication retries: 3' : 'SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).',
            'show running-config | section line vty': (a, s) => `line vty 0 4
 ${s.vars.acl ? 'access-class MGMT-ONLY in\n ' : ''}login local
 transport input ${s.vars.sshOnly ? 'ssh' : 'telnet ssh'}
line vty 5 15
 ${s.vars.acl ? 'access-class MGMT-ONLY in\n ' : ''}login local
 transport input ${s.vars.sshOnly ? 'ssh' : 'telnet ssh'}`,
            'show access-lists MGMT-ONLY': `Standard IP access list MGMT-ONLY
    10 permit 10.99.0.0, wildcard bits 0.0.0.255
    20 deny   any log`,
            'show users': '    Line       User       Host(s)              Idle       Location\n*  2 vty 0     ope01      idle                 00:00:00 10.99.0.15 (telnet)',
            'show crypto key mypubkey rsa': (a, s) => s.vars.key ? '% Key pair was generated at: 14:31:02 JST Dec 11 2026\nKey name: ACC-SW11.corp.local\nKey type: RSA KEYS\n Storage Device: private-config\n Usage: General Purpose Key\n Key is not exportable. Redundancy enabled.\n Key Data:\n  30820122 300D0609 2A864886 F70D0101 01050003 82010F00 3082010A 02820101' : '% Key pair was not found',
            'ssh -l ope01 10.11.0.11': (a, s) => s.vars.key ? 'Password:\n（自分自身への SSH ログインに成功しました）\nACC-SW11#' : '% Connection refused by remote host',
          },
        },
      },
      onConfig(sim, dev, full) {
        if (/^cr\S* key gen\S* rsa( .*)?$/.test(full)) {
          const m = full.match(/mod\S* (\d+)/); const bits = m ? +m[1] : 0;
          if (bits && bits < 2048) return '⚠ 1024 ビット以下の RSA 鍵は弱いので、2048 ビット以上を指定します（modulus 2048）。';
          sim.vars.key = true; return 'The name for the keys will be: ACC-SW11.corp.local\n% Generating 2048 bit RSA keys, keys will be non-exportable...\n[OK] (elapsed time was 2 seconds)\n%SSH-5-ENABLED: SSH 2.0 has been enabled';
        }
        if (/^line vty \d+ \d+ \/ tr\S* in\S* ssh$/.test(full)) {
          sim.vars.sshOnly = true;
          if (!sim.vars.key) { sim.vars.locked = true; sim.trapsHit.push('lock'); return '⚠ SSH が有効になっていない（RSA 鍵がない）状態で telnet を止めました。今の telnet セッションが切れると、誰もリモートからログインできません（現地でコンソール接続が必要）。'; }
          return;
        }
        if (/^line vty \d+ \d+ \/ access-c\S* mgmt-only in$/.test(full)) { sim.vars.acl = true; return; }
        if (/^ip ssh ver\S* 2$/.test(full)) return;
      },
      fixes: [{ id: 'done', test: s => s.vars.key && s.vars.sshOnly && s.vars.acl }],
    },
    tasks: [
      { kind: 'order', title: '作業順序', q: '締め出されないための作業順序を並べてください。',
        items: ['SSH を有効にする（ドメイン名を確認し、RSA 2048 ビットの鍵を生成）', '新しい端末から SSH でログインできることを確認する（今の telnet セッションは残したまま）', 'VTY に access-class（管理セグメントのみ）を適用する', 'VTY の transport input を ssh のみにする', 'SSH で入り直して操作できることを確認してから、設定を保存する'] },
      { kind: 'fix', title: '設定', q: '上の順序で、SSH 有効化（<code>crypto key generate rsa modulus 2048</code>）、VTY 0 4 / 5 15 の <code>access-class MGMT-ONLY in</code> と <code>transport input ssh</code> を設定してください。SSH で入れることを確認し、設定を保存します。',
        fixes: ['done'], verify: { device: 'ACC-SW11', cmd: /^(show ip ssh|ssh -l ope01 10\.11\.0\.11)$/, label: '<code>show ip ssh</code> または <code>ssh -l ope01 10.11.0.11</code>' }, save: 'ACC-SW11', noTrap: ['lock'],
        failMsg: '3 つが必要です: RSA 鍵の生成（SSH 有効化）、VTY への access-class MGMT-ONLY in、transport input ssh。',
        explain: '<pre>crypto key generate rsa modulus 2048\nip ssh version 2\nline vty 0 15\n access-class MGMT-ONLY in\n transport input ssh</pre>リモート作業で管理アクセスを変更するときは、<b>新しい経路でログインできることを確かめてから古い経路を閉じる</b>のが原則です。万一に備えて <code>reload in 10</code>（10 分後に自動で再起動し、保存前の設定に戻る）を仕掛けておく方法もあります。' },
      { kind: 'multi', title: 'ハードニングの追加項目', q: '同時に確認しておくとよい管理面のハードニング項目をすべて選んでください。',
        options: ['SNMP を v3（authPriv）にし、v1/v2c のコミュニティ public を削除する', 'enable secret（type 9 など）を使い、enable password は使わない', '使わないサービス（HTTP サーバ、CDP を外部向けポートで）を止める', 'ログイン失敗の記録とロックアウト（login block-for など）'],
        answer: [0, 1, 2, 3], explain: 'いずれも監査でよく確認される項目です。テンプレート化して全機器で揃え、定期的にコンフィグ監査で確認します。' },
    ],
    debrief: `<h3>管理アクセス変更の原則</h3><ul><li>新しい手段（SSH）が使えることを、別セッションで確認してから古い手段（telnet）を閉じる。</li><li>ACL で送信元を絞る前に、自分の送信元アドレスが許可に入っているか確認する。</li><li>保存前に問題があれば再起動で戻せる（reload in）。保存は最後に。</li></ul>`,
  };

  // ---------------------------------------------------------------- Ansible の playbook レビュー
  const playbook = `- name: ACL を全スイッチに投入
  hosts: all_switches          # 200 台
  gather_facts: no
  vars:
    ansible_user: admin
    ansible_password: P@ssw0rd123
  tasks:
    - name: ACL 投入
      ios_command:
        commands:
          - conf t
          - ip access-list extended MGMT-ONLY
          - permit ip 10.99.0.0 0.0.0.255 any
          - line vty 0 15
          - access-class MGMT-ONLY in
          - end
      ignore_errors: yes`;
  const ansible = {
    id: 'ansible-playbook-review', stage: 6, level: 3, type: 'test', time: '30分',
    title: '200 台に設定を一括投入する Ansible playbook をレビューする',
    skills: ['Ansible', '自動化の安全策', '段階展開', 'レビュー'],
    scenario: `
      <p>後輩が、全スイッチ 200 台の VTY に管理用 ACL を適用する playbook を作り、「今夜これで一括投入したい」とレビューを依頼してきました。</p>`,
    material: `<div class="section-title" style="margin-top:12px">レビュー対象の playbook</div><pre class="topo">${playbook}</pre>`,
    tasks: [
      { kind: 'multi', title: '問題点', q: 'この playbook の問題点をすべて選んでください。',
        options: ['パスワードが平文で書かれている（Ansible Vault 等で暗号化すべき）', 'ios_command で conf t を流しており、冪等でなく、変更差分も確認できない（ios_config / ios_acls などの設定用モジュールを使う）', 'ignore_errors: yes で、失敗しても次の台へ進み、失敗に気づけない', 'serial の指定がなく、200 台に同時に投入される（誤りがあれば全台に一斉に影響）', '事前のバックアップと、投入後の確認（ログインできるか）がない'],
        answer: [0, 1, 2, 3, 4], explain: 'すべて問題です。特に VTY の ACL は、誤ると全台の管理アクセスを失う変更です。' },
      { kind: 'choice', title: '確認の方法', q: '本番投入の前に「どの台で何が変わるか」を確認する方法として適切なのは？',
        options: ['いきなり 1 台に投入してみる', '--check --diff（ドライラン）で変更差分を確認する', 'playbook を目で読む', '確認は不要'],
        answer: 1, explain: '設定用モジュールなら <code>--check --diff</code> で、実際には投入せずに差分を出せます。差分を作業承認の資料にもできます。' },
      { kind: 'order', title: '段階展開の手順', q: '200 台への安全な展開手順を並べてください。',
        items: ['全台の設定をバックアップする（ios_config の backup など）', '--check --diff で全台の差分を確認する', '検証用の 2 台に投入し、管理端末から SSH でログインできることを確認する', 'serial を 10% 程度、max_fail_percentage を 0 にして残りを順に投入する（失敗したら停止）', '全台で投入後の確認（ログイン試験・設定の突合）を自動で実行し、結果を記録する'] },
      { kind: 'design', title: 'レビューコメント', q: '後輩へのレビューコメントを箇条書きで書いてください（指摘と、どう直すか）。',
        points: [
          { label: '認証情報を Vault 等で暗号化', kw: /(vault|暗号化|平文)/i },
          { label: '設定用モジュール（ios_config 等）で冪等にする', kw: /(ios_config|ios_acls|冪等|べき等)/i },
          { label: 'ignore_errors をやめ、失敗で止める', kw: /(ignore_errors|失敗で止|max_fail)/i },
          { label: 'serial で段階展開（カナリア）', kw: /(serial|段階|カナリア|少数)/i },
          { label: 'check / diff で事前確認', kw: /(check|diff|ドライラン)/i },
          { label: '事前バックアップと事後確認', kw: /(バックアップ|backup|事後|確認)/i },
        ],
        model: `<ul><li>ansible_password は Vault で暗号化（または SSH 鍵）。リポジトリに平文で置かない。</li><li>ios_command で conf t を流さず、ios_config（parents 指定）か ios_acls を使い、冪等にする。</li><li>ignore_errors: yes を削除し、max_fail_percentage: 0 で 1 台でも失敗したら止める。</li><li>serial を指定（最初は 2 台、次に 10% ずつ）。</li><li>投入前に backup: yes、--check --diff の結果を作業承認に添付。</li><li>投入後に、管理端末からのログイン試験と show run の突合を自動で実行。</li></ul>` },
    ],
    debrief: `<h3>自動化の安全策</h3><ul><li>自動化は「誤りも一瞬で全台に広がる」。段階展開と失敗時の停止を必ず入れる。</li><li>冪等なモジュールと --check --diff で、変更内容を事前に見える化する。</li><li>認証情報の管理、バックアップ、事後の自動確認までをひとつの playbook にまとめる。</li></ul>`,
  };

  NW.addLabs([ntp, postCheck, hsrpPreempt, archive, ssh, ansible]);
})();
