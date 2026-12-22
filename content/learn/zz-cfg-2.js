// 教材の各節に付ける設定例（セキュリティ〜設計）。節の見出しで対応させる。
NW.addLearnCfg({
  'sec-acl': {
    '評価の順序': [
      ['設定例: 上から順に見て、最初に一致した行で決まる', [
        'ip access-list extended VL10-IN',
        ' 10 permit tcp 10.1.10.0 0.0.0.255 host 10.1.30.10 eq 443',
        ' 20 deny   ip 10.1.10.0 0.0.0.255 10.1.30.0 0.0.0.255',
        ' 30 permit ip any any',
        '! どれにも一致しない通信は最後の暗黙の deny で落ちる',
      ]],
    ],
    'ワイルドカード': [
      ['設定例: よく使う書き方', [
        ' ! 1 台（0.0.0.0）',
        ' permit ip host 10.1.99.50 any',
        ' permit ip 10.1.10.0 0.0.0.255 any      ! /24',
        ' ! /26（.0〜.63）',
        ' permit ip 10.1.10.0 0.0.0.63 any',
      ]],
    ],
    '付ける場所と向き': [
      ['設定例: R1 の社内 LAN 側（Gi0/0）に in で付ける', [
        'interface GigabitEthernet0/0',
        ' ip access-group VL10-IN in',
        '! in = その IF に入ってくる向き（SW から見て）',
      ]],
    ],
  },
  'sec-nat': {
    'NAPT（送信元 NAT）': [
      ['設定例: 社内からインターネットへ（外側 IF の IP に変換）', [
        'interface GigabitEthernet0/1',
        ' ip nat inside',
        'interface GigabitEthernet0/0',
        ' ip nat outside',
        '!',
        'ip access-list standard NAT-SRC',
        ' permit 10.1.0.0 0.0.255.255',
        'ip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload',
      ]],
    ],
    '静的 NAT（ポートフォワード）': [
      ['設定例: 外からの 443 を社内の Web サーバへ', [
        'ip nat inside source static tcp 10.1.30.10 443 203.0.113.10 443',
        '!',
        '! 外側の IF の ACL は変換前を見るので、宛先は外側の IP',
        'ip access-list extended OUTSIDE-IN',
        ' permit tcp any host 203.0.113.10 eq 443',
      ]],
    ],
    'VPN 宛ては NAT から外す': [
      ['設定例: 拠点宛ての通信は NAT しない', [
        'ip access-list extended NAT-SRC',
        ' 10 deny   ip 10.1.0.0 0.0.255.255 10.2.0.0 0.0.255.255',
        ' 20 permit ip 10.1.0.0 0.0.255.255 any',
        'ip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload',
      ]],
    ],
  },
  'sec-fw': {
    'ゾーン': [
      ['設定例: IOS のゾーンベース FW（ゾーンの作成と割り当て）', [
        'zone security INSIDE',
        'zone security OUTSIDE',
        'zone security DMZ',
        '!',
        'interface GigabitEthernet0/1',
        ' zone-member security INSIDE',
        'interface GigabitEthernet0/0',
        ' zone-member security OUTSIDE',
      ]],
    ],
    'ポリシーの書き方': [
      ['設定例: INSIDE → OUTSIDE は Web と DNS だけ検査して通す', [
        'class-map type inspect match-any WEB-DNS',
        ' match protocol https',
        ' match protocol http',
        ' match protocol dns',
        'policy-map type inspect IN-TO-OUT',
        ' class type inspect WEB-DNS',
        '  inspect          ! 戻りは自動で通る',
        ' class class-default',
        '  drop log',
        'zone-pair security IN-OUT source INSIDE destination OUTSIDE',
        ' service-policy type inspect IN-TO-OUT',
      ]],
    ],
  },
  'sec-vpn': {
    'IKE の 2 段階': [
      ['設定例: 拠点間 IPsec（IKEv2 ＋ トンネル IF、本社側の抜粋）', [
        '! 1 段目の暗号方式',
        'crypto ikev2 proposal PROP',
        ' encryption aes-cbc-256',
        ' integrity sha256',
        ' group 14',
        'crypto ikev2 keyring KR',
        ' peer BRANCH',
        '  address 198.51.100.2',
        '  pre-shared-key <共有鍵>',
        '! 2 段目の暗号方式',
        'crypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac',
        'interface Tunnel1',
        ' ip address 10.0.100.1 255.255.255.252',
        ' tunnel source GigabitEthernet0/0',
        ' tunnel destination 198.51.100.2',
        ' tunnel mode ipsec ipv4',
        ' tunnel protection ipsec profile VPN',
        '!',
        'crypto ipsec profile VPN',
        ' set transform-set TS',
        ' set ikev2-profile IKEP',
        '! ikev2 policy / ikev2 profile IKEP の中身は省略',
      ]],
    ],
  },
  'sec-nac': {
    '802.1X の流れ': [
      ['設定例: スイッチを認証者にする', [
        'aaa new-model',
        'aaa authentication dot1x default group radius',
        'aaa authorization network default group radius',
        'dot1x system-auth-control',
        '!',
        'interface GigabitEthernet1/0/5',
        ' switchport mode access',
        ' authentication port-control auto',
        ' dot1x pae authenticator',
      ]],
    ],
    '動的 VLAN': [
      ['設定例: RADIUS サーバ側で返す属性', [
        'Tunnel-Type             = VLAN (13)',
        'Tunnel-Medium-Type      = 802 (6)',
        'Tunnel-Private-Group-ID = 10   ! 割り当てる VLAN',
      ]],
    ],
    'RADIUS の共有鍵': [
      ['設定例: スイッチ側の RADIUS サーバ登録', [
        'radius server RAD1',
        ' address ipv4 10.1.99.20 auth-port 1812 acct-port 1813',
        ' key <共有鍵>   ! サーバ側の登録と一字一句同じ',
        'ip radius source-interface Vlan99',
        '! サーバは「どの IP から来たか」でクライアントを見分ける',
      ]],
    ],
  },
  'sec-harden': {
    '管理アクセス': [
      ['設定例: 管理用ネットワークからの SSH だけ受け付ける', [
        'ip domain name example.local',
        'crypto key generate rsa modulus 2048',
        'ip ssh version 2',
        '!',
        'ip access-list standard MGMT',
        ' permit 10.1.99.0 0.0.0.255',
        '!',
        'line vty 0 15',
        ' transport input ssh   ! Telnet を受け付けない',
        ' access-class MGMT in',
        ' login local',
        ' exec-timeout 10 0',
      ]],
    ],
    'AAA': [
      ['設定例: TACACS+ で認証し、届かないときはローカルで', [
        'tacacs server TAC1',
        ' address ipv4 10.1.99.21',
        ' key <共有鍵>',
        'aaa new-model',
        'aaa authentication login default group tacacs+ local',
        'aaa authorization exec default group tacacs+ local',
        'aaa accounting commands 15 default start-stop group tacacs+',
        'username admin privilege 15 secret <パスワード>',
      ]],
    ],
    '基本項目': [
      ['設定例: よく入れる項目', [
        'service password-encryption',
        'service timestamps log datetime msec localtime',
        'no ip http server',
        'no ip http secure-server',
        '! 外向きの IF だけ止める場合は IF で',
        'no cdp run',
        'banner login ^C 許可された者以外の利用を禁じます ^C',
        'snmp-server community <文字列> RO MGMT',
      ]],
    ],
  },
  'svc-dhcp': {
    'DHCP リレー': [
      ['設定例: PC のいる VLAN の GW に設定する', [
        'interface Vlan10',
        ' ip address 10.1.10.1 255.255.255.0',
        ' ip helper-address 10.1.99.10',
      ]],
    ],
    'スコープ': [
      ['設定例: ルータで DHCP サーバを動かす場合', [
        '! 固定 IP 用',
        'ip dhcp excluded-address 10.1.10.1 10.1.10.49',
        '!',
        'ip dhcp pool VL10',
        ' network 10.1.10.0 255.255.255.0',
        ' default-router 10.1.10.1',
        ' dns-server 10.1.99.53',
        ' lease 8',
      ]],
    ],
  },
  'svc-dns': {
    '名前解決の流れ': [
      ['設定例: 機器自身が名前を引くとき', [
        'ip domain lookup',
        'ip domain name example.local',
        'ip name-server 10.1.99.53',
      ]],
    ],
  },
  'svc-ntp': {
    'stratum': [
      ['設定例: 社内の NTP サーバ 2 台から時刻をもらう', [
        'ntp server 10.1.99.123 prefer',
        'ntp server 10.1.99.124',
        'ntp source Vlan99',
      ]],
    ],
    '時刻のずれで困ること': [
      ['設定例: ログに日本時間とミリ秒を付ける', [
        'clock timezone JST 9 0',
        'service timestamps log datetime msec localtime show-timezone',
        'service timestamps debug datetime msec localtime show-timezone',
      ]],
    ],
  },
  'svc-qos': {
    '分類とマーキング': [
      ['設定例: 電話の通信（EF）を見分ける', [
        'class-map match-any VOICE',
        ' match dscp ef',
        'class-map match-any BIZ',
        ' match dscp af31',
        '!',
        '! 電話をつなぐポート',
        'interface GigabitEthernet1/0/5',
        ' mls qos trust device cisco-phone',
        ' mls qos trust dscp',
      ]],
    ],
    'キューイング': [
      ['設定例: 音声は優先キュー、業務は帯域を確保', [
        'policy-map WAN-OUT',
        ' class VOICE',
        '  priority percent 20',
        ' class BIZ',
        '  bandwidth percent 40',
        ' class class-default',
        '  fair-queue',
      ]],
    ],
    'QoS が効く場所': [
      ['設定例: 回線の契約帯域に合わせて整形してから優先制御', [
        'policy-map SHAPE-100M',
        ' class class-default',
        '  shape average 100000000',
        '  service-policy WAN-OUT',
        '!',
        'interface GigabitEthernet0/0',
        ' service-policy output SHAPE-100M',
      ]],
    ],
  },
  'ops-monitor': {
    '監視の 3 つの手段': [
      ['設定例: 監視サーバへ SNMP と syslog を出す', [
        'snmp-server group MON v3 priv',
        'snmp-server user mon01 MON v3 auth sha <鍵> priv aes 128 <鍵>',
        'snmp-server host 10.1.99.30 version 3 priv mon01',
        'snmp-server enable traps snmp linkdown linkup',
        'logging host 10.1.99.31',
      ]],
    ],
  },
  'ops-log': {
    '重大度': [
      ['設定例: 送る先ごとに重大度を決める', [
        '! 機器内（6 以上を残す）',
        'logging buffered 64000 informational',
        '! syslog サーバへは 4 まで',
        'logging trap warnings',
        'logging console critical',
      ]],
    ],
    'ログの保管': [
      ['設定例: syslog サーバへ送る', [
        'logging host 10.1.99.31',
        'logging source-interface Vlan99',
        'service timestamps log datetime msec localtime',
      ]],
    ],
  },
  'ops-config': {
    '3 つの設定': [
      ['操作例: 実行中の設定を保存する', [
        'SW1# copy running-config startup-config',
        '! 保存しないと、再起動で変更が消える',
      ]],
    ],
    '切り戻し': [
      ['設定例: 設定の世代を自動で残す', [
        'archive',
        ' path flash:archive/cfg',
        ' write-memory           ! 保存のたびに 1 世代残す',
        ' maximum 10',
      ]],
    ],
  },
  'ops-change': {
    '作業枠と切り戻し': [
      ['操作例: リモート作業で入れなくなったときに自動で戻す', [
        'R1# configure terminal revert timer 10',
        'R1(config)# ...作業...',
        '! 10 分以内に確定しないと自動で戻る',
        'R1# configure confirm',
        '!',
        '! 古い機種では reload in 10 → 確定後に reload cancel',
      ]],
    ],
  },
  'ops-auto': {
    'Ansible の構成': [
      ['設定例: インベントリ（inventory.yml）', [
        'all:',
        '  children:',
        '    access:',
        '      hosts:',
        '        sw-acc1: { ansible_host: 10.1.99.11 }',
        '        sw-acc2: { ansible_host: 10.1.99.12 }',
        '  vars:',
        '    ansible_network_os: cisco.ios.ios',
        '    ansible_connection: ansible.netcommon.network_cli',
      ]],
    ],
  },
  'ops-lifecycle': {
    'RMA': [
      ['操作例: 交換前に設定と情報を取っておく', [
        'SW1# copy running-config tftp://10.1.99.40/sw1.cfg',
        'SW1# show inventory          ! 型番・シリアル',
        'SW1# show license summary',
      ]],
    ],
    'OS 更新': [
      ['設定例: 起動する OS を指定して再起動', [
        'SW1# copy tftp://10.1.99.40/new.bin flash:',
        'SW1# verify /md5 flash:new.bin',
        'SW1(config)# boot system flash:new.bin',
        'SW1# copy running-config startup-config',
        'SW1# reload',
        '! IOS-XE の install モードは install add ... activate commit',
      ]],
    ],
  },
  'ops-flow': {
    'フローの記録': [
      ['設定例: Flexible NetFlow を WAN 側に付ける', [
        'flow record REC',
        ' match ipv4 source address',
        ' match ipv4 destination address',
        ' match transport source-port',
        ' match transport destination-port',
        ' match ipv4 protocol',
        ' collect counter bytes',
        ' collect counter packets',
        'flow exporter EXP',
        ' destination 10.1.99.32',
        ' transport udp 2055',
        'flow monitor MON',
        ' record REC',
        ' exporter EXP',
        'interface GigabitEthernet0/0',
        ' ip flow monitor MON input',
        ' ip flow monitor MON output',
      ]],
    ],
  },
  'ts-logs': {
    '変更履歴': [
      ['設定例: 入力された設定コマンドを記録する', [
        'archive',
        ' log config',
        '  logging enable',
        '  ! syslog にも送る',
        '  notify syslog contenttype plaintext',
        '  hidekeys',
      ]],
    ],
  },
  'dc-cloud': {
    'VXLAN / EVPN': [
      ['設定例: NX-OS のリーフ（抜粋）', [
        'feature bgp',
        'feature nv overlay',
        'feature vn-segment-vlan-based',
        'nv overlay evpn',
        '!',
        'vlan 10',
        ' vn-segment 10010   ! VLAN 10 を VNI 10010 に',
        'interface nve1',
        ' source-interface loopback1',
        ' host-reachability protocol bgp',
        ' member vni 10010',
        '  ingress-replication protocol bgp',
      ]],
    ],
    'クラウドとの接続': [
      ['設定例: クラウドとの専用線で BGP（オンプレ側ルータ）', [
        'router bgp 65001',
        ' neighbor 169.254.10.1 remote-as 64512',
        ' neighbor 169.254.10.1 password <鍵>',
        ' address-family ipv4',
        '  network 10.1.0.0 mask 255.255.0.0',
        '  neighbor 169.254.10.1 prefix-list TO-CLOUD out',
      ]],
    ],
  },
});
