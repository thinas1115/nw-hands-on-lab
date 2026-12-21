// スキルツリーの配置（js/skilltree.js のデータから、ノードと線の座標を出す）。
// 縦: 下が START と Lv1、上へ Lv2・Lv3。各 Lv の中は前提の深さで段を分ける。
// 横: メインは分野ごとの縦の帯（bands）、右端の列がサブツリー（余力がある人向け）。
// 線: メインの線＝前提スキル（js/skilltree.js の pre と、空の節の after）と、同じスキルの前の Lv の段。推移的に言える線は省く。
(function () {
  const NW = window.NW;
  const W = 104, H = 44, GX = 8, ROW = 68, PADB = 18, SUBW = W + 20;
  function layout(T) {
    const key = n => n.gap ? 'gap:' + n.short : n.skill;
    const bandOf = n => n.gap ? n.band : (T.band[n.skill.split('-')[0]] || 'D');
    const main = [], sub = [], byKey = {};
    T.levels.forEach(L => {
      const seen = {};
      L.tasks.forEach(t => t.nodes.forEach(n => {
        const k = key(n);
        if (seen[k]) { if (n.stage && !seen[k].stages.includes(n.stage)) seen[k].stages.push(n.stage); seen[k].jobs.push(t.name); return; }
        const v = { id: k + '@' + L.lv, k, n, lv: L.lv, band: bandOf(n), stages: n.stage ? [n.stage] : [], jobs: [t.name], parents: [] };
        seen[k] = v; main.push(v); (byKey[k] = byKey[k] || []).push(v);
      }));
      L.subs.forEach((s, gi) => s.nodes.forEach(n => sub.push({ id: key(n) + '@s' + L.lv, k: key(n), n, lv: L.lv, group: s, gi, band: bandOf(n), stages: [], jobs: [], parents: [] })));
    });
    const find = (k, lv, strict) => (byKey[k] || []).filter(v => strict ? v.lv < lv : v.lv <= lv).pop();
    const preOf = v => v.n.gap ? (v.n.after || []) : (T.pre[v.n.skill] || []);
    main.forEach(v => {
      const ps = new Set();
      preOf(v).forEach(q => { const p = find(q, v.lv); if (p && p !== v) ps.add(p); });
      const prev = find(v.k, v.lv, true); if (prev) ps.add(prev);
      v.parents = [...ps];
    });
    // 推移的に言える線を省く
    const anc = new Map();
    const ancOf = v => { if (anc.has(v)) return anc.get(v); const s = new Set(); anc.set(v, s); v.parents.forEach(p => { s.add(p); ancOf(p).forEach(x => s.add(x)); }); return s; };
    main.forEach(v => { v.parents = v.parents.filter(p => !v.parents.some(o => o !== p && ancOf(o).has(p))); });
    // 段（Lv の中の前提の深さ）
    const depth = new Map();
    const dOf = v => { if (depth.has(v)) return depth.get(v); depth.set(v, 0); const d = Math.max(0, ...v.parents.filter(p => p.lv === v.lv).map(p => dOf(p) + 1)); depth.set(v, d); return d; };
    main.forEach(dOf);
    const bands = T.bands.map(b => b[0]);
    const cols = {}; bands.forEach(b => cols[b] = b === 'E' ? 1 : 2);
    const bandW = b => cols[b] * (W + GX) + 12;
    const bandX = {}; let x0 = 0; bands.forEach(b => { bandX[b] = x0; x0 += bandW(b); });
    const subX = x0 + 22, width = subX + SUBW + 4;
    // 下から積む
    let y = PADB + H + 40; // START の上
    const regions = [];
    for (const L of T.levels) {
      const vs = main.filter(v => v.lv === L.lv), maxD = Math.max(0, ...vs.map(v => depth.get(v)));
      const rowsTop = [];
      let yy = y + 34;
      for (let d = 0; d <= maxD; d++) {
        let need = 1;
        bands.forEach(b => {
          const xs = vs.filter(v => depth.get(v) === d && v.band === b);
          const bc = v => { const ps = v.parents.filter(p => p.x != null); return ps.length ? ps.reduce((a, p) => a + p.x, 0) / ps.length : bandX[b]; };
          xs.sort((a, c) => bc(a) - bc(c));
          xs.forEach((v, i) => { v.col = i % cols[b]; v.sr = Math.floor(i / cols[b]); v.x = bandX[b] + 8 + v.col * (W + GX); });
          need = Math.max(need, Math.ceil(xs.length / cols[b]) || 1);
          xs.forEach(v => { v.yRow = yy + v.sr * ROW; });
        });
        yy += need * ROW;
      }
      vs.forEach(v => { v.y = v.yRow; });
      // サブツリー（右端の列）
      let sy = y + 34;
      const groups = L.subs.map((s, gi) => {
        const ns = sub.filter(v => v.lv === L.lv && v.gi === gi), rows = ns.length;
        const g = { s, lv: L.lv, x: subX, y: sy, w: SUBW, h: 26 + rows * (H + 8) + 2, nodes: ns };
        ns.forEach((v, i) => { v.x = subX + 10; v.y = sy + 26 + i * (H + 8); v.g = g;
          const ps = new Set(); preOf(v).forEach(q => { const p = find(q, v.lv); if (p) ps.add(p); }); v.parents = [...ps]; });
        const gp = ns.flatMap(v => v.parents).sort((a, c) => c.lv - a.lv || a.y - c.y)[0]; g.parent = gp;
        sy += g.h + 12;
        return g;
      });
      const top = Math.max(yy, sy) + 10;
      regions.push({ L, y0: y, y1: top, groups });
      y = top;
    }
    const height = y + 10;
    // y を上下反転（Lv1 を下に）
    const flip = v => height - v - H;
    main.forEach(v => v.y = flip(v.y)); sub.forEach(v => v.y = flip(v.y));
    regions.forEach(r => { const a = height - r.y1, b = height - r.y0; r.y0 = a; r.y1 = b; r.groups.forEach(g => { g.y = height - g.y - g.h; g.nodes.forEach((v, i) => { v.y = g.y + 26 + i * (H + 8); }); }); });
    const start = { x: bandX[bands[0]] + 8, y: height - PADB - H + 10, w: x0 - 16, h: 30 };
    main.forEach(v => { if (!v.parents.length) v.fromStart = true; });
    return { main, sub, regions, bands: T.bands.map(([b, name]) => ({ b, name, x: bandX[b], w: bandW(b) })), subX, width, height, start, W, H };
  }
  NW.treeLayout = layout;
})();
