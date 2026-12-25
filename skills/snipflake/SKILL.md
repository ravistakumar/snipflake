---
name: snipflake
description: Design a paper snowflake with pictures hidden in it (pets, dragons, footballers, a birthday cake), checked so that it stays in one piece, ready to print, fold and cut. Use when someone asks for a paper snowflake, a kirigami or cut-paper decoration, or a window decoration for winter, Christmas, Halloween, a birthday or a team.
license: MIT
---

# snipflake

You draw a few silhouettes and say where they go, in a JSON recipe. The snipflake program folds, mirrors, keeps everything in one piece, and makes a page to watch and print. Don't try to work out the whole snowflake yourself.

## Steps

1. Write the recipe to a file such as `flake.json`, following the guide below.
2. Run `node <snipflake folder>/bin/snipflake.mjs make flake.json --picture`. The snipflake folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With `--picture` it also saves a PNG of the open snowflake. Look at it if you can. Would a stranger recognise every figure? If not, make the outline clearer.
5. Give the user the HTML page. Tell them to print it at 100% on ordinary thin paper, and that scissors are sharp.

## Recipe guide

snipflake turns a design into a real paper snowflake. You draw a few small silhouettes and say where they go. snipflake folds the sheet, mirrors everything, adds little bridges so that it stays in one piece, removes what is too fine to cut, and prints the cutting line. Never work out the whole snowflake yourself: design ONE slice.

HOW IT WORKS: the paper is a circle, 9.4 cm from the middle to the edge. It is folded into one narrow slice and cut once, so whatever you draw appears again and again all the way around.

