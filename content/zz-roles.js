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
    'design-basic-from-requirements': ['design', 3, 'req-nfr'],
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
// Lv は 1 本（Issue #125）。上の表の [役割, レベル] を、Lv と作業の種類のタグとして読む。
//   Lv: 1〜3 はスキルツリーの人材像の段（js/skilltree.js の levels）。
//   作業の種類（l.kind）: ops=運用（障害対応を含む）/ build=構築 / design=設計
(function () {
  NW.kinds = {
    ops: { name: '運用', desc: '監視・定型変更・障害対応。動いているネットワークを止めずに保つ' },
    build: { name: '構築', desc: '設定の投入と変更作業。設計を設定と手順に落とす' },
    design: { name: '設計', desc: '詳細設計と試験設計。構成・設定値・試験を決める' },
  };
  NW.kindOrder = ['ops', 'build', 'design'];
  NW.lvList = [1, 2, 3];
  NW.lvName = n => 'Lv' + n;
  // 各 Lv の人材像（スキルツリーと同じもの）
  NW.lvDef = n => { const L = NW.skilltree.levels.find(x => x.lv === n); return { persona: L.persona, jobs: L.jobs, out: L.out }; };
  // 種類ごとの、その Lv での目安（旧「役割 × レベル」の定義文を使う）
  NW.kindAt = l => l.kind && NW.roles[l.kind] ? NW.roles[l.kind].levels[l.lv].can : '';
  NW.labTag = l => `${NW.lvName(l.lv)}・${NW.kinds[l.kind].name}`;
  for (const l of NW.labs) { if (!l.role) continue; l.lv = l.rlv; l.kind = l.role; }
  // 旧リードのタブの節は、設計のタブ（障害対応は運用のタブ）の後ろに移す。旧 URL の /lead も同じ先へ読み替える
  NW.leadTabTo = id => id === 'ts-incident' ? 'ops' : 'design';
  for (const [id, T] of Object.entries(NW.learnTab || {})) {
    if (!T.lead) continue;
    const k = NW.leadTabTo(id), L = T.lead, D = T[k];
    T[k] = D ? Object.assign({}, D, { secs: (D.secs || []).concat(L.secs || []), cmds: (D.cmds || []).concat(L.cmds || []), pitfalls: (D.pitfalls || []).concat(L.pitfalls || []) }) : L;
    delete T.lead;
  }
  // 並び順: Lv → 作業の種類（運用・構築・設計）→ 元の順
  const ko = l => NW.kindOrder.indexOf(l.kind);
  const orig = new Map(NW.labs.map((l, i) => [l, i]));
  NW.labs.sort((a, b) => (a.lv || 9) - (b.lv || 9) || ko(a) - ko(b) || orig.get(a) - orig.get(b));
})();
