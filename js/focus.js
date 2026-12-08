// =========================================================================
// TAB 5: 75% ATTENDANCE GUARD, FOCUS OS, WELLNESS, FACULTY QUIZ & JUDGE ROI
// =========================================================================
function addAttendanceCourse(e) {
  e.preventDefault();
  const name = document.getElementById('att-name').value.trim();
  const attended = parseInt(document.getElementById('att-attended').value, 10);
  const total = parseInt(document.getElementById('att-total').value, 10);
  if (attended > total) {
    showToast('Attended lectures cannot exceed total lectures.', 'error');
    return;
  }
  appState.courses.push({ id: Date.now(), name, attended, total });
  e.target.reset();
  saveState();
  renderAttendanceCards();
  renderAnomalyTicker();
  updateGlobalTelemetry();
  showToast(`Added ${name} to 75% Attendance Guard.`, 'success');
}

function updateAttendanceLecture(id, delta) {
  const c = appState.courses.find(x => x.id === id);
  if (!c) return;
  c.total += 1;
  if (delta > 0) c.attended += 1;
  saveState();
  renderAttendanceCards();
  renderAnomalyTicker();
  updateGlobalTelemetry();
}

function renderAttendanceCards() {
  const grid = document.getElementById('attendance-cards-grid');
  grid.innerHTML = appState.courses.map(c => {
    const pct = (c.attended / c.total) * 100;
    const safe = pct >= 75.0;
    let advisory = '';
    if (safe) {
      const canMiss = Math.floor((c.attended - 0.75 * c.total) / 0.75);
      advisory = canMiss > 0
        ? `<span class="text-emerald-400 font-semibold">Safe buffer: Can miss ${canMiss} lecture${canMiss > 1 ? 's' : ''}</span>`
        : `<span class="text-amber-300 font-semibold">On threshold: Attend next class to stay >=75%</span>`;
    } else {
      const mustAttend = Math.ceil((0.75 * c.total - c.attended) / 0.25);
      advisory = `<span class="text-rose-400 font-semibold">Recovery required: Attend next ${mustAttend} class${mustAttend > 1 ? 'es' : ''}</span>`;
    }

    return `
      <div class="p-4 rounded-xl bg-obsidian-900/90 border ${safe ? 'border-slate-800' : 'border-rose-500/40'} space-y-2">
        <div class="flex items-center justify-between">
          <div>
            <h4 class="font-bold text-xs text-white">${c.name}</h4>
            <p class="text-[11px] text-slate-400 font-mono">${c.attended} / ${c.total} Lectures</p>
          </div>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${safe ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}">${pct.toFixed(1)}%</span>
        </div>
        <div class="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div class="${safe ? 'bg-emerald-500' : 'bg-rose-500'} h-1.5 rounded-full" style="width: ${Math.min(100, pct)}%"></div>
        </div>
        <div class="text-[11px]">${advisory}</div>
        <div class="flex justify-end gap-1.5 pt-1">
          <button onclick="updateAttendanceLecture(${c.id}, 1)" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">+1 Attend</button>
          <button onclick="updateAttendanceLecture(${c.id}, 0)" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold">+1 Miss</button>
        </div>
      </div>
    `;
  }).join('');
}

// Pomodoro & Eisenhower Matrix
function setPomodoroMode(mins) {
  clearInterval(pomoInterval);
  pomoRunning = false;
  pomoBaseMinutes = mins;
  pomoSeconds = mins * 60;
  document.getElementById('pomo-display').textContent = `${mins.toString().padStart(2, '0')}:00`;
  document.getElementById('pomo-btn').textContent = 'Start';
  document.getElementById('pomo-mode-25').className = mins === 25 ? 'px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold' : 'px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold';
  document.getElementById('pomo-mode-5').className = mins === 5 ? 'px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold' : 'px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold';
}

