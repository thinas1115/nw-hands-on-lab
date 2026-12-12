// 拡充課題: L1/L2/IP（Stage 1）、L2 冗長（Stage 2）
(function () {
  const P = CLI.pat;
  const ok5 = '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/1/2 ms';
  const ng5 = '.....\nSuccess rate is 0 percent (0/5)';

  // ---------------------------------------------------------------- MAC から接続ポートを特定して遮断
  const findPort = {
    id: 'l2-find-port-by-mac', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '不審な端末の接続ポートを探して遮断する',
    skills: ['ARP テーブル', 'MAC アドレステーブル', 'CDP', 'ポート遮断'],
    scenario: `
      <p>セキュリティ担当から「<b>10.3.30.77</b> が社内サーバにポートスキャンをしている。接続ポートを特定してすぐ遮断してほしい」と依頼がありました。資産台帳にこの IP の登録はありません。</p>
      <p>CORE-SW01（VLAN の GW を持つ L3 スイッチ）と、フロアのアクセススイッチ ACC-SW03 にログインできます。端末がつながっている<b>アクセスポートだけ</b>を shutdown してください。上位のアップリンクを止めるとフロア全体が断になります。</p>`,
    topology: `
   [CORE-SW01] Vlan30 10.3.30.1/24
      Gi1/0/3 ── Gi0/1 [ACC-SW03] Gi0/2-24 (3F 端末)
      Gi1/0/4 ── Gi0/1 [ACC-SW04]`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show ip arp 10.3.30.77', 'show mac address-table address 3c52.82aa.0f19', 'show cdp neighbors', 'show interfaces status'],
          outputs: {
            'show ip arp 10.3.30.77': `Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  10.3.30.77              0   3c52.82aa.0f19  ARPA   Vlan30`,
            'show mac address-table address 3c52.82aa.0f19': `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  30    3c52.82aa.0f19    DYNAMIC     Gi1/0/3
Total Mac Addresses for this criterion: 1`,
            'show cdp neighbors': `Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge
                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone

Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
ACC-SW03         Gig 1/0/3         142             S I    C9200L-48 Gig 0/1
ACC-SW04         Gig 1/0/4         157             S I    C9200L-48 Gig 0/1`,
            'show interfaces status': `Port      Name               Status       Vlan       Duplex  Speed Type
Gi1/0/3   DL-ACC-SW03        connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi1/0/4   DL-ACC-SW04        connected    trunk      a-full a-1000 10/100/1000BaseTX`,
          },
        },
        'ACC-SW03': {
          suggest: ['show mac address-table address 3c52.82aa.0f19', 'show interfaces status', 'show running-config interface Gi0/18'],
          outputs: {
            'show mac address-table address 3c52.82aa.0f19': a => a.has('shut') ? `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
Total Mac Addresses for this criterion: 0` : `          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
  30    3c52.82aa.0f19    DYNAMIC     Gi0/18
Total Mac Addresses for this criterion: 1`,
            'show interfaces status': a => `Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/1     UL-CORE-SW01       connected    trunk      a-full a-1000 10/100/1000BaseTX
Gi0/17    3F-17              connected    30         a-full a-1000 10/100/1000BaseTX
Gi0/18    3F-18 (空席)       ${a.has('shut') ? 'disabled    ' : 'connected   '} 30         a-full a-1000 10/100/1000BaseTX
Gi0/19    3F-19              connected    30         a-full a-1000 10/100/1000BaseTX`,
            'show interfaces Gi0/18 status': a => `Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/18    3F-18 (空席)       ${a.has('shut') ? 'disabled    ' : 'connected   '} 30         a-full a-1000 10/100/1000BaseTX`,
            'show running-config interface Gi0/18': a => `interface GigabitEthernet0/18
 description 3F-18 (空席)
 switchport access vlan 30
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable${a.has('shut') ? '\n shutdown' : ''}
end`,
          },
        },
      },
      traps: [
        { id: 'uplink', device: 'ACC-SW03', match: /^int\S* gi0\/1 \/ shut\S*$/, message: 'Gi0/1 はコアへのアップリンクです。3F の全端末が通信断になります（すぐ no shutdown を）。' },
        { id: 'uplink', device: 'CORE-SW01', match: /^int\S* gi1\/0\/3 \/ shut\S*$/, message: 'Gi1/0/3 は ACC-SW03 へのダウンリンクです。3F の全端末が通信断になります。' },
      ],
      fixes: [{ id: 'shut', device: 'ACC-SW03', any: [P('interface gi0/18 / shutdown')] }],
    },
    tasks: [
      { kind: 'input', title: 'MAC アドレス', q: '10.3.30.77 の MAC アドレスは？（CORE-SW01 の ARP テーブルから）', placeholder: 'xxxx.xxxx.xxxx',
        check: v => v.toLowerCase().replace(/[^0-9a-f]/g, '') === '3c5282aa0f19' ? true : 'CORE-SW01 で show ip arp 10.3.30.77 を確認しましょう。',
        answerText: '3c52.82aa.0f19', explain: 'L3 機器（GW）の ARP テーブルで IP → MAC を引きます。L2 スイッチは IP を知らないので、まず GW を持つ機器で調べます。' },
      { kind: 'choice', title: '接続先の特定', q: 'CORE-SW01 の MAC アドレステーブルでは Gi1/0/3 で学習しています。次に調べるべきなのは？',
        options: ['CORE-SW01 の Gi1/0/3 を shutdown する', 'CDP で Gi1/0/3 の先にある機器を確認し、その機器の MAC アドレステーブルを調べる', '3F の全ポートを順に shutdown して通信が止まるポートを探す', 'ARP テーブルをクリアする'],
        answer: 1, explain: 'Gi1/0/3 はトランク（アクセススイッチへのダウンリンク）なので、そこで学習しているだけでは端末ポートではありません。CDP/LLDP で隣接機器をたどり、<b>MAC が「アクセスポート」で学習されている機器</b>まで降りていきます。' },
      { kind: 'fix', title: '遮断と確認', q: '端末がつながっているアクセスポートを shutdown し、ポートが disabled になったことを確認してください。設定は保存します。',
        fixes: ['shut'], verify: { device: 'ACC-SW03', cmd: /^show (interfaces status|interfaces gi0\/18 status|mac address-table address 3c52\.82aa\.0f19)$/, label: 'ACC-SW03 で <code>show interfaces status</code> など' }, save: 'ACC-SW03', noTrap: ['uplink'],
        explain: '<pre>interface GigabitEthernet0/18\n shutdown</pre>遮断したら description に理由と依頼番号を残す（例: <code>description BLOCKED SEC-1234</code>）と、後で誰かが勝手に戻す事故を防げます。台帳上「空席」のポートに端末がつながっていたこと自体も報告事項です。' },
    ],
    debrief: `<h3>端末の場所を特定する手順</h3><ol><li>GW（L3）で <code>show ip arp &lt;IP&gt;</code> → MAC</li><li><code>show mac address-table address &lt;MAC&gt;</code> → 学習ポート</li><li>そのポートがトランクなら <code>show cdp neighbors</code>（LLDP）で隣の機器へ移動して 2 を繰り返す</li><li>アクセスポートで学習していればそこが接続ポート</li></ol>
      <p>未使用ポートは shutdown＋未使用 VLAN に入れておく、802.1X で未登録端末を接続させない、といった対策も合わせて検討します。</p>`,
  };

  // ---------------------------------------------------------------- Port Security err-disabled
  const portsec = {
    id: 'l2-portsec-errdisable', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: 'PC を交換したらネットワークにつながらない（ポートが err-disabled）',
    skills: ['Port Security', 'err-disabled', 'sticky MAC'],
    scenario: `
      <p>経理部の PC-ACC05 が故障したため、キッティング済みの代替機と交換しました。ケーブルはそのまま差し替えたのに「リンクランプが点かない」と連絡がありました。</p>
      <p>経理部のポートは、許可した端末以外を接続させないよう Port Security（最大 1 台、sticky）を設定しています。ACC-SW02 にログインして復旧してください。設定は保存します。</p>`,
    topology: `
   [ACC-SW02] Gi0/7 ── 経理部 PC-ACC05（交換後の代替機 MAC 9c7b.ef01.22aa）`,
    cli: {
      vars: { cleared: false, bounced: false, err: true },
      devices: {
        'ACC-SW02': {
          suggest: ['show interfaces status err-disabled', 'show port-security interface Gi0/7', 'show port-security address', 'show logging | include PSECURE|PM-4', 'show running-config interface Gi0/7'],
          outputs: {
            'show interfaces status err-disabled': (a, s) => s.vars.err ? `Port      Name               Status       Reason               Err-disabled Vlans
Gi0/7     ACC-05             err-disabled psecure-violation` : `Port      Name               Status       Reason               Err-disabled Vlans`,
            'show interfaces Gi0/7 status': (a, s) => `Port      Name               Status       Vlan       Duplex  Speed Type
Gi0/7     ACC-05             ${s.vars.err ? 'err-disabled' : 'connected   '} 40         ${s.vars.err ? '  auto   auto' : 'a-full a-1000'} 10/100/1000BaseTX`,
            'show port-security interface Gi0/7': (a, s) => `Port Security              : Enabled
Port Status                : ${s.vars.err ? 'Secure-shutdown' : 'Secure-up'}
Violation Mode             : Shutdown
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 1
Last Source Address:Vlan   : 9c7b.ef01.22aa:40
Security Violation Count   : ${s.vars.err ? 1 : 1}`,
            'show port-security address': (a, s) => `               Secure Mac Address Table
-----------------------------------------------------------------------------
Vlan    Mac Address       Type                          Ports   Remaining Age
----    -----------       ----                          -----   -------------
  40    ${s.vars.cleared && !s.vars.err ? '9c7b.ef01.22aa' : s.vars.cleared ? '(なし)        ' : '00e0.4c68.1d02'}    SecureSticky                  Gi0/7        -`,
            'show logging | include PSECURE|PM-4': `*Dec 11 09:12:40: %PM-4-ERR_DISABLE: psecure-violation error detected on Gi0/7, putting Gi0/7 in err-disable state
*Dec 11 09:12:40: %PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address 9c7b.ef01.22aa on port GigabitEthernet0/7.`,
            'show running-config interface Gi0/7': (a, s) => `interface GigabitEthernet0/7
 description ACC-05
 switchport access vlan 40
 switchport mode access
 switchport port-security
 switchport port-security mac-address sticky${s.vars.cleared ? (s.vars.err ? '' : '\n switchport port-security mac-address sticky 9c7b.ef01.22aa vlan 40') : '\n switchport port-security mac-address sticky 00e0.4c68.1d02 vlan 40'}
 spanning-tree portfast
 spanning-tree bpduguard enable${s.vars.shut ? '\n shutdown' : ''}
end`,
            'clear port-security sticky interface Gi0/7': (a, s) => { s.vars.cleared = true; return ''; },
            'clear port-security all': (a, s) => { s.vars.cleared = true; return '⚠ スイッチ全体の学習済みセキュア MAC を消去しました。他のポートでも別の端末を接続できる状態です（本来はポートを指定）。'; },
          },
        },
      },
      onConfig(sim, dev, full) {
        if (/^int\S* gi0\/7 \/ shut\S*$/.test(full)) { sim.vars.shut = true; return; }
        if (/^int\S* gi0\/7 \/ no shut\S*$/.test(full)) {
          sim.vars.shut = false;
          if (sim.vars.cleared) { sim.vars.err = false; return '%LINK-3-UPDOWN: Interface GigabitEthernet0/7, changed state to up\n%PORT_SECURITY: sticky MAC 9c7b.ef01.22aa を学習しました'; }
          return '%LINK-3-UPDOWN: Interface GigabitEthernet0/7, changed state to up\n%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address 9c7b.ef01.22aa on port GigabitEthernet0/7.\n%PM-4-ERR_DISABLE: psecure-violation error detected on Gi0/7, putting Gi0/7 in err-disable state';
        }
        if (/^int\S* gi0\/7 \/ no sw\S* port-s\S* mac\S* sticky 00e0\.4c68\.1d02( vlan 40)?$/.test(full)) { sim.vars.cleared = true; return; }
        if (/^int\S* gi0\/7 \/ no sw\S* port-s\S*$/.test(full)) { sim.trapsHit.push('nops'); return '⚠ Port Security 自体を無効にしました。経理部のポートに任意の端末を接続できる状態です。'; }
      },
      fixes: [{ id: 'up', test: s => !s.vars.err }],
    },
    tasks: [
      { kind: 'multi', title: '状況の確認', q: '確認できる事実をすべて選んでください。',
        options: ['Gi0/7 は psecure-violation で err-disabled になっている', '登録済み（sticky）の MAC は故障した旧 PC のもの（00e0.4c68.1d02）', '代替機の MAC (9c7b.ef01.22aa) が上限 1 台を超える 2 台目として違反と判定された', 'ケーブルの断線でリンクダウンしている'],
        answer: [0, 1, 2], hint: '<code>show interfaces status err-disabled</code>、<code>show port-security interface Gi0/7</code>、<code>show port-security address</code>',
        explain: 'sticky で学習した旧 PC の MAC が残っているため、新しい MAC は「2 台目」として扱われ、Violation Mode Shutdown によりポートが err-disabled になりました。' },
      { kind: 'fix', title: '復旧', q: '旧 PC の登録を消して代替機を接続できるようにし、ポートを復旧してください。復旧を確認したら設定を保存します。',
        fixes: ['up'], verify: { device: 'ACC-SW02', cmd: /^show (interfaces gi0\/7 status|port-security interface gi0\/7|interfaces status err-disabled|port-security address)$/, label: '<code>show port-security interface Gi0/7</code> で Secure-up を確認' }, save: 'ACC-SW02', noTrap: ['nops'],
        failMsg: 'まだ err-disabled です。旧 MAC の登録を消す（<code>clear port-security sticky interface Gi0/7</code>）→ ポートを <code>shutdown</code> / <code>no shutdown</code> の順で行います。登録を消さずにポートを上げても、すぐ再び違反になります。',
        explain: '<pre>ACC-SW02# clear port-security sticky interface Gi0/7\nACC-SW02(config)# interface Gi0/7\nACC-SW02(config-if)# shutdown\nACC-SW02(config-if)# no shutdown\nACC-SW02# write memory</pre>sticky で学習した MAC は running-config に書き込まれるため、保存しないと再起動後に旧 MAC に戻ります。' },
      { kind: 'choice', title: '運用の改善', q: '端末交換のたびに同じ連絡が来ないようにする運用として、最も適切なものは？',
        options: ['Port Security をやめる', '端末交換の作業手順に「旧 MAC の削除と新 MAC の登録」を入れ、交換作業とセットで実施する', 'Maximum を 100 にする', 'errdisable recovery で 30 秒ごとに自動復旧させる'],
        answer: 1, explain: '自動復旧は違反を繰り返すだけで、Maximum を増やすと制限の意味がなくなります。端末交換の手順に組み込むのが基本です。台数が多い場合は 802.1X（認証）への移行も検討します。' },
    ],
    debrief: `<h3>err-disabled の基本</h3><ul><li>原因は <code>show interfaces status err-disabled</code> の Reason 列で分かる（psecure-violation、bpduguard、link-flap など）。</li><li>原因を取り除かずに shutdown / no shutdown しても再発する。</li><li>Port Security の sticky MAC は running-config に入るので、変更後は保存する。</li></ul>`,
  };

  // ---------------------------------------------------------------- 光モジュールの種別違い
  const fiber = {
    id: 'l1-fiber-mismatch', stage: 1, level: 1, type: 'trouble', time: '15分',
    title: '新設の 10G 光リンクがリンクアップしない',
    skills: ['SFP/トランシーバ', 'SMF/MMF', '光パワー', 'IF 状態'],
    scenario: `
      <p>サーバ室の増設ラックに DIST-SW02 を設置し、CORE-SW01 との間を 10G の光で結線しました。結線したのは協力会社で、作業報告書には「構内 MMF (OM3) パッチで結線済み」とあります。ところが <b>Te1/1/1 がリンクアップしません</b>。</p>
      <p>CORE-SW01 と DIST-SW02 にログインできます。ケーブルやモジュールの交換は現地の作業員に依頼できるので、何を交換すべきか特定してください。</p>`,
    topology: `
   [CORE-SW01] Te1/0/1 ── (構内 MMF OM3 パッチ 25m) ── Te1/1/1 [DIST-SW02]`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show interfaces Te1/0/1 status', 'show interfaces transceiver detail', 'show inventory', 'show interfaces Te1/0/1 | include line protocol|CRC'],
          outputs: {
            'show interfaces Te1/0/1 status': `Port         Name               Status       Vlan       Duplex  Speed Type
Te1/0/1      DL-DIST-SW02       notconnect   trunk        full    10G SFP-10GBase-LR`,
            'show interfaces transceiver detail': `mA: milliamperes, dBm: decibels (milliwatts), NA or N/A: not applicable.
                                High Alarm  High Warn  Low Warn   Low Alarm
           Temperature          Threshold   Threshold  Threshold  Threshold
Port       (Celsius)            (Celsius)   (Celsius)  (Celsius)  (Celsius)
---------  -----------------  ----------  ---------  ---------  ---------
Te1/0/1      31.2                 75.0        70.0        0.0       -5.0

                                High Alarm  High Warn  Low Warn   Low Alarm
           Transmit Power       Threshold   Threshold  Threshold  Threshold
Port       (dBm)                (dBm)       (dBm)      (dBm)      (dBm)
---------  -----------------  ----------  ---------  ---------  ---------
Te1/0/1      -2.1                  1.5         0.5       -7.3       -8.2

                                High Alarm  High Warn  Low Warn   Low Alarm
           Receive Power        Threshold   Threshold  Threshold  Threshold
Port       (dBm)                (dBm)       (dBm)      (dBm)      (dBm)
---------  -----------------  ----------  ---------  ---------  ---------
Te1/0/1     -21.4      --         1.5         0.5      -14.4      -18.4`,
            'show inventory': `NAME: "Te1/0/1", DESCR: "SFP-10GBase-LR"
PID: SFP-10G-LR          , VID: V02  , SN: FNS21330ABC`,
            'show interfaces Te1/0/1 | include line protocol|CRC': `TenGigabitEthernet1/0/1 is down, line protocol is down (notconnect)
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored`,
          },
        },
        'DIST-SW02': {
          suggest: ['show interfaces Te1/1/1 status', 'show interfaces transceiver detail', 'show inventory'],
          outputs: {
            'show interfaces Te1/1/1 status': `Port         Name               Status       Vlan       Duplex  Speed Type
Te1/1/1      UL-CORE-SW01       notconnect   trunk        full    10G SFP-10GBase-SR`,
            'show interfaces transceiver detail': `                                High Alarm  High Warn  Low Warn   Low Alarm
           Transmit Power       Threshold   Threshold  Threshold  Threshold
Port       (dBm)                (dBm)       (dBm)      (dBm)      (dBm)
---------  -----------------  ----------  ---------  ---------  ---------
Te1/1/1      -2.6                 -1.3        -1.3       -7.3       -9.5

                                High Alarm  High Warn  Low Warn   Low Alarm
           Receive Power        Threshold   Threshold  Threshold  Threshold
Port       (dBm)                (dBm)       (dBm)      (dBm)      (dBm)
---------  -----------------  ----------  ---------  ---------  ---------
Te1/1/1     -25.9      --          0.5         -1.0      -9.9      -11.9`,
            'show inventory': `NAME: "Te1/1/1", DESCR: "SFP-10GBase-SR"
PID: SFP-10G-SR          , VID: V03  , SN: AVD2211XYZ`,
          },
        },
      },
    },
    tasks: [
      { kind: 'multi', title: '事実の確認', q: '確認できる事実をすべて選んでください。',
        options: ['CORE-SW01 側は SFP-10G-LR（シングルモード用 1310nm）', 'DIST-SW02 側は SFP-10G-SR（マルチモード用 850nm）', '両側とも受信パワーが Low Alarm を下回っている', 'CRC エラーが大量に出ている'],
        answer: [0, 1, 2], hint: '両方の機器で <code>show inventory</code> と <code>show interfaces transceiver detail</code>',
        explain: '両端のモジュール種別が違います。SR は 850nm・MMF 用、LR は 1310nm・SMF 用で、波長も対応ファイバも異なるため対向できません。リンクが上がらないので CRC はカウントされません。' },
      { kind: 'choice', title: '交換するもの', q: '構内配線は MMF (OM3) 25m です。現地に依頼する作業として正しいものは？',
        options: ['DIST-SW02 の SFP を LR に交換する', 'CORE-SW01 の SFP を SR に交換する', 'パッチケーブルを OM4 に交換する', '両側の SFP を抜き差しする'],
        answer: 1, explain: 'ファイバが MMF なので、MMF 用の SR に揃えます。LR に揃えると 1310nm を MMF に通すことになり、規格外です（距離が短いと偶然リンクすることもありますが、品質は保証されません）。' },
      { kind: 'input', title: '受信レベルの判断', q: 'SR に交換後、CORE-SW01 の受信パワーは -3.2 dBm、DIST-SW02 の送信パワーは -2.6 dBm でした。この区間の損失は何 dB ？（小数第1位）',
        placeholder: '例: 1.5', check: v => Math.abs(parseFloat(v) - 0.6) < 0.05 ? true : '損失 = 送信パワー − 受信パワー（dBm の差）です。',
        answerText: '0.6 dB', explain: '-2.6 − (-3.2) = 0.6 dB。OM3 25m とコネクタ 2 個なら妥当な値です。受信パワーが Low Warn に近い場合は、コネクタ端面の汚れ（清掃）、曲げ、パッチの種別違いを疑います。' },
    ],
    debrief: `<h3>光リンクの確認ポイント</h3><ul><li>モジュール種別: SR（MMF, 850nm）/ LR（SMF, 1310nm）/ ER など。<b>両端で揃える</b>のが前提。</li><li>ファイバ種別: SMF (OS2) / MMF (OM3/OM4)。コネクタ（LC/SC）も確認。</li><li><code>show interfaces transceiver detail</code> の Tx/Rx とアラームしきい値で、レベル不足か無信号かを判断する。</li><li>Tx/Rx の取り違え（クロス）も多い。両端の Rx がどちらも無信号なら疑う。</li></ul>`,
  };

  // ---------------------------------------------------------------- IPv6 RA が出ない
  const v6Out = (a) => a.has('v6') ? `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : corp.example.local
   IPv6 Address. . . . . . . . . . . : 2001:db8:10:10:8d2e:41ff:fe0a:7c31
   Temporary IPv6 Address. . . . . . : 2001:db8:10:10:5a1c:9e02:77d4:2b10
   Link-local IPv6 Address . . . . . : fe80::8d2e:41ff:fe0a:7c31%12
   IPv4 Address. . . . . . . . . . . : 10.10.10.52
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : fe80::1%12
                                       10.10.10.1` : `
Ethernet adapter Ethernet:

   Connection-specific DNS Suffix  . : corp.example.local
   Link-local IPv6 Address . . . . . : fe80::8d2e:41ff:fe0a:7c31%12
   IPv4 Address. . . . . . . . . . . : 10.10.10.52
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.10.10.1`;
  const ipv6 = {
    id: 'ipv6-ra-missing', stage: 1, level: 2, type: 'trouble', time: '20分',
    title: 'IPv6 試行環境で PC にグローバルアドレスが付かない',
    skills: ['IPv6', 'SLAAC', 'RA (Router Advertisement)', 'ND'],
    scenario: `
      <p>本社 VLAN 10 で IPv6 デュアルスタックを試行します。設計では <b>SLAAC</b>（RA でプレフィックス配布）、プレフィックスは <code>2001:db8:10:10::/64</code>、GW は CORE-SW01 です。</p>
      <p>CORE-SW01 の Vlan10 に IPv6 アドレスを設定しましたが、PC にはリンクローカルアドレスしか付きません。CORE-SW01 と PC-10 にログインできます。</p>`,
    topology: `
   [CORE-SW01] Vlan10  10.10.10.1/24, 2001:db8:10:10::1/64 (link-local fe80::1)
        │
   [PC-10] (SLAAC 設定)`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show ipv6 interface vlan 10', 'show running-config | include ipv6', 'show ipv6 route', 'show ipv6 neighbors'],
          outputs: {
            'show ipv6 interface vlan 10': a => `Vlan10 is up, line protocol is up
  IPv6 is enabled, link-local address is FE80::1
  No Virtual link-local address(es):
  Global unicast address(es):
    2001:DB8:10:10::1, subnet is 2001:DB8:10:10::/64
  Joined group address(es):
    FF02::1
    FF02::1:FF00:1${a.has('v6') ? '\n    FF02::2' : ''}
  MTU is 1500 bytes
  ICMP error messages limited to one every 100 milliseconds
  ND DAD is enabled, number of DAD attempts: 1
  ND reachable time is 30000 milliseconds (using 30000)${a.has('v6') ? `
  ND advertised reachable time is 0 (unspecified)
  ND advertised retransmit interval is 0 (unspecified)
  ND router advertisements are sent every 200 seconds
  ND router advertisements live for 1800 seconds
  ND advertised default router preference is Medium
  Hosts use stateless autoconfig for addresses.` : ''}`,
            'show running-config | include ipv6': a => `${a.has('v6') ? 'ipv6 unicast-routing\n' : ''} ipv6 address FE80::1 link-local
 ipv6 address 2001:DB8:10:10::1/64`,
            'show ipv6 route': a => a.has('v6') ? `IPv6 Routing Table - default - 3 entries
C   2001:DB8:10:10::/64 [0/0]
     via Vlan10, directly connected
L   2001:DB8:10:10::1/128 [0/0]
     via Vlan10, receive
L   FF00::/8 [0/0]
     via Null0, receive` : `% IPv6 routing not enabled`,
            'show ipv6 neighbors': a => a.has('v6') ? `IPv6 Address                              Age Link-layer Addr State Interface
FE80::8D2E:41FF:FE0A:7C31                   0 a4bb.6d0a.7c31  REACH Vl10
2001:DB8:10:10:8D2E:41FF:FE0A:7C31          0 a4bb.6d0a.7c31  REACH Vl10` : `IPv6 Address                              Age Link-layer Addr State Interface
FE80::8D2E:41FF:FE0A:7C31                   2 a4bb.6d0a.7c31  STALE Vl10`,
          },
        },
        'PC-10': {
          type: 'pc', label: 'PC-10',
          outputs: {
            'ipconfig': v6Out,
            'ping -6 2001:db8:10:10::1': a => a.has('v6') ? `
Pinging 2001:db8:10:10::1 with 32 bytes of data:
Reply from 2001:db8:10:10::1: time<1ms
Reply from 2001:db8:10:10::1: time<1ms
Reply from 2001:db8:10:10::1: time<1ms
Reply from 2001:db8:10:10::1: time<1ms` : `
Pinging 2001:db8:10:10::1 with 32 bytes of data:
PING: transmit failed. General failure.
PING: transmit failed. General failure.`,
            'netsh interface ipv6 show route': a => a.has('v6') ? `Publish  Type      Met  Prefix                    Idx  Gateway/Interface Name
-------  --------  ---  ------------------------  ---  ------------------------
No       Manual    256  ::/0                       12  fe80::1
No       Manual    256  2001:db8:10:10::/64        12  Ethernet` : `Publish  Type      Met  Prefix                    Idx  Gateway/Interface Name
-------  --------  ---  ------------------------  ---  ------------------------
No       Manual    256  fe80::/64                  12  Ethernet`,
          },
        },
      },
      fixes: [{ id: 'v6', device: 'CORE-SW01', any: [P('ipv6 unicast-routing')] }],
    },
    tasks: [
      { kind: 'choice', title: '原因', q: 'PC にグローバルアドレスが付かない原因は？',
        options: ['Vlan10 のプレフィックス長が /64 ではない', 'CORE-SW01 で ipv6 unicast-routing が有効でなく、ルータとして RA を送信していない', 'PC が DHCPv6 を使う設定になっている', 'IPv6 では GW がリンクローカルなので通信できない'],
        answer: 1, hint: '<code>show ipv6 interface vlan 10</code> に「ND router advertisements are sent ...」の行があるか、<code>show running-config | include ipv6</code>',
        explain: 'IOS ではインターフェースに IPv6 アドレスを付けても、<code>ipv6 unicast-routing</code> がないとホストとして動作し、RA を送りません（FF02::2 にも参加しない）。SLAAC は RA のプレフィックス情報を元にアドレスを作るので、RA がないとリンクローカルだけになります。' },
      { kind: 'fix', title: '修正と確認', q: '修正し、PC-10 にグローバルアドレスとデフォルトゲートウェイ（fe80::1）が付いたことを確認してください。',
        fixes: ['v6'], verify: { device: 'PC-10', cmd: /^(ipconfig|ping -6 2001:db8:10:10::1|netsh interface ipv6 show route)$/, label: 'PC-10 で <code>ipconfig</code>' },
        explain: '<pre>ipv6 unicast-routing</pre>IPv6 のデフォルトゲートウェイは RA の送信元（ルータのリンクローカルアドレス）になります。fe80::1 のように分かりやすい値を明示しておくと運用が楽です。' },
      { kind: 'multi', title: 'IPv6 の基本', q: 'IPv6 について正しいものをすべて選んでください。',
        options: ['ARP の代わりに ND（近隣探索、ICMPv6）でアドレス解決する', 'RA の M フラグが 1 なら、アドレスは DHCPv6 から取得する', 'ICMPv6 はすべて FW で遮断してよい', 'SLAAC で作るアドレスは /64 のプレフィックスが前提'],
        answer: [0, 1, 3], explain: 'ICMPv6 は ND・RA・PMTUD（Packet Too Big）に必須で、全遮断すると通信できなくなります。必要なタイプを許可するのが原則です。DNS サーバの配布は RA の RDNSS か、DHCPv6（O フラグ）で行います。' },
    ],
    debrief: `<h3>IPv6 アドレス配布の方式</h3><ul><li>SLAAC: RA のプレフィックスからホストが自分でアドレスを生成（/64 が前提）。</li><li>SLAAC + ステートレス DHCPv6（O フラグ）: アドレスは SLAAC、DNS などは DHCPv6。</li><li>ステートフル DHCPv6（M フラグ）: アドレスも DHCPv6。デフォルトゲートウェイは DHCPv6 では配れず、常に RA から。</li></ul><p>試行環境でも、不正な RA を防ぐ RA Guard と IPv6 用の ACL を IPv4 と同等に用意するのを忘れないようにします。</p>`,
  };

  // ---------------------------------------------------------------- MAC フラッピング（ループ）
  const loop = {
    id: 'l2-mac-flap-loop', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: '3F 全体が断続的に通信できない（MAC フラッピング）',
    skills: ['ループ検出', 'MAC フラッピング', 'BPDU Filter/Guard', 'ブロードキャストストーム'],
    scenario: `
      <p>10 時過ぎから「3F の全員が数秒おきに通信できなくなる」と申告が相次いでいます。CORE-SW01 のログに大量のメッセージが出ています。3F の会議室では午前中にレイアウト変更があったそうです。</p>
      <p>CORE-SW01 と 3F の ACC-SW07 にログインできます。原因箇所を止め、再発防止の設定を入れてください。</p>`,
    topology: `
   [CORE-SW01] Gi1/0/7 ── Gi0/1 [ACC-SW07] Gi0/2-24 (3F, 会議室は Gi0/15, Gi0/16)`,
    cli: {
      vars: { shut: false, filter: true, guard: false },
      devices: {
        'CORE-SW01': {
          suggest: ['show logging | include MACFLAP', 'show interfaces Gi1/0/7 | include rate|broadcast', 'show processes cpu | include CPU'],
          outputs: {
            'show logging | include MACFLAP': (a, s) => s.vars.shut ? `*Dec 11 10:04:12: %SW_MATM-4-MACFLAP_NOTIF: Host 0050.56a1.22c3 in vlan 30 is flapping between port Gi1/0/7 and port Po1
（10:31 以降、新しいメッセージは出ていません）` : `*Dec 11 10:04:12: %SW_MATM-4-MACFLAP_NOTIF: Host 0050.56a1.22c3 in vlan 30 is flapping between port Gi1/0/7 and port Po1
*Dec 11 10:04:13: %SW_MATM-4-MACFLAP_NOTIF: Host 10f9.20cc.0a41 in vlan 30 is flapping between port Gi1/0/7 and port Po1
*Dec 11 10:04:15: %SW_MATM-4-MACFLAP_NOTIF: Host 0050.56a1.22c3 in vlan 30 is flapping between port Gi1/0/7 and port Po1
*Dec 11 10:04:16: %SW_MATM-4-MACFLAP_NOTIF: Host 3c52.82aa.0144 in vlan 30 is flapping between port Gi1/0/7 and port Po1`,
            'show interfaces Gi1/0/7 | include rate|broadcast': (a, s) => s.vars.shut ? `  5 minute input rate 3120000 bits/sec, 820 packets/sec
     12931 broadcasts (8812 multicasts)` : `  5 minute input rate 812331000 bits/sec, 1102345 packets/sec
     931023111 broadcasts (8812 multicasts)`,
            'show processes cpu | include CPU': (a, s) => s.vars.shut ? 'CPU utilization for five seconds: 9%/1%; one minute: 41%; five minutes: 63%' : 'CPU utilization for five seconds: 98%/71%; one minute: 97%; five minutes: 88%',
          },
        },
        'ACC-SW07': {
          suggest: ['show interfaces counters | include Port|Gi0/1[56]', 'show spanning-tree interface Gi0/15 detail', 'show spanning-tree summary', 'show running-config | include spanning-tree', 'show cdp neighbors'],
          outputs: {
            'show interfaces counters | include Port|Gi0/1[56]': (a, s) => s.vars.shut ? `Port            InOctets    InUcastPkts    InMcastPkts    InBcastPkts
Gi0/15          99211033          81223           1201          53012
Gi0/16          96231001          79101           1193        ${'---'} (shutdown)` : `Port            InOctets    InUcastPkts    InMcastPkts    InBcastPkts
Gi0/15      918822311010       81223001       12011203      892334110
Gi0/16      921133100221       79101992       11931022      901122831`,
            'show spanning-tree interface Gi0/15 detail': (a, s) => ` Port 15 (GigabitEthernet0/15) of VLAN0030 is designated forwarding
   Port path cost 4, Port priority 128, Port Identifier 128.15.
   The port is in the portfast edge mode
   ${s.vars.filter ? 'Bpdu filter is enabled by default' : s.vars.guard ? 'Bpdu guard is enabled by default' : ''}
   BPDU: sent ${s.vars.filter ? 0 : 1520}, received 0`,
            'show spanning-tree summary': (a, s) => `Switch is in rapid-pvst mode
Root bridge for: none
EtherChannel misconfig guard            is enabled
Portfast Default                        is disabled
PortFast BPDU Guard Default             is ${s.vars.guard ? 'enabled' : 'disabled'}
Portfast BPDU Filter Default            is ${s.vars.filter ? 'enabled' : 'disabled'}`,
            'show running-config | include spanning-tree': (a, s) => `spanning-tree mode rapid-pvst${s.vars.filter ? '\nspanning-tree portfast edge bpdufilter default' : ''}${s.vars.guard ? '\nspanning-tree portfast edge bpduguard default' : ''}
spanning-tree extend system-id
 spanning-tree portfast edge
 spanning-tree portfast edge`,
            'show cdp neighbors': `Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
CORE-SW01        Gig 0/1           151            R S I   C9300-48  Gig 1/0/7`,
            'show logging | include LINK': `*Dec 11 10:03:58: %LINK-3-UPDOWN: Interface GigabitEthernet0/15, changed state to up
*Dec 11 10:04:02: %LINK-3-UPDOWN: Interface GigabitEthernet0/16, changed state to up`,
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev !== 'ACC-SW07') return;
        if (/^int\S* gi0\/1[56] \/ shut\S*$/.test(full)) { sim.vars.shut = true; return; }
        if (/^int\S* gi0\/1 \/ shut\S*$/.test(full)) { sim.trapsHit.push('up'); return '⚠ Gi0/1 はコアへのアップリンクです。ループは止まりますが 3F 全体が断になります。'; }
        if (/^no sp\S* portf\S* (edge )?bpdufilter def\S*$/.test(full)) { sim.vars.filter = false; return; }
        if (/^sp\S* portf\S* (edge )?bpduguard def\S*$/.test(full)) { sim.vars.guard = true; return; }
      },
      fixes: [{ id: 'stop', test: s => s.vars.shut }, { id: 'guard', test: s => !s.vars.filter && s.vars.guard }],
    },
    tasks: [
      { kind: 'choice', title: 'ループ箇所の特定', q: 'CORE-SW01 のログとカウンタから分かることは？',
        options: ['Po1（コア間）でループしている', 'Gi1/0/7 の先（ACC-SW07 配下）でループが起き、同じ MAC が Gi1/0/7 と Po1 を行き来している', 'CORE-SW01 の CPU 故障', 'DHCP サーバの障害'],
        answer: 1, explain: '同じ MAC が複数ポートで交互に学習されるのはループの典型的な症状です。ブロードキャストが Gi1/0/7 から異常に多く入っているので、ACC-SW07 配下を調べます。' },
      { kind: 'multi', title: '原因', q: 'ACC-SW07 で確認できる原因をすべて選んでください。',
        options: ['会議室の Gi0/15 と Gi0/16 に大量のブロードキャストが入っている（2 ポートが会議室の先でつながっている）', 'BPDU Filter が既定で有効になっていて、エッジポートで BPDU を送受信していない', 'BPDU Guard が有効になっている', 'アップリンクのデュプレックス不一致'],
        answer: [0, 1], hint: '<code>show interfaces counters</code>、<code>show spanning-tree summary</code>、<code>show spanning-tree interface Gi0/15 detail</code>',
        explain: 'レイアウト変更で、会議室の床下ハブ等を介して 2 つの壁ポートがつながったと考えられます。通常は BPDU を受けて STP がブロックしますが、<b>BPDU Filter</b> が有効だと BPDU を送らず受けた BPDU も無視するため、ループが止まりません。' },
      { kind: 'fix', title: 'ループを止める', q: 'ループしている 2 ポートのうち 1 ポートを shutdown して、ストームを止めてください。',
        fixes: ['stop'], verify: { device: 'CORE-SW01', cmd: /^show (logging \| include macflap|interfaces gi1\/0\/7 \| include rate\|broadcast|processes cpu \| include cpu)$/, label: 'CORE-SW01 でログやブロードキャスト数が落ち着いたことを確認' }, noTrap: ['up'],
        explain: 'まず止血（ループ箇所の切り離し）。会議室の配線を物理的に直すのは、その後の現地対応です。' },
      { kind: 'fix', title: '再発防止', q: 'BPDU Filter の既定設定を外し、代わりにエッジポートで BPDU を受けたら err-disable にする設定（BPDU Guard の既定有効）を入れて保存してください。',
        fixes: ['guard'], save: 'ACC-SW07',
        explain: '<pre>no spanning-tree portfast edge bpdufilter default\nspanning-tree portfast edge bpduguard default</pre>BPDU Filter はループ防止の仕組みを止めるので、エッジポートに全面適用してはいけません。BPDU Guard なら、エッジポートにスイッチ（BPDU）が来た時点でポートを止められます。' },
    ],
    debrief: `<h3>ループ発生時の動き方</h3><ol><li>MACFLAP ログ・ブロードキャスト数・CPU 使用率でループを確認</li><li>MAC が行き来しているポートのうち「下流側」をたどる</li><li>原因ポートを shutdown して止血（アップリンクは止めない）</li><li>原因（配線・設定）を直してから戻す</li></ol><p>ストーム制御（<code>storm-control broadcast level</code>）を入れておくと、ループ時の被害を抑えられます。</p>`,
  };

  // ---------------------------------------------------------------- LAG のハッシュ偏り（iperf）
  const lagModel = (s) => ({ mbps: 2000, rtt: 0.4, server: 'BK-SRV01', lag: { members: 2, memberMbps: 1000, hash: s.vars.hash === 'l4' ? 'l4' : 'l3' } });
  const lagHash = {
    id: 'lag-hash-iperf', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: '2G の LAG なのにバックアップが 1G しか出ない',
    skills: ['LACP', 'ロードバランス (ハッシュ)', 'iperf3', '性能測定'],
    scenario: `
      <p>バックアップサーバ BK-SRV01 と NAS-01 の間は、DIST-SW01 経由で 1G×2 の LAG（Po2）で結んでいます。夜間バックアップが予定時間内に終わらず、利用者から「LAG を組んだのに 1G 分しか出ていないのでは」と問い合わせがありました。</p>
      <p>NAS-01（Linux）と BK-SRV01（Linux）、DIST-SW01 にログインできます。<b>iperf3</b> で実際のスループットを測り、原因を特定して改善してください。iperf3 はサーバ側で <code>iperf3 -s</code> を起動してから、クライアント側で <code>iperf3 -c</code> を実行します。</p>`,
    topology: `
   [NAS-01 10.20.0.11] ══ Po2 (Gi1/0/11, Gi1/0/12) ══ [DIST-SW01] ── 10G ── [BK-SRV01 10.20.0.50]`,
    cli: {
      vars: { hash: 'l3' },
      devices: {
        'NAS-01': {
          type: 'linux', prompt: 'admin@nas-01:~',
          iperf: { ip: '10.20.0.11', targets: { '10.20.0.50': (s) => lagModel(s) } },
          outputs: {
            'ip -br addr': `bond0   UP   10.20.0.11/24\neno1    UP\neno2    UP`,
            'cat /proc/net/bonding/bond0': `Bonding Mode: IEEE 802.3ad Dynamic link aggregation
Transmit Hash Policy: layer3+4 (1)
MII Status: up
Slave Interface: eno1   Speed: 1000 Mbps  Aggregator ID: 1
Slave Interface: eno2   Speed: 1000 Mbps  Aggregator ID: 1`,
          },
        },
        'BK-SRV01': {
          type: 'linux', prompt: 'root@bk-srv01:~',
          iperf: { ip: '10.20.0.50', targets: {} },
          outputs: { 'ip -br addr': `ens1f0   UP   10.20.0.50/24` },
        },
        'DIST-SW01': {
          suggest: ['show etherchannel summary', 'show etherchannel load-balance', 'show interfaces Gi1/0/11 | include rate', 'show interfaces Gi1/0/12 | include rate'],
          outputs: {
            'show etherchannel summary': `Flags:  D - down        P - bundled in port-channel
        U - in use      S - Layer2
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
2      Po2(SU)         LACP      Gi1/0/11(P) Gi1/0/12(P)`,
            'show etherchannel load-balance': (a, s) => `EtherChannel Load-Balancing Configuration:
        ${s.vars.hash === 'l4' ? 'src-dst-mixed-ip-port' : 'src-dst-ip'}

EtherChannel Load-Balancing Addresses Used Per-Protocol:
Non-IP: Source XOR Destination MAC address
  IPv4: ${s.vars.hash === 'l4' ? 'Source XOR Destination IP address and TCP/UDP (layer-4) port number' : 'Source XOR Destination IP address'}`,
            'show interfaces Gi1/0/11 | include rate': (a, s) => s.vars.lastIperf ? `  5 minute input rate ${s.vars.lagMembersUsed === 2 || s.vars.lastIperf.P === 1 ? Math.round(Math.min(s.vars.lastIperf.mbps, 1000) * (s.vars.lagMembersUsed === 2 ? 0.5 : 1) * 1e6) : 0} bits/sec` : '  5 minute input rate 0 bits/sec',
            'show interfaces Gi1/0/12 | include rate': (a, s) => s.vars.lastIperf ? `  5 minute input rate ${s.vars.lagMembersUsed === 2 ? Math.round(Math.min(s.vars.lastIperf.mbps, 2000) * 0.5 * 1e6) : 0} bits/sec` : '  5 minute input rate 0 bits/sec',
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev === 'DIST-SW01' && /^port-c\S* load-b\S* src-dst-(mixed-ip-port|port|ip-port)$/.test(full)) { sim.vars.hash = 'l4'; return; }
        if (dev === 'DIST-SW01' && /^port-c\S* load-b\S* /.test(full)) { sim.vars.hash = 'l3'; return; }
      },
      fixes: [{ id: 'hash', test: s => s.vars.hash === 'l4' }],
    },
    tasks: [
      { kind: 'input', title: '現状の測定', q: 'BK-SRV01 で <code>iperf3 -s</code> を起動し、NAS-01 から <b>並列 4 ストリーム</b>（<code>-P 4</code>）で測ってください。[SUM] の sender は約何 Mbps でしたか？（整数、±10% で判定）',
        placeholder: '例: 1500', check: v => { const n = parseFloat(v); return n > 850 && n < 1050 ? true : '測定結果の [SUM] 行（sender）の Bitrate を入力します。iperf3 -c 10.20.0.50 -P 4'; },
        answerText: '約 940〜970 Mbps（1G 1 本分）', explain: '並列 4 本にしても 1G 分しか出ていません。DIST-SW01 の各メンバーの rate を見ると、片方の Gi だけに流れていることが分かります。' },
      { kind: 'choice', title: '原因', q: '原因として正しいものは？',
        options: ['LACP のメンバーが 1 本 suspended になっている', 'ハッシュが送信元/宛先 IP のみ（src-dst-ip）で、NAS→BK の通信は IP の組が 1 つしかないため全ストリームが同じメンバーに載る', 'BK-SRV01 の NIC が 1G', 'iperf3 の不具合'],
        answer: 1, hint: '<code>show etherchannel load-balance</code>',
        explain: 'LAG は 1 フローを分割しません。ハッシュに使う要素（IP / ポート）が同じなら同じメンバーに載ります。サーバ間の 1 対 1 通信では、IP だけのハッシュでは分散しません。' },
      { kind: 'fix', title: '改善と再測定', q: 'L4 ポート番号もハッシュに含めるよう変更し、もう一度 <code>-P 4</code> で測って 2 本とも使われることを確認してください。',
        fixes: ['hash'], verify: { device: 'NAS-01', cmd: /^iperf3 -c 10\.20\.0\.50 .*-p [2-9]/i, label: 'NAS-01 で <code>iperf3 -c 10.20.0.50 -P 4</code> を再実行' },
        explain: '<pre>port-channel load-balance src-dst-mixed-ip-port</pre>（機種によりキーワードは異なります）ハッシュの偏りは確率的なので、ストリーム数が少ないと 2 本にきれいに分かれないこともあります。' },
      { kind: 'choice', title: '1 ストリームの上限', q: 'ハッシュ変更後でも、<code>-P 1</code>（1 ストリーム）で測ると何 Mbps 程度になりますか？',
        options: ['約 1,900 Mbps', '約 940 Mbps', '約 470 Mbps', '測定できない'],
        answer: 1, explain: '1 フローは 1 本のメンバーにしか載らないため、上限はメンバー 1 本分です。バックアップソフトの並列ストリーム数を増やす（マルチストリーム化）のもセットで検討します。' },
    ],
    debrief: `<h3>LAG の性能を測るときの注意</h3><ul><li>1 フローの上限はメンバー 1 本分。合計帯域を測るには並列ストリーム（<code>-P</code>）や複数の送信元が必要。</li><li>ハッシュは両方向で別々に決まる（スイッチの送信側の設定が効く）。サーバ側の bond の Transmit Hash Policy も確認する。</li><li>iperf3 の結果と、スイッチ側メンバーごとの rate を突き合わせると、偏りが分かる。</li></ul>`,
  };

  // ---------------------------------------------------------------- スタック / MC-LAG 設計
  const stackDesign = {
    id: 'stack-mlag-design', stage: 2, level: 4, type: 'design', time: '35分',
    title: 'コア更改: スタックか MC-LAG（vPC 等）かを決める',
    skills: ['スタック', 'MC-LAG', '二重化設計', 'メンテナンス性'],
    scenario: `
      <p>本社コア（現行は STP でブロッキングする 2 台構成）を更改します。要件は次のとおりです。</p>
      <ul><li>コア 1 台の故障・<b>ソフトウェア更新</b>で、業務通信が 1 秒以上止まらないこと（更新は月 1 回程度、平日夜間に実施）</li>
      <li>アクセススイッチ 40 台は各 2 本のアップリンクを両方使いたい（STP のブロッキングをなくす）</li>
      <li>運用担当は 3 名。設定・監視対象はなるべく少なくしたい</li>
      <li>コア 2 台は同じラック列の隣接ラックに設置</li></ul>`,
    tasks: [
      { kind: 'multi', title: '方式の比較', q: 'スタック（StackWise 等）と MC-LAG（vPC / MLAG 等）の比較として正しいものをすべて選んでください。',
        options: ['スタックは制御プレーンが 1 つで、設定・管理対象が 1 台に見える', 'MC-LAG は 2 台がそれぞれ独立した制御プレーンを持つ', 'スタックのソフトウェア更新は、方式によってはスタック全体の再起動（全断）が必要になる', 'MC-LAG ではアクセス側から見て 2 台のコアへの LAG が組めない'],
        answer: [0, 1, 2], explain: 'MC-LAG はアクセス側から 1 つの LAG に見える（2 台にまたがる LAG を組める）のが特徴です。スタックは管理が楽な反面、更新方式（ISSU 対応の有無）によっては全メンバーの再起動が必要です。' },
      { kind: 'choice', title: '要件に合う方式', q: '要件「月 1 回のソフトウェア更新で 1 秒以上止めない」を確実に満たしやすいのは？',
        options: ['ISSU 非対応のスタック', 'MC-LAG（1 台ずつ更新し、もう 1 台で通信を継続）', 'STP の 2 台構成のまま', 'コアを 1 台にしてホットスタンバイ機を置く'],
        answer: 1, explain: 'MC-LAG は 1 台ずつ独立して再起動できるため、更新中ももう 1 台で通信を継続できます。管理対象が増えるデメリットは、設定の自動化やテンプレート化で補います。' },
      { kind: 'multi', title: 'MC-LAG の設計で決めること', q: 'MC-LAG を採用する場合に、設計で必ず決めておくべき事項をすべて選んでください。',
        options: ['ピアリンクの帯域と本数（片側のアップリンク障害時にピアリンクを通る量を見込む）', 'ピアキープアライブの経路（ピアリンクとは別経路にし、スプリットブレインを防ぐ）', '片側にしかつながらない機器（オーファンポート）の扱い', 'STP は不要なので全ポートで無効化する'],
        answer: [0, 1, 2], explain: 'STP は MC-LAG でも誤配線時の保険として有効のままにします。ピアリンク断時にどちらが役割を譲るか、キープアライブ断との組み合わせで動作を確認しておくことが重要です。' },
      { kind: 'choice', title: 'ピアリンクの媒体', q: '隣接ラックのコア間（約 5m）を 100G ×2 のピアリンクで結びます。媒体として一般的で費用が抑えられるのは？',
        options: ['100G-LR4 光モジュール + SMF', '100G DAC（ダイレクトアタッチ銅ケーブル）または AOC', 'Cat6A UTP', '100G-ZR'],
        answer: 1, explain: '数 m なら DAC / AOC が安価で消費電力も小さいです。ラック間で 10m を超える、配線経路が長い場合は SR4 などの光を選びます。' },
      { kind: 'design', title: '方式設計のまとめ', q: '採用方式と理由、MC-LAG の構成要素（ピアリンク、キープアライブ、アクセス側 LAG、FHRP の扱い）、更新手順の概要を箇条書きでまとめてください。',
        points: [
          { label: 'MC-LAG（vPC/MLAG）を採用し、理由に無停止更新を挙げている', kw: /(mc-?lag|vpc|mlag)/i },
          { label: 'ピアリンクの帯域・冗長（複数本）', kw: /ピアリンク|peer-?link/i },
          { label: 'キープアライブを別経路にする', kw: /キープアライブ|keepalive|keep-alive/i },
          { label: 'アクセス側はコア 2 台にまたがる LAG（LACP）', kw: /(lacp|lag|ポートチャネル|port-?channel)/i },
          { label: 'FHRP（HSRP/VRRP）の両系アクティブ、またはゲートウェイの扱い', kw: /(hsrp|vrrp|fhrp|ゲートウェイ|gw)/i },
          { label: '1 台ずつ更新し、切替・切り戻りを確認する手順', kw: /(1台ずつ|一台ずつ|片系|順番|ローリング)/ },
          { label: 'STP は保険として有効のまま', kw: /stp|スパニング/i },
        ],
        model: `<ul><li>方式: MC-LAG。月次更新を 1 台ずつ行い通信を止めないため。管理対象 2 台は設定テンプレートと構成管理で補う。</li><li>ピアリンク: 100G×2（片系アップリンク障害時の迂回量を見込む）。DAC で隣接ラック間を接続。</li><li>キープアライブ: 管理ネットワーク経由（ピアリンクと別経路）。</li><li>アクセス: 各アクセスから両コアへ 1 本ずつ、LACP で 1 つの LAG。</li><li>GW: HSRP/VRRP は MC-LAG の両系フォワーディング機能（peer-gateway 等）を使う。</li><li>STP は誤配線対策として有効。コアをルートに設定。</li><li>更新手順: 待機側から更新 → 切替試験 → もう一方を更新 → 切り戻り確認。各段階で連続 ping とセッション維持を確認。</li></ul>` },
    ],
    debrief: `<h3>方式選定の考え方</h3><ul><li>「管理のしやすさ（スタック）」と「無停止更新・障害の独立性（MC-LAG）」はトレードオフ。要件の優先度で決める。</li><li>選ばなかった方式とその理由も設計書に残すと、レビューや将来の更改で役に立つ。</li><li>MC-LAG は、ピアリンク断・キープアライブ断・片系再起動の組み合わせ試験が必須。</li></ul>`,
  };

  NW.addLabs([findPort, portsec, fiber, ipv6, loop, lagHash, stackDesign]);
})();
