// 解説の図: content/zz-debrief-17.js の課題（運用 Lv2）
(function () {
  const { t, C, box, ng, table, term, termAt, termMark, steps } = NW.K, K = NW.K, { cmp, chain, node, ln, fl, tag, mark } = NW.DF;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(m => { let [i, c0, c1, col] = m;
    if (typeof c0 === 'string') { const str = lines[i].replace(/^[#!]/, ''), w0 = c0; col = c1; let k = -1; for (let n = 0; n <= (m[3] || 0); n++) k = str.indexOf(w0, k + 1); c0 = k; c1 = k + w0.length; }
    return termMark(A, lines[i], i, c0, c1, null, { color: col }); }).join(''); };

  // 4F の PC から DHCP01 まで。svi = CORE-SW01 Vlan40 のアドレス
  const dhcp = (x, y, svi, cols, bad) => chain(x + 40, y + 50, 130, [['pc', 'PC-4F01'], ['switch', 'ACC-SW09'], ['l3', 'CORE-SW01', (bad ? '!' : '') + 'Vlan40 ' + svi], ['server', 'DHCP01', '10.1.99.10']], { colors: cols });

  // ACC-SW07 と 2 台のコア。st = 'now' | 'cut' | 'new'
  const up7 = (x, y, st) => { const c1 = node(x + 170, y + 50, 'l3', 'CORE-SW01'), c2 = node(x + 410, y + 50, 'l3', 'CORE-SW02'), a = node(x + 170, y + 200, 'switch', 'ACC-SW07');
    let s = c1.s + c2.s + a.s + ln(c1, c2, { label: 'Po1', ly: -8 });
    const oc = st === 'now' ? 'g' : st === 'cut' ? 'r' : 'k', nc = st === 'new' ? 'g' : 'b', col = c => ({ g: C.green, r: C.red, b: C.blue, k: C.sub })[c];
    s += K.wire(x + 152, c1.y + 42, x + 152, a.y - 16, { c: oc, dash: st !== 'now' }) + t(x + 142, y + 132, ['Gi1/0/7 ⇔ Gi1/0/49', '（1G）'], { size: 11, anchor: 'end', fill: col(oc), lh: 15 });
    s += K.wire(x + 188, c1.y + 42, x + 188, a.y - 16, { c: nc, dash: st !== 'new' }) + t(x + 198, y + 108, ['Te2/0/7 ⇔ Te1/1/1', '（10G）'], { size: 11, fill: col(nc), lh: 15 });
    s += ln(a, c2, { c: st === 'cut' ? 'g' : 'k', dash: st !== 'cut', label: 'Gi1/0/50 ⇔ Gi1/0/7', along: true, off: -14, at: 0.55 });
    if (st === 'cut') s += K.ng(x + 152, y + 160);
    const root = { now: 'Gi1/0/49', cut: 'Gi1/0/50', new: 'Te1/1/1' }[st];
    return s + tag(x + 300, y + 230, 'Root ポート: ' + root, 'g'); };

  NW.setDebriefFigs({
    'l2-newfloor-noip': [{ fig: cmp('DHCP はアクセスポート・トランク・SVI のリレー・スコープ選択と何段もある。手前を直すまで奥の誤りは見えない', [
      { head: '直す前: ACC-SW09 に VLAN 40 がなく、Gi1/0/1 で止まる', tone: 'r', h: 240, draw: (x, y) => { const c = dhcp(x, y, '10.1.4.1', ['r', 'k', 'k']);
        return c.s + c.go(0, 1, { c: 'r', label: 'DISCOVER', lx: -10, ng: true, trim: [6, 30] }) + cli(x + 20, y + 130, 440, ['#ACC-SW09# show interfaces Gi1/0/1 switchport', 'Access Mode VLAN: 40 (Inactive)', '%SW_VLAN-4-... Access VLAN 40 does not exist'], [[1, '(Inactive)', C.red], [2, 'does not exist', C.red]]); },
        note: ['作業者は CORE-SW01 には VLAN 40 を作ったが、ACC-SW09 には作っていません。ポートに VLAN 40 を割り当てても、VLAN がなければ動きません。', 'トランクの allowed に 40 はあっても、allowed and active にはありません。DHCP01 のログにも 4F からの要求がありません。'] },
      { head: '1 つ目を直した後（vlan 40）: 要求は届くが、SVI が 10.1.4.1 でスコープが見つからない', tone: 'r', h: 240, draw: (x, y) => { const c = dhcp(x, y, '10.1.4.1', ['g', 'g', 'b'], true);
        return c.s + c.go(2, 3, { c: 'b', label: 'giaddr 10.1.4.1' }) + c.go(3, 2, { c: 'r', ng: true, trim: [10, 34] }) + cli(x + 20, y + 130, 440, ['#DHCP01 のログ', 'DHCPDISCOVER ... via 10.1.4.1:', '  network 10.1.4.0/24: no free leases'], [[1, 'via 10.1.4.1', C.red], [2, '10.1.4.0/24', C.red]]); },
        note: ['リレーは要求の giaddr に受けた SVI のアドレス（10.1.4.1）を入れます。サーバは giaddr から 10.1.4.0/24 のスコープを探しますが、登録は 10.1.40.0/24 だけなので応答しません。', 'L2 は直ったことを、CORE-SW01 で VLAN 40 の MAC が見えることと、DHCP01 に要求が届いたことで確かめてから先へ進みます。'] },
      { head: '2 つ目を直した後（ip address 10.1.40.1）: 10.1.40.21 を払い出す', tone: 'g', h: 240, draw: (x, y) => { const c = dhcp(x, y, '10.1.40.1', ['g', 'g', 'g']);
        return c.s + c.go(3, 0, { c: 'g', label: 'OFFER 10.1.40.21', off: 16 }) + cli(x + 20, y + 130, 440, ['#C:\\> ipconfig /renew', '   IPv4 Address . . . : 10.1.40.21', '#C:\\> ping 10.1.40.1  → Reply'], [[1, '10.1.40.21', C.green]]); },
        note: ['最後は必ず利用者の端末で、IP の取得と GW への ping を確かめます。', 'どちらの誤りも、作業後に新しい VLAN の端末で IP 取得と GW への ping を 1 回やれば見つかりました。再発防止は事後確認の手順に入れることです。'] },
    ]) }],
    'ops-uplink-move-procedure': [{ fig: cmp('手順書は当日の作業者が迷わず進め、迷わず止められるように書く。設定は今動いているポートから写す', [
      { head: '今の構成と、今回つなぐ新しいリンク（青の破線）', tone: 'k', h: 290, draw: (x, y) => up7(x, y, 'now'),
        note: ['Gi1/0/7 ⇔ Gi1/0/49（1G）を Te2/0/7 ⇔ Te1/1/1（10G）に移します。CORE-SW02 向けはそのままです（灰色の破線 = STP の Alternate でブロック中）。', '2F は夜間も 24 時間稼働の監視端末があるので、瞬断の影響を手順書の「影響」に書きます。'] },
      { head: '新ポートに入れる設定（今のポートの running-config から写す）', tone: 'k', h: 220, draw: (x, y) => table(x + 20, y + 14, [110, 170, 160], [['設定', 'CORE-SW01 Te2/0/7', 'ACC-SW07 Te1/1/1'], ['description', 'DL-ACC-SW07', 'UL-CORE-SW01'], ['mode', 'trunk', 'trunk'], ['native VLAN', '999', '999'], ['allowed VLAN', '10,20,30,99', '10,20,30,99'], ['storm-control', 'broadcast level 5.00', '（なし）']], { rh: 28, size: 11, hl: (i, j) => i === 5 && j === 1 ? 'b' : i === 4 && j ? 'b' : null }),
        note: ['storm-control のように後から足された設定は、設計書に残っていないことが多いです。', '許可 VLAN に管理用の 99 を入れ忘れると、移設後に ACC-SW07 が監視から見えなくなります。'] },
      { head: 'Gi1/0/49 を抜いた直後: Gi1/0/50（CORE-SW02 側）が Root ポートに', tone: 'a', h: 290, draw: (x, y) => up7(x, y, 'cut'),
        note: ['RSTP の切り替えで 1 秒未満の瞬断があります。', 'この ping 落ちは想定どおりの影響です。手順書に書いておくと、作業者が慌てて切り戻すのを防げます。'] },
      { head: '新リンクがつながった後: Te1/1/1（コスト 2）が Gi1/0/50（コスト 4）より良いので Root に', tone: 'g', h: 290, draw: (x, y) => up7(x, y, 'new'),
        note: ['ここでもう一度、1 秒未満の瞬断があります。', '事後確認: Te1/1/1 が 10G connected・Root FWD、MAC 数 79 前後、CRC 増加なし、監視端末へ ping OK。'] },
      { head: '作業の流れと切り戻し', tone: 'k', h: 300, draw: (x, y) => steps([[1, '事前確認', '今の設定・状態・MAC 数を記録'], [2, '新ポートの設定', '上の表の値を両側に入れる'], [3, 'ケーブル差し替え', '作業員にタグ名・ポートを指定して依頼'], [4, '事後確認', '数値で OK / NG を判断'], [5, '旧ポートを止めて保存', '事後確認が終わるまで旧ポートは残す']], { x: x + 20, w: 440, y: y + 6, gap: 54 }),
        note: ['切り戻しの判断基準: リンクアップしない、疎通や MAC 数が戻らない、エラーが増え続ける。', '判断の時刻は作業枠の終わり（23:00）から逆算して決め、過ぎたら原因を調べずに戻します。旧ポートを残しておけば、ケーブルを戻すだけで済みます。'] },
    ]) }],
    'ops-branch-build': [{ fig: cmp('構築は下の層から順に設定し、層ごとに確かめる。インターネットへは行き・戻りの経路と NAT がそろって通る', [
      { head: '層ごとに設定して確かめる', tone: 'k', h: 260, draw: (x, y) => steps([[1, 'L2', 'VLAN、アクセスポート、trunk（10,20）→ show interfaces trunk'], [2, 'L3（LAN）', 'ip routing、SVI、helper → PC が IP を取得、SRV01 へ ping'], [3, 'L3（WAN）', 'ルーテッドポート、OSPF、デフォルト経路 → FULL、O*E2'], [4, 'NAT', 'inside / outside、ACL、overload → 8.8.8.8 へ ping']], { x: x + 20, w: 440, y: y + 6, gap: 56 }),
        note: ['全部入れてから試験すると、つながらなかったときにどこが悪いのか分かりにくくなります。', 'つまずきやすいのは ip routing（ないと VLAN をまたいだ転送をしない）、Gi1/0/24 の no switchport、BR-RT01 の IF の no shutdown です。'] },
      { head: 'インターネットへの通信に必要な 3 つ（ACC-SW01 は省略）', tone: 'g', h: 250, draw: (x, y) => { const c = chain(x + 40, y + 50, 130, [['pc', 'PC-A', '10.20.10.101'], ['l3', 'CORE-SW01'], ['router', 'BR-RT01'], ['cloud', 'インターネット']]);
          return c.s + c.go(0, 3, { c: 'g', label: '行き' }) + c.go(3, 0, { c: 'g', label: '戻り', ly: 18 }) + tag(c.X[1], y + 130, '① 0.0.0.0/0（O*E2）', 'b', { anchor: 'middle' }) + tag(c.X[2] + 20, y + 164, '② 10.20.10.0/24（O）', 'b', { anchor: 'middle' }) + tag(c.X[2] + 20, y + 198, '③ NAT → 203.0.113.2', 'b', { anchor: 'middle' }); },
        note: ['① CORE-SW01 の行きの経路: BR-RT01 の default-information originate で受け取る。BR-RT01 自身がデフォルトルートを持っていないと配られません。', '② BR-RT01 の戻りの経路: OSPF で LAN の経路を受け取る。', '③ BR-RT01 の NAT。どれか 1 つ欠けても ping は通らないので、tracert でどこまで届くかを見ます。'] },
      { head: '試験の記録には確認した値を残す', tone: 'k', h: 210, draw: (x, y) => table(x + 20, y + 14, [200, 240], [['試験項目', '確認した値'], ['PC-A の IP（VLAN 10）', '10.20.10.101'], ['PC-B の IP（VLAN 20）', '10.20.20.101'], ['OSPF ネイバー', 'FULL'], ['CORE-SW01 のデフォルト経路', 'O*E2 0.0.0.0/0'], ['NAT の Inside global', '203.0.113.2']], { rh: 28, size: 11 }),
        note: ['OK / NG だけでなく値を残すと、後で問題が起きたときに構築時と比べられます。', 'O*E2 の * はデフォルトルートの候補、E2 は OSPF の外部経路（タイプ 2）です。'] },
    ]) }],
  });
})();
