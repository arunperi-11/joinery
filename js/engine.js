/* Runs level SQL against a throwaway in-memory SQLite database and compares results.
   Shared by the game (browser) and the tests (Node). */
(function (root) {
  const ROW_CAP = 2000; // also stops a runaway recursive query
  const BLANK = /\{\{(.+?)::(.+?)\}\}/g;

  // "{{SELECT::role}} * FROM t" -> alternating text and blank parts
  function parse(sql) {
    const parts = [], blanks = [];
    let at = 0;
    for (const m of sql.matchAll(BLANK)) {
      if (m.index > at) parts.push({ text: sql.slice(at, m.index) });
      parts.push({ blank: blanks.length });
      blanks.push({ answer: m[1], role: m[2] });
      at = m.index + m[0].length;
    }
    if (at < sql.length) parts.push({ text: sql.slice(at) });
    return { parts, blanks };
  }

  const fill = (parsed, values) =>
    parsed.parts.map(p => (p.text !== undefined ? p.text : values[p.blank])).join('');

  const answerSql = level => { const p = parse(level.sql); return fill(p, p.blanks.map(b => b.answer)); };

  // The sorting of the query itself, ignoring any inside brackets (windows, subqueries).
  // Returns [{ name, desc }], or an empty list when row order does not matter.
  function sortKeys(sql) {
    let depth = 0, outer = '';
    for (const c of mask(sql)) {
      if (c === '(') depth++;
      if (depth === 0) outer += c;
      if (c === ')') depth--;
    }
    const m = /\bORDER\s+BY\b([\s\S]*?)(?:\bLIMIT\b|;|$)/i.exec(outer);
    return m ? m[1].split(',').map(k => ({ name: k.trim().replace(/\s+(ASC|DESC)$/i, '').replace(/^\w+\./, ''), desc: /\sDESC\s*$/i.test(k) })) : [];
  }

  function openDb(SQL, world) {
    const db = new SQL.Database();
    db.run(world.setup);
    return db;
  }

  // A misplaced tile can make a recursive step loop forever, which would freeze the page.
  // Cap the rows the recursive step may produce by adding a LIMIT inside its brackets.
  function capRecursion(sql) {
    const bare = mask(sql);
    if (!/\bWITH\b/i.test(bare)) return sql;
    const cuts = [];
    for (const m of bare.matchAll(/\bAS\s*(?:(?:NOT\s+)?MATERIALIZED\s*)?\(/gi)) {
      let depth = 1, i = m.index + m[0].length;
      const start = i;
      for (; i < bare.length && depth; i++) depth += bare[i] === '(' ? 1 : bare[i] === ')' ? -1 : 0;
      const body = bare.slice(start, i - 1);
      if (!depth && /\bUNION\b/i.test(body) && !/\bLIMIT\b/i.test(body)) cuts.push(i - 1);
    }
    return cuts.sort((x, y) => y - x).reduce((out, at) => `${out.slice(0, at)}\nLIMIT ${ROW_CAP}${out.slice(at)}`, sql);
  }

  // Blank out strings and comments, keeping every position the same.
  function mask(sql) {
    return sql.replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, m => ' '.repeat(m.length));
  }

  function query(db, rawSql) {
    const sql = capRecursion(rawSql);
    let out = { columns: [], rows: [], capped: false };
    for (const st of db.iterateStatements(sql)) {
      const columns = st.getColumnNames();
      const rows = [];
      let capped = false;
      while (st.step()) {
        rows.push(st.get());
        if (rows.length >= ROW_CAP) { capped = true; break; }
      }
      if (columns.length) out = { columns, rows, capped };
      if (capped) break;
    }
    return out;
  }

  // Levels that change data carry a `check` query; its output is what we compare.
  function runLevel(SQL, world, level, sql) {
    const db = openDb(SQL, world);
    try {
      const direct = query(db, sql);
      return level.check ? query(db, level.check) : direct;
    } finally { db.close(); }
  }

  // Worked examples: the result of each step, then of the whole example.
  function runGuide(SQL, world, g) {
    const db = openDb(SQL, world);
    try {
      const steps = (g.steps || []).map(([caption, sql]) => ({ caption, result: query(db, sql) }));
      const direct = query(db, g.sql);
      return { steps, result: g.after ? query(db, g.after) : direct };
    } finally { db.close(); }
  }

  const cell = v => (v === null ? '\u0000null' : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : 's' + v);
  const rowKey = r => r.map(cell).join('\u0001');

  // `keys` is the sorting the goal asks for. Rows that tie on every key may come in any order.
  function compare(expected, actual, keys) {
    const names = a => a.columns.map(c => c.toLowerCase()).join('|');
    if (expected.columns.length !== actual.columns.length) return { ok: false, reason: 'columns' };
    const want = expected.rows.map(rowKey), got = actual.rows.map(rowKey);
    const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    const rowsMatch = same([...want].sort(), [...got].sort());
    if (!rowsMatch) return { ok: false, reason: 'rows' };
    if (keys.length) {
      const at = keys.map(k => expected.columns.findIndex(c => c.toLowerCase() === k.name.toLowerCase()));
      const line = rows => (at.includes(-1) ? rows.map(rowKey) : rows.map(r => at.map(i => cell(r[i])).join('\u0001')));
      if (!same(line(expected.rows), line(actual.rows))) return { ok: false, reason: 'order' };
    }
    if (names(expected) !== names(actual)) return { ok: false, reason: 'names' };
    return { ok: true };
  }

  // Decides whether the placed tiles are right and which blanks need attention.
  function judge(level, values, expected, actual, keys) {
    const answers = parse(level.sql).blanks.map(b => b.answer);
    const accepted = [answers, ...(level.also || [])];
    const misses = a => a.map((x, i) => i).filter(i => a[i] !== values[i]);
    // Measure against the closest accepted answer, so a valid flip is never marked wrong.
    const wrong = accepted.map(misses).sort((a, b) => a.length - b.length)[0];
    if (!wrong.length) return { ok: true, wrong };
    const luck = (level.lucky || []).find(l => l.tiles.join('\0') === values.join('\0'));
    if (luck) return { ok: false, wrong, reason: 'lucky', why: luck.why };
    if (!actual) return { ok: false, wrong, reason: 'error' };
    if (actual.capped) return { ok: false, wrong, reason: 'endless' };
    return { ok: false, wrong, reason: compare(expected, actual, keys).reason || 'lucky' };
  }

  /* ---------- typed queries ---------- */

  // Phones and Macs like to insert curly quotes, which SQL cannot read.
  const straighten = text => text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u00a0/g, ' ');

  // Words and symbols with their positions. Table prefixes (`t.` in `t.id`) are folded into the
  // word after them, because learners may choose other aliases.
  function tokens(sql) {
    const out = [];
    for (const m of sql.matchAll(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'|(?:\w+\.)?[A-Za-z_]\w*|\d+(?:\.\d+)?|<>|!=|<=|>=|\|\||[^\s\w]/g)) {
      if (/^(--|\/\*|;)/.test(m[0])) continue;
      const word = m[0][0] === "'" ? m[0] : m[0].toLowerCase();
      out.push({ full: word, word: /^\w+\.[a-z_]/.test(word) ? word.split('.')[1] : word, start: m.index, end: m.index + m[0].length });
    }
    return out;
  }
  const words = sql => tokens(sql).map(t => t.word);
  function findAll(hay, needle) {
    const at = [];
    if (needle.length) for (let i = 0; i + needle.length <= hay.length; i++) if (needle.every((w, k) => hay[i + k] === w)) at.push(i);
    return at;
  }

  // Any query that returns the target counts, unless it is a known fluke.
  function judgeTyped(level, text, expected, actual, keys) {
    const plain = sql => tokens(sql).map(t => t.full).join(' '), parsed = parse(level.sql);
    const luck = (level.lucky || []).find(l => plain(fill(parsed, l.tiles)) === plain(text));
    if (luck) return { ok: false, reason: 'lucky', why: luck.why };
    if (!actual) return { ok: false, reason: 'error' };
    if (actual.capped) return { ok: false, reason: 'endless' };
    return compare(expected, actual, keys);
  }

  // Compares what was typed with the level's own pieces: known mistakes to point at,
  // and ideas that seem to be missing.
  function diagnose(level, text) {
    const mine = tokens(text), my = mine.map(t => t.word), answer = words(answerSql(level));
    const has = piece => {
      const w = words(piece), eq = w.indexOf('=');
      if (/^[a-z]+ [a-z]{1,2}$/.test(piece)) return my.includes(w[0]); // "clubs c": any alias will do
      return findAll(my, w).length > 0 || (eq > 0 && findAll(my, [...w.slice(eq + 1), '=', ...w.slice(0, eq)]).length > 0);
    };
    const missing = parse(level.sql).blanks.filter(b => !has(b.answer) && !(/^\w+$/.test(b.answer) && / step$| step to read/.test(b.role)));
    const slips = [];
    for (const [piece, why] of Object.entries(level.no)) {
      const w = words(piece), found = findAll(my, w);
      // How often this piece should appear, not counting it as part of a missing one (JOIN in LEFT JOIN).
      const due = findAll(answer, w).length - missing.reduce((n, b) => n + findAll(words(b.answer), w).length, 0);
      if (found.length && due <= 0) slips.push({ piece, why, start: mine[found[0]].start, end: mine[found[0] + w.length - 1].end });
    }
    return { slips, missing };
  }

  // Turns a database error into plain words, and finds the text it is about.
  function explainError(SQL, world, text, error) {
    const list = tokens(text);
    const spot = name => { const t = list.find(x => x.full === name.toLowerCase() || x.word === name.toLowerCase()); return t && { start: t.start, end: t.end }; };
    let m;
    if ((m = /^near "([\s\S]+)": syntax error/.exec(error))) {
      // The same word may appear twice. The culprit is the first one that already fails on its own.
      const db = openDb(SQL, world);
      let at;
      for (const t of list) {
        if (text.slice(t.start, t.end).toLowerCase() !== m[1].toLowerCase()) continue;
        try { db.prepare(text.slice(0, t.end)).free(); } catch (e) { if (e.message === error) { at = { start: t.start, end: t.end }; break; } }
      }
      db.close();
      return { at, say: `SQL got stuck at \`${m[1]}\`. The slip is usually that word or the one just before it: look for a typo, a missing comma, or parts in the wrong order.` };
    }
    if (/incomplete input/.test(error)) return { say: 'The query stops too early. Check for a bracket that is never closed, or a part that is unfinished.' };
    if ((m = /unrecognized token: "([\s\S]*)"/.exec(error))) {
      const start = text.indexOf(m[1]);
      return { at: start < 0 ? undefined : { start, end: start + m[1].length }, say: m[1][0] === "'" ? 'A piece of text is opened with a quote but never closed.' : `SQL does not recognise \`${m[1]}\`.` };
    }
    if ((m = /no such column: "?([\w.]+)/.exec(error))) return { at: spot(m[1]), say: `There is no column called \`${m[1]}\` here. Check the spelling against the table headings. If it is meant to be text, put it in single quotes.` };
    if ((m = /no such table: ([\w.]+)/.exec(error))) return { at: spot(m[1]), say: `There is no table called \`${m[1]}\`. The table names are in the lesson.` };
    if ((m = /ambiguous column name: ([\w.]+)/.exec(error))) return { at: spot(m[1]), say: `More than one table has a column called \`${m[1]}\`. Say which one you mean, like \`table.${m[1]}\`.` };
    if ((m = /no such function: (\w+)/.exec(error))) return { at: spot(m[1]), say: `SQL has no function called \`${m[1]}\` here.` };
    if ((m = /misuse of (?:aggregate|window)(?: function)?:? ?(\w*)/.exec(error))) return { at: m[1] ? spot(m[1]) : undefined, say: 'Functions such as `COUNT` and `SUM` cannot be used in this place. To filter on one, use `HAVING` after `GROUP BY`, or work it out in a subquery in brackets.' };
    if (/do not have the same number of result columns/.test(error)) return { say: 'The two `SELECT`s being combined must have the same number of columns.' };
    return { say: 'The database could not run this query.' };
  }

  root.Engine = { runGuide, straighten, judgeTyped, diagnose, explainError, judge, parse, fill, answerSql, sortKeys, openDb, query, runLevel, compare, rowKey };
})(globalThis);
