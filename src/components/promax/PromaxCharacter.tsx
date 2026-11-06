import type { PromaxState } from "@/services/promax-mascot";
import { isPromaxPose, POSE_EYES } from "@/services/promax-poses";

/**
 * Original full-body PROMAX ninja in SVG: carbon suit, silver headband with the "M" plate,
 * ice-blue eyes, silver scarf and an aura in the current workspace color. Idle poses come from
 * `pose` (see src/services/promax-poses.ts); all motion lives in src/styles/promax.css.
 */
export function PromaxCharacter({ state, size = 88, pose }: { state: PromaxState; size?: number; pose?: string | undefined }) {
  const activePose = state === "idle" && isPromaxPose(pose) ? pose : undefined;
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className="promax-svg"
      data-state={state}
      data-pose={activePose}
      data-eyes={activePose ? POSE_EYES[activePose] : undefined}
      role="img"
      aria-label={`Mascote PROMAX — ${state}`}
    >
      <defs>
        <radialGradient id="promax-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--promax-color)" stopOpacity="0.35" />
          <stop offset="70%" stopColor="var(--promax-color)" stopOpacity="0.05" />
          <stop offset="100%" stopColor="var(--promax-color)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="promax-carbon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--promax-carbon-hi)" />
          <stop offset="55%" stopColor="var(--promax-carbon)" />
          <stop offset="100%" stopColor="var(--promax-carbon-lo)" />
        </linearGradient>
        <linearGradient id="promax-silver" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--promax-silver-hi)" />
          <stop offset="60%" stopColor="var(--promax-silver)" />
          <stop offset="100%" stopColor="var(--promax-silver-lo)" />
        </linearGradient>
        <linearGradient id="promax-visor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--promax-visor-hi)" />
          <stop offset="100%" stopColor="var(--promax-visor)" />
        </linearGradient>
      </defs>

      <circle className="promax-aura" cx="60" cy="62" r="54" fill="url(#promax-aura)" />
      <ellipse className="promax-shadow" cx="60" cy="112" rx="18" ry="3" fill="var(--promax-carbon-lo)" opacity="0.7" />

      {/* Meditation ring */}
      <circle className="prop prop-ring" cx="60" cy="70" r="30" fill="none" stroke="var(--promax-eye)" strokeWidth="1" opacity="0.5" />

      <g className="promax-body-group">
        {/* Scarf behind the body */}
        <g className="promax-scarf">
          <path d="M70 62 C80 60 88 64 96 60 C92 68 84 72 72 69 Z" fill="url(#promax-silver)" />
          <path d="M70 66 C78 70 84 78 92 78 C86 82 78 78 71 71 Z" fill="var(--promax-silver)" opacity="0.65" />
        </g>

        {/* Legs */}
        <g className="promax-leg promax-leg-l">
          <rect x="50" y="86" width="9" height="18" rx="4" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="0.6" />
          <ellipse cx="54" cy="105" rx="6.5" ry="3.2" fill="url(#promax-silver)" />
        </g>
        <g className="promax-leg promax-leg-r">
          <rect x="61" y="86" width="9" height="18" rx="4" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="0.6" />
          <ellipse cx="66" cy="105" rx="6.5" ry="3.2" fill="url(#promax-silver)" />
        </g>

        {/* Torso */}
        <rect x="44" y="60" width="32" height="30" rx="11" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="0.8" />
        <path d="M52 62 L60 70 L68 62" fill="none" stroke="var(--promax-silver-lo)" strokeWidth="1" opacity="0.6" />
        {/* Belt */}
        <rect x="44" y="79" width="32" height="5" rx="2" fill="url(#promax-silver)" />
        <rect className="promax-buckle" x="56.5" y="78" width="7" height="7" rx="1.5" fill="var(--promax-carbon)" stroke="var(--promax-silver-hi)" strokeWidth="0.8" />
        <circle className="promax-emblem-led" cx="60" cy="81.5" r="1.2" fill="var(--promax-color)" />

        {/* Props held in front */}
        <g className="prop prop-scroll">
          <rect x="45" y="70" width="30" height="16" rx="2" fill="var(--promax-silver-hi)" stroke="var(--promax-silver-lo)" strokeWidth="0.8" />
          <path d="M50 75 H70 M50 78.5 H70 M50 82 H64" stroke="var(--promax-silver-lo)" strokeWidth="1" />
        </g>
        <g className="prop prop-blade">
          <rect x="34" y="80" width="52" height="2.6" rx="1.3" fill="var(--promax-silver-hi)" />
          <rect x="33" y="78.8" width="7" height="5" rx="1" fill="var(--promax-carbon)" stroke="var(--promax-silver)" strokeWidth="0.6" />
          <circle className="spark" cx="60" cy="78" r="0.9" fill="var(--promax-attention, #FF9F1C)" />
          <circle className="spark" cx="63" cy="76.5" r="0.7" fill="var(--promax-attention, #FF9F1C)" />
        </g>

        {/* Arms (pivot at the shoulder) */}
        <g className="promax-arm promax-arm-l">
          <rect x="40" y="62" width="8" height="22" rx="4" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="0.6" />
          <circle cx="44" cy="85" r="3.8" fill="url(#promax-silver)" />
        </g>
        <g className="promax-arm promax-arm-r">
          <rect x="72" y="62" width="8" height="22" rx="4" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="0.6" />
          <circle cx="76" cy="85" r="3.8" fill="url(#promax-silver)" />
          {/* Tea cup in the right hand */}
          <g className="prop prop-tea">
            <rect x="72" y="86" width="8" height="7" rx="1.6" fill="var(--promax-silver-hi)" />
            <path d="M80 88 Q83 89.5 80 91" fill="none" stroke="var(--promax-silver-hi)" strokeWidth="1" />
          </g>
          {/* Shuriken in the right hand */}
          <g className="prop prop-shuriken-hand">
            <path d="M76 85 L78 89 L82 91 L78 93 L76 97 L74 93 L70 91 L74 89 Z" fill="var(--promax-silver-hi)" />
          </g>
        </g>

        <g className="promax-head">
          {/* Headband tails (left, like the reference) */}
          <g className="promax-band-tails">
            <path d="M37 30 C28 28 22 32 16 38 C24 36 30 36 38 35 Z" fill="url(#promax-silver)" />
            <path d="M37 33 C30 36 26 42 22 46 C29 43 33 40 39 37 Z" fill="var(--promax-silver)" opacity="0.6" />
          </g>

          {/* Hood */}
          <circle cx="60" cy="38" r="25" fill="url(#promax-carbon)" stroke="var(--promax-edge)" strokeWidth="1" />
          <path d="M44 22 C50 16 62 15 70 18 C60 19 52 22 46 28 Z" fill="var(--promax-silver-hi)" opacity="0.14" />

          {/* Headband with the M plate */}
          <path d="M35.5 27 C46 21 74 21 84.5 27 L85 34 C74 29 46 29 35 34 Z" fill="url(#promax-silver)" />
          <rect x="53.5" y="21.5" width="13" height="11" rx="2" fill="var(--promax-silver-hi)" stroke="var(--promax-carbon-lo)" strokeWidth="0.8" />
          <text x="60" y="30.4" textAnchor="middle" fontSize="9" fontWeight="800" fontFamily="var(--font-sans, sans-serif)" fill="var(--promax-carbon-lo)">M</text>

          {/* Visor */}
          <rect x="39" y="35" width="42" height="17" rx="8.5" fill="url(#promax-visor)" stroke="var(--promax-edge)" strokeWidth="0.8" />

          <g className="promax-eyes">
            <g className="eyes eyes-open">
              <g className="eye">
                <circle cx="51" cy="43.5" r="4.2" fill="var(--promax-eye)" />
                <circle cx="51" cy="43.5" r="2" fill="var(--promax-visor)" />
                <circle cx="52.4" cy="42.1" r="0.9" fill="var(--promax-silver-hi)" />
              </g>
              <g className="eye">
                <circle cx="69" cy="43.5" r="4.2" fill="var(--promax-eye)" />
                <circle cx="69" cy="43.5" r="2" fill="var(--promax-visor)" />
                <circle cx="70.4" cy="42.1" r="0.9" fill="var(--promax-silver-hi)" />
              </g>
            </g>
            <g className="eyes eyes-happy" fill="none" stroke="var(--promax-eye)" strokeWidth="2.6" strokeLinecap="round">
              <path d="M46 46 Q51 39.5 56 46" />
              <path d="M64 46 Q69 39.5 74 46" />
            </g>
            <g className="eyes eyes-closed" fill="none" stroke="var(--promax-eye)" strokeWidth="2.4" strokeLinecap="round">
              <path d="M46 43 Q51 47 56 43" />
              <path d="M64 43 Q69 47 74 43" />
            </g>
            <g className="eyes eyes-x" fill="none" stroke="var(--promax-eye)" strokeWidth="2.4" strokeLinecap="round">
              <path d="M47.5 40 L54.5 47 M54.5 40 L47.5 47" />
              <path d="M65.5 40 L72.5 47 M72.5 40 L65.5 47" />
            </g>
            <g className="eyes eyes-star" fill="var(--promax-eye)">
              <path d="M51 38.5 L52.6 42 L56.5 43.5 L52.6 45 L51 48.5 L49.4 45 L45.5 43.5 L49.4 42 Z" />
              <path d="M69 38.5 L70.6 42 L74.5 43.5 L70.6 45 L69 48.5 L67.4 45 L63.5 43.5 L67.4 42 Z" />
            </g>
            <g className="eyes eyes-squint" fill="var(--promax-eye)">
              <path d="M46 44 L56 41 L56 46.5 L46 46.5 Z" />
              <path d="M64 41 L74 44 L74 46.5 L64 46.5 Z" />
            </g>
          </g>

          {/* Voice LED under the visor */}
          <rect className="promax-mouth" x="55" y="55" width="10" height="1.8" rx="0.9" fill="var(--promax-eye)" opacity="0.8" />
          <circle className="promax-ear" cx="35.5" cy="44" r="2" fill="var(--promax-color)" />
          <circle className="promax-ear" cx="84.5" cy="44" r="2" fill="var(--promax-color)" />
        </g>
      </g>

      {/* Thrown shuriken */}
      <g className="prop prop-shuriken-fly">
        <path d="M100 50 L102 54 L106 56 L102 58 L100 62 L98 58 L94 56 L98 54 Z" fill="var(--promax-silver-hi)" />
      </g>
      {/* Tea steam */}
      <g className="prop prop-steam" fill="none" stroke="var(--promax-silver)" strokeWidth="0.9" strokeLinecap="round">
        <path d="M74 84 Q72 81 74 78" />
        <path d="M78 84 Q76 80 78 77" />
      </g>
      {/* Music notes */}
      <g className="prop prop-notes" fill="var(--promax-silver)">
        <circle cx="90" cy="30" r="2" />
        <circle cx="98" cy="22" r="1.6" />
        <circle cx="104" cy="32" r="1.3" />
      </g>
      {/* Confetti */}
      <g className="prop prop-confetti">
        <rect x="30" y="10" width="3" height="5" rx="1" fill="var(--promax-color)" />
        <rect x="50" y="4" width="3" height="5" rx="1" fill="var(--promax-silver-hi)" />
        <rect x="72" y="6" width="3" height="5" rx="1" fill="var(--promax-eye)" />
        <rect x="90" y="12" width="3" height="5" rx="1" fill="var(--promax-color)" />
      </g>

      {/* State effects */}
      <g className="fx fx-thinking" fill="var(--promax-eye)">
        <circle cx="92" cy="18" r="3" />
        <circle cx="100" cy="12" r="2.2" />
        <circle cx="106" cy="6" r="1.5" />
      </g>
      <g className="fx fx-listening" fill="none" stroke="var(--promax-eye)" strokeWidth="1.6" strokeLinecap="round">
        <path d="M24 34 Q18 42 24 50" />
        <path d="M18 30 Q10 42 18 54" />
        <path d="M96 34 Q102 42 96 50" />
        <path d="M102 30 Q110 42 102 54" />
      </g>
      <g className="fx fx-sleeping" fill="var(--promax-eye)" fontFamily="var(--font-mono, monospace)" fontWeight="700">
        <text x="86" y="16" fontSize="11">z</text>
        <text x="95" y="8" fontSize="8">z</text>
      </g>
      <g className="fx fx-sparkle" fill="var(--promax-silver-hi)">
        <path d="M20 18 L22 24 L28 26 L22 28 L20 34 L18 28 L12 26 L18 24 Z" />
        <path d="M96 18 L97.2 21.5 L101 23 L97.2 24.5 L96 28 L94.8 24.5 L91 23 L94.8 21.5 Z" />
        <path d="M14 70 L15 73 L18 74 L15 75 L14 78 L13 75 L10 74 L13 73 Z" />
      </g>
      <g className="fx fx-alert">
        <circle cx="96" cy="16" r="8" fill="var(--promax-eye)" />
        <rect x="95" y="10" width="2.2" height="7" rx="1" fill="var(--promax-carbon-lo)" />
        <circle cx="96.1" cy="20" r="1.2" fill="var(--promax-carbon-lo)" />
      </g>
    </svg>
  );
}
