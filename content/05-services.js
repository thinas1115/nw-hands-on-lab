(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- ACL 順序（トラブル）
  const GUEST = '10.50.0.23';
  const T = {
    dns: { proto: 'udp', src: GUEST, dst: '10.0.100.53', dport: 53 },
    smb: { proto: 'tcp', src: GUEST, dst: '10.0.100.10', dport: 445 },
    rdpDns: { proto: 'tcp', src: GUEST, dst: '10.0.100.53', dport: 3389 },
    icmpIn: { proto: 'icmp', src: GUEST, dst: '10.0.100.10' },
    web: { proto: 'tcp', src: GUEST, dst: '93.184.215.14', dport: 443 },
  };
  function aclEntries(s) { return s.vars.removed ? [] : s.vars.acl.map(e => ACL.parseLine(`${e.seq} ${e.text}`)); }
  function ev(s, pkt) { if (s.vars.removed) return 'permit'; return ACL.evaluate(aclEntries(s), pkt).action; }
  const baseCounts = { 10: 18234, 20: 0, 30: 99102 };
  const aclOrder = {
    id: 'acl-guest-dns', stage: 5, level: 2, type: 'trouble', time: '25分',
    title: 'ゲスト Wi-Fi の社内遮断 ACL を入れたら名前解決ができなくなった',
    skills: ['拡張 ACL', '評価順序', 'シーケンス番号', '暗黙の deny'],
    scenario: `
      <p>ゲスト Wi-Fi (VLAN 50, <code>10.50.0.0/24</code>) から社内ネットワーク (<code>10.0.0.0/8</code>) への通信を遮断するため、昨日 CORE-SW01 の SVI に ACL <code>GUEST-IN</code> を適用しました。
      来客用の DNS は社内の DNS キャッシュサーバ <code>10.0.100.53</code> を DHCP で配布しているため、「DNS だけは許可する行を入れた」とのことです。</p>
      <p>今朝、受付から「来客の PC が Web を見られない」と連絡がありました。CORE-SW01 と、検証用にゲスト Wi-Fi に接続した GUEST-PC を使って調査・修正してください。</p>`,
    topology: `
  [GUEST-PC 10.50.0.23] ~~ Wi-Fi ~~ [AP] ── VLAN50
                                            │
                                  [CORE-SW01] interface Vlan50 (10.50.0.1)
                                     ip access-group GUEST-IN in
                                            │
                     ┌──────────────────────┴───────────┐
             社内 10.0.0.0/8                     インターネット (FW 経由)
       DNS 10.0.100.53 / ファイル 10.0.100.10`,
    cli: {
      vars: { acl: [{ seq: 10, text: 'deny ip 10.50.0.0 0.0.0.255 10.0.0.0 0.255.255.255' }, { seq: 20, text: 'permit udp any host 10.0.100.53 eq domain' }, { seq: 30, text: 'permit ip any any' }], removed: false },
      devices: {
        'CORE-SW01': {
          suggest: ['show access-lists GUEST-IN', 'show ip interface Vlan50 | include access list', 'show running-config interface Vlan50'],
          outputs: {
            'show access-lists GUEST-IN': (a, s) => s.vars.removed ? '' : 'Extended IP access list GUEST-IN\n' + s.vars.acl.map(e => {
              let cnt = baseCounts[e.seq] != null && e.orig !== false ? baseCounts[e.seq] : null;
              if (e.seq !== 10 && e.seq !== 30 && s.vars.acl.some(x => x === e)) {
                const r = ACL.evaluate(aclEntries(s), T.dns); if (r.entry && r.entry.seq === e.seq) cnt = 37;
              }
              return `    ${e.seq} ${e.text}${cnt ? ` (${cnt} matches)` : ''}`;
            }).join('\n'),
            'show ip interface Vlan50 | include access list': (a, s) => `  Outgoing access list is not set\n  Inbound  access list is GUEST-IN${s.vars.removed ? '  ※ACL 本体が存在しないため、全通信が許可されています' : ''}`,
            'show running-config interface Vlan50': `
interface Vlan50
 description GUEST-WIFI
 ip address 10.50.0.1 255.255.255.0
 ip access-group GUEST-IN in
 ip helper-address 10.0.100.67
end`,
          },
        },
        'GUEST-PC': {
          type: 'pc', label: 'GUEST-PC',
          suggest: ['nslookup www.example.com', 'ping 10.0.100.10', 'ping 93.184.215.14', 'Test-NetConnection 10.0.100.10 -Port 445', 'ipconfig /all'],
          outputs: {
            'nslookup www.example.com': (a, s) => ev(s, T.dns) === 'permit' ? `Server:  dns-cache.corp.example.local
Address:  10.0.100.53

Non-authoritative answer:
Name:    www.example.com
Address:  93.184.215.14` : `DNS request timed out.
    timeout was 2 seconds.
Server:  UnKnown
Address:  10.0.100.53

DNS request timed out.
    timeout was 2 seconds.
*** Request to UnKnown timed-out`,
            'ping 10.0.100.10': (a, s) => ev(s, T.icmpIn) === 'permit' ? `Pinging 10.0.100.10 with 32 bytes of data:
Reply from 10.0.100.10: bytes=32 time=2ms TTL=127
Reply from 10.0.100.10: bytes=32 time=1ms TTL=127

（⚠ 来客端末から社内サーバに到達できてしまっています）` : `Pinging 10.0.100.10 with 32 bytes of data:
Reply from 10.50.0.1: Destination net unreachable.
Reply from 10.50.0.1: Destination net unreachable.

Ping statistics for 10.0.100.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`,
            'ping 93.184.215.14': `Pinging 93.184.215.14 with 32 bytes of data:
Reply from 93.184.215.14: bytes=32 time=6ms TTL=52
Reply from 93.184.215.14: bytes=32 time=6ms TTL=52

Ping statistics for 93.184.215.14:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),`,
            'Test-NetConnection 10.0.100.10 -Port 445': (a, s) => `ComputerName     : 10.0.100.10
RemoteAddress    : 10.0.100.10
RemotePort       : 445
TcpTestSucceeded : ${ev(s, T.smb) === 'permit' ? 'True   ← ⚠ 来客から社内ファイルサーバに接続できてしまう' : 'False'}`,
            'ipconfig /all': `   IPv4 Address. . . . . . . . . . . : 10.50.0.23(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.50.0.1
   DHCP Server . . . . . . . . . . . : 10.0.100.67
   DNS Servers . . . . . . . . . . . : 10.0.100.53`,
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        if (dev !== 'CORE-SW01') return;
        if (/^no ip acc\S* ext\S* guest-in$/.test(full)) {
          sim.vars.removed = true; if (!sim.trapsHit.includes('rm')) sim.trapsHit.push('rm');
          return 'ACL 本体を削除しました。Vlan50 の ip access-group は残っていますが、IOS では「存在しない ACL」は全許可として扱われます。来客から社内へ全通信が通る状態です。';
        }
        if (!/^ip acc\S* ext\S* guest-in$/.test(ctx)) return;
        if (sim.vars.removed) { sim.vars.removed = false; sim.vars.acl = []; }
        let m = line.match(/^no (\d+)$/);
        if (m) { sim.vars.acl = sim.vars.acl.filter(e => e.seq !== +m[1]); return; }
        m = line.match(/^no (permit|deny) (.+)$/);
        if (m) { const t = (m[1] + ' ' + m[2]); sim.vars.acl = sim.vars.acl.filter(e => e.text !== t); return; }
        m = line.match(/^(?:(\d+) )?((?:permit|deny) .+)$/);
        if (!m) return;
        try { ACL.parseLine(m[2]); } catch (e) { return { text: '% Invalid input: ' + e.message, cls: 'err' }; }
        const seq = m[1] ? +m[1] : (sim.vars.acl.length ? Math.max(...sim.vars.acl.map(e => e.seq)) + 10 : 10);
        if (sim.vars.acl.some(e => e.seq === seq)) return { text: '% Duplicate sequence number', cls: 'err' };
        sim.vars.acl.push({ seq, text: m[2], orig: false });
        sim.vars.acl.sort((x, y) => x.seq - y.seq);
        if (!m[1]) return { text: `（シーケンス番号を省略したため ${seq} 番＝末尾に追加されました）`, cls: 'sys' };
      },
      fixes: [{ id: 'acl', test: s => !s.vars.removed && ev(s, T.dns) === 'permit' && ev(s, T.smb) === 'deny' && ev(s, T.rdpDns) === 'deny' && ev(s, T.icmpIn) === 'deny' && ev(s, T.web) === 'permit' }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'CORE-SW01 と GUEST-PC で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'CORE-SW01',
        where: [/GUEST-IN|ACL|アクセスリスト/i, /順|10|20|先|前/],
        answerText: 'ACL GUEST-IN で、DNS を許可する 20 行目より前に 10 行目の「社内宛 deny」に一致し、DNS が拒否されている',
        hint: '20 行目のマッチ数に注目。',
        explain: 'ACL は上から順に評価し、最初に一致した行で終了します。10.0.100.53 は 10.0.0.0/8 に含まれるため、10 行目で deny され、20 行目には到達しません。' },
      { kind: 'fix', title: '修正（社内遮断は維持）', q: 'ACL を<b>削除・再作成せずに</b>修正し、GUEST-PC で名前解決できること、社内（10.0.100.10）への通信は引き続き遮断されていることを確認してください。<br><span class="small">ヒント: <code>ip access-list extended GUEST-IN</code> モードでは、シーケンス番号を指定して行を挿入できます。</span>',
        fixes: ['acl'], verify: { device: 'GUEST-PC', cmd: /^nslookup www\.example\.com$/, label: 'GUEST-PC で <code>nslookup www.example.com</code>' }, noTrap: ['rm'],
        failMsg: '要件を満たしていません。DNS (UDP/53 → 10.0.100.53) は許可、社内宛（DNS サーバへの DNS 以外の通信を含む）は遮断されている必要があります。<code>show access-lists GUEST-IN</code> と GUEST-PC の Test-NetConnection / ping で確認しましょう。',
        explain: '<pre>ip access-list extended GUEST-IN\n 5 permit udp 10.50.0.0 0.0.0.255 host 10.0.100.53 eq domain\n no 20</pre>シーケンス番号による<b>挿入</b>なら、適用中の ACL を消さずに修正できます。ACL を削除して作り直すと、その間「全許可」または「全拒否」状態になり事故の元です。（実際の DNS は TCP/53 も使うため、<code>permit tcp ... eq domain</code> も入れるのが丁寧です）' },
      { kind: 'choice', title: 'レビュー観点', q: 'この ACL を事前レビューする際、最も効果的だった方法は？',
        options: ['行数が少ないので目視で十分', '要件を「許可すべき通信」「拒否すべき通信」の試験パターン表にし、ACL を上から評価して期待結果と突き合わせる（作業後も同じパターンで実機試験）', 'permit ip any any を最後に入れれば安全', 'ログを有効にしておけば問題ない'],
        answer: 1, explain: '要件 → 試験パターン → 期待値、を ACL 作成前に作るのが品質を上げる近道です。次の課題（ACL 設計）で実践します。' },
    ],
    debrief: `<h3>ACL の基本ルール</h3><ul><li>上から順に評価・最初の一致で終了・末尾に暗黙の deny。</li><li>例外（許可）は先、包括的な拒否は後。</li><li>行の挿入・削除はシーケンス番号で。ACL の丸ごと削除は避ける（存在しない ACL を参照する IF は全許可）。</li><li><code>show access-lists</code> のマッチ数は、意図した行に当たっているかを確認する最強の手がかり。</li></ul><p>練習: <a href="#/drill/acl">ACL 評価ドリル</a></p>`,
  };

  // ---------------------------------------------------------------- ACL 設計（自動採点）
  const cases = [
    { d: '一般ユーザ → Web サーバ 10.100.0.10 HTTPS(443)', p: { proto: 'tcp', src: '10.10.0.200', dst: '10.100.0.10', dport: 443 }, exp: 'permit' },
    { d: '一般ユーザ → Web サーバ 10.100.0.10 HTTP(80)', p: { proto: 'tcp', src: '10.10.0.150', dst: '10.100.0.10', dport: 80 }, exp: 'permit' },
    { d: '一般ユーザ → Web サーバ 10.100.0.10 SSH(22)', p: { proto: 'tcp', src: '10.10.0.150', dst: '10.100.0.10', dport: 22 }, exp: 'deny' },
    { d: '一般ユーザ → DNS 10.100.0.53 UDP/53', p: { proto: 'udp', src: '10.10.0.99', dst: '10.100.0.53', dport: 53 }, exp: 'permit' },
    { d: '一般ユーザ → DNS 10.100.0.53 TCP/53', p: { proto: 'tcp', src: '10.10.0.99', dst: '10.100.0.53', dport: 53 }, exp: 'permit' },
    { d: '一般ユーザ → DNS 10.100.0.53 RDP(3389)', p: { proto: 'tcp', src: '10.10.0.99', dst: '10.100.0.53', dport: 3389 }, exp: 'deny' },
    { d: '経理端末(10.10.0.0/26) → ファイルサーバ 10.100.0.20 SMB(445)', p: { proto: 'tcp', src: '10.10.0.12', dst: '10.100.0.20', dport: 445 }, exp: 'permit' },
    { d: '経理端末(10.10.0.63) → ファイルサーバ SMB(445)', p: { proto: 'tcp', src: '10.10.0.63', dst: '10.100.0.20', dport: 445 }, exp: 'permit' },
    { d: '一般ユーザ(10.10.0.64) → ファイルサーバ SMB(445)', p: { proto: 'tcp', src: '10.10.0.64', dst: '10.100.0.20', dport: 445 }, exp: 'deny' },
    { d: '一般ユーザ → サーバセグメント任意サーバへ ping', p: { proto: 'icmp', src: '10.10.0.180', dst: '10.100.0.77' }, exp: 'permit' },
    { d: '一般ユーザ → サーバ 10.100.0.77 の TCP 8080', p: { proto: 'tcp', src: '10.10.0.180', dst: '10.100.0.77', dport: 8080 }, exp: 'deny' },
    { d: '一般ユーザ → インターネット 203.0.113.80 HTTPS', p: { proto: 'tcp', src: '10.10.0.180', dst: '203.0.113.80', dport: 443 }, exp: 'permit' },
    { d: '一般ユーザ → 他拠点 10.20.5.5 TCP 3389', p: { proto: 'tcp', src: '10.10.0.180', dst: '10.20.5.5', dport: 3389 }, exp: 'permit' },
  ];
  function checkAclDesign(text) {
    let entries;
    try { entries = ACL.parse(text); } catch (e) { return '構文エラー: ' + e.message; }
    if (!entries.length) return 'ACL の行がありません。';
    if (entries.length > 12) return '行数が多すぎます（12 行以内で書けます）。まとめられる行がないか見直しましょう。';
    if (entries.some(e => e.proto === 'ip' && e.action === 'permit' && e.src.any && e.dst.any) && entries.findIndex(e => e.proto === 'ip' && e.action === 'permit' && e.src.any && e.dst.any) < entries.length - 1)
      return '<code>permit ip any any</code> より後ろの行は評価されません。';
    const bad = [];
    for (const c of cases) {
      const r = ACL.evaluate(entries, c.p);
      if (r.action !== c.exp) bad.push(`✗ ${c.d} … 期待 <b>${c.exp}</b> / 実際 ${r.action}（${r.index < 0 ? '暗黙の deny' : esc(r.entry.text)}）`);
    }
    if (bad.length) return `試験パターン ${cases.length} 件中 ${bad.length} 件 NG:<br>` + bad.slice(0, 4).join('<br>') + (bad.length > 4 ? '<br>…' : '');
    return true;
  }
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  const aclDesign = {
    id: 'acl-design-server', stage: 5, level: 3, type: 'design', time: '30分',
    title: 'サーバセグメント保護 ACL の設計（自動試験つき）',
    skills: ['拡張 ACL', 'ワイルドカード', '要件定義→試験パターン'],
    scenario: `
      <p>ユーザ VLAN (<code>10.10.0.0/24</code>) からサーバセグメント (<code>10.100.0.0/24</code>) へのアクセスを最小権限化します。
      ACL は L3 スイッチの <code>interface Vlan10</code> に <b>inbound</b> で適用します。要件は以下です。</p>
      <table class="t">
      <tr><th>#</th><th>要件</th></tr>
      <tr><td>1</td><td>Web サーバ <code>10.100.0.10</code> へ HTTP/HTTPS を許可</td></tr>
      <tr><td>2</td><td>DNS サーバ <code>10.100.0.53</code> へ DNS（UDP/TCP 53）を許可</td></tr>
      <tr><td>3</td><td>ファイルサーバ <code>10.100.0.20</code> の SMB (TCP 445) は<b>経理チーム端末 10.10.0.0〜10.10.0.63 からのみ</b>許可</td></tr>
      <tr><td>4</td><td>障害切り分けのため、サーバセグメントへの ICMP は許可</td></tr>
      <tr><td>5</td><td>上記以外のサーバセグメント宛は拒否</td></tr>
      <tr><td>6</td><td>サーバセグメント以外（インターネット、他拠点）宛は今回の制御対象外（許可）</td></tr></table>`,
    tasks: [
      { kind: 'text', title: 'ACL の作成', q: 'ACL のエントリを1行ずつ書いてください（<code>permit|deny プロトコル 送信元 [ポート] 宛先 [ポート]</code>。シーケンス番号は任意。ポートは数字か www / domain 等）。<br>「回答する」で 13 件の試験パターンに対して自動評価します。',
        placeholder: 'permit tcp 10.10.0.0 0.0.0.255 host 10.100.0.10 eq 443\n...\ndeny ip any 10.100.0.0 0.0.0.255\npermit ip any any',
        check: checkAclDesign,
        answerText: '下の解説の例を参照',
        explain: '一例: <pre>permit tcp 10.10.0.0 0.0.0.255 host 10.100.0.10 eq 80\npermit tcp 10.10.0.0 0.0.0.255 host 10.100.0.10 eq 443\npermit udp 10.10.0.0 0.0.0.255 host 10.100.0.53 eq 53\npermit tcp 10.10.0.0 0.0.0.255 host 10.100.0.53 eq 53\npermit tcp 10.10.0.0 0.0.0.63 host 10.100.0.20 eq 445\npermit icmp 10.10.0.0 0.0.0.255 10.100.0.0 0.0.0.255\ndeny   ip 10.10.0.0 0.0.0.255 10.100.0.0 0.0.0.255\npermit ip 10.10.0.0 0.0.0.255 any</pre>経理チーム範囲 10.10.0.0〜63 は <code>10.10.0.0 0.0.0.63</code>（/26）。最後の行は送信元を自セグメントに限定すると、なりすまし送信元（IP スプーフィング）も同時に落とせます。' },
      { kind: 'choice', title: '適用の注意', q: 'この ACL を Vlan10 に inbound で適用した後、ユーザ端末が<b>サーバからの戻りパケット</b>を受け取れるかについて正しいものは？',
        options: ['戻りパケットは Vlan10 の outbound を通るので、この inbound ACL の影響を受けない', '戻りパケットも同じ ACL で評価されるため、established の許可が必要', 'ステートフルなので自動で許可される', '戻りパケットは暗黙の deny で落ちる'],
        answer: 0, explain: '方向の理解が重要です。Vlan10 の inbound = ユーザ → (L3 スイッチ) の方向。サーバ → ユーザの戻りは Vlan10 の outbound なので評価されません。逆にサーバ側 SVI の outbound に適用する設計にした場合は戻り方向も考慮が必要です。IOS の ACL は<b>ステートレス</b>です。' },
    ],
    debrief: `<h3>実務での ACL 作成プロセス</h3><ol><li>要件を通信マトリクス（送信元 / 宛先 / プロトコル / ポート / 許可・拒否）に落とす</li><li><b>試験パターン表</b>を作る（境界値: 経理範囲の 63 と 64 など）</li><li>ACL を書き、机上で試験パターンを評価する（本ラボの自動評価に相当）</li><li>適用方向・適用位置を決める（送信元に近い inbound が基本）</li><li>実機適用後、同じパターン表で試験 → <code>show access-lists</code> のマッチ数も確認</li></ol>`,
  };

  // ---------------------------------------------------------------- NAT
  const nat = {
    id: 'nat-inside-missing', stage: 5, level: 2, type: 'trouble', time: '20分',
    title: '新設フロアの VLAN だけインターネットに出られない',
    skills: ['NAT/NAPT', 'inside/outside', 'NAT 対象 ACL'],
    scenario: `
      <p>4F の増床に伴い VLAN 40 (<code>10.40.0.0/24</code>) を新設しました。社内（他 VLAN）への通信は問題ありませんが、<b>インターネットに出られない</b>と申告がありました。既存の VLAN 10 / 20 はインターネット利用可能です。</p>
      <p>インターネット接続はエッジルータ EDGE-RT01 で NAPT（オーバーロード）しています。調査して修正してください。</p>`,
    topology: `
  VLAN10 10.10.0.0/24 ─┐
  VLAN20 10.20.0.0/24 ─┤ (dot1q trunk)
  VLAN40 10.40.0.0/24 ─┘
                [EDGE-RT01] Gi0/1.10 / .20 / .40
                    │ Gi0/0 203.0.113.2/30 (outside)
                  ISP`,
    cli: {
      devices: {
        'EDGE-RT01': {
          suggest: ['show ip nat statistics', 'show ip nat translations', 'show running-config | section interface GigabitEthernet0/1', 'show access-lists NAT-SRC', 'show running-config | include ip nat'],
          outputs: {
            'show ip nat statistics': a => `Total active translations: ${a.has('nat') ? 2311 : 1842} (0 static, ${a.has('nat') ? 2311 : 1842} dynamic; ${a.has('nat') ? 2311 : 1842} extended)
Peak translations: 4120
Outside interfaces:
  GigabitEthernet0/0
Inside interfaces:
  GigabitEthernet0/1.10, GigabitEthernet0/1.20${a.has('nat') ? ', GigabitEthernet0/1.40' : ''}
Hits: 81234411  Misses: 0
Dynamic mappings:
-- Inside Source
[Id: 1] access-list NAT-SRC interface GigabitEthernet0/0 refcount ${a.has('nat') ? 2311 : 1842}`,
            'show ip nat translations': a => `Pro Inside global         Inside local          Outside local         Outside global
tcp 203.0.113.2:4012      10.10.0.31:52211      142.250.196.110:443   142.250.196.110:443
tcp 203.0.113.2:4013      10.20.0.77:61022      13.107.42.14:443      13.107.42.14:443${a.has('nat') ? `
tcp 203.0.113.2:4101      10.40.0.15:50122      93.184.215.14:443     93.184.215.14:443
udp 203.0.113.2:4102      10.40.0.21:62011      8.8.8.8:53            8.8.8.8:53` : ''}
...`,
            'show running-config | section interface GigabitEthernet0/1': a => `interface GigabitEthernet0/1
 no ip address
interface GigabitEthernet0/1.10
 encapsulation dot1Q 10
 ip address 10.10.0.1 255.255.255.0
 ip nat inside
interface GigabitEthernet0/1.20
 encapsulation dot1Q 20
 ip address 10.20.0.1 255.255.255.0
 ip nat inside
interface GigabitEthernet0/1.40
 encapsulation dot1Q 40
 ip address 10.40.0.1 255.255.255.0${a.has('nat') ? '\n ip nat inside' : ''}`,
            'show access-lists NAT-SRC': `Standard IP access list NAT-SRC
    10 permit 10.0.0.0, wildcard bits 0.255.255.255 (81234411 matches)`,
            'show running-config | include ip nat': a => `ip nat inside
ip nat inside${a.has('nat') ? '\nip nat inside' : ''}
ip nat outside
ip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload`,
            'ping 8.8.8.8 source Gi0/1.40': a => a.has('nat') ? '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 4/5/6 ms' : '.....\nSuccess rate is 0 percent (0/5)',
          },
        },
      },
      fixes: [{ id: 'nat', device: 'EDGE-RT01', any: [P('interface gi0/1.40 / ip nat inside')] }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'EDGE-RT01 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'EDGE-RT01',
        where: [/40/, /inside/i],
        answerText: 'Gi0/1.40 に ip nat inside が設定されておらず、10.40.0.0/24 の通信が NAT されずにプライベートアドレスのまま ISP へ出ている',
        hint: '<code>show ip nat statistics</code> の Inside interfaces と、ACL の範囲を確認しましょう。',
        explain: 'NAT-SRC は 10.0.0.0/8 を許可しているので 10.40 も対象。足りないのは<b>受信 IF の inside 指定</b>です。NAT は「inside で受けて outside へ出る」パケットにだけ適用されます。' },
      { kind: 'fix', title: '修正と確認', q: '修正し、NAT 変換テーブルに VLAN 40 の端末が現れることを確認してください。',
        fixes: ['nat'], verify: { device: 'EDGE-RT01', cmd: /^show ip nat translations$|^ping 8\.8\.8\.8 source gi0\/1\.40$/, label: '<code>show ip nat translations</code> など' },
        explain: '<pre>interface GigabitEthernet0/1.40\n ip nat inside</pre>VLAN 新設の手順書テンプレートに「NAT inside」「DHCP リレー」「ACL」「監視登録」などの付帯設定チェックリストを入れておくと漏れを防げます。' },
    ],
    debrief: `<h3>NAT が効かない時の確認順</h3><ol><li>inside / outside の IF 指定</li><li>NAT 対象 ACL の範囲（送信元が含まれるか）</li><li>NAT ルールの outside IF / プール</li><li>戻り経路（ISP 側から NAT 後アドレスに戻ってくるか）</li><li><code>show ip nat translations</code> にエントリができるか、<code>debug ip nat</code>（本番では注意）</li></ol>`,
  };

  // ---------------------------------------------------------------- DHCP relay
  const dhcp = {
    id: 'dhcp-relay-missing', stage: 5, level: 2, type: 'trouble', time: '15分',
    title: '新フロアの PC だけ IP アドレスが配られない',
    skills: ['DHCP リレー', 'ip helper-address', 'DHCP の仕組み'],
    scenario: `
      <p>5F (VLAN 30, <code>10.1.30.0/24</code>) を開設しました。サーバチームは DHCP サーバ DHCP01 に 10.1.30.0/24 のスコープを作成済みと言っています。
      しかし 5F の PC はすべて 169.254.x.x になっています。他フロアは正常です。</p>`,
    topology: `
  [5F PC] ── VLAN30 ── [CORE-SW01] interface Vlan30 10.1.30.1
  [4F PC] ── VLAN20 ──      │       interface Vlan20 10.1.20.1
                            │
                     [DHCP01 10.0.100.67]`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show running-config interface Vlan20', 'show running-config interface Vlan30', 'show ip interface brief | include Vlan', 'show ip dhcp relay statistics'],
          outputs: {
            'show running-config interface Vlan20': `
interface Vlan20
 description 4F-USER
 ip address 10.1.20.1 255.255.255.0
 ip helper-address 10.0.100.67
end`,
            'show running-config interface Vlan30': a => `
interface Vlan30
 description 5F-USER
 ip address 10.1.30.1 255.255.255.0${a.has('relay') ? '\n ip helper-address 10.0.100.67' : ''}
end`,
            'show ip interface brief | include Vlan': `Vlan20                 10.1.20.1       YES NVRAM  up                    up
Vlan30                 10.1.30.1       YES manual up                    up`,
            'show ip dhcp relay statistics': a => `Message              Received   Relayed
BOOTREQUEST          ${a.has('relay') ? '  4521      4521' : '  3980      3980'}
DHCPDISCOVER         ${a.has('relay') ? '   812       812' : '   771       771'}
（Vlan30 での受信: ${a.has('relay') ? '41 / 転送 41' : '0 / 転送 0 — helper 未設定のためリレーされていません'}）`,
          },
        },
        'DHCP01': {
          type: 'pc', label: 'DHCP01 (Windows Server)', prompt: 'PS C:\\Users\\admin',
          suggest: ['Get-DhcpServerv4Scope', 'Get-DhcpServerv4ScopeStatistics', 'Get-DhcpServerv4OptionValue -ScopeId 10.1.30.0'],
          outputs: {
            'Get-DhcpServerv4Scope': `ScopeId         SubnetMask      Name           State    StartRange      EndRange        LeaseDuration
-------         ----------      ----           -----    ----------      --------        -------------
10.1.10.0       255.255.255.0   3F-USER        Active   10.1.10.21      10.1.10.250     8.00:00:00
10.1.20.0       255.255.255.0   4F-USER        Active   10.1.20.21      10.1.20.250     8.00:00:00
10.1.30.0       255.255.255.0   5F-USER        Active   10.1.30.21      10.1.30.250     8.00:00:00`,
            'Get-DhcpServerv4ScopeStatistics': a => `ScopeId         Free     InUse    PercentageInUse
-------         ----     -----    ---------------
10.1.10.0       102      128      55.65
10.1.20.0       88       142      61.73
10.1.30.0       ${a.has('relay') ? '189      41       17.83' : '230      0        0'}`,
            'Get-DhcpServerv4OptionValue -ScopeId 10.1.30.0': `OptionId   Name            Type       Value
--------   ----            ----       -----
3          Router          IPv4Address {10.1.30.1}
6          DNS Servers     IPv4Address {10.0.100.53, 10.0.100.54}
15         DNS Domain Name String      {corp.example.local}`,
          },
        },
        'PC-5F': {
          type: 'pc', label: 'PC-5F',
          suggest: ['ipconfig', 'ipconfig /renew'],
          outputs: {
            'ipconfig': (a, s) => s.vars.renewed ? `   IPv4 Address. . . . . . . . . . . : 10.1.30.57
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 10.1.30.1` : `   Autoconfiguration IPv4 Address. . : 169.254.11.204
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . :`,
            'ipconfig /renew': (a, s) => { if (a.has('relay')) { s.vars.renewed = true; return `Ethernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : 10.1.30.57\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 10.1.30.1`; } return 'An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.'; },
          },
        },
      },
      fixes: [{ id: 'relay', device: 'CORE-SW01', any: [P('interface vlan30 / ip helper-address 10.0.100.67')] }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'CORE-SW01・DHCP01・PC-5F で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'CORE-SW01',
        where: [/vlan ?30|30/i, /helper|リレー|relay/i],
        answerText: 'CORE-SW01 の Vlan30 に ip helper-address（DHCP リレー）が設定されていない',
        explain: '正常な Vlan20 には <code>ip helper-address 10.0.100.67</code> がありますが、Vlan30 にはありません。サーバ側のスコープがあっても、DISCOVER が DHCP01 まで届かなければ配られません。' },
      { kind: 'choice', title: '仕組みの理解', q: 'DHCP サーバが別セグメントにあるとき、DHCP DISCOVER が届かない理由は？',
        options: ['DHCP は TCP なのでルーティングされない', 'DISCOVER は宛先 255.255.255.255 のブロードキャストで、ルータ（L3）を越えないため', 'DHCP サーバが別 VLAN からの要求を拒否するため', 'ARP が解決できないため'],
        answer: 1, explain: 'ブロードキャストはルータを越えません。L3 スイッチの <code>ip helper-address</code>（DHCP リレー）が、受信したブロードキャストをユニキャストに変えてサーバへ転送し、その際 giaddr（受信 IF のアドレス 10.1.30.1）を入れます。サーバは giaddr を見てどのスコープから払い出すか決めます。' },
      { kind: 'fix', title: '修正と確認', q: 'CORE-SW01 を修正し、PC-5F で IP アドレスが取得できることを確認してください。',
        fixes: ['relay'], verify: { device: 'PC-5F', cmd: /^ipconfig( \/renew)?$/, when: s => s.vars.renewed, label: 'PC-5F で <code>ipconfig /renew</code>' },
        explain: '<pre>interface Vlan30\n ip helper-address 10.0.100.67</pre>DHCP サーバを冗長化している場合は helper-address を 2 行入れます。' },
    ],
    debrief: `<h3>DHCP が取れない時</h3><ul><li>端末: 169.254 = DISCOVER に応答なし。</li><li>L2: VLAN 所属・トランク（Lab「新入社員のPC」参照）。</li><li>L3: helper-address、DHCP サーバへの経路と戻り経路（サーバ → giaddr 宛）、途中 FW の UDP 67/68。</li><li>サーバ: スコープの有無・有効化・枯渇・除外範囲。</li></ul>`,
  };

  // ---------------------------------------------------------------- DNS cache
  const dns = {
    id: 'dns-stale-cache', stage: 5, level: 1, type: 'trouble', time: '15分',
    title: 'サーバ移行後、一部の PC だけ社内ポータルが開けない',
    skills: ['DNS', 'TTL', 'クライアントキャッシュ', 'nslookup の仕組み'],
    scenario: `
      <p>昨晩、社内ポータル <code>portal.corp.example.local</code> を新サーバ（<code>10.0.100.80</code>）へ移行し、DNS の A レコードも更新しました。旧サーバ（<code>10.0.100.30</code>）は停止済みです。</p>
      <p>今朝、「ポータルが開けない」と一部の利用者から問い合わせ。ヘルプデスクが該当 PC で <code>nslookup</code> したところ<b>新しい IP が返ってくる</b>ので、ネットワーク担当のあなたにエスカレーションされました。</p>`,
    cli: {
      devices: {
        'USER-PC': {
          type: 'pc', label: 'USER-PC',
          suggest: ['nslookup portal.corp.example.local', 'ping portal.corp.example.local', 'ipconfig /displaydns', 'ipconfig /flushdns'],
          outputs: {
            'nslookup portal.corp.example.local': `Server:  dns01.corp.example.local
Address:  10.0.100.53

Name:    portal.corp.example.local
Address:  10.0.100.80`,
            'ping portal.corp.example.local': a => a.has('flush') ? `Pinging portal.corp.example.local [10.0.100.80] with 32 bytes of data:
Reply from 10.0.100.80: bytes=32 time=1ms TTL=127
Reply from 10.0.100.80: bytes=32 time<1ms TTL=127` : `Pinging portal.corp.example.local [10.0.100.30] with 32 bytes of data:
Request timed out.
Request timed out.
Request timed out.
Request timed out.`,
            'ipconfig /displaydns': a => a.has('flush') ? `Windows IP Configuration

    portal.corp.example.local
    ----------------------------------------
    Record Name . . . . . : portal.corp.example.local
    Record Type . . . . . : 1
    Time To Live  . . . . : 297
    Data Length . . . . . : 4
    Section . . . . . . . : Answer
    A (Host) Record . . . : 10.0.100.80` : `Windows IP Configuration

    portal.corp.example.local
    ----------------------------------------
    Record Name . . . . . : portal.corp.example.local
    Record Type . . . . . : 1
    Time To Live  . . . . : 61234
    Data Length . . . . . : 4
    Section . . . . . . . : Answer
    A (Host) Record . . . : 10.0.100.30`,
            'ipconfig /flushdns': 'Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.',
          },
        },
      },
      fixes: [{ id: 'flush', any: [/^ipconfig \/flushdns$/] }],
    },
    tasks: [
      { kind: 'choice', title: 'なぜ結果が違うのか', q: '<code>nslookup</code> では新 IP、<code>ping</code> では旧 IP になる理由は？',
        options: ['nslookup と ping で使う DNS サーバが違うため', 'nslookup は OS のリゾルバキャッシュを使わず直接 DNS サーバに問い合わせるが、ping（一般のアプリ）は OS のキャッシュを使うため', 'ping は hosts ファイルしか見ないため', 'DNS サーバの設定ミス'],
        answer: 1, explain: '「nslookup で正しい = 端末は正しい名前解決をしている」とは限りません。アプリと同じ経路で確認するには <code>ping</code> / <code>Resolve-DnsName</code> や <code>ipconfig /displaydns</code> を使います。' },
      { kind: 'input', title: 'キャッシュの残り時間', q: '<code>ipconfig /displaydns</code> を見て、このままキャッシュが自然に消えるまでの残り時間（秒）を答えてください。',
        accept: [/^61234$/], answerText: '61234 秒（約17時間）',
        explain: 'このレコードは TTL 86400（1日）で配布されていたようです。移行前に TTL を短くしていなかったため、キャッシュが長く残りました。' },
      { kind: 'fix', title: '応急処置', q: 'USER-PC で応急処置を行い、ポータルの新 IP へ到達できることを確認してください。',
        fixes: ['flush'], verify: { device: 'USER-PC', cmd: /^ping portal\.corp\.example\.local$/, label: '<code>ping portal.corp.example.local</code>' },
        explain: '<code>ipconfig /flushdns</code>。台数が多い場合は、旧 IP をしばらく新サーバ側にも付けておく（またはリダイレクト）といった移行設計も検討します。' },
      { kind: 'choice', title: '移行計画の改善', q: '次回の IP 変更を伴う移行で、DNS について計画に入れるべきことは？',
        options: ['移行当日に TTL を 0 にする', '移行の「現在の TTL 以上前」（例: 2日前）に TTL を短く（例: 300 秒）しておき、移行後に元に戻す', 'TTL は関係ないので何もしない', '全社に hosts ファイルを配布する'],
        answer: 1, explain: '当日に TTL を下げても、既にキャッシュされた長い TTL は消えません。<b>現在の TTL 分だけ前倒し</b>で短縮しておくのがポイントです。' },
    ],
    debrief: `<h3>名前解決トラブルの確認手順</h3><ol><li>IP 直指定で到達できるか（NW の問題か名前解決の問題かを分ける）</li><li>アプリと同じ経路で名前解決結果を確認（ping / Resolve-DnsName / displaydns）</li><li>nslookup で DNS サーバの応答を確認（サーバを変えて比較）</li><li>hosts ファイル、DNS サフィックス、プロキシ（PAC）の影響も確認</li></ol>`,
  };

  NW.addLabs([aclOrder, aclDesign, nat, dhcp, dns]);
})();
