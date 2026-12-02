/* ==============================
   ZIDAN HABIT TRACKER — APP.JS
   ============================== */

'use strict';

// ─── STATE ───────────────────────────────────────────────────────────────────

const STATE = {
  habits: [],         // [{id, name, emoji, color, freq, logs: {YYYY-MM-DD: true}}]
  currentYear: 0,
  currentMonth: 0,    // 0-indexed
  editingId: null,    // null = new habit, string = editing existing
  selectedEmoji: '⚡',
  selectedColor: '#7B2FFF',
  selectedFreq: 7,
};

const STORAGE_KEY = 'zidan_habits_v1';

const COLOR_GLOW = {
  '#7B2FFF': 'rgba(123,47,255,0.4)',
  '#00E5FF': 'rgba(0,229,255,0.35)',
  '#FF2D78': 'rgba(255,45,120,0.35)',
  '#00FF87': 'rgba(0,255,135,0.35)',
  '#FFB800': 'rgba(255,184,0,0.35)',
  '#FF6B35': 'rgba(255,107,53,0.35)',
};

// ─── INIT ─────────────────────────────────────────────────────────────────────

function init() {
  const now = new Date();
  STATE.currentYear  = now.getFullYear();
  STATE.currentMonth = now.getMonth();
  loadFromStorage();
  bindEvents();
  renderAll();
}

// ─── STORAGE ──────────────────────────────────────────────────────────────────

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) STATE.habits = JSON.parse(raw);
  } catch (e) {
    STATE.habits = [];
  }
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE.habits));
  } catch (e) { /* quota exceeded — silent */ }
}

// ─── DATE UTILS ───────────────────────────────────────────────────────────────

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function dateKey(year, month, day) {
  return `${year}-${pad(month+1)}-${pad(day)}`;
}

function pad(n) { return String(n).padStart(2, '0'); }

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function firstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay(); // 0=Sun
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const DAY_LABELS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

// ─── RENDER ALL ───────────────────────────────────────────────────────────────

function renderAll() {
  renderMonthNav();
  renderHabits();
  renderProgress();
  renderStreak();
}

// ─── MONTH NAV ────────────────────────────────────────────────────────────────

function renderMonthNav() {
  document.getElementById('monthName').textContent = MONTH_NAMES[STATE.currentMonth];
  document.getElementById('monthYear').textContent = STATE.currentYear;
}

// ─── HABITS GRID ──────────────────────────────────────────────────────────────

function renderHabits() {
  const grid = document.getElementById('habitsGrid');
  const empty = document.getElementById('emptyState');
  grid.innerHTML = '';

  if (!STATE.habits.length) {
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';

  STATE.habits.forEach(habit => {
    const card = buildHabitCard(habit);
    grid.appendChild(card);
  });
}

function buildHabitCard(habit) {
  const today = todayKey();
  const checked = !!(habit.logs && habit.logs[today]);
  const streak  = calcStreak(habit);
  const glow    = COLOR_GLOW[habit.color] || 'rgba(123,47,255,0.4)';

  const card = document.createElement('div');
  card.className = 'habit-card' + (checked ? ' checked' : '');
  card.dataset.id = habit.id;
  card.style.setProperty('--card-color', habit.color);
  card.style.setProperty('--card-glow',  glow);

  // Week dots — last 7 days
  const weekDots = buildWeekDots(habit);

  card.innerHTML = `
    <div class="habit-card-top">
      <span class="habit-emoji">${habit.emoji}</span>
      <div class="habit-check">${checked ? '✓' : ''}</div>
    </div>
    <div class="habit-name">${escHtml(habit.name)}</div>
    <div class="habit-streak-row">
      <div>
        <div class="habit-streak-num">${streak}</div>
        <div class="habit-streak-label">day streak</div>
      </div>
    </div>
    <div class="habit-week-dots">${weekDots}</div>
  `;

  // 3D tilt on mouse (desktop) / touch (mobile)
  card.addEventListener('pointerdown', onCardPointerDown);
  card.addEventListener('click', () => toggleHabit(habit.id));

  return card;
}

function buildWeekDots(habit) {
  let dots = '';
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const done = !!(habit.logs && habit.logs[key]);
    dots += `<div class="week-dot${done ? ' done' : ''}"></div>`;
  }
  return dots;
}

