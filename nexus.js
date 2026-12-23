lucide.createIcons();

/* ===== HELPERS (dipakai banyak fitur) ===== */
function dateKey(d) {
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}
const todayKey = dateKey(new Date());

function loadData(key, fallback) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data === null ? fallback : data;
  } catch (e) {
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// bikin elemen + isi teks (aman, pakai textContent)
function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

function uid() {
  return Date.now() * 1000 + Math.floor(Math.random() * 1000);
}

function parseKey(key) {
  const p = key.split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}

function fmtDateLong(key) {
  return parseKey(key).toLocaleDateString("en-US",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function fmtDateShort(key) {
  return parseKey(key).toLocaleDateString("en-US",
    { day: "numeric", month: "short", year: "numeric" });
}

function monthKey(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

function fmtMoney(n) {
  return (n < 0 ? "-" : "") + "Rp " + Math.abs(Math.round(n)).toLocaleString("id-ID");
}

function fmtShortMoney(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(".0", "") + "jt";
  if (n >= 1000) return Math.round(n / 1000) + "k";
  return String(Math.round(n));
}

/* ===== SETTINGS (dibaca fitur lain, jadi ditaruh di atas) ===== */
let settings = loadData("nexus_settings", {});
if (!settings || Array.isArray(settings) || typeof settings !== "object") settings = {};
settings = Object.assign({ name: "", waterGoal: 10, sleepGoal: 8 }, settings);

/* ===== NAVIGATION ===== */
const links = document.querySelectorAll("[data-page]");
const pages = document.querySelectorAll(".page");

// halaman yang perlu dihitung ulang tiap dibuka (diisi di bagian bawah)
const pageRenderers = {};

function showPage(id) {
  links.forEach(l => l.classList.toggle("active", l.dataset.page === id));
  pages.forEach(p => p.classList.toggle("active", p.id === id));
  if (pageRenderers[id]) pageRenderers[id]();
  document.querySelector(".content").scrollTop = 0;
}

links.forEach(function (link) {
  link.addEventListener("click", function (e) {
    e.preventDefault();
    showPage(link.dataset.page);
  });
});

/* ===== HABIT TRACKER ===== */
const defaultHabits = {
  "Personal Development": ["Read a Book", "Learn English", "Learn Coding", "Practice Piano", "Learn Something New", "Self-Reflection", "Study Time"],
  "Health & Wellness": ["Drink Enough Water", "Morning Stretch", "Exercise", "Take a Shower", "Eat Regularly", "Sleep on Time", "Wake Up on Time"],
  "Daily Routine": ["Make My Bed", "Clean My Room", "Morning Routine", "Night Routine", "Plan My Day", "Tidy Up", "Limit Screen Time"],
  "Finance": ["Track Expenses", "Track Income", "Save Money", "Review Budget", "No Impulsive Spending"],
  "Mental & Emotional": ["Write a Journal", "Track My Mood", "Practice Gratitude", "Take a Break", "Spend Time Offline"]
};

function buildDefaults() {
  const out = [];
  for (const cat in defaultHabits) {
    defaultHabits[cat].forEach(name => out.push({ name: name, cat: cat, done: false }));
  }
  return out;
}

let habits = loadData("nexus_habits", null);
if (!Array.isArray(habits)) habits = buildDefaults();

function saveHabits() {
  saveData("nexus_habits", habits);
}

// reset centang tiap hari baru
if (localStorage.getItem("nexus_habits_date") !== todayKey) {
  habits.forEach(h => h.done = false);
  localStorage.setItem("nexus_habits_date", todayKey);
  saveHabits();
}

function renderHabits() {
  const list = document.getElementById("habitList");
  list.innerHTML = "";

  const cats = [...new Set(habits.map(h => h.cat))];

  cats.forEach(function (cat) {
    const title = document.createElement("h3");
    title.textContent = cat;
    list.appendChild(title);

    habits.forEach(function (habit, i) {
      if (habit.cat !== cat) return;

      const item = document.createElement("div");
      item.className = "habit-item" + (habit.done ? " done" : "");
      item.innerHTML = `
        <label>
          <input type="checkbox" ${habit.done ? "checked" : ""}>
          <span></span>
        </label>
        <button>✕</button>
      `;
      item.querySelector("span").textContent = habit.name;

      item.querySelector("input").addEventListener("change", function () {
        habits[i].done = !habits[i].done;
        saveHabits();
        renderHabits();
      });

      item.querySelector("button").addEventListener("click", function () {
        habits.splice(i, 1);
        saveHabits();
        renderHabits();
      });

      list.appendChild(item);
    });
  });

  const done = habits.filter(h => h.done).length;
  const total = habits.length;
  document.getElementById("habitCount").textContent = done + "/" + total + " completed";
  document.getElementById("habitBar").style.width = total ? (done / total * 100) + "%" : "0%";
}

document.getElementById("habitAdd").addEventListener("click", function () {
  const input = document.getElementById("habitInput");
  const name = input.value.trim();
  if (name === "") return;

  habits.push({ name: name, cat: document.getElementById("habitCat").value, done: false });
  input.value = "";
  saveHabits();
  renderHabits();
});

renderHabits();

/* ===== TO-DO LIST ===== */
const PRIORITIES = { urgent: "Urgent", high: "High", medium: "Medium", low: "Low" };
const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };
const TASK_CATS = { personal: "Personal", education: "Education", work: "Work",
  finance: "Finance", health: "Health", projects: "Projects" };

let todos = loadData("nexus_todos", []);
if (!Array.isArray(todos)) todos = [];

// task lama otomatis dilengkapi, ga ada yang hilang
todos = todos.map(t => Object.assign({ id: uid(), category: "personal", notes: "",
  due: "", time: "", remind: "", reminded: false, subtasks: [], done: false }, t));

let openTasks = new Set();    // task yang lagi di-expand
let openQuads = new Set();    // kotak matrix yang lagi "View more"
let editingTask = null;

const $todo = id => document.getElementById(id);

function saveTodos() {
  saveData("nexus_todos", todos);
}
saveTodos();

function dueInfo(t) {
  if (!t.due) return null;
  const at = parseKey(t.due);
  if (t.time) { const [h, m] = t.time.split(":").map(Number); at.setHours(h, m); }
  else at.setHours(23, 59, 59);
  const day = t.due === todayKey ? "Today" : fmtDateShort(t.due);
  return { text: day + (t.time ? " · " + t.time : ""), late: !t.done && at < new Date() };
}

// tanpa jam, reminder dihitung dari jam 09:00
function remindAt(t) {
  if (!t.due || t.remind === "") return null;
  const d = parseKey(t.due);
  const [h, m] = (t.time || "09:00").split(":").map(Number);
  d.setHours(h, m - Number(t.remind), 0, 0);
  return d;
}

function sortTasks(list) {
  const dueKey = t => (t.due || "9999-99-99") + (t.time || "99:99");
  return list.slice().sort((a, b) => a.done - b.done ||
    PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
    dueKey(a).localeCompare(dueKey(b)));
}

function checkBox(checked, label, onChange) {
  const c = el("input", "td-check");
  c.type = "checkbox";
  c.checked = checked;
  c.setAttribute("aria-label", label);
  c.addEventListener("click", e => e.stopPropagation());
  c.addEventListener("change", onChange);
  return c;
}

function toggleTask(t) {
  t.done = !t.done;
  saveTodos();
  renderTodos();
}

function renderMatrix() {
  const box = $todo("todoMatrix");
  box.innerHTML = "";

  Object.keys(PRIORITIES).forEach(function (p, i) {
    const quad = el("div", "td-quad p-" + p);
    const list = sortTasks(todos.filter(t => t.priority === p));
    const open = list.filter(t => !t.done).length;

    const head = el("p", "td-quad-head");
    head.append(el("span", "td-num", ["I", "II", "III", "IV"][i]),
      el("span", "", PRIORITIES[p]), el("small", "", open));
    quad.appendChild(head);

    if (!list.length) quad.appendChild(el("p", "td-none", "No Tasks"));

    (openQuads.has(p) ? list : list.slice(0, 5)).forEach(function (t) {
      const row = el("div", "td-mini" + (t.done ? " done" : ""));
      const text = el("button", "td-mini-text");
      text.appendChild(el("span", "", t.text));
      const due = dueInfo(t);
      if (due) text.appendChild(el("small", due.late ? "late" : "", due.text));
      text.addEventListener("click", function () {
        openTasks.add(t.id);
        renderTodos();
        document.querySelector('[data-task="' + t.id + '"]')
          .scrollIntoView({ behavior: "smooth", block: "center" });
      });
      row.append(checkBox(t.done, "Complete " + t.text, () => toggleTask(t)), text);
      quad.appendChild(row);
    });

    if (list.length > 5) {
      const more = el("button", "td-more", openQuads.has(p) ? "View less" : "View more");
      more.addEventListener("click", function () {
        openQuads.has(p) ? openQuads.delete(p) : openQuads.add(p);
        renderMatrix();
      });
      quad.appendChild(more);
    }
    box.appendChild(quad);
  });
}

function taskDetail(t) {
  const detail = el("div", "td-detail");
  if (t.notes) detail.appendChild(el("p", "td-note-text", t.notes));

  const at = remindAt(t);
  detail.appendChild(el("p", "item-meta", at
    ? "Reminder: " + fmtDateShort(dateKey(at)) + " · " + at.toTimeString().slice(0, 5)
    : "No reminder"));

  detail.appendChild(el("p", "card-label td-sub-label", "SUBTASKS"));
  t.subtasks.forEach(function (s, i) {
    const row = el("div", "td-sub" + (s.done ? " done" : ""));
    const del = el("button", "icon-btn", "✕");
    del.setAttribute("aria-label", "Delete subtask");
    del.addEventListener("click", function () {
      t.subtasks.splice(i, 1);
      saveTodos();
      renderTodos();
    });
    row.append(checkBox(s.done, s.text, function () {
      s.done = !s.done;
      saveTodos();
      renderTodos();
    }), el("span", "", s.text), del);
    detail.appendChild(row);
  });

  const addRow = el("div", "row");
  const input = el("input", "field grow td-sub-input");
  input.placeholder = "Add a step...";
  const add = el("button", "btn ghost", "Add");
  function addSub() {
    const text = input.value.trim();
    if (!text) return;
    t.subtasks.push({ text: text, done: false });
    saveTodos();
    renderTodos();
    document.querySelector('[data-task="' + t.id + '"] .td-sub-input').focus();
  }
  add.addEventListener("click", addSub);
  input.addEventListener("keydown", e => { if (e.key === "Enter") addSub(); });
  addRow.append(input, add);
  detail.appendChild(addRow);

  const actions = el("div", "td-actions");
  const edit = el("button", "btn ghost", "Edit");
  edit.addEventListener("click", () => startEditTask(t));
  const del = el("button", "btn danger", "Delete");
  del.addEventListener("click", function () {
    if (!confirm('Delete "' + t.text + '"?')) return;
    todos = todos.filter(x => x.id !== t.id);
    if (editingTask === t.id) resetTaskForm();
    saveTodos();
    renderTodos();
  });
  actions.append(edit, del);
  detail.appendChild(actions);
  return detail;
}

function renderTodos() {
  renderMatrix();
  const list = $todo("todoList");
  list.innerHTML = "";

  sortTasks(todos).forEach(function (t) {
    const isOpen = openTasks.has(t.id);
    const card = el("div", "td-task p-" + t.priority + (t.done ? " done" : ""));
    card.dataset.task = t.id;

    const row = el("div", "td-row");
    const main = el("button", "td-main");
    main.setAttribute("aria-expanded", isOpen);
    main.appendChild(el("span", "td-title", t.text));

    const meta = el("span", "td-meta");
    meta.append(el("span", "td-pri", PRIORITIES[t.priority]),
      el("span", "td-chip", TASK_CATS[t.category]));
    const due = dueInfo(t);
    if (due) meta.appendChild(el("span", "td-due" + (due.late ? " late" : ""),
      (due.late ? "Overdue · " : "") + due.text));
    main.appendChild(meta);

    if (t.subtasks.length) {
      const n = t.subtasks.filter(s => s.done).length;
      const prog = el("span", "td-prog");
      const bar = el("span", "bar");
      const fill = el("span", "fill");
      fill.style.width = (n / t.subtasks.length * 100) + "%";
      bar.appendChild(fill);
      prog.append(bar, el("small", "", n + "/" + t.subtasks.length));
      main.appendChild(prog);
    }

    main.addEventListener("click", function () {
      openTasks.has(t.id) ? openTasks.delete(t.id) : openTasks.add(t.id);
      renderTodos();
    });

    row.append(checkBox(t.done, "Complete " + t.text, () => toggleTask(t)),
      main, el("span", "td-arrow", isOpen ? "⌃" : "⌄"));
    card.appendChild(row);
    if (isOpen) card.appendChild(taskDetail(t));
    list.appendChild(card);
  });

  const left = todos.filter(t => !t.done).length;
  $todo("todoCount").textContent =
    todos.length ? left + " task(s) left" : "No tasks yet. Add one above.";
}

function resetTaskForm() {
  editingTask = null;
  ["todoInput", "todoNotes", "todoDue", "todoTime", "todoRemind"].forEach(id => $todo(id).value = "");
  $todo("todoPriority").value = "medium";
  $todo("todoCategory").value = "personal";
  $todo("todoFormTitle").textContent = "NEW TASK";
  $todo("todoAdd").textContent = "Add task";
  $todo("todoCancel").hidden = true;
  $todo("todoMsg").textContent = "";
}

function startEditTask(t) {
  editingTask = t.id;
  $todo("todoInput").value = t.text;
  $todo("todoNotes").value = t.notes;
  $todo("todoPriority").value = t.priority;
  $todo("todoCategory").value = t.category;
  $todo("todoDue").value = t.due;
  $todo("todoTime").value = t.time;
  $todo("todoRemind").value = t.remind;
  $todo("todoFormTitle").textContent = "EDIT TASK";
  $todo("todoAdd").textContent = "Save changes";
  $todo("todoCancel").hidden = false;
  $todo("todoMsg").textContent = "";
  $todo("todoForm").scrollIntoView({ behavior: "smooth" });
}

function submitTask() {
  const text = $todo("todoInput").value.trim();
  if (text === "") return;

  const data = {
    text: text,
    notes: $todo("todoNotes").value.trim(),
    priority: $todo("todoPriority").value,
    category: $todo("todoCategory").value,
    due: $todo("todoDue").value,
    time: $todo("todoTime").value,
    remind: $todo("todoRemind").value
  };
  if (data.remind !== "" && !data.due) {
    $todo("todoMsg").textContent = "Set a due date first, so the reminder knows when.";
    return;
  }

  const old = todos.find(t => t.id === editingTask);
  if (old) {
    if (old.due !== data.due || old.time !== data.time || old.remind !== data.remind) old.reminded = false;
    Object.assign(old, data);
  } else {
    todos.push(Object.assign({ id: uid(), done: false, reminded: false, subtasks: [] }, data));
  }

  if (data.remind !== "" && window.Notification && Notification.permission === "default") {
    try { Notification.requestPermission(); } catch (e) {}
  }
  resetTaskForm();
  saveTodos();
  renderTodos();
  checkReminders();
}

// reminder cuma jalan selama Nexus lagi kebuka
function checkReminders() {
  const now = new Date();
  todos.forEach(function (t) {
    const at = remindAt(t);
    if (t.done || t.reminded || !at || at > now) return;
    t.reminded = true;
    saveTodos();

    let stack = document.querySelector(".td-toasts");
    if (!stack) { stack = el("div", "td-toasts"); document.body.appendChild(stack); }
    const toast = el("div", "td-toast p-" + t.priority);
    const info = el("div");
    info.append(el("b", "", "Reminder"), el("span", "", t.text), el("small", "", dueInfo(t).text));
    const close = el("button", "icon-btn", "✕");
    close.addEventListener("click", () => toast.remove());
    toast.append(info, close);
    stack.appendChild(toast);

    if (window.Notification && Notification.permission === "granted") {
      try { new Notification("Nexus reminder", { body: t.text }); } catch (e) {}
    }
  });
}

$todo("todoAdd").addEventListener("click", submitTask);
$todo("todoCancel").addEventListener("click", resetTaskForm);
$todo("todoInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") submitTask();
});
$todo("todoClear").addEventListener("click", function () {
  const n = todos.filter(t => t.done).length;
  if (!n || !confirm("Delete " + n + " completed task(s)?")) return;
  todos = todos.filter(t => !t.done);
  if (!todos.some(t => t.id === editingTask)) resetTaskForm();
  saveTodos();
  renderTodos();
});

renderTodos();
checkReminders();
setInterval(checkReminders, 20000);

/* ===== WATER TRACKER ===== */
let waterGoal = settings.waterGoal; // ubah lewat halaman Settings

let waterHistory = loadData("nexus_water_history", {});
if (Array.isArray(waterHistory)) waterHistory = {};

function getWater() {
  return waterHistory[todayKey] || 0;
}

function setWater(n) {
  waterHistory[todayKey] = Math.max(0, n);
  saveData("nexus_water_history", waterHistory);
  renderWater();
}

function renderWater() {
  const count = getWater();
  document.getElementById("waterCount").textContent = count;
  document.getElementById("waterGoal").textContent = waterGoal;
  document.getElementById("waterBar").style.width =
    Math.min(count / waterGoal * 100, 100) + "%";
}

document.getElementById("waterPlus").addEventListener("click", function () {
  setWater(getWater() + 1);
});

document.getElementById("waterMinus").addEventListener("click", function () {
  setWater(getWater() - 1);
});

renderWater();

/* ===== MOOD TRACKER ===== */
// GANTI icon, label, dan warna di sini sesukamu!
// Daftar nama icon: lucide.dev/icons
const moods = [
  { icon: "laugh", label: "Great", color: "#6bcb77" },
  { icon: "smile", label: "Good",  color: "#6bb8ff" },
  { icon: "meh",   label: "Okay",  color: "#ffd166" },
  { icon: "frown", label: "Sad",   color: "#9b8cff" },
  { icon: "angry", label: "Angry", color: "#ff6b6b" }
];

const moodDays = 30; // mau berapa hari? ubah di sini

let moodHistory = loadData("nexus_mood_history", {});
if (Array.isArray(moodHistory)) moodHistory = {};

function renderMood() {
  const box = document.getElementById("moodOptions");
  box.innerHTML = "";

  moods.forEach(function (m, i) {
    const btn = document.createElement("button");
    btn.className = "mood-btn" + (moodHistory[todayKey] === i ? " selected" : "");
    btn.innerHTML = `<span class="mood-icon"><i data-lucide="${m.icon}"></i></span><span></span>`;
    btn.children[0].style.color = m.color;
    btn.children[1].textContent = m.label;

    btn.addEventListener("click", function () {
      moodHistory[todayKey] = i;
      saveData("nexus_mood_history", moodHistory);
      renderMood();
    });

    box.appendChild(btn);
  });

  const week = document.getElementById("moodWeek");
  week.innerHTML = "";

  for (let d = moodDays - 1; d >= 0; d--) {
    const date = new Date();
    date.setDate(date.getDate() - d);
    const idx = moodHistory[dateKey(date)];
    const has = idx !== undefined && moods[idx];

    const cell = document.createElement("div");
    cell.className = "mood-day" + (d === 0 ? " today" : "");
    cell.innerHTML = `<span class="mood-icon">${has ? `<i data-lucide="${moods[idx].icon}"></i>` : "·"}</span><span></span>`;
    if (has) cell.children[0].style.color = moods[idx].color;
    cell.children[1].textContent = date.getDate();
    week.appendChild(cell);
  }

  lucide.createIcons();
}

renderMood();

/* ===== SLEEP TRACKER ===== */
let sleepGoal = settings.sleepGoal; // ubah lewat halaman Settings

let sleepHistory = loadData("nexus_sleep_history", {});
if (Array.isArray(sleepHistory)) sleepHistory = {};

let sleepQuality = 0; // bintang yang dipilih (0 = belum)

// hitung durasi tidur dalam menit (aman kalau lewat tengah malam)
function sleepMinutes(bed, wake) {
  const b = bed.split(":").map(Number);
  const w = wake.split(":").map(Number);
  let mins = (w[0] * 60 + w[1]) - (b[0] * 60 + b[1]);
  if (mins <= 0) mins += 24 * 60;
  return mins;
}

function fmtSleep(mins) {
  return Math.floor(mins / 60) + "h " + (mins % 60) + "m";
}

function renderSleep() {
  const goalMin = sleepGoal * 60;
  const today = sleepHistory[todayKey];

  // kartu LAST NIGHT
  document.getElementById("sleepToday").textContent = today ? fmtSleep(today.mins) : "--";

  let sub = "No data yet. Log your sleep below.";
  if (today) {
    const diff = today.mins - goalMin;
    sub = today.bed + " → " + today.wake + " · " +
      (diff >= 0 ? "goal reached" : fmtSleep(-diff) + " short of goal");
  }
  document.getElementById("sleepSub").textContent = sub;
  document.getElementById("sleepBar").style.width =
    today ? Math.min(today.mins / goalMin * 100, 100) + "%" : "0%";

  // bintang quality
  const stars = document.getElementById("sleepStars");
  stars.innerHTML = "";
  for (let n = 1; n <= 5; n++) {
    const btn = document.createElement("button");
    btn.className = "sleep-star" + (n <= sleepQuality ? " on" : "");
    btn.innerHTML = `<i data-lucide="star"></i>`;
    btn.addEventListener("click", function () {
      sleepQuality = (sleepQuality === n) ? 0 : n; // klik lagi = reset
      renderSleep();
    });
    stars.appendChild(btn);
  }

  // 7 hari terakhir + statistik
  const week = document.getElementById("sleepWeek");
  week.innerHTML = "";

  let totalMins = 0, countMins = 0;
  let totalQ = 0, countQ = 0;

  for (let d = 6; d >= 0; d--) {
    const date = new Date();
    date.setDate(date.getDate() - d);
    const entry = sleepHistory[dateKey(date)];

    const col = document.createElement("div");
    col.className = "sleep-col" + (d === 0 ? " today" : "");
    col.innerHTML = `
      <div class="sleep-col-track"><div class="sleep-col-fill"></div></div>
      <span></span>
      <span class="sleep-col-time"></span>
    `;
    col.children[1].textContent = date.toLocaleDateString("en-US", { weekday: "short" });

    if (entry) {
      col.querySelector(".sleep-col-fill").style.height =
        Math.min(entry.mins / goalMin * 100, 100) + "%";
      col.children[2].textContent = fmtSleep(entry.mins);
      totalMins += entry.mins;
      countMins++;
      if (entry.quality > 0) {
        totalQ += entry.quality;
        countQ++;
      }
    } else {
      col.children[2].textContent = "-";
    }
    week.appendChild(col);
  }

  document.getElementById("sleepAvg").textContent =
    countMins ? fmtSleep(Math.round(totalMins / countMins)) : "--";
  document.getElementById("sleepAvgQ").textContent =
    countQ ? (totalQ / countQ).toFixed(1) + " / 5" : "--";

  lucide.createIcons();
}

document.getElementById("sleepSave").addEventListener("click", function () {
  const bed = document.getElementById("sleepBed").value;
  const wake = document.getElementById("sleepWake").value;
  if (!bed || !wake) return;

  sleepHistory[todayKey] = {
    bed: bed,
    wake: wake,
    mins: sleepMinutes(bed, wake),
    quality: sleepQuality
  };
  saveData("nexus_sleep_history", sleepHistory);
  renderSleep();
});

document.getElementById("sleepDelete").addEventListener("click", function () {
  delete sleepHistory[todayKey];
  saveData("nexus_sleep_history", sleepHistory);
  sleepQuality = 0;
  renderSleep();
});

// kalau hari ini udah pernah diisi, tampilkan lagi di form
const savedSleep = sleepHistory[todayKey];
if (savedSleep) {
  document.getElementById("sleepBed").value = savedSleep.bed;
  document.getElementById("sleepWake").value = savedSleep.wake;
  sleepQuality = savedSleep.quality || 0;
}

renderSleep();

/* ===== CALENDAR ===== */
let events = loadData("nexus_events", {});
if (Array.isArray(events)) events = {};

let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth();
let calSelected = todayKey;

function saveEvents() {
  saveData("nexus_events", events);
}

function renderCalendar() {
  document.getElementById("calTitle").textContent =
    new Date(calYear, calMonth, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const grid = document.getElementById("calGrid");
  grid.innerHTML = "";

  const offset = (new Date(calYear, calMonth, 1).getDay() + 6) % 7; // Senin = kolom pertama
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  for (let i = 0; i < offset; i++) grid.appendChild(el("span"));

  for (let day = 1; day <= daysInMonth; day++) {
    const key = dateKey(new Date(calYear, calMonth, day));
    const has = events[key] && events[key].length > 0;

    const btn = el("button",
      "cal-day" + (key === todayKey ? " today" : "") + (key === calSelected ? " selected" : "") + (has ? " has" : ""),
      day);
    btn.addEventListener("click", function () {
      calSelected = key;
      renderCalendar();
    });
    grid.appendChild(btn);
  }

  document.getElementById("calDayTitle").textContent = fmtDateLong(calSelected).toUpperCase();

  const list = document.getElementById("calEvents");
  list.innerHTML = "";
  const items = events[calSelected] || [];

  if (!items.length) list.appendChild(el("p", "empty", "No events on this day."));

  items.forEach(function (text, i) {
    const item = el("div", "item");
    item.appendChild(el("span", "item-title", text));

    const del = el("button", "icon-btn", "✕");
    del.addEventListener("click", function () {
      events[calSelected].splice(i, 1);
      if (!events[calSelected].length) delete events[calSelected];
      saveEvents();
      renderCalendar();
    });
    item.appendChild(del);
    list.appendChild(item);
  });
}

function addEvent() {
  const input = document.getElementById("calInput");
  const text = input.value.trim();
  if (text === "") return;

  if (!events[calSelected]) events[calSelected] = [];
  events[calSelected].push(text);
  input.value = "";
  saveEvents();
  renderCalendar();
}

document.getElementById("calPrev").addEventListener("click", function () {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
});

document.getElementById("calNext").addEventListener("click", function () {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
});

document.getElementById("calAdd").addEventListener("click", addEvent);
document.getElementById("calInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") addEvent();
});

