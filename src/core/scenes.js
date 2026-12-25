// The places a snowflake can hang. sky is the color right behind it, so the paper has to stand out from it.
export const SCENES = {
  village: { sky: "#3a1560", low: "#a32a78", about: "snowy hills with lit windows under green northern lights" },
  haunted: { sky: "#30103c", low: "#d6521f", about: "a huge orange moon, black hills, bats and glowing pumpkins" },
  party: { sky: "#8c1040", low: "#e0245e", about: "bunting, balloons and falling confetti" },
  stadium: { sky: "#063b34", low: "#0c7a4d", about: "floodlights, a noisy crowd and a green pitch" },
  fireside: { sky: "#4d1119", low: "#a63a1c", about: "a crackling fireplace with a sleeping cat" },
  rooftops: { sky: "#0d3550", low: "#d9566b", about: "city roofs and chimneys at dusk, with cats' eyes" },
  sea: { sky: "#033c4d", low: "#0b7f82", about: "deep water with seaweed, bubbles and small fish" },
  space: { sky: "#150b33", low: "#4a1a7a", about: "planets, stars and a passing rocket" },
};
const lamp = (c) => { const v = [1, 3, 5].map((i) => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
export const contrast = (a, b) => { const p = lamp(a), q = lamp(b); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); };
export const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
