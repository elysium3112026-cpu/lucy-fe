import { TALK_LIPS } from "./poses.js";

const around = (size) => (Math.random() * 2 - 1) * size;

// Blinks, glances, head and body movement and talking, laid over the wanted pose.
export function createLife() {
  let blinkAt = performance.now() + 2500;
  let glanceAt = 0;
  let glance = [0, 0];
  let moveAt = 0;
  let move = { yaw: 0, pitch: 0, roll: 0, lean: 0 };
  let lipsAt = 0;
  let talk = TALK_LIPS[0];
  return (pose, speaking, mouth, now, headYaw) => {
    const turned = headYaw - pose.head.yaw; // how far she has moved away from the wanted pose
    if (now > glanceAt) {
      glanceAt = now + 900 + Math.random() * 2200;
      glance = Math.random() < 0.55 ? [0, 0] : [Math.random() * 0.6 - 0.3, Math.random() * 0.3 - 0.15];
    }
    // Every few seconds she shifts a little, more often while talking, and in between faces you again.
    if (now > moveAt) {
      moveAt = now + (speaking ? 2000 + Math.random() * 2000 : 3500 + Math.random() * 3500);
      const front = Math.abs(move.yaw) > 0.1 && Math.random() < 0.6;
      const yaw = front ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.25);
      move = { yaw, pitch: around(0.2), roll: yaw * 1.6 + around(0.6), lean: yaw * 0.4 + around(0.2) };
    }
    pose.head.yaw += move.yaw;
    pose.head.pitch += move.pitch;
    pose.head.roll += move.roll;
    pose.body.lean += move.lean;
    if (speaking) {
      const heard = mouth?.();
      if (!heard && now > lipsAt) {
        lipsAt = now + 80 + Math.random() * 70;
        talk = TALK_LIPS[Math.floor(Math.random() * TALK_LIPS.length)];
      }
      const { open, width, pucker } = heard ?? talk;
      Object.assign(pose.lips, { open, width, pucker, smile: pose.lips.smile * 0.5 });
      const stress = heard?.loudness ?? 0.5 + 0.5 * Math.sin(now / 330); // she nods and lifts her brows a little with the voice
      pose.head.pitch -= stress * 0.25;
      pose.leftBrow.raise += stress * 0.12;
      pose.rightBrow.raise += stress * 0.12;
    }
    if (now > blinkAt + 130) blinkAt = now + 2000 + Math.random() * 3500;
    for (const eye of [pose.leftEye, pose.rightEye]) {
      eye.x += glance[0] - turned * 0.45; // keeps looking at you while the head turns
      eye.y += glance[1];
      if (now > blinkAt) eye.open = 0;
    }
  };
}
