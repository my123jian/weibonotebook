const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

test('app defines simulation status labels', () => {
  const source = readFileSync('app.js', 'utf8');
  for (const label of ['待开始', '进行中', '受阻', '已完成']) {
    assert.match(source, new RegExp(label));
  }
});

test('page includes required notebook sections', () => {
  const html = readFileSync('index.html', 'utf8');
  for (const text of ['待办事项列表', '仿真结果', '执行情况']) {
    assert.match(html, new RegExp(text));
  }
});

test('app supports per-item todo execution tracking', () => {
  const source = readFileSync('app.js', 'utf8');
  for (const text of ['parseTodos', 'updateTodo', 'data-todo', 'todo-count']) {
    assert.match(source, new RegExp(text));
  }
});

test('app has a crypto.randomUUID fallback for file usage', () => {
  const source = readFileSync('app.js', 'utf8');
  assert.match(source, /function createId/);
  assert.match(source, /Math\.random/);
});
