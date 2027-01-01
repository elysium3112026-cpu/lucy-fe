// Works out how the mouth moves from the speech itself, before it is played.
const FRAME_SECONDS = 0.01;
const LEAD_SECONDS = 0.02; // the face follows a little late, so it is told early
const SAMPLE_RATE = 24000;
const QUIET = 0.06; // share of the loudest speech below which the mouth is closed

const clamp = (value) => Math.min(1, Math.max(0, value));

function decode(base64) {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(bytes.buffer);
}

// Loudness of each frame in three bands: below 900 Hz, up to 3000 Hz, and above (hissing sounds such as "s").
function bands(samples) {
  const size = Math.round(SAMPLE_RATE * FRAME_SECONDS);
  const follow = (hertz) => 1 - Math.exp((-2 * Math.PI * hertz) / SAMPLE_RATE);
  const lowRate = follow(900);
  const midRate = follow(3000);
  const frames = [];
  let low = 0;
  let lowMid = 0;
  for (let start = 0; start < samples.length; start += size) {
    const end = Math.min(samples.length, start + size);
    const sum = [0, 0, 0];
    for (let i = start; i < end; i++) {
      low += (samples[i] - low) * lowRate;
      lowMid += (samples[i] - lowMid) * midRate;
      sum[0] += low ** 2;
      sum[1] += (lowMid - low) ** 2;
      sum[2] += (samples[i] - lowMid) ** 2;
    }
    frames.push(sum.map((value) => Math.sqrt(value / (end - start))));
  }
  return frames;
}

// Averages over the neighbours, so the mouth does not tremble.
const smooth = (values, reach) =>
  values.map((_, i) => {
    const near = values.slice(Math.max(0, i - reach), i + reach + 1);
    return near.reduce((sum, value) => sum + value, 0) / near.length;
  });

const level = (values, share) => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) * share)] || 1e-6;

// Returns mouthAt(seconds): { open, width, pucker, loudness } at that moment of the speech.
export async function readMouth(base64) {
  const frames = bands((await decode(base64)).getChannelData(0));
  const voiced = smooth(frames.map(([low, mid]) => Math.hypot(low, mid)), 3);
  const loudest = level(voiced, 0.95);
  // "ee" and "s" are bright and spread the lips, "oo" and "w" are dark and round them
  const bright = smooth(frames.map(([low, mid]) => mid / (low + mid + 1e-6)), 4);
  const spoken = bright.filter((_, i) => voiced[i] > loudest * 0.2);
  const dark = level(spoken, 0.15);
  const range = Math.max(0.05, level(spoken, 0.85) - dark);
  const hiss = smooth(frames.map(([low, mid, high]) => high / (low + mid + high + 1e-6)), 3);

  const shapes = voiced.map((value, i) => {
    const loudness = clamp((value / loudest - QUIET) / (1 - QUIET));
    const spread = clamp((bright[i] - dark) / range);
    const teeth = hiss[i] > 0.5 && frames[i][2] > loudest * 0.1 ? 0.12 : 0; // "s" and "sh" show the teeth
    return {
      open: Math.max(teeth, 0.5 * loudness ** 0.8 * (1 - 0.25 * spread)),
      width: 1 + loudness * (0.16 * spread - 0.12),
      pucker: 0.5 * loudness * (1 - spread) ** 2,
      loudness,
    };
  });
  const closed = { open: 0, width: 1, pucker: 0, loudness: 0 };
  return (seconds) => shapes[Math.round((seconds + LEAD_SECONDS) / FRAME_SECONDS)] ?? closed;
}
