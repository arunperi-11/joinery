/* Lessons for levels 51-100. See guides-1.js for the format.
   extras.after: for examples that change data, the query whose result is shown afterwards. */
guide('Chain two joins',
 'Tracks know their album. Albums know their artist. But tracks do **not** know their artist. So you go through the middle: track, then album, then artist. That takes two joins, each with its own `ON`.',
 'Show each track’s length next to the artist’s country.',
 [['SELECT t.track, t.seconds, ar.country', 'Columns from the first and the last table.'], ['FROM tracks t', 'Start with the tracks.'], ['JOIN albums al ON al.id = t.album_id', 'Step 1: attach each track’s album.'], ['JOIN artists ar ON ar.id = al.artist_id;', 'Step 2: attach that album’s artist.']],
 { steps: [['After the first join, we know the album and its `artist_id`:', 'SELECT t.track, al.album, al.artist_id FROM tracks t JOIN albums al ON al.id = t.album_id']] });
guide('Filter across tables',
 'You can test a column in one table and show columns from **another**. First join them, so both are in one wide table. Then filter.',
 'Which artists released an album in 2021?',
 [['SELECT ar.artist, al.album', 'What to show.'], ['FROM albums al', 'Start with the albums.'], ['JOIN artists ar ON al.artist_id = ar.id', 'Attach each album’s artist.'], ['WHERE al.year = 2021;', 'Keep only albums from 2021.']],
 { steps: [['After the join, before the filter:', 'SELECT al.album, al.year, ar.artist, ar.country FROM albums al JOIN artists ar ON al.artist_id = ar.id']] });
guide('Total through a join',
 'Often the **name** you want is in one table and the **numbers** are in another. Join them, make a pile for each name, then add up the numbers.',
 'How many tracks does each album have?',
 [['SELECT al.album, COUNT(*) AS tracks', 'Show the album and count its pile.'], ['FROM albums al', 'Start with the albums.'], ['JOIN tracks t ON t.album_id = al.id', 'Attach every track to its album.'], ['GROUP BY al.album', 'Make one pile per album.'], ['ORDER BY tracks DESC, al.album;', 'Most tracks first. Ties go by album.']],
 { steps: [['After the join, each album appears once for every track:', 'SELECT al.album, t.track, t.seconds FROM albums al JOIN tracks t ON t.album_id = al.id ORDER BY al.album']] });
guide('Groups after a join',
 'Remember `HAVING`? It filters piles. It works the same way after a join: **join, make piles, then keep only the piles you want**.',
 'Which albums have more than 2 tracks?',
 [['SELECT al.album, COUNT(*) AS tracks', 'Show the album and its count.'], ['FROM albums al', 'Start with the albums.'], ['JOIN tracks t ON t.album_id = al.id', 'Attach the tracks.'], ['GROUP BY al.album', 'Make one pile per album.'], ['HAVING COUNT(*) > 2;', 'Keep piles with more than 2 rows.']],
 { steps: [['Before `HAVING`, every album is there:', 'SELECT al.album, COUNT(*) AS tracks FROM albums al JOIN tracks t ON t.album_id = al.id GROUP BY al.album']] });
guide('The full chain',
 'Long queries look scary, but they are small steps you already know. Build them **one line at a time**: connect the tables, filter the rows, make piles, then sort.',
 'For tracks of 200 seconds or more, count them for each country.',
 [['SELECT ar.country, COUNT(t.id) AS long_tracks', 'Show each pile’s country and count.'], ['FROM artists ar', 'Start with the artists.'], ['JOIN albums al ON al.artist_id = ar.id', 'Attach their albums.'], ['JOIN tracks t ON t.album_id = al.id', 'Attach the tracks on those albums.'], ['WHERE t.seconds >= 200', 'Drop the short tracks.'], ['GROUP BY ar.country', 'Make one pile per country.'], ['ORDER BY long_tracks DESC, ar.country;', 'Biggest first. Ties go by country.']],
 { steps: [['After the joins and the filter:', 'SELECT ar.country, ar.artist, al.album, t.track, t.seconds FROM artists ar JOIN albums al ON al.artist_id = ar.id JOIN tracks t ON t.album_id = al.id WHERE t.seconds >= 200 ORDER BY ar.country']] });

