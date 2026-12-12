(function () {
  const P = CLI.pat;

  // ---------------------------------------------------------------- HSRP track
  function trackOk(s) {
    const L = s.log.filter(l => l.dev === 'CORE-SW01' && l.mode === 'config').map(l => (l.ctx ? l.ctx + ' / ' : '') + l.line);
    const objs = L.map(l => l.match(/^track (\d+) int\S* gi1\/0\/48 line-protocol$/)).filter(Boolean).map(m => m[1]);
    for (const l of L) {
      let m = l.match(/^int\S* vlan10 \/ st\S* 10 tr\S* (\d+) dec\S* (\d+)$/);
      if (m && objs.includes(m[1]) && +m[2] > 10) return true;
      m = l.match(/^int\S* vlan10 \/ st\S* 10 tr\S* gi1\/0\/48 (\d+)$/);
      if (m && +m[1] > 10) return true;
    }
    return false;
  }
  function standby(dev, a) {
    const t = a.has('track'), p = a.has('preempt');
    const c1prio = t ? 90 : 110;
    const c2active = t && p;
    if (dev === 'CORE-SW01') return `                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   ${c1prio} P ${c2active ? 'Standby  10.1.10.3        local          ' : 'Active   local           10.1.10.3      '} 10.1.10.1`;
    return `                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl10        10   100 ${p ? 'P' : ' '} ${c2active ? 'Active   local           10.1.10.2      ' : 'Standby  10.1.10.2        local          '} 10.1.10.1`;
  }
  const hsrp = {
    id: 'hsrp-track-failover', stage: 6, level: 3, type: 'trouble', time: '30分',
    title: '冗長試験でアップリンクを抜いても HSRP が切り替わらない',
    skills: ['HSRP', 'インターフェーストラッキング', 'preempt', '冗長試験'],
    scenario: `
      <p>本社コアの冗長化試験を実施中です。試験項目「<b>CORE-SW01 のインターネット向けアップリンク (Gi1/0/48) 断時、ユーザ通信が CORE-SW02 経由に切り替わること</b>」で、Gi1/0/48 を抜線したところ、ユーザ (VLAN10) がインターネットに出られなくなりました。<b>Gi1/0/48 は現在も抜線したまま</b>です。</p>
      <p>設計書の記載: 「VLAN10 の HSRP は CORE-SW01 がアクティブ (priority 110)。アップリンク断時はトラッキングで priority を 20 下げ、CORE-SW02 (priority 100) がアクティブを引き継ぐ。」</p>
      <p>両コアにログインできます。設計どおりに切り替わるよう修正し、ユーザ端末で確認してください。</p>`,
    topology: `
                 [FW / Internet]
            Gi1/0/48 ✕         Gi1/0/48
         [CORE-SW01] ═══════ [CORE-SW02]
          Vlan10 .2   (L2)    Vlan10 .3
          pri 110             pri 100
                 \\           /
                  [ACC-SW01] ── USER-PC (GW: 仮想IP 10.1.10.1)`,
    cli: {
      devices: {
        'CORE-SW01': {
          suggest: ['show standby brief', 'show running-config interface Vlan10', 'show track', 'show ip interface brief | include 1/0/48'],
          outputs: {
            'show standby brief': a => standby('CORE-SW01', a),
            'show running-config interface Vlan10': a => `
interface Vlan10
 ip address 10.1.10.2 255.255.255.0
 standby version 2
 standby 10 ip 10.1.10.1
 standby 10 priority 110
 standby 10 preempt${a.has('track') ? '\n standby 10 track 1 decrement 20' : ''}
end`,
            'show track': a => a.has('track') ? `Track 1
  Interface GigabitEthernet1/0/48 line-protocol
  Line protocol is Down
    1 change, last change 00:00:05
  Tracked by:
    HSRP Vlan10 10` : '（トラッキングオブジェクトは設定されていません）',
            'show ip interface brief | include 1/0/48': 'GigabitEthernet1/0/48  203.0.113.10    YES NVRAM  down                  down',
          },
        },
        'CORE-SW02': {
          suggest: ['show standby brief', 'show running-config interface Vlan10'],
          outputs: {
            'show standby brief': a => standby('CORE-SW02', a),
            'show running-config interface Vlan10': a => `
interface Vlan10
 ip address 10.1.10.3 255.255.255.0
 standby version 2
 standby 10 ip 10.1.10.1
 standby 10 priority 100${a.has('preempt') ? '\n standby 10 preempt' : ''}
end`,
          },
        },
        'USER-PC': {
          type: 'pc', label: 'USER-PC',
          suggest: ['tracert -d 8.8.8.8', 'ping 8.8.8.8'],
          outputs: {
            'tracert -d 8.8.8.8': a => (a.has('track') && a.has('preempt')) ? `Tracing route to 8.8.8.8 over a maximum of 30 hops
  1    <1 ms    <1 ms    <1 ms  10.1.10.3
  2     1 ms     1 ms     1 ms  10.255.1.1
  3     5 ms     5 ms     5 ms  8.8.8.8
Trace complete.` : `Tracing route to 8.8.8.8 over a maximum of 30 hops
  1    <1 ms    <1 ms    <1 ms  10.1.10.2
  2     *        *        *     Request timed out.
  3     *        *        *     Request timed out.`,
            'ping 8.8.8.8': a => (a.has('track') && a.has('preempt')) ? 'Reply from 8.8.8.8: bytes=32 time=5ms TTL=115\nReply from 8.8.8.8: bytes=32 time=5ms TTL=115' : 'Request timed out.\nRequest timed out.',
          },
        },
      },
      fixes: [
        { id: 'track', test: trackOk },
        { id: 'preempt', device: 'CORE-SW02', any: [P('interface vlan10 / standby 10 preempt')] },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '原因の特定',
        q: '両コアと USER-PC で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'CORE-SW01',
        where: [/track|トラッキング|トラック/i],
        answerText: 'CORE-SW01 にアップリンクのトラッキングが設定されておらず、priority が下がらない',
        hint: '<code>show running-config interface Vlan10</code> と <code>show track</code>',
        explain: 'HSRP は「自分の SVI が生きているか」しか見ていません。上流が死んでいても、トラッキングが無ければアクティブを手放しません。' },
      { kind: 'fix', title: '設計どおりに切り替える', q: '必要な設定を（両コアを確認したうえで）投入し、CORE-SW02 がアクティブになって USER-PC からインターネットに到達できることを確認してください。',
        fixes: ['track', 'preempt'], verify: { device: 'USER-PC', cmd: /^(tracert -d|ping) 8\.8\.8\.8$/, label: 'USER-PC で <code>tracert -d 8.8.8.8</code>' },
        failMsg: 'まだ切り替わっていません。<code>show standby brief</code> を両コアで確認しましょう。priority が下がっても、相手が<b>アクティブを奪いに行く設定</b>が無いと…？',
        explain: '<pre>! CORE-SW01\ntrack 1 interface GigabitEthernet1/0/48 line-protocol\ninterface Vlan10\n standby 10 track 1 decrement 20\n! CORE-SW02\ninterface Vlan10\n standby 10 preempt</pre>CORE-SW01 が 90 に下がっても、CORE-SW02 に <b>preempt</b> が無いと「アクティブが生きている限り奪わない」ため切り替わりません。preempt は両側に設定するのが基本です。' },
      { kind: 'multi', title: '試験の続き', q: 'この修正後、試験として追加で実施すべきものをすべて選んでください。',
        options: ['Gi1/0/48 を復旧し、CORE-SW01 がアクティブに戻ること（切り戻り）と断時間を計測', 'CORE-SW01 自体の電源断で CORE-SW02 がアクティブになること', '切替中の USER-PC の連続 ping 断時間が設計値以内であること', '今回変更した設定を本番環境の他 VLAN（20,30…）にも同様に入れ、同じ試験を全 VLAN で行う'],
        answer: [0, 1, 2, 3], explain: 'すべて必要です。特に<b>修正した設定の水平展開と再試験</b>は漏れがち。今回 VLAN10 だけで発見できたなら、他 VLAN にも同じ欠陥がある可能性が高いです。' },
    ],
    debrief: `<h3>FHRP 設計のポイント</h3><ul><li>トラッキング対象は「その経路の出口」（アップリンク、あるいは IP SLA で上流の到達性）。</li><li>decrement は「相手の priority を確実に下回る値」に。</li><li>preempt は両側に。preempt delay（起動直後のルーティング収束待ち）も検討。</li><li>STP ルート / LAG / ルーティングとの整合（Stage 2 参照）。</li></ul>`,
  };

  // ---------------------------------------------------------------- failover test plan
  const testPlan = {
    id: 'test-failover-plan', stage: 6, level: 3, type: 'test', time: '25分',
    title: '冗長構成の切替試験計画と結果判定',
    skills: ['試験計画', '期待値の設計', '結果判定'],
    scenario: `
      <p>拠点 LAN の更改で、以下の冗長構成を導入しました。試験計画書の作成と、試験結果の判定を担当します。</p>
      <ul><li>コア: CORE-SW01/02（HSRP v2, hello 1s / hold 3s, preempt delay 60s、Rapid PVST+）</li>
      <li>アクセス ↔ コア: 各アクセスから LACP (2本) で CORE-SW01、1本で CORE-SW02 へ</li>
      <li>WAN: OSPF（hello 10 / dead 40）で 2 回線</li></ul>
      <p>試験では、ユーザ端末から 0.2 秒間隔（5pps）の連続 ping を GW と本社サーバへ打ち、ロスした数から断時間を算出します。</p>`,
    tasks: [
      { kind: 'choice', title: '手順の組み立て', q: '1 つの障害試験項目の実施手順として最も適切な順序は？',
        options: ['障害発生 → 計測開始 → 状態確認 → 復旧', '事前状態取得（show 系・ルーティングテーブル等）→ 計測開始 → 障害発生 → 切替後状態取得・計測 → 復旧 → 切り戻り後状態取得・計測 → 事前状態との比較', '計測開始 → 障害発生 → 復旧 → ログを後でまとめて確認', '事前状態取得 → 障害発生 → 復旧 → 事後状態取得'],
        answer: 1, explain: '「事前」「障害中」「切り戻し後」の3時点の状態と、断時間の計測が揃って初めて判定できます。特に<b>事前状態との比較</b>（元に戻ったか）を忘れない。' },
      { kind: 'input', title: '期待値の計算 1', q: 'CORE-SW01 の<b>電源断</b>試験。HSRP の hold time は 3 秒です。5pps の ping で、期待されるロス数（最大）は何発？（STP や他要因は無視）',
        accept: [/^15$/, /^15発$/], answerText: '15 発（3 秒 × 5pps）',
        explain: 'スタンバイ側は hold time (3s) 経過でアクティブを引き継ぎます。断時間 ≒ hold time。実際は ARP（Gratuitous ARP）による MAC 更新などで ±α あり、期待値は「15 発程度以内」のように幅を持たせます。' },
      { kind: 'input', title: '期待値の計算 2', q: 'WAN 回線の<b>キャリア網内断</b>（リンクは up のまま）を模擬した試験。OSPF の dead interval は 40 秒です。本社サーバ宛 ping の期待ロス数（最大）は？',
        accept: [/^200$/, /^200発$/], answerText: '200 発（40 秒 × 5pps）',
        explain: 'リンク断なら即時検知しますが、網内断はプロトコルのタイマ満了まで検知できません。40 秒の断が業務上許容できないなら、BFD の導入や OSPF タイマ短縮を設計段階で検討します。' },
      { kind: 'multi', title: '結果判定', q: '以下の試験結果のうち、<b>NG（要調査）</b>と判定すべきものをすべて選んでください。<br><table class="t"><tr><th>#</th><th>試験</th><th>結果</th></tr><tr><td>A</td><td>LACP メンバ 1 本抜線</td><td>ロス 1 発</td></tr><tr><td>B</td><td>CORE-SW01 電源断</td><td>ロス 14 発</td></tr><tr><td>C</td><td>CORE-SW01 電源復旧（切り戻り）</td><td>復旧 60 秒後に切り戻り、その時点でロス 85 発</td></tr><tr><td>D</td><td>WAN 回線1 物理断</td><td>ロス 3 発</td></tr><tr><td>E</td><td>全試験完了後</td><td>CORE-SW02 が VLAN10 の HSRP アクティブのまま</td></tr></table>',
        options: ['A', 'B', 'C', 'D', 'E'], answer: [2, 4],
        explain: 'C: preempt delay 60 秒で切り戻すのは設計どおりですが、その瞬間に 17 秒もロスするのは異常（CORE-SW01 のルーティング/STP がまだ収束していない、delay が不足、など）。E: preempt があるのに戻っていないのは設定不備か試験手順の問題。A・B・D は期待値の範囲内です。' },
      { kind: 'choice', title: '試験の網羅性', q: '試験項目の抽出方法として最も漏れが少ないものは？',
        options: ['過去の障害事例から重要なものを選ぶ', '構成図上の「冗長化されている要素（機器・リンク・プロトコル）」を列挙し、それぞれの「障害」と「復旧」を全組み合わせで項目化する', 'ベンダー推奨の試験項目をそのまま使う', '時間の許す限りランダムに抜線する'],
        answer: 1, explain: '冗長要素 × {障害, 復旧} のマトリクスで洗い出し、そこから優先度付けするのが基本です。過去事例やベンダー推奨はそこに肉付けする情報源として使います。' },
    ],
    debrief: `<h3>試験計画書に書くこと</h3><ul><li>目的・範囲・前提（構成、バージョン、タイマ値）</li><li>項目ごとに: 操作、計測方法、<b>期待値（数値）</b>、判定基準、確認コマンド</li><li>中断基準・切り戻し手順・連絡体制</li><li>結果記録（ロス数、ログ、show 出力のエビデンス）</li></ul>`,
  };

  // ---------------------------------------------------------------- procedure review
  const review = {
    id: 'test-procedure-review', stage: 6, level: 3, type: 'test', time: '20分',
    title: '作業手順書のレビュー',
    skills: ['変更管理', '手順書レビュー', 'リスク評価'],
    scenario: `
      <p>後輩が作成した作業手順書のレビューを依頼されました。<b>営業時間中の本番ネットワーク</b>に影響が出ないかを中心に確認してください。</p>`,
    material: `<div class="section-title" style="margin-top:12px">作業手順書（抜粋）</div><pre>件名: 6F 増床に伴う VLAN 60 追加
作業日時: 12/18 (木) 13:00〜13:30
作業者: 山田（1名）
影響: なし

手順:
1. CORE-SW01 にログイン
2. VLAN 60 を作成
     conf t
      vlan 60
       name 6F-USER
3. SVI を作成
      interface Vlan60
       ip address 10.1.60.1 255.255.255.0
       no shutdown
4. 6F スイッチ向けトランク (Gi1/0/6) に VLAN 60 を追加
      interface Gi1/0/6
       switchport trunk allowed vlan 60
5. 設定を保存
      end
      write memory
6. 作業完了をメールで報告

※ 問題があれば都度判断する</pre>`,
    tasks: [
      { kind: 'multi', title: '指摘事項', q: 'レビューで指摘すべき事項をすべて選んでください。',
        options: ['手順 4 の allowed vlan に add が無く、Gi1/0/6 の既存 VLAN が切断される', '事前確認（現状の設定・トランク許可 VLAN・疎通の取得）手順が無い', '事後確認（新 VLAN の疎通・既存 VLAN が影響を受けていないこと）手順が無い', '切り戻し手順と、切り戻しの判断基準（時刻・条件）が無い', 'DHCP リレー（helper-address）など VLAN 追加の付帯設定が漏れている可能性', '作業日時が営業時間中なのに「影響: なし」と判断している根拠が無い（リスク評価）', 'vlan 60 の name を付けている'],
        answer: [0, 1, 2, 3, 4, 5],
        explain: 'name を付けるのは良い習慣です。それ以外はすべて指摘対象。特に手順 4 は Stage 1 の課題と同じ事故パターンです。' },
      { kind: 'input', title: '手順の修正', q: '手順 4 のコマンド（interface 配下の行）を正しく書き直してください。',
        accept: [/^switchport trunk allowed vlan add 60$/i], answerText: 'switchport trunk allowed vlan add 60' },
      { kind: 'choice', title: '切り戻し判断', q: '作業枠 13:00〜13:30 で、13:20 時点で事後確認 NG（新 VLAN が疎通しない）、既存影響なし、原因不明。最も適切な判断は？',
        options: ['原因が分かるまで調査を続ける', '既存影響が無いので、切り戻しをせず翌日調査を継続', '事前に定めた切り戻し判断時刻・基準に従い切り戻す（または、既存影響が無いことを確認したうえで関係者に承認を得て枠を延長）。独断で枠を超えない', '既存影響が無いので、新 VLAN の設定は残したまま作業完了として報告し、疎通しない件は別途調査する'],
        answer: 2, explain: '変更作業は「事前に決めたルールに従う」ことが最重要です。現場判断で枠を超えるのは、影響が出たときの責任範囲・連絡体制が崩れる原因になります。判断基準と承認者は手順書に書いておきます。' },
    ],
    debrief: `<h3>手順書の型</h3><ol><li>概要（目的・日時・影響範囲・作業者/確認者）</li><li>事前準備（コンフィグバックアップ、事前状態取得）</li><li>作業手順（コマンドを全文記載、各手順の確認ポイント）</li><li>事後確認（新規の確認＋既存の非劣化確認）</li><li>切り戻し手順と判断基準（時刻・条件・判断者）</li><li>連絡体制</li></ol><p>レビュー観点は「この手順を他人が読んで、そのまま安全に実行できるか」です。</p>`,
  };

  // ---------------------------------------------------------------- final incident
  const FPKT = {
    smb: { proto: 'tcp', src: '172.16.20.15', dst: '10.0.100.20', dport: 445 },
    rdp: { proto: 'tcp', src: '172.16.20.15', dst: '10.0.100.20', dport: 3389 },
    smb10: { proto: 'tcp', src: '172.16.10.15', dst: '10.0.100.20', dport: 445 },
    other: { proto: 'tcp', src: '172.16.30.15', dst: '10.0.100.20', dport: 445 },
  };
  const fAcl = s => s.vars.acl.map(e => ACL.parseLine(`${e.seq} ${e.text}`));
  const fEv = (s, p) => ACL.evaluate(fAcl(s), p).action;
  const fRoute = s => !s.applied.has('route');
  const final = {
    id: 'final-branch-smb', stage: 6, level: 4, type: 'trouble', time: '40分',
    title: '【総合】拠点からファイルサーバにだけ接続できない（複合障害）',
    skills: ['総合切り分け', '経路', 'ACL', '変更履歴の調査'],
    scenario: `
      <p>朝 9 時、神戸拠点 (BR2, <code>172.16.20.0/24</code>) から「本社のファイルサーバ <code>\\\\FS01</code> (<code>10.0.100.20</code>) に接続できない。社内ポータル (<code>10.0.100.10</code>) は見られる」と連絡がありました。
      他拠点（京都 <code>172.16.10.0/24</code>）からの FS01 利用は問題ありません。</p>
      <p>昨夜はサーバセグメントで「旧ファイアウォール撤去」の作業があり、また先週は京都拠点のファイルサーバ利用開始の作業がありました。</p>
      <p>BR2 の PC、本社ルータ HQ-RT01、本社コア HQ-CORE01 にログインできます。<b>すべての原因を取り除き</b>、BR2 から FS01 の SMB 接続ができる状態にしてください。</p>`,
    topology: `
 [BR2-PC 172.16.20.15] ─ [BR2-RT] ═ WAN ═ [HQ-RT01] ─ 10.0.0.0/30 ─ [HQ-CORE01]
                                           │ Gi0/3 10.0.99.1/24       │ Vlan100 10.0.100.1
                                           │ (旧FW 10.0.99.254 は昨夜撤去)  ├ Portal 10.0.100.10
                                                                      └ FS01   10.0.100.20
   HQ-CORE01 の Vlan100 には ACL SERVER-PROTECT (out) を適用`,
    cli: {
      vars: { acl: [
        { seq: 10, text: 'permit tcp 10.0.0.0 0.0.255.255 10.0.100.0 0.0.0.255 eq 445' },
        { seq: 20, text: 'permit tcp 172.16.10.0 0.0.0.255 host 10.0.100.20 eq 445' },
        { seq: 30, text: 'permit tcp any 10.0.100.0 0.0.0.255 eq 443' },
        { seq: 40, text: 'permit icmp any any' },
        { seq: 50, text: 'deny ip any any log' },
      ] },
      devices: {
        'BR2-PC': {
          type: 'pc', label: 'BR2-PC',
          suggest: ['ping 10.0.100.10', 'ping 10.0.100.20', 'tracert -d 10.0.100.20', 'Test-NetConnection 10.0.100.20 -Port 445', 'Test-NetConnection 10.0.100.10 -Port 443'],
          outputs: {
            'ping 10.0.100.10': 'Reply from 10.0.100.10: bytes=32 time=12ms TTL=125\nReply from 10.0.100.10: bytes=32 time=12ms TTL=125',
            'ping 10.0.100.20': (a, s) => fRoute(s) ? 'Request timed out.\nRequest timed out.\nRequest timed out.\nRequest timed out.' : 'Reply from 10.0.100.20: bytes=32 time=12ms TTL=125\nReply from 10.0.100.20: bytes=32 time=12ms TTL=125',
            'tracert -d 10.0.100.20': (a, s) => fRoute(s) ? `  1    <1 ms    <1 ms    <1 ms  172.16.20.1
  2    11 ms    11 ms    11 ms  10.255.0.5
  3     *        *        *     Request timed out.
  4     *        *        *     Request timed out.` : `  1    <1 ms    <1 ms    <1 ms  172.16.20.1
  2    11 ms    11 ms    11 ms  10.255.0.5
  3    12 ms    12 ms    12 ms  10.0.0.2
  4    12 ms    12 ms    12 ms  10.0.100.20`,
            'tracert -d 10.0.100.10': `  1    <1 ms    <1 ms    <1 ms  172.16.20.1
  2    11 ms    11 ms    11 ms  10.255.0.5
  3    12 ms    12 ms    12 ms  10.0.0.2
  4    12 ms    12 ms    12 ms  10.0.100.10`,
            'Test-NetConnection 10.0.100.20 -Port 445': (a, s) => `ComputerName     : 10.0.100.20
RemotePort       : 445
PingSucceeded    : ${fRoute(s) ? 'False' : 'True'}
TcpTestSucceeded : ${!fRoute(s) && fEv(s, FPKT.smb) === 'permit' ? 'True' : 'False'}`,
            'Test-NetConnection 10.0.100.10 -Port 443': 'ComputerName     : 10.0.100.10\nRemotePort       : 443\nTcpTestSucceeded : True',
          },
        },
        'HQ-RT01': {
          suggest: ['show ip route 10.0.100.20', 'show ip route 10.0.100.10', 'show running-config | include ip route', 'show archive log config all', 'ping 10.0.99.254'],
          outputs: {
            'show ip route 10.0.100.20': (a, s) => fRoute(s) ? `Routing entry for 10.0.100.16/28
  Known via "static", distance 1, metric 0
  Routing Descriptor Blocks:
  * 10.0.99.254
      Route metric is 0, traffic share count is 1` : `Routing entry for 10.0.100.0/24
  Known via "ospf 1", distance 110, metric 2, type intra area
  * 10.0.0.2, from 10.0.255.2, via GigabitEthernet0/1`,
            'show ip route 10.0.100.10': `Routing entry for 10.0.100.0/24
  Known via "ospf 1", distance 110, metric 2, type intra area
  * 10.0.0.2, from 10.0.255.2, via GigabitEthernet0/1`,
            'show running-config | include ip route': (a, s) => `ip route 0.0.0.0 0.0.0.0 203.0.113.1${fRoute(s) ? '\nip route 10.0.100.16 255.255.255.240 10.0.99.254' : ''}`,
            'show archive log config all': `
 idx   sess           user@line      Logged command
   41     9     vendor01@vty0     |ip route 10.0.100.16 255.255.255.240 10.0.99.254
   42     9     vendor01@vty0     |!旧FW経由の暫定経路（移行用）
   43    10     vendor01@vty0     |interface GigabitEthernet0/3
   44    10     vendor01@vty0     | description OLD-FW (decommissioned)
   45    10     vendor01@vty0     |exit`,
            'ping 10.0.99.254': '.....\nSuccess rate is 0 percent (0/5)',
          },
        },
        'HQ-CORE01': {
          suggest: ['show access-lists SERVER-PROTECT', 'show ip interface Vlan100 | include access list', 'show archive log config all', 'show logging | include SEC'],
          outputs: {
            'show access-lists SERVER-PROTECT': (a, s) => 'Extended IP access list SERVER-PROTECT\n' + s.vars.acl.map(e => `    ${e.seq} ${e.text}${e.seq === 50 && !fRoute(s) ? ' (52 matches)' : ''}`).join('\n'),
            'show ip interface Vlan100 | include access list': '  Outgoing access list is SERVER-PROTECT\n  Inbound  access list is not set',
            'show archive log config all': `
 idx   sess           user@line      Logged command
   88    31      tanaka@vty1      |ip access-list extended SERVER-PROTECT
   89    31      tanaka@vty1      | 20 permit tcp 172.16.10.0 0.0.0.255 host 10.0.100.20 eq 445
   90    31      tanaka@vty1      |!京都拠点 FS01 利用開始`,
            'show logging | include SEC': (a, s) => fRoute(s) ? '（該当なし）' : `*Dec 12 09:14:02: %SEC-6-IPACCESSLOGP: list SERVER-PROTECT denied tcp 172.16.20.15(51022) -> 10.0.100.20(445), 1 packet
*Dec 12 09:14:08: %SEC-6-IPACCESSLOGP: list SERVER-PROTECT denied tcp 172.16.20.15(51023) -> 10.0.100.20(445), 1 packet`,
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        if (dev === 'HQ-RT01' && /^ip route 10\.0\.100\.16 255\.255\.255\.240 /.test(full)) return '（暫定経路を別のネクストホップに向け直すより、不要になった経路は削除して OSPF の経路に任せる方が適切です）';
        if (dev !== 'HQ-CORE01') return;
        if (/^no ip acc\S* ext\S* server-protect$/.test(full)) { if (!sim.trapsHit.includes('rm')) sim.trapsHit.push('rm'); sim.vars.acl = []; return 'ACL を丸ごと削除しました。サーバセグメント宛の通信が無条件で通る状態です。'; }
        if (!/^ip acc\S* ext\S* server-protect$/.test(ctx)) return;
        let m = line.match(/^no (\d+)$/);
        if (m) { sim.vars.acl = sim.vars.acl.filter(e => e.seq !== +m[1]); return; }
        m = line.match(/^(?:(\d+) )?((?:permit|deny) .+)$/);
        if (!m) return;
        try { ACL.parseLine(m[2]); } catch (e) { return { text: '% Invalid input: ' + e.message, cls: 'err' }; }
        const seq = m[1] ? +m[1] : Math.max(0, ...sim.vars.acl.map(e => e.seq)) + 10;
        if (sim.vars.acl.some(e => e.seq === seq)) return { text: '% Duplicate sequence number', cls: 'err' };
        sim.vars.acl.push({ seq, text: m[2] }); sim.vars.acl.sort((x, y) => x.seq - y.seq);
        if (!m[1]) return { text: `（シーケンス番号省略のため ${seq} 番＝末尾に追加。deny ip any any の後ろです）`, cls: 'sys' };
      },
      fixes: [
        { id: 'route', device: 'HQ-RT01', any: [/^no ip route 10\.0\.100\.16 255\.255\.255\.240( 10\.0\.99\.254)?$/] },
        { id: 'acl', test: s => fEv(s, FPKT.smb) === 'permit' && fEv(s, FPKT.smb10) === 'permit' && fEv(s, FPKT.rdp) === 'deny' && fEv(s, FPKT.other) === 'deny' },
      ],
    },
    tasks: [
      { kind: 'locate',
        title: '第1の原因',
        q: 'BR2-PC から 10.0.100.20 に ping も通らない一方、10.0.100.10 は通ります。各機器で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'HQ-RT01',
        where: [/10\.0\.100\.16|スタティック|static|ip route/i],
        answerText: '昨夜の作業で残された暫定スタティック 10.0.100.16/28（撤去済み旧 FW 宛）が、最長一致で OSPF の /24 より優先されている',
        hint: 'HQ-RT01 で <code>show ip route 10.0.100.20</code> と <code>show ip route 10.0.100.10</code> を比べましょう。',
        explain: '10.0.100.16〜31 の範囲だけが撤去済みの機器へ向かうため、FS01 (.20) だけが到達不能になっていました。京都拠点は別ルータ経由のため影響を受けていません（だから「一部だけ」の症状になる）。' },
      { kind: 'fix', title: '第1の原因を除去', q: 'HQ-RT01 を修正し、BR2-PC から 10.0.100.20 への ping / tracert が通ることを確認してください。',
        fixes: ['route'], verify: { device: 'BR2-PC', cmd: /^(ping|tracert -d) 10\.0\.100\.20$/, label: 'BR2-PC で <code>ping 10.0.100.20</code>' },
        explain: '<code>no ip route 10.0.100.16 255.255.255.240 10.0.99.254</code>。移行用の暫定設定は「いつ・誰が消すか」まで手順書に書いておかないと残り続けます。' },
      { kind: 'fix', title: '第2の原因を除去', q: 'ping は通るようになりましたが、まだ SMB で接続できないはずです。原因を特定して修正し、BR2-PC で <code>Test-NetConnection 10.0.100.20 -Port 445</code> が成功することを確認してください。<b>サーバ保護のポリシー（必要な拠点・ポートのみ許可）は維持すること。</b>',
        fixes: ['route', 'acl'], verify: { device: 'BR2-PC', cmd: /^test-netconnection 10\.0\.100\.20 -port 445$/, label: 'BR2-PC で <code>Test-NetConnection 10.0.100.20 -Port 445</code>' }, noTrap: ['rm'],
        failMsg: 'まだ要件を満たしていません。BR2 (172.16.20.0/24) → FS01 の TCP 445 は許可、その他（他ポートや他拠点）は今まで通り拒否されている必要があります。HQ-CORE01 の ACL とログを確認しましょう。',
        explain: '<pre>ip access-list extended SERVER-PROTECT\n 25 permit tcp 172.16.20.0 0.0.0.255 host 10.0.100.20 eq 445</pre>先週の京都拠点向け作業で、神戸拠点の許可が含まれていなかった（＝もともと神戸は FS01 を使っていなかった？）可能性もあります。実務では<b>「本当に許可してよい通信か」を申請・承認ベースで確認</b>してから ACL を変更します。' },
      { kind: 'multi', title: '振り返り', q: '今回の障害の振り返りとして適切なものをすべて選んでください。',
        options: ['症状が「特定サーバだけ」「特定拠点だけ」の場合、経路の最長一致・ACL・FW など“範囲を持つ設定”を疑うのが有効だった', '変更履歴（archive log / 作業記録）と症状の発生時期を突き合わせるのが早道だった', '1つ目の原因を直した時点で完了報告すべきだった', 'ping が通る＝アプリも通る、ではない。アプリのポートで確認（Test-NetConnection 等）が必要だった'],
        answer: [0, 1, 3], explain: '複合障害では、1つ直した時点で「ユーザ視点の最終確認」をしないと、2つ目を見逃して二度手間の報告になります。' },
    ],
    debrief: `<h3>総合トラブルシュートの型</h3><ol><li><b>症状の範囲を確定</b>：誰が/どこから/どこへ/何が（ポート）/いつから。正常な比較対象を見つける。</li><li><b>経路を辿る</b>：tracert で止まる地点 → その機器で show ip route（最長一致）。</li><li><b>フィルタを疑う</b>：ping は通るがアプリが通らない → ACL/FW のログ・マッチ数。</li><li><b>変更履歴を確認</b>：直近の作業と症状の時期を突き合わせる。</li><li><b>修正 → ユーザ視点で確認 → 記録</b>。</li></ol><p>ここまで完走したら、計算ドリルで速度を上げつつ、気になる課題をリセットして解き直してみましょう。</p>`,
  };

  NW.addLabs([hsrp, testPlan, review, final]);
})();
