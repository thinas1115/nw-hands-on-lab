// Lv3 の障害対応（Stage 4・6）: eBGP の障害、非対称ルーティングとステートフル FW、障害報告書
(function () {

  // ================================================================ 1. eBGP の障害（Lv3）
  // 2 本目の ISP。(1) ISP-B のループバックとピアリングするのに ebgp-multihop がない、(2) ISP-B 向けの prefix-list が /25 の打ち間違い
  const bgpSum = (a) => `BGP router identifier 10.255.0.1, local AS number 65010
BGP table version is 812411, main routing table version 812411
Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
192.0.2.1       4        64500 1204417   20511   812411    0    0 3w2d       935112
198.51.100.1    4        64510 ${a.has('mh') ? '     46      38   812411    0    0 00:00:41     931877' : '      0       0        1    0    0 never    Idle'}`;
  const bgpLab = {
    id: 'bgp-second-isp-no-advert', stage: 4, level: 3, type: 'trouble', time: '35分',
    title: '2 本目の ISP に自社のアドレスが広告されない',
    skills: ['eBGP', '経路広告', 'prefix-list', '段階的な切り分け'],
    scenario: `
      <p>インターネット回線を 2 本にするため、ISP-B（AS64510）との eBGP を設定しました。ISP-B の指定で、<b>ISP-B のループバック 198.51.100.1 とピアリング</b>します（198.51.100.1 へは接続用リンクの対向 198.51.100.254 経由のスタティックルート）。自社の 203.0.113.0/24 を両方の ISP に広告し、ISP-A（AS64500）からはすでに広告できています。</p>
      <p>設定から 1 時間たっても、ISP-B の Looking Glass（ISP-B が公開している経路確認サイト）に 203.0.113.0/24 が出てきません。EDGE-RT01 と Looking Glass（LG-ISPB）を使えます。</p>
      <div class="card" style="background:#f8fafc"><b>ISP-B からの接続条件（抜粋）</b><ul>
        <li>お客様側 AS65010、ピアは当社ループバック 198.51.100.1、お客様側は Loopback0（10.255.0.1）から接続</li>
        <li>受け付けるのはお客様に割り当てた 203.0.113.0/24 のみ。お客様から 100 経路を超えて受信した場合はセッションを切断</li></ul></div>`,
    topology: `
   ISP-A (AS64500) 192.0.2.1              ISP-B (AS64510) Lo 198.51.100.1
          │ Gi0/0/0                               │ 198.51.100.254
   [EDGE-RT01] AS65010  Lo0 10.255.0.1 ── Gi0/0/1 198.51.100.253/30
          │ 社内（203.0.113.0/24）`,
    cli: {
      devices: {
        'EDGE-RT01': {
          suggest: ['show ip bgp summary', 'show running-config | section router bgp', 'show ip bgp neighbors 198.51.100.1 | include state|TTL|External', 'show ip bgp 203.0.113.0', 'show ip bgp neighbors 198.51.100.1 advertised-routes', 'show ip prefix-list', 'show route-map TO-ISPB', 'show ip route 198.51.100.1', 'show logging | include BGP'],
          outputs: {
            'show ip bgp summary': a => bgpSum(a),
            'show running-config | section router bgp': a => `router bgp 65010
 bgp router-id 10.255.0.1
 bgp log-neighbor-changes
 network 203.0.113.0 mask 255.255.255.0
 neighbor 192.0.2.1 remote-as 64500
 neighbor 192.0.2.1 route-map ISP-A-IN in
 neighbor 192.0.2.1 route-map TO-ISPA out
 neighbor 198.51.100.1 remote-as 64510${a.has('mh') ? '\n neighbor 198.51.100.1 ebgp-multihop 2' : ''}
 neighbor 198.51.100.1 update-source Loopback0
 neighbor 198.51.100.1 route-map ISP-B-IN in
 neighbor 198.51.100.1 route-map TO-ISPB out`,
            'show ip bgp neighbors 198.51.100.1 | include state|TTL|External': a => a.has('mh') ? `  BGP state = Established, up for 00:00:41
  External BGP neighbor may be up to 2 hops away.
  Minimum incoming TTL 0, Outgoing TTL 2` : `  BGP state = Idle
  External BGP neighbor not directly connected.
  Minimum incoming TTL 0, Outgoing TTL 1`,
            'show ip route 198.51.100.1': `Routing entry for 198.51.100.1/32
  Known via "static", distance 1, metric 0
  * 198.51.100.254`,
            'ping 198.51.100.1 source Loopback0': `Sending 5, 100-byte ICMP Echos to 198.51.100.1, timeout is 2 seconds:
Packet sent with a source address of 10.255.0.1
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 2/2/3 ms`,
            'show ip bgp 203.0.113.0': a => `BGP routing table entry for 203.0.113.0/24, version 3
Paths: (1 available, best #1, table default)
  Advertised to update-groups:
     1${a.has('mh') && a.has('pl') ? '          2' : ''}
  Local
    0.0.0.0 from 0.0.0.0 (10.255.0.1)
      Origin IGP, metric 0, localpref 100, weight 32768, valid, sourced, local, best`,
            'show ip bgp neighbors 198.51.100.1 advertised-routes': a => !a.has('mh') ? '% No such neighbor or address family（セッションが確立していません）' : a.has('pl') ? `   Network          Next Hop            Metric LocPrf Weight Path
*> 203.0.113.0      0.0.0.0                  0         32768 i

Total number of prefixes 1` : `
Total number of prefixes 0`,
            'show ip bgp neighbors 192.0.2.1 advertised-routes': `   Network          Next Hop            Metric LocPrf Weight Path
*> 203.0.113.0      0.0.0.0                  0         32768 i

Total number of prefixes 1`,
            'show ip prefix-list': a => `ip prefix-list OWN-TO-ISPA: 1 entries
   seq 5 permit 203.0.113.0/24 (hit count: 2, refcount: 1)
ip prefix-list OWN-TO-ISPB: ${a.has('pl') ? 2 : 1} entries
   seq 5 permit 203.0.113.0/25 (hit count: ${a.has('mh') ? 1 : 0}, refcount: 1)${a.has('pl') ? '\n   seq 10 permit 203.0.113.0/24 (hit count: 1, refcount: 1)' : ''}`,
            'show route-map TO-ISPB': `route-map TO-ISPB, permit, sequence 10
  Match clauses:
    ip address prefix-lists: OWN-TO-ISPB
  Set clauses:
  Policy routing matches: 0 packets, 0 bytes`,
            'show route-map TO-ISPA': `route-map TO-ISPA, permit, sequence 10
  Match clauses:
    ip address prefix-lists: OWN-TO-ISPA
  Set clauses:`,
            'show logging | include BGP': a => `*Dec 12 09:31:02: %SYS-5-CONFIG_I: Configured from console by sato on vty0
*Dec 12 09:31:05: %BGP-5-ADJCHANGE: neighbor 198.51.100.1 Idle（以後、状態の変化なし）${a.has('mh') ? '\n*Dec 12 10:44:18: %BGP-5-ADJCHANGE: neighbor 198.51.100.1 Up' : ''}`,
          },
        },
        'LG-ISPB': {
          type: 'linux', prompt: 'lg.isp-b.example', label: 'LG-ISPB（ISP-B の Looking Glass）',
          suggest: ['show bgp 203.0.113.0/24', 'show bgp neighbor 10.255.0.1'],
          outputs: {
            'show bgp 203.0.113.0/24': a => a.has('mh') && a.has('pl') ? `BGP routing table entry for 203.0.113.0/24
  65010
    10.255.0.1 from 10.255.0.1 (10.255.0.1)
      Origin IGP, valid, external, best
  64500 65010
    （ISP-A 経由の経路）` : `BGP routing table entry for 203.0.113.0/24
  64500 65010
    （ISP-A 経由の経路だけ。AS65010 から直接受け取った経路はない）`,
            'show bgp neighbor 10.255.0.1': a => a.has('mh') ? `BGP neighbor is 10.255.0.1, remote AS 65010, external link
  BGP state = Established
  Prefixes received: ${a.has('pl') ? 1 : 0}  （最大 100）` : `BGP neighbor is 10.255.0.1, remote AS 65010, external link
  BGP state = Active
  Last reset: TCP SYN received with TTL 1, peer not directly connected（TTL が足りずに届いていない）`,
          },
        },
      },
      fixes: [
        { id: 'mh', device: 'EDGE-RT01', all: [/^router bgp 65010 \/ neighbor 198\.51\.100\.1 ebgp-multihop( [2-9]| \d\d+)?$/] },
        { id: 'pl', device: 'EDGE-RT01', all: [/^ip prefix-list own-to-ispb (seq \d+ )?permit 203\.0\.113\.0\/24$/] },
      ],
      traps: [
        { id: 'transit', device: 'EDGE-RT01', match: /^router bgp 65010 \/ no neighbor 198\.51\.100\.1 route-map to-ispb out$/, message: '出力の route-map を外すと、ISP-A から受け取った約 93 万経路まで ISP-B に広告します。ISP-B の上限（100 経路）でセッションが切れ、外さなくても自社が ISP-A と ISP-B の中継（トランジット）になりかねません。' },
      ],
    },
    tasks: [
      { kind: 'locate', title: '1 つ目の原因', q: 'ISP-B とのセッションが確立していない原因の設定・状態がある機器を選び、箇所と内容を書いてください。',
        device: 'EDGE-RT01', where: [/198\.51\.100\.1|neighbor|ネイバー|ピア/i, /multihop|マルチホップ|TTL/i],
        answerText: 'EDGE-RT01 の neighbor 198.51.100.1 に ebgp-multihop がなく、ループバック宛ての eBGP が TTL 1 で送られて届かない',
        hint: 'ping は通っているのに TCP が張れていない。eBGP が送るパケットの TTL に注目。',
        explain: 'eBGP は既定で TTL 1 のパケットを送り、直接つながった相手としかピアリングしません。198.51.100.1 は 198.51.100.254 の先にあるので、TTL 1 では途中で捨てられます。ping は TTL 255 で送るので通り、気付きにくいところです。' },
      { kind: 'fix', title: '1 つ目の修正', q: 'ISP-B とのセッションを確立させ、<code>show ip bgp summary</code> で確認してください。',
        fixes: ['mh'], verify: { cmd: /^show ip bgp summary$/, label: '<code>show ip bgp summary</code>' },
        failMsg: 'ISP-B とのセッションはまだ Idle です。',
        explain: '<pre>router bgp 65010\n neighbor 198.51.100.1 ebgp-multihop 2</pre>ホップ数は必要な分（今回は 2）にします。大きくしすぎると、経路が変わったときに意図しない経路でセッションが張れてしまいます。' },
      { kind: 'locate', title: '2 つ目の原因', q: 'セッションは Established になり、ISP-B から約 93 万経路を受信しています。しかし Looking Glass にはまだ自社の経路が出ません。原因の設定がある機器を選び、箇所と内容を書いてください。',
        device: 'EDGE-RT01', where: [/prefix-list|OWN-TO-ISPB|プレフィックス/i, /\/25|25/],
        answerText: 'EDGE-RT01 の prefix-list OWN-TO-ISPB が 203.0.113.0/25 になっていて、/24 の経路が route-map TO-ISPB で落とされている',
        hint: 'advertised-routes が 0 件。BGP テーブルにはある経路が、出口のどこで止まっているか。',
        explain: 'prefix-list はプレフィックス長まで一致したものだけに当たります（ge / le を付けない場合）。/25 の行は /24 の経路には一致せず、route-map の最後の暗黙の deny で落とされます。ISP-A 向けの OWN-TO-ISPA と見比べると違いが分かります。' },
      { kind: 'fix', title: '2 つ目の修正と最終確認', q: '自社の経路が ISP-B に広告されるよう直し、EDGE-RT01 の advertised-routes と Looking Glass で確認してください。',
        fixes: ['mh', 'pl'], verify: { device: 'LG-ISPB', cmd: /^show bgp 203\.0\.113\.0\/24$/, label: 'LG-ISPB で <code>show bgp 203.0.113.0/24</code>' }, noTrap: ['transit'],
        failMsg: 'まだ advertised-routes が 0 件です。',
        explain: '<pre>ip prefix-list OWN-TO-ISPB seq 10 permit 203.0.113.0/24\nno ip prefix-list OWN-TO-ISPB seq 5 permit 203.0.113.0/25</pre>prefix-list を変えると、IOS は数十秒以内に出力ポリシーを評価し直します（すぐ反映したいときは <code>clear ip bgp 198.51.100.1 soft out</code>）。route-map を外すのは、フルルートを ISP-B に流すことになるので絶対に避けます。' },
      { kind: 'multi', title: '再発防止', q: '今回の設定作業の手順書に足すべき確認をすべて選んでください。',
        options: ['セッション確立後に advertised-routes で、広告する経路が想定どおり（203.0.113.0/24 の 1 件）か確認する', 'ISP 側の Looking Glass で、自社の経路が見えるか確認する', 'ISP-A と ISP-B の prefix-list を同じ内容で並べ、差分がないことをレビューする', '新しいピアには出力の route-map を付けず、まず全経路を広告してから絞る', 'neighbor の設定に maximum-prefix を付け、ISP-B から受け取る経路数の上限を決める'],
        answer: [0, 1, 2, 4],
        explain: '「セッションが Established になった」で終わらず、何を送って、相手で何が見えているかまで確かめます。maximum-prefix は今回の原因ではありませんが、受信側の安全策として新しいピアには入れておきます（ISP-B も同じ考えでお客様からの経路数を制限しています）。route-map なしで全経路を広告するのは、トランジットになる重大な事故の原因です。' },
    ],
  };

  // ================================================================ 2. 非対称ルーティングとステートフル FW（Lv3）
  // 昨夜の FW-A 保守で SRV-RT に入れた一時的なスタティックルート（10.1.20.0/24 → FW-B）が残り、戻りだけ FW-B を通る
  const asymLab = {
    id: 'fw-asymmetric-return', stage: 6, level: 3, type: 'trouble', time: '35分',
    title: '営業フロアからだけ、DC の業務システムにつながらない',
    skills: ['ステートフル FW', '非対称ルーティング', '経路の確認', '変更履歴'],
    scenario: `
      <p>今朝から「営業フロア（VLAN 20、10.1.20.0/24）から業務システム（10.50.0.10、HTTPS）の画面が開かない」と申告が来ています。総務フロア（VLAN 10）からは正常に使えます。</p>
      <p>DC の入口には FW-A と FW-B があり、それぞれ独立して動いています（セッション情報の同期はしていません）。設計では、社内と DC 間の通信は<b>行きも帰りも FW-A</b> を通り、FW-B は FW-A の保守時の迂回用です。</p>
      <p>PC-20（営業フロアの PC）、CORE-SW01、FW-A、FW-B、SRV-RT（DC 側のルータ）にログインできます。</p>`,
    topology: `
                          ┌── 10.0.255.1 [FW-A] 10.50.255.1 ──┐
   [PC-20] ── [CORE-SW01]                                    [SRV-RT] ── [業務システム 10.50.0.10]
                          └── 10.0.255.5 [FW-B] 10.50.255.2 ──┘`,
    cli: {
      devices: {
        'PC-20': {
          type: 'pc', label: 'PC-20（営業 10.1.20.33）',
          suggest: ['curl -kI https://10.50.0.10', 'tracert -d 10.50.0.10', 'ping 10.50.0.10'],
          outputs: {
            'curl -kI https://10.50.0.10': a => a.has('rt') ? 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html' : 'curl: (28) Failed to connect to 10.50.0.10 port 443 after 21034 ms: Timed out',
            'tracert -d 10.50.0.10': a => `Tracing route to 10.50.0.10 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  10.1.20.1
  2     1 ms     1 ms     1 ms  10.0.255.1
  3     ${a.has('rt') ? '1 ms     1 ms     1 ms  10.50.255.3\n  4     2 ms     1 ms     1 ms  10.50.0.10' : '*        *        *     Request timed out.\n  4     *        *        *     Request timed out.'}`,
            'ping 10.50.0.10': a => a.has('rt') ? 'Reply from 10.50.0.10: bytes=32 time=2ms TTL=61\n\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),' : 'Request timed out.\nRequest timed out.\n\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),',
          },
        },
        'CORE-SW01': {
          suggest: ['show ip route 10.50.0.10', 'show ip ospf neighbor'],
          outputs: {
            'show ip route 10.50.0.10': `Routing entry for 10.50.0.0/16
  Known via "ospf 1", distance 110, metric 20, type extern 2
  * 10.0.255.1, from 10.255.0.11, via Vlan900   （FW-A）`,
            'show ip ospf neighbor': `Neighbor ID     Pri   State           Dead Time   Address         Interface
10.255.0.11       1   FULL/DR         00:00:35    10.0.255.1      Vlan900   （FW-A）
10.255.0.12       1   FULL/DROTHER    00:00:31    10.0.255.5      Vlan904   （FW-B）`,
          },
        },
        'FW-A': {
          suggest: ['show conn address 10.1.20.33', 'show conn address 10.1.10.15', 'show logging | include 10.1.20.33', 'show route 10.1.20.0'],
          outputs: {
            'show conn address 10.1.20.33': a => a.has('rt') ? 'TCP inside 10.1.20.33:51544 dmz 10.50.0.10:443, idle 0:00:01, bytes 8312, flags UIO' : 'TCP inside 10.1.20.33:51234 dmz 10.50.0.10:443, idle 0:00:12, bytes 0, flags saA\n（SYN は通したが、SYN-ACK が返ってきていない）',
            'show conn address 10.1.10.15': 'TCP inside 10.1.10.15:60112 dmz 10.50.0.10:443, idle 0:00:00, bytes 24117, flags UIO',
            'show logging | include 10.1.20.33': `%ASA-6-302013: Built inbound TCP connection 88412 for inside:10.1.20.33/51234 to dmz:10.50.0.10/443
%ASA-6-302014: Teardown TCP connection 88412 for inside:10.1.20.33/51234 to dmz:10.50.0.10/443 duration 0:00:30 bytes 0 SYN Timeout`,
            'show route 10.1.20.0': 'O E2    10.1.0.0 255.255.0.0 [110/20] via 10.0.255.2, inside',
          },
        },
        'FW-B': {
          suggest: ['show conn address 10.1.20.33', 'show logging | include 106015', 'show running-config | include state-bypass'],
          outputs: {
            'show conn address 10.1.20.33': '（該当するセッションなし）',
            'show logging | include 106015': a => `%ASA-6-106015: Deny TCP (no connection) from 10.50.0.10/443 to 10.1.20.33/51234 flags SYN ACK on interface dmz
%ASA-6-106015: Deny TCP (no connection) from 10.50.0.10/443 to 10.1.20.41/50877 flags SYN ACK on interface dmz
%ASA-6-106015: Deny TCP (no connection) from 10.50.0.10/443 to 10.1.20.18/49302 flags SYN ACK on interface dmz${a.has('rt') ? '\n（10:52 以降、新しいログは出ていない）' : '\n（07:40 から 1 分あたり数百件）'}`,
            'show running-config | include state-bypass': '',
          },
        },
        'SRV-RT': {
          suggest: ['show ip route 10.1.20.33', 'show ip route 10.1.10.15', 'show running-config | include ip route', 'show archive log config all'],
          outputs: {
            'show ip route 10.1.20.33': a => a.has('rt') ? `Routing entry for 10.0.0.0/8
  Known via "static", distance 1, metric 0
  * 10.50.255.1   （FW-A）` : `Routing entry for 10.1.20.0/24
  Known via "static", distance 1, metric 0
  * 10.50.255.2   （FW-B）`,
            'show ip route 10.1.10.15': `Routing entry for 10.0.0.0/8
  Known via "static", distance 1, metric 0
  * 10.50.255.1   （FW-A）`,
            'show running-config | include ip route': a => `ip route 10.0.0.0 255.0.0.0 10.50.255.1
ip route 10.0.0.0 255.0.0.0 10.50.255.2 250${a.has('rt') ? '' : '\nip route 10.1.20.0 255.255.255.0 10.50.255.2'}`,
            'show archive log config all': `idx   sess           user@line      Logged command
  41    18       tanaka@vty0     |ip route 10.1.10.0 255.255.255.0 10.50.255.2
  42    18       tanaka@vty0     |ip route 10.1.20.0 255.255.255.0 10.50.255.2
  43    19       tanaka@vty0     |no ip route 10.1.10.0 255.255.255.0 10.50.255.2
（12/11 23:05 セッション 18: CHG-0388「FW-A の OS 更新に伴う一時迂回」。23:58 セッション 19: 迂回の解除）`,
          },
        },
      },
      fixes: [{ id: 'rt', device: 'SRV-RT', all: [/^no ip route 10\.1\.20\.0 255\.255\.255\.0 10\.50\.255\.2$/] }],
      traps: [
        { id: 'bypass', device: 'FW-B', match: /state-bypass|advanced-options|no inspect|same-security/, message: 'FW-B のステートフル検査を外すと、戻りの通信は通るようになりますが、FW-B は SYN-ACK などを検査せずに通すことになります。経路の非対称は残ったままです。' },
        { id: 'fwa', device: 'SRV-RT', match: /^ip route 10\.1\.20\.0 255\.255\.255\.0 10\.50\.255\.1$/, message: '10.1.20.0/24 だけ FW-A 向けを足すと今は通りますが、設計にない経路が残り、次の保守で同じことが起きます。一時迂回の残りを消すのが元の状態です。' },
      ],
    },
    tasks: [
      { kind: 'table', title: '行きと帰りの経路', q: '各機器の経路を調べ、PC-20 と業務システムの間の通信が、行きと帰りでどちらの FW を通っているかを記入してください（<code>FW-A</code> / <code>FW-B</code>）。',
        rowHead: '通信', cols: [{ key: 'fw', label: '通る FW', placeholder: 'FW-A / FW-B' }],
        rows: [{ label: '行き（PC-20 → 10.50.0.10）' }, { label: '帰り（10.50.0.10 → PC-20）' }, { label: '比較: 帰り（10.50.0.10 → 総務の 10.1.10.15）' }],
        check: rows => {
          const want = ['FW-A', 'FW-B', 'FW-A']; const errors = {};
          rows.forEach((r, k) => { if (r.fw.replace(/\s/g, '').toUpperCase() !== want[k]) errors[k] = k === 0 ? 'CORE-SW01 の経路と tracert を見る' : 'SRV-RT の経路を、宛先のアドレスで引く'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '行き FW-A / 帰り FW-B / 総務の帰り FW-A',
        explain: '行きは CORE-SW01 の OSPF で FW-A へ、帰りは SRV-RT のスタティックルートで決まります。SRV-RT には 10.1.20.0/24 だけ FW-B 向けの経路があり、最長一致で 10.0.0.0/8（FW-A 向け）より優先されています。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、箇所と内容を書いてください。',
        device: 'SRV-RT', where: [/10\.1\.20\.0|ip route|スタティック|static/i, /(FW-B|10\.50\.255\.2|残|一時|迂回|CHG)/i],
        answerText: 'SRV-RT に、昨夜の FW-A 保守（CHG-0388）で入れた一時迂回のスタティックルート ip route 10.1.20.0 255.255.255.0 10.50.255.2 が消し忘れで残っている',
        hint: 'SRV-RT の変更履歴で、昨夜入れた行と消した行を比べる。',
        explain: '昨夜の作業では 10.1.10.0/24 と 10.1.20.0/24 の 2 行を入れ、解除では 10.1.10.0/24 の 1 行しか消していません。そのため営業フロア宛ての戻りだけが FW-B を通ります。FW-B は SYN を見ていないので、戻ってきた SYN-ACK を「セッションのない通信」として捨てます（106015 のログ）。' },
      { kind: 'fix', title: '修正と確認', q: '設計どおり行きも帰りも FW-A を通るように直し、PC-20 で業務システムにつながることを確認してください。',
        fixes: ['rt'], verify: { device: 'PC-20', cmd: /^curl -ki https:\/\/10\.50\.0\.10$/, label: 'PC-20 で <code>curl -kI https://10.50.0.10</code>' }, save: 'SRV-RT', noTrap: ['bypass', 'fwa'],
        failMsg: 'まだ戻りが FW-B を通っています。SRV-RT の経路を確かめてください。',
        explain: '<pre>no ip route 10.1.20.0 255.255.255.0 10.50.255.2\nend\nwrite memory</pre>消すと 10.0.0.0/8 → FW-A の経路が使われ、行きと帰りがそろいます。FW-B のステートフル検査を外して通すのは、原因を残したまま FW の役割をなくす対処です。' },
      { kind: 'multi', title: '恒久対策', q: '同じことを起こさないための対策として、適切なものをすべて選んでください。',
        options: ['一時迂回の作業手順書に「入れた行と同じ数だけ消したか」を、変更履歴（archive log）で確認する手順を入れる', '一時迂回の解除後の事後確認に、各フロアの代表端末から業務システムへの接続確認を入れる', 'FW-B の TCP の状態検査を常に無効にしておく', 'FW-A と FW-B をセッション同期するクラスタ構成にする、または迂回時は経路を切り替える単位を 10.0.0.0/8 にまとめるよう設計を見直す', '監視で FW の 106015（no connection）ログが急に増えたらアラートを出す'],
        answer: [0, 1, 3, 4],
        explain: 'ステートフル FW を 2 台独立で置く構成では、行きと帰りが同じ FW を通ることを経路で守る必要があります。作業の確認（入れた行と消した行の突き合わせ、フロアごとの事後確認）、設計（同期するクラスタ、または切り替えを 1 行で済む単位に）、監視（no connection の急増）の 3 方向で対策します。状態検査を無効にするのは FW を置く意味をなくします。' },
    ],
  };

  // ================================================================ 3. 障害報告書（Lv3）
  const reportLab = {
    id: 'ops-incident-report', stage: 6, level: 3, type: 'ops', time: '40分',
    title: '朝の Web 会議の音声途切れ — 障害報告書を書く',
    skills: ['障害報告書', '時系列の整理', '暫定対策と恒久対策', '変更履歴の確認'],
    scenario: `
      <p>今朝、本社から拠点への Web 会議で「音声が途切れる、映像が止まる」という申告が相次ぎ、9:25 に復旧しました。対応は当番がチャットで記録しています。あなたは、今日中に部長と情報システム部門に出す<b>障害報告書</b>を書く担当です。</p>
      <p>WAN-RT01（本社の WAN ルータ）、監視サーバ MON01、ヘルプデスクのチケット（HELPDESK）、当番のチャット記録（CHAT）を見られます。</p>`,
    topology: `
   [本社 LAN] ── [WAN-RT01] Gi0/0/0 ──（WAN 回線 100Mbps）── 拠点（6 か所）`,
    cli: {
      devices: {
        'WAN-RT01': {
          suggest: ['show archive log config all', 'show policy-map interface Gi0/0/0 output class VOICE', 'show running-config | section policy-map', 'show logging | include CONFIG|QOS'],
          outputs: {
            'show archive log config all': `idx   sess           user@line      Logged command
  77    31       suzuki@vty0     |policy-map WAN-OUT
  78    31       suzuki@vty0     | class VOICE
  79    31       suzuki@vty0     |  no priority percent 20
  80    31       suzuki@vty0     |  bandwidth percent 5
  81    31       suzuki@vty0     | class VIDEO
  82    31       suzuki@vty0     |  bandwidth percent 25
（12/11 22:10 セッション 31: CHG-0412「拠点向け QoS の帯域配分見直し（VIDEO を 15→25%）」）`,
            'show running-config | section policy-map': `policy-map WAN-OUT
 class VOICE
  bandwidth percent 5
 class VIDEO
  bandwidth percent 25
 class class-default
  fair-queue
policy-map WAN-SHAPE
 class class-default
  shape average 100000000
  service-policy WAN-OUT`,
            'show policy-map interface Gi0/0/0 output class VOICE': `  Service-policy output: WAN-SHAPE
    Service-policy : WAN-OUT
      Class-map: VOICE (match-any)
        1823311 packets, 384118422 bytes
        30 second offered rate 9812000 bps, drop rate 4211000 bps
        Match: dscp ef (46)
        Queueing
        queue limit 64 packets
        (queue depth/total drops/no-buffer drops) 64/218871/0
        bandwidth 5% (5000 kbps)
（9:20 に CHG-0412 を切り戻す前の、9:15 時点の出力）`,
            'show logging | include CONFIG|QOS': `*Dec 11 22:10:41: %SYS-5-CONFIG_I: Configured from console by suzuki on vty0 (10.99.0.31)
*Dec 12 09:20:12: %SYS-5-CONFIG_I: Configured from console by yamada on vty0 (10.99.0.40)
*Dec 12 09:20:12: %PARSER-5-CFGLOG_LOGGEDCMD: User:yamada  logged command:configure replace flash:WAN-RT01-20261211-2200.cfg（CHG-0412 の作業前に取得した設定に戻す）`,
          },
        },
        'MON01': {
          type: 'linux', prompt: 'noc@mon01:~',
          suggest: ['show-alerts --since 08:00', 'show-graph wan-rt01 gi0/0/0 out --from 08:30 --to 09:40'],
          outputs: {
            'show-alerts --since 08:00': `TIME      SEV       HOST       MESSAGE
08:47:10  WARNING   WAN-RT01   Gi0/0/0 output utilization 95% (5min avg)
08:49:30  WARNING   WAN-RT01   QoS class VOICE drops > 1000/5min
09:27:00  CLEAR     WAN-RT01   Gi0/0/0 output utilization 61% (5min avg)`,
            'show-graph wan-rt01 gi0/0/0 out --from 08:30 --to 09:40': `TIME   OUT(Mbps)  VOICE drops(5min)
08:30     42            0
08:35     71            0
08:40     93        1,204
08:45     98        9,877
08:50     99       14,212
09:00     99       16,031
09:10     98       15,560
09:20     97       11,002
09:25     88            0
09:30     84            0
（08:40 に初めて VOICE のドロップが出ている。業務開始で Web 会議が増える時間帯）`,
          },
        },
        'HELPDESK': {
          type: 'linux', prompt: 'helpdesk', label: 'HELPDESK（チケット）',
          suggest: ['list --today'],
          outputs: {
            'list --today': `ID      TIME   FROM            SUMMARY
HD-8812 08:52  大阪拠点 営業    Web 会議の音声が途切れる
HD-8813 08:55  本社 人事        拠点との会議で映像が止まる
HD-8814 08:58  福岡拠点 総務    電話（IP 電話）の声が聞こえにくい
...（9:20 までに同様の申告 23 件。6 拠点すべてから）`,
          },
        },
        'CHAT': {
          type: 'linux', prompt: 'chat', label: 'CHAT（当番の記録）',
          suggest: ['show #noc --today'],
          outputs: {
            'show #noc --today': `08:47 監視当番: WAN-RT01 の WAN 利用率 95% のアラート。業務開始時間なので様子見
08:53 監視当番: ヘルプデスクから Web 会議の申告。WAN の混雑と関係ありそう、当番 SE に電話
09:02 当番 SE 山田: 確認開始
09:15 当番 SE 山田: VOICE クラスでドロップ多数。昨夜の CHG-0412 で VOICE の priority が bandwidth 5% になっている。これが原因
09:18 山田: 作業者の鈴木さんに電話、切り戻しの了承をもらった
09:20 山田: configure replace で CHG-0412 の作業前の設定に戻した
09:25 山田: VOICE のドロップ 0、ヘルプデスク経由で大阪・福岡に確認、改善した
09:30 山田: 復旧と判断。報告書は午後に作成`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: '時系列', q: '各記録から時刻を拾い、時系列を記入してください（HH:MM で書く）。',
        rowHead: '出来事', cols: [{ key: 't', label: '時刻', placeholder: '例: 10:05' }],
        rows: [{ label: '原因となった変更（CHG-0412）の作業（12/11）' }, { label: '影響の始まり（最初に VOICE のドロップが出た）' }, { label: '最初の検知（監視アラート）' }, { label: '原因の特定' }, { label: '暫定対策（切り戻し）' }, { label: '復旧の確認' }],
        check: rows => {
          const want = ['22:10', '08:40', '08:47', '09:15', '09:20', '09:25']; const errors = {};
          const n = v => v.trim().replace(/^(\d):/, '0$1:').replace('：', ':');
          rows.forEach((r, k) => { if (n(r.t) !== want[k]) errors[k] = 'その出来事が記録されている元のログを見る'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '22:10 / 08:40 / 08:47 / 09:15 / 09:20 / 09:25',
        explain: '影響の始まりは「最初に申告があった時刻（08:52）」ではなく、データで影響が出始めた時刻（08:40）です。利用者が気付いて申告するまでには遅れがあります。報告書では、影響時間を 08:40〜09:25（45 分）と書けます。' },
      { kind: 'locate', title: '直接の原因', q: '直接の原因になった設定がある機器を選び、箇所と内容を書いてください。',
        device: 'WAN-RT01', where: [/VOICE|音声/i, /priority|bandwidth|帯域|優先|5\s*%|5%/i],
        answerText: 'WAN-RT01 の policy-map WAN-OUT の class VOICE で、priority percent 20（優先キュー）が消え bandwidth percent 5 になっていた。朝の混雑で音声が 5Mbps に絞られ、キューがあふれて捨てられた',
        explain: 'CHG-0412 の目的は VIDEO の帯域を 15→25% に増やすことでしたが、作業の中で VOICE の priority を bandwidth 5% に置き換えています。priority は遅延の少ない専用キューで、bandwidth は「混んだときに最低これだけ」という配分です。夜間は混んでいないので、作業直後の確認では影響が出ませんでした。' },
      { kind: 'table', title: '対策の分類', q: '次の対策を、暫定対策・恒久対策のどちらかに分けてください（<code>暫定</code> / <code>恒久</code>）。',
        rowHead: '対策', cols: [{ key: 'k', label: '分類', placeholder: '暫定 / 恒久' }],
        rows: [{ label: 'configure replace で CHG-0412 の作業前の設定に戻した' }, { label: 'QoS 変更の作業手順書に、変更前後の policy-map の差分を全クラス分確認する手順を入れる' }, { label: '監視に「VOICE クラスのドロップ数」のアラートを追加する（今回は 08:49 に出ていたが、利用率アラートの陰で見落とした）→ 重要度を Critical に上げる' }, { label: 'VIDEO の帯域を増やす変更（CHG-0412 の本来の目的）を、VOICE を変えない形で作り直して再実施する' }],
        check: rows => {
          const want = ['暫定', '恒久', '恒久', '恒久']; const errors = {};
          rows.forEach((r, k) => { if (r.k.trim() !== want[k]) errors[k] = k === 0 ? '影響を止めるための対処か、原因が再び起きないようにする対処か' : '同じ原因で再発しないようにするものか'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '暫定 / 恒久 / 恒久 / 恒久',
        explain: '暫定対策は「今の影響を止める」、恒久対策は「同じ原因で再発しない」ための対策です。切り戻しで影響は止まりましたが、VIDEO の帯域を増やしたいという元の要件は残っているので、作り直して再実施するまでが対策に入ります。' },
      { kind: 'design', title: '障害報告書', q: '障害報告書を書いてください（部長が読んで状況と今後の対応が分かるように）。',
        placeholder: '概要 / 影響 / 時系列 / 原因 / 暫定対策 / 恒久対策',
        points: [
          { label: '影響（08:40〜09:25 の 45 分、6 拠点との Web 会議・IP 電話、申告 23 件）', kw: /(08:40|8:40)[\s\S]*(09:25|9:25)|45\s*分/ },
          { label: '時系列（変更作業 → 影響開始 → 検知 → 特定 → 切り戻し → 復旧）', kw: /(22:10)[\s\S]*(08:47|8:47|09:15|9:15)/ },
          { label: '直接の原因（CHG-0412 で VOICE の priority が bandwidth 5% に変わった）', kw: /(CHG-0412|VOICE|音声)[\s\S]*(priority|bandwidth|優先|5\s*%)/i },
          { label: 'なぜ作業時に気付けなかったか（夜間は混雑しない、事後確認が VIDEO だけ）', kw: /(夜間|混雑|混んで|事後確認|確認していな|気付け)/ },
          { label: '暫定対策（09:20 configure replace で作業前の設定に戻した）', kw: /(切り戻|configure replace|戻し)/ },
          { label: '恒久対策（担当・期限つき: 手順書に全クラスの差分確認、監視の重要度見直し、VIDEO 変更の再実施）', kw: /(恒久|再発防止)[\s\S]*(手順|監視|差分|レビュー)/ },
        ],
        model: `<pre>件名: 【障害報告】12/12 本社・拠点間の Web 会議・IP 電話の品質低下

1. 概要
   12/12 08:40〜09:25（45 分）、本社と 6 拠点の間の Web 会議・IP 電話で音声の途切れ、映像の停止が発生しました。
   前夜の QoS 設定変更（CHG-0412）の誤りが原因で、09:20 に変更前の設定に戻して復旧しています。

2. 影響
   対象: 本社 ⇔ 全 6 拠点の音声・映像通信（データ通信は遅延のみ）
   申告: ヘルプデスク 23 件（HD-8812 ほか）

3. 時系列
   12/11 22:10 CHG-0412 実施（WAN-RT01 の QoS 帯域配分の変更）
   12/12 08:40 WAN 回線の利用率が 93% に上がり、VOICE のドロップが発生（影響開始）
         08:47 監視アラート（WAN 利用率 95%）。業務開始の混雑と判断し様子見
         08:52 ヘルプデスクに最初の申告。08:53 当番 SE に連絡
         09:15 原因特定（VOICE クラスのドロップ、CHG-0412 の設定誤り）
         09:20 作業者の了承を得て、CHG-0412 の作業前の設定に戻す（暫定対策）
         09:25 VOICE のドロップ 0、大阪・福岡拠点で改善を確認（復旧）

4. 原因
   直接原因: CHG-0412 で VIDEO の帯域を増やす際、VOICE クラスの priority（優先キュー 20%）を
             bandwidth 5% に置き換えた。朝の混雑で音声が 5Mbps に絞られ、捨てられた。
   作業で気付けなかった理由: 作業は夜間で回線が混雑しておらず、事後確認は VIDEO クラスの設定値だけだった。
   検知が遅れた理由: 08:49 に VOICE ドロップのアラートが出ていたが、重要度が Warning で利用率アラートと区別されなかった。

5. 暫定対策（実施済み）
   09:20 configure replace で CHG-0412 の作業前の設定に戻した。

6. 恒久対策
   (1) QoS 変更の手順書に、変更前後の policy-map 全クラスの差分確認を追加（ネットワーク課 鈴木、12/19 まで）
   (2) VOICE クラスのドロップのアラートを Critical に変更（運用課 佐藤、12/16 まで）
   (3) VIDEO の帯域見直しを、VOICE を変えない形で再設計し、レビューのうえ再実施（ネットワーク課 鈴木、12/26 まで）
   (4) 他拠点の WAN ルータに同様の設定変更がないか確認（ネットワーク課 山田、12/15 まで）</pre>` },
    ],
  };

  NW.addLabs([bgpLab, asymLab, reportLab]);
})();
