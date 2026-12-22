// 調査メモ（docs/research）の NG 語を探す: node tools/research_lint.js [ファイル...]
// 比喩・擬人化・言い換え・締めの定型句。判例集（docs/design/casebook.md）で NG になった語を足していく
const fs = require('fs'), path = require('path');
const NG = [
  'しましょう', 'おすすめ', '大切です', 'ポイントです', '重要です', '大事です', '鉄則', '王道', '基礎体力', '副作用',
  'お願い', '通り道', '保険', '物差し', '土台', '主役', '元気', '世界', '生死', '学び',
  '線', '印', 'すき間', '隙間', '一周', '細切れ', '嵐', '捨て', '壊れ', '取りこぼ', '話し合', '覚え', '詰まり', '主側', '従側', 'イメージ', 'あふれ', '混む', '事実上', '確実に', 'しっかり', 'きちんと', 'さまざま', 'カギ', '鍵となる', 'いわば', '魔法',
];
// 技術用語として正しい使い方の例外（「回線」「無線」「専用線」など）
const OK = ['切り捨て', '回線', '無線', '専用線', '有線', '幹線', '路線', '直線', '曲線', '線形', '配線', '断線', '結線', '抜線', '国民健康保険', '印加', '印刷', '目線', 'OS イメージ', '起動イメージ', 'イメージのハッシュ', 'したイメージ', 'するイメージ'];;
const files = process.argv.slice(2).length ? process.argv.slice(2) : (function walk(d) { return fs.readdirSync(d).flatMap(f => { const p = path.join(d, f); return fs.statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') && !p.endsWith('README.md') ? [p] : []; }); })('docs/research');
let n = 0;
for (const f of files) fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
  let l = line; OK.forEach(w => { l = l.split(w).join('　'.repeat(w.length)); });
  NG.filter(w => l.includes(w)).forEach(w => { n++; console.log(`${f}:${i + 1}: 「${w}」 ${line.trim().slice(0, 80)}`); });
});
console.log('TOTAL', n);
process.exitCode = n ? 1 : 0;
