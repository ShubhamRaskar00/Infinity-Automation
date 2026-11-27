// Data layer. Talks to the Express API; falls back to a browser-only
// demo mode when no server is reachable (e.g. the shareable preview).
import DEFAULTS from '../../../shared/default-content.json';

const BASE = (import.meta.env.VITE_API_URL || '') + '/api';
const LS_CONTENT = 'ia-demo-content';
const LS_MSGS = 'ia-demo-messages';
const LS_AUTH = 'ia-demo-auth';
export const DEMO_PASSWORD = 'infinity-demo';

let demo = typeof __DEMO__ !== 'undefined' && __DEMO__;
export const isDemo = () => demo;

const ls = {
  get(k, fb) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : fb;
    } catch {
      return fb;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};

async function call(path, opts = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
    credentials: 'include',
    ...opts,
    headers: opts.body instanceof FormData ? opts.headers : { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('Cannot reach the server. It may be starting up, so wait about a minute and try again.');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

const clone = (o) => JSON.parse(JSON.stringify(o));

// The live site never falls back to demo mode. If the API is asleep
// (Render free tier takes up to ~60 s to wake), we wait and retry, and the
// page shows the default content meanwhile.
export async function getContent() {
  if (demo) return { ...clone(DEFAULTS), ...ls.get(LS_CONTENT, {}) };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 70000);
      const data = await call('/content', { signal: ctrl.signal });
      clearTimeout(t);
      return data;
    } catch (e) {
      console.warn('Content API not reachable yet:', e.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  return null; // caller keeps showing defaults
}

// Ping early so a sleeping server starts waking while the page loads.
export function wakeServer() {
  if (!demo) fetch(BASE + '/health', { credentials: 'include' }).catch(() => {});
}

export async function saveContent(content) {
  if (demo) {
    if (!ls.set(LS_CONTENT, content)) throw new Error('This browser blocked saving. Try a smaller image or a normal (non-private) window.');
    return content;
  }
  return call('/content', { method: 'PUT', body: JSON.stringify(content) });
}

export async function resetContent() {
  if (demo) {
    ls.del(LS_CONTENT);
    return clone(DEFAULTS);
  }
  return call('/content/reset', { method: 'POST' });
}

export async function login(password) {
  if (demo) {
    if (password !== DEMO_PASSWORD) throw new Error('Wrong password.');
    try {
      sessionStorage.setItem(LS_AUTH, '1');
    } catch {}
    return { ok: true };
  }
  return call('/auth/login', { method: 'POST', body: JSON.stringify({ password }) });
}

export async function logout() {
  if (demo) {
    try {
      sessionStorage.removeItem(LS_AUTH);
    } catch {}
    return;
  }
  await call('/auth/logout', { method: 'POST' }).catch(() => {});
}

export async function checkSession() {
  if (demo) {
    try {
      return sessionStorage.getItem(LS_AUTH) === '1';
    } catch {
      return false;
    }
  }
  try {
    await call('/auth/me');
    return true;
  } catch {
    return false;
  }
}

export async function changePassword(current, next) {
  if (demo) throw new Error('Password changes need the live server. In preview mode the password is fixed.');
  return call('/auth/password', { method: 'POST', body: JSON.stringify({ current, next }) });
}

export async function sendMessage(msg) {
  if (demo) {
    const all = ls.get(LS_MSGS, []);
    all.unshift({ ...msg, id: String(Date.now()), createdAt: new Date().toISOString(), read: false });
    ls.set(LS_MSGS, all.slice(0, 100));
    return { ok: true };
  }
  return call('/contact', { method: 'POST', body: JSON.stringify(msg) });
}

export async function getMessages() {
  if (demo) return ls.get(LS_MSGS, []);
  return call('/messages');
}

export async function setMessageRead(id, read) {
  if (demo) {
    const all = ls.get(LS_MSGS, []).map((m) => (m.id === id ? { ...m, read } : m));
    ls.set(LS_MSGS, all);
    return;
  }
  return call(`/messages/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ read }) });
}

export async function deleteMessage(id) {
  if (demo) {
    ls.set(LS_MSGS, ls.get(LS_MSGS, []).filter((m) => m.id !== id));
    return;
  }
  return call(`/messages/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// Resize to keep demo storage small; upload the original to the server otherwise.
function resizeToDataUrl(file, max = 900) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => reject(new Error('That file is not an image we can read.'));
    img.src = url;
  });
}

export async function uploadImage(file) {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Upload a JPG, PNG, WEBP or GIF image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Images must be under 5 MB.');
  if (demo) return resizeToDataUrl(file);
  const fd = new FormData();
  fd.append('file', file);
  const { url } = await call('/upload', { method: 'POST', body: fd });
  return url;
}

export function youtubeId(url) {
  if (!url) return '';
  const m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}
