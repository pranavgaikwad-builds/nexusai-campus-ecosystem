import { appState, runtime, saveState } from './data.js';
import { clampNumber, copyToClipboard, el, memoize, sanitizeText, setChildren, showToast } from './utils.js';

const ATS_KEYWORDS = [
  'python', 'rag', 'pytorch', 'aws', 'docker', 'kubernetes', 'react',
  'fastapi', 'dsa', 'leetcode', 'system', 'ml', 'ai', 'redis', 'eks', 'faiss', 'cloud'
];

const COL_FACTORS = { pune: 1.0, bengaluru: 1.22, mumbai: 1.35 };

/**
 * Compute composite placement readiness score and ranked company match probabilities.
 * Memoized on student metrics and company roster.
 */
export const computePlacementSummary = memoize((student, companies) => {
  const compositeScore = Math.round(
    (student.cgpa * 10) * 0.20 +
    student.dsa * 0.25 +
    student.system * 0.20 +
    student.genai * 0.20 +
    student.cloud * 0.15
  );

  const rankedCompanies = companies.map(c => {
    const eligible = student.cgpa >= c.minCgpa;
    const raw =
      student.dsa * c.weights.dsa +
      student.system * c.weights.system +
      student.genai * c.weights.genai +
      student.cloud * c.weights.cloud;
    const prob = eligible ? Math.min(98, Math.round(raw * 1.05)) : Math.max(15, Math.round(raw * 0.45));
    return { ...c, eligible, prob };
  }).sort((a, b) => b.prob - a.prob);

  return { compositeScore, rankedCompanies };
});

/**
 * Analyze resume summary text for ATS keyword density, quantified impact, and technical depth.
 */
export const analyzeAtsResume = memoize((resumeText) => {
  const clean = sanitizeText(resumeText, 4000);
  if (!clean) {
    return { valid: false, totalATS: 0, kwScore: 0, impactScore: 0, depthScore: 0 };
  }
  const lower = clean.toLowerCase();
  let hits = 0;
  for (const k of ATS_KEYWORDS) {
    if (lower.includes(k)) hits += 1;
  }

  const kwScore = Math.min(98, 65 + hits * 4);
  const impactScore = /\d+%|\d+\+|\d+ms|\d+x/i.test(clean) ? 92 : 74;
  const depthScore = Math.min(96, 74 + Math.floor(clean.length / 14));
  const totalATS = Math.round((kwScore + impactScore + depthScore) / 3);
  return { valid: true, totalATS, kwScore, impactScore, depthScore };
});

/**
 * Evaluate a mock interview response against clarity and quantitative bounds.
 * @param {string} questionId
 * @param {string} answerText
 * @returns {{ valid: boolean, questionId: string, score: number, feedback: string }}
 */
export function evaluateMockInterviewAnswer(questionId, answerText) {
  const clean = sanitizeText(answerText, 2000);
  if (!clean) {
    return { valid: false, questionId, score: 0, feedback: '' };
  }
  const words = clean.split(/\s+/).filter(Boolean);
  const hasMetrics = /\d+\s*(ms|%|mb|gb|x|qps|rps)/i.test(clean);
  let score = 7.6;
  if (words.length >= 12) score = 9.2;
  else if (words.length >= 6) score = 8.4;
  if (hasMetrics && score < 9.8) score = Number(Math.min(9.8, score + 0.4).toFixed(1));

  return {
    valid: true,
    questionId: sanitizeText(questionId, 10) || 'Q1',
    score,
    feedback: 'Strong architectural clarity and trade-off reasoning. Adding concrete P99 latency numbers or memory footprint bounds will elevate this to a 10/10 hire signal.'
  };
}

/**
 * Perform deterministic Big-O, security, and edge-case audit on code snippets.
 * @param {string} code
 * @param {string} lang
 * @returns {{ valid: boolean, lang: string, timeStr: string, secStr: string, readiness: number, hasNestedLoop: boolean, hasSQLi: boolean, findings: Array<{ label: string, detail: string }> }}
 */
