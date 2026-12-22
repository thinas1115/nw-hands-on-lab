// スキルツリー Lv3 の空の節を埋める新しいスキルの教材（Issue #135）。
// 中身は docs/research/ の調査メモ（sec-saas・ts-secinc）。
// 図は「図にする動作」の 1 項目に 1 枚で、節に memo: '<スキルID>:<番号>' を書く（tools/memo_figs.js）。
(function () {
  const { svg, t, box, line, wire, arrow, side, dev, table, seq, term, termH, termAt, termMark, termNums, panels, zone, ng, ok, C } = NW.K;
  const S = (h, memo, fig, body, o = {}) => Object.assign({ h, memo, fig, body: NW.body4(body, h) }, o);
  const code = s => `<code>${s}</code>`;
  const L = {};
  const HW = { router: 30, switch: 32, l3: 32, fw: 28, pc: 22, server: 18, cloud: 44, isp: 44, phone: 24, ap: 24 };
  const cl = (k, d) => k === 'cloud' || k === 'isp' ? (d < 0 ? 44 : 38) : HW[k];
  const FC = { b: C.blue, g: C.green, r: C.red, k: C.sub };
  // 横一列の機器と、その間のケーブル。devs = [[x, kind, name, sub], ...]
  const row = (y, devs, o = {}) => {
    let s = devs.map(([x, k, n, sub]) => dev(x, y, k, n, { sub })).join('');
    for (let i = 0; i + 1 < devs.length; i++) { const [x1, k1] = devs[i], [x2, k2] = devs[i + 1]; s += wire(x1 + cl(k1, 1), y, x2 - cl(k2, -1), y, { c: (o.c || [])[i] || 'k', dash: (o.dash || [])[i] }); }
    return s;
  };
  // devs[i] から devs[j] への、ケーブルと平行な矢印と文字。off 負は上、正は下
  const flow = (y, devs, i, j, label, c = 'b', o = {}) => {
    const [x1, k1] = devs[i], [x2, k2] = devs[j], d = x2 > x1 ? 1 : -1;
    const off = o.off ?? -18;
    return side(x1 + d * cl(k1, d), y, x2 - d * cl(k2, -d), y, Object.assign({ c, trim: [4, 4] }, o, { off: off * d })) + (label ? t((x1 + x2) / 2, y + off + (off < 0 ? -8 : 18), label, { size: 11.5, anchor: 'middle', fill: FC[c] }) : '');
  };

  // ================================================================ sec-saas
  const saasWhat = (() => {
    const P = panels(2, { dir: 'v', h: 220, heads: ['① 全拠点の通信を本社に集める（ヘアピン）', '② SaaS の宛先だけ拠点から直接出す（ローカルブレイクアウト）'], tones: ['k', 'g'] });
    let s = P.s, y = P.ys[0] + 96;
    const A = [[60, 'pc', '拠点の PC'], [180, 'router', 'BR12'], [320, 'cloud', 'WAN'], [470, 'fw', '本社 FW', 'プロキシ'], [630, 'cloud', 'インターネット', 'Microsoft 365']];
    s += row(y, A);
    s += flow(y, A, 0, 4, 'Teams・Outlook も、ほかの Web も本社を往復する', 'b', { off: -30 });
    s += t(360, y + 84, '本社の回線とプロキシに全拠点の通信が集まり、遅延が増える', { size: 11.5, anchor: 'middle', fill: C.sub });
    y = P.ys[1] + 80;
    const B = [[60, 'pc', '拠点の PC'], [180, 'fw', 'BR12-FW'], [320, 'cloud', 'WAN'], [470, 'fw', '本社 FW', 'プロキシ'], [630, 'cloud', 'インターネット']];
    s += row(y, B);
    s += flow(y, B, 1, 4, 'ほかの Web は本社のプロキシへ', 'b', { off: -26 });
    s += dev(430, y + 96, 'cloud', 'インターネット', { sub: 'Microsoft 365' }) + wire(180, y + 38, 180, y + 96, { c: 'k' }) + wire(180, y + 96, 386, y + 96, { c: 'k' });
    s += line(196, y + 42, 196, y + 80, { c: 'g', arrow: false }) + arrow(196, y + 80, 378, y + 80, { c: 'g' }) + t(290, y + 70, 'Optimize の宛先だけ直接', { size: 11.5, fill: C.green, bold: true, anchor: 'middle' });
    return svg(720, P.ys[1] + P.h + 8, s, 'SaaS 向けの出口: 本社に集めるか、拠点から出すか');
  })();
  const saasCat = (() => {
    let s = '';
    const R = [['Optimize', '直接出す（拠点の出口）', 'g', ['Exchange Online（一覧の ID 1）', 'Teams のメディア（ID 11）']], ['Allow', '直接出す、またはプロキシで処理を迂回', 'g', ''], ['Default', 'ほかの Web と同じくプロキシへ', 'k', 'IP アドレスは公開されていない']];
    R.forEach(([a, b, c, ex], i) => {
      const y = 20 + i * 70;
      s += box(20, y, 120, 44, a, { c: 'b', bold: true, size: 13 }) + arrow(142, y + 22, 196, y + 22, { c: 'k' }) + box(200, y, 260, 44, b, { c, size: 12 });
      if (ex) s += t(476, y + (Array.isArray(ex) ? 18 : 26), ex, { size: 11, fill: C.sub });
    });
    s += box(20, 234, 680, 46, ['Optimize と Allow の宛先には、プロキシの TLS Break and Inspect とプロキシ認証を使わない', '（Microsoft「Managing Microsoft 365 endpoints」: この 2 つの分類とは互換性がない）'], { c: 'r', size: 11.5 });
    return svg(720, 290, s, 'Microsoft 365 の宛先の分類と扱い');
  })();
  const saasPac = (() => {
    let s = '';
    const V = ['function FindProxyForURL(url, host) {', '  if (host == "outlook.office365.com" ||', '      host == "outlook.office.com")', '    return "DIRECT";', '  return "PROXY proxy.example.jp:8080";', '}'];
    s += term(20, 10, 420, V);
    const A = termAt(20, 10);
    s += termNums(A, V, [[[[0, 9, 24]], 1], [[[1, 6, 10], [2, 6, 10]], 2], [[[3, 4, 19]], 3, 'g'], [[[4, 4, 37]], 4]], { x: 450 });
    const y0 = 10 + termH(V.length) + 30;
    s += box(20, y0, 150, 44, ['ブラウザ', 'URL ごとに呼ぶ'], { c: 'k', size: 11.5 }) + arrow(172, y0 + 22, 222, y0 + 22, { c: 'k' });
    s += box(226, y0, 200, 44, ['host は', 'outlook.office365.com か'], { c: 'b', size: 11.5 });
    s += arrow(428, y0 + 14, 488, y0 - 6, { c: 'g' }) + box(492, y0 - 26, 208, 40, 'DIRECT（拠点の出口へ）', { c: 'g', size: 11.5 });
    s += arrow(428, y0 + 30, 488, y0 + 50, { c: 'k' }) + box(492, y0 + 32, 208, 40, 'PROXY（本社のプロキシへ）', { c: 'k', size: 11.5 });
    s += t(20, y0 + 96, ['① ブラウザが URL ごとに呼ぶ関数　② 宛先のホスト名で分ける　③ DIRECT はプロキシを通さない', '④ それ以外はプロキシ。"PROXY a:8080; DIRECT" のようにセミコロンで並べると左から順に試す'], { size: 11.5 });
    return svg(720, y0 + 134, s, 'PAC ファイルの判定');
  })();
  const saasTls = (() => {
    const P = panels(2, { dir: 'v', h: 176, heads: ['① CONNECT: プロキシはトンネルとして中継する（中身は見ない）', '② TLS Break and Inspect: プロキシが TLS を終端して復号する'], tones: ['k', 'r'] });
    let s = P.s;
    const act = [['PC', 110], ['プロキシ', 270], ['サーバ', 600]];
    s += seq(act, [['PC', 'プロキシ', 'CONNECT サーバ:443', 'b'], ['プロキシ', 'PC', '200（以後はトンネル）', 'k'], ['PC', 'サーバ', 'TLS（PC とサーバで暗号化）', 'g']], { y: P.ys[0] + 40, gap: 34 });
    s += seq(act, [['PC', 'プロキシ', 'TLS（プロキシの証明書）', 'r'], ['プロキシ', 'プロキシ', '復号して検査・認証', 'r'], ['プロキシ', 'サーバ', 'TLS（張り直す）', 'r']], { y: P.ys[1] + 40, gap: 34 });
    return svg(720, P.ys[1] + P.h + 8, s, '明示プロキシの HTTPS: CONNECT と TLS Break and Inspect');
  })();
  const saasDns = (() => {
    const P = panels(2, { dir: 'v', h: 190, heads: ['① 名前を本社の DNS（本社の出口）で引く → 本社に近い入口 A', '② 名前を拠点の出口で引く → 拠点に近い入口 B'], tones: ['r', 'g'] });
    let s = P.s;
    const act = (d) => [['拠点の PC', 90], [d, 240], ['入口 A', 470], ['入口 B', 630]];
    const near = y => t(476, y + 44, '本社の近く', { size: 11, fill: C.sub }) + t(636, y + 44, '拠点の近く', { size: 11, fill: C.sub });
    s += seq(act('本社の DNS'), [['拠点の PC', '本社の DNS', '名前を問い合わせ', 'b'], ['本社の DNS', '拠点の PC', '入口 A のアドレス', 'k'], ['拠点の PC', '入口 A', '遠い入口に接続', 'r']], { y: P.ys[0] + 40, gap: 36 }) + near(P.ys[0] + 40);
    s += seq(act('拠点の DNS'), [['拠点の PC', '拠点の DNS', '名前を問い合わせ', 'b'], ['拠点の DNS', '拠点の PC', '入口 B のアドレス', 'k'], ['拠点の PC', '入口 B', '近い入口に接続', 'g']], { y: P.ys[1] + 40, gap: 36 }) + near(P.ys[1] + 40);
    return svg(720, P.ys[1] + P.h + 8, s, 'DNS を引く場所と、つながる入口');
  })();
  const saasFw = (() => {
    const P = panels(2, { dir: 'v', h: 160, heads: ['① PAC で DIRECT にしたが、拠点の FW に許可がない', '② PAC の DIRECT と FW の許可をそろえる'], tones: ['r', 'g'] });
    let s = P.s;
    const D = [[90, 'pc', '拠点の PC'], [330, 'fw', 'BR12-FW'], [590, 'cloud', 'インターネット', 'Exchange Online']];
    let y = P.ys[0] + 84;
    s += row(y, D) + side(90 + 22, y, 330 - 28, y, { c: 'r', off: -18, trim: [4, 30], ng: true }) + t(200, y - 30, 'DIRECT（TCP 443）', { size: 11.5, anchor: 'middle', fill: C.red });
    s += t(330, y + 60, '拒否のログ: 宛先 52.96.0.0/14 の TCP 443', { size: 11.5, anchor: 'middle', fill: C.red });
    y = P.ys[1] + 84;
    s += row(y, D, { c: ['g', 'g'] }) + flow(y, D, 0, 2, 'DIRECT（TCP 443）→ 許可', 'g', { off: -22 });
    s += t(330, y + 60, 'FW: 52.96.0.0/14 などへの TCP 443・80、UDP 443 を許可（一覧の ID 1）', { size: 11.5, anchor: 'middle', fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, 'PAC の DIRECT と FW の許可');
  })();
  const saasEx = (() => {
    let s = zone(20, 10, 300, 140, '拠点 BR12', 'k') + zone(20, 180, 680, 130, '本社', 'k');
    const y1 = 80, y2 = 250;
    s += row(y1, [[70, 'pc', 'PC', '10.12.0.21'], [230, 'fw', 'BR12-FW', 'PPPoE']]);
    s += dev(600, y1, 'cloud', 'インターネット', { sub: 'Microsoft 365' }) + wire(258, y1, 556, y1, { c: 'g' });
    s += side(258, y1, 556, y1, { c: 'g', off: -16, trim: [6, 6] }) + t(410, y1 - 26, 'Exchange・Teams のメディア（直接）', { size: 11.5, anchor: 'middle', fill: C.green });
    s += row(y2, [[230, 'cloud', 'WAN'], [420, 'server', 'プロキシ', 'proxy.example.jp:8080'], [600, 'fw', '本社 FW']]);
    s += wire(230, y1 + 52, 230, y2 - 16, { c: 'k' }) + wire(600, y2 - 20, 600, y1 + 52, { c: 'k' });
    s += arrow(214, y1 + 56, 214, y2 - 22, { c: 'b' }) + side(274, y2, 402, y2, { c: 'b', off: -16, trim: [4, 4] }) + side(438, y2, 572, y2, { c: 'b', off: -16, trim: [4, 4] }) + arrow(616, y2 - 24, 616, y1 + 56, { c: 'b' }) + t(415, y2 - 44, 'ほかの Web: WAN → プロキシ → 本社 FW', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(20, 336, ['拠点の PC は PAC で Exchange を DIRECT にし、Teams のメディアは UDP 3478〜3481 で直接送る。', '拠点の FW は Optimize の宛先だけを許可し、拠点の DNS も拠点の出口から名前を引く。'], { size: 11.5 });
    return svg(720, 376, s, '使用例: 拠点 BR12 のローカルブレイクアウト');
  })();

  L['sec-saas'] = {
    lead: 'SaaS 向けの出口の設計は、Microsoft 365 などのクラウドのサービスへの通信を、ほかのインターネット向けの通信と分けて扱い、拠点から直接出す（ローカルブレイクアウト）か、本社のプロキシを通すかを宛先ごとに決めることです。'
      + '<ul class="lead-pts"><li>宛先は SaaS の事業者が公開する一覧（Microsoft 365 は Optimize / Allow / Default の分類）で決めます。</li><li>振り分けは PAC ファイル（アプリ側）か、拠点の FW・SD-WAN の宛先リスト（ネットワーク側）で行います。</li><li>DIRECT にした宛先は、拠点の FW でも許可します。</li><li>名前の解決も拠点の近くで行います。</li></ul>',
    secs: [
      S('SaaS 向けの出口とは', 'sec-saas:1', saasWhat, {
        need: '全拠点のインターネット向けの通信を本社に集めると、Teams や Outlook の通信も本社の回線とプロキシを往復し、遅延と輻輳で音声や映像が途切れます。',
        what: 'SaaS 向けの出口の設計は、SaaS の宛先だけを拠点のインターネット回線から直接出し（ローカルブレイクアウト）、ほかの Web は従来どおり本社のプロキシを通す、という分け方を決めることです（Microsoft「Microsoft 365 network connectivity principles」）。',
        result: 'SaaS の通信は拠点から最短で出て、本社の回線とプロキシの負荷も減ります。ほかの Web には URL のフィルタとログが残ります。',
        check: '拠点の PC で ' + code('tracert -d') + ' を実行し、SaaS の宛先への最初の経路が拠点の FW から出ていることを見ます。',
      }),
      S('宛先の分類と扱い', 'sec-saas:2', saasCat, {
        need: 'SaaS の宛先は数が多く、どれを直接出し、どれをプロキシで検査してよいかを自分で決めるのは困難です。',
        what: 'Microsoft 365 は宛先ごとに Optimize / Allow / Default の分類を公開しています（IP Address and URL Web Service）。Optimize と Allow は直接出すか、プロキシでも処理を迂回し、Default はほかの Web と同じに扱います。',
        result: '直接出す宛先を一覧から機械的に決められます。一覧は変わるので、定期的に取り込み直します。',
        check: '取り込んだ一覧の版（Web Service の version）を記録し、PAC・FW・プロキシが同じ版か確かめます。',
      }),
      S('PAC ファイルで振り分ける', 'sec-saas:3', saasPac, {
        need: 'ブラウザにプロキシを 1 つ設定しただけでは、宛先ごとに直接出すかどうかを分けられません。',
        what: 'PAC ファイルは JavaScript の関数 ' + code('FindProxyForURL(url, host)') + ' で、ブラウザが URL ごとに呼び、戻り値の ' + code('DIRECT') + ' か ' + code('PROXY host:port') + ' に従います（MDN「Proxy Auto-Configuration (PAC) file」）。Microsoft は一覧から PAC を作るスクリプト Get-PacFile を公開しています。',
        result: '図の例では outlook.office365.com と outlook.office.com は DIRECT、それ以外は proxy.example.jp:8080 を通ります。',
        check: 'PAC に従うのは、PAC を読むアプリだけです。Teams のメディアのように IP アドレスとポートだけで示される宛先は、FW と経路で扱います。',
      }),
      S('CONNECT と TLS の検査', 'sec-saas:4', saasTls, {
        need: 'プロキシで HTTPS の中身を検査すると、SaaS のアプリが接続できない、または遅くなることがあります。',
        what: 'ブラウザは明示プロキシに ' + code('CONNECT 宛先:443') + ' を送り、2xx の応答の後はプロキシがトンネルとして中継します（MDN「CONNECT」、RFC 9110）。中身を検査するには、プロキシが TLS を終端して復号します（TLS Break and Inspect）。',
        result: 'Microsoft は Optimize と Allow の宛先に TLS Break and Inspect とプロキシ認証を使わないよう求めています。この宛先はトンネルのまま通すか、直接出します。',
        check: '本社のプロキシのアクセスログで、Optimize・Allow の宛先が復号・認証の対象から外れているかを見ます。',
      }),
      S('名前を引く場所', 'sec-saas:5', saasDns, {
        need: '拠点から直接出しても、名前を本社の DNS で引くと、本社に近い入口のアドレスが返り、遠い入口に接続します。',
        what: 'SaaS の DNS は、問い合わせた場所に近い入口のアドレスを返します。Microsoft はローカルの DNS とローカルの出口を一緒に実装するよう求めています。',
        result: '拠点の出口で名前を引くと、拠点に近い入口 B のアドレスが返り、拠点から近い入口に接続します。',
        check: '拠点の PC で ' + code('nslookup outlook.office365.com') + ' を実行し、使っている DNS サーバと返るアドレスを見ます。',
      }),
      S('PAC と FW の許可をそろえる', 'sec-saas:6', saasFw, {
        need: 'PAC で DIRECT にしても、拠点の FW がその宛先を許可していなければ、通信は拠点の FW で拒否されます。',
        what: 'PAC で DIRECT にした宛先の IP アドレスへの通信は、出口の FW でも許可しておきます（Microsoft「Managing Microsoft 365 endpoints」）。宛先の IP アドレスとポートは一覧（Microsoft 365 URLs and IP address ranges）で引きます。',
        result: 'PAC と FW の両方を同じ一覧の版で変えると、DIRECT の通信が拠点の出口から出ます。',
        check: '拠点の FW の拒否のログに、Microsoft 365 の宛先（52.96.0.0/14 など）が出ていないかを見ます。',
      }),
      S('使用例: 拠点 BR12 のローカルブレイクアウト', 'sec-saas:7', saasEx, {
        need: '本社のプロキシと回線を残したまま、Microsoft 365 の通信だけを拠点から出したい構成です。',
        what: '拠点に PPPoE の回線と BR12-FW を置き、Exchange は PAC で DIRECT、Teams のメディアは UDP で直接送ります。BR12-FW は Optimize の宛先だけを許可し、ほかのインターネット向けは拒否します。',
        result: 'Exchange と Teams の会議は拠点から直接出て、ほかの Web は WAN を通って本社のプロキシから出ます。',
        check: '拠点の FW のセッションとログ、本社のプロキシのアクセスログに Exchange の宛先が残っていないことを見ます。',
      }),
    ],
    cmds: [
      ['nslookup outlook.office365.com', '使っている DNS サーバと、返る入口のアドレス（端末）'],
      ['tracert -d &lt;宛先&gt;', 'どの出口から出ているか（端末）'],
      ['FW のセッション・拒否のログ', 'DIRECT の宛先が許可されているか（拠点の FW）'],
      ['プロキシのアクセスログ', 'DIRECT にした宛先が残っていないか（本社）'],
    ],
    pitfalls: [
      'PAC だけを変えて、拠点の FW に DIRECT の宛先の許可を入れない。',
      'URL でしか示されない宛先を、IP アドレスの一覧だけで扱って落とす。',
      '宛先の一覧を一度取り込んだまま更新しない。',
      'Optimize・Allow の宛先にプロキシの TLS 復号や認証を掛けたまま、品質の問題を回線のせいにする。',
      '名前の解決を本社の DNS のままにして、拠点から出しているのに遠い入口につながる。',
    ],
  };

  // ================================================================ ts-secinc
  const secWhat = (() => {
    let s = '';
    const B = [['準備', 'Govern・Identify・Protect', 'k'], ['検知と分析', 'Detect', 'b'], ['封じ込め・根絶・復旧', 'Respond・Recover', 'b'], ['事後の活動', 'Identify（改善）', 'k']];
    B.forEach(([a, b, c], i) => { const x = 20 + i * 172; s += box(x, 40, 156, 54, [a, b], { c, size: 11.5 }); if (i < 3) s += arrow(x + 158, 67, x + 170, 67, { c: 'k' }); });
    s += line(450, 96, 290, 98, { c: 'k', via: [[450, 120], [290, 120]] }) + t(370, 138, '根絶の途中で検知と分析に戻ることがある', { size: 11, anchor: 'middle', fill: C.sub });
    s += t(20, 24, 'NIST SP 800-61 Rev. 2 の 4 段階（下段は Rev. 3 で対応付けた CSF 2.0 の機能）', { size: 11.5, bold: true });
    s += box(192, 160, 328, 70, ['ネットワークの担当が受け持つ部分', '検知と分析: ログ・フローから通信と端末を特定', '封じ込め: FW で宛先を拒否・端末を隔離 VLAN へ'], { c: 'b', size: 11.5 });
    return svg(720, 244, s, 'セキュリティインシデントの対応の流れ');
  })();
  const fwLog = '%ASA-6-302013: Built outbound TCP connection 7712345 for';
  const fwLog2 = '  outside:198.51.100.66/443 (198.51.100.66/443) to';
  const fwLog3 = '  inside:10.3.0.57/52114 (203.0.113.10/52114)';
  const secTrace = (() => {
    let s = '', y = 10;
    const blk = (lines, mk, lab, sub) => {
      const A = termAt(20, y);
      let r = term(20, y, 470, lines) + mk(A);
      r += t(530, y + 26, lab, { size: 11.5, bold: true, fill: C.blue }) + (sub ? t(530, y + 44, sub, { size: 11, fill: C.sub }) : '');
      y += termH(lines.length) + 30;
      return r;
    };
    const F = ['#FW01# show logging | include 198.51.100.66', fwLog, fwLog2, fwLog3];
    s += blk(F, A => termNums(A, F, [[[[3, 9, 18]], 1]], { x: 496 }), '社内の IP: 10.3.0.57', 'inside の NAT の前のアドレス');
    s += arrow(255, y - 28, 255, y - 4, { c: 'b' });
    const R = ['#CORE1# show ip arp 10.3.0.57', 'Internet  10.3.0.57   12   00aa.bb12.3457  ARPA   Vlan30'];
    s += blk(R, A => termNums(A, R, [[[[1, R[1].indexOf('00aa'), R[1].indexOf('00aa') + 14]], 2]], { x: 496 }), 'MAC: 00aa.bb12.3457', 'L3 の機器の ARP の表');
    s += arrow(255, y - 28, 255, y - 4, { c: 'b' });
    const M = ['#CORE1# show mac address-table address 00aa.bb12.3457', '  30    00aa.bb12.3457    DYNAMIC     Gi1/0/24'];
    s += blk(M, A => termNums(A, M, [[[[1, M[1].indexOf('Gi'), M[1].indexOf('Gi') + 9]], 3]], { x: 496 }), 'CORE1 の Gi1/0/24', 'その先は CDP で ACC-3F と分かる');
    s += arrow(255, y - 28, 255, y - 4, { c: 'b' });
    const N = ['#ACC-3F# show mac address-table address 00aa.bb12.3457', '  30    00aa.bb12.3457    DYNAMIC     Gi1/0/14'];
    s += blk(N, A => termNums(A, N, [[[[1, N[1].indexOf('Gi'), N[1].indexOf('Gi') + 9]], 4]], { x: 496 }), '端末は ACC-3F の Gi1/0/14');
    return svg(720, y - 10, s, '通信の相手から端末のポートまでたどる');
  })();
  const secNat = (() => {
    const P = panels(2, { dir: 'v', h: 180, heads: ['① 通報のアドレス（NAT の後）からは、社内の端末が分からない', '② FW のログの inside のアドレス（NAT の前）で探す'], tones: ['r', 'g'] });
    let s = P.s;
    const D = [[80, 'pc', '社内の端末', '10.3.0.0/16'], [300, 'fw', 'FW01', 'NAPT'], [470, 'cloud', 'インターネット'], [640, 'server', 'C2', '198.51.100.66']];
    let y = P.ys[0] + 84;
    s += row(y, D) + flow(y, D, 1, 3, '送信元 203.0.113.10', 'k', { off: -22 });
    s += t(190, y + 70, '社内に 203.0.113.10 の端末はない', { size: 11.5, anchor: 'middle', fill: C.red });
    y = P.ys[1] + 84;
    s += row(y, D, { c: ['g'] }) + flow(y, D, 1, 0, '', 'g', { off: -22 }) + t(190, y - 32, 'inside:10.3.0.57', { size: 11.5, anchor: 'middle', fill: C.green, bold: true });
    s += t(360, y + 78, 'FW01 のログ 302013 の inside の実アドレスと、括弧内の変換後のアドレスを対応付ける', { size: 11.5, anchor: 'middle', fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, 'NAT の前と後のアドレス');
  })();
  const secCont = (() => {
    const P = panels(2, { dir: 'v', h: 200, heads: ['① 宛先を止める: FW01 で 198.51.100.66 を拒否', '② 端末を切り離す: ACC-3F Gi1/0/14 を隔離 VLAN 999 へ'], tones: ['b', 'b'] });
    let s = P.s;
    const D = [[70, 'pc', 'PC', '10.3.0.57'], [220, 'switch', 'ACC-3F'], [370, 'l3', 'CORE1'], [520, 'fw', 'FW01'], [660, 'server', 'C2']];
    let y = P.ys[0] + 80;
    s += row(y, D) + side(370 + 32, y, 520 - 28, y, { c: 'b', off: -18, trim: [4, 4] }) + side(520 + 28, y, 660 - 18, y, { c: 'r', off: -18, trim: [4, 50], ng: true });
    s += t(40, y + 80, ['ほかの端末が同じ宛先に出ようとしても、拒否のログに残る。PC 自身の社内の通信は止まらない。'], { size: 11.5, fill: C.sub });
    y = P.ys[1] + 80;
    s += row(y, D) + side(70 + 22, y, 220 - 32, y, { c: 'r', off: -18, trim: [4, 40], ng: true });
    s += t(40, y + 76, 'ACC-3F: Gi1/0/14 → VLAN 999（調査用のサーバだけ通す）', { size: 11.5, fill: C.blue });
    s += t(40, y + 96, 'PC の通信はすべて止まる。電源は切らず、端末の中の情報はセキュリティの担当が保全する。', { size: 11.5, fill: C.sub });
    return svg(720, P.ys[1] + P.h + 8, s, '封じ込めの手段の比較');
  })();
  const secTime = (() => {
    const P = panels(2, { dir: 'v', h: 170, heads: ['① ACC-3F の時刻が 5 分遅れている（NTP なし）', '② 全台を NTP でそろえる'], tones: ['r', 'g'] });
    let s = P.s;
    const tl = (y, ev) => { let r = arrow(60, y, 690, y, { c: 'k' }); ['10:00', '10:05', '10:10'].forEach((m, i) => { const x = 100 + i * 260; r += `<line x1="${x}" y1="${y - 5}" x2="${x}" y2="${y + 5}" stroke="${C.sub}"/>` + t(x, y + 22, m, { size: 11, anchor: 'middle', fill: C.sub }); }); ev.forEach(([x, a, b, c, dn]) => { const ly = dn ? y + 44 : y - 30; r += `<circle cx="${x}" cy="${y}" r="5" fill="${FC[c]}"/>` + t(x, ly, a, { size: 11.5, anchor: 'middle', fill: FC[c], bold: true }) + t(x, ly + 16, b, { size: 11, anchor: 'middle', fill: C.sub }); }); return r; };
    s += tl(P.ys[0] + 90, [[178, 'ACC-3F: リンク up 10:01:30', 'Gi1/0/14（本当は 10:06:30）', 'r'], [499, 'FW01: C2 へ接続 10:07:40', '10.3.0.57', 'k']]);
    s += tl(P.ys[1] + 90, [[499, 'FW01: C2 へ接続 10:07:40', '10.3.0.57', 'k'], [438, 'ACC-3F: リンク up 10:06:30', 'Gi1/0/14', 'g', true]]);
    return svg(720, P.ys[1] + P.h + 8, s, '時刻のずれた記録は突き合わせられない');
  })();
  const secEvi = (() => {
    let s = table(20, 10, [122, 68, 74, 280, 136], [['取得した時刻', '機器', '取得者', '内容', '保存先'], ['2026-12-21 10:41', 'FW01', 'NW 担当 A', 'show logging（198.51.100.66）', 'ev/fw01-1041.txt'], ['2026-12-21 10:44', 'CORE1', 'NW 担当 A', 'show ip arp、show mac address-table', 'ev/core1-1044.txt'], ['2026-12-21 10:47', 'ACC-3F', 'NW 担当 A', 'show running-config（変更前）', 'ev/acc3f-1047.txt'], ['2026-12-21 10:52', 'FW01', 'NW 担当 A', '拒否のルールを line 1 に追加（承認: 責任者 B）', 'chg/fw01-1052.txt']], { size: 11.5, rh: 30, hl: (i, j) => i === 4 ? 'b' : null });
    s += t(20, 178, ['設定を変える前に今の状態を保存し、変更も同じ表に残す。', 'NIST SP 800-61 Rev. 3 RS.AN-07: データとメタデータを集め、完全性と来歴を保つ。'], { size: 11.5 });
    return svg(720, 216, s, '証拠の記録');
  })();
  const secEx = (() => {
    let s = '';
    const D = [[70, 'pc', 'PC', '10.3.0.57'], [210, 'switch', 'ACC-3F', 'Gi1/0/14'], [350, 'l3', 'CORE1'], [490, 'fw', 'FW01', '203.0.113.10（NAPT）'], [650, 'cloud', 'インターネット', 'C2 198.51.100.66']];
    s += row(90, D);
    [[490, 1, 'ログで inside の IP'], [350, 2, 'ARP と MAC の表'], [210, 3, 'MAC の表でポート'], [490, 4, '宛先を拒否'], [210, 5, '隔離 VLAN 999']].forEach(([x, n, lab], i) => {
      const y = i < 3 ? 30 : 170;
      s += `<circle cx="${x - 40}" cy="${y}" r="10" fill="${C.blue}"/>` + t(x - 40, y + 4, String(n), { size: 12, anchor: 'middle', bold: true, fill: '#fff', halo: false }) + t(x - 26, y + 4, lab, { size: 11.5, fill: C.blue });
    });
    s += t(20, 206, ['①〜③ 検知と分析: 通報の宛先から端末のポートまでたどる。④⑤ 封じ込め: 判断者の指示で止める。', '止める前後の show の出力とログは、時刻・機器・取得者を付けて保存する。'], { size: 11.5 });
    return svg(720, 246, s, '使用例: C2 サーバと通信した端末の特定と封じ込め');
  })();

  L['ts-secinc'] = {
    lead: 'セキュリティインシデントの対応は、マルウェアの感染や不正アクセスが疑われるときに、ネットワークの記録から通信の相手と端末を特定し、被害が広がらないように通信を止め（封じ込め）、証拠を残して関係者に報告することです。枠組みは NIST SP 800-61 Rev. 3 です。'
      + '<ul class="lead-pts"><li>端末は FW のログ（NAT の前のアドレス）→ ARP → MAC アドレスの表 → ポートの順にたどります。</li><li>封じ込めは、宛先を FW で止めるか、端末を隔離 VLAN に移すかを判断者が選びます。</li><li>止める前後の状態を、時刻・機器・取得者付きで保存します。</li><li>記録を突き合わせるには、全台の時刻が NTP でそろっている必要があります。</li></ul>',
    secs: [
      S('セキュリティインシデントの対応とは', 'ts-secinc:1', secWhat, {
        need: '不審な通信の通報を受けても、どの端末か、どこまで広がったか、止めてよいかが決まっていないと、対応が遅れるか、勝手に止めて業務を止めます。',
        what: 'NIST SP 800-61 Rev. 2 は対応を 準備 → 検知と分析 → 封じ込め・根絶・復旧 → 事後の活動 の 4 段階で示し、Rev. 3（2025 年）は CSF 2.0 の機能に対応付けています。ネットワークの担当は、主に検知と分析（通信と端末の特定）と封じ込め（通信を止める）を受け持ちます。',
        result: '通報から端末の特定・封じ込め・報告までを、決まった手順と判断者のもとで進められます。',
        check: '対応の手順書に、判断者・連絡先・封じ込めの手段（宛先の拒否・隔離 VLAN）が書かれているかを確かめます。',
      }),
      S('通信の相手から端末をたどる', 'ts-secinc:2', secTrace, {
        need: '分かっているのは攻撃者のサーバ（C2）のアドレスだけで、社内のどの端末が通信したかは分かりません。',
        what: 'FW のログで C2 と通信した inside の IP アドレスを探し、L3 の機器の ARP の表で MAC アドレスを、スイッチの MAC アドレスの表でポートを引きます。隣のスイッチは CDP / LLDP でたどります。',
        result: '図の例では 10.3.0.57 → 00aa.bb12.3457 → CORE1 Gi1/0/24 → ACC-3F Gi1/0/14 と、端末がつながるポートまで特定できます。',
        check: 'FW01 の ' + code('show logging | include 198.51.100.66') + '、CORE1 の ' + code('show ip arp') + '、各スイッチの ' + code('show mac address-table address') + ' の出力の下線の値を順に使います（図の ①〜④）。',
      }),
      S('NAT の前と後のアドレス', 'ts-secinc:3', secNat, {
        need: '外部からの通報にある送信元は、NAPT で変換した後のアドレス（203.0.113.10）です。このアドレスの端末は社内にありません。',
        what: 'ASA のログ 302013 は、inside の実アドレス（10.3.0.57）と、括弧内に変換後のアドレス（203.0.113.10）を並べて記録します。社内の端末は NAT の前のアドレスで探します。',
        result: '通報の時刻と宛先で FW のログを絞り込むと、変換後のアドレスから社内の端末のアドレスが分かります。',
        check: '今も通信が続いていれば、' + code('show xlate') + ' と ' + code('show conn address 198.51.100.66') + ' でも変換とセッションを見られます。',
      }),
      S('封じ込めの手段', 'ts-secinc:4', secCont, {
        need: '通信を放置すると被害が広がりますが、止め方によっては業務や調査に必要な情報も失います。',
        what: '封じ込めは被害の拡大を止めることです（NIST SP 800-61 Rev. 3 RS.MI-01）。ネットワークの側では、FW で宛先を拒否する方法と、端末のポートを隔離 VLAN に移す方法があり、どちらにするかは判断者が選びます。',
        result: '宛先の拒否はほかの端末からの通信も止め、拒否のログで広がりを調べ続けられます。隔離 VLAN はその端末の通信をすべて止めます。',
        check: '拒否のルールの hitcnt と拒否のログ、隔離したポートの ' + code('show interfaces status') + '（Vlan が 999）を見ます。',
      }),
      S('時刻をそろえる', 'ts-secinc:5', secTime, {
        need: '機器ごとに時刻がずれていると、FW のログとスイッチのログのどちらが先に起きたかを判断できません。',
        what: 'NIST SP 800-61 Rev. 2 は、全ホストの時刻を NTP でそろえることを推奨しています。ネットワーク機器も NTP で同じサーバに合わせ、ログに時刻とタイムゾーンを付けます。',
        result: '図の ② のように、リンクが上がった後に C2 への通信が始まった、という前後関係を正しく読めます。',
        check: '各機器の ' + code('show ntp status') + ' の Clock is synchronized と、' + code('show clock') + ' を見ます。',
      }),
      S('証拠を残す', 'ts-secinc:6', secEvi, {
        need: '記録を残さずに設定を変えると、いつから止めたか、止める前に何が起きていたかを後で説明できません。',
        what: 'ログ・設定・show の出力を、取得した時刻・機器・取得者とともに保存し、改変されないように扱います（NIST SP 800-61 Rev. 3 RS.AN-07）。設定の変更も同じ記録に残します。',
        result: '報告書（RS.CO-02 の通知）で、特定・封じ込めの経緯を時刻順に示せます。',
        check: '保存したファイルの名前と取得時刻、変更の承認者が記録にあるかを確かめます。',
      }),
      S('使用例: C2 サーバと通信した端末の特定と封じ込め', 'ts-secinc:7', secEx, {
        need: '外部の通報で、198.51.100.66 が攻撃者の C2 サーバと分かった場面です。',
        what: 'FW01 のログ → CORE1 の ARP と MAC アドレスの表 → ACC-3F の MAC アドレスの表で、端末のポートまでたどり（①〜③）、判断者の指示で宛先を拒否し、端末を隔離 VLAN に移します（④⑤）。',
        result: '端末は電源を入れたまま隔離され、セキュリティの担当が中身を保全してから調べます。ほかの端末の通信は拒否のログで調べ続けます。',
        check: '各段階の show の出力とログを、時刻・機器・取得者を付けて保存します。',
      }),
    ],
    cmds: [
      ['show logging | include &lt;宛先&gt;', 'C2 と通信した inside のアドレスと時刻（FW）'],
      ['show xlate / show conn address &lt;宛先&gt;', '今の NAT の変換とセッション（ASA）'],
      ['show ip arp &lt;IP&gt;', 'IP アドレスから MAC アドレス（L3 の機器）'],
      ['show mac address-table address &lt;MAC&gt;', 'MAC アドレスからポート（スイッチ）'],
      ['show cdp neighbors &lt;IF&gt; detail', 'ポートの先のスイッチ'],
      ['show ntp status', '時刻がそろっているか'],
    ],
    pitfalls: [
      '端末の電源を切る、またはケーブルを抜いて、調べるための情報を失う。',
      'NAT の後のアドレスで社内を探す。',
      '記録を取らずに FW のルールを入れ、いつから止めたかを説明できない。',
      '1 台を隔離して終わり、同じ宛先に出ようとしたほかの端末を調べない。',
      '機器の時刻がずれたまま、ログの時刻で前後関係を判断する。',
    ],
  };

  NW.addLearn(L);
})();
