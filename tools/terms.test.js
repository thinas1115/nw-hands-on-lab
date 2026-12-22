const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { check, fix, doc, jsStrings } = require('./terms.js');
const words = s => check('content/x.js', s).map(h => `${h.word}→${h.use}`);

test('使わない言い方を見つける', () => {
  assert.deepEqual(words("x('通信要件表を作る')"), ['通信要件表→通信マトリクス']);
  assert.deepEqual(words("x('サーバーのインターフェース')"), ['サーバー→サーバ', 'インターフェース→IF'].sort((a, b) => a.startsWith('イ') ? -1 : 1));
  assert.deepEqual(words("x('PAT（overload）')"), ['PAT→NAPT']);
  assert.deepEqual(check('topologies/x.yaml', 'name: 通信要件表\n').length, 1);
});
test('コメントと、回答の判定に使う正規表現は見ない', () => {
  assert.deepEqual(words("// 通信要件表\n/* 通信要件表 */ const a = { kw: /(混雑|切戻)/ };"), []);
  assert.deepEqual(words("const a = b / 2; x('混雑'); const c = d / 3;"), ['混雑→輻輳']);
});
test('テンプレートの中の文字と、${…} の中の文字列を見る', () => {
  const s = "x(`混雑 ${f({ a: '閾値' })} 廃棄`)";
  assert.deepEqual(jsStrings(s).map(([a, b]) => s.slice(a, b)), ['混雑 ', '閾値', ' 廃棄']);
  assert.equal(words(s).length, 3);
});
test('コマンド・出力・決めた例外はそのまま', () => {
  for (const s of ['set ip next-hop 10.0.0.1', 'neighbor 10.0.0.1 next-hop-self', 'Voice VLAN: 20', 'L3SW1 にログイン', 'IF（インターフェース）', 'インターフェース ID', '切り替える、切り替わる、切り替え、', 'クロス接続', 'テールドロップ', 'ip nat pool PAT-POOL 203.0.113.17', 'Cisco の文書では PAT と呼びます', 'LAG（EtherChannel）', '単一障害点（SPOF）', 'デフォルトゲートウェイ', 'スタックのアクティブ']) assert.deepEqual(words(`x('${s}')`), [], s);
});
test('置き換えるとき、英数字と日本語の間の空白をそろえる', () => {
  const f = s => fix('content/x.js', `x('${s}')`).slice(3, -2);
  assert.equal(f('受信インターフェースの向き'), '受信 IF の向き');
  assert.equal(f('アクセス SW の先'), 'アクセススイッチの先');
  assert.equal(f('アクセス SW 1 台'), 'アクセススイッチ 1 台');
  assert.equal(f('この next-hop に送る'), 'このネクストホップに送る');
});
test('docs/terms.md が一覧の元と同じ', () => {
  assert.equal(fs.readFileSync(path.join(__dirname, '../docs/terms.md'), 'utf8'), doc(), 'node tools/terms.js --doc で作り直す');
});
