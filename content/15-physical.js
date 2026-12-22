// 物理層（Stage 1）: モジュール取り付け後のチェック、光の TX/RX 逆、コネクタの汚れ
// 図解は js/figures.js（NW.fig）。現地作業員への依頼は「ONSITE」端末（チャット）で行う。
(function () {
  const fig = (ids, open) => (NW.fig ? NW.fig(ids, open) : '');

  // DOM（show interfaces transceiver detail）の出力を作る
  const domTable = (rows, kind) => {
    const th = kind === 'LR' ? { tx: ['1.5', '0.5', '-7.3', '-8.2'], rx: ['1.5', '0.5', '-14.4', '-18.4'] } : { tx: ['-1.3', '-1.3', '-7.3', '-9.5'], rx: ['0.5', '-1.0', '-9.9', '-11.9'] };
    const pad = (s, n) => String(s).padEnd(n);
    const head = (name) => `                                High Alarm  High Warn  Low Warn   Low Alarm
           ${pad(name, 21)}Threshold   Threshold  Threshold  Threshold
Port       (dBm)                (dBm)       (dBm)      (dBm)      (dBm)
---------  -----------------  ----------  ---------  ---------  ---------`;
    const line = (port, v, t, flag) => `${pad(port, 11)}${pad(v, 8)}${pad(flag || '', 13)}${pad(t[0], 12)}${pad(t[1], 11)}${pad(t[2], 11)}${t[3]}`;
    return `mA: milliamperes, dBm: decibels (milliwatts), NA or N/A: not applicable.
++ : high alarm, +  : high warning, -  : low warning, -- : low alarm.

${head('Transmit Power')}
${rows.map(r => line(r.port, r.tx, th.tx)).join('\n')}

${head('Receive Power')}
${rows.map(r => line(r.port, r.rx, th.rx, r.rxFlag)).join('\n')}`;
  };

  // ================================================================ 1. モジュール取り付け後のチェック（Lv1）
  const inst = {
    id: 'l1-module-install-check', stage: 1, level: 1, type: 'trouble', time: '25分',
    title: '光モジュールを挿したあとのチェック（アップリンク増設の立ち会い）',
    skills: ['SFP の取り付け', 'ポートのランプ', 'show interfaces status / transceiver / inventory', 'err-disabled'],
    scenario: `
      <p>2 階のアクセススイッチ ACC-SW12 のアップリンクを増やします。現地の作業員が、ACC-SW12 の <b>Te1/1/3</b> と <b>Te1/1/4</b> に 10G の光モジュール（設計では <code>SFP-10G-SR</code>）を挿し、マルチモードの光ファイバ（OM4）で DIST-SW01 / DIST-SW02 につなぎました。</p>
      <p>あなたは事務所からリモートで ACC-SW12 にログインし、<b>取り付け後のチェック</b>をして作業完了を判断します。現地の作業員にはチャット（ONSITE）で確認や作業を頼めます。光モジュールや光ファイバを見たことがない場合は、先に下の図解を開いてください。</p>
      ${fig(['photos', 'sfp', 'insert', 'formfactor', 'connectors', 'fiber', 'leds', 'dom'])}`,
    topology: `
   [ACC-SW12] Te1/1/3 ── OM4 (LC-LC) ── Te1/0/12 [DIST-SW01]
              Te1/1/4 ── OM4 (LC-LC) ── Te1/0/12 [DIST-SW02]
   設計: 両端とも SFP-10G-SR（850nm、マルチモード用）、10G 全二重`,
    cli: {
      vars: { swapped: false, reset: false, unsup: false },
      devices: {
        'ACC-SW12': {
          suggest: ['show interfaces status | include Te1/1', 'show interfaces transceiver detail', 'show inventory', 'show interfaces Te1/1/3 | include duplex|errors|CRC', 'show interfaces status err-disabled', 'show logging | include Te1/1/4'],
          outputs: {
            'show interfaces status | include Te1/1': (a, s) => `Te1/1/1   UL-DIST-SW01-1   connected    trunk        full    10G SFP-10GBase-SR
Te1/1/2   UL-DIST-SW02-1   connected    trunk        full    10G SFP-10GBase-SR
Te1/1/3   UL-DIST-SW01-2   connected    trunk        full    10G SFP-10GBase-SR
Te1/1/4   UL-DIST-SW02-2   ${s.vars.reset ? 'connected    trunk        full    10G SFP-10GBase-SR' : s.vars.swapped ? 'err-disabled trunk        full    10G SFP-10GBase-SR' : 'err-disabled trunk        full    10G unsupported'}`,
            'show interfaces transceiver detail': (a, s) => domTable([
              { port: 'Te1/1/1', tx: '-2.3', rx: '-2.8' }, { port: 'Te1/1/2', tx: '-2.5', rx: '-3.1' },
              { port: 'Te1/1/3', tx: '-2.2', rx: '-2.4' },
              ...(s.vars.reset ? [{ port: 'Te1/1/4', tx: '-2.4', rx: '-2.9' }] : []),
            ], 'SR') + (s.vars.reset ? '' : '\n（Te1/1/4 は err-disabled のため DOM を読み取れません）'),
            'show inventory': (a, s) => `NAME: "Te1/1/3", DESCR: "SFP-10GBase-SR"
PID: SFP-10G-SR          , VID: V03  , SN: AVD2211A1B2

NAME: "Te1/1/4", DESCR: "${s.vars.swapped ? 'SFP-10GBase-SR' : '10GBASE-SR SFP+ (compatible)'}"
PID: ${s.vars.swapped ? 'SFP-10G-SR          , VID: V03  , SN: AVD2211C3D4' : 'SFP-10G-SR-CMP      , VID:      , SN: XT2203001877'}`,
            'show interfaces Te1/1/3 | include duplex|errors|CRC': `  Full-duplex, 10Gb/s, link type is auto, media type is SFP-10GBase-SR
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 0 interface resets`,
            'show interfaces status err-disabled': (a, s) => s.vars.reset ? '（err-disabled のポートはありません）' : `Port      Name               Status       Reason               Err-disabled Vlans
Te1/1/4   UL-DIST-SW02-2     err-disabled gbic-invalid`,
            'show logging | include Te1/1/4': (a, s) => `*Dec 11 10:12:31: %PHY-4-UNSUPPORTED_TRANSCEIVER: Unsupported transceiver found in Te1/1/4
*Dec 11 10:12:31: %GBIC_SECURITY_CRYPT-4-VN_DATA_CRC_ERROR: GBIC in port Te1/1/4 has bad crc
*Dec 11 10:12:31: %PM-4-ERR_DISABLE: gbic-invalid error detected on Te1/1/4, putting Te1/1/4 in err-disable state${s.vars.swapped ? `
*Dec 11 10:31:02: %TRANSCEIVER-6-REMOVED: Transceiver module removed from TenGigabitEthernet1/1/4
*Dec 11 10:31:05: %TRANSCEIVER-6-INSERTED: Transceiver module inserted in TenGigabitEthernet1/1/4` : ''}${s.vars.reset ? `
*Dec 11 10:32:10: %LINK-3-UPDOWN: Interface TenGigabitEthernet1/1/4, changed state to up
*Dec 11 10:32:11: %LINEPROTO-5-UPDOWN: Line protocol on Interface TenGigabitEthernet1/1/4, changed state to up` : ''}`,
          },
        },
        'ONSITE': {
          type: 'pc', label: 'ONSITE（現地作業員とのチャット）', prompt: '依頼',
          suggest: ['ACC-SW12 の Te1/1/3 と Te1/1/4 のランプの色を教えてください', 'Te1/1/4 のモジュールのラベルを読んでください', 'Te1/1/4 のモジュールを抜き差ししてください', 'Te1/1/4 のモジュールを予備の純正 SFP-10G-SR に交換してください'],
          fallback(sim, t) {
            if (/ランプ|led/.test(t)) return sim.vars.reset ? '作業員: Te1/1/3 も Te1/1/4 も緑です。通信中はチカチカ点滅しています。' : '作業員: Te1/1/3 は緑で点滅しています。Te1/1/4 は黄色（オレンジ）のまま点灯しています。';
            if (/ラベル|型番/.test(t)) return sim.vars.swapped ? '作業員: Te1/1/4 は「SFP-10G-SR」、メーカーのロゴ入りです。' : '作業員: Te1/1/4 のモジュールは「10GBASE-SR SFP+ compatible」と書いてあります。Te1/1/3 とはメーカーのロゴが違います。倉庫の箱に入っていたものです。';
            if (/抜き差し|挿し直|さし直/.test(t)) return '作業員: 抜き差ししました。ランプは黄色のままです。';
            if (/交換/.test(t)) {
              if (!/te1\/1\/4|1\/1\/4/.test(t)) return '作業員: どのポートのモジュールを交換しますか？';
              sim.vars.swapped = true; sim.vars.reset = false;
              return '作業員: 予備の純正 SFP-10G-SR に交換し、光ファイバを挿し直しました。ランプはまだ黄色です。';
            }
            return null;
          },
        },
      },
      onConfig(sim, dev, full, line, ctx) {
        if (dev !== 'ACC-SW12') return;
        if (/^service unsupported-transceiver$/.test(full)) {
          sim.vars.unsup = true; if (!sim.trapsHit.includes('unsup')) sim.trapsHit.push('unsup');
          return { text: 'Warning: When Cisco determines that a fault or defect can be traced to the use of third-party transceivers ..., Cisco may withhold support under warranty.\n（保守対象外のモジュールを使えるようにする隠しコマンドです。設計と違う部品を本番で使うことになります）', cls: 'warn' };
        }
        if (/^int\S* te1\/1\/4$/.test(ctx) && line === 'no shutdown') {
          if (!sim.vars.swapped) return { text: '%PM-4-ERR_DISABLE: gbic-invalid error detected on Te1/1/4, putting Te1/1/4 in err-disable state\n（モジュールがそのままなので、すぐに err-disabled に戻りました）', cls: 'err' };
          sim.vars.reset = true; return '';
        }
        if (/^int\S* te1\/1\/4$/.test(ctx) && line === 'shutdown') { sim.vars.reset = false; return ''; }
      },
      fixes: [{ id: 'up', test: s => s.vars.swapped && s.vars.reset && !s.vars.unsup }],
    },
    tasks: [
      { kind: 'order', title: 'チェックの順番', q: '光モジュールを挿して結線したあとのチェックを、確認する順に並べてください。',
        items: ['ポートのランプ（現地で色と点滅を見る）', 'show interfaces status（connected か、err-disabled や notconnect ではないか）', 'show interfaces transceiver detail（受信パワーがしきい値の範囲内か）', 'show inventory（型番が設計どおりか、純正か）', '速度・デュプレックス（10G・全二重でリンクしているか）', 'err-disabled・ログ・エラーカウンタ（エラーが出ていないか）'],
        explain: '見た目（ランプ）→ リンクの状態 → 光パワー → 部品の型番 → 速度 → エラーの順に、外側から内側へ確認していきます。どれか 1 つで NG が出たら、その場で止めて原因を調べます。' },
      { kind: 'table', title: 'チェック結果', q: 'ACC-SW12 で確認し、今回増設した 2 ポートの結果を記入してください。',
        rowHead: 'ポート', cols: [{ key: 'st', label: 'Status', placeholder: 'connected など' }, { key: 'pid', label: 'PID（型番）', placeholder: '型番' }, { key: 'ok', label: '判定', placeholder: 'OK / NG' }],
        rows: [{ label: 'Te1/1/3' }, { label: 'Te1/1/4' }],
        check: rows => {
          const norm = v => String(v || '').trim().toLowerCase();
          const errors = {};
          if (norm(rows[0].st) !== 'connected' || norm(rows[0].pid) !== 'sfp-10g-sr' || norm(rows[0].ok) !== 'ok') errors[0] = 'show interfaces status と show inventory の Te1/1/3 を見ます';
          if (norm(rows[1].st) !== 'err-disabled' || norm(rows[1].pid) !== 'sfp-10g-sr-cmp' || norm(rows[1].ok) !== 'ng') errors[1] = 'Te1/1/4 は Status と型番の両方が設計と違います（交換前の値を書きます）';
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: 'Te1/1/3: connected / SFP-10G-SR / OK、Te1/1/4: err-disabled / SFP-10G-SR-CMP / NG' },
      { kind: 'locate',
        title: 'Te1/1/4 の原因',
        q: 'ACC-SW12 と現地の作業員への確認から、Te1/1/4 が使えない原因について、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: 'ACC-SW12',
        where: [/1\/1\/4/, /互換|gbic|モジュール|非対応|他社|サードパーティ|純正/i],
        answerText: 'Te1/1/4 に挿したモジュールがスイッチ非対応の他社製（互換品）で、gbic-invalid で err-disabled になっている',
        hint: '<code>show interfaces status err-disabled</code> の Reason と <code>show inventory</code>、作業員にラベルを読んでもらいましょう。',
        explain: 'Reason が gbic-invalid で、ログに「Unsupported transceiver」と出ています。型番も設計の SFP-10G-SR ではなく互換品（SFP-10G-SR-CMP）です。スイッチはモジュールの中の情報を読み、対応していない部品だとポートを止めます。TX / RX の逆や対向の停止なら notconnect になり、err-disabled にはなりません。' },
      { kind: 'fix', title: '復旧', q: '現地の作業員に Te1/1/4 のモジュールを設計どおりの部品に交換してもらい、Te1/1/4 を復旧させてください。<code>show interfaces status | include Te1/1</code> で connected を確認し、設定は保存します。',
        fixes: ['up'], verify: { device: 'ACC-SW12', cmd: /^show interfaces status( \| include te1\/1)?$/, label: '<code>show interfaces status | include Te1/1</code>' }, save: 'ACC-SW12', noTrap: ['unsup'],
        failMsg: 'モジュールを交換しても、err-disabled はポートを shutdown → no shutdown するまで戻りません（自動復旧の設定がない場合）。',
        explain: '作業員に交換を依頼 → <pre>interface Te1/1/4\n shutdown\n no shutdown</pre>err-disabled は「原因を取り除いてから、ポートを再起動する」が基本です。交換前に no shutdown しても、同じモジュールならすぐ err-disabled に戻ります。隠しコマンド <code>service unsupported-transceiver</code> で互換品を使えるようにする方法もありますが、メーカー保守の対象外になるので、設計で決めた部品に戻します。' },
      { kind: 'choice', title: '受信パワーの判断', q: '交換後、Te1/1/4 の受信パワーは -2.9 dBm でした（Low Warn -9.9、Low Alarm -11.9）。判断として正しいものは？',
        options: ['正常範囲。設置直後の値として記録しておく', '弱すぎるので光ファイバを交換する', 'マイナスなので異常', '強すぎるので減衰器を入れる'],
        answer: 0, explain: 'dBm はマイナスが普通で、しきい値の範囲（-1.0〜-9.9）に入っていれば正常です。設置直後の値を記録しておくと、後で汚れや劣化で少しずつ下がったときに気付けます。' },
    ],
  };

  // ================================================================ 2. TX / RX 逆（Lv1）
  const txrx = {
    id: 'l1-fiber-txrx-swap', stage: 1, level: 1, type: 'trouble', time: '20分',
    title: '別棟への光リンクが、両端ともリンクアップしない',
    skills: ['光の TX / RX', '成端箱（パッチパネル）', '受信パワーの読み方', 'show interfaces transceiver'],
    scenario: `
      <p>倉庫棟に新しくアクセススイッチ ACC-SW30 を置き、本社棟の CORE-SW01 と<b>シングルモードの光ファイバ（OS2）</b>でつなぎました。建物の間は構内の光ケーブルで、両方の建物の成端箱（パッチパネル）を経由します。モジュールは両端とも <code>SFP-10G-LR</code>（1310nm、シングルモード用）です。</p>
      <p>ところが CORE-SW01 の Te1/0/5、ACC-SW30 の Te1/1/1 とも<b>リンクアップしません</b>。両方のスイッチにログインでき、倉庫棟の作業員にチャット（ONSITE）で作業を頼めます。</p>
      ${fig(['txrx', 'fiber', 'photos', 'formfactor', 'connectors', 'dom'])}`,
    topology: `
   [CORE-SW01] Te1/0/5 ─ パッチ ─ [本社棟 成端箱] ═══ 構内 SMF 300m ═══ [倉庫棟 成端箱] ─ パッチ ─ Te1/1/1 [ACC-SW30]
   両端 SFP-10G-LR（1310nm、OS2 シングルモード）`,
    cli: {
      vars: { fixed: false, wasted: 0 },
      devices: {
        'CORE-SW01': {
          suggest: ['show interfaces Te1/0/5 status', 'show interfaces Te1/0/5 transceiver detail', 'show inventory | include Te1/0/5|SFP-10G', 'show interfaces Te1/0/5 | include line protocol'],
          outputs: {
            'show interfaces Te1/0/5 status': (a, s) => `Port      Name               Status       Vlan       Duplex  Speed Type
Te1/0/5   DL-ACC-SW30        ${s.vars.fixed ? 'connected  ' : 'notconnect '}  trunk        full    10G SFP-10GBase-LR`,
            'show interfaces Te1/0/5 transceiver detail': (a, s) => domTable([{ port: 'Te1/0/5', tx: '-2.0', rx: s.vars.fixed ? '-4.1' : '-40.0', rxFlag: s.vars.fixed ? '' : '--' }], 'LR'),
            'show inventory | include Te1/0/5|SFP-10G': 'NAME: "Te1/0/5", DESCR: "SFP-10GBase-LR"\nPID: SFP-10G-LR          , VID: V02  , SN: FNS21330A11',
            'show interfaces Te1/0/5 | include line protocol': (a, s) => s.vars.fixed ? 'TenGigabitEthernet1/0/5 is up, line protocol is up (connected)' : 'TenGigabitEthernet1/0/5 is down, line protocol is down (notconnect)',
          },
        },
        'ACC-SW30': {
          suggest: ['show interfaces Te1/1/1 status', 'show interfaces Te1/1/1 transceiver detail', 'show inventory | include Te1/1/1|SFP-10G'],
          outputs: {
            'show interfaces Te1/1/1 status': (a, s) => `Port      Name               Status       Vlan       Duplex  Speed Type
Te1/1/1   UL-CORE-SW01       ${s.vars.fixed ? 'connected  ' : 'notconnect '}  trunk        full    10G SFP-10GBase-LR`,
            'show interfaces Te1/1/1 transceiver detail': (a, s) => domTable([{ port: 'Te1/1/1', tx: '-1.8', rx: s.vars.fixed ? '-4.4' : '-40.0', rxFlag: s.vars.fixed ? '' : '--' }], 'LR'),
            'show inventory | include Te1/1/1|SFP-10G': 'NAME: "Te1/1/1", DESCR: "SFP-10GBase-LR"\nPID: SFP-10G-LR          , VID: V02  , SN: FNS21330B22',
          },
        },
        'ONSITE': {
          type: 'pc', label: 'ONSITE（倉庫棟の作業員とのチャット）', prompt: '依頼',
          suggest: ['ACC-SW30 の Te1/1/1 のランプの色を教えてください', '成端箱から ACC-SW30 までのパッチケーブルの種類（色・コネクタ）を教えてください', 'ACC-SW30 の SFP を予備に交換してください', 'ACC-SW30 側のパッチケーブルの LC のクリップを外して、左右を入れ替えてください'],
          fallback(sim, t) {
            if (/ランプ|led/.test(t)) return sim.vars.fixed ? '作業員: 緑になりました。' : '作業員: 消えています（何も点いていません）。';
            if (/パッチ.*(種類|色)|種類|色/.test(t)) return '作業員: 黄色のケーブルで、両端とも LC の 2 連です。成端箱側のポートは「A1」「B1」と書いてあります。';
            if (/入れ替|クリップ|左右|反転/.test(t)) { sim.vars.fixed = true; return '作業員: LC のクリップを外して左右を入れ替え、挿し直しました。ランプが緑になりました。'; }
            if (/交換/.test(t)) { sim.vars.wasted++; return '作業員: 予備の SFP-10G-LR に交換しました。ランプは消えたままです。'; }
            return null;
          },
        },
      },
      fixes: [{ id: 'swap', test: s => s.vars.fixed }],
    },
    tasks: [
      { kind: 'multi', title: '確認できる事実', q: '両方のスイッチで確認できる事実をすべて選んでください。',
        options: ['両端とも送信パワー（Tx）は正常範囲（-2.0 / -1.8 dBm）', '両端とも受信パワー（Rx）が -40 dBm で、光がまったく届いていない', '両端のモジュールは同じ SFP-10G-LR で、光ファイバ（SMF）とも合っている', 'CRC エラーが増えている'],
        answer: [0, 1, 2], hint: '両方のスイッチで <code>show interfaces … transceiver detail</code> と <code>show inventory</code>',
        explain: 'モジュールは光を出していて（Tx 正常）、種類も合っています。それでも両端とも受信がゼロです。リンクが上がっていないので、CRC はカウントされません。' },
      { kind: 'choice', title: '原因', q: '最も可能性が高い原因は？',
        options: ['モジュールの故障', '光ファイバの TX と RX が逆につながっている（相手の TX に TX がつながっている）', 'SR と LR の組み合わせ違い', '光が強すぎる'],
        answer: 1, hint: '図解「光の TX / RX」を開きましょう。',
        explain: '両端とも送信は正常で、受信だけがゼロという組み合わせは、TX / RX の逆の典型です。片方のモジュールが壊れていれば、壊れた側の Tx が異常になるか、片側だけ受信できるはずです。途中の成端箱で A-B の入れ替わりが打ち消されると起きます。' },
      { kind: 'fix', title: '修正', q: '倉庫棟の作業員に作業を頼んでリンクを上げ、CORE-SW01 で <code>show interfaces Te1/0/5 status</code> が connected になることを確認してください。',
        fixes: ['swap'], verify: { device: 'CORE-SW01', cmd: /^show interfaces te1\/0\/5 (status|transceiver detail)$/, label: 'CORE-SW01 で <code>show interfaces Te1/0/5 status</code>' },
        failMsg: '片側のパッチケーブルの LC 2 連のクリップを外して、左右を入れ替えてもらいます。',
        explain: 'LC の 2 連はクリップで左右を入れ替えられるものが多く、片側だけ入れ替えれば直ります（両側を入れ替えると元に戻ります）。モジュールの交換は不要です。作業後、両端の受信パワーを記録しておきます。' },
      { kind: 'table', title: '受信パワーで見分ける', q: '今回のように光リンクが上がらないときは、両端の Tx / Rx を並べると原因の見当が付きます。次の 3 つの例について、最も可能性が高い原因を書いてください（例: 「波長違い」「TX/RX 逆」「片側の芯線が届いていない」）。',
        rowHead: '両端の状態', cols: [{ key: 'c', label: '原因', placeholder: '原因' }],
        rows: [
          { label: '例 1: 両端とも Tx は正常（-2.0 / -1.8 dBm）、Rx は両端とも -40 dBm。モジュールは両端 SFP-10G-LR' },
          { label: '例 2: A 側 SFP-10G-LR（1310nm）、B 側 SFP-10G-SR（850nm）、配線は MMF。両端とも Tx は正常、Rx は両端とも Low Alarm を下回る' },
          { label: '例 3: 両端とも Tx は正常。A 側の Rx は -4.2 dBm で正常、B 側の Rx だけ -40 dBm' },
        ],
        check: rows => {
          const ok = [/tx|rx|逆|クロス|たすき/i, /波長|sr|lr|モジュール|種類|smf|mmf|シングル|マルチ/i, /片|1 ?本|一本|芯|断|届いて|汚れ|コネクタ|a.*b|b.*a|送信側/i];
          const errors = {}; rows.forEach((r, i) => { if (!ok[i].test(r.c)) errors[i] = ['両端とも光は出ているのに、両端とも受け取れていない', 'モジュールの型番（波長）と光ファイバの種類を見比べる', '片方向だけ届いていない。その向きの光の通り道を考える'][i]; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: '例 1: TX/RX 逆 / 例 2: 波長違い（LR と SR、配線は MMF なので LR 側を SR に替える） / 例 3: B 側に向かう 1 芯が届いていない（断線・コネクタの汚れ・成端箱の誤接続）',
        explain: '両端の Tx が正常なら、モジュールは光を出しています。<b>両端とも Rx ゼロ</b>なら TX/RX の逆、<b>型番が違う</b>なら波長違い（SR は 850nm でマルチモード、LR は 1310nm でシングルモード。違う波長同士は受信できない）、<b>片側だけ Rx ゼロ</b>なら、その向きの 1 芯だけが届いていません。損失の計算はドリル「光の損失と受信パワーの判定」で練習できます。' },
    ],
  };

  // ================================================================ 3. コネクタの汚れ（Lv2）
  const dirty = {
    id: 'l1-fiber-dirty-connector', stage: 1, level: 2, type: 'trouble', time: '25分',
    title: '夜間バックアップが先月から 3 割遅い',
    skills: ['受信パワーと損失', 'CRC エラー', '光コネクタの検査と清掃', 'SFF-8472 のしきい値ログ'],
    scenario: `
      <p>サーバ室のサーバ用スイッチ SRV-SW05 と DIST-SW01 の間（10G、<code>SFP-10G-SR</code>、OM4 20m、ラック間はパッチパネル経由）で、夜間バックアップが先月より 3 割遅くなりました。先週、ラックの増設工事でこのパッチパネル周りのケーブルを一度抜き差ししています。</p>
      <p>DIST-SW01、SRV-SW05 にログインでき、サーバ室の作業員にチャット（ONSITE）で作業を頼めます。作業員は光コネクタの端面を見るファイバスコープと、クリーナーを持っています。</p>
      ${fig(['dom', 'connectors'])}`,
    topology: `
   [DIST-SW01] Te1/0/20 ─ パッチ ─ [パッチパネル] ─ パッチ ─ Te1/1/1 [SRV-SW05] ── バックアップサーバ
   両端 SFP-10G-SR（850nm）、OM4 合計 20m`,
    cli: {
      vars: { cleaned: false, cleared: false, scoped: false, swapped: false },
      devices: {
        'SRV-SW05': {
          suggest: ['show interfaces Te1/1/1 | include rate|errors|CRC', 'show interfaces Te1/1/1 transceiver detail', 'show logging | include SFF8472', 'clear counters Te1/1/1', 'show interfaces counters errors | include Te1/1/1'],
          outputs: {
            'show interfaces Te1/1/1 | include rate|errors|CRC': (a, s) => s.vars.cleaned && s.vars.cleared ? `  5 minute input rate 6812000000 bits/sec, 561000 packets/sec
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 0 interface resets` : `  5 minute input rate 4630000000 bits/sec, 382000 packets/sec
     ${s.vars.cleared ? '1207 input errors, 1207 CRC' : '1844012 input errors, 1844012 CRC'}, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 0 interface resets`,
            'show interfaces Te1/1/1 transceiver detail': (a, s) => domTable([{ port: 'Te1/1/1', tx: '-2.5', rx: s.vars.cleaned ? '-2.9' : '-10.6', rxFlag: s.vars.cleaned ? '' : '-' }], 'SR'),
            'show logging | include SFF8472': (a, s) => `*Dec  4 21:40:12: %SFF8472-5-THRESHOLD_VIOLATION: Te1/1/1: Rx power low warning; Operating value: -10.4 dBm, Threshold value: -9.9 dBm.
*Dec 11 02:11:40: %SFF8472-5-THRESHOLD_VIOLATION: Te1/1/1: Rx power low warning; Operating value: -10.6 dBm, Threshold value: -9.9 dBm.${s.vars.cleaned ? '\n*Dec 11 10:41:02: %SFF8472-5-THRESHOLD_VIOLATION: Te1/1/1: Rx power low warning cleared; Operating value: -2.9 dBm' : ''}`,
            'clear counters Te1/1/1': (a, s) => { s.vars.cleared = true; return 'Clear "show interface" counters on this interface [confirm]\n（カウンタを 0 にしました。数分おいてから増え方を見ます）'; },
            'show interfaces counters errors | include Te1/1/1': (a, s) => `Port        Align-Err     FCS-Err    Xmit-Err     Rcv-Err  UnderSize  OutDiscards
Te1/1/1             0     ${s.vars.cleaned && s.vars.cleared ? '      0' : s.vars.cleared ? '   1207' : '1844012'}           0     ${s.vars.cleaned && s.vars.cleared ? '      0' : s.vars.cleared ? '   1207' : '1844012'}          0            0`,
          },
        },
        'DIST-SW01': {
          suggest: ['show interfaces Te1/0/20 | include rate|errors|CRC', 'show interfaces Te1/0/20 transceiver detail', 'show logging | include SFF8472'],
          outputs: {
            'show interfaces Te1/0/20 | include rate|errors|CRC': `  5 minute input rate 210000000 bits/sec, 41000 packets/sec
     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored
     0 output errors, 0 collisions, 0 interface resets`,
            'show interfaces Te1/0/20 transceiver detail': domTable([{ port: 'Te1/0/20', tx: '-2.4', rx: '-3.0' }], 'SR'),
            'show logging | include SFF8472': '（該当するログはありません）',
          },
        },
        'ONSITE': {
          type: 'pc', label: 'ONSITE（サーバ室の作業員とのチャット）', prompt: '依頼',
          suggest: ['SRV-SW05 の Te1/1/1 につながるパッチケーブルの両端と、パッチパネルの端面をファイバスコープで見てください', 'SRV-SW05 の Te1/1/1 の SFP を予備に交換してください', '汚れているコネクタと、対になる差込口をクリーナーで清掃し、もう一度スコープで確認してから挿してください'],
          fallback(sim, t) {
            if (/清掃|クリーニング|クリーナー|拭/.test(t)) {
              if (!sim.vars.scoped) return '作業員: どのコネクタを清掃しますか？ 先にスコープで見ましょうか？';
              sim.vars.cleaned = true; sim.vars.cleared = false; return '作業員: 汚れていたコネクタと、パッチパネルの差込口を清掃しました。スコープで汚れが取れたことを確認してから挿しました。';
            }
            if (/スコープ|端面|見て/.test(t)) { sim.vars.scoped = true; return sim.vars.cleaned ? '作業員: どの端面もきれいです。' : '作業員: パッチパネルと SRV-SW05 の間のパッチケーブルで、SRV-SW05 の受信（RX）側に挿さっていた LC コネクタの端面に、白い粒と油っぽい曇りがあります。他の端面はきれいです。'; }
            if (/交換/.test(t)) { sim.vars.swapped = true; return '作業員: SFP を交換しました（汚れたコネクタを新しい SFP に挿したので、新しい SFP の差込口も汚れたかもしれません）。'; }
            return null;
          },
        },
      },
      fixes: [{ id: 'clean', test: s => s.vars.cleaned }],
    },
    tasks: [
      { kind: 'locate',
        title: '問題のある区間と向き',
        q: 'DIST-SW01 と SRV-SW05 で調べ、原因の設定・状態がある機器を選び、箇所（IF・設定）と、それがどうなっているかを書いてください。',
        device: ['SRV-SW05', 'DIST-SW01'],
        where: [/1\/1\/1|1\/0\/20/, /受信|rx|crc|パワー|光|エラー/i],
        answerText: 'SRV-SW05 Te1/1/1 の受信パワーが低く（DIST-SW01 Te1/0/20 → SRV-SW05 の向き）、この向きだけ CRC エラーが出ている',
        explain: 'エラーは受信側で数えられます。SRV-SW05 Te1/1/1 の input errors / CRC が増え、受信パワーも Low Warn を下回っている一方、DIST-SW01 Te1/0/20 は 0 です。片方向だけなら、DIST-SW01 → SRV-SW05 の光の通り道（送信側コネクタ・パッチパネル・受信側コネクタ）を疑います。' },
      { kind: 'input', title: '損失を計算', q: 'DIST-SW01 の Te1/0/20 → SRV-SW05 の Te1/1/1 の向きの損失は何 dB ですか？（小数第 1 位）',
        placeholder: '例: 1.5', check: v => Math.abs(parseFloat(v) - 8.1) < 0.05 || 'DIST-SW01 の送信パワー − SRV-SW05 の受信パワー',
        answerText: '8.1 dB', explain: '-2.4 −（-10.6）＝ 8.1 dB。逆向き（SRV-SW05 -2.5 → DIST-SW01 -3.0）は 0.5 dB です。OM4 20m とコネクタ数か所なら 1〜1.5 dB 程度が普通なので、片方向だけ 7 dB 近く余計に失われています。' },
      { kind: 'choice', title: '症状の説明', q: 'バックアップが遅くなった理由として正しいものは？',
        options: ['受信パワーが低いため、SRV-SW05 が受け取るフレームの一部が壊れ（CRC エラー）、TCP の再送が増えて速度が落ちた', '帯域が 1G に落ちた', 'DIST-SW01 の CPU 負荷', '受信パワーが低いとリンクが切れるので、毎回再接続している'],
        answer: 0, explain: '受信パワーが Low Warn（-9.9）を下回ると、ビットの誤りが増えて CRC エラーになります。リンクは上がったままなので気付きにくく、エラーになったフレームは TCP の再送で補われる分だけ遅くなります。エラーは受信側（SRV-SW05 の input）にだけ出るので、どちら向きの問題かが分かります。' },
      { kind: 'order', title: '清掃の手順', q: '光コネクタの清掃の手順を並べてください。',
        items: ['ファイバスコープで両端の端面を見て、汚れている箇所を特定する', '専用のクリーナー（ワンクリック式やリール式）で端面を清掃する', 'もう一度スコープで見て、汚れが取れたことを確認する', '差込口（パッチパネル・SFP）側も清掃してから挿す', '受信パワーとエラーカウンタ（clear counters 後の増え方）を確認する'],
        explain: '見る → 清掃 → もう一度見る、が基本です。汚れたコネクタを挿すと、相手の差込口（SFP やパッチパネル）にも汚れが移るので、両方を清掃します。息を吹きかけたり、ティッシュで拭いたりすると、かえって汚れが広がります。' },
      { kind: 'fix', title: '修正と確認', q: '作業員に汚れの特定と清掃を頼み、SRV-SW05 で受信パワーが正常範囲に戻ったこと、<code>clear counters Te1/1/1</code> 後に CRC が増えないことを確認してください。',
        fixes: ['clean'], verify: { device: 'SRV-SW05', cmd: /^show interfaces (te1\/1\/1 \| include rate\|errors\|crc|counters errors.*)$/, when: s => s.vars.cleared && s.vars.cleaned, label: '清掃後に <code>clear counters Te1/1/1</code> → <code>show interfaces Te1/1/1 | include rate|errors|CRC</code>' },
        failMsg: 'まずスコープで汚れの場所を特定してもらい、その箇所を清掃してもらいます。',
        explain: '清掃後、受信パワーは -2.9 dBm（損失 0.5 dB）に戻り、CRC も増えなくなります。SFP の交換だけでは、汚れたコネクタが残っているので直りません（新しい SFP の差込口まで汚します）。' },
      { kind: 'multi', title: '再発防止', q: '再発を防ぐためにやるべきことをすべて選んでください。',
        options: ['光コネクタを抜いたら必ずキャップを付ける。挿す前にスコープで見て、必要なら清掃する', '設置時の受信パワーを記録し、SFF8472 のしきい値ログ（Rx power low warning）を監視の対象にする', 'CRC エラーの増加を監視して、しきい値でアラートを出す', '受信パワーの Low Warn のしきい値を下げてログを出なくする'],
        answer: [0, 1, 2], explain: 'しきい値ログ（%SFF8472-5-THRESHOLD_VIOLATION）は 12 月 4 日から出ていました。監視に入れていれば、バックアップが遅くなる前に気付けました。しきい値を変えてログを消すのは、問題を見えなくするだけです。' },
    ],
  };

  NW.addLabs([inst, txrx, dirty]);

  // 既存の物理層の課題に図解を付ける
  const add = (id, ids) => { const l = NW.labs.find(x => x.id === id); if (l) l.scenario += fig(ids); };
  add('l2-duplex-mismatch', ['utp', 'leds']);
})();
