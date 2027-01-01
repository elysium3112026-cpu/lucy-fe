import { spot } from "../spot.js";

// Where Lucy's features are in portrait.jpg, measured by hand in a 557 x 740 space (the file has `scale`
// times as many pixels). An outfit picture with the same size, pose and face position can share this rig.
// "right" and "left" are her own sides, so her right is on the left of the picture.

export const rig = {
  size: [557, 740],
  scale: 2,
  hair: {
    breeze: 1, // how much it waves; straight hair needs less
    right: spot(120, 430, 95, 230),
    rightEdge: { top: 195, bottom: 250, from: 390, to: 500 }, // x where the face and neck begin, changing between two heights
    left: spot(420, 270, 45, 150),
    leftEdge: [382, 420], // x where it fades in
    crown: spot(290, 45, 150, 45),
  },
  body: {
    centre: 290,
    halfWidth: 270,
    waist: 900, // y she leans from; below the picture
    chest: spot(290, 560, 300, 170),
    breath: spot(290, 600, 260, 150),
    leftShoulder: spot(470, 520, 120, 130),
    rightShoulder: spot(110, 540, 120, 130),
  },
  head: {
    pivot: [300, 430],
    neck: [300, 520], // y where the tilt fades out
    centre: 295,
    halfWidth: 250,
    whole: spot(295, 220, 180, 200),
    face: spot(313, 255, 100, 115),
    nose: spot(319, 265, 34, 42),
  },
  brows: {
    right: { middle: [271, 195], outer: [242, 201], inner: [300, 198] },
    left: { middle: [364.5, 198.5], outer: [387, 202], inner: [344, 200] },
  },
  // outer/inner: corners; up/down: how far the lids bulge from the line between them
  // lidRise: how far above the eye the closing lid starts; lidCurve: below 1 it also covers thick lashes at the corners
  eyes: {
    right: { outer: [241, 224.5], inner: [296, 234], up: 13.2, down: 6.5, iris: [267.5, 226], lowerLid: spot(268, 238, 24, 7), lidRise: 1.5, lidCurve: 1 },
    left: { outer: [380, 229], inner: [337, 234], up: 12.5, down: 7, iris: [357, 229], lowerLid: spot(358, 238, 21, 7), lidRise: 1.5, lidCurve: 1 },
  },
  // raise: when the cheeks lift; smile: when the lips smile; blush: the coloured area
  cheeks: {
    right: { raise: spot(256.5, 270, 28, 20), smile: spot(256.5, 284.5, 29, 25), blush: spot(256.5, 271.5, 23, 17) },
    left: { raise: spot(364, 269, 20, 20), smile: spot(364.5, 281, 20, 25), blush: spot(363, 270, 17, 17) },
  },
  nose: {
    wrinkle: spot(319, 268, 22, 18),
    creases: [spot(316, 240, 9, 2.6), spot(317, 248, 10, 2.6)],
  },
  lips: {
    rightCorner: spot(277, 317, 21, 17),
    leftCorner: spot(347, 317, 18, 17),
    middle: spot(313.5, 318, 26, 16),
    start: 276, // x of the left end in the picture
    width: 71,
    seam: 317.5, // y of the line between the lips at `start`
    seamSlope: 0.9, // how much lower it is at the other end
    seamSag: 0, // how much lower its middle is than a straight line
    toothLine: 314, // x of the line between the two front teeth
    enamel: [0.88, 0.74, 0.62], // colour of the teeth, in the light of the picture
  },
  chin: spot(319, 368, 60, 26),
};
