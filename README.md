# Chem Cards

A card game where your hands are molecules. Draw bottles of elements, combine them into real compounds, and build up a lab of scientists and equipment over eight rounds.

**[Play it in your browser](https://jeffers97.github.io/chem-cards/)**

This is version 1, and it's still being worked on.

It's inspired by the card game Balatro, with its own rules, code and art. It isn't affiliated with Balatro or its makers.

## How it plays

You hold seven cards and play up to five at a time.

- **Molecules score.** Two hydrogens and an oxygen make water. There are 52 molecules to find, from table salt to rust.
- **Each atom counts once.** Sodium and hydrogen can't share one chlorine.
- **Waste costs you.** Your score is multiplied by atom economy: the mass of what you made, divided by the mass of what you used. It's a real measure chemists use to judge how clean a reaction is.
- **No waste doubles your score,** so choosing what to leave out matters as much as what you play.
- **Your lab grows.** After each round, add cards, upgrade an element, or bring in help. Marie Curiosity likes oxygen, and the Centrifuge Core likes ionic compounds.

There are three modes: Standard, Redox Challenge and Endless.

## How it was made

I designed the game, its characters and its first web version in 2025, then rebuilt the rules with Claude's help. In the first version, playing every card was always the best move, so there was nothing to decide. Atom economy fixed that.

To set the difficulty, I simulated thousands of runs with players of different skill:

| Player | Wins Standard |
| --- | --- |
| Checks every possible play | about 9 in 10 |
| Looks at a few options and picks the best | about half |
| Plays the first five cards every time | none in 200 |

## Checks

`npm test` covers:

- the charges in every ionic compound add up to zero
- no atom is ever used twice, and no card is lost or copied
- every hand can make something
- hundreds of random runs in each mode always reach an end or can keep going

Molecule cards are drawn from RDKit structures by `scripts/art.py`, so the atoms and bonds are right. Glucose leaves out the hydrogens on its carbons to stay readable. The scientist portraits and three of the equipment pictures are AI-generated pixel art.

## Simplifications

Joules are game points, not measured reaction energies. Playing three atoms to make a molecule skips how you'd really make it: hydrogen and oxygen, for example, come as H₂ and O₂.

## Run it

```bash
npm install
npm run dev
npm test
```

There is also a [Balatro mod](https://github.com/jeffers97/chem-cards-balatro) with the same scientists and equipment.

Built with React, TypeScript, Zustand, Framer Motion and Tailwind.
