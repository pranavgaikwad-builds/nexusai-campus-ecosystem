import {
  appState,
  ECO_SLOT_CO2_KG,
  ECO_SLOT_CREDITS,
  GRID_BALANCE_CO2_KG,
  GRID_BALANCE_CREDITS,
  MESS_FORECAST_CO2_KG,
  MESS_FORECAST_CREDITS,
  SHUTTLE_RESERVE_CO2_KG,
  SHUTTLE_RESERVE_CREDITS,
  saveState
} from './data.js';
import { clampNumber, el, generateCryptoHex, memoize, sanitizeText, setChildren, showToast } from './utils.js';

const CAMPUS_STUDENT_POPULATION = 3000;
const MEAL_ATTENDANCE_RATIO = 0.96;

/**
 * Pure helper checking whether a lab booking collides with an existing reservation.
 * @param {Array<{ lab: string, date: string, slot: string }>} bookings
 * @param {string} lab
 * @param {string} date
 * @param {string} slot
 * @returns {boolean}
 */
export function hasSlotCollision(bookings, lab, date, slot) {
  return bookings.some(b => b.lab === lab && b.date === date && b.slot === slot);
}

/**
 * Memoized calculation for smart canteen meal batching and waste saved.
 */
export const computeMessPrediction = memoize((attendancePct) => {
  const pct = Math.round(clampNumber(attendancePct, 40, 100, 82));
  const students = Math.round((pct / 100) * CAMPUS_STUDENT_POPULATION);
  const meals = Math.round(students * MEAL_ATTENDANCE_RATIO);
  const wasteSaved = (110 - pct * 0.5).toFixed(1);
  return { pct, students, meals, wasteSaved };
});

export function renderLabSlotsGrid() {
  const labEl = document.getElementById('lab-select');
  const dateEl = document.getElementById('lab-date');
  const container = document.getElementById('lab-slots-container');
  if (!container) return;

  const lab = labEl ? labEl.value : 'NVIDIA GPU Cluster';
  const date = dateEl ? dateEl.value : new Date().toISOString().split('T')[0];

  const buttons = appState.labSlots.map(s => {
    const collision = hasSlotCollision(appState.bookings, lab, date, s.time);
    const selected = appState.selectedLabSlot === s.time && !collision;

    let cls = 'border-slate-700 bg-obsidian-900 text-slate-300';
    if (collision) cls = 'border-rose-500/30 bg-rose-950/30 text-rose-300 cursor-not-allowed';
    else if (selected) cls = 'border-indigo-500 bg-indigo-600/25 text-white ring-1 ring-indigo-500';

    return el(
      'button',
      {
        type: 'button',
        disabled: collision,
        'aria-pressed': selected ? 'true' : 'false',
        className: `p-2.5 rounded-xl border text-left transition flex flex-col justify-between ${cls}`,
        onClick: collision
          ? null
          : () => {
              appState.selectedLabSlot = s.time;
              renderLabSlotsGrid();
            }
      },
      el('span', { className: 'text-xs font-bold', textContent: s.time }),
      el(
        'span',
        { className: 'text-[10px] font-mono mt-1 flex items-center justify-between' },
        el('span', { textContent: collision ? 'BOOKED' : `Load: ${s.load}%` }),
        s.eco && !collision ? el('span', { className: 'text-emerald-400 font-bold', textContent: '+50 Eco' }) : null
      )
    );
  });

  setChildren(container, ...buttons);
}

/**
 * Reserve a conflict-free lab/GPU slot and update credits.
 * @param {() => void} onTelemetrySync
 */
