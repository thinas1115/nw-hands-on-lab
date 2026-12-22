// スキルツリー Lv1 の空の節を埋める課題（Issue #135）: CLI・CDP/LLDP・2 進数・PoE/音声 VLAN・アドレスの種類
(function () {
  const P = CLI.pat;
  const ping = (dst, ttl, ok = true, n = 4) => ok ? `
Pinging ${dst} with 32 bytes of data:
${Array.from({ length: n }, () => `Reply from ${dst}: bytes=32 time=1ms TTL=${ttl}`).join('\n')}

Ping statistics for ${dst}:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),` : '';
  const unreach = (dst, src) => `
Pinging ${dst} with 32 bytes of data:
${Array.from({ length: 4 }, () => `Reply from ${src}: Destination host unreachable.`).join('\n')}

Ping statistics for ${dst}:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`;

  // ================================================================ base-cli: コンソールで入り、ポートの状態を記録して description を付ける
  const cliLab = {
    id: 'cli-console-first-check', stage: 1, level: 1, type: 'ops', time: '15分',
    title: '管理 IP のない拠点スイッチにコンソールで入り、ポートを確認する',
    skills: ['コンソール接続', 'CLI のモード', 'show と | include', '設定の保存'],
    scenario: `
      <p>大阪拠点に新しいスイッチ SW-OSK-01 を設置しました。管理 IP はまだ設定していないので、SSH では入れません。作業 PC を USB コンソールケーブルでスイッチのコンソールポートにつなぎ、手順書どおりに作業します。</p>
      <div class="card" style="background:#f8fafc"><b>作業手順書（抜粋）</b><ol>
        <li>ターミナルソフトの通信設定を、機器のコンソールの設定に合わせて接続する</li>
        <li>特権 EXEC モード（プロンプトの末尾が <code>#</code>）に入る</li>
        <li><code>show interfaces status | include Gi1/0/5</code> で、席 5 番の PC をつないだポートの Status と VLAN を記録する</li>
        <li>Gi1/0/5 に description <code>OSK-PC-05</code> を設定し、設定を保存する</li>
        <li><code>show running-config interface Gi1/0/5</code> で設定を確認する</li></ol></div>
      <p>SW-OSK-01 にコンソールで入っています。</p>`,
    topology: `
   [作業 PC] USB コンソールケーブル ── コンソールポート [SW-OSK-01] Gi1/0/5 ── [PC-05]（席 5 番）`,
    cli: {
      devices: {
        'SW-OSK-01': {
          suggest: ['show interfaces status | include Gi1/0/5', 'show interfaces status', 'show running-config interface Gi1/0/5'],
          outputs: {
            'show interfaces status | include Gi1/0/5': `Gi1/0/5                      connected    10         a-full a-1000 10/100/1000BaseTX`,
            'show interfaces status': `Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/1                         connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/2                         notconnect   10           auto   auto 10/100/1000BaseTX
Gi1/0/3                         notconnect   10           auto   auto 10/100/1000BaseTX
Gi1/0/4                         connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/5                         connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/6                         notconnect   10           auto   auto 10/100/1000BaseTX
...（Gi1/0/7〜47 は省略）
Gi1/0/48                        connected    trunk        full  a-1000 10/100/1000BaseTX`,
            'show running-config interface Gi1/0/5': a => a.has('desc') ? `Building configuration...

Current configuration : 104 bytes
!
interface GigabitEthernet1/0/5
 description OSK-PC-05
 switchport access vlan 10
 switchport mode access
end` : `Building configuration...

Current configuration : 80 bytes
!
interface GigabitEthernet1/0/5
 switchport access vlan 10
 switchport mode access
end`,
          },
        },
      },
      fixes: [{ id: 'desc', device: 'SW-OSK-01', any: [P('interface gi1/0/5 / description osk-pc-05')] }],
    },
    tasks: [
      { kind: 'choice', title: 'コンソールの通信設定', q: 'Catalyst 9300 のコンソールポートの既定の設定に合わせます。ターミナルソフトの設定として正しいものは？',
        options: ['115200 bps、データ 8 ビット、パリティなし、ストップ 1 ビット、フロー制御なし', '9600 bps、データ 8 ビット、パリティなし、ストップ 1 ビット、フロー制御なし', '9600 bps、データ 7 ビット、パリティ偶数、ストップ 2 ビット、フロー制御あり', 'SSH のポート 22 を指定する'],
        answer: 1, explain: 'Catalyst 9300 のコンソールの既定は 9600 bps・8 ビット・パリティなし・ストップ 1 ビット・フロー制御なしです（ハードウェア設置ガイド）。速度が合わないと、文字化けするか何も表示されません。コンソールは IP を使わないので、ポート番号は指定しません。' },
      { kind: 'choice', title: 'プロンプトとモード', q: '接続してから Enter を押すと <code>SW-OSK-01&gt;</code> と表示されました。手順書の 2 の状態にするために入力するコマンドは？',
        options: ['<code>configure terminal</code>', '<code>enable</code>', '<code>exit</code>', '<code>interface Gi1/0/5</code>'],
        answer: 1, explain: '<code>&gt;</code> はユーザ EXEC モードで、見られる show が限られ、設定もできません。<code>enable</code> で特権 EXEC モード（<code>#</code>）に入ります。<code>configure terminal</code> は特権 EXEC モードから設定モード（<code>(config)#</code>）に入るコマンドです。' },
      { kind: 'choice', title: 'エラーの読み方', q: '<code>show interface status | inclde Gi1/0/5</code> と入力すると、次の表示になりました。<pre>SW-OSK-01#show interface status | inclde Gi1/0/5\n                                   ^\n% Invalid input detected at \'^\' marker.</pre>何が誤りですか？',
        options: ['<code>interface</code> は <code>interfaces</code> と書かないといけない', '<code>inclde</code> の綴り（<code>include</code>）', '<code>Gi1/0/5</code> は <code>GigabitEthernet1/0/5</code> と書かないといけない', '特権 EXEC モードでないと | は使えない'],
        answer: 1, explain: '<code>^</code> は、機器が解釈できなくなった文字の位置を指します。ここでは <code>inclde</code> の途中です。<code>interface</code> は <code>interfaces</code> の省略として受け付けられ、<code>Gi1/0/5</code> も省略形として使えます。' },
      { kind: 'input', title: '状態の記録', q: '<code>show interfaces status | include Gi1/0/5</code> を実行し、Gi1/0/5 の Status と VLAN を「Status / VLAN」の形で書いてください。',
        placeholder: '例: notconnect / 20', accept: [/^connected\s*\/\s*10$/i], answerText: 'connected / 10',
        explain: 'Status の connected はリンクが up、Vlan の 10 はアクセスポートとして VLAN 10 に入っていることを示します。| include はその語を含む行だけを出すので、見出しの行は出ません。列の意味は | include を付けない出力の見出しで確かめます。' },
      { kind: 'fix', title: 'description を付けて保存する', q: 'Gi1/0/5 に description <code>OSK-PC-05</code> を設定して保存し、<code>show running-config interface Gi1/0/5</code> で確認してください。',
        fixes: ['desc'], verify: { device: 'SW-OSK-01', cmd: /^sh\S* run\S* int\S* gi\S*1\/0\/5$/i, label: '<code>show running-config interface Gi1/0/5</code>' }, save: 'SW-OSK-01',
        explain: '投入例: <pre>configure terminal\n interface GigabitEthernet1/0/5\n  description OSK-PC-05\n end\ncopy running-config startup-config</pre>設定はすぐに running-config に入りますが、保存しないと再起動で消えます。<code>write memory</code> でも保存できます。' },
    ],
  };

  // ================================================================ l2-discovery: CDP で隣接を確かめ、構成図との違いを報告する
  const cdpLab = {
    id: 'cdp-diagram-check', stage: 1, level: 1, type: 'ops', time: '15分',
    title: '作業前に CDP でアップリンクの接続先を確かめ、構成図と照合する',
    skills: ['CDP', 'LLDP', '構成図との照合', '報告'],
    scenario: `
      <p>今夜、大阪拠点の SW-OSK-01 のアップリンクを 1 本ずつ抜き差しする作業があります。手順書の最初に「CDP でアップリンクの接続先を確かめ、構成図と一致しなければ作業を止めて報告する」とあります。</p>
      <p>構成図（抜粋）: <b>SW-OSK-01 Gi1/0/48 ⇔ DS1 Gi1/0/12</b>、<b>SW-OSK-01 Gi1/0/47 ⇔ DS2 Gi1/0/12</b>、Gi1/0/10 には無線 AP（AP-OSK-01）。</p>
      <p>SW-OSK-01 にログインできます。</p>`,
    topology: `
   [DS1] Gi1/0/12 ── Gi1/0/48 [SW-OSK-01] Gi1/0/47 ── Gi1/0/12 [DS2]   （構成図の記載）
                               Gi1/0/10 ── [AP-OSK-01]`,
    cli: {
      devices: {
        'SW-OSK-01': {
          suggest: ['show cdp neighbors', 'show cdp neighbors Gi1/0/47 detail', 'show lldp neighbors'],
          outputs: {
            'show cdp neighbors': `Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone,
                  D - Remote, C - CVTA, M - Two-port Mac Relay

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
DS1              Gig 1/0/48        152              R S I C9500-24Y Gig 1/0/12
DS2              Gig 1/0/47        134              R S I C9500-24Y Gig 1/0/11
AP-OSK-01        Gig 1/0/10        171              T B I C9120AXI- Gig 0

Total cdp entries displayed : 3`,
            'show cdp neighbors Gi1/0/47 detail': `-------------------------
Device ID: DS2
Entry address(es):
  IP address: 10.50.0.3
Platform: cisco C9500-24Y4C,  Capabilities: Router Switch IGMP
Interface: GigabitEthernet1/0/47,  Port ID (outgoing port): GigabitEthernet1/0/11
Holdtime : 128 sec

Version :
Cisco IOS Software [Dublin], Catalyst L3 Switch Software (CAT9K_IOSXE), Version 17.12.4

advertisement version: 2
Native VLAN: 999
Duplex: full`,
            'show lldp neighbors': `% LLDP is not enabled`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: '接続先の記録', q: '<code>show cdp neighbors</code> を実行し、アップリンク 2 本の相手の機器名とポートを書いてください（ポートは Gi1/0/12 の形で）。',
        rowHead: '自分のポート', cols: [{ key: 'dev', label: '相手の機器（Device ID）', placeholder: '例: DS1' }, { key: 'port', label: '相手のポート（Port ID）', placeholder: '例: Gi1/0/12' }],
        rows: [{ label: 'Gi1/0/48' }, { label: 'Gi1/0/47' }],
        check: rows => {
          const n = v => String(v).replace(/\s/g, '').toLowerCase().replace(/^(gig|gigabitethernet)/, 'gi');
          const e = {};
          if (n(rows[0].dev) !== 'ds1' || n(rows[0].port) !== 'gi1/0/12') e[0] = 'Local Intrfce が Gig 1/0/48 の行を見る';
          if (n(rows[1].dev) !== 'ds2' || n(rows[1].port) !== 'gi1/0/11') e[1] = 'Local Intrfce が Gig 1/0/47 の行の、右端の Port ID を見る';
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'Gi1/0/48 → DS1 Gi1/0/12 / Gi1/0/47 → DS2 Gi1/0/11',
        explain: 'Local Intrfce が自分のポート、Device ID が相手の機器名、Port ID が相手のポートです。表示の Gig 1/0/11 は GigabitEthernet1/0/11 のことです。' },
      { kind: 'choice', title: '構成図との違い', q: '構成図と違うところはどこですか？',
        options: ['違いはない', 'Gi1/0/47 の相手のポートが、構成図の Gi1/0/12 ではなく Gi1/0/11', 'Gi1/0/48 の相手の機器が DS2', 'AP-OSK-01 がつながっているポートが Gi1/0/10 ではない'],
        answer: 1, explain: 'Gi1/0/47 の行の Port ID が Gig 1/0/11 です。DS2 側のどのポートに挿さっているかが構成図と違います。DS2 の Gi1/0/12 を止める作業があれば、別のケーブルを抜くことになります。' },
      { kind: 'choice', title: 'このあとの対応', q: '手順書に従うと、次にすることとして正しいものは？',
        options: ['構成図に合わせて、DS2 側のケーブルを Gi1/0/12 に挿し替えてから作業を続ける', '違いは相手側のポートだけなので、そのまま作業を続ける', '作業を止め、CDP の出力を添えて違いを報告し、どちらが正しいかの確認を待つ', 'CDP の表示が誤っている可能性があるので、LLDP を有効にして確かめるまで作業を続ける'],
        answer: 2, explain: '手順書は「一致しなければ作業を止めて報告する」です。どちらが正しいか（構成図の誤りか、配線の誤りか）は、DS2 の設定や台帳を持つ人が判断します。自分の判断で挿し替えると、DS2 Gi1/0/11 と Gi1/0/12 の設定の違いで通信が止まるおそれがあります。' },
      { kind: 'choice', title: 'LLDP の表示', q: '<code>show lldp neighbors</code> は <code>% LLDP is not enabled</code> でした。正しい説明は？',
        options: ['LLDP は Catalyst では既定で無効で、有効にするには <code>lldp run</code> が要る。CDP は既定で有効', 'LLDP が無効なので CDP の表示も信用できない', 'ケーブルが故障していると LLDP が無効と表示される', 'LLDP は IP 電話にしか使わない'],
        answer: 0, explain: 'Catalyst 9000 では CDP は既定で有効、LLDP は既定で無効です（設定ガイド）。他社の機器と接続するときは、両側で LLDP を有効にします。CDP の表示は LLDP の有効・無効と関係ありません。' },
    ],
  };

  // ================================================================ ip-binary: マスクの誤りを 2 進数の AND で見つける
  const pcbIpc = mask => `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   IPv4 Address. . . . . . . . . . . : 10.1.5.45
   Subnet Mask . . . . . . . . . . . : ${mask}
   Default Gateway . . . . . . . . . : 10.1.5.33`;
  const maskLab = {
    id: 'mask-and-network', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: '1 台の PC だけ、隣の VLAN の複合機に届かない',
    skills: ['2 進数', 'サブネットマスク', 'AND でネットワークアドレスを求める'],
    scenario: `
      <p>大阪拠点の経理の PC-B から「2 階の複合機（<code>10.1.5.70</code>）に印刷できない」と連絡がありました。同じ島の PC-A からは印刷できます。PC-B は固定 IP の端末で、先週 OS を入れ直したときに IP を手で設定し直したそうです。</p>
      <p>拠点の設計: VLAN 10（事務）は <code>10.1.5.32/27</code>、GW <code>10.1.5.33</code>。VLAN 20（複合機）は <code>10.1.5.64/27</code>、GW <code>10.1.5.65</code>。GW はどちらも L3 スイッチです。</p>
      <p>PC-A と PC-B にリモートで入れます。</p>`,
    topology: `
   [PC-A 10.1.5.40] ──┐
   [PC-B 10.1.5.45] ──┤ VLAN 10  10.1.5.32/27 ── Vlan10 10.1.5.33 [L3 スイッチ] Vlan20 10.1.5.65 ── VLAN 20  10.1.5.64/27 ── [複合機 10.1.5.70]
                                                                   └── 本社のサーバ 10.0.100.10`,
    cli: {
      devices: {
        'PC-A': {
          type: 'pc', label: 'PC-A',
          suggest: ['ipconfig', 'ping 10.1.5.70'],
          outputs: {
            'ipconfig': `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   IPv4 Address. . . . . . . . . . . : 10.1.5.40
   Subnet Mask . . . . . . . . . . . : 255.255.255.224
   Default Gateway . . . . . . . . . : 10.1.5.33`,
            'ping 10.1.5.70': ping('10.1.5.70', 63),
          },
        },
        'PC-B': {
          type: 'pc', label: 'PC-B',
          suggest: ['ipconfig', 'ping 10.1.5.70', 'ping 10.1.5.33', 'ping 10.0.100.10', 'route print -4'],
          outputs: {
            'ipconfig': { _: pcbIpc('255.255.255.0'), mask: pcbIpc('255.255.255.224') },
            'ping 10.1.5.70': { _: unreach('10.1.5.70', '10.1.5.45'), mask: ping('10.1.5.70', 63) },
            'ping 10.1.5.33': ping('10.1.5.33', 255),
            'ping 10.0.100.10': ping('10.0.100.10', 126),
            'route print -4': { _: `
IPv4 Route Table
===========================================================================
Active Routes:
Network Destination        Netmask          Gateway       Interface  Metric
          0.0.0.0          0.0.0.0        10.1.5.33        10.1.5.45    281
         10.1.5.0    255.255.255.0         On-link         10.1.5.45    281
===========================================================================`, mask: `
IPv4 Route Table
===========================================================================
Active Routes:
Network Destination        Netmask          Gateway       Interface  Metric
          0.0.0.0          0.0.0.0        10.1.5.33        10.1.5.45    281
        10.1.5.32  255.255.255.224         On-link         10.1.5.45    281
===========================================================================` },
          },
          fallback: (s, t) => /^netsh /.test(t) ? (/^netsh (interface|int) (ipv4|ip) set (address|addr) .*static 10\.1\.5\.45 255\.255\.255\.224 10\.1\.5\.33$/.test(t) ? 'Ok.' : (/set (address|addr)/.test(t) ? 'Ok.\n（※ この設定では印刷できません。IP・マスク・GW をもう一度確かめてください）' : null)) : null,
        },
      },
      fixes: [{ id: 'mask', device: 'PC-B', any: [/^netsh (interface|int) (ipv4|ip) set (address|addr) .*static 10\.1\.5\.45 255\.255\.255\.224 10\.1\.5\.33$/] }],
    },
    tasks: [
      { kind: 'input', title: 'マスクを 2 進数にする', q: '設計の /27 のマスク 255.255.255.224 の、第 4 オクテット（224）を 8 桁の 2 進数で書いてください。',
        placeholder: '例: 11000000', accept: [/^1110\s?0000$/], answerText: '11100000',
        explain: '224 = 128 + 64 + 32 なので、上から 3 桁が 1 の 11100000 です。/27 は先頭から 27 個（8 + 8 + 8 + 3）の 1 が並ぶマスクです。' },
      { kind: 'table', title: 'ネットワークアドレスを求める', q: 'PC-A・PC-B の <code>ipconfig</code> を見て、アドレスとマスクの AND でネットワークアドレスを求めてください。',
        rowHead: 'アドレス / マスク', cols: [{ key: 'net', label: 'ネットワークアドレス', placeholder: '例: 10.1.5.0' }],
        rows: [{ label: 'PC-A 10.1.5.40 / 255.255.255.224' }, { label: 'PC-B 10.1.5.45 / 今の設定のマスク' }, { label: '複合機 10.1.5.70 / 255.255.255.224' }],
        check: rows => {
          const ok = ['10.1.5.32', '10.1.5.0', '10.1.5.64'], e = {};
          rows.forEach((r, i) => { if (String(r.net).trim() !== ok[i]) e[i] = i === 1 ? 'PC-B の ipconfig の Subnet Mask を使う' : '第 4 オクテットを 2 進数にして、マスクの 1 の桁だけを残す'; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'PC-A 10.1.5.32 / PC-B 10.1.5.0 / 複合機 10.1.5.64',
        explain: '40 = 00101000 と 224 = 11100000 の AND は 00100000 = 32。70 = 01000110 との AND は 01000000 = 64。PC-B はマスクが 255.255.255.0 なので第 4 オクテットが全部 0 になり、10.1.5.0 です。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'PC-B', where: [/マスク|mask|255\.255\.255\.0|\/24/i],
        answerText: 'PC-B のサブネットマスクが 255.255.255.0（/24）になっている（設計は 255.255.255.224）',
        explain: 'PC-B は自分のネットワークを 10.1.5.0/24 と考えるので、10.1.5.70 を同じネットワークの相手だと判断し、GW に渡さずに ARP で直接探します。複合機は別の VLAN にいるので ARP に応答がなく、「Reply from 10.1.5.45: Destination host unreachable」になります。本社のサーバ（10.0.100.10）は 10.1.5.0/24 の外なので、GW 経由で届きます。' },
      { kind: 'fix', title: '修正', q: 'PC-B のマスクを設計どおりに直し、複合機に届くことを確かめてください。<br><span class="small">Windows では <code>netsh interface ipv4 set address name="Ethernet" static &lt;IP&gt; &lt;マスク&gt; &lt;GW&gt;</code> で変更できます。</span>',
        fixes: ['mask'], verify: { device: 'PC-B', cmd: /^ping 10\.1\.5\.70$/, label: 'PC-B で <code>ping 10.1.5.70</code>' },
        explain: '<pre>netsh interface ipv4 set address name="Ethernet" static 10.1.5.45 255.255.255.224 10.1.5.33</pre>直したあとは <code>route print -4</code> の On-link の行が 10.1.5.32 / 255.255.255.224 になり、10.1.5.70 宛ては 0.0.0.0 の行（GW）を使います。' },
    ],
  };

  // ================================================================ l2-access-dev: 席替えで音声 VLAN の設定がないポートに挿した
  const swp = (port, voice) => `Name: Gi1/0/${port}
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 10 (OSK-USER)
Voice VLAN: ${voice}`;
  const voiceLab = {
    id: 'voice-vlan-seat-move', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: '席替えの後、PC は使えるのに IP 電話だけが起動しない',
    skills: ['PoE', '音声 VLAN', 'CDP', 'アクセスポートの設定'],
    scenario: `
      <p>大阪拠点で席替えがあり、営業の山本さんの席が 5 番から 9 番に移りました。IP 電話（Cisco 8845）を床のジャックに挿し、PC は電話の PC ポートにつないでいます。</p>
      <p>「PC はインターネットも社内システムも使えるが、電話の画面が『IP アドレスを取得しています』のまま」と連絡がありました。電話は 5 番の席では使えていました。</p>
      <p>拠点の設計: データは VLAN 10（OSK-USER）、音声は VLAN 20（OSK-VOICE）。席 5 番は Gi1/0/5、席 9 番は Gi1/0/9 です。SW-OSK-01 にログインできます。</p>`,
    topology: `
   [SW-OSK-01] Gi1/0/9 ── [IP 電話 8845] PC ポート ── [山本さんの PC]
               Gi1/0/5 ── （席 5 番、今は空き）`,
    cli: {
      devices: {
        'SW-OSK-01': {
          suggest: ['show power inline Gi1/0/9', 'show cdp neighbors Gi1/0/9', 'show interfaces Gi1/0/9 switchport', 'show interfaces Gi1/0/5 switchport', 'show mac address-table interface Gi1/0/9', 'show vlan brief'],
          outputs: {
            'show power inline Gi1/0/9': `Interface  Admin  Oper       Power   Device              Class Max
                              (Watts)
---------- ------ ---------- ------- ------------------- ----- ----
Gi1/0/9    auto   on         6.3     IP Phone 8845       2     30.0`,
            'show cdp neighbors Gi1/0/9': `Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone,
                  D - Remote, C - CVTA, M - Two-port Mac Relay

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
SEP00EBD5A1B2C3  Gig 1/0/9         142              H P M   IP Phone  Port 1

Total cdp entries displayed : 1`,
            'show interfaces Gi1/0/9 switchport': a => swp(9, a.has('voice') ? '20 (OSK-VOICE)' : 'none'),
            'show interfaces Gi1/0/5 switchport': swp(5, '20 (OSK-VOICE)'),
            'show mac address-table interface Gi1/0/9': a => `          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  10    00eb.d5a1.b2c3    DYNAMIC     Gi1/0/9
  10    3c52.82aa.0f19    DYNAMIC     Gi1/0/9${a.has('voice') ? '\n  20    00eb.d5a1.b2c3    DYNAMIC     Gi1/0/9' : ''}
Total Mac Addresses for this criterion: ${a.has('voice') ? 3 : 2}`,
            'show vlan brief': `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active
10   OSK-USER                         active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4
                                                Gi1/0/5, Gi1/0/6, Gi1/0/7, Gi1/0/8
                                                Gi1/0/9, Gi1/0/10, Gi1/0/11, Gi1/0/12
20   OSK-VOICE                        active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4
                                                Gi1/0/5, Gi1/0/6, Gi1/0/7, Gi1/0/8
                                                Gi1/0/10, Gi1/0/11, Gi1/0/12
99   OSK-MGMT                         active`,
          },
        },
      },
      fixes: [{ id: 'voice', device: 'SW-OSK-01', any: [P('interface gi1/0/9 / switchport voice vlan 20')] }],
    },
    tasks: [
      { kind: 'multi', title: '事実の整理', q: 'SW-OSK-01 で調べた結果から、<b>正しく言えること</b>をすべて選んでください。',
        options: ['Gi1/0/9 は電話に給電している（PoE は問題ない）', 'Gi1/0/9 の CDP の相手は IP 電話', 'Gi1/0/9 には音声 VLAN が設定されていない', '電話は VLAN 20 で通信している', 'PC は VLAN 10 で通信している'],
        answer: [0, 1, 2, 4], hint: '<code>show power inline Gi1/0/9</code>、<code>show cdp neighbors Gi1/0/9</code>、<code>show interfaces Gi1/0/9 switchport</code> を見ます。',
        explain: 'Oper が on・Power 6.3 W で給電しています。CDP の Capability の P は Phone です。Voice VLAN が none なので、スイッチは電話に音声 VLAN を知らせられず、電話は VLAN 20 に入れません（MAC アドレステーブルで電話の MAC 00eb.d5a1.b2c3 が VLAN 10 にしかいない）。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'SW-OSK-01', where: [/1\/0\/9|gi0?\/?9/i, /voice|音声/i],
        answerText: 'SW-OSK-01 の Gi1/0/9 に音声 VLAN（switchport voice vlan 20）が設定されていない',
        explain: 'Gi1/0/5 は Voice VLAN: 20 ですが、Gi1/0/9 は none です。<code>show vlan brief</code> でも、VLAN 20 のポートの並びに Gi1/0/9 がありません。電話は CDP で音声 VLAN を受け取れないので、データの VLAN 10 で DHCP を求め、音声用のアドレスを取れずに止まります。' },
      { kind: 'fix', title: '修正', q: 'Gi1/0/9 を設計どおりにして保存し、電話が VLAN 20 に入ったことを確かめてください。',
        fixes: ['voice'], verify: { device: 'SW-OSK-01', cmd: /^sh\S* mac\S* add\S*-t\S* int\S* gi\S*1\/0\/9$/i, label: '<code>show mac address-table interface Gi1/0/9</code>' }, save: 'SW-OSK-01',
        explain: '<pre>interface GigabitEthernet1/0/9\n switchport voice vlan 20</pre>電話は CDP で VLAN 20 を受け取り、音声のフレームに VLAN 20 のタグを付けて送ります。MAC アドレステーブルで、電話の MAC が VLAN 20 にも出れば入っています。' },
      { kind: 'choice', title: '再発防止', q: '席替えのたびに同じことが起きないようにするには？',
        options: ['電話をつなぐ可能性のあるポートには、最初から全部 voice vlan 20 を入れておく（パラメータシートの IF の行を揃える）', '電話の不具合として、電話機を交換する', 'Gi1/0/9 を trunk にする', 'PoE を static にする'],
        answer: 0, explain: '利用者の席のポートは、データ VLAN・音声 VLAN・PortFast を同じ設定にそろえておくと、席替えでどのポートに挿しても使えます。パラメータシートの IF の行（Gi1/0/1〜24 など）で範囲ごとに決めておきます。' },
    ],
  };

  // ================================================================ ip-addr: アドレスの種類から、まず何が起きているかを見分ける
  const ipc = (ip, mask, gw, auto) => `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   ${auto ? 'Autoconfiguration IPv4 Address. . ' : 'IPv4 Address. . . . . . . . . . . '}: ${ip}
   Subnet Mask . . . . . . . . . . . : ${mask}
   Default Gateway . . . . . . . . . : ${gw}`;
  const addrLab = {
    id: 'address-kind-triage', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '「つながらない」問い合わせ 3 件を、IP アドレスの種類で切り分ける',
    skills: ['プライベートアドレス', 'APIPA', '共有アドレス（100.64.0.0/10）', '一次切り分け'],
    scenario: `
      <p>朝、ヘルプデスクに「ネットワークにつながらない」という問い合わせが 3 件届きました。社内の端末は DHCP で <code>10.0.0.0/8</code> のアドレスを受け取る設計です。</p>
      <ul><li>PC-11（本社 3 階、有線）: 「何も開けない」</li>
        <li>PC-22（本社 5 階の会議室、有線）: 「社内システムが開けない。インターネットは見られる」</li>
        <li>拠点ルータ BR-RT05（新設の福岡拠点）: 本社から「インターネット側から拠点のカメラ録画装置に入れない」と相談（BR-RT05 の WAN 側は ISP から DHCP でアドレスを受け取る）</li></ul>
      <p>3 台にリモートで入れます。</p>`,
    topology: `
   [PC-11] ── 3F スイッチ ── 本社 LAN（10.0.0.0/8、DHCP）
   [PC-22] ── 5F 会議室の床のジャック
   [BR-RT05] Gi0/0 ── ISP ── インターネット`,
    cli: {
      devices: {
        'PC-11': { type: 'pc', label: 'PC-11', suggest: ['ipconfig'], outputs: { 'ipconfig': ipc('169.254.37.120', '255.255.0.0', '', true) } },
        'PC-22': { type: 'pc', label: 'PC-22', suggest: ['ipconfig'], outputs: { 'ipconfig': ipc('192.168.1.23', '255.255.255.0', '192.168.1.1') } },
        'BR-RT05': {
          suggest: ['show ip interface brief', 'show dhcp lease'],
          outputs: {
            'show ip interface brief': `Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     100.67.12.34    YES DHCP   up                    up
GigabitEthernet0/1     10.55.1.1       YES NVRAM  up                    up`,
            'show dhcp lease': `Temp IP addr: 100.67.12.34  for peer on Interface: GigabitEthernet0/0
Temp  sub net mask: 255.192.0.0
   DHCP Lease server: 100.64.0.1, state: 5 Bound
   DHCP transaction id: 1A2B
   Lease: 86400 secs,  Renewal: 43200 secs,  Rebind: 75600 secs
Temp default-gateway addr: 100.64.0.1`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: 'アドレスの種類', q: '3 台で <code>ipconfig</code> / <code>show ip interface brief</code> を実行し、アドレスの種類を書いてください。<br>種類: <code>APIPA</code> / <code>プライベート</code> / <code>共有アドレス</code> / <code>グローバル</code>',
        rowHead: '機器', cols: [{ key: 'ip', label: 'アドレス', placeholder: '例: 10.0.3.5' }, { key: 'kind', label: '種類', placeholder: 'APIPA / プライベート / 共有アドレス / グローバル' }],
        rows: [{ label: 'PC-11' }, { label: 'PC-22' }, { label: 'BR-RT05 Gi0/0' }],
        check: rows => {
          const ok = [['169.254.37.120', /apipa|リンクローカル/i], ['192.168.1.23', /プライベート|private/i], ['100.67.12.34', /共有|shared|cgn/i]], e = {};
          rows.forEach((r, i) => { if (String(r.ip).trim() !== ok[i][0] || !ok[i][1].test(r.kind)) e[i] = ['DHCP で取れなかったときに Windows が自分で付けるアドレスの範囲', '192.168.0.0/16 は RFC 1918 の範囲', '100.64.0.0/10 は RFC 6598 の範囲'][i]; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'PC-11 169.254.37.120 APIPA / PC-22 192.168.1.23 プライベート / BR-RT05 100.67.12.34 共有アドレス',
        explain: '169.254.0.0/16 は DHCP でアドレスが取れなかったときの自動設定（RFC 3927）。192.168.0.0/16 は RFC 1918 のプライベートアドレスですが、社内の設計（10.0.0.0/8）の外です。100.64.0.0/10 は ISP が CGN の内側で使う共有アドレス（RFC 6598）で、インターネットからは直接届きません。' },
      { kind: 'choice', title: 'PC-22 の見立て', q: 'PC-22 について、まず疑うこととして最も適切なものは？',
        options: ['社内の DHCP サーバが 192.168.1.0/24 を配っている', '会議室の床のジャックの先に、持ち込みの無線ルータなど社外の機器がつながっていて、その機器の DHCP からアドレスを受け取っている', 'PC-22 の NIC の故障', 'DNS サーバの停止'],
        answer: 1, explain: '社内の設計にない 192.168.1.0/24 を受け取り、GW 192.168.1.1 経由でインターネットだけ見られるので、家庭用ルータのような機器が DHCP を配っている可能性が高いです。床のジャックの先の機器と、スイッチのそのポートの MAC アドレステーブル（複数の MAC が見えるか）を確かめます。' },
      { kind: 'choice', title: 'BR-RT05 の見立て', q: 'BR-RT05 の WAN のアドレスから言えることとして正しいものは？',
        options: ['グローバルアドレスなので、ポートフォワードの設定をすればインターネットから届く', '共有アドレス（CGN の内側）なので、インターネットから BR-RT05 宛てに通信を始められない。固定のグローバルアドレスのサービスか、VPN で本社から入る方法を検討する', 'APIPA なので ISP の DHCP が失敗している', 'プライベートアドレスなので社内の設定ミス'],
        answer: 1, explain: '100.64.0.0/10 は ISP の CGN の内側で使うアドレスで、外からの通信は ISP の NAT で止まります。インターネットから入る必要があるなら、固定 IP のサービスを契約するか、本社からの VPN 経由にします（この判断は Lv2 以上の担当者に上げます）。' },
    ],
  };

  // ================================================================ ts-host: 1 台だけ DNS サーバを手で設定していた
  const allIpc = dns => `
Windows IP Configuration

   Host Name . . . . . . . . . . . . : PC-HR03
   Primary Dns Suffix  . . . . . . . : corp.example.jp

Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : corp.example.jp
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 10.0.3.57(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.0.3.1
   DHCP Server . . . . . . . . . . . : 10.0.0.10
   DNS Servers . . . . . . . . . . . : ${dns}`;
  const nsOk = srv => `Server:  ${srv === '10.0.0.53' ? 'dns01.corp.example.jp' : srv}
Address:  ${srv}

Name:    kintai.corp.example.jp
Address:  10.0.20.15`;
  const dnsLab = {
    id: 'pc-static-dns', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '社内システムを名前で開けない PC が 1 台だけある',
    skills: ['ipconfig /all', 'nslookup', '端末側の確認', 'DNS サーバの設定'],
    scenario: `
      <p>人事部の PC-HR03 から「勤怠システム（<code>http://kintai.corp.example.jp</code>）が開けない」と連絡がありました。同じ部屋のほかの PC は使えています。</p>
      <p>電話で聞くと、アドレス欄に <code>http://10.0.20.15</code> と入れると開けるそうです。社内の DNS サーバは <code>10.0.0.53</code> と <code>10.0.0.54</code> で、DHCP（<code>10.0.0.10</code>）がアドレスと一緒に配っています。</p>
      <p>PC-HR03 にリモートで入れます。</p>`,
    topology: `
   [PC-HR03 10.0.3.57] ── 本社 LAN ── [DNS 10.0.0.53 / 10.0.0.54]
                                    └─ [勤怠システム kintai.corp.example.jp 10.0.20.15]`,
    cli: {
      devices: {
        'PC-HR03': {
          type: 'pc', label: 'PC-HR03',
          suggest: ['ipconfig /all', 'ping 10.0.20.15', 'ping kintai.corp.example.jp', 'nslookup kintai.corp.example.jp', 'nslookup kintai.corp.example.jp 10.0.0.53'],
          outputs: {
            'ipconfig /all': { _: allIpc('8.8.8.8'), dns: allIpc('10.0.0.53\n                                       10.0.0.54') },
            'ping 10.0.20.15': ping('10.0.20.15', 126),
            'ping kintai.corp.example.jp': { _: 'Ping request could not find host kintai.corp.example.jp. Please check the name and try again.', dns: `
Pinging kintai.corp.example.jp [10.0.20.15] with 32 bytes of data:
Reply from 10.0.20.15: bytes=32 time=1ms TTL=126
Reply from 10.0.20.15: bytes=32 time=1ms TTL=126
Reply from 10.0.20.15: bytes=32 time=1ms TTL=126
Reply from 10.0.20.15: bytes=32 time=1ms TTL=126

Ping statistics for 10.0.20.15:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),` },
            'nslookup kintai.corp.example.jp': { _: `Server:  dns.google
Address:  8.8.8.8

*** dns.google can't find kintai.corp.example.jp: Non-existent domain`, dns: nsOk('10.0.0.53') },
            'nslookup kintai.corp.example.jp 10.0.0.53': nsOk('10.0.0.53'),
          },
          fallback: (s, t) => /^netsh /.test(t) ? (/^netsh (interface|int) (ipv4|ip) set (dnsservers|dns) .*source=dhcp$/.test(t) ? '' : (/set (dnsservers|dns)/.test(t) ? '（※ この設定では社内の名前を引けません。DHCP から受け取る設定に戻してください）' : null)) : null,
        },
      },
      fixes: [{ id: 'dns', device: 'PC-HR03', any: [/^netsh (interface|int) (ipv4|ip) set (dnsservers|dns) .*source=dhcp$/] }],
    },
    tasks: [
      { kind: 'multi', title: '事実の整理', q: 'PC-HR03 で調べた結果から、<b>正しく言えること</b>をすべて選んでください。',
        options: ['勤怠システムまで IP では届いている', 'PC-HR03 が問い合わせている DNS サーバは 8.8.8.8', '社内の DNS サーバ 10.0.0.53 は kintai.corp.example.jp の答えを返す', '勤怠システムのサーバが止まっている', 'PC-HR03 のアドレスは DHCP で受け取っている'],
        answer: [0, 1, 2, 4], hint: '<code>ipconfig /all</code>、<code>ping 10.0.20.15</code>、<code>nslookup kintai.corp.example.jp</code>、<code>nslookup kintai.corp.example.jp 10.0.0.53</code> を見ます。',
        explain: 'IP で ping が返るので、経路とサーバは動いています。nslookup の Server 行は、PC が問い合わせた DNS サーバです。8.8.8.8 は社外の DNS で、社内の名前 corp.example.jp を知らないので Non-existent domain を返します。サーバを指定した nslookup で、社内の DNS は正しく答えることが分かります。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'PC-HR03', where: [/dns/i, /8\.8\.8\.8|手|固定|static|社外/i],
        answerText: 'PC-HR03 の DNS サーバが手で 8.8.8.8 に設定されている（アドレスは DHCP、DNS だけ固定）',
        explain: 'Windows はアドレスを DHCP で受け取りながら、DNS サーバだけ手で指定できます。その場合、DHCP が配る 10.0.0.53 / 10.0.0.54 は使われません。DHCP Enabled が Yes でも、DNS Servers の行を必ず見ます。' },
      { kind: 'fix', title: '修正', q: 'DNS サーバを DHCP から受け取る設定に戻し、名前で引けることを確かめてください。<br><span class="small">Windows では <code>netsh interface ipv4 set dnsservers name="Ethernet" source=dhcp</code> で戻せます。</span>',
        fixes: ['dns'], verify: { device: 'PC-HR03', cmd: /^(nslookup|ping) kintai\.corp\.example\.jp$/, label: 'PC-HR03 で <code>nslookup kintai.corp.example.jp</code>' },
        explain: '戻したあと <code>ipconfig /all</code> の DNS Servers が 10.0.0.53 / 10.0.0.54 になります。キャッシュに古い失敗が残っているときは <code>ipconfig /flushdns</code> で消します。' },
    ],
  };

  // ================================================================ rt-svi: VLAN を作らずに SVI だけ作った
  const sviBrief = up => `Interface              IP-Address      OK? Method Status                Protocol
Vlan1                  unassigned      YES NVRAM  administratively down down
Vlan10                 10.1.10.1       YES NVRAM  up                    up
Vlan20                 10.1.20.1       YES NVRAM  up                    up
Vlan30                 10.1.30.1       YES manual ${up ? 'up                    up  ' : 'down                  down'}
GigabitEthernet1/0/1   unassigned      YES unset  up                    up`;
  const sviLab = {
    id: 'svi-vlan-not-created', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: '新しく作った VLAN 30 の端末が、ゲートウェイにも届かない',
    skills: ['SVI', 'show ip interface brief', 'VLAN の作成', 'SVI が up になる条件'],
    scenario: `
      <p>本社 4 階に新しい部署が入り、VLAN 30（<code>10.1.30.0/24</code>、GW <code>10.1.30.1</code>）を追加しました。作業者は L3SW1 に <code>interface Vlan30</code> の IP と、ポート Gi1/0/21〜24 の <code>switchport access vlan 30</code> を設定したと報告しています。</p>
      <p>ところが、Gi1/0/21 につないだ PC-30 から GW にも ping が届きません。L3SW1 と PC-30 にログインできます。</p>`,
    topology: `
   [PC-30 10.1.30.21] ── Gi1/0/21 [L3SW1] Vlan10 10.1.10.1 / Vlan20 10.1.20.1 / Vlan30 10.1.30.1（新設）`,
    cli: {
      devices: {
        'L3SW1': {
          suggest: ['show ip interface brief', 'show vlan brief', 'show interfaces Gi1/0/21 switchport', 'show running-config interface Vlan30'],
          outputs: {
            'show ip interface brief': a => sviBrief(a.has('vlan')),
            'show vlan brief': a => `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi1/0/25, Gi1/0/26
10   HQ-USER                          active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4
20   HQ-PRINT                         active    Gi1/0/11, Gi1/0/12${a.has('vlan') ? '\n30   VLAN0030                         active    Gi1/0/21, Gi1/0/22, Gi1/0/23, Gi1/0/24' : ''}`,
            'show interfaces Gi1/0/21 switchport': a => `Name: Gi1/0/21
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 30 ${a.has('vlan') ? '(VLAN0030)' : '(Inactive)'}`,
            'show running-config interface Vlan30': `Building configuration...

Current configuration : 62 bytes
!
interface Vlan30
 ip address 10.1.30.1 255.255.255.0
end`,
          },
        },
        'PC-30': {
          type: 'pc', label: 'PC-30',
          suggest: ['ipconfig', 'ping 10.1.30.1'],
          outputs: {
            'ipconfig': `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . :
   IPv4 Address. . . . . . . . . . . : 10.1.30.21
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.1.30.1`,
            'ping 10.1.30.1': { _: unreach('10.1.30.1', '10.1.30.21'), vlan: ping('10.1.30.1', 255) },
          },
        },
      },
      fixes: [{ id: 'vlan', device: 'L3SW1', any: [P('vlan 30')] }],
    },
    tasks: [
      { kind: 'input', title: 'SVI の状態', q: 'L3SW1 で <code>show ip interface brief</code> を実行し、Vlan30 の Status と Protocol を「Status / Protocol」の形で書いてください。',
        placeholder: '例: up / up', accept: [/^down\s*\/\s*down$/i], answerText: 'down / down',
        explain: 'Vlan30 は IP が設定されていますが down / down です。administratively down（shutdown されている）ではありません。' },
      { kind: 'choice', title: 'SVI が up になる条件', q: 'Catalyst の SVI（interface Vlan30）が up / up になる条件として正しいものは？',
        options: ['IP アドレスを設定すれば必ず up になる', 'その VLAN が VLAN データベースにあり、その VLAN に属する up のポート（アクセスポートか、その VLAN を通すトランク）が 1 つ以上ある', 'ルーティングプロトコルで隣接ができている', 'PC から ping が届いている'],
        answer: 1, explain: 'SVI は、VLAN が存在し、その VLAN で STP の forwarding 状態の up のポートが 1 つ以上あるときに up になります（インターフェイス設定ガイド）。IP の設定だけでは up になりません。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'L3SW1', where: [/vlan ?30/i, /作|ない|無|存在|database|データベース|inactive/i],
        answerText: 'L3SW1 に VLAN 30 が作られていない（show vlan brief に 30 がなく、Gi1/0/21 は Access Mode VLAN: 30 (Inactive)）',
        explain: '<code>switchport access vlan 30</code> を入れても、VLAN 30 そのものがないとポートは Inactive のままです。ポートが VLAN 30 で使えないので、SVI も up になる条件を満たしません。' },
      { kind: 'fix', title: '修正', q: 'L3SW1 に VLAN 30 を作って保存し、PC-30 から GW に届くことを確かめてください。',
        fixes: ['vlan'], verify: { device: 'PC-30', cmd: /^ping 10\.1\.30\.1$/, label: 'PC-30 で <code>ping 10.1.30.1</code>' }, save: 'L3SW1',
        explain: '<pre>vlan 30\n name HQ-4F-USER</pre>（名前はパラメータシートに合わせます）。VLAN を作ると Gi1/0/21 が VLAN 30 で使えるようになり、Vlan30 が up / up になります。<code>show ip interface brief</code> で確かめます。' },
    ],
  };

  // ================================================================ base-l4: ping は通るのに 443 に接続できない（サーバ側と FW）
  const tnc = (ip) => `WARNING: TCP connect to (${ip} : 443) failed


ComputerName           : ${ip}
RemoteAddress          : ${ip}
RemotePort             : 443
InterfaceAlias         : Ethernet
SourceAddress          : 192.168.10.25
PingSucceeded          : True
PingReplyDetails (RTT) : 1 ms
TcpTestSucceeded       : False`;
  const ssOut = extra => `State   Recv-Q  Send-Q   Local Address:Port    Peer Address:Port  Process
LISTEN  0       128            0.0.0.0:22           0.0.0.0:*${extra}`;
  const l4Lab = {
    id: 'tcp-port-two-servers', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: 'ping は通るのに、2 台の Web サーバの画面が開かない',
    skills: ['TCP とポート番号', 'Test-NetConnection', '待ち受けの確認', 'FW のログ'],
    scenario: `
      <p>総務部の PC-25 から「社内ポータル（<code>https://10.0.10.21</code>）と経費精算（<code>https://10.0.10.22</code>）がどちらも開けない」と連絡がありました。どちらも HTTPS（TCP 443）です。</p>
      <p>サーバ室の前には FW01 があります。PC-25、WEB-A（10.0.10.21）、WEB-B（10.0.10.22）、FW01 にログインして状態を見られます（設定の変更はサーバ担当・FW 担当が行います）。</p>`,
    topology: `
   [PC-25 192.168.10.25] ── 本社 LAN ── [FW01] ── サーバセグメント 10.0.10.0/24 ── [WEB-A 10.0.10.21] [WEB-B 10.0.10.22]`,
    cli: {
      devices: {
        'PC-25': {
          type: 'pc', label: 'PC-25', prompt: 'PS C:\\Users\\user',
          suggest: ['ping 10.0.10.21', 'ping 10.0.10.22', 'Test-NetConnection 10.0.10.21 -Port 443', 'Test-NetConnection 10.0.10.22 -Port 443'],
          outputs: {
            'ping 10.0.10.21': ping('10.0.10.21', 63),
            'ping 10.0.10.22': ping('10.0.10.22', 63),
            'Test-NetConnection 10.0.10.21 -Port 443': tnc('10.0.10.21'),
            'Test-NetConnection 10.0.10.22 -Port 443': tnc('10.0.10.22'),
          },
        },
        'WEB-A': { type: 'linux', prompt: 'admin@web-a:~', label: 'WEB-A', suggest: ['ss -lnt'], outputs: { 'ss -lnt': ssOut('') } },
        'WEB-B': { type: 'linux', prompt: 'admin@web-b:~', label: 'WEB-B', suggest: ['ss -lnt'], outputs: { 'ss -lnt': ssOut('\nLISTEN  0       511            0.0.0.0:443          0.0.0.0:*') } },
        'FW01': {
          suggest: ['show logging | include 10.0.10.2'],
          outputs: {
            'show logging | include 10.0.10.2': `Dec 21 2026 09:12:03: %ASA-4-106023: Deny tcp src inside:192.168.10.25/50514 dst dmz:10.0.10.22/443 by access-group "inside_in" [0x0, 0x0]
Dec 21 2026 09:12:06: %ASA-4-106023: Deny tcp src inside:192.168.10.25/50514 dst dmz:10.0.10.22/443 by access-group "inside_in" [0x0, 0x0]
Dec 21 2026 09:12:12: %ASA-4-106023: Deny tcp src inside:192.168.10.25/50514 dst dmz:10.0.10.22/443 by access-group "inside_in" [0x0, 0x0]`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'choice', title: 'ping と TCP の結果', q: 'PC-25 で <code>Test-NetConnection 10.0.10.21 -Port 443</code> を実行してください。PingSucceeded が True、TcpTestSucceeded が False のとき、言えることは？',
        options: ['サーバまで IP では届いているが、TCP 443 の接続はできていない', 'サーバが停止している', 'PC-25 の GW が誤っている', 'DNS の名前解決に失敗している'],
        answer: 0, explain: 'ping（ICMP）は IP の到達性を確かめるだけで、アプリケーションのポートに接続できるかは分かりません。TcpTestSucceeded は TCP の 3 ウェイハンドシェイクが完了したかです。アドレスで指定しているので、DNS は関係ありません。' },
      { kind: 'table', title: 'どこで止まっているか', q: 'WEB-A・WEB-B で <code>ss -lnt</code>、FW01 で <code>show logging | include 10.0.10.2</code> を実行し、表を埋めてください。<br>待ち受け: <code>あり</code> / <code>なし</code>、止めている所: <code>サーバ</code> / <code>FW</code>',
        rowHead: 'サーバ', cols: [{ key: 'lis', label: '443 で待ち受け', placeholder: 'あり / なし' }, { key: 'where', label: '止めている所', placeholder: 'サーバ / FW' }],
        rows: [{ label: 'WEB-A 10.0.10.21' }, { label: 'WEB-B 10.0.10.22' }],
        check: rows => {
          const n = v => String(v).replace(/\s/g, ''), e = {};
          if (n(rows[0].lis) !== 'なし' || !/サーバ/.test(rows[0].where)) e[0] = 'WEB-A の ss -lnt の Local Address:Port に :443 があるか';
          if (n(rows[1].lis) !== 'あり' || !/FW|ファイア/i.test(rows[1].where)) e[1] = 'WEB-B は待ち受けている。FW01 のログの Deny の宛先を見る';
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: 'WEB-A: 待ち受けなし・サーバ / WEB-B: 待ち受けあり・FW',
        explain: 'WEB-A は 22 番しか LISTEN していないので、Web のサービスが止まっています（TCP の SYN には RST が返り、すぐに失敗します）。WEB-B は 443 を LISTEN していますが、FW01 が inside_in の ACL で 443 宛てを Deny しています（SYN に応答がなく、PC は再送して時間切れになります）。' },
      { kind: 'choice', title: '連絡先', q: '一次対応として、それぞれ誰に何を伝えますか？',
        options: ['どちらも FW 担当に「443 を許可してほしい」と依頼する', 'WEB-A はサーバ担当に「443 で待ち受けていない（ss -lnt に :443 がない）」、WEB-B は FW 担当に「FW01 の inside_in で 192.168.10.25 → 10.0.10.22:443 が Deny されている（ログを添付）」と伝える', 'どちらもサーバ担当にサーバの再起動を依頼する', 'PC-25 の再起動を案内する'],
        answer: 1, explain: '止まっている場所が違うので、連絡先も違います。確かめたコマンドと出力（ss の結果、FW のログの時刻と送信元・宛先・ポート）を添えると、受け取った担当者がすぐに動けます。' },
    ],
  };

  // ================================================================ base-icmp: スタティックルートの誤りで 2 台の間をループする
  const loopTr = `
Tracing route to 10.0.80.15 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  192.168.10.1
  2     8 ms     8 ms     8 ms  172.16.0.2
  3     9 ms     9 ms     9 ms  172.16.0.1
  4    17 ms    17 ms    17 ms  172.16.0.2
  5    17 ms    18 ms    17 ms  172.16.0.1
  6    25 ms    25 ms    26 ms  172.16.0.2
  7    26 ms    25 ms    25 ms  172.16.0.1
  8    33 ms    34 ms    33 ms  172.16.0.2
（Ctrl+C で中断）`;
  const icmpLab = {
    id: 'traceroute-loop-report', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: '本社の新しいサーバに届かず、tracert に同じアドレスが交互に出る',
    skills: ['tracert', 'TTL と Time Exceeded', 'ping のメッセージ', '経路の読み方'],
    scenario: `
      <p>本社に新しいサーバセグメント <code>10.0.80.0/24</code> を作り、サーバ SV-80（<code>10.0.80.15</code>）を置きました。大阪拠点の PC-OSK から SV-80 に接続できないと連絡がありました。既存のサーバ（<code>10.0.20.10</code>）には接続できます。</p>
      <p>PC-OSK、拠点ルータ BR-R1、本社ルータ HQ-R1 にログインして状態を見られます（経路の変更は本社のネットワーク担当が行います）。</p>`,
    topology: `
   [PC-OSK 192.168.10.25] ── 192.168.10.1 [BR-R1] 172.16.0.1 ── WAN ── 172.16.0.2 [HQ-R1] 10.0.1.1 ── 10.0.1.2 [CORE] ── 10.0.20.0/24・10.0.80.0/24（新設）`,
    cli: {
      devices: {
        'PC-OSK': {
          type: 'pc', label: 'PC-OSK',
          suggest: ['tracert -d 10.0.80.15', 'ping 10.0.80.15', 'tracert -d 10.0.20.10'],
          outputs: {
            'tracert -d 10.0.80.15': loopTr,
            'ping 10.0.80.15': `
Pinging 10.0.80.15 with 32 bytes of data:
Reply from 172.16.0.2: TTL expired in transit.
Reply from 172.16.0.2: TTL expired in transit.
Reply from 172.16.0.2: TTL expired in transit.
Reply from 172.16.0.2: TTL expired in transit.

Ping statistics for 10.0.80.15:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`,
            'tracert -d 10.0.20.10': `
Tracing route to 10.0.20.10 over a maximum of 30 hops

  1    <1 ms    <1 ms    <1 ms  192.168.10.1
  2     8 ms     8 ms     8 ms  172.16.0.2
  3     9 ms     9 ms     9 ms  10.0.1.2
  4     9 ms     9 ms     9 ms  10.0.20.10

Trace complete.`,
          },
        },
        'BR-R1': {
          suggest: ['show ip route 10.0.80.15', 'show ip route static'],
          outputs: {
            'show ip route 10.0.80.15': `Routing entry for 0.0.0.0 0.0.0.0, supernet
  Known via "static", distance 1, metric 0, candidate default path
  Routing Descriptor Blocks:
  * 172.16.0.2
      Route metric is 0, traffic share count is 1`,
            'show ip route static': `S*    0.0.0.0/0 [1/0] via 172.16.0.2`,
          },
        },
        'HQ-R1': {
          suggest: ['show ip route 10.0.80.15', 'show ip route static', 'show ip route 10.0.20.10'],
          outputs: {
            'show ip route 10.0.80.15': `Routing entry for 10.0.80.0/24
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 172.16.0.1
      Route metric is 0, traffic share count is 1`,
            'show ip route 10.0.20.10': `Routing entry for 10.0.20.0/24
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 10.0.1.2
      Route metric is 0, traffic share count is 1`,
            'show ip route static': `S     10.0.20.0/24 [1/0] via 10.0.1.2
S     10.0.80.0/24 [1/0] via 172.16.0.1
S     192.168.10.0/24 [1/0] via 172.16.0.1`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'input', title: '繰り返すアドレス', q: 'PC-OSK で <code>tracert -d 10.0.80.15</code> を実行してください。3 段目以降に交互に出る 2 つのアドレスを、小さい順に「,」で区切って書いてください。',
        placeholder: '例: 10.0.0.1, 10.0.0.2', accept: [/^172\.16\.0\.1\s*[,、]\s*172\.16\.0\.2$/], answerText: '172.16.0.1, 172.16.0.2',
        explain: 'tracert は TTL を 1 から増やして送り、TTL が 0 になったルータが返す Time Exceeded の送信元を並べます。BR-R1（172.16.0.1）と HQ-R1（172.16.0.2）が交互に出るのは、パケットがこの 2 台の間を行き来しているということです。' },
      { kind: 'choice', title: 'ping の結果', q: '<code>ping 10.0.80.15</code> の結果は「Reply from 172.16.0.2: TTL expired in transit.」でした。正しい説明は？',
        options: ['SV-80 が応答している', 'パケットが 2 台の間を行き来するうちに TTL が 0 になり、そのとき受け取った HQ-R1 が Time Exceeded を返した', 'HQ-R1 が SV-80 への経路を持たないので宛先到達不能を返した', 'FW が ICMP を止めている'],
        answer: 1, explain: 'ループしてもパケットは永久に回らず、ルータを通るたびに TTL が 1 減って 0 になったところで破棄されます（Windows の ping の TTL の初期値は 128）。破棄したルータが ICMP Time Exceeded を返します。経路がない場合は「Destination net unreachable」になります。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'HQ-R1', where: [/10\.0\.80/, /172\.16\.0\.1|拠点|BR-R1|戻/i],
        answerText: 'HQ-R1 の 10.0.80.0/24 のスタティックルートのネクストホップが 172.16.0.1（拠点の BR-R1）になっている（本来は 10.0.1.2 の CORE）',
        explain: 'BR-R1 はデフォルトルートで HQ-R1 に送り、HQ-R1 は 10.0.80.0/24 を BR-R1 へ送り返します。既存の 10.0.20.0/24 はネクストホップが 10.0.1.2 なので届きます。同じ表の 192.168.10.0/24（拠点 LAN）の行を写して作った誤りと見られます。' },
      { kind: 'choice', title: '報告', q: '本社のネットワーク担当に送る報告として最も適切なものは？',
        options: ['「大阪拠点から新サーバに届きません。調べてください」', '「HQ-R1 の ip route 10.0.80.0 255.255.255.0 のネクストホップが 172.16.0.1 で、BR-R1 との間でループしています。tracert で 172.16.0.1 と 172.16.0.2 が交互に出ます（出力を添付）。ネクストホップは 10.0.1.2 が正しいと考えます」', '「WAN 回線が不安定です」', '「SV-80 が ICMP に応答しません」'],
        answer: 1, explain: '確かめた事実（tracert の交互の表示、両ルータの show ip route）と、原因と考える設定、正しいと考える値を分けて書きます。変更は担当者がパラメータシートと照らして行います。' },
    ],
  };

  // ================================================================ design-param: パラメータシートと実機の照合
  const prmLab = {
    id: 'param-sheet-verify', stage: 1, level: 1, type: 'ops', time: '20分',
    title: '構築後のスイッチを、パラメータシートと照合する',
    skills: ['パラメータシート', '設定照合', 'show interfaces trunk', '報告'],
    scenario: `
      <p>構築業者が大阪拠点のスイッチ SW-OSK-01 の設定を終えました。あなたは引き渡しの前に、パラメータシートと実機の設定を照合します。食い違いがあれば、自分では直さずに、どの項目がどう違うかを報告します。</p>
      <table class="t"><tr><th>シート</th><th>項目</th><th>値</th></tr>
        <tr><td>管理</td><td>ホスト名</td><td>SW-OSK-01</td></tr>
        <tr><td>管理</td><td>管理 IP / マスク</td><td>10.50.0.11 / 255.255.255.0（Vlan99）</td></tr>
        <tr><td>VLAN</td><td>VLAN ID / 名前</td><td>10 / OSK-USER、20 / OSK-VOICE、99 / OSK-MGMT</td></tr>
        <tr><td>IF</td><td>Gi1/0/1〜24</td><td>access、VLAN 10、音声 VLAN 20</td></tr>
        <tr><td>IF</td><td>Gi1/0/48</td><td>trunk、許可 VLAN 10,20,99、ネイティブ VLAN 999、接続先 DS1 Gi1/0/12</td></tr></table>
      <p>SW-OSK-01 にログインできます。</p>`,
    topology: `
   [DS1] Gi1/0/12 ── Gi1/0/48 [SW-OSK-01] Gi1/0/1〜24 ── 利用者の席（PC・IP 電話）`,
    cli: {
      devices: {
        'SW-OSK-01': {
          suggest: ['show running-config | include hostname', 'show running-config interface Vlan99', 'show vlan brief', 'show interfaces Gi1/0/7 switchport', 'show interfaces trunk'],
          outputs: {
            'show running-config | include hostname': 'hostname SW-OSK-01',
            'show running-config interface Vlan99': `Building configuration...

Current configuration : 63 bytes
!
interface Vlan99
 ip address 10.50.0.11 255.255.255.0
end`,
            'show vlan brief': `VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Gi1/0/25, Gi1/0/26
10   OSK-USER                         active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4
                                                Gi1/0/5, Gi1/0/6, Gi1/0/8, Gi1/0/9
20   OSK-VOICE                        active    Gi1/0/1, Gi1/0/2, Gi1/0/3, Gi1/0/4
                                                Gi1/0/5, Gi1/0/6, Gi1/0/7, Gi1/0/8
                                                Gi1/0/9
99   OSK-MGMT                         active
999  NATIVE-UNUSED                    active`,
            'show interfaces Gi1/0/7 switchport': `Name: Gi1/0/7
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 20 (OSK-VOICE)
Voice VLAN: none`,
            'show interfaces Gi1/0/5 switchport': `Name: Gi1/0/5
Switchport: Enabled
Administrative Mode: static access
Operational Mode: static access
Access Mode VLAN: 10 (OSK-USER)
Voice VLAN: 20 (OSK-VOICE)`,
            'show interfaces trunk': `
Port        Mode             Encapsulation  Status        Native vlan
Gi1/0/48    on               802.1q         trunking      999

Port        Vlans allowed on trunk
Gi1/0/48    10,20

Port        Vlans allowed and active in management domain
Gi1/0/48    10,20

Port        Vlans in spanning tree forwarding state and not pruned
Gi1/0/48    10,20`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: '照合', q: 'シートの項目ごとに、実機と <code>一致</code> か <code>不一致</code> かを書いてください（Gi1/0/1〜24 は代表として Gi1/0/5 と Gi1/0/7 を見ます）。',
        rowHead: 'シートの項目', cols: [{ key: 'r', label: '照合の結果', placeholder: '一致 / 不一致' }],
        rows: [{ label: 'ホスト名' }, { label: '管理 IP / マスク（Vlan99）' }, { label: 'VLAN ID / 名前（10・20・99）' }, { label: 'Gi1/0/5' }, { label: 'Gi1/0/7' }, { label: 'Gi1/0/48 の許可 VLAN' }],
        check: rows => {
          const ok = ['一致', '一致', '一致', '一致', '不一致', '不一致'], e = {};
          rows.forEach((r, i) => { if (String(r.r).replace(/\s/g, '') !== ok[i]) e[i] = ['show running-config | include hostname', 'show running-config interface Vlan99', 'show vlan brief の VLAN と Name の列', 'show interfaces Gi1/0/5 switchport', 'show interfaces Gi1/0/7 switchport の Access Mode VLAN と Voice VLAN', 'show interfaces trunk の Vlans allowed on trunk'][i] + ' を見る'; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '不一致は 2 つ: Gi1/0/7（access VLAN 20・音声 VLAN なし。シートは VLAN 10・voice 20）、Gi1/0/48 の許可 VLAN（10,20。シートは 10,20,99）',
        explain: 'Gi1/0/7 は Access Mode VLAN が 20（音声 VLAN の番号）で、Voice VLAN が none です。データと音声の番号を取り違えて入力したと見られます。Gi1/0/48 は Vlans allowed on trunk が 10,20 で、管理 VLAN 99 がありません。このままでは本社から管理 IP（Vlan99）に届きません。' },
      { kind: 'choice', title: '報告', q: '食い違いの報告として最も適切なものは？',
        options: ['自分で Gi1/0/7 と Gi1/0/48 を直してから「照合 OK」と報告する', '「Gi1/0/7: シート VLAN 10・voice 20、実機 VLAN 20・voice なし」「Gi1/0/48 許可 VLAN: シート 10,20,99、実機 10,20」と、項目・シートの値・実機の値を並べ、show の出力を添えて構築業者と依頼元に報告する', '「設定に誤りがあります」とだけ伝える', 'シートを実機に合わせて書き換える'],
        answer: 1, explain: '照合の担当は食い違いを見つけて報告し、直すのは設定の担当です（どちらが正しいかの判断も含む）。項目ごとにシートと実機の値を並べると、受け取った人が直す内容をすぐに決められます。' },
      { kind: 'input', title: '直ったことの確かめ方', q: '構築業者が直したと連絡してきました。Gi1/0/48 の許可 VLAN を確かめるために SW-OSK-01 で使うコマンドは？',
        placeholder: '例: show ...', accept: [/^sh\S*\s+int\S*\s+trunk$/i, /^sh\S*\s+int\S*\s+gi\S*1\/0\/48\s+trunk$/i], answerText: 'show interfaces trunk',
        explain: 'Vlans allowed on trunk の行に 99 が入ったことを見ます。対向の DS1 Gi1/0/12 でも同じ行を見て、両端がそろったことを確かめます（リンクの両端で対になる値）。' },
    ],
  };

  NW.addLabs([cliLab, cdpLab, maskLab, voiceLab, addrLab, dnsLab, sviLab, l4Lab, icmpLab, prmLab]);
})();
