// Password-protected admin for editing all website content.
import { useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icons.jsx';
import PanelArt, { ART_KINDS } from '../components/PanelArt.jsx';
import * as api from '../lib/api.js';

const uid = (p = 'id') => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || uid('item');

function Field({ label, value, onChange, type = 'text', rows, hint, id, ...rest }) {
  const fid = id || `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <label className="a-field" htmlFor={fid}>
      <span>{label}</span>
      {rows ? (
        <textarea id={fid} rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
      ) : (
        <input id={fid} type={type} value={value ?? ''} onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)} {...rest} />
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}

function ListField({ label, items, onChange, id }) {
  return (
    <Field
      id={id}
      label={label}
      rows={Math.max(3, items.length + 1)}
      value={items.join('\n')}
      onChange={(v) => onChange(v.split('\n').map((s) => s.trimStart()).filter((s, i, arr) => s || i === arr.length - 1))}
      hint="One item per line"
      onBlur={(e) => onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))}
    />
  );
}

function ImageField({ label, value, onChange, id }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setErr('');
    setBusy(true);
    try {
      onChange(await api.uploadImage(f));
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="a-field">
      <span>{label}</span>
      <div className="img-field">
        <div className="img-thumb">{value ? <img src={value} alt="" /> : <Icon name="image" size={28} />}</div>
        <div className="img-actions">
          <label className="btn btn-sm btn-ghost" htmlFor={id}>
            {busy ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
          </label>
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} hidden />
          {value && (
            <button type="button" className="btn btn-sm btn-ghost danger" onClick={() => onChange('')}>
              Remove
            </button>
          )}
          <small>JPG, PNG, WEBP or GIF, under 5 MB</small>
          {err && <small className="err">{err}</small>}
        </div>
      </div>
    </div>
  );
}

function ItemTools({ i, len, move, remove, confirmKey, setConfirm, confirm }) {
  return (
    <div className="item-tools">
      <button type="button" className="icon-btn sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
        <Icon name="up" size={16} />
      </button>
      <button type="button" className="icon-btn sm" disabled={i === len - 1} onClick={() => move(i, 1)} aria-label="Move down">
        <Icon name="down" size={16} />
      </button>
      {confirm === confirmKey ? (
        <span className="confirm">
          Delete?
          <button type="button" className="btn btn-sm danger" onClick={() => remove(i)}>
            Yes, delete
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>
            Keep
          </button>
        </span>
      ) : (
        <button type="button" className="icon-btn sm danger" onClick={() => setConfirm(confirmKey)} aria-label="Delete">
          <Icon name="trash" size={16} />
        </button>
      )}
    </div>
  );
}

function useList(draft, setDraft, key) {
  const items = key.split('.').reduce((o, k) => o[k], draft);
  const write = (next) => {
    const d = structuredClone(draft);
    const parts = key.split('.');
    let o = d;
    parts.slice(0, -1).forEach((k) => (o = o[k]));
    o[parts.at(-1)] = next;
    setDraft(d);
  };
  return {
    items,
    update: (i, patch) => write(items.map((it, j) => (j === i ? { ...it, ...patch } : it))),
    add: (item) => write([...items, item]),
    remove: (i) => write(items.filter((_, j) => j !== i)),
    move: (i, dir) => {
      const n = [...items];
      [n[i], n[i + dir]] = [n[i + dir], n[i]];
      write(n);
    },
  };
}

function Login({ onDone }) {
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.login(pw);
      onDone();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="admin-login">
      <form onSubmit={submit} className="login-card">
        <span className="login-icon">
          <Icon name="lock" size={28} />
        </span>
        <h1>Admin sign in</h1>
        <p>Enter the admin password to edit the website.</p>
        <label className="a-field" htmlFor="admin-password">
          <span>Password</span>
          <div className="pw-row">
            <input id="admin-password" type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus required />
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShow(!show)}>
              {show ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>
        {err && <p className="form-status error">{err}</p>}
        <button className="btn btn-primary" disabled={busy || !pw}>
          {busy ? 'Checking…' : 'Sign in'}
        </button>
        {api.isDemo() && (
          <p className="demo-note">
            Preview mode: no server is connected, so changes stay in this browser. Password: <code>{api.DEMO_PASSWORD}</code>
          </p>
        )}
        <a href="#home" className="back">
          ← Back to website
        </a>
      </form>
    </section>
  );
}

const TABS = [
  ['inbox', 'Inbox'],
  ['company', 'Company'],
  ['home', 'Home page'],
  ['about', 'About & founder'],
  ['products', 'Products'],
  ['services', 'Services'],
  ['process', 'Process & industries'],
  ['media', 'Videos & gallery'],
  ['security', 'Security'],
];

function Inbox() {
  const [msgs, setMsgs] = useState(null);
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(null);
  const load = () =>
    api
      .getMessages()
      .then(setMsgs)
      .catch((e) => setErr(e.message));
  useEffect(() => {
    load();
  }, []);
  if (err) return <p className="form-status error">{err}</p>;
  if (!msgs) return <p className="muted">Loading messages…</p>;
  if (!msgs.length) return <div className="a-empty">No enquiries yet. Messages sent from the Contact page appear here.</div>;
  return (
    <div className="inbox">
      {msgs.map((m) => (
        <article key={m.id} className={`msg ${m.read ? 'read' : ''}`}>
          <header>
            <div>
              <strong>{m.name}</strong> {m.company && <span className="muted">· {m.company}</span>}
              <div className="mono small">
                {m.phone} {m.email && `· ${m.email}`}
              </div>
            </div>
            <time className="mono small">{new Date(m.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time>
          </header>
          {m.interest && <span className="chip static">{m.interest}</span>}
          <p>{m.message}</p>
          <footer>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={async () => {
                await api.setMessageRead(m.id, !m.read);
                load();
              }}
            >
              {m.read ? 'Mark unread' : 'Mark read'}
            </button>
            {confirm === m.id ? (
              <>
                <button
                  type="button"
                  className="btn btn-sm danger"
                  onClick={async () => {
                    await api.deleteMessage(m.id);
                    setConfirm(null);
                    load();
                  }}
                >
                  Yes, delete
                </button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>
                  Keep
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-sm btn-ghost danger" onClick={() => setConfirm(m.id)}>
                Delete
              </button>
            )}
          </footer>
        </article>
      ))}
    </div>
  );
}

function Security({ onReset }) {
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [msg, setMsg] = useState({ t: '', m: '' });
  const [confirmReset, setConfirmReset] = useState(false);
  const strength = useMemo(() => {
    let s = 0;
    if (next.length >= 10) s++;
    if (next.length >= 14) s++;
    if (/[A-Z]/.test(next) && /[a-z]/.test(next)) s++;
    if (/\d/.test(next)) s++;
    if (/[^A-Za-z0-9]/.test(next)) s++;
    return s;
  }, [next]);
  const submit = async (e) => {
    e.preventDefault();
    if (next.length < 10) return setMsg({ t: 'error', m: 'New password must be at least 10 characters.' });
    if (next !== again) return setMsg({ t: 'error', m: 'The two new passwords do not match.' });
    try {
      await api.changePassword(cur, next);
      setMsg({ t: 'sent', m: 'Password changed. Other signed-in devices have been signed out.' });
      setCur('');
      setNext('');
      setAgain('');
    } catch (x) {
      setMsg({ t: 'error', m: x.message });
    }
  };
  return (
    <div className="a-stack">
      <form className="a-card" onSubmit={submit}>
        <h3>Change admin password</h3>
        <Field id="pw-cur" label="Current password" type="password" value={cur} onChange={setCur} autoComplete="current-password" />
        <Field id="pw-new" label="New password" type="password" value={next} onChange={setNext} autoComplete="new-password" hint="At least 10 characters. Mix letters, numbers and symbols." />
        <div className="meter" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i < strength ? `on s${strength}` : ''} />
          ))}
        </div>
        <Field id="pw-again" label="Repeat new password" type="password" value={again} onChange={setAgain} autoComplete="new-password" />
        <button className="btn btn-primary">Change password</button>
        {msg.m && <p className={`form-status ${msg.t}`}>{msg.m}</p>}
      </form>
      <div className="a-card">
        <h3>How the admin is protected</h3>
        <ul className="sec-list">
          <li><Icon name="check" size={16} /> Password stored only as a bcrypt hash (cost 12)</li>
          <li><Icon name="check" size={16} /> Session in an HttpOnly, SameSite=Strict cookie, expires after 2 hours</li>
          <li><Icon name="check" size={16} /> 8 login attempts per 15 minutes per network</li>
          <li><Icon name="check" size={16} /> Every save is validated and cleaned on the server</li>
          <li><Icon name="check" size={16} /> Uploads checked by file signature, images only, 5 MB max</li>
          <li><Icon name="check" size={16} /> Changing the password signs out all other sessions</li>
        </ul>
      </div>
      <div className="a-card">
        <h3>Restore original content</h3>
        <p className="muted">Replaces all text, products and services with the starting content. Uploaded images stay on the server.</p>
        {confirmReset ? (
          <div className="row">
            <button type="button" className="btn btn-sm danger" onClick={onReset}>
              Yes, restore everything
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-sm btn-ghost danger" onClick={() => setConfirmReset(true)}>
            Restore original content
          </button>
        )}
      </div>
    </div>
  );
}

function Editor({ content, setContent, onLogout }) {
  const [tab, setTab] = useState('inbox');
  const [draft, setDraft] = useState(() => structuredClone(content));
  const [save, setSave] = useState({ state: 'idle', msg: '' });
  const [confirm, setConfirm] = useState(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(content);

  useEffect(() => {
    const warn = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (path, value) => {
    const d = structuredClone(draft);
    const parts = path.split('.');
    let o = d;
    parts.slice(0, -1).forEach((k) => (o = o[k]));
    o[parts.at(-1)] = value;
    setDraft(d);
  };
  const doSave = async () => {
    setSave({ state: 'saving', msg: '' });
    try {
      const saved = await api.saveContent(draft);
      setContent(saved);
      setDraft(structuredClone(saved));
      setSave({ state: 'saved', msg: 'Published. The website now shows your changes.' });
      setTimeout(() => setSave((s) => (s.state === 'saved' ? { state: 'idle', msg: '' } : s)), 3500);
    } catch (e) {
      if (e.status === 401) onLogout(true);
      setSave({ state: 'error', msg: e.message });
    }
  };
  const doReset = async () => {
    const fresh = await api.resetContent();
    setContent(fresh);
    setDraft(structuredClone(fresh));
    setSave({ state: 'saved', msg: 'Original content restored.' });
  };

  const products = useList(draft, setDraft, 'products');
  const services = useList(draft, setDraft, 'services');
  const stats = useList(draft, setDraft, 'stats');
  const values = useList(draft, setDraft, 'about.values');
  const process = useList(draft, setDraft, 'process');
  const videos = useList(draft, setDraft, 'videos');
  const gallery = useList(draft, setDraft, 'gallery');
  const c = draft.company;

  return (
    <div className="admin">
      <aside className="admin-side">
        <div className="admin-brand">
          <Icon name="lock" size={18} /> Admin
          {api.isDemo() && <span className="chip static">Preview</span>}
        </div>
        <nav aria-label="Admin sections">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="admin-side-foot">
          <a href="#home" className="btn btn-sm btn-ghost">
            View website
          </a>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => onLogout()}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <div className="admin-bar">
          <h1>{TABS.find((t) => t[0] === tab)[1]}</h1>
          {tab !== 'inbox' && tab !== 'security' && (
            <div className="save-zone">
              {save.msg && <span className={`form-status ${save.state}`}>{save.msg}</span>}
              {dirty && save.state !== 'saving' && <span className="dirty">Unsaved changes</span>}
              {dirty && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDraft(structuredClone(content))}>
                  Discard
                </button>
              )}
              <button type="button" className="btn btn-sm btn-primary" disabled={!dirty || save.state === 'saving'} onClick={doSave}>
                {save.state === 'saving' ? 'Publishing…' : 'Publish changes'}
              </button>
            </div>
          )}
        </div>
        {api.isDemo() && tab !== 'security' && <p className="demo-note">Preview mode: changes save in this browser only. Connect the server (see README) to publish for everyone.</p>}

        {tab === 'inbox' && <Inbox />}

        {tab === 'company' && (
          <div className="a-card a-grid">
            <Field label="Company name" value={c.name} onChange={(v) => set('company.name', v)} />
            <Field label="Tagline" value={c.tagline} onChange={(v) => set('company.tagline', v)} />
            <Field label="Phone (for calling, with +91)" value={c.phone} onChange={(v) => set('company.phone', v)} />
            <Field label="Phone as shown on site" value={c.phoneDisplay} onChange={(v) => set('company.phoneDisplay', v)} />
            <Field label="WhatsApp number (digits only, with 91)" value={c.whatsapp} onChange={(v) => set('company.whatsapp', v.replace(/\D/g, ''))} />
            <Field label="Email" type="email" value={c.email} onChange={(v) => set('company.email', v)} />
            <Field label="Address" rows={2} value={c.address} onChange={(v) => set('company.address', v)} hint="Leave empty to hide" />
            <Field label="Working hours" value={c.hours} onChange={(v) => set('company.hours', v)} />
            <Field label="Google Maps / Business link" value={c.mapUrl} onChange={(v) => set('company.mapUrl', v)} />
            <Field label="YouTube channel link" value={c.youtubeChannel} onChange={(v) => set('company.youtubeChannel', v)} />
            <Field label="Instagram link" value={c.instagram} onChange={(v) => set('company.instagram', v)} />
            <Field label="LinkedIn link" value={c.linkedin} onChange={(v) => set('company.linkedin', v)} />
          </div>
        )}

        {tab === 'home' && (
          <div className="a-stack">
            <div className="a-card a-grid">
              <h3 className="span2">Hero section</h3>
              <Field label="Small label above headline" value={draft.hero.eyebrow} onChange={(v) => set('hero.eyebrow', v)} />
              <Field label="Headline" value={draft.hero.title} onChange={(v) => set('hero.title', v)} />
              <Field label="Intro paragraph" rows={3} value={draft.hero.subtitle} onChange={(v) => set('hero.subtitle', v)} />
              <ListField id="hero-words" label="Typing words after “We build”" items={draft.hero.rotatingWords} onChange={(v) => set('hero.rotatingWords', v)} />
              <Field label="Main button text" value={draft.hero.primaryCta} onChange={(v) => set('hero.primaryCta', v)} />
              <Field label="Second button text" value={draft.hero.secondaryCta} onChange={(v) => set('hero.secondaryCta', v)} />
            </div>
            <div className="a-card">
              <h3>Counter strip</h3>
              {stats.items.map((s, i) => (
                <div className="a-item a-grid4" key={i}>
                  <Field id={`st-p-${i}`} label="Before" value={s.prefix} onChange={(v) => stats.update(i, { prefix: v })} />
                  <Field id={`st-v-${i}`} label="Number" type="number" value={s.value} onChange={(v) => stats.update(i, { value: v })} />
                  <Field id={`st-s-${i}`} label="After" value={s.suffix} onChange={(v) => stats.update(i, { suffix: v })} />
                  <Field id={`st-l-${i}`} label="Label" value={s.label} onChange={(v) => stats.update(i, { label: v })} />
                  <ItemTools i={i} len={stats.items.length} move={stats.move} remove={stats.remove} confirmKey={`st${i}`} confirm={confirm} setConfirm={setConfirm} />
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => stats.add({ value: 0, prefix: '', suffix: '+', label: 'New counter' })}>
                <Icon name="plus" size={16} /> Add counter
              </button>
            </div>
          </div>
        )}

        {tab === 'about' && (
          <div className="a-stack">
            <div className="a-card a-grid">
              <h3 className="span2">Founder</h3>
              <Field label="Name" value={draft.about.founder.name} onChange={(v) => set('about.founder.name', v)} />
              <Field label="Role" value={draft.about.founder.role} onChange={(v) => set('about.founder.role', v)} />
              <Field label="Bio" rows={4} value={draft.about.founder.bio} onChange={(v) => set('about.founder.bio', v)} />
              <Field label="Quote" rows={2} value={draft.about.founder.quote} onChange={(v) => set('about.founder.quote', v)} />
              <ImageField id="founder-photo" label="Founder photo" value={draft.about.founder.photo} onChange={(v) => set('about.founder.photo', v)} />
            </div>
            <div className="a-card a-grid">
              <h3 className="span2">Company story</h3>
              <Field label="About page headline" value={draft.about.heading} onChange={(v) => set('about.heading', v)} />
              <Field label="Story" rows={5} value={draft.about.story} onChange={(v) => set('about.story', v)} />
              <Field label="Scroll-lit statement" rows={3} value={draft.about.scrollStatement} onChange={(v) => set('about.scrollStatement', v)} hint="Words light up as visitors scroll" />
              <Field label="Mission" rows={3} value={draft.about.mission} onChange={(v) => set('about.mission', v)} />
              <Field label="Vision" rows={3} value={draft.about.vision} onChange={(v) => set('about.vision', v)} />
            </div>
            <div className="a-card">
              <h3>Values</h3>
              {values.items.map((v, i) => (
                <div className="a-item a-grid" key={i}>
                  <Field id={`va-t-${i}`} label="Title" value={v.title} onChange={(x) => values.update(i, { title: x })} />
                  <Field id={`va-x-${i}`} label="Text" value={v.text} onChange={(x) => values.update(i, { text: x })} />
                  <ItemTools i={i} len={values.items.length} move={values.move} remove={values.remove} confirmKey={`va${i}`} confirm={confirm} setConfirm={setConfirm} />
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => values.add({ title: 'New value', text: '' })}>
                <Icon name="plus" size={16} /> Add value
              </button>
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="a-stack">
            {products.items.map((p, i) => (
              <details className="a-card a-item-card" key={p.id} open={i === 0}>
                <summary>
                  <span className="sum-thumb">{p.image ? <img src={p.image} alt="" /> : <PanelArt kind={p.art} />}</span>
                  <span>
                    <strong>{p.name || 'Untitled product'}</strong>
                    <small className="muted">{p.category}</small>
                  </span>
                  {p.featured && <span className="chip static">On home page</span>}
                </summary>
                <div className="a-grid">
                  <Field id={`p-n-${i}`} label="Name" value={p.name} onChange={(v) => products.update(i, { name: v })} />
                  <Field id={`p-c-${i}`} label="Category" value={p.category} onChange={(v) => products.update(i, { category: v })} hint="Products with the same category are grouped in filters" />
                  <Field id={`p-s-${i}`} label="Short summary (cards)" rows={2} value={p.summary} onChange={(v) => products.update(i, { summary: v })} />
                  <Field id={`p-d-${i}`} label="Full description (detail page)" rows={4} value={p.description} onChange={(v) => products.update(i, { description: v })} />
                  <ListField id={`p-sp-${i}`} label="Features / specs" items={p.specs} onChange={(v) => products.update(i, { specs: v })} />
                  <ImageField id={`p-img-${i}`} label="Product photo" value={p.image} onChange={(v) => products.update(i, { image: v })} />
                  <label className="a-field" htmlFor={`p-art-${i}`}>
                    <span>Illustration when no photo</span>
                    <select id={`p-art-${i}`} value={p.art} onChange={(e) => products.update(i, { art: e.target.value })}>
                      {ART_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {k.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="a-check" htmlFor={`p-f-${i}`}>
                    <input id={`p-f-${i}`} type="checkbox" checked={p.featured} onChange={(e) => products.update(i, { featured: e.target.checked })} /> Show on home page
                  </label>
                </div>
                <ItemTools i={i} len={products.items.length} move={products.move} remove={products.remove} confirmKey={`p${i}`} confirm={confirm} setConfirm={setConfirm} />
              </details>
            ))}
            <button type="button" className="btn btn-ghost" onClick={() => products.add({ id: slug(uid('product')), name: 'New product', category: 'Control Panels', art: 'plc', image: '', summary: '', description: '', specs: [], featured: false })}>
              <Icon name="plus" size={16} /> Add product
            </button>
          </div>
        )}

        {tab === 'services' && (
          <div className="a-stack">
            {services.items.map((s, i) => (
              <div className="a-card a-item" key={s.id}>
                <div className="a-grid">
                  <Field id={`s-t-${i}`} label="Service name" value={s.title} onChange={(v) => services.update(i, { title: v })} />
                  <label className="a-field" htmlFor={`s-i-${i}`}>
                    <span>Icon</span>
                    <select id={`s-i-${i}`} value={s.icon} onChange={(e) => services.update(i, { icon: e.target.value })}>
                      {['visit', 'design', 'code', 'bolt', 'retrofit', 'support'].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <Field id={`s-x-${i}`} label="Description" rows={3} value={s.text} onChange={(v) => services.update(i, { text: v })} />
                </div>
                <ItemTools i={i} len={services.items.length} move={services.move} remove={services.remove} confirmKey={`s${i}`} confirm={confirm} setConfirm={setConfirm} />
              </div>
            ))}
            <button type="button" className="btn btn-ghost" onClick={() => services.add({ id: uid('svc'), title: 'New service', icon: 'support', text: '' })}>
              <Icon name="plus" size={16} /> Add service
            </button>
          </div>
        )}

        {tab === 'process' && (
          <div className="a-stack">
            <div className="a-card">
              <h3>Project steps (shown in order)</h3>
              {process.items.map((s, i) => (
                <div className="a-item a-grid" key={i}>
                  <Field id={`pr-t-${i}`} label={`Step ${i + 1}`} value={s.title} onChange={(v) => process.update(i, { title: v })} />
                  <Field id={`pr-x-${i}`} label="Text" value={s.text} onChange={(v) => process.update(i, { text: v })} />
                  <ItemTools i={i} len={process.items.length} move={process.move} remove={process.remove} confirmKey={`pr${i}`} confirm={confirm} setConfirm={setConfirm} />
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => process.add({ title: 'New step', text: '' })}>
                <Icon name="plus" size={16} /> Add step
              </button>
            </div>
            <div className="a-card">
              <ListField id="industries" label="Industries we serve (scrolling strip)" items={draft.industries} onChange={(v) => set('industries', v)} />
            </div>
          </div>
        )}

        {tab === 'media' && (
          <div className="a-stack">
            <div className="a-card">
              <h3>YouTube videos</h3>
              <p className="muted">Paste any YouTube or Shorts link.</p>
              {videos.items.map((v, i) => (
                <div className="a-item a-grid" key={v.id}>
                  <Field id={`v-u-${i}`} label="YouTube link" value={v.url} onChange={(x) => videos.update(i, { url: x })} hint={api.youtubeId(v.url) ? `Video ID ${api.youtubeId(v.url)}` : 'Not a recognised YouTube link yet'} />
                  <Field id={`v-t-${i}`} label="Title" value={v.title} onChange={(x) => videos.update(i, { title: x })} />
                  <ItemTools i={i} len={videos.items.length} move={videos.move} remove={videos.remove} confirmKey={`v${i}`} confirm={confirm} setConfirm={setConfirm} />
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => videos.add({ id: uid('v'), url: '', title: 'New video' })}>
                <Icon name="plus" size={16} /> Add video
              </button>
            </div>
            <div className="a-card">
              <h3>Photo gallery (About page)</h3>
              <div className="gallery-admin">
                {gallery.items.map((g, i) => (
                  <div className="a-item" key={g.id}>
                    <ImageField id={`g-${i}`} label={`Photo ${i + 1}`} value={g.src} onChange={(x) => gallery.update(i, { src: x })} />
                    <Field id={`g-c-${i}`} label="Caption" value={g.caption} onChange={(x) => gallery.update(i, { caption: x })} />
                    <ItemTools i={i} len={gallery.items.length} move={gallery.move} remove={gallery.remove} confirmKey={`g${i}`} confirm={confirm} setConfirm={setConfirm} />
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => gallery.add({ id: uid('g'), src: '', caption: '' })}>
                <Icon name="plus" size={16} /> Add photo
              </button>
            </div>
          </div>
        )}

        {tab === 'security' && <Security onReset={doReset} />}
      </div>
    </div>
  );
}

export default function Admin({ content, setContent }) {
  const [authed, setAuthed] = useState(null);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    api.checkSession().then(setAuthed);
  }, []);
  if (authed === null) return <section className="admin-login"><p className="muted">Checking session…</p></section>;
  if (!authed)
    return (
      <>
        {expired && <p className="form-status error center">Your session expired after 2 hours. Sign in again, then redo any changes you had not published.</p>}
        <Login onDone={() => setAuthed(true)} />
      </>
    );
  return (
    <Editor
      content={content}
      setContent={setContent}
      onLogout={async (exp) => {
        if (!exp) await api.logout();
        setExpired(Boolean(exp));
        setAuthed(false);
      }}
    />
  );
}
