// 教材の役割タブ（仕組み・運用）: 基礎・物理層
// 用語は使う前に「何か」を図で示し、値は「どの機器の、どのコマンドの、どこに出るか」を出力例で示す
(function () {
  const { svg, t, box, arrow, wire, dev, term, termH, termAt, termNums, panels, num, ng, ok, C } = NW.K;

  // ================================================================ l1-media: FEC
  // 1 つの符号語（RS(528,514): データ 514 シンボル ＋ 検査用 14 シンボル）を描く。errs = 誤ったシンボルの位置（0〜27 の目盛り）
  const cw = (x, y, errs = [], o = {}) => {
    const N = 28, W = o.w || 560, sw = W / N, dataN = 26;
    let s = '';
    for (let i = 0; i < N; i++) {
      const par = i >= dataN, bad = errs.includes(i), fixed = o.fixed && bad;
      const fill = fixed ? C.greenL : bad ? C.redL : par ? C.grayL : '#fff', st = fixed ? C.green : bad ? C.red : C.gray;
      s += `<rect x="${x + i * sw}" y="${y}" width="${sw - 2}" height="24" rx="2" fill="${fill}" stroke="${st}"/>`;
      if (bad) s += t(x + i * sw + sw / 2 - 1, y + 17, fixed ? '✓' : '✕', { size: 11, bold: true, anchor: 'middle', fill: st, halo: false });
    }
    return s;
  };
  const fecWhat = (() => {
    let s = '';
    s += t(20, 18, '送信側: データに検査用の符号を足して 1 つの符号語にする（25G・100G の RS(528,514) の例）', { size: 12, bold: true });
    s += cw(20, 30, []) + t(20, 72, 'データ 514 シンボル（1 シンボル = 10 ビット）', { size: 11, fill: C.sub }) + t(580, 72, '検査用 14', { size: 11, fill: C.sub, anchor: 'end' });
    s += t(600, 47, '→ 伝送路へ', { size: 11, fill: C.sub });
    const P = panels(3, { dir: 'v', arrow: false, y: 96, h: 92, heads: ['① 伝送路で誤りが起きなかった', '② 誤ったシンボルが 7 個以内 → 受信側の FEC が訂正する（corrected が 1 増える）', '③ 誤ったシンボルが 8 個以上 → 訂正できない（uncorrected が 1 増える）'], tones: ['k', 'g', 'r'] });
    s += P.s;
    s += cw(40, P.ys[0] + 44, [], { w: 500 }) + ok(570, P.ys[0] + 63) + t(588, P.ys[0] + 61, 'そのまま MAC へ', { size: 11, fill: C.green });
    s += cw(40, P.ys[1] + 44, [3, 11, 20], { fixed: true, w: 500 }) + ok(570, P.ys[1] + 63) + t(588, P.ys[1] + 61, '訂正して MAC へ', { size: 11, fill: C.green });
    s += cw(40, P.ys[2] + 44, [1, 4, 6, 9, 13, 17, 19, 22, 27], { w: 500 }) + ng(570, P.ys[2] + 63) + t(588, P.ys[2] + 61, 'MAC で破棄', { size: 11, fill: C.red });
    return svg(720, P.ys[2] + P.h + 8, s, 'FEC（前方誤り訂正）とは');
  })();

  // FEC がどの層で動き、どのカウンタがどこで増えるか
  const fecLayer = (() => {
    let s = '';
    const L = [['MAC', 'フレームの FCS（CRC）を検査', 'CRC / FCS エラー', 'k'], ['PCS', '64b/66b の符号をデータに戻す', '符号の誤り', 'k'], ['FEC', '符号語の誤りを訂正する', 'corrected / uncorrected', 'b'], ['PMA / PMD', '光（電気）の信号を受けてビットにする', '受信パワー（DOM）', 'k']];
    L.forEach(([n, d, cnt, c], i) => {
      const y = 24 + i * 66;
      s += box(150, y, 110, 40, n, { c, bold: true, size: 13 }) + t(272, y + 25, d, { size: 12 }) + box(520, y + 6, 180, 28, cnt, { c: c === 'b' ? 'b' : 'w', size: 11.5, bold: c === 'b' });
      if (i < 3) s += arrow(205, y + 66, 205, y + 42, { c: 'k' });
    });
    s += t(150, 12, 'スイッチのポートの中', { size: 11, fill: C.sub });
    s += t(520, 12, 'そこで数えるカウンタ', { size: 11, fill: C.sub });
    s += t(56, 150, '受信', { size: 12, bold: true, anchor: 'end', fill: C.sub }) + arrow(70, 260, 70, 30, { c: 'k' });
    return svg(720, 276, s, 'FEC が動く場所と、カウンタが増える場所');
  })();

  // 規格ごとの FEC（表の形のデータなので表のまま、列は 1 つの意味だけ）
  const fecStd = (() => {
    const rows = [['規格', '1 レーンの速さ', 'FEC'], ['1000BASE-SX / LX', '1.25 Gbaud', 'なし'], ['10GBASE-SR / LR', '10.3125 Gbaud', 'なし'], ['25GBASE-SR', '25.78125 Gbaud', 'RS(528,514) が必須'], ['100GBASE-SR4', '25.78125 Gbaud × 4', 'RS(528,514) が必須'], ['100GBASE-LR4', '25.78125 Gbaud × 4 波長', 'なし（光の規格に余裕がある）'], ['400GBASE-DR4', '53.125 Gbaud × 4（PAM4）', 'RS(544,514) が必須']];
    return svg(720, rows.length * 32 + 12, NW.K.table(20, 6, [200, 220, 260], rows, { rh: 32, size: 12, boldCol: 0 }), '規格ごとの FEC');
  })();

  // 運用: カウンタの出どころ（出力例と番号）
  const fecShow = (() => {
    let s = '';
    s += dev(70, 44, 'switch', 'LEAF01') + t(110, 40, 'Ethernet49/1（100GBASE-SR4）の受信側', { size: 12 }) + t(110, 58, 'カウンタはポートごと・受信方向だけ。相手側のポートには相手側のカウンタがある', { size: 11, fill: C.sub });
    const y = 86;
    const fcL = ['#LEAF01# show interfaces ethernet 49/1 phy detail', '  ...', '  FEC                     Reed-Solomon', '!  FEC corrected codewords        1,284,553', '!  FEC uncorrected codewords             0', '!  Pre-FEC bit error rate        2.1e-08', '  ...', '#LEAF01# show interfaces ethernet 49/1 counters errors', 'Port      FCS   Align  Symbol  Rx  Runts  Giants  Tx', '!Et49/1      0       0       0   0      0       0   0'];
    s += term(20, y, 680, fcL, { size: 11.5 });
    // 読む行に下線を引き、行の高さで右の番号へ（NW.K.termNums）。番号は下の一覧と同じ
    s += termNums(termAt(20, y, 11.5), fcL, [[[[3]], 1], [[[4]], 2], [[[5]], 3], [[[8, 10, 13], [9, 10, 13]], 4]], { x: 600 });
    const ty = y + termH(10) + 20;
    const L = [['1', 'FEC corrected codewords', '訂正できた符号語の数（図の ②）'], ['2', 'FEC uncorrected codewords', '訂正できなかった符号語の数（図の ③）'], ['3', 'Pre-FEC bit error rate', '訂正する前のビット誤り率'], ['4', 'FCS', 'MAC で検査した CRC エラーの数']];
    L.forEach(([n, a, b], i) => { s += num(32, ty + i * 26, n) + t(50, ty + i * 26 + 4, a, { size: 12, bold: true, mono: true }) + t(300, ty + i * 26 + 4, b, { size: 12 }); });
    return svg(720, ty + 4 * 26 - 4, s, 'FEC のカウンタはどこで見るか');
  })();

  // 運用: 劣化が進むときの値の動き
  const fecTrend = (() => {
    let s = '';
    const X0 = 60, X1 = 690, Y0 = 200, x = v => X0 + (X1 - X0) * v;
    s += `<line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" stroke="${C.line}" stroke-width="2"/><line x1="${X0}" y1="${Y0}" x2="${X0}" y2="40" stroke="${C.line}" stroke-width="2"/>`;
    s += t(X1, Y0 + 20, '日数 →', { size: 11, fill: C.sub, anchor: 'end' }) + t(X0 + 8, 52, '1 日の増加数', { size: 11, fill: C.sub });
    const pts = (f) => [...Array(41).keys()].map(i => { const v = i / 40; return `${x(v)},${f(v)}`; }).join(' ');
    s += `<polyline points="${pts(v => Y0 - 20 - 120 * Math.pow(v, 1.6))}" fill="none" stroke="${C.blue}" stroke-width="2.5"/>`;
    s += `<polyline points="${pts(v => v < 0.62 ? Y0 - 1 : Y0 - 1 - 90 * Math.pow((v - 0.62) / 0.38, 1.4))}" fill="none" stroke="${C.red}" stroke-width="2.5"/>`;
    s += t(x(0.3), Y0 - 50, 'corrected', { size: 12, bold: true, fill: C.blue }) + t(x(0.98), Y0 - 9, 'uncorrected と FCS', { size: 12, bold: true, fill: C.red, anchor: 'end' });
    s += `<line x1="${x(0.62)}" y1="40" x2="${x(0.62)}" y2="${Y0}" stroke="${C.gray}" stroke-dasharray="4 3"/>`;
    s += t(x(0.31), 34, '利用者への影響なし（ここで見つける）', { size: 11, anchor: 'middle', fill: C.blue }) + t(x(0.81), 34, 'フレームの破棄が始まる', { size: 11, anchor: 'middle', fill: C.red });
    return svg(720, 222, s, 'ファイバの汚れ・劣化が進むときのカウンタ');
  })();

  // 運用: カウンタの読み方（列は 1 列 1 意味）
  const fecRead = (() => {
    const rows = [['出力の表記', '数えているもの', '増えたときの判断'], ['FEC corrected', '訂正できた符号語', ['通信への影響はない。', '増え方が速くなったら光パワーを確認']], ['FEC uncorrected', '訂正できなかった符号語', ['フレームが破棄されている。', 'すぐに光パワーとファイバを確認']], ['Pre-FEC BER', '訂正前のビット誤り率', ['規格の値（100GBASE-SR4 は', '5e-05）に近づいたら交換・清掃']], ['FCS（CRC）', 'MAC で FCS が合わなかったフレーム', ['FEC のあるリンクでは', 'uncorrected の後に増える']]];
    return svg(720, rows.length * 48 + 12, NW.K.table(20, 6, [170, 220, 290], rows, { rh: 48, size: 12, boldCol: 0, mono: [0] }), 'FEC のカウンタの読み方');
  })();

  NW.addLearnTab({
    'l1-media': {
      mech: {
        lead: 'FEC（前方誤り訂正）が何をするか、どこで動くか、規格ごとの FEC。',
        secs: [
          { h: 'FEC とは', parts: [
            { fig: fecWhat, body: `<p>FEC（Forward Error Correction、前方誤り訂正）は、送信側がデータに検査用の符号を足しておき、受信側で伝送中に起きたビットの誤りを直す仕組みです。再送を頼まずに受信側だけで直すので「前方」と呼びます。</p>
              <p>25G・100G で使う RS(528,514) は、データ 514 シンボルに検査用 14 シンボルを足した 528 シンボルを 1 つの符号語として送ります。受信側は、1 つの符号語の中で誤ったシンボルが 7 個までなら元に戻せます。</p>
              <p>25G 以上の光は 1 ビットの時間が短く、誤りが起きやすいので、FEC で訂正する前提で規格が決まっています。</p>` },
            { fig: fecLayer, body: `<p>FEC は、ポートの中の MAC より下（光に近い側）で動きます。受信した信号は下から順に処理され、FEC が誤りを直したデータが MAC に渡ります。</p>
              <p>そのため、FEC が訂正できている間は MAC の CRC エラーは増えません。CRC が 0 でも、FEC の層では誤りが起きていることがあります。</p>` },
            { fig: fecStd, body: `<p>使う FEC は規格で決まっています。FEC の方式が両端で違うとリンクが上がらないので、25G・100G では両端の FEC の設定（auto・rs・off）を合わせます。</p>`,
              cfg: [['FEC の方式を設定する（NX-OS の例）', ['interface Ethernet1/49', ' fec rs-fec']]] },
          ] },
        ],
      },
      ops: {
        lead: 'FEC のカウンタをどこで見て、どう判断するか。',
        secs: [
          { h: 'FEC のカウンタ', parts: [
            { fig: fecWhat, body: `<p>FEC は、送信側が足した検査用の符号を使って、受信側で伝送中のビットの誤りを直す仕組みです（詳しくは<a href="#/learn/l1-media/mech">仕組みタブ</a>）。直せた符号語の数が corrected、直せなかった数が uncorrected です。</p>` },
            { fig: fecShow, body: `<p>FEC のカウンタは、スイッチのポートごとに、受信した方向の分だけ数えています。リンクの両端の機器で、それぞれのポートを見ます。</p>
              <p>CRC（FCS）エラーは通常のエラーカウンタに出ますが、FEC のカウンタは PHY の詳細を表示するコマンドで見ます。例は Arista EOS です。コマンドと表記は機種ごとに違い、NX-OS は <code>show interface</code> の FEC の行、Junos は <code>show interfaces extensive</code> の FEC の欄に出ます。</p>` },
            { fig: fecTrend, body: `<p>ファイバの汚れや光モジュールの劣化は、少しずつ進みます。FEC のあるリンクでは、まず corrected が増え、訂正しきれなくなってから uncorrected と CRC エラーが増えます。</p>
              <p>CRC エラーだけを監視していると、利用者に影響が出てから気付くことになります。corrected の増え方を監視しておきます。</p>` },
            { fig: fecRead, body: `<p>見つけたら、DOM で受信パワーを確かめ、ファイバの端面を点検・清掃します。対向のポートの値と、交換前の記録とも比べます。</p>` },
          ] },
        ],
      },
    },
  });
})();
