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
    [/^(dialer|dial|dia|di)(\d)/, 'dialer$2'],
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
    [/^int(e(r(f(a(c(e)?)?)?)?)?)? ra\S* /, 'config-if-range'],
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


  // ---- IOS の語彙（? ヘルプと誤入力の判定に使う。課題の出力にない語でも、実機にある語は誤入力にしない）----
  const EXEC_VERBS = {
    'clear': 'Reset functions', 'clock': 'Manage the system clock', 'configure': 'Enter configuration mode',
    'connect': 'Open a terminal connection', 'copy': 'Copy from one file to another', 'debug': "Debugging functions (see also 'undebug')",
    'delete': 'Delete a file', 'dir': 'List files on a filesystem', 'disable': 'Turn off privileged commands',
    'disconnect': 'Disconnect an existing network connection', 'enable': 'Turn on privileged commands', 'erase': 'Erase a filesystem',
    'exit': 'Exit from the EXEC', 'help': 'Description of the interactive help system', 'logout': 'Exit from the EXEC',
    'monitor': 'Monitoring different system events', 'more': 'Display the contents of a file', 'no': 'Disable debugging informations',
    'ping': 'Send echo messages', 'reload': 'Halt and perform a cold restart', 'send': 'Send a message to other tty lines',
    'set': 'Set system parameter (not config)', 'setup': 'Run the SETUP command facility', 'show': 'Show running system information',
    'ssh': 'Open a secure shell client connection', 'systat': 'Display information about terminal lines', 'telnet': 'Open a telnet connection',
    'terminal': 'Set terminal line parameters', 'test': 'Test subsystems, memory, and interfaces', 'traceroute': 'Trace route to destination',
    'undebug': "Disable debugging functions (see also 'debug')", 'verify': 'Verify a file', 'write': 'Write running configuration to memory, network, or terminal',
  };
  const SHOW_WORDS = {
    'aaa': 'Show AAA values', 'access-lists': 'List access lists', 'arp': 'ARP table', 'authentication': 'Shows Auth Manager registrations or sessions',
    'boot': 'show boot attributes', 'cdp': 'CDP information', 'class-map': 'Show QoS Class Map', 'clock': 'Display the system clock',
    'controllers': 'Interface controller status', 'crypto': 'Encryption module', 'debugging': 'State of each debugging option',
    'dot1x': 'Dot1x information', 'environment': 'Environmental monitor parameters', 'errdisable': 'Error disable',
    'etherchannel': 'EtherChannel information', 'flash:': 'display information about flash: file system', 'history': 'Display the session command history',
    'hosts': 'IP domain-name, lookup style, nameservers, and host table', 'interfaces': 'Interface status and configuration',
    'inventory': 'Show the physical inventory', 'ip': 'IP information', 'ipv6': 'IPv6 information', 'lacp': 'LACP information',
    'license': 'Show license information', 'lldp': 'LLDP information', 'logging': 'Show the contents of logging buffers',
    'mac': 'MAC configuration', 'mac-address-table': 'MAC forwarding table', 'monitor': 'Monitoring different system events', 'mls': 'Show MultiLayer Switching information',
    'ntp': 'Network time protocol', 'platform': 'show platform information', 'policy-map': 'Show QoS Policy Map',
    'port-security': 'Show secure port information', 'power': 'Switch Power', 'privilege': 'Show current privilege level',
    'processes': 'Active process statistics', 'protocols': 'Active network routing protocols', 'redundancy': 'shows redundancy facilities',
    'route-map': 'route-map information', 'running-config': 'Current operating configuration', 'sdm': 'Switch Database Management',
    'sessions': 'Information about Telnet connections', 'snmp': 'snmp statistics', 'spanning-tree': 'Spanning tree topology',
    'standby': 'standby configuration', 'startup-config': 'Contents of startup configuration', 'storm-control': 'Show storm control configuration',
    'switch': 'show switch stack information', 'tech-support': 'Show system information for Tech-Support', 'terminal': 'Display terminal configuration parameters',
    'track': 'Tracking information', 'udld': 'UDLD information', 'users': 'Display information about terminal lines',
    'version': 'System hardware and software status', 'vlan': 'VTP VLAN status', 'vrf': 'VPN Routing/Forwarding instance information',
    'vrrp': 'VRRP information', 'vtp': 'VTP information', 'archive': 'Archive functions', 'bgp': 'BGP information', 'policy-firewall': 'show policy-firewall',
    'zone-pair': 'Zone pair information', 'ethernet': 'Ethernet parameters', 'buffers': 'Buffer pool statistics', 'event': 'Event related information',
  };
  const CONFIG_WORDS = ('aaa access-list alias archive arp banner boot bridge call-home cdp channel-group channel-protocol class class-map clock crypto ' +
    'default default-information default-metric description distance dot1x duplex enable encapsulation errdisable event file flow hostname interface ' +
    'ip ipv6 key lacp dialer ppp pppoe pppoe-client license line lldp logging login mac mac-address-table macro match mls monitor mpls mtu network no ntp object object-group ' +
    'parameter-map police policy-map port-channel power priority privilege qos radius radius-server redistribute redundancy rmon route-map router ' +
    'router-id sdm service service-policy set shutdown snmp snmp-server spanning-tree speed standby storm-control switch switchport system tacacs ' +
    'tacacs-server track transport tunnel udld username vlan vrf vrrp vtp zone zone-pair auto-cost area passive-interface neighbor bgp ' +
    'address-family exit-address-family aggregate-address maximum-paths timers summary-address distribute-list offset-list password exec-timeout ' +
    'access-class stopbits session-timeout history permit deny remark evaluate dns-server default-router domain-name lease host client-identifier ' +
    'bandwidth delay keepalive carrier-delay load-interval negotiation media-type authentication mab source destination hash group lifetime ' +
    'encryption pre-shared-key peer transform-set pfs authorization accounting address frequency threshold timeout type icmp-echo udp-jitter ' +
    'tcp-connect tos reaction schedule state rd route-target import export flowcontrol priority-queue shape queue-limit random-detect fair-queue ' +
    'trust auto protocol platform hold-queue name media ntp-server option next-server bootfile dns update automate-tester pmtu secret ' +
    'set-overload ttl authentication-port-control debounce ipsec isakmp server action path write-memory maximum time-period keyring proposal ' +
    'integrity identity prf collect export-protocol record exporter cache template statistics mode stack-mac key-string accept-lifetime ' +
    'send-lifetime cryptographic-algorithm glbp bfd table-map synchronization eigrp metric variance continue autocommand length width ' +
    'bridge-group remote-span private-vlan xconnect rewrite l2protocol-tunnel instance revision dampening tx-ring-limit encr ' +
    'fec feature vpc peer-keepalive peer-link zone-member inspect drop pass log notify hidekeys stratum nv vn-segment source-interface ' +
    'host-reachability member ingress-replication exit end do').split(' ');
  const SUB_WORDS = {
    switchport: ['access', 'mode', 'trunk', 'nonegotiate', 'port-security', 'voice', 'host', 'protected', 'block', 'backup', 'priority', 'private-vlan', 'autostate'],
    'switchport access': ['vlan'], 'switchport voice': ['vlan'],
    'switchport mode': ['access', 'trunk', 'dynamic', 'private-vlan', 'dot1q-tunnel'],
    'switchport trunk': ['allowed', 'native', 'encapsulation', 'pruning'],
  };
  const SIM_NOTE = cmd => `[シミュレータ] この課題では "${cmd}" の出力を用意していません。`;
  const kwMatch = (tok, list) => list.filter(w => w.startsWith(tok));
  const pad = (w, n) => w + ' '.repeat(Math.max(1, n - w.length));
  const IOS_HELP = `Help may be requested at any point in a command by entering
a question mark '?'.  If nothing matches, the help list will
be empty and you must backup until entering a '?' shows the
available options.
Two styles of help are provided:
1. Full help is available when you are ready to enter a
   command argument (e.g. 'show ?') and describes each possible
   argument.
2. Partial help is provided when an abbreviated argument is entered
   and you want to know what arguments match the input
   (e.g. 'show pr?'.)`;
  // 生の入力の中で i 番目の語が始まる文字位置
  const tokPos = (raw, i) => { const re = /\S+/g; let m, k = 0; while ((m = re.exec(raw))) { if (k++ === i) return m.index; } return raw.length; };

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
      const host = D.host || (typeof d.hostname === 'function' ? d.hostname(this) : d.hostname) || name;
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
      D.promptLen = this.prompt(name).length;
      if (line.trim()) D.hist.push(line);
      // 実機と同じく、? のあとは ? の前までを入力欄に残す
      if (/\?$/.test(line.trim())) D.pending = line.trim().replace(/\?$/, '');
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
      const d = this.dev[name].def;
      if (t === 'help' || t === '?') return this.help(name);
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
        const first = t.split(' ')[0];
        const known = this.keys(name).some(k => k.toLowerCase().split(' ')[0] === first) || /^(ping|tracert|traceroute|ipconfig|nslookup|arp|route|netstat|ip|ifconfig|curl|ssh|dig|ethtool|iperf3)$/.test(first);
        if (known) this.out(name, SIM_NOTE(line.trim()), 'sys');
        else if (d.type === 'linux') this.out(name, `${first}: command not found`);
        else this.out(name, `'${line.trim().split(/\s+/)[0]}' is not recognized as an internal or external command,\noperable program or batch file.`);
      }
      this.after(name);
    }
    help(name) {
      const d = this.dev[name].def;
      const cmds = [...new Set([...this.keys(name).map(k => k.split(' ')[0].toLowerCase()), ...(d.iperf ? ['iperf3'] : []), ...(d.tgen ? ['tgen'] : [])])].sort();
      if (d.type === 'linux') this.out(name, cmds.join('  '));
      else this.out(name, 'For more information on a specific command, type HELP command-name\n' + cmds.map(c => c.toUpperCase()).join('\n'));
      this.after(name);
    }
    // IOS の ? ヘルプ。line は ? を含む入力（"show ip ?"、"sh?"、"?" など）
    iosHelp(name, line) {
      const D = this.dev[name];
      const body = line.replace(/\?\s*$/, '');
      const partial = !/(^|\s)$/.test(body);             // "sh?" のように語の途中
      const toks = canon(body).split(' ').filter(Boolean);
      const cur = partial ? toks.pop() : '';
      let cands = {}; // 語 → 説明
      if (D.mode === 'exec' || toks[0] === 'do') {
        const t = toks[0] === 'do' ? toks.slice(1) : toks;
        if (!t.length) {
          Object.assign(cands, EXEC_VERBS);
          this.keys(name).forEach(k => { const w = canon(k).split(' ')[0]; if (!cands[w]) cands[w] = ''; });
          if (!partial) this.out(name, 'Exec commands:');
        } else {
          const verb = kwMatch(t[0], Object.keys(EXEC_VERBS)).length === 1 ? kwMatch(t[0], Object.keys(EXEC_VERBS))[0] : t[0];
          const ut = [verb, ...t.slice(1)];
          let exact = false;
          for (const k of this.keys(name)) {
            const kt = canon(k).split(' ');
            if (!ut.every((x, i) => kt[i] && kt[i].startsWith(x))) continue;
            if (kt.length === ut.length) exact = true;
            else cands[kt[ut.length]] = cands[kt[ut.length]] || '';
          }
          if (ut.length === 1 && verb === 'show') for (const [w, dsc] of Object.entries(SHOW_WORDS)) cands[w] = dsc;
          else if (ut.length === 2 && verb === 'show') for (const w of Object.keys(cands)) if (SHOW_WORDS[w]) cands[w] = SHOW_WORDS[w];
          if (exact && !partial) cands['<cr>'] = '';
        }
      } else {
        const t = toks[0] === 'no' ? toks.slice(1) : toks;
        const key = t.map(x => kwMatch(x, Object.keys(SUB_WORDS).map(k => k.split(' ').pop()).concat(CONFIG_WORDS))[0] || x).join(' ');
        if (!t.length) { CONFIG_WORDS.filter(w => !/^(do|end|exit)$/.test(w)).forEach(w => cands[w] = ''); if (!partial) this.out(name, D.mode === 'config' ? 'Configure commands:' : 'Interface configuration commands:'); }
        else if (SUB_WORDS[key]) SUB_WORDS[key].forEach(w => cands[w] = '');
        else cands['<cr>'] = '';
      }
      let list = Object.keys(cands);
      if (partial) list = list.filter(w => w.startsWith(cur));
      list.sort((a, b) => (a === '<cr>') - (b === '<cr>') || a.localeCompare(b));
      if (!list.length) { this.out(name, '% Unrecognized command', 'err'); this.after(name); return; }
      if (partial) this.out(name, list.join('  '));
      else { const w = Math.max(...list.map(x => x.length)) + 2; this.out(name, list.map(x => '  ' + pad(x, w) + (cands[x] || '')).join('\n').replace(/\s+$/gm, '')); }
      this.after(name);
    }
    // 誤入力。i 番目の語の位置に ^ を出す
    invalid(name, raw, i, cands) {
      const D = this.dev[name];
      const lead = raw.length - raw.trimStart().length;
      // 実機と同じく、語の中で候補と食い違った文字の位置に ^ を出す
      const tok = (raw.trim().split(/\s+/)[i] || '').toLowerCase();
      let k = 0;
      if (cands) while (k < tok.length && cands.some(w => w.startsWith(tok.slice(0, k + 1)))) k++;
      this.out(name, ' '.repeat((D.promptLen || 0) + lead + tokPos(raw.trimStart(), i) + k) + '^', 'err');
      this.out(name, "% Invalid input detected at '^' marker.", 'err');
      this.after(name);
    }
    // 設定コマンドの語を確かめる。誤りがあればその語の番号、なければ -1
    badConfigTok(name, c) {
      const t = c.split(' ');
      let i = 0;
      if (t[0] === 'no' || t[0] === 'default') i = 1;
      if (i >= t.length || /^\d+$/.test(t[i])) return [-1]; // ACL のシーケンス番号など
      const extra = this.cfgWords(name);
      const m1 = kwMatch(t[i], CONFIG_WORDS).concat(kwMatch(t[i], extra));
      if (!m1.length) return [i, CONFIG_WORDS.concat(extra)];
      // "sw" は IF 設定では switchport。"switch 1 priority" のような switch コマンドとは分ける
      let path = t[i].length >= 2 && t[i] !== 'switch' && 'switchport'.startsWith(t[i]) ? 'switchport' : null;
      for (let j = i + 1; path && j < t.length && SUB_WORDS[path]; j++) {
        const m = kwMatch(t[j], SUB_WORDS[path]);
        if (!m.length) return [j, SUB_WORDS[path]];
        path = m.length === 1 ? path + ' ' + m[0] : null;
      }
      return [-1];
    }
    // 課題の running-config に出てくる行頭の語（辞書にない語を誤入力にしないため）
    cfgWords(name) {
      const D = this.dev[name];
      if (!D.cfgWords) {
        const w = new Set();
        for (const [k, v] of Object.entries(D.def.outputs || {})) {
          if (!/^sh\S* (run|start)/.test(canon(k))) continue;
          let o = ''; try { o = resolveOut(v, { applied: new Set(), vars: this.vars, dev: this.dev, log: [] }, name) || ''; } catch (e) { o = ''; }
          o.split('\n').forEach(l => { const m = l.trim().match(/^(?:no )?([a-z][\w-]*)/); if (m) w.add(m[1]); });
        }
        D.cfgWords = [...w];
      }
      return D.cfgWords;
    }
    runIos(name, raw) {
      const D = this.dev[name];
      let line = raw.trim();
      let filt = null;
      const pi = line.indexOf(' | ');
      const full = this.lookup(name, line.replace(/^\s*do\s+/i, ''));
      if (pi >= 0 && !(full && full.key)) { filt = line.slice(pi + 3).trim(); line = line.slice(0, pi).trim(); }
      const c = canon(line);
      if (/\?$/.test(line)) return this.iosHelp(name, line);
      if (c === 'help') { this.out(name, IOS_HELP); this.after(name); return; }

      if (D.mode !== 'exec') {
        if (c === 'end' || c === '^z') { D.mode = 'exec'; D.ctx = []; this.after(name); return; }
        if (c === 'exit') { if (D.ctx.length) { D.ctx.pop(); D.mode = D.ctx.length ? D.ctx[D.ctx.length - 1].mode : 'config'; } else { D.mode = 'exec'; } this.after(name); return; }
        if (c.startsWith('do ')) return this.showCmd(name, line.replace(/^\s*do\s+/i, ''), filt);
        const [bad, bc] = this.badConfigTok(name, c);
        if (bad >= 0) return this.invalid(name, raw, bad, bc);
        { const hm = c.match(/^hostname (\S+)$/); if (hm && D.mode === 'config') D.host = raw.trim().split(/\s+/)[1]; }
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
        if (!/ t/.test(c)) this.out(name, 'Configuring from terminal, memory, or network [terminal]? ');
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
      if (c === 'exit' || c === 'logout') { this.out(name, '[シミュレータ] 切断はしません。機器は上のタブで切り替えます。', 'sys'); this.after(name); return; }
      if (c === 'clear' || c === 'cls') { D.buf = []; return; }
      return this.showCmd(name, line, filt);
    }
    showCmd(name, line, filt) {
      const c = canon(line);
      const r = this.lookup(name, line);
      this.record(name, r && r.key ? canon(r.key) : c, 'exec', '');
      const t = c.split(' ');
      const verbs = [...new Set([...Object.keys(EXEC_VERBS), ...this.keys(name).map(k => canon(k).split(' ')[0])])];
      const vm = verbs.filter(v => v.startsWith(t[0]));
      if (!vm.includes(t[0]) && vm.length > 1) { this.out(name, `% Ambiguous command:  "${line.trim()}"`, 'err'); this.after(name); return; }
      if (r && r.ambiguous) { this.out(name, `% Ambiguous command:  "${line.trim()}"`, 'err'); this.after(name); return; }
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
      } else if (!vm.length) {
        return this.invalid(name, line, 0, verbs);
      } else if (vm.length === 1 && vm[0] === 'show' && t.length > 1) {
        // show の次の語が実機にもない語なら誤入力。実機にある語なら、出力を用意していないだけ
        const words = [...new Set([...Object.keys(SHOW_WORDS), ...this.keys(name).map(k => canon(k).split(' ')[1]).filter(Boolean)])];
        if (!kwMatch(t[1], words).length) return this.invalid(name, line, 1, words);
        this.out(name, SIM_NOTE(line.trim()), 'sys');
      } else {
        this.out(name, SIM_NOTE(line.trim()), 'sys');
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
    return res.length ? 'Building configuration...\n\nCurrent configuration : ' + (res.join('\n').length + 6) + ' bytes\n!\n' + res.join('\n') + '\nend' : '';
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
