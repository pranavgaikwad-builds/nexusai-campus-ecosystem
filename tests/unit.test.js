import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  clampNumber,
  el,
  generateCryptoHex,
  memoize,
  sanitizeText,
  sanitizeUrl
} from '../js/utils.js';
import { createDefaultState, sanitizeLoadedState } from '../js/data.js';
import {
  analyzeAtsResume,
  auditCodeSnippet,
  computeOfferComparison,
  computePlacementSummary,
  evaluateMockInterviewAnswer
} from '../js/placement.js';
import { computeMessPrediction, hasSlotCollision } from '../js/campus.js';
import { buildReferralPitch, mintCredentialHash, validateChallengeInput } from '../js/industry.js';
import {
  buildQuizQuestions,
  computeCourseAdvisory,
  computeRoiProjection,
  scoreQuizAnswers
} from '../js/focus.js';
import { computeAttendanceSummary } from '../js/charts.js';

describe('Security & Utility Helpers', () => {
  it('sanitizes text by stripping control characters and enforcing max length', () => {
    expect(sanitizeText('  Hello\u0000\u0007 World  ', 10)).toBe('Hello Worl');
    expect(sanitizeText(null)).toBe('');
    expect(sanitizeText(12345)).toBe('');
  });

  it('blocks dangerous URL schemes and permits safe HTTP/HTTPS/relative URLs', () => {
    expect(sanitizeUrl('javascript' + ':alert(1)')).toBe('#');
    expect(sanitizeUrl('  DATA:text/html,<script>alert(1)</script>')).toBe('#');
    expect(sanitizeUrl('vbscript:msgbox(1)')).toBe('#');
    expect(sanitizeUrl('https://example.com/path?a=1')).toBe('https://example.com/path?a=1');
    expect(sanitizeUrl('/api/health')).toBe('/api/health');
    expect(sanitizeUrl('#main-workspace')).toBe('#main-workspace');
  });

  it('clamps numbers safely and handles NaN/Infinity', () => {
    expect(clampNumber(150, 0, 100, 50)).toBe(100);
    expect(clampNumber(-10, 0, 100, 50)).toBe(0);
    expect(clampNumber('not-a-num', 0, 100, 50)).toBe(50);
    expect(clampNumber(Infinity, 0, 100, 50)).toBe(50);
  });

  it('renders potentially malicious strings strictly as text nodes via el()', () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>');
    globalThis.document = dom.window.document;
    globalThis.Node = dom.window.Node;

    const payload = '<img src=x onerror=alert(1)><script>evil()</script>';
    const node = el('div', { className: 'card' }, el('span', { textContent: payload }));
    expect(node.querySelectorAll('img').length).toBe(0);
    expect(node.querySelectorAll('script').length).toBe(0);
    expect(node.textContent).toBe(payload);
  });

  it('memoizes repeated calls and evicts oldest entries beyond maxEntries', () => {
    let calls = 0;
    const fn = memoize((x) => {
      calls += 1;
      return x * 2;
    }, 2);

    expect(fn(5)).toBe(10);
    expect(fn(5)).toBe(10);
    expect(calls).toBe(1);

    expect(fn(6)).toBe(12);
    expect(fn(7)).toBe(14);
    expect(fn(5)).toBe(10);
    expect(calls).toBe(4);
  });

  it('generates uppercase hex tokens of expected length', () => {
    const hex = generateCryptoHex(4);
    expect(hex).toMatch(/^[0-9A-F]{8}$/);
  });
});

describe('State Sanitization & Persistence Guards', () => {
  it('restores safe defaults for malformed inputs and invalid enums', () => {
    const clean = sanitizeLoadedState({
      activeTab: 'tab999',
      persona: 'superadmin',
      lang: 'fr',
      ecoCredits: -500,
      student: { cgpa: 99, dsa: -5, system: 'bad', genai: 91, cloud: 84 },
      courses: [{ id: 1, name: 'Corrupt', attended: 50, total: 0 }]
    });

    expect(clean.activeTab).toBe('tab1');
    expect(clean.persona).toBe('student');
    expect(clean.lang).toBe('en');
    expect(clean.ecoCredits).toBe(0);
    expect(clean.student.cgpa).toBe(10);
    expect(clean.student.dsa).toBe(0);
    expect(clean.courses[0].total).toBe(1);
    expect(clean.courses[0].attended).toBe(1);
  });
});