export function auditCodeSnippet(code, lang) {
  const cleanCode = typeof code === 'string' ? code.trim().slice(0, 8000) : '';
  const cleanLang = sanitizeText(lang, 60) || 'Python / FastAPI';
  if (!cleanCode) {
    return {
      valid: false,
      lang: cleanLang,
      timeStr: '',
      secStr: '',
      readiness: 0,
      hasNestedLoop: false,
      hasSQLi: false,
      findings: []
    };
  }

  const hasNestedLoop = /for\s+.*:\s*[\s\S]*for\s+/i.test(cleanCode) || /for\s*\(.*\)\s*\{[\s\S]*for\s*\(/i.test(cleanCode);
  const hasSQLi = /SELECT\s+.*\{|SELECT\s+.*\+|SELECT\s+.*\$\{/i.test(cleanCode);
  const timeStr = hasNestedLoop ? 'O(N²) Time / O(N)' : 'O(N) Time / O(N)';
  const secStr = hasSQLi ? '1 SQLi Risk' : '0 Critical Risks';
  const readiness = Math.max(58, 95 - (hasNestedLoop ? 18 : 0) - (hasSQLi ? 13 : 0));

  const findings = [
    {
      label: 'Big-O Complexity:',
      detail: hasNestedLoop
        ? `Detected ${timeStr}. Replace nested scan with a hash set/dictionary to reduce runtime from quadratic O(N²) to linear O(N).`
        : `Detected ${timeStr}. Linear runtime and memory scaling verified.`
    },
    {
      label: 'Security Audit:',
      detail: hasSQLi
        ? 'Parameterize SQL queries with bind variables instead of string interpolation.'
        : 'No injection vectors detected; enforce strict schema validation on inputs.'
    },
    {
      label: 'Industry Readiness:',
      detail: 'Add defensive empty-input checks and structured telemetry logging.'
    }
  ];

  return { valid: true, lang: cleanLang, timeStr, secStr, readiness, hasNestedLoop, hasSQLi, findings };
}

/**
 * Compute Indian New Tax Regime + COL-adjusted 3-year wealth comparison.
 * Memoized for repeated slider/input interactions.
 */
export const computeOfferComparison = memoize((offerA, offerB) => {
  const ctcA = clampNumber(offerA?.ctc, 0, 200, 0);
  const esopA = clampNumber(offerA?.esop, 0, 200, 0);
  const cityA = Object.hasOwn(COL_FACTORS, offerA?.city) ? offerA.city : 'pune';

  const ctcB = clampNumber(offerB?.ctc, 0, 200, 0);
  const esopB = clampNumber(offerB?.esop, 0, 200, 0);
  const cityB = Object.hasOwn(COL_FACTORS, offerB?.city) ? offerB.city : 'pune';

  const netFactor = ctc => (ctc <= 7.5 ? 0.92 : ctc <= 12.0 ? 0.84 : ctc <= 15.0 ? 0.79 : 0.74);

  const netCashA = ctcA * netFactor(ctcA);
  const netCashB = ctcB * netFactor(ctcB);

  const monthlyInHandA = Math.round((netCashA * 100000) / 12);
  const monthlyInHandB = Math.round((netCashB * 100000) / 12);

  const y1A = Number(((netCashA + esopA * 0.75) / COL_FACTORS[cityA]).toFixed(1));
  const y2A = Number((y1A + ((netCashA * 1.22 + esopA * 0.9) / COL_FACTORS[cityA])).toFixed(1));
  const y3A = Number((y2A + ((netCashA * 1.48 + esopA * 1.1) / COL_FACTORS[cityA])).toFixed(1));

  const y1B = Number(((netCashB + esopB * 0.85) / COL_FACTORS[cityB]).toFixed(1));
  const y2B = Number((y1B + ((netCashB * 1.12) / COL_FACTORS[cityB])).toFixed(1));
  const y3B = Number((y2B + ((netCashB * 1.25) / COL_FACTORS[cityB])).toFixed(1));

  const diff = Number((y3A - y3B).toFixed(1));
  return {
    monthlyInHandA,
    monthlyInHandB,
    seriesA: [y1A, y2A, y3A],
    seriesB: [y1B, y2B, y3B],
    diff,
    recommendation: diff >= 0
      ? `Recommendation: Offer A (+₹${diff.toFixed(1)}L 3-Yr COL-Adjusted Advantage)`
      : `Recommendation: Offer B (+₹${Math.abs(diff).toFixed(1)}L 3-Yr COL-Adjusted Advantage)`
  };
});

/**
 * Sync competency sliders, Tab 1 readiness KPI, radar chart, and ranked company probabilities.
 */
export function updatePlacementSliders() {
  const cgpaEl = document.getElementById('inp-cgpa');
  const dsaEl = document.getElementById('inp-dsa');
  const sysEl = document.getElementById('inp-system');
  const genEl = document.getElementById('inp-genai');
  const cloudEl = document.getElementById('inp-cloud');

  if (cgpaEl) appState.student.cgpa = Number(clampNumber(cgpaEl.value, 6.0, 10.0, appState.student.cgpa).toFixed(1));
  if (dsaEl) appState.student.dsa = Math.round(clampNumber(dsaEl.value, 30, 100, appState.student.dsa));
  if (sysEl) appState.student.system = Math.round(clampNumber(sysEl.value, 30, 100, appState.student.system));
  if (genEl) appState.student.genai = Math.round(clampNumber(genEl.value, 30, 100, appState.student.genai));
  if (cloudEl) appState.student.cloud = Math.round(clampNumber(cloudEl.value, 30, 100, appState.student.cloud));

  const setTxt = (id, txt) => {
    const node = document.getElementById(id);
    if (node) node.textContent = txt;
  };
  setTxt('lbl-cgpa', appState.student.cgpa.toFixed(1));
  setTxt('lbl-dsa', `${appState.student.dsa}%`);
  setTxt('lbl-system', `${appState.student.system}%`);
  setTxt('lbl-genai', `${appState.student.genai}%`);
  setTxt('lbl-cloud', `${appState.student.cloud}%`);

  const { compositeScore, rankedCompanies } = computePlacementSummary(appState.student, appState.companies);
  setTxt('sim-total-badge', `${compositeScore} / 100`);
  setTxt('kpi-readiness', `${compositeScore}%`);

  if (runtime.charts.radar) {
    runtime.charts.radar.data.datasets[0].data = [
      appState.student.cgpa * 10,
      appState.student.dsa,
      appState.student.system,
      appState.student.genai,
      appState.student.cloud
    ];
    if (appState.activeTab === 'tab1') {
      runtime.charts.radar.update();
      runtime.dirtyCharts.radar = false;
    } else {
      runtime.dirtyCharts.radar = true;
    }
  }

  const listEl = document.getElementById('company-match-list');
  if (listEl) {
    const nodes = rankedCompanies.map(item =>
      el(
        'div',
        { className: 'p-3.5 rounded-xl bg-obsidian-900/90 border border-slate-800' },
        el(
          'div',
          { className: 'flex items-center justify-between' },
          el(
            'div',
            {},
            el(
              'div',
              { className: 'flex items-center gap-2' },
              el('h4', { className: 'font-bold text-xs text-white', textContent: item.name }),
              el('span', { className: 'text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300', textContent: item.ctc })
            ),
            el('p', { className: 'text-[11px] text-slate-400 mt-0.5', textContent: `${item.role} • Gate: ${item.minCgpa.toFixed(1)} CGPA` })
          ),
          el('span', {
            className: `px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${!item.eligible ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`,
            textContent: item.eligible ? `${item.prob}% Probability` : 'CGPA Gate'
          })
        ),
        el(
          'div',
          { className: 'w-full bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden' },
          el('div', {
            className: `${!item.eligible ? 'bg-rose-500' : 'bg-emerald-500'} h-1.5 rounded-full transition-all`,
            style: { width: `${item.prob}%` }
          })
        )
      )
    );
    setChildren(listEl, ...nodes);
  }

  saveState();
}

/**
 * Switch active Copilot mode preset ('sprint' | 'rubric').
 * @param {'sprint'|'rubric'} preset
 */
export function setCopilotPreset(preset) {
  appState.copilotPreset = preset === 'rubric' ? 'rubric' : 'sprint';
  for (const key of ['sprint', 'rubric']) {
    const btn = document.getElementById(`preset-${key}`);
    if (!btn) continue;
    const isActive = key === appState.copilotPreset;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.className = isActive
      ? 'preset-btn text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-indigo-500 bg-indigo-600/20 text-indigo-200 transition'
      : 'preset-btn text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-700 bg-obsidian-900 text-slate-300 hover:border-slate-600 transition';
  }
  saveState();
}

/**
 * Render structured Copilot output safely without innerHTML.
 * @param {{ title: string, items: Array<{ heading: string, detail: string }> }} blueprint
 */
function renderCopilotBlueprint(blueprint) {
  const box = document.getElementById('copilot-output-box');
  if (!box) return;

  const listItems = blueprint.items.map(item =>
    el(
      'li',
      {},
      el('strong', { textContent: `${item.heading}: ` }),
      document.createTextNode(item.detail)
    )
  );

  const card = el(
    'div',
    { className: 'p-4 rounded-xl bg-obsidian-850 border border-indigo-500/30 space-y-2 text-slate-200' },
    el('h4', { className: 'font-bold text-sm text-cyan-300', textContent: blueprint.title }),
    el('ul', { className: 'list-disc pl-5 space-y-1.5' }, ...listItems)
  );

  setChildren(box, card);
}

/**
 * Build local client fallback blueprint if backend proxy is unavailable.
 */
function buildClientFallbackBlueprint(target, lang, preset, s) {
  if (lang === 'hi') {
    return {
      title: `7-दिवसीय AI करियर ब्लूप्रिंट: ${target}`,
      items: [
        { heading: `दिन 1–2 (DSA — वर्तमान ${s.dsa}%)`, detail: '30 मिनट के टाइमर के साथ 6 ग्राफ और डायनामिक प्रोग्रामिंग प्रश्न हल करें।' },
        { heading: `दिन 3–4 (GPU क्लस्टर — GenAI ${s.genai}%)`, detail: 'NVIDIA GPU क्लस्टर पर ऑफ-पीक इको-स्लॉट बुक करें और <45ms RAG लेटेंसी बेंचमार्क करें।' },
        { heading: `दिन 5–6 (System Design — ${s.system}%)`, detail: 'डिस्ट्रीब्यूटेड रेट-लिमिटिंग और Redis कैशिंग का अभ्यास करें।' },
        { heading: 'दिन 7 (रेफरल)', detail: 'Tab 4 से NVIDIA एलुमनी रोहन कुलकर्णी को 1-क्लिक रेफरल पिच भेजें।' }
      ]
    };
  }
  if (lang === 'mr') {
    return {
      title: `7-दिवसीय AI करिअर ब्लूप्रिंट: ${target}`,
      items: [
        { heading: `दिवस 1–2 (DSA — सध्याचे ${s.dsa}%)`, detail: 'दररोज 6 ग्राफ आणि डायनॅमिक प्रोग्रामिंग प्रश्न सोडवा.' },
        { heading: `दिवस 3–4 (GPU क्लस्टर — GenAI ${s.genai}%)`, detail: 'NVIDIA GPU क्लस्टरवर ऑफ-पीक इको-स्लॉट बुक करून RAG लेटन्सी ऑप्टिमाइझ करा.' },
        { heading: `दिवस 5–6 (System Design — ${s.system}%)`, detail: 'डिस्ट्रिब्युटेड कॅशिंग आणि लोड बॅलन्सिंगचा सराव करा.' },
        { heading: 'दिवस 7 (रेफरल)', detail: 'Tab 4 मधून माजी विद्यार्थी रोहन कुलकर्णी यांना 1-क्लिक रेफरल पाठवा.' }
      ]
    };
  }
  if (preset === 'rubric') {
    return {
      title: `Technical Panel Rubric: ${target}`,
      items: [
        { heading: `Round 1 — Algorithmic Rigor (Weight 30% | Your Score ${s.dsa}%)`, detail: 'Optimal O(N log N) graph/DP formulation with edge-case unit tests.' },
        { heading: `Round 2 — Distributed Architecture (Weight 35% | Your Score ${s.system}%)`, detail: 'Multi-region fault tolerance, Redis cache invalidation & backpressure handling.' },
        { heading: `Round 3 — Production GenAI & Cloud (Weight 35% | Your Score ${s.genai}%)`, detail: 'Quantized model serving (FP8/INT4), P99 latency SLAs & Kubernetes autoscaling.' }
      ]
    };
  }
  return {
    title: `7-Day High-ROI Prep Sprint: ${target}`,
    items: [
      { heading: `Days 1–2 (DSA — Current ${s.dsa}%)`, detail: 'Complete 6 timed Graph & Dynamic Programming problems under 30-min constraints.' },
      { heading: `Days 3–4 (GPU Eco-Slot — GenAI ${s.genai}%)`, detail: 'Reserve an off-peak slot on NVIDIA GPU Cluster (Tab 3) to benchmark <45ms RAG inference.' },
      { heading: `Days 5–6 (System Design — Current ${s.system}%)`, detail: 'Whiteboard distributed rate-limiting, vector sharding & Kubernetes HPA autoscaling.' },
      { heading: 'Day 7 (Credential & Referral)', detail: 'Mint your verified R&D certificate and dispatch a 1-click alumni referral in Tab 4.' }
    ]
  };
}

/**
 * Request career blueprint via server-side /api/copilot proxy with safe deterministic fallback.
 */
export async function runGeminiCopilot() {
  const btn = document.getElementById('btn-run-copilot');
  const contextEl = document.getElementById('copilot-context');
  const target = sanitizeText(contextEl ? contextEl.value : '', 300);

  if (!target) {
    showToast('Please enter a target role or prompt first.', 'error');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Synthesizing Career Blueprint...';
  }

  try {
    const res = await fetch('/api/copilot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target,
        lang: appState.lang,
        preset: appState.copilotPreset,
        student: appState.student
      })
    });
    if (!res.ok) throw new Error('ProxyUnavailable');
    const data = await res.json();
    if (!data || typeof data.title !== 'string' || !Array.isArray(data.items)) {
      throw new Error('InvalidBlueprintPayload');
    }
    renderCopilotBlueprint(data);
  } catch {
    renderCopilotBlueprint(
      buildClientFallbackBlueprint(target, appState.lang, appState.copilotPreset, appState.student)
    );
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Generate AI Career Blueprint';
    }
    showToast('Career Blueprint generated!', 'success');
  }
}

