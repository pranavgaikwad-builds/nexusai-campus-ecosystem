// =========================================================================
// TAB 3: ECO-LABS, ENERGY HEATMAP, SMART SHUTTLE & MESS WASTE AI
// =========================================================================
function renderLabSlotsGrid() {
  const lab = document.getElementById('lab-select').value;
  const date = document.getElementById('lab-date').value;
  const container = document.getElementById('lab-slots-container');

  container.innerHTML = appState.labSlots.map(s => {
    const collision = appState.bookings.some(b => b.lab === lab && b.date === date && b.slot === s.time);
    const selected = appState.selectedLabSlot === s.time && !collision;

    let cls = 'border-slate-700 bg-obsidian-900 text-slate-300';
    if (collision) cls = 'border-rose-500/30 bg-rose-950/30 text-rose-400/70 cursor-not-allowed';
    else if (selected) cls = 'border-indigo-500 bg-indigo-600/25 text-white ring-1 ring-indigo-500';

    return `
      <button type="button" ${collision ? 'disabled' : `onclick="appState.selectedLabSlot='${s.time}';renderLabSlotsGrid();"`}
        class="p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${cls}">
        <span class="text-xs font-bold">${s.time}</span>
        <span class="text-[10px] font-mono mt-1 flex items-center justify-between">
          <span>${collision ? 'BOOKED' : `Load: ${s.load}%`}</span>
          ${s.eco && !collision ? '<span class="text-emerald-400 font-bold">+50 Eco</span>' : ''}
        </span>
      </button>
    `;
  }).join('');
}

function bookLabSlot() {
  const lab = document.getElementById('lab-select').value;
  const date = document.getElementById('lab-date').value;
  const team = document.getElementById('lab-team').value;
  const tag = document.getElementById('lab-tag').value.trim() || 'AI Research Sprint';
  const slot = appState.selectedLabSlot;

  const collision = appState.bookings.some(b => b.lab === lab && b.date === date && b.slot === slot);
  if (collision) {
    showToast('Double-booking prevented! Choose an open slot.', 'error');
    return;
  }

  const slotObj = appState.labSlots.find(s => s.time === slot);
  const isEco = slotObj ? slotObj.eco : false;

  const entry = {
    id: `NX-${Math.floor(1000 + Math.random() * 9000)}`,
    lab,
    date,
    slot,
    team,
    tag,
    eco: isEco
  };

  appState.bookings.unshift(entry);
  if (isEco) {
    appState.ecoCredits += 50;
    appState.co2Saved += 12;
  }

  document.getElementById('lab-tag').value = '';
  saveState();
  renderLabSlotsGrid();
  renderBookingLedger();
  updateGlobalTelemetry();
  showToast(`Reserved ${lab} (${entry.id})! ${isEco ? '+50 Green Energy Credits awarded.' : ''}`, 'success');
}

function cancelBooking(id) {
  appState.bookings = appState.bookings.filter(b => b.id !== id);
  saveState();
  renderLabSlotsGrid();
  renderBookingLedger();
  updateGlobalTelemetry();
  showToast(`Released booking ${id}.`, 'info');
}

function renderBookingLedger() {
  const tbody = document.getElementById('booking-ledger-tbody');
  document.getElementById('ledger-count').textContent = `${appState.bookings.length} Active`;
  tbody.innerHTML = appState.bookings.map(b => `
    <tr class="hover:bg-obsidian-900/60">
      <td class="py-2.5 pr-2 font-mono font-bold text-cyan-300">${b.id}</td>
      <td class="py-2.5 pr-2 font-semibold text-white">${b.lab}<div class="text-[10px] text-slate-400 font-normal">${b.tag}</div></td>
      <td class="py-2.5 pr-2 text-slate-300">${b.date}<div class="text-[10px] text-slate-400">${b.slot}</div></td>
      <td class="py-2.5 pr-2">
        ${b.eco ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">Eco +50</span>' : '<span class="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300">Standard</span>'}
      </td>
      <td class="py-2.5 text-right">
        <button onclick="cancelBooking('${b.id}')" class="px-2.5 py-1 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 text-[11px] font-semibold hover:bg-rose-900/60">Release</button>
      </td>
    </tr>
  `).join('');
}

