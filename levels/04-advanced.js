world('Seaside hotel', 'Working with dates', 'Bookings for the season. Dates are stored as year-month-day.', `
CREATE TABLE bookings (id INTEGER PRIMARY KEY, guest TEXT, check_in TEXT, check_out TEXT, price INTEGER);
INSERT INTO bookings VALUES (1,'Hana','2025-05-30','2025-06-02',300),(2,'Igor','2025-06-10','2025-06-17',700),(3,'Jaya','2025-06-28','2025-06-30',240),
(4,'Kofi','2025-07-01','2025-07-05',480),(5,'Lena','2025-07-15','2025-07-16',130);`, [
level('Compare dates',
 'Which guests check in on or after 1 July 2025?',
 `SELECT guest, check_in FROM bookings\nWHERE check_in {{>=::the sign for "on or after"}} {{'2025-07-01'::the date, in SQL format}};`,
 { "'01-07-2025'": 'SQL dates go year first, then month, then day.', '2025-07-01': 'Without quotes this is a sum: 2025 minus 7 minus 1.', '<=': 'That finds check-ins on or *before* the date.', '>': 'That leaves out Kofi, who arrives exactly on 1 July.' },
 '"On or after" includes the day itself. Write the year first.'),
level('Pull out the month',
 'Show each guest and the month they check in, as `month`.',
 `SELECT guest, {{strftime::the function that formats a date}}({{'%m'::the code for month}}, check_in) AS month\nFROM bookings;`,
 { "'%d'": 'That is the day of the month.', "'%Y'": 'That is the year.', ROUND: '`ROUND` is for numbers.' },
 'The code is a percent sign with the first letter of the part you want.'),
level('Days between',
 'How many `nights` does each guest stay? Show the longest stay first, with ties sorted by guest.',
 `SELECT guest,\n  julianday({{check_out::the later date}}) {{-::the sign for "take away"}} julianday({{check_in::the earlier date}}) AS nights\nFROM bookings\nORDER BY nights DESC, guest;`,
 { '+': 'Adding two dates has no useful meaning. Subtract them.', price: 'Price is money, not a date.' },
 'Later date minus earlier date gives a positive number.'),
level('Move a date',
 'Send a reminder 3 days before each check-in. Show the guest and `remind_on`.',
 `SELECT guest, {{date::the function that shifts a date}}({{check_in::the date to start from}}, {{'-3 days'::how far to move, and which way}}) AS remind_on\nFROM bookings;`,
 { "'+3 days'": 'That is 3 days *after* they arrive.', check_out: 'The reminder is about arriving, not leaving.', "'3 days before'": 'SQL does not understand this wording. Use a sign and a number.' },
 'Before means backwards, so which sign do you need?'),
level('Report by month',
 'Show the `income` for each `month` of check-in, written like 2025-06, in date order.',
 `SELECT strftime({{'%Y-%m'::the code for year and month}}, check_in) AS month,\n       {{SUM(price)::the money added up}} AS income\nFROM bookings\nGROUP BY {{month::one group per month}}\nORDER BY month;`,
 { "'%m-%Y'": 'That gives 06-2025. The goal wants the year first.', guest: 'That gives one row per guest.', 'COUNT(price)': 'That counts bookings instead of adding money.' },
 'Join the two date codes with a dash, year first. Then group by that new column.')
]);

