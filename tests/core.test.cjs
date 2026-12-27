'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/detect.js');
require('../src/audit.js');
require('../src/core.js');
const {fresh, limit, mask, snapshot, restore, seal, unseal} = globalThis.JM;
const sheet = (raw, opts) => ({...fresh(), raw, ...opts});
const term = (value, type = 'custom') => ({value, type});

test('fresh sheets are independent and plain text round-trips exactly', () => {
  const a = fresh(), b = fresh();
  a.terms.push(term('春日'));
  a.book.set('a', 'b');
  assert.equal(b.book.size, 0);
  assert.equal(b.terms.length, 0);
  for (const raw of ['', ' \r\n🌁 字符与符号\t“<>&”\n ', '纯文本。'.repeat(limit / 4)]) {
    const masked = mask(sheet(raw));
    assert.equal(masked.output, raw);
    assert.deepEqual(masked.entries, []);
    assert.equal(restore(raw, snapshot(masked)).output, raw);
  }
});

test('repeated values share a label and highlights point to exact UTF-16 spans', () => {
  const s = sheet('🌊负责人林知夏，lin@example.org\r\n林知夏跟进。\tlin@example.org');
  const m = mask(s);
  assert.deepEqual(m.entries.map(e => [e.type, e.value, e.count]),
    [['person', '林知夏', 2], ['email', 'lin@example.org', 2]]);
  const [name, email] = m.entries.map(e => e.key);
  assert.equal(m.output, '🌊负责人' + name + '，' + email + '\r\n' + name + '跟进。\t' + email);
  assert.equal(mask(s).output, m.output);
  const back = restore(m.output, snapshot(m));
  assert.equal(back.output, s.raw);
  assert.deepEqual(back.changes, []);
  assert.deepEqual(back.unknown, []);
  for (const [i, span] of m.source.entries()) {
    const hit = m.highlights[i], restored = back.highlights[i];
    assert.equal(m.output.slice(hit.start, hit.end), hit.key);
    assert.equal(s.raw.slice(span.start, span.end), m.entries[span.idx].value);
    assert.equal(back.output.slice(restored.start, restored.end), m.entries[span.idx].value);
  }
});

test('a preexisting literal label cannot be reassigned to a hidden term', () => {
  const s = sheet('远帆', {terms: [term('远帆', 'project')]});
  const original = mask(s).output;
  s.raw += ' 保留字面量 ' + original;
  const m = mask(s);
  assert.notEqual(m.entries[0].key, original);
  const back = restore(m.output, snapshot(m));
  assert.equal(back.output, s.raw);
  assert.deepEqual(back.unknown, [original]);
});

test('intersections merge completely, adjacent terms remain separate, credentials take priority', () => {
  const url = 'https://127.0.0.1:8000/data?token=mock&format=csv';
  const s = sheet('春江花月夜海风 ' + url, {
    terms: [term('春江花'), term('江花月'), term('花月夜'), term('海风', 'org'), term('mock')]
  });
  const m = mask(s);
  assert.deepEqual(m.entries.map(e => [e.value, e.type]),
    [['春江花月夜', 'custom'], ['海风', 'org'], [url, 'secret']]);
  const [a, b, c] = m.entries.map(e => e.key);
  assert.equal(m.output, a + b + ' ' + c);
  assert.equal(restore(m.output, snapshot(m)).output, s.raw);
});

test('keep skips every identical value, disabled categories still allow manual marking', () => {
  const address = 'qa@example.org';
  const s = sheet(address + ' / ' + address + ' / 138 0000 2468', {
    keep: [address], disabled: ['phone']
  });
  const first = mask(s);
  assert.equal(first.output, s.raw);
  assert.equal(first.entries.length, 0);
  assert.equal(first.all[0].keep, true);
  assert.equal(first.all[0].count, 2);
  s.keep = [];
  s.terms = [term('138 0000 2468')];
  const next = mask(s);
  assert.deepEqual(next.entries.map(e => e.type), ['email', 'custom']);
  assert.equal(next.entries[0].key, first.all[0].key);
  assert.equal(restore(next.output, snapshot(next)).output, s.raw);
});

test('a sent snapshot survives edits and reports omissions and over-repetition', () => {
  const s = sheet('春日 春日 远帆', {terms: [term('春日'), term('远帆', 'project')]});
  const m = mask(s), sent = snapshot(m);
  const key = m.entries[1].key;
  s.raw = '夏日';
  s.terms = [term('夏日')];
  mask(s);
  m.entries[1].value = '改动';
  const back = restore(key + '，' + key, sent);
  assert.equal(back.output, '远帆，远帆');
  assert.deepEqual(back.changes.map(e => [e.value, e.count, e.seen]), [['春日', 2, 0], ['远帆', 1, 2]]);
  assert.ok(!sent.entries.some(e => Object.hasOwn(e, 'seen')));
});

