// IOS 拡張 ACL の簡易パーサ／評価器（設計課題の自動採点とドリルで使用）
(function () {
  const PORTS = { www: 80, http: 80, https: 443, domain: 53, dns: 53, smtp: 25, ftp: 21, 'ftp-data': 20, ssh: 22, telnet: 23,
    pop3: 110, ntp: 123, snmp: 161, bootps: 67, bootpc: 68, tftp: 69, syslog: 514, ldap: 389, smb: 445, isakmp: 500, bgp: 179 };
  function ip2n(s) {
    const p = String(s).trim().split('.');
    if (p.length !== 4) return null;
    let n = 0;
    for (const x of p) { if (!/^\d{1,3}$/.test(x) || +x > 255) return null; n = n * 256 + +x; }
    return n >>> 0;
  }
  function n2ip(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
  function port(tok) {
    if (tok == null) return null;
    if (/^\d+$/.test(tok)) return +tok;
    return PORTS[tok.toLowerCase()] ?? null;
  }
  function parseAddr(t, i) {
    const a = t[i];
    if (a === 'any') return { spec: { any: true }, i: i + 1 };
    if (a === 'host') { const n = ip2n(t[i + 1]); if (n == null) throw new Error('host の後に IP アドレスが必要です'); return { spec: { addr: n, wc: 0 }, i: i + 2 }; }
    const n = ip2n(a), w = ip2n(t[i + 1]);
    if (n == null || w == null) throw new Error(`アドレス指定が不正です: "${a || ''} ${t[i + 1] || ''}"（any / host A.B.C.D / A.B.C.D ワイルドカード）`);
    return { spec: { addr: n, wc: w }, i: i + 2 };
  }
  function parsePortOp(t, i) {
    const op = t[i];
    if (['eq', 'neq', 'gt', 'lt'].includes(op)) {
      const p = port(t[i + 1]); if (p == null) throw new Error(`ポート指定が不正です: ${t[i + 1]}`);
      return { spec: { op, p }, i: i + 2 };
    }
    if (op === 'range') {
      const a = port(t[i + 1]), b = port(t[i + 2]); if (a == null || b == null) throw new Error('range の指定が不正です');
      return { spec: { op, p: a, p2: b }, i: i + 3 };
    }
    return { spec: null, i };
  }
  function parseLine(line) {
    let t = line.trim().replace(/\s+/g, ' ').toLowerCase().split(' ');
    if (!t[0]) return null;
    let seq = null;
    if (/^\d+$/.test(t[0])) { seq = +t[0]; t = t.slice(1); }
    if (t[0] === 'remark') return null;
    const action = t[0];
    if (action !== 'permit' && action !== 'deny') throw new Error(`permit / deny で始めてください: "${line}"`);
    const proto = t[1];
    if (!['ip', 'tcp', 'udp', 'icmp'].includes(proto)) throw new Error(`プロトコルは ip/tcp/udp/icmp で指定してください: "${line}"`);
    let i = 2, r;
    r = parseAddr(t, i); const src = r.spec; i = r.i;
    let sport = null, dport = null;
    if (proto === 'tcp' || proto === 'udp') { r = parsePortOp(t, i); sport = r.spec; i = r.i; }
    r = parseAddr(t, i); const dst = r.spec; i = r.i;
    if (proto === 'tcp' || proto === 'udp') { r = parsePortOp(t, i); dport = r.spec; i = r.i; }
    const rest = t.slice(i).filter(x => !['log', 'established', 'echo', 'echo-reply'].includes(x));
    if (rest.length) throw new Error(`解釈できない語があります: "${rest.join(' ')}"`);
    return { seq, action, proto, src, dst, sport, dport, text: line.trim() };
  }
  function addrMatch(spec, ip) {
    if (spec.any) return true;
    return ((ip ^ spec.addr) & ~spec.wc) === 0;
  }
  function portMatch(spec, p) {
    if (!spec) return true;
    if (p == null) return false;
    switch (spec.op) {
      case 'eq': return p === spec.p; case 'neq': return p !== spec.p;
      case 'gt': return p > spec.p; case 'lt': return p < spec.p;
      case 'range': return p >= spec.p && p <= spec.p2;
    }
    return false;
  }
  function parse(text) {
    const lines = text.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('!'));
    const out = [];
    lines.forEach((l, idx) => {
      // "access-list 100 permit ..." 形式も受け付ける
      let s = l.replace(/^access-list\s+\S+\s+/i, '');
      const e = parseLine(s); if (e) { e.line = idx + 1; out.push(e); }
    });
    return out;
  }
  // pkt: {proto:'tcp'|'udp'|'icmp', src:'a.b.c.d', dst:'..', dport:n}
  function evaluate(entries, pkt) {
    const s = ip2n(pkt.src), d = ip2n(pkt.dst);
    for (let k = 0; k < entries.length; k++) {
      const e = entries[k];
      if (e.proto !== 'ip' && e.proto !== pkt.proto) continue;
      if (!addrMatch(e.src, s) || !addrMatch(e.dst, d)) continue;
      if (e.proto === 'tcp' || e.proto === 'udp') {
        if (!portMatch(e.sport, pkt.sport ?? 50000) || !portMatch(e.dport, pkt.dport)) continue;
      }
      return { action: e.action, index: k, entry: e };
    }
    return { action: 'deny', index: -1, entry: null };
  }
  window.ACL = { parse, parseLine, evaluate, ip2n, n2ip };
})();
