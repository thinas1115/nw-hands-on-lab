// 運用の図: docs/research/ops/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, term, termH, table, panels, flowV, ng, seq, bar, num, C } = NW.K;
  const L = id => NW.learn[id];
  const tag = NW.memoTag, append = NW.addPartsAfter, after = NW.addSecAfter;
  const lbl = (x, y, s, o = {}) => t(x, y, s, Object.assign({ size: 11, fill: C.sub }, o));
  const lead = (id, s, pts) => { L(id).lead = s + '<ul class="lead-pts">' + pts.map(p => `<li>${p}</li>`).join('') + '</ul>'; };
  // 役割タブ（仕組み・設計など）の節に memo だけを付ける
  const tabTag = (id, tab, h, m) => { const T = (NW.learnTab[id] || {})[tab], s = T && T.secs.find(x => x.h === h); if (s) s.memo = m; else console.warn('節が見つかりません:', id, tab, h); };

  // ================================================================ ops-monitor
  const monWhat = (() => {
    let s = '';
    s += dev(100, 50, 'switch', 'CORE1') + dev(100, 150, 'router', 'WAN-R') + dev(100, 280, 'fw', 'FW1');
    s += dev(380, 150, 'server', '監視サーバ NMS', { sub: '10.9.0.10' }) + dev(640, 150, 'pc', '運用者');
    s += wire(128, 56, 360, 140) + wire(128, 150, 358, 150) + wire(128, 274, 368, 168) + wire(404, 150, 614, 150);
    s += side(358, 150, 128, 150, { off: 14, c: 'b', trim: [8, 8] }) + t(243, 124, 'Get（UDP 161）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(128, 150, 358, 150, { off: 14, c: 'g', trim: [8, 8] }) + t(150, 184, '値（通信量・CPU・温度）', { size: 11.5, fill: C.green });
    s += side(404, 150, 614, 150, { off: -14, c: 'r', trim: [8, 8] }) + t(509, 124, '通知: WAN-R の利用率 92%', { size: 11.5, anchor: 'middle', fill: C.red });
    s += t(470, 222, ['監視サーバは 5 分ごとに値を取得して', '記録し、しきい値と比べる'], { size: 12, lh: 19 });
    return svg(720, 330, s, '監視サーバが機器から値を取り、異常を運用者に知らせる');
  })();

  const counterCalc = (() => {
    let s = '';
    s += wire(60, 120, 660, 120, { c: 'k' }) + wire(150, 112, 150, 128, { c: 'k' }) + wire(570, 112, 570, 128, { c: 'k' });
    s += lbl(150, 146, '10:00:00', { anchor: 'middle' }) + lbl(570, 146, '10:05:00', { anchor: 'middle' });
    s += box(50, 20, 200, 64, ['1 回目の取得', 'ifHCInOctets.3', '81,234,567,890'], { c: 'b', size: 11.5 }) + box(470, 20, 200, 64, ['2 回目の取得', 'ifHCInOctets.3', '84,984,567,890'], { c: 'b', size: 11.5 });
    s += wire(150, 84, 150, 112, { c: 'b', dash: true }) + wire(570, 84, 570, 112, { c: 'b', dash: true });
    s += arrow(160, 100, 560, 100, { c: 'k', start: true }) + t(360, 92, '差 3,750,000,000 バイト / 300 秒', { size: 12, anchor: 'middle', bold: true });
    s += t(40, 186, ['3,750,000,000 バイト × 8 ÷ 300 秒 = 100,000,000 bit/s = 100 Mbps', '*1 Gbps の IF なら 利用率 = 100 Mbps ÷ 1,000 Mbps = 10%', 'カウンタは機器の起動からの累計なので、1 回の値だけでは帯域は分からない'], { size: 12.5, lh: 24 });
    return svg(720, 250, s, 'カウンタの 2 回の取得値から利用率を計算する（Gi0/3、1 Gbps）');
  })();

  const redFig = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 176, heads: ['① 平常: Po1 は 2 本で 2 Gbps', '② Gi1/0/2 がダウン: 通信は続くが冗長が欠けている'], tones: ['g', 'r'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(110, y + 96, 'switch', 'CORE1') + dev(430, y + 96, 'switch', 'ACC1') + dev(630, y + 96, 'server', 'NMS');
      s += wire(138, y + 86, 402, y + 86, { c: 'g', w: 2.4 }) + lbl(270, y + 78, 'Gi1/0/1', { anchor: 'middle' });
      s += i ? wire(138, y + 106, 402, y + 106, { c: 'r', dash: true }) + ng(270, y + 112) : wire(138, y + 106, 402, y + 106, { c: 'g', w: 2.4 });
      s += lbl(i ? 316 : 270, y + 126, 'Gi1/0/2', { anchor: 'middle' }) + wire(458, y + 96, 610, y + 96);
      if (i) s += side(458, y + 96, 610, y + 96, { off: -14, c: 'r', trim: [8, 8] }) + t(534, y + 72, 'Trap linkDown', { size: 11.5, anchor: 'middle', fill: C.red });
      s += t(40, y + 162, i ? 'CORE1 と ACC1 の通信は Gi1/0/1 で続き、利用者は気付かない。NMS が Trap を受けて運用者に通知する' : '2 本に通信が分散される。1 本が切れても Po1 はダウンしない', { size: 11.5, fill: i ? C.red : C.green });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'LAG メンバが 1 本切れたときの通信と監視');
  })();

  const useMon = (() => {
    let s = '';
    s += dev(100, 60, 'switch', 'CORE1', { sub: '10.1.0.1' }) + dev(620, 60, 'server', 'NMS', { sub: '10.9.0.10' }) + wire(128, 60, 600, 60);
    s += side(600, 60, 128, 60, { off: 16, c: 'b', trim: [8, 8] }) + t(364, 32, 'GetBulk（SNMPv3 authPriv、5 分ごと、UDP 161）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(128, 60, 600, 60, { off: 16, c: 'r', trim: [8, 8] }) + t(364, 98, 'Trap linkDown / linkUp（UDP 162）', { size: 11.5, anchor: 'middle', fill: C.red });
    s += term(20, 136, 680, ['#CORE1(config)# snmp-server group NMS v3 priv', '#CORE1(config)# snmp-server user nmsuser NMS v3 auth sha <鍵> priv aes 128 <鍵>', '#CORE1(config)# snmp-server host 10.9.0.10 version 3 priv nmsuser', '#CORE1(config)# snmp-server enable traps snmp linkdown linkup'], { size: 11 });
    const y = 136 + termH(4) + 12;
    s += term(20, y, 680, ['#CORE1# show snmp host', '!Notification host: 10.9.0.10    udp-port: 162   type: trap', 'user: nmsuser    security model: v3 priv'], { size: 11 });
    return svg(720, y + termH(3) + 8, s, 'CORE1 を SNMPv3 でポーリングし、Trap を NMS に送る');
  })();

  lead('ops-monitor', '監視は、監視サーバが機器の応答・状態・統計値を定期的に取得し、しきい値を超えたときや機器から通知を受けたときに運用者へ知らせる仕組みです（SNMP は RFC 3411〜3418）。', [
    'ping は止まったかどうか、SNMP のポーリングは値の推移、Trap は状態の変化をその場で知る手段です。', 'SNMP のカウンタは累計値なので、利用率は 2 回の取得値の差から計算します。', '冗長構成の片系の故障は通信が止まらないので、監視項目に入れないと誰も気付きません。', 'しきい値は「何回続いたら通知するか」と通知先まで決めます。']);
  NW.addLearnIntro({ 'ops-monitor': [{ h: '監視とは', fig: monWhat, memo: 'ops-monitor:1', body: {
    need: '監視がないと、障害を利用者からの連絡で初めて知ることになり、対応の開始が遅れます。利用率やエラーが少しずつ増える変化にも気付けません。',
    what: '監視サーバ（NMS）は、機器に SNMP の Get を送って値（IF の通信量、CPU、温度）を定期的に取得し、記録します。取得した値をしきい値と比べ、超えたら運用者に通知します。',
    result: '障害や輻輳を利用者より先に知り、値の推移から障害の前兆（エラーの増加、利用率の上昇）にも気付けます。',
    check: '機器で <code>show snmp</code> を 2 回実行し、SNMP packets input / output が監視の間隔ごとに増えているかを見ます。増えていなければ、監視サーバからの Get が機器に届いていません。',
  } }] });
  tabTag('ops-monitor', 'mech', 'SNMP のメッセージ', 'ops-monitor:2');
  after('ops-monitor', '監視の 3 つの手段', { h: '利用率の計算', fig: counterCalc, memo: 'ops-monitor:3', body: {
    need: 'SNMP で取れる ifHCInOctets は「起動してから受信したバイト数の累計」です。この値をそのまま見ても、今どれだけ使われているかは分かりません。',
    what: '監視サーバは決めた間隔（例: 5 分）でカウンタを取得し、2 回の値の差を間隔の秒数で割って、bit/s に直します。',
    result: '差 3,750,000,000 バイトを 300 秒で割り 8 を掛けると 100 Mbps、1 Gbps の IF なら利用率 10% です。5 分の平均なので、数秒だけの輻輳は平らになります。',
    check: '機器では <code>show interfaces Gi0/3</code> の 5 minute input rate と比べます。10G 以上の IF は 64 bit の ifHCInOctets を取ります（32 bit の ifInOctets は約 3.4 秒で 0 に戻ります）。',
  } });
  append('ops-monitor', '冗長の欠損', [{ fig: redFig, memo: 'ops-monitor:4', body: {
    need: 'LAG のメンバや冗長ペアの片系が故障しても、通信は残りで続くので、利用者からの連絡は来ません。',
    what: 'メンバの Gi1/0/2 がダウンすると、ACC1 は linkDown の Trap を NMS に送ります。Po1 は Gi1/0/1 だけで通信を続け、帯域は 1 Gbps になります。',
    result: '監視で冗長の欠損を通知すると、次の故障で全断になる前に修理できます。監視項目にメンバの状態がないと、もう 1 本が切れたときに初めて気付きます。',
    check: '<code>show etherchannel summary</code> の Po1 のメンバのフラグ（P = バンドル中、D = ダウン）、監視サーバの Trap の受信履歴を見ます。',
  } }]);
  tag('ops-monitor', 'しきい値と通知', 'ops-monitor:5');
  after('ops-monitor', 'しきい値と通知', { h: '使用例: SNMPv3 でポーリングと Trap', fig: useMon, memo: 'ops-monitor:6', body: {
    need: 'コアスイッチ CORE1 の利用率と IF の状態を、監視サーバ NMS で監視します。コミュニティ名を平文で送らないよう SNMPv3 を使います。',
    what: 'CORE1 に SNMPv3 のグループ（authPriv）とユーザを作り、NMS を Trap の送信先にします。NMS は同じユーザ名・認証方式・暗号方式・鍵で 5 分ごとに GetBulk します。',
    result: 'NMS は CORE1 の IF ごとの利用率のグラフを作り、IF がダウンすると Trap ですぐに通知します。',
    check: 'CORE1 の <code>show snmp host</code> で Trap の送信先とユーザ、<code>show snmp user</code> で認証・暗号の方式を見ます。NMS からは <code>snmpwalk -v3 -l authPriv</code> で値が取れるかを確かめます。',
  } });

  // ================================================================ ops-log
  const logWhat = (() => {
    let s = '';
    s += dev(90, 50, 'router', 'BR1') + dev(90, 140, 'switch', 'CORE1') + dev(90, 230, 'fw', 'FW1') + dev(400, 140, 'server', 'syslog サーバ LOG1', { sub: '10.9.0.20' });
    s += wire(118, 56, 378, 132) + wire(118, 140, 378, 140) + wire(118, 224, 378, 148);
    s += side(118, 140, 378, 140, { off: 14, c: 'b', trim: [8, 8] }) + t(248, 172, 'syslog（UDP 514）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(470, 60, ['機器ごとのバッファは容量が小さく、', '再起動で消える。サーバに集めて', '保管し、全機器を時刻順に検索する'], { size: 12, lh: 19 });
    s += term(20, 290, 680, ['#LOG1 の検索結果（10:12〜10:13、全機器）', '10:12:03.118 CORE1 %PARSER-5-CFGLOG_LOGGEDCMD: User:ope1 logged command:ip ospf hello-interval 5', '!10:12:41.990 BR1   %OSPF-5-ADJCHG: Nbr 10.0.0.1 on Gi0/0 from FULL to DOWN, Dead timer expired', '10:12:42.004 FW1   %ASA-6-302014: Teardown TCP connection ... for outside:10.2.10.21/51344'], { size: 10.5 });
    return svg(720, 290 + termH(4) + 8, s, '機器が出来事を syslog サーバに送り、サーバに集めて保管する');
  })();

  const sevRange = (() => {
    const names = ['emergencies', 'alerts', 'critical', 'errors', 'warnings', 'notifications', 'informational', 'debugging'];
    let s = '';
    const row = (y, lvl, title) => {
      let r = t(20, y - 12, title, { size: 12.5, bold: true });
      names.forEach((n, i) => { const sent = i <= lvl; r += box(20 + i * 85, y, 80, 46, [String(i), n], { c: sent ? 'g' : 'w', size: 10.5, ink: sent ? C.green : C.sub }); });
      r += wire(20, y + 56, 20 + (lvl + 1) * 85 - 5, y + 56, { c: 'g', w: 2.4 }) + t(20 + (lvl + 1) * 85 / 2, y + 74, 'syslog サーバに送る（0〜' + lvl + '）', { size: 11.5, anchor: 'middle', fill: C.green });
      return r;
    };
    s += row(30, 6, 'logging trap informational（6）');
    s += row(150, 4, 'logging trap warnings（4）');
    s += t(20, 262, ['!warnings（4）にすると、%LINEPROTO-5-UPDOWN や %OSPF-5-ADJCHG（重大度 5）はサーバに届かない', '%LINK-3-UPDOWN（重大度 3）は届くので、IF のダウンは分かるがネイバーの切断の時刻が残らない'], { size: 12, lh: 21 });
    return svg(720, 300, s, '送るレベルを決めると、その値以下（数値が小さい）のメッセージだけが送られる');
  })();

  const timeSkew = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① FW1 の時計が 6 分 22 秒遅れている: FW1 の出来事が最初に見える', '② 全機器が NTP で同期: 実際の順序で並ぶ'], tones: ['r', 'g'] });
    let s = P.s;
    const rows = [
      [['時刻', '機器', 'メッセージ'], ['!10:08:41.302', '!FW1', '!%ASA-4-411002: Line protocol on Interface outside, changed state to down'], ['10:15:02.118', 'CORE1', '%LINK-3-UPDOWN: Interface Gi1/0/1, changed state to down'], ['10:15:02.140', 'BR1', '%OSPF-5-ADJCHG: Nbr 10.0.0.1 on Gi0/0 from FULL to DOWN']],
      [['時刻', '機器', 'メッセージ'], ['10:15:02.118', 'CORE1', '%LINK-3-UPDOWN: Interface Gi1/0/1, changed state to down'], ['10:15:02.140', 'BR1', '%OSPF-5-ADJCHG: Nbr 10.0.0.1 on Gi0/0 from FULL to DOWN'], ['10:15:03.302', 'FW1', '%ASA-4-411002: Line protocol on Interface outside, changed state to down']],
    ];
    P.ys.forEach((y, i) => { s += table(36, y + 40, [104, 64, 480], rows[i], { size: 10.5, rh: 24, hl: (r) => (i === 0 && r === 1 ? 'r' : null) }); });
    s += t(36, P.ys[0] + 152, '時刻順に並べると、FW1 の outside のダウンが原因に見える', { size: 11.5, fill: C.red });
    s += t(36, P.ys[1] + 152, '最初の出来事は CORE1 の Gi1/0/1 のダウンで、FW1 はその 1 秒後', { size: 11.5, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, '3 台のログを時刻順に並べる');
  })();

  const destLvl = (() => {
    let s = '';
    s += dev(90, 130, 'router', 'R1');
    const d = [[40, 'console（コンソール接続の端末）', 'logging console critical', '0〜2 だけ表示。多く出すと CPU を使う', 'a'], [130, 'buffered（機器内のメモリ）', 'logging buffered 64000 informational', '0〜6 を 64,000 バイトまで。古いものから上書き', 'k'], [220, 'trap（syslog サーバ LOG1）', 'logging trap informational', '0〜6 を UDP 514 で送る。サーバで保管・検索', 'b']];
    d.forEach(([y, h, cmd, note, c]) => {
      s += wire(118, 130, 300, y + 30, { c: 'k' }) + box(300, y, 400, 62, null, { c });
      s += t(312, y + 20, h, { size: 12, bold: true, halo: false }) + t(312, y + 38, cmd, { size: 11, mono: true, halo: false }) + t(312, y + 54, note, { size: 11, fill: C.sub, halo: false });
    });
    return svg(720, 300, s, '送り先ごとに、送るレベルを別に決める');
  })();

  const useLog = (() => {
    let s = '';
    s += dev(100, 60, 'router', 'R1', { sub: 'Lo0 10.0.0.11' }) + dev(620, 60, 'server', 'LOG1', { sub: '10.9.0.20' }) + wire(128, 60, 600, 60);
    s += side(128, 60, 600, 60, { off: -16, c: 'b', trim: [8, 8] }) + t(364, 32, 'syslog 送信元 10.0.0.11（Loopback0）、レベル 0〜6', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += term(20, 130, 680, ['#R1(config)# service timestamps log datetime msec localtime show-timezone', '#R1(config)# logging buffered 64000 informational', '#R1(config)# logging host 10.9.0.20', '#R1(config)# logging trap informational', '#R1(config)# logging source-interface Loopback0'], { size: 11 });
    const y = 130 + termH(5) + 12;
    s += term(20, y, 680, ['#R1# show logging', '    Console logging: level critical, 0 messages logged', '    Buffer logging:  level informational, 152 messages logged', '!    Trap logging: level informational, 158 message lines logged', '!        Logging to 10.9.0.20  (udp port 514, ...), 158 message lines logged,', '              0 message lines rate-limited, 0 message lines dropped-by-MD', '*Dec 20 10:15:02.118 JST: %LINK-3-UPDOWN: Interface Gi0/1, changed state to down'], { size: 11 });
    return svg(720, y + termH(7) + 8, s, 'R1 のログを Loopback0 から LOG1 に送る');
  })();

  lead('ops-log', 'syslog は、機器で起きた出来事（IF のダウン、ネイバーの切断、ログイン）を、時刻と重大度の付いたメッセージとして記録し、syslog サーバへ送る仕組みです（RFC 5424、UDP 514）。', [
    '1 行のログは 時刻・機能・重大度・種類・本文 でできています。', '重大度は 0（emergencies）〜7（debugging）で、送り先ごとに「どのレベルまで送るか」を決めます。', '機器内のバッファは再起動で消えるので、syslog サーバに集めて保管します。', '全機器の時計を NTP でそろえないと、ログを並べたときに順序が逆に見えます。']);
  NW.addLearnIntro({ 'ops-log': [{ h: 'syslog とは', fig: logWhat, memo: 'ops-log:1', body: {
    need: 'ログが機器の中にしかないと、機器の再起動で消え、複数の機器にまたがる障害で何が先に起きたかを追えません。',
    what: '各機器は出来事をメッセージにして、UDP 514 で syslog サーバに送ります。syslog サーバは機器ごと・時刻ごとに保管し、全機器を横断して検索できるようにします。',
    result: '障害の後でも、syslog サーバで時刻の範囲を指定して全機器のログを並べ、最初の出来事と、その前の設定変更を探せます。',
    check: '機器で <code>show logging</code> の Logging to 10.9.0.20 の行（送った数）、syslog サーバで送信元アドレスごとの受信を見ます。',
  } }] });
  tag('ops-log', 'ログの読み方', 'ops-log:2');
  append('ops-log', '重大度', [{ fig: sevRange, memo: 'ops-log:3', body: {
    need: '送るレベルを高く絞りすぎると、障害の調査に要るログがサーバに残りません。',
    what: '<code>logging trap</code> にレベルを指定すると、その値以下（数値が小さく重大な方）のメッセージだけが syslog サーバに送られます。',
    result: 'informational（6）なら 0〜6 が届きます。warnings（4）にすると、ネイバーの変化（重大度 5）が届かず、障害の時系列が追えません。',
    check: '<code>show logging</code> の Trap logging: level の値を見ます。',
  } }]);
  after('ops-log', 'ログの保管', { h: '時刻をそろえて並べる', fig: timeSkew, memo: 'ops-log:4', body: {
    need: '機器の時計がずれていると、ログを時刻順に並べたときに、後で起きた出来事が先に見えます。',
    what: 'ログの時刻は各機器の時計で付きます。NTP で全機器の時計を合わせ、時刻の形式（ミリ秒、タイムゾーン）もそろえると、別の機器のログを 1 つの時間軸に並べられます。',
    result: 'FW1 の時計が 6 分 22 秒遅れていると、FW1 のダウンが最初に見えます。NTP で同期すると、CORE1 の Gi1/0/1 のダウンが最初だと分かります。',
    check: '各機器で <code>show clock detail</code> の Time source is NTP を見ます。Cisco IOS ではログの時刻の前に * があれば、時計が同期していません。',
  } });
  append('ops-log', 'ログの保管', [{ fig: destLvl, memo: 'ops-log:5', body: {
    need: 'コンソールに大量のログを出すと CPU を使い、syslog サーバに送るレベルが低いと調査に要るログが残りません。',
    what: 'ログの送り先は console（コンソール）、monitor（SSH の画面）、buffered（機器内のメモリ）、trap（syslog サーバ）に分かれ、それぞれに送るレベルを設定します。',
    result: 'コンソールは重大なものだけ、バッファと syslog サーバは informational まで、と分けると、作業の画面を汚さずに調査用のログを残せます。',
    check: '<code>show logging</code> の Console logging / Buffer logging / Trap logging の各行の level を見ます。',
  } }]);
  after('ops-log', '時刻をそろえて並べる', { h: '使用例: ログをサーバに集める', fig: useLog, memo: 'ops-log:6', body: {
    need: 'ルータ R1 のログを、他の機器のログと一緒に syslog サーバ LOG1 で保管・検索できるようにします。',
    what: 'ミリ秒とタイムゾーン付きの時刻を付け、informational までを LOG1 に送ります。送信元を Loopback0 に固定し、経路が変わっても LOG1 から同じアドレスに見えるようにします。',
    result: 'R1 のログが 10.0.0.11 から LOG1 に届き、他の機器のログと時刻で並べられます。dropped の数が 0 なら、機器の中で送れずに失ったログはありません。',
    check: '<code>show logging</code> の Trap logging の level と Logging to 10.9.0.20 の行の message lines logged、dropped を見ます。',
  } });

  // ================================================================ ops-config
  const cfgPair = (y, run, start, o = {}) => box(40, y, 280, 70, null, { c: o.rc || 'w' }) + t(52, y + 18, 'running-config（メモリ）', { size: 11.5, bold: true, halo: false }) + t(52, y + 38, run, { size: 11, mono: true, lh: 16, halo: false })
    + box(400, y, 280, 70, null, { c: o.sc || 'w' }) + t(412, y + 18, 'startup-config（NVRAM）', { size: 11.5, bold: true, halo: false }) + t(412, y + 38, start, { size: 11, mono: true, lh: 16, halo: false });
  const noSave = (() => {
    const P = panels(3, { dir: 'v', h: 150, heads: ['① 作業: ACL を追加して確認 OK。write memory をしていない', '② 停電で再起動: 起動時は startup-config を読む', '③ 起動後: 追加した ACL がない'], tones: ['a', 'k', 'r'] });
    let s = P.s;
    s += cfgPair(P.ys[0] + 44, ['interface Gi0/1', ' ip access-group 120 in  ← 追加'], ['interface Gi0/1', ' （access-group の行なし）'], { rc: 'b' }) + t(40, P.ys[0] + 136, '動作は変わっているが、NVRAM の設定は作業前のまま', { size: 11.5, fill: C.amber });
    s += cfgPair(P.ys[1] + 44, ['（再起動で消える）'], ['interface Gi0/1', ' （access-group の行なし）']) + arrow(400, P.ys[1] + 79, 322, P.ys[1] + 79, { c: 'k' }) + t(361, P.ys[1] + 71, '読む', { size: 11, anchor: 'middle', fill: C.sub });
    s += cfgPair(P.ys[2] + 44, ['interface Gi0/1', '!（access-group の行なし）'], ['interface Gi0/1', ' （access-group の行なし）'], { rc: 'r' }) + t(40, P.ys[2] + 136, '作業で止めたはずの通信が、再起動の後また通る', { size: 11.5, fill: C.red });
    return svg(720, P.ys[2] + P.h + 8, s, '保存しないまま再起動すると、作業が消える');
  })();

  const copyVsReplace = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 176, heads: ['① copy flash:pre-change.cfg running-config（足すだけ）', '② configure replace flash:pre-change.cfg（置き換え）'], tones: ['r', 'g'] });
    let s = P.s;
    const col = (x, y, h, lines, c) => box(x, y, 196, 108, null, { c: c || 'w' }) + t(x + 10, y + 18, h, { size: 11.5, bold: true, halo: false }) + t(x + 10, y + 40, lines, { size: 10, mono: true, lh: 17, halo: false });
    P.ys.forEach((y, i) => {
      s += col(36, y + 40, '作業後の running', ['hostname R1', 'ntp server 10.9.0.123', 'ntp server 10.9.0.200', 'snmp-server community TEST RO']);
      s += col(262, y + 40, 'pre-change.cfg（作業前）', ['hostname R1', 'ntp server 10.9.0.123']);
      s += i ? col(488, y + 40, '結果の running', ['hostname R1', 'ntp server 10.9.0.123'], 'g') : col(488, y + 40, '結果の running', ['hostname R1', 'ntp server 10.9.0.123', '!ntp server 10.9.0.200', '!snmp-server community TEST RO'], 'r');
      s += arrow(458, y + 94, 484, y + 94, { c: 'k' });
      s += t(36, y + 166, i ? '差分を計算し、no ntp server 10.9.0.200 と no snmp-server community TEST を入れる。作業前と同じになる' : 'ファイルの行を今の設定に足すだけ。作業で足した 2 行は消えずに残る', { size: 11.5, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '作業前のファイルに戻すときの、copy と configure replace の違い');
  })();

  const confirmTl = (() => {
    const P = panels(2, { dir: 'v', arrow: false, heads: ['① 10 分以内に configure confirm を入力: 新しい設定のまま', '② 管理の通信が切れて入力できない: 10 分後に元の設定に戻る'], tones: ['g', 'a'], h: 160 });
    let s = P.s;
    const sc = 56, x0 = 60;
    P.ys.forEach((y, i) => {
      const yy = y + 86;
      s += wire(x0, yy, x0 + 11 * sc, yy, { c: 'k' });
      for (let m = 0; m <= 11; m++) s += wire(x0 + m * sc, yy - 4, x0 + m * sc, yy + 4, { c: 'k' }) + (m % 2 === 0 ? lbl(x0 + m * sc, yy + 20, '22:' + String(m).padStart(2, '0'), { anchor: 'middle' }) : '');
      s += num(x0, yy - 22, 1, 'k') + t(x0 + 16, yy - 34, 'configure replace flash:new.cfg time 10', { size: 11, mono: true });
      if (i === 0) s += num(x0 + 4 * sc, yy - 22, 2, 'g') + t(x0 + 4 * sc + 16, yy - 18, 'configure confirm（22:04）', { size: 11, mono: true, fill: C.green }) + t(40, y + 144, '確認が済んだ時点で confirm を入れる。タイマが止まり、new.cfg のまま動き続ける', { size: 11.5, fill: C.green });
      else s += ng(x0 + 3 * sc, yy - 14) + t(x0 + 3 * sc + 14, yy - 18, 'SSH が切れた', { size: 11, fill: C.red }) + num(x0 + 10 * sc, yy - 22, 2, 'a') + t(x0 + 10 * sc - 12, yy - 34, '22:10 元の設定に戻る', { size: 11, anchor: 'end', fill: C.amber }) + t(40, y + 144, '自分の変更で管理の通信が切れても、現地に行かずに 10 分後に元の設定に戻る', { size: 11.5, fill: C.amber });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'configure replace の time と configure confirm');
  })();

  const useCfg = (() => {
    let s = '';
    s += dev(100, 50, 'router', 'R1') + dev(620, 50, 'server', 'BK1', { sub: '10.9.0.30' }) + wire(128, 50, 600, 50);
    s += side(128, 50, 600, 50, { off: -16, c: 'b', trim: [8, 8] }) + t(364, 24, '外部のバックアップ（SCP、毎日）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += term(20, 110, 680, ['#R1(config)# archive', '#R1(config-archive)#  path flash:archive/R1-cfg', '#R1(config-archive)#  write-memory', '#R1(config-archive)#  time-period 1440'], { size: 11 });
    let y = 110 + termH(4) + 10;
    s += term(20, y, 680, ['#R1# show archive', 'The maximum archive configurations allowed is 10.', 'The next archive file will be named flash:archive/R1-cfg-3', ' Archive #  Name', '   1        flash:archive/R1-cfg-1', '!   2        flash:archive/R1-cfg-2 <- Most Recent'], { size: 11 });
    y += termH(6) + 10;
    s += term(20, y, 680, ['#R1# show archive config differences flash:pre-0101.cfg system:running-config', 'Contextual Config Diffs:', '+ntp server 10.9.0.124'], { size: 11 });
    return svg(720, y + termH(3) + 8, s, 'R1 の設定を機器内と外部サーバに残す');
  })();

  tag('ops-config', '3 つの設定', 'ops-config:1');
  append('ops-config', '3 つの設定', [{ fig: noSave, memo: 'ops-config:2', body: {
    need: '設定コマンドは入力した時点で動作に反映されるので、保存していないことに作業中は気付きません。',
    what: '入力した設定は running-config（メモリ）にだけ入ります。機器は起動時に startup-config（NVRAM）を読み込むので、<code>write memory</code> をしないまま再起動すると、作業前の設定で起動します。',
    result: '停電や障害の再起動の後に、作業で入れた ACL が消え、止めたはずの通信が再び通ります。作業の最後に保存し、保存したことを確かめます。',
    check: '<code>show running-config | include access-group</code> と <code>show startup-config | include access-group</code> を比べます。<code>show archive config differences nvram:startup-config system:running-config</code> で未保存の差分が出ます。',
  } }]);
  tag('ops-config', '差分', 'ops-config:3');
  append('ops-config', '切り戻し', [{ fig: copyVsReplace, memo: 'ops-config:4', body: {
    need: '作業前に保存したファイルで切り戻したのに、作業で足した設定が残っていることがあります。',
    what: '<code>copy ファイル running-config</code> は、ファイルの行を今の設定に足すだけです。<code>configure replace</code> は今の設定とファイルの差分を計算し、足りない行を入れ、余分な行を no で消します。',
    result: 'copy では作業で足した ntp server 10.9.0.200 と snmp-server community TEST が残ります。configure replace なら作業前と同じ設定に戻ります。',
    check: '切り戻しの後に <code>show archive config differences flash:pre-change.cfg system:running-config</code> を実行し、差分が出ないことを見ます。',
  } }, { fig: confirmTl, memo: 'ops-config:5', body: {
    need: 'リモートから管理の経路にかかわる設定を変えると、自分の SSH が切れて元に戻せなくなることがあります。',
    what: '<code>configure replace ファイル time 分</code> は、指定した時間内に <code>configure confirm</code> が入力されなければ、置き換える前の設定に自動で戻します。',
    result: '管理の通信が切れても、10 分後に元の設定に戻り、再び SSH で入れます。確認が済んだら confirm を入れて新しい設定を確定します。',
    check: '時間が来て元の設定に戻ったときは、%ARCHIVE_DIFF で始まるログが出ます。戻った後に <code>show running-config</code> で、置き換える前の設定になっているかを見ます。',
  } }]);
  after('ops-config', '切り戻し', { h: '使用例: archive と外部のバックアップ', fig: useCfg, memo: 'ops-config:6', body: {
    need: 'ルータ R1 の設定を、変更のたびに世代で残し、機器が故障しても戻せるようにします。',
    what: 'archive で write memory のたびと 1 日 1 回（1440 分）に機器内の flash に世代を残し、外部のバックアップサーバ BK1 にも毎日 SCP で保存します。作業前には別名で保存し、作業後に差分を取ります。',
    result: '機器内に最大 10 世代、BK1 に日ごとの設定が残ります。作業の差分は + の行（ntp server 10.9.0.124 を足した）だけで、意図した変更だけが入ったと分かります。',
    check: '<code>show archive</code> の世代の一覧と Most Recent、<code>show archive config differences</code> の + と − の行を見ます。',
  } });

  // ================================================================ ops-change
  const prePost = (() => {
    let s = '';
    s += t(20, 16, '事前（21:55）', { size: 12.5, bold: true }) + t(370, 16, '事後（22:20）', { size: 12.5, bold: true });
    const pre = ['#CORE1# show ip ospf neighbor', 'Neighbor ID   Pri State     Interface', '10.0.0.2        1 FULL/DR   Gi1/0/1', '10.0.0.11       1 FULL/DR   Gi1/0/11', '10.0.0.12       1 FULL/DR   Gi1/0/12'];
    const post = ['#CORE1# show ip ospf neighbor', 'Neighbor ID   Pri State     Interface', '10.0.0.2        1 FULL/DR   Gi1/0/1', '10.0.0.11       1 FULL/DR   Gi1/0/11', ''];
    s += term(20, 26, 330, pre, { size: 10.5 }) + term(370, 26, 330, post, { size: 10.5 });
    s += box(372, 102, 326, 17, null, { c: 'r' }) + t(380, 26 + 20 + 4 * 17, '（10.0.0.12 の行がない）', { size: 11, fill: C.red, halo: false });
    s += t(20, 150, ['*同じコマンドの出力を並べ、行の数と値を比べる: ネイバー 3 → 2', '!10.0.0.12（BR2）とのネイバーが作業で切れている。「通信できた」だけの確認では見落とす', '作業で変わるはずの値（今回は経路のコスト）と、変わらないはずの値（ネイバー数）を分けて書いておく'], { size: 12, lh: 22 });
    return svg(720, 222, s, '事前と事後の出力を比べて判定する');
  })();

  const chgTypes = (() => {
    let s = '';
    const lane = (y, name, c, items, note) => {
      let r = box(20, y, 110, 40, name, { c, bold: true, size: 12 });
      items.forEach(([n, cc], i) => { r += box(160 + i * 110, y + 4, 96, 32, n, { c: cc || 'w', size: 11 }); if (i) r += arrow(160 + i * 110 - 14, y + 20, 160 + i * 110 - 2, y + 20, { c: 'k' }); });
      return r + t(160, y + 58, note, { size: 11, fill: C.sub });
    };
    s += lane(10, '標準変更', 'k', [['起票'], ['作業'], ['記録']], '事前に承認された定型の作業（アクセスポートの VLAN 変更など）。手順書のひな形どおりに行う');
    s += lane(100, '通常変更', 'b', [['起票'], ['レビュー', 'b'], ['承認（CAB）', 'b'], ['作業'], ['記録']], '1 件ずつ影響と手順をレビューし、変更諮問委員会（CAB）で承認してから作業する');
    s += lane(190, '緊急変更', 'a', [['責任者が承認', 'a'], ['作業'], ['事後レビュー', 'a'], ['記録']], '障害の復旧に必要で待てない変更。手続きを短くし、レビューと記録を後で行う');
    return svg(720, 260, s, '変更の種類ごとの手続き');
  })();

  const useChg = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 200, heads: ['① 事前: Gi0/0 のコスト 10。本社へは主回線を通る', '② 事後: Gi0/0 のコスト 100。本社へは副回線を通る'], tones: ['k', 'b'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(90, y + 90, 'router', 'BR1') + dev(600, y + 90, 'router', 'HQ-R1');
      s += wire(114, y + 80, 576, y + 80, { c: i ? 'k' : 'b', w: i ? 1.8 : 3, via: [[160, y + 52], [530, y + 52]] }) + wire(114, y + 100, 576, y + 100, { c: i ? 'b' : 'k', w: i ? 3 : 1.8, via: [[160, y + 128], [530, y + 128]] });
      s += lbl(345, y + 44, 'Gi0/0 主回線（コスト ' + (i ? '100' : '10') + '）  対向 10.255.1.1', { anchor: 'middle' }) + lbl(345, y + 146, 'Gi0/1 副回線（コスト 50）  対向 10.255.2.1', { anchor: 'middle' });
      s += term(36, y + 156, 648, ['#BR1# traceroute 10.1.30.10 source Gi0/2', i ? '!  1 10.255.2.1   2 10.1.0.1   3 10.1.30.10' : '  1 10.255.1.1   2 10.1.0.1   3 10.1.30.10'], { size: 10.5 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'BR1 の OSPF コストを変えて、経路を副回線に寄せる');
  })();

  tag('ops-change', '変更作業の流れ', 'ops-change:1');
  append('ops-change', '事前と事後の比較', [{ fig: prePost, memo: 'ops-change:2', body: {
    need: '作業後の確認が「通信できた」だけだと、作業で起きた別の変化（ネイバーの切断、経路の減少）を見落とします。',
    what: '事前と事後に同じコマンドを実行して出力を保存し、行の数と値を並べて比べます。作業で変わるはずの値と、変わらないはずの値を手順書に分けて書いておきます。',
    result: 'ネイバーが 3 から 2 に減ったことが分かり、作業の影響で BR2 とのネイバーが切れたと判断できます。判断時刻の前なら切り戻せます。',
    check: '保存した 2 つの出力を diff で比べます。ネイバー数、<code>show ip route summary</code> の経路数、<code>show interfaces status</code> の connected の数を見ます。',
  } }]);
  tag('ops-change', '作業枠と切り戻し', 'ops-change:3');
  after('ops-change', '作業枠と切り戻し', { h: '変更の種類と手続き', fig: chgTypes, memo: 'ops-change:4', body: {
    need: 'すべての変更を同じ手続きで扱うと、定型の小さな変更が承認待ちで溜まり、大きな変更のレビューに時間を使えません。',
    what: 'ITIL では変更を、事前承認済みの標準変更、1 件ずつレビュー・承認する通常変更、障害対応などで手続きを短くする緊急変更に分けます。',
    result: '定型の作業は手順書のひな形で速く行い、影響の大きい変更にレビューの時間を使えます。緊急変更は後で必ずレビューと記録をします。',
    check: '変更の記録で、種類ごとの件数と、緊急変更の事後レビューが済んでいるかを見ます。',
  } });
  after('ops-change', '変更の種類と手続き', { h: '使用例: OSPF のコスト変更', fig: useChg, memo: 'ops-change:5', body: {
    need: '主回線の工事の前に、拠点 BR1 から本社への経路を副回線に寄せます。作業枠は 22:00〜24:00、切り戻しの判断は 23:30 です。',
    what: '手順書に、事前確認（<code>show ip ospf neighbor</code>、<code>show ip route 10.1.0.0</code>、traceroute）、作業（Gi0/0 に <code>ip ospf cost 100</code>）、事後確認（事前と同じコマンド）、切り戻し（<code>ip ospf cost 10</code>）を書きます。',
    result: '事後の traceroute の 1 ホップ目が 10.255.1.1 から 10.255.2.1 に変わり、経路が副回線に移ったと事前の出力と比べて判定できます。',
    check: '事前と事後の traceroute の 1 ホップ目、<code>show ip route 10.1.30.10</code> の出口 IF（Gi0/1）を見ます。ネイバー数が変わっていないことも見ます。',
  } });

  // ================================================================ ops-auto
  const autoWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 210, heads: ['① 手作業: 1 台ずつログインして同じコマンドを入力する', '② 自動化: 管理サーバから全台に同じ手順を実行する'], tones: ['a', 'g'] });
    let s = P.s;
    const sws = ['ACC1', 'ACC2', 'ACC3', 'ACC20'];
    P.ys.forEach((y, i) => {
      s += dev(100, y + 110, i ? 'server' : 'pc', i ? '管理サーバ' : '運用者', { sub: i ? 'Ansible' : '' });
      sws.forEach((n, k) => {
        const yy = y + 52 + k * 42;
        s += dev(540, yy, 'switch', '') + t(580, yy + 4, n, { size: 11.5, bold: true });
        if (k === 3) s += t(540, yy - 18, '…', { size: 14, anchor: 'middle', fill: C.sub });
        s += wire(i ? 124 : 126, y + 110, 512, yy, { c: i ? 'g' : (k === 2 ? 'r' : 'k'), dash: !i });
      });
      if (!i) s += t(622, y + 140, '!入力の誤り', { size: 11 }) + t(40, y + 196, '20 台で 20 回入力する。1 台だけ打ち間違える・1 台抜ける、が起きる', { size: 11.5, fill: C.amber });
      else s += t(40, y + 196, '同じプレイブックで全台に同じ設定が入る。結果は台ごとに changed / ok / failed で返る', { size: 11.5, fill: C.green });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '多数の機器への同じ作業');
  })();

  const idem = (() => {
    let s = '';
    s += t(20, 16, '1 回目の実行', { size: 12.5, bold: true }) + t(370, 16, '2 回目の実行（同じプレイブック）', { size: 12.5, bold: true });
    s += term(20, 26, 330, ['TASK [cisco.ios.ios_ntp_global]', '!changed: [ACC1]', 'ok: [ACC2]', '', 'PLAY RECAP', 'ACC1 : ok=1 changed=1 failed=0', 'ACC2 : ok=1 changed=0 failed=0'], { size: 10.5 });
    s += term(370, 26, 330, ['TASK [cisco.ios.ios_ntp_global]', 'ok: [ACC1]', 'ok: [ACC2]', '', 'PLAY RECAP', 'ACC1 : ok=1 changed=0 failed=0', 'ACC2 : ok=1 changed=0 failed=0'], { size: 10.5 });
    s += t(20, 182, ['*resource モジュールは今の設定と比べ、違うときだけ設定を入れる（changed）。同じなら何もしない（ok）', 'ACC2 は 1 回目からすでに同じ設定だったので ok。2 回目は全台 ok で、changed=0 なら設定がそろっている', '!command モジュールでコマンドを流すと、毎回 changed になり、差があったかが分からない'], { size: 12, lh: 22 });
    return svg(720, 252, s, '冪等性: 同じプレイブックを 2 回実行したときの結果');
  })();

  const useAuto = (() => {
    let s = '';
    s += dev(90, 70, 'server', '管理サーバ', { sub: '10.9.0.40' });
    ['ACC1', 'ACC2', 'ACC20'].forEach((n, k) => { const y = 30 + k * 40; s += dev(560, y, 'switch', '') + t(600, y + 4, n, { size: 11.5, bold: true }) + wire(114, 70, 532, y, { c: k ? 'k' : 'b', dash: !!k }); });
    s += t(300, 22, '① --limit ACC1 で試す', { size: 11.5, fill: C.blue }) + t(300, 140, '② 確認後 --limit access で残りへ', { size: 11.5, fill: C.sub });
    s += term(20, 160, 680, ['- hosts: access', '  gather_facts: no', '  tasks:', '    - cisco.ios.ios_ntp_global:', '        config:', '          servers:', '            - server: 10.9.0.123', '        state: merged'], { size: 11 });
    const y = 160 + termH(8) + 10;
    s += term(20, y, 680, ['#$ ansible-playbook ntp.yml --limit ACC1 --check --diff', '!changed: [ACC1] => commands: ["ntp server 10.9.0.123"]', 'ACC1 : ok=1 changed=1 unreachable=0 failed=0'], { size: 11 });
    return svg(720, y + termH(3) + 8, s, 'NTP サーバの設定を拠点のスイッチ 20 台に入れる');
  })();

  lead('ops-auto', '自動化は、機器への設定投入や情報収集を、スクリプトやツール（Ansible、Python）から多数の機器に同じ手順で実行することです。接続には SSH の CLI、NETCONF（RFC 6241）、RESTCONF（RFC 8040）を使います。', [
    '多数の機器への同じ作業で、打ち間違いや対象の漏れをなくします。', '誤った設定も全台に一斉に入るので、--check で差分を見て、1 台で試してから広げます。', 'resource モジュールは今の設定と比べて差があるときだけ変更し、changed / ok で返します（冪等性）。', 'NETCONF の candidate と commit で、複数の変更をまとめて反映できます。']);
  NW.addLearnIntro({ 'ops-auto': [{ h: '自動化とは', fig: autoWhat, memo: 'ops-auto:1', body: {
    need: '拠点のスイッチ 20 台に同じ設定を入れる作業を手で行うと、1 台だけ打ち間違える、1 台抜ける、が起きます。全台の情報を集めるのにも時間がかかります。',
    what: '管理サーバから、対象の機器の一覧（インベントリ）と手順（プレイブック）を元に、全台に SSH で接続して同じ手順を実行します。',
    result: '全台に同じ設定が入り、台ごとの結果（changed / ok / failed）が一覧で返ります。失敗した機器だけを調べればよくなります。',
    check: 'Ansible の実行結果の PLAY RECAP で、台ごとの ok・changed・unreachable・failed の数を見ます。',
  } }] });
  tag('ops-auto', 'Ansible の構成', 'ops-auto:2');
  after('ops-auto', 'Ansible の構成', { h: '冪等性（changed と ok）', fig: idem, memo: 'ops-auto:3', body: {
    need: '同じ作業を何度実行しても結果が同じでないと、途中で失敗したときにやり直せず、今の設定がそろっているかも確かめられません。',
    what: 'ios_ntp_global のような resource モジュールは、機器の今の設定を読み、プレイブックの値と違うときだけ設定を入れます。入れたら changed、同じなら ok を返します。',
    result: '2 回目の実行で全台が changed=0 なら、全台の設定がプレイブックとそろっています。途中で失敗しても、同じプレイブックを流し直せます。',
    check: 'PLAY RECAP の changed の数を見ます。2 回目に changed が出る機器は、設定がプレイブックとずれ続けています。',
  } });
  tag('ops-auto', '安全に流す手順', 'ops-auto:4');
  tabTag('ops-auto', 'mech', 'NETCONF のやり取り', 'ops-auto:5');
  after('ops-auto', 'まずは情報収集から', { h: '使用例: NTP の設定を 20 台に入れる', fig: useAuto, memo: 'ops-auto:6', body: {
    need: '拠点のスイッチ ACC1〜ACC20 に、同じ NTP サーバの設定を入れます。',
    what: 'インベントリのグループ access に 20 台を入れ、ios_ntp_global モジュールで NTP サーバ 10.9.0.123 を merged で設定するプレイブックを書きます。最初に <code>--limit ACC1 --check --diff</code> で入るコマンドを確かめ、ACC1 で実行・確認してから残りに広げます。',
    result: '入るコマンドは ntp server 10.9.0.123 の 1 行だけだと事前に分かります。全台に実行した後、設定済みの機器は ok、入れた機器は changed になります。',
    check: '実行結果の changed / ok の数と、機器で <code>show running-config | include ntp server</code>、<code>show ntp associations</code> を見ます。',
  } });

  // ================================================================ ops-capture
  const capWhat = (() => {
    let s = '';
    s += dev(80, 60, 'pc', 'PC1', { sub: '10.1.10.21' }) + dev(340, 60, 'switch', 'SW1') + dev(620, 60, 'server', 'SV1', { sub: '10.1.30.10' }) + dev(340, 170, 'pc', '解析用 PC', { sub: 'Wireshark' });
    s += wire(104, 60, 312, 60) + wire(368, 60, 600, 60) + wire(340, 106, 340, 146, { c: 'b', dash: true });
    s += side(104, 60, 312, 60, { off: -16, c: 'b', trim: [8, 8] }) + side(368, 60, 600, 60, { off: -16, c: 'b', trim: [8, 8] }) + t(220, 30, '通信', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(352, 118, '複製（SPAN）', { size: 11.5, fill: C.blue });
    s += table(20, 230, [44, 90, 110, 110, 326], [['No.', '時刻', '送信元', '宛先', '情報'], ['1', '0.000000', '10.1.10.21', '10.1.30.10', '51344 → 443 [SYN]'], ['2', '0.001210', '10.1.30.10', '10.1.10.21', '443 → 51344 [SYN, ACK]'], ['3', '0.001300', '10.1.10.21', '10.1.30.10', '51344 → 443 [ACK]']], { size: 11, rh: 24 });
    return svg(720, 230 + 4 * 24 + 8, s, '流れているパケットを複製して記録し、解析する');
  })();

  const fwInOut = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 186, heads: ['① FW1 が NAT で送信元を変える: 内側と外側で見えるアドレスが違う', '② FW1 が破棄する: 内側には SYN があり、外側にはない'], tones: ['b', 'r'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 80, 'pc', 'PC1') + dev(360, y + 80, 'fw', 'FW1') + dev(640, y + 80, 'server', 'Web');
      s += wire(104, y + 80, 332, y + 80) + wire(388, y + 80, 616, y + 80, i ? { c: 'k', dash: true } : {});
      s += num(220, y + 104, 1, 'k') + num(500, y + 104, 2, 'k');
      s += side(104, y + 80, 332, y + 80, { off: -14, c: 'b', trim: [8, 8] }) + (i ? '' : side(388, y + 80, 616, y + 80, { off: -14, c: 'b', trim: [8, 8] }));
      if (i) s += ng(400, y + 70);
      s += t(40, y + 140, i ? ['① 10.1.10.21 → 203.0.113.80:443 [SYN] が 3 回（再送）'] : ['① 送信元 10.1.10.21:51344 → 203.0.113.80:443'], { size: 11.5 });
      s += t(380, y + 140, i ? ['!② 何も見えない'] : ['② 送信元 203.0.113.2:1025 → 203.0.113.80:443'], { size: 11.5 });
      s += t(40, y + 170, i ? 'FW1 の手前までは届いている。FW1 のポリシーかログで、破棄した理由を見る' : '外側だけで取ると、どの PC の通信かが分からない。両側で取って NAT の変換表と合わせる', { size: 11.5, fill: i ? C.red : C.blue });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'FW1 の内側（①）と外側（②）で同時に取る');
  })();

  const tcpStop = (() => {
    const P = panels(3, { dir: 'v', arrow: false, h: 168, heads: ['① SYN だけが再送される: 応答が返ってこない', '② RST が返る: 相手のポートが閉じている', '③ 確立後、大きいデータだけ再送が続く'], tones: ['r', 'r', 'a'] });
    let s = P.s;
    const A = [['クライアント', 120], ['サーバ', 450]];
    s += seq(A, [['クライアント', 'サーバ', 'SYN', 'b', { x: true }], ['クライアント', 'サーバ', 'SYN（1 秒後に再送）', 'b', { x: true }], ['クライアント', 'サーバ', 'SYN（さらに 2 秒後）', 'b', { x: true }]], { y: P.ys[0] + 36, gap: 28 });
    s += t(540, P.ys[0] + 100, ['途中の FW・ACL で', '止められている、', '経路がない'], { size: 11.5, lh: 18, fill: C.red });
    s += seq(A, [['クライアント', 'サーバ', 'SYN', 'b'], ['サーバ', 'クライアント', 'RST, ACK', 'r']], { y: P.ys[1] + 36, gap: 28 });
    s += t(540, P.ys[1] + 90, ['サービスが止まって', 'いる・ポート番号の', '誤り。FW が RST を', '返す設定もある'], { size: 11.5, lh: 18, fill: C.red });
    s += seq(A, [['クライアント', 'サーバ', 'SYN / SYN,ACK / ACK（確立）', 'g'], ['クライアント', 'サーバ', 'データ 1460 バイト', 'b', { x: true }], ['クライアント', 'サーバ', '同じデータを再送', 'b', { x: true }]], { y: P.ys[2] + 36, gap: 28 });
    s += t(540, P.ys[2] + 100, ['途中の MTU が小さく、', '大きいパケットだけ', '届かない'], { size: 11.5, lh: 18, fill: C.amber });
    return svg(720, P.ys[2] + P.h + 8, s, 'TCP の確立がどこで止まるか');
  })();

  const useCap = (() => {
    let s = '';
    s += dev(100, 60, 'server', 'SV1', { sub: '10.1.30.10' }) + dev(360, 60, 'switch', 'ACC1') + dev(620, 60, 'pc', '解析用 PC');
    s += wire(124, 60, 332, 60) + wire(388, 60, 596, 60, { c: 'b', dash: true });
    s += lbl(300, 50, 'Gi1/0/10', { anchor: 'end' }) + lbl(400, 50, 'Gi1/0/48') + side(388, 60, 596, 60, { off: 16, c: 'b', trim: [10, 8] }) + t(492, 96, '送受信の複製', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += term(20, 130, 680, ['#ACC1(config)# monitor session 1 source interface Gi1/0/10 both', '#ACC1(config)# monitor session 1 destination interface Gi1/0/48'], { size: 11 });
    let y = 130 + termH(2) + 10;
    s += term(20, y, 680, ['#ACC1# show monitor session 1', 'Session 1', '---------', 'Type                     : Local Session', 'Source Ports             :', '!    Both                 : Gi1/0/10', '!Destination Ports        : Gi1/0/48'], { size: 11 });
    y += termH(7) + 10;
    s += t(20, y + 14, 'Wireshark の表示フィルタ', { size: 12, bold: true }) + term(20, y + 22, 680, ['ip.addr==10.1.30.10 && tcp.port==443', 'tcp.analysis.retransmission'], { size: 11 });
    return svg(720, y + 22 + termH(2) + 8, s, 'サーバ SV1 の通信を ACC1 の SPAN で取る');
  })();

  lead('ops-capture', 'パケットキャプチャは、伝送路を流れるパケットを複製して記録し、ヘッダと内容を解析して通信の状態を確かめる方法です（Wireshark・tcpdump、スイッチでは SPAN）。', [
    'スイッチの通信は宛先のポートにしか出ないので、SPAN で複製を解析用のポートに送ります。', '取った場所を通ったパケットしか見えません。FW の内側と外側のように、区間の両端で取って比べます。', 'TCP の確立がどこで止まるか（SYN だけ / RST / 再送）で、原因の見当が付きます。', '重複 ACK と再送が見えたら、その前でパケットが失われています。']);
  NW.addLearnIntro({ 'ops-capture': [{ h: 'パケットキャプチャとは', fig: capWhat, memo: 'ops-capture:1', body: {
    need: '「つながらない」「遅い」の原因が NW か端末かサーバかを、設定や show の出力だけで判断できないことがあります。',
    what: 'スイッチの SPAN などで通信の複製を解析用 PC に送り、Wireshark でパケットを 1 つずつ記録します。送信元・宛先・ポート・TCP のフラグと時刻が分かります。',
    result: '実際に流れたパケットを見て、要求が届いているか、応答が返っているか、再送が起きているかを確かめられます。',
    check: 'Wireshark の一覧の No.・時刻・送信元・宛先・情報の列、統計 → 会話（Conversations）で通信相手ごとの量を見ます。',
  } }] });
  tag('ops-capture', 'SPAN', 'ops-capture:2');
  after('ops-capture', 'SPAN', { h: '取る場所で見えるもの', fig: fwInOut, memo: 'ops-capture:3', body: {
    need: '片側だけで取ると、パケットが FW で止められたのか、相手が応答しないのかを区別できません。NAT の後ろでは、どの端末の通信かも分かりません。',
    what: 'FW1 の内側（①）と外側（②）で同時に取り、同じ通信を両方で探します。NAT の通信は、内側の送信元と外側の送信元を FW の変換表で対応付けます。',
    result: '内側に SYN があり外側にない場合は、FW1 が破棄しています。両方にあれば FW1 は通していて、その先を調べます。',
    check: '両側のキャプチャで、同じ時刻の同じ宛先ポートのパケットを探します。FW1 では破棄のログと NAT の変換表（<code>show xlate</code> など）を見ます。',
  } });
  append('ops-capture', 'TCP の流れ', [{ fig: tcpStop, memo: 'ops-capture:4', body: {
    need: '「つながらない」だけでは、どこを調べればよいかが決まりません。',
    what: 'TCP は SYN → SYN,ACK → ACK で接続を作ります。応答がない SYN は 1 秒、2 秒…と間隔を延ばして再送され、閉じたポートには RST が返ります。',
    result: 'SYN だけが続くなら途中で止められているか経路がない、RST なら相手のポートが閉じている、確立後の大きいデータだけが再送されるなら途中の MTU を疑います。',
    check: 'Wireshark の表示フィルタ <code>tcp.flags.syn==1</code>、<code>tcp.flags.reset==1</code>、<code>tcp.analysis.retransmission</code> で該当するパケットだけを出します。',
  } }]);
  tabTag('ops-capture', 'mech', '高速再送', 'ops-capture:5');
  after('ops-capture', 'TCP の流れ', { h: '使用例: サーバの通信を SPAN で取る', fig: useCap, memo: 'ops-capture:6', body: {
    need: 'サーバ SV1 への HTTPS がときどき遅いという連絡があり、SV1 のポートを流れる通信を取って再送の有無を確かめます。',
    what: 'ACC1 の SPAN で Gi1/0/10（SV1）の送受信（both）を Gi1/0/48 に複製し、解析用 PC の Wireshark で記録します。表示フィルタで SV1 の 443 だけに絞ります。',
    result: 'SV1 の送受信の複製が Gi1/0/48 に出ます。再送がどちら向きに起きているかで、パケットが失われている側の見当が付きます。',
    check: '<code>show monitor session 1</code> の Source Ports の Both と Destination Ports、Wireshark の Expert Information の再送の数を見ます。',
  } });

  // ================================================================ ops-lifecycle
  const osUpg = (() => {
    const P = panels(3, { dir: 'v', h: 196, heads: ['① 平常: 両機 17.6.4、CORE1 が HSRP Active', '② CORE2 を 17.9.5 で再起動: 通信は CORE1 を通る', '③ CORE1 を再起動: CORE2 が Active になり、通信は CORE2 を通る'], tones: ['k', 'b', 'b'] });
    let s = P.s;
    const st = [['17.6.4 Active', '17.6.4 Standby', 0], ['17.6.4 Active', '!再起動中', 0], ['!再起動中', '17.9.5 Active', 1]];
    P.ys.forEach((y, i) => {
      const [a, b, act] = st[i];
      s += dev(200, y + 66, 'l3', 'CORE1') + dev(480, y + 66, 'l3', 'CORE2') + dev(340, y + 150, 'switch', 'ACC1');
      s += t(240, y + 70, a, { size: 11 }) + t(520, y + 70, b, { size: 11 });
      const down = i === 1 ? 1 : i === 2 ? 0 : -1;
      s += wire(318, y + 134, 222, y + 88, act === 0 ? { c: 'b', w: 3 } : { c: down === 0 ? 'r' : 'k', dash: down === 0 });
      s += wire(362, y + 134, 458, y + 88, act === 1 ? { c: 'b', w: 3 } : { c: down === 1 ? 'r' : 'k', dash: down === 1 });
    });
    return svg(720, P.ys[2] + P.h + 8, s, 'コアスイッチの冗長ペアの OS を片系ずつ更新する');
  })();

  const hashFig = (() => {
    let s = '';
    s += box(20, 10, 300, 50, ['メーカーのダウンロードページ', 'MD5: 6f1c8a2e4b...9d03'], { c: 'w', size: 11.5 });
    s += arrow(170, 60, 170, 86, { c: 'k' }) + box(20, 86, 300, 34, 'ファイルを管理サーバへ取得', { c: 'w', size: 11.5 }) + arrow(170, 120, 170, 146, { c: 'k' }) + box(20, 146, 300, 34, 'CORE2 の flash: へ転送（SCP）', { c: 'w', size: 11.5 });
    s += term(20, 196, 680, ['#CORE2# verify /md5 flash:cat9k_iosxe.17.09.05.SPA.bin', '..........................................Done!', '!verify /md5 (flash:cat9k_iosxe.17.09.05.SPA.bin) = 6f1c8a2e4b...9d03'], { size: 11 });
    s += t(360, 30, ['*公開値と一致: boot system に指定して再起動する', '!一致しない: 転送が途中で切れた・別のファイル', '!  → 再転送する。そのまま起動しない'], { size: 12, lh: 22 });
    s += t(360, 120, ['ファイルの大きさが同じでも、中身が違えば', 'ハッシュ値は一致しない'], { size: 11.5, lh: 19, fill: C.sub });
    return svg(720, 196 + termH(3) + 8, s, '転送した OS イメージのハッシュ値を公開値と照合する');
  })();

  const useLc = (() => {
    let s = '';
    s += t(20, 16, '台帳（抜粋）', { size: 12.5, bold: true });
    s += table(20, 26, [80, 110, 120, 90, 140, 140], [['機器名', '機種', 'シリアル番号', 'OS', '保守契約の期限', 'EoL（LDoS）'], ['CORE1', 'C9500-24Y4C', 'FCW2233A1BC', '!17.9.5', '2028-03-31', '2031-10-31'], ['CORE2', 'C9500-24Y4C', 'FCW2233A1BD', '!17.9.5', '2028-03-31', '2031-10-31']], { size: 11, rh: 26 });
    s += term(20, 112, 680, ['#CORE1# show version | include Version|uptime|System image', 'Cisco IOS XE Software, Version 17.09.05', 'CORE1 uptime is 2 hours, 14 minutes', '!System image file is "flash:packages.conf"', '#CORE1# show inventory | include PID', 'PID: C9500-24Y4C       , VID: V02  , SN: FCW2233A1BC'], { size: 11 });
    s += t(20, 112 + termH(6) + 22, '更新が終わったら、show version と show inventory の値で台帳の OS の欄を更新する', { size: 11.5, fill: C.sub });
    return svg(720, 112 + termH(6) + 34, s, '更新後の確認と台帳');
  })();

  tag('ops-lifecycle', 'ライフサイクル', 'ops-lifecycle:1');
  tag('ops-lifecycle', 'RMA', 'ops-lifecycle:2');
  after('ops-lifecycle', 'OS 更新', { h: '冗長ペアの OS 更新', fig: osUpg, memo: 'ops-lifecycle:3', body: {
    need: 'OS の更新には再起動が必要です。冗長ペアの 2 台を同時に再起動すると、冗長構成でも通信が止まります。',
    what: '片系（Standby の CORE2）を先に更新して再起動し、起動後の確認が済んでから、もう片系（CORE1）を更新します。再起動中の機器の役割は、HSRP と OSPF で残りの 1 台が引き継ぎます。',
    result: '通信はいつも動いている方の 1 台を通るので、利用者への影響は HSRP の切替の数秒だけです。1 台目で不具合が出たら、2 台目の更新を止めて戻せます。',
    check: '各段階で <code>show standby brief</code> の Active / Standby、<code>show ip ospf neighbor</code>、<code>show version</code> のバージョンを見ます。',
  } });
  append('ops-lifecycle', 'OS 更新', [{ fig: hashFig, memo: 'ops-lifecycle:4', body: {
    need: '転送が途中で切れた OS のファイルや、改ざんされたファイルで起動すると、機器が起動しない・意図しない動作をすることがあります。',
    what: 'メーカーはファイルごとのハッシュ値（MD5 / SHA512）を公開しています。機器に転送した後に <code>verify /md5</code> で計算し、公開値と照合します。',
    result: '一致すれば、メーカーが配布したものと同じファイルです。一致しなければ再転送し、そのファイルでは起動しません。',
    check: '<code>verify /md5 flash:ファイル名</code> の最後の行の値と、ダウンロードページの MD5 を比べます。',
  } }]);
  after('ops-lifecycle', '冗長ペアの OS 更新', { h: '使用例: 更新後の確認と台帳', fig: useLc, memo: 'ops-lifecycle:7', body: {
    need: 'コアスイッチ CORE1 / CORE2 の OS を 17.6.4 から 17.9.5 に更新し、台帳と実機の値をそろえます。',
    what: '片系ずつ更新した後、<code>show version</code> でバージョンと起動したイメージ、<code>show inventory</code> で機種とシリアル番号を確かめ、台帳の OS の欄を更新します。',
    result: '台帳に、機種・シリアル番号・OS・保守期限・EoL が実機と同じ値で残ります。次の RMA や保守期限の確認で、この台帳を使います。',
    check: '<code>show version</code> の Version と uptime（再起動した時刻）、<code>show inventory</code> の PID と SN を台帳と照合します。',
  } });

  // ================================================================ ops-flow
  const keys7 = (() => {
    let s = '';
    const pk = [['10.1.10.11 → 52.1.2.3', 'TCP 51000 → 443', 'b'], ['10.1.10.11 → 52.1.2.3', 'TCP 51000 → 443', 'b'], ['10.1.10.20 → 10.9.0.5', 'UDP 5060 → 5060', 'k'], ['10.1.10.11 → 52.1.2.3', 'TCP 51000 → 443', 'b'], ['10.1.10.11 → 52.1.2.3', 'TCP 51000 → 443', 'b']];
    s += t(20, 16, 'Gi0/1 で受信したパケット', { size: 12.5, bold: true }) + t(400, 16, 'フローキャッシュ', { size: 12.5, bold: true });
    pk.forEach(([a, b, c], i) => { s += box(20, 28 + i * 44, 250, 36, [a, b], { c, size: 10.5 }); s += wire(272, 46 + i * 44, 396, c === 'b' ? 80 : 182, { c: 'k', dash: true }); });
    s += box(400, 40, 300, 80, null, { c: 'b' }) + t(412, 60, ['*フロー A', '10.1.10.11:51000 → 52.1.2.3:443 TCP', 'パケット 4、バイト 5,840'], { size: 11, lh: 18, halo: false });
    s += box(400, 150, 300, 64, null, { c: 'k' }) + t(412, 170, ['*フロー B', '10.1.10.20:5060 → 10.9.0.5:5060 UDP、パケット 1'], { size: 11, lh: 18, halo: false });
    s += t(20, 256, ['*7 項目（送信元 IP・宛先 IP・送信元ポート・宛先ポート・プロトコル・ToS・入力 IF）が同じパケットを 1 つのフローに数える', 'パケットの中身は記録せず、フローごとのパケット数・バイト数・開始と終了の時刻だけを持つ'], { size: 11.5, lh: 21 });
    return svg(720, 300, s, 'パケットをフローに集計する');
  })();

  const timers = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① Web の短い通信: 通信が 15 秒途切れたら送る（inactive timeout）', '② バックアップの長い通信: 続いていても 30 分ごとに送る（active timeout）'], tones: ['k', 'k'] });
    let s = P.s;
    let y = P.ys[0] + 60, sc = 18, x0 = 60;
    s += wire(x0, y + 30, x0 + 34 * sc, y + 30, { c: 'k' });
    for (let k = 0; k <= 30; k += 5) s += wire(x0 + k * sc, y + 26, x0 + k * sc, y + 34, { c: 'k' }) + lbl(x0 + k * sc, y + 50, k + ' 秒', { anchor: 'middle' });
    s += bar(x0, y, 5 * sc, 22, [[1, 'b', '通信']]) + bar(x0 + 5 * sc, y, 15 * sc, 22, [[1, 'w', '通信なし 15 秒']]) + arrow(x0 + 20 * sc + 24, y + 11, x0 + 20 * sc + 4, y + 11, { c: 'g' }) + t(x0 + 20 * sc + 30, y + 15, '20 秒: コレクタへ送る', { size: 11.5, fill: C.green });
    y = P.ys[1] + 60; sc = 8;
    s += wire(x0, y + 30, x0 + 72 * sc, y + 30, { c: 'k' });
    for (let k = 0; k <= 70; k += 10) s += wire(x0 + k * sc, y + 26, x0 + k * sc, y + 34, { c: 'k' }) + lbl(x0 + k * sc, y + 50, k + ' 分', { anchor: 'middle' });
    s += bar(x0, y, 70 * sc, 22, [[30 / 70, 'b', '0〜30 分'], [30 / 70, 'b', '30〜60 分'], [10 / 70, 'b', '']]);
    [30, 60, 70].forEach(k => { s += arrow(x0 + k * sc, y - 2, x0 + k * sc, y - 22, { c: 'g' }); });
    s += t(x0, y + 72, '30 分・60 分・通信の終了（70 分）の 3 回に分けて送る', { size: 11.5, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, 'フローがキャッシュからコレクタへ送られる時刻（Cisco IOS の既定値）');
  })();

  const nfSf = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① NetFlow: 機器の中でフローに集計してから送る', '② sFlow: 1,000 個に 1 個のパケットの先頭を送り、コレクタで集計する'], tones: ['b', 'b'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(90, y + 76, i ? 'switch' : 'router', i ? 'SW1' : 'R1') + dev(620, y + 76, 'server', 'コレクタ');
      s += box(180, y + 50, 180, 52, i ? ['サンプリング 1/1000', 'ヘッダ 128 バイト'] : ['フローキャッシュ', '7 項目で集計'], { c: 'w', size: 11.5 });
      s += wire(118, y + 76, 178, y + 76) + wire(362, y + 76, 596, y + 76);
      s += side(362, y + 76, 596, y + 76, { off: -14, c: 'b', trim: [8, 8] }) + t(479, y + 52, i ? 'パケットのヘッダ（サンプル）' : 'フローの記録（1 フロー 1 件）', { size: 11.5, anchor: 'middle', fill: C.blue });
      s += t(40, y + 138, i ? 'コレクタで 1,000 倍して推定する。機器の負荷が小さく、スイッチでよく使う。短い通信は記録されないことがある' : 'フローごとの正確なパケット数・バイト数が分かる。フローの数だけ機器のメモリと CPU を使う', { size: 11.5 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'NetFlow と sFlow の違い');
  })();

  const useFlow = (() => {
    let s = '';
    s += dev(100, 60, 'router', 'BR1') + dev(620, 60, 'server', 'FC1', { sub: '10.9.0.50' }) + wire(128, 60, 600, 60);
    s += lbl(140, 48, 'Gi0/0（WAN）') + side(128, 60, 600, 60, { off: 16, c: 'b', trim: [8, 8] }) + t(364, 96, 'フローの記録（UDP 2055、NetFlow v9）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += term(20, 120, 680, ['#BR1(config)# flow exporter FC1', '#BR1(config-flow-exporter)#  destination 10.9.0.50', '#BR1(config-flow-exporter)#  transport udp 2055', '#BR1(config)# flow monitor WAN', '#BR1(config-flow-monitor)#  record netflow ipv4 original-input', '#BR1(config-flow-monitor)#  exporter FC1', '#BR1(config)# interface Gi0/0', '#BR1(config-if)#  ip flow monitor WAN input'], { size: 11 });
    const y = 120 + termH(8) + 10;
    s += t(20, y + 14, 'FC1 の画面: 9:00〜10:00 の BR1 Gi0/0 の受信の内訳', { size: 12, bold: true });
    s += bar(20, y + 26, 600, 26, [[0.6, 'b', 'バックアップ 10.2.20.5 → 10.1.40.9:445（60%）'], [0.25, 'k', 'Microsoft 365（25%）'], [0.15, 'w', 'その他']]);
    return svg(720, y + 64, s, '拠点 BR1 の WAN の通信の内訳を記録する');
  })();

  tag('ops-flow', 'フローの記録', 'ops-flow:1');
  after('ops-flow', 'フローの記録', { h: 'フローの数え方', fig: keys7, memo: 'ops-flow:2', body: {
    need: '通信の内訳を見るには、パケットを 1 つずつ残すのではなく、同じ通信のパケットをまとめて数える必要があります。',
    what: 'ルータは受信したパケットの 7 項目（送信元・宛先 IP、送信元・宛先ポート、プロトコル、ToS、入力 IF）を見て、同じ値のパケットを 1 つのフローとしてキャッシュに数えます。',
    result: '10.1.10.11 から 52.1.2.3:443 への 4 パケットは 1 つのフローになり、パケット数とバイト数だけが残ります。パケットの中身は残りません。',
    check: '<code>show flow monitor WAN cache</code> の IPV4 SRC ADDR・IPV4 DST ADDR・TRNS SRC PORT・TRNS DST PORT と bytes、pkts の列を見ます。',
  } });
  after('ops-flow', '内訳を見る', { h: 'コレクタに届く時刻', fig: timers, memo: 'ops-flow:3', body: {
    need: 'フローの記録は通信と同時にはコレクタに届きません。グラフの値の時刻が、実際の通信とずれて見えます。',
    what: 'フローはキャッシュで集計され、通信が 15 秒途切れたとき（inactive timeout）、または続いていても 30 分経ったとき（active timeout）にコレクタへ送られます。TCP の FIN・RST でも送られます。',
    result: '短い通信は終わってから十数秒後に届きます。長いバックアップの通信は 30 分ごとにまとめて計上され、グラフでは 30 分ごとに突出して見えます。active timeout を 1 分にすると平らになります。',
    check: '<code>show flow monitor WAN</code> の Inactive timeout と Active timeout の値を見ます。',
  } });
  after('ops-flow', 'コレクタに届く時刻', { h: 'NetFlow と sFlow', fig: nfSf, memo: 'ops-flow:4', body: {
    need: '高速なスイッチで全パケットをフローに集計すると、機器の負荷が大きくなります。',
    what: 'NetFlow は機器のキャッシュで全パケットをフローに集計して送ります。sFlow は N 個に 1 個のパケットの先頭（ヘッダ）と IF のカウンタを送り、集計はコレクタで行います。',
    result: 'NetFlow はフローごとの正確な量が分かります。sFlow はサンプリング率を掛けた推定値ですが、機器の負荷が小さく、高速なスイッチで使えます。',
    check: 'NetFlow は <code>show flow exporter FC1 statistics</code>、sFlow は機器の sFlow の設定（サンプリング率）とコレクタの受信を見ます。',
  } });
  tag('ops-flow', '容量管理', 'ops-flow:5');
  after('ops-flow', '容量管理', { h: '使用例: 拠点の WAN の内訳', fig: useFlow, memo: 'ops-flow:6', body: {
    need: '拠点 BR1 の WAN の利用率が朝に 90% を超えるので、どの通信が帯域を使っているかを調べます。',
    what: 'BR1 の Gi0/0 の受信に Flexible NetFlow のモニタを付け、フローの記録をコレクタ FC1 に UDP 2055 で送ります。FC1 で時間帯を指定して、宛先・アプリごとに並べます。',
    result: '9:00〜10:00 の受信の 60% がファイルサーバのバックアップ（TCP 445）と分かります。増速ではなく、バックアップを夜間に移す対策を選べます。',
    check: '<code>show flow monitor WAN cache</code> で記録中のフロー、<code>show flow exporter FC1 statistics</code> で送った数、FC1 で BR1 からの受信を見ます。',
  } });

  // ================================================================ ops-doc
  const docWhat = (() => {
    let s = '';
    s += box(20, 110, 150, 60, ['9:12 拠点 BR1 の', 'WAN 回線の障害'], { c: 'r', bold: true, size: 12 });
    const r = [[20, '作業記録', '担当者', '9:20 show interfaces Gi0/0 → down/down'], [120, '利用者への連絡', '拠点の利用者', '本社のシステムが使えません。復旧は未定、次の連絡は 10:00'], [220, '障害報告書', '管理者', '影響 40 名・36 分。原因はキャリアの装置。副回線を追加']];
    r.forEach(([y, d, who, ex]) => {
      s += wire(170, 140, 230, y + 30, { c: 'k' }) + box(230, y + 10, 130, 40, d, { c: 'w', bold: true, size: 12 });
      s += t(372, y + 26, '読む人: ' + who, { size: 11, fill: C.sub }) + t(372, y + 44, ex, { size: 11 });
    });
    return svg(720, 290, s, '同じ出来事を、読む人ごとに違う文書で伝える');
  })();

  const docTl = (() => {
    let s = '';
    const x0 = 60, sc = 15;
    s += wire(x0, 90, x0 + 40 * sc, 90, { c: 'k' });
    const ev = [[0, '9:12 発生', 'r', 'ログ'], [3, '9:15 検知', 'a', '監視'], [8, '9:20 連絡', 'k', 'キャリアへ'], [28, '9:40 回線復旧', 'b', '事業者'], [36, '9:48 業務を確認', 'g', '利用者']];
    ev.forEach(([m, l, c, src], i) => { const x = x0 + m * sc; s += num(x, 90, i + 1, c) + t(x, i % 2 ? 128 : 64, l, { size: 11.5, anchor: i === 0 ? 'start' : 'middle', bold: true }) + lbl(x, i % 2 ? 144 : 48, '根拠: ' + src, { anchor: i === 0 ? 'start' : 'middle' }); });
    s += arrow(x0, 172, x0 + 3 * sc, 172, { c: 'a', start: true }) + t(x0 + 3 * sc + 8, 176, '検知まで 3 分', { size: 11.5, fill: C.amber });
    s += arrow(x0, 200, x0 + 36 * sc, 200, { c: 'r', start: true }) + t(x0 + 36 * sc + 8, 204, '業務の停止 36 分', { size: 11.5, fill: C.red });
    s += t(20, 236, '発生・検知・連絡・復旧の時刻を分けて書くと、どの時間を短くすべきか（検知の遅れ、連絡の遅れ）が分かる', { size: 11.5 });
    return svg(720, 250, s, '障害報告書の時系列');
  })();

  const whyFig = svg(720, 5 * 62 + 4, flowV([['BR1 から 36 分通信できない', 'r'], ['回線の中継装置が故障', 'k'], ['BR1 は回線 1 本だけ', 'k'], ['拠点の冗長を見送った', 'k'], ['拠点の停止時間の要件がない', 'a']], [
    [0, 0, '事象（影響）'], [1, 1, '直接の原因。キャリアの装置で、自社では防げない'], [2, 3, 'なぜ止まったか: 迂回する経路がなかった。なぜ迂回できないか: 費用で副回線を見送った'], [4, 4, '仕組みの理由: 拠点ごとに許容する停止時間を決めていない → 恒久対策は要件の決定と副回線の追加'],
  ], { bw: 210, gap: 62, bh: 38 }), '直接の原因から、防げなかった仕組みの理由まで「なぜ」を繰り返す');

  const useDoc = (() => {
    let s = '';
    s += box(20, 0, 680, 300, null, { c: 'w' }) + t(40, 28, '障害報告書: 拠点 BR1 の WAN 回線障害（12/20）', { size: 14, bold: true });
    const sec = [['影響', ['BR1 の 40 名が、本社の業務システム全般を使えなかった（9:12〜9:48、36 分）']], ['時系列', ['9:12 発生（BR1 のログ）/ 9:15 監視で検知 / 9:20 キャリアへ連絡', '9:40 キャリアが復旧 / 9:48 BR1 からの通信を確認']], ['原因', ['キャリアの中継装置の故障。BR1 は副回線を持たない構成']], ['対策', ['暫定: キャリアの復旧連絡の窓口を確認（済）', '恒久: BR1 に LTE の副回線を追加（担当 NW 課、3 月末まで）']]];
    let y = 56;
    sec.forEach(([h, L]) => { s += t(40, y + 4, h, { size: 12.5, bold: true, halo: false }) + t(120, y + 4, L, { size: 12, lh: 20, halo: false }); y += L.length * 20 + 24; });
    return svg(720, 308, s, '1 枚で影響・時系列・原因・対策が分かる報告書');
  })();

  NW.addLearnIntro({ 'ops-doc': [{ h: '運用のドキュメントとは', fig: docWhat, memo: 'ops-doc:1', body: {
    need: '同じ文書をすべての人に渡すと、利用者にはコマンドが読めず、管理者には判断に要る影響と対策が見つかりません。',
    what: '1 つの出来事について、作業記録（担当者向け、コマンドと出力と時刻）、連絡文（利用者向け、何が使えないか・いつまで）、障害報告書（管理者向け、影響・原因・対策）を分けて書きます。',
    result: '読む人がその文書だけで、次の作業・業務の調整・対策の判断ができます。',
    check: '書いた人以外に読んでもらい、その文書だけで判断や作業ができるかを確かめます。',
  } }] });
  tag('ops-doc', '手順書の形', 'ops-doc:2');
  append('ops-doc', '障害報告書', [{ fig: docTl, memo: 'ops-doc:3', body: {
    need: '時系列が「9:12 障害、9:48 復旧」だけだと、どこで時間がかかったかが分からず、改善の対象が決まりません。',
    what: '発生（ログ）、検知（監視）、連絡、復旧、業務の確認の時刻を分けて書き、それぞれの時刻の根拠（どの記録か）を添えます。',
    result: '検知まで 3 分、連絡まで 8 分、業務の停止 36 分と分かれ、短くすべき区間が見えます。',
    check: '各時刻が、ログ・監視の通知・連絡の記録のどれかと一致しているかを見ます。ログの時刻は NTP で同期した機器のものを使います。',
  } }]);
  after('ops-doc', '障害報告書', { h: '原因の分析（なぜを繰り返す）', fig: whyFig, memo: 'ops-doc:4', body: {
    need: '原因を「回線の故障」や「担当者の確認不足」で止めると、恒久対策が「事業者に申し入れる」「注意する」になり、同じ障害が起きます。',
    what: '直接の原因から「なぜそれで止まったか」「なぜ防げなかったか」を繰り返し、自社の仕組み（要件・設計・手順・監視）の理由まで下ります。',
    result: '拠点ごとの停止時間の要件がなかったことが分かり、要件を決めて副回線を追加する、という恒久対策につながります。',
    check: '対策の 1 つ 1 つが、分析のどの段の理由を除くものかを対応付けます。対策には担当と期日を付けます。',
  } });
  after('ops-doc', '原因の分析（なぜを繰り返す）', { h: '使用例: 障害報告書', fig: useDoc, memo: 'ops-doc:5', body: {
    need: '拠点 BR1 の WAN 回線の障害について、管理者に影響・原因・対策を報告します。',
    what: '影響（誰が・何を・どれだけの時間）、時系列（発生・検知・連絡・復旧）、原因（直接の原因と構成の理由）、対策（暫定と恒久、担当と期日）の順に書きます。',
    result: '読んだ人が「どれだけ止まったか」「なぜ止まったか」「何をすれば防げるか」を 1 枚で判断できます。',
    check: '影響の数字（人数・時間）と時系列の時刻に根拠があるか、恒久対策に担当と期日があるかを見ます。',
  } });

  lead('ops-lifecycle', '機器のライフサイクル管理は、NW 機器を導入から運用・保守・更改まで計画的に管理することです。メーカーが EoL の告知で発表する販売終了日（End of Sale）・サポート終了日（Last Date of Support）を台帳で管理し、故障時の交換（RMA）と OS の更新を手順化します。', [
    'サポート終了日を過ぎた機器は、故障しても交換品が出ず、脆弱性の修正も出ません。', 'RMA の交換品は OS の版が違うことが多いので、そろえてから設定を戻します。', '冗長ペアの OS 更新は片系ずつ行い、通信はもう片系が引き継ぎます。', '転送した OS イメージはハッシュ値を公開値と照合してから使います。']);
  lead('ops-flow', 'フロー分析は、ルータやスイッチが通信を送信元・宛先・ポートごとに集計した記録（フロー）をコレクタに送り、帯域の内訳を調べる方法です（NetFlow v9 は RFC 3954、IPFIX は RFC 7011、sFlow）。', [
    '7 項目が同じパケットを 1 つのフローとして数え、パケットの中身は残しません。', 'フローはキャッシュで集計してから送られるので、通信より遅れてコレクタに届きます。', 'sFlow はサンプリングしたパケットのヘッダを送り、コレクタで推定します。', '月ごとのピークの伸びから、増速の時期を予測します（容量管理）。']);
  lead('ops-doc', '運用のドキュメントは、作業や判断に必要な情報を、読む人がその文書だけで使える形で残したものです。手順書・作業記録・連絡文・障害報告書・判断メモ・台帳を、読む人ごとに分けて書きます。', [
    '手順書の 1 手順は、コマンド・期待する結果・違うときの対応の 3 つで書きます。', '障害報告書の時系列は、発生・検知・連絡・復旧の時刻を分けて書きます。', '原因は「なぜ」を繰り返して、防げなかった仕組みの理由まで書きます。', '対策は暫定と恒久に分け、担当と期日を付けます。']);
  lead('ops-config', '設定管理は、機器の設定を保存・世代管理し、変更の差分を確かめ、必要なときに以前の設定へ戻せるようにする運用です。設定は running-config（動作中）・startup-config（起動時に読む）・外部のバックアップの 3 か所にあります。', [
    '保存（write memory）しないまま再起動すると、作業が消えます。', '作業前の設定を保存しておき、作業後に差分（+ と −）で変えた行だけを確かめます。', '切り戻しは configure replace で行い、作業で足した行も消します。', 'time を付けると、confirm しない限り自動で元の設定に戻ります。']);
  lead('ops-change', '変更管理は、本番の NW への変更を、計画・レビュー・承認・実施・確認・記録の手順に沿って行い、変更による障害を防ぐ運用です（ITIL 4 の Change Enablement）。', [
    '手順書は書いた本人以外がレビューします。', '事前と事後に同じコマンドを取り、差で作業の結果を判定します。', '作業枠の終了から切り戻しの時間を引いた時刻を判断時刻にし、その時刻に期待どおりでなければ切り戻します。', '変更は標準・通常・緊急に分け、手続きを変えます。']);
})();
