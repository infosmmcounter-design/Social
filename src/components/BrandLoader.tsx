"use client";

/**
 * Premium zinc-green brand loader — pulsing SocialsFlip mark while listing data loads.
 */
export function BrandLoader({
  label = "Loading listings…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`sf-brand-loader${compact ? " compact" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="sf-brand-loader-orb" aria-hidden>
        <svg
          className="sf-brand-loader-mark"
          width={compact ? 40 : 56}
          height={compact ? 40 : 56}
          viewBox="0 0 64 64"
          fill="none"
        >
          <defs>
            <linearGradient id="sfLoadFace" x1="20" y1="2" x2="46" y2="62" gradientUnits="userSpaceOnUse">
              <stop stopColor="#1A3D35" />
              <stop offset="0.42" stopColor="#0F1419" />
              <stop offset="1" stopColor="#070B0A" />
            </linearGradient>
            <linearGradient id="sfLoadZinc" x1="14" y1="4" x2="52" y2="60" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E8F8F3" />
              <stop offset="0.38" stopColor="#24AE8F" />
              <stop offset="1" stopColor="#0E6B56" />
            </linearGradient>
            <linearGradient id="sfLoadSoft" x1="18" y1="16" x2="46" y2="50" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F2FBF8" />
              <stop offset="1" stopColor="#1A9A7C" />
            </linearGradient>
          </defs>
          <path
            d="M32 2.2 56 12.6v17.2c0 15.2-9.6 26.2-24 33.2C17.6 56 8 45 8 29.8V12.6L32 2.2Z"
            fill="url(#sfLoadFace)"
          />
          <path
            d="M32 5.2 52.6 14.2v14.8c0 13.2-8.2 23-20.6 29.2C19.6 52 11.4 42.2 11.4 29V14.2L32 5.2Z"
            stroke="url(#sfLoadZinc)"
            strokeWidth="1.6"
          />
          <circle cx="32" cy="18" r="6.15" fill="url(#sfLoadZinc)" />
          <path
            d="M28.7 18.1 30.9 20.4 35.4 15.6"
            stroke="#0A1F1A"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <g
            transform="translate(16.2 26.2) scale(1.32)"
            fill="none"
            stroke="url(#sfLoadSoft)"
            strokeWidth="2.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m11 17 2 2a1 1 0 1 0 3-3" />
            <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
            <path d="m21 3 1 11h-2" />
            <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
            <path d="M3 4h8" />
          </g>
        </svg>
        <span className="sf-brand-loader-ring" />
      </div>
      <p className="sf-brand-loader-label">{label}</p>
    </div>
  );
}
