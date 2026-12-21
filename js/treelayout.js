// スキルツリーの配置（js/skilltree.js のデータから、ノードと線の座標を出す）。
// 幹: 左端を START から下へ通る 1 本の線。Lv1 → Lv2 → Lv3 の仕事を推奨の順に並べた道順で、仕事ごとに節を置く。
// 枝: 仕事の節から右へ伸びる線。その仕事で初めて要るメインのスキルが、分野の帯（bands）の中に並ぶ。
//     前提のスキルが同じ Lv の後の仕事にしかないときは、前提のほうを先の仕事に繰り上げる（道順どおりに進めば前提が先に来る）。
// サブ: 元になるメインのノードがある仕事のすぐ下に、元の真下から小さいノードで置き、細い破線でつなぐ。
(function () {
  const NW = window.NW;
  const W = 90, H = 28, SW = 86, SH = 22, GX = 8, ROW = 40, TX = 26, LW = 190, TOP = 40;
  function layout(T) {
    const key = n => n.gap ? 'gap:' + n.short : n.skill;
    const bandOf = n => n.gap ? n.band : (T.band[n.skill] || 'E');
    const preOf = n => n.gap ? (n.after || []) : (T.pre[n.skill] || []);
    const main = [], sub = [], jobs = [], byKey = {};
    const latest = (k, lv) => { for (let l = lv; l >= 1; l--) { const v = byKey[k + '@' + l]; if (v) return v; } return null; };
    T.levels.forEach(L => {
      // その Lv の仕事に、初めて出るスキルを割り当てる（同じ Lv で 2 つの仕事に出るスキルは最初の仕事）
      const js = L.tasks.map((t, i) => ({ id: 'job' + L.lv + '-' + i, lv: L.lv, name: t.name, short: t.short, nodes: [] }));
      const home = {};
      L.tasks.forEach((t, i) => t.nodes.forEach(n => {
        const k = key(n);
        if (home[k] == null) { home[k] = i; const v = { id: k + '@' + L.lv, k, n, lv: L.lv, band: bandOf(n), stages: n.stage ? [n.stage] : [], jobs: [t.name], parents: [], w: W, h: H }; byKey[v.id] = v; main.push(v); }
        else { const v = byKey[k + '@' + L.lv]; if (!v.jobs.includes(t.name)) v.jobs.push(t.name); if (n.stage && !v.stages.includes(n.stage)) v.stages.push(n.stage); }
      }));
      // 繰り上げ: 前の Lv にない前提が、この Lv の後の仕事にあるなら、使う仕事まで前に出す
      for (let changed = true; changed;) {
        changed = false;
        main.filter(v => v.lv === L.lv).forEach(v => preOf(v.n).forEach(q => {
          if (latest(q, L.lv - 1) || home[q] == null || home[q] <= home[v.k]) return;
          home[q] = home[v.k]; changed = true;
        }));
      }
      main.filter(v => v.lv === L.lv).forEach(v => { v.job = js[home[v.k]]; v.job.nodes.push(v); });
      jobs.push(...js);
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
          const xs = j.nodes.filter(v => v.band === b);
          xs.forEach((v, i) => { v.x = bandX[b] + 5 + (i % 2) * (W + GX); v.row = Math.floor(i / 2); v.y = y + v.row * ROW; });
          rows = Math.max(rows, Math.ceil(xs.length / 2));
        });
        j.y = y + H / 2; j.rows = rows; j.rowY = [...Array(rows)].map((_, r) => y + r * ROW + H / 2);
        y += rows * ROW + 12;
        // この仕事のノードから分かれるサブは、仕事のすぐ下に、元のノードの真下から右へ並べる（サブのサブは同じ行の右隣）
        const roots = j.nodes.filter(p => sv.some(v => v.root === p)).sort((a, b) => a.x - b.x);
        if (!roots.length) return;
        const used = []; // 行ごとの使った枠
        roots.forEach(p => {
          const chain = []; const add = x => { chain.push(x); sv.filter(c => c.parents[0] === x).forEach(add); };
          sv.filter(v => v.parents[0] === p).forEach(add);
          const s0 = slots.indexOf(p.x);
          for (let r = 0; ; r++) {
            used[r] = used[r] || new Set();
            const start = Math.min(s0, slots.length - chain.length);
            const idx = chain.map((_, i) => start + i);
            if (idx.some(i => used[r].has(i))) continue;
            idx.forEach((i, k) => { used[r].add(i); const v = chain[k]; v.x = slots[i] + (W - SW) / 2; v.y = y + r * (SH + 12); sub.push(v); });
            break;
          }
        });
        y += used.length * (SH + 12) + 8;
      });
      regions.push({ L, y0, y1: y });
      y += 8;
    }
    return { main, sub, jobs, regions, bands: T.bands.map(([b, name]) => ({ b, name, x: bandX[b], w: bandW })), width, height: y, start: { x: 6, y: 8, w: 64, h: 24 }, TX, LW, W, H };
  }
  NW.treeLayout = layout;
})();
