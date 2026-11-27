// About, Products, Product detail, Services and Contact pages.
import { useState } from 'react';
import Icon from '../components/Icons.jsx';
import PanelArt from '../components/PanelArt.jsx';
import { ScrollWords, TiltCard, SplitHeading, CopyButton } from '../components/Interactive.jsx';
import { SectionHead, ProductCard, ServiceCard, Marquee, CtaBand, VideoCard } from '../components/Blocks.jsx';
import { sendMessage, isDemo } from '../lib/api.js';

function PageHero({ eyebrow, title, text, art }) {
  return (
    <section className="page-hero">
      <div className="hero-grid-bg" aria-hidden="true" />
      <div className="wrap page-hero-inner">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          {/* <SplitHeading as="h1" text={title} /> */}
          {text && <p>{text}</p>}
        </div>
        {art && (
          <div className="page-hero-art" aria-hidden="true">
            <PanelArt kind={art} />
          </div>
        )}
      </div>
    </section>
  );
}

export function About({ content }) {
  const a = content.about;
  const f = a.founder;
  return (
    <>
      <PageHero eyebrow="About us" title={a.heading} text={content.company.tagline} art="pcc" />
      <section className="section">
        <div className="wrap about-grid">
          <div className="reveal">
            <span className="eyebrow">Our story</span>
            <p className="lead">{a.story}</p>
          </div>
          <div className="mv">
            <TiltCard className="mv-card reveal" max={5}>
              <span className="mono mv-label">Mission</span>
              <p>{a.mission}</p>
            </TiltCard>
            <TiltCard className="mv-card reveal" max={5}>
              <span className="mono mv-label">Vision</span>
              <p>{a.vision}</p>
            </TiltCard>
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="wrap founder">
          <TiltCard className="founder-photo reveal" max={8}>
            {f.photo ? (
              <img src={f.photo} alt={f.name} />
            ) : (
              <div className="founder-placeholder">
                <span>{f.name.split(' ').map((x) => x[0]).join('')}</span>
              </div>
            )}
          </TiltCard>
          <div className="founder-copy reveal">
            <span className="eyebrow">Founder</span>
            <h2>{f.name}</h2>
            <p className="founder-role">{f.role}</p>
            <p>{f.bio}</p>
            <blockquote>“{f.quote}”</blockquote>
            <p className="founder-contact">
              <Icon name="phone" size={16} /> <span className="mono">{content.company.phoneDisplay || content.company.phone}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <ScrollWords text={a.scrollStatement} className="big" />
        </div>
      </section>

      <section className="section alt">
        <div className="wrap">
          <SectionHead eyebrow="What we stand for" title="How we work" />
          <div className="values-grid">
            {a.values.map((v, i) => (
              <TiltCard key={i} className="value-card reveal" max={6}>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>
      {content.gallery.filter((g) => g.src).length > 0 && (
        <section className="section">
          <div className="wrap">
            <SectionHead eyebrow="Gallery" title="From our workshop and sites" />
            <div className="gallery">
              {content.gallery
                .filter((g) => g.src)
                .map((g) => (
                  <figure key={g.id} className="reveal">
                    <img src={g.src} alt={g.caption || 'Project photo'} loading="lazy" />
                    {g.caption && <figcaption>{g.caption}</figcaption>}
                  </figure>
                ))}
            </div>
          </div>
        </section>
      )}
      <Marquee items={content.industries} />
      <CtaBand content={content} />
    </>
  );
}

export function Products({ content }) {
  const cats = ['All', ...new Set(content.products.map((p) => p.category))];
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const list = content.products.filter((p) => (cat === 'All' || p.category === cat) && (p.name + p.summary + p.specs.join(' ')).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHero eyebrow="Products" title="Panels and industrial electronics" text="Built to your load list and drawings, or supplied as components for your own builds." art="mcc" />
      <section className="section">
        <div className="wrap">
          <div className="filters">
            <div className="filter-chips" role="group" aria-label="Filter by category">
              {cats.map((c) => (
                <button key={c} type="button" className={c === cat ? 'on' : ''} aria-pressed={c === cat} onClick={() => setCat(c)}>
                  {c}
                </button>
              ))}
            </div>
            <label className="search">
              <span className="sr">Search products</span>
              <input id="product-search" type="search" placeholder="Search panels, specs…" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
          <div className="product-grid wide">
            {list.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
          {!list.length && <p className="empty">No products match “{q}”. Try another word or clear the filter.</p>}
        </div>
      </section>
      <CtaBand content={content} />
    </>
  );
}

export function ProductDetail({ content, id }) {
  const p = content.products.find((x) => x.id === id);
  if (!p) {
    return (
      <section className="section">
        <div className="wrap empty">
          <h2>Product not found</h2>
          <p>
            It may have been renamed. <a href="#products">See all products</a>.
          </p>
        </div>
      </section>
    );
  }
  const others = content.products.filter((x) => x.id !== id).slice(0, 3);
  return (
    <>
      <section className="page-hero detail">
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="wrap detail-grid">
          <TiltCard className="detail-visual" max={8}>
            {p.image ? <img src={p.image} alt={p.name} /> : <PanelArt kind={p.art} title={p.name} />}
          </TiltCard>
          <div className="detail-copy">
            <a href="#products" className="back">
              ← All products
            </a>
            <span className="eyebrow">{p.category}</span>
            <h1>{p.name}</h1>
            <p className="lead">{p.description}</p>
            <h2 className="mono specs-h">Key features</h2>
            <ul className="detail-specs">
              {p.specs.map((s) => (
                <li key={s}>
                  <Icon name="check" size={16} /> {s}
                </li>
              ))}
            </ul>
            <div className="hero-ctas">
              <a href={`#contact`} className="btn btn-primary" onClick={() => sessionStorageSet('ia-interest', p.name)}>
                Ask for a quote <Icon name="arrow" size={18} />
              </a>
              <span className="cta-phone">
                <Icon name="phone" size={18} /> <span className="mono">{content.company.phoneDisplay}</span>
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <SectionHead eyebrow="More from us" title="Related products" />
          <div className="product-grid">
            {others.map((o) => (
              <ProductCard key={o.id} p={o} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function sessionStorageSet(k, v) {
  try {
    sessionStorage.setItem(k, v);
  } catch {}
}
function sessionStorageGet(k) {
  try {
    return sessionStorage.getItem(k) || '';
  } catch {
    return '';
  }
}

export function Services({ content }) {
  return (
    <>
      <PageHero eyebrow="Services" title="Support from drawing board to shop floor" text="Our engineers handle design, programming, installation and the on-site technical visits that keep machines running." art="vfd" />
      <section className="section">
        <div className="wrap">
          <div className="service-grid">
            {content.services.map((s, i) => (
              <ServiceCard key={s.id} s={s} index={i} />
            ))}
          </div>
        </div>
      </section>
      <section className="section alt">
        <div className="wrap visit-band reveal">
          <div>
            <span className="eyebrow">On-site technical visit</span>
            <h2>Breakdown or new requirement? We come to you.</h2>
            <p>Share your location and the problem. An engineer visits with test equipment, finds the fault or measures up the job, and gives you a written report and estimate.</p>
            <ul className="detail-specs">
              <li>
                <Icon name="check" size={16} /> Fault finding on PLC, MCC and drive panels
              </li>
              <li>
                <Icon name="check" size={16} /> Load survey for new panels
              </li>
              <li>
                <Icon name="check" size={16} /> Preventive maintenance and thermal checks
              </li>
            </ul>
            <a href="#contact" className="btn btn-primary">
              Book a visit <Icon name="arrow" size={18} />
            </a>
          </div>
          <div className="visit-art" aria-hidden="true">
            <PanelArt kind="material" />
          </div>
        </div>
      </section>
      {content.videos.length > 0 && (
        <section className="section">
          <div className="wrap">
            <SectionHead eyebrow="Watch" title="Work in progress" />
            <div className="video-grid">
              {content.videos.map((v) => (
                <VideoCard key={v.id} v={v} />
              ))}
            </div>
          </div>
        </section>
      )}
      <CtaBand content={content} />
    </>
  );
}

export function Contact({ content }) {
  const c = content.company;
  const interests = [...content.products.map((p) => p.name), ...content.services.map((s) => s.title), 'Something else'];
  const [form, setForm] = useState({ name: '', phone: '', email: '', company: '', interest: sessionStorageGet('ia-interest') || interests[0], message: '', website: '' });
  const [status, setStatus] = useState({ state: 'idle', msg: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || (!form.phone.trim() && !form.email.trim()) || !form.message.trim()) {
      setStatus({ state: 'error', msg: 'Please add your name, a phone number or email, and a short message.' });
      return;
    }
    setStatus({ state: 'sending', msg: '' });
    try {
      await sendMessage(form);
      setStatus({ state: 'sent', msg: isDemo() ? 'Message saved. This preview stores it in your browser; the live site sends it to the admin inbox.' : 'Thank you. We will call you back within one working day.' });
      setForm({ ...form, message: '' });
    } catch (err) {
      setStatus({ state: 'error', msg: err.message });
    }
  };
  const waText = encodeURIComponent(`Hello ${c.name}, I am interested in ${form.interest}.`);
  return (
    <>
      <PageHero eyebrow="Contact us" title="Let’s talk about your panel" text="Call, message on WhatsApp or send the form. We usually reply the same working day." />
      <section className="section">
        <div className="wrap contact-grid">
          <div className="contact-cards">
            <TiltCard className="contact-card reveal" max={6}>
              <Icon name="phone" size={24} />
              <h3>Call us</h3>
              <p className="mono big-num" id={`copy-${(c.phoneDisplay || c.phone).replace(/\W/g, '')}`}>
                {c.phoneDisplay || c.phone}
              </p>
              <div className="row">
                <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="btn btn-sm btn-ghost">
                  Call
                </a>
                <CopyButton text={c.phoneDisplay || c.phone} className="btn btn-sm btn-ghost" label="Copy number" />
              </div>
            </TiltCard>
            {c.whatsapp && (
              <TiltCard className="contact-card reveal" max={6}>
                <Icon name="whatsapp" size={24} />
                <h3>WhatsApp</h3>
                <p>Send photos of your panel or nameplate for a faster quote.</p>
                <a href={`https://wa.me/${c.whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-primary">
                  Open WhatsApp <Icon name="external" size={14} />
                </a>
              </TiltCard>
            )}
            <TiltCard className="contact-card reveal" max={6}>
              <Icon name="pin" size={24} />
              <h3>Visit or find us</h3>
              {c.address ? <p>{c.address}</p> : <p>Find our location and reviews on Google.</p>}
              {c.hours && <p className="muted">{c.hours}</p>}
              {c.mapUrl && (
                <a href={c.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost">
                  Open in Google Maps <Icon name="external" size={14} />
                </a>
              )}
            </TiltCard>
            {c.email && (
              <TiltCard className="contact-card reveal" max={6}>
                <Icon name="mail" size={24} />
                <h3>Email</h3>
                <p className="mono">{c.email}</p>
              </TiltCard>
            )}
          </div>

          <form className="contact-form reveal" onSubmit={submit} noValidate>
            <h2>Request a quote or site visit</h2>
            <div className="field-row">
              <label>
                Your name
                <input id="c-name" value={form.name} onChange={set('name')} autoComplete="name" required maxLength={120} />
              </label>
              <label>
                Company
                <input id="c-company" value={form.company} onChange={set('company')} autoComplete="organization" maxLength={160} />
              </label>
            </div>
            <div className="field-row">
              <label>
                Phone
                <input id="c-phone" value={form.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" maxLength={30} />
              </label>
              <label>
                Email
                <input id="c-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" maxLength={160} />
              </label>
            </div>
            <label>
              I am interested in
              <select id="c-interest" value={form.interest} onChange={set('interest')}>
                {interests.map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </label>
            <label>
              Requirement
              <textarea id="c-message" rows={5} value={form.message} onChange={set('message')} placeholder="e.g. MCC panel for 8 motors, 415 V, 2 × 15 kW star-delta + 6 × 5.5 kW DOL" maxLength={3000} />
            </label>
            <label className="hp" aria-hidden="true">
              Website
              <input id="c-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
            </label>
            <button className="btn btn-primary" type="submit" disabled={status.state === 'sending'}>
              {status.state === 'sending' ? 'Sending…' : 'Send request'} <Icon name="arrow" size={18} />
            </button>
            {status.msg && (
              <p className={`form-status ${status.state}`} role="status">
                {status.msg}
              </p>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
