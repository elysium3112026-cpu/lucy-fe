import { useState } from "react";
import { backdropOf } from "../../characters/index.js";
import Avatar from "../avatar/Avatar.jsx";
import { completePose, LIMITS, POSES } from "../avatar/poses.js";
import "./lab.css";

const EMOTIONS = ["IDLE", ...Object.keys(POSES)];
const round = (value) => Math.round(value * 100) / 100;

// Every slider, grouped by face part. A part without keys, like blush, is one number.
const GROUPS = Object.entries(LIMITS).map(([part, limit]) =>
  Array.isArray(limit) ? [part, [[null, limit]]] : [part, Object.entries(limit)],
);

// Tunes a pose by hand. Nothing is saved: copy the JSON into poses.js.
export default function FaceLab({ character }) {
  const [emotion, setEmotion] = useState("IDLE");
  const [pose, setPose] = useState(() => completePose());
  const [still, setStill] = useState(true);
  const [speaking, setSpeaking] = useState(false);

  const load = (name) => {
    setEmotion(name);
    setPose(completePose(POSES[name]));
  };
  const change = (part, key, value) =>
    setPose((previous) => ({ ...previous, [part]: key ? { ...previous[part], [key]: value } : value }));

  return (
    <main className="lab">
      <section className="lab-stage" style={{ background: backdropOf(character) }}>
        <Avatar character={character} emotion={emotion} pose={pose} still={still} speaking={speaking} />
      </section>
      <section className="lab-panel">
        <select value={emotion} onChange={(e) => load(e.target.value)} aria-label="Preset">
          {EMOTIONS.map((name) => <option key={name}>{name}</option>)}
        </select>
        <div className="lab-actions">
          <button onClick={() => load(emotion)}>Reset</button>
          <button onClick={() => navigator.clipboard.writeText(JSON.stringify(pose, null, 2))}>Copy JSON</button>
          <label><input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} /> Hold still</label>
          <label><input type="checkbox" checked={speaking} disabled={still} onChange={(e) => setSpeaking(e.target.checked)} /> Talk</label>
        </div>
        {GROUPS.map(([part, keys]) => (
          <fieldset key={part}>
            <legend>{part}</legend>
            {keys.map(([key, [min, max]]) => {
              const value = key ? pose[part][key] : pose[part];
              return (
                <label key={key ?? part}>
                  <span>{key ?? "amount"}</span>
                  <input type="range" min={min} max={max} step="0.01" value={value} onChange={(e) => change(part, key, Number(e.target.value))} />
                  <span>{round(value)}</span>
                </label>
              );
            })}
          </fieldset>
        ))}
      </section>
    </main>
  );
}
