'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/detect.js');

function hits(text) {
  const output = JMDetect(text);
  let last = -1;
  const seen = new Set();
  return output.map(({ start, end, type }) => {
    assert.ok(Number.isInteger(start) && Number.isInteger(end));
    assert.ok(start >= last && start >= 0 && end > start && end <= text.length);
    last = start;
    const key = [start, end, type].join(',');
    assert.ok(!seen.has(key));
    seen.add(key);
    return [type, text.slice(start, end)];
  });
}

test('sample memo with Unicode and CRLF preserves textarea offsets', () => {
  const text = '📝「晴空计划」的项目负责人是林知夏。\r\n最新方案保存在 D:\\晴空\\提案.pdf，文件大小为 24 MB。\r\n请在 6 月 18 日前将反馈发至 lin@example.com。\r\n如需加急，请联系林知夏，电话 138 0000 2468。';
  assert.deepEqual(hits(text), [
    ['person', '林知夏'], ['path', 'D:\\晴空\\提案.pdf'],
    ['email', 'lin@example.com'], ['person', '林知夏'], ['phone', '138 0000 2468']
  ]);
});

test('a labelled name also identifies earlier and later occurrences', () => {
  const text = '林知夏来信，项目负责人林知夏将于明天签收。联系人：林知夏。Alice Chen wrote. Owner: Alice Chen.';
  assert.deepEqual(hits(text), [
    ['person', '林知夏'], ['person', '林知夏'], ['person', '林知夏'],
    ['person', 'Alice Chen'], ['person', 'Alice Chen']
  ]);
  assert.deepEqual(hits('项目负责人刘洋，联系人：张三；姓名为李四。'), [
    ['person', '刘洋'], ['person', '张三'], ['person', '李四']
  ]);
});

test('ordinary fields, prose, punctuation, dates, versions and public links', () => {
  for (const text of [
    '', '王五发来一份文件。请联系负责人确认。负责人签字，联系人姓名未知，联系人有误，负责人配合。项目经理暂无安排。',
    '负责人需要确认。联系人电话未填，姓名：待定。项目负责人为研发团队。Name: Unknown',
    '发布时间 2026-12-19 12:00:00，版本 v1.2.3.4，进度 98.5%，总额 120,000.00。',
    'npm run task-assessment (risk-assessment), mail@domain, 999.99.99.99. https://docs.example.org/a?size=10',
    'Hi <img onerror="alert(1)">，GitHub 搜索 stars:>10 pushed:>2026-01-01。'
  ]) assert.deepEqual(hits(text), []);
});

test('mailboxes, China and international phone numbers and ID labels', () => {
  const text = "抄送 <o'neil+qa@sub.example.com>，邮箱lin@example.org。电 话 +86 138-0000-1234 或 010-00000000，+1 (202) 555-0100。身份证 00000020000101000X，护照号：X00000000。";
  assert.deepEqual(hits(text), [
    ['email', "o'neil+qa@sub.example.com"], ['email', 'lin@example.org'],
    ['phone', '+86 138-0000-1234'], ['phone', '010-00000000'], ['phone', '+1 (202) 555-0100'],
    ['id', '00000020000101000X'], ['id', 'X00000000']
  ]);
  assert.deepEqual(hits('银行卡号 0000 0000 0000 0000'), [['id', '0000 0000 0000 0000']]);
});

test('paths preserve spaces and drive letters without eating surrounding prose', () => {
  for (const path of [
    'D:\\晴空\\本期提案.pdf', 'C:\\Program Files (x86)\\My App\\test.exe', 'D:/Data Sets/论文 v1.pdf',
    'D:\\晴空\\v1.0项目\\内部\\提案.pdf', '/home/demo/.local目录/test.md',
    '\\\\server\\shared\\公开 文件.docx', '\\\\?\\D:\\Sample\\report.txt', '/home/demo/a b/spec.txt',
    '/Users/test/Library/Application Support/report.log', '~/mock/notes.md'
  ]) {
    assert.deepEqual(hits('打开 ' + path + ' 之后继续。'), [['path', path]]);
  }
  assert.deepEqual(hits('“D:\\提案，第一版\\明天 会议” 以及 /Users/demo/a.md里的内容。'), [
    ['path', 'D:\\提案，第一版\\明天 会议'], ['path', '/Users/demo/a.md']
  ]);
  assert.deepEqual(hits('C:\\demo\\file.log 去 /home/demo/a.txt 处理'), [
    ['path', 'C:\\demo\\file.log'], ['path', '/home/demo/a.txt']
  ]);
});

test('an internal URL is one candidate, different types may still intersect', () => {
  assert.deepEqual(hits('节点 192.0.2.5，http://localhost:8000/a；https://example.internal/path。'), [
    ['ip', '192.0.2.5'], ['ip', 'http://localhost:8000/a'], ['ip', 'https://example.internal/path']
  ]);
  assert.deepEqual(hits('https://127.0.0.1:8000/data?token=mock&format=csv'), [
    ['ip', 'https://127.0.0.1:8000/data?token=mock&format=csv'], ['secret', 'mock']
  ]);
  assert.deepEqual(hits('本机 http://[::1]。'), [['ip', 'http://[::1]']]);
});

test('labelled values, HTTP headers, and incomplete key material', () => {
  const sample = 'train_' + 'example';
  const block = '-----BEGIN PRIVATE KEY-----\nEXAMPLE\n-----END PRIVATE KEY-----';
  const text = 'Authorization: Bearer ' + sample + '\n密码是“演示 文字”。\n{"api_key": "placeholder value"}\nCookie: demo=example; a=b\n' + block;
  assert.deepEqual(hits(text), [
    ['secret', sample], ['secret', '演示 文字'], ['secret', 'placeholder value'],
    ['secret', 'demo=example; a=b'], ['secret', block]
  ]);
  const truncated = '-----BEGIN OPENSSH PRIVATE KEY-----\nDEMO ONLY';
  assert.deepEqual(hits(truncated), [['secret', truncated]]);
  assert.deepEqual(hits('{"cookie":"demo-only","status":200}'), [['secret', 'demo-only']]);
  for (const prefix of ['sk-', 'ghp_', 'github_pat_', 'glpat-']) {
    const fake = prefix + 'demo-only';
    assert.deepEqual(hits(' ' + fake + '。'), [['secret', fake]]);
  }
});

test('120k input, including long punctuation runs and near matches', () => {
  for (const s of [
    'a'.repeat(120000), 'a.'.repeat(60000), "a'".repeat(60000),
    '1'.repeat(120000), '负责人张三。'.repeat(20000), '银行卡' + ' '.repeat(119997),
    'C:\\' + '.'.repeat(119990) + 'x', 'http://qa/' + '.'.repeat(119980) + 'x',
    '-----BEGIN PRIVATE KEY-----'.repeat(4400)
  ]) {
    const t = performance.now();
    const result = JMDetect(s);
    assert.ok(performance.now() - t < 3000, 'detector should not stall on repeated input');
    assert.ok(Array.isArray(result));
  }
});
