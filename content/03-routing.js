(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- static return route
  const okPing = (dst, src) => `Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to ${dst}, timeout is 2 seconds:${src ? `\nPacket sent with a source address of ${src}` : ''}
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 8/9/12 ms`;
  const ngPing = (dst, src) => `Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to ${dst}, timeout is 2 seconds:${src ? `\nPacket sent with a source address of ${src}` : ''}
.....
Success rate is 0 percent (0/5)`;
  const staticLab = {
    id: 'rt-static-return', stage: 3, level: 2, type: 'trouble', time: '20分',
    title: '新拠点ルータからは本社に ping が通るのに、拠点 PC からは通らない',
    skills: ['スタティックルート', '戻り経路', '送信元指定 ping'],
    scenario: `
      <p>新しく開設した福岡拠点 (BR-RT01) の開通作業中です。拠点側の作業者から「ルータからは本社サーバ <code>10.0.100.10</code> へ ping が通るのに、拠点の PC からは通らない」と連絡がありました。</p>
      <p>本社と拠点は閉域網の専用線（P2P）で接続され、経路はスタティックで設計されています。BR-RT01 と本社 HQ-RT01 にログインできます。</p>`,
    topology: `
 [拠点PC 172.16.10.0/24]
        │ Gi0/1 172.16.10.1
   [BR-RT01]
        │ Gi0/0 10.255.0.2/30
        │      (専用線)
        │ Gi0/2 10.255.0.1/30
   [HQ-RT01] Gi0/1 10.0.0.1/24 ── [本社コア] ── サーバ 10.0.100.10`,
    cli: {
      devices: {
        'BR-RT01': {
          suggest: ['show ip route', 'ping 10.0.100.10', 'ping 10.0.100.10 source Gi0/1', 'traceroute 10.0.100.10 source Gi0/1', 'show ip interface brief'],
          outputs: {
            'show ip route': `Codes: L - local, C - connected, S - static, O - OSPF, B - BGP
Gateway of last resort is 10.255.0.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.255.0.1
      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.255.0.0/30 is directly connected, GigabitEthernet0/0
L        10.255.0.2/32 is directly connected, GigabitEthernet0/0
      172.16.0.0/16 is variably subnetted, 2 subnets, 2 masks
C        172.16.10.0/24 is directly connected, GigabitEthernet0/1
L        172.16.10.1/32 is directly connected, GigabitEthernet0/1`,
            'show ip interface brief': `
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.255.0.2      YES NVRAM  up                    up
GigabitEthernet0/1     172.16.10.1     YES NVRAM  up                    up`,
            'ping 10.0.100.10': okPing('10.0.100.10'),
            'ping 10.0.100.10 source Gi0/1': { _: ngPing('10.0.100.10', '172.16.10.1'), route: okPing('10.0.100.10', '172.16.10.1') },
            'traceroute 10.0.100.10 source Gi0/1': { _: `Type escape sequence to abort.
Tracing the route to 10.0.100.10
VRF info: (vrf in name/id, vrf out name/id)
  1  *  *  *
  2  *  *  *
  3  *  *  *
  4  *  *  *
  5  *  *  *`, route: `Type escape sequence to abort.
Tracing the route to 10.0.100.10
  1 10.255.0.1 8 msec 8 msec 9 msec
  2 10.0.0.254 9 msec 9 msec 9 msec
  3 10.0.100.10 9 msec 9 msec 10 msec` },
          },
        },
        'HQ-RT01': {
          suggest: ['show ip route', 'show ip route 172.16.10.0', 'show running-config | include ip route', 'show ip interface brief'],
          outputs: {
            'show ip route': { _: `Codes: L - local, C - connected, S - static, O - OSPF, B - BGP
Gateway of last resort is 10.0.0.254 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.0.0.254
      10.0.0.0/8 is variably subnetted, 7 subnets, 4 masks
C        10.0.0.0/24 is directly connected, GigabitEthernet0/1
L        10.0.0.1/32 is directly connected, GigabitEthernet0/1
S        10.0.100.0/24 [1/0] via 10.0.0.254
C        10.255.0.0/30 is directly connected, GigabitEthernet0/2
L        10.255.0.1/32 is directly connected, GigabitEthernet0/2
C        10.255.0.4/30 is directly connected, GigabitEthernet0/3
L        10.255.0.5/32 is directly connected, GigabitEthernet0/3
      172.16.0.0/16 is variably subnetted, 1 subnets, 1 masks
S        172.16.20.0/24 [1/0] via 10.255.0.6`, route: `Codes: L - local, C - connected, S - static, O - OSPF, B - BGP
Gateway of last resort is 10.0.0.254 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.0.0.254
      10.0.0.0/8 is variably subnetted, 7 subnets, 4 masks
C        10.0.0.0/24 is directly connected, GigabitEthernet0/1
L        10.0.0.1/32 is directly connected, GigabitEthernet0/1
S        10.0.100.0/24 [1/0] via 10.0.0.254
C        10.255.0.0/30 is directly connected, GigabitEthernet0/2
L        10.255.0.1/32 is directly connected, GigabitEthernet0/2
C        10.255.0.4/30 is directly connected, GigabitEthernet0/3
L        10.255.0.5/32 is directly connected, GigabitEthernet0/3
      172.16.0.0/16 is variably subnetted, 2 subnets, 1 masks
S        172.16.10.0/24 [1/0] via 10.255.0.2
S        172.16.20.0/24 [1/0] via 10.255.0.6` },
            'show ip route 172.16.10.0': { _: `Routing entry for 0.0.0.0/0, supernet
  Known via "static", distance 1, metric 0, candidate default path
  Routing Descriptor Blocks:
  * 10.0.0.254
      Route metric is 0, traffic share count is 1`, route: `Routing entry for 172.16.10.0/24
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 10.255.0.2
      Route metric is 0, traffic share count is 1` },
            'show running-config | include ip route': { _: `ip route 0.0.0.0 0.0.0.0 10.0.0.254
ip route 10.0.100.0 255.255.255.0 10.0.0.254
ip route 172.16.20.0 255.255.255.0 10.255.0.6`, route: `ip route 0.0.0.0 0.0.0.0 10.0.0.254
ip route 10.0.100.0 255.255.255.0 10.0.0.254
ip route 172.16.10.0 255.255.255.0 10.255.0.2
ip route 172.16.20.0 255.255.255.0 10.255.0.6` },
            'show ip interface brief': `
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/1     10.0.0.1        YES NVRAM  up                    up
GigabitEthernet0/2     10.255.0.1      YES NVRAM  up                    up
GigabitEthernet0/3     10.255.0.5      YES NVRAM  up                    up`,
          },
        },
      },
      onConfig(sim, dev, full) {
        if (/^ip route 172\.16\.10\.0 255\.255\.255\.0 10\.0\.0\.254/.test(full)) return '（このネクストホップでは戻りパケットは本社コアに向かってしまい、拠点に届きません）';
      },
      fixes: [{ id: 'route', device: 'HQ-RT01', any: [/^ip route 172\.16\.10\.0 255\.255\.255\.0 (10\.255\.0\.2|gi0\/2 10\.255\.0\.2)( \d+)?$/] }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'BR-RT01 と HQ-RT01 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'HQ-RT01',
        where: [/172\.16\.10|戻り|経路|route/i],
        answerText: 'HQ-RT01 に 172.16.10.0/24 への戻り経路がなく、デフォルトルートで本社コア側に投げてしまう',
        hint: 'HQ-RT01 で <code>show ip route 172.16.10.0</code> を実行すると、どの経路が使われるでしょうか？',
        explain: '行きは BR-RT01 のデフォルトルートで本社に届きますが、戻りは HQ-RT01 で 172.16.10.0/24 の経路が無いためデフォルト (10.0.0.254 = 本社コア/FW方向) に流れてしまいます。送信元を 172.16.10.1 にした traceroute は 1 ホップ目から応答がありません。HQ-RT01 が返す Time Exceeded も 172.16.10.1 宛てなので、同じく戻り経路がなくて届かないためです。' },
      { kind: 'choice', title: 'なぜルータからは通るのか', q: 'BR-RT01 から単に <code>ping 10.0.100.10</code> すると成功するのに、<code>source Gi0/1</code> を付けると失敗します。理由として正しいものは？',
        options: ['source 指定 ping は ICMP の種類が異なるため', '送信元指定なしの ping は出口 IF のアドレス 10.255.0.2 が送信元になり、本社側はその戻り経路（接続ネットワーク）を知っているため', 'Gi0/1 がダウンしているため', '拠点 PC 側の FW が原因'],
        answer: 1, explain: 'ルータ自身からの ping は出力インターフェースのアドレスが送信元になります。拠点 LAN (172.16.10.0/24) を送信元にしてはじめて「拠点 PC と同じ条件」の試験になります。<b>開通試験では必ず送信元指定</b>を。' },
      { kind: 'fix', title: '修正と確認', q: 'HQ-RT01 に戻り経路を追加し、BR-RT01 から<b>拠点 LAN を送信元とした</b> ping で確認してください。',
        fixes: ['route'], verify: { device: 'BR-RT01', cmd: /^(ping|traceroute) 10\.0\.100\.10 source gi0\/1$/, label: 'BR-RT01 で <code>ping 10.0.100.10 source Gi0/1</code>' },
        explain: '<code>ip route 172.16.10.0 255.255.255.0 10.255.0.2</code>。既存拠点 (172.16.20.0/24) の設定と並べて見ると、開通手順書から戻り経路の手順が漏れていたことが分かります。' },
    ],
    debrief: `
      <h3>ルーティングは「行き」と「戻り」の両方</h3>
      <ul><li>通信は往復。行きの経路が正しくても、戻りの経路が無い/非対称で FW に落とされる、はよくある障害。</li>
      <li>拠点が増えるたびに全ルータへスタティックを追加する運用は漏れやすい。拠点数が増えたら OSPF/BGP による動的経路、または拠点を集約できるアドレス設計（例: 拠点全体を 172.16.0.0/16 で 1 本）を検討する。</li>
      <li>開通試験は「端末と同じ条件」で：送信元指定 ping / traceroute、可能なら実端末から。</li></ul>`,
  };

  // ---------------------------------------------------------------- AD / floating static (design)
  const adLab = {
    id: 'rt-floating-static', stage: 3, level: 2, type: 'design', time: '20分',
    title: 'バックアップ回線のフローティングスタティック設計',
    skills: ['AD', '最長一致', 'フローティングスタティック', 'IP SLA'],
    scenario: `
      <p>拠点ルータ BR-RT05 は、本社とは<b>閉域網 (主回線)</b> で OSPF を使って接続しています。コスト削減のため、主回線障害時のみ<b>インターネット VPN (副回線)</b> に切り替わる構成にしたい、という要件です。</p>
      <ul><li>主回線では本社から OSPF で <code>0.0.0.0/0</code> と <code>10.0.0.0/8</code> を受信している</li>
      <li>副回線は IPsec トンネル <code>Tunnel1</code>（対向 <code>192.168.255.1</code>）。動的ルーティングは使わずスタティックで構成する</li>
      <li>主回線の OSPF 経路が消えたら副回線へ、主回線が復旧したら自動で主回線に戻ること</li></ul>`,
    material: `<div class="section-title" style="margin-top:12px">BR-RT05 の現在のルーティングテーブル（抜粋）</div><pre>O*E2  0.0.0.0/0 [110/1] via 10.200.5.1, 00:12:31, GigabitEthernet0/0
O E2  10.0.0.0/8 [110/20] via 10.200.5.1, 00:12:31, GigabitEthernet0/0
C     192.168.255.0/30 is directly connected, Tunnel1</pre>`,
    tasks: [
      { kind: 'input', title: 'コマンド設計', q: '副回線経由で <code>10.0.0.0/8</code> へ向かうフローティングスタティックルートを1行で書いてください（AD は主経路より大きく、かつ一般的な値で）。',
        placeholder: 'ip route ...',
        check: v => {
          const m = v.toLowerCase().replace(/\s+/g, ' ').match(/^ip route 10\.0\.0\.0 255\.0\.0\.0 (?:tunnel ?1 |tu1 )?192\.168\.255\.1 (\d+)$/);
          if (!m) return /^ip route/.test(v) ? '宛先・マスク・ネクストホップ・AD の順で書きましょう（AD を書かないと 1 になり、主回線より優先されてしまいます）。' : 'ip route で始めてください。';
          const ad = +m[1];
          if (ad <= 110) return `AD ${ad} は OSPF (110) 以下なので、平常時も副回線が優先されてしまいます。`;
          if (ad > 254) return 'AD 255 は「使用しない経路」になり、ルーティングテーブルに入りません。';
          return true;
        },
        answerText: 'ip route 10.0.0.0 255.0.0.0 192.168.255.1 250（AD は 111〜254。慣例的に 200 や 250）',
        explain: 'AD はルート情報源の信頼度。同じプレフィックスが複数ソースから来たとき、AD が小さい方が RIB に入ります。OSPF (110) より大きくしておけば、平常時は OSPF が勝ち、OSPF 経路が消えたときだけスタティックが RIB に入ります。' },
      { kind: 'choice', title: '最長一致の注意点', q: '担当者が別案として「副回線に <code>ip route 10.0.0.0 255.255.0.0 192.168.255.1 250</code>（10.0.0.0/16）」を設定しました。平常時、本社のサーバ <code>10.0.100.10</code> 宛の通信はどちらを通る？',
        options: ['主回線（OSPF の 10.0.0.0/8, AD 110 の方が優先）', '副回線（/16 の方がプレフィックスが長いので AD に関係なく優先）', 'ECMP で両方に負荷分散', 'どちらにも送られない'],
        answer: 1, explain: '<b>経路選択はまず最長一致、AD は同一プレフィックス同士の比較にのみ使う</b>。プレフィックス長がずれたフローティングスタティックは、平常時から副回線を使ってしまう典型ミスです。' },
      { kind: 'choice', title: '切替条件の検証', q: '主回線が「物理リンクは up のまま、キャリア網内で通信断」になった場合の挙動として正しいものは？',
        options: ['リンクが up なので切り替わらない', 'OSPF の Dead タイマ (既定 40 秒) 満了でネイバーが落ち、OSPF 経路が消えてフローティングスタティックが有効になる', '即座に切り替わる', 'IP SLA を設定しない限り絶対に切り替わらない'],
        answer: 1, explain: '動的ルーティングが主経路なら、プロトコルのキープアライブで網内障害も検知できます（切替時間は Dead タイマ依存。短縮するなら BFD）。<b>主経路もスタティックの場合</b>はリンク up のまま経路が残り切り替わらないため、IP SLA + track が必要になります。' },
    ],
    debrief: `
      <h3>主な AD 値（Cisco）</h3>
      <table class="t"><tr><th>情報源</th><th>AD</th></tr><tr><td>Connected</td><td>0</td></tr><tr><td>Static</td><td>1</td></tr><tr><td>eBGP</td><td>20</td></tr><tr><td>EIGRP（内部）</td><td>90</td></tr><tr><td>OSPF</td><td>110</td></tr><tr><td>iBGP</td><td>200</td></tr></table>
      <p>練習: <a href="#/drill/lpm">最長一致ドリル</a></p>`,
  };

  // ---------------------------------------------------------------- OSPF MTU
  // 隣接が上がるのは IP MTU を揃えたときだけ。mtu-ignore は DBD を捨てている側（MTU の小さい BR-RT02）に
  // 入れないと効かないので、HQ-RT01 に入れても状態は変わらない（Cisco 13684-12、RFC 2328 10.6）。
  const mtuUp = a => a.has('mtu');
  const hqMtu = a => (a.has('mtu') || a.has('l2mtu')) ? 1400 : 1500;
  const nbr = (a) => mtuUp(a) ? `
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   FULL/BDR        00:00:36    10.254.1.2      GigabitEthernet0/2
3.3.3.3           1   FULL/DR         00:00:33    10.0.0.3        GigabitEthernet0/1` : `
Neighbor ID     Pri   State           Dead Time   Address         Interface
2.2.2.2           1   EXCHANGE/BDR    00:00:36    10.254.1.2      GigabitEthernet0/2
3.3.3.3           1   FULL/DR         00:00:33    10.0.0.3        GigabitEthernet0/1`;
  const mtuLab = {
    id: 'ospf-mtu-exstart', stage: 3, level: 3, type: 'trouble', time: '25分',
    title: '回線更改後、名古屋拠点の経路が本社に載らない',
    skills: ['OSPF', 'ネイバー状態遷移', 'MTU'],
    scenario: `
      <p>名古屋拠点の WAN 回線をキャリアの広域イーサネットに更改しました。新回線で OSPF ネイバーが確立すれば旧回線を撤去する予定です。</p>
      <p>切替作業中、HQ-RT01 と BR-RT02 の間で <b>ネイバーが FULL にならない</b>状態です。キャリアからは「本サービスは網内でカプセル化して転送するため、<b>お客様側の IP MTU は 1400 以下</b>でご利用ください」と案内されています。BR-RT02 の設定は拠点側の業者が実施済みです。</p>`,
    topology: `
  [HQ-RT01] Gi0/2 10.254.1.1/30 ── 広域イーサ ── 10.254.1.2/30 Gi0/2 [BR-RT02]
   RID 1.1.1.1                                              RID 2.2.2.2
     area 0                                                  area 0`,
    cli: {
      devices: {
        'HQ-RT01': {
          suggest: ['show ip ospf neighbor', 'show ip ospf interface Gi0/2', 'show interfaces Gi0/2 | include MTU', 'show running-config interface Gi0/2', 'debug ip ospf adj', 'show ip route ospf'],
          outputs: {
            'show ip ospf neighbor': nbr,
            'show ip ospf interface Gi0/2': a => `GigabitEthernet0/2 is up, line protocol is up
  Internet Address 10.254.1.1/30, Area 0, Attached via Network Statement
  Process ID 1, Router ID 1.1.1.1, Network Type BROADCAST, Cost: 1
  Transmit Delay is 1 sec, State DR, Priority 1
  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5
  Neighbor Count is 1, Adjacent neighbor count is ${mtuUp(a) ? 1 : 0}`,
            'show interfaces Gi0/2 | include MTU': a => `  MTU ${a.has('l2mtu') ? 1400 : 1500} bytes, BW 1000000 Kbit/sec, DLY 10 usec,`,
            'show ip interface Gi0/2 | include MTU': a => `  MTU is ${hqMtu(a)} bytes`,
            'show running-config interface Gi0/2': a => `
interface GigabitEthernet0/2
 description WAN-NAGOYA-NEW
 ${a.has('l2mtu') ? 'mtu 1400\n ' : ''}ip address 10.254.1.1 255.255.255.252${a.has('ipmtu') ? '\n ip mtu 1400' : ''}${a.has('ignore') ? '\n ip ospf mtu-ignore' : ''}
end`,
            'debug ip ospf adj': a => mtuUp(a) ? 'OSPF adjacency debugging is on' : `OSPF adjacency debugging is on
*Dec 11 14:20:11: OSPF-1 ADJ   Gi0/2: Rcv DBD from 2.2.2.2 seq 0x1A0B opt 0x52 flag 0x7 len 32  mtu 1400 state EXCHANGE
*Dec 11 14:20:11: OSPF-1 ADJ   Gi0/2: Send DBD to 2.2.2.2 seq 0x1A0B opt 0x52 flag 0x2 len 32
*Dec 11 14:20:16: OSPF-1 ADJ   Gi0/2: Rcv DBD from 2.2.2.2 seq 0x1A0B opt 0x52 flag 0x7 len 32  mtu 1400 state EXCHANGE
*Dec 11 14:20:16: OSPF-1 ADJ   Gi0/2: Send DBD to 2.2.2.2 seq 0x1A0B opt 0x52 flag 0x2 len 32
*Dec 11 14:20:21: OSPF-1 ADJ   Gi0/2: Rcv DBD from 2.2.2.2 seq 0x1A0B opt 0x52 flag 0x7 len 32  mtu 1400 state EXCHANGE
*Dec 11 14:20:21: OSPF-1 ADJ   Gi0/2: Send DBD to 2.2.2.2 seq 0x1A0B opt 0x52 flag 0x2 len 32`,
            'undebug all': 'All possible debugging has been turned off',
            'show ip route ospf': a => mtuUp(a) ? `      172.16.0.0/24 is subnetted, 2 subnets
O        172.16.30.0/24 [110/2] via 10.254.1.2, 00:00:12, GigabitEthernet0/2
O        172.16.31.0/24 [110/2] via 10.254.1.2, 00:00:12, GigabitEthernet0/2` : '',
          },
        },
        'BR-RT02': {
          suggest: ['show ip ospf neighbor', 'show running-config interface Gi0/2', 'debug ip ospf adj'],
          outputs: {
            'show ip ospf neighbor': a => mtuUp(a) ? `
Neighbor ID     Pri   State           Dead Time   Address         Interface
1.1.1.1           1   FULL/DR         00:00:38    10.254.1.1      GigabitEthernet0/2` : `
Neighbor ID     Pri   State           Dead Time   Address         Interface
1.1.1.1           1   EXSTART/DR      00:00:38    10.254.1.1      GigabitEthernet0/2`,
            'debug ip ospf adj': a => mtuUp(a) ? 'OSPF adjacency debugging is on' : `OSPF adjacency debugging is on
*Dec 11 14:20:11: OSPF-1 ADJ   Gi0/2: Rcv DBD from 1.1.1.1 seq 0x1A0B opt 0x52 flag 0x2 len 32  mtu 1500 state EXSTART
*Dec 11 14:20:11: OSPF-1 ADJ   Gi0/2: Nbr 1.1.1.1 has larger interface MTU
*Dec 11 14:20:16: OSPF-1 ADJ   Gi0/2: Retransmitting DBD to 1.1.1.1 [1]
*Dec 11 14:20:16: OSPF-1 ADJ   Gi0/2: Rcv DBD from 1.1.1.1 seq 0x1A0B opt 0x52 flag 0x2 len 32  mtu 1500 state EXSTART
*Dec 11 14:20:16: OSPF-1 ADJ   Gi0/2: Nbr 1.1.1.1 has larger interface MTU`,
            'undebug all': 'All possible debugging has been turned off',
            'show running-config interface Gi0/2': `
interface GigabitEthernet0/2
 description WAN-HQ-NEW
 ip address 10.254.1.2 255.255.255.252
 ip mtu 1400
end`,
          },
        },
      },
      fixes: [
        // IP MTU を 1400 に揃える（ip mtu、または ip mtu 未設定のまま interface の mtu を 1400 にする）
        { id: 'mtu', device: 'HQ-RT01', any: [P('interface gi0/2 / ip mtu 1400'), P('interface gi0/2 / mtu 1400')] },
        { id: 'ipmtu', device: 'HQ-RT01', any: [P('interface gi0/2 / ip mtu 1400')] },
        { id: 'l2mtu', device: 'HQ-RT01', any: [P('interface gi0/2 / mtu 1400')] },
        { id: 'ignore', device: 'HQ-RT01', any: [P('interface gi0/2 / ip ospf mtu-ignore')] },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'HQ-RT01 と BR-RT02 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'HQ-RT01',
        where: [/mtu/i],
        answerText: 'HQ-RT01 の新回線側 IF（Gi0/2）の IP MTU が 1500 のままで、BR-RT02（1400）と一致しない。BR-RT02 は MTU 1500 の DBD を捨てて EXSTART に残り、HQ-RT01 は EXCHANGE に進んだまま止まる',
        explain: 'タイマ・エリア・認証・サブネットの不一致では Hello の段階で弾かれ、<b>そもそも INIT/2-WAY まで進みません</b>（show ip ospf neighbor に出ない）。DBD 交換フェーズ (EXSTART/EXCHANGE) で止まるのは MTU 不一致の典型です。' },
      { kind: 'fix', title: '修正', q: 'キャリアの条件（IP MTU 1400 以下）に合わせて HQ-RT01 側を修正してネイバーを FULL にし、名古屋拠点の経路を受信できたことを確認してください。',
        fixes: ['mtu'], verify: { device: 'HQ-RT01', cmd: /^show ip (ospf neighbor|route ospf)$/, label: 'HQ-RT01 で <code>show ip ospf neighbor</code> / <code>show ip route ospf</code>' },
        explain: '<code>ip mtu 1400</code> で両端の IP MTU を揃えます。<code>ip mtu</code> を入れていなければ interface の <code>mtu 1400</code> でも IP MTU は 1400 になりますが、L2 の MTU も下がり、IP 以外のプロトコルにも効きます。HQ-RT01 に <code>ip ospf mtu-ignore</code> を入れても、DBD を捨てているのは BR-RT02 なので隣接は上がりません。' },
      { kind: 'choice', title: '対処方法の妥当性', q: '<code>ip ospf mtu-ignore</code> で隣接を上げる方法もあります。今回それを選ばない方がよい理由は？',
        options: ['mtu-ignore は IOS でサポートされていないため', 'HQ 側が 1500 のまま大きなパケットを送るとキャリア網内で破棄され、LSA の再送ループや大きなアプリ通信の不通（ブラックホール）を引き起こすため', 'OSPF のコストが変わるため', 'ネイバー確立が遅くなるため'],
        answer: 1, explain: 'mtu-ignore は「比較をしない」だけで、MTU の不一致そのものは解消しません。キャリアの制約が 1400 なら、<b>実際に通せるサイズに合わせる</b>のが正しい対処です。TCP の MSS（<code>ip tcp adjust-mss 1360</code>）調整もセットで検討しましょう。' },
    ],
    debrief: `
      <h3>OSPF ネイバーが上がらない時の早見表</h3>
      <table class="t"><tr><th>症状</th><th>主な原因</th></tr>
      <tr><td>ネイバーに出てこない</td><td>L2 不通、ACL で 224.0.0.5 を遮断、passive-interface、エリア/サブネット/タイマ/認証の不一致（ネットワークタイプの違いでタイマの既定値が変わる組み合わせを含む）</td></tr>
      <tr><td>INIT で止まる</td><td>片方向通信（相手の Hello に自分が載っていない）、ACL、ユニキャスト不通</td></tr>
      <tr><td>2-WAY で止まる</td><td>ブロードキャスト網で DROTHER 同士なら正常</td></tr>
      <tr><td>EXSTART/EXCHANGE で止まる</td><td>MTU 不一致（小さい側が EXSTART、大きい側が EXCHANGE）、ルータ ID 重複</td></tr>
      <tr><td>LOADING で止まる</td><td>LSA 破損、要求した LSA が届かない（MTU・品質問題）</td></tr></table>`,
  };

  // ---------------------------------------------------------------- OSPF passive-interface
  const passiveLab = {
    id: 'ospf-passive-default', stage: 3, level: 2, type: 'trouble', time: '20分',
    title: 'セキュリティ強化の設定変更後、拠点の経路が消えた',
    skills: ['OSPF', 'passive-interface', '変更影響の確認'],
    scenario: `
      <p>セキュリティ監査の指摘「ユーザセグメントに OSPF Hello を流さないこと」に対応するため、昨夜 DIST-RT01 に <code>passive-interface default</code> を投入しました。
      今朝から、DIST-RT01 配下の 3F/4F ユーザが本社サーバに到達できません。</p>
      <p>作業者のメモ:「passive-interface default を入れたあと、アップリンクだけ no passive にした」。</p>`,
    topology: `
     [CORE-RT01] 10.0.1.1
         │ Gi0/0 10.0.1.2/30  ← アップリンク（OSPF 必要）
     [DIST-RT01]  RID 4.4.4.4
         ├ Vlan30 10.30.0.1/24 (3F ユーザ)
         └ Vlan40 10.40.0.1/24 (4F ユーザ)`,
    cli: {
      devices: {
        'DIST-RT01': {
          suggest: ['show ip ospf neighbor', 'show ip ospf interface brief', 'show ip protocols | section ospf', 'show running-config | section router ospf', 'show ip route ospf'],
          outputs: {
            'show ip ospf neighbor': a => a.has('np') ? `
Neighbor ID     Pri   State           Dead Time   Address         Interface
1.1.1.1           0   FULL/  -        00:00:35    10.0.1.1        GigabitEthernet0/0` : '\n（ネイバーなし）',
            'show ip ospf interface brief': a => `
Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C
Vl40         1     0               10.40.0.1/24       1     DR    0/0
Vl30         1     0               10.30.0.1/24       1     DR    0/0
Gi0/0        1     0               10.0.1.2/30        1     P2P   ${a.has('np') ? '1/1' : '0/0'}`,
            'show ip protocols | section ospf': a => `Routing Protocol is "ospf 1"
  Router ID 4.4.4.4
  Number of areas in this router is 1. 1 normal 0 stub 0 nssa
  Routing for Networks:
    10.0.0.0 0.255.255.255 area 0
  Passive Interface(s):
${a.has('np') ? '' : '    GigabitEthernet0/0\n'}    Vlan30
    Vlan40
    Loopback0`,
            'show running-config | section router ospf': a => `router ospf 1
 router-id 4.4.4.4
 passive-interface default
 no passive-interface GigabitEthernet0/1${a.has('np') ? '\n no passive-interface GigabitEthernet0/0' : ''}
 network 10.0.0.0 0.255.255.255 area 0`,
            'show ip interface brief': `
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.0.1.2        YES NVRAM  up                    up
GigabitEthernet0/1     unassigned      YES NVRAM  administratively down down
Vlan30                 10.30.0.1       YES NVRAM  up                    up
Vlan40                 10.40.0.1       YES NVRAM  up                    up
Loopback0              4.4.4.4         YES NVRAM  up                    up`,
            'show cdp neighbors': `
Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
CORE-RT01        Gig 0/0           151             R S I  C9300     Gig 1/0/3`,
            'show ip route ospf': a => a.has('np') ? `      10.0.0.0/8 is variably subnetted, 12 subnets, 3 masks
O        10.0.100.0/24 [110/2] via 10.0.1.1, 00:00:08, GigabitEthernet0/0
O        10.0.101.0/24 [110/2] via 10.0.1.1, 00:00:08, GigabitEthernet0/0
O*E2  0.0.0.0/0 [110/1] via 10.0.1.1, 00:00:08, GigabitEthernet0/0` : '（OSPF 経路はありません）',
            'ping 10.0.100.10 source Vlan30': a => a.has('np') ? '!!!!!\nSuccess rate is 100 percent (5/5)' : '.....\nSuccess rate is 0 percent (0/5)',
          },
        },
      },
      fixes: [{ id: 'np', device: 'DIST-RT01', any: [P('router ospf 1 / no passive-interface gi0/0')] }],
      traps: [{ id: 'nodef', device: 'DIST-RT01', match: /^ro\S* ospf 1 \/ no passive-interface default$/, message: 'passive-interface default を外すと、監査指摘（ユーザセグメントへの Hello 送出）が再発します。' }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'DIST-RT01 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'DIST-RT01',
        where: [/passive|パッシブ/i, /0\/0|アップリンク|uplink/i],
        answerText: 'アップリンク Gi0/0 が passive のままで、CORE-RT01 とネイバーが張れない（作業者は誤って未使用の Gi0/1 を no passive にした）',
        hint: '<code>show ip protocols | section ospf</code> の Passive Interface(s) と、<code>show cdp neighbors</code> で実際のアップリンクを確認しましょう。',
        explain: 'パッシブインターフェースでは Hello を送受信しないため、ネイバーが張れません。手順書のインターフェース名が実機と違っていた（Gi0/1 は shutdown 中の未使用ポート）のが根本原因です。' },
      { kind: 'fix', title: '修正（監査要件を維持したまま）', q: '監査要件を満たしたまま復旧し、ネイバー確立と経路受信を確認してください。',
        fixes: ['np'], verify: { device: 'DIST-RT01', cmd: /^show ip (ospf neighbor|route ospf)$|^ping 10\.0\.100\.10 source vlan30$/, label: '<code>show ip ospf neighbor</code> 等で確認' }, noTrap: ['nodef'],
        explain: '<pre>router ospf 1\n no passive-interface GigabitEthernet0/0</pre>不要になった <code>no passive-interface GigabitEthernet0/1</code> も後で削除しておくとコンフィグがきれいになります。' },
    ],
    debrief: `<h3>ポイント</h3><ul><li>OSPF の network 文が広い（10.0.0.0/8）と、ユーザセグメントにも Hello が出る。<code>passive-interface default</code> ＋必要な IF だけ <code>no passive</code> は良いプラクティス。</li><li>ただし変更は<b>ネイバーを持つ IF を事前に正確に把握</b>してから。手順書の IF 名を信じず実機で裏を取る。</li></ul>`,
  };

  // ---------------------------------------------------------------- OSPF area design
  const areaDesign = {
    id: 'ospf-area-design', stage: 3, level: 3, type: 'design', time: '25分',
    title: 'OSPF マルチエリア設計と経路集約',
    skills: ['OSPF エリア', 'ABR 集約', 'コスト設計'],
    scenario: `
      <p>拠点が 40 を超え、単一エリアの OSPF で拠点回線のフラップが全ルータの SPF 再計算を引き起こしています。地域ごとにエリアを分け、ABR で集約する設計に変更します。</p>
      <p>関西エリア (area 10) の拠点 LAN は以下です。ABR は本社の KANSAI-ABR。</p>
      <pre>10.10.0.0/24  大阪本店
10.10.1.0/24  京都
10.10.2.0/24  神戸
10.10.3.0/24  奈良
（将来: 和歌山, 滋賀 を追加予定）</pre>
      <p>本社コア〜ABR 間は 10G、拠点回線は 1G / 100M が混在しています。</p>`,
    tasks: [
      { kind: 'input', title: '集約経路', q: '関西エリアの 4 拠点を<b>過不足なく</b>1 本に集約したネットワークは？（例 10.10.0.0/21）',
        accept: [/^10\.10\.0\.0\s*\/\s*22$/], answerText: '10.10.0.0/22', hint: '4 = 2^2 なので /24 から 2bit 短く。',
        explain: '10.10.0.0〜10.10.3.255 = 10.10.0.0/22。' },
      { kind: 'input', title: '将来拡張を考慮', q: '和歌山・滋賀の追加後も集約経路を変えずに済むよう、area 10 に<b>あらかじめ確保しておく</b>のに妥当な最小のブロックは？',
        accept: [/^10\.10\.0\.0\s*\/\s*21$/], answerText: '10.10.0.0/21（10.10.4.0/24, 10.10.5.0/24 を追加）',
        explain: '6 拠点 → 8 個分 (/21) を確保。集約単位でブロックを予約しておくと、拠点追加時に他エリアのルータに影響しません。' },
      { kind: 'input', title: 'ABR の設定', q: 'KANSAI-ABR の <code>router ospf 1</code> 配下に入れる、area 10 を 10.10.0.0/21 に集約するコマンドは？',
        accept: [/^area 10 range 10\.10\.0\.0 255\.255\.248\.0( advertise)?$/i], answerText: 'area 10 range 10.10.0.0 255.255.248.0',
        explain: 'エリア間集約は ABR で <code>area &lt;id&gt; range</code>。外部経路（再配布）の集約は ASBR で <code>summary-address</code> と使い分けます。' },
      { kind: 'choice', title: '集約時の注意点', q: '集約後、京都拠点 (10.10.1.0/24) の回線が断になりました。本社のルータから 10.10.1.5 宛のパケットはどうなる？',
        options: ['本社ルータは 10.10.1.0/24 が消えたことを即座に知り、ICMP unreachable を返す', '本社ルータは集約経路 10.10.0.0/21 に従って ABR へ送り、ABR が自動生成した Null0 経路（/21）で破棄される', 'ループする', 'ABR がデフォルトルートで外へ送る'],
        answer: 1, explain: '集約のメリット（拠点の変動を他エリアに見せない）の裏返しで、個別拠点の断は他エリアからは見えません。ABR は集約範囲に対し Null0 の discard route を作り、ループを防ぎます。監視・切替設計はこの前提で。' },
      { kind: 'input', title: 'コスト設計', q: 'OSPF のコストは既定で「参照帯域 100Mbps ÷ IF 帯域」です。10G・1G・100M をコストで区別できるよう、全ルータに設定する参照帯域のコマンドは？（10G をコスト 1 にする）',
        accept: [/^auto-cost reference-bandwidth 10000$/i], answerText: 'auto-cost reference-bandwidth 10000（単位 Mbps）',
        explain: '既定のままだと 100M 以上はすべてコスト 1 になり、10G 回線と 100M 回線が同コストで ECMP されてしまいます。<b>参照帯域は全ルータで同じ値に揃える</b>こと（揃っていないと非対称経路の原因）。' },
    ],
    debrief: `<h3>エリア設計のポイント</h3><ul><li>エリア境界 = 集約境界になるようにアドレスを払い出す（アドレス設計と経路設計はセット）。</li><li>拠点が多いエリアは stub / totally stubby で LSA を減らすことも検討。</li><li>Null0 経路・集約による「個別断の不可視化」を理解したうえで監視を設計する。</li></ul><p>練習: <a href="#/drill/summary">経路集約ドリル</a></p>`,
  };

  NW.addLabs([staticLab, adLab, mtuLab, passiveLab, areaDesign]);
})();
