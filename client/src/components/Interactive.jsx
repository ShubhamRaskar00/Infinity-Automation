// Small interactive building blocks: typewriter, counters, tilt cards,
// scroll-lit text, magnetic buttons, copy-to-clipboard.
import { useEffect, useRef, useState } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function Typewriter({ words = [], className = '' }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(words[0]?.length || 0);
  const [del, setDel] = useState(false);
  useEffect(() => {
    if (!words.length || reduced()) return;
    const w = words[i % words.length];
    let t;
    if (!del && n === w.length) t = setTimeout(() => setDel(true), 1800);
    else if (del && n === 0) {
      setDel(false);
      setI((x) => (x + 1) % words.length);
    } else t = setTimeout(() => setN((x) => x + (del ? -1 : 1)), del ? 35 : 70);
    return () => clearTimeout(t);
  }, [n, del, i, words]);
  const w = words[i % words.length] || '';
  return (
    <span className={`typewriter ${className}`} aria-label={words.join(', ')}>
      <span aria-hidden="true">{w.slice(0, n)}</span>
      <span className="caret" aria-hidden="true" />
    </span>
  );
}

// Shows the final number at rest; counts up the first time it scrolls into view.
export function Counter({ value = 0, prefix = '', suffix = '', duration = 1400 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    setShown(value);
    const el = ref.current;
    if (!el || reduced() || !('IntersectionObserver' in window)) return;
    let raf;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - start) / duration);
          setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return (
    <span ref={ref} className="counter">
      {prefix}
      {shown.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

// Card that tilts toward the pointer with a moving glare highlight.
export function TiltCard({ children, className = '', max = 8, as: Tag = 'div', ...rest }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el || reduced() || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * max}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * max}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };
  return (
    <Tag ref={ref} className={`tilt ${className}`} onPointerMove={onMove} onPointerLeave={onLeave} {...rest}>
      {children}
      <span className="glare" aria-hidden="true" />
    </Tag>
  );
}

// Words light up one by one as the block scrolls through the viewport.
// Text stays readable (dimmed) before it is lit.
export function ScrollWords({ text = '', className = '' }) {
  const ref = useRef(null);
  const words = text.split(/\s+/).filter(Boolean);
  const [lit, setLit] = useState(words.length);
  useEffect(() => {
    if (reduced()) return;
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      setLit(Math.round(p * words.length));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [words.length]);
  return (
    <p ref={ref} className={`scroll-words ${className}`}>
      {words.map((w, i) => (
        <span key={i} className={i < lit ? 'on' : ''}>
          {w}{' '}
        </span>
      ))}
    </p>
  );
}

// Text whose letters rise in when it enters the viewport (visible at rest).
export function SplitHeading({ text = '', as: Tag = 'h2', className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced() || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('split-on');
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [text]);
  return (
    <Tag ref={ref} className={`split ${className}`} aria-label={text}>
      {text.split(' ').map((w, wi) => (
        <span className="w" key={wi} aria-hidden="true">
          {[...w].map((ch, ci) => (
            <span className="ch" key={ci} style={{ '--d': `${(wi * 4 + ci) * 18}ms` }}>
              {ch}
            </span>
          ))}
        </span>
      )).reduce((acc, el, i) => (i ? [...acc, ' ', el] : [el]), [])}
    </Tag>
  );
}

export function Magnetic({ children, className = '', ...rest }) {
  const ref = useRef(null);
  const move = (e) => {
    if (reduced() || e.pointerType === 'touch') return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
  };
  const leave = () => ref.current && (ref.current.style.transform = '');
  return (
    <a ref={ref} className={`magnetic ${className}`} onPointerMove={move} onPointerLeave={leave} {...rest}>
      {children}
    </a>
  );
}

export function CopyButton({ text, label = 'Copy', className = '' }) {
  const [done, setDone] = useState(false);
  const click = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      const sel = window.getSelection();
      const range = document.createRange();
      const node = document.getElementById(`copy-${text.replace(/\W/g, '')}`);
      if (node) {
        range.selectNodeContents(node);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  };
  return (
    <button type="button" className={`copy-btn ${className}`} onClick={click}>
      {done ? 'Copied' : label}
    </button>
  );
}

// Adds .in to .reveal elements as they enter view (they are visible at rest;
// the class only plays a small lift).
export function useRevealAll(dep) {
  useEffect(() => {
    if (reduced() || !('IntersectionObserver' in window)) return;
    const els = document.querySelectorAll('.reveal:not(.in)');
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight) {
        el.classList.add('pre');
        io.observe(el);
      }
    });
    return () => io.disconnect();
  }, [dep]);
}
