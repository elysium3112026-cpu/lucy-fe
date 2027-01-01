// A pose is every number the face is drawn from. "left" and "right" are the character's own sides, so the
// left eye is on the right of the screen. A partial pose is completed from NEUTRAL.
//
// head:  yaw, pitch -1..1 (to her left, up); roll in degrees
// body:  lean -1..1 (to her left); lift -1..1 (shoulders up)
// eyes:  x, y -1..1 where it looks (screen right, down); open 0 closed, 1 normal, 1.3 wide
//        squint 0..1 (lower lid up); pupil 0..1 (0.5 = as painted)
// brows: raise -1..1; angle -1..1 (1 = inner end up, worried; -1 = inner end down, stern); curve -1..1 (1 = arched)
// lips:  open 0..1; width 0.6..1.3; smile -1..1 (0 = as painted); pucker 0..1; skew -1..1 (to her left)
// nose:  wrinkle 0..1
// cheeks: raise 0..1
// blush: 0..1
export const NEUTRAL = {
  head: { yaw: 0, pitch: 0, roll: 0 },
  body: { lean: 0, lift: 0 },
  leftEye: { x: 0, y: 0, open: 1, squint: 0, pupil: 0.5 },
  rightEye: { x: 0, y: 0, open: 1, squint: 0, pupil: 0.5 },
  leftBrow: { raise: 0, angle: 0, curve: 0 },
  rightBrow: { raise: 0, angle: 0, curve: 0 },
  lips: { open: 0, width: 1, smile: 0.1, pucker: 0, skew: 0 },
  nose: { wrinkle: 0 },
  cheeks: { raise: 0 },
  blush: 0,
};

const eyes = (eye) => ({ leftEye: eye, rightEye: eye });
const brows = (brow) => ({ leftBrow: brow, rightBrow: brow });

export const POSES = {
  LISTENING: { head: { roll: 2, yaw: 0.15 }, ...eyes({ open: 1.05 }), ...brows({ raise: 0.25 }), lips: { smile: 0.3 } },
  THINKING: { head: { roll: -2, yaw: -0.4, pitch: 0.4 }, ...eyes({ x: 0.7, y: -0.6, open: 1 }), leftBrow: { raise: 0.7 }, rightBrow: { raise: 0.2 }, lips: { width: 0.9, smile: -0.1, pucker: 0.4 } },
  HAPPY: { head: { roll: 1.5 }, ...eyes({ open: 0.84, squint: 0.5, pupil: 0.65 }), ...brows({ raise: 0.3, curve: 0.3 }), cheeks: { raise: 0.7 }, lips: { width: 1.15, smile: 1 }, blush: 0.6 },
  EXCITED: { head: { pitch: 0.4 }, body: { lift: 0.6 }, ...eyes({ open: 1.12, pupil: 0.9 }), ...brows({ raise: 0.9, curve: 0.5 }), cheeks: { raise: 0.6 }, lips: { open: 0.5, width: 1.2, smile: 1 }, blush: 0.7 },
  CURIOUS: { head: { roll: 3.5, yaw: 0.4 }, ...eyes({ open: 1.12, pupil: 0.75 }), leftBrow: { raise: 1, curve: 0.6 }, rightBrow: { raise: 0.3 }, lips: { smile: 0.2 } },
  SURPRISED: { head: { pitch: 0.4 }, body: { lift: 0.8 }, ...eyes({ open: 1.2, pupil: 0.2 }), ...brows({ raise: 1, curve: 0.8 }), lips: { open: 0.55, width: 0.8, smile: 0, pucker: 0.5 } },
  SAD: { head: { roll: -2.5, pitch: -0.7 }, body: { lift: -0.6 }, ...eyes({ y: 0.5, open: 0.75, pupil: 0.6 }), ...brows({ raise: 0.1, angle: 1 }), lips: { width: 0.94, smile: -0.8 } },
  SLEEPY: { head: { roll: -3.5, pitch: -0.7 }, ...eyes({ y: 0.4, open: 0.35 }), ...brows({ raise: -0.2, angle: 0.2 }), lips: { smile: 0 } },
  CONFUSED: { head: { roll: -3, yaw: -0.2 }, ...eyes({ x: -0.2, open: 0.95 }), leftBrow: { raise: 0.9, angle: 0.3 }, rightBrow: { raise: -0.5, angle: -0.5 }, lips: { width: 0.9, smile: -0.4, pucker: 0.2, skew: -0.6 }, nose: { wrinkle: 0.4 } },
};

