// 解説の図: content/zz-debrief-06.js の課題
(function () {
  const { t, C, box, arrow, flowV } = NW.K, { cmp, chain, node, ln, fl, mark, acl, tag } = NW.DF;
  // HSRP: FW・コア 2 台・アクセス。k = 0 修正前 / 1 track だけ / 2 track＋preempt
  const hsrp = (x, y, k) => {
    const fw = node(x + 240, y + 30, 'cloud', 'FW / Internet'), s1 = node(x + 110, y + 120, 'l3', 'CORE-SW01', { sub: k === 2 ? 'Standby 90' : k === 1 ? '!Active 90（track −20）' : '!Active 110' }), s2 = node(x + 370, y + 120, 'l3', 'CORE-SW02', { sub: k === 2 ? 'Active 100（preempt）' : k === 1 ? 'Standby 100（preempt なし）' : 'Standby 100' }), a = node(x + 240, y + 230, 'switch', 'ACC-SW01', { sub: 'USER-PC の GW 10.1.10.1' });
    let s = fw.s + s1.s + s2.s + a.s + ln(s1, fw, { c: 'r', dash: true, label: 'Gi1/0/48 断', along: true, lc: C.red }) + mark(s1, fw, 0.5) + ln(s2, fw) + ln(s1, s2, { label: 'L2' }) + ln(a, s1) + ln(a, s2);
    return s + (k === 2 ? fl(a, s2, { c: 'g', off: 16 }) + fl(s2, fw, { c: 'g', off: 16 }) : fl(a, s1, { c: 'r', off: -16 }));
  };
  NW.setDebriefFigs({
    'hsrp-track-failover': [{ fig: cmp('切替には「下げる側の track」と「奪う側の preempt」の両方が要る', [
      { head: '修正前: Gi1/0/48 が切れても CORE-SW01 は Active のまま', tone: 'r', h: 310, draw: (x, y) => hsrp(x, y, 0),
        note: ['HSRP が見ているのは相手の hello が届くかだけです。アップリンクが切れても Vlan10 の SVI が生きていれば Active のままです。', 'ユーザの通信は CORE-SW01 に来て、出口が無いので止まります。', '確認: 両コアの show standby brief の State と Priority。'] },
      { head: 'track だけ入れた場合: priority は 90 に下がるが、CORE-SW02 に preempt が無い', tone: 'a', h: 310, draw: (x, y) => hsrp(x, y, 1),
        note: ['track 1 interface Gi1/0/48 line-protocol と standby 10 track 1 decrement 20 で 110 − 20 = 90 になります。', 'preempt が無い Standby は「今の Active が生きている限り奪わない」ので切り替わりません。'] },
      { head: '修正: CORE-SW01 に track、CORE-SW02 に standby 10 preempt', tone: 'g', h: 310, draw: (x, y) => hsrp(x, y, 2),
        note: ['CORE-SW02（100）が CORE-SW01（90）より高くなり、preempt で Active を引き継ぎます。', 'decrement を 10 にすると 100 対 100 の同点になり、IP アドレスの大きい方が勝つので意図どおりになりません。', '確認: USER-PC から tracert で 2 ホップ目が CORE-SW02 側。'] },
    ]) }],
    'test-failover-plan': [{ fig: cmp('断時間は「損失した ping の数 × 間隔」。期待値は障害を検知するまでの時間から出す', [
      { head: '計測: 0.2 秒間隔（5 pps）の連続 ping。損失 1 発 = 0.2 秒', tone: 'k', h: 170, draw: (x, y) => {
        let s = ''; for (let i = 0; i < 40; i++) { const lost = i >= 12 && i < 27; s += box(x + 20 + i * 11, y + 40, 9, 26, null, { c: lost ? 'r' : 'g', r: 1, sw: 1 }); }
        return s + `<path d="M${x + 152},${y + 76} v6 h${15 * 11 - 2} v-6" fill="none" stroke="${C.red}" stroke-width="1.5"/>` + t(x + 152 + 82, y + 98, '!損失 15 発 = 15 ÷ 5 = 3 秒', { size: 11, anchor: 'middle', bold: true }) + t(x + 20, y + 30, '時間 →（1 マス = ping 1 発 = 0.2 秒）', { size: 11, fill: C.sub });
      }, note: ['計測は障害を起こす前に始め、復旧して切り戻ったあとまで続けます。', '手順: 事前状態取得 → 計測開始 → 障害 → 切替後の状態取得 → 復旧 → 切り戻り後の状態取得 → 事前との比較。'] },
      { head: '期待値: リンクダウンを伴う障害はすぐ検知、リンクが up のまま先で切れる障害はタイマ待ち', tone: 'k', h: 250, draw: (x, y) => {
        const R = [['LACP メンバ断', 0.03, '0〜数発（即時に再計算）', 'g'], ['WAN 物理断', 0.03, '数発（リンクダウンで隣接ダウン）', 'g'], ['コア電源断（HSRP hold 3 秒）', 15, '最大 15 発 = 3 秒', 'a'], ['WAN 網内断（OSPF dead 40 秒）', 200, '最大 200 発 = 40 秒', 'r']];
        let s = ''; R.forEach(([n, v, lab, c], i) => { const yy = y + 20 + i * 50, w = Math.max(6, v * 1.4); s += t(x + 20, yy + 10, n, { size: 11, bold: true }) + box(x + 20, yy + 18, w, 16, null, { c, r: 2, sw: 1 }) + t(x + 28 + w, yy + 31, lab, { size: 11, fill: C.sub }); });
        return s;
      }, note: ['電源断は hello が止まり、相手は hold time（3 秒）で引き継ぎます: 3 × 5 = 15 発。', '網内断はリンクが up のままなので、OSPF の dead interval（40 秒）が切れるまで切れた回線に送り続けます: 40 × 5 = 200 発。許容できないなら BFD やタイマ短縮を設計で入れます。', '判定は「15 発程度以内」のように幅を持たせます。'] },
      { head: '結果の判定: 切り戻り（preempt で戻った瞬間）に 85 発 = 17 秒止まった C は NG', tone: 'r', h: 170, draw: (x, y) => {
        const R = [['A LACP 1 本断', '1 発', 'g'], ['B 電源断', '14 発（< 15）', 'g'], ['C 切り戻り', '85 発 = 17 秒', 'r'], ['D WAN 物理断', '3 発', 'g']];
        return R.map(([n, v, c], i) => box(x + 20 + i * 112, y + 40, 104, 50, [n, v], { c, size: 11 })).join('');
      }, note: ['戻ったこと自体は設計どおりでも、戻った瞬間に止まるのは NG です。CORE-SW01 の経路や STP が戻りきる前に Active になっていないか、preempt delay が足りるかを調べます。', '最後に事前状態と比べて元どおりに戻ったかを確かめないと、取り残し（E）を見逃します。'] },
    ]) }],
    'test-procedure-review': [{ fig: cmp('既存の通信に効くコマンドと、事前確認・事後確認・切り戻しの有無を見る', [
      { head: '手順 4 の switchport trunk allowed vlan 60 は許可リストを置き換える', tone: 'r', h: 210, draw: (x, y) => {
        const chips = (yy, label, vs, c) => t(x + 20, yy + 15, label, { size: 11, bold: true }) + vs.map(([v, cc], i) => box(x + 170 + i * 54, yy, 46, 24, v, { c: cc || c, size: 11 })).join('');
        return chips(y + 20, '実行前（例）', [['1'], ['10'], ['20']], 'w') + chips(y + 70, 'allowed vlan 60', [['60', 'r']], 'w') + t(x + 230, y + 86, '!10・20 が外れて 6F が全断', { size: 11 }) + chips(y + 120, 'allowed vlan add 60', [['1'], ['10'], ['20'], ['60', 'g']], 'w');
      }, note: ['add の無い allowed vlan は「許可リストをこれだけにする」コマンドです。', '正しくは switchport trunk allowed vlan add 60。実行前後に show interfaces Gi1/0/6 trunk で許可 VLAN を確かめる行も入れます。'] },
      { head: '手順書の骨組み: 抜けていたのは赤の段', tone: 'r', h: 330, draw: (x, y) => flowV([['事前確認', 'r'], ['作業（設定投入）', 'k'], ['事後確認', 'r'], ['判断（基準・時刻）', 'r'], ['切り戻し', 'r']], [
        [0, 0, '既存 VLAN・許可リスト・付帯設定（DHCP リレーなど）を記録'], [2, 2, '新 VLAN だけでなく既存 VLAN の疎通も確認'], [3, 4, '事前に決めた時刻・基準で切り戻す。延長するなら影響が無いことを確認して承認を得る']], { x: x + 20, y: y + 16, bw: 140, nw: 270, gap: 58 }),
        note: ['「影響: なし」は作業内容から影響範囲を考えた結果として書くものです。営業時間中に既存トランクを触るのに根拠なしは不可。', '「問題があれば都度判断する」は判断基準が無いのと同じです。'] },
    ]) }],
    'final-branch-smb': [{ fig: cmp('原因が 2 つ重なった障害。どちらも「一部の宛先・一部の送信元だけ」に効く設定', [
      { head: '原因 1: HQ-RT01 で 10.0.100.20 が /28 の暫定スタティック（撤去済み旧 FW 宛て）に一致', tone: 'r', h: 320, draw: (x, y) => {
        const rt = node(x + 70, y + 110, 'router', 'HQ-RT01'), fw = node(x + 400, y + 50, 'fw', '旧 FW', { sub: '!10.0.99.254（撤去）' }), core = node(x + 400, y + 170, 'l3', 'HQ-CORE01', { sub: 'Vlan100 10.0.100.1' });
        let s = rt.s + fw.s + core.s + ln(rt, fw, { dash: true }) + ln(rt, core);
        s += fl(rt, fw, { c: 'r', label: '.20 宛 → /28', trim: [10, 30], ng: true }) + fl(rt, core, { c: 'g', label: '.10 宛 → /24（OSPF）', off: -16 });
        const X = v => x + 40 + v * 1.6;
        s += box(X(0), y + 236, 256 * 1.6, 18, null, { c: 'w', r: 0 }) + box(X(16), y + 236, 16 * 1.6, 18, null, { c: 'r', r: 0 }) + t(X(16), y + 230, '/28 = .16〜.31（.20 を含む）', { size: 10, fill: C.red }) + t(X(0), y + 268, '10.0.100.0/24', { size: 10, fill: C.sub });
        return s;
      }, note: ['最長一致で /28 が /24 より優先されます。10.0.100.20 は /28 の範囲（.16〜.31）にあり、撤去済みの旧 FW に送られます。', '10.0.100.10（ポータル）は範囲外なので OSPF の /24 で届きます。', '修正: no ip route 10.0.100.16 255.255.255.240 10.0.99.254。'] },
      { head: '原因 2: HQ-CORE01 の SERVER-PROTECT（Vlan100 out）に神戸からの 445 の permit が無い', tone: 'r', h: 330, draw: (x, y) => acl(x, y, '172.16.20.15 → 10.0.100.20 TCP/445', [
        ['10 permit ip 10.0.0.0 0.0.255.255 any', '', 'skip'],
        ['20 permit tcp 172.16.10.0 0.0.0.255 host 10.0.100.20 eq 445', '', 'skip'],
        ['30 permit tcp any any eq 443 / 40 permit icmp any any', '', 'skip'],
        ['50 deny ip any any log', '', 'hit']], { w: 390 }),
        note: ['京都（172.16.10.0/24）だけが許可されていて、神戸の SMB は 50 行目の deny に一致します。', '原因 1 を直すと ping は 40 行目で通るので、直ったと思いやすくなります。アプリと同じポートで確かめます。', '確認: HQ-CORE01 のログ「denied 172.16.20.15(51022) -> 10.0.100.20(445)」。修正は 25 番で permit を deny より前に。'] },
    ]) }],
  });
})();
