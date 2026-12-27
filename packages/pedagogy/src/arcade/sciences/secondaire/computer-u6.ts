import { fiches } from "../cep/fiches";

export const COMPUTER_U6 = fiches("COMPUTER_SCIENCE", String.raw`
# Data structures and algorithms
@ k01 Lists, stacks and queues
= cs7-lists Arrays and linked lists
i Array: consecutive places of the same type, reached at once by an index; its size is fixed. Linked list: each node holds a value and a pointer to the next node; it grows and shrinks easily.
i Two-dimensional array stored row by row, indexes from 0: address = base + (row * number of columns + column) * size of an element.
O A linked list is kept in seven places: 1 Sih, next 4; 2 Nji, next 0; 3 Kum, next 5; 4 Bih, next 7; 5 Ada, next 1; 6 Zama, next 2; 7 Fon, next 6. The start pointer holds 3, and 0 means the end. | Put the names in the order in which the list is read.
Kum > Ada > Sih > Bih > Fon > Zama > Nji
T Neither structure wins every time. | Sort each statement.
Array :: element number 500 is reached in one calculation ; its size is chosen in advance ; binary search works well on it ; inserting at the front moves all the other elements ; no space is spent on pointers
Linked list :: inserting a node changes only two pointers ; the nodes may be scattered in memory ; to reach the tenth node you pass through nine others ; every element needs extra space for a link ; it can grow as long as memory is free
G Matrix M has 5 rows and 8 columns, indexes from 0, stored row by row from address 100; each element takes 2 bytes. | Set each number.
Number of elements of M => 40 | 0 200 1
Bytes used by M => 80 bytes | 0 200 1
Address of the element in row 0, column 3 => 106 | 100 200 1
Address of the element in row 1, column 0 => 116 | 100 200 1
Address of the element in row 2, column 5 => 142 | 100 200 1
Address of the last element => 178 | 100 200 1
P A mistake in the order of the pointers and half of the list is lost. next(p) is the pointer kept in node p. | Put the instructions in order.
aim: insert node n after node p > next(n) ← next(p) > next(p) ← n > PRINT "inserted"
aim: insert node n at the front > next(n) ← start > start ← n > PRINT "inserted"
aim: delete the node after p > t ← next(p) > next(p) ← next(t) > free t
aim: print all the values > p ← start > WHILE p <> NIL DO > PRINT value(p) > p ← next(p) > ENDWHILE
aim: count the nodes > c ← 0, p ← start > WHILE p <> NIL DO > c ← c + 1, p ← next(p) > ENDWHILE > PRINT c
aim: go to the last node > p ← start > WHILE next(p) <> NIL DO > p ← next(p) > ENDWHILE > PRINT value(p)
= cs7-stacks Stacks, queues and reverse Polish notation
i Stack: last in, first out (LIFO), with PUSH and POP at the top. Queue: first in, first out (FIFO), added at the rear and removed at the front.
i In postfix (reverse Polish) notation the operator follows its operands: 3 4 + means 3 + 4. No brackets are needed, and a stack is enough to work out the value.
T Which one is served first: the newest or the oldest? | Sort each situation.
Stack: LIFO :: the Undo command of a word processor ; the return addresses of nested procedure calls ; plates piled up in a kitchen ; the Back button of a browser ; checking that brackets match
Queue: FIFO :: documents waiting for one printer ; customers at the bank counter ; keys typed while the processor is busy ; ready processes in round robin ; messages waiting to be sent one after another
G A stack receives the operands; each operator pops two of them and pushes the result. | Set the value of each postfix expression.
3 4 + 2 * => 14 | 0 60 1
8 2 3 * - => 2 | 0 60 1
5 1 2 + 4 * + 3 - => 14 | 0 60 1
20 4 / 3 + => 8 | 0 60 1
6 2 - 5 1 + * => 24 | 0 60 1
9 3 - 2 / 7 + => 10 | 0 60 1
R Inorder reading of the tree gives the infix form, postorder reading gives the postfix form. | Match each infix expression with its postfix form.
A + B * C => A B C * +
(A + B) * C => A B + C *
A * B + C => A B * C +
A * (B + C) => A B C + *
(A + B) * (C - D) => A B + C D - *
A - B - C => A B - C -
A - (B - C) => A B C - -
S The operations are carried out from left to right on an empty structure. | On each line, touch what remains at the end.
Stack: push 5, push 8, pop, push 2: {5 and 8} [5 and 2] {8 and 2}
Queue: add 5, add 8, remove, add 2: {5 and 8} {5 and 2} [8 and 2]
Stack: push 1, push 2, push 3, pop, pop: [1] {2} {3}
Queue: add 1, add 2, add 3, remove, remove: {1} {2} [3]
Stack: push 4, pop, push 6, push 7, pop: {4} [6] {7}
Queue: add 4, remove, add 6, add 7, remove: {4} {6} [7]
@ k02 Trees and searching
= cs7-trees Binary trees
i Binary search tree: smaller keys go to the left, larger keys to the right. Inorder (left, root, right) reads the keys in increasing order.
i Preorder: root, left, right. Postorder: left, right, root. A leaf has no child. A tree of n full levels has 2 to the power n, minus 1, nodes.
P The keys 50, 30, 70, 20, 40, 80 are inserted in this order in an empty binary search tree. | Put the keys in the order asked for.
inorder: > 20 > 30 > 40 > 50 > 70 > 80
preorder: > 50 > 30 > 20 > 40 > 70 > 80
postorder: > 20 > 40 > 30 > 80 > 70 > 50
level by level, left to right: > 50 > 30 > 70 > 20 > 40 > 80
right, root, left: > 80 > 70 > 50 > 40 > 30 > 20
path from the root to 40: > 50 > 30 > 40
G Count, or draw the tree on a piece of paper. | Set each number.
Nodes of a binary tree with 4 full levels => 15 nodes | 0 40 1
Leaves of a binary tree with 4 full levels => 8 leaves | 0 40 1
Links between nodes in any tree of 12 nodes => 11 links | 0 40 1
Keys 1, 2, 3, 4, 5 inserted in this order: levels of the search tree => 5 levels | 0 20 1
Keys 3, 1, 5, 2, 4 inserted in this order: levels of the search tree => 3 levels | 0 20 1
Smallest number of levels for a binary tree of 7 nodes => 3 levels | 0 20 1
S Keys are inserted from left to right in an empty binary search tree. | On each line, touch every leaf of the tree.
{50} {30} {70} [20] [40] [80]
{10} {20} {30} [40]
{25} [10] {40} [30] [60]
{8} {3} [1] [6] [10]
{40} {20} [10] {30} [35]
{60} {50} {40} [30] [90]
V A tree may represent a family, a set of folders or a calculation. | Complete each sentence.
The node at the top, which has no parent, is the [root].
A node without any child is a [leaf].
Two nodes with the same parent are [siblings].
A node together with all its descendants forms a [subtree].
The number of levels is linked to the [height] of the tree.
When every insertion goes to the same side, the tree is [unbalanced].
In a tree that represents A + B, the operator is in the root and the [operands] are below it.
+ registers ; packets ; frames
= cs7-searching Linear search, binary search, hashing
i Linear search: any array, at most n comparisons. Binary search: sorted array only; each step halves the part that remains, so 1,000 elements need at most 10 steps.
i Hashing works out the address from the key; two keys with the same address cause a collision.
O Sorted array, indexes 1 to 15: 4, 9, 13, 18, 22, 27, 31, 36, 40, 45, 52, 58, 63, 71, 80. We look for 63 by binary search. | Put the steps in order.
low is 1, high is 15 and the middle element, number 8, is 36 > 63 is larger than 36, so low becomes 9 > The middle element, number 12, is 58 > 63 is larger than 58, so low becomes 13 > The middle element, number 14, is 71 > 63 is smaller than 71, so high becomes 13 > The middle element, number 13, is 63 > The search ends with success at index 13
G One comparison is counted for each element examined. | Set each number.
Linear search in 200 elements, value absent: comparisons => 200 | 0 400 5
Linear search in 31 elements, value in the last place: comparisons => 31 | 0 100 1
Binary search in 31 elements: largest number of steps => 5 steps | 0 40 1
Binary search in 1,000 elements: largest number of steps => 10 steps | 0 40 1
Binary search in 100 elements: largest number of steps => 7 steps | 0 40 1
low = 9 and high = 15: middle index => 12 | 0 40 1
low = 5 and high = 8, with (low + high) DIV 2: middle index => 6 | 0 40 1
V Binary search of x in a sorted array T of n elements, indexes from 1. | Complete each line.
At the beginning: low ← 1, high ← [n]
Go on while elements remain: WHILE low [<=] high AND found = FALSE DO
Look at the middle: mid ← [(low + high) DIV 2]
x is larger than the middle element: low ← [mid + 1]
x is smaller than the middle element: high ← [mid - 1]
x is equal to the middle element: found ← [TRUE]
When the loop ends with found = FALSE, the value is [absent]
+ mid ~ Without the shift by one, the loop could run for ever. ; 0 ; mid * 2
T Which method can be used here? | Sort each situation.
Binary search is possible :: a word in a printed dictionary ; a number in a sorted list of candidates ; a page number in a book ; a date in a diary kept day by day ; a surname in an alphabetical register
Only a linear search will do :: a card in a shuffled pack ; a price in a list written at random ; a paper in a mixed pile ; the owner of a number in a directory sorted by surname ; a name in a list in order of arrival
@ k03 Sorting and recursion
= cs7-sorting Sorting algorithms
i Bubble sort swaps neighbours in the wrong order. Selection sort puts the smallest remaining element in its place. Insertion sort slides each element into the part already sorted. All three take about n * n operations at worst.
i Merge sort and quicksort divide the array: about n * log n operations on average.
B First pass of bubble sort on 7, 3, 9, 2, 8, 5: compare places 1 and 2, then 2 and 3, and so on up to 5 and 6, and swap when the left one is larger. | Raise each bar to the value found in the place after this first pass.
Place 1 = 3
Place 2 = 7
Place 3 = 2
Place 4 = 8
Place 5 = 5
Place 6 = 9
O Insertion sort of 5, 2, 7, 1, 6, 3, 4, 0: one element after another slides to the left into its place. | Put the successive states of the array in order.
5, 2, 7, 1, 6, 3, 4, 0 > 2, 5, 7, 1, 6, 3, 4, 0 > 1, 2, 5, 7, 6, 3, 4, 0 > 1, 2, 5, 6, 7, 3, 4, 0 > 1, 2, 3, 5, 6, 7, 4, 0 > 1, 2, 3, 4, 5, 6, 7, 0 > 0, 1, 2, 3, 4, 5, 6, 7
G Selection sort of n elements makes n * (n - 1) / 2 comparisons. | Set each number.
Comparisons to sort 6 elements by selection => 15 | 0 200 1
Comparisons to sort 12 elements by selection => 66 | 0 200 1
Swaps made by bubble sort on 4, 3, 2, 1 => 6 | 0 40 1
Swaps made by bubble sort on 2, 1, 3, 5, 4 => 2 | 0 40 1
Merging two sorted lists of 4 elements: largest number of comparisons => 7 | 0 40 1
Merge sort of 16 elements: number of times the list is halved to reach 1 => 4 | 0 40 1
R Each algorithm has its own signature. | Match each one with its principle.
Bubble sort => large values rise to the end by swaps of neighbours
Selection sort => looks for the minimum of the rest and puts it in front
Insertion sort => works like a player arranging the cards of a hand
Merge sort => splits in two halves, sorts them, then joins the sorted halves
Quicksort => places a pivot, smaller values on its left, larger ones on its right
Heap sort => takes the largest value again and again from the root of a special tree
= cs7-recursion Recursion and complexity
i A recursive subprogram calls itself. It needs a base case, and each call must come closer to it. Every call is kept on the stack.
i The order of growth tells how the time increases with n: 1, log n, n, n log n, n squared, 2 to the power n.
G F(0) = 1 and F(n) = n * F(n - 1). S(0) = 0 and S(n) = n + S(n - 1). G(a, 0) = a and G(a, b) = G(b, a MOD b). | Set the value returned.
F(4) => 24 | 0 150 1
F(5) => 120 | 0 150 1
S(8) => 36 | 0 150 1
G(48, 18) => 6 | 0 60 1
G(35, 14) => 7 | 0 60 1
Calls of F needed for F(5), the first one included => 6 | 0 60 1
Calls of G needed for G(48, 18), the first one included => 4 | 0 60 1
O From the fastest algorithm to the slowest when n is very large. | Put the orders of growth in order.
constant: 1 > logarithmic: log n > linear: n > n log n > quadratic: n squared > cubic: n to the power 3 > exponential: 2 to the power n > factorial: 1 * 2 * 3 * ... * n
T How does the time grow when the array becomes longer? | Sort each task on an array of n elements.
Constant :: read the element of index 7 ; push a value on a stack ; swap two given elements
Logarithmic :: binary search in a sorted array ; search in a balanced search tree
Linear :: add up all the elements ; find the largest of an unsorted array ; print every element once
Quadratic :: compare every element with every other one ; selection sort ; fill a table of n rows and n columns
S One part of each recursive function is wrong. | Touch it.
Sum from 1 to n: {IF n = 0 RETURN 0} [ELSE RETURN n + Sum(n)]
Factorial of n: [IF n = 0 RETURN 0] {ELSE RETURN n * Fact(n - 1)}
Power of 2: {IF n = 0 RETURN 1} [ELSE RETURN 2 + Pow(n - 1)]
Fibonacci, with F(0) = 0 and F(1) = 1: {IF n < 2 RETURN n} [ELSE RETURN Fib(n - 1) + Fib(n - 1)]
Number of digits of n: {IF n < 10 RETURN 1} [ELSE RETURN Digits(n DIV 10)]
Countdown from n: {IF n = 0 PRINT "Go"} {ELSE PRINT n} [and Countdown(n + 1)]
# Programming
@ k04 From pseudocode to program
= cs7-c A procedural language: C
i In C, every statement ends with a semicolon; = gives a value, == compares; the indexes of an array start at 0.
i for and while test before each turn; do ... while tests after, so its body runs at least once. / between two integers gives a whole quotient and % the remainder.
R Reading a program is as useful as writing one. | Match each line with its role.
#include <stdio.h> => gives access to the input and output functions
int main(void) => the function where the program starts
scanf("%d", &n); => reads an integer from the keyboard
printf("%d", n); => displays the value of an integer
n++; => adds 1 to the variable
return 0; => ends the program and reports success
/* to be checked */ => comment ignored by the compiler
float x; => declares a variable with a decimal part
G The array is declared by int T[5] = {6, 1, 9, 4, 5}; all the other variables are integers. | Set the value asked for.
Value of T[0] + T[4] => 11 | 0 60 1
Value of 17 / 5 => 3 | 0 60 1
Value of 17 % 5 => 2 | 0 60 1
s = 0; for (i = 0; i < 5; i++) s = s + T[i]; Value of s => 25 | 0 60 1
c = 0; for (i = 0; i < 5; i++) if (T[i] % 2 == 1) c++; Value of c => 3 | 0 60 1
n = 40; while (n > 5) n = n / 2; Value of n => 5 | 0 60 1
n = 1; do n = n * 3; while (n < 20); Value of n => 27 | 0 60 1
V The compiler forgives nothing. | Complete each line of C.
Read an integer: scanf("%d", [&n]);
Test equality: if (a [==] b) printf("equal");
Both conditions: if (m >= 0 [&&] m <= 20) printf("valid");
One condition is enough: if (m < 0 [||] m > 20) printf("refused");
Ten turns: for (i = 0; i < 10; [i++]) printf("*");
Repeat after a first turn: do n = n - 1; [while] (n > 0);
A function that returns nothing: [void] line(int n)
+ = ~ A single sign gives a value; it does not compare. ; then ; &&& ~ This operator does not exist.
P The comment says what each piece of code must do. | Put the lines in order.
/* print 1 to 5 */ > int i = 1; > while (i <= 5) { > printf("%d ", i); > i++; > }
/* sum of 1 to 10 */ > int s = 0; > for (int i = 1; i <= 10; i++) > s = s + i; > printf("%d", s);
/* larger of a and b */ > int m = a; > if (m < b) > m = b; > printf("%d", m);
/* swap a and b */ > int t = a; > a = b; > b = t;
/* ask again until the mark is valid */ > do { > scanf("%d", &m); > } > while (m < 0 || 20 < m); > printf("Thank you");
/* function: cube of x */ > int cube(int x) > { > int c = x * x * x; > return c; > }
= cs7-subprograms Subprograms, parameters and paradigms
i Call by value: the subprogram receives a copy; the original does not change. Call by reference: it receives the address and can change the original.
i A function returns a value; a procedure carries out an action. A local variable exists only inside its subprogram.
G Procedure P(a by value, b by reference): a ← a + 1, then b ← b + a. At the start x = 3 and y = 10. | Set each value.
After one call P(x, y): value of x => 3 | 0 60 1
After one call P(x, y): value of y => 14 | 0 60 1
After two calls P(x, y): value of y => 18 | 0 60 1
After one call P(y, x), from x = 3 and y = 10: value of x => 14 | 0 60 1
After one call P(y, x), from x = 3 and y = 10: value of y => 10 | 0 60 1
After one call P(x, x), from x = 3: value of x => 7 | 0 60 1
R Several ways of thinking lead to a program. | Match each paradigm or tool with its idea.
Procedural programming => a sequence of instructions grouped in procedures that change variables
Object-oriented programming => objects unite data and the methods that act on them
Functional programming => everything is an evaluation of functions, without changing variables
Logic programming => facts and rules are given, and the program answers questions
Event-driven programming => code waits for a click or a key and then reacts
Assembler => translates mnemonics into machine code
Linker => joins the object files and the libraries into one program
Debugger => runs a program step by step to find a fault
X Mispa explains classes to her study group in Buea with the example of a bank. | Complete the text.
The class Account is a model; the account of Mispa is an [object], that is one instance of the class.
The number and the balance are [attributes].
Deposit and Withdraw are [methods].
The balance is private: only the methods can change it. This is [encapsulation].
The class SavingsAccount takes over everything from Account and adds a rate: this is [inheritance].
The same call, Display, gives a different result for each class: this is [polymorphism].
+ compilation ; normalisation ; multiplexing
T Syntax is the grammar, semantics is the meaning. A compiler works in stages. | Sort each action under its stage.
Lexical analysis :: cutting the source text into tokens ; removing spaces and comments ; recognising "while" as a reserved word
Syntax analysis :: checking that every bracket is closed ; building the parse tree ; reporting a missing semicolon
Semantic analysis :: checking that a variable has been declared ; refusing to multiply a text by a number ; comparing the types on the two sides of an assignment
Code generation and optimisation :: producing the machine instructions ; choosing the registers ; removing a calculation that is never used
# Databases
@ k05 The SQL language
= cs7-sql Creating and querying tables
i Definition: CREATE, ALTER and DROP change the structure. Manipulation: SELECT, INSERT, UPDATE and DELETE work on the rows. Control: GRANT and REVOKE manage rights.
i Without WHERE, an UPDATE or a DELETE touches every row of the table.
V An agency books bands. The table is Band (BandNo, BandName, Town, Fee). | Complete each command.
Build the table: [CREATE TABLE] Band (BandNo INT PRIMARY KEY, BandName VARCHAR(30));
Add one row: [INSERT INTO] Band VALUES (5, 'Savanna', 'Garoua', 45000);
Raise one fee: UPDATE Band [SET] Fee = 50000 WHERE BandNo = 5;
Remove one band: [DELETE FROM] Band WHERE BandNo = 5;
Add a column: [ALTER TABLE] Band ADD Phone VARCHAR(15);
Allow the clerk to read the table: [GRANT] SELECT ON Band TO clerk;
Remove the table and its structure: [DROP TABLE] Band;
Bands whose name begins with S: SELECT * FROM Band WHERE BandName [LIKE] 'S%';
+ REMOVE ; CHANGE ; BEGINS ~ In SQL, a pattern is tested with LIKE.
P Each keyword announces what comes next. | Put the parts of each command in order.
SELECT BandName, Fee > FROM Band > WHERE Town = 'Buea' > ORDER BY Fee DESC;
UPDATE Band > SET Fee = 60000 > WHERE BandNo = 2 > AND Town = 'Limbe';
INSERT INTO > Band (BandNo, BandName) > VALUES > (7, 'Ndop Stars');
CREATE TABLE Manager ( > MgrNo INT PRIMARY KEY, > MgrName VARCHAR(40) > );
SELECT Town, COUNT(*) > FROM Band > WHERE Fee >= 30000 > GROUP BY Town > HAVING COUNT(*) >= 2 > ORDER BY Town;
DELETE > FROM Band > WHERE Fee IS NULL > OR Fee = 0;
S One part of each command contains an error. Text values must be between quotation marks. | Touch the wrong part.
{SELECT BandName} {FROM Band} [WHERE Town = Buea;]
[SELECT ALL COLUMNS] {FROM Band} {WHERE Fee > 40000;}
{UPDATE Band} [WITH Fee = 50000] {WHERE BandNo = 3;}
{SELECT BandName} [IN Band] {ORDER BY BandName;}
{INSERT INTO Band} [VALUE OF 8, 'Echo';]
{SELECT BandName FROM Band} [SORT BY Fee;]
[DELETE Fee FROM Band] {WHERE BandNo = 4;}: the whole row must go.
T Structure, rows or rights? | Sort each command or need.
Definition (DDL) :: CREATE ; ALTER ; DROP ; add a column for the telephone number ; remove a table for good
Manipulation (DML) :: SELECT ; INSERT ; UPDATE ; DELETE ; correct the fee of one band
Control (DCL) :: GRANT ; REVOKE ; allow a clerk to read a table ; take back the right to delete rows
= cs7-joins Joins, functions and groups
i A join puts together the rows of two tables when the foreign key of one equals the primary key of the other.
i COUNT, SUM, AVG, MAX and MIN summarise rows. GROUP BY makes one result per group; HAVING filters the groups, WHERE filters the rows before grouping.
G BAND (No, Name, Fee): (1, Echo, 40000), (2, Fako, 60000), (3, Grass, 30000), (4, Hills, 50000). BOOKING (Id, BandNo, Bar, Nights): (10, 1, Palm, 2), (11, 2, Reef, 1), (12, 1, Reef, 3), (13, 4, Palm, 1), (14, 1, Moon, 1), (15, 2, Palm, 2). | Set each result.
SELECT COUNT(*) FROM Booking => 6 | 0 40 1
SELECT SUM(Nights) FROM Booking => 10 | 0 40 1
SELECT AVG(Fee) FROM Band => 45000 | 0 100000 1000
SELECT MAX(Nights) FROM Booking WHERE Bar = 'Palm' => 2 | 0 40 1
Rows given by Band JOIN Booking ON No = BandNo => 6 rows | 0 40 1
Rows given by SELECT BandNo, COUNT(*) FROM Booking GROUP BY BandNo => 3 rows | 0 40 1
Same query with HAVING COUNT(*) >= 2 => 2 rows | 0 40 1
B Bookings (band, bar, nights): Echo, Palm, 2. Fako, Reef, 1. Echo, Reef, 3. Hills, Palm, 1. Echo, Moon, 1. Fako, Palm, 2. | Raise each bar to the total number of nights given by SUM(Nights) with GROUP BY.
Echo = 6
Fako = 3
Hills = 1
Palm = 5
Reef = 4
Moon = 1
S Bands: 1 Echo (Buea), 2 Fako (Limbe), 3 Grass (Bamenda), 4 Hills (Buea). Bookings (band, bar): 1 Palm, 2 Reef, 1 Reef, 4 Palm, 1 Moon, 2 Palm. | On each line, touch every name that the query returns.
Bands booked at least once: [Echo] [Fako] {Grass} [Hills]
Bands never booked: {Echo} {Fako} [Grass] {Hills}
Bands of Buea: [Echo] {Fako} {Grass} [Hills]
Bands booked at the Palm: [Echo] [Fako] {Grass} [Hills]
Bands booked at the Reef: [Echo] [Fako] {Grass} {Hills}
Bands with two bookings or more: [Echo] [Fako] {Grass} {Hills}
Bands of Buea booked at the Moon: [Echo] {Fako} {Grass} {Hills}
V Tables: Student (StudentNo, Surname, ClassCode), Class (ClassCode, Room), Mark (StudentNo, Paper, Score). | Complete each query.
Join the two tables: SELECT Surname, Room FROM Student [JOIN] Class ON Student.ClassCode = Class.ClassCode;
Condition of the join: FROM Student JOIN Mark [ON] Student.StudentNo = Mark.StudentNo;
Number of marks: SELECT [COUNT(*)] FROM Mark;
Average score for each student: SELECT StudentNo, AVG(Score) FROM Mark [GROUP BY] StudentNo;
Only averages of 10 or more: GROUP BY StudentNo [HAVING] AVG(Score) >= 10;
Each paper once: SELECT [DISTINCT] Paper FROM Mark;
Best score first: SELECT * FROM Mark [ORDER BY] Score DESC;
+ TOTAL(*) ~ In SQL, rows are counted with COUNT. ; LINK ; ONLY
# Software engineering
@ k06 Developing and managing software
= cs7-testing Life cycle models and testing
i Waterfall: one stage after another. Prototyping and spiral: versions that improve with the user or with the analysis of risks. Agile: short cycles, each delivering something that works.
i White-box testing uses knowledge of the code; black-box testing looks only at inputs and outputs.
T No model suits every project. | Sort each statement.
Waterfall :: each stage is signed off before the next one begins ; suits requirements that are clear and stable ; a mistake in the analysis is discovered very late
Prototyping :: users try an early model of the screens ; helps people who cannot describe what they need ; the first version may be thrown away
Agile :: work is cut into sprints of a few weeks ; a list of tasks is put in order of priority again after each cycle ; a short meeting takes place every day
Spiral :: each loop begins with an analysis of the risks ; suits large and dangerous projects
R In the V-model, each stage of design prepares a stage of testing. | Match each kind of test with its aim.
Unit testing => checks one module on its own
Integration testing => checks that the modules work together
System testing => checks the whole product against its specification
Acceptance testing => lets the customer decide whether the product meets the need
Regression testing => checks that a correction has not broken anything else
Beta testing => lets volunteers outside the company try the product
Stress testing => pushes the system beyond its normal load
G GrossPay(Hours, Rate): 35 hours at the normal rate, then 1.5 times the rate; more than 48 hours is refused. The rate is 1,000 F per hour. | Set each expected output or boundary value.
Hours = 30: gross pay => 30000 F | 0 60000 500
Hours = 35: gross pay => 35000 F | 0 60000 500
Hours = 36: gross pay => 36500 F | 0 60000 500
Hours = 40: gross pay => 42500 F | 0 60000 500
Hours = 48: gross pay => 54500 F | 0 60000 500
Smallest whole number of hours that must be refused => 49 hours | 0 100 1
O A fault is reported in the software of a microfinance office in Bafut. | Put the steps of corrective maintenance in order.
The user reports the fault > The team reproduces the fault with test data > The programmer locates the faulty module > The programmer corrects the module > The module is tested on its own > The whole system is tested again for side effects > The documentation is updated > The new version is installed at the office
= cs7-project Project networks and changeover
i In a project network, the critical path is the longest path. Slack = latest finish - earliest finish; it is zero on the critical path.
i Changeover may be direct, parallel, pilot or phased. Success is judged on time, cost, scope and quality.
B Tasks in weeks: A 2; B 5, after A; C 3, after A; D 4, after B and C; E 4, after C; F 2, after D and E. The project must end as early as possible. | Raise each bar to the latest week by which the task may finish without delaying the project.
A = 2
B = 7
C = 7
D = 11
E = 11
F = 13
G Same project: A 2 weeks; B 5, after A; C 3, after A; D 4, after B and C; E 4, after C; F 2, after D and E. | Set each answer.
Shortest duration of the project => 13 weeks | 0 40 1
Slack of task C => 2 weeks | 0 20 1
Slack of task D => 0 weeks | 0 20 1
Task C takes 3 weeks more than planned. New duration => 14 weeks | 0 40 1
Task B takes 2 weeks less than planned. New duration => 11 weeks | 0 40 1
Task E takes 2 weeks more than planned. New duration => 13 weeks | 0 40 1
V Each organisation chooses its way of moving to the new system. | Complete each sentence.
The hospital runs the old and the new systems side by side for a month: [parallel] changeover.
A chain of shops tries the system in its Kumba shop before the others: [pilot] changeover.
The ministry installs the payroll module this year and the pensions module next year: [phased] changeover.
A small kiosk drops its old notebook on Sunday and uses the program from Monday: [direct] changeover.
A chart that shows tasks as bars on a calendar is a [Gantt] chart.
A diagram of tasks and their dependencies is a [PERT] chart.
The features slowly grow beyond what was agreed: this is [scope] creep.
+ pie ; serial ; binary
S One action in each line would put the project in danger. | Touch it.
{The manager lists the risks}, then [he keeps the list secret from the team].
[The team skips the tests to save a week], although {the budget is respected}.
{The users are trained}, but [the manuals are written for another version].
[The old data are deleted before the new system is checked], while {the server is installed}.
{The customer asks for a change}, and [the programmer adds it without telling anyone].
{A Gantt chart exists}, but [nobody has updated it since the first day].
# Circuits and real numbers
@ k07 Deeper into the machine
= cs7-circuits Adders and other circuits
i Half adder: sum = A XOR B, carry = AB. Full adder: it also adds the carry that comes in. Half subtractor (A - B): difference = A XOR B, borrow = (NOT A)B.
i Combinational circuit: the output depends only on the present inputs. Sequential circuit: it also depends on the past, thanks to a memory such as a flip-flop.
R A computer is built from a few circuits repeated millions of times. | Match each circuit with its function.
Half adder => adds two bits and gives a sum and a carry
Full adder => adds two bits and an incoming carry
Decoder => switches on one output line for each input code
Encoder => gives the code of the input line that is active
Multiplexer => chooses one of several inputs and sends it to one output
Flip-flop => keeps one bit until it is told to change
Register => group of flip-flops that keeps a word
S Each line begins with three bits: A, B and the incoming carry of a full adder. | On each line, touch the pair "carry, sum" obtained.
001: [0, 1] {1, 0} {1, 1}
110: {0, 1} [1, 0] {1, 1}
111: {0, 1} {1, 0} [1, 1]
101: {0, 0} [1, 0] {0, 1}
000: [0, 0] {0, 1} {1, 0}
010: {1, 0} {1, 1} [0, 1]
T Does the circuit remember the past? | Sort each example.
Combinational: no memory :: a half adder ; a decoder ; a multiplexer ; a lamp lit by A AND B ; a priority encoder ; a comparator of two numbers
Sequential: with memory :: a flip-flop ; a counter of cars at a gate ; a shift register ; a traffic light that follows its cycle ; a lock that wants four digits in the right order ; a register of the processor
G Think in powers of 2 and in full adders. | Set each number.
Full adders in a ripple-carry adder for two 8-bit numbers (all stages full) => 8 | 0 40 1
Output lines of a decoder with 3 inputs => 8 lines | 0 40 1
Selection lines of a multiplexer with 16 inputs => 4 lines | 0 40 1
Flip-flops needed to count from 0 to 15 => 4 | 0 40 1
Flip-flops in a register of 32 bits => 32 | 0 64 1
Input lines of an encoder with a 3-bit output => 8 lines | 0 40 1
= cs7-float Fixed point, floating point and errors
i After the binary point, the places are worth 1/2, 1/4, 1/8, 1/16. A floating-point number is mantissa * 2 to the power exponent.
i Normalised, with a two's complement mantissa: it begins with 0.1 when positive and with 1.0 when negative. More bits in the mantissa give more accuracy; more bits in the exponent give a wider range.
G Eight bits: 5 for the mantissa (binary point after the first bit), then 3 for the exponent, both in two's complement. | Set the value in base 10.
Mantissa 01000, exponent 001 => 1 | -20 20 1
Mantissa 01100, exponent 010 => 3 | -20 20 1
Mantissa 01010, exponent 011 => 5 | -20 20 1
Mantissa 01110, exponent 011 => 7 | -20 20 1
Mantissa 10000, exponent 001 => -2 | -20 20 1
Mantissa 10100, exponent 010 => -3 | -20 20 1
Mantissa 01000, exponent 000 => 0.5 | -4 4 0.25
O We want -3.5 with a mantissa of 5 bits and an exponent of 3 bits, both in two's complement. | Put the steps in order.
Write 3.5 in binary: 11.1 > Move the point two places to the left: 0.111 > Note the exponent 2, that is 010 > Write the positive mantissa on 5 bits: 0.1110 > Invert the bits of the mantissa: 1.0001 > Add 1 to the last place of the mantissa: 1.0010 > Join the mantissa and the exponent: 10010 010 > Check: -0.875 * 4 = -3.5
V Fixed point: the bits before the point are worth 4, 2, 1, those after it 1/2, 1/4, 1/8. | Complete with the binary form.
2.5 = [10.1]
2.25 = [10.01]
3.75 = [11.11]
5.125 = [101.001]
6.5 = [110.1]
0.75 = [0.11]
1.375 = [1.011]
+ 10.11 ; 1.11 ; 101.1
T A real number rarely fits exactly in a machine. | Sort each statement.
More bits for the mantissa :: a number is kept with more significant digits ; rounding errors become smaller ; two very close numbers can be told apart
More bits for the exponent :: larger numbers can be written ; numbers closer to zero can be written ; overflow becomes rarer
Error of representation :: 0.1 has no finite binary form ; adding a tiny number to a huge one changes nothing ; the digits that do not fit are cut off ; one third can only be stored approximately
`, { classe: { curriculum: "CM-EN", level: "UPPER_SIXTH" } });
