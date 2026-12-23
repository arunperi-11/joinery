/* Arrangements that return the target rows without being the listed answer.
   `also`: equally correct, so accepted.  `lucky`: right rows for a bad reason, so explained. */
(() => {
  const find = title => WORLDS.flatMap(w => w.levels).find(l => l.title === title);
  const also = (title, ...lists) => { find(title).also = lists; };
  const lucky = (title, ...pairs) => { find(title).lucky = pairs.map(([tiles, why]) => ({ tiles, why })); };

  // `a = b` and `b = a` mean the same thing.
  also('Text needs quotes', ["'lion'", 'species']);
  also('Find the link', ['clubs.id', 'students.club_id']);
  also('Join a table to itself', ['staff m', 'm.id', 'e.manager_id']);
  also('Compare with the boss', ['m.salary', '<', 'e.salary']);
  also('Does it exist?', ['NOT EXISTS', 'c.id', 'a.customer_id']);
  also('One check per row', ['AVG(b.balance)', 'a.kind', 'b.kind']);

  const early = 'SQLite lets this through, but most databases stop with an error: the first `ON` mentions `ar` before the artists table has been joined. Each `ON` should link the table on its own line to one you already have.';
  lucky('Chain two joins', [['al.artist_id = ar.id', 't.album_id = al.id'], early]);
  lucky('The full chain', [['t.album_id = al.id', 'al.artist_id = ar.id', '>=', 'ar.artist'],
    'SQLite lets this through, but most databases stop with an error: the first `ON` mentions `t` before the tracks table has been joined. Each `ON` should link the table on its own line to one you already have.']);
  const truthy = 'SQLite treats true as 1, so this adds up by accident. Many databases refuse to add true and false. Put the test after `WHEN` and the number after `THEN`.';
  lucky('Count only some', [['SUM', '1', 'delay >= 30'], truthy], [['SUM', 'delay', 'delay >= 30'], truthy]);
})();
