world('Cricket league', 'Top lists', 'Season stats for the players of a local league.', `
CREATE TABLE players (id INTEGER PRIMARY KEY, name TEXT, team TEXT, runs INTEGER, matches INTEGER);
INSERT INTO players VALUES (1,'Asha','Tigers',420,10),(2,'Bilal','Sharks',510,10),(3,'Chen','Tigers',420,7),
(4,'Devi','Eagles',305,5),(5,'Evan','Sharks',198,6),(6,'Farah','Eagles',610,10),(7,'Gita','Tigers',350,7);`, [
level('Tie-breakers',
 'Sort players by team A to Z. Within each team, put the highest runs first.',
 `SELECT team, name, runs FROM players\nORDER BY {{team::the main sort column}}, {{runs DESC::the sort used inside each team}};`,
 { runs: 'This sorts runs from low to high. We want the highest first.', 'team DESC': 'That goes from Z to A.', name: 'That would sort by player name, not by the column we need.' },
 'First decide the big groups, then the order inside each group.'),
level('Only the top few',
 'Who are the top 3 run scorers? Break ties by name. Show name and runs.',
 `SELECT name, runs FROM players\nORDER BY runs {{DESC::the direction for highest first}}, name\n{{LIMIT::the word that caps the number of rows}} 3;`,
 { ASC: 'Lowest first would give you the *bottom* three.', MAX: '`MAX` finds the single largest value. It does not limit rows.', FIRST: 'This is not how you cap rows here. Use `LIMIT`.' },
 'Sort so the best come first, then set a **limit** on how many rows you keep.'),
level('Skip ahead',
 'Sort players by runs, highest first, with ties sorted by name. Show the name and runs of those in 4th and 5th place.',
 `SELECT name, runs FROM players\nORDER BY runs DESC, name\nLIMIT {{2::how many rows to keep}} {{OFFSET::the word that skips rows}} {{3::how many rows to skip}};`,
 { SKIP: 'It sounds right, but the word is `OFFSET`.', 4: 'Count the players *before* 4th place. There are three to pass over, and two to keep.' },
 'To start at 4th place, how many players must you pass over? And how many do you keep?'),
level('The right order',
 'Among players with at least 10 matches, find the 2 with the most runs.',
 `SELECT name, runs FROM players\n{{WHERE::the part that filters rows}} matches >= 10\n{{ORDER BY::the part that sorts}} runs DESC\n{{LIMIT::the part that cuts the list}} 2;`,
 { HAVING: '`HAVING` filters *groups*, not single rows. Use `WHERE` here.', 'GROUP BY': 'We are not making groups, only sorting.' },
 'Filter, then sort, then cut.'),
level('Sort by a calculation',
 'Show each player’s name and their runs per match as `average`. Put the best average first, and sort ties by name.',
 `SELECT name, runs {{/::the maths sign for "per"}} matches AS {{average::the name for the new column}}\nFROM players\nORDER BY average {{DESC::the direction for best first}}, name;`,
 { '*': 'That multiplies. "Per match" means sharing the runs across matches, so divide.', ASC: 'That puts the lowest average first.', runs: 'That would give the new column a misleading name. The goal asks for `average`.' },
 '"Per" is a clue for division. The name after `AS` must be the one used in `ORDER BY`.')
]);

