/* Plays every level: checks the answer works, and that no wrong arrangement of
   tiles is accepted unless it is listed as a genuine alternative.  Run: npm test */
const path = require('path');
const root = path.join(__dirname, '..');
require(root + '/js/engine.js');
for (const f of ['_register', '01-basics', '02-shaping', '03-joins', '04-advanced', '05-variants']) require(`${root}/levels/${f}.js`);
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
      const at = `L${n} ${l.title}: `, p = Engine.parse(l.sql), sql = Engine.answerSql(l), ordered = Engine.isOrdered(sql);
      const answers = p.blanks.map(b => b.answer), decoys = Object.keys(l.no);
      let want;
      try { want = Engine.runLevel(SQL, w, l, sql); } catch (e) { fail(at + e.message); continue; }
      if (!want.rows.length) fail(at + 'expected result is empty');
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
          if (!got.capped && Engine.compare(want, got, ordered).ok) seen.push(a.join(' | '));
        } catch { /* a SQL error is a correctly rejected answer */ }
      }
      // Every arrangement that matches must be declared, and every declaration must really match.
      const declared = [...(l.also || []), ...(l.lucky || []).map(x => x.tiles)].map(a => a.join(' | '));
      for (const s of seen) if (!declared.includes(s)) fail(at + 'undeclared match: ' + s);
      for (const d of declared) if (!seen.includes(d)) fail(at + 'declared but does not match: ' + d);
      if (!Engine.judge(l, answers, want, want, ordered).ok) fail(at + 'answer judged wrong');
      for (const a of l.also || []) if (!Engine.judge(l, a, want, want, ordered).ok) fail(at + 'alternative judged wrong');
    }
  }
  console.log(`part ${shard + 1}/${shards}: ${tried} wrong arrangements tried, ${bad} problems`);
  process.exit(bad ? 1 : 0);
});
