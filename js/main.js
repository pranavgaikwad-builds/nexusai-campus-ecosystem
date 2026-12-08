import {
  I18N,
  PITCH_BEATS,
  VALID_LANGS,
  VALID_PERSONAS,
  VALID_TABS,
  appState,
  cleanupRuntime,
  resetState,
  runtime,
  saveState
} from './data.js';
import {
  computeAttendanceSummary,
  initCharts,
  renderAnomalyTicker,
  syncChartForTab,
  updateRadarBenchmark
} from './charts.js';
import {
  calculateOfferComparison,
  copyCopilotOutput,
  evaluateMockAnswer,
  runAICodeReviewer,
  runATSAndMockInterview,
  runGeminiCopilot,
  setCopilotPreset,
  speakCopilotOutput,
  toggleVoiceAssistant,
  updatePlacementSliders
} from './placement.js';
import {
  bookLabSlot,
  commitMessBatchForecast,
  optimizeCampusGridLoad,
  renderBookingLedger,
  renderCampusHeatmap,
  renderLabSlotsGrid,
  renderShuttleRoutes,
  reserveShuttleSeat,
  updateMessWastePredictor
} from './campus.js';
import {
  closeCertModal,
  copyCertHash,
  copyReferralPitch,
  findIdealTeammates,
  publishIndustryChallenge,
  renderAlumniGrid,
  renderChallenges,
  renderHackathons,
  selectAlumniForPitch,
  sendAlumniReferralRequest
} from './industry.js';
import {
  addAttendanceCourse,
  addTask,
  generateProfessorQuiz,
  gradeProfessorQuiz,
  logMoodCheckin,
  renderAttendanceCards,
  renderTasks,
  resetPomodoro,
  setPomodoroMode,
  toggleBreathingExercise,
  togglePomodoro,
  updateROISimulator
} from './focus.js';
import { el, refreshIcons, setChildren, showToast } from './utils.js';

function syncAfterCourseOrChallenge() {
  renderAnomalyTicker(switchTab);
  updateGlobalTelemetry();
}

export function initISTClock() {
  if (runtime.clockInterval) {
    clearInterval(runtime.clockInterval);
    runtime.clockInterval = null;
  }
  const clockEl = document.getElementById('live-ist-clock');
  if (!clockEl) return;

  const update = () => {
    const now = new Date();
    const str = now.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    clockEl.textContent = `${str} IST`;
  };
  update();
  runtime.clockInterval = setInterval(update, 1000);
}

export function updateGlobalTelemetry() {
  const setTxt = (id, val) => {
    const node = document.getElementById(id);
    if (node) node.textContent = String(val);
  };

  setTxt('kpi-eco-credits', `${appState.ecoCredits} pts`);
  setTxt('kpi-co2-saved', `${appState.co2Saved} kg CO2`);
  setTxt('kpi-bookings-count', appState.bookings.length);
  setTxt('kpi-certs-count', appState.claimedCerts);
  setTxt('kpi-sprints-matched', `${appState.challenges.length} Live`);

  const { averagePct, bufferDiff } = computeAttendanceSummary(appState.courses);
  setTxt('kpi-attendance', `${averagePct.toFixed(1)}%`);

  const badge = document.getElementById('kpi-att-badge');
  if (badge) {
    badge.textContent = bufferDiff >= 0 ? `+${bufferDiff.toFixed(1)}% Buffer` : `${bufferDiff.toFixed(1)}% Deficit`;
    badge.className = `text-[11px] font-semibold px-2 py-0.5 rounded-full ${bufferDiff >= 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`;
  }
}

export function closeAllOverlays() {
  const notifDropdown = document.getElementById('notif-dropdown');
  const notifBtn = document.getElementById('btn-notifications');
  const certModal = document.getElementById('cert-modal');
  const judgeDrawer = document.getElementById('judge-demo-drawer');
  const judgeBtn = document.getElementById('btn-toggle-judge-drawer');

  if (notifDropdown) notifDropdown.classList.add('hidden');
  if (notifBtn) notifBtn.setAttribute('aria-expanded', 'false');
  if (certModal) certModal.classList.add('hidden');
  if (judgeDrawer) judgeDrawer.classList.add('hidden');
  if (judgeBtn) judgeBtn.setAttribute('aria-expanded', 'false');
}

