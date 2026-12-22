# ip-v6: IPv6

## 1. 定義・規格
128 bit のアドレスを使う IP のバージョン 6。アドレスの構造は RFC 4291、ヘッダは RFC 8200、隣接機器の発見（ARP の代わり）は Neighbor Discovery（ND、RFC 4861、ICMPv6 を使う）、ホストのアドレス自動設定は SLAAC（RFC 4862）と DHCPv6（RFC 8415）。

## 2. できること・制約
- 1 つのサブネット（/64）に 2^64 個のアドレスがあり、アドレスの数を気にせずホストを収容でき、NAT なしでグローバルアドレスを各機器に付けられる。
  - 制約: NAT がないぶん、外から届く通信の制御は FW のステートフルなルールで行う必要がある。
- ルータの RA（Router Advertisement）で、ホストがプレフィックスとデフォルトゲートウェイを自動で取得する（SLAAC）。
  - 制約: SLAAC だけでは DNS サーバを配れない実装がある。RA の RDNSS オプション（RFC 8106）か、DHCPv6（ステートレス）で配る。
- 1 つの IF に複数のアドレス（リンクローカル、グローバル、一時アドレス）を持つ。
  - 制約: ホストのアドレスが時間で変わる（一時アドレス、RFC 8981）ので、アドレスで端末を特定するログ・ACL は IPv4 と同じ運用にならない。

## 3. 使用例（一般的な構成）
- 構成: 回線事業者から /48（2001:db8:1::/48、文書用アドレス）を割り当てられた本社。LAN はデュアルスタック。
- 割り当て: VLAN ごとに /64（VLAN 10 = 2001:db8:1:10::/64、VLAN 20 = 2001:db8:1:20::/64）。サブネット ID（4 文字目のブロック）を VLAN 番号にそろえる。
- 設定（L3 スイッチ、Cisco IOS）:
  ```
  ipv6 unicast-routing
  interface Vlan10
   ip address 10.1.10.1 255.255.255.0
   ipv6 address 2001:db8:1:10::1/64
   ipv6 nd other-config-flag      ! DNS は DHCPv6（ステートレス）で配る
   ipv6 dhcp relay destination 2001:db8:1:99::53
  ```
- 結果: PC は RA を受けて 2001:db8:1:10::/64 のアドレスを自分で作り（SLAAC）、デフォルトゲートウェイは L3 スイッチのリンクローカルアドレス（fe80::...）になる。DNS サーバのアドレスは DHCPv6 で受け取る。AAAA レコードのある宛先には IPv6、ない宛先には IPv4 で通信する。

## 4. 導入の目的（ないと起きる問題）
- IPv4 のグローバルアドレスは枯渇しており、新規に十分な数を確保できない。IPv4 だけだと CGN（キャリアグレード NAT）の配下になり、NAT テーブル・ポート数の上限、ログの保管、着信できない問題が起きる。
- 回線事業者・クラウド・モバイル網が IPv6 を前提にしているため、IPv6 で届く相手と IPv4 で届く相手が混在する。

## 5. 動作
- 表記: 16 bit × 8 を 16 進で「:」区切り。先頭の 0 は省略、連続する 0 のブロックは 1 か所だけ「::」に置き換え（RFC 5952 の推奨表記）。
- 種類（RFC 4291）: グローバルユニキャスト（2000::/3）、リンクローカル（fe80::/10、IF ごとに必ず持つ、ルータを越えない）、ユニークローカル（fc00::/7、実際は fd00::/8、RFC 4193）、マルチキャスト（ff00::/8）。ブロードキャストはない。
- インターフェース ID は 64 bit（サブネットは /64、RFC 7421）。生成方法は EUI-64（MAC から作る）、RFC 7217 の安定したランダム値（RFC 8064 で推奨）、一時アドレス（RFC 8981）。
- ND のメッセージ（ICMPv6）: RS（ホスト→ルータ、RA の要求）、RA（ルータ→ホスト、プレフィックス・ルータの寿命・M/O フラグ）、NS / NA（相手の MAC を調べる。ARP の代わり。宛先は要請ノードマルチキャスト ff02::1:ffXX:XXXX）、Redirect。
- 重複アドレス検出（DAD）: アドレスを使う前に、そのアドレス宛の NS を送り、応答があれば使わない。
- RA の M フラグ = 1: アドレスを DHCPv6 で取る。O フラグ = 1: アドレス以外（DNS など）を DHCPv6 で取る。A フラグ（プレフィックス情報内）= 1: SLAAC でアドレスを作る。
- デフォルトゲートウェイは RA を送ったルータのリンクローカルアドレスになる。
- ICMPv6 は ND と PMTUD（Packet Too Big）に必須。ICMPv6 を全部止めると通信できない（RFC 4890）。

