// スキルツリーの配置（js/skilltree.js のデータから、ノードと線の座標を出す）。
// 縦: 上が START と Lv1、下へ Lv2・Lv3（ページのスクロールと同じ向き）。各 Lv の中は前提の深さで段を分ける。
// 横: 分野ごとの縦の帯（bands）。
// メイン: 大きいノード。線＝前提スキル（pre と、空の節の after）と、同じスキルの前の Lv の段。推移的に言える線は省く。
// サブ: その Lv の段の下に、自分の分野の帯へ、小さいノードの枝として置く。
(function () {
  const NW = window.NW;
  const W = 100, H = 30, SW = 92, SH = 22, GX = 10, ROW = 58, GUT = 52, TOP = 74;
  function layout(T) {
    const key = n => n.gap ? 'gap:' + n.short : n.skill;
    const bandOf = n => n.gap ? n.band : (T.band[n.skill] || 'E');
    const main = [], sub = [], byKey = {};
    T.levels.forEach(L => {
      const seen = {};
      L.tasks.forEach(t => t.nodes.forEach(n => {
        const k = key(n);
        if (seen[k]) { if (n.stage && !seen[k].stages.includes(n.stage)) seen[k].stages.push(n.stage); seen[k].jobs.push(t.name); return; }
        const v = { id: k + '@' + L.lv, k, n, lv: L.lv, band: bandOf(n), stages: n.stage ? [n.stage] : [], jobs: [t.name], parents: [], w: W, h: H };
        seen[k] = v; main.push(v); (byKey[k] = byKey[k] || []).push(v);
      }));
    });
    const find = (k, lv, strict) => (byKey[k] || []).filter(v => strict ? v.lv < lv : v.lv <= lv).pop();
    const preOf = n => n.gap ? (n.after || []) : (T.pre[n.skill] || []);
    main.forEach(v => {
      const ps = new Set();
      preOf(v.n).forEach(q => { const p = find(q, v.lv); if (p && p !== v) ps.add(p); });
      const prev = find(v.k, v.lv, true); if (prev) ps.add(prev);
      v.parents = [...ps];
    });
    const anc = new Map();
    const ancOf = v => { if (anc.has(v)) return anc.get(v); const s = new Set(); anc.set(v, s); v.parents.forEach(p => { s.add(p); ancOf(p).forEach(x => s.add(x)); }); return s; };
    main.forEach(v => { v.parents = v.parents.filter(p => !v.parents.some(o => o !== p && ancOf(o).has(p))); });
    const depth = new Map();
    const dOf = v => { if (depth.has(v)) return depth.get(v); depth.set(v, 0); const d = Math.max(0, ...v.parents.filter(p => p.lv === v.lv).map(p => dOf(p) + 1)); depth.set(v, d); return d; };
    main.forEach(dOf);
    const bands = T.bands.map(b => b[0]);
    const cols = {}; bands.forEach(b => cols[b] = 2);
    const bandW = b => cols[b] * (W + GX) + 14;
    const bandX = {}; let x0 = GUT; bands.forEach(b => { bandX[b] = x0; x0 += bandW(b); });
    const width = x0 + 4;
    let y = TOP;
    const regions = [];
    for (const L of T.levels) {
      const y0 = y; y += 16;
      const vs = main.filter(v => v.lv === L.lv), maxD = Math.max(0, ...vs.map(v => depth.get(v)));
      for (let d = 0; d <= maxD; d++) {
        let need = 1;
        bands.forEach(b => {
          const xs = vs.filter(v => depth.get(v) === d && v.band === b);
          const bc = v => { const ps = v.parents.filter(p => p.x != null); return ps.length ? ps.reduce((a, p) => a + p.x, 0) / ps.length : bandX[b]; };
          xs.sort((a, c) => bc(a) - bc(c));
          xs.forEach((v, i) => { v.x = bandX[b] + 7 + (i % cols[b]) * (W + GX); v.y = y + Math.floor(i / cols[b]) * ROW; });
          need = Math.max(need, Math.ceil(xs.length / cols[b]) || 1);
        });
        y += need * ROW;
      }
      // サブ: ノードごとに、前提になるメインのノード（その Lv までで一番近いもの）から枝を出す。
      // 置き場所はこの Lv の段の下で、枝の元と同じ帯の、元に近い列。サブ同士の前提（スタック → DC・クラウドなど）はサブから出す
      const sv = [];
      L.subs.forEach(s => s.nodes.forEach(n => sv.push({ id: key(n) + '@s' + L.lv, k: key(n), n, lv: L.lv, group: s, stages: [], jobs: [], parents: [], w: SW, h: SH })));
      sv.forEach(v => {
        const sib = sv.find(o => o !== v && o.group === v.group && preOf(v.n).includes(o.k));
        const ms = preOf(v.n).map(q => find(q, L.lv)).filter(Boolean).sort((a, c) => c.lv - a.lv || c.y - a.y);
        v.parents = sib ? [sib] : ms.slice(0, 1);
      });
      const root = v => v.parents[0] && v.parents[0].group ? root(v.parents[0]) : v.parents[0];
      sv.forEach(v => { const r = root(v); v.band = bandOf(v.n); v.ax = r && r.band === v.band ? r.x : bandX[v.band]; v.sib = !!(v.parents[0] && v.parents[0].group); });
      let subBottom = y;
      bands.forEach(b => {
        const xs = sv.filter(v => v.band === b).sort((a, c) => a.ax - c.ax || a.sib - c.sib);
        const per = Math.max(1, Math.floor((bandW(b) - 14 + GX) / (SW + GX)));
        xs.forEach((v, i) => { v.x = bandX[b] + 7 + (i % per) * (SW + GX); v.y = y + 6 + Math.floor(i / per) * (SH + 22); sub.push(v); });
        if (xs.length) subBottom = Math.max(subBottom, y + 6 + Math.ceil(xs.length / per) * (SH + 22));
      });
      const groups = [];
      y = subBottom + 14;
      regions.push({ L, y0, y1: y, groups });
    }
    main.forEach(v => { if (!v.parents.length) v.fromStart = true; });
    return { main, sub, regions, bands: T.bands.map(([b, name]) => ({ b, name, x: bandX[b], w: bandW(b) })), width, height: y + 8, start: { x: GUT + 7, y: 30, w: x0 - GUT - 14, h: 28 }, W, H };
  }
  NW.treeLayout = layout;
})();
