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
    right: { x: [153, 202.8], upper: [233.5, 229.5, 227, 229.8, 238], lower: [234.5, 239, 241, 240.5, 238.5], shut: [233.5, 236.5, 238, 238.5, 238.3], crease: [229, 224, 222, 225, 237], iris: [181, 231], lowerLid: spot(181, 241, 20, 7) },
    left: { x: [302, 247], upper: [221, 223.3, 220.3, 222.3, 233], lower: [221, 229.5, 234.5, 235.5, 234], shut: [221, 228, 232.2, 233.5, 233.8], crease: [218, 216.5, 214, 217.5, 232], iris: [269.4, 224.6], lowerLid: spot(268, 235, 20, 7) },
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
