import { spot } from "../spot.js";

// Where Lucy's features are in portrait-fresh.jpg, measured by hand in a 467 x 500 space. The size is chosen so
// that her eyes are as far apart as in the classic picture: then she moves just as much. See rig.js for the fields.
export const rigFresh = {
  size: [467, 500],
  scale: 3,
  hair: {
    breeze: 0.3,
    right: spot(108, 370, 62, 150),
    rightEdge: { top: 150, bottom: 200, from: 340, to: 450 },
    left: spot(375, 345, 42, 100),
    leftEdge: [325, 375],
    crown: spot(240, 55, 130, 45),
  },
  body: {
    centre: 240,
    halfWidth: 225,
    waist: 650,
    chest: spot(240, 470, 260, 110),
    breath: spot(240, 500, 220, 100),
    leftShoulder: spot(400, 440, 90, 70),
    rightShoulder: spot(70, 460, 90, 70),
  },
  head: {
    pivot: [240, 420],
    neck: [330, 500],
    centre: 240,
    halfWidth: 230,
    whole: spot(240, 235, 180, 200),
    face: spot(232, 255, 95, 115),
    nose: spot(223, 272, 34, 42),
  },
  brows: {
    right: { middle: [173.5, 206], outer: [157, 205], inner: [192, 212] },
    left: { middle: [265.5, 198], outer: [284.5, 193.5], inner: [242, 206] },
  },
  eyes: {
    right: { outer: [161, 231.8], inner: [201, 237.2], up: 12.2, down: 4.2, iris: [181, 231], lowerLid: spot(181, 241, 20, 7), lidRise: 3, lidCurve: 0.35 },
    left: { outer: [286, 225], inner: [247, 232.2], up: 11.9, down: 4.2, iris: [269.4, 224.6], lowerLid: spot(268, 235, 20, 7), lidRise: 3, lidCurve: 0.35 },
  },
  cheeks: {
    right: { raise: spot(172, 272, 26, 20), smile: spot(174, 287, 27, 25), blush: spot(166, 270, 18, 18) },
    left: { raise: spot(284, 267, 24, 20), smile: spot(284, 280, 22, 25), blush: spot(290, 265, 24, 18) },
  },
  nose: {
    wrinkle: spot(222, 275, 22, 18),
    creases: [spot(221, 243, 9, 2.6), spot(221, 251, 10, 2.6)],
  },
  lips: {
    rightCorner: spot(194.5, 319.5, 21, 17),
    leftCorner: spot(266.5, 314, 18, 17),
    middle: spot(230, 321, 27, 16),
    start: 193.5,
    width: 74,
    seam: 319.6,
    seamSlope: -6,
    seamSag: 5.2,
    toothLine: 226.5,
    enamel: [0.91, 0.82, 0.73],
  },
  chin: spot(230, 372, 60, 26),
};
