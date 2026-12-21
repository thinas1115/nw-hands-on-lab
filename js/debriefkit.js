// 課題の解説に載せる図の部品（NW.DF）。部品そのものは NW.K（js/learnkit.js）を使う。
// 解説の図は幅 900 で描く。状態の違い（正常 / 今回、修正前 / 修正後）はコマを縦に積み、左に構成、右に説明を置く。
(function () {
  const K = NW.K, W = 900;
  // 説明文の折り返し。句読点・空白で切るが、行が幅の 6 割に満たないときは幅いっぱいで切る（英数字の語の途中では切らない）
  const cw = ch => /[\x00-\x7f]/.test(ch) ? 7 : 12;
  function wrapD(str, w) {
    const out = []; let cur = [];
    const width = a => a.reduce((n, c) => n + cw(c), 0);
    for (const ch of str) {
      cur.push(ch);
      if (width(cur) <= w) continue;
      let cut = -1;
      for (let i = cur.length - 2; i > 0; i--) { const wd = width(cur.slice(0, i + 1)); if (wd < w * 0.6) break; if ('、。・）」'.includes(cur[i]) || cur[i] === ' ') { cut = i + 1; break; } }
      if (cut < 0) { cut = cur.length - 1; while (cut > 1 && /[A-Za-z0-9_.\/:-]/.test(cur[cut]) && /[A-Za-z0-9_.\/:-]/.test(cur[cut - 1]) && width(cur.slice(0, cut)) > w * 0.4) cut--; if (/[A-Za-z0-9_.\/:-]/.test(cur[cut]) && /[A-Za-z0-9_.\/:-]/.test(cur[cut - 1])) cut = cur.length - 1; }
      while ('、。）」'.includes(cur[cut]) && cut < cur.length) cut++;
      out.push(cur.slice(0, cut).join('').trim()); cur = cur.slice(cut);
    }
    if (cur.join('').trim()) out.push(cur.join('').trim());
    return out;
  }
  const wrapN = (lines, w) => lines.flatMap(l => { const red = l.startsWith('!'); return wrapD(red ? l.slice(1) : l, w).map(y => red ? '!' + y : y); });
  // コマを縦に積んだ図。rows = [{ head, tone, h, draw: (x, y) => svg, note: [行...], noteTone }]
  //  draw の (x, y) はコマの左上。構成は x+20〜x+470 に描く。説明はコマの右（x+480〜）に自動で置く
  //  o.title: 図の題、o.nx: 説明の左端（コマ内の x、既定 480）
  function cmp(title, rows, o = {}) {
    const x0 = 20, gap = 30, nx = o.nx ?? 480, nw = 860 - nx - 16;
    let y = 0, s = '';
    rows.forEach((r, i) => {
      const L = r.note ? wrapN([].concat(r.note), nw - 14) : [], h = Math.max(r.h || 170, 28 + K.noteH(L.length) + 24);
      const p = K.panels(1, { x: x0, y, w: 860, h, heads: [r.head], tones: [r.tone || 'k'] });
      s += p.s + r.draw(x0, y + 28);
      if (r.note) { const ny = y + 28 + Math.max(10, (h - 28 - K.noteH(L.length)) / 2); s += K.note(x0 + nx, ny, nw, L, r.noteTone || 'k'); }
      if (i < rows.length - 1) s += `<path d="M${x0 + 430 - 10},${y + h + 6} l10,12 l10,-12" fill="none" stroke="${K.C.gray}" stroke-width="2.5" stroke-linejoin="round"/>`;
      y += h + gap;
    });
    return K.svg(W, y - gap + 6, s, title);
  }
  // 1 枚の図（コマなし）。左に図、右に説明を並べたいときは note を使う
  function one(title, h, body) { return K.svg(W, h, body, title); }
  // 横一列の構成（機器を等間隔に置き、隣どうしを結ぶ）。devs = [[kind, name, sub?], ...]。戻り値 { s, X: 各機器の x }
  function chain(x, y, gapx, devs, o = {}) {
    const X = devs.map((_, i) => x + i * gapx);
    let s = '';
    devs.forEach(([kind, name, sub], i) => { s += K.dev(X[i], y, kind, name, { sub }); });
    const half = k => ({ router: 30, switch: 32, l3: 32, fw: 28, pc: 22, server: 18, cloud: 44, isp: 44, phone: 24, ap: 24, lb: 30 }[k] || 30);
    for (let i = 0; i + 1 < devs.length; i++) { const lab = (o.labels || [])[i]; s += K.wire(X[i] + half(devs[i][0]), y, X[i + 1] - half(devs[i + 1][0]), y, { c: (o.colors || [])[i] || 'k', dash: (o.dash || [])[i], label: lab, ly: -8 }); }
    const H = devs.map(d => half(d[0]));
    // 機器 i から j へ、線と平行な矢印（右向きは線の上、左向きは線の下に 16px）。o は NW.K.side と同じ
    const go = (i, j, o2 = {}) => { const d = j > i ? 1 : -1; return K.side(X[i] + d * H[i], y, X[j] - d * H[j], y, Object.assign({ off: -16 }, o2)); };
    return { s, X, half: H, go };
  }
  // 機器を置く。戻り値は位置と大きさを持つ物で、ln / fl に渡す。o.sub は名前の下の補足（先頭 ! で赤）
  const HW = { router: [30, 17], switch: [32, 14], l3: [32, 14], fw: [28, 18], pc: [22, 18], server: [18, 22], cloud: [46, 16], isp: [46, 16], phone: [24, 16], ap: [24, 16], lb: [30, 15] };
  const tw = (str, size) => [...String(str || '').replace(/^[!*]/, '')].reduce((a, c) => a + (/[\x00-\x7f]/.test(c) ? size * 0.6 : size), 0);
  function node(x, y, kind, name, o = {}) {
    const [hw, hh] = HW[kind] || [30, 16], below = kind === 'server' ? 38 : kind === 'pc' ? 34 : kind === 'cloud' || kind === 'isp' ? 28 : kind === 'fw' ? 34 : 32;
    const dn = name ? below + 6 + (o.sub ? 15 : 0) : hh + (kind === 'pc' ? 0 : 0), nw = Math.max(tw(name, 12), o.sub ? tw(o.sub, 11) : 0) / 2 + 4;
    return { x, y, kind, hw, hh, dn, nw, s: K.dev(x, y, kind, name, { sub: o.sub }) };
  }
  // a の縁から b の方向へ出る点。下へ出る線は機器名の下から出す
  function edge(a, b, gap = 0) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), ax = Math.abs(dx);
    let k;
    // 下へ出る線は名前の下から。横に寄り過ぎる（ほぼ水平）ときだけ機器の横から出す
    if (dy > 0 && ax * a.dn / dy <= Math.max(a.hw, a.nw) + 40) k = a.dn / dy;
    else k = Math.min(dx ? a.hw / ax : Infinity, dy ? a.hh / Math.abs(dy) : Infinity);
    return [a.x + dx * k + dx / L * gap, a.y + dy * k + dy / L * gap];
  }
  // a と b を結ぶ線（縁で止める）。o は NW.K.wire と同じ（label / along / c / dash）
  const ln = (a, b, o = {}) => { const [x1, y1] = edge(a, b, 2), [x2, y2] = edge(b, a, 2); return K.wire(x1, y1, x2, y2, o); };
  // a から b へ、a-b の線と平行な矢印。o.off（既定 -16: 右向きなら線の上）/ trim / ng / label
  const fl = (a, b, o = {}) => { const [x1, y1] = edge(a, b, 2), [x2, y2] = edge(b, a, 2); return K.side(x1, y1, x2, y2, Object.assign({ off: -16, along: Math.abs(y2 - y1) > 4 && Math.abs(x2 - x1) > 4 }, o)); };
  // 線上の位置（0〜1）に置く ✕（ブロック・断）
  const mark = (a, b, f, kind = 'ng') => { const [x1, y1] = edge(a, b, 2), [x2, y2] = edge(b, a, 2); const x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f; return kind === 'ng' ? K.ng(x, y + 6) : K.ok(x, y + 6); };
  // 線上の位置 f の座標
  const at = (a, b, f) => { const [x1, y1] = edge(a, b, 2), [x2, y2] = edge(b, a, 2); return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]; };
  // 札（機器の横などに置く小さい枠付きの語。c = 'r' / 'g' / 'b' / 'a' / 'k'）
  const tag = (x, y, label, c = 'k', o = {}) => { const w = tw(label, 11) + 12; const x0 = o.anchor === 'end' ? x - w : o.anchor === 'middle' ? x - w / 2 : x; return K.box(x0, y - 10, w, 20, label, { c, size: 11, bold: true, r: 4 }); };
  // ACL の行を上から並べ、パケットが最初に一致した行で止まる様子。rows = [[行, マッチ数, 'hit' | 'skip' | 'none']]、o.hit = 一致した行の色
  const acl = (x, y, pktLabel, rows, o = {}) => {
    const w = o.w || 350;
    let s = K.box(x + 10, y + 14, Math.max(200, tw(pktLabel, 11) + 24), 30, pktLabel, { c: 'b', size: 11, bold: true });
    rows.forEach(([line, cnt, st], i) => {
      const ry = y + 66 + i * 40, c = st === 'hit' ? (o.hit || 'r') : st === 'skip' ? 'w' : 'k';
      s += K.box(x + 30, ry, w, 30, line, { c, size: 11, align: 'left', dash: st === 'skip' }) + (cnt ? K.t(x + w + 42, ry + 19, cnt, { size: 11, fill: K.C.sub }) : '');
    });
    const hit = rows.findIndex(r => r[2] === 'hit');
    s += K.arrow(x + 18, y + 44, x + 28, y + 81 + hit * 40, { c: o.hit || 'r', w: 1.6, via: [[x + 18, y + 81 + hit * 40]] });
    return s + (rows.some(r => r[1]) ? K.t(x + w + 42, y + 52, 'matches', { size: 10, fill: K.C.sub }) : '');
  };
  NW.DF = { W, acl, cmp, one, chain, node, ln, fl, mark, at, tag, tw };
})();