renderCalendar();

/* ===== JOURNAL ===== */
let journal = loadData("nexus_journal", {});
if (Array.isArray(journal)) journal = {};

const journalDateEl = document.getElementById("journalDate");
const journalTextEl = document.getElementById("journalText");
journalDateEl.value = todayKey;

function loadJournalDay() {
  journalTextEl.value = journal[journalDateEl.value] || "";
  document.getElementById("journalStatus").textContent = "";
}

function renderJournal() {
  const list = document.getElementById("journalList");
  list.innerHTML = "";

  const keys = Object.keys(journal).sort().reverse();
  if (!keys.length) list.appendChild(el("p", "empty", "No entries yet."));

  keys.forEach(function (key) {
    const text = journal[key];
    const item = el("div", "item clickable");
    const left = el("div", "item-left");
    left.appendChild(el("p", "item-title", fmtDateShort(key)));
    left.appendChild(el("p", "item-meta", text.length > 90 ? text.slice(0, 90) + "…" : text));
    item.appendChild(left);

    item.addEventListener("click", function () {
      journalDateEl.value = key;
      loadJournalDay();
      document.querySelector(".content").scrollTop = 0;
    });
    list.appendChild(item);
  });
}

journalDateEl.addEventListener("change", loadJournalDay);

document.getElementById("journalSave").addEventListener("click", function () {
  const key = journalDateEl.value;
  if (!key) return;

  const text = journalTextEl.value.trim();
  if (text === "") delete journal[key];
  else journal[key] = text;

  saveData("nexus_journal", journal);
  renderJournal();
  document.getElementById("journalStatus").textContent = text === "" ? "Entry removed." : "Saved.";
});

