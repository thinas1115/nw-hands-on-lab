(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- STP 設計
  const stpDesign = {
    id: 'stp-root-design', stage: 2, level: 2, type: 'design', time: '25分',
    title: 'コア2台構成の STP 設計',
    skills: ['STP', 'Rapid PVST+', 'ルートブリッジ', 'PortFast/BPDU Guard'],
    scenario: `
      <p>本社フロアの L2 を更改します。コア2台（CORE-SW01/02、L3）とフロアのアクセススイッチ3台を、各アクセスから両コアへアップリンクする構成です。
      VLAN は 10（業務）と 20（開発）。FHRP（HSRP）のアクティブは <b>VLAN10 = CORE-SW01、VLAN20 = CORE-SW02</b> で負荷分散する方針です。</p>
      <p>STP モードは Rapid PVST+。全スイッチ既定値（プライオリティ 32768）のまま導入すると問題が起きることが分かっています。設計値を決めてください。</p>`,
    topology: `
          [CORE-SW01]════════[CORE-SW02]
           │   │   │    (Po1)   │   │   │
           │   │   └──────┐ ┌───┘   │   │
           │   └────────┐ │ │ ┌─────┘   │
       [ACC-SW01]     [ACC-SW02]     [ACC-SW03]
        (各アクセスは両コアへ 1G アップリンク)

  ブリッジMAC: CORE-SW01 = 7c0e.ce21.a000   CORE-SW02 = 7c0e.ce21.b000
               ACC-SW01  = 0019.e7a0.1100  (古い機種を流用)  ACC-SW02/03 = 70db.98xx.xxxx`,
    tasks: [
      { kind: 'choice', title: '既定値のままのリスク', q: '全スイッチのプライオリティが既定値のままの場合、VLAN 10 のルートブリッジはどれになりますか？',
        options: ['CORE-SW01', 'CORE-SW02', 'ACC-SW01', 'ルートは選出されない'],
        answer: 2, explain: 'ブリッジID = プライオリティ(+VLAN ID) + MAC。プライオリティが同じなら <b>MAC が最も小さい</b>機器がルートになります。古い機器ほど MAC が小さいことが多く、アクセスがルートになって全トラフィックがアクセス経由で迂回する事故が起きます。' },
      { kind: 'input', title: 'ルートの設計値', q: 'HSRP のアクティブとルートブリッジを一致させます。<b>CORE-SW01</b> に投入するコマンドを1行で書いてください（VLAN 10 をプライマリルート、VLAN 20 をセカンダリルートにする 2 行のうち、<b>VLAN 10 の行</b>）。プライオリティ値を直接指定する書き方で。',
        placeholder: 'spanning-tree vlan ...',
        check: v => {
          const m = v.toLowerCase().replace(/\s+/g, ' ').match(/^spanning-tree vlan 10 priority (\d+)$/);
          if (!m) return '書式: spanning-tree vlan <VLAN> priority <値>';
          const p = +m[1];
          if (p % 4096) return 'プライオリティは 4096 の倍数でしか設定できません。';
          if (p >= 32768) return '既定値(32768)以上ではルートになれません。';
          if (p > 8192) return '動作はしますが、プライマリ/セカンダリの値の差を明確にするため 4096 や 8192 など小さい値が一般的です。もう少し小さく。';
          return true;
        },
        answerText: 'spanning-tree vlan 10 priority 4096（VLAN 20 は priority 8192。CORE-SW02 はその逆）',
        explain: '<pre>CORE-SW01: spanning-tree vlan 10 priority 4096\n           spanning-tree vlan 20 priority 8192\nCORE-SW02: spanning-tree vlan 10 priority 8192\n           spanning-tree vlan 20 priority 4096</pre><code>root primary</code> マクロは「投入時点の値より小さくする」だけで、後から低い値の機器が入ると負けるため、値の明示が推奨されます。' },
      { kind: 'choice', title: 'ブロッキングポートの予測', q: '上記の設計で、VLAN 10 において <b>ACC-SW02</b> の 2 本のアップリンクのうちブロッキング（代替ポート）になるのはどちら？（リンクはすべて 1G）',
        options: ['CORE-SW01 へのアップリンク', 'CORE-SW02 へのアップリンク', '両方フォワーディング', '両方ブロッキング'],
        answer: 1, explain: 'VLAN 10 のルートは CORE-SW01。ACC-SW02 からルートへのコストは「直結 = 4」「CORE-SW02 経由 = 4+3(Po)」なので、CORE-SW01 向きがルートポート、CORE-SW02 向きが代替（Alternate, 破棄）になります。VLAN 20 では逆になり、<b>VLAN ごとにアップリンクを使い分ける負荷分散</b>になります。' },
      { kind: 'multi', title: 'エッジポートの保護', q: 'アクセススイッチの<b>端末収容ポート</b>に設定すべきものをすべて選んでください。',
        options: ['spanning-tree portfast', 'spanning-tree bpduguard enable', 'spanning-tree guard root', 'spanning-tree vlan 10 priority 0'],
        answer: [0, 1],
        explain: 'PortFast で端末接続時の待ち（DHCP タイムアウト原因）を無くし、BPDU Guard で端末ポートへの不正スイッチ接続・ループを即 err-disable にします。Root Guard は<b>コアのダウンリンク側</b>（アクセス方向）に設定し、配下からの優位 BPDU を拒否する用途です。' },
      { kind: 'choice', title: '試験設計', q: '導入後の試験で「STP 収束」を確認する項目として、最も実務的なものは？',
        options: ['show spanning-tree で全ポートが FWD であることを確認', 'ACC-SW02 の VLAN10 ルートポート（CORE-SW01 向き）を抜線し、端末→GW の連続 ping の断時間と、代替ポートの FWD 遷移を確認、復旧時の切り戻りも確認', 'CORE-SW01 を再起動し、復旧後に疎通があればOK', 'BPDU の送信間隔が 2 秒であることを確認'],
        answer: 1, explain: '障害試験は「どこを」「どう壊し」「何を計測し」「期待値は何か（例: RSTP で 1 秒以内）」「切り戻し時の挙動」まで定義します。全ポート FWD はむしろループの兆候です。' },
    ],
    debrief: `
      <h3>STP 設計の基本</h3>
      <ul><li>ルート / セカンダリルートを<b>明示的に</b>コアへ。値はプライオリティで直接指定。</li>
      <li>FHRP のアクティブと STP ルートを VLAN ごとに一致させる（L2 と L3 の経路を揃え、コア間リンクの無駄な横流れを防ぐ）。</li>
      <li>エッジ: PortFast + BPDU Guard。コアのダウンリンク: Root Guard。</li>
      <li>コア間は LAG にしてリンク障害で STP 再計算が走らないようにする。</li>
      <li>さらに進んだ設計では、スタック/MC-LAG（vPC 等）で STP のブロッキング自体を無くす構成もあります。</li></ul>`,
  };

  // ---------------------------------------------------------------- STP root moved (trouble)
  const rootLine = (s, vlan) => s.vars.prio1[vlan] < 32768 ? 'local' : 'remote';
  function stpOut(s, vlan) {
    const p1 = s.vars.prio1[vlan];
    const fixed = p1 < 24576;
    const myId = `${p1 + vlan}`;
    if (fixed) return `
VLAN00${vlan}
  Spanning tree enabled protocol rstp
  Root ID    Priority    ${p1 + vlan}
             Address     7c0e.ce21.a000
             This bridge is the root
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec

  Bridge ID  Priority    ${myId}  (priority ${p1} sys-id-ext ${vlan})
             Address     7c0e.ce21.a000

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Po1                 Desg FWD 3         128.56   P2p
Gi1/0/1             Desg FWD 4         128.1    P2p
Gi1/0/2             Desg FWD 4         128.2    P2p
Gi1/0/24            Desg FWD 4         128.24   P2p`;
    return `
VLAN00${vlan}
  Spanning tree enabled protocol rstp
  Root ID    Priority    ${32768 + vlan}
             Address     0011.2133.5e00
             Cost        8
             Port        24 (GigabitEthernet1/0/24)
             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec

  Bridge ID  Priority    ${myId}  (priority ${p1} sys-id-ext ${vlan})
             Address     7c0e.ce21.a000

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Po1                 Desg FWD 3         128.56   P2p
Gi1/0/1             Desg FWD 4         128.1    P2p
Gi1/0/2             Altn BLK 4         128.2    P2p
Gi1/0/24            Root FWD 4         128.24   P2p`;
  }
  const stpTrouble = {
    id: 'stp-root-moved', stage: 2, level: 3, type: 'trouble', time: '25分',
    title: '倉庫に検品用スイッチを追加したら本社全体が遅くなった',
    skills: ['STP', 'ルートブリッジ', 'Root Guard'],
    scenario: `
      <p>昼過ぎから「社内システムが全体的に遅い」「Web 会議が途切れる」と複数部署から申告がありました。
      同じ頃、物流担当が倉庫の作業スペースに<b>中古の L2 スイッチ（WH-SW01）</b>を持ち込み、ACC-SW05 経由で配線したそうです。
      物流担当は「ケーブルを2本つないだだけ」と言っています。</p>
      <p>CORE-SW01 にログインして調査してください。設計上、VLAN 10/20 のルートブリッジは CORE-SW01 のはずでした。</p>`,
    topology: `
            [CORE-SW01] ═══ Po1 ═══ [CORE-SW02]
             Gi1/0/1  Gi1/0/2 ...      │
             │          │              │
         [ACC-SW01] [ACC-SW02]        ...
             Gi1/0/24
                │
            [ACC-SW05 (倉庫)]
                │ │  ← 2本接続
            [WH-SW01 (持ち込み中古SW, MAC 0011.2133.5e00)]`,
    cli: {
      vars: { prio1: { 10: 32768, 20: 32768 } },
      devices: {
        'CORE-SW01': {
          suggest: ['show spanning-tree vlan 10', 'show spanning-tree root', 'show spanning-tree vlan 10 detail | include changes|from', 'show interfaces Gi1/0/24 | include rate', 'show running-config | include spanning-tree'],
          outputs: {
            'show spanning-tree vlan 10': (a, s) => stpOut(s, 10),
            'show spanning-tree vlan 20': (a, s) => stpOut(s, 20),
            'show spanning-tree root': (a, s) => `
                                        Root    Hello Max Fwd
Vlan                   Root ID          Cost    Time  Age Dly  Root Port
---------------- -------------------- --------- ----- --- ---  ------------
${[10, 20].map(v => s.vars.prio1[v] < 24576 ? `VLAN00${v}         ${String(s.vars.prio1[v] + v).padEnd(5)} 7c0e.ce21.a000         0    2   20  15` : `VLAN00${v}         ${32768 + v} 0011.2133.5e00         8    2   20  15  Gi1/0/24`).join('\n')}`,
            'show spanning-tree vlan 10 detail | include changes|from': (a, s) => s.vars.prio1[10] < 24576 ? `  Number of topology changes 49 last change occurred 00:00:12 ago\n          from Port-channel1` : `  Number of topology changes 47 last change occurred 01:42:09 ago\n          from GigabitEthernet1/0/24`,
            'show interfaces Gi1/0/24 | include rate': (a, s) => s.vars.prio1[10] < 24576 ? `  5 minute input rate 2010000 bits/sec, 310 packets/sec\n  5 minute output rate 1830000 bits/sec, 280 packets/sec` : `  5 minute input rate 912345000 bits/sec, 98211 packets/sec\n  5 minute output rate 948211000 bits/sec, 101234 packets/sec`,
            'show running-config | include spanning-tree': (a, s) => `spanning-tree mode rapid-pvst
spanning-tree extend system-id${[10, 20].filter(v => s.vars.prio1[v] !== 32768).map(v => `\nspanning-tree vlan ${v} priority ${s.vars.prio1[v]}`).join('')}`,
            'show logging | include SPANTREE': `*Dec 11 13:02:51: %SPANTREE-5-ROOTCHANGE: Root Changed for vlan 10: New Root Port is GigabitEthernet1/0/24. New Root Mac Address is 0011.2133.5e00
*Dec 11 13:02:51: %SPANTREE-5-ROOTCHANGE: Root Changed for vlan 20: New Root Port is GigabitEthernet1/0/24. New Root Mac Address is 0011.2133.5e00`,
          },
        },
      },
      onConfig(sim, dev, full) {
        const m = full.match(/^sp\S* vl\S* ([\d,-]+) pr\S* (\d+)$/);
        if (m) {
          const p = +m[2];
          if (p % 4096) return '% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440';
          for (const part of m[1].split(',')) { const [a, b] = part.split('-').map(Number); for (let v = a; v <= (b || a); v++) if (sim.vars.prio1[v] != null) sim.vars.prio1[v] = p; }
          return;
        }
        const r = full.match(/^sp\S* vl\S* ([\d,-]+) root pri\S*$/);
        if (r) { for (const part of r[1].split(',')) { const [a, b] = part.split('-').map(Number); for (let v = a; v <= (b || a); v++) if (sim.vars.prio1[v] != null) sim.vars.prio1[v] = 24576; } return 'spanning-tree vlan ' + r[1] + ' priority 24576 （root primary マクロは、現在のルートより小さい値を計算して設定します）'; }
      },
      fixes: [
        { id: 'root', test: s => s.vars.prio1[10] <= 8192 && s.vars.prio1[20] <= 8192 },
        { id: 'macro', test: s => s.vars.prio1[10] === 24576 || s.vars.prio1[20] === 24576 },
        { id: 'rg', device: 'CORE-SW01', any: [P('interface gi1/0/24 / spanning-tree guard root')] },
      ],
    },
    tasks: [
      { kind: 'input',
        title: 'いまのルートブリッジ',
        q: 'CORE-SW01 で調べ、いま VLAN 10 のルートブリッジになっている機器のブリッジ ID（MAC アドレス）を答えてください。',
        accept: [/0011\.2133\.5e00/i, /WH-SW01/i],
        answerText: '0011.2133.5e00（倉庫に持ち込まれた WH-SW01）',
        placeholder: '例: aaaa.bbbb.cccc',
        hint: '<code>show spanning-tree vlan 10</code>、<code>show running-config | include spanning-tree</code>、<code>show logging | include SPANTREE</code>',
        explain: '設計書では CORE-SW01 がルートのはずが、<b>実機には設定が入っていなかった</b>（設計と実装の乖離）。そこへ MAC の小さい中古スイッチが接続され、ルートを奪いました。全フロアのトラフィックが倉庫経由で流れ、1G のリンクが飽和しています。' },
      { kind: 'fix', title: 'ルートの奪還', q: 'CORE-SW01 を VLAN 10 / 20 の確実なルートにしてください（値は直接指定）。投入後、ルートが戻ったことを確認してください。',
        fixes: ['root'], verify: { device: 'CORE-SW01', cmd: /^show spanning-tree (root|vlan (10|20))$/, label: '<code>show spanning-tree root</code> などでルートを確認' },
        failMsg: 'まだ CORE-SW01 がルートとして十分に優位ではありません。<code>spanning-tree vlan 10,20 priority 4096</code> のように明示的に小さい値を設定しましょう（root primary マクロの 24576 では、後から 4096 などの機器が来たら負けます）。',
        explain: '投入した瞬間に再びトポロジ変更が起き、MAC テーブルのフラッシュで一瞬トラフィックが乱れます。本番ではそれを理解したうえで実施します（今回は既に障害中なので即時実施が妥当）。' },
      { kind: 'fix', title: '再発防止（コア側）', q: '倉庫方向の CORE-SW01 Gi1/0/24 に、配下からルートを奪われないための保護を設定してください。',
        fixes: ['rg'], explain: '<code>spanning-tree guard root</code> を設定すると、そのポートで優位な BPDU を受けた場合に root-inconsistent（ブロック）状態にし、ルートを奪わせません。' },
      { kind: 'multi', title: '運用面の再発防止', q: '運用面の対策として適切なものをすべて選んでください。',
        options: ['エッジポートに BPDU Guard を全面適用し、持ち込み SW の接続を検知・遮断する', '設計値（ルート/プライオリティ）を定期的に実機と突合する（コンフィグ監査）', '持ち込みスイッチを防ぐため全スイッチで STP を無効化する', '機器持ち込みのルール（申請・承認）を周知する'],
        answer: [0, 1, 3], explain: 'STP 無効化はループ発生時に全断を招くので論外です。技術的対策（BPDU Guard / Root Guard）＋監査＋ルール周知の多層で防ぎます。' },
    ],
    debrief: `
      <h3>この障害から学ぶこと</h3>
      <ul><li>症状「全体的に遅い」の裏で、STP トポロジ変更 → 非最適経路 → 細いリンクの飽和、が起きていた。<code>show spanning-tree root</code> でルートの所在を即確認する癖を。</li>
      <li><code>show logging</code> の ROOTCHANGE、<code>detail</code> の topology change 回数と発生元ポートは、ループ・ルート変動の追跡に有効。</li>
      <li>設計書どおりに設定されていない、は現場で珍しくありません。<b>導入時の試験で「ルートが設計どおりか」を確認項目にする</b>のが再発防止策になります。</li></ul>`,
  };

  // ---------------------------------------------------------------- LACP suspended
  const lacp = {
    id: 'lag-member-suspended', stage: 2, level: 2, type: 'trouble', time: '20分',
    title: 'フロアスイッチのアップリンク帯域が設計の半分しか出ていない',
    skills: ['EtherChannel/LACP', 'メンバー設定の整合'],
    scenario: `
      <p>監視システムで「ACC-SW03 のアップリンク Po1 の帯域が 1Gbps しかない（設計は 2Gbps）」とアラートが出ました。
      先月、別の担当者が「Gi0/2 側だけ VLAN の整理をした」との作業記録が残っています。</p>
      <p>DIST-SW01 と ACC-SW03 にログインできます。原因を特定して 2 本とも束ねた状態に戻してください。</p>`,
    topology: `
   [DIST-SW01] Gi1/0/5 ══╗
               Gi1/0/6 ══╬═ Po1 (LACP, trunk 10,20,30)
   [ACC-SW03]  Gi0/1   ══╣
               Gi0/2   ══╝`,
    cli: {
      devices: {
        'ACC-SW03': {
          suggest: ['show etherchannel summary', 'show interfaces Po1 | include BW', 'show logging | include EC', 'show running-config interface Gi0/1', 'show running-config interface Gi0/2', 'show running-config interface Po1'],
          outputs: {
            'show etherchannel summary': { _: `
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      N - not in use, no aggregation

Number of channel-groups in use: 1
Number of aggregators:           1

Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(s)`, fix: `
Flags:  D - down        P - bundled in port-channel
        I - stand-alone s - suspended
        H - Hot-standby (LACP only)
        R - Layer3      S - Layer2
        U - in use      N - not in use, no aggregation

Number of channel-groups in use: 1
Number of aggregators:           1

Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(P)` },
            'show interfaces Po1 | include BW': { _: '  MTU 1500 bytes, BW 1000000 Kbit/sec, DLY 10 usec,', fix: '  MTU 1500 bytes, BW 2000000 Kbit/sec, DLY 10 usec,' },
            'show logging | include EC': `*Nov 14 22:31:05: %EC-5-CANNOT_BUNDLE2: Gi0/2 is not compatible with Gi0/1 and will be suspended (vlan mask is different)
*Nov 14 22:31:05: %EC-5-CANNOT_BUNDLE2: Gi0/2 is not compatible with Po1 and will be suspended (vlan mask is different)`,
            'show running-config interface Gi0/1': `
interface GigabitEthernet0/1
 description UPLINK-DIST-SW01-1
 switchport trunk allowed vlan 10,20,30
 switchport mode trunk
 channel-group 1 mode active
end`,
            'show running-config interface Gi0/2': { _: `
interface GigabitEthernet0/2
 description UPLINK-DIST-SW01-2
 switchport trunk allowed vlan 10,20
 switchport mode trunk
 channel-group 1 mode active
end`, fix: `
interface GigabitEthernet0/2
 description UPLINK-DIST-SW01-2
 switchport trunk allowed vlan 10,20,30
 switchport mode trunk
 channel-group 1 mode active
end` },
            'show running-config interface Po1': `
interface Port-channel1
 description UPLINK-DIST-SW01
 switchport trunk allowed vlan 10,20,30
 switchport mode trunk
end`,
            'show lacp neighbor': `
Channel group 1 neighbors
Port      Flags   Priority  Dev ID          Age    key    Key   Number  State
Gi0/1     SA      32768     7c0e.ce21.c000   12s   0x0    0x1   0x105   0x3D
Gi0/2     SA      32768     7c0e.ce21.c000   14s   0x0    0x1   0x106   0x3D`,
          },
        },
        'DIST-SW01': {
          suggest: ['show etherchannel summary', 'show running-config interface Po1'],
          outputs: {
            'show etherchannel summary': { _: `
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi1/0/5(P)  Gi1/0/6(I)`, fix: `
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SU)         LACP      Gi1/0/5(P)  Gi1/0/6(P)` },
            'show running-config interface Po1': `
interface Port-channel1
 description TO-ACC-SW03
 switchport trunk allowed vlan 10,20,30
 switchport mode trunk
end`,
          },
        },
      },
      fixes: [
        { id: 'fix', device: 'ACC-SW03', any: [P('interface gi0/2 / switchport trunk allowed vlan 10,20,30'), P('interface gi0/2 / switchport trunk allowed vlan add 30'), P('interface po1 / switchport trunk allowed vlan 10,20,30')] },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'DIST-SW01 と ACC-SW03 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'ACC-SW03',
        where: [/0\/2/, /vlan|allowed|許可/i],
        answerText: 'Gi0/2 のトランク許可 VLAN が Po1 / Gi0/1 と異なり、互換性なしとして suspended',
        hint: '<code>show logging | include EC</code> と、メンバーごとの running-config を比較しましょう。',
        explain: 'EtherChannel はメンバー間で速度・duplex・モード・許可 VLAN・ネイティブ VLAN などが一致している必要があります。1 本だけ設定変更すると、そのポートは suspended になります。' },
      { kind: 'fix', title: '修正', q: 'ACC-SW03 の設定を修正し、<code>show etherchannel summary</code> で 2 本とも (P) になったことを確認してください。',
        fixes: ['fix'], verify: { device: 'ACC-SW03', cmd: /^show etherchannel summary$/, label: 'ACC-SW03 で <code>show etherchannel summary</code>' },
        explain: 'メンバー設定は<b>物理ポートではなく Port-channel インターフェースに対して</b>変更すると、全メンバーへ反映されて不整合を防げます（<code>interface Po1</code> → <code>switchport trunk allowed vlan ...</code>）。' },
      { kind: 'choice', title: '監視設計', q: 'この事象は 1 か月気付かれませんでした。監視で早期検知するには何を監視するのが最も直接的？',
        options: ['Po1 の ping 応答', 'メンバーポートの状態（bundled かどうか）と Po の帯域、もしくは EC 系 syslog', 'CPU 使用率', 'Po1 の MTU'],
        answer: 1, explain: 'LAG は 1 本でも通信できてしまうため、疎通監視では気付けません。<b>冗長が欠けている状態</b>を検知する監視（メンバー数・帯域・syslog）が必要です。' },
    ],
    debrief: `
      <h3>ポイント</h3>
      <ul><li>LAG・冗長系の障害は「通信はできている」ので発見が遅れる。冗長性の監視は別途設計する。</li>
      <li>メンバー個別の設定変更は禁止、Port-channel 側で変更する、を運用ルールに。</li>
      <li>LACP (<code>mode active</code>) を使う理由: 対向の誤設定・誤配線を検知でき、<code>mode on</code> のような一方的な束ねによるループ/ブラックホールを防げる。</li></ul>`,
  };

  NW.addLabs([stpDesign, stpTrouble, lacp]);
})();