world('Pocket bank', 'Queries inside queries', 'Customers and the accounts they hold.', `
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE accounts (id INTEGER PRIMARY KEY, customer_id INTEGER, kind TEXT, balance INTEGER);
INSERT INTO customers VALUES (1,'Gail','Leeds'),(2,'Hugo','York'),(3,'Ines','Leeds'),(4,'Jomo','Bath');
INSERT INTO accounts VALUES (1,1,'savings',900),(2,1,'current',100),(3,2,'current',400),(4,3,'savings',700),(5,3,'current',150),(6,2,'savings',300);`, [
level('A query as a value',
 'Which accounts hold more than the average balance? Show id and balance.',
 `SELECT id, balance FROM accounts\nWHERE balance > ({{SELECT::the word that starts the inner query}} {{AVG(balance)::the average}} FROM {{accounts::the table to average}});`,
 { 'MAX(balance)': 'Nothing is bigger than the largest balance.', customers: 'The customers table has no balances.', WHERE: 'A subquery is a complete query, so it begins with `SELECT`.' },
 'Ask yourself: how would you write a query for the average on its own? Put that in the brackets.'),
level('A query as a list',
 'Name the customers who have a savings account with more than 500.',
 `SELECT name FROM customers\nWHERE id {{IN::the word that checks a list}} (\n  SELECT {{customer_id::the column that identifies the customer}} FROM accounts\n  WHERE kind = 'savings' AND {{balance > 500::the test on the money}}\n);`,
 { '=': '`=` compares with a single value, but this subquery returns several.', id: 'Inside the subquery, that is the *account* number.', 'balance < 500': 'That finds the smaller savings accounts.' },
 'The inner list must contain customer numbers, because it is compared with `customers.id`.'),
level('Does it exist?',
 'Which customers have no account at all?',
 `SELECT c.name FROM customers c\nWHERE {{NOT EXISTS::the words for "there is none"}} (\n  SELECT 1 FROM accounts a WHERE {{a.customer_id::the account’s link to a customer}} = {{c.id::the customer in the outer query}}\n);`,
 { EXISTS: 'That finds customers who *do* have an account.', 'NOT IN': '`NOT IN` needs a value before it, like `id NOT IN (...)`.', 'a.id': 'That is the account’s own number.' },
 'For each customer, look for their accounts. Keep the customer if you find none.'),
level('A query as a table',
 'First total each customer’s balances. Then find the highest total, as `richest`.',
 `SELECT {{MAX(total)::the highest of the totals}} AS richest\nFROM (\n  SELECT customer_id, {{SUM(balance)::all of one customer’s money}} AS total\n  FROM accounts\n  GROUP BY {{customer_id::one group per customer}}\n) t;`,
 { 'MAX(balance)': 'The outer query can only see the columns made by the inner one: `customer_id` and `total`.', kind: 'That totals each kind of account, not each customer.', 'AVG(total)': 'That is the average total, not the highest.' },
 'Solve the inner part first: one total per customer. Then pick the largest.'),
level('One check per row',
 'Find accounts with more than the average for their own kind. Show id, kind and balance.',
 `SELECT a.id, a.kind, a.balance FROM accounts a\nWHERE a.balance > (\n  SELECT {{AVG(b.balance)::the average inside the group}} FROM accounts b\n  WHERE {{b.kind::the kind in the inner copy}} = {{a.kind::the kind of the outer row}}\n);`,
 { 'b.id': 'This compares an account number with a kind, so nothing matches.', 'AVG(a.balance)': 'The average must use the inner copy, `b`.', 'a.customer_id': 'We are comparing within a kind, not within a customer.' },
 'The inner query needs to look only at accounts of the same kind as the outer row.')
]);

world('Chatter', 'Named steps with WITH', 'A small social network: users, posts, and replies to posts.', `
CREATE TABLE users (id INTEGER PRIMARY KEY, handle TEXT);
CREATE TABLE posts (id INTEGER PRIMARY KEY, user_id INTEGER, parent_id INTEGER, body TEXT, likes INTEGER);
INSERT INTO users VALUES (1,'@kit'),(2,'@lou'),(3,'@mo');
INSERT INTO posts VALUES (1,1,NULL,'Hello world',12),(2,2,1,'Welcome!',5),(3,3,1,'Hey Kit',2),(4,1,2,'Thanks Lou',3),(5,2,NULL,'Lunch ideas?',20),(6,3,5,'Noodles',9);`, [
level('Name a step',
 'Make a step called `popular` with posts that have at least 9 likes, then show their text and likes.',
 `{{WITH::the word that starts a named step}} popular {{AS::the word before the brackets}} (\n  SELECT * FROM posts WHERE likes >= 9\n)\nSELECT body, likes FROM {{popular::the step to read from}};`,
 { MAKE: 'SQL has no `MAKE`. Named steps begin with `WITH`.', posts: 'That reads the full table and ignores your step.', IS: 'The name is followed by `AS`.' },
 '**With** popular **as** these rows, select from popular.'),
level('Join a step',
 'Total the likes for each user, then show each handle with its `likes`, highest first.',
 `WITH totals AS (\n  SELECT user_id, {{SUM(likes)::all the likes added up}} AS likes\n  FROM posts GROUP BY {{user_id::one group per user}}\n)\nSELECT u.handle, t.likes\nFROM users u\nJOIN {{totals::the named step}} t ON t.user_id = u.id\nORDER BY t.likes DESC;`,
 { 'COUNT(likes)': 'That counts posts, not likes.', parent_id: 'That groups by the post being replied to.', posts: 'That joins single posts instead of the totals.' },
 'The step does the adding. The main query only attaches the names.'),
level('Two steps',
 'Count the posts per user, find the average of those counts, then show it as `average_posts`.',
 `WITH counts AS (\n  SELECT user_id, COUNT(*) AS n FROM posts GROUP BY user_id\n){{,::the mark between two steps}}\nsummary AS (\n  SELECT {{AVG(n)::the average of the counts}} AS average_posts FROM {{counts::the first step}}\n)\nSELECT average_posts FROM {{summary::the second step}};`,
 { WITH: '`WITH` is written once. After that, steps are separated with a comma.', ';': 'A semicolon ends the whole query too early.', 'AVG(likes)': 'The first step only offers `user_id` and `n`.' },
 'Follow the names: the first step feeds the second, and the second feeds the final line.'),
level('Count with recursion',
 'Create the numbers from 1 to 5 as `n`.',
 `WITH {{RECURSIVE::the word for a step that repeats}} nums AS (\n  SELECT {{1::the starting number}} AS n\n  UNION ALL\n  SELECT {{n + 1::the rule for the next number}} FROM nums WHERE n < 5\n)\nSELECT n FROM nums;`,
 { 0: 'That starts at zero, giving six numbers.', 'n + 2': 'That skips numbers: 1, 3, 5.', REPEAT: 'The keyword is `RECURSIVE`.' },
 'Where does the list start, and how do you get from one number to the next?'),
level('Follow the thread',
 'Show post 1 and every reply under it, at any level, with its `depth` starting from 0. Sort by depth, then id.',
 `WITH RECURSIVE thread AS (\n  SELECT id, body, 0 AS depth FROM posts WHERE {{id = 1::the post to start from}}\n  {{UNION ALL::the words that add the next rows}}\n  SELECT p.id, p.body, {{t.depth + 1::one level deeper}} FROM posts p\n  JOIN thread t ON {{p.parent_id = t.id::the link from a reply to its parent}}\n)\nSELECT id, body, depth FROM thread ORDER BY depth, id;`,
 { 't.depth': 'Every reply would then have the same depth, 0.', 'parent_id = 1': 'That starts from the replies and leaves out the first post.', INTERSECT: 'That would keep only shared rows, so the thread cannot grow.' },
 'A reply’s `parent_id` points to the post above it. Each step goes one level deeper.')
]);

