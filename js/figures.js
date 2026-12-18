// 物理層の部品図解（図は SVG を自作。実物写真は Wikimedia Commons の CC BY-SA / FAL の写真を img/parts/ に同梱し、作者とライセンスを表示）
// NW.figs.<id> = { title, svg | html }。課題の scenario や「部品の図解」タブから NW.fig(id) で埋め込む。
(function () {
  const F = "font-family=\"'Segoe UI','Hiragino Sans','Noto Sans JP',Meiryo,sans-serif\"";
  const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 12}" ${o.anchor ? `text-anchor="${o.anchor}"` : ''} ${o.bold ? 'font-weight="700"' : ''} fill="${o.fill || '#1e293b'}">${s}</text>`;
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" style="max-width:100%;height:auto" ${F}><rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;
  const arrowDef = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#dc2626"/></marker><marker id="ahg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#16a34a"/></marker></defs>`;
  // 説明枠: 行の配列から高さを自動計算（1 行 46 文字程度まで）
  const note = (y, lines, w = 680) => `<rect x="20" y="${y}" width="${w}" height="${lines.length * 19 + 14}" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>` + lines.map((l, i) => { const red = l.startsWith('!'); return T(34, y + 22 + i * 19, red ? l.slice(1) : l, { size: 12, fill: red ? '#b91c1c' : '#1e293b' }); }).join('');
  const lead = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#64748b" stroke-width="1" stroke-dasharray="3 2"/>`;

  // ---------------------------------------------------------------- SFP モジュール
  const sfpSide = (x, y) => `
    <rect x="${x}" y="${y}" width="250" height="44" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/>
    <rect x="${x + 70}" y="${y + 8}" width="120" height="28" fill="#f8fafc" stroke="#94a3b8"/>
    ${T(x + 130, y + 22, 'SFP-10G-SR', { size: 10, anchor: 'middle', bold: true })}${T(x + 130, y + 33, '850nm MMF', { size: 9, anchor: 'middle', fill: '#475569' })}
    <rect x="${x + 250}" y="${y + 10}" width="22" height="24" fill="#eab308" stroke="#a16207"/>
    ${[0, 1, 2, 3, 4].map(i => `<line x1="${x + 253 + i * 4}" y1="${y + 12}" x2="${x + 253 + i * 4}" y2="${y + 32}" stroke="#a16207"/>`).join('')}
    <rect x="${x - 26}" y="${y + 4}" width="26" height="36" fill="#1f2937" stroke="#111827"/>
    <path d="M${x - 26},${y + 2} q-30,20 0,40" fill="none" stroke="#1f2937" stroke-width="4"/>`;
  const sfp = svg(720, 360, `${arrowDef}
    ${T(20, 26, 'SFP / SFP+ モジュール（横から見た図）', { size: 15, bold: true })}
    ${sfpSide(200, 60)}
    ${lead(166, 82, 90, 140)}${T(20, 156, '① ベール（取っ手）', { bold: true })}${T(20, 172, '倒して引くと抜ける', { size: 11 })}${T(20, 186, '色は波長の目印のこともある', { size: 11 })}
    ${lead(186, 104, 250, 140)}${T(200, 156, '② 光コネクタの差込口', { bold: true })}${T(200, 172, 'LC 2 本（TX と RX）', { size: 11 })}${T(200, 186, 'を挿す', { size: 11 })}
    ${lead(330, 96, 420, 140)}${T(380, 156, '③ ラベル', { bold: true })}${T(380, 172, '型番・波長・ファイバ', { size: 11 })}${T(380, 186, '例: SR = 850nm / MMF', { size: 11 })}
    ${lead(462, 82, 600, 140)}${T(560, 156, '④ 端子（金色）', { bold: true })}${T(560, 172, 'スイッチの奥の', { size: 11 })}${T(560, 186, 'コネクタに挿さる', { size: 11 })}
    ${note(212, ['スイッチ側の差込口（SFP ポート）に端子側から挿し、カチッと止まるまで押し込みます。',
      '抜くときは光コネクタを先に抜き、ベールを倒して引きます。',
      '電源を入れたまま抜き差しできます（ホットスワップ）。',
      '!モジュールの先端や光コネクタの先からは光が出ています。のぞき込まないでください。',
      '外見はほぼ同じでも、型番（SR / LR / LX など）で波長と使えるケーブルが違います。',
      '必ずラベルと show inventory で型番を確認します。'])}`);

  // ---------------------------------------------------------------- 実物の写真（Wikimedia Commons、CC BY-SA / FAL）
  const photo = (file, cap, credit) => `<figure class="fig-photo"><img src="img/parts/${file}" alt="" loading="lazy"><figcaption>${cap}<span class="credit">${credit}</span></figcaption></figure>`;
  const cc = (author, lic, licUrl, page) => `写真: ${author} / <a href="${licUrl}" target="_blank" rel="noopener">${lic}</a> / <a href="https://commons.wikimedia.org/wiki/File:${page}" target="_blank" rel="noopener">Wikimedia Commons</a>（縮小して掲載）`;
  const BYSA4 = 'https://creativecommons.org/licenses/by-sa/4.0/deed.ja', BYSA3 = 'https://creativecommons.org/licenses/by-sa/3.0/deed.ja';
  const photos = `<div class="fig-photos">
    ${photo('sfpplus-overview.jpg', '<b>SFP+ モジュール（10GBASE-SR）</b>。左手前の黒い部分が光ファイバの挿し口とベール（取っ手）、右奥の金属の部分をスイッチのポートに挿し込みます。ラベルに 10G / 850nm / MM（マルチモード）/ 300m とあります。', cc('Dmitry Nosachev', 'CC BY-SA 4.0', BYSA4, 'LR-Link_10GBASE-SR_SFP%2B_transceiver.jpg'))}
    ${photo('sfp-front.jpg', '<b>SFP を挿し口の側から見たところ</b>。穴が 2 つ（送信と受信）あり、ここに LC コネクタを挿します。下の青い棒がベールです。', cc('Adamantios', 'CC BY-SA 3.0', BYSA3, 'SFP-front.jpg'))}
    ${photo('sfp-size.jpg', '<b>SFP の大きさ</b>。下のマッチ棒とほぼ同じ長さ（約 5.6cm）です。左の起こしたワイヤーがベール、右端の金色の端子がスイッチの奥のコネクタに挿さります。', cc('Adamantios', 'CC BY-SA 3.0', BYSA3, 'SFP-side.jpg'))}
    ${photo('sfp-10g-sr-label.jpg', '<b>ラベルの例（SFP-10G-SR）</b>。型番がそのまま印字されています。SFP と SFP+ は形が同じなので、ラベルの型番で見分けます。', cc('ITEagle Europe - Sebastiaan Broekhoven', 'CC BY-SA 4.0', BYSA4, 'Cisco_SFP-10G-SR_10GBASE-SR_SFP%2B_optical_transceiver_modules_(lot)_-_detail_view.jpg'))}
    ${photo('qsfp28-lr4.jpg', '<b>QSFP28 100G-LR4</b>（シングルモード、1310nm）。SFP より一回り大きく、抜くときはベールではなく取っ手（プルタブ）を引きます。', cc('Aurélien Rinaldi', 'CC BY-SA 4.0', BYSA4, 'QSFP28-100G-LR4.jpg'))}
    ${photo('qsfp28-sr4.jpg', '<b>QSFP28 100G-SR4</b>（マルチモード、850nm）。左の LR4 と本体の形・大きさは同じです。違うのは挿し口のコネクタ（SR4 は MPO、LR4 は LC）とラベルです。', cc('Aurélien Rinaldi', 'CC BY-SA 4.0', BYSA4, 'QSFP28-100G-SR4.jpg'))}
  </div>
  <p class="small">写真の取っ手の色はメーカーごとに違います（波長の目印に色を分けるメーカーもありますが、決まりではありません）。最後はラベルと show inventory で確認します。</p>`;

  // ---------------------------------------------------------------- スイッチのポートに挿したところ
  const M = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 11}" font-family="Consolas,'Courier New',monospace" fill="${o.fill || '#e2e8f0'}" xml:space="preserve">${s}</text>`;
  const lcHoles = (x, y) => [0, 25].map(d => `<rect x="${x + d}" y="${y}" width="16" height="16" rx="2" fill="#1f2937"/><circle cx="${x + d + 8}" cy="${y + 8}" r="3" fill="#e5e7eb"/>`).join('');
  const cage = (x, y, state) => `
    <rect x="${x}" y="${y}" width="62" height="40" rx="2" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.5"/>
    ${state ? `<rect x="${x + 4}" y="${y + 3}" width="54" height="34" rx="2" fill="#cbd5e1" stroke="#64748b"/>${lcHoles(x + 10, y + 9)}<line x1="${x + 6}" y1="${y + 35}" x2="${x + 56}" y2="${y + 35}" stroke="#2563eb" stroke-width="3"/>` : ''}
    ${state === 2 ? `<rect x="${x + 7}" y="${y + 6}" width="48" height="24" rx="3" fill="#38bdf8" stroke="#0369a1"/><rect x="${x + 25}" y="${y + 30}" width="12" height="34" fill="#22d3ee" stroke="#0e7490" stroke-width=".6"/>` : ''}`;
  const insert = svg(720, 560, `${arrowDef}
    ${T(20, 26, 'スイッチのポートに挿したところ', { size: 15, bold: true })}
    ${T(20, 52, '① 正面から見た図（スイッチの前面）', { bold: true })}
    <rect x="30" y="64" width="660" height="92" rx="4" fill="#334155"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${48 + i * 28}" y="94" width="22" height="22" rx="2" fill="#0f172a" stroke="#94a3b8"/><rect x="${54 + i * 28}" y="112" width="10" height="4" fill="#94a3b8"/>`).join('')}
    ${T(155, 84, 'LAN ケーブル（RJ45）のポート', { anchor: 'middle', size: 10, fill: '#cbd5e1' })}
    ${T(511, 84, 'SFP ポート', { anchor: 'middle', size: 10, fill: '#cbd5e1' })}
    ${cage(330, 96, 0)}${cage(450, 96, 1)}${cage(570, 96, 2)}
    ${T(361, 182, '空きポート', { anchor: 'middle', bold: true, size: 11 })}${T(361, 197, '金属の枠（ケージ）', { anchor: 'middle', size: 11 })}
    ${T(481, 182, 'モジュールだけ', { anchor: 'middle', bold: true, size: 11 })}${T(481, 197, '穴 2 つとベール', { anchor: 'middle', size: 11 })}
    ${T(601, 182, '光ファイバまで', { anchor: 'middle', bold: true, size: 11 })}${T(601, 197, 'LC が挿さった状態', { anchor: 'middle', size: 11 })}
    ${T(20, 240, '② 横から見た図（スイッチの中を透かして見たイメージ）', { bold: true })}
    <path d="M140,280 L250,280" fill="none" stroke="#16a34a" stroke-width="2.5" marker-end="url(#ahg)"/>${T(140, 272, '端子側から挿す', { size: 11, fill: '#15803d', bold: true })}
    <rect x="300" y="262" width="390" height="120" fill="#f1f5f9" stroke="#94a3b8" stroke-dasharray="4 3"/>
    ${T(680, 278, 'スイッチ本体', { anchor: 'end', size: 11, fill: '#475569' })}
    <rect x="296" y="262" width="8" height="120" fill="#334155"/>
    ${T(300, 400, '前面パネル', { anchor: 'middle', size: 11, bold: true })}
    <rect x="304" y="300" width="230" height="44" fill="none" stroke="#64748b" stroke-width="1.5"/>
    <rect x="530" y="290" width="34" height="64" fill="#1f2937"/><rect x="530" y="354" width="150" height="10" fill="#15803d"/>
    ${T(640, 378, '基板', { anchor: 'middle', size: 10, fill: '#475569' })}
    <rect x="276" y="304" width="236" height="36" rx="2" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/>
    <rect x="512" y="312" width="22" height="20" fill="#eab308" stroke="#a16207"/>
    <rect x="370" y="309" width="90" height="26" fill="#f8fafc" stroke="#94a3b8"/>${T(415, 326, 'SFP-10G-SR', { anchor: 'middle', size: 10, bold: true })}
    <path d="M276,308 q-20,14 0,28" fill="none" stroke="#2563eb" stroke-width="4"/>
    <rect x="216" y="308" width="60" height="28" rx="3" fill="#38bdf8" stroke="#0369a1"/>
    <path d="M216,322 L40,322" stroke="#22d3ee" stroke-width="8"/>
    ${T(40, 352, '光ファイバ（LC コネクタ）', { size: 11, bold: true })}
    ${lead(286, 342, 230, 420)}${T(140, 434, 'モジュールの前の部分は', { size: 11 })}${T(140, 448, 'パネルから少し出る', { size: 11 })}
    ${lead(430, 344, 400, 420)}${T(340, 434, 'ケージ（金属の枠）の中を', { size: 11 })}${T(340, 448, '滑らせて挿す', { size: 11 })}
    ${lead(523, 334, 560, 420)}${T(540, 434, '奥で端子がコネクタに挿さり、', { size: 11 })}${T(540, 448, 'カチッと止まる', { size: 11 })}
    ${note(472, ['モジュールは端子側から、ラベルが読める向きで挿します。',
      '上下 2 段のポートは、下段だけ上下逆さまに挿す機種が多いです。',
      '!挿し口や光ファイバの先はのぞき込まないでください。'])}`);

  // ---------------------------------------------------------------- 形状と速度・見分け方
  // 4px = 1mm（上から見た図・正面から見た図とも同じ縮尺）
  const topSfp = (x, y) => `
    <rect x="${x}" y="${y}" width="226" height="54" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/>
    <rect x="${x}" y="${y}" width="46" height="54" rx="3" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/>
    <path d="M${x},${y + 6} l-12,0 l0,42 l12,0" fill="none" stroke="#2563eb" stroke-width="3"/>
    <rect x="${x + 70}" y="${y + 10}" width="110" height="34" fill="#f8fafc" stroke="#94a3b8"/>${T(x + 125, y + 32, 'ラベル', { anchor: 'middle', size: 10, fill: '#475569' })}
    <rect x="${x + 214}" y="${y + 12}" width="12" height="30" fill="#eab308" stroke="#a16207"/>`;
  const topQsfp = (x, y) => `
    <rect x="${x}" y="${y}" width="290" height="73" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/>
    <rect x="${x}" y="${y}" width="40" height="73" rx="3" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/>
    <path d="M${x},${y + 14} l-34,0 q-6,0 -6,6 l0,33 q0,6 6,6 l34,0" fill="none" stroke="#2563eb" stroke-width="5"/>
    <rect x="${x + 80}" y="${y + 14}" width="130" height="45" fill="#f8fafc" stroke="#94a3b8"/>${T(x + 145, y + 41, 'ラベル', { anchor: 'middle', size: 10, fill: '#475569' })}
    <rect x="${x + 278}" y="${y + 14}" width="12" height="45" fill="#eab308" stroke="#a16207"/>`;
  const frontBox = (x, y, w, inner) => `<rect x="${x}" y="${y}" width="${w}" height="34" rx="3" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/>${inner}`;
  const mpo = (x, y) => `<rect x="${x}" y="${y}" width="46" height="14" rx="2" fill="#1f2937"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<circle cx="${x + 5 + i * 3.3}" cy="${y + 7}" r="1" fill="#e5e7eb"/>`).join('')}`;
  const formfactor = svg(720, 640, `
    ${T(20, 26, 'モジュールの種類と見分け方', { size: 15, bold: true })}
    ${T(20, 50, '上から見た図と、挿し口の側から見た図（すべて同じ縮尺で、縦横の比率は実物どおり）', { size: 12, fill: '#475569' })}
    ${T(20, 82, 'SFP 系', { bold: true, size: 13 })}
    ${topSfp(60, 92)}${T(173, 164, '幅 約 13.4mm × 長さ 約 56.5mm', { anchor: 'middle', size: 11 })}
    ${frontBox(312, 102, 54, lcHoles(320, 111))}${T(339, 164, '挿し口: LC', { anchor: 'middle', size: 11 })}
    <rect x="400" y="70" width="300" height="104" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
    ${T(412, 90, '形と大きさは 3 種類とも同じ', { bold: true, size: 12 })}
    ${T(412, 112, 'SFP', { bold: true, size: 12 })}${T(470, 112, '1G', { size: 12 })}${T(510, 112, '例: GLC-SX-MMD、GLC-LH-SMD', { size: 11, fill: '#475569' })}
    ${T(412, 134, 'SFP+', { bold: true, size: 12 })}${T(470, 134, '10G', { size: 12 })}${T(510, 134, '例: SFP-10G-SR、SFP-10G-LR', { size: 11, fill: '#475569' })}
    ${T(412, 156, 'SFP28', { bold: true, size: 12 })}${T(470, 156, '25G', { size: 12 })}${T(510, 156, '例: SFP-25G-SR-S', { size: 11, fill: '#475569' })}
    ${T(20, 206, 'QSFP 系', { bold: true, size: 13 })}
    ${topQsfp(60, 216)}${T(205, 308, '幅 約 18.4mm × 長さ 約 72.4mm', { anchor: 'middle', size: 11 })}
    ${frontBox(376, 230, 73, mpo(389, 240))}${T(412, 284, '挿し口: MPO', { anchor: 'middle', size: 11, bold: true })}${T(412, 298, 'SR4 用', { anchor: 'middle', size: 10 })}${T(412, 311, '850nm・MMF', { anchor: 'middle', size: 10, fill: '#475569' })}
    ${frontBox(468, 230, 73, lcHoles(489, 239))}${T(504, 284, '挿し口: LC', { anchor: 'middle', size: 11, bold: true })}${T(504, 298, 'LR4 用', { anchor: 'middle', size: 10 })}${T(504, 311, '1310nm・SMF', { anchor: 'middle', size: 10, fill: '#475569' })}
    <rect x="556" y="206" width="144" height="104" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
    ${T(566, 226, '本体は同じ', { bold: true, size: 12 })}
    ${T(566, 248, 'QSFP+　40G', { size: 12 })}${T(566, 270, 'QSFP28　100G', { size: 12 })}
    ${T(566, 292, '挿し口だけ違う', { size: 11, fill: '#475569' })}
    <line x1="20" y1="332" x2="700" y2="332" stroke="#e2e8f0"/>
    ${T(20, 356, '見分け方: 見た目では分からないので、型番を見る', { bold: true, size: 13 })}
    ${T(20, 380, '① 現地: モジュールのラベル', { bold: true, size: 12 })}
    <rect x="30" y="392" width="250" height="70" rx="3" fill="#f8fafc" stroke="#94a3b8"/>
    ${T(155, 414, 'SFP-10G-SR', { anchor: 'middle', size: 15, bold: true })}${T(155, 434, '10GBASE-SR  850nm  MMF', { anchor: 'middle', size: 11, fill: '#475569' })}${T(155, 452, 'S/N: AVD2244ABCD', { anchor: 'middle', size: 10, fill: '#64748b' })}
    ${T(30, 482, 'SFP-10G-SR → 「10G」なので SFP+、「SR」なので', { size: 11 })}${T(30, 498, '850nm・マルチモード用', { size: 11 })}
    ${T(310, 380, '② リモート: show inventory と show interfaces status', { bold: true, size: 12 })}
    <rect x="310" y="392" width="390" height="112" rx="4" fill="#0f172a"/>
    ${M(320, 410, 'ACC-SW12# show inventory')}
    ${M(320, 426, 'NAME: "Te1/1/3", DESCR: "SFP-10GBase-SR"')}
    ${M(320, 442, 'PID: SFP-10G-SR   , VID: V03 , SN: AVD2244ABCD', { fill: '#fde68a' })}
    ${M(320, 466, 'ACC-SW12# show interfaces status | include Te1/1/3')}
    ${M(320, 482, 'Te1/1/3  connected  trunk  full  10G ', {})}${M(588, 482, 'SFP-10GBase-SR', { fill: '#fde68a' })}
    ${M(320, 498, '   PID が型番、Type 欄が規格', { fill: '#94a3b8', size: 10 })}
    ${note(520, ['SFP・SFP+・SFP28 は見た目で区別できません。ラベルか show inventory の型番で見分けます。',
      '1G 専用のポートに SFP+ を挿してもリンクしません（SFP+ のポートで 1G の SFP が使えるかは機種による）。',
      'QSFP のポートに SFP はそのままでは挿せません（変換アダプタが使える機種もあります）。',
      'ポートの横の表記（例: 1/10G SFP+、40/100G QSFP28）で、挿せる種類と速度を確認します。',
      'QSFP の SR4 と LR4 は本体が同じなので、挿し口（MPO か LC か）とラベルで見分けます。'])}`);

  // ---------------------------------------------------------------- コネクタ
  const connectors = svg(720, 320, `
    ${T(20, 26, '光コネクタと LAN ケーブルのコネクタ', { size: 15, bold: true })}
    <g>
      <rect x="40" y="60" width="26" height="56" rx="3" fill="#38bdf8" stroke="#0369a1"/><rect x="70" y="60" width="26" height="56" rx="3" fill="#38bdf8" stroke="#0369a1"/>
      <rect x="48" y="44" width="10" height="18" fill="#e2e8f0" stroke="#64748b"/><rect x="78" y="44" width="10" height="18" fill="#e2e8f0" stroke="#64748b"/>
      <rect x="44" y="116" width="48" height="16" fill="#0f172a"/><rect x="62" y="132" width="12" height="40" fill="#22d3ee"/>
      ${T(68, 196, 'LC（2 連）', { anchor: 'middle', bold: true })}${T(68, 212, 'SFP / SFP+ で使う', { anchor: 'middle', size: 11 })}${T(68, 226, '小型。つまみを押して抜く', { anchor: 'middle', size: 11 })}
    </g>
    <g>
      <rect x="190" y="52" width="40" height="70" rx="2" fill="#2563eb" stroke="#1e3a8a"/><rect x="236" y="52" width="40" height="70" rx="2" fill="#2563eb" stroke="#1e3a8a"/>
      <rect x="203" y="40" width="14" height="14" fill="#e2e8f0" stroke="#64748b"/><rect x="249" y="40" width="14" height="14" fill="#e2e8f0" stroke="#64748b"/>
      <rect x="226" y="122" width="14" height="50" fill="#22d3ee"/>
      ${T(233, 196, 'SC（2 連）', { anchor: 'middle', bold: true })}${T(233, 212, '古い機器、成端箱（パッチパネル）', { anchor: 'middle', size: 11 })}${T(233, 226, '四角く大きい。押して挿す', { anchor: 'middle', size: 11 })}
    </g>
    <g>
      <rect x="350" y="60" width="90" height="34" rx="3" fill="#475569" stroke="#1e293b"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<circle cx="${358 + i * 6.7}" cy="77" r="2" fill="#22d3ee"/>`).join('')}
      <rect x="380" y="94" width="30" height="78" fill="#22d3ee"/>
      ${T(395, 196, 'MPO（12 芯）', { anchor: 'middle', bold: true })}${T(395, 212, 'QSFP の 40G / 100G SR4', { anchor: 'middle', size: 11 })}${T(395, 226, '1 本で複数の芯をまとめて接続', { anchor: 'middle', size: 11 })}
    </g>
    <g>
      <rect x="530" y="60" width="64" height="50" rx="3" fill="#e0f2fe" stroke="#0369a1" stroke-opacity=".6"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${537 + i * 6.5}" y="62" width="3.5" height="14" fill="#eab308"/>`).join('')}
      <path d="M548,60 l0,-14 l28,0 l0,14" fill="none" stroke="#0369a1" stroke-width="2"/>
      <rect x="548" y="110" width="28" height="62" fill="#3b82f6"/>
      ${T(562, 196, 'RJ45（LAN ケーブル）', { anchor: 'middle', bold: true })}${T(562, 212, 'UTP の銅線（芯線 8 本）', { anchor: 'middle', size: 11 })}${T(562, 226, 'ツメを押して抜く', { anchor: 'middle', size: 11 })}
    </g>
    ${note(244, ['コネクタの先端（フェルールの端面）に汚れやほこりが付くと、光が弱くなり',
      'エラーの原因になります。抜いたコネクタには必ずキャップを付け、',
      '挿す前に専用のクリーナーで清掃します。'])}`);

  // ---------------------------------------------------------------- 光ファイバの種類
  const fiberRow = (y, color, name, std, core, use) => `
    <rect x="40" y="${y}" width="200" height="16" rx="8" fill="${color}" stroke="#334155" stroke-width=".8"/>
    ${T(260, y + 13, name, { bold: true })}${T(400, y + 13, core, { size: 11 })}${T(500, y + 13, std, { size: 11 })}${T(40, y + 32, use, { size: 11, fill: '#475569' })}`;
  const fiber = svg(720, 380, `
    ${T(20, 26, '光ファイバの種類（外被の色で見分ける）', { size: 15, bold: true })}
    ${T(260, 54, '種類', { size: 11, fill: '#64748b' })}${T(400, 54, 'コア径', { size: 11, fill: '#64748b' })}${T(500, 54, '10G で届く距離の目安', { size: 11, fill: '#64748b' })}
    ${fiberRow(64, '#facc15', 'SMF（OS1 / OS2）', '10G-LR: 10km', '9µm', 'シングルモード。長距離・建物間。黄色が一般的。LR / ER / LX 系と組み合わせる')}
    ${fiberRow(116, '#22d3ee', 'MMF（OM3 / OM4）', '10G-SR: OM3 300m / OM4 400m', '50µm', 'マルチモード。サーバ室などの短距離。水色（OM4 は紫のことも）。SR / SX 系と組み合わせる')}
    ${fiberRow(168, '#fb923c', 'MMF（OM1 / OM2）', '10G-SR: 33m / 82m', '62.5 / 50µm', '古いマルチモード。オレンジ色。10G には向かない')}
    <g transform="translate(70,226)">
      <circle cx="40" cy="40" r="38" fill="#e0f2fe" stroke="#0369a1"/><circle cx="40" cy="40" r="3" fill="#facc15" stroke="#a16207"/>
      ${T(40, 96, 'SMF の断面', { anchor: 'middle', size: 11, bold: true })}${T(40, 110, 'コアが細い（9µm）', { anchor: 'middle', size: 11 })}
      <circle cx="170" cy="40" r="38" fill="#e0f2fe" stroke="#0369a1"/><circle cx="170" cy="40" r="15" fill="#22d3ee" stroke="#0e7490"/>
      ${T(170, 96, 'MMF の断面', { anchor: 'middle', size: 11, bold: true })}${T(170, 110, 'コアが太い（50µm）', { anchor: 'middle', size: 11 })}
    </g>
    <rect x="330" y="222" width="370" height="140" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
    ${T(344, 244, '外側の直径（クラッド 125µm）はどちらも同じです。', { size: 12 })}
    ${T(344, 264, 'モジュールとファイバの組み合わせを必ず合わせます。', { size: 12 })}
    ${T(344, 284, '　SR（850nm）× MMF、LR（1310nm）× SMF', { size: 12, bold: true })}
    ${T(344, 304, '両端のモジュールも同じ種類にそろえます。', { size: 12 })}
    ${T(344, 324, 'SR と LR を対向させるとリンクしません。', { size: 12 })}
    ${T(344, 344, '色はあくまで目安です。最後はラベル・図面で確認します。', { size: 12, fill: '#475569' })}`);

  // ---------------------------------------------------------------- UTP カテゴリ
  const utp = svg(720, 310, `
    ${T(20, 26, 'LAN ケーブル（UTP）のカテゴリ', { size: 15, bold: true })}
    <g transform="translate(30,46)">
      <rect x="0" y="0" width="660" height="26" fill="#e2e8f0"/>
      ${T(10, 18, 'カテゴリ', { bold: true })}${T(130, 18, '対応速度', { bold: true })}${T(300, 18, '最大長', { bold: true })}${T(400, 18, '使いどころ', { bold: true })}
      ${[['Cat5e', '1G', '100m', '一般的な PC・電話'], ['Cat6', '1G（10G は 55m まで）', '100m', 'PC・AP。10G には短距離のみ'], ['Cat6A', '10G', '100m', '10G のサーバ・Wi-Fi 6/7 の AP（2.5G/5G）'], ['Cat8', '25G / 40G', '30m', 'ラック内の短距離（使われる場面は少ない）']].map((r, i) => `
        <rect x="0" y="${26 + i * 28}" width="660" height="28" fill="${i % 2 ? '#f8fafc' : '#fff'}" stroke="#e2e8f0"/>
        ${T(10, 45 + i * 28, r[0], { bold: true })}${T(130, 45 + i * 28, r[1], { size: 12 })}${T(300, 45 + i * 28, r[2], { size: 12 })}${T(400, 45 + i * 28, r[3], { size: 12 })}`).join('')}
    </g>
    ${note(196, ['カテゴリはケーブルの外被に印字されています（例: CAT.6A）。',
      '100m はパッチケーブルも含めた全長です。',
      '断線・つぶれ・コネクタ不良があると、1G のはずが 100M でリンクしたり、',
      'CRC エラーが増えたりします。',
      '速度・デュプレックスは show interfaces status で確認します（a-1000 / a-full）。'])}`);

  // ---------------------------------------------------------------- ポートのランプ
  const led = (x, y, color, blink) => `<rect x="${x}" y="${y}" width="16" height="8" rx="2" fill="${color}" stroke="#334155" stroke-width=".6"/>${blink ? `<rect x="${x + 20}" y="${y}" width="16" height="8" rx="2" fill="${blink}" stroke="#334155" stroke-width=".6"/>` : ''}`;
  const leds = svg(720, 352, `
    ${T(20, 26, 'ポートのランプ（LED）の見方（Cisco Catalyst の例）', { size: 15, bold: true })}
    <rect x="30" y="44" width="660" height="56" rx="4" fill="#334155"/>
    ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${60 + i * 70}" y="62" width="44" height="30" rx="2" fill="#0f172a" stroke="#94a3b8"/>`).join('')}
    ${['#22c55e', '#22c55e', '#f59e0b', '#1e293b', '#22c55e', '#f59e0b'].map((c, i) => `<rect x="${66 + i * 70}" y="52" width="12" height="6" rx="1" fill="${c}"/>`).join('')}
    ${[0, 1].map(i => `<rect x="${500 + i * 80}" y="56" width="62" height="38" rx="2" fill="#0f172a" stroke="#94a3b8"/>`).join('')}
    ${T(531, 80, 'SFP', { anchor: 'middle', size: 10, fill: '#cbd5e1' })}${T(611, 80, 'SFP', { anchor: 'middle', size: 10, fill: '#cbd5e1' })}
    <g transform="translate(40,120)">
      ${[['#1e293b', null, '消灯', 'リンクしていない（ケーブル未接続・対向が停止・shutdown・光が届いていない）'],
         ['#22c55e', null, '緑 点灯', 'リンクしている（通信は少ない）'],
         ['#22c55e', '#1e293b', '緑 点滅', 'リンクして通信している'],
         ['#22c55e', '#f59e0b', '緑と黄 交互', 'リンクの異常（エラーが多いなど）'],
         ['#f59e0b', null, '黄（オレンジ）点灯', '転送していない（STP でブロック、err-disabled、管理上の無効など）'],
      ].map((r, i) => `${led(0, i * 30, r[0], r[1])}${T(50, i * 30 + 9, r[2], { bold: true })}${T(180, i * 30 + 9, r[3], { size: 12 })}`).join('')}
    </g>
    ${note(276, ['ランプの意味は機種によって違います。現地では取扱説明書の表で確認し、',
      'ランプの色と点滅を作業員に聞いて記録します。',
      '起動直後や、ポートを有効にした直後（STP の待ち時間）は、しばらく黄色のことがあります。'])}`);

  // ---------------------------------------------------------------- TX / RX
  const box = (x, y, name) => `<rect x="${x}" y="${y}" width="120" height="96" rx="4" fill="#d2e3fc" stroke="#1a56b0"/>${T(x + 60, y + 18, name, { anchor: 'middle', bold: true })}
    <rect x="${x + 70}" y="${y + 34}" width="36" height="16" fill="#f8fafc" stroke="#475569"/>${T(x + 88, y + 46, 'TX', { anchor: 'middle', size: 10, bold: true })}
    <rect x="${x + 70}" y="${y + 56}" width="36" height="16" fill="#f8fafc" stroke="#475569"/>${T(x + 88, y + 68, 'RX', { anchor: 'middle', size: 10, bold: true })}`;
  const boxR = (x, y, name) => `<rect x="${x}" y="${y}" width="120" height="96" rx="4" fill="#d2e3fc" stroke="#1a56b0"/>${T(x + 60, y + 18, name, { anchor: 'middle', bold: true })}
    <rect x="${x + 14}" y="${y + 34}" width="36" height="16" fill="#f8fafc" stroke="#475569"/>${T(x + 32, y + 46, 'TX', { anchor: 'middle', size: 10, bold: true })}
    <rect x="${x + 14}" y="${y + 56}" width="36" height="16" fill="#f8fafc" stroke="#475569"/>${T(x + 32, y + 68, 'RX', { anchor: 'middle', size: 10, bold: true })}`;
  const txrx = svg(720, 400, `${arrowDef}
    ${T(20, 26, '光の送信（TX）と受信（RX）— 2 本のファイバは「たすき掛け」にする', { size: 15, bold: true })}
    ${T(30, 56, '正しい接続', { bold: true, fill: '#15803d' })}
    ${box(30, 66, 'CORE-SW01')}${boxR(570, 66, 'DIST-SW02')}
    <path d="M136,108 C330,108 390,144 584,144" fill="none" stroke="#16a34a" stroke-width="2.5" marker-end="url(#ahg)"/>
    <path d="M584,108 C390,108 330,144 136,144" fill="none" stroke="#16a34a" stroke-width="2.5" marker-end="url(#ahg)"/>
    ${T(360, 100, 'ファイバ A：TX → 相手の RX', { anchor: 'middle', size: 11 })}${T(360, 162, 'ファイバ B：相手の TX → RX', { anchor: 'middle', size: 11 })}
    ${T(30, 206, '誤った接続（TX と TX、RX と RX がつながっている）', { bold: true, fill: '#b91c1c' })}
    ${box(30, 216, 'CORE-SW01')}${boxR(570, 216, 'DIST-SW02')}
    <path d="M136,258 L350,258" fill="none" stroke="#dc2626" stroke-width="2.5" marker-end="url(#ah)"/>
    <path d="M584,258 L370,258" fill="none" stroke="#dc2626" stroke-width="2.5" marker-end="url(#ah)"/>
    <line x1="136" y1="280" x2="584" y2="280" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="6 4"/>
    ${T(360, 250, 'TX 同士がつながり、光は相手の受信部に入らない', { anchor: 'middle', size: 11, fill: '#b91c1c' })}${T(360, 302, 'RX 同士のファイバには光が流れない → 両端とも受信なし', { anchor: 'middle', size: 11, fill: '#b91c1c' })}
    ${note(316, ['パッチケーブルは通常「A-B」（片側で入れ替わる）で作られています。',
      '途中に成端箱（パッチパネル）を挟むと、組み合わせで入れ替わりが打ち消されることがあります。',
      'その場合は片側の LC 2 連のクリップを外し、左右を入れ替えます。'])}`);

  // ---------------------------------------------------------------- 受信レベル
  const scaleX = d => 60 + (2 - d) * 26;   // +2 dBm → 60, -22 → 684
  const dom = svg(720, 320, `
    ${T(20, 26, '受信パワー（Rx dBm）の読み方（SFP-10G-SR の例）', { size: 15, bold: true })}
    <rect x="${scaleX(0.5)}" y="70" width="${scaleX(-1.0) - scaleX(0.5)}" height="26" fill="#fde68a"/>
    <rect x="${scaleX(-1.0)}" y="70" width="${scaleX(-9.9) - scaleX(-1.0)}" height="26" fill="#bbf7d0"/>
    <rect x="${scaleX(-9.9)}" y="70" width="${scaleX(-11.9) - scaleX(-9.9)}" height="26" fill="#fde68a"/>
    <rect x="${scaleX(-11.9)}" y="70" width="${scaleX(-22) - scaleX(-11.9)}" height="26" fill="#fecaca"/>
    <rect x="${scaleX(2)}" y="70" width="${scaleX(0.5) - scaleX(2)}" height="26" fill="#fecaca"/>
    ${T((scaleX(-1) + scaleX(-9.9)) / 2, 88, '正常範囲', { anchor: 'middle', bold: true, fill: '#166534' })}
    ${T((scaleX(-11.9) + scaleX(-22)) / 2, 88, '弱すぎる（エラー・リンクダウン）', { anchor: 'middle', size: 11, fill: '#991b1b' })}
    ${[2, 0, -2, -4, -6, -8, -10, -12, -14, -16, -18, -20, -22].map(d => `<line x1="${scaleX(d)}" y1="96" x2="${scaleX(d)}" y2="102" stroke="#334155"/>${T(scaleX(d), 116, d > 0 ? '+' + d : d, { anchor: 'middle', size: 11 })}`).join('')}
    ${T(scaleX(-1.0), 64, 'High Warn −1.0', { anchor: 'middle', size: 10 })}${T(scaleX(-9.9), 64, 'Low Warn −9.9', { anchor: 'middle', size: 10 })}${T(scaleX(-11.9) + 14, 136, 'Low Alarm −11.9', { anchor: 'middle', size: 10 })}
    ${T(30, 160, 'マイナスが大きいほど光が弱い。3 dB 下がると半分、10 dB 下がると 1/10 の強さです。', { size: 12 })}
    ${T(30, 180, '損失（dB）＝ 相手の送信パワー − 自分の受信パワー　例: −2.5 −（−3.4）＝ 0.9 dB', { size: 12, bold: true })}
    ${T(30, 200, '構内の MMF 数十 m なら損失は 1〜2 dB 程度。大きければ汚れ・曲げ・種類違いを疑います。', { size: 12 })}
    ${T(30, 220, '−40 dBm 前後や N/A は、光が届いていない状態（未接続、TX / RX の逆、対向の停止）。', { size: 12 })}
    ${note(236, ['閾値（Threshold）はモジュールの種類ごとに違います。',
      'show interfaces transceiver detail に表示される値と比べて判断します。',
      '設置直後の値を記録しておくと、後で少しずつ悪くなったときに気付けます。'])}`);

  NW.figs = {
    photos: { title: '光モジュールの実物写真', html: photos },
    sfp: { title: 'SFP / SFP+ モジュール', svg: sfp },
    insert: { title: 'スイッチのポートに挿したところ', svg: insert },
    formfactor: { title: 'モジュールの種類と見分け方', svg: formfactor },
    connectors: { title: '光コネクタと RJ45', svg: connectors },
    fiber: { title: '光ファイバの種類（SMF / MMF）', svg: fiber },
    utp: { title: 'LAN ケーブル（UTP）のカテゴリ', svg: utp },
    leds: { title: 'ポートのランプの見方', svg: leds },
    txrx: { title: '光の TX / RX', svg: txrx },
    dom: { title: '受信パワー（dBm）の読み方', svg: dom },
  };
  // 課題の本文に埋め込む（開閉できる図）
  NW.fig = (ids, open) => [].concat(ids).map(id => NW.figs[id] ? `<details class="fig"${open ? ' open' : ''}><summary>📷 図解: ${NW.figs[id].title}</summary><div class="fig-body">${NW.figs[id].html || NW.figs[id].svg}</div></details>` : '').join('');
})();
