// CLI シミュレータ。課題ごとに定義された「機器の状態」と「出力」を元に IOS 風に応答する。
(function () {
  const IFMAP = [
    [/^(tengigabitethernet|tengig|te)(\d)/, 'te$2'],
    [/^(gigabitethernet|gigabit|gig|gi|g)(\d)/, 'gi$2'],
    [/^(fastethernet|fast|fa|f)(\d)/, 'fa$2'],
    [/^(ethernet|eth|e)(\d)/, 'e$2'],
    [/^(port-channel|port|po)(\d)/, 'po$2'],
    [/^(loopback|loop|lo)(\d)/, 'lo$2'],
    [/^(tunnel|tu)(\d)/, 'tu$2'],
    [/^(serial|se|s)(\d)/, 'se$2'],
    [/^(vlan|vl)(\d)/, 'vlan$2'],
  ];
  // "interface Gi 0/1" -> "interface gi0/1" などの正規化
  function normIfToken(tok) {
    for (const [re, rep] of IFMAP) if (re.test(tok)) return tok.replace(re, rep);
    return tok;
  }
  const IFTYPE = /^(tengigabitethernet|gigabitethernet|fastethernet|ethernet|port-channel|loopback|tunnel|serial|gig|gi|fa|te|po|lo|eth|se|tu|g|f|e|vlan|vl)$/;
  function normalize(line) {
    const t = line.trim().replace(/\s+/g, ' ').toLowerCase().split(' ');
    const out = [];
    for (let i = 0; i < t.length; i++) {
      const prev = out[out.length - 1] || '';
      // "gi 0/1" のように名前と番号の間に空白がある場合は結合（vlan は interface 指定時のみ）
      if (IFTYPE.test(t[i]) && /^\d+(\/\d+)*$/.test(t[i + 1] || '') &&
          (!/^vl(an)?$/.test(t[i]) || /^int/.test(prev))) { out.push(t[i] + t[i + 1]); i++; continue; }
      out.push(t[i]);
    }
    return out.map(normIfToken).join(' ');
  }
  function canon(line) { return normalize(line); }

  const SUBMODES = [
    [/^int(e(r(f(a(c(e)?)?)?)?)?)? /, 'config-if'],
    [/^ro(u(t(e(r)?)?)?)? (ospf|bgp|eigrp|rip)/, 'config-router'],
    [/^ip acc\S* (ext\S*|sta\S*) /, 'config-ext-nacl'],
    [/^line? /, 'config-line'],
    [/^vlan \d+$/, 'config-vlan'],
    [/^track \d+ /, 'config-track'],
    [/^ip dhcp pool /, 'dhcp-config'],
    [/^route-map /, 'config-route-map'],
    [/^add\S* ipv4/, 'config-router-af'],
    [/^cr\S* isa\S* pol\S* \d+$/, 'config-isakmp'],
    [/^cr\S* map \S+ \d+/, 'config-crypto-map'],
    [/^cr\S* ipsec prof\S* /, 'ipsec-profile'],
    [/^radius server /, 'config-radius-server'],
    [/^policy-map /, 'config-pmap'],
    [/^class-map /, 'config-cmap'],
    [/^ipv6 dhcp pool /, 'config-dhcpv6'],
    [/^ip sla \d+$/, 'config-ip-sla'],
  ];

  function resolveOut(v, sim, dev) {
    if (v == null) return null;
    if (typeof v === 'function') return v(sim.applied, sim, dev);
    if (typeof v === 'string') return v;
    // {_: base, 'fixA': ..., 'fixA,fixB': ...} 適用済みの修正を最も多く含むキーを採用
    let best = null, bestN = -1;
    for (const k of Object.keys(v)) {
      const ids = k === '_' ? [] : k.split(',').map(x => x.trim());
      if (ids.every(id => sim.applied.has(id)) && ids.length > bestN) { best = v[k]; bestN = ids.length; }
    }
    return typeof best === 'function' ? best(sim.applied, sim, dev) : best;
  }

  class Sim {
    constructor(spec, hooks) {
      this.spec = spec;
      this.hooks = hooks || {};
      this.applied = new Set();
      this.dev = {};
      this.log = []; // {dev, line, mode, ctx, t}
      this.trapsHit = [];
      this.seq = 0;
      for (const [name, d] of Object.entries(spec.devices)) {
        this.dev[name] = { name, def: d, mode: d.type === 'pc' || d.type === 'linux' ? 'shell' : 'exec', ctx: [], config: [], buf: [], hist: [], saved: false, savedAt: -1 };
        const banner = d.banner || (d.type === 'pc' ? 'Microsoft Windows [Version 10.0.19045]\n' : d.type === 'linux' ? '' : '');
        if (banner) d && this.dev[name].buf.push({ cls: 'sys', text: banner });
      }
      this.keysCache = {};
      this.vars = spec.vars ? JSON.parse(JSON.stringify(spec.vars)) : {};
      this.fixAt = {};
    }
    prompt(name) {
      const D = this.dev[name], d = D.def;
      if (d.type === 'pc') return (d.prompt || 'C:\\Users\\user') + '>';
      if (d.type === 'linux') return (d.prompt || `user@${name}:~`) + '$ ';
      const host = (typeof d.hostname === 'function' ? d.hostname(this) : d.hostname) || name;
      if (D.mode === 'exec') return host + '#';
      return `${host}(${D.mode})#`;
    }
    keys(name) {
      if (!this.keysCache[name]) this.keysCache[name] = Object.keys(this.dev[name].def.outputs || {});
      return this.keysCache[name];
    }
    lookup(name, cmd) {
      const d = this.dev[name].def;
      const isPc = d.type === 'pc' || d.type === 'linux';
      const ut = (isPc ? cmd.trim().toLowerCase().replace(/\s+/g, ' ') : canon(cmd)).split(' ');
      const exact = [], partial = [];
      for (const k of this.keys(name)) {
        const kt = (isPc ? k.toLowerCase() : canon(k)).split(' ');
        if (kt.length !== ut.length) continue;
        if (kt.every((x, i) => x === ut[i])) { exact.push(k); continue; }
        if (!isPc && kt.every((x, i) => x.startsWith(ut[i]))) partial.push(k);
      }
      if (exact.length) return { key: exact[0] };
      if (partial.length === 1) return { key: partial[0] };
      if (partial.length > 1) return { ambiguous: true };
      return null;
    }
    complete(name, text) {
      const D = this.dev[name];
      if (D.def.type === 'pc' || D.def.type === 'linux') return null;
      const m = text.match(/^(.*?)(\S*)$/);
      const before = m[1], cur = m[2];
      const ut = canon(before).split(' ').filter(Boolean);
      const cands = new Set();
      for (const k of this.keys(name)) {
        const kt = canon(k).split(' ');
        if (kt.length <= ut.length) continue;
        if (!ut.every((x, i) => kt[i].startsWith(x))) continue;
        if (kt[ut.length].startsWith(cur.toLowerCase())) cands.add(kt[ut.length]);
      }
      if (cands.size === 1) return before + [...cands][0] + ' ';
      return null;
    }
    out(name, text, cls) { this.dev[name].buf.push({ cls: cls || '', text }); }
    exec(name, raw) {
      const D = this.dev[name];
      const line = raw.replace(/\s+$/, '');
      this.out(name, this.prompt(name) + line, 'in');
      if (line.trim()) D.hist.push(line);
      if (!line.trim()) return;
      this.seq++;
      if (D.def.type === 'pc' || D.def.type === 'linux') return this.runShell(name, line);
      return this.runIos(name, line);
    }
    record(name, line, mode, ctx) {
      this.log.push({ dev: name, line, mode, ctx, t: this.seq });
    }
    runShell(name, line) {
      const t = line.trim().toLowerCase().replace(/\s+/g, ' ');
      if (t === 'cls' || t === 'clear') { this.dev[name].buf = []; return; }
      if (t === 'help' || t === '?') return this.help(name);
      const d = this.dev[name].def;
      // 測定ツール（iperf3 / tgen）は課題の経路モデルから結果を計算する
      const tool = t.match(/^(iperf3|tgen)\b/);
      if (tool && (tool[1] === 'iperf3' ? d.iperf : d.tgen) && window.NW && NW.tools) {
        this.record(name, t, 'shell', '');
        const raw = line.trim().replace(/\s+/g, ' ');
        this.out(name, tool[1] === 'iperf3' ? NW.tools.iperf(this, name, raw) : NW.tools.tgen(this, name, raw));
        this.after(name); return;
      }
      const r = this.lookup(name, line);
      this.record(name, r && r.key ? r.key.toLowerCase() : t, 'shell', '');
      if (r && r.key) {
        const o = resolveOut(d.outputs[r.key], this, name);
        if (o != null && o !== '') this.out(name, o);
      } else if (d.fallback && d.fallback(this, t) != null) {
        const o = d.fallback(this, t); if (o) this.out(name, o);
      } else {
        this.out(name, `このラボでは "${line.trim()}" の出力は用意されていません。help で利用できるコマンドを表示します。`, 'err');
      }
      this.after(name);
    }
    help(name) {
      const d = this.dev[name].def;
      const list = [...this.keys(name), ...(d.iperf ? ['iperf3 -c <宛先> [-P n] [-t 秒] [-R] [-u -b レート] [-w 窓] [-M MSS]', 'iperf3 -s'] : []), ...(d.tgen ? ['tgen help（トラフィックジェネレータ）'] : [])];
      this.out(name, '利用できるコマンド（省略形・Tab 補完可。設定モードの投入は任意のコマンドを受け付けます）:\n  ' + list.join('\n  '), 'sys');
    }
    runIos(name, raw) {
      const D = this.dev[name];
      let line = raw.trim();
      let filt = null;
      const pi = line.indexOf(' | ');
      const full = this.lookup(name, line.replace(/^\s*do\s+/i, ''));
      if (pi >= 0 && !(full && full.key)) { filt = line.slice(pi + 3).trim(); line = line.slice(0, pi).trim(); }
      const c = canon(line);
      if (c === '?' || c === 'help' || c.endsWith(' ?')) return this.help(name);

      if (D.mode !== 'exec') {
        if (c === 'end' || c === '^z') { D.mode = 'exec'; D.ctx = []; this.after(name); return; }
        if (c === 'exit') { if (D.ctx.length) { D.ctx.pop(); D.mode = D.ctx.length ? D.ctx[D.ctx.length - 1].mode : 'config'; } else { D.mode = 'exec'; } this.after(name); return; }
        if (c.startsWith('do ')) return this.showCmd(name, line.replace(/^\s*do\s+/i, ''), filt);
        // サブモードへの遷移
        for (const [re, mode] of SUBMODES) {
          if (re.test(c) && mode) {
            // 同レベルのサブモード間移動（interface→interface など）
            const top = c;
            if (D.ctx.length && !/^add/.test(c)) D.ctx = [];
            D.ctx.push({ text: top, mode });
            D.mode = mode;
            this.record(name, top, 'config', '');
            this.afterConfig(name, top, '');
            this.after(name);
            return;
          }
        }
        const ctx = D.ctx.map(x => x.text).join(' / ');
        this.record(name, c, 'config', ctx);
        this.afterConfig(name, c, ctx);
        this.after(name);
        return;
      }
      // exec mode
      if (/^conf(i(g(u(r(e)?)?)?)?)?( t(e(r(m(i(n(a(l)?)?)?)?)?)?)?)?$/.test(c)) {
        D.mode = 'config'; D.ctx = [];
        this.out(name, 'Enter configuration commands, one per line.  End with CNTL/Z.');
        this.after(name); return;
      }
      if (/^(wr|wri|writ|write)( m(e(m(o(r(y)?)?)?)?)?)?$/.test(c) || /^copy run(ning-config)? start(up-config)?$/.test(c)) {
        if (c.startsWith('copy')) this.out(name, 'Destination filename [startup-config]? ');
        this.out(name, 'Building configuration...\n[OK]');
        D.saved = true; D.savedAt = this.seq;
        this.record(name, 'write memory', 'exec', '');
        this.after(name); return;
      }
      if (c === 'enable' || c === 'en' || c === 'terminal length 0' || c === 'term len 0') { this.after(name); return; }
      if (c === 'exit' || c === 'logout') { this.out(name, '（このシミュレータでは切断しません。上部タブで機器を切り替えてください）', 'sys'); return; }
      if (c === 'clear' || c === 'cls') { D.buf = []; return; }
      return this.showCmd(name, line, filt);
    }
    showCmd(name, line, filt) {
      const c = canon(line);
      const r = this.lookup(name, line);
      this.record(name, r && r.key ? canon(r.key) : c, 'exec', '');
      if (r && r.ambiguous) { this.out(name, `% Ambiguous command:  "${line}"`, 'err'); this.after(name); return; }
      if (r && r.key) {
        let o = resolveOut(this.dev[name].def.outputs[r.key], this, name);
        if (o != null) {
          if (filt) o = applyFilter(o, filt);
          this.out(name, o);
        }
      } else if (/^(sh|sho|show) run/.test(c) && this.dev[name].def.outputs['show running-config']) {
        // show run interface X / show run | section はフィルタで代替
        let o = resolveOut(this.dev[name].def.outputs['show running-config'], this, name);
        const m = c.match(/^sh\S* run\S* (interface \S+|router \S+.*)$/);
        if (m) o = sectionOf(o, m[1]);
        if (filt) o = applyFilter(o, filt);
        this.out(name, o);
      } else if (/^(sh|sho|show)\b/.test(c) || /^(ping|traceroute|tracert|debug|clear)\b/.test(c)) {
        this.out(name, `% このラボでは "${line.trim()}" の出力は用意されていません（help で一覧表示）`, 'err');
      } else {
        this.out(name, "% Invalid input detected at '^' marker.", 'err');
      }
      this.after(name);
    }
    afterConfig(name, line, ctx) {
      const full = (ctx ? ctx + ' / ' : '') + line;
      if (this.spec.onConfig) { const msg = this.spec.onConfig(this, name, full, line, ctx); if (msg) this.out(name, msg.text || msg, msg.cls || 'warn'); }
      for (const tr of this.spec.traps || []) {
        if (tr.device && tr.device !== name) continue;
        if (tr.match.test(full)) {
          this.out(name, '⚠ ' + tr.message, 'warn');
          if (!this.trapsHit.includes(tr.id)) this.trapsHit.push(tr.id);
          if (tr.applies) this.applied.add(tr.applies);
        }
      }
      this.checkFixes();
    }
    checkFixes() {
      for (const f of this.spec.fixes || []) {
        if (this.applied.has(f.id)) continue;
        let ok;
        if (f.test) ok = f.test(this);
        else {
          const lines = this.log.filter(l => (l.mode === 'config' || l.mode === 'shell') && (!f.device || l.dev === f.device)).map(l => (l.ctx ? l.ctx + ' / ' : '') + l.line);
          ok = (f.all || []).every(re => lines.some(l => re.test(l)));
          if (ok && f.any) ok = f.any.some(re => lines.some(l => re.test(l)));
        }
        if (ok) { this.applied.add(f.id); this.fixAt[f.id] = this.seq; }
      }
    }
    // fixIds がすべて適用されたあとに、verify パターンのコマンドが実行されたか
    verified(fixIds, verify) {
      if (!fixIds.every(id => this.applied.has(id))) return false;
      if (!verify) return true;
      const after = Math.max(...fixIds.map(id => (this.fixAt || {})[id] || 0));
      if (verify.when && !verify.when(this)) return false;
      return this.log.some(l => l.t > after && (!verify.device || l.dev === verify.device) && verify.cmd.test(l.line));
    }
    savedAfter(dev, fixIds) {
      const after = Math.max(...fixIds.map(id => (this.fixAt || {})[id] || 0));
      return this.dev[dev].savedAt > after;
    }
    after(name) { this.checkFixes(); if (this.hooks.change) this.hooks.change(name); }
  }
  function applyFilter(o, filt) {
    const m = filt.match(/^(i|in|inc|incl|inclu|includ|include|e|ex|exc|excl|exclu|exclud|exclude|b|be|beg|begi|begin|s|se|sec|sect|secti|sectio|section)\s+(.+)$/i);
    if (!m) return o;
    const kind = m[1][0].toLowerCase(); let pat;
    try { pat = new RegExp(m[2], 'i'); } catch (e) { pat = new RegExp(m[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
    const lines = o.split('\n');
    if (kind === 'i') return lines.filter(l => pat.test(l)).join('\n');
    if (kind === 'e') return lines.filter(l => !pat.test(l)).join('\n');
    if (kind === 'b') { const i = lines.findIndex(l => pat.test(l)); return i < 0 ? '' : lines.slice(i).join('\n'); }
    if (kind === 's') {
      const res = []; let inSec = false;
      for (const l of lines) {
        if (/^\S/.test(l)) inSec = pat.test(l);
        if (inSec) res.push(l);
      }
      return res.join('\n');
    }
    return o;
  }
  function sectionOf(o, head) {
    const lines = o.split('\n'); const res = []; let inSec = false;
    const h = canon(head);
    for (const l of lines) {
      if (/^\S/.test(l)) inSec = canon(l).startsWith(h);
      if (inSec) res.push(l);
    }
    return res.length ? 'Building configuration...\n\nCurrent configuration:\n!\n' + res.join('\n') + '\nend' : '% 該当なし';
  }
  // 'interface gi0/5 / switchport access vlan 20' → 省略形も許容する正規表現
  function esc(x) { return x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); }
  function kw(w) {
    const min = Math.min(w.length, 2);
    let r = esc(w.slice(0, min));
    let tail = '';
    for (let i = w.length - 1; i >= min; i--) tail = '(?:' + esc(w[i]) + tail + ')?';
    return r + tail;
  }
  function pat(str) {
    const parts = str.split(' / ').map(part => part.split(' ').map(w => {
      if (w === '*') return '.*';
      if (/^[a-z-]+$/.test(w)) return kw(w);
      return esc(w);
    }).join(' '));
    return new RegExp('^' + parts.join(' / ') + '$');
  }
  window.CLI = { Sim, canon, pat };
})();
