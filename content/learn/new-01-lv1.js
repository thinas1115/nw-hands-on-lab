// スキルツリー Lv1 の空の節を埋める新しいスキルの教材（Issue #135）。
// 中身は docs/research/ の調査メモ（base-cli・l2-discovery・ip-binary・l2-access-dev・ip-addr・ts-host・rt-svi・base-l4・base-icmp・design-param）。
// 図は「図にする動作」の 1 項目に 1 枚で、節に memo: '<スキルID>:<番号>' を書く（tools/memo_figs.js）。
(function () {
  const { svg, t, box, line, wire, arrow, side, dev, table, seq, term, termH, termAt, termMark, termNums, panels, zone, ok, ng, num, note, callout, C } = NW.K;
  const S = (h, memo, fig, body, o = {}) => Object.assign({ h, memo, fig, body: NW.body4(body, h) }, o);
  const code = s => `<code>${s}</code>`;
  const L = {};

  // ================================================================ base-cli
  // 1. CLI とは: コンソール（直結）と SSH（ネットワーク経由）
  const cliWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['① コンソール: 作業 PC と機器のコンソールポートをケーブルで直接つなぐ', '② SSH: 作業 PC から機器の管理 IP へ、ネットワーク経由で接続する'] });
    let s = P.s, y = P.ys[0] + 84;
    s += dev(110, y, 'pc', '作業 PC', { sub: 'Tera Term・PuTTY' }) + dev(560, y, 'switch', 'SW1', { sub: 'コンソールポート' });
    s += wire(134, y, 526, y, { c: 'b', w: 2.4 });
    s += t(330, y - 14, 'コンソールケーブル（RJ-45 / USB）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(330, y + 26, '9600 bps・8 ビット・パリティなし・1 ストップビット', { size: 11, anchor: 'middle', fill: C.sub });
    s += t(330, y + 58, 'IP の設定がなくても接続できる（新しい機器、遠隔から届かなくなった機器）', { size: 11.5, anchor: 'middle' });
    y = P.ys[1] + 84;
    s += dev(90, y, 'pc', '作業 PC', { sub: '10.9.0.20' }) + dev(300, y, 'l3', 'L3SW') + dev(560, y, 'switch', 'SW1', { sub: '管理 IP 192.0.2.11' });
    s += wire(114, y, 268, y) + wire(332, y, 528, y);
    s += side(114, y, 528, y, { off: -30, c: 'b', trim: [4, 4] }) + t(320, y - 40, 'SSH（TCP 22、暗号化）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(330, y + 58, '管理 IP に届けば、どこからでも接続できる（機器の前に行かなくてよい）', { size: 11.5, anchor: 'middle' });
    return svg(720, P.ys[1] + P.h + 8, s, '機器への 2 通りの接続');
  })();
  // 2. モードの移り方
  const modes = (() => {
    let s = '';
    const M = [['SW1>', 'ユーザー EXEC', '一部の show だけ'], ['SW1#', '特権 EXEC', 'show・copy・reload'], ['SW1(config)#', 'グローバル設定', '機器全体の設定'], ['SW1(config-if)#', 'インターフェイス設定', 'ポートごとの設定']];
    const X = [20, 196, 372, 548];
    M.forEach(([p, n, d], i) => { s += box(X[i], 40, 152, 40, p, { c: i === 3 ? 'b' : 'w', size: 13, bold: true }) + t(X[i] + 76, 102, n, { size: 12, anchor: 'middle', bold: true }) + t(X[i] + 76, 120, d, { size: 11, anchor: 'middle', fill: C.sub }); });
    const go = ['enable', 'configure terminal', 'interface Gi1/0/5'];
    go.forEach((g, i) => { s += arrow(X[i] + 152, 52, X[i + 1], 52, { c: 'b' }) + t(X[i] + 164, 30, g, { size: 11, anchor: 'middle', fill: C.blue, bold: true }); });
    ['disable', 'exit', 'exit'].forEach((g, i) => { s += arrow(X[i + 1], 70, X[i] + 152, 70, { c: 'k' }); });
    s += t(20, 158, '左向きの矢印: exit で 1 段戻る', { size: 11.5, fill: C.sub });
    s += `<path d="M700,60 L712,60 L712,186 L272,186 L272,140" fill="none" stroke="${C.sub}" stroke-width="1.8" marker-end="url(#lk-k)"/>` + t(476, 206, 'end（または Ctrl-Z）で特権 EXEC まで一気に戻る', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += t(20, 244, 'プロンプトの末尾（>  #  (config)#  (config-if)#）で、今どのモードにいるかが分かる。', { size: 12 });
    return svg(720, 256, s, 'CLI のモード');
  })();
  // 3. SSH 接続の前提と、欠けたときに止まる位置
  const sshPre = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 186, heads: ['① 前提がそろっている: 管理 IP に届く・VTY で SSH を許可・ユーザーがある', '② VTY が transport input telnet のまま: TCP 22 で接続を拒否される'], tones: ['g', 'r'] });
    let s = P.s, y = P.ys[0] + 92;
    const row = y => dev(90, y, 'pc', '作業 PC') + dev(560, y, 'switch', 'SW1') + wire(114, y, 528, y);
    const reqs = (y, cs, ls) => ls.map((l, i) => box(214 + i * 150 - 66, y + 52, 140, 26, l, { c: cs[i], size: 10.5, bold: cs[i] === 'r' })).join('') + t(100, y + 70, '前提:', { size: 11, fill: C.sub, anchor: 'end' });
    s += row(y) + reqs(y, ['g', 'g', 'g'], ['経路・ACL で届く', 'transport input ssh', 'username と login local']);
    s += side(114, y, 528, y, { off: -26, c: 'g', trim: [4, 4] }) + t(320, y - 34, 'SSH で SW1# のプロンプトが出る', { size: 11.5, anchor: 'middle', fill: C.green });
    y = P.ys[1] + 92;
    s += row(y) + reqs(y, ['g', 'r', 'g'], ['経路・ACL で届く', 'transport input telnet', 'username と login local']);
    s += side(114, y, 528, y, { off: -26, c: 'r', trim: [4, 44], ng: true }) + t(300, y - 34, 'Connection refused（SSH を受け付けない）', { size: 11.5, anchor: 'middle', fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, 'SSH で接続できるまでの前提');
  })();
  // 4. show の出力を | include で絞る
  const incl = (() => {
    let s = '';
    const A = ['#SW1#show interfaces status', 'Port      Name   Status       Vlan  Duplex  Speed Type', 'Gi1/0/1          connected    10    a-full  a-1000 10/100/1000BaseTX', 'Gi1/0/2          notconnect   10      auto    auto 10/100/1000BaseTX', 'Gi1/0/5          connected    10    a-full  a-1000 10/100/1000BaseTX', '... （48 行続く）'];
    s += t(20, 16, '絞り込む前: 全ポートの行が出る', { size: 12, bold: true }) + term(20, 26, 680, A);
    const B = ['#SW1#show interfaces status | include Gi1/0/5', 'Gi1/0/5          connected    10    a-full  a-1000 10/100/1000BaseTX'];
    const y2 = 26 + termH(A.length) + 40;
    s += t(20, y2 - 10, '| include Gi1/0/5 で絞った後: その文字列を含む行だけが出る', { size: 12, bold: true }) + term(20, y2, 680, B);
    const At = termAt(20, y2);
    s += termMark(At, B[1], 1, 0, 7, null) ;
    s += t(20, y2 + termH(2) + 24, '| exclude（含まない行だけ）、| begin（一致した行から後ろ）も使える。大文字と小文字は区別される。', { size: 11.5, fill: C.sub });
    return svg(720, y2 + termH(2) + 34, s, '出力を絞る（| include）');
  })();
  // 5. running-config と startup-config
  const runStart = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 保存した: copy running-config startup-config の後に再起動 → 設定が残る', '② 保存していない: そのまま再起動 → 設定は startup-config の内容に戻る'], tones: ['g', 'r'] });
    let s = P.s, y = P.ys[0] + 50;
    const pair = (y, c2, txt2) => box(40, y, 200, 44, ['running-config', '（メモリ、今動いている設定）'], { c: 'b', size: 11.5 }) + box(460, y, 220, 44, ['startup-config', '（NVRAM、次の起動で読む設定）'], { c: c2, size: 11.5 });
    s += pair(y, 'g') + arrow(240, y + 22, 460, y + 22, { c: 'g', label: 'copy running-config startup-config', size: 11 }) + t(360, y + 76, '再起動後も VLAN 20 の設定がある', { size: 11.5, anchor: 'middle', fill: C.green });
    y = P.ys[1] + 50;
    s += pair(y, 'r') + t(350, y + 26, '保存していない', { size: 11.5, anchor: 'middle', fill: C.red }) + t(360, y + 76, '再起動後、入力した VLAN 20 の設定が消えている', { size: 11.5, anchor: 'middle', fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, '設定の保存');
  })();
  // 6. エラー表示
  const errs = (() => {
    let s = '';
    const R = [
      ['#SW1#sh con', '% Ambiguous command:  "sh con"', '省略しすぎで、configure と connect のどちらか決まらない'],
      ['#SW1#show interfaces', '', ''],
      ['#SW1(config)#interface', '% Incomplete command.', 'IF 名などの引数が足りない'],
      ['#SW1#show interfacs status', '                 ^', ''],
    ];
    const rows = [
      [['#SW1#sh con', '% Ambiguous command:  "sh con"'], ['省略しすぎ。sh con が configure と', 'connect のどちらか決まらない']],
      [['#SW1(config)#interface', '% Incomplete command.'], 'コマンドの続き（IF 名）が足りない'],
      [['#SW1#show interfacs status', '                 ^', "% Invalid input detected at '^' marker."], '^ の位置（interfacs）に誤りがある'],
    ];
    let y = 8;
    rows.forEach(([L2, d]) => { s += term(20, y, 390, L2) + t(428, y + 24, d, { size: 11.5 }); y += termH(L2.length) + 18; });
    return svg(720, y, s, 'エラー表示の 3 種類');
  })();
  // 7. 使用例の構成
  const cliEx = (() => {
    let s = '';
    s += dev(80, 60, 'pc', '作業 PC', { sub: '10.9.0.20' }) + dev(330, 60, 'l3', 'L3SW1') + dev(600, 60, 'switch', 'SW1', { sub: '192.0.2.11' });
    s += wire(104, 60, 298, 60) + wire(362, 60, 568, 60);
    s += side(104, 60, 568, 60, { off: -28, c: 'b', trim: [4, 4] }) + t(336, 22, 'ssh netadmin@192.0.2.11', { size: 11.5, anchor: 'middle', fill: C.blue, bold: true });
    const L2 = ['#SW1#show interfaces status | include Gi1/0/5', 'Gi1/0/5          connected    10    a-full  a-1000 10/100/1000BaseTX'];
    s += term(20, 130, 680, L2);
    const A = termAt(20, 130);
    s += termMark(A, L2[1], 1, 17, 26, 'Status: connected（リンクが up）', { down: 228 }) + termMark(A, L2[1], 1, 30, 32, 'Vlan: 10', { down: 200 });
    s += t(20, 270, ['SW1 の設定（要点）: hostname・ip domain name・username・crypto key generate rsa、', 'line vty 0 15 に login local と transport input ssh'], { size: 11.5, fill: C.sub });
    return svg(720, 300, s, '使用例: SSH で接続して 1 ポートの状態を見る');
  })();
  L['base-cli'] = {
    lead: 'CLI は、ネットワーク機器にコマンドを文字で入力して設定と状態の確認をする操作方法です。機器にはコンソール（直結）か SSH（ネットワーク経由）で接続し、モードを切り替えながら操作します。'
      + '<ul class="lead-pts"><li>コンソールは IP の設定がなくても使えます。SSH は管理 IP に届く必要があります。</li><li>プロンプトの末尾（> # (config)#）で今のモードが分かります。</li><li>入力した設定は running-config に入り、保存しないと再起動で消えます。</li><li>show の出力は <code>| include</code> で必要な行だけに絞れます。</li></ul>',
    secs: [
      S('CLI とは（2 通りの接続）', 'base-cli:1', cliWhat, {
        need: 'スイッチやルータには画面もキーボードもありません。設定を変える、状態を確かめるには、作業 PC から機器に接続して操作する必要があります。',
        what: 'CLI は、コマンドを文字で入力し、結果を文字で受け取る操作方法です。接続は 2 通りあり、コンソールは作業 PC と機器のコンソールポートをケーブルで直接つなぎ、SSH はネットワーク経由で機器の管理 IP（TCP 22）に接続します。',
        result: 'コンソールは IP の設定に依存しないので、届いたばかりの機器や、設定の誤りで遠隔から届かなくなった機器でも操作できます。SSH は管理 IP に届けば機器の前に行かずに操作でき、通信も暗号化されます。',
        check: 'コンソールは端末エミュレータ（Tera Term・PuTTY）で 9600 bps・データ 8 ビット・パリティなし・ストップ 1 ビット・フロー制御なしにします（Catalyst 9300 の場合）。接続中の回線は ' + code('show users') + ' の Line 列（con / vty）で分かります。',
      }),
      S('モードの移り方', 'base-cli:2', modes, {
        need: '設定コマンドは設定モードでしか受け付けられず、show の多くは特権 EXEC で打ちます。今どのモードにいるかを知らないと、コマンドが「% Invalid input」で止まります。',
        what: 'Cisco IOS の CLI はモードに分かれています。接続直後はユーザー EXEC（' + code('SW1>') + '）、' + code('enable') + ' で特権 EXEC（' + code('SW1#') + '）、' + code('configure terminal') + ' でグローバル設定（' + code('(config)#') + '）、' + code('interface Gi1/0/5') + ' でインターフェイス設定（' + code('(config-if)#') + '）に入ります。',
        result: 'プロンプトの末尾を見れば、どのモードにいて何が打てるかが分かります。' + code('exit') + ' で 1 段戻り、' + code('end') + '（または Ctrl-Z）で特権 EXEC まで戻ります。',
        check: 'プロンプトの末尾（> # (config)# (config-if)#）を見ます。' + code('?') + ' を打つと、そのモードで使えるコマンドの一覧が出ます。',
      }),
      S('SSH で接続できるまでの前提', 'base-cli:3', sshPre, {
        need: 'SSH で接続できないとき、どの前提が欠けているかを順に確かめないと、原因の切り分けができません。',
        what: 'SSH で接続するには、作業 PC から管理 IP へ届く経路（と ACL の許可）、機器側の SSH の準備（ホスト名・ドメイン名・RSA 鍵・' + code('ip ssh version 2') + '）、VTY の ' + code('transport input ssh') + ' と ' + code('login local') + '、ログインするユーザーが要ります。',
        result: 'どれか 1 つが欠けると接続できません。経路がなければ応答なし（タイムアウト）、VTY が SSH を受け付けなければ接続の拒否、ユーザーがなければ認証の失敗、と止まる位置で症状が変わります。',
        check: '機器で ' + code('show ip ssh') + '（SSH が有効か・バージョン）、' + code('show running-config | section line vty') + '（transport input の値）を見ます。作業 PC からは管理 IP への ' + code('ping') + ' で経路を確かめます。',
      }),
      S('出力を絞る（| include）', 'base-cli:4', incl, {
        need: 'show の出力はポートの数だけ行が出るので、48 ポートのスイッチでは目的の 1 行を探すのに時間がかかり、別の行を読み違えることもあります。',
        what: code('show ... | include 文字列') + ' は、その文字列を含む行だけを出します。' + code('| exclude') + ' は含まない行だけ、' + code('| begin') + ' は一致した行から後ろを出します。',
        result: '必要な行だけが出るので、読み違えが減り、作業ログにも必要な結果だけが残ります。',
        check: '大文字と小文字は区別されます（' + code('| include gi1/0/5') + ' では Gi1/0/5 の行は出ません）。',
      }),
      S('設定の保存（running と startup）', 'base-cli:5', runStart, {
        need: '設定モードで入力した設定はすぐに動きますが、保存しないまま機器が再起動すると消えます。停電や障害で再起動したときに、作業前の設定に戻ってしまいます。',
        what: '入力した設定は running-config（メモリ上の今動いている設定）に入ります。' + code('copy running-config startup-config') + '（または ' + code('write memory') + '）で startup-config（次の起動で読む設定）に書き込みます。',
        result: '保存した設定は再起動後も残ります。保存しなければ、再起動で startup-config の内容に戻ります。作業手順書では、確認が済んだら保存する手順を入れます。',
        check: code('show running-config') + ' と ' + code('show startup-config') + ' を比べます。差分は ' + code('show archive config differences') + ' でも見られます（設定管理の教材）。',
      }),
      S('エラー表示を読む', 'base-cli:6', errs, {
        need: 'コマンドを打ってエラーが出たとき、何が誤っているかを読めないと、同じ入力を繰り返すことになります。',
        what: '代表的なエラーは 3 つです。' + code('% Ambiguous command') + ' は省略しすぎて候補が 2 つ以上ある、' + code('% Incomplete command.') + ' は引数が足りない、' + code("% Invalid input detected at '^' marker.") + ' は ^ の位置の語が誤っている、という意味です。',
        result: 'エラーの種類と ^ の位置で、どこを直せばよいかが分かります。',
        check: '分からないときは、誤った語の手前まで打って ' + code('?') + ' を押し、その位置で使える語の一覧を見ます。',
      }),
      S('使用例: SSH で接続して 1 ポートを見る', 'base-cli:7', cliEx, {
        need: '一次対応で「Gi1/0/5 の PC がつながらない」と連絡を受けた場面です。',
        what: '作業 PC から SW1 の管理 IP 192.0.2.11 へ SSH で接続し、特権 EXEC で ' + code('show interfaces status | include Gi1/0/5') + ' を打ちます。',
        result: 'Status が connected（リンクが up）、Vlan が 10 なら、物理的な接続と VLAN の所属は正しいと分かり、次は端末側の設定（端末側の確認の教材）に進めます。',
        check: 'Status 列（connected / notconnect / err-disabled）と Vlan 列を読みます。作業の前に端末エミュレータのログ取得を始めておきます。',
      }),
    ],
    cmds: [
      ['enable / configure terminal / end', 'モードの移動'],
      ['show interfaces status | include Gi1/0/5', '1 ポートの行だけを見る'],
      ['show ip interface brief', 'IF ごとの IP と Status / Protocol'],
      ['copy running-config startup-config', '設定を保存する'],
      ['show ip ssh / show users', 'SSH の状態と、接続中の回線'],
    ],
    pitfalls: [
      '特権 EXEC で設定コマンドを打つ、設定モードで show を打つ（設定モードからは do show ...）。',
      '設定を保存せずに作業を終え、再起動で設定が戻る。',
      'interface range の範囲を誤り、意図しないポートまで変更する。',
      '作業ログを取り忘れ、作業後に何を打ったかを確かめられない。',
    ],
  };

  // ================================================================ l2-discovery
  const nbrTerm = (x, y, rows) => term(x, y, 680, ['#SW2#show cdp neighbors', 'Device ID   Local Intrfce   Holdtme  Capability  Platform   Port ID'].concat(rows));
  // 1. CDP / LLDP とは
  const discWhat = (() => {
    let s = '';
    s += dev(130, 70, 'switch', 'SW2') + dev(570, 70, 'switch', 'DS1');
    s += wire(162, 70, 538, 70) + t(178, 62, 'Gi1/0/48', { size: 11 }) + t(522, 62, 'Gi1/0/12', { size: 11, anchor: 'end' });
    s += side(538, 70, 162, 70, { off: -24, c: 'b', trim: [10, 10] }) + t(350, 112, 'DS1 → SW2（CDP）: 「機器名 DS1、ポート Gi1/0/12、Switch、C9300」を 60 秒ごとに送る', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(162, 70, 538, 70, { off: -24, c: 'k', trim: [10, 10] }) + t(350, 34, 'SW2 → DS1: SW2 も同じように自分の情報を送る', { size: 11.5, anchor: 'middle', fill: C.sub });
    const R = ['DS1         Gig 1/0/48      156          R S I   C9300-48P  Gig 1/0/12'];
    s += t(20, 150, 'SW2 で受け取った情報の表（holdtime の間だけ保持）', { size: 12, bold: true }) + nbrTerm(20, 160, R);
    const A = termAt(20, 160);
    s += termMark(A, R[0], 2, 0, 3, 'Device ID: 相手の機器名', { down: 280 }) + termMark(A, R[0], 2, 12, 22, 'Local Intrfce: 自分のポート', { down: 254 }) + termMark(A, R[0], 2, 61, 71, 'Port ID: 相手のポート', { down: 254 });
    return svg(720, 300, s, '隣の機器が自分の情報を送り合う');
  })();
  // 2. 直接つながった隣だけが見える
  const discHop = (() => {
    let s = '', y = 60;
    s += dev(110, y, 'switch', 'SW2') + dev(360, y, 'switch', 'DS1') + dev(610, y, 'router', 'R1') + wire(142, y, 328, y) + wire(392, y, 580, y);
    s += t(235, y + 46, 'SW2 の表に出る', { size: 11.5, anchor: 'middle', fill: C.green }) + t(486, y + 46, 'SW2 の表には出ない（DS1 の表に出る）', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += t(20, y + 92, ['CDP / LLDP の情報は、受け取った機器で止まり、他のポートへは送り直さない。', 'R1 を確かめるには、DS1 に接続して DS1 の表を見る。'], { size: 11.5 });
    return svg(720, y + 130, s, '見えるのは直接つながった隣だけ');
  })();
  // 3. holdtime
  const discHold = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 158, heads: ['① ケーブルを抜いた直後: holdtime が残っているので、表に DS1 が残る', '② 抜いてから 180 秒後（CDP の既定）: holdtime が 0 になり、表から消える'], tones: ['a', 'k'] });
    let s = P.s;
    const R1 = ['DS1         Gig 1/0/48      143          R S I   C9300-48P  Gig 1/0/12'];
    s += term(40, P.ys[0] + 48, 640, ['#SW2#show cdp neighbors', ...R1]);
    const A = termAt(40, P.ys[0] + 48);
    s += termMark(A, R1[0], 1, 28, 31, 'Holdtme: 減っていく', { down: P.ys[0] + 134 });
    s += term(40, P.ys[1] + 48, 640, ['#SW2#show cdp neighbors', 'Device ID   Local Intrfce   Holdtme  Capability  Platform   Port ID', '（DS1 の行がない）']);
    return svg(720, P.ys[1] + P.h + 8, s, '保持時間（holdtime）');
  })();
  // 4. 構成図との照合
  const discCmp = (() => {
    let s = '';
    s += t(20, 16, '構成図・ポート表の記載', { size: 12, bold: true });
    s += table(20, 26, [130, 140, 130, 140, 140], [['自機器', '自ポート', '相手機器', '相手ポート', '照合'], ['SW2', 'Gi1/0/48', 'DS1', 'Gi1/0/12', '一致'], ['SW2', 'Gi1/0/47', 'DS2', 'Gi1/0/12', '不一致']], { hl: (i, j) => j === 4 && i === 1 ? 'g' : j === 4 && i === 2 ? 'r' : null });
    const R = ['DS1         Gig 1/0/48      156          R S I   C9300-48P  Gig 1/0/12', 'DS2         Gig 1/0/47      151          R S I   C9300-48P  Gig 1/0/13'];
    s += t(20, 128, 'SW2 の show cdp neighbors', { size: 12, bold: true }) + nbrTerm(20, 138, R);
    const A = termAt(20, 138);
    s += termMark(A, R[1], 3, 61, 71, null, { color: C.red });
    s += t(20, 138 + termH(4) + 24, ['DS2 側のポートが、構成図では Gi1/0/12、実際は Gi1/0/13。', '構成図の直し忘れか接続の誤りかを、設計書・作業記録で確かめる。'], { size: 11.5, fill: C.red });
    return svg(720, 138 + termH(4) + 60, s, '構成図と show cdp neighbors の照合');
  })();
  // 5. LLDP-MED で電話に音声 VLAN と給電量を伝える
  const discMed = (() => {
    let s = '';
    s += dev(130, 70, 'switch', 'SW1', { sub: 'Gi1/0/3' }) + dev(560, 70, 'phone', 'IP 電話（他社製）');
    s += wire(162, 70, 536, 70);
    s += side(162, 70, 536, 70, { off: -22, c: 'b', trim: [10, 10] }) + t(350, 36, 'LLDP-MED Network Policy: 音声は VLAN 20 でタグ付き', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(536, 70, 162, 70, { off: -22, c: 'k', trim: [10, 10] }) + t(350, 110, 'LLDP-MED Power Management: 必要な電力', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += t(20, 160, ['Cisco の電話には CDP で、他社製の電話には LLDP-MED で、音声 VLAN と給電量を伝える。', '電話がどちらにも対応していないと、音声 VLAN は電話の側で設定する必要がある。'], { size: 11.5 });
    return svg(720, 196, s, 'LLDP-MED で電話に設定を伝える');
  })();
  // 6. 使用例
  const discEx = (() => {
    let s = '';
    s += dev(200, 40, 'switch', 'DS1') + dev(200, 170, 'switch', 'SW2') + dev(560, 170, 'ap', 'AP-3F-01', { sub: '他社製' });
    s += wire(200, 72, 200, 156) + wire(232, 170, 534, 170);
    s += t(208, 90, 'Gi1/0/12', { size: 11 }) + t(208, 148, 'Gi1/0/48', { size: 11 }) + t(240, 162, 'Gi1/0/10', { size: 11 });
    const L2 = ['#SW2#show lldp neighbors', 'Device ID        Local Intf     Hold-time  Capability      Port ID', 'AP-3F-01         Gi1/0/10       120        W               eth0', 'DS1              Gi1/0/48       120        B,R             Gi1/0/12'];
    s += term(20, 230, 680, L2);
    s += t(20, 230 + termH(4) + 24, 'SW2 で lldp run を入れると、CDP を話さない他社製の AP もポートごとに見える。', { size: 11.5, fill: C.sub });
    return svg(720, 230 + termH(4) + 36, s, '使用例: SW2 の隣を確かめる');
  })();
  L['l2-discovery'] = {
    lead: 'CDP と LLDP は、機器が自分の機器名・ポート名を直接つながった隣の機器へ定期的に送り、受け取った側に「自分のポートの先に何がつながっているか」の表を作るプロトコルです。CDP は Cisco 独自、LLDP は IEEE 802.1AB の標準です。'
      + '<ul class="lead-pts"><li>相手の機器名とポート名が分かり、構成図・ポート表と実際の接続を照合できます。</li><li>見えるのは直接つながった隣だけです。</li><li>Cisco Catalyst では CDP は既定で有効、LLDP は既定で無効です。</li><li>LLDP-MED で、電話に音声 VLAN や必要な電力を伝えます。</li></ul>',
    secs: [
      S('CDP / LLDP とは', 'l2-discovery:1', discWhat, {
        need: 'ポートのランプが点いていても、その先にどの機器のどのポートがつながっているかは分かりません。構成図が古いと、障害のときに違う機器を調べてしまいます。',
        what: 'CDP / LLDP は、機器が自分の機器名・ポート名・機能・管理アドレスを、ポートごとに隣の機器へ定期的に送るプロトコルです。受け取った機器は、それを「自分のポート ― 相手の機器・ポート」の表にします。',
        result: code('show cdp neighbors') + ' を打つだけで、ポートごとの相手が分かります。Cisco Catalyst の CDP は既定で有効（送信 60 秒ごと、保持 180 秒）なので、設定なしで使えます。',
        check: 'SW2 で ' + code('show cdp neighbors') + ' の Device ID（相手の機器名）、Local Intrfce（自分のポート）、Port ID（相手のポート）を読みます。他社製の機器は ' + code('show lldp neighbors') + ' で見ます。',
      }),
      S('見えるのは直接つながった隣だけ', 'l2-discovery:2', discHop, {
        need: 'CDP / LLDP の表を見て、ネットワーク全体の構成が分かると考えると、隣の隣にある機器を見落とします。',
        what: 'CDP / LLDP はデータリンク層だけで動き、直接つながった隣の機器の情報だけを表にします。',
        result: 'SW2 の表には DS1 だけが出て、その先の R1 は出ません。ネットワーク全体をつかむには、機器を 1 台ずつ順にたどります。',
        check: '各機器で ' + code('show cdp neighbors') + ' を打ち、相手の機器へ SSH で移って同じことを繰り返します。',
      }),
      S('保持時間（holdtime）', 'l2-discovery:3', discHold, {
        need: 'ケーブルを抜いた直後に表を見て「まだつながっている」と判断すると、抜線の確認を誤ります。',
        what: '受け取った情報は、保持時間（holdtime）の間だけ表に残ります。holdtime は相手が送ってくる値（CDP の既定は 180 秒、LLDP は 120 秒）で、次の情報を受け取るたびに元に戻ります。',
        result: 'ケーブルを抜いても、holdtime が 0 になるまでは表に残ります。抜線や差し替えの確認は、IF の状態（' + code('show interfaces status') + '）と合わせて見ます。',
        check: code('show cdp neighbors') + ' の Holdtme 列が、時間とともに減っていく（次の受信で戻らない）なら、相手からの情報が届いていません。',
      }),
      S('構成図と照合する', 'l2-discovery:4', discCmp, {
        need: '構成図やポート表は、現地での差し替えや増設のたびに直さないと実際と食い違います。食い違ったまま障害対応をすると、違うポートを止めたり、違う機器を調べたりします。',
        what: '構成図の「自機器・自ポート ― 相手機器・相手ポート」の行と、' + code('show cdp neighbors') + ' の Local Intrfce と Device ID・Port ID の組を 1 行ずつ照合します。',
        result: '一致しない行が見つかったら、構成図の誤りか接続の誤りかを、設計書や作業記録で確かめます。どちらが正しいかは表だけでは決まりません。',
        check: 'Device ID と Port ID は相手側の値、Local Intrfce は自分側の値です。向きを取り違えないようにします。',
      }),
      S('LLDP-MED で電話に設定を伝える', 'l2-discovery:5', discMed, {
        need: 'IP 電話は、音声をどの VLAN でタグ付きにするか、どれだけ電力を使うかをスイッチとそろえる必要があります。手で電話に設定すると、台数が多いと手間がかかり、誤りも出ます。',
        what: 'LLDP-MED（LLDP の端末向けの拡張）では、スイッチが Network Policy の情報で音声 VLAN を、電話が Power Management の情報で必要な電力を伝えます。Cisco の電話には CDP で同じことを伝えます。',
        result: '電話をつなぐだけで、音声 VLAN と給電の値がスイッチとそろいます。電話が CDP にも LLDP-MED にも対応していないと音声 VLAN を受け取れないので、電話の側で設定します。',
        check: code('show lldp neighbors Gi1/0/3 detail') + ' で電話の機種と MED の情報を見ます。給電は ' + code('show power inline') + '（端末に合わせたアクセスポートの教材）で見ます。',
      }),
      S('使用例: SW2 の隣を確かめる', 'l2-discovery:6', discEx, {
        need: '拠点の SW2 に他社製の無線 AP がつながっている構成で、AP の接続ポートと上位の接続を確かめる場面です。',
        what: 'CDP は Cisco 機器にしか通じないので、SW2 で ' + code('lldp run') + ' を入れて LLDP も有効にします。',
        result: code('show lldp neighbors') + ' に AP-3F-01（Gi1/0/10）と DS1（Gi1/0/48 ― Gi1/0/12）が出て、構成図の記載と照合できます。',
        check: 'Local Intf 列（自分のポート）と Port ID 列（相手のポート）を構成図と照合します。',
      }),
    ],
    cmds: [
      ['show cdp neighbors [detail]', 'ポートごとの相手の機器名・ポート（detail で IP・機種・Native VLAN）'],
      ['show lldp neighbors [detail]', '同じく LLDP で（他社製の機器）'],
      ['lldp run', 'LLDP を全体で有効にする（Catalyst の既定は無効）'],
      ['no cdp enable（IF）', '外部に向いたポートで CDP を止める'],
    ],
    pitfalls: [
      '他社製の機器との間で CDP だけを見て「何もつながっていない」と判断する（LLDP が無効）。',
      'Device ID・Port ID（相手側）と Local Intrfce（自分側）を取り違え、構成図に逆に書く。',
      '抜いた直後のケーブルを、表に残っているので今もつながっていると判断する（holdtime）。',
    ],
  };

  // ================================================================ l2-access-dev
  // 1. PoE とは
  const poeWhat = (() => {
    let s = '';
    s += dev(130, 90, 'switch', 'SW1', { sub: 'PoE+ 対応' });
    s += dev(470, 40, 'ap', 'AP（天井）') + dev(470, 150, 'phone', 'IP 電話（机）');
    s += wire(162, 84, 440, 44, { c: 'b', w: 2.4 }) + wire(162, 96, 444, 146, { c: 'b', w: 2.4 });
    s += t(250, 101, 'LAN ケーブルでデータと電力', { size: 11.5, fill: C.blue });
    s += t(520, 46, 'コンセントのない天井でも動く', { size: 11.5 }) + t(520, 156, 'AC アダプタが要らない', { size: 11.5 });
    s += t(20, 220, 'PoE（IEEE 802.3af）は 1 ポート 15.4 W まで、PoE+（802.3at）は 30 W まで。802.3bt・Cisco UPOE はさらに大きい。', { size: 11.5, fill: C.sub });
    return svg(720, 232, s, 'LAN ケーブルで給電する');
  })();
  // 2. 給電の流れ
  const poeFlow = (() => {
    let s = '';
    const st = [['検出', '受電機器（PD）かを確かめる'], ['分類', '消費電力のクラスに分ける'], ['交渉', 'CDP / LLDP で必要な W を伝える'], ['給電', '予算の範囲で電力を割り当てる']];
    st.forEach(([a, b], i) => { const x = 20 + i * 172; s += box(x, 20, 150, 36, a, { c: i === 3 ? 'g' : 'w', bold: true, size: 13 }) + t(x + 75, 80, b, { size: 11, anchor: 'middle', fill: C.sub }); if (i < 3) s += arrow(x + 150, 38, x + 172, 38, { c: 'k' }); });
    s += table(20, 108, [120, 140, 120, 140, 160], [['クラス', '機器側の最大', 'クラス', '機器側の最大', '主な規格'], ['0', '15.4 W', '4', '30 W', 'PoE+（802.3at）'], ['1', '4 W', '5 / 6', '45 / 60 W', '802.3bt・UPOE'], ['2 / 3', '7 / 15.4 W', '7 / 8', '75 / 90 W', '802.3bt']], { rh: 26 });
    s += t(20, 230, '値は Cisco Catalyst 9300 の PoE 設定ガイドの表（IEEE の電力クラス）による。', { size: 11, fill: C.sub });
    return svg(720, 242, s, '給電の流れと電力のクラス');
  })();
  // 3. パワーバジェット
  const poeBudget = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 130, heads: ['① 予算 370 W のうち 350 W を使用中（残り 20 W）', '② 30 W 要る AP を追加 → 予算を超えるので、そのポートには給電しない'], tones: ['k', 'r'] });
    let s = P.s;
    const W = 600, X = 40;
    let y = P.ys[0] + 52;
    s += `<rect x="${X}" y="${y}" width="${W}" height="30" fill="#fff" stroke="${C.line}"/><rect x="${X}" y="${y}" width="${W * 350 / 370}" height="30" fill="${C.blueL}" stroke="${C.blue}"/>` + t(X + 10, y + 20, '使用 350 W（電話 40 台・AP 6 台）', { size: 11.5, halo: false }) + t(X + W + 8, y + 20, '残り 20 W', { size: 11 });
    y = P.ys[1] + 52;
    s += `<rect x="${X}" y="${y}" width="${W}" height="30" fill="#fff" stroke="${C.line}"/><rect x="${X}" y="${y}" width="${W * 350 / 370}" height="30" fill="${C.blueL}" stroke="${C.blue}"/>` + `<rect x="${X + W * 350 / 370}" y="${y - 6}" width="${W * 30 / 370}" height="42" fill="${C.redL}" stroke="${C.red}" stroke-dasharray="4 3"/>`;
    s += t(X + 10, y + 20, '使用 350 W', { size: 11.5, halo: false }) + t(X + W, y + 60, '新しい AP（30 W）: 給電を拒否し、syslog を出す', { size: 11.5, fill: C.red, anchor: 'end' });
    return svg(720, P.ys[1] + P.h + 8, s, 'パワーバジェット（給電の予算）');
  })();
  // 4. 音声 VLAN とは
  const voiceWhat = (() => {
    let s = '';
    s += dev(110, 80, 'switch', 'SW1', { sub: 'Gi1/0/1' }) + dev(400, 80, 'phone', 'IP 電話') + dev(640, 80, 'pc', 'PC');
    s += wire(142, 80, 376, 80) + wire(424, 80, 618, 80);
    s += side(376, 80, 142, 80, { off: 20, c: 'b', trim: [8, 8] }) + t(260, 50, '音声: 802.1Q タグ VLAN 20', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(376, 80, 142, 80, { off: -20, c: 'k', trim: [8, 8] }) + t(260, 120, 'PC のデータ: タグなし（VLAN 10）', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += side(618, 80, 424, 80, { off: 20, c: 'k', trim: [8, 8] }) + t(520, 50, 'タグなし', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += term(20, 160, 680, ['interface GigabitEthernet1/0/1', ' switchport mode access', ' switchport access vlan 10', ' switchport voice vlan 20']);
    return svg(720, 160 + termH(4) + 8, s, '1 ポートに電話と PC（音声 VLAN）');
  })();
  // 5. スイッチが CDP で電話に音声 VLAN を伝える
  const voiceCdp = (() => {
    let s = '';
    s += seq([['SW1', 140], ['IP 電話', 560]], [['IP 電話', 'IP 電話', '電源投入（PoE）', 'k'], ['SW1', 'IP 電話', 'CDP: 音声は VLAN 20 でタグを付けて送る', 'b'], ['IP 電話', 'SW1', 'CDP: 必要な電力（Cisco の電話）', 'k'], ['IP 電話', 'SW1', '音声のフレーム（VLAN 20 のタグ付き）', 'g']], { y: 10, gap: 36 });
    s += t(20, 206, '他社製の電話には LLDP-MED（Network Policy）で同じ値を伝える。', { size: 11.5, fill: C.sub });
    return svg(720, 218, s, '電話に音声 VLAN を伝える');
  })();
  // 6. AP のポート: アクセスとトランク
  const apPort = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① 端末の通信を WLC まで運ぶ AP: アクセスポート（AP の管理 VLAN だけ）', '② 端末の通信を AP からそのまま出す AP: トランク（SSID ごとの VLAN を許可）'] });
    let s = P.s, y = P.ys[0] + 74;
    s += dev(130, y, 'switch', 'SW1') + dev(560, y, 'ap', 'AP') + wire(162, y, 534, y) + t(348, y - 12, 'access vlan 30（AP 管理）', { size: 11.5, anchor: 'middle' });
    s += t(348, y + 46, '社員・ゲストの SSID の通信は、AP と WLC の間のトンネルの中を通る', { size: 11, anchor: 'middle', fill: C.sub });
    y = P.ys[1] + 74;
    s += dev(130, y, 'switch', 'SW1') + dev(560, y, 'ap', 'AP') + wire(162, y, 534, y) + t(348, y - 12, 'trunk allowed vlan 30,40,50', { size: 11.5, anchor: 'middle' });
    s += t(348, y + 46, 'SSID「社員」→ VLAN 40、「ゲスト」→ VLAN 50。トランクで許可していない VLAN の SSID は通信できない', { size: 11, anchor: 'middle', fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, 'AP をつなぐポート');
  })();
  // 7. 使用例
  const accEx = (() => {
    let s = '';
    const L2 = ['#SW1#show power inline Gi1/0/1', 'Interface  Admin  Oper       Power   Device              Class Max', '                              (Watts)', 'Gi1/0/1    auto   on         6.3     IP Phone 8851       2     30.0'];
    s += term(20, 8, 680, L2);
    let A = termAt(20, 8);
    s += termMark(A, L2[3], 3, 18, 20, 'Oper: on（給電中）', { down: 116 }) + termMark(A, L2[3], 3, 57, 58, 'Class: 2', { down: 116 });
    const L3 = ['#SW1#show interfaces Gi1/0/1 switchport', 'Access Mode VLAN: 10 (OSK-USER)', 'Voice VLAN: 20 (OSK-VOICE)'];
    s += term(20, 150, 520, L3);
    A = termAt(20, 150);
    s += termMark(A, L3[1], 1, 18, 20, 'データの VLAN', { to: 556 }) + termMark(A, L3[2], 2, 12, 14, '電話の音声の VLAN', { to: 556 });
    return svg(720, 150 + termH(3) + 10, s, '使用例: 電話のポートを確かめる');
  })();
  L['l2-access-dev'] = {
    lead: 'アクセスポートの設定は、つなぐ端末（PC・IP 電話・無線 AP）に合わせて決めます。電話や AP には PoE で給電し、電話のポートには音声 VLAN を設定します。'
      + '<ul class="lead-pts"><li>PoE はスイッチ全体の給電容量（パワーバジェット）の範囲で、先着順に給電します。</li><li>音声 VLAN では、電話の音声はタグ付きで音声 VLAN に、電話の後ろの PC はタグなしでアクセス VLAN に入ります。</li><li>スイッチは CDP / LLDP-MED で電話に音声 VLAN を伝えます。</li><li>AP のポートは、AP の動作方式に合わせてアクセスかトランクにします。</li></ul>',
    secs: [
      S('PoE とは', 'l2-access-dev:1', poeWhat, {
        need: '天井の無線 AP や机の IP 電話の近くには、電源のコンセントがないことが多くあります。AC アダプタを使うと、抜けたときに機器が止まります。',
        what: 'PoE（Power over Ethernet）は、スイッチが LAN ケーブルでデータと一緒に電力を送る仕組みです。規格は IEEE 802.3af（PoE、1 ポート 15.4 W まで）、802.3at（PoE+、30 W まで）、802.3bt です。',
        result: 'LAN ケーブル 1 本で AP や電話が動きます。スイッチを UPS につないでおけば、停電の間も電話を使えます。',
        check: code('show power inline') + ' で、ポートごとの給電の状態（Oper）と割り当てた電力を見ます。',
      }),
      S('給電の流れと電力のクラス', 'l2-access-dev:2', poeFlow, {
        need: 'PoE に対応していない PC に電力を送ると機器を傷めます。また、機器ごとに必要な電力が違うので、一律に最大の電力を割り当てると予算がすぐになくなります。',
        what: 'スイッチは、受電機器（PD）を検出してから給電します。検出した機器を消費電力のクラスに分け、CDP や LLDP で必要な電力を交渉し、予算の範囲で電力を割り当てます。',
        result: 'PoE に対応していない機器には給電しません。AP の型番によってはクラス 4（30 W）以上が要るので、PoE（15.4 W）のポートでは起動しないか、機能を落として起動します。',
        check: code('show power inline') + ' の Class 列で機器のクラスを、Power 列で割り当てた電力を見ます。',
      }),
      S('パワーバジェット', 'l2-access-dev:3', poeBudget, {
        need: 'スイッチの電源には上限があり、全ポートに最大の電力を送れるとは限りません。台数を増やすうちに、後から挿した機器が動かなくなります。',
        what: 'スイッチ全体で給電に使える電力をパワーバジェットといいます。既定の ' + code('power inline auto') + ' では、予算の範囲で先着順に給電します。',
        result: '予算を超える機器が挿されると、スイッチはそのポートに給電せず syslog を出し、予算を定期的に確かめて再試行します。重要な機器は ' + code('power inline static') + ' で電力を先に確保しておけます。',
        check: code('show power inline') + ' の先頭（Available / Used / Remaining）で予算の残りを見ます。',
      }),
      S('音声 VLAN とは', 'l2-access-dev:4', voiceWhat, {
        need: '机の LAN ポートは 1 つでも、IP 電話と PC の両方をつなぎたい場面があります。同じ VLAN に入れると、PC の大量のデータと音声が区別できず、音声を優先する設計ができません。',
        what: '音声 VLAN は、アクセスポートで電話の音声だけを 802.1Q のタグ付きで別の VLAN として受ける設定です（' + code('switchport voice vlan 20') + '）。PC は電話の PC ポートにつなぎ、PC のフレームはタグなしでアクセス VLAN に入ります。',
        result: '1 本のケーブルで、音声は VLAN 20、データは VLAN 10 に分かれます。ポートはアクセスポートのままです（トランクにはしない）。音声 VLAN を設定すると PortFast も有効になります。',
        check: code('show interfaces Gi1/0/1 switchport') + ' の Access Mode VLAN と Voice VLAN の行を見ます。',
      }),
      S('電話に音声 VLAN を伝える', 'l2-access-dev:5', voiceCdp, {
        need: '電話が音声 VLAN の番号を知らないと、タグを付けずに送るので、音声がデータの VLAN に入ります。',
        what: 'スイッチは CDP で電話に「音声は VLAN 20 のタグを付けて送る」と伝えます。他社製の電話には LLDP-MED の Network Policy で伝えます。',
        result: '電話は受け取った VLAN のタグを付けて音声を送るので、電話の側で VLAN を設定する必要がありません。',
        check: code('show cdp neighbors Gi1/0/1 detail') + '（電話の機種）と、電話の画面のネットワーク設定（音声 VLAN）で確かめます。',
      }),
      S('AP をつなぐポート', 'l2-access-dev:6', apPort, {
        need: 'AP のポートを PC と同じアクセスポートにすると、AP の動作方式によっては SSID の通信が通りません。',
        what: '端末の通信を WLC まで運ぶ AP では、AP と WLC の間のトンネルに SSID の通信が入るので、スイッチのポートは AP の管理 VLAN だけのアクセスポートです。端末の通信を AP からそのまま出す AP では、SSID ごとの VLAN がタグ付きで出てくるので、トランクにします。',
        result: 'トランクで許可していない VLAN の SSID は通信できません。AP の動作方式と SSID・VLAN の対応は、無線 LAN の設計書で確かめます。',
        check: code('show interfaces trunk') + ' で AP のポートの許可 VLAN を見ます。',
      }),
      S('使用例: 電話のポートを確かめる', 'l2-access-dev:7', accEx, {
        need: '拠点の Gi1/0/1 に IP 電話と PC をつないだ構成で、給電と VLAN を確かめる場面です。',
        what: 'SW1 の Gi1/0/1〜24 に、' + code('switchport access vlan 10') + '、' + code('switchport voice vlan 20') + '、' + code('trust device cisco-phone') + '、' + code('power inline auto') + ' を設定しています。',
        result: '電話は PoE で起動し（Oper が on）、音声は VLAN 20、PC は VLAN 10 で通信します。',
        check: code('show power inline Gi1/0/1') + ' の Oper・Class と、' + code('show interfaces Gi1/0/1 switchport') + ' の Access Mode VLAN・Voice VLAN を見ます。',
      }),
    ],
    cmds: [
      ['show power inline', 'ポートごとの給電の状態とクラス、予算の残り'],
      ['switchport voice vlan 20', '音声 VLAN を設定する'],
      ['show interfaces Gi1/0/1 switchport', 'Access Mode VLAN と Voice VLAN'],
      ['power inline static / never', '電力を先に確保する / 給電しない'],
    ],
    pitfalls: [
      'AP の要求電力に足りない PoE のポートにつなぎ、AP が起動しない。',
      '給電容量を確かめずに機器を増やし、後から挿した機器に給電されない。',
      '音声 VLAN を VLAN データベースに作っていない、上位のトランクで許可していない。',
      'Port Security の最大 MAC 数を 1 のままにして、電話と PC で違反になる（電話の分 + 2 が要る）。',
    ],
  };

  // ================================================================ ip-binary
  const bitRow = (x, y, b, o = {}) => b.split('').map((d, i) => box(x + i * 30, y, 28, 28, d, { c: o.c ? o.c(i, d) : (d === '1' ? 'b' : 'w'), size: 13, bold: true, r: 3 })).join('');
  // 1. 2 進数とは
  const binWhat = (() => {
    let s = '';
    const W = [128, 64, 32, 16, 8, 4, 2, 1];
    W.forEach((w, i) => { s += t(140 + i * 30 + 14, 26, String(w), { size: 11, anchor: 'middle', fill: C.sub }); });
    s += t(20, 26, '桁の重み', { size: 11, fill: C.sub });
    s += t(20, 58, '11000000', { size: 13, mono: true }) + bitRow(140, 38, '11000000') + t(400, 58, '= 128 + 64 = 192', { size: 13, bold: true });
    s += t(20, 100, '00100101', { size: 13, mono: true }) + bitRow(140, 80, '00100101') + t(400, 100, '= 32 + 4 + 1 = 37', { size: 13, bold: true });
    s += t(20, 142, '11111111', { size: 13, mono: true }) + bitRow(140, 122, '11111111') + t(400, 142, '= 255（8 ビットの最大）', { size: 13, bold: true });
    s += t(20, 186, '1 の桁の重みを足すと 10 進数になる。IPv4 アドレスはこの 8 ビットを 4 つ並べて、192.168.10.37 のように書く。', { size: 11.5 });
    return svg(720, 198, s, '8 ビットと 10 進数');
  })();
  // 2. マスクの 2 進数
  const maskBin = (() => {
    let s = '';
    const oct = (x, y, b, n0) => b.split('').map((d, i) => box(x + i * 20, y, 18, 26, d, { c: n0 + i < 27 ? 'b' : 'a', size: 11, bold: true, r: 2 })).join('');
    ['11111111', '11111111', '11111111', '11100000'].forEach((b, k) => { s += oct(20 + k * 172, 30, b, k * 8); s += t(20 + k * 172 + 80, 78, ['255', '255', '255', '224'][k], { size: 12, anchor: 'middle', bold: true }); });
    s += t(20, 20, '/27 のマスク（先頭から 27 個の 1）', { size: 12, bold: true });
    s += box(20, 96, 532, 24, 'ネットワーク部（27 ビット）', { c: 'b', size: 11, bold: true }) + box(554, 96, 142, 24, 'ホスト部（5 ビット）', { c: 'a', size: 11, bold: true });
    s += t(20, 150, 'マスクのオクテットに出る値は、1 が左から連続する 9 通りだけ: 0・128・192・224・240・248・252・254・255', { size: 11.5 });
    return svg(720, 162, s, 'プレフィックス長とマスク');
  })();
  // 3. AND でネットワークアドレス
  const andNet = (() => {
    let s = '';
    const row = (y, lab, b, dec, o = {}) => t(20, y + 19, lab, { size: 12, bold: o.bold }) + bitRow(220, y, b, { c: o.c }) + t(480, y + 19, dec, { size: 12.5, bold: o.bold });
    s += t(220, 16, '第 4 オクテットだけを 2 進数で計算（前の 3 つはマスクが 255 なのでそのまま）', { size: 11, fill: C.sub });
    s += row(26, 'アドレス 192.168.10.37', '00100101', '37');
    s += row(62, 'マスク /27', '11100000', '224', { c: (i) => i < 3 ? 'k' : 'w' });
    s += `<line x1="220" y1="98" x2="460" y2="98" stroke="${C.ink}" stroke-width="1.5"/>` + t(210, 114, 'AND', { size: 11, anchor: 'end', fill: C.sub });
    s += row(104, '→ ネットワーク', '00100000', '32 → 192.168.10.32/27', { bold: true, c: (i, d) => d === '1' ? 'b' : 'w' });
    s += t(20, 166, 'AND は「両方が 1 のときだけ 1」。マスクの 0 の桁（ホスト部）は必ず 0 になる。', { size: 11.5 });
    s += t(20, 188, '同じネットワークの範囲: ホスト部が全部 0 の .32（ネットワーク）〜 全部 1 の .63（ブロードキャスト）、端末は .33〜.62', { size: 11.5 });
    return svg(720, 200, s, 'AND でネットワークアドレスを求める');
  })();
  // 4. 16 進数
  const hexFig = (() => {
    let s = '';
    s += table(20, 10, [60, 60, 60, 60, 60, 60, 60, 60], [['2 進', '0000', '0001', '1001', '1010', '1011', '1100', '1111'], ['16 進', '0', '1', '9', 'A', 'B', 'C', 'F'], ['10 進', '0', '1', '9', '10', '11', '12', '15']], { mono: [1, 2, 3, 4, 5, 6, 7] });
    s += t(20, 116, '1 オクテット（8 ビット）は 16 進数 2 桁:', { size: 12, bold: true });
    s += bitRow(20, 128, '1100', { c: () => 'b' }) + bitRow(146, 128, '0000', { c: () => 'k' }) + t(280, 148, '= C0（16 進）= 192（10 進）', { size: 13, bold: true });
    s += t(20, 190, '16 進数は 0x を付けて書くことがある（Ethertype 0x0800 = IPv4、0x0806 = ARP、0x86DD = IPv6）。', { size: 11.5 });
    return svg(720, 202, s, '16 進数は 4 ビットで 1 桁');
  })();
  // 5. MAC アドレスの構造
  const macFig = (() => {
    let s = '';
    const B = ['00', '50', '56', 'C0', '00', '01'];
    B.forEach((b, i) => { s += box(40 + i * 100, 30, 94, 34, b, { c: i < 3 ? 'b' : 'w', size: 14, bold: true }); });
    s += t(40, 20, 'MAC アドレス 00-50-56-C0-00-01（Cisco の表記は 0050.56c0.0001）', { size: 12, bold: true });
    s += box(40, 72, 294, 24, 'OUI（24 ビット、IEEE が組織に割り当てる）', { c: 'b', size: 11 }) + box(340, 72, 294, 24, '組織が機器ごとに割り当てる（24 ビット）', { c: 'w', size: 11 });
    s += t(40, 128, '先頭のオクテット 00 を 2 進数にすると:', { size: 12 });
    s += bitRow(40, 138, '00000000', { c: (i) => i >= 6 ? 'a' : 'w' });
    s += callout(40 + 7 * 30 + 14, 168, 40 + 7 * 30 + 14, 196, 'I/G ビット: 0 = 1 台宛て（ユニキャスト）、1 = グループ宛て', { dx: 12, dy: 4 });
    s += callout(40 + 6 * 30 + 14, 168, 40 + 6 * 30 + 14, 220, 'U/L ビット: 0 = 組織が割り当てた値、1 = ローカルに設定した値', { dx: 40, dy: 4 });
    s += t(20, 250, 'RFC 9542 の表記では、オクテットの右端の桁が I/G、その左が U/L。FF-FF-FF-FF-FF-FF（全部 1）はブロードキャスト。', { size: 11, fill: C.sub });
    return svg(720, 262, s, 'MAC アドレスの 16 進数を読む');
  })();
  // 6. IPv6 の省略
  const v6short = (() => {
    let s = '';
    s += t(20, 20, '省略しない形（16 ビットずつ 4 桁の 16 進数を 8 つ）', { size: 12, bold: true });
    ['2001', '0db8', '0000', '0000', '0000', '0000', '0000', '0001'].forEach((g, i) => { s += box(20 + i * 86, 30, 80, 30, g, { c: i >= 2 && i <= 6 ? 'a' : 'w', size: 13, bold: true }); });
    s += t(20, 92, '① 各区切りの先頭の 0 を省く', { size: 12, bold: true }) + t(260, 92, '2001:db8:0:0:0:0:0:1', { size: 13, mono: true });
    s += t(20, 124, '② 0 が続く区切りを 1 か所だけ :: にまとめる', { size: 12, bold: true }) + t(360, 124, '2001:db8::1', { size: 13, mono: true, bold: true });
    s += t(20, 160, ['!2001:db8::1::1 は書けない（:: が 2 か所あると、それぞれ何個の 0 かが決まらない）。'], { size: 11.5 });
    return svg(720, 172, s, 'IPv6 アドレスの省略');
  })();
  // 7. 使用例
  const binEx = (() => {
    let s = '';
    s += dev(80, 50, 'pc', 'PC', { sub: '192.168.10.37/27' }) + dev(330, 50, 'l3', 'L3SW', { sub: 'Vlan10: 192.168.10.33/27' });
    s += wire(104, 50, 298, 50);
    s += note(430, 10, 270, ['/27 = 32 個ずつのブロック', '.37 は .32〜.63 のブロック', 'GW .33 は同じブロック → 正しい']);
    s += table(20, 120, [180, 160, 160, 160], [['', 'ネットワーク', 'ブロードキャスト', '端末に使える範囲'], ['192.168.10.37/27', '192.168.10.32', '192.168.10.63', '.33 〜 .62']], { hl: (i, j) => i === 1 && j > 0 ? 'b' : null });
    s += t(20, 200, 'GW を .1 と設定していたら、.1 は .0〜.31 のブロックなので別のネットワーク。PC はゲートウェイに届かない。', { size: 11.5, fill: C.red });
    return svg(720, 212, s, '使用例: 192.168.10.37/27 を読む');
  })();
  L['ip-binary'] = {
    lead: 'アドレスとマスクは 2 進数のビット列で、表記のときに 10 進数（IPv4）や 16 進数（IPv6・MAC アドレス）に直して書きます。2 進数で並べると、ネットワーク部とホスト部の境目が見えます。'
      + '<ul class="lead-pts"><li>8 ビットの各桁の重みは 128・64・32・16・8・4・2・1 です。</li><li>/27 は先頭から 27 個の 1 が並ぶマスク（255.255.255.224）です。</li><li>アドレスとマスクの AND でネットワークアドレスが出ます。</li><li>16 進数は 4 ビットで 1 桁、1 オクテットで 2 桁です。</li></ul>',
    secs: [
      S('2 進数とは', 'ip-binary:1', binWhat, {
        need: 'IP アドレスやマスクは 10 進数で書かれていますが、機器はビット列で判断しています。/27 や /22 のような 8 の倍数でないマスクは、10 進数のままでは境目が見えません。',
        what: '2 進数は 0 と 1 の並びで数を表します。8 ビットの各桁には左から 128・64・32・16・8・4・2・1 の重みがあり、1 の桁の重みを足すと 10 進数になります。',
        result: '11000000 = 192、00100101 = 37 のように、オクテットごとに 2 進数と 10 進数を行き来できます。',
        check: '左の桁から、引けるかどうかで 1 / 0 を決めます（37 → 32 を引いて 5 → 4 を引いて 1 → 1 を引いて 0 で、00100101）。',
      }),
      S('プレフィックス長とマスク', 'ip-binary:2', maskBin, {
        need: '設定や表示では、マスクが 255.255.255.224 の形と /27 の形の両方で出てきます。同じものだと分からないと、設定を誤ります。',
        what: 'プレフィックス長（/27）は、マスクの先頭から連続する 1 の数です。/27 は 1 が 27 個、残り 5 個が 0 で、10 進数にすると 255.255.255.224 です。',
        result: '1 の部分がネットワーク部、0 の部分がホスト部です。マスクは左から 1 が連続していなければならないので、オクテットに出る値は 0・128・192・224・240・248・252・254・255 の 9 通りだけです。',
        check: '機器の ' + code('show ip interface Vlan10') + ' は「192.168.10.33/27」、Windows の ipconfig は「255.255.255.224」と、同じものが別の形で表示されます。',
      }),
      S('AND でネットワークアドレスを求める', 'ip-binary:3', andNet, {
        need: '2 台が同じネットワークにいるか、ゲートウェイの設定が正しいかは、アドレスがどのネットワークに入るかで決まります。',
        what: 'アドレスとマスクを 2 進数で並べ、桁ごとに AND（両方が 1 のときだけ 1）を取ると、ホスト部が 0 になり、ネットワークアドレスが出ます。',
        result: '192.168.10.37/27 のネットワークは 192.168.10.32 です。ホスト部が全部 1 の .63 がブロードキャストで、端末に使えるのは .33〜.62 です。',
        check: '端末は自分のマスクで宛先にも AND を取り、自分と同じネットワークかを判断します（端末側の確認の教材）。',
      }),
      S('16 進数', 'ip-binary:4', hexFig, {
        need: 'IPv6 アドレス、MAC アドレス、キャプチャの Ethertype は 16 進数で表示されます。2 進数で書くと長くなりすぎるためです。',
        what: '16 進数は 0〜9 と A〜F（10〜15）の 16 文字で、4 ビットを 1 桁で表します。1 オクテット（8 ビット）はちょうど 2 桁です（11000000 = C0）。',
        result: '16 進数の 1 桁を 4 ビットに置き換えれば、2 進数に戻せます。',
        check: 'キャプチャの Ethertype（0x0800 は IPv4、0x0806 は ARP、0x86DD は IPv6）や MAC アドレスで練習します。',
      }),
      S('MAC アドレスを読む', 'ip-binary:5', macFig, {
        need: 'MAC アドレステーブルやキャプチャで、どのメーカーの機器か、グループ宛て（ブロードキャスト・マルチキャスト）かを見分けたい場面があります。',
        what: 'MAC アドレスは 48 ビットで、先頭 24 ビットが IEEE が組織に割り当てる番号（OUI）、残り 24 ビットを組織が機器ごとに割り当てます。先頭のオクテットの右端の桁が I/G ビット（1 ならグループ宛て）、その左が U/L ビット（1 ならローカルに設定した値）です。',
        result: '先頭 3 オクテットでメーカーを調べられます。FF-FF-FF-FF-FF-FF（全部 1）はブロードキャストです。表記は RFC では 00-50-56-C0-00-01、Cisco IOS では 0050.56c0.0001 のように 4 桁ずつです。',
        check: code('show mac address-table') + ' の Mac Address 列で、先頭 3 オクテットを見ます。',
      }),
      S('IPv6 アドレスの省略', 'ip-binary:6', v6short, {
        need: 'IPv6 アドレスは 128 ビットあり、そのまま書くと 32 桁の 16 進数になるので、省略した形で表示・設定されます。',
        what: 'IPv6 アドレスは 16 ビットずつ 4 桁の 16 進数を : で 8 つ並べます。各区切りの先頭の 0 は省け、0 が続く区切りは 1 か所だけ :: にまとめられます。',
        result: '2001:0db8:0000:0000:0000:0000:0000:0001 は 2001:db8::1 と書けます。:: を 2 か所に使うと、それぞれ何個の 0 か決まらないので使えません。',
        check: code('show ipv6 interface brief') + ' の表示は省略した形です。',
      }),
      S('使用例: /27 の端末を読む', 'ip-binary:7', binEx, {
        need: '拠点の PC 192.168.10.37/27 がゲートウェイに届かない、という連絡を受けた場面です。',
        what: '/27 はブロックが 32 なので、.37 は .32〜.63 のブロックに入ります。ゲートウェイ（L3SW の Vlan10）が同じブロックにあるかを確かめます。',
        result: 'ゲートウェイが .33 なら同じネットワークで正しく、.1 なら別のネットワーク（.0〜.31）なので PC はゲートウェイに届きません。',
        check: 'PC の ' + code('ipconfig') + ' のアドレス・マスク・デフォルトゲートウェイと、L3SW の ' + code('show ip interface brief') + ' を比べます。',
      }),
    ],
    cmds: [
      ['show ip interface Vlan10', 'アドレスとプレフィックス長（/27）'],
      ['ipconfig', '端末のアドレスとマスク（255.255.255.224）'],
      ['show mac address-table', 'MAC アドレス（Cisco 表記）'],
    ],
    pitfalls: [
      '10 進数のまま「37 は 32 と 64 の間」とだけ見て、ブロックの境目を取り違える。',
      '16 進数の B（11）と 8 を取り違える、2 桁で 1 オクテットであることを忘れる。',
      'IPv6 で :: を 2 か所に使う。',
      '1 が連続しないマスク（255.255.255.200 など）を書く。',
    ],
  };

  // ================================================================ ip-addr
  // 1. アドレスの種類とは
  const addrWhat = (() => {
    let s = '';
    s += zone(20, 20, 345, 150, '社内（プライベートアドレス）', 'k') + zone(385, 20, 315, 150, 'インターネット（グローバル）', 'b');
    s += dev(80, 110, 'pc', 'PC', { sub: '10.20.30.15' }) + dev(290, 110, 'router', 'R1');
    s += dev(580, 110, 'server', 'Web サーバ', { sub: '198.51.100.80' });
    s += wire(104, 110, 260, 110) + wire(320, 110, 548, 110);
    s += t(290, 70, 'NAT', { size: 12, bold: true, anchor: 'middle', fill: C.blue });
    s += t(470, 102, '送信元 203.0.113.10', { size: 11, anchor: 'middle', fill: C.blue });
    s += t(180, 102, '送信元 10.20.30.15', { size: 11, anchor: 'middle' });
    s += t(20, 200, ['社内のアドレス（10.20.30.15）はインターネットでは使えないので、境界のルータで', 'ISP から割り当てられたグローバルアドレス（203.0.113.10）に変換して出る。'], { size: 11.5 });
    return svg(720, 236, s, '社内のアドレスとインターネットのアドレス');
  })();
  // 2. RFC 1918 の範囲
  const rfc1918 = (() => {
    let s = '';
    s += table(20, 10, [200, 270, 110, 100], [['範囲', 'アドレス', 'プレフィックス', 'アドレスの数'], ['10.0.0.0/8', '10.0.0.0 〜 10.255.255.255', '/8', '約 1678 万'], ['172.16.0.0/12', '172.16.0.0 〜 172.31.255.255', '/12', '約 105 万'], ['192.168.0.0/16', '192.168.0.0 〜 192.168.255.255', '/16', '65,536']], { rh: 30, mono: [0, 1] });
    s += t(20, 150, '!172.16.0.0/12 は 172.16 だけでなく 172.31 まで。172.20.1.1 もプライベート。', { size: 12 });
    s += table(20, 172, [200, 480], [['ほかの特殊な範囲', '用途'], ['100.64.0.0/10', 'ISP の CGN と利用者の機器の間（RFC 6598）。社内では使わない'], ['169.254.0.0/16', 'リンクローカル。設定が得られないとき端末が自分で付ける（RFC 3927）'], ['192.0.2.0/24 など', '文書・教材の例に使う（RFC 5737）。インターネットに出ない']], { rh: 28, mono: [0] });
    return svg(720, 292, s, 'プライベートアドレスの範囲（RFC 1918）');
  })();
  // 3. 境界で外に出さない
  const addrFilter = (() => {
    let s = '';
    s += zone(20, 10, 360, 160, '社内', 'k') + zone(420, 10, 280, 160, 'ISP・インターネット', 'b');
    s += dev(300, 100, 'router', 'R1') + dev(610, 100, 'isp', 'ISP');
    s += wire(330, 100, 566, 100);
    s += side(330, 100, 566, 100, { off: -24, c: 'r', trim: [6, 30], ng: true }) + t(690, 62, '経路 10.20.30.0/24 の広告', { size: 11, fill: C.red, anchor: 'end' });
    s += side(330, 100, 566, 100, { off: 24, c: 'r', trim: [6, 30], ng: true }) + t(690, 150, '送信元 10.x のパケット', { size: 11, fill: C.red, anchor: 'end' });
    s += t(20, 200, ['RFC 1918 3〜5 章: プライベートの経路は組織の外へ広告しない。送信元・宛先がプライベートのパケットは', '組織間のリンクで転送しない。外とつなぐルータは、両端で経路とパケットのフィルタを掛ける。'], { size: 11.5 });
    return svg(720, 238, s, 'プライベートアドレスは境界の外に出さない');
  })();
  // 4. 169.254
  const apipa = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① DHCP サーバから応答がない → 端末が 169.254.x.x を自分で付ける', '② 169.254.x.x の端末は、ゲートウェイを越えて通信できない'], tones: ['a', 'r'] });
    let s = P.s, y = P.ys[0] + 90;
    s += dev(100, y, 'pc', 'PC', { sub: '169.254.37.12' }) + dev(360, y, 'switch', 'SW') + dev(600, y, 'server', 'DHCP サーバ');
    s += wire(124, y, 328, y) + wire(392, y, 570, y, { c: 'r', dash: true });
    s += side(124, y, 328, y, { off: -28, c: 'k', trim: [6, 6] }) + t(226, y - 40, 'DHCP Discover', { size: 11, anchor: 'middle' });
    s += t(480, y - 14, '応答なし', { size: 11.5, anchor: 'middle', fill: C.red });
    y = P.ys[1] + 90;
    s += dev(100, y, 'pc', 'PC', { sub: '169.254.37.12' }) + dev(360, y, 'l3', 'GW') + dev(600, y, 'server', 'サーバ', { sub: '10.0.0.80' });
    s += wire(124, y, 328, y) + wire(392, y, 570, y);
    s += side(124, y, 328, y, { off: -28, c: 'r', trim: [6, 8], ng: true }) + t(226, y - 40, 'ルータは 169.254 を転送しない', { size: 11, anchor: 'middle', fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, 'リンクローカル（169.254.0.0/16）');
  })();
  // 5. 重なり
  const overlap = (() => {
    let s = '';
    s += zone(20, 20, 300, 140, '自社 拠点 A', 'k') + zone(400, 20, 300, 140, '統合した会社 B', 'k');
    s += dev(90, 90, 'pc', 'PC', { sub: '192.168.1.10/24' }) + dev(250, 90, 'router', 'R-A');
    s += dev(470, 90, 'router', 'R-B') + dev(630, 90, 'server', 'サーバ', { sub: '192.168.1.20/24' });
    s += wire(114, 90, 220, 90) + wire(280, 90, 440, 90, { c: 'b' }) + wire(500, 90, 598, 90) + t(360, 80, 'VPN', { size: 11, anchor: 'middle', fill: C.blue });
    s += t(20, 186, ['!PC から見ると 192.168.1.20 は自分と同じネットワーク（192.168.1.0/24）なので、R-A に渡さずに', '!ARP で直接探す。VPN の先のサーバには届かない。', '両方で同じプライベートの範囲を使っていると、アドレスの変更か NAT が要る。'], { size: 11.5 });
    return svg(720, 244, s, 'プライベートアドレスの重なり');
  })();
  // 6. 使用例
  const addrEx = (() => {
    let s = '';
    s += dev(80, 60, 'pc', 'PC', { sub: '10.20.30.15' }) + dev(300, 60, 'router', 'R1', { sub: 'WAN: 203.0.113.10/30' }) + dev(560, 60, 'isp', 'ISP');
    s += wire(104, 60, 270, 60) + wire(330, 60, 526, 60);
    const L2 = ['#R1#show ip nat translations', 'Pro Inside global        Inside local        Outside local       Outside global', 'tcp 203.0.113.10:5001   10.20.30.15:50512   198.51.100.80:443   198.51.100.80:443'];
    s += term(20, 130, 680, L2);
    const A = termAt(20, 130);
    s += termMark(A, L2[2], 2, 4, 21, 'グローバル（変換後）', { down: 230 }) + termMark(A, L2[2], 2, 24, 41, 'プライベート（PC）', { down: 256 });
    return svg(720, 290, s, '使用例: 拠点の PC がインターネットへ出る');
  })();
  L['ip-addr'] = {
    lead: 'IPv4 アドレスには、インターネットで一意なグローバルアドレスと、組織の中だけで使うプライベートアドレス（RFC 1918）があります。ほかに、ISP の CGN 用の 100.64.0.0/10、端末が自分で付ける 169.254.0.0/16 などの特殊な範囲があります。'
      + '<ul class="lead-pts"><li>プライベートアドレスは 10.0.0.0/8・172.16.0.0/12・192.168.0.0/16 の 3 つです。</li><li>プライベートアドレスでインターネットへ出るには、境界で NAT が要ります。</li><li>端末のアドレスが 169.254.x.x なら、DHCP でアドレスを受け取れていません。</li><li>統合や VPN で、相手と同じプライベートの範囲が重なると通信できません。</li></ul>',
    secs: [
      S('アドレスの種類とは', 'ip-addr:1', addrWhat, {
        need: 'IPv4 アドレスは数が限られていて、社内の全端末にインターネットで一意なアドレスを付けることはできません。',
        what: '組織の中だけで使う範囲（プライベートアドレス、RFC 1918）が決められていて、申請なしに使えます。インターネットで通信するには、ISP などから割り当てられたグローバルアドレスを使います。',
        result: '社内の端末はプライベートアドレスで通信し、インターネットへ出るときは境界のルータで送信元をグローバルアドレスに変換します（NAT の教材）。',
        check: 'ルータの ' + code('show ip nat translations') + ' で、Inside local（プライベート）と Inside global（グローバル）の対応を見ます。',
      }),
      S('プライベートアドレスの範囲', 'ip-addr:2', rfc1918, {
        need: '一次対応で見たアドレスが、社内のものかインターネットのものかを判断できないと、通信の経路や NAT の要否を考えられません。',
        what: 'RFC 1918 のプライベートアドレスは 10.0.0.0/8、172.16.0.0/12（172.16.0.0〜172.31.255.255）、192.168.0.0/16 の 3 つです。ほかに、ISP の CGN 用の 100.64.0.0/10（RFC 6598）、リンクローカルの 169.254.0.0/16（RFC 3927）、文書用の 192.0.2.0/24 など（RFC 5737）があります。',
        result: 'アドレスの先頭を見れば、社内のアドレスか、ISP の CGN か、自動で付いたアドレスかが分かります。',
        check: '172.16.0.0/12 は 172.16〜172.31 までなので、172.20.1.1 もプライベートです。',
      }),
      S('境界の外に出さない', 'ip-addr:3', addrFilter, {
        need: 'プライベートアドレスは他の組織でも同じ値が使われているので、外へ出ると、どこへ届くかが決まりません。',
        what: 'RFC 1918 は、プライベートの経路を組織の外へ広告しないこと、送信元・宛先がプライベートのパケットを組織間のリンクで転送しないこと、外とつなぐルータで両端にフィルタを掛けることを求めています。',
        result: '境界のルータでは、プライベートの経路を広告しない、プライベートの送信元のまま出さない（NAT で変換する）、外からのプライベートの送信元を受け取らない、を設定します。',
        check: '境界のルータの ' + code('show ip bgp neighbors ... advertised-routes') + '（BGP の場合）と、外向きの ACL のヒット数で確かめます。',
      }),
      S('169.254.x.x（リンクローカル）', 'ip-addr:4', apipa, {
        need: '「ネットワークにつながらない」と連絡を受けて ipconfig を見ると、見慣れない 169.254.x.x が付いていることがあります。',
        what: '169.254.0.0/16 はリンクローカルの範囲で、DHCP などで設定を得られなかった端末が自分で付けます。端末は ARP で他に使っている端末がいないかを確かめてから使います。',
        result: 'ルータは 169.254 の送信元・宛先のパケットを転送しないので、その端末は同じリンクの中しか通信できません。169.254.x.x が付いていたら、DHCP の問題（DHCP の教材）を調べます。',
        check: '端末の ' + code('ipconfig') + ' の IPv4 アドレスと、' + code('ipconfig /renew') + ' の結果を見ます。',
      }),
      S('アドレスの重なり', 'ip-addr:5', overlap, {
        need: '会社の統合や取引先との VPN でネットワークをつなぐと、両方で同じプライベートの範囲（192.168.1.0/24 など）を使っていることがあります。',
        what: '端末は、宛先が自分と同じネットワークなら直接（ARP で）送ります。相手のサーバのアドレスが自分のネットワークの範囲に入っていると、ゲートウェイに渡さずに同じ LAN の中で探します。',
        result: '重なった範囲の相手には届きません。どちらかのアドレスを変えるか、境界で NAT をかけて見かけのアドレスを変える必要があります。拠点のアドレスはよく使われる 192.168.0.0/24・192.168.1.0/24 を避けて計画します（アドレス計画の教材）。',
        check: '両方の IP アドレス台帳で、使っている範囲を突き合わせます。',
      }),
      S('使用例: 拠点の PC がインターネットへ出る', 'ip-addr:6', addrEx, {
        need: '拠点 LAN は 10.20.30.0/24（プライベート）、拠点ルータ R1 の WAN 側に ISP から 203.0.113.10/30 を割り当てられている構成です。',
        what: 'R1 は LAN 側を inside、WAN 側を outside にして、送信元を 203.0.113.10 に変換して出します（PAT）。',
        result: 'PC 10.20.30.15 の通信は、インターネット側では 203.0.113.10 からの通信に見えます。',
        check: code('show ip nat translations') + ' の Inside local（10.20.30.15:50512）と Inside global（203.0.113.10:5001）の組を見ます。',
      }),
    ],
    cmds: [
      ['ipconfig', '端末のアドレス（169.254.x.x なら DHCP が取れていない）'],
      ['show ip nat translations', 'プライベートとグローバルの対応'],
      ['show ip interface brief', 'WAN 側のアドレス（グローバルか、100.64.x.x か）'],
    ],
    pitfalls: [
      '172.16.0.0/12 を 172.16.x.x だけと思い、172.20.x.x をグローバルと判断する。',
      '169.254.x.x を「どこかの拠点のアドレス」と誤解し、DHCP を調べない。',
      '100.64.x.x を社内 LAN で使い、ISP の CGN と重なる。',
    ],
  };

  // ================================================================ ts-host
  // 1. デフォルトゲートウェイとは
  const gwWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 160, heads: ['① 宛先 192.168.10.80 は同じネットワーク → 宛先へ直接送る', '② 宛先 10.0.0.80 は違うネットワーク → デフォルトゲートウェイへ送る'] });
    let s = P.s, y = P.ys[0] + 88;
    s += dev(90, y, 'pc', 'PC1', { sub: '192.168.10.25/24' }) + dev(330, y, 'switch', 'SW') + dev(600, y, 'server', 'プリンタ', { sub: '192.168.10.80' });
    s += wire(114, y, 298, y) + wire(362, y, 570, y);
    s += side(114, y, 570, y, { off: -30, c: 'b', trim: [4, 4] }) + t(340, y - 42, 'ARP で 192.168.10.80 の MAC を調べて直接送る', { size: 11.5, anchor: 'middle', fill: C.blue });
    y = P.ys[1] + 88;
    s += dev(90, y, 'pc', 'PC1', { sub: 'GW 192.168.10.1' }) + dev(330, y, 'l3', 'L3SW', { sub: 'Vlan10: 192.168.10.1' }) + dev(600, y, 'server', 'サーバ', { sub: '10.0.0.80' });
    s += wire(114, y, 298, y) + wire(362, y, 570, y);
    s += side(114, y, 298, y, { off: -30, c: 'b', trim: [4, 4] }) + t(206, y - 42, 'GW の MAC あてに送る', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(362, y, 570, y, { off: -30, c: 'b', trim: [4, 4] }) + t(466, y - 42, 'L3SW がルーティング', { size: 11.5, anchor: 'middle', fill: C.blue });
    return svg(720, P.ys[1] + P.h + 8, s, '直接送るか、ゲートウェイへ送るか');
  })();
  // 2. マスクで判断
  const gwJudge = (() => {
    let s = '';
    s += table(20, 10, [200, 160, 160, 160], [['', 'アドレス', '自分のマスク /24 を掛ける', '自分と比べる'], ['自分（PC1）', '192.168.10.25', '192.168.10.0', ''], ['宛先 A', '192.168.10.80', '192.168.10.0', '一致 → 直接'], ['宛先 B', '10.0.0.80', '10.0.0.0', '違う → GW へ']], { rh: 30, mono: [1, 2], hl: (i, j) => j === 3 && i === 2 ? 'g' : j === 3 && i === 3 ? 'b' : null });
    s += t(20, 158, ['判断に使うのは、送る側（自分）のアドレスとマスクだけ（RFC 1122 3.3.1.1）。', 'マスクを誤って設定すると、同じネットワークの判断を誤る。'], { size: 11.5 });
    return svg(720, 196, s, '同じネットワークかの判断');
  })();
  // 3. GW の誤り
  const gwWrong = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① GW を 192.168.10.254 と誤って設定（その IP の機器はない）', '② 同じネットワークのプリンタには届く（GW を使わない）'], tones: ['r', 'g'] });
    let s = P.s, y = P.ys[0] + 82;
    s += dev(90, y, 'pc', 'PC1', { sub: 'GW 192.168.10.254' }) + dev(330, y, 'l3', 'L3SW', { sub: '192.168.10.1' }) + dev(600, y, 'server', 'サーバ', { sub: '10.0.0.80' });
    s += wire(114, y, 298, y) + wire(362, y, 570, y);
    s += side(114, y, 298, y, { off: -30, c: 'r', trim: [4, 30], ng: true }) + t(206, y - 42, 'ARP: 192.168.10.254 は？（応答なし）', { size: 11, anchor: 'middle', fill: C.red });
    y = P.ys[1] + 82;
    s += dev(90, y, 'pc', 'PC1', { sub: 'GW 192.168.10.254' }) + dev(330, y, 'switch', 'SW') + dev(600, y, 'server', 'プリンタ', { sub: '192.168.10.80' });
    s += wire(114, y, 298, y) + wire(362, y, 570, y);
    s += side(114, y, 570, y, { off: -30, c: 'g', trim: [4, 4] }) + t(340, y - 42, '同じネットワークなので直接届く', { size: 11.5, anchor: 'middle', fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, 'ゲートウェイの設定の誤り');
  })();
  // 4. ipconfig /all
  const ipcfg = (() => {
    let s = '';
    const L2 = ['#C:\\>ipconfig /all', 'イーサネット アダプター イーサネット:', '   DHCP 有効 . . . . . . . . . . . : はい', '   IPv4 アドレス . . . . . . . . . : 192.168.10.25(優先)', '   サブネット マスク . . . . . . . : 255.255.255.0', '   デフォルト ゲートウェイ . . . . : 192.168.10.1', '   DNS サーバー. . . . . . . . . . : 10.0.0.53'];
    s += term(20, 8, 470, L2);
    const ys = [2, 3, 4, 5, 6], labs = ['手動設定なら「いいえ」', 'アドレス（169.254 なら DHCP 失敗）', 'マスク（GW と同じか）', 'GW（SVI の IP と同じか）', '名前を問い合わせる先'];
    const A = termAt(20, 8);
    // 日本語を含む行は textLength で幅をそろえないので、全角を 1em、半角を 0.6em として値の位置を出す
    const wd = str => [...str].reduce((a, ch) => a + (/[\x20-\x7e]/.test(ch) ? 7.2 : 12), 0);
    ys.forEach((i, k) => { const str = L2[i], v0 = str.indexOf(': ') + 2, x0 = 30 + wd(str.slice(0, v0)), x1 = x0 + wd(str.slice(v0)), u = A.row(i) + 8;
      s += `<line x1="${x0}" y1="${u}" x2="${x1}" y2="${u}" stroke="#94a3b8" stroke-width="1.5"/><line x1="${x1 + 6}" y1="${A.row(i)}" x2="510" y2="${A.row(i)}" stroke="${C.gray}" stroke-dasharray="3 2"/>` + t(514, A.row(i) + 4, labs[k], { size: 11 }); });
    return svg(720, 8 + termH(L2.length) + 8, s, 'ipconfig /all で読む行');
  })();
  // 5. 切り分けの順
  const hostFlow = (() => {
    let s = '';
    const st = [['ping intra.example.jp', '失敗'], ['ping 10.0.0.80（IP で）', '成功 → 通信は届く'], ['nslookup intra.example.jp 10.0.0.53', 'Non-existent domain → DNS の問題']];
    st.forEach(([c, r], i) => { const y = 14 + i * 64; s += box(20, y, 300, 40, c, { c: 'w', size: 12 }) + t(340, y + 25, r, { size: 12, fill: i === 0 ? C.red : i === 1 ? C.green : C.blue, bold: true }); if (i < 2) s += arrow(170, y + 40, 170, y + 64, { c: 'k' }); });
    s += t(20, 222, ['名前で失敗して IP で成功するなら、通信ではなく名前解決（DNS）の問題。', 'IP でも失敗するなら、GW への ping → 宛先への ping の順に、届かなくなる区間を探す。'], { size: 11.5 });
    return svg(720, 258, s, '名前解決と通信を分ける');
  })();
  // 6. 使用例
  const hostEx = (() => {
    let s = '';
    s += dev(80, 50, 'pc', 'PC1', { sub: '192.168.10.25/24' }) + dev(320, 50, 'l3', 'L3SW', { sub: 'Vlan10: 192.168.10.1' }) + dev(600, 50, 'server', 'DNS', { sub: '10.0.0.53' });
    s += wire(104, 50, 288, 50) + wire(352, 50, 570, 50);
    const L2 = ['#C:\\>nslookup intra.example.jp 10.0.0.53', 'サーバー:  dns1.example.jp', 'Address:  10.0.0.53', '', '名前:    intra.example.jp', 'Address:  10.0.0.80'];
    s += term(20, 120, 470, L2);
    const A = termAt(20, 120);
    s += termMark(A, L2[5], 5, 10, 19, '答え（名前に対応する IP）', { to: 510 });
    s += termMark(A, L2[2], 2, 10, 19, '問い合わせた DNS サーバ', { to: 510 });
    return svg(720, 120 + termH(6) + 8, s, '使用例: 端末から確かめる');
  })();
  L['ts-host'] = {
    lead: '端末は、宛先が自分と同じネットワークなら直接、違うネットワークならデフォルトゲートウェイへパケットを送ります。一次対応では、ネットワーク機器を調べる前に、端末の IP・マスク・ゲートウェイ・DNS サーバの設定と、名前解決・到達性を端末で確かめます。'
      + '<ul class="lead-pts"><li>同じネットワークかは、自分のアドレスとマスクで判断します。</li><li>ゲートウェイの設定を誤ると、他のネットワークにだけ届きません。</li><li>Windows では ipconfig /all と nslookup、Linux では ip addr と ip route で確かめます。</li><li>名前で失敗したら IP で試し、DNS と通信の問題を分けます。</li></ul>',
    secs: [
      S('デフォルトゲートウェイとは', 'ts-host:1', gwWhat, {
        need: '端末は経路表をほとんど持っていないので、違うネットワークの宛先へはどこに送ればよいかを自分では決められません。',
        what: 'デフォルトゲートウェイは、端末が違うネットワーク宛てのパケットを全部渡すルータ（L3 スイッチの SVI など）です。端末は宛先が同じネットワークなら宛先へ直接、違うネットワークならゲートウェイの MAC あてに送ります（RFC 1122 3.3.1）。',
        result: 'ゲートウェイが受け取ったパケットを経路表で転送するので、端末は宛先までの経路を知らなくても通信できます。宛先の IP アドレスは書き換えず、宛先 MAC だけがゲートウェイになります。',
        check: '端末の ' + code('ipconfig') + ' の「デフォルト ゲートウェイ」、Linux の ' + code('ip route show') + ' の ' + code('default via') + ' の行を見ます。',
      }),
      S('同じネットワークかの判断', 'ts-host:2', gwJudge, {
        need: '直接送るかゲートウェイへ送るかを誤ると、届くはずの相手に届きません。',
        what: '端末は、宛先のアドレスと自分のアドレスに、それぞれ自分のマスクを掛け（AND）、結果が一致すれば同じネットワークと判断します（RFC 1122 3.3.1.1）。',
        result: '判断に使うのは自分のマスクだけなので、端末のマスクを誤ると、同じネットワークの相手をゲートウェイへ送ったり、違うネットワークの相手を ARP で探し続けたりします。',
        check: '端末のマスクと、ゲートウェイの IF のマスク（' + code('show ip interface Vlan10') + ' の /24）が同じかを見ます。',
      }),
      S('ゲートウェイの設定の誤り', 'ts-host:3', gwWrong, {
        need: '「一部の相手にだけつながらない」という連絡は、ゲートウェイの設定の誤りでよく起きます。',
        what: 'ゲートウェイを誤ったアドレス（その IP の機器がない）にすると、端末はゲートウェイの MAC を ARP で調べても応答がなく、違うネットワーク宛てのパケットを送れません。',
        result: '同じネットワークのプリンタや PC には届くのに、サーバやインターネットには届かない、という症状になります。手動で設定した古いゲートウェイが残っている場合によく起きます。',
        check: code('ipconfig /all') + ' の「デフォルト ゲートウェイ」と「DHCP 有効」、' + code('arp -a') + ' にゲートウェイの MAC があるかを見ます。',
      }),
      S('ipconfig /all で読む行', 'ts-host:4', ipcfg, {
        need: '利用者に端末の設定を読み上げてもらうとき、どの行を見ればよいかを指示できる必要があります。',
        what: code('ipconfig /all') + ' は、アダプタごとの IP アドレス・マスク・デフォルトゲートウェイ・DNS サーバ・DHCP の有無・MAC アドレスを表示します（Microsoft のドキュメント）。',
        result: 'アドレスが 169.254.x.x なら DHCP の失敗、DHCP 有効が「いいえ」なら手動設定、ゲートウェイやマスクがネットワークの設計と違えば設定の誤りです。',
        check: '「IPv4 アドレス」「サブネット マスク」「デフォルト ゲートウェイ」「DNS サーバー」「DHCP 有効」の 5 行を確かめます。DHCP で取り直すときは ' + code('ipconfig /renew') + ' です。',
      }),
      S('名前解決と通信を分ける', 'ts-host:5', hostFlow, {
        need: '「サイトにつながらない」の原因が、名前解決（DNS）なのか、通信（経路・ACL）なのかで、調べる先も連絡する担当も変わります。',
        what: '名前で ping して失敗したら、同じ相手の IP アドレスで ping します。IP で届くなら通信は正常なので、' + code('nslookup <名前> <DNS サーバ>') + ' で名前解決を確かめます。',
        result: 'nslookup が Non-existent domain なら名前が登録されていない、timed out なら DNS サーバに届いていない、と分かります（Microsoft のドキュメント）。IP でも届かなければ、ゲートウェイへの ping から順に届かなくなる区間を探します。',
        check: code('ping <GW>') + ' → ' + code('ping <宛先の IP>') + ' → ' + code('nslookup <名前> <DNS サーバ>') + ' の順に試します。',
      }),
      S('使用例: 端末から確かめる', 'ts-host:6', hostEx, {
        need: 'PC1（192.168.10.25/24、ゲートウェイ 192.168.10.1、DNS 10.0.0.53）から社内サイトに届かない、という連絡の場面です。',
        what: 'PC1 で ' + code('ipconfig /all') + ' → ' + code('ping 192.168.10.1') + ' → ' + code('nslookup intra.example.jp 10.0.0.53') + ' の順に確かめます。',
        result: '設定が正しく、ゲートウェイに届き、nslookup で 10.0.0.80 が返れば、端末とゲートウェイと DNS は正常です。次は ' + code('ping 10.0.0.80') + ' や Web サーバ側を調べます。',
        check: 'nslookup の最後の「Address:」が答えです。上の「Address:」は問い合わせた DNS サーバのアドレスです。',
      }),
    ],
    cmds: [
      ['ipconfig /all', 'IP・マスク・GW・DNS サーバ・DHCP の有無（Windows）'],
      ['ipconfig /renew・/flushdns', 'DHCP の取り直し・DNS キャッシュの消去'],
      ['nslookup <名前> <DNS サーバ>', '指定した DNS サーバで名前を引く'],
      ['ip addr show / ip route show', 'アドレスと経路（default via が GW、Linux）'],
    ],
    pitfalls: [
      '手動設定の古いゲートウェイ・DNS が残っている（DHCP 有効が「いいえ」）。',
      'マスクを誤り、同じネットワークと判断して ARP を引き続ける。',
      '名前で ping して失敗したことを「ネットワークが不通」と報告する。',
      'ipconfig /flushdns で DNS サーバのキャッシュまで消えたと思う。',
    ],
  };

  // ================================================================ rt-svi
  // 1. SVI とは
  const sviWhat = (() => {
    let s = '';
    s += `<rect x="220" y="20" width="280" height="150" rx="8" fill="#fff" stroke="${C.sub}" stroke-width="1.5"/>` + t(360, 40, 'L3SW1（ip routing）', { size: 12, bold: true, anchor: 'middle' });
    s += box(240, 60, 110, 34, 'Vlan10', { c: 'b', bold: true }) + box(370, 60, 110, 34, 'Vlan20', { c: 'b', bold: true });
    s += t(295, 112, '192.168.10.1/24', { size: 11, anchor: 'middle' }) + t(425, 112, '192.168.20.1/24', { size: 11, anchor: 'middle' });
    s += arrow(350, 77, 370, 77, { c: 'b', start: true });
    s += t(360, 150, 'SVI の間をルーティング', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += dev(80, 100, 'pc', 'PC', { sub: 'VLAN 10' }) + dev(640, 100, 'server', 'プリンタ', { sub: 'VLAN 20' });
    s += wire(104, 100, 220, 100) + wire(500, 100, 610, 100);
    s += t(20, 206, ['SVI は VLAN（そこに属するポートの集まり）を 1 つの IF として表したもの。', 'SVI に付けた IP が、その VLAN の端末のデフォルトゲートウェイになる。'], { size: 11.5 });
    return svg(720, 244, s, 'L3 スイッチの中の SVI');
  })();
  // 2. VLAN 間の流れ
  const sviFlow = (() => {
    let s = '';
    s += dev(80, 70, 'pc', 'PC', { sub: '192.168.10.25' }) + dev(360, 70, 'l3', 'L3SW1') + dev(640, 70, 'server', 'プリンタ', { sub: '192.168.20.50' });
    s += wire(104, 70, 328, 70) + wire(392, 70, 610, 70);
    s += num(216, 34, 1) + t(232, 38, 'GW（Vlan10 の MAC）へ', { size: 11 });
    s += num(500, 34, 2) + t(516, 38, 'Vlan20 からプリンタへ', { size: 11 });
    s += side(104, 70, 328, 70, { off: 20, c: 'b', trim: [4, 4] }) + side(392, 70, 610, 70, { off: 20, c: 'b', trim: [4, 4] });
    s += table(20, 140, [150, 170, 170, 190], [['区間', '送信元 MAC', '宛先 MAC', '宛先 IP'], ['① VLAN 10', 'PC', 'L3SW1（Vlan10）', '192.168.20.50（変わらない）'], ['② VLAN 20', 'L3SW1（Vlan20）', 'プリンタ', '192.168.20.50']], { rh: 28 });
    return svg(720, 232, s, 'VLAN 10 から VLAN 20 への転送');
  })();
  // 3. SVI が up になる条件
  const sviUp = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 166, heads: ['① 3 つの条件がそろう → Vlan20 is up, line protocol is up', '② VLAN 20 のポートが全部 down → Vlan20 is up, line protocol is down'], tones: ['g', 'r'] });
    let s = P.s;
    const conds = (y, c3) => [['VLAN 20 が VLAN データベースにあり active', 'g'], ['interface Vlan20 が shutdown でない', 'g'], ['VLAN 20 に up でフォワーディングのポートがある', c3]].map(([l, c], i) => box(40, y + i * 34, 380, 28, l, { c, size: 11.5, align: 'left' })).join('');
    s += conds(P.ys[0] + 46, 'g') + box(470, P.ys[0] + 78, 200, 34, 'Vlan20: up / up', { c: 'g', bold: true });
    s += conds(P.ys[1] + 46, 'r') + box(470, P.ys[1] + 78, 200, 34, 'Vlan20: up / down', { c: 'r', bold: true });
    s += t(470, P.ys[1] + 136, 'VLAN 20 の GW が応答しない', { size: 11.5, fill: C.red });
    return svg(720, P.ys[1] + P.h + 8, s, 'SVI が up になる条件');
  })();
  // 4. ルータ・オン・ア・スティックとの比較
  const roas = (() => {
    const P = panels(2, { arrow: false, h: 236, heads: ['ルータ・オン・ア・スティック', 'L3 スイッチ（SVI）'] });
    let s = P.s;
    let x = P.xs[0], y = P.ys[0];
    s += dev(x + 110, y + 70, 'router', 'R1') + t(x + 150, y + 66, 'Gi0/0.10', { size: 11 }) + t(x + 150, y + 82, 'Gi0/0.20', { size: 11 });
    s += dev(x + 110, y + 170, 'switch', 'L2SW');
    s += wire(x + 110, y + 108, x + 110, y + 156, { w: 2.4 }) + t(x + 122, y + 136, 'トランク 1 本', { size: 11 });
    s += t(x + 10, y + 224, 'VLAN 間の通信が全部このリンクを往復する', { size: 11, fill: C.sub });
    x = P.xs[1];
    s += dev(x + 160, y + 120, 'l3', 'L3SW', { sub: 'Vlan10・Vlan20' });
    s += t(x + 10, y + 224, 'VLAN 間の転送をスイッチの中で行う', { size: 11, fill: C.sub });
    return svg(720, P.ys[0] + P.h + 8, s, 'VLAN 間を転送する 2 つの方法');
  })();
  // 5. SVI とルーテッドポート
  const routed = (() => {
    let s = '';
    s += dev(360, 40, 'router', 'R1（拠点ルータ）') + dev(360, 170, 'l3', 'L3SW1');
    s += wire(360, 82, 360, 154) + t(372, 108, 'Gi1/0/48: no switchport', { size: 11 }) + t(372, 124, 'ip address 10.1.0.2/30（ルーテッドポート）', { size: 11 });
    s += dev(120, 260, 'switch', 'SW-A') + dev(600, 260, 'switch', 'SW-B');
    s += wire(330, 182, 150, 246) + wire(390, 182, 570, 246);
    s += t(40, 206, 'トランク（VLAN 10・20）', { size: 11 }) + t(560, 206, 'トランク（VLAN 10・20）', { size: 11 });
    s += t(20, 320, ['上位のルータとは 1 本のリンクで 1 つのネットワーク（/30）なので、ルーテッドポートにする（STP は動かない）。', '端末側の VLAN は SVI（Vlan10・Vlan20）に IP を付け、複数のポートの代表にする。'], { size: 11.5 });
    return svg(720, 356, s, 'SVI とルーテッドポートの使い分け');
  })();
  // 6. 使用例
  const sviEx = (() => {
    let s = '';
    const L2 = ['#L3SW1#show ip interface brief | include Vlan', 'Vlan10        192.168.10.1    YES manual up                    up', 'Vlan20        192.168.20.1    YES manual up                    up'];
    s += term(20, 8, 680, L2);
    const A = termAt(20, 8);
    s += termMark(A, L2[2], 2, 41, 43, 'Status: up（管理上も up）', { down: 102 }) + termMark(A, L2[2], 2, 63, 65, 'Protocol: up（条件がそろっている）', { down: 102 });
    const L3 = ['#L3SW1#show ip route connected', 'C        192.168.10.0/24 is directly connected, Vlan10', 'C        192.168.20.0/24 is directly connected, Vlan20'];
    s += term(20, 150, 680, L3);
    s += t(20, 150 + termH(3) + 22, 'ip routing と各 SVI の IP があれば、2 つのネットワークが直結経路（C）で載り、VLAN 間を転送する。', { size: 11.5 });
    return svg(720, 150 + termH(3) + 34, s, '使用例: SVI と経路を確かめる');
  })();
  L['rt-svi'] = {
    lead: 'SVI（Switch Virtual Interface）は、スイッチの VLAN を 1 つのインターフェイス（Vlan10 など）として表したものです。SVI に IP を付けると、その VLAN の端末のデフォルトゲートウェイになり、ルーティングを有効にした L3 スイッチは SVI の間で転送します。'
      + '<ul class="lead-pts"><li>1 つの VLAN に作れる SVI は 1 つです。</li><li>SVI は、その VLAN に up でフォワーディングのポートが 1 つ以上ないと down になります。</li><li>VLAN 間の通信は宛先 MAC だけが変わり、宛先 IP は変わりません。</li><li>上位のルータとのリンクはルーテッドポート（no switchport）にします。</li></ul>',
    secs: [
      S('SVI とは', 'rt-svi:1', sviWhat, {
        need: 'VLAN を分けると、VLAN 10 の PC と VLAN 20 のプリンタは L2 ではつながりません。VLAN の間を転送する L3 の機器が要ります。',
        what: 'SVI は、L3 スイッチの中で VLAN を 1 つの IF として表したものです。' + code('interface Vlan10') + ' に IP アドレスを付けると、その IP が VLAN 10 の端末のゲートウェイになります。' + code('ip routing') + ' を入れた L3 スイッチは、SVI の間でパケットを転送します。',
        result: 'L3 スイッチ 1 台で複数の VLAN の間を転送できます。各 SVI のネットワークは直結経路として経路表に載ります。',
        check: code('show ip interface brief') + ' で Vlan10・Vlan20 の行、' + code('show ip route connected') + ' で C の行を見ます。',
      }),
      S('VLAN 間の転送の流れ', 'rt-svi:2', sviFlow, {
        need: 'VLAN をまたぐ通信が届かないとき、どの区間で何が変わるかを知らないと、MAC アドレステーブルや ARP のどこを見ればよいかが分かりません。',
        what: 'PC は宛先（192.168.20.50）が違うネットワークなので、ゲートウェイ（L3SW1 の Vlan10）の MAC あてに送ります。L3SW1 は経路表で Vlan20 から出すと決め、プリンタの MAC を ARP で調べて送ります。',
        result: '区間ごとに送信元・宛先 MAC は変わりますが、宛先 IP は最後まで 192.168.20.50 のままです。',
        check: 'L3SW1 の ' + code('show ip arp') + ' に PC（Vlan10）とプリンタ（Vlan20）の両方が載っているかを見ます。',
      }),
      S('SVI が up になる条件', 'rt-svi:3', sviUp, {
        need: '「Vlan20 が down でプリンタの VLAN に届かない」というとき、SVI の設定は正しくても down のことがあります。',
        what: 'SVI の line protocol が up になるのは、VLAN が VLAN データベースにあって active、SVI が shutdown でない、その VLAN に up で STP のフォワーディング状態の L2 ポート（アクセスかトランク）が 1 つ以上ある、の 3 つがそろったときです（Cisco の設定ガイド）。',
        result: 'VLAN を作っていない、VLAN のポートが全部 down、トランクでその VLAN を許可していない、のどれでも SVI は down になり、その VLAN のゲートウェイが応答しません。',
        check: code('show interfaces Vlan20') + ' の 1 行目（is up, line protocol is down）、' + code('show vlan brief') + '（VLAN とポート）、' + code('show interfaces trunk') + '（許可 VLAN）を見ます。',
      }),
      S('VLAN 間を転送する 2 つの方法', 'rt-svi:4', roas, {
        need: '小さな拠点では L3 スイッチがなく、ルータで VLAN 間を転送している構成もあります。どちらの構成かで、障害のときに見る機器が変わります。',
        what: 'ルータ・オン・ア・スティックは、ルータの 1 つのポートに VLAN ごとのサブインターフェイス（Gi0/0.10 など）を作り、L2 スイッチとのトランク 1 本で VLAN 間を折り返します。L3 スイッチでは、SVI の間でスイッチの中で転送します。',
        result: 'ルータ・オン・ア・スティックでは、VLAN 間の通信が全部トランクを往復するので、そのリンクの帯域が上限になります。',
        check: 'ルータでは ' + code('show ip interface brief') + ' のサブインターフェイス、L3 スイッチでは Vlan の行を見ます。',
      }),
      S('SVI とルーテッドポートの使い分け', 'rt-svi:5', routed, {
        need: 'L3 スイッチの上位（拠点ルータや別の L3 スイッチ）とのリンクも、VLAN と SVI で作ることはできますが、STP やトランクの設定が増えます。',
        what: 'ルーテッドポートは、' + code('no switchport') + ' で物理ポートをルータのポートのように使い、IP を直接付けたものです。L2 のプロトコル（STP など）は動きません。',
        result: '上位との 1 対 1 のリンクはルーテッドポート、端末がつながる複数のポートの VLAN は SVI、と使い分けます。',
        check: code('show interfaces Gi1/0/48 switchport') + ' が「Switchport: Disabled」ならルーテッドポートです。',
      }),
      S('使用例: SVI と経路を確かめる', 'rt-svi:6', sviEx, {
        need: '拠点の L3SW1 で VLAN 10（社員）と VLAN 20（プリンタ）の間を転送する構成です。',
        what: code('ip routing') + '、' + code('vlan 10') + '・' + code('vlan 20') + '、' + code('interface Vlan10') + ' に 192.168.10.1/24、' + code('interface Vlan20') + ' に 192.168.20.1/24 と ' + code('no shutdown') + ' を設定しています。',
        result: '両方の SVI が up / up になり、2 つのネットワークが直結経路で載ります。PC（ゲートウェイ 192.168.10.1）からプリンタ 192.168.20.50 に届きます。',
        check: code('show ip interface brief | include Vlan') + ' の Status と Protocol、' + code('show ip route connected') + ' を見ます。',
      }),
    ],
    cmds: [
      ['show ip interface brief | include Vlan', 'SVI の IP と Status / Protocol'],
      ['show interfaces Vlan20', 'line protocol の up / down'],
      ['show vlan brief', 'VLAN があるか、どのポートが属するか'],
      ['show ip route connected', 'SVI のネットワークの直結経路'],
    ],
    pitfalls: [
      'ip routing を入れずに SVI を作り、VLAN 間を転送しない。',
      'VLAN を作らずに interface vlan 20 だけ作り、SVI が down のまま。',
      'SVI が shutdown のまま（administratively down）。',
      'アクセススイッチへのトランクで VLAN を許可しておらず、SVI が down。',
    ],
  };

  // ================================================================ base-l4
  // 1. TCP/UDP とは
  const l4What = (() => {
    let s = '';
    s += dev(90, 100, 'pc', 'PC1', { sub: '192.168.10.25' });
    s += `<rect x="360" y="20" width="300" height="170" rx="8" fill="#fff" stroke="${C.sub}" stroke-width="1.5"/>` + t(510, 40, 'サーバ 10.0.0.80', { size: 12, bold: true, anchor: 'middle' });
    s += box(380, 56, 120, 30, 'Web（TCP 443）', { c: 'b', size: 11.5 }) + box(380, 100, 120, 30, 'SSH（TCP 22）', { c: 'w', size: 11.5 }) + box(380, 144, 120, 30, 'DNS（UDP 53）', { c: 'w', size: 11.5 });
    s += wire(114, 100, 360, 100);
    s += side(114, 100, 360, 100, { off: -26, c: 'b', trim: [4, 4] }) + t(236, 64, '宛先 10.0.0.80 : TCP 443', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += arrow(360, 71, 380, 71, { c: 'b' });
    s += t(520, 76, '← IP で端末に届いたら、', { size: 11 }) + t(520, 92, '　ポート番号で渡す先を決める', { size: 11 });
    s += t(20, 220, 'IP アドレスは端末を、ポート番号は端末の中のアプリケーション（サービス）を指す。', { size: 11.5 });
    return svg(720, 232, s, 'ポート番号でアプリケーションに渡す');
  })();
  // 2. 送信元ポートと宛先ポート
  const l4Ports = (() => {
    let s = '';
    s += dev(90, 50, 'pc', 'PC1', { sub: '192.168.10.25' }) + dev(620, 50, 'server', 'Web', { sub: '10.0.0.80' });
    s += wire(114, 50, 590, 50);
    s += table(20, 110, [120, 140, 140, 140, 140], [['向き', '送信元 IP', '送信元ポート', '宛先 IP', '宛先ポート'], ['行き', '192.168.10.25', '50512', '10.0.0.80', '443'], ['戻り', '10.0.0.80', '443', '192.168.10.25', '50512']], { rh: 30, mono: [1, 2, 3, 4], hl: (i, j) => (i === 1 && j === 4) || (i === 2 && j === 2) ? 'b' : null });
    s += t(20, 222, ['送信元ポート 50512 は PC1 が空いている番号（49152〜65535 など）から選ぶ。戻りでは送信元と宛先が入れ替わる。', 'ステートレスな ACL で戻りを許可するときは、送信元ポート 443 の行が要る。'], { size: 11.5 });
    return svg(720, 258, s, '行きと戻りのポート番号');
  })();
  // 3. 3 ウェイハンドシェイク
  const hs3 = (() => {
    let s = seq([['PC1', 140], ['Web サーバ（443）', 560]], [['PC1', 'Web サーバ（443）', 'SYN', 'b'], ['Web サーバ（443）', 'PC1', 'SYN, ACK', 'b'], ['PC1', 'Web サーバ（443）', 'ACK', 'b'], ['PC1', 'Web サーバ（443）', 'データ（HTTPS）', 'g']], { y: 10, gap: 36 });
    s += t(20, 206, '3 つのセグメントで接続を確立してから、データを送る。届いたデータには ACK を返し、届かなければ再送する。', { size: 11.5 });
    return svg(720, 218, s, 'TCP の 3 ウェイハンドシェイク');
  })();
  // 4. RST と無応答
  const rstFig = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 140, heads: ['① サーバに届いたが、443 で待ち受けていない → RST が返る（すぐに失敗）', '② 途中の FW で破棄された → 何も返らない（タイムアウトまで待つ）'], tones: ['a', 'r'] });
    let s = P.s;
    s += seq([['PC1', 140], ['サーバ', 560]], [['PC1', 'サーバ', 'SYN（宛先 443）', 'b'], ['サーバ', 'PC1', 'RST, ACK', 'a']], { y: P.ys[0] + 44, gap: 30 });
    s += seq([['PC1', 140], ['サーバ', 560]], [['PC1', 'サーバ', 'SYN（宛先 443）', 'r', { x: true }], ['PC1', 'PC1', '応答なし → SYN を再送', 'k']], { y: P.ys[1] + 44, gap: 30 });
    return svg(720, P.ys[1] + P.h + 8, s, '拒否（RST）と無応答の違い');
  })();
  // 5. UDP
  const udpFig = (() => {
    let s = seq([['PC1', 140], ['DNS サーバ（53）', 560]], [['PC1', 'DNS サーバ（53）', 'UDP: intra.example.jp の A は？', 'b'], ['DNS サーバ（53）', 'PC1', 'UDP: 10.0.0.80', 'b']], { y: 10, gap: 38 });
    s += t(20, 140, ['UDP は接続を確立せず、すぐに送る。ヘッダは 8 バイト（送信元ポート・宛先ポート・長さ・チェックサム）。', '失われても UDP は再送しない。DNS はアプリケーション側で問い合わせを送り直す。'], { size: 11.5 });
    return svg(720, 176, s, 'UDP の問い合わせと応答');
  })();
  // 6. ポート番号の範囲
  const portRange = (() => {
    let s = '';
    const X = v => 20 + v * 680 / 65536;
    s += box(20, 30, X(1024) - 20 + 40, 40, '', { c: 'b', r: 0 }) + box(X(1024) + 40, 30, X(49152) - X(1024) - 40, 40, 'User Ports（Registered）1024〜49151', { c: 'w', r: 0, size: 12 }) + box(X(49152), 30, 700 - X(49152), 40, 'Dynamic 49152〜65535', { c: 'k', r: 0, size: 11.5 });
    s += t(20, 22, 'System Ports（Well Known）0〜1023', { size: 11.5, fill: C.blue, bold: true });
    s += t(20, 100, ['System Ports: よく知られたサービス（22 SSH、53 DNS、80 HTTP、443 HTTPS など）に IANA が割り当てる。', 'User Ports: アプリケーションのために IANA が登録する（1812 RADIUS など）。', 'Dynamic Ports: IANA は割り当てない。クライアントの送信元ポートなどに使う（RFC 6335）。'], { size: 11.5 });
    s += t(20, 170, '（図の幅は番号の数の比ではない。System Ports は見やすいように広げて描いている）', { size: 11, fill: C.sub });
    return svg(720, 182, s, 'ポート番号の 3 つの範囲');
  })();
  // 7. 使用例
  const l4Ex = (() => {
    let s = '';
    s += dev(80, 50, 'pc', 'PC1', { sub: '192.168.10.25' }) + dev(330, 50, 'fw', 'FW / ACL') + dev(600, 50, 'server', 'Web', { sub: '10.0.0.80:443' });
    s += wire(104, 50, 302, 50) + wire(358, 50, 570, 50);
    s += term(20, 120, 680, ['#C:\\>netstat -an | findstr 10.0.0.80', '  TCP    192.168.10.25:50512    10.0.0.80:443    ESTABLISHED']);
    s += t(20, 120 + termH(2) + 22, ['ESTABLISHED: 3 ウェイハンドシェイクが済み、接続ができている。', 'SYN_SENT のまま残る: SYN に応答がない（途中で破棄されている可能性）。'], { size: 11.5 });
    return svg(720, 120 + termH(2) + 60, s, '使用例: Web サーバへの接続を確かめる');
  })();
  L['base-l4'] = {
    lead: 'TCP と UDP は、IP で端末まで届いたパケットを、ポート番号で端末の中のアプリケーションに渡すプロトコルです。TCP は接続を確立して確認と再送を行い、UDP は接続なしで送ります。'
      + '<ul class="lead-pts"><li>IP アドレスは端末を、ポート番号はアプリケーションを指します。</li><li>行きと戻りで、送信元ポートと宛先ポートが入れ替わります。</li><li>待ち受けていないポートへの SYN には RST が返り、途中で破棄されると何も返りません。</li><li>ping が通っても、アプリケーションのポートに届くとは限りません。</li></ul>',
    secs: [
      S('TCP / UDP とは', 'base-l4:1', l4What, {
        need: '1 台のサーバの上で Web・SSH・DNS など複数のサービスが動いています。IP アドレスだけでは、届いたパケットをどのサービスに渡すかが決まりません。',
        what: 'TCP と UDP は、IP の上で、宛先ポート番号でアプリケーションを区別するトランスポート層のプロトコルです。TCP（RFC 9293）は接続を確立し、届いたことの確認・順序の並べ替え・再送を行います。UDP（RFC 768）は最小限の仕組みで送り、届くことを保証しません。',
        result: 'サーバは宛先ポートでサービスに振り分けます。ACL・FW・NAT も、IP アドレスとポート番号の組で通信を区別します。',
        check: 'サーバで待ち受けているポートは ' + code('netstat -an') + ' の LISTENING の行で見ます。',
      }),
      S('行きと戻りのポート番号', 'base-l4:2', l4Ports, {
        need: 'ACL や FW のルールを書くとき、戻りの通信のポート番号を誤ると、行きは通るのに応答が返らない、という障害になります。',
        what: '通信は、送信元・宛先の IP アドレスとポート番号の組で識別されます。クライアントは宛先ポートにサービスの番号（443 など）、送信元ポートに自分が空いている番号（50512 など）を使います。戻りでは送信元と宛先が入れ替わります。',
        result: 'ステートフルな FW は戻りを自動で許可しますが、ステートレスな ACL では戻りの行（送信元ポート 443）が要ります（ACL の教材）。',
        check: 'クライアントの ' + code('netstat -an') + ' の Local Address と Foreign Address（IP:ポート）で、自分の送信元ポートと相手のポートを見ます。',
      }),
      S('TCP の 3 ウェイハンドシェイク', 'base-l4:3', hs3, {
        need: 'TCP の通信が始まらないとき、接続の確立のどこで止まっているかで、原因の場所が分かります。',
        what: 'TCP は、SYN → SYN, ACK → ACK の 3 つのセグメントで接続を確立してから、データを送ります（RFC 9293 3.5）。',
        result: '接続ができると、届いたデータに ACK を返し、届かなかったデータは再送します。SYN に SYN, ACK が返らなければ、接続はできません。',
        check: 'キャプチャ（パケットキャプチャの教材）で、SYN の後に SYN, ACK が返っているかを見ます。',
      }),
      S('拒否（RST）と無応答の違い', 'base-l4:4', rstFig, {
        need: '「アプリがつながらない」とき、サーバのサービスが止まっているのか、途中の FW で止められているのかで、連絡する担当が変わります。',
        what: '待ち受けていないポートへの SYN には、サーバが RST を返します（RFC 9293 3.5.2）。途中の FW や ACL で破棄された SYN には、何も返りません。',
        result: 'RST が返ればすぐに失敗し、サーバまでは届いていると分かります（サービスの停止やポートの誤り）。何も返らなければ、クライアントは SYN を再送してタイムアウトまで待ち、途中で止められている可能性が高いと分かります。',
        check: 'クライアントの ' + code('netstat -an') + ' で SYN_SENT のまま残るか、キャプチャで RST が返るかを見ます。FW では拒否のログやヒット数を見ます。',
      }),
      S('UDP の問い合わせと応答', 'base-l4:5', udpFig, {
        need: 'DNS・音声・時刻同期・syslog など、遅れを嫌う通信や、1 往復で済む通信では、接続の確立が無駄になります。',
        what: 'UDP は接続を確立せずに送ります。ヘッダは送信元ポート・宛先ポート・長さ・チェックサムの 8 バイトです（RFC 768）。',
        result: 'すぐに送れる代わりに、失われても UDP は再送しません。必要ならアプリケーション（DNS の再問い合わせなど）が送り直します。UDP には RST がないので、FW のルールで止められていても、サービスが止まっていても、多くは応答なしに見えます。',
        check: 'ACL で UDP を許可しているか（' + code('permit udp ... eq 53') + '）を見ます。TCP だけ許可していると DNS が止まります。',
      }),
      S('ポート番号の 3 つの範囲', 'base-l4:6', portRange, {
        need: 'FW のログやキャプチャに出てくるポート番号が、サービスの番号なのかクライアントが選んだ番号なのかを見分けたい場面があります。',
        what: 'ポート番号は 16 ビット（0〜65535）で、System Ports（0〜1023）、User Ports（1024〜49151）、Dynamic Ports（49152〜65535）に分かれます（RFC 6335 6 章）。',
        result: 'System Ports と User Ports は IANA がサービスに割り当て・登録し、Dynamic Ports は割り当てず、アプリケーションが空いている番号を使います。',
        check: 'ログのポートが 443 や 22 ならサービス側、49152 以上ならクライアントが選んだ番号であることが多いです。',
      }),
      S('使用例: Web サーバへの接続を確かめる', 'base-l4:7', l4Ex, {
        need: 'PC1 から社内 Web サーバ 10.0.0.80 の HTTPS に接続できるかを確かめる場面です。',
        what: '境界の ACL は「宛先 10.0.0.80 の TCP 443 を許可」の 1 行で行きを許可し、FW がステートフルなら戻りは自動で通ります。',
        result: 'PC1 の ' + code('netstat -an') + ' で ESTABLISHED なら、3 ウェイハンドシェイクが済んでいます。SYN_SENT のまま残るなら途中で破棄されています。',
        check: code('netstat -an | findstr 10.0.0.80') + ' の State 列を見ます。',
      }),
    ],
    cmds: [
      ['netstat -an', '接続の一覧（IP:ポート、State）'],
      ['show ip access-lists', 'ACL の行ごとのヒット数（eq 443 など）'],
      ['telnet 10.0.0.80 443（試験用）', 'TCP のポートに接続できるかだけを見る'],
    ],
    pitfalls: [
      '戻りの通信の宛先ポートを 443 と考え、ステートレスな ACL の戻りの行を誤る。',
      'DNS を TCP 53 だけ、または UDP 53 だけ許可する。',
      'ping が通ることを、アプリケーションに接続できることと同じと判断する。',
    ],
  };

  // ================================================================ base-icmp
  // 1. ICMP とは
  const icmpWhat = (() => {
    let s = '';
    s += dev(80, 60, 'pc', 'PC1', { sub: '192.168.10.25' }) + dev(330, 60, 'router', 'R1') + dev(600, 60, 'server', 'サーバ', { sub: '10.0.0.80' });
    s += wire(104, 60, 300, 60) + wire(360, 60, 570, 60);
    s += side(104, 60, 300, 60, { off: -26, c: 'b', trim: [4, 4] }) + t(200, 24, '宛先 10.0.0.80', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(470, 52, '経路がない', { size: 11.5, anchor: 'middle', fill: C.red }) + ng(470, 82);
    s += side(300, 60, 104, 60, { off: -26, c: 'a', trim: [4, 4] }) + t(204, 126, 'ICMP: 宛先到達不能（Type 3 Code 0）', { size: 11.5, anchor: 'middle', fill: C.amber });
    s += t(20, 166, ['ICMP は、IP の転送で問題が起きたことを、ルータや宛先が送信元に知らせるメッセージ（RFC 792）。', 'ping（Echo / Echo Reply）のように、到達性を確かめるためにも使う。'], { size: 11.5 });
    return svg(720, 202, s, '届かなかった理由を送信元に返す');
  })();
  // 2. ping
  const pingFig = (() => {
    let s = seq([['PC1', 140], ['サーバ', 560]], [['PC1', 'サーバ', 'ICMP Echo（Type 8）', 'b'], ['サーバ', 'PC1', 'ICMP Echo Reply（Type 0）', 'g']], { y: 10, gap: 38 });
    s += term(20, 130, 680, ['#R1#ping 10.0.0.80', 'Sending 5, 100-byte ICMP Echos to 10.0.0.80, timeout is 2 seconds:', '\u200b!!!!!', 'Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms']);
    s += t(20, 130 + termH(4) + 20, 'Cisco IOS の ping の既定: 100 バイトの Echo を 5 回、応答の待ち時間 2 秒。! が 1 回の応答。', { size: 11.5, fill: C.sub });
    return svg(720, 130 + termH(4) + 32, s, 'ping の往復');
  })();
  // 3. TTL
  const ttlFig = (() => {
    let s = '';
    const X = [70, 250, 430, 610], Y = 110;
    s += dev(X[0], Y, 'pc', 'PC1') + dev(X[1], Y, 'router', 'R1') + dev(X[2], Y, 'router', 'R2') + dev(X[3], Y, 'server', 'サーバ');
    s += wire(94, Y, 220, Y) + wire(280, Y, 400, Y) + wire(460, Y, 580, Y);
    s += side(94, Y, 400, Y, { off: -26, c: 'b', trim: [4, 30] });
    s += t(157, 76, 'TTL 2', { size: 11.5, anchor: 'middle', bold: true, fill: C.blue }) + t(340, 76, 'TTL 1', { size: 11.5, anchor: 'middle', bold: true, fill: C.blue });
    s += t(430, 58, 'R2 で TTL が 0 → 破棄', { size: 11.5, anchor: 'middle', fill: C.red });
    s += side(400, Y, 94, Y, { off: -50, c: 'a', trim: [30, 4] }) + t(250, 182, 'ICMP Time Exceeded（Type 11 Code 0）を送信元へ', { size: 11.5, anchor: 'middle', fill: C.amber });
    s += t(20, 218, 'ルータは転送のたびに TTL を 1 減らし、0 になったパケットを破棄して送信元に Time Exceeded を返す（RFC 792）。', { size: 11.5 });
    return svg(720, 232, s, 'TTL と Time Exceeded');
  })();
  // 4. traceroute
  const trFig = (() => {
    let s = '';
    const X = [70, 250, 430, 610];
    s += dev(X[0], 50, 'pc', 'PC1') + dev(X[1], 50, 'router', 'R1') + dev(X[2], 50, 'router', 'R2') + dev(X[3], 50, 'server', 'サーバ');
    s += wire(94, 50, 220, 50) + wire(280, 50, 400, 50) + wire(460, 50, 580, 50);
    s += table(20, 110, [100, 200, 380], [['送る TTL', '応答する機器', '返ってくる ICMP'], ['1', 'R1', 'Time Exceeded → 1 段目に R1'], ['2', 'R2', 'Time Exceeded → 2 段目に R2'], ['3', 'サーバ', 'Cisco: Port Unreachable / Windows: Echo Reply → 終わり']], { rh: 28 });
    s += t(20, 250, 'Cisco IOS の traceroute は UDP、Windows の tracert は ICMP Echo を、TTL を 1 から増やしながら送る（各 TTL で 3 回）。', { size: 11.5 });
    return svg(720, 262, s, 'traceroute の仕組み');
  })();
  // 5. ping の記号
  const pingSym = (() => {
    let s = '';
    const R = [[['#R1#ping 10.0.0.80', '\u200b!!!!!'], '\u200b! = 応答あり', 'g'], [['#R1#ping 10.9.9.9', '.....'], '. = 2 秒以内に応答なし（途中で破棄・戻りの経路がない など）', 'r'], [['#R1#ping 10.8.0.1', 'U.U.U'], 'U = 宛先到達不能を受け取った（途中のルータに経路がない など）', 'a']];
    let y = 8;
    R.forEach(([L2, d, c]) => { s += term(20, y, 230, L2) + t(270, y + 30, d, { size: 11.5, fill: c === 'g' ? C.green : c === 'r' ? C.red : C.amber }); y += termH(2) + 14; });
    s += t(20, y + 10, 'ほかに M（断片化できない）、Q（Source Quench）、?（不明なパケット）、&（寿命切れ）がある（Cisco のドキュメント）。', { size: 11, fill: C.sub });
    return svg(720, y + 22, s, 'ping の結果の記号');
  })();
  // 6. 途中で止まる traceroute
  const trStop = (() => {
    let s = '';
    const L2 = ['#SW1#traceroute 10.0.0.80', 'Type escape sequence to abort.', 'Tracing the route to 10.0.0.80', '  1 192.168.10.1 1 msec 1 msec 1 msec', '  2 172.16.0.1 4 msec 3 msec 4 msec', '  3  *  *  *', '  4  *  *  *'];
    s += term(20, 8, 420, L2);
    const A = termAt(20, 8);
    s += termMark(A, L2[4], 4, 4, 14, '2 段目（拠点ルータ）までは応答あり', { to: 460 }) + termMark(A, L2[5], 5, 2, 12, '3 段目から応答なし', { to: 460, fill: C.red });
    s += t(20, 8 + termH(7) + 22, ['2 段目の先（WAN か本社側）で止まっている可能性が高い。ただし、途中の段だけ * でその先が応答するなら、', 'その段のルータが ICMP を返していないだけで、転送はしている。'], { size: 11.5 });
    return svg(720, 8 + termH(7) + 58, s, '途中で止まる経路の traceroute');
  })();
  // 7. 使用例
  const icmpEx = (() => {
    let s = '';
    const X = [60, 220, 380, 540, 680];
    s += dev(X[0], 50, 'pc', 'PC', { sub: '192.168.10.25' }) + dev(X[1], 50, 'l3', 'L3SW', { sub: '192.168.10.1' }) + dev(X[2], 50, 'router', 'R1') + dev(X[3], 50, 'router', 'HQ-R1') + dev(X[4] - 20, 50, 'server', 'サーバ', { sub: '10.0.0.80' });
    s += wire(84, 50, 188, 50) + wire(252, 50, 350, 50) + wire(410, 50, 510, 50) + wire(570, 50, 630, 50);
    s += term(20, 120, 680, ['#C:\\>tracert 10.0.0.80', '  1    <1 ms    <1 ms    <1 ms  192.168.10.1', '  2     3 ms     3 ms     3 ms  172.16.0.1', '  3     8 ms     8 ms     9 ms  10.255.0.1', '  4     9 ms     9 ms     9 ms  10.0.0.80']);
    s += t(20, 120 + termH(5) + 22, '1 段目 L3SW → 2 段目 R1 → 3 段目 HQ-R1 → 4 段目 サーバ。全段が応答し、宛先まで届いている。', { size: 11.5 });
    return svg(720, 120 + termH(5) + 34, s, '使用例: 拠点の PC から本社のサーバへ');
  })();
  L['base-icmp'] = {
    lead: 'ICMP は、IP の転送で問題が起きたことをルータや宛先が送信元に知らせる、IP の制御用のメッセージです（RFC 792）。ping は Echo と Echo Reply で到達性を、traceroute は TTL を 1 から増やして途中のルータの応答で経路を確かめます。'
      + '<ul class="lead-pts"><li>ルータは TTL が 0 になったパケットを破棄し、送信元に Time Exceeded を返します。</li><li>ping の ! は応答あり、. は応答なし、U は到達不能を受け取った、という意味です。</li><li>traceroute で応答が止まる段から、届かなくなる区間を絞れます。</li><li>途中の FW が ICMP を止めると、届いていても応答がないことがあります。</li></ul>',
    secs: [
      S('ICMP とは', 'base-icmp:1', icmpWhat, {
        need: 'パケットが途中で届かなくなったとき、何も知らせがなければ、送信元は待ち続けるしかありません。',
        what: 'ICMP は、ルータや宛先が、届かなかった理由（宛先到達不能・TTL 切れなど）を送信元に返すメッセージです。到達性の確認（Echo / Echo Reply）にも使います（RFC 792）。',
        result: '送信元は、どこで・なぜ止まったかを知ることができます。ping と traceroute は、この ICMP の仕組みを使った確認の道具です。',
        check: '宛先到達不能のコード（0 ネットワーク、1 ホスト、3 ポート、4 断片化が必要）で、止まった理由が分かります。',
      }),
      S('ping の往復', 'base-icmp:2', pingFig, {
        need: '一次対応で最初に確かめるのは、相手まで IP で届くかどうかです。',
        what: 'ping は ICMP Echo（Type 8）を送り、相手から Echo Reply（Type 0）が返るかと往復時間を見ます。Cisco IOS の既定は 100 バイトの Echo を 5 回、待ち時間 2 秒です（Cisco のドキュメント）。',
        result: '応答があれば、行きと戻りの両方の経路で IP が届いています。ただし、届くのは ICMP だけで、アプリケーションのポートに届くとは限りません（TCP / UDP の教材）。',
        check: code('ping 10.0.0.80') + ' の結果の行（!!!!!）と「Success rate is 100 percent (5/5)」を見ます。',
      }),
      S('TTL と Time Exceeded', 'base-icmp:3', ttlFig, {
        need: '経路がループしていると、パケットがルータの間を回り続けます。',
        what: 'IP ヘッダの TTL は、ルータを通るたびに 1 減ります。0 になったパケットはそのルータで破棄され、送信元に ICMP Time Exceeded（Type 11 Code 0）が返ります（RFC 792）。',
        result: 'ループしてもパケットは TTL の分だけで消えます。traceroute はこの動きを使って、途中のルータを順に応答させます。',
        check: 'キャプチャで IP ヘッダの TTL の値と、Time Exceeded を返したルータの IP を見ます。',
      }),
      S('traceroute の仕組み', 'base-icmp:4', trFig, {
        need: 'ping で届かないとき、どのルータまでは届いているかが分かれば、調べる場所を絞れます。',
        what: 'traceroute は TTL を 1、2、3 と増やしながらパケットを送ります。TTL = 1 は 1 台目のルータで、TTL = 2 は 2 台目で 0 になるので、各ルータが順に Time Exceeded を返します。Cisco IOS は UDP を、Windows の tracert は ICMP Echo を送ります。',
        result: '応答を返したルータのアドレスが、1 段目・2 段目と順に並びます。宛先まで届くと、宛先が Port Unreachable（Cisco）または Echo Reply（Windows）を返して終わります。',
        check: '各段のアドレスと往復時間を読みます。Windows の tracert の既定は最大 30 段、待ち時間 4 秒です。',
      }),
      S('ping の結果の記号', 'base-icmp:5', pingSym, {
        need: 'ping の結果が全部 ! でないとき、記号の違いで原因の見当が変わります。',
        what: 'Cisco IOS の ping は 1 回ごとに記号を出します。! は応答あり、. は待ち時間内に応答なし、U は宛先到達不能を受け取った、という意味です（Cisco のドキュメント）。',
        result: '. は途中で破棄されたか戻りの経路がない場合、U は途中のルータに経路がない（そのルータが到達不能を返した）場合に出ます。U なら、返してきたルータのあたりで経路を調べます。',
        check: 'ルータから ping するときは ' + code('ping 10.0.0.80 source Vlan10') + ' のように送信元を指定し、端末の VLAN からの戻りの経路も含めて確かめます。',
      }),
      S('途中で止まる traceroute', 'base-icmp:6', trStop, {
        need: 'traceroute の結果に * が並ぶと、そこで止まっていると判断しがちですが、そうでない場合もあります。',
        what: '* は、その TTL のパケットに応答がなかったことを示します。そのルータが ICMP を返さない設定・レート制限のこともあれば、本当にその先に届いていないこともあります。',
        result: 'ある段から最後まで * が続くなら、その前の段の先で止まっている可能性が高いです。途中の段だけ * でその先が応答するなら、その段は転送しています。traceroute は戻りの経路を表示しないことにも注意します。',
        check: '最後に応答した段のルータで、宛先への経路（' + code('show ip route 10.0.0.80') + '）を見ます。',
      }),
      S('使用例: 拠点の PC から本社のサーバへ', 'base-icmp:7', icmpEx, {
        need: '拠点の PC（192.168.10.25）から本社のサーバ 10.0.0.80 への経路を確かめる場面です。',
        what: 'PC で ' + code('tracert 10.0.0.80') + ' を実行します。',
        result: '1 段目 L3SW（192.168.10.1）、2 段目 R1、3 段目 HQ-R1、4 段目 サーバと全段が応答すれば、宛先まで届いています。3 段目以降が * で続くなら、R1 から先（WAN か本社側）を調べます。',
        check: '各段のアドレスを構成図と照合し、どの機器かを確かめます。',
      }),
    ],
    cmds: [
      ['ping 10.0.0.80 [source Vlan10]', '到達性（送信元を指定して戻りも確かめる）'],
      ['traceroute 10.0.0.80 / tracert 10.0.0.80', '途中の段ごとの応答（Cisco は UDP、Windows は ICMP）'],
      ['show ip traffic', 'ICMP の送受信の数'],
    ],
    pitfalls: [
      '途中の段が * なのを、そこで止まっていると判断する。',
      'ルータから送信元を指定せずに ping し、端末の VLAN からの戻りの経路を確かめていない。',
      'ICMP を FW で一律に破棄し、断片化が必要（Type 3 Code 4）も止めて大きいパケットだけ届かなくなる。',
    ],
  };

  // ================================================================ design-param
  // 1. パラメータシートとは
  const prmWhat = (() => {
    let s = '';
    const B = [['基本設計書', '方式・構成図'], ['パラメータシート', '機器ごとの値'], ['コンフィグ', 'コマンドの行'], ['機器', 'running-config']];
    const X = [20, 200, 380, 560], W = 140;
    B.forEach(([a, b], i) => { s += box(X[i], 30, W, 56, [a, b], { c: i === 1 ? 'b' : 'k', bold: false }); });
    for (let i = 0; i < 3; i++) s += arrow(X[i] + W + 2, 58, X[i + 1] - 2, 58, { c: 'k' });
    const E = ['拠点のユーザ VLAN は 10、', '音声 VLAN は 20 とする', 'SW-OSK-01 Gi1/0/5', 'VLAN 10 / voice 20', 'switchport access vlan 10', 'switchport voice vlan 20', 'show interfaces', 'Gi1/0/5 switchport'];
    for (let i = 0; i < 4; i++) s += t(X[i] + W / 2, 112, [E[i * 2], E[i * 2 + 1]], { size: 11, anchor: 'middle', fill: C.sub, mono: i >= 2 });
    s += t(270, 152, '発注者の承認', { size: 11.5, anchor: 'middle', fill: C.blue, bold: true });
    s += line(630, 170, 630, 190, { c: 'g', dash: true }) + line(630, 190, 270, 190, { c: 'g', dash: true }) + arrow(270, 190, 270, 172, { c: 'g', dash: true });
    s += t(450, 206, '投入後に、機器の値をシートと照合する（設定照合）', { size: 11.5, anchor: 'middle', fill: C.green });
    s += t(20, 246, ['パラメータシートは、基本設計書で決めた方式に基づいて、機器ごとに設定する値を一覧にした詳細設計の成果物。', '国際的な規格はなく、書式は組織・案件ごとに違う（官公庁の調達仕様書では成果物として求められる）。'], { size: 11.5 });
    return svg(720, 282, s, '基本設計書から機器までの流れ');
  })();
  // 2. Lv1: シートの行と show の照合
  const prmRead = (() => {
    let s = '';
    s += t(20, 20, 'シート「IF」（SW-OSK-01）', { size: 12, bold: true });
    s += table(20, 30, [140, 150, 140, 150], [['ポート', 'モード', 'VLAN', 'voice VLAN'], ['Gi1/0/5', 'access', '10', '20']], { hl: (i, j) => i === 1 && j > 0 ? 'b' : null });
    [[310, 1], [450, 2], [600, 3]].forEach(([x, n]) => { s += num(x - 24, 43, n, 'b', 9); });
    const L2 = ['#SW-OSK-01#show interfaces Gi1/0/5 switchport', 'Name: Gi1/0/5', 'Administrative Mode: static access', 'Operational Mode: static access', 'Access Mode VLAN: 10 (OSK-USER)', 'Voice VLAN: 20 (OSK-VOICE)'];
    const Y = 110;
    s += term(20, Y, 520, L2);
    const A = termAt(20, Y);
    s += termNums(A, L2, [[[[2, 21, 34]], 1], [[[4, 18, 20]], 2], [[[5, 12, 14]], 3]], { x: 566 });
    s += t(20, Y + termH(6) + 20, ['（出力は抜粋）シートの列 ①〜③ と、show の出力の同じ番号の値が一致しているかを見る。', '一致しなければ、どちらが正しいかを決めずに、作業の依頼元・設計者に報告する。'], { size: 11.5 });
    return svg(720, Y + termH(6) + 52, s, 'シートの値と show の出力を照合する');
  })();
  // 3. Lv2: 行からコンフィグ
  const prmBuild = (() => {
    let s = '';
    s += t(20, 20, 'シート「IF」の 1 行', { size: 12, bold: true });
    s += table(20, 30, [150, 110, 100, 120, 200], [['ポート', 'モード', 'VLAN', 'voice VLAN', 'STP'], ['Gi1/0/1〜24', 'access', '10', '20', 'PortFast']], { hl: (i, j) => i === 1 ? 'b' : null });
    [[20, 1], [170, 2], [280, 3], [380, 4], [500, 5]].forEach(([x, n], k) => { s += num([150, 110, 100, 120, 200].slice(0, k + 1).reduce((a, b) => a + b, 20) - 14, 43, n, 'b', 9); });
    const L2 = ['interface range GigabitEthernet1/0/1 - 24', ' switchport mode access', ' switchport access vlan 10', ' switchport voice vlan 20', ' spanning-tree portfast'];
    const Y = 110;
    s += term(20, Y, 520, L2);
    const A = termAt(20, Y);
    s += termNums(A, L2, [[[[0, 16, 41]], 1], [[[1, 17, 23]], 2], [[[2, 24, 26]], 3], [[[3, 23, 25]], 4], [[[4, 15, 23]], 5]], { x: 566 });
    s += t(20, Y + termH(5) + 20, ['列ごとに、対応するコマンドの行が決まっている。空欄の列があれば、その行は書けない（基本設計の方針から値を埋める）。'], { size: 11.5 });
    return svg(720, Y + termH(5) + 36, s, 'シートの行からコンフィグの行を作る');
  })();
  // 4. Lv3: 機器ごとの列と共通テンプレート
  const prmTpl = (() => {
    let s = '';
    s += t(20, 20, '機器ごとの値（拠点ごとに違う）', { size: 12, bold: true, fill: C.blue });
    s += table(20, 30, [170, 170, 170, 170], [['項目', 'SW-OSK-01', 'SW-NGY-01', 'SW-FUK-01'], ['管理 IP（Vlan99）', '10.50.0.11/24', '10.51.0.11/24', '10.52.0.11/24'], ['デフォルトゲートウェイ', '10.50.0.1', '10.51.0.1', '10.52.0.1']], { hl: (i, j) => i > 0 && j > 0 ? 'b' : null, mono: [1, 2, 3] });
    s += t(20, 136, '共通テンプレート（全拠点で同じ）', { size: 12, bold: true });
    s += box(20, 146, 680, 92, ['VLAN 10 USER / 20 VOICE / 99 MGMT（名前は 拠点コード-用途）', 'Gi1/0/1〜24: access VLAN 10、voice VLAN 20、PortFast', 'Gi1/0/48: trunk、許可 VLAN 10,20,99', 'NTP・SNMP・syslog のサーバ、管理アクセスの ACL'], { c: 'k', align: 'left' });
    s += t(20, 270, ['項目を決める段階で、どの値を機器ごとの列にし、どの値をテンプレートにするかを分ける。', '拠点が増えても、列を 1 つ足すだけで済む。採番の規則（10.拠点番号.0.11）も書いておく。'], { size: 11.5 });
    return svg(720, 304, s, '機器ごとの列と共通テンプレートの分け方');
  })();
  // 5. レビュー: 対になる値の食い違い
  const prmReview = (() => {
    let s = '';
    s += dev(150, 50, 'l3', 'DS1') + dev(550, 50, 'switch', 'SW-OSK-01');
    s += wire(182, 50, 518, 50);
    s += t(196, 42, 'Gi1/0/12', { size: 11, mono: true }) + t(504, 42, 'Gi1/0/48', { size: 11, mono: true, anchor: 'end' });
    s += table(20, 100, [160, 170, 170, 180], [['項目', 'DS1 のシート', 'SW-OSK-01 のシート', '照合'], ['ポート', 'Gi1/0/12', 'Gi1/0/48', '対向と一致'], ['モード', 'trunk', 'trunk', '一致'], ['許可 VLAN', '10,20', '10,20,99', '不一致（99）'], ['ネイティブ VLAN', '999', '999', '一致']], { hl: (i, j) => i === 3 && j > 0 ? 'r' : (j === 3 && i > 0 ? 'g' : null) });
    s += t(20, 254, ['!DS1 側で VLAN 99 が漏れている → SW-OSK-01 の管理 IP（Vlan99）に本社から届かない。', '片方のシートだけ見ると、どちらも単独では正しく見える。リンクの両端のシートを並べて比べる。'], { size: 11.5 });
    return svg(720, 290, s, 'リンクの両端のシートで値が食い違う例');
  })();
  // 6. 使用例
  const prmEx = (() => {
    let s = '';
    s += dev(110, 50, 'l3', 'DS1') + dev(360, 50, 'switch', 'SW-OSK-01', { sub: '10.50.0.11' }) + dev(540, 50, 'phone', '電話', { sub: 'VLAN 20' }) + dev(660, 50, 'pc', 'PC', { sub: 'VLAN 10' });
    s += wire(142, 50, 328, 50) + wire(392, 50, 514, 50) + wire(566, 50, 636, 50);
    s += t(150, 42, 'Gi1/0/12', { size: 11, mono: true }) + t(320, 42, 'Gi1/0/48', { size: 11, mono: true, anchor: 'end' }) + t(400, 42, 'Gi1/0/5', { size: 11, mono: true });
    s += table(20, 130, [90, 200, 390], [['シート', '項目', '値'], ['管理', 'ホスト名', 'SW-OSK-01'], ['管理', '管理 IP / マスク', '10.50.0.11 / 255.255.255.0（Vlan99）'], ['VLAN', 'VLAN ID / 名前', '10 / OSK-USER、20 / OSK-VOICE、99 / OSK-MGMT'], ['IF', 'Gi1/0/1〜24', 'access、VLAN 10、voice VLAN 20、PortFast'], ['IF', 'Gi1/0/48', 'trunk、許可 VLAN 10,20,99、接続先 DS1 Gi1/0/12']]);
    s += t(20, 130 + 26 * 6 + 22, 'Lv1 は表を読んで照合、Lv2 は空欄を埋めてコンフィグを作る、Lv3 は項目と規則を決めてレビューする。', { size: 11.5 });
    return svg(720, 130 + 26 * 6 + 36, s, '使用例: 拠点スイッチ SW-OSK-01 のシート');
  })();
  L['design-param'] = {
    lead: 'パラメータシートは、基本設計書で決めた方式に基づいて、機器ごとに設定する値（ホスト名、IF のアドレス、VLAN、経路、冗長化の優先度など）を一覧にした詳細設計の成果物です。国際的な規格はなく、書式は組織・案件ごとに違います。'
      + '<ul class="lead-pts"><li>設定する人とレビューする人が、コンフィグでなく項目と値の表で同じものを見られます。</li><li>表とコンフィグが一致している保証はないので、投入後に show と照合します。</li><li>同じ役割の機器は、違う値だけを列にし、残りを共通のテンプレートにします。</li><li>リンクの両端など、対になる値は両方のシートを並べて確かめます。</li></ul>',
    secs: [
      S('パラメータシートとは', 'design-param:1', prmWhat, {
        need: '設定値が設計書のどこにも表になっていないと、作業者がコンフィグを手で書き、拠点ごとに値が揃わなくなります（VLAN 名、許可 VLAN の漏れ）。障害対応で「本来の値」を確かめる資料もありません。',
        what: 'パラメータシートは、基本設計書の方式から機器ごとの値を決めて表にしたものです。官公庁の調達仕様書では、基本設計書に基づいてパラメータ設計を行い、パラメータシートとして発注者の承認を得ることが求められています（人事院の調達仕様書 4.1.3）。',
        result: '構築ではシートからコンフィグを作り、試験ではシートと機器の値を照合します。運用中に設定を変えたら、シートも更新します。',
        check: '案件の成果物の一覧で、パラメータシートと、構成図・IP アドレス台帳など並んで納める資料を確かめます。',
      }),
      S('シートの値と show の照合（Lv1）', 'design-param:2', prmRead, {
        need: '作業の後や障害対応で、機器の設定が設計どおりかを確かめる必要があります。',
        what: 'シートで機器名・シート・ポートの行を引き、列（モード・VLAN・voice VLAN）の値を、機器の show の出力の同じ項目と比べます。',
        result: 'SW-OSK-01 の ' + code('show interfaces Gi1/0/5 switchport') + ' で、Administrative Mode が static access、Access Mode VLAN が 10、Voice VLAN が 20 なら、シートと一致しています。',
        check: '書式が組織ごとに違うので、読む前にシートの列の見出しと、どの show の項目に当たるかを確かめます。',
      }),
      S('シートの行からコンフィグを作る（Lv2）', 'design-param:3', prmBuild, {
        need: 'コンフィグを毎回手で考えて書くと、拠点ごとに書き方と値が揺れます。',
        what: 'シートの 1 行（ポートの範囲・モード・VLAN・voice VLAN・PortFast）を、列ごとに決まったコマンドの行に置き換えます。空欄の値は、基本設計の方針（VLAN の番号の付け方、アドレスの割り当て）から埋めます。',
        result: '同じシートからは同じコンフィグができます。レビューする人は、コンフィグでなくシートの値を見れば済みます。',
        check: '投入後に ' + code('show running-config interface Gi1/0/1') + ' と ' + code('show interfaces status') + ' で、シートの行と照合します。',
      }),
      S('機器ごとの列と共通テンプレート（Lv3）', 'design-param:4', prmTpl, {
        need: '拠点が数十あると、全拠点の全項目を機器ごとに書いた表は大きくなり、共通の値の変更も全列の修正になります。',
        what: '拠点ごとに違う値（ホスト名・管理 IP・ゲートウェイ）だけを機器ごとの列にし、全拠点で同じ値（VLAN、ポートの設定、NTP・SNMP・syslog のサーバ）は共通のテンプレートにまとめます。採番と命名の規則も書きます。',
        result: '拠点を足すときは列を 1 つ足すだけで済み、共通の値の変更はテンプレートの 1 か所で済みます。',
        check: '新しい拠点の値が、書いた規則（10.拠点番号.0.11 など）から一意に決まるかを確かめます。',
      }),
      S('レビュー: 対になる値の食い違い（Lv3）', 'design-param:5', prmReview, {
        need: '片方の機器のシートだけを見ると、どちらも単独では正しく見えるため、対向と合わない値が残ります。',
        what: 'リンクの両端の機器のシートを並べ、対になる値（ポート、モード、許可 VLAN、ネイティブ VLAN）を同じ行で比べます。ほかに OSPF のエリア・タイマ、FHRP のグループ番号と仮想 IP、RADIUS の共有鍵も対になる値です。',
        result: 'この例では DS1 側の許可 VLAN に 99 がなく、投入すると SW-OSK-01 の管理 IP（Vlan99）に本社から届きません。投入前のレビューで見つけられます。',
        check: '投入後は両端で ' + code('show interfaces trunk') + ' の「Vlans allowed and active in management domain」を見ます。',
      }),
      S('使用例: 拠点スイッチのシート', 'design-param:6', prmEx, {
        need: '拠点スイッチ SW-OSK-01 の設定を、シート「管理」「VLAN」「IF」で管理している場面です。',
        what: 'Lv1 は表から「Gi1/0/5 は VLAN 10」を読み取り show と照合します。Lv2 は空欄を埋めてコンフィグを作ります。Lv3 は拠点が増えても破綻しない項目と規則を決め、他人のシートをレビューします。',
        result: 'シートと機器の値がそろっていれば、障害対応で「本来の値」をシートから確かめられます。',
        check: 'シートの値と ' + code('show running-config') + '・' + code('show vlan brief') + '・' + code('show interfaces trunk') + '・' + code('show ip interface brief') + ' を項目ごとに照合します。',
      }),
    ],
    cmds: [
      ['show interfaces Gi1/0/5 switchport', 'ポートのモード・VLAN・voice VLAN をシートと照合'],
      ['show interfaces trunk', 'トランクの許可 VLAN を対向のシートと照合'],
      ['show vlan brief', 'VLAN ID と名前をシートと照合'],
      ['show ip interface brief', 'IF のアドレスをシートと照合'],
    ],
    pitfalls: [
      'シートを更新せずにコンフィグだけ変え、シートと実機が食い違う。',
      '片側の機器のシートだけを見て、対向と合わない値（許可 VLAN、OSPF のタイマ）を入れる。',
      '表の 1 つの列に複数の意味（VLAN 番号と用途）を混ぜ、読み違える。',
    ],
  };

  NW.addLearn(L);

  // ================================================================ svc-wlan（一次切り分けの段）
  const wlanTs = (() => {
    let s = '';
    const B = [['アソシエーション', 'AP に参加'], ['L2 認証', '802.1X / PSK'], ['IP の学習', 'DHCP'], ['Run', '通信できる']];
    const X = [20, 200, 380, 560], W = 140;
    B.forEach(([a, b], i) => { s += box(X[i], 20, W, 50, [a, b], { c: i === 3 ? 'g' : 'k' }); });
    for (let i = 0; i < 3; i++) s += arrow(X[i] + W + 2, 45, X[i + 1] - 2, 45, { c: 'k' });
    s += table(20, 96, [130, 220, 150, 180], [['段', 'WLC のデバッグの状態', 'summary の State', '止まると疑う箇所'], ['アソシエーション', 'S_CO_ASSOCIATING', '—', '電波・SSID・AP'], ['L2 認証', 'S_CO_L2_AUTH_IN_PROGRESS', 'Authenticating', 'パスフレーズ・RADIUS'], ['IP の学習', 'S_CO_IP_LEARN_IN_PROGRESS', 'IP Learn', 'DHCP・VLAN'], ['Run', 'S_CO_RUN', 'Run', '（先の経路・サーバ）']], { size: 11.5, mono: [1, 2], hl: (i, j) => i === 4 && j > 0 && j < 3 ? 'g' : null });
    const Y = 96 + 26 * 5 + 24;
    s += term(20, Y, 520, ['#WLC1#show wireless client summary | exclude Run']);
    s += t(20, Y + termH(1) + 20, ['Run でない端末だけを出し、Authenticating・IP Learn で止まったままの端末を探す（何回か取って比べる）。', '端末の ipconfig で 169.254.x.x なら、IP の学習（DHCP）で止まっている。'], { size: 11.5 });
    return svg(720, Y + termH(1) + 54, s, '端末が通信できるまでの段と、止まった段で疑う箇所');
  })();
  NW.addSecAfter('svc-wlan', 'WLC とローミング', { h: '無線の一次切り分け', fig: wlanTs, memo: 'svc-wlan:6', body: {
    need: '「無線につながらない」という申告だけでは、電波・認証・DHCP のどこを調べるかが決まりません。',
    what: '端末は アソシエーション → L2 認証（802.1X / パスフレーズ）→ IP の学習（DHCP）→ Run の順に進みます。WLC で端末の MAC を引き、どの段で止まっているかを見ます（Catalyst 9800 のデバッグでは S_CO_ASSOCIATING → S_CO_L2_AUTH_IN_PROGRESS → S_CO_IP_LEARN_IN_PROGRESS → S_CO_RUN）。',
    result: 'アソシエーションまで行かなければ電波・SSID、Authenticating で止まればパスフレーズ・RADIUS、IP Learn で止まれば DHCP・VLAN を調べます。Run なら無線の接続は済んでいて、先の経路やサーバを調べます。',
    check: '利用者に SSID・場所（どの AP の近く）・時刻を聞き、WLC で ' + code('show wireless client summary | exclude Run') + ' と ' + code('show wireless client mac-address &lt;MAC&gt; detail') + ' を見ます。端末では ' + code('ipconfig') + ' のアドレスを見ます。',
  } });

  // ================================================================ ops-lifecycle（転送と版の確認）
  const lcXfer = (() => {
    let s = '';
    s += t(20, 20, 'TFTP（UDP 69、ログイン・暗号化なし）　サーバ 10.9.0.50', { size: 12, bold: true });
    s += seq([['SW1', 140], ['TFTP サーバ', 560]], [['SW1', 'TFTP サーバ', 'RRQ（読み出し要求、宛先 UDP 69、ファイル名）', 'b'], ['TFTP サーバ', 'SW1', 'DATA ブロック 1（512 バイト）', 'k'], ['SW1', 'TFTP サーバ', 'ACK 1', 'k'], ['TFTP サーバ', 'SW1', 'DATA ブロック n（512 バイト未満 = 最後）', 'g'], ['SW1', 'TFTP サーバ', 'ACK n', 'k']], { y: 30, gap: 34 });
    const Y = 30 + 40 + 34 * 5 + 10;
    s += term(20, Y, 680, ['#SW1#copy tftp://10.9.0.50/cat9k_iosxe.17.12.04.SPA.bin flash:']);
    const Y2 = Y + termH(1) + 34;
    s += t(20, Y2, 'SCP（SSH の上、TCP 22）', { size: 12, bold: true });
    s += dev(140, Y2 + 50, 'switch', 'SW1') + dev(560, Y2 + 50, 'server', 'SCP サーバ');
    s += wire(172, Y2 + 50, 538, Y2 + 50);
    s += side(538, Y2 + 50, 172, Y2 + 50, { off: 22, c: 'g', trim: [4, 4] }) + t(355, Y2 + 20, 'ユーザ名・パスワードで認証し、暗号化して転送', { size: 11.5, anchor: 'middle', fill: C.green });
    s += t(20, Y2 + 110, ['TFTP はブロックごとに ACK を待つ。ログインの仕組みがなく、経路上で中身が読める（RFC 1350）。', 'SCP は SSH で認証と暗号化をする。管理網の外を通るときや、認証を求める運用では SCP を使う。'], { size: 11.5 });
    return svg(720, Y2 + 146, s, 'OS イメージを機器に転送する（TFTP と SCP）');
  })();
  const lcVer = (() => {
    let s = '';
    const V = ['#SW1#show version', 'Cisco IOS XE Software, Version 17.12.04', 'System image file is "flash:packages.conf"', 'Switch Ports Model        SW Version  SW Image     Mode', '* 1    52    C9300-48P    17.12.04    CAT9K_IOSXE  INSTALL'];
    s += term(20, 10, 560, V);
    const A = termAt(20, 10);
    s += termNums(A, V, [[[[1, 31, 39]], 1], [[[2, 21, 41]], 2], [[[4, 51, 58]], 3]], { x: 600 });
    const Y = 10 + termH(5) + 24;
    const I = ['#SW1#show install summary', '[ Chassis 1 ] Installed Package(s) Information:', 'State (St): I - Inactive, U - Activated & Uncommitted,', '            C - Activated & Committed, D - Deactivated & Uncommitted', 'Type  St   Filename/Version', 'IMG   C    17.12.4.0.xxxx', 'Auto abort timer: inactive'];
    s += term(20, Y, 560, I);
    const B = termAt(20, Y);
    s += termNums(B, I, [[[[5, 6, 7], [5, 11, 25]], 4]], { x: 600 });
    const Y2 = Y + termH(7) + 22;
    s += t(20, Y2, ['① 今動いている版　② 起動するファイル（packages.conf = Install mode）　③ 起動方式（INSTALL / BUNDLE）', '④ 版（Filename/Version）とその状態（St）: C = 有効で確定（commit 済み）、U = 有効だが未確定', '（出力は抜粋。show install summary は Catalyst 9400 の例の形、ビルド番号は省略）'], { size: 11.5 });
    return svg(720, Y2 + 52, s, '今の版と、版の確定の状態を読む');
  })();
  NW.addSecAfter('ops-lifecycle', 'OS 更新', { h: 'OS イメージの転送（TFTP と SCP）', fig: lcXfer, memo: 'ops-lifecycle:5', body: {
    need: 'OS を更新するには、新しい OS イメージを機器のフラッシュに置く必要があります。',
    what: 'TFTP は UDP の上の簡単なファイル転送で、サーバは 69 番で要求を受け、512 バイトのブロックごとに ACK を待ちます。512 バイト未満のブロックが最後です。ログインやアクセス制御の仕組みはありません（RFC 1350）。SCP は SSH の上で転送するので、認証と暗号化があります。',
    result: '機器の ' + code('copy tftp://10.9.0.50/&lt;ファイル名&gt; flash:') + ' で、サーバの OS イメージがフラッシュにコピーされます（Cisco のアップグレード手順）。',
    check: '転送後に ' + code('dir flash:') + ' でファイルとサイズを、' + code('verify /md5 flash:&lt;ファイル名&gt;') + ' でハッシュ値を見ます（OS 更新の節）。',
  } });
  NW.addSecAfter('ops-lifecycle', 'OS イメージの転送（TFTP と SCP）', { h: '今の版と次に起動する版', fig: lcVer, memo: 'ops-lifecycle:6', body: {
    need: '更新の前後や障害対応で、機器が今どの版で動いているか、更新が確定しているかを確かめる必要があります。',
    what: code('show version') + ' の 1 行目に今の版、System image file is に起動するファイル、表の Mode に起動方式（INSTALL / BUNDLE）が出ます。Install mode の機器では ' + code('show install summary') + ' の St 列で版の状態（I 無効、U 有効だが未確定、C 有効で確定、D 無効化され未確定）を読みます。',
    result: '新しい版が U のままなら、' + code('install commit') + ' をしていません。' + code('install rollback to committed') + ' で最後に確定した版へ戻せます（Cisco Catalyst 9400 のリリースノート）。',
    check: '更新後に ' + code('show version') + ' の版と Mode、' + code('show install summary') + ' で新しい版が C になっていることを見ます。',
  } });
})();
