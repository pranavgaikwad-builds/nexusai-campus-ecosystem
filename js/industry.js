// =========================================================================
// TAB 4: INDUSTRY PORTAL, CERTIFICATES, ALUMNI REFERRALS & HACKATHONS
// =========================================================================
function publishIndustryChallenge(e) {
  e.preventDefault();
  const company = document.getElementById('ind-comp').value.trim();
  const role = document.getElementById('ind-role').value.trim();
  const ctc = document.getElementById('ind-ctc').value.trim();
  const dom = document.getElementById('ind-dom').value;

  appState.challenges.unshift({
    id: `ch-${Date.now()}`,
    company,
    role,
    ctc,
    dom,
    shortlisted: 184,
    claimed: false
  });
  e.target.reset();
  saveState();
  renderChallenges();
  renderAnomalyTicker();
  updateGlobalTelemetry();
  showToast(`Published ${company} R&D sprint! Synced to Tab 1 KPIs & Autonomous Feed.`, 'success');
}

function renderChallenges() {
  const list = document.getElementById('industry-challenges-list');
  list.innerHTML = appState.challenges.map(ch => `
    <div class="p-4 rounded-xl bg-obsidian-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="font-bold text-sm text-white">${ch.company}</span>
          <span class="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">${ch.ctc}</span>
        </div>
        <p class="text-xs text-slate-300 mt-0.5">${ch.role}</p>
        <p class="text-[10px] font-mono text-cyan-300 mt-1">${ch.dom} • ${ch.shortlisted} students matched</p>
      </div>
      <button onclick="claimVerifiableCredential('${ch.id}')" class="px-3.5 py-2 rounded-xl ${ch.claimed ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300' : 'bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white shadow'} text-xs font-semibold transition">
        ${ch.claimed ? 'View Verified Certificate' : 'Submit & Mint Certificate'}
      </button>
    </div>
  `).join('');
}

function claimVerifiableCredential(id) {
  const ch = appState.challenges.find(c => c.id === id);
  if (!ch) return;
  if (!ch.claimed) {
    ch.claimed = true;
    appState.claimedCerts += 1;
    appState.ecoCredits += 60;
    saveState();
    renderChallenges();
    updateGlobalTelemetry();
  }

  const hash = `NX-CERT-${Math.random().toString(16).substring(2, 6).toUpperCase()}-${Math.random().toString(16).substring(2, 6).toUpperCase()}-2026`;
  document.getElementById('cert-student-name').textContent = appState.student.name;
  document.getElementById('cert-challenge-title').textContent = ch.role;
  document.getElementById('cert-company').textContent = ch.company;
  document.getElementById('cert-ctc').textContent = ch.ctc;
  document.getElementById('cert-hash').textContent = hash;
  document.getElementById('cert-date').textContent = new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });

  document.getElementById('cert-modal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
  showToast(`Cryptographic Credential minted for ${ch.company}!`, 'success');
}

function closeCertModal() {
  document.getElementById('cert-modal').classList.add('hidden');
}

function copyCertHash() {
  const hash = document.getElementById('cert-hash').textContent;
  const ta = document.createElement('textarea');
  ta.value = hash;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  showToast(`Copied hash ID: ${hash}`, 'success');
}

function renderAlumniGrid() {
  const filter = document.getElementById('alumni-company-filter').value;
  const list = filter === 'ALL' ? appState.alumni : appState.alumni.filter(a => a.company === filter);
  const grid = document.getElementById('alumni-cards-grid');

  grid.innerHTML = list.map(a => `
    <div class="p-4 rounded-2xl bg-obsidian-900 border border-slate-800 hover:border-cyan-500/50 transition flex flex-col justify-between space-y-3">
      <div>
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">${a.company}</span>
          <span class="text-[11px] font-mono font-bold text-emerald-400">${a.overlap}% Overlap</span>
        </div>
        <h4 class="font-display font-bold text-sm text-white mt-2">${a.name} <span class="text-xs font-normal text-slate-400">(${a.batch})</span></h4>
        <p class="text-xs text-slate-300">${a.role}</p>
        <p class="text-[11px] font-mono text-slate-400 mt-1">Shared: ${a.skills}</p>
      </div>
      <button onclick="selectAlumniForPitch('${a.id}')" class="w-full py-2 px-3 rounded-xl bg-indigo-600/25 hover:bg-indigo-600 border border-indigo-500/40 text-indigo-200 hover:text-white text-xs font-semibold transition">
        Generate Referral Pitch
      </button>
    </div>
  `).join('');
}

