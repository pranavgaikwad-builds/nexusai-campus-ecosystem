import { CERT_MINT_CREDITS, appState, runtime, saveState } from './data.js';
import { copyToClipboard, el, generateCryptoHex, refreshIcons, sanitizeText, setChildren, showToast } from './utils.js';

/**
 * Validate industry challenge submission fields.
 * @param {{ company: string, role: string, ctc: string, dom: string }} input
 * @returns {{ valid: true, data: { company: string, role: string, ctc: string, dom: string } } | { valid: false, error: string }}
 */
export function validateChallengeInput(input) {
  const company = sanitizeText(input?.company, 80);
  const role = sanitizeText(input?.role, 120);
  const ctc = sanitizeText(input?.ctc, 60);
  const dom = sanitizeText(input?.dom, 60) || 'GenAI & ML';

  if (!company || !role || !ctc) {
    return { valid: false, error: 'Partner company, challenge title, and stipend tag are required.' };
  }
  return { valid: true, data: { company, role, ctc, dom } };
}

/**
 * Generate a WebCrypto-backed verification hash for an industry credential.
 * @returns {string}
 */
export function mintCredentialHash() {
  return `NX-CERT-${generateCryptoHex(2)}-${generateCryptoHex(2)}-2026`;
}

/**
 * Publish a new live industry challenge and sync UI.
 * @param {Event} e
 * @param {{ onSync?: () => void }} [callbacks]
 */
export function publishIndustryChallenge(e, callbacks = {}) {
  e.preventDefault();
  const compEl = document.getElementById('ind-comp');
  const roleEl = document.getElementById('ind-role');
  const ctcEl = document.getElementById('ind-ctc');
  const domEl = document.getElementById('ind-dom');

  const check = validateChallengeInput({
    company: compEl ? compEl.value : '',
    role: roleEl ? roleEl.value : '',
    ctc: ctcEl ? ctcEl.value : '',
    dom: domEl ? domEl.value : ''
  });

  if (!check.valid) {
    showToast(check.error, 'error');
    return false;
  }

  appState.challenges.unshift({
    id: `ch-${Date.now()}`,
    ...check.data,
    shortlisted: 184,
    claimed: false
  });

  if (e.target && typeof e.target.reset === 'function') e.target.reset();
  saveState();
  renderChallenges(callbacks);
  if (typeof callbacks.onSync === 'function') callbacks.onSync();
  showToast(`Published ${check.data.company} R&D sprint! Synced to Tab 1 KPIs & Autonomous Feed.`, 'success');
  return true;
}

export function renderChallenges(callbacks = {}) {
  const list = document.getElementById('industry-challenges-list');
  if (!list) return;

  const cards = appState.challenges.map(ch =>
    el(
      'div',
      { className: 'p-4 rounded-xl bg-obsidian-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3' },
      el(
        'div',
        {},
        el(
          'div',
          { className: 'flex items-center gap-2' },
          el('span', { className: 'font-bold text-sm text-white', textContent: ch.company }),
          el('span', { className: 'text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300', textContent: ch.ctc })
        ),
        el('p', { className: 'text-xs text-slate-300 mt-0.5', textContent: ch.role }),
        el('p', { className: 'text-[10px] font-mono text-cyan-300 mt-1', textContent: `${ch.dom} • ${ch.shortlisted} students matched` })
      ),
      el('button', {
        type: 'button',
        className: `px-3.5 py-2 rounded-xl ${ch.claimed ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300' : 'bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white shadow'} text-xs font-semibold transition`,
        textContent: ch.claimed ? 'View Verified Certificate' : 'Submit & Mint Certificate',
        onClick: (ev) => claimVerifiableCredential(ch.id, ev.currentTarget, callbacks)
      })
    )
  );

  setChildren(list, ...cards);
}

/**
 * Claim or reopen a cryptographically verified industry credential modal.
 */
