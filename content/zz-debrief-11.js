// 解説: content/11-ops-ext.js
NW.setDebriefs({
  'ntp-log-timestamp': {
    why: `<p>スイッチの時計は電源を入れ直すと初期値（多くの機種で 1993 年 3 月 1 日など）から始まり、NTP サーバと同期して初めて正しい時刻になります。IOS は時刻が信頼できないとき、ログの時刻の先頭に <code>*</code> を付けます。今回は NTP サーバのアドレスが 10.0.0.<b>132</b>（正しくは 123）と打ち間違えられていて、一度も同期できていません。</p>
<div class="calc">show ntp associations の読み方
  ~10.0.0.132  .INIT.  st 16  reach 0   ~ = 設定したサーバ、.INIT. = まだ初期化中、st 16 = 同期不能、reach 0 = 応答なし
  *~10.0.0.123 st 2   reach 377         * = 同期先として選ばれている
reach は直近 8 回の応答を 1 ビットずつ並べた 8 進数
  377(8) = 11111111(2) → 8 回すべて応答あり、0 → 1 回も応答なし、376 → 直近 1 回だけ失敗</div>`,
    qa: [
      `<b>設問1（状態の確認）</b> 正解は「* は未同期の印」「NTP サーバが 10.0.0.132 で台帳と違う」「reach が 0」の 3 つです。タイムゾーンは <code>clock timezone JST 9 0</code> で設定されていて、ログにも JST と表示されています。`,
      `<b>設問2（修正と確認）</b> <code>no ntp server 10.0.0.132</code> と <code>ntp server 10.0.0.123</code> を入れ、<code>show ntp status</code> で synchronized、<code>show ntp associations</code> で * が付くことを確認して保存します。同期まで数分かかることがあります。誤ったサーバを残しておくと、応答のないサーバへの問い合わせが続き、監査でも指摘されます。`,
      `<b>設問3（時刻同期が必要な理由）</b> 正解は「複数機器のログを時系列で突き合わせて、障害の順序や原因を特定するため」です。性能や設定の保存、SNMP の動作とは直接関係しません。証明書の有効期限の判定や、Kerberos などの認証も時刻がずれると失敗します。`,
    ],
    field: `<ol><li>構築時の標準設定に NTP（2 台以上）、タイムゾーン、<code>service timestamps log datetime msec localtime show-timezone</code> を入れます。</li>
<li>ログの時刻に * が付いていたら、まず <code>show ntp associations</code> で reach と同期状態を確認します。</li>
<li>reach 0 なら、アドレスの誤り、経路、ACL（UDP 123）、NTP の送信元 IF（<code>ntp source</code>）を確認します。</li>
<li>定期的なコンフィグ監査で、全機器の NTP 設定と同期状態をまとめて確認します。</li></ol>`,
    pit: [
      `<code>clock set</code> で手動で時刻を合わせて終わりにする。再起動やずれで、また合わなくなります。`,
      `NTP サーバを 1 台だけ指定する。そのサーバが止まると全機器が同期を失います。`,
      `NTP サーバ側の ACL で、新しい機器の管理アドレスを許可し忘れる。`,
    ],
    ref: `<ul><li><code>show clock</code>、<code>show ntp status</code>、<code>show ntp associations</code></li>
<li><code>ntp server</code>、<code>ntp source Vlan99</code>、<code>clock timezone JST 9 0</code>、<code>service timestamps log datetime msec localtime show-timezone</code></li>
<li>RFC 5905（NTPv4、stratum 16 = 未同期）</li></ul>`,
  },

  'post-check-compare': {
    why: `<p>作業の前後に同じコマンドで状態を取り、比べて差分があれば原因を確かめる、というのが作業完了の判断の基本です。OS 更新のような「変わってよいもの（OS バージョン、稼働時間）」がある作業でも、IF の状態や経路数、冗長の状態は変わってはいけません。</p>
<div class="calc">作業前                                   作業後
Gi1/0/3  a-full a-1000                     a-half a-100    ← 速度・duplex が変わった
Gi1/0/11 SRV-PRINT01 connected             （行がない）     ← connected でなくなった
ospf 1 ... 3456 / Total ... 5120           同じ
Vl10 Active / Vl20 Standby                 同じ
"| include connected" で絞っているので、notconnect になった行は「消える」形で現れる</div>
<p>a-half a-100 は、オートネゴシエーションの結果 100M 半二重になったという意味です。ケーブルの芯線不良やポートの不良で 1000M のネゴが成立しないときによく起きます。</p>`,
    qa: [
      `<b>設問1（差分の読み取り）</b> 正解は「Gi1/0/3 が 100M 半二重になった」「Gi1/0/11 が connected の一覧から消えた」の 2 つです。OSPF の経路数（24 と 3456）と HSRP の状態は作業前と同じです。`,
      `<b>設問2（判定）</b> 正解は「NG（または要対応）。差分の原因を確認し、解消するか影響なしと説明できるまで完了にしない」です。経路と HSRP が同じでも、ACC-SW03 配下の利用者は 100M 半二重で遅くなり、プリンタサーバは使えない可能性があります。「再起動後は速度が変わることがある」は、変わった理由を説明していません。`,
      `<b>設問3（差分が出たときの対応）</b> 作業責任者に報告 → 詳細を確認して原因を切り分け → 対処または切り戻し → もう一度事後確認 → 作業報告書に記録、の順です。報告より先に自分で対処を始めると、作業枠や判断の責任があいまいになります。`,
    ],
    field: `<ol><li>手順書に事前・事後確認のコマンドを固定で書き、同じコマンドを同じ順序で取ります。</li>
<li>取得したテキストは diff ツール（WinMerge、<code>diff</code>、エディタの比較機能）で比べます。目で追うと 1 行の違いを見落とします。</li>
<li>「変わってよいもの」と「変わってはいけないもの」を事前に決めておきます。</li>
<li>差分があれば、<code>show interfaces Gi1/0/3</code>（エラーカウンタ）、<code>show logging</code>（リンクのダウン/アップ）で原因を確認します。</li></ol>`,
    pit: [
      `<code>| include connected</code> で絞った出力では、notconnect になったポートは「行が消える」だけなので気付きにくい。`,
      `経路数や HSRP など目立つ項目だけ比べて、IF の速度・duplex を見ない。`,
      `作業前の記録を取り忘れ、差分が作業によるものか元からかを判断できない。`,
    ],
    ref: `<ul><li><code>show interfaces status</code>、<code>show ip route summary</code>、<code>show standby brief</code>、<code>show version</code>、<code>show inventory</code></li>
<li>diff ツール: WinMerge、<code>diff -u before.txt after.txt</code></li></ul>`,
  },

  'hsrp-preempt-missing': {
    why: `<p>HSRP は既定では preempt（優先度が高い側がアクティブを奪い返す動作）をしません。CORE-SW01 が再起動している間に CORE-SW02 がアクティブになり、CORE-SW01 が戻ってきても、preempt が無いので CORE-SW02 がアクティブのままです。</p>
<p>一方、STP のルートブリッジは CORE-SW01 のままなので、アクセススイッチからの L2 の経路は CORE-SW01 を向いています。端末から GW（仮想 IP）へのフレームは CORE-SW01 に届き、Po1 を渡って CORE-SW02 でルーティングされます。L2 の経路と L3 の出口がずれると、コア間リンクに余計なトラフィックが流れます。</p>
<div class="calc">Po1 の使用率  修正前 約 1.7 Gbps（in 1,712,000,000 bps）→ 修正後 約 42 Mbps
端末 → ACC → CORE-SW01（STP ルート）→ Po1 → CORE-SW02（HSRP アクティブ）→ 上流
preempt delay minimum 60 → 起動後 60 秒は奪わない（OSPF・STP・アップリンクの収束待ち）</div>`,
    qa: [
      `<b>設問1（原因）</b> 正解は「CORE-SW01 に preempt が無い」です。<code>show standby brief</code> の P 列が空です。プライオリティは 110 で CORE-SW02 の 100 より高く、バージョンも v2 で揃っています。Vlan10 がダウンしていれば Standby にもなりません。`,
      `<b>設問2（Po1 の使用率）</b> 正解は「STP のルートは CORE-SW01 なので、端末 → GW の通信が CORE-SW01 を経由して Po1 を渡る」です。HSRP の hello は数 kbps で、使用率には影響しません。CORE-SW02 の性能や ARP の量とも関係ありません。`,
      `<b>設問3（修正）</b> <code>standby 10 preempt delay minimum 60</code> を入れ、<code>show standby brief</code> で CORE-SW01 が Active になったことを確認して保存します。delay を付けないと、次回の再起動直後に経路が無いまま奪い返し、通信が一時的に途切れます。`,
    ],
    field: `<ol><li>FHRP の設計では、preempt を戻したい側に設定し、delay で収束を待つようにします。</li>
<li>VLAN ごとに HSRP のアクティブと STP のルートを同じ機器に揃えます。</li>
<li>保守作業の事後確認に <code>show standby brief</code> を入れ、作業前とアクティブが同じかを比べます。</li>
<li>コア間リンクの使用率の急増は、L2 と L3 のずれ（今回）やループのサインとして監視します。</li></ol>`,
    pit: [
      `preempt を入れずに運用し、再起動のたびにアクティブが入れ替わる。`,
      `preempt delay を付けず、起動直後に奪い返してブラックホールを作る。`,
      `HSRP だけ揃えて STP のルートを揃えない（またはその逆）。`,
    ],
    ref: `<ul><li><code>show standby brief</code>、<code>show spanning-tree vlan 10</code>、<code>show interfaces Po1</code></li>
<li><code>standby 10 preempt delay minimum 60</code>、<code>spanning-tree vlan 10 root primary</code></li>
<li>RFC 2281（HSRP）</li></ul>`,
  },

  'archive-diff-rollback': {
    why: `<p>IOS の archive 機能を有効にすると、設定の保存時や一定間隔で設定ファイルを自動で残し、<code>log config</code> で「誰が・いつ・どのコマンドを入れたか」も記録できます。2 つの設定ファイルの差分は <code>show archive config differences</code> で出せます。</p>
<div class="calc">archive log（昨夜 ope03 が削除した行）
  no 30 permit udp ... host 10.0.5.20 eq snmp
  no 40 permit tcp ... host 10.0.5.20 eq 9100   ← プリンタの RAW 印刷
  no 60 permit tcp ... host 10.0.9.9 eq telnet
ログ  %SEC-6-IPACCESSLOGP: denied tcp 10.30.0.41(49152) -> 10.0.5.20(9100)
→ 9100 番を許可していた 40 行目が消え、70 行目の deny ip any any log で落ちている</div>
<p><code>configure replace</code> は設定全体を指定したファイルの状態に置き換えるので、整理で正しく消した行（telnet 許可など）まで戻ります。今回のように「1 行だけ戻す」なら、その行を元の番号で入れ直すのが安全です。</p>`,
    qa: [
      `<b>設問1（変更内容の特定）</b> 削除されたのは 30（SNMP）、40（TCP 9100）、60（telnet）の 3 行です。50（TCP 515 / LPR）は残っています。印刷ジョブが届かないのは、プリンタが RAW 印刷（9100）を使っているためです。`,
      `<b>設問2（必要な行だけ戻す）</b> <code>ip access-list extended VLAN30-IN</code> → <code>40 permit tcp 10.30.0.0 0.0.0.255 host 10.0.5.20 eq 9100</code> を元の番号で入れ、マッチ数が増えることを確認して保存します。番号を省略すると末尾（80）に入り、70 の deny の後ろになって効きません。SNMP（30）はプリンタの状態監視に使われている可能性があるので、印刷担当に確認するよう報告に書きます。`,
      `<b>設問3（再発防止）</b> 正解は「削除前に各行のヒット数・ログを確認し、利用者に使用有無を確認する。事後の疎通確認も行う」です。行番号の付け直しは見た目の整理で、原因と関係ありません。昼間に作業しても、確認不足なら同じことが起きます。`,
    ],
    field: `<ol><li>全機器で archive と log config を有効にしておきます（<code>path</code>、<code>write-memory</code>、<code>time-period</code>、<code>log config</code> / <code>logging enable</code> / <code>hidekeys</code>）。</li>
<li>「昨夜の作業のあとから」という申告では、まず archive log で変更内容を確認し、症状と結び付く変更を探します。</li>
<li>deny ログ（<code>show logging | include SEC-6</code>）で、どの通信がどの ACL で落ちているかを確定します。</li>
<li>切り戻しは必要な部分だけにし、どの行を戻してどの行を戻さないかを報告に残します。</li></ol>`,
    pit: [
      `<code>configure replace</code> で丸ごと戻し、正しい変更まで取り消す。`,
      `行番号を付けずに戻して、deny の後ろに追加する。`,
      `ヒット数を見ずに「不要」と判断して行を消す。`,
    ],
    ref: `<ul><li><code>show archive</code>、<code>show archive log config all</code>、<code>show archive config differences A B</code>、<code>configure replace</code></li>
<li><code>archive</code> / <code>log config</code> / <code>logging enable</code> / <code>hidekeys</code></li>
<li>プリンタのポート: RAW 9100、LPR 515、IPP 631</li></ul>`,
  },

  'ssh-hardening': {
    why: `<p>リモートから管理アクセスの設定を変えるときは、「今つながっている手段を止める前に、新しい手段で入れることを確かめる」のが基本です。SSH は RSA 鍵が無いと有効にならないので、鍵を作る前に <code>transport input ssh</code> を入れると、telnet も SSH も使えない状態になります。今の telnet セッションが切れた時点で、リモートからは誰も入れず、現地でコンソール接続が必要になります。</p>
<div class="calc">締め出される順序   transport input ssh（鍵なし）→ telnet 不可・SSH 不可 → セッション切断で現地対応
安全な順序        鍵生成 → 別セッションで SSH 確認 → access-class → transport input ssh → SSH で入り直して確認 → 保存
access-class MGMT-ONLY: 10.99.0.0/24 permit、その他 deny log
  自分の送信元 10.99.0.15 が許可に入っているかを、適用前に確認する</div>`,
    qa: [
      `<b>設問1（作業順序）</b> SSH 有効化（鍵生成）→ 新しい端末から SSH ログイン確認（telnet は残す）→ access-class 適用 → transport input ssh → SSH で入り直して確認してから保存、の順です。保存を最後にしておけば、万一締め出されても再起動で元の設定に戻せる余地が残ります（現地で電源を入れ直す必要はあります）。`,
      `<b>設問2（設定）</b> <code>crypto key generate rsa modulus 2048</code>、<code>ip ssh version 2</code>、VTY 0 4 と 5 15 の両方に <code>access-class MGMT-ONLY in</code> と <code>transport input ssh</code> を入れます。1024 ビット以下の鍵は現在は弱いとされます。鍵の生成にはホスト名とドメイン名（<code>ip domain-name</code>）が必要です。`,
      `<b>設問3（ハードニングの追加項目）</b> 4 つとも確認します。SNMPv3 化と public の削除、enable secret（type 8/9）の使用、HTTP サーバや外部向け CDP の停止、ログイン失敗の記録とロックアウト。テンプレート化して全機器で揃えます。`,
    ],
    field: `<ol><li>リモートで管理アクセスを変える作業では、作業前にコンソールで入れる手段（現地の人、コンソールサーバ）を確保しておきます。</li>
<li>保険として <code>reload in 10</code>（10 分後に再起動、保存していない設定は戻る）を使う方法もあります。うまくいったら <code>reload cancel</code> します。</li>
<li>新しい手段の確認は、今のセッションを残したまま別の端末・別のセッションで行います。</li>
<li>VTY の範囲（0 4 / 5 15、機種によって 0 15 や 0 98）を確認し、全部に同じ設定を入れます。</li></ol>`,
    pit: [
      `鍵を作る前に telnet を止める。`,
      `access-class の ACL に自分の送信元が入っていない。`,
      `vty 0 4 だけ設定し、5 15 から telnet できる穴が残る。`,
      `確認前に保存して、締め出された状態を固定してしまう。`,
    ],
    ref: `<ul><li><code>show ip ssh</code>、<code>show users</code>、<code>show crypto key mypubkey rsa</code>、<code>show running-config | section line vty</code></li>
<li><code>ip domain-name</code>、<code>crypto key generate rsa modulus 2048</code>、<code>ip ssh version 2</code>、<code>transport input ssh</code>、<code>access-class X in</code>、<code>reload in 10</code></li>
<li>RFC 4253（SSH トランスポート）、CIS Benchmark（Cisco IOS）</li></ul>`,
  },

  'ansible-playbook-review': {
    why: `<p>自動化は、正しい変更も誤った変更も一瞬で全台に広げます。特に VTY の ACL は、誤ると全台の管理アクセスを失う変更です。安全に使うには、変更内容を事前に見えるようにすること（冪等なモジュールと --check --diff）、少しずつ展開して失敗したら止まること（serial と max_fail_percentage）、元に戻せること（事前バックアップ）が必要です。</p>
<div class="calc">この playbook の問題
  ansible_password 平文     → リポジトリに残る。Vault か SSH 鍵へ
  ios_command で conf t     → 何度実行しても同じ結果になる保証がない、差分が出せない → ios_config / ios_acls
  ignore_errors: yes        → 失敗しても次の台へ進む
  serial なし               → 200 台に同時投入（既定 forks=5 で 5 台ずつだが、止まらない）
  バックアップ・事後確認なし
serial: "10%" = 20 台ずつ、max_fail_percentage: 0 → 1 台でも失敗したらそれ以降を止める</div>`,
    qa: [
      `<b>設問1（問題点）</b> 5 つすべて問題です。平文パスワード、ios_command で conf t（冪等でなく差分が出ない）、ignore_errors、serial なしの一斉投入、事前バックアップと事後確認なし。`,
      `<b>設問2（確認の方法）</b> 正解は <code>--check --diff</code> です。設定用モジュールなら、実際には投入せずに台ごとの差分を出せます。ios_command では使えないので、設問 1 のモジュール変更が前提です。いきなり 1 台に投入するのは確認ではなく本番作業です。`,
      `<b>設問3（段階展開の手順）</b> 全台バックアップ → --check --diff で差分確認 → 検証用 2 台に投入してログイン確認 → serial 10%・max_fail 0 で残りを順に投入 → 全台で事後確認を自動実行、の順です。`,
      `<b>設問4（レビューコメント）</b> 認証情報の暗号化、設定用モジュールで冪等にする、ignore_errors をやめる、serial で段階展開、check/diff で事前確認、事前バックアップと事後確認、が入っていれば十分です。直し方まで書くと、後輩がそのまま修正できます。`,
    ],
    field: `<ol><li>playbook は Git で管理し、レビューを経てからマージします。認証情報は Vault や外部のシークレット管理に置きます。</li>
<li>設定変更は ios_config（parents 指定）やリソースモジュール（ios_acls など）で書き、--check --diff の結果を作業承認の資料にします。</li>
<li>展開は検証機 → 少数（カナリア）→ 段階展開の順にし、失敗時は止まるようにします。</li>
<li>投入後の確認（ログインできるか、設定が期待どおりか）も playbook にして、結果をログに残します。</li></ol>`,
    pit: [
      `ignore_errors で失敗を握りつぶす。`,
      `検証環境で動いたので、本番 200 台に一斉に流す。`,
      `パスワードを playbook や inventory に平文で書いてリポジトリに入れる。`,
      `ACL の内容（permit の範囲）自体のレビューを忘れる。自動化の仕組みが正しくても、中身が間違っていれば全台に間違いが広がります。`,
    ],
    ref: `<ul><li><code>ansible-playbook site.yml --check --diff</code>、<code>--limit</code>、<code>ansible-vault encrypt</code></li>
<li>cisco.ios.ios_config（backup、parents、diff_against）、cisco.ios.ios_acls、play の serial / max_fail_percentage</li></ul>`,
  },
});
