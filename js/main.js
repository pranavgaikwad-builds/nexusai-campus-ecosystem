window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('lab-date').value = new Date().toISOString().split('T')[0];
  try {
    const savedKey = localStorage.getItem(GEMINI_KEY_STORAGE);
    if (savedKey) document.getElementById('gemini-api-key').value = savedKey;
  } catch (e) {}

  initISTClock();
  initCharts();
  syncAllUI();
  calculateOfferComparison();
  updateMessWastePredictor();
  updateROISimulator();
  findIdealTeammates();
  generateProfessorQuiz(false);
  if (window.lucide) lucide.createIcons();
});

function initISTClock() {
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
    document.getElementById('live-ist-clock').textContent = `${str} IST`;
  };
  update();
  setInterval(update, 1000);
}

function syncAllUI() {
  document.getElementById('inp-cgpa').value = appState.student.cgpa;
  document.getElementById('inp-dsa').value = appState.student.dsa;
  document.getElementById('inp-system').value = appState.student.system;
  document.getElementById('inp-genai').value = appState.student.genai;
  document.getElementById('inp-cloud').value = appState.student.cloud;
  document.getElementById('ui-lang-select').value = appState.lang || 'en';

  applyLanguageStrings(appState.lang || 'en');
  applyPersonaBanner(appState.persona || 'student');
  renderAnomalyTicker();
  renderShuttleRoutes();
  renderCampusHeatmap();
  renderAlumniGrid();
  renderAttendanceCards();
  updatePlacementSliders();
  renderLabSlotsGrid();
  renderBookingLedger();
  renderChallenges();
  renderHackathons();
  renderTasks();
  updateGlobalTelemetry();
  switchTab(appState.activeTab || 'tab1', false);
  if (window.lucide) lucide.createIcons();
}

