world('Record label', 'Joining three tables', 'Artists make albums, and albums contain tracks.', `
CREATE TABLE artists (id INTEGER PRIMARY KEY, artist TEXT, country TEXT);
CREATE TABLE albums (id INTEGER PRIMARY KEY, album TEXT, artist_id INTEGER, year INTEGER);
CREATE TABLE tracks (id INTEGER PRIMARY KEY, track TEXT, album_id INTEGER, seconds INTEGER);
INSERT INTO artists VALUES (1,'Neon Fox','UK'),(2,'Lotus Drum','India'),(3,'Paper Moons','UK');
INSERT INTO albums VALUES (1,'Afterglow',1,2019),(2,'Monsoon',2,2021),(3,'Static',1,2022),(4,'Tides',3,2021),(5,'Echoes',1,2023);
INSERT INTO tracks VALUES (1,'Glow',1,210),(2,'Ember',1,185),(3,'First Rain',2,300),(4,'Clouds',2,240),(5,'Mango Tree',2,195),(6,'Signal',3,205),(7,'Shoreline',4,260),(8,'Drift',4,230),(9,'Rewind',5,150);`, [
level('Chain two joins',
 'List every track with the artist who made it.',
 `SELECT t.track, ar.artist\nFROM tracks t\nJOIN albums al ON {{t.album_id = al.id::the link from track to album}}\nJOIN artists ar ON {{al.artist_id = ar.id::the link from album to artist}};`,
 { 't.id = ar.id': 'A track’s number and an artist’s number are unrelated. Go through the album.', 't.id = al.id': 'This compares two unrelated row numbers. Use the track’s `album_id`.' },
 'Each `ON` joins the new table to one you already have. Which column points to it?'),
level('Filter across tables',
 'Which albums are by artists from the UK? Show the album and year.',
 `SELECT al.album, {{al.year::the release year}}\nFROM albums al\nJOIN artists ar ON al.artist_id = {{ar.id::the column that identifies an artist}}\nWHERE {{ar.country::the column that holds the country}} = 'UK';`,
 { 'al.country': 'Albums have no country column. The country belongs to the artist.', 'al.id': 'That is the album’s own number, so it cannot identify an artist.', 'ar.year': 'Artists have no year. Albums do.' },
 'Check which table owns each column. The prefix tells SQL where to look.'),
level('Total through a join',
 'How many seconds of music does each album have? Call it `length`, longest first.',
 `SELECT al.album, SUM({{t.seconds::the values to add}}) AS length\nFROM albums al\nJOIN tracks t ON t.album_id = al.id\nGROUP BY {{al.album::one group per album}}\nORDER BY {{length::the column to sort on}} DESC;`,
 { 't.track': 'That makes one group per track.', 't.id': 'Adding row numbers gives a meaningless total.', 'al.year': 'Monsoon and Tides share a year, so they would be mixed together.' },
 'Add the seconds, with one pile per album.'),
level('Groups after a join',
 'Which artists have released more than one album? Show the artist and `albums`.',
 `SELECT ar.artist, COUNT(*) AS albums\nFROM artists ar\nJOIN albums al ON al.artist_id = ar.id\n{{GROUP BY::the words that make piles}} ar.artist\n{{HAVING::the word that filters piles}} COUNT(*) {{>::the sign for "more than"}} 1;`,
 { WHERE: '`WHERE` cannot test a count. It runs before the groups exist.', '>=': 'That lets in artists with exactly one album.', 'ORDER BY': 'Sorting does not create groups.' },
 'Make a pile per artist, then keep only piles bigger than one.'),
level('The full chain',
 'For albums from 2021 onwards, count the `tracks` for each artist. Show the most first, then by artist.',
 `SELECT ar.artist, COUNT(t.id) AS tracks\nFROM artists ar\nJOIN albums al ON {{al.artist_id = ar.id::the link between album and artist}}\nJOIN tracks t ON {{t.album_id = al.id::the link between track and album}}\nWHERE al.year {{>=::the sign for "this year or later"}} 2021\nGROUP BY {{ar.artist::one group per artist}}\nORDER BY tracks DESC, ar.artist;`,
 { '>': '"2021 onwards" includes 2021 itself.', 'al.album': 'That counts tracks for each album instead of each artist.' },
 'Build it one table at a time: artists, then albums, then tracks. For each new table, ask which column links it to one you already have.')
]);

