// Infinity Automation — content API + admin auth
import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJSON, writeJSON } from './lib/store.js';
import { shapeLike, cleanString, extraTemplates } from './lib/sanitize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// On Render, mount a persistent disk (e.g. at /var/data) and set DATA_DIR=/var/data,
// otherwise content, password and uploads are wiped on every restart/redeploy.
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const UPLOAD_DIR = process.env.DATA_DIR ? path.join(DATA_DIR, 'uploads') : path.join(__dirname, 'uploads');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');
const MSG_FILE = path.join(DATA_DIR, 'messages.json');
const DEFAULTS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'shared', 'default-content.json'), 'utf8'));
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');

const PORT = Number(process.env.PORT || 4000);
const IS_PROD = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || '';
const CLIENT_ORIGIN = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim());
const COOKIE = 'ia_admin';
const TOKEN_TTL_SECONDS = 2 * 60 * 60; // 2 hours

if (JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set to a random string of at least 32 characters (see .env.example).');
  process.exit(1);
}

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ---------- Auth bootstrap ----------
function loadAuth() {
  let auth = readJSON(AUTH_FILE, null);
  if (!auth) {
    const initial = process.env.ADMIN_PASSWORD;
    if (!initial || initial.length < 10) {
      console.error('No admin password set. Put ADMIN_PASSWORD (10+ chars) in .env for first run, or run `npm run set-password`.');
      process.exit(1);
    }
    auth = { hash: bcrypt.hashSync(initial, 12), tokenVersion: 1, updatedAt: new Date().toISOString() };
    writeJSON(AUTH_FILE, auth);
    console.log('Admin password initialised from ADMIN_PASSWORD. You can now remove it from .env.');
  }
  return auth;
}
let auth = loadAuth();

// ---------- Content helpers ----------
const schema = { ...DEFAULTS, ...Object.fromEntries(Object.entries(extraTemplates)) };
// keep defaults' stats array template but allow optional prefix on all items
schema.stats = extraTemplates.stats;

function getContent() {
  const stored = readJSON(CONTENT_FILE, null);
  return stored ? shapeLike(schema, { ...DEFAULTS, ...stored }) : DEFAULTS;
}

// ---------- App ----------
const app = express();
app.disable('x-powered-by');
// Number of proxies in front of the app. Render alone = 1; Vercel rewrite → Render = 2.
// Needed so rate limits count real visitor IPs instead of the proxy's IP.
const hops = parseInt(process.env.TRUST_PROXY || '0', 10);
app.set('trust proxy', Number.isFinite(hops) && hops > 0 ? hops : false);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        frameSrc: ['https://www.youtube-nocookie.com', 'https://www.youtube.com'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-site' },
  })
);
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many login attempts. Try again in 15 minutes.' } });
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 6, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many messages from this network. Please call us instead.' } });
const apiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false });
app.use('/api', apiLimiter);

// Reject cross-site state-changing requests (defence in depth alongside SameSite=Strict cookies)
app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin && !CLIENT_ORIGIN.includes(origin) && origin !== `${req.protocol}://${req.get('host')}`) {
    return res.status(403).json({ error: 'Cross-origin request blocked.' });
  }
  next();
});

function requireAdmin(req, res, next) {
  const token = req.cookies[COOKIE];
  if (!token) return res.status(401).json({ error: 'Please sign in.' });
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.v !== auth.tokenVersion) throw new Error('stale');
    next();
  } catch {
    res.clearCookie(COOKIE);
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}

function issueCookie(res) {
  const token = jwt.sign({ sub: 'admin', v: auth.tokenVersion }, JWT_SECRET, { algorithm: 'HS256', expiresIn: TOKEN_TTL_SECONDS });
  res.cookie(COOKIE, token, { httpOnly: true, secure: IS_PROD, sameSite: 'strict', maxAge: TOKEN_TTL_SECONDS * 1000, path: '/' });
}

// ---------- Public routes ----------
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/content', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(getContent());
});

