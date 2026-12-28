// 教材を読む順番。スキルツリー（js/skilltree.js）の学ぶ段の順で、Lv1 → Lv3 のメイン、続けて各 Lv のサブの順
window.NW = window.NW || {};
NW.learnOrder = (function () {
  let memo;
  // [{ lv, no, name, sub, ids }]。同じスキルが何度も出るときは、最初の段にだけ入れる
  const groups = () => {
    if (memo) return memo;
    const seen = new Set(), out = [];
    const put = (lv, name, sub, nodes) => { const ids = nodes.map(n => n.skill).filter(id => id && NW.learn[id] && !seen.has(id) && seen.add(id)); if (ids.length) out.push({ lv, name, sub, ids }); };
    NW.skilltree.levels.forEach(L => L.steps.forEach(s => put(L.lv, s.name, false, s.nodes)));
    NW.skilltree.levels.forEach(L => (L.subs || []).forEach(s => put(L.lv, s.name, true, s.nodes)));
    return memo = out;
  };
  const list = () => groups().flatMap(g => g.ids);
  // 先に読む教材: スキルツリーの前提のうち、学ぶ順で前にあるもの
  const pre = id => { const o = list(), i = o.indexOf(id); return (NW.skilltree.pre[id] || []).filter(p => o.indexOf(p) >= 0 && o.indexOf(p) < i); };
  // そのページより後のページで説明する用語（節を持たない一般の言葉は、どのページでも対象）
  const ahead = id => { const o = list(), i = o.indexOf(id); return NW.glossary.filter(g => !g[3] || o.indexOf(g[3]) > i); };
  return { groups, list, pre, ahead };
})();
