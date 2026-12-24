import { useEffect, useState } from "react";
import RobotFace from "./component/RobotFace.jsx";
import { useVoiceChat } from "./voice/useVoiceChat.js";

const EMOTION_BY_STATE = { listening: "LISTENING", thinking: "THINKING" };

export default function App() {
  const v = useVoiceChat();
  const speaking = v.agentState === "speaking";
  const [speechLevel, setSpeechLevel] = useState(0);

  // The browser voice exposes no audio level, so the mouth moves on a timer while Lucy talks.
  useEffect(() => {
    if (!speaking) { setSpeechLevel(0); return; }
    const timer = setInterval(() => setSpeechLevel(0.05 + Math.random() * 0.2), 100);
    return () => clearInterval(timer);
  }, [speaking]);

  const emotion = EMOTION_BY_STATE[v.agentState] || v.reply?.emotion.toUpperCase() || "IDLE";

  return (
    <main className="app">
      <RobotFace emotion={emotion} level={speechLevel} speaking={speaking} />
      {v.reply && (
        <section className="bubble">
          <p className="bubble-text">{v.reply.response}</p>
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
        <span className="meta">{v.status === "on" ? v.agentState : "off"}</span>
      </div>
    </main>
  );
}
