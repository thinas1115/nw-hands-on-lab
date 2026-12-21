// 解説の図: content/zz-debrief-01.js の課題
(function () {
  const { dev, wire, side, t, C } = NW.K, { cmp, chain } = NW.DF;
  NW.setDebriefFigs({
    'l2-access-vlan': [{ fig: cmp('DHCP Discover が届く範囲（ポートの所属 VLAN で決まる）', [
      { head: '正常な席: Gi0/11 は access VLAN 20', tone: 'g', h: 190, draw: (x, y) => {
        const Y = y + 62, P = x + 80, S = x + 240, R = x + 410;
        return dev(P, Y, 'pc', '営業部 PC', { sub: '10.3.20.x' }) + dev(S, Y, 'switch', 'ACCESS-SW03') + dev(R, Y, 'l3', 'CORE-SW01', { sub: 'SVI＋リレー' })
          + wire(P + 22, Y, S - 32, Y, { label: 'Gi0/11 VLAN 20', ly: 16 }) + wire(S + 32, Y, R - 32, Y, { label: 'trunk 許可 20,99', ly: 16 })
          + side(P + 22, Y, S - 32, Y, { off: -16, c: 'b', label: 'Discover' }) + side(S + 32, Y, R - 32, Y, { off: -16, c: 'b', label: 'Discover（VLAN 20）' })
          + side(R - 32, Y, S + 32, Y, { off: -34, c: 'g', label: 'Offer', ly: 15, trim: [34, 34] });
      }, note: ['Discover はブロードキャストなので、届く範囲はポートの所属 VLAN（ここでは 20）だけです。', 'VLAN 20 は trunk を通って CORE-SW01 の SVI に届き、ip helper-address で DHCP サーバへ転送されて Offer が返ります。'] },
      { head: '新入社員の席: Gi0/12 は VLAN 1 のまま', tone: 'r', h: 190, draw: (x, y) => {
        const Y = y + 62, P = x + 80, S = x + 240, R = x + 410;
        return dev(P, Y, 'pc', '新入社員 PC') + t(P, Y + 49, '!169.254.83.21（APIPA）', { size: 11, anchor: 'middle' }) + dev(S, Y, 'switch', 'ACCESS-SW03') + dev(R, Y, 'l3', 'CORE-SW01')
          + wire(P + 22, Y, S - 32, Y, { label: 'Gi0/12 VLAN 1', ly: 16, c: 'r', lc: C.red }) + wire(S + 32, Y, R - 32, Y, { label: 'trunk 許可 20,99', ly: 16 })
          + side(P + 22, Y, S - 32, Y, { off: -16, c: 'b', label: 'Discover' }) + side(S + 32, Y, R - 32, Y, { off: -16, c: 'r', trim: [10, 70], ng: true });
      }, note: ['Gi0/12 に switchport access vlan が無いので、既定の VLAN 1 に入っています。', 'VLAN 1 は trunk の許可 VLAN（20,99）に無いので、Discover は ACCESS-SW03 の外に出ません。', 'Offer が返らないので Windows が 169.254.0.0/16 から自分でアドレスを付けます（APIPA）。', '確認: ACCESS-SW03 の show interfaces status で Gi0/12 の Vlan 列が 1。'], noteTone: 'k' },
    ]) }],
    'l2-trunk-allowed': [{ fig: cmp('VLAN 30 のフレームはトランクの両端の許可リストに入って初めて通る', [
      { head: '2F の電話どうし: FLOOR2-SW の中で折り返すのでトランクを通らない', tone: 'g', h: 170, draw: (x, y) => {
        const c = chain(x + 60, y + 60, 170, [['phone', '電話 A', 'VLAN 30'], ['switch', 'FLOOR2-SW'], ['phone', '電話 B', 'VLAN 30']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'VLAN 30' }) + c.go(1, 2, { c: 'b', label: 'VLAN 30' });
      }, note: ['同じ VLAN 30 の中なので FLOOR2-SW が MAC アドレステーブルで転送し、CORE-SW01 には行きません。', 'そのため電話どうしの ping は通り、トランクの問題に気付きにくくなります。'] },
      { head: '2F の電話 → VLAN 30 の GW: CORE-SW01 側の許可リストに 30 が無い', tone: 'r', h: 180, draw: (x, y) => {
        const c = chain(x + 50, y + 60, 180, [['phone', '電話'], ['switch', 'FLOOR2-SW', 'Gi0/1 許可 10,20,30,99'], ['l3', 'CORE-SW01', '!Gi1/0/2 許可 10,20,99']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'VLAN 30' }) + c.go(1, 2, { c: 'r', label: 'タグ 30', trim: [10, 52], ng: true });
      }, note: ['FLOOR2-SW は VLAN 30 にタグを付けて送りますが、CORE-SW01 の Gi1/0/2 は許可リストに無い VLAN のフレームを捨てます。', 'VLAN 30 の GW（10.1.30.1）に届かないので、電話は呼制御サーバに登録できません。', '確認: CORE-SW01 の show interfaces trunk の「Vlans allowed on trunk」の行。'] },
      { head: '修正: switchport trunk allowed vlan add 30（既存の 10,20,99 は残る）', tone: 'g', h: 170, draw: (x, y) => {
        const c = chain(x + 50, y + 60, 180, [['phone', '電話'], ['switch', 'FLOOR2-SW', 'Gi0/1 許可 10,20,30,99'], ['l3', 'CORE-SW01', 'Gi1/0/2 許可 10,20,30,99']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'VLAN 30' }) + c.go(1, 2, { c: 'b', label: 'タグ 30' });
      }, note: ['add は今の許可リストに 30 を足します。両端の許可リストがそろい、VLAN 30 も通ります。'] },
      { head: 'add を付け忘れた場合: allowed vlan 30 で許可リストが 30 だけに置き換わる', tone: 'r', h: 170, draw: (x, y) => {
        const c = chain(x + 50, y + 60, 180, [['pc', '業務 PC'], ['switch', 'FLOOR2-SW', 'Gi0/1 許可 10,20,30,99'], ['l3', 'CORE-SW01', '!Gi1/0/2 許可 30']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'VLAN 10' }) + c.go(1, 2, { c: 'r', label: 'タグ 10', trim: [10, 52], ng: true });
      }, note: ['add の無い switchport trunk allowed vlan 30 は「許可リストを 30 だけにする」コマンドです。', '10・20・99 が外れ、2F の PC・プリンタ・管理通信が即座に止まります。'] },
    ]) }],
    'l2-default-gateway': [{ fig: cmp('PC は宛先がサブネットの中か外かで ARP で調べる相手を変える', [
      { head: 'プリンタ 192.168.10.50 宛: 同じ 192.168.10.0/24 なのでプリンタに直接送る', tone: 'g', h: 170, draw: (x, y) => {
        const c = chain(x + 70, y + 60, 300, [['pc', 'ACC-PC07', '192.168.10.23/24'], ['server', 'プリンタ', '192.168.10.50']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'ARP: 192.168.10.50 は誰？' }) + c.go(1, 0, { c: 'g', label: 'ARP 応答（プリンタの MAC）', ly: 15 });
      }, note: ['宛先が自分のサブネットの中なので、宛先そのものの MAC を ARP で調べて直接送ります。GW の設定は使いません。'] },
      { head: '会計サーバ 10.0.100.10 宛: GW を 192.168.10.254 と設定していた', tone: 'r', h: 180, draw: (x, y) => {
        const c = chain(x + 70, y + 60, 300, [['pc', 'ACC-PC07', 'GW 192.168.10.254'], ['l3', 'CORE', '192.168.10.1']]);
        return c.s + c.go(0, 1, { c: 'r', label: 'ARP: 192.168.10.254 は誰？', trim: [10, 40], ng: true }) + t(x + 70, y + 132, '!PC 自身が Destination host unreachable を返す', { size: 11 });
      }, note: ['宛先がサブネットの外なので、GW の MAC を ARP で調べます。192.168.10.254 を持つ機器は無く、誰も応答しません。', 'MAC が決まらないので PC は送信できず、自分で unreachable を返します。', '確認: PC の arp -a に .254 の行が無い。tracert -d の 1 ホップ目が自分自身。'] },
      { head: '修正後: GW を 192.168.10.1 にする', tone: 'g', h: 180, draw: (x, y) => {
        const c = chain(x + 70, y + 60, 190, [['pc', 'ACC-PC07', 'GW 192.168.10.1'], ['l3', 'CORE', '192.168.10.1'], ['server', '会計サーバ', '10.0.100.10']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'ARP: .1 は誰？' }) + c.go(1, 0, { c: 'g', label: '00-00-0c-07-ac-0a', ly: 15 }) + c.go(1, 2, { c: 'b', label: 'ルーティング' });
      }, note: ['GW の MAC が分かるので、サーバ宛のパケットを GW に渡せます。', '00-00-0c-07-ac-0a は HSRP グループ 10 の仮想 MAC です（PC の arp -a で見える）。'] },
    ]) }],
    'l2-duplex-mismatch': [{ fig: cmp('片側だけ固定すると、もう片側はデュプレックスを Half にする', [
      { head: 'FS01 を 100/Full に固定: FS01 はオートネゴシエーションの広告を出さない', tone: 'a', h: 170, draw: (x, y) => {
        const c = chain(x + 80, y + 60, 300, [['switch', 'SRV-SW01', 'Gi0/12: auto'], ['server', 'FS01', 'eth0: 100/Full 固定']]);
        return c.s + c.go(1, 0, { c: 'k', label: '広告なし（100M の信号だけ）', dash: true });
      }, note: ['スイッチは信号から速度（100M）だけは判別できます（パラレルディテクション）。', 'デュプレックスは判別できないので、規格どおり Half を選びます。'] },
      { head: '結果: スイッチは Half、FS01 は Full。同時に送ると衝突になる', tone: 'r', h: 200, draw: (x, y) => {
        const c = chain(x + 80, y + 70, 300, [['switch', 'SRV-SW01', '!100M / Half'], ['server', 'FS01', '100M / Full']]);
        return c.s + c.go(0, 1, { c: 'b', label: 'スイッチの送信中に' }) + c.go(1, 0, { c: 'r', label: 'FS01 も送る → 衝突', ly: 15 })
          + t(x + 80, y + 140, '!late collision 47998', { size: 11, anchor: 'middle' }) + t(x + 380, y + 140, '!RX errors 33912', { size: 11, anchor: 'middle' });
      }, note: ['Half のスイッチは、送信中に受信があると衝突とみなして送信を中断します（64 バイトを過ぎてからなので late collision）。', '壊れたフレームを受けた FS01 では受信エラーが増えます。', '確認: SRV-SW01 の show interfaces Gi0/12 の late collision、FS01 の ip -s link show eth0 の RX の errors。小さい ping は衝突しにくく通ります。'] },
      { head: '修正: FS01 を ethtool -s eth0 autoneg on で戻す', tone: 'g', h: 170, draw: (x, y) => {
        const c = chain(x + 80, y + 60, 300, [['switch', 'SRV-SW01', '1000M / Full'], ['server', 'FS01', '1000M / Full']]);
        return c.s + c.go(0, 1, { c: 'g', label: '広告（1000/Full など）' }) + c.go(1, 0, { c: 'g', label: '広告（1000/Full など）', ly: 15 });
      }, note: ['両端が対応する速度・デュプレックスを広告し合い、1000M / Full で決まります。', 'カウンタは累積値なので、clear counters Gi0/12 のあと増分を見ます。'] },
    ]) }],
  });
})();
