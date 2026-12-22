// 教材 Lv3（仕組み）: IP・冗長化
(function () {
  const { svg, t, note, noteH, seq, table, bits, wrapLines, cmpFig, C } = NW.K;
  const N = (y, lines) => { const L = wrapLines(lines); return [note(20, y, 680, L), y + noteH(L.length)]; };

  // ---------------------------------------------------------------- ip-subnet: IPv4 ヘッダ
  const v4hdr = (() => {
    let s = bits(24, [
      [['Version', 4], ['IHL', 4], ['DSCP', 6, 'a'], ['ECN', 2], ['Total Length', 16]],
      [['Identification', 16, 'b'], ['Flags', 3, 'b'], ['Fragment Offset', 13, 'b']],
      [['TTL', 8, 'a'], ['Protocol', 8], ['Header Checksum', 16]],
      [['送信元 IP アドレス', 32, 'g']],
      [['宛先 IP アドレス', 32, 'g']],
    ]);
    s += table(20, 184, [160, 520], [
      ['項目', '意味'],
      ['IHL', 'ヘッダの長さ（4 バイト単位）。オプションが無ければ 5（20 バイト）'],
      ['DSCP', 'QoS の優先度（EF = 46 など）。ToS の上位 6 ビット'],
      [['Identification・', 'Flags・Offset'], '分割したパケットを元に戻すための値。Flags の DF = 1 なら分割禁止'],
      ['TTL', 'ルータを越えるたびに 1 減り、0 で破棄。OS ごとの初期値（64・128・255）'],
      ['Protocol', '中身の種類。1 = ICMP、6 = TCP、17 = UDP、89 = OSPF、50 = ESP'],
      ['Header Checksum', 'ヘッダだけの検査。TTL が変わるので、ルータごとに計算し直す'],
    ].map((r, i) => i ? [r[0], NW.K.wrap(r[1], 500)] : r), { rh: 34, size: 12, boldCol: 0 });
    const [n, y] = N(436, ['端末は宛先が同じサブネットかどうかを、自分のアドレスとマスクの AND と、宛先とマスクの AND を比べて判断します。同じなら宛先の MAC を ARP で調べ、違えばデフォルトゲートウェイの MAC を ARP で調べて送ります。']);
    return svg(720, y + 6, s + n, 'IPv4 ヘッダ（20 バイト）');
  })();

  // ---------------------------------------------------------------- ip-v6
  const v6hdr = (() => {
    let s = bits(24, [
      [['Version = 6', 4], ['Traffic Class', 8, 'a'], ['Flow Label', 20]],
      [['Payload Length', 16], ['Next Header', 8, 'b'], ['Hop Limit', 8, 'a']],
      [['送信元アドレス（128 ビット）', 32, 'g']], [['…', 32, 'g']], [['…', 32, 'g']], [['…', 32, 'g']],
      [['宛先アドレス（128 ビット）', 32, 'g']], [['…', 32, 'g']], [['…', 32, 'g']], [['…', 32, 'g']],
    ]);
    s += table(20, 334, [200, 480], [
      ['IPv4 との違い', '内容'],
      ['ヘッダが 40 バイト固定', 'オプションは Next Header で拡張ヘッダとしてつなぐ'],
      ['チェックサムが無い', 'ルータは Hop Limit を減らすだけで、チェックサムを計算し直さない'],
      ['ルータは分割しない', '分割は送信元だけ（拡張ヘッダ）。経路の MTU は ICMPv6 Packet Too Big で知る'],
      ['ARP が無い', 'ICMPv6 の近隣探索（NS / NA）で MAC を調べる'],
    ].map((r, i) => i ? [r[0], NW.K.wrap(r[1], 460)] : r), { rh: 34, size: 12, boldCol: 0 });
    const [n, y] = N(510, ['!ICMPv6 を FW や ACL で全部止めると、近隣探索・RA・Packet Too Big も止まり、IPv6 が動きません。止めてよい ICMPv6 の種類は RFC 4890 に整理されています。']);
    return svg(720, y + 6, s + n, 'IPv6 ヘッダ（40 バイト）');
  })();

  const nd = cmpFig('近隣探索（ND）のメッセージ', [70, 200, 210, 200], [
    ['Type', '名前', '宛先', '使い道'],
    ['133', 'Router Solicitation（RS）', 'ff02::2（全ルータ）', '起動時に RA の送信を求める'],
    ['134', 'Router Advertisement（RA）', 'ff02::1（全ノード）', 'プレフィックス・ゲートウェイ・フラグを配る'],
    ['135', 'Neighbor Solicitation（NS）', '要請ノードマルチキャスト', ['MAC を調べる、', '重複の確認（DAD）']],
    ['136', 'Neighbor Advertisement（NA）', 'NS の送信元', 'MAC を答える'],
    ['137', 'Redirect', '送信元', 'より良いゲートウェイを教える'],
  ], ['NS の宛先は、ブロードキャストではなく「要請ノードマルチキャスト」（ff02::1:ff ＋ 調べたいアドレスの下位 24 ビット）です。下位 24 ビットが同じ端末だけが受け取るので、ARP より関係のない端末の負荷が小さくなります。', '端末はアドレスを使い始める前に、そのアドレス宛ての NS を送り、応答が無いことを確かめます（DAD）。'], { mono: [0] });

  // ---------------------------------------------------------------- ha-fhrp
  const fhrpTab = cmpFig('HSRP と VRRP の中身', [150, 270, 260], [
    ['項目', 'HSRP（v2）', 'VRRP（v3）'],
    ['送り方', 'UDP 1985、宛先 224.0.0.102', 'IP プロトコル 112、宛先 224.0.0.18'],
    ['仮想 MAC', '0000.0c9f.f000 ＋ グループ番号（12 ビット）', '0000.5e00.0100 ＋ グループ番号'],
    ['Hello の間隔', '3 秒（Hold 10 秒）', '1 秒（Master Down = 3 × 間隔 ＋ スキュー）'],
    ['役割', 'Active / Standby / Listen', 'Master / Backup'],
    ['プリエンプト', '既定で無効', '既定で有効'],
    ['実 IP と同じ仮想 IP', '不可', '可（その機器は優先度 255 で Master）'],
  ], ['Active（Master）は、仮想 IP の ARP に仮想 MAC で答えます。端末のゲートウェイの MAC は仮想 MAC なので、Active が入れ替わっても端末の ARP テーブルは変わりません。', '新しい Active は、仮想 MAC を送信元にした GARP を送り、スイッチの MAC アドレステーブルを自分のポートへ向け直します。'], { mono: [] });

  const hsrpSeq = (() => {
    const A = [['CORE1（110）', 110], ['CORE2（100）', 360]];
    const msgs = [
      ['CORE1（110）', 'CORE2（100）', 'Hello（Active、優先度 110）3 秒ごと', 'b'],
      ['CORE2（100）', 'CORE1（110）', 'Hello（Standby、優先度 100）', 'k'],
      ['CORE1（110）', 'CORE1（110）', '× 上流の IF が落ち、track で優先度 110 − 20 = 90', 'r'],
      ['CORE1（110）', 'CORE2（100）', 'Hello（Active、優先度 90）', 'r'],
      ['CORE2（100）', 'CORE2（100）', '→ 自分の方が高い。preempt があるので Active へ', 'g'],
      ['CORE2（100）', 'CORE1（110）', 'Coup（自分が Active になる）', 'g'],
      ['CORE2（100）', 'CORE2（100）', '→ GARP（送信元 = 仮想 MAC）を送る', 'g'],
      ['CORE1（110）', 'CORE1（110）', '→ Speak を経て Standby', 'k'],
    ];
    let s = seq(A, msgs, { y: 4, gap: 30 });
    const [n, y] = N(4 + 30 + msgs.length * 30 + 22, ['CORE1 の電源が落ちた場合は Hello が来なくなり、Hold（10 秒）が過ぎてから CORE2 が Active になります。track による切替は Hello 1 回で済むので速く、電源断は Hold の時間がかかります（短くするなら Hello 1 秒・Hold 3 秒など）。', '!CORE2 に preempt が無いと、優先度が逆転しても CORE1 が Active のまま残ります。']);
    return svg(720, y + 6, s + n, 'track で Active が入れ替わるやり取り（HSRP）');
  })();

  // ---------------------------------------------------------------- ha-track
  const slaTimeline = cmpFig('IP SLA と track の時間の決まり方', [200, 200, 280], [
    ['設定', '例', '切替までの時間への影響'],
    ['frequency（測る間隔）', '5 秒', '最大で 1 回分（5 秒）遅れて失敗に気付く'],
    ['timeout（応答を待つ時間）', '2,000 ms', '失敗と判断するまでの時間。frequency より短くする'],
    ['track の delay down', '10 秒', '失敗が続いてから down にするまでの待ち（一瞬の揺れを無視）'],
    ['track の delay up', '60 秒', '回復が続いてから up にするまでの待ち（切り戻しを遅らせる）'],
    ['（合計の目安）', '—', ['最大で frequency ＋ timeout ＋', 'delay down ≒ 17 秒']],
  ], ['IP SLA は 1 回の失敗でも Down（Timeout）になります。1 回の ping の取りこぼしで切り替わらないように、track の delay down で数回分の失敗が続くのを待つのが一般的です。', '切り戻しは、回復直後の不安定な状態で戻らないように、delay up を長めにします。'], { hl: (i) => i === 5 ? 'b' : null });

  // ---------------------------------------------------------------- ha-converge
  const convSteps = cmpFig('リンク断から転送が切り替わるまで（OSPF）', [50, 220, 410], [
    ['順', '処理', '時間を決めるもの'],
    ['1', '障害の検知', 'IF ダウン（光の断なら数 ms〜）、carrier-delay、BFD・Hello の設定'],
    ['2', 'LSA を作って送る', 'LSA 生成の待ち（timers throttle lsa）。連続した変化をまとめるため'],
    ['3', 'LSA が全ルータに届く', 'ホップ数 × 処理時間。通常は数十 ms 以内'],
    ['4', 'SPF を計算する', 'SPF 開始の待ち（timers throttle spf）＋ 計算時間（規模による）'],
    ['5', 'RIB と FIB を更新する', '経路の数に比例。数千経路で数百 ms かかる機種もある'],
  ], ['切替時間は 1〜5 の合計です。待ちのタイマ（2・4）は「最初の 1 回は短く、続けて変化が来たら長く」なる指数的な待ち方をします。', '短くしたいときは、まず 1（検知）を速くし、次に 2・4 の初回の待ちを短くします。5 は機器の性能で決まるので、試験で実測します。'], { mono: [0] });

  NW.addLearnLv({
    'ip-subnet': { lv3: { lead: 'IPv4 ヘッダの各項目と、端末が宛先を同じサブネットかどうか判断する処理です。', secs: [{ h: 'IPv4 ヘッダ', fig: v4hdr, body: `<p>キャプチャで見る IP ヘッダの値（TTL・DF・DSCP）は、経路やトラブルの手がかりになります。TTL の値から、送信元の OS や、経由したルータの数をおおまかに推測できます。</p>` }] } },
    'ip-v6': { lv3: { lead: 'IPv6 ヘッダの形式と IPv4 との違い、ARP の代わりをする近隣探索（ND）のメッセージです。', secs: [
      { h: 'IPv6 ヘッダ', fig: v6hdr, body: `<p>IPv6 はヘッダを固定長にして、ルータの処理を軽くしています。分割やオプションは、必要な端末だけが拡張ヘッダで扱います。</p>` },
      { h: '近隣探索のメッセージ', fig: nd, body: `<p>ND は ICMPv6 のメッセージで、ARP・ルータの発見・アドレスの自動設定・重複の確認をまとめて担います。</p>`, cfg: [['近隣のテーブルと RA を見る', ['show ipv6 neighbors', 'show ipv6 routers', 'debug ipv6 nd']]] },
    ] } },
    'ha-fhrp': { lv3: { lead: 'HSRP・VRRP が送るメッセージ、仮想 MAC の仕組み、Active が入れ替わるときのやり取りです。', secs: [
      { h: 'HSRP と VRRP の中身', fig: fhrpTab, body: `<p>どちらも「仮想 IP と仮想 MAC を、その時の Active が受け持つ」仕組みです。違いは、送り方・タイマ・プリエンプトの既定値です。</p>` },
      { h: 'Active が入れ替わるまで', fig: hsrpSeq, body: `<p>切替の時間は、優先度の変化（track）なら Hello 1 回分、機器の停止なら Hold の時間で決まります。</p>` },
    ] } },
    'ha-track': { lv3: { lead: 'IP SLA と track のタイマが、切替と切り戻しの時間をどう決めるかです。', secs: [{ h: 'タイマと切替時間', fig: slaTimeline, body: `<p>IP SLA・track・FHRP・スタティックルートは、それぞれのタイマが足し算で効きます。期待する切替時間から逆算して値を決めます。</p>`, cfg: [['揺れを無視して、切り戻しは遅らせる', ['ip sla 1', ' icmp-echo 203.0.113.1 source-interface Gi0/0', ' timeout 2000', ' frequency 5', 'ip sla schedule 1 life forever start-time now', 'track 1 ip sla 1 reachability', ' delay down 10 up 60']]] }] } },
    'ha-converge': { lv3: { lead: 'リンクが切れてから転送が切り替わるまでに、ルータの中で何が起きているかです。', secs: [{ h: '収束の内訳', fig: convSteps, body: `<p>収束時間は 1 つのタイマで決まるのではなく、検知・通知・計算・書き込みの合計です。どの段階に時間がかかっているかは、ログの時刻（IF ダウン・SPF 実行・経路の変化）で分けて確かめます。</p>`, cfg: [['SPF と LSA の待ちを見る', ['show ip ospf | include throttle|SPF', 'show ip ospf statistics']]] }] } },
  });
})();
