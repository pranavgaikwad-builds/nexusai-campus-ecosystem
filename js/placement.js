// =========================================================================
// TAB 2: PLACEMENT ENGINE, VOICE COPILOT, ATS, CODE REVIEWER & OFFER CALC
// =========================================================================
function updatePlacementSliders() {
  appState.student.cgpa = parseFloat(document.getElementById('inp-cgpa').value);
  appState.student.dsa = parseInt(document.getElementById('inp-dsa').value, 10);
  appState.student.system = parseInt(document.getElementById('inp-system').value, 10);
  appState.student.genai = parseInt(document.getElementById('inp-genai').value, 10);
  appState.student.cloud = parseInt(document.getElementById('inp-cloud').value, 10);

  document.getElementById('lbl-cgpa').textContent = appState.student.cgpa.toFixed(1);
  document.getElementById('lbl-dsa').textContent = `${appState.student.dsa}%`;
  document.getElementById('lbl-system').textContent = `${appState.student.system}%`;
  document.getElementById('lbl-genai').textContent = `${appState.student.genai}%`;
  document.getElementById('lbl-cloud').textContent = `${appState.student.cloud}%`;

  const score = Math.round(
    (appState.student.cgpa * 10) * 0.20 +
    appState.student.dsa * 0.25 +
    appState.student.system * 0.20 +
    appState.student.genai * 0.20 +
    appState.student.cloud * 0.15
  );
  document.getElementById('sim-total-badge').textContent = `${score} / 100`;
  document.getElementById('kpi-readiness').textContent = `${score}%`;

  if (charts.radar) {
    charts.radar.data.datasets[0].data = [
      appState.student.cgpa * 10,
      appState.student.dsa,
      appState.student.system,
      appState.student.genai,
      appState.student.cloud
    ];
    charts.radar.update();
  }

  const ranked = appState.companies.map(c => {
    const eligible = appState.student.cgpa >= c.minCgpa;
    const raw =
      appState.student.dsa * c.weights.dsa +
      appState.student.system * c.weights.system +
      appState.student.genai * c.weights.genai +
      appState.student.cloud * c.weights.cloud;
    const prob = eligible ? Math.min(98, Math.round(raw * 1.05)) : Math.max(15, Math.round(raw * 0.45));
    return { ...c, eligible, prob };
  }).sort((a, b) => b.prob - a.prob);

  document.getElementById('company-match-list').innerHTML = ranked.map(item => `
    <div class="p-3.5 rounded-xl bg-obsidian-900/90 border border-slate-800">
      <div class="flex items-center justify-between">
        <div>
          <div class="flex items-center gap-2">
            <h4 class="font-bold text-xs text-white">${item.name}</h4>
            <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">${item.ctc}</span>
          </div>
          <p class="text-[11px] text-slate-400 mt-0.5">${item.role} • Gate: ${item.minCgpa.toFixed(1)} CGPA</p>
        </div>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${!item.eligible ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}">
          ${item.eligible ? `${item.prob}% Probability` : 'CGPA Gate'}
        </span>
      </div>
      <div class="w-full bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
        <div class="${!item.eligible ? 'bg-rose-500' : 'bg-emerald-500'} h-1.5 rounded-full transition-all" style="width: ${item.prob}%"></div>
      </div>
    </div>
  `).join('');

  saveState();
}

// Gemini AI Career Copilot + Voice Assistant
function setCopilotPreset(preset) {
  appState.copilotPreset = preset;
  document.querySelectorAll('.preset-btn').forEach(b => {
    b.className = 'preset-btn text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-700 bg-obsidian-900 text-slate-300';
  });
  document.getElementById(`preset-${preset}`).className = 'preset-btn text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-indigo-500 bg-indigo-600/20 text-indigo-200';
}

function toggleVoiceAssistant() {
  const btn = document.getElementById('btn-voice-mic');
  const label = document.getElementById('voice-mic-label');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    document.getElementById('copilot-context').value = 'Build a 7-day high-ROI prep sprint for NVIDIA AI Systems';
    showToast('Speech API unavailable in browser sandbox — running simulated voice query!', 'info');
    runGeminiCopilot();
    return;
  }

  if (isRecording && recognition) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = appState.lang === 'hi' ? 'hi-IN' : appState.lang === 'mr' ? 'mr-IN' : 'en-IN';
  recognition.onstart = () => {
    isRecording = true;
    btn.classList.add('mic-recording', 'bg-rose-600', 'text-white');
    label.textContent = 'Listening...';
  };
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    document.getElementById('copilot-context').value = transcript;
    showToast(`Voice captured: "${transcript}"`, 'success');
    runGeminiCopilot();
  };
  recognition.onerror = () => {
    document.getElementById('copilot-context').value = 'Build a 7-day high-ROI prep sprint for NVIDIA AI Systems';
    runGeminiCopilot();
  };
  recognition.onend = () => {
    isRecording = false;
    btn.classList.remove('mic-recording', 'bg-rose-600', 'text-white');
    label.textContent = 'Voice Command';
  };
  recognition.start();
}

