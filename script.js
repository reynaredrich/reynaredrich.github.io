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
let todos = loadData("nexus_todos", []);
if (!Array.isArray(todos)) todos = [];

function saveTodos() {
  saveData("nexus_todos", todos);
}

function renderTodos() {
  const list = document.getElementById("todoList");
  list.innerHTML = "";

  todos.forEach(function (todo, i) {
    const item = document.createElement("div");
    item.className = "habit-item" + (todo.done ? " done" : "");
    item.innerHTML = `
      <label>
        <input type="checkbox" ${todo.done ? "checked" : ""}>
        <span></span>
      </label>
      <span class="dot ${todo.priority}"></span>
      <button>✕</button>
    `;
    item.querySelector("span").textContent = todo.text;

    item.querySelector("input").addEventListener("change", function () {
      todos[i].done = !todos[i].done;
      saveTodos();
      renderTodos();
    });

    item.querySelector("button").addEventListener("click", function () {
      todos.splice(i, 1);
      saveTodos();
      renderTodos();
    });

    list.appendChild(item);
  });

  const left = todos.filter(t => !t.done).length;
  document.getElementById("todoCount").textContent =
    todos.length ? left + " task(s) left" : "No tasks yet. Add one above.";
}

function addTodo() {
  const input = document.getElementById("todoInput");
  const text = input.value.trim();
  if (text === "") return;

  todos.push({
    text: text,
    priority: document.getElementById("todoPriority").value,
    done: false
  });
  input.value = "";
  saveTodos();
  renderTodos();
}

document.getElementById("todoAdd").addEventListener("click", addTodo);

document.getElementById("todoInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") addTodo();
});

document.getElementById("todoClear").addEventListener("click", function () {
  todos = todos.filter(t => !t.done);
  saveTodos();
  renderTodos();
});

renderTodos();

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
function renderFinance() {
  const month = txInMonth(new Date());
  const income = sumTx(month, "income");
  const expense = sumTx(month, "expense");

  document.getElementById("finSaved").textContent = fmtMoney(totalSaved());
  document.getElementById("finBalance").textContent = fmtMoney(income - expense);
  document.getElementById("finIncome").textContent = fmtMoney(income);
  document.getElementById("finExpense").textContent = fmtMoney(expense);

  // pengeluaran per kategori (bulan ini)
  const byCat = {};
  month.filter(t => t.type === "expense").forEach(function (t) {
    byCat[t.cat] = (byCat[t.cat] || 0) + t.amount;
  });
  const rows = Object.keys(byCat)
    .map(cat => ({ label: cat, value: byCat[cat], text: fmtMoney(byCat[cat]), color: "#ff6b6b" }))
    .sort((a, b) => b.value - a.value);
  renderRows(document.getElementById("finCats"), rows, "No expenses this month.");

  // 5 transaksi terakhir
  const recent = document.getElementById("finRecent");
  recent.innerHTML = "";
  const last = sortTx(transactions).slice(0, 5);
  if (!last.length) recent.appendChild(el("p", "empty", "No transactions yet."));
  last.forEach(t => recent.appendChild(txRow(t)));
}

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
  const order = { high: 0, medium: 1, low: 2 };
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
pageRenderers.finance = renderFinance;
pageRenderers.analytics = renderAnalytics;
pageRenderers.settings = renderSettings;

renderOverview();
