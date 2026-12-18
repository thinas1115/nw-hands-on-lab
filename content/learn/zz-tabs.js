// lv3 / lv4 で書いた節を役割タブへ振り分ける。
// 既定: lv3 → 仕組み（mech）、lv4 → 設計（design）。下の表にある節だけ別のタブへ移す。
// 値は「スキルID: { 節の見出し: タブ }」。節の見出しの代わりに '*' を書くとその Lv の節すべて。
(() => {
  const MOVE = {
    lv3: {
      'l1-media': { 'FEC のカウンタ': 'ops' },
      'l1-duplex': { '片方だけ固定したとき': 'ops' },
      'sec-vpn': { '止まった所と原因': 'ops' },
      'sec-harden': { 'SSH のエラー': 'ops' },
      'ts-logs': { '*': 'ops' },
      'test-ha': { '*': 'build' },
      'test-opsec': { '*': 'build' },
      'ops-config': { '*': 'build' },
    },
    lv4: {
      'ts-method': { '*': 'ops' },
      'ts-complex': { '*': 'ops' },
      'sec-harden': { '*': 'build' },
      'ts-incident': { '*': 'lead' },
      'mig-design': { '*': 'lead' },
      'ops-lifecycle': { '*': 'lead' },
      'ops-change': { '*': 'lead' },
      'req-nfr': { '*': 'lead' },
      'ops-doc': { '*': 'lead' },
      'rt-bgp-policy': { '*': 'lead' },
      'ip-v6': { '*': 'lead' },
      'rt-vrf': { '*': 'lead' },
    },
  };
  const DEF = { lv3: 'mech', lv4: 'design' };
  Object.entries(NW.learnLv || {}).forEach(([id, byLv]) => ['lv3', 'lv4'].forEach(lv => {
    const L = byLv[lv]; if (!L) return;
    const mv = (MOVE[lv] || {})[id] || {}, to = h => mv[h] || mv['*'] || DEF[lv];
    const buckets = {};
    L.secs.forEach(s => (buckets[to(s.h)] = buckets[to(s.h)] || []).push(s));
    const keys = Object.keys(buckets);
    // 節が 1 つのタブにまとまるときだけ lead・cmds・pitfalls もそのタブへ。分かれるときは節の多い方へ
    const main = keys.sort((a, b) => buckets[b].length - buckets[a].length)[0];
    keys.forEach(k => NW.addLearnTab({ [id]: { [k]: Object.assign({ secs: buckets[k] }, k === main ? { lead: L.lead, cmds: L.cmds, pitfalls: L.pitfalls, links: L.links } : {}) } }));
  }));
})();
