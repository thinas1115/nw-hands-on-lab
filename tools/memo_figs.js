// 調査メモ（docs/research）の「図にする動作」と、教材の図を突き合わせる
// node tools/memo_figs.js [スキルID ...]
// 教材の節・図の組に memo: '<スキルID>:<番号>' が付いていない項目を「図なし」として出す
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = { console: { log() {}, warn() {}, error: console.error }, window: {}, document: { addEventListener() {}, querySelector() { return null; } }, location: { hash: '' } };
ctx.window = ctx; vm.createContext(ctx);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const s of [...html.matchAll(/src="([^"]+)"/g)].map(m => m[1]).filter(s => /learnkit|registry|skillmap|content\/learn\//.test(s)))
  vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s });
const NW = ctx.NW;

// メモの一覧（docs/research/<分野>/<スキルID>.md）
const memos = {};
const dir = path.join(root, 'docs/research');
for (const f of fs.readdirSync(dir)) {
  const d = path.join(dir, f); if (!fs.statSync(d).isDirectory()) continue;
  for (const m of fs.readdirSync(d).filter(x => x.endsWith('.md'))) {
    const s = fs.readFileSync(path.join(d, m), 'utf8'), a = s.match(/## \d+\. 図にする動作\n([\s\S]*?)\n## /);
    memos[m.replace(/\.md$/, '')] = a ? [...a[1].matchAll(/^(\d+)\. (.+)$/gm)].map(x => [+x[1], x[2]]) : [];
  }
}
// 教材にある memo の参照（基本タブと役割タブ、節と図の組）
const refs = {};
// 1 枚の図が 2 項目を別々のコマで描いているときは memo: 'id:2,id:3' と並べて書ける
const visit = (x, where) => [x].concat(x.parts || []).forEach(q => { if (q.memo && q.fig) String(q.memo).split(',').forEach(m => (refs[m.trim()] = refs[m.trim()] || []).push(where + ' / ' + x.h)); });
for (const [id, L] of Object.entries(NW.learn)) (L.secs || []).forEach(x => visit(x, id + ' 基本'));
for (const [id, T] of Object.entries(NW.learnTab || {})) for (const [k, v] of Object.entries(T)) (v.secs || []).forEach(x => visit(x, id + ' ' + k));

const only = process.argv.slice(2);
let miss = 0, done = 0;
for (const [id, items] of Object.entries(memos)) {
  if (only.length && !only.includes(id)) continue;
  const lines = items.map(([n, txt]) => { const r = refs[`${id}:${n}`]; r ? done++ : miss++; return `  ${r ? '✓' : '✕'} ${n}. ${txt.slice(0, 50)}${r ? '  ← ' + r.join(', ') : ''}`; });
  const used = items.filter(([n]) => refs[`${id}:${n}`]).length;
  console.log(`${id}: ${used}/${items.length}`); lines.forEach(l => console.log(l));
}
// メモにない番号を指している参照
for (const k of Object.keys(refs)) { const [id, n] = k.split(':'); if (!memos[id] || !memos[id].some(([m]) => m === +n)) { console.log('メモにない項目を指している:', k, refs[k].join(', ')); miss++; } }
console.log(`図あり ${done} / 図なし ${miss}`);
process.exitCode = only.length && miss ? 1 : 0;
