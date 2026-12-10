import { useCallback, useEffect, useRef, useState } from "react";

// Continuously captures the mic as 16 kHz mono PCM16 chunks and hands each to onChunk(ArrayBuffer, rms).
// Needs a user gesture to start (browser mic permission); afterwards it stays open and
// re-opens itself if the input device drops.
export function useMic(onChunk) {
  const [status, setStatus] = useState("off"); // off | starting | on | error
  const [level, setLevel] = useState(0);
  const ref = useRef({});
  const cb = useRef(onChunk);
  cb.current = onChunk;

  const stop = useCallback(() => {
    const r = ref.current;
    r.wanted = false;
    r.stream?.getTracks().forEach((t) => t.stop());
    r.ctx?.close().catch(() => {});
    ref.current = {};
    setStatus("off");
    setLevel(0);
  }, []);

  const start = useCallback(async () => {
    if (ref.current.ctx) return;
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });

      const ctx = new AudioContext();
      await ctx.audioWorklet.addModule("/JS/pcm-worklet.js");
      const src = ctx.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(ctx, "pcm-processor");

      node.port.onmessage = (e) => {
        cb.current?.(e.data.pcm, e.data.rms);
        setLevel(e.data.rms);
      };

      src.connect(node);
      ref.current = { stream, ctx, wanted: true };
      stream.getAudioTracks()[0].onended = () => {
        if (!ref.current.wanted) return;
        stop();
        setTimeout(start, 1000); // keep listening: reopen after device drop
      };

      setStatus("on");

    } catch (err) {
      console.error("mic error", err);
      setStatus("error");
    }
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { status, level, start, stop };
}