document.getElementById("journalDelete").addEventListener("click", function () {
  const key = journalDateEl.value;
  if (!key) return;

  delete journal[key];
  saveData("nexus_journal", journal);
  journalTextEl.value = "";
  renderJournal();
  document.getElementById("journalStatus").textContent = "Entry deleted.";
});

loadJournalDay();
renderJournal();

/* ===== NOTES ===== */
let notes = loadData("nexus_notes", []);
if (!Array.isArray(notes)) notes = [];

let editingNote = null; // id note yang lagi diedit (null = bikin baru)

const noteTitleEl = document.getElementById("noteTitle");
const noteBodyEl = document.getElementById("noteBody");

function saveNotes() {
  saveData("nexus_notes", notes);
}

function resetNoteForm() {
  editingNote = null;
  noteTitleEl.value = "";
  noteBodyEl.value = "";
  document.getElementById("noteSave").textContent = "Add note";
  document.getElementById("noteCancel").hidden = true;
}

function renderNotes() {
  const list = document.getElementById("noteList");
  list.innerHTML = "";

  if (!notes.length) {
    list.appendChild(el("p", "empty", "No notes yet."));
    return;
  }

  notes.slice().sort((a, b) => b.updated - a.updated).forEach(function (note) {
    const card = el("div", "note-card");
    card.appendChild(el("p", "item-title", note.title || "Untitled"));
    card.appendChild(el("p", "note-body", note.body));

    const foot = el("div", "note-foot");
    foot.appendChild(el("span", "item-meta",
      new Date(note.updated).toLocaleDateString("en-US", { day: "numeric", month: "short" })));

    const del = el("button", "icon-btn", "✕");
    del.addEventListener("click", function (e) {
      e.stopPropagation();
      notes = notes.filter(n => n.id !== note.id);
      if (editingNote === note.id) resetNoteForm();
      saveNotes();
      renderNotes();
    });
    foot.appendChild(del);
    card.appendChild(foot);

    card.addEventListener("click", function () {
      editingNote = note.id;
      noteTitleEl.value = note.title;
      noteBodyEl.value = note.body;
      document.getElementById("noteSave").textContent = "Update note";
      document.getElementById("noteCancel").hidden = false;
      document.querySelector(".content").scrollTop = 0;
    });

    list.appendChild(card);
  });
}

document.getElementById("noteSave").addEventListener("click", function () {
  const title = noteTitleEl.value.trim();
  const body = noteBodyEl.value.trim();
  if (title === "" && body === "") return;

  if (editingNote !== null) {
    const note = notes.find(n => n.id === editingNote);
    if (note) {
      note.title = title;
      note.body = body;
      note.updated = Date.now();
    }
  } else {
    notes.push({ id: uid(), title: title, body: body, updated: Date.now() });
  }

  saveNotes();
  resetNoteForm();
  renderNotes();
});

document.getElementById("noteCancel").addEventListener("click", resetNoteForm);

renderNotes();

/* ===== TRANSACTIONS ===== */
// GANTI kategori sesukamu
const txCats = {
  expense: ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Health", "Education", "Other"],
  income: ["Allowance", "Salary", "Gift", "Other"]
};

let transactions = loadData("nexus_transactions", []);
if (!Array.isArray(transactions)) transactions = [];

let txViewMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

const txTypeEl = document.getElementById("txType");
const txCatEl = document.getElementById("txCat");
const txDateEl = document.getElementById("txDate");
txDateEl.value = todayKey;

function saveTransactions() {
  saveData("nexus_transactions", transactions);
}

function fillTxCats() {
  txCatEl.innerHTML = "";
  txCats[txTypeEl.value].forEach(function (c) {
    txCatEl.appendChild(el("option", "", c));
  });
}

function sumTx(list, type) {
  return list.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
}

function txInMonth(date) {
  return transactions.filter(t => t.date.slice(0, 7) === monthKey(date));
}

