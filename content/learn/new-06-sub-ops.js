// スキルツリーのサブ「自動化・容量」の空の節を埋める新しいスキルの教材（Issue #135）: NETCONF / RESTCONF、EEM、生成 AI。
// 中身は docs/research/ops/ops-api.md・ops-eem.md・ops-genai.md。
// 図は「図にする動作」の 1 項目に 1 枚で、節に memo: '<スキルID>:<番号>' を書く（tools/memo_figs.js）。
(function () {
  const { svg, t, box, line, wire, arrow, side, dev, seq, table, term, termH, termAt, termNums, termMark, panels, zone, ng, ok, pkt, C } = NW.K;
  const S = (h, memo, fig, body, o = {}) => Object.assign({ h, memo, fig, body: NW.body4(body, h) }, o);
  const code = s => `<code>${s}</code>`;
  const L = {};

  // ================================================================ ops-api
  const JSON_IF = ['{', '  "ietf-interfaces:interfaces": {', '    "interface": [', '      { "name": "GigabitEthernet1/0/1",', '        "enabled": true },', '      { "name": "GigabitEthernet1/0/2",', '        "enabled": false }', '    ]', '  }', '}'];
  const apiWhat = (() => {
    const P = panels(2, { dir: 'v', h: 150, heads: ['① CLI: show の出力は文字列。スクリプトは文字の位置や空白で切り出す', '② API: 決まった構造のデータ（JSON）。スクリプトはキーで値を取り出す'], tones: ['r', 'g'], arrow: false });
    let s = P.s;
    const V = ['#CORE1#show interfaces status', 'Port      Name        Status       Vlan', 'Gi1/0/1   To ACC-1F   connected    trunk', 'Gi1/0/2   To ACC-2F   disabled     trunk'];
    s += term(40, P.ys[0] + 44, 340, V);
    s += t(410, P.ys[0] + 66, ['Status の列を「行の 23 文字目から」', 'のように切り出す。', '!OS の版で列の幅や並びが変わると、', '!スクリプトが動かなくなる。'], { size: 12 });
    const J = ['{ "interface": [', '  { "name": "GigabitEthernet1/0/1", "enabled": true },', '  { "name": "GigabitEthernet1/0/2", "enabled": false } ] }'];
    s += term(40, P.ys[1] + 44, 450, J, { size: 11 });
    s += t(510, P.ys[1] + 66, ['キー（name・enabled）で', '値を取り出す。データの構造は', 'YANG のモデルで決まる。'], { size: 12 });
    return svg(720, P.ys[1] + P.h + 8, s, 'API とは（CLI との違い）');
  })();
  const apiYang = (() => {
    let s = '';
    const T = [[20, 14, 'container interfaces', 'module ietf-interfaces の中'], [44, 74, 'list interface', 'key: name（IF ごとに 1 つ）'], [68, 134, 'leaf name', '値: 文字列'], [68, 194, 'leaf enabled', '値: true / false']];
    T.forEach(([x, y, n, sub], i) => {
      s += box(x, y, 220, 44, [`${'①②③④'[i]} ${n}`, sub], { c: i === 1 ? 'b' : 'k', size: 11.5, align: 'left' });
      if (i) { const [px, py] = T[i === 3 ? 1 : i - 1]; s += wire(px + 12, py + 44, px + 12, y + 22) + wire(px + 12, y + 22, x, y + 22); }
    });
    const A = termAt(330, 10, 12);
    s += term(330, 10, 310, JSON_IF);
    s += termNums(A, JSON_IF, [[[[1, 4, 29]], 1], [[[2, 5, 16]], 2, 'b'], [[[3, 8, 14]], 3], [[[4, 8, 17]], 4]], { x: 660 });
    s += t(20, 268, ['YANG は構造（モデル）、JSON はそのデータを送るときの書き方。list の要素は JSON では配列 [ ] に並ぶ。', 'leaf には設定（config true）と状態（config false、例: 受信したパケットの数）がある（RFC 7950）。'], { size: 12 });
    return svg(720, 306, s, 'YANG のモデルとデータ');
  })();
  const apiNetconf = (() => {
    let s = seq([['自動化サーバ', 140], ['CORE1', 580]], [
      ['自動化サーバ', 'CORE1', 'SSH で接続（TCP 830、サブシステム netconf）', 'k'],
      ['CORE1', '自動化サーバ', '<hello>（capability: 対応する機能とモデル）', 'k'],
      ['自動化サーバ', 'CORE1', '<hello>（capability）', 'k'],
      ['自動化サーバ', 'CORE1', '<rpc message-id="101"> <get-config>', 'b'],
      ['CORE1', '自動化サーバ', '<rpc-reply message-id="101">（設定のデータ）', 'b'],
      ['自動化サーバ', 'CORE1', '<rpc message-id="102"> <edit-config>', 'b'],
      ['CORE1', '自動化サーバ', '<rpc-reply message-id="102"> <ok/>', 'g'],
    ], { y: 10, gap: 36 });
    s += t(20, 330, ['同じ message-id の rpc-reply が返る。失敗すると <ok/> の代わりに <rpc-error> が返る（RFC 6241 4 章）。', '要求は送った順に処理される。'], { size: 12 });
    return svg(720, 370, s, 'NETCONF の流れ');
  })();
  const apiCand = (() => {
    const P = panels(2, { dir: 'v', h: 150, heads: ['① edit-config で candidate に書く: running（動いている設定）はまだ変わらない', '② commit: candidate の内容が running に反映される'], tones: ['b', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 56;
      s += box(40, y, 130, 52, ['自動化サーバ'], { c: 'k', size: 12, bold: true });
      s += box(300, y, 170, 52, ['candidate', 'description To ACC-1F-NEW'], { c: 'b', size: 12 });
      s += box(530, y, 170, 52, ['running', i ? 'description To ACC-1F-NEW' : 'description To ACC-1F'], { c: i ? 'g' : 'k', size: 12 });
      s += i ? arrow(170, y + 26, 296, y + 26, { c: 'k' }) + t(233, y + 16, 'commit', { size: 11.5, anchor: 'middle', bold: true }) + arrow(470, y + 26, 526, y + 26, { c: 'g' })
        : arrow(170, y + 26, 296, y + 26, { c: 'b' }) + t(233, y + 16, 'edit-config', { size: 11.5, anchor: 'middle', fill: C.blue, bold: true });
    });
    s += t(20, P.ys[1] + P.h + 26, ['commit の前なら discard-changes で candidate を running に戻せる（RFC 6241 8.3 節）。candidate は capability で', '対応を示した機器だけにある。running に直接書く機器もある。'], { size: 12 });
    return svg(720, P.ys[1] + P.h + 64, s, 'candidate と running');
  })();
  const apiRest = (() => {
    let s = t(20, 18, 'URL の組み立て（IF の一覧を取る）', { size: 12, bold: true });
    s += pkt(20, 28, [['https://10.0.99.1', 150, 'k', '機器（HTTPS、443）'], ['/restconf', 100, 'k', 'ルート'], ['/data', 80, 'b', 'データ'], ['/ietf-interfaces:interfaces', 240, 'b', 'モジュール名:コンテナ名']], { size: 12 });
    s += t(20, 112, 'HTTP のメソッドと NETCONF の操作（RFC 8040 4 章）', { size: 12, bold: true });
    const M = [['GET', 'get・get-config（読む）'], ['POST', 'edit-config（create、作る）'], ['PUT', 'edit-config（作る、または置き換える）'], ['PATCH', 'edit-config（merge、一部を変える）'], ['DELETE', 'edit-config（delete、消す）']];
    M.forEach(([m, op], i) => {
      const y = 126 + i * 40;
      s += box(40, y, 100, 28, m, { c: i ? 'k' : 'b', size: 12, bold: true }) + arrow(140, y + 14, 236, y + 14, { c: 'k' }) + box(240, y, 280, 28, op, { c: 'k', size: 12 });
    });
    s += t(20, 346, ['応答のステータスコード: 200 OK・204 No Content（成功）、401（認証の失敗）、404（モデルやパスがない）、', '409（ロックされている）。データは application/yang-data+json か +xml。'], { size: 12 });
    return svg(720, 384, s, 'RESTCONF');
  })();
  const apiJson = (() => {
    let s = '';
    const A = termAt(20, 10, 12);
    s += term(20, 10, 300, JSON_IF);
    s += termMark(A, JSON_IF[1], 1, 4, 29, '① オブジェクト { }: キーと値の組', { to: 360 });
    s += termMark(A, JSON_IF[2], 2, 5, 16, '② 配列 [ ]: IF の数だけ要素が並ぶ', { to: 360 });
    s += termMark(A, JSON_IF[5], 5, 16, 38, '③ 値: 文字列（" " で囲む）', { to: 360 });
    s += termMark(A, JSON_IF[6], 6, 19, 24, '④ 値: 真偽値（true / false）', { to: 360 });
    const y0 = 220, P = ['for i in d["ietf-interfaces:interfaces"]["interface"]:', '    if not i["enabled"]:', '        print(i["name"])'];
    s += t(20, y0 - 6, 'スクリプトの例（Python）: enabled が false の IF を一覧にする', { size: 12, bold: true });
    s += term(20, y0, 460, P, { size: 12 });
    s += arrow(480, y0 + 34, 530, y0 + 34, { c: 'g' }) + box(534, y0 + 18, 166, 32, 'GigabitEthernet1/0/2', { c: 'g', size: 12 });
    s += t(20, y0 + termH(3) + 26, ['② の配列を 1 つのオブジェクトとして扱うと、最初の IF しか見ない。配列は順に全部見る。'], { size: 12 });
    return svg(720, y0 + termH(3) + 44, s, 'JSON の読み方');
  })();
  const apiEx = (() => {
    let s = zone(20, 10, 680, 120, '管理セグメント 10.0.99.0/24', 'k');
    s += dev(110, 74, 'server', '自動化サーバ', { sub: '10.0.99.30' }) + dev(600, 74, 'l3', 'CORE1', { sub: '10.0.99.1（IOS XE）' }) + wire(128, 74, 568, 74);
    s += side(128, 74, 568, 74, { c: 'b', off: -14, trim: [6, 6] }) + t(348, 50, 'GET /restconf/data/ietf-interfaces:interfaces', { size: 11.5, fill: C.blue, anchor: 'middle' });
    s += side(568, 74, 128, 74, { c: 'g', off: -14, trim: [6, 6] }) + t(348, 106, '200 OK（JSON: IF の一覧）', { size: 11.5, fill: C.green, anchor: 'middle' });
    const V = ['username netops privilege 15 secret <パスワード>', 'ip http secure-server', 'restconf', 'netconf-yang'];
    s += t(20, 160, 'CORE1 の設定', { size: 12, bold: true });
    s += term(20, 168, 400, V);
    s += t(440, 190, ['ip http secure-server がないと', 'RESTCONF に接続できない。', '権限 15 のないユーザは 401。', 'FW・ACL で 443 と 830 を', '管理セグメントからだけ許可する。'], { size: 12 });
    return svg(720, 290, s, '使用例: 自動化サーバから CORE1 の IF の一覧を取る');
  })();

  L['ops-api'] = {
    lead: 'NETCONF と RESTCONF は、機器の設定と状態を CLI の文字列ではなく、決まった構造のデータとして読み書きするプロトコルです。データの構造は YANG のモデルで決まります。'
      + '<ul class="lead-pts"><li>NETCONF: XML の RPC を SSH（TCP 830）で送る（RFC 6241・6242）。</li><li>RESTCONF: HTTP のメソッドで YANG のデータを扱う。TLS が必須（RFC 8040）。</li><li>JSON は、そのデータを送るときの書き方の 1 つです。</li><li>機器が対応する YANG のモデルは、機種と OS の版で違います。</li></ul>',
    secs: [
      S('API とは（CLI との違い）', 'ops-api:1', apiWhat, {
        need: 'show の出力を文字列で解析するスクリプトは、OS の版で出力の形が変わると動かなくなります。',
        what: 'NETCONF・RESTCONF は、同じ IF の情報を、キーと値の決まった構造のデータで返します。データの構造は YANG のモデルで決まります（RFC 6241・8040・7950）。',
        result: 'スクリプトは文字の位置ではなく、name や enabled のキーで値を取り出せます。',
        check: 'RESTCONF の GET の応答に、期待したキーがあるかを見ます。',
      }),
      S('YANG のモデルとデータ', 'ops-api:2', apiYang, {
        need: 'どの URL・どのキーでデータを取ればよいかは、YANG のモデルを読まないと分かりません。',
        what: 'YANG では module の中に container（まとまり）、list（key で区別する複数の要素）、leaf（1 つの値）を定義します。config true は設定、config false は状態のデータです（RFC 7950）。',
        result: 'JSON では container がオブジェクト、list が配列、leaf がキーと値になります。',
        check: '機器が対応するモデルは、NETCONF の hello の capability で確かめます。',
      }),
      S('NETCONF の流れ', 'ops-api:3', apiNetconf, {
        need: '台数の多い設定変更を CLI のコピー＆ペーストで行うと、途中で止まった機器の状態が分かりません。',
        what: 'NETCONF は SSH の上で動きます（TCP 830）。接続すると両側が hello で capability を交換し、その後 rpc を送ると同じ message-id の rpc-reply が返ります（RFC 6241・6242）。',
        result: '各操作の成功（ok）と失敗（rpc-error）がデータで返るので、スクリプトで判定できます。',
        check: '自動化サーバから NETCONF で接続し、hello が返るかを見ます。',
      }),
      S('candidate と running', 'ops-api:4', apiCand, {
        need: '設定を 1 行ずつ running に入れると、途中までの変更で通信が止まることがあります。',
        what: 'candidate のデータストアがある機器では、edit-config で candidate に書き、commit で running に反映します。commit の前なら discard-changes で取り消せます（RFC 6241 8.3 節）。',
        result: '変更をまとめて反映できます。candidate がない機器では running に直接書きます。',
        check: 'hello の capability に candidate があるかを見ます。',
      }),
      S('RESTCONF', 'ops-api:5', apiRest, {
        need: 'HTTP のツールやライブラリから機器のデータを扱いたい場面があります。',
        what: 'RESTCONF は HTTPS で動き、URL でデータの場所を、HTTP のメソッドで操作を指定します。メソッドは NETCONF の操作に対応します（RFC 8040）。',
        result: '{+restconf}/data/<モジュール名>:<コンテナ名> の URL に GET すると、そのデータが JSON か XML で返ります。',
        check: '応答のステータスコードを見ます（200・204 は成功、401 は認証、404 はモデルやパス）。',
      }),
      S('JSON の読み方', 'ops-api:6', apiJson, {
        need: '応答の JSON の構造を読み違えると、スクリプトが一部の IF しか見ません。',
        what: 'JSON はオブジェクト（{ } の中にキーと値）、配列（[ ] の中に要素の並び）、値（文字列・数値・真偽値）で書きます。',
        result: 'interface の配列を順に見て、enabled が false の IF を一覧にできます。',
        check: '取り出した件数が、機器の IF の数と合うかを見ます。',
      }),
      S('使用例: 自動化サーバから CORE1 の IF の一覧を取る', 'ops-api:7', apiEx, {
        need: '管理セグメントの自動化サーバ 10.0.99.30 から、コアスイッチ CORE1 の IF の一覧を RESTCONF で取る構成です。',
        what: 'CORE1 に権限 15 のユーザ、' + code('ip http secure-server') + '、' + code('restconf') + ' を設定します。NETCONF も使うなら ' + code('netconf-yang') + ' を足します（Cisco DevNet の文書）。',
        result: 'GET で IF の一覧が JSON で返り、無効の IF をスクリプトで一覧にできます。',
        check: '応答のステータスコードと、' + code('show running-config | include netconf|restconf') + ' を見ます。',
      }),
    ],
    cmds: [
      ['restconf / netconf-yang', 'RESTCONF・NETCONF を有効にする（IOS XE）'],
      ['ip http secure-server', 'RESTCONF が使う HTTPS を有効にする'],
      ['show running-config | include netconf|restconf', '設定の確認'],
    ],
    pitfalls: [
      code('restconf') + ' だけを設定し、' + code('ip http secure-server') + ' がないので接続できない。',
      '権限 15 のないユーザで接続し、401 になる。',
      '機器が対応していない YANG モデルの URL を指定し、404 になる。',
      'JSON の配列を 1 つのオブジェクトとして扱い、最初の 1 つしか見ない。',
      'candidate に書いただけで commit せず、running に反映されていない。',
      '自動化サーバで機器の証明書の確認を無効にしたまま運用する。',
    ],
  };

  // ================================================================ ops-eem
  // 時刻の軸。marks = [[x, 時刻, 説明, 色], ...]
  const timeline = (y, marks) => {
    let s = arrow(40, y, 690, y, { c: 'k' });
    marks.forEach(([x, tm, d, c]) => { s += wire(x, y - 6, x, y + 6, { c: c || 'k', w: 2 }) + t(x, y - 12, tm, { size: 11.5, anchor: 'middle', bold: true, fill: c ? FC[c] : C.ink }) + t(x, y + 24, d, { size: 11.5, anchor: 'middle', fill: c ? FC[c] : C.ink }); });
    return s;
  };
  const FC = { b: C.blue, g: C.green, r: C.red, k: C.ink };
  const eemWhat = (() => {
    const P = panels(2, { dir: 'v', h: 150, heads: ['① EEM なし: 人が気付いてログインしたときには、状態が戻っている', '② EEM あり: イベントの直後に、機器の中で show の出力を保存する'], tones: ['r', 'g'], arrow: false });
    let s = P.s;
    s += timeline(P.ys[0] + 74, [[110, '02:10:00', ['回線が切れる', '（track 10 down）'], 'r'], [300, '02:10:20', ['回復する'], 'k'], [560, '08:30', ['担当者がログインして show', '→ 正常で手掛かりなし'], 'r']]);
    s += timeline(P.ys[1] + 74, [[110, '02:10:00', ['回線が切れる', '（track 10 down）'], 'r'], [250, '02:10:01', ['EEM が show を', 'フラッシュに保存'], 'g'], [400, '02:10:20', ['回復する'], 'k'], [580, '08:30', ['保存したファイルで', '当時の状態を読む'], 'g']]);
    return svg(720, P.ys[1] + P.h + 8, s, 'EEM とは');
  })();
  const eemEvents = (() => {
    let s = '';
    const E = [['syslog', 'event syslog pattern "…"'], ['トラッキング', 'event track 10 state down'], ['タイマ', 'event timer cron cron-entry "0 18 * * *"'], ['IF のカウンタ', 'event interface name … parameter …'], ['手動', 'event none（event manager run で実行）']];
    E.forEach(([n, ex], i) => {
      const y = 10 + i * 52;
      s += box(20, y, 410, 36, null, { c: 'k' }) + t(32, y + 23, n, { size: 12, bold: true, halo: false }) + t(132, y + 23, ex, { size: 10.5, mono: true, fill: C.sub, halo: false });
      s += wire(430, y + 18, 446, y + 18) + wire(446, y + 18, 446, 140);
    });
    s += arrow(446, 140, 474, 140, { c: 'k' });
    s += box(478, 116, 110, 48, ['applet', '（event は 1 つ）'], { c: 'b', size: 12, bold: true });
    s += arrow(588, 140, 610, 140, { c: 'k' });
    s += box(614, 80, 90, 120, ['action', 'cli command', 'syslog', 'mail'], { c: 'k', size: 11.5 });
    s += t(20, 290, ['1 つの applet に event は 1 つ、action は複数書ける（Cisco の文書 216091）。', '何度も起きるイベントには ratelimit を付け、同じ applet が同時に多く動かないようにする。'], { size: 12 });
    return svg(720, 328, s, 'イベントの種類');
  })();
  const eemOrder = (() => {
    const P = panels(2, { dir: 'v', h: 170, heads: ['① ラベルの桁がそろっていない: 文字列の順で 10 → 120 → 13 と実行される', '② 0010・0020・0030 のように桁をそろえる → 書いた順に実行される'], tones: ['r', 'g'] });
    let s = P.s;
    const A = [['10', 'cli command "enable"'], ['13', 'cli command "term len 0"'], ['120', 'cli command "show ip route | append …"']];
    const B = [['0010', 'cli command "enable"'], ['0020', 'cli command "term len 0"'], ['0030', 'cli command "show ip route | append …"']];
    [[A, [0, 2, 1]], [B, [0, 1, 2]]].forEach(([R, ord], i) => {
      const y0 = P.ys[i] + 44;
      s += t(40, y0 - 2, '設定に書いた順', { size: 11.5, bold: true, fill: C.sub }) + t(430, y0 - 2, '実行の順', { size: 11.5, bold: true, fill: C.sub });
      R.forEach(([lb, a], k) => { s += box(40, y0 + 8 + k * 36, 300, 28, `action ${lb} ${a}`, { c: 'k', size: 11, align: 'left' }); });
      ord.forEach((k, j) => {
        const bad = i === 0 && k !== j;
        s += box(430, y0 + 8 + j * 36, 70, 28, `${j + 1}. ${R[k][0]}`, { c: bad ? 'r' : i ? 'g' : 'k', size: 11.5, bold: true });
        s += t(510, y0 + 26 + j * 36, R[k][1].replace('cli command ', ''), { size: 11, mono: true, fill: bad ? C.red : C.ink });
        s += line(342, y0 + 22 + k * 36, 426, y0 + 22 + j * 36, { c: bad ? 'r' : 'k' });
      });
    });
    s += t(20, P.ys[1] + P.h + 26, ['① では term len 0 の前に show が実行され、出力の長い show で EEM が止まる', '（Cisco の文書: EEM はプロンプトが返るのを待つ）。'], { size: 12 });
    return svg(720, P.ys[1] + P.h + 62, s, 'action の順序');
  })();
  const eemAfter = (() => {
    const P = panels(2, { dir: 'v', h: 190, heads: ['① 02:10:00 track 10 が down → EEM が show の出力を flash:isp-down.txt に追記する', '② 08:30 回復した後にログインして、保存した出力を読む'], tones: ['r', 'g'] });
    let s = P.s;
    let y = P.ys[0] + 100;
    s += dev(110, y, 'cloud', 'ISP') + dev(330, y, 'router', 'HQ-R1', { sub: 'Gi0/0/0' }) + wire(154, y, 300, y, { c: 'r', dash: true }) + ng(227, y - 10);
    s += box(470, y - 22, 200, 44, ['flash:isp-down.txt', 'show ip route・show interfaces'], { c: 'g', size: 11.5 });
    s += side(360, y, 466, y, { c: 'g', off: 0, trim: [4, 4] }) + t(415, y - 30, 'EEM', { size: 11.5, fill: C.green, anchor: 'middle', bold: true });
    y = P.ys[1] + 40;
    const V = ['#HQ-R1#more flash:isp-down.txt', 'Gateway of last resort is not set', '...', 'GigabitEthernet0/0/0 is down, line protocol is down'];
    const A = termAt(40, y);
    s += term(40, y, 440, V);
    s += termNums(A, V, [[[[1, 0, 33]], 1, 'r'], [[[3, 0, 24]], 2, 'r']], { x: 500 });
    s += t(40, y + termH(V.length) + 22, '① 切れていた間はデフォルトルートがなかった　② IF が down だった（今の show では正常に戻っている）', { size: 12 });
    return svg(720, P.ys[1] + P.h + 8, s, '回復した後に残る記録');
  })();
  const eemEx = (() => {
    let s = '';
    const y = 50;
    s += dev(110, y, 'cloud', 'ISP', { sub: '203.0.113.1' }) + dev(400, y, 'router', 'HQ-R1', { sub: 'IP SLA → track 10' }) + wire(154, y, 370, y);
    s += side(370, y, 154, y, { c: 'b', off: -14, trim: [6, 6] }) + t(262, y - 26, 'IP SLA の ping（到達性）', { size: 11.5, fill: C.blue, anchor: 'middle' });
    const V = ['event manager applet ISP-DOWN', ' event track 10 state down', ' action 0010 syslog msg "track 10 down: saving show output"', ' action 0020 cli command "enable"', ' action 0030 cli command "show ip route | append flash:isp-down.txt"', ' action 0040 cli command "show interfaces GigabitEthernet0/0/0 | append flash:isp-down.txt"'];
    const y0 = 116, A = termAt(20, y0, 11);
    s += term(20, y0, 640, V, { size: 11 });
    s += termNums(A, V, [[[[1, 1, 25]], 1], [[[2, 1, 18]], 2], [[[4, 21, 64]], 3, 'g']], { x: 672 });
    s += t(20, y0 + termH(V.length) + 24, ['① track 10 が down になったら　② syslog を出す（監視サーバに通知が届く）', '③ その時点の経路表をフラッシュに追記する。後で more flash:isp-down.txt で読む'], { size: 12 });
    return svg(720, y0 + termH(V.length) + 62, s, '使用例: ISP の回線が切れた時点の状態を残す');
  })();

  L['ops-eem'] = {
    lead: 'EEM（Embedded Event Manager）は、Cisco IOS / IOS XE の機器の中で、決めたイベントが起きたときに、決めた動作を自動で実行する機能です（Cisco の文書 216091）。'
      + '<ul class="lead-pts"><li>event（何が起きたら）と action（何をする）を ' + code('event manager applet') + ' に書きます。</li><li>数秒で回復する障害の、その時点の show の出力を残せます。</li><li>action はラベルの文字列の順に実行されるので、0010 のように桁をそろえます。</li><li>機器の中で動くので、機器が止まると動きません。網全体の監視は監視サーバで行います。</li></ul>',
    secs: [
      S('EEM とは', 'ops-eem:1', eemWhat, {
        need: '数秒で回復する障害は、人がログインしたときには状態が戻っていて、原因の手掛かりが残りません。',
        what: 'EEM は、機器の中でイベント（syslog・トラッキング・タイマなど）を監視し、起きた直後に決めた action（CLI のコマンド、syslog、メール）を実行します（Cisco の文書）。',
        result: '② のように、障害の瞬間の show の出力がフラッシュに残り、後で読めます。',
        check: code('show running-config | section event manager') + ' で applet の設定を見ます。',
      }),
      S('イベントの種類', 'ops-eem:2', eemEvents, {
        need: '何をきっかけに動かすかで、書く event が変わります。',
        what: 'syslog のメッセージ（正規表現）、トラッキングの状態の変化、cron の形のタイマや一定間隔、IF のカウンタの値、SNMP の OID の値、手動（none）があります（Cisco の文書）。',
        result: '1 つの applet に event を 1 つ、action を複数書きます。',
        check: 'syslog のパターンは、機器の OS の版で実際に出るメッセージと一致するかを確かめます。',
      }),
      S('action の順序', 'ops-eem:3', eemOrder, {
        need: 'action を 10・13・120 のように番号で書くと、意図した順に実行されないことがあります。',
        what: 'action はラベルを英数字の文字列として昇順に並べて実行します。文字列の比較では 120 が 13 より先です（Cisco の文書）。',
        result: '0010・0020 のように桁をそろえると、書いた順に実行されます。',
        check: code('event none') + ' の applet を作り、' + code('event manager run <名前>') + ' で action の動きを試します。',
      }),
      S('回復した後に残る記録', 'ops-eem:4', eemAfter, {
        need: '夜間の瞬断の原因を、朝の時点の show で調べることはできません。',
        what: 'track 10 が down になった時点で、EEM が ' + code('show ip route') + ' と ' + code('show interfaces') + ' の出力を ' + code('append') + ' でフラッシュのファイルに追記します。',
        result: '回復した後でも、切れていた間の経路表と IF の状態を読めます。',
        check: 'HQ-R1 で ' + code('more flash:isp-down.txt') + ' を実行し、① ② の行を見ます。',
      }),
      S('使用例: ISP の回線が切れた時点の状態を残す', 'ops-eem:5', eemEx, {
        need: '本社のインターネット接続ルータ HQ-R1 で、ISP への到達性を IP SLA と track 10 で監視している構成です。',
        what: 'track 10 が down になったら、syslog を出し、経路表と IF の状態をフラッシュに保存する applet を書きます（Cisco の文書の例をもとにした値）。',
        result: '回線が切れた時刻の経路表と IF の状態が ' + code('flash:isp-down.txt') + ' に残ります。',
        check: 'AAA のコマンド認可がある機器では、' + code('authorization bypass') + ' を付けるか、認可されるユーザを指定します。',
      }),
    ],
    cmds: [
      ['show running-config | section event manager', 'applet の設定'],
      ['event manager run <名前>', 'event none の applet を手動で実行する'],
      ['more flash:isp-down.txt', '保存した出力を読む'],
    ],
    pitfalls: [
      'action のラベルの桁をそろえず、意図しない順番で実行される。',
      'AAA のコマンド認可がある機器で ' + code('authorization bypass') + ' を付けず、コマンドが拒否される。',
      '何度も出る syslog に付けて ratelimit がなく、同じ applet が多く同時に動く。',
      'syslog のパターンを OS の版の違うメッセージで書き、一致しない。',
      '出力を append で保存し続け、フラッシュの容量を使い切る。',
    ],
  };

  // ================================================================ ops-genai
  const gaWhat = (() => {
    let s = '';
    const B = [[20, 'NW 担当 A', ['show の出力を貼る', '（送ってよい形にして）'], 'k'], [200, '生成 AI', ['原因の候補と', '確かめるコマンドを返す'], 'b'], [380, 'NW 担当 A', ['機器でコマンドを', '実行して確かめる'], 'k'], [560, 'NW 担当 A', ['原因を決める', '（判断は人）'], 'g']];
    B.forEach(([x, n, d, c]) => { s += box(x, 20, 140, 30, n, { c, size: 12, bold: true }) + box(x, 50, 140, 52, d, { c: 'w', size: 11.5 }); });
    [160, 340, 520].forEach(x => { s += arrow(x + 2, 61, x + 38, 61, { c: 'k' }); });
    s += t(270, 128, ['!もっともらしいが誤った内容を', '!返すことがある（Confabulation）'], { size: 11.5, anchor: 'middle' });
    s += t(20, 186, ['生成 AI は、学習したデータの構造と特徴から文章やコードを作る（NIST AI 600-1）。出力は候補として扱い、', '機器のコマンドと文書で確かめてから使う。'], { size: 12 });
    return svg(720, 224, s, '生成 AI を運用に使うとは');
  })();
  const gaPrompt = (() => {
    let s = box(20, 10, 420, 250, null, { c: 'w' }) + t(32, 30, 'プロンプト', { size: 12, bold: true });
    const R = [['データの分類', ['アドレスを置き換えた show の出力', '（社内の規程で送ってよい範囲）']], ['ペルソナ', ['Cisco IOS XE のネットワーク', '技術者として']], ['指示', ['OSPF の隣接が上がらない原因の候補を、', '確かめるコマンドと一緒に挙げて']], ['出力の形式', ['表で。列は 原因の候補 / 確かめる', 'コマンド / 出力のどこを見るか']]];
    R.forEach(([k, v], i) => { const y = 42 + i * 54; s += box(32, y, 100, 46, k, { c: 'b', size: 11.5, bold: true }) + t(144, y + 19, v, { size: 11.5 }); });
    s += arrow(442, 135, 474, 135, { c: 'k' });
    s += t(478, 60, '出力（表）', { size: 12, bold: true });
    s += table(478, 70, [100, 122], [['原因の候補', '確かめるコマンド'], ['Hello・Dead', 'show ip ospf int'], ['エリア番号', 'show ip ospf int'], ['MTU', 'show interfaces'], ['認証', 'show ip ospf int']], { rh: 28, size: 11 });
    s += t(20, 288, '形式を指定しないと長い文章が返り、要る情報を探すのに時間がかかる（プロンプトの要素は CCNA 200-301 v2.0 の 5.2）。', { size: 12 });
    return svg(720, 306, s, 'プロンプトの 4 要素');
  })();
  const gaData = (() => {
    let s = '';
    const V = ['hostname BR12-R1', 'enable secret 9 $9$...', 'snmp-server community N3tw0rkRO RO', 'interface GigabitEthernet0/0/1', ' ip address 10.12.0.1 255.255.255.252', ' ip ospf hello-interval 10', 'router ospf 1'];
    const A = termAt(20, 10, 12);
    s += term(20, 10, 330, V);
    const M = [[0, '置き換える（社内の名前）', 'b'], [1, '送らない（パスワードのハッシュ）', 'r'], [2, '送らない（コミュニティ）', 'r'], [3, '送ってよい', 'g'], [4, '置き換える（社内のアドレス）', 'b'], [5, '送ってよい', 'g'], [6, '送ってよい', 'g']];
    M.forEach(([i, lb, c]) => { s += termMark(A, V[i], i, V[i].search(/\S/), V[i].length, lb, { to: 380, fill: FC[c], color: FC[c] }); });
    s += t(20, termH(V.length) + 40, ['送ってよいデータの範囲は社内の規程で決める。認められていない場合は、ホスト名とアドレスを', '置き換えてから送る（CCNA 5.2 のデータの分類、NIST AI 600-1 の Data Privacy）。'], { size: 12 });
    return svg(720, termH(V.length) + 78, s, '送る前のデータの分類');
  })();
  const gaConf = (() => {
    const P = panels(2, { dir: 'v', h: 140, heads: ['① AI の回答: もっともらしいが誤った値を、自信のある書き方で返す', '② 機器と文書で確かめる → Dead の既定は Hello の 4 倍の 40 秒'], tones: ['r', 'g'] });
    let s = P.s;
    s += box(40, P.ys[0] + 46, 640, 60, ['「OSPF の Dead 間隔の既定値は Hello の 3 倍の 30 秒です。', '対向と Dead を 30 秒にそろえてください。」'], { c: 'r', size: 12 });
    const V = ['#BR12-R1#show ip ospf interface GigabitEthernet0/0/1 | include Timer', '  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5'];
    const y = P.ys[1] + 46, A = termAt(40, y, 11);
    s += term(40, y, 560, V, { size: 11 });
    s += termNums(A, V, [[[[1, V[1].indexOf('Dead 40'), V[1].indexOf('Dead 40') + 7]], 1, 'g']], { x: 618 });
    s += t(40, y + termH(2) + 22, '① 既定の値は機器の出力と RFC・メーカーの文書で確かめ、AI の回答の値をそのまま使わない', { size: 12 });
    return svg(720, P.ys[1] + P.h + 8, s, 'Confabulation（誤った内容の生成）');
  })();
  const gaAgent = (() => {
    let s = '';
    const B = [[60, 30, '目的を受け取る', 'b'], [260, 30, 'ツールを選ぶ', 'k'], [260, 140, '実行する', 'k'], [60, 140, '結果を確かめる', 'k']];
    B.forEach(([x, y, n, c]) => { s += box(x, y, 140, 40, n, { c, size: 12, bold: true }); });
    s += arrow(200, 50, 256, 50, { c: 'k' }) + arrow(330, 70, 330, 136, { c: 'k' }) + arrow(260, 160, 204, 160, { c: 'k' }) + arrow(130, 140, 130, 74, { c: 'k' });
    s += t(230, 110, '目的に届くまで繰り返す', { size: 11.5, anchor: 'middle', fill: C.sub });
    s += zone(440, 10, 260, 190, '実行できる操作（権限）', 'k');
    const T = [['show の収集', 1], ['チケットの起票・要約', 1], ['設定の変更', 0]];
    T.forEach(([n, okk], i) => { const y = 54 + i * 44; s += box(464, y, 170, 32, n, { c: okk ? 'g' : 'r', size: 12 }) + (okk ? ok(660, y + 22) : ng(660, y + 22)); });
    s += t(464, 190, '設定の変更は人のレビューと承認', { size: 11, fill: C.red });
    s += wire(400, 50, 418, 50) + wire(418, 50, 418, 90) + arrow(418, 90, 436, 90, { c: 'k' });
    s += t(20, 236, ['エージェント型 AI は、目的を与えるとツールを選んで実行し、結果を確かめて次の手を選ぶ（CCNA 5.1）。', '使うアカウントの権限を読み取りに絞り、実行の記録を残す。'], { size: 12 });
    return svg(720, 274, s, 'エージェント型 AI');
  })();
  const gaEx = (() => {
    let s = '';
    s += dev(90, 70, 'pc', 'NW 担当 A') + dev(560, 50, 'cloud', '生成 AI', { sub: '社内で利用を認められたもの' });
    s += line(116, 58, 512, 44, { c: 'b' }) + t(300, 34, 'プロンプト（アドレスを置き換えた出力）', { size: 11.5, fill: C.blue, anchor: 'middle' });
    s += line(512, 66, 116, 80, { c: 'g' }) + t(300, 96, '候補の表', { size: 11.5, fill: C.green, anchor: 'middle' });
    s += dev(200, 220, 'router', 'BR12-R1', { sub: 'OSPF の隣接が上がらない' }) + dev(500, 220, 'router', '対向のルータ') + wire(230, 220, 470, 220, { c: 'r', dash: true });
    s += line(90, 112, 184, 202, { c: 'k' }) + line(114, 80, 474, 206, { c: 'k' }) + t(20, 186, ['同じコマンドを', '両方で実行して比べる'], { size: 11.5 });
    s += t(20, 296, ['AI の候補（Hello・Dead、エリア番号、MTU、認証）を、BR12-R1 と対向のルータの show ip ospf interface で確かめる。', 'この機種にないコマンドが候補にあれば使わない。原因と対処を決めるのは NW 担当 A。'], { size: 12 });
    return svg(720, 334, s, '使用例: OSPF の隣接が上がらない原因の候補を聞く');
  })();

  L['ops-genai'] = {
    lead: '生成 AI は、学習したデータの構造と特徴から文章やコードを作る AI のモデルです（NIST AI 600-1）。運用では、ログや設定の要約、手順書の下書き、エラーメッセージの説明に使います。'
      + '<ul class="lead-pts"><li>出力はもっともらしいが誤っていることがあります。機器のコマンドと文書で確かめます。</li><li>プロンプトはデータの分類・ペルソナ・指示・出力の形式で組み立てます（CCNA 200-301 v2.0 の 5.2）。</li><li>パスワードやコミュニティを社外に送らないよう、送る前にデータを分類します。</li><li>エージェント型 AI は権限を読み取りに絞り、本番の変更は人が判断します。</li></ul>',
    secs: [
      S('生成 AI を運用に使うとは', 'ops-genai:1', gaWhat, {
        need: '長いログや知らないエラーメッセージを、すべて人が文書で調べると時間がかかります。',
        what: '生成 AI に show の出力やログを渡し、要約や原因の候補を作らせます。候補は人が機器のコマンドで確かめます。',
        result: '調べ始める箇所を早く絞れます。原因と対処を決めるのは人です。',
        check: 'AI の出力にあるコマンドが、その機種・OS の版にあるかをコマンドリファレンスで確かめます。',
      }),
      S('プロンプトの 4 要素', 'ops-genai:2', gaPrompt, {
        need: '質問だけを書くと、長い文章が返り、要る情報を探すのに時間がかかります。',
        what: 'プロンプトを、データの分類（送ってよいデータか）、ペルソナ（どの立場で答えるか）、指示（何をしてほしいか）、出力の形式（表・手順・設定）の 4 つで組み立てます（CCNA 200-301 v2.0 の 5.2）。',
        result: '確かめるコマンドと見る箇所が表で返り、そのまま切り分けに使えます。',
        check: '返った表の各行を、機器の出力で 1 つずつ確かめます。',
      }),
      S('送る前のデータの分類', 'ops-genai:3', gaData, {
        need: 'show running-config をそのまま社外の生成 AI に貼ると、パスワードのハッシュや SNMP のコミュニティが社外に出ます。',
        what: '送る前に、行ごとに「送ってよい」「置き換える」「送らない」に分けます。送ってよい範囲は社内の規程で決めます（NIST AI 600-1 の Data Privacy）。',
        result: '原因の調べに要る設定（OSPF のタイマなど）だけを、社内の情報を含まない形で送れます。',
        check: '貼る前に、secret・password・community・key の行が残っていないかを見ます。',
      }),
      S('Confabulation（誤った内容の生成）', 'ops-genai:4', gaConf, {
        need: 'AI の回答の値やコマンドをそのまま本番に入れると、誤った設定が入ります。',
        what: '生成 AI は、もっともらしいが誤った内容を自信のある書き方で出すことがあります（Confabulation、NIST AI 600-1）。人が確かめずに従うこと（automation bias）も起きます。',
        result: '② のように機器の出力と文書で確かめると、誤った値に気付けます。',
        check: '値は ' + code('show ip ospf interface') + ' などの出力と、RFC・メーカーの文書で確かめます。本番の前に検証環境かレビューを通します。',
      }),
      S('エージェント型 AI', 'ops-genai:5', gaAgent, {
        need: '障害のたびに関係する機器の show を集めてチケットにまとめる作業は、台数が多いと時間がかかります。',
        what: 'エージェント型 AI は、目的を与えるとツール（コマンドの実行・チケットの起票など）を選んで実行し、結果を確かめて次の手を選びます（CCNA 200-301 v2.0 の 5.1）。',
        result: '情報の収集と要約を任せられます。実行できる操作を読み取りに絞ると、レビューなしの設定変更は起きません。',
        check: 'AI が使うアカウントの権限と、実行の記録を確かめます。',
      }),
      S('使用例: OSPF の隣接が上がらない原因の候補を聞く', 'ops-genai:6', gaEx, {
        need: '拠点ルータ BR12-R1 で OSPF の隣接が上がらない場面です。',
        what: 'NW 担当 A は ' + code('show ip ospf interface') + ' の出力のアドレスを置き換え、社内で利用を認められた生成 AI に 4 要素のプロンプトで原因の候補を聞きます。',
        result: '候補（Hello・Dead の不一致、エリア番号、MTU、認証）が表で返ります。NW 担当 A は対向のルータでも同じコマンドを実行して比べ、実際の原因を見つけます。',
        check: '候補のコマンドのうち、この機種にないものは使いません。',
      }),
    ],
    cmds: [
      ['show ip ospf interface', 'AI の候補（タイマ・エリア・認証）を機器で確かめる'],
      ['show running-config | include secret|password|community', '送る前に、送らない行が残っていないか'],
    ],
    pitfalls: [
      'show running-config をそのまま社外の生成 AI に貼り、パスワードのハッシュや SNMP のコミュニティを送る。',
      'AI の出力のコマンドを、機種の違いを確かめずに本番に入れる。',
      '出力の形式を指定せず、長い文章が返って必要な情報を探すのに時間がかかる。',
      '同じ質問で前回と同じ答えが返ると思い込む。',
      'エージェント型 AI に設定変更の権限まで与え、レビューなしで変更される。',
    ],
  };

  NW.addLearn(L);
})();
