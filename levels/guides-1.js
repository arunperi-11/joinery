/* Lessons for levels 1-50. Every example runs on the tables the learner can see.
   guide(level title, the idea, example question, [[line of SQL, what it does]...], extras)
   extras.steps: [[caption, query]...] shows what the data looks like part-way through. */
guide('Hello, SELECT',
 'A **table** is like a spreadsheet: columns go across, rows go down. To see what is inside, you write a request called a **query**. The simplest query says "show me everything in this table".',
 'Show the names from the pizza table.',
 [['SELECT name', '“Show me the name column.” To see **every** column, write a star `*` instead of a name.'], ['FROM pizzas;', '“Look in the pizzas table.”']]);
guide('Pick a column',
 'You choose which columns to see by writing their names after `SELECT`. The name must be spelled exactly like the heading in the table.',
 'Show only the prices.',
 [['SELECT price', 'The one column you want.'], ['FROM pizzas;', 'The table to look in.']]);
guide('Several columns',
 'Want more than one column? List them with a **comma** between each one, just like a shopping list. They appear in the order you write them.',
 'Show each category, then the name.',
 [['SELECT category, name', 'Two columns, one comma. Category comes first because you wrote it first.'], ['FROM pizzas;', 'The table to look in.']]);
guide('No repeats',
 'Some values appear many times. `DISTINCT` means "show each different value only once".',
 'What different prices are on the menu?',
 [['SELECT DISTINCT price', 'Two pizzas cost 10, but 10 is shown only once.'], ['FROM pizzas;', 'The table to look in.']]);
guide('Rename the output',
 'You can give a column a clearer heading in your result. Write `AS` and then the new heading. It is only a nickname: the real table stays the same.',
 'Show the category column under the heading “type”.',
 [['SELECT category AS type', 'Take category, but call it “type” in the result.'], ['FROM pizzas;', 'The table to look in.']]);

guide('Meet WHERE',
 'So far you got every row. `WHERE` lets you keep only **some** rows. SQL checks the rows one by one and keeps those where your test is true.',
 'Which animal is 25 years old?',
 [['SELECT * FROM animals', 'Start with all the animals.'], ['WHERE age = 25;', 'Keep a row only if its age is 25.']]);
guide('Text needs quotes',
 'When you search for a word, put it in **single quotes**, like `\'tiger\'`. Without quotes, SQL thinks the word is the name of a column. Numbers do not need quotes.',
 'What is the name of the tiger?',
 [['SELECT name FROM animals', 'Show the name column.'], ["WHERE species = 'tiger';", 'Keep rows where species is the word tiger. The quotes say “this is text”.']]);
guide('Greater than',
 '`>` means **more than** and `<` means **less than**. The number itself does not count: "more than 10" does not include 10.',
 'Which animals are younger than 5?',
 [['SELECT name, age FROM animals', 'Show the name and age.'], ['WHERE age < 5;', 'Keep ages below 5. Zed is exactly 5, so Zed is left out.']]);
guide('At most, at least',
 'To **include** the number itself, add an equals sign. `>=` means "this or more". `<=` means "this or less".',
 'Which animals are 10 or older?',
 [['SELECT name, age FROM animals', 'Show the name and age.'], ['WHERE age >= 10;', 'Keep 10 and everything above. Gus is exactly 10, so Gus is included.']]);
guide('Not equal',
 '`<>` means "is **not** this". It keeps every row except the ones that match.',
 'Show every animal that is not a lion.',
 [['SELECT name, species FROM animals', 'Show the name and species.'], ["WHERE species <> 'lion';", 'Drop the lions and keep the rest.']]);

guide('Both must be true',
 'Sometimes one test is not enough. Put `AND` between two tests, and a row must pass **both** of them.',
 'Which dramas were made after 2000?',
 [['SELECT title, year FROM movies', 'Show the title and year.'], ["WHERE genre = 'drama'", 'Test 1: it is a drama.'], ['AND year > 2000;', 'Test 2: it is newer than 2000. Moon Harbour is a drama but too old, so it is dropped.']]);
guide('Either will do',
 '`OR` keeps a row if **at least one** test is true. Write both tests in full, even if they use the same column.',
 'Show films that are sci-fi, or that are rated 9.',
 [['SELECT title, genre, rating FROM movies', 'The columns to show.'], ["WHERE genre = 'sci-fi'", 'Test 1: it is sci-fi.'], ['OR rating = 9;', 'Test 2: it is rated 9. Passing just one test is enough.']]);
