# Contributing

New example snowflakes are the most welcome contributions. So are photos of real ones, with a note on the paper you used and how hard it was to cut.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/flake.js` turns a recipe into one folded slice. It builds bridges to loose bits, removes what is too fine, and finds the cutting lines. `src/core/grid.js` has the tools for that.
- `src/core/folds.js` knows the folds and where every slice of the sheet ends up. The page, the printed sheet and the tests all rely on it.
- `src/core/recipe.js` reads what an AI wrote and explains mistakes. `src/core/report.js` checks that the snowflake can really be cut. `src/core/sheets.js` draws the page to print.
- `src/core/prompt.js` is what every AI reads. If you add a shape, explain it there.
- `src/web` is the page: `view.js` folds and cuts the paper, `scene.js` paints the places behind it. `npm run build` joins everything into `snipflake.html` and refreshes `skills/snipflake/SKILL.md`. Commit both.
- `npm test` runs all the checks. `test/measure.mjs` folds and cuts the paper in its own separate way, so please don't let it borrow code from `src`.

If a snowflake fell apart in your hands, please open an issue with the recipe and a photo.
