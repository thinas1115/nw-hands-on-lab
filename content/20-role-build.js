// 役割 × レベルの見直しで足した課題（構築 1〜3、設計 1、リード 3）
(function () {
  // ---------------------------------------------------------------- 構築 1: パラメータシートどおりに OSPF を設定する
  const ospfSheet = `<table class="t"><tr><th>項目</th><th>値</th></tr>
    <tr><td>プロセス番号</td><td>1</td></tr>
    <tr><td>ルータ ID</td><td>10.255.0.5（Loopback0 と同じ）</td></tr>
    <tr><td>OSPF に入れる IF（network 文）</td><td>Gi0/0 10.5.0.0 0.0.0.3 area 0<br>Vlan10 10.5.10.0 0.0.0.255 area 0<br>Loopback0 10.255.0.5 0.0.0.0 area 0</td></tr>
    <tr><td>passive-interface</td><td>Vlan10（ユーザセグメントに Hello を出さない）</td></tr>
    <tr><td>対向</td><td>HQ-RT01 Gi0/5（RID 10.255.0.1）。HQ 側は設定済み</td></tr></table>
    <p class="small">手順書の中止条件: 投入後 5 分以内にネイバーが FULL にならない場合は作業を中止し、<code>no router ospf 1</code> で切り戻して設計担当へ連絡する。</p>`;
  const wc = (ip, net, w) => { const n = s => s.split('.').map(Number); const a = n(ip), b = n(net), m = n(w); return a.every((x, i) => (x | m[i]) === (b[i] | m[i])); };
  const ospfBuild = {
    id: 'build-ospf-from-sheet', stage: 3, level: 1, type: 'ops', time: '25分',
    title: 'パラメータシートどおりに新拠点ルータの OSPF を設定する',
    skills: ['OSPF', 'パラメータシート', '投入後の確認'],
    scenario: `
      <p>第5拠点の BR5-RT01 は、IF のアドレスまで設定された状態で設置済みです。今日の作業は、パラメータシートどおりに OSPF を設定し、本社 HQ-RT01 とネイバーを張って経路を交換することです。</p>
      <p>設計はすでに決まっています。シートにない値を自分の判断で足したり変えたりしないこと、確認項目をすべて見てから保存することが求められています。</p>`,
    material: `<div class="section-title" style="margin-top:12px">パラメータシート（BR5-RT01 / OSPF）</div>${ospfSheet}`,
    cli: {
      vars: { rid: null, nets: [], pdef: false, pas: [], nopas: [], wrongPid: false },
      devices: {
        'BR5-RT01': {
          suggest: ['show ip interface brief', 'show running-config | section router ospf', 'show ip ospf neighbor', 'show ip ospf interface brief', 'show ip route ospf', 'ping 10.0.10.10 source Vlan10'],
          outputs: {
            'show ip interface brief': `
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.5.0.2        YES NVRAM  up                    up
GigabitEthernet0/1     unassigned      YES NVRAM  up                    up
Vlan10                 10.5.10.1       YES NVRAM  up                    up
Loopback0              10.255.0.5      YES NVRAM  up                    up`,
            'show running-config | section router ospf': (a, s) => {
              const v = s.vars;
              if (!v.rid && !v.nets.length && !v.pdef && !v.pas.length) return '';
              return ['router ospf 1', v.rid ? ' router-id ' + v.rid : null, v.pdef ? ' passive-interface default' : null,
                ...v.nopas.map(x => ' no passive-interface ' + ifName(x)), ...(v.pdef ? [] : v.pas.map(x => ' passive-interface ' + ifName(x))),
                ...v.nets.map(n => ` network ${n.net} ${n.w} area ${n.area}`)].filter(Boolean).join('\n');
            },
            'show ip ospf neighbor': (a, s) => ospfState(s).nbr ? `
Neighbor ID     Pri   State           Dead Time   Address         Interface
10.255.0.1        1   FULL/DR         00:00:36    10.5.0.1        GigabitEthernet0/0` : '\n（ネイバーなし）',
            'show ip ospf interface brief': (a, s) => {
              const st = ospfState(s), rows = [];
              if (st.lo) rows.push(`Lo0          1     ${st.lo}               10.255.0.5/32      1     LOOP  0/0`);
              if (st.lan) rows.push(`Vl10         1     ${st.lan}               10.5.10.1/24       1     DR    0/0`);
              if (st.wan) rows.push(`Gi0/0        1     ${st.wan}               10.5.0.2/30        1     ${st.pas('gi0/0') ? 'DR    0/0' : st.nbr ? 'BDR   1/1' : 'DR    0/0'}`);
              return rows.length ? 'Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C\n' + rows.join('\n') : '（OSPF が有効な IF はありません）';
            },
            'show ip protocols | section ospf': (a, s) => {
              const st = ospfState(s), v = s.vars;
              if (!v.nets.length && !v.rid) return '';
              const pl = ['gi0/0', 'vlan10', 'lo0'].filter(x => st.pas(x)).map(x => ({ 'gi0/0': 'GigabitEthernet0/0', vlan10: 'Vlan10', lo0: 'Loopback0' })[x]);
              return `Routing Protocol is "ospf 1"\n  Router ID ${v.rid || '10.255.0.5'}\n  Routing for Networks:\n${v.nets.map(n => `    ${n.net} ${n.w} area ${n.area}`).join('\n')}\n  Passive Interface(s):\n${pl.map(x => '    ' + x).join('\n')}`;
            },
            'show ip route ospf': (a, s) => ospfState(s).nbr ? `      10.0.0.0/8 is variably subnetted, 9 subnets, 3 masks
O        10.0.0.0/16 [110/2] via 10.5.0.1, 00:00:12, GigabitEthernet0/0
O        10.255.0.1/32 [110/2] via 10.5.0.1, 00:00:12, GigabitEthernet0/0
O*E2  0.0.0.0/0 [110/1] via 10.5.0.1, 00:00:12, GigabitEthernet0/0` : '（OSPF 経路はありません）',
            'ping 10.0.10.10 source vlan10': (a, s) => { const st = ospfState(s); return st.nbr && st.lan ? 'Type escape sequence to abort.\n!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 4/5/8 ms' : 'Type escape sequence to abort.\n.....\nSuccess rate is 0 percent (0/5)'; },
            'show logging | include ospf': (a, s) => {
              const st = ospfState(s), v = s.vars, out = [];
              if (st.wan && st.wan !== '0') out.push('%OSPF-4-ERRRCV: Received invalid packet: mismatched area ID from backbone area from 10.5.0.1, GigabitEthernet0/0');
              if (st.nbr) out.push('%OSPF-5-ADJCHG: Process 1, Nbr 10.255.0.1 on GigabitEthernet0/0 from LOADING to FULL, Loading Done');
              return out.join('\n') || '（OSPF のログはありません）';
            },
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        const v = sim.vars;
        if (/^ro\S* ospf (\d+)$/.test(line) && !/^ro\S* ospf 1$/.test(line)) { v.wrongPid = true; return '⚠ パラメータシートのプロセス番号は 1 です。別の番号のプロセスを作ると、シートと実機が食い違います（no router ospf で消してから 1 で作り直します）。'; }
        if (!/^ro\S* ospf 1$/.test(ctx || '')) return;
        let m;
        if ((m = line.match(/^router-id (\S+)$/))) { v.rid = m[1]; if (m[1] !== '10.255.0.5') return '⚠ パラメータシートのルータ ID は 10.255.0.5 です。'; return; }
        if ((m = line.match(/^(no )?net\S* (\S+) (\S+) area (\S+)$/))) {
          const n = { net: m[2], w: m[3], area: m[4] === '0.0.0.0' ? '0' : m[4] };
          v.nets = v.nets.filter(x => !(x.net === n.net && x.w === n.w));
          if (m[1]) return;
          v.nets.push(n);
          const ok = [['10.5.0.0', '0.0.0.3'], ['10.5.10.0', '0.0.0.255'], ['10.255.0.5', '0.0.0.0']].some(([a, b]) => a === n.net && b === n.w);
          if (!ok) { if (!sim.trapsHit.includes('extra')) sim.trapsHit.push('extra'); return '⚠ パラメータシートにない network 文です。シートの 3 行（Gi0/0・Vlan10・Loopback0）だけを入れます。広い範囲の network 文は、今後追加される IF まで勝手に OSPF に入れてしまいます。'; }
          if (n.area !== '0') return '⚠ パラメータシートのエリアは 0 です。';
          return;
        }
        if (/^pas\S*-int\S* def\S*$/.test(line)) { v.pdef = true; return; }
        if (/^no pas\S*-int\S* def\S*$/.test(line)) { v.pdef = false; return; }
        const ifn = s => s.replace(/^vl(?:an)?\s?(\d+)$/, 'vlan$1').replace(/^lo(?:op\S*)?\s?(\d+)$/, 'lo$1').replace(/^gi\S*?\s?(\d+\/\d+)$/, 'gi$1');
        if ((m = line.match(/^no pas\S*-int\S* (.+)$/))) { const x = ifn(m[1]); v.pas = v.pas.filter(y => y !== x); if (!v.nopas.includes(x)) v.nopas.push(x); return; }
        if ((m = line.match(/^pas\S*-int\S* (.+)$/))) {
          const x = ifn(m[1]); v.nopas = v.nopas.filter(y => y !== x); if (!v.pas.includes(x)) v.pas.push(x);
          if (x === 'gi0/0') return '⚠ Gi0/0 は HQ-RT01 とネイバーを張る IF です。passive にすると Hello を送らず、ネイバーが張れません。';
          return;
        }
      },
      fixes: [{ id: 'cfg', test: s => { const st = ospfState(s); return s.vars.rid === '10.255.0.5' && st.nbr && st.lan === '0' && st.lo === '0' && st.pas('vlan10') && !s.trapsHit.includes('extra'); } }],
    },
    tasks: [
      { kind: 'fix', title: '設定と確認', q: 'パラメータシートどおりに <code>router ospf 1</code> を設定してください。ネイバーが FULL になり、本社の経路を受け取ったことを確認してから設定を保存します。',
        fixes: ['cfg'], verify: { device: 'BR5-RT01', cmd: /^show ip (ospf neighbor|route ospf)$/, label: '<code>show ip ospf neighbor</code> / <code>show ip route ospf</code>' }, save: 'BR5-RT01', noTrap: ['extra'],
        failMsg: 'ルータ ID 10.255.0.5、network 文 3 行（すべて area 0）、Vlan10 の passive がそろうと完了です。show running-config | section router ospf でシートと突き合わせてください。',
        explain: '<pre>router ospf 1\n router-id 10.255.0.5\n passive-interface Vlan10\n network 10.5.0.0 0.0.0.3 area 0\n network 10.5.10.0 0.0.0.255 area 0\n network 10.255.0.5 0.0.0.0 area 0</pre>' },
      { kind: 'multi', title: '確認項目', q: '投入後の確認として、作業記録に結果を残すべきものをすべて選んでください。',
        options: ['<code>show ip ospf neighbor</code> で 10.255.0.1 が FULL', '<code>show ip route ospf</code> で本社の経路（10.0.0.0/16 とデフォルトルート）を受け取っている', '<code>show ip ospf interface brief</code> で Vlan10 のネイバー数が 0（passive）', 'Vlan10 を送信元にした本社サーバ（10.0.10.10）への ping', '<code>show version</code> の稼働時間'],
        answer: [0, 1, 2, 3], explain: 'ネイバー・受け取った経路・passive の効き・実際の通信の 4 つで、シートの意図どおりに動いていることが分かります。稼働時間は今回の作業の結果とは関係しません。' },
      { kind: 'choice', title: '中止条件', q: '別の拠点で同じ作業をしたところ、ネイバーが EXSTART のまま 5 分が過ぎました。どうしますか。',
        options: ['<code>ip ospf mtu-ignore</code> を入れて様子を見る', '手順書どおり作業を中止して <code>no router ospf 1</code> で切り戻し、ネイバーの状態とログを添えて設計担当へ連絡する', '本社 HQ-RT01 に入り、IF の MTU を合わせる', 'もう 5 分待つ'],
        answer: 1, explain: 'Lv1 の構築担当は、シートと手順書にない変更を自分の判断で入れません。EXSTART で止まるのは MTU の不一致がよくある原因ですが、どちらの MTU を正とするかは設計の判断です。中止条件に当たったら切り戻し、事実（状態・ログ・時刻）を添えて報告します。' },
    ],
  };
  const ifName = x => x.replace(/^gi/, 'GigabitEthernet').replace(/^vlan/, 'Vlan').replace(/^lo(\d)/, 'Loopback$1');
  function ospfState(s) {
    const v = s.vars;
    const areaOf = ip => { const n = v.nets.find(x => wc(ip, x.net, x.w)); return n ? n.area : null; };
    const pas = x => v.pdef ? !v.nopas.includes(x) : v.pas.includes(x);
    const wan = areaOf('10.5.0.2'), lan = areaOf('10.5.10.1'), lo = areaOf('10.255.0.5');
    return { wan, lan, lo, pas, nbr: wan === '0' && !pas('gi0/0') };
  }

  // ---------------------------------------------------------------- 構築 1: パラメータシートどおりに PAT を設定する
  const patBuild = {
    id: 'build-pat-from-sheet', stage: 5, level: 1, type: 'ops', time: '20分',
    title: 'パラメータシートどおりに小規模拠点のインターネット接続（NAPT）を設定する',
    skills: ['NAT / NAPT', 'パラメータシート', '投入後の確認'],
    scenario: `
      <p>第6拠点の BR6-RT01 に、インターネット接続用の NAPT を設定します。IF のアドレスとデフォルトルートは設定済みです。拠点 LAN（192.168.60.0/24）の端末が、Gi0/1 のアドレス 1 つを共有してインターネットへ出られるようにします。</p>`,
    material: `<div class="section-title" style="margin-top:12px">パラメータシート（BR6-RT01 / NAT）</div><table class="t"><tr><th>項目</th><th>値</th></tr>
      <tr><td>内側 IF（ip nat inside）</td><td>GigabitEthernet0/0（192.168.60.1/24）</td></tr>
      <tr><td>外側 IF（ip nat outside）</td><td>GigabitEthernet0/1（203.0.113.62/30）</td></tr>
      <tr><td>変換対象（標準 ACL）</td><td>access-list 10 permit 192.168.60.0 0.0.0.255</td></tr>
      <tr><td>変換方式</td><td>Gi0/1 のアドレスへ NAPT（overload）</td></tr>
      <tr><td>確認</td><td>LAN 側を送信元にしてインターネット上の試験用サーバ 198.51.100.10 へ ping し、変換表に載ることを確認</td></tr></table>`,
    cli: {
      vars: { inside: false, outside: false, acl: false, nat: '', bad: false, pinged: false },
      devices: {
        'BR6-RT01': {
          suggest: ['show ip interface brief', 'show running-config | include ip nat|access-list', 'show ip nat statistics', 'ping 198.51.100.10 source Gi0/0', 'show ip nat translations', 'show access-lists 10'],
          outputs: {
            'show ip interface brief': `
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.60.1    YES NVRAM  up                    up
GigabitEthernet0/1     203.0.113.62    YES NVRAM  up                    up`,
            'show running-config | include ip nat|access-list': (a, s) => {
              const v = s.vars, o = [];
              if (v.inside) o.push(' ip nat inside');
              if (v.outside) o.push(' ip nat outside');
              if (v.nat) o.push('ip nat inside source list 10 interface GigabitEthernet0/1' + (v.nat === 'ov' ? ' overload' : ''));
              if (v.acl) o.push('access-list 10 permit 192.168.60.0 0.0.0.255');
              return o.join('\n');
            },
            'show ip nat statistics': (a, s) => { const v = s.vars, ok = patOk(s); return `Total active translations: ${ok && v.pinged ? 1 : 0} (0 static, ${ok && v.pinged ? 1 : 0} dynamic; ${ok && v.pinged ? 1 : 0} extended)
Outside interfaces:
  ${v.outside ? 'GigabitEthernet0/1' : ''}
Inside interfaces:
  ${v.inside ? 'GigabitEthernet0/0' : ''}
Hits: ${ok && v.pinged ? 5 : 0}  Misses: ${v.pinged && !ok ? 5 : 0}
Dynamic mappings:
${v.nat ? `-- Inside Source\n[Id: 1] access-list 10 interface GigabitEthernet0/1 refcount ${ok && v.pinged ? 1 : 0}` : ''}`; },
            'ping 198.51.100.10 source gi0/0': (a, s) => { s.vars.pinged = true; return patOk(s) ? 'Type escape sequence to abort.\n!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 6/7/9 ms' : 'Type escape sequence to abort.\n.....\nSuccess rate is 0 percent (0/5)'; },
            'show ip nat translations': (a, s) => patOk(s) && s.vars.pinged ? `Pro Inside global         Inside local          Outside local         Outside global
icmp 203.0.113.62:1      192.168.60.1:1        198.51.100.10:1       198.51.100.10:1` : '',
            'show access-lists 10': (a, s) => s.vars.acl ? `Standard IP access list 10\n    10 permit 192.168.60.0, wildcard bits 0.0.0.255${patOk(s) && s.vars.pinged ? ' (5 matches)' : ''}` : '',
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        const v = sim.vars;
        const g0 = /^int\S* gi0\/0$/.test(ctx || ''), g1 = /^int\S* gi0\/1$/.test(ctx || '');
        if (g0 && /^ip nat in\S*$/.test(line)) { v.inside = true; return; }
        if (g1 && /^ip nat out\S*$/.test(line)) { v.outside = true; return; }
        if ((g0 && /^ip nat out/.test(line)) || (g1 && /^ip nat in/.test(line))) { v.bad = true; if (!sim.trapsHit.includes('dir')) sim.trapsHit.push('dir'); return '⚠ inside と outside が逆です。パラメータシートでは LAN 側の Gi0/0 が inside、ISP 側の Gi0/1 が outside です（逆の設定は no ip nat ... で消します）。'; }
        if (/^access-list 10 permit 192\.168\.60\.0 0\.0\.0\.255$/.test(line)) { v.acl = true; return; }
        if (/^access-list 10 permit any$/.test(line)) return '⚠ パラメータシートの変換対象は 192.168.60.0/24 だけです。any にすると、管理用など変換すべきでない送信元まで変換します。';
        let m;
        if ((m = line.match(/^ip nat in\S* so\S* list 10 int\S* gi0\/1( ov\S*)?$/))) {
          v.nat = m[1] ? 'ov' : 'noov';
          if (!m[1]) return '⚠ overload がありません。overload なしでは Gi0/1 のアドレス 1 つを 1 台の端末しか使えず、2 台目以降は変換できません。';
        }
      },
      fixes: [{ id: 'pat', test: s => patOk(s) && !s.vars.bad }],
    },
    tasks: [
      { kind: 'fix', title: '設定と確認', q: 'パラメータシートどおりに NAPT を設定し、LAN 側を送信元にした ping と変換表で確認してから保存してください。',
        fixes: ['pat'], verify: { device: 'BR6-RT01', cmd: /^show ip nat (translations|statistics)$/, when: s => s.vars.pinged, label: '<code>ping 198.51.100.10 source Gi0/0</code> のあとに <code>show ip nat translations</code>' }, save: 'BR6-RT01', noTrap: ['dir'],
        failMsg: 'Gi0/0 の ip nat inside、Gi0/1 の ip nat outside、access-list 10、ip nat inside source list 10 interface Gi0/1 overload の 4 つが必要です。',
        explain: '<pre>interface GigabitEthernet0/0\n ip nat inside\ninterface GigabitEthernet0/1\n ip nat outside\naccess-list 10 permit 192.168.60.0 0.0.0.255\nip nat inside source list 10 interface GigabitEthernet0/1 overload</pre>' },
      { kind: 'choice', title: '変換表が空のとき', q: '別の拠点で同じ設定を入れたあと、LAN 側からの ping が失敗し、<code>show ip nat translations</code> も空でした。最初に見るのはどれですか。',
        options: ['<code>show ip nat statistics</code> の Inside / Outside interfaces と Misses、<code>show access-lists 10</code> のヒット数', 'ISP に回線の状態を問い合わせる', 'ルータを再起動する', 'NAT の設定をすべて消して入れ直す'],
        answer: 0, explain: 'IF の向き（inside / outside）と ACL の範囲は、statistics と ACL のヒット数で一度に確かめられます。Misses が増えて ACL のヒットが 0 なら、ACL の範囲が送信元と合っていません。' },
    ],
  };
  const patOk = s => { const v = s.vars; return v.inside && v.outside && v.acl && v.nat === 'ov'; };

  // ---------------------------------------------------------------- 構築 2: ISP との eBGP を張る（値を自分で決める）
  const bgpBuild = {
    id: 'build-bgp-isp-peer', stage: 4, level: 2, type: 'ops', time: '40分',
    title: 'ISP との BGP 接続を、受信・広告するプレフィックスを決めて構築する',
    skills: ['eBGP', 'prefix-list', 'maximum-prefix', '作業順序'],
    scenario: `
      <p>本社の EDGE-RT01 に、ISP-A とのインターネット接続（BGP）を構築します。パラメータシートはなく、ISP から届いた接続情報と社内の要件から、設定値と投入順を自分で決めます。</p>
      <ul><li>EDGE-RT01 はメモリ 4GB の機種で、フルルート（約 95 万経路）は保持できません。</li>
      <li>社内の経路は OSPF で受け取っていますが、ISP には割り当てブロック以外を広告してはいけません。</li>
      <li>現在 EDGE-RT01 には BGP の設定がありません。</li></ul>`,
    material: `<div class="section-title" style="margin-top:12px">ISP-A からの接続情報</div><table class="t"><tr><th>項目</th><th>値</th></tr>
      <tr><td>ISP の AS 番号 / ピアアドレス</td><td>64500 / 198.51.100.1</td></tr>
      <tr><td>お客様の AS 番号 / ピアアドレス</td><td>65010 / 198.51.100.2（Gi0/0）</td></tr>
      <tr><td>割り当てブロック</td><td>203.0.113.0/24（これ以外の広告は ISP 側で破棄し、繰り返す場合はセッションを止めます）</td></tr>
      <tr><td>ISP から送る経路</td><td>フルルート（デフォルトルートのみの送信には対応していません。お客様側で受信を制限してください）</td></tr></table>`,
    cli: {
      vars: { as: false, nb: false, shut: false, est: false, pl: {}, inPl: null, outPl: null, maxp: false, net: false, null0: false, full: false },
      devices: {
        'EDGE-RT01': {
          suggest: ['show ip bgp summary', 'show ip prefix-list', 'show ip route 203.0.113.0', 'show ip bgp', 'show ip bgp neighbors 198.51.100.1 advertised-routes', 'show running-config | section router bgp', 'show memory statistics'],
          outputs: {
            'show ip bgp summary': (a, s) => {
              const w = bgpEst(s), v = s.vars; if (w) return w; if (!v.as) return '% BGP not active';
              if (!v.nb) return 'BGP router identifier 198.51.100.2, local AS number 65010\n（ネイバーなし）';
              const up = v.nb && !v.shut, rcv = !up ? (v.shut ? 'Idle (Admin)' : 'Active') : v.inPl && plOk(v, v.inPl, 'in') ? '1' : v.maxp ? 'Idle (PfxCt)' : '951233';
              return `BGP router identifier 198.51.100.2, local AS number 65010
Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
198.51.100.1    4        64500     ${up ? ' 412' : '   0'}     ${up ? ' 18' : '  0'}       ${up ? '12' : ' 1'}    0    0 ${up ? '00:02:11' : 'never   '} ${rcv}`;
            },
            'show ip prefix-list': (a, s) => Object.entries(s.vars.pl).map(([n, es]) => `ip prefix-list ${n}: ${es.length} entries\n${es.map(e => '   ' + e).join('\n')}`).join('\n') || '',
            'show ip route 203.0.113.0': (a, s) => s.vars.null0 ? 'Routing entry for 203.0.113.0/24\n  Known via "static", distance 1, metric 0 (connected)\n  Routing Descriptor Blocks:\n  * directly connected, via Null0' : '% Network not in table',
            'show ip bgp': (a, s) => {
              const w = bgpEst(s); if (w) return w;
              const v = s.vars; if (!v.as) return '% BGP not active';
              const rows = [];
              const up = v.nb && !v.shut;
              if (up && v.inPl && plOk(v, v.inPl, 'in')) rows.push(' *>   0.0.0.0          198.51.100.1             0             0 64500 i');
              if (up && !(v.inPl && plOk(v, v.inPl, 'in')) && !v.maxp) rows.push(' *>   1.0.0.0/24       198.51.100.1                           0 64500 13335 i\n ...（約 95 万経路）');
              if (v.net && v.null0) rows.push(' *>   203.0.113.0      0.0.0.0                  0         32768 i');
              return rows.length ? '     Network          Next Hop            Metric LocPrf Weight Path\n' + rows.join('\n') : '';
            },
            'show ip bgp neighbors 198.51.100.1 advertised-routes': (a, s) => {
              const w = bgpEst(s); if (w) return w;
              const v = s.vars, up = v.nb && !v.shut;
              if (!up) return '% No such neighbor or address family';
              const rows = [];
              if (v.net && v.null0) rows.push(' *>   203.0.113.0      0.0.0.0                  0         32768 i');
              return rows.length ? '     Network          Next Hop            Metric LocPrf Weight Path\n' + rows.join('\n') + `\n\nTotal number of prefixes ${rows.length}` : 'Total number of prefixes 0';
            },
            'show running-config | section router bgp': (a, s) => {
              const v = s.vars; if (!v.as) return '';
              return ['router bgp 65010', v.nb ? ' neighbor 198.51.100.1 remote-as 64500' : null, v.shut ? ' neighbor 198.51.100.1 shutdown' : null, v.net ? ' network 203.0.113.0 mask 255.255.255.0' : null,
                v.inPl ? ` neighbor 198.51.100.1 prefix-list ${v.inPl} in` : null, v.outPl ? ` neighbor 198.51.100.1 prefix-list ${v.outPl} out` : null, v.maxp ? ' neighbor 198.51.100.1 maximum-prefix 100' : null].filter(Boolean).join('\n');
            },
            'show memory statistics': (a, s) => `                Head    Total(b)     Used(b)     Free(b)
Processor  7F2A1000  4012345678  ${s.vars.full ? '3701234567' : '1203456789'}  ${s.vars.full ? ' 311111111' : '2808888889'}${s.vars.full ? '\n%SYS-2-MALLOCFAIL: Memory allocation of 65536 bytes failed' : ''}`,
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        const v = sim.vars;
        let m;
        if (/^ro\S* bgp 65010$/.test(line) && !ctx) { v.as = true; return; }
        if ((m = line.match(/^ip prefix-list (\S+) (?:seq \d+ )?(permit|deny) (\S+)(.*)$/))) { (v.pl[m[1].toUpperCase()] = v.pl[m[1].toUpperCase()] || []).push(`${m[2]} ${m[3]}${m[4]}`); return bgpEst(sim); }
        if (/^no ip prefix-list (\S+)$/.test(line)) { delete v.pl[line.split(' ')[3].toUpperCase()]; return; }
        if ((m = line.match(/^ip route 203\.0\.113\.0 255\.255\.255\.0 null0$/))) { v.null0 = true; return bgpEst(sim); }
        if (!/^ro\S* bgp 65010/.test(ctx || '')) return bgpEst(sim);
        if (/^nei\S* 198\.51\.100\.1 remote-as 64500$/.test(line)) v.nb = true;
        else if (/^nei\S* 198\.51\.100\.1 shut\S*$/.test(line)) { v.shut = true; v.est = false; }
        else if (/^no nei\S* 198\.51\.100\.1 shut\S*$/.test(line)) v.shut = false;
        else if ((m = line.match(/^nei\S* 198\.51\.100\.1 prefix-list (\S+) (in|out)$/))) v[m[2] === 'in' ? 'inPl' : 'outPl'] = m[1].toUpperCase();
        else if (/^nei\S* 198\.51\.100\.1 max\S*-pre\S* \d+/.test(line)) v.maxp = true;
        else if (/^net\S* 203\.0\.113\.0 mask 255\.255\.255\.0$/.test(line)) v.net = true;
        else if (/^nei\S* 198\.51\.100\.1 remote-as /.test(line)) return '⚠ ISP の AS 番号は 64500 です。';
      },
      fixes: [{ id: 'bgp', test: s => { const v = s.vars; return v.nb && !v.shut && v.inPl && plOk(v, v.inPl, 'in') && v.outPl && plOk(v, v.outPl, 'out') && v.maxp && v.net && v.null0; } }],
    },
    tasks: [
      { kind: 'table', title: '設定値を決める', q: '接続情報と要件から、BGP の設定値を決めてください。', rowHead: '項目',
        cols: [{ key: 'v', label: '値', placeholder: '' }],
        rows: [{ label: 'ISP へ広告するプレフィックス' }, { label: 'ISP から受け取るプレフィックス' }, { label: '広告するために RIB に置く経路（宛先 IF）' }],
        check: rows => {
          const e = {};
          if (!/^203\.0\.113\.0\s*\/\s*24$/.test(rows[0].v)) e[0] = '割り当てブロック 1 つだけ';
          if (!/^0\.0\.0\.0\s*\/\s*0$/.test(rows[1].v)) e[1] = 'フルルートを持てないので、デフォルトルートだけ';
          if (!/null\s*0/i.test(rows[2].v)) e[2] = 'network 文は RIB に同じ経路があるときだけ広告する。常に存在する宛先の IF';
          return Object.keys(e).length ? { errors: e } : true;
        } },
      { kind: 'order', title: '投入の順番', q: '既存の通信と ISP に影響を出さない投入順に並べてください。',
        items: ['prefix-list（受信: 0.0.0.0/0、広告: 203.0.113.0/24）を作る', '203.0.113.0/24 の Null0 宛てスタティックルートを入れる', '<code>neighbor 198.51.100.1 remote-as 64500</code> の直後に <code>neighbor 198.51.100.1 shutdown</code> を入れ、network・prefix-list・maximum-prefix を設定する', '<code>no neighbor 198.51.100.1 shutdown</code> でセッションを上げる', '受信経路数・広告経路・メモリ使用率を確認して保存する'] },
      { kind: 'fix', title: '構築', q: '決めた値と順番で EDGE-RT01 を設定し、セッション確立・広告経路・受信経路数を確認してから保存してください。prefix-list の名前は自由です。',
        fixes: ['bgp'], verify: { device: 'EDGE-RT01', cmd: /^show ip bgp (summary|neighbors 198\.51\.100\.1 advertised-routes)$/, label: '<code>show ip bgp summary</code> / <code>show ip bgp neighbors 198.51.100.1 advertised-routes</code>' }, save: 'EDGE-RT01', noTrap: ['full', 'leak'],
        failMsg: 'セッション確立に加えて、受信 prefix-list（0.0.0.0/0）、広告 prefix-list（203.0.113.0/24）、maximum-prefix、network 文と Null0 経路がそろうと完了です。',
        explain: '<pre>ip prefix-list ISP-A-IN seq 5 permit 0.0.0.0/0\nip prefix-list ISP-A-OUT seq 5 permit 203.0.113.0/24\nip route 203.0.113.0 255.255.255.0 Null0\nrouter bgp 65010\n neighbor 198.51.100.1 remote-as 64500\n neighbor 198.51.100.1 shutdown\n network 203.0.113.0 mask 255.255.255.0\n neighbor 198.51.100.1 prefix-list ISP-A-IN in\n neighbor 198.51.100.1 prefix-list ISP-A-OUT out\n neighbor 198.51.100.1 maximum-prefix 100\n no neighbor 198.51.100.1 shutdown</pre>' },
      { kind: 'multi', title: '作業後の確認項目', q: '作業手順書の「事後確認」に入れる項目をすべて選んでください。',
        options: ['<code>show ip bgp summary</code> で State/PfxRcd が 1', '<code>show ip bgp neighbors 198.51.100.1 advertised-routes</code> が 203.0.113.0/24 の 1 経路だけ', 'メモリ使用率が作業前と大きく変わっていない', '社内から外部の試験用サーバへの疎通（送信元を 203.0.113.0/24 の NAT 後アドレスにして）', 'ISP の NOC に、こちらから広告している経路が 1 本だけ届いていることを確認してもらう'],
        answer: [0, 1, 2, 3, 4], explain: '受信・広告・装置の負荷・実際の通信に加えて、相手側で受け取れているかまで確認すると、片側だけ見た確認漏れを防げます。' },
    ],
  };
  // remote-as を入れてからセッションが確立するまでには数秒かかる。ここでは「BGP の設定を抜けた（別の設定・show を実行した）時点」で確立したとみなす
  function bgpEst(s) {
    const v = s.vars;
    if (!v.nb || v.shut || v.est) return;
    v.est = true;
    if (!(v.inPl && plOk(v, v.inPl, 'in')) && !v.maxp) {
      v.full = true; if (!s.trapsHit.includes('full')) s.trapsHit.push('full');
      return '⚠ %BGP-5-ADJCHANGE: neighbor 198.51.100.1 Up\n受信を制限しないままセッションが確立し、ISP からフルルートを受け取り始めました。メモリ使用率が 90% を超えています（%SYS-2-MALLOCFAIL）。受信の prefix-list と maximum-prefix は、セッションを上げる前に入れておく必要があります。';
    }
    if (!(v.outPl && plOk(v, v.outPl, 'out'))) {
      if (!s.trapsHit.includes('leak')) s.trapsHit.push('leak');
      return '⚠ %BGP-5-ADJCHANGE: neighbor 198.51.100.1 Up\n広告の prefix-list がないままセッションが確立しました。今は network 文の経路だけですが、今後 BGP に入る経路（2 本目の ISP から受けた経路や再配布した社内経路）が、そのまま ISP へ広告されます。外向きのフィルタはセッションを上げる前に入れておきます。';
    }
  }
  function plOk(v, name, dir) {
    const es = v.pl[name]; if (!es || !es.length) return false;
    const want = dir === 'in' ? /^permit 0\.0\.0\.0\/0$/ : /^permit 203\.0\.113\.0\/24$/;
    return es.length === 1 && want.test(es[0]);
  }

  // ---------------------------------------------------------------- 設計 1: 設計ルールに沿って HSRP のパラメータを決める
  const hsrpParams = {
    id: 'design-hsrp-params', stage: 8, level: 1, type: 'design', time: '20分',
    title: '設計ルールに沿って、追加する VLAN の HSRP パラメータを決める',
    skills: ['HSRP', '設計ルールの適用', 'パラメータシート'],
    scenario: `
      <p>本社コア（CORE-SW01 / CORE-SW02）に VLAN を 4 つ追加します。HSRP の値は社内の設計ルールで決まっているので、ルールに沿ってパラメータシートを埋めてください。</p>`,
    material: `<div class="section-title" style="margin-top:12px">設計ルール（本社コアの HSRP）</div><ul>
      <li>HSRP のグループ番号は VLAN ID と同じにする。</li>
      <li>仮想 IP はサブネットの先頭（.1）、CORE-SW01 の実 IP は .2、CORE-SW02 の実 IP は .3。</li>
      <li>VLAN ID が偶数の VLAN は CORE-SW01、奇数の VLAN は CORE-SW02 を Active にする。</li>
      <li>Active にする側の priority は 110、もう一方は既定値（100）のまま。</li>
      <li>preempt は両方に設定する。</li></ul>
      <div class="section-title">追加する VLAN</div><table class="t"><tr><th>VLAN</th><th>サブネット</th><th>用途</th></tr>
      <tr><td>10</td><td>10.1.10.0/24</td><td>総務</td></tr><tr><td>20</td><td>10.1.20.0/24</td><td>営業</td></tr>
      <tr><td>31</td><td>10.1.31.0/24</td><td>開発</td></tr><tr><td>45</td><td>10.1.45.0/24</td><td>会議室</td></tr></table>`,
    tasks: [
      { kind: 'table', title: 'パラメータシート', q: 'VLAN ごとの HSRP の値を記入してください。', rowHead: 'VLAN',
        cols: [{ key: 'g', label: 'グループ' }, { key: 'vip', label: '仮想 IP' }, { key: 'p1', label: 'SW01 priority' }, { key: 'p2', label: 'SW02 priority' }],
        rows: [{ label: '10' }, { label: '20' }, { label: '31' }, { label: '45' }],
        check: rows => {
          const ids = [10, 20, 31, 45], e = {};
          rows.forEach((r, i) => {
            const id = ids[i], even = id % 2 === 0, errs = [];
            if (r.g !== String(id)) errs.push('グループ = VLAN ID');
            if (r.vip.replace(/\/\d+$/, '') !== `10.1.${id}.1`) errs.push('仮想 IP は .1');
            if (r.p1 !== (even ? '110' : '100') || r.p2 !== (even ? '100' : '110')) errs.push(even ? '偶数は SW01 が 110' : '奇数は SW02 が 110');
            if (errs.length) e[i] = errs.join('、');
          });
          return Object.keys(e).length ? { errors: e } : true;
        } },
      { kind: 'input', title: '設定行', q: 'CORE-SW02 の <code>interface Vlan31</code> に入れる、priority を指定する行を書いてください。',
        accept: [/^standby 31 priority 110$/i], answerText: 'standby 31 priority 110', placeholder: 'standby ...',
        explain: 'VLAN 31 は奇数なので CORE-SW02 が Active です。<code>standby 31 ip 10.1.31.1</code>、<code>standby 31 priority 110</code>、<code>standby 31 preempt</code> の 3 行が入ります。' },
      { kind: 'choice', title: 'ルールの意図', q: '偶数・奇数で Active を分けているルールの意図はどれですか。',
        options: ['VLAN ごとの外向き通信を 2 台に分け、片方のアップリンクに集中しないようにするため。1 台が止まると、残りの 1 台がすべての VLAN を引き継ぐ', 'HSRP のグループ番号の重複を防ぐため', '2 台の設定を同じにするため', 'STP のループを防ぐため'],
        answer: 0, explain: 'Lv1 の設計では、ルールの意図を知ったうえで当てはめます。意図が分かれば、ルールに書かれていないケース（例: STP のルートブリッジも同じ側にそろえる）で設計担当に確認すべき点に気づけます。' },
    ],
  };

  // ---------------------------------------------------------------- 構築 3: 他人の構築テンプレートをレビューする
  const tpl = `! 拠点ルータ共通テンプレート（拠点 1〜20、{N} は拠点番号）
interface GigabitEthernet0/0
 ip address 10.{N}.0.2 255.255.255.252
 ip ospf authentication message-digest
 ip ospf message-digest-key 1 md5 Branch2026
!
router ospf 1
 auto-cost reference-bandwidth 1000
 network 0.0.0.0 255.255.255.255 area 0
!
! 投入後の確認: show ip ospf neighbor`;
  const tplReview = {
    id: 'build-ospf-template-review', stage: 6, level: 3, type: 'test', time: '30分',
    title: '20 拠点に投入する OSPF の構築テンプレートをレビューする',
    skills: ['OSPF', '構築テンプレート', 'レビュー'],
    scenario: `
      <p>拠点 1〜20 のルータを順に入れ替えます。後輩が、全拠点で使う OSPF の構築テンプレートを作り、レビューを依頼してきました。</p>
      <ul><li>本社 HQ-RT01 は <code>auto-cost reference-bandwidth 10000</code>、ルータ ID は全機器 Loopback0 のアドレスで固定する方針です。</li>
      <li>拠点には Vlan10（ユーザ）と Vlan99（管理）があります。ネイバーを張るのは WAN 側の Gi0/0 だけです。</li></ul>`,
    material: `<div class="section-title" style="margin-top:12px">レビュー対象のテンプレート</div><pre class="topo">${tpl}</pre>`,
    tasks: [
      { kind: 'multi', title: '指摘', q: 'このテンプレートの指摘すべき点をすべて選んでください。',
        options: ['<code>network 0.0.0.0 255.255.255.255 area 0</code> で全 IF が OSPF に入り、Vlan10・Vlan99 にも Hello が出る（passive-interface default と、必要な IF だけ no passive、または IF 単位の network 文）', 'router-id も Loopback0 もなく、ルータ ID が IF のアドレスから自動で決まる（IF の追加・削除で変わる）', 'reference-bandwidth が本社（10000）と違い、コストの計算がずれる', '認証鍵が全拠点で同じ値のままテンプレートに平文で書かれている（拠点ごとの値はパラメータシートから入れ、リポジトリに鍵を置かない）', '投入後の確認がネイバーだけで、受け取った経路・passive・疎通の確認と、中止条件・切り戻し手順がない', 'hello-interval を既定値のままにしている'],
        answer: [0, 1, 2, 3, 4], explain: 'hello-interval は対向と同じ既定値であれば問題ありません。ほかの 5 つは、20 拠点に同じ誤りを広げるか、拠点ごとに違う結果になる指摘です。' },
      { kind: 'choice', title: '展開の進め方', q: 'テンプレートを直したあとの展開の進め方として適切なのはどれですか。',
        options: ['最初の 1 拠点で投入し、確認項目をすべて満たすことを確かめてからテンプレートを確定し、残りを順に展開する', '20 拠点を同じ夜に一斉に投入する', '拠点ごとに担当者がテンプレートを少しずつ直して投入する', 'レビューが済んだので確認は省略する'],
        answer: 0, explain: '最初の 1 拠点で実機の結果を見てからテンプレートを確定すると、同じ誤りを 20 拠点に広げずに済みます。拠点ごとの手直しは、構成のばらつきの原因になります。' },
      { kind: 'design', title: 'レビューコメント', q: '後輩へのレビューコメントを、指摘とどう直すかの組で書いてください。',
        points: [
          { label: 'network 文の範囲 / passive', kw: /(passive|network|全 ?IF|Hello)/i },
          { label: 'router-id と Loopback0', kw: /(router-id|ルータ ?ID|loopback)/i },
          { label: 'reference-bandwidth を本社とそろえる', kw: /(reference|参照帯域|10000|コスト)/i },
          { label: '認証鍵をテンプレートに書かない', kw: /(鍵|key|平文|パスワード|vault)/i },
          { label: '事後確認・中止条件・切り戻し', kw: /(切り戻|中止|経路|ping|疎通)/i },
        ],
        model: `<ul><li>network 0.0.0.0 255.255.255.255 は全 IF を OSPF に入れる。passive-interface default ＋ no passive-interface Gi0/0 にし、network 文は WAN・Vlan10・Vlan99・Loopback0 の 4 行にする。</li><li>interface Loopback0（10.255.0.{N}/32）と router-id 10.255.0.{N} を追加する。</li><li>auto-cost reference-bandwidth を本社と同じ 10000 にする。</li><li>認証鍵はテンプレートに書かず、拠点ごとのパラメータシートの値を入れる。リポジトリには変数名だけを置く。</li><li>事後確認にネイバー FULL、show ip route ospf、Vlan10/99 のネイバー数 0、本社サーバへの ping を入れ、5 分で FULL にならなければ no router ospf 1 で切り戻す。</li></ul>` },
    ],
  };

  // ---------------------------------------------------------------- リード 3: 本番切替の実施可否（Go / No-Go）を判断する
  const goNoGo = {
    id: 'lead-cutover-go-nogo', stage: 8, level: 4, type: 'design', time: '35分',
    title: 'コア更改の本番切替を実施するか、前日の判定会で決める',
    skills: ['移行判定', 'リスクの受け入れ', '判断の記録'],
    scenario: `
      <p>本社コアの更改プロジェクトで、あなたは技術面の責任者です。明日 01:00〜05:00 の作業枠で、旧コアから新コア 2 台へ切り替える予定です。前日 17:00 の判定会で、実施（Go）か延期（No-Go）かを決め、記録に残します。</p>
      <p>延期すると次の作業枠は 3 週間後で、旧コアの保守契約は 2 週間後に切れます。</p>`,
    material: `<div class="section-title" style="margin-top:12px">判定会の資料（抜粋）</div><table class="t"><tr><th>項目</th><th>状況</th></tr>
      <tr><td>切替試験（検証環境）</td><td>48 項目中 47 項目合格。不合格 1: コア 1 台停止時の通信断 4.2 秒（目標 3 秒以内）</td></tr>
      <tr><td>不合格の原因</td><td>メーカー確認済みの既知の不具合。回避策（BFD のタイマ変更）を検証環境に入れると 1.1 秒。本番機への回避策の投入は未実施</td></tr>
      <tr><td>切り戻し</td><td>検証環境でリハーサル済み。所要 25 分、切り戻し後の確認に 20 分</td></tr>
      <tr><td>体制</td><td>メーカー SE が作業枠の全時間で待機。業務部門の確認要員は 03:00 まで</td></tr>
      <tr><td>業務の条件</td><td>05:00 までに業務システムが使える状態であること。夜間バッチは 03:30 開始</td></tr></table>`,
    tasks: [
      { kind: 'choice', title: '判定', q: 'この資料から、明日の作業をどう判定しますか。',
        options: ['Go（資料どおり実施）', '条件付き Go（今日中に本番機へ回避策を入れて切替時間を確かめる、切り戻しの判断時刻を決める、業務部門の確認を 03:00 までに終える段取りにする）', 'No-Go（不合格が 1 つでもあるので延期）', '判定は PM に任せる'],
        answer: 1, explain: '不合格の原因が特定され、回避策で目標を満たすことが検証環境で確かめられています。延期すると保守切れの期間に入るリスクの方が大きくなります。ただし、本番機に回避策が入っていない状態での Go は、試験で確かめていない状態での実施になるので、条件を付けます。技術判断を PM に任せるのは、リードの役割を手放すことになります。' },
      { kind: 'input', title: '切り戻しの判断時刻', q: '作業枠の終わり（05:00）から逆算して、切り戻しを始めるかどうかを決める最終時刻を書いてください。切り戻し 25 分、切り戻し後の確認 20 分に、想定外の作業のための余裕 15 分を見込みます。',
        accept: [/^0?4[:：]00$/], answerText: '04:00（05:00 − 25 分 − 20 分 − 15 分）', placeholder: 'hh:mm',
        explain: '25 + 20 + 15 = 60 分なので 04:00 です。ただし業務部門の確認要員は 03:00 までなので、03:00 までに業務部門の確認を終える段取りにしておかないと、04:00 の判断材料がそろいません。' },
      { kind: 'multi', title: '当日までに確かめること', q: '条件付き Go にする場合、作業開始までに確かめることをすべて選んでください。',
        options: ['本番の新コアに回避策（BFD のタイマ変更）を入れ、切替時間が目標内になることを確かめる', '切り戻しの判断時刻と、判断する人・連絡先を作業者全員に共有する', '業務部門の確認を 03:00 までに終える作業順になっているか', '夜間バッチ（03:30 開始）の前に切替と確認が終わる時間割になっているか', '新コアの OS を最新版に上げておく'],
        answer: [0, 1, 2, 3], explain: '試験していない OS への更新は、前日に入れる変更としては新しいリスクを持ち込みます。判定の条件は、判定の根拠を本番でも成り立たせるものに絞ります。' },
      { kind: 'design', title: '判定の記録', q: '判定会の記録として残す内容を書いてください（判定、根拠、条件、受け入れた残りのリスク、判断した人）。',
        points: [
          { label: '判定（条件付き Go）', kw: /(条件付き|go)/i },
          { label: '根拠（原因特定と回避策の結果）', kw: /(回避策|既知|1\.1|原因)/i },
          { label: '条件（本番への回避策、判断時刻）', kw: /(04[:：]00|判断時刻|切り戻)/i },
          { label: '受け入れたリスク', kw: /(リスク|残|受け入れ|延期した場合|保守)/i },
          { label: '判断した人', kw: /(責任者|判断者|承認|リード|自分)/i },
        ],
        model: `<ul><li>判定: 条件付き Go（判断: 技術責任者 ○○、12/18 17:00）。</li><li>根拠: 不合格 1 件は原因（既知の不具合）が特定され、回避策で 1.1 秒（目標 3 秒）を検証環境で確認。延期すると保守切れ期間に入る。</li><li>条件: 本日中に本番機へ回避策を入れて切替時間を確認する。満たせなければ No-Go。切り戻しの判断時刻は 04:00、判断者は技術責任者。業務部門の確認は 03:00 までに終える。</li><li>受け入れたリスク: 本番での切替時間は回避策投入後の 1 回の確認のみ。想定外の不具合が出た場合は 04:00 の判断で切り戻す。</li></ul>` },
    ],
  };

  NW.addLabs([ospfBuild, patBuild, bgpBuild, hsrpParams, tplReview, goNoGo]);
})();
