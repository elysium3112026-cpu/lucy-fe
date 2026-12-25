import { useEffect, useRef } from "react";
import portraitUrl from "../assets/lucy.jpg";
import { approach, completePose, POSES, TALK_LIPS } from "../avatar/poses.js";
import { FRAGMENT, PORTRAIT_HEIGHT, PORTRAIT_WIDTH, VERTEX } from "../avatar/shader.js";

const SPEED = { lips: 18, leftEye: 24, rightEye: 24, head: 2.6, body: 1.6 }; // per second; other parts use 8
const DEGREE = Math.PI / 180;

function createProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

// Returns draw(pose, swing, seconds).
function createPainter(gl, image) {
  const program = createProgram(gl);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
    [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
  ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  const at = (name) => gl.getUniformLocation(program, name);
  const uniforms = Object.fromEntries(
    ["screen", "time", "head", "body", "swing", "eyeR", "eyeL", "browR", "browL", "lidR", "lidL", "lips", "skew", "wrinkle", "cheekRaise", "blush"].map((name) => [name, at(name)]),
  );

  return ({ head, body, leftEye, rightEye, leftBrow, rightBrow, lips, nose, cheeks, blush }, swing, time) => {
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uniforms.screen, width, height);
    gl.uniform1f(uniforms.time, time);
    gl.uniform3f(uniforms.head, head.yaw, head.pitch, head.roll * DEGREE);
    gl.uniform2f(uniforms.body, body.lean, body.lift);
    gl.uniform1f(uniforms.swing, swing);
    gl.uniform3f(uniforms.eyeR, rightEye.x, rightEye.y, rightEye.open);
    gl.uniform3f(uniforms.eyeL, leftEye.x, leftEye.y, leftEye.open);
    gl.uniform3f(uniforms.browR, rightBrow.raise, rightBrow.angle, rightBrow.curve);
    gl.uniform3f(uniforms.browL, leftBrow.raise, leftBrow.angle, leftBrow.curve);
    gl.uniform2f(uniforms.lidR, rightEye.squint, rightEye.pupil);
    gl.uniform2f(uniforms.lidL, leftEye.squint, leftEye.pupil);
    gl.uniform1f(uniforms.skew, lips.skew);
    gl.uniform1f(uniforms.wrinkle, nose.wrinkle);
    gl.uniform1f(uniforms.cheekRaise, cheeks.raise);
    gl.uniform4f(uniforms.lips, lips.open, lips.width, lips.smile, lips.pucker);
    gl.uniform1f(uniforms.blush, blush);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

const around = (size) => (Math.random() * 2 - 1) * size;

// Blinks, glances, head and body movement and talking, laid over the wanted pose.
function createLife() {
  let blinkAt = performance.now() + 2500;
  let glanceAt = 0;
  let glance = [0, 0];
  let moveAt = 0;
  let move = { yaw: 0, pitch: 0, roll: 0, lean: 0 };
  let lipsAt = 0;
  let talk = TALK_LIPS[0];
  return (pose, speaking, now, headYaw) => {
    const turned = headYaw - pose.head.yaw; // how far she has moved away from the wanted pose
    if (now > glanceAt) {
      glanceAt = now + 900 + Math.random() * 2200;
      glance = Math.random() < 0.55 ? [0, 0] : [Math.random() * 0.6 - 0.3, Math.random() * 0.3 - 0.15];
    }
    // Every few seconds she moves, more often while talking, and in between faces you again.
    if (now > moveAt) {
      moveAt = now + (speaking ? 700 + Math.random() * 1300 : 1500 + Math.random() * 2500);
      const front = Math.abs(move.yaw) > 0.1 && Math.random() < 0.6;
      const yaw = front ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6);
      move = { yaw, pitch: around(0.45), roll: yaw * 1.6 + around(1.6), lean: yaw * 0.4 + around(0.5) };
    }
    pose.head.yaw += move.yaw;
    pose.head.pitch += move.pitch;
    pose.head.roll += move.roll;
    pose.body.lean += move.lean;
    if (speaking) {
      if (now > lipsAt) {
        lipsAt = now + 80 + Math.random() * 70;
        talk = TALK_LIPS[Math.floor(Math.random() * TALK_LIPS.length)];
      }
      Object.assign(pose.lips, talk, { smile: pose.lips.smile * 0.5 });
      pose.head.pitch += Math.sin(now / 330) * 0.3;
    }
    if (now > blinkAt + 130) blinkAt = now + 2000 + Math.random() * 3500;
    for (const eye of [pose.leftEye, pose.rightEye]) {
      eye.x += glance[0] - turned * 0.45; // keeps looking at you while the head turns
      eye.y += glance[1];
      if (now > blinkAt) eye.open = 0;
    }
  };
}

// Lucy's portrait, animated. `emotion` picks a preset pose; `pose` (see poses.js) overrides any part of it.
// `still` holds the pose without blinking or moving, for tuning.
export default function Avatar({ emotion = "IDLE", speaking = false, pose = null, still = false }) {
  const canvasRef = useRef(null);
  const wanted = useRef(null);
  wanted.current = { emotion, speaking, pose, still };

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext("webgl");
    if (!gl) return; // the still picture behind the canvas stays visible
    let frame;
    let stopped = false;
    const image = new Image();
    image.onload = () => {
      if (stopped) return;
      const draw = createPainter(gl, image);
      const addLife = createLife();
      const current = completePose(POSES[wanted.current.emotion], wanted.current.pose);
      let last = performance.now();
      let trail = current.head.yaw;
      const render = (now) => {
        const seconds = Math.min(0.1, Math.max(0, now - last) / 1000);
        last = now;
        const target = completePose(POSES[wanted.current.emotion], wanted.current.pose);
        if (!wanted.current.still) addLife(target, wanted.current.speaking, now, current.head.yaw);
        approach(current, target, (part) => 1 - Math.exp(-seconds * (SPEED[part] ?? 8)));
        trail += (current.head.yaw - trail) * (1 - Math.exp(-seconds * 2.2));
        const scale = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.round(canvas.clientWidth * scale);
        const height = Math.round(canvas.clientHeight * scale);
        if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
        draw(current, trail - current.head.yaw, now / 1000);
        frame = requestAnimationFrame(render);
      };
      render(last);
    };
    image.src = portraitUrl;
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="avatar"
      style={{ aspectRatio: `${PORTRAIT_WIDTH} / ${PORTRAIT_HEIGHT}`, backgroundImage: `url(${portraitUrl})` }}
      role="img"
      aria-label={`Lucy, ${emotion.toLowerCase()}`}
    />
  );
}