guide('Keep everyone',
 'A normal `JOIN` only keeps rows that find a partner. Dr Kim has no visits, so a normal join makes Dr Kim **disappear**. `LEFT JOIN` keeps every row from the first table. If there is no partner, the other columns are left empty (`NULL`).',
 'Show every doctor with their visit fees, even doctors with no visits.',
 [['SELECT d.doctor, v.fee', 'One column from each table.'], ['FROM doctors d', 'The first table. All of its rows will be kept.'], ['LEFT JOIN visits v', 'Attach visits where there are any.'], ['  ON v.doctor_id = d.id;', 'A visit belongs to the doctor with this number.']],
 { steps: [['With a normal `JOIN`, Dr Kim is lost:', 'SELECT d.doctor, v.fee FROM doctors d JOIN visits v ON v.doctor_id = d.id']] });
guide('Find what is missing',
 'You can use those empty boxes to find **what is missing**. Do a `LEFT JOIN`, then keep only the rows where the second table came back empty.',
 'Which doctors have no visits on Tuesday?',
 [['SELECT d.doctor', 'Show the doctor.'], ['FROM doctors d', 'Keep every doctor.'], ["LEFT JOIN visits v ON v.doctor_id = d.id AND v.day = 'Tue'", 'Attach their Tuesday visits, if any.'], ['WHERE v.id IS NULL;', 'Keep doctors where nothing was attached.']],
 { steps: [['After the `LEFT JOIN`, look for the empty rows:', "SELECT d.doctor, v.id AS visit_id, v.day FROM doctors d LEFT JOIN visits v ON v.doctor_id = d.id AND v.day = 'Tue'"]] });
guide('Count with zeros',
 '`COUNT(*)` counts rows. After a `LEFT JOIN`, Dr Kim still has one row, but it is empty, so `COUNT(*)` says 1. That is wrong! `COUNT(v.id)` counts only **filled boxes**, so it correctly says 0.',
 'How many visits does each field of medicine have?',
 [['SELECT d.field, COUNT(v.id) AS visits', 'Count only rows that really have a visit.'], ['FROM doctors d', 'Keep every doctor.'], ['LEFT JOIN visits v ON v.doctor_id = d.id', 'Attach visits where there are any.'], ['GROUP BY d.field;', 'Make one pile per field.']],
 { steps: [['After the join, Dr Kim’s visit is empty, so it is not counted:', 'SELECT d.field, d.doctor, v.id AS visit_id FROM doctors d LEFT JOIN visits v ON v.doctor_id = d.id ORDER BY d.field']] });
guide('ON or WHERE?',
 'With a `LEFT JOIN`, it matters where you put a test. In `ON`, it means "**attach** only these visits", and every doctor stays. In `WHERE`, it means "**throw out** rows that fail", and doctors with an empty visit are thrown out too.',
 'Show every doctor, with only the visits that cost more than 70.',
 [['SELECT d.doctor, v.patient, v.fee', 'The columns to show.'], ['FROM doctors d', 'Keep every doctor.'], ['LEFT JOIN visits v', 'Attach visits...'], ['  ON v.doctor_id = d.id AND v.fee > 70;', '...but only visits that belong to this doctor **and** cost more than 70.']],
 { steps: [['If the fee test were in `WHERE` instead, most doctors would vanish:', 'SELECT d.doctor, v.patient, v.fee FROM doctors d LEFT JOIN visits v ON v.doctor_id = d.id WHERE v.fee > 70']] });
guide('No gaps in reports',
 'If you add up nothing, SQL gives an empty box, not 0. You already know how to fill empty boxes: wrap it in `COALESCE` and give **0 as the backup**.',
 'What is the highest fee for each doctor? Show 0 if there are no visits.',
 [['SELECT d.doctor,', 'Show the doctor.'], ['  COALESCE(MAX(v.fee), 0) AS top_fee', 'Inside first: find the highest fee. If that is empty, use 0.'], ['FROM doctors d', 'Keep every doctor.'], ['LEFT JOIN visits v ON v.doctor_id = d.id', 'Attach visits where there are any.'], ['GROUP BY d.doctor', 'Make one pile per doctor.'], ['ORDER BY top_fee DESC;', 'Highest first.']],
 { steps: [['Without `COALESCE`, Dr Kim has an empty box:', 'SELECT d.doctor, MAX(v.fee) AS top_fee FROM doctors d LEFT JOIN visits v ON v.doctor_id = d.id GROUP BY d.doctor']] });

