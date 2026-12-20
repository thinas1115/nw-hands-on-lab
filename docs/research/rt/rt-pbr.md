# rt-pbr: ポリシーベースルーティング

## 1. 定義・規格
宛先 IP アドレス以外の条件（送信元アドレス、プロトコル、ポート番号、パケット長など）で、パケットの転送先を決める機能（Policy-Based Routing）。受信 IF に route-map を適用し、条件に一致したパケットだけ、経路表とは別に指定したネクストホップへ送る。各メーカーの機能で、規格はない。

## 2. できること・制約
- 特定の送信元（例 ゲスト VLAN）や用途（例 バックアップの通信）だけを、別の回線に送る。
  - 制約: 一致しなかったパケットは通常の経路表で転送される。
- 受信 IF に適用するので、そのルータを通るパケットの往路だけに効く。
  - 制約: 戻りの通信には効かない。戻りが別の経路を通る（非対称）と、途中の FW でセッションが一致せず廃棄されることがある。
- ネクストホップの到達性を確認して、届かないときは別のネクストホップか通常の経路に戻せる。
  - 制約: 確認しない設定（`set ip next-hop` だけ）では、ネクストホップの先の障害を検知しない。IF が up でネクストホップが ARP で解決できる限り送り続ける。

## 3. 使用例（一般的な構成）
- 構成: 拠点ルータに閉域網（社内向け、既定の経路）とインターネット回線。ゲスト VLAN 50（10.1.50.0/24）の通信だけを、宛先によらずインターネット回線に送る。
- 設定:
  ```
  ip access-list extended GUEST
   permit ip 10.1.50.0 0.0.0.255 any
  route-map PBR-GUEST permit 10
   match ip address GUEST
   set ip next-hop verify-availability 203.0.113.1 10 track 2
  interface Vlan50
   ip policy route-map PBR-GUEST
  ```
- 結果: ゲストの通信は、社内宛（10.0.0.0/8）であってもインターネット回線へ送られ、閉域網には入らない（インターネット側で NAT され、社内には届かない）。他の VLAN の通信は経路表どおり。track 2 が Down になると、ゲストの通信も経路表どおりに戻る（廃棄したい場合は別に ACL で止める）。

## 4. 導入の目的（ないと起きる問題）
- 経路表は宛先しか見ないので、「ゲストの通信はインターネット回線へ、社内の通信は閉域網へ」のような分け方ができない。
- 2 本の回線を用途で使い分けたいとき、宛先が同じ（インターネット）だと経路では分けられない。

## 5. 動作（Cisco IOS）
- `ip policy route-map PBR` を受信 IF に設定する。ルータ自身が送るパケットに適用するには `ip local policy route-map`。
- route-map を sequence の小さい順に評価し、`match ip address`（ACL）に一致した最初の sequence の `set` を適用する。どの sequence にも一致しない、または deny の sequence に一致したパケットは、通常の経路表で転送される（廃棄されない）。
- set の種類:
  - `set ip next-hop A`: 経路表より先に A へ送る。A が直結で到達できないときは通常の転送に戻る。
  - `set ip default next-hop A`: 経路表に明示的な経路がない（デフォルトルートしかない）宛先だけ A へ送る。
  - `set ip next-hop verify-availability A 10 track 1`: track が Up のときだけ A を使い、Down なら次のネクストホップか通常の転送。
  - `set interface`、`set ip next-hop recursive`（直結でないネクストホップ）。
- ハードウェアで転送する L3 スイッチでは、PBR も TCAM に入る。TCAM の容量を超えると、ソフトウェア処理になるか適用されない（機種による）。

## 6. 類似技術との違い
- PBR と経路（スタティック・BGP）: 経路は宛先だけで決め、全パケットに効く。PBR は条件に一致したパケットだけ。
- PBR と VRF（rt-vrf）: VRF は経路表そのものを分ける（IF 単位）。PBR は 1 つの経路表の中で例外を作る。用途が恒常的に分かれる場合は VRF のほうが管理しやすい。
- PBR と SD-WAN のアプリケーションルーティング: SD-WAN は回線の品質を測って自動で選ぶ。PBR は固定の条件と track だけ。

## 7. 適用箇所と対向で合わせる設定
- 適用するのは、分けたい通信が最初に入ってくるルータの受信 IF（端末側の VLAN IF など）。
- 戻りの経路: PBR で送った回線から戻ってくるように、相手側（または NAT）を設計する。インターネット回線なら、その回線の NAT アドレスで出せば戻りも同じ回線になる。
- track の宛先は、その回線を通ってしか届かないアドレスにする。

## 8. 確認方法
- `show route-map PBR`（sequence ごとの match / set と、Policy routing matches: 1234 packets, 98765 bytes の一致数）。
- `show ip policy`（どの IF にどの route-map が適用されているか）。
- `debug ip policy`（パケットごとの判定。本番では ACL で絞る）。
- `show track 1`（verify-availability の track の状態）。
- 実際の経路: 対象の送信元から `traceroute`。

## 9. 図にする動作
1. 宛先が同じ 2 つの通信が、送信元の違いで別の回線に出る。
2. route-map の評価順と、一致しなかったパケットが通常の経路表に戻る流れ。
3. set ip next-hop と set ip default next-hop の違い（経路表に明示的な経路があるとき）。
4. 戻りの通信が別の回線を通り、FW で廃棄される非対称の例。
5. verify-availability と track で、回線の障害時に通常の経路へ戻る流れ。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- 送信 IF に ip policy を設定する（効かない）。
- ACL の deny で「PBR しない」ことを指定したつもりが、route-map の permit / deny と ACL の permit / deny の関係を取り違える。
- ルータ自身の通信（管理・ping）に PBR が効かないことを忘れる（local policy が必要）。
- 戻りの経路を考えずに使い、非対称で通信できない。

## 11. 出典
- Cisco IOS IP Routing: Protocol-Independent Configuration Guide（Policy-Based Routing）
- Cisco: Understand the Policy Based Routing Commands / set ip next-hop と set ip default next-hop（Document ID 47121）
- Cisco IOS XE: PBR Next-Hop Verify Availability

## 12. 教材の今の節と抜け
- 今: 基本[宛先以外で出口を変える / 設定の形]、仕組み[評価の順番]
- 抜け: 「PBR とは」（経路表との違い）、set ip next-hop と default next-hop の違い、一致しない通信は通常転送、往路だけに効くこと（非対称）、local policy、verify-availability と track。