export function bookLabSlot(onTelemetrySync) {
  const labEl = document.getElementById('lab-select');
  const dateEl = document.getElementById('lab-date');
  const teamEl = document.getElementById('lab-team');
  const tagEl = document.getElementById('lab-tag');

  const lab = sanitizeText(labEl ? labEl.value : '', 80) || 'NVIDIA GPU Cluster';
  const date = sanitizeText(dateEl ? dateEl.value : '', 20) || new Date().toISOString().split('T')[0];
  const team = sanitizeText(teamEl ? teamEl.value : '', 40) || 'Solo Researcher';
  const tag = sanitizeText(tagEl ? tagEl.value : '', 80) || 'AI Research Sprint';
  const slot = appState.selectedLabSlot;

  if (hasSlotCollision(appState.bookings, lab, date, slot)) {
    showToast('Double-booking prevented! Choose an open slot.', 'error');
    return false;
  }

  const slotObj = appState.labSlots.find(s => s.time === slot);
  const isEco = slotObj ? slotObj.eco : false;

  const entry = {
    id: `NX-${generateCryptoHex(2)}`,
    lab,
    date,
    slot,
    team,
    tag,
    eco: isEco
  };

  appState.bookings.unshift(entry);
  if (isEco) {
    appState.ecoCredits += ECO_SLOT_CREDITS;
    appState.co2Saved += ECO_SLOT_CO2_KG;
  }

  if (tagEl) tagEl.value = '';
  saveState();
  renderLabSlotsGrid();
  renderBookingLedger(onTelemetrySync);
  if (typeof onTelemetrySync === 'function') onTelemetrySync();
  showToast(`Reserved ${lab} (${entry.id})! ${isEco ? '+50 Green Energy Credits awarded.' : ''}`, 'success');
  return true;
}

/**
 * Release an existing lab reservation by ID.
 * @param {string} id
 * @param {() => void} onTelemetrySync
 */
export function cancelBooking(id, onTelemetrySync) {
  appState.bookings = appState.bookings.filter(b => b.id !== id);
  saveState();
  renderLabSlotsGrid();
  renderBookingLedger(onTelemetrySync);
  if (typeof onTelemetrySync === 'function') onTelemetrySync();
  showToast(`Released booking ${id}.`, 'info');
}

