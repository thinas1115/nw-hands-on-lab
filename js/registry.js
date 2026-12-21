// 課題レジストリ。content/*.js から NW.addLabs([...]) で登録する。
window.NW = {
  labs: [],
  addLabs(list) { this.labs.push(...list); },
  // 解説（content/zz-debrief-*.js）。全課題で同じ構成にそろえる
  debriefHtml(o) {
    const li = a => a.map(x => `<li>${x}</li>`).join('');
    return `<h3>なぜそうなるか</h3>${o.why}`
      + `<h3>設問の解説</h3><ol class="qa">${li(o.qa)}</ol>`
      + `<h3>現場での進め方と判断基準</h3>${o.field}`
      + `<h3>よくある誤り・見落とし</h3><ul>${li(o.pit)}</ul>`
      + `<h3>関連コマンド・規格</h3>${o.ref}`;
  },
  setDebriefs(map) {
    for (const [id, o] of Object.entries(map)) {
      const lab = this.labs.find(l => l.id === id);
      if (!lab) { console.error('debrief: unknown lab', id); continue; }
      lab.debrief = this.debriefHtml(o);
    }
  },
  stages: [
    { id: 1, name: 'Stage 1: L2 / IP の基礎', desc: 'VLAN・トランク・ARP・IP設計。現場で最も頻度が高い「つながらない」を切り分ける。' },
    { id: 2, name: 'Stage 2: L2 冗長 (STP / LAG)', desc: 'ループ防止と帯域冗長。設計値の根拠を説明でき、障害時の動作を予測できる。' },
    { id: 3, name: 'Stage 3: ルーティング (Static / OSPF)', desc: '経路選択の原理（最長一致・AD・コスト）と OSPF の隣接・エリア設計。' },
    { id: 4, name: 'Stage 4: BGP', desc: 'iBGP/eBGP のピアリング、ネクストホップ、マルチホーミングのポリシー設計。' },
    { id: 5, name: 'Stage 5: セキュリティ / サービス', desc: 'ACL・NAT・DHCP リレー・DNS。要件を設定に落とし込み、既存通信への影響まで確認する。' },
    { id: 6, name: 'Stage 6: 冗長化・試験・運用', desc: 'FHRP 設計、切替試験計画、作業手順書レビュー、複合障害対応。監視アラートの一次対応、故障機の交換、手順書どおりの定型変更、手順書の作成、パラメータシートからの構築、障害報告書、重大障害の対応指揮。' },
    { id: 7, name: 'Stage 7: 試験設計（網羅性・非機能要件）', desc: '試験観点の洗い出し、性能・可用性・運用保守性・セキュリティ・拡張性まで含めた試験設計と、合否基準の定量化・試験実施。' },
    { id: 8, name: 'Stage 8: ネットワーク設計（要件定義〜移行）', desc: '要件の整理から、VLAN・IP 割り当て、WAN 選定、帯域見積り、冗長化、セキュリティゾーン、監視、移行計画まで。表を埋めて自動チェックし、記述は模範解答の観点と比べる。' },
    { id: 9, name: 'Stage 9: 性能測定・パケット解析', desc: 'iperf3・パケットキャプチャ・トラフィックジェネレータで、数値と実際のパケットから原因を詰める。受け入れ試験や機器評価の進め方も扱う。' },
  ],
  types: {
    design: { label: '設計', cls: 'design' },
    test: { label: '試験', cls: 'test' },
    trouble: { label: 'トラブルシュート', cls: 'trouble' },
    ops: { label: '作業', cls: 'ops' },
  },
};
