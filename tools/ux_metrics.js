#!/usr/bin/env node
// UI の自動計測（AI の判断を入れないチェック）。docs/design/README.md の「自動計測」を参照。
//
//   node tools/ux_metrics.js                      # 主要画面を計測して表を出す
//   node tools/ux_metrics.js --out now.json       # 結果を JSON で保存
//   node tools/ux_metrics.js --base main.json     # 保存した結果との差を出す（PR の確認用）
//   node tools/ux_metrics.js --shots out/         # 各画面のスクリーンショットも保存（レビュー用）
//   node tools/ux_metrics.js --root /path/to/dir  # 別のチェックアウトを計測（既定はこのリポジトリ）
//   node tools/ux_metrics.js --pages '#/,#/lab/l2-access-vlan'
//
// 数字は目標値ではなく、変更の前後で増えたか減ったかを見るためのもの。
// 必要なもの: Node.js と playwright（npm i -D playwright など）。
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(opt('--root', path.join(__dirname, '..')));
const OUT = opt('--out');
const BASE = opt('--base');
const SHOTS = opt('--shots');
const PAGES = (opt('--pages') || [
  '#/', '#/roadmap', '#/lab/l2-access-vlan', '#/skills', '#/learn', '#/learn/l2-stp',
  '#/drills', '#/drill/subnet', '#/parts', '#/guide',
].join(',')).split(',');
const WIDTHS = [1280, 1024, 768];

// 判例集（docs/design/casebook.md）で NG にした言い回し。増やすときは判例集と一緒に直す。
const NG_PHRASES = [
  'しましょう', 'おすすめ', '大切です', 'ポイントです', '重要です', '大事です', '癖をつけ', '鉄則', '王道', '基礎体力', '副作用',
  'お願い', '通り道', '保険', '物差し', '土台', '主役', '元気',
];

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };
function serve(root) {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!p.startsWith(root)) { rsp.writeHead(403); return rsp.end(); }
      fs.readFile(p, (e, b) => {
        if (e) { rsp.writeHead(404); return rsp.end(); }
        rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
        rsp.end(b);
      });
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

