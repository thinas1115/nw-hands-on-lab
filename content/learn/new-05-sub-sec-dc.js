// スキルツリーのサブの空の節を埋める新しいスキルの教材（Issue #135）: MACsec・TrustSec、CoPP、仮想スイッチ、VXLAN・EVPN。
// 中身は docs/research/sec/sec-macsec.md・sec-copp.md、docs/research/l2/dc-vswitch.md・dc-vxlan.md。
// 図は「図にする動作」の 1 項目に 1 枚で、節に memo: '<スキルID>:<番号>' を書く（tools/memo_figs.js）。
(function () {
  const { svg, t, box, line, wire, arrow, side, dev, table, term, termH, termAt, termNums, panels, zone, ng, ok, pkt, C } = NW.K;
  const S = (h, memo, fig, body, o = {}) => Object.assign({ h, memo, fig, body: NW.body4(body, h) }, o);
  const code = s => `<code>${s}</code>`;
  const L = {};
  const HW = { router: 30, switch: 32, l3: 32, fw: 28, pc: 22, server: 18, cloud: 44, isp: 44, phone: 24, ap: 24 };
  const cl = (k, d) => k === 'cloud' || k === 'isp' ? (d < 0 ? 44 : 38) : HW[k];
  const FC = { b: C.blue, g: C.green, r: C.red, k: C.sub };
  const row = (y, devs, o = {}) => {
    let s = devs.map(([x, k, n, sub]) => dev(x, y, k, n, { sub })).join('');
    for (let i = 0; i + 1 < devs.length; i++) { const [x1, k1] = devs[i], [x2, k2] = devs[i + 1]; s += wire(x1 + cl(k1, 1), y, x2 - cl(k2, -1), y, { c: (o.c || [])[i] || 'k', dash: (o.dash || [])[i], w: (o.w || [])[i] }); }
    return s;
  };
  const flow = (y, devs, i, j, label, c = 'b', o = {}) => {
    const [x1, k1] = devs[i], [x2, k2] = devs[j], d = x2 > x1 ? 1 : -1;
    const off = o.off ?? -18;
    return side(x1 + d * cl(k1, d), y, x2 - d * cl(k2, -d), y, Object.assign({ c, trim: [4, 4] }, o, { off: off * d })) + (label ? t((x1 + x2) / 2, y + off + (off < 0 ? -8 : 18), label, { size: 11.5, anchor: 'middle', fill: FC[c] }) : '');
  };
  const link = (x1, y1, x2, y2, r1, r2, o = {}) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; return wire(x1 + ux * r1, y1 + uy * r1, x2 - ux * r2, y2 - uy * r2, o); };
  const linkArrow = (x1, y1, x2, y2, r1, r2, o = {}) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L; return side(x1 + ux * r1, y1 + uy * r1, x2 - ux * r2, y2 - uy * r2, Object.assign({ trim: [4, 4] }, o)); };

  // ================================================================ sec-macsec
  const msWhat = (() => {
    const P = panels(2, { dir: 'v', h: 170, heads: ['① MACsec: リンクごとに暗号化・復号する（機器の中では平文）', '② IPsec: 2 台のルータの間を、途中の機器を越えて暗号化する'], tones: ['b', 'k'], arrow: false });
    let s = P.s, y = P.ys[0] + 84;
    const A = [[100, 'l3', 'CORE1'], [360, 'switch', 'BLD2-SW1'], [620, 'switch', 'BLD2-ACC']];
    s += row(y, A, { c: ['b', 'b'], w: [3, 3] });
    s += t(230, y - 16, '暗号化', { size: 11.5, fill: C.blue, anchor: 'middle', bold: true }) + t(490, y - 16, '暗号化', { size: 11.5, fill: C.blue, anchor: 'middle', bold: true });
    s += t(360, y + 58, 'BLD2-SW1 の中では復号されて平文（転送の判断をしてから、次のリンクで暗号化し直す）', { size: 11.5, anchor: 'middle', fill: C.sub });
    y = P.ys[1] + 84;
    const B = [[100, 'router', 'HQ-R1'], [360, 'cloud', 'インターネット'], [620, 'router', 'BR12-R1']];
    s += row(y, B, { c: ['b', 'b'], w: [3, 3] });
    s += t(360, y - 36, '暗号化（HQ-R1 と BR12-R1 の間）', { size: 11.5, fill: C.blue, anchor: 'middle', bold: true });
    s += t(360, y + 58, '途中のルータは暗号化されたまま転送する', { size: 11.5, anchor: 'middle', fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, 'MACsec とは（IPsec との違い）');
  })();
  const msFrame = (() => {
    let s = '';
    s += t(20, 22, '通常のフレーム', { size: 12, bold: true });
    s += pkt(20, 32, [['宛先 MAC', 90], ['送信元 MAC', 100], ['EtherType・データ', 380], ['FCS', 60]]);
    s += t(20, 108, 'MACsec のフレーム', { size: 12, bold: true });
    s += pkt(20, 118, [['宛先 MAC', 90], ['送信元 MAC', 100], ['SecTAG', 90, 'b', '8〜16 バイト'], ['暗号化された EtherType・データ', 260], ['ICV', 70, 'b', '8〜16 バイト'], ['FCS', 60]]);
    s += t(20, 196, ['SecTAG（SCI などを含む）と ICV（改ざん検知の値）で、', '1 フレームに最大 32 バイト（最小 16 バイト）増える（Cisco の文書）。', 'リンクの MTU に余裕がないと、大きいパケットだけ落ちる。'], { size: 12 });
    return svg(720, 260, s, 'MACsec のフレーム');
  })();
  const msMka = (() => {
    const P = panels(2, { dir: 'v', h: 170, heads: ['① CKN と CAK が両端で一致 → 鍵サーバが SAK を配り Secured', '② CKN が違う → 相手が見つからず Init のまま（暗号化されない）'], tones: ['g', 'r'], arrow: false });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 84;
      s += dev(130, y, 'l3', 'CORE1', { sub: 'CKN 01・CAK（同じ値）' }) + dev(590, y, 'switch', 'BLD2-SW1', { sub: i ? 'CKN 02' : 'CKN 01・CAK（同じ値）' }) + wire(162, y, 558, y, { c: 'k' });
      s += side(162, y, 558, y, { c: 'k', off: -16, trim: [8, 8] }) + t(360, y - 28, 'MKA（EAPoL 0x888E）', { size: 11.5, fill: C.sub, anchor: 'middle' });
      if (!i) s += side(162, y, 558, y, { c: 'g', off: 16, trim: [8, 8] }) + t(360, y + 34, 'SAK（鍵サーバの CORE1 が配る）→ Status: Secured', { size: 11.5, fill: C.green, anchor: 'middle', bold: true });
      else s += t(360, y + 34, 'Status: Init のまま', { size: 11.5, fill: C.red, anchor: 'middle', bold: true });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'MKA で鍵を決める');
  })();
  const tsWhat = (() => {
    let s = '';
    const y = 110;
    s += dev(70, y - 40, 'pc', '社員の PC') + dev(70, y + 50, 'pc', '委託先の PC');
    s += dev(250, y, 'switch', 'ACC-2F', { sub: '入口' }) + dev(470, y, 'l3', 'CORE1') + dev(640, y, 'switch', 'SRV-SW1', { sub: '出口' });
    s += link(70, y - 40, 250, y, 24, 32) + link(70, y + 50, 250, y, 24, 32) + wire(282, y, 438, y, { c: 'k' }) + wire(502, y, 608, y, { c: 'k' });
    s += box(150, y - 92, 150, 26, 'SGT 10（Employees）', { c: 'b', size: 11.5 }) + box(150, y + 74, 150, 26, 'SGT 20（Contractors）', { c: 'b', size: 11.5 });
    s += t(250, y + 130, 'ISE が 802.1X の結果からグループを決め、入口で SGT を付ける', { size: 11.5, fill: C.sub, anchor: 'middle' });
    const rows = [['送信元 \\ 宛先', '財務サーバ（SGT 30）'], ['SGT 10（社員）', '許可'], ['SGT 20（委託先）', '拒否']];
    s += table(450, y + 70, [130, 130], rows, { rh: 26, size: 11.5, hl: (i, j) => j === 1 && i === 2 ? 'r' : j === 1 && i === 1 ? 'g' : null });
    s += t(450, y + 168, '出口の SRV-SW1 が SGACL を適用', { size: 11.5, fill: C.sub });
    return svg(720, y + 182, s, 'TrustSec とは');
  })();
  const tsProp = (() => {
    const P = panels(2, { dir: 'v', h: 160, heads: ['① インラインタギング: SGT をフレームに入れて次の機器に送る', '② SXP: SGT を扱えない機器は、IP アドレスと SGT の対応をピアに伝える'], tones: ['k', 'k'], arrow: false });
    let s = P.s;
    let y = P.ys[0] + 84;
    const A = [[110, 'switch', 'ACC-2F'], [380, 'l3', 'CORE1'], [620, 'switch', 'SRV-SW1']];
    s += row(y, A) + flow(y, A, 0, 1, 'フレームに SGT 20', 'b', { off: -18 }) + flow(y, A, 1, 2, 'フレームに SGT 20', 'b', { off: -18 });
    y = P.ys[1] + 84;
    const B = [[110, 'switch', 'ACC-OLD', 'SGT を扱えない'], [380, 'l3', 'CORE1'], [620, 'switch', 'SRV-SW1']];
    s += row(y, B) + flow(y, B, 0, 1, 'SXP: 10.2.0.57 = SGT 20', 'k', { off: -18, dash: true }) + flow(y, B, 1, 2, 'フレームに SGT 20', 'b', { off: -18 });
    s += t(380, y + 56, 'CORE1 が対応表で SGT を付ける', { size: 11.5, fill: C.sub, anchor: 'middle' });
    return svg(720, P.ys[1] + P.h + 8, s, 'SGT の伝え方');
  })();
  const msEx = (() => {
    let s = zone(20, 10, 270, 110, '本館', 'k') + zone(430, 10, 270, 110, '別棟 2', 'k');
    s += dev(170, 64, 'l3', 'CORE1', { sub: 'Te1/1/1' }) + dev(550, 64, 'switch', 'BLD2-SW1', { sub: 'Te1/1/1' }) + wire(202, 64, 518, 64, { c: 'b', w: 3 });
    s += t(360, 52, 'MACsec（PSK）', { size: 11.5, fill: C.blue, anchor: 'middle', bold: true });
    const V = ['#CORE1#show mka sessions interface Te1/1/1 detail', 'Status: SECURED - Secured MKA Session with MACsec', 'Key Server: YES', 'MKA Cipher Suite: GCM-AES-256', 'Live Peers List: 1 peer'];
    const y0 = 140, A = termAt(20, y0);
    s += term(20, y0, 500, V);
    s += termNums(A, V, [[[[1, 8, 15]], 1, 'g'], [[[2, 0, 15]], 2], [[[3, 18, 29]], 3], [[[4, 0, 23]], 4]], { x: 540 });
    s += t(20, y0 + termH(V.length) + 24, ['① SECURED が正常（Init のままなら CKN・CAK を見直す）　② この機器が鍵サーバ', '③ 暗号方式（両端で同じ）　④ 相手が見えている'], { size: 12 });
    return svg(720, y0 + termH(V.length) + 64, s, '使用例: 建物の間の光ファイバを MACsec で暗号化');
  })();

  L['sec-macsec'] = {
    lead: 'MACsec は、隣り合う 2 台の機器の間のリンクで、イーサネットのフレームを暗号化・改ざん検知する L2 の暗号化です（IEEE 802.1AE）。TrustSec は、利用者をグループ（SGT）に分け、グループの組み合わせで通信を許可・拒否する Cisco の仕組みです。'
      + '<ul class="lead-pts"><li>MACsec の鍵は MKA で決めます。両端で CKN と CAK をそろえます。</li><li>フレームが最大 32 バイト増えるので、MTU に余裕を持たせます。</li><li>TrustSec は入口で SGT を付け、出口で SGACL を適用します。グループは ISE が決めます。</li></ul>',
    secs: [
      S('MACsec とは', 'sec-macsec:1', msWhat, {
        need: '建物の間や共用部の配線は、フレームを傍受・改ざんされても気付けません。',
        what: 'MACsec は、ポートから出るフレームを暗号化し、入るフレームを復号する L2 の暗号化です（IEEE 802.1AE、Cisco の文書）。リンクごとに暗号化と復号を行います。',
        result: '① の配線の区間は暗号化されます。BLD2-SW1 の中では平文になり、次のリンクで暗号化し直します。端から端までの暗号化（② の IPsec）とは範囲が違います。',
        check: code('show macsec summary') + ' で、MACsec が動いている IF を見ます。',
      }),
      S('MACsec のフレーム', 'sec-macsec:2', msFrame, {
        need: 'MACsec を入れた後、小さいパケットは通るのに大きいパケットだけ落ちることがあります。',
        what: 'MACsec のフレームには、送信元 MAC アドレスの後に SecTAG（8〜16 バイト）が入り、データは暗号化され、最後に ICV（8〜16 バイト）が付きます。合計で最大 32 バイト増えます（Cisco の文書）。',
        result: 'リンクと経路上の機器の MTU に 32 バイトの増加を見込んでおけば、大きいパケットも落ちません。',
        check: code('show macsec interface Te1/1/1') + ' で暗号方式と ICV の長さを、' + code('show interfaces Te1/1/1') + ' で MTU を見ます。',
      }),
      S('MKA で鍵を決める', 'sec-macsec:3', msMka, {
        need: '暗号化の鍵を両端に手で入れて固定すると、鍵を変えるときに通信が止まります。',
        what: 'MKA（MACsec Key Agreement、IEEE 802.1X-2010）は、両端に設定した CAK（長期の鍵）と CKN（その名前）で相手を見つけ、鍵サーバ（Key Server の priority が小さい方）が SAK（暗号化に使う鍵）を作って配ります（Cisco の文書）。',
        result: 'CKN と CAK が一致すると Secured になります。一致しないと相手が見つからず Init のままで、暗号化されません。',
        check: code('show mka sessions') + ' の Status、' + code('show mka statistics') + ' のエラーのカウンタを見ます。',
      }, { cfg: [['CORE1・BLD2-SW1（同じ値）', ['key chain MKA-KEY macsec', ' key 01', '  cryptographic-algorithm aes-256-cmac', '  key-string <64 桁の 16 進数>', 'mka policy MKA-POL', ' macsec-cipher-suite gcm-aes-256', 'interface TenGigabitEthernet1/1/1', ' macsec network-link', ' mka policy MKA-POL', ' mka pre-shared-key key-chain MKA-KEY']]] }),
      S('TrustSec とは', 'sec-macsec:4', tsWhat, {
        need: '利用者の区分ごとに VLAN とアドレスの ACL を作ると、席やアドレスが変わるたびに ACL を書き直します。',
        what: 'TrustSec は、利用者や機器をセキュリティグループに分け、入口でパケットにグループの番号（SGT、16 ビット）を対応付け、出口の機器で送信元の SGT と宛先のグループの組み合わせで SGACL を適用します（Cisco TrustSec の設定ガイド）。グループは認証サーバ（ISE）が 802.1X の結果から決めます。',
        result: '委託先の PC はどの席・どのアドレスからでも、財務サーバへの通信を拒否されます。',
        check: '出口の機器で ' + code('show cts role-based permissions') + ' を実行し、SGACL のマトリクスを見ます。',
      }),
      S('SGT の伝え方', 'sec-macsec:5', tsProp, {
        need: '出口の機器が送信元の SGT を知らないと、SGACL を適用できません。',
        what: 'SGT を扱えるハードウェアの機器は、フレームに SGT を入れて次の機器に送ります（インラインタギング）。扱えない機器は、SXP で「IP アドレスと SGT の対応」をピアに伝えます（Cisco の設定ガイド）。',
        result: '② では CORE1 が SXP で受けた対応表から SGT を付け、その先はインラインタギングで運びます。',
        check: code('show cts role-based sgt-map all') + ' で、IP アドレスと SGT の対応を見ます。',
      }),
      S('使用例: 建物の間の光ファイバを MACsec で暗号化', 'sec-macsec:6', msEx, {
        need: '本館のコアスイッチ CORE1 と別棟のスイッチ BLD2-SW1 を結ぶ光ファイバを暗号化する構成です。',
        what: '両端の Te1/1/1 に同じ鍵チェーン（CKN 01 と CAK）と MKA のポリシーを設定し、' + code('macsec network-link') + ' を有効にします。',
        result: code('show mka sessions') + ' の Status が SECURED になり、建物の間のフレームは暗号化されます。',
        check: '①〜④ を出力で確かめます。',
      }),
    ],
    cmds: [
      ['show mka sessions [interface X detail]', 'Status（SECURED / Init）、鍵サーバ、暗号方式'],
      ['show macsec summary', 'MACsec が動いている IF'],
      ['show macsec interface X', '暗号方式、ICV の長さ、SA ごとのパケット数'],
      ['show mka statistics', 'エラーのカウンタ（SAK Cipher Mismatch など）'],
      ['show cts role-based permissions', 'SGACL のマトリクス'],
    ],
    pitfalls: [
      '両端で CKN か CAK が違い、Init のまま。',
      '両端で暗号方式が違う。',
      'MTU に 32 バイトの増加を見込まず、大きいパケットだけ落ちる。',
      'MACsec を端から端までの暗号化だと思い込む。',
      'TrustSec の経路の途中に SGT を扱えない機器があり、SXP も設定していない。',
    ],
  };

  // ================================================================ sec-copp
  const cpWhat = (() => {
    let s = '';
    s += box(220, 20, 300, 220, null, { c: 'w' }) + t(232, 40, 'HQ-R1', { size: 13, bold: true });
    s += box(250, 60, 240, 50, ['転送（データプレーン）', 'ハードウェアで処理'], { c: 'k', size: 12 });
    s += box(390, 170, 110, 50, ['CPU', '（制御プレーン）'], { c: 'b', size: 12 });
    s += box(250, 170, 110, 50, ['CoPP', '種類ごとに制限'], { c: 'g', size: 12, bold: true });
    s += arrow(40, 85, 248, 85, { c: 'k' }) + arrow(492, 85, 690, 85, { c: 'k' }) + t(60, 74, '通過する通信', { size: 11.5, fill: C.sub }) + t(560, 74, '次の機器へ', { size: 11.5, fill: C.sub });
    s += arrow(40, 195, 248, 195, { c: 'b' }) + t(40, 184, '自分宛て（BGP・SSH・ICMP）', { size: 11.5, fill: C.blue }) + arrow(362, 195, 388, 195, { c: 'b' });
    s += t(20, 266, ['CoPP は自分宛ての通信だけに適用する。通過する通信には適用しない（RFC 6192）。', 'フィルタは転送の側にあるので、制限した分は CPU に届かない。'], { size: 12 });
    return svg(720, 300, s, 'CoPP とは');
  })();
  const cpNo = (() => {
    const P = panels(2, { dir: 'v', h: 170, heads: ['① CoPP なし: 大量の ICMP で CPU が埋まり、OSPF の Hello を処理できず隣接が落ちる', '② CoPP あり: ICMP は 500 kbps を超えた分を破棄し、OSPF は処理される'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 90;
      s += dev(80, y - 30, 'cloud', 'インターネット') + dev(80, y + 40, 'l3', 'CORE1', { sub: 'OSPF' }) + dev(360, y, 'router', 'HQ-R1');
      s += link(80, y - 30, 360, y, 40, 30) + link(80, y + 40, 360, y, 32, 30);
      s += linkArrow(80, y - 30, 360, y, 40, 30, { c: 'r', off: -10 }) + t(220, y - 40, 'ICMP（大量）', { size: 11.5, fill: C.red, anchor: 'middle' });
      s += linkArrow(80, y + 40, 360, y, 32, 30, { c: 'k', off: 10 }) + t(210, y + 48, 'Hello', { size: 11.5, fill: C.sub, anchor: 'middle' });
      s += box(430, y - 30, 250, 60, i ? ['CPU 使用率 30%', 'OSPF の隣接は FULL のまま'] : ['CPU 使用率 100%', 'OSPF の隣接が落ちる（Dead）'], { c: i ? 'g' : 'r', size: 12 });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'CoPP がない場合とある場合');
  })();
  const cpClass = (() => {
    let s = '';
    const R = [['COPP-BGP', 'ISP 203.0.113.1 との BGP', '許可', 'g'], ['COPP-MGMT', '10.0.99.0/24 からの SSH・SNMP', '許可', 'g'], ['COPP-ICMP', 'ICMP', '500 kbps まで', 'b'], ['class-default', 'それ以外', '250 kbps まで', 'b']];
    s += box(20, 70, 120, 100, ['自分宛ての', 'パケット'], { c: 'k', size: 12 });
    R.forEach(([c, d, a, k], i) => {
      const y = 10 + i * 56;
      s += arrow(142, 120, 196, y + 20, { c: 'k' }) + box(200, y, 140, 40, c, { c: 'k', size: 12, bold: true }) + t(350, y + 25, d, { size: 11.5 });
      s += arrow(560, y + 20, 586, y + 20, { c: 'k' }) + box(590, y, 110, 40, a, { c: k, size: 12 });
    });
    s += t(20, 250, 'クラスの順に調べ、最初に一致したクラスの扱いを適用する。どれにも一致しないものは class-default。', { size: 12 });
    return svg(720, 270, s, 'クラスごとの扱い');
  })();
  const cpStep = (() => {
    const P = panels(3, { h: 170, heads: ['① 全部許可して数える', '② クラスを足す', '③ 既定を制限・破棄'], tones: ['k', 'k', 'g'] });
    let s = P.s;
    const body = [['class-default: 許可', '（カウンタで何が', '来ているかを見る）'], ['BGP・MGMT・OSPF・', 'NTP・ICMP のクラスを', '作る'], ['class-default を', '250 kbps に制限', '（漏れがないか確認後）']];
    body.forEach((b, i) => { s += t(P.xs[i] + P.w / 2, P.ys[i] + 70, b, { size: 12, anchor: 'middle' }); });
    s += t(20, 196, '最初から既定のクラスを破棄にすると、洗い出しに漏れた通信（NTP・RADIUS など）が止まる（RFC 6192 3.3 節）。', { size: 12 });
    return svg(720, 216, s, '段階的に入れる');
  })();
  const cpCnt = (() => {
    let s = '';
    const V = ['#HQ-R1#show policy-map control-plane', ' Control Plane', '  Service-policy input: COPP', '    Class-map: COPP-ICMP (match-any)', '      12045 packets, 963600 bytes', '      police:', '          cir 500000 bps, bc 15625 bytes', '        conformed 3120 packets, 249600 bytes; actions:', '          transmit', '        exceeded 8925 packets, 714000 bytes; actions:', '          drop'];
    const A = termAt(20, 10);
    s += term(20, 10, 470, V);
    s += termNums(A, V, [[[[3, 15, V[3].indexOf(' (')]], 1], [[[6, 10, V[6].indexOf(',')]], 2], [[[7, 8, V[7].indexOf(',')]], 3, 'g'], [[[9, 8, V[9].indexOf(',')]], 4, 'r']], { x: 510 });
    s += t(20, termH(V.length) + 34, ['① クラス　② 制限の速度（500 kbps）　③ 制限内で CPU に渡した数', '④ 超えて破棄した数。何回か実行して増え続けていれば、このクラスの通信が多い（出力は例）'], { size: 12 });
    return svg(720, termH(V.length) + 74, s, 'カウンタの読み方');
  })();
  const cpEx = (() => {
    let s = '';
    const y = 120;
    s += dev(360, y, 'router', 'HQ-R1', { sub: 'CoPP（policy-map COPP）' });
    s += dev(120, y - 60, 'cloud', 'ISP', { sub: 'BGP 203.0.113.1' }) + dev(120, y + 60, 'l3', 'CORE1', { sub: '社内 OSPF' }) + dev(620, y, 'server', '管理端末', { sub: '10.0.99.0/24' });
    s += link(120, y - 60, 360, y, 40, 30) + link(120, y + 60, 360, y, 32, 30) + link(360, y, 620, y, 30, 18);
    s += t(240, y - 66, 'BGP 許可・ICMP 制限', { size: 11.5, fill: C.blue, anchor: 'middle' }) + t(490, y - 12, 'SSH・SNMP 許可', { size: 11.5, fill: C.green, anchor: 'middle' });
    s += t(20, 262, ['インターネットから HQ-R1 宛ての ICMP や不明な通信が大量に来ても、500 kbps・250 kbps を超えた分は', 'CPU に届く前に破棄され、BGP・OSPF・SSH は続く。ピアや管理端末のアドレスを変えたら CoPP の ACL も直す。'], { size: 12 });
    return svg(720, 302, s, '使用例: インターネット接続ルータの CoPP');
  })();

  L['sec-copp'] = {
    lead: 'CoPP（Control Plane Policing）は、ルータ・スイッチ自身宛てのパケットを、CPU に渡す前に種類ごとに分け、許可・レート制限・破棄する機能です（RFC 6192）。'
      + '<ul class="lead-pts"><li>通過する通信には適用しません。通過する通信の攻撃は ACL・FW で止めます。</li><li>正当な自分宛ての通信（ルーティングプロトコル、管理、NTP など）を洗い出してクラスにします。</li><li>最初は全部許可して数え、漏れがないことを確かめてから既定のクラスを制限します。</li><li>Catalyst 9000 では既定で system-cpp-policy が適用されています。</li></ul>',
    secs: [
      S('CoPP とは', 'sec-copp:1', cpWhat, {
        need: 'ルータの制御プレーンはソフトウェアで動き、転送用のハードウェアより処理できる量が少ないです（RFC 6192 1 章）。',
        what: 'CoPP は、自分宛てのパケットを種類（クラス）ごとに分け、CPU に渡す量を制限する機能です。Cisco IOS では ' + code('control-plane') + ' に ' + code('service-policy input') + ' で policy-map を適用します。',
        result: '自分宛ての通信が大量に来ても、ルーティングプロトコルと管理のアクセスに CPU が残ります。',
        check: code('show policy-map control-plane') + ' で、クラスごとのカウンタを見ます。',
      }),
      S('CoPP がない場合', 'sec-copp:2', cpNo, {
        need: '自分宛ての大量のパケットで CPU が埋まると、OSPF・BGP の Hello やキープアライブを処理できず、隣接が落ちて経路が消えます。',
        what: 'CoPP で ICMP などのクラスにレートの上限を付けると、上限を超えた分は CPU に届く前に破棄されます。',
        result: '② では ICMP の大量の通信があっても CPU 使用率が上がらず、OSPF の隣接は FULL のままです。',
        check: '隣接が落ちたときは、' + code('show processes cpu sorted') + ' と CoPP の破棄の数を合わせて見ます。',
      }),
      S('クラスごとの扱い', 'sec-copp:3', cpClass, {
        need: '全部を同じように制限すると、正当な BGP や SSH まで落ちることがあります。',
        what: '自分宛ての正当な通信（BGP のピア、管理セグメントからの SSH・SNMP、OSPF、NTP など）を ACL でクラスに分け、許可するもの・レートを制限するもの（ICMP など）を決めます。残りは class-default で制限します（RFC 6192 3.1 節）。',
        result: 'ピアと管理端末からの通信は通り、それ以外は上限までに抑えられます。',
        check: code('show policy-map control-plane') + ' で、各クラスに想定どおりの通信が数えられているかを見ます。',
      }, { cfg: [['HQ-R1（要点。OSPF・NTP のクラスも同じ形で足す）', ['ip access-list extended COPP-BGP', ' permit tcp host 203.0.113.1 any eq bgp', ' permit tcp host 203.0.113.1 eq bgp any', 'class-map match-any COPP-BGP', ' match access-group name COPP-BGP', 'policy-map COPP', ' class COPP-BGP', ' class COPP-ICMP', '  police 500000 conform-action transmit exceed-action drop', ' class class-default', '  police 250000 conform-action transmit exceed-action drop', 'control-plane', ' service-policy input COPP']]] }),
      S('段階的に入れる', 'sec-copp:4', cpStep, {
        need: '洗い出しに漏れた通信があると、CoPP を入れた瞬間にその機能（時刻合わせ、認証など）が止まります。',
        what: 'RFC 6192 3.3 節は、最初は全部を許可して数え、クラスを足し、最後に既定のクラスを破棄（または制限）にする順を示しています。',
        result: '③ の前にカウンタで class-default に何が来ているかを見て、漏れていたプロトコルのクラスを足せます。',
        check: '② の段階で ' + code('show policy-map control-plane') + ' の class-default の数を見て、残りを調べます。',
      }),
      S('カウンタの読み方', 'sec-copp:5', cpCnt, {
        need: '制限を超えて破棄している通信があるかは、カウンタを見ないと分かりません。',
        what: code('show policy-map control-plane') + ' には、クラスごとに一致したパケット数と、police の conformed（制限内）と exceeded（超えた）の数が出ます。Catalyst 9000 では ' + code('show platform hardware fed switch active qos queue stats internal cpu policer') + ' でキューごとの Drop を見ます（Cisco の文書）。',
        result: '④ の exceeded が増え続けていれば、そのクラスの通信が上限を超えて来ています。',
        check: '何回か実行して、exceeded（Drop）が増え続けているかを見ます。',
      }),
      S('使用例: インターネット接続ルータの CoPP', 'sec-copp:6', cpEx, {
        need: '本社のインターネット接続ルータ HQ-R1 は、ISP と BGP、社内と OSPF、管理セグメントから SSH と SNMP を受けます。',
        what: 'BGP のピア・管理セグメント・OSPF をクラスで許可し、ICMP を 500 kbps、残りを 250 kbps に制限します。',
        result: 'インターネットから HQ-R1 宛ての通信が大量に来ても、BGP・OSPF・SSH は続きます。',
        check: 'ピアや管理端末のアドレスを変えたら、CoPP の ACL も直したかを確かめます。',
      }),
    ],
    cmds: [
      ['show policy-map control-plane', 'クラスごとの一致数、conformed と exceeded'],
      ['show platform hardware fed switch active qos queue stats internal cpu policer', 'Catalyst 9000 のキューごとの Drop'],
      ['show processes cpu sorted', 'CPU の使用率'],
    ],
    pitfalls: [
      '洗い出しに漏れたプロトコル（NTP・RADIUS など）が class-default で止まる。',
      'BGP のピアのアドレスを変えたのに CoPP の ACL を直さない。',
      'ICMP の上限を小さくし過ぎ、監視の ping が落ちる。',
      '通過する通信の攻撃を CoPP で止めようとする。',
      'Catalyst 9000 の system-cpp-policy のキューを無効にする。',
    ],
  };

  // ================================================================ dc-vswitch
  // 仮想化ホストの中身。x0,y0 は左上
  const host = (x0, y0, o = {}) => {
    let s = zone(x0, y0, 360, 230, o.name || 'ESX01（仮想化ホスト）', 'k');
    s += box(x0 + 20, y0 + 34, 90, 40, ['VM1', o.v1 || '業務'], { c: 'k', size: 11.5 }) + box(x0 + 130, y0 + 34, 90, 40, ['VM2', o.v2 || '業務'], { c: 'k', size: 11.5 }) + box(x0 + 240, y0 + 34, 100, 40, ['VM3', o.v3 || '管理'], { c: 'k', size: 11.5 });
    s += box(x0 + 20, y0 + 104, 200, 30, o.pg1 || 'ポートグループ「業務 VLAN 20」', { c: o.pc1 || 'b', size: 11 }) + box(x0 + 240, y0 + 104, 100, 30, o.pg2 || '「管理 VLAN 99」', { c: 'b', size: 11 });
    [65, 175].forEach(dx => { s += wire(x0 + dx, y0 + 74, x0 + dx, y0 + 104); }); s += wire(x0 + 290, y0 + 74, x0 + 290, y0 + 104);
    s += box(x0 + 20, y0 + 150, 320, 28, '仮想スイッチ（vSwitch0）', { c: 'k', size: 12, bold: true });
    s += wire(x0 + 120, y0 + 134, x0 + 120, y0 + 150) + wire(x0 + 290, y0 + 134, x0 + 290, y0 + 150);
    s += box(x0 + 60, y0 + 196, 90, 26, 'vmnic0', { c: 'k', size: 11.5 }) + box(x0 + 210, y0 + 196, 90, 26, 'vmnic1', { c: 'k', size: 11.5 });
    s += wire(x0 + 105, y0 + 178, x0 + 105, y0 + 196) + wire(x0 + 255, y0 + 178, x0 + 255, y0 + 196);
    return s;
  };
  // vmnic0・vmnic1 から SRV-SW1 の左の縁へ（線は名前の上を通さない）
  const uplinks = () => dev(580, 262, 'switch', 'SRV-SW1', { sub: 'Gi1/0/1・Gi1/0/2' })
    + wire(125, 232, 125, 270) + wire(125, 270, 548, 270) + wire(275, 232, 275, 256) + wire(275, 256, 548, 256);
  const vsWhat = (() => {
    let s = host(20, 10);
    s += uplinks();
    s += t(400, 292, 'トランク（VLAN 20・99）', { size: 11.5, fill: C.sub, anchor: 'middle' });
    s += t(400, 40, ['VM の仮想 NIC は仮想ポートにつながり、', 'ポートグループの設定（VLAN ID など）に従う。', '物理 NIC（vmnic）が仮想スイッチの', 'アップリンクになる。'], { size: 12 });
    return svg(720, 320, s, '仮想スイッチとは');
  })();
  const vsTag = (() => {
    const P = panels(3, { h: 236, heads: ['EST（VLAN ID 0）', 'VST（VLAN ID 1〜4094）', 'VGT（VLAN ID 4095）'], tones: ['k', 'b', 'k'], arrow: false });
    let s = P.s;
    const who = ['物理スイッチ', '仮想スイッチ', 'VM の OS'];
    const sw = ['アクセスポート', 'トランク', 'トランク'];
    P.xs.forEach((x, i) => {
      const y = P.ys[i] + 44, cx = x + P.w / 2;
      s += box(cx - 50, y, 100, 26, 'VM', { c: i === 2 ? 'b' : 'k', size: 11.5 }) + box(cx - 60, y + 50, 120, 26, '仮想スイッチ', { c: i === 1 ? 'b' : 'k', size: 11.5 }) + box(cx - 60, y + 100, 120, 26, '物理スイッチ', { c: i === 0 ? 'b' : 'k', size: 11.5 });
      s += wire(cx, y + 26, cx, y + 50) + wire(cx, y + 76, cx, y + 100);
      s += t(cx, y + 146, `タグを付ける: ${who[i]}`, { size: 11.5, anchor: 'middle', fill: C.blue });
      s += t(cx, P.ys[i] + P.h - 8, `物理スイッチ側: ${sw[i]}`, { size: 11, anchor: 'middle', fill: C.sub });
    });
    return svg(720, P.ys[0] + P.h + 8, s, 'VLAN のタグの付け方（vSphere）');
  })();
  const vsMis = (() => {
    const P = panels(2, { dir: 'v', h: 150, heads: ['① ポートグループに VLAN 30 を足したが、物理スイッチのトランクで許可していない', '② トランクの許可 VLAN に 30 を足す'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 80;
      s += box(40, y - 26, 170, 52, ['ESX01', 'ポートグループ VLAN 30'], { c: 'k', size: 12 }) + dev(400, y, 'switch', 'SRV-SW1') + dev(620, y, 'l3', 'CORE1', { sub: 'Vlan30 の GW' });
      s += wire(210, y, 368, y) + wire(432, y, 588, y);
      s += t(290, y + 44, i ? 'allowed vlan 20,30,99' : 'allowed vlan 20,99', { size: 11.5, anchor: 'middle', fill: i ? C.green : C.red, bold: true });
      s += i ? side(210, y, 588, y, { c: 'g', off: -14, trim: [6, 34] }) + t(400, y - 32, 'VLAN 30 のフレームが届く', { size: 11.5, fill: C.green, anchor: 'middle' }) : side(210, y, 368, y, { c: 'r', off: -14, trim: [6, 6], ng: true }) + t(290, y - 30, 'VLAN 30', { size: 11.5, fill: C.red, anchor: 'middle' });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'VLAN ID の食い違い');
  })();
  const vsNative = (() => {
    let s = '';
    const y = 70;
    s += box(40, y - 26, 190, 52, ['ESX01（VST）', 'ポートグループ VLAN 20'], { c: 'k', size: 12 }) + dev(480, y, 'switch', 'SRV-SW1', { sub: 'native vlan 20' }) + wire(230, y, 448, y);
    s += side(448, y, 230, y, { c: 'r', off: -14, trim: [6, 6], ng: true }) + t(340, y - 30, 'VLAN 20 はタグなしで送られる', { size: 11.5, fill: C.red, anchor: 'middle' });
    s += t(20, y + 70, ['物理スイッチはネイティブ VLAN（20）のフレームをタグなしで送る。VST のホストはタグなしのフレームを', '受け付けないので、VLAN 20 の VM に届かない（Broadcom KB 311540: VST でネイティブ VLAN は非対応）。', 'ネイティブ VLAN は、ポートグループで使わない VLAN にする。'], { size: 12 });
    return svg(720, y + 130, s, 'ネイティブ VLAN と VST');
  })();
  const vsTeam = (() => {
    const P = panels(2, { dir: 'v', h: 180, heads: ['① 発信元の仮想ポートに基づく振り分け: VM ごとに使うアップリンクが決まる', '② vmnic0 が切れる → VM1・VM3 の通信も vmnic1 へ'], tones: ['k', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 50;
      ['VM1', 'VM2', 'VM3'].forEach((n, k) => { s += box(40, y + k * 40, 80, 28, n, { c: 'k', size: 11.5 }); });
      s += box(330, y + 10, 100, 28, 'vmnic0', { c: i ? 'r' : 'k', size: 11.5 }) + box(330, y + 70, 100, 28, 'vmnic1', { c: 'k', size: 11.5 });
      s += dev(620, y + 54, 'switch', 'SRV-SW1');
      s += wire(430, y + 24, 588, y + 48, { c: i ? 'r' : 'k', dash: !!i }) + wire(430, y + 84, 588, y + 60);
      const map = i ? [1, 1, 1] : [0, 1, 0];
      map.forEach((u, k) => { s += arrow(122, y + 14 + k * 40, 326, y + 24 + u * 60, { c: i && k !== 1 ? 'g' : 'b', w: 1.4 }); });
      if (i) s += ng(510, y + 30);
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'チーミング');
  })();
  const vsEx = (() => {
    let s = host(20, 10);
    s += uplinks();
    const V = ['interface GigabitEthernet1/0/1', ' switchport mode trunk', ' switchport trunk allowed vlan 20,99', ' switchport nonegotiate', ' spanning-tree portfast trunk'];
    s += term(400, 20, 300, V, { size: 11 });
    s += t(20, 330, ['ポートグループの VLAN（20・99）とトランクの許可 VLAN をそろえる。DTP は止め、PortFast（トランク）にする。', 'チーミングは発信元の仮想ポートに基づく振り分け（既定）で、物理スイッチ側に EtherChannel は組まない。'], { size: 12 });
    return svg(720, 370, s, '使用例: 仮想化ホストとサーバ用スイッチ');
  })();

  L['dc-vswitch'] = {
    lead: '仮想スイッチは、仮想化ホストの中で動くソフトウェアの L2 スイッチです。仮想マシン（VM）を仮想ポートにつなぎ、ホストの物理 NIC を通して物理スイッチにつなぎます。ここでは VMware vSphere の標準スイッチの用語で書きます。'
      + '<ul class="lead-pts"><li>VM はポートグループの設定（VLAN ID など）に従います。</li><li>物理スイッチ側はトランクにし、ポートグループの VLAN を許可します。ネイティブ VLAN は使わない VLAN にします。</li><li>2 本以上の物理 NIC はチーミングで冗長化します。</li></ul>',
    secs: [
      S('仮想スイッチとは', 'dc-vswitch:1', vsWhat, {
        need: '「サーバのポートはつながっているが VM だけ通信できない」障害は、物理スイッチだけを見ても原因が分かりません。',
        what: '仮想スイッチは、ホストの中の VM の仮想 NIC を仮想ポートにつなぎ、物理 NIC（アップリンク）を通して外の物理スイッチにつなぐソフトウェアの L2 スイッチです。vSphere の標準スイッチは物理のイーサネットスイッチとほぼ同じように動きます（vSphere の文書）。',
        result: 'VM の VLAN はポートグループで決まり、物理スイッチのトランクを通って外に出ます。',
        check: '物理スイッチで ' + code('show mac address-table interface Gi1/0/1') + ' を実行し、VM の MAC アドレスが学習されているかを見ます。',
      }),
      S('VLAN のタグの付け方', 'dc-vswitch:2', vsTag, {
        need: 'タグを誰が付けるかで、物理スイッチ側のポートの設定（アクセスかトランクか）が変わります。',
        what: 'ポートグループの VLAN ID で決まります。0 は EST（物理スイッチが付ける）、1〜4094 は VST（仮想スイッチが付ける）、4095 は VGT（VM の OS が付ける）です（vSphere の文書）。',
        result: 'よく使う VST では、物理スイッチ側をトランクにし、ポートグループの VLAN を許可します。',
        check: 'vSphere Client でポートグループの VLAN ID を、物理スイッチで ' + code('show interfaces trunk') + ' を見ます。',
      }),
      S('VLAN ID の食い違い', 'dc-vswitch:3', vsMis, {
        need: 'ポートグループに VLAN を足しても、物理スイッチのトランクで許可していないと、その VLAN の VM だけ通信できません。',
        what: 'VST では、仮想スイッチが VLAN 30 のタグを付けて送ります。物理スイッチのトランクの許可 VLAN に 30 がなければ、そのフレームは破棄されます。',
        result: '② のように許可 VLAN に 30 を足すと、VLAN 30 の VM が GW まで届きます。',
        check: code('show interfaces trunk') + ' の Vlans allowed on trunk に、ポートグループの VLAN がすべてあるかを見ます。',
      }),
      S('ネイティブ VLAN と VST', 'dc-vswitch:4', vsNative, {
        need: '物理スイッチのネイティブ VLAN を業務の VLAN と同じにすると、その VLAN の VM だけ通信できません。',
        what: '物理スイッチはネイティブ VLAN のフレームをタグなしで送ります。VST ではネイティブ VLAN はサポートされず、タグなしで来たフレームをホストが受け付けません（Broadcom KB 311540）。',
        result: 'ネイティブ VLAN を、ポートグループで使わない VLAN にすれば起きません。',
        check: code('show interfaces trunk') + ' の Native vlan と、ポートグループの VLAN ID を見比べます。',
      }),
      S('チーミング', 'dc-vswitch:5', vsTeam, {
        need: '物理 NIC が 1 本だと、ケーブルやスイッチのポートの障害で VM がすべて止まります。',
        what: '仮想スイッチに 2 本以上の物理 NIC を付けると、チーミングで冗長化と振り分けができます。既定の「発信元の仮想ポートに基づいたルート」では、VM ごとに使うアップリンクが決まります。IP ハッシュは物理スイッチ側に EtherChannel が要ります（vSphere の文書、Broadcom KB）。',
        result: '② のように vmnic0 が切れると、その VM の通信は vmnic1 に移ります。切り替え時に物理スイッチへ通知して MAC アドレステーブルを更新させます（Notify Switches）。',
        check: 'vSphere Client で、アップリンクの有効・スタンバイとチーミングの方式を見ます。',
      }),
      S('使用例: 仮想化ホストとサーバ用スイッチ', 'dc-vswitch:6', vsEx, {
        need: '仮想化ホスト ESX01 の vmnic0・vmnic1 を、サーバ用スイッチ SRV-SW1 の Gi1/0/1・Gi1/0/2 につなぐ構成です。',
        what: 'ポートグループは業務 VLAN 20 と管理 VLAN 99。物理スイッチ側はトランクで 20・99 を許可し、DTP を止めて PortFast（トランク）にします（Broadcom KB の例）。',
        result: 'VLAN 20 と 99 の VM が通信でき、vmnic0 が切れても vmnic1 で続きます。',
        check: code('show interfaces trunk') + ' と ' + code('show mac address-table interface Gi1/0/1') + ' を見ます。',
      }),
    ],
    cmds: [
      ['show interfaces trunk', 'トランクの許可 VLAN とネイティブ VLAN（物理スイッチ）'],
      ['show mac address-table interface Gi1/0/1', 'VM の MAC アドレスが学習されているか'],
      ['esxcfg-vswitch -l', '仮想スイッチとポートグループの一覧（ESXi）'],
    ],
    pitfalls: [
      'ポートグループに VLAN を足したのに、物理スイッチのトランクの許可 VLAN に足していない。',
      '物理スイッチのネイティブ VLAN と同じ VLAN ID をポートグループに付ける。',
      'チーミングを IP ハッシュにしたのに物理スイッチ側に EtherChannel がない（またはその逆）。',
      '同じホストの VM どうしの通信を、物理スイッチのキャプチャで探す。',
    ],
  };

  // ================================================================ dc-vxlan
  // リーフ・スパイン。o.c: 線の色
  const fabric = (x0, y0, o = {}) => {
    const Sp = [[x0 + 220, y0 + 30], [x0 + 460, y0 + 30]], Lf = [[x0 + 120, y0 + 170], [x0 + 340, y0 + 170], [x0 + 560, y0 + 170]];
    let s = Sp.map(([x, y], i) => dev(x, y, 'l3', `SPINE${i + 1}`)).join('') + Lf.map(([x, y], i) => dev(x, y, 'l3', `LEAF${i + 1}`, { sub: o.subs ? o.subs[i] : '' })).join('');
    Sp.forEach(sp => Lf.forEach(lf => { s += wire(...fEnds(sp, lf), { c: o.c || 'k' }); }));
    return { s, Sp, Lf };
  };
  // スパインの名前の下から、リーフのアイコンの上の縁まで（名前の上を通さない）
  const fEnds = ([a, b], [c, d]) => [a, b + 40, c, d - 16];
  const fArrow = (from, to, o) => { const up = from[1] > to[1], [x1, y1, x2, y2] = up ? fEnds(to, from) : fEnds(from, to); o = Object.assign({}, o, { trim: up ? [4, 14] : [14, 4] }); return up ? side(x2, y2, x1, y1, o) : side(x1, y1, x2, y2, o); };
  const vxWhat = (() => {
    const P = panels(2, { dir: 'v', h: 270, heads: ['① VLAN をラックに延ばす: STP がリンクを塞ぎ、ループが DC 全体に広がりうる', '② VXLAN: L3 の網（OSPF・ECMP）の上で、LEAF の間に同じセグメントを作る'], tones: ['r', 'g'] });
    let s = P.s;
    let f = fabric(20, P.ys[0] + 40);
    s += f.s + t(560, P.ys[0] + 60, ['L2（VLAN 20）', 'STP でブロックされる', 'リンクがある'], { size: 11.5, fill: C.red });
    { const [x1, y1, x2, y2] = fEnds(f.Sp[1], f.Lf[0]); s += ng(x1 + (x2 - x1) * 0.72, y1 + (y2 - y1) * 0.72 - 10); }
    f = fabric(20, P.ys[1] + 40, { c: 'b', subs: ['VTEP', '', 'VTEP'] });
    s += f.s + t(560, P.ys[1] + 60, ['L3（OSPF）', '全リンクを ECMP で使う'], { size: 11.5, fill: C.blue });
    return svg(720, P.ys[1] + P.h + 8, s, 'VXLAN とは');
  })();
  const vxEncap = (() => {
    let s = '';
    s += pkt(20, 20, [['外側 Ethernet', 110, 'k', '14 バイト'], ['外側 IP', 100, 'k', 'VTEP → VTEP、20'], ['外側 UDP', 110, 'b', '宛先 4789、8'], ['VXLAN', 100, 'b', 'VNI 24 ビット、8'], ['内側の Ethernet フレーム（FCS なし）', 250]]);
    s += t(20, 96, ['外側の UDP の送信元ポートは、内側のヘッダのハッシュで決める（49152〜65535）。スパインは外側のヘッダで ECMP の', '経路を選ぶので、フローごとに経路が分かれる（RFC 7348 5 章）。', 'IPv4・外側の VLAN タグなしで 14 + 20 + 8 + 8 = 50 バイト増える。'], { size: 12 });
    return svg(720, 160, s, 'VXLAN のカプセル化');
  })();
  const vxFlood = (() => {
    let s = '';
    const f = fabric(20, 10, { subs: ['VTEP 10.255.0.1', 'VTEP 10.255.0.3', 'VTEP 10.255.0.2'] });
    s += f.s;
    s += dev(140, 300, 'server', 'サーバ A', { sub: '10.20.0.11' }) + dev(580, 300, 'server', 'サーバ B', { sub: '10.20.0.12' }) + wire(140, 228, 140, 278) + wire(580, 228, 580, 278);
    s += t(250, 262, ['① サーバ A の ARP（ブロードキャスト）を、', 'VNI に対応するマルチキャストのグループで', '全 VTEP に送る'], { size: 11.5, fill: C.blue });
    s += t(20, 386, ['② LEAF3 は受け取った VXLAN の内側の送信元 MAC アドレスと外側の送信元 IP（10.255.0.1）の対応を学習する。', '以後、サーバ A 宛てはフラッディングせず 10.255.0.1 に送る（RFC 7348 4 章、データプレーンでの学習）。'], { size: 12 });
    return svg(720, 426, s, 'データプレーンでの学習と BUM のフラッディング');
  })();
  const vxEvpn = (() => {
    const P = panels(2, { dir: 'v', h: 270, heads: ['① EVPN なし: 宛先が分からない間は、全 VTEP にフラッディングする', '② EVPN: LEAF3 がサーバ B の MAC/IP 経路を BGP で広告し、LEAF1 は先に知っている'], tones: ['k', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y0 = P.ys[i] + 40;
      const f = fabric(20, y0);
      s += f.s;
      if (!i) { s += fArrow(f.Lf[0], f.Sp[0], { c: 'r', off: 10, trim: [4, 4] }); [1, 2].forEach(k => { s += fArrow(f.Sp[0], f.Lf[k], { c: 'r', off: 10, trim: [4, 4] }); }); s += t(360, y0 + 222, 'ARP（ブロードキャスト）を LEAF2・LEAF3 の両方へ送る', { size: 11.5, fill: C.red, anchor: 'middle' }); }
      else { s += fArrow(f.Lf[2], f.Sp[1], { c: 'g', off: 10, trim: [4, 4] }) + fArrow(f.Sp[1], f.Lf[0], { c: 'g', off: 10, trim: [4, 4] }); s += t(360, y0 + 222, 'MAC/IP 経路: サーバ B の MAC・10.20.0.12、VNI 10020、次は 10.255.0.2', { size: 11.5, fill: C.green, anchor: 'middle' }); }
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'EVPN: MAC アドレスを BGP で配る');
  })();
  const vxMtu = (() => {
    const P = panels(2, { dir: 'v', h: 150, heads: ['① アンダーレイの MTU 1500: 内側 1500 バイトのフレーム + 50 = 1550 で通らない（ping は通る）', '② アンダーレイの MTU を 9216 などに上げる → 通る'], tones: ['r', 'g'] });
    let s = P.s;
    [0, 1].forEach(i => {
      const y = P.ys[i] + 84;
      const D = [[100, 'l3', 'LEAF1'], [360, 'l3', 'SPINE1', i ? 'MTU 9216' : 'MTU 1500'], [620, 'l3', 'LEAF3']];
      s += row(y, D);
      s += i ? flow(y, D, 0, 2, '1550 バイトの VXLAN', 'g', { off: -20 }) : side(132, y, 328, y, { c: 'r', off: -20, trim: [4, 4], ng: true }) + t(230, y - 34, '1550 バイトの VXLAN', { size: 11.5, fill: C.red, anchor: 'middle' });
    });
    return svg(720, P.ys[1] + P.h + 8, s, 'アンダーレイの MTU');
  })();
  const vxEx = (() => {
    let s = '';
    const f = fabric(20, 10, { subs: ['VTEP 10.255.0.1', '', 'VTEP 10.255.0.2'] });
    s += f.s;
    s += dev(140, 300, 'server', 'サーバ', { sub: '10.20.0.11' }) + dev(580, 300, 'server', 'サーバ', { sub: '10.20.0.12' }) + wire(140, 228, 140, 278) + wire(580, 228, 580, 278);
    s += t(240, 270, ['VLAN 20 ↔ VNI 10020', 'アンダーレイ: OSPF', 'EVPN: iBGP（SPINE がルートリフレクタ）'], { size: 12 });
    s += t(20, 386, ['LEAF1 は 10.20.0.12 の MAC アドレスを LEAF3 からの EVPN の MAC/IP 経路で知り、VTEP 10.255.0.2 宛ての', 'VXLAN で送る。2 台のサーバは同じ VLAN にいるように通信する。'], { size: 12 });
    return svg(720, 426, s, '使用例: リーフ・スパインの DC');
  })();

  L['dc-vxlan'] = {
    lead: 'VXLAN は、イーサネットのフレームを UDP で包み、L3 の網の上で L2 のセグメントを延ばすオーバーレイです（RFC 7348）。EVPN は、BGP で MAC アドレスを VTEP の間で広告する制御プレーンです（RFC 8365）。'
      + '<ul class="lead-pts"><li>セグメントは 24 ビットの VNI で区別し、約 1600 万作れます。</li><li>包む・ほどく端点を VTEP と呼びます（リーフのループバック）。</li><li>外側のヘッダで 50 バイト増えるので、アンダーレイの MTU を上げます。</li><li>DC のリーフ・スパインで使います。</li></ul>',
    secs: [
      S('VXLAN とは', 'dc-vxlan:1', vxWhat, {
        need: 'DC で VLAN を多くのラックに延ばすと、STP でリンクが塞がれて帯域を使えず、L2 のループが DC 全体に広がるおそれがあります。VLAN は 4094 個までです。',
        what: 'VXLAN は、L3 の網（アンダーレイ）の上に L2 のセグメント（オーバーレイ）を作ります。リーフの VTEP がフレームを包んで相手の VTEP に送ります（RFC 7348）。',
        result: 'リーフとスパインの間は L3 なので STP で塞がず、全リンクを ECMP で使えます。',
        check: 'NX-OS では ' + code('show nve peers') + ' で相手の VTEP を見ます。',
      }),
      S('VXLAN のカプセル化', 'dc-vxlan:2', vxEncap, {
        need: 'キャプチャや MTU の計算で、どのヘッダがどこに付くかが分からないと読めません。',
        what: '内側のフレームに、VXLAN ヘッダ（8 バイト、VNI）、外側の UDP（宛先 4789）、外側の IP（VTEP の間）、外側の Ethernet を付けます（RFC 7348 5 章）。',
        result: 'IPv4 では 50 バイト増えます。送信元ポートのハッシュで、フローごとに ECMP の経路が分かれます。',
        check: 'キャプチャで UDP 4789 を表示し、VXLAN ヘッダの VNI を見ます。',
      }),
      S('データプレーンでの学習', 'dc-vxlan:3', vxFlood, {
        need: 'VTEP は、宛先の MAC アドレスがどの VTEP の先にいるかを知らないと、どこに送るか決められません。',
        what: 'EVPN なしの VXLAN は、受け取った VXLAN の内側の送信元 MAC アドレスと外側の送信元 IP アドレスの対応を学習します。BUM（ブロードキャスト・宛先の分からないユニキャスト・マルチキャスト）は、VNI に対応するマルチキャストのグループで全 VTEP に送ります（RFC 7348 4 章）。',
        result: '最初の通信は全 VTEP にフラッディングされ、学習の後は相手の VTEP にだけ送ります。アンダーレイに PIM が要ります（rt-mcast）。',
        check: 'NX-OS では ' + code('show nve vni') + ' で、VNI ごとの BUM の扱いを見ます。',
      }),
      S('EVPN', 'dc-vxlan:4', vxEvpn, {
        need: 'フラッディングに頼る学習は、リーフの数とサーバの数が増えると BUM の量が増えます。',
        what: 'EVPN では、各 VTEP が自分につながる MAC アドレス（と IP アドレス）を BGP の MAC/IP 経路で広告します。VNI は経路のラベルの欄に、ネクストホップは VTEP のアドレスです。BUM を送る相手は IMET 経路で知らせます（RFC 8365）。',
        result: 'LEAF1 は通信が始まる前にサーバ B の場所を知っているので、フラッディングが減ります。全 VTEP で同じ VNI に同じルートターゲットを使います。',
        check: 'NX-OS では ' + code('show bgp l2vpn evpn') + ' で、MAC/IP 経路と IMET 経路を見ます。',
      }),
      S('アンダーレイの MTU', 'dc-vxlan:5', vxMtu, {
        need: 'ping は通るのに、大きいファイルの転送だけ止まることがあります。',
        what: 'VTEP は VXLAN のパケットを分割してはいけません（RFC 7348 4.3 節）。アンダーレイの MTU が内側のフレーム + 50 バイトより小さいと、大きいパケットは届きません。RFC は物理の MTU を大きくすることを推奨しています。',
        result: '② のようにアンダーレイの MTU を上げると、1500 バイトのフレームを包んだ VXLAN も通ります。',
        check: 'VTEP の間で ' + code('ping 10.255.0.2 source loopback0 df-bit packet-size 1550') + ' のように、大きいパケットが通るかを確かめます。',
      }),
      S('使用例: リーフ・スパインの DC', 'dc-vxlan:6', vxEx, {
        need: 'リーフ 3 台・スパイン 2 台の DC で、LEAF1 と LEAF3 のサーバを同じ VLAN 20 に入れる構成です。',
        what: 'VLAN 20 を VNI 10020 に対応付け、アンダーレイは OSPF、EVPN は iBGP（スパインがルートリフレクタ）にします。',
        result: 'LEAF1 は EVPN で LEAF3 のサーバの MAC アドレスを知り、VTEP 10.255.0.2 宛ての VXLAN で送ります。',
        check: code('show nve peers') + '・' + code('show bgp l2vpn evpn') + '・アンダーレイの大きい ping を確かめます。',
      }),
    ],
    cmds: [
      ['show nve peers', '相手の VTEP と状態（NX-OS）'],
      ['show nve vni', 'VNI と VLAN の対応、BUM の扱い'],
      ['show bgp l2vpn evpn', 'EVPN の経路（MAC/IP、IMET）'],
      ['ping … df-bit packet-size 1550', 'アンダーレイで大きいパケットが通るか'],
    ],
    pitfalls: [
      'アンダーレイの MTU を上げず、大きいパケットだけ通らない。',
      'VTEP ごとに VLAN と VNI の対応が違う。',
      'EVPN のルートターゲットが VTEP の間で一致しない。',
      'VTEP のループバックの経路をアンダーレイで広告していない。',
      'BUM をマルチキャストで送るのに、アンダーレイで PIM を動かしていない。',
    ],
  };

  NW.addLearn(L);
})();