function selectAlumniForPitch(id) {
  const a = appState.alumni.find(x => x.id === id);
  if (!a) return;
  const s = appState.student;
  const pitch = `Hi ${a.name.split(' ')[0]}, I'm ${s.name.split(' ')[0]} (CS '26, CGPA ${s.cgpa.toFixed(1)}) from your alma mater. Admire your work as ${a.role} at ${a.company}! Given our shared focus on ${a.skills} (my GenAI readiness is ${s.genai}% & DSA ${s.dsa}%), I'd love a brief 5-min chat or referral for open SDE/AI roles. Happy to share my verified NexusAI skill certificate!`;
  document.getElementById('referral-pitch-output').value = pitch;
  showToast(`Generated personalized referral pitch for ${a.name} (${a.company})!`, 'success');
}

function copyReferralPitch() {
  const ta = document.getElementById('referral-pitch-output');
  ta.select();
  document.execCommand('copy');
  showToast('Referral pitch copied to clipboard!', 'success');
}

function sendAlumniReferralRequest() {
  showToast('Verified Referral Request + NexusAI Skill Passport dispatched!', 'success');
}

function renderHackathons() {
  const list = document.getElementById('hackathons-list');
  list.innerHTML = appState.hackathons.map(h => `
    <div class="p-3.5 rounded-xl bg-obsidian-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h4 class="font-bold text-xs text-white">${h.title}</h4>
        <p class="text-[11px] text-slate-400 mt-0.5">${h.org} • <strong class="text-slate-200">${h.date}</strong> • <span class="text-emerald-400">${h.prize}</span></p>
      </div>
      <button onclick="toggleEventRegistration('${h.id}')" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${h.registered ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow'}">
        ${h.registered ? 'Registered (Duty Pass)' : '1-Click Register'}
      </button>
    </div>
  `).join('');
}

function toggleEventRegistration(id) {
  const ev = appState.hackathons.find(x => x.id === id);
  if (!ev) return;
  ev.registered = !ev.registered;
  saveState();
  renderHackathons();
  showToast(ev.registered ? `Registered for ${ev.title}! Duty-leave pass issued.` : `Cancelled registration for ${ev.title}.`, ev.registered ? 'success' : 'info');
}

function findIdealTeammates() {
  const myRole = document.getElementById('matchmaker-role').value;
  const matches = appState.buildersPool.filter(b => b.role !== myRole);
  document.getElementById('teammates-results').innerHTML = matches.map(m => `
    <div class="p-3 rounded-xl bg-obsidian-900 border border-slate-800 flex items-center justify-between gap-2">
      <div>
        <div class="flex items-center gap-2">
          <span class="font-bold text-xs text-white">${m.name}</span>
          <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">${m.role}</span>
        </div>
        <p class="text-[11px] text-slate-400 mt-0.5">${m.skills}</p>
      </div>
      <div class="text-right shrink-0">
        <div class="text-[10px] font-mono font-bold text-emerald-400 mb-1">${m.synergy}% Match</div>
        <button onclick="inviteBuilder('${m.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${m.invited ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40' : 'bg-cyan-600 hover:bg-cyan-500 text-white'}">
          ${m.invited ? 'Invited' : 'Invite'}
        </button>
      </div>
    </div>
  `).join('');
}

function inviteBuilder(id) {
  const b = appState.buildersPool.find(x => x.id === id);
  if (!b) return;
  b.invited = true;
  saveState();
  findIdealTeammates();
  showToast(`Hackathon squad invite sent to ${b.name} (${b.role})!`, 'success');
}