guide('Join a table to itself',
 'Managers are staff too, so they are in the **same table**. Imagine two copies of the staff list. In copy `e` you find the employee. Their `manager_id` tells you which row to look up in copy `m`.',
 'Show each person’s name next to their manager’s salary.',
 [['SELECT e.name, m.salary AS manager_salary', 'The name from copy e, the salary from copy m.'], ['FROM staff e', 'Copy 1: the employees.'], ['JOIN staff m', 'Copy 2: the same table, used as managers.'], ['  ON m.id = e.manager_id;', 'Find the manager whose number is stored with the employee.']],
 { steps: [['Sam’s `manager_id` is 1, and person 1 is Rosa:', "SELECT e.name AS employee, e.manager_id, m.id AS managers_id, m.name AS manager FROM staff e JOIN staff m ON m.id = e.manager_id WHERE e.name = 'Sam'"]] });
guide('Compare with the boss',
 'After joining the table to itself, each row holds an employee **and** their manager. Now you can compare the two in `WHERE`.',
 'Who earns less than their manager?',
 [['SELECT e.name', 'Show the employee.'], ['FROM staff e', 'Copy 1: the employees.'], ['JOIN staff m ON e.manager_id = m.id', 'Copy 2: attach each person’s manager.'], ['WHERE e.salary < m.salary;', 'Keep rows where the employee’s pay is lower.']],
 { steps: [['Both salaries are now side by side:', 'SELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary FROM staff e JOIN staff m ON e.manager_id = m.id']] });
guide('Every combination',
 '`CROSS JOIN` makes **every possible pair**. Think of 3 shirts and 2 hats: that makes 6 outfits. There is no `ON`, because nothing has to match.',
 'Show every pair of staff member and project.',
 [['SELECT s.name, p.project', 'One column from each table.'], ['FROM staff s', '5 people...'], ['CROSS JOIN projects p;', '...with 3 projects each makes 15 pairs.']]);
guide('Match a range',
 'Until now, `ON` used `=`. But a salary of 70 is not *equal* to anything in the bands table. It is **between** 50 and 79. So we match with `BETWEEN` instead.',
 'Show everyone in the “middle” band.',
 [['SELECT s.name, s.salary, b.band', 'The columns to show.'], ['FROM staff s', 'Start with the staff.'], ['JOIN bands b', 'Bring in the bands.'], ['  ON s.salary BETWEEN b.low AND b.high', 'Match the band whose low and high surround the salary.'], ["WHERE b.band = 'middle';", 'Keep only the middle band.']],
 { steps: [['Sam earns 70. Only one band fits:', "SELECT s.name, s.salary, b.low, b.high, b.band FROM staff s JOIN bands b ON s.salary BETWEEN b.low AND b.high WHERE s.name = 'Sam'"]] });
guide('Keep both sides',
 '`LEFT JOIN` keeps everyone from the first table. `FULL JOIN` keeps everyone from **both** tables. Anything without a partner gets empty boxes.',
 'Which people have no project, and which projects have no people?',
 [['SELECT s.name, p.project', 'One column from each table.'], ['FROM staff s', 'Keep all staff.'], ['FULL JOIN projects p ON p.id = s.project_id', 'Keep all projects too.'], ['WHERE s.id IS NULL OR p.id IS NULL;', 'Show only rows where one side is empty.']],
 { steps: [['With a normal `JOIN`, both of them disappear:', 'SELECT s.name, p.project FROM staff s JOIN projects p ON p.id = s.project_id']] });

guide('Stack two lists',
 'A join puts tables **side by side**. `UNION` puts one list **on top of** another, making one longer list. If a row is in both lists, you see it once.',
 'List every different snack from both days.',
 [['SELECT snack FROM saturday', 'The first list.'], ['UNION', 'Stack them and remove repeats.'], ['SELECT snack FROM sunday;', 'The second list.']]);
guide('Keep the repeats',
 '`UNION` removes repeats. `UNION ALL` **keeps everything**, even if the same row appears twice.',
 'List every visitor from both days, including people who came twice.',
 [['SELECT visitor FROM saturday', 'The first list: 4 people.'], ['UNION ALL', 'Stack them and keep repeats.'], ['SELECT visitor FROM sunday;', 'The second list: 4 more. That makes 8 rows.']]);
guide('In both lists',
 '`INTERSECT` keeps only what appears in **both** lists.',
 'Which snacks were served on both days?',
 [['SELECT snack FROM saturday', 'Snacks from Saturday.'], ['INTERSECT', 'Keep only those that are also in...'], ['SELECT snack FROM sunday;', '...the snacks from Sunday.']]);
