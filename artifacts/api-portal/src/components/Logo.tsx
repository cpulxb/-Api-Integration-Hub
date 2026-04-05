export function LogoIcon({ size = 36 }: { size?: number }) {
  const id = `lg-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="48" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a78bfa" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      {/* Left ring — OpenAI */}
      <circle cx="9" cy="16" r="7" stroke={`url(#${id})`} strokeWidth="2.5" />
      {/* Right ring — Anthropic */}
      <circle cx="39" cy="16" r="7" stroke={`url(#${id})`} strokeWidth="2.5" />
      {/* Center routing diamond */}
      <path d="M24 10 L30 16 L24 22 L18 16 Z" fill={`url(#${id})`} />
      {/* Connector left */}
      <line x1="16" y1="16" x2="18" y2="16" stroke={`url(#${id})`} strokeWidth="2.5" strokeLinecap="round" />
      {/* Connector right */}
      <line x1="30" y1="16" x2="32" y2="16" stroke={`url(#${id})`} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function LogoText() {
  return (
    <span
      style={{
        fontWeight: 800,
        fontSize: 15,
        letterSpacing: "-0.3px",
        whiteSpace: "nowrap",
        color: "var(--text)",
        display: "inline-flex",
        alignItems: "center",
        gap: 0,
      }}
    >
      <span
        style={{
          background: "linear-gradient(90deg, #a78bfa, #38bdf8)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        AI
      </span>
      <span style={{ color: "var(--text)" }}> Proxy</span>
    </span>
  );
}