THE RECIPE is one JSON object:
- "name": up to 40 characters. "line": one short funny caption.
- "folds": 6 is the classic. 4 has the widest slices, good for one big figure. 8 is for simple, narrow figures.
- "scene", what is behind it: "village" (snowy hills with lit windows under green northern lights), "haunted" (a huge orange moon, black hills, bats and glowing pumpkins), "party" (bunting, balloons and falling confetti), "stadium" (floodlights, a noisy crowd and a green pitch), "fireside" (a crackling fireplace with a sleeping cat), "rooftops" (city roofs and chimneys at dusk, with cats' eyes), "sea" (deep water with seaweed, bubbles and small fish), "space" (planets, stars and a passing rocket).
- "paper": a light color that stands out from the dark scene, like "#fff3d6". White and pale tints are best.
- "body": { "size", "edge" }: the solid middle that everything holds on to. "size" is its radius in cm, usually 4.5 to 6.5. "edge" is "round", "waves", "petals", "points", "star", "zigzag".
- "lace": small cuts that fill empty paper by themselves: "diamonds", "drops", "hearts", "stars", "leaves", "none". Choose what suits the theme.
- "figures": usually 2 to 4, at most 8.

EACH FIGURE: { "name", "as", "on", "from", "to", "parts" }
- "as": "paper" is a silhouette made of paper. It must stand ON THE EDGE of the body and stick out into the air, so "from" is a little less than the body's size. Paper on top of paper can't be seen. These are the stars of the show.
- "as": "hole" is a silhouette cut out of the body. It must lie INSIDE the body, so "to" is at least 0.5 less than the body's size.
- "from" and "to": how far its feet and its head are from the middle, in cm. The figure is scaled to fit exactly between them. Tall paper figures usually go from the body's edge to about 9.2.
- "on":
  - "main": on the main fold. The fold runs down the middle of the figure, so it must look the same on the left and right: a face from the front, a pumpkin, a cake, a heart. Only the right half is used and mirrored. There is one per fold, for example 6, and the one at the top stands upright.
  - "side": the same on the fold in between the main ones.
  - "between": inside the slice, for figures seen from the side, such as dogs, dragons and footballers. They come in mirrored pairs, for example 12. Draw them facing LEFT to look at their twin across the main fold, or right to turn their back on it. "lean" from -1 to 1 moves them towards the main fold or the side fold.
- Room: with 6 folds, a "between" figure 7 cm from the middle can be about 3.5 cm wide, and at 4 cm only 1.7 cm wide. With 4 folds there is half as much again, and with 8 a quarter less. A figure on a fold can be twice as wide, but leave room for its neighbours.
- Optional: "facing": "in" makes the head point to the middle. "turn" turns a "between" figure, in degrees clockwise.

PARTS are simple shapes that are joined into one silhouette. Use any units: x goes right, y goes UP. On a fold, x = 0 is the middle of the figure.
- Shapes: oval, box, triangle, star, heart, drop, moon, half, polygon, blob, line. Most have "size": [width, height], "at": [x, y] of the middle, and "turn" in degrees clockwise.
  - half: the top half of an oval, flat side down. drop: point up. moon: a crescent that is open on the right.
  - polygon: "points": [[x, y], ...] with straight sides. blob: the same but smooth and round, best for bodies and heads. line: "points" and "thick", for legs, arms and tails.
- "flip": true turns a part into its opposite: an eye in a paper cat becomes a hole, a window in a hole-shaped house becomes paper.

MAKE IT GOOD
- It is cut through 8 to 16 layers of paper, so think chunky: 5 to 12 parts, no whiskers, no thin legs, nothing narrower than 0.4 cm.
- There is only one color, so the outline must say it all. Exaggerate what makes the thing recognisable: a long nose, big ears, a tail that sticks up. Keep arms and tails away from the body so that you can see air in between.
- Put flipped details such as a mouth, a nose or glasses across the fold (x = 0), where scissors can reach them. Eyes off the fold need a craft knife, so use few of them.
- Combine a big paper figure on "main", something smaller on "side" or "between", and one or two holes near the middle that tell the rest of the joke.

## Example

```json
{
  "name": "Pigs might fly",
  "line": "Air traffic control has no comment.",
  "folds": 6,
  "scene": "rooftops",
  "paper": "#ffe9ee",
  "body": { "size": 5, "edge": "petals" },
  "lace": "hearts",
  "figures": [
    { "name": "pig", "as": "paper", "on": "main", "from": 4.8, "to": 9, "parts": [
      { "shape": "oval", "size": [5, 5], "at": [0, 2.5] },
      { "shape": "oval", "size": [4.2, 3.8], "at": [0, 5.8] },
      { "shape": "triangle", "size": [1.6, 1.8], "at": [-1.4, 7.8], "turn": -20 },
      { "shape": "triangle", "size": [1.6, 1.8], "at": [1.4, 7.8], "turn": 20 },
      { "shape": "blob", "points": [[2, 3], [4.6, 5.4], [5, 3.8], [4.4, 2.6], [2, 2]] },
      { "shape": "blob", "points": [[-2, 3], [-4.6, 5.4], [-5, 3.8], [-4.4, 2.6], [-2, 2]] },
      { "shape": "oval", "size": [1.7, 1], "at": [0, 5.3], "flip": true } ] },
    { "name": "cloud", "as": "hole", "on": "side", "from": 2.6, "to": 3.8, "parts": [
      { "shape": "oval", "size": [3, 1.6], "at": [0, 0.8] },
      { "shape": "oval", "size": [1.6, 1.6], "at": [0, 1.5] } ] },
    { "name": "bird", "as": "paper", "on": "between", "from": 4.8, "to": 6.8, "lean": 0.35, "parts": [
      { "shape": "oval", "size": [2.6, 1.7], "at": [0, 1.7] },
      { "shape": "oval", "size": [1.3, 1.3], "at": [-1.1, 2.6] },
      { "shape": "triangle", "size": [0.7, 0.9], "at": [-2, 2.6], "turn": -90 },
      { "shape": "box", "size": [0.7, 1.4], "at": [0.1, 0.5] } ] }
  ]
}
```
