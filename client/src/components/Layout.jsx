import { useEffect, useState } from 'react';
import Icon from './Icons.jsx';
import mark from '../assets/infinity-mark.png';

export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'products', label: 'Products' },
  { id: 'services', label: 'Services' },
  { id: 'contact', label: 'Contact' },
];

export function Logo({ name = 'Infinity Automation', tagline }) {
  const [first, ...rest] = name.split(' ');
  return (
    <a href="#home" className="logo" aria-label={`${name} home`}>
      <img src={mark} alt="" width="46" height="25" />
      <span className="logo-words">
        <strong>{first}</strong>
        <em>{rest.join(' ')}</em>
        {tagline && <small>{tagline}</small>}
      </span>
    </a>
  );
}

export function Nav({ route, content, theme, setTheme }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 12);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  useEffect(() => setOpen(false), [route]);
  const base = route.split('-')[0] === 'product' ? 'products' : route;
  return (
    <header className={`nav ${scrolled ? 'scrolled' : ''} ${open ? 'open' : ''}`}>
      <div className="nav-inner wrap">
        <Logo name={content.company.name} />
        <nav aria-label="Main">
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} className={base === n.id ? 'active' : ''} aria-current={base === n.id ? 'page' : undefined}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav-actions">
          <button type="button" className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'day' : 'night'} theme`} title={theme === 'dark' ? 'Day theme' : 'Night theme'}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <a href="#contact" className="btn btn-sm btn-primary nav-cta">Get a quote</a>
          <button type="button" className="icon-btn menu-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const f = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setP(h > 0 ? window.scrollY / h : 0);
    };
    f();
    window.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    return () => {
      window.removeEventListener('scroll', f);
      window.removeEventListener('resize', f);
    };
  }, []);
  return <div className="progress" style={{ transform: `scaleX(${p})` }} aria-hidden="true" />;
}

export function Footer({ content }) {
  const c = content.company;
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Logo name={c.name} tagline={c.tagline} />
          <p>Control panels, automation and industrial electronic material, designed and supported by one team.</p>
        </div>
        <div>
          <h4>Pages</h4>
          <ul>
            {NAV.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`}>{n.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Products</h4>
          <ul>
            {content.products.slice(0, 6).map((p) => (
              <li key={p.id}>
                <a href={`#product-${p.id}`}>{p.name}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Reach us</h4>
          <ul className="footer-contact">
            <li>
              <Icon name="phone" size={16} /> <span className="mono">{c.phoneDisplay || c.phone}</span>
            </li>
            {c.email && (
              <li>
                <Icon name="mail" size={16} /> {c.email}
              </li>
            )}
            {c.address && (
              <li>
                <Icon name="pin" size={16} /> {c.address}
              </li>
            )}
            {c.hours && (
              <li>
                <Icon name="clock" size={16} /> {c.hours}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="wrap footer-base">
        <span>
          © {new Date().getFullYear()} {c.name}. All rights reserved.
        </span>
        <a href="#admin" className="admin-link">
          <Icon name="lock" size={14} /> Admin
        </a>
      </div>
    </footer>
  );
}

export function FloatingContact({ content }) {
  const wa = content.company.whatsapp;
  if (!wa) return null;
  return (
    <a className="fab" href={`https://wa.me/${wa}?text=${encodeURIComponent('Hello Infinity Automation, I would like a quote for a control panel.')}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
      <Icon name="whatsapp" size={26} />
    </a>
  );
}
