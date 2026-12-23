# Joinery

Learn SQL by dragging the missing pieces into real queries. 100 levels, 20 sample databases (five levels each).

## Play

Play online at https://arunperi-11.github.io/joinery/

Or open `index.html` in a browser. There is nothing to install, and it works offline. Progress is saved in that browser.

For a local server instead: `npm start`, then open http://localhost:4173.

## Where things are

- `levels/`: the lessons, sample tables, questions, wrong-piece explanations and hints
- `js/engine.js`: runs queries in SQLite and judges answers
- `js/app.js`, `js/drag.js`: the game screen and dragging
- `test/levels.test.js`: plays every level with every arrangement of pieces

Run `npm test` after editing any level. It fails if an answer breaks or a wrong arrangement would be accepted.

The queries use SQLite. Lessons point out where other databases differ.

SQLite runs in the page through [sql.js](https://github.com/sql-js/sql.js) (MIT licence, in `vendor/`).