function sortTx(list) {
  return list.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

// satu baris transaksi (onDelete boleh kosong)
function txRow(t, onDelete) {
  const item = el("div", "item");
  const left = el("div", "item-left");
  left.appendChild(el("p", "item-title", t.note || t.cat));
  left.appendChild(el("p", "item-meta", t.cat + " · " + fmtDateShort(t.date)));
  item.appendChild(left);

  item.appendChild(el("span", "amt " + t.type,
    (t.type === "income" ? "+" : "-") + fmtMoney(t.amount)));

  if (onDelete) {
    const del = el("button", "icon-btn", "✕");
    del.addEventListener("click", onDelete);
    item.appendChild(del);
  }
  return item;
}

function renderTransactions() {
  document.getElementById("txMonth").textContent =
    txViewMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const list = sortTx(txInMonth(txViewMonth));
  const income = sumTx(list, "income");
  const expense = sumTx(list, "expense");

  document.getElementById("txIncome").textContent = fmtMoney(income);
  document.getElementById("txExpense").textContent = fmtMoney(expense);
  document.getElementById("txBalance").textContent = "Balance: " + fmtMoney(income - expense);

  const box = document.getElementById("txList");
  box.innerHTML = "";
  if (!list.length) box.appendChild(el("p", "empty", "No transactions this month."));

  list.forEach(function (t) {
    box.appendChild(txRow(t, function () {
      transactions = transactions.filter(x => x.id !== t.id);
      saveTransactions();
      renderTransactions();
    }));
  });
}

txTypeEl.addEventListener("change", fillTxCats);

document.getElementById("txAdd").addEventListener("click", function () {
  const amountEl = document.getElementById("txAmount");
  const amount = Number(amountEl.value);
  if (!(amount > 0)) return;

  const date = txDateEl.value || todayKey;
  transactions.push({
    id: uid(),
    type: txTypeEl.value,
    cat: txCatEl.value,
    note: document.getElementById("txNote").value.trim(),
    amount: amount,
    date: date
  });
  saveTransactions();

  amountEl.value = "";
  document.getElementById("txNote").value = "";

  // pindah ke bulan transaksi yang baru ditambah
  const d = parseKey(date);
  txViewMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  renderTransactions();
});

document.getElementById("txPrev").addEventListener("click", function () {
  txViewMonth = new Date(txViewMonth.getFullYear(), txViewMonth.getMonth() - 1, 1);
  renderTransactions();
});

document.getElementById("txNext").addEventListener("click", function () {
  txViewMonth = new Date(txViewMonth.getFullYear(), txViewMonth.getMonth() + 1, 1);
  renderTransactions();
});

fillTxCats();
renderTransactions();

/* ===== SAVINGS ===== */
let savings = loadData("nexus_savings", []);
if (!Array.isArray(savings)) savings = [];

function saveSavings() {
  saveData("nexus_savings", savings);
}

function totalSaved() {
  return savings.reduce((s, g) => s + g.saved, 0);
}

function renderSavings() {
  document.getElementById("savTotal").textContent = fmtMoney(totalSaved());

  const list = document.getElementById("savList");
  list.innerHTML = "";
  if (!savings.length) list.appendChild(el("p", "empty", "No savings goals yet. Add one above."));

  savings.forEach(function (g, i) {
    const pct = Math.round(g.saved / g.target * 100);

    const card = el("div", "card");

    const top = el("div", "item-top");
    top.appendChild(el("p", "item-title", g.name));
    const del = el("button", "icon-btn", "✕");
    del.addEventListener("click", function () {
      savings.splice(i, 1);
      saveSavings();
      renderSavings();
    });
    top.appendChild(del);
    card.appendChild(top);

    card.appendChild(el("p", "item-meta", fmtMoney(g.saved) + " / " + fmtMoney(g.target) + " · " + pct + "%"));

    const bar = el("div", "bar");
    const fill = el("div", "fill");
    fill.style.width = Math.min(pct, 100) + "%";
    bar.appendChild(fill);
    card.appendChild(bar);

    const row = el("div", "row");
    const input = el("input", "field grow");
    input.type = "number";
    input.min = "0";
    input.placeholder = "Amount (Rp)";
    input.setAttribute("inputmode", "numeric");

    const dep = el("button", "btn", "Deposit");
    const wd = el("button", "btn ghost", "Withdraw");

    dep.addEventListener("click", function () {
      const n = Number(input.value);
      if (!(n > 0)) return;
      g.saved += n;
      saveSavings();
      renderSavings();
    });
    wd.addEventListener("click", function () {
      const n = Number(input.value);
      if (!(n > 0)) return;
      g.saved = Math.max(0, g.saved - n);
      saveSavings();
      renderSavings();
    });

    row.appendChild(input);
    row.appendChild(dep);
    row.appendChild(wd);
    card.appendChild(row);

    list.appendChild(card);
  });
}

document.getElementById("savAdd").addEventListener("click", function () {
  const nameEl = document.getElementById("savName");
  const targetEl = document.getElementById("savTarget");
  const name = nameEl.value.trim();
  const target = Number(targetEl.value);
  if (name === "" || !(target > 0)) return;

  savings.push({ name: name, target: target, saved: 0 });
  nameEl.value = "";
  targetEl.value = "";
  saveSavings();
  renderSavings();
});

renderSavings();

/* ===== GOALS ===== */
let goals = loadData("nexus_goals", []);
if (!Array.isArray(goals)) goals = [];

function saveGoals() {
  saveData("nexus_goals", goals);
}

function deadlineLabel(key) {
  if (!key) return "No deadline";
  const diff = Math.round((parseKey(key) - parseKey(todayKey)) / 86400000);
  if (diff < 0) return "Overdue by " + (-diff) + " day(s) · " + fmtDateShort(key);
  if (diff === 0) return "Due today";
  return diff + " day(s) left · " + fmtDateShort(key);
}

function renderGoals() {
  const list = document.getElementById("goalList");
  list.innerHTML = "";

  const doneCount = goals.filter(g => g.progress >= 100).length;
  document.getElementById("goalCount").textContent =
    goals.length ? (goals.length - doneCount) + " active · " + doneCount + " done" : "No goals yet. Add one above.";

  goals.forEach(function (g, i) {
    const card = el("div", "card" + (g.progress >= 100 ? " done" : ""));

    const top = el("div", "item-top");
    top.appendChild(el("p", "item-title", (g.progress >= 100 ? "✓ " : "") + g.text));
    const del = el("button", "icon-btn", "✕");
    del.addEventListener("click", function () {
      goals.splice(i, 1);
      saveGoals();
      renderGoals();
    });
    top.appendChild(del);
    card.appendChild(top);

    card.appendChild(el("p", "item-meta", deadlineLabel(g.deadline)));

    const pct = el("p", "item-meta", g.progress + "%");

    const range = el("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.step = "5";
    range.value = g.progress;
    range.style.marginTop = "12px";

    range.addEventListener("input", function () {
      g.progress = Number(range.value);
      pct.textContent = g.progress + "%";
      saveGoals();
    });
    range.addEventListener("change", renderGoals); // refresh status done + hitungan

    card.appendChild(range);
    card.appendChild(pct);
    list.appendChild(card);
  });
}

function addGoal() {
  const input = document.getElementById("goalInput");
  const text = input.value.trim();
  if (text === "") return;

  goals.push({ text: text, deadline: document.getElementById("goalDate").value, progress: 0 });
  input.value = "";
  document.getElementById("goalDate").value = "";
  saveGoals();
  renderGoals();
}

document.getElementById("goalAdd").addEventListener("click", addGoal);
document.getElementById("goalInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") addGoal();
});

renderGoals();

/* ===== LEARNING ===== */
const learnUnits = { Book: "pages", Course: "lessons", Skill: "hours", Other: "units" };

let learning = loadData("nexus_learning", []);
if (!Array.isArray(learning)) learning = [];

function saveLearning() {
  saveData("nexus_learning", learning);
}

function renderLearning() {
  const list = document.getElementById("learnList");
  list.innerHTML = "";

  const doneCount = learning.filter(l => l.current >= l.total).length;
  document.getElementById("learnCount").textContent =
    learning.length ? (learning.length - doneCount) + " in progress · " + doneCount + " completed"
                    : "Nothing here yet. Add a book, course, or skill above.";

  learning.forEach(function (item, i) {
    const finished = item.current >= item.total;
    const pct = Math.round(item.current / item.total * 100);

    const card = el("div", "card" + (finished ? " done" : ""));

    const top = el("div", "item-top");
    top.appendChild(el("p", "item-title", (finished ? "✓ " : "") + item.name));
    const del = el("button", "icon-btn", "✕");
    del.addEventListener("click", function () {
      learning.splice(i, 1);
      saveLearning();
      renderLearning();
    });
    top.appendChild(del);
    card.appendChild(top);

    card.appendChild(el("p", "item-meta",
      item.type + " · " + item.current + " / " + item.total + " " + learnUnits[item.type] + " · " + pct + "%"));

    const bar = el("div", "bar");
    const fill = el("div", "fill");
    fill.style.width = Math.min(pct, 100) + "%";
    bar.appendChild(fill);
    card.appendChild(bar);

    const row = el("div", "row");
    const input = el("input", "field grow");
    input.type = "number";
    input.placeholder = "Log " + learnUnits[item.type] + " (use − to undo)";
    input.setAttribute("inputmode", "numeric");

    const btn = el("button", "btn", "Log");
    btn.addEventListener("click", function () {
      const n = Number(input.value);
      if (!n) return;
      item.current = Math.min(item.total, Math.max(0, item.current + n));
      saveLearning();
      renderLearning();
    });

    row.appendChild(input);
    row.appendChild(btn);
    card.appendChild(row);

    list.appendChild(card);
  });
}

document.getElementById("learnAdd").addEventListener("click", function () {
  const nameEl = document.getElementById("learnName");
  const totalEl = document.getElementById("learnTotal");
  const name = nameEl.value.trim();
  const total = Number(totalEl.value);
  if (name === "" || !(total > 0)) return;

  learning.push({ name: name, type: document.getElementById("learnType").value, total: total, current: 0 });
  nameEl.value = "";
  totalEl.value = "";
  saveLearning();
  renderLearning();
});

renderLearning();

/* ===== CHART HELPERS (Finance + Analytics) ===== */
// bar horizontal: items = [{ label, text, value, color }]
function renderRows(box, items, emptyText) {
  box.innerHTML = "";
  if (!items.length) {
    box.appendChild(el("p", "empty", emptyText));
    return;
  }

  const max = Math.max.apply(null, items.map(it => it.value)) || 1;

  items.forEach(function (it) {
    const row = el("div", "row-chart");

    const top = el("div", "row-chart-top");
    top.appendChild(el("span", "", it.label));
    top.appendChild(el("span", "item-meta", it.text));
    row.appendChild(top);

    const bar = el("div", "bar");
    const fill = el("div", "fill");
    fill.style.width = (it.value / max * 100) + "%";
    if (it.color) fill.style.background = it.color;
    bar.appendChild(fill);
    row.appendChild(bar);

    box.appendChild(row);
  });
}

