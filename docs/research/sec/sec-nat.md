# sec-nat: NAT（アドレス変換）

## 1. 定義・規格
NAT（Network Address Translation）は、ルータ・FW がパケットの IP アドレス（NAPT ではポート番号も）を書き換え、変換の対応を変換表に持って戻りのパケットを元に戻す仕組み。RFC 3022（Traditional NAT）、RFC 2663（用語）、RFC 4787（UDP の動作要件）、RFC 6888（CGN の要件）。

## 2. できること・制約
- プライベートアドレス（RFC 1918）の端末がグローバルアドレスでインターネットと通信する。
  - 制約: 外から始まる通信は、静的 NAT（静的 NAPT）を設定した宛先にしか届かない。
- 動的 NAPT（Cisco の overload、PAT）で多数の端末が 1 つのグローバルアドレスを共有する。
  - 制約: 1 つのグローバルアドレスで同時に使えるポートは約 64,000（プロトコル・宛先ごと）。超えると新しいセッションを変換できない。
- 静的 NAT・静的 NAPT で、内部のサーバを外部アドレス・ポートで公開する。
  - 制約: アドレスを埋め込むプロトコル（FTP の PORT、SIP、IPsec の AH）は ALG や NAT-T が必要。

## 3. 使用例（一般的な構成）
- 構成: R1 の Gi0/0（inside）に 192.168.1.0/24、Gi0/1（outside）が 203.0.113.2/30 でプロバイダへ。端末は Gi0/1 のアドレスで動的 NAPT、Web サーバ 192.168.1.10:443 を 203.0.113.2:443 で公開。
- 設定（R1）:
  ```
  interface GigabitEthernet0/0
   ip nat inside
  interface GigabitEthernet0/1
   ip nat outside
  access-list 1 permit 192.168.1.0 0.0.0.255
  ip nat inside source list 1 interface GigabitEthernet0/1 overload
  ip nat inside source static tcp 192.168.1.10 443 interface GigabitEthernet0/1 443
  ```
- 結果: 192.168.1.20:51000 → 198.51.100.5:443 は 203.0.113.2:51000 などに変換される。外から 203.0.113.2:443 宛ては 192.168.1.10:443 に変換される。`show ip nat translations` に両方の行が出る。

## 4. 導入の目的（ないと起きる問題）
- RFC 1918 のアドレスはインターネットで経路が広告されないので、変換しないと戻りのパケットが届かない。
- IPv4 のグローバルアドレスが足りず、端末ごとに割り当てられない。

## 5. 動作
- 用語（Cisco）: inside local（内部の端末の実アドレス）、inside global（変換後の外部向けアドレス）、outside global / outside local（相手のアドレス）。
- 順序（IOS）: inside → outside 方向は、in の ACL → ルーティング → NAT（変換）→ out の ACL。outside → inside 方向は、in の ACL → NAT（変換）→ ルーティング。outside 側の in の ACL は変換前のグローバルアドレスで書く。
- 動的 NAPT: inside からの最初のパケットで変換表に行を作る（送信元アドレス:ポート ↔ 変換後アドレス:ポート）。戻りのパケットは変換表で元に戻す。表にない outside からのパケットは変換されず破棄される。
- 変換表の行のタイムアウト（IOS 既定）: TCP 24 時間（FIN/RST 後は短い）、UDP 5 分、DNS 1 分など。
- 静的 NAT: 設定した時点で変換表に常に行があり、どちらから始まる通信も変換する。
- VPN 宛ては変換しない: IPsec の対象（interesting traffic）を NAT の後のアドレスで照合するため、拠点間 VPN 宛ての通信は NAT の対象 ACL で deny して変換から外す。

## 6. 類似技術との違い
- 静的 NAT / 動的 NAT / 静的 NAPT / 動的 NAPT: アドレスだけか、ポートも変えるか、対応を固定するか通信ごとに作るか。
- NAT と FW: NAT は変換が目的で、変換表にない外からの通信が届かないのは結果。通信の許可は FW のポリシーで決める。
- NAT44 と CGN（NAT444）: プロバイダ側でもう一段 NAPT する。ポートを加入者ごとに割り当てる。
- NAT64・NPTv6: IPv6 と IPv4 の変換、IPv6 のプレフィックスだけの変換。

## 7. 適用箇所と対向で合わせる設定
- ip nat inside / outside を正しい IF に付ける（逆だと変換されない）。
- 外部アドレスが自分の IF 以外のときは、上流のルータからそのアドレス宛ての経路があるか（プロバイダの経路、プロキシ ARP）。
- 静的 NAT の公開ポートと、外側の ACL・FW のポリシーの宛先を合わせる（変換前・変換後のどちらで書くかは機器による）。
- 拠点間 VPN の対向と、NAT から外す宛先（相手拠点のプレフィックス）を合わせる。

## 8. 確認方法
- `show ip nat translations`（Pro / Inside global / Inside local / Outside local / Outside global の列。動的 NAPT は通信ごとに 1 行）。
- `show ip nat statistics`（Total active translations、Outside / Inside の IF、Hits / Misses）。
- `debug ip nat`（変換の様子。本番では対象を絞る）。
- 外部から公開サーバへ接続し、`show ip nat translations` に outside global が相手のアドレスの行が出るか。

## 9. 図にする動作
1. NAT とは: 送信元アドレスを書き換え、変換表で戻りを元に戻す。
2. 動的 NAPT で複数の端末が 1 つのアドレスを共有し、ポートで区別する変換表。
3. 静的 NAT（静的 NAPT）で外から内部サーバへ届く流れと、変換表にない外からの通信が届かない様子。
4. NAT と ACL・ルーティングの処理順（inside → outside、outside → inside）。
5. VPN 宛ての通信を NAT から外さないと IPsec の対象に一致しない例。
6. 変換表の行が足りなくなる（ポートの枯渇）様子。
7. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- inside / outside を逆に付ける、どちらかを付け忘れる。
- outside 側の ACL を変換後（内部）のアドレスで書いて許可されない。
- VPN 宛ても NAT され、トンネルに入らない。
- 公開サーバの静的 NAT を設定したが、FW・ACL で許可していない。
- 大量の端末を 1 アドレスで NAPT し、ポートが足りずに新しい接続が失敗する。

## 11. 出典
- RFC 3022 Traditional IP Network Address Translator (Traditional NAT)
- RFC 2663 IP Network Address Translator (NAT) Terminology and Considerations
- RFC 4787 NAT Behavioral Requirements for Unicast UDP
- RFC 6888 Common Requirements for Carrier-Grade NATs (CGNs)
- Cisco: NAT Order of Operation（Document ID 6209）
- Cisco IOS IP Addressing: NAT Configuration Guide（Configuring NAT for IP Address Conservation、タイムアウトの既定値）

## 12. 教材の今の節と抜け
- 今: 基本[PAT（送信元 NAT） / 静的 NAT（ポートフォワード） / NAT と ACL の処理順 / VPN 宛ては NAT から外す]、仕組み[処理の順番 / PAT の変換表]、構築[設定値と根拠 / 投入後の確認]、設計[ポートの見積もり]
- 抜け: 「NAT とは」の図、変換表にない外からの通信が届かない様子、inside local / inside global の用語と show の列の対応、タイムアウト。用語は nwdsl と同じく静的 NAT / 動的 NAT / 静的 NAPT / 動的 NAPT にそろえる（「PAT」は Cisco の別名として 1 回だけ出す）。
