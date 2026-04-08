/* ============================================================
   TODO App — Vanilla JS
   ============================================================ */

// ── 상태 ───────────────────────────────────────────────────
let todos = [];
let currentFilter = 'all';
let editingId = null;
let dragSrcIndex = null;
let toastTimer = null;

// ── DOM 참조 ────────────────────────────────────────────────
const html          = document.documentElement;
const themeToggle   = document.getElementById('themeToggle');
const toggleAll     = document.getElementById('toggleAll');
const newTodoInput  = document.getElementById('newTodoInput');
const addBtn        = document.getElementById('addBtn');
const todoList      = document.getElementById('todoList');
const emptyState    = document.getElementById('emptyState');
const emptyMessage  = document.getElementById('emptyMessage');
const todoFooter    = document.getElementById('todoFooter');
const itemsLeft     = document.getElementById('itemsLeft');
const filterBtns    = document.querySelectorAll('.filter-btn');
const clearCompleted = document.getElementById('clearCompleted');
const editModal     = document.getElementById('editModal');
const editInput     = document.getElementById('editInput');
const editCancel    = document.getElementById('editCancel');
const editConfirm   = document.getElementById('editConfirm');
const toast         = document.getElementById('toast');

// ── 초기화 ──────────────────────────────────────────────────
function init() {
  loadFromStorage();
  loadTheme();
  render();

  // 이벤트
  themeToggle.addEventListener('click', toggleTheme);
  toggleAll.addEventListener('click', handleToggleAll);
  addBtn.addEventListener('click', handleAdd);
  newTodoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAdd();
  });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      setFilter(btn.dataset.filter);
    });
  });

  clearCompleted.addEventListener('click', handleClearCompleted);

  // 모달
  editCancel.addEventListener('click', closeEditModal);
  editConfirm.addEventListener('click', saveEdit);
  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') closeEditModal();
  });
  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
  });
}

// ── 스토리지 ────────────────────────────────────────────────
function loadFromStorage() {
  try {
    const stored = localStorage.getItem('todos_v1');
    if (stored) todos = JSON.parse(stored);
  } catch (_) { todos = []; }

  try {
    const f = localStorage.getItem('todos_filter');
    if (f) currentFilter = f;
  } catch (_) {}
}

function saveToStorage() {
  localStorage.setItem('todos_v1', JSON.stringify(todos));
}

// ── 테마 ────────────────────────────────────────────────────
function loadTheme() {
  const saved = localStorage.getItem('todos_theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved ?? (prefersDark ? 'dark' : 'light');
  html.dataset.theme = theme;
}

function toggleTheme() {
  const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
  html.dataset.theme = next;
  localStorage.setItem('todos_theme', next);
}

// ── CRUD ────────────────────────────────────────────────────
function handleAdd() {
  const text = newTodoInput.value.trim();
  if (!text) {
    newTodoInput.focus();
    shakeInput();
    return;
  }
  addTodo(text);
  newTodoInput.value = '';
  newTodoInput.focus();
}

function addTodo(text) {
  const todo = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    text,
    completed: false,
    createdAt: Date.now(),
  };
  todos.unshift(todo);
  saveToStorage();
  render();
  // 첫 번째 항목에 입장 애니메이션
  const firstItem = todoList.firstElementChild;
  if (firstItem) {
    firstItem.classList.add('entering');
    firstItem.addEventListener('animationend', () => firstItem.classList.remove('entering'), { once: true });
  }
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  todo.completed = !todo.completed;
  saveToStorage();
  render();
}

function deleteTodo(id, animate = true) {
  if (!animate) {
    todos = todos.filter(t => t.id !== id);
    saveToStorage();
    render();
    return;
  }

  const item = todoList.querySelector(`[data-id="${id}"]`);
  if (item) {
    item.classList.add('removing');
    item.addEventListener('animationend', () => {
      todos = todos.filter(t => t.id !== id);
      saveToStorage();
      render();
    }, { once: true });
  } else {
    todos = todos.filter(t => t.id !== id);
    saveToStorage();
    render();
  }
  showToast('할 일이 삭제되었습니다.');
}

function openEditModal(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  editingId = id;
  editInput.value = todo.text;
  editModal.classList.add('open');
  editInput.focus();
  editInput.select();
}

function closeEditModal() {
  editModal.classList.remove('open');
  editingId = null;
}

function saveEdit() {
  const text = editInput.value.trim();
  if (!text) {
    editInput.focus();
    editInput.style.borderColor = 'var(--danger)';
    setTimeout(() => editInput.style.borderColor = '', 800);
    return;
  }
  const todo = todos.find(t => t.id === editingId);
  if (todo) {
    todo.text = text;
    saveToStorage();
    render();
  }
  closeEditModal();
  showToast('할 일이 수정되었습니다.');
}

function handleToggleAll() {
  const anyActive = todos.some(t => !t.completed);
  todos.forEach(t => { t.completed = anyActive; });
  saveToStorage();
  render();
}

function handleClearCompleted() {
  const count = todos.filter(t => t.completed).length;
  todos = todos.filter(t => !t.completed);
  saveToStorage();
  render();
  if (count > 0) showToast(`완료된 항목 ${count}개를 삭제했습니다.`);
}

// ── 필터 ────────────────────────────────────────────────────
function setFilter(filter) {
  currentFilter = filter;
  localStorage.setItem('todos_filter', filter);
  filterBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  render();
}

