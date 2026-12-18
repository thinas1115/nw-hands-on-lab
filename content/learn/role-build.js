// 教材の「構築」タブ: 設定値の根拠、投入の順番、投入前後の確認
(function () {
  const { cmpFig } = NW.K;

  NW.addLearnTab({
    'rt-ospf-adj': { build: {
      lead: 'パラメータシートの OSPF の値を、どの順で入れ、何を見て「できた」と判断するか。',
      secs: [
        { h: '設定値と根拠', fig: cmpFig('OSPF の設定値と、シートに書く根拠', [160, 250, 270], [
          ['設定', '値の決め方', '決めないと起きること'],
          ['router-id', 'Loopback0 と同じアドレスで固定', ['IF のアドレスから自動で決まり、', 'IF の追加・削除・再起動で変わる']],
          ['network 文', ['IF ごとに /32 か、その IF の', 'サブネットちょうどの範囲'], ['広い範囲だと、後から追加した', 'IF まで OSPF に入る']],
          ['passive-interface', ['ネイバーを張らない IF すべて', '（default ＋ 必要な IF だけ no）'], ['ユーザセグメントに Hello が出て、', '不正なルータとネイバーを張れる']],
          ['reference-bandwidth', '全機器で同じ値（最速の IF が 1）', ['機器によってコストが違い、', '行きと帰りの経路が変わる']],
        ], ['シートの値は、設計書のどのルールから来たかを横に書いておくと、レビューと後の変更が楽になります。']),
          body: '<p>構築 1 ではシートの値をそのまま入れます。構築 2 以降では、シートを作る側として値ごとの根拠を書けることが求められます。</p>' },
        { h: '投入前後の確認', fig: cmpFig('OSPF の投入前後に見るもの', [120, 280, 280], [
          ['時点', 'コマンド', '期待値'],
          ['投入前', 'show ip interface brief', 'IF のアドレスがシートと一致、up/up'],
          ['投入前', 'show ip route（本社宛て）', ['今の経路（静的経路など）を記録。', '切り戻し後の比較に使う']],
          ['投入後', 'show ip ospf neighbor', '対向が FULL（DR/BDR は値も確認）'],
          ['投入後', 'show ip ospf interface brief', 'passive の IF のネイバー数が 0'],
          ['投入後', 'show ip route ospf', '受け取るはずの経路がすべてある'],
          ['投入後', 'ping（LAN を送信元）', ['本社のサーバへ届く。', 'LAN の network 文の抜けが分かる']],
        ], ['中止条件（例: 5 分以内に FULL にならない）と切り戻しのコマンド（no router ospf 1）は、投入前に手順書に書いておきます。']) },
      ],
      cmds: [['show running-config | section router ospf', 'シートと 1 行ずつ突き合わせる'], ['show ip ospf neighbor', 'ネイバーの状態（FULL か）'], ['show ip ospf interface brief', 'OSPF に入った IF・エリア・ネイバー数']],
      pitfalls: ['ネイバーが FULL なことだけを見て、LAN の network 文の抜けに気づかない。', 'ネイバーが張れたあとで router-id を入れ、反映されないまま作業を終える。'],
    } },
    'sec-nat': { build: {
      lead: 'PAT の 4 行（inside・outside・ACL・変換規則）の入れ方と、変換されたことの確かめ方。',
      secs: [
        { h: '設定値と根拠', fig: cmpFig('PAT の設定値', [170, 230, 280], [
          ['設定', '値', '誤ると起きること'],
          ['ip nat inside', 'LAN 側の IF', ['逆にすると変換されない、', 'または戻りが変換される']],
          ['ip nat outside', 'ISP 側の IF', '同上'],
          ['変換対象の ACL', ['LAN のサブネットだけ', '（例: 192.168.60.0 0.0.0.255）'], ['any にすると、管理用など', '変換しない送信元まで変換する']],
          ['変換規則', 'interface ＜外側 IF＞ overload', ['overload がないと', '1 台しか外へ出られない']],
        ], []) },
        { h: '投入後の確認', fig: cmpFig('PAT の投入後に見るもの', [230, 450], [
          ['確認', '期待値'],
          ['ping ＜外部の試験先＞ source ＜LAN 側 IF＞', '応答あり（ルータ自身の外側 IF から送る ping は変換されないので使わない）'],
          ['show ip nat translations', 'Inside local が LAN のアドレス、Inside global が外側 IF のアドレス'],
          ['show ip nat statistics', 'Inside / Outside の IF が正しく、Misses が増えていない'],
          ['show access-lists ＜番号＞', '変換対象の ACL のヒット数が増えている'],
        ], []) },
      ],
      cmds: [['show ip nat translations', '変換表'], ['show ip nat statistics', 'IF の向き・ヒット・ミス'], ['clear ip nat translation *', '変換表を消す（作業時間中のみ。通信が切れる）']],
      pitfalls: ['inside と outside を逆にする。', 'ルータ自身から ping して変換を確認したつもりになる。'],
    } },
    'rt-bgp-peer': { build: {
      lead: 'ISP との eBGP を、フィルタを先に入れてから上げる手順と、上げたあとの確認。',
      secs: [
        { h: '投入の順番', fig: cmpFig('eBGP の投入順と理由', [60, 300, 320], [
          ['順', '作業', '理由'],
          ['1', 'prefix-list（受信・広告）を作る', 'neighbor に付ける前に中身を確かめられる'],
          ['2', '広告する経路を RIB に置く（Null0 宛ての静的経路）', ['network 文は RIB に同じ長さの経路が', 'あるときだけ広告する']],
          ['3', ['neighbor remote-as の直後に', 'neighbor shutdown'], 'remote-as を入れた時点で接続が始まる'],
          ['4', ['network・prefix-list in/out・', 'maximum-prefix を設定'], 'フィルタが効いた状態で初めて経路を交換する'],
          ['5', 'no neighbor shutdown', '相手の担当者と電話をつないだ状態で行う'],
        ], ['!受信のフィルタなしでフルルートの ISP とセッションを上げると、メモリの小さい機種は数十秒で処理が止まります。']) },
        { h: '投入後の確認', fig: cmpFig('eBGP の投入後に見るもの', [270, 410], [
          ['コマンド', '期待値'],
          ['show ip bgp summary', 'State/PfxRcd が数字（受け取るはずの経路数）'],
          ['show ip bgp neighbors ＜IP＞ advertised-routes', '広告するはずの経路だけ'],
          ['show ip bgp neighbors ＜IP＞ received-routes', ['フィルタ前に届いた経路（soft-reconfiguration', 'inbound を設定したときだけ見られる）']],
          ['show memory statistics / show processes cpu', '作業前と大きく変わらない'],
        ], ['相手側で受け取れているかは、こちらの出力だけでは分かりません。ISP の NOC か Looking Glass で確かめます。']) },
      ],
      cmds: [['show ip bgp summary', 'セッションの状態と受信経路数'], ['clear ip bgp ＜IP＞ soft', 'セッションを切らずにフィルタの変更を反映']],
      pitfalls: ['フィルタより先にセッションを上げる。', 'network 文だけ入れて、RIB に経路がないため何も広告されない。'],
    } },
    'ha-fhrp': { build: {
      lead: 'HSRP を 2 台に入れる順番と、Active / Standby が意図どおりになったことの確認。',
      secs: [
        { h: '投入の順番', fig: cmpFig('HSRP を既存の VLAN に入れる順番', [60, 300, 320], [
          ['順', '作業', '理由'],
          ['1', ['2 台に standby ip（VIP）・priority・', 'preempt を入れる'], ['VIP を使う端末はまだないので、', 'この時点では通信に影響しない']],
          ['2', 'show standby brief を両方で', 'Active / Standby・VIP・priority がシートどおりか'],
          ['3', '端末のデフォルトゲートウェイを VIP に変更', ['DHCP のオプションを変え、固定 IP の端末は', '一覧を作って順に移す']],
          ['4', ['旧ゲートウェイ（実 IP）宛ての通信が', '残っていないかを確認'], ['ARP テーブルや ACL のヒットで、', '移し忘れの端末を探す']],
        ], []) },
        { h: '切替の確認', fig: cmpFig('HSRP の切替を確かめる', [230, 450], [
          ['操作', '期待値'],
          ['Active 側のアップリンクを shutdown（track あり）', 'priority が下がり、preempt のある Standby 側がすぐ Active になる'],
          ['Active 側の電源断・リロード', 'Hold 時間（既定 10 秒）が過ぎると Standby 側が Active になる'],
          ['端末から外部への ping -t', '途切れが上の時間に収まる'],
          ['アップリンクを no shutdown', 'preempt で元の機器が Active に戻る'],
        ], ['切替試験は、利用者への影響が出る作業として作業枠の中で行います。']) },
      ],
      cmds: [['show standby brief', 'グループごとの Active / Standby と priority'], ['debug standby events', '状態の変化（作業中だけ）']],
      pitfalls: ['ゲートウェイを VIP に移し忘れた端末が、旧ゲートウェイの機器が止まったときだけ通信できなくなる。', 'preempt を片側にしか入れない。'],
    } },
    'rt-ospf-design': { build: {
      lead: '多数の拠点に同じ OSPF を入れるときの、テンプレートの作り方と展開の進め方。',
      secs: [
        { h: 'テンプレートに入れるもの', fig: cmpFig('構築テンプレートの中身', [170, 250, 260], [
          ['区分', '中身', '置き場所'],
          ['全拠点で同じ値', ['reference-bandwidth、passive-interface', 'default、タイマ'], 'テンプレート本体'],
          ['拠点ごとに違う値', ['アドレス、ルータ ID、', 'network 文の範囲'], 'パラメータシート（変数）'],
          ['秘密の値', '認証鍵、SNMP のコミュニティ', ['リポジトリに置かず、', '投入時に別の保管場所から入れる']],
          ['確認と中止条件', ['事後確認のコマンドと期待値、', '中止条件、切り戻し'], 'テンプレートと同じファイル'],
        ], []) },
        { h: '展開の進め方', fig: cmpFig('20 拠点への展開', [130, 550], [
          ['段階', '内容'],
          ['1 拠点目', '確認項目をすべて満たすことを確かめ、実機で分かった差（IF 名・既定値）をテンプレートへ反映して確定する'],
          ['2〜3 拠点目', '確定したテンプレートで投入し、手順と所要時間を確かめる'],
          ['残り', '1 晩に入れる拠点数を決めて順に展開する。どこかで中止条件に当たったら、その晩の残りは止める'],
        ], []) },
      ],
      pitfalls: ['1 拠点目の結果を見ずに全拠点の作業日程を組む。', '拠点ごとの担当者がテンプレートを手直しして、構成がばらつく。'],
    } },
  });
})();
