import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../server.js';

describe('Express Server Security & API Integration', () => {
  const app = createApp({ geminiApiKey: '' });

  it('serves index.html on GET / with security headers and without X-Powered-By', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.text).toContain('NexusAI');
  });

  it('serves allowlisted static assets and blocks access to server/config files', async () => {
    const cssRes = await request(app).get('/css/styles.css');
    expect(cssRes.status).toBe(200);

    const jsRes = await request(app).get('/js/main.js');
    expect(jsRes.status).toBe(200);

    for (const sensitivePath of ['/package.json', '/server.js', '/.env.example', '/vitest.config.mjs']) {
      const blocked = await request(app).get(sensitivePath);
      expect(blocked.status).toBe(404);
    }
  });

  it('reports health status accurately based on server configuration', async () => {
    const offlineRes = await request(app).get('/api/health');
    expect(offlineRes.status).toBe(200);
    expect(offlineRes.body).toEqual({ status: 'ok', aiMode: 'deterministic-fallback' });

    const liveApp = createApp({ geminiApiKey: 'test-key-present' });
    const liveRes = await request(liveApp).get('/api/health');
    expect(liveRes.status).toBe(200);
    expect(liveRes.body).toEqual({ status: 'ok', aiMode: 'gemini-proxy' });
  });

  it('validates POST /api/copilot inputs and handles malformed JSON without leaking stack traces', async () => {
    const emptyRes = await request(app)
      .post('/api/copilot')
      .send({ target: '   ', lang: 'en', preset: 'sprint' });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error).toBeTruthy();

    const longRes = await request(app)
      .post('/api/copilot')
      .send({ target: 'x'.repeat(305), lang: 'en', preset: 'sprint' });
    expect(longRes.status).toBe(400);

    const badLang = await request(app)
      .post('/api/copilot')
      .send({ target: 'NVIDIA SDE', lang: 'xx', preset: 'sprint' });
    expect(badLang.status).toBe(400);

    const malformed = await request(app)
      .post('/api/copilot')
      .set('Content-Type', 'application/json')
      .send('{"target":');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error).toBe('Malformed JSON request body.');
    expect(JSON.stringify(malformed.body)).not.toContain('SyntaxError');
  });

  it('returns deterministic structured blueprint in English, Hindi, Marathi, and Rubric modes', async () => {
    const enRes = await request(app)
      .post('/api/copilot')
      .send({ target: 'NVIDIA AI Systems', lang: 'en', preset: 'sprint', student: { dsa: 90, genai: 95, system: 88 } });
    expect(enRes.status).toBe(200);
    expect(enRes.body.source).toBe('offline-deterministic');
    expect(enRes.body.title).toContain('NVIDIA AI Systems');
    expect(enRes.body.items.length).toBeGreaterThanOrEqual(3);

    const hiRes = await request(app)
      .post('/api/copilot')
      .send({ target: 'NVIDIA', lang: 'hi', preset: 'sprint' });
    expect(hiRes.status).toBe(200);
    expect(hiRes.body.title).toContain('करियर');

    const mrRes = await request(app)
      .post('/api/copilot')
      .send({ target: 'NVIDIA', lang: 'mr', preset: 'sprint' });
    expect(mrRes.status).toBe(200);
    expect(mrRes.body.title).toContain('करिअर');

    const rubricRes = await request(app)
      .post('/api/copilot')
      .send({ target: 'Microsoft IDC', lang: 'en', preset: 'rubric' });
    expect(rubricRes.status).toBe(200);
    expect(rubricRes.body.title).toContain('Technical Panel Rubric');
  });

  it('proxies Gemini API when configured and falls back deterministically if upstream fails', async () => {
    const mockFetchSuccess = async () => ({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                title: 'Custom Live Blueprint',
                items: [{ heading: 'Day 1', detail: 'Practice Graph Traversal' }]
              })
            }]
          }
        }]
      })
    });

    const liveApp = createApp({ geminiApiKey: 'dummy-server-key', fetchImpl: mockFetchSuccess });
    const okRes = await request(liveApp)
      .post('/api/copilot')
      .send({ target: 'NVIDIA', lang: 'en', preset: 'sprint' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.source).toBe('gemini-live');
    expect(okRes.body.title).toBe('Custom Live Blueprint');

    const mockFetchFail = async () => {
      throw new Error('Upstream network error');
    };
    const fallbackApp = createApp({ geminiApiKey: 'dummy-server-key', fetchImpl: mockFetchFail });
    const fbRes = await request(fallbackApp)
      .post('/api/copilot')
      .send({ target: 'NVIDIA', lang: 'en', preset: 'sprint' });
    expect(fbRes.status).toBe(200);
    expect(fbRes.body.source).toBe('offline-deterministic');
  });
});