guide('Only in the first',
 '`EXCEPT` works like **taking away**: start with the first list and remove anything that is in the second. Which list comes first matters.',
 'Who came on Saturday but not on Sunday?',
 [['SELECT visitor FROM saturday', 'Start with Saturday’s visitors.'], ['EXCEPT', 'Take away...'], ['SELECT visitor FROM sunday;', '...everyone who came on Sunday.']]);
guide('Label and sort',
 'After stacking two lists, you cannot tell which row came from where. So add your own **label** as an extra column: just write a word in quotes. To sort everything, put one `ORDER BY` at the very end.',
 'List all snacks with a label for the day, sorted by snack.',
 [["SELECT snack, 'first' AS label FROM saturday", 'Saturday’s snacks, each with the word “first” next to it.'], ['UNION ALL', 'Stack the lists.'], ["SELECT snack, 'second' FROM sunday", 'Sunday’s snacks, each with the word “second”.'], ['ORDER BY snack, label;', 'Sort the whole list.']]);

guide('If this, then that',
 '`CASE` lets SQL **choose** what to show. It reads like a sentence: `WHEN` this is true, `THEN` show this, `ELSE` show that. Finish with `END`.',
 'Show “France” for Paris flights and “other” for the rest.',
 [['SELECT code,', 'Show the flight code.'], ["  CASE WHEN city = 'Paris'", 'Is the city Paris?'], ["  THEN 'France'", 'If yes, show “France”.'], ["  ELSE 'other'", 'If no, show “other”.'], ['  END AS country', 'Finish, and call the new column “country”.'], ['FROM flights;', 'The table to look in.']]);
guide('Several bands',
 'You can ask several questions in one `CASE`. SQL goes **from top to bottom** and stops at the first one that is true. So start with the smallest group.',
 'Label planes by size: under 100 seats is “small”, under 130 is “medium”, the rest are “large”.',
 [['SELECT code, seats, CASE', 'Start choosing.'], ["  WHEN seats < 100 THEN 'small'", 'First question. If yes, stop here.'], ["  WHEN seats < 130 THEN 'medium'", 'We only get here if the plane has 100 or more seats.'], ["  ELSE 'large' END AS size", 'Everything that is left.'], ['FROM flights;', 'The table to look in.']]);
guide('Count only some',
 'Here is a neat trick to count only **some** rows. Use `CASE` to give a row 1 if it counts and 0 if it does not. Then `SUM` adds up the ones.',
 'For each city, how many flights were exactly on time?',
 [['SELECT city,', 'Show the city.'], ['  SUM(CASE WHEN delay = 0', 'Was this flight on time?'], ['      THEN 1 ELSE 0 END) AS on_time', 'If yes, add 1. If no, add 0.'], ['FROM flights', 'The table to look in.'], ['GROUP BY city;', 'Make one pile per city.']],
 { steps: [['Each flight gets a 1 or a 0. Then they are added up for each city:', 'SELECT city, code, delay, CASE WHEN delay = 0 THEN 1 ELSE 0 END AS counts_as FROM flights ORDER BY city']] });
guide('Change the type',
 'SQL has two kinds of number: whole numbers (`INTEGER`) and decimals (`REAL`). If you divide two whole numbers, SQL **drops the decimals**, so 80 / 100 gives 0. Use `CAST` to turn one of them into a decimal first.',
 'How many hours late was each flight? Only show late flights.',
 [['SELECT code,', 'Show the flight code.'], ['  CAST(delay AS REAL) / 60 AS hours', 'Turn the delay into a decimal, then divide by 60 minutes.'], ['FROM flights', 'The table to look in.'], ['WHERE delay > 0;', 'Keep only late flights.']],
 { steps: [['Without `CAST`, the decimals are lost:', 'SELECT code, delay, delay / 60 AS hours FROM flights WHERE delay > 0']] });
guide('Safe division',
 'Dividing by 0 is not possible, and many databases stop with an error. `NULLIF(seats, 0)` means "**if seats is 0, make it empty**". Dividing by an empty box gives an empty box, with no error. Then `COALESCE` can fill it.',
 'How many minutes of delay were there for every 100 seats? Show -1 if the plane has no seats.',
 [['SELECT code,', 'Show the flight code.'], ['  COALESCE(', 'Last: if the answer is empty, use the backup.'], ['    100 * delay / NULLIF(seats, 0),', 'First: if seats is 0, make it empty. Then divide.'], ['    -1) AS delay_per_100', 'The backup value is -1.'], ['FROM flights;', 'The table to look in.']],
 { steps: [['Before filling, the flight with no seats is empty:', 'SELECT code, delay, NULLIF(seats, 0) AS safe_seats, 100 * delay / NULLIF(seats, 0) AS answer FROM flights']] });

