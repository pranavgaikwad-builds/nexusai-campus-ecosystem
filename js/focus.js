import {
  ATTENDANCE_THRESHOLD_PCT,
  BREATH_CYCLE_SECONDS,
  BREATH_HOLD_END,
  BREATH_INHALE_END,
  POMODORO_BREAK_MINUTES,
  POMODORO_FOCUS_MINUTES,
  appState,
  runtime,
  saveState
} from './data.js';
import { clampNumber, el, memoize, sanitizeText, setChildren, showToast } from './utils.js';

/**
 * Compute attendance percentage and safe-miss / recovery guidance for a course.
 * @param {{ attended: number, total: number }} course
 * @returns {{ pct: number, safe: boolean, advisoryText: string, advisoryClass: string }}
 */
export function computeCourseAdvisory(course) {
  const total = Math.max(1, Number(course.total) || 1);
  const attended = clampNumber(course.attended, 0, total, 0);
  const pct = (attended / total) * 100;
  const safe = pct >= ATTENDANCE_THRESHOLD_PCT;

  if (safe) {
    const canMiss = Math.floor((attended - 0.75 * total) / 0.75);
    return canMiss > 0
      ? {
          pct,
          safe: true,
          advisoryText: `Safe buffer: Can miss ${canMiss} lecture${canMiss > 1 ? 's' : ''}`,
          advisoryClass: 'text-emerald-400 font-semibold'
        }
      : {
          pct,
          safe: true,
          advisoryText: 'On threshold: Attend next class to stay >=75%',
          advisoryClass: 'text-amber-300 font-semibold'
        };
  }

  const mustAttend = Math.ceil((0.75 * total - attended) / 0.25);
  return {
    pct,
    safe: false,
    advisoryText: `Recovery required: Attend next ${mustAttend} class${mustAttend > 1 ? 'es' : ''}`,
    advisoryClass: 'text-rose-400 font-semibold'
  };
}

/**
 * Memoized institutional ROI and sustainability projection across student population scale.
 */
export const computeRoiProjection = memoize((population) => {
  const n = Math.round(clampNumber(population, 1000, 50000, 12000));
  const hrs = Math.round(n * 4);
  const savingsCr = ((n / 1000) * 0.24).toFixed(2);
  const offers = Math.round(n * 0.142);
  const kwh = Math.round(n * 18.4);
  const co2 = ((kwh * 0.82) / 1000).toFixed(1);
  return { n, hrs, savingsCr, offers, kwh, co2 };
});

/**
 * Generate a 5-question interactive MCQ set for a syllabus topic.
 * @param {string} rawTopic
 * @returns {Array<{ q: string, options: string[], ans: number }>}
 */