export function renderBookingLedger(onTelemetrySync) {
  const tbody = document.getElementById('booking-ledger-tbody');
  const countEl = document.getElementById('ledger-count');
  if (countEl) countEl.textContent = `${appState.bookings.length} Active`;
  if (!tbody) return;

  const rows = appState.bookings.map(b =>
    el(
      'tr',
      { className: 'hover:bg-obsidian-900/60' },
      el('td', { className: 'py-2.5 pr-2 font-mono font-bold text-cyan-300', textContent: b.id }),
      el(
        'td',
        { className: 'py-2.5 pr-2 font-semibold text-white' },
        document.createTextNode(b.lab),
        el('div', { className: 'text-[10px] text-slate-400 font-normal', textContent: b.tag })
      ),
      el(
        'td',
        { className: 'py-2.5 pr-2 text-slate-300' },
        document.createTextNode(b.date),
        el('div', { className: 'text-[10px] text-slate-400', textContent: b.slot })
      ),
      el(
        'td',
        { className: 'py-2.5 pr-2' },
        b.eco
          ? el('span', { className: 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300', textContent: 'Eco +50' })
          : el('span', { className: 'px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300', textContent: 'Standard' })
      ),
      el(
        'td',
        { className: 'py-2.5 text-right' },
        el('button', {
          type: 'button',
          className: 'px-2.5 py-1 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 text-[11px] font-semibold hover:bg-rose-900/60',
          textContent: 'Release',
          'aria-label': `Release booking ${b.id} for ${b.lab}`,
          onClick: () => cancelBooking(b.id, onTelemetrySync)
        })
      )
    )
  );

  setChildren(tbody, ...rows);
}

export function renderCampusHeatmap() {
  const grid = document.getElementById('campus-heatmap-grid');
  if (!grid) return;

  const cards = appState.campusZones.map(z => {
    const isHigh = z.kw > 125;
    const borderCls = isHigh
      ? 'border-rose-500/50 bg-rose-950/20'
      : z.solar >= 50
        ? 'border-emerald-500/40 bg-emerald-950/20'
        : 'border-indigo-500/30 bg-obsidian-900';
    const badgeCls = isHigh
      ? 'bg-rose-500/20 text-rose-300'
      : z.solar >= 50
        ? 'bg-emerald-500/20 text-emerald-300'
        : 'bg-indigo-500/20 text-indigo-300';

    return el(
      'div',
      { className: `p-4 rounded-2xl border ${borderCls} space-y-2 transition` },
      el(
        'div',
        { className: 'flex items-center justify-between' },
        el('span', { className: `text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${badgeCls}`, textContent: z.status }),
        el('span', { className: 'text-xs font-mono font-bold text-amber-300', textContent: `${z.solar}% Solar` })
      ),
      el('h4', { className: 'font-display font-bold text-sm text-white', textContent: z.block }),
      el(
        'div',
        { className: 'flex items-baseline justify-between pt-1' },
        el(
          'div',
          {},
          el('span', { className: 'font-mono text-xl font-extrabold text-white', textContent: String(z.kw) }),
          el('span', { className: 'text-[10px] text-slate-400', textContent: ' kW draw' })
        ),
        el(
          'div',
          { className: 'text-right' },
          el('span', { className: 'font-mono text-sm font-bold text-cyan-300', textContent: `${z.occ}%` }),
          el('span', { className: 'text-[10px] text-slate-400 block', textContent: 'Occupancy' })
        )
      ),
      el(
        'div',
        { className: 'w-full bg-slate-800 rounded-full h-1.5 overflow-hidden' },
        el('div', {
          className: `${isHigh ? 'bg-rose-500' : 'bg-emerald-500'} h-1.5 rounded-full transition-all`,
          style: { width: `${Math.min(100, Math.round(z.kw / 1.75))}%` }
        })
      )
    );
  });

  setChildren(grid, ...cards);
}

export function optimizeCampusGridLoad(onTelemetrySync) {
  appState.campusZones = appState.campusZones.map(z => ({
    ...z,
    kw: Math.max(38, Math.round(z.kw * 0.76)),
    solar: Math.min(78, z.solar + 12),
    status: 'Eco-Balanced'
  }));
  appState.ecoCredits += GRID_BALANCE_CREDITS;
  appState.co2Saved += GRID_BALANCE_CO2_KG;
  const tickerSolar = document.getElementById('ticker-solar');
  if (tickerSolar) tickerSolar.textContent = '58%';
  saveState();
  renderCampusHeatmap();
  if (typeof onTelemetrySync === 'function') onTelemetrySync();
  showToast('Grid load auto-balanced! Peak GPU & HVAC loads shifted (+75 Eco-Credits, -18 kg CO2).', 'success');
}

export function renderShuttleRoutes() {
  const grid = document.getElementById('shuttle-routes-grid');
  if (!grid) return;

  const cards = appState.shuttles.map(s => {
    const highCrowd = s.crowd > 75;
    return el(
      'div',
      { className: `p-3.5 rounded-2xl bg-obsidian-900 border ${highCrowd ? 'border-amber-500/40' : 'border-cyan-500/30'} space-y-2` },
      el(
        'div',
        { className: 'flex items-center justify-between' },
        el('span', {
          className: `text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${highCrowd ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'}`,
          textContent: s.status
        }),
        el('span', { className: 'font-mono text-sm font-extrabold text-white', textContent: s.eta })
      ),
      el('h4', { className: 'font-display font-bold text-xs text-white', textContent: s.route }),
      el(
        'div',
        { className: 'flex items-center justify-between text-[11px] text-slate-400' },
        el('span', { textContent: 'Seat Occupancy' }),
        el('span', { className: `font-mono font-bold ${highCrowd ? 'text-amber-300' : 'text-emerald-300'}`, textContent: `${s.crowd}%` })
      ),
      el('p', { className: 'text-[10px] text-emerald-300/90', textContent: s.syncNote })
    );
  });

  setChildren(grid, ...cards);
}

export function reserveShuttleSeat(onTelemetrySync) {
  appState.ecoCredits += SHUTTLE_RESERVE_CREDITS;
  appState.co2Saved += SHUTTLE_RESERVE_CO2_KG;
  saveState();
  if (typeof onTelemetrySync === 'function') onTelemetrySync();
  showToast('EV Shuttle seat reserved! Arrives 18 mins before your first lecture (+20 Eco-Credits).', 'success');
}

export function updateMessWastePredictor() {
  const slider = document.getElementById('mess-att-slider');
  const { pct, students, meals, wasteSaved } = computeMessPrediction(slider ? slider.value : 82);

  const label = document.getElementById('mess-att-label');
  const mealsEl = document.getElementById('mess-meals-count');
  const wasteEl = document.getElementById('mess-waste-saved');

  if (label) label.textContent = `${pct}% (${students.toLocaleString()} Students)`;
  if (mealsEl) mealsEl.textContent = `${meals.toLocaleString()} Plates`;
  if (wasteEl) wasteEl.textContent = `${wasteSaved} kg / day`;
}

export function commitMessBatchForecast(onTelemetrySync) {
  appState.ecoCredits += MESS_FORECAST_CREDITS;
  appState.co2Saved += MESS_FORECAST_CO2_KG;
  saveState();
  if (typeof onTelemetrySync === 'function') onTelemetrySync();
  showToast('Smart Mess meal forecast locked! Reduced surplus prep & earned +35 Eco-Credits.', 'success');
}
