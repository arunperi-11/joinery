/* Content helpers. A world is one sample database plus the five levels that use it.
   In `sql`, {{SELECT::what this spot needs}} marks a blank. `no` maps each decoy
   tile to the reason it is wrong. */
globalThis.WORLDS = [];
globalThis.world = (name, skill, story, setup, levels) => WORLDS.push({ name, skill, story, setup, levels });
globalThis.level = (title, learn, eg, ask, sql, no, hint, check) => ({ title, learn, eg, ask, sql, no, hint, check });
