# ops-api: NETCONF / RESTCONF・YANG・JSON

## 1. 定義・規格
NETCONF と RESTCONF は、機器の設定と状態を、CLI の文字列ではなく決まった構造のデータとして読み書きするプロトコル。データの構造は YANG のモデルで決まる。
- NETCONF（RFC 6241）: XML で書いた RPC を SSH で送る。SSH のサブシステム「netconf」、TCP 830（RFC 6242）。
- RESTCONF（RFC 8040）: HTTP のメソッド（GET・POST・PUT・PATCH・DELETE）で YANG のデータを扱う。TLS が必須で、HTTP のままでは使わない（2.1 節）。データは XML か JSON（`application/yang-data+xml`、`application/yang-data+json`）。
- YANG（RFC 7950）: 設定データ・状態データ・RPC・通知を定義するデータモデリング言語。
- JSON（RFC 8259）: RESTCONF の応答や自動化のツールで使うデータの書き方（オブジェクト `{}`、配列 `[]`、文字列・数値・真偽値）。

## 2. できること・制約
- スクリプトから設定と状態を構造のあるデータで取れるので、`show` の出力を文字列で解析しなくてよい。
  - 制約: 機器がそのデータの YANG モデルに対応している必要がある。対応するモデルは機種・OS の版で違う。
- NETCONF の candidate データストアを使える機器では、変更を candidate に書き、`commit` で running に反映する。`discard-changes` で取り消せる（RFC 6241 8.3 節）。
  - 制約: candidate は機器が対応している場合だけ（capability で確認する）。Cisco IOS XE では running に直接書くことが多い（出典なし）。
- edit-config で `rollback-on-error` を指定すると、途中でエラーになった変更を元に戻せる（7.2 節、capability が要る）。
- 制約: API の認証情報は CLI と同じ権限を持つ。管理セグメントからだけ許可する（sec-harden）。

## 3. 使用例（一般的な構成）
- 構成: 管理セグメントの自動化サーバ 10.0.99.30 から、本社のコアスイッチ CORE1（管理 IP 10.0.99.1、Cisco IOS XE）の IF の一覧を RESTCONF で取る。
- 機器の設定（Cisco の文書の形）:
  ```
  username netops privilege 15 secret <パスワード>
  ip http secure-server
  restconf
  netconf-yang
  ```
- 要求: `GET https://10.0.99.1/restconf/data/ietf-interfaces:interfaces`、ヘッダ `Accept: application/yang-data+json`。
- 応答（JSON の例。値は使用例用）:
  ```json
  {
    "ietf-interfaces:interfaces": {
      "interface": [
        { "name": "GigabitEthernet1/0/1", "description": "To ACC-1F", "enabled": true },
        { "name": "GigabitEthernet1/0/2", "description": "To ACC-2F", "enabled": false }
      ]
    }
  }
  ```
- 結果: スクリプトは `interface` の配列を順に見て、`enabled` が `false` の IF を一覧にできる。

## 4. 導入の目的（ないと起きる問題）
- `show` の出力を文字列で解析するスクリプトは、OS の版で出力の形が変わると動かなくなる。
- 台数の多い設定変更を CLI のコピー＆ペーストで行うと、途中で止まった機器の状態が分からない。
- 状態の収集（IF の状態、カウンタ）を人が CLI で行うと、台数に比例して時間がかかる。

## 5. 動作
- NETCONF の層（RFC 6241 1.2 節）: Secure Transport（SSH）、Messages（`<rpc>`・`<rpc-reply>`）、Operations（get、get-config、edit-config など）、Content（YANG のデータ）。
- セッションの開始: 両側が capability（対応する機能とモデル）を交換する（8.1 節）。
- RPC: `<rpc message-id="101">` で送り、同じ message-id の `<rpc-reply>` が返る。成功は `<ok/>`、失敗は `<rpc-error>`（4 章）。要求は順に処理される。
- 主な操作（7 章）: `get-config`（設定）、`get`（設定と状態）、`edit-config`（operation は merge が既定、replace・create・delete・remove）、`lock` / `unlock`。
- データストア: running は常にある。candidate（8.3 節）と startup（8.7 節）は capability で示す。
- RESTCONF（RFC 8040）: ルートは `/.well-known/host-meta` で探し、通常は `/restconf`。データは `{+restconf}/data/<モジュール>:<コンテナ>`。GET は get / get-config、POST は作成、PUT・PATCH・DELETE は edit-config に対応する（4 章）。応答の例: 204 No Content、400、401、404、409（ロックされている）。
- YANG（RFC 7950）: module の中に container（まとまり）、list（key で区別する複数の要素）、leaf（1 つの値）。`config false` は状態データ、`config true` は設定データ。

