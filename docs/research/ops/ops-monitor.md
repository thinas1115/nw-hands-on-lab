# ops-monitor: 監視（SNMP / 冗長性監視）

## 1. 定義・規格
NW 監視は、監視サーバが機器の応答・状態・統計値を定期的に取得し、しきい値を超えたときや機器から通知を受けたときに運用者へ知らせる仕組み。主な手段は ICMP（ping）、SNMP（SNMPv2c は RFC 3416、SNMPv3 は RFC 3411〜3418）、syslog。インターフェースの統計は IF-MIB（RFC 2863）。

## 2. できること・制約
- ping による死活監視: 機器・IF のアドレスに応答があるかを確かめる。
  - 制約: 応答がない理由（機器停止・経路断・ACL）は区別できない。エラーの増加や利用率の上昇は分からない。
- SNMP のポーリング（Get / GetBulk）: 監視サーバが一定間隔で値を取得し、利用率・エラー数・CPU・温度の推移を残す。
  - 制約: ポーリング間隔より短い変化（数秒のマイクロバースト）は平均に埋もれる。5 分間隔が一般的。
- SNMP の Trap / Inform: 機器が状態の変化（linkDown など）をその場で監視サーバへ送る。
  - 制約: Trap は UDP で応答がなく、届かなくても機器は再送しない。Inform は応答を待って再送する。
- 冗長性監視: LAG メンバ・冗長ペアの片系・電源やファンの片系の停止を検知する。
  - 制約: 冗長構成では通信が止まらないため、利用者からの連絡は来ない。監視項目に入れないと検知できない。

## 3. 使用例（一般的な構成）
- 構成: 監視サーバ NMS（10.9.0.10）が全機器を SNMPv3 で 5 分ごとにポーリングし、機器は Trap を NMS に送る。対象はコアスイッチ CORE1。
- 設定（CORE1）:
  ```
  snmp-server group NMS v3 priv
  snmp-server user nmsuser NMS v3 auth sha <鍵> priv aes 128 <鍵>
  snmp-server host 10.9.0.10 version 3 priv nmsuser
  snmp-server enable traps snmp linkdown linkup
  ```
- 結果: NMS は CORE1 の ifHCInOctets を 5 分ごとに取得して利用率のグラフを作る。Po1 のメンバ Gi1/0/1 が切れると linkDown の Trap が届き、Po1 は通信を続けたまま「冗長の欠損」として通知される。

## 4. 導入の目的（ないと起きる問題）
- 障害を利用者からの連絡で初めて知り、対応の開始が遅れる。
- 冗長構成の片系の故障に気付かず、もう片系が故障したときに全断になる。
- 利用率・エラーの増加を見ていないので、輻輳や光レベル低下による障害を予防できない。

## 5. 動作
- SNMP のポーリング: マネージャ（監視サーバ）から UDP 161 へ Get / GetNext / GetBulk、エージェント（機器）が Response を返す。
- Trap / Inform: エージェントから UDP 162 へ送る。Inform はマネージャの Response を待ち、届かなければ再送する。
- 値は OID で指定する（例: ifHCInOctets は 1.3.6.1.2.1.31.1.1.1.6）。カウンタは累計値なので、利用率は 2 回の取得値の差 ÷ 間隔 × 8 ÷ 回線速度で求める。
- Counter32（ifInOctets）は 10G の回線では約 3.4 秒で最大値（2^32 − 1）を超えて 0 に戻る（カウンタの折り返し）ため、高速 IF は 64 bit の ifHC 系を使う。
- SNMPv3 のセキュリティレベル: noAuthNoPriv / authNoPriv / authPriv（認証と暗号化）。v1 / v2c はコミュニティ名を平文で送る。
- しきい値: 監視サーバ側で「n 回連続で超えたら通知」と判定し、一時的な値で通知しない。
- Trap は 1 回送るだけで確認応答がなく、届いたかを送信側は知らない。ifIndex は起動時に割り当てるので、固定する設定（ifIndex persistence）がなければ再起動で変わることがある（Cisco Catalyst 9000 SNMP Configuration Guide）。

## 6. 類似技術との違い
- ポーリングと Trap: ポーリングは値の推移、Trap は状態変化の即時通知。両方を組み合わせる。
- SNMP とストリーミングテレメトリ（gNMI / gRPC）: テレメトリは機器から秒単位で値を送り続ける（プッシュ）。短い変化も見えるが、対応する機器と収集基盤が必要。
- 死活監視とサービス監視: ping が通ってもアプリの通信が通るとは限らない。HTTP 応答や IP SLA で通信そのものを確かめる。

## 7. 適用箇所と対向で合わせる設定
- 機器と監視サーバで、SNMP のバージョン・コミュニティ名（v2c）またはユーザ名・認証方式・暗号方式・鍵（v3）を合わせる。
- 機器の ACL（snmp-server の access-list）と途中の FW で、監視サーバからの UDP 161、機器からの UDP 162 を許可する。
- 監視サーバの監視項目に、LAG メンバ・電源・ファン・HSRP 状態など冗長の各要素を登録する。

## 8. 確認方法
- 機器: `show snmp user`（ユーザとグループ）、`show snmp host`（Trap の送信先）、`show snmp`（SNMP packets input / output、Unknown community name の数）。
- 監視サーバ: `snmpwalk -v3 -l authPriv -u nmsuser ... 10.1.0.1 ifHCInOctets` で値が取れるか。
- 冗長の欠損: `show etherchannel summary` で Po1 のメンバのフラグ（P = バンドル中、D = down）。

## 9. 図にする動作
1. 監視とは: 監視サーバが機器から値を取り、異常を運用者に通知する。
2. ポーリング（UDP 161、Get → Response）と Trap（UDP 162、機器から送信）の向きの違い。
3. カウンタの 2 回の取得値から利用率を計算する。
4. 冗長の欠損: LAG メンバが 1 本切れても通信は続くが、監視で検知する。
5. しきい値の判定（n 回連続で超えたら通知）と通知先の振り分け。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。
7. 監視サーバの Get と、機器からの Trap の向き。
8. OID の階層と、1 つの値を指定した snmpget の結果。

## 10. よくある誤り
- 10G の IF を ifInOctets（32 bit）で取り、カウンタの折り返しで利用率がおかしくなる。
- Trap を受けるだけで、ポーリングをしていない（Trap が届かないと何も分からない）。
- 冗長ペアの片系だけを監視対象にし、もう片系の停止に気付かない。
- しきい値が低すぎて通知が多く、重要な通知が見落とされる。

## 11. 出典
- RFC 3411 An Architecture for Describing SNMP Management Frameworks
- RFC 3416 Version 2 of the Protocol Operations for SNMP
- RFC 2863 The Interfaces Group MIB
- Cisco IOS Network Management Configuration Guide: SNMP
- Cisco Catalyst 9000 Management Configuration Guide: Simple Network Management Protocol（マネージャ・エージェント・MIB、Trap と Inform、ifIndex）

## 12. 教材の今の節と抜け
- 今: 基本[監視の 3 つの手段 / 冗長の欠損 / しきい値と通知]、仕組み[SNMP のメッセージ / カウンタと帯域]、設計[監視の対象と場所]
- 抜け: 「監視とは」の図、使用例の構成。
