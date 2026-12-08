# NexusAI — Unified Campus-to-Industry Intelligence & Autonomous Operations Ecosystem

**NexusAI** is a single-file web application designed to connect campus learning, placement readiness, sustainability operations, and industry collaboration inside one interface. Built with HTML5, Tailwind CSS, Chart.js, and vanilla JavaScript, it runs directly in a browser or on GitHub Pages with zero build steps and includes deterministic offline fallbacks alongside optional Google Gemini API integration.

**Repository:** `https://github.com/pranavgaikwad-builds/nexusai-campus-ecosystem`

---

## Core Architecture & UX

* **Strict Single-Tab Visibility:** Only one primary tab view is visible at a time; switching tabs hides inactive views, closes open modals/drawers/dropdowns, and scrolls cleanly to the top.
* **Executive Top Command Bar:**
  * Live clock and telemetry pulse indicator
  * Persona switcher (**Student View**, **Industry Recruiter**, **Dean / Admin**)
  * Language switcher (**English**, **Hindi**, **Marathi**)
  * Notification alert dropdown
  * **Judge Demo Mode** drawer with a 3-minute stage teleprompter and one-click scenario triggers

---

## Functional Modules

### 1. Command & Predictive Analytics
* Live KPIs synced across actions in other modules (Placement Readiness Index, Attendance Safety Buffer, Eco-Lab Carbon Credits, and matched industry challenges)
* Interactive 5-axis Skill-Gap Radar Chart (`CGPA`, `DSA`, `System Design`, `GenAI/ML`, `Cloud/DevOps`) compared against Tier-1 benchmarks
* Autonomous Priority Feed for real-time campus and placement alerts

### 2. Placement Engine, AI Copilot & Career War-Room
* **Placement Probability Engine:** Adjust `CGPA`, `DSA`, `System Design`, and `GenAI` sliders to recalculate company selection probabilities in real time
* **AI Career Copilot:** Quick prompt presets, custom prompts, optional Gemini API key support with offline fallback, Web Speech voice input, and speech output
* **Resume ATS & Mock Interview:** Evaluate pasted resume summaries (`Keyword Density`, `Impact Metrics`, `System Depth`) and practice technical interview questions with grading feedback
* **AI Code & Architecture Reviewer:** Audit code snippets for time/space complexity (`Big-O`), security checks, and readiness scoring
* **Offer & In-Hand Salary War-Room:** Side-by-side comparison (*Startup ₹12 LPA + ESOPs* vs. *MNC ₹9.5 LPA*) with tax/cost-of-living assumptions and a 3-year wealth trajectory chart

### 3. Smart Eco-Labs, Mobility & Campus Sustainability
* **Conflict-Free Smart Lab Scheduler:** Prevents double-booking across lab resources and awards `+50` Green Energy Credits on off-peak Eco-Slots
* **Campus Energy & Occupancy Heatmap:** Monitors block power draw and occupancy with a one-click grid load balancer
* **Shuttle Commute Predictor:** Tracks shuttle arrivals against lecture schedules to help protect attendance buffers
* **Smart Canteen & Mess Waste Predictor:** Forecasts meal demand from campus attendance to reduce food waste

### 4. Industry Partner Portal, Hackathons & Alumni Connect
* **Industry Micro-Challenge Portal:** Publish live R&D problems that sync with student views
* **Verifiable Skill Certificates:** Generate a verification ID and printable/PDF-ready credential view upon challenge submission
* **Alumni 1-Click Referral Engine:** Filter alumni by company and skill overlap and generate referral outreach drafts
* **Hackathon & AI Team Matchmaker:** Register for events and match with complementary team roles

### 5. Focus OS, Faculty Tools & Judge ROI Simulator
* **75% Attendance Guard:** Calculates safe-to-miss lecture buffers or required recovery classes
* **Eisenhower Task Matrix & Pomodoro Timer:** Manage task priorities alongside a 25/5-minute focus timer
* **Student Wellness & Mental Health Circle:** Mood check-in and guided 4-7-8 breathing timer
* **AI Professor Quiz Generator:** Generates a 5-question MCQ quiz with answers from a syllabus topic
* **Judge's Institutional ROI Simulator:** Scales projections from `1,000` to `50,000` students across administrative hours saved, placement uplift, and grid energy savings

---

## Getting Started

1. Clone or download the repository:
   ```bash
   git clone [https://github.com/pranavgaikwad-builds/nexusai-campus-ecosystem.git](https://github.com/pranavgaikwad-builds/nexusai-campus-ecosystem.git)
   cd nexusai-campus-ecosystem
   ```
2. Open `index.html` directly in your browser, or serve it locally:
   ```bash
   npx serve .
   ```
3. *(Optional)* Enter a Google Gemini API key inside the AI Copilot panel if you want live API responses; otherwise, the built-in fallback logic handles requests locally.

---

## Tech Stack

* **HTML5**
* **Tailwind CSS** (via CDN)
* **Chart.js** (via CDN)
* **Vanilla JavaScript** & **Web Speech API**
