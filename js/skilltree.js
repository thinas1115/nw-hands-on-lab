// Issue #123。整理の経緯は https://claude.ai/artifact/DcCDZx8sgWkKPtb3yqrzLe
/* スキルツリー: 各 Lv の人材像 → 任される仕事 → スキル（その Lv での段）→ 代表の課題 1 本。
   空の節（課題なし・スキル表にない不足）も消さずに持つ。gap はスキル表にない不足で、ref はその根拠にした外部の基準の項目。
   rel:1 はそのスキルを主に測る課題がなく、関連スキルとして扱う課題で代用しているもの。pre は前提スキルの案。 */
window.NW = window.NW || {};
NW.skilltree = {
 "env": "本社 1・拠点数十の、日本の一般的な企業ネットワークを、SIer または情報システム部門の一員として担当する人を想定しています。",
 "beyond": {
  "name": "リード",
  "persona": "要件と方式を決め、移行や大きな障害で人を動かせる",
  "jobs": "要件定義と方式の最終判断、移行全体の計画と切替の判定、障害時の指揮と外部組織（キャリア・ベンダー）との調整",
  "note": "Lv3 の先の段です。このツリーには入れていません（課題はロードマップにあります）"
 },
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
  "mig-design": "E"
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
  "ops-lifecycle": "機器交換",
  "ops-flow": "フロー分析",
  "ops-doc": "ドキュメント",
  "ts-method": "切り分け手法",
  "ts-logs": "ログ追跡",
  "ts-complex": "複合障害",
  "ts-incident": "障害対応",
  "req-nfr": "要件定義",
  "test-coverage": "試験観点",
  "test-perf": "性能試験",
  "test-ha": "切替試験",
  "test-opsec": "運用試験",
  "mig-design": "移行設計",
  "dc-cloud": "DC・クラウド"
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
       "gap": "CLI と show の読み方",
       "ref": "CCNA 2.4",
       "short": "CLI・show",
       "after": [],
       "band": "E"
      },
      {
       "gap": "端末に合わせたアクセスポート設定（PoE・音声 VLAN・AP）",
       "ref": "CCNA 2.2",
       "short": "PoE・音声 VLAN",
       "after": [
        "l2-vlan"
       ],
       "band": "A"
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
       "gap": "CDP / LLDP で隣接機器と構成図を照合する",
       "ref": "CCNA 2.3",
       "short": "CDP・LLDP",
       "after": [
        "l1-media"
       ],
       "band": "A"
      },
      {
       "gap": "端末 OS 側の確認（ipconfig・ip addr・nslookup）",
       "ref": "CCNA 1.6",
       "short": "端末側の確認",
       "after": [
        "ts-method"
       ],
       "band": "E"
      },
      {
       "gap": "無線クライアントの一次切り分け（SSID・電波・認証）",
       "ref": "CCNA 1.5・1.6",
       "short": "無線の一次対応",
       "after": [
        "svc-dhcp"
       ],
       "band": "A"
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
   "subs": []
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
       "gap": "SVI・L3 スイッチでの VLAN 間ルーティング",
       "ref": "CCNA 2.1",
       "short": "SVI・L3 SW",
       "after": [
        "l2-vlan",
        "rt-principle"
       ],
       "band": "A"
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
       "gap": "インターネット回線と ISP 接続の種類（PPPoE・IPoE・固定 IP）",
       "ref": "日本の企業網の実務",
       "short": "回線・ISP 接続",
       "after": [
        "sec-nat"
       ],
       "band": "C"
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
       "gap": "トンネル（GRE・VTI）で VPN 越しに OSPF を通す",
       "ref": "ENCOR 2.2",
       "short": "GRE・VTI",
       "after": [
        "sec-vpn",
        "rt-ospf-adj"
       ],
       "band": "B"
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
       "band": "E"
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
       "gap": "SD-WAN",
       "ref": "ENCOR 1.2、NW スペシャリスト 2-2",
       "short": "SD-WAN",
       "after": [
        "sec-vpn"
       ],
       "band": "B"
      }
     ]
    },
    {
     "name": "認証（802.1X）",
     "persona": "社内 LAN への接続を 802.1X で絞れる人",
     "why": "導入している企業が限られ、端末側の管理部門と組む仕事",
     "nodes": [
      {
       "skill": "sec-nac",
       "lab": "dot1x-radius-key"
      },
      {
       "gap": "MACsec・TrustSec",
       "ref": "ENCOR 5.4",
       "short": "MACsec",
       "after": [
        "sec-nac"
       ],
       "band": "A"
      }
     ]
    },
    {
     "name": "IPv6",
     "persona": "社内への IPv6 導入を扱える人",
     "why": "社内 LAN は IPv4 のままの企業が多い。インターネット回線が IPoE（IPv6）の拠点では Lv2 でも必要になる",
     "nodes": [
      {
       "skill": "ip-v6",
       "lab": "ipv6-ra-missing"
      }
     ]
    },
    {
     "name": "無線・LB",
     "persona": "無線の設計やサーバ側の負荷分散を任せられる人",
     "why": "チャネル設計や AP 台数の設計は専任かベンダーが担う。無線の一次切り分けは Lv1 のメインに置く",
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
    }
   ]
  },
  {
   "lv": 3,
   "persona": "企業ネットワーク全体の詳細設計と、難しい障害を任せられる",
   "jobs": "冗長化と収束、FW と NAT と経路、音声の QoS をまたぐ設計と試験設計。ログとキャプチャからの原因究明と障害報告書。他人の設計・手順のレビュー",
   "out": "要件定義と方式の最終判断、移行全体の判定（リード）",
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
    }
   ],
   "subs": [
    {
     "name": "経路制御の応用",
     "persona": "統合や移行で複数のルーティングをつなぐ人",
     "why": "再配布は移行や会社統合のときに出る。EIGRP は既存網に残っていることがあり、OSPF への移行で再配布と組み合わせる",
     "nodes": [
      {
       "skill": "rt-redist",
       "lab": "redist-route-map"
      },
      {
       "gap": "EIGRP（既存網の運用と OSPF への移行）",
       "ref": "ENCOR 3.2",
       "short": "EIGRP",
       "after": [
        "rt-redist"
       ],
       "band": "B"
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
       "skill": "dc-cloud"
      },
      {
       "gap": "サーバ仮想化と仮想スイッチ",
       "ref": "CCNA 1.2、ENCOR 2.1",
       "short": "仮想スイッチ",
       "after": [
        "l2-stack"
       ],
       "band": "A"
      },
      {
       "gap": "VXLAN・EVPN",
       "ref": "ENCOR 2.3",
       "short": "VXLAN",
       "after": [
        "l2-stack"
       ],
       "band": "A"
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
       "gap": "NETCONF / RESTCONF・YANG・JSON",
       "ref": "ENCOR 4.6・6.2・6.3",
       "short": "NETCONF・API",
       "after": [
        "ops-auto"
       ],
       "band": "D"
      },
      {
       "gap": "EEM（機器上の自動処理）",
       "ref": "ENCOR 6.6",
       "short": "EEM",
       "after": [
        "ops-auto"
       ],
       "band": "D"
      },
      {
       "gap": "生成 AI を運用に使う",
       "ref": "CCNA 5.1・5.2",
       "short": "生成 AI",
       "after": [
        "ops-auto"
       ],
       "band": "D"
      }
     ]
    },
    {
     "name": "マルチキャスト",
     "persona": "映像配信や一斉配信の網を扱える人",
     "why": "企業網では映像配信や一部の業務システムに限られる",
     "nodes": [
      {
       "gap": "マルチキャスト（IGMP・PIM）",
       "ref": "ENCOR 3.3",
       "short": "マルチキャスト",
       "after": [
        "rt-ospf-adj"
       ],
       "band": "B"
      }
     ]
    },
    {
     "name": "リード（移行）",
     "persona": "移行全体をまとめる人",
     "why": "Lv3 の人材像の範囲外。その先の役割であるリードへの入口",
     "nodes": [
      {
       "skill": "mig-design",
       "lab": "carrier-l3vpn-migration"
      }
     ]
    }
   ]
  }
 ],
 "loose": [
  {
   "gap": "CoPP（コントロールプレーン保護）",
   "ref": "ENCOR 5.2"
  }
 ],
 "pre": {
  "base-model": [],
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
  ]
 }
};
