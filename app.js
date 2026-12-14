// Shared data + helpers for every page.
// Everything is saved in this browser's localStorage, so no account or server is needed.

const STORE_KEY = "timeGoals.v1";
const TIMER_KEY = "timeGoals.timer";
const MAX_ACTIVITIES = 8;

// Fixed color order: each activity keeps its color for good, even if others are deleted.
const COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];

// The same eight hues, stepped for the dark background. Stored colors stay the same;
// col() picks the version to draw with.
const DARK_COLORS = {
  "#257de0": "#338ced", "#f47230": "#e76624", "#00b894": "#00a888", "#f2a600": "#d28e05",
  "#ee7fac": "#e24d8b", "#008a17": "#0aac23", "#6a4ce2": "#9887ef", "#ec4647": "#eb6263"
};
function col(c) { return DARK_COLORS[c] || c; }

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function defaultData() {
  return {
    activities: [
      { id: uid(), name: "Studying", target: 10, color: COLORS[0] },
      { id: uid(), name: "Exercise", target: 4, color: COLORS[1] },
      { id: uid(), name: "Work", target: 15, color: COLORS[2] }
    ],
    entries: []
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.activities) && Array.isArray(d.entries)) return d;
    }
  } catch (e) { /* fall through to defaults */ }
  const d = defaultData();
  saveData(d);
  return d;
}

function saveData(d) {
  localStorage.setItem(STORE_KEY, JSON.stringify(d));
}

function nextColor(d) {
  const used = new Set(d.activities.map(a => a.color));
  return COLORS.find(c => !used.has(c)) || COLORS[d.activities.length % COLORS.length];
}

function activityById(d, id) {
  return d.activities.find(a => a.id === id);
}

// ---------- Dates (all local time, weeks start Monday) ----------
function pad(n) { return String(n).padStart(2, "0"); }

function toISO(date) {
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

function fromISO(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function todayISO() { return toISO(new Date()); }

function mondayOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = (d.getDay() + 6) % 7; // Mon = 0 ... Sun = 6
  d.setDate(d.getDate() - dow);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

// Returns {start, end, days[7 ISO strings]} for the week `offset` weeks from this one.
function weekInfo(offset) {
  const start = addDays(mondayOf(new Date()), offset * 7);
  const days = [];
  for (let i = 0; i < 7; i++) days.push(toISO(addDays(start, i)));
  return { start, end: addDays(start, 6), days };
}

function formatWeekLabel(w, offset) {
  const opts = { month: "short", day: "numeric" };
  const range = w.start.toLocaleDateString(undefined, opts) + " – " + w.end.toLocaleDateString(undefined, opts);
  if (offset === 0) return "This week · " + range;
  if (offset === -1) return "Last week · " + range;
  return "Week of " + range;
}

function entriesInWeek(d, w) {
  const set = new Set(w.days);
  return d.entries.filter(e => set.has(e.date));
}

// ---------- Formatting ----------
function fmtHours(minutes) {
  const h = minutes / 60;
  if (h === 0) return "0 h";
  return (Math.round(h * 10) / 10).toLocaleString() + " h";
}

function fmtHM(minutes) {
  const m = Math.round(minutes);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return r + " min";
  if (r === 0) return h + " h";
  return h + " h " + r + " min";
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Fill any <select data-activities> with the activity list.
function fillActivitySelect(sel, d, selectedId) {
  sel.innerHTML = d.activities.map(a =>
    `<option value="${a.id}"${a.id === selectedId ? " selected" : ""}>${esc(a.name)}</option>`
  ).join("");
}
