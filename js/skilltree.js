/* スキルツリー: 各 Lv の人材像 → 任される仕事 → スキル（その Lv での段）→ 代表の課題 1 本。
   空の節（課題なし・スキル表にない不足）も消さずに持つ。gap はスキル表にない不足で、ref はその根拠にした外部の基準の項目。
   rel:1 はそのスキルを主に測る課題がなく、関連スキルとして扱う課題で代用しているもの。pre は前提スキルの案。 */
window.NW = window.NW || {};
NW.skilltree = {
 "env": "本社 1・拠点数十の、日本の一般的な企業ネットワークを、SIer または情報システム部門の一員として担当する人を想定しています。",
 "bands": [
  [
   "E",
   "切り分け・作業・試験"
  ],
  [
   "A",
   "拠点 LAN"
  ],
  [
   "B",
   "本社・拠点間の経路"
  ],
  [
   "C",
   "インターネット出口"
  ],
  [
   "D",
   "管理・監視"
  ]
 ],
 "band": {
  "l1-media": "A",
  "l1-duplex": "A",
  "l1-counters": "A",
  "l2-vlan": "A",
  "l2-trunk": "A",
  "l2-arp": "A",
  "l2-stp": "A",
  "l2-lag": "A",
  "l2-sec": "A",
  "l2-stack": "A",
  "ha-fhrp": "A",
  "svc-dhcp": "A",
  "svc-wlan": "A",
  "sec-nac": "A",
  "dc-cloud": "A",
  "ip-subnet": "B",
  "rt-principle": "B",
  "ip-plan": "B",
  "ip-v6": "B",
  "rt-static": "B",
  "rt-ospf-adj": "B",
  "rt-ospf-design": "B",
  "ha-converge": "B",
  "sec-vpn": "B",
  "rt-redist": "B",
  "rt-pbr": "B",
  "rt-vrf": "B",
  "svc-qos": "B",
  "sec-nat": "C",
  "sec-acl": "C",
  "sec-fw": "C",
  "rt-bgp-peer": "C",
  "rt-bgp-policy": "C",
  "ha-track": "C",
  "svc-dns": "C",
  "svc-lb": "C",
  "ops-monitor": "D",
  "ops-log": "D",
  "svc-ntp": "D",
  "sec-harden": "D",
  "ops-config": "D",
  "ops-lifecycle": "D",
  "ops-auto": "D",
  "ops-flow": "D",
  "base-model": "E",
  "ts-method": "E",
  "ts-incident": "E",
  "ts-logs": "E",
  "ts-complex": "E",
  "ops-change": "E",
  "ops-doc": "E",
  "ops-capture": "E",
  "req-nfr": "E",
  "test-coverage": "E",
  "test-perf": "E",
  "test-ha": "E",
  "test-opsec": "E",
  "mig-design": "E",
  "base-cli": "E",
  "l2-access-dev": "A",
  "l2-discovery": "A",
  "ts-host": "E",
  "ip-binary": "B",
  "ip-addr": "B",
  "rt-svi": "A",
  "base-l4": "C",
  "base-icmp": "E",
  "design-param": "E",
  "design-flow": "E",
  "req-def": "E",
  "design-basic": "E",
  "design-detail": "E",
  "ops-init": "D",
  "wan-isp": "C",
  "ip-mtu": "C",
  "wan-closed": "B",
  "rt-tunnel": "B",
  "sec-saas": "C",
  "ts-secinc": "C",
  "rt-eigrp": "B",
  "rt-mcast": "B",
  "wan-sdwan": "B",
  "sec-macsec": "A",
  "dc-vswitch": "A",
  "dc-vxlan": "A",
  "sec-copp": "D",
  "ops-api": "D",
  "ops-eem": "D",
  "ops-genai": "D"
 },
 "short": {
  "base-model": "OSI モデル",
  "l1-media": "ケーブル・光",
  "l1-duplex": "速度・Duplex",
  "l1-counters": "IF カウンタ",
  "l2-vlan": "VLAN",
  "l2-trunk": "トランク",
  "l2-arp": "MAC・ARP",
  "l2-stp": "STP",
  "l2-lag": "LAG",
  "l2-sec": "L2 セキュリティ",
  "l2-stack": "スタック",
  "ip-subnet": "サブネット",
  "ip-plan": "アドレス計画",
  "ip-v6": "IPv6",
  "rt-principle": "経路選択",
  "rt-static": "スタティック",
  "rt-ospf-adj": "OSPF 隣接",
  "rt-ospf-design": "OSPF 設計",
  "rt-bgp-peer": "BGP ピア",
  "rt-bgp-policy": "BGP ポリシー",
  "rt-redist": "再配布",
  "rt-pbr": "PBR",
  "rt-vrf": "VRF",
  "ha-fhrp": "FHRP",
  "ha-track": "トラッキング",
  "ha-converge": "収束時間",
  "sec-acl": "ACL",
  "sec-nat": "NAT",
  "sec-fw": "FW",
  "sec-vpn": "VPN",
  "sec-nac": "802.1X",
  "sec-harden": "ハードニング",
  "svc-dhcp": "DHCP",
  "svc-dns": "DNS",
  "svc-ntp": "NTP",
  "svc-wlan": "無線 LAN",
  "svc-qos": "QoS",
  "svc-lb": "LB・プロキシ",
  "ops-monitor": "監視",
  "ops-log": "syslog",
  "ops-config": "設定管理",
  "ops-change": "変更管理",
  "ops-auto": "自動化",
  "ops-capture": "キャプチャ",
  "ops-lifecycle": "交換・OS 更新",
  "ops-flow": "フロー分析",
  "ops-doc": "ドキュメント",
  "ts-method": "切り分け手法",
  "ts-logs": "ログ追跡",
  "ts-complex": "複合障害",
  "ts-incident": "障害対応",
  "req-nfr": "非機能要件",
  "design-flow": "設計の工程",
  "req-def": "要件定義",
  "design-basic": "基本設計",
  "design-detail": "詳細設計",
  "test-coverage": "試験観点",
  "test-perf": "性能試験",
  "test-ha": "切替試験",
  "test-opsec": "運用試験",
  "mig-design": "移行設計",
  "dc-cloud": "DC・クラウド",
  "base-cli": "CLI・show",
  "l2-access-dev": "PoE・音声 VLAN",
  "l2-discovery": "CDP・LLDP",
  "ts-host": "端末側の確認",
  "ip-binary": "2 進数",
  "ip-addr": "アドレスの種類",
  "rt-svi": "SVI・L3 スイッチ",
  "base-l4": "TCP/UDP・ポート",
  "base-icmp": "ICMP・traceroute",
  "design-param": "パラメータシート",
  "ops-init": "初期設定",
  "wan-isp": "回線・ISP 接続",
  "ip-mtu": "MTU・MSS",
  "wan-closed": "閉域網 WAN",
  "rt-tunnel": "GRE・VTI",
  "sec-saas": "SaaS 出口",
  "ts-secinc": "セキュリティ事案",
  "rt-eigrp": "EIGRP",
  "rt-mcast": "マルチキャスト",
  "wan-sdwan": "SD-WAN",
  "sec-macsec": "MACsec",
  "dc-vswitch": "仮想スイッチ",
  "dc-vxlan": "VXLAN",
  "sec-copp": "CoPP",
  "ops-api": "NETCONF・API",
  "ops-eem": "EEM",
  "ops-genai": "生成 AI"
 },
 "levels": [
  {
   "lv": 1,
   "persona": "拠点 LAN の一次対応ができる",
   "jobs": "手順書どおりの変更、監視アラートの一次対応と 1 台で完結する障害の切り分け、故障機の交換、エスカレーション",
   "out": "複数台にまたがる障害、設定値を決めること",
   "tasks": [
    {
     "name": "手順書どおりにポートの VLAN を変え、作業前後を確認する",
     "nodes": [
      {
       "skill": "l2-vlan",
       "stage": "所属を変える",
       "lab": "l2-access-vlan"
      },
      {
       "skill": "ops-change",
       "stage": "手順書どおりに実施",
       "lab": "post-check-compare"
      },
      {
       "skill": "base-cli",
       "lab": "cli-console-first-check"
      },
      {
       "skill": "l2-access-dev",
       "lab": "voice-vlan-seat-move"
      }
     ],
     "short": "ポートの VLAN 変更"
    },
    {
     "name": "監視アラートを受け、影響を見て連絡する",
     "nodes": [
      {
       "skill": "ts-incident",
       "stage": "一次対応",
       "lab": "ops-alert-first-response"
      },
      {
       "skill": "ops-monitor",
       "stage": "アラートを読む",
       "lab": "ops-alert-first-response",
       "rel": 1
      },
      {
       "skill": "ops-log",
       "stage": "ログを読む",
       "lab": "ntp-log-timestamp",
       "rel": 1
      },
      {
       "skill": "svc-ntp",
       "stage": "時刻を確かめる",
       "lab": "ntp-log-timestamp"
      },
      {
       "skill": "ops-doc",
       "stage": "連絡・作業記録",
       "lab": "ops-alert-first-response",
       "rel": 1
      }
     ],
     "short": "アラートの一次対応"
    },
    {
     "name": "「つながらない」を 1 台の範囲で切り分ける",
     "nodes": [
      {
       "skill": "base-model",
       "stage": "レイヤで考える"
      },
      {
       "skill": "ts-method",
       "stage": "切り分けの順番",
       "lab": "pc-traceroute-isolate"
      },
      {
       "skill": "l1-media",
       "stage": "リンクと光",
       "lab": "l1-fiber-txrx-swap"
      },
      {
       "skill": "l2-arp",
       "stage": "MAC と ARP",
       "lab": "l2-default-gateway"
      },
      {
       "skill": "ip-subnet",
       "stage": "サブネット",
       "lab": "design-branch-ip-plan"
      },
      {
       "skill": "rt-principle",
       "stage": "ルート表を読む",
       "lab": "pc-traceroute-isolate",
       "rel": 1
      },
      {
       "skill": "svc-dns",
       "stage": "名前解決",
       "lab": "dns-stale-cache"
      },
      {
       "skill": "svc-dhcp",
       "stage": "端末側の取得",
       "lab": "l2-access-vlan",
       "rel": 1
      },
      {
       "skill": "l2-sec",
       "stage": "err-disable",
       "lab": "l2-portsec-errdisable"
      },
      {
       "skill": "l2-discovery",
       "lab": "cdp-diagram-check"
      },
      {
       "skill": "ts-host",
       "lab": "pc-static-dns"
      },
      {
       "skill": "svc-wlan"
      }
     ],
     "short": "1 台の範囲の切り分け"
    },
    {
     "name": "故障機を代替機に入れ替える",
     "nodes": [
      {
       "skill": "ops-lifecycle",
       "stage": "交換",
       "lab": "ops-rma-replace"
      },
      {
       "skill": "ops-config",
       "stage": "バックアップから戻す",
       "lab": "ops-rma-replace",
       "rel": 1
      }
     ],
     "short": "故障機の入れ替え"
    }
   ],
   "subs": [],
   "steps": [
    {
     "id": "1-1",
     "short": "レイヤ",
     "name": "レイヤとカプセル化",
     "nodes": [
      {
       "skill": "base-model",
       "stage": "層の役割",
       "lab": "layer-headers-router"
      }
     ]
    },
    {
     "id": "1-2",
     "short": "機器の操作",
     "name": "機器への接続と操作",
     "nodes": [
      {
       "skill": "base-cli",
       "stage": "接続と show",
       "lab": "cli-console-first-check"
      }
     ]
    },
    {
     "id": "1-3",
     "short": "物理層",
     "name": "物理層",
     "nodes": [
      {
       "skill": "l1-media",
       "stage": "種類とリンク",
       "lab": "l1-fiber-txrx-swap"
      },
      {
       "skill": "l1-duplex",
       "stage": "status を読む",
       "lab": "duplex-status-read"
      },
      {
       "skill": "l2-discovery",
       "stage": "構成図と照合",
       "lab": "cdp-diagram-check"
      }
     ]
    },
    {
     "id": "1-4",
     "short": "2 進数",
     "name": "2 進数と 16 進数",
     "nodes": [
      {
       "skill": "ip-binary",
       "stage": "変換",
       "lab": "mask-and-network"
      }
     ]
    },
    {
     "id": "1-5",
     "short": "L2 スイッチ",
     "name": "Ethernet と L2 スイッチ",
     "nodes": [
      {
       "skill": "l2-arp",
       "stage": "MAC 学習",
       "lab": "l2-default-gateway"
      },
      {
       "skill": "l2-vlan",
       "stage": "アクセスポート",
       "lab": "l2-access-vlan"
      },
      {
       "skill": "l2-access-dev",
       "stage": "端末に合わせる",
       "lab": "voice-vlan-seat-move"
      },
      {
       "skill": "l2-stp",
       "stage": "ループと BPDU Guard",
       "lab": "ops-alert-first-response",
       "rel": 1
      },
      {
       "skill": "l2-sec",
       "stage": "err-disable の復旧",
       "lab": "l2-portsec-errdisable"
      },
      {
       "skill": "sec-nac",
       "stage": "認証の状態を読む",
       "lab": "dot1x-status-read"
      }
     ]
    },
    {
     "id": "1-6",
     "short": "IPv4",
     "name": "IPv4 とサブネット",
     "nodes": [
      {
       "skill": "ip-subnet",
       "stage": "計算と VLAN の対応",
       "lab": "design-branch-ip-plan"
      },
      {
       "skill": "ip-addr",
       "stage": "RFC 1918",
       "lab": "address-kind-triage"
      },
      {
       "skill": "ts-host",
       "stage": "端末側で確かめる",
       "lab": "pc-static-dns"
      }
     ]
    },
    {
     "id": "1-7",
     "short": "ルーティング",
     "name": "ルーティング（スタティックを設定して経路表を読む）",
     "nodes": [
      {
       "skill": "rt-principle",
       "stage": "経路表を読む",
       "lab": "pc-traceroute-isolate",
       "rel": 1
      },
      {
       "skill": "rt-static",
       "stage": "手順書どおり設定",
       "lab": "pc-traceroute-isolate",
       "rel": 1
      },
      {
       "skill": "rt-ospf-adj",
       "stage": "O の経路と隣接を読む",
       "lab": "build-ospf-from-sheet"
      }
     ]
    },
    {
     "id": "1-8",
     "short": "構成を読む",
     "name": "拠点スイッチの構成を読む",
     "nodes": [
      {
       "skill": "rt-svi",
       "stage": "Vlan IF を読む",
       "lab": "svi-vlan-not-created"
      },
      {
       "skill": "l2-trunk",
       "stage": "許可 VLAN を読む",
       "lab": "ops-branch-build",
       "rel": 1
      },
      {
       "skill": "l2-lag",
       "stage": "状態を読む",
       "lab": "lag-summary-read"
      }
     ]
    },
    {
     "id": "1-9",
     "short": "TCP・DHCP・DNS",
     "name": "トランスポートとアプリ",
     "nodes": [
      {
       "skill": "base-l4",
       "stage": "番号",
       "lab": "tcp-port-two-servers"
      },
      {
       "skill": "base-icmp",
       "stage": "TTL",
       "lab": "traceroute-loop-report"
      },
      {
       "skill": "svc-dhcp",
       "stage": "取得とリレーを読む",
       "lab": "l2-access-vlan",
       "rel": 1
      },
      {
       "skill": "svc-dns",
       "stage": "名前解決",
       "lab": "dns-stale-cache"
      }
     ]
    },
    {
     "id": "1-10",
     "short": "ACL を読む",
     "name": "ACL の基本",
     "nodes": [
      {
       "skill": "sec-acl",
       "stage": "ヒットと方向を読む",
       "lab": "acl-hit-direction-read"
      }
     ]
    },
    {
     "id": "1-11",
     "short": "無線 LAN",
     "name": "無線 LAN の基本",
     "nodes": [
      {
       "skill": "svc-wlan",
       "stage": "SSID・AP と一次切り分け",
       "lab": "wlan-client-triage"
      }
     ]
    },
    {
     "id": "1-12",
     "short": "運用の基本",
     "name": "運用の基本",
     "nodes": [
      {
       "skill": "svc-ntp",
       "stage": "時刻",
       "lab": "ntp-log-timestamp"
      },
      {
       "skill": "ops-log",
       "stage": "読む",
       "lab": "ntp-log-timestamp",
       "rel": 1
      },
      {
       "skill": "ops-monitor",
       "stage": "アラートを読む",
       "lab": "ops-alert-first-response",
       "rel": 1
      },
      {
       "skill": "ops-change",
       "stage": "手順書どおりに実施",
       "lab": "post-check-compare"
      },
      {
       "skill": "design-param",
       "stage": "読む",
       "lab": "param-sheet-verify"
      },
      {
       "skill": "ops-doc",
       "stage": "記録と連絡",
       "lab": "ops-alert-first-response",
       "rel": 1
      }
     ]
    },
    {
     "id": "1-13",
     "short": "一次対応",
     "name": "切り分けと一次対応",
     "nodes": [
      {
       "skill": "ts-method",
       "stage": "層ごと",
       "lab": "pc-traceroute-isolate"
      },
      {
       "skill": "ts-incident",
       "stage": "一次対応",
       "lab": "ops-alert-first-response"
      }
     ]
    },
    {
     "id": "1-14",
     "short": "機器の交換",
     "name": "機器の交換",
     "nodes": [
      {
       "skill": "ops-config",
       "stage": "戻す",
       "lab": "ops-rma-replace",
       "rel": 1
      },
      {
       "skill": "ops-lifecycle",
       "stage": "交換・OS の版と転送",
       "lab": "ops-rma-replace"
      }
     ]
    }
   ],
   "marks": [
    {
     "name": "手順書どおりにポートの VLAN を変え、作業前後を確認する",
     "after": "1-12",
     "short": "ポートの VLAN 変更"
    },
    {
     "name": "監視アラートを受け、影響を見て連絡する",
     "after": "1-13",
     "short": "アラートの一次対応"
    },
    {
     "name": "「つながらない」を 1 台の範囲で切り分ける",
     "after": "1-13",
     "short": "1 台の範囲の切り分け"
    },
    {
     "name": "故障機を代替機に入れ替える",
     "after": "1-14",
     "short": "故障機の入れ替え"
    }
   ]
  },
  {
   "lv": 2,
   "persona": "本社と拠点のネットワークを 1 人で任せられる",
   "jobs": "L2/L3 スイッチとルータの構築・変更・二次切り分け。拠点間 VPN、ISP との BGP、NAT と ACL の出口、管理アクセスの守りまで",
   "out": "仕組みまで潜る原因究明、複数機能をまたぐ設計",
   "tasks": [
    {
     "name": "拠点・フロアを構築する",
     "nodes": [
      {
       "skill": "l2-trunk",
       "stage": "トランク",
       "lab": "l2-trunk-allowed"
      },
      {
       "skill": "l2-stp",
       "stage": "STP",
       "lab": "l2-mac-flap-loop"
      },
      {
       "skill": "l2-lag",
       "stage": "LAG",
       "lab": "lag-member-suspended"
      },
      {
       "skill": "ha-fhrp",
       "stage": "GW 冗長",
       "lab": "hsrp-preempt-missing"
      },
      {
       "skill": "svc-dhcp",
       "stage": "リレー",
       "lab": "dhcp-relay-missing"
      },
      {
       "skill": "ip-plan",
       "stage": "払い出し",
       "lab": "ospf-area-design",
       "rel": 1
      },
      {
       "skill": "rt-svi"
      }
     ],
     "short": "拠点・フロアの構築"
    },
    {
     "name": "インターネット出口を持つ",
     "nodes": [
      {
       "skill": "sec-nat",
       "stage": "NAT",
       "lab": "nat-inside-missing"
      },
      {
       "skill": "sec-acl",
       "stage": "ACL",
       "lab": "acl-guest-dns"
      },
      {
       "skill": "rt-bgp-peer",
       "stage": "ISP との BGP",
       "lab": "bgp-ibgp-update-source"
      },
      {
       "skill": "ha-track",
       "stage": "回線断の検知",
       "lab": "hsrp-track-failover"
      },
      {
       "skill": "wan-isp",
       "lab": "pppoe-dialer-pool"
      }
     ],
     "short": "インターネット出口"
    },
    {
     "name": "本社と拠点を経路でつなぐ",
     "nodes": [
      {
       "skill": "rt-static",
       "stage": "スタティック",
       "lab": "rt-static-return"
      },
      {
       "skill": "rt-ospf-adj",
       "stage": "OSPF 隣接",
       "lab": "ospf-passive-default"
      },
      {
       "skill": "sec-vpn",
       "stage": "拠点間 VPN",
       "lab": "ipsec-phase1-mismatch"
      },
      {
       "skill": "rt-tunnel",
       "lab": "vti-recursive-routing"
      }
     ],
     "short": "本社と拠点の経路"
    },
    {
     "name": "管理アクセスと監視を整える",
     "nodes": [
      {
       "skill": "sec-harden",
       "stage": "SSH・AAA",
       "lab": "ssh-hardening"
      },
      {
       "skill": "ops-monitor",
       "stage": "監視項目を決める",
       "lab": "snmp-monitor-design"
      },
      {
       "skill": "ops-log",
       "stage": "ログ転送",
       "lab": "test-nfr-ops-security-exec",
       "rel": 1
      },
      {
       "gap": "OS の更新と脆弱性対応",
       "ref": "CCNA 4.2、NW スペシャリスト 4-4・5-4",
       "short": "OS 更新",
       "after": [
        "ops-config"
       ],
       "band": "D"
      }
     ],
     "short": "管理アクセスと監視"
    },
    {
     "name": "変更作業の手順書を作って実施する",
     "nodes": [
      {
       "skill": "ops-change",
       "stage": "手順書を作る",
       "lab": "ops-uplink-move-procedure"
      },
      {
       "skill": "ops-config",
       "stage": "差分と切り戻し",
       "lab": "archive-diff-rollback"
      },
      {
       "gap": "構成台帳（機器・IP・回線）の管理",
       "ref": "NW スペシャリスト 4-6",
       "short": "構成台帳",
       "after": [
        "ops-config"
       ],
       "band": "D"
      }
     ],
     "short": "変更の手順書と実施"
    },
    {
     "name": "複数台にまたがる障害を二次切り分けする",
     "nodes": [
      {
       "skill": "l1-duplex",
       "stage": "速度・デュプレックス",
       "lab": "l2-duplex-mismatch"
      },
      {
       "skill": "l1-counters",
       "stage": "IF カウンタ",
       "lab": "l2-duplex-mismatch",
       "rel": 1
      },
      {
       "skill": "ops-capture",
       "stage": "キャプチャを取る",
       "lab": "capture-arp-duplicate-ip"
      },
      {
       "skill": "ts-logs",
       "stage": "時系列で追う",
       "lab": "l2-mac-flap-loop",
       "rel": 1
      },
      {
       "skill": "ts-complex",
       "stage": "複数原因を順に解く",
       "lab": "l2-newfloor-noip"
      },
      {
       "gap": "ミラーポート（SPAN・RSPAN）でキャプチャを取る",
       "ref": "ENCOR 4.3",
       "short": "SPAN",
       "after": [
        "ops-capture"
       ],
       "band": "D"
      }
     ],
     "short": "二次切り分け"
    },
    {
     "name": "構築後の受け入れ試験をする",
     "nodes": [
      {
       "skill": "test-perf",
       "stage": "性能試験の実施",
       "lab": "iperf-wan-acceptance"
      },
      {
       "skill": "test-opsec",
       "stage": "運用項目の試験",
       "lab": "test-nfr-ops-security-exec"
      }
     ],
     "short": "受け入れ試験"
    }
   ],
   "subs": [
    {
     "name": "WAN の応用",
     "persona": "キャリアの閉域網やテナント分離を扱える人",
     "why": "VRF・PBR はキャリアや DC 側で使う。Lv2 の企業網はスタティック、OSPF、VPN、BGP で回る",
     "nodes": [
      {
       "skill": "rt-vrf",
       "lab": "vrf-ip-removed"
      },
      {
       "skill": "rt-pbr",
       "lab": "pbr-guest-isp2"
      },
      {
       "skill": "wan-sdwan",
       "lab": "sdwan-app-route-design"
      }
     ]
    },
    {
     "name": "端末接続の制御",
     "persona": "802.1X のない拠点や暗号化まで含めて、端末の接続を絞れる人",
     "why": "端末の接続制御はメインの 802.1X・MAC 認証で扱う。Port Security は 802.1X のない古い拠点などに残る程度",
     "nodes": [
      {
       "skill": "l2-sec",
       "stage": "Port Security",
       "short": "Port Security",
       "lab": "portsec-phone-max1"
      },
      {
       "skill": "sec-macsec",
       "lab": "macsec-ckn-mismatch"
      }
     ]
    },
    {
     "name": "無線・LB",
     "persona": "無線の設計やサーバ側の負荷分散を任せられる人",
     "why": "メインの Lv1 で無線の基本と一次切り分けを扱う。チャネル設計や AP 台数の設計は専任かベンダーが担う",
     "nodes": [
      {
       "skill": "svc-wlan",
       "lab": "wlan-channel-design"
      },
      {
       "skill": "svc-lb",
       "lab": "lb-healthcheck-design"
      }
     ]
    },
    {
     "name": "機器の保護",
     "persona": "インターネットに面した機器の CPU を、大量の自分宛ての通信から守れる人",
     "why": "メインの Lv2 で管理アクセスの絞り込み（ハードニング）を扱う。CoPP は機種の既定のポリシーで足りることが多く、調整するのはインターネットの境界や大きな網",
     "nodes": [
      {
       "skill": "sec-copp",
       "lab": "copp-ntp-class-default"
      }
     ]
    }
   ],
   "steps": [
    {
     "id": "2-1",
     "short": "初期設定と手順書",
     "name": "作業の型と初期設定",
     "nodes": [
      {
       "skill": "ops-change",
       "stage": "手順書と切り戻しを書く",
       "lab": "ops-uplink-move-procedure"
      },
      {
       "skill": "design-param",
       "stage": "埋めて作る",
       "lab": "branch-param-sheet-fill"
      },
      {
       "skill": "ops-init",
       "stage": "キッティング",
       "lab": "kitting-ssh-gateway"
      }
     ]
    },
    {
     "id": "2-2",
     "short": "スイッチの構築",
     "name": "スイッチの構築",
     "nodes": [
      {
       "skill": "l2-trunk",
       "stage": "組む",
       "lab": "l2-trunk-allowed"
      },
      {
       "skill": "l2-stp",
       "stage": "設計",
       "lab": "l2-mac-flap-loop"
      },
      {
       "skill": "l2-lag",
       "stage": "組む",
       "lab": "lag-member-suspended"
      },
      {
       "skill": "l1-counters",
       "stage": "読解",
       "lab": "l2-duplex-mismatch",
       "rel": 1
      },
      {
       "skill": "l1-duplex",
       "stage": "不一致の切り分け",
       "lab": "l2-duplex-mismatch"
      }
     ]
    },
    {
     "id": "2-3",
     "short": "ゲートウェイ",
     "name": "VLAN 間ルーティングとゲートウェイ",
     "nodes": [
      {
       "skill": "ip-plan",
       "stage": "拠点の計画",
       "lab": "ospf-area-design",
       "rel": 1
      },
      {
       "skill": "rt-svi",
       "stage": "組む",
       "lab": "l3sw-ip-routing-build"
      },
      {
       "skill": "svc-dhcp",
       "stage": "リレーを組む",
       "lab": "dhcp-relay-missing"
      },
      {
       "skill": "ha-fhrp",
       "stage": "組む",
       "lab": "hsrp-preempt-missing"
      }
     ]
    },
    {
     "id": "2-4",
     "short": "ルーティング構築",
     "name": "ルーティングの構築",
     "nodes": [
      {
       "skill": "rt-static",
       "stage": "戻り経路・フローティング",
       "lab": "rt-static-return"
      },
      {
       "skill": "rt-ospf-adj",
       "stage": "組む",
       "lab": "ospf-passive-default"
      }
     ]
    },
    {
     "id": "2-5",
     "short": "ACL と NAT",
     "name": "ACL と NAT を書く",
     "nodes": [
      {
       "skill": "sec-acl",
       "stage": "書いて適用",
       "lab": "acl-guest-dns"
      },
      {
       "skill": "sec-nat",
       "stage": "組む",
       "lab": "nat-inside-missing"
      }
     ]
    },
    {
     "id": "2-6",
     "short": "IPv6",
     "name": "IPv6 の基本",
     "nodes": [
      {
       "skill": "ip-v6",
       "stage": "アドレスと SLAAC",
       "lab": "ipv6-ra-missing"
      }
     ]
    },
    {
     "id": "2-7",
     "short": "インターネット出口",
     "name": "インターネット出口",
     "nodes": [
      {
       "skill": "wan-isp",
       "stage": "PPPoE・IPoE・固定 IP",
       "lab": "pppoe-dialer-pool"
      },
      {
       "skill": "ip-mtu",
       "stage": "PPPoE",
       "lab": "pppoe-mss-blackhole"
      },
      {
       "skill": "sec-fw",
       "stage": "ポリシーを読み書き",
       "lab": "fw-rule-below-deny"
      },
      {
       "skill": "rt-bgp-peer",
       "stage": "ISP と eBGP",
       "lab": "bgp-ibgp-update-source"
      },
      {
       "skill": "rt-redist",
       "stage": "デフォルトルートを流す・フィルタ",
       "lab": "ospf-default-from-bgp"
      },
      {
       "skill": "ha-track",
       "stage": "回線切替",
       "lab": "hsrp-track-failover"
      }
     ]
    },
    {
     "id": "2-8",
     "short": "拠点間 WAN",
     "name": "本社と拠点をつなぐ WAN",
     "nodes": [
      {
       "skill": "wan-closed",
       "stage": "キャリアとの経路",
       "lab": "ipvpn-ce-advertise"
      },
      {
       "skill": "sec-vpn",
       "stage": "インターネット VPN",
       "lab": "ipsec-phase1-mismatch"
      },
      {
       "skill": "rt-tunnel",
       "stage": "OSPF を通す",
       "lab": "vti-recursive-routing"
      }
     ]
    },
    {
     "id": "2-9",
     "short": "品質と管理",
     "name": "品質と管理の仕上げ",
     "nodes": [
      {
       "skill": "svc-qos",
       "stage": "マーキングの確認",
       "lab": "design-wan-bandwidth",
       "rel": 1
      },
      {
       "skill": "sec-harden",
       "stage": "VTY・不要サービス",
       "lab": "ssh-hardening"
      },
      {
       "skill": "sec-nac",
       "stage": "802.1X を設定",
       "lab": "dot1x-radius-key"
      },
      {
       "skill": "ops-monitor",
       "stage": "SNMP を設定",
       "lab": "snmp-monitor-design"
      },
      {
       "skill": "ops-log",
       "stage": "設定",
       "lab": "test-nfr-ops-security-exec",
       "rel": 1
      },
      {
       "skill": "ops-config",
       "stage": "バックアップ・差分",
       "lab": "archive-diff-rollback"
      },
      {
       "skill": "ops-lifecycle",
       "stage": "更新の手順と切り戻し",
       "lab": "os-upgrade-boot-system"
      },
      {
       "skill": "ops-doc",
       "stage": "台帳の更新",
       "lab": "ledger-update-after-rma"
      }
     ]
    },
    {
     "id": "2-10",
     "short": "二次切り分け",
     "name": "二次切り分け",
     "nodes": [
      {
       "skill": "ops-capture",
       "stage": "SPAN で取って読む",
       "lab": "span-source-direction"
      },
      {
       "skill": "ts-logs",
       "stage": "突き合わせ",
       "lab": "l2-mac-flap-loop",
       "rel": 1
      },
      {
       "skill": "ts-complex",
       "stage": "複数原因",
       "lab": "l2-newfloor-noip"
      }
     ]
    },
    {
     "id": "2-11",
     "short": "構築後の試験",
     "name": "構築後の試験",
     "nodes": [
      {
       "gap": "単体試験・結合試験の項目",
       "ref": "日本の SIer の実務",
       "short": "単体・結合試験",
       "stage": "項目",
       "after": [],
       "band": "E"
      },
      {
       "skill": "test-perf",
       "stage": "実施",
       "lab": "iperf-wan-acceptance"
      },
      {
       "skill": "test-opsec",
       "stage": "実施",
       "lab": "test-nfr-ops-security-exec"
      }
     ]
    }
   ],
   "marks": [
    {
     "name": "拠点・フロアを構築する",
     "after": "2-3",
     "short": "拠点・フロアの構築"
    },
    {
     "name": "インターネット出口を持つ",
     "after": "2-7",
     "short": "インターネット出口"
    },
    {
     "name": "本社と拠点を経路でつなぐ",
     "after": "2-8",
     "short": "本社と拠点の経路"
    },
    {
     "name": "管理アクセスと監視を整える",
     "after": "2-9",
     "short": "管理アクセスと監視"
    },
    {
     "name": "変更作業の手順書を作って実施する",
     "after": "2-9",
     "short": "変更の手順書と実施"
    },
    {
     "name": "複数台にまたがる障害を二次切り分けする",
     "after": "2-10",
     "short": "二次切り分け"
    },
    {
     "name": "構築後の試験をする（単体・結合・運用）",
     "after": "2-11",
     "short": "構築後の試験"
    }
   ]
  },
  {
   "lv": 3,
   "persona": "企業ネットワーク全体の詳細設計と、難しい障害を任せられる",
   "jobs": "冗長化と収束、FW と NAT と経路、音声の QoS をまたぐ設計と試験設計。要件から方式を比べた基本設計、移行設計と切替の判定。ログとキャプチャからの原因究明と障害報告書、大きな障害の対応指揮。他人の設計・手順のレビュー",
   "out": "予算・契約・体制など、ネットワークの外の決定",
   "tasks": [
    {
     "name": "冗長構成全体を設計し、切替試験をする",
     "nodes": [
      {
       "skill": "ha-fhrp",
       "stage": "冗長の設計",
       "lab": "design-ha-core"
      },
      {
       "skill": "ha-converge",
       "stage": "収束時間",
       "lab": "bfd-convergence-design"
      },
      {
       "skill": "rt-ospf-design",
       "stage": "エリア・コスト",
       "lab": "build-ospf-template-review"
      },
      {
       "skill": "test-coverage",
       "stage": "試験観点",
       "lab": "test-plan-from-requirements"
      },
      {
       "skill": "test-ha",
       "stage": "切替試験",
       "lab": "test-failover-plan"
      },
      {
       "gap": "詳細設計書・パラメータシートの作成",
       "ref": "NW スペシャリスト 2-2・3-1",
       "short": "パラメータシート",
       "after": [
        "rt-ospf-design",
        "ops-change"
       ],
       "band": "E"
      }
     ],
     "short": "冗長設計と切替試験"
    },
    {
     "name": "FW・NAT・経路をまたいで設計する",
     "nodes": [
      {
       "skill": "sec-fw",
       "stage": "ゾーンとポリシー",
       "lab": "fw-asymmetric-return"
      },
      {
       "skill": "sec-acl",
       "stage": "ACL の設計",
       "lab": "final-branch-smb",
       "rel": 1
      },
      {
       "skill": "rt-bgp-policy",
       "stage": "マルチホーム",
       "lab": "bgp-second-isp-no-advert"
      },
      {
       "gap": "クラウド・SaaS 向け出口の設計（ローカルブレイクアウト・プロキシ）",
       "ref": "NW スペシャリスト 2-1・2-2",
       "short": "SaaS 出口",
       "after": [
        "sec-fw"
       ],
       "band": "C"
      }
     ],
     "short": "FW・NAT・経路の設計"
    },
    {
     "name": "音声・会議の品質を設計する",
     "nodes": [
      {
       "skill": "svc-qos",
       "stage": "QoS",
       "lab": "qos-voice-policy"
      },
      {
       "skill": "req-nfr",
       "stage": "帯域の見積り",
       "lab": "test-nfr-performance",
       "rel": 1
      }
     ],
     "short": "音声の品質設計"
    },
    {
     "name": "難しい障害の原因を突き止め、報告する",
     "nodes": [
      {
       "skill": "base-model",
       "stage": "MTU などの仕組み",
       "lab": "capture-tcp-mtu-blackhole"
      },
      {
       "skill": "ops-capture",
       "stage": "キャプチャを読み解く",
       "lab": "nat-sip-alg-capture"
      },
      {
       "skill": "ts-complex",
       "stage": "複合障害",
       "lab": "final-branch-smb"
      },
      {
       "skill": "ops-doc",
       "stage": "障害報告書",
       "lab": "ops-incident-report"
      },
      {
       "gap": "セキュリティインシデントの対応（不正通信の検知と遮断）",
       "ref": "NW スペシャリスト 5-4、ENCOR 5.4",
       "short": "セキュリティ事案",
       "after": [
        "sec-fw",
        "ops-capture"
       ],
       "band": "C"
      }
     ],
     "short": "難しい障害と報告"
    },
    {
     "name": "他人の設計・手順・テンプレートをレビューする",
     "nodes": [
      {
       "skill": "ops-change",
       "stage": "手順のレビュー",
       "lab": "test-procedure-review"
      },
      {
       "skill": "rt-ospf-design",
       "stage": "テンプレートのレビュー",
       "lab": "build-ospf-template-review"
      },
      {
       "gap": "設計レビュー（他人の設計書を観点で確かめる）",
       "ref": "NW スペシャリスト 2-5",
       "short": "設計レビュー",
       "after": [
        "ops-change"
       ],
       "band": "E"
      }
     ],
     "short": "設計・手順のレビュー"
    },
    {
     "name": "性能試験を設計する",
     "nodes": [
      {
       "skill": "test-perf",
       "stage": "試験設計と合否基準",
       "lab": "test-nfr-performance"
      }
     ],
     "short": "性能試験の設計"
    },
    {
     "name": "要件から方式を比べ、基本設計をまとめる",
     "nodes": [
      {
       "skill": "req-nfr",
       "stage": "要件の数値化と方式の比較",
       "lab": "test-nfr-availability"
      }
     ],
     "short": "要件と基本設計"
    },
    {
     "name": "大きな障害の対応を指揮する",
     "nodes": [
      {
       "skill": "ts-incident",
       "stage": "対応の指揮",
       "lab": "ops-major-incident-command"
      }
     ],
     "short": "障害対応の指揮"
    },
    {
     "name": "移行を設計し、切替を判定する",
     "nodes": [
      {
       "skill": "mig-design",
       "stage": "移行設計と切替の判定",
       "lab": "carrier-l3vpn-migration"
      }
     ],
     "short": "移行設計と切替判定"
    }
   ],
   "subs": [
    {
     "name": "経路制御の応用",
     "persona": "既存網に残る EIGRP や映像配信の網を扱える人",
     "why": "再配布の設計はメインの Lv3 で扱う。EIGRP は既存網に残っていることがあり OSPF への移行で使う。マルチキャストは映像配信や一部の業務システムに限られる",
     "nodes": [
      {
       "skill": "rt-eigrp",
       "lab": "eigrp-passive-wan"
      },
      {
       "skill": "rt-mcast",
       "lab": "mcast-pim-missing-hop"
      }
     ]
    },
    {
     "name": "DC・クラウド",
     "persona": "DC やクラウドの接続を任せられる人",
     "why": "拠点中心の企業網では専任か事業者に任せることが多い",
     "nodes": [
      {
       "skill": "l2-stack",
       "lab": "stack-mlag-design"
      },
      {
       "skill": "dc-cloud",
       "lab": "cloud-dx-vpn-design"
      },
      {
       "skill": "dc-vswitch",
       "lab": "vswitch-vlan30-trunk"
      },
      {
       "skill": "dc-vxlan",
       "lab": "vxlan-underlay-mtu"
      }
     ]
    },
    {
     "name": "自動化・容量",
     "persona": "台数の多い作業を自動化し、利用率の傾向で増速を判断する人",
     "why": "自動化を前提にしていない現場がまだ多い。Lv3 は大きな作業を手順書とレビューで段取れればよい",
     "nodes": [
      {
       "skill": "ops-auto",
       "lab": "ansible-playbook-review"
      },
      {
       "skill": "ops-flow",
       "lab": "design-wan-bandwidth",
       "rel": 1
      },
      {
       "skill": "ops-api",
       "lab": "restconf-https-missing"
      },
      {
       "skill": "ops-eem",
       "lab": "eem-applet-review"
      },
      {
       "skill": "ops-genai",
       "lab": "genai-ospf-prompt-check"
      }
     ]
    }
   ],
   "steps": [
    {
     "id": "3-1",
     "short": "経路と冗長の設計",
     "name": "経路と冗長の設計",
     "nodes": [
      {
       "skill": "rt-ospf-design",
       "stage": "エリア・集約",
       "lab": "build-ospf-template-review"
      },
      {
       "skill": "rt-redist",
       "stage": "どこで何を流すか",
       "lab": "redist-route-map"
      },
      {
       "skill": "ha-converge",
       "stage": "BFD・タイマ",
       "lab": "bfd-convergence-design"
      },
      {
       "skill": "ha-fhrp",
       "stage": "設計",
       "lab": "design-ha-core"
      }
     ]
    },
    {
     "id": "3-2",
     "short": "境界の設計",
     "name": "境界の設計",
     "nodes": [
      {
       "skill": "sec-acl",
       "stage": "設計",
       "lab": "final-branch-smb",
       "rel": 1
      },
      {
       "skill": "sec-fw",
       "stage": "ゾーン・非対称",
       "lab": "fw-asymmetric-return"
      },
      {
       "skill": "rt-bgp-policy",
       "stage": "LP・AS-PATH",
       "lab": "bgp-second-isp-no-advert"
      },
      {
       "skill": "sec-saas",
       "stage": "ブレイクアウト",
       "lab": "breakout-fw-exchange-deny"
      }
     ]
    },
    {
     "id": "3-3",
     "short": "要件と品質",
     "name": "要件と品質",
     "nodes": [
      {
       "skill": "design-flow",
       "stage": "工程と成果物",
       "lab": "test-plan-from-requirements",
       "rel": 1
      },
      {
       "skill": "req-def",
       "stage": "範囲・機能・規模",
       "lab": "design-basic-from-requirements",
       "rel": 1
      },
      {
       "skill": "req-nfr",
       "stage": "非機能要件",
       "lab": "test-nfr-availability"
      },
      {
       "skill": "svc-qos",
       "stage": "設計",
       "lab": "qos-voice-policy"
      }
     ]
    },
    {
     "id": "3-4",
     "short": "設計書",
     "name": "設計書",
     "nodes": [
      {
       "skill": "design-basic",
       "stage": "方式を選ぶ",
       "lab": "design-basic-from-requirements"
      },
      {
       "skill": "design-detail",
       "stage": "値と資料",
       "lab": "param-sheet-review-pair",
       "rel": 1
      },
      {
       "skill": "design-param",
       "stage": "項目を決める・レビュー",
       "lab": "param-sheet-review-pair"
      },
      {
       "skill": "ops-doc",
       "stage": "設計書・報告書",
       "lab": "ops-incident-report"
      }
     ]
    },
    {
     "id": "3-5",
     "short": "試験の設計",
     "name": "試験の設計",
     "nodes": [
      {
       "skill": "test-coverage",
       "stage": "網羅",
       "lab": "test-plan-from-requirements"
      },
      {
       "skill": "test-ha",
       "stage": "切替試験",
       "lab": "test-failover-plan"
      },
      {
       "skill": "test-perf",
       "stage": "設計",
       "lab": "test-nfr-performance"
      }
     ]
    },
    {
     "id": "3-6",
     "short": "難しい障害",
     "name": "難しい障害",
     "nodes": [
      {
       "skill": "ops-capture",
       "stage": "プロトコルを追う",
       "lab": "nat-sip-alg-capture"
      },
      {
       "skill": "base-model",
       "stage": "レイヤをまたぐ原因",
       "lab": "capture-tcp-mtu-blackhole"
      },
      {
       "skill": "ts-complex",
       "stage": "複合障害",
       "lab": "final-branch-smb"
      },
      {
       "skill": "ts-secinc",
       "stage": "対応",
       "lab": "c2-host-trace-isolate"
      },
      {
       "skill": "ts-incident",
       "stage": "対応の指揮",
       "lab": "ops-major-incident-command"
      }
     ]
    },
    {
     "id": "3-7",
     "short": "レビュー",
     "name": "レビュー",
     "nodes": [
      {
       "skill": "ops-change",
       "stage": "レビュー",
       "lab": "test-procedure-review"
      }
     ]
    },
    {
     "id": "3-8",
     "short": "移行",
     "name": "移行の設計と判定",
     "nodes": [
      {
       "skill": "mig-design",
       "stage": "移行設計・切替の判定",
       "lab": "carrier-l3vpn-migration"
      }
     ]
    }
   ],
   "marks": [
    {
     "name": "FW・NAT・経路をまたいで設計する",
     "after": "3-2",
     "short": "FW・NAT・経路の設計"
    },
    {
     "name": "音声・会議の品質を設計する",
     "after": "3-3",
     "short": "音声の品質設計"
    },
    {
     "name": "要件から方式を比べ、基本設計をまとめる",
     "after": "3-4",
     "short": "要件と基本設計"
    },
    {
     "name": "冗長構成全体を設計し、切替試験をする",
     "after": "3-5",
     "short": "冗長設計と切替試験"
    },
    {
     "name": "性能試験を設計する",
     "after": "3-5",
     "short": "性能試験の設計"
    },
    {
     "name": "難しい障害の原因を突き止め、報告する",
     "after": "3-6",
     "short": "難しい障害と報告"
    },
    {
     "name": "大きな障害の対応を指揮する",
     "after": "3-6",
     "short": "障害対応の指揮"
    },
    {
     "name": "他人の設計・手順・テンプレートをレビューする",
     "after": "3-7",
     "short": "設計・手順のレビュー"
    },
    {
     "name": "移行を設計し、切替を判定する",
     "after": "3-8",
     "short": "移行設計と切替判定"
    }
   ]
  }
 ],
 "loose": [],
 "pre": {
  "l1-media": [
   "base-model"
  ],
  "l1-duplex": [
   "l1-media"
  ],
  "l1-counters": [
   "l1-duplex"
  ],
  "l2-vlan": [
   "base-model"
  ],
  "l2-arp": [
   "base-model"
  ],
  "l2-trunk": [
   "l2-vlan"
  ],
  "l2-stp": [
   "l2-trunk"
  ],
  "l2-lag": [
   "l2-stp",
   "l1-media"
  ],
  "l2-sec": [
   "l2-vlan",
   "l2-arp"
  ],
  "l2-stack": [
   "l2-lag"
  ],
  "ip-subnet": [
   "base-model"
  ],
  "ip-plan": [
   "ip-subnet"
  ],
  "ip-v6": [
   "ip-subnet",
   "l2-arp"
  ],
  "rt-principle": [
   "ip-subnet"
  ],
  "rt-static": [
   "rt-principle"
  ],
  "rt-ospf-adj": [
   "rt-principle"
  ],
  "rt-ospf-design": [
   "rt-ospf-adj",
   "ip-plan"
  ],
  "rt-bgp-peer": [
   "rt-static",
   "rt-ospf-adj"
  ],
  "rt-bgp-policy": [
   "rt-bgp-peer"
  ],
  "rt-redist": [
   "rt-ospf-adj",
   "rt-static"
  ],
  "rt-pbr": [
   "rt-static",
   "sec-acl"
  ],
  "rt-vrf": [
   "rt-bgp-peer"
  ],
  "ha-fhrp": [
   "l2-arp",
   "l2-stp"
  ],
  "ha-track": [
   "ha-fhrp",
   "rt-static"
  ],
  "ha-converge": [
   "ha-track",
   "rt-ospf-adj"
  ],
  "sec-acl": [
   "ip-subnet"
  ],
  "sec-nat": [
   "sec-acl",
   "rt-static"
  ],
  "sec-fw": [
   "sec-nat"
  ],
  "sec-vpn": [
   "sec-nat"
  ],
  "sec-nac": [
   "l2-vlan",
   "sec-harden"
  ],
  "sec-harden": [
   "sec-acl"
  ],
  "svc-dhcp": [
   "l2-arp",
   "ip-subnet"
  ],
  "svc-dns": [
   "base-model"
  ],
  "svc-ntp": [
   "base-model"
  ],
  "svc-wlan": [
   "l2-vlan",
   "svc-dhcp"
  ],
  "svc-qos": [
   "sec-acl"
  ],
  "svc-lb": [
   "sec-nat",
   "svc-dns"
  ],
  "ops-config": [
   "ops-change"
  ],
  "ops-change": [
   "base-model"
  ],
  "ops-monitor": [
   "base-model"
  ],
  "ops-log": [
   "svc-ntp"
  ],
  "ops-auto": [
   "ops-change"
  ],
  "ops-capture": [
   "base-model",
   "ts-method"
  ],
  "ops-lifecycle": [
   "ops-change"
  ],
  "ops-flow": [
   "ops-monitor"
  ],
  "ops-doc": [
   "ops-change"
  ],
  "ts-method": [
   "base-model"
  ],
  "ts-logs": [
   "ts-method",
   "ops-log"
  ],
  "ts-complex": [
   "ts-logs"
  ],
  "ts-incident": [
   "ts-method"
  ],
  "req-nfr": [
   "ha-fhrp",
   "ops-monitor"
  ],
  "test-coverage": [
   "test-perf",
   "test-opsec"
  ],
  "test-perf": [
   "ops-change"
  ],
  "test-ha": [
   "ha-fhrp",
   "test-coverage"
  ],
  "test-opsec": [
   "sec-harden",
   "ops-log"
  ],
  "mig-design": [
   "ops-change",
   "test-ha"
  ],
  "dc-cloud": [
   "l2-stack",
   "rt-bgp-peer",
   "sec-vpn"
  ],
  "l2-access-dev": [
   "l2-vlan"
  ],
  "l2-discovery": [
   "l1-media"
  ],
  "ts-host": [
   "ip-subnet"
  ],
  "rt-svi": [
   "l2-vlan",
   "rt-principle"
  ],
  "ip-addr": [
   "ip-binary"
  ],
  "base-l4": [
   "base-model"
  ],
  "base-icmp": [
   "rt-principle"
  ],
  "design-param": [
   "ops-change"
  ],
  "design-flow": [
   "ops-change"
  ],
  "req-def": [
   "design-flow"
  ],
  "design-basic": [
   "req-def",
   "ha-fhrp"
  ],
  "design-detail": [
   "design-basic"
  ],
  "ops-init": [
   "base-cli"
  ],
  "wan-isp": [
   "sec-nat"
  ],
  "ip-mtu": [
   "base-icmp"
  ],
  "wan-closed": [
   "rt-static"
  ],
  "rt-tunnel": [
   "sec-vpn",
   "rt-ospf-adj"
  ],
  "sec-saas": [
   "sec-fw",
   "svc-dns"
  ],
  "ts-secinc": [
   "sec-fw",
   "l2-arp"
  ],
  "rt-eigrp": [
   "rt-redist"
  ],
  "rt-mcast": [
   "rt-ospf-adj"
  ],
  "wan-sdwan": [
   "sec-vpn"
  ],
  "sec-macsec": [
   "sec-nac"
  ],
  "dc-vswitch": [
   "l2-stack"
  ],
  "dc-vxlan": [
   "l2-stack"
  ],
  "sec-copp": [
   "sec-harden"
  ],
  "ops-api": [
   "ops-auto"
  ],
  "ops-eem": [
   "ops-auto"
  ],
  "ops-genai": [
   "ops-auto"
  ]
 }
};
