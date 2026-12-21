// 教材の「詳しく」欄: サービス（DHCP・DNS・NTP・無線・QoS・ロードバランサ）
(function () {
  const { svg, t, box, arrow, wire, note, dev, pkt, seq, table, term, steps, ok, ng, panels, side, bar, C } = NW.K;

  // ---------------------------------------------------------------- svc-dhcp
  const lease = svg(720, 206, t(20, 16, 'リース期間 8 日のとき', { size: 12, bold: true }) + bar(20, 30, 680, 34, [[0.5, 'g', '使用中'], [0.375, 'a', 'T1 から: 同じサーバへ更新を要求'], [0.125, 'r', 'T2 から']]) +
    [[0, '0'], [0.5, '4 日（T1 = 50%）'], [0.875, '7 日（T2 = 87.5%）'], [1, '8 日']].map(([f, l]) => `<line x1="${20 + 680 * f}" y1="64" x2="${20 + 680 * f}" y2="72" stroke="${C.sub}"/>` + t(20 + 680 * f, 86, l, { size: 11, fill: C.sub, anchor: f === 0 ? 'start' : f === 1 ? 'end' : 'middle' })).join('') +
    note(20, 102, 680, ['T1 で、リースを払い出したサーバへユニキャストで DHCPREQUEST を送ります。', '応答が無いまま T2 になると、ブロードキャストで DHCPREQUEST を送ります（どのサーバでも可）。', '!リース期限までに更新できないと、PC はアドレスを解放します。', 'DHCP サーバの停止が長引くと、リース期限を迎えた PC から順に通信できなくなります。']), 'リースの更新（T1・T2）');

  const relay = svg(720, 270, table(20, 6, [140, 200, 340], [
    ['項目', 'PC → SVI（受け取った形）', 'SVI → DHCP サーバ（リレー後）'],
    ['宛先 IP', '255.255.255.255', 'DHCP サーバ 10.0.0.5（ユニキャスト）'],
    ['送信元 IP', '0.0.0.0', 'SVI の IP 10.1.20.1'],
    ['giaddr', '0.0.0.0', '10.1.20.1（サーバはこれでスコープを選ぶ）'],
    ['宛先 MAC', 'ffff.ffff.ffff', '次の機器の MAC'],
  ], { rh: 32, size: 12, boldCol: 0, mono: [1], hl: (i) => i === 3 ? 'b' : null }) + note(20, 178, 680, ['サーバは giaddr と同じネットワークのスコープからアドレスを貸し、giaddr 宛てに応答を返します。', '!サーバから SVI の IP（10.1.20.1）への経路が無いと、Offer が戻ってきません。', 'ip helper-address は、DHCP 以外の UDP（TFTP・DNS など 8 種類）も既定で転送します。']), 'リレーで書き換わるもの');

  // ---------------------------------------------------------------- svc-dns
  const ttlplan = svg(720, 250, steps([
    [1, '2 日前: TTL を 86400 秒（1 日）から 300 秒に下げる', '古い TTL のキャッシュが全部消えるまで、最低 1 日待つ', 'b'],
    [2, '当日: レコードを新しい IP に変える', '300 秒（5 分）以内に、すべてのクライアントが新しい IP を解決するようになる', 'a'],
    [3, '問題が無ければ: TTL を元の値に戻す', '切り戻すときも 5 分で戻せるので、確認が済むまで短いままにする', 'g'],
  ], { gap: 56 }) + note(20, 182, 680, ['!当日に TTL を下げても、それまでに配った「1 日」のキャッシュは消えません。下げるのは古い TTL の分だけ前です。', 'ブラウザや OS、アプリが独自にキャッシュを持つこともあります。重要な移行では、古い IP 側のログも確認します。']), 'TTL を下げる順番');

  // ---------------------------------------------------------------- svc-ntp
  const ntpas = svg(720, 330, term(20, 6, 680, [
    '#SW1# show ntp associations',
    '  address        ref clock        st  when  poll reach  delay  offset   disp',
    '!*~10.0.0.1       133.243.238.164   2    45    64   377  0.812  -0.214  0.950',
    ' +~10.0.0.2       133.243.238.243   2    12    64   377  0.901   0.105  1.020',
    '  ~10.0.0.3       .INIT.           16     -    64     0  0.000   0.000  15937.',
    ' * sys.peer, # selected, + candidate, - outlyer, x falseticker, ~ configured',
  ], { size: 11 }) + table(20, 130, [130, 550], [
    ['見るところ', '意味'],
    ['**', '今、時刻を合わせている相手'],
    ['+', '候補。* が使えなくなったらこちらに切り替わる'],
    ['st（stratum）', '元の時計からの段数。16 は「同期していない」'],
    ['reach 377', '8 進数。直近 8 回の問い合わせに全部応答があった'],
    ['reach 0', '!応答が無い。UDP 123 が止まっていないか、相手が動いているかを見る'],
  ], { rh: 30, size: 12, boldCol: 0, mono: [0] }), 'NTP の状態の読み方');

  // ---------------------------------------------------------------- svc-wlan
  const ch5 = svg(720, 300, table(20, 6, [150, 260, 270], [
    ['チャネル幅', '重ならないチャネル数（W52〜W56）', '向いている場所'],
    ['20 MHz', '19', 'AP が多い・人が多い場所'],
    ['40 MHz', '9', '一般的なオフィス'],
    ['80 MHz', '4', '!AP が少ない場所だけ（隣と重なりやすい）'],
  ], { rh: 34, size: 12, boldCol: 0 }) + table(20, 156, [150, 200, 330], [
    ['帯', 'チャネル', '注意'],
    ['W52', '36・40・44・48', '屋内のみ。レーダー検知（DFS）なし'],
    ['W53 / W56', '52〜64 / 100〜140', ['DFS あり。レーダーを検知すると', 'チャネルを変え、その間は通信が止まる']],
  ], { rh: 40, size: 12, boldCol: 0 }), '5GHz のチャネルの数と幅');

  // ---------------------------------------------------------------- svc-qos
  const dscp = svg(720, 320, table(20, 6, [170, 90, 200, 220], [
    ['DSCP の名前', '値', 'よく使う通信', 'キュー'],
    ['EF', '46', '音声', '優先キュー（量に上限）'],
    ['AF41', '34', 'ビデオ会議', '帯域を保証するキュー'],
    ['CS5', '40', '呼制御（SIP など）', '帯域を保証するキュー'],
    ['AF21', '18', '業務アプリ', '帯域を保証するキュー'],
    ['0（BE）', '0', 'その他すべて', '残りの帯域'],
    ['CS1', '8', 'バックアップ・更新', '空いているときだけ'],
  ], { rh: 32, size: 12, boldCol: 0 }) + note(20, 238, 680, ['値と通信の対応は RFC 4594 の Figure 3 による。キューの割り当ては設定の例です。', '優先キューは常に先に出ますが、上限を超えた分は廃棄します（ほかのキューが送信できなくなるのを防ぐため）。', '!音声以外を EF にすると、優先キューの上限を超え、音声のパケットまで廃棄されます。']), 'よく使う DSCP の値');

  // トンネルがあるときの QoS の付け所（出典: Cisco 10106・QoS for VPNs・V3PN SRND）
  const tunQos = NW.K.cmpFig('トンネルがあるとき、QoS のポリシーをどこに付けるか（Cisco IOS）', [190, 220, 270], [
    ['ポリシーを付ける IF', '分類に使えるヘッダ', '使う場面'],
    ['トンネル IF（GRE など）', 'カプセル化する前の元のヘッダ', 'トンネル（拠点）ごとに帯域を分けるとき。キューイングは親ポリシーのシェーピングの下に入れる'],
    ['物理 IF（qos pre-classify なし）', 'カプセル化した後の外側のヘッダ', '物理 IF を通る全トンネルの合計をシェーピング・ポリシングするとき'],
    ['物理 IF（トンネル IF に qos pre-classify）', '元のヘッダ', '物理 IF でまとめてかけつつ、元の宛先・ポートでクラスを分けたいとき'],
  ], ['外側のヘッダには元のパケットの IP precedence がコピーされるので、DSCP で分類するだけなら qos pre-classify は要りません。', 'トンネル IF にシェーピングなしでキューイングのポリシーを付けると、ルータはエラーを出します。']);

  const ipsecQos = (() => {
    let s = '';
    s += t(20, 22, 'crypto map の IPsec（ESP トンネルモード）で、物理 IF から出るパケット', { size: 12, bold: true });
    s += pkt(20, 36, [['新しい IP', 120, 'b', 'ToS をコピー'], ['ESP', 60, 'k'], ['元の IP', 120, 'k', '暗号化'], ['TCP / UDP', 120, 'k', '暗号化'], ['データ', 130, 'k', '暗号化'], ['ESP 末尾・認証', 130, 'k']]);
    s += note(20, 104, 680, ['物理 IF のポリシーから見えるのは、新しい IP ヘッダと ESP だけです。', '元のパケットの ToS は新しい IP ヘッダにコピーされるので、DSCP での分類はそのまま効きます。', '元の宛先・ポートで分類するときは、crypto map に qos pre-classify を入れます。', 'GRE over IPsec では、トンネル IF と crypto map の両方に qos pre-classify を入れます。']);
    return svg(720, 196, s, 'トンネル IF がない IPsec の QoS');
  })();

  // ポリシングとシェーピング
  const shape = (() => {
    const P = panels(2, { y: 4, h: 250, heads: ['① ポリシング: 超えた分を廃棄', '② シェーピング: 超えた分をキューで遅らせる'], tones: ['r', 'g'] });
    let s = P.s;
    const inp = [30, 80, 90, 20, 10, 85, 30, 10, 0, 0];
    const rate = 50, H = v => v * 1.6;
    P.xs.forEach((x, i) => {
      const y0 = P.ys[i] + 210, bw = 26, gap = 4, X = k => x + 22 + k * (bw + gap);
      let q = 0;
      inp.forEach((v, k) => {
        if (i === 0) {
          const pass = Math.min(v, rate);
          s += `<rect x="${X(k)}" y="${y0 - H(pass)}" width="${bw}" height="${H(pass)}" fill="${C.greenL}" stroke="${C.green}"/>`;
          if (v > rate) s += `<rect x="${X(k)}" y="${y0 - H(v)}" width="${bw}" height="${H(v - rate)}" fill="${C.redL}" stroke="${C.red}" stroke-dasharray="3 2"/>`;
        } else {
          const out = Math.min(rate, v + q); q = q + v - out;
          if (out > 0) s += `<rect x="${X(k)}" y="${y0 - H(out)}" width="${bw}" height="${H(out)}" fill="${C.greenL}" stroke="${C.green}"/>`;
        }
      });
      s += `<line x1="${x + 16}" y1="${y0}" x2="${x + 316}" y2="${y0}" stroke="${C.sub}"/>` + `<line x1="${x + 16}" y1="${y0 - H(rate)}" x2="${x + 316}" y2="${y0 - H(rate)}" stroke="${C.purple}" stroke-width="2" stroke-dasharray="5 3"/>`;
      s += t(x + 316, y0 - H(rate) - 6, '契約の帯域', { size: 11, fill: C.purple, bold: true, anchor: 'end' }) + t(x + 166, y0 + 16, '時間 →', { size: 11, fill: C.sub, anchor: 'middle' });
      if (i === 0) s += t(x + 166, P.ys[i] + 46, '赤の点線 = 廃棄された分（TCP は再送で遅くなる）', { size: 11, fill: C.red, anchor: 'middle' });
      else s += t(x + 166, P.ys[i] + 46, '超えた分は後ろにずれて送られる（遅延が増える）', { size: 11, fill: C.green, anchor: 'middle' });
    });
    s += note(20, 274, 680, ['ポリシングは入力と出力のどちらにも付けられます（機種による）。シェーピングは出力のキューで', '待たせる仕組みなので、出力にだけ付けます（Cisco「Comparing Traffic Policing and Traffic Shaping」）。']);
    return svg(720, 332, s, 'ポリシングとシェーピング');
  })();

  // ---------------------------------------------------------------- svc-lb
  const persist = svg(720, 280, table(20, 6, [170, 260, 250], [
    ['方式', '振り分けのキー', '注意'],
    ['送信元 IP', '利用者の IP アドレス', ['NAT 配下の多数の利用者が同じ', 'IP になり、1 台に偏る']],
    ['Cookie', 'LB が HTTP の応答に付ける Cookie', ['HTTPS では LB で復号する', '（SSL 終端）必要がある']],
    ['SSL セッション ID', 'TLS のセッション ID', ['ブラウザが張り直すと変わる。', '今はあまり使わない']],
  ], { rh: 44, size: 12, boldCol: 0 }) + note(20, 196, 680, ['セッション維持が必要なのは、ログイン状態などをサーバごとに持っているアプリです。', 'アプリ側で状態を共有（DB や共有キャッシュ）できれば、セッション維持なしで均等に振り分けられます。']), 'セッション維持の方式');

  NW.addLearnDeep({
    'svc-dhcp': {
      'DORA': [{ h: 'リースの更新（T1・T2）', fig: lease, body: `<p>DHCP のアドレスは「貸し出し」なので、期限（リース期間）の前に更新が必要です。DHCP サーバを止める作業では、リース期間と停止時間を比べて影響を見積もります。</p>` }],
      'DHCP リレー': [{ h: 'リレーで書き換わるもの', fig: relay, body: `<p>SVI はブロードキャストの Discover を受けると、送信元を自分の IP、giaddr を自分の IP にして、DHCP サーバへユニキャストで送ります。</p>`, cfg: [['ip helper-address が DHCP 以外を転送しないようにする', ['no ip forward-protocol udp tftp', 'no ip forward-protocol udp domain', 'no ip forward-protocol udp time', 'no ip forward-protocol udp netbios-ns', 'no ip forward-protocol udp netbios-dgm', 'no ip forward-protocol udp tacacs']]] }],
    },
    'svc-dns': {
      'TTL とキャッシュ': [{ h: 'TTL を下げる順番', fig: ttlplan, body: `<p>DNS の切り替えは、レコードを変える日ではなく「TTL を下げる日」から始まります。移行の計画書には、TTL を下げる日と戻す日も書きます。</p>` }],
    },
    'svc-ntp': {
      '同期の確認': [{ h: 'NTP の状態の読み方', fig: ntpas, body: `<p><code>show ntp status</code> で同期しているか、<code>show ntp associations</code> でどの相手と合わせているかを確かめます。</p>` }],
    },
    'svc-wlan': {
      'AP の配置とチャネル': [{ h: '5GHz のチャネルの数と幅', fig: ch5, body: `<p>チャネル幅を広げると 1 台あたりの速度は上がりますが、重ならないチャネルの数が減ります。AP が多いオフィスでは 20〜40 MHz に抑える方が、全体では速くなることが多いです。</p>` }],
    },
    'svc-qos': {
      'キューイング': [{ h: 'よく使う DSCP の値', fig: dscp, body: `<p>DSCP の値と用途の対応は、RFC 4594 の推奨をもとに社内で決めます。決めた表を全拠点・全機器で共通にしないと、途中で優先度が変わってしまいます。</p>` }],
      'QoS が効く場所': [
        { h: 'ポリシングとシェーピング', fig: shape, body: `<p>どちらも帯域の上限を守るための仕組みですが、超えた分の扱いが違います。ポリシングは廃棄し、シェーピングはキューにためて後で送ります。</p>` },
        { h: 'トンネルがあるときは、トンネル IF と WAN の IF のどちらに付けるか', fig: tunQos, body: `<p>混むのは実際に送り出す物理 IF ですが、トンネル IF に付けたポリシーは暗号化・カプセル化の前の元のヘッダで分類でき、物理 IF に付けたポリシーはカプセル化した後の外側のヘッダで分類します。</p><p>拠点ごとに帯域を分けるならトンネル IF、物理 IF を通る全トンネルの合計を抑えるなら物理 IF に付けます。物理 IF に付けて元のヘッダで分類したいときは、トンネル IF に <code>qos pre-classify</code> を入れます。</p><p><code>show policy-map interface Tunnel0</code> と <code>show policy-map interface Gi0/1 output</code> で、どちらのポリシーのクラスに一致しているかを見ます。</p><p class="learn-src">出典: <a href="https://www.cisco.com/c/en/us/support/docs/quality-of-service-qos/qos-policing/10106-qos-tunnel.html" target="_blank" rel="noopener">Cisco「Quality of Service Options on GRE Tunnel Interfaces」</a></p>` },
        { h: 'トンネル IF がない IPsec（crypto map）のとき', fig: ipsecQos, body: `<p>crypto map の IPsec には、ポリシーを付ける論理 IF がありません。ポリシーは crypto map を付けた物理 IF に付けます。</p><p>DSCP で分類するだけならそのまま効きます。宛先・ポート・プロトコルで分類するクラスがあるときは、crypto map の設定モードで <code>qos pre-classify</code> を入れます。</p><p><code>show policy-map interface Gi0/1 output</code> で、ポートで分けたクラスにパケットが一致しているかを見ます。</p><p class="learn-src">出典: <a href="https://www3-realm.cisco.com/en/US/docs/ios/12_2/qos/configuration/guide/qcfvpn.html" target="_blank" rel="noopener">Cisco IOS QoS Solutions Configuration Guide 12.2「Configuring QoS for Virtual Private Networks」</a>、<a href="https://www3-realm.cisco.com/en/US/docs/solutions/Enterprise/WAN_and_MAN/V3PN_SRND/v3p_impl.html" target="_blank" rel="noopener">Cisco「Voice and Video Enabled IPSec VPN (V3PN) SRND」</a></p>` },
      ],
    },
    'svc-lb': {
      'セッション維持': [{ h: 'セッション維持の方式', fig: persist, body: `<p>同じ利用者の通信を同じサーバに送り続けることを、セッション維持（パーシステンス）と呼びます。何をキーにするかで、偏りやすさと必要な設定が変わります。</p>` }],
    },
  });
})();
