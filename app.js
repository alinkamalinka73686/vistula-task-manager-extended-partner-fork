let BASE = "";          // адрес REST API: .../rest/v1/
let HEADERS = {};
let editingId = null;
let categories = [];    // список категорий (чтобы заполнять выпадающие списки)

const form = document.getElementById("task-form");
const titleInput = document.getElementById("task-title");
const descInput = document.getElementById("task-description");
const categorySelect = document.getElementById("task-category");
const submitBtn = document.getElementById("task-submit");
const cancelBtn = document.getElementById("task-cancel");
const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const filterCategory = document.getElementById("filter-category");
const filterStatus = document.getElementById("filter-status");
const list = document.getElementById("task-list");
const statusEl = document.getElementById("status-message");

function setStatus(text, type) {
  statusEl.textContent = text || "";
  statusEl.className = type || "";
}

// Один запрос к Supabase. path — например "tasks?select=*"
async function api(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: { ...HEADERS, ...(options.headers || {}) },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error("HTTP " + res.status + (body ? ": " + body : ""));
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function init() {
  try {
    const res = await fetch("config.json");
    const cfg = await res.json();
    BASE = cfg.supabaseUrl + "/rest/v1/";
    HEADERS = {
      apikey: cfg.supabasePublishableKey,
      Authorization: "Bearer " + cfg.supabasePublishableKey,
      "Content-Type": "application/json",
    };
    await loadCategories();
    await loadTasks();
  } catch (e) {
    setStatus("Could not load the application: " + e.message, "error");
  }
}

// ---------- Категории ----------

// GET /categories?select=*
async function loadCategories() {
  categories = await api("categories?select=*&order=id.asc");
  fillCategorySelects();
}

// Заполняет два выпадающих списка: в форме и в фильтре
function fillCategorySelects() {
  const oldFilter = filterCategory.value; // запоминаем выбор, чтобы он не сбросился
  categorySelect.innerHTML = "";
  filterCategory.innerHTML = "";

  categorySelect.appendChild(new Option("No category", ""));
  filterCategory.appendChild(new Option("All categories", ""));

  categories.forEach((c) => {
    categorySelect.appendChild(new Option(c.name, c.id));
    filterCategory.appendChild(new Option(c.name, c.id));
  });

  filterCategory.value = oldFilter;
}

// POST /categories
categoryForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    setStatus("Category name is required.", "error");
    return;
  }
  try {
    await api("categories", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ name }),
    });
    categoryForm.reset();
    await loadCategories();
    setStatus("Category added.", "ok");
  } catch (err) {
    setStatus("Could not add the category: " + err.message, "error");
  }
});

// ---------- Задачи ----------

// GET /tasks?select=*,categories(name) + фильтры
async function loadTasks() {
  try {
    let query = "tasks?select=*,categories(name)&order=id.asc";

    if (filterCategory.value) {
      query += "&category_id=eq." + filterCategory.value;
    }
    if (filterStatus.value === "incomplete") {
      query += "&completed=eq.false";
    }
    if (filterStatus.value === "completed") {
      query += "&completed=eq.true";
    }

    const tasks = await api(query);
    render(tasks);
  } catch (e) {
    setStatus("Could not load tasks: " + e.message, "error");
  }
}

filterCategory.addEventListener("change", loadTasks);
filterStatus.addEventListener("change", loadTasks);

function render(tasks) {
  list.innerHTML = "";
  if (!tasks.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No tasks found. Add a task or change the filters.";
    list.appendChild(p);
    return;
  }
  tasks.forEach((t) => {
    const item = document.createElement("div");
    item.className = "task-item" + (t.completed ? " done" : "");
    item.dataset.id = t.id;

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = t.title;

    const desc = document.createElement("div");
    desc.className = "task-description";
    desc.textContent = t.description || "";

    // Название категории рядом с задачей
    const category = document.createElement("div");
    category.className = "task-category";
    category.textContent = "Category: " + (t.categories ? t.categories.name : "none");

    const status = document.createElement("div");
    status.className = "task-status";
    status.textContent = t.completed ? "Completed" : "Not completed";

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const toggle = document.createElement("button");
    toggle.className = "toggle-task";
    toggle.textContent = t.completed ? "Mark incomplete" : "Mark complete";
    toggle.addEventListener("click", () => toggleTask(t));

    // Выпадающий список для смены категории
    const changeCat = document.createElement("select");
    changeCat.appendChild(new Option("No category", ""));
    categories.forEach((c) => changeCat.appendChild(new Option(c.name, c.id)));
    changeCat.value = t.category_id || "";
    changeCat.addEventListener("change", () => changeCategory(t.id, changeCat.value));

    const edit = document.createElement("button");
    edit.className = "edit-task";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => startEdit(t));

    const del = document.createElement("button");
    del.className = "delete-task";
    del.textContent = "Delete";
    del.addEventListener("click", () => deleteTask(t.id));

    actions.append(toggle, changeCat, edit, del);
    item.append(title, desc, category, status, actions);
    list.appendChild(item);
  });
}

function startEdit(t) {
  editingId = t.id;
  titleInput.value = t.title;
  descInput.value = t.description || "";
  categorySelect.value = t.category_id || "";
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  titleInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  submitBtn.textContent = "Add task";
  cancelBtn.hidden = true;
}

cancelBtn.addEventListener("click", resetForm);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  // если категория не выбрана, отправляем null
  const category_id = categorySelect.value ? Number(categorySelect.value) : null;
  if (!title) {
    setStatus("Title is required.", "error");
    return;
  }
  try {
    if (editingId === null) {
      // POST /tasks
      await api("tasks", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ title, description, completed: false, category_id }),
      });
      setStatus("Task added.", "ok");
    } else {
      // PATCH /tasks?id=eq.1
      await api("tasks?id=eq." + editingId, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ title, description, category_id }),
      });
      setStatus("Task updated.", "ok");
    }
    resetForm();
    await loadTasks();
  } catch (err) {
    setStatus("Could not save the task: " + err.message, "error");
  }
});

async function toggleTask(t) {
  try {
    await api("tasks?id=eq." + t.id, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ completed: !t.completed }),
    });
    await loadTasks();
  } catch (err) {
    setStatus("Could not change the status: " + err.message, "error");
  }
}

// Смена категории у существующей задачи (PATCH /tasks?id=eq.1)
async function changeCategory(id, value) {
  try {
    await api("tasks?id=eq." + id, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ category_id: value ? Number(value) : null }),
    });
    setStatus("Category changed.", "ok");
    await loadTasks();
  } catch (err) {
    setStatus("Could not change the category: " + err.message, "error");
  }
}

async function deleteTask(id) {
  try {
    await api("tasks?id=eq." + id, { method: "DELETE" });
    if (editingId === id) resetForm();
    setStatus("Task deleted.", "ok");
    await loadTasks();
  } catch (err) {
    setStatus("Could not delete the task: " + err.message, "error");
  }
}

init();
