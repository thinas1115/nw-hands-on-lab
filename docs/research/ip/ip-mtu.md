# ip-mtu: MTU と TCP MSS の調整（PPPoE・IPsec・GRE）

## 1. 定義・規格
MTU（Maximum Transmission Unit）は、IF が一度に送れる IP パケットの最大長（Ethernet で 1500 バイト）。TCP の MSS（Maximum Segment Size）は、TCP のデータ部分の最大長で、接続の開始（SYN）で相手に伝える（IPv4・オプションなしで MTU − 40）。PPPoE・IPsec・GRE はパケットにヘッダを足すので、その区間の MTU が 1500 より小さくなる。経路上の最小の MTU を送信元が知る仕組みが PMTUD（RFC 1191、ICMP Type 3 Code 4）で、これが働かないときのために、ルータで MTU と MSS を調整する（Cisco「Resolve IPv4 Fragmentation, MTU, MSS, and PMTUD Issues with GRE and IPsec」）。

## 2. できること・制約
- ルータの IF の `ip mtu` で、その IF から出す IP パケットの最大長を決める。
  - 制約: 大きいパケットはルータでフラグメント（分割）するか、DF ビットがあれば破棄して ICMP を返す。フラグメントはルータの負荷と、受信側での再構成の負荷になる。
- `ip tcp adjust-mss` で、通過する TCP の SYN の MSS を書き換え、TCP のパケットが最初から小さくなるようにする。
  - 制約: TCP だけに効く。UDP（大きい DNS の応答、一部の VPN、映像）には効かない。
- PMTUD で、送信元が経路の最小の MTU に合わせる。
  - 制約: ICMP の Type 3 Code 4 が途中の FW・ACL で遮断されると働かない。

## 3. 使用例（一般的な構成）
- 構成: 拠点ルータ BR-R12 がフレッツの PPPoE（MTU 1454）でインターネットに出て、本社と IPsec の VPN（VTI、rt-tunnel）を張る。拠点の PC（MTU 1500）から本社のファイルサーバへ SMB でコピーする。
- 設定（BR-R12、要点）:
  ```
  interface Dialer1
   ip mtu 1454
   ip tcp adjust-mss 1414
  interface Tunnel1
   ip mtu 1400
   ip tcp adjust-mss 1360
  ```
- 結果: PC と本社のサーバが SYN で 1460 を伝えても、BR-R12 が 1360 に書き換えるので、TCP のパケットは 1400 バイト以下で送られ、フラグメントも破棄も起きない。

## 4. 導入の目的（ないと起きる問題）
- ping（小さいパケット）と TCP の接続の開始は通るのに、データの大きいパケットだけ届かない。Web のページが途中で止まる、ファイルのコピーが始まらない、メールの添付だけ送れない（PMTU ブラックホール）。
- ルータでフラグメントが多発し、CPU 使用率が上がって全体の通信が遅くなる。
- VPN を追加した区間だけ、特定のアプリケーションが使えない。

## 5. 動作
- 各ヘッダの大きさ（IPv4）:
  - PPPoE: PPPoE 6 + PPP 2 = 8 バイト。MRU は 1492 以下（RFC 2516）。フレッツの IPv4 は 1454（NTT 東日本 インタフェース資料）。
  - GRE: 外側の IP 20 + GRE 4 = 24 バイト（Cisco の文書）。
  - IPsec（ESP、トンネルモード）: 外側の IP・ESP ヘッダ・パディング・認証で、Cisco の文書の例では 52 バイト、最大で約 58 バイト。
  - GRE + IPsec: Cisco の文書は、よくある組み合わせを含む値として `ip mtu 1400` を推奨している。
- MSS = MTU − 40（IPv4 ヘッダ 20 + TCP ヘッダ 20）。`ip mtu 1400` なら `ip tcp adjust-mss 1360`、PPPoE の 1454 なら 1414。
- `ip tcp adjust-mss` の動作: その IF を通る TCP の SYN（行き・帰りとも）の MSS オプションが設定値より大きければ、設定値に書き換える（Cisco の文書）。端末はその値でセグメントを作る。
- PMTUD（RFC 1191）: 送信元が DF ビットを付けて送る。MTU を超える IF に当たったルータはパケットを破棄し、ICMP Type 3 Code 4（Fragmentation needed and DF set、次のホップの MTU 入り）を送信元に返す。送信元は MTU を下げて送り直す。この ICMP が遮断されると、送信元は同じ大きさで再送を続ける。
- GRE と DF: Cisco IOS は既定では GRE のパケットに PMTUD を行わない。`tunnel path-mtu-discovery` で、内側の DF ビットを外側にコピーする（Cisco の文書）。