function renderCampusHeatmap() {
  const grid = document.getElementById('campus-heatmap-grid');
  grid.innerHTML = appState.campusZones.map(z => {
    const isHigh = z.kw > 125;
    const borderCls = isHigh ? 'border-rose-500/50 bg-rose-950/20' : z.solar >= 50 ? 'border-emerald-500/40 bg-emerald-950/20' : 'border-indigo-500/30 bg-obsidian-900';
    const badgeCls = isHigh ? 'bg-rose-500/20 text-rose-300' : z.solar >= 50 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-indigo-500/20 text-indigo-300';
    return `
      <div class="p-4 rounded-2xl border ${borderCls} space-y-2 transition">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${badgeCls}">${z.status}</span>
          <span class="text-xs font-mono font-bold text-amber-300">${z.solar}% Solar</span>
        </div>
        <h4 class="font-display font-bold text-sm text-white">${z.block}</h4>
        <div class="flex items-baseline justify-between pt-1">
          <div>
            <span class="font-mono text-xl font-extrabold text-white">${z.kw}</span>
            <span class="text-[10px] text-slate-400">kW draw</span>
          </div>
          <div class="text-right">
            <span class="font-mono text-sm font-bold text-cyan-300">${z.occ}%</span>
            <span class="text-[10px] text-slate-400 block">Occupancy</span>
          </div>
        </div>
        <div class="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div class="${isHigh ? 'bg-rose-500' : 'bg-emerald-500'} h-1.5 rounded-full transition-all" style="width: ${Math.min(100, Math.round(z.kw / 1.75))}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function optimizeCampusGridLoad() {
  appState.campusZones = appState.campusZones.map(z => ({
    ...z,
    kw: Math.max(38, Math.round(z.kw * 0.76)),
    solar: Math.min(78, z.solar + 12),
    status: 'Eco-Balanced'
  }));
  appState.ecoCredits += 75;
  appState.co2Saved += 18;
  document.getElementById('ticker-solar').textContent = '58%';
  saveState();
  renderCampusHeatmap();
  updateGlobalTelemetry();
  showToast('Grid load auto-balanced! Peak GPU & HVAC loads shifted (+75 Eco-Credits, -18 kg CO2).', 'success');
}

function renderShuttleRoutes() {
  const grid = document.getElementById('shuttle-routes-grid');
  grid.innerHTML = appState.shuttles.map(s => {
    const highCrowd = s.crowd > 75;
    return `
      <div class="p-3.5 rounded-2xl bg-obsidian-900 border ${highCrowd ? 'border-amber-500/40' : 'border-cyan-500/30'} space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${highCrowd ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'}">${s.status}</span>
          <span class="font-mono text-sm font-extrabold text-white">${s.eta}</span>
        </div>
        <h4 class="font-display font-bold text-xs text-white">${s.route}</h4>
        <div class="flex items-center justify-between text-[11px] text-slate-400">
          <span>Seat Occupancy</span>
          <span class="font-mono font-bold ${highCrowd ? 'text-amber-300' : 'text-emerald-300'}">${s.crowd}%</span>
        </div>
        <p class="text-[10px] text-emerald-300/90">${s.syncNote}</p>
      </div>
    `;
  }).join('');
}

function reserveShuttleSeat() {
  appState.ecoCredits += 20;
  appState.co2Saved += 4;
  saveState();
  updateGlobalTelemetry();
  showToast('EV Shuttle seat reserved! Arrives 18 mins before your first lecture (+20 Eco-Credits).', 'success');
}

function updateMessWastePredictor() {
  const pct = parseInt(document.getElementById('mess-att-slider').value, 10);
  const students = Math.round((pct / 100) * 3000);
  const meals = Math.round(students * 0.96);
  const wasteSaved = (110 - pct * 0.5).toFixed(1);

  document.getElementById('mess-att-label').textContent = `${pct}% (${students.toLocaleString()} Students)`;
  document.getElementById('mess-meals-count').textContent = `${meals.toLocaleString()} Plates`;
  document.getElementById('mess-waste-saved').textContent = `${wasteSaved} kg / day`;
}

function commitMessBatchForecast() {
  appState.ecoCredits += 35;
  appState.co2Saved += 9;
  saveState();
  updateGlobalTelemetry();
  showToast('Smart Mess meal forecast locked! Reduced surplus prep & earned +35 Eco-Credits.', 'success');
}
