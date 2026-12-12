// NAT 課題（Stage 5）: 静的 NAT / ポートフォワード、NAT と ACL の処理順、ヘアピン、VPN の NAT 除外、
// PAT のポート枯渇、SIP ALG、重複アドレス拠点の接続、CGNAT 設計
(function () {
  const P = CLI.pat;
  const W = () => NW.tools.W;
  const near = (v, x, tol) => { const n = parseFloat(String(v).replace(/[,，\s]/g, '')); return !isNaN(n) && Math.abs(n - x) <= tol; };

  // ACL をシミュレータ上で編集できるようにする（ip access-list extended NAME の中の行）
  function aclEdit(sim, ctx, line, key, name) {
    if (!new RegExp(`^ip acc\\S* ext\\S* ${name}$`).test(ctx)) return undefined;
    const acl = sim.vars[key];
    let m = line.match(/^no (\d+)$/);
    if (m) { sim.vars[key] = acl.filter(e => e.seq !== +m[1]); return ''; }
    m = line.match(/^no ((?:permit|deny) .+)$/);
    if (m) { sim.vars[key] = acl.filter(e => e.text !== m[1]); return ''; }
    m = line.match(/^(?:(\d+) )?((?:permit|deny) .+)$/);
    if (!m) return undefined;
    try { ACL.parseLine(m[2]); } catch (e) { return { text: '% Invalid input: ' + e.message, cls: 'err' }; }
    const seq = m[1] ? +m[1] : Math.max(0, ...acl.map(e => e.seq)) + 10;
    if (acl.some(e => e.seq === seq)) return { text: '% Duplicate sequence number', cls: 'err' };
    acl.push({ seq, text: m[2] }); acl.sort((x, y) => x.seq - y.seq);
    if (!m[1]) return { text: `（シーケンス番号を省略したため ${seq} 番＝末尾に追加されました）`, cls: 'sys' };
    return '';
  }
  const aclEntries = (s, key) => s.vars[key].map(e => ACL.parseLine(`${e.seq} ${e.text}`));
  const aclEval = (s, key, pkt) => ACL.evaluate(aclEntries(s, key), pkt).action;
  const aclShow = (s, key, title, counts) => `Extended IP access list ${title}\n` + s.vars[key].map(e => `    ${e.seq} ${e.text}${counts && counts(e) ? ` (${counts(e)} matches)` : ''}`).join('\n');

  // ================================================================ 1. ポートフォワード（Lv1）
  const pf = {
    id: 'nat-portforward-static', stage: 5, level: 1, type: 'trouble', time: '20分',
    title: 'Web サーバを入れ替えたら、社外から自社サイトが見られなくなった',
    skills: ['静的 NAT', 'ポートフォワード', 'show ip nat translations の読み方'],
    scenario: `
      <p>自社サイト <code>https://www.example.co.jp</code>（グローバル IP <code>203.0.113.5</code>）を、昨夜、旧サーバ WEB01（<code>192.168.10.10</code>、停止済み）から新サーバ WEB02（<code>192.168.10.20</code>）へ移しました。今朝から「社外から自社サイトが開けない」と連絡がありました。社内から WEB02 に直接アクセスすると表示されます。</p>
      <p>インターネットからの HTTPS は、エッジルータ EDGE-RT01 のポートフォワード（静的 NAT）で Web サーバへ転送しています。EDGE-RT01 と、インターネット側の試験端末 EXT-PC にログインできます。</p>`,
    topology: `
   [EXT-PC 198.51.100.77] ── Internet ── Gi0/0 203.0.113.2/29 (outside) [EDGE-RT01] Gi0/1 192.168.10.1/24 (inside)
                                         公開用 203.0.113.5:443                    ├── WEB01 192.168.10.10（停止済み）
                                                                                   └── WEB02 192.168.10.20（新）`,
    cli: {
      vars: { old: true, neu: false },
      devices: {
        'EDGE-RT01': {
          suggest: ['show ip nat translations', 'show running-config | include ip nat', 'show ip nat statistics', 'ping 192.168.10.10', 'ping 192.168.10.20'],
          outputs: {
            'show ip nat translations': (a, s) => `Pro Inside global         Inside local          Outside local         Outside global
${s.vars.old ? 'tcp 203.0.113.5:443       192.168.10.10:443     ---                   ---' : ''}${s.vars.neu ? 'tcp 203.0.113.5:443       192.168.10.20:443     ---                   ---' : ''}
${s.vars.neu && !s.vars.old ? 'tcp 203.0.113.5:443       192.168.10.20:443     198.51.100.77:51544   198.51.100.77:51544\n' : ''}tcp 203.0.113.2:4021      192.168.10.31:50122   142.250.196.110:443   142.250.196.110:443
tcp 203.0.113.2:4022      192.168.10.44:61022   13.107.42.14:443      13.107.42.14:443
Total number of translations: ${s.vars.neu && !s.vars.old ? 5 : 3}`,
            'show running-config | include ip nat': (a, s) => ` ip nat outside
 ip nat inside
ip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload
${s.vars.old ? 'ip nat inside source static tcp 192.168.10.10 443 203.0.113.5 443 extendable\n' : ''}${s.vars.neu ? 'ip nat inside source static tcp 192.168.10.20 443 203.0.113.5 443 extendable' : ''}`,
            'show ip nat statistics': (a, s) => `Total active translations: ${s.vars.neu && !s.vars.old ? 5 : 3} (1 static, ${s.vars.neu && !s.vars.old ? 4 : 2} dynamic; ${s.vars.neu && !s.vars.old ? 5 : 3} extended)
Outside interfaces:
  GigabitEthernet0/0
Inside interfaces:
  GigabitEthernet0/1
Hits: 1823311  Misses: 0`,
            'ping 192.168.10.10': '.....\nSuccess rate is 0 percent (0/5)',
            'ping 192.168.10.20': '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 1/1/1 ms',
          },
        },
        'EXT-PC': {
          type: 'linux', prompt: 'user@ext-pc:~', label: 'EXT-PC（インターネット側の試験端末 198.51.100.77）',
          outputs: {
            'curl -I https://www.example.co.jp': (a, s) => s.vars.neu && !s.vars.old ? 'HTTP/2 200\nserver: nginx\ncontent-type: text/html; charset=utf-8' : 'curl: (28) Failed to connect to www.example.co.jp port 443 after 21004 ms: Connection timed out',
            'nslookup www.example.co.jp': 'Server:\t\t8.8.8.8\nAddress:\t8.8.8.8#53\n\nNon-authoritative answer:\nName:\twww.example.co.jp\nAddress: 203.0.113.5',
            'ping -c 3 203.0.113.5': '3 packets transmitted, 0 received, 100% packet loss\n（ICMP は公開していないので応答しないのが正常です）',
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev !== 'EDGE-RT01') return;
        const m = full.match(/^(no )?ip nat inside source static tcp (192\.168\.10\.(?:10|20)) 443 203\.0\.113\.5 443( extendable)?$/);
        if (!m) return;
        const which = m[2].endsWith('.10') ? 'old' : 'neu';
        if (m[1]) { sim.vars[which] = false; return ''; }
        const other = which === 'old' ? 'neu' : 'old';
        if (sim.vars[other]) return { text: '% similar static entry (203.0.113.5:443 → ' + (other === 'old' ? '192.168.10.10' : '192.168.10.20') + ':443) already exists', cls: 'err' };
        sim.vars[which] = true; return '';
      },
      fixes: [{ id: 'pf', test: s => s.vars.neu && !s.vars.old }],
    },
    tasks: [
      { kind: 'choice', title: '表の読み方', q: '<code>show ip nat translations</code> の 4 つの列のうち、<b>社内の機器に実際に設定されているアドレス</b>はどれですか？',
        options: ['Inside global', 'Inside local', 'Outside local', 'Outside global'], answer: 1,
        hint: '「inside / outside」は機器が NAT のどちら側にいるか、「local / global」はそのアドレスがどちら側から見たものかを表します。',
        explain: 'Inside local は社内の機器に実際に付いているアドレス（192.168.10.10 など）、Inside global はそれをインターネット側から見たアドレス（203.0.113.5）です。Outside local / global は相手側（インターネットの機器）のアドレスで、宛先も変換する特殊な構成でなければ同じ値になります。' },
      { kind: 'locate',
        title: '原因の特定',
        q: 'EDGE-RT01 と EXT-PC で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'EDGE-RT01',
        where: [/192\.168\.10\.10|WEB01|転送|static|静的|ポートフォワード/i],
        answerText: 'ポートフォワードの設定が旧サーバ 192.168.10.10 のままで、停止済みの WEB01 に転送されている',
        hint: 'EDGE-RT01 で <code>show ip nat translations</code> と <code>show running-config | include ip nat</code>',
        explain: '静的 NAT のエントリは <code>tcp 203.0.113.5:443 ↔ 192.168.10.10:443</code> のままです。WEB01 は停止しているので、転送されたパケットに応答がありません。他の利用者のインターネット通信（PAT）は動いているので、inside/outside の指定や ISP の経路は正常です。' },
      { kind: 'fix', title: '修正と確認', q: 'ポートフォワードの転送先を WEB02 に変更し、EXT-PC から <code>curl -I https://www.example.co.jp</code> で応答が返ることを確認してください。設定は保存します。',
        fixes: ['pf'], verify: { device: 'EXT-PC', cmd: /^curl -i https:\/\/www\.example\.co\.jp$/, label: 'EXT-PC で <code>curl -I https://www.example.co.jp</code>' }, save: 'EDGE-RT01',
        failMsg: '旧サーバ向けのエントリが残っているか、新サーバ向けのエントリがありません。同じグローバル IP・ポートの静的エントリは 2 つ持てないので、先に旧エントリを <code>no</code> で消します。',
        explain: '<pre>no ip nat inside source static tcp 192.168.10.10 443 203.0.113.5 443 extendable\nip nat inside source static tcp 192.168.10.20 443 203.0.113.5 443 extendable</pre>サーバ入れ替えの手順書には「ポートフォワード（静的 NAT）の転送先変更」と「社外からの接続確認」を入れておきます。社内からの確認だけでは、NAT の設定は試験されません。' },
      { kind: 'table', title: '変換テーブルを読む', q: '修正後、EXT-PC（198.51.100.77、送信元ポート 51544）から接続したときの変換エントリを、<code>show ip nat translations</code> の列に合わせて記入してください（アドレス:ポート）。',
        rowHead: '列', cols: [{ key: 'v', label: 'アドレス:ポート', placeholder: 'a.b.c.d:port' }],
        rows: [{ label: 'Inside global' }, { label: 'Inside local' }, { label: 'Outside local' }, { label: 'Outside global' }],
        check: rows => {
          const want = ['203.0.113.5:443', '192.168.10.20:443', '198.51.100.77:51544', '198.51.100.77:51544']; const errors = {};
          rows.forEach((r, i) => { if (String(r.v || '').replace(/\s/g, '') !== want[i]) errors[i] = i < 2 ? '社内側（inside）のアドレス。global = 外から見た値、local = 実際の値' : '相手（outside）のアドレス。宛先を変換しない構成では local と global は同じ'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '203.0.113.5:443 / 192.168.10.20:443 / 198.51.100.77:51544 / 198.51.100.77:51544' },
    ],
  };

  // ================================================================ 2. NAT と ACL の処理順（Lv2）
  const ORD_PKT = {
    https: { proto: 'tcp', src: '198.51.100.77', dst: '203.0.113.5', dport: 443 },
    ssh: { proto: 'tcp', src: '198.51.100.77', dst: '203.0.113.5', dport: 22 },
    other: { proto: 'tcp', src: '198.51.100.77', dst: '203.0.113.2', dport: 23 },
  };
  const ord = {
    id: 'nat-acl-order', stage: 5, level: 2, type: 'trouble', time: '25分',
    title: '外部向け ACL を入れたら、公開 Web サーバに社外から届かなくなった',
    skills: ['NAT と ACL の処理順', 'inside local / inside global', 'ACL のマッチ数'],
    scenario: `
      <p>セキュリティ強化のため、昨夜 EDGE-RT01 の外側（Gi0/0）に受信用の ACL <code>OUTSIDE-IN</code> を入れました。「公開 Web サーバ WEB02 への HTTPS だけを許可し、他は拒否する」という意図です。WEB02 は静的 NAT で <code>203.0.113.5:443</code> → <code>192.168.10.20:443</code> に公開しています。</p>
      <p>今朝から社外の利用者が自社サイトにつながりません。EDGE-RT01 と EXT-PC にログインできます。</p>`,
    topology: `
   [EXT-PC 198.51.100.77] ── Internet ── Gi0/0 (outside, ACL OUTSIDE-IN in) [EDGE-RT01] Gi0/1 (inside) ── WEB02 192.168.10.20
                                          203.0.113.2/29、公開用 203.0.113.5`,
    cli: {
      vars: { acl: [{ seq: 10, text: 'permit tcp any host 192.168.10.20 eq 443' }, { seq: 20, text: 'deny ip any any log' }] },
      devices: {
        'EDGE-RT01': {
          suggest: ['show access-lists OUTSIDE-IN', 'show ip interface Gi0/0 | include access list', 'show ip nat translations', 'show logging | include SEC-6'],
          outputs: {
            'show access-lists OUTSIDE-IN': (a, s) => aclShow(s, 'acl', 'OUTSIDE-IN', e => {
              const r = ACL.evaluate(aclEntries(s, 'acl'), ORD_PKT.https);
              if (r.entry && r.entry.seq === e.seq && r.action === 'permit') return 1822;
              if (/^deny ip any any/.test(e.text)) return r.action === 'deny' ? 2911 : 214;
              return 0;
            }),
            'show ip interface Gi0/0 | include access list': '  Outgoing access list is not set\n  Inbound  access list is OUTSIDE-IN',
            'show ip nat translations': (a, s) => `Pro Inside global         Inside local          Outside local         Outside global
tcp 203.0.113.5:443       192.168.10.20:443     ---                   ---${aclEval(s, 'acl', ORD_PKT.https) === 'permit' ? '\ntcp 203.0.113.5:443       192.168.10.20:443     198.51.100.77:51544   198.51.100.77:51544' : ''}
tcp 203.0.113.2:4021      192.168.10.31:50122   142.250.196.110:443   142.250.196.110:443`,
            'show logging | include SEC-6': (a, s) => aclEval(s, 'acl', ORD_PKT.https) === 'permit' ? '*Dec 11 09:20:44: %SEC-6-IPACCESSLOGP: list OUTSIDE-IN denied tcp 192.0.2.66(40211) -> 203.0.113.5(22), 1 packet' : `*Dec 11 08:58:02: %SEC-6-IPACCESSLOGP: list OUTSIDE-IN denied tcp 198.51.100.77(51544) -> 203.0.113.5(443), 1 packet
*Dec 11 08:58:31: %SEC-6-IPACCESSLOGP: list OUTSIDE-IN denied tcp 203.0.113.200(60122) -> 203.0.113.5(443), 4 packets`,
          },
        },
        'EXT-PC': {
          type: 'linux', prompt: 'user@ext-pc:~', label: 'EXT-PC（インターネット側の試験端末）',
          outputs: {
            'curl -I https://www.example.co.jp': (a, s) => aclEval(s, 'acl', ORD_PKT.https) === 'permit' ? 'HTTP/2 200\nserver: nginx' : 'curl: (28) Failed to connect to www.example.co.jp port 443 after 21004 ms: Connection timed out',
            'nc -vz -w 3 203.0.113.5 22': (a, s) => aclEval(s, 'acl', ORD_PKT.ssh) === 'permit' ? 'Connection to 203.0.113.5 22 port [tcp/ssh] succeeded!  ← ⚠ SSH まで公開されています' : 'nc: connect to 203.0.113.5 port 22 (tcp) timed out: Operation now in progress',
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        if (dev !== 'EDGE-RT01') return;
        if (/^no ip acc\S* ext\S* outside-in$/.test(full)) { sim.vars.acl = []; if (!sim.trapsHit.includes('rm')) sim.trapsHit.push('rm'); return 'ACL を丸ごと削除しました。Gi0/0 に付いた access-group は「存在しない ACL」となり、インターネットからの全通信が許可された状態です。'; }
        if (/^int\S* gi\S*0\/0 \/ no ip access-group/.test(full)) { if (!sim.trapsHit.includes('rm')) sim.trapsHit.push('rm'); return 'ACL を外しました。インターネットからの全通信が許可された状態です。'; }
        return aclEdit(sim, ctx, line, 'acl', 'outside-in');
      },
      fixes: [{ id: 'acl', test: s => aclEval(s, 'acl', ORD_PKT.https) === 'permit' && aclEval(s, 'acl', ORD_PKT.ssh) === 'deny' && aclEval(s, 'acl', ORD_PKT.other) === 'deny' }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'ACL のマッチ数とログを調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'EDGE-RT01',
        where: [/OUTSIDE-IN|ACL/i, /192\.168\.10\.20|203\.0\.113\.5|宛先/i],
        answerText: '外側の受信 ACL OUTSIDE-IN が宛先 192.168.10.20 で書かれている。受信 ACL は NAT で宛先を変換する前に評価されるので、宛先 203.0.113.5 で書く必要がある',
        hint: '10 行目のマッチ数と、<code>show logging | include SEC-6</code> の宛先アドレスを比べましょう。',
        explain: 'ログの宛先は 203.0.113.5（変換前）です。外側で受信したパケットは、まず受信 IF の ACL で評価され、その後で NAT が宛先を 192.168.10.20 に変換します。ACL を書いた時点ではまだ 203.0.113.5 なので、10 行目には一致しません。' },
      { kind: 'order', title: '外 → 内の処理順', q: 'インターネットから公開サーバ宛てのパケットが EDGE-RT01 を通るときの処理順（IOS）を並べてください。',
        items: ['Gi0/0（outside）の受信 ACL で評価（宛先 203.0.113.5 のまま）', 'NAT で宛先を変換（203.0.113.5 → 192.168.10.20）', 'ルーティング（変換後の宛先 192.168.10.20 で出口を決める）', 'Gi0/1（inside）の送信 ACL で評価（宛先 192.168.10.20）'],
        explain: '外 → 内では「ACL → NAT → ルーティング」の順なので、外側の受信 ACL は<b>グローバル側のアドレス</b>で書きます。内 → 外では「内側の受信 ACL → ルーティング → NAT → 外側の送信 ACL」なので、外側の送信 ACL は変換後（グローバル）、内側の受信 ACL は変換前（プライベート）のアドレスで書きます。ASA など機種によって考え方が違う（ASA 8.3 以降は実アドレスで書く）ので、機種ごとに確認します。' },
      { kind: 'fix', title: '修正と確認', q: 'ACL を<b>削除・付け外しせずに</b>修正し、EXT-PC から HTTPS が通ること、SSH（22）は引き続き拒否されることを確認してください。設定は保存します。',
        fixes: ['acl'], verify: { device: 'EXT-PC', cmd: /^curl -i https:\/\/www\.example\.co\.jp$/, label: 'EXT-PC で <code>curl -I https://www.example.co.jp</code>' }, save: 'EDGE-RT01', noTrap: ['rm'],
        failMsg: '203.0.113.5 宛ての TCP 443 だけを許可し、それ以外（22 番や 203.0.113.2 宛てなど）は拒否する必要があります。',
        explain: '<pre>ip access-list extended OUTSIDE-IN\n 5 permit tcp any host 203.0.113.5 eq 443\n no 10</pre>役に立たない 10 行目は消しておきます。残すと、後から読む人が「プライベートアドレスで書いてよい」と誤解します。修正後は <code>nc -vz 203.0.113.5 22</code> などで、拒否されるべき通信が拒否されることも確認します。' },
      { kind: 'choice', title: '内 → 外の ACL', q: '社内の利用者のインターネット通信を、EDGE-RT01 の Gi0/0 の<b>送信方向（out）</b>の ACL で制限したい。送信元はどう書きますか？（PAT で 203.0.113.2 に変換している）',
        options: ['社内のプライベートアドレス（192.168.10.0/24）', 'NAT 後のアドレス（203.0.113.2）。送信元ごとに制御したいなら、内側 IF の受信 ACL でプライベートアドレスを使って書く', 'どちらでも一致する', 'outbound の ACL は NAT 環境では使えない'],
        answer: 1, explain: '内 → 外では NAT がルーティングの後、外側の送信 ACL の前に行われるので、外側の送信 ACL が見るのは変換後のアドレスです。PAT では全員が 203.0.113.2 になるので、利用者ごとの制御は内側の受信 ACL で行います。' },
    ],
  };

  // ================================================================ 3. ヘアピン（社内から公開名でアクセス）（Lv2）
  const hp = {
    id: 'nat-hairpin-dns', stage: 5, level: 2, type: 'trouble', time: '20分',
    title: '社外からは開ける自社サイトが、社内からだけ開けない',
    skills: ['ヘアピン NAT', 'スプリット DNS', '静的 NAT の向き'],
    scenario: `
      <p>自社サイト <code>https://www.example.co.jp</code>（203.0.113.5 → WEB02 192.168.10.20 に静的 NAT）は、社外からは問題なく開けます。ところが<b>社内の PC から</b>は開けません。社内の PC は、社内 DNS サーバ DNS01（192.168.10.53、Windows Server）を使っており、社外の名前は DNS01 がインターネットの DNS に問い合わせて解決しています。</p>
      <p>社内の PC-01、EDGE-RT01、DNS01 にログインできます。EDGE-RT01 の設定（NAT・ACL）は変えない方針です。</p>`,
    topology: `
   [PC-01 192.168.10.51] ─┐
   [WEB02 192.168.10.20] ─┼─ 192.168.10.0/24 ── Gi0/1 (inside) [EDGE-RT01] Gi0/0 (outside) 203.0.113.2 ── Internet
   [DNS01 192.168.10.53] ─┘                       静的 NAT 203.0.113.5:443 ↔ 192.168.10.20:443`,
    cli: {
      vars: { rec: false },
      devices: {
        'PC-01': {
          type: 'pc', label: 'PC-01',
          suggest: ['nslookup www.example.co.jp', 'Test-NetConnection www.example.co.jp -Port 443', 'Test-NetConnection 192.168.10.20 -Port 443', 'tracert -d 203.0.113.5', 'ipconfig /flushdns'],
          outputs: {
            'nslookup www.example.co.jp': (a, s) => `Server:  dns01.corp.example.local\nAddress:  192.168.10.53\n\n${s.vars.rec ? 'Name:    www.example.co.jp\nAddress:  192.168.10.20' : 'Non-authoritative answer:\nName:    www.example.co.jp\nAddress:  203.0.113.5'}`,
            'Test-NetConnection www.example.co.jp -Port 443': (a, s) => s.vars.rec && s.vars.flushed ? 'ComputerName     : www.example.co.jp\nRemoteAddress    : 192.168.10.20\nRemotePort       : 443\nTcpTestSucceeded : True' : `ComputerName     : www.example.co.jp\nRemoteAddress    : 203.0.113.5\nRemotePort       : 443\nTcpTestSucceeded : False${s.vars.rec ? '\n（DNS01 は新しい値を返していますが、PC のキャッシュに 203.0.113.5 が残っています）' : ''}`,
            'Test-NetConnection 192.168.10.20 -Port 443': 'ComputerName     : 192.168.10.20\nRemotePort       : 443\nTcpTestSucceeded : True',
            'tracert -d 203.0.113.5': '  1    <1 ms    <1 ms    <1 ms  192.168.10.1\n  2     *        *        *     Request timed out.\n  3     *        *        *     Request timed out.',
            'ipconfig /flushdns': (a, s) => { s.vars.flushed = true; return 'Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.'; },
          },
        },
        'EDGE-RT01': {
          suggest: ['show ip nat translations | include 203.0.113.5', 'show running-config | include ip nat', 'show ip route 203.0.113.5'],
          outputs: {
            'show ip nat translations | include 203.0.113.5': 'tcp 203.0.113.5:443       192.168.10.20:443     ---                   ---\ntcp 203.0.113.5:443       192.168.10.20:443     198.51.100.77:51544   198.51.100.77:51544',
            'show running-config | include ip nat': ' ip nat outside\n ip nat inside\nip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload\nip nat inside source static tcp 192.168.10.20 443 203.0.113.5 443 extendable',
            'show ip route 203.0.113.5': 'Routing entry for 203.0.113.0/29\n  Known via "connected", distance 0, metric 0 (connected, via interface)\n  * directly connected, via GigabitEthernet0/0',
          },
        },
        'DNS01': {
          type: 'pc', label: 'DNS01 (Windows Server)', prompt: 'PS C:\\Users\\admin',
          suggest: ['Get-DnsServerZone', 'Resolve-DnsName www.example.co.jp', 'Add-DnsServerPrimaryZone -Name www.example.co.jp -ZoneFile www.example.co.jp.dns', 'Add-DnsServerResourceRecordA -ZoneName www.example.co.jp -Name "@" -IPv4Address 192.168.10.20'],
          outputs: {
            'Get-DnsServerZone': (a, s) => `ZoneName                            ZoneType        IsAutoCreated   IsDsIntegrated
--------                            --------        -------------   --------------
_msdcs.corp.example.local           Primary         False           True
corp.example.local                  Primary         False           True${s.vars.zone ? '\nwww.example.co.jp                   Primary         False           False' : ''}`,
            'Resolve-DnsName www.example.co.jp': (a, s) => `Name                Type   TTL   Section    IPAddress\n----                ----   ---   -------    ---------\nwww.example.co.jp   A      ${s.vars.rec ? '3600  Answer     192.168.10.20' : '300   Answer     203.0.113.5'}`,
          },
          fallback(sim, t) {
            if (/^add-dnsserverprimaryzone .*-name www\.example\.co\.jp\b/.test(t)) { sim.vars.zone = true; return ''; }
            if (/^add-dnsserverresourcerecorda .*-zonename www\.example\.co\.jp\b.*-ipv4address 192\.168\.10\.20$/.test(t)) {
              if (!sim.vars.zone) return 'Add-DnsServerResourceRecordA : The zone www.example.co.jp was not found on server DNS01.';
              sim.vars.rec = true; return '';
            }
            if (/^add-dnsserverprimaryzone .*-name example\.co\.jp\b/.test(t)) return '⚠ example.co.jp ゾーン全体を社内に作ると、社内 DNS が example.co.jp の他のレコード（メールの MX など）をすべて持つ必要があり、管理が二重になります。今回は www.example.co.jp だけのゾーン（ピンポイントゾーン）にします。';
            return null;
          },
        },
      },
      fixes: [{ id: 'dns', test: s => s.vars.rec }],
    },
    tasks: [
      { kind: 'input',
        title: 'PC が接続しに行く先',
        q: 'PC-01 で調べ、PC-01 が www.example.co.jp に接続するときに宛先にしている IP アドレスを答えてください。',
        accept: [/^203\.0\.113\.5$/],
        answerText: '203.0.113.5（グローバルアドレス。EDGE-RT01 の静的 NAT は外側で受けたパケットしか変換しないので、内側からは WEB02 に届かない）',
        placeholder: '例: 192.0.2.1',
        hint: 'PC で <code>nslookup</code> と、IP 直指定の <code>Test-NetConnection 192.168.10.20 -Port 443</code> を比べましょう。',
        explain: 'IOS の静的 NAT は、inside の IF で受けたパケットの送信元と、outside の IF で受けたパケットの宛先を変換します。社内の PC から 203.0.113.5 宛てのパケットは inside の IF で受けるので宛先は変換されず、外のインターネットへ向かってしまいます。社外向けの名前を社内から使う「ヘアピン」の問題です。' },
      { kind: 'fix', title: 'スプリット DNS で直す', q: 'DNS01 に <code>www.example.co.jp</code> だけのゾーンを作って社内向けに 192.168.10.20 を返すようにし、PC-01 で <code>Test-NetConnection www.example.co.jp -Port 443</code> が成功することを確認してください。',
        fixes: ['dns'], verify: { device: 'PC-01', cmd: /^test-netconnection www\.example\.co\.jp -port 443$/, when: s => s.vars.rec && s.vars.flushed, label: 'PC-01 で <code>ipconfig /flushdns</code> → <code>Test-NetConnection www.example.co.jp -Port 443</code>' },
        failMsg: 'DNS01 でゾーン www.example.co.jp を作り（Add-DnsServerPrimaryZone）、その中に「@」の A レコード 192.168.10.20 を追加します（Add-DnsServerResourceRecordA）。PC 側のキャッシュも消します。',
        explain: '<pre>Add-DnsServerPrimaryZone -Name www.example.co.jp -ZoneFile www.example.co.jp.dns\nAdd-DnsServerResourceRecordA -ZoneName www.example.co.jp -Name "@" -IPv4Address 192.168.10.20</pre>社内の利用者は社内 DNS から 192.168.10.20 を受け取り、NAT を通らずに直接つながります。社外は従来どおりインターネットの DNS から 203.0.113.5 を受け取ります。PC には古い結果がキャッシュされているので <code>ipconfig /flushdns</code> で消します。' },
      { kind: 'multi', title: '別の方法との比較', q: 'ルータ側でヘアピン NAT（社内から 203.0.113.5 宛てを WEB02 に折り返す）を設定する方法と比べて、正しいものをすべて選んでください。',
        options: ['ヘアピン NAT では送信元も EDGE-RT01 のアドレスに変換しないと、WEB02 の応答が PC に直接返って TCP が成立しない', 'ヘアピン NAT では社内の通信がすべてエッジルータを往復するので、ルータの負荷と遅延が増える', 'スプリット DNS では、Web サーバのアドレス変更時に社内と社外の 2 か所の DNS を直す必要がある', 'スプリット DNS では社外からの接続ができなくなる'],
        answer: [0, 1, 2],
        explain: 'ヘアピン NAT は、宛先を 192.168.10.20 に変えるだけだと WEB02 が PC に直接応答し、PC は「203.0.113.5 に送ったのに 192.168.10.20 から返事が来た」ので破棄します。送信元も変換する必要があり、WEB02 のログには全員がルータのアドレスで記録されます。スプリット DNS は社内の DNS だけの変更なので、社外には影響しません。' },
    ],
  };

  // ================================================================ 4. VPN の NAT 除外（Lv3）
  const VPN_PKT = { hq: { proto: 'icmp', src: '10.15.0.21', dst: '10.0.5.20' }, hq2: { proto: 'tcp', src: '10.15.0.21', dst: '10.0.200.5', dport: 445 }, inet: { proto: 'tcp', src: '10.15.0.21', dst: '93.184.215.14', dport: 443 }, inet2: { proto: 'udp', src: '10.15.0.40', dst: '8.8.8.8', dport: 53 } };
  const vpnOk = s => aclEval(s, 'nat', VPN_PKT.hq) === 'deny' && aclEval(s, 'nat', VPN_PKT.hq2) === 'deny' && aclEval(s, 'nat', VPN_PKT.inet) === 'permit' && aclEval(s, 'nat', VPN_PKT.inet2) === 'permit';
  const vpn = {
    id: 'nat-vpn-exemption', stage: 5, level: 3, type: 'trouble', time: '30分',
    title: '拠点でインターネットを直接使えるようにしたら、本社への VPN が通らなくなった',
    skills: ['NAT 除外', 'IPsec と NAT の処理順', 'NAT 対象 ACL', 'show crypto ipsec sa'],
    scenario: `
      <p>拠点 BR15 は、インターネット VPN（IPsec、crypto map）で本社とつながっています。Web 会議の混雑対策として、昨夜 BR-RT15 に PAT を設定し、インターネット宛ての通信を拠点から直接出すようにしました（ローカルブレイクアウト）。</p>
      <p>今朝から、拠点の PC はインターネットは使えるものの、<b>本社のサーバ（10.0.0.0/16）に一切つながりません</b>。BR-RT15 にログインできます。</p>`,
    topology: `
   [PC 10.15.0.0/24] ── Gi0/1 (inside) [BR-RT15] Gi0/0 (outside) 198.51.100.15 ══ Internet (IPsec) ══ 203.0.113.10 [HQ-VPN] ── 本社 10.0.0.0/16
                              crypto map VPN-MAP（暗号化対象 ACL VPN-HQ: 10.15.0.0/24 → 10.0.0.0/16）`,
    cli: {
      vars: { nat: [{ seq: 10, text: 'permit ip 10.15.0.0 0.0.0.255 any' }] },
      devices: {
        'BR-RT15': {
          suggest: ['show crypto ipsec sa | include local|remote|pkts', 'show ip nat translations', 'show access-lists NAT-SRC', 'show access-lists VPN-HQ', 'show running-config | include ip nat', 'ping 10.0.5.20 source Gi0/1'],
          outputs: {
            'show crypto ipsec sa | include local|remote|pkts': (a, s) => `   local  ident (addr/mask/prot/port): (10.15.0.0/255.255.255.0/0/0)
   remote ident (addr/mask/prot/port): (10.0.0.0/255.255.0.0/0/0)
    #pkts encaps: ${vpnOk(s) ? '2211' : '0'}, #pkts encrypt: ${vpnOk(s) ? '2211' : '0'}, #pkts digest: ${vpnOk(s) ? '2211' : '0'}
    #pkts decaps: ${vpnOk(s) ? '2190' : '0'}, #pkts decrypt: ${vpnOk(s) ? '2190' : '0'}, #pkts verify: ${vpnOk(s) ? '2190' : '0'}`,
            'show crypto isakmp sa': 'IPv4 Crypto ISAKMP SA\ndst             src             state          conn-id status\n203.0.113.10    198.51.100.15   QM_IDLE           1012 ACTIVE',
            'show ip nat translations': (a, s) => `Pro Inside global         Inside local          Outside local         Outside global${vpnOk(s) ? '' : `
icmp 198.51.100.15:3      10.15.0.21:3          10.0.5.20:3           10.0.5.20:3
tcp 198.51.100.15:4113    10.15.0.21:52201      10.0.200.5:445        10.0.200.5:445`}
tcp 198.51.100.15:4114    10.15.0.21:52202      93.184.215.14:443     93.184.215.14:443
udp 198.51.100.15:4115    10.15.0.40:61022      8.8.8.8:53            8.8.8.8:53`,
            'show access-lists NAT-SRC': (a, s) => aclShow(s, 'nat', 'NAT-SRC'),
            'show access-lists VPN-HQ': 'Extended IP access list VPN-HQ\n    10 permit ip 10.15.0.0 0.0.0.255 10.0.0.0 0.0.255.255',
            'show running-config | include ip nat': ' ip nat outside\n ip nat inside\nip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload',
            'show running-config | section crypto map': 'crypto map VPN-MAP 10 ipsec-isakmp\n set peer 203.0.113.10\n set transform-set TS-AES256\n match address VPN-HQ',
            'ping 10.0.5.20 source Gi0/1': (a, s) => vpnOk(s) ? '!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 14/15/17 ms' : '.....\nSuccess rate is 0 percent (0/5)',
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        if (dev !== 'BR-RT15') return;
        if (/^no ip nat inside source list/.test(full)) { if (!sim.trapsHit.includes('nonat')) sim.trapsHit.push('nonat'); return 'PAT を止めると、拠点からインターネットへ直接出られなくなります（今回の目的のローカルブレイクアウトが止まる）。'; }
        if (/^no ip acc\S* ext\S* nat-src$/.test(full)) { sim.vars.nat = []; return ''; }
        return aclEdit(sim, ctx, line, 'nat', 'nat-src');
      },
      fixes: [{ id: 'exempt', test: vpnOk }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'BR-RT15 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'BR-RT15',
        where: [/NAT-SRC|nat/i, /10\.0\.|除外|deny|本社|暗号/i],
        answerText: 'NAT 対象 ACL NAT-SRC に本社宛ての除外がなく、本社宛ても 198.51.100.15 に NAT されるため、暗号化対象 ACL（10.15.0.0/24 → 10.0.0.0/16）に一致せず暗号化されない',
        hint: '<code>show ip nat translations</code> に本社宛て（10.0.x.x）のエントリがないか、<code>show crypto ipsec sa</code> の encaps を見ましょう。',
        explain: 'IOS では、内 → 外のパケットは NAT（送信元変換）の後で crypto map の暗号化対象と比べられます。NAT-SRC が「10.15.0.0/24 → any」なので本社宛ても 198.51.100.15 に変換され、VPN-HQ に一致しなくなりました。IKE は QM_IDLE で確立しているので、鍵交換の問題ではありません。encaps が 0 のままなのが決め手です。' },
      { kind: 'fix', title: 'NAT 除外', q: 'NAT 対象 ACL（NAT-SRC）を修正し、本社宛ては NAT しない（インターネット宛ては従来どおり NAT する）ようにしてください。<code>ping 10.0.5.20 source Gi0/1</code> と <code>show crypto ipsec sa</code> で確認し、設定は保存します。',
        fixes: ['exempt'], verify: { device: 'BR-RT15', cmd: /^(ping 10\.0\.5\.20 source gi0\/1|show crypto ipsec sa.*)$/, label: '<code>ping 10.0.5.20 source Gi0/1</code>' }, save: 'BR-RT15', noTrap: ['nonat'],
        failMsg: '本社宛て（10.0.0.0/16）を deny する行を、10 行目の permit より前に入れます。インターネット宛ては permit のままです。',
        explain: '<pre>ip access-list extended NAT-SRC\n 5 deny ip 10.15.0.0 0.0.0.255 10.0.0.0 0.0.255.255</pre>NAT の ACL で deny は「破棄」ではなく「NAT の対象外」の意味です。変換されなかった本社宛てのパケットは VPN-HQ に一致して暗号化されます。修正後に <code>clear ip nat translation *</code> で古い変換エントリを消すと、すぐに反映されます（残っていると、そのセッションはしばらく変換されたままになります）。' },
      { kind: 'multi', title: '再発防止', q: 'ローカルブレイクアウトを他の拠点にも展開するときに、手順書やテンプレートに入れるべきものをすべて選んでください。',
        options: ['NAT 対象 ACL の先頭に、VPN の暗号化対象と同じ範囲の deny（NAT 除外）を入れる', '作業後に、インターネット宛てと本社宛ての両方の疎通を確認する', '<code>show crypto ipsec sa</code> の encaps / decaps が増えることを確認する', 'NAT 対象 ACL は any → any にしておけば安全'],
        answer: [0, 1, 2],
        explain: 'VPN の暗号化対象と NAT 除外は、片方を変えたらもう片方も変える組み合わせです。テンプレートでは 2 つを並べて書いておくと、更新漏れを防げます。ASA や FortiGate など他の機種でも「VPN の通信は NAT しない」設定が必要な点は同じです（書き方は機種ごとに違います）。' },
    ],
  };

  // ================================================================ 5. PAT のポート枯渇（Lv3）
  const exh = {
    id: 'nat-pat-exhaustion', stage: 5, level: 3, type: 'trouble', time: '30分',
    title: '朝の始業時間だけ、一部のサイトにつながらない',
    skills: ['PAT のポート数', 'NAT プール', 'NAT タイムアウト', 'show ip nat statistics'],
    scenario: `
      <p>本社（社員 2,000 名）のインターネット接続は、EDGE-RT01 で外側 IF のアドレス 1 つ（203.0.113.2）に PAT しています。最近、<b>朝 9 時前後だけ</b>「Web 会議に入れない」「一部のサイトが表示されない」と問い合わせが増えています。昼以降は問題ありません。</p>
      <p>ISP からは <code>203.0.113.16/29</code>（使えるアドレス 203.0.113.17〜.22）も割り当てられていて、EDGE-RT01 宛てにルーティングされています（未使用）。EDGE-RT01 にログインできます。</p>`,
    topology: `
   社内 10.0.0.0/16（2,000 名）── Gi0/1 (inside) [EDGE-RT01] Gi0/0 (outside) 203.0.113.2/30 ── ISP
                                                   未使用の割当: 203.0.113.16/29 → EDGE-RT01 へルーティング済み`,
    cli: {
      vars: {},
      devices: {
        'EDGE-RT01': {
          suggest: ['show ip nat statistics', 'show logging | include NAT', 'show ip nat translations total', 'show running-config | include ip nat', 'show ip nat translations | count udp.*:53 '],
          outputs: {
            'show ip nat statistics': (a, s) => a.has('pool') ? `Total active translations: 81244 (0 static, 81244 dynamic; 81244 extended)
Outside interfaces:
  GigabitEthernet0/0
Inside interfaces:
  GigabitEthernet0/1
Hits: 912344102  Misses: 0
Expired translations: 1822431
Dynamic mappings:
-- Inside Source
[Id: 2] access-list NAT-SRC pool PAT-POOL refcount 81244
 pool PAT-POOL: id 2, netmask 255.255.255.248
        start 203.0.113.17 end 203.0.113.20
        type generic, total addresses 4, allocated 4 (100%), misses 0` : `Total active translations: 64503 (0 static, 64503 dynamic; 64503 extended)
Outside interfaces:
  GigabitEthernet0/0
Inside interfaces:
  GigabitEthernet0/1
Hits: 912344102  Misses: 218840
Expired translations: 1822431
Dynamic mappings:
-- Inside Source
[Id: 1] access-list NAT-SRC interface GigabitEthernet0/0 refcount 64503`,
            'show logging | include NAT': a => a.has('pool') ? '（09:30 以降、NAT のエラーは出ていません）' : `*Dec 11 08:52:10: %NAT-6-ADDR_ALLOC_FAILURE: Address allocation failed; pool 0 may be exhausted [2]
*Dec 11 08:52:11: %NAT-6-ADDR_ALLOC_FAILURE: Address allocation failed; pool 0 may be exhausted [2]
*Dec 11 08:58:40: %NAT-6-ADDR_ALLOC_FAILURE: Address allocation failed; pool 0 may be exhausted [2]`,
            'show ip nat translations total': a => `Total number of translations: ${a.has('pool') ? 81244 : 64503}`,
            'show ip nat translations | count udp.*:53 ': 'Number of lines which match regexp = 21877',
            'show running-config | include ip nat': a => ` ip nat outside
 ip nat inside${a.has('pool') ? '\nip nat pool PAT-POOL 203.0.113.17 203.0.113.20 netmask 255.255.255.248\nip nat inside source list NAT-SRC pool PAT-POOL overload' : '\nip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload'}
ip nat translation udp-timeout 86400`,
            'show ip nat translations | include 10.0.12.44': `tcp 203.0.113.2:4022      10.0.12.44:52201      52.112.0.10:443       52.112.0.10:443
tcp 203.0.113.2:4023      10.0.12.44:52202      52.112.0.11:443       52.112.0.11:443
udp 203.0.113.2:4024      10.0.12.44:61022      8.8.8.8:53            8.8.8.8:53
...（以下 37 行）`,
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev !== 'EDGE-RT01') return;
        if (/^ip nat pool \S+ 203\.0\.113\.(1[7-9]|2[0-2]) 203\.0\.113\.(1[7-9]|2[0-2]) (netmask 255\.255\.255\.248|prefix-length 29)$/.test(full)) {
          const m = full.match(/^ip nat pool \S+ 203\.0\.113\.(\d+) 203\.0\.113\.(\d+)/); sim.vars.poolSize = +m[2] - +m[1] + 1; return '';
        }
        if (/^ip nat pool /.test(full)) return { text: '（アドレスの範囲は ISP から割り当てられた 203.0.113.17〜203.0.113.22 の中で、netmask 255.255.255.248 を指定します）', cls: 'sys' };
      },
      fixes: [
        { id: 'pool', test: s => (s.vars.poolSize || 0) >= 2 && s.log.some(l => l.dev === 'EDGE-RT01' && /^ip nat inside source list nat-src pool \S+ overload$/.test((l.ctx ? l.ctx + ' / ' : '') + l.line)) },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'EDGE-RT01 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'EDGE-RT01',
        where: [/nat|pat|変換|ポート|アドレス/i, /枯渇|足りな|不足|上限|使い切|割り当て|allocation|失敗|203\.0\.113\.2/i],
        answerText: 'EDGE-RT01 の PAT が外側アドレス 203.0.113.2 の 1 個だけで、朝のピークに変換用のポートを使い切り、新しいセッションの変換に失敗している（%NAT-6-ADDR_ALLOC_FAILURE）',
        explain: '<code>show logging | include NAT</code> の ADDR_ALLOC_FAILURE と、<code>show ip nat statistics</code> の変換数が 6 万を超えていることから、1 アドレスで使えるポートを使い切っていると分かります。時間帯で症状が変わるときは、数に上限があるもの（ポート、セッション、帯域）を疑います。' },
      { kind: 'input', title: '1 アドレスで使えるポート数', q: 'IOS の PAT が 1 つのグローバルアドレスで割り当てるポートを 1024〜65535 とすると、1 アドレス・1 プロトコル（TCP）あたり同時に何セッションまで変換できますか？',
        placeholder: '数値', check: v => near(v, 64512, 0) || '65535 − 1024 + 1',
        answerText: '64,512', explain: '65535 − 1024 + 1 = 64,512。<code>show ip nat statistics</code> の 64,503 は、ほぼこの上限に張り付いています。実際の機種では、ポートを送信元ポートの範囲（0〜511、512〜1023、1024〜）ごとに分けて割り当てるなど、もう少し複雑です。' },
      { kind: 'input', title: '必要なアドレス数', q: '朝のピークの同時セッション数は 1 人あたり平均 40 です（Web 会議・Microsoft 365・ブラウザのタブ）。2,000 名分を収容するのに、最低いくつのグローバルアドレスが必要ですか？',
        placeholder: '個数', check: v => near(v, 2, 0) || '2,000 × 40 ÷ 64,512 を切り上げます。',
        answerText: '2 個（80,000 ÷ 64,512 = 1.24 → 2）', explain: '2,000 × 40 = 80,000 セッション。1 アドレス 64,512 では足りません。余裕を見て 4 アドレス（約 25 万セッション）にすると、増員や一時的な増加にも耐えられます。' },
      { kind: 'fix', title: 'NAT プールに変更', q: '割り当て済みの 203.0.113.17〜203.0.113.20（4 個）で NAT プールを作り、PAT をプール（overload）に切り替えてください。<code>show ip nat statistics</code> で Misses が増えないことを確認し、設定は保存します。',
        fixes: ['pool'], verify: { device: 'EDGE-RT01', cmd: /^show ip nat statistics$/, label: '<code>show ip nat statistics</code>' }, save: 'EDGE-RT01',
        failMsg: '<code>ip nat pool PAT-POOL 203.0.113.17 203.0.113.20 netmask 255.255.255.248</code> と <code>ip nat inside source list NAT-SRC pool PAT-POOL overload</code> の 2 つが必要です。',
        explain: '<pre>ip nat pool PAT-POOL 203.0.113.17 203.0.113.20 netmask 255.255.255.248\nno ip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload\nip nat inside source list NAT-SRC pool PAT-POOL overload</pre>実機では、使用中のルールを消すと既存の変換が切れるので（「Dynamic mapping in use」の確認が出る機種もあります）、利用の少ない時間帯に作業します。外側 IF と別のアドレスを使う場合、ISP がそのアドレスを自社に向けてルーティングしていることが前提です（今回は確認済み）。' },
      { kind: 'multi', title: 'あわせて見直すこと', q: 'この EDGE-RT01 の設定・運用で、あわせて見直すべきものをすべて選んでください。',
        options: ['<code>ip nat translation udp-timeout 86400</code>（UDP の変換を 24 時間残す）を既定値（300 秒）に戻し、使い終わった UDP のポートを早く解放する', 'DNS（UDP 53）の変換が 2 万以上ある。社内の DNS サーバ経由にすれば、PC ごとの DNS の変換が不要になる', '変換数（show ip nat translations total）を監視し、上限の 70% などでアラートを出す', 'PAT をやめて、全員に静的 NAT を割り当てる'],
        answer: [0, 1, 2],
        explain: 'IOS の既定のタイムアウトは、TCP（確立済み）24 時間、UDP 5 分、DNS 1 分などで、FIN/RST を見たセッションは早めに消えます。UDP のタイムアウトを 24 時間にすると、使い終わった UDP（Web 会議のメディア、QUIC など）のエントリが残り続け、ポートを圧迫します。全員に静的 NAT を割り当てるには 2,000 個のグローバルアドレスが必要で、現実的ではありません。' },
    ],
  };

  // ================================================================ 6. SIP ALG（Lv3、キャプチャ）
  const sipPkt = (w, o) => {
    const p = w.udp({ ...o, sport: 5060, dport: 5060, len: o.len || 980, info: o.info, protoName: 'SIP/SDP' });
    Object.assign(p.f, { sip: 1, 'sip.method': o.method || '', 'sip.status_code': o.code || '', sdp: 1, 'sdp.connection_info': `IN IP4 ${o.c}`, 'sdp.media.port': o.mport });
    p.tree.push([`Session Initiation Protocol (${o.method || o.code})`, [o.method ? `Request-Line: ${o.method} sip:0312345678@203.0.113.50 SIP/2.0` : `Status-Line: SIP/2.0 ${o.code} OK`, ['Message Header', [`Via: SIP/2.0/UDP ${o.via}:5060`, `Contact: <sip:301@${o.via}:5060>`]], ['Message Body', ['Session Description Protocol', [`Connection Information (c): IN IP4 ${o.c}`, `Media Description, name and address (m): audio ${o.mport} RTP/AVP 0`]]]]]);
    return p;
  };
  const sip = {
    id: 'nat-sip-alg-capture', stage: 5, level: 3, type: 'trouble', time: '30分',
    title: 'クラウド PBX の電話で、相手の声だけ聞こえない（片通話）',
    skills: ['NAT と アプリケーション層（ALG）', 'SIP / SDP', 'RTP', 'パケットキャプチャ'],
    scenario: `
      <p>拠点 BR20 の IP 電話は、インターネット経由でクラウド PBX（203.0.113.50）に登録しています。PBX ベンダーの手順書には「NAT 配下の電話は、ルータの SIP ALG でアドレスを変換すること（電話機側の NAT 対策機能は無効）」とあります。</p>
      <p>先週、別の担当者が「SIP ALG は不具合の元になるので無効にすべき」という記事を見て、BR-RT20 の設定を変えました。それ以来、<b>通話はつながるが、こちらには相手の声が聞こえない</b>という申告が続いています。BR-RT20 にログインでき、外側 IF（Gi0/0）のキャプチャ（📡）も取れます。</p>`,
    topology: `
   [IP電話 301 192.168.30.31] ── Gi0/1 (inside) [BR-RT20] Gi0/0 (outside) 198.51.100.20 ── Internet ── [クラウド PBX 203.0.113.50]`,
    cli: {
      devices: {
        'BR-RT20': {
          suggest: ['show running-config | include ip nat', 'show ip nat translations | include 5060|udp', 'show archive log config all'],
          outputs: {
            'show running-config | include ip nat': a => ` ip nat outside
 ip nat inside
ip nat inside source list NAT-SRC interface GigabitEthernet0/0 overload${a.has('alg') ? '' : '\nno ip nat service sip udp port 5060'}`,
            'show ip nat translations | include 5060|udp': a => `udp 198.51.100.20:5060    192.168.30.31:5060    203.0.113.50:5060     203.0.113.50:5060
udp 198.51.100.20:16384   192.168.30.31:16384   203.0.113.50:30000    203.0.113.50:30000${a.has('alg') ? '\n（SIP ALG が SDP の内容から RTP 用の変換を事前に作成しています）' : ''}`,
            'show archive log config all': ` idx   sess           user@line      Logged command
  311     41    ope05@vty0     |no ip nat service sip udp port 5060
  312     41    ope05@vty0     |!SIP ALG を無効化（記事を参考に）`,
          },
        },
      },
      fixes: [{ id: 'alg', device: 'BR-RT20', any: [/^ip nat service sip udp port 5060$/] }],
    },
    capture: {
      hint: '表示フィルタの例: <code>sip</code> / <code>rtp</code> / <code>sdp.connection_info contains 192.168</code> / <code>ip.dst==198.51.100.20</code>',
      points: [{
        id: 'out', label: 'BR-RT20 Gi0/0（外側）着信 1 通話分',
        desc: 'PBX から電話 301 への着信。INVITE に電話機が 200 OK で応答し、通話が始まります。',
        packets: sim => {
          const w = W(); const ok = sim.applied.has('alg');
          const rm = '00:1e:7a:20:00:00', isp = '00:00:5e:00:01:01';
          const L = [];
          L.push(sipPkt(w, { t: 0, smac: isp, dmac: rm, src: '203.0.113.50', dst: '198.51.100.20', method: 'INVITE', via: '203.0.113.50', c: '203.0.113.50', mport: 30000, info: 'Request: INVITE sip:301@198.51.100.20 |' }));
          L.push(w.udp({ t: 0.05, smac: rm, dmac: isp, src: '198.51.100.20', dst: '203.0.113.50', sport: 5060, dport: 5060, len: 420, protoName: 'SIP', info: 'Status: 180 Ringing |' }));
          L[L.length - 1].f.sip = 1; L[L.length - 1].f['sip.status_code'] = 180;
          L.push(sipPkt(w, { t: 2.1, smac: rm, dmac: isp, src: '198.51.100.20', dst: '203.0.113.50', code: 200, via: ok ? '198.51.100.20' : '192.168.30.31', c: ok ? '198.51.100.20' : '192.168.30.31', mport: 16384, info: 'Status: 200 OK (INVITE) |' }));
          L.push(w.udp({ t: 2.15, smac: isp, dmac: rm, src: '203.0.113.50', dst: '198.51.100.20', sport: 5060, dport: 5060, len: 400, protoName: 'SIP', info: 'Request: ACK sip:301@198.51.100.20 |' }));
          L[L.length - 1].f.sip = 1; L[L.length - 1].f['sip.method'] = 'ACK';
          for (let k = 0; k < 8; k++) {
            L.push(w.udp({ t: 2.2 + k * 0.02, smac: rm, dmac: isp, src: '198.51.100.20', dst: '203.0.113.50', sport: 16384, dport: 30000, len: 214, rtp: { seq: 1001 + k, ssrc: '0x3a2b1c0d' }, info: `PT=ITU-T G.711 PCMU, SSRC=0x3A2B1C0D, Seq=${1001 + k}` }));
            if (ok) L.push(w.udp({ t: 2.21 + k * 0.02, smac: isp, dmac: rm, src: '203.0.113.50', dst: '198.51.100.20', sport: 30000, dport: 16384, len: 214, rtp: { seq: 5001 + k, ssrc: '0x77aa1102' }, info: `PT=ITU-T G.711 PCMU, SSRC=0x77AA1102, Seq=${5001 + k}` }));
          }
          return L.sort((x, y) => x.t - y.t);
        },
      }],
    },
    tasks: [
      { kind: 'input',
        title: 'キャプチャで確認',
        q: '📡 外側のキャプチャを取り、電話機が返した 200 OK の SDP（Connection Information, c= 行）を見てください。c= に入っているアドレスを答えてください。',
        accept: [/192\.168\.30\.31/],
        answerText: '192.168.30.31（電話機のプライベートアドレスが変換されないまま外に出ている。PBX はこのアドレスに RTP を送るので届かない）',
        placeholder: '例: 192.0.2.1',
        hint: 'フィルタ <code>sip</code> で 200 OK を選び、詳細ツリーの Message Body を開きます。<code>rtp</code> で向きも見ましょう。',
        explain: 'NAT は IP ヘッダのアドレスは変換しますが、SIP や SDP の<b>中身（アプリケーションのデータ）に書かれたアドレス</b>は変換しません。SIP ALG はその中身も書き換える機能です。無効にしたので、PBX は「192.168.30.31:16384 に音声を送れ」と受け取り、インターネット上で届かない宛先に送っています。こちらから PBX への RTP は出ているので、相手にはこちらの声が聞こえています。' },
      { kind: 'fix', title: '修正', q: 'PBX ベンダーの手順どおりに SIP ALG を有効に戻し、キャプチャで 200 OK の SDP と RTP の向きを確認してください。設定は保存します。',
        fixes: ['alg'], verify: { device: 'BR-RT20', cmd: /^show (running-config \| include ip nat|ip nat translations.*)$/, label: '<code>show running-config | include ip nat</code>（キャプチャで RTP が双方向になることも確認）' }, save: 'BR-RT20',
        explain: '<pre>ip nat service sip udp port 5060</pre>有効に戻すと、ALG が SDP の c= と m= を 198.51.100.20:16384 に書き換え、その RTP 用の変換も先に作るので、PBX からの音声が電話機に届きます。' },
      { kind: 'multi', title: 'ALG の考え方', q: 'NAT と ALG について正しいものをすべて選んでください。',
        options: ['ALG が必要かどうかは、端末や PBX 側に NAT 対策（STUN、SBC、rport、Keep-alive など）があるかで決まる。両方で書き換えると二重に変換されて逆に壊れる', 'FTP のアクティブモードも、PORT コマンドにアドレスが入るため、NAT 配下では ALG が必要になる', 'ALG は暗号化された通信（SIP over TLS など）の中身は書き換えられない', 'SIP ALG は常に無効にするのが正しい'],
        answer: [0, 1, 2],
        explain: 'ALG の有効・無効は、端末と PBX の NAT 対策との組み合わせで決めます。「どの記事でも無効にすべき」とは限らず、今回のように ALG を前提にした製品もあります。変更前にはベンダーの手順と、変更後の通話試験（双方向の音声、着信・発信の両方）を必ず確認します。' },
    ],
  };

  // ================================================================ 7. 重複アドレスの拠点接続（Lv4、設計）
  const ovl = {
    id: 'nat-overlap-merge', stage: 5, level: 4, type: 'design', time: '40分',
    title: '同じアドレスを使っている買収先の会社と、NAT でつなぐ設計',
    skills: ['重複アドレス', '双方向の NAT（twice NAT）', '移行設計', 'DNS の扱い'],
    scenario: `
      <p>自社（A 社）が B 社を買収し、来月から両社のサーバを相互に使えるようにします。ところが<b>両社とも LAN に 192.168.1.0/24</b> を使っています。B 社のアドレスを変える（リナンバリング）には 1 年かかる見込みで、それまでの間は NAT でつなぎます。</p>
      <ul><li>両社の拠点ルータ（A-RT、B-RT）間を IPsec VPN で接続する</li>
      <li>A 社から見た B 社は <b>10.202.1.0/24</b>、B 社から見た A 社は <b>10.201.1.0/24</b> に見せる（各社がそれぞれ自分の送信元を変換する）</li>
      <li>A 社の利用者が使う B 社のサーバ: 販売管理 B-SRV（192.168.1.10）。B 社の利用者が使う A 社のサーバ: ファイルサーバ A-FS（192.168.1.20）</li></ul>`,
    topology: `
   A 社 192.168.1.0/24 ── [A-RT] ══ IPsec ══ [B-RT] ── B 社 192.168.1.0/24
   A 社は外向けに 10.201.1.0/24 として見せる      B 社は外向けに 10.202.1.0/24 として見せる`,
    tasks: [
      { kind: 'choice', title: 'なぜそのままつなげないか', q: '両社の LAN を NAT なしで VPN でつなぐと何が起きますか？',
        options: ['問題なく通信できる', 'A 社の PC から 192.168.1.10 宛てに送ると、自分の LAN（直結）の宛先と判断して VPN に送らない。経路でも区別できない', 'VPN が確立しない', 'B 社のサーバだけ使える'],
        answer: 1, explain: '宛先 192.168.1.10 は自分のサブネット内なので、PC は ARP で自分の LAN から探します（ルータにすら送りません）。同じアドレスがどちらの会社のものかは、アドレスだけでは区別できません。' },
      { kind: 'table', title: 'パケットの変換を追う', q: 'A 社の PC（192.168.1.50）から B 社の販売管理 B-SRV（192.168.1.10）へ通信するとき、各区間での送信元・宛先を記入してください。',
        rowHead: '区間', cols: [{ key: 'src', label: '送信元', placeholder: 'a.b.c.d' }, { key: 'dst', label: '宛先', placeholder: 'a.b.c.d' }],
        rows: [{ label: '① A 社 LAN（PC → A-RT）' }, { label: '② VPN 上（A-RT → B-RT）' }, { label: '③ B 社 LAN（B-RT → B-SRV）' }],
        check: rows => {
          const want = [['192.168.1.50', '10.202.1.10'], ['10.201.1.50', '10.202.1.10'], ['10.201.1.50', '192.168.1.10']]; const errors = {};
          rows.forEach((r, i) => { if (String(r.src || '').trim() !== want[i][0] || String(r.dst || '').trim() !== want[i][1]) errors[i] = ['PC は B-SRV を「A 社から見た B 社のアドレス」で指定する', 'A-RT が自社の送信元を変換。宛先は B 社側でまだ変換されていない', 'B-RT が宛先を B 社の実アドレスに戻す。送信元は A 社の見せ方のまま'][i]; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '① 192.168.1.50 → 10.202.1.10 / ② 10.201.1.50 → 10.202.1.10 / ③ 10.201.1.50 → 192.168.1.10',
        explain: 'A-RT は「自社 192.168.1.x を 10.201.1.x に」、B-RT は「自社 192.168.1.x を 10.202.1.x に」それぞれ 1 対 1 で静的に変換します（ネットワーク単位の静的 NAT）。VPN 上は両側とも変換後のアドレスだけになるので、暗号化対象 ACL も 10.201.1.0/24 ⇔ 10.202.1.0/24 で書きます。B-SRV からは A 社の PC が 10.201.1.50 に見えるので、B 社の LAN にも 10.201.1.0/24 への経路（B-RT 向け）が必要です。' },
      { kind: 'input', title: 'A-RT の設定', q: 'A-RT で、自社の 192.168.1.0/24 を 10.201.1.0/24 に 1 対 1 で変換する静的 NAT（ネットワーク単位）を 1 行で書いてください。',
        placeholder: 'ip nat inside source static network ...',
        accept: [/^ip nat inside source static network 192\.168\.1\.0 10\.201\.1\.0 (\/24|255\.255\.255\.0)( extendable)?$/i],
        answerText: 'ip nat inside source static network 192.168.1.0 10.201.1.0 /24',
        explain: 'ホスト部（下位 8 ビット）はそのままで、ネットワーク部だけを置き換えます。実際には「VPN 宛ての通信だけ」変換するよう、route-map で宛先（10.202.1.0/24）を指定する書き方にします（インターネット宛ての PAT と共存させるため）。' },
      { kind: 'multi', title: '設計で考慮すること', q: 'NAT で接続する期間の設計で考慮すべきことをすべて選んでください。',
        options: ['名前解決: A 社の DNS で B 社のサーバ名を 10.202.1.x で引けるようにする（B 社側も同様）', 'アプリがデータの中に IP アドレスを持っていないか（ライセンスサーバ、FTP のアクティブモードなど）', 'ログや監査では、相手社のアクセスが変換後のアドレスで記録されることを周知する', 'NAT は恒久対策として使い続け、リナンバリングは不要', '新しく作るセグメントは両社とも重複しない範囲から払い出す（今後の重複を増やさない）'],
        answer: [0, 1, 2, 4],
        explain: 'NAT は「つなぐための暫定策」で、名前解決・アプリ・ログ・運用のすべてに手間が残ります。リナンバリングの計画とセットにし、NAT の期間中に新しい重複を増やさないルールを決めます。' },
      { kind: 'design', title: '接続方式のまとめ', q: '接続方式（変換の範囲と場所、経路、VPN の暗号化対象、DNS、試験、リナンバリングまでの計画）を箇条書きでまとめてください。',
        points: [
          { label: '変換の範囲と場所（各社のルータで自社の /24 を 1 対 1 で静的に変換）', kw: /(10\.201|10\.202|静的|1対1|1 対 1|static)/i },
          { label: '経路（各社の LAN に相手の見せ方のアドレスへの経路）', kw: /(経路|ルート|route)/i },
          { label: 'VPN の暗号化対象は変換後のアドレスで書く', kw: /(暗号化対象|crypto|変換後)/i },
          { label: 'DNS（相手のサーバ名を変換後のアドレスで引く）', kw: /(dns|名前解決)/i },
          { label: '試験（両方向、アプリごと）', kw: /(試験|テスト|確認)/ },
          { label: 'リナンバリングまでの計画と、重複を増やさないルール', kw: /(リナンバ|番号変更|アドレス変更|恒久)/ },
        ],
        model: `<ul><li>変換: A-RT は 192.168.1.0/24 ⇔ 10.201.1.0/24、B-RT は 192.168.1.0/24 ⇔ 10.202.1.0/24 をネットワーク単位で静的に変換（VPN 宛てだけを route-map で対象にする）。</li><li>経路: A 社 LAN に 10.202.1.0/24 → A-RT、B 社 LAN に 10.201.1.0/24 → B-RT。</li><li>VPN: 暗号化対象は 10.201.1.0/24 ⇔ 10.202.1.0/24（変換後）。</li><li>DNS: A 社 DNS に b-sales.b.local → 10.202.1.10 などを登録（条件付きフォワーダで B 社 DNS に聞く場合は、応答を変換する必要があるので静的に登録する方が確実）。</li><li>試験: A → B-SRV（販売管理の主要画面）、B → A-FS（SMB）、両方向のログに変換後アドレスが記録されること。</li><li>計画: 1 年以内に B 社を 192.168.101.0/24 にリナンバリング。それまで両社とも新規セグメントは統合後のアドレス計画から払い出す。</li></ul>` },
    ],
  };

  // ================================================================ 8. CGNAT の設計（Lv4）
  const cgn = {
    id: 'cgnat-design', stage: 5, level: 4, type: 'design', time: '35分',
    title: 'グループ会社の地域 ISP に CGNAT を導入する設計',
    skills: ['CGNAT（NAT444）', 'ポートブロック割当', '共有アドレス 100.64.0.0/10', 'ログ設計'],
    scenario: `
      <p>グループ会社の地域 ISP（光回線の契約者 12,000 件）では、新規契約者に割り当てるグローバル IPv4 アドレスが足りなくなりました。今後は契約者ごとにグローバルアドレスを割り当てず、ISP 側の大規模 NAT（CGNAT）で共有させます。</p>
      <ul><li>契約者の家庭用ルータ（CPE）の WAN 側には、ISP から CGNAT 内側用のアドレスを配る（CPE でも NAT するので NAT が 2 段になる）</li>
      <li>契約者 1 件あたり<b>ポートを 1,024 個ずつのブロック</b>で割り当てる（ポートブロック割当）</li>
      <li>1 グローバルアドレスで使うポートは 1024〜65535（64,512 個）</li>
      <li>警察などからの照会に「日時・グローバルアドレス・ポート」から契約者を特定して回答できること</li></ul>`,
    tasks: [
      { kind: 'input', title: '1 アドレスあたりの契約者数', q: '1 グローバルアドレスを何件の契約者で共有できますか？（1 件 1,024 ポートのブロック、端数は切り捨て）',
        placeholder: '件数', check: v => near(v, 63, 0) || '64,512 ÷ 1,024 を切り捨てます。',
        answerText: '63 件（64,512 ÷ 1,024 = 63）' },
      { kind: 'input', title: '必要なグローバルアドレス数', q: '12,000 件をすべて CGNAT に収容するのに必要なグローバルアドレスはいくつですか？（切り上げ）',
        placeholder: '個数', check: v => near(v, 191, 0) || '12,000 ÷ 63 を切り上げます。',
        answerText: '191 個（12,000 ÷ 63 = 190.5 → 191）。/24（256 個）で収まる',
        explain: '従来の 1 契約 1 アドレスなら 12,000 個必要だったものが 191 個になります。ただし 1,024 ポートで足りない契約者（オンラインゲーム、ブラウザのタブを大量に開く使い方など）の対策として、ブロックを追加で割り当てる設定も検討します。' },
      { kind: 'choice', title: 'CPE の WAN 側に配るアドレス', q: 'CGNAT の内側（契約者の CPE の WAN 側）に使うアドレスとして適切なのは？',
        options: ['192.168.0.0/16（RFC 1918）', '100.64.0.0/10（RFC 6598 の共有アドレス空間）', '契約者ごとにグローバルアドレス', '169.254.0.0/16'],
        answer: 1, explain: 'RFC 1918 のアドレスは契約者の家庭の LAN でも使われているので、CPE の WAN 側と LAN 側が重なると通信できなくなります。100.64.0.0/10 はこのために予約された共有アドレス空間です（インターネットには広告しない）。' },
      { kind: 'multi', title: 'ログと要件', q: 'CGNAT の設計で必要なものをすべて選んでください。',
        options: ['ポートブロックの割当・解放のたびに「日時・内側アドレス・グローバルアドレス・ポート範囲」を記録し、保存期間を決める（セッションごとに記録するより量が大幅に少ない）', 'サーバのログには、送信元ポートと正確な時刻も記録してもらう必要がある（アドレスだけでは契約者を特定できない）ことを、照会窓口や関係者に周知する', 'EIM / EIF（同じ内側の通信元には同じ外側のアドレス・ポートを使い、外からの着信も受ける）など、RFC 4787 / 6888 の要件を満たす装置を選ぶ', 'CGNAT 配下の契約者でも、自宅のサーバを外部に公開できる'],
        answer: [0, 1, 2],
        explain: 'CGNAT 配下では、契約者は自宅のサーバをそのままでは公開できません（ポートフォワードができない）。公開が必要な契約者には固定グローバルアドレスのオプションや IPv6 を案内します。IPv6（IPoE）を併用すると、IPv6 で通信できる宛先の分は CGNAT を通らず、ポートの消費も減ります。' },
      { kind: 'design', title: '設計のまとめ', q: 'CGNAT の設計の要点（アドレス、ポート割当、冗長化、ログ、制約と案内、IPv6）を箇条書きでまとめてください。',
        points: [
          { label: 'アドレス（内側 100.64.0.0/10、外側 /24 で 191 個以上）', kw: /(100\.64|191|\/24)/ },
          { label: 'ポートブロック割当（1,024 ポート、不足時の追加ブロック）', kw: /(ブロック|1024|1,024|ポート)/ },
          { label: '冗長化（装置 2 台、状態同期または切替時の影響）', kw: /(冗長|2台|二台|同期)/ },
          { label: 'ログ（割当・解放の記録、保存期間、照会手順）', kw: /(ログ|記録|保存|照会)/ },
          { label: '制約（自宅サーバ公開不可、一部アプリ）と契約者への案内', kw: /(公開|制約|案内|ゲーム)/ },
          { label: 'IPv6 の併用', kw: /ipv6/i },
        ],
        model: `<ul><li>アドレス: CPE の WAN 側は 100.64.0.0/10 から払い出し。外側は /24（256 個）を用意し、191 個を使用、残りは増加分と予備。</li><li>ポート: 1 契約 1,024 ポートのブロック、使用率が高い契約者には最大 4 ブロックまで追加。</li><li>冗長化: CGNAT 装置 2 台。セッション同期がない場合、切替時に通信が切れることを前提に、切替の頻度と影響を評価。</li><li>ログ: ブロックの割当・解放を syslog で保存（保存期間は社内規程と照会対応から決める）。照会手順書を作成。</li><li>制約と案内: 自宅サーバ公開やポート開放が必要な契約者には固定 IP オプションを案内。対戦ゲーム機の NAT タイプ判定に影響することを FAQ に記載。</li><li>IPv6: IPoE で IPv6 を提供し、IPv6 対応サイト（大手動画・SNS など）の通信を CGNAT から外す。</li></ul>` },
    ],
  };

  NW.addLabs([pf, ord, hp, vpn, exh, sip, ovl, cgn]);
})();
