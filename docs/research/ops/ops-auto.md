# ops-auto: 自動化（Python / Ansible）

## 1. 定義・規格
NW の自動化は、機器への設定投入や情報収集を、スクリプトやツールから多数の機器に対して同じ手順で実行すること。接続は SSH の CLI、NETCONF（RFC 6241、SSH 上で XML、ポート 830）、RESTCONF（RFC 8040、HTTPS）を使い、データの形は YANG（RFC 7950）で定義される。代表的なツールは Ansible、Python のライブラリ（Netmiko、NAPALM、ncclient）。

## 2. できること・制約
- 多数の機器から同じ情報（バージョン、IF の状態、設定の一部）を集め、表にする。
  - 制約: CLI の出力は人が読む形なので、項目を取り出すには解析（TextFSM など）が必要。
- 同じ設定を多数の機器に投入する。
  - 制約: 誤った設定も全台に一斉に入る。少数の機器で試してから広げる。
- Ansible の --check と --diff で、投入前に変わる行を確かめる。
  - 制約: check モードに対応していないモジュールもある。
- NETCONF の candidate と commit で、複数の変更をまとめて反映し、失敗したら全体を取り消す。
  - 制約: candidate データストアに対応していない機器もある。

## 3. 使用例（一般的な構成）
- 構成: 管理サーバ（10.9.0.40）の Ansible から、拠点のスイッチ ACC1〜ACC20 に SSH で接続する。インベントリにグループ access を定義する。
- プレイブック（抜粋）:
  ```yaml
  - hosts: access
    gather_facts: no
    tasks:
      - cisco.ios.ios_ntp_global:
          config:
            servers:
              - server: 10.9.0.123
        state: merged
  ```
- 実行: `ansible-playbook ntp.yml --limit ACC1 --check --diff` で差分を確かめ、ACC1 で実行・確認後、`--limit access` で残りに広げる。
- 結果: 20 台に同じ NTP サーバの設定が入り、変更のあった機器は changed、すでに同じ設定の機器は ok と表示される。

## 4. 導入の目的（ないと起きる問題）
- 多数の機器への同じ作業を手で行い、打ち間違いや対象の漏れが起きる。
- 全機器の情報を 1 台ずつ集めるのに時間がかかり、棚卸しや調査が遅れる。
- 機器ごとに設定のばらつきが残り、障害時の切り分けが難しくなる。

## 5. 動作
- Ansible: 管理サーバからインベントリの機器に SSH で接続し、プレイブックのタスクを順に実行する。機器にエージェントは不要（ネットワーク機器は connection: network_cli）。
- 冪等性: resource モジュール（ios_vlans、ios_ntp_global など）は今の設定と比べて差があるときだけ変更し、結果を changed / ok で返す。state は merged（足す）、replaced（その項目を置き換え）、overridden（全体を置き換え）、deleted。
- NETCONF: SSH で接続し hello で能力（capabilities）を交換、<get-config>・<edit-config>（target: candidate）・<commit> の RPC を送る。commit で running に反映する。
- データストア: running（動作中）、candidate（反映前の候補）、startup（起動時）。

## 6. 類似技術との違い
- CLI のスクリプト（Netmiko）と NETCONF / RESTCONF: CLI は人向けの出力を解析する。NETCONF / RESTCONF は構造化データ（XML / JSON）で読み書きする。
- Ansible と Python: Ansible は YAML で手順を書き、モジュールが冪等性を持つ。Python は自由に書けるが、冪等性やエラー処理を自分で作る。
- 自動化と構成管理ツール: 構成管理ツールは設定の取得と差分の記録が中心、自動化は投入まで行う。

## 7. 適用箇所と対向で合わせる設定
- 機器側で SSH（または NETCONF: netconf-yang）を有効にし、自動化用のアカウントと権限を用意する。
- 管理サーバからの SSH（TCP 22）・NETCONF（TCP 830）を、機器の管理 ACL と途中の FW で許可する。
- インベントリの機器名・アドレス・OS 種別（ansible_network_os）を台帳と合わせる。

## 8. 確認方法
- Ansible の実行結果の PLAY RECAP（ok / changed / unreachable / failed の数）。
- `--check --diff` の出力（+ と − の行）。
- 機器側で `show running-config | include ntp` など、投入した設定が入ったか。

## 9. 図にする動作
1. 自動化とは: 管理サーバから多数の機器に同じ手順を実行する。
2. Ansible の構成（インベントリ・プレイブック・モジュール、SSH で接続）。
3. 冪等性: 同じプレイブックを 2 回実行したときの changed と ok。
4. 少数で試してから広げる流れ（--check → 1 台 → 全台）。
5. NETCONF の candidate → commit の流れ。
6. 使用例の構成（3 章の機器・アドレス・設定の結果）。

## 10. よくある誤り
- --limit を付け忘れ、試すつもりのプレイブックを全台に実行する。
- command モジュールで設定を投入し、毎回 changed になって差分が分からない。
- 機器ごとの例外（他と違う設定）をインベントリに反映しておらず、上書きで消す。
- 自動化用アカウントのパスワードを平文でリポジトリに置く（Ansible Vault を使う）。

## 11. 出典
- RFC 6241 Network Configuration Protocol (NETCONF)
- RFC 8040 RESTCONF Protocol
- RFC 7950 The YANG 1.1 Data Modeling Language
- Ansible Documentation: Network Automation / cisco.ios collection

## 12. 教材の今の節と抜け
- 今: 基本[Ansible の構成 / 安全に流す手順 / まずは情報収集から]、仕組み[NETCONF のやり取り / データストア]
- 抜け: 「自動化とは」の図、冪等性（changed と ok）、使用例の構成。
