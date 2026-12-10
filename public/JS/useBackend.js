import { useCallback, useEffect, useRef, useState } from "react";
import { createTts, playMockSpeech } from "../tts/adapter.js";

export const EMOTIONS = [
  "IDLE", "CURIOUS", "LISTENING", "THINKING", "HAPPY",
  "SAD", "SURPRISED", "CONFUSED", "SLEEPY", "EXCITED",
];

const WS_URL = import.meta.env.VITE_LUCY_WS_URL || "ws://127.0.0.1:8000/ws/stt";

// Utterance gating. The backend has no VAD, so the frontend decides when speech
// starts (send audio) and ends (send {"type":"end"}).
const CHUNK_MS = 100;
const SPEECH_RMS = 0.015;
const PREROLL_CHUNKS = 3;      // audio kept from just before speech starts
const END_SILENCE_MS = 800;
const MAX_UTTERANCE_MS = 25000; // backend forces a final at 30 s
const FINAL_TIMEOUT_MS = 15000;

// Protocol (lucy-core, /ws/stt):
//   client -> server: binary 16 kHz mono int16 LE PCM, then text {"type":"end"}
//   server -> client: {type:"partial",text}
//                     {type:"final",text,response?,audio_sample_rate?}  then, if audio_sample_rate is
//                       present, ONE binary frame: the reply as mono int16 PCM at that rate
//                     {type:"error",message}
export function useBackend() {
  const [conn, setConn] = useState("connecting");
  const [phase, setPhase] = useState("idle"); // idle | hearing | thinking
  const [emotion, setEmotion] = useState("IDLE"); // set by demo / future backend events
  const [transcript, setTranscript] = useState({ text: "", final: false });
  const [reply, setReply] = useState(null); // {response, intent?, emotion?}: intent/emotion not sent by backend yet
  const [error, setError] = useState("");
  const wsRef = useRef(null);
  const [speaking, setSpeaking] = useState(false);
  const speakingRef = useRef(false);
  const ttsRef = useRef(null);
  if (!ttsRef.current) {
    ttsRef.current = createTts((v) => { speakingRef.current = v; setSpeaking(v); });
  }
  const g = useRef({ speaking: false, silenceMs: 0, ms: 0, preroll: [], waiting: false, timer: 0 });

  const setWaiting = useCallback((on) => {
    const s = g.current;
    s.waiting = on;
    clearTimeout(s.timer);
    if (on) s.timer = setTimeout(() => { s.waiting = false; setPhase("idle"); }, FINAL_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    let closed = false;
    let retry;
    const open = () => {
      const ws = new WebSocket(WS_URL);
      ws.binaryType = "arraybuffer";
      wsRef.current = ws;
      ws.onopen = () => { setConn("open"); setError(""); };
      ws.onmessage = (e) => {
        if (typeof e.data !== "string") {
          // The spoken reply: one complete PCM clip right after a final that announced its rate.
          setWaiting(false);
          setPhase("idle");
          ttsRef.current.onBinary(e.data);
          return;
        }
        let msg;
        try { msg = JSON.parse(e.data); } catch { return; }
        if (msg.type === "partial") setTranscript({ text: msg.text, final: false });
        else if (msg.type === "final") {
          setTranscript({ text: msg.text, final: true });
          const emo = String(msg.emotion || "").toUpperCase(); // not sent yet; ready for when it is
          setReply(msg.response
            ? { response: msg.response, intent: msg.intent || "", emotion: EMOTIONS.includes(emo) ? emo : "" }
            : null);
          if (msg.response && msg.audio_sample_rate) {
            ttsRef.current.expectAudio(msg.audio_sample_rate); // keep "thinking" until the clip arrives
          } else {
            setWaiting(false);
            setPhase("idle");
          }
        } else if (msg.type === "error") {
          setError(msg.message || "backend error");
          setWaiting(false);
          setPhase("idle");
        }
      };
      ws.onclose = () => {
        setConn("connecting");
        g.current.speaking = false;
        setWaiting(false);
        setPhase("idle");
        if (!closed) retry = setTimeout(open, 1500);
      };
      ws.onerror = () => ws.close();
    };
    open();
    return () => { closed = true; clearTimeout(retry); clearTimeout(g.current.timer); wsRef.current?.close(); };
  }, [setWaiting]);

  const send = (data) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) { ws.send(data); return true; }
    return false;
  };

  const endUtterance = useCallback(() => {
    const s = g.current;
    if (!s.speaking) return;
    s.speaking = false; s.silenceMs = 0; s.ms = 0; s.preroll = [];
    if (send(JSON.stringify({ type: "end" }))) { setWaiting(true); setPhase("thinking"); }
    else setPhase("idle");
  }, [setWaiting]);

  // Called for every ~100 ms mic chunk. Only speech (plus a short preroll) is sent.
  const onMicChunk = useCallback((pcm, rms) => {
    const s = g.current;
    // Ignore the mic while the robot is talking (avoids transcribing its own voice) or while transcribing.
    if (s.waiting || speakingRef.current) return;
    const loud = rms > SPEECH_RMS;
    if (!s.speaking) {
      if (!loud) {
        s.preroll.push(pcm);
        if (s.preroll.length > PREROLL_CHUNKS) s.preroll.shift();
        return;
      }
      s.speaking = true; s.silenceMs = 0; s.ms = 0;
      setPhase("hearing");
      setReply(null);
      setTranscript({ text: "", final: false });
      for (const b of s.preroll) send(b);
      s.preroll = [];
    }
    send(pcm);
    s.ms += CHUNK_MS;
    s.silenceMs = loud ? 0 : s.silenceMs + CHUNK_MS;
    if (s.silenceMs >= END_SILENCE_MS || s.ms >= MAX_UTTERANCE_MS) endUtterance();
  }, [endUtterance]);

  // Decode an audio file, resample to 16 kHz mono and stream it as one utterance.
  const sendFile = useCallback(async (file) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) { setError("backend not connected"); return; }
    setError("");
    try {
      const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await file.arrayBuffer());
      const f32 = new Float32Array(audio.length);
      for (let c = 0; c < audio.numberOfChannels; c++) {
        const d = audio.getChannelData(c);
        for (let i = 0; i < d.length; i++) f32[i] += d[i] / audio.numberOfChannels;
      }
      const i16 = new Int16Array(f32.length);
      for (let i = 0; i < f32.length; i++) i16[i] = Math.max(-1, Math.min(1, f32[i])) * 32767;
      if (i16.length > 30 * 16000) setError("file longer than 30 s: backend will split it");
      setTranscript({ text: "", final: false });
      setPhase("thinking");
      for (let o = 0; o < i16.length; o += 3200) ws.send(i16.slice(o, o + 3200).buffer);
      ws.send(JSON.stringify({ type: "end" }));
      setWaiting(true);
    } catch (err) {
      setError(`could not decode file: ${err.message}`);
      setPhase("idle");
    }
  }, [setWaiting]);

  useEffect(() => () => ttsRef.current.player.close(), []);
  const unlockAudio = useCallback(() => ttsRef.current.player.unlock(), []);
  const stopSpeech = useCallback(() => ttsRef.current.player.stop(), []);
  const mockSpeak = useCallback(() => playMockSpeech(ttsRef.current.player), []);
  const getSpeechLevel = useCallback(() => ttsRef.current.player.getLevel(), []);

  return { speaking, unlockAudio, stopSpeech, mockSpeak, getSpeechLevel, conn, phase, emotion, setEmotion, transcript, reply, error, onMicChunk, endUtterance, sendFile, url: WS_URL };
}
