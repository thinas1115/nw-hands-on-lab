// 拡充課題: ルーティング（Stage 3）、BGP / WAN（Stage 4）
(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- tracert で切り分け（Lv1）
  const tracert = {
    id: 'pc-traceroute-isolate', stage: 3, level: 1, type: 'trouble', time: '15分',
    title: '拠点から新しいファイルサーバにだけ届かない（tracert で切り分け）',
    skills: ['tracert / traceroute', 'スタティックルート', '切り分け'],
    scenario: `
      <p>データセンターに新しいファイルサーバ FS-NEW（<code>10.200.5.10</code>）を立てました。本社からは使えますが、<b>大阪拠点からだけ</b>つながらないと連絡がありました。既存のサーバ（<code>10.200.1.0/24</code>）は大阪からも使えています。</p>
      <p>大阪拠点の PC-OSK と拠点ルータ BR-RT01 にログインできます。拠点ルータの経路はスタティックで管理しており、DC 宛ての次ホップは WAN 側の <code>10.0.0.2</code>（DC ルータ）です。</p>`,
    topology: `
   [PC-OSK 10.50.1.21] ── [BR-RT01] Gi0/0 10.0.0.1/30 ── WAN ── 10.0.0.2 [DC-RT01] ── 10.200.1.0/24 (既存サーバ)
                         Gi0/1 10.50.1.1/24                               └── 10.200.5.0/24 (新設 FS-NEW)`,
    cli: {
      devices: {
        'PC-OSK': {
          type: 'pc', label: 'PC-OSK',
          outputs: {
            'tracert 10.200.5.10': a => a.has('rt') ? `
Tracing route to 10.200.5.10 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  10.50.1.1
  2     9 ms     9 ms     9 ms  10.0.0.2
  3     9 ms     9 ms     9 ms  10.200.5.10

Trace complete.` : `
Tracing route to 10.200.5.10 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  10.50.1.1
  2  10.50.1.1  reports: Destination net unreachable.

Trace complete.`,
            'tracert 10.200.1.20': `
Tracing route to 10.200.1.20 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  10.50.1.1
  2     9 ms     9 ms     9 ms  10.0.0.2
  3     9 ms     9 ms    10 ms  10.200.1.20

Trace complete.`,
            'ping 10.200.5.10': a => a.has('rt') ? `
Reply from 10.200.5.10: bytes=32 time=9ms TTL=126
Reply from 10.200.5.10: bytes=32 time=9ms TTL=126
Reply from 10.200.5.10: bytes=32 time=9ms TTL=126
Reply from 10.200.5.10: bytes=32 time=9ms TTL=126` : `
Reply from 10.50.1.1: Destination net unreachable.
Reply from 10.50.1.1: Destination net unreachable.
Reply from 10.50.1.1: Destination net unreachable.
Reply from 10.50.1.1: Destination net unreachable.`,
          },
        },
        'BR-RT01': {
          suggest: ['show ip route 10.200.5.10', 'show ip route static', 'show ip interface brief'],
          outputs: {
            'show ip route 10.200.5.10': a => a.has('rt') ? `Routing entry for 10.200.5.0/24
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 10.0.0.2
      Route metric is 0, traffic share count is 1` : '% Network not in table',
            'show ip route static': a => `S        10.200.1.0/24 [1/0] via 10.0.0.2
S        10.200.2.0/24 [1/0] via 10.0.0.2${a.has('rt') ? '\nS        10.200.5.0/24 [1/0] via 10.0.0.2' : ''}`,
            'show ip interface brief': `Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.0.0.1        YES NVRAM  up                    up
GigabitEthernet0/1     10.50.1.1       YES NVRAM  up                    up`,
          },
        },
      },
      traps: [{ id: 'def', device: 'BR-RT01', match: /^ip route 0\.0\.0\.0 0\.0\.0\.0 /, message: 'デフォルトルートを追加すると、拠点のインターネット宛ても DC へ流れます（拠点はローカルブレイクアウトの設計）。必要な宛先だけを追加します。' }],
      fixes: [{ id: 'rt', device: 'BR-RT01', any: [/^ip route 10\.200\.5\.0 255\.255\.255\.0 10\.0\.0\.2$/] }],
    },
    tasks: [
      { kind: 'locate',
        title: 'どこで止まっているか',
        q: 'PC-OSK で tracert 10.200.5.10 を実行し、BR-RT01 でも調べたうえで、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'BR-RT01',
        where: [/10\.200\.5|経路|ルート|route/i],
        answerText: '拠点ルータ BR-RT01 に 10.200.5.0/24 への経路がなく、tracert が BR-RT01（10.50.1.1）で止まる',
        explain: '1 ホップ目の BR-RT01 が「Destination net unreachable」を返しています。BR-RT01 が経路を持っていないということです。既存サーバへの tracert は DC まで届くので、回線は正常です。' },
      { kind: 'fix', title: '経路の追加', q: 'BR-RT01 に FS-NEW のセグメント（10.200.5.0/24）への経路を追加し、PC-OSK から tracert で届くことを確認してください。設定は保存します。',
        fixes: ['rt'], verify: { device: 'PC-OSK', cmd: /^(tracert|ping) 10\.200\.5\.10$/, label: 'PC-OSK で <code>tracert 10.200.5.10</code>' }, save: 'BR-RT01', noTrap: ['def'],
        explain: '<pre>ip route 10.200.5.0 255.255.255.0 10.0.0.2</pre>サーバセグメントを新設したら、各拠点ルータへの経路追加が漏れないよう、手順書に「全拠点への経路反映」の項目を入れます。拠点数が多いなら動的ルーティングや集約経路（10.200.0.0/16）の採用を検討します。' },
    ],
    debrief: `<h3>tracert の読み方</h3><ul><li>止まったホップの「次」が怪しいとは限らない。「Destination net unreachable」は<b>そのホップ自身</b>が経路を持たないという意味。</li><li><code>* * *</code> が続く場合は、応答を返さない（ICMP 遮断）か、戻りの経路がないことも疑う。</li><li>正常な宛先と比較すると、どこから違うかが分かりやすい。</li></ul>`,
  };

  // ---------------------------------------------------------------- OSPF 参照帯域
  const refbw = {
    id: 'ospf-reference-bandwidth', stage: 3, level: 2, type: 'trouble', time: '25分',
    title: '10G 回線があるのに 1G のバックアップ回線ばかり使われる',
    skills: ['OSPF コスト', 'auto-cost reference-bandwidth', '経路選択'],
    scenario: `
      <p>拠点 A から DC のサーバセグメント（<code>10.200.1.0/24</code>）への通信は、設計上 <b>10G 経路（A-RT01 → DC-CORE01 → DC-CORE02）</b>を使い、1G の直結回線（A-RT01 → DC-CORE02）はバックアップのはずです。ところが監視で「1G 回線の使用率が常に 90%」とアラートが出ています。</p>
      <p>3 台とも OSPF の設定は既定値のままです。A-RT01・DC-CORE01・DC-CORE02 にログインできます。</p>`,
    topology: `
   [A-RT01] Te0/1 ══ 10G ══ Te1/0/1 [DC-CORE01] Te1/0/2 ══ 10G ══ Te1/0/2 [DC-CORE02] Vlan200 10.200.1.0/24
            Gi0/2 ── 1G (バックアップ) ───────────────────────── Gi1/0/48 [DC-CORE02]`,
    cli: {
      vars: { ref: { 'A-RT01': 100, 'DC-CORE01': 100, 'DC-CORE02': 100 } },
      devices: Object.fromEntries(['A-RT01', 'DC-CORE01', 'DC-CORE02'].map(dev => [dev, {
        suggest: dev === 'A-RT01' ? ['show ip route 10.200.1.0', 'show ip ospf interface brief', 'show ip protocols | include Reference|bandwidth'] : ['show ip ospf interface brief', 'show ip protocols | include Reference|bandwidth'],
        outputs: {
          'show ip ospf interface brief': (a, s) => {
            const r = s.vars.ref[dev]; const c = mb => Math.max(1, Math.floor(r / mb));
            const rows = { 'A-RT01': [['Te0/1', '10.255.1.1/30', 10000], ['Gi0/2', '10.255.9.1/30', 1000], ['Gi0/1', '10.60.1.1/24', 1000]], 'DC-CORE01': [['Te1/0/1', '10.255.1.2/30', 10000], ['Te1/0/2', '10.255.2.1/30', 10000]], 'DC-CORE02': [['Te1/0/2', '10.255.2.2/30', 10000], ['Gi1/0/48', '10.255.9.2/30', 1000], ['Vl200', '10.200.1.1/24', 1000]] }[dev];
            return `Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C\n` + rows.map(([i, ip, mb]) => `${i.padEnd(12)} 1     0               ${ip.padEnd(18)} ${String(c(mb)).padEnd(5)} ${i.startsWith('Vl') || i === 'Gi0/1' ? 'DR    0/0' : 'P2P   1/1'}`).join('\n');
          },
          'show ip protocols | include Reference|bandwidth': (a, s) => `  Reference bandwidth unit is ${s.vars.ref[dev]} mbps`,
          ...(dev === 'A-RT01' ? {
            'show ip route 10.200.1.0': (a, s) => {
              const r = s.vars.ref; const c = (d, mb) => Math.max(1, Math.floor(r[d] / mb));
              const via10 = c('A-RT01', 10000) + c('DC-CORE01', 10000) + c('DC-CORE02', 1000);
              const via1 = c('A-RT01', 1000) + c('DC-CORE02', 1000);
              const best = via10 < via1 ? ['10.255.1.2', 'TenGigabitEthernet0/1', via10] : via10 === via1 ? null : ['10.255.9.2', 'GigabitEthernet0/2', via1];
              if (!best) return `Routing entry for 10.200.1.0/24\n  Known via "ospf 1", distance 110, metric ${via10}, type intra area\n  Routing Descriptor Blocks:\n  * 10.255.1.2, via TenGigabitEthernet0/1\n    10.255.9.2, via GigabitEthernet0/2  (ECMP)`;
              return `Routing entry for 10.200.1.0/24\n  Known via "ospf 1", distance 110, metric ${best[2]}, type intra area\n  Last update from ${best[0]} on ${best[1]}\n  Routing Descriptor Blocks:\n  * ${best[0]}, from 10.0.0.3, via ${best[1]}\n      Route metric is ${best[2]}, traffic share count is 1`;
            },
          } : {}),
        },
      }])),
      onConfig(sim, dev, full) {
        const m = full.match(/^ro\S* ospf 1 \/ auto-c\S* ref\S*-b\S* (\d+)$/);
        if (m) { sim.vars.ref[dev] = +m[1]; return '% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.'; }
      },
      fixes: [
        { id: 'a', test: s => s.vars.ref['A-RT01'] >= 10000 },
        { id: 'all', test: s => Object.values(s.vars.ref).every(v => v >= 10000) && new Set(Object.values(s.vars.ref)).size === 1 },
      ],
    },
    tasks: [
      { kind: 'input', title: '現状のコスト', q: '既定の参照帯域（100Mbps）のとき、A-RT01 から 10.200.1.0/24 までの <b>10G 経路</b>のコスト合計は？（A-RT01 Te0/1 + DC-CORE01 Te1/0/2 + DC-CORE02 Vlan200）',
        placeholder: '数値', check: v => +v === 3 ? true : 'コスト = 参照帯域 ÷ IF 帯域。1 未満は 1 に切り上げです。',
        answerText: '3（1+1+1）', explain: '100M ÷ 10G = 0.01 → 1。10G も 1G も同じコスト 1 になり、ホップ数の少ない 1G 直結（1+1=2）が選ばれます。' },
      { kind: 'fix', title: '参照帯域の変更', q: '3 台すべての参照帯域を 100000（100Gbps）に揃え、A-RT01 で経路が Te0/1（10G）経由に変わったことを確認してください。',
        fixes: ['a', 'all'], verify: { device: 'A-RT01', cmd: /^show ip route 10\.200\.1\.0$/, label: 'A-RT01 で <code>show ip route 10.200.1.0</code>' },
        failMsg: '3 台すべてで <code>router ospf 1</code> → <code>auto-cost reference-bandwidth 100000</code> を同じ値で設定します。1 台だけ変えると、機器ごとにコストの基準がずれます。',
        explain: '変更後: 10G = 10、1G = 100（Vlan200 の SVI は既定の帯域が 1G なので 100）。10G 経路 = 10+10+100 = 120、1G 直結 = 100+100 = 200 で 10G 経路が選ばれます。<b>全ルータで同じ値に揃える</b>のが前提で、作業中は一時的に経路が変わるので、作業順と影響を手順書に書いておきます。' },
      { kind: 'choice', title: '別の方法', q: '参照帯域を変えずに、1G 回線だけをバックアップにしたい場合の方法として適切なのは？',
        options: ['A-RT01 Gi0/2 と DC-CORE02 Gi1/0/48 に ip ospf cost 100 を設定する', 'Gi0/2 を passive-interface にする', 'Gi0/2 の bandwidth を 10G にする', '1G 回線の OSPF を停止する'],
        answer: 0, explain: 'IF ごとのコスト指定でも経路を制御できます。ただし将来 25G/100G の回線が増えると再び同じ問題が起きるため、参照帯域は導入時に「最も速いリンクより大きい値」で全体を揃えておくのが基本です。passive にすると隣接が張れずバックアップになりません。' },
    ],
    debrief: `<h3>OSPF コスト設計</h3><ul><li>既定の参照帯域 100Mbps では、100M 以上のリンクがすべてコスト 1 になる。</li><li>導入時に全ルータで <code>auto-cost reference-bandwidth</code> を揃える（例: 100000）。</li><li>特定の回線を意図的にバックアップにするなら、IF コストの明示も併用する。</li></ul>`,
  };

  // ---------------------------------------------------------------- 再配布を route-map で絞る
  const redistExt = (a) => a.has('rm') ? `            Type-5 AS External Link States

Link ID         ADV Router      Age         Seq#       Checksum Tag
172.20.0.0      10.0.0.1        12          0x80000002 0x00A1B3 0` : `            Type-5 AS External Link States

Link ID         ADV Router      Age         Seq#       Checksum Tag
10.0.0.0        10.0.0.1        812         0x80000011 0x003F21 0
172.20.0.0      10.0.0.1        812         0x80000011 0x00B9C4 0
192.168.100.0   10.0.0.1        812         0x80000011 0x0071E0 0`;
  const redist = {
    id: 'redist-route-map', stage: 3, level: 3, type: 'trouble', time: '30分',
    title: '監査指摘: 管理用ネットワークの経路が全拠点に広告されている',
    skills: ['再配布', 'route-map', 'prefix-list', 'OSPF 外部経路'],
    scenario: `
      <p>セキュリティ監査で「拠点ルータのルーティングテーブルに <b>192.168.100.0/24（機器管理用の OOB ネットワーク）</b>が載っており、拠点から到達できる」と指摘されました。</p>
      <p>本社の HQ-RT01 は、取引先ネットワーク <code>172.20.0.0/16</code> へのスタティックルートを OSPF へ再配布して全拠点に広告しています。その設定が <code>redistribute static subnets</code> のまま、他のスタティックルートも一緒に広告していることが分かりました。<b>172.20.0.0/16 だけ</b>を再配布するよう直してください。</p>`,
    topology: `
   [BR-RT01..20] ── OSPF area 0 ── [HQ-RT01] ── 172.20.0.0/16 (取引先, static)
                                       ├── 192.168.100.0/24 (OOB 管理網, static)
                                       └── 10.0.0.0/8 → Null0 (BGP 集約用, static)`,
    cli: {
      devices: {
        'HQ-RT01': {
          suggest: ['show running-config | section router ospf', 'show ip route static', 'show ip ospf database external | include Link ID|^[0-9]', 'show route-map', 'show ip prefix-list'],
          outputs: {
            'show running-config | section router ospf': a => `router ospf 1
 router-id 10.0.0.1
 redistribute static subnets${a.has('rm') ? ' route-map STATIC-TO-OSPF' : ''}
 passive-interface default
 no passive-interface GigabitEthernet0/0
 network 10.0.0.0 0.255.255.255 area 0`,
            'show ip route static': `S        10.0.0.0/8 is directly connected, Null0
S        172.20.0.0/16 [1/0] via 10.9.9.2
S        192.168.100.0/24 [1/0] via 10.9.8.2`,
            'show ip ospf database external | include Link ID|^[0-9]': redistExt,
            'show ip ospf database external': redistExt,
            'show route-map': a => a.has('rm') ? `route-map STATIC-TO-OSPF, permit, sequence 10
  Match clauses:
    ip address prefix-lists: PARTNER
  Set clauses:
  Policy routing matches: 0 packets, 0 bytes` : '',
            'show ip prefix-list': a => a.has('pl') ? 'ip prefix-list PARTNER: 1 entries\n   seq 5 permit 172.20.0.0/16' : '',
          },
        },
        'BR-RT01': {
          suggest: ['show ip route ospf | include E2'],
          outputs: {
            'show ip route ospf | include E2': a => a.has('rm') ? `O E2     172.20.0.0/16 [110/20] via 10.254.0.1, 00:00:09, GigabitEthernet0/0` : `O E2     10.0.0.0/8 [110/20] via 10.254.0.1, 3d02h, GigabitEthernet0/0
O E2     172.20.0.0/16 [110/20] via 10.254.0.1, 3d02h, GigabitEthernet0/0
O E2     192.168.100.0/24 [110/20] via 10.254.0.1, 3d02h, GigabitEthernet0/0`,
          },
        },
      },
      fixes: [
        { id: 'pl', device: 'HQ-RT01', any: [/^ip prefix-list \S+ (seq \d+ )?permit 172\.20\.0\.0\/16$/] },
        { id: 'rm', device: 'HQ-RT01', all: [/^ip prefix-list \S+ (seq \d+ )?permit 172\.20\.0\.0\/16$/, /^route-map \S+( permit)?( 10)? \/ match ip add\S* prefix-list \S+$/, /^ro\S* ospf 1 \/ redis\S* static( subnets)? route-map \S+$/] },
      ],
    },
    tasks: [
      { kind: 'multi', title: '影響の確認', q: '現在、OSPF の外部経路（E2）として全拠点に広告されているものをすべて選んでください。',
        options: ['172.20.0.0/16', '192.168.100.0/24', '10.0.0.0/8（Null0 向け）', '10.200.1.0/24'],
        answer: [0, 1, 2], hint: '<code>show ip ospf database external</code>、BR-RT01 で <code>show ip route ospf | include E2</code>',
        explain: '10.0.0.0/8 → Null0 も広告されています。拠点側では「経路のない 10.x 宛ては HQ へ送られ、HQ の Null0 で捨てられる」ことになり、障害時の切り分けを難しくします。' },
      { kind: 'fix', title: 'route-map で絞る', q: 'prefix-list と route-map を作り、172.20.0.0/16 だけを再配布するよう修正してください。拠点（BR-RT01）で不要な経路が消えたことを確認し、HQ-RT01 の設定を保存します。',
        fixes: ['rm'], verify: { device: 'BR-RT01', cmd: /^show ip route ospf \| include e2$/, label: 'BR-RT01 で <code>show ip route ospf | include E2</code>' }, save: 'HQ-RT01',
        failMsg: '3 つが必要です: <code>ip prefix-list PARTNER seq 5 permit 172.20.0.0/16</code> / <code>route-map STATIC-TO-OSPF permit 10</code> → <code>match ip address prefix-list PARTNER</code> / <code>router ospf 1</code> → <code>redistribute static subnets route-map STATIC-TO-OSPF</code>',
        explain: '<pre>ip prefix-list PARTNER seq 5 permit 172.20.0.0/16\nroute-map STATIC-TO-OSPF permit 10\n match ip address prefix-list PARTNER\nrouter ospf 1\n redistribute static subnets route-map STATIC-TO-OSPF</pre>route-map の末尾には暗黙の deny があるので、一致しないスタティックは再配布されなくなります。' },
      { kind: 'choice', title: '再配布の原則', q: '再配布の設計として適切なものは？',
        options: ['再配布は必ず route-map（または distribute-list）で対象を明示し、「何を広告するか」を設計書に書く', '経路数が少ないうちは route-map なしでよい', '双方向に再配布するときは、タグなどでループを防ぐ必要はない', 'Null0 の集約経路は IGP に広告して問題ない'],
        answer: 0, explain: '「今あるもの全部」を再配布すると、後から追加したスタティック（今回の OOB など）が意図せず広告されます。双方向再配布ではタグで出自を付けて戻さないようにします。' },
    ],
    debrief: `<h3>再配布で事故を防ぐ</h3><ul><li>対象を route-map で明示（許可リスト方式）。</li><li>双方向再配布は、タグ付けと「そのタグを持つ経路は戻さない」でループを防ぐ。</li><li>変更後は、受け側（拠点）のルーティングテーブルで結果を確認する。</li></ul>`,
  };

  // ---------------------------------------------------------------- PBR の適用場所
  const pbr = {
    id: 'pbr-guest-isp2', stage: 3, level: 3, type: 'trouble', time: '25分',
    title: 'ゲスト Wi-Fi の通信を安い回線に流す PBR が効いていない',
    skills: ['PBR', 'route-map', 'set ip next-hop', 'track'],
    scenario: `
      <p>本社のインターネット接続は 2 回線です。業務通信は ISP1（既定経路）、ゲスト Wi-Fi（VLAN 30, <code>10.30.0.0/24</code>）は安価な ISP2（次ホップ <code>198.51.100.1</code>）に流す設計で、EDGE-RT01 に PBR を設定しました。</p>
      <p>ところが ISP1 の使用率が下がらず、ゲストの通信も ISP1 から出ていることが分かりました。EDGE-RT01 にログインして修正してください。</p>`,
    topology: `
   VLAN30 ゲスト 10.30.0.0/24 ── Gi0/1.30 [EDGE-RT01] Gi0/0 ── ISP1 (既定経路 203.0.113.1)
   VLAN10 業務   10.10.0.0/24 ── Gi0/1.10              Gi0/2 ── ISP2 (198.51.100.1)`,
    cli: {
      devices: {
        'EDGE-RT01': {
          suggest: ['show route-map GUEST-PBR', 'show ip policy', 'show access-lists GUEST', 'show running-config | section interface', 'show track 2'],
          outputs: {
            'show route-map GUEST-PBR': a => `route-map GUEST-PBR, permit, sequence 10
  Match clauses:
    ip address (access-lists): GUEST
  Set clauses:
    ip next-hop verify-availability 198.51.100.1 1 track 2
  Policy routing matches: ${a.has('pbr') ? '18234 packets, 9123301 bytes' : '0 packets, 0 bytes'}`,
            'show ip policy': a => `Interface      Route map\n${a.has('rm0') ? '' : 'Gi0/0          GUEST-PBR\n'}${a.has('pbr') ? 'Gi0/1.30       GUEST-PBR' : ''}`,
            'show access-lists GUEST': `Extended IP access list GUEST
    10 deny ip 10.30.0.0 0.0.0.255 10.0.0.0 0.255.255.255
    20 permit ip 10.30.0.0 0.0.0.255 any`,
            'show running-config | section interface': a => `interface GigabitEthernet0/0
 description ISP1
 ip address 203.0.113.2 255.255.255.252${a.has('rm0') ? '' : '\n ip policy route-map GUEST-PBR'}
 ip nat outside
interface GigabitEthernet0/1.10
 encapsulation dot1Q 10
 ip address 10.10.0.1 255.255.255.0
 ip nat inside
interface GigabitEthernet0/1.30
 encapsulation dot1Q 30
 ip address 10.30.0.1 255.255.255.0${a.has('pbr') ? '\n ip policy route-map GUEST-PBR' : ''}
 ip nat inside
interface GigabitEthernet0/2
 description ISP2
 ip address 198.51.100.2 255.255.255.252
 ip nat outside`,
            'show track 2': `Track 2
  IP SLA 2 reachability
  Reachability is Up
    2 changes, last change 5d01h
  Latest operation return code: OK`,
          },
        },
      },
      fixes: [
        { id: 'pbr', device: 'EDGE-RT01', any: [P('interface gi0/1.30 / ip policy route-map guest-pbr')] },
        { id: 'rm0', device: 'EDGE-RT01', any: [P('interface gi0/0 / no ip policy route-map guest-pbr'), P('interface gi0/0 / no ip policy route-map')] },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'EDGE-RT01 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'EDGE-RT01',
        where: [/policy|PBR|route-map|ポリシー/i, /0\/0|0\/1\.30/],
        answerText: 'PBR が ISP1 側の Gi0/0 に適用されている。PBR は「受信」したパケットに効くため、ゲスト VLAN を受ける Gi0/1.30 に適用する必要がある',
        hint: '<code>show ip policy</code>',
        explain: '<code>ip policy route-map</code> はそのインターフェースで<b>受信</b>したパケットにだけ適用されます。Gi0/0 で受けるのはインターネットからの戻りなので、一致せず matches は 0 のままです。' },
      { kind: 'fix', title: '修正', q: 'PBR を正しいインターフェースに付け替え（誤った適用は外す）、route-map の matches が増えることを確認してください。設定は保存します。',
        fixes: ['pbr', 'rm0'], verify: { device: 'EDGE-RT01', cmd: /^show (route-map guest-pbr|ip policy)$/, label: '<code>show route-map GUEST-PBR</code>' }, save: 'EDGE-RT01',
        explain: '<pre>interface Gi0/0\n no ip policy route-map GUEST-PBR\ninterface Gi0/1.30\n ip policy route-map GUEST-PBR</pre>ACL の 10 行目（社内宛ては deny）により、ゲストから社内の DNS などへの通信は PBR の対象外（通常のルーティング）になります。' },
      { kind: 'choice', title: '障害時の動作', q: 'この route-map は <code>set ip next-hop verify-availability 198.51.100.1 1 track 2</code> です。ISP2 の先で障害が起き track 2 が Down になると、ゲストの通信はどうなりますか？',
        options: ['ゲストの通信は破棄される', 'PBR の次ホップが無効になり、通常のルーティング（ISP1 の既定経路）で転送される', 'ISP2 にパケットを送り続ける', 'ルータが再起動する'],
        answer: 1, explain: 'track 付きの next-hop は、track が Down のとき使われず、通常のルーティングに戻ります。track を付けない単純な <code>set ip next-hop</code> だと、ISP2 の先が落ちても IF がアップしている限り送り続け、ゲストが通信できなくなります。' },
    ],
    debrief: `<h3>PBR のポイント</h3><ul><li>適用は<b>入力インターフェース</b>。ルータ自身が送信するパケットは <code>ip local policy</code>。</li><li>次ホップの死活は IP SLA + track で確認し、Down 時は通常のルーティングへ戻す。</li><li>PBR は設定が見えにくく障害時の切り分けを難しくするので、構成図・設計書に明記する。</li></ul>`,
  };

  // ---------------------------------------------------------------- VRF 付与で IP が消えた
  const vrf = {
    id: 'vrf-ip-removed', stage: 3, level: 3, type: 'trouble', time: '20分',
    title: 'テナント B の収容作業後、テナント B だけ GW に届かない',
    skills: ['VRF', 'vrf forwarding', 'ping vrf', '作業後確認'],
    scenario: `
      <p>共用ルータ SHARED-RT01 でテナントごとに VRF を分けています。テナント A と B は同じアドレス帯（<code>10.1.1.0/24</code>）を使っています。</p>
      <p>昨夜、テナント B 用の Gi0/3 に IP アドレスを設定した<b>後で</b> VRF TENANT-B に収容する作業がありました。作業者は「設定は全部入れた」と言っていますが、今朝からテナント B の端末が GW（10.1.1.1）に ping できません。作業ログには警告が出ていたようです。</p>`,
    topology: `
   テナントA 10.1.1.0/24 ── Gi0/2 (vrf TENANT-A, 10.1.1.1) [SHARED-RT01]
   テナントB 10.1.1.0/24 ── Gi0/3 (vrf TENANT-B, 10.1.1.1)`,
    cli: {
      devices: {
        'SHARED-RT01': {
          suggest: ['show ip vrf interfaces', 'show running-config interface Gi0/3', 'show ip route vrf TENANT-B', 'ping 10.1.1.10', 'ping vrf TENANT-B 10.1.1.10', 'show archive log config all'],
          outputs: {
            'show ip vrf interfaces': a => `Interface              IP-Address      VRF                              Protocol
Gi0/2                  10.1.1.1        TENANT-A                         up
Gi0/3                  ${a.has('ip') ? '10.1.1.1       ' : 'unassigned     '} TENANT-B                         up`,
            'show running-config interface Gi0/3': a => `interface GigabitEthernet0/3
 description TENANT-B
 vrf forwarding TENANT-B${a.has('ip') ? '\n ip address 10.1.1.1 255.255.255.0' : ''}
end`,
            'show ip route vrf TENANT-B': a => `Routing Table: TENANT-B
Gateway of last resort is not set
${a.has('ip') ? `      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.1.1.0/24 is directly connected, GigabitEthernet0/3
L        10.1.1.1/32 is directly connected, GigabitEthernet0/3` : ''}`,
            'ping 10.1.1.10': '.....\nSuccess rate is 0 percent (0/5)\n（グローバルのルーティングテーブルには 10.1.1.0/24 がありません）',
            'ping vrf TENANT-B 10.1.1.10': a => a.has('ip') ? '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/1/1 ms' : '% VRF TENANT-B のルーティングテーブルに 10.1.1.0/24 がありません\n.....\nSuccess rate is 0 percent (0/5)',
            'ping vrf TENANT-A 10.1.1.10': '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/1/1 ms\n（テナント A 側の 10.1.1.10 が応答しています）',
            'show archive log config all': ` idx   sess           user@line      Logged command
   41     12    ope01@vty0     |interface GigabitEthernet0/3
   42     12    ope01@vty0     | ip address 10.1.1.1 255.255.255.0
   43     12    ope01@vty0     | vrf forwarding TENANT-B
   44     12    ope01@vty0     |!  % Interface GigabitEthernet0/3 IPv4 disabled and address(es) removed due to enabling VRF TENANT-B`,
          },
        },
      },
      fixes: [{ id: 'ip', device: 'SHARED-RT01', any: [P('interface gi0/3 / ip address 10.1.1.1 255.255.255.0')] }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'SHARED-RT01 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'SHARED-RT01',
        where: [/0\/3|TENANT-B|vrf/i, /ip|アドレス/i],
        answerText: 'IP アドレスを設定した後に vrf forwarding を入れたため、IOS が IP アドレスを削除した',
        hint: '<code>show ip vrf interfaces</code> と <code>show archive log config all</code>',
        explain: 'IOS ではインターフェースを VRF に入れると、既存の IP アドレスが削除されます（警告メッセージが出る）。VRF を分けているので、テナント A と同じアドレスでも問題ありません。' },
      { kind: 'fix', title: '復旧と確認', q: 'Gi0/3 に IP アドレスを設定し直し、<b>VRF を指定した ping</b> でテナント B の端末（10.1.1.10）に届くことを確認してください。設定は保存します。',
        fixes: ['ip'], verify: { device: 'SHARED-RT01', cmd: /^ping vrf tenant-b 10\.1\.1\.10$/, label: '<code>ping vrf TENANT-B 10.1.1.10</code>' }, save: 'SHARED-RT01',
        explain: '<pre>interface Gi0/3\n ip address 10.1.1.1 255.255.255.0</pre>手順書では「vrf forwarding → ip address」の順に書き、作業後の確認に <code>show ip vrf interfaces</code> と <code>ping vrf</code> を入れておきます。' },
      { kind: 'choice', title: '確認コマンドの注意', q: 'VRF 環境での確認について正しいものは？',
        options: ['ping 10.1.1.10 で届けばテナント B も正常', 'VRF を指定しない ping はグローバルのテーブルを使うので、VRF 内の到達性は ping vrf で確認する。同じアドレスが別 VRF にもあるので、どの VRF で確認したかを記録する', 'show ip route で全 VRF の経路が表示される', 'VRF を使うと ping は使えない'],
        answer: 1, explain: 'アドレスが重複する環境では、VRF を間違えると別テナントの機器が応答して「正常」と誤判定することがあります（今回の ping vrf TENANT-A のように）。' },
    ],
    debrief: `<h3>VRF 運用の注意</h3><ul><li>VRF 付与で IP が消える（IOS の仕様）。順序を手順書で固定する。</li><li>show / ping / traceroute は VRF を指定する（<code>show ip route vrf X</code>、<code>ping vrf X</code>）。</li><li>作業ログの警告メッセージを見落とさない。archive log で投入内容を後から追える。</li></ul>`,
  };

  // ---------------------------------------------------------------- キャリア IP-VPN の乗り換え設計
  const carrierMig = {
    id: 'carrier-l3vpn-migration', stage: 4, level: 4, type: 'design', time: '40分',
    title: 'IP-VPN（閉域網）のキャリア乗り換えを設計する',
    skills: ['MPLS L3VPN', 'PE-CE eBGP', 'as-override / allowas-in', '移行設計'],
    scenario: `
      <p>全国 30 拠点を結ぶ IP-VPN を、キャリア A からキャリア B に乗り換えます。現行・新網とも PE-CE 間は eBGP で、自社は全拠点で <b>AS 65010</b> を使っています。</p>
      <ul><li>本社と DC は現行・新網の両方に一時的に接続できる（並行稼働期間 2 か月）</li>
      <li>拠点は回線工事の都合で、週 5 拠点ずつ順に切り替える</li>
      <li>切替中も、現行網の拠点と新網の拠点が互いに通信できること</li></ul>`,
    tasks: [
      { kind: 'choice', title: '同一 AS の問題', q: '全拠点が同じ AS 65010 の場合、何もしないと何が起きますか？',
        options: ['問題なく経路交換できる', '拠点ルータは受信した経路の AS_PATH に自分の AS (65010) を見つけるとループとみなして破棄するため、他拠点の経路を受け取れない', 'BGP のピアが張れない', 'キャリアが経路を広告しない'],
        answer: 1, explain: 'eBGP のループ防止により、自 AS を含む経路は破棄されます。対策はキャリア側の <b>as-override</b>（PE が AS を書き換える）か、CE 側の <b>allowas-in</b>。新キャリアがどちらを提供するか、契約前に確認が必要です。' },
      { kind: 'choice', title: '並行稼働中の経路選択', q: '本社・DC は両網に接続します。切替前の拠点は現行網、切替後の拠点は新網を通って本社と通信させたい。本社ルータでの経路制御として適切なのは？',
        options: ['両網から同じ経路を受けるので、何もしなくても最適になる', '「その拠点の経路をどちらの網から受けているか」で自然に決まる。両網から受ける場合（本社・DC 間など）は LOCAL_PREF で優先網を明示する', '新網の経路をすべて破棄する', 'スタティックルートで全拠点を新網に向ける'],
        answer: 1, explain: '切替前の拠点経路は現行網からしか来ないので自然に現行網経由、切替後は新網経由になります。本社・DC のように両網に存在する宛先は LOCAL_PREF で優先を決め、意図しない迂回（非対称）を防ぎます。' },
      { kind: 'multi', title: '網間の中継', q: '現行網の拠点と新網の拠点が通信できるようにするには？（すべて選択）',
        options: ['本社（または DC）を両網の中継点にする（現行網から受けた経路を新網へ、新網から受けた経路を現行網へ広告する）', '中継点の帯域（本社の回線・ルータ）が並行期間の拠点間通信に足りるか見積もる', '両キャリアに網同士を直結してもらう', '拠点間通信は並行期間中は諦める'],
        answer: [0, 1], explain: '網間はキャリア同士が直結しないため、自社の拠点（本社/DC）で中継するのが一般的です。中継点は単一障害点にもなるので、DC と本社の 2 か所で中継できると安心です。' },
      { kind: 'order', title: '1 拠点の切替手順', q: '1 拠点の切替作業の手順を、正しい順に並べてください。',
        items: ['事前: 新回線の開通試験と BGP 設定の事前投入（shutdown 状態）', '作業開始連絡・切替前の疎通/経路の記録', '新網側の BGP ピアを有効化し、新網から経路を受信できたことを確認', '現行網側のピアを停止（または LOCAL_PREF を下げて新網を優先）', '切替後確認: 本社・DC・他拠点（現行網/新網の両方）への疎通と業務アプリの確認', '一定期間（例: 翌営業日）問題がなければ現行回線の撤去を依頼'] },
      { kind: 'design', title: '移行計画のまとめ', q: '移行計画の要点（拠点の切替順、切り戻し条件と手順、並行期間の監視、試験）を箇条書きでまとめてください。',
        points: [
          { label: '切替順の考え方（小規模・影響の小さい拠点から、パイロット拠点）', kw: /(小規模|パイロット|影響の小さい|先行)/ },
          { label: '切り戻しの判断基準と手順（現行網のピアを戻す）', kw: /(切り戻|ロールバック|戻す)/ },
          { label: 'as-override / allowas-in の確認', kw: /(as-?override|allowas)/i },
          { label: '中継点（本社/DC）の帯域・冗長', kw: /(中継|トランジット)/ },
          { label: '並行期間の監視（両網の BGP ピア・経路数・回線使用率）', kw: /(監視|経路数|使用率)/ },
          { label: '切替後の試験項目（拠点間・本社・DC・業務アプリ）', kw: /(試験|疎通確認|アプリ)/ },
        ],
        model: `<ul><li>切替順: パイロット 1 拠点 → 小規模拠点 → 大規模拠点。各週の初回で問題がないか確認してから残りを実施。</li><li>切り戻し: 切替後 30 分以内に業務アプリの不具合が出た場合など、判断基準を事前に決める。手順は新網ピア停止 → 現行網ピア有効化。現行回線は翌営業日まで残す。</li><li>ルーティング: キャリア B の as-override 提供を確認。本社・DC の LOCAL_PREF で優先網を明示。</li><li>中継: 本社と DC の 2 か所で網間を中継し、並行期間の拠点間トラフィックを見積もって帯域を確保。</li><li>監視: 両網の BGP ピア状態、受信経路数（拠点数と一致するか）、中継点の回線使用率。</li><li>試験: 切替拠点から本社・DC・現行網拠点・新網拠点への疎通、主要業務アプリ、IP 電話。</li></ul>` },
    ],
    debrief: `<h3>キャリア乗り換えの要点</h3><ul><li>契約前に PE-CE の方式（eBGP / スタティック）、as-override の提供、経路数上限、QoS クラスを確認する。</li><li>並行期間の「網間中継」と「経路の優先」を設計しておかないと、切替途中の拠点同士が通信できなくなる。</li><li>1 拠点の手順を決め、パイロットで検証してから横展開する。</li></ul>`,
  };

  NW.addLabs([tracert, refbw, redist, pbr, vrf, carrierMig]);
})();