world('Coffee cart', 'Calculating and text', 'A coffee cart’s order book, with prices in dollars.', `
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer TEXT, drink TEXT, qty INTEGER, price REAL);
INSERT INTO orders VALUES (1,'maya','Latte',2,3.75),(2,'Jon','Espresso',1,2.5),(3,'PRIYA','Mocha',3,4.256),
(4,'Leo','Latte',1,3.75),(5,'Ana','Cold Brew',2,4.128),(6,'Sam','Espresso',2,2.5);`, [
level('Do the maths',
 'For each order, show the drink and its `total` (quantity times price).',
 `SELECT drink, qty {{*::the sign for multiply}} {{price::the cost of one drink}} AS total\nFROM orders;`,
 { '+': 'Adding 2 drinks to a $3.75 price makes no sense. Multiply them.', x: 'SQL does not read the letter x as multiply. Use `*`.', id: 'An order’s `id` is just its number, not a price.' },
 'Two lattes at 3.75 each cost 7.50. Which sign gets you there?'),
level('Round it off',
 'Show each drink and its price rounded to 1 decimal place, as `price`.',
 `SELECT drink, {{ROUND::the function that rounds}}(price, {{1::how many decimals to keep}}) AS price\nFROM orders;`,
 { 2: 'That keeps two decimals. The goal asks for one.', FLOOR: '`FLOOR` always goes down to a whole number and takes one input.', LENGTH: '`LENGTH` counts characters in text.' },
 'The function is named after what it does. Its second input is the number of decimals.'),
level('Glue text together',
 'Build a `label` for each order, like `Latte for Leo`.',
 `SELECT drink {{||::the sign that joins text}} {{' for '::the words in the middle, with spaces}} || customer AS label\nFROM orders;`,
 { '+': 'In SQLite `+` does maths, so text turns into 0. Join text with `||`.', "'for'": 'Without spaces you get "LatteforLeo". Put them inside the quotes.', '&': '`&` works on the bits of numbers. It does not join text.' },
 'Two upright bars act as glue. Remember that spaces only appear if you write them.'),
level('Tidy the case',
 'Show every customer name in lowercase as `customer`, along with their drink.',
 `SELECT {{LOWER::the function for small letters}}({{customer::the column to tidy}}) AS customer, drink\nFROM orders;`,
 { UPPER: 'That shouts every name in capitals.', SMALL: 'There is no `SMALL` function. It is `LOWER`.', drink: 'We need to tidy the customer names, not the drinks.' },
 'Small letters are also called **lower** case.'),
level('How long is it?',
 'Find drinks whose name is longer than 5 characters. List each only once.',
 `SELECT {{DISTINCT::the word that removes repeats}} drink FROM orders\nWHERE {{LENGTH(drink)::the number of characters in the name}} > 5;`,
 { drink: 'This compares the name itself with 5, not its length.', 'COUNT(drink)': '`COUNT` counts rows, not letters, and cannot be used in `WHERE`.', UNIQUE: 'Inside a query, the word is `DISTINCT`.' },
 'Measure the text with a function, then compare that number with 5.')
]);

world('Online store', 'Summary numbers', 'One day of sales from a small web shop.', `
CREATE TABLE sales (id INTEGER PRIMARY KEY, product TEXT, category TEXT, amount INTEGER, coupon TEXT);
INSERT INTO sales VALUES (1,'Desk lamp','home',40,NULL),(2,'Notebook','office',12,'SAVE5'),(3,'Backpack','travel',65,NULL),
(4,'Desk lamp','home',40,'SAVE5'),(5,'Pen set','office',18,NULL),(6,'Mug','home',15,'HELLO'),(7,'Notebook','office',12,NULL);`, [
level('Count the rows',
 'How many sales were made? Call the result `total_sales`.',
 `SELECT {{COUNT::the function that counts}}({{*::the sign for "all rows"}}) AS total_sales\nFROM sales;`,
 { SUM: '`SUM` adds up values. To know how many rows there are, count them.', coupon: '`COUNT(coupon)` skips rows where the coupon is `NULL`.', NUMBER: 'There is no `NUMBER` function. Use `COUNT`.' },
 'You are counting, and you want every row included.'),
level('Add it up',
 'How much money came from the `office` category? Call it `revenue`.',
 `SELECT {{SUM::the function that adds values}}({{amount::the column with money}}) AS revenue\nFROM sales\nWHERE category = 'office';`,
 { COUNT: 'That tells you *how many* sales, not how much money.', ADD: 'The adding function is called `SUM`.', id: 'Adding up row numbers gives a meaningless total.' },
 'The result of adding numbers is called a **sum**.'),
level('The average',
 'What is the average amount of a `home` sale, rounded to 2 decimals? Call it `average`.',
 `SELECT {{ROUND::the function that rounds}}({{AVG(amount)::the average of the amounts}}, 2) AS average\nFROM sales\nWHERE category = 'home';`,
 { 'MEAN(amount)': 'The usual SQL name is `AVG`, short for average.', 'SUM(amount)': 'That is the total, not the average.', COUNT: '`COUNT` would not round anything.' },
 'One function goes inside another. The inner one runs first.'),
level('Highest and lowest',
 'Find the smallest and largest sale, as `lowest` and `highest`.',
 `SELECT {{MIN::the function for the smallest value}}(amount) AS lowest,\n       {{MAX::the function for the largest value}}(amount) AS highest\nFROM sales;`,
 { TOP: '`TOP` is how SQL Server limits rows. It is not a function for the largest value.', LIMIT: '`LIMIT` cuts rows. It does not find a value.' },
 'Both functions have three letters: short for minimum and maximum.'),
level('Count different values',
 'How many different products were sold? Call it `products`.',
 `SELECT COUNT({{DISTINCT::the word that ignores repeats}} {{product::the column to count}}) AS products\nFROM sales;`,
 { ALL: '`ALL` counts the repeats too, giving 7.', category: 'That counts the different *categories*.', UNIQUE: 'It must be `DISTINCT`.' },
 'The Notebook sold twice but is one product. Which word removes repeats?')
]);

