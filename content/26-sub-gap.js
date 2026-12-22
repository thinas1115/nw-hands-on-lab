// スキルツリーのサブの空の節の課題（Issue #135）: Port Security・MACsec・CoPP・SD-WAN・EIGRP・マルチキャスト
// 中身は docs/research/ の調査メモ（l2/l2-sec・sec/sec-macsec・sec/sec-copp・rt/wan-sdwan・rt/rt-eigrp・rt/rt-mcast）
(function () {
  const P = CLI.pat;
  const iosPing = (dst, ok) => `Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to ${dst}, timeout is 2 seconds:
${ok ? '!!!!!' : '.....'}
Success rate is ${ok ? '100 percent (5/5), round-trip min/avg/max = 1/2/4 ms' : '0 percent (0/5)'}`;

  // ================================================================ l2-sec（Port Security）: IP 電話の後ろの PC だけ通信できない
  const psOn = a => a.has('max');
  const psIf = a => `Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : ${psOn(a) ? 2 : 1}
Total MAC Addresses        : ${psOn(a) ? 2 : 1}
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 0
Last Source Address:Vlan   : ${psOn(a) ? '6c4b.9012.3c41:10' : '6c4b.9012.3c41:10'}
Security Violation Count   : 184`;
  const psLab = {
    id: 'portsec-phone-max1', stage: 2, level: 2, type: 'trouble', time: '20分',
    title: 'IP 電話を置いた席で、電話の後ろの PC だけが通信できない',
    skills: ['Port Security', 'violation restrict', '音声 VLAN', 'MAC アドレスの表'],
    scenario: `
      <p>3 階の席 3F-12 に IP 電話を新しく置き、PC は電話の PC ポートにつなぎ替えました。電話は通話できますが、PC は IP アドレスを受け取れず、通信できません。</p>
      <p>この席はスイッチ 3F-SW1 の Gi1/0/12 です。ポートのランプは点いていて、err-disabled にもなっていません。3F-SW1 にログインできます。同じフロアで以前から電話を使っている席（Gi1/0/11 など）は問題ありません。</p>`,
    topology: `
   [PC 6c4b.9012.3c41] ── [IP 電話 00d7.8f21.0a12] ── Gi1/0/12 [3F-SW1]（データ VLAN 10・音声 VLAN 110）── CORE1`,
    cli: {
      devices: {
        '3F-SW1': {
          suggest: ['show interfaces status | include Gi1/0/12', 'show port-security interface Gi1/0/12', 'show mac address-table interface Gi1/0/12', 'show logging | include PSECURE', 'show running-config interface Gi1/0/12', 'show running-config interface Gi1/0/11'],
          outputs: {
            'show interfaces status': `Port         Name               Status       Vlan       Duplex  Speed Type
Gi1/0/11     3F-11              connected    10         a-full a-1000 10/100/1000BaseTX
Gi1/0/12     3F-12              connected    10         a-full a-1000 10/100/1000BaseTX`,
            'show port-security interface Gi1/0/12': psIf,
            'show port-security': a => `Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action
                (Count)       (Count)          (Count)
---------------------------------------------------------------------------
     Gi1/0/11              2            2                  0         Restrict
     Gi1/0/12              ${psOn(a) ? 2 : 1}            ${psOn(a) ? 2 : 1}                184         Restrict
---------------------------------------------------------------------------`,
            'show mac address-table interface Gi1/0/12': a => `          Mac Address Table
-------------------------------------------

Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
${psOn(a) ? ' 10    6c4b.9012.3c41    STATIC      Gi1/0/12\n' : ''} 110    00d7.8f21.0a12    STATIC      Gi1/0/12
Total Mac Addresses for this criterion: ${psOn(a) ? 2 : 1}`,
            'show logging': `%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address 6c4b.9012.3c41 on port GigabitEthernet1/0/12.
%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address 6c4b.9012.3c41 on port GigabitEthernet1/0/12.`,
            'show running-config interface Gi1/0/12': a => `Building configuration...

Current configuration : 262 bytes
!
interface GigabitEthernet1/0/12
 description 3F-12
 switchport access vlan 10
 switchport mode access
 switchport voice vlan 110
${psOn(a) ? ' switchport port-security maximum 2\n' : ''} switchport port-security violation restrict
 switchport port-security
 spanning-tree portfast
end`,
            'show running-config interface Gi1/0/11': `Building configuration...

Current configuration : 298 bytes
!
interface GigabitEthernet1/0/11
 description 3F-11
 switchport access vlan 10
 switchport mode access
 switchport voice vlan 110
 switchport port-security maximum 2
 switchport port-security violation restrict
 switchport port-security
 spanning-tree portfast
end`,
          },
        },
      },
      fixes: [{ id: 'max', device: '3F-SW1', any: [P('interface gi1/0/12 / switchport port-security maximum 2'), P('interface gi1/0/12 / switchport port-security maximum 3')] }],
    },
    tasks: [
      { kind: 'input', title: '許可している数', q: '<code>show port-security interface Gi1/0/12</code> を実行し、Maximum MAC Addresses の値を書いてください。',
        placeholder: '例: 4', accept: [/^1$/], answerText: '1',
        explain: 'このポートで学習してよい MAC アドレスは 1 つです。設定に <code>maximum</code> の行がないのは、既定値の 1 のままだからです（既定値は running-config に表示されません）。' },
      { kind: 'choice', title: '何が起きているか', q: 'ポートは Secure-up で、Security Violation Count が増えています。<code>show mac address-table interface Gi1/0/12</code> と合わせて、正しいものは？',
        options: ['ポートが err-disabled になり、電話も PC も止まっている', '電話の MAC アドレス（音声 VLAN 110）で上限の 1 に達し、2 台目の PC の MAC アドレスのフレームが違反として破棄されている（restrict なのでポートは止まらない）', 'PC のケーブルが不良で、リンクが上がっていない', 'DHCP サーバが止まっている'],
        answer: 1, hint: 'Violation Mode と、MAC アドレスの表に載っている VLAN を見ます。',
        explain: '表には電話の 00d7.8f21.0a12（VLAN 110）だけがあり、PC の 6c4b.9012.3c41 はありません。ログの PSECURE_VIOLATION は PC の MAC アドレスです。restrict は違反したフレームを破棄してログとカウンタを残し、ポートは止めません。そのため電話だけが使えます。' },
      { kind: 'locate', title: '原因の特定', q: '原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: '3F-SW1', where: [/gi\S*1\/0\/12|3f-12/i, /maximum|最大|上限|1/i],
        answerText: '3F-SW1 の Gi1/0/12 の Port Security の maximum が既定の 1 のまま。電話の後ろに PC をつなぐ席なので 2 が要る（Gi1/0/11 は 2）',
        explain: '電話を置いた席の Gi1/0/11 には <code>switchport port-security maximum 2</code> がありますが、Gi1/0/12 にはありません。電話の追加の作業で、ポートの設定を電話の席の標準にそろえなかったのが原因です。' },
      { kind: 'fix', title: '修正', q: 'Gi1/0/12 で学習してよい MAC アドレスの数を、電話と PC の 2 つにして保存してください。<code>show port-security interface Gi1/0/12</code> で確かめます。',
        fixes: ['max'], verify: { device: '3F-SW1', cmd: /^sh\S* port-sec\S* int\S* g\S*1\/0\/12$/i, label: '<code>show port-security interface Gi1/0/12</code>' }, save: '3F-SW1',
        explain: '<pre>interface GigabitEthernet1/0/12\n switchport port-security maximum 2</pre>Maximum と Total が 2 になり、PC の MAC アドレスが VLAN 10 で学習されます。PC は DHCP でアドレスを受け取れます。' },
      { kind: 'choice', title: '違反時の動作', q: 'もしこのポートの Violation Mode が既定の shutdown だったら、どうなっていましたか？',
        options: ['今と同じく PC だけが通信できない', 'PC のフレームで違反した時点でポートが err-disabled になり、電話も止まる', '違反を無視して PC も通信できる', 'ログが出ない'],
        answer: 1, explain: 'shutdown（既定）はポートを err-disabled にします。restrict は違反したフレームを破棄してログとカウンタを残し、protect は破棄だけでログを残しません（調査メモ l2-sec）。restrict では「ポートは up なのに一部の端末だけ通信できない」形で現れるので、<code>show port-security</code> の Violation Count を見ます。' },
    ],
  };

  // ================================================================ sec-macsec: 別棟のスイッチを交換したら、MKA が Init のまま
  const msOn = a => a.has('key');
  const mkaSum = (who, a) => `Total MKA Sessions....... 1
      Secured Sessions... ${msOn(a) ? 1 : 0}
      Pending Sessions... ${msOn(a) ? 0 : 1}

====================================================================================================
Interface      Local-TxSCI         Policy-Name      Inherited         Key Server
Port-ID        Peer-RxSCI          MACsec-Peers     Status            CKN
====================================================================================================
Te1/1/1        ${who === 'CORE1' ? '70b3.171e.b282/002a' : 'a0f8.4911.07c3/0019'} MKA-POL          NO                ${who === 'CORE1' ? 'YES' : 'NO'}
${who === 'CORE1' ? '42' : '25'}             ${msOn(a) ? (who === 'CORE1' ? 'a0f8.4911.07c3/0019' : '70b3.171e.b282/002a') : '0000.0000.0000/0000'} ${msOn(a) ? 1 : 0}                ${(msOn(a) ? 'Secured' : 'Init').padEnd(18)}${who === 'CORE1' || msOn(a) ? '01' : '1'}`;
  const msLab = {
    id: 'macsec-ckn-mismatch', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: '別棟のスイッチを交換したら、建物の間の MACsec がつながらない',
    skills: ['MACsec', 'MKA', 'CKN・CAK', '故障機の交換'],
    scenario: `
      <p>本館のコアスイッチ CORE1 と別棟 2 のスイッチ BLD2-SW1 の間の光ファイバ（両端 Te1/1/1）は、事前共有鍵の MACsec で暗号化しています。昨夜、故障した BLD2-SW1 を同じ機種の保守品に交換し、作業者が設定を手で入れ直しました。</p>
      <p>交換の後、別棟 2 の端末から本館のサーバに通信できません。Te1/1/1 のリンクは両端とも up です。CORE1 と BLD2-SW1 にログインできます。鍵の値（CAK）は保管庫の値と同じことを確かめてあります。</p>`,
    topology: `
   [CORE1] Te1/1/1 ── 光ファイバ（MACsec、PSK）── Te1/1/1 [BLD2-SW1] ── 別棟 2 の端末`,
    cli: {
      devices: {
        'CORE1': {
          suggest: ['show mka sessions', 'show mka sessions interface Te1/1/1 detail', 'show running-config | section key chain', 'ping 10.2.255.2'],
          outputs: {
            'show mka sessions': a => mkaSum('CORE1', a),
            'show mka sessions interface Te1/1/1 detail': a => `MKA Detailed Status for MKA Session
===================================
Status: ${msOn(a) ? 'SECURED - Secured MKA Session with MACsec' : 'INITIALIZING - Searching for Peer'}

Local Tx-SCI............. 70b3.171e.b282/002a
Interface MAC Address.... 70b3.171e.b282
MKA Port Identifier...... 42
Interface Name........... TenGigabitEthernet1/1/1
CAK Name (CKN)........... 01
Member Identifier (MI)... 4D51A1F0C3B2A9E871D10E27
Message Number (MN)...... ${msOn(a) ? 1893 : 2210}
Key Server............... YES
MKA Cipher Suite......... GCM-AES-256

Live Peers List: ${msOn(a) ? '1 peer' : 'Empty'}`,
            'show running-config | section key chain': `key chain MKA-KEY macsec
 key 01
  cryptographic-algorithm aes-256-cmac
  key-string 7 <暗号化された値>`,
            'ping 10.2.255.2': a => iosPing('10.2.255.2', msOn(a)),
          },
        },
        'BLD2-SW1': {
          suggest: ['show mka sessions', 'show running-config | section key chain', 'show running-config interface Te1/1/1'],
          outputs: {
            'show mka sessions': a => mkaSum('BLD2-SW1', a),
            'show running-config | section key chain': a => msOn(a) ? `key chain MKA-KEY macsec
 key 01
  cryptographic-algorithm aes-256-cmac
  key-string 7 <暗号化された値>` : `key chain MKA-KEY macsec
 key 1
  cryptographic-algorithm aes-256-cmac
  key-string 7 <暗号化された値>`,
            'show running-config interface Te1/1/1': `Building configuration...

Current configuration : 168 bytes
!
interface TenGigabitEthernet1/1/1
 no switchport
 ip address 10.2.255.2 255.255.255.252
 macsec network-link
 mka policy MKA-POL
 mka pre-shared-key key-chain MKA-KEY
end`,
          },
        },
      },
      // key chain の中の key はこのシミュレータではサブモードにならないので、BLD2-SW1 の設定の行を順に見る
      fixes: [{ id: 'key', device: 'BLD2-SW1', test: sim => {
        const L = sim.log.filter(l => l.dev === 'BLD2-SW1' && l.mode === 'config').map(l => l.line);
        const k = L.findIndex(l => /^key 01$/.test(l));
        return k >= 0 && L.slice(k + 1).some(l => /^key-string /.test(l));
      } }],
    },
    tasks: [
      { kind: 'choice', title: 'どの段で止まっているか', q: '両端で <code>show mka sessions</code> を実行してください。分かることとして正しいものは？',
        options: ['リンクが down で、光ファイバの断線', 'MKA の Status が Init のままで、相手（Peer）が見つかっていない。鍵（CAK）か鍵名（CKN）が両端で一致していない', '暗号化はできていて、ルーティングの問題', 'BLD2-SW1 が鍵サーバになっていない'],
        answer: 1, hint: 'Status と MACsec-Peers、Peer-RxSCI の欄を見ます。',
        explain: 'リンクは up ですが、Status は Init、MACsec-Peers は 0、Peer-RxSCI は 0000.0000.0000 です。MKA は CKN と CAK が一致した相手としかセッションを作らないので、相手が見つかりません。' },
      { kind: 'input', title: '食い違い', q: '両端の <code>show mka sessions</code> の CKN の欄を比べてください。BLD2-SW1 の CKN の値を書いてください。',
        placeholder: '例: 0A', accept: [/^1$/], answerText: '1',
        explain: 'CORE1 の CKN は 01、BLD2-SW1 は 1 です。保守品に入れ直したとき、鍵チェーンの key の番号（CKN）を <code>key 1</code> と書いています。CKN は 16 進数の文字列として比べるので、01 と 1 は別の鍵名です（鍵の 0 埋めの扱いが機種で違う例もある、Cisco の文書）。' },
      { kind: 'fix', title: '修正', q: 'BLD2-SW1 の鍵チェーン MKA-KEY を、CORE1 と同じ鍵名 01（同じ鍵の値、aes-256-cmac）にして保存してください。CORE1 から <code>ping 10.2.255.2</code> で確かめます。',
        fixes: ['key'], verify: { device: 'CORE1', cmd: /^ping 10\.2\.255\.2$/i, label: 'CORE1 で <code>ping 10.2.255.2</code>' }, save: 'BLD2-SW1',
        explain: '<pre>key chain MKA-KEY macsec\n no key 1\n key 01\n  cryptographic-algorithm aes-256-cmac\n  key-string &lt;保管庫の値&gt;</pre>Status が Secured になり、Peer-RxSCI に相手の値が入ります。暗号化されたフレームをやり取りできるようになり、ping が通ります。' },
      { kind: 'choice', title: '交換の手順', q: '同じことを起こさないために、交換の手順に入れることとして最も適切なものは？',
        options: ['MACsec をやめる', '交換前の機器の設定のバックアップから鍵チェーンを含む設定を戻し、交換後の確認項目に両端の <code>show mka sessions</code> の Status: Secured を入れる', 'リンクの up だけを確かめる', '鍵の値を手順書に平文で書いておく'],
        answer: 1, explain: 'MACsec の区間はリンクが up でも、MKA が Secured にならないと通信できません。設定は手で入れ直さずバックアップから戻し（鍵の値は保管庫の手順で入れる）、確認の項目に Status と Live Peer を入れます。' },
      { kind: 'multi', title: 'MTU', q: 'この区間を MACsec にするとき、MTU について確かめることをすべて選んでください。',
        options: ['フレームが最大 32 バイト増えることを、リンクの MTU に見込む', '両端の IF の MTU を同じにする', 'MACsec を入れると MTU が自動で小さくなるので何もしない', '大きいパケット（DF ビット付きの ping）が通るかを試す'],
        answer: [0, 1, 3], explain: 'SecTAG と ICV で、1 フレームに最大 32 バイト増えます（Cisco の文書）。MTU に余裕がないと、小さいパケットは通るのに大きいパケットだけ落ちます。' },
    ],
  };

  // ================================================================ sec-copp: CoPP の class-default を破棄にしたら、NTP の同期が切れた
  const cpOn = a => a.has('ntp');
  const cpPol = a => `Control Plane

  Service-policy input: COPP

    Class-map: COPP-BGP (match-any)
      18311 packets, 1462980 bytes
      5 minute offered rate 1000 bps
      Match: access-group name COPP-BGP

    Class-map: COPP-OSPF (match-any)
      9421 packets, 753680 bytes
      5 minute offered rate 1000 bps
      Match: access-group name COPP-OSPF

    Class-map: COPP-MGMT (match-any)
      ${cpOn(a) ? '4127 packets, 412306' : '3988 packets, 401218'} bytes
      5 minute offered rate 1000 bps
      Match: access-group name COPP-MGMT

    Class-map: COPP-ICMP (match-any)
      12045 packets, 963600 bytes
      5 minute offered rate 2000 bps, drop rate 0000 bps
      Match: access-group name COPP-ICMP
      police:
          cir 500000 bps, bc 15625 bytes
        conformed 12045 packets, 963600 bytes; actions:
          transmit
        exceeded 0 packets, 0 bytes; actions:
          drop

    Class-map: class-default (match-any)
      ${cpOn(a) ? 612 : 488} packets, ${cpOn(a) ? 48960 : 39040} bytes
      5 minute offered rate 0000 bps, drop rate 0000 bps
      Match: any
      drop`;
  const cpLab = {
    id: 'copp-ntp-class-default', stage: 2, level: 2, type: 'trouble', time: '25分',
    title: 'CoPP の既定のクラスを破棄にしたら、ルータの時刻がずれ始めた',
    skills: ['CoPP', 'class-default', 'NTP', '自分宛ての通信の洗い出し'],
    scenario: `
      <p>本社のインターネット接続ルータ HQ-R1 に CoPP を入れる作業の最終段で、<code>class-default</code> を <code>drop</code>（破棄）に変えました。BGP・OSPF・SSH・SNMP は変更の後も問題ありません。</p>
      <p>翌日、監視の担当から「HQ-R1 の syslog の時刻が、ほかの機器と 2 秒ずれている」と連絡がありました。HQ-R1 は社内の NTP サーバ 10.0.99.10 と同期する設定です。HQ-R1 にログインできます。作業の記録では、手順の 1 段目（全部許可して数える）は 1 時間だけ行い、すぐに次の段に進んでいます。</p>`,
    topology: `
   ISP（BGP 203.0.113.1）── [HQ-R1]（control-plane に COPP）── CORE1（OSPF）── 管理セグメント 10.0.99.0/24（NTP 10.0.99.10）`,
    cli: {
      devices: {
        'HQ-R1': {
          suggest: ['show ntp status', 'show ntp associations', 'show policy-map control-plane', 'show ip access-lists COPP-MGMT', 'show running-config | section policy-map COPP'],
          outputs: {
            'show ntp status': a => cpOn(a) ? `Clock is synchronized, stratum 3, reference is 10.0.99.10
nominal freq is 250.0000 Hz, actual freq is 249.9989 Hz, precision is 2**10
ntp uptime is 9134600 (1/100 of seconds), resolution is 4000` : `Clock is unsynchronized, stratum 16, no reference clock
nominal freq is 250.0000 Hz, actual freq is 249.9989 Hz, precision is 2**10
ntp uptime is 9126400 (1/100 of seconds), resolution is 4000`,
            'show ntp associations': a => `
  address         ref clock       st   when   poll reach  delay  offset   disp
${cpOn(a) ? '*~10.0.99.10      133.243.238.164  2     12     64     3  1.204  -0.311  2.113' : ' ~10.0.99.10      .INIT.          16      -   1024     0  0.000   0.000 15937.'}
 * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured`,
            'show policy-map control-plane': cpPol,
            'show ip access-lists COPP-MGMT': a => `Extended IP access list COPP-MGMT
    10 permit tcp 10.0.99.0 0.0.0.255 any eq 22 (3611 matches)
    20 permit udp 10.0.99.0 0.0.0.255 any eq snmp (377 matches)${cpOn(a) ? '\n    30 permit udp host 10.0.99.10 any eq ntp (139 matches)' : ''}`,
            'show running-config | section policy-map COPP': `policy-map COPP
 class COPP-BGP
 class COPP-OSPF
 class COPP-MGMT
 class COPP-ICMP
  police 500000 conform-action transmit  exceed-action drop
 class class-default
  drop`,
            'show running-config | include ntp': 'ntp server 10.0.99.10',
          },
        },
      },
      fixes: [{ id: 'ntp', device: 'HQ-R1', any: [/^ip access-list extended copp-mgmt \/ (\d+ )?permit udp (host 10\.0\.99\.10|10\.0\.99\.0 0\.0\.0\.255) (eq (ntp|123) )?any eq (ntp|123)$/, /^ip access-list extended copp-mgmt \/ (\d+ )?permit udp (host 10\.0\.99\.10|10\.0\.99\.0 0\.0\.0\.255) eq (ntp|123) any( eq (ntp|123))?$/] }],
    },
    tasks: [
      { kind: 'choice', title: '時刻の状態', q: '<code>show ntp status</code> と <code>show ntp associations</code> を実行してください。分かることとして正しいものは？',
        options: ['同期していて、NTP サーバの時刻がずれている', 'HQ-R1 は NTP サーバと同期できていない（unsynchronized、reach 0）。NTP サーバからの応答が届いていない', 'NTP の設定がない', 'stratum 3 で正常'],
        answer: 1, hint: 'reach は直近 8 回の問い合わせの結果を 8 進数で表した値です。0 は 1 回も応答がないことを示します。',
        explain: 'Clock is unsynchronized、ref clock は .INIT.、reach 0 です。ルータは問い合わせを送っていますが、応答を受けていません。ほかの通信は問題ないので、HQ-R1 自身に届く NTP の応答だけが止まっていると考えます。' },
      { kind: 'choice', title: 'どこで破棄されているか', q: '<code>show policy-map control-plane</code> と <code>show ip access-lists COPP-MGMT</code> を見てください。NTP の応答はどうなっていますか？',
        options: ['COPP-ICMP の police で破棄されている', 'どのクラスの ACL にも NTP（UDP 123）がないので class-default に入り、drop で破棄されている', 'COPP-MGMT で許可されている', 'CoPP は通過する通信にだけ効くので関係ない'],
        answer: 1, explain: 'NTP サーバ 10.0.99.10 からの UDP 123 は、COPP-MGMT の ACL（SSH・SNMP だけ）にも一致せず、class-default に入ります。class-default は drop なので、CPU に届く前に破棄されます。class-default のパケット数は増えています。' },
      { kind: 'fix', title: '修正', q: 'COPP-MGMT の ACL に、NTP サーバ 10.0.99.10 からの NTP（UDP 123）を許可する行を足して保存してください。<code>show ntp associations</code> で確かめます。',
        fixes: ['ntp'], verify: { device: 'HQ-R1', cmd: /^sh\S* ntp ass\S*$/i, label: '<code>show ntp associations</code>' }, save: 'HQ-R1',
        explain: '<pre>ip access-list extended COPP-MGMT\n permit udp host 10.0.99.10 any eq ntp</pre>NTP の応答が COPP-MGMT に入り、reach が 0 から増え、* が付いて同期します。' },
      { kind: 'multi', title: 'ほかの漏れ', q: 'HQ-R1 が受ける自分宛ての通信のうち、この CoPP でまだ class-default に入りそうなものをすべて選んでください（HQ-R1 は RADIUS で管理ログインを認証し、syslog を送っている）。',
        options: ['RADIUS サーバからの応答', 'syslog（HQ-R1 から送るだけで、応答はない）', 'DNS の応答（HQ-R1 が名前を引く場合）', '通過するインターネットの通信'],
        answer: [0, 2], explain: 'HQ-R1 が問い合わせて応答を受ける通信（RADIUS・DNS・NTP など）は、応答が自分宛てになるのでクラスが要ります。syslog は送るだけです。通過する通信には CoPP は適用されません（RFC 6192）。' },
      { kind: 'order', title: '入れ方の順', q: 'CoPP を入れる手順を、漏れを見つけられる順に並べてください。',
        items: ['自分宛ての通信（ルーティング・管理・時刻・認証・名前解決）を洗い出してクラスにする', 'class-default も含めて全部許可にし、何日か数える（class-default に何が入っているかを見る）', '漏れたものをクラスに足す', 'class-default を制限、または破棄にする', '変更の後、NTP・RADIUS・監視の状態を確かめる'],
        explain: '最初は全部許可して数え、漏れがないことを確かめてから既定のクラスを制限します（RFC 6192 3.3 節の考え方）。今回は数える期間が 1 時間で、64 秒ごとに問い合わせる NTP は数が少なく、気付けませんでした。' },
    ],
  };

  // ================================================================ wan-sdwan: 2 回線の拠点のアプリごとの経路を決める（設計）
  const sdLab = {
    id: 'sdwan-app-route-design', stage: 2, level: 2, type: 'design', time: '30分',
    title: '2 回線の拠点で、アプリケーションごとに使う回線を決める',
    skills: ['SD-WAN', 'color・TLOC', 'SLA のしきい値', 'ローカルブレイクアウト'],
    scenario: `
      <p>拠点 40 か所の WAN を SD-WAN に移します。各拠点の WAN Edge は、キャリアの閉域網（color <code>mpls</code>）とインターネット（color <code>biz-internet</code>）の 2 回線を持ち、本社にコントローラがあります。</p>
      <p>アプリケーションの要件は次のとおりです。</p>
      <ul><li>基幹システム（本社 10.0.20.0/24）: 損失 1% 以下・遅延 150 ms 以下で使いたい。閉域網を優先する。</li>
      <li>IP 電話（本社の呼制御）: 損失 1% 以下・遅延 150 ms 以下・ジッタ 30 ms 以下。</li>
      <li>Microsoft 365: 拠点のインターネットから直接出す。</li>
      <li>そのほかの Web: 本社のプロキシを通す。</li></ul>`,
    topology: `
   [拠点 WAN Edge] ─ mpls ─ 閉域網 ─┐
                  └ biz-internet ─ インターネット ─┴ [本社 WAN Edge]（コントローラ: Manager・Controller・Validator）`,
    tasks: [
      { kind: 'choice', title: 'トンネルの組み合わせ', q: '閉域網はインターネットに出られません。color <code>mpls</code> に何を設定しておかないと、どんな問題が起きますか？',
        options: ['設定は要らない', '<code>restrict</code> を付けないと、閉域網の TLOC からインターネットの TLOC へもトンネルを張ろうとして失敗し続ける。restrict で同じ color どうしだけにする', '<code>restrict</code> を付けると閉域網のトンネルが張れなくなる', 'color を全拠点で違う名前にする'],
        answer: 1, explain: 'WAN Edge は既定で、相手の全 TLOC とトンネルを張ろうとします。届かない組み合わせ（閉域網 ⇔ インターネット）は張れないので、閉域網の color に restrict を付け、同じ color の間だけにします（Cisco の設計ガイド）。color は全拠点で同じ付け方にそろえます。' },
      { kind: 'table', title: 'アプリケーションごとの経路', q: '各アプリケーションの使い方を決めてください。優先する回線は <code>mpls</code> / <code>biz-internet</code>、出口は <code>本社</code> / <code>拠点</code> で書きます。',
        rowHead: 'アプリケーション', cols: [{ key: 'c', label: '優先する回線', placeholder: 'mpls / biz-internet' }, { key: 'o', label: '出口', placeholder: '本社 / 拠点' }],
        rows: [{ label: '基幹システム（10.0.20.0/24）' }, { label: 'IP 電話' }, { label: 'Microsoft 365' }, { label: 'そのほかの Web' }],
        check: rows => {
          const n = v => String(v || '').replace(/[\s　]/g, '').toLowerCase();
          const want = [['mpls', '本社'], ['mpls', '本社'], ['biz-internet', '拠点'], [null, '本社']], e = {};
          rows.forEach((r, i) => { const [c, o] = want[i]; if ((c && n(r.c) !== c) || n(r.o) !== o) e[i] = i === 2 ? 'SaaS は拠点のインターネットから直接出す' : i === 3 ? 'プロキシは本社にある（回線はどちらでもよい）' : '要件で閉域網を優先し、宛先は本社'; });
          return Object.keys(e).length ? { errors: e } : true;
        },
        answerText: '基幹: mpls・本社　電話: mpls・本社　M365: biz-internet・拠点　その他の Web: どちらでも・本社' },
      { kind: 'choice', title: '品質が落ちたとき', q: '閉域網の損失が 2% になりました（回線は切れていない）。基幹システムの通信はどうなりますか？',
        options: ['閉域網のトンネルのまま', 'BFD で測った損失が SLA の 1% を超えたので、アプリケーションを考慮した経路（AAR）で biz-internet のトンネルに移る', '通信が止まる', 'OSPF の再計算を待ってから移る'],
        answer: 1, explain: 'WAN Edge はトンネルごとに BFD で損失・遅延・ジッタを測り、SLA のしきい値を超えたらそのアプリケーションを別のトンネルに移します。両方の回線のトンネルが張られているので、経路の再計算を待たずに移ります（Cisco の設計ガイド）。' },
      { kind: 'multi', title: '回線側の FW', q: '拠点の回線側に FW がある場合、SD-WAN のために通す必要がある通信をすべて選んでください。',
        options: ['コントローラ（Validator・Controller・Manager）への DTLS / TLS の制御の接続', 'WAN Edge の間の IPsec のトンネル（UDP）', '拠点 LAN から本社のプロキシへの通信（オーバーレイの中を通る）', 'すべての通信を拒否してよい'],
        answer: [0, 1], explain: '回線側の FW・NAT では、制御の接続とトンネルの UDP を通します（ポートは製品の文書で確かめる）。拠点 LAN の通信はトンネルの中を通るので、回線側の FW の個別の許可は要りません。' },
      { kind: 'choice', title: '期待しすぎない', q: '「SD-WAN にすれば、Microsoft 365 が遅い問題もすべて解決する」という意見への答えとして正しいものは？',
        options: ['正しい', 'SD-WAN は回線の選び方と出口を変えられるが、拠点 LAN や SaaS 側、インターネット区間の遅延は直らない。どこで遅いかを測ってから判断する', 'SD-WAN にすると回線の帯域が増える', 'SD-WAN では SaaS を使えない'],
        answer: 1, explain: 'SD-WAN で変えられるのは、どの回線とどの出口を使うかです。拠点 LAN・端末・SaaS 側の遅延は残ります（調査メモ wan-sdwan の「よくある誤り」）。' },
    ],
  };

  // ================================================================ rt-eigrp: 新しい拠点ルータが本社と EIGRP の隣接を張らない
  const eiOn = a => a.has('pas');
  const eiLab = {
    id: 'eigrp-passive-wan', stage: 3, level: 3, type: 'trouble', time: '25分',
    title: '既存の EIGRP の網に足した拠点ルータが、本社と隣接を張らない',
    skills: ['EIGRP', 'passive-interface', 'スタブ', '既存網の運用'],
    scenario: `
      <p>本社と拠点は EIGRP の AS 100 で経路を交換している既存網です（本社は来年 OSPF に移す予定）。新しい拠点 BR22 のルータ BR22-R1 を、隣の拠点 BR21-R1 の設定をひな形にして入れました。</p>
      <p>WAN（172.16.22.0/30、本社側 172.16.22.1）は ping が通りますが、本社から拠点 LAN 10.22.0.0/24 に届きません。HQ-R1 と BR22-R1 にログインできます。</p>`,
    topology: `
   [HQ-R1] Gi0/0/2 172.16.22.1 ── WAN ── 172.16.22.2 Gi0/0/0 [BR22-R1] Gi0/0/1 ── 拠点 LAN 10.22.0.0/24`,
    cli: {
      devices: {
        'HQ-R1': {
          suggest: ['show ip eigrp neighbors', 'show ip route 10.22.0.0'],
          outputs: {
            'show ip eigrp neighbors': a => `EIGRP-IPv4 Neighbors for AS(100)
H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq
                                                   (sec)         (ms)       Cnt Num
${eiOn(a) ? '2   172.16.22.2             Gi0/0/2                  13 00:00:41    9   100  0  4\n' : ''}1   172.16.21.2             Gi0/0/1                  12 3w2d        11   100  0  2271
0   10.0.0.2                Gi0/0/0                  11 8w4d         1   100  0  90412`,
            'show ip route 10.22.0.0': a => eiOn(a) ? `Routing entry for 10.22.0.0/24
  Known via "eigrp 100", distance 90, metric 3072, type internal
  Last update from 172.16.22.2 on GigabitEthernet0/0/2, 00:00:38 ago` : '% Network not in table',
          },
        },
        'BR22-R1': {
          suggest: ['show ip eigrp neighbors', 'show ip protocols', 'show ip eigrp interfaces', 'show running-config | section router eigrp', 'ping 172.16.22.1'],
          outputs: {
            'show ip eigrp neighbors': a => eiOn(a) ? `EIGRP-IPv4 Neighbors for AS(100)
H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq
                                                   (sec)         (ms)       Cnt Num
0   172.16.22.1             Gi0/0/0                  14 00:00:41    9   100  0  91822` : 'EIGRP-IPv4 Neighbors for AS(100)',
            'show ip eigrp interfaces': a => `EIGRP-IPv4 Interfaces for AS(100)
                              Xmit Queue   PeerQ        Mean   Pacing Time   Multicast    Pending
Interface              Peers  Un/Reliable  Un/Reliable  SRTT   Un/Reliable   Flow Timer   Routes
${eiOn(a) ? 'Gi0/0/0                  1        0/0       0/0           9       0/0           50           0' : ''}`,
            'show ip protocols': a => `*** IP Routing is NSF aware ***

Routing Protocol is "eigrp 100"
  Outgoing update filter list for all interfaces is not set
  Incoming update filter list for all interfaces is not set
  Default networks flagged in outgoing updates
  Default networks accepted from incoming updates
  EIGRP-IPv4 Protocol for AS(100)
    Metric weight K1=1, K2=0, K3=1, K4=0, K5=0
    Soft SIA disabled
    NSF-aware route hold timer is 240
    Router-ID: 10.22.0.1
    Stub, connected, summary
    Topology : 0 (base)
      Active Timer: 3 min
      Distance: internal 90 external 170
      Maximum path: 4
      Maximum hopcount 100
      Maximum metric variance 1

  Routing for Networks:
    10.22.0.0/24
    172.16.22.0/30
  Passive Interface(s):
${eiOn(a) ? '    GigabitEthernet0/0/1' : '    GigabitEthernet0/0/0\n    GigabitEthernet0/0/1'}
  Routing Information Sources:
    Gateway         Distance      Last Update
  Distance: internal 90 external 170`,
            'show running-config | section router eigrp': a => `router eigrp 100
 network 10.22.0.0 0.0.0.255
 network 172.16.22.0 0.0.0.3
 passive-interface default
${eiOn(a) ? ' no passive-interface GigabitEthernet0/0/0\n' : ''} eigrp stub connected summary`,
            'ping 172.16.22.1': iosPing('172.16.22.1', true),
          },
        },
      },
      fixes: [{ id: 'pas', device: 'BR22-R1', any: [P('router eigrp 100 / no passive-interface gi0/0/0')] }],
    },
    tasks: [
      { kind: 'choice', title: '隣接の状態', q: '両方で <code>show ip eigrp neighbors</code> を実行してください。分かることとして正しいものは？',
        options: ['HQ-R1 には BR22-R1（172.16.22.2）が載っていて、経路だけが来ない', '両方とも、相手が載っていない。WAN は ping が通るので、EIGRP の Hello のやり取りの設定を確かめる', 'BR22-R1 には HQ-R1 が載っている', 'WAN の回線が切れている'],
        answer: 1, explain: 'HQ-R1 には既存の BR21-R1 と CORE1 だけが載り、BR22-R1 には何も載っていません。IP の到達性はあるので、AS 番号・K 値・Hello を送る IF の設定を確かめます（調査メモ rt-eigrp の確認方法）。' },
      { kind: 'locate', title: '原因の特定', q: '<code>show ip protocols</code> を見て、原因の設定がある機器を選び、どこがどうなっているかを書いてください。',
        device: 'BR22-R1', where: [/passive/i, /gi\S*0\/0\/0|wan/i],
        answerText: 'BR22-R1 の router eigrp 100 が passive-interface default で、WAN の Gi0/0/0 も passive になっている。Hello を送らないので隣接ができない',
        explain: 'Passive Interface(s) に WAN の Gi0/0/0 があります。passive の IF では Hello を送受信しないので、隣接ができません。AS 番号（100）と K 値（K1=1, K3=1）は本社と同じです。ひな形にした BR21-R1 は IF の番号が違い、<code>no passive-interface</code> の行が IF 名ごと変わっていなかったと見られます。' },
      { kind: 'fix', title: '修正', q: 'BR22-R1 で、WAN の Gi0/0/0 だけ passive をやめて保存してください。HQ-R1 で <code>show ip route 10.22.0.0</code> を確かめます。',
        fixes: ['pas'], verify: { device: 'HQ-R1', cmd: /^sh\S* ip ro\S* 10\.22\.0\.0$/i, label: 'HQ-R1 で <code>show ip route 10.22.0.0</code>' }, save: 'BR22-R1',
        explain: '<pre>router eigrp 100\n no passive-interface GigabitEthernet0/0/0</pre>隣接ができ、HQ-R1 に 10.22.0.0/24 が D（AD 90）で載ります。拠点 LAN 側の Gi0/0/1 は passive のままで、LAN に Hello を出しません。' },
      { kind: 'choice', title: 'スタブにする理由', q: 'BR22-R1 には <code>eigrp stub connected summary</code> があります。これがないと、何が起きやすくなりますか？',
        options: ['拠点 LAN の経路を広告できない', '本社の経路が 1 本消えたとき、HQ-R1 から全拠点に Query が送られ、応答が返らない拠点があると SIA で隣接が落ちることがある', 'Hello が送られない', 'AD が 170 になる'],
        answer: 1, explain: 'DUAL は Feasible Successor がないと Query を隣接に送ります。スタブのルータには Query が送られないので、拠点の多い網で Query が広がる範囲を小さくできます（RFC 7868）。' },
      { kind: 'choice', title: '移行中の経路', q: '来年の OSPF への移行中、本社で OSPF の経路を EIGRP に再配布すると、拠点ではその経路はどう見えますか？',
        options: ['D（AD 90）', 'D EX（AD 170）。同じ宛先を OSPF（AD 110）でも受けるルータでは OSPF の経路が優先される', 'O（AD 110）', '見えない'],
        answer: 1, explain: '再配布した経路は EIGRP の外部経路（D EX、AD 170）になります。移行中は AD の違いで、どちらのプロトコルの経路が使われるかが変わるので、切替の手順で確かめます（調査メモ rt-eigrp）。' },
    ],
  };

  // ================================================================ rt-mcast: 拠点で社内放送の映像が映らない（経路の途中に PIM がない）
  const mcOn = a => a.has('pim');
  const mcLab = {
    id: 'mcast-pim-missing-hop', stage: 3, level: 3, type: 'trouble', time: '30分',
    title: '拠点 BR31 でだけ、社内放送の映像が映らない',
    skills: ['マルチキャスト', 'PIM-SM', 'IGMP', 'RP'],
    scenario: `
      <p>本社の配信サーバ 10.0.50.10 が、グループ 239.1.1.1 で社内放送の映像を送っています。RP は CORE1 のループバック 10.0.255.1 です。本社と拠点 BR30 では映りますが、先月 WAN の回線を張り替えた拠点 BR31 では映りません。</p>
      <p>BR31 の受信 PC（VLAN 10、10.31.10.0/24）は再生ソフトでグループに参加しています。HQ-R1 と BR31-R1 にログインできます。HQ-R1 の BR31 向けの IF は、張り替えで Gi0/0/1 から Gi0/0/3 に変わりました。</p>`,
    topology: `
   [配信サーバ 10.0.50.10] ── [CORE1（RP 10.0.255.1）] ── [HQ-R1] Gi0/0/3 ── WAN ── Gi0/0/0 [BR31-R1] Vlan10 ── 受信 PC`,
    cli: {
      devices: {
        'BR31-R1': {
          suggest: ['show ip igmp groups', 'show ip pim neighbor', 'show ip pim rp mapping', 'show ip mroute 239.1.1.1'],
          outputs: {
            'show ip igmp groups': `IGMP Connected Group Membership
Group Address    Interface                Uptime    Expires   Last Reporter   Group Accounted
239.1.1.1        Vlan10                   00:21:14  00:02:41  10.31.10.25`,
            'show ip pim neighbor': a => `PIM Neighbor Table
Mode: B - Bidir Capable, DR - Designated Router, N - Default DR Priority,
      P - Proxy Capable, S - State Refresh Capable, G - GenID Capable,
      L - DR Load-balancing Capable
Neighbor          Interface                Uptime/Expires    Ver   DR
Address                                                            Prio/Mode
${mcOn(a) ? '172.16.31.1       GigabitEthernet0/0/0     00:00:52/00:01:22 v2    1 / S P G' : ''}`,
            'show ip pim rp mapping': `PIM Group-to-RP Mappings

Group(s): 224.0.0.0/4, Static
    RP: 10.0.255.1 (?)`,
            'show ip mroute 239.1.1.1': a => mcOn(a) ? `IP Multicast Routing Table
Flags: D - Dense, S - Sparse, C - Connected, P - Pruned, T - SPT-bit set, J - Join SPT
Outgoing interface flags: H - Hardware switched, A - Assert winner
 Timers: Uptime/Expires
 Interface state: Interface, Next-Hop or VCD, State/Mode

(*, 239.1.1.1), 00:21:14/stopped, RP 10.0.255.1, flags: SJC
  Incoming interface: GigabitEthernet0/0/0, RPF nbr 172.16.31.1
  Outgoing interface list:
    Vlan10, Forward/Sparse, 00:21:14/00:02:41

(10.0.50.10, 239.1.1.1), 00:00:44/00:02:15, flags: JT
  Incoming interface: GigabitEthernet0/0/0, RPF nbr 172.16.31.1
  Outgoing interface list:
    Vlan10, Forward/Sparse, 00:00:44/00:02:41` : `IP Multicast Routing Table
Flags: D - Dense, S - Sparse, C - Connected, P - Pruned, T - SPT-bit set, J - Join SPT
Outgoing interface flags: H - Hardware switched, A - Assert winner
 Timers: Uptime/Expires
 Interface state: Interface, Next-Hop or VCD, State/Mode

(*, 239.1.1.1), 00:21:14/00:02:41, RP 10.0.255.1, flags: SC
  Incoming interface: GigabitEthernet0/0/0, RPF nbr 172.16.31.1
  Outgoing interface list:
    Vlan10, Forward/Sparse, 00:21:14/00:02:41`,
            'show ip mroute count': a => `IP Multicast Statistics
3 routes using 1862 bytes of memory
2 groups, 0.50 average sources per group

Group: 239.1.1.1, Source count: ${mcOn(a) ? 1 : 0}, Packets forwarded: ${mcOn(a) ? 41820 : 0}, Packets received: ${mcOn(a) ? 41820 : 0}`,
          },
        },
        'HQ-R1': {
          suggest: ['show ip pim interface', 'show ip pim neighbor', 'show running-config interface Gi0/0/3', 'show running-config interface Gi0/0/2'],
          outputs: {
            'show ip pim interface': a => `
Address          Interface                Ver/   Nbr    Query  DR         DR
                                          Mode   Count  Intvl  Prior
10.0.0.1         GigabitEthernet0/0/0     v2/S   1      30     1          10.0.0.2
172.16.30.1      GigabitEthernet0/0/2     v2/S   1      30     1          172.16.30.2${mcOn(a) ? '\n172.16.31.1      GigabitEthernet0/0/3     v2/S   1      30     1          172.16.31.2' : ''}`,
            'show ip pim neighbor': a => `PIM Neighbor Table
Neighbor          Interface                Uptime/Expires    Ver   DR
Address                                                            Prio/Mode
10.0.0.2          GigabitEthernet0/0/0     8w4d/00:01:31     v2    1 / DR S P G
172.16.30.2       GigabitEthernet0/0/2     3w1d/00:01:40     v2    1 / DR S P G${mcOn(a) ? '\n172.16.31.2       GigabitEthernet0/0/3     00:00:52/00:01:22 v2    1 / DR S P G' : ''}`,
            'show running-config interface Gi0/0/3': a => `Building configuration...

Current configuration : ${mcOn(a) ? 142 : 118} bytes
!
interface GigabitEthernet0/0/3
 description WAN-BR31
 ip address 172.16.31.1 255.255.255.252
${mcOn(a) ? ' ip pim sparse-mode\n' : ''} negotiation auto
end`,
            'show running-config interface Gi0/0/2': `Building configuration...

Current configuration : 142 bytes
!
interface GigabitEthernet0/0/2
 description WAN-BR30
 ip address 172.16.30.1 255.255.255.252
 ip pim sparse-mode
 negotiation auto
end`,
          },
        },
      },
      fixes: [{ id: 'pim', device: 'HQ-R1', any: [P('interface gi0/0/3 / ip pim sparse-mode')] }],
    },
    tasks: [
      { kind: 'choice', title: '受信側', q: 'BR31-R1 で <code>show ip igmp groups</code> と <code>show ip mroute 239.1.1.1</code> を実行してください。分かることとして正しいものは？',
        options: ['受信 PC がグループに参加していない', '受信 PC の参加は届いていて（Vlan10 に 239.1.1.1）、(*, 239.1.1.1) もあるが、(10.0.50.10, 239.1.1.1) がなく、映像のパケットが届いていない', 'RP のアドレスが違う', 'BR31-R1 で映像を転送しているが PC が受けていない'],
        answer: 1, explain: 'IGMP のグループと (*,G) のエントリはあります。送信元のエントリ (S,G) がなく、<code>show ip mroute count</code> の転送数も 0 です。BR31-R1 から RP に向けた Join が先に届いていないと考えます。RP の対応は 10.0.255.1 で、本社と同じです。' },
      { kind: 'choice', title: 'どこで止まっているか', q: 'BR31-R1 の <code>show ip pim neighbor</code> と、HQ-R1 の <code>show ip pim interface</code> を見てください。正しいものは？',
        options: ['BR31-R1 に HQ-R1 が PIM の隣接として載っている', 'BR31-R1 には PIM の隣接がない。HQ-R1 の PIM の IF に BR31 向けの Gi0/0/3 がなく、Join を受け取る相手がいない', 'HQ-R1 の Gi0/0/2 に PIM がない', 'CORE1 が RP ではない'],
        answer: 1, explain: 'RPF の隣接は 172.16.31.1（HQ-R1）ですが、PIM の隣接になっていません。HQ-R1 の PIM の IF は Gi0/0/0（CORE1 向け）と Gi0/0/2（BR30 向け）だけです。経路の途中のルータの 1 台だけ <code>ip pim sparse-mode</code> がないと、そこで配信が止まります（調査メモ rt-mcast）。' },
      { kind: 'fix', title: '修正', q: 'HQ-R1 の BR31 向けの Gi0/0/3 で PIM-SM を有効にして保存してください。BR31-R1 で <code>show ip mroute 239.1.1.1</code> を確かめます。',
        fixes: ['pim'], verify: { device: 'BR31-R1', cmd: /^sh\S* ip mr\S* 239\.1\.1\.1$/i, label: 'BR31-R1 で <code>show ip mroute 239.1.1.1</code>' }, save: 'HQ-R1',
        explain: '<pre>interface GigabitEthernet0/0/3\n ip pim sparse-mode</pre>PIM の隣接ができ、BR31-R1 の Join が RP まで届きます。映像が RP 経由で届いた後、BR31-R1 は送信元への Join を送り、(10.0.50.10, 239.1.1.1) に T（SPT）が付きます。' },
      { kind: 'choice', title: '張り替えの手順', q: '回線の張り替えで IF が変わるとき、同じことを防ぐ方法として最も適切なものは？',
        options: ['IP アドレスだけを新しい IF に移す', '旧 IF の設定を IF の名前を変えてすべて移し、確認の項目に <code>show ip pim neighbor</code> と、マルチキャストの受信の確認を入れる', 'マルチキャストをやめる', '拠点側だけを確かめる'],
        answer: 1, explain: 'ユニキャストの ping とルーティングの確認だけでは、PIM の設定漏れに気付けません。IF の設定は丸ごと移し、マルチキャストを使う区間では PIM の隣接とグループの受信を確認の項目に入れます。' },
      { kind: 'multi', title: 'ほかに映らない原因', q: '拠点でマルチキャストの映像が映らないとき、ほかに確かめることをすべて選んでください。',
        options: ['全ルータで RP のアドレスが同じか（<code>show ip pim rp mapping</code>）', '経路が非対称で RPF の確認で破棄されていないか（<code>show ip mroute count</code> の RPF failed）', '送信元の TTL が 1 になっていないか', 'グループに 224.0.0.X を使っていないか', 'ARP の表に送信元があるか'],
        answer: [0, 1, 2, 3], explain: 'どれも調査メモ rt-mcast の「よくある誤り」です。224.0.0.X はルータを越えないローカルのグループで、業務の配信には使いません。' },
    ],
  };

  NW.addLabs([psLab, msLab, cpLab, sdLab, eiLab, mcLab]);
})();