guide('Turn it around',
 '`NOT` flips a test. "NOT drama" keeps everything that is **not** a drama.',
 'Show every film except the thrillers.',
 [['SELECT title, genre FROM movies', 'The columns to show.'], ["WHERE NOT genre = 'thriller';", 'The test finds thrillers. `NOT` flips it, so thrillers are dropped.']]);
guide('Brackets matter',
 'When you mix `AND` with `OR`, SQL does the `AND` part first. That can surprise you. Put **brackets** around the tests that belong together, and SQL will do those first.',
 'Find thrillers or sci-fi films rated 8 or more.',
 [['SELECT title, genre, rating FROM movies', 'The columns to show.'], ["WHERE (genre = 'thriller' OR genre = 'sci-fi')", 'First: is it one of these two genres? The brackets keep this as one question.'], ['AND rating >= 8;', 'Then: is it rated 8 or more? This now applies to both genres.']]);
guide('In between',
 '`BETWEEN` checks if a value is inside a range. **Both ends count**, so "between 7 and 8" includes 7 and 8.',
 'Which films are rated from 7 to 8?',
 [['SELECT title, rating FROM movies', 'The columns to show.'], ['WHERE rating BETWEEN 7 AND 8;', 'The lowest value, then `AND`, then the highest value.']]);

guide('Match a list',
 'To check for several values, you could write many `OR`s. `IN` is shorter: give it a **list in brackets**, and it keeps rows that match any item.',
 'Show books on shelves A1 or B1.',
 [['SELECT title, shelf FROM books', 'The columns to show.'], ["WHERE shelf IN ('A1', 'B1');", 'Is the shelf one of these? Items are separated by a comma.']]);
guide('Not on the list',
 '`NOT IN` is the opposite: it keeps rows that match **nothing** on the list.',
 'Show books that are not by Mira Sen or Ana Ruiz.',
 [['SELECT title, author FROM books', 'The columns to show.'], ["WHERE author NOT IN ('Mira Sen', 'Ana Ruiz');", 'If the author is on this list, drop the book.']]);
guide('Starts with',
 'Sometimes you know only part of the text. `LIKE` searches by pattern, and `%` means "**anything can go here**". So `\'S%\'` means "S, then anything".',
 'Find authors whose name starts with “A”.',
 [['SELECT title, author FROM books', 'The columns to show.'], ["WHERE author LIKE 'A%';", 'An A first, then anything after it.']]);
guide('Contains',
 'To find a word **anywhere** in the text, put `%` on both sides. It means "anything before, and anything after".',
 'Find authors with “en” somewhere in their name.',
 [['SELECT title, author FROM books', 'The columns to show.'], ["WHERE author LIKE '%en%';", 'Anything, then “en”, then anything. It matches Mira S**en** and K**en**ji.']]);
guide('One character',
 '`%` can stand for any number of letters. An underscore `_` is stricter: it stands for **exactly one** letter or number.',
 'Find shelves that are one letter followed by the number 2.',
 [['SELECT title, shelf FROM books', 'The columns to show.'], ["WHERE shelf LIKE '_2';", 'One character, then a 2. A12 has two characters before the 2, so it does not match.']]);

guide('The missing value',
 'An empty box in a table is called `NULL`. It means "we do not know". You cannot use `=` with it, because nothing is equal to an unknown. Write `IS NULL` instead.',
 'Which mission has no launch year yet?',
 [['SELECT name FROM missions', 'Show the mission name.'], ['WHERE launch_year IS NULL;', 'Keep rows where the launch year box is empty.']]);
guide('Has a value',
 '`IS NOT NULL` is the opposite: keep the rows where the box **is filled in**.',
 'Which missions have a pilot?',
 [['SELECT name, pilot FROM missions', 'The columns to show.'], ['WHERE pilot IS NOT NULL;', 'Keep rows where the pilot box is filled in.']]);
guide('Fill the gaps',
 '`COALESCE` (say "ko-uh-LESS") fills empty boxes. You give it a column and a **backup value**. If the column is empty, you see the backup instead.',
 'Show the launch year, or 0 if it is not known.',
 [['SELECT name,', 'Show the mission name.'], ['  COALESCE(launch_year, 0) AS launch_year', 'Use the launch year. If it is empty, use 0. Then keep the heading “launch_year”.'], ['FROM missions;', 'The table to look in.']]);
guide('Put in order',
 '`ORDER BY` **sorts** your result. Numbers go from small to large, and words go from A to Z.',
 'List missions from A to Z.',
 [['SELECT name, crew FROM missions', 'The columns to show.'], ['ORDER BY name;', 'Sort by the name column.']]);
