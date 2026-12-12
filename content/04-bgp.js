(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- iBGP update-source
  const sum = (state, pfx) => `BGP router identifier 1.1.1.1, local AS number 65001
BGP table version is ${state === 'Estab' ? 58 : 1}, main routing table version ${state === 'Estab' ? 58 : 1}

Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
2.2.2.2         4        65001       ${state === 'Estab' ? '  12      14       58    0    0 00:00:21' : '   0       0        1    0    0 never   '} ${state === 'Estab' ? pfx : 'Active'}
203.0.113.1     4        64500   48211   21033       58    0    0 3w2d           1`;
  const ibgp = {
    id: 'bgp-ibgp-update-source', stage: 4, level: 3, type: 'trouble', time: '25分',
    title: 'エッジルータ2台の iBGP が Active のまま上がらない',
    skills: ['iBGP', 'update-source', 'ループバックピアリング'],
    scenario: `
      <p>インターネット接続を冗長化するため、EDGE-RT02 を追加し EDGE-RT01 と iBGP を張る作業中です。
      設計ではリンク障害に強いよう<b>ループバック同士で iBGP</b> を張ります（ループバック間の到達性は OSPF で確保済み）。</p>
      <p>EDGE-RT02 は設定済み。EDGE-RT01 に設定を追加しましたが、ピアが <b>Active</b> のままです。</p>`,
    topology: `
   ISP-A (AS64500)               ISP-B (AS64510)
      │ 203.0.113.1                  │ 198.51.100.1
  [EDGE-RT01] Lo0 1.1.1.1 ═══ 10.0.12.0/30 ═══ Lo0 2.2.2.2 [EDGE-RT02]
          AS65001             (OSPF でLo0 到達性あり)`,
    cli: {
      devices: {
        'EDGE-RT01': {
          suggest: ['show ip bgp summary', 'show running-config | section router bgp', 'show ip route 2.2.2.2', 'ping 2.2.2.2 source Loopback0', 'show tcp brief', 'show ip bgp neighbors 2.2.2.2 | include state|Local host'],
          outputs: {
            'show ip bgp summary': a => sum(a.has('us') ? 'Estab' : 'Active', 1),
            'show running-config | section router bgp': a => `router bgp 65001
 bgp router-id 1.1.1.1
 bgp log-neighbor-changes
 neighbor 2.2.2.2 remote-as 65001${a.has('us') ? '\n neighbor 2.2.2.2 update-source Loopback0' : ''}
 neighbor 2.2.2.2 next-hop-self
 neighbor 203.0.113.1 remote-as 64500
 neighbor 203.0.113.1 route-map ISP-A-IN in`,
            'show ip route 2.2.2.2': `Routing entry for 2.2.2.2/32
  Known via "ospf 1", distance 110, metric 2, type intra area
  * 10.0.12.2, from 2.2.2.2, via GigabitEthernet0/3`,
            'ping 2.2.2.2 source Loopback0': `Sending 5, 100-byte ICMP Echos to 2.2.2.2, timeout is 2 seconds:
Packet sent with a source address of 1.1.1.1
!!!!!
Success rate is 100 percent (5/5), round-trip min/avg/max = 1/1/2 ms`,
            'show tcp brief': a => a.has('us') ? `TCB       Local Address               Foreign Address             (state)
7F1A2C10  1.1.1.1.179                 2.2.2.2.51233               ESTAB
7F1A2B08  203.0.113.2.179             203.0.113.1.41022           ESTAB` : `TCB       Local Address               Foreign Address             (state)
7F1A2B08  203.0.113.2.179             203.0.113.1.41022           ESTAB`,
            'show ip bgp neighbors 2.2.2.2 | include state|Local host': a => a.has('us') ? `  BGP state = Established, up for 00:00:21
Local host: 1.1.1.1, Local port: 179` : `  BGP state = Active
  （接続試行の送信元: 10.0.12.1 → 2.2.2.2:179。対向から RST）`,
            'show logging | include BGP': `*Dec 11 15:02:12: %BGP-3-NOTIFICATION: sent to neighbor 2.2.2.2 active 6/5 (Connection Rejected) 0 bytes
*Dec 11 15:02:42: %BGP-3-NOTIFICATION: received from neighbor 2.2.2.2 passive 6/5 (Connection Rejected) 0 bytes`,
          },
        },
        'EDGE-RT02': {
          suggest: ['show ip bgp summary', 'show running-config | section router bgp', 'debug ip bgp'],
          outputs: {
            'show ip bgp summary': a => `BGP router identifier 2.2.2.2, local AS number 65001
Neighbor        V           AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd
1.1.1.1         4        65001       ${a.has('us') ? '  14      12       60    0    0 00:00:21        1' : '   0       0        1    0    0 never    Active'}
198.51.100.1    4        64510   31022   12011       60    0    0 2w0d           1`,
            'show running-config | section router bgp': `router bgp 65001
 bgp router-id 2.2.2.2
 bgp log-neighbor-changes
 neighbor 1.1.1.1 remote-as 65001
 neighbor 1.1.1.1 update-source Loopback0
 neighbor 1.1.1.1 next-hop-self
 neighbor 198.51.100.1 remote-as 64510`,
            'debug ip bgp': a => a.has('us') ? 'BGP debugging is on\n（ピアは確立済み）' : `BGP debugging is on
*Dec 11 15:03:12: BGP: 1.1.1.1 passive open to 2.2.2.2
*Dec 11 15:03:12: BGP: Fetched peer 1.1.1.1 from tcb
*Dec 11 15:03:12: %BGP-3-NOTIFICATION: ... Connection Rejected
*Dec 11 15:03:12: BGP: 10.0.12.1 open failed: Connection refused by remote host / unknown peer 10.0.12.1`,
          },
        },
      },
      fixes: [{ id: 'us', device: 'EDGE-RT01', any: [P('router bgp 65001 / neighbor 2.2.2.2 update-source lo0')] }],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'EDGE-RT01 と EDGE-RT02 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'EDGE-RT01',
        where: [/update-source|送信元|ループバック|loopback/i],
        answerText: 'EDGE-RT01 が update-source を指定していないため、物理 IF のアドレス (10.0.12.1) を送信元に TCP 接続し、EDGE-RT02 は「1.1.1.1 以外からの接続」として拒否している',
        hint: '両ルータの <code>show running-config | section router bgp</code> を比べ、EDGE-RT02 の <code>debug ip bgp</code> を見てみましょう。',
        explain: 'BGP は neighbor に指定したアドレスからの TCP 接続しか受け付けません。ループバックでピアを張る場合は<b>両側で</b> <code>update-source Loopback0</code> が必要です（eBGP でループバックを使うなら <code>ebgp-multihop</code> も）。' },
      { kind: 'fix', title: '修正と確認', q: 'EDGE-RT01 を修正し、<code>show ip bgp summary</code> でピア確立を確認してください。',
        fixes: ['us'], verify: { device: 'EDGE-RT01', cmd: /^show ip bgp summary$/, label: 'EDGE-RT01 で <code>show ip bgp summary</code>' },
        explain: 'State/PfxRcd 列に<b>数字（受信経路数）</b>が出れば Established です。Active / Idle は文字通りの意味ではなく「確立していない」の意味です。' },
      { kind: 'choice', title: '設計理解', q: 'iBGP をループバック同士で張る主なメリットは？',
        options: ['設定行数が減る', '物理リンクが複数ある場合、1 本が切れても IGP で迂回できるのでピアが落ちない', 'eBGP より AD が小さくなる', 'ルートリフレクタが不要になる'],
        answer: 1, explain: 'ループバックは常に up。IGP で到達性があればどの物理経路でも TCP セッションが維持されます。そのため「IGP でループバックを広告する」ことが前提条件です。' },
    ],
    debrief: `<h3>BGP ピアが上がらない時の確認順</h3><ol><li>neighbor のアドレスへ<b>送信元を合わせて</b> ping できるか（<code>ping x source Lo0</code>）</li><li>AS 番号・neighbor アドレスが両側で整合しているか</li><li>update-source / ebgp-multihop / TTL</li><li>TCP 179 が途中の ACL/FW で遮断されていないか</li><li>認証 (MD5) の一致</li></ol>`,
  };

  // ---------------------------------------------------------------- next-hop-self
  const nhs = {
    id: 'bgp-next-hop-self', stage: 4, level: 3, type: 'trouble', time: '25分',
    title: 'BGP で経路は受け取っているのに、コアから外部に出られない',
    skills: ['iBGP', 'ネクストホップ', 'next-hop-self', 'ソフトリセット'],
    scenario: `
      <p>データセンタの CORE-RT01 は、EDGE-RT01 から iBGP でパートナー企業の経路 <code>192.0.2.0/24</code> を受け取る設計です（EDGE-RT01 とパートナーは eBGP）。
      開通試験で、CORE-RT01 配下のサーバからパートナーのシステムに到達できません。CORE-RT01 で <code>show ip bgp</code> を見ると経路は届いています。</p>`,
    topology: `
  [Partner AS64999] 172.31.0.1
        │ eBGP   (172.31.0.0/30 は IGP に載せていない)
  [EDGE-RT01] AS65001  Lo0 1.1.1.1   10.0.0.1
        │ iBGP (物理 IF 10.0.0.0/30)
  [CORE-RT01] AS65001  10.0.0.2 ── サーバ群`,
    cli: {
      devices: {
        'CORE-RT01': {
          suggest: ['show ip bgp', 'show ip bgp 192.0.2.0', 'show ip route 192.0.2.0', 'show ip route 172.31.0.1'],
          outputs: {
            'show ip bgp': a => a.has('refresh') ? `BGP table version is 12, local router ID is 10.255.255.2
Status codes: s suppressed, d damped, h history, * valid, > best, i - internal
     Network          Next Hop            Metric LocPrf Weight Path
 *>i 192.0.2.0        10.0.0.1                 0    100      0 64999 i` : `BGP table version is 9, local router ID is 10.255.255.2
Status codes: s suppressed, d damped, h history, * valid, > best, i - internal
     Network          Next Hop            Metric LocPrf Weight Path
 * i 192.0.2.0        172.31.0.1               0    100      0 64999 i`,
            'show ip bgp 192.0.2.0': a => a.has('refresh') ? `BGP routing table entry for 192.0.2.0/24, version 12
Paths: (1 available, best #1, table default)
  64999
    10.0.0.1 from 10.0.0.1 (1.1.1.1)
      Origin IGP, metric 0, localpref 100, valid, internal, best` : `BGP routing table entry for 192.0.2.0/24, version 9
Paths: (1 available, no best path)
  64999
    172.31.0.1 (inaccessible) from 10.0.0.1 (1.1.1.1)
      Origin IGP, metric 0, localpref 100, valid, internal`,
            'show ip route 192.0.2.0': a => a.has('refresh') ? `Routing entry for 192.0.2.0/24
  Known via "bgp 65001", distance 200, metric 0
  * 10.0.0.1, from 10.0.0.1` : '% Network not in table',
            'show ip route 172.31.0.1': '% Network not in table',
          },
        },
        'EDGE-RT01': {
          suggest: ['show running-config | section router bgp', 'show ip bgp neighbors 10.0.0.2 advertised-routes', 'clear ip bgp 10.0.0.2 soft out'],
          outputs: {
            'show running-config | section router bgp': a => `router bgp 65001
 bgp router-id 1.1.1.1
 neighbor 10.0.0.2 remote-as 65001${a.has('nhs') ? '\n neighbor 10.0.0.2 next-hop-self' : ''}
 neighbor 172.31.0.1 remote-as 64999
 neighbor 172.31.0.1 prefix-list PARTNER-IN in`,
            'show ip bgp neighbors 10.0.0.2 advertised-routes': a => `     Network          Next Hop            Metric LocPrf Weight Path
 *>  192.0.2.0        172.31.0.1               0             0 64999 i

Total number of prefixes 1
${a.has('nhs') && !a.has('refresh') ? '（※ 設定変更は、ルートの再送（ソフトリセット）が行われるまで相手に反映されません）' : ''}`,
            'clear ip bgp 10.0.0.2 soft out': '',
            'clear ip bgp * soft': '',
            'clear ip bgp 10.0.0.2': (a, s) => { if (!s.trapsHit.includes('hard')) s.trapsHit.push('hard'); return '%BGP-5-ADJCHANGE: neighbor 10.0.0.2 Down User reset\n%BGP-5-ADJCHANGE: neighbor 10.0.0.2 Up\n⚠ ハードリセットでピアが切断され、全経路が一時的に消えました（本番では通信断）'; },
          },
        },
      },
      fixes: [
        { id: 'nhs', device: 'EDGE-RT01', any: [P('router bgp 65001 / neighbor 10.0.0.2 next-hop-self')] },
        { id: 'refresh', test: s => s.applied.has('nhs') && s.log.some(l => l.dev === 'EDGE-RT01' && l.t >= s.fixAt.nhs && /^clear ip bgp (10\.0\.0\.2|\*)( soft( out)?)?$/.test(l.line)) },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: 'CORE-RT01 と EDGE-RT01 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: ['EDGE-RT01', 'CORE-RT01'],
        where: [/next-hop|ネクストホップ|172\.31\.0\.1/i],
        answerText: 'iBGP ではネクストホップが書き換わらないため、ネクストホップ 172.31.0.1 が CORE-RT01 から到達不能（inaccessible）',
        explain: 'eBGP で学んだ経路を iBGP ピアに渡すとき、既定では<b>ネクストホップは eBGP ピアのアドレスのまま</b>です。CORE-RT01 はそのアドレスへの経路を持たないため、経路は使えません。' },
      { kind: 'fix', title: '修正と反映', q: 'EDGE-RT01 で修正し、<b>セッションを切らずに</b>反映させて、CORE-RT01 で経路がインストールされたことを確認してください。',
        fixes: ['nhs', 'refresh'], verify: { device: 'CORE-RT01', cmd: /^show ip (bgp|bgp 192\.0\.2\.0|route 192\.0\.2\.0)$/, label: 'CORE-RT01 で <code>show ip bgp</code> / <code>show ip route 192.0.2.0</code>' }, noTrap: ['hard'],
        failMsg: 'まだ CORE-RT01 に反映されていません。BGP のポリシー変更は、設定しただけでは既に送った経路に反映されません。',
        explain: '<pre>router bgp 65001\n neighbor 10.0.0.2 next-hop-self\nend\nclear ip bgp 10.0.0.2 soft out</pre><code>soft</code> を付けないハードリセットはピアを落とすため、本番では原則避けます。' },
      { kind: 'choice', title: '別解の評価', q: '「next-hop-self ではなく、172.31.0.0/30 を OSPF に載せる」案の評価として適切なものは？',
        options: ['同等で問題ない。どちらでもよい', '動作はするが、外部接続セグメントを IGP に載せると外部の変化が IGP に波及し、拠点ごとに同様の対応が必要になる。エッジで next-hop-self が一般的', 'OSPF では /30 は広告できないので不可', 'BGP の経路が OSPF に再配布されるので危険'],
        answer: 1, explain: 'どちらも実務で見かけますが、エッジで next-hop-self をかけ、内部はループバック/内部アドレスだけで完結させるのが一般的で影響範囲が小さい設計です。' },
    ],
    debrief: `<h3>ポイント</h3><ul><li>iBGP: ネクストホップ不変、AS パス不変、iBGP で学んだ経路は他の iBGP へ再広告しない（スプリットホライズン → フルメッシュ or RR）。</li><li>「BGP テーブルにはあるのにルーティングテーブルにない」→ まず next hop の到達性と best (>) を確認。</li><li>ポリシー変更後は <code>clear ip bgp ... soft in/out</code>。</li></ul>`,
  };

  // ---------------------------------------------------------------- multihoming design
  const mh = {
    id: 'bgp-multihoming-design', stage: 4, level: 4, type: 'design', time: '30分',
    title: '2 ISP マルチホーミングのポリシー設計',
    skills: ['BGP ポリシー', 'Local Preference', 'AS-PATH プリペンド', 'トランジット防止'],
    scenario: `
      <p>自社 (AS65010) は自社 PI アドレス <code>198.51.100.0/24</code> を持ち、ISP-A (AS64500) と ISP-B (AS64510) に 1 本ずつ接続します。要件は以下です。</p>
      <ul><li>平常時、<b>送信（自社→インターネット）</b>はすべて ISP-A を使う（ISP-B は従量課金のため）</li>
      <li>平常時、<b>受信（インターネット→自社）</b>もできるだけ ISP-A 経由にしたい</li>
      <li>どちらかの ISP が障害の場合は、もう一方で全通信を継続する</li>
      <li>自社が ISP-A と ISP-B の間の<b>トランジット AS にならない</b>こと</li></ul>
      <p>両 ISP からはフルルートを受信します。エッジルータは 1 台 (EDGE-RT01) とします。</p>`,
    tasks: [
      { kind: 'choice', title: '送信方向の制御', q: '送信方向（自社→インターネット）を ISP-A 優先にするために使う属性は？',
        options: ['MED', 'AS-PATH プリペンド', 'Local Preference（ISP-A から受信した経路に高い値を設定）', 'Origin'],
        answer: 2, explain: '自 AS 内の出口選択は <b>Local Preference</b>（高い方が優先）。1 台構成なら Weight でも可能ですが、将来 2 台構成にしても使える LP を使うのが一般的です。' },
      { kind: 'choice', title: '受信方向の制御', q: '受信方向を ISP-A 寄りにするための一般的な手法は？',
        options: ['ISP-B から受信する経路の Local Preference を下げる', 'ISP-B へ広告する自社経路に AS-PATH プリペンド（自 AS を複数回付加）する', 'ISP-A へ広告する経路の MED を大きくする', 'ISP-B に自社経路を広告しない'],
        answer: 1, explain: '受信方向は他 AS の判断なので、こちらからは「影響を与える」しかできません。AS-PATH を長く見せるプリペンドが一般的。ISP-B に広告しないと ISP-A 障害時に受信できなくなります。（ISP によっては BGP コミュニティで LP を下げさせる方法も提供されています）' },
      { kind: 'input', title: 'route-map の設定', q: 'ISP-B 向けの route-map で、自社 AS を<b>3 回追加</b>する set 文を書いてください。',
        accept: [/^set as-path prepend 65010 65010 65010$/i], answerText: 'set as-path prepend 65010 65010 65010',
        explain: '<b>自社の AS 番号</b>をプリペンドします（他社の AS を入れると、その AS がループ検知で経路を破棄します）。回数は 2〜3 回が一般的で、多すぎても効果は頭打ちです。' },
      { kind: 'input', title: 'トランジット防止', q: '両 ISP への広告を自社経路のみに限定する prefix-list を1行で書いてください（名前は OWN、seq 10）。',
        accept: [/^ip prefix-list own seq 10 permit 198\.51\.100\.0\/24$/i], answerText: 'ip prefix-list OWN seq 10 permit 198.51.100.0/24',
        explain: '<pre>ip prefix-list OWN seq 10 permit 198.51.100.0/24\n!\nrouter bgp 65010\n neighbor &lt;ISP-A&gt; prefix-list OWN out\n neighbor &lt;ISP-B&gt; route-map ISP-B-OUT out   ! match OWN + prepend</pre>アウトバウンドフィルタが無いと、ISP-A から学んだフルルートを ISP-B に流し、自社がトランジットになる重大事故につながります（ルートリーク）。' },
      { kind: 'multi', title: '試験項目', q: '導入試験で確認すべきものをすべて選んでください。',
        options: ['各 ISP に広告している経路が 198.51.100.0/24 のみであること（advertised-routes）', '外部の Looking Glass 等で、自社経路の AS-PATH に ISP-B 経由がプリペンドされて見えること', 'ISP-A セッション断時に、送受信とも ISP-B へ切り替わること（断時間計測）', 'ISP-A 復旧時に送信方向が ISP-A へ戻ること', '受信方向のトラフィックが 100% ISP-A になること'],
        answer: [0, 1, 2, 3], explain: '受信方向はプリペンドしても他 AS のポリシー（LP 設定など）次第で ISP-B 経由が残ることがあり、<b>100% は保証できません</b>。期待値は「大部分が ISP-A」とし、実測（NetFlow 等）で確認します。' },
    ],
    debrief: `<h3>BGP ベストパス選択（Cisco 抜粋）</h3><ol><li>Weight（大）※Cisco 独自・ローカル</li><li>Local Preference（大）</li><li>自身が生成した経路</li><li>AS-PATH（短）</li><li>Origin（IGP &lt; EGP &lt; ?）</li><li>MED（小）</li><li>eBGP &gt; iBGP</li><li>ネクストホップへの IGP メトリック（小）</li><li>… Router ID（小）</li></ol><p>「送信方向は自分で決められる（LP）、受信方向は相手に影響を与えるだけ（AS-PATH, MED, コミュニティ）」が最重要ポイントです。</p>`,
  };

  NW.addLabs([ibgp, nhs, mh]);
})();
