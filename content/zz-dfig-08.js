// 解説の図: content/zz-debrief-08.js の課題
(function () {
  const { t, C, box, arrow, wire, zone, ng, ok, num } = NW.K, { cmp, chain, node, ln, fl, mark } = NW.DF;
  // LAG のメンバー 2 本と、載っているストリーム。split = 各メンバーのストリーム数
  const lag = (x, y, split) => {
    const a = node(x + 70, y + 80, 'server', 'NAS-01', { sub: '10.20.0.11' }), b = node(x + 400, y + 80, 'switch', 'DIST-SW01');
    let s = a.s + b.s + `<ellipse cx="${x + 120}" cy="${y + 80}" rx="12" ry="40" fill="none" stroke="${C.sub}"/>` + t(x + 120, y + 30, 'Po2', { size: 11, anchor: 'middle', bold: true });
    [[y + 50, 'Gi1/0/11'], [y + 110, 'Gi1/0/12']].forEach(([yy, n], k) => {
      s += wire(x + 90, y + 80 + (k ? 8 : -8), x + 120, yy, {}) + wire(x + 120, yy, x + 366, yy, {}) + wire(x + 366, yy, x + 368, y + 80 + (k ? 6 : -6)) + t(x + 360, yy + 18, n, { size: 11, anchor: 'end', fill: C.sub });
      for (let i = 0; i < split[k]; i++) s += arrow(x + 150 + i * 46, yy - 8, x + 186 + i * 46, yy - 8, { c: 'b', w: 2 });
      s += t(x + 150, yy + (k ? 18 : -18), split[k] ? `${split[k]} ストリーム` : '流れていない', { size: 11, fill: split[k] ? C.blue : C.red });
    });
    return s;
  };
  NW.setDebriefFigs({
    'l2-find-port-by-mac': [{ fig: cmp('IP → MAC は GW の ARP、MAC → ポートは各スイッチの MAC アドレステーブルで引く', [
      { head: '3 段階で接続ポートにたどり着く', tone: 'k', h: 350, draw: (x, y) => {
        const c = node(x + 90, y + 40, 'l3', 'CORE-SW01', { sub: 'Vlan30 の GW' }), a = node(x + 90, y + 160, 'switch', 'ACC-SW03'), p = node(x + 90, y + 260, 'pc', '不審な端末', { sub: '10.3.30.77' });
        let s = c.s + a.s + p.s + ln(c, a, { label: 'Gi1/0/3（トランク）', lx: 70, ly: 4 }) + ln(a, p, { label: 'Gi0/18（アクセス）', lx: 66, ly: 4, c: 'r', lc: C.red });
        const L = [[y + 28, 1, 'CORE-SW01: show ip arp 10.3.30.77', '→ MAC 3c52.82aa.0f19'], [y + 74, 2, 'CORE-SW01: show mac address-table address …', '→ Gi1/0/3（CDP で先は ACC-SW03）'], [y + 166, 3, 'ACC-SW03: 同じ MAC を引く', '→ Gi0/18（アクセスポート）= 接続ポート']];
        L.forEach(([yy, n, a1, a2]) => { s += num(x + 200, yy, n, 'b') + t(x + 216, yy + 4, a1, { size: 11, bold: true }) + t(x + 216, yy + 20, a2, { size: 11, fill: n === 3 ? C.red : C.sub }); });
        return s;
      }, note: ['L2 スイッチは IP を見ていないので、IP から直接ポートは分かりません。', 'MAC アドレステーブルは「その MAC を送信元とするフレームがどのポートから入ってきたか」の記録です。トランクで学習していても直結とは限りません。', 'アクセスポートで学習していれば、そこが接続ポートです。'] },
      { head: '遮断: ACC-SW03 の Gi0/18 だけを shutdown（Gi1/0/3 を止めると 3F 全体が断）', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 60, y + 62, 190, [['l3', 'CORE-SW01'], ['switch', 'ACC-SW03'], ['pc', '不審な端末']], { labels: ['Gi1/0/3'] });
        return c.s + NW.K.ng(x + 345, y + 68) + t(x + 345, y + 92, 'Gi0/18 shutdown', { size: 11, anchor: 'middle', fill: C.green, bold: true }); },
        note: ['Status が disabled になり、MAC テーブルから消えたことを確かめて保存します。', 'description に遮断理由と依頼番号を残します（例: description BLOCKED SEC-1234）。'] },
    ]) }],
    'l2-portsec-errdisable': [{ fig: cmp('sticky は最初の端末の MAC を登録して残す。交換した端末は 2 台目として違反になる', [
      { head: '交換前: 旧 PC の MAC 00e0.4c68.1d02 が sticky で登録（最大 1 台）', tone: 'g', h: 160, draw: (x, y) => { const c = chain(x + 80, y + 62, 300, [['switch', 'ACC-SW02', 'Gi0/7 sticky: 00e0.4c68.1d02'], ['pc', '旧 PC', '00e0.4c68.1d02']]);
        return c.s + c.go(1, 0, { c: 'g', label: '登録済みの MAC', off: 16 }); },
        note: ['sticky の MAC は running-config に書き込まれ、端末を外しても残ります。'] },
      { head: '交換後: 代替機の MAC 9c7b.ef01.22aa が 2 台目とみなされ err-disabled', tone: 'r', h: 180, draw: (x, y) => { const c = chain(x + 80, y + 62, 300, [['switch', 'ACC-SW02', '!Gi0/7 err-disabled'], ['pc', '代替機', '9c7b.ef01.22aa']], { colors: ['r'], dash: [true] });
        return c.s + c.go(1, 0, { c: 'r', label: '未登録の MAC → 違反', off: 16, trim: [10, 30], ng: true }); },
        note: ['違反時の動作が shutdown なので、ポートは err-disabled（psecure-violation）になりリンクが落ちます。PC からはリンクランプが消えて見えます。', '確認: show interfaces status の Status、show port-security interface Gi0/7、ログの PSECURE。'] },
      { head: '復旧の順番: 旧 MAC を消してからポートを戻す', tone: 'g', h: 150, draw: (x, y) => { const B = [[142, ['clear port-security', 'sticky interface Gi0/7'], 'b'], [90, ['shutdown →', 'no shutdown'], 'w'], [100, ['代替機の MAC が', 'sticky で登録'], 'w'], [62, ['write', 'memory'], 'w']]; let cx = x + 20, s = '';
        B.forEach(([w, l, c], i) => { s += box(cx, y + 34, w, 46, l, { c, size: 10 }) + (i < 3 ? arrow(cx + w, y + 57, cx + w + 14, y + 57, { c: 'k', w: 1.4 }) : ''); cx += w + 16; }); return s; },
        note: ['旧 MAC を消さずに shutdown → no shutdown しても、代替機のフレームが届いた瞬間にまた違反になります。'] },
    ]) }],
    'ipv6-ra-missing': [{ fig: cmp('SLAAC はルータの RA でプレフィックスを受け取り、ホストが自分でアドレスを作る', [
      { head: '今回: ipv6 unicast-routing が無いので CORE-SW01 が RA を送らない', tone: 'r', h: 170, draw: (x, y) => { const c = chain(x + 80, y + 62, 300, [['l3', 'CORE-SW01', '!ipv6 unicast-routing なし'], ['pc', 'PC-10', 'fe80::… だけ']]);
        return c.s + c.go(0, 1, { c: 'r', label: 'RA を送らない', dash: true, trim: [10, 30], ng: true }); },
        note: ['IOS は ipv6 unicast-routing が無いと IPv6 をホストとして扱い、IF にアドレスを付けても RA を送りません（FF02::2 にも参加しない）。', 'PC には自分で作ったリンクローカルしか付かず、グローバル宛ての経路も無いので ping は General failure。', '確認: show ipv6 interface vlan 10 に「ND router advertisements are sent」の行が無い。'] },
      { head: '修正: ipv6 unicast-routing → RA（ICMPv6 タイプ 134）が出る', tone: 'g', h: 190, draw: (x, y) => { const c = chain(x + 80, y + 62, 300, [['l3', 'CORE-SW01', 'fe80::1'], ['pc', 'PC-10', '2001:db8:10:10:<ID>']]);
        return c.s + c.go(0, 1, { c: 'g', label: 'RA: 2001:db8:10:10::/64（送信元 fe80::1）' }) + t(x + 380, y + 140, 'GW = fe80::1', { size: 11, anchor: 'middle', fill: C.green }); },
        note: ['PC はプレフィックスにインタフェース ID を付けてアドレスを作り、RA の送信元（fe80::1）を GW にします。', '確認: PC の ipconfig、netsh interface ipv6 show route で ::/0 が fe80::1。SLAAC は /64 前提です。'] },
    ]) }],
    'l2-mac-flap-loop': [{ fig: cmp('BPDU を無視するポートどうしがつながると、STP がループに気付かない', [
      { head: '今回: 会議室の床下ハブで Gi0/15 と Gi0/16 がつながり、ブロードキャストが回り続ける', tone: 'r', h: 330, draw: (x, y) => {
        const c = node(x + 150, y + 40, 'l3', 'CORE-SW01', { sub: '!MACFLAP / CPU 98%' }), s2 = node(x + 400, y + 40, 'l3', 'サーバ側', { sub: 'Po1 の先' }), a = node(x + 150, y + 160, 'switch', 'ACC-SW07');
        let s = c.s + s2.s + a.s + ln(c, s2, { label: 'Po1', w: 3 }) + ln(c, a, { label: 'Gi1/0/7', lx: 32, ly: 4 });
        s += box(x + 110, y + 260, 80, 28, '床下ハブ', { c: 'w', size: 11 }) + wire(x + 132, y + 200, x + 132, y + 260, { c: 'r', w: 2.2 }) + wire(x + 168, y + 200, x + 168, y + 260, { c: 'r', w: 2.2 }) + t(x + 112, y + 236, 'Gi0/15', { size: 11, anchor: 'end', fill: C.red }) + t(x + 188, y + 236, 'Gi0/16', { size: 11, fill: C.red });
        s += arrow(x + 120, y + 210, x + 120, y + 252, { c: 'r' }) + arrow(x + 180, y + 252, x + 180, y + 210, { c: 'r' });
        s += t(x + 230, y + 110, 'サーバの MAC を Po1 と Gi1/0/7 で', { size: 11, fill: C.red }) + t(x + 230, y + 126, '交互に学習（MACFLAP）', { size: 11, fill: C.red });
        return s;
      }, note: ['spanning-tree portfast edge bpdufilter default で、PortFast のポートは BPDU を送らず、受けた BPDU も無視していました。', 'STP がループに気付かないので、ブロードキャストが Gi0/15 → ハブ → Gi0/16 → ACC-SW07 と回り続け、CORE-SW01 にも Gi1/0/7 から入ります。', '確認: CORE-SW01 のログの MACFLAP、show interfaces Gi1/0/7 の入力 812Mbps・110 万 pps、show processes cpu の 5 秒値。'] },
      { head: '修正: どちらかを shutdown し、bpdufilter default をやめて bpduguard default に', tone: 'g', h: 200, draw: (x, y) => { const a = node(x + 150, y + 50, 'switch', 'ACC-SW07');
        return a.s + box(x + 110, y + 150, 80, 28, '床下ハブ', { c: 'w', size: 11 }) + wire(x + 132, y + 90, x + 132, y + 150, { c: 'g', w: 2.2 }) + wire(x + 168, y + 90, x + 168, y + 150, { c: 'r', dash: true }) + ng(x + 168, y + 126) + t(x + 126, y + 126, 'Gi0/15', { size: 11, anchor: 'end' }) + t(x + 182, y + 116, 'Gi0/16 err-disable', { size: 11, fill: C.red }) + t(x + 182, y + 132, '（BPDU を受けた）', { size: 11, fill: C.red }); },
        note: ['spanning-tree portfast edge bpduguard default なら、エッジポートで BPDU を受けた時点でポートを止めるので、同じ配線ミスでもループになる前に止まります。', 'アップリンク Gi0/1 を止めてもループは止まりますが 3F 全体が断になります。'] },
    ]) }],
    'lag-hash-iperf': [{ fig: cmp('LAG は 1 つのフローを分けない。どのメンバーに載るかはハッシュで決まる', [
      { head: '今回: src-dst-ip。IP の組が 1 つなので 4 ストリームとも同じメンバー（約 970Mbps）', tone: 'r', h: 190, draw: (x, y) => lag(x, y, [4, 0]),
        note: ['同じフローは常に同じメンバーに載ります（パケットの順番を守るため）。', '送信元・宛先の IP だけでハッシュすると、NAS-01 → BK-SRV01 の通信はすべて同じ値になります。', '確認: iperf3 -c 10.20.0.50 -P 4 の [SUM] の sender、DIST-SW01 の show interfaces Gi1/0/11・12 の rate。'] },
      { head: '修正: port-channel load-balance src-dst-mixed-ip-port（L4 ポートも使う）→ 約 1.9Gbps', tone: 'g', h: 190, draw: (x, y) => lag(x, y, [2, 2]),
        note: ['ストリームごとに送信元ポートが違うので、ハッシュ値が分かれて両方のメンバーに載ります。偏りは確率的なので 3 対 1 になることもあります。', '1 ストリームのままなら、どの設定でも 1 本分（約 940Mbps）が上限です。'] },
    ]) }],
    'stack-mlag-design': [{ fig: cmp('スタックは制御プレーンが 1 つ、MC-LAG は 2 台が独立した制御プレーンを持つ', [
      { head: 'スタック: 1 台として動く。ISSU 非対応ならソフト更新で全メンバーを同時に再起動 → 全断', tone: 'r', h: 230, draw: (x, y) => {
        const c1 = node(x + 150, y + 70, 'l3', 'CORE-1'), c2 = node(x + 330, y + 70, 'l3', 'CORE-2'), a = node(x + 240, y + 180, 'switch', 'アクセス');
        return zone(x + 90, y + 14, 300, 100, '制御プレーン 1 つ（設定・STP・ルーティング）', 'k') + c1.s + c2.s + a.s + ln(c1, c2, { label: 'スタックケーブル' }) + ln(a, c1) + ln(a, c2);
      }, note: ['管理対象は 1 台で楽ですが、更新は方式によって全体の再起動が必要で、その間は全断になります。'] },
      { head: 'MC-LAG（vPC・MLAG など）: 2 台が別々に動き、ピアリンクで同期。1 台ずつ再起動できる', tone: 'g', h: 300, draw: (x, y) => {
        const c1 = node(x + 130, y + 80, 'l3', 'CORE-1'), c2 = node(x + 350, y + 80, 'l3', 'CORE-2'), a = node(x + 240, y + 200, 'switch', 'アクセス', { sub: 'LACP で 2 台にまたがる LAG' });
        return c1.s + c2.s + a.s + ln(c1, c2, { label: 'ピアリンク（DAC/AOC）', w: 3 }) + wire(x + 130, y + 62, x + 130, y + 30, { dash: true }) + wire(x + 130, y + 30, x + 350, y + 30, { dash: true, label: 'キープアライブ（ピアリンクと別経路）' }) + wire(x + 350, y + 30, x + 350, y + 62, { dash: true })
          + ln(a, c1, { c: 'g', w: 2.2 }) + ln(a, c2, { c: 'g', w: 2.2 }) + `<ellipse cx="${x + 240}" cy="${y + 172}" rx="34" ry="9" fill="none" stroke="${C.sub}"/>`;
      }, note: ['月 1 回の更新でも、もう 1 台で通信を続けられます。アップリンクは 2 本とも使われ、STP のブロッキングがなくなります。', 'ピアリンクとキープアライブが同時に切れると 2 台とも自分がプライマリと判断する（スプリットブレイン）ので、別経路にします。', 'STP は誤配線によるループへの対策として有効のままにします。'] },
    ]) }],
  });
})();
