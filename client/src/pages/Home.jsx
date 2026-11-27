import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icons.jsx';
import PanelArt from '../components/PanelArt.jsx';
import { Typewriter, Counter, ScrollWords, Magnetic, TiltCard, SplitHeading } from '../components/Interactive.jsx';
import { SectionHead, ProductCard, ServiceCard, Marquee, VideoCard, CtaBand } from '../components/Blocks.jsx';

function Hero({ content }) {
  const h = content.hero;
  const ref = useRef(null);
  const [art, setArt] = useState(0);
  const kinds = ['plc', 'mcc', 'pcc'];
  useEffect(() => {
    const t = setInterval(() => setArt((a) => (a + 1) % kinds.length), 4200);
    return () => clearInterval(t);
  }, []);
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <section className="hero" ref={ref} onPointerMove={onMove}>
      <div className="hero-grid-bg" aria-hidden="true" />
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <span className="eyebrow">{h.eyebrow}</span>
          <h1>{h.title}</h1>
          <p className="hero-type">
            We build <Typewriter words={h.rotatingWords} />
          </p>
          <p className="hero-sub">{h.subtitle}</p>
          <div className="hero-ctas">
            <Magnetic href="#contact" className="btn btn-primary">
              {h.primaryCta} <Icon name="arrow" size={18} />
            </Magnetic>
            <a href="#products" className="btn btn-ghost">
              {h.secondaryCta}
            </a>
          </div>
          <p className="hero-phone">
            <Icon name="phone" size={16} /> Call <span className="mono">{content.company.phoneDisplay || content.company.phone}</span>
          </p>
        </div>
        <div className="hero-visual">
          <svg className="infinity-loop" viewBox="0 0 400 200" aria-hidden="true">
            <defs>
              <linearGradient id="ig" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="var(--c-orange)" />
                <stop offset=".33" stopColor="var(--c-green)" />
                <stop offset=".66" stopColor="var(--c-blue)" />
                <stop offset="1" stopColor="var(--c-magenta)" />
              </linearGradient>
            </defs>
            <path id="loop" d="M200 100 C 240 30, 350 30, 350 100 C 350 170, 240 170, 200 100 C 160 30, 50 30, 50 100 C 50 170, 160 170, 200 100 Z" fill="none" stroke="url(#ig)" strokeWidth="10" strokeLinecap="round" className="loop-path" />
            <circle r="6" fill="#fff" className="spark">
              <animateMotion dur="6s" repeatCount="indefinite">
                <mpath href="#loop" />
              </animateMotion>
            </circle>
          </svg>
          <TiltCard className="hero-panel" max={10}>
            {kinds.map((k, i) => (
              <div key={k} className={`hero-panel-art ${i === art ? 'on' : ''}`}>
                <PanelArt kind={k} />
              </div>
            ))}
            <div className="hero-panel-tabs" role="tablist" aria-label="Panel types">
              {kinds.map((k, i) => (
                <button key={k} type="button" role="tab" aria-selected={i === art} className={i === art ? 'on' : ''} onClick={() => setArt(i)}>
                  {k.toUpperCase()}
                </button>
              ))}
            </div>
          </TiltCard>
          <span className="float-chip c1 mono">415 V AC · 3Ø</span>
          <span className="float-chip c2 mono">IP55</span>
          <span className="float-chip c3 mono">FAT ✓ passed</span>
        </div>
      </div>
    </section>
  );
}

function Stats({ stats }) {
  return (
    <section className="stats">
      <div className="wrap stats-grid">
        {stats.map((s, i) => (
          <div className="stat reveal" key={i}>
            <strong>
              <Counter value={Number(s.value) || 0} prefix={s.prefix || ''} suffix={s.suffix || ''} />
            </strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Process({ steps }) {
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const f = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(0.999, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height));
      setActive(Math.floor(p * steps.length));
    };
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, [steps.length]);
  return (
    <section className="section process-section">
      <div className="wrap">
        <SectionHead eyebrow="How a project runs" title="From site survey to switch-on" text="Six steps, one team. You always know which stage your panel is at." />
        <ol className="process" ref={ref} style={{ '--progress': `${((active + 1) / steps.length) * 100}%` }}>
          {steps.map((s, i) => (
            <li key={i} className={i <= active ? 'done' : ''} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} tabIndex={0}>
              <span className="step-no mono">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function Home({ content }) {
  const featured = content.products.filter((p) => p.featured);
  const f = content.about.founder;
  return (
    <>
      <Hero content={content} />
      <Stats stats={content.stats} />
      <Marquee items={content.industries} />

      <section className="section">
        <div className="wrap">
          <div className="split-head">
            <SectionHead eyebrow="What we build" title="Control panels and the parts inside them" />
            <a href="#products" className="link-arrow reveal">
              All products <Icon name="arrow" size={18} />
            </a>
          </div>
          <div className="product-grid">
            {(featured.length ? featured : content.products).slice(0, 4).map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </div>
      </section>

      <section className="section statement">
        <div className="wrap statement-grid">
          <ScrollWords text={content.about.scrollStatement} />
          <TiltCard className="founder-mini reveal" max={6}>
            <div className="founder-avatar">{f.photo ? <img src={f.photo} alt={f.name} /> : <span>{f.name.split(' ').map((x) => x[0]).join('')}</span>}</div>
            <blockquote>“{f.quote}”</blockquote>
            <p>
              <strong>{f.name}</strong>
              <span>{f.role}</span>
            </p>
            <a href="#about" className="link-arrow">
              Our story <Icon name="arrow" size={16} />
            </a>
          </TiltCard>
        </div>
      </section>

      <section className="section alt">
        <div className="wrap">
          <SectionHead eyebrow="Services" title="Engineers on call, at your site" text="Design, programming, commissioning and the on-site visits that keep your plant running." />
          <div className="service-grid">
            {content.services.map((s, i) => (
              <ServiceCard key={s.id} s={s} index={i} />
            ))}
          </div>
        </div>
      </section>

      <Process steps={content.process} />

      {content.videos.length > 0 && (
        <section className="section alt">
          <div className="wrap">
            <SplitHeading text="See our panels at work" className="center-h" />
            <p className="center-p reveal">Short clips from the shop floor and site installations on our YouTube channel.</p>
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
