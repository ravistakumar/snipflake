// Says whether a snowflake can be cut and stays in one piece, and what to change if not.
import { compile } from "./flake.js";
import { SCENES, contrast } from "./scenes.js";
export function judge(recipe, made = compile(recipe)) {
  const problems = [...made.problems], own = recipe.snips?.length, layers = recipe.folds * 2;
  if (!problems.length && !own) {
    if (!made.whole) problems.push("It would fall apart, because too little paper is left. Make the body bigger, or the figures smaller.");
    if (Math.min(...made.contact) < 1) problems.push(`Almost no paper is left on the ${made.contact[0] < made.contact[1] ? "main" : "side"} fold, so the slices would only just hold on to each other. Make the body bigger, or move the figures on that fold.`);
    if (made.long > 95) problems.push("That is far too much cutting through thick folded paper. Use fewer or simpler figures.");
  }
  if (contrast(recipe.paper, SCENES[recipe.scene].sky) < 3.5) problems.push(`The paper color ${recipe.paper} is too dark to stand out in the "${recipe.scene}" scene. Choose a lighter one.`);
  const cuts = made.pieces.filter((p) => !p.knife).length, knives = made.pieces.length - cuts, effort = made.long * layers, level = effort < 200 && layers < 16 ? "easy" : effort < 430 ? "medium" : "tricky";
  return { name: recipe.name, works: !problems.length, onePiece: made.whole, layers, cuts, knives, cutting: Math.round(made.long), level, minutes: Math.max(5, Math.round((made.long * 0.28 + 5) / 5) * 5), problems, notes: made.notes };
}
