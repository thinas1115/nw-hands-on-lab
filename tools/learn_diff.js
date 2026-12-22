// 教材（#/learn）の説明が減っていないかを、変更前と変更後で比べる
//
//   node tools/learn_diff.js                         main との分岐点と作業中のファイルを比べ、PR 説明に貼る一覧を出す
//   node tools/learn_diff.js --base <rev> --head <rev>   コミット同士を比べる
//   node tools/learn_diff.js --pr-body body.md       PR 説明の理由を照合し、理由のない項目があれば終了コード 1
//
// 理由が要るもの: 本文から消えた・「詳しく」へ移った・別のページへ移った 節、図、説明文と、「詳しく」から消えたもの。
// 見出しの変更、節の統合、同じ見出しでの図の描き直し、言い回しの書き換えは「参考」に出すだけで、理由は求めない。
// 決まりと PR 説明の書き方は docs/learn-diff.md
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');

// ---------------------------------------------------------------- 教材の読み込み
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const reader = rev => rev ? f => git('show', `${rev}:${f}`) : f => fs.readFileSync(path.join(root, f), 'utf8');

function loadPages(rev) {
  const read = reader(rev), errors = [];
  const ctx = { console: { log() {}, warn() {}, error() {} }, document: { addEventListener() {}, querySelector() { return null; } }, location: { hash: '' } };
  ctx.window = ctx; vm.createContext(ctx);
  const srcs = [...read('index.html').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m => m[1]).filter(s => /learnkit|registry|skillmap|content\/learn\//.test(s));
  // ブラウザと同じく、エラーになったファイルは飛ばして次を読む（消えた教材は比較で見つかる）
  for (const s of srcs) try { vm.runInContext(read(s), ctx, { filename: s }); } catch (e) { errors.push(`${s}: ${String(e.message || e).split('\n')[0]}`); }
  // 画面に出るタブだけを対象にする
  const def = read('js/app.js').match(/const LEARN_TABS = \[([\s\S]*?)\n\s*\];/);
  if (!def) throw new Error('js/app.js の LEARN_TABS が見つかりません');
  const tabs = [...def[1].matchAll(/^\s*\['(\w+)', '([^']+)'/gm)].map(m => [m[1], m[2]]);
  const { learn = {}, learnTab = {}, skillIndex = {} } = ctx.NW || {}, pages = {};
  for (const id of Object.keys(learn)) for (const [k, name] of tabs) {
    const L = k === 'base' ? learn[id] : (learnTab[id] || {})[k];
    if (L) pages[`${id}/${k}`] = buildPage(L, `${(skillIndex[id] || {}).name || id}（${id}）の${name}タブ`);
  }
  return { pages, errors };
}

// ---------------------------------------------------------------- 節・図・文への分解
const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', nbsp: ' ', '#39': "'" };
const plain = h => h.replace(/<[^>]*>/g, '').replace(/&(lt|gt|amp|quot|nbsp|#39);/g, (m, k) => ENT[k]).replace(/[\s\u200b]+/g, ' ').trim();
const sentences = html => html.split(/<\/(?:p|li|tr|h\d|div)>|<br\s*\/?>/).flatMap(x => plain(x.replace(/<\/t[dh]>/g, ' ')).split(/(?<=。)/)).map(x => x.trim()).filter(x => x.length > 1);
const figText = f => [...f.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => plain(m[1])).filter(Boolean).join('|');

// 節 1 つを { h, body: { figs, text }, deep: { figs, text, items: 「詳しく」の項目ごとの { h, figs, text } } } にする
function buildPage(L, name) {
  const secs = [], sec = h => { let s = secs.find(x => x.h === h); if (!s) secs.push(s = { h, body: { figs: [], text: [] }, deep: { figs: [], text: [], items: [] } }); return s; };
  const put = (z, x, title) => {
    if (x.fig) z.figs.push({ title, raw: x.fig, text: figText(x.fig) });
    if (x.body) z.text.push(...sentences(String(x.body)));
    for (const [cap, lines] of x.cfg || []) z.text.push(cap, ...lines.map(l => l.trim()).filter(l => l.length > 1));
  };
  // 本文に <details> で折りたたんだ部分は「詳しく」と同じ扱いにする
  const split = (s, x, title) => {
    const folded = [], body = String(x.body || '').replace(/<details[\s\S]*?<\/details>/g, m => { folded.push(m); return ''; });
    put(s.body, { fig: x.fig, body, cfg: x.cfg }, title);
    folded.forEach(b => put(s.deep, { body: b }));
  };
  if (L.lead) split(sec('概要'), { body: L.lead });
  for (const x of L.secs || []) {
    const s = sec(x.h);
    split(s, x, x.h);
    (x.parts || []).forEach(p => { if (p.h) s.body.text.push(p.h); split(s, p, p.h || x.h); });
    (x.deep || []).forEach(d => { const z = { h: d.h || x.h, figs: [], text: [d.h || x.h] }; put(z, d, z.h); s.deep.items.push(z); s.deep.figs.push(...z.figs); s.deep.text.push(...z.text); });
  }
  if (L.cmds) L.cmds.forEach(([c, d]) => split(sec('現場で使うコマンド'), { body: `${String(c).replace(/&/g, '&amp;').replace(/</g, '&lt;')} ${d}` }));
  if (L.pitfalls) L.pitfalls.forEach(p => split(sec('よくあるつまずき'), { body: p }));
  return { name, secs };
}

// ---------------------------------------------------------------- 比較
const grams = new Map();
const gram = s => { let g = grams.get(s); if (!g) { g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); grams.set(s, g); } return g; };
const sim = (a, b) => { if (a === b) return 1; const x = gram(a), y = gram(b); if (!x.size || !y.size) return 0; let n = 0; for (const g of x) if (y.has(g)) n++; return 2 * n / (x.size + y.size); };
const SAME_FIG = 0.6;    // 図の中の文字がこれ以上似ていれば同じ図
const SAME_SENT = 0.5;   // 文がこれ以上似ていれば同じ文（言い回しの変更）
const SHRUNK = 0.7;      // 図の文字数がこれ未満になったら、図の内容が減ったとみなす
const MIN_CHARS = 40;    // 説明文が減ったとみなす文字数（およそ 1 文）
const chars = a => a.reduce((n, x) => n + x.length, 0);
const hash = (...a) => crypto.createHash('sha1').update(a.join('\n')).digest('hex').slice(0, 8);

// 図を 1 対 1 で対応付ける。同じ図 → 文字が似た図 → 同じ見出しの図 の順
function pairFigs(olds, news) {
  const pair = new Map(), left = new Set(news);
  const link = (o, n) => { pair.set(o, n); left.delete(n); };
  for (const o of olds) { const n = [...left].find(x => x.raw === o.raw && x.h === o.h) || [...left].find(x => x.raw === o.raw); if (n) link(o, n); }
  const cand = [];
  for (const o of olds) if (!pair.has(o)) for (const n of left) { const v = sim(o.text, n.text); if (v >= SAME_FIG) cand.push([v, o, n]); }
  cand.sort((a, b) => b[0] - a[0]).forEach(([, o, n]) => { if (!pair.has(o) && left.has(n)) link(o, n); });
  for (const o of olds) if (!pair.has(o)) { const n = [...left].find(x => x.h === o.h && x.title === o.title) || [...left].find(x => x.title === o.title); if (n) link(o, n); }
  return pair;
}

// before / after は loadPages().pages。items = 理由が要るもの、notes = 参考
function compare(before, after) {
  const items = [], notes = [];
  const flat = (p, zone) => p ? p.secs.flatMap(s => s[zone].figs.map(f => Object.assign({}, f, { h: s.h }))) : [];
  const text = (p, zone) => p ? p.secs.flatMap(s => s[zone].text) : [];
  // 別のページの本文にあるか（同じ図・同じ文だけを見る）
  const where = new Map();
  for (const [k, p] of Object.entries(after)) for (const x of [...text(p, 'body'), ...flat(p, 'body').map(f => f.raw)]) where.set(x, (where.get(x) || new Set()).add(k));
  const elsewhere = (x, key) => { const k = [...(where.get(x) || [])].find(v => v !== key); return k && after[k].name; };

  for (const [key, p] of Object.entries(before)) {
    const q = after[key], add = (sec, kind, title, fate, detail, content) => items.push({ id: hash(key, sec, kind, title || '', fate, content), page: p.name, sec, kind, title, fate, detail });
    const note = (sec, msg) => notes.push({ page: p.name, sec, msg });
    const newBody = text(q, 'body'), newDeep = text(q, 'deep');
    const has = (s, list) => list.includes(s) || list.some(x => sim(s, x) >= SAME_SENT);

    const quote = list => `${chars(list)} 字:「${list[0].slice(0, 40)}${list[0].length > 40 ? '…' : ''}」${list.length > 1 ? `ほか ${list.length - 1} 文` : ''}`;
    const figName = f => f.title === f.h ? '' : f.title;
    // 対応する図が残っていても、中の文字が大きく減っていれば内容が減ったとみなす
    const checkFigs = (olds, pair) => { for (const f of olds) {
      const n = pair.get(f); if (!n || n.raw === f.raw) continue;
      if (n.text.length < f.text.length * SHRUNK) add(f.h, '図', figName(f), '図の中の説明が減った', `図の文字 ${f.text.length} → ${n.text.length} 字`, f.raw + n.raw);
      else if (sim(f.text, n.text) < SAME_FIG) note(f.h, `図${figName(f) && `「${figName(f)}」`}を描き直した`);
    } };

    // ---- 本文
    const olds = flat(p, 'body'), pair = pairFigs(olds, flat(q, 'body')), lostFigs = olds.filter(o => !pair.has(o)), toDeep = pairFigs(lostFigs, flat(q, 'deep'));
    const fateOf = (deep, x) => { if (deep) return '「詳しく」へ移した'; const e = elsewhere(x, key); return e ? `別のページ「${e}」へ移した` : '本文から消えた'; };
    checkFigs(olds, pair);
    for (const s of p.secs) {
      const Z = s.body; if (!Z.figs.length && !Z.text.length) continue;
      const now = q && q.secs.find(x => x.h === s.h), N = now ? now.body : { figs: [], text: [] };
      const figs = lostFigs.filter(f => f.h === s.h).map(f => [fateOf(toDeep.has(f), f.raw), f]);
      const lost = Z.text.filter(x => !has(x, newBody)).map(x => [fateOf(has(x, newDeep), x), x]);
      const lostText = lost.map(x => x[1]), cut = chars(Z.text) - chars(N.text);

      // 節ごと無くなった: 1 件にまとめる。中身がほかの節に残っていれば見出しの変更か統合
      if (!N.figs.length && !N.text.length) {
        if (!figs.length && chars(lostText) < Math.max(MIN_CHARS, chars(Z.text) * 0.3)) { note(s.h, '見出しの変更か、ほかの節への統合（図と説明は本文に残っている）'); continue; }
        add(s.h, '節', '', [...new Set([...figs, ...lost].map(x => x[0]))].join('・'), `図 ${figs.length} 枚、説明 ${chars(lostText)} 字`, [...figs.map(x => x[1].raw), ...lostText].join('\n'));
        continue;
      }
      for (const [fate, f] of figs) add(s.h, '図', figName(f), fate, '', f.raw);
      if (!lost.length) continue;
      // 移した文はそのまま数える。消えた文は、同じ節の説明が短くなっていなければ書き換えとみなす
      const moved = lost.filter(x => x[0] !== '本文から消えた');
      const hit = chars(moved.map(x => x[1])) >= MIN_CHARS || (chars(lostText) >= MIN_CHARS && cut >= MIN_CHARS) ? (cut >= MIN_CHARS ? lost : moved) : [];
      if (hit.length) { const list = hit.map(x => x[1]); add(s.h, '説明文', '', [...new Set(hit.map(x => x[0]))].join('・'), quote(list), list.join('\n')); }
      else note(s.h, `説明文を書き換えた（${quote(lostText)}）`);
    }

    // ---- 「詳しく」。本文に出ていれば減っていない。項目ごとに、図も見出しも説明も無くなったものを出す
    const dOlds = flat(p, 'deep'), dPair = pairFigs(dOlds, [...flat(q, 'deep'), ...flat(q, 'body')]), rest = [...newDeep, ...newBody];
    checkFigs(dOlds, dPair);
    for (const s of p.secs) for (const d of s.deep.items) {
      const raws = new Set(d.figs.map(f => f.raw)), own = dOlds.filter(f => f.h === s.h && raws.has(f.raw)), figs = own.filter(f => !dPair.has(f));
      const lost = d.text.filter(x => !has(x, rest)), kept = rest.includes(d.h) || own.length > figs.length;
      if (figs.length || (!kept && chars(lost) >= Math.max(MIN_CHARS, chars(d.text) * 0.3))) add(s.h, '項目', d.h, '「詳しく」から消えた', `図 ${figs.length} 枚、説明 ${chars(lost)} 字`, [...figs.map(f => f.raw), ...lost].join('\n'));
      else if (lost.length) note(s.h, `「詳しく」の「${d.h}」の説明文を書き換えた（${quote(lost)}）`);
    }
  }
  return { items, notes };
}

// ---------------------------------------------------------------- PR 説明の一覧と理由
const HEAD = '## 教材から減った説明と理由', TODO = '（ここに書く）';
const label = i => `${i.page}「${i.sec}」の${i.kind}${i.title ? `「${i.title}」` : ''}: ${i.fate}${i.detail ? `（${i.detail}）` : ''}`;
const cell = s => s.replace(/\s+/g, ' ').replace(/([`*_<|[\]])/g, '\\$1');
const toList = (items, reasons = {}) => [HEAD, '', ...items.map(i => `- \`${i.id}\` ${cell(label(i))}\n  - 理由: ${reasons[i.id] || TODO}`)].join('\n');

// 「- `id` …」の行か、その次の項目までにある「理由: …」を読む
function parseReasons(body) {
  const out = {}; let id = null;
  for (const l of body.replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
    const m = l.match(/^\s*[-*]\s+`([0-9a-f]{8})`/); if (m) { id = m[1]; if (!(id in out)) out[id] = ''; } else if (/^#/.test(l)) id = null;
    const r = id && l.match(/^\s*[-*]\s+理由\s*[:：]\s*(.*)$/); if (r) out[id] = r[1].trim();
  }
  return out;
}
// ページの長さ・分量は理由にできない
const LENGTH = /(ページ|本文|節|説明|教材|文章|文|画面|縦)[^。、]{0,12}(長い|長く|長す|長さ|短く|伸び)|分量|文字数|ボリューム|コンパクト|スクロール|すっきり|簡潔|量を(調整|減ら|抑え)|量が(多|増)/;
function reasonError(r) {
  if (!r || r === TODO) return '理由が書かれていません';
  if (LENGTH.test(r)) return 'ページの長さや分量は理由にできません。内容で判断した理由を書くか、本文に戻してください';
  if (r.length < 10) return '理由が短すぎます。なぜ本文に要らないのかを書いてください';
  return '';
}
function check(items, body) {
  const reasons = parseReasons(body);
  return { reasons, bad: items.map(i => ({ item: i, error: reasonError(reasons[i.id]) })).filter(x => x.error), stale: Object.keys(reasons).filter(k => !items.some(i => i.id === k)) };
}

module.exports = { buildPage, compare, check, toList, parseReasons, reasonError, loadPages };

// ---------------------------------------------------------------- コマンド
if (require.main === module) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? '' : process.argv[i + 1]; };
  const head = arg('--head'), base = arg('--base') || git('merge-base', 'origin/main', head || 'HEAD').trim(), bodyFile = arg('--pr-body');
  const A = loadPages(base), B = loadPages(head), { items, notes } = compare(A.pages, B.pages);
  const out = [];
  if (B.errors.length) out.push('読み込みエラー（このファイルの教材は画面に出ません）:', ...B.errors.map(e => `- ${e}`), '');
  const res = bodyFile ? check(items, fs.readFileSync(bodyFile, 'utf8')) : null;
  if (!items.length) out.push('教材から減った節・図・説明文はありません。');
  else if (res && !res.bad.length) out.push(`教材から減ったもの ${items.length} 件。すべて理由があります。`, '', toList(items, res.reasons));
  else {
    if (res) out.push(`教材から減ったもの ${items.length} 件のうち ${res.bad.length} 件に、使える理由がありません。`, '', ...res.bad.map(b => `- \`${b.item.id}\` ${cell(label(b.item))}\n  - ${b.error}`), '', '本文に戻すか、下の一覧を PR 説明に貼って理由を書いてください（書き直すと自動で再チェックします）。', '');
    out.push(toList(items, res ? res.reasons : {}));
  }
  if (res && res.stale.length) out.push('', `PR 説明にあるが、今の差分にはない項目（消してよい）: ${res.stale.join(', ')}`);
  if (notes.length) out.push('', `<details><summary>参考: 書き換え・統合 ${notes.length} 件（理由は不要）</summary>`, '', ...notes.map(n => `- ${cell(`${n.page}「${n.sec}」: ${n.msg}`)}`), '', '</details>');
  console.log(out.join('\n'));
  if (B.errors.length || (res && res.bad.length)) process.exitCode = 1;
}