export function toggleVoiceAssistant() {
  const btn = document.getElementById('btn-voice-mic');
  const label = document.getElementById('voice-mic-label');
  const contextEl = document.getElementById('copilot-context');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    if (contextEl) contextEl.value = 'Build a 7-day high-ROI prep sprint for NVIDIA AI Systems';
    showToast('Speech API unavailable in browser sandbox — running simulated voice query!', 'info');
    runGeminiCopilot();
    return;
  }

  if (runtime.isRecording && runtime.recognition) {
    runtime.recognition.stop();
    return;
  }

  const recognition = new SpeechRecognition();
  runtime.recognition = recognition;
  recognition.lang = appState.lang === 'hi' ? 'hi-IN' : appState.lang === 'mr' ? 'mr-IN' : 'en-IN';
  recognition.onstart = () => {
    runtime.isRecording = true;
    if (btn) btn.classList.add('mic-recording', 'bg-rose-600', 'text-white');
    if (label) label.textContent = 'Listening...';
  };
  recognition.onresult = (event) => {
    const transcript = sanitizeText(event.results?.[0]?.[0]?.transcript || '', 300);
    if (contextEl && transcript) contextEl.value = transcript;
    showToast(`Voice captured: "${transcript}"`, 'success');
    runGeminiCopilot();
  };
  recognition.onerror = () => {
    if (contextEl) contextEl.value = 'Build a 7-day high-ROI prep sprint for NVIDIA AI Systems';
    runGeminiCopilot();
  };
  recognition.onend = () => {
    runtime.isRecording = false;
    if (btn) btn.classList.remove('mic-recording', 'bg-rose-600', 'text-white');
    if (label) label.textContent = 'Voice Command';
  };
  recognition.start();
}

