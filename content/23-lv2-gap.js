// スキルツリー Lv2 の空の節を埋める課題（Issue #135）: 初期設定・ISP 接続（PPPoE）・MTU と MSS・閉域網（IP-VPN）・トンネル（VTI）
(function () {
  const P = CLI.pat;
  const W = () => NW.tools.W;
  const winPing = (dst, lines, recv, size = 32) => `
Pinging ${dst} with ${size} bytes of data:
${lines.join('\n')}

Ping statistics for ${dst}:
    Packets: Sent = 4, Received = ${recv}, Lost = ${4 - recv} (${(4 - recv) * 25}% loss),`;
  const reply = (dst, ttl, size = 32, ms = 9) => winPing(dst, Array(4).fill(`Reply from ${dst}: bytes=${size} time=${ms}ms TTL=${ttl}`), 4, size);
  const timeout = dst => winPing(dst, Array(4).fill('Request timed out.'), 0);
  const iosPing = (dst, ok) => `Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to ${dst}, timeout is 2 seconds:
${ok ? '!!!!!' : '.....'}
Success rate is ${ok ? '100 percent (5/5), round-trip min/avg/max = 8/9/11 ms' : '0 percent (0/5)'}`;
  const tnc = (ip, port, ping, tcp) => `${tcp ? '' : `WARNING: TCP connect to (${ip} : ${port}) failed\n${ping ? '' : `WARNING: Ping to ${ip} failed with status: TimedOut\n`}\n`}
ComputerName           : ${ip}
RemoteAddress          : ${ip}
RemotePort             : ${port}
InterfaceAlias         : Ethernet
SourceAddress          : 10.9.0.20
PingSucceeded          : ${ping ? 'True' : 'False'}
TcpTestSucceeded       : ${tcp ? 'True' : 'False'}`;

  // ================================================================ ops-init: 新しい拠点スイッチを本社から SSH で管理できるようにする
  const initLab = {
    id: 'kitting-ssh-gateway', stage: 2, level: 2, type: 'ops', time: '25分',
    title: '新しい拠点スイッチに、本社から SSH で入れるようにする',
    skills: ['初期設定', 'SSH', 'デフォルトゲートウェイ', 'パラメータシート', 'AAA・RADIUS'],
    scenario: `
      <p>拠点 BR14 の新しいアクセススイッチ SW-BR14-01 を、来週の設置の前にキッティングしています。前任者がパラメータシートの途中まで設定を入れたところで異動しました。</p>
      <p>本社の作業 PC（<code>10.9.0.20</code>）から <code>Test-NetConnection 192.0.2.114 -Port 22</code> を実行すると、ping も TCP 22 も失敗します。コンソールで SW-BR14-01 に入っています。シートと照合し、足りない設定を入れて、本社から SSH で入れるようにしてください。</p>
      <table class="t"><tr><th>項目</th><th>パラメータシートの値</th></tr>
      <tr><td>ホスト名</td><td>SW-BR14-01</td></tr><tr><td>ドメイン名</td><td>example.jp</td></tr>
      <tr><td>管理 IP（Vlan99）</td><td>192.0.2.114 / 255.255.255.0</td></tr><tr><td>デフォルトゲートウェイ</td><td>192.0.2.1（BR-R14）</td></tr>
      <tr><td>SSH</td><td>version 2、RSA 2048 ビット、VTY は SSH だけ</td></tr>
      <tr><td>管理者の認証</td><td>RADIUS（RAD1 198.51.100.10）、応答がないときはローカル</td></tr>
      <tr><td>NTP / syslog</td><td>198.51.100.20 / 198.51.100.30</td></tr></table>`,
    topology: `
   [作業 PC 10.9.0.20] ── 本社 ── WAN ── [BR-R14 Vlan99 192.0.2.1] ── [SW-BR14-01 Vlan99 192.0.2.114]`,
    cli: {
      devices: {
        'SW-BR14-01': {
          suggest: ['show running-config', 'show ip interface brief', 'show ip ssh', 'show ip route', 'show aaa servers'],
          outputs: {
            'show running-config': a => `Building configuration...

Current configuration : 2214 bytes
!
version 17.9
service timestamps log datetime msec localtime
service password-encryption
!
hostname SW-BR14-01
!
username localadmin privilege 15 secret 9 $9$Qb1kLm0a$Zr8x
aaa new-model
!
radius server RAD1
 address ipv4 198.51.100.10 auth-port 1812 acct-port 1813
 key 7 0822455D0A16
!
aaa authentication login default group radius local
aaa authorization exec default group radius local
${a.has('dom') ? 'ip domain name example.jp\n' : ''}!
vlan 99
 name MGMT
!
interface Vlan99
 ip address 192.0.2.114 255.255.255.0
!
${a.has('gw') ? 'ip default-gateway 192.0.2.1\n' : ''}ip ssh version 2
!
ntp server 198.51.100.20
logging host 198.51.100.30
!
line con 0
 logging synchronous
line vty 0 15
 transport input ssh
!
end`,
            'show ip interface brief': `Interface              IP-Address      OK? Method Status                Protocol
Vlan1                  unassigned      YES unset  administratively down down
Vlan99                 192.0.2.114     YES NVRAM  up                    up
GigabitEthernet1/0/1   unassigned      YES unset  down                  down
GigabitEthernet1/0/48  unassigned      YES unset  up                    up`,
            'show ip ssh': a => a.has('dom') && a.has('key') ? `SSH Enabled - version 2.0
Authentication methods:publickey,keyboard-interactive,password
Authentication timeout: 120 secs; Authentication retries: 3` : `SSH Disabled - version 1.99
%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).
Authentication methods:publickey,keyboard-interactive,password
Authentication timeout: 120 secs; Authentication retries: 3`,
            'show ip route': a => a.has('gw') ? `Default gateway is 192.0.2.1

Host               Gateway           Last Use    Total Uses  Interface
ICMP redirect cache is empty` : `Default gateway is not set

Host               Gateway           Last Use    Total Uses  Interface
ICMP redirect cache is empty`,
            'show aaa servers': `RADIUS: id 1, priority 1, host 198.51.100.10, auth-port 1812, acct-port 1813, hostname RAD1
     State: current UP, duration 812s, previous duration 0s
     Dead: total time 0s, count 0
     Requests: total 0, timeouts 0`,
            'ping 192.0.2.1': iosPing('192.0.2.1', true),
            'ping 10.9.0.20': a => iosPing('10.9.0.20', a.has('gw')),
          },
        },
        '作業PC': {
          type: 'pc', label: '作業 PC（本社）',
          suggest: ['Test-NetConnection 192.0.2.114 -Port 22', 'ping 192.0.2.114', 'ping 192.0.2.1'],
          outputs: {
            'Test-NetConnection 192.0.2.114 -Port 22': a => tnc('192.0.2.114', 22, a.has('gw'), a.has('gw') && a.has('dom') && a.has('key')),
            'ping 192.0.2.114': a => a.has('gw') ? reply('192.0.2.114', 253) : timeout('192.0.2.114'),
            'ping 192.0.2.1': reply('192.0.2.1', 253),
          },
        },
      },
      fixes: [
        { id: 'dom', device: 'SW-BR14-01', any: [P('ip domain name example.jp'), P('ip domain-name example.jp')] },
        { id: 'key', device: 'SW-BR14-01', any: [/^crypto key generate rsa( general-keys)?( label \S+)? modulus (2048|3072|4096)$/] },
        { id: 'gw', device: 'SW-BR14-01', any: [P('ip default-gateway 192.0.2.1')] },
      ],
    },
    tasks: [
      { kind: 'table', title: 'シートとの照合', q: '<code>show running-config</code> を見て、シートの項目ごとに <code>一致</code> か <code>未設定</code> かを書いてください。',
        rowHead: 'シートの項目', cols: [{ key: 'r', label: '照合の結果', placeholder: '一致 / 未設定' }],
        rows: [{ label: 'ホスト名' }, { label: 'ドメイン名' }, { label: '管理 IP（Vlan99）' }, { label: 'デフォルトゲートウェイ' }, { label: '管理者の認証（aaa）' }, { label: 'NTP / syslog' }],
        check: rows => {
          const ok = ['一致', '未設定', '一致', '未設定', '一致', '一致'], hint = ['hostname', 'ip domain name', 'interface Vlan99', 'ip default-gateway', 'aaa authentication login', 'ntp server / logging host'], e = {};
          rows.forEach((r, i) => { if (String(r.r).replace(/\s/g, '') !== ok[i]) e[i] = `show running-config の ${hint[i]} の行を探す`; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '未設定は 2 つ: ドメイン名（ip domain name の行がない）、デフォルトゲートウェイ（ip default-gateway の行がない）',
        explain: 'ip domain name と ip default-gateway の行がありません。<code>ip ssh version 2</code> は入っていますが、<code>show ip ssh</code> は <code>SSH Disabled</code> で、RSA 鍵を作るように表示されています。' },
      { kind: 'choice', title: 'RSA 鍵が作れない理由', q: '前任者のメモに「<code>crypto key generate rsa modulus 2048</code> を入れたら <code>% Please define a domain-name first.</code> と出た」とあります。理由として正しいものは？',
        options: ['RADIUS サーバに届いていないから', 'RSA 鍵の名前はホスト名とドメイン名から作るので、ドメイン名が設定されていないと鍵を作れないから', '2048 ビットの鍵に対応していない機種だから', 'VTY に transport input ssh があるから'],
        answer: 1, hint: '<code>show ip ssh</code> の 2 行目と、running-config のドメイン名の行を見ます。',
        explain: 'IOS は既定で「ホスト名.ドメイン名」を RSA 鍵の名前にします。ホスト名は SW-BR14-01 になっていますが、ドメイン名がないので鍵を作れず、SSH のサーバも動きません（<code>SSH Disabled</code>）。先に <code>ip domain name example.jp</code> を入れてから鍵を作ります。' },
      { kind: 'choice', title: '本社から ping も届かない理由', q: 'SW-BR14-01 から BR-R14（<code>192.0.2.1</code>）には ping が届きますが、本社の作業 PC（<code>10.9.0.20</code>）には届きません。理由として正しいものは？',
        options: ['Vlan99 が down しているから', 'ip routing を入れていない L2 スイッチは、別のネットワークへの応答を ip default-gateway に送る。その設定がないので、本社への応答を送れないから', 'SSH が動いていないと ping にも応答しないから', 'NTP で時刻がそろっていないから'],
        answer: 1, hint: '<code>show ip route</code> の 1 行目を見ます。',
        explain: '<code>show ip route</code> は <code>Default gateway is not set</code> です。同じ Vlan99 の BR-R14 には届きますが、10.9.0.20 は別のネットワークなので、ゲートウェイがないと応答を返せません。ping も TCP 22 も失敗したのはこのためです。' },
      { kind: 'fix', title: '足りない設定を入れる', q: 'シートどおりにドメイン名とデフォルトゲートウェイを入れ、RSA 鍵（2048 ビット）を作って保存してください。作業 PC から <code>Test-NetConnection 192.0.2.114 -Port 22</code> で確かめます。',
        fixes: ['dom', 'key', 'gw'], verify: { device: '作業PC', cmd: /^test-netconnection 192\.0\.2\.114 -port 22$/i, label: '作業 PC で <code>Test-NetConnection 192.0.2.114 -Port 22</code>' }, save: 'SW-BR14-01',
        explain: '<pre>ip domain name example.jp\ncrypto key generate rsa modulus 2048\nip default-gateway 192.0.2.1</pre>鍵ができると <code>show ip ssh</code> が <code>SSH Enabled - version 2.0</code> になります。ゲートウェイを入れると本社に応答を返せるので、<code>PingSucceeded</code> と <code>TcpTestSucceeded</code> が True になります。' },
      { kind: 'choice', title: 'RADIUS とローカルの順', q: '<code>aaa authentication login default group radius local</code> の設定で、ローカルのユーザー localadmin でログインできるのはどのときですか？',
        options: ['RADIUS サーバがユーザーを拒否したとき（Access-Reject）', 'RADIUS サーバから応答がないとき（止まっている・経路がない）', 'いつでも、RADIUS より先にローカルで認証する', 'コンソールからだけ'],
        answer: 1, explain: '方式のリストは左から順に試し、応答がない（ERROR）ときだけ次の方式に進みます。RADIUS が拒否した（FAIL）ときは、そこで失敗になり、ローカルは試しません（Cisco の AAA 設定ガイド）。RADIUS が止まったときのために、ローカルのユーザーを残しておきます。' },
    ],
  };

  // ================================================================ wan-isp: 交換したルータで PPPoE がつながらない（物理 IF に PPPoE が入っていない）
  const pppoeUp = a => a.has('pppoe');
  const isLab = {
    id: 'pppoe-dialer-pool', stage: 2, level: 2, type: 'trouble', time: '20分',
    title: '交換した拠点ルータで、インターネットにつながらない',
    skills: ['PPPoE', 'Dialer インターフェイス', 'ISP 接続', '機器の交換'],
    scenario: `
      <p>拠点 BR16 のルータが故障したので、新しい機種の BR-R16 に交換しました。交換作業者のメモ:「前の機器の設定のバックアップを、IF 名を新しい機種に合わせて書き換えてから流した。LAN 側は使えている」。</p>
      <p>しかし、拠点からインターネットにつながりません。回線はフレッツ光、ISP とは PPPoE（固定 IP 1 個、<code>203.0.113.16</code>）で接続しています。BR-R16 にログインできます。</p>
      <table class="t"><tr><th>前の機種</th><th>新しい機種（BR-R16）</th></tr>
      <tr><td>GigabitEthernet0/0（WAN、ONU へ）</td><td>GigabitEthernet0/0/0</td></tr>
      <tr><td>GigabitEthernet0/1（LAN）</td><td>GigabitEthernet0/0/1</td></tr></table>`,
    topology: `
   [PC] ── Gi0/0/1 [BR-R16] Gi0/0/0 ── [ONU] ── フレッツ網 ── ISP ── インターネット
                    Dialer1（PPPoE、固定 IP 203.0.113.16）`,
    cli: {
      devices: {
        'BR-R16': {
          suggest: ['show ip interface brief', 'show interfaces Dialer1', 'show running-config interface GigabitEthernet0/0/0', 'show running-config interface Dialer1', 'ping 203.0.113.1'],
          outputs: {
            'show ip interface brief': a => `Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0/0   unassigned      YES unset  up                    up
GigabitEthernet0/0/1   10.16.0.1       YES NVRAM  up                    up
GigabitEthernet0/0/2   unassigned      YES unset  administratively down down
Dialer1                ${pppoeUp(a) ? '203.0.113.16    YES IPCP ' : 'unassigned      YES IPCP '}  up                    up${pppoeUp(a) ? '\nVirtual-Access2        unassigned      YES unset  up                    up' : ''}`,
            'show interfaces Dialer1': a => `Dialer1 is up, line protocol is up (spoofing)
  Hardware is Unknown
  ${pppoeUp(a) ? 'Internet address is 203.0.113.16/32' : 'Internet address will be negotiated using IPCP'}
  MTU 1500 bytes, BW 56 Kbit/sec, DLY 20000 usec,
     reliability 255/255, txload 1/255, rxload 1/255
  Encapsulation PPP, loopback not set`,
            'show running-config interface GigabitEthernet0/0/0': a => `Building configuration...

Current configuration : ${pppoeUp(a) ? 147 : 82} bytes
!
interface GigabitEthernet0/0/0
 no ip address
 negotiation auto${pppoeUp(a) ? '\n pppoe enable group global\n pppoe-client dial-pool-number 1' : ''}
end`,
            'show running-config interface GigabitEthernet0/0/1': `Building configuration...

Current configuration : 121 bytes
!
interface GigabitEthernet0/0/1
 ip address 10.16.0.1 255.255.255.0
 ip nat inside
 negotiation auto
end`,
            'show running-config interface Dialer1': `Building configuration...

Current configuration : 274 bytes
!
interface Dialer1
 ip address negotiated
 ip mtu 1454
 ip nat outside
 encapsulation ppp
 ip tcp adjust-mss 1414
 dialer pool 1
 ppp chap hostname br16@isp.example.jp
 ppp chap password 7 104D000A0618
end`,
            'show ip route static': `      0.0.0.0/0 is directly connected, Dialer1`,
            'ping 203.0.113.1': a => iosPing('203.0.113.1', pppoeUp(a)),
          },
        },
      },
      fixes: [{ id: 'pppoe', device: 'BR-R16', any: [P('interface gi0/0/0 / pppoe-client dial-pool-number 1')] }],
    },
    tasks: [
      { kind: 'input', title: 'Dialer1 のアドレス', q: '<code>show ip interface brief</code> を実行し、Dialer1 の IP-Address 欄の値を書いてください。',
        placeholder: '例: 203.0.113.16', accept: [/^unassigned$/i], answerText: 'unassigned',
        explain: 'Dialer1 は up / up ですが、アドレスがありません。Dialer は相手がいなくても up に見えます（<code>show interfaces Dialer1</code> の <code>(spoofing)</code>）。PPPoE のセッションができて、ISP から IPCP でアドレスを受け取るまでは unassigned です。' },
      { kind: 'choice', title: 'どの段で止まっているか', q: 'Gi0/0/0（ONU 側）は up / up で、Dialer1 はアドレスを受け取っていません。ここから言えることとして正しいものは？',
        options: ['ONU とのリンクが切れているので、回線事業者に連絡する', 'ONU とのリンクは上がっている。PPPoE のセッション（PADI から始まる Discovery）ができていないので、ルータの PPPoE の設定を確かめる', 'ISP の認証が通っているので、NAT を確かめる', 'Dialer1 が up なのでインターネットにつながっている'],
        answer: 1, hint: 'PPPoE は、物理 IF から PADI を送って始まります。物理 IF と Dialer1 を結ぶ設定はどこにありますか？',
        explain: 'Gi0/0/0 が up / up なので、ケーブルと ONU とのリンクは問題ありません。アドレスがないので、PPPoE の Discovery か PPP の認証のどこかで止まっています。まず、PPPoE を物理 IF で動かす設定があるかを確かめます。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'BR-R16', where: [/gi\S*0\/0\/0|wan|物理|onu/i, /pppoe|dial-pool|ダイヤル/i],
        answerText: 'BR-R16 の Gi0/0/0 に PPPoE の設定（pppoe enable group global・pppoe-client dial-pool-number 1）がない。前の機種の Gi0/0 の設定が新しい IF 名に書き換えられていない',
        explain: 'Dialer1 には <code>dialer pool 1</code> がありますが、どの物理 IF もプール 1 に入っていません。Gi0/0/0 に <code>pppoe-client dial-pool-number 1</code> がないので、ルータは ONU の先に PADI を送りません。LAN 側は名前を書き換えたので使えていますが、WAN 側の Gi0/0 の部分が書き換えられずに流れなかったと見られます。' },
      { kind: 'fix', title: '修正', q: 'Gi0/0/0 で PPPoE を有効にしてプール 1 に入れ、保存してください。<code>show ip interface brief</code> で Dialer1 のアドレスを確かめます。',
        fixes: ['pppoe'], verify: { device: 'BR-R16', cmd: /^sh\S* ip int\S* br\S*$/i, label: '<code>show ip interface brief</code>' }, save: 'BR-R16',
        explain: '<pre>interface GigabitEthernet0/0/0\n pppoe enable group global\n pppoe-client dial-pool-number 1</pre>PPPoE のセッションができ、CHAP の認証のあと、IPCP で 203.0.113.16 を受け取ります。Virtual-Access2 は、セッションのたびに作られる PPP の IF です。' },
      { kind: 'choice', title: '連絡先', q: '別の日、BR16 からインターネットにつながらず、Gi0/0/0 が down / down で、ONU の光回線のランプも消えていました。まず連絡する先は？',
        options: ['ISP（PPPoE のユーザー名を確かめてもらう）', '回線事業者（フレッツの故障受付）。台帳で回線 ID を確かめてから連絡する', 'ルータの保守業者', '本社の FW の担当者'],
        answer: 1, explain: 'ONU とのリンクと光回線は、回線事業者の範囲です。ISP は PPPoE の認証・アドレス・ISP の中の障害の担当です。回線 ID と ISP の契約 ID は別なので、台帳で両方を確かめられるようにしておきます。' },
    ],
  };

  // ================================================================ ip-mtu: PPPoE の拠点で、外部の一部のサイトが途中で止まる（MSS を調整していない）
  const pcM = '3c:52:82:17:00:21', r17 = '00:1e:7a:17:00:01', srv = '203.0.113.80', pc17 = '10.17.0.21';
  const mtuPkts = sim => {
    const w = W(), fixed = sim.applied.has('mss'), m = fixed ? 1414 : 1460;
    const o = { smac: pcM, dmac: r17 }, i = { smac: r17, dmac: pcM };
    const p = [
      w.tcp(Object.assign({ t: 0.100, src: pc17, dst: srv, sport: 52011, dport: 443, flags: 'S', mss: 1460, wscale: 8 }, o)),
      w.tcp(Object.assign({ t: 0.112, src: srv, dst: pc17, sport: 443, dport: 52011, flags: 'SA', ack: 1, mss: m, wscale: 7, ttl: 52 }, i)),
      w.tcp(Object.assign({ t: 0.1122, src: pc17, dst: srv, sport: 52011, dport: 443, flags: 'A', seq: 1, ack: 1 }, o)),
      w.tcp(Object.assign({ t: 0.1130, src: pc17, dst: srv, sport: 52011, dport: 443, flags: 'PA', seq: 1, ack: 1, plen: 517, app: 'tls', appInfo: 'Client Hello' }, o)),
      w.tcp(Object.assign({ t: 0.1251, src: srv, dst: pc17, sport: 443, dport: 52011, flags: 'A', seq: 1, ack: 518, ttl: 52 }, i)),
    ];
    if (fixed) for (let k = 0; k < 3; k++) p.push(w.tcp(Object.assign({ t: 0.1262 + k * 0.0004, src: srv, dst: pc17, sport: 443, dport: 52011, flags: k === 2 ? 'PA' : 'A', seq: 1 + k * 1414, ack: 518, plen: 1414, ttl: 52, app: k === 0 ? 'tls' : undefined, appInfo: k === 0 ? 'Server Hello, Certificate' : undefined }, i)));
    else p.push(w.tcp(Object.assign({ t: 21.13, src: pc17, dst: srv, sport: 52011, dport: 443, flags: 'RA', seq: 518, ack: 1 }, o)));
    return p;
  };
  const mtuLab = {
    id: 'pppoe-mss-blackhole', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: 'PPPoE の拠点で、外部の一部のサイトだけが開かない',
    skills: ['MTU', 'TCP MSS', 'PPPoE', 'パケットキャプチャ', 'ping -f -l'],
    scenario: `
      <p>拠点 BR17 は、フレッツ光の PPPoE で直接インターネットに出ています（ルータ BR-R17、Dialer1）。先週ルータを入れ替えてから、「取引先のポータル <code>https://203.0.113.80</code> が真っ白のまま止まる。ほかのサイトや ping は大丈夫」と連絡が来ています。</p>
      <p>PC-17（<code>10.17.0.21</code>）と BR-R17 にログインでき、PC-17 の NIC で 📡 キャプチャを取ってあります。取引先のサーバや ISP の設定は変えられません。</p>`,
    topology: `
   [PC-17 10.17.0.21] ── Gi0/0/1 [BR-R17] Dialer1（PPPoE）── フレッツ網・ISP ── インターネット ── [取引先のサーバ 203.0.113.80]`,
    cli: {
      devices: {
        'PC-17': {
          type: 'pc', label: 'PC-17',
          suggest: ['ping 203.0.113.80', 'ping -f -l 1472 203.0.113.80', 'ping -f -l 1427 203.0.113.80', 'ping -f -l 1426 203.0.113.80'],
          outputs: {
            'ping 203.0.113.80': reply(srv, 52),
            'ping -f -l 1472 203.0.113.80': winPing(srv, Array(4).fill('Packet needs to be fragmented but DF set.'), 0, 1472),
            'ping -f -l 1427 203.0.113.80': winPing(srv, Array(4).fill('Packet needs to be fragmented but DF set.'), 0, 1427),
            'ping -f -l 1426 203.0.113.80': reply(srv, 52, 1426, 11),
          },
        },
        'BR-R17': {
          suggest: ['show running-config interface Dialer1', 'show ip interface Dialer1 | include MTU', 'show ip interface brief'],
          outputs: {
            'show running-config interface Dialer1': a => `Building configuration...

Current configuration : ${a.has('mss') ? 251 : 226} bytes
!
interface Dialer1
 ip address negotiated
 ip mtu 1454
 ip nat outside
 encapsulation ppp${a.has('mss') ? '\n ip tcp adjust-mss 1414' : ''}
 dialer pool 1
 ppp chap hostname br17@isp.example.jp
 ppp chap password 7 0505030A2D4D
end`,
            'show ip interface Dialer1': `Dialer1 is up, line protocol is up
  Internet address is 203.0.113.17/32
  Broadcast address is 255.255.255.255
  Address determined by IPCP
  MTU is 1454 bytes
  Helper address is not set`,
            'show ip interface brief': `Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0/0   unassigned      YES unset  up                    up
GigabitEthernet0/0/1   10.17.0.1       YES NVRAM  up                    up
Dialer1                203.0.113.17    YES IPCP   up                    up
Virtual-Access2        unassigned      YES unset  up                    up`,
          },
        },
      },
      fixes: [{ id: 'mss', device: 'BR-R17', any: [P('interface dialer1 / ip tcp adjust-mss 1414')] }],
    },
    capture: {
      hint: '表示フィルタの例: <code>tcp.port==443</code> / <code>tcp.flags.syn==1</code>。SYN と SYN-ACK を選ぶと、TCP の Options に Maximum segment size が出ます。',
      points: [
        { id: 'pc', label: 'PC-17 の NIC', desc: 'PC-17 で取引先のポータルを開いたときのパケットです。', packets: mtuPkts },
      ],
    },
    tasks: [
      { kind: 'input', title: '経路の MTU', q: 'PC-17 で <code>ping -f -l</code>（DF 付き、データの大きさを指定）を 1472・1427・1426 で実行してください。PC-17 から取引先のサーバまでの経路の MTU（IP パケットの最大の大きさ）は何バイトですか？',
        placeholder: '例: 1500', accept: [/^1454$/], answerText: '1454',
        explain: '1426 は通り、1427 は <code>Packet needs to be fragmented but DF set.</code> になります。IP パケットの大きさはデータ + 28（IP 20 + ICMP 8）なので、1426 + 28 = 1454 が経路の MTU です。フレッツの PPPoE の区間の値で、BR-R17 の Dialer1 の <code>ip mtu 1454</code> とも一致します。' },
      { kind: 'choice', title: 'キャプチャから分かること', q: '📡 キャプチャの SYN-ACK（サーバ → PC-17）の Maximum segment size と、その後の流れを見てください。止まっている理由として正しいものは？',
        options: ['PC-17 の SYN が届いていない', 'サーバは MSS 1460 を受け取ったので、1460 バイトのデータ（IP パケット 1500 バイト）を送る。経路の MTU 1454 を超えるので途中で捨てられ、PC-17 に届かない', 'サーバが Client Hello に応答していない', 'BR-R17 の NAT の変換表が足りない'],
        answer: 1, hint: 'Client Hello への ACK（Len=0）は届いています。その後、データの入ったパケットが来ているかを見ます。',
        explain: 'PC-17 は SYN で MSS 1460 を伝え、サーバはそれに合わせて 1460 + 40 = 1500 バイトの IP パケットで証明書などを送ります。PPPoE の区間は 1454 までなので通れません。本来は ICMP Type 3 Code 4 がサーバに返って小さく送り直しますが、それがサーバに届いていないので、データが届かないまま 21 秒後に PC-17 が RST で切っています（PMTU ブラックホール）。ACK や小さいページは 1454 以下なので通ります。' },
      { kind: 'fix', title: '修正', q: 'BR-R17 の Dialer1 で、通過する SYN の MSS を経路の MTU に合わせて書き換えるようにして、保存してください。',
        fixes: ['mss'], verify: { device: 'BR-R17', cmd: /^sh\S* run\S* int\S* di\S*1$/i, label: '<code>show running-config interface Dialer1</code>' }, save: 'BR-R17',
        explain: '<pre>interface Dialer1\n ip tcp adjust-mss 1414</pre>1414 = 1454 − 40（IP 20 + TCP 20）。Dialer1 を通る SYN と SYN-ACK の MSS が 1414 より大きければ 1414 に書き換えるので、両端は 1454 バイトに収まる大きさで送ります。サーバ側の設定を変えずに直せます。' },
      { kind: 'input', title: '直った後のキャプチャ', q: '📡 キャプチャをもう一度開き、SYN-ACK の Maximum segment size を書いてください。',
        placeholder: '例: 1460', accept: [/^1414$/], answerText: '1414',
        explain: 'BR-R17 が SYN-ACK の MSS を 1460 から 1414 に書き換えたので、PC-17 には 1414 が見えます。続くデータのパケットも Len=1414 で届いています。PC-17 が送った SYN は BR-R17 を通る前に取っているので、1460 のままです。' },
      { kind: 'choice', title: 'ping が通ったのに止まった理由', q: '最初に <code>ping 203.0.113.80</code>（32 バイト）が通ったのに、ポータルは開きませんでした。理由として正しいものは？',
        options: ['ping は UDP なので TCP と経路が違う', '32 バイトの ping は 60 バイトの IP パケットで経路の MTU より小さいので通る。大きいデータを入れたパケットだけが通れない', 'ping は DNS を使わないから', 'ping は NAT を通らないから'],
        answer: 1, explain: 'MTU の問題は大きいパケットだけに出ます。ping・TCP の接続の開始（SYN）・ACK は小さいので通り、「つながるのに途中で止まる」症状になります。<code>ping -f -l</code> で大きさを変えて、通る最大を探します。' },
    ],
  };

  // ================================================================ wan-closed: IP-VPN で本社の新しいサブネットに拠点から届かない（CE が広告していない）
  const adv = a => a.has('net');
  const bgpRoutes = a => `      10.0.0.0/8 is variably subnetted, ${adv(a) ? 9 : 8} subnets, 2 masks
B        10.0.0.0/24 [20/0] via 172.16.12.1, 3d02h
B        10.0.10.0/24 [20/0] via 172.16.12.1, 3d02h
B        10.0.20.0/24 [20/0] via 172.16.12.1, 3d02h${adv(a) ? '\nB        10.0.50.0/24 [20/0] via 172.16.12.1, 00:00:21' : ''}
B        10.11.0.0/24 [20/0] via 172.16.12.1, 3d02h
B        10.13.0.0/24 [20/0] via 172.16.12.1, 3d02h`;
  const wcLab = {
    id: 'ipvpn-ce-advertise', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: '本社に新設したサブネットに、IP-VPN の拠点から届かない',
    skills: ['IP-VPN', 'BGP（CE と PE）', '経路の広告', '閉域網'],
    scenario: `
      <p>本社と拠点は、キャリアの IP-VPN でつないでいます。本社の CE は HQ-CE1（AS 65001）、拠点 BR12 の CE は BR12-CE（AS 65012）で、どちらもキャリアの PE（AS 64512）と BGP で経路をやり取りしています。</p>
      <p>昨日、本社に会議システム用のサブネット <code>10.0.50.0/24</code> を新設しました（本社の中では OSPF で HQ-CE1 まで届いています）。今朝、拠点 BR12 から「会議システムのサーバ <code>10.0.50.10</code> につながらない。本社のほかのサーバは使える」と連絡がありました。HQ-CE1・BR12-CE・PC-BR12 にログインできます。キャリアの PE にはログインできません。</p>`,
    topology: `
   [PC-BR12 10.12.0.21] ── [BR12-CE AS 65012] ── PE ══ IP-VPN（AS 64512）══ PE ── [HQ-CE1 AS 65001] ── 本社 LAN（10.0.0.0/24・10.0.10.0/24・10.0.20.0/24・新設 10.0.50.0/24）`,
    cli: {
      devices: {
        'PC-BR12': {
          type: 'pc', label: 'PC-BR12',
          suggest: ['ping 10.0.50.10', 'ping 10.0.10.11'],
          outputs: {
            'ping 10.0.50.10': a => adv(a) ? reply('10.0.50.10', 60, 32, 14) : winPing('10.0.50.10', Array(4).fill('Reply from 10.12.0.1: Destination net unreachable.'), 4),
            'ping 10.0.10.11': reply('10.0.10.11', 60, 32, 14),
          },
        },
        'BR12-CE': {
          suggest: ['show ip route 10.0.50.10', 'show ip route bgp', 'show ip bgp summary'],
          outputs: {
            'show ip route 10.0.50.10': a => adv(a) ? `Routing entry for 10.0.50.0/24
  Known via "bgp 65012", distance 20, metric 0
  Tag 64512, type external
  Last update from 172.16.12.1 00:00:21 ago
  Routing Descriptor Blocks:
  * 172.16.12.1, from 172.16.12.1, 00:00:21 ago
      Route metric is 0, traffic share count is 1
      AS Hops 2
      Route tag 64512` : '% Network not in table',
            'show ip route bgp': bgpRoutes,
            'show ip bgp summary': a => `BGP router identifier 10.12.0.1, local AS number 65012
BGP table version is ${adv(a) ? 58 : 57}, main routing table version ${adv(a) ? 58 : 57}

Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
172.16.12.1     4        64512    4412    4398       ${adv(a) ? 58 : 57}    0    0 3d02h           ${adv(a) ? 6 : 5}`,
          },
        },
        'HQ-CE1': {
          suggest: ['show ip bgp summary', 'show ip route 10.0.50.0', 'show ip bgp neighbors 172.16.0.2 advertised-routes', 'show running-config | section router bgp'],
          outputs: {
            'show ip bgp summary': `BGP router identifier 10.0.0.1, local AS number 65001
BGP table version is 42, main routing table version 42

Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
172.16.0.2      4        64512    1203    1188       42    0    0 3d02h           12`,
            'show ip route 10.0.50.0': `Routing entry for 10.0.50.0/24
  Known via "ospf 1", distance 110, metric 2, type intra area
  Last update from 10.0.0.2 on GigabitEthernet0/0/1, 18:42:10 ago
  Routing Descriptor Blocks:
  * 10.0.0.2, from 10.0.0.2, 18:42:10 ago, via GigabitEthernet0/0/1
      Route metric is 2, traffic share count is 1`,
            'show ip bgp neighbors 172.16.0.2 advertised-routes': a => `BGP table version is ${adv(a) ? 43 : 42}, local router ID is 10.0.0.1
Status codes: s suppressed, d damped, h history, * valid, > best, i - internal
Origin codes: i - IGP, e - EGP, ? - incomplete

     Network          Next Hop            Metric LocPrf Weight Path
 *>   10.0.0.0/24      0.0.0.0                  0         32768 i
 *>   10.0.10.0/24     10.0.0.2                 2         32768 i
 *>   10.0.20.0/24     10.0.0.2                 2         32768 i${adv(a) ? '\n *>   10.0.50.0/24     10.0.0.2                 2         32768 i' : ''}

Total number of prefixes ${adv(a) ? 4 : 3}`,
            'show running-config | section router bgp': a => `router bgp 65001
 bgp log-neighbor-changes
 neighbor 172.16.0.2 remote-as 64512
 !
 address-family ipv4
  network 10.0.0.0 mask 255.255.255.0
  network 10.0.10.0 mask 255.255.255.0
  network 10.0.20.0 mask 255.255.255.0${adv(a) ? '\n  network 10.0.50.0 mask 255.255.255.0' : ''}
  neighbor 172.16.0.2 activate
 exit-address-family`,
          },
        },
      },
      fixes: [{ id: 'net', device: 'HQ-CE1', any: [P('router bgp 65001 / network 10.0.50.0 mask 255.255.255.0'), P('router bgp 65001 / address-family ipv4 / network 10.0.50.0 mask 255.255.255.0')] }],
    },
    tasks: [
      { kind: 'choice', title: 'ping の結果', q: 'PC-BR12 で <code>ping 10.0.50.10</code> を実行すると、<code>Reply from 10.12.0.1: Destination net unreachable.</code> が返ります。ここから言えることは？',
        options: ['会議システムのサーバが止まっている', '拠点のゲートウェイ BR12-CE（10.12.0.1）が、10.0.50.10 への経路を持っていないので、ICMP で到達不能を返している', 'PC-BR12 のゲートウェイの設定が誤っている', 'IP-VPN の回線が切れている'],
        answer: 1, hint: '返事をしているのは誰のアドレスですか？',
        explain: '返事の送信元は 10.12.0.1（BR12-CE）です。BR12-CE は宛先への経路がないので、パケットを捨てて ICMP Destination Unreachable（Net）を返しています。<code>show ip route 10.0.50.10</code> も <code>% Network not in table</code> です。ほかの本社のサーバには届くので、回線と BGP のピアは動いています。' },
      { kind: 'table', title: 'HQ-CE1 で確かめる', q: 'HQ-CE1 で確かめて、表を埋めてください。',
        rowHead: '確かめること', cols: [{ key: 'r', label: '結果', placeholder: '下の選択肢から' }],
        rows: [{ label: 'PE（172.16.0.2）との BGP（Established / それ以外）' }, { label: '10.0.50.0/24 が HQ-CE1 の経路表に（ある / ない）' }, { label: '10.0.50.0/24 を PE に広告して（いる / いない）' }],
        check: rows => {
          const ok = [/^established$/i, /^ある$/, /^いない$/], h = ['show ip bgp summary の State/PfxRcd が数字なら Established', 'show ip route 10.0.50.0', 'show ip bgp neighbors 172.16.0.2 advertised-routes'], e = {};
          rows.forEach((r, i) => { if (!ok[i].test(String(r.r).trim())) e[i] = h[i] + ' を見る'; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'Established / ある（OSPF で学習）/ いない（advertised-routes に 3 つだけ）',
        explain: 'PE とは Established で、HQ-CE1 は 10.0.50.0/24 を OSPF で知っています。しかし、PE に広告している経路は 10.0.0.0/24・10.0.10.0/24・10.0.20.0/24 の 3 つで、10.0.50.0/24 がありません。CE が渡していない経路は、キャリアの網に入らず、他の拠点に届きません。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'HQ-CE1', where: [/bgp|network/i, /10\.0\.50/i],
        answerText: 'HQ-CE1 の router bgp 65001 に network 10.0.50.0 mask 255.255.255.0 がない（新設のサブネットを BGP で広告していない）',
        explain: 'HQ-CE1 は network 文で 1 つずつ経路を BGP に入れています。サブネットを足したときに network 文を足し忘れたので、PE に広告されていません。network 文は、同じ経路（同じマスク）が経路表にあるときだけ広告されます。10.0.50.0/24 は OSPF で経路表にあるので、足せば広告されます。' },
      { kind: 'fix', title: '修正', q: 'HQ-CE1 で 10.0.50.0/24 を BGP で広告するようにして保存し、BR12-CE の経路表で確かめてください。',
        fixes: ['net'], verify: { device: 'BR12-CE', cmd: /^sh\S* ip ro\S* 10\.0\.50\.10$/i, label: 'BR12-CE で <code>show ip route 10.0.50.10</code>' }, save: 'HQ-CE1',
        explain: '<pre>router bgp 65001\n address-family ipv4\n  network 10.0.50.0 mask 255.255.255.0</pre>HQ-CE1 → PE → キャリアの網 → BR12-CE の PE → BR12-CE と経路が運ばれ、BR12-CE の経路表に <code>Known via "bgp 65012"</code> で入ります。AS Hops 2 は、PE の AS 64512 と HQ-CE1 の AS 65001 を通ってきたことを表します。' },
      { kind: 'choice', title: 'キャリアに連絡する場合', q: '次のうち、キャリアに連絡するべき状態はどれですか？',
        options: ['CE で <code>show ip bgp summary</code> の PE のネイバーが Idle か Active のままで、PE への ping も届かない', '本社で新設したサブネットに拠点から届かない', '拠点の PC のゲートウェイが誤っている', 'CE の advertised-routes に自拠点の経路がない'],
        answer: 0, explain: 'PE とのピアが上がらず、PE への ping も届かないときは、回線かキャリアの PE の問題です。台帳で回線 ID を確かめて連絡します。ピアが Established で、自社の CE が経路を渡していないときは、自社の設定の問題です。' },
    ],
  };

  // ================================================================ rt-tunnel: 本社の OSPF の変更で、拠点の VTI が再帰ルーティングで落ちる
  const rec = a => !a.has('host');
  const tnLab = {
    id: 'vti-recursive-routing', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: '本社の OSPF を変えた翌朝から、拠点の VPN が数十秒おきに切れる',
    skills: ['VTI・GRE', 'OSPF', '再帰ルーティング', 'スタティックルート'],
    scenario: `
      <p>拠点 BR12 と本社は、インターネットの上の IPsec VTI（Tunnel1）でつなぎ、トンネルの上で OSPF を動かしています。BR12-R1 の外側のアドレスは <code>198.51.100.12</code>、本社 HQ-R1 は <code>203.0.113.1</code> です。</p>
      <p>昨夜、本社の担当者が「拠点から DMZ のサーバ（<code>203.0.113.10</code> など）に VPN の中から届くように」、HQ-R1 の OSPF に DMZ のネットワーク <code>203.0.113.0/24</code> を追加しました。今朝から、BR12 で本社のシステムが数十秒おきに切れます。BR12-R1 と HQ-R1 にログインできます。本社の OSPF の追加はそのまま残す方針です。</p>`,
    topology: `
   [BR12-R1] Gi0/0/0 198.51.100.12 ── インターネット ── 203.0.113.1 [HQ-R1]
       Tunnel1 172.31.12.2 ═════ IPsec VTI ═════ Tunnel1 172.31.12.1（OSPF area 0）`,
    cli: {
      devices: {
        'BR12-R1': {
          suggest: ['show logging | include TUN|OSPF|LINEPROTO', 'show ip route 203.0.113.1', 'show interfaces Tunnel1', 'show ip ospf neighbor', 'show running-config | include ip route'],
          outputs: {
            'show logging': a => rec(a) ? `*Dec 21 08:52:11.204: %LINEPROTO-5-UPDOWN: Line protocol on Interface Tunnel1, changed state to up
*Dec 21 08:52:16.517: %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.1 on Tunnel1 from LOADING to FULL, Loading Done
*Dec 21 08:52:21.830: %TUN-5-RECURDOWN: Tunnel1 temporarily disabled due to recursive routing
*Dec 21 08:52:21.831: %LINEPROTO-5-UPDOWN: Line protocol on Interface Tunnel1, changed state to down
*Dec 21 08:52:21.833: %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.1 on Tunnel1 from FULL to DOWN, Neighbor Down: Interface down or detached
*Dec 21 08:52:56.201: %LINEPROTO-5-UPDOWN: Line protocol on Interface Tunnel1, changed state to up
*Dec 21 08:53:01.488: %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.1 on Tunnel1 from LOADING to FULL, Loading Done
*Dec 21 08:53:06.802: %TUN-5-RECURDOWN: Tunnel1 temporarily disabled due to recursive routing
*Dec 21 08:53:06.803: %LINEPROTO-5-UPDOWN: Line protocol on Interface Tunnel1, changed state to down
*Dec 21 08:53:06.805: %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.1 on Tunnel1 from FULL to DOWN, Neighbor Down: Interface down or detached` : `*Dec 21 09:14:40.118: %LINEPROTO-5-UPDOWN: Line protocol on Interface Tunnel1, changed state to up
*Dec 21 09:14:45.402: %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.1 on Tunnel1 from LOADING to FULL, Loading Done`,
            'show ip route 203.0.113.1': a => rec(a) ? `Routing entry for 203.0.113.0/24
  Known via "ospf 1", distance 110, metric 1001, type intra area
  Last update from 172.31.12.1 on Tunnel1, 00:00:03 ago
  Routing Descriptor Blocks:
  * 172.31.12.1, from 10.0.0.1, 00:00:03 ago, via Tunnel1
      Route metric is 1001, traffic share count is 1` : `Routing entry for 203.0.113.1/32
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 198.51.100.1
      Route metric is 0, traffic share count is 1`,
            'show interfaces Tunnel1': a => `Tunnel1 is up, line protocol is ${rec(a) ? 'down' : 'up'}
  Hardware is Tunnel
  Internet address is 172.31.12.2/30
  Tunnel source 198.51.100.12 (GigabitEthernet0/0/0), destination 203.0.113.1
  Tunnel protocol/transport IPSEC/IP`,
            'show ip ospf neighbor': a => `
Neighbor ID     Pri   State           Dead Time   Address         Interface${rec(a) ? '' : '\n10.0.0.1          0   FULL/  -        00:00:36    172.31.12.1     Tunnel1'}`,
            'show running-config': a => `hostname BR12-R1
!
interface Tunnel1
 ip address 172.31.12.2 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 ip ospf 1 area 0
 tunnel source GigabitEthernet0/0/0
 tunnel mode ipsec ipv4
 tunnel destination 203.0.113.1
 tunnel protection ipsec profile IPSEC-PROF
!
interface GigabitEthernet0/0/0
 ip address 198.51.100.12 255.255.255.0
!
router ospf 1
 router-id 10.12.0.1
!
ip route 0.0.0.0 0.0.0.0 198.51.100.1${a.has('host') ? '\nip route 203.0.113.1 255.255.255.255 198.51.100.1' : ''}
!
end`,
          },
        },
        'HQ-R1': {
          suggest: ['show running-config | section router ospf', 'show ip interface brief'],
          outputs: {
            'show running-config | section router ospf': `router ospf 1
 router-id 10.0.0.1
 network 10.0.0.0 0.0.255.255 area 0
 network 172.31.0.0 0.0.255.255 area 0
 network 203.0.113.0 0.0.0.255 area 0`,
            'show ip interface brief': `Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0/0   203.0.113.1     YES NVRAM  up                    up
GigabitEthernet0/0/1   10.0.0.1        YES NVRAM  up                    up
Tunnel1                172.31.12.1     YES NVRAM  up                    up`,
          },
        },
      },
      fixes: [{ id: 'host', device: 'BR12-R1', any: [P('ip route 203.0.113.1 255.255.255.255 198.51.100.1'), P('ip route 203.0.113.1 255.255.255.255 gi0/0/0 198.51.100.1')] }],
    },
    tasks: [
      { kind: 'input', title: 'トンネルの宛先への経路', q: 'BR12-R1 で <code>show ip route 203.0.113.1</code> を実行してください（トンネルが上がっている間の表示です）。203.0.113.1 への経路の出力 IF は？',
        placeholder: '例: GigabitEthernet0/0/0', accept: [/^tunnel ?1$/i, /^tu1$/i], answerText: 'Tunnel1',
        explain: '203.0.113.1 は Tunnel1 の外側の宛先（tunnel destination）です。その経路が OSPF の 203.0.113.0/24 で、via Tunnel1 になっています。デフォルトルート（0.0.0.0/0 → 198.51.100.1）より /24 の方が長いので、こちらが選ばれます。' },
      { kind: 'choice', title: 'トンネルが落ちる理由', q: 'ログの <code>%TUN-5-RECURDOWN</code> は何が起きたことを表していますか？',
        options: ['IPsec の鍵の交換に失敗した', 'トンネルの外側の宛先への経路がトンネル自身を向いたので、包んだパケットをまたトンネルに入れることになり、ルータがトンネルを止めた（再帰ルーティング）', 'OSPF の Hello の値が合わない', 'インターネット回線が切れた'],
        answer: 1, hint: 'トンネルが上がる → OSPF が FULL → 何が経路表に入るかを順に考えます。',
        explain: 'トンネルが上がると OSPF の隣接ができ、HQ-R1 から 203.0.113.0/24 を学習します。すると 203.0.113.1 宛ての外側のパケットも Tunnel1 に向き、トンネルの中にトンネルを入れることになるので、ルータはトンネルを止めます。止まると OSPF の経路が消え、デフォルトルートで外側の宛先に届くのでまた上がる、を繰り返します。' },
      { kind: 'locate', title: '原因の特定', q: '原因になった変更がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'HQ-R1', where: [/ospf|network/i, /203\.0\.113/i],
        answerText: 'HQ-R1 の router ospf 1 に network 203.0.113.0 0.0.0.255 area 0 が追加され、トンネルの外側の宛先 203.0.113.1 を含む経路がトンネルの上の OSPF で拠点に広告されている',
        explain: 'DMZ を拠点に届けるために追加した network 文が、HQ-R1 の外側のアドレス 203.0.113.1 も含んでいます。拠点はトンネルの宛先への経路を、トンネル自身から学習することになります。' },
      { kind: 'fix', title: '修正', q: '本社の OSPF の追加は残す方針です。BR12-R1 で、トンネルの宛先 203.0.113.1 へはいつも物理 IF から出るように経路を足し、保存してください。',
        fixes: ['host'], verify: { device: 'BR12-R1', cmd: /^sh\S* ip ro\S* 203\.0\.113\.1$/i, label: '<code>show ip route 203.0.113.1</code>' }, save: 'BR12-R1',
        explain: '<pre>ip route 203.0.113.1 255.255.255.255 198.51.100.1</pre>/32 は OSPF の /24 より長いので、外側の宛先への経路はいつもこのスタティックになります。DMZ のほかのアドレス（203.0.113.10 など）は OSPF の /24 で Tunnel1 を通ります。同じ形のトンネルを持つほかの拠点にも同じ経路が要ります。' },
      { kind: 'choice', title: '直ったことの確かめ方', q: '修正の後、直ったことを確かめる表示として適切な組み合わせは？',
        options: ['<code>show ip route 203.0.113.1</code> が static の /32、<code>show ip ospf neighbor</code> で 10.0.0.1 が FULL（Interface Tunnel1）、しばらく待ってもログに RECURDOWN が出ない', '<code>show ip interface brief</code> で Gi0/0/0 が up', 'PC から本社に ping が 1 回通る', '<code>show running-config</code> に ip route の行がある'],
        answer: 0, explain: '外側の宛先への経路が物理 IF を向き、OSPF の隣接が続いていること、そして時間を置いてもトンネルが落ちないことを確かめます。この症状は数十秒おきに繰り返すので、1 回の ping では判断できません。' },
    ],
  };

  NW.addLabs([initLab, isLab, mtuLab, wcLab, tnLab]);
})();