export function buildQuizQuestions(rawTopic) {
  const topic = sanitizeText(rawTopic, 140) || 'Retrieval-Augmented Generation (RAG)';
  return [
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
}

/**
 * Grade quiz responses against correct option indices.
 * @param {Array<{ ans: number }>} questions
 * @param {Array<number|null>} selectedIndices
 * @returns {{ score: number, total: number, percentage: number }}
 */
export function scoreQuizAnswers(questions, selectedIndices) {
  let score = 0;
  questions.forEach((item, idx) => {
    if (selectedIndices[idx] === item.ans) score += 1;
  });
  const total = questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  return { score, total, percentage };
}

export function addAttendanceCourse(e, callbacks = {}) {
  e.preventDefault();
  const nameEl = document.getElementById('att-name');
  const attEl = document.getElementById('att-attended');
  const totEl = document.getElementById('att-total');

  const name = sanitizeText(nameEl ? nameEl.value : '', 100);
  const attended = Number.parseInt(attEl ? attEl.value : '0', 10);
  const total = Number.parseInt(totEl ? totEl.value : '0', 10);

  if (!name || !Number.isFinite(attended) || !Number.isFinite(total) || total <= 0 || attended < 0) {
    showToast('Enter a valid course name and lecture counts.', 'error');
    return false;
  }
  if (attended > total) {
    showToast('Attended lectures cannot exceed total lectures.', 'error');
    return false;
  }

  appState.courses.push({ id: Date.now(), name, attended, total });
  if (e.target && typeof e.target.reset === 'function') e.target.reset();
  saveState();
  renderAttendanceCards(callbacks);
  if (typeof callbacks.onSync === 'function') callbacks.onSync();
  showToast(`Added ${name} to 75% Attendance Guard.`, 'success');
  return true;
}

export function updateAttendanceLecture(id, delta, callbacks = {}) {
  const course = appState.courses.find(x => x.id === id);
  if (!course) return;
  course.total += 1;
  if (delta > 0) course.attended += 1;
  saveState();
  renderAttendanceCards(callbacks);
  if (typeof callbacks.onSync === 'function') callbacks.onSync();
}

export function renderAttendanceCards(callbacks = {}) {
  const grid = document.getElementById('attendance-cards-grid');
  if (!grid) return;

  const cards = appState.courses.map(c => {
    const info = computeCourseAdvisory(c);
    return el(
      'div',
      { className: `p-4 rounded-xl bg-obsidian-900/90 border ${info.safe ? 'border-slate-800' : 'border-rose-500/40'} space-y-2` },
      el(
        'div',
        { className: 'flex items-center justify-between' },
        el(
          'div',
          {},
          el('h4', { className: 'font-bold text-xs text-white', textContent: c.name }),
          el('p', { className: 'text-[11px] text-slate-400 font-mono', textContent: `${c.attended} / ${c.total} Lectures` })
        ),
        el('span', {
          className: `px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${info.safe ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`,
          textContent: `${info.pct.toFixed(1)}%`
        })
      ),
      el(
        'div',
        { className: 'w-full bg-slate-800 rounded-full h-1.5 overflow-hidden' },
        el('div', {
          className: `${info.safe ? 'bg-emerald-500' : 'bg-rose-500'} h-1.5 rounded-full`,
          style: { width: `${Math.min(100, info.pct)}%` }
        })
      ),
      el('div', { className: 'text-[11px]' }, el('span', { className: info.advisoryClass, textContent: info.advisoryText })),
      el(
        'div',
        { className: 'flex justify-end gap-1.5 pt-1' },
        el('button', {
          type: 'button',
          className: 'px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold',
          textContent: '+1 Attend',
          'aria-label': `Mark 1 attended lecture for ${c.name}`,
          onClick: () => updateAttendanceLecture(c.id, 1, callbacks)
        }),
        el('button', {
          type: 'button',
          className: 'px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold',
          textContent: '+1 Miss',
          'aria-label': `Mark 1 missed lecture for ${c.name}`,
          onClick: () => updateAttendanceLecture(c.id, 0, callbacks)
        })
      )
    );
  });

  setChildren(grid, ...cards);
}

export function setPomodoroMode(mins) {
  const targetMins = mins === POMODORO_BREAK_MINUTES ? POMODORO_BREAK_MINUTES : POMODORO_FOCUS_MINUTES;
  if (runtime.pomoInterval) {
    clearInterval(runtime.pomoInterval);
    runtime.pomoInterval = null;
  }
  runtime.pomoRunning = false;
  runtime.pomoBaseMinutes = targetMins;
  runtime.pomoSeconds = targetMins * 60;

  const display = document.getElementById('pomo-display');
  const btn = document.getElementById('pomo-btn');
  const btn25 = document.getElementById('pomo-mode-25');
  const btn5 = document.getElementById('pomo-mode-5');

  if (display) display.textContent = `${String(targetMins).padStart(2, '0')}:00`;
  if (btn) btn.textContent = 'Start';
  if (btn25) {
    btn25.className = targetMins === POMODORO_FOCUS_MINUTES
      ? 'px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold'
      : 'px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold';
  }
  if (btn5) {
    btn5.className = targetMins === POMODORO_BREAK_MINUTES
      ? 'px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold'
      : 'px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold';
  }
}

export function togglePomodoro() {
  const btn = document.getElementById('pomo-btn');
  const display = document.getElementById('pomo-display');

  if (runtime.pomoRunning) {
    clearInterval(runtime.pomoInterval);
    runtime.pomoInterval = null;
    runtime.pomoRunning = false;
    if (btn) btn.textContent = 'Resume';
    return;
  }

  runtime.pomoRunning = true;
  if (btn) btn.textContent = 'Pause';
  runtime.pomoInterval = setInterval(() => {
    if (runtime.pomoSeconds > 0) {
      runtime.pomoSeconds -= 1;
      const m = String(Math.floor(runtime.pomoSeconds / 60)).padStart(2, '0');
      const s = String(runtime.pomoSeconds % 60).padStart(2, '0');
      if (display) display.textContent = `${m}:${s}`;
    } else {
      clearInterval(runtime.pomoInterval);
      runtime.pomoInterval = null;
      runtime.pomoRunning = false;
      runtime.pomoSeconds = runtime.pomoBaseMinutes * 60;
      if (display) display.textContent = `${String(runtime.pomoBaseMinutes).padStart(2, '0')}:00`;
      if (btn) btn.textContent = 'Start';
      showToast('Pomodoro sprint completed! +15 XP.', 'success');
    }
  }, 1000);
}

export function resetPomodoro() {
  setPomodoroMode(runtime.pomoBaseMinutes);
}

export function addTask(e) {
  e.preventDefault();
  const input = document.getElementById('task-input');
  const text = sanitizeText(input ? input.value : '', 160);
  if (!text) {
    showToast('Enter a task description first.', 'error');
    return false;
  }
  appState.tasks.push({ id: Date.now(), text, done: false });
  if (input) input.value = '';
  saveState();
  renderTasks();
  return true;
}

export function toggleTask(id) {
  const t = appState.tasks.find(x => x.id === id);
  if (t) t.done = !t.done;
  saveState();
  renderTasks();
}

export function deleteTask(id) {
  appState.tasks = appState.tasks.filter(x => x.id !== id);
  saveState();
  renderTasks();
}

export function renderTasks() {
  const list = document.getElementById('tasks-list');
  if (!list) return;

  const rows = appState.tasks.map(t => {
    const checkId = `eisenhower-task-${t.id}`;
    return el(
      'div',
      { className: 'p-2.5 rounded-xl bg-obsidian-950 border border-slate-800 flex items-center justify-between gap-2' },
      el(
        'label',
        { htmlFor: checkId, for: checkId, className: 'flex items-center gap-2 cursor-pointer flex-1' },
        el('input', {
          id: checkId,
          type: 'checkbox',
          checked: t.done,
          className: 'rounded accent-indigo-500 w-3.5 h-3.5 cursor-pointer',
          onChange: () => toggleTask(t.id)
        }),
        el('span', {
          className: `text-xs ${t.done ? 'line-through text-slate-400' : 'text-slate-200'}`,
          textContent: t.text
        })
      ),
      el('button', {
        type: 'button',
        className: 'text-slate-400 hover:text-rose-400 text-[11px] shrink-0',
        textContent: 'Remove',
        'aria-label': `Remove task: ${t.text}`,
        onClick: () => deleteTask(t.id)
      })
    );
  });

  setChildren(list, ...rows);
}

export function logMoodCheckin(mood) {
  const fb = document.getElementById('wellness-feedback');
  const messages = {
    'Focused & Calm': 'Logged anonymously: Great headspace! Lock in a 25-min Pomodoro deep-work block.',
    'High Energy': 'Logged anonymously: Channel your momentum into your top Eisenhower priority task.',
    'Exam Pressure': 'Logged anonymously: Exam stress is normal. Run 1 cycle of the 4-7-8 breathing timer below.',
    'Need Break': 'Logged anonymously: Take a 5-min hydration & screen-off break to recharge.'
  };
  if (fb) fb.textContent = messages[mood] || 'Mood logged anonymously.';
  showToast(`Anonymous wellness check-in recorded: ${mood}`, 'success');
}

export function toggleBreathingExercise() {
  const btn = document.getElementById('btn-breath-toggle');
  const ring = document.getElementById('breath-pulse-ring');
  const label = document.getElementById('breath-phase-label');

  if (runtime.breathRunning) {
    clearInterval(runtime.breathInterval);
    runtime.breathInterval = null;
    runtime.breathRunning = false;
    if (btn) btn.textContent = 'Start Guide';
    if (ring) {
      ring.style.transform = 'scale(1)';
      ring.textContent = '4-7-8';
    }
    if (label) label.textContent = 'Guided 4-7-8 Breathing';
    return;
  }

  runtime.breathRunning = true;
  if (btn) btn.textContent = 'Stop';
  let sec = 0;

  const tick = () => {
    const cycle = sec % BREATH_CYCLE_SECONDS;
    if (cycle < BREATH_INHALE_END) {
      if (label) label.textContent = `Inhale Slowly (${BREATH_INHALE_END - cycle}s)`;
      if (ring) {
        ring.textContent = 'INHALE';
        ring.style.transform = 'scale(1.22)';
        ring.style.borderColor = '#22d3ee';
      }
    } else if (cycle < BREATH_HOLD_END) {
      if (label) label.textContent = `Hold Breath (${BREATH_HOLD_END - cycle}s)`;
      if (ring) {
        ring.textContent = 'HOLD';
        ring.style.transform = 'scale(1.22)';
        ring.style.borderColor = '#10b981';
      }
    } else {
      if (label) label.textContent = `Exhale Gently (${BREATH_CYCLE_SECONDS - cycle}s)`;
      if (ring) {
        ring.textContent = 'EXHALE';
        ring.style.transform = 'scale(0.92)';
        ring.style.borderColor = '#818cf8';
      }
    }
    sec += 1;
  };

  tick();
  runtime.breathInterval = setInterval(tick, 1000);
}

export function generateProfessorQuiz(notify = true) {
  const topicInput = document.getElementById('faculty-topic-input');
  const topic = sanitizeText(topicInput ? topicInput.value : '', 140) || 'Retrieval-Augmented Generation (RAG)';
  runtime.currentQuizData = buildQuizQuestions(topic);

  const container = document.getElementById('faculty-quiz-container');
  if (container) {
    const blocks = runtime.currentQuizData.map((item, qIdx) =>
      el(
        'fieldset',
        { className: 'p-3.5 rounded-xl bg-obsidian-900 border border-slate-800 space-y-2' },
        el('legend', { className: 'font-bold text-xs text-white', textContent: item.q }),
        el(
          'div',
          { className: 'space-y-1.5' },
          ...item.options.map((opt, oIdx) => {
            const radioId = `fquiz-${qIdx}-opt-${oIdx}`;
            return el(
              'label',
              { htmlFor: radioId, for: radioId, className: 'flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer hover:text-white' },
              el('input', {
                id: radioId,
                type: 'radio',
                name: `fquiz-${qIdx}`,
                value: String(oIdx),
                className: 'accent-indigo-500'
              }),
              el('span', { textContent: opt })
            );
          })
        )
      )
    );
    setChildren(container, ...blocks);
  }

  const scoreEl = document.getElementById('faculty-quiz-score');
  if (scoreEl) scoreEl.textContent = `Generated 5 MCQs for "${topic}"`;
  if (notify) showToast(`Generated 5-question MCQ quiz for ${topic}!`, 'success');
}

export function gradeProfessorQuiz() {
  const selectedIndices = runtime.currentQuizData.map((_item, idx) => {
    const selected = document.querySelector(`input[name="fquiz-${idx}"]:checked`);
    return selected ? Number.parseInt(selected.value, 10) : null;
  });

  const { score, total, percentage } = scoreQuizAnswers(runtime.currentQuizData, selectedIndices);
  const elScore = document.getElementById('faculty-quiz-score');
  if (elScore) {
    elScore.textContent = `Score: ${score} / ${total} (${percentage}%) • Answer Key: 1-B, 2-B, 3-A, 4-A, 5-A`;
  }
  showToast(`Quiz graded: ${score}/${total}!`, score >= 4 ? 'success' : 'info');
}

export function updateROISimulator() {
  const slider = document.getElementById('roi-slider');
  const proj = computeRoiProjection(slider ? slider.value : 12000);

  const setTxt = (id, txt) => {
    const node = document.getElementById(id);
    if (node) node.textContent = txt;
  };
  setTxt('roi-students-label', `${proj.n.toLocaleString()} Students`);
  setTxt('roi-hours', `${proj.hrs.toLocaleString()} hrs`);
  setTxt('roi-savings', `₹${proj.savingsCr} Cr operational savings`);
  setTxt('roi-offers', `+${proj.offers.toLocaleString()} Offers`);
  setTxt('roi-energy', `${proj.kwh.toLocaleString()} kWh`);
  setTxt('roi-co2', `${proj.co2} Tons CO2`);
}
