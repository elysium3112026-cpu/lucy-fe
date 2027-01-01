import { useEffect, useRef } from "react";
import { createLife } from "./life.js";
import { createPainter } from "./painter.js";
import { approach, completePose, glide, POSES } from "./poses.js";
import "./avatar.css";

const SPEED = { lips: 18, leftEye: 24, rightEye: 24, head: 0, body: 0 }; // per second; other parts use 8
const GLIDE = { head: 2.6, body: 1.8 }; // these start and stop softly instead

// A character's portrait, animated. `outfit` is one of the character's outfits.
// `emotion` picks a preset pose; `pose` (see poses.js) overrides any part of it.
// `mouth()` gives the shape of the mouth while speaking, or null to make one up.
// `still` holds the pose without blinking or moving, for tuning.
export default function Avatar({ character, outfit = character.defaultOutfit, emotion = "IDLE", speaking = false, mouth = null, pose = null, still = false }) {
  const { portrait: portraitUrl, rig } = character.outfits[outfit];
  const canvasRef = useRef(null);
  const wanted = useRef(null);
  wanted.current = { emotion, speaking, mouth, pose, still };

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext("webgl");
    if (!gl) return; // the still picture behind the canvas stays visible
    let frame;
    let painter;
    let stopped = false;
    const image = new Image();
    image.onload = () => {
      if (stopped) return;
      painter = createPainter(gl, image, rig);
      const addLife = createLife();
      const current = completePose(POSES[wanted.current.emotion], wanted.current.pose);
      let last = performance.now();
      const speeds = { head: {}, body: {} };
      let trail = current.head.yaw;
      const render = (now) => {
        const seconds = Math.min(0.1, Math.max(0, now - last) / 1000);
        last = now;
        const target = completePose(POSES[wanted.current.emotion], wanted.current.pose);
        if (!wanted.current.still) addLife(target, wanted.current.speaking, wanted.current.mouth, now, current.head.yaw);
        approach(current, target, (part) => 1 - Math.exp(-seconds * (SPEED[part] ?? 8)));
        for (const part of ["head", "body"]) glide(current[part], target[part], speeds[part], GLIDE[part], seconds);
        trail += (current.head.yaw - trail) * (1 - Math.exp(-seconds * 2.2));
        const scale = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.round(canvas.clientWidth * scale);
        const height = Math.round(canvas.clientHeight * scale);
        if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
        painter.draw(current, trail - current.head.yaw, now / 1000);
        frame = requestAnimationFrame(render);
      };
      render(last);
    };
    image.src = portraitUrl;
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      painter?.dispose();
    };
  }, [rig, portraitUrl]);

  return (
    <canvas
      ref={canvasRef}
      className="avatar"
      style={{ "--ratio": rig.size[0] / rig.size[1], backgroundImage: `url(${portraitUrl})` }}
      role="img"
      aria-label={`${character.name}, ${emotion.toLowerCase()}`}
    />
  );
}
