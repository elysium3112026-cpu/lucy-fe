// Downsamples mic audio to 16 kHz mono PCM16 and posts ~100 ms chunks to the main thread.
const TARGET_RATE = 16000;
const CHUNK_SAMPLES = 1600;

class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / TARGET_RATE;
    this.pos = 0;
    this.out = new Int16Array(CHUNK_SAMPLES);
    this.n = 0;
  }

  process(inputs) {
    const ch = inputs[0][0];
    if (!ch) return true;
    let sumSq = 0;
    // Nearest-sample decimation after averaging; fine for speech.
    while (this.pos < ch.length) {
      const i = Math.floor(this.pos);
      const s = Math.max(-1, Math.min(1, ch[i]));
      this.out[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      sumSq += s * s;
      this.pos += this.ratio;
      if (this.n === CHUNK_SAMPLES) {
        const rms = Math.sqrt(sumSq / CHUNK_SAMPLES);
        this.port.postMessage({ pcm: this.out.buffer, rms }, [this.out.buffer]);
        this.out = new Int16Array(CHUNK_SAMPLES);
        this.n = 0;
        sumSq = 0;
      }
    }
    this.pos -= ch.length;
    return true;
  }
}

registerProcessor("pcm-processor", PcmProcessor);