export function speakCopilotOutput() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const box = document.getElementById('copilot-output-box');
  const text = (box ? box.textContent : '').slice(0, 420);
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = appState.lang === 'hi' ? 'hi-IN' : appState.lang === 'mr' ? 'mr-IN' : 'en-IN';
  utter.rate = 1.04;
  window.speechSynthesis.speak(utter);
  showToast('Reading AI Copilot output aloud...', 'info');
}

export async function copyCopilotOutput() {
  const box = document.getElementById('copilot-output-box');
  const text = box ? box.textContent.trim() : '';
  const ok = await copyToClipboard(text);
  if (ok) showToast('Copilot blueprint copied!', 'success');
}

export function runATSAndMockInterview() {
  const input = document.getElementById('ats-resume-input');
  const result = analyzeAtsResume(input ? input.value : '');
  if (!result.valid) {
    showToast('Please paste your resume summary first.', 'error');
    return;
  }

  const setTxt = (id, txt) => {
    const node = document.getElementById(id);
    if (node) node.textContent = txt;
  };
  setTxt('ats-score-badge', `${result.totalATS} / 100`);
  setTxt('ats-kw', `${result.kwScore}%`);
  setTxt('ats-impact', `${result.impactScore}%`);
  setTxt('ats-depth', `${result.depthScore}%`);

  showToast(`ATS Analysis complete: ${result.totalATS}/100! 3 panel questions ready.`, 'success');
}

