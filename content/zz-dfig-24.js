// 解説の図: content/24-lv2-gap-2.js の課題（スキルツリー Lv2 で課題がなかった段）
(function () {
  const { t, C, box, arrow, line } = NW.K, { cmp, chain, tag, acl } = NW.DF;
  const FC = { r: C.red, g: C.green, b: C.blue, k: C.sub };
  const go2 = (c, y0, i, j, label, col = 'b', o = {}) => c.go(i, j, Object.assign({ c: col }, o)) + (label ? t((c.X[i] + c.X[j]) / 2, j > i ? y0 - 26 : y0 + 34, label, { size: 11, anchor: 'middle', fill: FC[col] }) : '');
  const stepsRow = (x, y, items) => items.map(([a, b, st], i) => box(x + i * 112, y, 100, 46, b ? [a, b] : [a], { c: st === 'ng' ? 'r' : st === 'ok' ? 'g' : 'k', size: 11 }) + (i < items.length - 1 ? arrow(x + 101 + i * 112, y + 23, x + 111 + i * 112, y + 23, { c: 'k' }) : '')).join('');
  // /22 を /24 に分けた帯
  const blocks = (x, y, hl) => ['10.20.0.0/24', '10.20.1.0/24', '10.20.2.0/24', '10.20.3.0/24'].map((n, i) => box(x + i * 110, y, 104, 46, [n, ['利用者 VLAN 10', '音声 VLAN 20', '予備', '管理 VLAN 99'][i]], { c: hl[i] || 'k', size: 11 })).join('');

  // SPAN: CORE1 ─ ACC1 ─ SV1 の通信と、ACC1 から解析用 PC への複製
  const spanFig = (x, y, both) => {
    const c = chain(x + 40, y + 60, 190, [['l3', 'CORE1', 'クライアント側'], ['switch', 'ACC1', both ? 'Gi1/0/10 both' : '!Gi1/0/10 rx']]);
    const sx = x + 420, ax = c.X[1], py = y + 170;
    let s = c.s + NW.K.dev(sx, y + 60, 'server', 'SV1', { sub: '10.1.30.10' }) + NW.K.wire(ax + 32, y + 60, sx - 18, y + 60, { c: 'k' });
    s += NW.K.side(ax + 32, y + 60, sx - 18, y + 60, { c: 'b', off: -16, trim: [4, 4] }) + t((ax + sx) / 2, y + 34, 'tx: SYN・Client Hello', { size: 11, anchor: 'middle', fill: C.blue });
    s += NW.K.side(sx - 18, y + 60, ax + 32, y + 60, { c: 'b', off: -16, trim: [4, 4] }) + t((ax + sx) / 2, y + 94, 'rx: SYN-ACK など', { size: 11, anchor: 'middle', fill: C.blue });
    s += NW.K.dev(ax, py, 'pc', '解析用 PC', { sub: 'Gi1/0/48' }) + NW.K.wire(ax, y + 108, ax, py - 20, { c: 'k' });
    s += NW.K.side(ax, y + 108, ax, py - 20, { c: both ? 'g' : 'r', off: 16, trim: [2, 2] }) + t(ax + 30, y + 140, both ? 'rx と tx を複製' : 'rx だけを複製', { size: 11, fill: both ? C.green : C.red, bold: true });
    return s;
  };

  NW.setDebriefFigs({
    'branch-param-sheet-fill': [{ fig: cmp('規則から値を出す: /22 を先頭から /24 に分け、用途と番号を当てる', [
      { head: '10.20.0.0/22 を /24 に 4 つに分ける', tone: 'b', h: 160, draw: (x, y) => t(x + 20, y + 24, '10.20.0.0/22 = 10.20.0.0〜10.20.3.255', { size: 12, bold: true }) + blocks(x + 20, y + 44, { 0: 'b', 3: 'b' }) + t(x + 240, y + 116, '3 つ目は予備なので、管理は 4 つ目', { size: 11, anchor: 'middle', fill: C.blue }),
        note: ['規則: ブロックの先頭から /24 ずつ当てる。', '1 つ目 利用者、2 つ目 音声、', '3 つ目 予備、4 つ目 管理。', '計算の手順を欄外に残すと、', '別の担当者が同じ手順で確かめられます。'] },
      { head: '各サブネットに番号を当てる', tone: 'g', h: 170, draw: (x, y) => box(x + 20, y + 20, 200, 104, ['利用者 10.20.0.0/24', 'GW .1 = 10.20.0.1', 'DHCP .101〜.200', '= 200 − 101 + 1 = 100 個'], { c: 'g', size: 11 }) + box(x + 240, y + 20, 200, 104, ['管理 10.20.3.0/24', 'GW .1 = 10.20.3.1', 'SW-BR20-01 = .11', 'SW-BR20-02 = .12'], { c: 'g', size: 11 }),
        note: ['L2 スイッチの ip default-gateway は管理 VLAN の 10.20.3.1 です。', '開通日まで分からない回線の固定 IP は「未定」とし、確認先と期限を確認事項に載せます。'] },
    ]) }],
    'l3sw-ip-routing-build': [{ fig: cmp('SVI が up / up でも、ip routing がないと VLAN の間を転送しない', [
      { head: '今: ip routing なし → 自分宛て（10.21.0.1）には届くが、VLAN 20 へは転送しない', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 50, y + 80, 190, [['pc', 'PC-A', '10.21.0.21'], ['l3', 'L3SW-21', '!ip routing なし'], ['server', 'PS-B', '10.21.1.31']]);
        return c.s + go2(c, y + 80, 0, 1, 'ping 10.21.1.31', 'b') + c.go(1, 2, { c: 'r', ng: true, trim: [4, 30] }) + t(c.X[1], y + 150, 'show ip route: Default gateway is not set', { size: 11, anchor: 'middle', fill: C.red }); },
        note: ['Vlan10 と Vlan20 は up / up です。', '!ip routing が無効の Catalyst は、自分宛て以外のパケットを別の VLAN に送りません。'] },
      { head: '修正後: ip routing → C の経路 2 つ → TTL=127 で応答', tone: 'g', h: 190, draw: (x, y) => { const c = chain(x + 50, y + 80, 190, [['pc', 'PC-A'], ['l3', 'L3SW-21', 'ip routing'], ['server', 'PS-B']], { colors: ['g', 'g'] });
        return c.s + go2(c, y + 80, 0, 2, 'ping 10.21.1.31', 'g') + t(c.X[1], y + 158, 'C 10.21.0.0/24 Vlan10、C 10.21.1.0/24 Vlan20', { size: 11, anchor: 'middle', fill: C.green }); },
        note: ['応答の TTL は 127 です。', 'Windows の初期値 128 から、', 'ルーティングで 1 減った値です。'] },
    ]) }],
    'fw-rule-below-deny': [{ fig: cmp('ACL は上の行から照合し、最初に一致した行で決まる', [
      { head: '今: 追加したルールが deny の下（line 4）→ line 3 で拒否', tone: 'r', h: 250, draw: (x, y) => acl(x + 10, y, 'outside → 10.50.0.20 TCP 443', [['line 1 permit tcp any host 10.50.0.10 eq https', 'hitcnt=48213', 'skip'], ['line 2 permit tcp any host 10.50.0.11 eq smtp', 'hitcnt=9120', 'skip'], ['line 3 deny ip any any log（0x0ac38d55）', 'hitcnt=88412', 'hit'], ['line 4 permit tcp any host 10.50.0.20 eq https', 'hitcnt=0', 'none']], { w: 330 }),
        note: ['ログ: %ASA-4-106023 Deny tcp ... by access-group "OUTSIDE_IN" [0x0ac38d55, 0x0]。', '!1 つ目のハッシュ値 0x0ac38d55 は line 3 の deny の値です。', 'line 4 の hitcnt は 0 のままです。'] },
      { head: '修正後: 末尾の行を消し、line 3 に入れ直す', tone: 'g', h: 250, draw: (x, y) => acl(x + 10, y, 'outside → 10.50.0.20 TCP 443', [['line 1 permit tcp any host 10.50.0.10 eq https', '', 'skip'], ['line 2 permit tcp any host 10.50.0.11 eq smtp', '', 'skip'], ['line 3 permit tcp any host 10.50.0.20 eq https', 'hitcnt=37', 'hit'], ['line 4 deny ip any any log', '', 'none']], { w: 330, hit: 'g' }),
        note: ['access-list OUTSIDE_IN line 3 extended permit tcp any host 10.50.0.20 eq https。', 'ログは %ASA-6-302013 Built inbound TCP connection に変わります。'] },
    ]) }],
    'ospf-default-from-bgp': [{ fig: cmp('OSPF の redistribute はデフォルトルートを流さない。default-information originate で流す', [
      { head: '今: EDGE-R1 は BGP で 0.0.0.0/0 を持つが、OSPF に広告していない', tone: 'r', h: 190, draw: (x, y) => { const c = chain(x + 40, y + 80, 190, [['l3', 'CORE1', '!0.0.0.0/0 なし'], ['router', 'EDGE-R1', 'B 0.0.0.0/0'], ['isp', 'ISP', 'AS 64500']], { labels: ['OSPF', 'eBGP'] });
        return c.s + go2(c, y + 80, 2, 1, '0.0.0.0/0', 'b') + c.go(1, 0, { c: 'r', ng: true, trim: [4, 40] }) + t((c.X[0] + c.X[1]) / 2, y + 120, '流れない', { size: 11, anchor: 'middle', fill: C.red }) + tag(x + 140, y + 150, 'redistribute bgp 65001 subnets だけ', 'r'); },
        note: ['CORE1 の show ip route 0.0.0.0:', '% Network not in table。', 'OSPF の隣接は FULL です。', '!redistribute では、デフォルトルートは', '!外部経路として広告されません。'] },
      { head: '修正後: default-information originate → CORE1 に O*E2 0.0.0.0/0', tone: 'g', h: 170, draw: (x, y) => { const c = chain(x + 40, y + 80, 190, [['l3', 'CORE1', 'O*E2 0.0.0.0/0'], ['router', 'EDGE-R1', 'default-info originate'], ['isp', 'ISP']], { labels: ['OSPF', 'eBGP'], colors: ['g', 'k'] });
        return c.s + go2(c, y + 80, 2, 1, '0.0.0.0/0', 'b') + c.go(1, 0, { c: 'g', trim: [4, 40] }) + t((c.X[0] + c.X[1]) / 2, y + 120, '0.0.0.0/0', { size: 11, anchor: 'middle', fill: C.green }); },
        note: ['always を付けていないので、', 'EDGE-R1 が BGP のデフォルトルートを失うと、', '広告も止まります。', 'CORE1: Gateway of last resort is 10.0.255.1'] },
    ]) }],
    'os-upgrade-boot-system': [{ fig: cmp('起動するファイルは BOOT variable で決まる。ファイルを置いただけでは変わらない', [
      { head: '今: flash: に新しいファイルはあるが、BOOT variable が古いまま', tone: 'r', h: 180, draw: (x, y) => box(x + 20, y + 20, 200, 70, ['flash:', '17.06.04.SPA.bin', '17.09.05.SPA.bin（MD5 一致）'], { c: 'k', size: 11 }) + box(x + 250, y + 20, 200, 70, ['show boot', 'BOOT variable =', '!17.06.04.SPA.bin'], { c: 'r', size: 11 }) + arrow(x + 350, y + 92, x + 350, y + 118, { c: 'r' }) + t(x + 350, y + 136, '再起動 → Version 17.06.04', { size: 11, anchor: 'middle', fill: C.red }),
        note: ['show version: System image file is "flash:cat9k_iosxe.17.06.04.SPA.bin"。', '!昨夜の作業では、boot system を変えずに再起動していました。'] },
      { head: '修正: boot system を新しいファイルだけにして保存 → 片系ずつ再起動', tone: 'g', h: 150, draw: (x, y) => stepsRow(x + 10, y + 30, [['verify /md5', '一致', 'ok'], ['no boot system', '（古い行）', 'ok'], ['boot system', '17.09.05', 'ok'], ['write memory', 'show boot', 'k']]),
        note: ['CORE2 が 17.9.5 で起動し、OSPF・HSRP が戻ってから CORE1 に進みます。', '終わったら台帳の OS の欄を更新します。'] },
    ]) }],
    'ledger-update-after-rma': [{ fig: cmp('交換の後は、実機の show の値と台帳を 1 行ずつ照合する', [
      { head: '照合: 機種と設定は一致、シリアル番号と OS は不一致', tone: 'b', h: 244, draw: (x, y) => {
        const rows = [['機種', 'C9200L-24P-4G', 'C9200L-24P-4G', 'show inventory', 'g'], ['シリアル番号', 'JAE24410K2C', 'JAE25120ABC', 'show inventory', 'r'], ['OS', '17.9.5', '17.6.4', 'show version', 'r'], ['管理 IP', '10.12.99.11', '10.12.99.11', 'show ip int brief', 'g'], ['アップリンク', 'Gi1/0/28 → BR12-R1', 'Gi1/0/28 → BR12-R1', 'show cdp neighbors', 'g']];
        let s = t(x + 14, y + 16, '台帳の項目', { size: 11, bold: true }) + t(x + 100, y + 16, '台帳の値', { size: 11, bold: true }) + t(x + 234, y + 16, '実機の値', { size: 11, bold: true }) + t(x + 368, y + 16, '読んだコマンド', { size: 11, bold: true });
        rows.forEach(([a, b, c, cmd, col], i) => { const ry = y + 26 + i * 36; s += box(x + 10, ry, 84, 28, a, { c: 'k', size: 11 }) + box(x + 100, ry, 128, 28, b, { c: col, size: 11 }) + box(x + 234, ry, 128, 28, c, { c: col, size: 11 }) + t(x + 368, ry + 18, cmd, { size: 11, fill: C.sub }); });
        return s; },
        note: ['交換品なので、機種が同じでもシリアル番号は変わります。', '!OS は交換品に入っていた 17.6.4 のままです。', '設定（管理 IP・アップリンク）は戻っています。'] },
      { head: '台帳の更新と、その先の対応', tone: 'g', h: 150, draw: (x, y) => stepsRow(x + 10, y + 30, [['台帳', 'SN・OS を更新', 'ok'], ['保守契約', 'SN を切替', 'ok'], ['OS 更新', 'を計画', 'k'], ['手順書', '記録欄を追加', 'k']]),
        note: ['保守契約はシリアル番号で登録しているので、保守業者に切替を依頼します。'] },
    ]) }],
    'span-source-direction': [{ fig: cmp('SPAN の向きは送信元ポート（Gi1/0/10）から見る。rx は受信、tx は送信', [
      { head: '今: RX Only → SV1 が送ったフレームだけが解析用 PC に複製される', tone: 'r', h: 250, draw: (x, y) => spanFig(x, y, false),
        note: ['通信そのものは、行きも戻りも届いています。', 'show monitor session 1: RX Only: Gi1/0/10。', '!キャプチャには送信元 10.1.30.10 のパケットしかありません。'] },
      { head: '修正後: both → 行きと戻りの両方が複製される', tone: 'g', h: 250, draw: (x, y) => spanFig(x, y, true),
        note: ['SYN 0.000000 → SYN-ACK 0.000300（0.3 ミリ秒）。', '調査が終わったら no monitor session 1 で消します。'] },
    ]) }],
  });
})();
