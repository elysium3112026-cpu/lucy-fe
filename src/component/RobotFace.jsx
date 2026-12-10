// SVG robot face. Each emotion maps to eye + mouth shapes; blinking and a talking
// mouth (driven by `level`) are layered on top via CSS / props.
const EYES = {
  IDLE:      { h: 1,    tilt: 0,   lid: 0 },
  CURIOUS:   { h: 1.15, tilt: -8,  lid: 0 },
  LISTENING: { h: 1.2,  tilt: 0,   lid: 0 },
  THINKING:  { h: 0.7,  tilt: 6,   lid: 0.25 },
  HAPPY:     { h: 0.45, tilt: 0,   lid: 0, arc: "up" },
  SAD:       { h: 0.9,  tilt: 14,  lid: 0.35 },
  SURPRISED: { h: 1.5,  tilt: 0,   lid: 0 },
  CONFUSED:  { h: 1,    tilt: -14, lid: 0.15, asym: true },
  SLEEPY:    { h: 0.25, tilt: 0,   lid: 0.6 },
  EXCITED:   { h: 1.3,  tilt: 0,   lid: 0, arc: "up" },
};

const MOUTH = {
  IDLE: "M 80 180 Q 100 186 120 180",
  CURIOUS: "M 88 182 Q 100 178 112 184",
  LISTENING: "M 86 182 Q 100 190 114 182",
  THINKING: "M 88 184 L 112 184",
  HAPPY: "M 70 172 Q 100 208 130 172",
  SAD: "M 76 190 Q 100 168 124 190",
  SURPRISED: "M 92 176 Q 100 172 108 176 Q 112 196 100 198 Q 88 196 92 176 Z",
  CONFUSED: "M 78 186 Q 90 176 100 186 T 122 184",
  SLEEPY: "M 90 184 Q 100 188 110 184",
  EXCITED: "M 66 168 Q 100 214 134 168 Z",
};

function Eye({ cx, cfg, flip }) {
  const w = 30, base = 34;
  const h = base * cfg.h * (cfg.asym && flip ? 0.6 : 1);
  const rot = cfg.tilt * (flip ? -1 : 1);
  return (
    <g transform={`rotate(${rot} ${cx} 110)`} className="eye">
      {cfg.arc ? (
        <path d={`M ${cx - w / 2} 116 Q ${cx} ${100 - h / 2} ${cx + w / 2} 116`}
              className="eye-arc" fill="none" strokeWidth="7" strokeLinecap="round" />
      ) : (
        <>
          <ellipse cx={cx} cy="110" rx={w / 2} ry={h / 2} className="eye-ball" />
          <circle cx={cx + 3} cy={110 - h / 6} r="4" className="eye-shine" />
          {cfg.lid > 0 && (
            <rect x={cx - w / 2 - 2} y={110 - h / 2 - 2} width={w + 4} height={h * cfg.lid + 2} className="eye-lid" />
          )}
        </>
      )}
    </g>
  );
}

export default function RobotFace({ emotion = "IDLE", level = 0, speaking = false }) {
  const cfg = EYES[emotion] || EYES.IDLE;
  // While speaking, open the mouth with audio/level; otherwise use the emotion mouth.
  const open = Math.min(1, level * 4);
  const talk = speaking ? `M 82 178 Q 100 ${182 + open * 26} 118 178 Q 100 ${178 - open * 4} 82 178 Z` : null;
  return (
    <svg viewBox="0 0 200 240" className={`face face-${emotion.toLowerCase()}${speaking ? " face-talking" : ""}`} role="img" aria-label={`Robot feeling ${emotion}`}>
      <line x1="100" y1="12" x2="100" y2="32" className="antenna" strokeWidth="4" />
      <circle cx="100" cy="10" r="6" className={`bulb ${emotion === "LISTENING" ? "bulb-on" : ""}`} />
      <rect x="20" y="32" width="160" height="176" rx="44" className="head" />
      <rect x="36" y="56" width="128" height="140" rx="30" className="screen" />
      <g className="eyes">
        <Eye cx={72} cfg={cfg} />
        <Eye cx={128} cfg={cfg} flip />
      </g>
      <path d={talk || MOUTH[emotion] || MOUTH.IDLE} className="mouth" fill={talk || emotion === "SURPRISED" || emotion === "EXCITED" ? "currentColor" : "none"} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
