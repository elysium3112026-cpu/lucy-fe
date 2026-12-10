// The one place that knows how the backend delivers TTS (lucy-core, /ws/stt):
// after a `final` with `audio_sample_rate`, ONE binary WS frame follows: a complete clip of
// mono int16 little-endian PCM at that rate (Piper, likely 22050 Hz). It is not streamed.
import { TtsPlayer } from "./ttsPlayer.js";

const FALLBACK_RATE = 22050; // only if a clip arrives without a preceding announced rate

export function createTts(onSpeaking) {
  const player = new TtsPlayer(onSpeaking);
  let nextRate = 0;
  return {
    player,
    // Called when a final announces that audio follows.
    expectAudio(rate) { nextRate = rate; },
    // Binary WebSocket frame from the backend.
    onBinary(buf) {
      const sampleRate = nextRate || FALLBACK_RATE;
      nextRate = 0;
      player.playPcm(buf, { sampleRate, channels: 1, format: "int16" })
        .catch((err) => console.error("tts playback failed", err));
    },
  };
}

// Mock: synthesize ~2.6 s of speech-like audio (syllable-shaped bursts) to test the mouth offline.
export async function playMockSpeech(player) {
  const ctx = await player.unlock();
  const rate = 24000, secs = 2.6;
  const ab = ctx.createBuffer(1, rate * secs, rate);
  const d = ab.getChannelData(0);
  const syll = [0.0, 0.32, 0.6, 0.95, 1.2, 1.55, 1.95];
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    let env = 0;
    for (const s of syll) { const x = (t - s) / 0.22; if (x > 0 && x < 1) env = Math.max(env, Math.sin(Math.PI * x) ** 2); }
    const f = 150 + 30 * Math.sin(t * 5);
    d[i] = env * 0.35 * (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(4 * Math.PI * f * t));
  }
  player.playBuffer(ab);
}
