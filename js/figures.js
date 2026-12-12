// 物理層の部品図解（SVG を自作。外部画像は使わない）
// NW.figs.<id> = { title, svg, note }。課題の scenario や「部品の図解」タブから NW.fig(id) で埋め込む。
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
    ${lead(166, 82, 90, 140)}${T(20, 156, '① ベール（取っ手）', { bold: true })}${T(20, 172, '倒して引くと抜ける', { size: 11 })}${T(20, 186, '色は波長の目印のことが多い', { size: 11 })}
    ${lead(186, 104, 250, 140)}${T(200, 156, '② 光コネクタの差込口', { bold: true })}${T(200, 172, 'LC 2 本（TX と RX）', { size: 11 })}${T(200, 186, 'を挿す', { size: 11 })}
    ${lead(330, 96, 420, 140)}${T(380, 156, '③ ラベル', { bold: true })}${T(380, 172, '型番・波長・ファイバ', { size: 11 })}${T(380, 186, '例: SR = 850nm / MMF', { size: 11 })}
    ${lead(462, 82, 600, 140)}${T(560, 156, '④ 端子（金色）', { bold: true })}${T(560, 172, 'スイッチの奥の', { size: 11 })}${T(560, 186, 'コネクタに挿さる', { size: 11 })}
    ${note(212, ['スイッチ側の差込口（SFP ポート）に端子側から挿し、カチッと止まるまで押し込みます。',
      '抜くときは光コネクタを先に抜き、ベールを倒して引きます。',
      '電源を入れたまま抜き差しできます（ホットスワップ）。',
      '!モジュールの先端や光コネクタの先からは光が出ています。のぞき込まないでください。',
      '外見はほぼ同じでも、型番（SR / LR / LX など）で波長と使えるケーブルが違います。',
      '必ずラベルと show inventory で型番を確認します。'])}`);

  // ---------------------------------------------------------------- 形状と速度
  const front = (x, y, w, h, label, sub, ports) => `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/>
    ${ports}
    ${T(x + w / 2, y + h + 18, label, { anchor: 'middle', bold: true })}${T(x + w / 2, y + h + 34, sub, { anchor: 'middle', size: 11, fill: '#475569' })}`;
  const lcPair = (x, y) => `<rect x="${x}" y="${y}" width="10" height="16" rx="2" fill="#1f2937"/><rect x="${x + 16}" y="${y}" width="10" height="16" rx="2" fill="#1f2937"/>`;
  const formfactor = svg(720, 300, `
    ${T(20, 26, 'モジュールの形と速度（正面から見た図・ほぼ実寸比）', { size: 15, bold: true })}
    ${front(60, 70, 54, 40, 'SFP', '1G（GLC-SX など）', lcPair(74, 82))}
    ${front(200, 70, 54, 40, 'SFP+', '10G（SFP-10G-SR）', lcPair(214, 82))}
    ${front(330, 70, 54, 40, 'SFP28', '25G', lcPair(344, 82))}
    ${front(440, 62, 74, 52, 'QSFP+ / QSFP28', '40G / 100G', `<rect x="452" y="78" width="50" height="18" rx="2" fill="#1f2937"/>${T(477, 91, 'MPO', { size: 9, anchor: 'middle', fill: '#fff' })}`)}
    ${front(590, 62, 74, 52, 'QSFP（LC 型）', '100G-LR4 など', lcPair(614, 80))}
    ${note(180, ['SFP・SFP+・SFP28 は同じ大きさで、見た目では区別できません。',
      '1G 専用のポートに SFP+ を挿してもリンクしません（逆に挿せるかは機種による）。',
      'QSFP は一回り大きく、40G / 100G 用です。',
      '短距離用（SR4）は 12 芯の MPO コネクタ、長距離用（LR4）は LC コネクタを使います。',
      'ポートの横の表記（例: 1/10G SFP+）で、挿せる種類と速度を確認します。'])}`);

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
      ${T(562, 196, 'RJ45（LAN ケーブル）', { anchor: 'middle', bold: true })}${T(562, 212, 'UTP の銅線。8 本の線', { anchor: 'middle', size: 11 })}${T(562, 226, 'ツメを押して抜く', { anchor: 'middle', size: 11 })}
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
    ${T(20, 26, '受信パワー（Rx dBm）の読み方 — SFP-10G-SR の例', { size: 15, bold: true })}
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
    sfp: { title: 'SFP / SFP+ モジュール', svg: sfp },
    formfactor: { title: 'モジュールの形と速度', svg: formfactor },
    connectors: { title: '光コネクタと RJ45', svg: connectors },
    fiber: { title: '光ファイバの種類（SMF / MMF）', svg: fiber },
    utp: { title: 'LAN ケーブル（UTP）のカテゴリ', svg: utp },
    leds: { title: 'ポートのランプの見方', svg: leds },
    txrx: { title: '光の TX / RX', svg: txrx },
    dom: { title: '受信パワー（dBm）の読み方', svg: dom },
  };
  // 課題の本文に埋め込む（開閉できる図）
  NW.fig = (ids, open) => [].concat(ids).map(id => NW.figs[id] ? `<details class="fig"${open ? ' open' : ''}><summary>📷 図解: ${NW.figs[id].title}</summary><div class="fig-body">${NW.figs[id].svg}</div></details>` : '').join('');
})();
