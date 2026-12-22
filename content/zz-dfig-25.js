// 解説の図: content/25-lv3-gap.js の課題（スキルツリー Lv3 の空の節）
(function () {
  const { t, C, box, arrow } = NW.K, { cmp, chain, tag, acl } = NW.DF;
  const FC = { r: C.red, g: C.green, b: C.blue, k: C.sub };
  const go2 = (c, y0, i, j, label, col = 'b', o = {}) => c.go(i, j, Object.assign({ c: col }, o)) + (label ? t((c.X[i] + c.X[j]) / 2, j > i ? y0 - 26 : y0 + 34, label, { size: 11, anchor: 'middle', fill: FC[col] }) : '');
  const stepsRow = (x, y, items) => items.map(([a, b, st], i) => box(x + i * 112, y, 100, 46, b ? [a, b] : [a], { c: st === 'ng' ? 'r' : st === 'ok' ? 'g' : 'k', size: 11 }) + (i < items.length - 1 ? arrow(x + 101 + i * 112, y + 23, x + 111 + i * 112, y + 23, { c: 'k' }) : '')).join('');

  NW.setDebriefFigs({
    'breakout-fw-exchange-deny': [{ fig: cmp('PAC で DIRECT にした宛先は、拠点の FW でも許可する', [
      { head: '今: PAC は DIRECT、FW の INSIDE_IN には Teams のメディアの許可だけ', tone: 'r', h: 250, draw: (x, y) => acl(x + 10, y, 'PC-21 → 52.96.88.146 TCP 443', [['line 1 permit udp → 52.112.0.0/14 range 3478 3481', '', 'skip'], ['line 2 permit udp → 52.122.0.0/15 range 3478 3481', '', 'skip'], ['line 3 deny ip any any log（0x2f6b9a40）', '', 'hit']], { w: 340 }),
        note: ['ログ: %ASA-4-106023 Deny tcp ... dst outside:52.96.88.146/443 [0x2f6b9a40, 0x0]。', '!Exchange Online の TCP 443 を許可する行がありません。', '名前の解決（52.96.88.146）はできています。'] },
      { head: '修正後: deny より上に Exchange Online の HTTPS を許可', tone: 'g', h: 250, draw: (x, y) => acl(x + 10, y, 'PC-21 → 52.96.88.146 TCP 443', [['line 1 permit udp → 52.112.0.0/14 range 3478 3481', '', 'skip'], ['line 2 permit udp → 52.122.0.0/15 range 3478 3481', '', 'skip'], ['line 3 permit tcp → 52.96.0.0/14 eq https', 'hitcnt=64', 'hit'], ['line 4 deny ip any any log', '', 'none']], { w: 340, hit: 'g' }),
        note: ['Test-NetConnection: TcpTestSucceeded True。', '一覧の ID 1 のほかのアドレスとポート（TCP 80・UDP 443）も同じ版で入れます。', 'PAC・FW・プロキシの迂回は同じ一覧の版でそろえます。'] },
    ]) }],
    'c2-host-trace-isolate': [{ fig: cmp('通報のアドレスから、FW のログ → ARP → MAC アドレスの表で端末のポートまでたどる', [
      { head: 'たどる順番', tone: 'b', h: 160, draw: (x, y) => stepsRow(x + 6, y + 40, [['FW01 のログ', 'inside 10.3.0.57', 'k'], ['CORE1 の ARP', '00aa.bb12.3457', 'k'], ['CORE1 の MAC', 'Gi1/0/24 → CDP', 'k'], ['ACC-3F の MAC', 'Gi1/0/14', 'ok']]),
        note: ['通報の 203.0.113.10 は NAPT の後のアドレスで、全端末が共有しています。', 'CORE1 の Gi1/0/24 はアップリンクなので、その先の ACC-3F で同じ MAC アドレスを引きます。'] },
      { head: '封じ込め: Gi1/0/14 を隔離 VLAN 999 へ（電源は切らない）', tone: 'g', h: 190, draw: (x, y) => { const c = chain(x + 40, y + 70, 130, [['pc', '端末', '10.3.0.57'], ['switch', 'ACC-3F', 'Gi1/0/14 → 999'], ['l3', 'CORE1'], ['fw', 'FW01']]);
        return c.s + c.go(0, 1, { c: 'r', ng: true, trim: [4, 40] }) + tag(x + 110, y + 140, '変更の前後の出力と時刻を記録', 'b'); },
        note: ['FW01 の show conn address 198.51.100.66 は 0 になります。', '次に、宛先をログ付きで拒否し、ほかの端末を FW のログとフローで遡って調べます。'] },
    ]) }],
    'param-sheet-review-pair': [{ fig: cmp('ペアで同じであるべき値と、台ごとに違う値を分けて見る', [
      { head: 'レビュー: 対になる値と基本設計の方針を比べる', tone: 'b', h: 240, draw: (x, y) => {
        const R = [['HSRP の仮想 IP', '10.0.10.1', '10.0.10.254', 'r'], ['Po1 の許可 VLAN', '10,20,99', '10,20', 'r'], ['syslog サーバ', '10.0.99.20', '10.0.99.21', 'r'], ['OSPF のエリア / Hello', '0 / 10', '0 / 10', 'g'], ['HSRP の priority', '110', '100', 'k']];
        let s = t(x + 14, y + 16, '項目', { size: 11, bold: true }) + t(x + 160, y + 16, 'CORE1', { size: 11, bold: true }) + t(x + 290, y + 16, 'CORE2', { size: 11, bold: true });
        R.forEach(([a, b, c, col], i) => { const ry = y + 26 + i * 36; s += box(x + 10, ry, 144, 28, a, { c: 'k', size: 11 }) + box(x + 160, ry, 124, 28, b, { c: col, size: 11 }) + box(x + 290, ry, 124, 28, c, { c: col, size: 11 }); });
        return s; },
        note: ['!赤: 同じであるべき値が違う（要修正）。', '緑: 同じで方針どおり。', '灰: 台ごとに違ってよい値（priority は CORE1 を Active にするため大きい）。'] },
      { head: '項目の分け方: 共通の値は 1 か所に書く', tone: 'g', h: 170, draw: (x, y) => box(x + 20, y + 20, 200, 100, ['共通（テンプレート）', 'HSRP の仮想 IP・グループ', '許可 VLAN・OSPF のタイマ', 'NTP・syslog サーバ'], { c: 'g', size: 11 }) + arrow(x + 222, y + 70, x + 246, y + 70, { c: 'k' }) + box(x + 250, y + 20, 180, 100, ['機器ごと', 'ホスト名', 'Vlan10 の実 IP', 'HSRP の priority'], { c: 'k', size: 11 }),
        note: ['共通の値を機器ごとの列に 2 回書かないので、片方だけ違う値を書く誤りがなくなります。'] },
    ]) }],
  });
})();
