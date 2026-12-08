function initCharts() {
  const ctxRadar = document.getElementById('radarChart').getContext('2d');
  const bench = appState.benchmarks[appState.selectedBenchmark];
  charts.radar = new Chart(ctxRadar, {
    type: 'radar',
    data: {
      labels: ['CGPA (x10)', 'DSA', 'System Design', 'GenAI/ML', 'Cloud/DevOps'],
      datasets: [
        {
          label: 'Student Live Vector',
          data: [appState.student.cgpa * 10, appState.student.dsa, appState.student.system, appState.student.genai, appState.student.cloud],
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
          ticks: { stepSize: 15, backdropColor: 'transparent', color: '#64748b', font: { size: 10 } },
          pointLabels: { color: '#cbd5e1', font: { size: 11, weight: '600' } },
          grid: { color: 'rgba(148, 163, 184, 0.15)' },
          angleLines: { color: 'rgba(148, 163, 184, 0.15)' }
        }
      },
      plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1', usePointStyle: true, font: { size: 11 } } } }
    }
  });

  const ctxLab = document.getElementById('labChart').getContext('2d');
  charts.lab = new Chart(ctxLab, {
    type: 'bar',
    data: {
      labels: appState.labSlots.map(s => s.time.split(' - ')[0]),
      datasets: [{
        label: 'Cluster Load (%)',
        data: appState.labSlots.map(s => s.load),
        backgroundColor: appState.labSlots.map(s => s.eco ? 'rgba(16, 185, 129, 0.78)' : 'rgba(99, 102, 241, 0.78)'),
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

  const ctxOffer = document.getElementById('offerChart').getContext('2d');
  charts.offer = new Chart(ctxOffer, {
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
      plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1', usePointStyle: true, font: { size: 10 } } } }
    }
  });
}

function updateRadarBenchmark() {
  appState.selectedBenchmark = document.getElementById('benchmark-selector').value;
  const bench = appState.benchmarks[appState.selectedBenchmark];
  if (charts.radar) {
    charts.radar.data.datasets[1].label = bench.label;
    charts.radar.data.datasets[1].data = bench.data;
    charts.radar.update();
  }
  saveState();
}

function renderAnomalyTicker() {
  const feed = document.getElementById('anomaly-ticker-feed');
  const dlCourse = appState.courses.find(c => (c.attended / c.total) < 0.75);
  const attCard = dlCourse ? `
    <div class="p-3.5 rounded-xl border border-rose-500/40 bg-rose-950/25 flex items-start justify-between gap-3">
      <div>
        <h4 class="text-xs font-bold text-white">Attendance Alert: ${dlCourse.name} (${((dlCourse.attended/dlCourse.total)*100).toFixed(1)}%)</h4>
        <p class="text-[11px] text-slate-300 mt-0.5">Below 75% threshold! Catch Dehu Road Express Shuttle (4m ETA) to recover.</p>
      </div>
      <button onclick="switchTab('tab5')" class="px-2.5 py-1.5 rounded-lg bg-obsidian-950/80 border border-slate-700 text-[11px] font-semibold text-slate-200 shrink-0 hover:border-rose-400">Guard</button>
    </div>` : `
    <div class="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-950/20 flex items-start justify-between gap-3">
      <div>
        <h4 class="text-xs font-bold text-white">All Enrolled Subjects Above 75%</h4>
        <p class="text-[11px] text-slate-300 mt-0.5">Safe attendance margin verified across all lectures.</p>
      </div>
      <button onclick="switchTab('tab5')" class="px-2.5 py-1.5 rounded-lg bg-obsidian-950/80 border border-slate-700 text-[11px] font-semibold text-slate-200 shrink-0 hover:border-emerald-400">View</button>
    </div>`;

  const latestCh = appState.challenges[0];
  feed.innerHTML = `
    ${attCard}
    <div class="p-3.5 rounded-xl border border-cyan-500/40 bg-cyan-950/20 flex items-start justify-between gap-3">
      <div>
        <h4 class="text-xs font-bold text-white">Live R&D Sprint: ${latestCh.company}</h4>
        <p class="text-[11px] text-slate-300 mt-0.5">${latestCh.role} (${latestCh.ctc}).</p>
      </div>
      <button onclick="switchTab('tab4')" class="px-2.5 py-1.5 rounded-lg bg-obsidian-950/80 border border-slate-700 text-[11px] font-semibold text-slate-200 shrink-0 hover:border-cyan-400">Sprint</button>
    </div>
    <div class="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-950/20 flex items-start justify-between gap-3">
      <div>
        <h4 class="text-xs font-bold text-white">Off-Peak Eco-Slot Discount (+50 Credits)</h4>
        <p class="text-[11px] text-slate-300 mt-0.5">NVIDIA GPU Cluster has 34% load at 09:00 AM & 26% at 07:00 PM.</p>
      </div>
      <button onclick="switchTab('tab3')" class="px-2.5 py-1.5 rounded-lg bg-obsidian-950/80 border border-slate-700 text-[11px] font-semibold text-slate-200 shrink-0 hover:border-emerald-400">Book</button>
    </div>
    <div class="p-3.5 rounded-xl border border-indigo-500/40 bg-indigo-950/25 flex items-start justify-between gap-3">
      <div>
        <h4 class="text-xs font-bold text-white">Alumni Referral Ready: Rohan Kulkarni (NVIDIA)</h4>
        <p class="text-[11px] text-slate-300 mt-0.5">94% GenAI & CUDA skill overlap. 1-click pitch generated.</p>
      </div>
      <button onclick="switchTab('tab4')" class="px-2.5 py-1.5 rounded-lg bg-obsidian-950/80 border border-slate-700 text-[11px] font-semibold text-slate-200 shrink-0 hover:border-indigo-400">Refer</button>
    </div>
  `;
}
