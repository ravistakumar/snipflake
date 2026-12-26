# snipflake

**Hide any picture in a paper snowflake. Fold, cut along the line, open.**

**[Open snipflake](https://ravistakumar.github.io/snipflake/)** on your phone or computer. Nothing to install, no account.

[![A folded slice of paper opens into a snowflake made of sausage dogs. Then someone cuts three shapes out of a blank slice and unfolds it. Next they ask their AI for six cats and paste its answer, and scissors cut the line and the cats open into a snowflake. All the snowflakes fall like snow, and the sheet is printed.](docs/film.gif)](docs/film.mp4)

<sub>47 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chat is a mock-up, and its answer is [one of the examples](examples/cats.json).</sub>

Your AI draws a few small silhouettes. snipflake folds them into a real paper snowflake, makes sure that it stays in one piece, and prints the cutting line in the right place. You fold, cut, open it and hold it up to the window.

Eight sausage dogs. Six cats, one of them guilty. Grandma, who has finally found her glasses. Not only for winter: there are pumpkins, birthday cakes and footballers too.

## Make one

1. [Open snipflake](https://ravistakumar.github.io/snipflake/).
2. Say what should be in it and tap **ChatGPT**, **Claude** or **Gemini**. Your request is copied and the chat opens. Any other chatbot works too.
3. Paste it into the chat and send it. The answer looks like code. That is right: copy all of it.
4. Come back and press **Paste the answer**. The scissors start by themselves. Then press **Unfold**.
5. Press **Print it**, cut out the circle, fold along the numbered lines, and cut away the gray parts.

You can also cut on the screen: draw across the folded paper with your finger or mouse. Your own snips are printed too. The scissors button starts with a blank sheet. **Let it snow** drops every flake you have made, together with the examples: swipe to blow them about, and tap one to catch it.

The whole app is one file, so you can also keep it: open [`snipflake.html`](snipflake.html) here on GitHub, press the download button, and open the saved file on your computer. It works offline. snipflake itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into.

![Scissors snip along a dashed line on a folded slice of paper. It unfolds into a snowflake made of eight sausage dogs, nose to nose](docs/demo.gif)

## How it works

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[snipflake<br/>checks that it stays in one piece]
    C -->|good| D[Print it, cut a real one]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## You need

- One sheet of ordinary thin printer paper, 80 g or thinner. You cut through 8 to 16 layers at once, so card won't work.
- Good scissors with a sharp point. They are sharp, so help small children.
- A printer. Print at 100%, not "fit to page". A line on the page should be 5 cm long. A4 and Letter both work.

The printing ends up on the back of the snowflake, so the front stays clean.

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "snipflake": { "command": "node", "args": ["/path/to/snipflake/bin/snipflake.mjs", "mcp"] }
  }
}
```

Then say "make a paper snowflake with our dog in it". The AI gets a picture of the open snowflake, so it can check its own drawing, and the page lands in a `snipflake` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/snipflake/SKILL.md`](skills/snipflake/SKILL.md).

**Scripts:**

```bash
node bin/snipflake.mjs make examples/cats.json --picture
```

It writes the page and a preview picture, and exits with 0 when the snowflake can be cut and 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

The AI only describes one folded slice. This is a complete snowflake:

```json
{
  "name": "Six moons",
  "folds": 6,
  "scene": "space",
  "paper": "#fff3d6",
  "body": { "size": 7, "edge": "star" },
  "lace": "stars",
  "figures": [
    { "name": "moon", "as": "hole", "on": "between", "from": 3.4, "to": 5.4,
      "parts": [{ "shape": "moon", "size": [2, 3] }] }
  ]
}
```

The full format is in the [guide the AI reads](skills/snipflake/SKILL.md), and there are six snowflakes to start from in [`examples`](examples).

</details>

## Good to know

- **What does it do that a chatbot can't?** Keep the paper together. A chatbot happily draws a cat that falls out when you open the sheet. snipflake finds loose bits and builds little bridges to them, widens every neck that is too thin, and says so when a figure can't be seen.
- **How do scissors get to a hole in the middle?** Most holes touch a fold or an edge, so you just cut in. For the others, snipflake adds a short slit from the nearest one if there is room. It is printed as a single line: snip along it and nothing falls out. A few tiny holes, such as eyes, are marked for a craft knife. You can skip those.
- **How sure is it?** The tests unfold every example in a second, separate way, and check that it is one piece, that every layer matches, and that the printed line ends up on top after folding. Nobody has cut a printed one yet. Real paper creeps a little when you fold it four times, so the last layers can be off by a millimetre. If you make one, tell us how it went.
- **Is it hard to cut?** That depends on the paper. Eight layers of thin paper are fine for a careful child with help, and sixteen need strong hands. Use thinner paper, cut slowly near the back of the blades, and turn the paper instead of the scissors. The page guesses how tricky each one is, and how long it takes.

## Licence

[MIT](LICENSE). The snowflakes you make are yours.
