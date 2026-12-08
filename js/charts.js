import { ATTENDANCE_THRESHOLD_PCT, appState, runtime, saveState } from './data.js';
import { el, setChildren } from './utils.js';

/**
 * Compute aggregate attendance statistics in a single pass.
 * @param {Array<{ id: number, name: string, attended: number, total: number }>} courses
 * @returns {{ averagePct: number, bufferDiff: number, belowThresholdCourse: { name: string, pct: number } | null }}
 */
export function computeAttendanceSummary(courses) {
  let attendedSum = 0;
  let totalSum = 0;
  let belowThresholdCourse = null;

  for (const course of courses) {
    if (!course || course.total <= 0) continue;
    attendedSum += course.attended;
    totalSum += course.total;
    const pct = (course.attended / course.total) * 100;
    if (!belowThresholdCourse && pct < ATTENDANCE_THRESHOLD_PCT) {
      belowThresholdCourse = { name: course.name, pct };
    }
  }

  const averagePct = totalSum > 0 ? (attendedSum / totalSum) * 100 : 100;
  const bufferDiff = Number((averagePct - ATTENDANCE_THRESHOLD_PCT).toFixed(1));
  return { averagePct, bufferDiff, belowThresholdCourse };
}

/**
 * Destroy existing Chart.js instances and initialize fresh charts safely.
 */