function onCardPointerDown(e) {
  const card = e.currentTarget;
  const rect  = card.getBoundingClientRect();
  const cx = rect.left + rect.width  / 2;
  const cy = rect.top  + rect.height / 2;
  const dx = (e.clientX - cx) / (rect.width  / 2);
  const dy = (e.clientY - cy) / (rect.height / 2);
  card.style.transform = `rotateX(${-dy * 10}deg) rotateY(${dx * 10}deg) scale(0.97)`;

  const reset = () => {
    card.style.transform = '';
    document.removeEventListener('pointerup', reset);
  };
  document.addEventListener('pointerup', reset);
}

// ─── TOGGLE HABIT ─────────────────────────────────────────────────────────────

function toggleHabit(id) {
  const habit = STATE.habits.find(h => h.id === id);
  if (!habit) return;
  if (!habit.logs) habit.logs = {};
  const key = todayKey();
  if (habit.logs[key]) {
    delete habit.logs[key];
    showToast(`${habit.emoji} Unmarked`);
  } else {
    habit.logs[key] = true;
    showToast(`${habit.emoji} Done! 🔥`);
    pulseCard(id);
  }
  saveToStorage();
  renderAll();
}

function pulseCard(id) {
  const card = document.querySelector(`[data-id="${id}"]`);
  if (!card) return;
  card.style.transform = 'scale(1.06)';
  setTimeout(() => { card.style.transform = ''; }, 200);
}

// ─── PROGRESS ─────────────────────────────────────────────────────────────────

function renderProgress() {
  const today = todayKey();
  const total  = STATE.habits.length;
  const done   = STATE.habits.filter(h => h.logs && h.logs[today]).length;
  const pct    = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('progressPct').textContent  = `${pct}%`;
  document.getElementById('progressFill').style.width = `${pct}%`;
}

// ─── STREAK (global best) ─────────────────────────────────────────────────────

function renderStreak() {
  let best = 0;
  STATE.habits.forEach(h => {
    const s = calcStreak(h);
    if (s > best) best = s;
  });
  document.getElementById('streakCount').textContent = best;
}