describe('Placement, ATS, Code Reviewer & Offer Calculations', () => {
  it('computes placement readiness and enforces CGPA gate on companies', () => {
    const state = createDefaultState();
    const highCgpa = computePlacementSummary(state.student, state.companies);
    expect(highCgpa.compositeScore).toBe(86);
    expect(highCgpa.rankedCompanies.every(c => c.eligible)).toBe(true);

    const lowCgpa = computePlacementSummary({ ...state.student, cgpa: 7.0 }, state.companies);
    expect(lowCgpa.rankedCompanies.some(c => !c.eligible)).toBe(true);
  });

  it('handles empty and valid resume ATS inputs', () => {
    expect(analyzeAtsResume('   ').valid).toBe(false);
    const res = analyzeAtsResume('Built Python FastAPI RAG with PyTorch, FAISS, Docker, AWS EKS reducing latency by 42%');
    expect(res.valid).toBe(true);
    expect(res.totalATS).toBeGreaterThan(80);
  });

  it('grades mock interview answers and rejects empty submissions', () => {
    expect(evaluateMockInterviewAnswer('Q1', '').valid).toBe(false);
    const detailed = evaluateMockInterviewAnswer('Q1', 'We used HNSW indexing with quantization to keep P99 latency under 40ms across 2M vectors.');
    expect(detailed.valid).toBe(true);
    expect(detailed.score).toBeGreaterThanOrEqual(9.2);
  });

  it('detects nested O(N^2) loops and SQL string interpolation risks', () => {
    expect(auditCodeSnippet('', 'Python').valid).toBe(false);

    const risky = auditCodeSnippet(`
      for i in range(n):
        for j in range(n):
          pass
      q = f"SELECT * FROM users WHERE id = {uid}"
    `, 'Python');
    expect(risky.hasNestedLoop).toBe(true);
    expect(risky.hasSQLi).toBe(true);
    expect(risky.readiness).toBe(64);

    const safe = auditCodeSnippet('const seen = new Set(items);', 'JS');
    expect(safe.hasNestedLoop).toBe(false);
    expect(safe.hasSQLi).toBe(false);
    expect(safe.readiness).toBe(95);
  });

  it('calculates COL-adjusted 3-year offer comparison', () => {
    const cmp = computeOfferComparison(
      { ctc: 12, esop: 2.5, city: 'pune' },
      { ctc: 9.5, esop: 1.0, city: 'mumbai' }
    );
    expect(cmp.monthlyInHandA).toBe(84000);
    expect(cmp.diff).toBeGreaterThan(0);
    expect(cmp.recommendation).toContain('Offer A');
  });
});

describe('Campus, Industry & Focus Domain Logic', () => {
  it('detects lab booking collisions and computes mess waste predictions', () => {
    const bookings = [{ lab: 'NVIDIA GPU Cluster', date: '2026-12-08', slot: '09:00 AM - 11:00 AM' }];
    expect(hasSlotCollision(bookings, 'NVIDIA GPU Cluster', '2026-12-08', '09:00 AM - 11:00 AM')).toBe(true);
    expect(hasSlotCollision(bookings, 'Robotics Bay', '2026-12-08', '09:00 AM - 11:00 AM')).toBe(false);

    const mess = computeMessPrediction(80);
    expect(mess.students).toBe(2400);
    expect(mess.meals).toBe(2304);
  });

  it('validates industry challenges, mints credential hashes, and builds referral pitches', () => {
    expect(validateChallengeInput({ company: '', role: 'Test', ctc: '10 LPA', dom: 'AI' }).valid).toBe(false);
    expect(validateChallengeInput({ company: 'NVIDIA', role: 'RAG Engine', ctc: '28 LPA', dom: 'GenAI & ML' }).valid).toBe(true);
    expect(mintCredentialHash()).toMatch(/^NX-CERT-[0-9A-F]{4}-[0-9A-F]{4}-2026$/);

    const state = createDefaultState();
    const pitch = buildReferralPitch(state.alumni[0], state.student);
    expect(pitch).toContain('Rohan');
    expect(pitch).toContain('NVIDIA');
  });

  it('computes 75% attendance advisories, aggregate summary, quiz scores, and ROI scaling', () => {
    const safeCourse = computeCourseAdvisory({ attended: 28, total: 33 });
    expect(safeCourse.safe).toBe(true);
    expect(safeCourse.advisoryText).toContain('Can miss 4 lectures');

    const deficitCourse = computeCourseAdvisory({ attended: 22, total: 30 });
    expect(deficitCourse.safe).toBe(false);
    expect(deficitCourse.advisoryText).toContain('Attend next 2 classes');

    const summary = computeAttendanceSummary([{ id: 1, name: 'OS', attended: 20, total: 30 }]);
    expect(summary.belowThresholdCourse?.name).toBe('OS');

    const quiz = buildQuizQuestions('Vector DBs');
    expect(quiz).toHaveLength(5);
    const graded = scoreQuizAnswers(quiz, [1, 1, 0, 0, 0]);
    expect(graded).toEqual({ score: 5, total: 5, percentage: 100 });

    const roi = computeRoiProjection(12000);
    expect(roi.hrs).toBe(48000);
    expect(roi.offers).toBe(1704);
    expect(roi.co2).toBe('181.1');
  });
});
