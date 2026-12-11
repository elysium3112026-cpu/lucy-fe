import { useEffect, useState } from "react";
import RobotFace from "./component/RobotFace.jsx";
import { useLiveKit } from "./voice/useLiveKit.js";

const EMOTION_BY_STATE = { listening: "LISTENING", thinking: "THINKING" };

export default function App() {
  const v = useLiveKit();
  const speaking = v.agentState === "speaking";
  const [speechLevel, setSpeechLevel] = useState(0);

  // Poll the output level while the robot talks so the mouth follows the audio.
  useEffect(() => {
    if (!speaking) { setSpeechLevel(0); return; }
    let raf;
    const tick = () => { setSpeechLevel(v.getSpeechLevel()); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speaking, v.getSpeechLevel]);

  return (
    <main className="app">
      <RobotFace emotion={EMOTION_BY_STATE[v.agentState] || "IDLE"} level={speechLevel} speaking={speaking} />
      {v.reply && (
        <section className="bubble">
          <p className="bubble-text">{v.reply}</p>
        </section>
      )}
      <p className="caption">{v.transcript ? `You: ${v.transcript}` : " "}</p>
      {v.error && <p className="err">{v.error}</p>}
      <div className="bar">
        {v.status === "off" ? (
          <button onClick={v.start}>Start talking</button>
        ) : (
          <button onClick={v.stop}>Stop</button>
        )}
        <span className="meta">{v.status === "on" ? v.agentState || "waiting for Lucy" : v.status}</span>
      </div>
    </main>
  );
}
