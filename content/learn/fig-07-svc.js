// サービスの図: docs/research/svc/*.md の「図にする動作」を 1 項目 1 枚で図にする
// 図の組や節の memo: '<スキルID>:<番号>' は、メモのどの項目の図かを示す（tools/memo_figs.js で突き合わせる）
(function () {
  const { svg, t, box, wire, arrow, side, dev, term, termH, termAt, termNums, table, panels, flowV, ng, seq, pkt, zone, bar, num, C } = NW.K;
  const L = id => NW.learn[id];
  const tag = NW.memoTag, append = NW.addPartsAfter, after = NW.addSecAfter;
  const lbl = (x, y, s, o = {}) => t(x, y, s, Object.assign({ size: 11, fill: C.sub }, o));
  const lead = (id, s, pts) => { L(id).lead = s + '<ul class="lead-pts">' + pts.map(p => `<li>${p}</li>`).join('') + '</ul>'; };

  // ================================================================ svc-dhcp
  const dhcpWhat = (() => {
    let s = '';
    s += dev(90, 60, 'pc', 'PC', { sub: '起動直後は IP なし' }) + dev(620, 60, 'server', 'DHCP サーバ', { sub: '10.9.0.30' }) + wire(114, 60, 600, 60);
    s += side(114, 60, 600, 60, { off: -16, c: 'b', trim: [8, 8] }) + t(357, 34, 'アドレスと設定の要求', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += side(600, 60, 114, 60, { off: -16, c: 'g', trim: [8, 8] }) + t(357, 98, '10.1.10.51/24、GW 10.1.10.1、DNS 10.9.0.53、リース 8 日', { size: 11.5, anchor: 'middle', fill: C.green });
    s += term(20, 130, 680, ['C:\\> ipconfig /all', '   DHCP 有効 . . . . . . . . . . . : はい', '!   IPv4 アドレス . . . . . . . . . : 10.1.10.51(優先)', '   サブネット マスク . . . . . . . : 255.255.255.0', '   リース取得. . . . . . . . . . . : 2026年12月20日 9:00:12', '   リースの有効期限. . . . . . . . : 2026年12月28日 9:00:12', '!   デフォルト ゲートウェイ . . . . : 10.1.10.1', '   DHCP サーバ . . . . . . . . . : 10.9.0.30', '   DNS サーバ. . . . . . . . . . : 10.9.0.53'], { size: 11 });
    return svg(720, 130 + termH(9) + 8, s, '端末が起動時にアドレスと設定を受け取る');
  })();

  const lease = (() => {
    let s = '';
    const sc = 80, x0 = 40;
    s += bar(x0, 40, 8 * sc, 34, [[4 / 8, 'g', '利用中（延長しない）'], [3 / 8, 'b', '元のサーバに延長を要求'], [1 / 8, 'a', 'どのサーバでも']]);
    for (let d = 0; d <= 8; d++) s += wire(x0 + d * sc, 78, x0 + d * sc, 84, { c: 'k' }) + t(x0 + d * sc, 98, d + ' 日', { size: 10.5, anchor: 'middle', fill: C.sub });
    s += t(x0 + 4 * sc, 30, 'T1（50%）', { size: 11.5, anchor: 'middle', bold: true }) + t(x0 + 7 * sc, 30, 'T2（87.5%）', { size: 11.5, anchor: 'middle', bold: true }) + t(x0 + 8 * sc, 30, '満了', { size: 11.5, anchor: 'end', bold: true, fill: C.red });
    s += t(x0, 130, ['*T1（4 日目）: 元のサーバ 10.9.0.30 にユニキャストで REQUEST。ACK が返ると期限が 8 日先に戻る', '*T2（7 日目）: それまで応答がなければ、ブロードキャストで任意の DHCP サーバに延長を求める', '!満了（8 日目）: 延長できなければアドレスを使えなくなり、DISCOVER からやり直す'], { size: 12, lh: 22 });
    return svg(720, 190, s, 'リース 8 日のときの延長の時間軸');
  })();

  const rogue = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 214, heads: ['① 持ち込みのルータが同じ VLAN にある: その OFFER を受けた PC は社内と通信できない', '② DHCP スヌーピング: untrusted のポートから来た OFFER を SW1 が破棄する'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 100, 'pc', 'PC') + dev(320, y + 100, 'switch', 'SW1') + dev(580, y + 62, 'l3', 'CORE1', { sub: '' }) + dev(580, y + 162, 'router', '持ち込みのルータ');
      s += wire(104, y + 100, 288, y + 100) + wire(352, y + 92, 548, y + 66) + wire(352, y + 108, 550, y + 156);
      s += lbl(360, y + 76, 'Gi1/0/48' + (i ? '（trust）' : '')) + lbl(370, y + 146, 'Gi1/0/10' + (i ? '（untrusted）' : ''));
      if (i) {
        s += side(550, y + 156, 352, y + 108, { off: 14, c: 'r', trim: [8, 40], ng: true });
        s += side(548, y + 66, 352, y + 92, { off: -14, c: 'g', trim: [8, 8] }) + side(288, y + 100, 104, y + 100, { off: -14, c: 'g', trim: [8, 8] }) + t(196, y + 74, 'OFFER 10.1.10.51', { size: 11.5, anchor: 'middle', fill: C.green });
      } else {
        s += side(550, y + 156, 352, y + 108, { off: 14, c: 'r', trim: [8, 8] }) + side(288, y + 100, 104, y + 100, { off: -14, c: 'r', trim: [8, 8] }) + t(196, y + 74, 'OFFER 192.168.0.10', { size: 11.5, anchor: 'middle', fill: C.red });
      }
      s += t(40, y + 196, i ? 'PC には CORE1 経由の正規の OFFER だけが届く' : 'PC は GW 192.168.0.1 を受け取り、社内のサーバにもインターネットにも届かない', { size: 11.5, fill: i ? C.green : C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '同じ VLAN にある不正な DHCP サーバ');
  })();

  const useDhcp = (() => {
    let s = '';
    s += dev(80, 60, 'pc', 'PC', { sub: 'VLAN 10' }) + dev(340, 60, 'l3', 'CORE1', { sub: 'Vlan10 10.1.10.1' }) + dev(620, 60, 'server', 'DHCP サーバ', { sub: '10.9.0.30' });
    s += wire(104, 60, 308, 60) + wire(372, 60, 600, 60);
    s += side(104, 60, 308, 60, { off: -16, c: 'b', trim: [8, 8] }) + t(206, 34, 'DISCOVER（ブロードキャスト）', { size: 11, anchor: 'middle', fill: C.blue });
    s += side(372, 60, 600, 60, { off: -16, c: 'b', trim: [8, 8] }) + t(486, 34, 'ユニキャスト、giaddr 10.1.10.1', { size: 11, anchor: 'middle', fill: C.blue });
    s += term(20, 130, 680, ['CORE1# show ip interface Vlan10 | include Helper', '!  Helper address is 10.9.0.30'], { size: 11 });
    s += t(20, 196, 'DHCP サーバのリース一覧（10.1.10.0/24 のスコープ）', { size: 12, bold: true });
    s += table(20, 206, [140, 170, 230, 140], [['IP アドレス', 'MAC アドレス', 'リースの期限', '種類'], ['10.1.10.51', '00-50-56-AA-01-01', '2026/12/28 9:00', '動的'], ['10.1.10.52', '00-50-56-AA-01-02', '2026/12/28 9:03', '動的'], ['10.1.10.20', '00-50-56-AA-02-02', '（期限なし）', '予約（プリンタ）']]);
    return svg(720, 206 + 4 * 26 + 8, s, 'VLAN 10 のアドレスを別のセグメントの DHCP サーバから配る');
  })();

  lead('svc-dhcp', 'DHCP は、端末の起動時に IP アドレス・サブネットマスク・デフォルトゲートウェイ・DNS サーバなどの設定をサーバから自動で配るプロトコルです（RFC 2131、UDP 67/68）。', [
    'DISCOVER・OFFER・REQUEST・ACK の 4 つのメッセージでアドレスが決まります。', 'DISCOVER はブロードキャストなので、別のサブネットのサーバへは L3 スイッチの DHCP リレー（ip helper-address）で中継します。', 'アドレスはリース期間だけ貸し出され、期間の 50% で延長を求めます。', '同じ VLAN の不正な DHCP サーバは、DHCP スヌーピングで止めます。']);
  NW.addLearnIntro({ 'svc-dhcp': [{ h: 'DHCP とは', fig: dhcpWhat, memo: 'svc-dhcp:1', body: {
    need: '端末ごとに手で IP アドレスを設定すると、重複や入力の誤りが起き、端末の入れ替え・移動のたびに設定し直す必要があります。',
    what: 'DHCP サーバは、アドレスの範囲（スコープ）から空いているアドレスを選び、ゲートウェイ・DNS などの設定と一緒に、期限（リース）付きで端末に貸し出します。',
    result: '端末は起動するだけで通信に必要な設定を受け取ります。使われなくなったアドレスはリースの満了で回収されます。',
    check: '端末で <code>ipconfig /all</code> の DHCP 有効、IPv4 アドレス、リースの有効期限、DHCP サーバを見ます。169.254.x.x なら DHCP サーバから応答がありません。',
  } }] });
  tag('svc-dhcp', 'DORA', 'svc-dhcp:2');
  tag('svc-dhcp', 'DHCP リレー', 'svc-dhcp:3');
  append('svc-dhcp', 'スコープ', [{ fig: lease, memo: 'svc-dhcp:4', body: {
    need: 'DHCP サーバを止めて作業するとき、端末がいつアドレスを使えなくなるかが分からないと、作業時間を決められません。',
    what: '端末はリース期間の 50%（T1）で元のサーバに延長を求め、87.5%（T2）までに応答がなければ任意のサーバに求めます。どちらも応答がないまま満了すると、アドレスを手放します。',
    result: 'リース 8 日なら、サーバが止まっても少なくとも 4 日間は端末の通信に影響しません。ゲストのように入れ替わりの多い VLAN は、リースを短くしてアドレスを早く回収します。',
    check: '端末の <code>ipconfig /all</code> のリース取得と有効期限、サーバのリース一覧の期限を見ます。',
  } }]);
  after('svc-dhcp', 'スコープ', { h: '不正な DHCP サーバ', fig: rogue, memo: 'svc-dhcp:5', body: {
    need: '家庭用ルータなどが社内の LAN につながると、その DHCP サーバが社内の端末にアドレスを配り始めます。',
    what: '端末は最初に届いた OFFER を受け入れます。不正なサーバの OFFER が先に届くと、別のサブネットのアドレスとゲートウェイを受け取ります。DHCP スヌーピングは、trust にしたポート以外から来たサーバ側のメッセージ（OFFER・ACK）を破棄します。',
    result: 'スヌーピングを有効にしてアップリンクだけを trust にすると、端末のポートにつながった機器は DHCP サーバとして応答できなくなります。',
    check: '<code>show ip dhcp snooping</code> で有効な VLAN と trust のポート、<code>show ip dhcp snooping statistics</code> で破棄した数を見ます。',
  } });
  after('svc-dhcp', '不正な DHCP サーバ', { h: '使用例: リレーで集中サーバから配る', fig: useDhcp, memo: 'svc-dhcp:6', body: {
    need: 'L3 スイッチ CORE1 が VLAN 10（10.1.10.0/24）のゲートウェイで、DHCP サーバは別のセグメントの 10.9.0.30 にあります。',
    what: 'CORE1 の Vlan10 に ip helper-address 10.9.0.30 を設定し、サーバに 10.1.10.0/24 のスコープ（範囲 .100〜.250、ルータ 10.1.10.1、DNS 10.9.0.53、リース 8 日）を作ります。',
    result: 'VLAN 10 の DISCOVER は CORE1 がユニキャストで中継し、サーバは giaddr 10.1.10.1 から 10.1.10.0/24 のスコープを選んで配ります。',
    check: 'CORE1 で <code>show ip interface Vlan10 | include Helper</code>、サーバでリース一覧と、スコープの使用率を見ます。',
  }, cfg: [['CORE1', ['interface Vlan10', ' ip address 10.1.10.1 255.255.255.0', ' ip helper-address 10.9.0.30']]] });

  // ================================================================ svc-dns
  const dnsWhat = (() => {
    let s = seq([['PC', 100], ['DNS サーバ', 360], ['Web サーバ', 620]], [
      ['PC', 'DNS サーバ', '① www.example.com の A レコードは？（UDP 53）', 'b'],
      ['DNS サーバ', 'PC', '② 93.184.215.14', 'g'],
      ['PC', 'Web サーバ', '③ 宛先 93.184.215.14 に TCP 443 で接続', 'b'],
    ], { gap: 46 });
    s += t(20, 30 + 3 * 46 + 34, ['DNS で名前から IP アドレスを引いてから、その IP アドレスで通信する。', '!IP アドレスで ping が通るのに名前で通らないときは、① ② の DNS を疑う'], { size: 12, lh: 20 });
    return svg(720, 30 + 3 * 46 + 70, s, '名前で通信するときの順番');
  })();

  const dnsRcode = (() => {
    const dgL = ['$ dig www.example.com @10.9.0.53', ';; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 4120', ';; flags: qr rd ra; QUERY: 1, ANSWER: 1, AUTHORITY: 0', ';; ANSWER SECTION:', 'www.example.com.   3542   IN   A   93.184.215.14', ';; Query time: 12 msec', ';; SERVER: 10.9.0.53#53(10.9.0.53)'];
    let s = term(20, 10, 560, dgL, { size: 11 });
    // 読む語に下線を引き、行の高さで右の番号と名前へ（NW.K.termNums）
    s += termNums(termAt(20, 10, 11), dgL, [[[[1, 31, 46]], 1, 'k'], [[[2, 3, 18]], 2, 'k'], [[[4, 19, 23]], 3, 'k'], [[[6, 11, 34]], 4, 'k']], { x: 584 });
    s += t(612, 30 + 17, ['status'], { size: 11.5 }) + t(612, 30 + 34, 'flags', { size: 11.5 }) + t(612, 30 + 68, 'TTL（残り秒）', { size: 11.5 }) + t(612, 30 + 102, '答えたサーバ', { size: 11.5 });
    s += table(20, 160, [110, 350, 220], [['status', '意味', '次に見ること'], ['NOERROR', '答えがある（ANSWER 0 件はその種類のレコードがない）', 'ANSWER SECTION の値'], ['NXDOMAIN', 'その名前は存在しない', '名前の綴り、問い合わせ先のサーバ'], ['SERVFAIL', 'サーバ側で解決できなかった', '権威サーバへの到達、DNSSEC'], ['REFUSED', 'サーバが問い合わせを拒否した', 'サーバの許可する送信元']], { size: 11, rh: 40 });
    s += t(20, 160 + 5 * 40 + 20, 'flags の aa は権威サーバの答え（キャッシュからの答えにはない）、ra は再帰的な問い合わせに対応していることを示す', { size: 11.5, fill: C.sub });
    return svg(720, 160 + 5 * 40 + 30, s, 'dig の出力で読む位置と、応答コード');
  })();

  const useDns = (() => {
    let s = '';
    s += dev(80, 60, 'pc', 'PC') + dev(340, 60, 'server', '社内 DNS', { sub: '10.9.0.53' }) + dev(620, 60, 'cloud', 'インターネットの DNS');
    s += wire(104, 60, 322, 60) + wire(358, 60, 576, 60);
    s += t(340, 142, ['corp.example は自分が権威サーバとして答え、', 'それ以外はルートから順に問い合わせてキャッシュする'], { size: 11.5, anchor: 'middle', fill: C.sub, lh: 18 });
    s += term(20, 186, 330, ['C:\\> nslookup fs01.corp.example', 'サーバ:  dns01.corp.example', 'Address:  10.9.0.53', '', '名前:    fs01.corp.example', '!Address:  10.9.20.11'], { size: 11 });
    s += term(370, 186, 330, ['C:\\> nslookup www.example.com', 'サーバ:  dns01.corp.example', 'Address:  10.9.0.53', '!権限のない回答:', '名前:    www.example.com', 'Address:  93.184.215.14'], { size: 11 });
    return svg(720, 186 + termH(6) + 8, s, '社内のゾーンとインターネットの名前を 1 台で引く');
  })();

  lead('svc-dns', 'DNS は、ドメイン名と IP アドレスなどの対応を、ドメインごとに分けた多数のサーバで管理し、問い合わせに答える仕組みです（RFC 1034/1035、UDP・TCP 53）。', [
    '端末は設定された DNS サーバ（キャッシュサーバ）に問い合わせ、キャッシュサーバがルートから順に権威サーバをたどって答えを得ます。', '答えは TTL の間キャッシュされるので、レコードを変えても TTL が切れるまで古い答えが返ります。', '応答コード（NOERROR・NXDOMAIN・SERVFAIL）で、名前がないのか、サーバが解決できないのかを分けます。', 'IP で通信できて名前で通信できないときは、DNS を確かめます。']);
  NW.addLearnIntro({ 'svc-dns': [{ h: 'DNS とは', fig: dnsWhat, memo: 'svc-dns:1', body: {
    need: '接続先を IP アドレスで指定すると、サーバの IP を変えるたびに全端末の設定や手順書を変えることになります。',
    what: 'DNS は、名前（www.example.com）を IP アドレスなどに対応付ける仕組みです。端末は通信の前に DNS サーバに名前を問い合わせ、返った IP アドレスで接続します。',
    result: 'サーバの IP を変えても、DNS のレコードを変えるだけで、利用者は同じ名前で接続できます。DNS に届かないと、IP では通信できても名前では通信できません。',
    check: '<code>nslookup www.example.com</code> で、問い合わせたサーバ（サーバ / Address）と答え（名前 / Address）を見ます。',
  } }] });
  tag('svc-dns', '名前解決の流れ', 'svc-dns:2');
  tag('svc-dns', 'TTL とキャッシュ', 'svc-dns:3');
  after('svc-dns', 'TTL とキャッシュ', { h: '応答コードと dig の読み方', fig: dnsRcode, memo: 'svc-dns:4', body: {
    need: '「名前が引けない」だけでは、名前が登録されていないのか、DNS サーバが権威サーバに届かないのかが分かりません。',
    what: 'DNS の応答には応答コード（RCODE）があり、dig の status に出ます。NXDOMAIN は名前がない、SERVFAIL はサーバ側で解決できなかった、を意味します。',
    result: 'NXDOMAIN なら名前の綴りやゾーンの登録を、SERVFAIL なら DNS サーバから権威サーバへの到達を調べます。',
    check: '<code>dig www.example.com @10.9.0.53</code> の ① status、② flags、③ ANSWER SECTION の TTL と値、④ SERVER を見ます。',
  } });
  after('svc-dns', 'レコードの種類', { h: '使用例: 社内 DNS', fig: useDns, memo: 'svc-dns:5', body: {
    need: '社内の端末は、社内のサーバの名前（corp.example）とインターネットの名前の両方を引きます。',
    what: '社内 DNS 10.9.0.53 は corp.example の権威サーバで、それ以外の名前はキャッシュサーバとしてルートから順に問い合わせます。端末には DHCP で 10.9.0.53 を配ります。',
    result: '社内の名前は権威のある答え、インターネットの名前は「権限のない回答」（キャッシュサーバが得た答え）として返ります。',
    check: '端末で <code>nslookup</code> を実行し、サーバが 10.9.0.53 か、権限のない回答の表示があるかを見ます。',
  } });

  // ================================================================ svc-ntp
  const ntpWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 150, heads: ['① NTP なし: 機器ごとに時計がずれる', '② NTP あり: 全機器が同じ NTP サーバに時刻を合わせる'], tones: ['r', 'g'] });
    let s = P.s;
    const times = [['10:15:02', '10:08:40', '10:15:03'], ['10:15:02', '10:15:02', '10:15:02']];
    P.ys.forEach((y, i) => {
      [['CORE1', 'l3', 110], ['FW1', 'fw', 270], ['ACC3', 'switch', 430]].forEach(([n, k, x], j) => { s += dev(x, y + 76, k, n) + t(x, y + 132, times[i][j], { size: 12, anchor: 'middle', bold: true, mono: true, fill: i ? C.green : (j === 1 ? C.red : C.ink) }); });
      if (i) s += dev(620, y + 76, 'server', 'NTP サーバ') + wire(110, y + 44, 620, y + 44, { c: 'b' }) + [[110, 62], [270, 58], [430, 62], [620, 54]].map(([x, top]) => wire(x, y + 44, x, y + top, { c: 'b' })).join('') + t(530, y + 38, 'UDP 123', { size: 11, anchor: 'middle', fill: C.blue });
      else s += t(520, y + 80, ['FW1 だけ 6 分 22 秒遅れている'], { size: 12, fill: C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '機器の時計と NTP');
  })();

  const ntpTs = (() => {
    let s = '';
    s += t(150, 22, 'R1（クライアント）', { size: 12, bold: true, anchor: 'middle' }) + t(470, 22, 'NTP サーバ', { size: 12, bold: true, anchor: 'middle' });
    s += wire(150, 32, 150, 250, { c: 'k', dash: true }) + wire(470, 32, 470, 250, { c: 'k', dash: true });
    s += arrow(150, 60, 470, 110, { c: 'b' }) + arrow(470, 150, 150, 200, { c: 'g' });
    s += t(140, 64, 'T1 = 10:00:00.000', { size: 11.5, anchor: 'end', mono: true }) + t(480, 114, 'T2 = 10:00:00.105', { size: 11.5, mono: true });
    s += t(480, 154, 'T3 = 10:00:00.106', { size: 11.5, mono: true }) + t(140, 204, 'T4 = 10:00:00.021', { size: 11.5, anchor: 'end', mono: true });
    s += t(20, 280, ['*遅延 δ = (T4 − T1) − (T3 − T2) = 21 − 1 = 20 ms（往復でネットワークにいた時間）', '*ずれ θ = ((T2 − T1) + (T3 − T4)) / 2 = (105 + 85) / 2 = 95 ms', 'R1 の時計はサーバより 95 ms 遅れている。行きと帰りの遅延が同じ（各 10 ms）と仮定して求める'], { size: 12, lh: 22 });
    return svg(720, 350, s, '4 つのタイムスタンプから遅延とずれを求める');
  })();

  const ntpAssoc = (() => {
    let s = term(20, 10, 680, ['R1# show ntp associations', '  address         ref clock        st   when   poll reach  delay  offset   disp', '!*~10.9.0.123      133.243.238.164   2     37     64   377  1.204  -0.312  1.020', ' +~10.9.0.124      133.243.238.243   2     12     64   377  1.511   0.208  1.234', ' -~10.9.0.125      10.9.0.1          4     50     64   177  2.003  14.870  3.100', ' * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured'], { size: 11 });
    s += t(20, 150, ['*先頭の文字: * は同期している相手、+ は候補、- は外れ値として除外したサーバ', '*st: 相手の stratum。自分の stratum は同期先 + 1（ここでは 3）', '*reach: 直近 8 回の応答を 8 進数で表す。377 = 2 進 11111111（8 回すべて応答）、177 = 01111111（8 回前に応答なし）', '*offset: 相手との時刻のずれ（ms）。10.9.0.125 は 14.87 ms ずれていて除外された'], { size: 12, lh: 22 });
    return svg(720, 240, s, 'show ntp associations の読み方');
  })();

  const useNtp = (() => {
    let s = '';
    s += dev(360, 50, 'cloud', '公開 NTP（stratum 1〜2）');
    [[180, '10.9.0.123'], [360, '10.9.0.124'], [540, '10.9.0.125']].forEach(([x, a]) => { s += dev(x, 140, 'server', 'NTP', { sub: a }) + wire(x, 116, 360 + (x - 360) * 0.25, 90) + wire(x, 200, 360 + (x - 360) * 0.1, 243); });
    s += dev(360, 260, 'router', 'R1', { sub: 'stratum 3' });
    s += term(20, 330, 680, ['R1# show ntp status', '!Clock is synchronized, stratum 3, reference is 10.9.0.123', 'nominal freq is 250.0000 Hz, actual freq is 250.0002 Hz, precision is 2**10', 'clock offset is -0.3120 msec, root delay is 3.20 msec'], { size: 11 });
    return svg(720, 330 + termH(4) + 8, s, '社内の NTP サーバ 3 台を全機器が参照する');
  })();

  lead('svc-ntp', 'NTP は、ネットワーク上の時刻サーバと時刻を交換し、往復の遅延を差し引いて、機器の時計をサーバの時刻に合わせるプロトコルです（RFC 5905、UDP 123）。', [
    '全機器の時計をそろえることで、障害時にログの時刻で出来事の順番を追えます。', '基準時計からの段数を stratum で表し、上位のサーバから順に時刻を配ります（16 は未同期）。', '4 つのタイムスタンプから遅延とずれを計算します。行きと帰りの遅延が違うと、その差の半分だけずれが残ります。', '参照するサーバは 3 台以上にし、外れたサーバを除外できるようにします。']);
  NW.addLearnIntro({ 'svc-ntp': [{ h: 'NTP とは', fig: ntpWhat, memo: 'svc-ntp:1', body: {
    need: '機器の時計は少しずつずれます。ずれたままでは、障害時にログを突き合わせても、どの機器で何が先に起きたかが分かりません。',
    what: 'NTP は、機器（クライアント）が NTP サーバに時刻を問い合わせ、往復の遅延を差し引いたずれを求めて、自分の時計を合わせるプロトコルです。',
    result: '全機器が同じ NTP サーバ群に合わせることで、ログの時刻がミリ秒単位でそろいます。',
    check: '<code>show ntp status</code> の Clock is synchronized と stratum、<code>show clock detail</code> の Time source is NTP を見ます。',
  } }] });
  tag('svc-ntp', 'stratum', 'svc-ntp:2');
  after('svc-ntp', 'stratum', { h: '4 つのタイムスタンプ', fig: ntpTs, memo: 'svc-ntp:3', body: {
    need: '時刻をそのまま受け取ると、ネットワークを通る間の遅延の分だけ遅れた時刻に合わせることになります。',
    what: 'クライアントの送信時刻 T1、サーバの受信時刻 T2、サーバの送信時刻 T3、クライアントの受信時刻 T4 の 4 つから、往復の遅延 δ とずれ θ を求めます。',
    result: '遅延を差し引いたずれで時計を合わせます。行きと帰りの遅延が違う経路では、その差の半分がずれとして残ります。',
    check: '<code>show ntp associations</code> の delay（往復の遅延）と offset（ずれ）の列を見ます。',
  } });
  tag('svc-ntp', '時刻のずれで困ること', 'svc-ntp:4');
  append('svc-ntp', '同期の確認', [{ fig: ntpAssoc, memo: 'svc-ntp:5', body: {
    need: '同期していないとき、どのサーバに届いていないのか、どのサーバが除外されたのかを分けて見る必要があります。',
    what: 'show ntp associations は参照しているサーバごとの状態を 1 行で表し、先頭の文字で同期先（*）・候補（+）・除外（-）を示します。',
    result: 'reach が 0 のサーバには届いていません（経路・FW の UDP 123）。offset が大きく外れたサーバは除外され、ほかのサーバに同期します。',
    check: '<code>show ntp associations</code> の先頭の文字、reach、offset を見ます。',
  } }]);
  after('svc-ntp', '同期の確認', { h: '使用例: 社内の NTP サーバ 3 台', fig: useNtp, memo: 'svc-ntp:6', body: {
    need: '社内の全機器の時刻をそろえ、インターネットへの NTP の通信は社内の NTP サーバだけに絞ります。',
    what: '社内の NTP サーバ 3 台が公開 NTP に同期し、全機器はこの 3 台を参照します。タイムゾーンは全機器で JST にそろえます。',
    result: 'R1 は 3 台から時刻を得て stratum 3 で同期します。1 台が外れた時刻を返しても、残りの 2 台に合わせます。',
    check: '<code>show ntp status</code> の Clock is synchronized と reference、<code>show ntp associations</code> の * の行を見ます。',
  }, cfg: [['R1', ['ntp server 10.9.0.123 prefer', 'ntp server 10.9.0.124', 'ntp server 10.9.0.125', 'clock timezone JST 9 0']]] });

  // ================================================================ svc-wlan
  const wlanWhat = (() => {
    let s = '';
    s += dev(90, 70, 'pc', 'ノート PC') + dev(360, 70, 'ap', 'AP1') + dev(620, 70, 'switch', 'ACC1');
    s += wire(114, 66, 330, 66, { c: 'b', dash: true }) + wire(392, 72, 588, 72);
    s += t(222, 52, '電波（802.11、5 GHz ch 36）', { size: 11.5, anchor: 'middle', fill: C.blue }) + t(490, 58, 'ケーブル（イーサネット）', { size: 11.5, anchor: 'middle' });
    s += pkt(40, 140, [['802.11 ヘッダ', 110, 'b'], ['データ', 140, 'w']], { size: 11.5 }) + arrow(296, 155, 404, 155, { c: 'k', label: 'AP1 が載せ替える', size: 11 }) + pkt(410, 140, [['イーサネット ヘッダ', 130, 'b'], ['データ', 140, 'w']], { size: 11.5 });
    s += t(40, 206, 'AP は電波で受けた 802.11 のフレームを、イーサネットのフレームにして有線 LAN へ送る（逆向きも同じ）', { size: 11.5, fill: C.sub });
    return svg(720, 220, s, '端末・AP・有線 LAN');
  })();

  const wlanJoin = (() => {
    const s = seq([['ノート PC', 110], ['AP1', 610]], [
      ['AP1', 'ノート PC', 'Beacon（SSID CORP、WPA3）約 100 ms ごと', 'k'],
      ['ノート PC', 'AP1', 'Probe Request', 'b'],
      ['AP1', 'ノート PC', 'Probe Response', 'b'],
      ['ノート PC', 'AP1', 'Authentication（Open System）', 'b'],
      ['AP1', 'ノート PC', 'Authentication', 'b'],
      ['ノート PC', 'AP1', 'Association Request', 'b'],
      ['AP1', 'ノート PC', 'Association Response', 'b'],
      ['ノート PC', 'ノート PC', '802.1X（EAP）で PMK を得る。PSK ならパスフレーズから作る', 'k'],
      ['AP1', 'ノート PC', 'EAPOL-Key 1/4', 'b'],
      ['ノート PC', 'AP1', 'EAPOL-Key 2/4', 'b'],
      ['AP1', 'ノート PC', 'EAPOL-Key 3/4', 'b'],
      ['ノート PC', 'AP1', 'EAPOL-Key 4/4', 'b'],
      ['ノート PC', 'ノート PC', 'PTK・GTK ができ、データを暗号化して送れる', 'g'],
    ], { gap: 30 });
    return svg(720, 30 + 13 * 30 + 14, s, '無線 LAN の接続の手順（WPA2/WPA3）');
  })();

  const useWlan = (() => {
    let s = zone(20, 10, 680, 200, '3 階フロア');
    [[130, 70, 'AP1', 36], [360, 70, 'AP2', 44], [590, 70, 'AP3', 149], [130, 160, 'AP4', 48], [360, 160, 'AP5', 40], [590, 160, 'AP6', 153]].forEach(([x, y, n, ch]) => { s += dev(x, y - 6, 'ap', '') + t(x, y + 30, n + '  ch ' + ch, { size: 11.5, anchor: 'middle', bold: true }); });
    s += table(20, 226, [120, 300, 100], [['SSID', '認証・暗号化', 'VLAN'], ['CORP', 'WPA3-Enterprise（802.1X）', '10'], ['GUEST', 'WPA2-Personal（パスフレーズ）', '99']]);
    s += term(20, 316, 680, ['C:\\> netsh wlan show interfaces', '    SSID                   : CORP', '!    BSSID                  : 70:1f:53:aa:01:2e', '    無線の種類             : 802.11ax', '!    チャネル               : 44', '    受信速度 (Mbps)        : 1201', '!    シグナル               : 82%'], { size: 11 });
    return svg(720, 316 + termH(7) + 8, s, 'AP 6 台と SSID 2 つのフロア');
  })();

  lead('svc-wlan', '無線 LAN は IEEE 802.11 の電波による LAN で、端末がアクセスポイント（AP）に接続し、AP が有線 LAN へフレームを中継します。', [
    '同じチャネルの端末と AP は電波を交互に使うので、1 台の AP の実効スループットはリンク速度より低く、台数で分け合います。', '2.4 GHz 帯で重ならないチャネルは 1・6・11 の 3 つだけです。5 GHz 帯はチャネルが多く、企業の無線 LAN の中心です。', '端末は AP の電波の強さを見て、自分で別の AP に移ります（ローミング）。', 'WLC で多数の AP の設定・チャネル・出力を集中管理します。']);
  NW.addLearnIntro({ 'svc-wlan': [{ h: '無線 LAN とは', fig: wlanWhat, memo: 'svc-wlan:1', body: {
    need: 'ノート PC やスマートフォンは席や会議室を移動するので、ケーブルでは接続を続けられません。',
    what: '端末は電波（802.11）で AP に接続します。AP は 802.11 のフレームとイーサネットのフレームを載せ替え、有線 LAN のスイッチに中継します。',
    result: '端末は AP の電波が届く範囲で、有線と同じ VLAN・サブネットに接続できます。電波は同じチャネルの全員で分け合います。',
    check: '端末で <code>netsh wlan show interfaces</code> の SSID・BSSID（接続中の AP）・チャネル・シグナルを見ます。',
  } }] });
  tag('svc-wlan', '2.4GHz 帯のチャネル', 'svc-wlan:2');
  tag('svc-wlan', 'AP の配置とチャネル', 'svc-wlan:3');
  after('svc-wlan', 'AP の配置とチャネル', { h: '接続の手順', fig: wlanJoin, memo: 'svc-wlan:4', body: {
    need: '「SSID は見えるのにつながらない」とき、どの段階で止まっているかで原因が変わります。',
    what: '端末は Beacon や Probe で AP を見つけ、認証（Open System）とアソシエーションで AP に参加し、802.1X またはパスフレーズで得た鍵から 4-way ハンドシェイクで暗号化の鍵（PTK・GTK）を作ります。',
    result: '4-way ハンドシェイクが終わると、データを暗号化して送れます。パスフレーズの誤りは 4-way ハンドシェイク、802.1X の失敗はその前の EAP で止まります。',
    check: 'WLC の <code>show wireless client mac-address &lt;MAC&gt; detail</code> の Policy Manager State（RUN で接続完了）、端末のイベントログを見ます。',
  } });
  tag('svc-wlan', 'WLC とローミング', 'svc-wlan:5');
  after('svc-wlan', 'WLC とローミング', { h: '使用例: フロアの AP と SSID', fig: useWlan, memo: 'svc-wlan:7', body: {
    need: 'オフィスの 1 フロアを AP 6 台で覆い、社員用とゲスト用を別の VLAN に分けます。',
    what: '5 GHz 帯のチャネル 36・40・44・48・149・153 を、隣り合う AP が別になるように割り当てます。SSID CORP は 802.1X で VLAN 10、GUEST はパスフレーズで VLAN 99 にします。',
    result: '隣り合う AP が干渉しにくくなり、端末は席を移動すると電波の強い AP に移ります。社員とゲストの通信は VLAN で分かれます。',
    check: '端末の <code>netsh wlan show interfaces</code> の BSSID・チャネル・シグナル、WLC の <code>show ap dot11 5ghz summary</code> で AP ごとのチャネルと出力を見ます。',
  } });

  // ================================================================ svc-qos
  const qosWhat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['① QoS なし: 音声はファイル転送のパケットの後ろで待つ', '② QoS あり: 音声を優先キューに入れ、先に送る'], tones: ['r', 'g'] });
    let s = P.s;
    const pk = (x, y, v) => box(x, y, 60, 26, v ? '音声' : 'ファイル', { c: v ? 'b' : 'w', size: 11, bold: v });
    let y = P.ys[0];
    s += box(150, y + 56, 400, 42, null, { c: 'w' }) + lbl(150, y + 50, 'WAN の出力キュー（100 Mbit/s）');
    [0, 0, 1, 0, 0].forEach((v, i) => { s += pk(160 + i * 76, y + 64, v); });
    s += arrow(556, y + 77, 640, y + 77, { c: 'k' }) + t(660, y + 81, 'WAN', { size: 12, bold: true });
    s += t(40, y + 140, '音声は前のファイル転送のパケットが送り終わるまで待たされる（遅延・ジッタ）', { size: 11.5, fill: C.red });
    y = P.ys[1];
    s += box(150, y + 40, 400, 36, null, { c: 'w' }) + box(150, y + 84, 400, 36, null, { c: 'w' }) + lbl(144, y + 62, '優先キュー', { anchor: 'end' }) + lbl(144, y + 106, '通常キュー', { anchor: 'end' });
    s += pk(484, y + 45, 1) + [0, 1, 2, 3].map(i => pk(256 + i * 76, y + 89, 0)).join('');
    s += arrow(556, y + 58, 640, y + 76, { c: 'b' }) + arrow(556, y + 102, 640, y + 80, { c: 'k' }) + t(660, y + 81, 'WAN', { size: 12, bold: true });
    s += t(40, y + 146, '優先キューに音声があれば先に送る。通常キューは優先キューが空いている間に送る', { size: 11.5, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, '輻輳した出力 IF での送信の順番');
  })();

  const wred = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 190, heads: ['① テールドロップ: キューが一杯になると、届いたパケットを全部破棄', '② WRED: キューが埋まり始めたら、低い優先度から確率で破棄'], tones: ['r', 'g'] });
    let s = P.s;
    let y = P.ys[0];
    s += box(150, y + 60, 400, 40, null, { c: 'w' }) + [0, 1, 2, 3, 4].map(i => box(160 + i * 78, y + 67, 68, 26, 'パケット', { c: 'w', size: 11 })).join('') + lbl(150, y + 54, 'キュー（満杯）');
    s += side(40, y + 80, 150, y + 80, { off: 0, c: 'r', trim: [0, 30], ng: true });
    s += t(40, y + 140, ['多数の TCP のパケットが同時に破棄され、全部の TCP が同時に送信量を下げ、', '回復するとまた同時に増やす（帯域を使い切れない状態を繰り返す）'], { size: 11.5, lh: 18, fill: C.red });
    y = P.ys[1];
    const gx = 120, gy = y + 160, gw = 320, gh = 110;
    s += wire(gx, gy, gx + gw, gy, { c: 'k' }) + wire(gx, gy, gx, gy - gh, { c: 'k' });
    s += wire(gx, gy, gx + gw * 0.4, gy, { c: 'b', w: 2.5 }) + wire(gx + gw * 0.4, gy, gx + gw * 0.9, gy - gh * 0.25, { c: 'b', w: 2.5 }) + wire(gx + gw * 0.9, gy - gh * 0.25, gx + gw * 0.9, gy - gh, { c: 'b', w: 2.5, dash: true }) + wire(gx + gw * 0.9, gy - gh, gx + gw, gy - gh, { c: 'b', w: 2.5 });
    s += lbl(gx + gw / 2, gy + 16, 'キューの平均の長さ', { anchor: 'middle' }) + lbl(gx - 6, gy - gh + 4, '100%', { anchor: 'end' }) + lbl(gx - 6, gy - gh * 0.25 + 4, '10%', { anchor: 'end' }) + lbl(gx - 6, gy + 4, '0', { anchor: 'end' });
    s += lbl(gx + gw * 0.4, gy - 8, '最小しきい値', { anchor: 'middle' }) + lbl(gx + gw * 0.9 - 6, gy - gh * 0.25 - 10, '最大しきい値', { anchor: 'end' }) + lbl(gx - 50, gy - gh / 2, '破棄の確率', { anchor: 'middle' });
    s += t(470, y + 70, ['最小しきい値までは破棄しない。', '最大しきい値までは確率を上げて', '少しずつ破棄し、その TCP だけ', '送信量を下げさせる。', 'DSCP ごとにしきい値を変え、', '優先度の低い方から破棄する'], { size: 11.5, lh: 19, fill: C.green });
    return svg(720, P.ys[1] + P.h + 8, s, 'キューが一杯になるときの破棄');
  })();

  const shape = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 170, heads: ['① シェーピングなし: R1 は 1 Gbit/s で送り、キャリアの装置で破棄される', '② shape average 100 Mbit/s: R1 の中にキューができ、QoS が効く'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(110, y + 80, 'router', 'R1', { sub: 'Gi0/1 1 Gbit/s' }) + dev(390, y + 80, 'switch', 'キャリアの装置', { sub: '契約 100 Mbit/s' }) + dev(630, y + 80, 'cloud', 'WAN');
      s += wire(140, y + 80, 358, y + 80) + wire(422, y + 80, 592, y + 80);
      s += t(250, y + 70, i ? '100 Mbit/s 以下に抑えて送る' : '最大 1 Gbit/s で送る', { size: 11.5, anchor: 'middle', fill: i ? C.green : C.ink });
      if (i) s += box(50, y + 136, 120, 26, 'キュー（優先度順）', { c: 'b', size: 11, bold: true });
      else s += ng(456, y + 66) + t(480, y + 140, '超えた分は優先度を見ずに破棄', { size: 11.5, fill: C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '回線の契約より速い IF から出すとき');
  })();

  const useQos = (() => {
    let s = term(20, 10, 680, ['R1# show policy-map interface GigabitEthernet0/1 output', '  Service-policy output: WAN-OUT', '    Class-map: VOICE (match-any)', '!      182340 packets, 39385440 bytes', '      Priority: 20% (20000 kbps), burst bytes 500000, b/w exceed drops: 0', '    Class-map: BIZ (match-any)', '      912033 packets, 1043512320 bytes', '      Queueing', '!      (queue depth/total drops/no-buffer drops) 0/152/0', '      bandwidth 40% (40000 kbps)', '    Class-map: class-default (match-any)', '!      (queue depth/total drops/no-buffer drops) 12/8841/0'], { size: 11 });
    s += t(20, 10 + termH(12) + 22, ['*packets: そのクラスに分類されたパケットの数。0 のままなら分類（DSCP の値）を確かめる', '*b/w exceed drops: 優先キューの上限（20%）を超えて破棄した数', '*total drops: そのクラスのキューで破棄した数。class-default の破棄が多いのは設計どおり'], { size: 12, lh: 21 });
    return svg(720, 10 + termH(12) + 90, s, 'クラスごとの分類と破棄の数');
  })();

  lead('svc-qos', 'QoS は、パケットをクラスに分け、輻輳した（送れる量を超えた通信が集まった）リンクの出力でクラスごとに送信の順番・帯域・破棄の優先度を変える仕組みです（DiffServ、RFC 2474/2475）。', [
    '入口で DSCP の値を付け（マーキング）、経路上の機器はその値でクラスを決めます。', '出力 IF が混んだときだけ効きます。帯域そのものは増えません。', '音声は優先キュー（LLQ）で先に送り、業務アプリは帯域の比率（CBWFQ）で保証します。', '回線の契約より速い IF では、シェーピングで出力を契約速度に抑えてから QoS を効かせます。']);
  NW.addLearnIntro({ 'svc-qos': [{ h: 'QoS とは', fig: qosWhat, memo: 'svc-qos:1', body: {
    need: '大きなファイル転送で WAN のキューが埋まると、音声のパケットがキューで待たされ、遅延・ジッタ・破棄で通話が途切れます。',
    what: 'QoS は、出力 IF のキューをクラスごとに分け、どのキューから先に送るか、どれだけの帯域を割り当てるかを決めます。',
    result: '輻輳していても音声は先に送られ、遅延が小さく保たれます。輻輳していないときは全部すぐ送られるので、差は出ません。',
    check: '<code>show policy-map interface Gi0/1 output</code> でクラスごとのパケット数と破棄の数を見ます。',
  } }] });
  tag('svc-qos', '分類とマーキング', 'svc-qos:2');
  tag('svc-qos', 'キューイング', 'svc-qos:3');
  append('svc-qos', 'キューイング', [{ fig: wred, memo: 'svc-qos:4', body: {
    need: 'キューが一杯になると、届いたパケットは破棄されます。どのパケットをいつ破棄するかで、TCP の通信全体の効率が変わります。',
    what: 'テールドロップはキューが一杯のときに届いたパケットをすべて破棄します。WRED はキューの平均の長さが最小しきい値を超えると、確率を上げながら少しずつ破棄します。',
    result: 'WRED では一部の TCP だけが送信量を下げるので、全 TCP が同時に増減する状態を避けられます。DSCP ごとにしきい値を変え、優先度の低いクラスから破棄します。',
    check: '<code>show policy-map interface</code> の total drops と、WRED を設定したクラスの random drop / tail drop の数を見ます。',
  } }]);
  append('svc-qos', 'QoS が効く場所', [{ fig: shape, memo: 'svc-qos:5', body: {
    need: 'IF が 1 Gbit/s で回線の契約が 100 Mbit/s のとき、R1 の出力キューは混まず、R1 の QoS は効きません。',
    what: 'シェーピングは、R1 の出力を契約速度（shape average 100 Mbit/s）に抑え、超える分を R1 のキューで待たせます。その中で優先キューなどの QoS を効かせます（階層型のポリシー）。',
    result: '輻輳が R1 の中で起きるので、音声を先に送れます。シェーピングしないと輻輳はキャリアの装置で起き、優先度を見ずに破棄されます。',
    check: '<code>show policy-map interface Gi0/1 output</code> の shape の行（target shape rate）と、子ポリシーのクラスごとの破棄の数を見ます。',
  } }]);
  after('svc-qos', 'QoS が効く場所', { h: '使用例: 拠点の WAN の QoS', fig: useQos, memo: 'svc-qos:6', body: {
    need: '拠点ルータ R1 の WAN 回線（100 Mbit/s）で、IP 電話（DSCP EF）と業務アプリ（AF31）を、ファイル転送などより先に送ります。',
    what: 'VOICE は優先キューに 20% まで、BIZ は 40% を保証し、残りは class-default で公平に分けるポリシーを、WAN の IF の出力に付けます。',
    result: 'WAN が混んでも音声は先に送られ、業務アプリは 40 Mbit/s を保証されます。破棄は主に class-default で起きます。',
    check: '<code>show policy-map interface Gi0/1 output</code> のクラスごとの packets、b/w exceed drops、total drops を見ます。',
  }, cfg: [['R1（要点）', ['class-map match-any VOICE', ' match dscp ef', 'class-map match-any BIZ', ' match dscp af31', 'policy-map WAN-OUT', ' class VOICE', '  priority percent 20', ' class BIZ', '  bandwidth percent 40', ' class class-default', '  fair-queue', 'interface GigabitEthernet0/1', ' service-policy output WAN-OUT']]] });

  // ================================================================ svc-lb
  const lbWhat = (() => {
    let s = '';
    s += dev(80, 110, 'cloud', '利用者') + dev(330, 110, 'lb', 'LB1', { sub: 'VIP 203.0.113.80:443' });
    [[600, 40, '10.2.0.11'], [600, 110, '10.2.0.12'], [600, 180, '10.2.0.13']].forEach(([x, y, a], i) => { s += dev(x, y, 'server', '', {}) + t(x + 26, y + 4, a, { size: 11.5 }) + wire(362, 110 + (i - 1) * 8, 580, y); });
    s += wire(118, 110, 298, 110) + side(118, 110, 298, 110, { off: -14, c: 'b', trim: [6, 6] });
    s += table(20, 240, [200, 200, 200], [['クライアント', '宛先（VIP）', '振り分け先'], ['198.51.100.7:50122', '203.0.113.80:443', '10.2.0.11:443'], ['198.51.100.8:61001', '203.0.113.80:443', '10.2.0.12:443'], ['198.51.100.9:52344', '203.0.113.80:443', '10.2.0.13:443']]);
    return svg(720, 240 + 4 * 26 + 8, s, 'VIP への接続を 3 台のサーバに振り分ける（LB1 の接続表）');
  })();

  const snat = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 240, heads: ['① SNAT なし（Web1 の GW は R1）: 戻りが LB1 を通らない', '② SNAT あり: 送信元を LB1 の 10.2.0.5 に変え、戻りが LB1 を通る'], tones: ['r', 'g'] });
    let s = P.s;
    P.ys.forEach((y, i) => {
      s += dev(80, y + 76, 'pc', 'PC', { sub: '198.51.100.7' }) + dev(330, y + 76, 'lb', 'LB1', { sub: 'VIP 203.0.113.80' }) + dev(590, y + 76, 'server', 'Web1', { sub: '10.2.0.11' }) + dev(330, y + 176, 'router', 'R1');
      s += wire(104, y + 76, 298, y + 76) + wire(362, y + 76, 570, y + 76) + wire(570, y + 92, 360, y + 170) + wire(300, y + 170, 104, y + 90);
      s += side(104, y + 76, 298, y + 76, { off: -14, c: 'b', trim: [6, 6] }) + side(362, y + 76, 570, y + 76, { off: -14, c: 'b', trim: [6, 6] });
      s += t(466, y + 50, i ? '送信元 10.2.0.5、宛先 10.2.0.11' : '送信元 198.51.100.7、宛先 10.2.0.11', { size: 11, anchor: 'middle', fill: C.blue });
      if (i) s += side(570, y + 76, 362, y + 76, { off: -14, c: 'g', trim: [6, 6] }) + side(298, y + 76, 104, y + 76, { off: -14, c: 'g', trim: [6, 6] }) + t(40, y + 228, '戻りは LB1 を通り、LB1 が送信元を VIP に戻して PC に返す', { size: 11.5, fill: C.green });
      else s += side(570, y + 92, 360, y + 170, { off: 14, c: 'r', trim: [6, 6] }) + side(300, y + 170, 104, y + 90, { off: 14, c: 'r', trim: [6, 30], ng: true }) + t(470, y + 172, '戻り: 送信元 10.2.0.11', { size: 11, fill: C.red }) + t(40, y + 228, 'PC は VIP に送ったのに 10.2.0.11 から返ってきたので受け付けず、接続が成立しない', { size: 11.5, fill: C.red });
    });
    return svg(720, P.ys[1] + P.h + 8, s, '戻りのパケットが LB を通るか');
  })();

  const l4l7 = (() => {
    const P = panels(2, { dir: 'v', arrow: false, h: 200, heads: ['① L4: TCP の接続はそのまま、宛先だけ書き換えてサーバに渡す', '② L7: LB で TCP と TLS を終端し、HTTP の中身で振り分け先を選ぶ'] });
    let s = P.s;
    let y = P.ys[0];
    s += dev(80, y + 90, 'pc', 'PC') + dev(330, y + 90, 'lb', 'LB1') + dev(590, y + 90, 'server', 'Web1');
    s += wire(104, y + 90, 298, y + 90) + wire(362, y + 90, 570, y + 90) + arrow(104, y + 66, 570, y + 66, { c: 'b' }) + t(337, y + 56, 'TCP の接続は 1 本（PC と Web1 の間）', { size: 11.5, anchor: 'middle', fill: C.blue });
    s += t(40, y + 170, 'LB1 は接続の最初のパケットで振り分け先を決め、以後は同じ接続のパケットを同じサーバに送る。HTTP の中身は見ない', { size: 11.5 });
    y = P.ys[1];
    s += dev(80, y + 90, 'pc', 'PC') + dev(330, y + 90, 'lb', 'LB1') + dev(590, y + 50, 'server', 'API サーバ') + dev(590, y + 140, 'server', '画像サーバ');
    s += wire(104, y + 90, 298, y + 90) + wire(362, y + 84, 570, y + 54) + wire(362, y + 96, 570, y + 136);
    s += side(104, y + 90, 298, y + 90, { off: -14, c: 'b', trim: [6, 6] }) + t(200, y + 64, 'TCP・TLS ①', { size: 11, anchor: 'middle', fill: C.blue }) + t(200, y + 118, 'GET /api/cart', { size: 11, anchor: 'middle' });
    s += side(362, y + 84, 570, y + 54, { off: -14, c: 'b', trim: [6, 6] }) + t(440, y + 46, '別の TCP ②', { size: 11, anchor: 'middle', fill: C.blue }) + t(440, y + 140, '/img/* はこちら', { size: 11, anchor: 'middle', fill: C.sub });
    s += t(40, y + 188, 'LB1 は URL の /api で API サーバを選ぶ。証明書は LB1 に置く', { size: 11.5 });
    return svg(720, P.ys[1] + P.h + 8, s, 'L4 と L7 の振り分け');
  })();

  const persist = svg(720, 30 + 6 * 38 + 14, seq([['PC', 100], ['LB1', 360], ['Web2', 620]], [
    ['PC', 'LB1', 'GET /cart（Cookie なし）', 'b'],
    ['LB1', 'Web2', '最少接続数で Web2 を選んで送る', 'b'],
    ['Web2', 'LB1', '200 OK', 'b'],
    ['LB1', 'PC', '200 OK + Set-Cookie: LBSRV=web2', 'g', { bold: true }],
    ['PC', 'LB1', 'GET /cart/add（Cookie: LBSRV=web2）', 'b'],
    ['LB1', 'Web2', 'Cookie の値で Web2 に送る', 'g', { bold: true }],
  ], { gap: 38 }), 'Cookie で同じサーバに送り続ける');

  const useLb = (() => {
    let s = '';
    s += dev(80, 70, 'cloud', '利用者') + dev(330, 70, 'lb', 'LB1', { sub: 'VIP 203.0.113.80:443' }) + wire(118, 70, 298, 70);
    [[560, 20, '10.2.0.11', 0], [560, 80, '10.2.0.12', 1], [560, 140, '10.2.0.13', 0]].forEach(([x, y, a, down]) => { s += dev(x, y + 10, 'server', '') + t(x + 26, y + 14, a + (down ? '（offline）' : ''), { size: 11.5, fill: down ? C.red : C.ink }) + wire(362, 70, 540, y + 10, down ? { c: 'r', dash: true } : {}); });
    s += term(20, 200, 680, ['root@lb1# tmsh show ltm pool WEB-POOL members', 'Ltm::Pool Member: 10.2.0.11:443', '  Availability : available', '  Current Connections : 412', 'Ltm::Pool Member: 10.2.0.12:443', '!  Availability : offline', '!  Reason       : Pool member has been marked down by a monitor', 'Ltm::Pool Member: 10.2.0.13:443', '  Availability : available', '  Current Connections : 398'], { size: 11 });
    return svg(720, 200 + termH(10) + 8, s, 'Web サーバ 3 台のプールと、メンバの状態');
  })();

  lead('svc-lb', 'ロードバランサ（LB）は、仮想 IP（VIP）で受けた接続を複数のサーバに振り分け、ヘルスチェックで応答しないサーバを振り分け先から外す機器です。', [
    '利用者は VIP に接続するだけで、どのサーバにつながるかは LB が決めます。', 'ヘルスチェックで止まったサーバを外すので、サーバ 1 台の停止でサービスが止まりません。', 'サーバからの戻りが LB を通るように、SNAT か、サーバの GW を LB にします。', 'L4 は接続単位、L7 は HTTP の中身（URL・Cookie）で振り分けます。']);
  NW.addLearnIntro({ 'svc-lb': [{ h: 'ロードバランサとは', fig: lbWhat, memo: 'svc-lb:1', body: {
    need: 'サーバ 1 台では処理できない量の接続が来ると、応答が遅くなるか止まります。サーバを増やしても、利用者が接続先を選ぶわけにはいきません。',
    what: 'LB は VIP（203.0.113.80:443）で接続を受け、接続ごとにプールのサーバを選んで、宛先を VIP からそのサーバのアドレスに書き換えて送ります。どの接続をどのサーバに送ったかは接続表に記録します。',
    result: '接続は 3 台に分散され、同じ接続のパケットは同じサーバに届きます。サーバを足すときは、プールにメンバを追加するだけです。',
    check: 'LB でプールのメンバごとの状態と Current Connections（接続数）を見ます（F5 なら <code>tmsh show ltm pool WEB-POOL members</code>）。',
  } }] });
  tag('svc-lb', 'VIP とヘルスチェック', 'svc-lb:2');
  append('svc-lb', 'SNAT', [{ fig: snat, memo: 'svc-lb:3', body: {
    need: 'LB を置いたのに、利用者からの接続が成立しないことがあります。',
    what: 'LB は宛先を VIP からサーバのアドレスに書き換えます。サーバの戻りが LB を通らないと、送信元がサーバのアドレスのまま利用者に届き、利用者は VIP からの応答と認識しません。SNAT は送信元を LB のアドレスに変え、戻りを LB に向けます。',
    result: 'SNAT を使うか、サーバのデフォルトゲートウェイを LB にすると、戻りが LB を通り、送信元が VIP に戻されて接続が成立します。SNAT ではサーバのログの送信元が LB になるので、X-Forwarded-For で本当の送信元を渡します。',
    check: 'サーバで接続元のアドレス（SNAT のアドレスか）を見ます。LB の接続表で、サーバ側の接続の送信元を見ます。',
  } }]);
  after('svc-lb', 'SNAT', { h: 'L4 と L7', fig: l4l7, memo: 'svc-lb:4', body: {
    need: 'URL ごとに別のサーバ群に振り分けたい、TLS の証明書を LB にまとめたい、という要件は L4 の LB ではできません。',
    what: 'L4 の LB は TCP の接続をそのまま、宛先を書き換えてサーバに渡します。L7 の LB は利用者との TCP と TLS を自分で終端し、HTTP の要求を読んでから、サーバとの別の TCP で送ります。',
    result: 'L7 では URL・ヘッダ・Cookie で振り分け先を選べ、証明書を LB に置けます。その代わり LB の処理が増え、TLS を終端する分の性能が要ります。',
    check: 'L7 では LB の HTTP の統計（要求数・応答コード）を、L4 では接続数を見ます。サーバ側で TLS を受けているかどうかでも分かります。',
  } });
  append('svc-lb', 'セッション維持', [{ fig: persist, memo: 'svc-lb:5', body: {
    need: 'ショッピングカートのようにサーバにセッションの情報を持つアプリでは、要求ごとに別のサーバに振り分けると、カートの中身が消えます。',
    what: 'Cookie によるセッション維持では、LB が最初の応答に振り分け先を示す Cookie を付け、以後の要求ではその Cookie の値で同じサーバに送ります。',
    result: '同じ利用者の要求は同じサーバに届きます。送信元 IP で維持する方式は、NAT の後ろの多数の利用者が 1 台に偏ります。',
    check: '<code>curl -sI</code> で VIP に要求を送り、応答の Set-Cookie の行に LB の Cookie の名前と値が入っているかを見ます（この節の最後の図）。',
  } }]);
  after('svc-lb', 'セッション維持', { h: '使用例: Web サーバ 3 台のプール', fig: useLb, memo: 'svc-lb:6', body: {
    need: '公開 Web サイトを Web サーバ 3 台で処理し、1 台が止まってもサイトを止めないようにします。',
    what: 'LB1 に VIP 203.0.113.80:443 とプール（10.2.0.11〜13:443）を作り、HTTPS の /health に 5 秒ごとに GET して 200 を返すかを見るヘルスチェックを付けます。振り分けはラウンドロビン、SNAT は 10.2.0.5 です。',
    result: '10.2.0.12 が止まると、ヘルスチェックの失敗が決めた時間（例: 16 秒）続いた時点で offline になり、残り 2 台に振り分けられます。',
    check: '<code>tmsh show ltm pool WEB-POOL members</code> の Availability と Reason、Current Connections を見ます。',
  } });
})();
