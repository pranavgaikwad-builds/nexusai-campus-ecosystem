import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PORT = 3000;
const MAX_TARGET_LEN = 300;
const GEMINI_TIMEOUT_MS = 8000;
const VALID_LANGS = new Set(['en', 'hi', 'mr']);
const VALID_PRESETS = new Set(['sprint', 'rubric']);

/**
 * Clamp a numeric value within [min, max], returning fallback if non-finite.
 * @param {unknown} val
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 * @returns {number}
 */
function clampNumber(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Validate and normalize payload for POST /api/copilot.
 * @param {unknown} body
 * @returns {{ valid: true, data: { target: string, lang: 'en'|'hi'|'mr', preset: 'sprint'|'rubric', student: { cgpa: number, dsa: number, system: number, genai: number, cloud: number } } } | { valid: false, error: string }}
 */
export function validateCopilotPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }

  const rawTarget = typeof body.target === 'string' ? body.target.trim() : '';
  if (!rawTarget) {
    return { valid: false, error: 'Target role or prompt is required.' };
  }
  if (rawTarget.length > MAX_TARGET_LEN) {
    return { valid: false, error: `Prompt must be at most ${MAX_TARGET_LEN} characters.` };
  }

  const lang = typeof body.lang === 'string' && VALID_LANGS.has(body.lang) ? body.lang : 'en';
  if (body.lang !== undefined && !VALID_LANGS.has(body.lang)) {
    return { valid: false, error: 'Unsupported language selection.' };
  }

  const preset = typeof body.preset === 'string' && VALID_PRESETS.has(body.preset) ? body.preset : 'sprint';
  if (body.preset !== undefined && !VALID_PRESETS.has(body.preset)) {
    return { valid: false, error: 'Unsupported copilot preset.' };
  }

  const s = body.student && typeof body.student === 'object' ? body.student : {};
  return {
    valid: true,
    data: {
      target: rawTarget,
      lang,
      preset,
      student: {
        cgpa: Number(clampNumber(s.cgpa, 0, 10, 8.7).toFixed(1)),
        dsa: Math.round(clampNumber(s.dsa, 0, 100, 86)),
        system: Math.round(clampNumber(s.system, 0, 100, 82)),
        genai: Math.round(clampNumber(s.genai, 0, 100, 91)),
        cloud: Math.round(clampNumber(s.cloud, 0, 100, 84))
      }
    }
  };
}

/**
 * Generate a deterministic structured career blueprint without raw HTML.
 * @param {{ target: string, lang: 'en'|'hi'|'mr', preset: 'sprint'|'rubric', student: { cgpa: number, dsa: number, system: number, genai: number, cloud: number } }} input
 * @returns {{ source: string, title: string, items: Array<{ heading: string, detail: string }> }}
 */
export function buildDeterministicBlueprint(input) {
  const { target, lang, preset, student: s } = input;

  if (lang === 'hi') {
    return {
      source: 'offline-deterministic',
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
      source: 'offline-deterministic',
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
      source: 'offline-deterministic',
      title: `Technical Panel Rubric: ${target}`,
      items: [
        { heading: `Round 1 — Algorithmic Rigor (Weight 30% | Your Score ${s.dsa}%)`, detail: 'Optimal O(N log N) graph/DP formulation with edge-case unit tests.' },
        { heading: `Round 2 — Distributed Architecture (Weight 35% | Your Score ${s.system}%)`, detail: 'Multi-region fault tolerance, Redis cache invalidation & backpressure handling.' },
        { heading: `Round 3 — Production GenAI & Cloud (Weight 35% | Your Score ${s.genai}%)`, detail: 'Quantized model serving (FP8/INT4), P99 latency SLAs & Kubernetes autoscaling.' }
      ]
    };
  }

  return {
    source: 'offline-deterministic',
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
 * Create configured Express application without binding a network port.
 * @param {{ geminiApiKey?: string, fetchImpl?: typeof fetch }} [options]
 * @returns {import('express').Express}
 */
export function createApp(options = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=(self)');
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // Serve strictly allowlisted static asset directories and entry HTML
  app.use('/css', express.static(path.join(__dirname, 'css'), { dotfiles: 'deny', index: false }));
  app.use('/js', express.static(path.join(__dirname, 'js'), { dotfiles: 'deny', index: false }));

  app.get(['/', '/index.html'], (_req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
  });

  app.get('/api/health', (_req, res) => {
    const apiKey = options.geminiApiKey ?? process.env.GEMINI_API_KEY ?? '';
    res.json({
      status: 'ok',
      aiMode: apiKey.trim() ? 'gemini-proxy' : 'deterministic-fallback'
    });
  });

  app.post('/api/copilot', async (req, res) => {
    const parsed = validateCopilotPayload(req.body);
    if (!parsed.valid) {
      return res.status(400).json({ error: parsed.error });
    }

    const apiKey = (options.geminiApiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
    const fetchFn = options.fetchImpl ?? fetch;

    if (!apiKey) {
      return res.json(buildDeterministicBlueprint(parsed.data));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    try {
      const langMap = { en: 'English', hi: 'Hindi', mr: 'Marathi' };
      const s = parsed.data.student;
      const promptText = [
        `Act as an elite career architect. Respond in ${langMap[parsed.data.lang]}.`,
        `Student telemetry: CGPA ${s.cgpa}, DSA ${s.dsa}%, System Design ${s.system}%, GenAI ${s.genai}%, Cloud ${s.cloud}%.`,
        `Target role/prompt: "${parsed.data.target}". Mode: ${parsed.data.preset}.`,
        'Return strictly valid JSON with shape {"title": string, "items": [{"heading": string, "detail": string}]} containing 3-4 concise items and NO HTML tags.'
      ].join(' ');

      const apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
      const upstream = await fetchFn(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { responseMimeType: 'application/json' }
        }),
        signal: controller.signal
      });

      if (!upstream.ok) {
        return res.json(buildDeterministicBlueprint(parsed.data));
      }

      const payload = await upstream.json();
      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof rawText !== 'string') {
        return res.json(buildDeterministicBlueprint(parsed.data));
      }

      const cleanJson = JSON.parse(rawText.replace(/```json|```/g, '').trim());
      if (
        typeof cleanJson?.title !== 'string' ||
        !Array.isArray(cleanJson?.items) ||
        cleanJson.items.length === 0
      ) {
        return res.json(buildDeterministicBlueprint(parsed.data));
      }

      const items = cleanJson.items
        .slice(0, 6)
        .filter(item => item && typeof item.heading === 'string' && typeof item.detail === 'string')
        .map(item => ({
          heading: item.heading.slice(0, 120),
          detail: item.detail.slice(0, 400)
        }));

      if (items.length === 0) {
        return res.json(buildDeterministicBlueprint(parsed.data));
      }

      return res.json({
        source: 'gemini-live',
        title: cleanJson.title.slice(0, 140),
        items
      });
    } catch (_err) {
      return res.json(buildDeterministicBlueprint(parsed.data));
    } finally {
      clearTimeout(timer);
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((_req, res) => {
    res.status(404).send('Not found');
  });

  app.use((err, _req, res, _next) => {
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload too large.' });
    }
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === __filename && !process.env.VITEST;

if (isMainModule) {
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.warn(`NexusAI server listening on http://0.0.0.0:${port}`);
  });
}