export function switchTab(tabId, shouldScroll = true) {
  const targetId = VALID_TABS.includes(tabId) ? tabId : 'tab1';
  closeAllOverlays();

  appState.activeTab = targetId;
  saveState();

  document.querySelectorAll('.tab-section').forEach(section => {
    const isTarget = section.id === targetId;
    section.classList.toggle('active-tab', isTarget);
    section.classList.toggle('hidden', !isTarget);
    section.setAttribute('aria-hidden', String(!isTarget));
  });

  document.querySelectorAll('.nav-tab').forEach(btn => {
    const isTarget = btn.id === `nav-${targetId}`;
    btn.className = isTarget
      ? 'nav-tab px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 bg-indigo-600/25 text-indigo-200 border border-indigo-500/50 shadow-sm'
      : 'nav-tab px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent';
    btn.setAttribute('aria-selected', String(isTarget));
    btn.setAttribute('tabindex', isTarget ? '0' : '-1');
  });

  if (shouldScroll && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  syncChartForTab(targetId);
}

export function applyPersonaBanner(persona) {
  document.querySelectorAll('.persona-btn').forEach(btn => {
    const isActive = btn.id === `persona-${persona}`;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.className = isActive
      ? 'persona-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 bg-indigo-600 text-white shadow'
      : 'persona-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 text-slate-400 hover:text-white';
  });

  const badge = document.getElementById('persona-context-badge');
  const title = document.getElementById('persona-banner-title');
  const desc = document.getElementById('persona-banner-desc');
  const banner = document.getElementById('persona-banner');
  if (!badge || !title || !desc || !banner) return;

  if (persona === 'recruiter') {
    badge.textContent = 'Industry Recruiter';
    title.textContent = 'Industry Recruiter Talent Pipeline — NVIDIA & Partner Hiring Desk';
    desc.textContent = 'Publish live R&D micro-challenges, verify cryptographic student skill seals, and review cohort readiness.';
    banner.className = 'p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-obsidian-850 to-indigo-950/60 border border-cyan-500/40 flex flex-wrap items-center justify-between gap-3';
  } else if (persona === 'dean') {
    badge.textContent = 'Dean / Admin';
    title.textContent = 'Institutional Governance & Sustainability Command — Dean / Admin View';
    desc.textContent = 'Monitor campus microgrid load, mess zero-waste metrics, 75% compliance cohorts, and institutional ROI scale.';
    banner.className = 'p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/70 via-obsidian-850 to-emerald-950/60 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3';
  } else {
    badge.textContent = 'Student View';
    title.textContent = "Student Autonomous Workspace — Aarav Deshmukh (B.Tech CS '26)";
    desc.textContent = 'Tracking real-time Tier-1 placement fit, 75% attendance safety margin, Eco-Lab passes, and verified R&D sprints.';
    banner.className = 'p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-obsidian-850 to-cyan-950/60 border border-indigo-500/30 flex flex-wrap items-center justify-between gap-3';
  }
}

export function setPersona(persona) {
  const validPersona = VALID_PERSONAS.includes(persona) ? persona : 'student';
  appState.persona = validPersona;
  applyPersonaBanner(validPersona);
  if (validPersona === 'recruiter') switchTab('tab4');
  else if (validPersona === 'dean') switchTab('tab5');
  else switchTab('tab1');
  const badge = document.getElementById('persona-context-badge');
  showToast(`Activated ${badge ? badge.textContent : validPersona} mode.`, 'info');
}

export function applyLanguageStrings(lang) {
  const t = I18N[lang] || I18N.en;
  const map = {
    'ui-brand-subtitle': t.subtitle,
    'nav-lbl-tab1': t.tab1,
    'nav-lbl-tab2': t.tab2,
    'nav-lbl-tab3': t.tab3,
    'nav-lbl-tab4': t.tab4,
    'nav-lbl-tab5': t.tab5,
    'kpi-lbl-1': t.kpi1,
    'kpi-lbl-2': t.kpi2,
    'kpi-lbl-3': t.kpi3,
    'kpi-lbl-4': t.kpi4,
    'copilot-lang-badge': lang.toUpperCase()
  };
  for (const [id, text] of Object.entries(map)) {
    const node = document.getElementById(id);
    if (node) node.textContent = text;
  }
}

export function setLanguage(lang) {
  const validLang = VALID_LANGS.includes(lang) ? lang : 'en';
  appState.lang = validLang;
  applyLanguageStrings(validLang);
  saveState();
  const langNames = { en: 'English', hi: 'हिंदी (Hindi)', mr: 'मराठी (Marathi)' };
  showToast(`Interface & AI Copilot language switched to ${langNames[validLang]}.`, 'success');
}

export function toggleJudgeDemoDrawer(forceState) {
  const drawer = document.getElementById('judge-demo-drawer');
  const btn = document.getElementById('btn-toggle-judge-drawer');
  if (!drawer) return;

  const shouldOpen = typeof forceState === 'boolean' ? forceState : drawer.classList.contains('hidden');
  drawer.classList.toggle('hidden', !shouldOpen);
  if (btn) btn.setAttribute('aria-expanded', String(shouldOpen));

  if (shouldOpen) {
    const closeBtn = document.getElementById('btn-close-judge-drawer');
    if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
  } else if (btn && typeof btn.focus === 'function') {
    btn.focus();
  }
}

export function setPitchBeat(idx) {
  const beat = PITCH_BEATS[idx] || PITCH_BEATS[0];
  const box = document.getElementById('teleprompter-text');
  if (box) {
    setChildren(
      box,
      document.createTextNode(beat.quote),
      beat.brand ? el('strong', { textContent: beat.brand }) : null,
      beat.rest ? document.createTextNode(beat.rest) : null
    );
  }
  [0, 1, 2].forEach(i => {
    const b = document.getElementById(`beat-btn-${i}`);
    if (!b) return;
    b.setAttribute('aria-pressed', String(i === idx));
    b.className = i === idx
      ? 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500 text-slate-950'
      : 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300';
  });
}

export function triggerPlacementSurge() {
  appState.student.cgpa = 9.2;
  appState.student.dsa = 95;
  appState.student.system = 91;
  appState.student.genai = 96;
  appState.student.cloud = 92;
  syncAllUI();
  switchTab('tab2');
  showToast('DEMO TRIGGER: Placement Surge simulated! Readiness jumped to 94% across NVIDIA & Microsoft.', 'success');
}

export function triggerGridPeakAlert() {
  appState.campusZones[0].kw = 172;
  appState.campusZones[0].status = 'PEAK ALERT';
  renderCampusHeatmap();
  switchTab('tab3');
  showToast('DEMO TRIGGER: GPU Labs Peak Alert triggered! Click "Auto-Balance Grid Load" to stabilize.', 'error');
}

export function triggerAlumniReferralDemo() {
  switchTab('tab4');
  selectAlumniForPitch('al1');
  showToast('DEMO TRIGGER: Auto-matched with Rohan Kulkarni (NVIDIA) & generated referral pitch!', 'success');
}

export function toggleNotifications(forceState) {
  const dropdown = document.getElementById('notif-dropdown');
  const btn = document.getElementById('btn-notifications');
  if (!dropdown) return;
  const shouldOpen = typeof forceState === 'boolean' ? forceState : dropdown.classList.contains('hidden');
  dropdown.classList.toggle('hidden', !shouldOpen);
  if (btn) btn.setAttribute('aria-expanded', String(shouldOpen));
}

export function clearNotifications() {
  const badge = document.getElementById('notif-badge');
  if (badge) badge.textContent = '0';
  toggleNotifications(false);
  showToast('All telemetry alerts marked as read.', 'success');
}

export function syncAllUI() {
  const setVal = (id, val) => {
    const node = document.getElementById(id);
    if (node) node.value = String(val);
  };

  setVal('inp-cgpa', appState.student.cgpa);
  setVal('inp-dsa', appState.student.dsa);
  setVal('inp-system', appState.student.system);
  setVal('inp-genai', appState.student.genai);
  setVal('inp-cloud', appState.student.cloud);
  setVal('ui-lang-select', appState.lang || 'en');
  setVal('benchmark-selector', appState.selectedBenchmark || 'nvidia');

  applyLanguageStrings(appState.lang || 'en');
  applyPersonaBanner(appState.persona || 'student');
  renderAnomalyTicker(switchTab);
  renderShuttleRoutes();
  renderCampusHeatmap();
  renderAlumniGrid();
  renderAttendanceCards({ onSync: syncAfterCourseOrChallenge });
  updatePlacementSliders();
  renderLabSlotsGrid();
  renderBookingLedger(updateGlobalTelemetry);
  renderChallenges({ onSync: syncAfterCourseOrChallenge });
  renderHackathons();
  renderTasks();
  updateGlobalTelemetry();
  switchTab(appState.activeTab || 'tab1', false);
}

export function resetAppState() {
  resetState();
  syncAllUI();
  showToast('NexusAI restored to clean default state.', 'info');
}

async function checkAiProxyHealth() {
  const badge = document.getElementById('ai-proxy-status');
  if (!badge || typeof fetch !== 'function') return;
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return;
    const data = await res.json();
    badge.textContent = data.aiMode === 'gemini-proxy'
      ? 'Server Gemini Proxy Active'
      : 'Offline Deterministic Mode';
  } catch {
    // Keep default status label
  }
}

