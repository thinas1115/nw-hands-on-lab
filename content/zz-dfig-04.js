// 解説の図: content/zz-debrief-04.js の課題
(function () {
  const { t, C } = NW.K, { cmp, chain, node, ln, fl, mark } = NW.DF;
  // 自社 EDGE-RT01 と ISP-A / ISP-B / その先の AS
  const mh = (x, y) => {
    const e = node(x + 60, y + 110, 'router', 'EDGE-RT01', { sub: 'AS65010' }), a = node(x + 240, y + 46, 'cloud', 'ISP-A', { sub: 'AS64500' }), b = node(x + 240, y + 176, 'cloud', 'ISP-B', { sub: 'AS64510' }), o = node(x + 420, y + 110, 'cloud', 'その他の AS');
    return { e, a, b, o, s: e.s + a.s + b.s + o.s + ln(e, a) + ln(e, b) + ln(a, o) + ln(b, o) };
  };
  NW.setDebriefFigs({
    'bgp-ibgp-update-source': [{ fig: cmp('BGP は TCP 179。受けた側は接続元のアドレスが neighbor と一致するかを見る', [
      { head: '修正前: update-source が無く、TCP の送信元が出口 IF の 10.0.12.1 になる', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 100, y + 62, 280, [['router', 'EDGE-RT01', 'Lo0 1.1.1.1 / Gi0/3 10.0.12.1'], ['router', 'EDGE-RT02', 'Lo0 2.2.2.2']]);
        return c.s + c.go(0, 1, { c: 'r', label: 'SYN 10.0.12.1 → 2.2.2.2:179', trim: [10, 30], ng: true }) + t(x + 380, y + 128, '!neighbor 10.0.12.1 は無い → 拒否', { size: 11, anchor: 'middle' }); },
        note: ['2.2.2.2 宛ての経路の出口は Gi0/3 なので、update-source を指定しないと送信元は 10.0.12.1 になります。', 'EDGE-RT02 が待っているのは neighbor 1.1.1.1 からの接続なので、知らない相手として拒否します。', '確認: show ip bgp summary の State/PfxRcd が Active のまま。'] },
      { head: '修正: neighbor 2.2.2.2 update-source Loopback0', tone: 'g', h: 190, draw: (x, y) => { const c = chain(x + 100, y + 62, 280, [['router', 'EDGE-RT01', 'Lo0 1.1.1.1'], ['router', 'EDGE-RT02', 'Lo0 2.2.2.2']]);
        return c.s + c.go(0, 1, { c: 'g', label: 'SYN 1.1.1.1 → 2.2.2.2:179' }) + c.go(1, 0, { c: 'g', label: 'Established', ly: 15 }); },
        note: ['送信元がループバックになり、両側の neighbor と一致して確立します。', '確認: show ip bgp summary の State/PfxRcd が数字（受信経路数）になる。show tcp brief に 1.1.1.1.179 ⇔ 2.2.2.2.xxxxx ESTAB。', 'ループバックで張ると、物理リンクが切れても IGP で迂回できればピアは落ちません。'] },
    ]) }],
    'bgp-next-hop-self': [{ fig: cmp('iBGP で渡すとき NEXT_HOP は書き換わらない。到達できない NEXT_HOP の経路は best にならない', [
      { head: '修正前: CORE-RT01 に届いた 192.0.2.0/24 の NEXT_HOP は 172.31.0.1 のまま', tone: 'r', h: 200, draw: (x, y) => { const c = chain(x + 70, y + 62, 165, [['router', 'Partner', 'AS64999 172.31.0.1'], ['router', 'EDGE-RT01', '10.0.0.1'], ['router', 'CORE-RT01', '!172.31.0.1 への経路なし']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'NH 172.31.0.1' }) + c.go(1, 2, { c: 'r', label: 'NH 172.31.0.1 のまま' }) + t(x + 400, y + 142, '!inaccessible → best なし', { size: 11, anchor: 'middle' }); },
        note: ['eBGP で受けた経路を iBGP ピアに渡すとき、NEXT_HOP 属性は書き換えません。', 'CORE-RT01 は 172.31.0.0/30 を知らない（IGP に載せていない）ので、経路は (inaccessible) になり best（>）が付かず、RIB にも入りません。', '確認: CORE-RT01 の show ip bgp 192.0.2.0 の「(inaccessible)」「no best path」。'] },
      { head: '修正: EDGE-RT01 で neighbor 10.0.0.2 next-hop-self → clear ip bgp 10.0.0.2 soft out', tone: 'g', h: 200, draw: (x, y) => { const c = chain(x + 70, y + 62, 165, [['router', 'Partner', 'AS64999 172.31.0.1'], ['router', 'EDGE-RT01', '10.0.0.1'], ['router', 'CORE-RT01', '10.0.0.1 は直結']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'NH 172.31.0.1' }) + c.go(1, 2, { c: 'g', label: 'NH 10.0.0.1' }) + t(x + 400, y + 142, '\u200b*>i → RIB（AD 200）', { size: 11, anchor: 'middle', fill: C.green }); },
        note: ['EDGE-RT01 が NEXT_HOP を自分の 10.0.0.1 に書き換えて渡します。CORE-RT01 は直結で知っているので best になります。', 'BGP は変化があったときだけ差分を送るので、すでに送った経路は soft out で送り直させます。soft を付けない clear はピアを切り、通信断になります。'] },
    ]) }],
    'bgp-multihoming-design': [{ fig: cmp('BGP で決められるのは「自分がどの経路を使うか」だけ', [
      { head: '送信方向（自社 → インターネット）: ISP-A から受けた経路の Local Preference を高くする', tone: 'g', h: 260, draw: (x, y) => { const m = mh(x, y);
        return m.s + fl(m.e, m.a, { c: 'b', label: 'LP 高' }) + fl(m.a, m.o, { c: 'b' }); },
        note: ['送信方向は自社のルータが経路を選ぶので、Local Preference（自 AS 内で共有される優先度、大きい方が優先）で確実に ISP-A を選ばせられます。', 'ISP-A が落ちれば ISP-A の経路が消え、ISP-B の経路が使われます。'] },
      { head: '受信方向（インターネット → 自社）: ISP-B へ出す経路だけ AS-PATH をプリペンドする', tone: 'a', h: 320, draw: (x, y) => { const m = mh(x, y);
        return m.s + fl(m.o, m.a, { c: 'b', off: 16 }) + fl(m.a, m.e, { c: 'b', off: 16 })
          + t(x + 20, y + 246, '外部から見た 198.51.100.0/24', { size: 11, bold: true }) + t(x + 20, y + 264, 'ISP-A 経由: 64500 65010（長さ 2）', { size: 11, fill: C.green }) + t(x + 20, y + 282, 'ISP-B 経由: 64510 65010 65010 65010 65010（長さ 5）', { size: 11, fill: C.sub }); },
        note: ['受信方向は世界中の他の AS がどちらを選ぶかで決まります。こちらは ISP-B 側の AS-PATH を長く見せることしかできません。', '他の AS は AS-PATH 長より先に自分の Local Preference を見るので、100% ISP-A にはなりません（ISP-B と直接つながる AS は ISP-B を選ぶことがある）。', 'プリペンドには自社の AS 番号（65010）を並べます。'] },
      { head: 'トランジット防止: 両 ISP への out に自社の 198.51.100.0/24 だけを許可する', tone: 'r', h: 260, draw: (x, y) => { const m = mh(x, y);
        return m.s + fl(m.b, m.e, { c: 'r', off: 16 }) + fl(m.e, m.a, { c: 'r' }) + t(x + 60, y + 170, '!フィルタ無し', { size: 11, anchor: 'middle' }); },
        note: ['フィルタが無いと、ISP-A から受けたフルルートを ISP-B に広告し、ISP 間の通信の一部が自社を通ります（ルートリーク）。', 'ip prefix-list OWN seq 10 permit 198.51.100.0/24 を両 ISP への out に適用します。ISP-B 側は route-map で match OWN → プリペンドとし、暗黙の deny で他の経路は出ません。'] },
    ]) }],
  });
})();
