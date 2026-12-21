// スキルツリー Lv1 で課題がなかった段の課題（Issue #135）: 層とヘッダ・Duplex・802.1X・LAG・ACL・無線 LAN の状態を読む
(function () {
  const W = () => NW.tools.W;

  // ================================================================ base-model: ルータの前後のキャプチャで、変わるヘッダと変わらないヘッダを比べる
  const pcMac = '3c:52:82:61:0a:15', r1in = '00:1e:7a:21:00:01', r1out = '00:1e:7a:21:00:02', hqMac = '00:1e:7a:10:00:02', webIp = '10.0.20.10', pcIp = '10.20.1.21';
  const http = (w, ttl, smacOut, dmacOut, smacIn, dmacIn, base) => [
    w.tcp({ t: base, src: pcIp, dst: webIp, sport: 51522, dport: 80, flags: 'S', mss: 1460, smac: smacOut, dmac: dmacOut, ttl }),
    w.tcp({ t: base + 0.006, src: webIp, dst: pcIp, sport: 80, dport: 51522, flags: 'SA', ack: 1, mss: 1460, smac: smacIn, dmac: dmacIn, ttl: ttl === 128 ? 62 : 63 }),
    w.tcp({ t: base + 0.0062, src: pcIp, dst: webIp, sport: 51522, dport: 80, flags: 'A', seq: 1, ack: 1, smac: smacOut, dmac: dmacOut, ttl }),
    w.tcp({ t: base + 0.0065, src: pcIp, dst: webIp, sport: 51522, dport: 80, flags: 'PA', seq: 1, ack: 1, plen: 412, app: 'http', appInfo: 'GET /portal/ HTTP/1.1', smac: smacOut, dmac: dmacOut, ttl }),
  ];
  const layerLab = {
    id: 'layer-headers-router', stage: 1, level: 1, type: 'ops', time: '15分',
    title: 'ルータの前後でキャプチャを取り、書き換わるヘッダを確かめる',
    skills: ['OSI 参照モデル', 'カプセル化', 'MAC アドレスと IP アドレス', 'パケットキャプチャ'],
    scenario: `
      <p>新人研修で、拠点の PC-21（<code>10.20.1.21</code>）から本社の Web サーバ WEB01（<code>10.0.20.10</code>）へ HTTP で接続したときのパケットを、2 か所で同時にキャプチャしました。</p>
      <p>キャプチャ点 A は PC-21 の NIC、キャプチャ点 B は拠点ルータ BR-R1 の WAN 側 Gi0/1 のミラーです。📡 キャプチャで 2 か所を切り替えて、どのヘッダの値が変わり、どれが変わらないかを確かめてください。BR-R1 と PC-21 にもログインできます。</p>`,
    topology: `
   [PC-21 10.20.1.21] ─(A)─ Gi0/0 [BR-R1] Gi0/1 ─(B)─ 広域イーサネット ─ Gi0/1 [HQ-R1] ── [WEB01 10.0.20.10]`,
    cli: {
      devices: {
        'BR-R1': {
          suggest: ['show interfaces Gi0/0 | include address', 'show interfaces Gi0/1 | include address', 'show arp', 'show ip route 10.0.20.10'],
          outputs: {
            'show interfaces Gi0/0 | include address': `  Hardware is ISR4331-3x1GE, address is 001e.7a21.0001 (bia 001e.7a21.0001)
  Internet address is 10.20.1.1/24`,
            'show interfaces Gi0/1 | include address': `  Hardware is ISR4331-3x1GE, address is 001e.7a21.0002 (bia 001e.7a21.0002)
  Internet address is 172.16.0.1/30`,
            'show arp': `Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  10.20.1.1               -   001e.7a21.0001  ARPA   GigabitEthernet0/0
Internet  10.20.1.21              3   3c52.8261.0a15  ARPA   GigabitEthernet0/0
Internet  172.16.0.1              -   001e.7a21.0002  ARPA   GigabitEthernet0/1
Internet  172.16.0.2             12   001e.7a10.0002  ARPA   GigabitEthernet0/1`,
            'show ip route 10.0.20.10': `Routing entry for 0.0.0.0/0, supernet
  Known via "static", distance 1, metric 0, candidate default path
  Routing Descriptor Blocks:
  * 172.16.0.2
      Route metric is 0, traffic share count is 1`,
          },
        },
        'PC-21': {
          type: 'pc', label: 'PC-21',
          suggest: ['ipconfig /all', 'arp -a', 'ping 10.0.20.10'],
          outputs: {
            'ipconfig /all': `
Ethernet adapter Ethernet:

   Physical Address. . . . . . . . . : 3C-52-82-61-0A-15
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 10.20.1.21(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.20.1.1
   DNS Servers . . . . . . . . . . . : 10.0.0.53`,
            'arp -a': `
Interface: 10.20.1.21 --- 0x6
  Internet Address      Physical Address      Type
  10.20.1.1             00-1e-7a-21-00-01     dynamic
  10.20.1.255           ff-ff-ff-ff-ff-ff     static`,
            'ping 10.0.20.10': `
Pinging 10.0.20.10 with 32 bytes of data:
Reply from 10.0.20.10: bytes=32 time=6ms TTL=62
Reply from 10.0.20.10: bytes=32 time=6ms TTL=62
Reply from 10.0.20.10: bytes=32 time=6ms TTL=62
Reply from 10.0.20.10: bytes=32 time=6ms TTL=62

Ping statistics for 10.0.20.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`,
          },
        },
      },
      fixes: [],
    },
    capture: {
      hint: '表示フィルタの例: <code>tcp.port==80</code> / <code>http</code> / <code>eth.addr==00:1e:7a:21:00:02</code>。パケットを選ぶと、下に Ethernet II・IPv4・TCP のヘッダが層ごとに開きます。',
      points: [
        { id: 'a', label: 'キャプチャ点 A: PC-21 の NIC', desc: 'PC-21 が送受信したパケットです（ルータを通る前）。',
          packets: () => http(W(), 128, pcMac, r1in, r1in, pcMac, 0.100) },
        { id: 'b', label: 'キャプチャ点 B: BR-R1 Gi0/1（WAN 側）のミラー', desc: '同じ通信を、BR-R1 を通った後で見たものです。',
          packets: () => http(W(), 127, r1out, hqMac, hqMac, r1out, 0.101) },
      ],
    },
    tasks: [
      { kind: 'multi', title: '書き換わるヘッダ', q: '📡 キャプチャで、PC-21 が送った SYN（宛先ポート 80）を A と B で開いて比べてください。<b>A と B で値が違う項目</b>をすべて選んでください。',
        options: ['Ethernet II の送信元 MAC アドレス', 'Ethernet II の宛先 MAC アドレス', 'IPv4 の送信元アドレス', 'IPv4 の宛先アドレス', 'IPv4 の Time to Live', 'TCP の宛先ポート'],
        answer: [0, 1, 4], hint: 'パケットを選び、Ethernet II、Internet Protocol Version 4、Transmission Control Protocol の行を開きます。',
        explain: 'A では送信元が PC-21（3c:52:82:61:0a:15）、宛先が BR-R1 Gi0/0（00:1e:7a:21:00:01）です。B では送信元が BR-R1 Gi0/1（00:1e:7a:21:00:02）、宛先が HQ-R1（00:1e:7a:10:00:02）に変わっています。Ethernet のヘッダは区間ごとに付け直されます。IP の送信元・宛先と TCP のポートは変わらず、TTL だけがルータで 1 減ります（128 → 127）。' },
      { kind: 'choice', title: 'A の宛先 MAC は誰か', q: 'キャプチャ点 A の SYN の宛先 MAC アドレス 00:1e:7a:21:00:01 は、どの機器のどのインターフェイスのものですか？',
        options: ['WEB01 の NIC', 'BR-R1 の Gi0/0（PC-21 のデフォルトゲートウェイ）', 'HQ-R1 の Gi0/1', '拠点スイッチのポート'],
        answer: 1, hint: 'PC-21 の <code>arp -a</code>、BR-R1 の <code>show interfaces Gi0/0 | include address</code> を見ます。',
        explain: 'WEB01 は別のネットワークにあるので、PC-21 はデフォルトゲートウェイ 10.20.1.1 の MAC アドレスを ARP で調べ、それを宛先にして送ります。宛先 IP は最後まで WEB01 のままです。スイッチは MAC アドレスを書き換えないので、スイッチのポートの MAC は出てきません。' },
      { kind: 'order', title: '受信側がデータを渡す順', q: 'WEB01 が受け取ったフレームから、Web サーバのプログラムにデータを渡すまでに見る値を、見る順に並べてください。',
        items: ['Ethernet II の Type（0x0800 = IPv4）', 'IPv4 の Protocol（6 = TCP）', 'TCP の宛先ポート（80）'],
        explain: '受信側は外側のヘッダから順に外します。Type で IPv4 と判断し、Protocol で TCP と判断し、宛先ポートで渡すプログラム（80 で待ち受けている Web サーバ）を決めます。キャプチャの詳細ツリーの上から下への並びと同じです。' },
      { kind: 'choice', title: '層の順の切り分け', q: '後日、PC-21 から「WEB01 に ping は通るが Web が開かない」と連絡がありました。層の順に考えると、次に確かめることとして適切なものは？',
        options: ['LAN ケーブルを交換する', 'PC-21 から WEB01 の TCP 80 に接続できるか（<code>Test-NetConnection 10.0.20.10 -Port 80</code>）', 'BR-R1 の ARP テーブルを消す', 'PC-21 の IP アドレスを固定にする'],
        answer: 1, explain: 'ping が通るので、L1〜L3（ケーブル、ARP、経路）は動いています。次は L4 で、宛先ポート 80 に TCP の接続ができるかを確かめます。できなければ、サーバの待ち受けか途中の FW を疑います。' },
    ],
  };

  // ================================================================ l1-duplex: show interfaces status の a-half を読み、不一致を報告する
  const dupLab = {
    id: 'duplex-status-read', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '交換したプリンタだけ印刷が遅い。ポートの速度と Duplex を確かめる',
    skills: ['show interfaces status', 'Duplex', 'オートネゴシエーション', 'エラーカウンタ'],
    scenario: `
      <p>総務部のプリンタ PRN-02 を、昨日リースの入れ替えで新しい機種に交換しました。今朝から「PRN-02 だけ、大きな資料の印刷が数分かかる。ping は通る」と連絡が来ています。</p>
      <p>交換業者の作業メモには「プリンタの LAN 設定は、前の機種と同じ 100Mbps / 全二重 固定にした」とあります。PRN-02 はアクセススイッチ SW-SOM-01 の Gi1/0/10 につながっています。SW-SOM-01 にログインできます。設定は変えずに、状態を確かめて報告してください。</p>`,
    topology: `
   [SW-SOM-01] Gi1/0/10 ──────── [PRN-02 10.30.1.50]（100Mbps / 全二重 固定）
              （スイッチ側は既定の speed auto / duplex auto）`,
    cli: {
      vars: { tick: 0 },
      devices: {
        'SW-SOM-01': {
          suggest: ['show interfaces status', 'show interfaces Gi1/0/10', 'show interfaces Gi1/0/10 counters errors', 'show running-config interface Gi1/0/10'],
          outputs: {
            'show interfaces status': `
Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/8      SOM-PC-08          connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/9      SOM-PC-09          connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/10     SOM-PRN-02         connected    10         a-half  a-100 10/100/1000BaseTX
Gi1/0/11     SOM-PC-11          connected    10         a-full a-1000 10/100/1000BaseTX`,
            'show interfaces Gi1/0/10': `GigabitEthernet1/0/10 is up, line protocol is up (connected)
  Hardware is Gigabit Ethernet, address is 7c0e.ce30.010a (bia 7c0e.ce30.010a)
  Description: SOM-PRN-02
  MTU 1500 bytes, BW 100000 Kbit/sec, DLY 100 usec,
  Half-duplex, 100Mb/s, media type is 10/100/1000BaseTX
  5 minute input rate 31000 bits/sec, 12 packets/sec
  5 minute output rate 2214000 bits/sec, 196 packets/sec
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     3184 output errors, 9512 collisions, 0 interface resets
     3170 late collision, 611 deferred`,
            'show interfaces Gi1/0/10 counters errors': `
Port          Align-Err     FCS-Err    Xmit-Err     Rcv-Err  UnderSize  OutDiscards
Gi1/0/10              0           0        3184           0          0            0

Port        Single-Col  Multi-Col   Late-Col  Excess-Col  Carri-Sen      Runts     Giants
Gi1/0/10          5120       4392       3170           0          0          0          0`,
            'show running-config interface Gi1/0/10': `
interface GigabitEthernet1/0/10
 description SOM-PRN-02
 switchport access vlan 10
 switchport mode access
 spanning-tree portfast
end`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: 'ポートの状態を読む', q: '<code>show interfaces status</code> の Gi1/0/10 の行から、Duplex 欄と Speed 欄の値を、そのまま書き写してください。',
        rowHead: 'ポート', cols: [{ key: 'dup', label: 'Duplex 欄', placeholder: '例: a-full' }, { key: 'spd', label: 'Speed 欄', placeholder: '例: a-1000' }],
        rows: [{ label: 'Gi1/0/10' }],
        check: rows => {
          const n = v => String(v).replace(/\s/g, '').toLowerCase();
          return n(rows[0].dup) === 'a-half' && n(rows[0].spd) === 'a-100' ? true : { errors: { 0: 'Port が Gi1/0/10 の行の、Duplex と Speed の 2 列を見る' } };
        },
        answerText: 'Duplex: a-half / Speed: a-100',
        explain: 'ほかの PC のポートは a-full / a-1000 です。Gi1/0/10 だけ半二重・100Mbps で動いています。' },
      { kind: 'choice', title: '「a-」の意味', q: 'Duplex 欄の <code>a-half</code> の正しい読み方は？',
        options: ['オートネゴシエーションで決まった値が半二重（a は auto）', '管理者が half に固定した値（a は admin）', '対向のプリンタが通知した値', 'ケーブルの不良で半分の速度に落ちた状態'],
        answer: 0, explain: '<code>a-</code> が付くのは、オートネゴシエーションで決まった値です。固定にしたポートは <code>half</code>・<code>100</code> のように a- なしで出ます。スイッチ側は auto のままなので、相手から半二重・全二重の情報が来なかったときは、速度だけを信号から判定し、Duplex は半二重を選びます（パラレル検出）。' },
      { kind: 'multi', title: 'カウンタから分かること', q: '<code>show interfaces Gi1/0/10</code> と <code>counters errors</code> から、<b>正しく言えること</b>をすべて選んでください。',
        options: ['スイッチ側（半二重）で late collision が 3170 回数えられている', 'CRC（FCS-Err）は 0 なので、スイッチ側では受信したフレームは壊れていない', 'ケーブルの断線でリンクが落ちている', '全二重のプリンタは、スイッチの送信中でも送ってくるので、スイッチ側がそれを衝突と判定している'],
        answer: [0, 1, 3], hint: '<code>late collision</code> の行と、<code>Late-Col</code>・<code>FCS-Err</code> の列を見ます。',
        explain: '全二重の機器と半二重の機器がつながると、半二重側は相手の送信を衝突と判定して自分の送信を止め、再送します。フレームの先頭 64 バイトを送った後の衝突は late collision として数えます。全二重側（プリンタ）では、途中で止まったフレームを受けて CRC エラーとラントが増えます。リンクは up で、ping のような少量の通信では症状が出ません。' },
      { kind: 'choice', title: '報告の内容', q: '設定を変えずに担当者へ報告します。報告として最も適切なものは？',
        options: ['ケーブルの不良と思われるので交換を依頼する', 'Gi1/0/10 が a-half / a-100、late collision が 3170 回。プリンタが 100/全二重 固定、スイッチが auto のため Duplex が不一致。両端を同じ方式（両端 auto か両端固定）にそろえる必要がある', 'スイッチのポートを shutdown / no shutdown してリンクを張り直せば直る', 'プリンタが故障しているので、交換業者に再交換を依頼する'],
        answer: 1, explain: '片側固定・片側 auto が原因です。直し方は「プリンタを auto に戻す」か「スイッチ側も speed 100 / duplex full に固定する」のどちらかで、どちらにするかは手順書や担当者が決めます。リンクを張り直しても、同じ組み合わせなら同じ結果になります。報告には status の値とカウンタの値を添えます。' },
    ],
  };

  // ================================================================ sec-nac: 802.1X の状態を読み、拒否かサーバ無応答かを分ける
  const sess = ok => `Interface    MAC Address     Method  Domain  Status  Fg  Session ID
Gi1/0/5      0050.56aa.0105  dot1x   DATA    Auth        0A0A0A0B00000021
Gi1/0/6      0050.56aa.0106  dot1x   DATA    Auth        0A0A0A0B00000022
Gi1/0/7      a4bb.6d51.2207  dot1x   UNKNOWN ${ok ? 'Auth  ' : 'Unauth'}      0A0A0A0B00000031
Gi1/0/12     0027.0e3a.4c12  mab     VOICE   Auth        0A0A0A0B00000018`;
  const nacLab = {
    id: 'dot1x-status-read', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '入れ替えた PC だけ有線 LAN につながらない。802.1X の状態を確かめる',
    skills: ['802.1X', 'show access-session', 'RADIUS', '一次切り分け'],
    scenario: `
      <p>経理部の席 7 番の PC を、今朝新しい PC（PC-KR07）に入れ替えました。「LAN ケーブルを挿してもネットワークにつながらない」と連絡がありました。同じ島のほかの席は使えています。</p>
      <p>このフロアのポートは 802.1X（ポート認証）を使っていて、認証は RADIUS サーバ RAD1（<code>10.9.0.10</code>）が行います。席 7 番はアクセススイッチ SW-KR-01 の Gi1/0/7 です。SW-KR-01 にログインできます。設定は変えずに、状態を確かめてください。</p>`,
    topology: `
   [PC-KR07] ── Gi1/0/7 [SW-KR-01] ── ... ── [RAD1 10.9.0.10 (RADIUS)]
   [ほかの席の PC] ── Gi1/0/5, Gi1/0/6`,
    cli: {
      devices: {
        'SW-KR-01': {
          suggest: ['show interfaces Gi1/0/7 status', 'show access-session', 'show access-session interface Gi1/0/7 details', 'show aaa servers', 'show logging | include DOT1X'],
          outputs: {
            'show interfaces Gi1/0/7 status': `
Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/7      KR-SEAT-07         connected    99         a-full a-1000 10/100/1000BaseTX`,
            'show access-session': sess(false),
            'show access-session interface Gi1/0/7 details': `            Interface:  GigabitEthernet1/0/7
               IIF-ID:  0x1A2B3C4D
          MAC Address:  a4bb.6d51.2207
         IPv6 Address:  Unknown
         IPv4 Address:  Unknown
            User-Name:  pc-kr07.corp.example.jp
               Status:  Unauthorized
               Domain:  UNKNOWN
       Oper host mode:  multi-auth
     Oper control dir:  both
      Session timeout:  N/A
    Common Session ID:  0A0A0A0B00000031

Method status list:
       Method           State
        dot1x           Authc Failed`,
            'show aaa servers': `
RADIUS: id 1, priority 1, host 10.9.0.10, auth-port 1812, acct-port 1813, hostname RAD1
     State: current UP, duration 864211s, previous duration 0s
     Dead: total time 0s, count 0
     Authen: request 2214, timeouts 0, failover 0, retransmission 0
             Response: accept 2196, reject 18, challenge 11520`,
            'show logging | include DOT1X': `*Dec 21 08:41:05: %DOT1X-5-FAIL: Authentication failed for client (a4bb.6d51.2207) on Interface Gi1/0/7 AuditSessionID 0A0A0A0B00000031
*Dec 21 08:42:07: %DOT1X-5-FAIL: Authentication failed for client (a4bb.6d51.2207) on Interface Gi1/0/7 AuditSessionID 0A0A0A0B00000031`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'input', title: 'ポートの認証状態', q: '<code>show access-session interface Gi1/0/7 details</code> の <b>Status</b> 欄の値を書いてください。',
        placeholder: '例: Authorized', check: v => /^unauthori[sz]ed$/i.test(String(v).trim()) || 'Status: の行を見ます。',
        answerText: 'Unauthorized',
        explain: 'Unauthorized のポートは、認証のパケット（EAPOL）以外を通しません。DHCP も通らないので、PC はアドレスを受け取れません。<code>show interfaces Gi1/0/7 status</code> は connected なので、ケーブルとリンクは問題ありません。' },
      { kind: 'multi', title: '事実の整理', q: '調べた結果から、<b>正しく言えること</b>をすべて選んでください。',
        options: ['Gi1/0/7 のリンクは up（connected）している', 'スイッチは RADIUS サーバ RAD1 と通信できている（State: UP、timeouts 0）', 'RAD1 から reject（拒否）の応答が返っている', 'RAD1 が停止している', 'Method status list の dot1x が Authc Failed で、802.1X の認証に失敗している'],
        answer: [0, 1, 2, 4], hint: '<code>show aaa servers</code> の State と timeouts、Response の reject を見ます。',
        explain: 'State が UP で timeouts が 0 なので、RAD1 は応答しています。reject が数えられていることと、DOT1X-5-FAIL のログから、RAD1 が PC-KR07 の認証を拒否したと分かります。サーバが止まっていたり共有鍵が違ったりすると、応答がなく timeouts が増え、State が DEAD になります。' },
      { kind: 'choice', title: '疑う場所', q: '「サーバは応答していて、この PC だけ拒否されている」ことから、まず疑うのはどれですか？',
        options: ['スイッチと RADIUS サーバの間の経路', 'RADIUS サーバの共有鍵', 'PC-KR07 側（証明書やアカウントが RADIUS サーバに登録されていない、PC の 802.1X の設定がない）', 'LAN ケーブル'],
        answer: 2, explain: 'ほかの席の PC は Auth で、RAD1 も応答しているので、スイッチと RAD1 の設定・経路は正常です。新しい PC だけが拒否されるので、PC の証明書・アカウント・802.1X の設定（サプリカント）を疑います。拒否の理由は RAD1 の認証ログに出ます。' },
      { kind: 'choice', title: 'このあとの対応', q: 'Lv1 の一次対応として、次にすることとして正しいものは？',
        options: ['Gi1/0/7 の 802.1X を外し、認証なしで使えるようにする', 'ポート Gi1/0/7、MAC a4bb.6d51.2207、時刻 08:41、Unauthorized / Authc Failed、RAD1 は UP で reject を返していることを添えて、RADIUS サーバの担当者に認証ログの確認を依頼する', 'RAD1 を再起動するよう依頼する', 'PC を別の席のポートに挿して試してもらう'],
        answer: 1, explain: '認証を外すと、誰の機器でも社内につながる状態になります。サーバ担当者は MAC アドレスと時刻で認証ログを探し、拒否の理由（証明書の期限切れ、登録漏れなど）を確かめます。RAD1 はほかの端末を認証しているので、再起動は不要で影響が大きいです。' },
    ],
  };

  // ================================================================ l2-lag: show etherchannel summary のフラグを読み、冗長性の低下を報告する
  const ecSum = `
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      f - failed to allocate aggregator

        M - not in use, minimum links not met
        u - unsuitable for bundling
        w - waiting to be aggregated
        d - default port

Number of channel-groups in use: 1
Number of aggregators:           1

Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP        Gi1/1/1(P)      Gi1/1/2(D)`;
  const lagLab = {
    id: 'lag-summary-read', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: 'アップリンクのポートダウンの通知。LAG の状態を読み、影響を報告する',
    skills: ['EtherChannel / LACP', 'show etherchannel summary', '冗長性', '報告'],
    scenario: `
      <p>夜間の監視で「SW-OSK-02 Gi1/1/2 リンクダウン」の通知が出ました。SW-OSK-02 は大阪拠点 3F のアクセススイッチで、アップリンクは DS1 への 2 本（Gi1/1/1・Gi1/1/2）を LACP で束ねた Po1 です。</p>
      <p>拠点からの問い合わせは来ていません。SW-OSK-02 にログインできます。設定は変えずに、状態と影響を確かめて報告してください。</p>`,
    topology: `
   [DS1] Gi1/0/21 ══╗
         Gi1/0/22 ══╬═ Po1 (LACP)
   [SW-OSK-02] Gi1/1/1 ══╣
               Gi1/1/2 ══╝`,
    cli: {
      devices: {
        'SW-OSK-02': {
          suggest: ['show etherchannel summary', 'show interfaces Po1 | include BW', 'show interfaces Gi1/1/2 status', 'show logging | include Gi1/1/2'],
          outputs: {
            'show etherchannel summary': ecSum,
            'show interfaces Po1 | include BW': '  MTU 1500 bytes, BW 1000000 Kbit/sec, DLY 10 usec,',
            'show interfaces Gi1/1/2 status': `
Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/1/2      UPLINK-DS1-2       notconnect   1            auto   auto 1000BaseLX SFP`,
            'show logging | include Gi1/1/2': `*Dec 21 02:13:51: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet1/1/2, changed state to down
*Dec 21 02:13:52: %LINK-3-UPDOWN: Interface GigabitEthernet1/1/2, changed state to down`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: 'フラグを読む', q: '<code>show etherchannel summary</code> の最後の行から、Po1 と各メンバの括弧の中の文字を書き、その意味を Flags の一覧から選んで書いてください。',
        rowHead: 'IF', cols: [{ key: 'f', label: '括弧の中の文字', placeholder: '例: SU' }, { key: 'm', label: '意味', placeholder: '例: Layer2・in use' }],
        rows: [{ label: 'Po1' }, { label: 'Gi1/1/1' }, { label: 'Gi1/1/2' }],
        check: rows => {
          const e = {}; const n = v => String(v).replace(/\s/g, '');
          if (n(rows[0].f) !== 'SU' || !/(layer ?2|l2|レイヤ ?2).*(in ?use|使用)|(in ?use|使用).*(layer ?2|l2|レイヤ ?2)/i.test(rows[0].m)) e[0] = 'S と U の 2 文字。Flags の S と U の行を見る';
          if (n(rows[1].f) !== 'P' || !/bundl|束/i.test(rows[1].m)) e[1] = 'P は bundled in port-channel';
          if (n(rows[2].f) !== 'D' || !/down|ダウン/i.test(rows[2].m)) e[2] = 'D は down';
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'Po1 = SU（Layer2・in use）/ Gi1/1/1 = P（束ねて使用中）/ Gi1/1/2 = D（down）',
        explain: 'Po1 は L2 の論理リンクとして使用中です。Gi1/1/1 は束ねられて通信を運んでいます。Gi1/1/2 は物理リンクが down で、束から外れています。LACP の条件が合わないときの <code>s</code>（suspended）や <code>I</code>（stand-alone）とは違い、<code>D</code> は物理リンクの問題です。' },
      { kind: 'multi', title: '影響', q: '今の状態について、<b>正しく言えること</b>をすべて選んでください。',
        options: ['Po1 は使用中なので、3F の通信は Gi1/1/1 で続いている', 'Po1 の帯域は 1 本分（BW 1000000 Kbit/sec）に減っている', 'Gi1/1/1 も切れると、3F は拠点のほかの場所と通信できなくなる', 'STP が Gi1/1/2 をブロックした', '3F の通信はすべて止まっている'],
        answer: [0, 1, 2], hint: '<code>show interfaces Po1 | include BW</code> と、Po1 の括弧の中を見ます。',
        explain: 'LAG はメンバが 1 本でも残れば論理リンクを続けます。そのため利用者からの問い合わせはありません。ただし帯域は 1 本分になり、残りの 1 本が切れると 3F が孤立します。冗長性が失われた状態として、早めの対応が要ります。' },
      { kind: 'choice', title: '報告', q: '報告として最も適切なものは？',
        options: ['利用者から問い合わせがないので、報告は不要', 'SW-OSK-02 Gi1/1/2 が 02:13 から notconnect（Po1 のメンバ D）。Po1 は Gi1/1/1 の 1 本で通信中（BW 1G、冗長なし）。Gi1/1/2 は 1000BaseLX の SFP で、DS1 側の状態と、光の受信レベル・ケーブル・SFP の確認が必要', 'Po1 を shutdown / no shutdown して張り直す', 'LACP のモードが合っていないので、passive に変える'],
        answer: 1, explain: '時刻、IF、今の状態（何本で動いているか）、確認が必要な場所を報告します。notconnect は物理リンクの問題なので、対向 DS1 Gi1/0/22 の状態、SFP の DOM（受信レベル）、ケーブルを確かめます。Po1 を張り直すと、残っている 1 本の通信も止まります。' },
    ],
  };

  // ================================================================ sec-acl: show ip access-lists の matches と IF の方向を読む
  const aclLab = {
    id: 'acl-hit-direction-read', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: '総務の PC から新しい勤怠サーバに接続できない。ACL のヒットを確かめる',
    skills: ['ACL', 'show ip access-lists', 'matches', 'in / out'],
    scenario: `
      <p>今週から使う新しい勤怠サーバ KINTAI2（<code>10.1.20.30</code>、HTTPS = TCP 443）に、総務部の PC-15（<code>10.1.10.15</code>）から接続できません。古い勤怠サーバ（<code>10.1.20.20</code>）には接続できます。</p>
      <p>サーバ VLAN 20 のゲートウェイは L3SW1 の <code>interface Vlan20</code> で、サーバ向けの通信を ACL で制限しています。L3SW1 と PC-15 にログインできます。設定は変えずに、どの ACL のどの行で止まっているかを確かめて報告してください。</p>`,
    topology: `
   [PC-15 10.1.10.15] ── VLAN 10 ── [L3SW1] Vlan20 (ACL TO-SRV) ── VLAN 20 ── [勤怠 10.1.20.20] [KINTAI2 10.1.20.30]`,
    cli: {
      vars: { t443: 0 },
      devices: {
        'L3SW1': {
          suggest: ['show ip interface Vlan20 | include access list', 'show ip access-lists TO-SRV', 'show running-config interface Vlan20'],
          outputs: {
            'show ip interface Vlan20 | include access list': `  Outgoing access list is TO-SRV
  Inbound  access list is not set`,
            'show ip access-lists TO-SRV': (a, s) => `Extended IP access list TO-SRV
    10 permit tcp 10.1.10.0 0.0.0.255 host 10.1.20.20 eq 443 (5121 matches)
    20 permit udp any host 10.1.20.53 eq domain (2048 matches)
    30 deny ip 10.1.10.0 0.0.0.255 10.1.20.0 0.0.0.255 (${212 + s.vars.t443 * 4} matches)
    40 permit ip any any (88412 matches)`,
            'show running-config interface Vlan20': `
interface Vlan20
 description SERVER
 ip address 10.1.20.1 255.255.255.0
 ip access-group TO-SRV out
end`,
          },
        },
        'PC-15': {
          type: 'pc', label: 'PC-15',
          suggest: ['Test-NetConnection 10.1.20.30 -Port 443', 'Test-NetConnection 10.1.20.20 -Port 443', 'ipconfig'],
          outputs: {
            'Test-NetConnection 10.1.20.30 -Port 443': (a, s) => { s.vars.t443++; return `WARNING: TCP connect to (10.1.20.30 : 443) failed
WARNING: Ping to 10.1.20.30 failed with status: TimedOut

ComputerName           : 10.1.20.30
RemoteAddress          : 10.1.20.30
RemotePort             : 443
InterfaceAlias         : Ethernet
SourceAddress          : 10.1.10.15
PingSucceeded          : False
PingReplyDetails (RTT) : 0 ms
TcpTestSucceeded       : False`; },
            'Test-NetConnection 10.1.20.20 -Port 443': `
ComputerName     : 10.1.20.20
RemoteAddress    : 10.1.20.20
RemotePort       : 443
InterfaceAlias   : Ethernet
SourceAddress    : 10.1.10.15
TcpTestSucceeded : True`,
            'ipconfig': `
Ethernet adapter Ethernet:

   IPv4 Address. . . . . . . . . . . : 10.1.10.15
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.1.10.1`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: 'ACL の付いている場所', q: '<code>show ip interface Vlan20 | include access list</code> から、Vlan20 に付いている ACL の名前と方向を書いてください。',
        rowHead: 'IF', cols: [{ key: 'name', label: 'ACL の名前', placeholder: '例: TO-SRV' }, { key: 'dir', label: '方向（in / out）', placeholder: '例: in' }],
        rows: [{ label: 'Vlan20' }],
        check: rows => String(rows[0].name).trim().toUpperCase() === 'TO-SRV' && /^out/i.test(String(rows[0].dir).trim()) ? true : { errors: { 0: 'Outgoing access list の行に名前が出ています（Outgoing = out）' } },
        answerText: 'TO-SRV / out',
        explain: 'Outgoing access list is TO-SRV は、Vlan20 から VLAN 20 のサーバへ送り出すパケットを、ルーティングの後に TO-SRV で照合するという意味です。PC-15 からサーバへの通信は、Vlan20 から出るときに照合されます。' },
      { kind: 'input', title: 'どの行に一致しているか', q: '<code>show ip access-lists TO-SRV</code> を見たあと、PC-15 で <code>Test-NetConnection 10.1.20.30 -Port 443</code> を実行し、もう一度 <code>show ip access-lists TO-SRV</code> を見てください。<b>matches が増えた行の番号</b>は？',
        placeholder: '例: 10', check: v => parseInt(v) === 30 || '各行の後ろの (N matches) を、試す前と後で比べます。',
        answerText: '30（deny ip 10.1.10.0 0.0.0.255 10.1.20.0 0.0.0.255）',
        explain: 'ACL は上の行から照合し、最初に一致した行で終わります。10.1.20.30 宛ての 443 は、行 10（10.1.20.20 だけを許可）に一致せず、行 20（DNS）にも一致せず、行 30 の deny（VLAN 10 から VLAN 20 全体）に一致して破棄されます。試すたびに行 30 の matches が増えることで確かめられます。' },
      { kind: 'choice', title: '暗黙の deny との違い', q: 'もし、どの行にも一致しないパケットだったら、<code>show ip access-lists</code> の表示はどうなりますか？',
        options: ['最後の行 40 の matches が増える', 'どの行の matches も増えない（最後の暗黙の deny は表示されない）', '行 30 の matches が増える', '「implicit deny」という行が表示されて増える'],
        answer: 1, explain: 'どの行にも一致しないパケットは、最後の暗黙の deny で破棄されます。この行は表示されず、matches も出ません。今回は行 40 の permit ip any any があるので、暗黙の deny には届きません。' },
      { kind: 'choice', title: '報告', q: '報告として最も適切なものは？',
        options: ['ACL TO-SRV の行 30 を削除してほしい', 'L3SW1 Vlan20 の out に付いた ACL TO-SRV で、PC-15 → 10.1.20.30 TCP 443 が行 30（deny 10.1.10.0/24 → 10.1.20.0/24）に一致して破棄されている（試すたびに行 30 の matches が増える）。新しいサーバ 10.1.20.30 の許可が行 10 にないので、許可の行を足す変更が必要か確認してほしい', 'KINTAI2 のサーバが止まっている', 'PC-15 の FW の設定が原因'],
        answer: 1, explain: '機器、IF、方向、ACL 名、一致した行と、それを確かめた方法（matches の増え方）を報告します。行 30 を消すと、VLAN 10 から VLAN 20 のほかのサーバへの通信もすべて許可されます。直し方は、行 30 より上に 10.1.20.30 の 443 を許可する行を足すのが一般的で、ACL の変更は申請と承認を通して行います。' },
    ],
  };

  // ================================================================ svc-wlan: 端末の無線 LAN の状態から、止まっている段を分ける
  const wifi = (state, extra) => `
There is 1 interface on the system:

    Name                   : Wi-Fi
    Description            : Intel(R) Wi-Fi 6 AX201 160MHz
    Physical address       : ${extra.mac}
    State                  : ${state}${extra.body || ''}`;
  const wlanLab = {
    id: 'wlan-client-triage', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: '「無線がつながらない」3 件を、端末の状態でどの段で止まっているか分ける',
    skills: ['無線 LAN', 'netsh wlan show interfaces', 'APIPA', '一次切り分け'],
    scenario: `
      <p>本社 4F で、社員用 SSID <code>CORP-WLAN</code>（WPA2-Enterprise、802.1X 認証）について、午前中に 3 件「無線がつながらない」と連絡がありました。</p>
      <ul><li>PC-W01: 4F 東の倉庫の奥で使おうとしている</li><li>PC-W02: 先週、パスワードの期限切れでパスワードを変えた</li><li>PC-W03: 4F の会議室 A（AP-4F-03 の近く）</li></ul>
      <p>3 台にリモートで入れます。端末の状態から、それぞれ接続のどの段で止まっているかを分け、連絡先を決めてください。</p>`,
    topology: `
   [PC-W01] ~~(電波?)~~ [AP-4F-01..04] ── [アクセス SW] ── [WLC]
   [PC-W02] ~~~~~~~~~~ [AP-4F-02]          RADIUS / DHCP は本社
   [PC-W03] ~~~~~~~~~~ [AP-4F-03]`,
    cli: {
      devices: {
        'PC-W01': {
          type: 'pc', label: 'PC-W01',
          suggest: ['netsh wlan show interfaces', 'netsh wlan show networks', 'ipconfig'],
          outputs: {
            'netsh wlan show interfaces': wifi('disconnected', { mac: '70:1a:b8:12:40:01' }),
            'netsh wlan show networks': `
Interface name : Wi-Fi
There are 1 networks currently visible.

SSID 1 : AIRPORT-FREE
    Network type            : Infrastructure
    Authentication          : Open
    Encryption              : None`,
            'ipconfig': `
Wireless LAN adapter Wi-Fi:

   Media State . . . . . . . . . . . : Media disconnected`,
          },
        },
        'PC-W02': {
          type: 'pc', label: 'PC-W02',
          suggest: ['netsh wlan show interfaces', 'netsh wlan show networks', 'ipconfig'],
          outputs: {
            'netsh wlan show interfaces': wifi('authenticating', { mac: '70:1a:b8:12:40:02', body: `
    SSID                   : CORP-WLAN
    BSSID                  : 4c:a6:4d:22:31:2f
    Network type           : Infrastructure
    Radio type             : 802.11ax
    Authentication         : WPA2-Enterprise
    Channel                : 44
    Signal                 : 84%
    Profile                : CORP-WLAN` }),
            'netsh wlan show networks': `
Interface name : Wi-Fi
There are 2 networks currently visible.

SSID 1 : CORP-WLAN
    Network type            : Infrastructure
    Authentication          : WPA2-Enterprise
    Encryption              : CCMP

SSID 2 : GUEST-WLAN
    Network type            : Infrastructure
    Authentication          : WPA2-Personal
    Encryption              : CCMP`,
            'ipconfig': `
Wireless LAN adapter Wi-Fi:

   Media State . . . . . . . . . . . : Media disconnected`,
          },
        },
        'PC-W03': {
          type: 'pc', label: 'PC-W03',
          suggest: ['netsh wlan show interfaces', 'ipconfig'],
          outputs: {
            'netsh wlan show interfaces': wifi('connected', { mac: '70:1a:b8:12:40:03', body: `
    SSID                   : CORP-WLAN
    BSSID                  : 4c:a6:4d:22:33:4f
    Network type           : Infrastructure
    Radio type             : 802.11ax
    Authentication         : WPA2-Enterprise
    Cipher                 : CCMP
    Channel                : 52
    Receive rate (Mbps)    : 573.5
    Transmit rate (Mbps)   : 573.5
    Signal                 : 91%
    Profile                : CORP-WLAN` }),
            'ipconfig': `
Wireless LAN adapter Wi-Fi:

   Connection-specific DNS Suffix  . :
   Link-local IPv6 Address . . . . . : fe80::5c1e:2a9f:8d31:4a07%12
   Autoconfiguration IPv4 Address. . : 169.254.88.17
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: '止まっている段', q: '3 台で <code>netsh wlan show interfaces</code>・<code>netsh wlan show networks</code>・<code>ipconfig</code> を実行し、それぞれ接続のどの段で止まっているかを、次の記号で書いてください。<br><b>A</b>: SSID が見えない・アソシエーションまで進まない（電波・SSID）　<b>B</b>: 認証（802.1X）で止まっている　<b>C</b>: 接続はできたが IP アドレスを受け取れない（DHCP・VLAN）',
        rowHead: '端末', cols: [{ key: 'k', label: '段（A / B / C）', placeholder: '例: A' }],
        rows: [{ label: 'PC-W01' }, { label: 'PC-W02' }, { label: 'PC-W03' }],
        check: rows => {
          const ans = ['A', 'B', 'C'], e = {};
          rows.forEach((r, i) => { if (String(r.k).trim().toUpperCase() !== ans[i]) e[i] = ['show networks に CORP-WLAN が出ているか', 'State の行', 'ipconfig の IPv4 アドレス'][i]; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'PC-W01 = A / PC-W02 = B / PC-W03 = C',
        explain: 'PC-W01 は State が disconnected で、<code>show networks</code> に CORP-WLAN が出ません（社内の AP の電波が届いていない）。PC-W02 は SSID が見え、信号も 84% ありますが、State が authenticating のままです。PC-W03 は connected ですが、アドレスが 169.254.88.17（APIPA）で、DHCP の応答を受け取れていません。' },
      { kind: 'choice', title: 'PC-W02 の疑う場所', q: 'PC-W02 は「先週パスワードを変えた」とのことです。最も疑わしいのは？',
        options: ['AP-4F-02 の電波が弱い', 'PC に保存された無線のプロファイルに古いパスワードが残っていて、RADIUS サーバで拒否されている', 'DHCP のアドレスが枯渇している', '5 GHz のチャネルの重なり'],
        answer: 1, explain: '電波（Signal 84%）と SSID は問題なく、認証の段で止まっています。802.1X（PEAP など、パスワードで認証する方式）では、PC に保存した古いパスワードで認証を繰り返して拒否されることがあります。RADIUS サーバの認証ログで、PC-W02 の MAC の拒否の理由を確かめます。' },
      { kind: 'multi', title: '連絡先', q: 'それぞれの次の連絡先・確認として適切なものをすべて選んでください。',
        options: ['PC-W01: 倉庫の奥が AP の電波の範囲外か、AP の配置・電波の確認を無線の担当者に依頼する', 'PC-W02: 利用者に無線のプロファイルのパスワードを入れ直してもらい、だめなら RADIUS の担当者に認証ログを確認してもらう', 'PC-W03: AP-4F-03 の SSID の VLAN で DHCP が配られているか（AP のポートのトランクの許可 VLAN、DHCP リレー）を、無線・LAN の担当者に確認してもらう', '3 件とも、まず全 AP を再起動する'],
        answer: [0, 1, 2], explain: '止まっている段で連絡先が変わります。電波は AP の配置、認証は RADIUS、IP の学習は DHCP と VLAN です。全 AP を再起動すると、使えているほかの利用者も切れます。PC-W03 と同じ AP につながる人も 169.254 になっていないかを、あわせて確かめるとよいです。' },
    ],
  };

  NW.addLabs([layerLab, dupLab, nacLab, lagLab, aclLab, wlanLab]);
})();
