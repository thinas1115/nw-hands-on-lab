// スキルツリーの配置（js/skilltree.js のデータから、ノードと線の座標を出す）。
// 幹: 左端を START から下へ通る 1 本の線。Lv1 → Lv2 → Lv3 の学ぶ段（学ぶ順は Doc「メイン経路の学ぶ順」）を並べ、段ごとに節を置く。
//     段の後ろに、その段まで終えると任される仕事（人材像の仕事）の目印を置く。
// 枝: 段の節から右へ伸びる線。その段で学ぶスキルが、分野の帯（bands）の中に並ぶ。
// サブ: 元になるメインのノードがある段のすぐ下に、元の真下から小さいノードで置き、細い破線でつなぐ。
(function () {
  const NW = window.NW;
  const W = 88, H = 32, SW = 84, SH = 26, GX = 8, ROW = 42, TX = 26, LW = 200, TOP = 40;
  function layout(T) {
    const key = n => n.gap ? 'gap:' + n.short : n.skill;
    const bandOf = n => n.gap ? n.band : (T.band[n.skill] || 'E');
    const preOf = n => n.gap ? (n.after || []) : (T.pre[n.skill] || []);
    const main = [], sub = [], jobs = [], byKey = {};
    const latest = (k, lv) => { for (let l = lv; l >= 1; l--) { const v = byKey[k + '@' + l]; if (v) return v; } return null; };
    T.levels.forEach(L => {
      // 幹の節＝学ぶ段。段のスキルは、その段で学ぶもの（同じスキルが別の Lv で深さを変えて出る）
      L.steps.forEach(st => {
        const j = { id: 'step' + st.id, lv: L.lv, no: st.id, name: st.name, short: st.short, nodes: [], marks: L.marks.filter(m => m.after === st.id) };
        st.nodes.forEach(n => { const k = key(n); const v = { id: k + '@' + L.lv, k, n, lv: L.lv, band: bandOf(n), stages: n.stage ? [n.stage] : [], jobs: [], parents: [], w: W, h: H, job: j }; byKey[v.id] = v; main.push(v); j.nodes.push(v); });
        jobs.push(j);
      });
    });
    // 前提（選んだときに示す・サブの元を決める）: その Lv までで一番新しいメインのノード。同じスキルの前の Lv の段も前提に入れる
    main.forEach(v => {
      const ps = new Set();
      preOf(v.n).forEach(q => { const p = latest(q, v.lv); if (p && p !== v) ps.add(p); });
      const prev = latest(v.k, v.lv - 1); if (prev) ps.add(prev);
      v.parents = [...ps];
    });
    const bands = T.bands.map(b => b[0]);
    const bandW = 2 * (W + GX) + 10;
    const bandX = {}; let x0 = LW; bands.forEach(b => { bandX[b] = x0; x0 += bandW; });
    const width = x0 + 4;
    // サブ: 元（前提になるメインのノード）は、同じ節のサブがあればそれ、なければその Lv までで一番近いメイン
    const sv = [];
    T.levels.forEach(L => L.subs.forEach(s => s.nodes.forEach(n => sv.push({ id: key(n) + '@s' + L.lv, k: key(n), n, lv: L.lv, group: s, band: bandOf(n), stages: [], jobs: [], parents: [], w: SW, h: SH }))));
    sv.forEach(v => {
      const sib = preOf(v.n).map(q => sv.find(o => o.k === q && o.group === v.group)).find(Boolean);
      if (sib) { v.parents = [sib]; return; }
      const ms = preOf(v.n).map(q => latest(q, v.lv)).filter(Boolean).sort((a, b) => b.lv - a.lv);
      if (ms[0]) v.parents = [ms[0]];
    });
    const root = v => v.parents[0] && v.parents[0].group ? root(v.parents[0]) : v.parents[0];
    sv.forEach(v => v.root = root(v));
    // 横の位置の枠（帯ごとに 2 つ）
    const slots = []; bands.forEach(b => slots.push(bandX[b] + 5, bandX[b] + 5 + W + GX));
    let y = TOP;
    const regions = [];
    for (const L of T.levels) {
      const y0 = y; y += 44;
      jobs.filter(j => j.lv === L.lv).forEach(j => {
        let rows = 1;
        bands.forEach(b => {
          // サブの元になるノードは帯の最後の行に置く（元の真下にメインのノードがあると、サブへの線が通せない）
          const hasSub = v => sv.some(c => c.root === v);
          const xs = j.nodes.filter(v => v.band === b).map((v, i) => [v, i]).sort((a, c) => (hasSub(a[0]) - hasSub(c[0])) || a[1] - c[1]).map(a => a[0]);
          xs.forEach((v, i) => { v.x = bandX[b] + 5 + (i % 2) * (W + GX); v.row = Math.floor(i / 2); v.y = y + v.row * ROW; });
          rows = Math.max(rows, Math.ceil(xs.length / 2));
        });
        j.y = y + H / 2; j.rows = rows; j.rowY = [...Array(rows)].map((_, r) => y + r * ROW + H / 2);
        y += rows * ROW + 4;
        const mark = () => { j.markY = j.marks.map((_, i) => y + 8 + i * 22); y += j.marks.length * 22 + (j.marks.length ? 8 : 6); };
        // この段のノードから分かれるサブは、仕事のすぐ下に置く。最初の子は親の真下、2 つ目からは右隣。
        // サブのサブも、そのサブの真下に置く（線が他のノードの上を横切らないように、縦の通り道が空いている行を探す）
        const roots = j.nodes.filter(p => sv.some(v => v.root === p)).sort((a, b) => a.x - b.x);
        if (!roots.length) return mark();
        const used = []; // used[r] = その行で使った枠
        const free = (r, i) => !(used[r] && used[r].has(i));
        const put = (v, r, i) => { (used[r] = used[r] || new Set()).add(i); v.slot = i; v.srow = r; v.x = slots[i] + (W - SW) / 2; sub.push(v); };
        const place = (p, pr, ps) => {
          sv.filter(c => c.parents[0] === p).forEach((c, k) => {
            const i = Math.min(ps + k, slots.length - 1);
            // 親の列から子の列までの通り道（親の下の行から子の行まで、子の列が空いていること）
            let r = pr + 1; while (!free(r, i) || [...Array(Math.max(0, r - pr - 1))].some((_, d) => !free(pr + 1 + d, i))) r++;
            put(c, r, i); place(c, r, i);
          });
        };
        roots.forEach(p => place(p, -1, slots.indexOf(p.x)));
        sub.filter(v => v.srow !== undefined && v.y === undefined).forEach(v => v.y = y + v.srow * (SH + 12));
        y += used.length * (SH + 12) + 4;
        mark();
      });
      regions.push({ L, y0, y1: y });
      y += 8;
    }
    return { main, sub, jobs, regions, bands: T.bands.map(([b, name]) => ({ b, name, x: bandX[b], w: bandW })), width, height: y, start: { x: 6, y: 8, w: 64, h: 24 }, TX, LW, W, H };
  }
  NW.treeLayout = layout;
})();