// bar vertikal: items = [{ label, text, values: [..] }], colors = warna tiap series
function renderCols(box, items, colors, minMax) {
  box.innerHTML = "";

  let max = minMax || 0;
  items.forEach(it => it.values.forEach(v => { if (v > max) max = v; }));
  if (!max) max = 1;

  items.forEach(function (it) {
    const col = el("div", "chart-col");
    const track = el("div", "chart-track");

    it.values.forEach(function (v, idx) {
      const bar = el("div", "chart-bar");
      bar.style.height = (v / max * 100) + "%";
      bar.style.background = colors[idx];
      track.appendChild(bar);
    });

    col.appendChild(track);
    col.appendChild(el("span", "chart-label", it.label));
    col.appendChild(el("span", "chart-text", it.text));
    box.appendChild(col);
  });
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

/* ===== FINANCE OVERVIEW ===== */
let budgets = loadData("nexus_budgets", {});
if (!budgets || Array.isArray(budgets) || typeof budgets !== "object") budgets = {};

let finView = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
const FIN_COLORS = ["#60a5fa", "#4ade80", "#facc15", "#fb923c", "#f472b6", "#a78bfa", "#2dd4bf", "#cbd5e1"];
const finColor = cat => FIN_COLORS[txCats.expense.indexOf(cat)] || "#cbd5e1";
const $fin = id => document.getElementById(id);

function svg(tag, attrs) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

function axisRow(labels) {
  const row = el("div", "fn-axis");
  labels.forEach(l => row.appendChild(el("span", "", l)));
  return row;
}

// grafik garis / area. series = [{ values, color }]
function lineChart(box, series, height, labels, grid) {
  box.innerHTML = "";
  const all = series.flatMap(s => s.values);
  const min = Math.min(0, ...all);
  const max = Math.max(1, ...all);
  const y = v => 96 - (v - min) / (max - min) * 92;
  const chart = svg("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", class: "fn-line" });
  chart.style.height = height + "px";

  if (grid) [4, 35, 65, 96].forEach(gy => chart.appendChild(
    svg("line", { x1: 0, x2: 100, y1: gy, y2: gy, class: "fn-gridline" })));

  series.forEach(function (s) {
    const n = s.values.length;
    const pts = s.values.map((v, i) => [n > 1 ? i / (n - 1) * 100 : 50, y(v)]);
    let d = "M" + pts[0].join(",");
    for (let i = 1; i < n; i++) {
      const mid = (pts[i - 1][0] + pts[i][0]) / 2;
      d += " C" + mid + "," + pts[i - 1][1] + " " + mid + "," + pts[i][1] + " " + pts[i].join(",");
    }
    chart.appendChild(svg("path", { d: d + " L" + pts[n - 1][0] + ",100 L" + pts[0][0] + ",100 Z",
      fill: s.color, "fill-opacity": 0.14 }));
    chart.appendChild(svg("path", { d: d, fill: "none", stroke: s.color, "stroke-width": 2,
      "vector-effect": "non-scaling-stroke" }));
  });

  if (grid) box.appendChild(el("p", "fn-max", "Peak " + fmtShortMoney(max)));
  box.appendChild(chart);
  if (labels) box.appendChild(axisRow(labels));
}

// batang bentuk pil, bulan yang dipilih paling terang
function pillChart(box, values, labels) {
  box.innerHTML = "";
  const max = Math.max(1, ...values);
  const row = el("div", "fn-pills");
  values.forEach(function (v, i) {
    const col = el("div", "fn-pill" + (i === values.length - 1 ? " now" : ""));
    const bar = el("i");
    bar.style.height = v ? Math.max(8, v / max * 100) + "%" : "3px";
    col.title = fmtMoney(v);
    col.appendChild(bar);
    row.appendChild(col);
  });
  box.append(row, axisRow(labels));
}

function donutChart(box, rows, total) {
  box.innerHTML = "";
  const wrap = el("div", "fn-donut");
  const ring = svg("svg", { viewBox: "0 0 42 42" });
  ring.appendChild(svg("circle", { cx: 21, cy: 21, r: 16, class: "fn-track" }));
  let start = 0;
  rows.forEach(function (r) {
    const share = r.value / total * 100;
    ring.appendChild(svg("circle", { cx: 21, cy: 21, r: 16, pathLength: 100, fill: "none",
      stroke: r.color, "stroke-width": 5, transform: "rotate(-90 21 21)",
      "stroke-dasharray": Math.max(share - 0.8, 0.4) + " 100", "stroke-dashoffset": -start }));
    start += share;
  });
  const center = el("div", "fn-center");
  center.append(el("b", "", fmtShortMoney(total)), el("small", "", "Total"));
  wrap.append(ring, center);
  box.appendChild(wrap);

  if (!rows.length) box.appendChild(el("p", "empty", "No expenses this month."));
  rows.forEach(function (r) {
    const line = el("div", "fn-key");
    const dot = el("i");
    dot.style.background = r.color;
    line.append(dot, el("span", "", r.label), el("b", "", Math.round(r.value / total * 100) + "%"));
    box.appendChild(line);
  });
}

function gaugeChart(box, saved, target) {
  box.innerHTML = "";
  const pct = target ? Math.round(saved / target * 100) : 0;
  const arc = "M6,50 A44,44 0 0 1 94,50";
  const g = svg("svg", { viewBox: "0 0 100 56", class: "fn-gauge" });
  g.appendChild(svg("path", { d: arc, class: "fn-track" }));
  if (pct > 0) g.appendChild(svg("path", { d: arc, pathLength: 100, fill: "none", stroke: "#4ade80",
    "stroke-width": 9, "stroke-linecap": "round", "stroke-dasharray": Math.min(pct, 100) + " 100" }));
  box.append(g, el("p", "fn-pct", pct + "%"), el("p", "fn-big fn-mid", fmtMoney(saved)),
    el("p", "fn-sub fn-mid", target ? "of " + fmtMoney(target) + " target" : "No savings goals yet."));
}

function deltaText(box, now, before, upIsGood) {
  box.className = "fn-sub";
  if (!before) { box.textContent = "No data from the month before"; return; }
  const diff = (now - before) / before * 100;
  if (diff) box.classList.add((diff > 0) === upIsGood ? "good" : "bad");
  box.textContent = (diff > 0 ? "↗ +" : diff < 0 ? "↘ " : "") + diff.toFixed(1) + "% vs month before";
}

function renderBudget(byCat) {
  const box = $fin("finBudget");
  box.innerHTML = "";
  const cats = Object.keys(budgets);
  if (!cats.length) box.appendChild(el("p", "empty", "No budget yet. Pick a category and set a limit."));

  cats.forEach(function (cat) {
    const used = byCat[cat] || 0;
    const limit = budgets[cat];
    const pct = Math.round(used / limit * 100);
    const row = el("div", "fn-budget" + (pct > 100 ? " over" : pct >= 80 ? " near" : ""));
    const top = el("div");
    top.append(el("b", "", cat), el("span", "", fmtMoney(used) + " / " + fmtMoney(limit)));
    const bar = el("div", "fn-seg");
    for (let i = 0; i < 20; i++) bar.appendChild(el("i", i < Math.ceil(pct / 5) ? "on" : ""));
    row.append(top, bar, el("small", "", pct > 100
      ? "Over by " + fmtMoney(used - limit) : fmtMoney(limit - used) + " left"));
    box.appendChild(row);
  });
}

function renderGoalRings() {
  const box = $fin("finGoals");
  box.innerHTML = "";
  if (!savings.length) box.appendChild(el("p", "empty", "No goals yet. Add one in Savings."));
  savings.forEach(function (g) {
    const pct = Math.round(g.saved / g.target * 100);
    const row = el("div", "fn-goal");
    const ring = el("div", "fn-ring");
    ring.style.setProperty("--v", Math.min(pct, 100));
    ring.appendChild(el("span", "", pct + "%"));
    const info = el("div");
    info.append(el("b", "", g.name), el("small", "", g.saved >= g.target
      ? "Reached" : fmtMoney(g.target - g.saved) + " to go"));
    row.append(ring, info);
    box.appendChild(row);
  });
}

function renderFinance() {
  const y = finView.getFullYear(), m = finView.getMonth();
  const months = [];
  for (let k = 5; k >= 0; k--) months.push(new Date(y, m - k, 1));
  const names = months.map(d => d.toLocaleDateString("en-US", { month: "short" }));
  const incomes = months.map(d => sumTx(txInMonth(d), "income"));
  const expenses = months.map(d => sumTx(txInMonth(d), "expense"));
  const list = txInMonth(finView);
  const income = incomes[5], expense = expenses[5];

  $fin("finMonth").textContent = finView.toLocaleDateString("en-US", { month: "short", year: "numeric" });

  // total balance = semua transaksi sampai bulan yang dipilih
  const balances = months.map(function (d) {
    const upTo = transactions.filter(t => t.date.slice(0, 7) <= monthKey(d));
    return sumTx(upTo, "income") - sumTx(upTo, "expense");
  });
  $fin("finBalance").textContent = fmtMoney(balances[5]);
  $fin("finBalanceSub").textContent = "This month: " + (income >= expense ? "+" : "") + fmtMoney(income - expense);
  lineChart($fin("finSpark"), [{ values: balances, color: "#f5f5f5" }], 80, names);

  $fin("finIncome").textContent = fmtMoney(income);
  deltaText($fin("finIncomeSub"), income, incomes[4], true);
  pillChart($fin("finIncomeChart"), incomes, names);

  $fin("finExpense").textContent = fmtMoney(expense);
  deltaText($fin("finExpenseSub"), expense, expenses[4], false);
  const days = new Date(y, m + 1, 0).getDate();
  const lastDay = monthKey(finView) === monthKey(new Date()) ? new Date().getDate() : days;
  let run = 0;
  const daily = [];
  for (let d = 1; d <= Math.max(lastDay, 2); d++) {
    run += sumTx(list.filter(t => Number(t.date.slice(8)) === d), "expense");
    daily.push(run);
  }
  lineChart($fin("finExpenseChart"), [{ values: daily, color: "#f87171" }], 80, ["1", String(daily.length)]);

  lineChart($fin("finFlow"), [{ values: incomes, color: "#4ade80" }, { values: expenses, color: "#f87171" }],
    210, names, true);

  const byCat = {};
  list.filter(t => t.type === "expense").forEach(t => byCat[t.cat] = (byCat[t.cat] || 0) + t.amount);
  const rows = Object.keys(byCat)
    .map(cat => ({ label: cat, value: byCat[cat], color: finColor(cat) }))
    .sort((a, b) => b.value - a.value);
  donutChart($fin("finDonut"), rows, expense);

  renderBudget(byCat);
  gaugeChart($fin("finGauge"), totalSaved(), savings.reduce((s, g) => s + g.target, 0));
  renderGoalRings();

  const recent = $fin("finRecent");
  recent.innerHTML = "";
  const last = sortTx(transactions).slice(0, 5);
  if (!last.length) recent.appendChild(el("p", "empty", "No transactions yet."));
  last.forEach(t => recent.appendChild(txRow(t)));
}

txCats.expense.forEach(c => $fin("budgetCat").appendChild(el("option", "", c)));

$fin("budgetSave").addEventListener("click", function () {
  const input = $fin("budgetAmount");
  if (input.value === "") return;
  const amount = Number(input.value);
  const cat = $fin("budgetCat").value;
  if (amount > 0) budgets[cat] = amount;
  else delete budgets[cat];
  saveData("nexus_budgets", budgets);
  input.value = "";
  renderFinance();
});

[["finPrev", -1], ["finNext", 1]].forEach(function (item) {
  $fin(item[0]).addEventListener("click", function () {
    finView = new Date(finView.getFullYear(), finView.getMonth() + item[1], 1);
    renderFinance();
  });
});

