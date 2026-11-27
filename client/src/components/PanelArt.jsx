// Illustrated control-panel cabinets drawn in SVG, used when a product has no photo.
// Indicator lamps follow IEC colours (green = run, red = trip, amber = warning)
// and busbars use Indian R / Y / B phase colours.

const Lamp = ({ x, y, c, blink, r = 4 }) => (
  <g>
    <circle cx={x} cy={y} r={r + 2} fill="var(--panel-bezel)" />
    <circle cx={x} cy={y} r={r} fill={c} className={blink ? 'lamp blink' : 'lamp'} style={blink ? { animationDelay: `${(x * 7 + y) % 13 / 10}s` } : undefined} />
  </g>
);

const LAMP = { run: '#2fd36b', trip: '#ff4d4d', warn: '#ffb020', info: '#4aa8ff' };

function Cabinet({ children, doors = 1, label }) {
  return (
    <g>
      <rect x="6" y="186" width="228" height="8" rx="2" fill="var(--panel-plinth)" />
      <rect x="10" y="10" width="220" height="178" rx="6" fill="var(--panel-body)" stroke="var(--panel-edge)" strokeWidth="2" />
      {Array.from({ length: doors }).map((_, i) => {
        const w = 212 / doors;
        return <rect key={i} x={14 + i * w} y="14" width={w - 4} height="170" rx="4" fill="var(--panel-door)" stroke="var(--panel-edge)" strokeWidth="1" />;
      })}
      {label && (
        <g>
          <rect x="90" y="20" width="60" height="12" rx="2" fill="var(--panel-bezel)" />
          <text x="120" y="29" textAnchor="middle" fontSize="7" fontFamily="IBM Plex Mono, monospace" fill="var(--panel-text)">{label}</text>
        </g>
      )}
      {children}
    </g>
  );
}

function Plc() {
  return (
    <Cabinet label="PLC-01">
      <rect x="40" y="42" width="160" height="70" rx="5" fill="var(--panel-bezel)" />
      <rect x="46" y="48" width="148" height="58" rx="3" fill="var(--panel-screen)" />
      <polyline points="54,94 74,80 90,86 110,64 128,72 148,58 166,66 186,54" fill="none" stroke="#4aa8ff" strokeWidth="2" className="trace" />
      <rect x="54" y="54" width="34" height="6" rx="1" fill="#2fd36b" opacity=".8" />
      <rect x="150" y="54" width="36" height="6" rx="1" fill="#ffb020" opacity=".8" />
      <Lamp x={52} y={132} c={LAMP.run} blink />
      <Lamp x={74} y={132} c={LAMP.warn} />
      <Lamp x={96} y={132} c={LAMP.trip} />
      {[124, 150].map((x) => (
        <g key={x}>
          <circle cx={x} cy={132} r="9" fill="var(--panel-bezel)" />
          <rect x={x - 2} y={124} width="4" height="10" rx="1" fill="var(--panel-text)" transform={`rotate(${x === 124 ? -35 : 35} ${x} 132)`} />
        </g>
      ))}
      <circle cx="186" cy="134" r="14" fill="#ffd21f" />
      <circle cx="186" cy="134" r="10" fill="#e02424" />
      <rect x="40" y="158" width="160" height="16" rx="2" fill="var(--panel-bezel)" opacity=".6" />
      {Array.from({ length: 10 }).map((_, i) => (
        <rect key={i} x={46 + i * 15.5} y="162" width="10" height="8" rx="1" fill="var(--panel-edge)" />
      ))}
    </Cabinet>
  );
}

