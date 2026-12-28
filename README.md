# Joinery

Learn SQL by completing real queries. 100 levels, 20 sample databases (five levels each).

- Levels 1 to 50: drag the missing pieces into the query, or type it yourself
- Levels 51 to 100: type the whole query

## Play

Play online at https://arunperi-11.github.io/joinery/

Or open `index.html` in a browser. There is nothing to install, and it works offline. Progress is saved in that browser, including half-finished answers. **All levels** has buttons to back it up to a file and restore it.

For a local server instead: `npm start`, then open http://localhost:4173.

## Where things are

- `levels/guides-*.js`: the lessons and worked examples
- `levels/` (other files): sample tables, goals, answers, wrong-piece explanations and hints
- `js/engine.js`: runs queries in SQLite and judges answers
- `js/app.js`, `js/drag.js`: the game screen and dragging
- `test/levels.test.js`: plays every level with every arrangement of pieces, and with typed answers

After any edit, run `npm run stamp` and then `npm test`. The test fails if an answer or example breaks or a wrong arrangement would be accepted.

The queries use SQLite. Lessons point out where other databases differ.

SQLite runs in the page through [sql.js](https://github.com/sql-js/sql.js) (MIT licence, in `vendor/`).