world('Fitness studio', 'Grouping', 'Every workout your gym’s members logged this week.', `
CREATE TABLE workouts (id INTEGER PRIMARY KEY, member TEXT, activity TEXT, minutes INTEGER, day TEXT);
INSERT INTO workouts VALUES (1,'Ali','run',30,'Mon'),(2,'Bea','yoga',60,'Mon'),(3,'Ali','swim',45,'Tue'),(4,'Cam','run',20,'Tue'),
(5,'Bea','yoga',50,'Wed'),(6,'Ali','run',35,'Thu'),(7,'Dee','swim',40,'Thu'),(8,'Bea','run',25,'Fri'),(9,'Cam','run',30,'Fri');`, [
level('One row per group',
 'How many workouts were logged for each activity? Call the count `sessions`.',
 `SELECT {{activity::the column that names each pile}}, COUNT(*) AS sessions\nFROM workouts\n{{GROUP BY::the words that make piles}} activity;`,
 { 'ORDER BY': 'That sorts, but does not make piles, so you get a single count for everything.', 'SPLIT BY': 'SQL calls this `GROUP BY`.', member: 'The piles are made by activity, so show the activity.' },
 'The words "for **each** activity" are a strong clue that you need groups.'),
level('Totals per group',
 'Show each member’s total minutes as `total`, with the most active first.',
 `SELECT member, {{SUM::the function that adds values}}(minutes) AS total\nFROM workouts\nGROUP BY {{member::one pile per person}}\nORDER BY {{total::the column to sort on}} DESC;`,
 { COUNT: 'That counts workouts, not minutes.', activity: 'That makes one pile per activity instead of per member.' },
 '"Each member" tells you how to group, and "total minutes" tells you what to add.'),
level('Groups within groups',
 'For each member and activity, count the sessions as `times`.',
 `SELECT member, activity, {{COUNT(*)::the number of rows in each pile}} AS times\nFROM workouts\nGROUP BY {{member, activity::both grouping columns}};`,
 { member: 'Ali runs and swims, but this squashes both into one row.', 'member AND activity': 'Separate grouping columns with a comma, not `AND`.', 'SUM(minutes)': 'That adds minutes. The goal asks how many times.' },
 'Each different pair of member and activity needs its own row.'),
level('Filter the groups',
 'Which members logged 3 or more workouts? Show the member and `sessions`.',
 `SELECT member, COUNT(*) AS sessions\nFROM workouts\nGROUP BY member\n{{HAVING::the word that filters groups}} {{COUNT(*)::the size of each group}} >= 3;`,
 { WHERE: '`WHERE` runs before groups exist, and cannot come after `GROUP BY`.', minutes: 'That checks a single workout’s minutes, not the number of workouts.', AND: '`AND` needs a test before it to join on to.' },
 'You need a filter that runs **after** the piles are made.'),
level('Before and after',
 'Counting only runs, which members ran 50 minutes or more in total? Call it `run_minutes`.',
 `SELECT member, SUM(minutes) AS run_minutes\nFROM workouts\n{{WHERE::the filter for single rows}} activity = 'run'\n{{GROUP BY::the words that make piles}} member\n{{HAVING::the filter for finished groups}} SUM(minutes) >= 50;`,
 { 'ORDER BY': 'That sorts the rows instead of making groups.', AND: '`AND` can only follow another test.' },
 'Remove other activities first, then make piles, then check each pile’s total.')
]);

