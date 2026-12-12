// Stage 8: ネットワーク設計（要件定義〜移行）。表の記入・並べ替え・観点比較で採点する
(function () {
  const { ip2n, n2ip } = ACL;
  const mask = p => p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
  const parseCidr = v => { const m = String(v).trim().match(/^(\d+\.\d+\.\d+\.\d+)\s*\/\s*(\d+)$/); if (!m) return null; const n = ip2n(m[1]); const p = +m[2]; if (n == null || isNaN(n) || p < 8 || p > 30) return null; return { n, p, net: (n & mask(p)) >>> 0 }; };
  const isIp = v => /^\d+\.\d+\.\d+\.\d+$/.test(String(v).trim()) && String(v).trim().split('.').every(x => +x >= 0 && +x <= 255);

  // ---------------------------------------------------------------- Lv1: フロアの VLAN・ポート割当
  const floorVlan = {
    id: 'design-floor-vlan-ports', stage: 8, level: 1, type: 'design', time: '15分',
    title: '設計ルールに沿ってフロア増設の VLAN とポート割当を決める',
    skills: ['VLAN 設計', 'ポート割当', '設計ルールの適用'],
    scenario: `
      <p>5F を増床し、48 ポートのアクセススイッチ ACC-SW51 を 1 台追加します。社内の設計ルールに沿って、VLAN ID と用途ごとのポート範囲を決めてください。</p>
      <div class="card" style="background:#f8fafc"><b>設計ルール（抜粋）</b><ul>
        <li>VLAN ID = <b>フロア番号 × 100 + 用途番号</b>（用途番号: 業務PC 10、IP電話 20、プリンタ 30、無線AP 40、管理 99）</li>
        <li>ポートは用途ごとに連続した範囲で割り当てる。<b>Gi1/0/1〜2 はアップリンク予約</b>、<b>Gi1/0/48 は保守用</b>で使わない</li>
        <li>業務PCは IP 電話経由で接続（同じポートに音声 VLAN も設定）。台数: 業務席 32、プリンタ 4、無線AP 6</li>
        <li>用途の並びは「業務PC → プリンタ → 無線AP」の順に若い番号から詰め、残りは未使用</li></ul></div>`,
    tasks: [
      { kind: 'table', title: 'VLAN ID', q: '5F の各用途の VLAN ID を記入してください。', rowHead: '用途',
        cols: [{ key: 'vlan', label: 'VLAN ID', placeholder: '例: 410' }],
        rows: [{ label: '業務PC' }, { label: 'IP電話（音声VLAN）' }, { label: 'プリンタ' }, { label: '無線AP' }, { label: '管理' }],
        check: rows => { const want = [510, 520, 530, 540, 599]; const errors = {}; rows.forEach((r, i) => { if (+r.vlan !== want[i]) errors[i] = 'ルール: フロア×100＋用途番号'; }); return Object.keys(errors).length ? { errors } : true; },
        answerText: '業務PC 510 / 音声 520 / プリンタ 530 / 無線AP 540 / 管理 599',
        explain: 'ルールで機械的に決まる値は、誰が設計しても同じになることが大事です。VLAN ID からフロアと用途が分かるので、障害対応のときにも迷いません。' },
      { kind: 'table', title: 'ポート範囲', q: '用途ごとのポート範囲を記入してください（例: <code>Gi1/0/3-34</code>）。', rowHead: '用途',
        cols: [{ key: 'range', label: 'ポート範囲', placeholder: 'Gi1/0/x-y' }],
        rows: [{ label: '業務PC（32 席）' }, { label: 'プリンタ（4 台）' }, { label: '無線AP（6 台）' }, { label: '未使用' }],
        check: rows => {
          const want = [[3, 34], [35, 38], [39, 44], [45, 47]]; const errors = {};
          rows.forEach((r, i) => { const m = r.range.replace(/\s/g, '').toLowerCase().match(/^(?:gi1\/0\/)?(\d+)-(?:gi1\/0\/)?(\d+)$/); if (!m || +m[1] !== want[i][0] || +m[2] !== want[i][1]) errors[i] = 'アップリンク予約(1-2)の次から、業務PC→プリンタ→無線APの順に詰める'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '業務PC Gi1/0/3-34 / プリンタ Gi1/0/35-38 / 無線AP Gi1/0/39-44 / 未使用 Gi1/0/45-47（48 は保守用）',
        explain: '未使用ポートは shutdown し、どこにもつながらない未使用 VLAN に入れておきます。' },
      { kind: 'multi', title: 'ポート設定のテンプレート', q: '業務PC用ポート（IP 電話経由）の設定として正しいものをすべて選んでください。',
        options: ['switchport mode access / switchport access vlan 510', 'switchport voice vlan 520', 'spanning-tree portfast edge と bpduguard', 'switchport mode trunk で全 VLAN を許可'],
        answer: [0, 1, 2], explain: 'IP 電話はアクセスポートの音声 VLAN（voice vlan）で収容します。トランクにすると、PC 側から任意の VLAN に入れてしまいます。' },
    ],
    debrief: `<h3>設計ルールの役割</h3><ul><li>ルール化された設計は、担当者が変わっても同じ結果になり、レビューも「ルールどおりか」で済む。</li><li>例外（保守ポート、予約ポート）もルールに明記しておく。</li><li>決めた値はパラメータシート（設計書の表）にまとめ、設定はそこから作る。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv1: 命名規則・description
  const naming = {
    id: 'design-naming-rules', stage: 8, level: 1, type: 'design', time: '15分',
    title: '命名規則に沿ってホスト名とインターフェースの説明を付ける',
    skills: ['命名規則', 'description', 'パラメータシート'],
    scenario: `
      <div class="card" style="background:#f8fafc"><b>命名規則（抜粋）</b><ul>
        <li>ホスト名: <code>拠点コード-種別-フロア番号2桁-連番2桁</code>（拠点: 東京本社 TKY、大阪 OSA ／ 種別: コア CS、アクセス AS、ルータ RT）。英大文字</li>
        <li>拠点にフロアの概念がない機器（WAN ルータ）はフロア番号を <code>00</code></li>
        <li>IF の description: <code>接続種別_対向ホスト名_対向IF</code>（種別: UL=上位へ、DL=下位へ、PC=端末席、AP=無線AP）。対向 IF は省略形（Gi1/0/1）</li></ul></div>`,
    tasks: [
      { kind: 'table', title: 'ホスト名', q: '次の機器のホスト名を記入してください。', rowHead: '機器',
        cols: [{ key: 'name', label: 'ホスト名', placeholder: 'XXX-XX-00-00' }],
        rows: [{ label: '東京本社 3F の 2 台目のアクセススイッチ' }, { label: '大阪の 1 台目の WAN ルータ' }, { label: '東京本社 B1F（地下は 00 とする）の 1 台目のコアスイッチ' }],
        check: rows => { const want = ['TKY-AS-03-02', 'OSA-RT-00-01', 'TKY-CS-00-01']; const errors = {}; rows.forEach((r, i) => { if (r.name.trim() !== want[i]) errors[i] = r.name.trim().toUpperCase() === want[i] ? '英大文字で' : 'ルールを確認'; }); return Object.keys(errors).length ? { errors } : true; },
        answerText: 'TKY-AS-03-02 / OSA-RT-00-01 / TKY-CS-00-01' },
      { kind: 'table', title: 'インターフェースの description', q: 'TKY-AS-03-02 の次の IF に付ける description を記入してください。', rowHead: 'IF と接続先',
        cols: [{ key: 'd', label: 'description' }],
        rows: [{ label: 'Gi1/0/1 → TKY-CS-00-01 の Gi1/0/12' }, { label: 'Gi1/0/40 → 無線 AP「TKY-AP-03-05」の Gi0' }],
        check: rows => { const want = ['UL_TKY-CS-00-01_Gi1/0/12', 'AP_TKY-AP-03-05_Gi0']; const errors = {}; rows.forEach((r, i) => { if (r.d.trim() !== want[i]) errors[i] = '接続種別_対向ホスト名_対向IF'; }); return Object.keys(errors).length ? { errors } : true; },
        answerText: 'UL_TKY-CS-00-01_Gi1/0/12 / AP_TKY-AP-03-05_Gi0' },
      { kind: 'multi', title: '命名規則の効果', q: '命名規則と description を揃えることの効果として正しいものをすべて選んでください。',
        options: ['監視のアラート名やログから、場所と機器の役割がすぐ分かる', 'show interfaces description で配線先をたどれる（構成図と照合できる）', '自動化のスクリプトで、名前から種別・拠点を判定できる', '通信速度が上がる'],
        answer: [0, 1, 2], explain: '名前は監視・ログ・自動化・台帳の「キー」になります。後から変えるのは大変なので、最初の設計で決めておきます。' },
    ],
    debrief: `<h3>命名規則のポイント</h3><ul><li>長さ・使える文字（DNS で使える英数字とハイフン）・大文字小文字を決める。</li><li>拠点・種別・場所・連番など、運用で必要な情報を入れる。</li><li>description は「対向」を書くと、配線確認と障害時の影響範囲の特定が速くなる。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv2: 拠点の IP アドレス設計（自動採点）
  const segs = [
    { label: '業務PC（120 台、将来 +30%）', need: 156 },
    { label: 'IP 電話（120 台）', need: 120 },
    { label: '無線 社員（同時 200 台）', need: 200 },
    { label: 'プリンタ・複合機（20 台）', need: 20 },
    { label: '機器管理（30 台）', need: 30 },
    { label: 'WAN 接続（ルータ間 P2P）', need: 2 },
  ];
  const branchIp = {
    id: 'design-branch-ip-plan', stage: 8, level: 2, type: 'design', time: '30分',
    title: '新拠点に払い出された /22 を各セグメントに割り当てる',
    skills: ['アドレス設計', 'VLSM', 'GW の決め方', 'DHCP 範囲'],
    scenario: `
      <p>新拠点に <b>10.64.20.0/22</b> が払い出されました。この範囲で次のセグメントを設計してください。台数は GW 用のアドレスも含めて収容できること（「将来 +30%」は将来分を含めた台数で考える）。</p>
      <ul><li>大きいセグメントから順に、/22 の先頭から隙間なく割り当てる（ルール）</li><li>GW は各セグメントの<b>先頭の使用可能アドレス</b>（ルール）</li><li>余った範囲は将来用に残す</li></ul>`,
    tasks: [
      { kind: 'table', title: 'アドレス割当', q: '各セグメントのネットワーク（CIDR 表記）と GW を記入してください。採点では、収容台数・境界・重複・/22 内か・割当順・GW を確認します。', rowHead: 'セグメント（必要台数）',
        cols: [{ key: 'net', label: 'ネットワーク', placeholder: 'CIDR（a.b.c.d/nn）' }, { key: 'gw', label: 'GW', placeholder: 'a.b.c.d' }],
        rows: segs.map(s => ({ label: `${s.label} → ${s.need} 台` })),
        check: rows => {
          const errors = {}; const blk = ip2n('10.64.20.0'), blkEnd = blk + 1024;
          const parsed = rows.map(r => parseCidr(r.net));
          parsed.forEach((c, i) => {
            const r = rows[i];
            if (!c) { errors[i] = 'CIDR 表記で（例 10.64.20.0/24）'; return; }
            if (c.n !== c.net) { errors[i] = `境界に乗っていない（/${c.p} なら ${n2ip(c.net)}）`; return; }
            const size = 2 ** (32 - c.p);
            if (size - 2 < segs[i].need) { errors[i] = `/${c.p} は ${size - 2} 台まで。足りない`; return; }
            let pmin = 30; while (2 ** (32 - pmin) - 2 < segs[i].need) pmin--;
            if (c.p < pmin) { errors[i] = `大きすぎる（/${pmin} で足りる）`; return; }
            if (c.net < blk || c.net + size > blkEnd) { errors[i] = '/22 の範囲外'; return; }
            if (!isIp(r.gw) || ip2n(r.gw.trim()) !== c.net + 1) { errors[i] = `GW は先頭の使用可能アドレス（${n2ip(c.net + 1)}）`; return; }
          });
          for (let i = 0; i < parsed.length; i++) for (let j = i + 1; j < parsed.length; j++) {
            const a = parsed[i], b = parsed[j]; if (!a || !b) continue;
            const ae = a.net + 2 ** (32 - a.p), be = b.net + 2 ** (32 - b.p);
            if (a.net < be && b.net < ae) { errors[j] = errors[j] || `「${segs[i].label.split('（')[0]}」と重複`; }
          }
          if (Object.keys(errors).length) return { errors };
          // 割当順（大きい順に先頭から詰める）
          const order = parsed.map((c, i) => ({ i, c })).sort((x, y) => x.c.p - y.c.p || x.i - y.i);
          let cur = blk;
          for (const o of order) { if (o.c.net !== cur) return { msg: '収容はできていますが、ルール「大きいセグメントから順に先頭から隙間なく」になっていません。サイズの大きい順に並べ、前のセグメントの直後から割り当てます。' }; cur += 2 ** (32 - o.c.p); }
          return true;
        },
        answerText: '業務PC 10.64.20.0/24 (GW .1) / 無線 10.64.21.0/24 (GW 10.64.21.1) / 電話 10.64.22.0/25 (GW 10.64.22.1) / 管理 10.64.22.128/27 (GW .129) / プリンタ 10.64.22.160/27 (GW .161) / WAN 10.64.22.192/30 (GW .193)',
        explain: '必要台数 → 最小のプレフィックス: 業務PC 156 → /24、無線 200 → /24、電話 120 → /25、管理 30 → /27、プリンタ 20 → /27、WAN 2 → /30。大きい順に先頭から: 10.64.20.0/24、10.64.21.0/24、10.64.22.0/25、10.64.22.128/27、10.64.22.160/27、10.64.22.192/30。10.64.22.196 〜 10.64.23.255 が将来用に残ります。' },
      { kind: 'input', title: 'DHCP の除外範囲', q: '業務PC セグメント（10.64.20.0/24）では、GW と HSRP 用に先頭 10 アドレス（.1〜.10）を DHCP で配らないことにします。<code>ip dhcp excluded-address</code> の行を書いてください。',
        placeholder: 'ip dhcp excluded-address ...', check: v => /^ip dhcp excluded-address 10\.64\.20\.1 10\.64\.20\.10$/i.test(v.trim().replace(/\s+/g, ' ')) ? true : '書式: ip dhcp excluded-address <開始> <終了>',
        answerText: 'ip dhcp excluded-address 10.64.20.1 10.64.20.10' },
      { kind: 'choice', title: '集約', q: 'この拠点の経路を本社へ 1 本で広告するときの集約経路は？',
        options: ['10.64.20.0/24', '10.64.20.0/22', '10.64.0.0/16', '10.64.20.0/23'], answer: 1,
        explain: '払い出された /22 をそのまま集約経路にできるのが、拠点単位のブロック払い出しの利点です（将来用の範囲を含めても他拠点と重ならない）。' },
    ],
    debrief: `<h3>アドレス設計の手順</h3><ol><li>セグメントごとの必要台数（将来分・GW・機器を含む）を出す</li><li>最小のプレフィックスを決める</li><li>大きい順に境界をそろえて割り当て、余りを連続した将来用に残す</li><li>GW・DHCP 範囲・固定 IP 範囲のルールを決める</li><li>集約経路を確認する</li></ol>`,
  };

  // ---------------------------------------------------------------- Lv2: WAN 帯域の見積もり
  const bw = {
    id: 'design-wan-bandwidth', stage: 8, level: 2, type: 'design', time: '25分',
    title: '拠点の WAN 帯域を見積もる',
    skills: ['帯域見積もり', '同時利用率', 'ピーク', 'QoS 設計の前提'],
    scenario: `
      <p>社員 200 名の拠点の WAN 帯域を見積もります。利用状況の調査結果は次のとおりです。</p>
      <table class="dtable"><tr><th>用途</th><th>1 人あたり</th><th>同時利用率（ピーク時）</th></tr>
        <tr><td>Web 会議（映像あり）</td><td>2.5 Mbps</td><td>30%</td></tr>
        <tr><td>IP 電話（G.711, 1 通話）</td><td>0.1 Mbps</td><td>20%</td></tr>
        <tr><td>業務システム・Web</td><td>0.5 Mbps</td><td>60%</td></tr>
        <tr><td>ファイルサーバ（本社）</td><td>1 Mbps</td><td>20%</td></tr></table>
      <p>回線は 50M / 100M / 200M / 500M のメニューから選びます。<b>ピーク時の合計が回線帯域の 70% 以下</b>になるよう選ぶ方針です。</p>`,
    tasks: [
      { kind: 'table', title: '用途ごとのピーク帯域', q: '用途ごとのピーク時帯域（Mbps）を計算してください（200 名 × 1 人あたり × 同時利用率）。', rowHead: '用途',
        cols: [{ key: 'v', label: 'ピーク帯域 (Mbps)' }],
        rows: [{ label: 'Web 会議' }, { label: 'IP 電話' }, { label: '業務システム・Web' }, { label: 'ファイルサーバ' }],
        check: rows => { const want = [150, 4, 60, 40]; const errors = {}; rows.forEach((r, i) => { if (Math.abs(parseFloat(r.v) - want[i]) > 0.5) errors[i] = `200 × 1 人あたり × 同時利用率`; }); return Object.keys(errors).length ? { errors } : true; },
        answerText: 'Web 会議 150 / 電話 4 / 業務 60 / ファイル 40（合計 254 Mbps）' },
      { kind: 'choice', title: '回線の選定', q: '合計 254 Mbps。方針（ピーク合計が回線の 70% 以下）を満たす最小の回線は？',
        options: ['200M', '500M', '100M', '50M'], answer: 1,
        explain: '254 ÷ 0.7 = 363 Mbps 以上が必要 → 500M。200M では使用率 127% で溢れます。費用が厳しい場合は、Web 会議をインターネットへ直接出す（ローカルブレイクアウト）と WAN の必要帯域を大きく減らせます。' },
      { kind: 'input', title: 'ローカルブレイクアウトの効果', q: 'Web 会議の通信を拠点からインターネットへ直接出すと、WAN の必要帯域（70% 方針込み）は何 Mbps 以上になりますか？（整数に切り上げ）',
        placeholder: 'Mbps', check: v => { const n = parseFloat(v); return n >= 148 && n <= 149 ? true : '(254 − 150) ÷ 0.7 を計算します。'; },
        answerText: '149 Mbps 以上（104 ÷ 0.7 = 148.6）→ 200M 回線で収まる', explain: '用途ごとに経路を分ける設計で、回線費用を抑えられることがあります。インターネット回線側の帯域とセキュリティ（拠点の FW）も合わせて検討します。' },
      { kind: 'design', title: '見積もり結果のまとめ', q: '見積もりの前提・結果・リスクを、上司に報告する形で箇条書きにしてください。',
        points: [
          { label: '前提（人数・用途別の単価・同時利用率、調査方法）', kw: /(前提|同時利用率|調査)/ },
          { label: '結果（用途別の内訳と合計、選定した回線）', kw: /(合計|254|内訳|500|200)/ },
          { label: '余裕率（70% 方針）の根拠', kw: /(70|余裕|バースト)/ },
          { label: '代替案（ローカルブレイクアウト等）と費用の比較', kw: /(ブレイクアウト|代替|費用|コスト)/ },
          { label: '音声を守る QoS の必要性', kw: /(qos|優先|音声)/i },
          { label: '導入後の実測（使用率監視）で見直す', kw: /(実測|監視|見直)/ },
        ],
        model: `<ul><li>前提: 社員 200 名、用途別の 1 人あたり帯域と同時利用率は現行拠点の監視データとアンケートから算出。</li><li>結果: ピーク 254 Mbps（Web 会議 150、業務 60、ファイル 40、電話 4）。70% 方針で 363 Mbps 以上 → 500M 回線。</li><li>代替案: Web 会議をローカルブレイクアウトすると WAN は 104 Mbps → 200M 回線で可。インターネット回線の増強費用と比較して判断。</li><li>リスク: 同時利用率の想定超過。音声は QoS（LLQ）で保護。</li><li>導入後: 使用率を 5 分平均・ピークで監視し、3 か月後に見直す。</li></ul>` },
    ],
    debrief: `<h3>帯域見積もりのポイント</h3><ul><li>「人数 × 単価 × 同時利用率」を用途ごとに出し、根拠（調査データ）を残す。</li><li>平均ではなくピークで見積もり、余裕率を決めておく。</li><li>導入後に実測し、見積もりとの差を次回の設計に反映する。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv2: 監視設計
  const monitor = {
    id: 'snmp-monitor-design', stage: 8, level: 2, type: 'design', time: '25分',
    title: '拠点ネットワークの監視項目を設計する',
    skills: ['SNMP 監視', 'しきい値', '冗長性監視', 'カウンタの扱い'],
    scenario: `
      <p>新拠点（ルータ 2 台、コアスイッチ 2 台（LAG・HSRP）、アクセス 10 台、10G アップリンクあり）の監視を設計します。監視サーバは SNMPv3 でポーリングし、トラップと syslog も受信できます。</p>`,
    tasks: [
      { kind: 'input', title: 'カウンタの一周', q: '32 bit の IF カウンタ（ifInOctets、最大 2^32 バイト）は、10Gbps で流れ続けると約何秒で一周しますか？（小数第1位）',
        placeholder: '秒', check: v => { const n = parseFloat(v); return Math.abs(n - 3.4) < 0.15 ? true : '2^32 バイト × 8 ÷ 10^10 bps'; },
        answerText: '約 3.4 秒', explain: '2^32 × 8 ÷ 10,000,000,000 ≒ 3.4 秒。5 分間隔のポーリングでは何周したか分からず、使用率を正しく計算できません。1G 以上の IF は 64 bit カウンタ（ifHCInOctets）を使います。' },
      { kind: 'multi', title: '冗長性の監視', q: '「冗長が片方欠けているが通信は止まっていない」状態を検知するための監視をすべて選んでください。',
        options: ['LAG のメンバーポートごとのリンク状態（Po 全体だけでなく）', 'HSRP の状態変化（トラップ / syslog）', '電源ユニット・ファンの状態（ENTITY / ベンダ MIB）', '機器への ping のみ'],
        answer: [0, 1, 2], explain: 'ping や Po 全体の状態だけでは、冗長の片系障害に気づけません。気づかないまま 2 つ目の障害が起きると全断になります。' },
      { kind: 'table', title: 'しきい値の設計', q: '次の監視項目のしきい値（警告）を決めてください。目安: CPU は 5 分平均、IF 使用率は 5 分平均。', rowHead: '項目',
        cols: [{ key: 'v', label: '警告しきい値（%）' }],
        rows: [{ label: 'CPU 使用率（5 分平均）' }, { label: 'WAN 回線の使用率（5 分平均）' }],
        check: rows => { const a = parseFloat(rows[0].v), b = parseFloat(rows[1].v); const errors = {}; if (!(a >= 60 && a <= 90)) errors[0] = '60〜90% 程度が一般的'; if (!(b >= 60 && b <= 85)) errors[1] = '設計の余裕率（70% など）に合わせる'; return Object.keys(errors).length ? { errors } : true; },
        answerText: 'CPU 80%、WAN 70%（帯域見積もりの余裕率と合わせる）', explain: 'しきい値は低すぎるとアラートが多すぎて無視されるようになり、高すぎると手遅れになります。導入後に実績を見て調整します。' },
      { kind: 'design', title: '監視設計のまとめ', q: '監視項目の一覧（死活・性能・冗長・ログ）と、ポーリング間隔、通知先、SNMP の方式を箇条書きでまとめてください。',
        points: [
          { label: '死活監視（ping・SNMP 応答）', kw: /(死活|ping)/i },
          { label: '性能（IF 使用率は 64 bit カウンタ、CPU・メモリ）', kw: /(64|hc|使用率|cpu)/i },
          { label: '冗長性（LAG メンバー、HSRP、電源/ファン）', kw: /(lag|hsrp|電源|冗長)/i },
          { label: 'トラップ / syslog（linkDown、重要度の扱い）', kw: /(トラップ|trap|syslog)/i },
          { label: 'SNMPv3 authPriv', kw: /(v3|authpriv)/i },
          { label: '通知先・エスカレーションと、アラートの重要度分け', kw: /(通知|エスカレ|重要度|メール)/ },
        ],
        model: `<ul><li>死活: 全機器 ping（1 分）、SNMP 応答。</li><li>性能: IF 使用率（ifHCIn/OutOctets、5 分）、エラー（ifInErrors 増分）、CPU・メモリ（5 分）。</li><li>冗長: LAG メンバーごとの ifOperStatus、HSRP 状態変化、電源・ファン（ENTITY-MIB / ベンダ MIB）、ルーティング隣接（OSPF/BGP のピア状態）。</li><li>ログ: syslog を集約（warning 以上を通知対象）、linkDown/Up トラップ。時刻は NTP で同期。</li><li>方式: SNMPv3 authPriv（SHA/AES）、監視サーバからのみ許可（ACL）。</li><li>通知: 重大（全断・冗長欠損）は即時電話、警告はメール。営業時間外のエスカレーション先を決める。</li></ul>` },
    ],
    debrief: `<h3>監視設計のポイント</h3><ul><li>「止まった」だけでなく「冗長が欠けた」「溢れそう」を検知する。</li><li>高速 IF は 64 bit カウンタ。</li><li>アラートは重要度で分け、対応手順（誰が何をするか）とセットで決める。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv3: 拠点間接続方式の選定
  const wanSel = {
    id: 'design-wan-selection', stage: 8, level: 3, type: 'design', time: '35分',
    title: '拠点間接続の方式を選定する（閉域網・インターネット VPN・SD-WAN）',
    skills: ['WAN 方式選定', 'IP-VPN / 広域イーサ', 'インターネット VPN', 'SD-WAN'],
    scenario: `
      <p>本社・DC と全国 40 拠点（各 10〜50 名）を結ぶ WAN を更改します。要件は次のとおりです。</p>
      <ul><li>基幹システム（DC）への通信は品質（遅延・損失）を安定させたい。IP 電話も使う</li>
      <li>SaaS（Microsoft 365、Web 会議）の利用が急増しており、DC 経由のインターネットが混雑している</li>
      <li>回線費用を現行（全拠点 IP-VPN 100M）から 2 割削減したい</li>
      <li>拠点に NW 技術者はいない。拠点機器の設定変更は本社から一元管理したい</li></ul>`,
    tasks: [
      { kind: 'multi', title: '方式の特徴', q: '方式の特徴として正しいものをすべて選んでください。',
        options: ['IP-VPN（閉域網）は品質が安定し SLA があるが、費用が高め', 'インターネット VPN は安価だが、遅延・損失がベストエフォートで品質の保証はない', 'SD-WAN は複数回線をアプリごとに使い分け、拠点機器を集中管理できる', 'インターネット VPN は暗号化されないので安全ではない'],
        answer: [0, 1, 2], explain: 'インターネット VPN は IPsec 等で暗号化されます。弱点は「品質が保証されない」点です。' },
      { kind: 'choice', title: '要件に合う方式', q: '要件をバランスよく満たす構成として最も適切なのは？',
        options: ['全拠点を IP-VPN 200M に増速する', '全拠点をインターネット VPN のみにする', '閉域網（基幹・電話）+ インターネット回線（SaaS はローカルブレイクアウト、閉域網のバックアップ）を SD-WAN 機器で使い分ける', '拠点ごとに担当者が自由に選ぶ'],
        answer: 2, explain: '基幹と電話は品質の安定した閉域網、SaaS は拠点から直接インターネットへ。2 回線を SD-WAN でアプリごとに振り分け、片方の障害時はもう一方へ迂回します。閉域網を細くできるので費用削減にもつながります。' },
      { kind: 'multi', title: 'ローカルブレイクアウトの注意点', q: '拠点から SaaS へ直接インターネットに出す場合に、設計で考慮すべきことをすべて選んでください。',
        options: ['拠点ごとのセキュリティ（FW / SWG / クラウドプロキシ）', 'SaaS の宛先を IP やドメインで判定する方法と、その更新', 'ログの集約（本社でアクセス記録を確認できるか）', '拠点の利用者数は考えなくてよい'],
        answer: [0, 1, 2], explain: 'DC の FW・プロキシを通らなくなる分、拠点またはクラウド側でのセキュリティとログ取得を設計します。' },
      { kind: 'design', title: '方式選定書', q: '選定した方式と理由、構成（回線・機器）、障害時の動作、費用の見通し、移行の進め方を箇条書きでまとめてください。',
        points: [
          { label: '閉域網とインターネットの併用（役割分担）', kw: /(閉域|ip-?vpn|広域イーサ).*(インターネット)|インターネット.*(閉域|ip-?vpn)/i },
          { label: 'SD-WAN でアプリごとに振り分け・集中管理', kw: /sd-?wan/i },
          { label: 'SaaS のローカルブレイクアウトとセキュリティ（SWG 等）', kw: /(ブレイクアウト|swg|プロキシ|sase)/i },
          { label: '片回線障害時の迂回（品質低下の許容範囲）', kw: /(障害|迂回|バックアップ|切替)/ },
          { label: '費用の比較（現行比）', kw: /(費用|コスト|削減|2割|20%)/ },
          { label: '移行はパイロット拠点から段階的に', kw: /(パイロット|段階|先行)/ },
        ],
        model: `<ul><li>方式: 閉域網（帯域 30M に縮小、基幹・電話）＋インターネット回線（光 1G ベストエフォート）を SD-WAN 機器で併用。</li><li>振り分け: 電話・基幹は閉域網優先、SaaS はインターネットへ直接（SWG/クラウドプロキシ経由）、その他は空いている方。</li><li>障害時: 閉域網障害時は基幹・電話をインターネット VPN へ迂回（品質低下を許容、電話は QoS で優先）。インターネット障害時は SaaS を閉域網経由（DC のプロキシ）へ。</li><li>管理: SD-WAN のコントローラで設定・監視を一元化。拠点はゼロタッチ導入。</li><li>費用: 閉域網の縮小で現行比 −25%（インターネット回線・SD-WAN 利用料込み）を試算。</li><li>移行: パイロット 3 拠点で 1 か月評価 → 月 10 拠点ずつ。</li></ul>` },
    ],
    debrief: `<h3>方式選定の進め方</h3><ul><li>要件を「品質・費用・運用・セキュリティ」に分けて、方式ごとに評価表を作る。</li><li>単一方式にこだわらず、通信の種類ごとに最適な経路を使い分ける。</li><li>選ばなかった案と理由を残す。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv3: セキュリティゾーンとポリシー（ACL 評価器で自動採点）
  const fwPkts = [
    { d: '社内 PC → DMZ Web (10.100.1.10) HTTPS', p: { proto: 'tcp', src: '10.10.5.20', dst: '10.100.1.10', dport: 443 }, want: 'permit' },
    { d: 'インターネット → DMZ Web HTTPS', p: { proto: 'tcp', src: '198.51.100.7', dst: '10.100.1.10', dport: 443 }, want: 'permit' },
    { d: 'インターネット → DMZ Web SSH', p: { proto: 'tcp', src: '198.51.100.7', dst: '10.100.1.10', dport: 22 }, want: 'deny' },
    { d: 'DMZ Web → 社内 DB (10.10.200.5) 5432', p: { proto: 'tcp', src: '10.100.1.10', dst: '10.10.200.5', dport: 5432 }, want: 'permit' },
    { d: 'DMZ Web → 社内 PC (10.10.5.20) SMB 445', p: { proto: 'tcp', src: '10.100.1.10', dst: '10.10.5.20', dport: 445 }, want: 'deny' },
    { d: 'DMZ の別サーバ (10.100.1.11) → 社内 DB 5432', p: { proto: 'tcp', src: '10.100.1.11', dst: '10.10.200.5', dport: 5432 }, want: 'deny' },
    { d: 'ゲスト (172.16.0.50) → 社内 PC', p: { proto: 'tcp', src: '172.16.0.50', dst: '10.10.5.20', dport: 445 }, want: 'deny' },
  ];
  const fw = {
    id: 'fw-zone-policy-design', stage: 8, level: 3, type: 'design', time: '35分',
    title: 'DMZ の Web サーバ公開に合わせてゾーンとポリシーを設計する',
    skills: ['セキュリティゾーン', 'FW ポリシー', 'DMZ', '最小権限'],
    scenario: `
      <p>新しい Web サーバ（10.100.1.10）を DMZ に置き、インターネットと社内に HTTPS で公開します。Web サーバは社内の DB（10.10.200.5, TCP 5432）にだけアクセスします。</p>
      <p>ゾーン: 社内（10.10.0.0/16）、DMZ（10.100.1.0/24）、ゲスト（172.16.0.0/16）、インターネット。FW はステートフル（戻りの通信は自動で許可）です。</p>
      <p>ポリシーは、以下の通信要件を満たすように、ACL の書式（上から評価、末尾は暗黙の deny）で書いてください。ゾーンの区別は送信元・宛先のアドレスで表します（インターネット = any）。</p>`,
    tasks: [
      { kind: 'multi', title: 'ゾーン設計の原則', q: 'ゾーン設計の原則として正しいものをすべて選んでください。',
        options: ['外部に公開するサーバは社内とは別のゾーン（DMZ）に置く', 'DMZ から社内へは、必要な宛先・ポートだけを許可する（DMZ のサーバが乗っ取られた場合の被害を限定）', 'ステートフル FW では、戻りの通信用の許可ルールは不要', '社内から DMZ へはすべて許可してよい'],
        answer: [0, 1, 2], explain: '社内 → DMZ も、必要なサービスだけに絞るのが基本です（管理用 SSH は管理端末からだけ、など）。' },
      { kind: 'text', title: 'ポリシーを書く', q: `次の要件を満たす ACL を書いてください（1 行 1 ルール、<code>permit tcp 送信元 ワイルドカード 宛先 ... eq ポート</code> の書式。<code>host</code> / <code>any</code> も使えます）。<br>採点では次の通信を評価します:<ul>${fwPkts.map(x => `<li>${x.d} → <b>${x.want === 'permit' ? '許可' : '拒否'}</b></li>`).join('')}</ul>`,
        placeholder: 'permit tcp any host 10.100.1.10 eq 443\n...',
        check: v => {
          let acl; try { acl = ACL.parse(v); } catch (e) { return 'ACL の書式を解釈できません: ' + e.message; }
          if (!acl.length) return 'ルールがありません。';
          const bad = fwPkts.filter(x => ACL.evaluate(acl, x.p).action !== x.want);
          if (bad.length) return '要件と異なる結果になる通信があります:<ul>' + bad.map(x => `<li>${x.d}（期待: ${x.want === 'permit' ? '許可' : '拒否'}）</li>`).join('') + '</ul>';
          if (acl.some(e => e.action === 'permit' && e.proto === 'ip' && e.src.any && e.dst.any)) return '要件は満たしていますが、permit ip any any は最小権限に反します。';
          return true;
        },
        answerText: 'permit tcp any host 10.100.1.10 eq 443 / permit tcp host 10.100.1.10 host 10.10.200.5 eq 5432（末尾は暗黙の deny）',
        explain: '<pre>permit tcp any host 10.100.1.10 eq 443\npermit tcp host 10.100.1.10 host 10.10.200.5 eq 5432</pre>2 行で足ります（社内 → Web も「any → Web 443」に含まれる）。ゾーン単位のポリシーを持つ FW では「インターネット → DMZ」「DMZ → 社内」のようにゾーンの組ごとにルールを書き、組ごとの既定動作（拒否）とログを設定します。' },
      { kind: 'multi', title: '公開時に合わせて決めること', q: 'Web サーバの公開に合わせて設計すべきことをすべて選んでください。',
        options: ['グローバル IP と DMZ アドレスの静的 NAT（または LB の VIP）', 'DMZ サーバの管理アクセス（SSH）は社内の管理端末からだけ許可', '許可・拒否のログを取得し、監視する', 'DMZ サーバから社内のファイルサーバへの共有も許可しておく'],
        answer: [0, 1, 2], explain: '公開サーバから社内への通信は最小限に。ログは、攻撃の検知と、ルールが使われているか（不要ルールの棚卸し）の両方に使います。' },
    ],
    debrief: `<h3>ポリシー設計の進め方</h3><ol><li>通信要件表（送信元ゾーン/アドレス、宛先、ポート、目的、申請者）を作る</li><li>ゾーンの組ごとにルールを書き、既定は拒否</li><li>要件表の通信と、拒否すべき通信の両方で試験する</li><li>定期的にヒット数を見て、使われていないルールを棚卸しする</li></ol>`,
  };

  // ---------------------------------------------------------------- Lv3: 冗長化設計（単一障害点の洗い出し）
  const haCore = {
    id: 'design-ha-core', stage: 8, level: 3, type: 'design', time: '30分',
    title: '本社ネットワークの単一障害点を洗い出し、冗長化を設計する',
    skills: ['単一障害点', '冗長化方式', '切替時間', '費用対効果'],
    scenario: `
      <p>本社（社員 500 名）の現行構成は次のとおりです。可用性の要件は「機器 1 台・回線 1 本の障害で、業務通信が 30 秒以上止まらないこと」です。</p>
      <pre class="topo">インターネット ── 回線1本 ── [FW 1台] ── [コアSW 1台] ═(各1本)═ [アクセスSW 20台] ── PC
                                              └── [サーバSW 1台] ── サーバ群（各サーバ NIC 1本）
電源: 全機器が同じ UPS 1 台から給電</pre>`,
    tasks: [
      { kind: 'multi', title: '単一障害点', q: '要件を満たさない（1 つ壊れると広範囲が 30 秒以上止まる）箇所をすべて選んでください。',
        options: ['インターネット回線（1 本）', 'FW（1 台）', 'コアスイッチ（1 台）', 'UPS（1 台）', 'アクセススイッチ 1 台（そのフロアの PC だけが止まる）'],
        answer: [0, 1, 2, 3], explain: 'アクセススイッチは影響範囲がフロアの一部に限られるため、要件の対象外とするのが一般的です（予備機を置いて交換で対応）。どこまでを冗長化の対象とするかは、影響範囲と費用で決めます。' },
      { kind: 'table', title: '冗長化方式と切替時間', q: '各箇所の冗長化方式と、その方式で想定される切替時間（秒）を記入してください。切替時間はすべて 30 秒以内であること。', rowHead: '箇所',
        cols: [{ key: 'how', label: '冗長化方式' }, { key: 'sec', label: '切替時間 (秒)' }],
        rows: [{ label: 'インターネット回線' }, { label: 'FW' }, { label: 'コアスイッチ' }, { label: 'UPS / 電源' }],
        check: rows => {
          const errors = {};
          const kw = [/(2回線|二回線|2本|別キャリア|bgp|冗長)/i, /(2台|二台|ha|アクティブ|クラスタ)/i, /(2台|二台|スタック|mc-?lag|vpc|hsrp|vrrp)/i, /(2系統|二系統|2台|二重|冗長電源|別系統)/];
          rows.forEach((r, i) => { if (!kw[i].test(r.how)) errors[i] = '2 台（2 本・2 系統）にする方式を具体的に'; else if (!(parseFloat(r.sec) >= 0 && parseFloat(r.sec) <= 30)) errors[i] = '30 秒以内になる方式・値に'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '回線: 2 キャリア 2 回線（BGP またはトラッキング付きの経路切替、数秒〜30 秒）/ FW: 2 台 HA（セッション同期、数秒）/ コア: MC-LAG・スタック＋FHRP（1 秒程度）/ 電源: 冗長電源ユニットを別系統の UPS に接続（無瞬断）',
        explain: '切替時間は方式とタイマで決まります（例: HSRP 既定 10 秒、調整で 1 秒以下、BFD で 1 秒未満）。設計書には根拠となる設定値も書きます。' },
      { kind: 'choice', title: 'サーバの NIC', q: 'サーバは NIC 1 本でサーバ SW 1 台に接続されています。サーバ SW を 2 台にしたとき、サーバ側で必要な対応は？',
        options: ['不要', 'NIC を 2 本にして両方のサーバ SW に接続し、チーミング（または LAG）を設定する', 'サーバを 2 台にする', 'IP アドレスを 2 つにする'], answer: 1,
        explain: 'ネットワークを冗長化しても、サーバの接続が 1 本なら単一障害点が残ります。サーバ担当と合わせて設計します。' },
      { kind: 'design', title: '冗長化設計のまとめ', q: '冗長化の対象・方式・切替時間の根拠・試験方法・費用への影響を箇条書きでまとめてください。',
        points: [
          { label: '対象と対象外（アクセス SW は予備機で対応、など）', kw: /(対象外|予備機|アクセス)/ },
          { label: '回線・FW・コア・電源の方式', kw: /(回線).*(fw|ファイアウォール)|fw.*コア/i },
          { label: '切替時間の根拠（タイマ・方式）', kw: /(タイマ|秒|hello|bfd)/i },
          { label: '電源系統の分離（UPS・分電盤）', kw: /(電源|ups|系統)/i },
          { label: '障害試験（1 箇所ずつ壊して断時間を測る）', kw: /(試験|テスト)/ },
          { label: '費用と、冗長化しない場合のリスクの比較', kw: /(費用|コスト|リスク)/ },
        ],
        model: `<ul><li>対象: 回線、FW、コア、サーバ SW、電源。アクセス SW は対象外（予備機を各フロアに 1 台、交換手順を整備）。</li><li>回線: 2 キャリア。IP SLA + track でデフォルトルートを切替（検知 3 秒×3 回 = 9 秒）。</li><li>FW: 2 台アクティブ/スタンバイ、セッション同期、切替 3 秒程度。</li><li>コア: MC-LAG 2 台、アクセスは両コアへ LAG。FHRP は両系フォワーディング。</li><li>電源: 冗長電源の機器は 2 系統の UPS に振り分け。単一電源の機器は ATS 経由。</li><li>試験: 各箇所を 1 つずつ抜線・停止し、連続 ping と業務アプリで断時間を測る。切り戻りも確認。</li><li>費用: 機器・回線で初期 ○○ 万円、月額 ○ 万円増。1 時間停止あたりの業務損失と比較して判断。</li></ul>` },
    ],
    debrief: `<h3>冗長化設計の考え方</h3><ul><li>構成図に「1 つ壊れたら何が止まるか」を書き込んで、単一障害点を洗い出す。</li><li>要件（許容停止時間）から方式とタイマを決め、根拠を残す。</li><li>電源・配線経路・設置場所といった物理面も忘れない。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv4: 要件定義から基本設計
  const basic = {
    id: 'design-basic-from-requirements', stage: 8, level: 4, type: 'design', time: '50分',
    title: '新オフィス移転の要件から基本設計をまとめる',
    skills: ['要件定義', '基本設計', '非機能要件', '設計書の構成'],
    scenario: `
      <p>本社を移転します（社員 400 名、執務フロア 3 フロア、サーバは DC にあり本社にはなし）。ヒアリングで得た要望は次のとおりです。</p>
      <ul><li>フリーアドレスにしたい。有線はほぼ使わず無線中心</li><li>Web 会議が多い。会議室 20 室すべてに会議端末を置く</li><li>来客用 Wi-Fi</li><li>移転は 9 月の連休 3 日間で完了し、連休明けから通常業務</li><li>ネットワークが止まると全社の業務が止まる。ただし予算には上限あり</li><li>情シスは 4 名。夜間・休日の対応はできない</li></ul>`,
    tasks: [
      { kind: 'multi', title: '要件の具体化', q: '要望を設計に使える要件にするため、追加で確認（数値化）すべき項目をすべて選んでください。',
        options: ['許容停止時間・稼働時間帯（何分止まると困るか、24 時間か業務時間か）', '同時接続端末数（PC・スマホ・会議端末）と 1 台あたりの帯域', '来客 Wi-Fi の利用者数・利用時間・社内との分離レベル', '情シス不在時間帯の障害対応（保守契約・リモート監視の要否）', '社員が使っている Web ブラウザの種類'],
        answer: [0, 1, 2, 3], explain: '「止まると困る」「Web 会議が多い」のような要望は、そのままでは設計できません。数値（停止時間、端末数、帯域）と条件（時間帯、範囲）に直して合意します。' },
      { kind: 'order', title: '基本設計書の章立て', q: '基本設計書の章を、一般的な順序に並べてください。',
        items: ['1. 概要（目的・範囲・前提条件）', '2. 要件（機能要件・非機能要件の一覧と数値）', '3. 全体構成（物理構成・論理構成・方式の選定理由）', '4. 個別方式（アドレス・VLAN、ルーティング、冗長化、無線、セキュリティ、運用監視）', '5. 移行方式（スケジュール、切替手順の方針、切り戻し）', '6. 試験方針（試験の種類と合否基準の考え方）'] },
      { kind: 'design', title: '基本設計の要点', q: '各方式の要点を箇条書きでまとめてください（構成、無線、冗長化、セキュリティ、運用、移行）。',
        points: [
          { label: '要件の数値化（端末数・帯域・停止時間）を前提に置いている', kw: /(台|mbps|分|秒|%)/i },
          { label: '無線中心の設計（AP 台数・802.1X・ゲスト分離）', kw: /(ap|無線|802\.1x|ゲスト)/i },
          { label: 'コア・回線・FW の冗長化と、予算に応じた範囲の判断', kw: /(冗長|2台|二台|2回線)/ },
          { label: 'PoE と配線（AP・会議端末）', kw: /(poe|配線|給電)/i },
          { label: '運用（監視・保守契約・夜間休日の対応）', kw: /(監視|保守|夜間|休日)/ },
          { label: '移行（3 日間の手順、事前構築、切り戻し判断）', kw: /(移行|事前|切り戻|リハーサル)/ },
          { label: '試験方針（合否基準）', kw: /(試験|合否)/ },
        ],
        model: `<ul><li>前提: 同時接続 1,000 台（社員 400 × 2.5 台）、Web 会議 1 人 3 Mbps・同時 40%、停止許容は業務時間中 1 分以内。</li><li>構成: コア 2 台（MC-LAG）、フロアごとにアクセス 2 台（スタック）、インターネット 2 回線、FW 2 台。DC へは閉域網 2 回線。</li><li>無線: 1 フロア 12 台 × 3 フロア。5GHz 主体、802.1X（社員）、ゲストは別 SSID・別 VLAN でインターネットのみ。</li><li>配線・給電: AP と会議端末は PoE+。スイッチの給電容量を見込む。</li><li>セキュリティ: ゲスト分離、社内は 802.1X、管理アクセスは管理 VLAN のみ。</li><li>運用: 24 時間のリモート監視と翌営業日の保守契約。重大アラートは保守ベンダから電話。</li><li>移行: 新オフィスは事前に構築・試験済みとし、連休中は端末の移設と切替のみ。初日夜に切り戻し判断（基準を事前に合意）。</li><li>試験: 単体・結合・障害試験・無線サーベイ。各試験の合否基準を詳細設計で定義。</li></ul>` },
    ],
    debrief: `<h3>基本設計の進め方</h3><ul><li>要望 → 要件（数値と条件）→ 方式（選定理由つき）の順に、根拠をつなげて書く。</li><li>予算の制約がある場合は「何を冗長化しないか」と、そのリスクを明記して合意する。</li><li>移行と運用は後回しにせず、基本設計の段階で方針を決める。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv4: コア更改の移行設計
  const migration = {
    id: 'design-migration-core', stage: 8, level: 4, type: 'design', time: '40分',
    title: '稼働中のコアスイッチを停止時間を最小にして入れ替える',
    skills: ['移行設計', '切替手順', '切り戻し', 'リハーサル'],
    scenario: `
      <p>本社コア（旧コア 2 台、HSRP）を新コア 2 台に入れ替えます。アクセススイッチ 30 台、サーバ SW 2 台、FW 2 台が旧コアに接続されています。業務への影響は「深夜 2 時間・1 回」までと決まっています。</p>`,
    tasks: [
      { kind: 'choice', title: '移行方式', q: '停止時間を最小にする方式として適切なのは？',
        options: ['一晩で旧コアを撤去して新コアを設置し、全ケーブルをつなぎ替える', '新コアを旧コアと並行稼働させ（コア間を接続し、同じ VLAN を延伸）、アクセスを 1 台ずつ新コアへつなぎ替え、最後に GW（HSRP）を新コアへ移す', '新コアを別ネットワークとして作り、全端末の IP を変更する', '旧コアの設定を新コアに流し込んで電源を入れ替える'],
        answer: 1, explain: '並行稼働させて少しずつ移すと、1 回あたりの影響を小さくでき、途中で問題があればそのアクセスだけ戻せます。GW の移行は HSRP のプライオリティ操作で短時間に行えます。' },
      { kind: 'order', title: '移行の全体手順', q: '移行の全体手順を順に並べてください。',
        items: ['新コアを設置し、設定投入・単体試験を行う（業務影響なし）', '新旧コア間を LAG で接続し、VLAN と STP（ルートは旧コアのまま）を延伸する', 'アクセススイッチを 1 台ずつ新コアへつなぎ替え、各回で疎通を確認する', '新コアを HSRP のアクティブにし、STP ルートも新コアに移す（GW の切替）', 'FW・サーバ SW の接続を新コアへ移し、ルーティングを切り替える', '旧コアとのリンクを切断し、一定期間の監視後に旧コアを撤去する'] },
      { kind: 'multi', title: '切り戻しの準備', q: 'GW 切替（HSRP / STP ルートの移動）の作業について、事前に準備すべきものをすべて選んでください。',
        options: ['切り戻し手順（プライオリティを元に戻すコマンド）と、切り戻しの判断基準（何分以内に何が確認できなければ戻すか）', '作業前後の状態記録（show standby、spanning-tree root、ARP 数、経路数）', '検証環境でのリハーサルと、実測した断時間', '切り戻しは考えない'],
        answer: [0, 1, 2], explain: '切り戻しは「判断基準」と「手順」の両方を事前に決めておきます。リハーサルで断時間を実測しておくと、業務部門への事前連絡も正確にできます。' },
      { kind: 'design', title: '移行計画書の要点', q: '移行計画の要点（段階と各回の作業時間、影響範囲、切り戻し、確認項目、体制・連絡）を箇条書きでまとめてください。',
        points: [
          { label: '並行稼働と段階移行', kw: /(並行|段階|1台ずつ|一台ずつ)/ },
          { label: '各回の影響範囲と作業時間', kw: /(影響|時間|分)/ },
          { label: '切り戻しの判断基準と手順', kw: /(切り戻|ロールバック|判断基準)/ },
          { label: '確認項目（疎通・HSRP・STP・業務アプリ）', kw: /(確認|疎通|アプリ)/ },
          { label: 'リハーサル', kw: /(リハーサル|検証環境)/ },
          { label: '体制と連絡（業務部門への周知、緊急連絡先）', kw: /(体制|連絡|周知)/ },
        ],
        model: `<ul><li>段階: ①新コア設置・コア間接続（影響なし）②アクセス 30 台のつなぎ替え（1 台あたり断 10 秒程度、5 日に分けて夜間）③GW・STP ルートの切替（断 1〜3 秒、深夜）④FW・サーバの移設（深夜 2 時間枠を使用）⑤旧コア切り離し。</li><li>影響範囲: 各回の対象フロア・システムを事前に一覧化し、業務部門に通知。</li><li>切り戻し: 各段階で 15 分以内に確認項目がそろわなければ戻す。手順は逆順のコマンドを用意。</li><li>確認: 代表端末からの疎通、show standby、spanning-tree root、ARP・MAC 数、経路数、主要業務アプリの動作。</li><li>リハーサル: 検証環境で GW 切替とサーバ移設を実施し、断時間を実測。</li><li>体制: 作業責任者・作業者・確認者・業務部門の窓口、ベンダの緊急連絡先。</li></ul>` },
    ],
    debrief: `<h3>移行設計のポイント</h3><ul><li>一括切替より、並行稼働と段階移行で 1 回あたりのリスクを小さくする。</li><li>各段階に「確認項目」「判断基準」「切り戻し手順」をセットで用意する。</li><li>リハーサルで断時間を実測し、業務部門と合意する。</li></ul>`,
  };

  // ---------------------------------------------------------------- Lv4: BFD を使った切替時間の設計
  const bfd = {
    id: 'bfd-convergence-design', stage: 8, level: 4, type: 'design', time: '30分',
    title: 'WAN の切替を 1 秒未満にする（OSPF タイマと BFD）',
    skills: ['収束時間', 'BFD', 'OSPF タイマ', '障害検知'],
    scenario: `
      <p>拠点と DC の間は広域イーサネット 2 回線（OSPF、等コストではなく主/副）です。IP 電話の品質要件から、<b>主回線障害時の切替を 1 秒未満</b>にしたい。</p>
      <p>広域イーサネットでは、キャリア網内で障害が起きても<b>拠点ルータの IF はアップのまま</b>です（対向が見えなくなるだけ）。</p>`,
    tasks: [
      { kind: 'input', title: '既定値での切替時間', q: 'OSPF の既定タイマ（Hello 10 秒、Dead 40 秒）のとき、キャリア網内の障害を検知するまでの最大時間は何秒？',
        placeholder: '秒', check: v => +v === 40 ? true : 'IF がアップのままなので、Dead タイマが切れるまで検知できません。', answerText: '40 秒',
        explain: 'IF ダウンなら即座に検知できますが、広域イーサのように IF が落ちない障害では、Dead 間隔（40 秒）待つことになります。' },
      { kind: 'input', title: 'BFD の検知時間', q: 'BFD を interval 300 ms、multiplier 3 で設定した場合、障害検知までの時間は何ミリ秒？',
        placeholder: 'ms', check: v => +v === 900 ? true : '検知時間 = interval × multiplier', answerText: '900 ms',
        explain: '300 ms × 3 = 900 ms。これに SPF 計算と経路の切替（数十〜数百 ms）が加わるので、1 秒未満を確実に狙うなら 100〜200 ms × 3 を検討します（機器の CPU 負荷と誤検知に注意）。' },
      { kind: 'multi', title: 'BFD 導入時の注意', q: 'BFD を導入するときの注意点をすべて選んでください。',
        options: ['対向（DC 側）でも BFD を有効にし、間隔を合わせる（ネゴシエーションで遅い方に合う）', 'キャリア網で BFD パケットが通過・遅延なく届くか確認する（短い間隔は網の揺らぎで誤検知することがある）', '機器が BFD をハードウェアで処理できるか（CPU 処理だと負荷時に誤検知する）', 'BFD を入れれば OSPF は不要'],
        answer: [0, 1, 2], explain: 'BFD は検知だけを担い、経路の切替は OSPF が行います。' },
      { kind: 'design', title: '試験計画', q: '切替時間 1 秒未満を確認する試験の方法（どこをどう壊すか、何で測るか、合否基準、切り戻りの確認）を箇条書きでまとめてください。',
        points: [
          { label: '障害の作り方（IF が落ちない障害を再現: キャリア側の作業、または対向側で BFD/IF を止める）', kw: /(対向|キャリア|ifが落ちない|ダウンしない|shutdown|フィルタ)/i },
          { label: '測定方法（短い間隔の連続 ping / トラフィックジェネレータの損失パケット数 × 送信間隔）', kw: /(ping|ジェネレータ|損失|パケット数)/i },
          { label: '合否基準（1 秒未満を数値で）', kw: /(1秒|1000|ms|合否)/i },
          { label: '切り戻り（主回線復旧時）の断時間も測る', kw: /(切り戻|復旧)/ },
          { label: '複数回の測定（ばらつき）', kw: /(複数回|回数|ばらつき|平均|最大)/ },
        ],
        model: `<ul><li>障害の作り方: DC 側ルータで主回線 IF に BFD/OSPF のパケットを落とす ACL を入れる（拠点側 IF はアップのまま）。可能ならキャリアに網内での切断試験を依頼。</li><li>測定: トラフィックジェネレータで 1 ms 間隔のストリームを流し、損失パケット数 × 1 ms を断時間とする（連続 ping は 1 秒間隔だと精度不足）。</li><li>合否: 断時間 1,000 ms 未満（目標 500 ms）。</li><li>切り戻り: 主回線復旧時の断時間も測定（経路が戻る瞬間の損失）。</li><li>回数: 5 回測定し最大値で判定。</li></ul>` },
    ],
    debrief: `<h3>収束時間の内訳</h3><p>収束時間 = 検知（IF ダウン / BFD / Dead タイマ）+ 伝搬（LSA）+ 計算（SPF）+ 反映（FIB 更新）。どこが支配的かを把握して対策します。IF が落ちない回線では検知時間が最も大きくなるため、BFD が有効です。</p>`,
  };

  // ---------------------------------------------------------------- Lv4: IPv6 デュアルスタック導入の設計と試験
  const v6 = {
    id: 'ipv6-dualstack-design', stage: 8, level: 4, type: 'design', time: '40分',
    title: '社内 LAN への IPv6 デュアルスタック導入を設計し、試験観点を出す',
    skills: ['IPv6 設計', 'デュアルスタック', 'セキュリティ同等性', '試験観点'],
    scenario: `
      <p>取引先システムの IPv6 対応と、インターネット接続（IPoE）の混雑回避のため、社内 LAN をデュアルスタックにします。割り当ては <b>2001:db8:1000::/48</b>（キャリアから）。拠点は本社 + 10 拠点、各拠点 VLAN は 5〜10 個です。</p>`,
    tasks: [
      { kind: 'input', title: 'プレフィックスの割り当て', q: '/48 を各拠点に /56 ずつ払い出すと、最大何拠点に払い出せますか？',
        placeholder: '拠点数', check: v => +v === 256 ? true : '2^(56 − 48)', answerText: '256 拠点（各拠点は /64 の VLAN を 256 個まで）',
        explain: '2^(56−48) = 256。各拠点の /56 から VLAN ごとに /64 を切り出します（2^(64−56) = 256 VLAN）。IPv6 ではアドレスの節約より、分かりやすさ（拠点・VLAN 番号を 16 進で埋め込む）を優先します。' },
      { kind: 'multi', title: 'セキュリティの同等性', q: 'デュアルスタック化で「IPv4 では防いでいたのに IPv6 では素通り」にならないために必要なことをすべて選んでください。',
        options: ['IPv4 の ACL / FW ポリシーと同等の IPv6 ポリシーを用意する', 'RA Guard / DHCPv6 Guard で不正な RA・DHCPv6 を防ぐ', 'ICMPv6 は ND・PMTUD に必要なタイプを許可し、それ以外を絞る', 'IPv6 はアドレスが多いので攻撃されない'],
        answer: [0, 1, 2], explain: 'OS は既定で IPv6 を優先して使うことが多く、IPv6 側の穴は実際に使われます。IPv4 と同じ観点で、IPv6 側のポリシー・監視・ログを用意します。' },
      { kind: 'choice', title: 'アドレス配布方式', q: '社内 PC へのアドレス配布方式として、ログ（誰がどのアドレスを使ったか）の追跡を重視する場合に適切なのは？',
        options: ['SLAAC のみ（一時アドレスも有効）', 'ステートフル DHCPv6（M フラグ）でアドレスを配り、DHCPv6 のログと ND テーブルを保存する。ただし Android は DHCPv6 非対応なので、無線のゲスト等は SLAAC と併用', 'すべて手動設定', 'IPv6 では追跡は不要'],
        answer: 1, explain: 'SLAAC の一時アドレスは頻繁に変わるため、端末の特定が難しくなります。端末の種類（Android の DHCPv6 非対応など）も考慮して、セグメントごとに方式を決めます。' },
      { kind: 'design', title: '試験観点', q: 'デュアルスタック導入の試験観点を、機能・セキュリティ・運用・移行の観点で箇条書きにしてください。',
        points: [
          { label: 'アドレス配布（RA・DHCPv6、各 OS での取得）', kw: /(ra|dhcpv6|slaac|取得)/i },
          { label: '名前解決と優先順位（AAAA、IPv6 優先・Happy Eyeballs、IPv6 障害時に IPv4 へ戻るか）', kw: /(aaaa|dns|優先|happy|フォールバック)/i },
          { label: 'IPv4 と同等の ACL / FW ポリシーの試験（許可・拒否の両方）', kw: /(acl|fw|ポリシー|拒否)/i },
          { label: 'RA Guard など不正 RA 対策の試験', kw: /(ra guard|不正)/i },
          { label: 'ICMPv6（PMTUD）とトンネル・MTU', kw: /(icmpv6|pmtu|mtu)/i },
          { label: '監視・ログ（IPv6 での監視、ログに IPv6 アドレスが記録されるか）', kw: /(監視|ログ)/ },
          { label: '段階導入と切り戻し（IPv6 を止めても業務が継続できるか）', kw: /(段階|切り戻|停止)/ },
        ],
        model: `<ul><li>機能: Windows/macOS/iOS/Android でのアドレス取得、デフォルトゲートウェイ、DNS（RDNSS / DHCPv6）。</li><li>名前解決: AAAA の応答、IPv6 優先で通信すること、IPv6 経路障害時に IPv4 へ数秒以内に切り替わること（Happy Eyeballs）。</li><li>セキュリティ: IPv4 と同じ通信要件表で IPv6 の許可・拒否を試験。RA Guard で不正 RA が遮断されること。</li><li>ICMPv6: PMTUD（Packet Too Big）が通ること、トンネル区間の MTU。</li><li>運用: 監視サーバから IPv6 で監視できること、syslog・FW ログに IPv6 アドレスが記録されること、端末の追跡（DHCPv6 ログ・ND テーブル）。</li><li>移行: 1 拠点・1 VLAN から段階導入。IPv6 を無効化しても業務が継続できる（切り戻し）ことを確認。</li></ul>` },
    ],
    debrief: `<h3>IPv6 導入のポイント</h3><ul><li>アドレス計画は「分かりやすさ」優先（拠点・VLAN を埋め込む）。</li><li>セキュリティ・監視・ログを IPv4 と同等にそろえる。</li><li>段階導入と切り戻しを前提にする。</li></ul>`,
  };

  NW.addLabs([floorVlan, naming, branchIp, bw, monitor, wanSel, fw, haCore, basic, migration, bfd, v6]);
})();
