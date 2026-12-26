/* Content helpers. A world is one sample database plus the five levels that use it.
   In `sql`, {{SELECT::what this spot needs}} marks a blank. `no` maps each decoy
   tile to the reason it is wrong. */
globalThis.WORLDS = [];
globalThis.world = (name, skill, story, setup, levels) => WORLDS.push({ name, skill, story, setup, levels });
globalThis.level = (title, ask, sql, no, hint, check) => ({ title, ask, sql, no, hint, check });
globalThis.guide = (title, idea, question, lines, extras = {}) => {
  WORLDS.flatMap(w => w.levels).find(l => l.title === title).guide = { idea, question, lines, sql: lines.map(l => l[0]).join('\n'), ...extras };
};