export function initCharts() {
  if (typeof Chart === 'undefined') return;

  for (const key of ['radar', 'lab', 'offer']) {
    if (runtime.charts[key] && typeof runtime.charts[key].destroy === 'function') {
      runtime.charts[key].destroy();
      runtime.charts[key] = null;
    }
  }

  const radarCanvas = document.getElementById('radarChart');
  const labCanvas = document.getElementById('labChart');
  const offerCanvas = document.getElementById('offerChart');

  if (radarCanvas && typeof radarCanvas.getContext === 'function') {
    const ctxRadar = radarCanvas.getContext('2d');
    const bench = appState.benchmarks[appState.selectedBenchmark] || appState.benchmarks.nvidia;
    if (ctxRadar) {
      runtime.charts.radar = new Chart(ctxRadar, {
        type: 'radar',
        data: {
          labels: ['CGPA (x10)', 'DSA', 'System Design', 'GenAI/ML', 'Cloud/DevOps'],
          datasets: [
            {
              label: 'Student Live Vector',
              data: [
                appState.student.cgpa * 10,
                appState.student.dsa,
                appState.student.system,
                appState.student.genai,
                appState.student.cloud
              ],
              backgroundColor: 'rgba(34, 211, 238, 0.22)',
              borderColor: '#22d3ee',
              pointBackgroundColor: '#22d3ee',
              borderWidth: 2.5
            },
            {
              label: bench.label,
              data: bench.data,
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              borderColor: '#10b981',
              pointBackgroundColor: '#10b981',
              borderDash: [5, 5],
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            r: {
              min: 40,
              max: 100,
              ticks: { stepSize: 15, backdropColor: 'transparent', color: '#94a3b8', font: { size: 10 } },
              pointLabels: { color: '#cbd5e1', font: { size: 11, weight: '600' } },
              grid: { color: 'rgba(148, 163, 184, 0.15)' },
              angleLines: { color: 'rgba(148, 163, 184, 0.15)' }
            }
          },
          plugins: {
            legend: { position: 'bottom', labels: { color: '#cbd5e1', usePointStyle: true, font: { size: 11 } } }
          }
        }
      });
    }
  }

  if (labCanvas && typeof labCanvas.getContext === 'function') {
    const ctxLab = labCanvas.getContext('2d');
    if (ctxLab) {
      runtime.charts.lab = new Chart(ctxLab, {
        type: 'bar',
        data: {
          labels: appState.labSlots.map(s => s.time.split(' - ')[0]),
          datasets: [{
            label: 'Cluster Load (%)',
            data: appState.labSlots.map(s => s.load),
            backgroundColor: appState.labSlots.map(s => (s.eco ? 'rgba(16, 185, 129, 0.78)' : 'rgba(99, 102, 241, 0.78)')),
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { min: 0, max: 100, ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(148, 163, 184, 0.1)' } },
            x: { ticks: { color: '#cbd5e1', font: { size: 11 } }, grid: { display: false } }
          },
          plugins: { legend: { display: false } }
        }
      });
    }
  }

  if (offerCanvas && typeof offerCanvas.getContext === 'function') {
    const ctxOffer = offerCanvas.getContext('2d');
    if (ctxOffer) {
      runtime.charts.offer = new Chart(ctxOffer, {
        type: 'line',
        data: {
          labels: ['Year 1', 'Year 2', 'Year 3'],
          datasets: [
            {
              label: 'Offer A (Startup + ESOPs)',
              data: [11.9, 26.6, 44.5],
              borderColor: '#6366f1',
              backgroundColor: 'rgba(99, 102, 241, 0.2)',
              tension: 0.35,
              fill: true
            },
            {
              label: 'Offer B (Enterprise MNC)',
              data: [8.8, 17.8, 27.8],
              borderColor: '#10b981',
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              tension: 0.35,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(148, 163, 184, 0.1)' } },
            x: { ticks: { color: '#cbd5e1', font: { size: 11 } }, grid: { display: false } }
          },
          plugins: {
            legend: { position: 'bottom', labels: { color: '#cbd5e1', usePointStyle: true, font: { size: 10 } } }
          }
        }
      });
    }
  }
}

/**
 * Update only the chart belonging to the newly activated tab if marked dirty.
 * @param {string} tabId
 */
export function syncChartForTab(tabId) {
  const tabToChart = { tab1: 'radar', tab2: 'offer', tab3: 'lab' };
  const key = tabToChart[tabId];
  if (!key) return;
  const chart = runtime.charts[key];
  if (chart && runtime.dirtyCharts[key]) {
    chart.update();
    runtime.dirtyCharts[key] = false;
  }
}

/**
 * Update benchmark overlay dataset on the skill-gap radar chart.
 */
export function updateRadarBenchmark() {
  const selector = document.getElementById('benchmark-selector');
  if (!selector) return;
  const key = selector.value;
  if (!Object.hasOwn(appState.benchmarks, key)) return;

  appState.selectedBenchmark = key;
  const bench = appState.benchmarks[key];
  if (runtime.charts.radar) {
    runtime.charts.radar.data.datasets[1].label = bench.label;
    runtime.charts.radar.data.datasets[1].data = bench.data;
    if (appState.activeTab === 'tab1') {
      runtime.charts.radar.update();
      runtime.dirtyCharts.radar = false;
    } else {
      runtime.dirtyCharts.radar = true;
    }
  }
  saveState();
}

/**
 * Render the Autonomous Priority Feed safely using DOM nodes.
 * @param {(tabId: string) => void} onNavigate
 */
export function renderAnomalyTicker(onNavigate) {
  const feed = document.getElementById('anomaly-ticker-feed');
  if (!feed) return;

  const { belowThresholdCourse } = computeAttendanceSummary(appState.courses);
  const latestCh = appState.challenges[0];

  const makeFeedCard = ({ borderClass, title, description, buttonLabel, targetTab, hoverClass }) =>
    el(
      'div',
      { className: `p-3.5 rounded-xl border ${borderClass} flex items-start justify-between gap-3` },
      el(
        'div',
        {},
        el('h4', { className: 'text-xs font-bold text-white', textContent: title }),
        el('p', { className: 'text-[11px] text-slate-300 mt-0.5', textContent: description })
      ),
      el('button', {
        type: 'button',
        className: `px-2.5 py-1.5 rounded-lg bg-obsidian-950/80 border border-slate-700 text-[11px] font-semibold text-slate-200 shrink-0 ${hoverClass}`,
        textContent: buttonLabel,
        'aria-label': `${buttonLabel}: ${title}`,
        onClick: () => onNavigate(targetTab)
      })
    );

  const cards = [];

  if (belowThresholdCourse) {
    cards.push(makeFeedCard({
      borderClass: 'border-rose-500/40 bg-rose-950/25',
      title: `Attendance Alert: ${belowThresholdCourse.name} (${belowThresholdCourse.pct.toFixed(1)}%)`,
      description: 'Below 75% threshold! Catch Dehu Road Express Shuttle (4m ETA) to recover.',
      buttonLabel: 'Guard',
      targetTab: 'tab5',
      hoverClass: 'hover:border-rose-400'
    }));
  } else {
    cards.push(makeFeedCard({
      borderClass: 'border-emerald-500/40 bg-emerald-950/20',
      title: 'All Enrolled Subjects Above 75%',
      description: 'Safe attendance margin verified across all lectures.',
      buttonLabel: 'View',
      targetTab: 'tab5',
      hoverClass: 'hover:border-emerald-400'
    }));
  }

  if (latestCh) {
    cards.push(makeFeedCard({
      borderClass: 'border-cyan-500/40 bg-cyan-950/20',
      title: `Live R&D Sprint: ${latestCh.company}`,
      description: `${latestCh.role} (${latestCh.ctc}).`,
      buttonLabel: 'Sprint',
      targetTab: 'tab4',
      hoverClass: 'hover:border-cyan-400'
    }));
  }

  cards.push(
    makeFeedCard({
      borderClass: 'border-emerald-500/40 bg-emerald-950/20',
      title: 'Off-Peak Eco-Slot Discount (+50 Credits)',
      description: 'NVIDIA GPU Cluster has 34% load at 09:00 AM & 26% at 07:00 PM.',
      buttonLabel: 'Book',
      targetTab: 'tab3',
      hoverClass: 'hover:border-emerald-400'
    }),
    makeFeedCard({
      borderClass: 'border-indigo-500/40 bg-indigo-950/25',
      title: 'Alumni Referral Ready: Rohan Kulkarni (NVIDIA)',
      description: '94% GenAI & CUDA skill overlap. 1-click pitch generated.',
      buttonLabel: 'Refer',
      targetTab: 'tab4',
      hoverClass: 'hover:border-indigo-400'
    })
  );

  setChildren(feed, ...cards);
}