// ページ内で実行する計測。
function measure(ngPhrases) {
  const app = document.querySelector('#app') || document.body;
  const vis = el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0;
  };
  const rgb = c => {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (p.length > 3 && p[3] === 0) return null;
    return p.slice(0, 3);
  };
  const hsl = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    return [h, s, l];
  };
  // 有彩色を色相 30° ごとの「色の系統」にまとめる。淡い塗りと濃い枠の同系色は 1 系統。
  const family = c => {
    const v = rgb(c); if (!v) return null;
    const [h, s, l] = hsl(v);
    // 彩度だけで見ると暗いスレート系（Tailwind の slate-800 など）が有彩色に入るので、色の幅（chroma）で見る。
    // 淡い塗り（blue-50 など）は chroma が小さいので、明るくて彩度の高いものは有彩色に含める。
    const chroma = (Math.max(...v) - Math.min(...v)) / 255;
    if (!(chroma >= 0.12 || (l >= 0.85 && l <= 0.96 && s >= 0.6))) return null;
    return Math.round(h / 30) % 12;
  };
  const NAMES = ['赤', '橙', '黄', '黄緑', '緑', '緑2', '青緑', '水色', '青', '藍', '紫', '赤紫'];

  // 図（幅 120px 以上の SVG）ごとの色の系統数
  const figs = [...app.querySelectorAll('svg')].filter(s => vis(s) && s.getBoundingClientRect().width >= 120 && !s.parentElement.closest('svg'));
  const figFamilies = figs.map(svg => {
    const f = new Set();
    svg.querySelectorAll('*').forEach(el => {
      // defs 内の矢じりなどは使われなくても定義されているので数えない（使われた矢じりは線と同じ色）
      if (el.closest('defs, marker, symbol, clipPath, mask, pattern') || /^(defs|title|desc|style)$/i.test(el.tagName)) return;
      const s = getComputedStyle(el);
      [s.fill, s.stroke].forEach(c => { const k = family(c); if (k !== null) f.add(k); });
    });
    return f.size;
  });

  // HTML 部分（図の外）
  const els = [...app.querySelectorAll('*')].filter(el => !el.closest('svg') && vis(el));
  const pageFam = new Set(), exact = new Set();
  const boxes = [];
  let accentLines = 0, pseudoDots = 0, coloredText = 0, warnBoxes = 0, badges = 0;
  const sides = ['Top', 'Right', 'Bottom', 'Left'];
  for (const el of els) {
    const s = getComputedStyle(el);
    const cols = [s.color, s.backgroundColor];
    const bw = sides.map(k => parseFloat(s['border' + k + 'Width']) * (s['border' + k + 'Style'] === 'none' ? 0 : 1));
    sides.forEach((k, i) => { if (bw[i] > 0) cols.push(s['border' + k + 'Color']); });
    cols.forEach(c => { const v = rgb(c); if (v) exact.add(v.join(',')); const k = family(c); if (k !== null) pageFam.add(k); });
    const framed = bw.every(w => w >= 1) && rgb(s.borderTopColor);
    const shadow = s.boxShadow && s.boxShadow !== 'none';
    if ((framed || shadow) && !/^(INPUT|BUTTON|SELECT|TEXTAREA|IMG|CODE|KBD)$/.test(el.tagName)) boxes.push(el);
    // 左端だけ太い線（4 辺に枠のあるカードに重ねたものも含む）
    if (bw[3] >= 3 && bw[3] >= bw[1] * 2 && family(s.borderLeftColor) !== null) accentLines++;
    // CSS の ::before / ::after で描いた色付きの小さな印（種別の ● など）
    for (const pe of ['::before', '::after']) {
      const ps = getComputedStyle(el, pe);
      if (ps.content === 'none' || ps.content === 'normal') continue;
      const w = parseFloat(ps.width), h = parseFloat(ps.height);
      if (/[●◆■▶]/.test(ps.content) || (w > 0 && w <= 16 && h > 0 && h <= 16 && family(ps.backgroundColor) !== null)) pseudoDots++;
    }
    const ownText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (ownText && el.tagName !== 'A' && !el.closest('a,button,pre,code,.term,.cli') && family(s.color) !== null) coloredText++;
    const bg = rgb(s.backgroundColor);
    if (bg) { const [h, sat, l] = hsl(bg); if (h >= 38 && h <= 62 && sat > 0.4 && l > 0.8) warnBoxes++; }
    const r = el.getBoundingClientRect();
    if (ownText && /inline/.test(s.display) && parseFloat(s.borderRadius) >= 6 && (rgb(s.backgroundColor) || bw[0] > 0)
        && el.textContent.trim().length <= 16 && r.height < 36 && !/^(BUTTON|A|INPUT)$/.test(el.tagName)) badges++;
  }
  const boxSet = new Set(boxes);
  const depth = el => { let d = 0; for (let p = el.parentElement; p; p = p.parentElement) if (boxSet.has(p)) d++; return d; };
  const maxNest = boxes.reduce((m, b) => Math.max(m, depth(b) + 1), 0);

  const text = app.innerText || '';
  const allText = app.textContent || '';
  const emoji = (text.match(/\p{Extended_Pictographic}/gu) || []).filter(c => !/[©®™✓✔✕✖]/.test(c)).length;
  const dots = (text.match(/[●◆■▶]/g) || []).length;
  const circled = (text.match(/[\u2460-\u2473\u2776-\u277f]/g) || []).length;
  const ng = {};
  ngPhrases.forEach(p => { const n = allText.split(p).length - 1; if (n) ng[p] = n; });
  const emphasis = { バッジ: badges, 絵文字: emoji, '●◆■▶': dots + pseudoDots, 丸数字: circled, 左端の色線: accentLines, 黄色の囲み: warnBoxes, 色付き文字: coloredText };

  return {
    figures: figs.length,
    figures3plus: figFamilies.filter(n => n >= 3).length,
    figures5plus: figFamilies.filter(n => n >= 5).length,
    figMaxFamilies: figFamilies.reduce((a, b) => Math.max(a, b), 0),
    pageFamilies: [...pageFam].sort((a, b) => a - b).map(i => NAMES[i]),
    exactColors: exact.size,
    boxes: boxes.length,
    maxNest,
    emphasis,
    emphasisKinds: Object.values(emphasis).filter(n => n > 0).length,
    ngPhrases: ng,
  };
}

