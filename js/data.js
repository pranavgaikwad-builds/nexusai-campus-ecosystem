const STORAGE_KEY = 'nexus_ai_production_ecosystem_v4';
const GEMINI_KEY_STORAGE = 'nexus_ai_gemini_api_key';

const I18N = {
  en: {
    subtitle: 'Unified Campus-to-Industry Intelligence Ecosystem',
    tab1: '1. Command & Predictive Analytics',
    tab2: '2. Placement Engine, AI Copilot & War-Room',
    tab3: '3. Eco-Labs, Mobility & Sustainability',
    tab4: '4. Industry Portal, Hackathons & Alumni',
    tab5: '5. Focus OS, Faculty & Judge ROI',
    kpi1: 'Placement Readiness Index',
    kpi2: 'Attendance Safety Buffer',
    kpi3: 'Eco-Lab Carbon Credits',
    kpi4: 'Matched Industry R&D'
  },
  hi: {
    subtitle: 'एकीकृत कैंपस-से-उद्योग बुद्धिमत्ता इकोसिस्टम',
    tab1: '1. कमांड और प्रेडिक्टिव एनालिटिक्स',
    tab2: '2. प्लेसमेंट इंजन, AI कोपायलट और वॉर-रूम',
    tab3: '3. इको-लैब्स, मोबिलिटी और सस्टेनेबिलिटी',
    tab4: '4. इंडस्ट्री पोर्टल, हैकाथॉन और एलुमनी',
    tab5: '5. फोकस OS, फैकल्टी और जज ROI',
    kpi1: 'प्लेसमेंट तैयारी सूचकांक',
    kpi2: 'उपस्थिति सुरक्षा बफर',
    kpi3: 'इको-लैब कार्बन क्रेडिट्स',
    kpi4: 'मैच्ड इंडस्ट्री R&D'
  },
  mr: {
    subtitle: 'एकात्मिक कॅम्पस-ते-उद्योग बुद्धिमत्ता इकोसिस्टम',
    tab1: '1. कमांड आणि प्रेडिक्टिव्ह ॲनालिटिक्स',
    tab2: '2. प्लेसमेंट इंजिन, AI कोपायलट आणि वॉर-रूम',
    tab3: '3. इको-लैब्स, मोबिलिटी आणि शाश्वतता',
    tab4: '4. इंडस्ट्री पोर्टल, हॅकाथॉन आणि माजी विद्यार्थी',
    tab5: '5. फोकस OS, फॅकल्टी आणि जज ROI',
    kpi1: 'प्लेसमेंट सज्जता निर्देशांक',
    kpi2: 'उपस्थिती सुरक्षा बफर',
    kpi3: 'इको-लैब कार्बन क्रेडिट्स',
    kpi4: 'मॅच्ड इंडस्ट्री R&D'
  }
};

const PITCH_BEATS = [
  `"Judges, campuses and industries operate in disconnected silos—students guess recruiter expectations while labs waste peak grid power. <strong>NexusAI</strong> unifies academic readiness, microgrid sustainability, and live industry R&D into one autonomous ecosystem."`,
  `"In Tab 2 & Tab 3, our live competency engine recalculates Tier-1 hiring odds in real time, pairs students with AI code, ATS & offer war-room tools, predicts campus shuttles to protect 75% attendance, and shifts GPU loads to solar Eco-Slots."`,
  `"In Tab 4 & Tab 5, industry partners publish live R&D sprints, students claim cryptographically verified certificates and 1-click alumni referrals, and at 12,000-student scale, NexusAI saves 48,000 admin hours and cuts 181 tons of CO2 annually."`
];