## 6. 類似技術との違い
- MTU と MSS: MTU は IP パケット全体の上限（L3）、MSS は TCP のデータ部分の上限（L4）。MSS は MTU − 40。
- IF の MTU（`mtu`）と IP の MTU（`ip mtu`）: `mtu` は L2 のフレームのペイロードの上限、`ip mtu` は IP パケットの上限。トンネルや Dialer の調整は `ip mtu` で行う。
- フレームのサイズ（1518 バイト）と MTU（1500 バイト）: フレームには Ethernet ヘッダ 14 と FCS 4 が付く。
- フラグメントと MSS の調整: フラグメントは届いた後に分割する（負荷が高い）。MSS の調整は最初から小さく送らせる（TCP だけ）。

## 7. 適用箇所と対向で合わせる設定
- PPPoE の Dialer、GRE・VTI のトンネル IF、IPsec の出力 IF。トンネルの両端で同じ `ip mtu` にする。
- `ip tcp adjust-mss` は行き・帰りの SYN に効くので、片側のルータに入れれば足りるが、両端に入れるのが一般的。
- FW・ACL で ICMP Type 3 Code 4 を遮断しない（sec-fw、sec-acl）。
- OSPF をトンネルの上で使うときは、両端の IP MTU を合わせる（DBD の MTU 不一致で隣接が止まる、rt-ospf-adj）。

## 8. 確認方法
- PC で `ping -f -l 1472 <宛先>`（Windows、DF 付きで 1472 + 28 = 1500）。`Packet needs to be fragmented but DF set.` が返れば途中の MTU が小さい。サイズを下げて通る最大を探す（1426 で通れば経路の MTU は 1454）。
- ルータで `show interfaces Tunnel1 | include MTU`、`show ip interface Tunnel1 | include MTU`（IP の MTU の値）。
- `show running-config interface Dialer1`（`ip mtu`・`ip tcp adjust-mss` の行）。
- パケットキャプチャで SYN の Options の `Maximum segment size`（ルータの前後で値が変わる）、ICMP Type 3 Code 4 の有無、同じセグメントの再送（ops-capture）。

## 9. 図にする動作
1. MTU と MSS とは: 1500 = IP 20 + TCP 20 + データ 1460 のパケットの中の位置。
2. PPPoE・GRE・IPsec のヘッダが付いて、トンネルの中に入れられる大きさが減る（3 つを並べる）。
3. DF 付きの大きいパケットが破棄され、ICMP Fragmentation needed が返って送信元が小さくする流れ（PMTUD）。
4. ICMP が FW で遮断されて、同じ大きさの再送が続く流れ（PMTU ブラックホール）。
5. `ip tcp adjust-mss` が SYN の MSS を 1460 から 1360 に書き換える流れ。
6. `ping -f -l` で経路の MTU を探す手順。
7. 使用例の構成（3 章の PPPoE + VTI）。

## 10. よくある誤り
- `ip mtu` と同じ値を `ip tcp adjust-mss` に入れる（MSS は MTU − 40）。
- `ip tcp adjust-mss` だけで、UDP の大きいパケットの問題も直ると思う。
- ICMP をすべて FW で遮断して、PMTUD が動かなくなる。
- ping（32 バイト）が通るので MTU の問題を見逃す。
- トンネルの片側だけ `ip mtu` を変えて、OSPF の隣接が ExStart で止まる。

## 11. 出典
- Cisco: Resolve IPv4 Fragmentation, MTU, MSS, and PMTUD Issues with GRE and IPsec（Document ID 25885。GRE 24 バイト、IPsec のオーバーヘッド、`ip mtu 1400` の推奨、`ip tcp adjust-mss` が SYN の MSS を下げる、`tunnel path-mtu-discovery`、ICMP が遮断されると PMTUD が働かない）
- RFC 1191 Path MTU Discovery、RFC 792（ICMP Type 3 Code 4）
- RFC 879 / RFC 6691（TCP の MSS は IP と TCP のヘッダを除いた大きさ）
- RFC 2516（PPPoE の MRU 1492）、NTT 東日本「IP 通信網サービスのインタフェース」第三分冊（フレッツの IPv4 の MTU 1454）
- 出典なし（一般的な構成として書いたもの）: PPPoE の Dialer で 1414 にする値（1454 − 40 の計算）、`ping -f -l` で探す手順の例と Windows の表示 `Packet needs to be fragmented but DF set.`、`mtu` と `ip mtu` の違い。

## 12. 教材の今の節と抜け
- 今: base-model に MTU と MSS の関係、PMTUD の流れがある。課題 capture-tcp-mtu-blackhole（キャプチャで調べる）がある。
- 抜け: PPPoE・GRE・IPsec の大きさの比較、`ip tcp adjust-mss` の動作、`ping -f -l` の探し方、トンネルの両端でそろえる値。
