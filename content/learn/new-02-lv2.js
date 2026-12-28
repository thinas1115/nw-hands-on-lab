// スキルツリー Lv2 の空の節を埋める新しいスキルの教材（Issue #135）。
// 中身は docs/research/ の調査メモ（ops-init・wan-isp・ip-mtu・wan-closed・rt-tunnel）。
// 図は「図にする動作」の 1 項目に 1 枚で、節に memo: '<スキルID>:<番号>' を書く（tools/memo_figs.js）。
(function () {
  const { svg, t, box, line, wire, arrow, side, dev, table, seq, term, termH, termAt, termNums, termNumBelow, panels, zone, pkt, ng, ok, C } = NW.K;
  const S = (h, memo, fig, body, o = {}) => Object.assign({ h, memo, fig, body: NW.body4(body, h) }, o);
  const code = s => `<code>${s}</code>`;
  const L = {};
  // 機器の横幅の半分（線を機器の縁で止める）
  const HW = { router: 30, switch: 32, l3: 32, fw: 28, pc: 22, server: 18, cloud: 44, isp: 44, phone: 24, ap: 24 };
  const cl = (k, d) => k === 'cloud' || k === 'isp' ? (d < 0 ? 44 : 38) : HW[k];
  // 横一列の機器と、その間のケーブル。devs = [[x, kind, name, sub], ...]
  const row = (y, devs, o = {}) => {
    let s = devs.map(([x, k, n, sub]) => dev(x, y, k, n, { sub })).join('');
    for (let i = 0; i + 1 < devs.length; i++) { const [x1, k1] = devs[i], [x2, k2] = devs[i + 1]; s += wire(x1 + cl(k1, 1), y, x2 - cl(k2, -1), y, { c: (o.c || [])[i] || 'k', dash: (o.dash || [])[i] }); }
    return s;
  };
  // devs[i] から devs[j] への、ケーブルと平行な矢印と、その上の文字
  const flow = (y, devs, i, j, label, c = 'b', o = {}) => {
    const [x1, k1] = devs[i], [x2, k2] = devs[j], d = x2 > x1 ? 1 : -1;
    const off = o.off ?? -18; // 負は上、正は下（向きによらない）
    return side(x1 + d * cl(k1, d), y, x2 - d * cl(k2, -d), y, Object.assign({ c, trim: [4, 4] }, o, { off: off * d })) + (label ? t((x1 + x2) / 2, y + off + (off < 0 ? -8 : 18), label, { size: 11.5, anchor: 'middle', fill: { b: C.blue, g: C.green, r: C.red, k: C.sub }[c] }) : '');
  };

  // ================================================================ ops-init
  const initWhat = (() => {
    const P = panels(2, { dir: 'v', h: 190, heads: ['① 設置の前: コンソールで管理の設定を入れる', '② 設置の後: 管理 IP に SSH で接続して作業する'] });
    let s = P.s, y = P.ys[0] + 80;
    s += row(y, [[100, 'pc', '作業 PC'], [330, 'switch', 'SW-BR12-01', '新しい機器']], { c: ['b'] });
    s += t(215, y - 12, 'コンソールケーブル', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += box(430, y - 54, 250, 110, ['ホスト名・ドメイン名', '管理者のアカウント（RADIUS・ローカル）', '管理 IP とゲートウェイ', 'SSH（RSA 鍵・VTY）', 'NTP・syslog'], { c: 'k', size: 11.5 });
    s += arrow(368, y, 426, y, { c: 'k' });
    y = P.ys[1] + 90;
    s += row(y, [[90, 'pc', '作業 PC', '本社 10.9.0.20'], [300, 'l3', 'L3 スイッチ', 'GW 192.0.2.1'], [560, 'switch', 'SW-BR12-01', '192.0.2.112']]);
    s += flow(y, [[90, 'pc'], [300, 'l3'], [560, 'switch']], 0, 2, 'SSH（TCP 22）', 'b', { off: -30 });
    return svg(720, P.ys[1] + P.h + 8, s, '初期設定の流れ');
  })();
  const initIp = (() => {
    let s = '';
    const D = [[90, 'pc', '作業 PC', '10.9.0.20'], [330, 'l3', 'L3 スイッチ', 'Vlan99 192.0.2.1'], [590, 'switch', 'SW-BR12-01', 'Vlan99 192.0.2.112']];
    s += zone(220, 10, 480, 138, '管理 VLAN 99（192.0.2.0/24）', 'k');
    s += row(92, D);
    s += flow(92, D, 0, 1, 'SSH（行き）', 'b', { off: -18 }) + flow(92, D, 2, 1, '応答（戻り）はゲートウェイへ', 'g', { off: -18 });
    s += term(20, 160, 680, ['#SW-BR12-01(config)#interface Vlan99', '#SW-BR12-01(config-if)#ip address 192.0.2.112 255.255.255.0', '#SW-BR12-01(config)#ip default-gateway 192.0.2.1']);
    s += t(20, 160 + termH(3) + 22, ['L2 スイッチは管理 VLAN の SVI に IP を付け、別のネットワークへの応答は ip default-gateway に送る。', 'ゲートウェイがないと、同じ VLAN 99 の中からしか SSH で届かない。'], { size: 11.5 });
    return svg(720, 160 + termH(3) + 58, s, '管理 IP とデフォルトゲートウェイ');
  })();
  const initSsh = (() => {
    let s = '';
    const B = [['hostname', 'SW-BR12-01'], ['ip domain name', 'example.jp'], ['crypto key', 'generate rsa'], ['ip ssh', 'version 2'], ['line vty 0 15', 'transport input ssh']];
    B.forEach(([a, b], i) => { s += box(20 + i * 138, 20, 122, 50, [a, b], { c: i === 2 ? 'b' : 'k', size: 11 }); if (i < 4) s += arrow(143 + i * 138, 45, 157 + i * 138, 45, { c: 'k' }); });
    s += t(20, 96, 'RSA 鍵はホスト名とドメイン名から作るので、先に 2 つを入れる（ないと No hostname specified / No domain specified）。', { size: 11.5 });
    const V = ['#SW-BR12-01#show ip ssh', 'SSH Enabled - version 2.0', 'Authentication methods:publickey,keyboard-interactive,password'];
    s += term(20, 116, 520, V);
    s += termNums(termAt(20, 116), V, [[[[1, 0, 25]], 1]], { x: 560 });
    s += t(20, 116 + termH(3) + 22, '① SSH のサーバが動いていて、版は 2.0（SSH バージョン 2）', { size: 11.5 });
    return svg(720, 116 + termH(3) + 36, s, 'SSH を使えるようにする順番');
  })();
  const initRad = (() => {
    let s = seq([['作業 PC', 110], ['SW-BR12-01', 360], ['RAD1', 610]], [
      ['作業 PC', 'SW-BR12-01', 'SSH でユーザ名・パスワード', 'b'],
      ['SW-BR12-01', 'RAD1', 'Access-Request（UDP 1812）', 'b'],
      ['RAD1', 'SW-BR12-01', 'Access-Accept', 'g'],
      ['SW-BR12-01', '作業 PC', 'ログイン成功（SW-BR12-01#）', 'g'],
    ], { y: 10, gap: 36 });
    const y = 10 + 34 + 36 * 4 + 24;
    s += t(20, y, ['管理者のアカウントは RADIUS サーバ 1 か所で管理する。担当者の追加・削除で全台の設定を変えなくてよい。', 'RADIUS サーバには、機器の送信元 IP（NAS の IP）と共有鍵を登録しておく。'], { size: 11.5 });
    return svg(720, y + 30, s, '管理者のログインを RADIUS で認証する');
  })();
  const initMl = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 200, heads: ['① RADIUS が応答しない（ERROR）→ ローカルのユーザで認証する', '② RADIUS が拒否した（FAIL）→ ローカルに進まず、ログインできない'], tones: ['g', 'r'] });
    let s = P.s;
    s += seq([['SW-BR12-01', 200], ['RAD1', 520]], [['SW-BR12-01', 'RAD1', 'Access-Request', 'b', { x: true }], ['SW-BR12-01', 'SW-BR12-01', '応答なし → 次の方式 local', 'g'], ['SW-BR12-01', 'SW-BR12-01', 'localadmin で認証 → 成功', 'g']], { y: P.ys[0] + 40, gap: 34 });
    s += seq([['SW-BR12-01', 200], ['RAD1', 520]], [['SW-BR12-01', 'RAD1', 'Access-Request', 'b'], ['RAD1', 'SW-BR12-01', 'Access-Reject', 'r'], ['SW-BR12-01', 'SW-BR12-01', 'ログイン失敗（local は試さない）', 'r']], { y: P.ys[1] + 40, gap: 34 });
    s += t(20, P.ys[1] + P.h + 26, 'aaa authentication login default group radius local: 左から順に試し、応答がないときだけ次に進む。', { size: 11.5, mono: false });
    return svg(720, P.ys[1] + P.h + 40, s, 'メソッドリストの順番');
  })();
  const initNtp = (() => {
    let s = '';
    const SW = [['SW-BR12-01', 70, 'switch'], ['SW-BR13-01', 170, 'switch'], ['BR12-R1', 270, 'router']];
    SW.forEach(([n, y, k]) => { s += dev(90, y, k, n) + line(90 + HW[k], y, 248, 170 + (y - 170) / 12, { c: 'k', w: 2, arrow: false }); });
    s += dev(290, 170, 'cloud', 'WAN') + dev(410, 170, 'l3', '本社 L3 スイッチ');
    s += dev(640, 90, 'server', 'NTP', { sub: '198.51.100.20' }) + dev(640, 250, 'server', 'syslog', { sub: '198.51.100.30' });
    s += line(328, 170, 378, 170, { c: 'k', w: 2, arrow: false });
    s += line(442, 164, 622, 90, { c: 'k', w: 2, arrow: false, via: [[500, 164], [500, 90]] });
    s += line(442, 176, 622, 250, { c: 'k', w: 2, arrow: false, via: [[520, 176], [520, 250]] });
    s += arrow(530, 74, 612, 74, { c: 'b' }) + t(612, 62, '時刻を問い合わせる（UDP 123）', { size: 11.5, anchor: 'end', fill: C.blue });
    s += arrow(540, 266, 612, 266, { c: 'g' }) + t(596, 290, 'ログを送る（UDP 514）', { size: 11.5, anchor: 'end', fill: C.green });
    s += t(20, 336, ['3 台とも同じ NTP サーバに時刻を合わせるので、複数の機器のログを時刻で並べられる。', 'ログは機器の中だけでなく syslog サーバにも残るので、機器が再起動しても消えない。'], { size: 11.5 });
    return svg(720, 372, s, '全台の時刻をそろえ、ログを 1 か所に集める');
  })();
  const initEx = (() => {
    const V = ['#SW-BR12-01(config)#', 'hostname SW-BR12-01', 'ip domain name example.jp', 'username localadmin privilege 15 secret ********', 'aaa new-model', 'radius server RAD1', ' address ipv4 198.51.100.10 auth-port 1812 acct-port 1813', 'aaa authentication login default group radius local', 'interface Vlan99', ' ip address 192.0.2.112 255.255.255.0', 'ip default-gateway 192.0.2.1', 'crypto key generate rsa modulus 2048', 'ip ssh version 2', 'line vty 0 15', ' transport input ssh', 'ntp server 198.51.100.20', 'logging host 198.51.100.30'];
    let s = term(20, 10, 520, V);
    s += termNums(termAt(20, 10), V, [[[[1, 0, 19], [2, 0, 25]], 1], [[[3, 0, 18], [7, 0, 50]], 2], [[[9, 1, 38], [10, 0, 29]], 3], [[[11, 0, 37], [14, 1, 20]], 4], [[[15, 0, 24], [16, 0, 26]], 5]], { x: 560 });
    const y = 10 + termH(V.length) + 24;
    s += t(20, y, ['① 名前（RSA 鍵に使う）　② 管理者の認証（RADIUS、届かないときはローカル）　③ 管理 IP とゲートウェイ', '④ SSH　⑤ 時刻とログの送り先。値はすべてパラメータシートから取る。'], { size: 11.5 });
    return svg(720, y + 36, s, '使用例: 拠点スイッチ SW-BR12-01 の初期設定');
  })();

  L['ops-init'] = {
    lead: '初期設定（キッティング）は、新しい機器を設置する前に、管理に必要な共通の設定（ホスト名、管理 IP、SSH、管理者の認証、時刻、ログの送り先）を入れて、遠隔から管理できる状態にする作業です。値はパラメータシートから取ります。'
      + '<ul class="lead-pts"><li>最初はコンソールで入れ、以後は管理 IP に SSH で接続します。</li><li>SSH の RSA 鍵はホスト名とドメイン名から作ります。</li><li>管理者のログインは RADIUS で認証し、届かないときだけローカルのユーザを使います。</li><li>NTP と syslog で、全台の時刻とログをそろえます。</li></ul>',
    secs: [
      S('初期設定とは', 'ops-init:1', initWhat, {
        need: '新しい機器は、IP も管理者のアカウントもない状態で届きます。このままでは遠隔から作業できません。',
        what: '初期設定は、設置の前にコンソールで管理の共通設定（ホスト名・管理 IP・SSH・管理者の認証・NTP・syslog）を入れる作業です。',
        result: '設置した後は、本社から管理 IP に SSH で接続して、VLAN や経路などの構築の作業を進められます。',
        check: '設置の前に、作業 PC から ' + code('ssh') + ' で管理 IP に接続できることを試します。',
      }),
      S('管理 IP とゲートウェイ', 'ops-init:2', initIp, {
        need: '管理 IP を付けても、別のネットワークにいる作業 PC への戻りの経路がなければ、SSH は届きません。',
        what: 'L2 スイッチは管理 VLAN の SVI（Vlan99）に IP を付け、別のネットワークへの応答は ' + code('ip default-gateway') + ' に送ります。L3 スイッチ・ルータはデフォルトルートかルーティングプロトコルで経路を持ちます。',
        result: '本社の作業 PC（10.9.0.20）からの SSH に、SW-BR12-01 がゲートウェイ 192.0.2.1 経由で応答します。',
        check: code('show ip interface brief | include Vlan99') + ' の up / up と IP、' + code('show running-config | include default-gateway') + ' を見ます。',
      }),
      S('SSH を使えるようにする', 'ops-init:3', initSsh, {
        need: 'Telnet は通信が暗号化されず、パスワードが読めます。管理の通信は SSH にします。',
        what: 'SSH はホスト名・ドメイン名から作る RSA 鍵で通信を暗号化します。' + code('ip ssh version 2') + ' でバージョン 2 にし、VTY を ' + code('transport input ssh') + ' にして Telnet を受け付けないようにします。',
        result: 'VTY は SSH だけを受け付けます。ホスト名かドメイン名がないと鍵を作れず、SSH は使えません。',
        check: code('show ip ssh') + ' の 1 行目 SSH Enabled - version 2.0 を見ます（図の ①②）。接続中のセッションは ' + code('show ssh') + ' で見ます。',
      }),
      S('管理者のログインを RADIUS で認証する', 'ops-init:4', initRad, {
        need: '全台に同じローカルのパスワードを入れると、担当者が替わるたびに全台で変える必要があり、誰がログインしたかも残りません。',
        what: code('aaa new-model') + ' で AAA を有効にし、' + code('aaa authentication login default group radius local') + ' で、ログインの認証を RADIUS サーバに問い合わせます（RFC 2865）。',
        result: '管理者のアカウントは RADIUS サーバ 1 か所で追加・削除でき、ログインの記録もサーバに残ります。',
        check: code('show aaa servers') + ' の State: UP と Authen の accept の数、' + code('test aaa group radius &lt;ユーザ&gt; &lt;パスワード&gt; new-code') + ' で認証の試験をします。',
      }),
      S('メソッドリストの順番', 'ops-init:5', initMl, {
        need: 'RADIUS サーバに届かなくなったときに、誰もログインできなくなっては困ります。',
        what: 'メソッドリストは左から順に試し、サーバが応答しない（ERROR）ときだけ次の方式（local）に進みます。サーバが拒否した（FAIL）ときは、そこで終わります（Cisco「Configuring Authentication」）。',
        result: 'RADIUS が止まっているときはローカルの localadmin でログインできます。RADIUS が動いているときにローカルのパスワードを入れても、ログインできません。',
        check: '作業はコンソールで行い、' + code('aaa new-model') + ' を入れた後に別の SSH の接続でログインを試してから終えます。',
      }),
      S('NTP と syslog', 'ops-init:6', initNtp, {
        need: '機器ごとに時刻がずれていると、複数の機器のログを並べても、どれが先に起きたか分かりません。',
        what: code('ntp server') + ' で全台を同じ NTP サーバに合わせ、' + code('logging host') + ' でログを syslog サーバに送ります（詳しくは NTP・syslog の教材）。',
        result: '全台のログが同じ時刻で syslog サーバに集まり、障害の順序を追えます。',
        check: code('show ntp status') + ' の Clock is synchronized、' + code('show logging') + ' の Logging to 198.51.100.30 の行を見ます。',
      }),
      S('使用例: 拠点スイッチの初期設定', 'ops-init:7', initEx, {
        need: '項目が多いので、機器ごとに入れる順番や値が違うと、監視やバックアップの一部が漏れます。',
        what: '共通の設定をテンプレートにし、機器ごとに違う値（ホスト名・管理 IP）だけをパラメータシートから入れます。',
        result: '全台が同じ方法で管理でき、設置後すぐに本社から SSH で作業できます。',
        check: '投入後に、パラメータシートの値と ' + code('show running-config') + ' を 1 行ずつ照合します（パラメータシートの教材）。',
      }),
    ],
    cmds: [
      ['show ip ssh', 'SSH が有効か、バージョン'],
      ['show aaa servers', 'RADIUS サーバの状態（UP / DEAD）と応答の数'],
      ['test aaa group radius &lt;ユーザ&gt; &lt;パスワード&gt; new-code', 'RADIUS での認証の試験'],
      ['show ntp status', '時刻が同期しているか'],
    ],
    pitfalls: [
      'ローカルのユーザを作らずに RADIUS だけの認証にし、RADIUS が止まったときにログインできなくなる。',
      'SSH で接続したまま aaa new-model を入れ、ログイン方式が変わって入れなくなる。',
      'L2 スイッチに ip default-gateway を入れず、同じ VLAN の中からしか管理できない。',
      'テンプレートのホスト名・管理 IP を書き換え忘れる。',
    ],
  };

  // ================================================================ wan-isp
  const ispPath = (() => {
    let s = '';
    const D = [[70, 'router', 'BR-R12', '拠点ルータ'], [210, 'switch', 'ONU', '回線の終端'], [370, 'cloud', 'フレッツ網'], [530, 'isp', 'ISP'], [660, 'cloud', 'インターネット']];
    s += zone(160, 20, 270, 130, '回線事業者（NTT 東西）', 'k') + zone(470, 20, 120, 130, 'ISP', 'b');
    s += dev(70, 90, 'router', 'BR-R12', { sub: '拠点ルータ' }) + dev(210, 90, 'switch', 'ONU', { sub: '回線の終端' }) + dev(370, 90, 'cloud', 'フレッツ網') + dev(530, 90, 'isp', 'ISP') + dev(660, 90, 'cloud', '');
    s += wire(100, 90, 178, 90) + wire(242, 90, 326, 90) + wire(408, 90, 486, 90) + wire(568, 90, 616, 90);
    s += t(660, 128, 'インターネット', { size: 12, anchor: 'middle', bold: true });
    s += t(20, 186, ['アクセス回線（フレッツ光）と ISP は別の契約。回線の障害は回線事業者、認証・アドレス・ISP の中の障害は ISP に連絡する。', 'ISP との接続方式は PPPoE（IPv4）と IPoE（IPv6、IPv4 はトンネル）の 2 つ。'], { size: 11.5 });
    return svg(720, 220, s, '拠点からインターネットまでの区間と契約');
  })();
  const ispPppoe = (() => {
    let s = seq([['BR-R12', 140], ['網側の装置（AC）', 560]], [
      ['BR-R12', '網側の装置（AC）', 'PADI（ブロードキャスト、EtherType 0x8863）', 'b'],
      ['網側の装置（AC）', 'BR-R12', 'PADO', 'k'],
      ['BR-R12', '網側の装置（AC）', 'PADR', 'b'],
      ['網側の装置（AC）', 'BR-R12', 'PADS（セッション ID）', 'k'],
      ['BR-R12', '網側の装置（AC）', 'LCP（MRU など）→ CHAP / PAP で ISP の認証（0x8864）', 'b'],
      ['網側の装置（AC）', 'BR-R12', 'IPCP: IPv4 アドレス 203.0.113.12・DNS', 'g'],
    ], { y: 10, gap: 36 });
    const y = 10 + 34 + 36 * 6 + 40;
    s += t(20, y, ['上の 4 つが Discovery（セッション ID を決める）、下の 2 つが Session（PPP で認証してアドレスを受け取る）。', '切断はどちらかが PADT を送る（RFC 2516）。'], { size: 11.5 });
    return svg(720, y + 30, s, 'PPPoE の接続手順');
  })();
  const ispMtu = (() => {
    let s = t(20, 20, 'Ethernet のペイロード 1500 バイトの中', { size: 12, bold: true });
    s += pkt(20, 32, [['PPPoE 6', 70, 'k'], ['PPP 2', 50, 'k'], ['IP パケット（1492 以下）', 560, 'b']]);
    s += t(20, 96, 'フレッツの IPv4 の MTU は 1454 バイト（NTT 東日本「IP 通信網サービスのインタフェース」）', { size: 12, bold: true });
    s += pkt(20, 108, [['PPPoE + PPP など', 140, 'k'], ['IP パケット 1454', 500, 'b']]);
    s += t(20, 172, ['PPPoE の区間に 1500 バイトの IP パケットは入らない。', 'Dialer の ip mtu を 1454 にし、TCP の MSS を 1414 にそろえる（MTU・MSS の教材）。', 'IPoE の IPv6 の MTU は 1500 バイト。'], { size: 11.5 });
    return svg(720, 224, s, 'PPPoE のヘッダで MTU が減る');
  })();
  const ispDslite = (() => {
    let s = '';
    const D = [[80, 'router', 'B4', '自社のルータ'], [300, 'cloud', 'IPv6 網'], [520, 'router', 'AFTR', '事業者側']];
    s += row(80, D) + wire(550, 80, 610, 80) + t(660, 84, 'IPv4 の', { size: 11.5, anchor: 'middle' }) + t(660, 100, 'インターネット', { size: 11.5, anchor: 'middle' });
    s += flow(80, D, 0, 2, 'IPv4 のパケットを IPv6 に入れて送る', 'b', { off: -40 });
    s += box(430, 154, 180, 36, 'NAT44（事業者側で変換）', { c: 'b', size: 11.5 });
    s += line(520, 131, 520, 152, { c: 'b' });
    s += pkt(40, 210, [['IPv6 ヘッダ 40', 130, 'b'], ['IPv4 パケット（中身）', 300, 'k']]);
    s += t(20, 274, ['DS-Lite（RFC 6333）: 自社のルータ（B4）は IPv4 を IPv6 に入れて AFTR に送るだけ。NAT は事業者の AFTR で行う。', 'IPv6 のヘッダ 40 バイトの分、IPv4 の MTU が減る。'], { size: 11.5 });
    return svg(720, 310, s, 'IPoE の IPv4（DS-Lite）');
  })();
  const ispMape = (() => {
    let s = '';
    s += dev(90, 60, 'router', 'CE（A 社）', { sub: 'ポート 4096〜8191' }) + dev(90, 190, 'router', 'CE（B 社）', { sub: 'ポート 8192〜12287' });
    s += dev(340, 125, 'cloud', 'IPv6 網') + dev(530, 125, 'router', 'BR', { sub: '事業者側' });
    s += wire(120, 66, 298, 116) + wire(120, 184, 298, 134) + wire(378, 125, 500, 125) + wire(560, 125, 610, 125);
    s += t(660, 129, 'IPv4 の', { size: 11.5, anchor: 'middle' }) + t(660, 145, 'インターネット', { size: 11.5, anchor: 'middle' });
    s += box(440, 20, 260, 44, ['A 社・B 社とも IPv4 アドレス 192.0.2.50 を', '使い、ポートの範囲で分けて共有する'], { c: 'b', size: 11.5 });
    s += t(20, 262, ['MAP-E（RFC 7597）: 自社のルータ（CE）が IPv4 を IPv6 に入れて BR へ送る。NAPT も CE で行い、', '変換後のポート番号を自分に割り当てられた範囲（PSID で決まる）に限る。', '1 つの IPv4 アドレスを複数の契約者で使うので、外から決まったポートで接続を受けることはできない。'], { size: 11.5 });
    return svg(720, 318, s, 'IPoE の IPv4（MAP-E）');
  })();
  const ispInbound = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 固定 IP（PPPoE）: 本社から拠点の 203.0.113.12 に VPN の接続を始められる', '② IPoE の IPv4（DS-Lite・MAP-E）: 外から接続を始められない'], tones: ['g', 'r'] });
    let s = P.s;
    let y = P.ys[0] + 80, D = [[100, 'router', 'HQ-R1', '本社'], [360, 'cloud', 'インターネット'], [620, 'router', 'BR-R12', '203.0.113.12']];
    s += row(y, D) + flow(y, D, 0, 2, 'IKE（UDP 500）', 'g', { off: -26 });
    y = P.ys[1] + 80; D = [[100, 'router', 'HQ-R1', '本社'], [360, 'router', 'AFTR / BR', '事業者側'], [620, 'router', 'BR-R12', 'IPv4 は共有']];
    s += row(y, D) + flow(y, D, 0, 1, 'IKE（UDP 500）', 'r', { off: -26 }) + ng(420, y - 20) + t(436, y - 22, 'BR-R12 へ転送できない', { size: 11.5, fill: C.red });
    s += t(20, P.ys[1] + P.h + 24, '拠点間 VPN の受け側（外から接続を受ける側）には、固定 IP の回線を使う。', { size: 11.5 });
    return svg(720, P.ys[1] + P.h + 38, s, '外から接続を受けられるか');
  })();
  const ispEx = (() => {
    const V = ['#BR-R12(config)#', 'interface GigabitEthernet0/0/0', ' pppoe enable group global', ' pppoe-client dial-pool-number 1', 'interface Dialer1', ' ip address negotiated', ' ip mtu 1454', ' ip tcp adjust-mss 1414', ' encapsulation ppp', ' dialer pool 1', ' ppp chap hostname user@isp.example.jp', ' ppp chap password ********', ' ip nat outside', 'ip route 0.0.0.0 0.0.0.0 Dialer1'];
    let s = term(20, 10, 480, V);
    s += termNums(termAt(20, 10), V, [[[[3, 1, 32]], 1], [[[5, 1, 22]], 2], [[[6, 1, 12], [7, 1, 23]], 3], [[[9, 1, 14]], 1], [[[10, 1, 38], [11, 1, 28]], 4], [[[13, 0, 32]], 5]], { x: 520 });
    const y = 10 + termH(V.length) + 24;
    s += t(20, y, ['① 物理 IF と Dialer を dial-pool 1 で結ぶ　② アドレスは ISP から受け取る（固定 IP の契約なら毎回 203.0.113.12）', '③ フレッツの MTU と MSS　④ ISP の認証（CHAP）　⑤ インターネットへの経路は Dialer1'], { size: 11.5 });
    return svg(720, y + 36, s, '使用例: 拠点ルータの PPPoE 接続（固定 IP 1 個）');
  })();

  L['wan-isp'] = {
    lead: '拠点がインターネットにつなぐときは、アクセス回線（日本ではフレッツ光が多い）の上で ISP と接続します。接続の方式は、PPP で ISP の認証を受ける PPPoE（RFC 2516）と、IPv6 で直接つなぐ IPoE の 2 つです。'
      + '<ul class="lead-pts"><li>回線と ISP は別の契約で、障害の連絡先も別です。</li><li>PPPoE はヘッダの分 MTU が減ります（フレッツの IPv4 は 1454 バイト）。</li><li>IPoE の IPv4（DS-Lite・MAP-E）は事業者側か自社のルータで NAT され、外から接続を始められません。</li><li>外から VPN を受ける拠点は、固定 IP の契約にします。</li></ul>',
    secs: [
      S('回線と ISP', 'wan-isp:1', ispPath, {
        need: '「インターネットにつながらない」とき、回線と ISP のどちらに連絡するかを決める必要があります。',
        what: 'アクセス回線（ONU からフレッツ網まで）は回線事業者、インターネットへの接続とアドレスは ISP が提供します。契約も別です。',
        result: 'ONU のランプ・リンクの状態は回線、PPPoE の認証やアドレスは ISP、と連絡先を分けられます。',
        check: '台帳（ドキュメントの教材）で、回線の ID と ISP の契約 ID を確かめてから連絡します。',
      }),
      S('PPPoE の接続手順', 'wan-isp:2', ispPppoe, {
        need: 'Ethernet には、ISP がユーザ名とパスワードで利用者を確かめる仕組みがありません。',
        what: 'PPPoE は、Discovery（PADI → PADO → PADR → PADS）でセッション ID を決め、その上で PPP を使って CHAP か PAP で認証し、IPCP で IPv4 アドレスを受け取ります（RFC 2516）。',
        result: 'ISP の認証に通ると、Dialer IF に ISP のアドレスが付き、インターネットに出られます。',
        check: code('show pppoe session') + ' でセッションの状態、' + code('show ip interface brief') + ' で Dialer1 のアドレスを見ます。上がらないときは ' + code('debug ppp authentication') + ' で認証の失敗を見ます。',
      }),
      S('PPPoE と MTU', 'wan-isp:3', ispMtu, {
        need: 'PPPoE の区間に 1500 バイトの IP パケットを送ると、入りきらずに分割か破棄になります。',
        what: 'PPPoE のヘッダ 6 バイトと PPP の 2 バイトで、MTU は 1492 以下になります（RFC 2516）。フレッツの IPv4 は 1454 バイトです。',
        result: 'Dialer の ' + code('ip mtu 1454') + ' と ' + code('ip tcp adjust-mss 1414') + ' で、大きい通信だけ止まる障害を防ぎます（MTU・MSS の教材）。',
        check: code('show running-config interface Dialer1') + ' の ip mtu と ip tcp adjust-mss の行を見ます。',
      }),
      S('IPoE の IPv4（DS-Lite）', 'wan-isp:4', ispDslite, {
        need: 'IPoE は IPv6 の接続なので、IPv4 のサイトにはそのままでは届きません。',
        what: 'DS-Lite は、自社のルータ（B4）が IPv4 のパケットを IPv6 に入れて事業者の AFTR に送り、AFTR がトンネルを終端して IPv4 の NAT を行う方式です（RFC 6333）。',
        result: 'PPPoE の設備を通らずに IPv4 のサイトに届きます。NAT は事業者側にあり、自社のルータには IPv4 のグローバルアドレスがありません。',
        check: 'ルータの IPv6 のアドレスと経路、トンネルの状態を見ます（コマンドは機種ごと）。',
      }),
      S('IPoE の IPv4（MAP-E）', 'wan-isp:5', ispMape, {
        need: 'IPv4 のアドレスは足りないので、事業者は 1 つのアドレスを複数の契約者で使います。',
        what: 'MAP-E は、自社のルータ（CE）が NAPT を行い、変換後のポート番号を自分に割り当てられた範囲に限って、IPv6 に入れて BR に送る方式です（RFC 7597）。',
        result: '同じ IPv4 アドレスを、ポート番号の範囲で分けて複数の契約者が使います。使えるポートの数に上限があります。',
        check: 'ルータの画面で、割り当てられた IPv4 アドレスとポートの範囲を見ます。',
      }),
      S('固定 IP と IPoE の IPv4', 'wan-isp:6', ispInbound, {
        need: '拠点間 VPN では、どちらかの拠点が外からの接続を受ける必要があります。',
        what: '固定 IP の契約では、拠点のルータに決まった IPv4 のグローバルアドレスが付きます。IPoE の IPv4 は NAT の内側（DS-Lite）か、ポートの範囲を限った共有（MAP-E）です。',
        result: '固定 IP の拠点は外から VPN の接続を受けられます。IPoE の IPv4 の拠点は、自分から接続を始める側にしかなれません。',
        check: '受け側の拠点の回線が固定 IP か、契約と ' + code('show ip interface brief') + ' のアドレスで確かめます。',
      }),
      S('使用例: 固定 IP の PPPoE 接続', 'wan-isp:7', ispEx, {
        need: '拠点ルータに、ISP の認証・MTU・NAT・経路をそろえて設定する必要があります。',
        what: '物理 IF で PPPoE を有効にし、Dialer1 にアドレスの受け取り、MTU・MSS、CHAP の認証、NAT の outside を設定し、デフォルトルートを Dialer1 に向けます。',
        result: 'Dialer1 に 203.0.113.12 が付き、拠点の PC は NAT を通ってインターネットに出ます。',
        check: code('show pppoe session') + '、' + code('show ip interface brief | include Dialer') + '、拠点の PC からインターネットへの接続を確かめます。',
      }),
    ],
    cmds: [
      ['show pppoe session', 'PPPoE のセッションの状態'],
      ['show ip interface brief | include Dialer', 'ISP から受け取ったアドレス'],
      ['debug ppp negotiation / debug ppp authentication', 'LCP・認証で止まっていないか'],
    ],
    pitfalls: [
      '拠点間 VPN の受け側を、IPoE の IPv4 の回線にして接続できない。',
      'Dialer の MTU・MSS を設定せず、一部の Web サイトやファイル転送だけ止まる。',
      '回線の障害を ISP に、ISP の障害を回線事業者に連絡する。',
    ],
  };

  // ================================================================ ip-mtu
  const mtuWhat = (() => {
    let s = pkt(20, 30, [['IP ヘッダ 20', 120, 'k'], ['TCP ヘッダ 20', 120, 'k'], ['データ 1460（MSS）', 440, 'b']]);
    s += line(20, 78, 700, 78, { c: 'k', start: true, end: true }) + t(360, 96, 'MTU 1500（IP パケット全体の上限）', { size: 12, anchor: 'middle', bold: true });
    s += line(260, 18, 700, 18, { c: 'b', start: true, end: true }) + t(480, 12, 'MSS（TCP のデータ部分の上限）= MTU − 40', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(20, 128, ['MTU は IF が一度に送れる IP パケットの最大長（Ethernet は 1500）。', 'MSS は TCP のデータの最大長で、接続の開始（SYN）で相手に伝える。', 'Ethernet のフレームは、この 1500 に Ethernet ヘッダ 14 と FCS 4 が付く。'], { size: 11.5 });
    return svg(720, 180, s, 'MTU と MSS');
  })();
  const mtuOver = (() => {
    let s = '';
    const R = [['PPPoE（フレッツ）', [['PPPoE+PPP 8', 90, 'k'], ['IP パケット 1454 まで（フレッツ）', 470, 'b']]], ['GRE', [['外側 IP 20', 90, 'k'], ['GRE 4', 50, 'k'], ['元の IP パケット 1476 まで', 420, 'b']]], ['IPsec（ESP・トンネル）', [['外側 IP・ESP など 約 52〜58', 190, 'k'], ['元の IP パケット 約 1440 まで', 370, 'b']]]];
    R.forEach(([h, f], i) => { const y = 20 + i * 70; s += t(20, y + 20, h, { size: 12, bold: true }) + pkt(170, y, f.map((x, j) => j === f.length - 1 ? [x[0], x[1] - 20, x[2]] : x)); });
    s += t(20, 236, ['どれも、外側が 1500 に収まるように、中に入れられる IP パケットが小さくなる。', 'GRE と IPsec を重ねるときは、よくある組み合わせを含む値として ip mtu 1400 がよく使われる。'], { size: 11.5 });
    return svg(720, 270, s, 'ヘッダが増える分、中に入る大きさが減る');
  })();
  const mtuPmtud = (() => {
    let s = seq([['PC', 90], ['R1', 280], ['R2', 470], ['サーバ', 640]], [
      ['PC', 'R2', '1500 バイト、DF あり', 'b'],
      ['R2', 'PC', 'ICMP Type 3 Code 4（次の区間の MTU 1400）', 'r'],
      ['PC', 'サーバ', '1400 バイトで送り直す', 'g'],
    ], { y: 10, gap: 40 });
    s += line(470, 168, 640, 168, { c: 'k', start: true, end: true }) + t(555, 162, 'MTU 1400 の区間', { size: 11, anchor: 'middle' });
    s += t(20, 206, ['R2 は MTU を超える DF 付きのパケットを破棄し、送信元に Fragmentation needed を返す（RFC 1191）。', '送信元はその宛先への大きさを下げて送り直す。これがパス MTU 探索（PMTUD）。'], { size: 11.5 });
    return svg(720, 240, s, 'パス MTU 探索（PMTUD）');
  })();
  const mtuBh = (() => {
    let s = seq([['PC', 90], ['FW', 280], ['R2', 470], ['サーバ', 640]], [
      ['PC', 'R2', '1500 バイト、DF あり', 'b'],
      ['R2', 'FW', 'ICMP Type 3 Code 4', 'r', { x: true }],
      ['PC', 'R2', '1500 バイトで再送（届かない）', 'b'],
      ['PC', 'R2', '1500 バイトで再送（届かない）', 'b'],
    ], { y: 10, gap: 36 });
    s += t(20, 222, ['途中の FW が ICMP を遮断すると、送信元は MTU が小さいことを知らずに同じ大きさで再送を続ける。', 'ping（32 バイト）や TCP の接続の開始（SYN）は通るのに、大きいデータだけ届かない（PMTU ブラックホール）。'], { size: 11.5 });
    return svg(720, 256, s, 'ICMP が遮断されると PMTUD が働かない');
  })();
  const mtuMss = (() => {
    let s = seq([['PC', 100], ['BR-R12', 360], ['サーバ', 620]], [
      ['PC', 'BR-R12', 'SYN（MSS 1460）', 'b'],
      ['BR-R12', 'サーバ', 'SYN（MSS 1360 に書き換え）', 'g'],
      ['サーバ', 'BR-R12', 'SYN-ACK（MSS 1460）', 'b'],
      ['BR-R12', 'PC', 'SYN-ACK（MSS 1360 に書き換え）', 'g'],
    ], { y: 10, gap: 36 });
    s += t(20, 222, ['ip tcp adjust-mss 1360 の IF を通る SYN の MSS が設定値より大きければ、設定値に書き換える（行き・帰りとも）。', '両端はデータを 1360 バイト以下にして送るので、IP パケットは 1400 バイトに収まる。UDP には効かない。'], { size: 11.5 });
    return svg(720, 256, s, 'ip tcp adjust-mss が SYN の MSS を書き換える');
  })();
  const mtuPing = (() => {
    const V = ['#C:\\>ping -f -l 1472 10.0.1.20', 'Packet needs to be fragmented but DF set.', '#C:\\>ping -f -l 1426 10.0.1.20', 'Reply from 10.0.1.20: bytes=1426 time=12ms TTL=125'];
    let s = term(20, 10, 520, V);
    s += termNums(termAt(20, 10), V, [[[[1, 0, 41]], 1], [[[3, 0, 20]], 2]], { x: 560 });
    const y = 10 + termH(4) + 24;
    s += t(20, y, ['-f は DF を付ける、-l はデータの大きさ。IP パケットの大きさはデータ + 28（IP 20 + ICMP 8）。', '① 1472 + 28 = 1500 は途中で通れない　② 1426 + 28 = 1454 は通る → 経路の MTU は 1454（PPPoE の区間）', 'データの大きさを変えながら、通る最大を探す。'], { size: 11.5 });
    return svg(720, y + 54, s, 'ping で経路の MTU を探す（Windows）');
  })();
  const mtuEx = (() => {
    let s = '';
    const D = [[70, 'pc', 'PC', 'MTU 1500'], [270, 'router', 'BR-R12'], [470, 'cloud', 'インターネット'], [650, 'router', 'HQ-R1']];
    s += row(70, D);
    s += t(370, 30, 'Dialer1（PPPoE）MTU 1454 / Tunnel1（VTI）MTU 1400', { size: 11.5, anchor: 'middle', fill: C.blue });
    const V = ['#BR-R12(config)#', 'interface Dialer1', ' ip mtu 1454', ' ip tcp adjust-mss 1414', 'interface Tunnel1', ' ip mtu 1400', ' ip tcp adjust-mss 1360'];
    s += term(20, 130, 420, V);
    const A = termAt(20, 130);
    s += termNums(A, V, [[[[2, 1, 12], [3, 1, 23]], 1], [[[5, 1, 12], [6, 1, 23]], 2]], { x: 456 });
    s += t(490, (A.row(2) + A.row(3)) / 2 + 4, ['インターネットに直接出る通信', '（Dialer1、MSS = 1454 − 40）'], { size: 11.5 });
    s += t(490, (A.row(5) + A.row(6)) / 2 + 4, ['本社への VPN の通信', '（Tunnel1、MSS = 1400 − 40）'], { size: 11.5 });
    return svg(720, 130 + termH(V.length) + 16, s, '使用例: PPPoE と VTI の拠点ルータ');
  })();

  L['ip-mtu'] = {
    lead: 'MTU は IF が一度に送れる IP パケットの最大長（Ethernet で 1500 バイト）、MSS は TCP のデータ部分の最大長（MTU − 40）です。PPPoE・GRE・IPsec はヘッダを足すので、その区間の MTU が小さくなり、ルータで MTU と MSS を調整します。'
      + '<ul class="lead-pts"><li>大きいパケットは、DF があれば破棄されて ICMP Type 3 Code 4 が返ります（PMTUD）。</li><li>この ICMP が遮断されると、大きいデータだけ届かなくなります。</li><li>ip tcp adjust-mss は TCP の SYN の MSS を書き換えます（UDP には効きません）。</li><li>ping -f -l で、経路の MTU を探せます。</li></ul>',
    secs: [
      S('MTU と MSS とは', 'ip-mtu:1', mtuWhat, {
        need: '経路の途中に MTU の小さい区間があると、大きいパケットだけが届かなくなります。',
        what: 'MTU は IP パケット全体の上限、MSS は TCP のデータ部分の上限です。IPv4・オプションなしで MSS = MTU − 40（IP 20 + TCP 20）です。',
        result: 'MTU 1500 の区間では、TCP は 1 パケットに最大 1460 バイトのデータを入れます。',
        check: 'キャプチャで SYN の Options の Maximum segment size を見ます。ルータでは ' + code('show interfaces Gi0/0/0 | include MTU') + ' を見ます。',
      }),
      S('ヘッダが増える区間', 'ip-mtu:2', mtuOver, {
        need: 'VPN やトンネルを足した区間だけ、特定のアプリケーションが使えなくなることがあります。',
        what: 'PPPoE は 8 バイト、GRE は 24 バイト、IPsec（ESP・トンネルモード）は約 52〜58 バイトのヘッダを足します。',
        result: '外側が 1500 に収まるように、中に入れられる IP パケットが小さくなります。GRE と IPsec を重ねるときは ' + code('ip mtu 1400') + ' がよく使われます。',
        check: 'トンネル IF・Dialer の ' + code('show ip interface Tunnel1 | include MTU') + ' で IP の MTU を見ます。',
      }),
      S('パス MTU 探索（PMTUD）', 'ip-mtu:3', mtuPmtud, {
        need: '送信元は、途中の区間の MTU を知りません。',
        what: '送信元が DF ビットを付けて送り、MTU を超える区間のルータは破棄して ICMP Type 3 Code 4（次の区間の MTU 入り）を返します（RFC 1191）。',
        result: '送信元は大きさを下げて送り直し、途中で分割されずに届くようになります。',
        check: 'キャプチャで ICMP Type 3 Code 4 と、その後の小さいパケットを見ます。',
      }),
      S('PMTU ブラックホール', 'ip-mtu:4', mtuBh, {
        need: 'ICMP をすべて FW で遮断している環境があります。',
        what: 'Type 3 Code 4 が遮断されると、送信元は MTU が小さいことを知らず、同じ大きさで再送を続けます。',
        result: 'ping や接続の開始は通るのに、Web のページが途中で止まる、ファイルのコピーが始まらない、という症状になります。',
        check: 'キャプチャで同じ大きさのセグメントの再送が続き、ICMP が返ってこないことを見ます。FW のポリシーで ICMP Type 3 Code 4 を許可しているか確かめます。',
      }),
      S('ip tcp adjust-mss', 'ip-mtu:5', mtuMss, {
        need: 'PMTUD に頼らず、TCP のパケットを最初から小さくしたいことがあります。',
        what: code('ip tcp adjust-mss') + ' は、その IF を通る TCP の SYN の MSS が設定値より大きければ書き換えます。行きと帰りの両方の SYN に効きます。',
        result: '両端の端末はデータを設定値以下にして送るので、分割も破棄も起きません。UDP には効きません。',
        check: 'ルータの前後のキャプチャで、SYN の MSS が 1460 から 1360 に変わっていることを見ます。',
      }),
      S('ping で経路の MTU を探す', 'ip-mtu:6', mtuPing, {
        need: '経路のどこかの MTU が小さいとき、その値を知りたいことがあります。',
        what: 'Windows の ' + code('ping -f -l &lt;データの大きさ&gt;') + ' は、DF を付けて指定の大きさで送ります。IP パケットはデータ + 28 バイトです。',
        result: '通らない大きさでは Packet needs to be fragmented but DF set. が出ます。大きさを変えて、通る最大から経路の MTU が分かります。',
        check: '1472（= 1500）で通らず 1426（= 1454）で通れば、PPPoE の区間がある経路です。',
      }),
      S('使用例: PPPoE と VTI の拠点', 'ip-mtu:7', mtuEx, {
        need: '拠点ルータには、インターネットに直接出る通信と、VPN に入る通信の 2 つの大きさがあります。',
        what: 'Dialer1 は PPPoE のフレッツの値 1454、Tunnel1 はさらに IPsec の分を引いた 1400 にし、それぞれ MSS を MTU − 40 にします。',
        result: 'PC の MTU が 1500 のままでも、TCP の通信は分割されずに本社まで届きます。',
        check: '本社のサーバへ ' + code('ping -f -l 1372 10.0.1.20') + '（1400）が通ることを確かめます。',
      }),
    ],
    cmds: [
      ['ping -f -l 1472 &lt;宛先&gt;', '1500 バイトの DF 付きで届くか（Windows）'],
      ['show ip interface Tunnel1 | include MTU', 'IF の IP の MTU'],
      ['ip tcp adjust-mss 1360', 'SYN の MSS を書き換える（IF の設定）'],
    ],
    pitfalls: [
      'ip mtu と同じ値を ip tcp adjust-mss に入れる（MSS は MTU − 40）。',
      'ICMP をすべて遮断して、PMTUD が動かなくなる。',
      'ping（32 バイト）が通るので、MTU の問題を見逃す。',
      'トンネルの片側だけ ip mtu を変え、OSPF の隣接が ExStart で止まる。',
    ],
  };

  // ================================================================ wan-closed
  const wcWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['① 閉域網: 契約した拠点どうしだけがつながるキャリアの網', '② インターネット: 不特定の相手とつながる'] });
    let s = P.s, y = P.ys[0] + 90;
    s += zone(220, P.ys[0] + 38, 280, 116, 'キャリアの網（A 社専用）', 'b');
    s += dev(90, y, 'router', '本社') + dev(360, y, 'cloud', '') + dev(630, y - 30, 'router', '大阪') + dev(630, y + 40, 'router', '福岡');
    s += wire(120, y, 316, y, { c: 'b' }) + wire(398, y - 6, 600, y - 30, { c: 'b' }) + wire(398, y + 6, 600, y + 40, { c: 'b' });
    y = P.ys[1] + 90;
    s += dev(90, y, 'router', '本社') + dev(360, y, 'cloud', 'インターネット') + dev(630, y, 'pc', '不特定の相手');
    s += wire(120, y, 316, y) + wire(398, y, 608, y);
    return svg(720, P.ys[1] + P.h + 8, s, '閉域網とインターネット');
  })();
  const wcIpvpn = (() => {
    let s = '';
    s += zone(205, 74, 330, 70, '', 'b') + t(370, 162, 'キャリアの網（IP-VPN）', { size: 12, anchor: 'middle', bold: true, fill: C.blue });
    const D = [[70, 'router', 'HQ-CE1', '本社'], [250, 'router', 'PE'], [470, 'router', 'PE'], [650, 'router', 'BR12-CE', '拠点']];
    s += row(90, D);
    s += flow(90, D, 0, 1, '10.0.0.0/16（BGP）', 'b', { off: -18 });
    s += flow(90, D, 1, 2, 'MP-BGP', 'k', { off: -18 });
    s += flow(90, D, 2, 3, '10.0.0.0/16', 'g', { off: -18 });
    s += t(20, 196, ['CE（自社のルータ）は自分の PE とだけ経路をやり取りする。PE どうしがキャリアの網の中で経路を運ぶ（RFC 4364）。', 'HQ-CE1 と BR12-CE はルーティングのピアにならない。拠点のルータどうしで OSPF を張ることはできない。'], { size: 11.5 });
    return svg(720, 230, s, 'IP-VPN: キャリアが L3 でルーティングする');
  })();
  const wcEther = (() => {
    let s = '';
    s += zone(150, 20, 420, 160, 'キャリアの網（広域イーサネット、L2）', 'b');
    s += dev(80, 100, 'router', 'HQ-R1', { sub: '192.168.100.1' }) + dev(640, 70, 'router', 'OSK-R1', { sub: '192.168.100.12' }) + dev(640, 150, 'router', 'FUK-R1', { sub: '192.168.100.13' });
    s += line(250, 60, 250, 160, { c: 'b', w: 3, arrow: false }) + t(260, 196, 'セグメント 192.168.100.0/24', { size: 11.5, fill: C.blue });
    s += wire(110, 100, 250, 100) + wire(250, 70, 610, 70) + wire(250, 150, 610, 150);
    s += t(430, 62, 'HQ-R1 と OSPF の隣接（FULL）', { size: 11.5, anchor: 'middle', fill: C.green }) + t(430, 142, 'HQ-R1 と OSPF の隣接（FULL）', { size: 11.5, anchor: 'middle', fill: C.green });
    s += t(20, 232, ['拠点のルータどうしが同じセグメントにいるように見え、ARP や OSPF の Hello を直接やり取りする。', 'ルーティングは自社で設計・運用する。拠点が多いと隣接の数が増える（DR の位置を決める）。'], { size: 11.5 });
    return svg(720, 266, s, '広域イーサネット: 自社のルータどうしでルーティングする');
  })();
  const wcVrf = (() => {
    let s = box(240, 20, 240, 180, null, { c: 'k' }) + t(360, 40, 'PE', { size: 13, anchor: 'middle', bold: true });
    s += box(260, 54, 200, 60, ['VRF A 社', '10.0.0.0/16 → A 社の本社'], { c: 'b', size: 11.5 }) + box(260, 126, 200, 60, ['VRF B 社', '10.0.0.0/16 → B 社の本社'], { c: 'k', size: 11.5 });
    s += dev(90, 84, 'router', 'A 社の CE') + dev(90, 156, 'router', 'B 社の CE');
    s += wire(120, 84, 258, 84, { c: 'b' }) + wire(120, 156, 258, 156);
    s += t(500, 70, ['同じ 10.0.0.0/16 でも、', '契約者ごとの経路表（VRF）に', '分かれているので混ざらない。'], { size: 11.5 });
    s += t(20, 232, 'PE どうしは RD で契約者ごとの経路を区別し、RT でどの VRF に入れるかを決めて運ぶ（RFC 4364）。', { size: 11.5 });
    return svg(720, 250, s, 'PE の中で契約者ごとに経路表を分ける');
  })();
  const wcAdv = (() => {
    const P = panels(2, { dir: 'v', h: 150, heads: ['① 本社に 10.0.50.0/24 を新設したが、HQ-CE1 の BGP で広告していない', '② network 10.0.50.0 mask 255.255.255.0 を足した後'], tones: ['r', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 84, D = [[90, 'router', 'HQ-CE1', '10.0.50.0/24 新設'], [360, 'cloud', 'IP-VPN'], [630, 'router', 'BR12-CE', '経路なし']];
    s += row(y, D) + flow(y, D, 2, 1, '10.0.50.0/24 宛て', 'r', { off: -26, ng: true });
    y = P.ys[1] + 84; D = [[90, 'router', 'HQ-CE1', 'network を追加'], [360, 'cloud', 'IP-VPN'], [630, 'router', 'BR12-CE', '10.0.50.0/24 あり']];
    s += row(y, D) + flow(y, D, 0, 2, '10.0.50.0/24 を広告', 'g', { off: -26 });
    s += t(20, P.ys[1] + P.h + 24, '回線は up でも、CE が広告していない経路はキャリアの網に入らない。', { size: 11.5 });
    return svg(720, P.ys[1] + P.h + 38, s, '経路を渡していないと、他の拠点に届かない');
  })();
  const wcDual = (() => {
    let s = '';
    s += dev(90, 110, 'router', 'HQ-CE1');
    s += dev(360, 50, 'cloud', 'キャリア A') + dev(360, 170, 'cloud', 'キャリア B') + dev(630, 110, 'router', 'BR12-CE');
    s += wire(118, 100, 316, 56, { c: 'g', w: 2.4 }) + wire(118, 120, 316, 166, { dash: true }) + wire(398, 56, 602, 100, { c: 'g', w: 2.4 }) + wire(398, 166, 602, 120, { dash: true });
    s += t(200, 54, 'LOCAL_PREF 200（優先）', { size: 11.5, anchor: 'middle', fill: C.green }) + t(200, 178, 'LOCAL_PREF 100（予備）', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += t(20, 236, ['回線を 2 系統にし、BGP の属性（LOCAL_PREF・AS-PATH）でどちらを使うかを決める（BGP 属性の教材）。', '優先の回線が切れると、BGP のピアが落ちて予備の回線の経路に切り替わる。'], { size: 11.5 });
    return svg(720, 270, s, '閉域網の冗長化');
  })();
  const wcEx = (() => {
    let s = '';
    const D = [[70, 'router', 'HQ-CE1', 'AS 65001'], [260, 'router', 'PE', 'AS 64512'], [470, 'router', 'PE'], [650, 'router', 'BR12-CE', '10.12.0.0/24']];
    s += row(50, D) + t(165, 32, '172.16.0.0/30', { size: 11, anchor: 'middle', fill: C.sub });
    const V = ['#HQ-CE1#show ip bgp summary', 'Neighbor        V    AS MsgRcvd MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd', '172.16.0.2      4 64512    1203    1188       42    0    0 3d02h           12'];
    s += term(20, 110, 680, V);
    const A = termAt(20, 110);
    s += termNumBelow(A, V[2], 2, 0, 10, 1, 110 + termH(3) + 18) + termNumBelow(A, V[2], 2, V[2].length - 2, V[2].length, 2, 110 + termH(3) + 18);
    const y = 110 + termH(3) + 52;
    s += t(20, y, ['① PE のネイバー（172.16.0.2、AS 64512）', '② 受け取った経路の数。数字なら Established（Idle・Active ならピアが上がっていない）', 'HQ-CE1 の設定: router bgp 65001 / neighbor 172.16.0.2 remote-as 64512 / network 10.0.0.0 mask 255.255.0.0'], { size: 11.5 });
    return svg(720, y + 56, s, '使用例: 本社の CE と PE の BGP');
  })();

  L['wan-closed'] = {
    lead: '閉域網は、キャリアの網の中で、契約した拠点どうしだけを結ぶ WAN のサービスです。キャリアが L3 でルーティングする IP-VPN（RFC 4364）と、L2 で拠点をつなぎ自社がルーティングする広域イーサネットがあります。'
      + '<ul class="lead-pts"><li>IP-VPN では、自社のルータ（CE）はキャリアのルータ（PE）とだけ経路をやり取りします。</li><li>広域イーサネットでは、拠点のルータどうしが同じセグメントで OSPF などを張ります。</li><li>CE が広告していない経路は、回線が up でも他の拠点に届きません。</li><li>インターネット VPN より品質が安定し、費用は高くなります。</li></ul>',
    secs: [
      S('閉域網とは', 'wan-closed:1', wcWhat, {
        need: '本社と拠点のように、離れた場所を、キャリア（通信回線を提供する会社）の回線で結ぶネットワークを <b>WAN</b> と呼びます。本社と拠点を結ぶとき、インターネットの上では品質が他の利用者の通信に左右されます。',
        what: '閉域網は、キャリアの網の中で契約した拠点どうしだけを結ぶサービスです。インターネットを通りません。',
        result: '遅延・帯域の品質が契約で決まり、外部から直接届きません。費用はインターネット VPN より高く、拠点の追加に工事の期間がかかります。',
        check: '台帳で、拠点ごとの回線の種類（IP-VPN・広域イーサネット・インターネット VPN）と回線 ID を確かめます。',
      }),
      S('IP-VPN', 'wan-closed:2', wcIpvpn, {
        need: '拠点が多いと、拠点どうしの経路を自社で全部組むのは大変です。',
        what: '<b>CE</b> は自社の側に置くルータ、<b>PE</b> はその回線を受けるキャリアの側のルータです。IP-VPN では、CE がキャリアの PE に自拠点の経路を渡し（スタティック・BGP など）、PE どうしがキャリアの網の中で経路を運びます（RFC 4364）。',
        result: '各拠点は自分の PE とやり取りするだけで、全拠点の経路を受け取れます。CE どうしは直接のピアになりません。',
        check: 'CE で ' + code('show ip bgp summary') + ' の PE のネイバーと受け取った経路の数、' + code('show ip route bgp') + ' で他の拠点の経路を見ます。',
      }),
      S('広域イーサネット', 'wan-closed:3', wcEther, {
        need: 'ルーティングを自社で自由に設計したい、IP 以外のプロトコルも運びたい場合があります。',
        what: '広域イーサネットは、キャリアの網が L2 で拠点をつなぎます。拠点のルータどうしが同じセグメントにいるように見えます。',
        result: '自社のルータどうしで OSPF などの隣接を張り、経路を自分で決められます。拠点が多いと隣接の数が増えます。',
        check: code('show ip ospf neighbor') + ' で他の拠点のルータが FULL か、' + code('show ip route ospf') + ' を見ます。',
      }),
      S('PE の中の VRF', 'wan-closed:4', wcVrf, {
        need: 'キャリアの網には多くの企業が同じプライベートアドレス（10.0.0.0/16 など）でつながっています。',
        what: 'PE は契約者ごとに経路表（VRF）を分け、RD で経路を区別し、RT でどの VRF に入れるかを決めます（RFC 4364）。',
        result: '同じアドレスを使う企業どうしの経路が混ざらず、他の企業の拠点には届きません。',
        check: 'VRF はキャリアの中の設定なので、利用者からは見えません。自社のルータで VRF を使う場合は VRF の教材を参照します。',
      }),
      S('経路を渡していないとき', 'wan-closed:5', wcAdv, {
        need: '本社に新しいサブネットを作ったのに、拠点から届かないことがあります。',
        what: 'IP-VPN では、CE が BGP（や契約で決めた方式）で広告した経路だけがキャリアの網に入ります。',
        result: '広告していないサブネットは、回線が up でも他の拠点の経路表に載りません。' + code('network') + ' を足すと届くようになります。',
        check: 'CE で ' + code('show ip bgp neighbors 172.16.0.2 advertised-routes') + ' に新しいサブネットがあるか、拠点で ' + code('show ip route 10.0.50.0') + ' を見ます。',
      }),
      S('2 回線の冗長化', 'wan-closed:6', wcDual, {
        need: '閉域網の回線が 1 本だと、回線の障害で拠点が止まります。',
        what: '回線を 2 系統にし、BGP の LOCAL_PREF や AS-PATH で優先する回線を決めます。',
        result: '優先の回線が切れると、BGP のピアが落ちて予備の回線の経路に切り替わります。',
        check: code('show ip bgp') + ' で、同じ宛先の経路が 2 つあり、優先側に &gt; が付いていることを見ます。',
      }),
      S('使用例: 本社の CE と PE', 'wan-closed:7', wcEx, {
        need: '本社の経路を IP-VPN に渡し、拠点の経路を受け取る設定が必要です。',
        what: 'HQ-CE1 で PE（172.16.0.2、キャリアの AS 64512）と BGP のピアを張り、本社の 10.0.0.0/16 を広告します。',
        result: '拠点の BR12-CE に本社の経路が届き、本社にも拠点の 10.12.0.0/24 が届きます。',
        check: code('show ip bgp summary') + ' の State/PfxRcd に経路の数が出ていることを見ます（図の ②）。',
      }),
    ],
    cmds: [
      ['show ip bgp summary', 'PE とのピアの状態と受け取った経路の数'],
      ['show ip bgp neighbors &lt;PE&gt; advertised-routes', 'PE に渡している経路'],
      ['show ip ospf neighbor', '広域イーサネットの他の拠点との隣接'],
    ],
    pitfalls: [
      'IP-VPN の拠点のルータどうしで、OSPF の隣接を張ろうとする。',
      '新しいサブネットを作ったが、CE の BGP で広告していない。',
      '回線の障害をキャリアに連絡するとき、回線 ID・拠点・時刻を伝えない。',
    ],
  };

  // ================================================================ rt-tunnel
  const tnWhat = (() => {
    let s = '';
    const D = [[90, 'router', 'HQ-R1', '203.0.113.1'], [360, 'cloud', 'インターネット'], [630, 'router', 'BR12-R1', '198.51.100.12']];
    s += row(120, D);
    s += `<path d="M120,96 C220,40 500,40 600,96" fill="none" stroke="${C.blue}" stroke-width="3"/>`;
    s += t(360, 44, 'Tunnel1（172.31.12.0/30）: 論理的な 1 本のリンク', { size: 12, anchor: 'middle', fill: C.blue, bold: true });
    s += t(360, 70, 'OSPF の隣接（FULL）', { size: 11.5, anchor: 'middle', fill: C.green });
    s += t(20, 202, ['トンネルはパケットを別の IP ヘッダで包んで 2 台の間で運び、その 2 台を 1 本のリンクでつないだように扱う。', 'トンネル IF に IP を付け、OSPF などのルーティングプロトコルを動かせる。'], { size: 11.5 });
    return svg(720, 236, s, 'トンネルとは');
  })();
  const tnGre = (() => {
    let s = t(20, 20, '元のパケット（拠点の PC → 本社のサーバ）', { size: 12, bold: true });
    s += pkt(250, 30, [['IP 10.12.0.10 → 10.0.1.20', 270, 'k'], ['データ', 150, 'k']]);
    s += t(20, 100, 'GRE で包んだ後（インターネットを通る形）', { size: 12, bold: true });
    s += pkt(20, 110, [['外側 IP 198.51.100.12 → 203.0.113.1（47）', 290, 'b'], ['GRE 0x0800', 90, 'b'], ['IP 10.12.0.10 → 10.0.1.20', 200, 'k'], ['データ', 100, 'k']]);
    s += t(20, 174, ['外側の IP は tunnel source と tunnel destination（プロトコル番号 47 = GRE）。', 'GRE の Protocol Type 0x0800 は中身が IPv4（RFC 2784）。インターネットのルータは外側のアドレスだけを見る。', '外側 IP 20 + GRE 4 で合計 24 バイト増える。GRE だけでは暗号化されない。'], { size: 11.5 });
    return svg(720, 226, s, 'GRE のカプセル化');
  })();
  const tnVti = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 186, heads: ['① crypto map（ポリシーベース）: ACL に一致した通信を暗号化する', '② VTI（ルートベース）: 経路で Tunnel1 に向けた通信を暗号化する'] });
    let s = P.s;
    const res = (k, a, b) => { const x = P.xs[k] + 30, y = P.ys[k] + 128; return ok(x, y + 6) + t(x + 16, y + 4, a[0], { size: 11.5 }) + (b[0] ? ok(x + 330, y + 6) : ng(x + 330, y + 6)) + t(x + 346, y + 4, b[1], { size: 11.5 }); };
    s += term(P.xs[0] + 20, P.ys[0] + 42, 640, ['access-list 110 permit ip 10.12.0.0 0.0.0.255 10.0.0.0 0.0.255.255', 'crypto map CMAP 10 ipsec-isakmp', ' match address 110']);
    s += res(0, ['ACL 110 に一致した通信を暗号化'], [false, 'OSPF の Hello（マルチキャスト）は運べない']);
    s += t(P.xs[0] + 20, P.ys[0] + 164, '拠点や宛先を足すたびに、両端の ACL を書き足す。', { size: 11.5 });
    s += term(P.xs[1] + 20, P.ys[1] + 42, 640, ['interface Tunnel1', ' tunnel mode ipsec ipv4', ' tunnel protection ipsec profile IPSEC-PROF']);
    s += res(1, ['Tunnel1 に向いた経路の通信を暗号化'], [true, 'OSPF の Hello も運べる']);
    s += t(P.xs[1] + 20, P.ys[1] + 164, 'OSPF で経路を受け取れば、拠点を足しても ACL は要らない。', { size: 11.5 });
    return svg(720, P.ys[1] + P.h + 8, s, 'VTI と crypto map の違い');
  })();
  const tnOspf = (() => {
    let s = '';
    s += dev(90, 60, 'router', 'HQ-R1', { sub: '10.0.0.0/16' }) + dev(630, 60, 'router', 'BR12-R1', { sub: '10.12.0.0/24' });
    s += wire(120, 60, 600, 60, { c: 'b', w: 3 }) + t(360, 50, 'Tunnel1', { size: 12, anchor: 'middle', fill: C.blue, bold: true });
    s += side(120, 60, 600, 60, { off: 20, c: 'g', trim: [4, 4] }) + side(600, 60, 120, 60, { off: 34, c: 'g', trim: [4, 4] });
    s += t(360, 110, 'OSPF の Hello（224.0.0.5）と経路の情報（両方向）', { size: 11.5, anchor: 'middle', fill: C.green });
    const V = ['#BR12-R1#show ip route ospf', 'O        10.0.0.0/16 [110/1001] via 172.31.12.1, 00:12:40, Tunnel1'];
    s += term(20, 136, 640, V);
    const A = termAt(20, 136);
    s += termNumBelow(A, V[1], 1, V[1].indexOf('10.0.0.0'), V[1].indexOf('10.0.0.0') + 11, 1, 136 + termH(2) + 18) + termNumBelow(A, V[1], 1, V[1].indexOf('Tunnel1'), V[1].indexOf('Tunnel1') + 7, 2, 136 + termH(2) + 18);
    s += t(20, 136 + termH(2) + 52, '① 本社の経路を OSPF で受け取った　② 出力 IF は Tunnel1（トンネルの先の HQ-R1 が次のホップ）', { size: 11.5 });
    return svg(720, 136 + termH(2) + 66, s, 'トンネルの上で OSPF を動かす');
  })();
  const tnRec = (() => {
    const P = panels(2, { dir: 'v', h: 190, heads: ['① 203.0.113.0/24 を Tunnel1 の上の OSPF で学習 → 外側の宛先への経路がトンネル自身', '② 外側の宛先 203.0.113.1/32 を物理 IF 側にスタティックで置いた後'], tones: ['r', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 80;
    s += dev(100, y, 'router', 'BR12-R1') + box(240, y - 22, 220, 44, ['203.0.113.1 への経路', '→ Tunnel1（OSPF）'], { c: 'r', size: 11.5 });
    s += arrow(132, y, 238, y, { c: 'r' }) + `<path d="M460,${y} C560,${y} 560,${y - 50} 350,${y - 30}" fill="none" stroke="${C.red}" stroke-width="1.8" marker-end="url(#lk-r)"/>`;
    s += t(590, y + 6, 'GRE をまた', { size: 11.5, fill: C.red }) + t(590, y + 22, 'トンネルに入れる', { size: 11.5, fill: C.red });
    s += term(P.xs[0] + 20, y + 40, 640, ['%TUN-5-RECURDOWN: Tunnel1 temporarily disabled due to recursive routing']);
    y = P.ys[1] + 80;
    s += dev(100, y, 'router', 'BR12-R1') + box(240, y - 22, 240, 44, ['203.0.113.1/32 → 198.51.100.1', '（Gi0/0/0、スタティック）'], { c: 'g', size: 11.5 });
    s += arrow(132, y, 238, y, { c: 'g' }) + dev(620, y, 'cloud', 'インターネット') + arrow(482, y, 574, y, { c: 'g' });
    s += t(P.xs[1] + 20, y + 60, '/32 は OSPF の /24 より長いので優先される。外側の宛先へは物理 IF から出て、トンネルは安定する。', { size: 11.5 });
    return svg(720, P.ys[1] + P.h + 8, s, '再帰ルーティングでトンネルが落ちる');
  })();
  const tnMtu = (() => {
    let s = t(20, 20, 'トンネルの外側が 1500 に収まるように、中に入れる大きさを下げる', { size: 12, bold: true });
    s += pkt(20, 34, [['外側 IP・ESP など', 200, 'k'], ['中に入れる IP パケット（ip mtu 1400）', 480, 'b']]);
    s += t(20, 100, ['GRE は 24 バイト、VTI（IPsec）はそれ以上増える。トンネル IF に ip mtu 1400 と ip tcp adjust-mss 1360 を入れる。', '両端で同じ ip mtu にする。違うと OSPF の DBD の MTU が合わず、隣接が ExStart で止まる（MTU・MSS の教材）。'], { size: 11.5 });
    return svg(720, 134, s, 'トンネルと MTU');
  })();
  const tnEx = (() => {
    const V = ['#BR12-R1(config)#', 'interface Tunnel1', ' ip address 172.31.12.2 255.255.255.252', ' ip mtu 1400', ' ip tcp adjust-mss 1360', ' ip ospf 1 area 0', ' tunnel source GigabitEthernet0/0/0', ' tunnel destination 203.0.113.1', ' tunnel mode ipsec ipv4', ' tunnel protection ipsec profile IPSEC-PROF', 'ip route 0.0.0.0 0.0.0.0 198.51.100.1'];
    let s = term(20, 10, 480, V);
    s += termNums(termAt(20, 10), V, [[[[2, 1, 39]], 1], [[[3, 1, 12], [4, 1, 23]], 2], [[[5, 1, 18]], 3], [[[6, 1, 35], [7, 1, 31]], 4], [[[8, 1, 23], [9, 1, 43]], 5], [[[10, 0, 37]], 6]], { x: 520 });
    const y = 10 + termH(V.length) + 24;
    s += t(20, y, ['① トンネルのアドレス（本社側 .1）　② MTU・MSS　③ OSPF をトンネルで動かす', '④ 外側の送信元と宛先（本社の 203.0.113.1）　⑤ VTI（IPsec のプロファイルは VPN の教材）', '⑥ 外側の宛先へはデフォルトルートで物理 IF から出す'], { size: 11.5 });
    return svg(720, y + 54, s, '使用例: 拠点ルータの VTI');
  })();

  L['rt-tunnel'] = {
    lead: 'トンネルは、パケットを別の IP ヘッダで包んで 2 台のルータの間で運び、1 本のリンクでつないだように扱う仕組みです。GRE（RFC 2784）は暗号化なしで包み、VTI は IPsec で暗号化するトンネルを IF として扱います。'
      + '<ul class="lead-pts"><li>トンネル IF の上で OSPF を動かし、拠点間の経路を自動でやり取りできます。</li><li>VTI は経路でトンネルに向けた通信を暗号化するので、暗号化の対象の ACL が要りません。</li><li>外側の宛先への経路がトンネル自身を向くと、再帰ルーティングでトンネルが落ちます。</li><li>ヘッダが増える分、トンネルの MTU を下げます。</li></ul>',
    secs: [
      S('トンネルとは', 'rt-tunnel:1', tnWhat, {
        need: 'インターネットの上で本社と拠点を結ぶとき、間のルータは自社の経路（10.0.0.0/16 など）を知りません。',
        what: 'トンネルは、自社のパケットを外側の IP ヘッダ（本社と拠点のグローバルアドレス）で包んで運びます。両端のルータには Tunnel1 という IF ができます。',
        result: '2 台は Tunnel1 で直接つながったように扱われ、その上で OSPF の隣接を張れます。',
        check: code('show interfaces Tunnel1') + ' の up / up と Tunnel source / destination を見ます。',
      }),
      S('GRE のカプセル化', 'rt-tunnel:2', tnGre, {
        need: 'インターネットのルータは、自社のプライベートアドレスを宛先にしたパケットを運べません。',
        what: 'GRE は、元のパケットに 4 バイトの GRE ヘッダと外側の IPv4 ヘッダ（プロトコル番号 47）を付けます（RFC 2784）。合計 24 バイト増えます。',
        result: 'インターネットは外側のアドレスだけで運び、受け側のルータが外側を外して元のパケットを自社の網に流します。GRE だけでは暗号化されません。',
        check: 'キャプチャで外側の IP の Protocol が GRE（47）、中に元の IP があることを見ます。',
      }),
      S('VTI と crypto map の違い', 'rt-tunnel:3', tnVti, {
        need: 'crypto map の IPsec では、暗号化する通信を ACL で両端に書き、拠点や宛先を足すたびに書き足します。',
        what: 'VTI は ' + code('tunnel mode ipsec ipv4') + ' のトンネル IF で、経路でその IF に向けた通信を IPsec で暗号化します（Cisco「IPsec Virtual Tunnel Interfaces」）。GRE のヘッダはなく、IP のユニキャストとマルチキャストを運びます。',
        result: 'OSPF の Hello もトンネルを通るので、経路は OSPF で自動で決まり、ACL を書き足さなくてよくなります。',
        check: code('show crypto ipsec sa interface Tunnel1') + ' の encaps / decaps の数が増えていることを見ます。',
      }),
      S('トンネルの上の OSPF', 'rt-tunnel:4', tnOspf, {
        need: '拠点の LAN を足すたびに、本社と拠点のスタティックルートを書き足すのは手間がかかります。',
        what: 'トンネル IF で ' + code('ip ospf 1 area 0') + ' を有効にすると、Hello がトンネルを通って隣接ができ、互いの LAN の経路を交換します。',
        result: '本社の 10.0.0.0/16 が、出力 IF Tunnel1 の OSPF の経路として拠点の経路表に載ります。',
        check: code('show ip ospf neighbor') + ' で相手が FULL（Interface が Tunnel1）、' + code('show ip route ospf') + ' を見ます（図の ①②）。',
      }),
      S('再帰ルーティング', 'rt-tunnel:5', tnRec, {
        need: 'トンネルの上の OSPF で、外側のアドレスのネットワークまで交換すると問題が起きます。',
        what: '外側の宛先（203.0.113.1）への最適な経路がトンネル自身を向くと、GRE のパケットをまたトンネルに入れることになります。ルータは %TUN-5-RECURDOWN を出してトンネルを一時的に落とします。',
        result: '条件が続くと、トンネルが up と down を繰り返します。外側の宛先への /32 のスタティックを物理 IF 側に置くか、外側のアドレスをトンネルの上で広告しないようにして直します。',
        check: code('show ip route 203.0.113.1') + ' の出力 IF が物理 IF（Tunnel1 でない）か、ログの %TUN-5-RECURDOWN を見ます。',
      }),
      S('トンネルと MTU', 'rt-tunnel:6', tnMtu, {
        need: 'トンネルに 1500 バイトのパケットを入れると、外側が 1500 を超えます。',
        what: 'トンネル IF に ' + code('ip mtu 1400') + ' と ' + code('ip tcp adjust-mss 1360') + ' を入れ、中に入れる大きさを下げます（MTU・MSS の教材）。',
        result: '大きいパケットも分割されずに運ばれます。両端で同じ ip mtu にしないと OSPF の隣接が ExStart で止まります。',
        check: code('show ip interface Tunnel1 | include MTU') + ' を両端で比べます。',
      }),
      S('使用例: 拠点ルータの VTI', 'rt-tunnel:7', tnEx, {
        need: '拠点ルータに、トンネル・暗号化・OSPF・外側の経路をまとめて設定します。',
        what: 'Tunnel1 にアドレス・MTU・OSPF・外側の送信元と宛先・VTI を設定し、外側の宛先へはデフォルトルートで物理 IF から出します。',
        result: 'HQ-R1 と OSPF の隣接ができ、本社の経路が Tunnel1 経由で載ります。外側の経路は物理 IF なので再帰ルーティングは起きません。',
        check: code('show ip ospf neighbor') + '、' + code('show ip route 203.0.113.1') + '、' + code('show crypto ipsec sa interface Tunnel1') + ' を見ます。',
      }),
    ],
    cmds: [
      ['show interfaces Tunnel1', 'トンネルの状態、送信元・宛先、方式'],
      ['show ip route &lt;tunnel destination&gt;', '外側の宛先への経路が物理 IF か'],
      ['show crypto ipsec sa interface Tunnel1', 'VTI の暗号化・復号の数'],
      ['show ip ospf neighbor', 'トンネルの上の隣接'],
    ],
    pitfalls: [
      '外側のアドレスのネットワークをトンネルの上の OSPF でも広告し、トンネルが up / down を繰り返す。',
      'tunnel source と tunnel destination を両端で取り違える。',
      'GRE だけでインターネットを通し、暗号化されていない。',
      'トンネルの ip mtu を片側だけ変え、OSPF が ExStart で止まる。',
    ],
  };

  NW.addLearn(L);
})();
