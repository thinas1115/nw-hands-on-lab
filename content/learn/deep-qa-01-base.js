// 「詳しく」: 実務で実際に聞かれる疑問（基礎）
(function () {
  const { svg, t, box, note, C } = NW.K;
  const osiTcp = (() => {
    let s = '';
    const L7 = ['7 アプリケーション', '6 プレゼンテーション', '5 セッション', '4 トランスポート', '3 ネットワーク', '2 データリンク', '1 物理'];
    s += t(20, 22, 'OSI 参照モデル（ISO/IEC 7498-1）', { size: 12, bold: true }) + t(400, 22, 'インターネットのプロトコル群の層（RFC 1122）', { size: 12, bold: true });
    L7.forEach((n, i) => { s += box(20, 34 + i * 34, 200, 28, n, { c: 'k', size: 12 }); });
    const T4 = [['アプリケーション層', 0, 1, true], ['トランスポート層', 3, 3], ['インターネット層', 4, 4], ['リンク層', 5, 6]];
    T4.forEach(([n, a, b, hl]) => { s += box(400, 34 + a * 34, 220, (b - a) * 34 + 28, n, { c: hl ? 'b' : 'k', size: 12 }); });
    s += t(240, 34 + 0.5 * 34 + 18, '← RFC 1122 1.1.3 の記述', { size: 11, fill: C.blue });
    s += t(240, 34 + 1 * 34 + 26, '（上の 2 層の機能を合わせたもの）', { size: 11, fill: C.blue });
    s += note(20, 290, 680, [
      'OSI 参照モデルは、システムを相互接続する標準を作るための共通の枠組みで、サービスとプロトコルは定めていません。',
      'RFC 1122 はホストが実装するプロトコルを 4 つの層で説明した文書で、IP・TCP・UDP はこの層に入ります。',
      '右の層の区切りのうち、OSI との対応を RFC 1122 1.1.3 が書いているのはアプリケーション層です。',
      'ほかの層は、図で横に並べてあっても、どちらかの文書が対応を定めたものではありません。',
    ]);
    return svg(720, 390, s, 'OSI 参照モデルと、インターネットのプロトコル群の層');
  })();
  const src = '<p class="learn-src">出典: <a href="https://cwe.ccsds.org/sea/docs/SEA-SA/Draft%20Documents/RASDS%20-%20Systems%20Architecture%20Background%20Materials/ISO_IEC_7498-1_BRM_PC.pdf" target="_blank" rel="noopener">ISO/IEC 7498-1:1994（1.1・1.18・7 章）</a>、<a href="https://www.rfc-editor.org/rfc/rfc1122" target="_blank" rel="noopener">RFC 1122（1.1.3 Internet Protocol Suite）</a></p>';
  NW.addLearnDeep({
    'base-model': {
      '7 つの層と TCP/IP': [{ h: 'OSI 参照モデルと TCP/IP のモデルは、なぜ両方あるのか', fig: osiTcp, body:
        '<p>2 つは目的の違う文書です。OSI 参照モデル（ISO/IEC 7498-1）は、システムを相互接続する標準を作るための共通の枠組みで、7 つの層と各層の役割を定めますが、個々のプロトコルは定めていません（1.18「This Reference Model does not specify services and protocols for OSI.」）。</p>'
        + '<p>TCP/IP のモデルは、インターネットで実際に使うプロトコル群（IP・TCP・UDP など）を、RFC 1122 がアプリケーション・トランスポート・インターネット・リンクの 4 層に分けて説明したものです。</p>'
        + '<p>「L2 スイッチ」「L3 の問題」と言うときの番号は、OSI の 7 層の番号（2 = データリンク、3 = ネットワーク、4 = トランスポート）です。</p>' + src }],
    },
  });
})();