world('Bike shop', 'Window functions', 'Monthly sales for two bike shops.', `
CREATE TABLE monthly (shop TEXT, month TEXT, bikes INTEGER);
INSERT INTO monthly VALUES ('North','2025-01',10),('North','2025-02',14),('North','2025-03',9),('North','2025-04',14),
('South','2025-01',7),('South','2025-02',16),('South','2025-03',12),('South','2025-04',5);`, [
level('Number the rows',
 'For the North shop, number the months from best to worst as `place`. On a tie, the earlier month goes first.',
 `SELECT month, bikes, {{ROW_NUMBER()::the function that numbers rows}} {{OVER::the word that opens the window}} (ORDER BY {{bikes DESC::best sales first}}, month) AS place\nFROM monthly\nWHERE shop = 'North';`,
 { 'MAX(bikes)': 'That finds the highest sales, not a position in the list.', bikes: 'That puts the worst month first.', FROM: '`FROM` names a table. Windows open with `OVER`.' },
 'The function name says what it does. It works **over** a window of rows.'),
level('Rank with ties',
 'Rank the North shop’s months by bikes sold, as `rank`. Ties share a rank, and the next rank is skipped.',
 `SELECT month, bikes, {{RANK()::the function where ties share and then skip}} OVER ({{ORDER BY::the words that set the ranking order}} bikes {{DESC::the direction for best first}}) AS rank\nFROM monthly\nWHERE shop = 'North';`,
 { 'DENSE_RANK()': 'This does not skip after a tie: 1, 1, 2.', 'ROW_NUMBER()': 'This gives tied months different numbers.', ASC: 'This makes the worst month number 1.' },
 'Two months tie for first. Should the next one be 2nd or 3rd?'),
level('A window per group',
 'Rank the months within each shop, best first, as `rank`.',
 `SELECT shop, month, bikes,\n  RANK() OVER ({{PARTITION BY::the words that split the window}} {{shop::one window per shop}} ORDER BY {{bikes DESC::best sales first}}) AS rank\nFROM monthly;`,
 { 'GROUP BY': '`GROUP BY` squashes rows and is not allowed inside a window.', month: 'That compares the shops with each other in each month.', bikes: 'That puts the lowest sales first.' },
 'The ranking should begin again at 1 for each shop.'),
level('Running total',
 'For each shop, show a running total of bikes by month, as `so_far`.',
 `SELECT shop, month,\n  {{SUM(bikes)::the values to add up}} OVER (PARTITION BY {{shop::start again for each shop}} ORDER BY {{month::the order to add in}}) AS so_far\nFROM monthly;`,
 { 'COUNT(bikes)': 'That counts the months so far: 1, 2, 3, 4.', bikes: 'The total should build up in time order, not by size.', 'MAX(bikes)': 'That shows the best month so far, not the total.' },
 'Add bikes, month after month, starting again at each shop.'),
level('Look back a row',
 'For each shop, show how bike sales changed from the month before, as `change`.',
 `SELECT shop, month,\n  bikes {{-::the sign for "take away"}} {{LAG(bikes)::last month’s value}} OVER ({{PARTITION BY shop::a separate window per shop}} ORDER BY month) AS change\nFROM monthly;`,
 { 'LEAD(bikes)': 'That looks at the *next* month.', '+': 'Change is a difference, so subtract.', 'GROUP BY shop': 'Inside a window the words are `PARTITION BY`.' },
 'This month minus last month. Which function lags behind by one row?')
]);

