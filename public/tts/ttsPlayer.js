// Format-agnostic audio output. Knows nothing about the backend protocol; see adapter.js for that.
// Everything plays through one AnalyserNode so the face can read the live output level.
export class TtsPlayer {
  constructor(onSpeaking) {
    this.onSpeaking = onSpeaking;
    this.ctx = null;
    this.analyser = null;
    this.buf = null;
    this.sources = new Set();
    this.nextTime = 0;
    this.speaking = false;
    this.offTimer = 0;
  }

  // Must be called from a user gesture at least once (autoplay policy).
  async unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.connect(this.ctx.destination);
      this.buf = new Uint8Array(this.analyser.fftSize);
    }
    if (this.ctx.state !== "running") await this.ctx.resume();
    return this.ctx;
  }

  _setSpeaking(v) {
    if (v === this.speaking) return;
    this.speaking = v;
    this.onSpeaking?.(v);
  }

  // Schedule an AudioBuffer gaplessly after whatever is already queued.
  playBuffer(audioBuffer) {
    const ctx = this.ctx;
    if (!ctx) return;
    clearTimeout(this.offTimer);
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(this.analyser);
    const at = Math.max(ctx.currentTime + 0.03, this.nextTime);
    src.start(at);
    this.nextTime = at + audioBuffer.duration;
    this.sources.add(src);
    this._setSpeaking(true);
    src.onended = () => {
      this.sources.delete(src);
      if (this.sources.size === 0) {
        // Short grace period so gaps between streamed chunks don't flicker the face.
        this.offTimer = setTimeout(() => this.sources.size === 0 && this._setSpeaking(false), 150);
      }
    };
  }

  // A raw PCM clip or chunk. format: "int16" | "float32" (little-endian, interleaved).
  async playPcm(arrayBuffer, { sampleRate, channels = 1, format = "int16" }) {
    await this.unlock();
    const bytes = format === "float32" ? 4 : 2;
    const usable = arrayBuffer.byteLength - (arrayBuffer.byteLength % bytes); // whole samples only
    const view = format === "float32" ? new Float32Array(arrayBuffer, 0, usable / 4) : new Int16Array(arrayBuffer, 0, usable / 2);
    const frames = Math.floor(view.length / channels);
    const ab = this.ctx.createBuffer(channels, frames, sampleRate);
    for (let c = 0; c < channels; c++) {
      const out = ab.getChannelData(c);
      for (let i = 0; i < frames; i++) {
        const v = view[i * channels + c];
        out[i] = format === "float32" ? v : v / 32768;
      }
    }
    this.playBuffer(ab);
  }

  stop() {
    clearTimeout(this.offTimer);
    for (const s of this.sources) { s.onended = null; try { s.stop(); } catch { /* already stopped */ } }
    this.sources.clear();
    this.nextTime = 0;
    this._setSpeaking(false);
  }

  // RMS of what is being played right now, 0..1.
  getLevel() {
    if (!this.analyser || !this.speaking) return 0;
    this.analyser.getByteTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) { const v = (this.buf[i] - 128) / 128; sum += v * v; }
    return Math.sqrt(sum / this.buf.length);
  }

  close() { this.stop(); this.ctx?.close().catch(() => {}); this.ctx = null; }
}
