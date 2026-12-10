import React from "react";


export default function Home(){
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
              <div className="bar">
                <button className="ghost" onClick={b.endUtterance} disabled={b.phase !== "hearing"}>End utterance now</button>
                <button className="ghost" onClick={() => fileRef.current?.click()} disabled={b.conn !== "open"}>Send audio file</button>
                <input ref={fileRef} type="file" accept="audio/*" hidden
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) b.sendFile(f); e.target.value = ""; }} />
                <button className="ghost" onClick={b.mockSpeak}>Mock speech</button>
                <button className="ghost" onClick={b.stopSpeech} disabled={!b.speaking}>Stop speech</button>
                <button className="ghost" onClick={() => setDemo((d) => !d)}>{demo ? "Stop demo" : "Demo emotions"}</button>
              </div>
              <div className="meter"><i style={{ width: `${Math.min(100, mic.level * 600)}%` }} /></div>
            </main>
    );
}