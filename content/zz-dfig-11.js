// 解説の図: content/zz-debrief-11.js の課題
(function () {
  const { t, C, box, arrow, wire, zone, ng, ok, num, table, term, termAt, termMark, steps } = NW.K, { cmp, chain, node, ln, fl, mark, at, tag, acl } = NW.DF;
  // marks = [[行, 開始列, 終了列, 色]] または [[行, '語', 色, 何個目]]（語の位置を探して下線）
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(m => { let [i, c0, c1, col] = m;
    if (typeof c0 === 'string') { const str = lines[i].replace(/^[#!]/, ''), w0 = c0; col = c1; let k = -1; for (let n = 0; n <= (m[3] || 0); n++) k = str.indexOf(w0, k + 1); c0 = k; c1 = k + w0.length; }
    return termMark(A, lines[i], i, c0, c1, null, { color: col }); }).join(''); };

  // ACC-SW09 と NTP サーバ。srv = 設定しているアドレス
  const ntp = (x, y, srv) => { const sw = node(x + 60, y + 50, 'switch', 'ACC-SW09'), s0 = node(x + 400, y + 50, 'server', 'NTP サーバ', { sub: '10.0.0.123' }); let s = sw.s + s0.s;
    if (srv === '10.0.0.132') s += box(x + 190, y + 32, 120, 40, ['10.0.0.132', '該当機器なし'], { c: 'r', size: 10, dash: true }) + K2.side(sw.x + 34, sw.y, x + 186, sw.y, { c: 'r', off: 0, trim: [2, 30], ng: true }) + t(x + 120, y + 30, 'NTP 要求', { size: 11, fill: C.red });
    else s += ln(sw, s0) + fl(sw, s0, { c: 'g', label: 'NTP 要求' }) + fl(s0, sw, { c: 'g', label: '応答（時刻）', off: -16 });
    return s; };
  const K2 = NW.K;
  // reach の 8 ビット（右が直近）
  const reach = (x, y, v, label) => { const b = v.toString(2).padStart(8, '0'); let s = t(x, y + 16, label, { size: 11, bold: true });
    [...b].forEach((c, i) => { s += box(x + 110 + i * 26, y, 22, 22, c, { c: c === '1' ? 'g' : 'r', size: 11, r: 2 }); });
    return s + t(x + 330, y + 16, `= ${b}（2 進）`, { size: 11, fill: C.sub }); };

  // HSRP の構成。active = 'c1' | 'c2'
  const hsrp = (x, y, active, flow) => {
    const up = node(x + 240, y + 28, 'cloud', '上流'), c1 = node(x + 100, y + 110, 'l3', 'CORE-SW01', { sub: 'STP ルート / pri 110' }), c2 = node(x + 380, y + 110, 'l3', 'CORE-SW02', { sub: 'pri 100' }), a = node(x + 240, y + 230, 'switch', 'ACC-SW01');
    let s = up.s + c1.s + c2.s + a.s + ln(c1, up) + ln(c2, up) + ln(c1, c2, { label: 'Po1', w: 3 }) + ln(a, c1) + ln(a, c2, { dash: true, label: 'STP でブロック', along: true, off: -16 });
    s += tag(active === 'c1' ? c1.x : c2.x, y + 180, 'HSRP Active', 'g', { anchor: 'middle' });
    if (flow === 'po') s += fl(a, c1, { c: 'r' }) + fl(c1, c2, { c: 'r', label: '約 1.7Gbps', off: 16, ly: 18 }) + fl(c2, up, { c: 'r' });
    else s += fl(a, c1, { c: 'g' }) + fl(c1, up, { c: 'g' });
    return s;
  };

  // ACL VLAN30-IN（restored = 40 行目が戻ったか）
  const acl30 = (x, y, restored) => acl(x, y, 'tcp 10.30.0.41 → 10.0.5.20:9100', [
    ['10 permit udp any any eq bootps', '', 'none'],
    ['20 permit udp … host 10.0.0.53 eq domain', '', 'none'],
    [restored ? '40 permit tcp … host 10.0.5.20 eq 9100' : '40 permit tcp … eq 9100（昨夜削除）', restored ? '12' : '', restored ? 'hit' : 'skip'],
    ['50 permit tcp … host 10.0.5.20 eq 515', '', 'none'],
    ['70 deny ip any any log', restored ? '311' : '2812', restored ? 'none' : 'hit'],
  ], { hit: restored ? 'g' : 'r', w: 300 });

  // 200 台を 20 台ずつ 10 バッチで表す。st(i) = 'r' | 'g' | 'w'。pre = 先に投入する検証 2 台の色
  const fleet = (x, y, st, lab, pre) => { let s = '', x0 = x;
    if (pre) { s += box(x, y, 50, 30, '検証 2 台', { c: pre, size: 10, r: 3 }); x0 += 60; }
    for (let i = 0; i < 10; i++) s += box(x0 + i * 38, y, 34, 30, '', { c: st(i), r: 3 });
    return s + t(x, y + 50, '1 マス = 20 台', { size: 11, fill: C.sub }) + (lab ? t(x, y + 68, lab, { size: 11, fill: C.sub }) : ''); };

  NW.setDebriefFigs({
    'ntp-log-timestamp': [{ fig: cmp('NTP で同期するまで機器の時計は初期値のまま。未同期のログ時刻には * が付く', [
      { head: '今回: NTP サーバが 10.0.0.132（123 の打ち間違い）で一度も同期していない', tone: 'r', h: 270, draw: (x, y) => { const L = ['#ACC-SW09# show ntp associations（reach まで抜粋）', '  address         ref clock       st   when   poll reach', ' ~10.0.0.132      .INIT.          16      -   1024     0', '#ACC-SW09# show logging | include LINK', '*Mar  1 00:12:33.118 JST: %LINK-3-UPDOWN: ...'];
        return ntp(x, y, '10.0.0.132') + cli(x + 20, y + 120, 440, L, [[2, '.INIT.', C.red], [2, '16', C.red], [2, '0', C.red, 4], [4, '*', C.red]]); },
        note: ['.INIT. = まだ初期化中、st 16 = 同期できていない、reach 0 = 応答が 1 回もない。', 'ログの時刻の先頭の * は「時刻が信頼できない」の印です。電源投入時の初期値（Mar 1 1993 など）から数えた時刻なので、他の機器と突き合わせられません。', '確認: show ntp status の Clock is unsynchronized、show running-config | include ntp。'] },
      { head: '修正: no ntp server 10.0.0.132 → ntp server 10.0.0.123', tone: 'g', h: 230, draw: (x, y) => { const L = ['#ACC-SW09# show ntp associations（reach まで抜粋）', '  address         ref clock       st   when   poll reach', '*~10.0.0.123      133.243.238.164  2     26     64   377'];
        return ntp(x, y, '10.0.0.123') + cli(x + 20, y + 120, 440, L, [[2, '*', C.green], [2, '377', C.green]]); },
        note: ['先頭の * は「同期先として選ばれている」、reach 377 は直近 8 回すべて応答あり。', 'show ntp status で Clock is synchronized を確かめてから保存します。同期まで数分かかることがあります。'] },
      { head: 'reach は直近 8 回の応答を 1 ビットずつ並べた 8 進数', tone: 'k', h: 150, draw: (x, y) => reach(x + 20, y + 14, 0o377, 'reach 377') + reach(x + 20, y + 50, 0o376, 'reach 376') + reach(x + 20, y + 86, 0, 'reach 0'),
        note: ['緑 = 応答あり、赤 = 応答なし。右端が直近の 1 回です。', '376 は直近 1 回だけ失敗、0 は一度も応答がない状態です。'] },
    ]) }],
    'post-check-compare': [{ fig: cmp('作業の前後に同じコマンドで状態を取り、差分の理由を説明できるまで完了にしない', [
      { head: '作業前: show interfaces status | include connected', tone: 'k', h: 180, draw: (x, y) => cli(x + 20, y + 14, 440, ['Gi1/0/1   DL-ACC-SW01   connected  trunk  a-full a-1000', 'Gi1/0/2   DL-ACC-SW02   connected  trunk  a-full a-1000', 'Gi1/0/3   DL-ACC-SW03   connected  trunk  a-full a-1000', 'Gi1/0/10  SRV-FILE01    connected  100    a-full a-1000', 'Gi1/0/11  SRV-PRINT01   connected  100    a-full a-1000', 'Te1/1/1   UL-WAN-RT01   connected  routed   full   10G']),
        note: ['OS 更新で変わってよいのは OS バージョンと稼働時間です。IF の状態、経路数、冗長の状態は変わってはいけません。'] },
      { head: '作業後: Gi1/0/3 が 100M 半二重、Gi1/0/11 の行が消えた', tone: 'r', h: 180, draw: (x, y) => { const L = ['Gi1/0/1   DL-ACC-SW01   connected  trunk  a-full a-1000', 'Gi1/0/2   DL-ACC-SW02   connected  trunk  a-full a-1000', 'Gi1/0/3   DL-ACC-SW03   connected  trunk  a-half a-100', 'Gi1/0/10  SRV-FILE01    connected  100    a-full a-1000', 'Te1/1/1   UL-WAN-RT01   connected  routed   full   10G'];
        return cli(x + 20, y + 14, 440, L, [[2, 'a-half a-100', C.red]]) + t(x + 24, y + 138, '↑ Gi1/0/10 と Te1/1/1 の間にあった Gi1/0/11 SRV-PRINT01 の行がない', { size: 11, fill: C.red, bold: true }); },
        note: ['a-half a-100 は、オートネゴシエーションの結果 100M 半二重になったという意味です。ケーブルの芯線やポートの不良で 1000M が成立しないときに起きます。', '| include connected で絞っているので、notconnect になった IF は行が消える形で現れます。'] },
      { head: '判定: 差分が 2 件あるので NG（要対応）', tone: 'r', h: 190, draw: (x, y) => table(x + 20, y + 14, [124, 116, 116, 54], [['確認項目', '作業前', '作業後', '判定'], ['Gi1/0/3 の速度', 'a-full a-1000', 'a-half a-100', 'NG'], ['Gi1/0/11', 'connected', '行なし', 'NG'], ['OSPF の経路数', '3456', '3456', 'OK'], ['HSRP Vl10 / Vl20', 'Active / Standby', 'Active / Standby', 'OK']], { rh: 26, size: 11, hl: (i, j) => i && j === 3 ? (i < 3 ? 'r' : 'g') : null }),
        note: ['経路と HSRP が同じでも、ACC-SW03 配下は 100M 半二重で遅くなり、プリンタサーバは使えない可能性があります。', '対応の順: 作業責任者に報告 → 原因の切り分け → 対処または切り戻し → もう一度事後確認 → 作業報告書に記録。'] },
    ]) }],
    'hsrp-preempt-missing': [{ fig: cmp('HSRP は既定では preempt しない。L2 の経路（STP ルート）と L3 の出口（HSRP Active）がずれるとコア間を余計に通る', [
      { head: '今回: CORE-SW01 の再起動後も CORE-SW02 が Active のまま。端末 → GW の通信が Po1 を渡る', tone: 'r', h: 300, draw: (x, y) => hsrp(x, y, 'c2', 'po'),
        note: ['CORE-SW01 の再起動中に CORE-SW02 が Active になり、CORE-SW01 が戻っても preempt が無いので奪い返しません。', 'STP ルートは CORE-SW01 のままなので、アクセスからのフレームは CORE-SW01 に届き、Po1 を渡って CORE-SW02 でルーティングされます。', '確認: show standby brief の P 列が空、State が Standby。show interfaces Po1 | include rate の input 1712000000 bits/sec。'] },
      { head: '修正: standby 10 preempt delay minimum 60 → CORE-SW01 が Active に戻る', tone: 'g', h: 300, draw: (x, y) => hsrp(x, y, 'c1', 'direct'),
        note: ['Po1 の input rate は約 42Mbps に下がります。', 'delay minimum 60 で、起動後 60 秒は奪いません。OSPF・STP・アップリンクが上がる前に Active を取ると、経路が無いまま通信が一時的に途切れます。'] },
    ]) }],
    'archive-diff-rollback': [{ fig: cmp('ACL は上の行から順に照合し、最初に一致した行で決まる。消えた行の分は最後の deny に落ちる', [
      { head: '今回: 40 行目（TCP 9100）が昨夜削除され、印刷ジョブが 70 の deny に一致', tone: 'r', h: 290, draw: (x, y) => acl30(x, y, false),
        note: ['プリンタは RAW 印刷（TCP 9100）を使います。50 行目（515 / LPR）は残っていますが、使われていません。', '確認: show logging | include SEC-6 の「denied tcp 10.30.0.41(49152) -> 10.0.5.20(9100)」、show access-lists VLAN30-IN の 70 行目の matches。'] },
      { head: '変更の特定: show archive log config all（誰が・いつ・どのコマンドか）', tone: 'k', h: 190, draw: (x, y) => { const L = ['#CORE-SW01# show archive log config all（抜粋）', ' idx  user@line   Logged command', ' 202  ope03@vty0  | no 30 permit udp … eq snmp', ' 203  ope03@vty0  | no 40 permit tcp … eq 9100', ' 204  ope03@vty0  | no 60 permit tcp … eq telnet'];
        return cli(x + 20, y + 14, 440, L, [[3, 'no 40', C.red], [3, '9100', C.red]]) + t(x + 24, y + 150, '30（SNMP）と 60（telnet）は不要と確認済み → 戻さない', { size: 11, fill: C.sub }); },
        note: ['show archive config differences でも 2 つの設定ファイルの差分を出せます。', 'configure replace は設定全体を前日の状態に置き換えるので、正しく消した 30 と 60 まで戻ります。1 行だけ戻すときは使いません。'] },
      { head: '修正: 40 permit tcp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq 9100 を元の番号で入れる', tone: 'g', h: 290, draw: (x, y) => acl30(x, y, true),
        note: ['番号を省くと末尾（80）に入り、70 の deny の後ろになって効きません。', '確認: show access-lists VLAN30-IN で 40 行目の matches が増える。保存も忘れずに。'] },
    ]) }],
    'ssh-hardening': [{ fig: cmp('今つながっている手段を止める前に、新しい手段で入れることを確かめる', [
      { head: '締め出される順序: RSA 鍵がないまま transport input ssh を入れる', tone: 'r', h: 210, draw: (x, y) => { const pc = node(x + 60, y + 60, 'pc', '管理端末', { sub: '10.99.0.15' }), sw = node(x + 380, y + 60, 'switch', 'ACC-SW11', { sub: '!鍵なし・SSH のみ許可' });
        return pc.s + sw.s + ln(pc, sw, { c: 'r', dash: true }) + fl(pc, sw, { c: 'r', label: 'telnet（不可）', trim: [8, 40], ng: true }) + fl(pc, sw, { c: 'r', label: 'SSH（鍵がなく無効）', off: 16, loff: -16, trim: [8, 40], ng: true }) + t(x + 20, y + 150, '今の telnet セッションが切れた時点で、現地のコンソール接続が必要', { size: 11, fill: C.red, bold: true }); },
        note: ['SSH は RSA 鍵がないと有効になりません。', 'transport input ssh で telnet は即座に受け付けなくなり、SSH もまだ使えないので、どちらでも入れない状態になります。'] },
      { head: '安全な順序: 鍵 → 別セッションで SSH を確認 → 絞り込み → 入り直して確認 → 保存', tone: 'g', h: 360, draw: (x, y) => steps([
        [1, '鍵を作る', 'crypto key generate rsa modulus 2048 / ip ssh version 2'],
        [2, '別の端末から SSH で入れるか確認', 'telnet のセッションは残したまま'],
        [3, 'access-class MGMT-ONLY in', '自分の 10.99.0.15 が許可に入っているか先に確認'],
        [4, 'transport input ssh', 'VTY 0 4 と 5 15 の両方'],
        [5, 'SSH で入り直して確認してから保存', '保存前なら再起動で元に戻せる'],
      ], { x: x + 20, w: 440, y: y + 14, gap: 64 }),
        note: ['鍵の生成にはホスト名と ip domain-name が必要です。1024 ビット以下の鍵は弱いとされます。', '保存を最後にしておけば、締め出されても再起動で作業前の設定に戻せます（現地で電源を入れ直す必要はあります）。'] },
      { head: '完成形: 管理セグメント 10.99.0.0/24 から SSH だけ', tone: 'g', h: 240, draw: (x, y) => { const pc = node(x + 60, y + 50, 'pc', '管理端末', { sub: '10.99.0.15' }), o = node(x + 60, y + 160, 'pc', '他のセグメント'), sw = node(x + 380, y + 100, 'switch', 'ACC-SW11', { sub: 'MGMT-ONLY / SSH のみ' });
        return pc.s + o.s + sw.s + ln(pc, sw) + ln(o, sw, { c: 'r', dash: true }) + fl(pc, sw, { c: 'g', label: 'SSH' }) + fl(o, sw, { c: 'r', label: 'deny log', off: 16, loff: -16, trim: [8, 40], ng: true }); },
        note: ['あわせて SNMPv3 化と public の削除、enable secret（type 8/9）、HTTP サーバの停止、ログイン失敗の記録も確認し、テンプレートで全機器をそろえます。'] },
    ]) }],
    'ansible-playbook-review': [{ fig: cmp('自動化は誤った変更も一瞬で全台に広げる。少しずつ展開し、失敗したら止まる形にする', [
      { head: '今回の playbook: serial なし・ignore_errors: yes。VTY の ACL を誤ると 200 台の管理アクセスを一度に失う', tone: 'r', h: 170, draw: (x, y) => fleet(x + 20, y + 24, () => 'r', '200 台すべてに投入。失敗しても次の台へ進む'),
        note: ['ignore_errors: yes は、失敗しても止まらずに次の台へ進みます。', 'ios_command で conf t を送ると、差分が出せず、何度実行しても同じ結果になる保証がありません。'] },
      { head: '直した形: 検証 2 台 → serial "10%"（20 台ずつ）、max_fail_percentage: 0', tone: 'g', h: 170, draw: (x, y) => fleet(x + 20, y + 24, i => i < 2 ? 'g' : i === 2 ? 'r' : 'w', '1 台でも失敗したら（赤）以降のバッチには投入しない（白）', 'g'),
        note: ['事前に全台の設定をバックアップし、--check --diff で台ごとの差分を確認してから投入します。', '投入後は全台で事後確認（SSH ログイン、ACL のマッチ）を自動で実行します。'] },
      { head: '指摘と直し方', tone: 'k', h: 250, draw: (x, y) => table(x + 20, y + 10, [176, 264], [['指摘', '直し方'], ['ansible_password が平文', 'Ansible Vault か SSH 鍵'], ['ios_command で conf t', 'ios_config / ios_acls（冪等、--diff が出る）'], ['ignore_errors: yes', '外す（失敗で止める）'], ['serial なし', 'serial: "10%"、max_fail_percentage: 0'], ['バックアップ・事後確認なし', '事前に backup、事後に確認のタスク'], ['いきなり本番', '--check --diff → 検証 2 台']], { rh: 28, size: 11 }),
        note: ['レビューには直し方まで書くと、そのまま修正できます。'] },
    ]) }],
  });
})();