guide('Compare dates',
 'Dates are written **year-month-day** in quotes, like `\'2025-06-10\'`. A later date counts as bigger, so you can use `>` and `<` just as you do with numbers.',
 'Who checks out before 1 July 2025?',
 [['SELECT guest, check_out FROM bookings', 'The columns to show.'], ["WHERE check_out < '2025-07-01';", 'Keep dates that come before this day.']]);
guide('Pull out the month',
 '`strftime` takes **one part** out of a date. You tell it which part with a code: `\'%Y\'` for year, `\'%m\'` for month, `\'%d\'` for day.',
 'On which day of the month does each guest leave?',
 [['SELECT guest,', 'Show the guest.'], ["  strftime('%d', check_out) AS day", 'Take only the day (`%d`) from the check-out date.'], ['FROM bookings;', 'The table to look in.']]);
guide('Days between',
 'You cannot subtract two dates directly. `julianday` turns a date into a **plain day number**. Then you can subtract: later day minus earlier day.',
 'How many days after 1 May 2025 does each guest arrive?',
 [['SELECT guest,', 'Show the guest.'], ["  julianday(check_in) - julianday('2025-05-01') AS days", 'The arrival day number minus the day number of 1 May.'], ['FROM bookings', 'The table to look in.'], ['ORDER BY days, guest;', 'Smallest first. Ties go by guest.']],
 { steps: [['Dates turned into day numbers:', "SELECT guest, julianday(check_in) AS arrival, julianday('2025-05-01') AS may_1 FROM bookings"]] });
guide('Move a date',
 'The `date` function can **move** a date forwards or backwards. Give it the date, then how far to move, such as `\'+7 days\'` or `\'-7 days\'`.',
 'Send a thank-you card 2 days after each guest leaves.',
 [['SELECT guest,', 'Show the guest.'], ["  date(check_out, '+2 days') AS send_on", 'Start at check-out and move 2 days forwards.'], ['FROM bookings;', 'The table to look in.']]);
guide('Report by month',
 'To make a report for each month, first turn every date into its **month**, such as 2025-06. Then make a pile for each month, as you did with `GROUP BY` before.',
 'How many guests check out in each month?',
 [["SELECT strftime('%Y-%m', check_out) AS month,", 'Turn each date into year and month, and call it “month”.'], ['  COUNT(*) AS guests', 'Count each pile.'], ['FROM bookings', 'The table to look in.'], ['GROUP BY month', 'Make one pile per month.'], ['ORDER BY month;', 'Earliest month first.']],
 { steps: [['Each date turned into its month:', "SELECT guest, check_out, strftime('%Y-%m', check_out) AS month FROM bookings ORDER BY month"]] });

guide('A query as a value',
 'Sometimes you need **one answer before you can ask the real question**. To find balances above average, you first need the average. Put that small query in brackets, and SQL works it out first. This is called a **subquery**.',
 'Which account has the highest balance?',
 [['SELECT id, balance FROM accounts', 'The real question: show accounts...'], ['WHERE balance = (', '...where the balance equals the answer of this small query:'], ['  SELECT MAX(balance) FROM accounts', 'Find the highest balance.'], [');', 'Close the brackets.']],
 { steps: [['SQL runs the small query first:', 'SELECT MAX(balance) FROM accounts'], ['So the real question becomes “where balance = 900”:', 'SELECT id, balance FROM accounts WHERE balance = 900']] });
guide('A query as a list',
 'A small query can also give you a **list**. Then use `IN` to ask "is this one on the list?".',
 'Which customers have an account with less than 200?',
 [['SELECT name FROM customers', 'The real question: show customers...'], ['WHERE id IN (', '...whose number is on this list:'], ['  SELECT customer_id FROM accounts', 'The customer number of each account...'], ['  WHERE balance < 200', '...with less than 200.'], [');', 'Close the brackets.']],
 { steps: [['The small query makes a list of customer numbers:', 'SELECT customer_id FROM accounts WHERE balance < 200']] });
