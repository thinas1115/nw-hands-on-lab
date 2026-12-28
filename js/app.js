(function () {
  const $app = document.getElementById('app');
  const KEY = 'nwportal.progress.v1';
  let P = load();
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { labs: {}, drills: {} }; } catch (e) { return { labs: {}, drills: {} }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} updateMini(); }
  function labP(id) { return P.labs[id] || (P.labs[id] = { tasks: {}, done: false }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function h(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function updateMini() {
    const n = NW.labs.length, d = NW.labs.filter(l => P.labs[l.id] && P.labs[l.id].done).length;
    document.getElementById('progressMini').textContent = `完了 ${d} / ${n} 課題`;
  }
  function badge(type) { const t = NW.types[type]; return `<span class="badge ${t.cls}">${t.label}</span>`; }
  // Lv のバッジ（Issue #125）。種別はバッジの横に別に出す
  function lvBadge(l) { return `<span class="badge lv" title="${esc(NW.lvName(l.lv) + ': ' + NW.lvDef(l.lv).persona)}">${esc(NW.lvName(l.lv))}</span>`; }

  // ---------- Home ----------
  const labType = l => typeMark(l.type);
  function typeTable() { return `<table class="t"><tr><th>種別</th><th>やること</th></tr>${NW.typeOrder.map(k => `<tr><td class="nw">${typeMark(k)}</td><td>${esc(NW.types[k].desc)}</td></tr>`).join('')}</table>`; }
  function typeMark(type) { const t = NW.types[type]; return `<span class="tmark ${t.cls}">${t.label}</span>`; }
  function labCard(l, tags) {
    const isDone = P.labs[l.id]?.done;
    const tg = tags && !(l.type === 'trouble' && !isDone) && (l.skills || []).length ? `<div class="tags">${l.skills.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : '';
    return `<a class="lab-card ${isDone ? 'done' : ''}" href="#/lab/${l.id}">
      <div class="meta">${lvBadge(l)}${labType(l)}${l.time ? `<span>${esc(l.time)}</span>` : ''}${isDone ? '<span class="donemark">✓ 完了</span>' : ''}</div>
      <div class="title">${esc(l.title)}</div>${tg}</a>`;
  }
  function nextLab() { return NW.labs.find(l => !P.labs[l.id]?.done); }
  function renderRoadmap() {
    const total = NW.labs.length, done = NW.labs.filter(l => P.labs[l.id]?.done).length;
    const nx = nextLab();
    const lp = lvProgress();
    let html = `<h1>ロードマップ</h1><p class="small old-note">旧版の表示です。推奨の道順は <a href="#/tree">スキルツリー</a> にまとめ直しました。</p>
      <p class="lead">全 ${total} 課題を Lv の順（Lv1 → Lv2 → Lv3）に並べ、同じ Lv の中は種別（作業・トラブルシュート・設計・試験）で分けています。Lv の段はスキルツリーの人材像と同じです。</p>
      <div class="card home-top">
        <div class="ht-prog"><div class="ht-label">全体の進み具合</div>
          <div class="ht-num"><b>${done}</b> / ${total} 課題</div>
          <span class="bar" style="width:100%"><i style="width:${total ? done / total * 100 : 0}%"></i></span>
          <div class="small role-reach">${lp.map(x => `${esc(NW.lvName(x.n))} <b>${x.done}</b>/${x.total}`).join('　')}　<a href="#/skills">スキルマップ ›</a></div></div>
        ${nx ? `<a class="ht-next" href="#/lab/${nx.id}"><div class="ht-label">${done ? '続きから' : 'まずはここから'}</div>
          <div class="ht-title">${esc(nx.title)}</div>
          <div class="small">${lvBadge(nx)} ${labType(nx)}${nx.time ? '・' + esc(nx.time) : ''}</div></a>`
          : '<div class="ht-next"><div class="ht-title">全課題を完了しました</div></div>'}
      </div>
      <details class="legend-box"><summary>Lv と種別の見方</summary>
        <table class="t lv-def"><tr><th>Lv</th><th>人材像と任される仕事</th></tr>${NW.lvList.map(n => `<tr><td class="nw"><b>${esc(NW.lvName(n))}</b></td><td><b>${esc(NW.lvDef(n).persona)}</b><div class="small">${esc(NW.lvDef(n).jobs)}</div></td></tr>`).join('')}</table>
        ${typeTable()}
        <a class="small" href="#/guide">使い方・Lv と種別 ›</a></details>`;
    // 絞り込み（Lv・種別・進捗、複数選択可。選択なし = すべて）
    const F = P.filter && P.filter.lv ? P.filter : (P.filter = { lv: [], type: [], st: [] });
    const match = l => (!F.lv.length || F.lv.includes(l.lv)) && (!F.type.length || F.type.includes(l.type)) &&
      (!F.st.length || F.st.includes(P.labs[l.id]?.done ? 'done' : 'todo'));
    const chip = (k, v, label) => `<button class="chip ${F[k].includes(v) ? 'on' : ''}" data-k="${k}" data-v="${v}">${label}</button>`;
    const shownLabs = NW.labs.filter(match);
    const filtered = F.lv.length || F.type.length || F.st.length;
    html += `<div class="filters"><span class="small">絞り込み</span>
      <span class="fgroup"><span class="fg-l">Lv</span>${NW.lvList.map(n => chip('lv', n, NW.lvName(n))).join('')}</span>
      <span class="fgroup"><span class="fg-l">種別</span>${NW.typeOrder.map(k => chip('type', k, NW.types[k].label)).join('')}</span>
      <span class="fgroup"><span class="fg-l">進捗</span>${chip('st', 'todo', '未完了')}${chip('st', 'done', '完了')}</span>
      ${filtered ? `<span class="small">${shownLabs.length} / ${total} 課題</span><button class="ghost" id="fclear">解除</button>` : ''}</div>`;
    NW.lvList.forEach(n => {
      const all = NW.labs.filter(l => l.lv === n), labs = all.filter(match);
      if (!labs.length) return;
      const d = all.filter(l => P.labs[l.id]?.done).length;
      html += `<section class="stage" id="lv-${n}"><div class="stage-head"><h2>${esc(NW.lvName(n))}</h2>
        <span class="bar" style="width:90px"><i style="width:${d / all.length * 100}%"></i></span><span class="pct">${d}/${all.length}</span></div>
        <div class="stage-desc">${esc(NW.lvDef(n).persona)}</div>`;
      const groups = NW.typeOrder.map(k => [k, labs.filter(l => l.type === k)]).filter(g => g[1].length);
      for (const [k, xs] of groups) {
        html += `<h3 class="kind-h">${esc(NW.types[k].label)}<span class="small">${esc(NW.types[k].desc)}</span></h3>`;
        html += `<div class="lab-grid">${xs.map(l => labCard(l, true)).join('')}</div>`;
      }
      html += `</section>`;
    });
    html += `<div class="row"><button class="ghost" id="resetAll">進捗をすべてリセット</button></div>`;
    $app.innerHTML = html;
    document.querySelectorAll('.filters .chip').forEach(b => b.onclick = () => {
      const k = b.dataset.k, v = k === 'lv' ? +b.dataset.v : b.dataset.v;
      F[k] = F[k].includes(v) ? F[k].filter(x => x !== v) : [...F[k], v]; save(); renderRoadmap();
    });
    const fc = document.getElementById('fclear'); if (fc) fc.onclick = () => { P.filter = { lv: [], type: [], st: [] }; save(); renderRoadmap(); };
    document.getElementById('resetAll').onclick = () => { if (confirm('すべての進捗を消去します。よろしいですか？')) { P = { labs: {}, drills: {}, filter: P.filter }; save(); renderRoadmap(); } };
  }

  // ---------- Lab ----------
  let current = null; // {lab, sim, active}
  function renderLab(id) {
    const lab = NW.labs.find(l => l.id === id);
    if (!lab) { $app.innerHTML = '<p>課題が見つかりません。</p>'; return; }
    const lp = labP(id);
    const sim = lab.cli ? new CLI.Sim(lab.cli, { change: () => { drawTerm(); refreshFixTasks(); } }) : null;
    current = { lab, sim, active: lab.cli ? Object.keys(lab.cli.devices)[0] : null };
    const idx = NW.labs.indexOf(lab);
    const prev = NW.labs[idx - 1], next = NW.labs[idx + 1];
    $app.innerHTML = `
      <div class="small"><a href="#/roadmap">ロードマップ</a> › ${esc(NW.labTag(lab))}</div>
      <h1>${badge(lab.type)} ${lvBadge(lab)} ${esc(lab.title)}</h1>
      <div class="small lv-note">${esc(NW.lvName(lab.lv))}の目安: ${esc(NW.lvDef(lab.lv).persona)} <a href="#/guide#levels">Lv と種別</a></div>
      <div class="lab-meta">${lab.time ? `<div class="small">所要時間の目安 ${esc(lab.time)}</div>` : ''}${(() => {
        const main = lab.skill && NW.skillIndex[lab.skill], rel = (lab.skillIds || []).filter(id => id !== lab.skill && NW.skillIndex[id]);
        const tags = `<dl class="lab-skills">`
          + (main ? `<dt>測るスキル</dt><dd><a href="#/skills/${main.id}"><span class="small">${esc(main.area.name)} ›</span> <b>${esc(main.name)}</b></a>${hasLearn(main.id) ? `<a class="ls-learn" href="#/learn/${main.id}">教材を読む</a>` : ''}</dd>` : '')
          + (rel.length ? `<dt>関連スキル</dt><dd>${rel.map(id => `<a href="#/skills/${id}">${esc(NW.skillIndex[id].name)}</a>`).join('<span class="sep">・</span>')}</dd>` : '')
          + `</dl>`;
        // トラブル課題は扱う技術が原因の答えになるので、完了するまで畳む
        return lab.type === 'trouble' && !labP(lab.id).done ? `<details class="spoiler"><summary>この課題で扱う技術（原因の答えになります）</summary>${tags}</details>` : tags;
      })()}</div>
      <div id="doneBanner"></div>
      <div class="lab-layout ${lab.cli ? '' : 'nocli'}">
        <div class="lab-left">
          <div class="card scenario"><div class="section-title">状況</div>${lab.scenario}
            ${topoBlock(lab)}
            ${lab.material || ''}
          </div>
          <div class="card"><div class="section-title">課題</div><div id="tasks"></div></div>
        </div>
        ${lab.cli ? `<div class="lab-right"><div class="term"><div class="term-tabs" id="termTabs"></div>
          <div class="term-body" id="termBody"></div>
          <div class="term-foot"><span>Tab: 補完 / ↑↓: 履歴 / ?: その位置で入力できる語</span><span style="margin-left:auto"></span>
          ${lab.capture ? '<button id="capOpen" title="Wireshark 風のパケットキャプチャを開く">📡 キャプチャ</button>' : ''}<button id="termReset">機器状態を初期化</button></div></div>
          <div class="cmdlist card" id="cmdlist"></div></div>` : ''}
      </div>
      <div class="card debrief" id="debrief" style="display:none"></div>
      <div class="row" style="justify-content:space-between">
        <span>${prev ? `<a href="#/lab/${prev.id}">← ${esc(prev.title)}</a>` : ''}</span>
        <span>${next ? `<a href="#/lab/${next.id}">${esc(next.title)} →</a>` : ''}</span>
      </div>
      <div class="row"><button class="ghost" id="resetLab">この課題の進捗をリセット</button></div>`;
    renderTasks();
    setupTopo(lab);
    if (lab.cli) setupTerm();
    document.getElementById('resetLab').onclick = () => { delete P.labs[id]; save(); renderLab(id); };
    updateDone();
    window.scrollTo(0, 0);
  }

  // ---------- 構成図 (nwdsl) ----------
  function topoBlock(lab) {
    const t = (window.NW_TOPOLOGIES || {})[lab.id];
    if (!t) return lab.topology ? `<div class="section-title" style="margin-top:12px">構成</div><pre class="topo">${esc(lab.topology)}</pre>` : '';
    return `<div class="section-title" style="margin-top:12px">構成図</div>
      <div class="topo-box">
        <div class="topo-tabs">${t.views.map((v, i) => `<button data-v="${i}" class="${i ? '' : 'active'}">${esc(v.title)}</button>`).join('')}
          <span style="margin-left:auto"></span><button class="topo-zoom" title="拡大表示">⤢ 拡大</button></div>
        <div class="topo-svg">${t.views[0].svg}</div>
      </div>
      <details class="topo-more"><summary>nwdsl ソース（この構成図の記述）</summary><pre class="topo">${esc(t.source)}</pre></details>
      ${lab.topology ? `<details class="topo-more"><summary>テキスト版の構成</summary><pre class="topo">${esc(lab.topology)}</pre></details>` : ''}`;
  }
  function setupTopo(lab) {
    const t = (window.NW_TOPOLOGIES || {})[lab.id]; if (!t) return;
    const box = document.querySelector('.topo-box'); if (!box) return;
    let cur = 0;
    box.querySelectorAll('.topo-tabs button[data-v]').forEach(b => b.onclick = () => {
      cur = +b.dataset.v;
      box.querySelectorAll('.topo-tabs button[data-v]').forEach(x => x.classList.toggle('active', x === b));
      box.querySelector('.topo-svg').innerHTML = t.views[cur].svg;
    });
    box.querySelector('.topo-zoom').onclick = () => {
      const m = h(`<div class="modal"><div class="modal-inner"><div class="row" style="margin:0 0 8px"><b>${esc(t.views[cur].title)}</b><span style="margin-left:auto"></span><button>閉じる (Esc)</button></div><div class="modal-svg">${t.views[cur].svg}</div></div></div>`);
      const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
      const onKey = e => { if (e.key === 'Escape') close(); };
      m.querySelector('button').onclick = close;
      m.onclick = e => { if (e.target === m) close(); };
      document.addEventListener('keydown', onKey);
      document.body.appendChild(m);
    };
  }

  function taskOk(lab, i) { const t = labP(lab.id).tasks[i]; return t === 'ok' || t === 'shown'; }
  function updateDone() {
    const { lab } = current; const lp = labP(lab.id);
    const all = lab.tasks.every((_, i) => taskOk(lab, i));
    if (all && !lp.done) { lp.done = true; save(); }
    const b = document.getElementById('doneBanner');
    b.innerHTML = lp.done ? `<div class="done-banner">✓ この課題は完了です。下の「解説」で実務上のポイントを確認しましょう。</div>` : '';
    const db = document.getElementById('debrief');
    if (lab.debriefSrc) {
      db.style.display = '';
      db.innerHTML = lp.done || lp.debriefOpen ? `<div class="section-title">解説・実務ポイント</div>${NW.debriefHtml(lab)}`
        : `<div class="section-title">解説・実務ポイント</div><p class="small">すべての課題を完了すると表示されます。</p><button id="openDebrief" class="ghost">課題を終える前に解説を見る</button>`;
      const ob = document.getElementById('openDebrief');
      if (ob) ob.onclick = () => { lp.debriefOpen = true; save(); updateDone(); };
      NW.K.fitHalo(db);
    }
  }

  function renderTasks() {
    const { lab } = current; const box = document.getElementById('tasks'); box.innerHTML = '';
    lab.tasks.forEach((t, i) => box.appendChild(renderTask(t, i)));
  }
  function answerText(t) {
    if (t.answerText) return t.answerText;
    if (t.kind === 'choice') return t.options[t.answer];
    if (t.kind === 'multi') return t.answer.map(a => t.options[a]).join(' / ');
    return '';
  }
  function renderTask(t, i) {
    const { lab } = current; const lp = labP(lab.id);
    const st = lp.tasks[i];
    // t.reveal: 時間とともに情報が増える課題。前の設問に答えるまで中身を隠す（値は表示する時刻）
    const locked = t.reveal && i > 0 && !lp.tasks[i - 1];
    const el = h(`<div class="task ${st ? 'ok' : ''}${locked ? ' locked' : ''}" data-i="${i}"><div class="qhead"><span class="qnum">${st ? '✓' : i + 1}</span>${t.reveal ? `<span class="tstamp">${esc(t.reveal)}</span>` : ''}<span>${t.title || ''}</span></div>${t.reveal ? `<div class="locknote small">前の設問に答えると、${esc(t.reveal)} の状況が届きます。</div>` : ''}<div class="q">${t.q}</div><div class="body"></div><div class="fbbox"></div></div>`);
    const body = el.querySelector('.body'), fbbox = el.querySelector('.fbbox');
    let attempts = 0;
    const showExplain = (kind) => {
      fbbox.innerHTML = '';
      if (kind === 'ok') fbbox.appendChild(h(`<div class="fb ok">正解です。</div>`));
      if (kind === 'shown') fbbox.appendChild(h(`<div class="fb info">模範解答: ${esc(answerText(t)) || '（下の解説を参照）'}</div>`));
      if (t.explain) fbbox.appendChild(h(`<div class="explain">${t.explain}</div>`));
    };
    const fail = (msg) => {
      attempts++;
      fbbox.innerHTML = '';
      fbbox.appendChild(h(`<div class="fb ng">${msg || '不正解です。もう一度考えてみましょう。'}</div>`));
      if (t.hint && attempts >= 1) fbbox.appendChild(h(`<div class="hint">💡 ヒント: ${t.hint}</div>`));
      if (attempts >= 2 && t.kind !== 'fix') {
        const b = h(`<button class="ghost">答えと解説を見る</button>`);
        b.onclick = () => { lp.tasks[i] = 'shown'; save(); markOk(); showExplain('shown'); };
        fbbox.appendChild(b);
        const ls = (lab.skillIds || []).filter(hasLearn);
        if (ls.length) fbbox.appendChild(h(`<div class="learn-hint">答えを見る前に教材で確認する: ${ls.map(id => learnLink(id)).join('')}</div>`));
      }
    };
    const markOk = () => { el.classList.add('ok'); el.querySelector('.qnum').textContent = '✓'; const nx = el.nextElementSibling; if (nx) nx.classList.remove('locked'); updateDone(); };
    const pass = () => { lp.tasks[i] = 'ok'; save(); markOk(); showExplain('ok'); };

    if (t.kind === 'choice' || t.kind === 'multi') {
      const type = t.kind === 'choice' ? 'radio' : 'checkbox';
      const opts = h(`<div class="opts">${t.options.map((o, k) => `<label><input type="${type}" name="t${i}" value="${k}">${o}</label>`).join('')}</div>`);
      body.appendChild(opts);
      const btn = h(`<div class="row"><button class="primary">回答する</button>${t.kind === 'multi' ? '<span class="small">当てはまるものをすべて選択</span>' : ''}</div>`);
      body.appendChild(btn);
      btn.querySelector('button').onclick = () => {
        const sel = [...opts.querySelectorAll('input:checked')].map(x => +x.value);
        if (!sel.length) return;
        const ok = t.kind === 'choice' ? sel[0] === t.answer : (sel.length === t.answer.length && t.answer.every(a => sel.includes(a)));
        if (ok) pass(); else fail(t.kind === 'multi' ? '選択の組み合わせが違います（過不足あり）。' : (t.wrong && t.wrong[sel[0]]) || null);
      };
    } else if (t.kind === 'input' || t.kind === 'text') {
      const inp = t.kind === 'input' ? h(`<input class="txt mono" placeholder="${esc(t.placeholder || '')}">`) : h(`<textarea class="txt" placeholder="${esc(t.placeholder || '')}"></textarea>`);
      if (t.initial) inp.value = t.initial;
      body.appendChild(inp);
      const btn = h(`<div class="row"><button class="primary">回答する</button></div>`);
      body.appendChild(btn);
      const go = () => {
        const v = inp.value.trim(); if (!v) return;
        let res;
        if (t.check) res = t.check(v);
        else res = (t.accept || []).some(re => re.test(t.kind === 'input' ? v.replace(/\s+/g, ' ').trim() : v)) ? true : null;
        if (res === true || (res && res.ok)) pass(); else fail(typeof res === 'string' ? res : res && res.msg);
      };
      btn.querySelector('button').onclick = go;
      if (t.kind === 'input') inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    } else if (t.kind === 'locate') {
      // 原因の箇所を答える。機器を選び、箇所（IF・設定）と内容を自分の言葉で書く。
      // t.device: 正解の機器名（配列可）、t.where: 記述に含まれるべき語の正規表現（すべて一致で正解）
      const devs = Object.keys(lab.cli.devices).filter(n => n !== 'ONSITE');
      const sel = h(`<select class="txt"><option value="">機器を選択</option>${devs.map(n => `<option value="${esc(n)}">${esc(lab.cli.devices[n].label || n)}</option>`).join('')}</select>`);
      const inp = h(`<input class="txt" placeholder="${esc(t.placeholder || '箇所と内容（例: Gi0/3 の description が台帳と違う）')}">`);
      body.appendChild(h(`<div class="locate"></div>`)).append(sel, inp);
      const btn = h(`<div class="row"><button class="primary">回答する</button></div>`);
      body.appendChild(btn);
      const go = () => {
        const d = sel.value, v = inp.value.replace(/\s+/g, ' ').trim();
        if (!d || !v) return;
        const okDev = [].concat(t.device).includes(d);
        const okWhere = (t.where || []).every(re => re.test(v));
        if (okDev && okWhere) pass();
        else if (!okDev) fail('原因の設定・状態がある機器が違います。症状が出ている範囲と、各機器の show の結果をもう一度見比べてください。');
        else fail('機器は合っています。どの IF・設定が、どうなっているのかを具体的に書いてください。');
      };
      btn.querySelector('button').onclick = go;
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    } else if (t.kind === 'fix') {
      const btn = h(`<div class="row"><button class="primary">修正・確認が完了したか判定</button></div>`);
      body.appendChild(btn);
      btn.querySelector('button').onclick = () => {
        const sim = current.sim;
        if (!t.fixes.every(id => sim.applied.has(id))) return fail(t.failMsg || 'まだ事象が解消していません。原因箇所の設定を見直してください（show コマンドで現状を確認しましょう）。');
        if (t.verify && !sim.verified(t.fixes, t.verify)) return fail(`設定は入りました。<b>修正後の正常性確認</b>がまだです：${t.verify.label}`);
        if (t.save && !sim.savedAfter(t.save, t.fixes)) return fail(`正常性は確認できました。最後に <code>${esc(t.save)}</code> の設定を保存しましょう（再起動で消えます）。`);
        if (t.noTrap && t.noTrap.some(x => sim.trapsHit.includes(x))) {
          fbbox.innerHTML = ''; fbbox.appendChild(h(`<div class="fb info">修正は完了しましたが、途中で本番影響のある操作がありました（ターミナルの⚠参照）。解説を読んでおきましょう。</div>`));
          lp.tasks[i] = 'ok'; save(); markOk(); if (t.explain) fbbox.appendChild(h(`<div class="explain">${t.explain}</div>`)); return;
        }
        pass();
      };
    } else if (t.kind === 'table') {
      // 設計表の記入。t.cols: [{key,label,placeholder}], t.rows: [{label, fixed:{key:値}}], t.check(rows) -> true | {errors:{i:msg}, msg}
      const tbl = h(`<table class="dtable"><tr><th>${esc(t.rowHead || '項目')}</th>${t.cols.map(c => `<th>${esc(c.label)}</th>`).join('')}<th class="small">採点メモ</th></tr>
        ${t.rows.map((r, ri) => `<tr data-r="${ri}"><td>${r.label}</td>${t.cols.map(c => r.fixed && r.fixed[c.key] != null ? `<td class="mono">${esc(r.fixed[c.key])}</td>` : `<td><input class="txt mono" data-k="${c.key}" placeholder="${esc(c.placeholder || '')}"></td>`).join('')}<td class="err small"></td></tr>`).join('')}</table>`);
      body.appendChild(tbl);
      const btn = h(`<div class="row"><button class="primary">採点する</button></div>`);
      body.appendChild(btn);
      btn.querySelector('button').onclick = () => {
        const rows = t.rows.map((r, ri) => { const o = Object.assign({}, r.fixed || {}); tbl.querySelectorAll(`tr[data-r="${ri}"] input`).forEach(x => o[x.dataset.k] = x.value.trim()); return o; });
        if (rows.some((r, ri) => t.cols.some(c => !(t.rows[ri].fixed && t.rows[ri].fixed[c.key] != null) && !r[c.key]))) return fail('空欄があります。すべて埋めてから採点してください。');
        const res = t.check(rows);
        tbl.querySelectorAll('td.err').forEach(td => td.textContent = '');
        if (res === true) return pass();
        if (res && res.errors) for (const [ri, msg] of Object.entries(res.errors)) { const td = tbl.querySelector(`tr[data-r="${ri}"] td.err`); if (td) td.textContent = msg; }
        fail(typeof res === 'string' ? res : (res && res.msg) || '赤字の行を見直してください。');
      };
    } else if (t.kind === 'order') {
      // 手順の並べ替え。t.items は正しい順序。表示は決まった順に並べ替える
      const n = t.items.length;
      let ord = t.items.map((_, k) => k).sort((a, b) => ((a * 7 + 3) % n) - ((b * 7 + 3) % n));
      if (ord.every((v, k) => v === k)) ord.reverse();
      const list = h(`<ol class="olist"></ol>`);
      const draw = () => {
        list.innerHTML = ord.map((k, pos) => `<li><span>${t.items[k]}</span><span class="ob"><button data-u="${pos}" ${pos ? '' : 'disabled'}>↑</button><button data-d="${pos}" ${pos < n - 1 ? '' : 'disabled'}>↓</button></span></li>`).join('');
        list.querySelectorAll('button').forEach(b => b.onclick = () => {
          const p = +(b.dataset.u ?? b.dataset.d), q = b.dataset.u != null ? p - 1 : p + 1;
          [ord[p], ord[q]] = [ord[q], ord[p]]; draw();
        });
      };
      draw(); body.appendChild(list);
      const btn = h(`<div class="row"><button class="primary">この順序で回答する</button></div>`);
      body.appendChild(btn);
      btn.querySelector('button').onclick = () => {
        const right = ord.filter((v, k) => v === k).length;
        if (right === n) pass(); else fail(`${n} 手順中 ${right} 手順が正しい位置です。前後関係（何が終わらないと次に進めないか）を見直してください。`);
      };
    } else if (t.kind === 'design') {
      // 記述式の設計。観点ごとのキーワードで自動判定し、模範解答と観点を比較する
      const ta = h(`<textarea class="txt design" placeholder="${esc(t.placeholder || '設計内容を箇条書きで記入')}"></textarea>`);
      body.appendChild(ta);
      const btn = h(`<div class="row"><button class="primary">提出して模範解答と比較</button><span class="small">観点の ${Math.round((t.pass || 0.6) * 100)}% 以上で合格</span></div>`);
      body.appendChild(btn);
      const area = h(`<div></div>`); body.appendChild(area);
      btn.querySelector('button').onclick = () => {
        const v = ta.value.trim(); if (v.length < 10) return fail('もう少し具体的に記入してください。');
        const hit = t.points.map(pt => pt.kw.test(v));
        area.innerHTML = `<div class="vp"><div class="section-title">観点との比較（自動判定。記述していたのに判定されなかった観点は自分でチェック）</div>
          ${t.points.map((pt, k) => `<label class="${hit[k] ? 'hit' : ''}"><input type="checkbox" ${hit[k] ? 'checked' : ''} data-k="${k}"> <b>${esc(pt.label)}</b>${pt.note ? `<span class="small"> — ${pt.note}</span>` : ''}</label>`).join('')}
          <div class="row"><button class="primary" id="vpok${i}">判定する</button></div></div>
          <div class="explain"><b>模範解答</b>${t.model}</div>`;
        area.querySelector(`#vpok${i}`).onclick = () => {
          const n = area.querySelectorAll('.vp input:checked').length;
          if (n / t.points.length >= (t.pass || 0.6)) pass();
          else fail(`観点 ${t.points.length} 個中 ${n} 個です。模範解答を参考に、抜けている観点を追記して再提出してください。`);
        };
      };
    }
    if (st) showExplain(st);
    return el;
  }
  function refreshFixTasks() {}

  // ---------- Terminal ----------
  function setupTerm() {
    const { lab, sim } = current;
    const tabs = document.getElementById('termTabs');
    tabs.innerHTML = Object.keys(lab.cli.devices).map(n => `<button data-d="${n}">${esc(lab.cli.devices[n].label || n)}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b => b.onclick = () => { current.active = b.dataset.d; drawTerm(); focusTerm(); });
    document.getElementById('termReset').onclick = () => { if (confirm('全機器の状態とターミナル履歴を初期化します。')) { const keep = current.active; renderLab(lab.id); current.active = keep; drawTerm(); } };
    document.getElementById('termBody').addEventListener('click', () => { if (!window.getSelection().toString()) focusTerm(); });
    const co = document.getElementById('capOpen'); if (co) co.onclick = () => openCapture();
    const cl = document.getElementById('cmdlist');
    if (lab.cli.hint !== false && lab.type === 'trouble' && !(lab.lv === 1 && lab.role === 'ops')) {
      // Lv2 以上のトラブル課題は、どこを見るかも自分で決める。候補コマンドは畳んでおく
      cl.innerHTML = `<details><summary class="section-title">よく使うコマンド（行き詰まったら開く）</summary><div id="cmdItems"></div></details><p class="small" style="margin:6px 0 0">ターミナルで <code>?</code> を打つと、その位置で入力できる語が出ます。設定変更は <code>conf t</code> から実機と同様に投入します。</p>`;
      drawCmdList();
    } else if (lab.cli.hint !== false) {
      cl.innerHTML = `<div class="section-title">よく使うコマンド（クリックで入力欄へ）</div><div id="cmdItems"></div><p class="small" style="margin:6px 0 0">ターミナルで <code>?</code> を打つと、その位置で入力できる語が出ます。設定変更は <code>conf t</code> から実機と同様に投入します。</p>`;
      drawCmdList();
    } else cl.style.display = 'none';
    drawTerm();
  }
  function drawCmdList() {
    const { lab } = current; const box = document.getElementById('cmdItems'); if (!box) return;
    const d = lab.cli.devices[current.active];
    const list = d.suggest || Object.keys(d.outputs || {}).filter(k => !/^ping|^traceroute|^tracert/.test(k)).slice(0, 12);
    box.innerHTML = list.map(c => `<code>${esc(c)}</code>`).join('');
    box.querySelectorAll('code').forEach(c => c.onclick = () => { const i = document.querySelector('#termBody input'); if (i) { i.value = c.textContent; i.focus(); } });
  }
  function focusTerm() { const i = document.querySelector('#termBody input'); if (i) i.focus({ preventScroll: true }); }
  function drawTerm() {
    const { sim } = current; const name = current.active; const D = sim.dev[name];
    document.querySelectorAll('#termTabs button').forEach(b => b.classList.toggle('active', b.dataset.d === name));
    const body = document.getElementById('termBody');
    const keepVal = body.querySelector('input')?.value || '';
    body.innerHTML = D.buf.map(x => `<div class="${x.cls}">${esc(x.text)}</div>`).join('') +
      `<div class="term-line"><span class="pr">${esc(sim.prompt(name))}</span><input spellcheck="false" autocomplete="off" autocapitalize="off"></div>`;
    const inp = body.querySelector('input');
    inp.value = keepVal || D.pending || ''; D.pending = '';
    let hi = D.hist.length;
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; sim.exec(name, v); focusTerm(); }
      else if (e.key === 'ArrowUp') { if (hi > 0) { hi--; inp.value = D.hist[hi]; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') { if (hi < D.hist.length - 1) { hi++; inp.value = D.hist[hi]; } else { hi = D.hist.length; inp.value = ''; } e.preventDefault(); }
      else if (e.key === 'Tab') { e.preventDefault(); const c = sim.complete(name, inp.value); if (c) inp.value = c; }
      else if (e.key === 'z' && e.ctrlKey) { e.preventDefault(); sim.exec(name, 'end'); focusTerm(); }
    });
    body.scrollTop = body.scrollHeight;
    drawCmdList();
  }


  // ---------- パケットキャプチャ (Wireshark 風) ----------
  function openCapture() {
    const { lab, sim } = current; const C = lab.capture;
    const st = current.cap || (current.cap = { point: C.points[0].id, filter: '', pkts: null, sel: null });
    const m = h(`<div class="modal"><div class="modal-inner cap">
      <div class="cap-bar"><b>📡 パケットキャプチャ</b>
        <select id="capPoint">${C.points.map(p => `<option value="${p.id}" ${p.id === st.point ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select>
        <button class="primary" id="capStart">キャプチャ開始</button>
        <span style="margin-left:auto"></span><button id="capClose">閉じる (Esc)</button></div>
      <div class="small" id="capDesc"></div>
      <div class="cap-filter"><input id="capF" class="mono" placeholder="表示フィルタ（例: dhcp / tcp.analysis.retransmission / ip.addr==10.1.1.0/24 && !arp）" value="${esc(st.filter)}"><button id="capApply">適用</button><button id="capClr" class="ghost">クリア</button><span class="small" id="capCount"></span></div>
      <div class="cap-list"><table><thead><tr><th>No.</th><th>Time</th><th>Source</th><th>Destination</th><th>Protocol</th><th>Length</th><th>Info</th></tr></thead><tbody id="capRows"></tbody></table></div>
      <div class="cap-detail" id="capDetail"><span class="small">パケットを選択すると詳細を表示します。</span></div>
      ${C.hint ? `<div class="small">💡 ${C.hint}</div>` : ''}
    </div></div>`);
    const $ = sel => m.querySelector(sel);
    const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    $('#capClose').onclick = close; m.onclick = e => { if (e.target === m) close(); };
    document.addEventListener('keydown', onKey);
    const desc = () => { const p = C.points.find(x => x.id === st.point); $('#capDesc').textContent = p.desc || ''; };
    const cls = p => p.f['tcp.analysis.flags'] ? 'bad' : p.f['icmp.type'] === 3 || p.f['icmp.type'] === 11 ? 'icmperr' : p.f.arp ? 'arp' : p.f.dhcp ? 'dhcp' : p.f.dns ? 'dns' : p.f.ospf ? 'ospf' : p.f.icmp ? 'icmp' : p.f.tcp ? (p.f['tcp.flags.syn'] || p.f['tcp.flags.fin'] || p.f['tcp.flags.reset'] ? 'tcpsyn' : 'tcp') : p.f.udp ? 'udp' : '';
    const tree = nodes => nodes.map(n => Array.isArray(n) ? `<details ${n.open !== false ? '' : ''}><summary>${esc(n[0])}</summary><div class="ct">${tree(n[1])}</div></details>` : `<div class="cl">${esc(n)}</div>`).join('');
    const draw = () => {
      const rows = $('#capRows');
      if (!st.pkts) { rows.innerHTML = `<tr><td colspan="7" class="small">「キャプチャ開始」でこの地点を流れるパケットを取得します（取得時点の機器の状態が反映されます）。</td></tr>`; $('#capCount').textContent = ''; return; }
      let fn; const fi = $('#capF');
      try { fn = NW.tools.compileFilter(st.filter); fi.classList.remove('bad'); fi.classList.toggle('good', !!st.filter); }
      catch (e) { fi.classList.add('bad'); fi.classList.remove('good'); $('#capCount').textContent = 'フィルタ構文エラー: ' + e.message; return; }
      const shown = st.pkts.filter(fn);
      $('#capCount').textContent = `表示: ${shown.length} / 取得: ${st.pkts.length}`;
      rows.innerHTML = shown.map(p => `<tr data-n="${p.no}" class="${cls(p)} ${st.sel === p.no ? 'sel' : ''}"><td>${p.no}</td><td>${p.rel.toFixed(6)}</td><td>${esc(p.src)}</td><td>${esc(p.dst)}</td><td>${esc(p.proto)}</td><td>${p.len}</td><td>${esc(p.info)}</td></tr>`).join('') || `<tr><td colspan="7" class="small">フィルタに一致するパケットはありません。</td></tr>`;
      rows.querySelectorAll('tr[data-n]').forEach(tr => tr.onclick = () => { st.sel = +tr.dataset.n; draw(); });
      const p = st.pkts.find(x => x.no === st.sel);
      $('#capDetail').innerHTML = p ? tree(p.tree) : '<span class="small">パケットを選択すると詳細を表示します。</span>';
    };
    const logUse = what => { sim.seq++; sim.log.push({ dev: 'capture', line: what, mode: 'capture', ctx: '', t: sim.seq }); sim.after(current.active); };
    $('#capPoint').onchange = e => { st.point = e.target.value; st.pkts = null; st.sel = null; desc(); draw(); };
    $('#capStart').onclick = () => {
      const p = C.points.find(x => x.id === st.point);
      const list = (p.packets(sim) || []).slice().sort((a, b) => a.t - b.t);
      const t0 = list.length ? list[0].t : 0;
      st.pkts = list.map((x, k) => Object.assign(x, { no: k + 1, rel: x.t - t0 }, { f: Object.assign(x.f, { 'frame.number': k + 1 }) }));
      st.sel = null; logUse(`capture ${p.id}`); draw();
    };
    const apply = () => { st.filter = $('#capF').value.trim(); st.sel = null; draw(); if (st.pkts) logUse(`filter ${st.point} ${st.filter}`); };
    $('#capApply').onclick = apply; $('#capF').addEventListener('keydown', e => { if (e.key === 'Enter') apply(); });
    $('#capClr').onclick = () => { $('#capF').value = ''; apply(); };
    document.body.appendChild(m); desc(); draw();
  }

  // ---------- Guide ----------
  // 図（svg）は図の中に題があるので、カードの見出しは写真（html）の図だけに付ける
  function renderParts() {
    const F = NW.figs || {};
    $app.innerHTML = `<h1>部品の図解</h1><p class="small">光モジュール・コネクタ・ケーブル・ランプなど、現場で触る部品の見た目と見分け方です。物理層の課題の本文からも開けます。</p>
      ${Object.values(F).map(f => `<div class="card fig-card${f.html ? '' : ' fig-svg'}">${f.html ? `<div class="section-title">${esc(f.title)}</div>` : ''}<div class="fig-body">${f.html || f.svg}</div></div>`).join('')}`;
  }
  // ---------- 教材（スキルごとの図解） ----------
  const learnSkills = () => NW.skillmap.flatMap(a => a.skills);
  const hasLearn = id => !!(NW.learn && NW.learn[id]);
  const learnLink = (id, label) => hasLearn(id) ? `<a class="learn-link" href="#/learn/${id}">📘 ${esc(label || NW.skillIndex[id].name)}</a>` : '';
  const LEARN_VIEW = 'nw-learn-view'; // 一覧の並べ方（order: 学ぶ順、area: 分野別）
  const learnView = () => { try { return localStorage.getItem(LEARN_VIEW) === 'area' ? 'area' : 'order'; } catch (e) { return 'order'; } };
  function renderLearnIndex() {
    const n = learnSkills().filter(s => hasLearn(s.id)).length, view = learnView(), order = NW.learnOrder.list();
    const G = NW.learnOrder.groups(), lvs = [...new Set(G.map(g => g.lv))];
    const card = id => {
        const sk = NW.skillIndex[id], L = NW.learn[id];
        if (!L) return `<div class="learn-card none"><div class="lc-body"><div class="lc-name">${esc(sk.name)}</div><div class="small">準備中</div></div></div>`;
        const first = L.thumb ? { fig: L.thumb } : L.secs.find(x => x.fig); // thumb: 縮小図を指定するとき（最初の節が図の組 parts の教材）
        return `<a class="learn-card" href="#/learn/${sk.id}"><div class="lc-thumb">${first ? first.fig : ''}</div><div class="lc-body"><div class="lc-name">${view === 'order' ? `<span class="lc-no">${order.indexOf(id) + 1}</span>` : ''}${esc(sk.name)}</div>${view === 'order' ? `<div class="lc-step">${esc(G.find(g => g.ids.includes(id)).name)}</div>` : ''}<div class="small">${esc(L.lead.replace(/<[^>]+>/g, '').split('。')[0])}。</div><div class="lc-n">図 ${L.secs.reduce((k, x) => k + [x, ...(x.parts || [])].filter(q => q.fig).length, 0)} 枚${(() => { const T = (NW.learnTab || {})[sk.id] || {}, ks = LEARN_TABS.filter(([k]) => T[k]).map(x => x[1]); return ks.length ? ' · ' + ks.join('・') : ''; })()}</div></div></a>`;
    };
    const area = (h, ids) => `<div class="learn-area"><h2>${esc(h)}</h2><div class="learn-cards">${ids.map(card).join('')}</div></div>`;
    $app.innerHTML = `<h1>教材</h1><p class="small">スキルマップの ${learnSkills().length} スキルを、図を中心に説明します（${n} スキル分）。演習で詰まったときは、課題ページのスキル名や「関連する教材」からここへ飛べます。物の見た目は <a href="#/parts">部品の図解</a> にあります。</p>
      <div class="learn-view" role="group" aria-label="並べ方"><button type="button" data-v="order" aria-pressed="${view === 'order'}">学ぶ順</button><button type="button" data-v="area" aria-pressed="${view === 'area'}">分野別</button><span class="small">${view === 'order' ? '初めて学ぶときは 1 番から読みます。前のページで説明した用語を、後のページで使います。' : '調べたいスキルを分野から探すときに使います。'}</span></div>
      ${view === 'area' ? NW.skillmap.map(a => area(a.name, a.skills.map(s => s.id))).join('')
        : lvs.map(lv => area(NW.lvName(lv), G.filter(g => g.lv === lv && !g.sub).flatMap(g => g.ids))).join('')
          + area('サブ（メインの後に、担当する仕事に合わせて読む）', G.filter(g => g.sub).flatMap(g => g.ids))}`;
    $app.querySelectorAll('.learn-view button').forEach(b => b.onclick = () => { try { localStorage.setItem(LEARN_VIEW, b.dataset.v); } catch (e) {} renderLearnIndex(); });
  }
  // まだ習っていない用語（学ぶ順で後のページで説明する用語）の、本文での最初の 1 回に短い説明を付ける。押すと、説明元の図とリンクが出る
  let learnJump = null; // 用語の説明から移ったときに開く節の見出し
  function markTerms(id) {
    closeTerm();
    const rest = new Set(NW.learnOrder.ahead(id));
    const walk = document.createTreeWalker($app, NodeFilter.SHOW_TEXT, { acceptNode: x => x.parentElement.closest('.learn-lead,.learn-text') && !x.parentElement.closest('a,code,button,.learn-cfg,.learn-deep,h3') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(node => {
      const hits = [];
      rest.forEach(g => { const m = new RegExp(g[1]).exec(node.data); if (m) hits.push([m.index, m[0].length, g]); });
      hits.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      let at = 0; const f = document.createDocumentFragment();
      hits.forEach(([i, len, g]) => {
        if (i < at) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'learn-term'; b.textContent = node.data.substr(i, len); b.setAttribute('aria-expanded', 'false'); b.onclick = () => openTerm(b, g);
        f.append(node.data.slice(at, i), b); at = i + len; rest.delete(g);
      });
      if (at) { f.append(node.data.slice(at)); node.replaceWith(f); }
    });
    const lead = $app.querySelector('.learn-lead');
    if ($app.querySelector('.learn-term')) lead.insertAdjacentHTML('beforeend', '<div class="learn-termhint small">点線の付いた用語は、後のページで詳しく説明します。押すと短い説明が出ます。</div>');
  }
  function closeTerm() { const p = document.querySelector('.learn-pop'); if (p) { p.opener.setAttribute('aria-expanded', 'false'); p.remove(); } }
  function openTerm(btn, [name, , desc, id, h]) {
    const was = btn.getAttribute('aria-expanded') === 'true'; closeTerm(); if (was) return;
    const s = id && NW.learn[id].secs.find(x => x.h === h), fig = s && (s.fig || (s.parts || []).map(p => p.fig).find(Boolean));
    const p = document.createElement('div');
    p.className = 'learn-pop'; p.opener = btn; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', name);
    p.innerHTML = `<div class="lp-head"><b>${esc(name)}</b><button type="button" class="lp-x" aria-label="閉じる">✕</button></div><p>${esc(desc)}</p>${fig ? `<div class="lp-fig">${fig}</div>` : ''}${id ? `<a href="#/learn/${id}">${esc(NW.skillIndex[id].name)}の「${esc(h)}」で読む</a>` : ''}`;
    document.body.append(p);
    const r = btn.getBoundingClientRect(), w = Math.min(520, document.documentElement.clientWidth - 24);
    p.style.width = w + 'px';
    p.style.left = window.scrollX + Math.max(12, Math.min(r.left, document.documentElement.clientWidth - w - 12)) + 'px';
    p.style.top = window.scrollY + r.bottom + 6 + 'px';
    btn.setAttribute('aria-expanded', 'true');
    NW.K.fitHalo(p);
    if (p.getBoundingClientRect().bottom > innerHeight) window.scrollBy(0, Math.min(p.getBoundingClientRect().bottom - innerHeight + 12, r.top - 130));
    p.querySelector('.lp-x').onclick = () => { closeTerm(); btn.focus(); };
    const a = p.querySelector('a'); if (a) a.onclick = () => { learnJump = h; closeTerm(); };
  }
  document.addEventListener('keydown', e => { const p = document.querySelector('.learn-pop'); if (e.key === 'Escape' && p) { const b = p.opener; closeTerm(); b.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.learn-pop,.learn-term')) closeTerm(); });
  window.addEventListener('hashchange', closeTerm);
  // 節の設定例。cfg: [[見出し, [行, ...]], ...]。行の「 ! 」以降と「!」で始まる行はコメントとして薄く表示
  function learnCfg(cfg) {
    if (!cfg || !cfg.length) return '';
    const row = l => {
      if (/^\s*!/.test(l)) {
        const c = l.replace(/^\s*!\s?/, '');
        return c ? `<div class="lcf-row lcf-note"><span class="lcf-cmd"></span><span class="lcf-cc">${esc(c)}</span></div>` : '<div class="lcf-row lcf-gap"></div>';
      }
      const k = l.indexOf(' ! ');
      const cmd = k < 0 ? l : l.slice(0, k).replace(/\s+$/, ''), cc = k < 0 ? '' : l.slice(k + 3).trim();
      return `<div class="lcf-row"><code class="lcf-cmd">${esc(cmd)}</code><span class="lcf-cc">${esc(cc)}</span></div>`;
    };
    // 見出しの「設定例: 」「操作例: 」は左の札に分ける
    return cfg.map(([cap, lines]) => {
      const m = cap.match(/^(設定例|操作例)[:：]\s*(.*)$/), kind = m ? m[1] : '設定例', title = m ? m[2] : cap;
      return `<div class="learn-cfg"><div class="lcf-cap"><span class="lcf-kind">${kind}</span><span class="lcf-title">${esc(title)}</span><button type="button" class="lcf-copy" title="コメントを除いてコピー">コピー</button></div><div class="lcf-body">${lines.map(row).join('')}</div></div>`;
    }).join('');
  }
  // 節の「詳しく」欄。deep: [{ h, fig, body, cfg }]。閉じた状態は見出しだけを出す
  function learnDeep(deep) {
    if (!deep || !deep.length) return '';
    return `<details class="learn-deep"><summary><span class="ld-tag">詳しく</span>${deep.map(d => esc(d.h)).join(' / ')}</summary>${deep.map(d => `<div class="ld-item"><h3>${esc(d.h)}</h3><div class="${d.fig ? 'learn-grid' : ''}">${d.fig ? `<div class="learn-fig">${d.fig}</div>` : ''}<div class="learn-text">${d.body || ''}${learnCfg(d.cfg)}</div></div></div>`).join('')}</details>`;
  }
  // 教材のタブ。基本（NW.learn）と仕組み（共通）、課題の種別に合わせたタブ（NW.learnTab の ops / build / design）。中身のあるタブだけ出す
  // タブの中の「関連する演習」は、LEARN_TYPES の種別の課題だけを出す
  const LEARN_TABS = [
    ['base', '基本', '用語・構成・基本の設定と確認'],
    ['mech', '仕組み', 'パケット形式・状態遷移・処理の順番。どの作業でも前提になる内部の動き'],
    ['ops', 'トラブルシュート', '監視・一次対応・障害の切り分けで見る値と判断'],
    ['build', '作業', '設定値の根拠、投入前後の確認、受け入れ試験の実施方法'],
    ['design', '設計・試験', '方式の比較と、値・構成・試験の決め方'],
  ];
  const LEARN_TYPES = { ops: ['trouble'], build: ['ops', 'test'], design: ['design', 'test'] };
  // 節は fig（1 枚）＋ body か、parts（[{fig, body, cfg}]）で図と説明の組を順に並べる
  const learnPart = x => `<div class="${x.fig ? 'learn-grid' : ''}">${x.fig ? `<div class="learn-fig">${x.fig}</div>` : ''}<div class="learn-text">${x.body || ''}${learnCfg(x.cfg)}</div></div>`;
  function learnSecs(secs) {
    return secs.map((x, i) => `<section class="card learn-sec" id="sec-${i}"><h2><span class="lnum">${i + 1}</span>${esc(x.h)}</h2>
        ${x.fig || x.body || x.cfg ? learnPart(x) : ''}${(x.parts || []).map(p => `<div class="learn-part">${p.h ? `<h3>${esc(p.h)}</h3>` : ''}${learnPart(p)}</div>`).join('')}${learnDeep(x.deep)}</section>`).join('');
  }
  function renderLearn(id, tab) {
    const sk = NW.skillIndex[id], L0 = NW.learn && NW.learn[id], T = (NW.learnTab || {})[id] || {};
    tab = { lv3: 'mech', lv4: 'design', lead: NW.leadTabTo(id) }[tab] || tab;
    tab = tab && T[tab] ? tab : 'base';
    const L = tab === 'base' ? L0 : T[tab];
    const tabDef = LEARN_TABS.find(x => x[0] === tab);
    const tabs = `<div class="learn-tabs">${LEARN_TABS.filter(([k]) => k === 'base' || T[k]).map(([k, name, d]) => `<a href="#/learn/${id}${k === 'base' ? '' : '/' + k}" class="${k === tab ? 'on' : ''}" title="${esc(d)}">${name}</a>`).join('')}</div>`;
    if (!sk || !L0) { $app.innerHTML = '<p>教材が見つかりません。 <a href="#/learn">教材の一覧へ</a></p>'; return; }
    const all = NW.learnOrder.list(), idx = all.indexOf(id), prev = NW.skillIndex[all[idx - 1]], next = NW.skillIndex[all[idx + 1]], pre = NW.learnOrder.pre(id);
    // 種別に合わせたタブでは、その種別の課題のうちこのスキルを扱うものだけを出す
    const inTab = l => LEARN_TYPES[tab] ? LEARN_TYPES[tab].includes(l.type) : true;
    const labs = NW.labs.filter(l => (l.skillIds || []).includes(id) && inTab(l));
    const drills = Object.entries(NW.drillSkills || {}).filter(([, v]) => v.includes(id)).map(([k]) => NW.drills.find(d => d.id === k)).filter(Boolean);
    const done = labs.filter(l => P.labs[l.id]?.done).length;
    $app.innerHTML = `
      <div class="small"><a href="#/learn">教材</a> › ${esc(sk.area.name)}　学ぶ順 ${idx + 1} / ${all.length}</div>
      <h1>${esc(sk.name)}</h1>
      <p class="lead">${esc(sk.desc)}　<span class="small">${labs.length ? `関連する演習 ${done} / ${labs.length} 完了 · ` : ''}<a href="#/skills/${id}">スキルマップで見る</a></span></p>
      ${pre.length ? `<p class="learn-pre"><b>先に読む教材</b>${pre.map(p => `<a href="#/learn/${p}">${esc(NW.skillIndex[p].name)}</a>`).join('')}</p>` : ''}
      ${tabs}
      <div class="card learn-lead"><b>${tab === 'base' ? '概要' : 'このタブで扱うこと'}</b>　${tab === 'base' ? L.lead : esc(tabDef[2]) + (L.lead ? `<div style="margin-top:6px">${L.lead}</div>` : '')}</div>
      <div class="learn-toc">${L.secs.map((x, i) => `<a href="javascript:void(0)" data-sec="${i}">${i + 1}. ${esc(x.h)}</a>`).join('')}${L.cmds ? '<a href="javascript:void(0)" data-sec="cmds">現場で使うコマンド</a>' : ''}${L.pitfalls ? '<a href="javascript:void(0)" data-sec="pit">よくあるつまずき</a>' : ''}<a href="javascript:void(0)" data-sec="rel">関連する演習</a></div>
      ${learnSecs(L.secs)}
      ${L.cmds ? `<section class="card learn-sec" id="sec-cmds"><h2>現場で使うコマンド</h2><table class="learn-cmds"><tr><th>コマンド</th><th>何が分かるか・何をするか</th></tr>${L.cmds.map(([c, d]) => `<tr><td><code>${esc(c)}</code></td><td>${d}</td></tr>`).join('')}</table></section>` : ''}
      ${L.pitfalls ? `<section class="card learn-sec" id="sec-pit"><h2>よくあるつまずき</h2><ul class="learn-pit">${L.pitfalls.map(p => `<li>${p}</li>`).join('')}</ul></section>` : ''}
      <section class="card learn-sec" id="sec-rel"><h2>関連する演習</h2>
        ${labs.length ? `<div class="lab-grid">${labs.map(l => labCard(l, false)).join('')}</div>` : `<p class="small">${LEARN_TYPES[tab] ? `このスキルを扱う${esc(tabDef[1])}の課題はまだありません。` : 'このスキルを扱う課題はまだありません。'}</p>`}
        ${drills.length ? `<p class="small" style="margin-top:10px">計算ドリル: ${drills.map(d => `<a href="#/drill/${d.id}">${esc(d.name)}</a>`).join('　')}</p>` : ''}
        ${L.links ? `<p class="small">あわせて読む: ${L.links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('　')}</p>` : ''}
      </section>
      <div class="row learn-nav">${prev ? `<a href="#/learn/${prev.id}">← ${esc(prev.name)}</a>` : ''}<span style="margin-left:auto"></span>${next ? `<a href="#/learn/${next.id}">${esc(next.name)} →</a>` : ''}</div>`;
    $app.querySelectorAll('.learn-toc a').forEach(a => a.onclick = () => document.getElementById('sec-' + a.dataset.sec).scrollIntoView({ behavior: 'smooth', block: 'start' }));
    markTerms(id);
    window.scrollTo(0, 0);
    if (learnJump) { const i = L.secs.findIndex(x => x.h === learnJump); learnJump = null; if (i >= 0) document.getElementById('sec-' + i).scrollIntoView(); }
    NW.K.dropDupTitle($app);
    NW.K.fitHalo($app);
    // 詳しく欄の図は開いたときに縁取りの色を合わせる（閉じている間は大きさが取れない）
    $app.querySelectorAll('.learn-deep').forEach(d => d.addEventListener('toggle', () => { if (d.open) NW.K.fitHalo(d); }));
    $app.querySelectorAll('.lcf-copy').forEach(b => b.onclick = () => {
      const txt = [...b.closest('.learn-cfg').querySelectorAll('.lcf-row:not(.lcf-note) .lcf-cmd')].map(c => c.textContent).join('\n');
      navigator.clipboard?.writeText(txt).then(() => { b.textContent = 'コピーしました'; setTimeout(() => { b.textContent = 'コピー'; }, 1500); });
    });
  }
  // 使い方。画面写真は img/guide/（tools/guide_shots.js で撮り直す）。番号の丸は写真の中の番号と対応
  function renderGuide(anchor) {
    const fig = (src, alt) => `<a class="g-img" href="img/guide/${src}.png" target="_blank" rel="noopener"><img src="img/guide/${src}.png" alt="${esc(alt)}" loading="lazy"></a>`;
    const marks = items => `<ol class="g-marks">${items.map(x => `<li>${x}</li>`).join('')}</ol>`;
    $app.innerHTML = `<div class="guide">
      <h1>使い方</h1>
      <p class="lead">課題を開き、機器に入って調べ、設問に答える。これを繰り返します。インストールは要らず、進み具合はこのブラウザに残ります。</p>
      <nav class="g-toc small"><a href="#g-start">課題の進め方</a><a href="#g-cli">CLI</a><a href="#g-tools">測定・キャプチャ</a><a href="#g-ans">回答の形式</a><a href="#levels">Lv と種別</a><a href="#g-more">課題のほかに</a></nav>

      <h2 id="g-start">課題の進め方</h2>
      <p class="small">スキルツリーで課題を選び、課題ページで状況を読んで機器を調べ、設問に答えます。</p>
      <section class="g-step">
        ${fig('tree', 'スキルツリーの次の 1 歩と、今のスキルのノード')}
        <div><h3>課題を選ぶ</h3>
          ${marks(['<b>次の 1 歩</b>: 次に解く課題へのリンクです。迷ったらここを押します。', '青いノードが今のスキルです。その段のスキルを終えると次の段が開きます。'])}
          <p class="small"><a href="#/tree">スキルツリーを開く ›</a>　全課題の一覧と絞り込みは <a href="#/roadmap">ロードマップ</a></p></div>
      </section>
      <section class="g-step">
        ${fig('lab', '課題ページの状況と構成図')}
        <div><h3>状況を読んで調べる</h3>
          ${marks(['<b>状況</b>: 問い合わせや作業の依頼です。まずここを読みます。', '<b>構成図</b>: 物理と論理をタブで切り替えます。「拡大」で大きく開きます。'])}
          <p class="small">右側のターミナルで機器を選び、show や設定を打ちます（<a href="#g-cli">CLI シミュレータ</a>）。</p></div>
      </section>
      <section class="g-step">
        ${fig('task', '設問で 2 回間違えたときの表示')}
        <div><h3>設問に答える</h3>
          ${marks(['間違えると、どこが違うかが出ます。', '2 回間違えると「答えと解説を見る」が出ます。見ても完了になりますが、後日解き直してください。', '答えを見る前に、関係する教材を開けます。'])}
          <p class="small">トラブルシュートは、直して ping や show で確かめ、指示があれば保存してから「判定」を押します。設問をすべて終えると解説が開きます。</p></div>
      </section>

      <h2 id="g-cli">CLI シミュレータ</h2>
      <section class="g-step">
        ${fig('cli', 'ターミナルでの入力例')}
        <div><ul class="g-list">
          <li>IOS と同じ打ち方です。<code>sh int status</code> のような省略形、<span class="kbd">Tab</span> 補完、<span class="kbd">↑</span><span class="kbd">↓</span> 履歴、<code>?</code> でその位置に打てる語が出ます。</li>
          <li><code>| include</code>・<code>| section</code>・<code>| begin</code> で出力を絞れます。</li>
          <li>設定は <code>conf t</code> → <code>interface …</code> → 設定 → <code>end</code>。正しく直すと show や ping の結果が変わります。</li>
          <li>本番なら通信が止まる操作をすると ⚠ で警告します。</li>
          <li>課題に用意のない show は「[シミュレータ] この課題では … の出力を用意していません」と出ます。別の確認方法を考えてください。</li></ul></div>
      </section>

      <h2 id="g-tools">測定・キャプチャ</h2>
      <p class="small">試験用の Linux 機器やキャプチャがある課題で使えます。結果は課題の経路（帯域・RTT・QoS・MTU など）から計算するので、設定を直すと変わります。</p>
      <div class="g-pair">
        <figure>${fig('iperf', 'iperf3 の実行結果')}<figcaption><b>iperf3</b>: 測る相手で <code>iperf3 -s</code>、測る側で <code>iperf3 -c 宛先</code>。</figcaption></figure>
        <figure>${fig('capture', 'パケットキャプチャの画面')}<figcaption><b>パケットキャプチャ</b>: ターミナル下の「📡 キャプチャ」から開きます。
          ${marks(['取得場所を選んで「キャプチャ開始」', '表示フィルタで絞る', 'パケットを選ぶ', '中身が開く'])}</figcaption></figure>
      </div>
      <details class="g-more"><summary>オプションとフィルタの例</summary>
        <table class="t"><tr><th>ツール</th><th>書き方</th></tr>
        <tr><td class="nw">iperf3</td><td><code>-P 4</code> 並列、<code>-w 64K</code> ウィンドウ、<code>-u -b 90M</code> UDP、<code>-R</code> 逆方向、<code>-M 1360</code> MSS、<code>-t</code> 秒数</td></tr>
        <tr><td class="nw">tgen</td><td><code>tgen add voice rate=4M size=200 dscp=ef</code> でストリームを作り <code>tgen run</code> で送信。<code>tgen show</code>・<code>tgen del 名前</code>・<code>tgen clear</code>。<code>tgen rfc2544</code> でフレーム長ごとのスループット試験</td></tr>
        <tr><td class="nw">表示フィルタ</td><td><code>arp</code>、<code>dhcp</code>、<code>tcp.analysis.retransmission</code>、<code>ip.addr==10.0.0.0/24 && !arp</code>、<code>ospf.hello.hello_interval!=10</code>、<code>tcp.len>1300</code></td></tr></table>
      </details>

      <h2 id="g-ans">回答の形式</h2>
      <p class="small">選択式・数値や語の入力のほかに、次の 3 つがあります。画像を押すと大きく開きます。</p>
      <div class="g-trio">
        <figure>${fig('ans-table', '表に記入する設問')}<figcaption><b>表に記入</b>: 行ごとに採点し、違う行に理由が出ます。</figcaption></figure>
        <figure>${fig('ans-order', '手順を並べ替える設問')}<figcaption><b>並べ替え</b>: ↑↓ で手順を正しい順にします。</figcaption></figure>
        <figure>${fig('ans-design', '設計を記述する設問')}<figcaption><b>記述</b>: 観点をキーワードで判定し、模範解答と見比べます。</figcaption></figure>
      </div>

      <h2 id="levels">Lv と種別</h2>
      <p class="small">課題は Lv を 1 つと種別を 1 つ持ちます。学ぶ順は <a href="#/tree">スキルツリー</a> のとおりです。</p>
      <div class="g-pair g-tables">
        <table class="t lv-def"><tr><th>Lv</th><th>人材像</th></tr>
        ${NW.lvList.map(n => `<tr><td class="nw"><span class="badge lv">${esc(NW.lvName(n))}</span></td><td>${esc(NW.lvDef(n).persona)}</td></tr>`).join('')}</table>
        ${typeTable()}
      </div>
      <details class="g-more"><summary>各 Lv で任される仕事</summary>
        <table class="t"><tr><th>Lv</th><th>任される仕事</th></tr>${NW.lvList.map(n => `<tr><td class="nw">${esc(NW.lvName(n))}</td><td>${esc(NW.lvDef(n).jobs)}</td></tr>`).join('')}</table></details>

      <h2 id="g-more">課題のほかに</h2>
      <ul class="g-links">
        <li><a href="#/learn">教材</a>: スキルごとの図解。課題で 2 回間違えると案内が出ます。</li>
        <li><a href="#/parts">部品の図解</a>: SFP、光コネクタ、ケーブル、ランプの見た目。</li>
        <li><a href="#/drills">計算ドリル</a>: サブネット、ワイルドカード、経路集約など。毎回数値が変わり、解答に計算の手順が付きます。</li>
        <li><a href="#/skills">スキルマップ</a>: スキルごとに、どの Lv まで終えたか。</li>
      </ul>
      <p class="small g-foot">進み具合はこのブラウザの localStorage に保存され、ほかの端末とは共有されません。課題ごとのリセットは課題ページの下、全部のリセットは <a href="#/roadmap">ロードマップ</a> の下にあります。</p>
      </div>`;
    // ページ内リンク（#g-cli など）はハッシュを変えずにスクロールする
    $app.querySelectorAll('.guide a[href^="#g-"], .guide a[href="#levels"]').forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById(a.getAttribute('href').slice(1)).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const t = anchor && document.getElementById(anchor);
    if (t) t.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
  }

  // ---------- Drills ----------
  function renderDrills() {
    const items = NW.drills.map(d => {
      const s = P.drills[d.id] || { ok: 0, n: 0 };
      return `<a class="lab-card" href="#/drill/${d.id}"><div class="title">${esc(d.name)}</div><div class="meta">${esc(d.desc)}</div><div class="small">正答 ${s.ok} / ${s.n}</div></a>`;
    }).join('');
    $app.innerHTML = `<h1>計算ドリル</h1><p class="lead">設計・切り分けで使う計算を、ランダム出題で反復練習します。電卓を使わず、暗算か紙で解きます。</p><div class="drill-grid">${items}</div>`;
  }
  function renderDrill(id) {
    const d = NW.drills.find(x => x.id === id); if (!d) return renderDrills();
    const q = d.gen();
    const s = P.drills[id] || (P.drills[id] = { ok: 0, n: 0 });
    $app.innerHTML = `<div class="small"><a href="#/drills">計算ドリル</a></div><h1>${esc(d.name)}</h1>
      <div class="card"><div class="drill-q">${q.q}</div>
      <div class="drill-fields">${q.fields.map((f, k) => `<label>${f.label}</label>${f.options ? `<select class="txt" data-k="${k}">${['', ...f.options].map(o => `<option>${esc(o)}</option>`).join('')}</select>` : `<input class="txt mono" data-k="${k}" placeholder="${esc(f.ph || '')}">`}`).join('')}</div>
      <div class="row"><button class="primary" id="chk">答え合わせ</button><button id="nxt">次の問題</button><span class="small">正答 ${s.ok} / ${s.n}（Enter で答え合わせ）</span></div>
      <div id="dfb"></div></div>`;
    const inputs = [...$app.querySelectorAll('[data-k]')];
    inputs[0].focus();
    let checked = false;
    const check = () => {
      let all = true;
      inputs.forEach((inp, k) => {
        const f = q.fields[k];
        const ok = (f.eq || ((a, b) => a.trim().toLowerCase().replace(/\s+/g, '') === String(b).toLowerCase().replace(/\s+/g, '')))(inp.value, f.answer);
        inp.classList.toggle('ok', ok); inp.classList.toggle('ng', !ok); if (!ok) all = false;
      });
      if (!checked) { s.n++; if (all) s.ok++; save(); checked = true; }
      document.getElementById('dfb').innerHTML = `<div class="fb ${all ? 'ok' : 'ng'}">${all ? '正解です。' : '誤りがあります。'}</div><div class="explain"><b>正答:</b> ${q.fields.map(f => `${f.label} = <code>${esc(f.answer)}</code>`).join('　')}<br>${q.explain || ''}</div>${q.alt ? `<div class="explain alt">${q.alt}</div>` : ''}`;
    };
    document.getElementById('chk').onclick = check;
    document.getElementById('nxt').onclick = () => renderDrill(id);
    $app.querySelectorAll('[data-k]').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { checked ? renderDrill(id) : check(); } }));
  }

  // ---------- Skill map ----------
  // スキル × Lv。課題は測るスキルを 1 つ持つ（lab.skill）。Lv n に到達 = Lv1〜n の課題をすべて完了。
  // スキルごとも同じ考え方で、そのスキルを測る課題だけで見る。
  // スキル詳細: Lv ごとに、そのスキルを測る課題を 1 行ずつ並べる（種別は行頭の小さい字）。
  function lvGrid(skId, labs) {
    const T = (NW.learnTab || {})[skId] || {};
    const item = l => { const dn = P.labs[l.id]?.done; return `<li class="${dn ? 'done' : ''}"><span class="tmark">${esc(NW.types[l.type].label)}</span><a href="#/lab/${l.id}">${esc(l.title)}</a><span class="small">${l.time ? esc(l.time) : ''}</span>${dn ? '<span class="donemark">✓ 完了</span>' : ''}</li>`; };
    const rows = NW.lvList.map(n => { const xs = labs.filter(l => l.lv === n); return `<div class="sl-row${P.skillLv === n ? ' cur' : ''}"><div class="sl-lv">${esc(NW.lvName(n))}</div>${xs.length ? `<ul>${xs.map(item).join('')}</ul>` : '<div class="small sl-none">課題なし</div>'}</div>`; }).join('');
    const tabs = LEARN_TABS.filter(([k]) => LEARN_TYPES[k] && T[k]).map(([k, name]) => `<a href="#/learn/${skId}/${k}">${esc(name)}</a>`);
    return `<div class="sl">${rows}</div>${tabs.length ? `<div class="small sl-tabs">教材の種別ごとのタブ: ${tabs.join('・')}</div>` : ''}`;
  }
  // 到達した Lv: Lv1 から順に、その Lv までの課題をすべて完了した一番上の Lv（0 = 未到達）
  function reached(labs) {
    let lv = 0;
    for (const n of NW.lvList) { const xs = labs.filter(l => l.lv <= n); if (!xs.length || xs.some(l => !P.labs[l.id]?.done)) break; if (xs.some(l => l.lv === n)) lv = n; }
    return lv;
  }
  function lvProgress() {
    return NW.lvList.map(n => { const labs = NW.labs.filter(l => l.lv === n); return { n, done: labs.filter(l => P.labs[l.id]?.done).length, total: labs.length }; });
  }
  function skillAt(sk, lv) {
    const all = NW.labs.filter(l => l.skill === sk.id);
    const labs = all.filter(l => l.lv === lv);
    const drills = NW.drills.filter(d => (NW.drillSkills[d.id] || []).includes(sk.id));
    const done = labs.filter(l => P.labs[l.id]?.done).length;
    let st = !labs.length ? 'na' : done === labs.length ? 'done' : 'todo';
    if (!all.length && drills.length) st = drills.every(d => (P.drills[d.id]?.ok || 0) >= 10) ? 'done' : 'todo';
    return { st, all, labs, drills, done, rest: labs.length - done };
  }
  function ring(done, total, size) {
    const r = size / 2 - 3, c = 2 * Math.PI * r, f = total ? done / total : 0;
    return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#e3e7ed" stroke-width="5"/>
      ${f > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${f >= 1 ? '#1a7f37' : '#2da44e'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}</svg>`;
  }
  function renderSkills(sel) {
    const lp = lvProgress(), rl = reached(NW.labs);
    const lv = NW.lvList.includes(P.skillLv) ? P.skillLv : (lp.find(x => x.done < x.total) || lp[0]).n;
    const all = NW.skillmap.flatMap(a => a.skills);
    const info = {};
    for (const sk of all) info[sk.id] = skillAt(sk, lv);
    const nx = NW.labs.find(l => l.lv === lv && !P.labs[l.id]?.done);
    const nSk = n => all.filter(sk => NW.labs.some(l => l.skill === sk.id && l.lv === n)).length;
    const LN = NW.lvName(lv);
    let html = `<h1>スキルマップ</h1><p class="small old-note">旧版の表示です。推奨の道順は <a href="#/tree">スキルツリー</a> にまとめ直しました。</p>
      <p class="lead">${NW.skillmap.length} 分野・${all.length} 項目のスキルを、Lv ごとに見ます。課題はそれぞれ「測るスキル」を 1 つ持ち、その Lv でスキルを測る課題を全部終えると「習得」になります。</p>
      <div class="lv-reach">${lp.map(x => `<button class="lv-card ${x.n === lv ? 'on' : ''} ${x.done === x.total ? 'full' : ''}" data-lv="${x.n}">
          <div class="lv-name">${esc(NW.lvName(x.n))}${rl >= x.n ? '<span class="now">到達</span>' : ''}</div>
          <div class="lv-num"><b>${x.done}</b> / ${x.total} 課題・スキル ${nSk(x.n)} 項目</div>
          <span class="bar" style="width:100%"><i style="width:${x.total ? x.done / x.total * 100 : 0}%"></i></span></button>`).join('')}</div>
      <p class="small">${esc(LN)}: ${esc(NW.lvDef(lv).persona)}</p>
      ${nx ? `<a class="card next-lab" href="#/lab/${nx.id}"><div class="ht-label">次の 1 課題（${esc(LN)}）</div>
        <div class="ht-title">${esc(nx.title)}</div>
        <div class="small">${lvBadge(nx)} ${labType(nx)}${nx.time ? '・' + esc(nx.time) : ''}　測るスキル: ${esc(NW.skillIndex[nx.skill].name)}</div></a>`
        : `<div class="card next-lab"><div class="ht-title">${esc(LN)}の課題はすべて完了しました</div></div>`}
      <div id="skillDetail"></div>
      <div class="skill-grid">`;
    for (const a of NW.skillmap) {
      const xs = a.skills.map(sk => info[sk.id]).filter(i => i.st !== 'na');
      const ad = xs.filter(i => i.st === 'done').length;
      html += `<div class="card skill-area"><div class="skill-area-head">${ring(ad, xs.length, 34)}<div><b>${esc(a.name)}</b>
        <div class="small">${xs.length ? `${ad} / ${xs.length} 習得` : `${esc(LN)}の課題なし`}</div></div></div>
        <div class="skill-list">${a.skills.map(sk => {
          const i = info[sk.id];
          const pct = i.labs.length ? i.done / i.labs.length * 100 : 0;
          const others = NW.lvList.filter(n => n !== lv && i.all.some(l => l.lv === n)).map(n => NW.lvName(n));
          const right = i.st === 'na' ? (others.length ? others.join('・') : i.drills.length ? 'ドリル' : '準備中') : i.st === 'done' ? '習得' : i.labs.length ? `${i.done}/${i.labs.length}` : 'ドリル';
          return `<button class="sk ${i.st}${i.st === 'todo' && i.rest === 1 && i.done > 0 ? ' near' : ''}${sel === sk.id ? ' sel' : ''}" data-s="${sk.id}" title="${esc(sk.desc)}" style="--p:${pct}%">
            <span class="sk-name">${i.st === 'done' ? '<span class="tick">✓</span>' : ''}${esc(sk.name)}</span><span class="sk-n">${right}</span></button>`;
        }).join('')}</div></div>`;
    }
    html += `</div>`;
    $app.innerHTML = html;
    $app.querySelectorAll('.sk').forEach(b => b.onclick = () => { location.hash = '#/skills/' + b.dataset.s; });
    $app.querySelectorAll('.lv-card').forEach(b => b.onclick = () => { P.skillLv = +b.dataset.lv; save(); renderSkills(sel); });
    if (sel && NW.skillIndex[sel]) {
      const sk = NW.skillIndex[sel], labs = NW.labs.filter(l => l.skill === sk.id);
      const rel = NW.labs.filter(l => l.skill !== sk.id && (l.skillIds || []).includes(sk.id));
      const drills = NW.drills.filter(d => (NW.drillSkills[d.id] || []).includes(sk.id));
      const box = document.getElementById('skillDetail');
      box.innerHTML = `<div class="card skill-detail"><div class="row" style="margin:0"><b>${esc(sk.area.name)} › ${esc(sk.name)}</b><span class="small">${labs.filter(l => P.labs[l.id]?.done).length} / ${labs.length} 課題完了</span><span style="margin-left:auto"></span>${learnLink(sk.id, '教材を読む')}<a href="#/skills">閉じる</a></div>
        <p class="small" style="margin:4px 0 8px">${esc(sk.desc)}</p>
        ${lvGrid(sk.id, labs)}
        ${rel.length ? `<details class="small" style="margin-top:8px"><summary>このスキルも関係する課題（${rel.length}）</summary>${rel.map(l => `<a href="#/lab/${l.id}">${esc(NW.labTag(l))}: ${esc(l.title)}</a>`).join('<br>')}</details>` : ''}
        ${drills.length ? `<div class="small" style="margin-top:8px">関連ドリル: ${drills.map(d => `<a href="#/drill/${d.id}">${esc(d.name)}</a>（正答 ${P.drills[d.id]?.ok || 0}/${P.drills[d.id]?.n || 0}）`).join('　')}</div>` : ''}
        ${!labs.length && !drills.length ? '<p class="small">このスキルを測る課題はまだありません（今後の追加候補）。</p>' : ''}</div>`;
      box.scrollIntoView({ block: 'nearest' });
    }
  }

  // ---------- トップページ ----------
  // 初めて来た人が「何をするサイトか」を 1 画面で分かるように、実際の課題の CLI をその場で触れるようにする
  const DEMO_LAB = 'l2-access-vlan';
  function renderTop() {
    const total = NW.labs.length, done = NW.labs.filter(l => P.labs[l.id]?.done).length;
    const nx = nextLab(), demo = NW.labs.find(l => l.id === DEMO_LAB) || NW.labs[0];
    const skills = learnSkills();
    // Lv × 種別の課題数
    const cnt = (n, k) => NW.labs.filter(l => l.lv === n && l.type === k).length;
    const learnFig = (() => { const L = NW.learn && NW.learn['l2-vlan']; const f = L && L.secs.find(x => x.fig); return f ? f.fig : ''; })();
    // スキルツリーの縮小図: スキルツリー画面と同じ図の上の部分（START・幹・Lv1 の段と枝）を切り出す
    const treeFig = (() => { if (!NW.skilltree || !NW.treeLayout) return ''; try {
      const G = NW.treeLayout(NW.skilltree, 600), S = treeState(G, false); S.next = null;
      for (const j of G.jobs) { if (S.jst(j) !== 'cur') continue; S.next = j.nodes.filter(v => S.st(v) === 'open').sort((a, b) => a.y - b.y || a.x - b.x)[0] || null; break; }
      // Lv1 の最初の 3 段（とその枝のノード）までを見せる
      const j3 = G.jobs.filter(j => j.lv === G.jobs[0].lv).slice(0, 3), yCut = Math.round(Math.max(...j3.flatMap(j => j.nodes.filter(v => !v.group).map(v => v.y + v.h)), ...j3.map(j => j.y + 12)) + 8);
      return treeSvg(G, S).replace(/ tabindex="0" role="button"/g, '').replace(/viewBox="0 0 ([\d.]+) [\d.]+" width="[\d.]+" height="[\d.]+"/, (m, w) => `viewBox="0 0 ${w} ${yCut}" preserveAspectRatio="xMinYMin meet"`);
    } catch (e) { return ''; } })();
    const topo = (window.NW_TOPOLOGIES || {})[demo.id];
    const cont = nx && done ? `<a class="tp-cont" href="#/lab/${nx.id}"><span class="tp-cont-l">続きから</span><b>${esc(nx.title)}</b><span class="small">${esc(NW.labTag(nx))}・完了 ${done} / ${total}</span><span class="tp-arrow">→</span></a>` : '';
    $app.innerHTML = `<div class="tp">
      ${cont}
      <section class="tp-first">
        <h1>ネットワーク実務ハンズオン</h1>
        <p>ネットワークの現場で起きる場面を ${total} の課題にして、ブラウザの中の IOS 風 CLI で練習します。インストールは要らず、進み具合はこのブラウザに残ります。下は最初の課題です。そのまま機器に入って調べられます。</p>
        <h2 class="tp-lab-h">最初の課題: ${esc(demo.title)} <span class="small">${esc(NW.labTag(demo))}</span></h2>
        <div class="tp-lab">
          <div class="tp-lab-l">
            <div class="tp-ticket">
              <div class="tp-ticket-h"><span>問い合わせ</span><span class="mono">月曜 09:05 ・ 総務</span></div>
              <div class="tp-ticket-t">今日入社した社員の PC だけネットワークにつながらない</div>
              <div class="small">3F-12 席。パッチパネルは ACCESS-SW03 の <code>Gi0/12</code>。同じフロアの営業部（VLAN 20）は問題なし。</div>
            </div>
            ${topo ? `<div class="tp-topo">${topo.views[0].svg}</div>` : ''}
          </div>
          <div class="tp-lab-r">
            <div class="term tp-term">
              <div class="term-tabs" id="tpTabs"></div>
              <div class="term-body" id="tpBody"></div>
              <div class="tp-chips" id="tpChips"></div>
            </div>
            <p class="small tp-demo-foot">下のコマンドを押すか、入力して Enter で実行できます。<code>conf t</code> で設定も入ります。原因の回答・修正の判定・解説は課題ページにあります。</p>
            <div class="tp-cta"><a class="tp-btn primary" href="#/lab/${demo.id}">課題ページで解く</a><a class="tp-btn" href="#/roadmap">課題の一覧</a></div>
          </div>
        </div>
      </section>

      <section class="tp-sec">
        <h2>Lv と種別</h2>
        <p class="small">課題は Lv（Lv1〜Lv3）と、種別（作業・トラブルシュート・設計・試験）を持ちます。Lv はスキルツリーの人材像の段で、1 は手順や指示どおりにできる、2 は一人で任せられる、3 は他人の作業をレビューし難しい案件を引き受けられる、の目安です。数字を押すと、その組み合わせで絞り込んだ一覧を開きます。</p>
        <div class="tp-matrix-wrap"><table class="tp-matrix tp-role">
          <thead><tr><th></th>${NW.typeOrder.map(k => `<th title="${esc(NW.types[k].desc)}">${esc(NW.types[k].label)}</th>`).join('')}</tr></thead>
          <tbody>${NW.lvList.map(n => `<tr><th><b>${esc(NW.lvName(n))}</b><div class="small">${esc(NW.lvDef(n).persona)}</div></th>
            ${NW.typeOrder.map(k => { const c = cnt(n, k); return `<td><div class="tp-rc">${c ? `<button class="tp-cell" data-n="${n}" data-k="${k}">${c}</button>` : '<span class="tp-zero">–</span>'}</div></td>`; }).join('')}</tr>`).join('')}</tbody>
        </table></div>
      </section>

      <section class="tp-sec">
        <h2>課題のほかに</h2>
        <div class="tp-tools">
          <a class="tp-tool" href="#/learn"><div class="tp-thumb">${learnFig}</div><h3>教材</h3><p>${skills.length} スキルそれぞれを図で説明しています。課題で 2 回間違えると、答えの前に該当する教材へ案内します。</p></a>
          <a class="tp-tool" href="#/parts"><div class="tp-thumb tp-photo"><img src="img/parts/sfp-front.jpg" alt="SFP モジュール" loading="lazy"></div><h3>部品の図解</h3><p>SFP、光コネクタ、LAN ケーブル、ポートのランプ。触ったことのない部品の見た目と見分け方を、写真と図で示します。</p></a>
          <a class="tp-tool" href="#/drills"><div class="tp-thumb tp-drill"><div class="mono">10.20.37.130 /26</div><div class="small">ネットワークアドレスは？</div><div class="mono tp-drill-a">10.20.37.128</div></div><h3>計算ドリル</h3><p>サブネット、ワイルドカード、経路集約、ACL の評価、光の損失。毎回数値が変わり、解答には計算の手順が付きます。</p></a>
          <a class="tp-tool" href="#/tree"><div class="tp-thumb tp-tree">${treeFig}</div><h3>スキルツリー</h3><p>推奨の学ぶ順を Lv1 から Lv3 まで 1 本の幹にし、段のスキルを終えると次の段が開きます。各 Lv の人材像と、任される仕事も載せています。</p></a>
        </div>
      </section>

      <footer class="tp-foot small">本人の学習用に作っている静的サイトです。進み具合はこのブラウザの localStorage に保存され、ほかの端末とは共有されません。
        ソースは <a href="https://github.com/thinas1115/nw-hands-on-lab">GitHub</a>。</footer>
    </div>`;
    $app.querySelectorAll('.tp-cell').forEach(b => b.onclick = () => {
      P.filter = { lv: [+b.dataset.n], type: [b.dataset.k], st: [] }; save(); location.hash = '#/roadmap';
    });
    setupDemoTerm(demo);
  }
  // トップのお試しターミナル。課題の進捗には記録しない
  function setupDemoTerm(lab) {
    if (!lab.cli) return;
    const sim = new CLI.Sim(lab.cli, { change: () => draw() });
    const names = Object.keys(lab.cli.devices);
    let active = names[0];
    const tabs = document.getElementById('tpTabs'), body = document.getElementById('tpBody'), chips = document.getElementById('tpChips');
    tabs.innerHTML = names.map(n => `<button data-d="${n}">${esc(lab.cli.devices[n].label || n)}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b => b.onclick = () => { active = b.dataset.d; draw(); });
    body.addEventListener('click', () => { if (!window.getSelection().toString()) body.querySelector('input')?.focus({ preventScroll: true }); });
    function run(v) { sim.exec(active, v); }
    function draw() {
      if (!document.body.contains(body)) return;
      const D = sim.dev[active];
      tabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.d === active));
      body.innerHTML = D.buf.map(x => `<div class="${x.cls}">${esc(x.text)}</div>`).join('') +
        `<div class="term-line"><span class="pr">${esc(sim.prompt(active))}</span><input spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="コマンド入力"></div>`;
      const inp = body.querySelector('input'); let hi = D.hist.length;
      if (D.pending) { inp.value = D.pending; D.pending = ''; }
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { const v = inp.value; inp.value = ''; run(v); body.querySelector('input')?.focus({ preventScroll: true }); }
        else if (e.key === 'ArrowUp') { if (hi > 0) { hi--; inp.value = D.hist[hi]; } e.preventDefault(); }
        else if (e.key === 'ArrowDown') { if (hi < D.hist.length - 1) { hi++; inp.value = D.hist[hi]; } else { hi = D.hist.length; inp.value = ''; } e.preventDefault(); }
        else if (e.key === 'Tab') { e.preventDefault(); const c = sim.complete(active, inp.value); if (c) inp.value = c; }
      });
      body.scrollTop = body.scrollHeight;
      const d = lab.cli.devices[active];
      const list = (d.suggest || Object.keys(d.outputs || {})).slice(0, 4);
      chips.innerHTML = list.map(c => `<button class="mono">${esc(c)}</button>`).join('');
      chips.querySelectorAll('button').forEach(b => b.onclick = () => run(b.textContent));
    }
    draw();
  }

  // ---------- スキルツリー ----------
  // データは js/skilltree.js、配置は js/treelayout.js。幹＝推奨の学ぶ順（Lv1 → Lv3 の学ぶ段）、枝＝段で学ぶスキル、◆＝その段まで終えると任される仕事。
  // 開放: 幹の最初の段は最初から開いている。段のスキル（課題のあるもの）をすべて終えると、次の段が開く。
  //       サブのノードは、元になるメインのノードを終えると開く。開いていないノードは名前を伏せる（「先も表示」で出す）。
  // ノードの状態: done 完了 / open 進める / locked 前提のスキルがまだ / empty 課題なし / gap スキル表になし / hidden 未開放。
  // 前提スキルのうち、課題で測れないもの（その Lv までのメインに課題のあるノードがないもの）は、そろっている扱いにする。
  function treeState(G, showAll) {
    const T = NW.skilltree, labDone = id => !!P.labs[id]?.done;
    const measurable = (q, lv) => G.main.some(v => v.n.skill === q && v.n.lab && v.lv <= lv);
    const all = G.main.concat(G.sub);
    const got = new Set(NW.labs.filter(l => labDone(l.id)).map(l => l.skill).concat(all.filter(v => v.n.lab && labDone(v.n.lab)).map(v => v.n.skill)));
    const need = (n, lv) => (T.pre[n.skill] || []).filter(q => measurable(q, lv) && !got.has(q));
    const base = (n, lv) => n.gap ? 'gap' : !n.lab ? 'empty' : labDone(n.lab) ? 'done' : need(n, lv).length ? 'locked' : 'open';
    const jobDone = j => j.nodes.every(v => !v.n.lab || labDone(v.n.lab));
    const hasLab = j => j.nodes.some(v => v.n.lab);
    // 開いた段: 幹の順に、前の段を終えたもの。順番を飛ばして課題を終えた段も開いた扱いにする（完了したノードが未開放の段に出ないように）
    const open = new Set(); G.jobs.every(j => { open.add(j); return jobDone(j); });
    G.jobs.forEach(j => { if (j.nodes.some(v => v.n.lab && labDone(v.n.lab))) open.add(j); });
    const st = v => { const s = base(v.n, v.lv); if (s === 'done' || showAll) return s;
      if (v.group) return v.root && base(v.root.n, v.root.lv) === 'done' ? s : 'hidden';
      return open.has(v.job) ? s : 'hidden'; };
    // 課題のない段は、終えた扱いで次へ進めるが、完了（緑）では示さない
    const jst = j => !open.has(j) ? 'hidden' : !hasLab(j) ? 'pass' : jobDone(j) ? 'done' : 'cur';
    const prevJob = j => G.jobs[G.jobs.indexOf(j) - 1];
    const sOpen = j => open.has(j);
    return { st, need, jst, jobDone, prevJob, showAll, sOpen };
  }
  function treeSvg(G, S) {
    const cx = v => v.x + v.w / 2;
    // 同じスキルをサブで別の段として置くときは、ノードの short（例: L2 セキュリティ → Port Security）を名前に使う
    const label = v => v.n.short || NW.skilltree.short[v.n.skill] || NW.skillIndex[v.n.skill].name;
    const orth = (x1, y1, x2, y2, ym) => { if (Math.abs(x1 - x2) < 1) return `M${x1},${y1} V${y2}`; const r = Math.min(6, Math.abs(x2 - x1) / 2), sx = x2 > x1 ? 1 : -1;
      return `M${x1},${y1} V${ym - r} Q${x1},${ym} ${x1 + sx * r},${ym} H${x2 - sx * r} Q${x2},${ym} ${x2},${ym + r} V${y2}`; };
    // 名前は字形を縮めない。1 行に入らないときは「・」や空白の位置で 2 行に分ける
    const em = str => [...str].reduce((a, c) => a + (c.charCodeAt(0) < 0x2000 ? 0.6 : 1), 0);
    // 2 行に分ける位置: 両方の行が入るものを優先し、その中で「・」・空白・「と」の後、次に 2 行の長さが近いもの
    const lines = (str, px, max) => { if (em(str) * px <= max) return [str];
      const cs = [...str]; let best = null;
      for (let k = 1; k < cs.length; k++) { const a = cs.slice(0, k).join('').trim(), b = cs.slice(k).join('').trim(); if (!a || !b) continue;
        const m = Math.max(em(a), em(b)), fit = m * px <= max, pun = /[・ /と]/.test(cs[k - 1]) || cs[k] === ' ', asc = /[A-Za-z0-9]/.test(cs[k - 1]) && /[A-Za-z0-9]/.test(cs[k]);
        const score = (fit ? 0 : 1000) + (asc ? 100 : 0) + (pun ? 0 : 10) + m;
        if (!best || score < best.score) best = { a, b, score }; }
      return [best.a, best.b]; };
    const label2 = (v, t, cls, px, ck) => { const max = v.w - 14, one = ck + t, p2 = px - 1.5;
      const tx = (str, y, f) => `<text x="${cx(v)}" y="${y}" class="${cls}"${f !== px ? ` style="font-size:${f}px"` : ''}>${esc(str)}</text>`;
      if (em(one) * px <= max) return tx(one, v.y + v.h / 2 + px * 0.36, px);
      if (em(one) * p2 <= max) return tx(one, v.y + v.h / 2 + p2 * 0.36, p2);
      const ls = lines(t, p2, max - (ck ? p2 : 0));
      if (ls.length === 1) return tx(one, v.y + v.h / 2 + p2 * 0.36, p2);
      return tx(ck + ls[0], v.y + v.h / 2 - p2 * 0.2, p2) + tx(ls[1] || '', v.y + v.h / 2 + p2 * 0.95, p2); };
    const node = v => { const s = S.st(v), nx = S.next && S.next === v, sub = !!v.group, hid = s === 'hidden' && (!sub || !S.sOpen(v.root.job)), t = hid ? '' : label(v), ck = s === 'done' ? '✓ ' : '';
      return `<g class="st-v ${s}${nx ? ' next' : ''}${sub ? ' subv' : ''}" data-id="${v.id}" tabindex="0" role="button" aria-label="${hid ? '未開放' : esc(label(v))}"><rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" rx="${sub ? v.h / 2 : 5}"/>${t ? label2(v, t, 'st-l', sub ? 11 : 12.5, ck) : ''}</g>`; };
    const TX = G.TX, BX = G.LW - 10;
    let o = `<svg class="st-svg" viewBox="0 0 ${G.width} ${G.height}" width="${G.width}" height="${G.height}" role="img" aria-label="スキルツリー">`;
    G.bands.forEach((b, i) => { o += i % 2 ? `<rect x="${b.x}" y="0" width="${b.w}" height="${G.height}" class="st-band"/>` : ''; });
    // 幹: 開いた所までは濃く、先は薄く
    const pts = [G.start.y + G.start.h];
    const reach = G.jobs.filter(j => S.jst(j) !== 'hidden'), last = reach[reach.length - 1];
    o += `<line x1="${TX}" x2="${TX}" y1="${pts[0]}" y2="${G.jobs[G.jobs.length - 1].y}" class="st-trunk"/>`;
    if (last) o += `<line x1="${TX}" x2="${TX}" y1="${pts[0]}" y2="${last.y}" class="st-trunk on"/>`;
    G.regions.forEach(r => { const done = G.jobs.filter(j => j.lv === r.L.lv).every(j => S.jst(j) === 'done' || S.jst(j) === 'pass');
      o += `<line x1="${TX + 24}" x2="${G.width}" y1="${r.y0 + 4}" y2="${r.y0 + 4}" class="st-lvline"/><rect x="${TX - 20}" y="${r.y0 + 12}" width="40" height="22" rx="11" class="st-lvp${done ? ' done' : ''}"/><text x="${TX}" y="${r.y0 + 27}" class="st-lvt">Lv${r.L.lv}</text>` + G.bands.map(b => { const ls = lines(b.name, 11.5, b.w - 8); return ls.length === 1 ? `<text x="${b.x + b.w / 2}" y="${r.y0 + 27}" class="st-bandh">${esc(b.name)}</text>` : `<text x="${b.x + b.w / 2}" y="${r.y0 + 20}" class="st-bandh">${esc(ls[0])}</text><text x="${b.x + b.w / 2}" y="${r.y0 + 34}" class="st-bandh">${esc(ls[1])}</text>`; }).join(''); });
    // 枝: 仕事の節から右へ。行が複数あるときは、節の右で縦に分けてから各行へ
    G.jobs.forEach(j => { const s = S.jst(j), cls = `st-br ${s}`;
      const maxX = r => Math.max(...j.nodes.filter(v => v.row === r).map(v => v.x + v.w / 2), BX);
      if (j.rows > 1) o += `<line x1="${BX}" x2="${BX}" y1="${j.rowY[0]}" y2="${j.rowY[j.rows - 1]}" class="${cls}"/>`;
      j.rowY.forEach((yy, r) => o += `<line x1="${BX}" x2="${maxX(r)}" y1="${yy}" y2="${yy}" class="${cls}"/>`); });
    // 元とサブの間に別のノードがあるときは、元の列の左のすき間を通して下ろす
    const subPath = (p, v) => {
      if (Math.abs(p.y - v.y) < 1) return `M${p.x + p.w},${p.y + p.h / 2} H${v.x}`;
      // 元の真下にほかのノードがあるときは、元のすぐ下の行間で横に出て、子の列の左のすき間を下り、子の左から入る（ノードの上を通さない）
      const all = G.main.concat(G.sub), cross = (x, y1, y2) => all.some(m => m !== p && m !== v && m.x < x && m.x + m.w > x && m.y < y2 && m.y + m.h > y1);
      if (!cross(cx(p), p.y + p.h, v.y) && !cross(cx(v), p.y + p.h, v.y)) return orth(cx(p), p.y + p.h, cx(v), v.y, v.y - 6);
      const gx = v.x - (p.w - v.w) / 2 - G.GX / 2, ym = p.y + p.h + 5, yc = v.y + v.h / 2;
      return `M${cx(p)},${p.y + p.h} V${ym} H${gx} V${yc} H${v.x}`;
    };
    // サブの枝: 開く前も、どのメインのノードから分かれるかは薄い破線で見せる
    G.sub.forEach(v => { if (!v.parents[0]) return; const p = v.parents[0], s = S.st(v);
      o += `<path class="st-e sub${s === 'done' ? ' ok' : s === 'hidden' ? ' dim' : ''}" data-a="${p.id}" data-b="${v.id}" d="${subPath(p, v)}"/>`; });
    o += `<rect x="${G.start.x}" y="${G.start.y}" width="${G.start.w}" height="${G.start.h}" rx="12" class="st-start"/><text x="${G.start.x + G.start.w / 2}" y="${G.start.y + 16}" class="st-startt" text-anchor="middle">START</text>`;
    // 学ぶ段の節（幹の上の丸）と名前、任される仕事の目印（◆）
    G.jobs.forEach(j => { const s = S.jst(j);
      o += `<g class="st-job ${s}" data-job="${j.id}" tabindex="0" role="button" aria-label="${esc(j.short)}"><circle cx="${TX}" cy="${j.y}" r="${s === 'cur' ? 8 : 6.5}"/>${s === 'done' ? `<path d="M${TX - 3.5},${j.y} l2.5,2.6 l4.6,-5" class="st-jck"/>` : ''}<rect x="${TX + 12}" y="${j.y - 11}" width="${Math.max(BX - TX - 18, 160)}" height="22" class="st-jhit"/><text x="${TX + 16}" y="${j.y + 4.5}" class="st-jt"><tspan class="st-jno">${esc(j.no)}</tspan> ${esc(j.short)}</text></g>`;
      j.marks.forEach((m, i) => { const my = j.markY[i], ok = s === 'done' || s === 'pass';
        o += `<g class="st-mark${ok ? ' done' : s === 'hidden' ? ' hidden' : ''}"><path d="M${TX},${my - 6} l6,6 l-6,6 l-6,-6 z"/><text x="${TX + 16}" y="${my + 4}">${esc(m.short)}</text></g>`; }); });
    G.main.concat(G.sub).forEach(v => o += node(v));
    return o + '</svg>';
  }
  function treeDetail(v, S) {
    const s = S.st(v), n = v.n, isNext = S.next === v;
    if (s === 'hidden') {
      const why = v.group ? `「${esc(NW.skilltree.short[v.root.n.skill] || v.root.k)}」（Lv${v.root.lv}）を終えると開きます。` : `幹の前の段「${esc(S.prevJob(v.job).no)} ${esc(S.prevJob(v.job).short)}」のスキルをすべて終えると開きます。`;
      return `<button class="st-x" aria-label="閉じる">×</button><span class="st-badge hidden">未開放</span><div class="small st-where">${why}</div>`;
    }
    const name = n.gap ? n.gap : NW.skillIndex[n.skill].name;
    const where = v.group ? `サブツリー「${esc(v.group.name)}」（Lv${v.lv}）${v.root ? `・${esc(NW.skilltree.short[v.root.n.skill] || v.root.k)}（Lv${v.root.lv}）から分かれる` : ''}` : `Lv${v.lv}・${esc(v.job.no)} ${esc(v.job.name)}`;
    const stTxt = isNext ? '次の 1 歩' : { done: '完了', open: '進める', locked: '前提がまだ', empty: '空・課題なし', gap: '空・スキル表になし' }[s];
    const l = n.lab && NW.labs.find(x => x.id === n.lab);
    const need = s === 'locked' ? `<div class="small">先に終える前提: ${S.need(n, v.lv).map(q => esc(NW.skillIndex[q].name)).join('、')}</div>` : '';
    const body = n.gap ? `<div class="small">スキル表にまだないスキルです。根拠: ${esc(n.ref)}</div>` : !l ? `<div class="small">このスキルを測る課題がまだありません。</div>` :
      `<a class="st-go" href="#/lab/${l.id}"><span class="small">${n.rel ? '関連スキルとして扱う課題で代用' : '代表の課題'}・${esc(NW.labTag(l))}</span><b>${esc(l.title)}</b><span class="st-next-go">課題を開く →</span></a>`;
    const learn = n.skill && hasLearn(n.skill) ? `<a class="small" href="#/learn/${n.skill}">教材を読む</a>` : '';
    return `<button class="st-x" aria-label="閉じる">×</button><span class="st-badge ${isNext ? 'nx' : s}">${stTxt}</span><h3>${esc(name)}${v.stages.length ? `<span class="st-stage">${esc(v.stages.join('・'))}</span>` : ''}</h3><div class="small st-where">${where}</div>${need}${body}${learn}`;
  }
  function jobDetail(j, S) {
    const s = S.jst(j), xs = j.nodes.filter(v => v.n.lab), d = xs.filter(v => S.st(v) === 'done').length;
    const msg = s === 'pass' ? 'この段のスキルにはまだ課題がありません。教材を読んで次の段へ進んでください。' : s === 'done' ? 'この段のスキルはすべて終えています。' : s === 'cur' ? `課題のあるスキル ${xs.length} 個のうち ${d} 個を終えています。すべて終えると、幹の次の段が開きます。` : `幹の前の段「${esc(S.prevJob(j).no)} ${esc(S.prevJob(j).short)}」のスキルをすべて終えると開きます。`;
    const mk = j.marks.length ? `<div class="small st-where">◆ この段まで終えると任される仕事: ${j.marks.map(m => esc(m.name)).join(' / ')}</div>` : '';
    return `<button class="st-x" aria-label="閉じる">×</button><span class="st-badge ${s === 'cur' ? 'open' : s}">${{ done: '完了', cur: '学んでいる段', hidden: '未開放', pass: '課題なし' }[s]}</span><h3>${esc(j.no)} ${esc(j.name)}</h3><div class="small st-where">Lv${j.lv} の学ぶ段</div><div class="small">${msg}</div>${mk}`;
  }
  function renderTree() {
    const T = NW.skilltree; let G = NW.treeLayout(T);
    let showAll = false, S;
    // 数えるのは課題（同じ課題が複数の段に出ても 1 本）
    const lvCnt = lv => { const xs = [...new Set(G.main.filter(v => v.lv === lv && v.n.lab).map(v => v.n.lab))]; return { d: xs.filter(id => P.labs[id]?.done).length, n: xs.length }; };
    const lvs = T.levels.map(L => Object.assign({ L }, lvCnt(L.lv)));
    const cur = lvs.find(x => x.d < x.n) || lvs[lvs.length - 1];
    const pct = x => x.n ? Math.round(100 * x.d / x.n) : 0;
    $app.innerHTML = `<h1>スキルツリー</h1>
      <p class="lead">左の太い線が推奨の学ぶ順（幹）です。段のスキルを終えると、次の段が開きます。◆ はその段まで終えると任される仕事です。破線でつながる角の丸い小さいノードはサブ（余力がある人向け）で、元のスキルを終えると開きます。</p>
      <ol class="st-track">${lvs.map(x => `<li class="${x.d === x.n ? 'full' : x === cur ? 'cur' : ''}"><span class="st-dot">Lv${x.L.lv}</span><span class="st-tn">${esc(x.L.persona)}</span><span class="st-bar"><i style="width:${pct(x)}%"></i></span><span class="small">${x.d === x.n ? '到達' : `課題 ${x.d} / ${x.n}`}</span></li>`).join('')}</ol>
      <details class="st-persona"><summary>各 Lv の人材像</summary><p class="small">${esc(T.env)}</p>
        <table class="st-ptab"><thead><tr><th>Lv</th><th>人材像</th><th>任される仕事</th><th>まだ任せないこと</th></tr></thead><tbody>${T.levels.map(L => `<tr><th>Lv${L.lv}</th><td>${esc(L.persona)}</td><td>${esc(L.jobs)}</td><td>${esc(L.out)}</td></tr>`).join('')}</tbody></table></details>
      <p class="st-nextbar" id="stNext" hidden></p>
      <div class="st-legend small"><span><i class="lg done"></i>完了</span><span><i class="lg next"></i>次の 1 歩</span><span><i class="lg open"></i>進める</span><span><i class="lg locked"></i>前提がまだ</span><span><i class="lg empty"></i>課題なし</span><span><i class="lg hidden"></i>未開放</span><span><i class="lg subv"></i>サブ</span><label class="st-all"><input type="checkbox" id="stAll"> 先も表示</label></div>
      <div class="st-scroll" id="stScroll"></div>
      <p class="small st-foot">旧版の表示: <a href="#/roadmap">ロードマップ</a>（全課題を Lv と種別で並べた一覧）・<a href="#/skills">スキルマップ</a>（分野ごとのスキルと Lv ごとの到達）</p>`;
    const box = document.getElementById('stScroll');
    let byId, byJob;
    let svg, pop;
    const clear = () => { svg.querySelectorAll('.sel,.pre').forEach(e => e.classList.remove('sel', 'pre')); svg.querySelectorAll('.st-e.path').forEach(e => e.classList.remove('path')); };
    const close = () => { pop.hidden = true; clear(); };
    // 吹き出しは押したノードの真下に出す（同じ行の隣のノードを隠さない）。
    // 図の下端を越える（一番下の行のノード）ときは、枠で切れないようにノードの真上に出す
    const place = (x, y, h) => {
      pop.style.left = Math.max(4, Math.min(x, G.width - 304)) + 'px';
      const ph = pop.offsetHeight, H = svg.getBoundingClientRect().height;
      pop.style.top = (y + h + 6 + ph > H && y - ph - 6 >= 0 ? y - ph - 6 : y + h + 6) + 'px';
    };
    const show = (html, x, y, w) => { pop.innerHTML = html; pop.hidden = false; pop.querySelector('.st-x').onclick = close; place(x, y, w); };
    const select = v => {
      clear(); show(treeDetail(v, S), v.x, v.y, v.h);
      svg.querySelector(`[data-id="${CSS.escape(v.id)}"]`).classList.add('sel');
      // 前提のノードを青枠で示す（サブは元までの破線も青に）
      if (S.st(v) !== 'hidden') (v.parents || []).forEach(p => { const e = svg.querySelector(`[data-id="${CSS.escape(p.id)}"]`); if (e) e.classList.add('pre'); });
      const walk = x => (x.parents || []).forEach(p => { const e = svg.querySelector(`.st-e[data-a="${CSS.escape(p.id)}"][data-b="${CSS.escape(x.id)}"]`); if (e) { e.classList.add('path'); walk(p); } }); walk(v);
    };
    // 図は枠の幅に合わせて組む（js/treelayout.js の fitMode）。幅が変わったら組み直す
    const draw = () => {
      G = NW.treeLayout(T, box.clientWidth); box.dataset.w = box.clientWidth;
      byId = {}; G.main.concat(G.sub).forEach(v => byId[v.id] = v);
      byJob = {}; G.jobs.forEach(j => byJob[j.id] = j);
      S = treeState(G, showAll);
      S.next = null;
      for (const j of G.jobs) { if (S.jst(j) !== 'cur') continue; S.next = j.nodes.filter(v => S.st(v) === 'open').sort((a, b) => a.y - b.y || a.x - b.x)[0] || null; break; }
      box.innerHTML = treeSvg(G, S) + '<div class="st-pop" id="stPop" hidden></div>';
      svg = box.querySelector('.st-svg'); pop = document.getElementById('stPop');
      const on = (g, f) => { g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; };
      svg.querySelectorAll('.st-v').forEach(g => on(g, () => select(byId[g.dataset.id])));
      svg.querySelectorAll('.st-job').forEach(g => on(g, () => { const j = byJob[g.dataset.job]; clear(); g.classList.add('sel'); show(jobDetail(j, S), G.TX + 12, j.y - 11, 22); }));
      const nb = document.getElementById('stNext'), nl = S.next && NW.labs.find(x => x.id === S.next.n.lab);
      nb.innerHTML = nl ? `<span class="st-badge nx">次の 1 歩</span><b>${esc(NW.skillIndex[S.next.n.skill].name)}</b><a href="#/lab/${nl.id}">${esc(nl.title)} →</a>` : '';
      nb.hidden = !nl;
    };
    let rt; const onResize = () => { if (!document.body.contains(box)) return window.removeEventListener('resize', onResize); clearTimeout(rt); rt = setTimeout(() => { if (+box.dataset.w !== box.clientWidth) draw(); }, 150); };
    window.addEventListener('resize', onResize);
    document.getElementById('stAll').onchange = e => { showAll = e.target.checked; draw(); };
    document.addEventListener('keydown', function esc_(e) { if (!document.getElementById('stPop')) return document.removeEventListener('keydown', esc_); if (e.key === 'Escape') close(); });
    draw();
    window.scrollTo(0, 0);
  }

  // ---------- Router ----------
  function route() {
    const hsh = location.hash.replace(/^#/, '') || '/';
    const m = hsh.match(/^\/lab\/(.+)$/), dm = hsh.match(/^\/drill\/(.+)$/), sm = hsh.match(/^\/skills(?:\/(.+))?$/), lm = hsh.match(/^\/learn\/([^/]+)(?:\/(\w+))?$/);
    if (m) renderLab(m[1]);
    else if (sm) renderSkills(sm[1]);
    else if (dm) renderDrill(dm[1]);
    else if (hsh === '/drills') renderDrills();
    else if (/^\/guide(#|$)/.test(hsh)) renderGuide(hsh.split('#')[1]);
    else if (hsh === '/parts') renderParts();
    else if (lm) renderLearn(lm[1], lm[2]);
    else if (hsh === '/learn') renderLearnIndex();
    else if (hsh === '/roadmap') renderRoadmap();
    else if (hsh === '/tree') renderTree();
    else renderTop();
    updateMini();
  }
  window.addEventListener('hashchange', route);
  route();
})();
