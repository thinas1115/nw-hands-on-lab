// スキルツリーの配置（js/skilltree.js のデータから、ノードと線の座標を出す）。
// 幹: 左端を START から下へ通る 1 本の線。Lv1 → Lv2 → Lv3 の学ぶ段（学ぶ順は Doc「メイン経路の学ぶ順」）を並べ、段ごとに節を置く。
//     段の後ろに、その段まで終えると任される仕事（人材像の仕事）の目印を置く。
// 枝: 段の節から右へ伸びる線。その段で学ぶスキルが、分野の帯（bands）の中に並ぶ。
// サブ: 元になるメインのノードがある段のすぐ下に、元の真下から小さいノードで置き、細い破線でつなぐ。
(function () {
  const NW = window.NW;
  const H = 32, SH = 26, GX = 8, ROW = 42, TX = 26, TOP = 40, NB = 5;
  // cw: 図を置く枠の幅。枠に収まるように組み方を選ぶ（横スクロールを出さない）
  //   wide: 帯ごとに 2 列 / narrow: 帯ごとに 1 列 / compact: 帯を分けずに並べ、段の名前はノードの行の上に置く
  function fitMode(cw) {
    let LW = 200, k = 2, W = Math.floor(((cw - LW - 4) / NB - 10) / 2 - GX);
    if (W >= 88) return { mode: 'wide', LW, k, W: Math.min(W, 104) };
    // narrow: 段の名前をノードの行の上に置き、その分を帯に回す
    LW = 54; k = 1; W = Math.floor((cw - LW - 4) / NB - 10 - GX);
    if (W >= 96) return { mode: 'narrow', LW, k, W: Math.min(W, 150) };
    LW = 40; const n = Math.max(1, Math.floor((cw - LW - 14) / (88 + GX)));
    return { mode: 'compact', LW, k: n, W: Math.min(120, Math.floor((cw - LW - 14) / n - GX)) };
  }
  function layout(T, cw) {
    const F = fitMode(cw || 1230), W = F.W, SW = W - 4, LW = F.LW, compact = F.mode === 'compact', above = F.mode !== 'wide';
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
    // compact では帯を 1 つにまとめる（ノードは帯の順に並べる）
    const order = T.bands.map(b => b[0]);
    const bands = compact ? ['*'] : order;
    const bandOf2 = v => compact ? '*' : v.band;
    const bandW = F.k * (W + GX) + 10;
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
    const slots = []; bands.forEach(b => { for (let i = 0; i < F.k; i++) slots.push(bandX[b] + 5 + i * (W + GX)); });
    let y = TOP;
    const regions = [];
    for (const L of T.levels) {
      const y0 = y; y += 44;
      jobs.filter(j => j.lv === L.lv).forEach(j => {
        let rows = 1;
        const yl = y; if (above) y += 24; // 段の名前の行
        const hasSub = v => sv.some(c => c.root === v);
        bands.forEach(b => {
          // サブの元になるノードは帯の後ろの行に寄せる（サブの行を挟む回数を減らす）
          const bo = v => compact ? order.indexOf(v.band) : 0;
          const xs = j.nodes.filter(v => bandOf2(v) === b).map((v, i) => [v, i]).sort((a, c) => (hasSub(a[0]) - hasSub(c[0])) || bo(a[0]) - bo(c[0]) || a[1] - c[1]).map(a => a[0]);
          xs.forEach((v, i) => { v.w = W; v.x = bandX[b] + 5 + (i % F.k) * (W + GX); v.row = Math.floor(i / F.k); });
          rows = Math.max(rows, Math.ceil(xs.length / F.k));
        });
        // 行ごとに縦の位置を決める。サブを持つノードがある行は、その行のすぐ下にサブの行を挟む
        // （サブは元の真下。元とサブの間にほかのノードを置かない）
        j.y = above ? yl + 10 : y + H / 2; j.rows = rows; j.rowY = [];
        for (let r = 0; r < rows; r++) {
          const ns = j.nodes.filter(v => v.row === r);
          ns.forEach(v => v.y = y); j.rowY.push(y + H / 2);
          y += H;
          const roots = ns.filter(hasSub).sort((a, b) => a.x - b.x);
          if (!roots.length) { y += ROW - H; continue; }
          const used = []; // used[r] = その行で使った枠
          const free = (r, i) => !(used[r] && used[r].has(i));
          const put = (v, r, i) => { (used[r] = used[r] || new Set()).add(i); v.slot = i; v.srow = r; v.w = SW; v.x = slots[i] + (W - SW) / 2; sub.push(v); };
          const place = (p, pr, ps) => {
            sv.filter(c => c.parents[0] === p).forEach((c, k) => {
              // 子は親のすぐ下の行の、親の列（2 つ目からは右隣）に置く。右に空きがなければ、次の行の親の列から
              const want = Math.min(ps + k, slots.length - 1);
              const cols = [...slots.keys()].filter(x => x >= ps).sort((a, b) => (a < want) - (b < want) || Math.abs(a - want) - Math.abs(b - want));
              let rr = pr + 1, i = cols.find(x => free(rr, x));
              while (i === undefined) { rr++; i = free(rr, ps) ? ps : cols.find(x => free(rr, x)); }
              put(c, rr, i); place(c, rr, i);
            });
          };
          roots.forEach(p => place(p, -1, slots.indexOf(p.x)));
          const sy = y + 12;
          sub.filter(v => v.srow !== undefined && v.y === undefined).forEach(v => v.y = sy + v.srow * (SH + 12));
          y = sy + used.length * (SH + 12) + (ROW - H) - 12;
        }
        y += 4;
        j.markY = j.marks.map((_, i) => y + 8 + i * 22); y += j.marks.length * 22 + (j.marks.length ? 8 : 6);
      });
      regions.push({ L, y0, y1: y });
      y += 8;
    }
    return { GX, mode: F.mode, main, sub, jobs, regions, bands: compact ? [] : T.bands.map(([b, name]) => ({ b, name, x: bandX[b], w: bandW })), width, height: y, start: { x: 6, y: 8, w: 64, h: 24 }, TX, LW, W, H };
  }
  NW.treeLayout = layout;
})();
