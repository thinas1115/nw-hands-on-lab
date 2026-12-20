# rt-bgp-peer: BGP ピアリング

## 1. 定義・規格
BGP（Border Gateway Protocol、BGP-4 RFC 4271）は、AS（自律システム）の間や大規模な網の中で、経路と経路属性を TCP（ポート 179）のセッションで交換するパスベクタ型のルーティングプロトコル。セッションを張る相手をピア（ネイバー）と呼び、相手が別の AS なら eBGP、同じ AS なら iBGP。

## 2. できること・制約
- 他社（ISP・クラウド・取引先）と、どの経路を送受信するかを相手ごとに決めて交換できる。
  - 制約: 自動で隣を見つけない。ピアのアドレスと AS 番号を両端で 1 つずつ設定する。
- 大量の経路（インターネットの全経路）を扱える。差分だけを UPDATE で送る。
  - 制約: 経路の変化の反映は IGP より遅い。障害の検知はキープアライブ / ホールドタイム（Cisco IOS の既定 60 / 180 秒）か、BFD・IF のダウン。
- AS_PATH に通過した AS を記録し、自分の AS が入った経路を受け取らない（AS 間のループ防止）。
  - 制約: iBGP では AS_PATH が変わらないので、iBGP で受けた経路を別の iBGP ピアに送らない規則（スプリットホライズン）がある。そのため iBGP はフルメッシュかルートリフレクタ（RFC 4456）が必要。

## 3. 使用例（一般的な構成）
- 構成: 本社のインターネット境界ルータ 2 台（BR1・BR2、AS 65001）が、それぞれ別の ISP（AS 64500、AS 64510）と eBGP。BR1 と BR2 はループバックどうしで iBGP。
- 設定（BR1）:
  ```
  router bgp 65001
   neighbor 203.0.113.1 remote-as 64500          ! ISP-A（直結の IF のアドレス）
   neighbor 10.255.255.12 remote-as 65001        ! BR2 のループバック
   neighbor 10.255.255.12 update-source Loopback0
   neighbor 10.255.255.12 next-hop-self
   address-family ipv4
    network 198.51.100.0 mask 255.255.255.0      ! 自社の公開アドレス
    neighbor 203.0.113.1 prefix-list OWN-ONLY out
    neighbor 203.0.113.1 prefix-list DEFAULT-ONLY in
  ```
- 結果: BR1 は ISP-A からデフォルトルートを受け、自社の 198.51.100.0/24 だけを広告する。BR1 が受けたデフォルトルートは、NEXT_HOP を BR1 自身に書き換えて BR2 に伝わる。

## 4. 導入の目的（ないと起きる問題）
- 複数の ISP とつなぐ（マルチホーム）とき、スタティックではどの経路をどちらから受け、自社の経路をどちらに出すかを制御できない。
- クラウドの専用線接続（AWS Direct Connect、Azure ExpressRoute）は BGP が前提。

## 5. 動作
- 状態（RFC 4271 8）: Idle → Connect（TCP の接続中）→ Active（TCP の接続に失敗し、再試行を待っている）→ OpenSent（OPEN を送った）→ OpenConfirm（OPEN を受けて KEEPALIVE を待つ）→ Established（経路を交換できる）。Active と Idle を行き来する場合、TCP 179 が届いていない（経路・ACL・アドレスの間違い）。
- メッセージ: OPEN（AS 番号、ホールドタイム、BGP 識別子、Capability）、UPDATE（経路の追加・取り消しと属性）、KEEPALIVE、NOTIFICATION（エラー。送るとセッションを切る）、ROUTE-REFRESH（RFC 2918）。
- OPEN で確認されること: 相手の AS 番号が自分の設定した `remote-as` と一致するか（違うと NOTIFICATION の Bad Peer AS）、ホールドタイムは両端の小さいほうに決まる。
- eBGP は既定で TTL 1 で送る（直結の相手を想定）。ループバックどうしで張るには `ebgp-multihop` か `disable-connected-check`。
- iBGP は一般にループバックどうしで張る（`update-source Loopback0`）。物理 IF が 1 つ落ちても、IGP で別の経路があればセッションが続く。
- iBGP では NEXT_HOP を書き換えない。eBGP で受けた経路を iBGP に流すと、NEXT_HOP は外部ピアのアドレスのままなので、内部のルータがそこへの経路を持たないと使えない。境界ルータで `next-hop-self` を入れる。
- 受け取った経路は Adj-RIB-In → ポリシー → Loc-RIB（ベストパスを選択、rt-bgp-policy）→ ポリシー → Adj-RIB-Out の順に処理される。

