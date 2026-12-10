import { useEffect, useMemo, useRef, useState } from "react";
import RobotFace from "./component/RobotFace.jsx";
import { useBackend, EMOTIONS } from "./../public/JS/useBackend.js";
import { useMic } from "./../public/JS/useMic.js";

export default function App() {
  const b = useBackend();
  const mic = useMic(b.onMicChunk);
  const [demo, setDemo] = useState(false);
  const [happy, setHappy] = useState(false);
  const fileRef = useRef(null);
  const [speechLevel, setSpeechLevel] = useState(0);

  // Poll the output level while the robot talks so the mouth follows the audio.
  useEffect(() => {
    if (!b.speaking) { setSpeechLevel(0); return; }
    let raf;
    const tick = () => { setSpeechLevel(b.getSpeechLevel()); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [b.speaking, b.getSpeechLevel]);

  // Brief HAPPY after each final transcript.
  useEffect(() => {
    if (!b.transcript.final || !b.transcript.text) return;
    setHappy(true);
    const t = setTimeout(() => setHappy(false), 2000);
    return () => clearTimeout(t);
  }, [b.transcript]);

  const shown = useMemo(() => {
    if (demo) return b.emotion;
    if (b.speaking) return b.reply?.emotion || "IDLE";
    if (b.phase === "thinking") return "THINKING";
    if (b.reply?.emotion) return b.reply.emotion;
    if (b.phase === "hearing") return "CURIOUS";
    if (happy) return "HAPPY";
    return mic.status === "on" ? "LISTENING" : "IDLE";
  }, [demo, b.emotion, b.speaking, b.phase, b.reply, happy, mic.status]);

  useEffect(() => {
    if (!demo) return;
    let i = 0;
    const t = setInterval(() => b.setEmotion(EMOTIONS[i++ % EMOTIONS.length]), 1800);
    return () => clearInterval(t);
  }, [demo, b.setEmotion]);

  return (
    <main className="app">
      <RobotFace emotion={shown} level={speechLevel} speaking={b.speaking} />
      {b.reply && (
        <section className="bubble" key={b.reply.response}>
          <div className="chips">
            {b.reply.emotion && <span className="chip chip-emo">{b.reply.emotion.toLowerCase()}</span>}
            {b.reply.intent && <span className="chip">{b.reply.intent}</span>}
          </div>
          <p className="bubble-text">{b.reply.response}</p>
        </section>
      )}
      <p className={`caption ${b.transcript.final ? "" : "partial"}`}>{b.transcript.text ? `You: ${b.transcript.text}` : " "}</p>
      {b.error && <p className="err">{b.error}</p>}
      <div className="bar">
        {mic.status === "on" ? (
          <button onClick={mic.stop}>Stop listening</button>
        ) : (
          <button onClick={() => { b.unlockAudio(); mic.start(); }} disabled={mic.status === "starting"}>
            {mic.status === "error" ? "Mic blocked, retry" : "Start listening"}
          </button>
        )}
        <span className={`dot dot-${mic.status}`} title={`mic ${mic.status}`} />
        <span className="meta">backend: {b.conn} ({b.url})</span>
      </div>
      
      <div className="meter"><i style={{ width: `${Math.min(100, mic.level * 600)}%` }} /></div>
    </main>
  );
}
