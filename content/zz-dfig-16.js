// 解説の図: content/zz-debrief-16.js の課題（運用 Lv1）
(function () {
  const { t, C, box, arrow, ng, table, term, termAt, termMark, steps } = NW.K, { cmp, node, ln, fl, tag, mark } = NW.DF, K2 = NW.K;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(m => { let [i, c0, c1, col] = m;
    if (typeof c0 === 'string') { const str = lines[i].replace(/^[#!]/, ''), w0 = c0; col = c1; let k = -1; for (let n = 0; n <= (m[3] || 0); n++) k = str.indexOf(w0, k + 1); c0 = k; c1 = k + w0.length; }
    return termMark(A, lines[i], i, c0, c1, null, { color: col }); }).join(''); };

  // ACC-SW05 と 2 台のコア。down = CORE-SW02 側のリンクが落ちているか、o.user = 利用者側の機器を描く
  const acc5 = (x, y, o = {}) => { const c1 = node(x + 80, y + 40, 'l3', 'CORE-SW01'), c2 = node(x + 400, y + 40, 'l3', 'CORE-SW02'), a = node(x + 240, y + 150, 'switch', 'ACC-SW05', { sub: '2F 40 名' });
    let s = c1.s + c2.s + a.s + ln(c1, c2, { label: 'Po1', ly: -8 }) + ln(a, c1, { c: o.keep || 'k', label: 'Gi1/0/49', along: true, off: -10 }) + ln(a, c2, { c: 'r', dash: true, label: 'Gi1/0/50', along: true, off: -10, at: 0.62 }) + mark(a, c2, 0.28);
    if (o.user) { const p = node(x + 240, y + 260, 'pc', '2F 複合機', { sub: '10.2.20.31' }); s += p.s + ln(a, p, { c: 'g' }) + tag(x + 280, y + 262, 'MON01 から ping OK', 'g'); }
    return s; };

  // 48 ポートの並び。st(i) = 'g' | 'r' | 'w'
  const ports = (x, y, st, label) => { let s = t(x, y + 14, label, { size: 11, bold: true });
    for (let i = 1; i <= 48; i++) { const col = (i - 1) % 24, row = Math.floor((i - 1) / 24); s += box(x + 64 + col * 16, y + row * 18, 14, 14, '', { c: st(i), r: 2 }); }
    return s + t(x + 64, y + 50, '1', { size: 9, fill: C.sub }) + t(x + 64 + 23 * 16, y + 50, '24', { size: 9, fill: C.sub }); };

  NW.setDebriefFigs({
    'ops-alert-first-response': [{ fig: cmp('一次対応で最初に決めるのは利用者への影響の有無。それで連絡の手段と急ぎ具合が決まる', [
      { head: 'アラート 3 件を事象ごとに分ける', tone: 'k', h: 260, draw: (x, y) => acc5(x, y) + tag(x + 340, y + 130, '02:14:05 / 02:14:06', 'r') + t(x + 20, y + 214, '同じリンク（ACC-SW05 Gi1/0/50 ⇔ CORE-SW02 Gi1/0/5）の両端 = 1 件', { size: 11, bold: true, fill: C.red }),
        note: ['02:14:05 の ACC-SW05 と 02:14:06 の CORE-SW02 は、同じリンクの両端から届いたアラートです。1 件の障害として扱います。', '02:21:40 の FW01 CPU 85% は時刻も機器も違うので別件です。'] },
      { head: '影響の確認: 残った Gi1/0/49 で利用者の機器まで届くか', tone: 'g', h: 350, draw: (x, y) => acc5(x, y, { user: true, keep: 'g' }) + tag(x + 20, y + 116, 'Root FWD', 'g'),
        note: ['Gi1/0/49 が connected・STP Root FWD で、MON01 から 2F 複合機（10.2.20.31）へ ping が通る → サービス影響なし。', 'ACC-SW05 の管理 IP への ping だけでは、利用者の VLAN が通っているかまでは分かりません。', '光: 両端とも Tx -2 dBm 前後、Rx -40 dBm（届いていない）、flap なし。'] },
      { head: '判断と連絡（手順書に当てはめる）', tone: 'k', h: 170, draw: (x, y) => table(x + 20, y + 14, [130, 130, 120, 70], [['アラート', '影響', '連絡', '期限'], ['リンクダウン 2 件', ['なし', '（片系断、冗長なし）'], ['メール', '＋チケット'], '02:44'], ['FW01 CPU 85%', ['なし（定期ジョブ、', '02:24 に 15%）'], '記録のみ', '—']], { rh: 44, size: 11 }),
        note: ['リンクダウン: 冗長構成の片系断で影響なし → 30 分以内（02:14 + 30 分 = 02:44）にメールとチケット。', 'FW01: 手順書の「02:00〜02:30 に 15 分以内に下がる」に当たる → 経過観察。', '連絡文の 6 項目: 発生時刻・対象・影響・確認したこと・未確認のこと・次の連絡予定。'] },
      { head: '翌朝まで: 残った Gi1/0/49 が落ちると 2F 全断', tone: 'a', h: 230, draw: (x, y) => acc5(x, y, { keep: 'a' }) + tag(x + 20, y + 116, '冗長なし', 'a'),
        note: ['片系断の間は、Gi1/0/49 ⇔ CORE-SW01 Gi1/0/5 のアラートは電話の対象です。', 'チケットに再確認の時刻と結果を追記し、作業予定表で残った系に触る作業がないかを確かめます。'] },
    ]) }],
    'ops-rma-replace': [{ fig: cmp('故障機の交換は OS・設定・配線の 3 つを故障前と同じにし、最後に故障前の状態と比べて完了', [
      { head: '交換の順番', tone: 'k', h: 300, draw: (x, y) => steps([[1, '型番・OS を確かめる', 'show version → C9200L-48P、IOS XE 17.6.4（台帳は 17.9.4）'], [2, 'OS を台帳に合わせる', 'install add file flash:…17.09.04.spa.bin activate commit → 再起動'], [3, '設定を戻して保存', 'copy tftp://…/ACC-SW08-confg running-config → write memory'], [4, 'ケーブルを挿す', 'タグのとおり Gi1/0/1〜16、47、48'], [5, '故障前と比べる', 'show interfaces status を故障前の記録と比べる']], { x: x + 20, w: 440, y: y + 6, gap: 54 }),
        note: ['代替機は保守ベンダーの在庫にあった時点の OS で届くので、台帳と違うのが普通です。'] },
      { head: '順番を変えると起きること', tone: 'r', h: 200, draw: (x, y) => table(x + 20, y + 14, [150, 290], [['順番', '起きること'], ['設定 → OS 更新', ['再起動で、保存していない設定が消える']], ['古い OS のまま設定', ['17.6.4 にないコマンド 2 行が入らない', '（power inline police action errdisable など）']], ['ケーブル → 設定', ['工場出荷時の全ポート VLAN 1 のまま', '2 台のコアにつながる']]], { rh: 38, size: 11 }),
        note: ['確認はホスト名と、ログ・SNMP の送信先が入ったことです。送信先が入っていないと、交換後の機器が監視から外れたままになります。'] },
      { head: '比べる: 故障前 19 ポート connected、交換後は Gi1/0/17 だけ notconnect', tone: 'r', h: 190, draw: (x, y) => { const pre = i => i <= 17 || i >= 47 ? 'g' : 'w';
        return ports(x + 20, y + 14, pre, '故障前') + ports(x + 20, y + 84, i => i === 17 ? 'r' : pre(i), '交換後') + t(x + 84 + 16 * 16, y + 148, '↑ Gi1/0/17（3F 複合機）', { size: 11, bold: true, fill: C.red, anchor: 'middle' }); },
        note: ['緑 = connected、白 = notconnect。', '故障前の状態は、監視サーバに残っていた最後の show interfaces status の記録から取ります。交換作業の前に探しておくと、この比較ができます。'] },
      { head: '元に戻す: タグの取れたケーブルを Gi1/0/17 に挿す', tone: 'g', h: 140, draw: (x, y) => cli(x + 20, y + 20, 440, ['Port      Status       Vlan   Duplex  Speed', 'Gi1/0/17  connected    10     a-full  a-100'], [[1, 'connected', C.green], [1, 'a-100', C.green]]),
        note: ['作業員に確認してもらうと、タグの取れたケーブルが床に落ちていました。複合機につながっていることを確かめて挿します（複合機は 100M）。'] },
    ]) }],
    'ops-standard-change': [{ fig: cmp('定型変更でも、事前確認で依頼書と違うことに気付いたら止まる。前提どおりのポートだけ作業する', [
      { head: '事前確認: Gi1/0/22 は席ではなく営業部の複合機', tone: 'a', h: 300, draw: (x, y) => { const sw = node(x + 240, y + 40, 'switch', 'ACC-SW03'), p = node(x + 110, y + 150, 'pc', 'PC-3F21', { sub: 'VLAN 20' });
          let s = sw.s + p.s + ln(sw, p, { label: 'Gi1/0/21', along: true, off: -10 }) + box(x + 320, y + 130, 100, 40, ['複合機', 'VLAN 20'], { c: 'a', size: 11 }) + K2.wire(sw.x + 20, sw.y + 46, x + 360, y + 128, { label: 'Gi1/0/22', along: true, off: -10 });
          return s + cli(x + 20, y + 210, 440, ['Gi1/0/21  3F-21       VLAN 20  3c52.82a1.0f21', 'Gi1/0/22  3F-MFP-02   VLAN 20  0026.73c4.9a02'], [[0, '3F-21', C.green], [1, '3F-MFP-02', C.amber], [1, '0026.73', C.amber]]); },
        note: ['依頼書は「3F-21、3F-22 の 2 席」ですが、Gi1/0/22 の description は 3F-MFP-02、MAC の先頭 3 オクテット（OUI）0026.73 は複合機メーカーのものです。', '確認: show interfaces description、show interfaces status、show mac address-table interface。'] },
      { head: '依頼書どおり Gi1/0/22 も変えると: 営業部の複合機が経理の VLAN 30 に移る', tone: 'r', h: 220, draw: (x, y) => { const sw = node(x + 240, y + 40, 'switch', 'ACC-SW03'), s0 = node(x + 70, y + 130, 'pc', '営業部の PC', { sub: 'VLAN 20' });
          return sw.s + s0.s + ln(sw, s0) + box(x + 320, y + 112, 110, 40, ['複合機', 'VLAN 30'], { c: 'r', size: 11 }) + K2.wire(sw.x + 20, sw.y + 46, x + 370, y + 110) + K2.side(s0.x + 30, s0.y - 4, x + 316, y + 128, { c: 'r', off: 0, trim: [4, 34], ng: true }) + t(x + 200, y + 112, '印刷できない', { size: 11, fill: C.red, anchor: 'middle' }); },
        note: ['依頼書が誤りか台帳が古いかは作業者には分からないので、依頼者に確認します。複合機を別ポートに移すのも依頼にない作業です。'] },
      { head: '判断: Gi1/0/21 だけ作業、Gi1/0/22 は保留して依頼者に確認', tone: 'g', h: 230, draw: (x, y) => { const sw = node(x + 240, y + 40, 'switch', 'ACC-SW03'), p = node(x + 110, y + 150, 'pc', 'PC-3F21', { sub: 'VLAN 30' });
          return sw.s + p.s + ln(sw, p, { c: 'g', label: 'Gi1/0/21', along: true, off: -10 }) + box(x + 320, y + 130, 100, 40, ['複合機', 'VLAN 20'], { c: 'k', size: 11 }) + K2.wire(sw.x + 20, sw.y + 46, x + 360, y + 128, { label: 'Gi1/0/22', along: true, off: -10 }) + tag(x + 428, y + 150, '保留', 'a'); },
        note: ['interface range Gi1/0/21 - 22 でまとめて変更すると、複合機のポートまで変わります。', '作業記録は「実施したこと」「実施しなかったこと（22）と理由」「依頼者にお願いしたいこと（3F-22 の席のポート番号）」を分け、件名に「一部保留」と入れます。'] },
      { head: '事後確認: PC-3F21 で IP を取り直し、GW へ ping', tone: 'g', h: 150, draw: (x, y) => cli(x + 20, y + 14, 440, ['#C:\\> ipconfig /renew', '   IPv4 Address . . . : 10.3.30.64', '#C:\\> ping 10.3.30.1', '   Reply from 10.3.30.1: bytes=32 time<1ms TTL=255'], [[1, '10.3.30.64', C.green], [3, 'Reply from 10.3.30.1', C.green]]),
        note: ['経理の GW 10.3.30.1 に届いたら write memory で保存します。'] },
    ]) }],
  });
})();
