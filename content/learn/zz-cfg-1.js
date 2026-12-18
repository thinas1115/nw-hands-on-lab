// 教材の各節に付ける設定例（基礎〜冗長化）。節の見出しで対応させる。
// 行の「 ! 」以降はコメント。IOS / IOS-XE の書き方（NX-OS などはその旨を見出しに書く）
NW.addLearnCfg({
  'base-model': {
    'MTU と MSS': [
      ['設定例: トンネルを通る TCP の MSS を下げる（拠点ルータ）', [
        'interface Tunnel0',
        ' ! トンネル内で運べる IP の大きさ',
        ' ip mtu 1400',
        ' ip tcp adjust-mss 1360  ! 1400 - IP 20 - TCP 20',
      ]],
    ],
  },
  'l1-duplex': {
    'オートネゴシエーションの組み合わせ': [
      ['設定例: 両側 auto（基本はこちら）', [
        'interface GigabitEthernet1/0/5',
        ' speed auto',
        ' duplex auto',
      ]],
      ['設定例: 固定にするなら両側とも固定', [
        '! 片側だけ固定すると、相手は半二重と判断する',
        'interface GigabitEthernet1/0/5',
        ' speed 100',
        ' duplex full',
      ]],
    ],
  },
  'l1-counters': {
    '累計ではなく増分で見る': [
      ['操作例: カウンタを 0 に戻して増え方を見る', [
        'SW1# clear counters GigabitEthernet1/0/5',
        'Clear "show interface" counters on this interface [confirm]',
        '! 数分〜数時間おいて、もう一度 show interfaces で比べる',
      ]],
    ],
  },
  'l2-vlan': {
    'VLAN でスイッチを分ける': [
      ['設定例: VLAN を作り、アクセスポートに割り当てる', [
        'vlan 10',
        ' name SALES',
        'vlan 20',
        ' name DEV',
        '!',
        'interface range GigabitEthernet1/0/1 - 3',
        ' switchport mode access',
        ' switchport access vlan 10',
        'interface range GigabitEthernet1/0/4 - 6',
        ' switchport mode access',
        ' switchport access vlan 20',
      ]],
    ],
    'VLAN 同士の通信': [
      ['設定例: L3 スイッチの SVI で VLAN 間をルーティング', [
        'ip routing',
        '!',
        'interface Vlan10',
        ' ip address 10.1.10.1 255.255.255.0',
        'interface Vlan20',
        ' ip address 10.1.20.1 255.255.255.0',
      ]],
    ],
  },
  'l2-trunk': {
    'トランクと 802.1Q タグ': [
      ['設定例: スイッチ間のトランク（両側に同じ設定）', [
        'interface GigabitEthernet1/0/49',
        ' switchport mode trunk',
        ' switchport trunk allowed vlan 10,20,30',
        ' switchport nonegotiate   ! DTP を止める',
      ]],
    ],
    '許可 VLAN': [
      ['設定例: SW1・SW2 の両方に同じリストを書く', [
        'interface GigabitEthernet1/0/49',
        ' switchport trunk allowed vlan 10,20,30',
        '! SW2 が 10,20 のままだと VLAN 30 だけ通らない',
      ]],
    ],
    'ネイティブ VLAN': [
      ['設定例: ネイティブ VLAN を未使用の番号にそろえる', [
        'vlan 999',
        ' name NATIVE-UNUSED',
        'interface GigabitEthernet1/0/49',
        ' switchport trunk native vlan 999   ! 両側で同じ番号',
      ]],
    ],
  },
  'l2-stp': {
    'ルートブリッジとポートの役割': [
      ['設定例: モードをそろえる（全スイッチ）', [
        'spanning-tree mode rapid-pvst',
      ]],
      ['設定例: SW1 をルートにする', [
        'spanning-tree vlan 10 priority 4096',
      ]],
    ],
    'ルートブリッジの設計': [
      ['設定例: CORE1', [
        '! プライマリ',
        'spanning-tree vlan 10,20 priority 4096',
      ]],
      ['設定例: CORE2', [
        '! セカンダリ',
        'spanning-tree vlan 10,20 priority 8192',
      ]],
    ],
    '端末側のポートの保護': [
      ['設定例: 端末をつなぐポート', [
        'interface GigabitEthernet1/0/5',
        ' spanning-tree portfast',
        ' spanning-tree bpduguard enable',
      ]],
      ['設定例: アクセス SW 向けのポート（コア側）', [
        'interface GigabitEthernet1/0/1',
        ' ! 下からルートを奪わせない',
        ' spanning-tree guard root',
      ]],
    ],
  },
  'l2-lag': {
    'LACP のモード': [
      ['設定例: 2 本を LACP で束ねる（両側 active）', [
        'interface range GigabitEthernet1/0/47 - 48',
        ' channel-group 1 mode active',
        '!',
        'interface Port-channel1',
        ' switchport mode trunk',
        ' switchport trunk allowed vlan 10,20,99',
        '! トランク等の設定はメンバーではなく Po にする',
      ]],
    ],
    '振り分け（ハッシュ）': [
      ['設定例: 振り分けのキーを変える（装置全体）', [
        'port-channel load-balance src-dst-ip',
      ]],
    ],
  },
  'l2-sec': {
    'ポートセキュリティ': [
      ['設定例: 1 ポートに覚える MAC を 2 個までにする', [
        'interface GigabitEthernet1/0/5',
        ' switchport mode access',
        ' switchport port-security',
        ' switchport port-security maximum 2',
        ' switchport port-security mac-address sticky',
        ' switchport port-security violation restrict',
      ]],
    ],
    'DHCP Snooping': [
      ['設定例: DHCP サーバの方向だけ trust にする', [
        'ip dhcp snooping',
        'ip dhcp snooping vlan 10,20',
        'no ip dhcp snooping information option',
        '!',
        'interface GigabitEthernet1/0/49   ! 上流（サーバ側）',
        ' ip dhcp snooping trust',
      ]],
    ],
    'Dynamic ARP Inspection': [
      ['設定例: Snooping の表を使って ARP を確かめる', [
        'ip arp inspection vlan 10,20',
        '!',
        'interface GigabitEthernet1/0/49',
        ' ip arp inspection trust',
        '! 固定 IP の機器は arp access-list で別に許可する',
      ]],
    ],
    'ストーム制御': [
      ['設定例: ブロードキャストが帯域の 1% を超えたら捨てる', [
        'interface GigabitEthernet1/0/5',
        ' storm-control broadcast level 1.00',
        ' storm-control action trap',
      ]],
    ],
  },
  'l2-stack': {
    'スタック': [
      ['設定例: マスタにしたい筐体の優先度を上げる', [
        'switch 1 priority 15',
        'switch 2 priority 14',
        '! 反映は再起動後。インターフェース名は Gi1/0/x、Gi2/0/x',
      ]],
    ],
    'MC-LAG（vPC / MLAG）': [
      ['設定例: NX-OS の vPC（片側）', [
        'feature vpc',
        'feature lacp',
        'vpc domain 10',
        ' peer-keepalive destination 192.168.0.2 source 192.168.0.1',
        '!',
        'interface port-channel1',
        ' switchport mode trunk',
        ' vpc peer-link',
        '!',
        'interface port-channel20   ! 下の機器へ',
        ' switchport mode trunk',
        ' vpc 20',
      ]],
    ],
  },
  'ip-subnet': {
    '必要台数から決める（VLSM）': [
      ['設定例: 割り当てた範囲を SVI に設定する', [
        'interface Vlan10   ! 営業 /25',
        ' ip address 192.168.10.1 255.255.255.128',
        'interface Vlan20   ! 開発 /26',
        ' ip address 192.168.10.129 255.255.255.192',
        'interface Vlan30   ! 会議室 /27',
        ' ip address 192.168.10.193 255.255.255.224',
      ]],
    ],
  },
  'ip-plan': {
    '集約': [
      ['設定例: 大阪の 4 つを /22 にまとめて広告する（大阪の ABR、OSPF）', [
        'router ospf 1',
        ' area 2 range 10.2.0.0 255.255.252.0',
      ]],
      ['設定例: 本社側でスタティックにまとめる場合', [
        'ip route 10.2.0.0 255.255.252.0 10.0.12.2',
      ]],
    ],
  },
  'ip-v6': {
    'SLAAC と RA': [
      ['設定例: ルータから RA を出す（SLAAC ＋ DNS は DHCPv6）', [
        'ipv6 unicast-routing',
        '!',
        'interface Vlan10',
        ' ipv6 address 2001:db8:12:10::1/64',
        ' ! O フラグ: DNS 等は DHCPv6',
        ' ipv6 nd other-config-flag',
        ' ipv6 dhcp relay destination 2001:db8:12:99::10',
      ]],
    ],
    'デュアルスタック': [
      ['設定例: 同じ SVI に IPv4 と IPv6 を設定する', [
        'interface Vlan10',
        ' ip address 10.1.10.1 255.255.255.0',
        ' ipv6 address 2001:db8:12:10::1/64',
        ' ip access-group VL10-IN in',
        ' ! v6 用の ACL も必要',
        ' ipv6 traffic-filter VL10-IN-V6 in',
      ]],
    ],
  },
  'rt-static': {
    '戻りの経路': [
      ['設定例: R1（行き: SV-B のいる 10.2.2.0/24 へ）', [
        'ip route 10.2.2.0 255.255.255.0 10.0.12.2   ! R2 の IP',
      ]],
      ['設定例: R2（戻り: PC-A のいる 10.1.1.0/24 へ）', [
        'ip route 10.1.1.0 255.255.255.0 10.0.12.1   ! R1 の IP',
      ]],
    ],
    'フローティングスタティック': [
      ['設定例: R1（回線 A を主、回線 B を AD 250 の予備）', [
        'ip route 10.0.0.0 255.0.0.0 192.168.1.2        ! 回線 A',
        'ip route 10.0.0.0 255.0.0.0 192.168.2.2 250    ! 回線 B',
        '! 主の経路が消えたときだけ 250 の経路が表に入る',
      ]],
    ],
    '切り替わる流れ': [
      ['設定例: 相手が応答しなくなったら主経路を消す', [
        '! ポートが up のまま先で切れたときの備え',
        'ip sla 1',
        ' icmp-echo 10.1.30.10 source-interface GigabitEthernet0/1',
        ' frequency 5',
        'ip sla schedule 1 life forever start-time now',
        'track 1 ip sla 1 reachability',
        '!',
        'ip route 10.0.0.0 255.0.0.0 192.168.1.2 track 1',
        'ip route 10.0.0.0 255.0.0.0 192.168.2.2 250',
      ]],
    ],
  },
  'rt-ospf-adj': {
    'Hello で確かめ合う項目': [
      ['設定例: 両側でそろえる項目', [
        'interface GigabitEthernet0/1',
        ' ip address 10.0.12.1 255.255.255.252',
        ' ip ospf network point-to-point   ! 種別',
        ' ip ospf hello-interval 10         ! Hello / Dead',
        ' ip ospf dead-interval 40',
        ' ! MTU（DBD で比べる）',
        ' ip mtu 1500',
        '!',
        'router ospf 1',
        ' network 10.0.12.0 0.0.0.3 area 0  ! エリア',
      ]],
    ],
    'passive-interface': [
      ['設定例: 基本は passive、隣接を作る IF だけ外す', [
        'router ospf 1',
        ' passive-interface default',
        ' no passive-interface GigabitEthernet0/1',
        ' ! LAN は広告だけ',
        ' network 10.1.0.0 0.0.255.255 area 0',
      ]],
    ],
  },
  'rt-ospf-design': {
    'エリア': [
      ['設定例: ABR（IF ごとにエリアを指定）', [
        'interface GigabitEthernet0/1   ! 本社側',
        ' ip ospf 1 area 0',
        'interface GigabitEthernet0/2   ! 拠点側',
        ' ip ospf 1 area 1',
      ]],
    ],
    'コストと参照帯域': [
      ['設定例: 参照帯域を 100G にする（全ルータでそろえる）', [
        'router ospf 1',
        ' auto-cost reference-bandwidth 100000',
      ]],
      ['設定例: 特定のインターフェースだけコストを直接決める', [
        'interface GigabitEthernet0/2',
        ' ip ospf cost 1000   ! 予備回線を使いにくくする',
      ]],
    ],
    'ABR での集約': [
      ['設定例: エリア 1 の経路を 1 本にまとめる（ABR）', [
        'router ospf 1',
        ' area 1 range 10.2.0.0 255.255.252.0',
      ]],
    ],
  },
  'rt-bgp-peer': {
    'eBGP と iBGP': [
      ['設定例: ISP との eBGP と、社内ルータとの iBGP', [
        'router bgp 65001',
        ' bgp router-id 10.255.0.1',
        ' ! eBGP（ISP）',
        ' neighbor 203.0.113.1 remote-as 64500',
        ' ! iBGP（同じ AS）',
        ' neighbor 10.255.0.2 remote-as 65001',
        ' network 198.51.100.0 mask 255.255.255.0',
      ]],
    ],
    'update-source': [
      ['設定例: iBGP はループバック同士で張る', [
        'interface Loopback0',
        ' ip address 10.255.0.1 255.255.255.255',
        'router bgp 65001',
        ' neighbor 10.255.0.2 remote-as 65001',
        ' neighbor 10.255.0.2 update-source Loopback0',
        '! 相手の Loopback への経路は OSPF などで用意する',
      ]],
    ],
    'next-hop-self': [
      ['設定例: ISP から聞いた経路の next-hop を自分に替えて渡す', [
        'router bgp 65001',
        ' neighbor 10.255.0.2 next-hop-self',
      ]],
    ],
  },
  'rt-bgp-policy': {
    '出ていく通信と入ってくる通信': [
      ['設定例: 出ていく通信は ISP-A を優先（受信経路の local-pref）', [
        'route-map ISP-A-IN permit 10',
        ' set local-preference 200',
        'router bgp 65001',
        ' neighbor 203.0.113.1 route-map ISP-A-IN in',
      ]],
      ['設定例: 入ってくる通信は ISP-B を避けてもらう（AS パスを長く）', [
        'route-map ISP-B-OUT permit 10',
        ' set as-path prepend 65001 65001',
        'router bgp 65001',
        ' neighbor 198.51.100.1 route-map ISP-B-OUT out',
      ]],
    ],
    'フィルタ': [
      ['設定例: 自社の経路だけを広告する', [
        'ip prefix-list OWN seq 10 permit 198.51.100.0/24',
        'router bgp 65001',
        ' neighbor 203.0.113.1 prefix-list OWN out',
        '! これがないと、ISP-B から聞いた経路を ISP-A に流してしまう',
      ]],
    ],
  },
  'rt-redist': {
    '再配布': [
      ['設定例: スタティックを OSPF に流す', [
        'router ospf 1',
        ' redistribute static subnets metric 100 metric-type 1',
      ]],
    ],
    '相互再配布のループ': [
      ['設定例: 流した経路に印（tag）を付け、戻ってきたら捨てる', [
        'route-map OSPF-TO-EIGRP deny 10',
        ' ! EIGRP から来た経路は戻さない',
        ' match tag 200',
        'route-map OSPF-TO-EIGRP permit 20',
        ' set tag 100',
        'route-map EIGRP-TO-OSPF deny 10',
        ' match tag 100',
        'route-map EIGRP-TO-OSPF permit 20',
        ' set tag 200',
      ]],
    ],
  },
  'rt-vrf': {
    'VRF': [
      ['設定例: VRF を作って IF を入れる', [
        'vrf definition GUEST',
        ' address-family ipv4',
        '!',
        'interface Vlan50',
        ' ! 入れると IP が消えるので後で再設定',
        ' vrf forwarding GUEST',
        ' ip address 10.1.50.1 255.255.255.0',
        '!',
        'ip route vrf GUEST 0.0.0.0 0.0.0.0 198.51.100.1',
      ]],
    ],
    'MPLS L3VPN': [
      ['設定例: PE ルータの VRF（RD と RT）', [
        'vrf definition CUST-A',
        ' rd 65000:100',
        ' address-family ipv4',
        '  route-target export 65000:100',
        '  route-target import 65000:100',
      ]],
    ],
  },
  'ha-fhrp': {
    '仮想 IP': [
      ['設定例: CORE1（CORE2 は 10.1.10.3、priority は既定の 100）', [
        'interface Vlan10',
        ' ip address 10.1.10.2 255.255.255.0',
        ' standby version 2',
        ' standby 10 ip 10.1.10.1   ! PC の GW はこの仮想 IP',
      ]],
    ],
    'priority と preempt': [
      ['設定例: CORE1 を Active にし、復旧後は 60 秒待って戻す', [
        'interface Vlan10',
        ' standby 10 priority 110',
        ' standby 10 preempt delay minimum 60',
      ]],
    ],
    'STP とそろえる': [
      ['設定例: VLAN 10 は CORE1 をルート兼 Active に', [
        'spanning-tree vlan 10 priority 4096',
        'interface Vlan10',
        ' standby 10 priority 110',
        '! VLAN 20 は CORE2 側で同じようにそろえる',
      ]],
    ],
  },
  'ha-track': {
    '上流の障害を伝える': [
      ['設定例: R1（WAN 側が落ちたら priority を 20 下げる）', [
        'track 10 interface GigabitEthernet0/0 line-protocol',
        '!',
        'interface GigabitEthernet0/1   ! LAN 側',
        ' standby 10 priority 110',
        ' standby 10 preempt',
        ' standby 10 track 10 decrement 20   ! 110 → 90',
      ]],
    ],
    'IP SLA': [
      ['設定例: ISP の先に ping が届くかで判断する', [
        'ip sla 1',
        ' icmp-echo 8.8.8.8 source-interface GigabitEthernet0/0',
        ' frequency 5',
        'ip sla schedule 1 life forever start-time now',
        'track 10 ip sla 1 reachability',
        ' delay down 15 up 60   ! 揺れで何度も切り替わらないように',
        '!',
        'ip route 0.0.0.0 0.0.0.0 203.0.113.1 track 10',
      ]],
    ],
    'BFD': [
      ['設定例: OSPF の隣接を BFD で速く検知する', [
        'interface GigabitEthernet0/1',
        ' ! 約 0.9 秒で検知',
        ' bfd interval 300 min_rx 300 multiplier 3',
        'router ospf 1',
        ' bfd all-interfaces',
      ]],
    ],
  },
  'ha-converge': {
    '代表的なタイマ': [
      ['設定例: HSRP のタイマを短くする（両側でそろえる）', [
        'interface Vlan10',
        ' standby 10 timers 1 3   ! Hello 1 秒、Hold 3 秒',
      ]],
      ['設定例: OSPF の Hello / Dead を短くする', [
        'interface GigabitEthernet0/1',
        ' ip ospf hello-interval 1',
        ' ip ospf dead-interval 4',
      ]],
    ],
  },
});
