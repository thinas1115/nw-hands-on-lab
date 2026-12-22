// Lv1 の運用作業（Stage 6）: 監視アラートの一次対応、故障機の交換、手順書どおりの定型変更
(function () {
  const P = CLI.pat;

  // ================================================================ 1. 監視アラートの一次対応とエスカレーション（Lv1）
  const alertLab = {
    id: 'ops-alert-first-response', stage: 6, level: 1, type: 'ops', time: '25分',
    title: '夜間に監視アラートが続けて届いた（一次対応と連絡）',
    skills: ['監視アラートの一次対応', '影響範囲の確認', 'エスカレーション', '連絡文'],
    scenario: `
      <p>あなたは夜間の監視当番です。2:14 から次のアラートが届きました（監視サーバ MON01 の画面より）。</p>
      <table class="t"><tr><th>時刻</th><th>重要度</th><th>機器</th><th>内容</th></tr>
        <tr><td>02:14:05</td><td>Critical</td><td>ACC-SW05</td><td>Gi1/0/50 (UL-CORE-SW02) link down</td></tr>
        <tr><td>02:14:06</td><td>Warning</td><td>CORE-SW02</td><td>Gi1/0/5 (DL-ACC-SW05) link down</td></tr>
        <tr><td>02:21:40</td><td>Warning</td><td>FW01</td><td>CPU 使用率 85%（5 分平均）</td></tr></table>
      <div class="card" style="background:#f8fafc"><b>監視手順書（抜粋）</b><ul>
        <li>アラートを受けたら、まず<b>利用者への影響（サービス影響）があるか</b>を確認する</li>
        <li>サービス影響あり → すぐに当番 SE に<b>電話</b>し、そのあとメールとチケット</li>
        <li>冗長構成の片系断でサービス影響なし → <b>30 分以内</b>に当番 SE へ<b>メールとチケット</b>。翌朝の対応でよい</li>
        <li>FW01 の CPU 高: 毎日 02:00〜02:30 はログ転送ジョブで 80〜90% になる。この時間帯で 15 分以内に下がれば<b>経過観察</b>（記録のみ）</li>
        <li>連絡文には、発生時刻・対象・影響・確認したこと・まだ確認できていないこと・次の連絡予定を書く</li></ul></div>
      <p>MON01、ACC-SW05、CORE-SW01、CORE-SW02、FW01 にログインできます（現在 02:24）。</p>`,
    topology: `
   [CORE-SW01] Gi1/0/5 ── Gi1/0/49 [ACC-SW05] Gi1/0/50 ── Gi1/0/5 [CORE-SW02]     （ACC-SW05 は 2F の利用者 40 名を収容）
        └──────── Po1 ────────┘（コア間）                [FW01] ── インターネット`,
    cli: {
      vars: { },
      devices: {
        'MON01': {
          type: 'linux', prompt: 'noc@mon01:~', label: 'MON01（監視サーバ）',
          suggest: ['ping -c 3 10.2.0.105', 'ping -c 3 10.2.20.31', 'show-alerts'],
          outputs: {
            'show-alerts': `TIME      SEV       HOST       MESSAGE
02:14:05  CRITICAL  ACC-SW05   Gi1/0/50 (UL-CORE-SW02) link down
02:14:06  WARNING   CORE-SW02  Gi1/0/5 (DL-ACC-SW05) link down
02:21:40  WARNING   FW01       CPU utilization 85% (5min avg)
（02:14 以降、ACC-SW05 の管理 IP 10.2.0.105 の ping 監視は正常のまま）`,
            'ping -c 3 10.2.0.105': `PING 10.2.0.105 (10.2.0.105) 56(84) bytes of data.
64 bytes from 10.2.0.105: icmp_seq=1 ttl=253 time=1.21 ms
64 bytes from 10.2.0.105: icmp_seq=2 ttl=253 time=1.08 ms
64 bytes from 10.2.0.105: icmp_seq=3 ttl=253 time=1.12 ms
--- 10.2.0.105 ping statistics ---
3 packets transmitted, 3 received, 0% packet loss`,
            'ping -c 3 10.2.20.31': `PING 10.2.20.31 (10.2.20.31) 56(84) bytes of data.
64 bytes from 10.2.20.31: icmp_seq=1 ttl=126 time=1.65 ms
64 bytes from 10.2.20.31: icmp_seq=2 ttl=126 time=1.41 ms
64 bytes from 10.2.20.31: icmp_seq=3 ttl=126 time=1.38 ms
--- 10.2.20.31 ping statistics ---
3 packets transmitted, 3 received, 0% packet loss
（10.2.20.31 は 2F の常時稼働の複合機。利用者側の疎通確認に使う）`,
          },
        },
        'ACC-SW05': {
          suggest: ['show interfaces status | include Gi1/0/49|Gi1/0/50', 'show spanning-tree vlan 20', 'show logging | include Gi1/0/50', 'show interfaces Gi1/0/50 transceiver detail', 'show cdp neighbors'],
          outputs: {
            'show interfaces status | include Gi1/0/49|Gi1/0/50': `Gi1/0/49  UL-CORE-SW01       connected    trunk        full    10G SFP-10GBase-SR
Gi1/0/50  UL-CORE-SW02       notconnect   trunk        full    10G SFP-10GBase-SR`,
            'show interfaces status': `Port      Name               Status       Vlan       Duplex  Speed Type
Gi1/0/1   2F-01              connected    20         a-full a-1000 10/100/1000BaseTX
Gi1/0/2   2F-02              connected    20         a-full a-1000 10/100/1000BaseTX
...（Gi1/0/3〜40 も connected 31 / notconnect 8）
Gi1/0/49  UL-CORE-SW01       connected    trunk        full    10G SFP-10GBase-SR
Gi1/0/50  UL-CORE-SW02       notconnect   trunk        full    10G SFP-10GBase-SR`,
            'show spanning-tree vlan 20': `VLAN0020
  Spanning tree enabled protocol rstp
  Root ID    Priority    24596
             Address     00a3.8e11.2000
             Cost        2
             Port        49 (GigabitEthernet1/0/49)

Interface           Role Sts Cost      Prio.Nbr Type
------------------- ---- --- --------- -------- --------------------------------
Gi1/0/1             Desg FWD 4         128.1    P2p Edge
Gi1/0/49            Root FWD 2         128.49   P2p
（Gi1/0/50 はリンクダウンのため表示なし。障害前は Altn BLK の予備経路）`,
            'show logging | include Gi1/0/50': `*Dec 12 02:14:04: %LINK-3-UPDOWN: Interface GigabitEthernet1/0/50, changed state to down
*Dec 12 02:14:05: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet1/0/50, changed state to down
（02:14 以降、up / down の繰り返しはない）`,
            'show interfaces Gi1/0/50 transceiver detail': `           Optical Tx Power  Optical Rx Power   Low Warn   Low Alarm
Port       (dBm)             (dBm)              (dBm)      (dBm)
---------  ----------------  -----------------  ---------  ---------
Gi1/0/50     -2.3              -40.0              -9.9      -11.9`,
            'show cdp neighbors': `Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
CORE-SW01        Gig 1/0/49        141              R S I   C9500     Gig 1/0/5`,
          },
        },
        'CORE-SW01': {
          suggest: ['show interfaces Gi1/0/5 status', 'show standby brief'],
          outputs: {
            'show interfaces Gi1/0/5 status': `Port      Name               Status       Vlan       Duplex  Speed Type
Gi1/0/5   DL-ACC-SW05        connected    trunk        full    10G SFP-10GBase-SR`,
            'show standby brief': `Interface   Grp  Pri P State   Active          Standby         Virtual IP
Vl20        20   110 P Active  local           10.2.20.3       10.2.20.1`,
          },
        },
        'CORE-SW02': {
          suggest: ['show interfaces Gi1/0/5 status', 'show logging | include Gi1/0/5', 'show interfaces Gi1/0/5 transceiver detail'],
          outputs: {
            'show interfaces Gi1/0/5 status': `Port      Name               Status       Vlan       Duplex  Speed Type
Gi1/0/5   DL-ACC-SW05        notconnect   trunk        full    10G SFP-10GBase-SR`,
            'show logging | include Gi1/0/5': `*Dec 12 02:14:05: %LINK-3-UPDOWN: Interface GigabitEthernet1/0/5, changed state to down`,
            'show interfaces Gi1/0/5 transceiver detail': `           Optical Tx Power  Optical Rx Power   Low Warn   Low Alarm
Port       (dBm)             (dBm)              (dBm)      (dBm)
---------  ----------------  -----------------  ---------  ---------
Gi1/0/5      -2.1              -40.0              -9.9      -11.9`,
          },
        },
        'FW01': {
          suggest: ['show clock', 'show processes cpu history', 'show processes cpu sorted | exclude 0.00'],
          outputs: {
            'show clock': '02:24:31.118 JST Sat Dec 12 2026',
            'show processes cpu history': `CPU% per minute (last 60 minutes)
01:30-01:59  12 11 13 12 10 11 12 13 12 11 ...
02:00-02:29  81 84 86 88 87 85 86 84 83 85 86 87 85 84 82 80 78 74 70 65 52 38 22 15 14
（毎日 02:00 から上がり、02:20 過ぎから下がっていく。昨日・一昨日も同じ形）`,
            'show processes cpu sorted | exclude 0.00': ` PID Runtime(ms)  5Sec   1Min   5Min  Process
 412   9811221   21.3%  48.2%  71.6%  LOG-EXPORT (scheduled 02:00)
  88    211034    1.2%   1.1%   1.0%  IP Input`,
          },
        },
      },
      fixes: [],
    },
    tasks: [
      { kind: 'table', title: 'アラートごとの判断', q: '各機器で調べ、アラートごとに「サービス影響」と、手順書に沿った「対応」を記入してください。<br>サービス影響: <code>あり</code> / <code>なし</code>、対応: <code>電話</code> / <code>メールとチケット</code> / <code>経過観察</code>',
        rowHead: 'アラート', cols: [{ key: 'imp', label: 'サービス影響', placeholder: 'あり / なし' }, { key: 'act', label: '対応', placeholder: '電話 / メールとチケット / 経過観察' }],
        rows: [{ label: '02:14 ACC-SW05 Gi1/0/50 / CORE-SW02 Gi1/0/5 link down（同じリンクの両端）' }, { label: '02:21 FW01 CPU 85%' }],
        check: rows => {
          const errors = {};
          const n = v => String(v).replace(/\s/g, '');
          if (n(rows[0].imp) !== 'なし') errors[0] = '2F の利用者に通信できているかを確かめましたか（残ったアップリンク、利用者側の機器への ping）';
          else if (!/メール|チケット/.test(rows[0].act) || /電話/.test(rows[0].act)) errors[0] = '冗長の片系断でサービス影響なしのときの手順を見直す';
          if (n(rows[1].imp) !== 'なし') errors[1] = 'CPU が上がっている時間帯と原因のプロセスを見る';
          else if (!/経過|観察/.test(rows[1].act)) errors[1] = '定期ジョブの時間帯で、下がってきているときの手順を見直す';
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: 'リンクダウン: 影響なし・メールとチケット（Gi1/0/49 が Root FWD で通信継続、複合機 10.2.20.31 にも ping OK） / FW01 CPU: 影響なし・経過観察（LOG-EXPORT の定期ジョブで 02:20 過ぎから下がっている）',
        explain: '片系断で影響がないことは「残った系で通信できている」ことで確かめます。ACC-SW05 は Gi1/0/49（CORE-SW01 向け）が Root FWD で、監視サーバから ACC-SW05 と 2F の複合機に ping が通ります。両端とも Rx -40 dBm、up / down の繰り返しはないので、光が届かなくなった状態で止まっています。FW01 は毎日同じ形の CPU 上昇で、02:24 時点で 14〜15% まで下がっています。' },
      { kind: 'design', title: 'エスカレーションの連絡文', q: '当番 SE に送るメール（チケットにも同じ内容を書く）の本文を書いてください。',
        placeholder: '件名と本文を書く',
        points: [
          { label: '発生時刻（02:14）と対象（ACC-SW05 Gi1/0/50 ⇔ CORE-SW02 Gi1/0/5）', kw: /(02:14|2:14)[\s\S]*(Gi1\/0\/50|1\/0\/50|Gi1\/0\/5\b|CORE-SW02)|(Gi1\/0\/50|CORE-SW02)[\s\S]*(02:14|2:14)/i },
          { label: '影響（サービス影響なし、冗長の片系で運転中）', kw: /(影響な|影響はな|影響無|片系|冗長)/ },
          { label: '確認したこと（残った Gi1/0/49 で通信、利用者側への ping、Rx -40 dBm、flap なし）', kw: /(1\/0\/49|ping|疎通|-40|受信|rx)/i },
          { label: 'まだ確認できていないこと・お願いしたいこと（現地での光ファイバ・モジュールの確認）', kw: /(未確認|現地|ケーブル|光ファイバ|モジュール|SFP|確認をお願い|依頼)/i },
          { label: '次の連絡予定、または翌朝の対応（もう片系が落ちたら即電話）', kw: /(次回|次の連絡|翌朝|朝|再度連絡|電話)/ },
          { label: 'FW01 の CPU は定期ジョブで経過観察（記録のみ）', kw: /(FW01|CPU)/i },
        ],
        model: `<pre>件名: [監視] 02:14 ACC-SW05 ⇔ CORE-SW02 間リンクダウン（サービス影響なし）

当番 SE 各位
監視当番の○○です。

1. 発生: 12/12 02:14:05
2. 対象: ACC-SW05 Gi1/0/50 ⇔ CORE-SW02 Gi1/0/5（2F アクセスの CORE-SW02 側アップリンク）
3. 影響: サービス影響なし。CORE-SW01 側（Gi1/0/49）の 1 系で運転中で、冗長なしの状態です。
4. 確認したこと
   - ACC-SW05 Gi1/0/49 は STP Root FWD、MON01 から ACC-SW05 管理 IP と 2F 複合機 10.2.20.31 に ping OK
   - 両端とも Tx は正常、Rx -40 dBm（光が届いていない）。02:14 以降 up/down の繰り返しなし
5. 未確認: 光ファイバ・モジュールの物理的な状態（現地確認が必要です）
6. 次の連絡: 02:45 に状況を再確認してメールします。Gi1/0/49 側も落ちた場合はすぐお電話します。

※ 02:21 の FW01 CPU 85% は、定期ジョブ（LOG-EXPORT）による毎日の上昇で、02:24 時点で 15% に下がっています。手順書どおり経過観察とし、記録のみです。</pre>` },
      { kind: 'multi', title: '翌朝までに見ておくこと', q: '冗長が片系だけになっている間、監視当番として気を付けることをすべて選んでください。',
        options: ['残った ACC-SW05 Gi1/0/49 と CORE-SW01 Gi1/0/5 のアラートは、すぐ電話する対象になる（もう 1 本落ちると 2F 全体が止まる）', 'チケットに経過（再確認した時刻と結果）を追記する', '原因を早く知るため、ACC-SW05 の Gi1/0/50 を shutdown / no shutdown してみる', '夜間に CORE-SW01 側の作業予定がないか、作業予定表を確認する'],
        answer: [0, 1, 3],
        explain: '片系断の間は「次の 1 本」で全断になります。残った系への作業や障害は特に注意し、作業予定があれば担当者に知らせます。監視当番が独断で設定を触る（shutdown など）のは手順書にない操作で、やってはいけません。' },
    ],
  };

  // ================================================================ 2. 故障機の交換（RMA）（Lv1）
  // 戻した設定が保存済みか（running に流したあと write memory したか、startup に入れて再起動したか）
  const rmaSaved = s => s.vars.cfgStartup || s.dev['Switch'].savedAt > (s.vars.cfgSeq || 0);
  const rma = {
    id: 'ops-rma-replace', stage: 6, level: 1, type: 'ops', time: '30分',
    title: '故障したアクセススイッチを代替機に入れ替える',
    skills: ['故障機の交換（RMA）', 'OS バージョンの確認', '設定のリストア', '交換前後の比較'],
    scenario: `
      <p>3F のアクセススイッチ ACC-SW08（C9200L-48P）が故障し、電源が入らなくなりました。保守ベンダーから同じ型番の代替機が届き、現地の作業員がラックに取り付けて電源を入れました。<b>ケーブルはまだ挿していません</b>（抜いたケーブルにはポート番号のタグが付いています）。</p>
      <p>あなたはコンソールで代替機（ホスト名は工場出荷時の <code>Switch</code>）に入っています。代替機の管理ポートから、設定バックアップのサーバ 10.99.0.10 に届きます。現地の作業員にはチャット（ONSITE）で作業を頼めます。</p>
      <div class="card" style="background:#f8fafc"><b>台帳・バックアップ</b><ul>
        <li>ACC-SW08 の OS: IOS XE <b>17.9.4</b>（全アクセススイッチで統一）</li>
        <li>最新の設定バックアップ: <code>tftp://10.99.0.10/ACC-SW08-confg</code>（昨夜 01:00 取得）</li>
        <li>OS イメージは代替機のフラッシュにベンダーが入れてある（<code>show flash:</code> で確認）</li></ul></div>
      <p>故障前の状態（監視サーバに残っていた最後の <code>show interfaces status</code> の要約）:</p>
      <table class="t"><tr><th>ポート</th><th>状態</th></tr><tr><td>Gi1/0/1〜16</td><td>connected（3F 業務席）</td></tr><tr><td>Gi1/0/17</td><td>connected（3F 複合機）</td></tr><tr><td>Gi1/0/18〜46</td><td>notconnect</td></tr><tr><td>Gi1/0/47・48</td><td>connected（アップリンク）</td></tr></table>`,
    topology: `
   [CORE-SW01] ── Gi1/0/47 [ACC-SW08 → 代替機] Gi1/0/48 ── [CORE-SW02]
                              └ Gi1/0/1-16 業務席、Gi1/0/17 複合機`,
    cli: {
      vars: { ver: '17.6.4', cfg: false, cabled: false, mfp: false },
      devices: {
        'Switch': {
          hostname: s => s.vars.cfg ? 'ACC-SW08' : 'Switch', label: '代替機（コンソール）',
          suggest: ['show version | include Version|uptime', 'show flash: | include .bin', 'show inventory', 'show interfaces status', 'show cdp neighbors'],
          outputs: {
            'show version | include Version|uptime': (a, s) => `Cisco IOS XE Software, Version ${s.vars.ver === '17.9.4' ? '17.09.04' : '17.06.04'}
Cisco IOS Software [${s.vars.ver === '17.9.4' ? 'Cupertino' : 'Bengaluru'}], Catalyst L3 Switch Software (CAT9K_LITE_IOSXE), Version ${s.vars.ver === '17.9.4' ? '17.9.4' : '17.6.4'}, RELEASE SOFTWARE (fc1)
${s.vars.cfg ? 'ACC-SW08' : 'Switch'} uptime is ${s.vars.ver === '17.9.4' ? '6 minutes' : '14 minutes'}`,
            'show flash: | include .bin': `  51  487261316 Dec 10 2026 15:21:08 +09:00 cat9k_lite_iosxe.17.06.04.SPA.bin
  52  498112704 Dec 10 2026 15:40:31 +09:00 cat9k_lite_iosxe.17.09.04.SPA.bin`,
            'show inventory': 'NAME: "c92xxL Stack", DESCR: "c92xxL Stack"\nPID: C9200L-48P-4G      , VID: V03  , SN: JAE26411XXA',
            'install add file flash:cat9k_lite_iosxe.17.09.04.spa.bin activate commit': (a, s) => {
              const lost = s.vars.cfg && !rmaSaved(s);
              if (lost) s.vars.cfg = false;
              s.vars.ver = '17.9.4';
              return `install_add_activate_commit: START Sat Dec 12 10:12:44 JST 2026
install_add_activate_commit: Adding PACKAGE
--- Starting initial file syncing ---
Finished initial file syncing
This operation may require a reload of the system. Do you want to proceed? [y/n] y
...
install_add_activate_commit: Activating PACKAGE
（再起動しています…）
*Dec 12 10:19:02: %INSTALL-5-INSTALL_COMPLETED_INFO: Completed install add_activate_commit PACKAGE
（約 6 分で再起動が終わりました）${lost ? '\n⚠ 設定を保存する前に再起動したため、戻した設定は消えました。もう一度戻してください。' : ''}`;
            },
            'copy tftp://10.99.0.10/acc-sw08-confg running-config': (a, s) => { s.vars.cfg = true; s.vars.cfgStartup = false; s.vars.cfgSeq = s.seq; return `Destination filename [running-config]?
Accessing tftp://10.99.0.10/ACC-SW08-confg...
Loading ACC-SW08-confg from 10.99.0.10 (via GigabitEthernet0/0): !!!
[OK - 18432 bytes]
18432 bytes copied in 1.902 secs (9691 bytes/sec)
ACC-SW08#${s.vars.ver !== '17.9.4' ? '\n%PARSER-4-BADCFG: 2 lines were not accepted (this image does not support "power inline police action errdisable" / "ip dhcp snooping track device")' : ''}`; },
            'copy tftp://10.99.0.10/acc-sw08-confg startup-config': (a, s) => { s.vars.cfgStartup = true; return `Destination filename [startup-config]?
Accessing tftp://10.99.0.10/ACC-SW08-confg...
[OK - 18432 bytes]
（startup-config に書き込みました。反映には再起動が必要です）`; },
            'reload': (a, s) => {
              let note = '';
              if (s.vars.cfgStartup) { s.vars.cfg = true; s.dev['Switch'].savedAt = 1e9; }
              else if (s.vars.cfg && !rmaSaved(s)) { s.vars.cfg = false; note = '\n⚠ 保存していない設定は消えました。'; }
              return 'Proceed with reload? [confirm]\n（再起動しています… 約 5 分で起動しました）' + note;
            },
            'show interfaces status': (a, s) => {
              if (!s.vars.cfg) return 'Port      Name               Status       Vlan       Duplex  Speed Type\nGi1/0/1                      notconnect   1            auto   auto 10/100/1000BaseTX\n...（全ポート notconnect、VLAN 1、description なし）';
              const up = s.vars.cabled;
              return `Port      Name               Status       Vlan       Duplex  Speed Type
Gi1/0/1   3F-01              ${up ? 'connected ' : 'notconnect'}   30         ${up ? 'a-full a-1000' : '  auto   auto'} 10/100/1000BaseTX
...（Gi1/0/2〜16 も ${up ? 'connected' : 'notconnect'}）
Gi1/0/16  3F-16              ${up ? 'connected ' : 'notconnect'}   30         ${up ? 'a-full a-1000' : '  auto   auto'} 10/100/1000BaseTX
Gi1/0/17  3F-MFP-01          ${up && s.vars.mfp ? 'connected ' : 'notconnect'}   40         ${up && s.vars.mfp ? 'a-full  a-100' : '  auto   auto'} 10/100/1000BaseTX
Gi1/0/18  3F-18              notconnect   30           auto   auto 10/100/1000BaseTX
...（Gi1/0/19〜46 notconnect）
Gi1/0/47  UL-CORE-SW01       ${up ? 'connected ' : 'notconnect'}   trunk        full    10G SFP-10GBase-SR
Gi1/0/48  UL-CORE-SW02       ${up ? 'connected ' : 'notconnect'}   trunk        full    10G SFP-10GBase-SR`;
            },
            'show cdp neighbors': (a, s) => s.vars.cabled && s.vars.cfg ? `Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID
CORE-SW01        Gig 1/0/47        162              R S I   C9500     Gig 1/0/8
CORE-SW02        Gig 1/0/48        158              R S I   C9500     Gig 1/0/8` : 'Total cdp entries displayed : 0',
            'show running-config | include hostname|snmp-server host|logging host': (a, s) => s.vars.cfg ? 'hostname ACC-SW08\nlogging host 10.99.0.20\nsnmp-server host 10.99.0.21 version 3 priv NWMON' : 'hostname Switch',
          },
        },
        'ONSITE': {
          type: 'pc', label: 'ONSITE（3F の作業員とのチャット）', prompt: '依頼',
          suggest: ['タグのとおりにケーブルを挿してください', 'Gi1/0/17 のケーブルを確認してください', '複合機の電源とケーブルを確認してください'],
          fallback(sim, t) {
            if (/挿|差|接続|つな/.test(t) && !/17|複合機/.test(t)) { sim.vars.cabled = true; return '作業員: タグのとおり Gi1/0/1〜16、47、48 に挿しました。Gi1/0/17 のタグが付いたケーブルは見当たりません。'; }
            if (/17|複合機/.test(t)) {
              if (!sim.vars.cabled) return '作業員: まだどのケーブルも挿していません。先にタグのとおり挿しますか？';
              sim.vars.mfp = true; return '作業員: 複合機の裏から追ったら、タグが取れたケーブルが床に落ちていました。複合機につながっているので Gi1/0/17 に挿しました。リンクランプが点きました。';
            }
            if (/ランプ|led/.test(t)) return sim.vars.cabled ? '作業員: 挿したポートは緑です。' : '作業員: 電源ランプだけ緑で、ポートは全部消えています。';
            return null;
          },
        },
      },
      fixes: [
        { id: 'os', test: s => s.vars.ver === '17.9.4' },
        { id: 'cfg', test: s => s.vars.cfg },
        { id: 'all', test: s => s.vars.cfg && s.vars.cabled && s.vars.mfp && s.vars.ver === '17.9.4' },
      ],
    },
    tasks: [
      { kind: 'order', title: '交換作業の順番', q: '代替機をサービスに戻すまでの作業を、正しい順に並べてください。',
        items: ['代替機の型番と OS バージョンを確認する（台帳と比べる）', 'OS を台帳のバージョンに合わせる（再起動を伴う）', 'バックアップから設定を戻して保存する', 'タグのとおりにケーブルを挿してもらう', '交換前の状態と比べて、違うところがないか確認する'],
        explain: 'OS の更新は再起動を伴うので、設定を戻す前に済ませます。古い OS のまま設定を流し込むと、そのバージョンにないコマンドが入らずに落ちます。ケーブルは設定が入ってから挿します（工場出荷時の設定のまま挿すと、全ポートが VLAN 1 でつながり、STP や不要な通信の原因になります）。' },
      { kind: 'fix', title: 'OS を合わせる', q: '代替機の OS バージョンを確認し、台帳のバージョンに合わせてください。フラッシュにあるイメージを使い、<code>install add file &lt;イメージ&gt; activate commit</code> で更新します。',
        fixes: ['os'], verify: { cmd: /^show version/, label: '<code>show version</code> でバージョンを確認' },
        failMsg: '代替機はまだ 17.6.4 です。<code>show flash: | include .bin</code> で 17.09.04 のイメージ名を確かめてから更新します。',
        explain: '代替機は出荷時の OS（今回は 17.6.4）で届くことが多く、台帳と違うまま使うと、機能差や不具合の違いで後から調べにくくなります。' },
      { kind: 'fix', title: '設定を戻す', q: 'バックアップの設定を戻し、保存してください（<code>copy tftp://… running-config</code> の後に保存、または <code>copy tftp://… startup-config</code> の後に再起動）。ホスト名が ACC-SW08 になり、ログと SNMP の送信先が入ったことを確認します。',
        fixes: ['cfg'], save: 'Switch', verify: { cmd: /^show running-config \| include/, label: '<code>show running-config | include hostname|snmp-server host|logging host</code>' },
        failMsg: '設定が入っていないか、保存前に再起動して消えています。',
        explain: '<pre>copy tftp://10.99.0.10/ACC-SW08-confg running-config\nwrite memory</pre>OS を先に合わせていれば、全行が受け付けられます。running-config に流し込む方法は、もとの設定と「足し算」になる点に注意します（今回は工場出荷時の設定なので問題ありません）。' },
      { kind: 'input', title: '交換前との違い', q: '作業員にタグのとおりケーブルを挿してもらい、<code>show interfaces status</code> を故障前の状態と比べてください。故障前は connected だったのに、いま notconnect のポートはどれですか？',
        placeholder: '例: Gi1/0/5', accept: [/^(gi|gigabitethernet)?\s*1\/0\/17$/i], answerText: 'Gi1/0/17（3F 複合機）',
        hint: '業務席（1〜16）とアップリンク（47・48）は connected に戻っています。',
        explain: '交換作業の完了は「設定が入った」ではなく「故障前と同じ状態に戻った」で判断します。故障前の状態（ポートごとの connected / notconnect、CDP の隣接、MAC の数など）を記録しておくと、この比較ができます。' },
      { kind: 'fix', title: '元の状態に戻す', q: 'Gi1/0/17 が notconnect の理由を作業員に確認してもらい、故障前と同じ状態に戻してください。最後に <code>show interfaces status</code> で確認します。',
        fixes: ['all'], verify: { cmd: /^show interfaces status/, label: '<code>show interfaces status</code>' },
        failMsg: 'まだ Gi1/0/17 が notconnect です。作業員にそのポートのケーブルを確認してもらいましょう。',
        explain: 'タグが取れたり、抜くときに別のケーブルを一緒に抜いたりすることはよくあります。最後に、作業記録に「交換前後で状態が一致したこと」「旧機のシリアル番号と代替機のシリアル番号」を残し、台帳のシリアル番号を更新します（保守契約は機器のシリアルで管理されています）。' },
    ],
  };

  // ================================================================ 3. 手順書どおりの定型変更（Lv1）
  const stdChange = {
    id: 'ops-standard-change', stage: 6, level: 1, type: 'ops', time: '25分',
    title: '手順書に沿って、席替えのポート VLAN 変更をする',
    skills: ['作業手順書', '事前確認・事後確認', '作業の中止判断', '作業記録'],
    scenario: `
      <p>経理部の席替えに伴う定型作業です。依頼書と手順書は次のとおりです。作業は 12:10〜12:30（昼休み）に、ACC-SW03 で行います。</p>
      <div class="card" style="background:#f8fafc"><b>作業依頼書</b><ul>
        <li>依頼者: 総務部 佐藤さん（内線 2104）</li>
        <li>内容: 3F-21、3F-22 の 2 席を経理部用にする。<b>ACC-SW03 Gi1/0/21・Gi1/0/22 を VLAN 20（営業）から VLAN 30（経理）へ変更</b></li></ul></div>
      <div class="card" style="background:#f8fafc"><b>作業手順書（ポート VLAN 変更）</b><ol>
        <li>事前確認: 対象ポートの description・状態・VLAN・学習している MAC を記録する。<b>依頼書の内容（席番号・現在の VLAN）と違う場合は作業せず、依頼者に確認する</b></li>
        <li>投入: <code>switchport access vlan &lt;新VLAN&gt;</code></li>
        <li>事後確認: VLAN が変わったこと、端末の MAC が新 VLAN で学習されていること、端末から GW（経理 10.3.30.1）へ ping が通ること</li>
        <li>保存（<code>write memory</code>）</li>
        <li>作業記録を書き、依頼者に完了連絡する</li></ol></div>
      <p>ACC-SW03 と、3F-21 席に置いた経理部の PC（PC-3F21）にログインできます。</p>`,
    cli: {
      vars: { v21: 20, v22: 20, renewed: false },
      devices: {
        'ACC-SW03': {
          suggest: ['show interfaces Gi1/0/21 status', 'show interfaces Gi1/0/22 status', 'show interfaces description | include Gi1/0/2[12]', 'show mac address-table interface Gi1/0/21', 'show mac address-table interface Gi1/0/22'],
          outputs: {
            'show interfaces Gi1/0/21 status': (a, s) => `Port      Name               Status       Vlan       Duplex  Speed Type\nGi1/0/21  3F-21              connected    ${s.vars.v21}         a-full a-1000 10/100/1000BaseTX`,
            'show interfaces Gi1/0/22 status': (a, s) => `Port      Name               Status       Vlan       Duplex  Speed Type\nGi1/0/22  3F-MFP-02          connected    ${s.vars.v22}         a-full  a-100 10/100/1000BaseTX`,
            'show interfaces description | include Gi1/0/2[12]': 'Gi1/0/21                       up             up       3F-21\nGi1/0/22                       up             up       3F-MFP-02',
            'show mac address-table interface Gi1/0/21': (a, s) => `Vlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n  ${s.vars.v21}    3c52.82a1.0f21    DYNAMIC     Gi1/0/21\nTotal Mac Addresses for this criterion: 1`,
            'show mac address-table interface Gi1/0/22': (a, s) => `Vlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n  ${s.vars.v22}    0026.73c4.9a02    DYNAMIC     Gi1/0/22\nTotal Mac Addresses for this criterion: 1\n（0026.73 は複合機メーカーの OUI）`,
            'show running-config interface Gi1/0/21': (a, s) => `interface GigabitEthernet1/0/21\n description 3F-21\n switchport access vlan ${s.vars.v21}\n switchport mode access\n spanning-tree portfast\nend`,
            'show running-config interface Gi1/0/22': (a, s) => `interface GigabitEthernet1/0/22\n description 3F-MFP-02\n switchport access vlan ${s.vars.v22}\n switchport mode access\n spanning-tree portfast\nend`,
          },
        },
        'PC-3F21': {
          type: 'pc', label: 'PC-3F21（経理部の PC）',
          suggest: ['ipconfig', 'ipconfig /renew', 'ping 10.3.30.1'],
          outputs: {
            'ipconfig': (a, s) => s.vars.renewed && s.vars.v21 === 30 ? '   IPv4 Address. . . . . . . . . . . : 10.3.30.64\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 10.3.30.1' : '   IPv4 Address. . . . . . . . . . . : 10.3.20.88\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 10.3.20.1',
            'ipconfig /renew': (a, s) => { if (s.vars.v21 === 30) s.vars.renewed = true; return s.vars.v21 === 30 ? '   IPv4 Address. . . . . . . . . . . : 10.3.30.64\n   Default Gateway . . . . . . . . . : 10.3.30.1' : '   IPv4 Address. . . . . . . . . . . : 10.3.20.88\n   Default Gateway . . . . . . . . . : 10.3.20.1\n（ポートの VLAN がまだ 20 なので、営業のアドレスのままです）'; },
            'ping 10.3.30.1': (a, s) => s.vars.renewed && s.vars.v21 === 30 ? 'Reply from 10.3.30.1: bytes=32 time<1ms TTL=255\nReply from 10.3.30.1: bytes=32 time<1ms TTL=255\n\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),' : 'Request timed out.\nRequest timed out.\n\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss),',
          },
        },
      },
      onConfig(sim, dev, full) {
        if (dev !== 'ACC-SW03') return;
        const m = full.match(/^int\S* (?:range )?gi1\/0\/(21|22)(?:\s*-\s*(22))? \/ (?:sw\S* )?(?:acc\S* )?vlan (\d+)$/) || full.match(/^int\S* (?:range )?gi1\/0\/(21|22)(?:\s*-\s*(22))? \/ switchport access vlan (\d+)$/);
        if (!m) return;
        const v = +m[3];
        if (m[1] === '21') sim.vars.v21 = v;
        if (m[1] === '22' || m[2] === '22') {
          sim.vars.v22 = v;
          if (!sim.trapsHit.includes('mfp')) sim.trapsHit.push('mfp');
          return { text: '⚠ Gi1/0/22 には複合機（3F-MFP-02）がつながっています。営業部の複合機が VLAN 30 に移り、営業部から印刷できなくなりました。', cls: 'warn' };
        }
        return '';
      },
      fixes: [{ id: 'p21', test: s => s.vars.v21 === 30 }],
    },
    tasks: [
      { kind: 'table', title: '事前確認の記録', q: '手順書の 1 に沿って事前確認をし、結果を記録してください（状態は connected / notconnect、MAC は学習している数）。',
        rowHead: 'ポート', cols: [{ key: 'desc', label: 'description' }, { key: 'vlan', label: 'VLAN' }, { key: 'mac', label: 'MAC の数' }],
        rows: [{ label: 'Gi1/0/21' }, { label: 'Gi1/0/22' }],
        check: rows => {
          const want = [['3F-21', '20', '1'], ['3F-MFP-02', '20', '1']]; const errors = {};
          rows.forEach((r, i) => { if (r.desc.trim().toUpperCase() !== want[i][0] || r.vlan.trim() !== want[i][1] || r.mac.trim() !== want[i][2]) errors[i] = 'show interfaces status / description / mac address-table の値をそのまま書く'; });
          return Object.keys(errors).length ? { errors } : true;
        },
        answerText: 'Gi1/0/21: 3F-21 / 20 / 1　Gi1/0/22: 3F-MFP-02 / 20 / 1（複合機メーカーの MAC）' },
      { kind: 'choice', title: 'Gi1/0/22 をどうするか', q: 'Gi1/0/22 は依頼書では「3F-22 の席」ですが、事前確認の結果は違いました。どうしますか？',
        options: ['依頼書どおり Gi1/0/22 も VLAN 30 に変更する（依頼書が正しいはず）', 'Gi1/0/22 は作業せず、依頼者に「3F-22 の席はどのポートか（Gi1/0/22 には複合機がつながっている）」を確認する。Gi1/0/21 は前提どおりなので作業してよい', '2 ポートとも作業を中止し、作業枠を取り直す', '複合機を別のポートに移してから Gi1/0/22 を変更する'],
        answer: 1,
        explain: '手順書の「前提と違ったら作業せず確認」に当たります。依頼書の席番号と台帳（description）・実際の接続がずれていることはよくあり、そのまま作業すると営業部の複合機が止まります。前提どおりの Gi1/0/21 まで止める必要はありません。複合機を動かすのは依頼にない作業です。' },
      { kind: 'fix', title: 'Gi1/0/21 の変更と事後確認', q: 'Gi1/0/21 だけを VLAN 30 に変更し、手順書の事後確認（PC-3F21 でアドレスを取り直して GW 10.3.30.1 へ ping）をしてから保存してください。',
        fixes: ['p21'], verify: { device: 'PC-3F21', cmd: /^ping 10\.3\.30\.1$/, when: s => s.vars.renewed, label: 'PC-3F21 で <code>ipconfig /renew</code> の後、<code>ping 10.3.30.1</code>' }, save: 'ACC-SW03', noTrap: ['mfp'],
        failMsg: 'Gi1/0/21 がまだ VLAN 30 になっていません。',
        explain: '<pre>conf t\n interface Gi1/0/21\n  switchport access vlan 30\nend\nwrite memory</pre>事後確認は「設定が入った」ではなく「端末が新しい VLAN で使える」ことまで見ます。PC は VLAN が変わってもすぐにはアドレスを取り直さないので、<code>ipconfig /renew</code> を案内します。' },
      { kind: 'design', title: '作業記録と完了連絡', q: '作業記録（依頼者への完了連絡を兼ねる）を書いてください。',
        points: [
          { label: '実施した内容（Gi1/0/21 を VLAN 20 → 30、保存）', kw: /(1\/0\/21|3F-21)[\s\S]*(30)/i },
          { label: '事前・事後確認の結果（PC が 10.3.30.x を取得、GW へ ping OK）', kw: /(10\.3\.30|ping|疎通|事後)/i },
          { label: '実施しなかったこと（Gi1/0/22）と理由（複合機 3F-MFP-02 がつながっていた）', kw: /(1\/0\/22|3F-22)[\s\S]*(複合機|MFP|未実施|実施せず|していません|しません)/i },
          { label: '依頼者に確認したいこと・次のアクション（3F-22 の席のポート）', kw: /(確認|教えて|ご連絡|再依頼|次)/ },
        ],
        model: `<pre>件名: 【作業完了（一部保留）】3F 経理部 席替えのポート VLAN 変更

佐藤さん
ネットワーク担当の○○です。本日 12:10〜12:25 に作業しました。

■ 実施
  ACC-SW03 Gi1/0/21（3F-21）: VLAN 20 → 30 に変更し、保存しました。
  事後確認: 3F-21 の PC が 10.3.30.64 を取得し、GW 10.3.30.1 に ping が通ることを確認しました。

■ 保留
  Gi1/0/22: 依頼書では 3F-22 の席となっていましたが、実際には営業部の複合機（3F-MFP-02）がつながっていたため、作業していません。

■ ご確認のお願い
  3F-22 の席の壁の LAN ポートの番号（床やデスク下のシールの番号）を教えてください。正しいポートが分かり次第、再度作業日を調整します。</pre>` },
    ],
  };

  NW.addLabs([alertLab, rma, stdChange]);
})();