document.querySelectorAll("#finance [data-go]").forEach(function (btn) {
  btn.addEventListener("click", () => showPage(btn.dataset.go));
});

renderFinance();

/* ===== ANALYTICS ===== */
function renderAnalytics() {
  // ringkasan
  let sleepTotal = 0, sleepN = 0, waterTotal = 0, waterN = 0;
  for (let d = 0; d < 7; d++) {
    const key = dateKey(daysAgo(d));
    if (sleepHistory[key]) { sleepTotal += sleepHistory[key].mins; sleepN++; }
    if (waterHistory[key]) { waterTotal += waterHistory[key]; waterN++; }
  }

  const moodCount = moods.map(() => 0);
  for (let d = 0; d < 30; d++) {
    const idx = moodHistory[dateKey(daysAgo(d))];
    if (idx !== undefined && moodCount[idx] !== undefined) moodCount[idx]++;
  }
  const moodTotal = moodCount.reduce((s, n) => s + n, 0);
  const topMood = moodTotal ? moods[moodCount.indexOf(Math.max.apply(null, moodCount))].label : "--";

  const stats = [
    { num: sleepN ? fmtSleep(Math.round(sleepTotal / sleepN)) : "--", label: "AVG SLEEP · 7 DAYS" },
    { num: waterN ? (waterTotal / waterN).toFixed(1) : "--", label: "AVG GLASSES · 7 DAYS" },
    { num: topMood, label: "TOP MOOD · 30 DAYS" },
    { num: todos.filter(t => t.done).length + "/" + todos.length, label: "TASKS DONE" }
  ];

  const statBox = document.getElementById("anStats");
  statBox.innerHTML = "";
  stats.forEach(function (s) {
    const card = el("div", "stat");
    card.appendChild(el("span", "stat-num", s.num));
    card.appendChild(el("small", "stat-label", s.label));
    statBox.appendChild(card);
  });

  // water + sleep, 14 hari
  const waterItems = [], sleepItems = [];
  for (let d = 13; d >= 0; d--) {
    const date = daysAgo(d);
    const key = dateKey(date);
    const w = waterHistory[key] || 0;
    const s = sleepHistory[key] ? sleepHistory[key].mins / 60 : 0;
    waterItems.push({ label: String(date.getDate()), text: w ? String(w) : "", values: [w] });
    sleepItems.push({ label: String(date.getDate()), text: s ? s.toFixed(1) : "", values: [s] });
  }
  renderCols(document.getElementById("anWater"), waterItems, ["#6bb8ff"], waterGoal);
  renderCols(document.getElementById("anSleep"), sleepItems, ["#9b8cff"], sleepGoal);

  // mood, 30 hari
  const moodRows = moodTotal
    ? moods.map((m, i) => ({ label: m.label, value: moodCount[i], text: moodCount[i] + " day(s)", color: m.color }))
    : [];
  renderRows(document.getElementById("anMood"), moodRows, "No mood logged in the last 30 days.");

  // income vs expense, 6 bulan
  const cash = [];
  const now = new Date();
  for (let k = 5; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    const list = txInMonth(d);
    cash.push({
      label: d.toLocaleDateString("en-US", { month: "short" }),
      text: "",
      values: [sumTx(list, "income"), sumTx(list, "expense")]
    });
  }
  renderCols(document.getElementById("anCash"), cash, ["#6bcb77", "#ff6b6b"]);
}

renderAnalytics();

/* ===== SETTINGS ===== */
function renderSettings() {
  document.getElementById("setName").value = settings.name;
  document.getElementById("setWater").value = settings.waterGoal;
  document.getElementById("setSleep").value = settings.sleepGoal;
}

document.getElementById("setSave").addEventListener("click", function () {
  let water = parseInt(document.getElementById("setWater").value, 10);
  if (!(water >= 1)) water = 10;
  if (water > 50) water = 50;

  let sleep = parseFloat(document.getElementById("setSleep").value);
  if (!(sleep >= 1)) sleep = 8;
  if (sleep > 16) sleep = 16;

  settings = { name: document.getElementById("setName").value.trim(), waterGoal: water, sleepGoal: sleep };
  saveData("nexus_settings", settings);

  waterGoal = water;
  sleepGoal = sleep;
  renderSettings();
  renderWater();
  renderSleep();
  renderOverview();
  document.getElementById("setMsg").textContent = "Saved.";
});

document.getElementById("dataExport").addEventListener("click", function () {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.indexOf("nexus_") === 0) data[k] = localStorage.getItem(k);
  }

  const blob = new Blob(
    [JSON.stringify({ app: "nexus", exported: new Date().toISOString(), data: data }, null, 2)],
    { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "nexus-backup-" + todayKey + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
});

document.getElementById("dataImport").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function () {
    let parsed;
    try { parsed = JSON.parse(reader.result); } catch (err) { parsed = null; }

    const msg = document.getElementById("setMsg");
    if (!parsed || parsed.app !== "nexus" || typeof parsed.data !== "object" || parsed.data === null) {
      msg.textContent = "That file is not a Nexus backup.";
      return;
    }
    if (!confirm("Import will replace your current data. Continue?")) return;

    Object.keys(parsed.data).forEach(function (k) {
      if (k.indexOf("nexus_") === 0) localStorage.setItem(k, String(parsed.data[k]));
    });
    location.reload();
  };
  reader.readAsText(file);
});

document.getElementById("dataReset").addEventListener("click", function () {
  if (!confirm("Delete ALL Nexus data? This cannot be undone.")) return;

  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.indexOf("nexus_") === 0) keys.push(k);
  }
  keys.forEach(k => localStorage.removeItem(k));
  location.reload();
});

renderSettings();

/* ===== OVERVIEW (dibangun terakhir, karena baca data semua fitur) ===== */
function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function renderOverview() {
  document.getElementById("overviewGreeting").textContent =
    greeting() + (settings.name ? ", " + settings.name : "") + ".";
  document.getElementById("overviewDate").textContent = fmtDateLong(todayKey);

  const month = txInMonth(new Date());
  const balance = sumTx(month, "income") - sumTx(month, "expense");
  const mood = moods[moodHistory[todayKey]];
  const sleepToday = sleepHistory[todayKey];

  const stats = [
    { go: "habits", num: habits.filter(h => h.done).length + "/" + habits.length, label: "HABITS TODAY" },
    { go: "todo", num: String(todos.filter(t => !t.done).length), label: "TASKS LEFT" },
    { go: "water", num: getWater() + "/" + waterGoal, label: "GLASSES OF WATER" },
    { go: "mood", num: mood ? mood.label : "--", label: "MOOD TODAY" },
    { go: "sleep", num: sleepToday ? fmtSleep(sleepToday.mins) : "--", label: "LAST NIGHT'S SLEEP" },
    { go: "savings", num: fmtMoney(totalSaved()), label: "TOTAL SAVINGS" },
    { go: "finance", num: fmtMoney(balance), label: "BALANCE THIS MONTH" }
  ];

  const box = document.getElementById("overviewStats");
  box.innerHTML = "";
  stats.forEach(function (s) {
    const card = el("div", "stat clickable");
    card.appendChild(el("span", "stat-num", s.num));
    card.appendChild(el("small", "stat-label", s.label));
    card.addEventListener("click", function () { showPage(s.go); });
    box.appendChild(card);
  });

  // event hari ini
  const evBox = document.getElementById("overviewEvents");
  evBox.innerHTML = "";
  const todayEvents = events[todayKey] || [];
  if (!todayEvents.length) evBox.appendChild(el("p", "empty", "Nothing scheduled today."));
  todayEvents.forEach(function (text) {
    const item = el("div", "item");
    item.appendChild(el("span", "item-title", text));
    evBox.appendChild(item);
  });

  // task belum selesai, prioritas tinggi dulu
  const order = PRIORITY_ORDER;
  const pending = todos.filter(t => !t.done)
    .sort((a, b) => order[a.priority] - order[b.priority])
    .slice(0, 5);

  const taskBox = document.getElementById("overviewTasks");
  taskBox.innerHTML = "";
  if (!pending.length) taskBox.appendChild(el("p", "empty", "All clear. No pending tasks."));
  pending.forEach(function (t) {
    const item = el("div", "item");
    item.appendChild(el("span", "item-title", t.text));
    item.appendChild(el("span", "dot " + t.priority));
    taskBox.appendChild(item);
  });
}

// halaman yang dihitung ulang tiap dibuka
pageRenderers.overview = renderOverview;
pageRenderers.todo = renderTodos;
pageRenderers.finance = renderFinance;
pageRenderers.analytics = renderAnalytics;
pageRenderers.settings = renderSettings;

renderOverview();

/* ===== SIDEBAR UI ===== */
{
  const sidebar = document.querySelector(".sidebar");

  // bungkus menu per grup
  sidebar.querySelectorAll(".menu-title").forEach(function (title) {
    const group = el("div", "menu-group");
    title.after(group);
    while (group.nextElementSibling && group.nextElementSibling.tagName === "A") {
      group.appendChild(group.nextElementSibling);
    }
  });

  // kotak penanda halaman aktif
  const pill = el("div", "nav-pill");
  sidebar.appendChild(pill);

  function movePill() {
    const a = sidebar.querySelector("a.active");
    if (!a) return;
    pill.style.width = a.offsetWidth + "px";
    pill.style.height = a.offsetHeight + "px";
    pill.style.transform = "translate(" + a.offsetLeft + "px, " + a.offsetTop + "px)";
  }

  const watcher = new MutationObserver(movePill);
  sidebar.querySelectorAll("a").forEach(function (a) {
    watcher.observe(a, { attributes: true, attributeFilter: ["class"] });
  });

  window.addEventListener("resize", movePill);
  document.fonts.ready.then(function () {
    movePill();
    requestAnimationFrame(() => pill.classList.add("ready"));
  });
}

/* ===== TOMBOL BUKA TUTUP SIDEBAR ===== */
{
  const sidebar = document.querySelector(".sidebar");

  const btn = el("button", "side-toggle");
  btn.innerHTML = `<i data-lucide="panel-left"></i>`;
  btn.setAttribute("aria-label", "Buka tutup sidebar");
  sidebar.prepend(btn);
  lucide.createIcons();

  // ingat posisi terakhir
  sidebar.classList.toggle("mini", loadData("nexus_sidebar", false));

  btn.addEventListener("click", function () {
    saveData("nexus_sidebar", sidebar.classList.toggle("mini"));
  });

  // biar kotak aktif ikut menyesuaikan
  new ResizeObserver(function () {
    window.dispatchEvent(new Event("resize"));
  }).observe(sidebar);
}

