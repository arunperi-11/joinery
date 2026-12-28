(async () => {
  const $ = s => document.querySelector(s);
  const LEVELS = WORLDS.flatMap((w, wi) => w.levels.map(l => ({ ...l, world: w, wi })));
  const KEY = 'joinery-progress-v1';
  const KEYWORDS = /('[^']*')|\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|IN|LIKE|BETWEEN|IS|NULL|ORDER|GROUP|BY|HAVING|LIMIT|OFFSET|AS|JOIN|LEFT|RIGHT|FULL|CROSS|ON|UNION|ALL|INTERSECT|EXCEPT|CASE|WHEN|THEN|ELSE|END|WITH|RECURSIVE|OVER|PARTITION|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|VIEW|DESC|ASC|EXISTS|INTEGER|TEXT|REAL|PRIMARY|KEY|COUNT|SUM|AVG|MIN|MAX|ROUND)\b/g;

  // Kept in the browser: stars per level, the current level, and unfinished work (drafts).
  const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let saved = { stars: {}, drafts: {}, at: 0, all: false, ...stored() }, canSave = true;
  const save = () => {
    // Another tab may have finished levels since this one opened, so never lose its stars.
    for (const [i, s] of Object.entries(stored().stars || {})) saved.stars[i] = Math.max(s, saved.stars[i] || 0);
    try { localStorage.setItem(KEY, JSON.stringify(saved)); canSave = true; } catch { canSave = false; /* keep playing without saving */ }
  };

  let SQL;
  try { SQL = await initSqlJs(); } catch {
    $('#game').innerHTML = '<div class="note bad"><h2>The SQL engine could not start</h2><p>Please open this page in a current version of Chrome, Safari, Edge or Firefox.</p></div>';
    return;
  }

  /* ---------- text and tables ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rich = s => s.split(/(`[^`]+`)/).map(p => p[0] === '`' && p.length > 1 ? `<code>${esc(p.slice(1, -1))}</code>`
    : esc(p)).join('').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*<>]+?)\*/g, '$1<em>$2</em>');
  const paint = sql => {
    let out = '', at = 0;
    for (const m of sql.matchAll(KEYWORDS)) {
      out += esc(sql.slice(at, m.index)) + `<span class="${m[1] ? 'str' : 'kw'}">${esc(m[0])}</span>`;
      at = m.index + m[0].length;
    }
    return out + esc(sql.slice(at));
  };
  const show = v => v === null ? '<span class="null">NULL</span>' : esc(typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);
  function table(res, extra) {
    if (!res.columns.length) return '<p class="muted">This query returned no table.</p>';
    const rows = res.rows.slice(0, 50).map((r, i) => `<tr${extra?.has(i) ? ' class="extra"' : ''}>${r.map(v =>
      `<td${typeof v === 'number' ? ' class="num"' : ''}>${show(v)}</td>`).join('')}</tr>`).join('');
    return `<div class="scroll" tabindex="0"><table><thead><tr>${res.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows || `<tr><td colspan="${res.columns.length}">No rows</td></tr>`}</tbody></table></div>`;
  }
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  const RANKS = [{ name: 'Beginner', from: 0 }, { name: 'Improver', from: 20 }, { name: 'Intermediate', from: 45 }, { name: 'Advanced', from: 65 }, { name: 'Expert', from: 85 }, { name: 'SQL Master', from: 100 }];
  const rankOf = done => RANKS.findLastIndex(r => done >= r.from);
  const finished = () => Object.keys(saved.stars).length;

  /* ---------- current level ---------- */
  let L, parsed, tiles, slots, expected, keys, run; // slots[i] = tile index or null

  // Levels 1-50: the learner chooses. From 51: type the whole query.
  const ways = i => (i + 1 <= 50 ? ['drag', 'type'] : ['type']);

  const isOpen = i => saved.all || i === 0 || saved.stars[i - 1] || saved.stars[i];

  function load(i) {
    saved.at = Math.min(Math.max(i, 0), LEVELS.length - 1);
    if (!isOpen(saved.at)) saved.at = 0;
    save();
    L = LEVELS[saved.at];
    parsed = Engine.parse(L.sql);
    tiles = [...parsed.blanks.map(b => b.answer), ...Object.keys(L.no)];
    for (let k = tiles.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [tiles[k], tiles[j]] = [tiles[j], tiles[k]]; }
    slots = parsed.blanks.map(() => null);
    const sql = Engine.answerSql(L);
    keys = Engine.sortKeys(sql);
    expected = Engine.runLevel(SQL, L.world, L, sql);
    const can = ways(saved.at);
    run = { hints: 0, misses: 0, fixed: false, done: false, marks: null, active: null, text: '', mode: can.includes(saved.prefer) ? saved.prefer : can[0] };
    const draft = saved.drafts[saved.at];
    if (draft) {
      const { text, hints, misses } = draft;
      Object.assign(run, { text, hints, misses });
      slots = slots.map((_, k) => { const t = tiles.indexOf(draft.pieces[k]); return t < 0 ? null : t; });
    }
    drawLesson(); drawGame(); drawTop();
    if (run.hints) typing() ? typedNote() : note(`<p>${rich(L.hint)}</p>`);
    $('#game').scrollTop = 0;
    scrollTo(0, 0);
  }

  function drawTop() {
    const done = Object.keys(saved.stars).length, stars = Object.values(saved.stars).reduce((a, b) => a + b, 0);
    $('#score').textContent = `${done}/${LEVELS.length} levels · ${stars} ★`;

    // Expertise bar: one section per rank, filled by the number of levels finished.
    const now = rankOf(done), next = RANKS[now + 1];
    $('#skill').innerHTML = `
      <p><strong>SQL expertise: ${RANKS[now].name}</strong><span>${next ? `${plural(next.from - done, 'more level')} to reach ${next.name}` : 'You finished every level'}</span></p>
      <div class="ranks" role="progressbar" aria-label="SQL expertise" aria-valuemin="0" aria-valuemax="${LEVELS.length}" aria-valuenow="${done}" aria-valuetext="${RANKS[now].name}, ${done} of ${LEVELS.length} levels finished">${RANKS.slice(0, -1).map((r, i) => {
        const size = RANKS[i + 1].from - r.from, full = Math.min(Math.max((done - r.from) / size, 0), 1) * 100;
        return `<div class="rank ${i === now ? 'now' : ''}" style="flex:${size}"><div class="track"><i style="width:${full}%"></i></div><span>${r.name}</span></div>`;
      }).join('')}</div>`;
  }

  function drawLesson() {
    const db = Engine.openDb(SQL, L.world);
    const names = Engine.query(db, "SELECT name FROM sqlite_master WHERE type = 'table'").rows.map(r => r[0]);
    const data = names.map(n => `<div class="stack"><h3><code>${esc(n)}</code> table</h3>${table(Engine.query(db, `SELECT * FROM ${n}`))}</div>`).join('');
    db.close();
    const g = L.guide, shown = Engine.runGuide(SQL, L.world, g);
    $('#lesson').innerHTML = `
      <p class="where">Level ${saved.at + 1}: ${esc(L.world.skill)}</p>
      <h2>${esc(L.title)}</h2>
      <p class="idea">${rich(g.idea)}</p>
      <div class="stack"><h3>${esc(L.world.name)} data</h3><p class="muted">${rich(L.world.story)}</p></div>
      <div class="tables">${data}</div>
      <div class="example">
        <h3>Worked example</h3>
        <p><strong>${rich(g.question)}</strong></p>
        <ol class="lines">${g.lines.map(([sql, why]) => `<li><code class="sql">${paint(sql)}</code><span>${rich(why)}</span></li>`).join('')}</ol>
        ${shown.steps.map(s => `<div class="stack"><p>${rich(s.caption)}</p>${table(s.result)}</div>`).join('')}
        <div class="stack"><h3>${g.after ? 'What the result looks like afterwards' : 'The result'}</h3>${table(shown.result)}</div>
      </div>`;
  }

  function drawGame() {
    $('#game').innerHTML = `
      <div class="goal"><h3>Your goal</h3><p>${rich(L.ask)}</p>
        <div class="stack"><h3>${L.check ? 'What the result should look like afterwards' : 'What the answer should look like'}</h3>${table(expected)}${sorting()}</div></div>
      <div class="bench">
        ${ways(saved.at).length > 1 ? `<div class="switch" role="group" aria-label="How to answer">${[['drag', 'Drag pieces'], ['type', 'Type it']].map(([m, t]) => `<button data-mode="${m}" aria-pressed="${run.mode === m}">${t}</button>`).join('')}</div>` : ''}
        ${run.mode === 'type'
          ? `<label class="stack"><span>Write the whole query</span><textarea id="editor" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="Type your SQL here">${esc(run.text)}</textarea></label>`
          : '<div class="query" id="query"></div><div class="tray" id="tray" role="group" aria-label="Pieces to choose from"></div>'}
        <div class="actions"><button class="btn" id="check">Run query</button><button class="btn quiet" id="hint"></button><button class="btn quiet" id="reset">Start over</button></div>
      </div>
      <div id="hintBox" aria-live="polite"></div>
      <div id="result" aria-live="polite"></div>`;
    $('#check').onclick = check;
    $('#hint').onclick = hint;
    $('#reset').onclick = () => { slots.fill(null); run.text = ''; if (typing()) { $('#editor').value = ''; $('#editor').focus(); } touched(); };
    if (typing()) {
      $('#editor').oninput = e => { run.text = e.target.value; touched(); };
      $('#editor').onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !$('#check').disabled) { e.preventDefault(); check(); } };
    }
    document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => {
      run.mode = saved.prefer = b.dataset.mode; run.marks = null; run.done = false;
      save(); drawGame(); $(`[data-mode="${run.mode}"]`).focus();
    }; });
    drawBench();
  }

  const typing = () => run.mode === 'type';
  // When writing from scratch, the learner has to be told how the rows are sorted.
  const sorting = () => (typing() && keys.length ? `<p>Sorted by ${keys.map(k => `<code>${esc(k.name)}</code>${k.desc ? ' from high to low' : ''}`).join(', then ')}.</p>` : '');

  // Remember unfinished work, so closing or reloading the page loses nothing.
  function keep() {
    const { text, hints, misses } = run, pieces = values();
    if (!run.done && (text || hints || misses || pieces.some(p => p !== null))) saved.drafts[saved.at] = { text, pieces, hints, misses };
    else delete saved.drafts[saved.at];
    saved.won = run.done;
    save();
  }

  function drawBench() {
    keep();
    $('#hint').disabled = run.done;
    if (typing()) {
      $('#check').disabled = !run.text.trim() || run.done;
      $('#hint').textContent = ['Hint', 'Another hint', 'Show the outline', 'Write it for me'][Math.min(run.hints, 3)];
      return;
    }
    const tile = t => `<button class="tile" data-tile="${t}">${esc(tiles[t])}</button>`;
    $('#query').innerHTML = parsed.parts.map(p => {
      if (p.text !== undefined) return paint(p.text);
      const i = p.blank, t = slots[i], mark = run.marks?.[i] || '';
      return t === null
        ? `<button class="slot ${run.active === i ? 'active' : ''}" data-slot="${i}" aria-label="Blank ${i + 1}, empty">${i + 1}</button>`
        : `<span class="slot full ${mark}" data-slot="${i}">${tile(t)}</span>`;
    }).join('');
    const free = tiles.map((_, t) => t).filter(t => !slots.includes(t));
    $('#tray').innerHTML = free.map(tile).join('') || '<span>All pieces are placed.</span>';
    $('#check').disabled = slots.includes(null) || run.done;
    $('#hint').textContent = ['Hint', 'Another hint', 'Place a piece for me'][Math.min(run.hints, 2)];
  }

  function touched() { // the learner changed something, so old marks no longer apply
    if (run.done) run = { ...run, done: false };
    run.marks = null; run.active = null;
    $('#result').innerHTML = '';
    drawBench();
  }

  function place(t, slot) {
    const from = slots.indexOf(t);
    if (slot === null) { if (from >= 0) slots[from] = null; }
    else {
      const old = slots[slot];
      slots[slot] = t;
      if (from >= 0 && from !== slot) slots[from] = old; // swap two placed pieces
    }
    touched();
  }

  $('#game').addEventListener('click', e => {
    const tile = e.target.closest('.tile'), slot = e.target.closest('.slot');
    if (tile) {
      const t = +tile.dataset.tile;
      if (slots.includes(t)) place(t, null);
      else {
        const to = run.active ?? slots.indexOf(null);
        if (to >= 0) place(t, to);
      }
      (document.querySelector(`[data-tile="${t}"]`))?.focus({ preventScroll: true });
    } else if (slot) { run.active = run.active === +slot.dataset.slot ? null : +slot.dataset.slot; drawBench(); }
  });
  enableDrag($('#game'), place);

  /* ---------- hints ---------- */
  const values = () => slots.map(t => (t === null ? null : tiles[t]));
  function needsHelp() {
    const wrong = Engine.judge(L, values(), expected, null, keys).wrong;
    return wrong.find(i => slots[i] === null) ?? wrong[0];
  }
  function putRight(i) {
    const t = tiles.indexOf(parsed.blanks[i].answer), from = slots.indexOf(t);
    if (from >= 0) slots[from] = null;
    slots[i] = t;
  }
  const note = html => { $('#hintBox').innerHTML = `<div class="note"><h3>Hint</h3>${html}</div>`; };
  function typedHint() {
    if (run.hints >= 3) return writeAnswer();
    run.hints++;
    typedNote();
    drawBench();
  }
  function typedNote() {
    if (run.hints === 1) note(`<p>${rich(L.hint)}</p>`);
    else if (run.hints === 2) {
      const next = Engine.diagnose(L, run.text).missing[0];
      note(next ? `<p>Your query still needs <strong>${esc(next.role)}</strong>.</p>` : '<p>All the main parts seem to be there. Run it and compare the result with the goal.</p>');
    } else {
      note(`<p>Here is the shape of the query. Fill each gap as you type.</p><pre>${parsed.parts.map(p => (p.text !== undefined ? esc(p.text) : `<b>[${p.blank + 1}]</b>`)).join('')}</pre>
        <ul>${parsed.blanks.map((b, i) => `<li><b>[${i + 1}]</b> ${esc(b.role)}</li>`).join('')}</ul>`);
    }
  }
  function writeAnswer() {
    run.text = $('#editor').value = Engine.answerSql(L);
    run.fixed = true;
    check();
  }

  function hint() {
    if (typing()) return typedHint();
    const i = needsHelp();
    if (i === undefined) { $('#hintBox').innerHTML = '<div class="note"><p>Every piece looks right. Run the query!</p></div>'; return; }
    run.hints++;
    const role = esc(parsed.blanks[i].role);
    let html;
    if (run.hints === 1) html = rich(L.hint);
    else if (run.hints === 2) html = `Look at blank ${i + 1}. It needs <strong>${role}</strong>.`;
    else {
      putRight(i); touched();
      html = `Placed <code>${esc(parsed.blanks[i].answer)}</code> in blank ${i + 1}: ${role}.`;
    }
    if (run.hints === 2) run.active = slots[i] === null ? i : null;
    note(`<p>${html}</p>`);
    drawBench();
  }

  /* ---------- checking ---------- */
  function check() {
    if (typing()) checkTyped(); else checkPieces();
    drawBench();
    $('#result').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function checkTyped() {
    const sql = Engine.straighten(run.text);
    let actual = null, error = '';
    try { actual = Engine.runLevel(SQL, L.world, L, sql); } catch (e) { error = e.message; }
    const verdict = Engine.judgeTyped(L, sql, expected, actual, keys);
    verdict.ok ? win(actual) : explainTyped(verdict, sql, actual, error);
  }

  function checkPieces() {
    const vals = values();
    let actual = null, error = '';
    try { actual = Engine.runLevel(SQL, L.world, L, Engine.fill(parsed, vals)); } catch (e) { error = e.message; }
    const verdict = Engine.judge(L, vals, expected, actual, keys);
    run.marks = parsed.blanks.map((_, i) => (verdict.wrong.includes(i) ? 'bad' : 'good'));
    verdict.ok ? win(actual) : explain(verdict, actual, error);
  }

  function win(actual) {
    const stars = run.fixed ? 1 : Math.max(1, 3 - (run.hints > 0) - (run.misses > 0));
    const before = rankOf(finished());
    saved.stars[saved.at] = Math.max(stars, saved.stars[saved.at] || 0);
    run.done = true;
    save(); drawTop();
    const rank = rankOf(finished()), promoted = rank > before ? `<p><strong>Your SQL expertise is now ${RANKS[rank].name}!</strong></p>` : '';
    $('#hintBox').innerHTML = '';
    const last = saved.at === LEVELS.length - 1, worldDone = saved.at % 5 === 4;
    const placed = values();
    $('#result').innerHTML = `<div class="note good">
      <div class="stars" role="img" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <h2>${last ? 'You finished all the way to level 100!' : run.fixed ? 'Fixed. Here is why it works' : worldDone ? `Correct! That completes “${esc(L.world.skill)}”` : 'Correct!'}</h2>
      ${promoted}
      ${typing() && !run.fixed ? `<div class="stack"><h3>One way to write it</h3><pre>${esc(Engine.answerSql(L))}</pre></div>` : ''}
      <ul>${parsed.blanks.map((b, i) => typing() ? `<li><code>${esc(b.answer)}</code> is ${esc(b.role)}.</li>` : `<li><code>${esc(placed[i])}</code> ${placed[i] === b.answer ? `is ${esc(b.role)}.` : 'works here too, because the two sides can swap.'}</li>`).join('')}</ul>
      <div class="stack"><h3>Your result</h3>${table(actual)}</div>
      <div class="actions">${last ? '' : '<button class="btn" id="next">Next level</button>'}<button class="btn quiet" id="again">Play again</button></div></div>`;
    if (!last) $('#next').onclick = () => load(saved.at + 1);
    $('#again').onclick = () => load(saved.at);
  }

  function compareResults(v, actual, error) {
    // Rows the learner got that the target does not have, and the other way round.
    let extra = new Set(), missing = 0;
    if (actual) {
      const left = expected.rows.map(Engine.rowKey);
      actual.rows.forEach((r, i) => { const k = left.indexOf(Engine.rowKey(r)); k < 0 ? extra.add(i) : left.splice(k, 1); });
      missing = left.length;
    }
    const summary = {
      error: `The database could not run this query. It said: <code>${esc(error)}</code>`,
      endless: 'This query keeps feeding itself and never stops, so it was cut short.',
      lucky: rich(v.why || 'The rows match by coincidence, but this is not a safe way to write it.'),
      columns: !actual?.columns.length ? 'Your query ran, but it did not return a table.' : `Your result has ${plural(actual?.columns.length, 'column')}, but the goal has ${expected.columns.length}.`,
      names: 'The rows are right, but the column headings do not match the goal.',
      order: 'You have the right rows, but in the wrong order.',
      rows: [extra.size && `${plural(extra.size, 'row')} should not be there (marked in red)`, missing && `${plural(missing, 'row')} from the goal ${missing === 1 ? 'is' : 'are'} missing`].filter(Boolean).join(', and ') + '.'
    }[v.reason];
    return { summary, extra };
  }

  function explainTyped(v, sql, actual, error) {
    run.misses++;
    const { slips, missing } = v.reason === 'lucky' ? { slips: [], missing: [] } : Engine.diagnose(L, sql);
    const { summary, extra } = compareResults(v, actual, error);
    const fault = v.reason === 'error' ? Engine.explainError(SQL, L.world, sql, error) : null;

    // Repeat the query with the trouble spots marked.
    const spots = [fault?.at, ...slips].filter(Boolean).sort((a, b) => a.start - b.start);
    let marked = '', at = 0;
    for (const s of spots) if (s.start >= at) { marked += esc(sql.slice(at, s.start)) + `<mark>${esc(sql.slice(s.start, s.end))}</mark>`; at = s.end; }
    marked += esc(sql.slice(at));

    const tips = [...slips.map(s => `<li><code>${esc(s.piece)}</code><br>${rich(s.why)}</li>`),
      ...missing.slice(0, slips.length ? 1 : 2).map(b => `<li>Check that you have <strong>${esc(b.role)}</strong>.</li>`)].join('');
    $('#result').innerHTML = `<div class="note bad">
      <h2>${v.reason === 'error' ? 'This query did not run' : 'Not quite. The result is different'}</h2>
      <p>${fault ? rich(fault.say) : summary}</p>
      ${spots.length ? `<div class="stack"><h3>Where to look</h3><pre>${marked}</pre></div>` : ''}
      ${tips ? `<ul>${tips}</ul>` : ''}
      ${fault ? `<p class="muted">Database message: ${esc(error)}</p>` : ''}
      ${actual?.columns.length && v.reason !== 'endless' ? `<div class="stack"><h3>What your query returned</h3>${table(actual, v.reason === 'rows' ? extra : null)}</div>` : ''}
      <div class="actions"><button class="btn" id="retry">Keep editing</button><button class="btn quiet" id="fix">Correct it for me</button></div></div>`;
    $('#retry').onclick = () => $('#editor').focus();
    $('#fix').onclick = writeAnswer;
  }

  function explain(v, actual, error) {
    run.misses++;
    const vals = values(), blanks = parsed.blanks;
    const items = v.wrong.map(i => {
      const said = L.no[vals[i]];
      const why = said ? rich(said) : 'This piece belongs in the query, but not in this spot.';
      return `<li><strong>Blank ${i + 1}:</strong> <code>${esc(vals[i])}</code><br>${why} This spot needs <strong>${esc(blanks[i].role)}</strong>.</li>`;
    }).join('');

    const { summary, extra } = compareResults(v, actual, error);

    $('#result').innerHTML = `<div class="note bad">
      <h2>Not quite. ${v.wrong.length === 1 ? 'One piece needs' : `${v.wrong.length} pieces need`} another look</h2>
      <p>${summary}</p>
      ${v.reason === 'lucky' ? '' : `<ul>${items}</ul>`}
      ${actual && v.reason !== 'endless' ? `<div class="stack"><h3>What your query returned</h3>${table(actual, v.reason === 'rows' ? extra : null)}</div>` : ''}
      <div class="actions"><button class="btn" id="retry">Try again</button><button class="btn quiet" id="fix">Correct it for me</button></div></div>`;
    $('#retry').onclick = () => { v.wrong.forEach(i => { slots[i] = null; }); touched(); };
    $('#fix').onclick = () => { blanks.forEach((_, i) => { slots[i] = null; }); blanks.forEach((_, i) => putRight(i)); run.fixed = true; check(); };
  }

  /* ---------- level map ---------- */
  function drawMap() {
    $('#unlock').checked = saved.all;
    $('#saving').textContent = canSave ? 'Your progress is saved automatically in this browser on this device.' : 'This browser is blocking storage, so your progress will be lost when you close the page.';
    $('#mapBody').innerHTML = WORLDS.map((w, wi) => `<div><h3>${esc(w.skill)}</h3><p class="muted">${esc(w.name)}</p><div class="dots">${w.levels.map((l, k) => {
      const i = wi * 5 + k, s = saved.stars[i];
      return `<button class="dot ${s ? 'done' : ''} ${i === saved.at ? 'here' : ''}" data-level="${i}" ${isOpen(i) ? '' : 'disabled'} title="${esc(l.title)}" aria-label="Level ${i + 1}, ${esc(l.title)}${s ? `, ${s} stars` : isOpen(i) ? '' : ', locked'}">${i + 1}</button>`;
    }).join('')}</div></div>`).join('');
  }
  /* ---------- backup ---------- */
  const say = text => { $('#backupNote').textContent = text; };
  $('#backup').onclick = () => {
    save();
    const link = document.createElement('a'), day = new Date();
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ game: 'joinery', version: 1, ...saved }, null, 2)], { type: 'application/json' }));
    link.download = `joinery-progress-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    say(`Backup of ${plural(finished(), 'finished level')} sent to your downloads as ${link.download}.`);
  };
  $('#restore').onclick = () => $('#backupFile').click();
  $('#backupFile').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    let data = null;
    try { data = JSON.parse(await file.text()); } catch { /* not a backup: reported below */ }
    e.target.value = ''; // so the same file can be chosen again
    if (data?.game !== 'joinery' || !data.stars || typeof data.stars !== 'object') return say('That file is not a Joinery backup. Nothing was changed.');
    // Add the backup to what is here: the better score wins and nothing is removed.
    const isLevel = i => /^\d+$/.test(i) && +i < LEVELS.length, count = n => (Number.isInteger(n) && n > 0 ? n : 0);
    let levels = 0;
    for (const [i, s] of Object.entries(data.stars)) if (isLevel(i) && [1, 2, 3].includes(s)) { levels++; saved.stars[i] = Math.max(s, saved.stars[i] || 0); }
    for (const [i, d] of Object.entries(data.drafts || {})) if (isLevel(i) && !saved.drafts[i] && d) {
      saved.drafts[i] = { text: typeof d.text === 'string' ? d.text : '', pieces: Array.isArray(d.pieces) ? d.pieces : [], hints: count(d.hints), misses: count(d.misses) };
    }
    if (data.all === true) saved.all = true;
    if (['drag', 'type'].includes(data.prefer)) saved.prefer = data.prefer;
    load(isLevel(data.at) ? +data.at + (data.won === true ? 1 : 0) : saved.at);
    drawMap();
    say(`Restored ${plural(levels, 'finished level')}. You are on level ${saved.at + 1}.`);
  };

  $('#openMap').onclick = () => { say(''); drawMap(); $('#map').showModal(); $('.dot.here')?.scrollIntoView({ block: 'center' }); };
  $('#closeMap').onclick = () => $('#map').close();
  $('#unlock').onchange = e => { saved.all = e.target.checked; save(); drawMap(); };
  $('#mapBody').onclick = e => { const d = e.target.closest('.dot'); if (d) { $('#map').close(); load(+d.dataset.level); } };

  load(saved.at + (saved.won ? 1 : 0)); // the last level was finished, so carry on with the next
})();
