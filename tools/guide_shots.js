// 使い方ページ（#/guide）の画面写真を img/guide/ に撮り直す。
// 画面を変えたら撮り直す: リポジトリ直下で python3 -m http.server 8811 を立てて  node tools/guide_shots.js [http://localhost:8811/]
// 番号の丸は撮影時だけページに足す（使い方ページの番号付きの説明と対応）。進み具合は空の状態で撮る。
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, '..', 'img', 'guide');
const BASE = (process.argv[2] || 'http://localhost:8811/') + 'index.html';

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(BASE + '#/'); await p.evaluate(() => localStorage.clear());
  const go = async h => { await p.goto(BASE + h); await p.reload(); await p.waitForTimeout(500);
    await p.addStyleTag({ content: '.topbar{position:static!important}' }); };
  // ターミナル・キャプチャの空いた下側を詰める（写真だけ）
  const fit = () => p.addStyleTag({ content: '.term-body{height:auto!important;min-height:0!important}'+
    '.lab-right{position:static!important}.cap-list,.cap-detail{height:auto!important}.lab-layout{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)!important}' });
  // 番号の丸。sel の要素（text があればその文字を含む要素）の左上から (dx,dy) に置く
  const mark = (n, sel, text = null, dx = -12, dy = -12) => p.evaluate(([n, sel, text, dx, dy]) => {
    // dx が 'r' なら要素の右端の外に置く
    const el = [...document.querySelectorAll(sel)].find(e => !text || e.textContent.includes(text));
    if (!el) throw new Error('not found: ' + sel + ' ' + text);
    const r = el.getBoundingClientRect(), m = document.createElement('div');
    m.textContent = n;
    m.style.cssText = `position:absolute;left:${r.left + scrollX + (dx === 'r' ? r.width + 6 : dx)}px;top:${r.top + scrollY + dy}px;width:24px;height:24px;border-radius:50%;background:#1f6feb;color:#fff;font:700 14px/24px sans-serif;text-align:center;z-index:9999;box-shadow:0 0 0 2px #fff`;
    document.body.appendChild(m);
  }, [n, sel, text, dx, dy]);
  const bb = async sel => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; }, sel);
  const pad = (r, a = 12) => ({ x: Math.max(0, r.x - a), y: Math.max(0, r.y - a), width: r.width + a * 2, height: r.height + a * 2 });
  const shot = async (name, clip) => { await p.screenshot({ path: path.join(OUT, name + '.png'), clip, fullPage: true }); console.log(name); };
  const type = async cmds => { for (const c of cmds) { const i = p.locator('#termBody input'); await i.fill(c); await i.press('Enter'); await p.waitForTimeout(60); } };
  const dev = d => p.click(`#termTabs button[data-d="${d}"]`);

  // 課題の進め方の 3 枚は、使い方ページでほぼ等倍に載るよう 640px 前後で切り出す
  // スキルツリー: ① 次の 1 歩 ② 今開いているノード
  await go('#/tree');
  await mark('1', '.st-nextbar', null, -23, -2);
  await mark('2', '.st-v.next', null, -14, -12);
  {
    const a = await bb('.st-nextbar'), n = await bb('.st-v.next');
    await shot('tree', { x: 0, y: a.y - 6, width: 660, height: n.y + n.height + 60 - (a.y - 6) });
  }

  // 課題ページの左側: ① 状況 ② 構成図（ターミナルは CLI の写真で見せる）
  await go('#/lab/l2-access-vlan');
  await mark('1', '.scenario .section-title', null, -30, -4);
  await mark('2', '.scenario .section-title', '構成図', -30, -4);
  {
    const c = await bb('.scenario'), t = await bb('.topo-box');
    await shot('lab', { x: c.x - 8, y: c.y - 8, width: c.width + 16, height: t.y + 64 - (c.y - 8) });
  }

  // 設問: 2 回間違えたときの表示（回答ボタンから下）
  {
    const ans = await p.evaluate(() => NW.labs.find(l => l.id === 'l2-access-vlan').tasks.findIndex(t => t.kind === 'choice'));
    const sel = `.task[data-i="${ans}"]`;
    const right = await p.evaluate(i => NW.labs.find(l => l.id === 'l2-access-vlan').tasks[i].answer, ans);
    const wrong = right === 0 ? 1 : 0;
    await p.addStyleTag({ content: '.qnum{display:none!important}' });
    for (let k = 0; k < 2; k++) { await p.click(`${sel} input[value="${wrong}"]`); await p.click(`${sel} button.primary`); }
    await mark('1', `${sel} .fb.ng`, null, -34, 6);
    await mark('2', `${sel} .fbbox button`, null, -34, 4);
    await mark('3', `${sel} .learn-hint`, null, -34, 2);
    const r = await bb(sel), o = await bb(`${sel} .opts label:last-child`), f = await bb(`${sel} .fbbox`);
    await shot('task', { x: r.x - 40, y: o.y - 8, width: r.width + 52, height: f.y + f.height + 12 - (o.y - 8) });
  }

  // CLI: 省略形・フィルタ・設定モード
  await go('#/lab/l2-access-vlan');
  await type(['sh int status | i connected', 'conf t', 'int gi0/12', 'end']);
  await fit();
  await shot('cli', await bb('.term'));

  // キャプチャ: ① 取得場所 ② 表示フィルタ ③ 一覧 ④ 詳細
  // キャプチャと回答の形式は狭い幅で撮る（縮めて載せても字が読めるように）
  await p.setViewportSize({ width: 960, height: 900 });
  await go('#/lab/capture-arp-duplicate-ip');
  await p.click('#capOpen'); await p.click('#capStart');
  await p.fill('#capF', 'arp'); await p.click('#capApply');
  await p.click('#capRows tr[data-n]');
  await p.evaluate(() => document.querySelectorAll('#capDetail details').forEach((d, k) => { if (k < 3) d.open = true; }));
  await fit();
  await mark('1', '#capPoint', null, 'r', -4);
  await mark('2', '#capF', null, -14, -12);
  await mark('3', '.cap-list', null, -14, -6);
  await mark('4', '#capDetail', null, -14, -6);
  await shot('capture', pad(await bb('.modal-inner.cap'), 4));

  // iperf3
  await p.setViewportSize({ width: 1280, height: 1000 });
  await go('#/lab/iperf-wan-acceptance');
  await dev('SRV-PERF'); await type(['iperf3 -s']);
  await dev('TEST-BR05'); await type(['iperf3 -c 10.0.0.60 -w 64K']);
  await fit();
  await shot('iperf', await bb('.term'));

  // 回答の形式: 表に記入・並べ替え・記述
  await p.setViewportSize({ width: 640, height: 900 });
  const task = async (name, lab, kind) => {
    await go('#/lab/' + lab);
    await p.addStyleTag({ content: '.qnum{display:none!important}' });
    const i = await p.evaluate(([lab, kind]) => NW.labs.find(l => l.id === lab).tasks.findIndex(t => t.kind === kind), [lab, kind]);
    const r = await bb(`.task[data-i="${i}"]`);
    await shot(name, { x: r.x - 10, y: r.y + 2, width: r.width + 20, height: r.height + 6 });
  };
  await task('ans-table', 'design-floor-vlan-ports', 'table');
  await task('ans-order', 'post-check-compare', 'order');
  await task('ans-design', 'stack-mlag-design', 'design');

  await b.close();
})();
