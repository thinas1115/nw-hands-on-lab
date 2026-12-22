// 課題の「役割 × レベル」と「測るスキル」（Issue: 役割とレベルの 2 軸への見直し）
// [役割, レベル, 測るスキル]。役割: ops=運用（障害対応を含む）, build=構築, design=設計（旧リードの課題は 2026-12-21 に Lv3 へ入れた）
(function () {
  const M = {
    // 運用 1: 手順どおりの定型変更・一次対応、機器 1 台で完結する障害
    'ops-alert-first-response': ['ops', 1, 'ts-incident'],
    'ops-standard-change': ['ops', 1, 'ops-change'],
    'ops-rma-replace': ['ops', 1, 'ops-lifecycle'],
    'post-check-compare': ['ops', 1, 'ops-change'],
    'l2-access-vlan': ['ops', 1, 'l2-vlan'],
    'l2-default-gateway': ['ops', 1, 'l2-arp'],
    'l2-find-port-by-mac': ['ops', 1, 'l2-arp'],
    'l2-portsec-errdisable': ['ops', 1, 'l2-sec'],
    'l1-fiber-txrx-swap': ['ops', 1, 'l1-media'],
    'dhcp-dns-option-wrong': ['ops', 1, 'svc-dns'],
    'dns-stale-cache': ['ops', 1, 'svc-dns'],
    'ntp-log-timestamp': ['ops', 1, 'svc-ntp'],
    'pc-traceroute-isolate': ['ops', 1, 'ts-method'],
    // スキルツリー Lv1 の空の節を埋めた課題（Issue #135）
    'cli-console-first-check': ['ops', 1, 'base-cli'],
    'cdp-diagram-check': ['ops', 1, 'l2-discovery'],
    'mask-and-network': ['ops', 1, 'ip-binary'],
    'voice-vlan-seat-move': ['ops', 1, 'l2-access-dev'],
    'address-kind-triage': ['ops', 1, 'ip-addr'],
    'pc-static-dns': ['ops', 1, 'ts-host'],
    'svi-vlan-not-created': ['ops', 1, 'rt-svi'],
    'tcp-port-two-servers': ['ops', 1, 'base-l4'],
    'traceroute-loop-report': ['ops', 1, 'base-icmp'],
    'param-sheet-verify': ['ops', 1, 'design-param'],
    'layer-headers-router': ['ops', 1, 'base-model'],
    'duplex-status-read': ['ops', 1, 'l1-duplex'],
    'dot1x-status-read': ['ops', 1, 'sec-nac'],
    'lag-summary-read': ['ops', 1, 'l2-lag'],
    'acl-hit-direction-read': ['ops', 1, 'sec-acl'],
    'wlan-client-triage': ['ops', 1, 'svc-wlan'],
    'kitting-ssh-gateway': ['ops', 2, 'ops-init'],
    'pppoe-dialer-pool': ['ops', 2, 'wan-isp'],
    'pppoe-mss-blackhole': ['ops', 2, 'ip-mtu'],
    'ipvpn-ce-advertise': ['ops', 2, 'wan-closed'],
    'vti-recursive-routing': ['ops', 2, 'rt-tunnel'],
    'branch-param-sheet-fill': ['design', 2, 'design-param'],
    'l3sw-ip-routing-build': ['ops', 2, 'rt-svi'],
    'fw-rule-below-deny': ['ops', 2, 'sec-fw'],
    'ospf-default-from-bgp': ['ops', 2, 'rt-redist'],
    'os-upgrade-boot-system': ['ops', 2, 'ops-lifecycle'],
    'ledger-update-after-rma': ['ops', 2, 'ops-doc'],
    'span-source-direction': ['ops', 2, 'ops-capture'],
    'breakout-fw-exchange-deny': ['ops', 3, 'sec-saas'],
    'c2-host-trace-isolate': ['ops', 3, 'ts-secinc'],
    'param-sheet-review-pair': ['design', 3, 'design-param'],
    'portsec-phone-max1': ['ops', 2, 'l2-sec'],
    'macsec-ckn-mismatch': ['ops', 2, 'sec-macsec'],
    'copp-ntp-class-default': ['ops', 2, 'sec-copp'],
    'sdwan-app-route-design': ['design', 2, 'wan-sdwan'],
    'eigrp-passive-wan': ['ops', 3, 'rt-eigrp'],
    'mcast-pim-missing-hop': ['ops', 3, 'rt-mcast'],
    'vswitch-vlan30-trunk': ['ops', 3, 'dc-vswitch'],
    'vxlan-underlay-mtu': ['ops', 3, 'dc-vxlan'],
    'cloud-dx-vpn-design': ['design', 3, 'dc-cloud'],
    'restconf-https-missing': ['ops', 3, 'ops-api'],
    'eem-applet-review': ['ops', 3, 'ops-eem'],
    'genai-ospf-prompt-check': ['ops', 3, 'ops-genai'],
    // 運用 2: 複数機器にまたがる障害を show とログで切り分け、原因の機器と設定を特定
    'acl-guest-dns': ['ops', 2, 'sec-acl'],
    'archive-diff-rollback': ['ops', 2, 'ops-config'],
    'capture-arp-duplicate-ip': ['ops', 2, 'ops-capture'],
    'capture-ospf-hello': ['ops', 2, 'rt-ospf-adj'],
    'ospf-passive-default': ['ops', 2, 'rt-ospf-adj'],
    'ospf-reference-bandwidth': ['ops', 2, 'rt-ospf-design'],
    'rt-static-return': ['ops', 2, 'rt-static'],
    'dhcp-relay-missing': ['ops', 2, 'svc-dhcp'],
    'hsrp-preempt-missing': ['ops', 2, 'ha-fhrp'],
    'hsrp-track-failover': ['ops', 2, 'ha-track'],
    'ipv6-ra-missing': ['ops', 2, 'ip-v6'],
    'l1-fiber-dirty-connector': ['ops', 2, 'l1-media'],
    'l2-duplex-mismatch': ['ops', 2, 'l1-duplex'],
    'l2-mac-flap-loop': ['ops', 2, 'l2-stp'],
    'l2-newfloor-noip': ['ops', 2, 'ts-complex'],
    'l2-trunk-allowed': ['ops', 2, 'l2-trunk'],
    'lag-hash-iperf': ['ops', 2, 'l2-lag'],
    'lag-member-suspended': ['ops', 2, 'l2-lag'],
    'nat-acl-order': ['ops', 2, 'sec-nat'],
    'nat-hairpin-dns': ['ops', 2, 'sec-nat'],
    'nat-inside-missing': ['ops', 2, 'sec-nat'],
    'bgp-ibgp-update-source': ['ops', 2, 'rt-bgp-peer'],
    'bgp-next-hop-self': ['ops', 2, 'rt-bgp-peer'],
    'dot1x-radius-key': ['ops', 2, 'sec-nac'],
    'ipsec-phase1-mismatch': ['ops', 2, 'sec-vpn'],
    'nat-vpn-exemption': ['ops', 2, 'sec-vpn'],
    'pbr-guest-isp2': ['ops', 2, 'rt-pbr'],
    'vrf-ip-removed': ['ops', 2, 'rt-vrf'],
    // 運用 3: show だけでは見えない障害を、仕組み・キャプチャ・時系列から原因究明し、恒久対策を立てる
    'ospf-mtu-exstart': ['ops', 3, 'rt-ospf-adj'],
    'bgp-second-isp-no-advert': ['ops', 3, 'rt-bgp-policy'],
    'fw-asymmetric-return': ['ops', 3, 'sec-fw'],
    'nat-pat-exhaustion': ['ops', 3, 'sec-nat'],
    'nat-sip-alg-capture': ['ops', 3, 'ops-capture'],
    'qos-voice-policy': ['ops', 3, 'svc-qos'],
    'redist-route-map': ['ops', 3, 'rt-redist'],
    'stp-root-moved': ['ops', 3, 'l2-stp'],
    'capture-tcp-mtu-blackhole': ['ops', 3, 'base-model'],
    'ops-incident-report': ['ops', 3, 'ops-doc'],
    'final-branch-smb': ['ops', 3, 'ts-complex'],
    // 構築 1: パラメータシートと手順書どおりに投入し、決められた確認ができる
    'l1-module-install-check': ['build', 1, 'l1-media'],
    'ops-branch-build': ['build', 1, 'l2-vlan'],
    'build-ospf-from-sheet': ['build', 1, 'rt-ospf-adj'],
    'build-pat-from-sheet': ['build', 1, 'sec-nat'],
    // 構築 2: 設定値を根拠を持って決め、手順書と前後の確認を自分で作る
    'ops-uplink-move-procedure': ['build', 2, 'ops-change'],
    'iperf-wan-acceptance': ['build', 2, 'test-perf'],
    'ssh-hardening': ['build', 2, 'sec-harden'],
    'build-bgp-isp-peer': ['build', 2, 'rt-bgp-peer'],
    'test-nfr-ops-security-exec': ['build', 2, 'test-opsec'],
    // 構築 3: 他人の手順書・設定・自動化をレビューし、大規模な作業を段取りする
    'ansible-playbook-review': ['build', 3, 'ops-auto'],
    'build-ospf-template-review': ['build', 3, 'rt-ospf-design'],
    'test-procedure-review': ['build', 3, 'ops-change'],
    // 設計 1: 決められた設計ルールに沿ってパラメータを決める
    'design-floor-vlan-ports': ['design', 1, 'l2-vlan'],
    'design-branch-ip-plan': ['design', 1, 'ip-subnet'],
    'design-hsrp-params': ['design', 1, 'ha-fhrp'],
    // 設計 2: 1 つの機能・拠点の詳細設計と、その試験観点・合否基準
    'design-wan-bandwidth': ['design', 2, 'req-nfr'],
    'rt-floating-static': ['design', 2, 'rt-static'],
    'snmp-monitor-design': ['design', 2, 'ops-monitor'],
    'stp-root-design': ['design', 2, 'l2-stp'],
    'wlan-channel-design': ['design', 2, 'svc-wlan'],
    'acl-design-server': ['design', 2, 'sec-acl'],
    'lb-healthcheck-design': ['design', 2, 'svc-lb'],
    'ospf-area-design': ['design', 2, 'rt-ospf-design'],
    'rfc2544-router-throughput': ['design', 2, 'test-perf'],
    'test-viewpoint-coverage': ['design', 2, 'test-coverage'],
    // 設計 3: 複数の機能をまたぐ詳細設計と試験設計、設計レビュー
    'design-ha-core': ['design', 3, 'ha-fhrp'],
    'fw-zone-policy-design': ['design', 3, 'sec-fw'],
    'test-failover-plan': ['design', 3, 'test-ha'],
    'bfd-convergence-design': ['design', 3, 'ha-converge'],
    'stack-mlag-design': ['design', 3, 'l2-stack'],
    'test-nfr-performance': ['design', 3, 'test-perf'],
    'test-plan-from-requirements': ['design', 3, 'test-coverage'],
    // 旧リードの課題（2026-12-21 に Lv3 へ）: 要件からの基本設計と方式の比較
    'design-wan-selection': ['design', 3, 'sec-vpn'],
    'design-basic-from-requirements': ['design', 3, 'design-basic'],
    'design-wan-proposal-decision': ['design', 3, 'req-nfr'],
    'ipv6-dualstack-design': ['design', 3, 'ip-v6'],
    'test-nfr-availability': ['design', 3, 'req-nfr'],
    // 旧リードの課題: 外部組織が絡む方式と、移行の設計
    'bgp-multihoming-design': ['design', 3, 'rt-bgp-policy'],
    'carrier-l3vpn-migration': ['design', 3, 'mig-design'],
    'design-migration-core': ['design', 3, 'mig-design'],
    'nat-overlap-merge': ['design', 3, 'sec-nat'],
    // 旧リードの課題: 大きな障害の指揮と、切替の判定
    'ops-major-incident-command': ['ops', 3, 'ts-incident'],
    'lead-cutover-go-nogo': ['design', 3, 'mig-design'],
  };
  NW.labRoles = M;
  for (const l of NW.labs) {
    const r = M[l.id];
    if (!r) { console.warn('役割の当てはめが無い課題', l.id); continue; }
    [l.role, l.rlv, l.skill] = r;
    if (!(l.skillIds || []).includes(l.skill)) l.skillIds = [l.skill].concat(l.skillIds || []);
  }
})();
// Lv は 1 本（Issue #125）。上の表の [役割, レベル] のレベルを Lv として読む。
//   Lv: 1〜3 はスキルツリーの人材像の段（js/skilltree.js の levels）。
//   課題の分類は種別（l.type: 作業・トラブルシュート・設計・試験）の 1 つだけにする。表の役割（l.role）は表示に使わない。
(function () {
  // 種別の説明と並び順（ロードマップの見出し・見方の表・トップの表で使う）
  const TD = { ops: '手順に沿って設定・変更・交換を行い、前後の確認と記録まで行う', trouble: '症状から原因を特定し、修正・確認まで行う', design: '要件から方式・構成・設定値を決める', test: '試験項目・期待値・合否基準を決め、結果を判定する' };
  for (const k in TD) NW.types[k].desc = TD[k];
  NW.typeOrder = ['ops', 'trouble', 'design', 'test'];
  NW.lvList = [1, 2, 3];
  NW.lvName = n => 'Lv' + n;
  // 各 Lv の人材像（スキルツリーと同じもの）
  NW.lvDef = n => { const L = NW.skilltree.levels.find(x => x.lv === n); return { persona: L.persona, jobs: L.jobs, out: L.out }; };
  NW.labTag = l => `${NW.lvName(l.lv)}・${NW.types[l.type].label}`;
  for (const l of NW.labs) { if (l.rlv) l.lv = l.rlv; }
  // 旧リードのタブの節は、設計・試験のタブ（障害対応はトラブルシュートのタブ）の後ろに移す。旧 URL の /lead も同じ先へ読み替える
  NW.leadTabTo = id => id === 'ts-incident' ? 'ops' : 'design';
  for (const [id, T] of Object.entries(NW.learnTab || {})) {
    if (!T.lead) continue;
    const k = NW.leadTabTo(id), L = T.lead, D = T[k];
    T[k] = D ? Object.assign({}, D, { secs: (D.secs || []).concat(L.secs || []), cmds: (D.cmds || []).concat(L.cmds || []), pitfalls: (D.pitfalls || []).concat(L.pitfalls || []) }) : L;
    delete T.lead;
  }
  // 並び順: Lv → 種別 → 元の順
  const ko = l => NW.typeOrder.indexOf(l.type);
  const orig = new Map(NW.labs.map((l, i) => [l, i]));
  NW.labs.sort((a, b) => (a.lv || 9) - (b.lv || 9) || ko(a) - ko(b) || orig.get(a) - orig.get(b));
})();
