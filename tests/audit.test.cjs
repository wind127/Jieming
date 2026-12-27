const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/audit.js');
const audit = globalThis.JMAudit;

const item = (value, count = 1) => ({value, count});
const matches = (before, after, total) =>
  assert.deepEqual(audit(before, after), {missing: [], added: [], total});

test('compares multisets and returns the first spelling from each side', () => {
  assert.deepEqual(audit('3.2 秒、３.２ s、5%、3.2s', '5 %，3.2 s，6%，6 percent'), {
    missing: [item('3.2 秒', 2)], added: [item('6%', 2)], total: 4
  });
  assert.deepEqual(audit('', '多了 120 毫秒'), {missing: [], added: [item('120 毫秒')], total: 0});
  matches('重复且重排 1 3 3', '3 3 1', 3);
});

test('catches changed quantities, new counts and omitted measurements', () => {
  assert.deepEqual(audit('预算 1,500 元，延迟 20 ms，误差 3%，4 人。', '延迟 20 秒，误差 3%。预算 1500元，5 天。'), {
    missing: [item('20 ms'), item('4 人')], added: [item('20 秒'), item('5 天')], total: 4
  });
  assert.deepEqual(audit('1 MB 50 Mbps 100 ms', '1 Mb 50 MBps 100 s'), {
    missing: [item('1 MB'), item('50 Mbps'), item('100 ms')],
    added: [item('1 Mb'), item('50 MBps'), item('100 s')], total: 3
  });
});

test('recognizes common currency and percentage formats without converting units', () => {
  matches('￥３,０００.５０，12万元，$99.99，12.5%，6‰',
    '3000.50 元、12 万元、99.99 USD、12.5 percent、千分之六', 5);
  matches('¥-5.00 $2 £3 €4', '-5.00元，2 美元、3 英镑、4 欧元', 4);
  assert.deepEqual(audit('30% 与 3 秒', '30 个百分点和 3000 毫秒'), {
    missing: [item('30%'), item('3 秒')], added: [item('30 个百分点'), item('3000 毫秒')], total: 2
  });
});

test('handles common written numbers when an explicit unit supplies context', () => {
  matches('两公斤，三点五厘米，二十五分钟，百分之十一点五，八十七秒', '2 kg, 3.5 cm, 25 min, 11.5%, eighty-seven seconds', 5);
  matches('One week, two days, twenty-one hours', '一周、两天、21 小时', 3);
  matches('one of the finalists，第一轮，稍微短一点', '', 0);
});

test('keeps dates, timestamps and versions intact', () => {
  matches('2026-08-03 09:20:01，3月7日，v1.2.3-rc.1+build.2', '3 Aug 2026 9:20:01 AM, March 7, 1.2.3-rc.1+build.2.', 4);
  matches('二〇二六年十二月三日 下午三点半，下午三点', 'December 3, 2026 15:30 3 PM', 3);
  assert.deepEqual(audit('交付 v2.1.0 于 2026年8月9日 15:30', '交付 v2.1.1 于 2026-09-08 15:03'), {
    missing: [item('v2.1.0'), item('2026年8月9日'), item('15:30')],
    added: [item('v2.1.1'), item('2026-09-08'), item('15:03')], total: 3
  });
  assert.equal(audit('03/04/2026', '04/03/2026').missing[0].value, '03/04/2026');
});

test('unit aliases have word boundaries and ordinary following words are excluded', () => {
  matches('42 options, 128 examples, 4 msconfig, 1 minutesRemaining', '42，128，4，1', 4);
  matches('15 MB/s，10 m²，12 ℃，5\u202fkm/h', '15MB/s, 10 平方米, 12 °C, 5 公里/小时', 4);
  matches('15 MB/s，100 元/月', '15 MB per second, CNY 100 per month', 2);
  assert.deepEqual(audit('100 元/月', '100 元/年'), {
    missing: [item('100 元/月')], added: [item('100 元/年')], total: 1
  });
});

test('retains precision, polarity and significant zeros as written', () => {
  matches('−3.50，.8%，1.22E-9 kg', '-3.50，0.8%，1.22e-9 千克', 3);
  assert.deepEqual(audit('9007199254740993，1.0，-5', '9007199254740992，1，5'), {
    missing: [item('9007199254740993'), item('1.0'), item('-5')],
    added: [item('9007199254740992'), item('1'), item('5')], total: 3
  });
});

test('handles long numeric, repeated and malformed input without truncation', {timeout: 10000}, () => {
  matches('1'.repeat(120000), '1'.repeat(120000), 1);
  assert.deepEqual(audit('5 '.repeat(60000), '5'), {missing: [item('5', 59999)], added: [], total: 60000});
  matches('v1.2.3-beta' + '.'.repeat(119980) + 'X', 'v1.2.3-beta', 1);
});
