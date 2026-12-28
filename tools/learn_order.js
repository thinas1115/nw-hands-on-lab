// 教材（#/learn）の説明の順番と抜けを確かめる
//   node tools/learn_order.js          問題があれば場所を出して終了コード 1
//   node tools/learn_order.js --list   学ぶ順に、ページごとに「まだ習っていない用語」（画面で短い説明が付くもの）を出す
// 決まりは docs/learn-order.md、ページごとに答える問いは tools/learn_order_rules.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');

function load() {
  const warns = [];
  const ctx = { console: { log() {}, error() {}, warn: (...a) => warns.push(a.join(' ')) }, document: { addEventListener() {}, querySelector() { return null; } }, location: { hash: '' } };
  ctx.window = ctx; vm.createContext(ctx);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const [, s] of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) if (/learnkit|learnorder|registry|skillmap|skilltree|content\/glossary|content\/learn\//.test(s)) vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s });
  return { NW: ctx.NW, warns };
}

const plain = h => String(h || '').replace(/<details[\s\S]*?<\/details>/g, '').replace(/<code>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]*>/g, ' ');
const secText = s => [s.h, plain(s.body), ...(s.parts || []).flatMap(p => [p.h || '', plain(p.body)])].join('\n');
const figText = s => [s, ...(s.parts || [])].map(q => [...String(q.fig || '').matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => m[1]).join('\n')).join('\n');
const pageText = L => [plain(L.lead), ...L.secs.map(secText)].join('\n');

function check(NW, R) {
  const out = [], bad = (kind, id, msg) => out.push(`[${kind}] ${id}: ${msg}`);
  const order = NW.learnOrder.list(), pos = id => order.indexOf(id);
  const has = (id, h) => NW.learn[id] && NW.learn[id].secs.some(s => s.h === h);

  // 1. 学ぶ順に、教材のあるページが全部 1 回ずつ入っている
  Object.keys(NW.learn).filter(id => pos(id) < 0).forEach(id => bad('学ぶ順', id, 'js/skilltree.js のどの段にもない'));

  // 2. 用語の説明元の節が実在する。用語の重複がない
  const names = new Set();
  for (const [name, re, desc, id, h] of NW.glossary) {
    if (names.has(name)) bad('用語', name, '一覧に 2 回ある'); names.add(name);
    if (!desc || !/。$/.test(desc)) bad('用語', name, '短い説明がない');
    if (id && !has(id, h)) bad('用語', name, `説明元の節がない: ${id}「${h}」`);
    else if (id) { const s = NW.learn[id].secs.find(x => x.h === h); if (!new RegExp(re).test(secText(s) + '\n' + figText(s))) bad('用語', name, `説明元の節に、この用語が出てこない: ${id}「${h}」`); if (!(s.fig || (s.parts || []).some(p => p.fig))) bad('用語', name, `説明元の節に図がない: ${id}「${h}」`); }
  }

  // 3. 複数のページに出る略語は、用語の一覧か「説明の要らない略語」にある
  const known = NW.glossary.map(g => new RegExp(g[1])), abbr = {};
  for (const id of Object.keys(NW.learn)) for (const m of new Set(pageText(NW.learn[id]).match(/(?<![\w.%\/-])[A-Z][A-Za-z]*[A-Z][A-Za-z0-9+]*(?![\w-])/g) || [])) (abbr[m] = abbr[m] || []).push(id);
  for (const [a, ids] of Object.entries(abbr)) if (ids.length > 1 && !R.plain.includes(a) && !R.names.test(a) && !known.some(r => r.test(a))) bad('略語', a, `どこで説明するかが決まっていない（${ids.slice(0, 4).join('、')}）`);

  // 4. ページごとに、必ず答える問いの節があり、前提の説明が先にある
  for (const [id, hs] of Object.entries(R.must)) {
    if (!NW.learn[id]) { bad('必須', id, '教材がない'); continue; }
    let last = -1;
    for (const h of hs) { const i = NW.learn[id].secs.findIndex(s => s.h === h); if (i < 0) bad('必須', id, `節「${h}」がない`); else { if (i < last) bad('必須', id, `節「${h}」が、前提にしている節より後になっていない`); last = Math.max(last, i); } }
  }

  // 5. 先頭は「〇〇とは」、使用例は最後
  for (const [id, L] of Object.entries(NW.learn)) {
    if (!/とは(（.*）)?$/.test(L.secs[0].h)) bad('並び', id, `先頭の節が「〇〇とは」でない: ${L.secs[0].h}`);
    const i = L.secs.findIndex(s => /^使用例/.test(s.h));
    if (i >= 0 && i < L.secs.length - 1) bad('並び', id, `使用例の後に節がある: ${L.secs[i + 1].h}`);
  }

  // 6. 「先に読む教材」は、学ぶ順で前にある
  for (const id of order) for (const p of NW.learnOrder.pre(id)) if (pos(p) >= pos(id)) bad('前提', id, `先に読む教材 ${p} が学ぶ順で後にある`);
  return out;
}

if (require.main === module) {
  const { NW, warns } = load(), R = require('./learn_order_rules.js');
  if (process.argv.includes('--list')) {
    let n = 0;
    NW.learnOrder.list().forEach((id, i) => { const tx = pageText(NW.learn[id]), a = NW.learnOrder.ahead(id).filter(g => new RegExp(g[1]).test(tx)).map(g => g[0]); n += a.length; if (a.length) console.log(`${i + 1}. ${id}: ${a.join('、')}`); });
    console.log(`計 ${n} 件（どれも画面で短い説明が付く）`);
  } else {
    const out = warns.map(w => `[読み込み] ${w}`).concat(check(NW, R));
    out.forEach(l => console.log(l));
    console.log(out.length ? `\n${out.length} 件。直し方は docs/learn-order.md` : `教材 ${Object.keys(NW.learn).length} ページ、用語 ${NW.glossary.length} 件: 問題なし`);
    process.exitCode = out.length ? 1 : 0;
  }
}
module.exports = { load, check };
