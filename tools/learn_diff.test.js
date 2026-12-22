// node --test tools/learn_diff.test.js
const test = require('node:test'), assert = require('node:assert');
const { buildPage, compare, check, toList, reasonError } = require('./learn_diff.js');

const svg = (...t) => `<svg>${t.map(x => `<text x="1">${x}</text>`).join('')}</svg>`;
const F1 = svg('PC-A が ARP 要求を送る', 'スイッチが全ポートへ送る', 'PC-B が応答を返す');
const F2 = svg('優先度 4096 のルートブリッジ', 'ブロッキングポート', '指定ポート');
const T1 = '<p>ARP は IP アドレスから MAC アドレスを調べるプロトコルです。同じサブネットの全端末に要求を送り、該当する端末だけが応答します。</p>';
const T2 = '<p>スパニングツリーはルートブリッジを 1 台決めて、ループになるポートを止めます。</p>';
const base = () => ({ lead: '<p>L2 の基本です。</p>', secs: [
  { h: 'ARP とは', fig: F1, body: T1 },
  { h: 'STP とは', parts: [{ h: 'ルートの決まり方', fig: F2, body: T2 }], deep: [{ h: '優先度の決め方', fig: svg('設計値の例', 'コア 1 号機', 'コア 2 号機'), body: '<p>コアスイッチの優先度を小さくして、ルートの場所を固定します。後から足した機器がルートになるのを防ぎます。</p>' }] },
] });
const run = (edit, extra = {}) => { const a = base(), b = base(), n = edit(b) || b; return compare({ p: buildPage(a, 'P') }, Object.assign({ p: buildPage(n, 'P') }, extra)); };
const got = r => r.items.map(i => `${i.sec}/${i.kind}/${i.title}/${i.fate}`);

test('変更なし・追加だけなら何も出ない', () => {
  assert.deepEqual(got(run(() => {})), []);
  assert.deepEqual(got(run(b => { b.secs.unshift({ h: '新しい節', fig: svg('新'), body: '<p>追加した説明。</p>' }); })), []);
});
test('本文から節が消えた', () => assert.deepEqual(got(run(b => { b.secs.shift(); })), ['ARP とは/節//本文から消えた']));
test('ページごと消えても節を出す', () => {
  const r = compare({ p: buildPage(base(), 'P') }, {});
  assert.deepEqual(r.items.map(i => i.sec), ['ARP とは', 'STP とは', 'STP とは']);
});
test('図だけ消えた', () => assert.deepEqual(got(run(b => { delete b.secs[0].fig; })), ['ARP とは/図//本文から消えた']));
test('同じ図が 2 枚あるうちの 1 枚が消えた', () => {
  const two = () => ({ secs: [{ h: 'A', fig: F1, body: T1 }, { h: 'B', fig: F1, body: T2 }] }), b = two(); delete b.secs[1].fig;
  assert.deepEqual(got(compare({ p: buildPage(two(), 'P') }, { p: buildPage(b, 'P') })), ['B/図//本文から消えた']);
});
test('図と説明を「詳しく」へ移した', () => {
  const r = got(run(b => { const s = b.secs[1], [p] = s.parts; s.parts = []; s.body = '<p>ループを防ぐ仕組み。</p>'; s.deep.push(p); }));
  assert.deepEqual(r, ['STP とは/図/ルートの決まり方/「詳しく」へ移した', 'STP とは/説明文//「詳しく」へ移した']);
});
test('本文を <details> で折りたたんでも「詳しく」へ移したとみなす', () =>
  assert.deepEqual(got(run(b => { b.secs[0].body = `<details><summary>説明</summary>${T1}</details>`; })), ['ARP とは/説明文//「詳しく」へ移した']));
test('節ごと「詳しく」へ移した', () =>
  assert.deepEqual(got(run(b => { const s = b.secs.shift(); b.secs[0].deep.push(s); })), ['ARP とは/節//「詳しく」へ移した']));
test('説明文だけ消えた', () => assert.deepEqual(got(run(b => { b.secs[0].body = ''; })), ['ARP とは/説明文//本文から消えた']));
test('図の中の説明が減った', () => assert.deepEqual(got(run(b => { b.secs[0].fig = svg('PC-A が ARP 要求を送る'); })), ['ARP とは/図//図の中の説明が減った']));
test('「詳しく」の項目が消えた。本文へ出したときは出ない', () => {
  assert.deepEqual(got(run(b => { delete b.secs[1].deep; })), ['STP とは/項目/優先度の決め方/「詳しく」から消えた']);
  assert.deepEqual(got(run(b => { const [d] = b.secs[1].deep; delete b.secs[1].deep; b.secs[1].parts.push(d); })), []);
});
test('別のページへ移した', () => {
  const other = buildPage({ secs: [base().secs[0]] }, '別ページ');
  assert.deepEqual(got(run(b => { b.secs.shift(); }, { q: other })), ['ARP とは/節//別のページ「別ページ」へ移した']);
});
test('見出しの変更・言い回しの変更・図の描き直しは参考だけ', () => {
  for (const f of [
    b => { b.secs[0].h = 'ARP の動作'; },
    b => { b.secs[0].body = T1.replace('調べるプロトコルです', '調べるためのプロトコルです'); },
    b => { b.secs[0].fig = svg('要求（ブロードキャスト）', '該当する端末だけが返す', 'MAC アドレステーブルに学習', '以後はユニキャスト'); },
  ]) { const r = run(f); assert.deepEqual(got(r), []); }
  assert.equal(run(b => { b.secs[0].h = 'ARP の動作'; }).notes.length, 1);
});

test('理由の照合', () => {
  const { items } = run(b => { b.secs.shift(); }), id = items[0].id, md = r => toList(items, { [id]: r });
  assert.equal(check(items, '').bad.length, 1);
  assert.equal(check(items, toList(items)).bad.length, 1, '未記入のまま貼ったもの');
  assert.equal(check(items, md('ip-arp の基本タブに同じ説明があるため')).bad.length, 0);
  assert.equal(check(items, md('ip-arp の基本タブに同じ説明があるため').replace(/\n/g, '\r\n')).bad.length, 0, 'GitHub の改行');
  assert.equal(check(items, `<!-- ${md('ip-arp の基本タブに同じ説明があるため')} -->`).bad.length, 1, 'コメントの中は読まない');
  assert.deepEqual(check([], md('ip-arp の基本タブに同じ説明があるため')).stale, [id]);
});
test('長さ・分量は理由にできない', () => {
  for (const r of ['ページが長くなるため詳しくへ移した', '本文の分量を減らすため', '説明が長いので整理した', '文字数を抑えるためです', '情報量を調整するため移しました'])
    assert.match(reasonError(r), /長さや分量/, r);
  for (const r of ['トンネル IF で使うときだけ気になる点なので「詳しく」に置く', 'ケーブルの長さの表は l1-media の本文にあり重複していた'])
    assert.equal(reasonError(r), '', r);
});