world('Village clinic', 'Keeping unmatched rows', 'Doctors and their appointments. Some doctors have none booked.', `
CREATE TABLE doctors (id INTEGER PRIMARY KEY, doctor TEXT, field TEXT);
CREATE TABLE visits (id INTEGER PRIMARY KEY, doctor_id INTEGER, patient TEXT, day TEXT, fee INTEGER);
INSERT INTO doctors VALUES (1,'Dr Rao','heart'),(2,'Dr Lind','skin'),(3,'Dr Osei','eyes'),(4,'Dr Kim','skin');
INSERT INTO visits VALUES (1,1,'Tom','Mon',80),(2,1,'Uma','Tue',80),(3,2,'Vik','Mon',50),(4,3,'Wen','Tue',60),(5,1,'Xia','Tue',90);`, [
level('Keep everyone',
 'List every doctor with their patients, including doctors who have no visits.',
 `SELECT d.doctor, v.patient\nFROM doctors d\n{{LEFT JOIN::the join that keeps every doctor}} visits v\n  ON {{v.doctor_id = d.id::the rule linking a visit to its doctor}};`,
 { JOIN: 'A plain `JOIN` loses Dr Kim, who has no visits.', 'v.id = d.id': 'This compares a visit’s number with a doctor’s number, which are unrelated.', 'CROSS JOIN': 'That pairs every doctor with every visit before the rule is applied, so Dr Kim is still dropped.' },
 'The doctors table is written first, on the **left**. You want to keep all of it.'),
level('Find what is missing',
 'Which doctors have no visits at all?',
 `SELECT d.doctor\nFROM doctors d\n{{LEFT JOIN::the join that keeps unmatched doctors}} visits v ON v.doctor_id = d.id\nWHERE {{v.id::a column that is empty when there is no visit}} {{IS NULL::the test for "missing"}};`,
 { JOIN: 'A plain join has already removed the doctors you are looking for.', '= NULL': 'Nothing ever equals `NULL`. Use `IS NULL`.', 'd.id': 'Every doctor has an id, so this is never missing.' },
 'Keep every doctor first. Then look for those whose visit side is empty.'),
level('Count with zeros',
 'How many visits does each doctor have? Doctors with none should show 0. Call it `visits`.',
 `SELECT d.doctor, {{COUNT(v.id)::a count that skips gaps}} AS visits\nFROM doctors d\nLEFT JOIN visits v ON v.doctor_id = d.id\nGROUP BY {{d.doctor::one group per doctor}};`,
 { 'COUNT(*)': 'This gives Dr Kim 1, because the row itself exists even though the visit is empty.', 'COUNT(d.id)': 'The doctor’s id is always filled, so Dr Kim would get 1.', 'v.patient': 'That makes a group per patient.' },
 'Count a column that is `NULL` when there is no visit.'),
level('ON or WHERE?',
 'List every doctor with their Monday patients. Doctors who are free on Monday must still appear.',
 `SELECT d.doctor, v.patient\nFROM doctors d\nLEFT JOIN visits v\n  ON v.doctor_id = d.id {{AND::the word that adds to the matching rule}} {{v.day = 'Mon'::the test for Monday}};`,
 { WHERE: 'This removes the doctors with no Monday visit, because their `day` is `NULL`.', OR: 'This matches any Monday visit with every doctor.', "d.day = 'Mon'": 'The day belongs to visits, not to doctors.' },
 'To keep the free doctors, the Monday test must be part of the match itself.'),
level('No gaps in reports',
 'Show the total fees for each doctor as `earned`, with 0 where there are none. Highest first.',
 `SELECT d.doctor, {{COALESCE::the function that replaces a gap}}({{SUM(v.fee)::the total of the fees}}, {{0::the value to show for no fees}}) AS earned\nFROM doctors d\nLEFT JOIN visits v ON v.doctor_id = d.id\nGROUP BY d.doctor\nORDER BY earned DESC;`,
 { NULL: 'That would replace a gap with a gap.', 'AVG(v.fee)': 'That is the average fee per visit, not the total.', ROUND: '`ROUND` leaves a `NULL` as it is.' },
 'Calculate the total first, then give a fallback for when it is empty.')
]);