app.post('/api/contact', contactLimiter, (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // honeypot field filled → silently drop bots
  const msg = {
    id: crypto.randomUUID(),
    name: cleanString(b.name, 120),
    phone: cleanString(b.phone, 30),
    email: cleanString(b.email, 160),
    company: cleanString(b.company, 160),
    interest: cleanString(b.interest, 120),
    message: cleanString(b.message, 3000),
    createdAt: new Date().toISOString(),
    read: false,
  };
  if (!msg.name || (!msg.phone && !msg.email) || !msg.message) {
    return res.status(400).json({ error: 'Please add your name, a phone number or email, and a message.' });
  }
  if (msg.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(msg.email)) return res.status(400).json({ error: 'That email address looks incomplete.' });
  const all = readJSON(MSG_FILE, []);
  all.unshift(msg);
  writeJSON(MSG_FILE, all.slice(0, 1000));
  res.json({ ok: true });
});

// ---------- Auth routes ----------
app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 200) : '';
  const ok = password && (await bcrypt.compare(password, auth.hash));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 400)); // slow down guessing
    return res.status(401).json({ error: 'Wrong password.' });
  }
  issueCookie(res);
  res.json({ ok: true, expiresIn: TOKEN_TTL_SECONDS });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAdmin, (_req, res) => res.json({ ok: true }));

app.post('/api/auth/password', requireAdmin, loginLimiter, async (req, res) => {
  const { current, next } = req.body || {};
  if (typeof current !== 'string' || !(await bcrypt.compare(current, auth.hash))) return res.status(401).json({ error: 'Current password is wrong.' });
  if (typeof next !== 'string' || next.length < 10 || next.length > 200) return res.status(400).json({ error: 'New password must be 10 to 200 characters.' });
  auth = { hash: await bcrypt.hash(next, 12), tokenVersion: auth.tokenVersion + 1, updatedAt: new Date().toISOString() };
  writeJSON(AUTH_FILE, auth); // bumping tokenVersion signs out every other session
  issueCookie(res);
  res.json({ ok: true });
});

// ---------- Admin content routes ----------
app.put('/api/content', requireAdmin, (req, res) => {
  const clean = shapeLike(schema, req.body);
  writeJSON(CONTENT_FILE, clean);
  res.json(clean);
});

app.post('/api/content/reset', requireAdmin, (_req, res) => {
  writeJSON(CONTENT_FILE, DEFAULTS);
  res.json(DEFAULTS);
});

app.get('/api/messages', requireAdmin, (_req, res) => res.json(readJSON(MSG_FILE, [])));

app.patch('/api/messages/:id', requireAdmin, (req, res) => {
  const all = readJSON(MSG_FILE, []);
  const m = all.find((x) => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Message not found.' });
  m.read = Boolean(req.body?.read);
  writeJSON(MSG_FILE, all);
  res.json(m);
});

app.delete('/api/messages/:id', requireAdmin, (req, res) => {
  writeJSON(MSG_FILE, readJSON(MSG_FILE, []).filter((x) => x.id !== req.params.id));
  res.json({ ok: true });
});

// ---------- Uploads (images only, magic-byte checked) ----------
const MAGIC = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP',
  'image/gif': (b) => b.slice(0, 3).toString() === 'GIF',
};
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

app.post('/api/upload', requireAdmin, upload.single('file'), (req, res) => {
  const f = req.file;
  if (!f || !MAGIC[f.mimetype] || !MAGIC[f.mimetype](f.buffer)) return res.status(400).json({ error: 'Upload a JPG, PNG, WEBP or GIF image under 5 MB.' });
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${EXT[f.mimetype]}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), f.buffer, { mode: 0o644 });
  res.json({ url: `/uploads/${name}` });
});

app.use('/uploads', express.static(UPLOAD_DIR, { dotfiles: 'deny', index: false, setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') }));

// ---------- Serve the built React site in production ----------
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { index: 'index.html' }));
  app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'Upload a JPG, PNG, WEBP or GIF image under 5 MB.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(PORT, () => console.log(`Infinity Automation API running on http://localhost:${PORT}`));
