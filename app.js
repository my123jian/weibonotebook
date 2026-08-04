const storageKey = 'microwave-simulation-notebook';
const statusLabels = { todo: '待开始', running: '进行中', blocked: '受阻', done: '已完成' };

const sampleRecords = [
  {
    id: createId(),
    title: '2.45GHz 贴片天线阻抗匹配',
    type: '天线',
    status: 'running',
    priority: '高',
    todos: [
      { id: createId(), text: '建立贴片天线参数化模型', done: true },
      { id: createId(), text: '扫频馈点位置并比较 S11', done: true },
      { id: createId(), text: '细化网格后验证远场方向图', done: false }
    ],
    execution: '已完成参数扫描：馈点 x=7.8–9.2mm，基板厚度 1.6mm。下一步细化网格并验证远场。',
    result: '当前最优 S11=-23.4dB @ 2.46GHz，-10dB 带宽约 92MHz，峰值增益 5.8dBi。',
    notes: 'FR4 εr=4.4，tanδ=0.02；开放边界距离 λ/4。',
    updatedAt: new Date().toISOString()
  }
];

let records = loadRecords();

const form = document.querySelector('#simulation-form');
const recordsEl = document.querySelector('#records');
const searchEl = document.querySelector('#search');
const filterEl = document.querySelector('#filter-status');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = document.querySelector('#task-title').value.trim();
  if (!title) return;

  const record = {
    id: createId(),
    title,
    type: document.querySelector('#simulation-type').value,
    status: document.querySelector('#status').value,
    priority: document.querySelector('#priority').value,
    todos: parseTodos(document.querySelector('#todos').value),
    execution: document.querySelector('#execution').value.trim() || '暂无执行记录',
    result: document.querySelector('#result').value.trim() || '暂无仿真结果',
    notes: document.querySelector('#notes').value.trim() || '暂无备注',
    updatedAt: new Date().toISOString()
  };
  records.unshift(record);
  saveAndRender();
  form.reset();
});

searchEl.addEventListener('input', render);
filterEl.addEventListener('change', render);

function createId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function parseTodos(value) {
  return value
    .split('\n')
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => ({ id: createId(), text, done: false }));
}

function loadRecords() {
  const rawRecords = localStorage.getItem(storageKey);
  if (!rawRecords) return sampleRecords;

  try {
    return JSON.parse(rawRecords).map(normalizeRecord);
  } catch (error) {
    localStorage.removeItem(storageKey);
    return sampleRecords;
  }
}

function normalizeRecord(record) {
  return {
    ...record,
    id: record.id || createId(),
    todos: Array.isArray(record.todos) ? record.todos.map((todo) => ({ id: todo.id || createId(), text: todo.text || '', done: Boolean(todo.done) })) : [],
    updatedAt: record.updatedAt || new Date().toISOString()
  };
}

function saveAndRender() {
  localStorage.setItem(storageKey, JSON.stringify(records));
  render();
}

function render() {
  const query = searchEl.value.trim().toLowerCase();
  const status = filterEl.value;
  const visibleRecords = records.filter((record) => {
    const todoText = record.todos.map((todo) => todo.text).join(' ');
    const text = `${record.title} ${todoText} ${record.execution} ${record.result} ${record.notes}`.toLowerCase();
    return (status === 'all' || record.status === status) && (!query || text.includes(query));
  });

  updateSummary();
  recordsEl.innerHTML = visibleRecords.length ? visibleRecords.map(recordTemplate).join('') : '<div class="empty">还没有匹配的仿真事项，添加一条记录开始跟踪。</div>';
  recordsEl.querySelectorAll('[data-status]').forEach((select) => {
    select.addEventListener('change', () => updateStatus(select.dataset.status, select.value));
  });
  recordsEl.querySelectorAll('[data-todo]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => updateTodo(checkbox.dataset.record, checkbox.dataset.todo, checkbox.checked));
  });
  recordsEl.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', () => deleteRecord(button.dataset.delete));
  });
}

function updateSummary() {
  const pendingTodos = records.flatMap((record) => record.todos).filter((todo) => !todo.done).length;
  document.querySelector('#total-count').textContent = records.length;
  document.querySelector('#done-count').textContent = records.filter((record) => record.status === 'done').length;
  document.querySelector('#progress-count').textContent = records.filter((record) => record.status === 'running').length;
  document.querySelector('#todo-count').textContent = pendingTodos;
}

function recordTemplate(record) {
  const updated = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(record.updatedAt));
  return `
    <article class="record">
      <header>
        <div><h3>${escapeHtml(record.title)}</h3><div class="meta"><span class="pill">${escapeHtml(record.type)}</span><span class="pill">${escapeHtml(record.priority)}优先级</span><span class="pill status-${record.status}">${statusLabels[record.status]}</span></div></div>
      </header>
      <div class="field"><strong>待办事项列表</strong>${todoTemplate(record)}</div>
      <div class="field"><strong>执行情况</strong><p>${escapeHtml(record.execution)}</p></div>
      <div class="field"><strong>仿真结果</strong><p>${escapeHtml(record.result)}</p></div>
      <div class="field"><strong>备注/参数</strong><p>${escapeHtml(record.notes)}</p></div>
      <footer><small>更新：${updated}</small><select data-status="${record.id}">${Object.entries(statusLabels).map(([value, label]) => `<option value="${value}" ${record.status === value ? 'selected' : ''}>${label}</option>`).join('')}</select><button class="delete" data-delete="${record.id}">删除</button></footer>
    </article>`;
}

function todoTemplate(record) {
  if (!record.todos.length) return '<p>暂无待办事项</p>';
  return `<ul class="todo-list">${record.todos.map((todo) => `<li><label><input type="checkbox" data-record="${record.id}" data-todo="${todo.id}" ${todo.done ? 'checked' : ''} /><span>${escapeHtml(todo.text)}</span></label></li>`).join('')}</ul>`;
}

function updateStatus(id, status) {
  records = records.map((record) => record.id === id ? { ...record, status, updatedAt: new Date().toISOString() } : record);
  saveAndRender();
}

function updateTodo(recordId, todoId, done) {
  records = records.map((record) => {
    if (record.id !== recordId) return record;
    const todos = record.todos.map((todo) => todo.id === todoId ? { ...todo, done } : todo);
    return { ...record, todos, updatedAt: new Date().toISOString() };
  });
  saveAndRender();
}

function deleteRecord(id) {
  records = records.filter((record) => record.id !== id);
  saveAndRender();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

render();