world('Tiny company', 'Unusual joins', 'Staff, their managers, salary bands and a list of projects.', `
CREATE TABLE staff (id INTEGER PRIMARY KEY, name TEXT, salary INTEGER, manager_id INTEGER, project_id INTEGER);
CREATE TABLE bands (band TEXT, low INTEGER, high INTEGER);
CREATE TABLE projects (id INTEGER PRIMARY KEY, project TEXT);
INSERT INTO staff VALUES (1,'Rosa',95,NULL,1),(2,'Sam',70,1,2),(3,'Tia',72,1,NULL),(4,'Umar',45,2,2),(5,'Vera',75,2,1);
INSERT INTO bands VALUES ('junior',0,49),('middle',50,79),('senior',80,120);
INSERT INTO projects VALUES (1,'Website'),(2,'Mobile app'),(3,'Chatbot');`, [
level('Join a table to itself',
 'Show each person as `employee` next to their `manager`.',
 `SELECT e.name AS employee, m.name AS manager\nFROM staff e\nJOIN {{staff m::the same table again, as managers}} ON {{e.manager_id::the employee’s link to a manager}} = {{m.id::the manager’s own number}};`,
 { 'managers m': 'There is no managers table. Managers are staff too.', 'e.id': 'That is the employee’s own number, not their manager’s.', 'm.manager_id': 'That is the manager’s *own* boss.' },
 'Imagine two printed copies of the staff list: one for employees, one for managers.'),
level('Compare with the boss',
 'Who earns more than their own manager?',
 `SELECT e.name\nFROM staff e\nJOIN staff m ON e.manager_id = m.id\nWHERE {{e.salary::what the employee earns}} {{>::the sign for "more than"}} {{m.salary::what the manager earns}};`,
 { '<': 'This finds people earning *less* than their manager.', '=': 'This finds equal pay.', 'm.id': 'That is a row number, not a salary.' },
 'Put the employee’s pay on one side and the manager’s on the other.'),
level('Every combination',
 'Show every possible pair of project and salary band.',
 `SELECT p.project, b.band\nFROM projects p\n{{CROSS JOIN::the join that makes every pair}} {{bands b::the second table with its short name}};`,
 { INTERSECT: '`INTERSECT` compares two whole results and keeps the rows they share. It does not pair rows.', 'staff b': 'Staff rows have no `band` column.', 'UNION': '`UNION` stacks results on top of each other. It does not pair rows.' },
 'Every row **crosses** with every other row.'),
level('Match a range',
 'Show each person with their salary band.',
 `SELECT s.name, b.band\nFROM staff s\nJOIN bands b ON {{s.salary::the value to place in a range}} {{BETWEEN::the word that tests a range}} {{b.low::the bottom of the range}} AND b.high;`,
 { '=': 'A salary rarely equals the exact edge of a band.', 's.id': 'Row numbers are all tiny, so everybody would be "junior".', 'b.band': 'That is the name of the band, not its lowest salary.' },
 'The salary must sit **between** the low and high of a band.'),
level('Keep both sides',
 'Show staff and projects together. Include people without a project and projects without people.',
 `SELECT s.name, p.project\nFROM staff s\n{{FULL JOIN::the join that keeps both sides}} projects p ON {{s.project_id::the column pointing at a project}} = p.id;`,
 { 'LEFT JOIN': 'This keeps Tia but loses the Chatbot project.', JOIN: 'This loses both Tia and the Chatbot project.', 'RIGHT JOIN': 'This keeps the Chatbot project but loses Tia.', 's.id': 'That matches a person’s own number with a project number.' },
 'Left keeps one side and right keeps the other. You want the **full** picture.')
]);

world('Food festival', 'Stacking results', 'Two days of visitors at a street food festival.', `
CREATE TABLE saturday (visitor TEXT, snack TEXT);
CREATE TABLE sunday (visitor TEXT, snack TEXT);
INSERT INTO saturday VALUES ('Amy','dosa'),('Ben','taco'),('Cleo','ramen'),('Dev','dosa');
INSERT INTO sunday VALUES ('Ben','taco'),('Dev','crepe'),('Ema','ramen'),('Finn','dosa');`, [
level('Stack two lists',
 'List everyone who came on either day, each person once.',
 `SELECT visitor FROM saturday\n{{UNION::the word that stacks and removes repeats}}\nSELECT {{visitor::the matching column}} FROM sunday;`,
 { 'UNION ALL': 'This keeps duplicates, so Ben and Dev appear twice.', JOIN: '`JOIN` goes inside a query. It cannot connect two whole `SELECT`s.', snack: 'This would mix snacks into a list of people.' },
 'You want the two lists **united**, without repeats.'),
level('Keep the repeats',
 'List every snack served over both days, including repeats.',
 `SELECT {{snack::the column to list}} FROM saturday\n{{UNION ALL::the words that stack and keep repeats}}\nSELECT snack FROM sunday;`,
 { UNION: 'That removes repeats. We want every serving.', visitor: 'We want the snacks, not the people.', AND: '`AND` joins tests, not whole queries.' },
 'Take `UNION` and add a word that means "every one".'),
level('In both lists',
 'Who came on both days?',
 `SELECT visitor FROM saturday\n{{INTERSECT::the word that keeps shared rows}}\nSELECT visitor FROM {{sunday::the other day}};`,
 { UNION: 'That lists everyone from either day.', EXCEPT: 'That finds people who came only on Saturday.', saturday: 'Comparing Saturday with itself gives you everyone from Saturday.' },
 'Think of two overlapping circles. The word describes where they cross.'),
level('Only in the first',
 'Who came on Sunday but not on Saturday?',
 `SELECT visitor FROM {{sunday::the day to start from}}\n{{EXCEPT::the word that removes rows}}\nSELECT visitor FROM {{saturday::the day to remove}};`,
 { INTERSECT: 'That finds people who came on both days.', 'NOT IN': '`NOT IN` belongs inside `WHERE`. Between two queries, use `EXCEPT`.' },
 'Start with the people you want, then take the others away.'),
level('Label and sort',
 'List every visit with a `day` column showing `Sat` or `Sun`. Sort by visitor, then day.',
 `SELECT visitor, {{'Sat'::the label for the first list}} AS day FROM saturday\n{{UNION ALL::the words that stack the lists}}\nSELECT visitor, {{'Sun'::the label for the second list}} FROM sunday\n{{ORDER BY::the words that sort}} visitor, day;`,
 { Sat: 'Without quotes, SQL looks for a column named Sat.', 'GROUP BY': 'We are sorting, not making groups.', INTERSECT: 'No row appears in both, because the labels are different.' },
 'Fixed text goes in quotes. Match each label to the table on its line.')
]);

