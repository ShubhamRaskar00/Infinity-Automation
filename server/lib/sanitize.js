// Shapes untrusted admin input to match the default content schema.
// Unknown keys are dropped, strings are trimmed and length-capped,
// numbers are coerced, and URLs are restricted to safe schemes.

const MAX_STR = 4000;
const MAX_ARRAY = 60;

export function cleanString(v, max = MAX_STR) {
  if (typeof v !== 'string') v = v == null ? '' : String(v);
  // strip control characters except newline / tab
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

export function cleanUrl(v) {
  const s = cleanString(v, 600);
  if (!s) return '';
  if (s.startsWith('/uploads/')) return /^\/uploads\/[a-zA-Z0-9._-]+$/.test(s) ? s : '';
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

const URL_KEYS = new Set(['image', 'photo', 'url', 'mapUrl', 'youtubeChannel', 'instagram', 'linkedin', 'src']);

// Recursively coerce `input` to the shape of `template`.
// For arrays, the first element of the template array is the item template.
export function shapeLike(template, input, key = '') {
  if (Array.isArray(template)) {
    if (!Array.isArray(input)) return template;
    const itemTpl = template[0];
    return input.slice(0, MAX_ARRAY).map((item) => (itemTpl === undefined ? cleanString(item) : shapeLike(itemTpl, item, key)));
  }
  if (template && typeof template === 'object') {
    const out = {};
    const src = input && typeof input === 'object' ? input : {};
    for (const k of Object.keys(template)) {
      // optional keys like "prefix" fall back to template values
      out[k] = k in src ? shapeLike(template[k], src[k], k) : template[k];
    }
    return out;
  }
  if (typeof template === 'number') {
    const n = Number(input);
    return Number.isFinite(n) ? Math.max(-1e9, Math.min(1e9, n)) : template;
  }
  if (typeof template === 'boolean') return Boolean(input);
  if (URL_KEYS.has(key)) return cleanUrl(input);
  return cleanString(input);
}

// Item templates for arrays that may start empty in defaults.
export const extraTemplates = {
  gallery: [{ id: '', src: '', caption: '' }],
  stats: [{ value: 0, prefix: '', suffix: '', label: '' }],
};
