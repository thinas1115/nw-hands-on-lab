# l1-media: ケーブル・光・トランシーバ

## 1. 定義・規格
L1（物理層）の伝送媒体と、その送受信部品。UTP は 2 本ずつより合わせた銅の導体（ツイストペア）4 対で電気信号を送り、光ファイバは光で送る。トランシーバ（SFP・SFP+・SFP28・QSFP+・QSFP28 など）は、スイッチのポートに挿して電気信号と光信号を変換するモジュール。規格は IEEE 802.3（1000BASE-T、10GBASE-SR/LR など）、ANSI/TIA-568（UTP のカテゴリ）、SFF・MSA（モジュールの形状）。

## 2. できること・制約
- UTP: 安価で施工が容易。PoE で給電できる。
  - 制約: 最大 100 m（チャネル長）。カテゴリで速度の上限が決まる（Cat5e で 1G、Cat6A で 10G を 100 m）。
- マルチモードファイバ（MMF、コア 50 µm、OM3/OM4）: 短距離向けで、モジュールが安価（850 nm の VCSEL）。
  - 制約: 10GBASE-SR で OM3 300 m、OM4 400 m まで。速度が上がるほど距離が短くなる。
- シングルモードファイバ（SMF、コア約 9 µm、OS2）: 長距離（10GBASE-LR で 10 km、ER で 40 km）。
  - 制約: モジュールが高い。MMF 用のモジュールと組み合わせられない。
- トランシーバで、同じポートに必要な媒体・距離のモジュールを選べる。
  - 制約: 機種が対応するモジュール（ベンダの互換リスト）でないと、`err-disabled`（gbic-invalid）になる機種がある。

## 3. 使用例（一般的な構成）
- 構成: フロアのアクセス SW（1F-SW1）と、同じ建物のコア SW（CORE1）を 10G で接続。距離 150 m、既設は OM4 の MMF、LC コネクタ。
- 選定: 両端に 10GBASE-SR の SFP+（850 nm）。OM4 で 400 m まで届く。コア SW 同士のビル間（3 km）は SMF と 10GBASE-LR（1310 nm）。
- 確認: 取り付け後に `show interfaces Te1/1/1 transceiver` で Rx パワーが受信感度より十分大きいこと（例: Tx −2.3 dBm、Rx −3.1 dBm）。

## 4. 導入の目的（ないと起きる問題）
- 媒体とモジュールの組み合わせを誤ると、リンクが up しない（SR と LR の対向、MMF に LR を挿すなど）。
- 距離・損失を見積もらないと、リンクは up しても受信パワーが不足し、CRC エラーやリンクの up/down を繰り返す。
- 送信と受信を逆につなぐと（Tx-Tx）、リンクが up しない。

## 5. 動作
- 光は送信（Tx）と受信（Rx）で 2 本のファイバを使う（デュプレックス LC）。片側の Tx を対向の Rx につなぐ（クロス）。BiDi モジュールは 1 本で波長を分けて送受信する。
- 損失の見積もり（パワーバジェット）: 送信パワーの最小値 − 受信感度 = 使える損失。ファイバの損失（SMF 1310 nm で約 0.35 dB/km、MMF 850 nm で約 3 dB/km）＋コネクタ 1 か所あたり約 0.5 dB の合計が、使える損失より小さければ届く。
- DOM（Digital Optical Monitoring、SFF-8472）: モジュールが温度・電圧・Tx/Rx パワーを測り、機器から読める。閾値（High/Low の Alarm と Warning）もモジュールが持つ。
- モジュールを挿すと、機器はモジュールの EEPROM から種類（10GBASE-SR など）・ベンダ・シリアルを読み、ポートの速度を決める。

## 6. 類似技術との違い
- SFP（1G）・SFP+（10G）・SFP28（25G）は同じ形状で速度が違う。QSFP+（40G）・QSFP28（100G）は 4 レーンを 1 つのモジュールにしたもの。
- SR と LR: 波長（850 nm / 1310 nm）とファイバ（MMF / SMF）が違う。同じ 10G でも対向は同じ種類にする。
- DAC（Direct Attach Cable）: モジュールとケーブルが一体の銅ケーブル。ラック内の数 m の接続に使う。
- UTP のカテゴリと PoE: カテゴリは伝送性能、PoE（IEEE 802.3af/at/bt）は給電の規格。

## 7. 適用箇所と対向で合わせる設定
- 両端のモジュールの種類（SR と SR、LR と LR）、ファイバの種類（MMF / SMF）、コネクタ（LC / SC）をそろえる。
- 速度: SFP+ ポートに SFP（1G）を挿したとき、機種によっては `speed 1000` の設定が要る。
- パッチパネルをまたぐ配線では、Tx/Rx の向き（A-B の極性）を両端でそろえる。

## 8. 確認方法
- `show inventory`（モジュールの PID・シリアル）、`show interfaces status`（Type 欄に 10GBase-SR など）。
- `show interfaces Te1/1/1 transceiver detail`（Temperature・Voltage・Tx Power・Rx Power と、High/Low の Alarm・Warning の閾値）。
- `show interfaces Te1/1/1`（`line protocol is up`、input errors・CRC）。
- 光パワーメータで Rx を直接測る。OTDR で、ファイバのどの距離で損失が大きいかを測る。

## 9. 図にする動作
1. リンクを作る部品（ポート・モジュール・コネクタ・パッチパネル・ファイバ）の並び。
2. MMF と SMF のコアの太さと、届く距離の違い。
3. Tx と Rx をクロスでつなぐ（正しい接続と、Tx-Tx で up しない接続）。
4. パワーバジェット: 送信パワーから、ファイバとコネクタの損失を引いて受信感度と比べる。
5. DOM の値（Tx・Rx と閾値）を `show interfaces transceiver` のどこで読むか。
6. モジュールの組み合わせの誤り（SR と LR、MMF に LR）でリンクが up しない例。
7. 使用例の構成（3 章のフロア SW とコア SW、ビル間）。

## 10. よくある誤り
- SR と LR を対向で使う、MMF に LR を挿す。
- Tx/Rx を逆につなぐ。パッチパネルで極性が入れ替わっていることに気づかない。
- コネクタの汚れで損失が増える（清掃せずに挿す）。
- 互換リストにないモジュールを挿し、err-disabled になる。

## 11. 出典
- IEEE 802.3（Clause 52 10GBASE-SR/LR/ER、Clause 40 1000BASE-T）
- ANSI/TIA-568.2-D（UTP カテゴリ）、ISO/IEC 11801（OM3/OM4/OS2）
- SFF-8472 Management Interface for SFP+（DOM）
- Cisco: Cisco 10GBASE SFP+ Modules Data Sheet（距離・送信パワー・受信感度）
- Cisco: Digital Optical Monitoring の設定と確認（show interfaces transceiver）

## 12. 教材の今の節と抜け
- 今: 基本[リンクを作る部品 / ケーブルの種類と届く距離 / モジュールとファイバの組み合わせ / 光の損失（パワーバジェット） / 取り付けた後の確認]、mech[FEC とは]、ops[FEC のカウンタ]
- 抜け: 「〇〇とは」の導入、Tx/Rx のクロスの図、DOM の値を出力のどこで読むか、組み合わせ誤りで up しない例、使用例。
