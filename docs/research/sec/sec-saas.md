# sec-saas: SaaS 向けの出口の設計（ローカルブレイクアウト・プロキシの迂回）

## 1. 定義・規格
SaaS 向けの出口の設計は、Microsoft 365 のようなクラウドのサービス（SaaS）への通信を、ほかのインターネット向けの通信と分けて扱い、拠点から直接インターネットに出す（ローカルブレイクアウト）か、本社の出口とプロキシを通すかを、宛先ごとに決めること。規格はなく、SaaS の事業者が公開する接続の指針（Microsoft 365 network connectivity principles など）と、その宛先の一覧に従って組む。

## 2. できること・制約
- 拠点から SaaS に直接出すことで、本社まで WAN を往復する遅延と、本社の回線・プロキシの負荷を減らせる。
  - 制約: 拠点ごとにインターネットの回線と、FW（または SD-WAN の装置）が要る。拠点の出口でも、宛先を絞った許可とログの取得が要る。
- 宛先の一覧（Microsoft 365 は IP Address and URL Web Service で公開）を使い、直接出す宛先だけを分けられる。
  - 制約: 一覧は変わるので、定期的に取り込み直す必要がある。宛先の多くは IP アドレスではなく URL（ドメイン）でしか示されない。
- PAC ファイルで、ブラウザごとに「この宛先は DIRECT、それ以外はプロキシ」と振り分けられる。
  - 制約: PAC ファイルに従うのは、それを読むアプリだけ。DIRECT にした宛先の IP アドレスへの通信は、出口の FW でも許可しておく必要がある。
- プロキシを通す通信には、URL のフィルタ、TLS の復号と検査（TLS Break and Inspect）、利用者の認証を掛けられる。
  - 制約: Microsoft は、Optimize と Allow の分類の宛先には TLS Break and Inspect とプロキシ認証を使わないよう求めている（互換性がない）。

## 3. 使用例（一般的な構成）
- 構成: 本社 1・拠点 20 の企業網。従来は全拠点のインターネット向けの通信を閉域網で本社に集め、本社の明示プロキシ（proxy.example.jp:8080）と FW から出していた。拠点 BR12 にインターネット回線（PPPoE）と FW を置き、Microsoft 365 の Optimize の宛先だけを拠点から直接出す。
- PAC ファイル（要点、Get-PacFile の Type 1 と同じ考え方）:
  ```
  function FindProxyForURL(url, host) {
    if (host == "outlook.office365.com" || host == "outlook.office.com")
      return "DIRECT";
    return "PROXY proxy.example.jp:8080";
  }
  ```
- 拠点の FW: 拠点の利用者のセグメントから、Optimize の分類の宛先だけを許可し、それ以外のインターネット向けは拒否。
  - Exchange Online（一覧の ID 1）: 13.107.128.0/22・40.96.0.0/13・52.96.0.0/14 などへ TCP 443・80、UDP 443。
  - Teams のメディア（一覧の ID 11）: 52.112.0.0/14・52.122.0.0/15 へ UDP 3478〜3481。この宛先は IP アドレスとポートだけで示され、URL がないので PAC では振り分けない（アプリがプロキシを通さずに UDP で送る）。拠点の DNS は、Microsoft 365 の名前を拠点の近くで解決するように拠点の出口から引く。
- 結果: Exchange Online と Teams の会議の音声・映像は拠点の回線から直接出る。そのほかの Web は従来どおり本社のプロキシを通り、URL のフィルタとログが残る。

## 4. 導入の目的（ないと起きる問題）
- 全拠点の SaaS の通信を本社に集めると、本社の回線とプロキシが混み、Teams の音声・映像が途切れる。
- 本社経由（ヘアピン）だと、遅延が増えるだけでなく、遠い場所の SaaS の入口につながることがある（Microsoft の説明: 名前の解決と出口が利用者から遠いと、近い入口が選ばれない）。
- プロキシで TLS の復号や認証をすると、SaaS のアプリが接続できない、または遅くなる。

## 5. 動作
- 宛先の分類（Microsoft 365）: 各宛先に Optimize / Allow / Default の分類と、必須（required）かどうかが付いている。
  - Optimize と Allow: 直接出すか、プロキシを通す場合も処理を迂回（bypass）する。TLS Break and Inspect とプロキシ認証は使わない。
  - Default: 一般のインターネット向けと同じ扱いでよい（プロキシを通してよい）。IP アドレスは公開されていない。
- PAC ファイル: ブラウザが URL ごとに `FindProxyForURL(url, host)` を呼び、戻り値の文字列（`DIRECT`、`PROXY host:port`）に従う。セミコロンで複数書くと、左から順に試す。
- 明示プロキシと HTTPS: ブラウザはプロキシに `CONNECT 宛先:443` を送り、2xx の応答の後はプロキシがトンネルとして中継する。プロキシが中身を見るには TLS を終端して復号する必要がある（TLS Break and Inspect）。
- ローカルブレイクアウトの経路: 拠点のルータ（または SD-WAN の装置）が、SaaS の宛先への通信だけを拠点のインターネット回線に、それ以外を WAN（本社）に送る。宛先で分ける方法は、PAC（アプリが決める）、FW や SD-WAN の宛先リスト（ネットワークが決める）のどちらか。
- DNS: 名前の解決も拠点の近くで行う。本社の DNS が本社の出口から名前を引くと、本社に近い入口のアドレスが返る。

