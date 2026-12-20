# svc-ntp: NTP

## 1. 定義・規格
NTP（Network Time Protocol）は、ネットワーク上の時刻サーバと時刻を交換し、往復の遅延を差し引いて、機器の時計をサーバの時刻に合わせるプロトコル。NTPv4 は RFC 5905。UDP 123。

## 2. できること・制約
- 複数の機器の時計をミリ秒単位でそろえ、ログ・証明書・認証（Kerberos など）の時刻を一致させる。
  - 制約: 行きと帰りの遅延が違う（非対称な経路）と、その差の半分だけずれが残る。
- stratum（基準時計からの段数）で階層を作り、上位のサーバから順に時刻を配る。
  - 制約: stratum 16 は同期していない状態を示し、配布元として使われない。
- 複数のサーバから時刻を得て、外れたサーバを除外する。
  - 制約: サーバが 2 台だと、どちらが正しいか判定できない（3 台以上を推奨）。

## 3. 使用例（一般的な構成）
- 構成: 社内の NTP サーバ 2 台（10.9.0.123、10.9.0.124）がインターネットの公開 NTP（stratum 1〜2）に同期し、全機器はこの 2 台＋もう 1 台（10.9.0.125）を参照する。
- 設定（ルータ R1）:
  ```
  ntp server 10.9.0.123 prefer
  ntp server 10.9.0.124
  ntp server 10.9.0.125
  clock timezone JST 9 0
  ```
- 結果: R1 は 3 台から時刻を得て、`show ntp status` が Clock is synchronized, stratum 3 になる。ログの時刻が全機器でそろう。

## 4. 導入の目的（ないと起きる問題）
- 機器ごとに時計がずれていると、障害の時刻でログを突き合わせても、どの機器で何が先に起きたかが分からない。
- 証明書の有効期間の判定や、時刻を使う認証（Kerberos は既定で 5 分のずれまで）が失敗する。

## 5. 動作
- 4 つのタイムスタンプ: T1（クライアントが送信）、T2（サーバが受信）、T3（サーバが送信）、T4（クライアントが受信）。
- 遅延 δ = (T4 − T1) − (T3 − T2)、ずれ θ = ((T2 − T1) + (T3 − T4)) / 2。往復の遅延が対称と仮定してずれを求める。
- ポーリング間隔は 64 秒（minpoll 6）から 1024 秒（maxpoll 10）の間で変わる。
- 時計の合わせ方: ずれが小さい（128 ms 未満）ときは時計の進み方を少しずつ変えて合わせ（slew）、大きいときは一度に合わせる（step）。ずれが 1000 秒を超えると、多くの実装は合わせない（panic threshold）。
- stratum: 原子時計・GPS が stratum 0、それに直接つながるサーバが 1、そこから同期したものが 2…。
- 選択: 複数のサーバの時刻を比べ、外れ値のサーバ（falseticker）を除き、残りから同期先（sys.peer）を選ぶ。

## 6. 類似技術との違い
- NTP と SNTP: SNTP は NTP の簡易版で、選択やフィルタの仕組みを省く（端末向け）。
- NTP と PTP（IEEE 1588）: PTP はハードウェアのタイムスタンプでマイクロ秒〜ナノ秒単位で合わせる（放送・金融・通信設備）。
- 時刻とタイムゾーン: NTP は UTC を配る。表示の時差は機器の clock timezone で設定する。

## 7. 適用箇所と対向で合わせる設定
- すべての NW 機器・サーバが同じ NTP サーバ群を参照する。
- 途中の FW・ACL で UDP 123 を許可する。NTP の認証を使うなら鍵番号と鍵を合わせる。
- タイムゾーンとサマータイムの設定を機器間で合わせる（ログは UTC で残す運用もある）。

## 8. 確認方法
- `show ntp status`（Clock is synchronized / unsynchronized、stratum、reference、clock offset、root delay）。
- `show ntp associations`（address、ref clock、st、when、poll、reach、delay、offset、disp。先頭の * が同期先、+ が候補、- が除外）。
- reach は直近 8 回の応答を 8 進数で表す（377 = 8 回すべて応答）。
- `show clock detail`（時刻と Time source is NTP）。

## 9. 図にする動作
1. NTP とは: 機器が NTP サーバと時刻を交換し、時計をそろえる。
2. stratum の階層（stratum 0 の基準時計 → 1 → 2 → 3）。
3. 4 つのタイムスタンプと、遅延・ずれの計算。
4. 時刻がずれた機器のログを突き合わせたときに、順序が逆に見える例。
5. show ntp associations の * + - と reach の読み方。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- NTP サーバを 1 台だけ参照し、そのサーバのずれをそのまま受ける。
- FW で UDP 123 を止めていて、ずっと unsynchronized のまま。
- タイムゾーンの設定が機器で違い、ログの時刻が 9 時間ずれて見える。
- 時計が大きくずれた機器で、NTP が時刻を合わせない（panic threshold）。

## 11. 出典
- RFC 5905 Network Time Protocol Version 4: Protocol and Algorithms Specification
- RFC 8633 Network Time Protocol Best Current Practices
- Cisco IOS Network Management Configuration Guide: Basic System Management（NTP）

## 12. 教材の今の節と抜け
- 今: 基本[stratum / 時刻のずれで困ること / 同期の確認]、仕組み[4 つのタイムスタンプ / ずれと遅延の計算 / 時計の合わせ方]、設計[時刻の配り方]
- 抜け: 「NTP とは」の図、show ntp associations の * + - と reach の読み方。
