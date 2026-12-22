// サイト内の用語が tools/terms_rules.js の決まりどおりかを調べる
//   node tools/terms.js            使わない言い方が残っていれば場所を出して終了コード 1
//   node tools/terms.js --fix      自動で直せるものを置き換える（前後の文は必ず読み直す）
//   node tools/terms.js --doc      docs/terms.md を作り直す
// 画面に出る文字だけを見る。JS は文字列だけが対象で、コメントと、回答の判定に使う正規表現は見ない
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const GROUPS = require('./terms_rules.js');
const RULES = GROUPS.flatMap(g => g.rules);

// ---------------------------------------------------------------- 対象のファイル
const list = (dir, ext, deep) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? (deep ? list(`${dir}/${e.name}`, ext, deep) : []) : e.name.endsWith(ext) ? [`${dir}/${e.name}`] : []);
// content/topologies.js は topologies/*.yaml から作るので、元の YAML を見る
const targets = () => [...list('content', '.js', true).filter(f => f !== 'content/topologies.js'), ...list('js', '.js'), ...list('topologies', '.yaml'), 'index.html', 'README.md'];

// ---------------------------------------------------------------- 画面に出る文字の範囲
// JS の文字列（'…' "…" `…`）の [開始, 終了) を返す。${…} の中はコードとして読む
function jsStrings(s) {
  const out = [], stack = [];
  let i = 0, prev = '';
  const template = () => {
    let from = i;
    while (i < s.length) {
      if (s[i] === '\\') i += 2;
      else if (s[i] === '`') { out.push([from, i++]); prev = '`'; return; }
      else if (s[i] === '$' && s[i + 1] === '{') { out.push([from, i]); i += 2; stack.push('$'); prev = '{'; return; }
      else i++;
    }
  };
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) i++;
    else if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; }
    else if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i + 2) + 2; if (i < 2) i = s.length; }
    else if (c === "'" || c === '"') {
      const from = ++i;
      while (i < s.length && s[i] !== c && s[i] !== '\n') i += s[i] === '\\' ? 2 : 1;
      out.push([from, i++]); prev = c;
    } else if (c === '`') { i++; template(); }
    else if (c === '/' && (/^$|[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /(?:^|\W)(?:return|typeof|case|in|of)\s*$/.test(s.slice(Math.max(0, i - 12), i)))) {
      let cls = false;
      for (i++; i < s.length && s[i] !== '\n' && (cls || s[i] !== '/'); i++) { if (s[i] === '\\') i++; else if (s[i] === '[') cls = true; else if (s[i] === ']') cls = false; }
      i++; while (/[a-z]/.test(s[i] || '')) i++;
      prev = '/x';
    } else {
      if (c === '{') stack.push('{');
      if (c === '}' && stack.pop() === '$') { i++; template(); continue; }
      prev = c; i++;
    }
  }
  return out;
}
const COMMENT = { '.yaml': /^\s*#.*$/gm, '.html': /<!--[\s\S]*?-->/g };
function ranges(file, s) {
  const ext = path.extname(file);
  if (ext === '.js') return jsStrings(s);
  const out = []; let at = 0;
  if (COMMENT[ext]) for (const m of s.matchAll(COMMENT[ext])) { out.push([at, m.index]); at = m.index + m[0].length; }
  return [...out, [at, s.length]];
}

// ---------------------------------------------------------------- 照合と置き換え
const JA = /[ぁ-んァ-ヴー一-龥]/;
const joined = r => r.re || (r.re = new RegExp(r.ng.map(x => x.source).join('|'), 'g'));
function check(file, s) {
  const hits = [];
  for (const [a, b] of ranges(file, s)) {
    const t = s.slice(a, b);
    for (const r of RULES) for (const m of t.matchAll(joined(r))) hits.push({ file, at: a + m.index, line: s.slice(0, a + m.index).split('\n').length, word: m[0], use: r.use, near: s.slice(Math.max(a, a + m.index - 14), Math.min(b, a + m.index + m[0].length + 14)).replace(/\s+/g, ' ') });
  }
  return hits;
}
// 英数字と日本語の間は、サイトの書き方に合わせて空白を 1 つにする（日本語どうしの間に残った空白は消す）
const put = (t, r) => t.replace(joined(r), (...m) => {
  const at = m[m.length - 2], w = m[0], before = t[at - 1] || '', after = t[at + w.length] || '';
  const head = /^\w/.test(r.use) ? (JA.test(before) ? ' ' : '') : /^\w/.test(w) ? '\u0001' : '';
  const tail = /\w$/.test(r.use) ? (JA.test(after) ? ' ' : '') : /\w$/.test(w) ? '\u0002' : '';
  return head + r.use + tail;
}).replace(/([ぁ-んァ-ヴー一-龥]) \u0001/g, '$1').replace(/\u0002 (?=[ぁ-んァ-ヴー一-龥])/g, '').replace(/\u0002(?=[A-Za-z0-9])/g, ' ').replace(/[\u0001\u0002]/g, '');
function fix(file, s) {
  let out = '', at = 0;
  for (const [a, b] of ranges(file, s)) {
    let t = s.slice(a, b);
    for (const r of RULES) if (r.fix !== false) t = put(t, r);
    out += s.slice(at, a) + t; at = b;
  }
  return out + s.slice(at);
}

// ---------------------------------------------------------------- 一覧のページ
function doc() {
  const L = ['# 用語の一覧', '', '<!-- tools/terms_rules.js から作る。直すときは元を直して node tools/terms.js --doc -->', '',
    'サイト（課題・教材・構成図・画面の文字）では、同じものを同じ言葉で呼びます。使う言葉と、使わない言い方の一覧です。', '',
    '- PR ごとに `node tools/terms.js` が走り、使わない言い方が残っていると失敗します（`.github/workflows/terms.yml`）。',
    '- 新しい言い方の揺れを見つけたら、`tools/terms_rules.js` に足して `node tools/terms.js --fix` で全体を直します。',
    '- CLI の出力・コマンド・製品の画面の表記は、実物どおりに書きます。', ''];
  for (const g of GROUPS) {
    L.push(`## ${g.group}`, '', '| 使う言葉 | 使わない言い方 | 使い分け・例外 |', '|---|---|---|');
    for (const r of g.rules) L.push(`| ${r.use} | ${(r.avoid || r.ng.map(simple)).join('、')} | ${r.note || ''} |`);
    L.push('');
  }
  return L.join('\n');
}
// 正規表現から、前後の条件と省略できる文字を除いた見本の語を作る
function simple(re) {
  let s = re.source, p;
  do { p = s; s = s.replace(/\(\?<?[!=][^()]*\)/g, ''); } while (s !== p);
  return s.replace(/\(\?:([^()|]*)(?:\|[^()]*)?\)\??/g, '$1').replace(/\([^()]*\)\?/g, '').replace(/\[[^\]]*\]\{[^}]*\}/g, '…').replace(/(.)\?/g, (m, c) => c === ' ' ? ' ' : c).replace(/\\d\+/g, 'N');
}

module.exports = { jsStrings, check, fix, doc, targets };

if (require.main === module) {
  const arg = process.argv[2], read = f => fs.readFileSync(path.join(root, f), 'utf8');
  if (arg === '--doc') fs.writeFileSync(path.join(root, 'docs/terms.md'), doc());
  else {
    if (arg === '--fix') for (const f of targets()) { const s = read(f), t = fix(f, s); if (s !== t) fs.writeFileSync(path.join(root, f), t); }
    const hits = targets().flatMap(f => check(f, read(f)));
    for (const h of hits) console.log(`${h.file}:${h.line}  「${h.word}」→「${h.use}」  …${h.near}…`);
    console.log(hits.length ? `\n使わない言い方が ${hits.length} か所あります。決まりは docs/terms.md` : '用語はすべて一覧どおりです');
    process.exitCode = hits.length ? 1 : 0;
  }
}
