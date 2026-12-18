// 教材 Lv3（仕組み）: セキュリティ
(function () {
  const { svg, note, noteH, seq, bits, pkt, t, wrapLines, cmpFig, C } = NW.K;
  const N = (y, lines) => { const L = wrapLines(lines); return [note(20, y, 680, L), y + noteH(L.length)]; };
  const seqFig = (title, actors, msgs, lines, gap = 30) => {
    const s = seq(actors, msgs, { y: 4, gap });
    const [n, y] = N(4 + 30 + msgs.length * gap + 22, lines);
    return svg(720, y + 6, s + n, title);
  };

  // ---------------------------------------------------------------- sec-fw
  const fwSeq = seqFig('TCP のセッションと FW の状態', [['PC', 90], ['FW', 360], ['サーバ', 630]], [
    ['PC', 'FW', 'SYN', 'b'],
    ['FW', 'FW', '→ ルールで許可、セッションを作成', 'k'],
    ['FW', 'サーバ', 'SYN', 'b'],
    ['サーバ', 'FW', 'SYN/ACK', 'b'],
    ['FW', 'FW', '→ セッションに一致（ルールは見ない）', 'k'],
    ['FW', 'PC', 'SYN/ACK', 'b'],
    ['PC', 'サーバ', 'ACK → 確立', 'g'],
    ['PC', 'サーバ', 'データ（シーケンス番号の範囲を確認）', 'g'],
    ['PC', 'サーバ', 'FIN / RST', 'k'],
    ['FW', 'FW', '→ 終了。一定時間後にセッションを削除', 'k'],
  ], ['ルールを評価するのは最初の SYN だけです。以降のパケットはセッション表で照合するので、ルールの数が多くても転送の速さへの影響は小さくなります。', 'SYN を受けて確立する前のセッション（初期状態）は、短いタイマ（ASA の既定で 30 秒）で消えます。SYN だけを大量に送る攻撃への対策として、初期状態の数にも上限を設定できます。']);

  const fwTable = cmpFig('セッション表の 1 行が持つ値', [170, 240, 270], [
    ['値', '例', '使い道'],
    ['5 タプル', ['10.1.10.5:51000 →', '198.51.100.7:443 TCP'], '戻りのパケットを、ルールを見ずに通す'],
    ['状態', '初期 / 確立 / 終了中', ['状態に合わないパケット', '（SYN 無しの ACK など）を破棄']],
    ['シーケンス番号の範囲', '双方の次に期待する番号とウィンドウ', '範囲外のパケットを破棄（偽装 RST の対策）'],
    ['アイドルタイマ', '確立後 1 時間など', '通信が無いまま過ぎると削除'],
    ['NAT の対応', '変換前と変換後のアドレス・ポート', '戻りのパケットを元のアドレスに戻す'],
  ], ['UDP と ICMP には接続の状態がありません。FW は最初のパケットでセッションを作り、UDP はアイドルタイマで、ICMP Echo は応答（同じ ID）が戻った時点で削除します。', '!経路が非対称で SYN/ACK だけが FW を通ると、セッションが無いので破棄されます。'], { mono: [] });

  // ---------------------------------------------------------------- sec-vpn
  const ikeSeq = seqFig('IKEv2 のやり取り（4 メッセージ）', [['拠点ルータ', 130], ['本社ルータ', 590]], [
    ['拠点ルータ', '本社ルータ', 'IKE_SA_INIT 要求: SA の提案・DH の公開値（KE）・Nonce', 'b'],
    ['本社ルータ', '拠点ルータ', 'IKE_SA_INIT 応答: 選んだ SA・KE・Nonce', 'b'],
    ['拠点ルータ', '拠点ルータ', '→ 両側が DH から鍵を計算。ここから先は暗号化', 'k'],
    ['拠点ルータ', '本社ルータ', 'IKE_AUTH 要求: ID・AUTH・Child SA の提案・TS', 'g'],
    ['本社ルータ', '拠点ルータ', 'IKE_AUTH 応答: ID・AUTH・選んだ Child SA・TS', 'g'],
    ['拠点ルータ', '拠点ルータ', '→ IKE SA と最初の IPsec SA（Child SA）ができる', 'g'],
    ['拠点ルータ', '本社ルータ', 'CREATE_CHILD_SA（鍵の更新・SA の追加）', 'k', { dash: true }],
    ['拠点ルータ', '本社ルータ', 'INFORMATIONAL（DPD・SA の削除）', 'k', { dash: true }],
  ], ['IKEv1 はフェーズ 1（メインモード 6 メッセージ）とフェーズ 2（クイックモード 3 メッセージ）の 9 メッセージですが、IKEv2 は 4 メッセージで最初の IPsec SA までできます。', 'IKE は UDP 500 を使います。IKE_SA_INIT に入れた NAT 検出の値で途中に NAT があると分かると、IKE_AUTH から UDP 4500 に移り、ESP も UDP 4500 に入れて送ります（NAT-T）。', 'TS（トラフィックセレクタ）は暗号化する通信の範囲で、IKEv1 のフェーズ 2 の ACL にあたります。']);

  const ikeFail = cmpFig('止まった所と原因', [280, 400], [
    ['止まった所（ログ・通知）', '原因の例'],
    ['IKE_SA_INIT に応答が無い', 'UDP 500 / 4500 が途中で遮断、相手のアドレスの誤り'],
    ['NO_PROPOSAL_CHOSEN', '暗号・完全性・PRF・DH グループのどれかが不一致'],
    ['AUTHENTICATION_FAILED', '事前共有鍵の不一致、ID（アドレス・FQDN）の不一致'],
    ['TS_UNACCEPTABLE', '暗号化する範囲（ACL・TS）が両端で一致しない'],
  ], ['IKEv2 は失敗の理由を通知（Notify）で相手に返すので、受けた側のログで止まった段階と理由が分かります。'], { mono: [0] });

  const esp = (() => {
    let s = bits(24, [
      [['SPI（どの IPsec SA か）', 32, 'b']],
      [['シーケンス番号（再送攻撃の検出）', 32, 'b']],
      [['IV（暗号方式で長さが決まる）', 32]],
      [['元の IP パケット（暗号化）', 32, 'g']],
      [['…', 32, 'g']],
      [['パディング', 16, 'g'], ['Pad Length', 8, 'g'], ['Next Header', 8, 'g']],
      [['ICV（完全性チェック値）', 32]],
    ]);
    s += t(20, 262, 'トンネルモードのパケット全体', { bold: true, size: 12 });
    s += pkt(40, 272, [['新しい IP', 90], ['ESP ヘッダ', 90, 'b'], ['元の IP ヘッダ', 110, 'g'], ['TCP・UDP・データ', 170, 'g'], ['ESP トレーラ', 100, 'g'], ['ICV', 80]], { size: 11 });
    const [n, y] = N(320, ['暗号化されるのは元の IP パケットと ESP トレーラ（緑）で、完全性の検査は ESP ヘッダから ESP トレーラまでです。新しい IP ヘッダは保護されません。', '新しい IP ヘッダの Protocol は 50（ESP）で、ポート番号がありません。途中の FW では ESP（プロトコル 50）を許可します（NAT-T を使うときは UDP 4500）。', '暗号化で 50〜70 バイトほど増えるので、トンネルの MTU と TCP の MSS を小さくします。']);
    return svg(720, y + 6, s + n, 'ESP のパケット形式');
  })();

  // ---------------------------------------------------------------- sec-nac
  const dot1xSeq = seqFig('802.1X（EAP）のやり取り', [['PC', 90], ['スイッチ', 330], ['RADIUS', 600]], [
    ['PC', 'スイッチ', 'EAPOL-Start（省略可）', 'k', { dash: true }],
    ['スイッチ', 'PC', 'EAP-Request / Identity', 'b'],
    ['PC', 'スイッチ', 'EAP-Response / Identity', 'b'],
    ['スイッチ', 'RADIUS', 'Access-Request（EAP を格納）', 'b'],
    ['RADIUS', 'スイッチ', 'Access-Challenge（EAP を格納）', 'b'],
    ['スイッチ', 'PC', 'EAP-Request（PEAP 開始）', 'b'],
    ['スイッチ', 'スイッチ', '⋮ TLS のやり取りを数往復中継', 'k'],
    ['RADIUS', 'スイッチ', 'Access-Accept（VLAN の属性）', 'g'],
    ['スイッチ', 'PC', 'EAP-Success', 'g'],
    ['スイッチ', 'スイッチ', '→ ポートを認可し VLAN 20 に入れる', 'g'],
  ], ['PC とスイッチの間は EAPOL（イーサタイプ 0x888E、宛先 01-80-C2-00-00-03）、スイッチと RADIUS の間は RADIUS（UDP 1812）です。認証が終わるまで、ポートは EAPOL 以外を通しません。', 'スイッチは EAP の中身を解釈せず、RADIUS の EAP-Message 属性に入れて中継します。そのため EAP の方式（PEAP・EAP-TLS など）を変えても、スイッチの設定は変わりません。']);

  const radAttr = cmpFig('RADIUS の主な属性', [260, 70, 350], [
    ['属性（番号）', '向き', '内容'],
    ['User-Name（1）', '要求', 'EAP の Identity（ユーザ名・端末名）'],
    ['Calling-Station-Id（31）', '要求', '端末の MAC アドレス'],
    ['NAS-Port-Id（87）', '要求', 'スイッチのポート名'],
    ['EAP-Message（79）', '両方', 'EAP のパケットをそのまま格納'],
    ['Message-Authenticator（80）', '両方', '共有鍵で計算した HMAC-MD5（改ざんの検出）'],
    ['Tunnel-Type（64）= 13', '応答', 'VLAN を割り当てる指定'],
    ['Tunnel-Medium-Type（65）= 6', '応答', '802（イーサネット）'],
    ['Tunnel-Private-Group-ID（81）', '応答', 'VLAN 番号または VLAN 名'],
  ], ['動的 VLAN は、Access-Accept に Tunnel 系の 3 属性がそろっているときだけ効きます。1 つでも欠けると、ポートは設定どおりの VLAN のままです。', '!共有鍵が違うと Message-Authenticator の検査で破棄され、ログには「応答が無い」ように見えます。'], { mono: [0] });

  // ---------------------------------------------------------------- sec-harden
  const sshSeq = seqFig('SSH の接続手順', [['クライアント', 130], ['ルータ', 590]], [
    ['クライアント', 'ルータ', 'TCP 22 で接続、バージョン文字列（SSH-2.0-…）', 'k'],
    ['ルータ', 'クライアント', 'バージョン文字列', 'k'],
    ['クライアント', 'ルータ', 'KEXINIT（使える鍵交換・ホスト鍵・暗号・MAC の一覧）', 'b'],
    ['ルータ', 'クライアント', 'KEXINIT（同じく一覧）', 'b'],
    ['クライアント', 'クライアント', '→ クライアント側の優先順で、両方が使える方式を選ぶ', 'k'],
    ['クライアント', 'ルータ', '鍵交換の公開値', 'b'],
    ['ルータ', 'クライアント', 'ホスト鍵・公開値・署名', 'b'],
    ['クライアント', 'クライアント', '→ ホスト鍵を known_hosts と照合し、署名を検証', 'a'],
    ['クライアント', 'ルータ', 'NEWKEYS（ここから先は暗号化）', 'g'],
    ['クライアント', 'ルータ', 'USERAUTH_REQUEST（パスワード / 公開鍵）', 'g'],
    ['ルータ', 'クライアント', 'USERAUTH_SUCCESS → シェルを開く', 'g'],
  ], ['ユーザの認証（パスワード）は、暗号化が始まった後に送られます。'], 28);

  const sshFail = cmpFig('SSH のエラーと止まった段階', [300, 130, 250], [
    ['エラー', '段階', '原因の例'],
    ['no matching key exchange method found', 'KEXINIT', ['古い機器が diffie-hellman-group1-sha1', 'しか使えない']],
    ['REMOTE HOST IDENTIFICATION HAS CHANGED', 'ホスト鍵の照合', ['機器の交換や crypto key の作り直しで', 'ホスト鍵が変わった']],
    ['Permission denied', 'ユーザ認証', 'パスワード誤り、AAA サーバの拒否'],
  ], ['ホスト鍵の警告を確かめずに消すと、なりすましの機器に接続しても気付けません。機器の交換・鍵の作り直しの記録と照らしてから known_hosts を更新します。'], { mono: [0] });

  const aaaProto = cmpFig('TACACS+ と RADIUS の違い', [140, 270, 270], [
    ['項目', 'TACACS+', 'RADIUS'],
    ['トランスポート', 'TCP 49', ['UDP 1812（認証）', '1813（アカウンティング）']],
    ['暗号化', '本体全体を共有鍵で暗号化', 'パスワードの属性だけを隠す（他は平文）'],
    ['認証と認可', ['分かれている', '（コマンドごとに認可できる）'], 'Access-Accept に認可の情報も入れる'],
    ['使い道', '機器へのログイン（管理者）', 'ネットワークへの接続（802.1X・VPN）'],
  ], ['機器の管理は、コマンドごとの認可とアカウンティング（誰がいつ何を入力したか）が取れる TACACS+ が向いています。'], { boldCol: 0 });

  const snmpv3 = cmpFig('SNMPv3 のセキュリティレベル', [160, 180, 120, 220], [
    ['レベル', '認証', '暗号化', '使い方'],
    ['noAuthNoPriv', 'なし（ユーザ名だけ）', 'なし', '使わない'],
    ['authNoPriv', 'HMAC（SHA など）', 'なし', '値が平文で読める'],
    ['authPriv', 'HMAC（SHA など）', 'AES', '通常はこれを使う'],
  ], ['SNMPv3 の鍵は、パスワードと機器の engineID から作ります（鍵のローカライズ）。engineID を変えるとユーザを作り直す必要があります。', 'メッセージには送信側の起動回数と時刻が入っていて、150 秒より古いメッセージは破棄されます。機器と監視サーバの時刻の差ではなく、SNMP エンジンの時刻で判断します。'], { mono: [0], hl: (i) => i === 3 ? 'g' : null });

  NW.addLearnLv({
    'sec-fw': { lv3: { lead: 'ステートフル FW が TCP のやり取りに合わせてセッションを作り、状態を確かめて、削除するまでの動きです。', secs: [
      { h: 'セッションの状態', fig: fwSeq, body: `<p>FW はルールの評価を最初のパケットで済ませ、以降はセッション表で照合します。</p>` },
      { h: 'セッション表の中身', fig: fwTable, body: `<p>セッション表の 1 行は、5 タプルだけでなく状態とシーケンス番号の範囲を持っています。そのため、ルールで許可されている通信でも、状態に合わないパケットは破棄されます。</p>` },
    ] } },
    'sec-vpn': { lv3: { lead: 'IKEv2 のメッセージのやり取り、失敗したときの通知、ESP のパケット形式です。', secs: [
      { h: 'IKEv2 のやり取り', fig: ikeSeq, body: `<p>IKE_SA_INIT で暗号方式と鍵を決め、IKE_AUTH で相手を認証して IPsec SA を作ります。</p>` },
      { h: '止まった所と原因', fig: ikeFail, body: `<p>VPN がつながらないときは、どのメッセージで止まったかと、返ってきた通知の種類で原因を絞ります。</p>`, cfg: [['IKEv2 の状態を見る', ['show crypto ikev2 sa detailed', 'show crypto ipsec sa', 'debug crypto ikev2']]] },
      { h: 'ESP のパケット形式', fig: esp, body: `<p>ESP は元のパケットを暗号化して、新しい IP ヘッダを付けて送ります（トンネルモード）。受信側は SPI でどの SA かを判断し、シーケンス番号で再送されたパケットを破棄します。</p>` },
    ] } },
    'sec-nac': { lv3: { lead: '802.1X で PC・スイッチ・RADIUS の間を流れるメッセージと、RADIUS の属性です。', secs: [
      { h: 'EAP のやり取り', fig: dot1xSeq, body: `<p>スイッチは PC と RADIUS の間で EAP を中継し、RADIUS の結果（Accept / Reject）に従ってポートを開きます。</p>`, cfg: [['認証の状態を見る', ['show access-session interface Gi1/0/5 details', 'show radius statistics', 'debug radius authentication']]] },
      { h: 'RADIUS の属性', fig: radAttr, body: `<p>RADIUS のメッセージは属性の並びです。スイッチが送る属性で RADIUS がポリシーを選び、RADIUS が返す属性でスイッチがポートの扱いを決めます。</p>` },
    ] } },
    'sec-harden': { lv3: { lead: 'SSH の接続手順、TACACS+ と RADIUS の違い、SNMPv3 のセキュリティの仕組みです。', secs: [
      { h: 'SSH の接続手順', fig: sshSeq, body: `<p>SSH は、方式の合意 → 鍵交換とホスト鍵の検証 → ユーザ認証の順に進みます。</p>` },
      { h: 'SSH のエラー', fig: sshFail, body: `<p>エラーの文言から、どの段階で止まったかが分かります。</p>`, cfg: [['鍵とバージョンを見る', ['show ip ssh', 'show crypto key mypubkey rsa', 'crypto key generate rsa modulus 2048']]] },
      { h: 'TACACS+ と RADIUS', fig: aaaProto, body: `<p>どちらも AAA サーバとの通信に使うプロトコルですが、暗号化の範囲と、認可の単位が違います。</p>` },
      { h: 'SNMPv3', fig: snmpv3, body: `<p>SNMPv3 はユーザごとに認証と暗号化を設定します。v2c のコミュニティ名は平文で流れるので、読み取りでも v3 の authPriv を使います。</p>` },
    ] } },
  });
})();