export function claimVerifiableCredential(id, triggerEl = null, callbacks = {}) {
  const ch = appState.challenges.find(c => c.id === id);
  if (!ch) return false;

  if (!ch.claimed) {
    ch.claimed = true;
    appState.claimedCerts += 1;
    appState.ecoCredits += CERT_MINT_CREDITS;
    saveState();
    renderChallenges(callbacks);
    if (typeof callbacks.onSync === 'function') callbacks.onSync();
  }

  const hash = mintCredentialHash();
  const setTxt = (nodeId, text) => {
    const n = document.getElementById(nodeId);
    if (n) n.textContent = text;
  };
  setTxt('cert-student-name', appState.student.name);
  setTxt('cert-challenge-title', ch.role);
  setTxt('cert-company', ch.company);
  setTxt('cert-ctc', ch.ctc);
  setTxt('cert-hash', hash);
  setTxt('cert-date', new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }));

  const modal = document.getElementById('cert-modal');
  if (modal) {
    runtime.lastModalTrigger = triggerEl || document.activeElement;
    modal.classList.remove('hidden');
    refreshIcons(modal);
    const closeBtn = document.getElementById('btn-close-cert-modal');
    if (closeBtn && typeof closeBtn.focus === 'function') {
      closeBtn.focus();
    }
  }
  showToast(`Cryptographic Credential minted for ${ch.company}!`, 'success');
  return true;
}

export function closeCertModal() {
  const modal = document.getElementById('cert-modal');
  if (modal) modal.classList.add('hidden');
  if (runtime.lastModalTrigger && typeof runtime.lastModalTrigger.focus === 'function') {
    runtime.lastModalTrigger.focus();
  }
  runtime.lastModalTrigger = null;
}

export async function copyCertHash() {
  const hashEl = document.getElementById('cert-hash');
  const hash = hashEl ? hashEl.textContent : '';
  const ok = await copyToClipboard(hash);
  if (ok) showToast(`Copied hash ID: ${hash}`, 'success');
}

export function renderAlumniGrid() {
  const filterEl = document.getElementById('alumni-company-filter');
  const filter = filterEl ? filterEl.value : 'ALL';
  const list = filter === 'ALL' ? appState.alumni : appState.alumni.filter(a => a.company === filter);
  const grid = document.getElementById('alumni-cards-grid');
  if (!grid) return;

  const cards = list.map(a =>
    el(
      'div',
      { className: 'p-4 rounded-2xl bg-obsidian-900 border border-slate-800 hover:border-cyan-500/50 transition flex flex-col justify-between space-y-3' },
      el(
        'div',
        {},
        el(
          'div',
          { className: 'flex items-center justify-between' },
          el('span', { className: 'text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300', textContent: a.company }),
          el('span', { className: 'text-[11px] font-mono font-bold text-emerald-400', textContent: `${a.overlap}% Overlap` })
        ),
        el(
          'h4',
          { className: 'font-display font-bold text-sm text-white mt-2' },
          document.createTextNode(`${a.name} `),
          el('span', { className: 'text-xs font-normal text-slate-400', textContent: `(${a.batch})` })
        ),
        el('p', { className: 'text-xs text-slate-300', textContent: a.role }),
        el('p', { className: 'text-[11px] font-mono text-slate-400 mt-1', textContent: `Shared: ${a.skills}` })
      ),
      el('button', {
        type: 'button',
        className: 'w-full py-2 px-3 rounded-xl bg-indigo-600/25 hover:bg-indigo-600 border border-indigo-500/40 text-indigo-200 hover:text-white text-xs font-semibold transition',
        textContent: 'Generate Referral Pitch',
        onClick: () => selectAlumniForPitch(a.id)
      })
    )
  );

  setChildren(grid, ...cards);
}

/**
 * Build a personalized referral outreach message for an alumni mentor.
 */
export function buildReferralPitch(alumniMember, student) {
  const alumniFirst = alumniMember.name.split(' ')[0];
  const studentFirst = student.name.split(' ')[0];
  return `Hi ${alumniFirst}, I'm ${studentFirst} (CS '26, CGPA ${student.cgpa.toFixed(1)}) from your alma mater. Admire your work as ${alumniMember.role} at ${alumniMember.company}! Given our shared focus on ${alumniMember.skills} (my GenAI readiness is ${student.genai}% & DSA ${student.dsa}%), I'd love a brief 5-min chat or referral for open SDE/AI roles. Happy to share my verified NexusAI skill certificate!`;
}