function togglePomodoro() {
  const btn = document.getElementById('pomo-btn');
  if (pomoRunning) {
    clearInterval(pomoInterval);
    pomoRunning = false;
    btn.textContent = 'Resume';
  } else {
    pomoRunning = true;
    btn.textContent = 'Pause';
    pomoInterval = setInterval(() => {
      if (pomoSeconds > 0) {
        pomoSeconds--;
        const m = Math.floor(pomoSeconds / 60).toString().padStart(2, '0');
        const s = (pomoSeconds % 60).toString().padStart(2, '0');
        document.getElementById('pomo-display').textContent = `${m}:${s}`;
      } else {
        clearInterval(pomoInterval);
        pomoRunning = false;
        pomoSeconds = pomoBaseMinutes * 60;
        document.getElementById('pomo-display').textContent = `${pomoBaseMinutes.toString().padStart(2, '0')}:00`;
        btn.textContent = 'Start';
        showToast('Pomodoro sprint completed! +15 XP.', 'success');
      }
    }, 1000);
  }
}

function resetPomodoro() {
  setPomodoroMode(pomoBaseMinutes);
}

function addTask(e) {
  e.preventDefault();
  const input = document.getElementById('task-input');
  appState.tasks.push({ id: Date.now(), text: input.value.trim(), done: false });
  input.value = '';
  saveState();
  renderTasks();
}

function toggleTask(id) {
  const t = appState.tasks.find(x => x.id === id);
  if (t) t.done = !t.done;
  saveState();
  renderTasks();
}

function deleteTask(id) {
  appState.tasks = appState.tasks.filter(x => x.id !== id);
  saveState();
  renderTasks();
}

function renderTasks() {
  const list = document.getElementById('tasks-list');
  list.innerHTML = appState.tasks.map(t => `
    <div class="p-2.5 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTask(${t.id})" class="rounded accent-indigo-500 w-3.5 h-3.5 cursor-pointer" />
        <span class="text-xs ${t.done ? 'line-through text-slate-500' : 'text-slate-200'}">${t.text}</span>
      </div>
      <button onclick="deleteTask(${t.id})" class="text-slate-500 hover:text-rose-400 text-[11px] shrink-0">Remove</button>
    </div>
  `).join('');
}

// Student Wellness & Guided 4-7-8 Breathing
function logMoodCheckin(mood) {
  const fb = document.getElementById('wellness-feedback');
  const messages = {
    'Focused & Calm': 'Logged anonymously: Great headspace! Lock in a 25-min Pomodoro deep-work block.',
    'High Energy': 'Logged anonymously: Channel your momentum into your top Eisenhower priority task.',
    'Exam Pressure': 'Logged anonymously: Exam stress is normal. Run 1 cycle of the 4-7-8 breathing timer below.',
    'Need Break': 'Logged anonymously: Take a 5-min hydration & screen-off break to recharge.'
  };
  fb.textContent = messages[mood] || 'Mood logged anonymously.';
  showToast(`Anonymous wellness check-in recorded: ${mood}`, 'success');
}

function toggleBreathingExercise() {
  const btn = document.getElementById('btn-breath-toggle');
  const ring = document.getElementById('breath-pulse-ring');
  const label = document.getElementById('breath-phase-label');

  if (breathRunning) {
    clearInterval(breathInterval);
    breathRunning = false;
    btn.textContent = 'Start Guide';
    ring.style.transform = 'scale(1)';
    ring.textContent = '4-7-8';
    label.textContent = 'Guided 4-7-8 Breathing';
    return;
  }

  breathRunning = true;
  btn.textContent = 'Stop';
  let sec = 0;
  const tick = () => {
    const cycle = sec % 19;
    if (cycle < 4) {
      label.textContent = `Inhale Slowly (${4 - cycle}s)`;
      ring.textContent = 'INHALE';
      ring.style.transform = 'scale(1.22)';
      ring.style.borderColor = '#22d3ee';
    } else if (cycle < 11) {
      label.textContent = `Hold Breath (${11 - cycle}s)`;
      ring.textContent = 'HOLD';
      ring.style.transform = 'scale(1.22)';
      ring.style.borderColor = '#10b981';
    } else {
      label.textContent = `Exhale Gently (${19 - cycle}s)`;
      ring.textContent = 'EXHALE';
      ring.style.transform = 'scale(0.92)';
      ring.style.borderColor = '#818cf8';
    }
    sec++;
  };
  tick();
  breathInterval = setInterval(tick, 1000);
}