## 6. 類似技術との違い
- NETCONF と RESTCONF: NETCONF は SSH と XML で、ロックや candidate がある。RESTCONF は HTTPS で、XML か JSON。どちらも YANG のデータを扱う。
- NETCONF と SNMP（ops-monitor）: SNMP は主に状態の取得（MIB）に使い、設定の変更は機器ごとの MIB に頼る。NETCONF は設定と状態の両方を YANG で扱う（出典なし）。
- API と CLI の自動化（Ansible の CLI モジュール、ops-auto）: CLI の自動化はコマンドの文字列を送り、出力を文字列で受ける。API はデータで受ける。
- YANG と JSON・XML: YANG はデータの構造（モデル）。JSON と XML は、そのデータを送るときの書き方。

## 7. 適用箇所と対向で合わせる設定
- 機器: `netconf-yang`（NETCONF、TCP 830。SSH は自動で有効になる、Cisco の文書）、`restconf` と `ip http secure-server`（RESTCONF、443）、権限 15 のユーザか AAA。
- 自動化サーバと機器の間の FW・ACL: TCP 830 と 443。管理セグメントからだけ。
- 自動化サーバ: 機器の証明書の確認（RFC 8040 2.3 節はクライアントが証明書を確かめることを必須にしている）。

## 8. 確認方法
- 自動化サーバから: `ssh -p 830 netops@10.0.99.1 -s netconf` で hello（capability の一覧）が返るか（出典なし）。RESTCONF は GET の応答のステータスコード（200・401・404）。
- 機器: `show running-config | include netconf|restconf`、`show netconf-yang sessions`（Cisco IOS XE のコマンド名、出力は確かめていない。出典なし）。
- JSON の応答: 期待したキー（`ietf-interfaces:interfaces` → `interface` → `name`・`enabled`）があるか。

## 9. 図にする動作
1. API とは: CLI の文字列と、構造のあるデータ（JSON）の違い（同じ IF の情報、2 コマ）。
2. YANG のモデルとデータ: module・container・list（key）・leaf と、JSON の対応。
3. NETCONF の流れ: SSH 830 で接続、hello で capability、`<rpc>` と `<rpc-reply>`。
4. candidate と running: edit-config で candidate に書き、commit で running に反映（前後 2 コマ）。
5. RESTCONF: HTTP のメソッドと NETCONF の操作の対応、URL の組み立て。
6. JSON の読み方: オブジェクト・配列・値と、スクリプトで取り出すキー。
7. 使用例の構成（3 章の自動化サーバ・CORE1）。

## 10. よくある誤り
- `restconf` だけを設定し、`ip http secure-server` がないので接続できない。
- 権限 15 のないユーザで接続し、401 になる。
- 機器が対応していない YANG モデルの URL を指定し、404 になる。
- JSON の配列（`interface` の `[]`）を 1 つのオブジェクトとして扱い、スクリプトが最初の 1 つしか見ない。
- candidate に書いただけで commit せず、running に反映されていない。
- 自動化サーバで機器の証明書の確認を無効にしたまま運用する。

## 11. 出典
- RFC 6241 Network Configuration Protocol (NETCONF)（1.2 節 層、4 章 RPC と message-id・ok・rpc-error、5.1 節 running、7 章 操作と edit-config の operation、8 章 capability・candidate・commit・discard-changes・rollback-on-error・startup）
- RFC 6242 Using the NETCONF Protocol over Secure Shell (SSH)（サブシステム netconf、TCP 830）
- RFC 8040 RESTCONF Protocol（2 章 TLS 必須・443・証明書の確認、3 章 ルートの探索・メディアタイプ・data のパス、4 章 メソッドと NETCONF の操作の対応、ステータスコード）
- RFC 7950 The YANG 1.1 Data Modeling Language（module・container・list と key・leaf、config true / false）
- Cisco DevNet: RESTCONF の User Guide（`restconf`、`ip http secure-server`、権限 15 のユーザ）、NETCONF の User Guide（`netconf-yang`、830 と SSH、SSH が自動で有効になる）
- 出典なし（一般的な構成として書いたもの）: 使用例の値と JSON の例、Cisco IOS XE で running に直接書くことが多いこと、SNMP との違い、`ssh -s netconf` での確認、`show netconf-yang sessions`。RFC 8259（JSON）は本文を確かめていない。

## 12. 教材の今の節と抜け
- 今: スキル表にない（スキルツリーのサブ「自動化・容量」の空の節）。Ansible の自動化は ops-auto、SNMP は ops-monitor にある。
- 抜け: 全部（新規）。
