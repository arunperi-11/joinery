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

  // Row order only matters when the query itself (not a window or subquery) sorts.
  function isOrdered(sql) {
    let depth = 0, outer = '';
    for (const c of sql) {
      if (c === '(') depth++;
      if (depth === 0) outer += c;
      if (c === ')') depth--;
    }
    return /\bORDER\s+BY\b/i.test(outer);
  }

  function openDb(SQL, world) {
    const db = new SQL.Database();
    db.run(world.setup);
    return db;
  }

  // A misplaced tile can make a recursive step loop forever, which would freeze the page.
  // Cap the rows the recursive step may produce by adding a LIMIT inside its brackets.
  function capRecursion(sql) {
    const m = /\bWITH\b[^()]*\bAS\s*\(/i.exec(sql);
    if (!m) return sql;
    let depth = 1, i = m.index + m[0].length;
    const start = i;
    for (; i < sql.length && depth; i++) depth += sql[i] === '(' ? 1 : sql[i] === ')' ? -1 : 0;
    if (depth || !/\bUNION\b/i.test(sql.slice(start, i))) return sql;
    return `${sql.slice(0, i - 1)} LIMIT ${ROW_CAP}${sql.slice(i - 1)}`;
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

  const cell = v => (v === null ? '\u0000null' : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : 's' + v);
  const rowKey = r => r.map(cell).join('\u0001');

  function compare(expected, actual, ordered) {
    const names = a => a.columns.map(c => c.toLowerCase()).join('|');
    if (expected.columns.length !== actual.columns.length) return { ok: false, reason: 'columns' };
    const want = expected.rows.map(rowKey), got = actual.rows.map(rowKey);
    const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    const rowsMatch = same([...want].sort(), [...got].sort());
    if (!rowsMatch) return { ok: false, reason: 'rows' };
    if (ordered && !same(want, got)) return { ok: false, reason: 'order' };
    if (names(expected) !== names(actual)) return { ok: false, reason: 'names' };
    return { ok: true };
  }

  // Decides whether the placed tiles are right and which blanks need attention.
  function judge(level, values, expected, actual, ordered) {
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
    return { ok: false, wrong, reason: compare(expected, actual, ordered).reason || 'lucky' };
  }

  root.Engine = { judge, parse, fill, answerSql, isOrdered, openDb, query, runLevel, compare, rowKey };
})(globalThis);
