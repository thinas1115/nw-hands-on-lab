# rt-redist: 再配布・経路フィルタ

## 1. 定義・規格
あるルーティングの情報源（スタティック、直結、別のルーティングプロトコル）の経路を、別のルーティングプロトコルに取り込んで広告すること（redistribution）。規格で決まった動作ではなく、各実装の機能（Cisco IOS では `redistribute`）。

## 2. できること・制約
- プロトコルの境界（OSPF と BGP、合併した 2 社の OSPF と EIGRP、スタティックしか持たない拠点）で、経路を相手側に伝えられる。
  - 制約: 元のメトリックは引き継がれない。取り込む側のメトリック（シードメトリック）を付け直す。
- route-map・prefix-list で、取り込む経路を絞り、タグを付けられる。
  - 制約: 2 か所以上で相互に再配布すると、経路が元のプロトコルに戻ってくるループや、遠回りの経路が選ばれる問題が起きる。

## 3. 使用例（一般的な構成）
- 構成: 本社のインターネット境界ルータ（BGP でデフォルトルートを受ける）と、社内の OSPF。拠点の一部はスタティックで本社につながる。
- 設定（境界ルータと、拠点をスタティックで持つ本社ルータ）:
  ```
  router ospf 1
   default-information originate          ! デフォルトルートを OSPF に広告（境界ルータ）
  !
  ip prefix-list STATIC-SITES permit 10.9.0.0/16
  route-map STATIC-TO-OSPF permit 10
   match ip address prefix-list STATIC-SITES
   set tag 100
  router ospf 1
   redistribute static subnets route-map STATIC-TO-OSPF
  ```
- 結果: 社内のルータには O*E2 0.0.0.0/0 と O E2 10.9.0.0/16（tag 100）が入る。route-map に一致しないスタティックは OSPF に入らない。

## 4. 導入の目的（ないと起きる問題）
- インターネットや WAN（BGP）の境界ルータだけがデフォルトルートや拠点の経路を持ち、社内（OSPF）のルータに伝わらない。
- 拠点のスタティック経路を社内に広告しないと、他の拠点からその先へ届かない。

## 5. 動作
- 取り込まれる経路は、そのルータの RIB に「その情報源の経路として」入っている経路と、そのプロトコルが有効な直結 IF のサブネット。RIB に AD の小さい別の情報源の経路が入っていると、その経路は取り込まれない。
- シードメトリック（Cisco IOS の既定）: OSPF へは 20（BGP からは 1）、タイプは E2。EIGRP・RIP へは既定値がなく、`metric` を指定しないと取り込まれない（RIP は無限大扱い）。
- Cisco IOS の古いバージョンの OSPF は、`subnets` キーワードがないとクラスフルの経路しか取り込まない（15.x 以降の一部は既定で subnets）。
- BGP の経路を IGP に再配布するとき、Cisco IOS は既定で eBGP の経路だけを取り込み、iBGP の経路は取り込まない（`bgp redistribute-internal` で変更）。
- 相互再配布のループ: プロトコル A の経路を R1 で B に再配布 → R2 で B から A に再配布し直すと、A の中で「本来の経路（例 OSPF 内部、AD 110）」と「戻ってきた経路（例 外部 EIGRP、AD 170 / OSPF E2）」が並ぶ。AD やメトリックの関係で戻ってきた経路が選ばれると、遠回りやループになる。
- 対策: 再配布するときにタグ（`set tag 100`）を付け、反対方向の再配布でそのタグを持つ経路を拒否する（`match tag 100` → deny）。再配布する点を 1 か所にする、AD を調整する。

## 6. 類似技術との違い
- 再配布と network 文: network 文は自分の IF・経路をそのプロトコルの経路として広告する。再配布は別の情報源の経路を外部経路として広告する（OSPF なら Type 5 / 7、O E2 として見える）。
- 経路フィルタ（distribute-list）と再配布時の route-map: distribute-list はプロトコルの中で受け取る・送る経路を絞る、route-map は再配布で取り込む経路を絞る。OSPF の distribute-list in は LSDB からは消さず、RIB に入れないだけ。
- デフォルトルートの広告（`default-information originate`）: 再配布ではデフォルトルートは取り込まれないため、OSPF では別のコマンドで広告する。

## 7. 適用箇所と対向で合わせる設定
- 再配布する境界ルータで、取り込む経路を prefix-list で明示し、タグを付ける。
- 2 か所以上で再配布する場合は、両方のルータでタグとフィルタを同じ規則にする。
- 取り込む側のメトリック（OSPF の E1 / E2、コスト）を、複数の境界ルータの優先順位に合わせて決める。

## 8. 確認方法
- 取り込む側の他のルータ: `show ip route 10.9.0.0`（O E2 などの情報源、[110/20]、Tag、Known via、Redistributing via）。
- `show ip ospf database external 10.9.0.0`（Advertising Router = 再配布したルータ、Metric Type、Metric、External Route Tag）。
- 境界ルータ: `show ip protocols`（Redistributing: static, bgp 65001 などの一覧）、`show route-map`（各 sequence の match / set とマッチした数）。

## 9. 図にする動作
1. 境界ルータで、BGP の経路が OSPF の外部経路（E2）になって社内へ広がる流れ。
2. RIB に入っていない経路は取り込まれない（AD の小さい別の経路があるとき）。
3. 2 か所の相互再配布で、経路が元のプロトコルに戻り、遠回り・ループになる流れ（数コマ）。
4. タグで戻ってきた経路を拒否する流れ。
5. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- EIGRP / RIP に metric なしで再配布して、経路が入らない。
- 相互再配布をフィルタなしで 2 か所に入れる。
- BGP の全経路を IGP に再配布し、IGP の経路数が限界を超える。
- 再配布したのにデフォルトルートが広がらない（default-information originate が必要）。

## 11. 出典
- Cisco IOS IP Routing: Protocol-Independent Configuration Guide（Redistribution）
- Cisco: Redistributing Routing Protocols（Document ID 8606）
- RFC 2328 OSPF Version 2, 2.3 Use of external routing information

## 12. 教材の今の節と抜け
- 今: 基本[再配布 / 相互再配布のループ / route-map で絞る]、仕組み[入る経路と付く値]、設計[再配布の設計]
- 抜け: 「再配布とは」（なぜ必要か、network 文との違い）、RIB に入っていない経路は取り込まれないこと、iBGP 経路の扱い、default-information originate、確認コマンドの出力の読み方。
