// 教材: 冗長化・可用性
(function () {
  const { svg, steps, seq, t, box, line, arrow, wire, num, note, dev, pkt, table, term, callout, zone, bar, ok, ng, panels, C } = NW.K;

  // ---------------------------------------------------------------- FHRP
  const vip = svg(720, 300, `
    ${dev(220, 50, 'l3', 'CORE1', { sub: '10.1.10.2 / priority 110' })}${dev(500, 50, 'l3', 'CORE2', { sub: '10.1.10.3 / priority 100' })}
    ${box(270, 114, 180, 40, ['仮想 IP 10.1.10.1', '（仮想 MAC 付き）'], { c: 'p', bold: true, size: 12 })}
    ${wire(288, 90, 322, 114, { c: 'p', dash: true })}${wire(432, 90, 398, 114, { c: 'p', dash: true })}
    ${box(150, 10, 80, 20, 'Active', { c: 'g', size: 11, bold: true })}${box(510, 10, 80, 20, 'Standby', { c: 'k', size: 11, bold: true })}
    ${arrow(256, 44, 464, 44, { c: 'k', start: true, label: 'Hello（3 秒ごと）', size: 11 })}
    ${[0, 1, 2].map(i => dev(220 + i * 140, 210, 'pc', `PC-${i + 1}`, { sub: 'GW = 10.1.10.1' }) + wire(220 + i * 140, 188, 360, 154, { c: 'k' })).join('')}
    ${t(20, 290, 'PC の GW には実機の IP ではなく仮想 IP を設定します。今 Active の機器がこの仮想 IP 宛ての通信を受け持ちます。', { size: 12 })}`, '仮想 IP を 2 台で受け持つ');

  const fail = svg(720, 260, `
    ${(() => { const X = s => 60 + s * 50; let s = `<line x1="60" y1="90" x2="${X(12)}" y2="90" stroke="${C.sub}"/>`;
      for (let i = 0; i <= 12; i++) s += `<line x1="${X(i)}" y1="86" x2="${X(i)}" y2="94" stroke="${C.sub}"/>` + t(X(i), 110, i + 's', { size: 10, anchor: 'middle', fill: C.sub });
      [0, 3].forEach(i => { s += box(X(i) - 14, 40, 28, 20, 'H', { c: 'g', size: 10, bold: true }); });
      s += t(X(4.2), 36, 'CORE1 停止', { size: 12, bold: true, fill: C.red }) + `<line x1="${X(4.2)}" y1="40" x2="${X(4.2)}" y2="90" stroke="${C.red}" stroke-width="2"/>`;
      [6, 9].forEach(i => { s += box(X(i) - 14, 40, 28, 20, '✕', { c: 'r', size: 10, bold: true }); });
      s += `<rect x="${X(4.2)}" y="64" width="${X(13) - X(4.2)}" height="14" fill="#fee2e2"/>` + t(X(8.6), 75, '通信断（最後の Hello から Hold 10 秒）', { size: 11, anchor: 'middle', fill: C.red, bold: true });
      s += `<line x1="${X(13)}" y1="40" x2="${X(13)}" y2="90" stroke="${C.green}" stroke-width="2"/>` + t(X(13) - 4, 36, 'CORE2 が Active に', { size: 12, bold: true, fill: C.green, anchor: 'end' });
      return s; })()}
    ${note(20, 130, 680, ['Standby は Hello が Hold time（既定 10 秒）届かないと、相手が落ちたと判断して Active になります。', 'その間は PC の通信が止まります。タイマを短くする（Hello 1 秒 / Hold 3 秒）か、', 'BFD と組み合わせると切替時間を短くできます。', '機器が完全に止まらず「Hello は出ているが転送できない」障害には気付けない点にも注意します。'])}`, 'Active が落ちたときの切替');

  const preempt = (() => {
    const P = panels(3, { y: 4, h: 214, heads: ['① 通常', '② CORE1 故障', '③ CORE1 復旧'], tones: ['k', 'r', 'a'] });
    const role = (x, y, r) => box(x - 34, y, 68, 20, r, { c: { Active: 'g', Standby: 'k', 停止: 'r' }[r], size: 11, bold: true });
    let s = P.s;
    [['Active', 'Standby'], ['停止', 'Active']].forEach(([r1, r2], i) => {
      const x = P.xs[i], A = x + 54, B = x + 154;
      s += dev(A, 76, 'l3', 'CORE1', { sub: 'priority 110' }) + dev(B, 76, 'l3', 'CORE2', { sub: 'priority 100' });
      s += role(A, 136, r1) + role(B, 136, r2);
      if (i === 1) s += ng(A, 76);
      s += t(x + P.w / 2, 192, ['CORE1 が Active', '!CORE2 が引き継ぐ'][i], { size: 11, anchor: 'middle', bold: true, fill: [C.ink, C.red][i] });
    });
    // ③ は preempt の有無で結果が分かれる
    const x = P.xs[2], A = x + 54, B = x + 154;
    s += `<line x1="${x}" y1="118" x2="${x + P.w}" y2="118" stroke="${C.line}"/>`;
    [[34, 'preempt なし', 'Standby', 'Active', '!設計と違う機器が Active'], [126, 'preempt あり', 'Active', 'Standby', '設計どおり CORE1 に戻る']].forEach(([y, h, r1, r2, msg]) => {
      s += t(x + 10, y + 12, h, { size: 11, bold: true }) + t(A, y + 32, 'CORE1', { size: 11, anchor: 'middle', bold: true }) + t(B, y + 32, 'CORE2', { size: 11, anchor: 'middle', bold: true });
      s += role(A, y + 38, r1) + role(B, y + 38, r2) + t(x + P.w / 2, y + 76, msg, { size: 11, anchor: 'middle', bold: true, fill: msg.startsWith('!') ? C.red : C.green });
    });
    return svg(720, 290, s + note(20, 230, 680, ['priority が高くても、preempt がないと「後から来た方」は Active を取り返しません。', '復旧直後はルーティングがまだ整っていないことがあるので、preempt delay（例: 60 秒）を付けるのが普通です。']), 'priority と preempt');
  })();

  const align = svg(720, 300, `
    ${t(180, 14, '✕ STP ルートと HSRP Active が別', { bold: true, fill: C.red, anchor: 'middle' })}${t(540, 14, '✓ 同じ機器にそろえる', { bold: true, fill: C.green, anchor: 'middle' })}
    ${dev(100, 70, 'l3', 'CORE1')}${dev(260, 70, 'l3', 'CORE2')}${t(100, 44, 'STP ルート', { size: 11, anchor: 'middle', fill: C.sub })}${t(260, 44, 'HSRP Active', { size: 11, anchor: 'middle', fill: C.sub })}${dev(180, 210, 'switch', 'ACC')}
    ${wire(130, 64, 230, 64, { c: 'k', w: 2 })}${wire(122, 110, 168, 196, { c: 'k', w: 2 })}${wire(238, 110, 192, 196, { c: 'k', dash: true })}${t(240, 150, 'ブロック', { size: 11, fill: C.red })}
    ${arrow(176, 186, 134, 112, { c: 'r', w: 2.5 })}${arrow(130, 74, 228, 74, { c: 'r', w: 2.5 })}
    ${t(180, 272, 'PC → CORE1 → CORE2（GW）と遠回り', { anchor: 'middle', size: 12, fill: C.red })}
    <line x1="360" y1="20" x2="360" y2="290" stroke="${C.line}"/>
    ${dev(460, 70, 'l3', 'CORE1')}${dev(620, 70, 'l3', 'CORE2')}${t(460, 44, 'STP ルート + Active', { size: 11, anchor: 'middle', fill: C.sub })}${t(620, 44, '予備', { size: 11, anchor: 'middle', fill: C.sub })}${dev(540, 210, 'switch', 'ACC')}
    ${wire(490, 64, 590, 64, { c: 'k', w: 2 })}${wire(482, 110, 528, 196, { c: 'g', w: 2.5 })}${wire(598, 110, 552, 196, { c: 'k', dash: true })}
    ${arrow(536, 186, 494, 112, { c: 'g', w: 2.5 })}
    ${t(540, 272, 'PC → CORE1（GW）とまっすぐ', { anchor: 'middle', size: 12, fill: C.green })}`, 'STP のルートと HSRP の Active をそろえる');

  // ---------------------------------------------------------------- トラッキング
  const trackp = (() => {
    const P = panels(3, { y: 4, h: 230, heads: ['① 平常', '② WAN 断（トラッキングなし）', '③ WAN 断（トラッキングあり）'], tones: ['k', 'r', 'g'] });
    const st = [['Active 110', 'Standby 100', 'a'], ['Active 110', 'Standby 100', 'a'], ['Standby 90', 'Active 100', 'b']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const [s1, s2, act] = st[i], A = x + 52, B = x + 156;
      s += dev(A, 66, 'router', 'R1', { sub: s1 }) + dev(B, 66, 'router', 'R2', { sub: s2 });
      s += dev(A, 168, 'isp', 'ISP-A') + dev(B, 168, 'isp', 'ISP-B');
      s += i === 0 ? wire(A, 112, A, 154) : wire(A, 112, A, 154, { c: 'r', dash: true }) + ng(A, 133);
      s += wire(B, 112, B, 154);
      // PC からの通信がどこへ行くか
      if (i === 0) s += arrow(A + 14, 114, A + 14, 150, { c: 'g', w: 3 });
      if (i === 1) s += t(A + 14, 138, '捨てられる', { size: 11, bold: true, fill: C.red });
      if (i === 2) s += arrow(B - 14, 114, B - 14, 150, { c: 'g', w: 3 });
      s += t(x + P.w / 2, 224, ['通信は R1 → ISP-A', '!R1 が Active のまま', 'R2 が Active → ISP-B'][i], { size: 11, anchor: 'middle', bold: true, fill: [C.ink, C.red, C.green][i] });
    });
    return svg(720, 310, s + note(20, 244, 680, ['トラッキングがないと、R1 は LAN 側が元気なので Active のまま。PC の通信は R1 に来て、', '!行き先がなく捨てられます（ブラックホール）。track で WAN 断を見て priority を下げます。']), '上流の障害を FHRP に伝える');
  })();

  const sla = svg(720, 300, `
    ${dev(100, 60, 'router', 'R1')}${dev(400, 60, 'isp', 'ISP 網')}${dev(640, 60, 'server', '監視先', { sub: '8.8.8.8 など' })}
    ${wire(130, 60, 370, 60, { w: 2 })}${wire(430, 60, 620, 60, { w: 2 })}
    ${arrow(130, 44, 616, 44, { c: 'b', label: 'IP SLA: 5 秒ごとに ping', size: 11 })}
    ${steps([[1, 'ip sla 1: icmp-echo 8.8.8.8 / frequency 5', '一定間隔で到達確認をする'], [2, 'track 10 ip sla 1 reachability', '応答が無くなったら track が Down'], [3, '使い道: HSRP の priority を下げる / 経路を消す', 'ip route 0.0.0.0 0.0.0.0 ISP-A track 10 → Down なら経路が消え、予備の経路に替わる']], { y: 118, gap: 56 })}`, 'IP SLA — その先まで届くかを確かめる');

  const bfd = svg(720, 260, `
    ${(() => { const X = ms => 140 + ms / 40000 * 460; let s = '';
      [['OSPF 既定', 40000, 'k', 'Dead 40 秒'], ['OSPF 短縮', 4000, 'a', 'Dead 4 秒'], ['BFD', 900, 'g', '300ms × 3 = 0.9 秒']].forEach(([n, ms, c, l], i) => {
        const y = 20 + i * 52; s += t(20, y + 20, n, { bold: true }) + `<rect x="140" y="${y}" width="${Math.max(X(ms) - 140, 6)}" height="30" rx="3" fill="${NW.K.C[{ k: 'grayL', a: 'amberL', g: 'greenL' }[c]]}" stroke="${NW.K.C[{ k: 'gray', a: 'amber', g: 'green' }[c]]}"/>` + t(Math.max(X(ms), 150) + 8, y + 20, l, { size: 12, bold: true });
      }); return s; })()}
    ${note(20, 180, 680, ['BFD は「生きているか」だけを短い間隔で確かめる専用の仕組みで、OSPF・BGP・スタティックに知らせます。', '光の途中の中継装置の故障など、ポートがリンクダウンしない障害でも速く気付けます。'])}`, 'BFD — 障害の検知を 1 秒以下に');

  const tdesign = svg(720, 250, `
    ${table(20, 6, [160, 250, 270], [
      ['何を見るか', '気付ける障害', '気付けない障害'],
      ['インターフェース', '自分のポートのリンクダウン', 'ISP 網の中の障害、対向の故障'],
      ['経路の有無', 'ルーティングで消えた経路', '経路はあるが転送できない'],
      ['IP SLA（到達確認）', 'その先の宛先まで届かない', '監視先そのものの故障（誤検知）'],
    ], { rh: 34, size: 11 })}
    ${note(20, 158, 680, ['監視先は「止まると困る先」で、かつ安定している所を選び、1 か所だけに頼らないようにします。', '切り替わりと戻りを繰り返さないよう、戻りには遅延（delay up 60）を付けます。'])}`, '何を見て切り替えるか');

  // ---------------------------------------------------------------- 収束時間
  const phases = svg(720, 250, `
    ${bar(20, 40, 680, 46, [[0.55, 'r', '① 検知（Hold / Dead 待ち）'], [0.2, 'a', '② 判断・計算'], [0.25, 'b', '③ 反映（表の書き換え）']])}
    ${t(20, 28, '障害発生', { size: 12, bold: true, fill: C.red })}${t(700, 28, '通信回復', { size: 12, bold: true, fill: C.green, anchor: 'end' })}
    ${note(20, 110, 680, ['切替時間の大半は「① 気付くまで」です。Hello と Hold のタイマでほぼ決まります。', '② は STP の再計算や OSPF の SPF 計算、③ はルーティング表・MAC テーブル・ARP の書き換えです。', 'リンクダウンで気付ける障害は ① がほぼ 0 秒、気付けない障害はタイマ切れまで待つ、という差があります。', '!リンクダウンしない障害（途中の装置故障など）を想定に入れて見積もります。'])}`, '切替時間 = 検知 + 計算 + 反映');

  const timers = svg(720, 300, `
    ${table(20, 6, [180, 170, 150, 180], [
      ['仕組み', 'Hello / 検知タイマ', '切替の目安', 'メモ'],
      ['STP（802.1D）', '2 / 20 + 15 + 15 秒', '30〜50 秒', '今は使わない'],
      ['RSTP', 'Hello 2 秒 × 3', '1〜数秒', 'リンクダウンなら即時'],
      ['HSRP / VRRP（既定）', '3 / 10 秒（VRRP 1/3.6）', '約 10 秒', '短縮可能'],
      ['HSRP（短縮）', '1 / 3 秒', '約 3 秒', ''],
      ['OSPF（既定）', '10 / 40 秒', '約 40 秒', 'リンクダウンなら即時'],
      ['BGP（既定）', '60 / 180 秒', '最大 3 分', 'eBGP の対向障害'],
      ['BFD', '300ms × 3', '1 秒以下', '他の仕組みに通知'],
    ], { rh: 30, size: 11 })}`, '代表的なタイマ');

  const measure = svg(720, 290, `
    ${term(20, 0, 420, ['#C:\\> ping -t 10.1.20.21（1 秒間隔）', '10.1.20.21 からの応答: 時間=1ms', '10.1.20.21 からの応答: 時間=1ms', '!要求がタイムアウトしました。', '!要求がタイムアウトしました。', '!要求がタイムアウトしました。', '10.1.20.21 からの応答: 時間=2ms', '...', '#パケット数: 送信 = 300、受信 = 297、損失 = 3'], { size: 11 })}
    ${note(460, 0, 240, ['1 秒間隔で 3 個落ちた', '→ 通信断は約 3 秒', '', '想定（見積もり）と比べ', '合否を判定する'])}
    ${note(20, 180, 680, ['切替試験では、事前に「何秒で切り替わるはずか」を計算しておき、実測と比べます。', '戻り（切り戻し）も同じように測ります。preempt で戻るときにも数秒止まることがあります。', 'より細かく測るには 0.1 秒間隔の ping やトラフィックジェネレータを使います。'])}`, '切替時間を実測する');

  NW.addLearn({
    'ha-fhrp': {
      lead: 'HSRP / VRRP は 2 台のルータで 1 つの仮想 IP を受け持ち、片方が落ちても PC の GW を変えずに通信を続けさせる仕組みです。',
      secs: [
        { h: '仮想 IP', fig: vip, body: `<p>PC は GW を 1 つしか設定できません。その GW を「2 台のうち元気な方」が受け持つのが FHRP です。</p><p>2 台は Hello を送り合い、priority が高い方が Active になります。</p>` },
        { h: '切替の流れ', fig: fail, body: `<p>Active が落ちると、Standby は Hold time が切れるのを待ってから Active になります。待っている間は通信が止まります。</p><p>Active になった機器は Gratuitous ARP を出し、スイッチの MAC テーブルを書き換えます。</p>` },
        { h: 'priority と preempt', fig: preempt, body: `<p>preempt は「自分の方が priority が高ければ Active を取り返す」設定です。設計で決めた機器に戻したい場合は必要です。</p><p class="pt">取り返すときにも一瞬切れるので、業務時間中に戻したくないときはあえて preempt を付けない設計もあります。</p>` },
        { h: 'STP とそろえる', fig: align, body: `<p>L2 の中心（STP ルート）と L3 の出口（HSRP Active）が別の機器だと、通信が余計な線を通ります。VLAN ごとに両方を同じ機器にそろえます。</p>` },
      ],
      cmds: [
        ['show standby brief', 'グループごとの状態（Active / Standby）、priority、preempt（P）、仮想 IP'],
        ['show standby Vlan10', 'タイマ、Active / Standby の機器、状態の変化回数'],
        ['show vrrp brief', 'VRRP の場合'],
        ['standby 10 priority 110 / standby 10 preempt delay minimum 60', 'priority と preempt（60 秒待ってから取り返す）'],
      ],
      pitfalls: [
        'priority を上げたのに preempt がなく、Active が移らない。',
        '2 台でグループ番号や仮想 IP が違い、両方が Active になる。',
        'トラッキングを入れておらず、上流が落ちても切り替わらない（トラッキングの教材を参照）。',
      ],
    },
    'ha-track': {
      lead: '冗長の仕組みは、自分のポートの状態しか知りません。上流の障害や「その先まで届くか」をトラッキングや IP SLA で見せて、切替の判断に使います。',
      secs: [
        { h: '上流の障害を伝える', fig: trackp, body: `<p>R1 の WAN が切れても、HSRP の Hello は LAN 側でやり取りできるので R1 は Active のままです。WAN のインターフェースを track し、落ちたら priority を下げて R2 に譲らせます。</p>` },
        { h: 'IP SLA', fig: sla, body: `<p>ISP の網の中で障害が起きると、自分のポートは up のままです。IP SLA で先の宛先に ping を送り続け、届かなくなったら経路を消すか priority を下げます。</p><p>フローティングスタティック（AD を大きくした予備のスタティック）と組み合わせるのが定番です。</p>` },
        { h: 'BFD', fig: bfd, body: `<p>OSPF や BGP の Hello は数十秒単位なので、気付くのが遅れます。BFD は数百ミリ秒間隔で確認し、落ちたらすぐルーティングに知らせます。</p><p>両端で設定が必要で、対向の機器（ISP 側）も対応している必要があります。</p>` },
        { h: '何を見て切り替えるか', fig: tdesign, body: `<p>見るものによって、気付ける障害が違います。要件（どの障害で何秒以内に切り替えたいか）から選びます。</p>` },
      ],
      cmds: [
        ['show track brief', 'track の状態（Up / Down）と、何を見ているか'],
        ['show ip sla statistics', 'IP SLA の最新の結果と成功・失敗の回数'],
        ['show bfd neighbors', 'BFD の相手と状態、間隔'],
        ['standby 10 track 10 decrement 20', 'track 10 が Down になったら priority を 20 下げる'],
      ],
      pitfalls: [
        'decrement の値が小さく、下げても Standby の priority を下回らない（110 − 5 = 105 > 100）。',
        'IP SLA の監視先が 1 か所で、その機器のメンテナンスで切替が起きる。',
        '戻りの遅延を付けず、回線が不安定なときに切替を繰り返す（フラップ）。',
      ],
    },
    'ha-converge': {
      lead: '切替時間は「気付くまで」「計算」「反映」の合計で、ほとんどは気付くまでのタイマで決まります。設計時に見積もり、試験で実測して比べます。',
      secs: [
        { h: '切替時間の内訳', fig: phases, body: `<p>リンクダウンを伴う障害（ケーブルを抜く）と、伴わない障害（機器のハングや途中の装置の故障）で、検知時間が大きく違います。</p><p class="pt">試験でケーブルを抜くだけでは、リンクダウンしない障害の切替時間は分かりません。</p>` },
        { h: '代表的なタイマ', fig: timers, body: `<p>既定値のままだと、OSPF は 40 秒、BGP は 3 分かかることがあります。要件（例: 切替 5 秒以内）を満たすには、タイマの短縮か BFD が必要です。</p><p>短くしすぎると、少しの遅延で誤って切り替わるので、CPU 負荷と合わせて決めます。</p>` },
        { h: '実測する', fig: measure, body: `<p>連続 ping の落ちた数 × 間隔で、通信が止まった時間が分かります。</p><p>どこから・どこへ ping するかで結果が変わるので、ユーザの通信と同じ経路で測ります。</p>` },
      ],
      cmds: [
        ['ping 10.1.20.21 repeat 10000 timeout 1', 'IOS から連続 ping（落ちた数を数える）'],
        ['ping -t 10.1.20.21', 'Windows の連続 ping'],
        ['show ip ospf interface Gi0/0 | include Timer', 'OSPF の Hello / Dead タイマ'],
        ['show standby | include time', 'HSRP のタイマ'],
      ],
      pitfalls: [
        '片側だけタイマを変える。OSPF は Hello / Dead が違うと隣接が上がりません。',
        '切替試験を「ケーブル抜線」だけで済ませる。',
        '戻り（切り戻し）の時間を測らない。',
      ],
    },
  });
})();