/* ===== CALENDAR WIDGET ===== */
{
  const grid = document.getElementById("calGrid");
  const oldCard = grid.closest(".card");
  const widget = el("div", "cw");
  const left = el("div", "cw-left");
  const right = el("div", "cw-right");
  const nextBox = el("div", "cw-next");

  // pindahin kalender lama ke panel kanan
  right.append(
    oldCard.querySelector(".cal-head"),
    oldCard.querySelector(".cal-week"),
    grid,
    nextBox
  );
  widget.append(left, right);
  oldCard.replaceWith(widget);
  right.querySelectorAll(".cal-week span").forEach(function (s, i) {
    s.textContent = "MTWTFSS"[i];
  });

  // input jam (opsional)
  const input = document.getElementById("calInput");
  const addBtn = document.getElementById("calAdd");
  const time = el("input", "field");
  time.type = "time";
  addBtn.before(time);

  function attachTime() {
    if (!time.value || !input.value.trim()) return;
    input.value = time.value + " · " + input.value.trim();
    time.value = "";
  }
  addBtn.parentElement.addEventListener("click", function (e) {
    if (e.target === addBtn) attachTime();
  }, true);
  addBtn.parentElement.addEventListener("keydown", function (e) {
    if (e.key === "Enter") attachTime();
  }, true);

  function renderLeft() {
    const d = parseKey(calSelected);
    left.innerHTML = "";
    left.appendChild(el("p", "cw-date",
      d.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()));
    left.appendChild(el("p", "cw-day", d.toLocaleDateString("en-US", { weekday: "long" })));
    left.appendChild(el("p", "cw-info", (events[calSelected] || []).length + " events"));
    left.appendChild(el("p", "cw-info", todos.filter(t => !t.done).length + " to-dos"));
    left.appendChild(el("p", "cw-title", "Reminders"));

    const order = PRIORITY_ORDER;
    const done = todos.filter(t => t.done).slice(-1);
    const pending = todos.filter(t => !t.done)
      .sort((a, b) => order[a.priority] - order[b.priority])
      .slice(0, 4 - done.length);
    const shown = done.concat(pending);

    if (!shown.length) left.appendChild(el("p", "cw-info", "Nothing to do. Suspicious."));

    shown.forEach(function (t) {
      const row = el("button", "cw-task" + (t.done ? " done" : ""));
      row.appendChild(el("span", "cw-circle", t.done ? "✓" : ""));
      const text = el("span", "", t.text);
      text.appendChild(el("small", "", t.done ? "Completed" : t.priority + " priority"));
      row.appendChild(text);
      row.addEventListener("click", function () {
        t.done = !t.done;
        saveTodos();
        renderTodos();
        renderCalendar();
      });
      left.appendChild(row);
    });
  }

  // tanggal bulan sebelum & sesudahnya (abu-abu)
  function fillGhosts() {
    const blanks = grid.querySelectorAll("span");
    const prevDays = new Date(calYear, calMonth, 0).getDate();
    blanks.forEach(function (s, i) {
      s.className = "cw-ghost";
      s.textContent = prevDays - blanks.length + i + 1;
    });
    const rest = (7 - grid.children.length % 7) % 7;
    for (let i = 1; i <= rest; i++) grid.appendChild(el("span", "cw-ghost", i));
  }

  function renderNext() {
    nextBox.innerHTML = "";
    const list = [];
    Object.keys(events).sort().forEach(function (key) {
      if (key >= todayKey) events[key].slice().sort().forEach(text => list.push({ key, text }));
    });
    if (!list.length) nextBox.appendChild(el("p", "cw-info", "No upcoming events."));

    list.slice(0, 2).forEach(function (ev) {
      const d = parseKey(ev.key);
      const m = ev.text.match(/^(\d{2}:\d{2}) · (.*)$/);
      const box = el("div", "cw-event");
      box.appendChild(el("b", "",
        d.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()));
      box.appendChild(el("span", "", m ? m[2] : ev.text));
      box.appendChild(el("span", "", m ? m[1] : "All day"));
      box.addEventListener("click", function () {
        calYear = d.getFullYear();
        calMonth = d.getMonth();
        calSelected = ev.key;
        renderCalendar();
      });
      nextBox.appendChild(box);
    });
  }

  const baseRender = renderCalendar;
  renderCalendar = function () {
    baseRender();
    fillGhosts();
    renderLeft();
    renderNext();
  };
  pageRenderers.calendar = function () { renderCalendar(); };
  renderCalendar();
}

/* ===== WEEK PLANNER ===== */
{
  const box = el("div", "wk");
  document.querySelector(".cw").after(box);

  // warna dari kata di judul event
  function colorOf(text) {
    const t = text.toLowerCase();
    if (/meet|rapat|call|zoom/.test(t)) return "#4f7cff";
    if (/design|study|belajar|kelas|class/.test(t)) return "#1fb5ad";
    if (/research|tugas|work|kerja/.test(t)) return "#e8743b";
    return "#a78bfa";
  }

  function readEvent(text) {
    const m = text.match(/^(\d{2}):(\d{2}) · (.*)$/);
    return m ? { h: Number(m[1]), time: m[1] + ":" + m[2], title: m[3] }
             : { h: null, time: "All day", title: text };
  }

  function block(ev, key) {
    const b = el("div", "wk-ev");
    b.style.setProperty("--c", colorOf(ev.title));
    b.appendChild(el("small", "", ev.time));
    b.appendChild(el("span", "", ev.title));
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      pick(key);
    });
    return b;
  }

  function pick(key) {
    const d = parseKey(key);
    calYear = d.getFullYear();
    calMonth = d.getMonth();
    calSelected = key;
    renderCalendar();
  }

  function shiftWeek(n) {
    const d = parseKey(calSelected);
    d.setDate(d.getDate() + n * 7);
    pick(dateKey(d));
  }

  function renderWeek() {
    const oldScroll = box.querySelector(".wk-scroll");
    const top = oldScroll ? oldScroll.scrollTop : 0;
    const side = oldScroll ? oldScroll.scrollLeft : 0;
    box.innerHTML = "";

    const start = parseKey(calSelected);
    start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = dateKey(d);
      const list = (events[key] || []).slice().sort().map(readEvent);
      days.push({ d: d, key: key, list: list });
    }

    const head = el("div", "wk-head");
    head.appendChild(el("b", "",
      fmtDateShort(days[0].key) + " – " + fmtDateShort(days[6].key)));
    [["‹", () => shiftWeek(-1)], ["Today", () => pick(todayKey)], ["›", () => shiftWeek(1)]]
      .forEach(function (item) {
        const btn = el("button", "btn ghost", item[0]);
        btn.addEventListener("click", item[1]);
        head.appendChild(btn);
      });
    box.appendChild(head);

    const scroll = el("div", "wk-scroll");
    const grid = el("div", "wk-grid");

    grid.appendChild(el("div", "wk-day"));
    days.forEach(function (day) {
      const cell = el("div", "wk-day" + (day.key === todayKey ? " today" : ""));
      cell.appendChild(el("span", "",
        day.d.toLocaleDateString("en-US", { weekday: "short" }) + " " + day.d.getDate()));
      grid.appendChild(cell);
    });

    grid.appendChild(el("div", "wk-time", "All day"));
    days.forEach(function (day) {
      const cell = el("div", "wk-cell");
      day.list.filter(ev => ev.h === null).forEach(ev => cell.appendChild(block(ev, day.key)));
      cell.addEventListener("click", () => pick(day.key));
      grid.appendChild(cell);
    });

    const hours = days.flatMap(day => day.list.map(ev => ev.h)).filter(h => h !== null);
    const first = Math.min(7, ...hours);
    const last = Math.max(22, ...hours);
    const now = new Date();

    for (let h = first; h <= last; h++) {
      const hh = String(h).padStart(2, "0");
      grid.appendChild(el("div", "wk-time", hh + ":00"));
      days.forEach(function (day) {
        const cell = el("div", "wk-cell");
        day.list.filter(ev => ev.h === h).forEach(ev => cell.appendChild(block(ev, day.key)));
        if (day.key === todayKey && now.getHours() === h) {
          const line = el("div", "wk-now");
          line.style.top = (now.getMinutes() / 60 * 100) + "%";
          cell.appendChild(line);
        }
        // tap kotak kosong = siap isi event di jam itu
        cell.addEventListener("click", function () {
          pick(day.key);
          const input = document.getElementById("calInput");
          input.parentElement.querySelector('input[type="time"]').value = hh + ":00";
          input.focus();
        });
        grid.appendChild(cell);
      });
    }

    scroll.appendChild(grid);
    box.appendChild(scroll);
    scroll.scrollTop = top;
    scroll.scrollLeft = side;
  }

  const baseRender = renderCalendar;
  renderCalendar = function () {
    baseRender();
    renderWeek();
  };
  renderCalendar();
}

/* ===== EVENT CATEGORY + EDIT ===== */
// warna kategori, ganti di sini kalau mau
const EVENT_COLORS = {
  Personal: "#facc15",
  Education: "#60a5fa",
  Work: "#fb923c",
  Health: "#4ade80",
  Finance: "#f472b6"
};
{
  const input = document.getElementById("calInput");
  const addBtn = document.getElementById("calAdd");
  const row = addBtn.parentElement;
  const time = row.querySelector('input[type="time"]');

  let cats = loadData("nexus_event_cats", {});
  // kategori lama -> kategori baru
  Object.keys(cats).forEach(function (k) {
    if (cats[k] === "Study") cats[k] = "Education";
    if (cats[k] === "Meeting") cats[k] = "Work";
  });
  saveData("nexus_event_cats", cats);
  let editing = null; // { key, old }

  const select = el("select", "field");
  Object.keys(EVENT_COLORS).forEach(c => select.appendChild(el("option", "", c)));
  const cancel = el("button", "btn ghost", "Cancel");
  cancel.hidden = true;
  addBtn.before(select);
  addBtn.after(cancel);

  function reset() {
    editing = null;
    input.value = "";
    time.value = "";
    select.value = "Personal";
    addBtn.textContent = "Add";
    cancel.hidden = true;
  }
  cancel.addEventListener("click", reset);

  function submit(e) {
    const text = input.value.trim();
    if (!text) return;
    const id = calSelected + "|" + text;

    if (!editing) {
      cats[id] = select.value;
      saveData("nexus_event_cats", cats);
      return; // lanjut ke addEvent yang lama
    }

    e.stopPropagation(); // jangan bikin event baru
    const list = events[editing.key];
    list[list.indexOf(editing.old)] = text;
    if (!list.includes(editing.old)) delete cats[editing.key + "|" + editing.old];
    cats[id] = select.value;
    saveData("nexus_event_cats", cats);
    saveEvents();
    reset();
    renderCalendar();
  }

  row.addEventListener("click", function (e) {
    if (e.target === addBtn) submit(e);
  }, true);
  row.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target === input) submit(e);
  }, true);

  function startEdit(text) {
    const m = text.match(/^(\d{2}:\d{2}) · (.*)$/);
    editing = { key: calSelected, old: text };
    time.value = m ? m[1] : "";
    input.value = m ? m[2] : text;
    select.value = cats[calSelected + "|" + text] || "Personal";
    addBtn.textContent = "Save";
    cancel.hidden = false;
    input.focus();
  }

  function decorate() {
    if (editing && (editing.key !== calSelected ||
        !(events[editing.key] || []).includes(editing.old))) reset();

    // tombol edit + label kategori di list
    document.querySelectorAll("#calEvents .item").forEach(function (item, i) {
      const text = events[calSelected][i];
      const del = item.querySelector(".icon-btn");
      const cat = cats[calSelected + "|" + text];
      if (cat) {
        const chip = el("span", "cat-chip", cat);
        chip.style.setProperty("--c", EVENT_COLORS[cat]);
        del.before(chip);
      }
      const edit = el("button", "icon-btn edit-btn");
      edit.innerHTML = `<i data-lucide="notebook-pen"></i>`;
      edit.setAttribute("aria-label", "Edit event");
      edit.addEventListener("click", () => startEdit(text));
      del.before(edit);
    });

    // style blok di weekly planner
    const monday = parseKey(calSelected);
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
    Array.from(document.querySelector(".wk-grid").children).forEach(function (cell, i) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + (i % 8) - 1);
      cell.querySelectorAll(".wk-ev").forEach(function (b) {
        const t = b.querySelector("small").textContent;
        const title = b.querySelector("span").textContent;
        const stored = t === "All day" ? title : t + " · " + title;
        const cat = cats[dateKey(d) + "|" + stored] || "Personal";
        b.classList.add("cat-" + cat.toLowerCase());
        b.style.setProperty("--c", EVENT_COLORS[cat]);
      });
    });
  }

  const baseRender = renderCalendar;
  renderCalendar = function () {
    baseRender();
    decorate();
  };
  renderCalendar();
}