function calcStreak(habit) {
  if (!habit.logs) return 0;
  let streak = 0;
  const d = new Date();
  // If not done today, start checking from yesterday
  if (!habit.logs[todayKey()]) d.setDate(d.getDate() - 1);
  while (true) {
    const key = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    if (!habit.logs[key]) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

// ─── ADD / EDIT MODAL ─────────────────────────────────────────────────────────

function openAddModal(id = null) {
  STATE.editingId = id;
  const modal    = document.getElementById('modalOverlay');
  const title    = document.getElementById('modalTitle');
  const nameInp  = document.getElementById('habitName');
  const freqVal  = document.getElementById('freqVal');

  if (id) {
    const habit = STATE.habits.find(h => h.id === id);
    if (!habit) return;
    title.textContent   = 'EDIT HABIT';
    nameInp.value       = habit.name;
    STATE.selectedEmoji = habit.emoji;
    STATE.selectedColor = habit.color;
    STATE.selectedFreq  = habit.freq || 7;
  } else {
    title.textContent   = 'NEW HABIT';
    nameInp.value       = '';
    STATE.selectedEmoji = '⚡';
    STATE.selectedColor = '#7B2FFF';
    STATE.selectedFreq  = 7;
  }

  freqVal.textContent = STATE.selectedFreq;
  refreshEmojiSelection();
  refreshColorSelection();

  modal.style.display = 'flex';
  setTimeout(() => nameInp.focus(), 300);
}

function closeModal() {
  document.getElementById('modalOverlay').style.display = 'none';
  STATE.editingId = null;
}

function saveHabit() {
  const name = document.getElementById('habitName').value.trim();
  if (!name) { showToast('Give it a name first!'); return; }

  if (STATE.editingId) {
    const habit   = STATE.habits.find(h => h.id === STATE.editingId);
    if (!habit) return;
    habit.name  = name;
    habit.emoji = STATE.selectedEmoji;
    habit.color = STATE.selectedColor;
    habit.freq  = STATE.selectedFreq;
    showToast(`${habit.emoji} Updated!`);
  } else {
    STATE.habits.push({
      id:    crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36),
      name,
      emoji: STATE.selectedEmoji,
      color: STATE.selectedColor,
      freq:  STATE.selectedFreq,
      logs:  {},
    });
    showToast('Habit added 🚀');
  }

  saveToStorage();
  closeModal();
  renderAll();
}

function deleteHabit(id) {
  const idx = STATE.habits.findIndex(h => h.id === id);
  if (idx === -1) return;
  const name = STATE.habits[idx].name;
  STATE.habits.splice(idx, 1);
  saveToStorage();
  renderAll();
  renderEditList();
  showToast(`"${name}" removed`);
}

// ─── EMOJI / COLOR PICKER ─────────────────────────────────────────────────────

function refreshEmojiSelection() {
  document.querySelectorAll('#emojiPicker span').forEach(el => {
    el.classList.toggle('selected', el.dataset.emoji === STATE.selectedEmoji);
  });
}

function refreshColorSelection() {
  document.querySelectorAll('#colorPicker span').forEach(el => {
    el.classList.toggle('selected', el.dataset.color === STATE.selectedColor);
  });
}

// ─── MONTHLY CALENDAR ─────────────────────────────────────────────────────────

function openMonthlyView() {
  const section  = document.getElementById('monthlySection');
  const select   = document.getElementById('calendarHabitSelect');

  // Build habit select
  select.innerHTML = STATE.habits.map(h =>
    `<option value="${h.id}">${h.emoji} ${escHtml(h.name)}</option>`
  ).join('');

  section.style.display = 'block';
  renderCalendar();
}

function closeMonthlyView() {
  document.getElementById('monthlySection').style.display = 'none';
}

function renderCalendar() {
  const grid   = document.getElementById('calendarGrid');
  const select = document.getElementById('calendarHabitSelect');
  const habitId = select.value;
  const habit   = STATE.habits.find(h => h.id === habitId);

  grid.innerHTML = '';

  // Day-of-week headers
  DAY_LABELS.forEach(d => {
    const lbl = document.createElement('div');
    lbl.className   = 'cal-day-label';
    lbl.textContent = d;
    grid.appendChild(lbl);
  });

  const year  = STATE.currentYear;
  const month = STATE.currentMonth;
  const days  = daysInMonth(year, month);
  const first = firstDayOfMonth(year, month);
  const today = todayKey();
  const now   = new Date();

  // Empty slots before first
  for (let i = 0; i < first; i++) {
    const el = document.createElement('div');
    el.className = 'cal-day empty';
    grid.appendChild(el);
  }

  for (let d = 1; d <= days; d++) {
    const key     = dateKey(year, month, d);
    const done    = !!(habit && habit.logs && habit.logs[key]);
    const isToday = key === today;
    const isFuture = new Date(year, month, d) > now;

    const el = document.createElement('div');
    let cls  = 'cal-day';
    if (done)      cls += ' done';
    else if (isToday)   cls += ' today';
    else if (isFuture)  cls += ' future';

    el.className   = cls;
    el.textContent = d;

    if (habit) {
      el.style.setProperty('--habit-color', habit.color);
      el.style.setProperty('--habit-glow',  COLOR_GLOW[habit.color] || 'rgba(123,47,255,0.4)');
    }

    // Tap to toggle past/today days
    if (!isFuture && habit) {
      el.addEventListener('click', () => {
        if (!habit.logs) habit.logs = {};
        if (habit.logs[key]) delete habit.logs[key];
        else habit.logs[key] = true;
        saveToStorage();
        renderCalendar();
        renderAll();
      });
      el.style.cursor = 'pointer';
    }

    grid.appendChild(el);
  }
}

// ─── STATS ────────────────────────────────────────────────────────────────────

function openStats() {
  const body = document.getElementById('statsBody');
  body.innerHTML = '';

  if (!STATE.habits.length) {
    body.innerHTML = '<p style="color:var(--text-dim);text-align:center;padding:20px;">No habits yet.</p>';
  } else {
    STATE.habits.forEach(h => {
      const streak   = calcStreak(h);
      const total    = Object.keys(h.logs || {}).length;
      const color    = h.color || '#7B2FFF';
      const row = document.createElement('div');
      row.className = 'stat-row';
      row.innerHTML = `
        <div class="stat-emoji">${h.emoji}</div>
        <div class="stat-info">
          <div class="stat-name">${escHtml(h.name)}</div>
          <div class="stat-nums">${total} total days logged</div>
        </div>
        <div class="stat-streak" style="color:${color}">${streak}🔥</div>
      `;
      body.appendChild(row);
    });
  }

  document.getElementById('statsOverlay').style.display = 'flex';
}

function closeStats() {
  document.getElementById('statsOverlay').style.display = 'none';
}

// ─── EDIT LIST ────────────────────────────────────────────────────────────────

function openEditMode() {
  document.getElementById('editOverlay').style.display = 'flex';
  renderEditList();
}

function closeEditMode() {
  document.getElementById('editOverlay').style.display = 'none';
}

function renderEditList() {
  const list = document.getElementById('editList');
  list.innerHTML = '';

  if (!STATE.habits.length) {
    list.innerHTML = '<p style="color:var(--text-dim);text-align:center;padding:20px;">No habits to manage.</p>';
    return;
  }

  STATE.habits.forEach(h => {
    const item = document.createElement('div');
    item.className = 'edit-item';
    item.innerHTML = `
      <div class="edit-item-emoji">${h.emoji}</div>
      <div class="edit-item-name">${escHtml(h.name)}</div>
      <div class="edit-item-actions">
        <button class="btn-edit-habit" data-id="${h.id}" title="Edit">✏️</button>
        <button class="btn-delete-habit" data-id="${h.id}" title="Delete">🗑</button>
      </div>
    `;
    list.appendChild(item);
  });

  list.querySelectorAll('.btn-edit-habit').forEach(btn => {
    btn.addEventListener('click', () => {
      closeEditMode();
      openAddModal(btn.dataset.id);
    });
  });

  list.querySelectorAll('.btn-delete-habit').forEach(btn => {
    btn.addEventListener('click', () => deleteHabit(btn.dataset.id));
  });
}

// ─── NAV STATE ────────────────────────────────────────────────────────────────

function setNavActive(id) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById(id);
  if (btn) btn.classList.add('active');
}