guide('Biggest first',
 'To sort the other way, add `DESC` after the column. It is short for "descending", which means **going down**: large to small, or Z to A.',
 'List missions from the largest crew to the smallest.',
 [['SELECT name, crew FROM missions', 'The columns to show.'], ['ORDER BY crew DESC;', 'Sort by crew, with the biggest at the top.']]);

guide('Tie-breakers',
 'What if two rows have the same value? Give `ORDER BY` a **second column**. SQL sorts by the first column, and uses the second one only to settle ties.',
 'Sort by number of matches, most first. If matches are equal, sort by name.',
 [['SELECT matches, name FROM players', 'The columns to show.'], ['ORDER BY matches DESC, name;', 'First by matches, high to low. Asha, Bilal and Farah all have 10, so they are sorted by name.']]);
guide('Only the top few',
 '`LIMIT 3` means "stop after 3 rows". Sort first, then limit, and you get a **top 3**.',
 'Which 2 players have the fewest runs?',
 [['SELECT name, runs FROM players', 'The columns to show.'], ['ORDER BY runs', 'Lowest runs at the top.'], ['LIMIT 2;', 'Keep only the first 2 rows.']]);
guide('Skip ahead',
 '`OFFSET` **skips** rows from the top before `LIMIT` starts counting. Think of turning to page 2 of a list.',
 'Sort the players by name. Skip the first 2 and show the next 3.',
 [['SELECT name FROM players', 'The column to show.'], ['ORDER BY name', 'Put the names in A to Z order.'], ['LIMIT 3 OFFSET 2;', 'Skip 2 names (Asha and Bilal), then keep 3.']]);
guide('The right order',
 'A query must be written in a fixed order: `SELECT`, `FROM`, `WHERE`, `ORDER BY`, `LIMIT`. Think of it as: pick the table, **filter** it, **sort** it, then **cut** it.',
 'Which player in the Tigers team has the most runs?',
 [['SELECT name, runs FROM players', 'Pick the table and columns.'], ["WHERE team = 'Tigers'", 'Filter: keep only Tigers.'], ['ORDER BY runs DESC, name', 'Sort: most runs first. Ties go by name.'], ['LIMIT 1;', 'Cut: keep only the top row.']]);
guide('Sort by a calculation',
 'You can do maths in `SELECT` and give the answer a name with `AS`. After that, you can **sort by that name**, just like a normal column.',
 'Subtract 100 from each player’s runs, call it “extra”, and sort by it.',
 [['SELECT name, runs - 100 AS extra', 'Do the maths on each row and call the answer “extra”.'], ['FROM players', 'The table to look in.'], ['ORDER BY extra DESC, name;', 'Sort by the new column, highest first. Ties go by name.']]);

guide('Do the maths',
 'SQL is also a calculator: `+` add, `-` subtract, `*` multiply, `/` divide. It does the sum **separately for every row**.',
 'What would each drink cost with $1 extra?',
 [['SELECT drink, price + 1 AS new_price', 'Take the price in each row, add 1, and call it “new_price”.'], ['FROM orders;', 'The table to look in.']]);
guide('Round it off',
 'Long decimals are hard to read. `ROUND` shortens them. Give it the number, then **how many decimals** to keep.',
 'Show prices with 2 decimals.',
 [['SELECT drink, ROUND(price, 2) AS price', 'Keep 2 decimals, so 4.128 becomes 4.13.'], ['FROM orders;', 'The table to look in.']]);
guide('Glue text together',
 'Two upright bars `||` work like **glue** for text. You can glue columns and your own words. Put your own words in quotes, and include any spaces you need.',
 'Make a label like “Leo: Latte”.',
 [["SELECT customer || ': ' || drink AS label", 'Glue three pieces: the customer, then a colon and a space, then the drink.'], ['FROM orders;', 'The table to look in.']]);
guide('Tidy the case',
 'People type names in different ways: “maya”, “PRIYA”. `UPPER` turns text into CAPITALS and `LOWER` turns it into small letters, so everything **matches**.',
 'Show every drink in capital letters.',
 [['SELECT UPPER(drink) AS drink', 'Turn each drink name into capitals.'], ['FROM orders;', 'The table to look in.']]);
