import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlContent = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

function setupDomEnvironment() {
  const dom = new JSDOM(htmlContent, { url: 'http://localhost:3000/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.AbortController = dom.window.AbortController;
  globalThis.AbortSignal = dom.window.AbortSignal;
  globalThis.localStorage = dom.window.localStorage;
  dom.window.scrollTo = vi.fn();
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
  globalThis.fetch = vi.fn(async () => ({
    ok: true,
    json: async () => ({ status: 'ok', aiMode: 'deterministic-fallback' })
  }));
  return dom;
}

describe('End-to-End UI Flows, Accessibility & XSS Protection', () => {
  let dom;
  let mainMod;
  let dataMod;

  beforeEach(async () => {
    dom = setupDomEnvironment();
    vi.resetModules();
    dataMod = await import('../js/data.js');
    dataMod.resetState();
    mainMod = await import('../js/main.js');
    mainMod.initApp();
  });

  afterEach(() => {
    mainMod.destroyApp();
    dom.window.close();
  });

  it('enforces strict single-tab visibility and keyboard tablist navigation', () => {
    const tab1 = document.getElementById('tab1');
    const tab2 = document.getElementById('tab2');
    expect(tab1.classList.contains('active-tab')).toBe(true);
    expect(tab2.classList.contains('hidden')).toBe(true);

    const nav1 = document.getElementById('nav-tab1');
    nav1.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(tab1.classList.contains('hidden')).toBe(true);
    expect(tab2.classList.contains('active-tab')).toBe(true);
    expect(document.getElementById('nav-tab2').getAttribute('aria-selected')).toBe('true');
  });

  it('switches personas and UI languages cleanly', () => {
    document.getElementById('persona-recruiter').click();
    expect(document.getElementById('tab4').classList.contains('active-tab')).toBe(true);
    expect(document.getElementById('persona-context-badge').textContent).toBe('Industry Recruiter');

    const langSelect = document.getElementById('ui-lang-select');
    langSelect.value = 'hi';
    langSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    expect(document.getElementById('copilot-lang-badge').textContent).toBe('HI');
    expect(document.getElementById('kpi-lbl-1').textContent).toContain('प्लेसमेंट');
  });

  it('syncs Tab 2 placement sliders to Tab 1 readiness KPI', () => {
    const dsa = document.getElementById('inp-dsa');
    dsa.value = '98';
    dsa.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    expect(document.getElementById('lbl-dsa').textContent).toBe('98%');
    expect(document.getElementById('kpi-readiness').textContent).toBe('89%');
  });

  it('blocks XSS payloads in industry challenges, lab tags, courses, and tasks', () => {
    const xssPayload = '<img src=x onerror="window.__xss=true">';

    // Industry challenge form
    document.getElementById('ind-comp').value = xssPayload;
    document.getElementById('ind-role').value = 'Secure RAG';
    document.getElementById('ind-ctc').value = '25 LPA';
    document.getElementById('form-industry-challenge').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));

    const challengesList = document.getElementById('industry-challenges-list');
    expect(challengesList.querySelectorAll('img').length).toBe(0);
    expect(challengesList.textContent).toContain(xssPayload);
    expect(document.getElementById('kpi-sprints-matched').textContent).toBe('4 Live');

    // Lab booking with XSS tag & collision guard
    document.getElementById('lab-tag').value = xssPayload;
    const slots = document.querySelectorAll('#lab-slots-container button:not([disabled])');
    expect(slots.length).toBeGreaterThan(0);
    slots[0].click();
    document.getElementById('btn-book-lab').click();
    const ledger = document.getElementById('booking-ledger-tbody');
    expect(ledger.querySelectorAll('img').length).toBe(0);
    expect(ledger.textContent).toContain(xssPayload);

    // Attendance course validation & XSS guard
    document.getElementById('att-name').value = xssPayload;
    document.getElementById('att-attended').value = '35';
    document.getElementById('att-total').value = '30';
    document.getElementById('form-attendance-course').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(document.getElementById('attendance-cards-grid').textContent).not.toContain(xssPayload);

    document.getElementById('att-attended').value = '25';
    document.getElementById('form-attendance-course').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(document.getElementById('attendance-cards-grid').querySelectorAll('img').length).toBe(0);
    expect(document.getElementById('attendance-cards-grid').textContent).toContain(xssPayload);

    // Eisenhower task XSS guard
    document.getElementById('task-input').value = xssPayload;
    document.getElementById('form-add-task').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(document.getElementById('tasks-list').querySelectorAll('img').length).toBe(0);
    expect(document.getElementById('tasks-list').textContent).toContain(xssPayload);
  });

  it('opens accessible certificate modal and closes on Escape key', () => {
    const mintBtn = document.querySelector('#industry-challenges-list button');
    expect(mintBtn).toBeTruthy();
    mintBtn.click();

    const modal = document.getElementById('cert-modal');
    expect(modal.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('cert-hash').textContent).toMatch(/^NX-CERT-/);

    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(modal.classList.contains('hidden')).toBe(true);
  });

  it('runs Professor Quiz generation, grading, and Judge ROI scaling cleanly', () => {
    document.getElementById('faculty-topic-input').value = 'Distributed Consensus';
    document.getElementById('btn-generate-quiz').click();
    expect(document.getElementById('faculty-quiz-container').querySelectorAll('fieldset').length).toBe(5);

    // Select all correct answers (1, 1, 0, 0, 0)
    const correct = [1, 1, 0, 0, 0];
    correct.forEach((optIdx, qIdx) => {
      const radio = document.getElementById(`fquiz-${qIdx}-opt-${optIdx}`);
      radio.checked = true;
    });
    document.getElementById('btn-grade-quiz').click();
    expect(document.getElementById('faculty-quiz-score').textContent).toContain('Score: 5 / 5 (100%)');

    const roiSlider = document.getElementById('roi-slider');
    roiSlider.value = '25000';
    roiSlider.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    expect(document.getElementById('roi-students-label').textContent).toBe('25,000 Students');
    expect(document.getElementById('roi-hours').textContent).toBe('100,000 hrs');
  });

  it('cleans up timers and state on destroyApp()', () => {
    expect(dataMod.runtime.clockInterval).not.toBeNull();
    mainMod.destroyApp();
    expect(dataMod.runtime.clockInterval).toBeNull();
    expect(dataMod.runtime.pomoInterval).toBeNull();
    expect(dataMod.runtime.breathInterval).toBeNull();
  });
});