## 6. 類似技術との違い
- ARP（IPv4）と ND の NS/NA: 目的は同じ（IP から MAC を調べる）。ARP はブロードキャスト、NS は要請ノードマルチキャスト。
- DHCP（IPv4）と SLAAC / DHCPv6: IPv4 はデフォルトゲートウェイを DHCP で配る。IPv6 はデフォルトゲートウェイを RA でしか配らない（DHCPv6 にゲートウェイのオプションはない）。
- デュアルスタックとトンネル・変換（NAT64/DNS64、464XLAT、DS-Lite）: デュアルスタックは両方のアドレスを持つ。変換・トンネルは片方しか持たない網で、もう片方の通信を通す方式。
- ユニークローカル（fd00::/8）と IPv4 のプライベートアドレス: 外に出ないアドレスという点は同じだが、IPv6 ではグローバルアドレスと併用でき、NAT を前提にしない。

## 7. 適用箇所と対向で合わせる設定
- ルータの LAN 側 IF: `ipv6 address 2001:db8:1:10::1/64`、RA を出す（Cisco IOS は `ipv6 unicast-routing` で RA を送信）。サブネットは /64 にそろえる（/64 以外では SLAAC が動かない）。
- RA の M/O フラグと DHCPv6 サーバの設定をそろえる。M=1 で DHCPv6 サーバがないと、アドレスが付かない端末が出る。
- ルータ間リンク: /64 か /127（RFC 6164）。両端でそろえる。
- FW・ACL: IPv4 と同じポリシーを IPv6 にも入れる。ICMPv6 の ND と Packet Too Big は許可する。
- 割り当ての単位: 拠点に /48 か /56（RFC 6177）、VLAN ごとに /64。

## 8. 確認方法
- ルータ: `show ipv6 interface brief`（リンクローカルとグローバル）、`show ipv6 neighbors`（NS/NA で学習した MAC、状態 REACH/STALE）、`show ipv6 route`、`show ipv6 interface Gi0/0`（RA の送信間隔、M/O フラグ、Hosts use stateless autoconfig）。
- Windows: `ipconfig /all`（一時 IPv6 アドレス、リンクローカル、デフォルトゲートウェイが fe80:: で始まる）、`netsh interface ipv6 show neighbors`。
- Linux: `ip -6 addr`（scope global / link、temporary）、`ip -6 route`（default via fe80::...）、`ip -6 neigh`。

## 9. 図にする動作
1. 128 bit の構造（グローバルルーティングプレフィックス / サブネット ID / インターフェース ID）と省略表記。
2. SLAAC の流れ（RS → RA → アドレス生成 → DAD → 使用開始）を順に。
3. NS/NA と ARP の比較（ブロードキャストと要請ノードマルチキャストの宛先の違い）。
4. M/O フラグの組み合わせと、端末がどこから何を取るか。
5. デュアルスタックの端末が、DNS の AAAA / A の応答で IPv6 か IPv4 を選ぶ流れ。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。
7. IPv6 とは: IPv4（プライベートアドレスと NAT）との比較。

## 10. よくある誤り
- IPv4 の感覚で /64 より長いプレフィックスを LAN に使い、SLAAC が動かない。
- ICMPv6 を全部 deny して、ND・PMTUD が止まる。
- IPv4 の FW ポリシーだけ入れて、IPv6 が素通しになる（ホストは IPv6 を優先して使う、RFC 6724）。
- IPv6 の経路・FW が途中で止まっていると、端末は IPv6 の接続を待ってから IPv4 に切り替える（RFC 8305）ので、「遅い」という症状になる。
- RA Guard を入れずに、誤った RA（家庭用ルータなど）で端末のゲートウェイが変わる。

## 11. 出典
- RFC 8200 Internet Protocol, Version 6 (IPv6) Specification
- RFC 4291 IP Version 6 Addressing Architecture
- RFC 5952 A Recommendation for IPv6 Address Text Representation
- RFC 4861 Neighbor Discovery for IP version 6
- RFC 4862 IPv6 Stateless Address Autoconfiguration
- RFC 8415 Dynamic Host Configuration Protocol for IPv6 (DHCPv6)
- RFC 8106 IPv6 Router Advertisement Options for DNS Configuration
- RFC 4193 Unique Local IPv6 Unicast Addresses
- RFC 7217 / RFC 8064 / RFC 8981（インターフェース ID の生成）
- RFC 7421 Analysis of the 64-bit Boundary in IPv6 Addressing
- RFC 6164 Using 127-Bit IPv6 Prefixes on Inter-Router Links
- RFC 6177 IPv6 Address Assignment to End Sites
- RFC 4890 Recommendations for Filtering ICMPv6 Messages in Firewalls
- RFC 6724 Default Address Selection for IPv6
- RFC 8305 Happy Eyeballs Version 2: Better Connectivity Using Concurrency
- RFC 6105 IPv6 Router Advertisement Guard

## 12. 教材の今の節と抜け
- 今: 基本[アドレスの形 / アドレスの種類 / SLAAC と RA / デュアルスタック]、仕組み[IPv6 ヘッダ / 近隣探索のメッセージ]、リード[導入方式と割り当て]
- 抜け: 「IPv6 とは」（IPv4 枯渇と CGN の問題）、M/O フラグと DHCPv6、DAD、ICMPv6 を止めたときの障害、RA Guard、確認コマンドの出力の読み方。