guide('Does it exist?',
 '`EXISTS` asks a yes-or-no question: "**is there at least one?**" SQL checks it for each customer in turn. `NOT EXISTS` asks "is there none?". The small query uses `SELECT 1` because we only care if a row is found, not what is in it.',
 'Which customers have a savings account?',
 [['SELECT c.name FROM customers c', 'Go through the customers one by one.'], ['WHERE EXISTS (', 'Keep the customer if this finds something:'], ['  SELECT 1 FROM accounts a', 'Look through the accounts...'], ["  WHERE a.customer_id = c.id AND a.kind = 'savings'", '...for one that belongs to this customer and is a savings account.'], [');', 'Close the brackets.']],
 { steps: [['For Gail (customer 1), a row is found, so Gail is kept:', "SELECT * FROM accounts a WHERE a.customer_id = 1 AND a.kind = 'savings'"]] });
guide('A query as a table',
 'The result of a query is a table too. So you can put a query in `FROM` and **ask a question about its result**. Give it a short name after the brackets, such as `t`.',
 'Add up the money for each kind of account. Then find the smallest total.',
 [['SELECT MIN(money) AS smallest', 'Step 2: find the smallest number in that result.'], ['FROM (', 'Use the result of this query as the table:'], ['  SELECT kind, SUM(balance) AS money', 'Step 1: add up each pile, and call the total “money”.'], ['  FROM accounts', 'The table to look in.'], ['  GROUP BY kind', 'Make one pile per kind.'], [') t;', 'Close the brackets and call it “t”.']],
 { steps: [['The query inside makes this table:', 'SELECT kind, SUM(balance) AS money FROM accounts GROUP BY kind']] });
guide('One check per row',
 'Sometimes each row needs its **own** small answer. A savings account should be compared with the average of savings accounts, not of all accounts. So the small query looks at the row being checked. We use two copies of the table: `a` is the row being checked, and `b` is everything we compare it with.',
 'Which accounts have the highest balance of their own customer?',
 [['SELECT a.id, a.customer_id, a.balance', 'What to show.'], ['FROM accounts a', 'Go through the accounts one by one. This one is “a”.'], ['WHERE a.balance = (', 'Keep it if its balance equals:'], ['  SELECT MAX(b.balance) FROM accounts b', 'the highest balance...'], ['  WHERE b.customer_id = a.customer_id', '...among accounts of the same customer.'], [');', 'Close the brackets.']],
 { steps: [['Checking account 1 (customer 1): the highest balance for that customer is', 'SELECT MAX(b.balance) FROM accounts b WHERE b.customer_id = 1'], ['Account 1 has 900, so it is kept. Account 2 has 100, so it is dropped:', 'SELECT id, customer_id, balance FROM accounts WHERE customer_id = 1']] });

guide('Name a step',
 'Queries inside queries are hard to read. `WITH` lets you do the first step at the top, **give it a name**, and then use that name like a table.',
 'Find the posts that start a conversation, then show their text.',
 [['WITH starters AS (', 'Make a step called “starters”:'], ['  SELECT * FROM posts WHERE parent_id IS NULL', 'posts that do not reply to anything.'], [')', 'The step is finished.'], ['SELECT body FROM starters;', 'Now use “starters” like a normal table.']],
 { steps: [['The step called “starters” holds:', 'SELECT * FROM posts WHERE parent_id IS NULL']] });
guide('Join a step',
 'A named step acts like a table, so you can **join** it too. Do the calculating in the step. Then join it to the users, to turn user numbers into names.',
 'Find the most likes each user got on one post, then show it next to their handle.',
 [['WITH best_posts AS (', 'Make a step called “best_posts”:'], ['  SELECT user_id, MAX(likes) AS best', 'the user’s number and their highest likes,'], ['  FROM posts GROUP BY user_id', 'with one pile per user.'], [')', 'The step is finished.'], ['SELECT u.handle, b.best', 'Show the name and the number.'], ['FROM users u', 'Start with the users.'], ['JOIN best_posts b ON b.user_id = u.id;', 'Attach each user’s best result.']],
 { steps: [['The step has numbers, but no names yet:', 'SELECT user_id, MAX(likes) AS best FROM posts GROUP BY user_id']] });
