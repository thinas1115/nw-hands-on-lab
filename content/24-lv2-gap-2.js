// スキルツリー Lv2 で課題がなかった段の課題（Issue #135）: パラメータシートを作る・SVI の構築・FW のポリシー・デフォルトルートの配布・OS 更新・台帳・SPAN
(function () {
  const P = CLI.pat;
  const W = () => NW.tools.W;
  const winPing = (dst, lines, recv) => `
Pinging ${dst} with 32 bytes of data:
${lines.join('\n')}

Ping statistics for ${dst}:
    Packets: Sent = 4, Received = ${recv}, Lost = ${4 - recv} (${(4 - recv) * 25}% loss),`;
  const reply = (dst, ttl, ms = 1) => winPing(dst, Array(4).fill(`Reply from ${dst}: bytes=32 time=${ms}ms TTL=${ttl}`), 4);
  const timeout = dst => winPing(dst, Array(4).fill('Request timed out.'), 0);
  const norm = v => String(v || '').replace(/[\s　]/g, '').replace(/[〜～~]/g, '-').replace(/[－−]/g, '-');

  // ================================================================ design-param: 割り当ての規則から、新しい拠点のパラメータシートを埋める
  const paramLab = {
    id: 'branch-param-sheet-fill', stage: 2, level: 2, type: 'design', time: '25分',
    title: '新しい拠点のパラメータシートを、社内の規則から埋める',
    skills: ['パラメータシート', 'アドレスの割り当て', '命名規則', '確認事項の管理'],
    scenario: `
      <p>来月開設する拠点 BR20 の構築を任されました。構築業者に渡すパラメータシートを、社内の規則から埋めます。拠点 BR20 には、アドレスのブロック <code>10.20.0.0/22</code> が割り当てられています。スイッチは 2 台（SW-BR20-01・02）、L3 はルータ BR-R20 です。</p>
      <table class="t"><tr><th>規則</th><th>内容</th></tr>
        <tr><td>サブネット</td><td>ブロックの先頭から /24 ずつ: 1 つ目 利用者 VLAN 10、2 つ目 音声 VLAN 20、3 つ目 予備、4 つ目 管理 VLAN 99</td></tr>
        <tr><td>ゲートウェイ</td><td>各サブネットの先頭（.1）。BR-R20 のサブインターフェイス</td></tr>
        <tr><td>機器の管理 IP</td><td>管理 VLAN の .11 から、スイッチの番号順</td></tr>
        <tr><td>DHCP の配布範囲</td><td>利用者 VLAN の .101〜.200</td></tr>
        <tr><td>ホスト名</td><td>SW-&lt;拠点&gt;-&lt;2 桁の番号&gt;</td></tr></table>`,
    topology: `
   [BR-R20] ── trunk ── [SW-BR20-01] ── [SW-BR20-02]
     Gi0/0/1.10 / .20 / .99（各サブネットの .1）`,
    tasks: [
      { kind: 'table', title: 'シートを埋める', q: '規則から値を決めて、表を埋めてください（サブネットは 10.20.0.0/24 の形、範囲は 10.20.0.101-10.20.0.200 の形）。',
        rowHead: 'シートの項目', cols: [{ key: 'v', label: '値', placeholder: '' }],
        rows: [{ label: '利用者 VLAN 10 のサブネット' }, { label: '利用者 VLAN 10 のゲートウェイ' }, { label: '音声 VLAN 20 のサブネット' }, { label: '管理 VLAN 99 のサブネット' }, { label: 'SW-BR20-02 の管理 IP' }, { label: '利用者 VLAN の DHCP の配布範囲' }],
        check: rows => {
          const ok = ['10.20.0.0/24', '10.20.0.1', '10.20.1.0/24', '10.20.3.0/24', '10.20.3.12', '10.20.0.101-10.20.0.200'];
          const h = ['ブロックの 1 つ目の /24', '1 つ目のサブネットの .1', 'ブロックの 2 つ目の /24', 'ブロックの 4 つ目の /24（3 つ目は予備）', '管理 VLAN の .11 から番号順（02 は 2 台目）', '利用者 VLAN の .101〜.200'], e = {};
          rows.forEach((r, i) => { if (norm(r.v) !== ok[i]) e[i] = h[i]; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '10.20.0.0/24 / 10.20.0.1 / 10.20.1.0/24 / 10.20.3.0/24 / 10.20.3.12 / 10.20.0.101-10.20.0.200',
        explain: '10.20.0.0/22 は 10.20.0.0〜10.20.3.255 で、/24 が 4 つ入ります（10.20.0.0、10.20.1.0、10.20.2.0、10.20.3.0）。管理 VLAN は 4 つ目の 10.20.3.0/24 で、SW-BR20-01 が .11、SW-BR20-02 が .12 です。' },
      { kind: 'input', title: '配る数', q: 'DHCP の配布範囲で、利用者の PC に配れるアドレスはいくつですか？',
        placeholder: '例: 50', accept: [/^100$/], answerText: '100',
        explain: '.101〜.200 は両端を含めて 200 − 101 + 1 = 100 個です。.2〜.100 は、プリンタなどの固定アドレスと機器のために残しています。拠点の人数が 100 人を超える計画なら、範囲を広げるか、ブロックを見直します。' },
      { kind: 'choice', title: '決まっていない値', q: 'インターネット回線の固定 IP アドレスは、回線の開通日まで ISP から通知されません。シートの書き方として適切なものは？',
        options: ['ほかの拠点と同じ値を仮に書いておく', '空欄のまま構築業者に渡す', '「未定」と書き、確認先（ISP の申込番号）と、いつまでに決まるか（開通の通知日）を確認事項の一覧に載せる', 'その行をシートから消す'],
        answer: 2, explain: '仮の値は、そのまま設定されて障害の原因になります。空欄は、決める人と期限が分かりません。決まっていない値は「未定」とし、誰がいつ決めるかを確認事項として管理します。決まったらシートの版を上げて渡し直します。' },
      { kind: 'choice', title: 'ゲートウェイの値', q: '構築業者から「SW-BR20-01 の ip default-gateway は何にしますか」と質問が来ました。答えは？',
        options: ['10.20.0.1（利用者 VLAN のゲートウェイ）', '10.20.3.1（管理 VLAN のゲートウェイ）', '10.20.3.11（自分の管理 IP）', '設定しない'],
        answer: 1, explain: 'L2 スイッチは管理 VLAN 99 の SVI だけに IP を持つので、別のネットワークへの応答は管理 VLAN のゲートウェイ 10.20.3.1（BR-R20 の Gi0/0/1.99）に送ります。シートの管理の欄にゲートウェイの行も足しておくと、同じ質問が来ません。' },
    ],
  };

  // ================================================================ rt-svi: L3 スイッチで VLAN 間ルーティングを組む（ip routing を入れていない）
  const rtOn = a => a.has('iprt');
  const sviLab = {
    id: 'l3sw-ip-routing-build', stage: 2, level: 2, type: 'ops', time: '20分',
    title: 'L3 スイッチで、利用者と音声の VLAN の間をルーティングする',
    skills: ['SVI', 'L3 スイッチ', 'ip routing', 'VLAN 間ルーティング'],
    scenario: `
      <p>拠点 BR21 で、ルータのサブインターフェイスで行っていた VLAN 間のルーティングを、新しい L3 スイッチ L3SW-21 に移しています。L3SW-21 には VLAN 10（<code>10.21.0.0/24</code>）と VLAN 20（<code>10.21.1.0/24</code>）の SVI を作りました。</p>
      <p>しかし、VLAN 10 の PC-A（<code>10.21.0.21</code>）から、ゲートウェイ（<code>10.21.0.1</code>）には ping が届くのに、VLAN 20 のプリントサーバ PS-B（<code>10.21.1.31</code>）には届きません。L3SW-21 と PC-A にログインできます。</p>`,
    topology: `
   [PC-A 10.21.0.21] ── VLAN 10 ── [L3SW-21] ── VLAN 20 ── [PS-B 10.21.1.31]
                         Vlan10 10.21.0.1 / Vlan20 10.21.1.1`,
    cli: {
      devices: {
        'L3SW-21': {
          suggest: ['show ip interface brief', 'show ip route', 'show running-config | include ^ip routing|^interface Vlan|ip address', 'show vlan brief'],
          outputs: {
            'show ip interface brief': `Interface              IP-Address      OK? Method Status                Protocol
Vlan1                  unassigned      YES unset  administratively down down
Vlan10                 10.21.0.1       YES manual up                    up
Vlan20                 10.21.1.1       YES manual up                    up
GigabitEthernet1/0/1   unassigned      YES unset  up                    up
GigabitEthernet1/0/2   unassigned      YES unset  up                    up`,
            'show ip route': a => rtOn(a) ? `Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP
       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area
       * - candidate default, U - per-user static route, o - ODR
       P - periodic downloaded static route, H - NHRP, l - LISP

Gateway of last resort is not set

      10.0.0.0/8 is variably subnetted, 4 subnets, 2 masks
C        10.21.0.0/24 is directly connected, Vlan10
L        10.21.0.1/32 is directly connected, Vlan10
C        10.21.1.0/24 is directly connected, Vlan20
L        10.21.1.1/32 is directly connected, Vlan20` : `Default gateway is not set

Host               Gateway           Last Use    Total Uses  Interface
ICMP redirect cache is empty`,
            'show running-config': a => `hostname L3SW-21
!${rtOn(a) ? '\nip routing\n!' : ''}
vlan 10
 name BR21-USER
vlan 20
 name BR21-PRINT
!
interface GigabitEthernet1/0/1
 switchport access vlan 10
 switchport mode access
!
interface GigabitEthernet1/0/2
 switchport access vlan 20
 switchport mode access
!
interface Vlan10
 ip address 10.21.0.1 255.255.255.0
!
interface Vlan20
 ip address 10.21.1.1 255.255.255.0
!
end`,
            'show vlan brief': `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi1/0/3, Gi1/0/4
10   BR21-USER                        active    Gi1/0/1
20   BR21-PRINT                       active    Gi1/0/2`,
          },
        },
        'PC-A': {
          type: 'pc', label: 'PC-A（VLAN 10）',
          suggest: ['ipconfig', 'ping 10.21.0.1', 'ping 10.21.1.31'],
          outputs: {
            'ipconfig': `
Ethernet adapter Ethernet:

   IPv4 Address. . . . . . . . . . . : 10.21.0.21
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.21.0.1`,
            'ping 10.21.0.1': reply('10.21.0.1', 255),
            'ping 10.21.1.1': reply('10.21.1.1', 255),
            'ping 10.21.1.31': a => rtOn(a) ? reply('10.21.1.31', 127) : timeout('10.21.1.31'),
          },
        },
      },
      fixes: [{ id: 'iprt', device: 'L3SW-21', any: [P('ip routing')] }],
    },
    tasks: [
      { kind: 'input', title: 'SVI の状態', q: 'L3SW-21 で <code>show ip interface brief</code> を実行し、Vlan20 の Status と Protocol を「Status / Protocol」の形で書いてください。',
        placeholder: '例: down / down', accept: [/^up\s*\/\s*up$/i], answerText: 'up / up',
        explain: 'Vlan10 も Vlan20 も up / up です。VLAN があり、その VLAN の up のポートがあるので、SVI は上がっています。SVI が上がっていても、ルーティングできるとは限りません。' },
      { kind: 'choice', title: 'show ip route の表示', q: '<code>show ip route</code> の表示は <code>Default gateway is not set</code> で、経路の一覧が出ません。これは何を表していますか？',
        options: ['経路がまだ学習されていない', 'ip routing が無効で、L3SW-21 はルータとして動いていない（自分宛て以外のパケットを別の VLAN に転送しない）', 'ゲートウェイの設定が誤っている', 'VLAN 20 の SVI が down している'],
        answer: 1,
        explain: 'ip routing が無効の Catalyst は、L2 スイッチと同じく「デフォルトゲートウェイ」の表示になります。SVI のアドレスには ping が届きますが（自分宛て）、VLAN 10 から VLAN 20 へのパケットは転送しません。ip routing を有効にすると、connected（C）と local（L）の経路が出ます。' },
      { kind: 'fix', title: '修正', q: 'L3SW-21 で VLAN 間のルーティングを有効にして保存し、PC-A から PS-B に届くことを確かめてください。',
        fixes: ['iprt'], verify: { device: 'PC-A', cmd: /^ping 10\.21\.1\.31$/, label: 'PC-A で <code>ping 10.21.1.31</code>' }, save: 'L3SW-21',
        explain: '<pre>ip routing</pre>有効にすると、<code>show ip route</code> に C 10.21.0.0/24（Vlan10）と C 10.21.1.0/24（Vlan20）が出て、2 つの VLAN の間を転送します。TTL が 128 から 127 に減っていることから、1 回ルーティングされたことが分かります。' },
      { kind: 'choice', title: '本社への経路', q: '次に、L3SW-21 から本社やインターネットへ出られるようにします。L3SW-21 に要る設定として適切なものは？（上流のルータ BR-R21 とは <code>10.21.255.0/30</code> でつなぐ）',
        options: ['ip default-gateway 10.21.255.1', 'ip route 0.0.0.0 0.0.0.0 10.21.255.1（または上流と OSPF）。BR-R21 にも 10.21.0.0/24・10.21.1.0/24 への戻りの経路を置く', 'Vlan10 に ip helper-address を入れる', '何もしなくてよい'],
        answer: 1, explain: 'ip routing を有効にした後は、ip default-gateway は使われません。スタティックのデフォルトルートか、ルーティングプロトコルで上流への経路を持ちます。上流のルータにも、拠点のサブネットへの戻りの経路が要ります（片道だけでは通信できません）。' },
    ],
  };

  // ================================================================ sec-fw: 追加したルールが deny の下にあり、一致しない
  const fwFixed = a => a.has('mv') && a.has('del');
  const fwAcl = a => fwFixed(a) ? `access-list OUTSIDE_IN; 4 elements; name hash: 0x6892a938
access-list OUTSIDE_IN line 1 extended permit tcp any host 10.50.0.10 eq https (hitcnt=48213) 0x2d6c1e01
access-list OUTSIDE_IN line 2 extended permit tcp any host 10.50.0.11 eq smtp (hitcnt=9120) 0x77a0c4b2
access-list OUTSIDE_IN line 3 extended permit tcp any host 10.50.0.20 eq https (hitcnt=37) 0x5e1f0a93
access-list OUTSIDE_IN line 4 extended deny ip any any log (hitcnt=88415) 0x0ac38d55` : `access-list OUTSIDE_IN; 4 elements; name hash: 0x6892a938
access-list OUTSIDE_IN line 1 extended permit tcp any host 10.50.0.10 eq https (hitcnt=48213) 0x2d6c1e01
access-list OUTSIDE_IN line 2 extended permit tcp any host 10.50.0.11 eq smtp (hitcnt=9120) 0x77a0c4b2
access-list OUTSIDE_IN line 3 extended deny ip any any log (hitcnt=88412) 0x0ac38d55
access-list OUTSIDE_IN line 4 extended permit tcp any host 10.50.0.20 eq https (hitcnt=0) 0x5e1f0a93`;
  const fwLab = {
    id: 'fw-rule-below-deny', stage: 2, level: 2, type: 'trouble', time: '20分',
    title: '公開した新しい Web サーバに、インターネットから届かない',
    skills: ['FW のポリシー', 'ACL の評価順', 'hitcnt', 'FW のログ'],
    scenario: `
      <p>本社の DMZ に、採用サイト用の Web サーバ WEB-REC（<code>10.50.0.20</code>、公開アドレスは NAT 済み）を立てました。担当者が FW01 の外側のポリシー OUTSIDE_IN に、HTTPS を許可するルールを追加しました。</p>
      <p>しかし、社外のスマートフォンから採用サイトを開くとタイムアウトします。FW01 にログインできます。</p>`,
    topology: `
   インターネット ── outside [FW01] dmz ── [WEB-REC 10.50.0.20]
                       access-group OUTSIDE_IN in interface outside`,
    cli: {
      devices: {
        'FW01': {
          suggest: ['show access-list OUTSIDE_IN', 'show running-config access-group', 'show logging | include 10.50.0.20'],
          outputs: {
            'show access-list OUTSIDE_IN': fwAcl,
            'show access-list': fwAcl,
            'show running-config access-group': 'access-group OUTSIDE_IN in interface outside',
            'show logging': a => fwFixed(a) ? `%ASA-6-302013: Built inbound TCP connection 51882131 for outside:198.51.100.77/51602 (198.51.100.77/51602) to dmz:10.50.0.20/443 (203.0.113.20/443)
%ASA-6-302013: Built inbound TCP connection 51882140 for outside:198.51.100.91/60122 (198.51.100.91/60122) to dmz:10.50.0.20/443 (203.0.113.20/443)` : `%ASA-4-106023: Deny tcp src outside:198.51.100.77/51544 dst dmz:10.50.0.20/443 by access-group "OUTSIDE_IN" [0x0ac38d55, 0x0]
%ASA-4-106023: Deny tcp src outside:198.51.100.77/51544 dst dmz:10.50.0.20/443 by access-group "OUTSIDE_IN" [0x0ac38d55, 0x0]
%ASA-4-106023: Deny tcp src outside:198.51.100.91/60110 dst dmz:10.50.0.20/443 by access-group "OUTSIDE_IN" [0x0ac38d55, 0x0]`,
          },
        },
      },
      fixes: [
        { id: 'del', device: 'FW01', any: [/^no access-list outside_in (line 4 )?extended permit tcp any host 10\.50\.0\.20 eq (https|443)$/] },
        { id: 'mv', device: 'FW01', any: [/^access-list outside_in line 3 extended permit tcp any host 10\.50\.0\.20 eq (https|443)$/] },
      ],
    },
    tasks: [
      { kind: 'input', title: '追加したルールの hitcnt', q: '<code>show access-list OUTSIDE_IN</code> を実行してください。追加した 10.50.0.20 の HTTPS のルールは何行目で、hitcnt はいくつですか？「行 / hitcnt」の形で書いてください。',
        placeholder: '例: 2 / 100', accept: [/^4\s*\/\s*0$/], answerText: '4 / 0',
        explain: '追加したルールは line 4 で、hitcnt=0 です。一度も一致していません。' },
      { kind: 'choice', title: '一致しない理由', q: 'ログの <code>%ASA-4-106023 ... by access-group "OUTSIDE_IN" [0x0ac38d55, 0x0]</code> の 0x0ac38d55 は、どの行のハッシュ値ですか？ そして、なぜ追加したルールに一致しないのですか？',
        options: ['line 1。10.50.0.10 と取り違えている', 'line 3 の deny ip any any。ACL は上の行から照合し、最初に一致した行で決まるので、その下の line 4 には届かない', 'line 4。ルールのポートが違う', 'NAT の設定がないから'],
        answer: 1, hint: '行の末尾の 0x で始まる値と、ログの [ ] の中の値を比べます。',
        explain: 'ログの 1 つ目の値 0x0ac38d55 は line 3（deny ip any any log）のハッシュ値で、この行で破棄されたことを示します。<code>access-list</code> を行番号なしで追加すると末尾に入るので、deny の下になりました。line 3 の hitcnt が増え続けているのも、この通信を止めているのが line 3 だからです。' },
      { kind: 'fix', title: '修正', q: '末尾のルールを消し、同じルールを deny より上（line 3）に入れて、保存してください。<br><span class="small">ASA では <code>access-list &lt;名前&gt; line &lt;番号&gt; extended ...</code> で位置を指定して追加できます。同じルールは 2 つ置けないので、先に末尾のルールを消します。</span>',
        fixes: ['del', 'mv'], verify: { device: 'FW01', cmd: /^sh\S* access-l\S*( outside_in)?$/i, label: '<code>show access-list OUTSIDE_IN</code>' }, save: 'FW01',
        explain: '<pre>no access-list OUTSIDE_IN extended permit tcp any host 10.50.0.20 eq https\naccess-list OUTSIDE_IN line 3 extended permit tcp any host 10.50.0.20 eq https</pre>新しいルールが line 3 に入り、deny は line 4 に下がります。hitcnt が増え、ログが Built inbound TCP connection に変わります。ASA 8.3 以降は、ACL に NAT の前の公開アドレスではなく、サーバの実アドレス（10.50.0.20）を書きます。' },
      { kind: 'choice', title: 'ルールを足すときの確かめ方', q: '次にルールを足すとき、作業前に確かめておくべきこととして最も適切なものは？',
        options: ['FW01 の CPU 使用率', '<code>show access-list</code> で既存の行の順番と、deny や同じ宛先を含む広いルールの位置を確かめ、入れる行番号を手順書に書く', 'サーバの OS のバージョン', 'ログの保存先'],
        answer: 1, explain: 'ACL は上から照合するので、入れる位置で結果が変わります。作業前に行の並びを見て、どこに入れるかを手順書に書き、作業後は hitcnt とログで一致したことを確かめます。' },
    ],
  };

  // ================================================================ rt-redist: BGP で受けたデフォルトルートを OSPF に流していない
  const dOn = a => a.has('dio');
  const defLab = {
    id: 'ospf-default-from-bgp', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: 'ISP から受けたデフォルトルートが、社内に届かない',
    skills: ['デフォルトルート', 'OSPF', '再配布', 'BGP（ISP）'],
    scenario: `
      <p>本社のインターネットの出口を、スタティックルートから ISP との eBGP に切り替えました。出口ルータ EDGE-R1（AS 65001）は ISP（AS 64500）からデフォルトルートだけを受け取ります。社内の経路は OSPF で、コアスイッチ CORE1 は EDGE-R1 と OSPF の隣接を張っています。</p>
      <p>切り替えの後、社内の PC からインターネットに出られなくなりました。作業者のメモ:「OSPF に BGP を再配布したので、デフォルトルートも社内に流れるはず」。EDGE-R1・CORE1・PC-10 にログインできます。</p>`,
    topology: `
   [PC-10] ── [CORE1] ── OSPF ── [EDGE-R1 AS 65001] ── eBGP ── ISP（AS 64500）── インターネット
                 10.0.255.2        10.0.255.1  / 203.0.113.2         203.0.113.1`,
    cli: {
      devices: {
        'EDGE-R1': {
          suggest: ['show ip bgp summary', 'show ip route 0.0.0.0', 'show running-config | section router ospf'],
          outputs: {
            'show ip bgp summary': `BGP router identifier 10.0.255.1, local AS number 65001
BGP table version is 3, main routing table version 3

Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
203.0.113.1     4        64500     312     309        3    0    0 04:12:33        1`,
            'show ip route 0.0.0.0': `Routing entry for 0.0.0.0/0, supernet
  Known via "bgp 65001", distance 20, metric 0, candidate default path
  Tag 64500, type external
  Last update from 203.0.113.1 04:12:33 ago
  Routing Descriptor Blocks:
  * 203.0.113.1, from 203.0.113.1, 04:12:33 ago
      Route metric is 0, traffic share count is 1
      AS Hops 1
      Route tag 64500`,
            'show running-config': a => `router ospf 1
 router-id 10.0.255.1
 redistribute bgp 65001 subnets
 network 10.0.255.0 0.0.0.3 area 0${dOn(a) ? '\n default-information originate' : ''}
!
router bgp 65001
 neighbor 203.0.113.1 remote-as 64500
!
end`,
          },
        },
        'CORE1': {
          suggest: ['show ip route 0.0.0.0', 'show ip ospf neighbor', 'show ip route ospf'],
          outputs: {
            'show ip route 0.0.0.0': a => dOn(a) ? `Routing entry for 0.0.0.0/0, supernet
  Known via "ospf 1", distance 110, metric 1, candidate default path
  Tag 1, type extern 2, forward metric 1
  Last update from 10.0.255.1 on GigabitEthernet1/0/24, 00:00:14 ago
  Routing Descriptor Blocks:
  * 10.0.255.1, from 10.0.255.1, 00:00:14 ago, via GigabitEthernet1/0/24
      Route metric is 1, traffic share count is 1
      Route tag 1` : '% Network not in table',
            'show ip ospf neighbor': `
Neighbor ID     Pri   State           Dead Time   Address         Interface
10.0.255.1        1   FULL/DR         00:00:34    10.0.255.1      GigabitEthernet1/0/24`,
            'show ip route ospf': a => dOn(a) ? `Gateway of last resort is 10.0.255.1 to network 0.0.0.0

O*E2  0.0.0.0/0 [110/1] via 10.0.255.1, 00:00:14, GigabitEthernet1/0/24` : 'Gateway of last resort is not set\n',
          },
        },
        'PC-10': {
          type: 'pc', label: 'PC-10',
          suggest: ['ping 203.0.113.80', 'tracert -d 203.0.113.80'],
          outputs: {
            'ping 203.0.113.80': a => dOn(a) ? reply('203.0.113.80', 52, 8) : winPing('203.0.113.80', Array(4).fill('Reply from 10.0.10.1: Destination net unreachable.'), 4),
          },
        },
      },
      fixes: [{ id: 'dio', device: 'EDGE-R1', any: [P('router ospf 1 / default-information originate')] }],
    },
    tasks: [
      { kind: 'choice', title: 'どこで経路が切れているか', q: 'EDGE-R1 と CORE1 で <code>show ip route 0.0.0.0</code> を実行してください。分かることとして正しいものは？',
        options: ['EDGE-R1 も CORE1 もデフォルトルートを持っていない', 'EDGE-R1 は BGP でデフォルトルートを持つが、CORE1 は持っていない。OSPF の隣接は FULL なので、EDGE-R1 が OSPF にデフォルトルートを広告していない', 'CORE1 の OSPF の隣接が切れている', 'ISP との BGP が切れている'],
        answer: 1, explain: 'EDGE-R1 は Known via "bgp 65001" で 0.0.0.0/0 を持っています（State/PfxRcd 1）。CORE1 は % Network not in table で、OSPF の隣接は FULL です。経路は EDGE-R1 から OSPF に入っていません。' },
      { kind: 'choice', title: '再配布でデフォルトが流れない理由', q: 'EDGE-R1 の OSPF には <code>redistribute bgp 65001 subnets</code> が入っています。それでもデフォルトルートが流れない理由として正しいものは？',
        options: ['subnets を付けたから', 'OSPF は、redistribute ではデフォルトルート（0.0.0.0/0）を広告しない。デフォルトルートは default-information originate で広告する', 'BGP の AS 番号が違うから', 'CORE1 が area 0 にいないから'],
        answer: 1, explain: 'IOS の OSPF は、再配布の対象にデフォルトルートがあっても、それを外部経路として広告しません。デフォルトルートを広告するのは <code>default-information originate</code> です。ISP からデフォルトルートだけを受けているので、redistribute bgp は何も流していません。' },
      { kind: 'fix', title: '修正', q: 'EDGE-R1 の OSPF でデフォルトルートを広告するようにして保存し、CORE1 の経路表で確かめてください。',
        fixes: ['dio'], verify: { device: 'CORE1', cmd: /^sh\S* ip ro\S*( 0\.0\.0\.0| ospf)$/i, label: 'CORE1 で <code>show ip route 0.0.0.0</code>' }, save: 'EDGE-R1',
        explain: '<pre>router ospf 1\n default-information originate</pre>CORE1 に O*E2 0.0.0.0/0 が入り、Gateway of last resort が 10.0.255.1 になります。always を付けない場合、EDGE-R1 が BGP のデフォルトルートを失うと広告も止まります。不要になった redistribute bgp 65001 subnets は、変更の手順に沿って外します（ISP から多くの経路を受けるようになったとき、社内に流れてしまうため）。' },
      { kind: 'choice', title: 'always を付けるか', q: '将来、出口ルータを 2 台（ISP も 2 社）にする計画です。<code>default-information originate always</code> を付けると何が起きますか？',
        options: ['ISP との BGP が切れても、そのルータはデフォルトルートを広告し続け、社内の通信が切れた出口に流れることがある', '経路の数が減る', 'BGP のピアが早く上がる', '何も変わらない'],
        answer: 0, explain: 'always は、自分がデフォルトルートを持っていなくても広告します。出口が 2 つあるときは、ISP 側が切れた出口にも社内の通信が向かうので、付けずに「BGP でデフォルトを受けている間だけ広告する」形にします。出口が 1 つで、上流の経路の有無に関係なく出口を決めたいときに使います。' },
    ],
  };

  // ================================================================ ops-lifecycle: OS を転送したが、boot system が古いまま再起動した
  const newImg = 'cat9k_iosxe.17.09.05.SPA.bin', oldImg = 'cat9k_iosxe.17.06.04.SPA.bin', md5 = '7f3a91c6e0b24d58a13c9e2f0d6b4a87';
  const bootNew = a => a.has('bootnew') && a.has('bootold');
  const osLab = {
    id: 'os-upgrade-boot-system', stage: 2, level: 2, type: 'ops', time: '25分',
    title: 'OS を更新して再起動したのに、古い版で起動した',
    skills: ['OS 更新', 'boot system', 'MD5 の照合', '片系ずつの作業'],
    scenario: `
      <p>本社のコアスイッチ CORE1 / CORE2（冗長ペア）の OS を、17.6.4 から 17.9.5 に更新しています。CORE2 を先に作業し、昨夜の作業者が新しいイメージを flash: に転送して CORE2 を再起動しました。しかし、作業記録には「再起動後の版を見ていない」とあります。</p>
      <p>今夜、CORE2 の作業を仕上げます。CORE2 にログインできます。メーカーのダウンロードページに載っている 17.9.5 のイメージの MD5 は <code>${md5}</code> です。CORE2 は今 HSRP の Standby で、通信は CORE1 を通っています。</p>`,
    topology: `
   [CORE1 Active] ══ HSRP / OSPF ══ [CORE2 Standby（作業中）]`,
    cli: {
      devices: {
        'CORE2': {
          suggest: ['show version | include Version|System image|uptime', 'dir flash: | include .bin', `verify /md5 flash:${newImg}`, 'show boot', 'show standby brief'],
          outputs: {
            'show version': `Cisco IOS XE Software, Version 17.06.04
Cisco IOS Software [Bengaluru], Catalyst L3 Switch Software (CAT9K_IOSXE), Version 17.6.4, RELEASE SOFTWARE (fc1)
CORE2 uptime is 9 hours, 12 minutes
System returned to ROM by Reload Command
System image file is "flash:${oldImg}"`,
            'dir flash:': `Directory of flash:/

  311298  -rw-   1081574812  Mar 14 2025 02:11:40 +09:00  ${oldImg}
  311305  -rw-   1199383712  Dec 20 2026 22:41:07 +09:00  ${newImg}

11353194496 bytes total (6894101504 bytes free)`,
            [`verify /md5 flash:${newImg}`]: `.......................................................................Done!
verify /md5 (flash:${newImg}) = ${md5}`,
            'show boot': a => `BOOT variable = flash:${bootNew(a) ? newImg : oldImg};
Configuration file is
Manual Boot = no
Enable Break = no`,
            'show running-config': a => `hostname CORE2
!
boot system flash:${bootNew(a) ? newImg : oldImg}
!
end`,
            'show standby brief': `                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   90  P Standby 10.0.10.2       local           10.0.10.1
Vl20        20   90  P Standby 10.0.20.2       local           10.0.20.1`,
          },
        },
      },
      fixes: [
        { id: 'bootold', device: 'CORE2', any: [P(`no boot system flash:${oldImg.toLowerCase()}`), P('no boot system')] },
        { id: 'bootnew', device: 'CORE2', any: [P(`boot system flash:${newImg.toLowerCase()}`)] },
      ],
    },
    tasks: [
      { kind: 'input', title: '今の版', q: 'CORE2 で <code>show version</code> を実行してください。今動いている OS の版は？（17.x.x の形で）',
        placeholder: '例: 17.1.1', accept: [/^17\.0?6\.0?4$/], answerText: '17.6.4',
        explain: '1 行目の Version 17.06.04 と、System image file の 17.06.04 のファイル名から、古い版で起動していることが分かります。再起動の後は、必ずこの 2 か所を見ます。' },
      { kind: 'input', title: 'イメージの照合', q: '転送した 17.9.5 のイメージの MD5 を <code>verify /md5</code> で求め、メーカーの値と比べてください。結果は <code>一致</code> か <code>不一致</code> か？',
        placeholder: '一致 / 不一致', accept: [/^一致$/], answerText: '一致',
        explain: '転送したファイルは壊れていません。不一致なら、そのイメージでは起動せず、転送し直します。' },
      { kind: 'choice', title: '古い版で起動した理由', q: '<code>show boot</code> を見て、古い版で起動した理由を選んでください。',
        options: ['新しいイメージが壊れていた', 'BOOT variable（boot system）が古いイメージのままで、再起動のときに古いファイルを読み込んだ', 'flash: の空きが足りない', 'HSRP が Standby だから'],
        answer: 1, explain: 'ファイルを転送しただけでは、起動するイメージは変わりません。<code>show boot</code> の BOOT variable が、再起動のときに読み込むファイルです。boot system を新しいファイルに変え、保存してから再起動します。' },
      { kind: 'fix', title: '起動するイメージを変える', q: 'boot system を新しいイメージだけにして、保存してください（再起動は CORE1 の状態を確かめてから行うので、ここでは <code>show boot</code> まで）。',
        fixes: ['bootold', 'bootnew'], verify: { device: 'CORE2', cmd: /^sh\S* boot$/i, label: '<code>show boot</code>' }, save: 'CORE2',
        explain: `<pre>no boot system flash:${oldImg}\nboot system flash:${newImg}\nend\nwrite memory</pre>BOOT variable に複数のファイルがあると先頭から順に試すので、古い行が先に残っていると古いイメージで起動します。BOOT variable が新しいファイルだけになったことを確かめてから、再起動します。Catalyst 9000 の install モードでは、この手順の代わりに install add file ... activate commit を使います。` },
      { kind: 'order', title: '冗長ペアの更新の順番', q: 'CORE2 の再起動から、CORE1 の更新を始めるまでの手順を、正しい順に並べてください。',
        items: ['CORE2 が Standby で、通信が CORE1 を通っていることを確かめる', 'CORE2 を再起動する', 'CORE2 の show version で 17.9.5、OSPF の隣接・HSRP の状態が元に戻ったことを確かめる', 'CORE1 の作業を始める（同じ手順）', '台帳の OS の欄を更新する'],
        explain: '片系ずつ作業し、1 台目が新しい版で元の状態に戻ったことを確かめてから 2 台目に進みます。2 台を同時に再起動すると、通信が止まります。終わったら台帳の OS の版を更新します。' },
    ],
  };

  // ================================================================ ops-doc: 交換（RMA）の後、台帳を実機に合わせて更新する
  const ledLab = {
    id: 'ledger-update-after-rma', stage: 2, level: 2, type: 'ops', time: '20分',
    title: '故障機の交換の後、台帳を実機に合わせて更新する',
    skills: ['構成台帳', 'show inventory', '設定の照合', '作業記録'],
    scenario: `
      <p>先週、拠点 BR12 のスイッチ SW-BR12-01 が故障し、保守業者が交換品（RMA）に入れ替えました。交換の作業記録には「設定を戻した、通信 OK」としか書かれていません。</p>
      <p>あなたは台帳の担当です。台帳の SW-BR12-01 の行を、実機と照合して更新してください。SW-BR12-01 にログインできます。</p>
      <table class="t"><tr><th>台帳の項目</th><th>台帳の値（交換前のまま）</th></tr>
        <tr><td>機種（PID）</td><td>C9200L-24P-4G</td></tr><tr><td>シリアル番号</td><td>JAE24410K2C</td></tr>
        <tr><td>OS</td><td>17.9.5</td></tr><tr><td>管理 IP</td><td>10.12.99.11</td></tr>
        <tr><td>アップリンク</td><td>Gi1/0/28 → BR12-R1 Gi0/0/1</td></tr><tr><td>保守契約</td><td>2028-03-31 まで（シリアル番号で登録）</td></tr></table>`,
    topology: `
   [BR12-R1] Gi0/0/1 ── Gi1/0/28 [SW-BR12-01（交換品）]`,
    cli: {
      devices: {
        'SW-BR12-01': {
          suggest: ['show inventory', 'show version | include Version', 'show ip interface brief | include Vlan99', 'show cdp neighbors'],
          outputs: {
            'show inventory': `NAME: "c92xxL Stack", DESCR: "c92xxL Stack"
PID: C9200L-24P-4G     , VID: V02  , SN: JAE25120ABC

NAME: "Switch 1", DESCR: "C9200L-24P-4G"
PID: C9200L-24P-4G     , VID: V02  , SN: JAE25120ABC`,
            'show version': `Cisco IOS XE Software, Version 17.06.04
Cisco IOS Software [Bengaluru], Catalyst L3 Switch Software (CAT9K_LITE_IOSXE), Version 17.6.4, RELEASE SOFTWARE (fc1)
SW-BR12-01 uptime is 6 days, 3 hours, 41 minutes`,
            'show ip interface brief': `Interface              IP-Address      OK? Method Status                Protocol
Vlan1                  unassigned      YES unset  administratively down down
Vlan99                 10.12.99.11     YES NVRAM  up                    up
GigabitEthernet1/0/1   unassigned      YES unset  up                    up
GigabitEthernet1/0/28  unassigned      YES unset  up                    up`,
            'show cdp neighbors': `Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
BR12-R1          Gig 1/0/28        151             R B S I ISR4331   Gig 0/0/1`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: '台帳と実機の照合', q: '台帳の項目ごとに、実機と <code>一致</code> か <code>不一致</code> かを書いてください。',
        rowHead: '台帳の項目', cols: [{ key: 'r', label: '照合の結果', placeholder: '一致 / 不一致' }],
        rows: [{ label: '機種（PID）' }, { label: 'シリアル番号' }, { label: 'OS' }, { label: '管理 IP' }, { label: 'アップリンク' }],
        check: rows => {
          const ok = ['一致', '不一致', '不一致', '一致', '一致'], h = ['show inventory の PID', 'show inventory の SN', 'show version の Version', 'show ip interface brief の Vlan99', 'show cdp neighbors'], e = {};
          rows.forEach((r, i) => { if (norm(r.r) !== ok[i]) e[i] = h[i] + ' を見る'; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '不一致は 2 つ: シリアル番号（JAE25120ABC）と OS（17.6.4）',
        explain: '交換品なので、機種が同じでもシリアル番号は変わります。OS は交換品に入っていた 17.6.4 のままで、ほかの拠点の 17.9.5 とそろっていません。設定（管理 IP・アップリンク）は戻っています。' },
      { kind: 'input', title: '新しいシリアル番号', q: '台帳に書く新しいシリアル番号は？',
        placeholder: '例: ABC12345678', accept: [/^jae25120abc$/i], answerText: 'JAE25120ABC',
        explain: '<code>show inventory</code> の SN の値です。機器の筐体のラベルとも同じです。' },
      { kind: 'choice', title: '台帳のほかに直すこと', q: '照合の結果から、台帳を書き換えるほかに必要な対応として適切なものは？',
        options: ['何もしない（通信できているので問題ない）', '保守契約の登録をシリアル番号 JAE25120ABC に切り替えるよう保守業者に依頼し、OS を 17.9.5 にそろえる作業を計画する', '交換品を返品する', '台帳から SW-BR12-01 の行を消す'],
        answer: 1, explain: '保守契約はシリアル番号で登録しているので、切り替えないと次の故障で保守を受けられないことがあります。OS が拠点ごとにそろっていないと、既知の不具合の影響の調べ方が変わるので、更新の計画に入れます。' },
      { kind: 'choice', title: '交換の手順の見直し', q: '同じことを防ぐために、交換の作業の手順に足すこととして最も適切なものは？',
        options: ['「通信 OK」の欄を太字にする', '交換後の確認に「show inventory の SN と show version の版を記録し、台帳と保守契約の担当に連絡する」を入れる', '交換は台帳の担当が行う', '交換品は同じ OS のものだけを受け取る'],
        answer: 1, explain: '作業記録に、確認した値（SN と OS の版）を残す項目を手順に入れます。値が記録にあれば、台帳や保守契約を更新する人が実機に入らずに済みます。' },
    ],
  };

  // ================================================================ ops-capture: SPAN の向きが rx だけで、片方向しか取れていない
  const sv = '10.1.30.10', cl = '10.1.10.25', svM = '00:50:56:a1:30:10', gwM = '00:1e:7a:01:00:30', clM = '3c:52:82:10:00:25';
  const spanPkts = sim => {
    const w = W(), both = sim.applied.has('both');
    const toSv = { smac: gwM, dmac: svM }, fromSv = { smac: svM, dmac: gwM };
    const all = [
      [w.tcp(Object.assign({ t: 0.100, src: cl, dst: sv, sport: 53211, dport: 443, flags: 'S', mss: 1460, wscale: 8, ttl: 127 }, toSv)), 'in'],
      [w.tcp(Object.assign({ t: 0.1003, src: sv, dst: cl, sport: 443, dport: 53211, flags: 'SA', ack: 1, mss: 1460, wscale: 7 }, fromSv)), 'out'],
      [w.tcp(Object.assign({ t: 0.1012, src: cl, dst: sv, sport: 53211, dport: 443, flags: 'A', seq: 1, ack: 1, ttl: 127 }, toSv)), 'in'],
      [w.tcp(Object.assign({ t: 0.1015, src: cl, dst: sv, sport: 53211, dport: 443, flags: 'PA', seq: 1, ack: 1, plen: 517, app: 'tls', appInfo: 'Client Hello', ttl: 127 }, toSv)), 'in'],
      [w.tcp(Object.assign({ t: 0.1031, src: sv, dst: cl, sport: 443, dport: 53211, flags: 'A', seq: 1, ack: 518 }, fromSv)), 'out'],
      [w.tcp(Object.assign({ t: 0.1040, src: sv, dst: cl, sport: 443, dport: 53211, flags: 'PA', seq: 1, ack: 518, plen: 1400, app: 'tls', appInfo: 'Server Hello, Certificate' }, fromSv)), 'out'],
    ];
    return all.filter(([, d]) => both || d === 'out').map(([p]) => p);
  };
  const spanLab = {
    id: 'span-source-direction', stage: 2, level: 2, type: 'ops', time: '20分',
    title: 'SPAN でサーバの通信を取ったら、片方向しか映らない',
    skills: ['SPAN', 'パケットキャプチャ', 'monitor session', '送受信の向き'],
    scenario: `
      <p>勤怠システムのサーバ SV1（<code>${sv}</code>）が遅いという問い合わせの調査で、サーバがつながるスイッチ ACC1 の Gi1/0/10 を SPAN で Gi1/0/48 に複製し、解析用 PC でキャプチャを取りました。</p>
      <p>ところが、📡 キャプチャを見ると、クライアントからサーバへのパケットが 1 つも映っていません。ACC1 にログインできます。SPAN の設定を直して、取り直してください。</p>`,
    topology: `
   クライアント（10.1.10.25）── … ── [ACC1] Gi1/0/10 ── [SV1 ${sv}]
                                        Gi1/0/48 ── [解析用 PC（Wireshark）]`,
    cli: {
      devices: {
        'ACC1': {
          suggest: ['show monitor session 1', 'show running-config | include monitor', 'show interfaces Gi1/0/48 status'],
          outputs: {
            'show monitor session 1': a => `Session 1
---------
Type                     : Local Session
Source Ports             :
    ${a.has('both') ? 'Both                 : Gi1/0/10' : 'RX Only              : Gi1/0/10'}
Destination Ports        : Gi1/0/48
    Encapsulation        : Native
          Ingress        : Disabled`,
            'show running-config': a => `monitor session 1 source interface Gi1/0/10 ${a.has('both') ? 'both' : 'rx'}
monitor session 1 destination interface Gi1/0/48`,
            'show interfaces Gi1/0/48 status': `
Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/48     ANALYZER           monitoring   1            a-full a-1000 10/100/1000BaseTX`,
          },
        },
      },
      fixes: [{ id: 'both', device: 'ACC1', any: [P('monitor session 1 source interface gi1/0/10 both'), P('monitor session 1 source interface gi1/0/10')] }],
    },
    capture: {
      hint: '表示フィルタの例: <code>ip.addr==10.1.30.10 && tcp.port==443</code>。Source と Destination の列で、どちら向きのパケットが映っているかを見ます。',
      points: [{ id: 'span', label: '解析用 PC（ACC1 Gi1/0/48 の SPAN）', desc: 'Gi1/0/10（SV1）の SPAN の複製です。', packets: spanPkts }],
    },
    tasks: [
      { kind: 'choice', title: '映っている向き', q: '📡 キャプチャで、映っているパケットの送信元はどれですか？',
        options: ['クライアント（10.1.10.25）だけ', 'SV1（10.1.30.10）だけ', '両方', 'どちらでもない'],
        answer: 1, explain: '送信元が 10.1.30.10 のパケット（SYN-ACK、ACK、Server Hello）だけが映っていて、クライアントの SYN や Client Hello がありません。' },
      { kind: 'choice', title: '片方向しか映らない理由', q: '<code>show monitor session 1</code> を見て、片方向しか映らない理由を選んでください。',
        options: ['Gi1/0/48 がリンクしていない', 'Source が RX Only で、Gi1/0/10 が受信したフレーム（SV1 が送ったもの）だけを複製している。SV1 宛て（Gi1/0/10 から送信するもの）は複製していない', 'SV1 が通信を暗号化しているから', '解析用 PC の表示フィルタが誤っている'],
        answer: 1, explain: 'SPAN の向きは、送信元ポートから見た向きです。rx は Gi1/0/10 が受信したフレーム（SV1 → クライアント）、tx は Gi1/0/10 から送信するフレーム（クライアント → SV1）、both は両方です。' },
      { kind: 'fix', title: '修正', q: 'Gi1/0/10 の送信と受信の両方を Gi1/0/48 に複製するように直して、<code>show monitor session 1</code> で確かめてください。',
        fixes: ['both'], verify: { device: 'ACC1', cmd: /^sh\S* mon\S* (sess\S* )?1$/i, label: '<code>show monitor session 1</code>' },
        explain: `<pre>monitor session 1 source interface Gi1/0/10 both</pre>（both は省略しても既定で両方です）。取り直すと、SYN → SYN-ACK → ACK → Client Hello → Server Hello の順に両方向が映ります。調査が終わったら <code>no monitor session 1</code> で消します（宛先ポートは SPAN の間、通常の通信をしません）。` },
      { kind: 'input', title: '応答までの時間', q: '取り直したキャプチャで、クライアントの SYN（Time 0.000000）から SV1 の SYN-ACK までは何ミリ秒ですか？（小数第 1 位まで）',
        placeholder: '例: 1.5', accept: [/^0\.3$/], answerText: '0.3',
        explain: 'SYN-ACK の Time は 0.000300 なので 0.3 ミリ秒です。スイッチのすぐ先のサーバの TCP の応答は速く、接続の段階では遅れていません。遅さの調査は、この後のデータのやり取り（Server Hello の後の応答時間や再送）を見ていきます。SPAN で片方向しか取れていないと、この時間も測れません。' },
    ],
  };

  NW.addLabs([paramLab, sviLab, fwLab, defLab, osLab, ledLab, spanLab]);
})();