## 6. 類似技術との違い
- eBGP と iBGP: AD（Cisco 20 と 200）、TTL、NEXT_HOP の扱い、AS_PATH への追加の有無、iBGP のスプリットホライズン。
- BGP と OSPF: BGP は隣接を自動で探さず、経路の選択を属性とポリシーで決める。OSPF はコストで最短経路を計算する。
- ルートリフレクタとフルメッシュ: RR は iBGP で受けた経路を他の iBGP ピア（クライアント）に反射する。ピアの数が n(n-1)/2 から n に減る。

## 7. 適用箇所と対向で合わせる設定
- 両端で合わせる: ピアのアドレス（相手の送信元アドレスと一致させる）、AS 番号、認証（MD5 / TCP-AO の鍵）、eBGP のマルチホップの有無、タイマ（不一致でも小さいほうで動くが、意図を合わせる）。
- 外部ピアには、受け取る経路と送る経路のフィルタを必ず入れる（RFC 8212 は、ポリシーのない eBGP では経路を送受信しないことを求める。IOS XR など一部の実装は既定でこの動作）。最大経路数（`maximum-prefix`）、GTSM（RFC 5082、`ttl-security`）。

## 8. 確認方法
- `show ip bgp summary`: Neighbor、V、AS、MsgRcvd、MsgSent、Up/Down、State/PfxRcd。最後の列が数字なら Established で、受け取った経路数。Idle / Active などの文字なら、その状態で止まっている。
- `show ip bgp neighbors 203.0.113.1`: BGP state、Hold time / keepalive interval、Last reset（切れた理由、NOTIFICATION のコード）、Local host / Foreign host（TCP の送信元と宛先のアドレスとポート）。
- `show ip bgp neighbors 203.0.113.1 received-routes`（soft-reconfiguration inbound が必要）/ `advertised-routes`。
- ログ: `%BGP-5-ADJCHANGE: neighbor 203.0.113.1 Up`、`%BGP-3-NOTIFICATION: received from neighbor ... 2/2 (peer in wrong AS)`。

## 9. 図にする動作
1. 状態遷移（TCP の 3 ウェイハンドシェイク → OPEN → KEEPALIVE → Established）と、Active で止まる場合。
2. eBGP と iBGP の違い（AS をまたぐか、TTL、NEXT_HOP）。
3. next-hop-self の有無で、内部ルータが経路を使えるかどうか。
4. iBGP のスプリットホライズン: 3 台で、1 台目から受けた経路が 3 台目に届かない → フルメッシュ / RR。
5. update-source: 物理 IF で張った場合と、ループバックで張った場合の障害時の比較。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- 片側だけ update-source を設定し、相手から見た送信元アドレスが違ってセッションが張れない。
- next-hop-self を忘れ、内部ルータで BGP 経路が使えない（show ip bgp で経路はあるのに RIB に入らない）。
- フィルタなしで外部ピアに全経路を流す（経路リーク）。

## 11. 出典
- RFC 4271 A Border Gateway Protocol 4 (BGP-4)（4 Message Formats、6 Error Handling、8 BGP Finite State Machine）
- RFC 4456 BGP Route Reflection
- RFC 2918 Route Refresh Capability for BGP-4
- RFC 8212 Default External BGP (EBGP) Route Propagation Behavior without Policies
- RFC 5082 The Generalized TTL Security Mechanism (GTSM)
- RFC 5925 The TCP Authentication Option
- Cisco IOS IP Routing: BGP Configuration Guide

## 12. 教材の今の節と抜け
- 今: 基本[eBGP と iBGP / ピアの状態 / update-source / next-hop-self]、構築[投入の順番 / 投入後の確認]、仕組み[メッセージの種類とヘッダ / OPEN で決まること / セッションの状態遷移 / NOTIFICATION のコード / UPDATE と経路属性]、設計[iBGP のピアの張り方 / 外部ピアを守る設定]
- 抜け: 「BGP とは」（なぜ OSPF でなく BGP を使うか、マルチホーム・クラウド接続）、iBGP のスプリットホライズンとフルメッシュ / RR、show ip bgp summary の State/PfxRcd の読み方、RFC 8212。
