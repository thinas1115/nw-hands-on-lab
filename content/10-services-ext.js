// 拡充課題: セキュリティ / サービス（Stage 5）
(function () {
  const P = CLI.pat;
  const W = () => NW.tools.W;

  // ---------------------------------------------------------------- DHCP で配る DNS サーバの誤り（キャプチャ付き）
  const pcMac = 'a4:bb:6d:31:02:9e', gwMac = '00:1e:7a:10:20:01';
  const dhcpDns = {
    id: 'dhcp-dns-option-wrong', stage: 5, level: 1, type: 'trouble', time: '20分',
    title: 'IP では届くのに名前でアクセスできない',
    skills: ['DHCP オプション', 'DNS', 'nslookup', 'パケットキャプチャ'],
    scenario: `
      <p>営業フロア（VLAN 20）の複数の PC から「社内ポータル <code>portal.corp.local</code> が開けない」と連絡がありました。IP アドレス（10.0.0.80）を直接指定すると開けるそうです。昨日、別の担当者が CORE-SW01 の DHCP プールを整理しました。</p>
      <p>PC-SALES と CORE-SW01 にログインできます。PC のパケットキャプチャ（📡）も使えます。社内 DNS サーバは <b>10.0.0.53</b> です。</p>`,
    topology: `
   [PC-SALES] ── [CORE-SW01] Vlan20 10.20.0.1/24（DHCP サーバ兼 GW）── 10.0.0.53 社内 DNS / 10.0.0.80 ポータル`,
    cli: {
      vars: { renewed: false },
      devices: {
        'PC-SALES': {
          type: 'pc', label: 'PC-SALES',
          outputs: {
            'ipconfig /all': (a, s) => `
Ethernet adapter Ethernet:

   Physical Address. . . . . . . . . : A4-BB-6D-31-02-9E
   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 10.20.0.57(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.20.0.1
   DHCP Server . . . . . . . . . . . : 10.20.0.1
   DNS Servers . . . . . . . . . . . : ${s.vars.renewed && a.has('dns') ? '10.0.0.53' : '10.0.0.35'}`,
            'nslookup portal.corp.local': (a, s) => s.vars.renewed && a.has('dns') ? `Server:  dns01.corp.local
Address:  10.0.0.53

Name:    portal.corp.local
Address:  10.0.0.80` : `DNS request timed out.
    timeout was 2 seconds.
Server:  UnKnown
Address:  10.0.0.35

DNS request timed out.
*** Request to UnKnown timed-out`,
            'ping 10.0.0.80': `
Reply from 10.0.0.80: bytes=32 time=1ms TTL=63
Reply from 10.0.0.80: bytes=32 time=1ms TTL=63`,
            'ping 10.0.0.35': `
Request timed out.
Request timed out.`,
            'ipconfig /renew': (a, s) => { s.vars.renewed = true; return `
Ethernet adapter Ethernet:
   IPv4 Address. . . . . . . . . . . : 10.20.0.57
   Default Gateway . . . . . . . . . : 10.20.0.1`; },
            'ipconfig /flushdns': 'Successfully flushed the DNS Resolver Cache.',
          },
        },
        'CORE-SW01': {
          suggest: ['show running-config | section ip dhcp pool', 'show ip dhcp binding 10.20.0.57', 'show archive log config all | include dns'],
          outputs: {
            'show running-config | section ip dhcp pool': a => `ip dhcp pool VLAN10
 network 10.10.0.0 255.255.255.0
 default-router 10.10.0.1
 dns-server 10.0.0.53
 domain-name corp.local
ip dhcp pool VLAN20
 network 10.20.0.0 255.255.255.0
 default-router 10.20.0.1
 dns-server ${a.has('dns') ? '10.0.0.53' : '10.0.0.35'}
 domain-name corp.local`,
            'show ip dhcp binding 10.20.0.57': `Bindings from all pools not associated with VRF:
IP address      Client-ID/              Lease expiration        Type       State      Interface
                Hardware address/
10.20.0.57      01a4.bb6d.3102.9e       Dec 12 2026 09:02 AM    Automatic  Active     Vlan20`,
            'show archive log config all | include dns': ` 88   21   ope02@vty0  |ip dhcp pool VLAN20
 89   21   ope02@vty0  | no dns-server 10.0.0.53 10.0.0.54
 90   21   ope02@vty0  | dns-server 10.0.0.35`,
          },
        },
      },
      fixes: [{ id: 'dns', device: 'CORE-SW01', any: [/^ip dhcp pool vlan20 \/ dns-server 10\.0\.0\.53( 10\.0\.0\.54)?$/] }],
    },
    capture: {
      hint: '表示フィルタの例: <code>dns</code> / <code>dhcp</code> / <code>dns.flags.response==0</code> / <code>ip.addr==10.0.0.35</code>',
      points: [{
        id: 'pc', label: 'PC-SALES の NIC（ipconfig /renew と nslookup を実行した時点）',
        desc: 'PC の送受信をキャプチャします。DHCP の更新（Request/ACK）と、名前解決（DNS）が含まれます。',
        packets: sim => {
          const w = W(); const fixed = sim.applied.has('dns') && sim.vars.renewed;
          const dns = fixed ? '10.0.0.53' : '10.0.0.35';
          const L = [
            w.dhcp({ t: 0.000, type: 'Request', cmac: pcMac, smac: pcMac, dmac: 'ff:ff:ff:ff:ff:ff', xid: '0x3a1f22c0', reqIp: '10.20.0.57' }),
            w.dhcp({ t: 0.004, type: 'ACK', cmac: pcMac, smac: gwMac, dmac: pcMac, server: '10.20.0.1', dst: '10.20.0.57', xid: '0x3a1f22c0', yiaddr: '10.20.0.57', serverId: '10.20.0.1', lease: '1 day', mask: '255.255.255.0', router: '10.20.0.1', dns: sim.applied.has('dns') ? '10.0.0.53' : '10.0.0.35', domain: 'corp.local' }),
            w.arp({ t: 0.010, op: 'request', smac: pcMac, sip: '10.20.0.57', tip: '10.20.0.1' }),
            w.arp({ t: 0.011, op: 'reply', smac: gwMac, dmac: pcMac, sip: '10.20.0.1', tip: '10.20.0.57' }),
          ];
          let t = 3.2;
          if (fixed) {
            L.push(w.dns({ t, smac: pcMac, dmac: gwMac, src: '10.20.0.57', dst: dns, sport: 61022, id: 0x1c2a, qname: 'portal.corp.local' }));
            L.push(w.dns({ t: t + 0.002, smac: gwMac, dmac: pcMac, src: dns, dst: '10.20.0.57', sport: 61022, id: 0x1c2a, qname: 'portal.corp.local', response: true, answers: ['10.0.0.80'], ttlAns: 3600 }));
            L.push(w.tcp({ t: t + 0.01, smac: pcMac, dmac: gwMac, src: '10.20.0.57', dst: '10.0.0.80', sport: 52110, dport: 443, flags: 'S', mss: 1460, wscale: 8, win: 64240, df: true }));
            L.push(w.tcp({ t: t + 0.011, smac: gwMac, dmac: pcMac, src: '10.0.0.80', dst: '10.20.0.57', sport: 443, dport: 52110, flags: 'SA', ack: 1, mss: 1460, wscale: 7, win: 65160, df: true, ttl: 63 }));
          } else {
            for (let k = 0; k < 4; k++) L.push(w.dns({ t: t + k * 2, smac: pcMac, dmac: gwMac, src: '10.20.0.57', dst: dns, sport: 61022 + k, id: 0x1c2a + k, qname: k % 2 ? 'portal.corp.local.corp.local' : 'portal.corp.local' }));
          }
          return L;
        },
      }],
    },
    tasks: [
      { kind: 'choice', title: 'キャプチャで確認', q: '📡 キャプチャを開き、PC-SALES の NIC で取得してください。表示フィルタ <code>dns</code> で見ると、DNS の問い合わせはどうなっていますか？',
        options: ['10.0.0.53 に問い合わせて「No such name」が返っている', '10.0.0.35 に問い合わせているが、応答が 1 つも返ってこない', 'DNS の問い合わせ自体が送信されていない', '応答は返っているが TTL が 0'],
        answer: 1, hint: 'DHCP ACK の Option (6) Domain Name Server も見てみましょう（フィルタ <code>dhcp</code>）。',
        explain: 'PC は DHCP で配られた 10.0.0.35 に問い合わせていますが、そのアドレスに DNS サーバはありません。DHCP ACK の Option 6 にも 10.0.0.35 が入っています。' },
      { kind: 'fix', title: '修正と確認', q: 'CORE-SW01 の DHCP プールを正しい DNS サーバに直し、PC-SALES で <code>ipconfig /renew</code> の後に <code>nslookup portal.corp.local</code> で名前解決できることを確認してください。設定は保存します。',
        fixes: ['dns'], verify: { device: 'PC-SALES', cmd: /^nslookup portal\.corp\.local$/, when: s => s.vars.renewed, label: 'PC-SALES で <code>ipconfig /renew</code> → <code>nslookup portal.corp.local</code>' }, save: 'CORE-SW01',
        explain: '<pre>ip dhcp pool VLAN20\n dns-server 10.0.0.53 10.0.0.54</pre>作業ログを見ると、元は 2 台（10.0.0.53 と .54）を配っていました。冗長のため 2 台とも配るのが正しい状態です。変更後、端末はリース更新まで古い値を使い続ける点にも注意します。' },
      { kind: 'multi', title: '影響範囲', q: '今回の設定ミスの影響と対応について正しいものをすべて選んでください。',
        options: ['リース更新のタイミングで、VLAN 20 の端末が順に誤った DNS を受け取っていた', '修正後もリースを更新していない端末は、自動では直らない（次のリース更新か ipconfig /renew まで）', 'VLAN 10 の端末にも影響している', '端末側の DNS キャッシュに失敗結果が残ることがあるので ipconfig /flushdns も案内する'],
        answer: [0, 1, 3], explain: 'VLAN 10 は別プールで正しい値なので影響はありません。DHCP の設定変更は「いつ端末に反映されるか（リース時間）」まで考えて案内します。' },
    ],
    debrief: `<h3>「IP では届くが名前で届かない」の切り分け</h3><ol><li><code>ipconfig /all</code> で DNS サーバのアドレスを確認</li><li><code>nslookup 名前</code> で、どのサーバに聞いて何が返るか</li><li>キャプチャで DNS の問い合わせと応答（有無・RCODE）を確認</li><li>DHCP で配っている値（Option 6）と、DHCP サーバの設定・変更履歴を確認</li></ol>`,
  };

  // ---------------------------------------------------------------- 802.1X: RADIUS の共有鍵
  const dot1x = {
    id: 'dot1x-radius-key', stage: 5, level: 3, type: 'trouble', time: '25分',
    title: 'RADIUS サーバ更改後、802.1X 認証が全員失敗する',
    skills: ['802.1X', 'RADIUS', 'AAA', '認証失敗時の動作'],
    scenario: `
      <p>週末に RADIUS サーバを NPS01（10.0.0.20）から NPS02（10.0.0.21）へ更改しました。月曜朝から 2F の有線 LAN で<b>全員が認証に失敗</b>し、ネットワークに入れません。</p>
      <p>ACC-SW21 にログインできます。NPS02 のイベントログには「RADIUS クライアント 10.2.0.11 から受信したメッセージの Authenticator 属性が無効」と出ていると、サーバ担当から連絡がありました。共有鍵は台帳上 <b>N3tw0rk!Key</b> です。</p>`,
    topology: `
   [PC (802.1X)] ── Gi0/5 [ACC-SW21 10.2.0.11] ── ... ── [NPS02 10.0.0.21 (RADIUS)]`,
    cli: {
      devices: {
        'ACC-SW21': {
          suggest: ['show authentication sessions', 'show aaa servers | include RADIUS|State|fail', 'show running-config | section radius', 'show logging | include RADIUS|DOT1X', 'test aaa group radius user01 Passw0rd new-code'],
          outputs: {
            'show authentication sessions': a => `Interface    MAC Address    Method  Domain  Status Fg  Session ID
Gi0/5        a4bb.6d44.0101 dot1x   DATA    ${a.has('key') ? 'Auth   ' : 'Unauth '}    0A02000B0000001A2C3D4E5F
Gi0/6        a4bb.6d44.0102 dot1x   DATA    ${a.has('key') ? 'Auth   ' : 'Unauth '}    0A02000B0000001B2C3D4E60
Gi0/7        a4bb.6d44.0103 dot1x   DATA    ${a.has('key') ? 'Auth   ' : 'Unauth '}    0A02000B0000001C2C3D4E61`,
            'show aaa servers | include RADIUS|State|fail': a => `RADIUS: id 2, priority 1, host 10.0.0.21, auth-port 1812, acct-port 1813, hostname NPS02
     State: current ${a.has('key') ? 'UP' : 'DEAD'}, duration ${a.has('key') ? '12s' : '3h22m'}, previous duration 0s
     Authen: request 1822, timeouts ${a.has('key') ? '1822' : '1822'}, failover 0, retransmission 1366
             Response: accept ${a.has('key') ? '3' : '0'}, reject 0, challenge 0`,
            'show running-config | section radius': a => `aaa authentication dot1x default group radius
radius server NPS02
 address ipv4 10.0.0.21 auth-port 1812 acct-port 1813
 key 7 ${a.has('key') ? '0822455D0A16544541' : '05080F1C2243'}
radius-server dead-criteria time 5 tries 3`,
            'show logging | include RADIUS|DOT1X': `*Dec 11 08:30:12: %RADIUS-4-RADIUS_DEAD: RADIUS server 10.0.0.21:1812,1813 is not responding.
*Dec 11 08:30:12: %DOT1X-5-FAIL: Authentication failed for client (a4bb.6d44.0101) on Interface Gi0/5 AuditSessionID 0A02000B0000001A2C3D4E5F
*Dec 11 08:30:14: %DOT1X-5-FAIL: Authentication failed for client (a4bb.6d44.0102) on Interface Gi0/6`,
            'test aaa group radius user01 Passw0rd new-code': a => a.has('key') ? 'User successfully authenticated\n\nUSER ATTRIBUTES\nusername             0   "user01"\ntunnel-private-group 0   "20"' : 'User rejected\n（実際にはサーバから応答がなくタイムアウトしています。NPS02 側では Authenticator 不一致で破棄）',
          },
        },
      },
      fixes: [{ id: 'key', device: 'ACC-SW21', any: [/^radius server nps02 \/ key (0 )?n3tw0rk!key$/] }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'サーバ担当の情報と ACC-SW21 の状態から、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'ACC-SW21',
        where: [/key|鍵|キー|共有/i],
        answerText: 'スイッチとサーバの RADIUS 共有鍵が一致していない。サーバは不正なパケットとして破棄し、スイッチは無応答として DEAD 判定している',
        explain: '共有鍵が違うと、サーバは Authenticator を検証できずパケットを破棄します。スイッチからは「応答がない」ように見えるので、タイムアウト → DEAD になります。Reject（パスワード誤り）とは症状が違います。' },
      { kind: 'fix', title: '修正と確認', q: 'ACC-SW21 の RADIUS 共有鍵を台帳の値に直し、<code>show authentication sessions</code> で端末が Auth になることを確認してください。設定は保存します。',
        fixes: ['key'], verify: { device: 'ACC-SW21', cmd: /^(show authentication sessions|show aaa servers.*|test aaa group radius .*)$/, label: '<code>show authentication sessions</code>' }, save: 'ACC-SW21',
        explain: '<pre>radius server NPS02\n key N3tw0rk!Key</pre>サーバ更改の手順では、サーバ側の RADIUS クライアント登録（IP・共有鍵）とスイッチ側の設定を、1 台目で試験してから全台へ展開します。' },
      { kind: 'multi', title: '設計の改善', q: '今回「RADIUS 障害で全員が業務停止」になった点について、設計として検討すべきものをすべて選んでください。',
        options: ['RADIUS サーバを 2 台登録し、片方が DEAD になったらもう片方へ切り替える', 'サーバが全台 DEAD のときに、ポートを認証なしで業務 VLAN（またはクリティカル VLAN）に入れる設定（critical VLAN / server dead action）', 'RADIUS の死活を監視し、DEAD をアラートにする', '802.1X をやめて Port Security に戻す'],
        answer: [0, 1, 2], explain: '認証基盤は全社の入口になるため、サーバの冗長化と「サーバ全滅時の動作」を決めておくのが定石です。全滅時に業務を止めるか通すかは、セキュリティ要件と業務影響のバランスで決めます。' },
    ],
    debrief: `<h3>802.1X の切り分け</h3><ul><li>Reject（認証情報の誤り）と Timeout / DEAD（サーバと通信できない、鍵不一致）を区別する。</li><li><code>test aaa</code> でスイッチ単体から RADIUS を試験できる。</li><li>サーバ側のログ（NPS / ISE）は原因特定の近道。サーバ担当と連携する。</li></ul>`,
  };

  // ---------------------------------------------------------------- IPsec: Phase1 / Phase2 の不一致
  const ipsec = {
    id: 'ipsec-phase1-mismatch', stage: 5, level: 3, type: 'trouble', time: '30分',
    title: '新拠点のインターネット VPN が確立しない',
    skills: ['IPsec', 'IKE Phase1/Phase2', '暗号化方式の一致', 'Proxy ID'],
    scenario: `
      <p>新しく開設した拠点 BR12 と本社を、インターネット VPN（IPsec, IKEv1）で接続します。本社側 HQ-VPN01 の設定は他拠点と同じテンプレートで投入済みです。拠点側 BR-RT12 は協力会社が設定しました。</p>
      <p>設計書のパラメータ: Phase1 = AES256 / SHA256 / <b>DH group 14</b> / 事前共有鍵、Phase2 = ESP AES256 / SHA256。暗号化対象は <b>拠点 10.12.0.0/24 ⇔ 本社 10.0.0.0/16</b>。BR-RT12 と HQ-VPN01 にログインできます。</p>`,
    topology: `
   10.12.0.0/24 ── [BR-RT12] 198.51.100.12 ── Internet ── 203.0.113.10 [HQ-VPN01] ── 10.0.0.0/16`,
    cli: {
      devices: {
        'BR-RT12': {
          suggest: ['show crypto isakmp sa', 'show crypto ipsec sa | include local|remote|pkts', 'show crypto isakmp policy', 'show access-lists VPN-HQ', 'show logging | include CRYPTO'],
          outputs: {
            'show crypto isakmp sa': a => `IPv4 Crypto ISAKMP SA
dst             src             state          conn-id status
203.0.113.10    198.51.100.12   ${a.has('p1') ? 'QM_IDLE       1004 ACTIVE' : 'MM_NO_STATE   1001 ACTIVE (deleted)'}`,
            'show crypto ipsec sa | include local|remote|pkts': a => `   local  ident (addr/mask/prot/port): (10.12.0.0/255.255.255.0/0/0)
   remote ident (addr/mask/prot/port): (${a.has('acl') ? '10.0.0.0/255.255.0.0' : '10.0.0.0/255.0.0.0'}/0/0)
    #pkts encaps: ${a.has('p1') && a.has('acl') ? '1532' : '0'}, #pkts encrypt: ${a.has('p1') && a.has('acl') ? '1532' : '0'}, #pkts digest: ${a.has('p1') && a.has('acl') ? '1532' : '0'}
    #pkts decaps: ${a.has('p1') && a.has('acl') ? '1498' : '0'}, #pkts decrypt: ${a.has('p1') && a.has('acl') ? '1498' : '0'}, #pkts verify: ${a.has('p1') && a.has('acl') ? '1498' : '0'}`,
            'show crypto isakmp policy': a => `Global IKE policy
Protection suite of priority 10
        encryption algorithm:   AES - Advanced Encryption Standard (256 bit keys).
        hash algorithm:         Secure Hash Standard 2 (256 bit)
        authentication method:  Pre-Shared Key
        Diffie-Hellman group:   ${a.has('p1') ? '#14 (2048 bit)' : '#2 (1024 bit)'}
        lifetime:               86400 seconds, no volume limit`,
            'show access-lists VPN-HQ': a => `Extended IP access list VPN-HQ
    ${a.has('acl') ? '20 permit ip 10.12.0.0 0.0.0.255 10.0.0.0 0.0.255.255' : '10 permit ip 10.12.0.0 0.0.0.255 10.0.0.0 0.255.255.255'}`,
            'show logging | include CRYPTO': a => a.has('p1') ? `*Dec 11 11:02:41: %CRYPTO-4-IKMP_NO_SA: IKE message from 203.0.113.10 has no SA and is not an initialization offer
*Dec 11 11:02:41: %CRYPTO-6-IKMP_MODE_FAILURE: Processing of Quick mode failed with peer at 203.0.113.10
*Dec 11 11:02:41: %CRYPTO-4-RECVD_PKT_INV_IDINFO: Recvd packet with invalid id info${a.has('acl') ? '\n*Dec 11 11:15:03: %CRYPTO-5-SESSION_STATUS: Crypto tunnel is UP. Peer 203.0.113.10:500' : ''}` : `*Dec 11 10:41:12: %CRYPTO-6-IKMP_MODE_FAILURE: Processing of Main mode failed with peer at 203.0.113.10
*Dec 11 10:41:12: %CRYPTO-4-IKMP_NO_PROPOSAL_CHOSEN: phase 1 SA policy not acceptable! (local 198.51.100.12 remote 203.0.113.10)`,
            'ping 10.0.5.20 source Gi0/1': a => a.has('p1') && a.has('acl') ? '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 14/15/17 ms' : '.....\nSuccess rate is 0 percent (0/5)',
          },
        },
        'HQ-VPN01': {
          suggest: ['show crypto isakmp policy', 'show access-lists VPN-BR12'],
          outputs: {
            'show crypto isakmp policy': `Global IKE policy
Protection suite of priority 10
        encryption algorithm:   AES - Advanced Encryption Standard (256 bit keys).
        hash algorithm:         Secure Hash Standard 2 (256 bit)
        authentication method:  Pre-Shared Key
        Diffie-Hellman group:   #14 (2048 bit)
        lifetime:               86400 seconds, no volume limit`,
            'show access-lists VPN-BR12': `Extended IP access list VPN-BR12
    10 permit ip 10.0.0.0 0.0.255.255 10.12.0.0 0.0.0.255`,
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev === 'BR-RT12' && /^ip acc\S* ext\S* vpn-hq \/ no 10$|^ip acc\S* ext\S* vpn-hq \/ no (10 )?permit ip 10\.12\.0\.0 0\.0\.0\.255 10\.0\.0\.0 0\.255\.255\.255$/.test(full)) sim.vars.oldGone = true;
        if (dev === 'HQ-VPN01' && /isakmp|access-list|^ip acc/.test(full)) { sim.trapsHit.push('hq'); return '⚠ HQ-VPN01 は全拠点共通のテンプレートで、設計どおりです。本社側を変えると他拠点の VPN に影響します。'; }
      },
      fixes: [
        { id: 'p1', device: 'BR-RT12', any: [/^cr\S* isa\S* pol\S* 10 \/ gr\S* 14$/] },
        { id: 'acl', test: s => s.vars.oldGone && s.log.some(l => l.dev === 'BR-RT12' && /^ip acc\S* ext\S* vpn-hq$/.test(l.ctx) && /^(\d+ )?permit ip 10\.12\.0\.0 0\.0\.0\.255 10\.0\.0\.0 0\.0\.255\.255$/.test(l.line)) },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '最初の原因',
        q: 'BR-RT12 と HQ-VPN01 で調べ、まず確立しない段階とその原因について、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'BR-RT12',
        where: [/group|DH|グループ/i],
        answerText: 'Phase1: DH グループが拠点側 group 2、本社側 group 14 で一致せず、提案が受け入れられない',
        hint: '<code>show crypto isakmp sa</code> の state、<code>show logging | include CRYPTO</code>、両機器の <code>show crypto isakmp policy</code>',
        explain: 'MM_NO_STATE（Main Mode が進まない）と「phase 1 SA policy not acceptable」は、Phase1 のパラメータ不一致を示します。鍵の不一致なら MM_KEY_EXCH あたりで止まり、ログも異なります。' },
      { kind: 'fix', title: 'Phase1 の修正', q: 'BR-RT12 の ISAKMP ポリシーを設計書どおりに直してください（本社側は変更しない）。',
        fixes: ['p1'], verify: { device: 'BR-RT12', cmd: /^show crypto isakmp sa$/, label: '<code>show crypto isakmp sa</code> で QM_IDLE を確認' }, noTrap: ['hq'],
        explain: '<pre>crypto isakmp policy 10\n group 14</pre>Phase1 は確立しました（QM_IDLE）。ただしまだ通信できません。次は Phase2 です。' },
      { kind: 'fix', title: 'Phase2 の修正', q: 'Phase1 確立後、<code>show logging</code> に「invalid id info」が出ています。暗号化対象（crypto ACL）を設計書どおりに直し、拠点から本社のサーバ（10.0.5.20）へ ping が通ることを確認してください。設定は保存します。',
        fixes: ['p1', 'acl'], verify: { device: 'BR-RT12', cmd: /^ping 10\.0\.5\.20 source gi0\/1$/, label: '<code>ping 10.0.5.20 source Gi0/1</code>' }, save: 'BR-RT12', noTrap: ['hq'],
        failMsg: 'VPN-HQ の宛先が 10.0.0.0/8（0.255.255.255）になっています。古い行を消し（<code>no 10</code>）、<code>permit ip 10.12.0.0 0.0.0.255 10.0.0.0 0.0.255.255</code> を入れます。',
        explain: '<pre>ip access-list extended VPN-HQ\n no 10\n 20 permit ip 10.12.0.0 0.0.0.255 10.0.0.0 0.0.255.255</pre>Phase2 では両端の暗号化対象（Proxy ID）が鏡像になっている必要があります。本社側は 10.0.0.0/16 ⇔ 10.12.0.0/24 なので、拠点側も 10.12.0.0/24 ⇔ 10.0.0.0/16 にします。' },
    ],
    debrief: `<h3>IPsec が上がらないときの見方</h3><ul><li>Phase1（IKE SA）: <code>show crypto isakmp sa</code>。MM_NO_STATE → 提案の不一致や到達性、MM_KEY_EXCH → 鍵の不一致を疑う。</li><li>Phase2（IPsec SA）: <code>show crypto ipsec sa</code> の ident と encaps/decaps。Proxy ID（暗号化対象）は両端で鏡像に。</li><li>パラメータは設計書の表で両端を並べて照合する。テンプレートで作る側（本社）を安易に変えない。</li></ul>`,
  };

  // ---------------------------------------------------------------- QoS: 音声が途切れる（トラフィックジェネレータ）
  const qosModel = (s) => {
    const shaped = s.applied.has('sp');
    const trust = s.applied.has('trust');
    const classes = [
      { name: 'VOICE (LLQ)', match: st => st.dscp === 46 && trust, priority: 10 },
      { name: 'BUSINESS', match: st => st.dscp === 26 && trust, pct: 40 },
      { name: 'class-default', default: true, pct: 60 },
    ];
    // service-policy が無いと、キャリア側で 50M に制限され、ルータの出口は FIFO で溢れる
    return { mbps: 50, lineMbps: 1000, latency: 8, queueMs: 120, qos: shaped ? { classes } : null };
  };
  const qos = {
    id: 'qos-voice-policy', stage: 5, level: 3, type: 'trouble', time: '35分',
    title: 'バックアップの時間帯に拠点の IP 電話が途切れる',
    skills: ['QoS', 'LLQ', 'シェーピング', 'DSCP の信頼', 'トラフィックジェネレータ'],
    scenario: `
      <p>拠点 BR03 の WAN は物理 1G ですが、契約帯域は <b>50Mbps</b>（超過分はキャリア側で破棄）です。夜間のファイル同期が日中にずれ込んだ日から「電話の声が途切れる」と苦情が出ています。先月、WAN 回線の交換工事がありました。</p>
      <p>設計では、BR-RT03 の WAN 出口で 50M にシェーピングし、その中で音声（EF）を優先（LLQ 10M）、業務（AF31）に 40% を割り当てます。IP 電話は EF でマーキングし、アクセススイッチ ACC-BR03 で信頼（trust）する設計です。</p>
      <p>拠点に置いた試験機 TGEN-BR03（トラフィックジェネレータ）から本社の受信機へ試験トラフィックを流して、状態を確認できます。</p>`,
    topology: `
   [IP電話/PC] ── Gi0/5 [ACC-BR03] ── [BR-RT03] Gi0/0 (物理1G / 契約50M) ── WAN ── 本社
   [TGEN-BR03] ── Gi0/24 [ACC-BR03]`,
    cli: {
      devices: {
        'TGEN-BR03': {
          type: 'linux', prompt: 'tester@tgen-br03:~', label: 'TGEN-BR03 (トラフィックジェネレータ)',
          tgen: { path: s => qosModel(s) },
          outputs: { 'tgen help': '（tgen help で使い方を表示）' },
        },
        'BR-RT03': {
          suggest: ['show policy-map interface Gi0/0', 'show running-config interface Gi0/0', 'show policy-map WAN-SHAPE', 'show interfaces Gi0/0 | include drops|rate'],
          outputs: {
            'show policy-map interface Gi0/0': (a, s) => a.has('sp') ? ` GigabitEthernet0/0

  Service-policy output: WAN-SHAPE

    Class-map: class-default (match-any)
      shape (average) cir 50000000, bc 200000, be 0
      Service-policy : WAN-QOS
        Class-map: VOICE (match-any)
          Match:  dscp ef (46)
          Priority: 10000 kbps, burst bytes 250000
          (pkts matched/bytes) ${s.vars.lastTgen ? '182231/36446200' : '0/0'}
        Class-map: BUSINESS (match-any)
          Match:  dscp af31 (26)
          bandwidth remaining 40%
        Class-map: class-default (match-any)
          bandwidth remaining 60%` : ' GigabitEthernet0/0\n\n（service-policy は適用されていません）',
            'show running-config interface Gi0/0': a => `interface GigabitEthernet0/0
 description WAN (契約 50Mbps)
 ip address 10.254.3.2 255.255.255.252
 bandwidth 50000${a.has('sp') ? '\n service-policy output WAN-SHAPE' : ''}
end`,
            'show policy-map WAN-SHAPE': `  Policy Map WAN-SHAPE
    Class class-default
      Average Rate Traffic Shaping
      cir 50000000 (bps)
      service-policy WAN-QOS
  Policy Map WAN-QOS
    Class VOICE
      priority 10000 (kbps)
    Class BUSINESS
      bandwidth remaining 40 (%)
    Class class-default
      bandwidth remaining 60 (%)`,
            'show interfaces Gi0/0 | include drops|rate': (a, s) => `  Input queue: 0/375/0/0 (size/max/drops/flushes); Total output drops: ${a.has('sp') ? '1820 (shaper)' : '0'}
  5 minute output rate ${s.vars.lastTgen ? Math.round(s.vars.lastTgen.reduce((x, r) => x + r.offered, 0) * 1e6) : 2310000} bits/sec`,
          },
        },
        'ACC-BR03': {
          suggest: ['show mls qos interface Gi0/5', 'show mls qos interface Gi0/24', 'show running-config interface Gi0/5', 'show mls qos'],
          outputs: {
            'show mls qos': 'QoS is enabled\nQoS ip packet dscp rewrite is enabled',
            'show mls qos interface Gi0/5': a => `GigabitEthernet0/5\ntrust state: ${a.has('trust') ? 'trust dscp' : 'not trusted'}\ntrust mode: ${a.has('trust') ? 'trust dscp' : 'not trusted'}\ntrust enabled flag: ena\nCOS override: dis\ndefault COS: 0`,
            'show mls qos interface Gi0/24': a => `GigabitEthernet0/24\ntrust state: ${a.has('trust') ? 'trust dscp' : 'not trusted'}\ntrust mode: ${a.has('trust') ? 'trust dscp' : 'not trusted'}`,
            'show running-config interface Gi0/5': a => `interface GigabitEthernet0/5
 switchport access vlan 10
 switchport voice vlan 30
 switchport mode access${a.has('trust') ? '\n mls qos trust dscp' : ''}
 spanning-tree portfast edge
end`,
          },
        },
      },
      fixes: [
        { id: 'sp', device: 'BR-RT03', any: [P('interface gi0/0 / service-policy output wan-shape')] },
        { id: 'trust', device: 'ACC-BR03', all: [P('interface gi0/5 / mls qos trust dscp'), P('interface gi0/24 / mls qos trust dscp')] },
      ],
    },
    tasks: [
      { kind: 'input', title: '現状を測る', q: 'TGEN-BR03 で音声（EF, 2M, 200 バイト）と業務バックアップ（BE, 80M, 1518 バイト）の 2 ストリームを作り、同時に流してください。<br><code>tgen add voice rate=2M size=200 dscp=ef</code> / <code>tgen add bulk rate=80M size=1518 dscp=be</code> / <code>tgen run</code><br>voice の損失率（Loss %）は約何 % でしたか？（整数）',
        placeholder: '例: 10', check: v => { const n = parseFloat(v); return n >= 30 && n <= 45 ? true : 'tgen run の結果で voice 行の Loss % を入力します（2 ストリームを定義してから run）。'; },
        answerText: '約 39%', explain: 'QoS が効いていないと、契約 50M を超えた分は音声も含めて同じ割合で捨てられます（FIFO）。遅延も 100ms 以上に増え、通話品質に致命的です。' },
      { kind: 'locate',
        title: '原因の特定（1 つ目）',
        q: 'BR-RT03 と ACC-BR03 で調べ、音声が優先されない原因を 1 つ答えてください。原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: ['BR-RT03', 'ACC-BR03'],
        where: [/service-policy|ポリシー|policy|シェーピング|shap|LLQ|QoS|trust|信頼|DSCP/i],
        answerText: 'BR-RT03 の WAN IF に service-policy（シェーピング + LLQ）が適用されていない。もう 1 つは ACC-BR03 の電話・試験機ポートで DSCP を信頼していない',
        hint: '<code>show policy-map interface Gi0/0</code>、<code>show mls qos interface Gi0/5</code>',
        explain: 'QoS は「マーキング（または信頼）→ 分類 → キューイング」が端から端まで揃って初めて効きます。スイッチで mls qos が有効なのに trust がないと、DSCP は 0 に書き換えられます。' },
      { kind: 'locate',
        title: '原因の特定（2 つ目）',
        q: '原因はもう 1 か所あります。1 つ目と別の機器・設定について、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: ['ACC-BR03', 'BR-RT03'],
        where: [/trust|信頼|DSCP|マーキング|service-policy|ポリシー|policy|シェーピング|LLQ/i],
        answerText: 'ACC-BR03 の電話（Gi0/5）・試験機（Gi0/24）ポートで DSCP を信頼しておらず、EF が 0 に書き換えられている（1 つ目と合わせて、BR-RT03 の WAN IF の service-policy 未適用）',
        explain: '音声の優先は「端末でマーキング → スイッチで信頼 → ルータで優先」の全区間がそろって初めて効きます。ルータの service-policy だけ戻しても、手前のスイッチで EF が 0 に書き換えられていれば LLQ に入りません。' },
      { kind: 'fix', title: '修正と再測定', q: 'BR-RT03 の WAN IF に service-policy を適用し、ACC-BR03 の Gi0/5（電話）と Gi0/24（試験機）で DSCP を信頼するよう設定してください。もう一度 <code>tgen run</code> で voice の損失が 0% になることを確認します。',
        fixes: ['sp', 'trust'], verify: { device: 'TGEN-BR03', cmd: /^tgen run/, label: 'TGEN-BR03 で <code>tgen run</code>' },
        explain: '<pre>BR-RT03(config)# interface Gi0/0\nBR-RT03(config-if)# service-policy output WAN-SHAPE\nACC-BR03(config)# interface range Gi0/5 , Gi0/24\nACC-BR03(config-if)# mls qos trust dscp</pre>シェーピングで「キャリアに捨てられる前に自分で並べ替える」ことで、超過時も音声を優先できます。bulk は 50M − 音声分に収まるよう削られ、遅延が増えるのはバックアップ側です。' },
      { kind: 'choice', title: '試験の追加', q: 'LLQ の上限（10M）を超える音声が流れた場合の動作も確認したい。試験として適切なのは？',
        options: ['voice を 15M にして run し、EF の超過分が破棄（ポリシング）され、他クラスの帯域が守られることを確認する', '試験不要', 'bulk を 0 にして確認する', 'LLQ を 50M にする'],
        answer: 0, explain: 'LLQ は輻輳時に上限を超えた分を捨てます（他クラスを飢えさせないため）。上限を超えたときの動作も試験で確認し、同時通話数の上限（例: G.711 で約 100 回線分）として運用に伝えます。' },
    ],
    debrief: `<h3>WAN の QoS の基本</h3><ul><li>契約帯域が物理速度より小さい回線では、<b>シェーピング</b>しないと QoS が効かない（キューが溜まるのはキャリア側）。</li><li>端末 → スイッチ（trust / マーキング）→ ルータ（分類・LLQ）まで一貫して設計する。</li><li>回線交換・機器交換の手順書に「service-policy の再適用と確認」を入れる。</li><li>トラフィックジェネレータで、輻輳時のクラスごとの損失・遅延を測って合否判定する。</li></ul>`,
  };

  // ---------------------------------------------------------------- 無線 LAN 設計
  const wlan = {
    id: 'wlan-channel-design', stage: 5, level: 2, type: 'design', time: '30分',
    title: '新オフィスの無線 LAN を設計する（チャネル・AP 台数・SSID）',
    skills: ['無線 LAN', 'チャネル設計', 'AP 台数見積もり', 'SSID 設計'],
    scenario: `
      <p>新オフィス（1 フロア 1,200㎡、執務席 240 名、会議室 10 室）の無線 LAN を設計します。PC は全員ノート PC で、無線が主回線になります。Web 会議が多く、1 人あたり 3Mbps を確保したい。来客用のゲスト Wi-Fi も必要です。</p>`,
    tasks: [
      { kind: 'choice', title: '2.4GHz のチャネル', q: '2.4GHz 帯で AP を並べるとき、隣接 AP に割り当てるチャネルの組み合わせとして適切なのは？',
        options: ['1, 2, 3', '1, 6, 11', '1, 7, 13', 'すべて 6'],
        answer: 1, explain: '2.4GHz は 20MHz 幅で重ならないチャネルが 3 つ（日本では 1/6/11 または 1/7/13 も可能ですが、海外製端末との互換性から 1/6/11 が一般的）。重なるチャネルを隣接させると干渉します。' },
      { kind: 'choice', title: '5GHz のチャネル幅', q: '高密度オフィスの 5GHz で、チャネル幅の選び方として適切なのは？',
        options: ['速度優先ですべて 160MHz', '20MHz または 40MHz にして使えるチャネル数を増やし、隣接 AP の干渉を避ける', 'すべて同じチャネル', 'DFS チャネル（W53/W56）は使わない方がよいので W52 の 4 チャネルだけ'],
        answer: 1, explain: '幅を広げると 1 台あたりは速くなりますが、使えるチャネル数が減り、AP 同士が干渉します。高密度では 20/40MHz が基本です。DFS チャネルはレーダー検知で一時停止する可能性がありますが、チャネル数確保のため一般に利用します。' },
      { kind: 'input', title: 'AP 台数の見積もり', q: '同時接続 240 台、1 台あたり 3Mbps。AP 1 台の実効スループットを 150Mbps（5GHz、40MHz 幅、端末混在時の目安）とすると、容量から見た AP の最低台数は？',
        placeholder: '台数', check: v => +v === 5 ? true : '必要帯域の合計 ÷ AP 1 台の実効スループット（切り上げ）。',
        answerText: '5 台（720Mbps ÷ 150Mbps = 4.8 → 5）', explain: '240 × 3 = 720Mbps、÷150 = 4.8 → 5 台。ただしこれは容量だけの下限です。実際は面積（カバレッジ）、壁・会議室、AP 1 台あたりの接続数の上限（例: 30〜50 台）も考えると、10 台前後になります。' },
      { kind: 'multi', title: 'SSID の設計', q: 'SSID の設計として適切なものをすべて選んでください。',
        options: ['SSID は必要最小限にする（SSID ごとにビーコンが増え、通信時間を圧迫するため）', '社員用は 802.1X（WPA2/WPA3-Enterprise）、ゲストは別 SSID・別 VLAN でインターネットのみ', 'ゲストは端末同士の通信を禁止（クライアント分離）', '部署ごとに SSID を 10 個作る'],
        answer: [0, 1, 2], explain: '部署の分離は SSID を増やすのではなく、802.1X の認証結果で VLAN を割り当てる（ダイナミック VLAN）方法が一般的です。' },
      { kind: 'design', title: '無線 LAN 設計のまとめ', q: '設計の要点（AP 台数と配置の考え方、チャネルと出力、SSID と認証、ローミング、配線と PoE、事前・事後のサーベイ）を箇条書きでまとめてください。',
        points: [
          { label: 'AP 台数を容量と面積の両方から決める', kw: /(台数|容量|面積|カバレッジ)/ },
          { label: 'チャネル設計（2.4G は 1/6/11、5G は 20/40MHz）と出力調整', kw: /(チャネル|1\/6\/11|出力|40MHz|20MHz)/i },
          { label: 'SSID は最小限、社員は 802.1X、ゲストは分離', kw: /(802\.1x|enterprise|ゲスト|分離)/i },
          { label: 'ローミング（802.11r/k/v など）', kw: /(ローミング|802\.11r|11r)/i },
          { label: 'PoE 給電（スイッチの給電容量・規格 802.3at/bt）', kw: /(poe|給電)/i },
          { label: 'サイトサーベイ（設置前のシミュレーション・設置後の実測）', kw: /(サーベイ|ヒートマップ|実測)/ },
        ],
        model: `<ul><li>AP 台数: 容量（720Mbps → 5 台以上）とカバレッジ（1 台 100〜150㎡目安）から 10 台。会議室の多いエリアは密に。</li><li>チャネル: 5GHz 主体、40MHz 幅（会議室密集部は 20MHz）。2.4GHz は 1/6/11、一部 AP の 2.4GHz は停止して干渉を減らす。出力は自動調整（RRM）＋上限設定。</li><li>SSID: 社員（WPA3/WPA2-Enterprise、802.1X、ダイナミック VLAN）、ゲスト（WPA2-PSK または Web 認証、ゲスト VLAN、クライアント分離、帯域制限）の 2 つ。</li><li>ローミング: 802.11r/k/v を有効化（対応端末を確認）。</li><li>配線・給電: 各 AP に Cat6A、PoE+（802.3at）以上。スイッチの給電容量を合計で確認。</li><li>サーベイ: 図面でシミュレーション → 設置後に実測（RSSI -67dBm 以上、SNR 25dB 以上を目安）し、チャネル・出力を調整。</li></ul>` },
    ],
    debrief: `<h3>無線 LAN 設計の要点</h3><ul><li>無線は「共有媒体」。容量は AP あたり・チャネルあたりで考える。</li><li>チャネルの重なり（同一チャネル干渉）を避けるのが品質の基本。</li><li>設計値（RSSI・SNR の目標）を決め、設置後のサーベイで実測して合否判定する。</li></ul>`,
  };

  // ---------------------------------------------------------------- ロードバランサ設計
  const lb = {
    id: 'lb-healthcheck-design', stage: 5, level: 3, type: 'design', time: '30分',
    title: '社内 Web システムのロードバランサを設計する',
    skills: ['ロードバランサ', 'ヘルスチェック', 'SNAT', 'セッション維持'],
    scenario: `
      <p>社内の業務 Web システム（Web サーバ 3 台、HTTPS）をロードバランサ配下に置きます。要件は次のとおりです。</p>
      <ul><li>アプリはログイン状態をサーバのメモリに持つ（同じ利用者は同じサーバへ振り分けたい）</li>
      <li>アプリが異常（DB 接続不可など）なサーバには振り分けない</li>
      <li>サーバの OS 更新は 1 台ずつ、利用者を切らずに行いたい</li>
      <li>アクセスログには利用者の端末 IP を残したい</li></ul>`,
    tasks: [
      { kind: 'choice', title: 'ヘルスチェック', q: '「アプリが異常なサーバには振り分けない」ために適切なヘルスチェックは？',
        options: ['ICMP（ping）', 'TCP 443 の接続確認', 'HTTPS でヘルスチェック用 URL（例: /health。アプリが DB まで確認して 200 を返す）を取得し、応答コードと内容を確認', 'ヘルスチェックなし'],
        answer: 2, explain: 'ping や TCP 接続では、OS や Web サーバプロセスは生きているがアプリが異常、という状態を検出できません。アプリ側に状態確認用の URL を用意してもらうのが確実です。' },
      { kind: 'choice', title: 'セッション維持', q: 'ログイン状態をサーバのメモリに持つアプリで、同じ利用者を同じサーバに振り分ける方法として、社内の NAT 環境でも偏りにくいのは？',
        options: ['送信元 IP アドレスによるセッション維持', 'Cookie によるセッション維持（LB が Cookie を挿入）', 'ラウンドロビンのみ', 'DNS ラウンドロビン'],
        answer: 1, explain: '拠点からプロキシや NAT を経由すると、多数の利用者が同じ送信元 IP に見え、IP によるセッション維持では 1 台に偏ります。HTTPS の場合、LB で TLS を終端（SSL オフロード）しないと Cookie を扱えない点にも注意します。' },
      { kind: 'multi', title: 'SNAT と端末 IP', q: 'LB が SNAT（送信元を LB のアドレスに変換）する構成について正しいものをすべて選んでください。',
        options: ['SNAT すると、サーバの戻り経路が LB を通ることが保証され、構成が簡単になる', 'SNAT するとサーバから見た送信元は LB になるので、端末 IP は X-Forwarded-For ヘッダで渡してログに残す', 'SNAT しない場合、サーバのデフォルトゲートウェイを LB にするなど、戻りが LB を通る経路設計が必要', 'SNAT すると HTTPS が使えない'],
        answer: [0, 1, 2], explain: '戻りが LB を通らないと、TCP の状態が崩れて通信できません（非対称）。SNAT + X-Forwarded-For が最も一般的な構成です。' },
      { kind: 'choice', title: 'メンテナンス', q: 'サーバ 1 台を、利用者を切らずに停止するための LB の操作は？',
        options: ['いきなりサーバを停止する', 'そのサーバを無効化（disable / drain）し、新規の振り分けを止め、既存セッションが終わってから停止する', 'ヘルスチェックを止める', 'LB を再起動する'],
        answer: 1, explain: 'drain（新規は振らず既存は継続）で、セッションが減ったのを確認してから停止します。手順書に「接続数が 0 になったことを確認」を入れます。' },
      { kind: 'design', title: 'LB 設計のまとめ', q: 'LB 設計の要点（構成、振り分け方式、ヘルスチェック、セッション維持、SNAT とログ、証明書、LB 自体の冗長、メンテナンス手順）を箇条書きでまとめてください。',
        points: [
          { label: 'L7 ヘルスチェック（/health の応答内容まで確認）', kw: /(ヘルスチェック|health)/i },
          { label: 'Cookie によるセッション維持（TLS 終端が前提）', kw: /(cookie|クッキー)/i },
          { label: 'SNAT と X-Forwarded-For', kw: /(snat|x-forwarded-for|xff)/i },
          { label: '証明書の配置（LB で TLS 終端、更新期限の管理）', kw: /(証明書|tls|ssl)/i },
          { label: 'LB 自体の冗長（2 台構成、セッション同期）', kw: /(冗長|2台|二台|ha構成|アクティブ)/i },
          { label: 'drain を使ったメンテナンス手順', kw: /(drain|無効化|切り離)/i },
        ],
        model: `<ul><li>構成: LB 2 台（アクティブ/スタンバイ、設定・セッション同期）。VIP 1 つ、SNAT あり。</li><li>振り分け: 最小接続数（least connections）。</li><li>ヘルスチェック: HTTPS GET /health、200 と応答本文の文字列を確認。間隔 5 秒、3 回失敗で除外。</li><li>セッション維持: LB で TLS を終端し、Cookie 挿入方式。タイムアウトはアプリのセッション時間に合わせる。</li><li>ログ: X-Forwarded-For を付与し、Web サーバのログ形式を変更してもらう。</li><li>証明書: LB に配置。期限を監視し、更新手順を作る。</li><li>メンテナンス: 対象を drain → 接続数 0 を確認 → 停止・更新 → ヘルスチェック合格を確認して有効化。</li></ul>` },
    ],
    debrief: `<h3>LB 設計のポイント</h3><ul><li>ヘルスチェックは「サービスとして正常か」を見る。</li><li>戻り経路（SNAT かゲートウェイ指定か）を最初に決める。</li><li>LB を入れるとサーバから端末 IP が見えなくなる。ログ・アクセス制御への影響をアプリ担当と合意する。</li></ul>`,
  };

  NW.addLabs([dhcpDns, dot1x, ipsec, qos, wlan, lb]);
})();