// The allowed range of every number, so a wrong value from the backend cannot distort the face.
export const LIMITS = {
  head: { yaw: [-1, 1], pitch: [-1, 1], roll: [-8, 8] },
  body: { lean: [-1, 1], lift: [-1, 1] },
  leftEye: { x: [-1, 1], y: [-1, 1], open: [0, 1.3], squint: [0, 1], pupil: [0, 1] },
  rightEye: { x: [-1, 1], y: [-1, 1], open: [0, 1.3], squint: [0, 1], pupil: [0, 1] },
  leftBrow: { raise: [-1, 1], angle: [-1, 1], curve: [-1, 1] },
  rightBrow: { raise: [-1, 1], angle: [-1, 1], curve: [-1, 1] },
  lips: { open: [0, 1], width: [0.6, 1.3], smile: [-1, 1], pucker: [0, 1], skew: [-1, 1] },
  nose: { wrinkle: [0, 1] },
  cheeks: { raise: [0, 1] },
  blush: [0, 1],
};

const within = (value, [min, max]) => (Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined);

// Keeps the known numbers of a pose from the backend, within their limits. Returns null without one.
export function readPose(face) {
  if (!face || typeof face !== "object") return null;
  const pose = {};
  for (const [part, limit] of Object.entries(LIMITS)) {
    if (Array.isArray(limit)) {
      const value = within(face[part], limit);
      if (value !== undefined) pose[part] = value;
      continue;
    }
    for (const [key, range] of Object.entries(limit)) {
      const value = within(face[part]?.[key], range);
      if (value !== undefined) (pose[part] ??= {})[key] = value;
    }
  }
  return pose;
}

// Lip shapes while talking, laid over the emotion.
export const TALK_LIPS = [
  { open: 0.12, width: 1.02, pucker: 0 },
  { open: 0.5, width: 0.98, pucker: 0 },
  { open: 0.3, width: 1.1, pucker: 0 },
  { open: 0.35, width: 0.8, pucker: 0.7 },
  { open: 0.04, width: 1, pucker: 0 },
  { open: 0.22, width: 0.86, pucker: 0.4 },
];

export function completePose(...partials) {
  const pose = structuredClone(NEUTRAL);
  for (const partial of partials) {
    for (const [part, value] of Object.entries(partial || {})) {
      if (typeof value === "number") pose[part] = value;
      else pose[part] = { ...pose[part], ...value };
    }
  }
  return pose;
}

// Moves `current` part of the way to `target`; `rate` picks the speed of each part.
export function approach(current, target, rate) {
  for (const [part, value] of Object.entries(target)) {
    const k = rate(part);
    if (typeof value === "number") current[part] += (value - current[part]) * k;
    else for (const key of Object.keys(value)) current[part][key] += (value[key] - current[part][key]) * k;
  }
}

// Like approach for one part, but it also gathers and loses speed gradually, without overshooting.
// `speeds` keeps how fast each number is moving between calls.
export function glide(current, target, speeds, rate, seconds) {
  const fade = Math.exp(-rate * seconds);
  for (const [key, goal] of Object.entries(target)) {
    const away = current[key] - goal;
    const push = ((speeds[key] ?? 0) + rate * away) * seconds;
    speeds[key] = ((speeds[key] ?? 0) - rate * push) * fade;
    current[key] = goal + (away + push) * fade;
  }
}