/* ===== CUSTOM PICKER ===== */
{
  // label tombol ikut berubah kalau value diganti dari code lain
  function watchValue(node, proto, update) {
    const base = Object.getOwnPropertyDescriptor(proto, "value");
    Object.defineProperty(node, "value", {
      get: () => base.get.call(node),
      set: v => { base.set.call(node, v); update(); }
    });
    node.addEventListener("change", update);
    node.classList.add("pk-native");
    update();
  }

  function backdrop(dim) {
    const back = el("div", "pk-back" + (dim ? " dim" : ""));
    back.addEventListener("click", e => { if (e.target === back) back.remove(); });
    document.body.appendChild(back);
    return back;
  }

  function choose(node, value) {
    node.value = value;
    node.dispatchEvent(new Event("change"));
  }

  /* ----- dropdown ----- */
  document.querySelectorAll("select").forEach(function (select) {
    const btn = el("button", "pk" + (select.classList.contains("grow") ? " grow" : ""));
    const label = el("span");
    btn.append(label, el("span", "", "⌄"));
    select.after(btn);

    function update() {
      const opt = select.options[select.selectedIndex];
      label.textContent = opt ? opt.text : "";
    }
    watchValue(select, HTMLSelectElement.prototype, update);
    new MutationObserver(update).observe(select, { childList: true });

    btn.addEventListener("click", function () {
      const back = backdrop(false);
      const menu = el("div", "pk-menu");

      Array.from(select.options).forEach(function (opt) {
        const on = opt.value === select.value;
        const item = el("button", "pk-opt" + (on ? " on" : ""));
        item.append(el("span", "", opt.text), el("span", "", on ? "✓" : ""));
        item.addEventListener("click", function () {
          choose(select, opt.value);
          back.remove();
        });
        menu.appendChild(item);
      });
      back.appendChild(menu);

      // buka ke atas kalau di bawah ga muat
      const r = btn.getBoundingClientRect();
      const below = window.innerHeight - r.bottom - 16;
      const up = below < menu.offsetHeight && r.top > below;
      menu.style.minWidth = Math.max(r.width, 170) + "px";
      menu.style.maxHeight = (up ? r.top - 16 : below) + "px";
      menu.style.left = Math.min(r.left, window.innerWidth - menu.offsetWidth - 8) + "px";
      if (up) menu.style.bottom = (window.innerHeight - r.top + 8) + "px";
      else menu.style.top = (r.bottom + 8) + "px";
    });
  });

  /* ----- jam model roda ----- */
  const pad = n => String(n).padStart(2, "0");
  const ROW = 40;

  function wheel(list, start, loop, onChange) {
    const box = el("div", "pk-wheel");
    const n = list.length;
    const base = loop ? n * 3 : 0;
    let index = base + start;
    let lit = [];
    let timer;

    for (let i = 0; i < n * (loop ? 7 : 1); i++) {
      const num = el("div", "pk-num", list[i % n]);
      num.addEventListener("click", () => box.scrollTo({ top: i * ROW, behavior: "smooth" }));
      box.appendChild(num);
    }

    function mark() {
      index = Math.max(0, Math.min(box.children.length - 1, Math.round(box.scrollTop / ROW)));
      lit.forEach(c => c.classList.remove("d0", "d1", "d2"));
      lit = [];
      for (let d = -2; d <= 2; d++) {
        const c = box.children[index + d];
        if (!c) continue;
        c.classList.add("d" + Math.abs(d));
        lit.push(c);
      }
    }

    box.addEventListener("scroll", function () {
      mark();
      onChange();
      clearTimeout(timer);
      // balik ke tengah biar bisa muter terus
      timer = setTimeout(function () {
        if (loop) box.scrollTop = (base + index % n) * ROW;
      }, 150);
    });

    return {
      box: box,
      show: () => { box.scrollTop = (base + start) * ROW; mark(); },
      set: i => box.scrollTo({ top: (base + i) * ROW, behavior: "smooth" }),
      get: () => index % n
    };
  }

  const to12 = h => (h % 12 || 12);
  const ampm = h => (h < 12 ? "am" : "pm");

  document.querySelectorAll('input[type="time"]').forEach(function (input) {
    const btn = el("button", "pk");
    const label = el("span");
    btn.append(label, el("span", "", "◷"));
    input.after(btn);

    watchValue(input, HTMLInputElement.prototype, function () {
      if (!input.value) { label.textContent = "Time"; return; }
      const [h, m] = input.value.split(":").map(Number);
      label.textContent = to12(h) + ":" + pad(m) + " " + ampm(h);
    });

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      const [h, m] = input.value ? input.value.split(":").map(Number) : [9, 0];

      const back = backdrop(true);
      const sheet = el("div", "pk-sheet");

      const top = el("div", "pk-top", "Time");
      const clear = el("button", "pk-clear", "Clear");
      clear.addEventListener("click", () => { choose(input, ""); back.remove(); });
      top.appendChild(clear);

      const hourList = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(String);
      const minList = Array.from({ length: 60 }, (_, i) => pad(i));
      let hours, mins, half;
      const chips = [];

      const current = () => pad(hours.get() + half.get() * 12) + ":" + pad(mins.get());
      const sync = () => chips.forEach(c => c.el.classList.toggle("on", c.value === current()));

      hours = wheel(hourList, h % 12, true, sync);
      mins = wheel(minList, m, true, sync);
      half = wheel(["am", "pm"], h < 12 ? 0 : 1, false, sync);

      const wheels = el("div", "pk-wheels");
      wheels.append(el("div", "pk-band"), hours.box, el("span", "pk-colon", ":"), mins.box, half.box);

      const presets = el("div", "pk-presets");
      [9, 12, 16, 18].forEach(function (ph) {
        const chip = el("button", "pk-preset", to12(ph) + " " + ampm(ph));
        chip.addEventListener("click", function () {
          hours.set(ph % 12);
          mins.set(0);
          half.set(ph < 12 ? 0 : 1);
        });
        chips.push({ el: chip, value: pad(ph) + ":00" });
        presets.appendChild(chip);
      });

      const done = el("button", "btn pk-done", "Done");
      done.addEventListener("click", () => { choose(input, current()); back.remove(); });

      sheet.append(top, wheels, el("p", "pk-label", "Presets"), presets, done);
      back.appendChild(sheet);
      hours.show();
      mins.show();
      half.show();
      sync();
    });
  });
}

/* ===== KOLOM KANAN: UPCOMING + CHART KATEGORI ===== */
{
  const page = document.getElementById("calendar");
  const layout = el("div", "cal-layout");
  const main = el("div", "cal-main");
  const side = el("div", "cal-side");
  main.append(...Array.from(page.children).filter(c => c.tagName !== "H1"));

  const upCard = el("div", "card");
  const upList = el("div");
  upCard.append(el("p", "card-label", "UPCOMING"), el("h2", "up-title", "Next events"), upList);

  const chartCard = el("div", "card");
  const chartLabel = el("p", "card-label");
  const chart = el("div");
  chartCard.append(chartLabel, chart);

  side.append(upCard, chartCard);
  layout.append(main, side);
  page.appendChild(layout);

  function renderSide() {
    const cats = loadData("nexus_event_cats", {});
    const catOf = (key, text) => cats[key + "|" + text] || "Personal";

    // jadwal yang akan datang (maks 6)
    const next = [];
    Object.keys(events).sort().forEach(function (key) {
      if (key >= todayKey) events[key].slice().sort().forEach(text => next.push({ key, text }));
    });

    upList.innerHTML = "";
    if (!next.length) upList.appendChild(el("p", "empty", "No upcoming events."));

    let lastKey = "";
    next.slice(0, 6).forEach(function (ev) {
      if (ev.key !== lastKey) {
        lastKey = ev.key;
        upList.appendChild(el("p", "up-date", parseKey(ev.key).toLocaleDateString("en-US",
          { weekday: "short", month: "short", day: "numeric" }).toUpperCase()));
      }
      const m = ev.text.match(/^(\d{2}:\d{2}) · (.*)$/);
      const cat = catOf(ev.key, ev.text);
      const item = el("div", "up-item");
      item.style.setProperty("--c", EVENT_COLORS[cat]);
      item.append(el("b", "", m ? m[2] : ev.text), el("small", "", m ? m[1] : "All day"), el("span", "cat-chip", cat));
      item.addEventListener("click", function () {
        const d = parseKey(ev.key);
        calYear = d.getFullYear();
        calMonth = d.getMonth();
        calSelected = ev.key;
        renderCalendar();
      });
      upList.appendChild(item);
    });

    // jumlah event per kategori di bulan yang lagi dibuka
    const month = new Date(calYear, calMonth, 1);
    const count = {};
    Object.keys(EVENT_COLORS).forEach(c => count[c] = 0);
    Object.keys(events).filter(k => k.slice(0, 7) === monthKey(month)).forEach(function (key) {
      events[key].forEach(text => count[catOf(key, text)]++);
    });
    chartLabel.textContent = "CATEGORIES · " +
      month.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();
    renderRows(chart, Object.keys(count).map(c =>
      ({ label: c, value: count[c], text: count[c] + " event(s)", color: EVENT_COLORS[c] })), "");
  }

  const baseRender = renderCalendar;
  renderCalendar = function () {
    baseRender();
    renderSide();
    lucide.createIcons();
  };
  renderCalendar();
}

/* ===== FORM EVENT PINDAH KE ATAS PLANNER ===== */
document.querySelector(".wk").before(
  document.getElementById("calInput").closest(".card")
);