function bindEventListeners(signal) {
  const on = (id, evt, handler) => {
    const node = document.getElementById(id);
    if (node) node.addEventListener(evt, handler, { signal });
  };

  // Judge Demo Mode drawer
  on('btn-toggle-judge-drawer', 'click', () => toggleJudgeDemoDrawer());
  on('btn-close-judge-drawer', 'click', () => toggleJudgeDemoDrawer(false));
  on('btn-demo-placement', 'click', triggerPlacementSurge);
  on('btn-demo-grid', 'click', triggerGridPeakAlert);
  on('btn-demo-referral', 'click', triggerAlumniReferralDemo);
  [0, 1, 2].forEach(idx => on(`beat-btn-${idx}`, 'click', () => setPitchBeat(idx)));

  // Verifiable Certificate Modal
  on('btn-close-cert-modal', 'click', closeCertModal);
  on('btn-copy-cert-hash', 'click', copyCertHash);
  on('btn-print-cert', 'click', () => window.print());

  // Header Controls
  on('persona-student', 'click', () => setPersona('student'));
  on('persona-recruiter', 'click', () => setPersona('recruiter'));
  on('persona-dean', 'click', () => setPersona('dean'));
  on('ui-lang-select', 'change', (e) => setLanguage(e.target.value));
  on('btn-notifications', 'click', () => toggleNotifications());
  on('btn-clear-notifications', 'click', clearNotifications);
  on('btn-reset-state', 'click', resetAppState);

  // Tablist navigation + Arrow key accessibility
  const tabButtons = Array.from(document.querySelectorAll('.nav-tab'));
  tabButtons.forEach((btn, idx) => {
    const tabId = btn.dataset.tab;
    if (tabId) {
      btn.addEventListener('click', () => switchTab(tabId), { signal });
    }
    btn.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabButtons.length - 1;

      if (nextIdx !== null) {
        e.preventDefault();
        const nextBtn = tabButtons[nextIdx];
        if (nextBtn?.dataset.tab) {
          switchTab(nextBtn.dataset.tab);
          nextBtn.focus();
        }
      }
    }, { signal });
  });

  // Tab 1
  on('benchmark-selector', 'change', updateRadarBenchmark);
  document.querySelectorAll('[data-nav-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.navTab), { signal });
  });

  // Tab 2
  ['inp-cgpa', 'inp-dsa', 'inp-system', 'inp-genai', 'inp-cloud'].forEach(id => {
    on(id, 'input', updatePlacementSliders);
  });
  on('btn-voice-mic', 'click', toggleVoiceAssistant);
  on('preset-sprint', 'click', () => setCopilotPreset('sprint'));
  on('preset-rubric', 'click', () => setCopilotPreset('rubric'));
  on('btn-run-copilot', 'click', runGeminiCopilot);
  on('btn-speak-copilot', 'click', speakCopilotOutput);
  on('btn-copy-copilot', 'click', copyCopilotOutput);
  on('btn-ats-analyze', 'click', runATSAndMockInterview);
  on('btn-grade-mock', 'click', evaluateMockAnswer);
  on('btn-code-review', 'click', runAICodeReviewer);
  ['offA-ctc', 'offA-esop', 'offA-city', 'offB-ctc', 'offB-esop', 'offB-city'].forEach(id => {
    const evt = id.endsWith('city') ? 'change' : 'input';
    on(id, evt, calculateOfferComparison);
  });

  // Tab 3
  on('lab-select', 'change', renderLabSlotsGrid);
  on('lab-date', 'change', renderLabSlotsGrid);
  on('btn-book-lab', 'click', () => bookLabSlot(updateGlobalTelemetry));
  on('btn-optimize-grid', 'click', () => optimizeCampusGridLoad(updateGlobalTelemetry));
  on('btn-reserve-shuttle', 'click', () => reserveShuttleSeat(updateGlobalTelemetry));
  on('mess-att-slider', 'input', updateMessWastePredictor);
  on('btn-commit-mess', 'click', () => commitMessBatchForecast(updateGlobalTelemetry));

  // Tab 4
  on('form-industry-challenge', 'submit', (e) => publishIndustryChallenge(e, { onSync: syncAfterCourseOrChallenge }));
  on('alumni-company-filter', 'change', renderAlumniGrid);
  on('btn-copy-pitch', 'click', copyReferralPitch);
  on('btn-send-referral', 'click', sendAlumniReferralRequest);
  on('btn-matchmaker', 'click', findIdealTeammates);

  // Tab 5
  on('form-attendance-course', 'submit', (e) => addAttendanceCourse(e, { onSync: syncAfterCourseOrChallenge }));
  on('pomo-mode-25', 'click', () => setPomodoroMode(25));
  on('pomo-mode-5', 'click', () => setPomodoroMode(5));
  on('pomo-btn', 'click', togglePomodoro);
  on('btn-pomo-reset', 'click', resetPomodoro);
  on('form-add-task', 'submit', addTask);
  document.querySelectorAll('[data-mood]').forEach(btn => {
    btn.addEventListener('click', () => logMoodCheckin(btn.dataset.mood), { signal });
  });
  on('btn-breath-toggle', 'click', toggleBreathingExercise);
  on('btn-generate-quiz', 'click', () => generateProfessorQuiz(true));
  on('btn-grade-quiz', 'click', gradeProfessorQuiz);
  on('roi-slider', 'input', updateROISimulator);

  // Escape key closes open dialogs / drawers / notification menu
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const certModal = document.getElementById('cert-modal');
    const judgeDrawer = document.getElementById('judge-demo-drawer');
    const notifDropdown = document.getElementById('notif-dropdown');

    if (certModal && !certModal.classList.contains('hidden')) {
      closeCertModal();
    } else if (judgeDrawer && !judgeDrawer.classList.contains('hidden')) {
      toggleJudgeDemoDrawer(false);
    } else if (notifDropdown && !notifDropdown.classList.contains('hidden')) {
      toggleNotifications(false);
      const bell = document.getElementById('btn-notifications');
      if (bell && typeof bell.focus === 'function') bell.focus();
    }
  }, { signal });
}

export function initApp() {
  cleanupRuntime();
  const Controller = (typeof window !== 'undefined' && window.AbortController) || AbortController;
  runtime.abortController = new Controller();

  const labDate = document.getElementById('lab-date');
  if (labDate) labDate.value = new Date().toISOString().split('T')[0];

  initISTClock();
  initCharts();
  syncAllUI();
  calculateOfferComparison();
  updateMessWastePredictor();
  updateROISimulator();
  findIdealTeammates();
  generateProfessorQuiz(false);
  bindEventListeners(runtime.abortController.signal);
  refreshIcons();
  checkAiProxyHealth();
}

export function destroyApp() {
  cleanupRuntime();
}

const isVitest = typeof process !== 'undefined' && Boolean(process.env?.VITEST);
if (typeof document !== 'undefined' && !isVitest) {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