world('Sunny school', 'Joining two tables', 'Students and clubs live in separate tables. `club_id` links them.', `
CREATE TABLE clubs (id INTEGER PRIMARY KEY, club TEXT, room TEXT);
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, grade INTEGER, club_id INTEGER);
INSERT INTO clubs VALUES (1,'Chess','R12'),(2,'Drama','Hall'),(3,'Robotics','Lab');
INSERT INTO students VALUES (1,'Aarav',7,3),(2,'Bella',8,1),(3,'Chidi',7,1),(4,'Dana',9,2),(5,'Eli',8,3),(6,'Fen',9,3);`, [
level('Your first join',
 'Show each student’s name next to their club.',
 `SELECT name, club\nFROM students\n{{JOIN::the word that connects a second table}} clubs\n  {{ON::the word that introduces the matching rule}} students.club_id = clubs.id;`,
 { AND: '`AND` links two tests. To connect a table, use `JOIN`.', WITH: '`WITH` starts a named subquery, which comes much later.', MERGE: '`MERGE` changes data in some databases. To read two tables together, use `JOIN`.' },
 'You are **joining** a table, matched **on** a pair of columns.'),
level('Find the link',
 'Show each student’s name and the room their club meets in.',
 `SELECT name, room\nFROM students\nJOIN clubs ON {{students.club_id::the column pointing at a club}} = {{clubs.id::the column it points to}};`,
 { 'students.id': 'That is the student’s own number. Matching it to a club’s number pairs unrelated rows.', 'clubs.club': 'That is the club’s *name*, but `club_id` stores a number.', 'students.grade': 'A grade has nothing to do with which club it is.' },
 'Look for a column whose name ends in `_id`. It stores another table’s `id`.'),
level('Short names',
 'Show student names and clubs, using `s` for students and `c` for clubs.',
 `SELECT {{s.name::the student’s name, using the short form}}, c.club\nFROM students s\nJOIN {{clubs c::the second table with its short name}} ON s.club_id = c.id;`,
 { 'students.name': 'Once a table has an alias, you must use the alias.', clubs: 'The rest of the query uses `c`, but this never defines it.', 'c.name': 'The clubs table has no `name` column. The names belong to students.' },
 'The query uses `s.` and `c.`, so both short names must be set up.'),
level('Join, then filter',
 'Who is in the Robotics club? Show their names and grades.',
 `SELECT s.name, s.grade\nFROM students s\nJOIN clubs c ON {{s.club_id = c.id::the rule that matches students to clubs}}\n{{WHERE::the word that filters rows}} c.club = {{'Robotics'::the club we want}};`,
 { 's.id = c.id': 'This matches student 1 with club 1, which is only a coincidence of numbering.', Robotics: 'Text needs single quotes.', HAVING: '`HAVING` filters groups, and there are none here.' },
 'First match the tables correctly, then keep only one club.'),
level('Join, group, count',
 'How many students are in each club? Show the club and `members`, biggest first, with ties sorted by club.',
 `SELECT c.club, {{COUNT(*)::the number of rows in each group}} AS members\nFROM students s\n{{JOIN::the word that connects a table}} clubs c ON s.club_id = c.id\nGROUP BY {{c.club::one group per club}}\nORDER BY members DESC, c.club;`,
 { 's.name': 'That makes one group per student, so every count is 1.', 'SUM(s.grade)': 'That adds grades together. We want to count students.', 'GROUP BY': 'The grouping comes later. Here you are connecting a table.' },
 '"In **each** club" tells you what to group by.')
]);
