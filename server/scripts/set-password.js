// Usage: npm run set-password -- "your-new-strong-password"
// Resets the admin password and signs out all existing sessions.
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJSON, writeJSON } from '../lib/store.js';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'auth.json');
const pwd = process.argv[2];
if (!pwd || pwd.length < 10) {
  console.error('Give a password of at least 10 characters: npm run set-password -- "MyStrongPass#2026"');
  process.exit(1);
}
const prev = readJSON(file, { tokenVersion: 0 });
writeJSON(file, { hash: bcrypt.hashSync(pwd, 12), tokenVersion: (prev.tokenVersion || 0) + 1, updatedAt: new Date().toISOString() });
console.log('Admin password updated. All existing admin sessions are signed out.');