guide('How long is it?',
 '`LENGTH` **counts the letters** in a piece of text. Spaces count too. You can use that number in a test.',
 'Which customers have a name with exactly 3 letters?',
 [['SELECT customer FROM orders', 'The column to show.'], ['WHERE LENGTH(customer) = 3;', 'Count the letters in the name, and keep the row if there are 3.']]);

guide('Count the rows',
 'Until now, you got a list of rows. These next functions give you **one answer about many rows**. `COUNT(*)` tells you how many rows there are.',
 'How many sales were in the home category?',
 [['SELECT COUNT(*) AS home_sales', 'Count the rows and call the answer “home_sales”.'], ["FROM sales WHERE category = 'home';", 'Count only the home rows.']],
 { steps: [['These are the rows being counted:', "SELECT * FROM sales WHERE category = 'home'"]] });
guide('Add it up',
 '`COUNT` counts rows. `SUM` **adds the numbers** inside a column. If you use `WHERE`, only the rows that pass are added.',
 'How much money came from home sales?',
 [['SELECT SUM(amount) AS revenue', 'Add up the amounts.'], ["FROM sales WHERE category = 'home';", 'Use only the home rows.']],
 { steps: [['These amounts are added together:', "SELECT product, amount FROM sales WHERE category = 'home'"]] });
guide('The average',
 '`AVG` gives the **average**: add all the numbers, then divide by how many there are. Averages often have long decimals, so put `ROUND` around it.',
 'What is the average of all sales, with 1 decimal?',
 [['SELECT ROUND(AVG(amount), 1) AS average', 'Work from the inside out: first find the average, then round it to 1 decimal.'], ['FROM sales;', 'Use every row.']]);
guide('Highest and lowest',
 '`MIN` finds the **smallest** value and `MAX` finds the **largest**.',
 'What are the smallest and largest office sales?',
 [['SELECT MIN(amount) AS cheapest,', 'The smallest amount.'], ['  MAX(amount) AS dearest', 'The largest amount.'], ["FROM sales WHERE category = 'office';", 'Look only at office sales.']]);
guide('Count different values',
 '`COUNT` normally counts repeats too. Write `DISTINCT` inside the brackets to count each **different** value once.',
 'How many different categories are there?',
 [['SELECT COUNT(DISTINCT category) AS categories', 'List the different categories, then count them.'], ['FROM sales;', 'The table to look in.']],
 { steps: [['These are the different values being counted:', 'SELECT DISTINCT category FROM sales']] });

guide('One row per group',
 'Imagine sorting papers into **piles**. `GROUP BY` makes one pile for each different value. Then `COUNT(*)` counts each pile, and you get one row per pile.',
 'How many workouts did each member do?',
 [['SELECT member, COUNT(*) AS workouts', 'For each pile, show whose it is and how many rows it has.'], ['FROM workouts', 'The table to look in.'], ['GROUP BY member;', 'Make one pile per member.']],
 { steps: [['Put the rows for each member together. You can see the piles:', 'SELECT member, activity, minutes FROM workouts ORDER BY member']] });
guide('Totals per group',
 'Once you have piles, you can do more than count. `SUM` adds up the numbers **in each pile**. The words "for each" in a question usually mean you need `GROUP BY`.',
 'How many minutes were spent on each activity?',
 [['SELECT activity, SUM(minutes) AS total', 'For each pile, show the activity and add up its minutes.'], ['FROM workouts', 'The table to look in.'], ['GROUP BY activity', 'Make one pile per activity.'], ['ORDER BY total DESC;', 'Biggest total first.']],
 { steps: [['The piles, before adding:', 'SELECT activity, minutes FROM workouts ORDER BY activity']] });
guide('Groups within groups',
 'You can make smaller piles by using **two columns**. Each different pair of values gets its own pile.',
 'For each day and activity, how many workouts were there?',
 [['SELECT day, activity, COUNT(*) AS workouts', 'Show both columns, and count each pile.'], ['FROM workouts', 'The table to look in.'], ['GROUP BY day, activity;', 'One pile for each pair, such as “Fri and run”.']],
 { steps: [['Rows with the same pair sit together:', 'SELECT day, activity, member FROM workouts ORDER BY day, activity']] });
guide('Filter the groups',
 'You already know `WHERE`: it filters **rows**. To filter **piles**, use `HAVING`. It comes after `GROUP BY`, when the piles are ready.',
 'Which activities were done more than twice?',
 [['SELECT activity, COUNT(*) AS times', 'Show the activity and its count.'], ['FROM workouts', 'The table to look in.'], ['GROUP BY activity', 'Make one pile per activity.'], ['HAVING COUNT(*) > 2;', 'Keep only piles with more than 2 rows.']],
 { steps: [['Before `HAVING`, every pile is there:', 'SELECT activity, COUNT(*) AS times FROM workouts GROUP BY activity']] });
