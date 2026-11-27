// Reusable page sections shared by several pages.
import { useState } from 'react';
import Icon from './Icons.jsx';
import PanelArt from './PanelArt.jsx';
import { TiltCard } from './Interactive.jsx';
import { youtubeId } from '../lib/api.js';

export function SectionHead({ eyebrow, title, text, align = 'left' }) {
  return (
    <div className={`section-head reveal ${align}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

export function ProductCard({ p }) {
  return (
    <TiltCard as="a" href={`#product-${p.id}`} className="product-card reveal">
      <div className="product-visual">
        {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <PanelArt kind={p.art} title={p.name} />}
        <span className="chip">{p.category}</span>
      </div>
      <div className="product-body">
        <h3>{p.name}</h3>
        <p>{p.summary}</p>
        <ul className="spec-list">
          {p.specs.slice(0, 3).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <span className="more">
          View details <Icon name="arrow" size={16} />
        </span>
      </div>
    </TiltCard>
  );
}

export function ServiceCard({ s, index }) {
  return (
    <TiltCard className="service-card reveal" max={6} style={{ '--i': index }}>
      <span className="service-icon">
        <Icon name={s.icon} size={26} />
      </span>
      <h3>{s.title}</h3>
      <p>{s.text}</p>
    </TiltCard>
  );
}

export function Marquee({ items = [] }) {
  if (!items.length) return null;
  const row = [...items, ...items];
  return (
    <div className="marquee" aria-label={`Industries: ${items.join(', ')}`}>
      <div className="marquee-track" aria-hidden="true">
        {row.map((t, i) => (
          <span key={i}>
            {t}
            <i>∞</i>
          </span>
        ))}
      </div>
    </div>
  );
}

const inFrame = () => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

// Plays inline on the live site; inside sandboxed previews it links out.
export function VideoCard({ v }) {
  const id = youtubeId(v.url);
  const [play, setPlay] = useState(false);
  const isShort = /shorts\//.test(v.url);
  if (!id) return null;
  const canEmbed = !inFrame();
  return (
    <figure className={`video-card reveal ${isShort ? 'short' : ''}`}>
      <div className="video-frame">
        {play && canEmbed ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={v.title}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="video-poster">
            {canEmbed && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />}
            <div className="video-fallback">
              <PanelArt kind="plc" />
            </div>
            {canEmbed ? (
              <button type="button" className="play" onClick={() => setPlay(true)} aria-label={`Play ${v.title}`}>
                <Icon name="play" size={28} />
              </button>
            ) : (
              <a className="play" href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${v.title} on YouTube`}>
                <Icon name="play" size={28} />
              </a>
            )}
          </div>
        )}
      </div>
      <figcaption>
        <span>{v.title}</span>
        <a href={v.url} target="_blank" rel="noopener noreferrer">
          YouTube <Icon name="external" size={14} />
        </a>
      </figcaption>
    </figure>
  );
}

export function CtaBand({ content }) {
  const c = content.company;
  return (
    <section className="cta-band">
      <div className="wrap cta-inner reveal">
        <div>
          <h2>Planning a new panel or fixing an old one?</h2>
          <p>Tell us about your machine or plant. We will visit, assess and send a clear estimate.</p>
        </div>
        <div className="cta-actions">
          <a href="#contact" className="btn btn-primary">
            Request a site visit <Icon name="arrow" size={18} />
          </a>
          <span className="cta-phone">
            <Icon name="phone" size={18} /> <span className="mono">{c.phoneDisplay || c.phone}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