// ─── TOAST ────────────────────────────────────────────────────────────────────

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ─── EVENT BINDING ────────────────────────────────────────────────────────────

function bindEvents() {

  // Month nav
  document.getElementById('prevMonth').addEventListener('click', () => {
    STATE.currentMonth--;
    if (STATE.currentMonth < 0) { STATE.currentMonth = 11; STATE.currentYear--; }
    renderAll();
    if (document.getElementById('monthlySection').style.display !== 'none') renderCalendar();
  });

  document.getElementById('nextMonth').addEventListener('click', () => {
    STATE.currentMonth++;
    if (STATE.currentMonth > 11) { STATE.currentMonth = 0; STATE.currentYear++; }
    renderAll();
    if (document.getElementById('monthlySection').style.display !== 'none') renderCalendar();
  });

  // Bottom nav
  document.getElementById('navToday').addEventListener('click', () => {
    closeMonthlyView();
    setNavActive('navToday');
  });

  document.getElementById('navMonthly').addEventListener('click', () => {
    if (!STATE.habits.length) { showToast('Add a habit first!'); return; }
    openMonthlyView();
    setNavActive('navMonthly');
  });

  document.getElementById('navAdd').addEventListener('click', () => {
    openAddModal();
  });

  document.getElementById('navStats').addEventListener('click', () => {
    openStats();
    setNavActive('navStats');
  });

  document.getElementById('navEdit').addEventListener('click', () => {
    openEditMode();
    setNavActive('navEdit');
  });

  // Modal
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('btnSave').addEventListener('click', saveHabit);
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  // Emoji picker
  document.getElementById('emojiPicker').addEventListener('click', e => {
    const el = e.target.closest('[data-emoji]');
    if (!el) return;
    STATE.selectedEmoji = el.dataset.emoji;
    refreshEmojiSelection();
  });

  // Color picker
  document.getElementById('colorPicker').addEventListener('click', e => {
    const el = e.target.closest('[data-color]');
    if (!el) return;
    STATE.selectedColor = el.dataset.color;
    refreshColorSelection();
  });

  // Frequency
  document.getElementById('freqMinus').addEventListener('click', () => {
    if (STATE.selectedFreq > 1) STATE.selectedFreq--;
    document.getElementById('freqVal').textContent = STATE.selectedFreq;
  });

  document.getElementById('freqPlus').addEventListener('click', () => {
    if (STATE.selectedFreq < 7) STATE.selectedFreq++;
    document.getElementById('freqVal').textContent = STATE.selectedFreq;
  });

  // Monthly view
  document.getElementById('closeMonthly').addEventListener('click', () => {
    closeMonthlyView();
    setNavActive('navToday');
  });

  document.getElementById('calendarHabitSelect').addEventListener('change', renderCalendar);

  // Stats
  document.getElementById('statsClose').addEventListener('click', closeStats);
  document.getElementById('statsOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('statsOverlay')) closeStats();
  });

  // Edit
  document.getElementById('editClose').addEventListener('click', closeEditMode);
  document.getElementById('editOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('editOverlay')) closeEditMode();
  });

  // Keyboard
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal();
      closeStats();
      closeEditMode();
    }
    if (e.key === 'Enter' && document.getElementById('modalOverlay').style.display !== 'none') {
      saveHabit();
    }
  });
}

// ─── BOOT ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
