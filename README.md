# Infinity Automation Website

React website (Home, About, Products, Product detail, Services, Contact) with a
password-protected admin panel and a secured Node/Express API.

```
infinity-automation/
├── client/                React + Vite website and admin panel
├── server/                Express API (auth, content, uploads, contact inbox)
└── shared/default-content.json   Starting text, products and services
```

## 1. Run it on your computer

Needs Node.js 18 or newer.

```bash
npm run install:all
cp server/.env.example server/.env
```

Open `server/.env` and fill in:

- `JWT_SECRET`: a long random string. Generate one with
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_PASSWORD`: your first admin password (10+ characters)

Then, in two terminals:

```bash
npm run dev:server     # API on http://localhost:4000
npm run dev:client     # Website on http://localhost:5173
```

Open http://localhost:5173. The admin panel is at **http://localhost:5173/#admin**
(there is also a small "Admin" link in the footer).

After the first start the password is saved as a bcrypt hash in
`server/data/auth.json`, so you can delete `ADMIN_PASSWORD` from `.env`.

## 2. Put it online (one server)

```bash
npm run build                      # builds client/dist
cd server && NODE_ENV=production npm start
```

In production the Express server also serves the website, so one Node app
hosts everything (Render, Railway, a VPS with PM2, Hostinger VPS, etc.).

Production `.env`:

```
NODE_ENV=production
JWT_SECRET=<long random string>
CLIENT_ORIGIN=https://www.yourdomain.com
TRUST_PROXY=1          # when behind Nginx / a hosting proxy
```

Use **HTTPS** (Let's Encrypt / your host's SSL). The admin cookie is only sent
over HTTPS in production.

Keep `server/data/` and `server/uploads/` on persistent storage, because they hold
your content, messages and uploaded photos. Back them up.

## Deploy: frontend on Vercel + backend on Render

The frontend talks to the backend through a **Vercel rewrite**, so the browser
only ever sees `infinityautomation.tech`. This keeps the secure login cookie
working; browsers block cookies set by a different domain such as onrender.com.

### Render (backend)
- New → Web Service → your repo
- Root Directory: `server` · Build: `npm install` · Start: `npm start`
- Environment variables:
  - `NODE_ENV=production`
  - `JWT_SECRET=` long random string
  - `ADMIN_PASSWORD=` your password (first run only)
  - `CLIENT_ORIGIN=https://www.infinityautomation.tech,https://infinityautomation.tech`
  - `TRUST_PROXY=2`
  - `DATA_DIR=/var/data`
- Add a **Disk** (Settings → Disks), mount path `/var/data`, 1 GB.
  Without a disk, Render wipes your edits, password and photos on every restart.
  Disks need a paid instance (Starter).
- Check `https://YOUR-RENDER-APP.onrender.com/api/health` returns `{"ok":true}`.

### Vercel (frontend)
- Root Directory: `client` · Framework: Vite · Output: `dist`
- Edit `client/vercel.json` and replace `YOUR-RENDER-APP.onrender.com`
  with your real Render address (both lines), then push.
- Do **not** set `VITE_API_URL`. Leave it empty so requests go through `/api`.
  If you added it earlier, delete it and redeploy.
- Check `https://www.infinityautomation.tech/api/health` returns `{"ok":true}`.

## 3. Using the admin panel

| Tab | What you can change |
|---|---|
| Inbox | Enquiries from the Contact form: mark read, delete |
| Company | Name, phone, WhatsApp, email, address, hours, Google Maps and social links |
| Home page | Headline, typing words, intro, buttons, counter strip |
| About & founder | Founder photo, name, bio, quote, story, mission, vision, values |
| Products | Add, edit, reorder, delete; upload photos; choose what shows on the home page |
| Services | Add, edit, reorder, delete |
| Process & industries | Project steps and the scrolling industries strip |
| Videos & gallery | YouTube / Shorts links, photo gallery |
| Security | Change password, restore original content |

Click **Publish changes** to make edits live.

Forgot the password? On the server run:
`cd server && npm run set-password -- "NewStrongPassword#2026"`

## 4. Security built in

- Password stored only as a bcrypt hash (cost 12), never in plain text
- Session in an HttpOnly, SameSite=Strict, Secure (in production) cookie, 2-hour expiry
- JWT signed with HS256; changing the password signs out every other session
- Login limited to 8 attempts per 15 minutes per IP; contact form limited to 6 per hour
- Helmet security headers with a strict Content-Security-Policy
- Cross-origin write requests rejected (Origin check plus SameSite cookie)
- All admin input reshaped to the content schema: unknown fields dropped,
  text length-capped, only http(s) or `/uploads/` URLs allowed
- Uploads: JPG/PNG/WEBP/GIF only, checked by file signature, 5 MB max, random file names
- Contact form honeypot field to catch bots
- JSON data written atomically, so a crash cannot leave a half-written file

## 5. Preview build

`npm --prefix client run build:preview` makes a single self-contained HTML file
that runs without the server. In that mode edits save in the browser only, and the
demo admin password is `infinity-demo`. The real site always uses the server
password.