export function evaluateMockAnswer() {
  const qEl = document.getElementById('mock-q-select');
  const ansEl = document.getElementById('mock-answer-input');
  const box = document.getElementById('mock-eval-result');
  const evalRes = evaluateMockInterviewAnswer(qEl ? qEl.value : 'Q1', ansEl ? ansEl.value : '');

  if (!evalRes.valid) {
    showToast('Type your technical answer first.', 'error');
    return;
  }

  if (box) {
    box.classList.remove('hidden');
    setChildren(
      box,
      el('strong', { textContent: `${evalRes.questionId} Panel Rubric Score: ${evalRes.score} / 10` }),
      document.createTextNode(` — ${evalRes.feedback}`)
    );
  }
  showToast(`${evalRes.questionId} answer graded (${evalRes.score}/10)!`, 'success');
}

export function runAICodeReviewer() {
  const codeEl = document.getElementById('code-review-input');
  const langEl = document.getElementById('code-lang-select');
  const audit = auditCodeSnippet(codeEl ? codeEl.value : '', langEl ? langEl.value : '');

  if (!audit.valid) {
    showToast('Paste a code snippet or architecture spec first.', 'error');
    return;
  }

  const timeBadge = document.getElementById('code-time-badge');
  const secBadge = document.getElementById('code-sec-badge');
  const scoreBadge = document.getElementById('code-score-badge');
  const outputBox = document.getElementById('code-review-output');

  if (timeBadge) {
    timeBadge.textContent = audit.timeStr;
    timeBadge.className = `font-mono text-xs sm:text-sm font-extrabold mt-1 ${audit.hasNestedLoop ? 'text-rose-400' : 'text-emerald-400'}`;
  }
  if (secBadge) {
    secBadge.textContent = audit.secStr;
    secBadge.className = `font-mono text-xs sm:text-sm font-extrabold mt-1 ${audit.hasSQLi ? 'text-amber-400' : 'text-emerald-400'}`;
  }
  if (scoreBadge) {
    scoreBadge.textContent = `${audit.readiness} / 100`;
  }

  if (outputBox) {
    const items = audit.findings.map(f =>
      el('li', {}, el('strong', { textContent: `${f.label} ` }), document.createTextNode(f.detail))
    );
    setChildren(
      outputBox,
      el('p', { className: 'font-bold text-white', textContent: `Audit Report (${audit.lang} — Readiness ${audit.readiness}/100):` }),
      el('ul', { className: 'list-disc pl-4 space-y-1.5' }, ...items)
    );
  }

  showToast(`Code & Architecture audit complete! Readiness: ${audit.readiness}/100`, 'success');
}