test('altered and invented labels are left untouched and never expanded recursively', () => {
  const literal = '[项目-ABCD]';
  const raw = '<span>' + literal + '</span> $& $1';
  const m = mask(sheet(raw, {terms: [term(raw)]}));
  const key = m.output;
  const altered = '【' + key.slice(1, -1) + '】';
  const tail = altered + literal + literal + '[__proto__] <script>demo()</script>';
  const back = restore(key + tail, snapshot(m));
  assert.equal(back.output, raw + tail);
  assert.deepEqual(back.unknown, [altered, literal]);
  assert.equal(back.source.length, 1);
});

test('number audit excludes private data but catches edits to visible quantities', () => {
  const m = mask(sheet('138 0000 2468 负责 12 人，延迟 15 ms。'));
  assert.equal(m.entries.length, 1);
  const back = restore('延迟 15 毫秒。' + m.entries[0].key + ' 负责 21 人。', snapshot(m));
  assert.deepEqual(back.audit, {
    total: 2, missing: [{value: '12 人', count: 1}], added: [{value: '21 人', count: 1}]
  });
  assert.deepEqual(back.changes, []);
});

test('oversized text, too many matches and excessive reply expansion fail visibly', () => {
  assert.throws(() => mask(sheet('甲'.repeat(limit + 1))), /分段/);
  assert.throws(() => mask(sheet('甲 '.repeat(5001), {terms: [term('甲')]})), /分段/);
  const m = mask(sheet('舟'.repeat(200), {terms: [term('舟'.repeat(200))]}));
  assert.throws(() => restore(m.output.repeat(6000), snapshot(m)), /过长|重复/);
});

test('a unique quantity can be corrected without changing the rest of the reply', () => {
  const m = mask(sheet('联系人：林知夏。文件大小 24 MB，请在 6 月 18 日前发送。'));
  const sent = snapshot(m);
  const reply = m.entries[0].key+'，请在 6 月 18 日前发送文件（42 MB）。';
  const r = restore(reply, sent);
  const patch = JM.singleEdit(reply, sent, r);
  assert.equal(patch.corrected, reply.replace('42 MB','24 MB'));
  assert.equal(r.output.slice(patch.start, patch.end), '42 MB');
  const fixed = restore(patch.corrected, sent);
  assert.deepEqual(fixed.audit.missing, []);
  assert.deepEqual(fixed.audit.added, []);
  assert.equal(JM.singleEdit(patch.corrected,sent,fixed),null);
});

test('ambiguous changes and dropped labels never receive a one-click correction', () => {
  const m = mask(sheet('负责人林知夏，24 MB，42 MB'));
  const sent = snapshot(m);
  for (const reply of ['42 MB，51 MB', m.entries[0].key+' 42 MB，42 MB',m.entries[0].key+' 76 MB，99 MB']){
    assert.equal(JM.singleEdit(reply,sent,restore(reply,sent)),null);
  }
});

test('label expansion is checked before releasing text that cannot be restored', () => {
  const s = sheet('舟 '.repeat(5000) + '。'.repeat(70000), {terms: [term('舟')]});
  const exact = mask(s);
  assert.equal(exact.output.length, limit);
  assert.equal(restore(exact.output, snapshot(exact)).output, s.raw);
  s.raw += '。'.repeat(40000);
  assert.equal(s.raw.length, limit);
  assert.throws(() => mask(s), /脱敏结果.*分段/);
});

test('retagging the same value rotates its label without changing prior snapshots', () => {
  const s = sheet('星野', {terms: [term('星野', 'project')]});
  const first = mask(s), sent = snapshot(first);
  s.terms[0].type = 'org';
  const second = mask(s);
  assert.match(first.output, /^\[项目-/);
  assert.match(second.output, /^\[机构-/);
  assert.equal(restore(first.output, sent).output, s.raw);
  assert.deepEqual(restore(second.output, sent).unknown, [second.output]);
});

test('encrypted session import preserves sent and edited sheets, choices and stable labels', async () => {
  const s = sheet('春江，lin@example.org，138 0000 2468。', {
    terms: [term('春江', 'project')], disabled: ['phone'], keep: ['lin@example.org'],
    prompt: true, sample: 'demo'
  });
  const first = mask(s);
  s.sent = snapshot(first);
  s.reply = first.output;
  s.raw += ' 新增 qa@example.org';
  const second = mask(s);
  const passphrase = '仅作测试的虚构会话口令';
  const file = await seal(s, passphrase);
  assert.ok(file instanceof Blob);
  const loaded = await unseal(await file.arrayBuffer(), passphrase);
  assert.deepEqual(loaded, {...s, sample: ''});
  assert.equal(mask(loaded).output, second.output);
  assert.equal(restore(loaded.reply, loaded.sent).output, '春江，lin@example.org，138 0000 2468。');
});

test('empty or short passphrases and unrelated files give actionable feedback', async () => {
  await assert.rejects(seal(fresh(), ' '.repeat(12)), /口令/);
  await assert.rejects(seal(fresh(), 'short'), /口令/);
  await assert.rejects(unseal(new ArrayBuffer(80), 'example-only'), /会话文件/);
});
