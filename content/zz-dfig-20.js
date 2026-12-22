// 解説の図: content/zz-debrief-20.js の課題（構築・設計・リードの役割別課題）
(function () {
  const { t, C, box, arrow, wire, ng, table, term, termAt, termMark, steps, seq } = NW.K, K = NW.K, { cmp, chain, node, ln, fl, tag, mark, acl } = NW.DF;
  const cli = (x, y, w, lines, marks = []) => { const A = termAt(x, y, 11); return term(x, y, w, lines, { size: 11 }) + marks.map(m => { let [i, c0, c1, col] = m;
    if (typeof c0 === 'string') { const str = lines[i].replace(/^[#!]/, ''), w0 = c0; col = c1; let k = -1; for (let n = 0; n <= (m[3] || 0); n++) k = str.indexOf(w0, k + 1); c0 = k; c1 = k + w0.length; }
    return termMark(A, lines[i], i, c0, c1, null, { color: col }); }).join(''); };

  // 拠点ルータと 3 つの IF。all = すべての IF で Hello を出す（テンプレートの誤り）
  const br = (x, y, o = {}) => { const r = node(x + 240, y + 74, 'router', o.name || 'BR5-RT01', { sub: o.sub }), hq = node(x + 70, y + 74, 'router', 'HQ-RT01'), lan = node(x + 410, y + 74, 'pc', o.lan || 'Vlan10 LAN', { sub: o.lanSub });
    let s = r.s + hq.s + lan.s + ln(hq, r) + ln(r, lan, { label: o.lanIf || 'Vlan10', ly: 18 }) + fl(hq, r, { c: 'g', label: 'Hello（Gi0/0）' }) + fl(r, hq, { c: 'g' });
    if (o.all) s += fl(r, lan, { c: 'r', label: 'Hello' }); else s += tag(x + 340, y + 126, 'passive: Hello なし、経路は広告', 'b', { anchor: 'middle' });
    return s + tag(x + 240, y + 18, o.lo || 'Loopback0 10.255.0.5', 'k', { anchor: 'middle' }); };

  // 拠点 LAN の PC と BR6-RT01。ov = overload あり
  const pat = (x, y, ov) => { const p1 = node(x + 50, y + 40, 'pc', 'PC-1', { sub: '192.168.60.21' }), p2 = node(x + 50, y + 170, 'pc', 'PC-2', { sub: '192.168.60.22' }), r = node(x + 230, y + 105, 'router', 'BR6-RT01'), net = node(x + 410, y + 105, 'cloud', 'インターネット');
    let s = p1.s + p2.s + r.s + net.s + ln(p1, r) + ln(p2, r) + ln(r, net) + t(r.x, r.y + 52, 'inside: Gi0/0', { size: 10, anchor: 'middle', fill: C.sub }) + t(r.x, r.y + 66, 'outside: Gi0/1', { size: 10, anchor: 'middle', fill: C.sub });
    s += fl(p1, r, { c: 'g' }) + fl(r, net, { c: 'g', label: '203.0.113.62:51000' });
    if (ov) s += fl(p2, r, { c: 'g', off: 16 }) + t(x + 310, y + 128, '203.0.113.62:51001', { size: 11, fill: C.green, anchor: 'middle' });
    else s += fl(p2, r, { c: 'r', off: 16, ng: true, trim: [10, 40] }) + t(x + 120, y + 236, '2 台目は変換できない', { size: 11, fill: C.red, bold: true });
    return s; };

  // HSRP の 2 台。down = CORE-SW01 が停止
  const hsrp = (x, y, down) => { const up = node(x + 240, y + 34, 'cloud', '上流'), c1 = node(x + 110, y + 120, 'l3', 'CORE-SW01', { sub: down ? '!停止' : undefined }), c2 = node(x + 370, y + 120, 'l3', 'CORE-SW02');
    let s = up.s + c1.s + c2.s + ln(c1, up, { c: down ? 'r' : 'k', dash: down }) + ln(c2, up) + ln(c1, c2, { label: 'Po1' });
    if (!down) s += tag(c1.x, y + 186, 'Active: VLAN 10, 20', 'g', { anchor: 'middle' }) + tag(c2.x, y + 186, 'Active: VLAN 31, 45', 'g', { anchor: 'middle' }) + fl(c1, up, { c: 'b' }) + fl(c2, up, { c: 'b', off: 16 });
    else s += tag(c2.x, y + 186, 'Active: VLAN 10, 20, 31, 45', 'g', { anchor: 'middle' }) + fl(c2, up, { c: 'b', off: 16 });
    return s; };

  // 01:00〜05:00 の作業枠。blocks = [[開始分, 終了分, 文字, 色, 段]]、marks = [[分, 文字, 色]]
  // 02:30〜05:00 の作業枠（分は 0:00 からの分）
  const win = (x, y) => { const px = m => x + 30 + (m - 150) * 2.8, ay = y + 140, hm = m => `0${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; let s = `<line x1="${px(150)}" y1="${ay}" x2="${px(300)}" y2="${ay}" stroke="${C.sub}" stroke-width="1.5"/>`;
    [150, 180, 210, 240, 270, 300].forEach(m => { s += `<line x1="${px(m)}" y1="${ay - 4}" x2="${px(m)}" y2="${ay + 4}" stroke="${C.sub}"/>` + t(px(m), ay + 18, hm(m), { size: 10, anchor: 'middle', fill: C.sub }); });
    [[150, 180, '確認要員〜03:00', 'k', 0], [210, 300, '', 'k', 0], [240, 265, '切り戻し 25', 'a', 1], [265, 285, '確認 20', 'a', 1], [285, 300, '余裕 15', 'w', 1]].forEach(([a, b, l, c, r]) => { s += box(px(a), y + 40 + r * 36, px(b) - px(a), 26, l, { c, size: 10, r: 2 }); });
    s += t(px(240) + 6, y + 57, '夜間バッチ（03:30〜）', { size: 10, fill: C.ink, halo: false });
    s += `<line x1="${px(240)}" y1="${y + 30}" x2="${px(240)}" y2="${ay}" stroke="${C.red}" stroke-width="2"/>` + t(px(240) - 4, y + 26, '04:00 切り戻しの判断時刻', { size: 11, anchor: 'end', fill: C.red, bold: true });
    return s; };

  NW.setDebriefFigs({
    'build-ospf-from-sheet': [{ fig: cmp('network 文に一致した IF が OSPF に入る。passive の IF は経路を広告するが Hello は送らない', [
      { head: 'シートどおりの状態: Gi0/0 でネイバー、Vlan10 と Loopback0 は広告だけ', tone: 'g', h: 200, draw: (x, y) => br(x, y),
        note: ['Gi0/0 で本社 HQ-RT01 と Hello を交換してネイバーを張ります。', 'Vlan10（拠点 LAN）は passive-interface Vlan10 で Hello を出さず、経路だけ広告します。'] },
      { head: 'network 文と IF の対応（ワイルドカードの 0 のビットだけを比べる）', tone: 'k', h: 180, draw: (x, y) => table(x + 20, y + 14, [180, 140, 120], [['network 文（area 0）', '一致する範囲', '入る IF'], ['10.5.0.0 0.0.0.3', '10.5.0.0〜.3', 'Gi0/0'], ['10.5.10.0 0.0.0.255', '10.5.10.0〜.255', 'Vlan10'], ['10.255.0.5 0.0.0.0', '10.255.0.5 だけ', 'Loopback0'], ['10.0.0.0 0.255.255.255', '10.0.0.0/8 すべて', ['今後足す IF も']]], { rh: 26, size: 11, hl: (i, j) => i === 4 ? 'a' : null }),
        note: ['広い範囲の network 文は、今ある IF も今後追加する IF もすべて OSPF に入れます。シートにない値なので使いません。', 'router-id 10.255.0.5 はシートの指定です。固定しないと再起動後に変わることがあります。'] },
      { head: '確認: ネイバー・受け取った経路・LAN を送信元にした ping', tone: 'g', h: 190, draw: (x, y) => cli(x + 20, y + 14, 440, ['#BR5-RT01# show ip ospf neighbor', '10.255.0.1   1   FULL/DR   00:00:36   10.5.0.1   Gi0/0', '#BR5-RT01# show ip route ospf', 'O     10.0.0.0/16 [110/2] via 10.5.0.1', 'O*E2  0.0.0.0/0 [110/1] via 10.5.0.1', '#BR5-RT01# ping 10.0.10.10 source Vlan10', 'Success rate is 100 percent (5/5)'], [[1, 'FULL', C.green], [3, '10.0.0.0/16', C.green], [4, '0.0.0.0/0', C.green], [6, '100 percent', C.green]]),
        note: ['ネイバーが FULL でも、Vlan10 を network 文に入れ忘れると本社から拠点 LAN へ戻れません。LAN を送信元にした ping は、その抜けを見つけるための確認です。'] },
      { head: '中止条件: EXSTART で止まったら、自分で直さず中止して切り戻す', tone: 'a', h: 200, draw: (x, y) => cli(x + 20, y + 14, 440, ['#BR5-RT01# show ip ospf neighbor', '10.255.0.1   1   EXSTART/DR   00:00:38   10.5.0.1   Gi0/0'], [[1, 'EXSTART', C.amber]]) + steps([[1, '中止して切り戻す', ''], [2, '状態・ログ・時刻を添えて設計担当へ', '']], { x: x + 20, w: 440, y: y + 80, gap: 44 }),
        note: ['EXSTART で止まるのは MTU の不一致がよくある原因ですが、ip ospf mtu-ignore や本社側の MTU 変更は設計の変更です。', 'もう 5 分待つのは、手順書の中止条件を自分で延ばすことになります。'] },
    ]) }],
    'build-pat-from-sheet': [{ fig: cmp('NAPT（overload）は送信元のポート番号も変換し、外側のアドレス 1 つを複数の端末で共有する', [
      { head: 'overload あり: 2 台とも 203.0.113.62 を共有（ポート番号で区別）', tone: 'g', h: 270, draw: (x, y) => pat(x, y, true),
        note: ['inside の IF（Gi0/0）で受けて outside の IF（Gi0/1）から出るパケットのうち、ACL 10 に一致した送信元を変換します。', 'ポート番号が使用中なら、別の番号に変えて区別します（この図の 51001）。'] },
      { head: '変換表（Inside local ↔ Inside global）', tone: 'k', h: 150, draw: (x, y) => cli(x + 20, y + 14, 440, ['#BR6-RT01# show ip nat translations', 'Pro  Inside global        Inside local', 'tcp  203.0.113.62:51000   192.168.60.21:51000', 'tcp  203.0.113.62:51001   192.168.60.22:51000'], [[2, '203.0.113.62:51000', C.green], [3, '203.0.113.62:51001', C.green]]),
        note: ['Outside local / Outside global（相手 198.51.100.10:443）の列は省略しています。'] },
      { head: 'overload なし: 外側のアドレス 1 つを 1 台が専有する', tone: 'r', h: 270, draw: (x, y) => pat(x, y, false),
        note: ['overload を付けないと、Inside global のアドレス 1 つを 1 台が専有し、2 台目は変換できません。'] },
      { head: '変換表が空のとき: IF の向きと ACL の範囲を確かめる', tone: 'a', h: 170, draw: (x, y) => cli(x + 20, y + 14, 440, ['#BR6-RT01# show ip nat statistics', 'Outside interfaces: GigabitEthernet0/1', 'Inside interfaces: GigabitEthernet0/0', 'Hits: 0  Misses: 25', '#BR6-RT01# show access-lists 10  → (0 matches)'], [[1, 'GigabitEthernet0/1', C.amber], [2, 'GigabitEthernet0/0', C.amber], [3, 'Misses: 25', C.amber], [4, '(0 matches)', C.amber]]),
        note: ['Misses が増えて ACL のヒットが 0 なら、ACL の範囲が端末の送信元と合っていません。', 'ISP への問い合わせや再起動は、設定を確かめてからです。'] },
    ]) }],
    'build-bgp-isp-peer': [{ fig: cmp('BGP は neighbor を設定すると接続を始め、確立するとすぐ経路を送り合う。フィルタは先に入れる', [
      { head: '誤った順番: remote-as を入れた直後に確立し、フルルートを受け取る', tone: 'r', h: 210, draw: (x, y) => seq([['EDGE-RT01', x + 90], ['ISP-A', x + 380]], [['EDGE-RT01', 'EDGE-RT01', 'neighbor 198.51.100.1 remote-as 64500'], ['EDGE-RT01', 'ISP-A', 'TCP 179 / OPEN', 'b'], ['ISP-A', 'EDGE-RT01', 'UPDATE フルルート 約 95 万経路', 'r'], ['EDGE-RT01', 'EDGE-RT01', '!メモリ 4GB で処理が止まる']], { y: y + 14, gap: 34 }),
        note: ['フィルタを後から入れる順番にすると、その間にフルルートを受け取ります。'] },
      { head: '正しい順番: neighbor shutdown → フィルタ → no neighbor shutdown', tone: 'g', h: 250, draw: (x, y) => seq([['EDGE-RT01', x + 90], ['ISP-A', x + 380]], [['EDGE-RT01', 'EDGE-RT01', '① prefix-list と Null0 経路を作る'], ['EDGE-RT01', 'EDGE-RT01', '② remote-as の直後に neighbor shutdown'], ['EDGE-RT01', 'EDGE-RT01', '③ prefix-list・maximum-prefix 100 を設定'], ['EDGE-RT01', 'ISP-A', '④ no neighbor shutdown → OPEN', 'b'], ['ISP-A', 'EDGE-RT01', 'UPDATE（受け取るのは 0.0.0.0/0 だけ）', 'g']], { y: y + 14, gap: 34 }),
        note: ['受信は 2 段: prefix-list ISP-A-IN でデフォルトルートだけを受け、maximum-prefix 100 でフィルタの誤りに備えます。', 'prefix-list を後から変えたときは clear ip bgp 198.51.100.1 soft で反映します。'] },
      { head: 'network 文は RIB に同じ長さの経路があるときだけ広告する', tone: 'k', h: 210, draw: (x, y) => acl(x, y, 'network 203.0.113.0 mask 255.255.255.0', [['RIB: 203.0.113.0/25（社内 OSPF）', '', 'skip'], ['RIB: 203.0.113.128/26（社内 OSPF）', '', 'skip'], ['RIB: 203.0.113.0/24 → Null0（ip route で作る）', '', 'hit']], { w: 360, hit: 'g' }),
        note: ['社内では /24 を細かく分けて使っているので、/24 そのものは RIB にありません。', 'ip route 203.0.113.0 255.255.255.0 Null0 で、常に存在する /24 を作ります。社内で使っている細かい経路の方が長いので優先され、Null0 で捨てるのは使っていない部分あての通信だけです。'] },
      { head: '確認: 受信 1 経路、広告 1 経路', tone: 'g', h: 170, draw: (x, y) => cli(x + 20, y + 14, 440, ['#EDGE-RT01# show ip bgp summary', 'Neighbor       V    AS  ...  State/PfxRcd', '198.51.100.1   4 64500  ...             1', '#EDGE-RT01# show ip bgp neighbors 198.51.100.1 advertised-routes', ' *>  203.0.113.0/24   0.0.0.0   0   32768 i'], [[2, '1', C.green, 2], [4, '203.0.113.0/24', C.green]]),
        note: ['こちらの advertised-routes に出ていても、ISP 側でフィルタされていれば外からは届きません。開通時に ISP の NOC に受信状況を確かめてもらいます。'] },
    ]) }],
    'design-hsrp-params': [{ fig: cmp('設計ルールを当てはめると値が決まる。偶数 VLAN は CORE-SW01、奇数 VLAN は CORE-SW02 を Active にして通信を分ける', [
      { head: 'ルールの当てはめ（グループ = VLAN ID、仮想 IP = .1、Active 側の priority = 110）', tone: 'k', h: 180, draw: (x, y) => table(x + 20, y + 14, [60, 60, 70, 110, 70, 70], [['VLAN', '偶奇', 'グループ', '仮想 IP', 'SW01', 'SW02'], ['10', '偶数', '10', '10.1.10.1', '110', '100'], ['20', '偶数', '20', '10.1.20.1', '110', '100'], ['31', '奇数', '31', '10.1.31.1', '100', '110'], ['45', '奇数', '45', '10.1.45.1', '100', '110']], { rh: 26, size: 11, hl: (i, j) => i && ((j === 4 && i < 3) || (j === 5 && i > 2)) ? 'g' : null }),
        note: ['緑 = Active になる側。100 は既定値ですが、シートに明記すると投入後の show standby brief と突き合わせやすくなります。', 'グループ番号を省略すると 0 になり、ルールと合いません。'] },
      { head: '通常時: VLAN ごとに Active を 2 台へ分ける', tone: 'g', h: 230, draw: (x, y) => hsrp(x, y, false),
        note: ['外向きの通信が片方のアップリンクに集中しません。', 'STP のルートブリッジも同じ側にそろえないと、通信がコア間の Po1 を余計に通ります。ルールに書かれていないので設計担当に確認します。'] },
      { head: 'CORE-SW01 の停止時: CORE-SW02 がすべての VLAN を引き継ぐ', tone: 'a', h: 230, draw: (x, y) => hsrp(x, y, true),
        note: ['preempt を両方に設定しておくと、CORE-SW01 が戻ったときに VLAN 10、20 の Active を取り戻します。'] },
      { head: 'CORE-SW02 の interface Vlan31 に入れる 3 行', tone: 'k', h: 130, draw: (x, y) => cli(x + 20, y + 14, 440, ['standby 31 ip 10.1.31.1', 'standby 31 priority 110', 'standby 31 preempt'], [[1, 'priority 110', C.green]]),
        note: ['VLAN 31 は奇数なので CORE-SW02 が Active です。'] },
    ]) }],
    'build-ospf-template-review': [{ fig: cmp('テンプレートの 1 つの誤りは全拠点に広がる。1 台では気付きにくい誤りを、投入前に指摘する', [
      { head: 'レビュー対象のテンプレート（指摘 5 点）', tone: 'r', h: 250, draw: (x, y) => cli(x + 20, y + 14, 440, ['interface GigabitEthernet0/0', ' ip address 10.{N}.0.2 255.255.255.252', ' ip ospf message-digest-key 1 md5 Branch2026', 'router ospf 1', '                        ← router-id がない', ' auto-cost reference-bandwidth 1000', ' network 0.0.0.0 255.255.255.255 area 0', '! 投入後の確認: show ip ospf neighbor'], [[2, 'Branch2026', C.red], [4, 'router-id がない', C.red], [5, '1000', C.red], [6, '0.0.0.0 255.255.255.255', C.red], [7, 'show ip ospf neighbor', C.red]]),
        note: ['1 鍵がテンプレートに平文で書かれている', '2 router-id も Loopback0 もない（IF のアドレスで自動に決まる）', '3 reference-bandwidth が本社（10000）と違う', '4 全 IF が OSPF に入り、Vlan10・Vlan99 にも Hello が出る', '5 確認がネイバーだけで、経路・疎通・中止条件がない'] },
      { head: '指摘 3: 基準が違うと、同じ 100M の回線でもコストが 10 倍違う', tone: 'r', h: 170, draw: (x, y) => { const h = node(x + 80, y + 60, 'router', 'HQ-RT01', { sub: '基準 10000' }), b = node(x + 400, y + 60, 'router', '拠点ルータ', { sub: '基準 1000' });
          return h.s + b.s + ln(h, b) + fl(h, b, { c: 'b', label: '10000 / 100 = 100' }) + fl(b, h, { c: 'b', label: '1000 / 100 = 10', ly: 18 }); },
        note: ['各ルータは自分の基準で出ていく IF のコストを計算します。経路が複数あると、行きと帰りで違う経路を選びます。'] },
      { head: '指摘 4: network 0.0.0.0 255.255.255.255 で全 IF に Hello が出る', tone: 'r', h: 200, draw: (x, y) => br(x, y, { name: '拠点ルータ', all: true, lo: 'router-id なし' }),
        note: ['直し方: passive-interface default ＋ no passive-interface Gi0/0、network 文は WAN・Vlan10・Vlan99・Loopback0 の 4 行。'] },
      { head: '展開: 最初の 1 拠点で確認してからテンプレートを確定する', tone: 'g', h: 140, draw: (x, y) => { let s = ''; for (let i = 0; i < 20; i++) s += box(x + 20 + i * 22, y + 30, 18, 26, '', { c: i === 0 ? 'g' : 'w', r: 2 });
          return s + t(x + 20, y + 20, '拠点 1', { size: 11, bold: true, fill: C.green }) + t(x + 20, y + 80, '1 拠点目で確認項目をすべて満たす → テンプレート確定 → 残り 19 拠点', { size: 11, fill: C.sub }); },
        note: ['実機で初めて分かる差（IF 名、OS の版による既定値）を残りの 19 拠点に持ち込まないためです。', 'レビューコメントは「指摘」と「どう直すか」を組にして書きます。'] },
    ]) }],
    'lead-cutover-go-nogo': [{ fig: cmp('Go / No-Go は合否の数ではなく、原因・対策・切り戻し・延期のリスクで決める', [
      { head: '判定の観点', tone: 'k', h: 230, draw: (x, y) => table(x + 20, y + 14, [110, 250, 80], [['観点', '状況', '評価'], ['残った問題の原因', ['不合格 1: 切替の通信断 4.2 秒（目標 3 秒）', 'メーカー確認済みの既知の不具合'], '分かっている'], ['対策', ['回避策（BFD のタイマ）で 1.1 秒', '本番機には未投入'], '条件を付ける'], ['切り戻し', 'リハーサル済み（25 分＋確認 20 分）', '戻せる'], ['延期した場合', ['次の枠は 3 週間後', '保守は 2 週間後に切れる'], 'リスク大']], { rh: 34, size: 11, hl: (i, j) => j === 2 && i ? ({ 2: 'a', 4: 'r' })[i] || 'g' : null }),
        note: ['延期すると保守切れの期間に入ります。原因と回避策が分かっているので、条件を付けて実施するのが妥当です。'] },
      { head: '切り戻しの判断時刻: 05:00 − 15 − 20 − 25 分 = 04:00', tone: 'a', h: 200, draw: (x, y) => win(x, y),
        note: ['判断時刻を決めておかないと、作業が遅れたときに「もう少しで直りそう」と続けてしまい、業務開始までに戻せなくなります。', '業務部門の確認要員は 03:00 まで、夜間バッチは 03:30 開始なので、業務の確認を 03:00 までに終える作業順が前提です。'] },
      { head: '判定: 条件付き Go（今日中に確かめること）', tone: 'g', h: 250, draw: (x, y) => steps([[1, '本番の新コアに回避策を入れる', '切替時間が目標内になることを確かめる'], [2, '判断時刻と判断者を共有する', '04:00、判断する人と連絡先を作業者全員に'], [3, '業務部門の確認を 03:00 までに', '作業順を確かめる'], [4, '夜間バッチとの重なり', '03:30 開始の前に切替と確認を終える']], { x: x + 20, w: 440, y: y + 6, gap: 54 }),
        note: ['OS の更新は試験していない変更なので、前日には入れません。', '判定の記録には、判定・根拠・条件・受け入れたリスク・判断した人を残します。'] },
    ]) }],
  });
})();
