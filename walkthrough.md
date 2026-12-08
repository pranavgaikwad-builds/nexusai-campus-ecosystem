# Security Summary

**Reviewed Files**: 11 (`server.js`, `index.html`, `css/styles.css`, `js/utils.js`, `js/data.js`, `js/charts.js`, `js/placement.js`, `js/campus.js`, `js/industry.js`, `js/focus.js`, `js/main.js`)
**Issues Resolved**: 5

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unsanitized HTML Rendering | `js/campus.js`, `js/industry.js`, `js/focus.js`, `js/charts.js`, `js/placement.js`, `js/main.js` | Multiple | User inputs (challenge titles, lab tags, course names, tasks, quiz topics, Copilot prompts) and AI responses were interpolated into `innerHTML`. | High | Fixed | Replaced dynamic `innerHTML` with a safe DOM element builder (`el()` + `textContent` + `replaceChildren()`) in `js/utils.js` and removed inline `onclick` attributes. |
| Browser-Stored API Key & Direct Upstream Call | `js/data.js`, `js/placement.js`, `index.html` | 148 (prior) | Optional Gemini API key was stored in `localStorage` and appended to client-side fetch query strings. | High | Fixed | Removed browser key input and `localStorage` key storage; added a server-side `POST /api/copilot` proxy in `server.js` reading `process.env.GEMINI_API_KEY` via `x-goog-api-key` header with `.env.example`. |
| Broad Static File Exposure | `server.js` | 11 (prior) | Serving the project root directory statically exposed `server.js`, `package.json`, and lockfiles over HTTP. | Medium | Fixed | Restricted static serving strictly to `/css`, `/js`, `/`, and `/index.html` with `dotfiles: 'deny'`; non-allowlisted paths return `404`. |
| Unvalidated Client Persistence State | `js/data.js` | 150 (prior) | Loaded `localStorage` JSON was merged directly into `appState` without schema or bounds checks. | Medium | Fixed | Added `sanitizeLoadedState()` to validate enums, clamp numeric bounds, prevent zero-division corruption, and discard unexpected keys. |
| Missing Server Validation & Error Shielding | `server.js` | 1-19 (prior) | No input validation, body size limits, or centralized error handler existed on the server. | Medium | Fixed | Added `validateCopilotPayload()`, `16kb` JSON body limit, security headers, and a global error handler returning generic JSON messages without stack traces. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Safe DOM & URL Handling | `js/utils.js` | All dynamic text uses `textContent` via `el()`, URLs are checked by `sanitizeUrl()` to block `javascript:`/`data:`/`vbscript:` schemes, and credential hashes use Web Crypto `crypto.getRandomValues()`. |
| API Keys & Server Boundaries | `server.js`, `.env.example` | `GEMINI_API_KEY` lives exclusively on the server in `process.env`, is sent via request header, and never reaches browser storage or query strings. |
| Dependency Audit | `bun.lock`, `package.json` | Ran `bun audit` across 247 installed packages with 0 known vulnerabilities reported. |

## PoC Verification

### Unsanitized HTML Injection via User Forms
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsanitized HTML Rendering |
| Impact | High |
| Affected File | `js/industry.js`, `js/campus.js`, `js/focus.js`, `js/utils.js` |
| Test Scenario | Submitting `<img src=x onerror="window.__xss=true">` into the Industry Challenge form, Lab Tag input, Course Name input, and Task input. |

#### How It Was Fixed
Removed raw `innerHTML` string interpolation across all interactive lists and cards. Every dynamic value now passes through `sanitizeText()` and is mounted exclusively as a DOM `Text` node via `el()` and `setChildren()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload enters `publishIndustryChallenge`, `bookLabSlot`, `addAttendanceCourse`, or `addTask`. | Input is sanitized with `sanitizeText()`. |
| 2 | Renderers (`renderChallenges`, `renderBookingLedger`, `renderAttendanceCards`, `renderTasks`) invoke `el(..., { textContent: value })`. | Browser treats markup characters as literal text, creating zero `<img>` or `<script>` elements. |
| 3 | Verified automatically in `tests/ui.e2e.test.js` (`blocks XSS payloads in industry challenges, lab tags, courses, and tasks`). | **Handled Safely** |

#### Conclusion
**Fix Verified** - Script and HTML payloads submitted into any form field render strictly as inert plain text.

### Unintended Server File Access via Static Root
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unconfined Static Directory Serving |
| Impact | Medium |
| Affected File | `server.js` |
| Test Scenario | Requesting `GET /package.json`, `GET /server.js`, `GET /.env.example`, and `GET /vitest.config.mjs` over HTTP. |

#### How It Was Fixed
Replaced root-level `express.static(__dirname)` with explicit static mounts for `/css` and `/js` (`dotfiles: 'deny'`), explicit `/` and `/index.html` routes, and a catch-all `404` handler.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | HTTP `GET /server.js` or `GET /package.json` arrives at Express. | Does not match `/css`, `/js`, `/`, or `/index.html`. |
| 2 | Request reaches the fallback middleware in `server.js`. | Returns HTTP `404 Not found`. |
| 3 | Verified automatically in `tests/server.integration.test.js`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Server source code, configuration files, and hidden dotfiles are unreachable over HTTP.
