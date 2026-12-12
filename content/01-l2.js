(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- Lab 1
  const vlanPortOk = s => s.applied.has('vlan');
  const lab1 = {
    id: 'l2-access-vlan', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '新入社員の PC だけネットワークにつながらない',
    skills: ['VLAN', 'アクセスポート', 'DHCP', '切り分け'],
    scenario: `
      <p>月曜朝、総務から「今日入社した社員の PC がネットワークにつながらない」と連絡がありました。
      先週末に情シスの別メンバーが 3F の空き席 (3F-12) を用意し、アクセススイッチのポートにケーブルを結線したそうです。</p>
      <ul><li>3F の他の社員（営業部 VLAN 20）は問題なく通信できている</li>
      <li>新入社員も営業部所属。PC は DHCP 設定（キッティング済み、他の席では正常だった）</li>
      <li>席番号 3F-12 のパッチパネルは ACCESS-SW03 の <b>Gi0/12</b> に結線されている（台帳より）</li></ul>
      <p>あなたは ACCESS-SW03 にコンソールで、新入社員 PC にリモートで入っています。原因を特定し、復旧させてください。</p>`,
    topology: `
   [L3 CORE-SW01] ── VLAN20 GW 10.3.20.1/24  (DHCPリレー済)
         │ Gi1/0/3 (trunk)
         │ Gi0/1
   [ACCESS-SW03]
     ├ Gi0/10  営業部PC (正常)
     ├ Gi0/11  営業部PC (正常)
     └ Gi0/12  新入社員PC  ← 問題の席`,
    cli: {
      devices: {
        'ACCESS-SW03': {
          suggest: ['show interfaces status', 'show vlan brief', 'show mac address-table interface Gi0/12', 'show running-config interface Gi0/12', 'show running-config interface Gi0/11'],
          outputs: {
            'show interfaces status': { _: `
Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/1     UPLINK-CORE        connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi0/10    3F-10              connected    20         a-full a-1000 10/100/1000BaseTX
Gi0/11    3F-11              connected    20         a-full a-1000 10/100/1000BaseTX
Gi0/12    3F-12              connected    1          a-full a-1000 10/100/1000BaseTX
Gi0/13    3F-13              notconnect   20           auto   auto 10/100/1000BaseTX
Gi0/14    3F-14              notconnect   20           auto   auto 10/100/1000BaseTX`,
              vlan: `
Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/1     UPLINK-CORE        connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi0/10    3F-10              connected    20         a-full a-1000 10/100/1000BaseTX
Gi0/11    3F-11              connected    20         a-full a-1000 10/100/1000BaseTX
Gi0/12    3F-12              connected    20         a-full a-1000 10/100/1000BaseTX
Gi0/13    3F-13              notconnect   20           auto   auto 10/100/1000BaseTX
Gi0/14    3F-14              notconnect   20           auto   auto 10/100/1000BaseTX` },
            'show vlan brief': { _: `
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi0/2, Gi0/3, Gi0/12, Gi0/15
                                                Gi0/16, Gi0/17, Gi0/18, Gi0/19
                                                Gi0/20, Gi0/21, Gi0/22, Gi0/23
20   SALES                            active    Gi0/10, Gi0/11, Gi0/13, Gi0/14
99   MGMT                             active
999  UNUSED-BLACKHOLE                 active    Gi0/4, Gi0/5, Gi0/6, Gi0/7
                                                Gi0/8, Gi0/9, Gi0/24`,
              vlan: `
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi0/2, Gi0/3, Gi0/15, Gi0/16
                                                Gi0/17, Gi0/18, Gi0/19, Gi0/20
                                                Gi0/21, Gi0/22, Gi0/23
20   SALES                            active    Gi0/10, Gi0/11, Gi0/12, Gi0/13
                                                Gi0/14
99   MGMT                             active
999  UNUSED-BLACKHOLE                 active    Gi0/4, Gi0/5, Gi0/6, Gi0/7
                                                Gi0/8, Gi0/9, Gi0/24` },
            'show mac address-table interface Gi0/12': { _: `
          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
   1    a4bb.6d21.7f0c    DYNAMIC     Gi0/12
Total Mac Addresses for this criterion: 1`, vlan: `
          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  20    a4bb.6d21.7f0c    DYNAMIC     Gi0/12
Total Mac Addresses for this criterion: 1` },
            'show running-config interface Gi0/12': { _: `Building configuration...

Current configuration : 96 bytes
!
interface GigabitEthernet0/12
 description 3F-12
 spanning-tree portfast
end`, vlan: `Building configuration...

Current configuration : 156 bytes
!
interface GigabitEthernet0/12
 description 3F-12
 switchport access vlan 20
 switchport mode access
 spanning-tree portfast
end` },
            'show running-config interface Gi0/11': `Building configuration...

Current configuration : 156 bytes
!
interface GigabitEthernet0/11
 description 3F-11
 switchport access vlan 20
 switchport mode access
 spanning-tree portfast
end`,
            'show interfaces trunk': `
Port        Mode             Encapsulation  Status        Native vlan
Gi0/1       on               802.1q         trunking      1

Port        Vlans allowed on trunk
Gi0/1       20,99

Port        Vlans allowed and active in management domain
Gi0/1       20,99`,
          },
        },
        'PC-NEW': {
          type: 'pc', label: 'PC-NEW (新入社員PC)',
          outputs: {
            'ipconfig': { _: `
Windows IP Configuration

Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   Link-local IPv6 Address . . . . . : fe80::5c1e:2a7f:9b3d:11a4%12
   Autoconfiguration IPv4 Address. . : 169.254.83.21
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :`, vlan: `
Windows IP Configuration

Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : corp.example.local
   Link-local IPv6 Address . . . . . : fe80::5c1e:2a7f:9b3d:11a4%12
   Autoconfiguration IPv4 Address. . : 169.254.83.21
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :

（※ VLAN を直してもアドレスは自動では更新されません。ipconfig /renew してみましょう）` },
            'ipconfig /all': `
Ethernet adapter Ethernet:

   Description . . . . . . . . . . . : Intel(R) Ethernet Connection I219-LM
   Physical Address. . . . . . . . . : A4-BB-6D-21-7F-0C
   DHCP Enabled. . . . . . . . . . . : Yes
   Autoconfiguration Enabled . . . . : Yes
   Autoconfiguration IPv4 Address. . : 169.254.83.21(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :
   NetBIOS over Tcpip. . . . . . . . : Enabled`,
            'ipconfig /renew': { _: `
Windows IP Configuration

An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.`, vlan: `
Windows IP Configuration

Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : corp.example.local
   IPv4 Address. . . . . . . . . . . : 10.3.20.57
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.3.20.1` },
            'ping 10.3.20.1': { _: `
Pinging 10.3.20.1 with 32 bytes of data:
PING: transmit failed. General failure.
PING: transmit failed. General failure.
PING: transmit failed. General failure.
PING: transmit failed. General failure.

Ping statistics for 10.3.20.1:
    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),`, vlan: (a, s) => s.vars.renewed ? `
Pinging 10.3.20.1 with 32 bytes of data:
Reply from 10.3.20.1: bytes=32 time=1ms TTL=255
Reply from 10.3.20.1: bytes=32 time<1ms TTL=255
Reply from 10.3.20.1: bytes=32 time<1ms TTL=255
Reply from 10.3.20.1: bytes=32 time<1ms TTL=255

Ping statistics for 10.3.20.1:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),` : `
Pinging 10.3.20.1 with 32 bytes of data:
PING: transmit failed. General failure.
（IP アドレスがまだ 169.254.x.x のままです）` },
          },
        },
      },
      fixes: [
        { id: 'vlan', device: 'ACCESS-SW03', any: [P('interface gi0/12 / switchport access vlan 20')] },
      ],
    },
    tasks: [
      { kind: 'choice', title: '症状から原因を推定する', q: 'PC-NEW で <code>ipconfig</code> を実行してください。表示内容から言えることとして最も適切なものは？',
        options: ['IP アドレスは取れているが、デフォルトゲートウェイが誤っている', 'DHCP サーバから応答が得られず、APIPA（リンクローカル）アドレスが自動設定されている', 'NIC が無効化されておりリンクダウンしている', 'IP アドレスが他の端末と重複している'],
        answer: 1, explain: '169.254.0.0/16 は APIPA。DHCP で取得できなかったときに Windows が自動付与します。「L1 はリンクアップしているが、DHCP の Discover/Offer が届いていない（＝L2 の所属 or リレー or DHCP サーバ側）」まで絞り込めます。' },
      { kind: 'choice', title: '原因の特定', q: 'ACCESS-SW03 で調査し、原因として最も適切なものを選んでください。',
        options: ['Gi0/12 がリンクダウンしている', 'Gi0/12 が VLAN 1（デフォルト）に所属しており、VLAN 20 の DHCP リレー／GW に到達できない', 'アップリンク Gi0/1 のトランクで VLAN 20 が許可されていない', 'PC の MAC アドレスがポートセキュリティでブロックされている'],
        answer: 1, hint: '<code>show interfaces status</code> の Vlan 列と、正常な Gi0/11 の設定を比べてみましょう。',
        explain: '正常ポート Gi0/11 と比較すると <code>switchport access vlan 20</code> / <code>switchport mode access</code> が無く、未設定ポートの既定である VLAN 1 に入っています。MAC アドレステーブルでも VLAN 1 で学習されています。' },
      { kind: 'fix', title: '復旧と確認', q: 'Gi0/12 を正しい VLAN に設定し、<b>PC 側で IP アドレスの再取得と GW への疎通</b>を確認したうえで、ACCESS-SW03 の設定を保存してください。',
        fixes: ['vlan'], verify: { device: 'PC-NEW', cmd: /^ping 10\.3\.20\.1$/, when: s => s.vars.renewed, label: 'PC-NEW で <code>ipconfig /renew</code> の後、GW (10.3.20.1) へ ping' }, save: 'ACCESS-SW03',
        explain: '投入例: <pre>conf t\n interface Gi0/12\n  switchport mode access\n  switchport access vlan 20\nend\nwrite memory</pre>確認は「設定が入ったこと」ではなく「ユーザー視点で通信できること」で行うのが原則です。' },
    ],
    debrief: `
      <h3>切り分けの流れ（L1 → L2 → L3）</h3>
      <ol><li>L1: リンクは上がっているか（<code>show interfaces status</code> が connected）</li>
      <li>L2: 正しい VLAN に所属し、MAC を学習しているか（<code>show vlan brief</code> / <code>show mac address-table</code>）</li>
      <li>L3: IP 取得・GW 到達性（<code>ipconfig</code> / <code>ping</code>）</li></ol>
      <h3>実務ポイント</h3>
      <ul><li><b>正常系と比較する</b>のが最速の切り分け。隣の正常ポートの running-config と差分を取る癖をつけましょう。</li>
      <li>未使用ポートを VLAN 1 のまま放置しない。本ラボの SW では一部が VLAN 999（ブラックホール）に入っていましたが、Gi0/12 を含む残りは VLAN 1 のまま。<b>未使用ポートは shutdown＋未使用VLAN</b>に統一し、開通時は台帳と設定を同時に更新する運用にすると、この種の事故を防げます。</li>
      <li>アクセスポートには <code>switchport mode access</code> を明示（DTP によるトランク化を防ぐ）。</li>
      <li>VLAN 変更後、端末は自動では再取得しないことがある。<code>ipconfig /renew</code> やリンクの抜き差しを案内する。</li></ul>`,
  };
  // renew を検知して vars に記録
  lab1.cli.onConfig = null;
  const origPC = lab1.cli.devices['PC-NEW'].outputs['ipconfig /renew'];
  lab1.cli.devices['PC-NEW'].outputs['ipconfig /renew'] = (applied, sim) => {
    if (applied.has('vlan')) sim.vars.renewed = true;
    return applied.has('vlan') ? origPC.vlan : origPC._;
  };
  lab1.cli.devices['PC-NEW'].outputs['ipconfig'] = (applied, sim) => sim.vars.renewed ? `
Windows IP Configuration

Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : corp.example.local
   IPv4 Address. . . . . . . . . . . : 10.3.20.57
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.3.20.1` : `
Windows IP Configuration

Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   Link-local IPv6 Address . . . . . : fe80::5c1e:2a7f:9b3d:11a4%12
   Autoconfiguration IPv4 Address. . : 169.254.83.21
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :`;

  // ---------------------------------------------------------------- Lab 2 VLSM 設計
  const segs = [
    { k: 'SALES', name: '営業部 (VLAN10)', need: 200 },
    { k: 'GUEST', name: '来客Wi-Fi (VLAN50)', need: 120 },
    { k: 'DEV', name: '開発部 (VLAN20)', need: 100 },
    { k: 'SERVER', name: 'サーバ (VLAN100)', need: 50 },
    { k: 'MGMT', name: '機器管理 (VLAN99)', need: 20 },
    { k: 'WAN1', name: 'WAN 回線1 (対向ルータとの P2P)', need: 2 },
    { k: 'WAN2', name: 'WAN 回線2 (対向ルータとの P2P)', need: 2 },
  ];
  function checkVlsm(text) {
    const { ip2n, n2ip } = ACL;
    const block = ip2n('10.20.0.0'), bmask = 22;
    const got = {};
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim(); if (!line) continue;
      const m = line.match(/^(\w+)\s+(\d+\.\d+\.\d+\.\d+)\s*\/\s*(\d+)$/);
      if (!m) return `書式が不正な行があります: "${esc(line)}"（例: SALES 10.20.0.0/24）`;
      const k = m[1].toUpperCase();
      if (!segs.find(s => s.k === k)) return `未知のセグメント名です: ${esc(m[1])}`;
      const n = ip2n(m[2]), p = +m[3];
      if (n == null || p < 8 || p > 32) return `アドレス/プレフィックスが不正です: ${esc(line)}`;
      got[k] = { n, p, size: 2 ** (32 - p) };
    }
    for (const s of segs) if (!got[s.k]) return `${s.k}（${s.name}）が未割り当てです。`;
    const list = [];
    for (const s of segs) {
      const g = got[s.k];
      if (g.n % g.size !== 0) return `${s.k}: ${n2ip(g.n)} は /${g.p} のネットワーク境界ではありません（ブロックサイズ ${g.size} の倍数にする）。`;
      if (g.n < block || g.n + g.size > block + 1024) return `${s.k}: 割り当て範囲 10.20.0.0/22 の外に出ています。`;
      const usable = g.p >= 31 ? (g.p === 31 ? 2 : 1) : g.size - 2;
      if (usable < s.need) return `${s.k}: /${g.p} の使用可能アドレスは ${usable} 個で、必要数 ${s.need} に足りません。`;
      if (s.need > 2 && g.size > nextPow(s.need + 2)) return `${s.k}: 必要数に対して大きすぎます（/${g.p}）。最小のサブネットを選んでください。`;
      if (s.need === 2 && g.p < 30) return `${s.k}: P2P 回線は /30（または /31）にしましょう。`;
      list.push({ k: s.k, a: g.n, b: g.n + g.size });
    }
    list.sort((x, y) => x.a - y.a);
    for (let i = 1; i < list.length; i++) if (list[i].a < list[i - 1].b) return `${list[i - 1].k} と ${list[i].k} のアドレスが重複しています。`;
    return true;
  }
  function nextPow(n) { let p = 1; while (p < n) p *= 2; return p; }
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

  const lab2 = {
    id: 'ip-vlsm-design', stage: 1, level: 1, type: 'design', time: '25分',
    title: '新拠点の IP アドレス設計（VLSM）',
    skills: ['IP設計', 'VLSM', 'サブネット'],
    scenario: `
      <p>大阪に新拠点を開設します。全社のアドレス管理台帳から、この拠点には <code>10.20.0.0/22</code> が払い出されました。
      各セグメントの必要アドレス数（GW・機器・<b>3年後の増分込み</b>）は情シスと合意済みです。</p>
      <table class="t"><tr><th>キー</th><th>セグメント</th><th>必要なホスト用アドレス数</th></tr>
      ${segs.map(s => `<tr><td><code>${s.k}</code></td><td>${s.name}</td><td>${s.need}</td></tr>`).join('')}</table>
      <p>設計方針（社内標準）:</p>
      <ul><li>各セグメントは要件を満たす<b>最小</b>のサブネットとする（将来分は要件に含まれている）</li>
      <li>重複なし・ネットワーク境界に整列させること</li>
      <li>P2P 回線は /30 を使用（/31 も可）</li></ul>`,
    tasks: [
      { kind: 'text', title: 'アドレス割り当て表の作成', q: '1行に1セグメント、<code>キー ネットワーク/プレフィックス</code> の形式で割り当てを書いてください。',
        placeholder: 'SALES 10.20.0.0/24\nGUEST ...\nDEV ...\nSERVER ...\nMGMT ...\nWAN1 ...\nWAN2 ...',
        check: checkVlsm,
        answerText: 'SALES 10.20.0.0/24, GUEST 10.20.1.0/25, DEV 10.20.1.128/25, SERVER 10.20.2.0/26, MGMT 10.20.2.64/27, WAN1 10.20.2.96/30, WAN2 10.20.2.100/30（一例）',
        explain: '大きいセグメントから順に、先頭から詰めて割り当てるのが基本です（<b>大きい順に詰める</b>と境界の不整合が起きず、残りが連続した大きな空きとして残る）。一例: <pre>SALES  10.20.0.0/24     (254)\nGUEST  10.20.1.0/25     (126)\nDEV    10.20.1.128/25   (126)\nSERVER 10.20.2.0/26     (62)\nMGMT   10.20.2.64/27    (30)\nWAN1   10.20.2.96/30    (2)\nWAN2   10.20.2.100/30   (2)\n空き   10.20.2.104 〜 10.20.3.255</pre>' },
      { kind: 'input', title: '空き領域の把握', q: '上の模範解答の割り当てを行った場合、残りの空きの中で<b>確保できる最大のサブネット</b>はどれですか？（例: 10.20.9.0/24）',
        accept: [/^10\.20\.3\.0\s*\/\s*24$/], answerText: '10.20.3.0/24',
        hint: '空きは 10.20.2.104〜10.20.3.255。境界に整列した最大ブロックを探します。',
        explain: '10.20.2.104〜10.20.2.255 は /29, /28 ... の細切れですが、10.20.3.0〜10.20.3.255 は丸ごと空いているので /24 が取れます。将来の新規セグメント（例えば IP 電話）用にまとまった空きを残せるのが「大きい順に詰める」利点です。' },
      { kind: 'choice', title: '設計判断', q: '営業部が想定以上に増え、<b>2年後に 400 台</b>必要になる可能性が出てきました。今の時点で取る設計として最も現実的なものは？',
        options: ['今は /24 で割り当て、足りなくなったら DHCP のリース期間を短くして凌ぐ', 'SALES を最初から /23 (10.20.0.0/23) で確保し、他セグメントは 10.20.2.0/24 以降に配置しなおす', '400 台を超えたら営業部用にセカンダリアドレスを追加する', '営業部を /22 全体に割り当て、他のセグメントは別ブロックを申請する'],
        answer: 1, explain: 'アドレスの再設計（リナンバリング）は端末・ACL・FW・監視などに影響し非常に高コストです。将来要件が見えているなら最初から確保しておきます。セカンダリアドレスはブロードキャストドメインが広がり、DHCP やトラブルシュートを複雑にするため恒久策としては避けます。' },
    ],
    debrief: `
      <h3>設計のチェックリスト</h3>
      <ul><li>必要数には GW（FHRP なら仮想IP＋実IP×2 で 3 つ）、ネットワーク機器、プリンタ、将来増分を含めたか</li>
      <li>大きい順に詰め、境界整列・重複なしを確認したか</li>
      <li>拠点単位で集約できる（本ラボなら 10.20.0.0/22 一本で本社に広告できる）ブロック設計になっているか</li>
      <li>来客用などセキュリティレベルの違うセグメントは分け、ACL/FW で書きやすい境界にしているか</li></ul>
      <p>計算に自信がなければ「計算ドリル」の <a href="#/drill/hosts">必要ホスト数→プレフィックス</a>、<a href="#/drill/subnet">サブネット計算</a> で練習しましょう。</p>`,
  };

  // ---------------------------------------------------------------- Lab 3 trunk allowed vlan
  const allowedStr = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s.join(',') : 'none'; };
  function parseVlanList(str) {
    const out = [];
    for (const part of str.split(',')) {
      const m = part.match(/^(\d+)(?:-(\d+))?$/); if (!m) return null;
      const a = +m[1], b = m[2] ? +m[2] : a; for (let v = a; v <= b && v <= 4094; v++) out.push(v);
    }
    return out;
  }
  const KNOWN = [10, 20, 30, 99];
  const lab3 = {
    id: 'l2-trunk-allowed', stage: 1, level: 2, type: 'trouble', time: '20分',
    title: '新設した VLAN 30 だけフロアをまたいで通信できない',
    skills: ['トランク', 'allowed vlan', '変更作業の安全性'],
    scenario: `
      <p>昨晩の作業で、IP 電話用に <b>VLAN 30 (VOICE)</b> を新設しました。作業者は各スイッチに VLAN を作成し、2F のアクセスポートに割り当てています。</p>
      <p>今朝、「2F の IP 電話が呼制御サーバ (サーバルーム, VLAN 100) に登録できない」と報告がありました。
      2F 内の電話同士（同じ VLAN 30）は ping が通るとのことです。既存の VLAN 10（業務 PC）、VLAN 20（プリンタ）は正常です。</p>
      <p>コアスイッチ CORE-SW01 と 2F の FLOOR2-SW にログインできます。<b>業務時間中のため、既存 VLAN を止めないよう</b>注意して復旧してください。</p>`,
    topology: `
  [CORE-SW01] (L3: VLAN10/20/30/100 の GW)
      │ Gi1/0/2  ──── trunk ────  Gi0/1
  [FLOOR2-SW]
      ├ Gi0/5-20  業務PC (VLAN10) + IP電話 (voice VLAN30)
      └ Gi0/21-24 プリンタ (VLAN20)`,
    cli: {
      vars: { allowed: [10, 20, 99] },
      devices: {
        'CORE-SW01': {
          suggest: ['show interfaces trunk', 'show vlan brief', 'show running-config interface Gi1/0/2', 'show mac address-table vlan 30', 'show ip interface brief'],
          outputs: {
            'show interfaces trunk': (a, s) => `
Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/2     on               802.1q         trunking      99

Port        Vlans allowed on trunk
Gi1/0/2     ${allowedStr(s.vars.allowed)}

Port        Vlans allowed and active in management domain
Gi1/0/2     ${allowedStr(s.vars.allowed.filter(v => KNOWN.includes(v)))}

Port        Vlans in spanning tree forwarding state and not pruned
Gi1/0/2     ${allowedStr(s.vars.allowed.filter(v => KNOWN.includes(v)))}`,
            'show vlan brief': `
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active
10   USER                             active
20   PRINTER                          active
30   VOICE                            active
99   NATIVE-MGMT                      active
100  SERVER                           active    Gi1/0/10, Gi1/0/11`,
            'show running-config interface Gi1/0/2': (a, s) => `Building configuration...

Current configuration : 210 bytes
!
interface GigabitEthernet1/0/2
 description TO-FLOOR2-SW
 switchport trunk native vlan 99
 switchport trunk allowed vlan ${allowedStr(s.vars.allowed)}
 switchport mode trunk
end`,
            'show mac address-table vlan 30': (a, s) => s.vars.allowed.includes(30) ? `
          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  30    0004.f2a1.0b11    DYNAMIC     Gi1/0/2
  30    0004.f2a1.0b37    DYNAMIC     Gi1/0/2
  30    0004.f2a1.0c02    DYNAMIC     Gi1/0/2
Total Mac Addresses for this criterion: 3` : `
          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
Total Mac Addresses for this criterion: 0`,
            'show ip interface brief': `
Interface              IP-Address      OK? Method Status                Protocol
Vlan10                 10.1.10.1       YES NVRAM  up                    up
Vlan20                 10.1.20.1       YES NVRAM  up                    up
Vlan30                 10.1.30.1       YES manual up                    up
Vlan100                10.1.100.1      YES NVRAM  up                    up
GigabitEthernet1/0/2   unassigned      YES unset  up                    up`,
            'ping 10.1.30.21': (a, s) => s.vars.allowed.includes(30) ? `Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 10.1.30.21, timeout is 2 seconds:
.!!!!
Success rate is 80 percent (4/5), round-trip min/avg/max = 1/1/2 ms` : `Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 10.1.30.21, timeout is 2 seconds:
.....
Success rate is 0 percent (0/5)`,
            'ping 10.1.10.55': (a, s) => s.vars.allowed.includes(10) ? `Sending 5, 100-byte ICMP Echos to 10.1.10.55, timeout is 2 seconds:
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/1/1 ms` : `Sending 5, 100-byte ICMP Echos to 10.1.10.55, timeout is 2 seconds:
.....
Success rate is 0 percent (0/5)`,
          },
        },
        'FLOOR2-SW': {
          suggest: ['show interfaces trunk', 'show vlan brief', 'show running-config interface Gi0/1', 'show running-config interface Gi0/5'],
          outputs: {
            'show interfaces trunk': `
Port        Mode             Encapsulation  Status        Native vlan
Gi0/1       on               802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,30,99

Port        Vlans allowed and active in management domain
Gi0/1       10,20,30,99

Port        Vlans in spanning tree forwarding state and not pruned
Gi0/1       10,20,30,99`,
            'show vlan brief': `
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active
10   USER                             active    Gi0/5, Gi0/6, Gi0/7, Gi0/8 ...
20   PRINTER                          active    Gi0/21, Gi0/22, Gi0/23, Gi0/24
30   VOICE                            active    Gi0/5, Gi0/6, Gi0/7, Gi0/8 ...
99   NATIVE-MGMT                      active`,
            'show running-config interface Gi0/1': `
interface GigabitEthernet0/1
 description TO-CORE-SW01
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,30,99
 switchport mode trunk
end`,
            'show running-config interface Gi0/5': `
interface GigabitEthernet0/5
 switchport access vlan 10
 switchport mode access
 switchport voice vlan 30
 spanning-tree portfast
end`,
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev !== 'CORE-SW01') return;
        const m = full.match(/^int\S* gi1\/0\/2 \/ sw\S* tr\S* al\S* vl\S* (?:(add|remove|except) )?(\S+)$/);
        if (!m) return;
        const before = sim.vars.allowed.slice();
        let list = m[2] === 'all' ? Array.from({ length: 4094 }, (_, i) => i + 1) : m[2] === 'none' ? [] : parseVlanList(m[2]);
        if (!list) return;
        let next;
        if (m[1] === 'add') next = [...new Set([...before, ...list])];
        else if (m[1] === 'remove') next = before.filter(v => !list.includes(v));
        else if (m[1] === 'except') next = Array.from({ length: 4094 }, (_, i) => i + 1).filter(v => !list.includes(v));
        else next = list;
        sim.vars.allowed = next.length > 50 ? next : next;
        const lost = [10, 20, 99].filter(v => before.includes(v) && !next.includes(v));
        if (lost.length) {
          if (!sim.trapsHit.includes('cut')) sim.trapsHit.push('cut');
          return `%本番影響: トランク Gi1/0/2 から VLAN ${lost.join(',')} が外れました。2F の業務 PC / プリンタ / 管理通信が現在通信断になっています。`;
        }
      },
      fixes: [
        { id: 'trunk', test: s => [10, 20, 30, 99].every(v => s.vars.allowed.includes(v)) },
      ],
    },
    tasks: [
      { kind: 'choice', title: '原因の特定', q: '両スイッチを調査し、原因として正しいものを選んでください。',
        options: ['FLOOR2-SW に VLAN 30 が作成されていない', 'CORE-SW01 側のトランク Gi1/0/2 で VLAN 30 が許可されていない', 'ネイティブ VLAN が両端で不一致', 'CORE-SW01 に VLAN 30 の SVI が無い'],
        answer: 1, hint: '<code>show interfaces trunk</code> の「Vlans allowed on trunk」を両端で比べましょう。',
        explain: 'FLOOR2-SW 側は 10,20,30,99 を許可していますが、CORE-SW01 側は 10,20,99 のみ。トランクは<b>両端で許可</b>されて初めてその VLAN が通ります。2F 内の電話同士が通信できたのは、同じスイッチ内で完結していたためです。' },
      { kind: 'fix', title: '既存VLANを止めずに復旧', q: 'CORE-SW01 の設定を修正し、CORE-SW01 から 2F の電話 <code>10.1.30.21</code> への ping で確認してください。',
        fixes: ['trunk'], verify: { device: 'CORE-SW01', cmd: /^ping 10\.1\.30\.21$/, label: 'CORE-SW01 から <code>ping 10.1.30.21</code>' }, noTrap: ['cut'],
        explain: '正解は <code>switchport trunk allowed vlan <b>add</b> 30</code>。<code>add</code> を付けずに <code>switchport trunk allowed vlan 30</code> と打つと<b>リストが置き換わり</b>、既存の VLAN 10/20/99 が一瞬で切れます。現場で非常に多い事故です。' },
      { kind: 'multi', title: '再発防止', q: '同種の事故（VLAN 追加漏れ・既存 VLAN 断）を防ぐ施策として<b>有効なもの</b>をすべて選んでください。',
        options: ['作業手順書にトランクの設定コマンドを全文記載し、<code>add</code> の有無をレビュー観点にする', '作業後確認で「新 VLAN の end-to-end 疎通」を必須にする（各フロアの端末→GW / サーバ）', '全トランクを <code>allowed vlan all</code> に統一し、許可リスト管理をやめる', '作業前後で <code>show interfaces trunk</code> を取得し差分比較する'],
        answer: [0, 1, 3],
        explain: '<code>allowed vlan all</code> は運用は楽ですが、不要な VLAN のブロードキャストや STP の影響範囲が広がり、セキュリティ的にもよくありません。<b>手順書レビュー・事前事後のスナップショット比較・E2E 確認</b>で防ぎます。' },
    ],
    debrief: `
      <h3>ポイント</h3>
      <ul><li>トランクの許可 VLAN は<b>両端</b>を確認する。片側だけ見て「入っている」と判断しない。</li>
      <li><code>switchport trunk allowed vlan</code> は「置換」、<code>... add</code> / <code>remove</code> は「差分」。差分コマンドを使う。</li>
      <li>作業後確認は「新しく作ったもの」だけでなく「既存のものが壊れていないこと」も見る（リグレッション確認）。</li>
      <li>同一 SW 内で通信できる = VLAN とアクセスポートはOK → 問題は SW 間（トランク）か L3 側、と範囲を絞れる。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lab 4 default gateway
  const gwFixed = s => s.applied.has('gw');
  const lab4 = {
    id: 'l2-default-gateway', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '同じフロアのプリンタには届くのに、サーバに届かない',
    skills: ['デフォルトゲートウェイ', 'ARP', 'Windows コマンド'],
    scenario: `
      <p>経理部の PC（固定 IP 運用の会計専用端末）から「会計サーバ <code>10.0.100.10</code> に接続できない」と問い合わせがありました。
      同じフロアのプリンタ (<code>192.168.10.50</code>) への印刷はできています。他の経理部 PC（DHCP）は問題ありません。</p>
      <p>先週、この端末は OS 再インストールが行われ、IP を手で再設定したそうです。PC にリモートで入って調査し、復旧してください。</p>`,
    topology: `
  [ACC-PC07 192.168.10.23/24 (固定)]──┐
  [プリンタ 192.168.10.50]──────────────┤ VLAN10 (192.168.10.0/24)
  [他のPC (DHCP)]──────────────────────┤
                                        │ GW: 192.168.10.1 (L3スイッチ)
                                    [CORE] ─── サーバ 10.0.100.10`,
    cli: {
      devices: {
        'ACC-PC07': {
          type: 'pc', label: 'ACC-PC07',
          suggest: ['ipconfig', 'ping 192.168.10.50', 'ping 10.0.100.10', 'arp -a', 'tracert -d 10.0.100.10', 'route print -4'],
          outputs: {
            'ipconfig': { _: `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   IPv4 Address. . . . . . . . . . . : 192.168.10.23
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.10.254`, gw: `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   IPv4 Address. . . . . . . . . . . : 192.168.10.23
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.10.1` },
            'ping 192.168.10.50': `
Pinging 192.168.10.50 with 32 bytes of data:
Reply from 192.168.10.50: bytes=32 time<1ms TTL=64
Reply from 192.168.10.50: bytes=32 time<1ms TTL=64
Reply from 192.168.10.50: bytes=32 time<1ms TTL=64
Reply from 192.168.10.50: bytes=32 time<1ms TTL=64

Ping statistics for 192.168.10.50:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`,
            'ping 192.168.10.1': `
Pinging 192.168.10.1 with 32 bytes of data:
Reply from 192.168.10.1: bytes=32 time=1ms TTL=255
Reply from 192.168.10.1: bytes=32 time<1ms TTL=255
Reply from 192.168.10.1: bytes=32 time<1ms TTL=255
Reply from 192.168.10.1: bytes=32 time<1ms TTL=255

Ping statistics for 192.168.10.1:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`,
            'ping 192.168.10.254': `
Pinging 192.168.10.254 with 32 bytes of data:
Reply from 192.168.10.23: Destination host unreachable.
Reply from 192.168.10.23: Destination host unreachable.
Reply from 192.168.10.23: Destination host unreachable.
Reply from 192.168.10.23: Destination host unreachable.

Ping statistics for 192.168.10.254:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`,
            'ping 10.0.100.10': { _: `
Pinging 10.0.100.10 with 32 bytes of data:
Reply from 192.168.10.23: Destination host unreachable.
Reply from 192.168.10.23: Destination host unreachable.
Reply from 192.168.10.23: Destination host unreachable.
Reply from 192.168.10.23: Destination host unreachable.

Ping statistics for 10.0.100.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`, gw: `
Pinging 10.0.100.10 with 32 bytes of data:
Reply from 10.0.100.10: bytes=32 time=1ms TTL=127
Reply from 10.0.100.10: bytes=32 time=1ms TTL=127
Reply from 10.0.100.10: bytes=32 time<1ms TTL=127
Reply from 10.0.100.10: bytes=32 time<1ms TTL=127

Ping statistics for 10.0.100.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),` },
            'arp -a': { _: `
Interface: 192.168.10.23 --- 0xc
  Internet Address      Physical Address      Type
  192.168.10.1          00-00-0c-07-ac-0a     dynamic
  192.168.10.50         00-1b-a9-3c-77-12     dynamic
  192.168.10.255        ff-ff-ff-ff-ff-ff     static
  224.0.0.22            01-00-5e-00-00-16     static`, gw: `
Interface: 192.168.10.23 --- 0xc
  Internet Address      Physical Address      Type
  192.168.10.1          00-00-0c-07-ac-0a     dynamic
  192.168.10.50         00-1b-a9-3c-77-12     dynamic
  192.168.10.255        ff-ff-ff-ff-ff-ff     static` },
            'tracert -d 10.0.100.10': { _: `
Tracing route to 10.0.100.10 over a maximum of 30 hops

  1  192.168.10.23  reports: Destination host unreachable.

Trace complete.`, gw: `
Tracing route to 10.0.100.10 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  192.168.10.1
  2     1 ms    <1 ms    <1 ms  10.0.100.10

Trace complete.` },
            'route print -4': { _: `
IPv4 Route Table
===========================================================================
Active Routes:
Network Destination        Netmask          Gateway       Interface  Metric
          0.0.0.0          0.0.0.0   192.168.10.254    192.168.10.23    281
     192.168.10.0    255.255.255.0         On-link     192.168.10.23    281
===========================================================================`, gw: `
IPv4 Route Table
===========================================================================
Active Routes:
Network Destination        Netmask          Gateway       Interface  Metric
          0.0.0.0          0.0.0.0     192.168.10.1    192.168.10.23    281
     192.168.10.0    255.255.255.0         On-link     192.168.10.23    281
===========================================================================` },
          },
          fallback: (s, t) => /^netsh /.test(t) ? (/^netsh (interface|int) (ipv4|ip) set (address|addr) .*static 192\.168\.10\.23 255\.255\.255\.0 192\.168\.10\.1$/.test(t) ? 'Ok.' : (/set (address|addr)/.test(t) ? 'Ok.\n（※ この設定では会計サーバに届かないかもしれません。IP/マスク/GW を見直してください）' : 'The syntax supplied for this command is not valid. Check help for the correct syntax.')) : null,
        },
      },
      fixes: [
        { id: 'gw', any: [/^netsh (interface|int) (ipv4|ip) set (address|addr) .*static 192\.168\.10\.23 255\.255\.255\.0 192\.168\.10\.1$/] },
      ],
    },
    tasks: [
      { kind: 'multi', title: '事実の整理', q: 'PC で調査した結果から<b>正しく言えること</b>をすべて選んでください。',
        options: ['同一セグメント内（L2）の通信は正常', 'PC に設定されたデフォルトゲートウェイ 192.168.10.254 は ARP に応答しない', '正しい GW (192.168.10.1) とは通信できている', '会計サーバ側が停止している可能性が最も高い'],
        answer: [0, 1, 2], hint: '<code>ipconfig</code>、<code>ping 192.168.10.254</code>、<code>ping 192.168.10.1</code>、<code>arp -a</code> を確認しましょう。',
        explain: '「Reply from <b>自分自身</b>: Destination host unreachable」は、PC 自身が次ホップ（GW）の ARP 解決に失敗したことを示します。サーバ停止なら「Request timed out」や GW からの unreachable になります。' },
      { kind: 'fix', title: '修正', q: 'PC の IP 設定を修正し、会計サーバへの疎通を確認してください。<br><span class="small">ヒント: Windows では <code>netsh interface ipv4 set address name="Ethernet" static &lt;IP&gt; &lt;マスク&gt; &lt;GW&gt;</code> で変更できます。</span>',
        fixes: ['gw'], verify: { device: 'ACC-PC07', cmd: /^ping 10\.0\.100\.10$|^tracert -d 10\.0\.100\.10$/, label: '<code>ping 10.0.100.10</code>' },
        explain: '設定後、ping / tracert でサーバまでの経路が GW (192.168.10.1) 経由になったことを確認します。' },
      { kind: 'choice', title: '再発防止', q: 'この端末が固定 IP である必然性は特にありませんでした。再発防止として最も効果的なものは？',
        options: ['固定IP設定の手順書に GW を太字で書く', 'DHCP に切り替え、固定にしたい場合は DHCP の予約（MAC 予約）で配布する', 'GW を .254 にも設定し、両方応答させる', '経理部用に別 VLAN を作る'],
        answer: 1, explain: '手入力はミスの温床です。端末は原則 DHCP、アドレスを固定したい端末は<b>DHCP 予約</b>で集中管理すると、GW・DNS の変更時も一括で反映できます。' },
    ],
    debrief: `
      <h3>メッセージの読み分け</h3>
      <table class="t"><tr><th>ping の結果</th><th>意味</th></tr>
      <tr><td>Reply from <b>自分のIP</b>: Destination host unreachable</td><td>自分（PC）が ARP 解決できない。同一セグメント宛なら相手不在、他セグメント宛なら GW 不在/誤り</td></tr>
      <tr><td>Reply from <b>ルータのIP</b>: Destination host unreachable</td><td>途中のルータが宛先への経路を持たない or 最終セグメントで ARP 解決できない</td></tr>
      <tr><td>Request timed out.</td><td>パケットは出たが応答が戻らない（宛先停止、FW/ACL で破棄、戻り経路なし等）</td></tr>
      <tr><td>PING: transmit failed. General failure.</td><td>送信自体ができない（IP 未取得、経路なし、NIC 異常など）</td></tr></table>
      <p>GW の MAC アドレス <code>00-00-0c-07-ac-0a</code> は HSRP グループ 10 の仮想 MAC です（Stage 6 で扱います）。</p>`,
  };

  // ---------------------------------------------------------------- Lab 5 duplex mismatch
  const lab5 = {
    id: 'l2-duplex-mismatch', stage: 1, level: 2, type: 'trouble', time: '20分',
    title: 'ファイルサーバへのコピーが極端に遅い',
    skills: ['速度/デュプレックス', 'インターフェースカウンタ', 'L1/L2障害'],
    scenario: `
      <p>「ファイルサーバ <b>FS01</b> へのコピーが数百 KB/s しか出ない。ping は通る」との報告。
      FS01 は昨日、NIC 故障により交換されました。交換作業者は「念のため NIC を 100Mbps/Full 固定にした」とメモを残しています。</p>
      <p>サーバ収容スイッチ SRV-SW01 と FS01（Linux）にログインできます。原因を特定し、恒久対策を入れてください。</p>`,
    topology: `
   [SRV-SW01] Gi0/12 ──────── eth0 [FS01 10.0.100.20]
       │ (ポートは既定の speed auto / duplex auto)
     CORE ─ ユーザ`,
    cli: {
      devices: {
        'SRV-SW01': {
          suggest: ['show interfaces Gi0/12', 'show interfaces status', 'show interfaces Gi0/12 counters errors', 'show logging', 'clear counters Gi0/12'],
          outputs: {
            'show interfaces Gi0/12': (a, s) => a.has('fix') ? `GigabitEthernet0/12 is up, line protocol is up (connected)
  Hardware is Gigabit Ethernet, address is 7c0e.ce21.a00c (bia 7c0e.ce21.a00c)
  Description: FS01-eth0
  MTU 1500 bytes, BW 1000000 Kbit/sec, DLY 10 usec,
  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX
  5 minute input rate 412000 bits/sec, 377 packets/sec
  5 minute output rate 389211000 bits/sec, 32410 packets/sec
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     ${(s.vars.clearedAt || 0) > (s.fixAt.fix || 0) ? '0 output errors, 0 collisions, 0 interface resets\n     0 late collision, 0 deferred' : '48211 output errors, 120334 collisions, 1 interface resets\n     47998 late collision, 8812 deferred   (※カウンタは累積値です)'}` : `GigabitEthernet0/12 is up, line protocol is up (connected)
  Hardware is Gigabit Ethernet, address is 7c0e.ce21.a00c (bia 7c0e.ce21.a00c)
  Description: FS01-eth0
  MTU 1500 bytes, BW 100000 Kbit/sec, DLY 100 usec,
  Half-duplex, 100Mb/s, media type is 10/100/1000BaseTX
  5 minute input rate 1203000 bits/sec, 402 packets/sec
  5 minute output rate 2891000 bits/sec, 611 packets/sec
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     48211 output errors, 120334 collisions, 0 interface resets
     47998 late collision, 8812 deferred`,
            'show interfaces status': (a) => `
Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/10    ESX01-vmnic0       connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi0/11    ESX01-vmnic1       connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi0/12    FS01-eth0          connected    100        ${a.has('fix') ? 'a-full a-1000' : 'a-half  a-100'} 10/100/1000BaseTX`,
            'show interfaces Gi0/12 counters errors': (a, s) => `
Port        Align-Err     FCS-Err    Xmit-Err     Rcv-Err  UnderSize  OutDiscards
Gi0/12              0           0       ${a.has('fix') ? '    0' : '48211'}           0          0            0

Port      Single-Col  Multi-Col   Late-Col  Excess-Col  Carri-Sen      Runts     Giants
Gi0/12        ${(s.vars.clearedAt || 0) > (s.fixAt.fix || 0) ? '    0       0          0' : ' 41022   31314      47998'}           0          0          0          0`,
            'show logging': `
*Dec 10 18:42:11: %LINK-3-UPDOWN: Interface GigabitEthernet0/12, changed state to down
*Dec 10 19:05:37: %LINK-3-UPDOWN: Interface GigabitEthernet0/12, changed state to up
*Dec 10 19:05:38: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/12, changed state to up`,
            'clear counters Gi0/12': (a, s) => { s.vars.cleared = true; s.vars.clearedAt = s.seq; return 'Clear "show interface" counters on this interface [confirm]\n*Dec 11 10:12:01: %CLEAR-5-COUNTERS: Clear counter on interface GigabitEthernet0/12 by console'; },
            'show running-config interface Gi0/12': `
interface GigabitEthernet0/12
 description FS01-eth0
 switchport access vlan 100
 switchport mode access
 spanning-tree portfast
end`,
          },
        },
        'FS01': {
          type: 'linux', prompt: 'root@fs01:~#', label: 'FS01 (Linux)',
          suggest: ['ethtool eth0', 'ip -s link show eth0', 'ethtool -s eth0 autoneg on'],
          outputs: {
            'ethtool eth0': (a) => a.has('fix') ? `Settings for eth0:
        Supported link modes:   10baseT/Half 10baseT/Full
                                100baseT/Half 100baseT/Full
                                1000baseT/Full
        Advertised link modes:  10baseT/Half 10baseT/Full
                                100baseT/Half 100baseT/Full
                                1000baseT/Full
        Speed: 1000Mb/s
        Duplex: Full
        Auto-negotiation: on
        Link detected: yes` : `Settings for eth0:
        Supported link modes:   10baseT/Half 10baseT/Full
                                100baseT/Half 100baseT/Full
                                1000baseT/Full
        Advertised link modes:  Not reported
        Speed: 100Mb/s
        Duplex: Full
        Auto-negotiation: off
        Link detected: yes`,
            'ip -s link show eth0': (a) => `2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc mq state UP mode DEFAULT group default qlen 1000
    link/ether 3c:ec:ef:10:22:5a brd ff:ff:ff:ff:ff:ff
    RX:  bytes packets errors dropped  missed   mcast
    ${a.has('fix') ? '9182733120 6120334      0       0       0       0' : '  81273312  612033  33912       0       0       0'}
    TX:  bytes packets errors dropped carrier collsns
       8273312   73312      0       0       0       0`,
          },
          fallback: (s, t) => /^ethtool -s eth0/.test(t) ? '' : null,
        },
      },
      fixes: [
        { id: 'fix', test: s => s.log.some(l => l.dev === 'FS01' && /^ethtool -s eth0 .*autoneg on/.test(l.line)) },
      ],
      onConfig(sim, dev, full) {
        if (dev === 'SRV-SW01' && /gi0\/12 \/ (speed|duplex)/.test(full)) return 'このシナリオでは「サーバ側の固定設定」が原因です。スイッチ側を合わせる対処は応急処置として正しいですが、ここでは FS01 側を本来の設定（オートネゴシエーション）に戻してください。';
      },
    },
    tasks: [
      { kind: 'choice', title: '状況の判断', q: 'SRV-SW01 の Gi0/12 と FS01 の eth0 の状態から、何が起きていると判断できますか？',
        options: ['ケーブル不良で CRC エラーが多発している', 'デュプレックス不一致：サーバは 100/Full 固定、スイッチはオートネゴ失敗により 100/Half にフォールバック', 'スイッチのポートが err-disabled になっている', 'MTU 不一致でフラグメントが発生している'],
        answer: 1, hint: 'スイッチの Duplex 表示と、late collision の数、サーバ側の Auto-negotiation に注目しましょう。',
        explain: '片側を固定にするともう片側のオートネゴは相手の duplex を検知できず、規格上 <b>Half</b> にフォールバックします。Half 側では late collision、Full 側では CRC/受信エラー（Linux の RX errors）が増えるのが典型症状です。ping のような小さいパケットは通るため発見が遅れがちです。' },
      { kind: 'fix', title: '恒久対策', q: 'FS01 の eth0 をオートネゴシエーションに戻してください（<code>ethtool -s ...</code>）。その後、スイッチでカウンタをクリアしてから、エラーが増えていないことを確認してください。',
        fixes: ['fix'], verify: { device: 'SRV-SW01', cmd: /^show interfaces gi0\/12( counters errors)?$/, when: s => (s.vars.clearedAt || 0) > (s.fixAt.fix || 0), label: '<code>clear counters Gi0/12</code> 後に <code>show interfaces Gi0/12</code>' },
        explain: '確認時は<b>カウンタをクリアしてから一定時間後に増分を見る</b>のが基本です。累積値だけ見ても、過去のエラーなのか現在進行形なのか区別できません。（実際は ethtool の設定を NetworkManager 等で永続化することも忘れずに）' },
      { kind: 'choice', title: '設計ルール', q: 'サーバ収容ポートの speed/duplex について、社内標準として最も妥当なものは？',
        options: ['トラブル防止のため全ポート 100/Full 固定', '原則 両端オートネゴ。固定する場合は必ず両端とも同じ値で固定し、台帳に明記する', 'スイッチ側のみ固定、サーバ側はオート', 'ギガビットは Half で運用する'],
        answer: 1, explain: '1000BASE-T はオートネゴシエーションが必須の規格です。「両端オート」か「両端同一固定」のどちらか。片側固定が最悪の組み合わせです。' },
    ],
    debrief: `
      <h3>L1/L2 品質障害の見方</h3>
      <ul><li><b>CRC/FCS エラー</b>: 受信フレーム破損。ケーブル・SFP・ノイズ、または相手が Half で衝突を起こしている（自分は Full）。</li>
      <li><b>late collision</b>: 自分が Half で、相手が Full。デュプレックス不一致のほぼ確定サイン。</li>
      <li><b>input/output discards</b>: バッファ溢れ。帯域不足やマイクロバースト。</li>
      <li>「ping は通るが遅い」は L1/L2 品質や MTU を疑う定番パターン。</li></ul>
      <h3>作業管理の観点</h3>
      <p>交換作業者が善意で入れた「念のための固定設定」が原因でした。<b>標準から外れた設定は作業手順書に書き、レビューを通す</b>のが大事です。</p>`,
  };

  NW.addLabs([lab1, lab2, lab3, lab4, lab5]);
})();