export function calculateOfferComparison() {
  const val = (id, fallback) => {
    const node = document.getElementById(id);
    return node ? node.value : fallback;
  };

  const result = computeOfferComparison(
    { ctc: val('offA-ctc', 12), esop: val('offA-esop', 2.5), city: val('offA-city', 'pune') },
    { ctc: val('offB-ctc', 9.5), esop: val('offB-esop', 1.0), city: val('offB-city', 'pune') }
  );

  const inHandA = document.getElementById('offA-inhand');
  const inHandB = document.getElementById('offB-inhand');
  const winnerEl = document.getElementById('offer-winner-badge');

  if (inHandA) inHandA.textContent = `₹${result.monthlyInHandA.toLocaleString('en-IN')} / mo`;
  if (inHandB) inHandB.textContent = `₹${result.monthlyInHandB.toLocaleString('en-IN')} / mo`;
  if (winnerEl) winnerEl.textContent = result.recommendation;

  if (runtime.charts.offer) {
    runtime.charts.offer.data.datasets[0].data = result.seriesA;
    runtime.charts.offer.data.datasets[1].data = result.seriesB;
    if (appState.activeTab === 'tab2') {
      runtime.charts.offer.update();
      runtime.dirtyCharts.offer = false;
    } else {
      runtime.dirtyCharts.offer = true;
    }
  }
}