guide('Before and after',
 'You can filter twice. `WHERE` throws out **rows** first. Then `GROUP BY` makes piles. Then `HAVING` throws out **piles**.',
 'Ignoring yoga, which members did more than 1 workout?',
 [['SELECT member, COUNT(*) AS workouts', 'Show the member and the count.'], ['FROM workouts', 'The table to look in.'], ["WHERE activity <> 'yoga'", 'First: throw out the yoga rows.'], ['GROUP BY member', 'Next: make a pile per member.'], ['HAVING COUNT(*) > 1;', 'Last: keep piles with more than 1 row.']],
 { steps: [['After `WHERE`, yoga is gone:', "SELECT member, activity FROM workouts WHERE activity <> 'yoga' ORDER BY member"], ['After `GROUP BY`, each pile is counted:', "SELECT member, COUNT(*) AS workouts FROM workouts WHERE activity <> 'yoga' GROUP BY member"]] });

guide('Your first join',
 'The students table does not say “Chess”. It only stores the club’s **number**, in `club_id`. To see the club’s name, you must look up that number in the clubs table. `JOIN` does this for every row, and `ON` says which numbers must match.',
 'Show each student’s grade next to their club.',
 [['SELECT grade, club', 'One column from each table.'], ['FROM students', 'Start with the students.'], ['JOIN clubs', 'Bring in the clubs table.'], ['  ON students.club_id = clubs.id;', 'Match a student with the club that has the same number.']],
 { steps: [['After the join, each student row has its club row attached:', 'SELECT students.name, grade, club_id, clubs.id AS clubs_id, club FROM students JOIN clubs ON students.club_id = clubs.id']] });
guide('Find the link',
 'To join two tables, find the column they **share**. One table has an `id`. The other stores that same number in a column ending with `_id`. Write `table.column`, with a dot, to say which table you mean.',
 'Show each student’s name and club.',
 [['SELECT name, club', 'One column from each table.'], ['FROM students', 'Start with the students.'], ['JOIN clubs', 'Bring in the clubs.'], ['  ON clubs.id = students.club_id;', 'The club’s own number must equal the number stored with the student. Either side can go first.']],
 { steps: [['Aarav has `club_id` 3, and club 3 is Robotics. That is the link:', "SELECT name, club_id, clubs.id AS clubs_id, club FROM students JOIN clubs ON clubs.id = students.club_id WHERE name = 'Aarav'"]] });
guide('Short names',
 'Writing full table names again and again is slow. Put a **short name** after the table, such as `students s`. From then on, write `s` instead of `students`.',
 'Show each student’s grade and club room, using short names.',
 [['SELECT s.grade, c.room', '`s.grade` means grade from students. `c.room` means room from clubs.'], ['FROM students s', 'Call the students table “s”.'], ['JOIN clubs c', 'Call the clubs table “c”.'], ['  ON s.club_id = c.id;', 'The same link as before, only shorter.']]);
guide('Join, then filter',
 'After a join, you have one wide table. You can filter it with `WHERE` as usual, using a column from **either table**.',
 'Which students meet in the Hall?',
 [['SELECT s.name', 'Show the student’s name.'], ['FROM students s', 'Start with the students.'], ['JOIN clubs c ON s.club_id = c.id', 'Attach each student’s club.'], ["WHERE c.room = 'Hall';", 'Keep only rows where the room is Hall.']],
 { steps: [['After the join, before the filter:', 'SELECT s.name, c.club, c.room FROM students s JOIN clubs c ON s.club_id = c.id']] });
guide('Join, group, count',
 'This puts two skills together. **First** join the tables into one wide table. **Then** make piles and count them, as you did before.',
 'What is the highest grade in each club?',
 [['SELECT c.club, MAX(s.grade) AS top_grade', 'For each pile, show the club and the highest grade.'], ['FROM students s', 'Start with the students.'], ['JOIN clubs c ON s.club_id = c.id', 'Attach each student’s club.'], ['GROUP BY c.club', 'Make one pile per club.'], ['ORDER BY top_grade DESC, c.club;', 'Highest first. Ties go by club name.']],
 { steps: [['After the join, with each club’s rows together:', 'SELECT c.club, s.name, s.grade FROM students s JOIN clubs c ON s.club_id = c.id ORDER BY c.club']] });