world('Toy workshop', 'Changing data', 'You run the stock room now. These commands change the tables, so the target shows the table afterwards.', `
CREATE TABLE toys (id INTEGER PRIMARY KEY, toy TEXT, kind TEXT, stock INTEGER, price INTEGER);
INSERT INTO toys VALUES (1,'Teddy bear','soft',12,20),(2,'Train set','wood',3,45),(3,'Yo-yo','wood',0,5),(4,'Bunny','soft',7,15),(5,'Kite','outdoor',0,18);`, [
level('Add a row',
 'Add a soft toy called Owl, with 9 in stock, at a price of 14.',
 `{{INSERT INTO::the words that add a row}} toys (toy, kind, stock, price)\n{{VALUES::the word before the new data}} {{('Owl', 'soft', 9, 14)::the new row, in column order}};`,
 { UPDATE: '`UPDATE` changes rows that already exist.', "('soft', 'Owl', 14, 9)": 'The values do not match the column order: toy, kind, stock, price.', SET: '`SET` belongs to `UPDATE`.' },
 'Compare the order of the column names with the order of the values.',
 'SELECT * FROM toys;'),
level('Change a row',
 'Raise the price of all wooden toys (kind `wood`) by 2.',
 `{{UPDATE::the word that changes rows}} toys\n{{SET::the word before the new value}} price = {{price + 2::the old price, plus two}}\nWHERE {{kind = 'wood'::the test for wooden toys}};`,
 { 'INSERT INTO': 'That adds new rows instead of changing old ones.', 2: 'That makes every wooden toy cost exactly 2.', "kind <> 'wood'": 'That raises the price of everything *except* wooden toys.' },
 'The new price is based on the old one, so the column appears on both sides.',
 'SELECT * FROM toys;'),
level('Remove rows',
 'Remove the toys that have none left in stock.',
 `{{DELETE FROM::the words that remove rows}} toys\n{{WHERE::the word that limits what is removed}} stock {{=::the sign for "exactly"}} 0;`,
 { 'DROP TABLE': 'Danger! `DROP TABLE` destroys the whole table, not just some rows.', '>': 'That removes every toy you still have.', REMOVE: 'SQL uses `DELETE`.' },
 'Delete **from** the table, but only **where** nothing is left.',
 'SELECT * FROM toys;'),
level('Build a table',
 'Create a `makers` table with an `id` as the primary key and a `maker` name that is always required. The target shows its structure.',
 `{{CREATE TABLE::the words that build a table}} makers (\n  id INTEGER {{PRIMARY KEY::the rule that identifies each row}},\n  maker {{TEXT::the type for words}} {{NOT NULL::the rule for "must be filled in"}}\n);`,
 { 'MAKE TABLE': 'SQL says `CREATE`.', INTEGER: 'A maker’s name is words, not a whole number.', 'IS NULL': 'That is a test used in `WHERE`, not a rule for a column.' },
 'Create, identify, choose a type, then require a value.',
 `SELECT name AS "column", UPPER(type) AS type, CASE "notnull" WHEN 1 THEN 'yes' ELSE 'no' END AS required, CASE pk WHEN 1 THEN 'yes' ELSE 'no' END AS primary_key FROM pragma_table_info('makers');`),
level('The grand finale',
 'Save a view named `stock_report`: for each kind, the `value` of its stock (stock times price). Keep only kinds worth more than 100. The target shows the view.',
 `{{CREATE VIEW::the words that save a query}} stock_report AS\nSELECT kind, {{SUM(stock * price)::the total worth of the stock}} AS value\nFROM toys\n{{GROUP BY::the words that make piles}} kind\n{{HAVING::the word that filters piles}} SUM(stock * price) > 100;`,
 { 'CREATE TABLE': 'A table would be a frozen copy. A view always shows current data.', 'SUM(stock) * price': 'This picks a single price for the whole group. Multiply on each row first, then add.', WHERE: '`WHERE` cannot test a total. Filter groups with `HAVING`.' },
 'Save the query, total each pile, then keep only the valuable ones.',
 "SELECT (SELECT type FROM sqlite_master WHERE name = 'stock_report') AS saved_as, * FROM stock_report ORDER BY kind;")
]);
