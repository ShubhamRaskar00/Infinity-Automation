import { useEffect, useState } from 'react';
import { Nav, Footer, ScrollProgress, FloatingContact } from './components/Layout.jsx';
import { useRevealAll } from './components/Interactive.jsx';
import Home from './pages/Home.jsx';
import { About, Products, ProductDetail, Services, Contact } from './pages/Pages.jsx';
import Admin from './pages/Admin.jsx';
import { getContent, wakeServer } from './lib/api.js';
import DEFAULTS from '../../shared/default-content.json';

// Hash routes (#about, #product-plc-panel) work on any static host and in previews.
const ROUTES = ['home', 'about', 'products', 'services', 'contact', 'admin'];
const readRoute = () => {
  const h = (window.location.hash || '').replace(/^#\/?/, '');
  if (h.startsWith('product-')) return h;
  return ROUTES.includes(h) ? h : 'home';
};

const initialTheme = () => {
  try {
    const t = localStorage.getItem('ia-theme');
    if (t === 'light' || t === 'dark') return t;
  } catch {}
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
};

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [content, setContent] = useState(DEFAULTS);
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    wakeServer();
    getContent().then((c) => c && setContent(c));
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('ia-theme', theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    const names = { home: '', about: 'About', products: 'Products', services: 'Services', contact: 'Contact', admin: 'Admin' };
    const p = route.startsWith('product-') ? content.products.find((x) => `product-${x.id}` === route)?.name : names[route];
    document.title = p ? `${p} · ${content.company.name}` : `${content.company.name} · Control Panels & Industrial Electronics`;
  }, [route, content]);

  useRevealAll(route + content.products.length);

  if (route === 'admin') {
    return (
      <div className="app admin-app">
        <Admin content={content} setContent={setContent} />
      </div>
    );
  }

  let page;
  if (route.startsWith('product-')) page = <ProductDetail content={content} id={route.slice(8)} />;
  else if (route === 'about') page = <About content={content} />;
  else if (route === 'products') page = <Products content={content} />;
  else if (route === 'services') page = <Services content={content} />;
  else if (route === 'contact') page = <Contact content={content} />;
  else page = <Home content={content} />;

  return (
    <div className="app">
      <ScrollProgress />
      <Nav route={route} content={content} theme={theme} setTheme={setTheme} />
      <main key={route} className="page-enter">
        {page}
      </main>
      <Footer content={content} />
      <FloatingContact content={content} />
    </div>
  );
}