// =========================================================================
// STRICT SINGLE-TAB VISIBILITY & OVERLAY CLEANUP
// =========================================================================
function closeAllOverlays() {
  ['notif-dropdown', 'cert-modal', 'judge-demo-drawer'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function switchTab(tabId, shouldScroll = true) {
  const validTabs = ['tab1', 'tab2', 'tab3', 'tab4', 'tab5'];
  const targetId = validTabs.includes(tabId) ? tabId : 'tab1';

  // Close any open modals, drawers, or dropdowns on tab switch
  closeAllOverlays();

  appState.activeTab = targetId;
  saveState();

  // Strictly hide every tab section first, then show ONLY the active tab
  document.querySelectorAll('.tab-section').forEach(section => {
    section.classList.remove('active-tab');
    section.classList.add('hidden');
    section.setAttribute('aria-hidden', 'true');
  });

  const activeSection = document.getElementById(targetId);
  if (activeSection) {
    activeSection.classList.remove('hidden');
    activeSection.classList.add('active-tab');
    activeSection.setAttribute('aria-hidden', 'false');
  }

  document.querySelectorAll('.nav-tab').forEach(btn => {
    const isTarget = btn.id === `nav-${targetId}`;
    if (isTarget) {
      btn.className = 'nav-tab px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 bg-indigo-600/25 text-indigo-200 border border-indigo-500/50 shadow-sm';
      btn.setAttribute('aria-selected', 'true');
    } else {
      btn.className = 'nav-tab px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent';
      btn.setAttribute('aria-selected', 'false');
    }
  });

  if (shouldScroll) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (charts.radar) charts.radar.update();
  if (charts.lab) charts.lab.update();
  if (charts.offer) charts.offer.update();
  if (window.lucide) lucide.createIcons();
}

// =========================================================================
// MULTI-PERSONA & MULTILINGUAL SWITCHERS
// =========================================================================
function applyPersonaBanner(persona) {
  document.querySelectorAll('.persona-btn').forEach(btn => {
    btn.className = 'persona-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 text-slate-400 hover:text-white';
  });
  const activeBtn = document.getElementById(`persona-${persona}`);
  if (activeBtn) activeBtn.className = 'persona-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 bg-indigo-600 text-white shadow';

  const badge = document.getElementById('persona-context-badge');
  const title = document.getElementById('persona-banner-title');
  const desc = document.getElementById('persona-banner-desc');
  const banner = document.getElementById('persona-banner');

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
    title.textContent = 'Student Autonomous Workspace — Aarav Deshmukh (B.Tech CS \'26)';
    desc.textContent = 'Tracking real-time Tier-1 placement fit, 75% attendance safety margin, Eco-Lab passes, and verified R&D sprints.';
    banner.className = 'p-3.5 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-obsidian-850 to-cyan-950/60 border border-indigo-500/30 flex flex-wrap items-center justify-between gap-3';
  }
}

function setPersona(persona) {
  appState.persona = persona;
  applyPersonaBanner(persona);
  if (persona === 'recruiter') switchTab('tab4');
  else if (persona === 'dean') switchTab('tab5');
  else switchTab('tab1');
  showToast(`Activated ${document.getElementById('persona-context-badge').textContent} mode.`, 'info');
}

function applyLanguageStrings(lang) {
  const t = I18N[lang] || I18N.en;
  document.getElementById('ui-brand-subtitle').textContent = t.subtitle;
  document.getElementById('nav-lbl-tab1').textContent = t.tab1;
  document.getElementById('nav-lbl-tab2').textContent = t.tab2;
  document.getElementById('nav-lbl-tab3').textContent = t.tab3;
  document.getElementById('nav-lbl-tab4').textContent = t.tab4;
  document.getElementById('nav-lbl-tab5').textContent = t.tab5;
  document.getElementById('kpi-lbl-1').textContent = t.kpi1;
  document.getElementById('kpi-lbl-2').textContent = t.kpi2;
  document.getElementById('kpi-lbl-3').textContent = t.kpi3;
  document.getElementById('kpi-lbl-4').textContent = t.kpi4;
  document.getElementById('copilot-lang-badge').textContent = lang.toUpperCase();
}

function setLanguage(lang) {
  appState.lang = lang;
  applyLanguageStrings(lang);
  saveState();
  const langNames = { en: 'English', hi: 'हिंदी (Hindi)', mr: 'मराठी (Marathi)' };
  showToast(`Interface & AI Copilot language switched to ${langNames[lang]}.`, 'success');
}

// =========================================================================
// JUDGE DEMO MODE SPOTLIGHT & 1-CLICK SCENARIO TRIGGERS
// =========================================================================
function toggleJudgeDemoDrawer() {
  document.getElementById('judge-demo-drawer').classList.toggle('hidden');
  if (window.lucide) lucide.createIcons();
}

function setPitchBeat(idx) {
  document.getElementById('teleprompter-text').innerHTML = PITCH_BEATS[idx];
  [0, 1, 2].forEach(i => {
    const b = document.getElementById(`beat-btn-${i}`);
    b.className = i === idx
      ? 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500 text-slate-950'
      : 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300';
  });
}

function triggerPlacementSurge() {
  appState.student.cgpa = 9.2;
  appState.student.dsa = 95;
  appState.student.system = 91;
  appState.student.genai = 96;
  appState.student.cloud = 92;
  syncAllUI();
  switchTab('tab2');
  showToast('DEMO TRIGGER: Placement Surge simulated! Readiness jumped to 94% across NVIDIA & Microsoft.', 'success');
}

function triggerGridPeakAlert() {
  appState.campusZones[0].kw = 172;
  appState.campusZones[0].status = 'PEAK ALERT';
  renderCampusHeatmap();
  switchTab('tab3');
  showToast('DEMO TRIGGER: GPU Labs Peak Alert triggered! Click "Auto-Balance Grid Load" to stabilize.', 'error');
}

function triggerAlumniReferralDemo() {
  switchTab('tab4');
  selectAlumniForPitch('al1');
  showToast('DEMO TRIGGER: Auto-matched with Rohan Kulkarni (NVIDIA) & generated referral pitch!', 'success');
}

function toggleNotifications() {
  document.getElementById('notif-dropdown').classList.toggle('hidden');
}

function clearNotifications() {
  document.getElementById('notif-badge').textContent = '0';
  document.getElementById('notif-dropdown').classList.add('hidden');
  showToast('All telemetry alerts marked as read.', 'success');
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const styles = {
    success: 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100',
    error: 'bg-rose-950/95 border-rose-500/50 text-rose-100',
    info: 'bg-obsidian-900/95 border-cyan-500/50 text-cyan-100'
  };
  el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl text-xs font-medium transition-all transform translate-y-2 opacity-0 ${styles[type] || styles.info}`;
  el.innerHTML = `<span class="w-2 h-2 rounded-full bg-current shrink-0"></span><span>${msg}</span>`;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0'));
  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => el.remove(), 300);
  }, 3400);
}

function updateGlobalTelemetry() {
  document.getElementById('kpi-eco-credits').textContent = `${appState.ecoCredits} pts`;
  document.getElementById('kpi-co2-saved').textContent = `${appState.co2Saved} kg CO2`;
  document.getElementById('kpi-bookings-count').textContent = appState.bookings.length;
  document.getElementById('kpi-certs-count').textContent = appState.claimedCerts;
  document.getElementById('kpi-sprints-matched').textContent = `${appState.challenges.length} Live`;

  let attSum = 0, totSum = 0;
  appState.courses.forEach(c => {
    attSum += c.attended;
    totSum += c.total;
  });
  const avg = totSum > 0 ? ((attSum / totSum) * 100) : 100.0;
  const diff = (avg - 75.0).toFixed(1);
  document.getElementById('kpi-attendance').textContent = `${avg.toFixed(1)}%`;
  const badge = document.getElementById('kpi-att-badge');
  badge.textContent = diff >= 0 ? `+${diff}% Buffer` : `${diff}% Deficit`;
  badge.className = `text-[11px] font-semibold px-2 py-0.5 rounded-full ${diff >= 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`;
}