function getFilteredTodos() {
  switch (currentFilter) {
    case 'active':    return todos.filter(t => !t.completed);
    case 'completed': return todos.filter(t => t.completed);
    default:          return todos;
  }
}

// ── 렌더 ────────────────────────────────────────────────────
function render() {
  const filtered = getFilteredTodos();
  const activeCount = todos.filter(t => !t.completed).length;
  const completedCount = todos.filter(t => t.completed).length;
  const allDone = todos.length > 0 && activeCount === 0;

  // 토글 all 상태
  toggleAll.classList.toggle('all-done', allDone);

  // 카운터
  itemsLeft.textContent = `${activeCount}개 남음`;

  // 완료 삭제 버튼
  clearCompleted.disabled = completedCount === 0;

  // 빈 상태 / 목록
  if (filtered.length === 0) {
    todoList.innerHTML = '';
    emptyState.classList.add('visible');
    emptyMessage.textContent = todos.length === 0
      ? '할 일을 추가해 보세요!'
      : currentFilter === 'active'
        ? '미완료 항목이 없습니다.'
        : '완료된 항목이 없습니다.';
    todoFooter.classList.toggle('hidden', todos.length === 0);
  } else {
    emptyState.classList.remove('visible');
    todoFooter.classList.remove('hidden');
    renderList(filtered);
  }
}

function renderList(filtered) {
  // 기존 항목과 비교해 최소한으로 업데이트
  const existingIds = [...todoList.querySelectorAll('.todo-item')].map(el => el.dataset.id);
  const newIds = filtered.map(t => t.id);

  // 순서가 같고 내용만 바뀐 경우 인플레이스 업데이트
  if (JSON.stringify(existingIds) === JSON.stringify(newIds)) {
    filtered.forEach(todo => {
      const item = todoList.querySelector(`[data-id="${todo.id}"]`);
      if (!item) return;
      const textEl = item.querySelector('.todo-text');
      if (textEl && textEl.textContent !== todo.text) textEl.textContent = todo.text;
      item.classList.toggle('completed', todo.completed);
    });
    return;
  }

  // 전체 재렌더
  todoList.innerHTML = '';
  filtered.forEach((todo, idx) => {
    todoList.appendChild(createItem(todo, idx));
  });
}

function createItem(todo, idx) {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.completed ? ' completed' : '');
  li.dataset.id = todo.id;
  li.draggable = true;

  li.innerHTML = `
    <span class="drag-handle" title="드래그하여 순서 변경">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/>
        <circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/>
        <circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/>
      </svg>
    </span>
    <button class="todo-checkbox" aria-label="${todo.completed ? '완료 취소' : '완료로 표시'}">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    </button>
    <span class="todo-text">${escapeHTML(todo.text)}</span>
    <div class="todo-actions">
      <button class="action-btn edit" aria-label="수정">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
      </button>
      <button class="action-btn delete" aria-label="삭제">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
          <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
        </svg>
      </button>
    </div>
  `;

  // 체크박스
  li.querySelector('.todo-checkbox').addEventListener('click', () => toggleTodo(todo.id));
  // 텍스트 더블클릭으로 수정
  li.querySelector('.todo-text').addEventListener('dblclick', () => openEditModal(todo.id));
  // 수정 버튼
  li.querySelector('.action-btn.edit').addEventListener('click', () => openEditModal(todo.id));
  // 삭제 버튼
  li.querySelector('.action-btn.delete').addEventListener('click', () => deleteTodo(todo.id));

  // 드래그 앤 드롭
  li.addEventListener('dragstart', onDragStart);
  li.addEventListener('dragover', onDragOver);
  li.addEventListener('dragleave', onDragLeave);
  li.addEventListener('drop', onDrop);
  li.addEventListener('dragend', onDragEnd);

  return li;
}

// ── 드래그 앤 드롭 ──────────────────────────────────────────
function getFilteredIndex(id) {
  return getFilteredTodos().findIndex(t => t.id === id);
}

function getTodosIndex(id) {
  return todos.findIndex(t => t.id === id);
}

function onDragStart(e) {
  dragSrcIndex = getTodosIndex(this.dataset.id);
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', this.dataset.id);
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  if (this.dataset.id !== todos[dragSrcIndex]?.id) {
    this.classList.add('drag-over');
  }
}

function onDragLeave() {
  this.classList.remove('drag-over');
}

function onDrop(e) {
  e.preventDefault();
  this.classList.remove('drag-over');
  const targetIndex = getTodosIndex(this.dataset.id);
  if (dragSrcIndex === null || dragSrcIndex === targetIndex) return;

  const moved = todos.splice(dragSrcIndex, 1)[0];
  todos.splice(targetIndex, 0, moved);
  dragSrcIndex = null;
  saveToStorage();
  render();
}

function onDragEnd() {
  document.querySelectorAll('.todo-item').forEach(el => {
    el.classList.remove('dragging', 'drag-over');
  });
  dragSrcIndex = null;
}

// ── 유틸 ────────────────────────────────────────────────────
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shakeInput() {
  newTodoInput.style.animation = 'none';
  newTodoInput.offsetHeight; // reflow
  newTodoInput.style.borderColor = 'var(--danger)';
  newTodoInput.style.outline = '2px solid var(--danger)';
  setTimeout(() => {
    newTodoInput.style.borderColor = '';
    newTodoInput.style.outline = '';
  }, 700);
}

function showToast(message) {
  if (toastTimer) clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// ── 시작 ────────────────────────────────────────────────────
init();