world('Budget airline', 'Logic inside a query', 'Today’s flights, how late they were and how full they got.', `
CREATE TABLE flights (id INTEGER PRIMARY KEY, code TEXT, city TEXT, delay INTEGER, seats INTEGER, sold INTEGER);
INSERT INTO flights VALUES (1,'BA10','Paris',0,100,80),(2,'BA11','Rome',45,120,120),(3,'BA12','Paris',15,100,55),
(4,'BA13','Oslo',130,0,0),(5,'BA14','Rome',5,150,90),(6,'BA15','Oslo',60,80,72);`, [
level('If this, then that',
 'Show each flight code with a `status`: `on time` if the delay is 0, otherwise `late`.',
 `SELECT code,\n  {{CASE::the word that opens the logic}} {{WHEN::the word before a test}} delay = 0 {{THEN::the word before the result}} 'on time' ELSE 'late' END AS status\nFROM flights;`,
 { IF: 'Standard SQL starts this with `CASE`.', WHERE: '`WHERE` removes rows. We want to label them.', DO: 'The result comes after `THEN`.' },
 'Read it aloud: "in the **case**, **when** delay is 0, **then** on time, else late".'),
level('Several bands',
 'Label delays as `level`: under 15 is `fine`, under 60 is `annoying`, and the rest is `awful`.',
 `SELECT code, delay, CASE\n  WHEN {{delay < 15::the first and smallest band}} THEN 'fine'\n  WHEN {{delay < 60::the middle band}} THEN 'annoying'\n  {{ELSE::the word for "everything left"}} 'awful' END AS level\nFROM flights;`,
 { 'delay > 60': 'The bands are described with "under", so use `<`.', 'delay <= 60': '"Under 60" does not include exactly 60, and one flight is exactly 60 late.', END: '`END` closes the whole `CASE`. It comes after the final value.' },
 'If the wide test came first, it would catch the small delays too.'),
level('Count only some',
 'For each city, count the flights that were at least 30 minutes late, as `late_flights`.',
 `SELECT city,\n  {{SUM::the function that adds the ones}}(CASE WHEN {{delay >= 30::the test for a late flight}} THEN {{1::what a late flight adds}} ELSE 0 END) AS late_flights\nFROM flights\nGROUP BY city;`,
 { COUNT: '`COUNT` counts zeros as well, because 0 is still a value.', delay: 'That adds up the minutes instead of the flights.', 'delay < 30': 'That counts the flights that were *not* very late.' },
 'Each late flight should add one to the total, and each other flight nothing.'),
level('Change the type',
 'For flights that have seats, show the share of seats sold as `filled`, such as 0.8.',
 `SELECT code, {{CAST::the function that changes a type}}(sold AS {{REAL::the type for decimal numbers}}) / seats AS filled\nFROM flights\nWHERE {{seats > 0::a test that avoids dividing by zero}};`,
 { INTEGER: 'That is a whole number, so the decimals are still lost.', ROUND: '`ROUND` does not accept `AS`. It rounds, but does not change types.', 'sold > 100': 'That leaves out most of the flights.', TEXT: 'Text is for words. Here we need decimals.' },
 'Turn one number into a decimal before dividing.'),
level('Safe division',
 'Show the percentage sold as `percent` for every flight. Flights with no seats should show 0.',
 `SELECT code,\n  {{COALESCE::the function that fills a gap}}(100 * sold / {{NULLIF::the function that turns a match into a gap}}(seats, 0), {{0::the value to show instead of a gap}}) AS percent\nFROM flights;`,
 { CAST: '`CAST` changes a type and needs the word `AS`.', NULL: 'That would leave the gap empty. The goal asks for 0.' },
 'Two steps: the inner function makes a gap when seats is 0, and the outer one fills it.')
]);