function Mcc() {
  return (
    <Cabinet doors={1} label="MCC-A">
      {Array.from({ length: 4 }).map((_, r) =>
        Array.from({ length: 3 }).map((_, c) => {
          const x = 24 + c * 66;
          const y = 40 + r * 36;
          return (
            <g key={`${r}${c}`}>
              <rect x={x} y={y} width="60" height="30" rx="3" fill="var(--panel-bezel)" />
              <rect x={x + 6} y={y + 8} width="18" height="14" rx="2" fill="var(--panel-screen)" />
              <text x={x + 15} y={y + 18} textAnchor="middle" fontSize="6" fontFamily="IBM Plex Mono, monospace" fill="#2fd36b">{(r * 3 + c + 4) * 2}A</text>
              <Lamp x={x + 34} y={y + 15} c={(r + c) % 4 === 3 ? LAMP.trip : LAMP.run} blink={(r + c) % 3 === 0} r={3} />
              <rect x={x + 44} y={y + 7} width="8" height="16" rx="2" fill="var(--panel-edge)" />
            </g>
          );
        })
      )}
    </Cabinet>
  );
}

function Pcc() {
  return (
    <Cabinet doors={2} label="PCC-MAIN">
      <rect x="26" y="42" width="84" height="56" rx="4" fill="var(--panel-bezel)" />
      <rect x="34" y="50" width="68" height="20" rx="2" fill="var(--panel-screen)" />
      <text x="68" y="64" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#4aa8ff">415.2 V</text>
      <rect x="40" y="76" width="56" height="16" rx="2" fill="var(--panel-edge)" />
      <text x="68" y="87" textAnchor="middle" fontSize="6" fontFamily="IBM Plex Mono, monospace" fill="var(--panel-text)">ACB 1600A</text>
      <Lamp x={34} y={112} c={LAMP.trip} r={3} />
      <Lamp x={50} y={112} c={LAMP.warn} r={3} />
      <Lamp x={66} y={112} c={LAMP.info} r={3} />
      <text x="34" y="126" textAnchor="middle" fontSize="6" fontFamily="IBM Plex Mono, monospace" fill="var(--panel-text)">R</text>
      <text x="50" y="126" textAnchor="middle" fontSize="6" fontFamily="IBM Plex Mono, monospace" fill="var(--panel-text)">Y</text>
      <text x="66" y="126" textAnchor="middle" fontSize="6" fontFamily="IBM Plex Mono, monospace" fill="var(--panel-text)">B</text>
      <rect x="128" y="40" width="88" height="136" rx="3" fill="var(--panel-screen)" opacity=".85" />
      {['#e53935', '#fbc02d', '#1e88e5'].map((c, i) => (
        <rect key={c} x="136" y={52 + i * 16} width="72" height="8" rx="1.5" fill={c} className="busbar" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={140 + i * 18} y="104" width="10" height="60" rx="2" fill="var(--panel-edge)" />
      ))}
      <rect x="26" y="140" width="84" height="34" rx="3" fill="var(--panel-bezel)" opacity=".6" />
    </Cabinet>
  );
}

function Vfd() {
  return (
    <Cabinet label="VFD-03">
      <rect x="70" y="40" width="100" height="100" rx="6" fill="var(--panel-bezel)" />
      <rect x="82" y="50" width="76" height="26" rx="3" fill="var(--panel-screen)" />
      <text x="120" y="68" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono, monospace" fill="#2fd36b" className="hz">48.5Hz</text>
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={92 + c * 20} y={84 + r * 16} width="14" height="10" rx="2" fill="var(--panel-edge)" />)
      )}
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={i} x="40" y={150 + i * 5} width="160" height="2" rx="1" fill="var(--panel-edge)" />
      ))}
      <g className="fan" style={{ transformOrigin: '40px 70px' }}>
        <circle cx="40" cy="70" r="16" fill="var(--panel-bezel)" />
        {[0, 90, 180, 270].map((a) => (
          <ellipse key={a} cx="40" cy="61" rx="4" ry="8" fill="var(--panel-edge)" transform={`rotate(${a} 40 70)`} />
        ))}
      </g>
      <Lamp x={200} y={60} c={LAMP.run} blink />
      <Lamp x={200} y={82} c={LAMP.warn} />
    </Cabinet>
  );
}

