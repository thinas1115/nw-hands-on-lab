// 解説の図: content/zz-debrief-02.js の課題
(function () {
  const { t, C } = NW.K, { cmp, chain, node, ln, fl, mark, tag } = NW.DF;
  // コア 2 台＋アクセス 3 台。root: ルートのコア（0 / 1）、null なら ACC-SW01 がルート
  const stp3 = (x, y, root, o = {}) => {
    const c = [node(x + 130, y + 40, 'l3', 'CORE-SW01', { sub: o.s0 }), node(x + 350, y + 40, 'l3', 'CORE-SW02', { sub: o.s1 })];
    const a = [node(x + 60, y + 180, 'switch', 'ACC-SW01', { sub: o.a0 }), node(x + 245, y + 180, 'switch', 'ACC-SW02'), node(x + 430, y + 180, 'switch', 'ACC-SW03')];
    let s = c.concat(a).map(n => n.s).join('') + ln(c[0], c[1], { label: 'Po1', w: 3 });
    a.forEach((n, i) => [0, 1].forEach(k => {
      if (root == null) { s += ln(c[k], n); return; }
      if (i === 1) return;
      const rp = k === root;
      s += ln(c[k], n, { c: rp ? 'g' : 'k', dash: !rp, w: rp ? 2.4 : 1.6 }) + (rp ? '' : mark(c[k], n, 0.82));
    }));
    if (root != null) s += ln(c[root], a[1], { c: 'g', w: 2.4 }) + ln(c[1 - root], a[1], { c: 'k', dash: true }) + mark(c[1 - root], a[1], 0.82);
    return s;
  };

  // 本社コア 2 台＋ACC-SW02＋倉庫の ACC-SW05＋持ち込みの WH-SW01
  const wh = (x, y, k) => {
    const c1 = node(x + 120, y + 40, 'l3', 'CORE-SW01', { sub: k === 1 ? null : k === 2 ? 'ルート（4096）' : 'ルート（設計）' }), c2 = node(x + 360, y + 40, 'l3', 'CORE-SW02');
    const a2 = node(x + 70, y + 180, 'switch', 'ACC-SW02'), a5 = node(x + 330, y + 180, 'switch', 'ACC-SW05', { sub: '倉庫' });
    let s = c1.s + c2.s + a2.s + a5.s + ln(c1, c2, { label: 'Po1', w: 3 }) + ln(c2, a2) + ln(c2, a5);
    if (k === 0) return s + ln(c1, a2, { c: 'g', w: 2.4 }) + ln(c1, a5, { c: 'g', w: 2.4 });
    const w = node(x + 330, y + 300, 'switch', 'WH-SW01', { sub: k === 1 ? '!ルート（MAC 0011.2133.5e00）' : '持ち込み' });
    s += w.s + `<path d="M${x + 316},${y + 236} V${y + 286} M${x + 344},${y + 236} V${y + 286}" stroke="${C.sub}" stroke-width="1.8" fill="none"/>` + t(x + 352, y + 266, '2 本', { size: 11, fill: C.sub });
    if (k === 1) return s + ln(c1, a2, { c: 'k', dash: true }) + mark(c1, a2, 0.3) + t(x + 76, y + 140, 'Gi1/0/2', { size: 11, fill: C.red, anchor: 'end' }) + t(x + 76, y + 155, 'Altn BLK', { size: 11, fill: C.red, anchor: 'end' })
      + ln(c1, a5, { c: 'r', w: 3 }) + t(x + 286, y + 176, 'Gi1/0/24 Root FWD', { size: 11, fill: C.red, bold: true, anchor: 'end' }) + t(x + 286, y + 191, '入力 912Mbps', { size: 11, fill: C.red, anchor: 'end' });
    return s + ln(c1, a2, { c: 'g', w: 2.4 }) + ln(c1, a5, { c: 'g', w: 2.4 }) + t(x + 286, y + 176, 'Gi1/0/24 guard root', { size: 11, fill: C.green, bold: true, anchor: 'end' });
  };
  // DIST-SW01 と ACC-SW03 の Po1（メンバー 2 本）。bad: Gi0/2 が suspended
  const po = (x, y, bad) => {
    const d = node(x + 80, y + 70, 'switch', 'DIST-SW01', { sub: 'Gi1/0/5, Gi1/0/6' }), a = node(x + 400, y + 70, 'switch', 'ACC-SW03', { sub: bad ? '!Gi0/2 (s) suspended' : 'Gi0/1 (P), Gi0/2 (P)' });
    return d.s + a.s + `<ellipse cx="${x + 240}" cy="${y + 70}" rx="22" ry="20" fill="none" stroke="${C.sub}"/>` + t(x + 240, y + 40, 'Po1', { size: 11, anchor: 'middle', bold: true })
      + NW.K.wire(x + 112, y + 63, x + 368, y + 63, { c: 'g', w: 2.2 }) + NW.K.wire(x + 112, y + 77, x + 368, y + 77, bad ? { c: 'r', dash: true } : { c: 'g', w: 2.2 })
      + (bad ? NW.K.ng(x + 320, y + 83) : '') + t(x + 240, y + 112, bad ? '!帯域 1G（1 本分）' : '帯域 2G', { size: 11, anchor: 'middle', bold: true });
  };
  NW.setDebriefFigs({
    'stp-root-design': [{ fig: cmp('ルートブリッジの決まり方と、VLAN ごとにブロックされるアップリンク', [
      { head: '既定値のまま（全台プライオリティ 32768）: MAC が最小の ACC-SW01 がルートになる', tone: 'r', h: 270, draw: (x, y) => stp3(x, y, null, { a0: '!ルート', s0: '7c0e.ce21.a000', s1: '7c0e.ce21.b000' }),
        note: ['ブリッジ ID は「プライオリティ＋VLAN 番号」と MAC を並べた値で、小さい方がルートになります。', 'プライオリティが同じなら MAC で決まり、MAC が最小の ACC-SW01（0019.e7a0.1100、古い機種）がルートになります。', 'ACC-SW02・03 の通信がコアから ACC-SW01 を経由し、1G のアップリンクに集中します。'] },
      { head: 'VLAN 10: CORE-SW01 を priority 4096 でルートにする（HSRP Active も CORE-SW01）', tone: 'g', h: 270, draw: (x, y) => stp3(x, y, 0, { s0: 'ルート / HSRP Active' }),
        note: ['各アクセスはルートまでのコストが小さい方をルートポートにします（ショート方式: 1G = 4、2G の Po = 3）。', 'ACC-SW02 から見て CORE-SW01 直結は 4、CORE-SW02 経由は 4 + 3 = 7 なので、CORE-SW02 へのアップリンクが代替ポート（破棄）になります。', '確認: アクセスで show spanning-tree vlan 10 の Role 列（Root / Altn）。'] },
      { head: 'VLAN 20: CORE-SW02 を priority 4096 でルートにする（HSRP Active も CORE-SW02）', tone: 'g', h: 270, draw: (x, y) => stp3(x, y, 1, { s1: 'ルート / HSRP Active' }),
        note: ['VLAN 20 では逆に CORE-SW01 へのアップリンクが代替ポートになります。', 'Rapid PVST+ は VLAN ごとに計算するので、2 本のアップリンクを VLAN ごとに使い分けられます。', 'STP のルートと HSRP の Active を同じコアにそろえると、端末から GW までが最短になります。'] },
    ]) }],
    'stp-root-moved': [{ fig: cmp('持ち込みのスイッチがルートを奪い、本社の通信が倉庫を経由した', [
      { head: '設計: VLAN 10/20 のルートは CORE-SW01（ただしプライオリティは未設定の 32768 のまま）', tone: 'a', h: 260, draw: (x, y) => wh(x, y, 0),
        note: ['設計書ではルートは CORE-SW01 でしたが、実機には spanning-tree vlan … priority が入っておらず、全台 32768 のままでした。', 'この状態では MAC が一番小さいスイッチが来た時点でルートが移ります。'] },
      { head: '今回: WH-SW01（MAC 0011.2133.5e00）がルートになり、CORE-SW01 も倉庫方向をルートポートにした', tone: 'r', h: 380, draw: (x, y) => wh(x, y, 1),
        note: ['ブリッジ ID が最小の WH-SW01 がルートになり、全スイッチがルートまでの最短経路を選び直しました。', 'CORE-SW01 は倉庫方向の Gi1/0/24 をルートポート、Gi1/0/2 を代替ポート（BLK）にし、本社の通信が倉庫を経由して 1G が飽和しました。', '2 本つないだループは STP がブロックしているのでストームにはなっていません。', '確認: CORE-SW01 の show spanning-tree root（Root Port Gi1/0/24、Cost 8）、ログの ROOTCHANGE。'] },
      { head: '修正: CORE-SW01 に priority 4096 を明示し、Gi1/0/24 に root guard', tone: 'g', h: 380, draw: (x, y) => wh(x, y, 2),
        note: ['spanning-tree vlan 10,20 priority 4096 でルートを取り戻します（root primary マクロは 24576 で、後からもっと小さい機器が来ると負けます）。', 'spanning-tree guard root は、このポートで自分より優位な BPDU を受けるとポートを root-inconsistent（ブロック）にします。配下にスイッチがあること自体は許します。', '運用面では、エッジポートに BPDU Guard を全面適用し、設計値と実機を定期的に突き合わせます。'] },
    ]) }],
    'lag-member-suspended': [{ fig: cmp('EtherChannel のメンバーは Po と同じ条件でないと束ねられない', [
      { head: '設計: Gi0/1・Gi0/2 とも trunk 許可 10,20,30 で Po1 に束ねる', tone: 'g', h: 160, draw: (x, y) => po(x, y, false),
        note: ['速度・デュプレックス・モード・許可 VLAN・ネイティブ VLAN が Po と一致しているメンバーだけが (P) で束ねられます。'] },
      { head: '今回: 先月の作業で Gi0/2 だけ許可 VLAN を 10,20 に変更 → suspended', tone: 'r', h: 170, draw: (x, y) => po(x, y, true),
        note: ['ログに「vlan mask is different」と出て、Gi0/2 は (s) suspended になりました。', '1 本残っていれば通信はできるので苦情は出ず、帯域 1G・冗長なしの状態が 1 か月続きました。', '確認: show etherchannel summary のフラグ、show interfaces Po1 | include BW の 1000000 Kbit/sec。'] },
      { head: '修正: interface Po1 で switchport trunk allowed vlan 10,20,30 に揃える', tone: 'g', h: 160, draw: (x, y) => po(x, y, false),
        note: ['Po に入れた設定は全メンバーに反映されるので、メンバーごとの不一致が起きません。', '両端（ACC-SW03 と DIST-SW01）の show etherchannel summary で (P) を確かめます。'] },
    ]) }],
  });
})();
