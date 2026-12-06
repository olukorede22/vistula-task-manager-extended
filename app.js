// Task Manager Extended - talks to the Supabase REST API with fetch()
// Student ID: 74363

let config = null;        // loaded from config.json
let categories = [];      // cached list of categories
let editingId = null;     // id of the task being edited (null = creating)

// ---------- helpers ----------

// Build the base URL of the REST API, e.g. https://xyz.supabase.co/rest/v1
function apiUrl(path) {
  return `${config.supabaseUrl}/rest/v1${path}`;
}

// Every request to Supabase needs the public key in the "apikey" header
async function api(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      apikey: config.supabasePublishableKey,
      'Content-Type': 'application/json',
      Prefer: 'return=representation', // ask Supabase to return the changed row
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status} ${response.statusText}: ${text}`);
  }
  // DELETE may return an empty body
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

function showStatus(message, isError = false) {
  const el = document.getElementById('status-message');
  el.textContent = message;
  el.className = isError ? 'error' : 'ok';
}

// Escape text before putting it into HTML (prevents broken HTML / XSS)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

// ---------- categories ----------

// GET /categories?select=*
async function loadCategories() {
  categories = await api('/categories?select=*&order=id');
  renderCategories();
}

function renderCategories() {
  // list
  document.getElementById('category-list').innerHTML = categories
    .map(c => `<li class="category-item" data-id="${c.id}">${escapeHtml(c.name)}</li>`)
    .join('');

  // dropdown in the task form
  const options = categories
    .map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join('');
  const taskSelect = document.getElementById('task-category');
  const selected = taskSelect.value;
  taskSelect.innerHTML = '<option value="">-- choose a category --</option>' + options;
  taskSelect.value = selected;

  // dropdown in the filter
  const filterSelect = document.getElementById('filter-category');
  const filterValue = filterSelect.value;
  filterSelect.innerHTML = '<option value="">All categories</option>' + options;
  filterSelect.value = filterValue;
}

// POST /categories
async function createCategory(event) {
  event.preventDefault();
  const input = document.getElementById('category-name');
  const name = input.value.trim();
  if (!name) return;
  try {
    await api('/categories', { method: 'POST', body: JSON.stringify({ name }) });
    input.value = '';
    await loadCategories();
    showStatus(`Category "${name}" created.`);
  } catch (err) {
    showStatus(`Could not create category: ${err.message}`, true);
  }
}

// ---------- tasks ----------

// Builds the GET request depending on the chosen filters, e.g.
//   /tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false
function buildTaskQuery() {
  let query = '/tasks?select=*,categories(name)&order=id';
  const category = document.getElementById('filter-category').value;
  const status = document.getElementById('filter-status').value;
  if (category) query += `&category_id=eq.${category}`;
  if (status) query += `&completed=eq.${status}`;
  return query;
}

async function loadTasks() {
  try {
    const tasks = await api(buildTaskQuery());
    renderTasks(tasks);
  } catch (err) {
    showStatus(`Could not load tasks: ${err.message}`, true);
  }
}

function renderTasks(tasks) {
  const list = document.getElementById('task-list');
  if (tasks.length === 0) {
    list.innerHTML = '<p class="empty">No tasks match the filters.</p>';
    return;
  }
  list.innerHTML = tasks.map(task => `
    <div class="task-item ${task.completed ? 'done' : ''}" data-id="${task.id}">
      <div>
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        <p class="task-description">${escapeHtml(task.description)}</p>
        <span class="task-category">${escapeHtml(task.categories ? task.categories.name : 'No category')}</span>
        <span class="task-status">${task.completed ? 'Completed' : 'Incomplete'}</span>
      </div>
      <div class="task-buttons">
        <button class="toggle-task">${task.completed ? 'Mark incomplete' : 'Mark complete'}</button>
        <button class="edit-task">Edit</button>
        <button class="delete-task">Delete</button>
      </div>
    </div>
  `).join('');

  // keep the task data on the element so Edit/Toggle can use it
  tasks.forEach(task => {
    list.querySelector(`.task-item[data-id="${task.id}"]`).task = task;
  });
}

// POST /tasks (create) or PATCH /tasks?id=eq.X (update)
async function saveTask(event) {
  event.preventDefault();
  const task = {
    title: document.getElementById('task-title').value.trim(),
    description: document.getElementById('task-description').value.trim(),
    category_id: Number(document.getElementById('task-category').value)
  };
  if (!task.title || !task.category_id) {
    showStatus('Title and category are required.', true);
    return;
  }
  try {
    if (editingId === null) {
      await api('/tasks', { method: 'POST', body: JSON.stringify(task) });
      showStatus('Task added.');
    } else {
      await api(`/tasks?id=eq.${editingId}`, { method: 'PATCH', body: JSON.stringify(task) });
      showStatus('Task updated.');
    }
    resetForm();
    await loadTasks();
  } catch (err) {
    showStatus(`Could not save task: ${err.message}`, true);
  }
}

// PATCH /tasks?id=eq.X  { completed: true/false }
async function toggleTask(task) {
  try {
    await api(`/tasks?id=eq.${task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed: !task.completed })
    });
    showStatus(`Task marked as ${task.completed ? 'incomplete' : 'completed'}.`);
    await loadTasks();
  } catch (err) {
    showStatus(`Could not change status: ${err.message}`, true);
  }
}

// DELETE /tasks?id=eq.X
async function deleteTask(task) {
  if (!confirm(`Delete "${task.title}"?`)) return;
  try {
    await api(`/tasks?id=eq.${task.id}`, { method: 'DELETE' });
    showStatus('Task deleted.');
    await loadTasks();
  } catch (err) {
    showStatus(`Could not delete task: ${err.message}`, true);
  }
}

// Fill the form with an existing task so the user can edit it
function startEdit(task) {
  editingId = task.id;
  document.getElementById('task-title').value = task.title;
  document.getElementById('task-description').value = task.description || '';
  document.getElementById('task-category').value = task.category_id || '';
  document.getElementById('task-submit').textContent = 'Save changes';
  document.getElementById('form-heading').textContent = `Edit task #${task.id}`;
  document.getElementById('task-cancel').hidden = false;
  document.getElementById('task-title').focus();
}

function resetForm() {
  editingId = null;
  document.getElementById('task-form').reset();
  document.getElementById('task-submit').textContent = 'Add task';
  document.getElementById('form-heading').textContent = 'Add a task';
  document.getElementById('task-cancel').hidden = true;
}

// One click listener for all task buttons (event delegation)
function handleTaskClick(event) {
  const item = event.target.closest('.task-item');
  if (!item) return;
  const task = item.task;
  if (event.target.classList.contains('toggle-task')) toggleTask(task);
  if (event.target.classList.contains('edit-task')) startEdit(task);
  if (event.target.classList.contains('delete-task')) deleteTask(task);
}

// ---------- start ----------

async function init() {
  try {
    const response = await fetch('config.json');
    config = await response.json();
  } catch (err) {
    showStatus('Could not load config.json', true);
    return;
  }

  document.getElementById('category-form').addEventListener('submit', createCategory);
  document.getElementById('task-form').addEventListener('submit', saveTask);
  document.getElementById('task-cancel').addEventListener('click', resetForm);
  document.getElementById('task-list').addEventListener('click', handleTaskClick);
  document.getElementById('filter-category').addEventListener('change', loadTasks);
  document.getElementById('filter-status').addEventListener('change', loadTasks);

  try {
    await loadCategories();
    await loadTasks();
    showStatus('Connected to Supabase.');
  } catch (err) {
    showStatus(`Could not connect to Supabase: ${err.message}`, true);
  }
}

init();