## 6. 類似技術との違い
- ローカルブレイクアウトとスプリットトンネル: 前者は拠点の出口の分け方、後者はリモートアクセス VPN の端末で、一部の宛先だけを VPN に入れない設定。考え方（宛先で出口を分ける）は同じ。
- 明示プロキシと透過プロキシ: 明示プロキシはブラウザや PAC でプロキシを指定する。透過プロキシは経路の途中で通信を横取りし、端末に設定は要らない。
- ローカルブレイクアウトと SD-WAN: SD-WAN（wan-sdwan、サブ）は、宛先やアプリごとに WAN とインターネットの回線を選ぶ仕組みで、ローカルブレイクアウトを組む手段の 1 つ。
- FW の許可（sec-fw）との違い: FW は通すかどうかを決める。出口の設計は、どこから出すかを決める。

## 7. 適用箇所と対向で合わせる設定
- PAC ファイルで DIRECT にした宛先と、拠点の FW の許可（IP アドレス・ポート）をそろえる。片方だけ変えると、DIRECT に出た通信が FW で拒否される。
- プロキシの迂回の一覧（Optimize・Allow）と、PAC ファイルの宛先をそろえる。
- 拠点の DNS の引き先と、拠点の出口をそろえる（拠点から出すなら、名前も拠点の出口から引く）。
- 宛先の一覧の版（Web Service の version）を記録し、更新したら PAC・FW・プロキシを同じ版にする。

## 8. 確認方法
- 端末: ブラウザで使われている PAC の URL（Windows はプロキシの設定画面）、`nslookup outlook.office365.com`（返るアドレス）、`tracert -d`（拠点の出口から出ているか）。
- 拠点の FW: 許可した宛先へのセッションの数とログ（拠点の利用者 → 52.96.0.0/14 の TCP 443、52.112.0.0/14 の UDP 3478 など）。拒否のログに Microsoft 365 の宛先が出ていないか。
- 本社のプロキシ: アクセスログに、DIRECT にしたはずの宛先が残っていないか。
- 拠点のルータ: `show ip route`、PBR を使うときは `show route-map`（一致した数）。

## 9. 図にする動作
1. SaaS 向けの出口とは: 全拠点の通信を本社に集める構成（ヘアピン）と、拠点から直接出す構成の比較。
2. 宛先の分類（Optimize / Allow / Default）と、それぞれの扱い（直接・迂回・プロキシ）。
3. PAC ファイルの判定: URL ごとに FindProxyForURL が DIRECT か PROXY を返す流れ。
4. 明示プロキシの CONNECT と、TLS Break and Inspect でプロキシが TLS を終端する違い（2 コマ）。
5. DNS を本社で引くと遠い入口が返り、拠点で引くと近い入口が返る（2 コマ）。
6. PAC で DIRECT にしたが拠点の FW で許可していないため、通信が拒否される（2 コマ）。
7. 使用例の構成（3 章の本社・拠点 BR12・プロキシ・拠点の FW）。

## 10. よくある誤り
- PAC だけを変えて、拠点の FW に DIRECT の宛先の許可を入れない。
- Microsoft 365 の宛先を IP アドレスだけで扱い、URL でしか示されない宛先を落とす。
- 宛先の一覧を一度取り込んだまま更新しない。
- Optimize・Allow の宛先にプロキシの TLS 復号や認証を掛けたまま、Teams の品質の問題を回線のせいにする。
- 名前の解決を本社の DNS のままにして、拠点から出しているのに遠い入口につながる。

## 11. 出典
- Microsoft Learn「Microsoft 365 network connectivity principles」（トラフィックの識別、ローカルの DNS と出口、ヘアピンの回避、プロキシ・TLS 検査の迂回、Web Service の利用）
- Microsoft Learn「Managing Microsoft 365 endpoints」（Optimize / Allow / Default の扱い、Get-PacFile の Type 1・Type 2、DIRECT にした宛先の IP アドレスを FW で許可すること、TLS Break and Inspect とプロキシ認証は Optimize・Allow と互換性がない、SD-WAN での振り分け）
- MDN Web Docs「Proxy Auto-Configuration (PAC) file」（FindProxyForURL、DIRECT / PROXY の戻り値と左から順に試す動作、shExpMatch・dnsDomainIs・isInNet、MIME タイプ application/x-ns-proxy-autoconfig）
- MDN Web Docs「CONNECT request method」（プロキシにトンネルを頼む、2xx でトンネルに切り替わる。仕様は RFC 9110 HTTP Semantics の CONNECT）
- Microsoft Learn「Microsoft 365 URLs and IP address ranges」（ID 1 Exchange Online Optimize のアドレスとポート、ID 11 Teams Optimize の 52.112.0.0/14・52.122.0.0/15 と UDP 3478〜3481）
- 出典なし（一般的な構成として書いたもの）: 使用例の拠点数・アドレス・プロキシの名前、Teams のメディアがプロキシを通らないという整理、確認コマンドの組み合わせ、透過プロキシとスプリットトンネルとの比較の整理。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリー 3-2 の空の節）。FW のポリシーは sec-fw、NAT は sec-nat、ISP の回線は wan-isp、DNS は svc-dns にある。
- 抜け: 全部（新規）。
