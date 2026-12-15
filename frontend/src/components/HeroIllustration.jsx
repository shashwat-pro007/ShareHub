export default function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 560 420"
      role="img"
      aria-label="Illustration of shared items: books, a drill, a calculator, and a cricket bat"
      className="h-auto w-full max-w-[540px]"
    >
      <defs>
        <linearGradient id="hero-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBFAF5" />
          <stop offset="100%" stopColor="#F3F4F6" />
        </linearGradient>
        <linearGradient id="calc-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0E6E6A" />
          <stop offset="100%" stopColor="#0B5D5A" />
        </linearGradient>
        <filter id="hero-shadow" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#0B5D5A" floodOpacity="0.16" />
        </filter>
      </defs>

      {/* Soft background shapes */}
      <circle cx="292" cy="206" r="178" fill="url(#hero-bg)" />
      <circle cx="446" cy="82" r="42" fill="#FFF3D6" />
      <circle cx="110" cy="300" r="58" fill="#EDE9FB" opacity="0.85" />
      <circle cx="506" cy="300" r="12" fill="#E6F4F1" />
      <circle cx="70" cy="104" r="9" fill="#E6F4F1" />
      <ellipse cx="290" cy="388" rx="196" ry="17" fill="#111827" opacity="0.06" />

      {/* Small sparkles */}
      <g stroke="#0B5D5A" strokeWidth="4" strokeLinecap="round" opacity="0.5">
        <path d="M92 78v16M84 86h16" />
        <path d="M502 214v14M495 221h14" />
        <path d="M250 54v12M244 60h12" />
      </g>
      <circle cx="370" cy="52" r="5" fill="#F5B400" />

      {/* Stack of books */}
      <g filter="url(#hero-shadow)">
        <rect x="66" y="332" width="146" height="28" rx="9" fill="#0B5D5A" />
        <rect x="80" y="332" width="7" height="28" fill="#ffffff" opacity="0.3" />
        <rect x="201" y="338" width="11" height="16" rx="3" fill="#F9FAFB" />

        <rect x="76" y="305" width="132" height="27" rx="9" fill="#F5B400" />
        <rect x="90" y="305" width="7" height="27" fill="#111111" opacity="0.18" />
        <rect x="197" y="311" width="11" height="15" rx="3" fill="#FFFBEB" />

        <rect x="70" y="279" width="120" height="26" rx="9" fill="#5B3FD6" />
        <rect x="84" y="279" width="7" height="26" fill="#ffffff" opacity="0.3" />
        <rect x="179" y="285" width="11" height="14" rx="3" fill="#F6F4FE" />

        <rect x="84" y="255" width="102" height="24" rx="8" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="2" />
        <rect x="97" y="264" width="42" height="5" rx="2.5" fill="#CBD5E1" />
      </g>

      {/* Calculator */}
      <g transform="rotate(6 332 214)" filter="url(#hero-shadow)">
        <rect x="270" y="126" width="124" height="172" rx="24" fill="url(#calc-body)" />
        <rect x="280" y="136" width="104" height="152" rx="16" fill="#ffffff" opacity="0.06" />
        <rect x="287" y="146" width="90" height="44" rx="10" fill="#E6F4F1" />
        <rect x="299" y="162" width="22" height="6" rx="3" fill="#0B5D5A" opacity="0.75" />
        <rect x="330" y="162" width="34" height="6" rx="3" fill="#0B5D5A" opacity="0.4" />

        {[0, 1, 2].map((row) =>
          [0, 1, 2].map((col) => (
            <rect
              key={`calc-${row}-${col}`}
              x={291 + col * 29}
              y={205 + row * 25}
              width="21"
              height="19"
              rx="6"
              fill="#ffffff"
              opacity={col === 1 && row === 1 ? 0.42 : 0.22}
            />
          )),
        )}
        <rect x="349" y="255" width="21" height="44" rx="7" fill="#F5B400" />
        <rect x="291" y="274" width="21" height="25" rx="7" fill="#ffffff" opacity="0.22" />
        <rect x="320" y="274" width="21" height="25" rx="7" fill="#ffffff" opacity="0.22" />
      </g>

      {/* Cordless drill */}
      <g transform="rotate(-10 190 108)" filter="url(#hero-shadow)">
        <rect x="110" y="76" width="114" height="50" rx="23" fill="#5B3FD6" />
        <rect x="124" y="85" width="68" height="9" rx="4.5" fill="#ffffff" opacity="0.28" />
        <rect x="220" y="88" width="31" height="26" rx="7" fill="#374151" />
        <rect x="251" y="98" width="38" height="6" rx="3" fill="#374151" />
        <path d="M153 126h20l-8 48q-1 6-8 6h-17q-6 0-5-6l7-38q1-10 11-10Z" fill="#0B5D5A" />
        <rect x="136" y="176" width="54" height="17" rx="7" fill="#1F2937" />
        <rect x="156" y="118" width="12" height="10" rx="3" fill="#F5B400" />
      </g>

      {/* Cricket bat */}
      <g transform="rotate(22 470 250)" filter="url(#hero-shadow)">
        <rect x="451" y="68" width="19" height="104" rx="9" fill="#1F2937" />
        {[84, 100, 116, 132, 148].map((y) => (
          <rect key={`grip-${y}`} x="451" y={y} width="19" height="5" fill="#ffffff" opacity="0.25" />
        ))}
        <path
          d="M438 162h45q9 0 9 10v140q0 15-15 15h-33q-15 0-15-15V172q0-10 9-10Z"
          fill="#EAD3AE"
          stroke="#C9A36F"
          strokeWidth="3"
        />
        <rect x="445" y="188" width="30" height="9" rx="4.5" fill="#0B5D5A" opacity="0.8" />
        <rect x="452" y="212" width="6" height="88" rx="3" fill="#C9A36F" opacity="0.55" />
      </g>

      {/* Small floating tag */}
      <g transform="rotate(-8 410 340)">
        <rect x="368" y="320" width="86" height="34" rx="17" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="2" />
        <circle cx="386" cy="337" r="8" fill="#DCFCE7" />
        <path d="m382.5 337 2.5 2.5 4.5-5" fill="none" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="401" y="330" width="38" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="401" y="340" width="26" height="5" rx="2.5" fill="#E5E7EB" />
      </g>
    </svg>
  );
}