export function selectAlumniForPitch(id) {
  const alumniMember = appState.alumni.find(x => x.id === id);
  if (!alumniMember) return '';
  const pitch = buildReferralPitch(alumniMember, appState.student);
  const out = document.getElementById('referral-pitch-output');
  if (out) out.value = pitch;
  showToast(`Generated personalized referral pitch for ${alumniMember.name} (${alumniMember.company})!`, 'success');
  return pitch;
}

export async function copyReferralPitch() {
  const ta = document.getElementById('referral-pitch-output');
  const ok = await copyToClipboard(ta ? ta.value : '');
  if (ok) showToast('Referral pitch copied to clipboard!', 'success');
}

export function sendAlumniReferralRequest() {
  showToast('Verified Referral Request + NexusAI Skill Passport dispatched!', 'success');
}

export function renderHackathons() {
  const list = document.getElementById('hackathons-list');
  if (!list) return;

  const rows = appState.hackathons.map(h =>
    el(
      'div',
      { className: 'p-3.5 rounded-xl bg-obsidian-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3' },
      el(
        'div',
        {},
        el('h4', { className: 'font-bold text-xs text-white', textContent: h.title }),
        el(
          'p',
          { className: 'text-[11px] text-slate-400 mt-0.5' },
          document.createTextNode(`${h.org} • `),
          el('strong', { className: 'text-slate-200', textContent: h.date }),
          document.createTextNode(' • '),
          el('span', { className: 'text-emerald-400', textContent: h.prize })
        )
      ),
      el('button', {
        type: 'button',
        className: `px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${h.registered ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow'}`,
        textContent: h.registered ? 'Registered (Duty Pass)' : '1-Click Register',
        onClick: () => toggleEventRegistration(h.id)
      })
    )
  );

  setChildren(list, ...rows);
}

export function toggleEventRegistration(id) {
  const ev = appState.hackathons.find(x => x.id === id);
  if (!ev) return;
  ev.registered = !ev.registered;
  saveState();
  renderHackathons();
  showToast(
    ev.registered ? `Registered for ${ev.title}! Duty-leave pass issued.` : `Cancelled registration for ${ev.title}.`,
    ev.registered ? 'success' : 'info'
  );
}

export function findIdealTeammates() {
  const roleEl = document.getElementById('matchmaker-role');
  const myRole = roleEl ? roleEl.value : 'AI/ML';
  const matches = appState.buildersPool.filter(b => b.role !== myRole);
  const results = document.getElementById('teammates-results');
  if (!results) return;

  const cards = matches.map(m =>
    el(
      'div',
      { className: 'p-3 rounded-xl bg-obsidian-900 border border-slate-800 flex items-center justify-between gap-2' },
      el(
        'div',
        {},
        el(
          'div',
          { className: 'flex items-center gap-2' },
          el('span', { className: 'font-bold text-xs text-white', textContent: m.name }),
          el('span', { className: 'text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300', textContent: m.role })
        ),
        el('p', { className: 'text-[11px] text-slate-400 mt-0.5', textContent: m.skills })
      ),
      el(
        'div',
        { className: 'text-right shrink-0' },
        el('div', { className: 'text-[10px] font-mono font-bold text-emerald-400 mb-1', textContent: `${m.synergy}% Match` }),
        el('button', {
          type: 'button',
          className: `px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${m.invited ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40' : 'bg-cyan-600 hover:bg-cyan-500 text-white'}`,
          textContent: m.invited ? 'Invited' : 'Invite',
          onClick: () => inviteBuilder(m.id)
        })
      )
    )
  );

  setChildren(results, ...cards);
}

export function inviteBuilder(id) {
  const builder = appState.buildersPool.find(x => x.id === id);
  if (!builder) return;
  builder.invited = true;
  saveState();
  findIdealTeammates();
  showToast(`Hackathon squad invite sent to ${builder.name} (${builder.role})!`, 'success');
}
