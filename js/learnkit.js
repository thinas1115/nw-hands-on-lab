// 教材ページの図を描くための小さな SVG 部品集（NW.K）と、教材の登録（NW.addLearn）
// 図はすべて SVG で自作し、外部画像は使わない。幅 720 を基本にする。
(function () {
  const FONT = "font-family=\"'Segoe UI','Hiragino Sans','Noto Sans JP',Meiryo,sans-serif\"";
  // 色: 線 / 塗り
  const C = {
    ink: '#1e293b', sub: '#475569', mute: '#94a3b8', line: '#cbd5e1',
    blue: '#2563eb', blueL: '#dbeafe', green: '#16a34a', greenL: '#dcfce7', red: '#dc2626', redL: '#fee2e2',
    amber: '#d97706', amberL: '#fef3c7', purple: '#7c3aed', purpleL: '#ede9fe', teal: '#0d9488', tealL: '#ccfbf1',
    gray: '#64748b', grayL: '#f1f5f9', pink: '#db2777', pinkL: '#fce7f3',
  };
  // 色の意味（docs/design/principles.md 1）: 赤 = 障害・遮断・誤り、緑 = 正常・通過・正しい、青 = 注目・流れ、黄 = 注意。
  // 区別のためだけの色（紫・青緑・桃）は使わず灰色にする。機器は形で見分けるので色を付けない。
  C.purple = C.teal = C.pink = C.gray; C.purpleL = C.tealL = C.pinkL = C.grayL;
  // 層の色（OSI の教材だけで使う）: 同じ層は、層の一覧・ヘッダ・機器の図で同じ色にして、図の間で対応を追えるようにする。
  // box や pkt の色に 'L1'〜'L7' と書く。L5〜L7 は TCP/IP で 1 つの層なので同じ色
  const LAYER = { L1: [C.sub, C.grayL], L2: [C.green, C.greenL], L3: [C.blue, C.blueL], L4: ['#7c3aed', '#ede9fe'], L5: [C.amber, C.amberL], L6: [C.amber, C.amberL], L7: [C.amber, C.amberL] };
  const DEVK = { s: C.sub, f: '#fff' };
  const tone = n => LAYER[n] || ({ b: [C.blue, C.blueL], g: [C.green, C.greenL], r: [C.red, C.redL], a: [C.amber, C.amberL], p: [C.purple, C.purpleL], t: [C.teal, C.tealL], k: [C.gray, C.grayL], pk: [C.pink, C.pinkL], w: [C.line, '#fff'] }[n || 'k']);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const defs = `<defs>${[['r', C.red], ['g', C.green], ['b', C.blue], ['k', C.sub], ['a', C.amber], ['p', C.purple], ['t', C.teal]].map(([k, c]) =>
    `<marker id="lk-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('')}</defs>`;

  // 等幅の 1 文字の幅（font-size に対する比）。Consolas（約 0.55）と Courier New（0.6）で幅が違い、
  // 引き出し線の起点が OS でずれるので、英数字だけの行は textLength で 0.6 にそろえる
  const MONO = 0.6;
  const monoLen = (s, size) => /^[\x20-\x7e]+$/.test(s) ? ` textLength="${+(s.length * MONO * size).toFixed(1)}" lengthAdjust="spacing"` : '';
  // テキスト。s が配列なら複数行（lh 行間）。先頭が ! の行は赤、先頭が * の行は太字。
  function t(x, y, s, o = {}) {
    const size = o.size || 12, lh = o.lh || Math.round(size * 1.5);
    const lines = [].concat(s);
    return lines.map((l, i) => {
      let fill = o.fill || C.ink, bold = o.bold, str = String(l);
      if (str.startsWith('!')) { fill = C.red; str = str.slice(1); }
      if (str.startsWith('*')) { bold = true; str = str.slice(1); }
      const ml = o.mono ? monoLen(str, size) : '';
      const el = (paint) => `<text x="${x}" y="${y + i * lh}" font-size="${size}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${bold ? ' font-weight="700"' : ''}${o.mono ? ' font-family="Consolas,\'Courier New\',monospace"' : ''} ${paint}${o.mono ? ' xml:space="preserve"' + ml : ''}>${esc(str)}</text>`;
      const halo = ' stroke="#fff" stroke-width="6" stroke-linejoin="round"';
      if (o.halo === false) return el(`fill="${fill}"`);
      // textLength で字間を広げると 1 文字ずつ描かれ、paint-order の縁取りが隣の文字を消すので、縁取りと文字を分けて描く
      if (ml) return el(`fill="#fff"${halo}`) + el(`fill="${fill}"`);
      return el(`fill="${fill}"${halo} paint-order="stroke"`);
    }).join('');
  }
  // 図全体。title を渡すと上に見出し（高さ 34 を足す）
  function svg(w, h, body, title) {
    // 文字は線や図形より手前に描く。白い縁取りで、下を通る線を文字の所だけ隠す
    const texts = []; body = body.replace(/<text\b[^>]*>[^<]*<\/text>/g, m => { texts.push(m); return ''; }) + texts.join('');
    const top = title ? 34 : 0;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h + top}" width="${w}" style="max-width:100%;height:auto"${top ? ` data-top="${top}"` : ''} ${FONT}><rect width="${w}" height="${h + top}" fill="#fff"/>${defs}${title ? t(16, 24, title, { size: 15, bold: true }).replace('<text ', '<text class="k-title" ') : ''}<g transform="translate(0,${top})">${body}</g></svg>`;
  }
  // 箱。label は中央に（配列で複数行）。o.c = 色の名前、o.dash、o.r 角丸、o.align='left'
  function box(x, y, w, h, label, o = {}) {
    const [s, f] = tone(o.c);
    const size = o.size || 12, lines = label == null ? [] : [].concat(label), lh = Math.round(size * 1.45);
    const ty = y + h / 2 - (lines.length - 1) * lh / 2 + size * 0.36;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 6}" fill="${o.fill || f}" stroke="${o.stroke || s}" stroke-width="${o.sw || 1.4}"${o.dash ? ' stroke-dasharray="5 3"' : ''}/>`
      + (lines.length ? (o.align === 'left' ? t(x + 10, ty, lines, { size, lh, bold: o.bold, fill: o.ink, halo: false }) : t(x + w / 2, ty, lines, { size, lh, anchor: 'middle', bold: o.bold, fill: o.ink, halo: false })) : '');
  }
  // 線・矢印。o.c 色、o.end / o.start で矢じり、o.dash、o.label（中央の上）、o.w 太さ、o.via [[x,y],...] で折れ線
  function line(x1, y1, x2, y2, o = {}) {
    const c = o.c || 'k', col = tone(c)[0];
    const pts = [[x1, y1], ...(o.via || []), [x2, y2]];
    const d = 'M' + pts.map(p => p.join(',')).join(' L');
    const mk = c === 'w' ? 'k' : c;
    let s = `<path d="${d}" fill="none" stroke="${col}" stroke-width="${o.w || 1.8}"${o.dash ? ' stroke-dasharray="6 4"' : ''}${o.end !== false && o.arrow !== false ? ` marker-end="url(#lk-${mk})"` : ''}${o.start ? ` marker-start="url(#lk-${mk})"` : ''}/>`;
    if (o.label && o.along) {
      // 斜めの線に沿わせてラベルを回転し、線の上（o.off、既定 8px）に置く
      const [p, q] = [pts[0], pts[pts.length - 1]];
      let ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      const r = ang * Math.PI / 180, off = o.off ?? 8, f = o.at ?? 0.5;
      const mx = p[0] + (q[0] - p[0]) * f + Math.sin(r) * off, my = p[1] + (q[1] - p[1]) * f - Math.cos(r) * off;
      s += t(mx, my, o.label, { size: o.size || 11, anchor: 'middle', fill: o.lc || col, bold: o.bold }).replace('<text ', `<text transform="rotate(${ang.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})" `);
      return s;
    }
    if (o.label) {
      const mid = pts[Math.floor((pts.length - 1) / 2)], nx = pts[Math.floor((pts.length - 1) / 2) + 1];
      const mx = (mid[0] + nx[0]) / 2 + (o.lx || 0), my = (mid[1] + nx[1]) / 2 + (o.ly ?? -6);
      s += t(mx, my, o.label, { size: o.size || 11, anchor: 'middle', fill: o.lc || col, bold: o.bold });
    }
    return s;
  }
  const arrow = (x1, y1, x2, y2, o = {}) => line(x1, y1, x2, y2, Object.assign({ end: true }, o));
  const wire = (x1, y1, x2, y2, o = {}) => line(x1, y1, x2, y2, Object.assign({ end: false }, o));
  // 線 (x1,y1)→(x2,y2) と平行な矢印。o.off だけ横にずらす（進む向きの右が正）。o.trim = [始点側, 終点側] で両端を詰める
  function side(x1, y1, x2, y2, o = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, off = o.off ?? 14, [a, b] = o.trim || [10, 10];
    const ex = x2 - ux * b - uy * off, ey = y2 - uy * b + ux * off;
    // o.ng: 矢じりの少し先に ✕（届かない・捨てる）
    return arrow(x1 + ux * a - uy * off, y1 + uy * a + ux * off, ex, ey, Object.assign({}, o, { off: o.loff })) + (o.ng ? ng(ex + ux * 13, ey + uy * 13 + 6) : '');
  }
  // 丸数字
  const num = (x, y, n, c = 'b', r = 10) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${tone(c)[0]}"/>${t(x, y + (r < 10 ? 3.5 : 4), String(n), { size: r < 10 ? 11 : 12, anchor: 'middle', bold: true, fill: '#fff', halo: false })}`;
  // 説明枠（行の配列から高さを自動計算）
  // 図の説明文。灰色（既定）は枠を付けず文字だけ。黄・赤など意味のある色のときだけ枠で囲む
  const note = (x, y, w, lines, c = 'k') => { const [s, f] = tone(c); const L = [].concat(lines); return (c === 'k' ? `<rect class="k-note" x="${x}" y="${y}" width="${w}" height="${L.length * 19 + 14}" fill="none"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${L.length * 19 + 14}" rx="6" fill="${f}" stroke="${s}"/>`) + t(x + (c === 'k' ? 2 : 12), y + 22, L, { size: 12, lh: 19, halo: c !== 'k' ? false : undefined }); };
  const noteH = n => n * 19 + 14;

  // 機器のアイコン（中心 x,y、幅 64 前後）。kind: router / switch / l3 / fw / pc / server / cloud / phone / ap / lb / isp
  function dev(x, y, kind, name, o = {}) {
    let g = '';
    const st = 'stroke-width="1.5"';
    switch (kind) {
      case 'router':
        g = `<ellipse cx="${x}" cy="${y}" rx="30" ry="17" fill="${DEVK.f}" stroke="${DEVK.s}" ${st}/>`
          + `<path d="M${x - 14},${y - 6} l8,0 M${x - 14},${y - 6} l3,-3 M${x - 14},${y - 6} l3,3 M${x + 14},${y + 6} l-8,0 M${x + 14},${y + 6} l-3,-3 M${x + 14},${y + 6} l-3,3 M${x + 4},${y - 9} l0,7 M${x + 4},${y - 9} l-3,3 M${x + 4},${y - 9} l3,3 M${x - 4},${y + 9} l0,-7 M${x - 4},${y + 9} l-3,-3 M${x - 4},${y + 9} l3,-3" stroke="${DEVK.s}" stroke-width="1.6" fill="none"/>`;
        break;
      case 'switch': case 'l3':
        { const ds = DEVK.s, df = DEVK.f;
        g = `<rect x="${x - 32}" y="${y - 14}" width="64" height="28" rx="4" fill="${df}" stroke="${ds}" ${st}/>`
          + `<path d="M${x - 18},${y - 4} l36,0 m-4,-3 l4,3 l-4,3 M${x + 18},${y + 5} l-36,0 m4,-3 l-4,3 l4,3" stroke="${ds}" stroke-width="1.6" fill="none"/>`
          // L3 スイッチは色ではなく、上下の矢印を足して見分ける
          + (kind === 'l3' ? `<path d="M${x},${y - 11} l0,22 m-3,-19 l3,-3 l3,3 m-6,16 l3,3 l3,-3" stroke="${ds}" stroke-width="1.4" fill="none"/>` : ''); }
        break;
      case 'fw':
        { const fs = DEVK.s;
        g = `<rect x="${x - 28}" y="${y - 18}" width="56" height="36" rx="3" fill="${DEVK.f}" stroke="${fs}" ${st}/>`
          + [-9, 0, 9].map(dy => `<line x1="${x - 28}" y1="${y + dy}" x2="${x + 28}" y2="${y + dy}" stroke="${fs}" stroke-width="1"/>`).join('')
          + [[-14, -18, -9], [6, -18, -9], [-4, -9, 0], [16, -9, 0], [-14, 0, 9], [6, 0, 9], [-4, 9, 18], [16, 9, 18]].map(([dx, a, b]) => `<line x1="${x + dx}" y1="${y + a}" x2="${x + dx}" y2="${y + b}" stroke="${fs}" stroke-width="1"/>`).join(''); }
        break;
      case 'pc':
        g = `<rect x="${x - 22}" y="${y - 18}" width="44" height="28" rx="2" fill="#f1f5f9" stroke="${C.sub}" ${st}/><rect x="${x - 17}" y="${y - 14}" width="34" height="20" fill="#e2e8f0"/><path d="M${x - 8},${y + 10} l-3,8 l22,0 l-3,-8" fill="#e2e8f0" stroke="${C.sub}"/>`;
        break;
      case 'server':
        g = `<rect x="${x - 18}" y="${y - 22}" width="36" height="44" rx="3" fill="#f1f5f9" stroke="${C.sub}" ${st}/>` + [-14, -4, 6].map(dy => `<rect x="${x - 12}" y="${y + dy}" width="24" height="6" rx="1" fill="#cbd5e1"/><circle cx="${x + 8}" cy="${y + dy + 3}" r="1.6" fill="${C.sub}"/>`).join('');
        break;
      case 'phone':
        g = `<rect x="${x - 20}" y="${y - 12}" width="40" height="24" rx="4" fill="#f1f5f9" stroke="${C.sub}" ${st}/><path d="M${x - 24},${y - 16} q24,-10 48,0 l0,6 q-24,-8 -48,0 z" fill="#cbd5e1" stroke="${C.sub}"/>` + [0, 1, 2].map(i => `<rect x="${x - 10 + i * 8}" y="${y - 4}" width="5" height="4" fill="${C.sub}"/><rect x="${x - 10 + i * 8}" y="${y + 3}" width="5" height="4" fill="${C.sub}"/>`).join('');
        break;
      case 'ap':
        g = `<ellipse cx="${x}" cy="${y + 6}" rx="24" ry="9" fill="#f1f5f9" stroke="${C.sub}" ${st}/>` + [10, 17, 24].map(r => `<path d="M${x - r * 0.8},${y - 2 - r * 0.4} q${r * 0.8},${-r * 0.7} ${r * 1.6},0" fill="none" stroke="${C.sub}" stroke-width="1.5"/>`).join('');
        break;
      case 'lb':
        g = `<rect x="${x - 30}" y="${y - 15}" width="60" height="30" rx="4" fill="${DEVK.f}" stroke="${C.purple}" ${st}/><path d="M${x - 16},${y} l10,0 M${x - 6},${y} l18,-8 M${x - 6},${y} l18,0 M${x - 6},${y} l18,8" stroke="${C.purple}" stroke-width="1.6" fill="none"/>`;
        break;
      case 'cloud': case 'isp':
        g = `<path d="M${x - 30},${y + 12} q-14,0 -12,-12 q2,-10 14,-9 q2,-14 18,-13 q12,0 16,10 q14,-4 18,8 q10,2 8,12 q-2,6 -10,6 z" fill="#f1f5f9" stroke="${C.sub}" ${st}/>`;
        break;
      default:
        g = box(x - 30, y - 16, 60, 32, '', { c: o.c || 'k' });
    }
    const below = kind === 'server' ? 38 : kind === 'pc' ? 34 : kind === 'cloud' || kind === 'isp' ? 28 : kind === 'fw' ? 34 : 32;
    return g + (name ? t(x, y + below, name, { size: o.size || 12, anchor: 'middle', bold: o.bold !== false }) : '')
      + (o.sub ? t(x, y + below + 15, o.sub, { size: 11, anchor: 'middle', fill: C.sub }) : '');
  }

  // パケット（ヘッダの帯）。fields = [[名前, 幅, 色], ...]。下に小さい説明 o.sub = [..]
  function pkt(x, y, fields, o = {}) {
    let cx = x, s = '';
    const h = o.h || 30;
    fields.forEach(([name, w, c, sub]) => {
      // フィールドの色は、同じ種類・続きの行・元のパケットなどのまとまりを示す（指定がなければ灰色）
      s += box(cx, y, w, h, name, { c: c || 'k', r: 0, size: o.size || 12, bold: true });
      if (sub) s += t(cx + w / 2, y + h + 14, sub, { size: 10, anchor: 'middle', fill: C.sub });
      cx += w;
    });
    return s;
  }
  // はしご図（シーケンス）。actors = [[名前, x], ...]、msgs = [[from, to, ラベル, 色, オプション], ...]
  // y0 から始めて 1 行 gap で下へ。戻り値は svg 文字列（高さは y0 + 34 + msgs.length*gap + 10）
  function seq(actors, msgs, o = {}) {
    const y0 = o.y || 0, gap = o.gap || 34, top = y0 + 30, bottom = top + msgs.length * gap + 8;
    const X = Object.fromEntries(actors.map(([n, x]) => [n, x]));
    let s = actors.map(([n, x]) => box(x - 55, y0, 110, 26, n, { c: 'k', bold: true, size: 12 }) + `<line x1="${x}" y1="${y0 + 26}" x2="${x}" y2="${bottom}" stroke="${C.mute}" stroke-dasharray="4 3"/>`).join('');
    msgs.forEach(([a, b, label, c, mo = {}], i) => {
      const y = top + 14 + i * gap;
      if (a === b) { s += t(X[a] + 10, y + 4, label, { size: 11, fill: tone(c || 'k')[0], bold: mo.bold }); return; }
      const dir = X[b] > X[a] ? 1 : -1;
      // mo.x: 途中で捨てられる通信。矢じり（向き）は残したまま相手の手前で止め、矢じりの先に ✕ を置く
      const end = mo.x ? X[b] - dir * 26 : X[b] - dir * 3;
      s += line(X[a] + dir * 3, y, end, y, { c: c || 'b', dash: mo.dash, label, size: 11, ly: mo.x ? -12 : -5, bold: mo.bold });
      if (mo.x) s += t(end + dir * 13, y + 6, '✕', { size: 16, bold: true, fill: C.red, anchor: 'middle' });
    });
    return s;
  }
  // 表（SVG 内）。rows[0] を見出しにする。widths = 列幅
  function table(x, y, widths, rows, o = {}) {
    const rh = o.rh || 26; let s = '';
    rows.forEach((r, i) => {
      let cx = x;
      r.forEach((cell, j) => {
        const head = i === 0 && o.head !== false;
        const hl = o.hl && o.hl(i, j);
        s += `<rect x="${cx}" y="${y + i * rh}" width="${widths[j]}" height="${rh}" fill="${head ? '#e2e8f0' : hl ? tone(hl)[1] : '#fff'}" stroke="${C.line}"/>`;
        // 2 行以上のセル（配列）は縦の中央にそろえる
        const n = Array.isArray(cell) ? cell.length : 1, lh = Math.round((o.size || 12) * 1.4);
        s += t(cx + 8, y + i * rh + rh / 2 + 4 - (n - 1) * lh / 2, cell, { lh, size: o.size || 12, bold: head || (o.boldCol === j), mono: o.mono && !head && o.mono.includes(j), fill: hl ? tone(hl)[0] : C.ink, halo: false });
        cx += widths[j];
      });
    });
    return s;
  }
  // CLI 出力の枠（黒背景）。lines の先頭 '#' はプロンプト行（緑）、'!' 始まりは強調（黄）
  function term(x, y, w, lines, o = {}) {
    const L = [].concat(lines), lh = 17;
    return `<rect x="${x}" y="${y}" width="${w}" height="${L.length * lh + 16}" rx="5" fill="#0f172a"/>` + L.map((l, i) => {
      let fill = '#e2e8f0', s = l;
      if (s.startsWith('#')) { fill = '#86efac'; s = s.slice(1); } else if (s.startsWith('!')) { fill = '#fde047'; s = s.slice(1); }
      return `<text x="${x + 10}" y="${y + 20 + i * lh}" font-size="${o.size || 12}" font-family="Consolas,'Courier New',monospace" fill="${fill}" xml:space="preserve"${monoLen(s, o.size || 12)}>${esc(s)}</text>`;
    }).join('');
  }
  const termH = n => n * 17 + 16;
  // term の中の位置。col(n) は n 文字目の左端の x、row(i) は i 行目の文字の縦の中央の y。引き出し線の起点に使う
  const termAt = (x, y, size = 12) => ({ col: n => x + 10 + n * MONO * size, row: i => y + 20 + i * 17 - size * 0.35, size, lines: null });
  // CLI 出力の語を指す: 語（c0〜c1 文字目）に下線を引き、引き出し線は
  //  既定: 行の文字の終わりから同じ高さで右の説明（x = o.to）へ水平に。説明も同じ高さ
  //  o.down: 下線の始まりから真下へ y = o.down まで（説明は線の下、x = 語の左端）
  // A は termAt、line は指す行の文字列（先頭の # ! はそのまま渡してよい）、i は行番号（プロンプト行が 0）
  function termMark(A, line, i, c0, c1, label, o = {}) {
    const y = A.row(i), u = y + A.size * 0.35 + 4, col = o.color || '#94a3b8';
    let s = `<line x1="${A.col(c0)}" y1="${u}" x2="${A.col(c1)}" y2="${u}" stroke="${col}" stroke-width="1.5"/>`;
    const lo = { size: 11, fill: o.fill, bold: o.bold };
    if (o.down != null) {
      const x = A.col(c0) + 4;
      s += callout(x, u + 2, x, o.down, label, { ...lo, dx: A.col(c0) - x, dy: 13 });
      if (o.sub) s += t(A.col(c0), o.down + 31, o.sub, { size: 11, fill: o.subFill || C.sub });
    } else {
      const end = A.col(String(line).replace(/^[#!]/, '').length) + 6;
      if (label != null) s += callout(end, y, o.to, y, label, { ...lo, dy: 4 });
      if (o.sub) s += t(o.to + 4, y + 18, o.sub, { size: 11, fill: o.subFill || o.fill || C.sub });
    }
    return s;
  }
  // CLI 出力の行に番号を付ける。marks = [[spans, 番号, 色], ...]、spans = [[行, 開始列, 終了列], ...]
  // 列を省くと行の文字全体。指す語に下線を引き、行の文字の終わりから同じ高さで右の x まで線を引いて番号を置く。
  // 1 つの番号が複数行を指すときは x で縦に束ね、番号は束の中央に置く（行が隣り合う番号は小さめの丸）
  function termNums(A, lines, marks, o = {}) {
    const x = o.x, ys = marks.map(([sp]) => sp.map(([i]) => A.row(i)));
    const tight = ys.some((y, k) => k && Math.min(...y) - Math.max(...ys[k - 1]) < 22);
    return marks.map(([spans, n, c = 'b'], k) => {
      let s = '';
      const rows = [...new Set(spans.map(([i]) => i))];
      spans.forEach(([i, c0, c1]) => {
        const str = String(lines[i]).replace(/^[#!]/, ''), a = c0 ?? str.search(/\S/), b = c1 ?? str.length;
        const u = A.row(i) + A.size * 0.35 + 4;
        s += `<line x1="${A.col(a)}" y1="${u}" x2="${A.col(b)}" y2="${u}" stroke="${tone(c)[0]}" stroke-width="1.5"/>`;
      });
      rows.forEach(i => { const str = String(lines[i]).replace(/^[#!]/, ''); s += `<line x1="${A.col(str.length) + 6}" y1="${A.row(i)}" x2="${x}" y2="${A.row(i)}" stroke="${C.gray}" stroke-dasharray="3 2"/>`; });
      const y0 = Math.min(...ys[k]), y1 = Math.max(...ys[k]), r = tight ? 8 : 10;
      if (y1 > y0) s += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${C.gray}"/>`;
      return s + `<line x1="${x}" y1="${(y0 + y1) / 2}" x2="${x + 4}" y2="${(y0 + y1) / 2}" stroke="${C.gray}"/>` + num(x + 4 + r, (y0 + y1) / 2, n, c, r);
    }).join('');
  }
  // CLI 出力の語に下線を引き、真下（枠の外の y）に番号を置く
  function termNumBelow(A, line, i, c0, c1, n, y, c = 'b') {
    const x = (A.col(c0) + A.col(c1)) / 2, u = A.row(i) + A.size * 0.35 + 4;
    return `<line x1="${A.col(c0)}" y1="${u}" x2="${A.col(c1)}" y2="${u}" stroke="${tone(c)[0]}" stroke-width="1.5"/><line x1="${x}" y1="${u + 2}" x2="${x}" y2="${y - 10}" stroke="${C.gray}" stroke-dasharray="3 2"/>` + num(x, y, n, c);
  }
  // 吹き出し付きラベル（点線の引き出し線）
  const callout = (x1, y1, x2, y2, label, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.gray}" stroke-dasharray="3 2"/>` + t(x2 + (o.dx ?? 4), y2 + (o.dy ?? 4), label, { size: o.size || 11, fill: o.fill || C.ink, bold: o.bold, anchor: o.anchor });
  // 囲み（点線の枠で範囲を示す）
  const zone = (x, y, w, h, label, c = 'k') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${tone(c)[1]}" fill-opacity="0.45" stroke="${tone(c)[0]}" stroke-dasharray="6 4"/>` + (label ? t(x + 10, y + 18, label, { size: 12, bold: true, fill: tone(c)[0], halo: false }) : '');
  // 目盛り付きの横棒（割合）
  const bar = (x, y, w, h, parts) => { let cx = x; return parts.map(([v, c, label]) => { const pw = w * v; const s = `<rect x="${cx}" y="${y}" width="${pw}" height="${h}" fill="${tone(c)[1]}" stroke="${tone(c)[0]}"/>` + (label ? t(cx + pw / 2, y + h / 2 + 4, label, { size: 11, anchor: 'middle', bold: true, fill: tone(c)[0], halo: false }) : ''); cx += pw; return s; }).join(''); };
  const ok = (x, y) => t(x, y, '✓', { size: 18, bold: true, fill: C.green, anchor: 'middle' });
  const ng = (x, y) => t(x, y, '✕', { size: 18, bold: true, fill: C.red, anchor: 'middle' });

  // 縦に並ぶ手順（番号・見出し・説明）。items = [[番号, 見出し, 説明, 色], ...]、1 段 56px
  const steps = (items, o = {}) => { const x = o.x || 20, w = o.w || 680, y0 = o.y || 10, g = o.gap || 56; // 番号は順番を示すだけなので色を付けない（色の意味は 赤・緑・青・黄の 4 つだけ）
    return items.map(([n, h, d], i) => box(x, y0 + i * g, 46, g - 12, String(n), { c: 'k', bold: true, size: 16 }) + box(x + 56, y0 + i * g, w - 56, g - 12, null, { c: 'w' }) + t(x + 68, y0 + 18 + i * g, h, { bold: true }) + t(x + 68, y0 + 36 + i * g, d, { size: 11, fill: C.sub }) + (i < items.length - 1 ? arrow(x + 23, y0 + g - 12 + i * g, x + 23, y0 + g + i * g, { c: 'k' }) : '')).join(''); };
  // 縦に並ぶ流れ（状態・手順）と、その段の説明を右に並べた図。表を別に置かず、説明を当てはまる段の横に書く。
  // list = [[名前, 色], ...]、notes = [[最初の段, 最後の段, 行 | [行...]], ...]（複数の段にまたがる説明は括弧でまとめる）
  const flowV = (list, notes = [], o = {}) => { const x = o.x ?? 20, y0 = o.y ?? 10, bw = o.bw ?? 150, bh = o.bh ?? 36, g = o.gap ?? 60, nx = x + bw + 34, nw = o.nw ?? (700 - nx);
    return list.map(([n, c], i) => box(x, y0 + i * g, bw, bh, n, { c: c || 'k', bold: true, size: 12 }) + (i < list.length - 1 ? arrow(x + bw / 2, y0 + i * g + bh, x + bw / 2, y0 + (i + 1) * g, { c: 'k', w: 1.4 }) : '')).join('')
      + notes.map(([a, b, lines]) => { const top = y0 + a * g + 4, bot = y0 + b * g + bh - 4, L = wrapLines([].concat(lines), nw), mid = (top + bot) / 2;
        return `<path d="M${x + bw + 12},${top} h8 V${bot} h-8" fill="none" stroke="${C.gray}"/>` + t(nx, mid - (L.length - 1) * 19 / 2 + 4, L, { size: 12, lh: 19 }); }).join(''); };
  // 前後を並べるコマ。n コマを横（既定）か縦（o.dir === 'v'）に並べ、見出しの札とコマ間の矢印を描く（比べるだけのコマは o.arrow = false）。
  // 戻り値 { xs, ys: 各コマの左上, w, h: コマの大きさ, s: 枠の SVG }。中身は xs[i] / ys[i] を足した座標で描く
  function panels(n, o = {}) {
    const v = o.dir === 'v', x0 = o.x ?? 20, y0 = o.y ?? 0, W = o.w ?? 680, gap = o.gap ?? (v ? 24 : 28);
    const w = v ? W : (W - gap * (n - 1)) / n, h = o.h ?? 200, xs = [], ys = [];
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = v ? x0 : x0 + i * (w + gap), y = v ? y0 + i * (h + gap) : y0; xs.push(x); ys.push(y);
      const [sc, fc] = tone((o.tones || [])[i] || 'k');
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#fff" stroke="${C.line}"/>`;
      s += `<rect x="${x}" y="${y}" width="${w}" height="28" rx="8" fill="${fc}"/><rect x="${x}" y="${y + 20}" width="${w}" height="8" fill="${fc}"/>`;
      s += t(x + 12, y + 19, (o.heads || [])[i] || '', { size: 13, bold: true, fill: sc === C.gray ? C.ink : sc, halo: false });
      if (i < n - 1 && o.arrow !== false) s += v
        ? `<path d="M${x + w / 2 - 10},${y + h + 6} l10,12 l10,-12" fill="none" stroke="${C.gray}" stroke-width="2.5" stroke-linejoin="round"/>`
        : `<path d="M${x + w + 7},${y + h / 2 - 9} l12,9 l-12,9" fill="none" stroke="${C.gray}" stroke-width="2.5" stroke-linejoin="round"/>`;
    }
    return { xs, ys, w, h, s };
  }
  // 色の付いた図形の上にある文字は、縁取りをその図形の色に合わせる（白い縁が浮かないように）。表示後に呼ぶ
  function fitHalo(root) {
    const hex = v => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v || ''); if (!m) return null; let h = m[1]; if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
    root.querySelectorAll('svg').forEach(svg => {
      if (!svg.getBoundingClientRect().width) return;
      const shapes = [...svg.querySelectorAll('rect,circle,ellipse,polygon,path')].filter(e => { const f = e.getAttribute('fill'); return f && f !== 'none'; }).slice(1);
      const boxes = shapes.map(e => e.getBoundingClientRect());
      svg.querySelectorAll('text[stroke="#fff"]').forEach(tx => {
        const r = tx.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
        let hit = null;
        boxes.forEach((q, i) => { if (cx > q.x && cx < q.right && cy > q.y && cy < q.bottom) hit = shapes[i]; });
        if (!hit) return;
        const c = hex(hit.getAttribute('fill'));
        if (!c) { tx.removeAttribute('stroke'); return; }
        const a = parseFloat(hit.getAttribute('fill-opacity') ?? '1');
        tx.setAttribute('stroke', 'rgb(' + c.map(v => Math.round(v * a + 255 * (1 - a))).join(',') + ')');
      });
    });
  }
  // 文字列を幅 w（px）に収まるように句読点・空白の所で折り返す（全角 12px・半角 7px で見積もる）。配列はそのまま
  const cw = ch => /[\x00-\x7f]/.test(ch) ? 7 : 12;
  function wrap(str, w) {
    if (Array.isArray(str)) return str;
    const out = []; let cur = '', cut = -1, width = 0;
    for (const ch of str) {
      cur += ch; width += cw(ch);
      if ('、。・）'.includes(ch)) cut = cur.length; else if (ch === '（' && cur.length > 1) cut = cur.length - 1;
      if (width > w && cut <= 0) { const sp = cur.lastIndexOf(' '); cut = sp > 0 ? sp + 1 : cur.length - 1; }
      if (width > w && cut > 0) { out.push(cur.slice(0, cut).trim()); cur = cur.slice(cut); width = [...cur].reduce((a, c) => a + cw(c), 0); cut = -1; }
    }
    if (cur.trim()) { if (out.length && [...cur.trim()].length <= 3) out[out.length - 1] += cur.trim(); else out.push(cur.trim()); }
    return out.length > 1 ? out : str;
  }
  // note の行を枠（680px）に収まるように折り返す。先頭 '!' は赤のまま
  const wrapLines = (lines, w = 630) => lines.flatMap(l => { const red = l.startsWith('!'), x = wrap(red ? l.slice(1) : l, w); return [].concat(x).map(y => red ? '!' + y : y); });
  // 比較表 ＋ 説明の図。rows[0] が見出し。セルは列の幅で自動で折り返す
  function cmpFig(title, widths, rows, lines, o = {}) {
    rows = rows.map((r, i) => r.map((c, j) => i === 0 ? c : wrap(c, widths[j] - 26)));
    lines = wrapLines(lines);
    const n = Math.max(...rows.map(r => Math.max(...r.map(c => Array.isArray(c) ? c.length : 1))));
    const rh = o.rh || (n > 2 ? 62 : n > 1 ? 46 : 34), th = rows.length * rh, y0 = o.y || 6;
    return svg(720, y0 + th + (lines.length ? 14 + noteH(lines.length) : 0) + 6, (o.pre || '') + table(20, y0, widths, rows, { rh, size: 12, boldCol: o.boldCol ?? 0, mono: o.mono, hl: o.hl }) + (lines.length ? note(20, y0 + th + 14, 680, lines) : ''), title);
  }
  // ビット配置の図（RFC の図と同じ 32 ビット幅、1 ビット 20px）。rows = [[[名前, ビット数, 色], ...], ...]
  // ヘッダの図。色は、同じ種類の値・複数行に続くフィールドなどのまとまりを示す（指定がなければ灰色）
  const bits = (y, rows, o = {}) => { const W = o.bw || 20, X0 = 40; return [0, 8, 16, 24, 31].map(b => t(X0 + b * W + (b === 31 ? W : 0), y - 6, String(b), { size: 10, fill: C.sub, anchor: b === 31 ? 'end' : 'start' })).join('')
    + rows.map((r, i) => pkt(X0, y + i * 30, r.map(([n, b, c]) => [n, b * W, c]), { size: 11 })).join(''); };
  // 図の題が、すぐ上の見出しと同じ文言なら、題を消して図の上端を詰める（同じ情報を 2 回出さない）
  const dropDupTitle = root => root.querySelectorAll('section, .learn-part, .ld-item').forEach(sec => {
    const norm = x => (x || '').replace(/\s+/g, '');
    const heads = [...sec.querySelectorAll(':scope > h2, :scope > h3')].map(h => norm([...h.childNodes].filter(n => !(n.classList && n.classList.contains('lnum'))).map(n => n.textContent).join('')));
    if (!heads.length) return;
    sec.querySelectorAll('svg[data-top]').forEach(svgEl => {
      const ti = svgEl.querySelector(':scope > text.k-title');
      if (!ti || !heads.includes(norm(ti.textContent))) return;
      const top = +svgEl.dataset.top, [, , w, h] = svgEl.getAttribute('viewBox').split(/\s+/).map(Number);
      ti.remove(); svgEl.setAttribute('viewBox', `0 ${top} ${w} ${h - top}`); svgEl.removeAttribute('data-top');
    });
  });
  NW.K = { C, flowV, dropDupTitle, fitHalo, wrap, wrapLines, cmpFig, bits, panels, svg, steps, t, box, line, arrow, wire, side, num, note, noteH, dev, pkt, seq, table, term, termH, termAt, termMark, termNums, termNumBelow, callout, zone, bar, ok, ng, esc };

  // 教材の登録。NW.learn[skillId] = { lead, secs: [{ h, fig, body }], cmds, pitfalls, links }
  NW.learn = NW.learn || {};
  NW.addLearn = obj => Object.assign(NW.learn, obj);
  // 基本タブの先頭に節を足す（「〇〇とは」の導入）: NW.addLearnIntro({ スキルID: [{ h, fig, body } または { h, parts }] })
  // 用語・仕組みを説明する本文は 4 つの欄で書く（docs/design/principles.md 5）。
  // need: 何に困るか（使う理由） / what: 何をする仕組みか / result: 使うとどうなるか / check: どの機器のどのコマンドで確かめるか
  // 各欄は文字列か文字列の配列（1 つが 1 段落）。欄が欠けている・文字列のまま渡したときは console.warn で知らせる
  const BODY4 = ['need', 'what', 'result', 'check'];
  // 要点の強調: what（何をする仕組みか）と result（使うとどうなるか）の最初の文を太字にする。
  // 文の途中でタグが閉じていない（<code> の途中で「。」がある等）ときと、本文に <strong> を書いたときは付けない
  const KEY4 = ['what', 'result'];
  const keyFirst = x => { if (/<strong/.test(x)) return x; const i = x.indexOf('。'); if (i < 0) return x;
    const head = x.slice(0, i + 1), open = (head.match(/<[a-z]/g) || []).length, close = (head.match(/<\//g) || []).length;
    return open === close ? `<strong class="b4-key">${head}</strong>${x.slice(i + 1)}` : x; };
  NW.body4 = (b, where) => {
    if (b == null || typeof b === 'string') { console.warn('本文を 4 欄で書いていません:', where); return b || ''; }
    const miss = BODY4.filter(k => !b[k]); if (miss.length) console.warn('本文の欄が足りません:', where, miss.join(','));
    return BODY4.filter(k => b[k]).map(k => [].concat(b[k]).map((x, i) => `<p class="b4-${k}">${i === 0 && KEY4.includes(k) ? keyFirst(x) : x}</p>`).join('')).join('');
  };
  const fix4 = (x, where) => { if (x.body !== undefined || x.fig) x.body = NW.body4(x.body, where); (x.parts || []).forEach((q, i) => { q.body = NW.body4(q.body, where + ' / 図 ' + (i + 1)); }); return x; };
  // 既存の節の先頭に図の組を足す（表や文章だけの節に図を付ける）: NW.addLearnFigs({ スキルID: { base | タブ: { 節の見出し: [{ h?, fig, body }] } } })
  NW.addLearnFigs = obj => Object.entries(obj).forEach(([id, byTab]) => Object.entries(byTab).forEach(([tab, bySec]) => Object.entries(bySec).forEach(([h, parts]) => {
    const L = tab === 'base' ? NW.learn[id] : (NW.learnTab[id] || {})[tab], sec = L && L.secs.find(x => x.h === h);
    if (!sec) { console.warn('図を足す節が見つかりません:', id, tab, h); return; }
    const own = sec.fig || sec.body || sec.cfg ? [{ fig: sec.fig, body: sec.body, cfg: sec.cfg }] : [];
    parts.forEach((q, i) => { q.body = NW.body4(q.body, `${id} ${tab} ${h} / 図 ${i + 1}`); });
    sec.parts = parts.concat(own, sec.parts || []); delete sec.fig; delete sec.body; delete sec.cfg;
  })));
  // 調査メモ（docs/research）を元に足す図の組。memo: '<スキルID>:<番号>' でメモの「図にする動作」と対応付ける（tools/memo_figs.js）
  const findSec = (id, h) => { const L = NW.learn[id], s = L && L.secs.find(x => x.h === h); if (!s) console.warn('節が見つかりません:', id, h); return s; };
  NW.memoTag = (id, h, m) => { const s = findSec(id, h); if (s) s.memo = m; };
  // 既存の節の後ろに図の組を足す（既存の図と説明は 1 つ目の組になる）
  NW.addPartsAfter = (id, h, parts) => { const s = findSec(id, h); if (!s) return;
    const own = s.fig || s.body || s.cfg ? [{ fig: s.fig, body: s.body, cfg: s.cfg, memo: s.memo }] : [];
    parts.forEach((q, i) => { q.body = NW.body4(q.body, `${id} ${h} / 追加 ${i + 1}`); });
    s.parts = own.concat(s.parts || [], parts); delete s.fig; delete s.body; delete s.cfg; delete s.memo; };
  // 既存の節（h）の後ろに新しい節を入れる。h が見つからなければ最後に足す
  NW.addSecAfter = (id, h, sec) => { const a = NW.learn[id].secs, i = a.findIndex(x => x.h === h);
    if (sec.body !== undefined || sec.fig) sec.body = NW.body4(sec.body, `${id} ${sec.h}`);
    (sec.parts || []).forEach((q, k) => { q.body = NW.body4(q.body, `${id} ${sec.h} / 図 ${k + 1}`); });
    a.splice(i < 0 ? a.length : i + 1, 0, sec); };
  // 基本タブの節を hs（全部の節の見出し）の順に並べる。書き漏れと、ない見出しは警告し、書き漏れた節は最後に残す
  NW.secOrder = (id, hs) => { const L = NW.learn[id], by = h => L.secs.find(x => x.h === h);
    hs.filter(h => !by(h)).forEach(h => console.warn('並べる節が見つかりません:', id, h));
    const rest = L.secs.filter(x => !hs.includes(x.h)); rest.forEach(x => console.warn('並び順に書かれていない節:', id, x.h));
    L.secs = hs.map(by).filter(Boolean).concat(rest); };
  NW.addLearnIntro = obj => Object.entries(obj).forEach(([id, secs]) => { const L = NW.learn[id]; secs.forEach(x => fix4(x, `${id} ${x.h}`)); if (L) L.secs.unshift(...secs); else console.warn('導入の追加先が見つかりません:', id); });
  // 節の「詳しく」欄を節の見出しで登録する: NW.addLearnDeep({ スキルID: { 節の見出し: [{ h, fig, body, cfg }] } })
  NW.addLearnDeep = obj => Object.entries(obj).forEach(([id, bySec]) => Object.entries(bySec).forEach(([h, items]) => {
    const sec = NW.learn[id] && NW.learn[id].secs.find(x => x.h === h);
    if (sec) sec.deep = (sec.deep || []).concat(items); else console.warn('詳しく欄の節が見つかりません:', id, h);
  }));
  // 節ごとの設定例を節の見出しで登録する: NW.addLearnCfg({ スキルID: { 節の見出し: [[見出し, [行, ...]], ...] } })
  // Lv 別の教材を登録する: NW.addLearnLv({ スキルID: { lv3: { lead, secs: [{ h, fig, body, cfg, deep }], cmds, pitfalls, links }, lv4: {...} } })
  NW.learnLv = NW.learnLv || {};
  NW.addLearnLv = obj => Object.entries(obj).forEach(([id, byLv]) => { NW.learnLv[id] = Object.assign(NW.learnLv[id] || {}, byLv); });
  // 役割タブの教材を登録する: NW.addLearnTab({ スキルID: { mech|ops|build|design|lead: { lead, secs, cmds, pitfalls } } })
  // lv3 / lv4 で書いた節は content/learn/zz-tabs.js がタブへ振り分ける
  NW.learnTab = NW.learnTab || {};
  NW.addLearnTab = obj => Object.entries(obj).forEach(([id, byTab]) => Object.entries(byTab).forEach(([k, v]) => {
    (v.secs || []).forEach(x => [x].concat(x.parts || []).forEach(q => { if (q.body && typeof q.body === 'object') q.body = NW.body4(q.body, `${id} ${k} ${x.h}`); }));
    const T = (NW.learnTab[id] = NW.learnTab[id] || {}), cur = T[k];
    if (!cur) { T[k] = Object.assign({ secs: [] }, v); return; }
    cur.secs = cur.secs.concat(v.secs || []);
    if (v.cmds) cur.cmds = (cur.cmds || []).concat(v.cmds);
    if (v.pitfalls) cur.pitfalls = (cur.pitfalls || []).concat(v.pitfalls);
    if (v.lead) cur.lead = cur.lead ? cur.lead + '<br>' + v.lead : v.lead;
  }));
  NW.addLearnCfg = obj => Object.entries(obj).forEach(([id, bySec]) => Object.entries(bySec).forEach(([h, cfg]) => {
    const sec = NW.learn[id] && NW.learn[id].secs.find(x => x.h === h);
    if (sec) sec.cfg = (sec.cfg || []).concat(cfg); else console.warn('設定例の節が見つかりません:', id, h);
  }));
})();