guide('Two steps',
 'You can make **several steps**. Write `WITH` once, then put a comma between the steps. The second step can use the result of the first.',
 'Total the likes for each user, then find the highest total.',
 [['WITH totals AS (', 'Step 1, called “totals”:'], ['  SELECT user_id, SUM(likes) AS total FROM posts GROUP BY user_id', 'add up the likes for each user.'], ['),', 'Step 1 is finished. The comma means another step follows.'], ['best AS (', 'Step 2, called “best”:'], ['  SELECT MAX(total) AS top_total FROM totals', 'the highest number from step 1.'], [')', 'Step 2 is finished. No comma, because it is the last one.'], ['SELECT top_total FROM best;', 'Show the result of step 2.']],
 { steps: [['Step 1 gives:', 'SELECT user_id, SUM(likes) AS total FROM posts GROUP BY user_id']] });
guide('Count with recursion',
 '**Recursive** means "a step that repeats itself". You give it a **starting row** and a **rule to make the next row**. It keeps using the rule until `WHERE` says stop.',
 'Count down from 3 to 1.',
 [['WITH RECURSIVE countdown AS (', 'A repeating step called “countdown”:'], ['  SELECT 3 AS n', 'Start with the number 3.'], ['  UNION ALL', 'Then keep adding rows:'], ['  SELECT n - 1 FROM countdown', 'take the last number and subtract 1,'], ['  WHERE n > 1', 'but only while the last number is above 1. This makes it stop.'], [')', 'The step is finished.'], ['SELECT n FROM countdown;', 'Show all the numbers.']],
 { steps: [['Round 1, the start:', 'SELECT 3 AS n'], ['Round 2, the rule makes 3 - 1:', 'SELECT 3 AS n UNION ALL SELECT 3 - 1'], ['Round 3 makes 2 - 1. Now the last number is 1, so it stops.', 'SELECT 3 AS n UNION ALL SELECT 2 UNION ALL SELECT 1']] });
guide('Follow the thread',
 'Replies can have replies, which can have more replies. A repeating step can follow them all. **Start** with one post. The **rule** is "find posts that reply to something I already found". It stops when there are no more replies.',
 'Show post 5 and every reply under it.',
 [['WITH RECURSIVE chat AS (', 'A repeating step called “chat”:'], ['  SELECT id, body, 0 AS depth FROM posts WHERE id = 5', 'Start with post 5. Its depth is 0.'], ['  UNION ALL', 'Then keep adding rows:'], ['  SELECT p.id, p.body, c.depth + 1 FROM posts p', 'more posts, each one level deeper,'], ['  JOIN chat c ON p.parent_id = c.id', 'that reply to a post we already found.'], [')', 'The step is finished.'], ['SELECT id, body, depth FROM chat ORDER BY depth, id;', 'Show them, top level first.']],
 { steps: [['Round 1, the start:', 'SELECT id, body, 0 AS depth FROM posts WHERE id = 5'], ['Round 2, which posts reply to post 5?', 'SELECT id, body, 1 AS depth FROM posts WHERE parent_id = 5']] });

guide('Number the rows',
 '`GROUP BY` squashes many rows into one. A **window function** does not: it keeps every row and adds a new column beside it. `ROW_NUMBER()` adds 1, 2, 3... and `OVER (ORDER BY ...)` says which row is number 1.',
 'Number the South shop’s months from fewest bikes to most.',
 [['SELECT month, bikes,', 'Show the month and the bikes.'], ['  ROW_NUMBER() OVER (', 'Add a number to each row,'], ['    ORDER BY bikes', 'counting from the smallest number of bikes.'], ['  ) AS place', 'Call the new column “place”.'], ['FROM monthly', 'The table to look in.'], ["WHERE shop = 'South';", 'Only the South shop.']]);
guide('Rank with ties',
 '`RANK()` is like medals in a race. If two people tie for 1st, both get 1, and the next person is **3rd**, not 2nd.',
 'Rank the South shop’s months from most bikes to fewest.',
 [['SELECT month, bikes,', 'Show the month and the bikes.'], ['  RANK() OVER (ORDER BY bikes DESC) AS position', 'Give each row a rank. The most bikes gets 1.'], ['FROM monthly', 'The table to look in.'], ["WHERE shop = 'South';", 'Only the South shop.']]);
guide('A window per group',
 '`PARTITION BY` splits the rows into groups and **starts the counting again** in each group. Think of separate races for each shop. Every row still stays in the result.',
 'In each month, rank the two shops by bikes sold.',
 [['SELECT month, shop, bikes,', 'The columns to show.'], ['  RANK() OVER (', 'Give each row a rank,'], ['    PARTITION BY month', 'starting again at 1 for each month,'], ['    ORDER BY bikes DESC', 'with the most bikes first.'], ['  ) AS position', 'Call it “position”.'], ['FROM monthly;', 'The table to look in.']]);