function Apfc() {
  return (
    <Cabinet label="APFC">
      <rect x="30" y="40" width="70" height="44" rx="4" fill="var(--panel-bezel)" />
      <rect x="36" y="46" width="58" height="22" rx="2" fill="var(--panel-screen)" />
      <text x="65" y="61" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#2fd36b">PF 0.99</text>
      {Array.from({ length: 6 }).map((_, i) => (
        <Lamp key={i} x={38 + i * 10} y={76} c={i < 4 ? LAMP.run : LAMP.warn} r={2.5} blink={i === 3} />
      ))}
      {Array.from({ length: 2 }).map((_, r) =>
        Array.from({ length: 5 }).map((_, c) => (
          <g key={`${r}${c}`}>
            <rect x={116 + c * 20} y={42 + r * 64} width="14" height="52" rx="7" fill="var(--panel-edge)" />
            <rect x={119 + c * 20} y={36 + r * 64} width="8" height="8" rx="1" fill="var(--panel-bezel)" />
          </g>
        ))
      )}
      <rect x="30" y="100" width="70" height="72" rx="3" fill="var(--panel-bezel)" opacity=".6" />
      {Array.from({ length: 3 }).map((_, i) => (
        <rect key={i} x="38" y={108 + i * 21} width="54" height="14" rx="2" fill="var(--panel-edge)" />
      ))}
    </Cabinet>
  );
}

function Material() {
  return (
    <g>
      <rect x="10" y="20" width="220" height="166" rx="8" fill="var(--panel-door)" stroke="var(--panel-edge)" strokeWidth="2" />
      {[60, 128].map((y) => (
        <rect key={y} x="18" y={y} width="204" height="10" rx="1" fill="var(--panel-edge)" />
      ))}
      {/* PLC CPU + IO modules */}
      <rect x="26" y="32" width="46" height="66" rx="3" fill="var(--panel-bezel)" />
      <rect x="32" y="40" width="34" height="14" rx="2" fill="var(--panel-screen)" />
      <Lamp x={36} y={64} c={LAMP.run} r={2.5} blink />
      <Lamp x={46} y={64} c={LAMP.run} r={2.5} />
      <Lamp x={56} y={64} c={LAMP.warn} r={2.5} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={76 + i * 18} y="32" width="15" height="66" rx="2" fill="var(--panel-bezel)" opacity={0.9 - i * 0.1} />
      ))}
      {/* MCBs */}
      {Array.from({ length: 5 }).map((_, i) => (
        <g key={i}>
          <rect x={136 + i * 17} y="38" width="14" height="52" rx="2" fill="var(--panel-body)" stroke="var(--panel-edge)" />
          <rect x={140 + i * 17} y="54" width="6" height="12" rx="1" fill={i === 2 ? '#e02424' : '#2b6cb0'} />
        </g>
      ))}
      {/* contactors + relays */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={26 + i * 40} y="108" width="34" height="50" rx="3" fill="var(--panel-body)" stroke="var(--panel-edge)" />
          <rect x={33 + i * 40} y="124" width="20" height="14" rx="2" fill="var(--panel-bezel)" />
        </g>
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={i} x={150 + i * 12} y="112" width="9" height="40" rx="1.5" fill={i % 2 ? 'var(--panel-bezel)' : 'var(--panel-edge)'} />
      ))}
      {/* cable */}
      <path d="M26 174 C 80 160, 120 186, 214 170" stroke="#f58220" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M26 180 C 90 168, 140 192, 214 178" stroke="#3a9b3a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  );
}

const MAP = { plc: Plc, mcc: Mcc, pcc: Pcc, vfd: Vfd, apfc: Apfc, material: Material };

export default function PanelArt({ kind = 'plc', className = '', title }) {
  const C = MAP[kind] || Plc;
  return (
    <svg className={`panel-art ${className}`} viewBox="0 0 240 200" role="img" aria-label={title || `${kind.toUpperCase()} panel illustration`}>
      <C />
    </svg>
  );
}

export const ART_KINDS = Object.keys(MAP);
