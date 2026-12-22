// 教材: ネットワークサービス
(function () {
  const { svg, steps, seq, t, box, line, arrow, wire, num, note, dev, pkt, table, term, termAt, termMark, callout, zone, bar, ok, ng, panels, side, C } = NW.K;

  // ---------------------------------------------------------------- DHCP
  const dora = svg(720, 290, `
    ${seq([['PC', 160, 'k'], ['DHCP サーバ', 560, 'b']], [
      ['PC', 'DHCP サーバ', '① Discover（ブロードキャスト）: アドレスの要求', 'r'],
      ['DHCP サーバ', 'PC', '② Offer: 10.1.10.51 を提示（GW 10.1.10.1、DNS 10.1.99.53）', 'g'],
      ['PC', 'DHCP サーバ', '③ Request（ブロードキャスト）: 10.1.10.51 を要求', 'r'],
      ['DHCP サーバ', 'PC', '④ Ack: 割り当てを確定（リース 8 日）', 'g'],
    ], { y: 6, gap: 44 })}
    ${note(20, 222, 680, ['頭文字を取って DORA。Discover はブロードキャストなので、ルータを越えられません（→ リレー）。', 'PC が 169.254.x.x になっていたら、Offer が届いていない（DHCP 失敗）という意味です。'])}`, 'DHCP の 4 つのやり取り（DORA）');

  const relay = svg(720, 300, `
    ${dev(90, 80, 'pc', 'PC', { sub: 'VLAN 10' })}${dev(350, 80, 'l3', 'L3 スイッチ', { sub: 'Vlan10 10.1.10.1' })}${dev(620, 80, 'server', 'DHCP サーバ', { sub: '10.1.99.10（別 VLAN）' })}
    ${wire(114, 80, 316, 80)}${wire(384, 80, 600, 80)}
    ${arrow(120, 60, 310, 60, { c: 'r', label: 'Discover（ブロードキャスト）' })}
    ${arrow(390, 60, 596, 60, { c: 'b', label: 'ユニキャストで転送' })}
    ${box(250, 134, 200, 44, ['ip helper-address 10.1.99.10', 'giaddr = 10.1.10.1 を付ける'], { c: 'a', size: 11, bold: true })}
    ${note(20, 186, 680, ['L3 スイッチの SVI（PC 側）に helper-address を入れると、ブロードキャストをサーバ宛てに転送します。', 'サーバは giaddr（転送元の SVI の IP）を見て、どのスコープ（10.1.10.0/24）から払い出すかを決めます。', '!新しい VLAN を作ったときの helper-address 忘れが、DHCP 障害で一番多い原因です。'])}`, 'DHCP リレー（別の VLAN のサーバに転送する）');

  const scope = svg(720, 260, `
    ${table(20, 6, [200, 240, 240], [
      ['項目', '例', '間違えると'],
      ['ネットワーク', '10.1.10.0/24', '払い出されない'],
      ['範囲 / 除外', '.50 〜 .250（.1〜.49 は除外）', '固定 IP の機器と重複'],
      ['ゲートウェイ（option 3）', '10.1.10.1', '!外に出られない'],
      ['DNS（option 6）', '10.1.99.53', '!名前が引けない'],
      ['リース期間', '8 日（ゲストは短く）', '枯渇・アドレス不足'],
    ], { rh: 30, size: 11 })}
    ${note(20, 196, 680, ['IP は取れるのに Web が見られないときは、配られた GW と DNS が正しいか（ipconfig /all）を確認します。'])}`, 'スコープの中身');

  // ---------------------------------------------------------------- DNS
  const resolve = svg(720, 330, `
    ${dev(70, 150, 'pc', 'PC')}${dev(240, 150, 'server', '社内 DNS', { sub: 'キャッシュ' })}
    ${dev(470, 40, 'server', 'ルート（.）')}${dev(470, 150, 'server', '.jp の DNS')}${dev(470, 260, 'server', 'example.co.jp', { sub: '権威 DNS' })}
    ${arrow(94, 144, 218, 144, { c: 'b', label: '①' })}${arrow(262, 130, 448, 46, { c: 'k', label: '②', lx: -10 })}${arrow(262, 148, 448, 148, { c: 'k', label: '③' })}${arrow(262, 166, 448, 250, { c: 'k', label: '④', lx: -10 })}
    ${arrow(218, 162, 94, 162, { c: 'g', label: '⑤ 203.0.113.10', ly: 18 })}
    ${note(540, 100, 170, ['① www.example.co.jp は？', '②③ 上から順に聞いて、', '　 担当を教わる', '④ 担当が答える', '⑤ 覚えて（キャッシュ）', '　 PC に返す'])}`, '名前解決の流れ');

  const ttl = svg(720, 270, `
    ${(() => { const X = h => 60 + h * 50; let s = `<line x1="60" y1="120" x2="${X(12)}" y2="120" stroke="${C.sub}"/>`;
      for (let i = 0; i <= 12; i++) s += `<line x1="${X(i)}" y1="116" x2="${X(i)}" y2="124" stroke="${C.sub}"/>` + t(X(i), 140, i + 'h', { size: 10, anchor: 'middle', fill: C.sub });
      s += box(X(0), 60, X(4) - X(0), 30, '社内 DNS: 旧 IP のまま（TTL 4h）', { c: 'a', size: 11 });
      s += `<path d="M${X(1)},40 V58 M${X(1)},92 V120" stroke="${C.red}" stroke-width="2"/>` + t(X(1) + 4, 36, 'ここで新 IP に変更', { size: 11, bold: true, fill: C.red });
      s += box(X(4), 60, X(12) - X(4), 30, '新 IP を引き直す', { c: 'g', size: 11 });
      s += `<rect x="${X(1)}" y="96" width="${X(4) - X(1)}" height="14" fill="#fee2e2"/>` + t((X(1) + X(4)) / 2, 107, '旧 IP に行き続ける 3 時間', { size: 11, anchor: 'middle', fill: C.red, bold: true });
      return s; })()}
    ${note(20, 160, 680, ['キャッシュした答えは TTL の間そのまま使われます。権威 DNS を変えても、すぐには全員に届きません。', '移行では、数日前に TTL を短く（例: 300 秒）しておき、切替後に元に戻します。', 'PC 自身もキャッシュを持つので、確認のときは ipconfig /flushdns で消してから nslookup します。'])}`, 'TTL とキャッシュ');

  const rr = svg(720, 250, `
    ${table(20, 6, [100, 240, 340], [
      ['種類', '例', '意味'],
      ['A', 'www → 203.0.113.10', '名前から IPv4 アドレス'],
      ['AAAA', 'www → 2001:db8::10', '名前から IPv6 アドレス'],
      ['CNAME', 'portal → www.example.co.jp', '別名（本当の名前を引き直す）'],
      ['MX', 'example.co.jp → mail.example.co.jp', 'メールの受け取り先'],
      ['PTR', '203.0.113.10 → www', 'IP から名前（逆引き）。ログの表示などで使う'],
    ], { rh: 32, size: 11, mono: [1] })}`, 'よく使うレコード');

  // ---------------------------------------------------------------- NTP
  const strat = svg(720, 280, `
    ${box(270, 10, 180, 36, 'GPS・原子時計（stratum 0）', { c: 'k', size: 11, bold: true })}
    ${box(270, 70, 180, 36, '公開 NTP サーバ（stratum 1）', { c: 'k', size: 11, bold: true })}
    ${box(270, 130, 180, 36, '社内 NTP / コア（stratum 2）', { c: 'b', size: 11, bold: true })}
    ${[0, 1, 2, 3].map(i => box(80 + i * 150, 200, 120, 32, ['SW / ルータ / FW', '/ サーバ'][0], { c: 'k', size: 11 }) + wire(360, 166, 140 + i * 150, 200, { c: 'k' })).join('')}
    ${arrow(360, 46, 360, 68, { c: 'k' })}${arrow(360, 106, 360, 128, { c: 'k' })}
    ${t(20, 260, '数字が小さいほど元の時計に近い。全機器が同じ社内 NTP を参照します（その機器は stratum 3 になる）。', { size: 12 })}`, 'NTP の階層（stratum）');

  const skew = svg(720, 260, `
    ${table(20, 6, [140, 150, 390], [
      ['機器', 'ログの時刻', 'ログ'],
      ['CORE1', '10:15:02', '%LINK-3-UPDOWN: Gi1/0/1, changed state to down'],
      ['FW1（7 分ずれ）', '10:08:40', '%ASA-6-302014: Teardown TCP connection ...'],
      ['ACC3', '10:15:03', '%SPANTREE-2-TOPO_CHANGE ...'],
    ], { rh: 32, size: 11, hl: (i, j) => i === 2 && j === 1 ? 'r' : null })}
    ${note(20, 150, 680, ['本当は同じ時刻の出来事なのに、FW のログだけ 7 分前に見えます。', '!時刻がずれていると、ログを並べて原因を追う（突き合わせる）ことができません。', '証明書・認証（Kerberos など）も時刻のずれで失敗することがあります。'])}`, '時刻がずれていると何が困るか');

  const ntL = ['#SW1# show ntp status', '!Clock is synchronized, stratum 3, reference is 10.1.99.123', 'nominal freq is 286.1023 Hz, actual freq is 286.1028 Hz', 'reference time is E8C2A1F3.1C2B (10:15:31.110 JST Fri Dec 18 2026)', 'clock offset is 0.4211 msec, root delay is 2.10 msec'];
  const ntA = termAt(20, 0, 11);  // 語に下線、線は行の高さで右の説明へ水平に（NW.K.termMark）
  const ntpst = svg(720, 230, `
    ${term(20, 0, 470, ntL, { size: 11 })}
    ${termMark(ntA, ntL[1], 1, 9, 21, 'synchronized なら同期済み', { to: 500, bold: true, fill: C.green, color: C.green, sub: 'unsynchronized は未同期', subFill: C.red })}
    ${termMark(ntA, ntL[4], 4, 0, 27, 'offset = ずれ（ms）', { to: 500 })}
    ${note(20, 118, 680, ['show ntp associations で参照先の一覧も見られます（* が付いている相手と同期中）。', '同期しないときは、NTP サーバへの到達性（UDP 123）と、ACL・認証の設定を確認します。', '時刻を合わせたら、ログに付く時刻の形式（service timestamps log datetime msec localtime）もそろえます。'])}`, '同期の確認');

  // ---------------------------------------------------------------- 無線
  const ch24 = svg(720, 270, `
    ${(() => { /* 1 チャネル 5MHz、20MHz 幅 = 左右 2 チャネル分（84px） */ const X = c => 104 + (c - 1) * 42; let s = `<line x1="20" y1="170" x2="700" y2="170" stroke="${C.sub}"/>`;
      for (let c = 1; c <= 13; c++) s += t(X(c), 188, String(c), { size: 11, anchor: 'middle', fill: C.sub });
      [1, 6, 11].forEach(c => { s += `<path d="M${X(c) - 84},170 Q${X(c)},40 ${X(c) + 84},170" fill="${c === 1 ? '#dbeafe' : c === 6 ? '#dcfce7' : '#fef3c7'}" fill-opacity="0.8" stroke="${c === 1 ? C.blue : c === 6 ? C.green : C.amber}" stroke-width="2"/>` + t(X(c), 100, 'ch ' + c, { size: 13, anchor: 'middle', bold: true }); });
      s += `<path d="M${X(3) - 84},170 Q${X(3)},60 ${X(3) + 84},170" fill="none" stroke="${C.red}" stroke-width="2" stroke-dasharray="5 3"/>` + t(X(3), 62, 'ch 3 ✕', { size: 12, anchor: 'middle', bold: true, fill: C.red });
      return s; })()}
    ${note(20, 204, 680, ['2.4GHz 帯は 1 つのチャネルが約 20MHz 幅で、隣同士が重なります。重ならないのは 1・6・11 の 3 つだけ。', '5GHz 帯は重ならないチャネルが多く、企業の無線は 5GHz（と 6GHz）を中心に設計します。'])}`, '2.4GHz 帯のチャネル');

  const cells = svg(720, 300, `
    ${[[1, 0, 0], [6, 1, 0], [11, 2, 0], [11, 0.5, 1], [1, 1.5, 1], [6, 2.5, 1]].map(([c, cx, cy]) => { const x = 140 + cx * 150, y = 90 + cy * 110; const col = c === 1 ? ['#dbeafe', C.blue] : c === 6 ? ['#dcfce7', C.green] : ['#fef3c7', C.amber]; return `<circle cx="${x}" cy="${y}" r="80" fill="${col[0]}" fill-opacity="0.55" stroke="${col[1]}"/>` + dev(x, y - 6, 'ap', '') + t(x, y + 26, 'ch ' + c, { size: 12, anchor: 'middle', bold: true }); }).join('')}
    ${note(560, 40, 150, ['隣の AP とは', '違うチャネルにする', '同じチャネルが近いと', '譲り合って遅くなる'])}`, 'AP の配置とチャネル');

  const wlc = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 280, heads: ['① AP1 につながっている', '② AP2 の近くへ移動した'], tones: ['b', 'g'] });
    const msg = [['PC は AP1 経由で SSID corp に', 'つながり（VLAN 20）、', 'IP 10.1.20.15 を持っている。'], ['電波の強い AP2 につなぎ替える。', 'SSID・VLAN が同じなので、IP は', '10.1.20.15 のまま。通信は続く。', 'AP の切替は WLC がまとめて管理する。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i], W = x + 200, A1 = x + 80, A2 = x + 320, pc = i === 0 ? A1 : A2;
      s += dev(W, y + 62, 'server', 'WLC') + dev(A1, y + 130, 'ap', 'AP1') + dev(A2, y + 130, 'ap', 'AP2');
      s += wire(W - 24, y + 76, A1 + 12, y + 112, { c: 'k', dash: true }) + wire(W + 24, y + 76, A2 - 12, y + 112, { c: 'k', dash: true });
      // PC と AP の間は無線（青の点線）。② は元の位置を薄く残し、移動を矢印で示す
      s += dev(pc, y + 232, 'pc', 'PC') + wire(pc, y + 172, pc, y + 208, { c: 'b', dash: true, w: 2 });
      s += t(pc + 34, y + 236, 'IP 10.1.20.15', { size: 12, bold: true, fill: C.blue });
      if (i === 1) s += `<g opacity="0.3">${dev(A1, y + 232, 'pc', '')}</g>` + arrow(A1 + 34, y + 228, A2 - 36, y + 228, { c: 'k', dash: true, label: '移動', size: 11 });
      s += note(x + 420, y + 50, 250, msg[i]);
    });
    return svg(720, 2 * 280 + 24 + 8, s, 'WLC とローミング');
  })();

  // ---------------------------------------------------------------- QoS
  const mark = svg(720, 290, `
    ${dev(80, 80, 'phone', 'IP 電話')}${dev(80, 190, 'pc', 'PC')}${dev(330, 135, 'switch', 'アクセススイッチ', { sub: '信頼の境界' })}${dev(600, 135, 'router', 'WAN ルータ')}
    ${wire(110, 80, 296, 128)}${wire(104, 190, 296, 142)}${wire(366, 135, 570, 135)}
    ${t(170, 80, 'DSCP EF（46）', { size: 11, fill: C.red, bold: true })}${t(170, 200, 'DSCP 0（ベストエフォート）', { size: 11, fill: C.sub, bold: true })}
    ${pkt(400, 60, [['IP', 50, 'k'], ['DSCP=EF', 90, 'b'], ['…', 60, 'k']], { size: 11 })}
    ${note(20, 234, 680, ['入口（アクセススイッチ）で種類を見分けて DSCP 値を付け、その先の機器はその値で扱いを決めます。'])}`, '分類とマーキング');

  const queue = svg(720, 290, `
    ${t(20, 14, 'WAN ルータの出口（100M）', { bold: true })}
    ${box(40, 40, 220, 34, '音声 EF（優先キュー: 先に出す）', { c: 'r', size: 11, bold: true })}
    ${box(40, 84, 220, 34, '業務アプリ AF31（帯域 40%）', { c: 'b', size: 11 })}
    ${box(40, 128, 220, 34, 'その他（残り）', { c: 'k', size: 11 })}
    ${[0, 1, 2].map(i => arrow(262, 57 + i * 44, 430, 100, { c: ['r', 'b', 'k'][i] })).join('')}
    ${box(430, 80, 100, 40, 'スケジューラ', { c: 'p', bold: true, size: 11 })}${arrow(530, 100, 660, 100, { c: 'k', w: 3, label: 'WAN' })}
    ${note(20, 186, 680, ['混んでいるときに、どの通信を先に出すか・どれだけ帯域を保証するかを決めます（LLQ / CBWFQ）。', '音声は量が少なく遅延とジッタに弱いので、優先キューに入れて先に出します。', '!優先キューに上限を付けないと、他の通信が出られなくなります。'])}`, 'キューイング（送信の順番と帯域の割り当て）');

  const bottle = svg(720, 270, `
    ${dev(80, 90, 'switch', 'LAN')}${dev(360, 90, 'router', 'WAN ルータ')}${dev(640, 90, 'isp', 'WAN')}
    ${wire(116, 90, 330, 90, { w: 8, c: 'b' })}${wire(390, 90, 610, 90, { w: 3, c: 'a' })}
    ${t(160, 76, '1G', { anchor: 'middle', bold: true, fill: C.blue })}${t(500, 70, '100M', { anchor: 'middle', bold: true, fill: C.amber })}
    ${[0, 1, 2, 3, 4].map(i => `<rect x="${310 - i * 12}" y="62" width="10" height="16" fill="#fca5a5"/>`).join('')}${t(290, 52, 'ここでキューがたまる', { anchor: 'middle', size: 12, bold: true, fill: C.red })}
    ${note(20, 170, 680, ['QoS が効くのは、出口が混んで待ち行列ができる場所（帯域の大きいリンクから小さいリンクへ出る所）です。', '空いている 1G の LAN だけに QoS を入れても、ほとんど変化はありません。', '試験では、帯域いっぱいの負荷をかけたうえで、音声の遅延・ジッタ・損失を測ります。'])}`, 'QoS が効く場所');

  // ---------------------------------------------------------------- LB
  const vipf = (() => {
    const P = panels(2, { dir: 'v', y: 4, h: 268, heads: ['① 3 台とも応答している', '② Web3 がヘルスチェックに応答しない'], tones: ['g', 'r'] });
    const msg = [['利用者は VIP（203.0.113.20:443）に', '接続する。LB は 3 台に振り分ける。'], ['!Web3 が応答しないので、LB は', '!Web3 を振り分け先から外す。', '残り 2 台に振り分ける。VIP は', '変わらないので利用者は気付かない。']];
    let s = P.s;
    P.xs.forEach((x, i) => {
      const y = P.ys[i], U = x + 60, L = x + 190, S = x + 340;
      s += dev(U, y + 140, 'cloud', '利用者') + dev(L, y + 140, 'lb', 'LB', { sub: 'VIP 203.0.113.20' }) + wire(U + 34, y + 140, L - 30, y + 140, { w: 2 });
      [0, 1, 2].forEach(k => {
        const yy = y + 66 + k * 70, down = i === 1 && k === 2;
        s += dev(S, yy, 'server', 'Web' + (k + 1));
        s += down ? wire(L + 30, y + 148, S - 26, yy, { c: 'r', dash: true }) + ng(S + 34, yy - 6) : arrow(L + 30, y + 134 + (k - 1) * 6, S - 26, yy, { c: 'g', w: 2.5 });
      });
      s += note(x + 420, y + 50, 250, msg[i]);
    });
    return svg(720, 2 * 268 + 24 + 8, s, 'VIP とヘルスチェック');
  })();

  const snatf = svg(720, 300, `
    ${dev(80, 60, 'pc', 'PC', { sub: '10.1.10.11' })}${dev(360, 60, 'lb', 'LB', { sub: 'VIP 10.1.30.100' })}${dev(640, 60, 'server', 'Web1', { sub: '10.1.30.11' })}
    ${arrow(104, 50, 330, 50, { c: 'b', label: '宛先 VIP' })}${arrow(390, 50, 618, 50, { c: 'b', label: '宛先 Web1' })}
    ${box(20, 130, 330, 110, null, { c: 'r' })}${t(34, 152, '✕ SNAT なし', { bold: true, fill: C.red })}${t(34, 174, ['Web1 は送信元 10.1.10.11 に直接返す', '→ PC は「VIP に送ったのに Web1 から', '　 返事が来た」ので受け取らない'], { size: 11, lh: 18 })}
    ${box(370, 130, 330, 110, null, { c: 'g' })}${t(384, 152, '✓ SNAT あり', { bold: true, fill: C.green })}${t(384, 174, ['LB が送信元を自分の IP に変える', '→ Web1 は LB に返し、LB が PC へ返す', '（ログの送信元は X-Forwarded-For で）'], { size: 11, lh: 18 })}
    ${t(20, 270, '帰りの通信が LB を通る構成（GW が LB）なら SNAT なしでも成り立ちます。', { size: 12 })}`, 'SNAT（戻りの通信を LB に通す）');

  const persist = svg(720, 250, `
    ${table(20, 6, [180, 260, 240], [
      ['方式', '仕組み', '気を付けること'],
      ['送信元 IP', '同じ送信元 IP は同じサーバへ', 'NAT の後ろの大勢が 1 台に偏る'],
      ['Cookie', 'LB が Cookie で振り分け先を覚える', 'HTTPS は LB で復号が必要'],
      ['なし', '毎回振り分け', 'ログイン状態をサーバ間で共有する必要'],
    ], { rh: 34, size: 11 })}
    ${note(20, 150, 680, ['ログインしてショッピングカートを使う Web アプリなどは、同じ利用者を同じサーバに送り続ける必要があります。', 'サーバを 1 台止めるときは、新しい振り分けを止めてから既存の接続が終わるのを待ちます（ドレイン）。'])}`, 'セッション維持（パーシステンス）');

  NW.addLearn({
    'svc-dhcp': {
      lead: 'DHCP は PC に IP・GW・DNS を配る仕組みです。最初の要求はブロードキャストなので、別の VLAN のサーバにはリレー（helper-address）で届けます。',
      secs: [
        { h: 'DORA', fig: dora, body: `<p>4 回のやり取りで、IP アドレスとネットワークの設定一式が配られます。リース期間の半分が過ぎると更新します。</p>` },
        { h: 'DHCP リレー', fig: relay, body: `<p>DHCP サーバは 1 か所にまとめ、各 VLAN の SVI に helper-address を入れて届けるのが一般的です。</p><p>サーバ側にも、その VLAN 用のスコープが必要です。</p>` },
        { h: 'スコープ', fig: scope, body: `<p>スコープは VLAN（サブネット）ごとに作ります。固定 IP を使う機器の範囲は除外しておきます。</p>` },
      ],
      cmds: [
        ['show ip dhcp binding', '払い出した IP と MAC（IOS が DHCP サーバのとき）'],
        ['show ip dhcp pool', 'スコープの使用数と残り'],
        ['show running-config interface Vlan10 | include helper', 'helper-address の確認'],
        ['ipconfig /all ・ ipconfig /renew', 'PC で取得した設定の確認と、取り直し'],
      ],
      pitfalls: [
        '新しい VLAN の SVI に helper-address を入れ忘れる。',
        'スコープの GW を間違え、IP は取れるのに外に出られない。',
        'DHCP Snooping の trust 設定漏れで Offer が捨てられる（L2 セキュリティの教材）。',
      ],
    },
    'svc-dns': {
      lead: 'DNS は名前から IP を調べる仕組みです。答えは TTL の間キャッシュされるので、変更がすぐ全員に届かないことを前提に移行を計画します。',
      secs: [
        { h: '名前解決の流れ', fig: resolve, body: `<p>PC が聞くのは社内の DNS（キャッシュサーバ）だけです。社内 DNS が代わりに上から順に聞いて回ります。</p>` },
        { h: 'TTL とキャッシュ', fig: ttl, body: `<p>「切り替えたのに一部の人だけ古いサーバにつながる」の多くはキャッシュが原因です。</p>` },
        { h: 'レコードの種類', fig: rr, body: `<p><code>nslookup</code> や <code>dig</code> で、どのレコードがどの値で返るか、どの DNS サーバが答えたかを確認できます。</p>` },
      ],
      cmds: [
        ['nslookup www.example.co.jp', '名前を引く（答えたサーバも表示）'],
        ['nslookup www.example.co.jp 8.8.8.8', '問い合わせ先を指定して比べる'],
        ['dig www.example.co.jp +noall +answer', '答えと残りの TTL を表示'],
        ['ipconfig /flushdns', 'PC の DNS キャッシュを消す'],
      ],
      pitfalls: [
        '移行の直前に TTL を短くしても間に合わない（古い長い TTL の間はキャッシュが残る）。',
        'DHCP で配る DNS サーバの IP が間違っている。',
        '社内と社外で同じ名前に違う答えを返す構成（スプリット DNS）を忘れる。',
      ],
    },
    'svc-ntp': {
      lead: 'NTP は機器の時計を合わせる仕組みです。全機器が同じ社内 NTP を参照し、ログの時刻をそろえることが障害調査の前提になります。',
      secs: [
        { h: 'stratum', fig: strat, body: `<p>社内に NTP サーバ（またはコアスイッチ）を置き、他の機器はそこを参照します。外部の NTP は複数登録して冗長にします。</p>` },
        { h: '時刻のずれで困ること', fig: skew, body: `<p>障害の調査では、複数の機器のログを時刻順に並べて何が先に起きたかを見ます。時刻がずれているとこれができません。</p>` },
        { h: '同期の確認', fig: ntpst, body: `<p>NTP は同期まで数分かかります。設定した直後に unsynchronized でも、しばらく待ってから確認します。</p>` },
      ],
      cmds: [
        ['show ntp status', '同期しているか、stratum、ずれ'],
        ['show ntp associations', '参照先の一覧と状態（* が同期中の相手）'],
        ['show clock detail', '今の時刻と、時刻の元（NTP か手動か）'],
        ['clock timezone JST 9', 'タイムゾーンの設定'],
      ],
      pitfalls: [
        'タイムゾーンの設定漏れで、ログが UTC と JST で混ざる。',
        'NTP サーバへの UDP 123 が ACL で止まっている。',
        'ログの時刻にミリ秒を付けておらず、同じ秒の出来事の順番が分からない。',
      ],
    },
    'svc-wlan': {
      lead: '無線は電波を分け合うので、隣の AP とチャネルが重ならないように配置します。WLC で多数の AP をまとめて管理し、移動してもつながったままにします。',
      secs: [
        { h: '2.4GHz 帯のチャネル', fig: ch24, body: `<p>2.4GHz は電子レンジや Bluetooth とも重なり、混みやすい帯域です。企業では 5GHz を中心にします。</p>` },
        { h: 'AP の配置とチャネル', fig: cells, body: `<p>AP は多ければ速いわけではなく、同じチャネルの AP が近くにあると、お互いに待ち合って遅くなります。出力とチャネルの組み合わせで調整します。</p><p>WLC の自動調整（RRM）に任せることも多いです。</p>` },
        { h: 'WLC とローミング', fig: wlc, body: `<p>WLC は AP の設定・電波の調整・認証の中継をまとめて行います。AP 間を移動しても、同じ SSID・同じ VLAN なら通信が続きます。</p>` },
      ],
      cmds: [
        ['show ap summary（WLC）', 'AP の一覧と状態'],
        ['show client summary（WLC）', '接続中の端末と、つながっている AP'],
        ['show advanced 802.11a channel（WLC）', '各 AP のチャネルと出力'],
      ],
      pitfalls: [
        '2.4GHz で 1・6・11 以外のチャネルを使い、隣と重なる。',
        'AP を増やしすぎて同じチャネル同士がぶつかる。',
        'AP ごとに VLAN が違い、ローミングで IP が変わる。',
      ],
    },
    'svc-qos': {
      lead: 'QoS は混んでいるときにどの通信を優先するかを決める仕組みです。入口でマーキングし、混む出口でキューを分けます。',
      secs: [
        { h: '分類とマーキング', fig: mark, body: `<p>通信の種類は、なるべく入口に近い所で見分けて DSCP 値を付けます。PC が付けてきた DSCP 値はそのまま信用しない（信頼の境界）のが基本です。</p>` },
        { h: 'キューイング', fig: queue, body: `<p>出口が空いていれば全部すぐ出ていくので、キューの設定は効きません。混んだときにだけ順番と取り分が効きます。</p>` },
        { h: 'QoS が効く場所', fig: bottle, body: `<p>WAN の出口のように、速いリンクから遅いリンクへ出る所が一番混みます。QoS はそこに入れます。</p><p>WAN 回線の契約帯域が物理ポートより小さい場合は、shaping で契約帯域に合わせてからキューを効かせます。</p>` },
      ],
      cmds: [
        ['show policy-map interface Gi0/1', 'クラスごとの通過量・捨てた数・キューの長さ'],
        ['show class-map', '分類の条件'],
        ['show mls qos interface Gi1/0/5（Catalyst）', 'ポートで DSCP / CoS 値を信頼（trust）しているか'],
      ],
      pitfalls: [
        '混まない場所にだけ QoS を入れる。',
        '途中の機器で DSCP 値を書き換えてしまう（trust していない）。',
        '優先キューに入れる通信を増やしすぎて、優先の意味がなくなる。',
      ],
    },
    'svc-lb': {
      lead: 'ロードバランサは 1 つの VIP で受けた通信を複数のサーバに振り分け、ヘルスチェックで止まったサーバを外します。戻りの通信を LB に通す設定と、同じ利用者を同じサーバへ送るセッション維持の設定が必要です。',
      secs: [
        { h: 'VIP とヘルスチェック', fig: vipf, body: `<p>ヘルスチェックは ping だけでなく、HTTP の応答内容（ステータス 200 など）まで見ると、アプリが止まっているサーバも外せます。</p>` },
        { h: 'SNAT', fig: snatf, body: `<p>LB を通った通信の帰りが LB を通らないと、通信が成り立ちません。SNAT を使うか、サーバの GW を LB にします。</p>` },
        { h: 'セッション維持', fig: persist, body: `<p>どの方式でも、サーバを止めるときは「新しい振り分けを止める → 既存の接続が終わるのを待つ」順で行うと、利用者を切らずに済みます。</p>` },
      ],
      cmds: [
        ['show slb vserver / show ltm virtual（製品による）', 'VIP の状態と接続数'],
        ['show ltm pool members（製品による）', 'メンバの状態（ヘルスチェックの結果）'],
        ['curl -vk https://203.0.113.20/health', 'ヘルスチェックと同じ確認を手で行う'],
      ],
      pitfalls: [
        'ヘルスチェックを ping だけにして、アプリが落ちたサーバに振り分け続ける。',
        'SNAT なしで、サーバの GW も LB でない（帰りが LB を通らない）。',
        'SNAT でサーバのログの送信元がすべて LB になり、利用者が分からない。',
      ],
    },
  });
})();
