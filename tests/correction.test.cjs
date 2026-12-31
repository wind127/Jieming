'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/detect.js');
require('../src/audit.js');
require('../src/core.js');
const {fresh, mask, snapshot, restore} = globalThis.JM;
const sheet = (raw, opts) => ({...fresh(), raw, ...opts});
const term = value => ({value, type: 'custom'});

test('a repeated amount written two ways cannot identify which occurrence changed', () => {
  for (const [before, reply] of [
    ['A 24 MB，B 42 MB', 'A 24 MB，B 24MB'],
    ['A 24 MB，B 42 MB', 'A 24 MB，B ２４ 兆字节'],
    ['A 15 ms，B 25 ms', 'A 15 ms，B 15 毫秒'],
    ['A 15:30，B 16:30', 'A 15:30，B 下午三点半'],
    ['A 2026-08-03，B 2026-09-03', 'A 2026-08-03，B 3 Aug 2026'],
  ]) {
    const sent = snapshot(mask(sheet(before)));
    const result = restore(reply, sent);
    assert.equal(result.audit.missing.length, 1);
    assert.equal(result.audit.added.length, 1);
    assert.equal(result.audit.added[0].count, 1);
    assert.equal(result.output, reply);
    assert.equal(JM.singleEdit(reply, sent, result), null, reply);
  }
});

test('a distinct changed amount stays correctable next to repeated unchanged values', () => {
  const masked = mask(sheet('甲栏 10 ms，乙栏 10 毫秒，项目流云 24 MB。', {terms:[term('流云')]}));
  const sent = snapshot(masked);
  const reply = masked.output.replace('24 MB', '42 MB');
  const result = restore(reply, sent);
  const fix = JM.singleEdit(reply, sent, result);
  assert.equal(fix.corrected, masked.output);
  assert.equal(result.output.slice(fix.start, fix.end), '42 MB');
});

test('the review cannot guess which spelling was removed from the original', () => {
  const before = '甲 24 MB，乙 24MB';
  const reply = '甲 24 MB，乙 42 MB';
  const sent = snapshot(mask(sheet(before)));
  const result = restore(reply, sent);
  assert.deepEqual(result.audit, {
    missing: [{value: '24 MB', count: 1}], added: [{value: '42 MB', count: 1}], total: 2
  });
  assert.equal(JM.singleEdit(reply, sent, result), null);
});

test('equivalent units remain ambiguous in any order, including across a masked span', () => {
  for (const aliases of [
    ['3.2 s', '３.２秒', '3.2 seconds'],
    ['1,200 元', '1200 CNY', '人民币 1200'],
    ['25%', '25 percent', '百分之二十五'],
    ['2026-08-03', 'August 3, 2026', '二〇二六年八月三日'],
  ]) {
    for (const left of aliases) {
      for (const right of aliases) {
        const m = mask(sheet(left + '，流云，5 kg', {terms: [term('流云')]}));
        const sent = snapshot(m);
        const reply = left + '，' + m.entries[0].key + '，' + right;
        const result = restore(reply, sent);
        assert.equal(result.audit.added.length, 1, reply);
        assert.equal(result.audit.added[0].count, 1, reply);
        assert.equal(result.audit.missing[0].value, '5 kg');
        assert.equal(JM.singleEdit(reply, sent, result), null, reply);
      }
    }
  }
});