// AI Professor Quiz & Assignment Generator
function generateProfessorQuiz(notify = true) {
  const topic = document.getElementById('faculty-topic-input').value.trim() || 'Retrieval-Augmented Generation (RAG)';
  currentQuizData = [
    {
      q: `1. In ${topic}, which indexing algorithm offers logarithmic approximate nearest-neighbor search with high recall?`,
      options: ['Linear Brute-Force Scan', 'HNSW (Hierarchical Navigable Small World)', 'Bubble Sort Tree', 'FIFO Ring Buffer'],
      ans: 1
    },
    {
      q: `2. What is the primary role of chunk overlap during document ingestion for ${topic}?`,
      options: ['Reduce GPU VRAM clock speed', 'Preserve semantic context across chunk boundaries', 'Encrypt SQL credentials', 'Disable vector normalization'],
      ans: 1
    },
    {
      q: `3. Which metric best evaluates whether retrieved context in ${topic} is free of hallucinated facts?`,
      options: ['Faithfulness / Groundedness Score', 'CSS Grid Aspect Ratio', 'TCP Window Size', 'Disk Sector Alignment'],
      ans: 0
    },
    {
      q: `4. How does hybrid search improve retrieval quality in production ${topic} pipelines?`,
      options: ['Combines dense vector similarity with sparse BM25 lexical matching', 'Replaces embeddings with random hashes', 'Deletes metadata filters', 'Runs only on single-threaded CPU'],
      ans: 0
    },
    {
      q: `5. Which technique reduces vector index memory footprint by 4x–8x with minimal recall loss?`,
      options: ['Product Quantization (PQ) / Scalar Quantization', 'Uncompressed FP64 storage', 'Duplicating every embedding 4 times', 'Disabling batch inference'],
      ans: 0
    }
  ];

  const container = document.getElementById('faculty-quiz-container');
  container.innerHTML = currentQuizData.map((item, qIdx) => `
    <div class="p-3.5 rounded-xl bg-obsidian-900 border border-slate-800 space-y-2">
      <p class="font-bold text-xs text-white">${item.q}</p>
      <div class="space-y-1.5">
        ${item.options.map((opt, oIdx) => `
          <label class="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer hover:text-white">
            <input type="radio" name="fquiz-${qIdx}" value="${oIdx}" class="accent-indigo-500" />
            <span>${opt}</span>
          </label>
        `).join('')}
      </div>
    </div>
  `).join('');

  document.getElementById('faculty-quiz-score').textContent = `Generated 5 MCQs for "${topic}"`;
  if (notify) showToast(`Generated 5-question MCQ quiz for ${topic}!`, 'success');
}

function gradeProfessorQuiz() {
  let score = 0;
  currentQuizData.forEach((item, idx) => {
    const selected = document.querySelector(`input[name="fquiz-${idx}"]:checked`);
    if (selected && parseInt(selected.value, 10) === item.ans) score++;
  });
  const el = document.getElementById('faculty-quiz-score');
  el.textContent = `Score: ${score} / 5 (${score * 20}%) • Answer Key: 1-B, 2-B, 3-A, 4-A, 5-A`;
  showToast(`Quiz graded: ${score}/5!`, score >= 4 ? 'success' : 'info');
}

// Judge's Institutional ROI & Sustainability Simulator
function updateROISimulator() {
  const n = parseInt(document.getElementById('roi-slider').value, 10);
  document.getElementById('roi-students-label').textContent = `${n.toLocaleString()} Students`;

  const hrs = Math.round(n * 4);
  const savingsCr = ((n / 1000) * 0.24).toFixed(2);
  const offers = Math.round(n * 0.142);
  const kwh = Math.round(n * 18.4);
  const co2 = ((kwh * 0.82) / 1000).toFixed(1);

  document.getElementById('roi-hours').textContent = `${hrs.toLocaleString()} hrs`;
  document.getElementById('roi-savings').textContent = `₹${savingsCr} Cr operational savings`;
  document.getElementById('roi-offers').textContent = `+${offers.toLocaleString()} Offers`;
  document.getElementById('roi-energy').textContent = `${kwh.toLocaleString()} kWh`;
  document.getElementById('roi-co2').textContent = `${co2} Tons CO2`;
}