guide('Running total',
 'A **running total** grows as you go down the list, like the total on a till as each item is scanned. `SUM(...) OVER (ORDER BY ...)` does this: each row shows the sum of everything up to that row.',
 'Show a running total for the North shop.',
 [['SELECT month, bikes,', 'Show the month and its bikes.'], ['  SUM(bikes) OVER (ORDER BY month) AS running_total', 'Add up the bikes from the first month to this one.'], ['FROM monthly', 'The table to look in.'], ["WHERE shop = 'North';", 'Only the North shop. For several shops, add `PARTITION BY` so each one starts from zero.']]);
guide('Look back a row',
 '`LAG` lets a row **look at the row before it**. That is how you compare this month with last month. The first row has nothing before it, so it shows an empty box.',
 'For the North shop, show last month’s bikes next to this month’s.',
 [['SELECT month, bikes,', 'This month’s bikes.'], ['  LAG(bikes) OVER (ORDER BY month) AS last_month', 'The bikes from the row before, in month order.'], ['FROM monthly', 'The table to look in.'], ["WHERE shop = 'North';", 'Only the North shop. To get the change, subtract one from the other.']]);

guide('Add a row',
 'Until now you only **read** data. These last levels **change** it. `INSERT INTO` adds a new row. First list the columns, then give the values **in the same order**.',
 'Add a wooden toy called Robot, with 4 in stock, at a price of 30.',
 [['INSERT INTO toys (toy, kind, stock, price)', 'Add to the toys table, filling these four columns.'], ["VALUES ('Robot', 'wood', 4, 30);", 'One value for each column, in the same order. The `id` is filled in for you.']],
 { after: 'SELECT * FROM toys' });
guide('Change a row',
 '`UPDATE` **changes** rows that are already there. `SET` says what the new value is, and `WHERE` says which rows to change. If you forget `WHERE`, every row changes!',
 'Take 1 away from the stock of every soft toy.',
 [['UPDATE toys', 'Change the toys table.'], ['SET stock = stock - 1', 'The new stock is the old stock minus 1.'], ["WHERE kind = 'soft';", 'Only for soft toys.']],
 { after: 'SELECT * FROM toys' });
guide('Remove rows',
 '`DELETE FROM` **removes** rows, and `WHERE` says which ones. There is no undo, so be careful. Without `WHERE`, everything is deleted.',
 'Remove the toys that cost more than 40.',
 [['DELETE FROM toys', 'Remove rows from the toys table...'], ['WHERE price > 40;', '...but only those that cost more than 40.']],
 { steps: [['A good habit: first look at what will be removed.', 'SELECT * FROM toys WHERE price > 40']], after: 'SELECT * FROM toys' });
guide('Build a table',
 '`CREATE TABLE` makes a **new, empty table**. For each column, write its name and what it holds: `INTEGER` for whole numbers or `TEXT` for words. `PRIMARY KEY` means "this number identifies the row". `NOT NULL` means "this box may not be empty".',
 'Make a table for shops, with an id, a city that must be filled in, and a phone number.',
 [['CREATE TABLE shops (', 'Make a table called shops with these columns:'], ['  id INTEGER PRIMARY KEY,', 'a number that identifies each shop,'], ['  city TEXT NOT NULL,', 'a city, which must be filled in,'], ['  phone TEXT', 'a phone number, which may be empty.'], [');', 'Close the brackets.']],
 { after: `SELECT name AS "column", type, CASE "notnull" WHEN 1 THEN 'yes' ELSE 'no' END AS required, CASE pk WHEN 1 THEN 'yes' ELSE 'no' END AS primary_key FROM pragma_table_info('shops')` });
guide('The grand finale',
 'A **view** is a query that you save under a name. Later you can read it like a table, and it always shows the latest data. Write `CREATE VIEW`, a name, `AS`, and then your query. The query itself uses only things you already know.',
 'Save a view that counts the toys of each kind, keeping kinds with more than 1 toy.',
 [['CREATE VIEW kind_counts AS', 'Save the query below as “kind_counts”.'], ['SELECT kind, COUNT(*) AS toys', 'Show the kind and count its pile.'], ['FROM toys', 'The table to look in.'], ['GROUP BY kind', 'Make one pile per kind.'], ['HAVING COUNT(*) > 1;', 'Keep piles with more than 1 toy.']],
 { after: 'SELECT * FROM kind_counts' });
