# @edv4h/usketch-plugin-dice

Dice for a uSketch board: **dice** (`dice`) that tumble when they are tossed,
flicked or shaken, and **dice trays** (`dice-tray`), boxes with walls and a felt
floor that keep them close.

Whoever rolls runs the physics ([cannon-es](https://github.com/pmndrs/cannon-es))
to the end in their browser, then writes where the dice stop (on the shapes) and
the recorded track (in a roll store) in one go, outside undo. Everyone plays the
same track back from the moment they see it, so all see the same tumble and the
same result. If the roller closes the page right after, the board is still right.

```ts
import { createContainerPlugin } from "@edv4h/usketch-plugin-container";
import { createDicePlugin, createMapRollStore } from "@edv4h/usketch-plugin-dice";

plugins: [
	createContainerPlugin(),
	// After the container plugin: the tray holds its dice as children.
	createDicePlugin({
		// Rolls go in a map beside the shapes, so everyone plays them (and undo skips them).
		rolls: createMapRollStore(doc.getMap("dice"), { transact: (fn) => doc.transact(fn) }),
		roller: () => ({ id: user.id, name: user.name }),
	}),
];
```

## Using it

| To | Do |
| -- | -- |
| Put a tray on the board | action **Add dice tray** (`dice:add-tray`): a tray with two d6 |
| Shake a tray | select it, **Roll** (`dice:roll`) |
| Add a die to a tray | select it, **Add a die** (`dice:add`, pick the kind): it drops in |
| Toss a die where it lies | double-click it, or select it and **Roll** |
| Throw a die | drag it and let go while still moving fast (a flick) |
| Move a die | drag it and stop before letting go (also how dice go in and out of a tray) |
| Roll several together | select them (and trays) and **Roll**: one roll, one total |

While a roll plays, its dice can't be rolled again. A tray shows the result of
the last roll made in it once the dice stop (a die dropped in by **Add a die**
doesn't count).

## Kinds of dice

`d4`, `d6`, `d8`, `d10`, `d12`, `d20` and `d100` are built in (`STANDARD_DICE`).
Opposite faces add up to one more than the number of faces; a d4 reads from the
face it stands on; a d10's `0` counts 10 and a d100's `00` counts 100.

Any convex die works: give its face planes and labels. One with a standard
`kind` replaces it (e.g. to match a 3D model's own numbering).

```ts
createDicePlugin({
	specs: [
		{
			kind: "fate",
			// [nx, ny, nz, distance in board pixels], in the die's own frame (y up)
			faces: [[1, 0, 0, 24], [-1, 0, 0, 24], [0, 1, 0, 24], [0, -1, 0, 24], [0, 0, 1, 24], [0, 0, -1, 24]],
			labels: ["+", "-", "+", "-", " ", " "],
			value: (l) => (l === "+" ? 1 : l === "-" ? -1 : 0),
		},
	],
});
```

## Choosing the faces

By default the physics decides (the throw itself is random, from
`crypto.getRandomValues`). `decide` can pick the faces instead, e.g. a draw on
the server. It gets the face each die landed on and returns the faces to show;
a promise is awaited before anything is written. The die's model is turned
onto itself (a symmetry of the solid) so the chosen face lands where the rolled
one did, and the recorded tumble stays the same.

```ts
createDicePlugin({ decide: async (dice) => fetchDraw(dice.map((d) => d.spec.faces.length)) });
```

## The look

`renderDie` and `renderTray` replace the looks. The default die is the solid
drawn flat from above, lighter where a face looks up; the default tray is a box
with a felt floor and the last result. A die's look gets the current
`orientation` (a quaternion: `x` right, `y` up off the board, `z` down the
board), its `height` while in the air, and the roll being played.
`projectDie(spec, orientation)` gives the visible faces as 2D polygons for a
look of your own.

Image export uses `renderDieForExport` and `renderTrayForExport`. A PNG is
drawn by Satori, so these must be static (no hooks) and stick to what Satori
draws (no SVG `<text>`). The defaults are `ExportDie` (the plain solid with its
numbers as text) and `renderTray` (given the tray's last result).

## Events and API

- `dice:settled` on `ctx.events` (and `onSettled`), in every browser, when a
  roll it played comes to rest: `{ roll, local }`.
- `getDiceApi(app.services)`: `addTray`, `addDie`, `roll`, `rollTray`, `throw`,
  `rollSelection`, `isRolling`, `history` (the kept rolls, newest first), `subscribe`.
- The operations are plain functions on the board store too (`rollTray(store, id)`,
  `rollDice`, `throwDice`, `rollSelection`, `trayDice`), and `simulateRoll` runs the
  physics on its own.

A roll store keeps the newest 30 rolls (`MAX_ROLLS`). Only a die's newest roll
keeps its track; older ones keep just the result.
