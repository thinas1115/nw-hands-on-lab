// 解説の図: content/zz-debrief-12.js の課題（設計）
(function () {
  const { t, C, box, arrow, wire, zone, ng, ok, num, table, term, termAt, termMark, steps, seq } = NW.K, K = NW.K, { cmp, chain, node, ln, fl, mark, at, tag } = NW.DF;
  // 横に区切った帯。segs = [[量, 上の文字, 下の文字, 色]]、全体を w px に収める
  const strip = (x, y, w, segs, o = {}) => { const tot = o.total || segs.reduce((a, s) => a + s[0], 0), h = o.h || 30; let cx = x, s = '';
    segs.forEach(([v, top, bot, c], i) => { const sw = w * v / tot; s += box(cx, y, sw, h, '', { c: c || 'w', r: 0 });
      if (top) s += t(cx + sw / 2, y + h / 2 + 4, top, { size: 10, anchor: 'middle', halo: false, fill: c === 'r' ? C.red : C.ink });
      if (bot) s += t(o.botAt ? o.botAt(i, cx, sw) : cx + sw / 2, y + h + 14 + (o.stagger && i % 2 ? 14 : 0), bot, { size: 10, anchor: o.botAnchor || 'middle', fill: C.sub }); cx += sw; });
    return s; };
  // 横棒（値と目盛り）。rows = [[名前, 値, 色, 右の文字]]、scale = 1 あたり px
  const hbars = (x, y, rows, scale, o = {}) => rows.map(([n, v, c, r], i) => { const yy = y + i * (o.gap || 34);
    return t(x, yy + 15, n, { size: 11 }) + box(x + (o.lw || 90), yy, Math.max(2, v * scale), 22, '', { c, r: 0 }) + t(x + (o.lw || 90) + Math.max(2, v * scale) + 6, yy + 15, r, { size: 11, fill: c === 'r' ? C.red : C.ink, bold: true }); }).join('');

  // FW とゾーン
  const fwz = (x, y, flows) => {
    const fw = node(x + 220, y + 120, 'fw', 'FW'), inet = node(x + 70, y + 40, 'cloud', 'インターネット'), lan = node(x + 70, y + 210, 'pc', '社内', { sub: '10.10.0.0/16' }), db = node(x + 220, y + 250, 'server', 'DB', { sub: '10.10.200.5 : 5432' }),
      web = node(x + 400, y + 60, 'server', 'Web', { sub: '10.100.1.10' }), w11 = node(x + 400, y + 190, 'server', '別サーバ', { sub: '10.100.1.11' }), gst = node(x + 70, y + 330, 'pc', 'ゲスト', { sub: '172.16.0.0/16' });
    const N = { fw, inet, lan, db, web, w11, gst };
    let s = zone(x + 340, y + 6, 124, 250, 'DMZ', 'k') + Object.values(N).map(n => n.s).join('') + [inet, lan, db, web, w11, gst].map(n => ln(fw, n)).join('');
    flows.forEach(([a, b, c, label, bad, off]) => { s += fl(N[a], N[b], { c, label, ng: bad, trim: bad ? [8, 40] : undefined, off: off ?? -16, loff: off > 0 ? -16 : undefined }); });
    return s;
  };

  NW.setDebriefFigs({
    'design-floor-vlan-ports': [{ fig: cmp('設計ルールで VLAN ID とポート範囲が機械的に決まる。レビューはルールに合っているかを見るだけで済む', [
      { head: 'VLAN ID = フロア番号 × 100 + 用途番号（5F）', tone: 'k', h: 190, draw: (x, y) => table(x + 20, y + 10, [110, 90, 150], [['用途', '用途番号', 'VLAN ID（5F）'], ['業務 PC', '10', '5 × 100 + 10 = 510'], ['IP 電話（音声）', '20', '520'], ['プリンタ', '30', '530'], ['無線 AP', '40', '540'], ['管理', '99', '599']], { rh: 26, size: 11, boldCol: 2 }),
        note: ['VLAN ID から階と用途がすぐ分かるので、障害対応でも迷いません。'] },
      { head: 'ACC-SW51 の 48 ポート: 若い番号から用途の順に詰める', tone: 'k', h: 190, draw: (x, y) => { const px = i => x + 20 + (i - 1) * 9.1; let r = '';
        const G = [[1, 2, 'UL（1-2）', 0, 'k'], [3, 34, '業務 PC 32 席（3-34）', 0, 'k'], [35, 38, 'プリンタ（35-38）', 1, 'k'], [39, 44, 'AP（39-44）', 0, 'k'], [45, 47, '未使用（45-47）', 2, 'w'], [48, 48, '保守（48）', 3, 'w']];
        G.forEach(([a, b, l, row, c]) => { for (let i = a; i <= b; i++) r += box(px(i), y + 24, 8, 22, '', { c, r: 1 });
          const x0 = px(a), x1 = px(b) + 8, yy = y + 56 + row * 18; r += wire(x0, y + 50, x0, y + 54) + wire(x0, y + 54, x1, y + 54) + wire(x1, y + 50, x1, y + 54);
          r += t(b === 48 ? x1 : a === 1 ? x0 : (x0 + x1) / 2, yy + 10, l, { size: 11, anchor: b === 48 ? 'end' : a === 1 ? 'start' : 'middle' }); });
        return r + t(x + 20, y + 150, '終わり = 開始 + 台数 − 1（3 + 32 − 1 = 34）', { size: 11, fill: C.sub }); },
        note: ['よくある誤り: 3 から 32 ポートを 3-35 と数える。未使用に保守用の 48 を含める。'] },
      { head: 'PC のポート: IP 電話を経由するのでアクセスポート + 音声 VLAN（トランクにしない）', tone: 'g', h: 200, draw: (x, y) => { const c = chain(x + 50, y + 60, 190, [['pc', '業務 PC'], ['phone', 'IP 電話'], ['switch', 'ACC-SW51', 'Gi1/0/3']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'タグなし' }) + c.go(1, 2, { c: 'b', label: 'タグなし → 510' }) + c.go(1, 2, { c: 'b', label: 'タグ 520（音声）', off: 16, loff: -16 }) + t(x + 20, y + 150, 'switchport access vlan 510 / voice vlan 520 / portfast edge / bpduguard', { size: 11, fill: C.green }); },
        note: ['トランクにすると、PC 側から任意の VLAN にタグ付きで入れてしまいます。', 'description は 接続種別_対向ホスト名_対向IF（例: UL_CORE-SW01_Gi1/0/15）。構成図や配線表と突き合わせるためです。'] },
    ]) }],
    'design-branch-ip-plan': [{ fig: cmp('必要数を収容できる最小のプレフィックスを出し、大きい順に /22 の先頭から境界をそろえて詰める', [
      { head: '必要数 → プレフィックス（使えるホスト数 = 2^(32−n) − 2）', tone: 'k', h: 220, draw: (x, y) => table(x + 20, y + 10, [90, 64, 104, 150], [['セグメント', '必要数', 'プレフィックス', '使えるホスト数'], ['業務 PC', '156', '/24', '254'], ['無線', '200', '/24', '254'], ['電話', '120', '/25', '126'], ['管理', '30', '/27', '30（ちょうど収まる）'], ['プリンタ', '20', '/27', '30'], ['WAN', '2', '/30', '2']], { rh: 26, size: 11 }),
        note: ['業務 PC の 156 は将来分（+30%）込みの台数です。忘れて /25 にしない。', '/27 は 30 台ちょうど収容できるので、管理 30 台を /26 にする必要はありません。'] },
      { head: '10.64.20.0/22（1,024 アドレス）を大きい順に詰める', tone: 'g', h: 280, draw: (x, y) => strip(x + 20, y + 14, 440, [[256, '業務 PC /24'], [256, '無線 /24'], [128, '電話 /25'], [68, ''], [316, '将来用']], { total: 1024 })
          + table(x + 20, y + 64, [150, 100, 120], [['ネットワーク', '用途', 'GW'], ['10.64.20.0/24', '業務 PC', '10.64.20.1'], ['10.64.21.0/24', '無線', '10.64.21.1'], ['10.64.22.0/25', '電話', '10.64.22.1'], ['10.64.22.128/27', '管理', '10.64.22.129'], ['10.64.22.160/27', 'プリンタ', '10.64.22.161'], ['10.64.22.192/30', 'WAN', '10.64.22.193'], ['22.196〜23.255', '将来用', '-']], { rh: 24, size: 11 }),
        note: ['同じサイズ（管理とプリンタ）は表の順に並べます。', '境界に乗らないアドレス（例: 10.64.22.100/27）は書けません。', '拠点全体は 10.64.20.0/22 の 1 本で集約して広告できます。'] },
      { head: '業務 PC が 400 台に増える見込みなら、最初から /23 で確保', tone: 'a', h: 150, draw: (x, y) => strip(x + 20, y + 20, 440, [[512, '業務 PC /23（510 台）', '10.64.20.0〜21.255'], [448, '無線・電話・管理・プリンタ・WAN', '10.64.22.0〜'], [64, '', '']], { total: 1024 }),
        note: ['2^9 − 2 = 510 なので /23 が必要です。/23 は 512 の倍数から始まるので 10.64.20.0/23。残り（合計 448）は 10.64.22.0〜23.255 に収まります。'] },
    ]) }],
    'design-wan-bandwidth': [{ fig: cmp('用途ごとに 人数 × 1 人あたりの帯域 × ピーク時の同時利用率 を出し、合計を余裕率で割って回線を選ぶ', [
      { head: '用途ごとのピーク帯域（200 名）', tone: 'k', h: 210, draw: (x, y) => hbars(x + 20, y + 14, [['Web 会議', 150, 'b', '200 × 2.5 × 0.3 = 150'], ['IP 電話', 4, 'w', '200 × 0.1 × 0.2 = 4'], ['業務', 60, 'w', '200 × 0.5 × 0.6 = 60'], ['ファイル', 40, 'w', '200 × 1 × 0.2 = 40']], 1.4) + t(x + 20, y + 170, '合計 254 Mbps', { size: 12, bold: true }),
        note: ['平均ではなくピークで見ます。混雑するのはピーク時だからです。', '一番大きいのは Web 会議です。'] },
      { head: '回線の選定: ピークが回線の 70% 以下 → 254 ÷ 0.7 ≒ 363Mbps 以上 → 500M', tone: 'g', h: 150, draw: (x, y) => hbars(x + 20, y + 14, [['200M', 200, 'r', '70% = 140 < 254 → 溢れる'], ['500M', 500, 'g', '70% = 350 ≧ 254']], 0.45) + t(x + 20, y + 100, '必要: 254 ÷ 0.7 = 362.9 → 363Mbps 以上', { size: 11, bold: true }),
        note: ['余裕率（70%）は、短いバーストや見積もりの誤差を吸収する分です。'] },
      { head: '代替案: Web 会議を拠点から直接インターネットへ（ローカルブレイクアウト）→ 200M', tone: 'a', h: 150, draw: (x, y) => hbars(x + 20, y + 14, [['WAN の需要', 104, 'w', '254 − 150 = 104'], ['必要な回線', 149, 'g', '104 ÷ 0.7 = 148.6 → 200M']], 1.4),
        note: ['代わりに拠点のインターネット回線の帯域と、拠点でのセキュリティ（FW やクラウドプロキシ）を設計します。'] },
    ]) }],
    'snmp-monitor-design': [{ fig: cmp('使用率は SNMP のカウンタを一定間隔で取り、差分から計算する。間隔の間にカウンタが一周すると計算できない', [
      { head: '32 bit カウンタ（ifInOctets、最大 2^32 バイト）が一周する時間と 5 分ポーリング', tone: 'k', h: 210, draw: (x, y) => hbars(x + 20, y + 20, [['100 Mbps', 344, 'g', '約 344 秒'], ['1 Gbps', 34, 'r', '約 34 秒'], ['10 Gbps', 3.4, 'r', '約 3.4 秒']], 0.9, { gap: 40 }) + wire(x + 110 + 300 * 0.9, y + 10, x + 110 + 300 * 0.9, y + 130, { c: 'b', dash: true }) + t(x + 110 + 300 * 0.9, y + 148, 'ポーリング間隔 300 秒', { size: 11, fill: C.blue, anchor: 'middle' }),
        note: ['2^32 バイト = 34,359,738,368 bit。10Gbps で流れ続けると 34,359,738,368 ÷ 10^10 ≒ 3.4 秒で一周します。', '5 分間隔で 32 bit が使えるのは 100M まで。1G 以上は 64 bit の ifHCInOctets（SNMPv2c 以上）を使います。64 bit なら 10G でも約 468 年かかります。'] },
      { head: '冗長が欠けたことを知る: ping と Po 全体の状態だけでは気付けない', tone: 'r', h: 270, draw: (x, y) => { const c1 = node(x + 100, y + 50, 'l3', 'CORE-SW01', { sub: '!電源 1 系故障' }), c2 = node(x + 380, y + 50, 'l3', 'CORE-SW02'), a = node(x + 240, y + 190, 'switch', 'ACC-SW01');
        return c1.s + c2.s + a.s + ln(c1, c2, { label: 'Po1（up のまま）' }) + ln(a, c1) + ln(a, c2, { c: 'r', dash: true }) + mark(a, c2, 0.5) + t(x + 330, y + 160, 'LAG メンバー 1 本 down', { size: 11, fill: C.red }) + tag(x + 240, y + 104, 'HSRP の状態変化', 'b', { anchor: 'middle' }); },
        note: ['監視する: LAG のメンバーごとのリンク状態、HSRP の状態変化（トラップ）、電源・ファンの状態。', '片系が欠けたままだと、2 つ目の障害で全断になります。', 'しきい値の目安: CPU 80%、WAN は帯域見積もりの余裕率に合わせて 70%。導入後に実績で調整します。'] },
    ]) }],
    'design-wan-selection': [{ fig: cmp('通信の種類ごとに経路を分ける: 基幹・電話は閉域網、SaaS は拠点から直接インターネットへ', [
      { head: '現行: 全拠点 IP-VPN 100M。SaaS も DC 経由でインターネットへ出るので DC が混雑', tone: 'r', h: 240, draw: (x, y) => { const b = node(x + 60, y + 120, 'router', '拠点 ×40'), v = node(x + 220, y + 120, 'cloud', 'IP-VPN'), dc = node(x + 380, y + 120, 'router', 'DC', { sub: '!インターネット出口が混雑' }), i = node(x + 380, y + 26, 'cloud', 'SaaS');
        return b.s + v.s + dc.s + i.s + ln(b, v) + ln(v, dc) + ln(dc, i) + fl(b, v, { c: 'b' }) + fl(v, dc, { c: 'b', label: '基幹・電話・SaaS' }) + fl(dc, i, { c: 'r', off: 16 }); },
        note: ['SaaS（Microsoft 365、Web 会議）の通信がすべて DC を往復するので、DC のインターネット出口と IP-VPN の帯域を使います。'] },
      { head: '案: IP-VPN 30M（基幹・電話）+ 光 1G（SaaS とバックアップ）を SD-WAN で振り分け', tone: 'g', h: 320, draw: (x, y) => { const b = node(x + 60, y + 140, 'router', '拠点 ×40', { sub: 'SD-WAN 機器' }), v = node(x + 240, y + 50, 'cloud', 'IP-VPN 30M', { sub: '基幹・電話' }), n = node(x + 240, y + 230, 'cloud', 'インターネット', { sub: '光 1G' }), dc = node(x + 410, y + 50, 'router', 'DC'), s2 = node(x + 410, y + 230, 'cloud', 'SaaS');
        return b.s + v.s + n.s + dc.s + s2.s + ln(b, v) + ln(v, dc) + ln(b, n) + ln(n, s2) + ln(n, dc, { dash: true, label: 'IPsec（IP-VPN 障害時）', along: true, off: -14 }) + fl(b, v, { c: 'g' }) + fl(v, dc, { c: 'g' }) + fl(b, n, { c: 'b', off: 16 }) + fl(n, s2, { c: 'b', label: 'SaaS 直接' }); },
        note: ['閉域網は品質が安定し SLA がありますが高め、インターネットは安いですが品質保証がありません。', 'ローカルブレイクアウトでは DC の FW・プロキシを通らなくなるので、その役割を拠点かクラウド（SWG / SASE）で持たせ、ログも集めます。', '回線費: IP-VPN を 30M に下げた差額でインターネット回線を足し、2 割減を狙います。'] },
    ]) }],
    'fw-zone-policy-design': [{ fig: cmp('ステートフル FW は戻りを自動で通すので、通信を始める側の向きだけ書く。DMZ から社内は必要な宛先とポートだけ', [
      { head: '許可する通信（2 行）', tone: 'g', h: 420, draw: (x, y) => fwz(x, y, [['inet', 'fw', 'g', '443'], ['fw', 'web', 'g', 'HTTPS 443'], ['lan', 'fw', 'g', '443', false, 16], ['web', 'fw', 'g', '', false, -16], ['fw', 'db', 'g', '', false, 16]]),
        note: ['10 permit tcp any host 10.100.1.10 eq 443（インターネットと社内 → Web）', '20 permit tcp host 10.100.1.10 host 10.10.200.5 eq 5432（Web → DB だけ）', '（暗黙の deny）それ以外はすべて拒否', '社内からの HTTPS も any に含まれるので、別の行は要りません。'] },
      { head: '試験: 拒否されるべき通信', tone: 'r', h: 420, draw: (x, y) => fwz(x, y, [['inet', 'fw', 'r', '22', true], ['w11', 'fw', 'r', '', true, 16], ['gst', 'fw', 'r', '445', true]]),
        note: ['インターネット → Web の 22: 暗黙の deny。', 'DMZ の別サーバ .11 → DB 5432: 送信元が host .10 ではないので拒否。DB へのルールを DMZ 全体（/24）から許可していると、ここが通ってしまいます。', 'ゲスト → 社内 445: 拒否。', '公開時は静的 NAT（または LB の VIP）、DMZ サーバの管理は社内の管理端末からだけ、許可・拒否のログ取得も決めます。'] },
    ]) }],
    'design-ha-core': [{ fig: cmp('構成図の各要素に「1 つ壊れたら何が止まるか」を書き込み、全社が止まる要素を 2 台・2 本・2 系統にする', [
      { head: '現行: 回線・FW・コア・UPS が 1 つずつ（単一障害点）', tone: 'r', h: 260, draw: (x, y) => { const L = [['cloud', 'インターネット', '回線 1 本'], ['fw', 'FW', '1 台'], ['l3', 'コア SW', '1 台'], ['switch', 'アクセス ×20', '']]; const c = chain(x + 50, y + 60, 125, L);
        return c.s + [0, 1, 2].map(i => tag(c.X[i], y + 128, '全社停止', 'r', { anchor: 'middle' })).join('') + tag(c.X[3], y + 128, 'フロアの一部', 'a', { anchor: 'middle' }) + box(x + 20, y + 180, 440, 30, 'UPS 1 台 → 全機器に給電（止まると全社停止）', { c: 'r', size: 11 }); },
        note: ['アクセス SW 1 台の故障は影響がフロアの一部なので、要件の対象外として予備機の交換で対応する設計が一般的です。対象範囲は要件と費用で決めて合意します。'] },
      { head: '冗長化: 各要素を 2 つにし、切替時間がタイマ設定で 30 秒以内になる方式を選ぶ', tone: 'g', h: 230, draw: (x, y) => table(x + 20, y + 10, [66, 200, 174], [['要素', '方式', '切替時間'], ['回線', '2 キャリア + IP SLA / track か BGP', '数秒〜30 秒（タイマ次第）'], ['FW', '2 台 HA（セッション同期）', '数秒'], ['コア', '2 台（スタック / MC-LAG）+ FHRP', '1 秒程度（hello / hold を調整）'], ['電源', '冗長電源ユニット + 別 UPS', '0 秒'], ['サーバ', 'NIC 2 本を両方のサーバ SW へ', 'チーミング / LAG']], { rh: 30, size: 11 }),
        note: ['設計書には切替時間の根拠になる設定値（hello / hold、BFD の間隔など）も書きます。', 'ネットワークを 2 台にしても、サーバが 1 本接続なら単一障害点が残ります。'] },
    ]) }],
    'design-basic-from-requirements': [{ fig: cmp('要望は数値と条件に直して要件にし、要件から方式を選ぶ。要望 → 要件 → 方式の根拠をつなげる', [
      { head: '要望を数値にする', tone: 'k', h: 270, draw: (x, y) => table(x + 20, y + 10, [186, 254], [['要望（言葉のまま）', '要件（数値・条件）'], ['フリーアドレス、無線中心', '同時接続 400 名 × 2.5 台 = 1,000 台'], ['Web 会議が多い', '400 × 3Mbps × 40% = 480Mbps → 1G 以上'], ['会議室 20 室に会議端末', 'AP 1,000 ÷ 30 ≒ 34 台 + カバレッジ・会議室分'], ['止まると全社の業務が止まる', '業務時間中の停止 1 分以内 → 冗長化'], ['情シス 4 名、夜間休日の対応不可', '監視の自動化、保守契約（オンサイト）'], ['移転は連休 3 日間', '事前構築、切り戻し手順']], { rh: 30, size: 11 }),
        note: ['要望の言葉のままでは、機器の台数も冗長化の範囲も決められません。', '確認すること: 許容停止時間と稼働時間帯、同時接続端末数と 1 台あたりの帯域、来客 Wi-Fi の利用条件、連休中の作業可能時間。'] },
      { head: '基本設計書の章立て: 要件を構成より先に書く', tone: 'g', h: 140, draw: (x, y) => { const B = ['概要', '要件', '全体構成', '個別方式', '運用', '移行', '試験方針']; let s = '';
        B.forEach((l, i) => { s += box(x + 20 + i * 64, y + 30, 56, 40, l, { c: i === 1 ? 'b' : 'w', size: 10 }) + (i < 6 ? arrow(x + 76 + i * 64, y + 50, x + 84 + i * 64, y + 50, { c: 'k', w: 1.4 }) : ''); }); return s; },
        note: ['要件より先に構成を書くと、なぜその構成なのかの根拠が後回しになります。'] },
    ]) }],
    'design-migration-core': [{ fig: cmp('新コアを並行稼働させ、アクセスを 1 台ずつ移す。GW と STP ルートはプライオリティで短時間に移す', [
      { head: '並行稼働: 新旧コアを LAG でつなぎ、同じ VLAN を延伸（STP ルートと HSRP Active は旧コアのまま）', tone: 'k', h: 260, draw: (x, y) => { const o = node(x + 100, y + 50, 'l3', '旧コア ×2', { sub: 'STP ルート / Active' }), n = node(x + 380, y + 50, 'l3', '新コア ×2'), a1 = node(x + 60, y + 180, 'switch', '移行前'), a2 = node(x + 240, y + 180, 'switch', '作業中'), a3 = node(x + 420, y + 180, 'switch', '移行済み');
        return o.s + n.s + a1.s + a2.s + a3.s + ln(o, n, { label: 'コア間 LAG', w: 3 }) + ln(a1, o) + ln(a3, n, { c: 'g' }) + ln(a2, n, { c: 'b', dash: true }) + t(x + 240, y + 244, '1 台あたり断 10 秒程度、夜間 5 回に分ける', { size: 11, anchor: 'middle', fill: C.sub }); },
        note: ['1 回あたりの影響が小さく、問題があればその 1 台だけ戻せます。', 'STP ルートを先に新コアへ移すと、まだ旧コアにつながっているアクセスの経路が遠回りになります。'] },
      { head: '全体の手順（各回の影響）', tone: 'g', h: 360, draw: (x, y) => steps([
        [1, '新コア設置・単体試験・コア間 LAG', '影響なし'],
        [2, 'アクセス 30 台を 1 台ずつ移す', '1 台あたり断 10 秒程度'],
        [3, 'HSRP Active・STP ルートを新コアへ', 'プライオリティ変更、断 1〜3 秒（深夜）'],
        [4, 'FW・サーバ SW をつなぎ替え', '系ごとに片系ずつ'],
        [5, 'コア間接続を切って旧コア撤去', '影響なし'],
      ], { x: x + 20, w: 440, y: y + 14, gap: 62 }),
        note: ['一晩で全部つなぎ替えると 2 時間に収まらず、問題が出たときに全社が止まります。', '各回に切り戻しの判断基準と手順、作業前後の状態記録を用意し、リハーサルで断時間を実測します。'] },
    ]) }],
    'bfd-convergence-design': [{ fig: cmp('広域イーサネットでは網内で切れても IF は up のまま。OSPF だけでは Dead タイマまで気付かない', [
      { head: '既定: 網内の障害を Dead 40 秒で検知。その間は切れた主回線に送り続ける', tone: 'r', h: 220, draw: (x, y) => { const b = node(x + 60, y + 60, 'router', '拠点', { sub: 'IF は up のまま' }), w = node(x + 240, y + 60, 'cloud', '広域イーサ（主）'), d = node(x + 420, y + 60, 'router', 'DC');
        return b.s + w.s + d.s + ln(b, w) + ln(w, d, { c: 'r', dash: true }) + mark(w, d, 0.5) + fl(b, w, { c: 'r', label: '送り続ける' }) + K.bar(x + 20, y + 150, 440, 22, [[1, 'r', 'Hello が来ない → Dead 40 秒で隣接ダウン → 切替']]); },
        note: ['収束時間 = 検知 + 伝搬 + 計算 + 反映。IF ダウンが起きないので検知が Dead タイマ任せになります。'] },
      { head: 'BFD: 短い間隔のパケットで検知だけを担い、OSPF に知らせる', tone: 'g', h: 230, draw: (x, y) => seq([['拠点', x + 80], ['DC', x + 400]], [
        ['拠点', 'DC', 'BFD（300ms ごと）', 'g'],
        ['DC', '拠点', 'BFD（300ms ごと）', 'g'],
        ['拠点', 'DC', '3 回届かない（300 × 3 = 900ms）', 'r', { x: true }],
        ['拠点', '拠点', '→ OSPF 隣接ダウン → 副回線へ', 'b'],
      ], { y: y + 10, gap: 36 }),
        note: ['interval 300ms × multiplier 3 = 900ms で検知し、SPF 計算と FIB 更新を足して 1 秒前後。', '1 秒未満を確実にするなら 100〜200ms × 3 にします（CPU 負荷と誤検知に注意）。', '対向でも BFD を有効にして間隔を合わせ、ip ospf bfd などで OSPF にひも付けます。キャリア網で BFD パケットが遅延なく届くかも確認します。'] },
    ]) }],
    'ipv6-dualstack-design': [{ fig: cmp('IPv6 は節約しない。拠点と VLAN の番号をアドレスに埋め込み、セグメントは /64', [
      { head: '2001:db8:1000::/48 → 拠点ごとに /56 → VLAN ごとに /64', tone: 'k', h: 200, draw: (x, y) => { const seg = [['2001:db8:1000', 'b', 'キャリアの /48'], ['01', 'g', '拠点（8 bit）'], ['10', 'a', 'VLAN（8 bit）'], ['::/64', 'w', 'ホスト部 64 bit']]; let cx = x + 20, s = '';
        seg.forEach(([l, c, d], i) => { const w = i === 0 ? 150 : i === 3 ? 110 : 84; s += box(cx, y + 30, w, 34, l, { c, size: 12, bold: true, r: 0 }) + t(cx + w / 2, y + 84, d, { size: 11, anchor: 'middle', fill: C.sub }); cx += w + (i === 0 ? 4 : 0); });
        return s + t(x + 20, y + 120, '例: 拠点 0x01・VLAN 0x10 → 2001:db8:1000:0110::/64', { size: 11, bold: true }) + t(x + 20, y + 144, '拠点数 2^(56−48) = 256、各拠点の VLAN 数 2^(64−56) = 256', { size: 11, fill: C.sub }); },
        note: ['SLAAC は /64 を前提にしているので、セグメントは /64 にします。', 'アドレスを見ただけで拠点と VLAN が分かります。'] },
      { head: 'デュアルスタックの落とし穴: IPv6 側にポリシーが無いと素通りする', tone: 'r', h: 230, draw: (x, y) => { const pc = node(x + 60, y + 90, 'pc', 'PC', { sub: 'IPv6 を優先' }), fw = node(x + 240, y + 90, 'fw', 'FW / ACL'), sv = node(x + 420, y + 90, 'server', 'サーバ');
        return pc.s + fw.s + sv.s + ln(pc, fw) + ln(fw, sv) + K.side(pc.x + 24, pc.y, sv.x - 20, sv.y, { c: 'r', off: -40, label: 'IPv6（ポリシーなし → 素通り）', trim: [4, 4] }) + K.side(pc.x + 24, pc.y, fw.x - 30, fw.y, { c: 'g', off: -14, label: 'IPv4（ACL で制御）', trim: [4, 4] }); },
        note: ['IPv4 と同等の IPv6 ポリシーを入れます。', '不正な RA 対策に RA Guard / DHCPv6 Guard。', 'ICMPv6 を全部止めると近隣探索（ND）と Path MTU Discovery が動かないので、必要なタイプは許可します。'] },
    ]) }],
  });
})();
