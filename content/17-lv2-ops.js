// Lv2 の構築・変更・切り分け（Stage 6）: 原因が 2 つある切り分け、移設作業の手順書作成、拠点のゼロからの構築
(function () {

  // ================================================================ 1. 原因が 2 つある切り分け（Lv2）
  // 4F 増床で VLAN 40 を追加。(1) ACC-SW09 に VLAN 40 が作られていない、(2) CORE-SW01 の Vlan40 の IP が 10.1.4.1 の打ち間違い
  const twoCauses = {
    id: 'l2-newfloor-noip', stage: 6, level: 2, type: 'trouble', time: '30分',
    title: '増床した 4F の PC だけ IP アドレスが取れない',
    skills: ['切り分け手法', '複数原因', 'DHCP リレー', 'VLAN'],
    scenario: `
      <p>昨夜、4F 増床の作業で <b>VLAN 40（4F-USER、10.1.40.0/24、GW 10.1.40.1）</b> を追加しました。作業者は CORE-SW01 に VLAN 40 と SVI を作り、4F のアクセススイッチ ACC-SW09 のポートを VLAN 40 に割り当てたと報告しています。</p>
      <p>今朝、「4F の PC がネットワークにつながらない（IP アドレスが 169.254.x.x になる）」と連絡がありました。3F（VLAN 30）は正常です。DHCP サーバ DHCP01（10.1.99.10）には 10.1.40.0/24 のスコープが登録済みです。</p>
      <p>ACC-SW09、CORE-SW01、DHCP01、4F の PC（PC-4F01、ACC-SW09 Gi1/0/1）にログインできます。</p>`,
    topology: `
   [DHCP01 10.1.99.10] ── Vlan99 [CORE-SW01] Gi1/0/9 ── trunk ── Gi1/0/48 [ACC-SW09] Gi1/0/1 ── [PC-4F01]
                                 （Vlan30 / Vlan40 の GW）                    （Gi1/0/1〜40 を VLAN 40 に割り当て）`,
    cli: {
      vars: {},
      devices: {
        'ACC-SW09': {
          suggest: ['show vlan brief', 'show interfaces Gi1/0/1 switchport', 'show interfaces trunk', 'show mac address-table interface Gi1/0/1', 'show logging | include VLAN|vlan'],
          outputs: {
            'show vlan brief': { _: `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi1/0/41, Gi1/0/42, Gi1/0/43, Gi1/0/44
30   3F-USER                          active
99   MGMT                             active`, vlan: `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi1/0/41, Gi1/0/42, Gi1/0/43, Gi1/0/44
30   3F-USER                          active
40   VLAN0040                         active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4 ...（〜Gi1/0/40）
99   MGMT                             active` },
            'show interfaces Gi1/0/1 switchport': { _: `Name: Gi1/0/1
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 40 (Inactive)
Voice VLAN: none`, vlan: `Name: Gi1/0/1
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 40 (VLAN0040)
Voice VLAN: none` },
            'show interfaces trunk': { _: `Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/48    on               802.1q         trunking      999

Port        Vlans allowed on trunk
Gi1/0/48    30,40,99

Port        Vlans allowed and active in management domain
Gi1/0/48    30,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi1/0/48    30,99`, vlan: `Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/48    on               802.1q         trunking      999

Port        Vlans allowed on trunk
Gi1/0/48    30,40,99

Port        Vlans allowed and active in management domain
Gi1/0/48    30,40,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi1/0/48    30,40,99` },
            'show mac address-table interface Gi1/0/1': { _: `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
Total Mac Addresses for this criterion: 0`, vlan: `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  40    a4bb.6d21.4f01    DYNAMIC     Gi1/0/1
Total Mac Addresses for this criterion: 1` },
            'show logging | include VLAN|vlan': `*Dec 11 22:41:07: %SYS-5-CONFIG_I: Configured from console by kato on vty0 (10.1.99.50)
*Dec 11 22:41:07: %SW_VLAN-4-VLAN_NOT_EXIST: Access VLAN 40 does not exist on Gi1/0/1-40. Ports will be inactive until the VLAN is created.`,
            'show running-config interface Gi1/0/1': `interface GigabitEthernet1/0/1
 description 4F-01
 switchport access vlan 40
 switchport mode access
 spanning-tree portfast
end`,
          },
        },
        'CORE-SW01': {
          suggest: ['show ip interface brief | include Vlan', 'show ip interface Vlan40 | include address|Helper', 'show ip interface Vlan30 | include address|Helper', 'show interfaces trunk', 'show mac address-table vlan 40', 'show running-config interface Vlan40'],
          outputs: {
            'show ip interface brief | include Vlan': (a) => `Vlan30                 10.1.30.1       YES NVRAM  up                    up
Vlan40                 ${a.has('svi') ? '10.1.40.1 ' : '10.1.4.1  '}      YES manual up                    up
Vlan99                 10.1.99.1       YES NVRAM  up                    up`,
            'show ip interface Vlan40 | include address|Helper': (a) => `  Internet address is ${a.has('svi') ? '10.1.40.1/24' : '10.1.4.1/24'}
  Broadcast address is 255.255.255.255
  Helper address is 10.1.99.10`,
            'show ip interface Vlan30 | include address|Helper': `  Internet address is 10.1.30.1/24
  Broadcast address is 255.255.255.255
  Helper address is 10.1.99.10`,
            'show running-config interface Vlan40': (a) => `interface Vlan40
 description 4F-USER
 ip address ${a.has('svi') ? '10.1.40.1' : '10.1.4.1'} 255.255.255.0
 ip helper-address 10.1.99.10
end`,
            'show interfaces trunk': `Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/9     on               802.1q         trunking      999

Port        Vlans allowed on trunk
Gi1/0/9     30,40,99

Port        Vlans allowed and active in management domain
Gi1/0/9     30,40,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi1/0/9     30,40,99`,
            'show mac address-table vlan 40': (a) => a.has('vlan') ? `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  40    a4bb.6d21.4f01    DYNAMIC     Gi1/0/9
Total Mac Addresses for this criterion: 1` : `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
Total Mac Addresses for this criterion: 0`,
            'show vlan brief': `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active
30   3F-USER                          active
40   4F-USER                          active
99   SERVER                           active    Gi1/0/20`,
          },
        },
        'DHCP01': {
          type: 'linux', prompt: 'admin@dhcp01:~',
          suggest: ['tail -n 6 /var/log/dhcpd.log', 'grep -A3 "subnet 10.1.40.0" /etc/dhcp/dhcpd.conf'],
          outputs: {
            'tail -n 6 /var/log/dhcpd.log': (a) => !a.has('vlan') ? `Dec 12 08:55:02 dhcp01 dhcpd[812]: DHCPDISCOVER from 3c:22:fb:30:11:08 via 10.1.30.1
Dec 12 08:55:02 dhcp01 dhcpd[812]: DHCPOFFER on 10.1.30.57 to 3c:22:fb:30:11:08 via 10.1.30.1
Dec 12 08:55:03 dhcp01 dhcpd[812]: DHCPREQUEST for 10.1.30.57 from 3c:22:fb:30:11:08 via 10.1.30.1
Dec 12 08:55:03 dhcp01 dhcpd[812]: DHCPACK on 10.1.30.57 to 3c:22:fb:30:11:08 via 10.1.30.1
（3F の PC の更新だけ。4F の PC からの DISCOVER は 1 件も届いていない）` : !a.has('svi') ? `Dec 12 09:12:40 dhcp01 dhcpd[812]: DHCPDISCOVER from a4:bb:6d:21:4f:01 via 10.1.4.1: network 10.1.4.0/24: no free leases
Dec 12 09:12:44 dhcp01 dhcpd[812]: DHCPDISCOVER from a4:bb:6d:21:4f:01 via 10.1.4.1: network 10.1.4.0/24: no free leases
Dec 12 09:12:52 dhcp01 dhcpd[812]: DHCPDISCOVER from a4:bb:6d:21:4f:01 via 10.1.4.1: network 10.1.4.0/24: no free leases
（10.1.4.0/24 のスコープは登録されていない）` : `Dec 12 09:20:11 dhcp01 dhcpd[812]: DHCPDISCOVER from a4:bb:6d:21:4f:01 via 10.1.40.1
Dec 12 09:20:11 dhcp01 dhcpd[812]: DHCPOFFER on 10.1.40.21 to a4:bb:6d:21:4f:01 via 10.1.40.1
Dec 12 09:20:12 dhcp01 dhcpd[812]: DHCPREQUEST for 10.1.40.21 from a4:bb:6d:21:4f:01 via 10.1.40.1
Dec 12 09:20:12 dhcp01 dhcpd[812]: DHCPACK on 10.1.40.21 to a4:bb:6d:21:4f:01 via 10.1.40.1`,
            'grep -A3 "subnet 10.1.40.0" /etc/dhcp/dhcpd.conf': `subnet 10.1.40.0 netmask 255.255.255.0 {
  range 10.1.40.21 10.1.40.220;
  option routers 10.1.40.1;
}`,
          },
        },
        'PC-4F01': {
          type: 'pc',
          suggest: ['ipconfig', 'ipconfig /renew', 'ping 10.1.40.1'],
          outputs: {
            'ipconfig': (a) => a.has('vlan') && a.has('svi') ? '   IPv4 Address. . . . . . . . . . . : 10.1.40.21\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 10.1.40.1' : '   Autoconfiguration IPv4 Address. . : 169.254.77.12\n   Subnet Mask . . . . . . . . . . . : 255.255.0.0\n   Default Gateway . . . . . . . . . :',
            'ipconfig /renew': (a) => a.has('vlan') && a.has('svi') ? '   IPv4 Address. . . . . . . . . . . : 10.1.40.21\n   Default Gateway . . . . . . . . . : 10.1.40.1' : 'An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.',
            'ping 10.1.40.1': (a) => a.has('vlan') && a.has('svi') ? 'Reply from 10.1.40.1: bytes=32 time=1ms TTL=255\nReply from 10.1.40.1: bytes=32 time<1ms TTL=255\n\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),' : 'PING: transmit failed. General failure.\n（IP アドレスが 169.254.x.x のため、10.1.40.1 へは送れません）',
          },
        },
      },
      fixes: [
        { id: 'vlan', device: 'ACC-SW09', all: [/^vlan 40$/] },
        { id: 'svi', device: 'CORE-SW01', all: [/^int\S* vlan40 \/ ip add\S* 10\.1\.40\.1 255\.255\.255\.0$/] },
      ],
      traps: [
        { id: 'helper', device: 'CORE-SW01', match: /^int\S* vlan40 \/ no ip helper/, message: 'helper-address を消すと、VLAN 40 の DHCP 要求はサーバに届かなくなります。' },
      ],
    },
    tasks: [
      { kind: 'locate', title: '1 つ目の原因', q: '各機器で調べ、PC-4F01 の DHCP 要求が DHCP01 に 1 件も届いていない原因の設定・状態がある機器を選び、箇所と内容を書いてください。',
        device: 'ACC-SW09', where: [/vlan ?40|VLAN40/i, /(ない|無い|存在|作|未作成|inactive|定義)/i],
        answerText: 'ACC-SW09 に VLAN 40 が作られていない（Gi1/0/1〜40 は Access VLAN 40 (Inactive)、トランクでも active に 40 がない）',
        hint: 'ACC-SW09 のトランクの「allowed」と「allowed and active」の違いに注目。',
        explain: 'アクセスポートに存在しない VLAN を割り当てると、ポートは inactive になり通信しません。トランクの allowed に 40 があっても、スイッチに VLAN 40 がなければ「allowed and active」には出ません。CORE-SW01 で VLAN 40 の MAC が 0 件なのも同じ理由です。' },
      { kind: 'fix', title: '1 つ目の修正', q: 'ACC-SW09 に VLAN 40 を作り（名前は 4F-USER）、PC-4F01 の MAC が VLAN 40 で学習されることを確認してください。',
        fixes: ['vlan'], verify: { cmd: /^show (mac address-table|vlan brief|interfaces gi1\/0\/1 switchport)/, label: '<code>show mac address-table interface Gi1/0/1</code> や <code>show vlan brief</code>' },
        failMsg: 'ACC-SW09 に VLAN 40 がまだありません。',
        explain: '<pre>conf t\n vlan 40\n  name 4F-USER\nend\nwrite memory</pre>VLAN を作ると、inactive だったポートが VLAN 40 で動き始めます。' },
      { kind: 'locate', title: '2 つ目の原因', q: 'VLAN 40 は通るようになりましたが、PC-4F01 はまだ IP アドレスを取れません（<code>ipconfig /renew</code> で確かめる）。もう 1 つの原因の設定・状態がある機器を選び、箇所と内容を書いてください。',
        device: 'CORE-SW01', where: [/vlan ?40|svi|ip ?address|アドレス|IP/i, /10\.1\.4\.1|4\.1|打ち間違|間違|誤/i],
        answerText: 'CORE-SW01 の Vlan40 の IP アドレスが 10.1.4.1/24 になっている（正しくは 10.1.40.1/24）。リレーが 10.1.4.1 を付けて転送するため、DHCP01 は 10.1.4.0/24 のスコープを探して払い出せない',
        hint: 'DHCP01 のログに、要求がどこ経由（via）で届いているかが出ています。',
        explain: 'DHCP リレーは、受けた SVI のアドレス（giaddr）を付けてサーバに転送し、サーバは giaddr でスコープを選びます。SVI が 10.1.4.1 だと、サーバは 10.1.4.0/24 のスコープを探して見つからず、応答しません。1 つ目を直す前はログに何も出ていなかったので、この原因は 1 つ目を直して初めて見えるようになりました。' },
      { kind: 'fix', title: '2 つ目の修正と最終確認', q: 'CORE-SW01 の Vlan40 のアドレスを直し、PC-4F01 で <code>ipconfig /renew</code> の後に GW へ ping して確認してください。両方の機器で保存も忘れずに。',
        fixes: ['vlan', 'svi'], verify: { device: 'PC-4F01', cmd: /^ping 10\.1\.40\.1$/, label: 'PC-4F01 で <code>ipconfig /renew</code> と <code>ping 10.1.40.1</code>' }, save: 'CORE-SW01', noTrap: ['helper'],
        failMsg: 'CORE-SW01 の Vlan40 のアドレスがまだ 10.1.4.1 です。',
        explain: '<pre>conf t\n interface Vlan40\n  ip address 10.1.40.1 255.255.255.0\nend\nwrite memory</pre><code>ip address</code> を入れ直すと、古いアドレスは置き換わります（secondary を付けない限り 2 つにはなりません）。' },
      { kind: 'choice', title: '報告', q: '利用者への復旧報告と、作業者へのフィードバックとして、最も適切なものはどれですか？',
        options: ['「VLAN 40 の設定漏れを直しました」とだけ報告する', '原因は 2 つ（ACC-SW09 に VLAN 40 がない、CORE-SW01 の Vlan40 のアドレス誤り）と報告し、作業手順書の事後確認に「新 VLAN の端末で IP 取得と GW への ping」を入れるよう作業者に伝える', '作業者に、次からは作業を 2 人でやるよう伝える', '1 つ目を直した時点で一度「復旧しました」と報告する'],
        answer: 1,
        explain: '原因が複数あったときは、すべてを報告します。1 つだけ書くと、同じ作業の別の箇所で同じ誤りが残っていても気付けません。今回の 2 つはどちらも、作業後に新 VLAN の端末で IP を取れるかを 1 回確かめれば作業中に見つかりました。再発防止は「人を増やす」より「確認を手順に入れる」が先です。' },
    ],
  };

  // ================================================================ 2. 移設作業の手順書を書く（Lv2）
  const procLab = {
    id: 'ops-uplink-move-procedure', stage: 6, level: 2, type: 'ops', time: '35分',
    title: 'アップリンクを 10G ポートへ移す作業の手順書を書く',
    skills: ['作業手順書の作成', '事前確認・事後確認', '切り戻し', '判断基準'],
    scenario: `
      <p>ACC-SW07（2F）の CORE-SW01 向けアップリンクを、1G から 10G に上げます。CORE-SW01 に増設した 10G ラインカードの <b>Te2/0/7</b> と、ACC-SW07 に挿した 10G モジュールの <b>Te1/1/1</b> を新しいケーブルでつなぎ、今の Gi1/0/7 ⇔ Gi1/0/49 は使わなくなります。CORE-SW02 向けのアップリンクはそのままです。</p>
      <p>あなたはこの作業の手順書を書く担当です（作業は来週の夜間、別の担当者と現地の作業員が行います）。各機器で今の設定と状態を調べてから書いてください。</p>
      <div class="card" style="background:#f8fafc"><b>決まっていること</b><ul>
        <li>作業枠: 12/17（木）22:00〜23:00。2F は夜間も 24 時間稼働の監視端末がある</li>
        <li>新しいケーブル（LC-LC、OM4、3m）とモジュールは手配済み。作業員はラック前で待機し、チャットで指示を受ける</li>
        <li>手順書の雛形: 概要（目的・日時・影響）/ 事前確認 / 作業手順 / 事後確認 / 切り戻し（判断基準・手順）</li></ul></div>`,
    topology: `
   [CORE-SW01] Gi1/0/7 (1G) ──── Gi1/0/49 [ACC-SW07] Gi1/0/50 ──── Gi1/0/7 (1G) [CORE-SW02]
               Te2/0/7 (10G) ┄┄┄┄ Te1/1/1        （┄┄ が今回つなぐ新しいリンク）`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show running-config interface Gi1/0/7', 'show running-config interface Te2/0/7', 'show interfaces Te2/0/7 status', 'show interfaces Te2/0/7 transceiver', 'show spanning-tree vlan 10 | include Root|Gi1/0/7'],
          outputs: {
            'show running-config interface Gi1/0/7': `interface GigabitEthernet1/0/7
 description DL-ACC-SW07
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,30,99
 switchport mode trunk
 storm-control broadcast level 5.00
end`,
            'show running-config interface Te2/0/7': `interface TenGigabitEthernet2/0/7
 shutdown
end`,
            'show interfaces Te2/0/7 status': `Port      Name               Status       Vlan       Duplex  Speed Type
Te2/0/7                      disabled     1            full    10G SFP-10GBase-SR`,
            'show interfaces Te2/0/7 transceiver': `Port       Temperature  Voltage  Current   Tx Power  Rx Power
           (Celsius)    (Volts)  (mA)      (dBm)     (dBm)
---------  -----------  -------  --------  --------  --------
Te2/0/7      31.2        3.29      6.8      N/A       N/A     （shutdown 中）`,
            'show spanning-tree vlan 10 | include Root|Gi1/0/7': `  Root ID    Priority    24586
             This bridge is the root
Gi1/0/7             Desg FWD 4         128.7    P2p`,
          },
        },
        'ACC-SW07': {
          suggest: ['show running-config interface Gi1/0/49', 'show running-config interface Te1/1/1', 'show interfaces status | include Gi1/0/49|Gi1/0/50|Te1/1/1', 'show spanning-tree vlan 10', 'show mac address-table count', 'show interfaces Te1/1/1 transceiver'],
          outputs: {
            'show running-config interface Gi1/0/49': `interface GigabitEthernet1/0/49
 description UL-CORE-SW01
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,30,99
 switchport mode trunk
end`,
            'show running-config interface Te1/1/1': `interface TenGigabitEthernet1/1/1
end`,
            'show interfaces status | include Gi1/0/49|Gi1/0/50|Te1/1/1': `Gi1/0/49  UL-CORE-SW01       connected    trunk        full   1000 1000BaseSX SFP
Gi1/0/50  UL-CORE-SW02       connected    trunk        full   1000 1000BaseSX SFP
Te1/1/1                      notconnect   1            full    10G SFP-10GBase-SR`,
            'show spanning-tree vlan 10': `VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     00a3.8e11.1000
             Cost        4
             Port        49 (GigabitEthernet1/0/49)

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Gi1/0/1             Desg FWD 4         128.1    P2p Edge
Gi1/0/49            Root FWD 4         128.49   P2p
Gi1/0/50            Altn BLK 4         128.50   P2p`,
            'show mac address-table count': `Mac Entries for Vlan 10:   Dynamic Address Count: 38
Mac Entries for Vlan 20:   Dynamic Address Count: 6
Mac Entries for Vlan 30:   Dynamic Address Count: 35
Total Mac Addresses for this criterion: 79`,
            'show interfaces Te1/1/1 transceiver': `Port       Temperature  Voltage  Current   Tx Power  Rx Power
           (Celsius)    (Volts)  (mA)      (dBm)     (dBm)
---------  -----------  -------  --------  --------  --------
Te1/1/1      29.8        3.30      6.5      -2.4      -40.0   （ケーブル未接続）`,
          },
        },
        'CORE-SW02': {
          suggest: ['show interfaces Gi1/0/7 status', 'show spanning-tree vlan 10 | include Root|Gi1/0/7'],
          outputs: {
            'show interfaces Gi1/0/7 status': `Port      Name               Status       Vlan       Duplex  Speed Type
Gi1/0/7   DL-ACC-SW07        connected    trunk        full   1000 1000BaseSX SFP`,
            'show spanning-tree vlan 10 | include Root|Gi1/0/7': `  Root ID    Priority    24586
             Address     00a3.8e11.1000
             Cost        2
             Port        1 (Port-channel1)
Gi1/0/7             Desg FWD 4         128.7    P2p`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: '新しいポートに入れる設定', q: '今のポートの設定を調べ、新しいポートに入れる値を記入してください（VLAN は 10,20,30 のように書く）。',
        rowHead: '項目', cols: [{ key: 'core', label: 'CORE-SW01 Te2/0/7' }, { key: 'acc', label: 'ACC-SW07 Te1/1/1' }],
        rows: [{ label: 'description' }, { label: 'ネイティブ VLAN' }, { label: '許可 VLAN（allowed）' }, { label: 'その他の設定' }],
        check: rows => {
          const n = v => String(v).replace(/\s/g, '').toUpperCase(); const errors = {};
          if (n(rows[0].core) !== 'DL-ACC-SW07' || n(rows[0].acc) !== 'UL-CORE-SW01') errors[0] = '今のポートの description と同じ名前にする';
          if (n(rows[1].core) !== '999' || n(rows[1].acc) !== '999') errors[1] = 'show running-config の native vlan を見る';
          if (n(rows[2].core) !== '10,20,30,99' || n(rows[2].acc) !== '10,20,30,99') errors[2] = '管理 VLAN も含め、今の許可 VLAN をそのまま写す';
          if (!/STORM|ストーム/i.test(rows[3].core) || !/(なし|無し|ない|NONE|-|－)/i.test(rows[3].acc)) errors[3] = '両側の今のポートの設定を 1 行ずつ見比べる（CORE-SW01 側にだけある行がある）';
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: 'description: DL-ACC-SW07 / UL-CORE-SW01、native: 999 / 999、allowed: 10,20,30,99 / 10,20,30,99、その他: CORE-SW01 側に storm-control broadcast level 5.00 / ACC-SW07 側はなし',
        explain: '新しいポートの設定は、記憶や設計書からではなく、今動いているポートの running-config から写します。storm-control のように「誰かが後から足した 1 行」は設計書に載っていないことが多く、写し漏れると移設後に保護がなくなります。' },
      { kind: 'order', title: '作業の流れ', q: '作業手順の大きな流れを、正しい順に並べてください。',
        items: ['事前確認: 両アップリンクの状態、STP（Root ポートと Altn）、MAC 数、監視端末への ping を記録する', '新しいポート（両側）に今のポートと同じ設定を入れ、no shutdown する', '作業員に Gi1/0/49 のケーブルを抜いてもらい、新しいケーブルで Te1/1/1 ⇔ Te2/0/7 をつないでもらう', '事後確認: 10G でリンクアップ、Te1/1/1 が STP の Root ポート、MAC 数と ping が事前と同じ', '使わなくなった Gi1/0/7・Gi1/0/49 を shutdown して description を変え、両側で保存する'],
        explain: '新しいポートの設定はケーブルをつなぐ前に入れておきます。旧ポートを先に shutdown しても、CORE-SW02 側に切り替わるので通信は続きますが、新リンクで問題が起きたときに戻す先を自分で止めることになります。旧ポートは新リンクの事後確認が終わってから止めます。' },
      { kind: 'multi', title: '切り戻しの判断基準', q: '手順書の「切り戻しの判断基準」に書くべきものをすべて選んでください。',
        options: ['新しいリンクが、ケーブルをつないでから 15 分たってもアップしない', '事後確認で監視端末への ping が失敗する、または MAC 数が事前より明らかに少ない', '新しいリンクの入力エラー（CRC）が増え続けている', '使わなくなった Gi1/0/49 の description がまだ古い名前のまま', 'ケーブルを抜いたときに ping が 1 回だけ落ちた（手順書に書いた想定どおりの瞬断）'],
        answer: [0, 1, 2],
        explain: '判断基準は、作業者が迷わず決められるよう、数値や時間で書きます。description は作業の続きで直すもので、切り戻す理由ではありません。ケーブルを抜いた瞬間は RSTP が CORE-SW02 側に切り替えるので、ping が 1 回落ちる程度は想定内です。想定内の影響は手順書の「影響」に書いておくと、作業者が慌てずに済みます。' },
      { kind: 'design', title: '手順書を書く', q: '雛形に沿って、作業手順書を書いてください（コマンドは全文、確認は「何を見て、どうなっていれば OK か」まで）。',
        placeholder: '概要 / 事前確認 / 作業手順 / 事後確認 / 切り戻し',
        points: [
          { label: '影響（ケーブル差し替え時に瞬断、CORE-SW02 側で通信継続）と作業枠', kw: /(瞬断|切り替わ|切替|影響)/ },
          { label: '事前確認のコマンドと記録する値（STP の Root/Altn、MAC 数 79、ping）', kw: /(spanning-tree|STP|mac address-table|MAC)/i },
          { label: '投入コマンドの全文（両側、storm-control 含む）', kw: /(switchport trunk allowed vlan 10,20,30,99[\s\S]*storm-control|storm-control[\s\S]*switchport trunk allowed vlan 10,20,30,99)/i },
          { label: '作業員への依頼内容（どのケーブルを抜き、どこからどこへつなぐか）', kw: /(Gi1\/0\/49|1\/0\/49)[\s\S]*(Te1\/1\/1|Te2\/0\/7)|(Te1\/1\/1|Te2\/0\/7)[\s\S]*(Gi1\/0\/49|抜)/i },
          { label: '事後確認の合格基準（10G で connected、Te1/1/1 が Root FWD、MAC 数・ping が事前と同じ）', kw: /(10G|Root|ルート)[\s\S]*(MAC|ping|疎通)|(MAC|ping|疎通)[\s\S]*(10G|Root)/i },
          { label: '切り戻しの判断基準（時間・数値）と手順（ケーブルを Gi1/0/49 に戻す）', kw: /(切り戻|切戻|戻す)[\s\S]*(分|時|基準|判断)|(分|時|基準|判断)[\s\S]*(切り戻|切戻)/ },
        ],
        model: `<pre>■ 概要
  目的: ACC-SW07 の CORE-SW01 向けアップリンクを 1G → 10G に変更
  日時: 12/17（木）22:00〜23:00（切り戻し判断 22:40）
  影響: ケーブル差し替え時に 2F で 1 秒未満の瞬断（RSTP で CORE-SW02 側に切り替わる）。以後、通信は継続

■ 事前確認（結果を記録）
  ACC-SW07: show interfaces status | include Gi1/0/49|Gi1/0/50|Te1/1/1
            → Gi1/0/49・50 connected、Te1/1/1 notconnect
            show spanning-tree vlan 10 → Gi1/0/49 Root FWD、Gi1/0/50 Altn BLK
            show mac address-table count → 合計 79（VLAN 10: 38 / 20: 6 / 30: 35）
  監視サーバ: 2F 監視端末 10.2.10.250 へ ping OK
  CORE-SW02: show interfaces Gi1/0/7 status → connected（切り替わり先があること）

■ 作業手順
  1. CORE-SW01
     interface TenGigabitEthernet2/0/7
      description DL-ACC-SW07
      switchport trunk native vlan 999
      switchport trunk allowed vlan 10,20,30,99
      switchport mode trunk
      storm-control broadcast level 5.00
      no shutdown
  2. ACC-SW07
     interface TenGigabitEthernet1/1/1
      description UL-CORE-SW01
      switchport trunk native vlan 999
      switchport trunk allowed vlan 10,20,30,99
      switchport mode trunk
  3. 作業員に依頼: ACC-SW07 Gi1/0/49 のケーブル（タグ UL-CORE-SW01）を抜く。
     新しいケーブルで ACC-SW07 Te1/1/1 ⇔ CORE-SW01 Te2/0/7 をつなぐ。ランプが緑になったら連絡
  4. 事後確認（下記）が OK なら、旧ポートを止める
     CORE-SW01: interface Gi1/0/7 / description unused / shutdown
     ACC-SW07 : interface Gi1/0/49 / description unused / shutdown
  5. 両側で write memory

■ 事後確認（合格基準）
  show interfaces status → Te1/1/1 connected、full、10G
  show interfaces Te1/1/1 transceiver → Rx -1.0〜-9.9 dBm の範囲内
  show spanning-tree vlan 10 → Te1/1/1 Root FWD（コスト 2）、Gi1/0/50 Altn BLK
  show mac address-table count → 事前（79）と同程度
  show interfaces Te1/1/1 | include CRC → 5 分見て増えないこと
  監視端末 10.2.10.250 へ ping OK

■ 切り戻し
  判断基準: ケーブル接続から 15 分たってもリンクアップしない／ping NG／MAC 数が事前の 9 割未満／CRC が増え続ける。22:40 時点で事後確認が終わっていなければ切り戻す
  手順: 作業員に新しいケーブルを抜いて、元のケーブルを Gi1/0/49 に戻してもらう
        → Gi1/0/49 Root FWD・MAC 数・ping を確認 → Te2/0/7・Te1/1/1 を shutdown</pre>` },
    ],
  };

  // ================================================================ 3. 拠点をゼロから構築する（Lv2）
  // パラメータシートから ACC-SW01 / CORE-SW01 / BR-RT01 を設定する。入力した設定から状態を組み立て、show と疎通を計算する
  const B = (function () {
    const ip2n = a => a.split('.').reduce((x, o) => (x * 256) + (+o), 0) >>> 0;
    const inNet = (ip, net, wc) => ((ip2n(ip) & ~ip2n(wc)) >>> 0) === ((ip2n(net) & ~ip2n(wc)) >>> 0);
    const RT_IFS = ['gi0/0/0', 'gi0/0/1'];
    function st(sim) {
      if (!sim.vars.c) {
        const sw = () => ({ vlans: [1], ifs: {}, ipRouting: false, ospf: [], defOrig: false, routes: [], acl: {}, nat: null });
        sim.vars.c = { 'ACC-SW01': sw(), 'CORE-SW01': sw(), 'BR-RT01': sw() };
        for (const n of RT_IFS) sim.vars.c['BR-RT01'].ifs[n] = { shut: true, routed: true };
        sim.vars.c['BR-RT01'].ipRouting = true;
        sim.vars.renew = {};
      }
      return sim.vars.c;
    }
    const IF = (c, n) => c.ifs[n] || (c.ifs[n] = { shut: false });
    function vlist(str, base) {
      const out = new Set(base || []);
      for (const part of str.split(',')) {
        const m = part.trim().match(/^(\d+)(?:-(\d+))?$/); if (!m) continue;
        for (let v = +m[1]; v <= +(m[2] || m[1]); v++) out.add(v);
      }
      return [...out].sort((a, b) => a - b);
    }
    function ifsOf(ctx) {
      const r = ctx.replace(/^int\S*\s+(range\s+)?/, '');
      const res = [];
      for (const part of r.split(/\s*,\s*/)) {
        const m = part.match(/^([a-z]+(?:\d+\/)*)(\d+)\s*-\s*(?:[a-z]+(?:\d+\/)*)?(\d+)$/);
        if (m) { for (let k = +m[2]; k <= +m[3]; k++) res.push(m[1] + k); }
        else if (/^[a-z]+[\d\/.]+$/.test(part)) res.push(part);
      }
      return res;
    }
    function apply(sim, dev, full, line, ctx) {
      const all = st(sim); const c = all[dev]; if (!c) return;
      const l = line;
      if (!ctx) {
        let m;
        if ((m = l.match(/^vlan ([\d,\-]+)$/))) c.vlans = vlist(m[1], c.vlans);
        else if ((m = l.match(/^no vlan (\d+)$/))) c.vlans = c.vlans.filter(v => v !== +m[1]);
        else if (/^ip routing$/.test(l)) c.ipRouting = true;
        else if (/^no ip routing$/.test(l)) c.ipRouting = false;
        else if ((m = l.match(/^ip route ([\d.]+) ([\d.]+) ([\d.]+)$/))) c.routes.push({ net: m[1], mask: m[2], nh: m[3] });
        else if ((m = l.match(/^access-list (\d+) permit ([\d.]+) ([\d.]+)$/))) (c.acl[m[1]] = c.acl[m[1]] || []).push({ net: m[2], wc: m[3] });
        else if ((m = l.match(/^ip nat inside source list (\d+) interface (\S+)( overload)?$/))) c.nat = { list: m[1], iface: m[2], overload: !!m[3] };
        return;
      }
      if (/^ro\S* ospf/.test(ctx)) {
        let m;
        if ((m = l.match(/^network ([\d.]+) ([\d.]+) area (\d+)$/))) c.ospf.push({ net: m[1], wc: m[2], area: +m[3] });
        else if (/^default-information originate/.test(l)) c.defOrig = true;
        return;
      }
      if (/^int/.test(ctx)) {
        for (const n of ifsOf(ctx)) {
          const i = IF(c, n); let m;
          if ((m = l.match(/^sw\S* mode (access|trunk)$/))) i.mode = m[1];
          else if ((m = l.match(/^sw\S* access vlan (\d+)$/))) i.access = +m[1];
          else if ((m = l.match(/^sw\S* trunk allowed vlan add ([\d,\-]+)$/))) i.allowed = vlist(m[1], i.allowed || []);
          else if ((m = l.match(/^sw\S* trunk allowed vlan ([\d,\-]+)$/))) i.allowed = vlist(m[1]);
          else if ((m = l.match(/^sw\S* trunk native vlan (\d+)$/))) i.native = +m[1];
          else if (/^no sw\S*$/.test(l)) i.routed = true;
          else if (/^sw\S*$/.test(l)) i.routed = false;
          else if ((m = l.match(/^ip add\S* ([\d.]+) ([\d.]+)$/))) { i.ip = m[1]; i.mask = m[2]; }
          else if ((m = l.match(/^ip helper-address ([\d.]+)$/))) i.helper = m[1];
          else if (/^shut\S*$/.test(l)) i.shut = true;
          else if (/^no shut\S*$/.test(l)) i.shut = false;
          else if (/^ip nat inside$/.test(l)) i.nat = 'inside';
          else if (/^ip nat outside$/.test(l)) i.nat = 'outside';
          else if ((m = l.match(/^desc\S* (.+)$/))) i.desc = m[1];
        }
      }
    }
    // ---- 評価
    const allows = (i, v) => i && i.mode === 'trunk' && !i.shut && (!i.allowed || i.allowed.includes(v));
    const ifOk = (i, ip, mask) => i && !i.shut && i.ip === ip && i.mask === mask;
    function l2(sim, v, port) {
      const { 'ACC-SW01': a, 'CORE-SW01': c } = st(sim);
      const p = a.ifs[port];
      return a.vlans.includes(v) && p && p.access === v && p.mode !== 'trunk' && allows(a.ifs['gi1/0/48'], v) && allows(c.ifs['gi1/0/1'], v) && c.vlans.includes(v);
    }
    const GW = { 10: '10.20.10.1', 20: '10.20.20.1', 99: '10.20.99.1' };
    function svi(sim, v) { const c = st(sim)['CORE-SW01']; return ifOk(c.ifs['vlan' + v], GW[v], '255.255.255.0'); }
    function server(sim) { const c = st(sim)['CORE-SW01']; const p = c.ifs['gi1/0/10']; return c.vlans.includes(99) && p && p.access === 99 && p.mode !== 'trunk' && svi(sim, 99); }
    function dhcp(sim, v, port) {
      const c = st(sim)['CORE-SW01'];
      return l2(sim, v, port) && svi(sim, v) && c.ifs['vlan' + v].helper === '10.20.99.10' && server(sim) && c.ipRouting;
    }
    const covers = (ospf, ip) => ospf.find(o => inNet(ip, o.net, o.wc));
    function nbr(sim) {
      const { 'CORE-SW01': c, 'BR-RT01': r } = st(sim);
      const ci = c.ifs['gi1/0/24'], ri = r.ifs['gi0/0/1'];
      if (!(ci && ci.routed && ifOk(ci, '10.20.255.1', '255.255.255.252') && c.ipRouting && ifOk(ri, '10.20.255.2', '255.255.255.252'))) return false;
      const a = covers(c.ospf, '10.20.255.1'), b = covers(r.ospf, '10.20.255.2');
      return !!(a && b && a.area === b.area);
    }
    function wanUp(sim) { const r = st(sim)['BR-RT01']; return ifOk(r.ifs['gi0/0/0'], '203.0.113.2', '255.255.255.252'); }
    function rtDefault(sim) { const r = st(sim)['BR-RT01']; return wanUp(sim) && r.routes.some(x => x.net === '0.0.0.0' && x.mask === '0.0.0.0' && x.nh === '203.0.113.1'); }
    function coreDefault(sim) { return nbr(sim) && rtDefault(sim) && st(sim)['BR-RT01'].defOrig; }
    function advertised(sim, v) { const c = st(sim)['CORE-SW01']; return nbr(sim) && svi(sim, v) && !!covers(c.ospf, GW[v]); }
    function nat(sim, src) {
      const r = st(sim)['BR-RT01'];
      if (!(r.nat && r.nat.overload && r.nat.iface === 'gi0/0/0')) return false;
      if (!(r.ifs['gi0/0/1'].nat === 'inside' && r.ifs['gi0/0/0'].nat === 'outside')) return false;
      return (r.acl[r.nat.list] || []).some(e => inNet(src, e.net, e.wc));
    }
    const PCS = { 'PC-A': { v: 10, port: 'gi1/0/1', ip: '10.20.10.101' }, 'PC-B': { v: 20, port: 'gi1/0/21', ip: '10.20.20.101' } };
    function inet(sim, pc) { const p = PCS[pc]; return dhcp(sim, p.v, p.port) && coreDefault(sim) && advertised(sim, p.v) && nat(sim, p.ip); }
    function hasIp(sim, pc) { const p = PCS[pc]; return sim.vars.renew && sim.vars.renew[pc] && dhcp(sim, p.v, p.port); }
    return { st, apply, l2, svi, server, dhcp, nbr, wanUp, rtDefault, coreDefault, advertised, nat, inet, hasIp, PCS, GW };
  })();

  // ---- show 出力
  const pad = (s, n) => (s + ' '.repeat(n)).slice(0, n);
  const vstr = a => a && a.length ? a.join(',') : '1-4094';
  const VNAME = { 1: 'default', 10: 'SALES', 20: 'ENG', 99: 'SERVER' };
  function showVlan(sim, dev) {
    const c = B.st(sim)[dev];
    const ports = v => Object.entries(c.ifs).filter(([n, i]) => /^gi/.test(n) && !i.routed && i.mode !== 'trunk' && (i.access || 1) === v).map(([n]) => n.replace('gi', 'Gi'));
    const short = a => a.length > 4 ? a.slice(0, 4).join(', ') + ` ...（${a.length} ポート）` : a.join(', ');
    return 'VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n' +
      c.vlans.map(v => `${pad(String(v), 5)}${pad(VNAME[v] && v !== 1 ? VNAME[v] : (v === 1 ? 'default' : 'VLAN' + String(v).padStart(4, '0')), 33)}active    ${v === 1 ? '（未設定のポート）' : short(ports(v))}`).join('\n') +
      (Object.values(c.ifs).some(i => i.access && !c.vlans.includes(i.access)) ? '\n% 存在しない VLAN を割り当てたポートがあります（そのポートは inactive）' : '');
  }
  function showTrunk(sim, dev) {
    const c = B.st(sim)[dev];
    const t = Object.entries(c.ifs).filter(([, i]) => i.mode === 'trunk' && !i.shut);
    if (!t.length) return '（trunk のポートはありません）';
    const N = n => n.replace('gi', 'Gi');
    return 'Port        Mode             Encapsulation  Status        Native vlan\n' + t.map(([n, i]) => `${pad(N(n), 12)}on               802.1q         trunking      ${i.native || 1}`).join('\n') +
      '\n\nPort        Vlans allowed on trunk\n' + t.map(([n, i]) => `${pad(N(n), 12)}${vstr(i.allowed)}`).join('\n') +
      '\n\nPort        Vlans allowed and active in management domain\n' + t.map(([n, i]) => `${pad(N(n), 12)}${c.vlans.filter(v => !i.allowed || i.allowed.includes(v)).join(',')}`).join('\n');
  }
  function showIpBrief(sim, dev) {
    const c = B.st(sim)[dev];
    const rows = Object.entries(c.ifs).filter(([n, i]) => i.ip || /^vlan/.test(n) || dev === 'BR-RT01' || i.routed);
    const N = n => n.replace(/^gi/, 'GigabitEthernet').replace(/^vlan/, 'Vlan');
    return 'Interface              IP-Address      OK? Method Status                Protocol\n' + rows.map(([n, i]) => {
      const up = !i.shut && (dev === 'BR-RT01' ? true : /^vlan/.test(n) ? c.vlans.includes(+n.slice(4)) : true);
      return `${pad(N(n), 23)}${pad(i.ip || 'unassigned', 16)}YES ${i.ip ? 'manual' : 'unset '} ${pad(i.shut ? 'administratively down' : up ? 'up' : 'down', 22)}${i.shut || !up ? 'down' : 'up'}`;
    }).join('\n');
  }
  function showRoute(sim, dev) {
    const lines = [];
    const c = B.st(sim)[dev];
    if (dev === 'CORE-SW01' && !c.ipRouting) return '% IP routing is not enabled（ip routing が入っていません）';
    const conn = Object.entries(c.ifs).filter(([n, i]) => i.ip && !i.shut && (!/^vlan/.test(n) || c.vlans.includes(+n.slice(4))));
    if (dev === 'CORE-SW01' && B.coreDefault(sim)) lines.push('O*E2  0.0.0.0/0 [110/1] via 10.20.255.2, 00:01:12, GigabitEthernet1/0/24');
    if (dev === 'BR-RT01' && B.rtDefault(sim)) lines.push('S*    0.0.0.0/0 [1/0] via 203.0.113.1');
    for (const [n, i] of conn) {
      const bits = i.mask.split('.').reduce((x, o) => x + (+o).toString(2).split('1').length - 1, 0);
      const net = i.ip.split('.').map((o, k) => o & +i.mask.split('.')[k]).join('.');
      lines.push(`C     ${net}/${bits} is directly connected, ${n.replace(/^gi/, 'GigabitEthernet').replace(/^vlan/, 'Vlan')}`);
    }
    if (dev === 'BR-RT01') for (const v of [10, 20, 99]) if (B.advertised(sim, v)) lines.push(`O     10.20.${v}.0/24 [110/2] via 10.20.255.1, 00:01:12, GigabitEthernet0/0/1`);
    return 'Gateway of last resort is ' + (lines.some(x => /0\.0\.0\.0\/0/.test(x)) ? 'set' : 'not set') + '\n\n' + (lines.join('\n') || '（経路なし）');
  }
  function showNbr(sim, dev) {
    if (!B.nbr(sim)) return 'Neighbor ID     Pri   State           Dead Time   Address         Interface\n（隣接なし）';
    return dev === 'CORE-SW01' ? 'Neighbor ID     Pri   State           Dead Time   Address         Interface\n203.0.113.2       1   FULL/DR         00:00:36    10.20.255.2     GigabitEthernet1/0/24'
      : 'Neighbor ID     Pri   State           Dead Time   Address         Interface\n10.20.255.1       1   FULL/BDR        00:00:33    10.20.255.1     GigabitEthernet0/0/1';
  }
  function runConf(sim, dev) {
    const c = B.st(sim)[dev]; const o = ['hostname ' + dev, '!'];
    if (c.ipRouting && dev !== 'BR-RT01') o.push('ip routing', '!');
    for (const v of c.vlans) if (v !== 1) o.push('vlan ' + v, '!');
    for (const [n, i] of Object.entries(c.ifs).sort()) {
      o.push('interface ' + n.replace(/^gi/, 'GigabitEthernet').replace(/^vlan/, 'Vlan'));
      if (i.desc) o.push(' description ' + i.desc);
      if (i.routed && dev !== 'BR-RT01') o.push(' no switchport');
      if (i.access) o.push(' switchport access vlan ' + i.access);
      if (i.native) o.push(' switchport trunk native vlan ' + i.native);
      if (i.allowed) o.push(' switchport trunk allowed vlan ' + i.allowed.join(','));
      if (i.mode) o.push(' switchport mode ' + i.mode);
      if (i.ip) o.push(` ip address ${i.ip} ${i.mask}`);
      if (i.helper) o.push(' ip helper-address ' + i.helper);
      if (i.nat) o.push(' ip nat ' + i.nat);
      if (i.shut) o.push(' shutdown');
      o.push('!');
    }
    if (c.ospf.length || c.defOrig) { o.push('router ospf 1'); c.ospf.forEach(x => o.push(` network ${x.net} ${x.wc} area ${x.area}`)); if (c.defOrig) o.push(' default-information originate'); o.push('!'); }
    if (c.nat) o.push(`ip nat inside source list ${c.nat.list} interface ${c.nat.iface.replace(/^gi/, 'GigabitEthernet')}${c.nat.overload ? ' overload' : ''}`);
    c.routes.forEach(r => o.push(`ip route ${r.net} ${r.mask} ${r.nh}`));
    for (const [k, es] of Object.entries(c.acl)) es.forEach(e => o.push(`access-list ${k} permit ${e.net} ${e.wc}`));
    o.push('end');
    return o.join('\n');
  }
  const okPing = (dst, n = 4) => `Pinging ${dst} with 32 bytes of data:\n` + Array(n).fill(`Reply from ${dst}: bytes=32 time=2ms TTL=${/^8\./.test(dst) ? 117 : 254}`).join('\n') + `\n\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`;
  const ngPing = (dst, why) => `Pinging ${dst} with 32 bytes of data:\nRequest timed out.\nRequest timed out.\nRequest timed out.\nRequest timed out.\n\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),${why ? '\n' + why : ''}`;
  function pcDev(pc) {
    const P = B.PCS[pc];
    const noIp = '   Autoconfiguration IPv4 Address. . : 169.254.31.' + (P.v === 10 ? '7' : '88') + '\n   Subnet Mask . . . . . . . . . . . : 255.255.0.0\n   Default Gateway . . . . . . . . . :';
    const withIp = `   IPv4 Address. . . . . . . . . . . : ${P.ip}\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : ${B.GW[P.v]}\n   DNS Servers . . . . . . . . . . . : 10.20.99.10`;
    const ping = (dst, ok) => (a, s) => !B.hasIp(s, pc) ? 'PING: transmit failed. General failure.\n（IP アドレスが取れていません。ipconfig /renew で取り直します）' : ok(s) ? okPing(dst) : ngPing(dst);
    return {
      type: 'pc', label: `${pc}（ACC-SW01 ${P.port.replace('gi', 'Gi')}、VLAN ${P.v}）`,
      suggest: ['ipconfig', 'ipconfig /renew', `ping ${B.GW[P.v]}`, 'ping 10.20.99.10', 'ping 8.8.8.8', 'tracert 8.8.8.8'],
      outputs: {
        'ipconfig': (a, s) => B.hasIp(s, pc) ? withIp : noIp,
        'ipconfig /renew': (a, s) => { if (B.dhcp(s, P.v, P.port)) { s.vars.renew[pc] = true; return withIp; } s.vars.renew[pc] = false; return 'An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.'; },
        [`ping ${B.GW[P.v]}`]: ping(B.GW[P.v], s => true),
        'ping 10.20.99.10': ping('10.20.99.10', s => true),
        'ping 8.8.8.8': ping('8.8.8.8', s => B.inet(s, pc)),
        'tracert 8.8.8.8': (a, s) => {
          if (!B.hasIp(s, pc)) return 'Unable to resolve target system name 8.8.8.8.（IP アドレスがありません）';
          const h = [`  1    <1 ms    <1 ms    <1 ms  ${B.GW[P.v]}`];
          if (!B.coreDefault(s)) return 'Tracing route to 8.8.8.8 over a maximum of 30 hops\n\n' + h[0] + `\n  2  ${B.GW[P.v]}  reports: Destination net unreachable.`;
          h.push('  2     1 ms     1 ms     1 ms  10.20.255.2');
          if (!B.inet(s, pc)) h.push('  3     *        *        *     Request timed out.', '  4     *        *        *     Request timed out.');
          else h.push('  3     4 ms     3 ms     3 ms  203.0.113.1', '  4    11 ms    10 ms    10 ms  8.8.8.8');
          return 'Tracing route to 8.8.8.8 over a maximum of 30 hops\n\n' + h.join('\n');
        },
      },
    };
  }
  const buildLab = {
    id: 'ops-branch-build', stage: 6, level: 2, type: 'ops', time: '50分',
    title: 'パラメータシートから新拠点のネットワークを構築する',
    skills: ['構築作業', 'VLAN・トランク', 'SVI・DHCP リレー', 'OSPF', 'NAT', '試験'],
    scenario: `
      <p>新しく開設する営業所のネットワークを構築します。機器はラックに取り付け済みで、配線も終わっています。3 台とも工場出荷時の状態に、ホスト名と管理用の設定だけ入っています。下のパラメータシートどおりに設定し、試験項目で確認してください。</p>
      <div class="card" style="background:#f8fafc"><b>パラメータシート</b>
      <table class="t"><tr><th>機器</th><th>項目</th><th>値</th></tr>
        <tr><td rowspan="3">ACC-SW01<br>（アクセス）</td><td>VLAN</td><td>10 SALES、20 ENG</td></tr>
        <tr><td>アクセスポート</td><td>Gi1/0/1〜20: VLAN 10、Gi1/0/21〜40: VLAN 20</td></tr>
        <tr><td>アップリンク</td><td>Gi1/0/48: trunk（許可 VLAN 10,20）→ CORE-SW01 Gi1/0/1</td></tr>
        <tr><td rowspan="6">CORE-SW01<br>（L3 スイッチ）</td><td>VLAN</td><td>10 SALES、20 ENG、99 SERVER</td></tr>
        <tr><td>ダウンリンク</td><td>Gi1/0/1: trunk（許可 VLAN 10,20）→ ACC-SW01</td></tr>
        <tr><td>サーバポート</td><td>Gi1/0/10: VLAN 99（SRV01 10.20.99.10、DHCP・DNS サーバ、スコープ設定済み）</td></tr>
        <tr><td>SVI（GW）</td><td>Vlan10 10.20.10.1/24、Vlan20 10.20.20.1/24、Vlan99 10.20.99.1/24。Vlan10・20 は DHCP リレー先 10.20.99.10</td></tr>
        <tr><td>ルータ向け</td><td>Gi1/0/24: ルーテッドポート 10.20.255.1/30</td></tr>
        <tr><td>ルーティング</td><td>OSPF 1、area 0（10.20.0.0/16 の自分の IF すべて）</td></tr>
        <tr><td rowspan="4">BR-RT01<br>（ルータ）</td><td>LAN 側</td><td>Gi0/0/1: 10.20.255.2/30（NAT inside）</td></tr>
        <tr><td>WAN 側</td><td>Gi0/0/0: 203.0.113.2/30（NAT outside）、デフォルトルート → 203.0.113.1</td></tr>
        <tr><td>ルーティング</td><td>OSPF 1、area 0（Gi0/0/1 のみ）。デフォルトルートを OSPF で配る</td></tr>
        <tr><td>NAT</td><td>10.20.0.0/16 を Gi0/0/0 のアドレスに変換（NAPT）。ACL 番号は 1</td></tr></table></div>
      <div class="card" style="background:#f8fafc"><b>試験項目</b><ol>
        <li>PC-A（VLAN 10）、PC-B（VLAN 20）が DHCP でアドレスを取得し、GW と SRV01 に ping が通る</li>
        <li>CORE-SW01 と BR-RT01 の OSPF 隣接が FULL、CORE-SW01 がデフォルトルートを OSPF で学習している</li>
        <li>PC-A、PC-B からインターネット（8.8.8.8）に ping が通り、NAT 変換後のアドレスが 203.0.113.2</li></ol></div>`,
    topology: `
   [PC-A] Gi1/0/1  ┐                                                         インターネット
   [PC-B] Gi1/0/21 ┴ [ACC-SW01] Gi1/0/48 ── Gi1/0/1 [CORE-SW01] Gi1/0/24 ── Gi0/0/1 [BR-RT01] Gi0/0/0 ── 203.0.113.1
                                              Gi1/0/10 ── [SRV01 10.20.99.10]`,
    cli: {
      vars: {},
      devices: {
        'ACC-SW01': {
          suggest: ['show vlan brief', 'show interfaces trunk', 'show running-config'],
          outputs: { 'show vlan brief': (a, s) => showVlan(s, 'ACC-SW01'), 'show interfaces trunk': (a, s) => showTrunk(s, 'ACC-SW01'), 'show running-config': (a, s) => runConf(s, 'ACC-SW01') },
        },
        'CORE-SW01': {
          suggest: ['show vlan brief', 'show interfaces trunk', 'show ip interface brief', 'show ip route', 'show ip ospf neighbor', 'show running-config'],
          outputs: {
            'show vlan brief': (a, s) => showVlan(s, 'CORE-SW01'), 'show interfaces trunk': (a, s) => showTrunk(s, 'CORE-SW01'),
            'show ip interface brief': (a, s) => showIpBrief(s, 'CORE-SW01'), 'show ip route': (a, s) => showRoute(s, 'CORE-SW01'),
            'show ip ospf neighbor': (a, s) => showNbr(s, 'CORE-SW01'), 'show running-config': (a, s) => runConf(s, 'CORE-SW01'),
            'ping 10.20.99.10': (a, s) => B.server(s) ? 'Sending 5, 100-byte ICMP Echos to 10.20.99.10, timeout is 2 seconds:\n.!!!!\nSuccess rate is 80 percent (4/5)' : 'Sending 5, 100-byte ICMP Echos to 10.20.99.10, timeout is 2 seconds:\n.....\nSuccess rate is 0 percent (0/5)',
          },
        },
        'BR-RT01': {
          suggest: ['show ip interface brief', 'show ip route', 'show ip ospf neighbor', 'show ip nat translations', 'show running-config'],
          outputs: {
            'show ip interface brief': (a, s) => showIpBrief(s, 'BR-RT01'), 'show ip route': (a, s) => showRoute(s, 'BR-RT01'),
            'show ip ospf neighbor': (a, s) => showNbr(s, 'BR-RT01'), 'show running-config': (a, s) => runConf(s, 'BR-RT01'),
            'show ip nat translations': (a, s) => {
              const rows = ['PC-A', 'PC-B'].filter(pc => B.inet(s, pc) && s.log.some(l => l.dev === pc && /^ping 8\.8\.8\.8$/.test(l.line)));
              return 'Pro  Inside global         Inside local          Outside local         Outside global\n' + (rows.map((pc, k) => `icmp 203.0.113.2:${k + 1}       ${pad(B.PCS[pc].ip + ':' + (k + 1), 22)}8.8.8.8:${k + 1}             8.8.8.8:${k + 1}`).join('\n') || '（変換なし。PC から 8.8.8.8 へ ping した直後に見る）');
            },
            'ping 203.0.113.1': (a, s) => B.wanUp(s) ? 'Sending 5, 100-byte ICMP Echos to 203.0.113.1, timeout is 2 seconds:\n!!!!!\nSuccess rate is 100 percent (5/5)' : 'Sending 5, 100-byte ICMP Echos to 203.0.113.1, timeout is 2 seconds:\n.....\nSuccess rate is 0 percent (0/5)',
          },
        },
        'PC-A': pcDev('PC-A'),
        'PC-B': pcDev('PC-B'),
      },
      onConfig(sim, dev, full, line, ctx) { B.apply(sim, dev, full, line, ctx); return ''; },
      fixes: [
        { id: 'acc', test: s => { const a = B.st(s)['ACC-SW01']; const up = a.ifs['gi1/0/48']; return [10, 20].every(v => a.vlans.includes(v)) && [1, 20].every(k => (a.ifs['gi1/0/' + k] || {}).access === 10) && [21, 40].every(k => (a.ifs['gi1/0/' + k] || {}).access === 20) && up && up.mode === 'trunk' && up.allowed && up.allowed.join(',') === '10,20'; } },
        { id: 'lan', test: s => B.hasIp(s, 'PC-A') && B.hasIp(s, 'PC-B') },
        { id: 'inet', test: s => B.inet(s, 'PC-A') && B.inet(s, 'PC-B') },
      ],
    },
    tasks: [
      { kind: 'fix', title: 'ACC-SW01 の設定', q: 'パラメータシートどおりに ACC-SW01 を設定してください（VLAN、アクセスポート、アップリンク）。<code>show vlan brief</code> と <code>show interfaces trunk</code> で確かめて保存します。',
        fixes: ['acc'], verify: { device: 'ACC-SW01', cmd: /^show (interfaces trunk|vlan brief)/, label: 'ACC-SW01 で <code>show interfaces trunk</code>' }, save: 'ACC-SW01',
        failMsg: 'パラメータシートと違うところがあります。VLAN 10・20、Gi1/0/1〜20 と 21〜40 のアクセス VLAN、Gi1/0/48 の trunk と許可 VLAN（10,20 だけ）を確かめてください。',
        explain: '<pre>vlan 10\n name SALES\nvlan 20\n name ENG\ninterface range Gi1/0/1 - 20\n switchport mode access\n switchport access vlan 10\ninterface range Gi1/0/21 - 40\n switchport mode access\n switchport access vlan 20\ninterface Gi1/0/48\n switchport mode trunk\n switchport trunk allowed vlan 10,20\nend\nwrite memory</pre>許可 VLAN を指定しないと全 VLAN が流れます。パラメータシートの値どおりに絞ります。' },
      { kind: 'fix', title: 'CORE-SW01 の設定（LAN）', q: 'CORE-SW01 に VLAN、ダウンリンク、サーバポート、SVI と DHCP リレーを設定し、PC-A・PC-B で <code>ipconfig /renew</code> してアドレスが取れること、SRV01 に ping が通ることを確かめてください。保存も忘れずに。',
        fixes: ['lan'], verify: { cmd: /^ping 10\.20\.99\.10$/, label: 'PC-A か PC-B で <code>ping 10.20.99.10</code>' }, save: 'CORE-SW01',
        failMsg: 'PC-A・PC-B の両方が <code>ipconfig /renew</code> でアドレスを取れていません。L2（VLAN・トランク）、SVI のアドレス、<code>ip helper-address</code>、サーバポート、<code>ip routing</code> を順に確かめてください。',
        explain: '<pre>ip routing\nvlan 10\nvlan 20\nvlan 99\ninterface Gi1/0/1\n switchport mode trunk\n switchport trunk allowed vlan 10,20\ninterface Gi1/0/10\n switchport mode access\n switchport access vlan 99\ninterface Vlan10\n ip address 10.20.10.1 255.255.255.0\n ip helper-address 10.20.99.10\ninterface Vlan20\n ip address 10.20.20.1 255.255.255.0\n ip helper-address 10.20.99.10\ninterface Vlan99\n ip address 10.20.99.1 255.255.255.0\nend\nwrite memory</pre>L3 スイッチは <code>ip routing</code> を入れないと VLAN 間をルーティングしません。工場出荷時は入っていない機種があるので、構築では最初に確かめます。' },
      { kind: 'fix', title: 'ルータ向けリンク・OSPF・NAT', q: 'CORE-SW01 の Gi1/0/24 と OSPF、BR-RT01 の IF・デフォルトルート・OSPF・NAT を設定し、PC-A と PC-B から 8.8.8.8 に ping が通ることを確かめてください。BR-RT01 の保存も忘れずに。',
        fixes: ['inet'], verify: { cmd: /^ping 8\.8\.8\.8$/, label: 'PC-A・PC-B で <code>ping 8.8.8.8</code>' }, save: 'BR-RT01',
        failMsg: 'PC-A・PC-B の両方から 8.8.8.8 に届いていません。PC で <code>tracert 8.8.8.8</code> を使い、どこまで届くかを見てから、OSPF 隣接、デフォルトルート、戻りの経路、NAT を確かめてください。',
        explain: '<pre>! CORE-SW01\ninterface Gi1/0/24\n no switchport\n ip address 10.20.255.1 255.255.255.252\nrouter ospf 1\n network 10.20.0.0 0.0.255.255 area 0\n\n! BR-RT01\ninterface Gi0/0/1\n ip address 10.20.255.2 255.255.255.252\n ip nat inside\n no shutdown\ninterface Gi0/0/0\n ip address 203.0.113.2 255.255.255.252\n ip nat outside\n no shutdown\nip route 0.0.0.0 0.0.0.0 203.0.113.1\nrouter ospf 1\n network 10.20.255.0 0.0.0.3 area 0\n default-information originate\naccess-list 1 permit 10.20.0.0 0.0.255.255\nip nat inside source list 1 interface Gi0/0/0 overload\nend\nwrite memory</pre>ルータの IF は工場出荷時に shutdown です（<code>show ip interface brief</code> で administratively down）。<code>default-information originate</code> は、ルータ自身がデフォルトルートを持っているときだけ配られます。' },
      { kind: 'table', title: '試験結果の記録', q: '試験項目に沿って確かめた値を記録してください。',
        rowHead: '試験項目', cols: [{ key: 'val', label: '確認した値' }],
        rows: [{ label: 'PC-A が取得したアドレス' }, { label: 'PC-B が取得したアドレス' }, { label: 'CORE-SW01 から見た OSPF 隣接の状態（State 欄の / の前）' }, { label: 'CORE-SW01 のデフォルトルートの経路コード（show ip route の左端）' }, { label: 'PC-A の通信の NAT 変換後のアドレス（Inside global）' }],
        check: rows => {
          const want = [/^10\.20\.10\.101$/, /^10\.20\.20\.101$/, /^full$/i, /^o\*?\s*e2$/i, /^203\.0\.113\.2(:\d+)?$/]; const errors = {};
          rows.forEach((r, k) => { if (!want[k].test(r.val.trim())) errors[k] = '出力の値をそのまま書く'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '10.20.10.101 / 10.20.20.101 / FULL / O*E2 / 203.0.113.2',
        explain: '試験の記録は「OK」だけでなく、確認した値を残します。後で問題が起きたとき、構築時点でどうだったかを比べられます。O*E2 は OSPF の外部経路（タイプ 2）で、<code>default-information originate</code> で配られたデフォルトルートはこの形で見えます。' },
    ],
  };

  NW.addLabs([twoCauses, procLab, buildLab]);
})();