const DEFAULT_STATE = {
  activeTab: 'tab1',
  persona: 'student',
  lang: 'en',
  ecoCredits: 480,
  co2Saved: 142,
  claimedCerts: 1,
  selectedBenchmark: 'nvidia',
  copilotPreset: 'sprint',
  selectedLabSlot: '09:00 AM - 11:00 AM',
  student: {
    name: 'Aarav Deshmukh (CS-2026-084)',
    cgpa: 8.7,
    dsa: 86,
    system: 82,
    genai: 91,
    cloud: 84
  },
  benchmarks: {
    nvidia: { label: 'NVIDIA (AI & Systems)', data: [88, 86, 85, 92, 85] },
    tatatech: { label: 'Tata Technologies (EV & Digital)', data: [82, 80, 84, 88, 82] },
    bajaj: { label: 'Bajaj Auto (Autonomous & ML)', data: [80, 82, 85, 89, 80] },
    microsoft: { label: 'Microsoft IDC (Cloud & Distributed)', data: [85, 90, 90, 84, 91] }
  },
  companies: [
    { id: 'c1', name: 'NVIDIA', role: 'AI Systems & GenAI Infrastructure', ctc: '₹28.0 LPA', minCgpa: 8.2, weights: { dsa: 0.25, system: 0.20, genai: 0.35, cloud: 0.20 } },
    { id: 'c2', name: 'Microsoft', role: 'SDE-2 Cloud & Distributed Systems', ctc: '₹32.0 LPA', minCgpa: 8.3, weights: { dsa: 0.30, system: 0.30, genai: 0.15, cloud: 0.25 } },
    { id: 'c3', name: 'Bajaj Auto', role: 'Autonomous Telemetry & Battery AI', ctc: '₹22.0 LPA', minCgpa: 7.8, weights: { dsa: 0.25, system: 0.25, genai: 0.35, cloud: 0.15 } },
    { id: 'c4', name: 'Tata Technologies', role: 'Digital Twin & EV Software Eng', ctc: '₹15.5 LPA', minCgpa: 7.2, weights: { dsa: 0.25, system: 0.25, genai: 0.30, cloud: 0.20 } }
  ],
  shuttles: [
    { id: 's1', route: 'Dehu Road → Main Campus', eta: '4 mins', crowd: 38, status: 'On Time', syncNote: 'Arrives 18m before 08:30 AM Lecture (84.8% safe)' },
    { id: 's2', route: 'Nigdi Junction → Campus', eta: '7 mins', crowd: 62, status: 'Moderate', syncNote: 'Synced with Morning Lab Slot 1' },
    { id: 's3', route: 'Campus → Hinjewadi IT Park', eta: '14 mins', crowd: 45, status: 'Express', syncNote: 'Industry R&D Immersion Shuttle' },
    { id: 's4', route: 'Pimpri Station → Gate 2', eta: '11 mins', crowd: 82, status: 'High Load', syncNote: 'Relief EV shuttle dispatched in 16m' }
  ],
  campusZones: [
    { id: 'z1', block: 'GPU Labs (H100 Wing)', kw: 148, occ: 86, solar: 44, status: 'High Load' },
    { id: 'z2', block: 'Central Library', kw: 58, occ: 68, solar: 56, status: 'Optimal' },
    { id: 'z3', block: 'Robotics Wing', kw: 94, occ: 74, solar: 42, status: 'Moderate' },
    { id: 'z4', block: 'Smart Hostels', kw: 112, occ: 54, solar: 38, status: 'Eco-Standby' }
  ],
  alumni: [
    { id: 'al1', name: 'Rohan Kulkarni', batch: "CS '24", company: 'NVIDIA', role: 'Senior Deep Learning Eng', skills: 'CUDA, TensorRT, GenAI', overlap: 94 },
    { id: 'al2', name: 'Priya Deshpande', batch: "IT '23", company: 'Tata Technologies', role: 'EV Digital Twin Lead', skills: 'Python, Cloud, IoT ML', overlap: 91 },
    { id: 'al3', name: 'Aditya Joshi', batch: "CS '24", company: 'Bajaj Auto', role: 'Autonomous Systems SDE', skills: 'C++, Embedded AI, ROS2', overlap: 89 },
    { id: 'al4', name: 'Neha Gokhale', batch: "CS '22", company: 'Microsoft', role: 'SDE-2 Azure Distributed', skills: 'System Design, Go, K8s', overlap: 92 }
  ],
  courses: [
    { id: 1, name: 'Cloud Architecture & Microservices', attended: 28, total: 33 },
    { id: 2, name: 'Deep Learning Foundation Models', attended: 22, total: 30 },
    { id: 3, name: 'Operating Systems & Concurrency', attended: 27, total: 31 }
  ],
  labSlots: [
    { time: '09:00 AM - 11:00 AM', load: 34, eco: true },
    { time: '11:30 AM - 01:30 PM', load: 78, eco: false },
    { time: '02:00 PM - 04:00 PM', load: 91, eco: false },
    { time: '04:30 PM - 06:30 PM', load: 68, eco: false },
    { time: '07:00 PM - 09:00 PM', load: 26, eco: true }
  ],
  bookings: [
    { id: 'NX-5012', lab: 'NVIDIA GPU Cluster', date: new Date().toISOString().split('T')[0], slot: '09:00 AM - 11:00 AM', team: 'Sprint Pair', tag: 'RAG Latency Benchmark', eco: true },
    { id: 'NX-5044', lab: 'Robotics Bay', date: new Date().toISOString().split('T')[0], slot: '07:00 PM - 09:00 PM', team: 'Capstone Squad (4)', tag: 'BMS Thermal Calibration', eco: true }
  ],
  challenges: [
    { id: 'ch1', company: 'NVIDIA', role: 'Sub-50ms Hindi Voice RAG Pipeline', ctc: '₹60k/mo + ₹28 LPA PPO', dom: 'GenAI & ML', shortlisted: 192, claimed: false },
    { id: 'ch2', company: 'Tata Technologies', role: 'Digital Twin EV Motor Predictive Health', ctc: '₹45k/mo + ₹18.5 LPA PPO', dom: 'GenAI & ML', shortlisted: 176, claimed: false },
    { id: 'ch3', company: 'Bajaj Auto', role: 'Battery Thermal Anomaly Forecaster', ctc: '₹50k/mo + ₹22 LPA PPO', dom: 'System Design', shortlisted: 164, claimed: false }
  ],
  hackathons: [
    { id: 'h1', title: 'PromptWar Grand Finale 2026', org: 'Campus Innovation Council', date: 'Dec 12, 2026', prize: '₹1,00,000 + Direct Interviews', registered: true },
    { id: 'h2', title: 'Industrial EV & Autonomous AI Sprint', org: 'Tata Technologies & Bajaj Auto', date: 'Dec 18, 2026', prize: 'Direct PPO + ₹75,000', registered: false },
    { id: 'h3', title: 'Cloud & Distributed Systems Hack', org: 'Microsoft & NVIDIA Mentors', date: 'Dec 22, 2026', prize: 'GPU Cloud Credits + Internships', registered: false }
  ],
  buildersPool: [
    { id: 'b1', name: 'Riya Sharma', role: 'Frontend', skills: 'React, Tailwind, Three.js, UI/UX', synergy: 97, invited: false },
    { id: 'b2', name: 'Kabir Joshi', role: 'Systems', skills: 'Go, FastAPI, Docker, Kubernetes', synergy: 95, invited: false },
    { id: 'b3', name: 'Siddharth Nair', role: 'AI/ML', skills: 'PyTorch, LangGraph, TensorRT', synergy: 94, invited: false }
  ],
  tasks: [
    { id: 1, text: 'Optimize HNSW index recall for NVIDIA R&D sprint', done: false },
    { id: 2, text: 'Attend Deep Learning lecture to recover 75% safety buffer', done: false },
    { id: 3, text: 'Rehearse 3-minute Judge Demo Mode stage pitch', done: true }
  ]
};

let appState = loadState();
let charts = { radar: null, lab: null, offer: null };
let pomoInterval = null;
let pomoSeconds = 25 * 60;
let pomoBaseMinutes = 25;
let pomoRunning = false;
let recognition = null;
let isRecording = false;
let breathInterval = null;
let breathRunning = false;
let currentQuizData = [];

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...DEFAULT_STATE, ...JSON.parse(saved) };
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
}

function saveGeminiKey(val) {
  try {
    localStorage.setItem(GEMINI_KEY_STORAGE, val.trim());
    showToast(val.trim() ? 'Gemini API key saved locally for live AI generation.' : 'Cleared API key; using smart deterministic engine.', 'info');
  } catch (e) {}
}

function getGeminiKey() {
  try {
    return document.getElementById('gemini-api-key').value.trim() || localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch (e) { return ''; }
}

function resetAppState() {
  localStorage.removeItem(STORAGE_KEY);
  appState = JSON.parse(JSON.stringify(DEFAULT_STATE));
  syncAllUI();
  showToast('NexusAI restored to clean default state.', 'info');
}
