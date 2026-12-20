# rt-bgp-policy: BGP 属性・ポリシー

## 1. 定義・規格
BGP の経路に付く属性（パス属性、RFC 4271 5）を、受信時・送信時のポリシー（route-map・prefix-list・as-path の access-list）で変更・選別し、どの経路を使うか・どの経路を相手に出すかを制御すること。複数の経路から 1 つを選ぶ順番をベストパス選択と呼ぶ。

## 2. できること・制約
- 自社から出ていく通信（アウトバウンド）の出口を、自社のルータの設定（LOCAL_PREF・WEIGHT）だけで決められる。
- 自社へ入ってくる通信（インバウンド）の入口に影響を与えられる（AS_PATH のプリペンド、MED、細かい経路の広告、コミュニティ）。
  - 制約: 入ってくる経路を選ぶのは相手（他社）の BGP なので、こちらの設定は相手のポリシーより弱い。特に相手が LOCAL_PREF で決めていると、プリペンドは効かない。
- 受け取る経路・送る経路を prefix-list などで絞り、誤った経路の受信・漏れを防ぐ。

## 3. 使用例（一般的な構成）
- 構成: rt-bgp-peer の使用例と同じ（BR1 = ISP-A、BR2 = ISP-B）。ISP-A を主、ISP-B を予備にする。
- 設定（アウトバウンド: BR1 で受信経路に LOCAL_PREF、インバウンド: BR2 で送信経路にプリペンド）:
  ```
  route-map FROM-ISP-A permit 10
   set local-preference 200
  router bgp 65001
   neighbor 203.0.113.1 route-map FROM-ISP-A in          ! BR1
  !
  route-map TO-ISP-B permit 10
   match ip address prefix-list OWN-ONLY
   set as-path prepend 65001 65001 65001
  router bgp 65001
   neighbor 192.0.2.1 route-map TO-ISP-B out             ! BR2
  ```
- 結果: 社内から外への通信は、LOCAL_PREF 200 の ISP-A 経由を選ぶ（BR2 も iBGP で 200 を受けて BR1 に送る）。外から自社への通信は、AS_PATH が短い ISP-A 経由を選ぶ AS が多くなる。ISP-A の回線が落ちると、両方向とも ISP-B に切り替わる。

## 4. 導入の目的（ないと起きる問題）
- 2 つの ISP とつないでも、ポリシーがないと出口・入口が意図どおりにならず、片方の回線だけが輻輳する、帯域の小さい回線に通信が寄る。
- 他社から受けた経路を別の他社に流すと、自社が他社間の中継（トランジット）になり、他社間の通信で自社の回線の帯域を使い切る（経路リーク）。

## 5. 動作
- ベストパスの選択順（Cisco IOS、Cisco 13753）。前提として NEXT_HOP に到達できる経路だけを比べる。
  1. WEIGHT が大きい（Cisco 固有、そのルータの中だけ）
  2. LOCAL_PREF が大きい（AS 内の全ルータに iBGP で伝わる。既定 100）
  3. 自分で作った経路（network、redistribute、aggregate）
  4. AS_PATH が短い
  5. ORIGIN が小さい（IGP < EGP < Incomplete）
  6. MED が小さい（既定では、同じ隣接 AS から受けた経路どうしだけで比べる）
  7. eBGP を iBGP より優先
  8. NEXT_HOP までの IGP メトリックが小さい
  9. （maximum-paths があれば）マルチパスとして複数を使う
  10. 古い eBGP 経路
  11. ルータ ID が小さい
  12. クラスタリストが短い
  13. ネイバーのアドレスが小さい
- 属性の伝わり方: WEIGHT は伝わらない。LOCAL_PREF は iBGP だけで、eBGP には送らない。MED は隣の AS に 1 回だけ伝わる。AS_PATH は eBGP で送るときに自分の AS を先頭に付ける。
- コミュニティ（RFC 1997）: 経路に付けるタグ（AS:値）。相手にポリシーを依頼する（例: ISP が定義した「LOCAL_PREF を下げる」コミュニティ）。既定の値 NO_EXPORT（他の AS に出さない）、NO_ADVERTISE。Cisco は `send-community` を設定しないと送らない。
- ポリシーの適用: `neighbor X route-map NAME in|out`。変更を反映するには `clear ip bgp X soft in|out`（ROUTE-REFRESH）。

## 6. 類似技術との違い
- WEIGHT と LOCAL_PREF: どちらも出口を決めるが、WEIGHT はそのルータだけ、LOCAL_PREF は AS 全体。
- AS_PATH プリペンドと MED: プリペンドはどの AS にも効く（長さとして比べられる）、MED は隣の同じ AS の中での入口の選択だけ。
- prefix-list と distribute-list（ACL）: prefix-list はプレフィックス長の範囲（ge / le）を指定できる。

## 7. 適用箇所と対向で合わせる設定
- アウトバウンド: 主回線側の受信経路に LOCAL_PREF 200 などを付ける（自社のルータ）。
- インバウンド: 予備回線側の送信経路に AS_PATH を 2〜3 回プリペンド、または ISP が提供するコミュニティを付ける（ISP の仕様に合わせる）。
- 送信フィルタ: 自社の経路だけを prefix-list で許可（他社から受けた経路を出さない）。受信フィルタ: デフォルトルートだけ、または必要な範囲だけ。
- 細かい経路（/24 など）で入口を寄せる場合は、ISP 側でその長さが受け取られるかを確認する（多くの ISP は /24 より長い IPv4 を受けない）。

## 8. 確認方法
- `show ip bgp 198.51.100.0/24`: 経路ごとの属性（AS_PATH、Origin、metric（MED）、localpref、weight、valid、external/internal、best）。best の付いた経路が選ばれている。
- `show ip bgp`: 表の各列（Network、Next Hop、Metric、LocPrf、Weight、Path）と先頭の記号（*> がベスト、i が iBGP）。
- `show ip bgp neighbors X advertised-routes`（実際に送っている経路）。
- 外部から見た経路: ISP の Looking Glass、RIPE RIS などのルートコレクタ。

## 9. 図にする動作
1. アウトバウンドとインバウンドで、決める側が違うこと（自社のルータ / 相手の AS のルータ）。
2. ベストパスの順番を、1 つのプレフィックスで 2 経路を比べながら上から順に。
3. LOCAL_PREF が AS 内に伝わり、全ルータが同じ出口を選ぶ流れ。
4. プリペンドで相手の AS から見た AS_PATH の長さが変わり、入口が変わる流れ。
5. 経路リーク: フィルタがないと、ISP-A から受けた経路を ISP-B に流す。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- インバウンドを LOCAL_PREF で制御しようとする（LOCAL_PREF は自社の中だけ）。
- MED を別々の AS から受けた経路で比べられると考える。
- route-map の最後の暗黙の deny で、意図しない経路まで落とす。
- send-community を忘れ、コミュニティが ISP に届かない。

## 11. 出典
- RFC 4271 BGP-4（5 Path Attributes、9.1 Decision Process）
- RFC 1997 BGP Communities Attribute
- RFC 7454 BGP Operations and Security
- Cisco: BGP Best Path Selection Algorithm（Document ID 13753）

## 12. 教材の今の節と抜け
- 今: 基本[ベストパスの選び方 / 出ていく通信と入ってくる通信 / フィルタ]、仕組み[ベストパスの順番]、リード[マルチホームの構成]
- 抜け: 属性ごとの伝わる範囲、コミュニティ、経路リーク、show ip bgp の列の読み方、ポリシーの反映（soft clear）。