function layoutCheck() {
  const over = document.documentElement.scrollWidth - window.innerWidth;
  const wrapped = [];
  document.querySelectorAll('.badge, .chip, .tag, .tab, button, [class*="badge"], [class*="chip"]').forEach(el => {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
    if ((el.innerText || '').trim().includes('\n')) return; // もともと複数行の部品は対象外
    const rg = document.createRange(); rg.selectNodeContents(el);
    const tops = new Set([...rg.getClientRects()].filter(q => q.width > 1).map(q => Math.round(q.top / 4)));
    if (tops.size > 1) wrapped.push(el.textContent.trim().slice(0, 20));
  });
  return { overflowPx: Math.max(0, over), wrapped: [...new Set(wrapped)] };
}

(async () => {
  const srv = await serve(ROOT);
  const url = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  const result = {};
  for (const hash of PAGES) {
    const r = { layout: {} };
    for (const w of WIDTHS) {
      const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
      const errs = [];
      page.on('pageerror', e => errs.push(String(e)));
      await page.goto(url + hash);
      await page.waitForTimeout(500);
      if (w === WIDTHS[0]) {
        Object.assign(r, await page.evaluate(measure, NG_PHRASES));
        if (errs.length) r.pageErrors = errs;
        if (SHOTS) {
          fs.mkdirSync(SHOTS, { recursive: true });
          const name = (hash.replace(/^#\/?/, '') || 'top').replace(/[^\w-]+/g, '_');
          await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
        }
      }
      r.layout[w] = await page.evaluate(layoutCheck);
      await page.close();
    }
    result[hash] = r;
  }
  await browser.close();
  srv.close();

  if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
  const base = BASE ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null;
  const d = (h, f) => {
    const v = f(result[h]);
    if (!base || !base[h]) return String(v);
    const b = f(base[h]);
    return v === b ? String(v) : `${b}→${v}`;
  };
  const cols = [
    ['図', r => r.figures], ['図(3系統以上)', r => r.figures3plus], ['図(5系統以上)', r => r.figures5plus],
    ['色の系統(図の外)', r => r.pageFamilies.length], ['色(実数)', r => r.exactColors],
    ['枠・影の囲み', r => r.boxes], ['入れ子の段', r => r.maxNest], ['強調の種類', r => r.emphasisKinds],
    ['左端の色線', r => r.emphasis['左端の色線']], ['絵文字', r => r.emphasis['絵文字']],
    ['NG 言い回し', r => Object.values(r.ngPhrases).reduce((a, b) => a + b, 0)],
    ['はみ出し(1280/1024/768)', r => WIDTHS.map(w => r.layout[w].overflowPx ? 'あり' : '-').join('/')],
    ['折れたバッジ等', r => WIDTHS.reduce((a, w) => a + r.layout[w].wrapped.length, 0)],
  ];
  console.log('| 画面 | ' + cols.map(c => c[0]).join(' | ') + ' |');
  console.log('|---|' + cols.map(() => '---:').join('|') + '|');
  for (const h of PAGES) console.log(`| ${h} | ` + cols.map(c => d(h, c[1])).join(' | ') + ' |');
  console.log('');
  for (const h of PAGES) {
    const r = result[h], notes = [];
    if (Object.keys(r.ngPhrases).length) notes.push('NG 言い回し: ' + Object.entries(r.ngPhrases).map(([k, v]) => `${k}×${v}`).join('、'));
    WIDTHS.forEach(w => { if (r.layout[w].wrapped.length) notes.push(`${w}px で折れた: ${r.layout[w].wrapped.join('、')}`); });
    if (r.pageErrors) notes.push('ページのエラー: ' + r.pageErrors.join(' / '));
    if (notes.length) console.log(`- ${h}: ` + notes.join(' ／ '));
  }
})().catch(e => { console.error(e); process.exit(1); });
