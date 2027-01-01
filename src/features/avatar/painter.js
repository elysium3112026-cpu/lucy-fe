import { createFragment, VERTEX } from "./shader.js";

const DEGREE = Math.PI / 180;

function createProgram(gl, rig) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, createFragment(rig)]]) {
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

// Draws one character picture. Returns draw(pose, swing, seconds) and dispose().
export function createPainter(gl, image, rig) {
  const program = createProgram(gl, rig);
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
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

  const draw = ({ head, body, leftEye, rightEye, leftBrow, rightBrow, lips, nose, cheeks, blush }, swing, time) => {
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
  const dispose = () => {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
  };
  return { draw, dispose };
}