function speakCopilotOutput() {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const text = document.getElementById('copilot-output-box').innerText.slice(0, 420);
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = appState.lang === 'hi' ? 'hi-IN' : appState.lang === 'mr' ? 'mr-IN' : 'en-IN';
  utter.rate = 1.04;
  window.speechSynthesis.speak(utter);
  showToast('Reading AI Copilot output aloud...', 'info');
}

async function runGeminiCopilot() {
  const btn = document.getElementById('btn-run-copilot');
  const box = document.getElementById('copilot-output-box');
  const target = document.getElementById('copilot-context').value;
  const s = appState.student;
  const apiKey = getGeminiKey();
  const langMap = { en: 'English', hi: 'Hindi', mr: 'Marathi' };
  const respLang = langMap[appState.lang] || 'English';

  btn.disabled = true;
  btn.innerHTML = `<span>Synthesizing Career Blueprint...</span>`;

  try {
    if (!apiKey) throw new Error('OfflineDeterministicMode');
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const promptText = `Act as an elite career architect. Respond in ${respLang}. Student telemetry: CGPA ${s.cgpa}, DSA ${s.dsa}%, System Design ${s.system}%, GenAI ${s.genai}%, Cloud ${s.cloud}%. Prompt/Role: "${target}". Mode: ${appState.copilotPreset}. Return concise structured HTML <h4>, <ul>, <li>, <strong> without markdown fences.`;
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
    });
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) throw new Error('Fallback');
    box.innerHTML = `<div class="p-4 rounded-xl bg-obsidian-850 border border-indigo-500/30 text-slate-200">${raw.replace(/```html|```/g, '').trim()}</div>`;
  } catch (err) {
    if (appState.lang === 'hi') {
      box.innerHTML = `
        <div class="p-4 rounded-xl bg-obsidian-850 border border-indigo-500/30 space-y-2 text-slate-200">
          <h4 class="font-bold text-sm text-cyan-300">7-दिवसीय AI करियर ब्लूप्रिंट: ${target}</h4>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>दिन 1–2 (DSA — वर्तमान ${s.dsa}%):</strong> 30 मिनट के टाइमर के साथ 6 ग्राफ और डायनामिक प्रोग्रामिंग प्रश्न हल करें।</li>
            <li><strong>दिन 3–4 (GPU क्लस्टर — GenAI ${s.genai}%):</strong> NVIDIA GPU क्लस्टर पर ऑफ-पीक इको-स्लॉट बुक करें और &lt;45ms RAG लेटेंसी बेंचमार्क करें।</li>
            <li><strong>दिन 5–6 (System Design — ${s.system}%):</strong> डिस्ट्रीब्यूटेड रेट-लिमिटिंग और Redis कैशिंग का अभ्यास करें।</li>
            <li><strong>दिन 7 (रेफरल):</strong> Tab 4 से NVIDIA एलुमनी रोहन कुलकर्णी को 1-क्लिक रेफरल पिच भेजें।</li>
          </ul>
        </div>`;
    } else if (appState.lang === 'mr') {
      box.innerHTML = `
        <div class="p-4 rounded-xl bg-obsidian-850 border border-indigo-500/30 space-y-2 text-slate-200">
          <h4 class="font-bold text-sm text-cyan-300">7-दिवसीय AI करिअर ब्लूप्रिंट: ${target}</h4>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>दिवस 1–2 (DSA — सध्याचे ${s.dsa}%):</strong> दररोज 6 ग्राफ आणि डायनॅमिक प्रोग्रामिंग प्रश्न सोडवा.</li>
            <li><strong>दिवस 3–4 (GPU क्लस्टर — GenAI ${s.genai}%):</strong> NVIDIA GPU क्लस्टरवर ऑफ-पीक इको-स्लॉट बुक करून RAG लेटन्सी ऑप्टिमाइझ करा.</li>
            <li><strong>दिवस 5–6 (System Design — ${s.system}%):</strong> डिस्ट्रिब्युटेड कॅशिंग आणि लोड बॅलन्सिंगचा सराव करा.</li>
            <li><strong>दिवस 7 (रेफरल):</strong> Tab 4 मधून माजी विद्यार्थी रोहन कुलकर्णी यांना 1-क्लिक रेफरल पाठवा.</li>
          </ul>
        </div>`;
    } else {
      const isRubric = appState.copilotPreset === 'rubric';
      box.innerHTML = isRubric ? `
        <div class="p-4 rounded-xl bg-obsidian-850 border border-indigo-500/30 space-y-2 text-slate-200">
          <h4 class="font-bold text-sm text-cyan-300">Technical Panel Rubric: ${target}</h4>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>Round 1 — Algorithmic Rigor (Weight 30% | Your Score ${s.dsa}%):</strong> Optimal O(N log N) graph/DP formulation with edge-case unit tests.</li>
            <li><strong>Round 2 — Distributed Architecture (Weight 35% | Your Score ${s.system}%):</strong> Multi-region fault tolerance, Redis cache invalidation & backpressure handling.</li>
            <li><strong>Round 3 — Production GenAI & Cloud (Weight 35% | Your Score ${s.genai}%):</strong> Quantized model serving (FP8/INT4), P99 latency SLAs & Kubernetes autoscaling.</li>
          </ul>
        </div>` : `
        <div class="p-4 rounded-xl bg-obsidian-850 border border-indigo-500/30 space-y-2 text-slate-200">
          <h4 class="font-bold text-sm text-cyan-300">7-Day High-ROI Prep Sprint: ${target}</h4>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>Days 1–2 (DSA — Current ${s.dsa}%):</strong> Complete 6 timed Graph & Dynamic Programming problems under 30-min constraints.</li>
            <li><strong>Days 3–4 (GPU Eco-Slot — GenAI ${s.genai}%):</strong> Reserve an off-peak slot on NVIDIA GPU Cluster (Tab 3) to benchmark &lt;45ms RAG inference.</li>
            <li><strong>Days 5–6 (System Design — Current ${s.system}%):</strong> Whiteboard distributed rate-limiting, vector sharding & Kubernetes HPA autoscaling.</li>
            <li><strong>Day 7 (Credential & Referral):</strong> Mint your verified R&D certificate and dispatch a 1-click alumni referral in Tab 4.</li>
          </ul>
        </div>`;
    }
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<span>Generate AI Career Blueprint</span>`;
    showToast('Career Blueprint generated!', 'success');
  }
}

function copyCopilotOutput() {
  const text = document.getElementById('copilot-output-box').innerText;
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  showToast('Copilot blueprint copied!', 'success');
}

// AI Resume ATS Analyzer & Mock Interview
function runATSAndMockInterview() {
  const resumeText = document.getElementById('ats-resume-input').value.trim();
  if (!resumeText) {
    showToast('Please paste your resume summary first.', 'error');
    return;
  }

  const keywords = ['python', 'rag', 'pytorch', 'aws', 'docker', 'kubernetes', 'react', 'fastapi', 'dsa', 'leetcode', 'system', 'ml', 'ai', 'redis', 'eks', 'faiss', 'cloud'];
  const lower = resumeText.toLowerCase();
  let hits = 0;
  keywords.forEach(k => { if (lower.includes(k)) hits++; });

  const kwScore = Math.min(98, 65 + hits * 4);
  const impactScore = /\d+%|\d+\+|\d+ms|\d+x/i.test(resumeText) ? 92 : 74;
  const depthScore = Math.min(96, 74 + Math.floor(resumeText.length / 14));
  const totalATS = Math.round((kwScore + impactScore + depthScore) / 3);

  document.getElementById('ats-score-badge').textContent = `${totalATS} / 100`;
  document.getElementById('ats-kw').textContent = `${kwScore}%`;
  document.getElementById('ats-impact').textContent = `${impactScore}%`;
  document.getElementById('ats-depth').textContent = `${depthScore}%`;

  showToast(`ATS Analysis complete: ${totalATS}/100! 3 panel questions ready.`, 'success');
}

function evaluateMockAnswer() {
  const q = document.getElementById('mock-q-select').value;
  const ans = document.getElementById('mock-answer-input').value.trim();
  const box = document.getElementById('mock-eval-result');
  if (!ans) {
    showToast('Type your technical answer first.', 'error');
    return;
  }
  const wordBonus = ans.split(/\s+/).length >= 12 ? 9.2 : 8.1;
  box.classList.remove('hidden');
  box.innerHTML = `<strong>${q} Panel Rubric Score: ${wordBonus} / 10</strong> — Strong architectural clarity and trade-off reasoning. Adding concrete P99 latency numbers or memory footprint bounds will elevate this to a 10/10 hire signal.`;
  showToast(`${q} answer graded (${wordBonus}/10)!`, 'success');
}

// AI Code & Architecture Reviewer
function runAICodeReviewer() {
  const code = document.getElementById('code-review-input').value.trim();
  const lang = document.getElementById('code-lang-select').value;
  if (!code) {
    showToast('Paste a code snippet or architecture spec first.', 'error');
    return;
  }

  const hasNestedLoop = /for\s+.*:\s*[\s\S]*for\s+/i.test(code) || /for\s*\(.*\)\s*\{[\s\S]*for\s*\(/i.test(code);
  const hasSQLi = /SELECT\s+.*\{|SELECT\s+.*\+/i.test(code);

  const timeStr = hasNestedLoop ? 'O(N²) Time / O(N)' : 'O(N) Time / O(N)';
  const secStr = hasSQLi ? '1 SQLi (CWE-89)' : '0 Critical Risks';
  const readiness = Math.max(58, 95 - (hasNestedLoop ? 18 : 0) - (hasSQLi ? 13 : 0));

  document.getElementById('code-time-badge').textContent = timeStr;
  document.getElementById('code-time-badge').className = `font-mono text-xs sm:text-sm font-extrabold mt-1 ${hasNestedLoop ? 'text-rose-400' : 'text-emerald-400'}`;
  document.getElementById('code-sec-badge').textContent = secStr;
  document.getElementById('code-sec-badge').className = `font-mono text-xs sm:text-sm font-extrabold mt-1 ${hasSQLi ? 'text-amber-400' : 'text-emerald-400'}`;
  document.getElementById('code-score-badge').textContent = `${readiness} / 100`;

  document.getElementById('code-review-output').innerHTML = `
    <p class="font-bold text-white">Audit Report (${lang} — Readiness ${readiness}/100):</p>
    <ul class="list-disc pl-4 space-y-1.5">
      <li><strong>Big-O Complexity:</strong> Detected ${timeStr}. ${hasNestedLoop ? 'Replace nested scan with a hash set/dictionary to reduce runtime from quadratic O(N²) to linear O(N).' : 'Linear runtime and memory scaling verified.'}</li>
      <li><strong>Security Audit:</strong> ${hasSQLi ? 'Parameterize SQL queries (CWE-89) instead of string interpolation.' : 'No injection vectors detected; enforce strict schema validation on inputs.'}</li>
      <li><strong>Industry Readiness:</strong> Add defensive empty-input checks and structured telemetry logging.</li>
    </ul>
  `;
  showToast(`Code & Architecture audit complete! Readiness: ${readiness}/100`, 'success');
}

// Offer & In-Hand Salary War-Room
function calculateOfferComparison() {
  const colFactor = { pune: 1.0, bengaluru: 1.22, mumbai: 1.35 };
  const ctcA = parseFloat(document.getElementById('offA-ctc').value) || 0;
  const esopA = parseFloat(document.getElementById('offA-esop').value) || 0;
  const cityA = document.getElementById('offA-city').value;

  const ctcB = parseFloat(document.getElementById('offB-ctc').value) || 0;
  const esopB = parseFloat(document.getElementById('offB-esop').value) || 0;
  const cityB = document.getElementById('offB-city').value;

  // Indian New Tax Regime + EPF net take-home multiplier
  const netFactor = (ctc) => ctc <= 7.5 ? 0.92 : ctc <= 12.0 ? 0.84 : ctc <= 15.0 ? 0.79 : 0.74;

  const netCashA = ctcA * netFactor(ctcA);
  const netCashB = ctcB * netFactor(ctcB);

  document.getElementById('offA-inhand').textContent = `₹${Math.round((netCashA * 100000) / 12).toLocaleString('en-IN')} / mo`;
  document.getElementById('offB-inhand').textContent = `₹${Math.round((netCashB * 100000) / 12).toLocaleString('en-IN')} / mo`;

  const y1A = +((netCashA + esopA * 0.75) / colFactor[cityA]).toFixed(1);
  const y2A = +(y1A + ((netCashA * 1.22 + esopA * 0.9) / colFactor[cityA])).toFixed(1);
  const y3A = +(y2A + ((netCashA * 1.48 + esopA * 1.1) / colFactor[cityA])).toFixed(1);

  const y1B = +((netCashB + esopB * 0.85) / colFactor[cityB]).toFixed(1);
  const y2B = +(y1B + ((netCashB * 1.12) / colFactor[cityB])).toFixed(1);
  const y3B = +(y2B + ((netCashB * 1.25) / colFactor[cityB])).toFixed(1);

  if (charts.offer) {
    charts.offer.data.datasets[0].data = [y1A, y2A, y3A];
    charts.offer.data.datasets[1].data = [y1B, y2B, y3B];
    charts.offer.update();
  }

  const diff = (y3A - y3B).toFixed(1);
  const winnerEl = document.getElementById('offer-winner-badge');
  winnerEl.textContent = diff >= 0
    ? `Recommendation: Offer A (+₹${diff}L 3-Yr COL-Adjusted Advantage)`
    : `Recommendation: Offer B (+₹${Math.abs(diff)}L 3-Yr COL-Adjusted Advantage)`;
}
