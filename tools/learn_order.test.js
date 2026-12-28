const test = require('node:test'), assert = require('node:assert');
const { load, check } = require('./learn_order.js'), R = require('./learn_order_rules.js');
// 今の教材を読み込み、1 か所だけ壊して、その問題が出ることを確かめる
const run = f => { const { NW } = load(); f(NW); return check(NW, R).join('\n'); };
const page = (NW, id) => NW.learn[id].secs;

test('今の教材は問題なし', () => { const { NW, warns } = load(); assert.deepEqual(check(NW, R), []); assert.deepEqual(warns, []); });
test('必須の節が消えたら失敗する', () => assert.match(run(NW => { NW.learn['rt-principle'].secs = page(NW, 'rt-principle').filter(s => s.h !== 'デフォルトルートとは'); }), /\[必須\] rt-principle: 節「デフォルトルートとは」がない/));
test('前提の節が後ろに回ったら失敗する', () => assert.match(run(NW => { const s = page(NW, 'svc-dns'), i = s.findIndex(x => x.h.startsWith('ドメイン名の階層')); s.push(...s.splice(i, 1)); }), /\[必須\] svc-dns: .*後になっていない/));
test('使用例の後に節があれば失敗する', () => assert.match(run(NW => page(NW, 'sec-vpn').push({ h: '追加の節' })), /\[並び\] sec-vpn: 使用例の後に節がある: 追加の節/));
test('先頭が「〇〇とは」でなければ失敗する', () => assert.match(run(NW => page(NW, 'svc-ntp').shift()), /\[並び\] svc-ntp: 先頭の節/));
test('どこにも説明のない略語が 2 ページに出たら失敗する', () => assert.match(run(NW => ['svc-dns', 'svc-ntp'].forEach(id => { page(NW, id)[1].body = '<p>XQZT を使います。</p>'; })), /\[略語\] XQZT/));
test('用語の説明元の節から図が消えたら失敗する', () => assert.match(run(NW => { page(NW, 'l2-vlan')[0].fig = ''; page(NW, 'l2-vlan')[0].parts = []; page(NW, 'l2-vlan')[0].body = 'VLAN'; }), /\[用語\] VLAN: 説明元の節に図がない/));
test('用語の説明元の見出しが変わったら失敗する', () => assert.match(run(NW => { page(NW, 'ops-monitor')[1].h = '別の見出し'; }), /\[用語\] SNMP: 説明元の節がない/));
test('同じスキルは学ぶ順に 1 回だけ入る', () => { const o = load().NW.learnOrder.list(); assert.equal(new Set(o).size, o.length); });
