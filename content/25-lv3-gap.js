// スキルツリー Lv3 の空の節の課題（Issue #135）: SaaS 向けの出口・セキュリティインシデントの対応・パラメータシートの項目とレビュー
(function () {
  const P = CLI.pat;
  const norm = v => String(v || '').replace(/[\s　]/g, '').toLowerCase();

  // ================================================================ sec-saas: ローカルブレイクアウトの後、拠点で Outlook がつながらない
  const exOn = a => a.has('ex');
  const aclOut = a => exOn(a) ? `access-list INSIDE_IN; 4 elements; name hash: 0x3c1e7a52
access-list INSIDE_IN line 1 extended permit udp 10.12.0.0 255.255.255.0 52.112.0.0 255.252.0.0 range 3478 3481 (hitcnt=18342) 0x51a0c3e2
access-list INSIDE_IN line 2 extended permit udp 10.12.0.0 255.255.255.0 52.122.0.0 255.254.0.0 range 3478 3481 (hitcnt=211) 0x09e4b7d1
access-list INSIDE_IN line 3 extended permit tcp 10.12.0.0 255.255.255.0 52.96.0.0 255.252.0.0 eq https (hitcnt=64) 0x7d22e018
access-list INSIDE_IN line 4 extended deny ip any any log (hitcnt=41077) 0x2f6b9a40` : `access-list INSIDE_IN; 3 elements; name hash: 0x3c1e7a52
access-list INSIDE_IN line 1 extended permit udp 10.12.0.0 255.255.255.0 52.112.0.0 255.252.0.0 range 3478 3481 (hitcnt=18342) 0x51a0c3e2
access-list INSIDE_IN line 2 extended permit udp 10.12.0.0 255.255.255.0 52.122.0.0 255.254.0.0 range 3478 3481 (hitcnt=211) 0x09e4b7d1
access-list INSIDE_IN line 3 extended deny ip any any log (hitcnt=41013) 0x2f6b9a40`;
  const tnc = ok => `${ok ? '' : 'WARNING: TCP connect to (52.96.88.146 : 443) failed\n\n'}ComputerName           : outlook.office365.com
RemoteAddress          : 52.96.88.146
RemotePort             : 443
InterfaceAlias         : Ethernet
SourceAddress          : 10.12.0.21
TcpTestSucceeded       : ${ok ? 'True' : 'False'}`;
  const saasLab = {
    id: 'breakout-fw-exchange-deny', stage: 3, level: 3, type: 'trouble', time: '30分',
    title: 'ローカルブレイクアウトに切り替えた拠点で、Outlook だけがつながらない',
    skills: ['ローカルブレイクアウト', 'PAC ファイル', 'FW のポリシー', 'Microsoft 365 の宛先'],
    scenario: `
      <p>拠点 BR12 で、Microsoft 365 の通信を拠点から直接出す切り替え（ローカルブレイクアウト）を行いました。拠点に PPPoE の回線と FW（BR12-FW、inside に ACL INSIDE_IN）を置き、PAC ファイルを次のように変えています。</p>
      <pre>function FindProxyForURL(url, host) {
  if (host == "outlook.office365.com" || host == "outlook.office.com")
    return "DIRECT";
  return "PROXY proxy.example.jp:8080";
}</pre>
      <p>切り替えの後、Teams の会議は以前より安定しましたが、拠点の利用者から「Outlook がつながらない」と連絡がありました。ほかの Web は問題ありません。拠点の PC-21 と BR12-FW にログインできます。</p>`,
    topology: `
   [PC-21 10.12.0.21] ── inside [BR12-FW] outside ── PPPoE ── インターネット（Microsoft 365）
          └─ WAN ── 本社のプロキシ proxy.example.jp:8080（ほかの Web）`,
    cli: {
      devices: {
        'PC-21': {
          type: 'pc', label: 'PC-21（拠点 BR12）',
          suggest: ['nslookup outlook.office365.com', 'Test-NetConnection outlook.office365.com -Port 443', 'ipconfig /all'],
          outputs: {
            'nslookup outlook.office365.com': `Server:  dns-br12.example.jp
Address:  10.12.0.1

Non-authoritative answer:
Name:    outlook.office365.com
Address:  52.96.88.146`,
            'Test-NetConnection outlook.office365.com -Port 443': a => tnc(exOn(a)),
            'ipconfig /all': `
Ethernet adapter Ethernet:

   IPv4 Address. . . . . . . . . . . : 10.12.0.21
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.12.0.1
   DNS Servers . . . . . . . . . . . : 10.12.0.1`,
          },
        },
        'BR12-FW': {
          suggest: ['show access-list INSIDE_IN', 'show logging | include 52.96', 'show running-config access-group'],
          outputs: {
            'show access-list INSIDE_IN': aclOut,
            'show access-list': aclOut,
            'show running-config access-group': 'access-group INSIDE_IN in interface inside',
            'show logging': a => exOn(a) ? `%ASA-6-302013: Built outbound TCP connection 2201188 for outside:52.96.88.146/443 (52.96.88.146/443) to inside:10.12.0.21/51244 (198.51.100.12/51244)
%ASA-6-302013: Built outbound TCP connection 2201193 for outside:52.96.88.146/443 (52.96.88.146/443) to inside:10.12.0.34/60122 (198.51.100.12/60122)` : `%ASA-4-106023: Deny tcp src inside:10.12.0.21/51230 dst outside:52.96.88.146/443 by access-group "INSIDE_IN" [0x2f6b9a40, 0x0]
%ASA-4-106023: Deny tcp src inside:10.12.0.21/51231 dst outside:52.96.88.146/443 by access-group "INSIDE_IN" [0x2f6b9a40, 0x0]
%ASA-4-106023: Deny tcp src inside:10.12.0.34/60118 dst outside:52.96.88.146/443 by access-group "INSIDE_IN" [0x2f6b9a40, 0x0]`,
          },
        },
      },
      fixes: [{ id: 'ex', device: 'BR12-FW', any: [/^access-list inside_in line [1-3] extended permit tcp 10\.12\.0\.0 255\.255\.255\.0 52\.96\.0\.0 255\.252\.0\.0 eq (https|443)$/] }],
    },
    tasks: [
      { kind: 'choice', title: 'どこで止まっているか', q: 'PC-21 で <code>Test-NetConnection outlook.office365.com -Port 443</code>、BR12-FW で <code>show logging | include 52.96</code> を実行してください。分かることとして正しいものは？',
        options: ['名前の解決ができていない', 'PAC の DIRECT で拠点から出た TCP 443 が、BR12-FW の INSIDE_IN の最後の deny で拒否されている', 'PPPoE の回線が切れている', '本社のプロキシが Outlook を拒否している'],
        answer: 1, hint: 'ログの [ ] の中のハッシュ値を、show access-list の行の末尾の値と比べます。',
        explain: '名前は 52.96.88.146 に解決できています。ログの 106023 のハッシュ値 0x2f6b9a40 は line 3 の deny ip any any log です。INSIDE_IN には Teams のメディア（UDP 3478〜3481）の許可しかなく、Exchange Online の TCP 443 の許可がありません。' },
      { kind: 'choice', title: '設計の漏れ', q: 'この切り替えの設計で漏れていたことは？',
        options: ['PAC ファイルで DIRECT にした宛先を、拠点の FW でも許可すること（PAC と FW を同じ宛先の一覧からそろえる）', 'Teams を DIRECT にすること', 'ほかの Web を本社のプロキシに送ること', 'DNS を拠点で引くこと'],
        answer: 0, explain: 'PAC はブラウザやアプリが直接出すかを決めるだけで、FW の許可は別に要ります（Microsoft「Managing Microsoft 365 endpoints」）。PAC・FW・プロキシの迂回の一覧を、同じ版の宛先の一覧から作ります。' },
      { kind: 'fix', title: '修正', q: 'BR12-FW の INSIDE_IN の deny より上に、拠点の利用者（10.12.0.0/24）から Exchange Online の 52.96.0.0/14 への HTTPS を許可する行を入れて、保存してください。',
        fixes: ['ex'], verify: { device: 'PC-21', cmd: /^test-netconnection outlook\.office365\.com -port 443$/i, label: 'PC-21 で <code>Test-NetConnection outlook.office365.com -Port 443</code>' }, save: 'BR12-FW',
        explain: '<pre>access-list INSIDE_IN line 3 extended permit tcp 10.12.0.0 255.255.255.0 52.96.0.0 255.252.0.0 eq https</pre>TcpTestSucceeded が True になり、ログが Built outbound TCP connection に変わります。実際の作業では、一覧の ID 1 のほかのアドレス（13.107.128.0/22、40.96.0.0/13 など）と TCP 80・UDP 443 も同じ版で入れます。' },
      { kind: 'choice', title: '名前を引く場所', q: 'PC-21 の DNS サーバは拠点の 10.12.0.1 です。もしこれを本社の DNS のままにしていたら、何が起きますか？',
        options: ['名前を解決できなくなる', '本社に近い Microsoft 365 の入口のアドレスが返り、拠点から遠い入口に接続する', 'PAC が読めなくなる', '何も変わらない'],
        answer: 1, explain: 'SaaS の DNS は問い合わせた場所に近い入口を返します。拠点から直接出すなら、名前も拠点の出口から引きます（Microsoft「Microsoft 365 network connectivity principles」: ローカルの DNS とローカルの出口を一緒に実装する）。' },
      { kind: 'multi', title: '一覧が変わったとき', q: 'Microsoft 365 の宛先の一覧（Web Service）が更新されたとき、同じ版にそろえて直すものをすべて選んでください。',
        options: ['PAC ファイル', '拠点の FW の許可', '本社のプロキシの迂回の一覧', '拠点のスイッチの VLAN'],
        answer: [0, 1, 2], explain: '3 つは同じ宛先の一覧から作るので、版を記録して一緒に更新します。片方だけ変えると、今回のように DIRECT の通信が FW で拒否されます。' },
    ],
  };

  // ================================================================ ts-secinc: C2 サーバと通信した端末を特定して隔離する
  const isoOn = a => a.has('iso');
  const secLab = {
    id: 'c2-host-trace-isolate', stage: 3, level: 3, type: 'trouble', time: '30分',
    title: '攻撃者のサーバと通信した社内の端末を特定し、隔離する',
    skills: ['セキュリティインシデント', 'FW のログ', 'ARP・MAC アドレスの表', '隔離 VLAN'],
    scenario: `
      <p>外部の機関から「貴社のアドレス <code>203.0.113.10</code> が、攻撃者の C2 サーバ <code>198.51.100.66</code> と通信している」と通報がありました。203.0.113.10 は本社の FW01 の PAT のアドレスで、社内の全端末がこのアドレスでインターネットに出ます。</p>
      <p>対応の手順書では、端末を特定したら、判断者の承認のもとで端末のポートを隔離用の VLAN 999 に移すことになっています（電源は切らない）。判断者の承認は得ています。FW01・CORE1・ACC-3F にログインできます。</p>`,
    topology: `
   [端末] ── ACC-3F ── Gi1/0/24 [CORE1] ── [FW01 PAT 203.0.113.10] ── インターネット ── C2 198.51.100.66`,
    cli: {
      devices: {
        'FW01': {
          suggest: ['show logging | include 198.51.100.66', 'show conn address 198.51.100.66'],
          outputs: {
            'show logging': `%ASA-6-302013: Built outbound TCP connection 7712345 for outside:198.51.100.66/443 (198.51.100.66/443) to inside:10.3.0.57/52114 (203.0.113.10/52114)
%ASA-6-302014: Teardown TCP connection 7712345 for outside:198.51.100.66/443 to inside:10.3.0.57/52114 duration 0:00:31 bytes 18342 TCP FINs
%ASA-6-302013: Built outbound TCP connection 7714020 for outside:198.51.100.66/443 (198.51.100.66/443) to inside:10.3.0.57/52131 (203.0.113.10/52131)`,
            'show conn address 198.51.100.66': a => isoOn(a) ? '0 in use, 1882 most used' : `1 in use, 1882 most used
TCP outside  198.51.100.66:443 inside  10.3.0.57:52131, idle 0:00:04, bytes 6120, flags UIO`,
          },
        },
        'CORE1': {
          suggest: ['show ip arp 10.3.0.57', 'show mac address-table address 00aa.bb12.3457', 'show cdp neighbors Gi1/0/24'],
          outputs: {
            'show ip arp 10.3.0.57': `Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  10.3.0.57              12   00aa.bb12.3457  ARPA   Vlan30`,
            'show mac address-table address 00aa.bb12.3457': `          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  30    00aa.bb12.3457    DYNAMIC     Gi1/0/24
Total Mac Addresses for this criterion: 1`,
            'show cdp neighbors Gi1/0/24': `Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
ACC-3F           Gig 1/0/24        162             S I    C9200L-48 Gig 1/0/49`,
          },
        },
        'ACC-3F': {
          suggest: ['show mac address-table address 00aa.bb12.3457', 'show interfaces Gi1/0/14 status', 'show running-config interface Gi1/0/14'],
          outputs: {
            'show mac address-table address 00aa.bb12.3457': a => isoOn(a) ? `          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
 999    00aa.bb12.3457    DYNAMIC     Gi1/0/14
Total Mac Addresses for this criterion: 1` : `          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  30    00aa.bb12.3457    DYNAMIC     Gi1/0/14
Total Mac Addresses for this criterion: 1`,
            'show interfaces Gi1/0/14 status': a => `
Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/14     3F-DESK-14         connected    ${isoOn(a) ? '999' : '30 '}        a-full a-1000 10/100/1000BaseTX`,
            'show running-config interface Gi1/0/14': a => `interface GigabitEthernet1/0/14
 description 3F-DESK-14
 switchport access vlan ${isoOn(a) ? '999' : '30'}
 switchport mode access
 spanning-tree portfast
end`,
          },
        },
      },
      fixes: [{ id: 'iso', device: 'ACC-3F', any: [P('interface gi1/0/14 / switchport access vlan 999')] }],
    },
    tasks: [
      { kind: 'input', title: '社内のアドレス', q: 'FW01 で <code>show logging | include 198.51.100.66</code> を実行してください。C2 サーバと通信した社内の端末の IP アドレス（NAT の前）は？',
        placeholder: '例: 10.0.0.1', accept: [/^10\.3\.0\.57$/], answerText: '10.3.0.57',
        explain: '302013 の inside:10.3.0.57/52114 が NAT の前のアドレスで、括弧内の 203.0.113.10/52114 が変換後のアドレスです。通報の 203.0.113.10 は全端末が共有するので、これだけでは端末は分かりません。' },
      { kind: 'table', title: '端末までたどる', q: 'CORE1 と ACC-3F で表を引き、端末の MAC アドレスと、端末がつながるスイッチとポートを書いてください。',
        rowHead: '項目', cols: [{ key: 'v', label: '値', placeholder: '' }],
        rows: [{ label: 'MAC アドレス（CORE1 の ARP の表）' }, { label: 'CORE1 から先のスイッチ（CDP）' }, { label: '端末がつながるポート（そのスイッチの MAC アドレスの表）' }],
        check: rows => {
          const e = {};
          if (norm(rows[0].v) !== '00aa.bb12.3457') e[0] = 'show ip arp 10.3.0.57 の Hardware Addr';
          if (norm(rows[1].v) !== 'acc-3f') e[1] = 'CORE1 の Gi1/0/24 の先。show cdp neighbors Gi1/0/24 の Device ID';
          if (!/^(gi|gigabitethernet)1\/0\/14$/.test(norm(rows[2].v))) e[2] = 'ACC-3F の show mac address-table address の Ports';
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '00aa.bb12.3457 / ACC-3F / Gi1/0/14',
        explain: 'CORE1 では MAC アドレスは Gi1/0/24（ACC-3F へのアップリンク）に見えます。アップリンクの先のスイッチで同じ MAC アドレスを引き、アクセスポートまでたどります。' },
      { kind: 'choice', title: '封じ込めの手段', q: '手順書に従って封じ込めます。この端末に対して行うこととして適切なものは？',
        options: ['端末の電源を切るよう利用者に連絡する', 'ACC-3F の Gi1/0/14 を隔離用の VLAN 999 に移す（電源は入れたまま、調査用のサーバだけと通信できる）', 'CORE1 を再起動する', 'FW01 のログを消去する'],
        answer: 1, explain: '電源を切ると、メモリの中の情報など調べるための情報が失われます。隔離 VLAN は端末の通信を止めながら、セキュリティの担当が調査用のサーバから中身を保全できる状態を残します（NIST SP 800-61 Rev. 3 RS.MI-01 封じ込め、RS.AN-07 証拠の保全）。' },
      { kind: 'fix', title: '隔離', q: 'ACC-3F の Gi1/0/14 を VLAN 999 に移し、保存してください。作業の前に <code>show running-config interface Gi1/0/14</code> の出力を記録として残します。',
        fixes: ['iso'], verify: { device: 'ACC-3F', cmd: /^sh\S* int\S* gi\S*1\/0\/14 status$/i, label: 'ACC-3F で <code>show interfaces Gi1/0/14 status</code>' }, save: 'ACC-3F',
        explain: '<pre>interface GigabitEthernet1/0/14\n switchport access vlan 999</pre>Vlan が 999 になり、FW01 の <code>show conn address 198.51.100.66</code> のセッションも 0 になります。変更の前後の出力は、時刻・機器・作業者・承認者とともに記録に残します。' },
      { kind: 'choice', title: '次に調べること', q: '隔離の後、ネットワークの担当が続けて行うこととして最も適切なものは？',
        options: ['対応を終える', 'FW01 で 198.51.100.66 への通信を拒否するルールをログ付きで入れ、ほかの端末が同じ宛先に出ようとしていないかをログとフローで遡って調べる', 'ACC-3F を交換する', 'PAT のアドレスを変える'],
        answer: 1, explain: '1 台を隔離しても、ほかの端末が感染している可能性があります。宛先を拒否してログを取れば、同じ宛先に出ようとする端末が分かります。過去の通信は FW のログとフローの記録で遡ります。どの機器の時刻も NTP でそろっていることが前提です。' },
    ],
  };

  // ================================================================ design-param: パラメータシートの項目を決め、他人のシートをレビューする
  const sheetLab = {
    id: 'param-sheet-review-pair', stage: 3, level: 3, type: 'design', time: '30分',
    title: 'コアスイッチのパラメータシートをレビューし、項目の分け方を決める',
    skills: ['パラメータシート', '設計レビュー', '対になる値', 'テンプレート'],
    scenario: `
      <p>本社のコアスイッチ CORE1 / CORE2（冗長ペア）の更改で、後輩がパラメータシートを作りました。あなたはレビューの担当です。基本設計の方針は「利用者 VLAN 10 の仮想 IP は 10.0.10.1、CORE1 が Active」「CORE1 と CORE2 の間のトランクは VLAN 10・20・99 を通す」「OSPF はエリア 0、Hello 10 秒」です。</p>
      <table class="t"><tr><th>項目</th><th>CORE1</th><th>CORE2</th></tr>
        <tr><td>ホスト名</td><td>CORE1</td><td>CORE2</td></tr>
        <tr><td>Vlan10 の IP</td><td>10.0.10.2/24</td><td>10.0.10.3/24</td></tr>
        <tr><td>HSRP グループ 10 の仮想 IP</td><td>10.0.10.1</td><td>10.0.10.254</td></tr>
        <tr><td>HSRP の priority</td><td>110</td><td>100</td></tr>
        <tr><td>Po1（CORE 間）の許可 VLAN</td><td>10,20,99</td><td>10,20</td></tr>
        <tr><td>OSPF のエリア / Hello</td><td>0 / 10</td><td>0 / 10</td></tr>
        <tr><td>NTP サーバ</td><td>10.0.99.10</td><td>10.0.99.10</td></tr>
        <tr><td>syslog サーバ</td><td>10.0.99.20</td><td>10.0.99.21</td></tr></table>`,
    topology: `
   [CORE1 Active] ══ Po1（トランク）══ [CORE2 Standby]
         └──── 利用者 VLAN 10（仮想 IP 10.0.10.1）────┘`,
    tasks: [
      { kind: 'table', title: '対になる値のレビュー', q: '次の項目が、CORE1 と CORE2 の間、または基本設計の方針と食い違っていないかを <code>問題なし</code> か <code>要修正</code> で書いてください。',
        rowHead: 'シートの項目', cols: [{ key: 'r', label: 'レビューの結果', placeholder: '問題なし / 要修正' }],
        rows: [{ label: 'HSRP グループ 10 の仮想 IP' }, { label: 'HSRP の priority' }, { label: 'Po1 の許可 VLAN' }, { label: 'OSPF のエリア / Hello' }, { label: 'syslog サーバ' }],
        check: rows => {
          const ok = ['要修正', '問題なし', '要修正', '問題なし', '要修正'];
          const h = ['仮想 IP はペアで同じ値（方針は 10.0.10.1）', 'priority は Active にしたい側を大きくする（CORE1 が 110）', 'トランクの許可 VLAN は両端で同じ（方針は 10・20・99）', '両方とも方針どおり', '同じ syslog サーバに送る方針なら同じ値。どちらかの誤記'], e = {};
          rows.forEach((r, i) => { if (norm(r.r) !== ok[i]) e[i] = h[i]; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '要修正: 仮想 IP（CORE2 が 10.0.10.254）・Po1 の許可 VLAN（CORE2 に 99 がない）・syslog（CORE2 が 10.0.99.21）',
        explain: '仮想 IP が違うと 2 つの HSRP のグループが別々に Active になります。許可 VLAN が違うと VLAN 99 が CORE 間を通りません。priority は違っていてよい値で、方針どおり CORE1 が大きくなっています。' },
      { kind: 'table', title: '項目の分け方', q: 'シートを、機器ごとに値を変える「機器ごと」の項目と、全台で同じ値にする「共通」の項目に分けます。次の項目はどちらですか？',
        rowHead: '項目', cols: [{ key: 'k', label: '分け方', placeholder: '機器ごと / 共通' }],
        rows: [{ label: 'ホスト名' }, { label: 'Vlan10 の IP' }, { label: 'HSRP の仮想 IP' }, { label: 'NTP サーバ' }, { label: 'syslog サーバ' }],
        check: rows => {
          const ok = ['機器ごと', '機器ごと', '共通', '共通', '共通'], e = {};
          rows.forEach((r, i) => { if (norm(r.k) !== ok[i]) e[i] = i < 2 ? '台ごとに違う値' : 'ペアまたは全台で同じ値'; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '機器ごと: ホスト名・Vlan10 の IP　共通: HSRP の仮想 IP・NTP・syslog',
        explain: '同じでなければならない値を機器ごとの列に置くと、今回のように片方だけ違う値を書く誤りが起きます。共通の項目は 1 か所に書き、機器ごとの列から参照する形（共通のテンプレート）にします。' },
      { kind: 'choice', title: 'レビューの返し方', q: 'レビューの結果を後輩に返す方法として最も適切なものは？',
        options: ['口頭で「いくつか違う」と伝える', '指摘ごとに、項目・今の値・正しい値と根拠（基本設計の方針、または対になる値）を一覧にして返し、直した版で再レビューする', '自分でシートを直して、何も伝えない', '構築の当日に現地で直す'],
        answer: 1, explain: '指摘は、どこを・何に・なぜ直すかが分かる形で残します。直した版を再レビューして、指摘がすべて反映されたことを確かめてから構築業者に渡します。' },
      { kind: 'choice', title: '機械的に見つける', q: '同じ種類の誤り（ペアで同じはずの値が違う）を、次のシートから機械的に見つけるには？',
        options: ['シートの文字を大きくする', 'ペアで同じであるべき項目（仮想 IP、許可 VLAN、OSPF のタイマ、共通のサーバ）を一覧にし、2 列の値を比べる確認を作業の手順に入れる', 'レビューを省く', '機器ごとに別のファイルにする'],
        answer: 1, explain: '対になる値の一覧を持っておけば、表計算の比較やスクリプトで差分を出せます。レビューでは、比較で出た差分と、方針との一致を見ることに集中できます。' },
    ],
  };

  NW.addLabs([saasLab, secLab, sheetLab]);
})();
