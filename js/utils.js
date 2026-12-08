/**
 * Shared safe DOM, sanitization, memoization, and crypto utilities.
 */

const UNSAFE_PROTOCOLS = /^(javascript|data|vbscript):/i;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Remove control characters, trim, and clamp string length.
 * @param {unknown} value
 * @param {number} [maxLen=500]
 * @returns {string}
 */
export function sanitizeText(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS_RE, '').trim().slice(0, maxLen);
}

/**
 * Validate URLs against dangerous schemes; allow relative, http, and https URLs.
 * @param {unknown} rawUrl
 * @returns {string}
 */
export function sanitizeUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '#';
  const trimmed = rawUrl.replace(CONTROL_CHARS_RE, '').trim();
  if (!trimmed) return '#';
  if (UNSAFE_PROTOCOLS.test(trimmed)) return '#';
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '#';
  } catch {
    return '#';
  }
}

/**
 * Clamp a numeric input within [min, max], returning fallback if non-finite.
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 * @returns {number}
 */
export function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Create a DOM element safely using text nodes (never innerHTML).
 * @param {string} tag
 * @param {Record<string, unknown>} [props]
 * @param {...(Node|string|number|null|undefined|false)} children
 * @returns {HTMLElement}
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, val] of Object.entries(props || {})) {
    if (val === undefined || val === null || val === false) continue;
    if (key === 'className') {
      node.className = String(val);
    } else if (key === 'textContent') {
      node.textContent = String(val);
    } else if (key === 'dataset' && typeof val === 'object') {
      for (const [dKey, dVal] of Object.entries(val)) {
        node.dataset[dKey] = String(dVal);
      }
    } else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key === 'disabled' || key === 'checked' || key === 'selected' || key === 'required') {
      node[key] = Boolean(val);
    } else if (key === 'value' && ('value' in node)) {
      node.value = String(val);
    } else if (key === 'style' && typeof val === 'object') {
      Object.assign(node.style, val);
    } else {
      node.setAttribute(key, val === true ? '' : String(val));
    }
  }

  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }

  return node;
}

/**
 * Replace all children of a container node cleanly.
 * @param {Element|null} container
 * @param {...(Node|string)} nodes
 */
export function setChildren(container, ...nodes) {
  if (!container) return;
  container.replaceChildren(...nodes.flat().filter(Boolean));
}

/**
 * Bounded LRU-style memoizer keyed by JSON-serialized arguments.
 * @template {(...args: any[]) => any} T
 * @param {T} fn
 * @param {number} [maxEntries=50]
 * @returns {T}
 */
export function memoize(fn, maxEntries = 50) {
  const cache = new Map();
  return /** @type {T} */ ((...args) => {
    const key = JSON.stringify(args);
    if (cache.has(key)) {
      const val = cache.get(key);
      cache.delete(key);
      cache.set(key, val);
      return val;
    }
    const result = fn(...args);
    cache.set(key, result);
    if (cache.size > maxEntries) {
      const oldest = cache.keys().next().value;
      cache.delete(oldest);
    }
    return result;
  });
}

/**
 * Generate an uppercase hex token using Web Crypto API.
 * @param {number} [byteCount=4]
 * @returns {string}
 */
export function generateCryptoHex(byteCount = 4) {
  const bytes = new Uint8Array(byteCount);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = (Date.now() + i * 37) & 0xff;
    }
  }
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * Copy text to clipboard using modern Clipboard API with safe fallback.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(text) {
  const value = String(text ?? '');
  if (!value) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below when clipboard permission is restricted
    }
  }
  if (typeof document !== 'undefined') {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
    } finally {
      document.body.removeChild(ta);
    }
    return ok;
  }
  return false;
}

/**
 * Initialize Lucide icons inside an optional root container.
 * @param {Element} [root]
 */
export function refreshIcons(root) {
  if (typeof window !== 'undefined' && window.lucide && typeof window.lucide.createIcons === 'function') {
    if (root) {
      window.lucide.createIcons({ root });
    } else {
      window.lucide.createIcons();
    }
  }
}

/**
 * Display an accessible toast notification without raw HTML interpolation.
 * @param {string} msg
 * @param {'info'|'success'|'error'} [type='info']
 */
export function showToast(msg, type = 'info') {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('toast-container');
  if (!container) return;

  const styles = {
    success: 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100',
    error: 'bg-rose-950/95 border-rose-500/50 text-rose-100',
    info: 'bg-obsidian-900/95 border-cyan-500/50 text-cyan-100'
  };

  const toast = el(
    'div',
    {
      role: 'status',
      className: `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl text-xs font-medium transition-all transform translate-y-2 opacity-0 ${styles[type] || styles.info}`
    },
    el('span', { className: 'w-2 h-2 rounded-full bg-current shrink-0', 'aria-hidden': 'true' }),
    el('span', { textContent: sanitizeText(msg, 240) })
  );

  container.appendChild(toast);
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (cb) => setTimeout(cb, 0);
  raf(() => toast.classList.remove('translate-y-2', 'opacity-0'));

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3400);
}

