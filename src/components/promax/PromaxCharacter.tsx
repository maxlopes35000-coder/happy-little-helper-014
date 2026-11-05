import type { PromaxState } from "@/services/promax-mascot";

/**
 * Original PROMAX ninja drawn in SVG: carbon hood, silver mask, glowing visor eyes and a scarf in
 * the color of the current workspace (--promax-color). All motion lives in src/styles/promax.css.
 */
export function PromaxCharacter({ state, size = 88 }: { state: PromaxState; size?: number }) {
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className="promax-svg"
      data-state={state}
      role="img"
      aria-label={`Mascote PROMAX — ${state}`}
    >
      <defs>
        <radialGradient id="promax-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--promax-color)" stopOpacity="0.45" />
          <stop offset="70%" stopColor="var(--promax-color)" stopOpacity="0.06" />
          <stop offset="100%" stopColor="var(--promax-color)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="promax-carbon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--promax-carbon-hi)" />
          <stop offset="55%" stopColor="var(--promax-carbon)" />
          <stop offset="100%" stopColor="var(--promax-carbon-lo)" />
        </linearGradient>
        <linearGradient id="promax-silver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--promax-silver-hi)" />
          <stop offset="60%" stopColor="var(--promax-silver)" />
          <stop offset="100%" stopColor="var(--promax-silver-lo)" />
        </linearGradient>
        <linearGradient id="promax-visor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--promax-visor-hi)" />
          <stop offset="100%" stopColor="var(--promax-visor)" />
        </linearGradient>
      </defs>

      <circle className="promax-aura" cx="60" cy="62" r="56" fill="url(#promax-aura)" />
      <ellipse className="promax-shadow" cx="60" cy="114" rx="26" ry="3.5" fill="var(--promax-color)" opacity="0.25" />

      <g className="promax-body-group">
        {/* Scarf tails */}
        <g className="promax-scarf">
          <path d="M70 84 C84 86 92 92 102 90 C96 96 86 98 74 92 Z" fill="var(--promax-color)" opacity="0.9" />
          <path d="M70 88 C80 94 86 102 96 104 C88 106 80 102 72 95 Z" fill="var(--promax-color)" opacity="0.55" />
        </g>

        {/* Shoulders / torso */}
        <path d="M30 112 C30 92 42 82 60 82 C78 82 90 92 90 112 Z" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="1" />
        <path d="M40 84 C48 89 72 89 80 84 L78 90 C70 94 50 94 42 90 Z" fill="var(--promax-color)" />
        {/* Chest emblem */}
        <g className="promax-emblem">
          <path d="M60 96 L66 102 L60 108 L54 102 Z" fill="var(--promax-carbon-lo)" stroke="var(--promax-color)" strokeWidth="1.4" />
          <circle cx="60" cy="102" r="1.6" fill="var(--promax-color)" />
        </g>

        <g className="promax-head">
          {/* Headband tails */}
          <g className="promax-band-tails">
            <path d="M88 34 C98 30 104 24 110 26 C106 32 98 38 90 40 Z" fill="var(--promax-color)" />
            <path d="M88 38 C98 40 104 46 110 44 C104 50 96 48 89 43 Z" fill="var(--promax-color)" opacity="0.6" />
          </g>

          {/* Hood */}
          <path d="M60 12 C84 12 94 30 94 50 C94 70 80 82 60 82 C40 82 26 70 26 50 C26 30 36 12 60 12 Z" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="1.2" />
          {/* Hood highlight */}
          <path d="M42 20 C50 15 62 14 70 17 C60 18 50 22 44 28 Z" fill="var(--promax-silver-hi)" opacity="0.18" />
          {/* Headband */}
          <path d="M28 36 C40 30 80 30 92 36 L92 42 C80 37 40 37 28 42 Z" fill="var(--promax-color)" />
          <rect x="55" y="32.5" width="10" height="7" rx="1.5" fill="url(#promax-silver)" />

          {/* Visor */}
          <rect x="32" y="43" width="56" height="17" rx="8.5" fill="url(#promax-visor)" stroke="var(--promax-edge)" strokeWidth="1" />

          {/* Eyes: shape depends on state (CSS shows the right set) */}
          <g className="promax-eyes">
            <g className="eyes eyes-open">
              <rect className="eye" x="41" y="47.5" width="12" height="8" rx="4" fill="var(--promax-eye)" />
              <rect className="eye" x="67" y="47.5" width="12" height="8" rx="4" fill="var(--promax-eye)" />
              <circle cx="49.5" cy="49.5" r="1.4" fill="var(--promax-silver-hi)" opacity="0.9" />
              <circle cx="75.5" cy="49.5" r="1.4" fill="var(--promax-silver-hi)" opacity="0.9" />
            </g>
            <g className="eyes eyes-happy" fill="none" stroke="var(--promax-eye)" strokeWidth="3" strokeLinecap="round">
              <path d="M41 54 Q47 46 53 54" />
              <path d="M67 54 Q73 46 79 54" />
            </g>
            <g className="eyes eyes-closed" fill="none" stroke="var(--promax-eye)" strokeWidth="2.6" strokeLinecap="round">
              <path d="M41 51.5 Q47 55 53 51.5" />
              <path d="M67 51.5 Q73 55 79 51.5" />
            </g>
            <g className="eyes eyes-x" fill="none" stroke="var(--promax-eye)" strokeWidth="2.6" strokeLinecap="round">
              <path d="M43 48 L51 55 M51 48 L43 55" />
              <path d="M69 48 L77 55 M77 48 L69 55" />
            </g>
            <g className="eyes eyes-star" fill="var(--promax-eye)">
              <path d="M47 46 L48.8 50 L53 51.5 L48.8 53 L47 57 L45.2 53 L41 51.5 L45.2 50 Z" />
              <path d="M73 46 L74.8 50 L79 51.5 L74.8 53 L73 57 L71.2 53 L67 51.5 L71.2 50 Z" />
            </g>
            <g className="eyes eyes-squint" fill="var(--promax-eye)">
              <path d="M41 52 L53 49 L53 55 L41 55 Z" />
              <path d="M67 49 L79 52 L79 55 L67 55 Z" />
            </g>
          </g>

          {/* Silver lower mask */}
          <path d="M34 60 C40 64 80 64 86 60 C86 72 74 80 60 80 C46 80 34 72 34 60 Z" fill="url(#promax-silver)" opacity="0.95" />
          <path d="M44 66 L76 66" stroke="var(--promax-carbon)" strokeWidth="0.8" opacity="0.35" />
          <path d="M48 71 L72 71" stroke="var(--promax-carbon)" strokeWidth="0.8" opacity="0.3" />
          {/* Voice LED */}
          <rect className="promax-mouth" x="52" y="67.5" width="16" height="2.4" rx="1.2" fill="var(--promax-color)" />

          {/* Ear LEDs */}
          <circle className="promax-ear" cx="27" cy="52" r="3" fill="var(--promax-color)" />
          <circle className="promax-ear" cx="93" cy="52" r="3" fill="var(--promax-color)" />
        </g>
      </g>

      {/* State effects */}
      <g className="fx fx-thinking" fill="var(--promax-color)">
        <circle cx="96" cy="18" r="3" />
        <circle cx="104" cy="12" r="2.2" />
        <circle cx="110" cy="6" r="1.5" />
      </g>
      <g className="fx fx-listening" fill="none" stroke="var(--promax-color)" strokeWidth="1.6" strokeLinecap="round">
        <path d="M16 44 Q10 52 16 60" />
        <path d="M10 40 Q2 52 10 64" />
        <path d="M104 44 Q110 52 104 60" />
        <path d="M110 40 Q118 52 110 64" />
      </g>
      <g className="fx fx-sleeping" fill="var(--promax-silver)" fontFamily="var(--font-mono, monospace)" fontWeight="700">
        <text x="92" y="22" fontSize="11">z</text>
        <text x="100" y="12" fontSize="8">z</text>
      </g>
      <g className="fx fx-sparkle" fill="var(--promax-color)">
        <path d="M20 20 L22 26 L28 28 L22 30 L20 36 L18 30 L12 28 L18 26 Z" />
        <path d="M100 26 L101.2 29.5 L105 31 L101.2 32.5 L100 36 L98.8 32.5 L95 31 L98.8 29.5 Z" />
        <path d="M14 76 L15 79 L18 80 L15 81 L14 84 L13 81 L10 80 L13 79 Z" />
      </g>
      <g className="fx fx-alert">
        <circle cx="100" cy="18" r="9" fill="var(--promax-eye)" />
        <rect x="99" y="11.5" width="2.2" height="8" rx="1" fill="var(--promax-carbon-lo)" />
        <circle cx="100.1" cy="22.6" r="1.3" fill="var(--promax-carbon-lo)" />
      </g>
    </svg>
  );
}
