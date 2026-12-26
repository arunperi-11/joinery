/* Plays every level: checks the answer works, and that no wrong arrangement of
   tiles is accepted unless it is listed as a genuine alternative.  Run: npm test */
const path = require('path');
const root = path.join(__dirname, '..');
require(root + '/js/engine.js');
for (const f of ['_register', '01-basics', '02-shaping', '03-joins', '04-advanced', '05-variants', 'guides-1', 'guides-2']) require(`${root}/levels/${f}.js`);
const initSqlJs = require(root + '/vendor/sql-wasm-inline.js');

function* arrangements(tiles, n, used = [], out = []) {
  if (out.length === n) { yield out; return; }
  for (let i = 0; i < tiles.length; i++) if (!used.includes(i)) yield* arrangements(tiles, n, [...used, i], [...out, tiles[i]]);
}

// One process per CPU, each taking every Nth level.
const [shard, shards] = (process.argv[2] || '').split('/').map(Number);
if (!shards) {
  const { spawn } = require('child_process');
  const count = Math.min(8, require('os').availableParallelism());
  const jobs = Array.from({ length: count }, (_, i) => new Promise(done =>
    spawn(process.execPath, [__filename, `${i}/${count}`], { stdio: 'inherit', timeout: 60000 })
      .on('exit', code => done(code === 0))));
  Promise.all(jobs).then(ok => {
    const total = WORLDS.reduce((n, w) => n + w.levels.length, 0), pass = total === 100 && ok.every(Boolean);
    console.log(`${total} levels: ${pass ? 'PASS' : 'FAIL (a failed or timed-out part is listed above)'}`);
    process.exit(pass ? 0 : 1);
  });
} else initSqlJs().then(SQL => {
  let n = 0, tried = 0, bad = 0;
  const fail = m => { bad++; console.log('FAIL ' + m); };
  for (const w of WORLDS) {
    if (w.levels.length !== 5) fail(`${w.name} has ${w.levels.length} levels`);
    for (const l of w.levels) {
      n++;
      if (n % shards !== shard) continue;
      const at = `L${n} ${l.title}: `, p = Engine.parse(l.sql), sql = Engine.answerSql(l), keys = Engine.sortKeys(sql);
      const answers = p.blanks.map(b => b.answer), decoys = Object.keys(l.no);
      // The worked example must run, show something, and not give the answer away.
      if (!l.guide) { fail(at + 'no lesson'); continue; }
      try {
        const g = Engine.runGuide(SQL, w, l.guide);
        for (const r of [g.result, ...g.steps.map(s => s.result)]) if (!r.rows.length) fail(at + 'an example table is empty');
      } catch (e) { fail(at + 'example fails: ' + e.message); }
      const flat = q => q.toLowerCase().replace(/[\s;]+/g, ' ').trim();
      if ([l.guide.sql, ...(l.guide.steps || []).map(s => s[1])].some(q => flat(q) === flat(sql))) fail(at + 'example gives the answer away');
      let want;
      try { want = Engine.runLevel(SQL, w, l, sql); } catch (e) { fail(at + e.message); continue; }
      if (!want.rows.length) fail(at + 'expected result is empty');
      if (keys.length > 1 && !/\bties?\b|\bthen\b|\bwithin\b/i.test(l.ask)) fail(at + 'goal does not mention the tie-break');
      if (!answers.length || p.blanks.some(b => !b.role)) fail(at + 'blank without a description');
      if (/\{\{|\}\}/.test(sql)) fail(at + 'unparsed blank');
      for (const d of decoys) if (answers.includes(d)) fail(at + `decoy ${d} is also an answer`);
      if (new Set(answers).size !== answers.length) fail(at + 'duplicate answer tiles');
      const seen = [];
      for (const a of arrangements([...answers, ...decoys], answers.length)) {
        if (a.join('\0') === answers.join('\0')) continue;
        tried++;
        try {
          const got = Engine.runLevel(SQL, w, l, Engine.fill(p, a));
          if (!got.capped && Engine.compare(want, got, keys).ok) seen.push(a.join(' | '));
        } catch { /* a SQL error is a correctly rejected answer */ }
      }
      // Every arrangement that matches must be declared, and every declaration must really match.
      const declared = [...(l.also || []), ...(l.lucky || []).map(x => x.tiles)].map(a => a.join(' | '));
      for (const s of seen) if (!declared.includes(s)) fail(at + 'undeclared match: ' + s);
      for (const d of declared) if (!seen.includes(d)) fail(at + 'declared but does not match: ' + d);
      if (!Engine.judge(l, answers, want, want, keys).ok) fail(at + 'answer judged wrong');
      for (const a of l.also || []) if (!Engine.judge(l, a, want, want, keys).ok) fail(at + 'alternative judged wrong');

      // Typed answers: layout, case and curly quotes must not matter; every decoy must be refused.
      if (n >= 20) {
        const typed = text => {
          const t = Engine.straighten(text);
          let got = null, error = '';
          try { got = Engine.runLevel(SQL, w, l, t); } catch (e) { error = e.message; }
          return { ...Engine.judgeTyped(l, t, want, got, keys), error };
        };
        const relaxed = sql.replace(/'[^']*'|[^']+/g, s => (s[0] === "'" ? `\u2018${s.slice(1, -1)}\u2019` : s.toLowerCase().replace(/\s+/g, '  '))).replace(/;$/, '');
        if (!typed(sql).ok) fail(at + 'typed answer refused');
        if (!typed(relaxed).ok) fail(at + 'relaxed typed answer refused: ' + relaxed);
        const clean = Engine.diagnose(l, sql);
        if (clean.slips.length || clean.missing.length) fail(at + 'correct query is criticised');
        for (const d of decoys) for (let i = 0; i < answers.length; i++) {
          const tiles2 = answers.map((a, k) => (k === i ? d : a)), text = Engine.fill(p, tiles2), v = typed(text);
          if (v.ok) fail(at + 'typed mistake accepted: ' + tiles2.join(' | '));
          if (v.error && !Engine.explainError(SQL, w, text, v.error).say) fail(at + 'unexplained error');
        }
      }
    }
  }
  console.log(`part ${shard + 1}/${shards}: ${tried} wrong arrangements tried, ${bad} problems`);
  process.exit(bad ? 1 : 0);
});
