// Bends the portrait in real time. For every pixel on screen the shader works out which pixel of
// the picture belongs there. Where the features are comes from the character's rig (see src/characters).

// GLSL text for a number, a point and a spot (centre and radius).
const num = (value) => (Number.isInteger(value) ? `${value}.0` : String(value));
const vec = ([x, y]) => `vec2(${num(x)}, ${num(y)})`;
const spot = ({ at, radius }) => `${vec(at)}, ${vec(radius)}`;
const brow = ({ middle, outer, inner }) => `${vec(middle)}, ${vec(outer)}, ${vec(inner)}`;
const lids = ({ outer, inner, up, down }) => `${vec(outer)}, ${vec(inner)}, ${num(up)}, ${num(down)}`;

export const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

// Suffix R is the character's right side (left of the picture), L the left side.
export const createFragment = ({ size, scale, hair, body, head, brows, eyes, cheeks, nose, lips, chin }) => `
precision highp float;
uniform sampler2D portrait;
uniform vec2 screen;
uniform float time;
uniform vec3 head;                 // yaw, pitch, roll in radians
uniform vec2 body;                 // lean, lift
uniform float swing;               // how far the hair trails behind the head
uniform vec3 eyeR, eyeL;           // look x, look y, open
uniform vec3 browR, browL;         // raise, angle, curve
uniform vec2 lidR, lidL;           // squint, pupil size
uniform float skew, wrinkle, cheekRaise;
uniform vec4 lips;                 // open, width, smile, pucker
uniform float blush;

const vec2 SIZE = ${vec(size)};
const float SCALE = ${num(scale)};
const vec2 PIXELS = SIZE * SCALE;

// 1 at the centre, fading out over the radius.
float near(vec2 p, vec2 centre, vec2 radius) {
  vec2 d = (p - centre) / radius;
  return exp(-dot(d, d));
}

vec4 cubic(float t) {
  float a = t * t, b = a * t;
  return vec4(-0.5 * b + a - 0.5 * t, 1.5 * b - 2.5 * a + 1.0, -1.5 * b + 2.0 * a + 0.5 * t, 0.5 * b - 0.5 * a);
}

// Bicubic, so the picture stays clean when it is enlarged.
vec3 paint(vec2 p) {
  p = clamp(p * SCALE, vec2(2.0), PIXELS - 2.0) - 0.5;
  vec2 base = floor(p), f = p - base;
  vec4 wx = cubic(f.x), wy = cubic(f.y);
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 4; j++) {
    float y = float(j) - 0.5;
    vec3 row = texture2D(portrait, (base + vec2(-0.5, y)) / PIXELS).rgb * wx.x
             + texture2D(portrait, (base + vec2(0.5, y)) / PIXELS).rgb * wx.y
             + texture2D(portrait, (base + vec2(1.5, y)) / PIXELS).rgb * wx.z
             + texture2D(portrait, (base + vec2(2.5, y)) / PIXELS).rgb * wx.w;
    sum += row * (j == 0 ? wy.x : j == 1 ? wy.y : j == 2 ? wy.z : wy.w);
  }
  return clamp(sum, 0.0, 1.0);
}

// An uneven breeze: waves that run down the hair, stronger in gusts.
float breeze(float along, float seed) {
  float gust = 0.65 + 0.35 * sin(time * 0.43 + seed) * sin(time * 0.71 + seed * 2.0);
  return ${num(hair.breeze)} * gust * (sin(along * 0.030 - time * 1.7 + seed) + 0.55 * sin(along * 0.061 - time * 2.9 + seed * 1.7)
    + 0.3 * sin(along * 0.11 - time * 4.3 + seed * 2.3));
}

vec2 moveHair(vec2 p) {
  // the long hair on the left of the picture, kept off the face and neck
  float limit = mix(${num(hair.rightEdge.top)}, ${num(hair.rightEdge.bottom)}, smoothstep(${num(hair.rightEdge.from)}, ${num(hair.rightEdge.to)}, p.y));
  float left = near(p, ${spot(hair.right)}) * (1.0 - smoothstep(limit - 50.0, limit + 15.0, p.x));
  float right = near(p, ${spot(hair.left)}) * smoothstep(${num(hair.leftEdge[0])}, ${num(hair.leftEdge[1])}, p.x);
  float crown = near(p, ${spot(hair.crown)});
  float strands = p.y + p.x * 0.35;           // neighbours move a little apart
  p.x -= left * (breeze(strands, 0.0) * 6.5 + swing * 26.0);
  p.x -= right * (breeze(strands, 2.0) * 5.0 + swing * 16.0);
  p.y -= left * breeze(p.x * 1.6, 4.0) * 2.0;
  p.y -= crown * breeze(p.x * 1.4, 1.0) * 1.8;
  return p;
}

vec2 moveBody(vec2 p) {
  float side = (p.x - ${num(body.centre)}) / ${num(body.halfWidth)};
  float person = exp(-side * side * side * side);
  p.x -= body.x * 13.0 * person * (1.0 - p.y / ${num(body.waist)});  // leans from the waist
  float breath = sin(time * 1.5);
  p.y += (breath * 2.6 + body.y * 8.0) * near(p, ${spot(body.chest)});
  p.x += (p.x - ${num(body.centre)}) * breath * 0.007 * near(p, ${spot(body.breath)});
  p.y -= body.x * 6.0 * (near(p, ${spot(body.leftShoulder)}) - near(p, ${spot(body.rightShoulder)}));
  return p;
}

vec2 moveHead(vec2 p) {
  // tilt around the neck, fading towards the shoulders and the wall
  vec2 pivot = ${vec(head.pivot)};
  float side = (p.x - ${num(head.centre)}) / ${num(head.halfWidth)};
  float weight = (1.0 - smoothstep(${num(head.neck[0])}, ${num(head.neck[1])}, p.y)) * exp(-side * side * side * side);
  float a = -head.z * weight;
  vec2 d = p - pivot;
  p = pivot + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
  // turn and nod: the nearer a part is, the further it moves, which reads as depth
  float whole = near(p, ${spot(head.whole)});
  float face = near(p, ${spot(head.face)});
  float nose = near(p, ${spot(head.nose)});
  p.x -= head.x * (13.0 * whole + 5.0 * face + 1.5 * nose);
  p.y += head.y * (8.0 * whole + 4.0 * face + 1.0 * nose);
  return p;
}

vec2 moveBrow(vec2 p, vec2 middle, vec2 outer, vec2 inner, vec3 brow) {
  p.y += brow.x * 6.0 * near(p, middle, vec2(38.0, 12.0));
  p.y += brow.z * 5.0 * (near(p, middle, vec2(16.0, 12.0)) - 0.6 * (near(p, outer, vec2(13.0, 12.0)) + near(p, inner, vec2(13.0, 12.0))));
  p.y += brow.y * 5.5 * near(p, inner, vec2(17.0, 12.0));
  return p;
}

// outer/inner: corners of the eye; up/down: how far the lids bulge from the line between them.
vec2 moveEye(vec2 p, vec2 outer, vec2 inner, float up, float down, vec2 iris, vec3 eye, float pupil) {
  float t = (p.x - outer.x) / (inner.x - outer.x);
  if (t <= 0.0 || t >= 1.0) return p;
  float bulge = 4.0 * t * (1.0 - t);
  float line = mix(outer.y, inner.y, t);
  float upper = line - up * bulge;
  float lower = line + down * bulge;
  float lash = (lower - upper) * 0.24;        // thickness of the lash line, kept as painted
  float edge = upper + lash;
  float shut = 1.0 - eye.z;                   // below 0 opens wider than painted
  float moved = edge + (lower - 1.0 - edge) * shut;
  float top = upper - 11.0 * bulge;           // the lid's skin stretches from here
  if (p.y < top || p.y > lower) return p;
  if (p.y < moved - lash) {
    p.y = top + (p.y - top) * (edge - lash - top) / max(moved - lash - top, 0.01);
  } else if (p.y < moved) {
    p.y += edge - moved;
  } else {
    if (shut < 0.0) p.y = lower - (lower - p.y) * (lower - edge) / (lower - moved);
    float inside = 1.0 - smoothstep(9.0, 19.0, abs(p.x - iris.x));
    p -= vec2(eye.x * 5.0, eye.y * 2.0) * inside;
    vec2 d = p - iris;                         // the middle of the iris grows or shrinks
    float grow = 1.0 + (pupil - 0.5) * 1.1;
    p = iris + d * mix(1.0 / grow, 1.0, smoothstep(2.0, 11.0, length(d)));
  }
  return p;
}

// The lid of a closing eye: skin blended from above and below the eye, with lashes on its edge.
vec3 closeLid(vec3 color, vec2 p, vec2 outer, vec2 inner, float up, float down, float open, float rise, float curve) {
  float t = (p.x - outer.x) / (inner.x - outer.x);
  float amount = smoothstep(0.2, 0.5, 1.0 - open);
  if (t <= 0.0 || t >= 1.0 || amount == 0.0) return color;
  float bulge = 4.0 * t * (1.0 - t);
  float line = mix(outer.y, inner.y, t);
  float upper = line - up * bulge;
  float lower = line + (down + 1.5) * bulge;
  float edge = mix(upper + (lower - upper) * 0.24, lower, 1.0 - open);
  float top = line - (up + rise) * pow(bulge, curve);
  float v = clamp((p.y - top) / max(edge - top, 0.01), 0.0, 1.0);
  vec2 above = vec2(p.x, line - up - 5.0);    // clear of the painted fold and lashes
  vec3 lidSkin = vec3(0.0);                   // averaged widely, so single hairs leave no streaks
  for (int i = -3; i <= 3; i++) lidSkin += paint(above + vec2(float(i) * 2.7, 0.0)) + paint(above + vec2(float(i) * 2.7 + 1.3, -2.0));
  lidSkin /= 14.0;
  vec3 lowSkin = vec3(0.0);
  for (int i = -3; i <= 3; i++) lowSkin += paint(vec2(p.x + float(i) * 2.7, lower + 6.0)) + paint(vec2(p.x + float(i) * 2.7 + 1.3, lower + 8.0));
  lowSkin /= 14.0;
  vec3 skin = mix(lidSkin, lowSkin, v);
  skin *= 0.93 + 0.13 * sin(v * 3.1416);
  float cover = smoothstep(top - 0.8, top + rise * 0.8, p.y) * (1.0 - smoothstep(edge - 0.3, edge + 0.7, p.y));
  color = mix(color, skin, cover * amount * smoothstep(0.0, 0.12, bulge));
  float thick = mix(2.0, 0.9, t) * smoothstep(0.0, 0.35, bulge);
  float lash = 1.0 - smoothstep(thick * 0.45, thick, abs(p.y - edge));
  return mix(color, vec3(0.15, 0.05, 0.04), lash * amount * 0.85);
}

// The inside of the open mouth. x: distance from the line between the front teeth; depth: below the upper lip.
// The teeth belong to the upper jaw, so they keep their size and the lips only uncover them.
vec3 paintMouth(float x, float depth, float gap) {
  float away = abs(x);
  // the edges of the tooth at this place: two front teeth, then narrower ones, turning away to the sides
  vec2 tooth = away < 11.5 ? vec2(0.0, 11.5) : away < 20.5 ? vec2(11.5, 20.5) : away < 28.0 ? vec2(20.5, 28.0) : vec2(28.0, 34.0);
  float middle = (tooth.x + tooth.y) * 0.5, halfWidth = (tooth.y - tooth.x) * 0.5;
  float u = (away - middle) / halfWidth;      // -1..1 across the tooth
  float size = away < 11.5 ? 7.4 : away < 20.5 ? 6.5 : away < 28.0 ? 6.9 : 5.6;
  float end = size - 1.3 * u * u * u * u;     // rounded corners

  vec3 throat = mix(vec3(0.13, 0.03, 0.03), vec3(0.50, 0.17, 0.16), smoothstep(gap * 0.5, gap, depth) * 0.8); // tongue
  vec3 enamel = vec3(${lips.enamel.map(num).join(", ")});
  enamel *= 1.0 - 0.10 * u * u;                                         // each tooth is round
  enamel *= 1.0 - vec3(0.10, 0.14, 0.16) * smoothstep(0.7, 1.0, abs(u)) * smoothstep(3.0, 7.0, gap); // the line between two teeth
  enamel *= mix(vec3(0.50, 0.30, 0.26), vec3(1.0), smoothstep(0.0, 3.5, depth)); // warm shadow of the upper lip
  enamel *= mix(vec3(1.0), vec3(0.42, 0.28, 0.24), smoothstep(8.0, 30.0, away)); // less light towards the corners
  enamel = mix(enamel, enamel * vec3(0.90, 0.91, 0.93), smoothstep(end - 2.0, end, depth)); // thin, cooler tips
  float teeth = (1.0 - smoothstep(end - 0.5, end + 0.5, depth)) * (1.0 - smoothstep(22.0, 32.0, away));
  teeth *= smoothstep(1.2, 4.5, gap);         // barely parted lips show only shadow, not a white strip
  return mix(throat, enamel, teeth);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, screen.y - gl_FragCoord.y) / screen * SIZE;
  p = SIZE * 0.5 + (p - SIZE * 0.5) * 0.955;  // slightly enlarged, so no edge shows when she moves
  p = moveBody(p);
  p = moveHead(p);
  p = moveHair(p);

  p = moveBrow(p, ${brow(brows.right)}, browR);
  p = moveBrow(p, ${brow(brows.left)}, browL);

  // lower lids, cheeks and nose
  p.y += lidR.x * 6.5 * near(p, ${spot(eyes.right.lowerLid)});
  p.y += lidL.x * 6.5 * near(p, ${spot(eyes.left.lowerLid)});
  p.y += cheekRaise * 5.0 * (near(p, ${spot(cheeks.right.raise)}) + near(p, ${spot(cheeks.left.raise)}));
  p.y += wrinkle * 4.0 * near(p, ${spot(nose.wrinkle)});

  // lips: corners first, then the opening
  float open = lips.x, smile = lips.z, pucker = lips.w;
  float cornerR = near(p, ${spot(lips.rightCorner)});
  float cornerL = near(p, ${spot(lips.leftCorner)});
  float spread = (lips.y - 1.0) * 16.0 + smile * 3.0 - pucker * 8.0;
  p.x += (cornerR - cornerL * 0.8) * spread;
  p.y += (cornerR + cornerL) * smile * 5.0;
  p.x -= (cornerR + cornerL) * skew * 3.0;
  p.y += (cornerL - cornerR * 0.4) * skew * 4.5;
  p.y += smile * 2.5 * (near(p, ${spot(cheeks.right.smile)}) + near(p, ${spot(cheeks.left.smile)}));
  p.y -= (p.y - ${num(lips.middle.at[1])}) * pucker * 0.22 * near(p, ${spot(lips.middle)});
  p.y -= open * 5.0 * near(p, ${spot(chin)});

  float across = clamp((p.x - ${num(lips.start)}) / ${num(lips.width)}, 0.0, 1.0);
  float seam = ${num(lips.seam)} + ${num(lips.seamSlope)} * across + ${num(lips.seamSag)} * 4.0 * across * (1.0 - across);
  float gap = open * 17.0 * pow(4.0 * across * (1.0 - across), 0.75);
  float below = p.y - seam;
  float depth = below;                        // position inside the open mouth
  if (below > gap) p.y -= gap * (1.0 - smoothstep(0.0, 60.0, below - gap));
  else if (below > 0.0) p.y = seam;

  vec2 onFace = p;
  p = moveEye(p, ${lids(eyes.right)}, ${vec(eyes.right.iris)}, eyeR, lidR.y);
  p = moveEye(p, ${lids(eyes.left)}, ${vec(eyes.left.iris)}, eyeL, lidL.y);

  vec3 color = paint(p);
  color = closeLid(color, onFace, ${lids(eyes.right)}, eyeR.z, ${num(eyes.right.lidRise)}, ${num(eyes.right.lidCurve)});
  color = closeLid(color, onFace, ${lids(eyes.left)}, eyeL.z, ${num(eyes.left.lidRise)}, ${num(eyes.left.lidCurve)});

  if (gap > 0.3) {
    float inside = smoothstep(0.0, 1.0, depth) * (1.0 - smoothstep(gap - 1.0, gap, depth));
    color = mix(color, paintMouth(p.x - ${num(lips.toothLine)}, depth, gap), inside);
  }

  float cheeks = near(p, ${spot(cheeks.right.blush)}) + near(p, ${spot(cheeks.left.blush)});
  color = mix(color, color * vec3(1.06, 0.74, 0.72), cheeks * blush * 0.6);
  // two soft creases across the top of a wrinkled nose
  float crease = near(onFace, ${spot(nose.creases[0])}) + near(onFace, ${spot(nose.creases[1])});
  color *= 1.0 - 0.09 * wrinkle * crease;
  gl_FragColor = vec4(color, 1.0);
}
`;
