// 切り分けの図: docs/research/ts/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, term, termH, termAt, termNums, table, panels, flowV, ng, ok, seq, bar, num, C } = NW.K;
  const L = id => NW.learn[id];
  const tag = NW.memoTag, append = NW.addPartsAfter, after = NW.addSecAfter;
  const lbl = (x, y, s, o = {}) => t(x, y, s, Object.assign({ size: 11, fill: C.sub }, o));
  const lead = (id, s, pts) => { L(id).lead = s + '<ul class="lead-pts">' + pts.map(p => `<li>${p}</li>`).join('') + '</ul>'; };
  // 役割タブ（仕組み・設計など）の節に memo だけを付ける
  const tabTag = (id, tab, h, m) => { const T = (NW.learnTab[id] || {})[tab], s = T && T.secs.find(x => x.h === h); if (s) s.memo = m; else console.warn('節が見つかりません:', id, tab, h); };

  // ================================================================ ops-monitor

  // ================================================================ ts-method
  const tsWhat = (() => {
    const P = panels(3, { dir: 'v', h: 118, heads: ['① 症状: PC1 から本社のサーバ SV1 のページが見られない', '② PC1 から GW 10.2.10.1 への ping は成功', '③ BR1 に 10.1.30.0 への経路がない'], tones: ['k', 'k', 'r'] });
    let s = P.s;
    const names = ['PC1', '拠点 LAN・GW', 'BR1', 'WAN', '本社・SV1'];
    const st = [['w', 'w', 'w', 'w', 'w'], ['g', 'g', 'a', 'a', 'a'], ['g', 'g', 'r', 'w', 'w']];
    const note = ['どこに原因があるか、まだ分からない', '!PC1 と拠点 LAN は正常。原因は BR1 から先（黄）にある', '!原因の場所を BR1 のルーティングに絞った。WAN と本社は後回しにできる'];
    P.ys.forEach((y, i) => {
      names.forEach((n, k) => { s += box(40 + k * 130, y + 42, 112, 38, n, { c: st[i][k], size: 12, bold: true }); if (k) s += wire(40 + k * 130 - 18, y + 61, 40 + k * 130, y + 61, { c: 'k' }); });
      s += t(40, y + 104, note[i].replace('!', ''), { size: 11.5, fill: i === 0 ? C.sub : i === 1 ? C.amber : C.red });
    });
    return svg(720, P.ys[2] + P.h + 8, s, '正常な範囲を除いて、原因の場所を絞る');
  })();

  const approaches = (() => {
    let s = '';
    const L = ['アプリ', 'トランスポート', 'ネットワーク', 'データリンク', '物理'];
    const col = (x, title, hl) => { let r = t(x, 16, title, { size: 12.5, bold: true }); L.forEach((n, i) => { r += box(x + 24, 30 + i * 38, 160, 30, n, { c: hl === i ? 'b' : 'w', size: 11.5 }); }); return r; };
    s += col(20, '① ボトムアップ', -1) + arrow(32, 210, 32, 36, { c: 'b' });
    s += col(250, '② トップダウン', -1) + arrow(262, 36, 262, 210, { c: 'b' });
    s += col(480, '③ 分割統治', 2) + arrow(492, 106, 492, 36, { c: 'g' }) + arrow(492, 140, 492, 210, { c: 'r' });
    s += t(20, 244, ['ケーブル交換・工事の後など、', '物理的な変更があったとき'], { size: 11.5, lh: 18 }) + t(250, 244, ['1 つのアプリだけ使えないなど、', '利用者の操作に近い症状'], { size: 11.5, lh: 18 }) + t(480, 244, ['ping（ネットワーク層）から始め、', '!NG なら下、', 'OK なら上を調べる'], { size: 11.5, lh: 18 });
    return svg(720, 300, s, '層ごとに確かめる 3 つの順序');
  })();

  const trStar = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 途中の 1 ホップだけ *: そのルータが応答を返さないだけ', '② ある所から先がすべて *: そこで止まっている'], tones: ['g', 'r'] });
    let s = P.s;
    s += term(36, P.ys[0] + 40, 360, ['#BR1# traceroute 10.1.30.10', '  1 10.255.1.1   2 msec', '!  2  *  *  *', '  3 10.1.0.1     4 msec', '  4 10.1.30.10   5 msec'], { size: 11 });
    s += t(416, P.ys[0] + 60, ['2 ホップ目のルータは、TTL 切れ', '（time-exceeded）を ACL やレート', '制限で返さない設定になっている。', '*3・4 ホップ目が応答しているので、', '*通信は宛先まで届いている'], { size: 11.5, lh: 19 });
    s += term(36, P.ys[1] + 40, 360, ['#BR1# traceroute 10.1.30.10', '  1 10.255.1.1   2 msec', '!  2  *  *  *', '!  3  *  *  *', '!  4  *  *  *'], { size: 11 });
    s += t(416, P.ys[1] + 60, ['2 ホップ目から先が 1 つも応答しない。', '!10.255.1.1 の先で止まっている。', '10.255.1.1 の経路表（show ip route', '10.1.30.10）と、その先の IF を調べる'], { size: 11.5, lh: 19 });
    return svg(720, P.ys[1] + P.h + 8, s, 'traceroute の * の読み方');
  })();

  const useMethod = (() => {
    let s = '';
    s += dev(70, 60, 'pc', 'PC1', { sub: '10.2.10.21' }) + dev(250, 60, 'router', 'BR1') + dev(470, 60, 'router', 'HQ-R1') + dev(650, 60, 'server', 'SV1', { sub: '10.1.30.10' });
    s += wire(94, 60, 226, 60) + wire(274, 60, 446, 60, { c: 'r', dash: true }) + wire(494, 60, 626, 60);
    s += ok(160, 46) + lbl(160, 82, 'ping GW OK', { anchor: 'middle' }) + ng(360, 52) + lbl(360, 82, 'Gi0/0  ネイバーなし', { anchor: 'middle', fill: C.red });
    s += t(20, 132, 'BR1 と、正常な拠点 BR2 の同じ IF の設定を並べる', { size: 12, bold: true });
    s += term(20, 142, 330, ['#BR1# show run int Gi0/0 | i ospf', '! ip ospf 1 area 1'], { size: 11 }) + term(370, 142, 330, ['#BR2# show run int Gi0/0 | i ospf', ' ip ospf 1 area 0'], { size: 11 });
    s += t(20, 142 + termH(2) + 24, ['*差は area の番号だけ。BR1 の Gi0/0 を area 0 に直すとネイバーが FULL になり、経路が戻る', '確かめた順: 範囲（BR1 の全員 NG、BR2 は OK）→ PC1 から GW → BR1 の経路表 → ネイバー → BR2 と比較'], { size: 11.5, lh: 21 });
    return svg(720, 142 + termH(2) + 60, s, 'PC1 から SV1 が見られない障害の切り分け');
  })();

  lead('ts-method', '切り分けは、障害の症状から、正常に動いている範囲を確かめながら、原因のある場所（区間・機器・層）を絞り込む作業です。', [
    '層ごとに確かめる順序には、ボトムアップ・トップダウン・分割統治があります。', '「誰が困っていて、誰は困っていないか」の共通点が、原因の場所の候補です。', '正常に動いている同じ構成のものと、設定や出力を並べて差を探します。', '経路に沿って ping・traceroute を打ち、届かなくなる区間を探します。traceroute の * は応答しない設定のこともあります。']);
  NW.addLearnIntro({ 'ts-method': [{ h: '切り分けとは', fig: tsWhat, memo: 'ts-method:1', body: {
    need: '思い付いた原因から順に設定を変えると、関係のない変更で別の障害を起こし、復旧も遅れます。',
    what: '症状の出ている区間を端から確かめ、正常と分かった範囲を候補から外していきます。1 つ確かめるたびに、原因の候補が狭くなります。',
    result: 'PC1 から GW まで正常、BR1 に経路がない、と分かった時点で、調べる場所は BR1 のルーティングだけになります。',
    check: '確かめた項目と結果（OK / NG）を順に記録し、どこまで正常かを書き出します。',
  } }] });
  append('ts-method', 'レイヤ別に確かめる', [{ fig: approaches, memo: 'ts-method:2', body: {
    need: '毎回下の層から全部を確かめると、症状によっては時間がかかります。',
    what: 'ボトムアップは物理層から、トップダウンはアプリから、分割統治は真ん中のネットワーク層（ping）から始め、結果で上下のどちらを調べるかを決めます。',
    result: '物理的な変更の後はボトムアップ、1 つのアプリだけの不具合はトップダウン、手掛かりが少ないときは分割統治、と使い分けると確かめる数が減ります。',
    check: '各層の確認コマンド: 物理 <code>show interfaces</code>、データリンク <code>show mac address-table</code>、ネットワーク <code>ping</code>・<code>show ip route</code>、トランスポート <code>telnet 宛先 443</code>、アプリ ブラウザ・<code>nslookup</code>。',
  } }]);
  tag('ts-method', '影響の範囲', 'ts-method:3');
  tag('ts-method', '経路に沿って調べる', 'ts-method:4');
  append('ts-method', '経路に沿って調べる', [{ fig: trStar, memo: 'ts-method:5', body: {
    need: 'traceroute の * を見て、そこで通信が止まっていると判断すると、正常なルータを調べて時間を使います。',
    what: 'traceroute は TTL を 1 ずつ増やして送り、各ルータが返す time-exceeded で経路を表示します。応答を返さない設定のルータは * になりますが、通信そのものは転送しています。',
    result: '途中の 1 ホップだけ * で、その先が応答していれば、通信は届いています。ある所から先がすべて * なら、最後に応答したルータの先で止まっています。',
    check: '* の次のホップが応答しているかを見ます。止まっている場合は、最後に応答したルータで <code>show ip route 宛先</code> を見ます。',
  } }]);
  after('ts-method', '経路に沿って調べる', { h: '使用例: 拠点から本社のサーバが見られない', fig: useMethod, memo: 'ts-method:6', body: {
    need: '拠点 BR1 の PC1 から本社の Web サーバ SV1 のページが見られない、という連絡がありました。',
    what: '範囲（BR1 の全員が NG、BR2 は OK）で BR1 側に絞り、PC1 から GW への ping、BR1 の経路表、OSPF のネイバーの順に確かめ、最後に正常な BR2 と設定を並べます。',
    result: 'BR1 の Gi0/0 だけ area の番号が違うことが分かり、area 0 に直すとネイバーが FULL になって経路が戻ります。',
    check: '<code>show ip ospf neighbor</code>（ネイバーがあるか）、<code>show ip route 10.1.30.10</code>、BR1 と BR2 の <code>show run int Gi0/0</code> を並べて見ます。',
  } });

  // ================================================================ ts-logs
  const gapTl = (() => {
    let s = '';
    const X = m => 60 + (m - 10) * 40;
    s += wire(X(10), 100, X(24), 100, { c: 'k' });
    for (let m = 10; m <= 24; m += 2) s += wire(X(m), 96, X(m), 104, { c: 'k' }) + lbl(X(m), 120, '10:' + String(m).padStart(2, '0'), { anchor: 'middle' });
    const ev = [[12.05, 'CORE1 の設定変更', 'k', 56], [12.7, '最初の出来事: BR1 のネイバー切断', 'r', 30], [15, '監視の通知', 'a', 56], [20, '利用者からの連絡', 'b', 30]];
    ev.forEach(([m, l, c, ly]) => { s += `<circle cx="${X(m)}" cy="100" r="6" fill="${({ k: C.gray, r: C.red, a: C.amber, b: C.blue })[c]}"/>` + wire(X(m), 94, X(m), ly + 6, { c, dash: true }) + t(X(m) + 6, ly, l, { size: 11.5, fill: ({ k: C.ink, r: C.red, a: C.amber, b: C.blue })[c] }); });
    s += arrow(X(20), 150, X(12.7), 150, { c: 'r' }) + t(X(16.3), 170, '連絡の時刻から約 7 分さかのぼった所に、最初の出来事がある', { size: 11.5, anchor: 'middle', fill: C.red });
    return svg(720, 186, s, '利用者の連絡の時刻と、最初の出来事の時刻');
  })();

  const skewTs = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 156, heads: ['① BR1 の時計が NTP と同期していない（2 分遅れ）: 変更の前に切断したように見える', '② NTP で同期: 変更の 38 秒後に切断している'], tones: ['r', 'g'] });
    let s = P.s;
    const rows = [
      [['時刻', '機器', 'メッセージ'], ['*10:10:41.990', 'BR1', '%OSPF-5-ADJCHG: Nbr 10.0.0.1 on Gi0/0 from FULL to DOWN'], ['10:12:03.118', 'CORE1', '%PARSER-5-CFGLOG_LOGGEDCMD: ... ip ospf hello-interval 5']],
      [['時刻', '機器', 'メッセージ'], ['10:12:03.118', 'CORE1', '%PARSER-5-CFGLOG_LOGGEDCMD: ... ip ospf hello-interval 5'], ['10:12:41.990', 'BR1', '%OSPF-5-ADJCHG: Nbr 10.0.0.1 on Gi0/0 from FULL to DOWN']],
    ];
    P.ys.forEach((y, i) => { s += table(36, y + 40, [104, 64, 480], rows[i], { size: 10.5, rh: 24, hl: r => (i === 0 && r === 1 ? 'r' : null) }); });
    s += t(36, P.ys[0] + 136, '時刻の前の * は時計が同期していないことを示す（Cisco IOS）。この順序のままだと CORE1 の変更が原因から外れる', { size: 11.5, fill: C.red });
    s += t(36, P.ys[1] + 136, 'CORE1 の Hello 間隔の変更で Hello / Dead が合わなくなり、Dead タイマで切断した、とつながる', { size: 11.5, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, '時計がずれた機器のログ');
  })();

  const funnel = (() => {
    let s = '';
    const rows = [[640, '全機器のログ 120,000 件（1 日分）', 'k'], [460, '3,400 件', 'k'], [280, '210 件', 'k'], [140, '6 件', 'b']];
    const cond = ['時刻の範囲: 10:10〜10:20', '機器: BR1、CORE1（症状のある区間）', 'キーワード: ADJCHG | UPDOWN | CFGLOG'];
    rows.forEach(([w, l, c], i) => { const y = 10 + i * 62; s += box(360 - w / 2, y, w, 32, l, { c, bold: true, size: 12 }); if (i < 3) s += arrow(360, y + 32, 360, y + 62, { c: 'k' }) + t(372, y + 52, cond[i], { size: 11.5, fill: C.blue }); });
    s += t(20, 254, '範囲（時刻・機器）を先に決めてから、キーワードで探す。いきなりキーワードで全期間を探すと、関係のない日の同じログが混ざる', { size: 11.5 });
    return svg(720, 266, s, 'ログを絞り込む順序');
  })();

  const useLogs = (() => {
    let s = '';
    const lgL = ['10:12:03.118 CORE1 %PARSER-5-CFGLOG_LOGGEDCMD: User:ope1 logged command:interface Gi1/0/1', '10:12:05.402 CORE1 %PARSER-5-CFGLOG_LOGGEDCMD: User:ope1 logged command:ip ospf hello-interval 5', '!10:12:41.990 BR1   %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.1 on Gi0/0 from FULL to DOWN,', '!                   Neighbor Down: Dead timer expired', '10:20        利用者からの連絡「BR1 の通信が断続的に切れる」'];
    s += term(20, 10, 680, lgL, { size: 10.5 });
    // ログの該当箇所に下線を引き、行の高さで右の番号へ（NW.K.termNums）。③ は操作なのでログの行はない
    s += termNums(termAt(20, 10, 10.5), lgL, [[[[0, 64], [1, 64]], 1, 'k'], [[[2, 19], [3, 34]], 2, 'r']], { x: 660 });
    s += num(30, 120, 1, 'k') + t(48, 124, 'CORE1 で ope1 が Gi1/0/1 の Hello 間隔を 5 秒に変えた（Dead は 20 秒になる）', { size: 11.5 });
    s += num(30, 150, 2, 'r') + t(48, 154, '36 秒後、BR1（Hello 10 秒・Dead 40 秒のまま）で Dead タイマが切れてネイバーが切断', { size: 11.5 });
    s += num(30, 180, 3, 'g') + t(48, 184, 'CORE1 の変更を戻す（no ip ospf hello-interval）とネイバーが FULL に戻る', { size: 11.5 });
    return svg(720, 200, s, 'ログと変更履歴を 1 本の時間軸に並べる（全機器 NTP 同期済み）');
  })();

  lead('ts-logs', 'ログ・変更履歴からの原因追跡は、複数の機器のログ・監視の通知・設定の変更履歴を同じ時間軸に並べ、障害の最初の出来事と、その直前の変更を見つける作業です。', [
    '利用者の連絡は障害から数分〜数十分後に来ます。ログで最初の出来事までさかのぼります。', '全機器の時計が NTP で合っていることが前提です。Cisco IOS のログの時刻の前の * は、時計が同期していないことを示します。', 'archive log config で、誰がいつ何を入力したかを記録します。', 'ログは 時刻 → 機器 → キーワード の順に絞ります。']);
  tag('ts-logs', '時系列をそろえる', 'ts-logs:1');
  append('ts-logs', '時系列をそろえる', [{ fig: gapTl, memo: 'ts-logs:2', body: {
    need: '利用者からの連絡の時刻から調べ始めると、その前に起きた最初の出来事と設定変更を見落とします。',
    what: '利用者が気付いて連絡するまでには数分〜数十分かかります。監視の通知も数分遅れます。ログで、連絡より前の最も早い異常までさかのぼります。',
    result: '10:20 の連絡に対し、最初の出来事は 10:12:41 の BR1 のネイバー切断で、その直前に CORE1 の設定変更があったと分かります。',
    check: 'syslog サーバで、連絡の時刻の 30 分前から検索します。監視の通知の時刻とログの時刻の差も見ます。',
  } }]);
  after('ts-logs', '時系列をそろえる', { h: '時計がずれた機器のログ', fig: skewTs, memo: 'ts-logs:3', body: {
    need: '時計が同期していない機器のログを並べると、出来事の順序が逆に見え、原因の変更を候補から外してしまいます。',
    what: 'Cisco IOS は、時計が NTP で同期していないとき、ログの時刻の前に * を付けます。並べる前に各機器の同期の状態と時刻の形式を確かめます。',
    result: 'BR1 の時計が 2 分遅れていると、ネイバーの切断が CORE1 の変更より前に見えます。同期した時刻で並べると、変更の 38 秒後の切断と分かります。',
    check: '各機器の <code>show clock detail</code>（Time source is NTP）、<code>show ntp status</code>、ログの時刻の前の * を見ます。',
  } });
  tag('ts-logs', '変更履歴', 'ts-logs:4');
  append('ts-logs', 'ログの絞り込み', [{ fig: funnel, memo: 'ts-logs:5', body: {
    need: '全機器・全期間のログからキーワードだけで探すと、関係のない日や機器の同じログが大量に出ます。',
    what: '時刻の範囲、症状のある区間の機器、出来事を表すキーワード（ADJCHG、UPDOWN、CFGLOG）の順に絞ります。',
    result: '120,000 件のログが 6 件になり、ネイバーの切断と設定変更の行だけが残ります。',
    check: 'syslog サーバの検索条件（期間・送信元・キーワード）と件数を見ます。機器では <code>show logging | include ADJCHG|UPDOWN</code> を使います。',
  } }]);
  after('ts-logs', 'ログの絞り込み', { h: '使用例: 設定変更の直後のネイバー切断', fig: useLogs, memo: 'ts-logs:6', body: {
    need: '10:20 ごろから拠点 BR1 の通信が断続的に切れる、という連絡がありました。',
    what: 'syslog サーバで 10:10〜10:20 の BR1 と CORE1 のログを、ADJCHG と CFGLOG で絞り、時刻順に並べます。',
    result: '最初の出来事は 10:12:41 の BR1 のネイバー切断で、その 36 秒前に CORE1 で Hello 間隔の変更が入っていました。CORE1 の変更を戻すとネイバーが戻ります。',
    check: 'CORE1 の <code>show archive log config all</code> で変更した人と時刻、両機の <code>show ip ospf interface</code> の Hello / Dead の値を見ます。',
  } });

  // ================================================================ ts-complex
  const progress = svg(720, 7 * 54 + 4, flowV([['PC1 → SV1: ping NG', 'r'], ['① BR1 の WAN IF を復旧', 'b'], ['ping OK・名前解決 NG', 'a'], ['② DHCP の DNS を修正', 'b'], ['名前解決 OK・接続タイムアウト', 'a'], ['③ FW1 の ACL に許可を追加', 'b'], ['ページが表示される', 'g']], [
    [0, 0, 'PC1 から SV1 に ping が届かない'], [1, 2, 'err-disabled の WAN IF を戻すと、ping は届くようになった。ブラウザはまだ NG だが、エラーが名前解決に変わった（症状が先に進んだ）'], [3, 4, 'nslookup は成功。ブラウザは接続のタイムアウト（TCP 443 が通らない）'], [5, 6, '利用者と同じ操作（ブラウザ）で表示を確認して終わる'],
  ], { bw: 230, gap: 54, bh: 36 }), '1 つ直すたびに症状が先に進む');

  const simul = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 3 つを同時に変えた: 直ったが、どれが効いたか分からない', '② 1 か月後: 不要だった変更が残っている'], tones: ['a', 'r'] });
    let s = P.s;
    const ch = [['ACL に許可を追加', 'w'], ['DNS サーバを修正', 'w'], ['MTU を 1400 に', 'w']];
    P.ys.forEach((y, i) => {
      ch.forEach(([n], k) => { s += box(40 + k * 150, y + 46, 136, 36, n, { c: i && k === 2 ? 'r' : 'w', size: 11 }); });
      s += arrow(500, y + 64, 540, y + 64, { c: 'k' }) + box(548, y + 46, 130, 36, i ? '別の通信で遅延' : '直った', { c: i ? 'r' : 'g', bold: true, size: 12 });
      s += t(40, y + 116, i ? ['MTU の変更は不要だったが、記録がなく誰も戻していない。大きいパケットの断片化で別の通信が遅い'] : ['どの変更が効いたか分からないので、不要な変更も戻せない。障害報告書に原因を書けない'], { size: 11.5, fill: i ? C.red : C.amber });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '複数の変更を同時に入れたとき');
  })();

  const cacheFig = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 176, heads: ['① NW 側は復旧済み: PC1 の DNS キャッシュに古いアドレスが残っている', '② PC1 で ipconfig /flushdns: 新しいアドレスに接続する'], tones: ['r', 'g'], h: 204 });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 90, 'pc', 'PC1') + dev(400, y + 60, 'server', '旧 SV1', { sub: '10.1.30.10（停止）' }) + dev(400, y + 140, 'server', '新 SV1', { sub: '10.1.30.20' });
      s += box(140, y + (i ? 40 : 112), 150, 40, ['キャッシュ', i ? '（空 → DNS に問い合わせ）' : 'web → 10.1.30.10'], { c: i ? 'w' : 'r', size: 10.5 });
      s += i ? wire(104, y + 100, 376, y + 136, { c: 'g', w: 2.4 }) : wire(104, y + 84, 330, y + 64, { c: 'r', dash: true }) + ng(345, y + 66);
      s += t(480, y + 90, i ? ['DNS から新しいアドレスを受け取り、', '新 SV1 に接続できる'] : ['NW と DNS サーバは正常でも、', 'PC1 は TTL が切れるまで旧 SV1 に', '接続しに行く'], { size: 11.5, lh: 19, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'NW は正常でも利用者は使えない例');
  })();

  const whyTs = svg(720, 5 * 62 + 4, flowV([['業務の通信が止まった', 'r'], ['ACL の行の順番の誤り', 'k'], ['手順書を手で書き写した', 'k'], ['レビューで順番を見ていない', 'k'], ['事後確認に業務の試験がない', 'a']], [
    [0, 0, '事象'], [1, 1, '直接の原因: 拒否の行が許可の行より上にあった'], [2, 3, '誤りが入った仕組み → 対策: コンフィグから手順書を生成し、差分でレビューする'], [4, 4, '検知できなかった理由 → 対策: 事後確認に業務の通信の試験を加える'],
  ], { bw: 220, gap: 62, bh: 38 }), '直接の原因・誤りが入った仕組み・検知できなかった理由を分ける');

  const useComplex = (() => {
    let s = '';
    s += dev(60, 70, 'pc', 'PC1', { sub: '10.2.10.21' }) + dev(220, 70, 'router', 'BR1') + dev(420, 70, 'fw', 'FW1') + dev(620, 70, 'server', 'SV1', { sub: '10.1.30.10' }) + dev(420, 180, 'server', 'DNS', { sub: '10.1.0.54' });
    s += wire(84, 70, 196, 70) + wire(244, 70, 392, 70) + wire(448, 70, 596, 70) + wire(420, 120, 420, 156);
    s += num(310, 52, 1, 'r') + lbl(310, 96, 'WAN IF err-disabled', { anchor: 'middle', fill: C.red }) + num(130, 120, 2, 'r') + t(146, 124, 'PC1 の DNS が旧 10.1.0.53', { size: 11, fill: C.red }) + num(520, 52, 3, 'r') + lbl(520, 96, 'ACL に BR1 がない', { anchor: 'middle', fill: C.red });
    s += table(20, 236, [40, 300, 340], [['#', '直したこと', '直した後の確認の結果'], ['1', 'BR1 の WAN IF の err-disabled を復旧', 'ping OK、ブラウザ NG（名前解決のエラー）'], ['2', 'DHCP の DNS オプションを 10.1.0.54 に', 'nslookup OK、ブラウザ NG（タイムアウト）'], ['3', 'FW1 の ACL に 10.2.10.0/24 → 443 を許可', '!PC1 のブラウザで SV1 のページを表示']], { size: 11, rh: 26 });
    return svg(720, 236 + 4 * 26 + 8, s, '原因が 3 つあった障害の対応の記録');
  })();

  lead('ts-complex', '複合障害は、1 つの症状の裏に原因が 2 つ以上ある障害です。原因を 1 つずつ直し、そのたびに症状の変化を確かめて記録し、最後に利用者の操作で復旧を確かめます。', [
    '1 つ目を直して症状が変わったなら、その修正は効いています。元に戻さずに次の原因を探します。', '複数の変更を同時に入れると、どれが効いたか分からず、不要な変更が残ります。', 'NW が正常でも、端末のキャッシュやアプリのセッションで利用者は使えないことがあります。', '再発防止は、直接の原因・誤りが入った仕組み・検知できなかった理由に分けて考えます。']);
  tag('ts-complex', '原因が複数あるとき', 'ts-complex:1');
  append('ts-complex', '1 つずつ直す', [{ fig: progress, memo: 'ts-complex:2', body: {
    need: '1 つ目を直しても「まだ見られない」と言われると、直し方が違ったと考えて元に戻し、正しい修正まで取り消してしまいます。',
    what: '1 つ直すたびに同じ確認（ping、名前解決、ブラウザ）を行い、エラーの種類が変わったかを記録します。エラーが次の段階に変わったら、前の修正は効いています。',
    result: 'ping NG → 名前解決 NG → 接続のタイムアウト → 表示 OK と進み、原因が 3 つあったことが記録から分かります。',
    check: '修正ごとに <code>ping</code>、<code>nslookup</code>、ブラウザでの接続の結果を記録します。',
  } }, { fig: simul, memo: 'ts-complex:3', body: {
    need: '早く直したいときほど、思い当たる変更をまとめて入れたくなります。',
    what: '複数の変更を同時に入れて直った場合、どの変更が効いたかが分かりません。効かなかった変更も、そのまま本番に残ります。',
    result: '不要だった MTU の変更が残り、1 か月後に別の通信の遅延の原因になります。障害報告書にも原因を書けません。',
    check: '変更の記録（<code>show archive log config all</code>）で、障害対応中に入った変更を洗い出し、不要なものを戻します。',
  } }]);
  append('ts-complex', 'ユーザの目線で確かめる', [{ fig: cacheFig, memo: 'ts-complex:4', body: {
    need: 'NW の機器の状態がすべて正常でも、利用者がまだ使えないことがあります。',
    what: '端末は DNS の応答や ARP を TTL・期限の間キャッシュします。サーバのアドレスが変わった後も、キャッシュが切れるまで古いアドレスに接続しに行きます。',
    result: 'PC1 で <code>ipconfig /flushdns</code> を行うと DNS に問い合わせ直し、新しいアドレスに接続できます。最後は利用者と同じ端末・同じ操作で確かめます。',
    check: '端末で <code>ipconfig /displaydns</code>（キャッシュの中身）、<code>nslookup web.example.jp</code>、<code>arp -a</code> を見ます。',
  } }]);
  after('ts-complex', 'ユーザの目線で確かめる', { h: '再発防止の分析', fig: whyTs, memo: 'ts-complex:5', body: {
    need: '直接の原因（ACL の行の順番）だけを直すと、同じ仕組みで別の設定の誤りがまた入ります。',
    what: '直接の原因、その誤りが入った仕組み（手で書き写した・レビューで見ていない）、検知できなかった理由（事後確認に業務の試験がない）に分け、それぞれに対策を付けます。',
    result: '手順書をコンフィグから生成する、事後確認に業務の通信の試験を加える、という仕組みの対策になります。',
    check: '対策がどの段の理由を除くものかを対応付け、担当と期日を付けて、完了を確かめます。',
  } });
  after('ts-complex', '再発防止の分析', { h: '使用例: 原因が 3 つあった障害', fig: useComplex, memo: 'ts-complex:6', body: {
    need: '拠点 BR1 の PC1 から本社の Web サーバ SV1 が見られない障害で、原因が 3 つ重なっていました。',
    what: 'BR1 の WAN IF の復旧、DHCP で配る DNS サーバの修正、FW1 の ACL の追加を、1 つずつ行い、そのたびに同じ確認をして記録しました。',
    result: '記録から、症状がどの修正でどう変わったかが分かり、障害報告書の時系列と原因をそのまま書けます。',
    check: '各修正の後の <code>ping</code>・<code>nslookup</code>・ブラウザの結果、FW1 の ACL の該当行のヒット数を見ます。',
  } });

  // ================================================================ ts-incident
  const reportTl = (() => {
    let s = '';
    const X = m => 60 + m * 10;
    s += wire(X(0), 90, X(60), 90, { c: 'k' });
    for (let m = 0; m <= 60; m += 10) s += wire(X(m), 86, X(m), 94, { c: 'k' }) + lbl(X(m), 110, (m === 60 ? '10:00' : '9:' + String(m).padStart(2, '0')), { anchor: 'middle' });
    s += `<circle cx="${X(5)}" cy="90" r="6" fill="${C.red}"/>` + t(X(5), 60, '9:05 発生', { size: 11.5, anchor: 'middle', fill: C.red });
    s += `<circle cx="${X(30)}" cy="90" r="6" fill="${C.green}"/>` + t(X(30), 60, '9:30 迂回で再開', { size: 11.5, anchor: 'middle', fill: C.green });
    [[15, '第 1 報', '影響・調査中・次回 9:45'], [45, '第 2 報', '迂回で復旧・原因は調査中・次回 11:00']].forEach(([m, h, c]) => { s += wire(X(m), 94, X(m), 140, { c: 'b' }) + box(X(m) - 60, 140, 200, 46, [h + '（9:' + m + '）', c], { c: 'b', size: 11 }); });
    s += arrow(X(15) + 30, 196, X(45) - 30, 196, { c: 'b', via: [[X(15) + 30, 210], [X(45) - 30, 210]] }) + t(X(30), 228, '第 1 報で約束した時刻に、第 2 報を出す', { size: 11.5, anchor: 'middle', fill: C.blue });
    return svg(720, 240, s, '状況連絡は決めた間隔で出す');
  })();

  const detour = (() => {
    let s = '';
    const X = m => 140 + m * 4.4;
    s += wire(X(0), 140, X(120), 140, { c: 'k' });
    for (let m = 0; m <= 120; m += 30) s += wire(X(m), 136, X(m), 144, { c: 'k' }) + lbl(X(m), 160, ['9:00', '9:30', '10:00', '10:30', '11:00'][m / 30], { anchor: 'middle' });
    s += t(20, 44, '迂回する', { size: 12, bold: true }) + bar(X(5), 28, X(30) - X(5), 26, [[1, 'r', '停止 25 分']]) + bar(X(30), 28, X(120) - X(30), 26, [[1, 'g', 'CORE2 経由で業務を再開']]);
    s += t(20, 104, '修正を待つ', { size: 12, bold: true }) + bar(X(5), 88, X(120) - X(5), 26, [[1, 'r', '停止が続く（交換品の到着は翌日）']]) + arrow(X(120), 101, X(120) + 30, 101, { c: 'r' }) + t(X(120) - 4, 80, '翌日まで', { size: 11, anchor: 'end', fill: C.red });
    s += t(20, 190, ['*原因の機器を直す前に、迂回・切り戻しで業務を戻す。原因の修正（RMA で交換）は業務を戻した後に行う', '迂回している間は冗長がないので、修正が終わるまで監視を強める'], { size: 11.5, lh: 21 });
    return svg(720, 230, s, '9:05 に CORE1 が故障したときの 2 つの進め方');
  })();

  const useInc = (() => {
    let s = '';
    const X = m => 150 + (m - 5) * 11.5;
    const lanes = ['指揮者', '調査', '連絡', '記録'];
    lanes.forEach((n, i) => { const y = 20 + i * 56; s += box(20, y, 100, 40, n, { c: 'k', bold: true, size: 12 }) + (i < 3 ? wire(130, y + 20, 700, y + 20, { c: 'w' }) : ''); });
    for (let m = 5; m <= 50; m += 5) s += lbl(X(m), 252, '9:' + String(m).padStart(2, '0'), { anchor: 'middle' });
    const ev = [[0, 8, 'P1 と判断・招集', 'b'], [0, 25, '迂回を決定', 'b'], [1, 12, 'CORE1 の故障を確認', 'k'], [1, 30, 'CORE2 経由に変更', 'g'], [2, 15, '第 1 報', 'b'], [2, 45, '第 2 報', 'b']];
    ev.forEach(([l, m, txt, c]) => { const y = 40 + l * 56; s += `<circle cx="${X(m)}" cy="${y}" r="6" fill="${({ b: C.blue, k: C.gray, g: C.green })[c]}"/>` + t(X(m) + 10, y - 8, txt, { size: 11, fill: ({ b: C.blue, k: C.ink, g: C.green })[c] }); });
    s += bar(X(5), 20 + 3 * 56 + 8, X(50) - X(5), 24, [[1, 'k', '時系列と判断を記録し続ける']]);
    return svg(720, 262, s, '役割ごとの動き（9:05 に CORE1 が故障）');
  })();

  lead('ts-incident', 'インシデント管理は、サービスの停止や品質低下が起きたときに、影響を判断し、体制を作り、利用者への影響をできるだけ早く小さくして平常の運用に戻すまでの進め方です（ITIL 4 の Incident Management）。', [
    '影響の大きさと緊急度から優先度を決め、必要な人を集めます。', '指揮者・調査・連絡・記録に役割を分け、指揮者は判断と連絡に専念します。', '原因が分かる前に、迂回・切り戻しで業務を戻します。', '状況連絡は、新しい情報がなくても決めた時刻に出します。']);
  tag('ts-incident', '障害対応の流れ', 'ts-incident:1');
  tag('ts-incident', '優先度', 'ts-incident:2');
  tag('ts-incident', '体制と役割', 'ts-incident:3');
  append('ts-incident', '状況連絡', [{ fig: reportTl, memo: 'ts-incident:4', body: {
    need: '連絡が途切れると、利用者や管理者からの問い合わせが調査担当に集まり、対応の手が止まります。',
    what: '各報に、影響・分かっていること・次に行うこと・次の連絡の時刻を書きます。次の報は、新しい情報がなくても約束した時刻に出します。',
    result: '利用者は次の連絡の時刻まで待てばよいと分かり、問い合わせが減ります。',
    check: '時系列の記録で、約束した時刻と実際に出した時刻を比べます。',
  } }]);
  append('ts-incident', '障害対応の流れ', [{ fig: detour, memo: 'ts-incident:5', body: {
    need: '原因の修正（機器の交換）を待っていると、交換品の到着まで業務が止まり続けます。',
    what: '迂回（経路を CORE2 に寄せる）や切り戻しで、原因が残ったまま業務を先に戻します。原因の修正は、業務を戻した後に計画して行います。',
    result: '業務の停止は 25 分で済みます。修正を待つと、交換品の到着の翌日まで止まります。',
    check: '迂回後に利用者の通信を確かめ、冗長がない状態であることを監視と関係者に伝えます。',
  } }]);
  after('ts-incident', '状況連絡', { h: '使用例: コアスイッチの故障', fig: useInc, memo: 'ts-incident:6', body: {
    need: '9:05、本社のコアスイッチ CORE1 の故障で、本社 300 名の業務システムが使えなくなりました。',
    what: '当番が影響を確認して P1 と判断し、指揮者を決めて調査 2 名・連絡 1 名を招集しました。指揮者は 9:25 に CORE2 への迂回を決め、連絡担当は 9:15 と 9:45 に状況を連絡しました。',
    result: '9:30 に業務が再開しました。CORE1 の交換は翌日に計画して行い、振り返りで検知から判断までの時間を見直します。',
    check: '記録担当の時系列で、各判断の時刻と連絡の時刻を確かめます。',
  } });
})();
