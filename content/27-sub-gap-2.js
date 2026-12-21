// スキルツリーのサブの空の節の課題 2/2（Issue #135）: 仮想スイッチ・VXLAN・クラウド接続・RESTCONF・EEM・生成 AI
// 中身は docs/research/ の調査メモ（l2/dc-vswitch・l2/dc-vxlan・design/dc-cloud・ops/ops-api・ops/ops-eem・ops/ops-genai）
(function () {
  const P = CLI.pat;

  // ================================================================ dc-vswitch: 新しい VM だけ通信できない（ポートグループの VLAN とトランクの許可 VLAN）
  // SRV-SW1 の Gi1/0/1・Gi1/0/2 の許可 VLAN を、入力された設定から組み立てる
  const VS_BASE = [20, 99];
  const vlanList = s => {
    const out = [];
    for (const p of String(s).split(',')) {
      const m = p.trim().match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return null;
      for (let v = +m[1]; v <= +(m[2] || m[1]); v++) out.push(v);
    }
    return out;
  };
  const vsIfRe = n => new RegExp(`^int\\S* (gi1/0/${n}|ra\\S* gi1/0/1 ?[-,] ?(gi1/0/)?2)$`);
  const vsAllowed = (sim, n) => {
    let set = new Set(VS_BASE);
    for (const l of sim.log || []) {
      if (l.dev !== 'SRV-SW1' || l.mode !== 'config' || !vsIfRe(n).test(l.ctx || '')) continue;
      const m = l.line.match(/^(no )?sw\S* tr\S* al\S* vl\S* (?:(add|remove|except) )?(\S+)$/);
      if (!m) continue;
      if (m[1]) { set = new Set(Array.from({ length: 4094 }, (_, i) => i + 1)); continue; }
      if (m[3] === 'all') { set = new Set(Array.from({ length: 4094 }, (_, i) => i + 1)); continue; }
      if (m[3] === 'none') { set = new Set(); continue; }
      const v = vlanList(m[3]); if (!v) continue;
      if (m[2] === 'add') v.forEach(x => set.add(x));
      else if (m[2] === 'remove') v.forEach(x => set.delete(x));
      else if (m[2] === 'except') set = new Set(Array.from({ length: 4094 }, (_, i) => i + 1).filter(x => !v.includes(x)));
      else set = new Set(v);
    }
    return set;
  };
  const vsFmt = set => {
    const a = [...set].sort((x, y) => x - y);
    if (a.length === 4094) return '1-4094';
    if (!a.length) return 'none';
    const r = []; let s = a[0], p = a[0];
    for (const x of a.slice(1).concat([null])) { if (x === p + 1) { p = x; continue; } r.push(s === p ? `${s}` : `${s}-${p}`); s = p = x; }
    return r.join(',');
  };
  const vsOk = (sim, n) => { const s = vsAllowed(sim, n); return [20, 30, 99].every(v => s.has(v)); };
  const vsLab = {
    id: 'vswitch-vlan30-trunk', stage: 3, level: 3, type: 'trouble', time: '25分',
    title: '仮想化ホストに作った新しい VM だけが、ゲートウェイに届かない',
    skills: ['仮想スイッチ', 'ポートグループ', 'VST（仮想スイッチでタグを付ける）', 'トランクの許可 VLAN'],
    scenario: `
      <p>本社のサーバ室の仮想化ホスト ESX01 は、物理 NIC vmnic0・vmnic1 をアクセススイッチ SRV-SW1 の Gi1/0/1・Gi1/0/2 につないでいます。チーミングは既定の「発信元の仮想ポートに基づいたルート」で、vmnic0・vmnic1 とも有効です。</p>
      <p>サーバ担当が新しい業務 VM「APP-VM3」（10.30.0.21/24、ゲートウェイ 10.30.0.1）を、新しく作ったポートグループ VM-VLAN30 に入れました。APP-VM3 はゲートウェイに ping が通りません。同じホストの VLAN 20 の VM は問題なく通信できています。</p>
      <p>VLAN 30 のゲートウェイ（SVI）は CORE1 にあり、SRV-SW1 と CORE1 の間のトランク（Gi1/0/48）は VLAN 30 を許可済みです。ESX01 の CLI、APP-VM3、SRV-SW1 にログインできます。</p>`,
    topology: `
   [APP-VM3 10.30.0.21] ── ポートグループ VM-VLAN30 ── [ESX01 vSwitch0] vmnic0 ── Gi1/0/1 [SRV-SW1] Gi1/0/48 ── CORE1（SVI 30: 10.30.0.1）
                                                                     vmnic1 ── Gi1/0/2`,
    cli: {
      devices: {
        'ESX01': {
          type: 'linux', prompt: '[root@esx01:~]', label: 'ESX01（ESXi の CLI）',
          suggest: ['esxcfg-vswitch -l'],
          outputs: {
            'esxcfg-vswitch -l': `Switch Name      Num Ports   Used Ports  Configured Ports  MTU     Uplinks
vSwitch0         2560        9           128               1500    vmnic0,vmnic1

  PortGroup Name        VLAN ID  Used Ports  Uplinks
  VM-VLAN30             30       1           vmnic0,vmnic1
  VM-VLAN20             20       4           vmnic0,vmnic1
  Management Network    99       1           vmnic0,vmnic1`,
          },
        },
        'APP-VM3': {
          type: 'linux', prompt: 'admin@app-vm3:~', label: 'APP-VM3（Linux）',
          suggest: ['ping -c 3 10.30.0.1', 'ip neigh'],
          outputs: {
            'ping -c 3 10.30.0.1': (a, sim) => vsOk(sim, 1) ? `PING 10.30.0.1 (10.30.0.1) 56(84) bytes of data.
64 bytes from 10.30.0.1: icmp_seq=1 ttl=255 time=0.812 ms
64 bytes from 10.30.0.1: icmp_seq=2 ttl=255 time=0.651 ms
64 bytes from 10.30.0.1: icmp_seq=3 ttl=255 time=0.590 ms

--- 10.30.0.1 ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2003ms
rtt min/avg/max/mdev = 0.590/0.684/0.812/0.093 ms` : `PING 10.30.0.1 (10.30.0.1) 56(84) bytes of data.
From 10.30.0.21 icmp_seq=1 Destination Host Unreachable
From 10.30.0.21 icmp_seq=2 Destination Host Unreachable
From 10.30.0.21 icmp_seq=3 Destination Host Unreachable

--- 10.30.0.1 ping statistics ---
3 packets transmitted, 0 received, +3 errors, 100% packet loss, time 2041ms`,
            'ip neigh': (a, sim) => vsOk(sim, 1) ? '10.30.0.1 dev ens192 lladdr 00:57:d2:a1:30:01 REACHABLE' : '10.30.0.1 dev ens192 INCOMPLETE',
          },
        },
        'SRV-SW1': {
          suggest: ['show interfaces trunk', 'show mac address-table vlan 30', 'show running-config interface Gi1/0/1', 'show running-config interface Gi1/0/2', 'show vlan brief'],
          outputs: {
            'show interfaces trunk': (a, sim) => {
              const g1 = vsFmt(vsAllowed(sim, 1)), g2 = vsFmt(vsAllowed(sim, 2));
              const act = s => s === '1-4094' ? '1,20,30,99' : s;
              return `Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/1     on               802.1q         trunking      1
Gi1/0/2     on               802.1q         trunking      1
Gi1/0/48    on               802.1q         trunking      1

Port        Vlans allowed on trunk
Gi1/0/1     ${g1}
Gi1/0/2     ${g2}
Gi1/0/48    20,30,99

Port        Vlans allowed and active in management domain
Gi1/0/1     ${act(g1)}
Gi1/0/2     ${act(g2)}
Gi1/0/48    20,30,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi1/0/1     ${act(g1)}
Gi1/0/2     ${act(g2)}
Gi1/0/48    20,30,99`;
            },
            'show mac address-table vlan 30': (a, sim) => `          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
${vsOk(sim, 1) ? '  30    0050.5691.3a21    DYNAMIC     Gi1/0/1\n' : ''}  30    0057.d2a1.3001    DYNAMIC     Gi1/0/48
Total Mac Addresses for this criterion: ${vsOk(sim, 1) ? 2 : 1}`,
            'show running-config interface Gi1/0/1': (a, sim) => `Building configuration...

Current configuration : 214 bytes
!
interface GigabitEthernet1/0/1
 description ESX01-vmnic0
 switchport trunk allowed vlan ${vsFmt(vsAllowed(sim, 1))}
 switchport mode trunk
 switchport nonegotiate
 spanning-tree portfast trunk
end`,
            'show running-config interface Gi1/0/2': (a, sim) => `Building configuration...

Current configuration : 214 bytes
!
interface GigabitEthernet1/0/2
 description ESX01-vmnic1
 switchport trunk allowed vlan ${vsFmt(vsAllowed(sim, 2))}
 switchport mode trunk
 switchport nonegotiate
 spanning-tree portfast trunk
end`,
            'show vlan brief': `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi1/0/3, Gi1/0/4, Gi1/0/5
20   SRV-20                           active
30   SRV-30                           active
99   MGMT                             active`,
          },
        },
      },
      traps: [{ id: 'only30', device: 'SRV-SW1', match: /^int\S* .* \/ sw\S* tr\S* al\S* vl\S* 30$/, message: '許可 VLAN が 30 だけになり、VLAN 20 の VM と管理 VLAN 99 が止まります。足すときは add を使います。' }],
      fixes: [
        { id: 'g1', device: 'SRV-SW1', test: sim => vsOk(sim, 1) },
        { id: 'g2', device: 'SRV-SW1', test: sim => vsOk(sim, 2) },
      ],
    },
    tasks: [
      { kind: 'choice', title: 'ポートグループの VLAN', q: 'ESX01 で <code>esxcfg-vswitch -l</code> を実行してください。APP-VM3 のフレームについて正しいものは？',
        options: ['VLAN ID 0 なので、タグは SRV-SW1 が付ける', 'VLAN ID 30 なので、仮想スイッチがタグ 30 を付けてアップリンクから出す（VST）。SRV-SW1 のポートはトランクで VLAN 30 を許可している必要がある', 'VLAN ID 4095 なので、VM の OS がタグを付ける', '仮想スイッチは VLAN を扱わない'],
        answer: 1, explain: 'ポートグループの VLAN ID 1〜4094 は VST で、仮想スイッチがタグを付けます。0 は EST（物理スイッチが付ける）、4095 は VGT（VM の OS が付ける）です（vSphere の文書）。' },
      { kind: 'choice', title: '物理スイッチの側', q: 'SRV-SW1 で <code>show interfaces trunk</code> と <code>show mac address-table vlan 30</code> を実行してください。分かることとして正しいものは？',
        options: ['Gi1/0/1・Gi1/0/2 は VLAN 30 を許可していないので、タグ 30 のフレームを SRV-SW1 が受け取らない。VLAN 30 の表に APP-VM3 の MAC アドレスがない', 'Gi1/0/48 が VLAN 30 を許可していない', 'VLAN 30 が SRV-SW1 にない', 'ESX01 のアップリンクが down'],
        answer: 0, hint: 'Vlans allowed on trunk の行を、ポートごとに比べます。',
        explain: 'ESX01 向けの 2 ポートの許可 VLAN は 20,99 です。VLAN 30 の表には CORE1 の SVI の MAC アドレス（Gi1/0/48）しかありません。ポートグループに VLAN を足したのに、物理スイッチのトランクに足していないのが原因です（調査メモ dc-vswitch の「よくある誤り」）。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'SRV-SW1', where: [/gi\S*1\/0\/[12]|esx/i, /allowed|許可|30/i],
        answerText: 'SRV-SW1 の Gi1/0/1・Gi1/0/2（ESX01 向けのトランク）の許可 VLAN が 20,99 で、VLAN 30 がない',
        explain: 'ESX01 のポートグループ VM-VLAN30 は VLAN 30 のタグを付けて出しますが、SRV-SW1 の ESX01 向けの 2 ポートで許可されていません。' },
      { kind: 'fix', title: '修正', q: 'ESX01 向けの 2 ポートで、今の VLAN を残したまま VLAN 30 を許可して保存してください。<code>show interfaces trunk</code> で確かめます。',
        fixes: ['g1', 'g2'], verify: { device: 'SRV-SW1', cmd: /^sh\S* int\S* tr\S*$/i, label: '<code>show interfaces trunk</code>' }, save: 'SRV-SW1',
        explain: '<pre>interface range GigabitEthernet1/0/1 - 2\n switchport trunk allowed vlan add 30</pre><code>add</code> を付けないと、許可 VLAN が 30 だけに置き換わり、VLAN 20 の VM と管理 VLAN 99 が止まります。APP-VM3 の MAC アドレスが VLAN 30 で Gi1/0/1 に学習され、ゲートウェイに ping が通ります。' },
      { kind: 'choice', title: '2 ポートとも直す理由', q: 'APP-VM3 は今 vmnic0（Gi1/0/1）を使っています。Gi1/0/1 だけに VLAN 30 を足した場合、どうなりますか？',
        options: ['問題ない', '今は通信できるが、vmnic0 が切れて APP-VM3 が vmnic1（Gi1/0/2）に移ると、VLAN 30 が許可されていないので通信できなくなる', 'ESX01 が vmnic1 を使わなくなる', 'STP でループになる'],
        answer: 1, explain: 'チーミングの「発信元の仮想ポートに基づいたルート」では、VM ごとに使うアップリンクが決まり、障害のときにもう一方へ移ります（vSphere の文書）。両方のアップリンクの先で、同じ VLAN を許可しておく必要があります。' },
      { kind: 'multi', title: 'VM だけ通信できないときに確かめること', q: '「サーバのポートは up なのに VM だけ通信できない」とき、ほかに確かめることをすべて選んでください。',
        options: ['ポートグループの VLAN ID が、物理スイッチのネイティブ VLAN と同じになっていないか（VST ではタグなしのフレームを破棄する）', 'チーミングを IP ハッシュにしているのに、物理スイッチ側に EtherChannel がない（またはその逆）', '同じホストの同じポートグループの VM どうしの通信は、物理スイッチのキャプチャでは見えないこと', 'VM の MAC アドレスを物理スイッチに静的に登録してあるか'],
        answer: [0, 1, 2], explain: 'どれも調査メモ dc-vswitch の「よくある誤り」です。VM の MAC アドレスは動的に学習するもので、静的に登録すると VM の移動で通信できなくなります。' },
    ],
  };

  // ================================================================ dc-vxlan: 一部の大きいファイルの転送だけ止まる（アンダーレイの MTU）
  const vxS = a => a.has('s1'), vxL = a => a.has('l2');
  const vxBoth = a => vxS(a) && vxL(a), vxOne = a => vxS(a) !== vxL(a);
  const nxPing = (dst, src, size, ok) => `PING ${dst} (${dst})${src ? ' from ' + src : ''}: ${size} data bytes
${ok ? [0, 1, 2, 3, 4].map(i => `${size + 8} bytes from ${dst}: icmp_seq=${i} ttl=${src ? 253 : 254} time=${(0.9 + i * 0.1).toFixed(3)} ms`).join('\n') : [0, 1, 2, 3, 4].map(i => `Request ${i} timed out`).join('\n')}

--- ${dst} ping statistics ---
5 packets transmitted, ${ok ? 5 : 0} packets received, ${ok ? '0.00' : '100.00'}% packet loss${ok ? '\nround-trip min/avg/max = 0.900/1.100/1.300 ms' : ''}`;
  const nxIf = (name, desc, ip, mtu) => `${name} is up
admin state is up, Dedicated Interface
  Hardware: 100000 Ethernet, address: 5254.00a1.${name.slice(-2).replace('/', '0')}00 (bia 5254.00a1.${name.slice(-2).replace('/', '0')}00)
  Description: ${desc}
  Internet Address is ${ip}
  MTU ${mtu} bytes, BW 100000000 Kbit , DLY 10 usec`;
  const nxRun = (name, desc, ip, mtu) => `!Command: show running-config interface ${name}

interface ${name}
  description ${desc}
${mtu ? '  mtu 9216\n' : ''}  no switchport
  ip address ${ip}
  ip ospf network point-to-point
  ip router ospf UNDERLAY area 0.0.0.0
  no shutdown`;
  const nxNbr = rows => ` OSPF Process ID UNDERLAY VRF default
 Total number of neighbors: ${rows.length}
 Neighbor ID     Pri State            Up Time  Address         Interface
${rows.map(r => ` ${r[0].padEnd(15)}   1 ${r[1].padEnd(16)} ${r[2].padEnd(8)} ${r[3].padEnd(15)} ${r[4]}`).join('\n')}`;
  // MTU の大きい側が Exchange、小さい側が ExStart で止まる（調査メモ rt-ospf-adj）
  const vxLink = a => vxOne(a) ? (vxS(a) ? 'EXCHANGE/ -' : 'EXSTART/ -') : 'FULL/ -';
  const vxLab = {
    id: 'vxlan-underlay-mtu', stage: 3, level: 3, type: 'trouble', time: '30分',
    title: 'DC の 2 台のサーバの間で、一部のファイルの転送だけが止まる',
    skills: ['VXLAN', 'アンダーレイの MTU', 'ECMP', 'OSPF の MTU の確認'],
    scenario: `
      <p>DC はリーフ・スパインで、LEAF1・LEAF2 と SPINE1・SPINE2（NX-OS）です。アンダーレイは OSPF で、各リーフは両方のスパインへの等コストの経路（ECMP）を持ちます。業務 VLAN 20 を VNI 10020 に対応付け、LEAF1 の SRV-A（10.20.0.11）と LEAF2 の SRV-B（10.20.0.12）を同じセグメントに入れています。VTEP のアドレスは LEAF1 が 10.255.0.1、LEAF2 が 10.255.0.2 です。</p>
      <p>先週、LEAF2 と SPINE1 の間を 40G から 100G のポートに移しました（LEAF2 Eth1/49 ⇔ SPINE1 Eth1/2）。それ以降、SRV-A と SRV-B の間で ping と SSH は通りますが、ファイルのコピーが途中で止まることがあります。止まらないコピーもあります。ファブリックの IF の MTU の標準は 9216 です。LEAF1・LEAF2・SPINE1 にログインできます。</p>`,
    topology: `
   [SPINE1] Eth1/1 ── Eth1/49 [LEAF1] Eth1/50 ── Eth1/1 [SPINE2]
   [SPINE1] Eth1/2 ── Eth1/49 [LEAF2] Eth1/50 ── Eth1/2 [SPINE2]
   SRV-A 10.20.0.11 ── LEAF1（VTEP 10.255.0.1）　　SRV-B 10.20.0.12 ── LEAF2（VTEP 10.255.0.2）`,
    cli: {
      devices: {
        'LEAF1': {
          suggest: ['show nve peers', 'show ip route 10.255.0.2', 'ping 10.255.0.2 source loopback0', 'ping 10.255.0.2 source loopback0 df-bit packet-size 1550'],
          outputs: {
            'show nve peers': `Interface Peer-IP          State LearnType Uptime   Router-Mac
--------- ---------------  ----- --------- -------- -----------------
nve1      10.255.0.2       Up    CP        3w2d     n/a`,
            'show ip route 10.255.0.2': a => `IP Route Table for VRF "default"
'*' denotes best ucast next-hop
'**' denotes best mcast next-hop
'[x/y]' denotes [preference/metric]

10.255.0.2/32, ubest/mbest: ${vxOne(a) ? 1 : 2}/0
${vxOne(a) ? '' : '    *via 10.1.1.0, Eth1/49, [110/3], 3w2d, ospf-UNDERLAY, intra\n'}    *via 10.1.2.0, Eth1/50, [110/3], 3w2d, ospf-UNDERLAY, intra`,
            'ping 10.255.0.2 source loopback0': nxPing('10.255.0.2', '10.255.0.1', 56, true),
            'ping 10.255.0.2 source loopback0 df-bit packet-size 1550': a => nxPing('10.255.0.2', '10.255.0.1', 1550, vxBoth(a) || vxOne(a)),
          },
        },
        'SPINE1': {
          suggest: ['show ip ospf neighbors', 'show interface ethernet1/1', 'show interface ethernet1/2', 'ping 10.1.1.1 df-bit packet-size 1550', 'ping 10.1.3.1 df-bit packet-size 1550', 'show running-config interface ethernet1/2'],
          outputs: {
            'show ip ospf neighbors': a => nxNbr([['10.255.0.1', 'FULL/ -', '3w2d', '10.1.1.1', 'Eth1/1'], ['10.255.0.2', vxLink(a), vxOne(a) ? '00:00:12' : '6d03h', '10.1.3.1', 'Eth1/2']]),
            'show interface ethernet1/1': nxIf('Ethernet1/1', 'to LEAF1 Eth1/49', '10.1.1.0/31', 9216),
            'show interface ethernet1/2': a => nxIf('Ethernet1/2', 'to LEAF2 Eth1/49', '10.1.3.0/31', vxS(a) ? 9216 : 1500),
            'ping 10.1.1.1 df-bit packet-size 1550': nxPing('10.1.1.1', '', 1550, true),
            'ping 10.1.3.1 df-bit packet-size 1550': a => nxPing('10.1.3.1', '', 1550, vxBoth(a)),
            'ping 10.1.3.1': nxPing('10.1.3.1', '', 56, true),
            'show running-config interface ethernet1/1': nxRun('Ethernet1/1', 'to LEAF1 Eth1/49', '10.1.1.0/31', true),
            'show running-config interface ethernet1/2': a => nxRun('Ethernet1/2', 'to LEAF2 Eth1/49', '10.1.3.0/31', vxS(a)),
          },
        },
        'LEAF2': {
          suggest: ['show ip ospf neighbors', 'show interface ethernet1/49', 'show interface ethernet1/50', 'show running-config interface ethernet1/49', 'show running-config interface ethernet1/50'],
          outputs: {
            'show ip ospf neighbors': a => nxNbr([['10.255.0.11', vxOne(a) ? (vxL(a) ? 'EXCHANGE/ -' : 'EXSTART/ -') : 'FULL/ -', vxOne(a) ? '00:00:12' : '6d03h', '10.1.3.0', 'Eth1/49'], ['10.255.0.12', 'FULL/ -', '3w2d', '10.1.4.0', 'Eth1/50']]),
            'show interface ethernet1/49': a => nxIf('Ethernet1/49', 'to SPINE1 Eth1/2', '10.1.3.1/31', vxL(a) ? 9216 : 1500),
            'show interface ethernet1/50': nxIf('Ethernet1/50', 'to SPINE2 Eth1/2', '10.1.4.1/31', 9216),
            'show running-config interface ethernet1/49': a => nxRun('Ethernet1/49', 'to SPINE1 Eth1/2', '10.1.3.1/31', vxL(a)),
            'show running-config interface ethernet1/50': nxRun('Ethernet1/50', 'to SPINE2 Eth1/2', '10.1.4.1/31', true),
          },
        },
      },
      onConfig: (sim, name, full) => {
        const a = sim.applied;
        const first = (name === 'SPINE1' && /^int\S* e1\/2 \/ mtu 9216$/.test(full) && !vxL(a)) || (name === 'LEAF2' && /^int\S* e1\/49 \/ mtu 9216$/.test(full) && !vxS(a));
        if (first) return { text: '⚠ 片側だけ MTU を変えたので、SPINE1 と LEAF2 の間の OSPF の隣接が FULL から外れます（DBD の MTU の食い違い）。続けてもう一方の端も 9216 にします。', cls: 'warn' };
        return null;
      },
      fixes: [
        { id: 's1', device: 'SPINE1', any: [P('interface e1/2 / mtu 9216'), P('int e1/2 / mtu 9216')] },
        { id: 'l2', device: 'LEAF2', any: [P('interface e1/49 / mtu 9216'), P('int e1/49 / mtu 9216')] },
      ],
    },
    tasks: [
      { kind: 'choice', title: '症状から考える', q: 'ping と SSH は通り、ファイルのコピーは止まるものと止まらないものがあります。最初に疑うものとして最も適切なものは？',
        options: ['サーバの OS の不具合', 'VXLAN で 50 バイト増えた大きいパケットが、MTU の足りない区間で破棄されている。ECMP でフローごとに通るスパインが違うので、一部のコピーだけ止まる', 'VNI と VLAN の対応がリーフで違う', 'EVPN の経路が届いていない'],
        answer: 1, explain: 'VXLAN は外側の Ethernet・IP・UDP・VXLAN ヘッダで 50 バイト増えます（IPv4、外側のタグなし）。小さいパケット（ping・SSH の操作）は通り、大きいパケットだけが MTU の足りない区間で破棄されます。ECMP はフローごとに経路を選ぶので、MTU の足りないスパインを通るフローだけが止まります（調査メモ dc-vxlan・dc-cloud）。VNI の対応や EVPN の経路の問題なら、小さいパケットも届きません。' },
      { kind: 'choice', title: 'どの区間か', q: 'LEAF1 の大きい ping（<code>df-bit packet-size 1550</code>）と、SPINE1 からリーフごとの大きい ping を比べてください。正しいものは？',
        options: ['どの区間も 1550 バイトが通る', 'SPINE1 から LEAF1（10.1.1.1）は通り、LEAF2（10.1.3.1）は通らない。SPINE1 と LEAF2 の間の区間の MTU が足りない', 'SPINE1 から LEAF1 が通らない', 'SPINE2 の区間が原因'],
        answer: 1, hint: 'SPINE1 で <code>ping 10.1.1.1 df-bit packet-size 1550</code> と <code>ping 10.1.3.1 df-bit packet-size 1550</code> を実行します。',
        explain: 'DF ビットを立てた大きい ping で、区間ごとに通る大きさを確かめます。LEAF1 の ping は ECMP で SPINE1 側を通ったので止まりました。区間を 1 つずつ確かめると、SPINE1 ⇔ LEAF2 だけが通りません。' },
      { kind: 'input', title: 'MTU の値', q: 'LEAF2 で <code>show interface ethernet1/49</code> を実行し、MTU の値を書いてください。',
        placeholder: '例: 9000', accept: [/^1500$/], answerText: '1500',
        explain: 'Eth1/49 は 1500 で、Eth1/50 は標準の 9216 です。<code>show running-config interface ethernet1/49</code> に <code>mtu</code> の行がありません。SPINE1 の Eth1/2 も同じです。新しいポートに移したとき、IP アドレスと OSPF だけを設定し、MTU を設定しなかったのが原因です。' },
      { kind: 'choice', title: 'OSPF が FULL の理由', q: 'この区間の MTU は 1500 なのに、OSPF の隣接は FULL です。理由として正しいものは？',
        options: ['OSPF は MTU を確かめない', '両端とも 1500 でそろっているので、DBD の MTU の確認では食い違いにならない。OSPF は通るが、VXLAN の大きいパケットは通らない', 'ip ospf mtu-ignore が入っている', 'OSPF のパケットは VXLAN で送られる'],
        answer: 1, explain: 'OSPF は DBD に IF の MTU を入れ、相手の MTU が自分より大きいと受け取りません（調査メモ rt-ospf-adj）。両端が同じ 1500 なら隣接はでき、標準の 9216 でないことには気付けません。片側だけ 9216 にすると、MTU の小さい側が ExStart、大きい側が Exchange で止まります。' },
      { kind: 'fix', title: '修正', q: 'SPINE1 の Eth1/2 と LEAF2 の Eth1/49 の MTU を標準の 9216 にして、両方を保存してください。LEAF1 で <code>ping 10.255.0.2 source loopback0 df-bit packet-size 1550</code> を確かめます。',
        fixes: ['s1', 'l2'], verify: { device: 'LEAF1', cmd: /^ping 10\.255\.0\.2 so\S* lo\S* df\S* pac\S* 1550$/i, label: 'LEAF1 で <code>ping 10.255.0.2 source loopback0 df-bit packet-size 1550</code>' }, save: ['SPINE1', 'LEAF2'],
        explain: '<pre>SPINE1: interface Ethernet1/2\n  mtu 9216\nLEAF2: interface Ethernet1/49\n  mtu 9216</pre>片側を変えている間は、この区間の OSPF の隣接が外れ、通信は SPINE2 側だけを通ります。両端をそろえると FULL に戻り、両方のスパインの区間で 1550 バイトが通ります。' },
      { kind: 'multi', title: '作業の確認の項目', q: 'リーフとスパインの間を張り替える作業の確認の項目に入れるものをすべて選んでください。',
        options: ['新しい IF の <code>show interface</code> で MTU が標準の 9216 か', '張り替えた区間で DF ビットを立てた大きい ping（1550 バイト以上）が通るか', 'OSPF の隣接が FULL で、リーフの VTEP への経路がスパインの数だけ（ECMP）あるか', 'MTU の食い違いに備えて、全 IF に <code>ip ospf mtu-ignore</code> を入れる'],
        answer: [0, 1, 2], explain: 'mtu-ignore は DBD の MTU の確認を止めるだけで、大きいパケットの破棄は直りません（調査メモ rt-ospf-adj）。小さい ping と OSPF の状態だけでは、今回の MTU の設定漏れは見つかりません。' },
    ],
  };

  // ================================================================ dc-cloud: クラウドへの専用線（主）と VPN（副）の BGP の設計
  const clLab = {
    id: 'cloud-dx-vpn-design', stage: 3, level: 3, type: 'design', time: '30分',
    title: 'クラウドへの専用線と VPN を、行きも帰りも主・副で使い分ける',
    skills: ['クラウド接続', 'BGP の local-preference', '帰りの経路', '広報する経路の数'],
    scenario: `
      <p>本社ルータ HQ-R1（AS 65001）を、AWS の VPC（10.100.0.0/16、AWS 側の AS 64512）と Direct Connect（主）とサイト間 VPN（副）でつなぎます。どちらも AWS 側の仮想ゲートウェイと eBGP を張ります。</p>
      <ul><li>Direct Connect のネイバー: 169.254.10.1</li>
      <li>VPN のネイバー: 169.254.20.1（トンネル 1）</li>
      <li>社内のアドレス: 本社と拠点は 10.1.0.0/16 の中にあり、拠点の LAN は /24 で 140 個あります。</li></ul>
      <p>要件: 行き（社内 → VPC）も帰り（VPC → 社内）も Direct Connect を使い、Direct Connect が切れたら両方向とも VPN で通信を続けます。</p>`,
    topology: `
   社内 10.1.0.0/16 ── [HQ-R1 AS 65001] ── Direct Connect（主）169.254.10.1 ──┐
                                   └── サイト間 VPN（副）169.254.20.1 ───┴ AWS 仮想ゲートウェイ（AS 64512）── VPC 10.100.0.0/16`,
    tasks: [
      { kind: 'choice', title: '行きの主・副', q: '行き（社内 → VPC）で Direct Connect を使うために、HQ-R1 で設定するものとして正しいものは？',
        options: ['Direct Connect のネイバーから受け取る経路に、route-map（in）で local-preference 200 を付ける', 'Direct Connect のネイバーへ広報する経路に、AS パスのプリペンドを付ける', 'VPN のネイバーから受け取る経路に、local-preference 200 を付ける', '何も設定しなくても Direct Connect が選ばれる'],
        answer: 0, explain: 'local-preference は自分の AS から出ていく方向の経路の選び方を決めます。値の大きい経路が選ばれるので、Direct Connect から受け取った 10.100.0.0/16 に 200 を付けます（既定は 100）。送る側に付けるプリペンドは、相手の AS（帰りの方向）に効きます。' },
      { kind: 'choice', title: '帰りの経路', q: '帰り（VPC → 社内）について正しいものは？',
        options: ['行きを決めれば帰りも同じ回線を通る', 'AWS は同じ経路を Direct Connect と VPN から受けると Direct Connect を優先する。両方に同じ 10.1.0.0/16 を広報する。VPN だけに細かい経路を広報すると、長いプレフィックスの VPN 側が選ばれる', '帰りは VPN にしか広報しない', 'local-preference 200 が AWS にも伝わるので帰りも決まる'],
        answer: 1, explain: '行きと帰りの経路は別々に決まります（調査メモ dc-cloud の「よくある誤り」）。AWS は同じ経路を複数の接続から受けた場合、Direct Connect を VPN より優先します。経路の選択では長いプレフィックスが先に効くので、広報する経路の長さを両方でそろえます。local-preference は eBGP の相手には伝わりません。' },
      { kind: 'table', title: 'ネイバーごとの設定', q: 'ネイバーごとに、受け取った経路に付ける local-preference と、広報する経路を書いてください。',
        rowHead: 'ネイバー', cols: [{ key: 'lp', label: '受け取った経路の local-preference', placeholder: '例: 150' }, { key: 'ad', label: '広報する経路', placeholder: '例: 10.0.0.0/8' }],
        rows: [{ label: 'Direct Connect（169.254.10.1）' }, { label: 'VPN（169.254.20.1）' }],
        check: rows => {
          const n = v => String(v || '').replace(/[\s　]/g, '');
          const e = {};
          if (n(rows[0].lp) !== '200' || n(rows[0].ad) !== '10.1.0.0/16') e[0] = '行きの主は local-preference 200、広報は集約した 10.1.0.0/16';
          if (!/^(100|既定|既定値|default|なし|設定しない)/i.test(n(rows[1].lp)) || n(rows[1].ad) !== '10.1.0.0/16') e[1] = '副は既定の 100 のまま、広報は Direct Connect と同じ 10.1.0.0/16';
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'Direct Connect: 200・10.1.0.0/16　VPN: 100（既定）・10.1.0.0/16' },
      { kind: 'choice', title: '広報する経路の数', q: '拠点の /24 の 140 個をそのまま Direct Connect に広報すると、どうなりますか？',
        options: ['問題ない', 'private VIF で受け取れる経路の上限（100）を超え、BGP のネイバーが落ちる。10.1.0.0/16 に集約して広報する', 'AWS が自動で集約する', '経路が多いほど切り替えが速い'],
        answer: 1, explain: 'AWS の Direct Connect の private VIF は、受け取る経路に上限（100）があります。上限を超えると BGP のネイバーが落ちます（調査メモ dc-cloud）。集約すれば、拠点が増えても広報する経路の数は変わりません。' },
      { kind: 'choice', title: '切れたときの動き', q: 'Direct Connect が切れたとき、両方向が VPN に移る理由として正しいものは？',
        options: ['HQ-R1 の static ルートが切り替わる', 'Direct Connect の BGP のネイバーが落ち、そこから受けた経路が消える。HQ-R1 は VPN から受けた 10.100.0.0/16、AWS は VPN から受けた 10.1.0.0/16 を使う', 'AWS の担当者が切り替える', 'VPN は Direct Connect が切れてから張られる'],
        answer: 1, explain: '両方のネイバーから同じ経路を受けているので、主のネイバーが落ちれば副の経路が残ります。VPN のトンネルと BGP は普段から張っておきます。' },
      { kind: 'multi', title: '切替の試験', q: '切替の試験で確かめることをすべて選んでください。',
        options: ['通常時: HQ-R1 の <code>show ip bgp 10.100.0.0</code> で Direct Connect 経由が best か', '通常時: AWS 側のルートテーブルで 10.1.0.0/16 の行き先が Direct Connect か', 'Direct Connect を止めたとき: 行きと帰りの両方が VPN を通るか、業務の通信が続くか', 'Direct Connect を戻したとき: 両方向が Direct Connect に戻るか', 'VPN のトンネル 1 本だけを試せばよい'],
        answer: [0, 1, 2, 3], explain: '行きは HQ-R1、帰りは AWS 側のルートテーブルで確かめます（調査メモ dc-cloud の確認方法）。戻したときに主に戻ることまで確かめます。' },
    ],
  };

  // ================================================================ ops-api: RESTCONF で IF の一覧が取れない
  const apOn = a => a.has('https');
  const apLab = {
    id: 'restconf-https-missing', stage: 3, level: 3, type: 'trouble', time: '25分',
    title: '自動化サーバから RESTCONF で、コアスイッチの IF の一覧が取れない',
    skills: ['RESTCONF', 'NETCONF', 'YANG と JSON', 'HTTP のステータスコード'],
    scenario: `
      <p>管理セグメントの自動化サーバ AUTO01（10.0.99.30）から、本社のコアスイッチ CORE1（管理 IP 10.0.99.1、Cisco IOS XE）の IF の一覧を RESTCONF で取り、無効になっている IF を一覧にするスクリプト <code>get_ifs.py</code> を作りました。</p>
      <p>NW 担当 B が CORE1 で RESTCONF と NETCONF を有効にしたと言っていますが、スクリプトは接続できません。CORE1 の管理アクセスの ACL は、AUTO01 からの TCP 443 と 830 を許可しています。AUTO01 と CORE1 にログインできます。</p>`,
    topology: `
   [AUTO01 10.0.99.30] ── 管理セグメント 10.0.99.0/24 ── [CORE1 10.0.99.1]（RESTCONF: HTTPS 443、NETCONF: SSH 830）`,
    cli: {
      devices: {
        'AUTO01': {
          type: 'linux', prompt: 'netops@auto01:~', label: 'AUTO01（自動化サーバ）',
          suggest: ['python3 get_ifs.py core1', 'nc -zv 10.0.99.1 443', 'nc -zv 10.0.99.1 830'],
          outputs: {
            'python3 get_ifs.py core1': a => apOn(a) ? `GET https://10.0.99.1/restconf/data/ietf-interfaces:interfaces
Accept: application/yang-data+json
HTTP 200
{
  "ietf-interfaces:interfaces": {
    "interface": [
      { "name": "GigabitEthernet1/0/1", "description": "To ACC-1F", "enabled": true },
      { "name": "GigabitEthernet1/0/2", "description": "To ACC-2F", "enabled": false },
      { "name": "GigabitEthernet1/0/3", "description": "To ACC-3F", "enabled": true }
    ]
  }
}
無効な IF: なし` : `GET https://10.0.99.1/restconf/data/ietf-interfaces:interfaces
Accept: application/yang-data+json
エラー: 10.0.99.1:443 に接続できません（[Errno 111] Connection refused）`,
            'nc -zv 10.0.99.1 443': a => apOn(a) ? 'Connection to 10.0.99.1 443 port [tcp/https] succeeded!' : 'nc: connect to 10.0.99.1 port 443 (tcp) failed: Connection refused',
            'nc -zv 10.0.99.1 830': 'Connection to 10.0.99.1 830 port [tcp/*] succeeded!',
          },
        },
        'CORE1': {
          suggest: ['show running-config | include username|http|restconf|netconf', 'show running-config | section ip access-list extended MGMT'],
          outputs: {
            'show running-config | include username|http|restconf|netconf': a => `username netops privilege 15 secret 9 $9$3Hk2Yv1qPm0R8E$Qe5lT0yGfBz7nW4sXcVd1aJ6uK8oMp2rS9tLhN3iZbA
no ip http server
${apOn(a) ? 'ip http secure-server\n' : ''}ip http authentication local
restconf
netconf-yang`,
            'show running-config | section ip access-list extended MGMT': `ip access-list extended MGMT
 10 permit tcp host 10.0.99.30 any eq 22
 20 permit tcp host 10.0.99.30 any eq 443
 30 permit tcp host 10.0.99.30 any eq 830
 40 deny   ip any any log`,
          },
        },
      },
      fixes: [{ id: 'https', device: 'CORE1', any: [P('ip http secure-server')] }],
    },
    tasks: [
      { kind: 'choice', title: 'どのポートが開いているか', q: 'AUTO01 で <code>nc -zv 10.0.99.1 443</code> と <code>nc -zv 10.0.99.1 830</code> を実行してください。分かることとして正しいものは？',
        options: ['ACL で 443 が拒否されている', 'NETCONF（SSH 830）は接続できるが、RESTCONF の HTTPS（443）は CORE1 が待ち受けていない（Connection refused）', 'CORE1 に届いていない', '830 と 443 の両方が使えない'],
        answer: 1, explain: 'Connection refused は、CORE1 に届いたが、そのポートで待ち受けているプロセスがないときの応答です。ACL の MGMT は 20 行目で AUTO01 からの 443 を許可しています。RESTCONF は HTTPS（443）で、NETCONF は SSH（830）です。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'CORE1', where: [/http|secure|443/i],
        answerText: 'CORE1 に restconf はあるが、ip http secure-server がない（HTTPS のサーバが動いていない）',
        explain: 'RESTCONF は機器の HTTPS のサーバの上で動きます。<code>restconf</code> だけを設定し、<code>ip http secure-server</code> がないので 443 で待ち受けていません（調査メモ ops-api の「よくある誤り」）。' },
      { kind: 'fix', title: '修正', q: 'CORE1 で HTTPS のサーバを有効にして保存してください。AUTO01 で <code>python3 get_ifs.py core1</code> を確かめます。',
        fixes: ['https'], verify: { device: 'AUTO01', cmd: /^python3 get_ifs\.py core1$/i, label: 'AUTO01 で <code>python3 get_ifs.py core1</code>' }, save: 'CORE1',
        explain: '<pre>ip http secure-server</pre>HTTP（80）の <code>ip http server</code> は無効のままにします。RESTCONF は TLS の上で使う決まりです（RFC 8040）。' },
      { kind: 'choice', title: 'スクリプトの不具合', q: '応答は HTTP 200 で、Gi1/0/2 の <code>"enabled": false</code> がありますが、スクリプトは「無効な IF: なし」と出しました。スクリプトの該当部分は <code>ifs = data["ietf-interfaces:interfaces"]["interface"][0]</code> です。原因として正しいものは？',
        options: ['CORE1 の応答が間違っている', '<code>interface</code> は配列（<code>[ ]</code>）で、<code>[0]</code> で最初の 1 つ（Gi1/0/1）しか見ていない。配列の要素を順に見る', 'JSON では false を読めない', 'Accept のヘッダが違う'],
        answer: 1, explain: 'YANG の list は JSON の配列になります。配列を 1 つのオブジェクトとして扱うと、最初の要素しか見ません（調査メモ ops-api の「よくある誤り」）。<code>for i in data["ietf-interfaces:interfaces"]["interface"]:</code> で全要素の <code>enabled</code> を見ます。' },
      { kind: 'choice', title: 'ステータスコード', q: '次の応答の意味の組み合わせとして正しいものは？ (1) 401　(2) 404',
        options: ['(1) 機器が対応していない YANG モデルの URL　(2) 権限のないユーザ', '(1) 認証できない（ユーザ・パスワードや権限 15 がない）　(2) 機器が対応していない YANG モデルの URL を指定した', '(1) 機器が止まっている　(2) ネットワークに届かない', '(1)(2) とも成功'],
        answer: 1, explain: '401 は認証の失敗、404 は URL のデータがない（機器がそのモデルに対応していない）ときに返ります（RFC 8040、調査メモ ops-api）。接続そのものができないときは、今回のように HTTP のステータスコードが返りません。' },
      { kind: 'multi', title: '運用の決まり', q: 'API を運用で使うときの決まりとして適切なものをすべて選んでください。',
        options: ['API の接続は管理セグメントの自動化サーバからだけ ACL で許可する', '自動化サーバで機器の証明書の確認を無効にしない', 'API のユーザは CLI と同じ権限を持つので、パスワードをスクリプトに直接書かない', 'HTTPS の証明書の設定が面倒なので、ip http server（80）で RESTCONF を使う'],
        answer: [0, 1, 2], explain: 'API の認証情報は CLI と同じ権限を持ちます。RFC 8040 はクライアントが証明書を確かめることを求めています（調査メモ ops-api）。' },
    ],
  };

  // ================================================================ ops-eem: 回線断のときに show を保存する applet のレビュー
  const EEM_CFG = `event manager applet ISP-DOWN
 event track 10 state down
 action 10 syslog msg "track 10 down: saving show output"
 action 120 cli command "show ip route | append flash:isp-down.txt"
 action 13 cli command "enable"
 action 14 cli command "show interfaces GigabitEthernet0/0/0 | append flash:isp-down.txt"`;
  const emLab = {
    id: 'eem-applet-review', stage: 3, level: 3, type: 'ops', time: '25分',
    title: '回線が切れた瞬間の状態を残す EEM の applet をレビューする',
    skills: ['EEM', 'action の順序', 'AAA のコマンド認可', '本番に入れる前の試験'],
    scenario: `
      <p>本社のインターネット接続ルータ HQ-R1 で、ISP への到達性を IP SLA と track 10 で監視しています。数分で回復する回線断が月に何度か起き、担当者がログインしたときには経路表が元に戻っていて調べられません。</p>
      <p>NW 担当 B が、track 10 が down になった瞬間の経路表と IF の状態をフラッシュに保存する applet を作り、レビューを頼んできました。HQ-R1 は TACACS+ でコマンドの認可をしています（<code>aaa authorization commands 15 default group tacacs+</code>）。</p>
      <pre>${EEM_CFG}</pre>`,
    topology: `
   [HQ-R1] Gi0/0/0 ── ISP（IP SLA で 203.0.113.1 を監視、track 10）`,
    tasks: [
      { kind: 'order', title: '実行される順', q: 'この applet の action が実行される順に並べてください。',
        items: ['action 10 syslog msg', 'action 120 cli command "show ip route …"', 'action 13 cli command "enable"', 'action 14 cli command "show interfaces …"'] },
      { kind: 'choice', title: '順序の問題', q: '上の順で実行されると、どうなりますか？ 直し方と合わせて正しいものを選んでください。',
        options: ['問題ない', 'ラベルは英数字の文字列として昇順に並ぶので、120 が 13 より先に実行される。enable の前に show ip route を実行することになる。ラベルを 0010・0020・0030・0040 のように桁をそろえる', 'action は書いた順に実行されるので問題ない', 'ラベルは数字の大きい順に実行される'],
        answer: 1, explain: 'EEM の action はラベルを文字列として並べます。「120」は「13」より前です（Cisco の文書、調査メモ ops-eem）。桁をそろえておけば、後から間に action を足すときも順序が崩れません。' },
      { kind: 'multi', title: 'ほかの指摘', q: 'この applet について、ほかに指摘することをすべて選んでください。',
        options: ['コマンドの認可をしている機器なので、<code>authorization bypass</code> を付けるか認可されるユーザを指定しないと、cli の action が拒否される', '<code>append</code> で追記し続けるとフラッシュの容量を使い切るので、容量の確認と古いファイルの整理を手順に入れる', '出力の長い show の前に <code>term len 0</code> を実行する', 'event track は 1 回しか実行されないので、毎回 applet を作り直す'],
        answer: [0, 1, 2], explain: 'AAA のコマンド認可がある機器では、EEM のコマンドも認可されます。出力の長い show は、EEM がプロンプトの戻りを待つので、先に <code>term len 0</code> を実行します（Cisco の文書）。フラッシュの容量は出典のない一般的な注意です（調査メモ ops-eem）。' },
      { kind: 'choice', title: '試し方', q: '直した applet を本番の HQ-R1 に入れる前に、action が正しく動くか試す方法として最も適切なものは？',
        options: ['ISP の回線を抜いて track 10 を down にする', '同じ action で <code>event none</code> の applet を作り、<code>event manager run</code> で手動で実行して、保存されたファイルを <code>more flash:</code> で確かめる', 'syslog のメッセージを手で送る', '試さずに入れる'],
        answer: 1, explain: '<code>event none</code> の applet は手動でしか動かないので、イベントを起こさずに action だけを試せます（調査メモ ops-eem の確認方法）。' },
      { kind: 'choice', title: '何度も起きるイベント', q: 'NW 担当 B は、IF の up/down の syslog（<code>%LINEPROTO-5-UPDOWN</code>）で同じ保存を行う applet も追加したいと言っています。注意することとして正しいものは？',
        options: ['特にない', 'リンクがフラップすると短い間に何度も実行され、同じ applet が多く同時に動く。<code>ratelimit</code> を付ける。syslog のパターンは OS の版でメッセージが同じか確かめる', 'syslog のイベントは使えない', 'track と syslog の両方は同時に使えない'],
        answer: 1, explain: '何度も起きるイベントに付けるときは、<code>ratelimit</code> で実行の間隔を空けます。パターンは OS の版でメッセージの文字列が違うことがあります（調査メモ ops-eem の「よくある誤り」）。' },
    ],
  };

  // ================================================================ ops-genai: OSPF の切り分けに生成 AI を使う
  const GA_CFG = `hostname BR12-R1
enable secret 9 $9$Wq3mK1x8Rt7nYc$h2ZpX5vB0dQ9sLr4TgE6uJ1kNc8aM3yF7oHw2iVbS0e
snmp-server community Br12mon RO
interface GigabitEthernet0/0/0
 ip address 172.16.12.2 255.255.255.252
 ip ospf hello-interval 5
router ospf 1
 network 172.16.12.0 0.0.0.3 area 0`;
  const gaLab = {
    id: 'genai-ospf-prompt-check', stage: 3, level: 3, type: 'ops', time: '25分',
    title: 'OSPF の隣接の切り分けに、生成 AI の回答を使う前に確かめる',
    skills: ['生成 AI', '送る前のデータの分類', 'プロンプトの 4 要素', 'AI の出力の確かめ方'],
    scenario: `
      <p>拠点ルータ BR12-R1 と本社の HQ-R1 の間で、OSPF の隣接が上がりません。NW 担当 A は、社内で利用を認められた生成 AI（社外のサービス）に、BR12-R1 の設定と <code>show ip ospf interface</code> の出力を貼って原因の候補を聞こうとしています。</p>
      <p>社内の規程: パスワード・鍵・SNMP のコミュニティ・顧客の情報は送らない。ホスト名と社内のアドレスは置き換えてから送る。AI の出力を本番に使うときは、文書か検証環境で確かめ、変更管理のレビューを通す。</p>
      <p>NW 担当 A が貼ろうとしている設定（抜粋）:</p>
      <pre>${GA_CFG}</pre>`,
    topology: `
   [HQ-R1] Gi0/0/3 172.16.12.1 ── WAN ── 172.16.12.2 Gi0/0/0 [BR12-R1]（OSPF の隣接が上がらない）`,
    tasks: [
      { kind: 'table', title: '送る前の分類', q: '規程に従って、次の行をどう扱うかを <code>送らない</code> / <code>置き換える</code> / <code>そのまま</code> で書いてください。',
        rowHead: '設定の行', cols: [{ key: 'k', label: '扱い', placeholder: '送らない / 置き換える / そのまま' }],
        rows: [{ label: 'hostname BR12-R1' }, { label: 'enable secret 9 $9$…' }, { label: 'snmp-server community Br12mon RO' }, { label: 'ip address 172.16.12.2 255.255.255.252' }, { label: 'ip ospf hello-interval 5' }],
        check: rows => {
          const n = v => String(v || '').replace(/[\s　]/g, '');
          const want = ['置き換える', '送らない', '送らない', '置き換える', 'そのまま'], e = {};
          rows.forEach((r, i) => { if (n(r.k) !== want[i]) e[i] = ['ホスト名は置き換える', 'パスワードのハッシュは送らない', 'SNMP のコミュニティは送らない', '社内のアドレスは置き換える（マスクと対向との関係は残す）', '切り分けに要る値で、秘密の情報ではない'][i]; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'hostname: 置き換える　enable secret: 送らない　snmp community: 送らない　ip address: 置き換える　hello-interval: そのまま' },
      { kind: 'choice', title: 'プロンプト', q: 'プロンプトとして最も適切なものは？',
        options: ['「OSPF が動かない。直して」', '「（アドレスとホスト名は置き換え済み）Cisco IOS XE のネットワーク技術者として、次の設定と show の出力から、OSPF の隣接が上がらない原因の候補を挙げて。表で、列は 原因の候補 / 確かめるコマンド / 出力のどこを見るか」', '「この running-config を全部見て、おかしいところを全部教えて」', '「OSPF について詳しく説明して」'],
        answer: 1, explain: 'データの分類（置き換え済みであること）、ペルソナ（どの立場で答えるか）、指示（何をしてほしいか）、出力の形式（表と列）の 4 つの要素がそろっています（CCNA 5.2、調査メモ ops-genai）。出力の形式を決めないと、長い文章が返って必要な情報を探すのに時間がかかります。' },
      { kind: 'choice', title: '出力の確かめ方', q: 'AI の回答に「Cisco IOS の OSPF の Dead の既定値は 30 秒なので、hello-interval 5 なら dead-interval は 15 秒に変わり、相手の 30 秒と合わない」とありました。どうしますか？',
        options: ['AI の回答どおりに対向の dead-interval を 15 にする', '既定値を文書で確かめる（Cisco IOS のブロードキャストとポイントツーポイントは Hello 10 秒・Dead 40 秒）。両端で <code>show ip ospf interface</code> を実行し、Hello と Dead の値を比べる', 'もう一度同じ質問をして、同じ答えなら正しいとする', 'AI の回答は正しいので確かめない'],
        answer: 1, explain: 'Dead の既定値は 40 秒で、30 秒は誤りです。生成 AI は、もっともらしいが誤った内容を自信のある書き方で出すことがあります（NIST AI 600-1 の Confabulation）。値は文書で、状態は両端の機器のコマンドで確かめます。今回は BR12-R1 だけ Hello が 5 秒で、HQ-R1 の 10 秒と合っていません。Hello と Dead の間隔は両端で一致している必要があります（RFC 2328 10.5、調査メモ rt-ospf-adj）。' },
      { kind: 'choice', title: '本番に入れる前', q: 'AI が修正の設定案と手順書の下書きを出しました。本番の作業に使う前にすることとして正しいものは？',
        options: ['AI が作ったものなのでそのまま使う', 'コマンドがこの機種・OS の版にあるかをコマンドリファレンスか検証環境で確かめ、人が作った手順書と同じ変更管理のレビューを通す', 'AI にもう一度確認させれば十分', '夜間ならレビューなしでよい'],
        answer: 1, explain: '生成 AI は機種・OS の版で違うコマンドを混ぜることがあります。人が AI の出力を確かめずに従う（automation bias）ことを避けるため、確認とレビューの手順は人が作ったものと同じにします（調査メモ ops-genai）。' },
      { kind: 'choice', title: 'エージェント型 AI の権限', q: '障害のチケットを受けて、関係する機器の show を集めて原因の候補を出すエージェント型 AI を試すことになりました。権限の決め方として最も適切なものは？',
        options: ['設定変更もできる権限 15 のアカウントを渡す', '読み取りの show だけを実行できるアカウントにし、実行したコマンドを記録する。設定の変更は人が判断し、レビューを通す', '管理者の個人のアカウントを共有する', '権限は AI が自分で決める'],
        answer: 1, explain: 'エージェント型 AI は、ツールを選んで順に実行します（CCNA 5.1）。実行できる操作の範囲を読み取りに絞り、記録を残します（調査メモ ops-genai の「適用箇所と対向で合わせる設定」）。' },
    ],
  };

  NW.addLabs([vsLab, vxLab, clLab, apLab, emLab, gaLab]);
})();
