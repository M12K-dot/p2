import { fiches } from "../cep/fiches";

export const COMPUTER_F4 = fiches("COMPUTER_SCIENCE", String.raw`
# Control structures
@ k01 Choosing and repeating
= cs4-selection Selection: IF and CASE
i IF condition THEN action 1 ELSE action 2 ENDIF: only one of the two actions is done.
i With several levels, the conditions are tested from top to bottom and the first true one wins.
G A bus company in Bafoussam: IF age < 12 THEN fare ← 500 ELSE fare ← 1000 ENDIF. Then: IF bags > 2 THEN fare ← fare + 300 ENDIF. | Set the fare of each traveller.
Age 10, 1 bag => 500 F | 0 2000 100
Age 12, 2 bags => 1000 F | 0 2000 100
Age 9, 3 bags => 800 F | 0 2000 100
Age 45, 5 bags => 1300 F | 0 2000 100
Age 11, 2 bags => 500 F | 0 2000 100
Age 30, 3 bags => 1300 F | 0 2000 100
T IF m < 10 THEN "Fail" ELSE IF m < 14 THEN "Pass" ELSE IF m < 16 THEN "Good" ELSE "Excellent". | Sort each mark m under the word printed.
Fail :: 9.75 ; 4 ; 0 ; 9.99
Pass :: 10 ; 13.5 ; 12 ; 11.25
Good :: 14 ; 15.75 ; 15
Excellent :: 16 ; 19.5 ; 20
V One sign can change the whole algorithm. | Complete each condition or line.
The lift refuses more than 8 people: IF people [>] 8 THEN PRINT "Too many"
Free entry up to and including 5 years: IF age [<=] 5 THEN price ← 0
A pass is given from 10 upwards, 10 included: IF mark [>=] 10 THEN PRINT "Pass"
The door opens only for the code 2580: IF code [=] 2580 THEN PRINT "Open"
A valid mark lies between 0 and 20: IF mark >= 0 [AND] mark <= 20 THEN PRINT "Valid"
Reduction for children and for the elderly: IF age < 12 [OR] age > 65 THEN PRINT "Reduced"
Close the structure that starts with IF: [ENDIF]
+ ← ~ The arrow gives a value, it does not compare. ; NOT ; START
P What is opened must be closed: IF by ENDIF, CASE by ENDCASE. | Put the parts of each algorithm in order.
READ n > IF n MOD 2 = 0 > THEN PRINT "even" > ELSE PRINT "odd" > ENDIF
READ a, b > IF a >= b THEN max ← a > ELSE max ← b > ENDIF > PRINT max
READ stock > IF stock = 0 > THEN PRINT "Order more" > ELSE PRINT "Enough" > ENDIF
READ day > CASE day OF > 1: PRINT "Monday", 2: PRINT "Tuesday" > OTHERWISE PRINT "Another day" > ENDCASE
READ amount > discount ← amount * 5 / 100 > IF discount >= 1000 > THEN discount ← 1000 > ENDIF > PRINT amount - discount
READ age > IF age >= 18 > THEN PRINT "adult" > ELSE PRINT "minor" > ENDIF
= cs4-loops Iteration: FOR, WHILE, REPEAT
i FOR repeats a known number of times. WHILE tests the condition before each turn, so it may run zero times. REPEAT ... UNTIL tests after, so it runs at least once.
i If nothing inside the loop changes the condition, the loop never ends.
G Follow each loop by hand. | Set the final value asked for.
s ← 0, FOR i ← 1 TO 5 DO s ← s + i ENDFOR. Value of s => 15 | 0 60 1
p ← 1, FOR i ← 1 TO 4 DO p ← p * 2 ENDFOR. Value of p => 16 | 0 60 1
n ← 20, WHILE n > 5 DO n ← n - 4 ENDWHILE. Value of n => 4 | 0 60 1
n ← 3, WHILE n > 5 DO n ← n - 4 ENDWHILE. Value of n => 3 | 0 60 1
n ← 3, REPEAT n ← n + 2 UNTIL n > 8. Value of n => 9 | 0 60 1
c ← 0, FOR i ← 3 TO 9 DO c ← c + 1 ENDFOR. Value of c => 7 | 0 60 1
T Do you know the number of turns before you start? | Sort each need under the best loop.
FOR: the number of turns is known :: read the marks of 45 students ; print the 7 times table up to 12 ; add the numbers from 1 to 100 ; print a line 10 times
WHILE: zero turns are possible :: serve customers as long as someone is waiting ; halve a number as long as it is greater than 1 ; read a file as long as it is not finished
REPEAT: at least one turn :: ask for a password until it is right ; show a menu until the user chooses Quit ; throw a die until a six appears ; ask for a mark until it lies between 0 and 20
B Bessong saves money. total ← 100, then FOR week ← 1 TO 6 DO total ← total + 50 * week ENDFOR. In week 1 she adds 50, in week 2 she adds 100, and so on. | Raise each bar to the value of total at the end of the week.
Week 1 = 150
Week 2 = 250
Week 3 = 400
Week 4 = 600
Week 5 = 850
Week 6 = 1150
P Every loop has a beginning, a body and an end. | Put the lines in order.
s ← 0 > FOR i ← 1 TO 10 DO > s ← s + i > ENDFOR > PRINT s
countdown 10, 9 ... 1: n ← 10 > WHILE n >= 1 DO > PRINT n > n ← n - 1 > ENDWHILE > PRINT "Go!"
REPEAT > READ mark > UNTIL mark >= 0 AND mark <= 20 > PRINT mark, " is valid"
to print 32, 16, 8, 4, 2, 1: n ← 64 > WHILE n >= 2 DO > n ← n DIV 2 > PRINT n > ENDWHILE > PRINT "Done"
largest of 30 marks: max ← 0 > FOR i ← 1 TO 30 DO > READ mark > IF mark >= max THEN max ← mark ENDIF > ENDFOR > PRINT max
REPEAT > READ n > double ← n * 2 > PRINT double > UNTIL n = 0 > PRINT "End"
@ k02 Writing and testing code
= cs4-operators Operators and expressions
i DIV gives the whole quotient and MOD the remainder: 17 DIV 5 = 3 and 17 MOD 5 = 2.
i Order: brackets, then NOT; * / DIV MOD; + and -; comparisons; AND; OR.
G MOD is useful for cycles, for even numbers and for giving change. | Set the value of each expression.
17 MOD 5 => 2 | 0 60 1
17 DIV 5 => 3 | 0 60 1
24 MOD 6 => 0 | 0 60 1
7 + 9 DIV 2 => 11 | 0 60 1
(7 + 9) DIV 2 => 8 | 0 60 1
3 * 5 MOD 4 + 1, worked from left to right for * and MOD => 4 | 0 60 1
135 minutes: hours, 135 DIV 60 => 2 | 0 60 1
135 minutes: minutes left, 135 MOD 60 => 15 | 0 60 1
T Take a = 6, b = 9 and ok = TRUE. | Sort each expression by its value.
TRUE :: a < b ; a + b = 15 ; a > 3 AND b > 3 ; a > 7 OR b > 7 ; b MOD 3 = 0 ; NOT (a = b) ; ok OR a > b
FALSE :: a > b ; a = b ; a > 3 AND b > 10 ; a > 7 OR b < 9 ; NOT ok ; a MOD 4 = 0 ; ok AND a = 0
R The same operator is written differently from one language to another; here is pseudocode. | Match each need with the expression.
n is even => n MOD 2 = 0
n is odd => n MOD 2 = 1
n ends with the figure 0 => n MOD 10 = 0
n has exactly two figures => n >= 10 AND n <= 99
n is outside the interval from 10 to 99 => n < 10 OR n > 99
n is different from 0 => n <> 0
Number of tens in n => n DIV 10
S In each row, one element does not fit the type or the rule. | Touch the faulty element.
{age: INTEGER} [age ← "twelve"] {PRINT age}
{CONSTANT PI = 3.14} [PI ← 3] {PRINT PI}
{name: STRING} {READ name} [name ← name - 1]
{price: REAL} [price ← TRUE] {PRINT price}
{found: BOOLEAN} {found ← FALSE} [found ← 25]
{n: INTEGER} [n / 2 ← n] {PRINT n}
{a, b: INTEGER} {READ a, b} [total ← a + b]: this variable was never declared.
= cs4-debug Testing, debugging and dry running
i Syntax error: a rule of the language is broken. Run-time error: the program stops while running. Logic error: it runs but gives a wrong result.
i A dry run follows the program by hand, line by line, in a trace table.
T Three families of mistakes, three ways of finding them. | Sort each error.
Syntax error :: a closing bracket is missing ; PRINT is typed PRNIT ; an IF has no ENDIF ; the quotation marks of a text are not closed
Run-time error :: the program divides by zero ; it opens a file that does not exist ; it runs out of memory ; it reads letters where a number is expected
Logic error :: the average is divided by 2 instead of 3 ; the loop stops one turn too early ; > is used instead of < ; the total is never set back to 0 between two classes
B Dry run: a ← 2, b ← 10. Then, five times in a row, do: a ← a + 3, b ← b - 1. | Raise each bar to the value asked for.
a after turn 1 = 5
a after turn 3 = 11
a after turn 5 = 17
b after turn 1 = 9
b after turn 4 = 6
b after turn 5 = 5
O A program that prints the average of three marks always prints a number that is too large. | Put the debugging steps in order.
Run the program with the marks 9, 12 and 15 > Compare the result, 26, with the expected average, 12 > Fill in a trace table line by line > See that only the third mark was divided by 3 > Add brackets around the sum of the marks > Run the program again with 9, 12 and 15 > Check that the program prints 12 > Test the program with three other marks
S The algorithm should print the sum of the numbers from 1 to n. Each row shows a version with one faulty line. | Touch the faulty line.
{READ n} [s ← 1] {FOR i ← 1 TO n DO s ← s + i ENDFOR} {PRINT s}
{READ n} {s ← 0} [FOR i ← 1 TO n DO s ← i ENDFOR] {PRINT s}
{READ n} {s ← 0} {FOR i ← 1 TO n DO s ← s + i ENDFOR} [PRINT i]
{READ n} {s ← 0} [FOR i ← 2 TO n DO s ← s + i ENDFOR] {PRINT s}
{READ n} {s ← 0} [FOR i ← 1 TO n DO s ← s * i ENDFOR] {PRINT s}
[PRINT n] {s ← 0} {FOR i ← 1 TO n DO s ← s + i ENDFOR} {PRINT s}: n has no value yet.
# Data and logic
@ k03 Number systems and logic gates
= cs4-bases Binary, octal, hexadecimal
i Base 8 uses the digits 0 to 7. Base 16 uses 0 to 9, then A = 10, B = 11, C = 12, D = 13, E = 14, F = 15.
i One octal digit replaces 3 bits; one hexadecimal digit replaces 4 bits. To leave base 10, divide again and again and read the remainders upwards.
O We write 26 in base 2 by successive divisions. | Put the steps in order.
26 divided by 2 is 13, remainder 0 > 13 divided by 2 is 6, remainder 1 > 6 divided by 2 is 3, remainder 0 > 3 divided by 2 is 1, remainder 1 > 1 divided by 2 is 0, remainder 1 > Read the remainders upwards > The answer is 11010 > Check: 16 + 8 + 2 = 26
G Example: 2B in base 16 is 2 * 16 + 11 = 43. | Set the value in base 10.
10111 in base 2 => 23 | 0 200 1
100000 in base 2 => 32 | 0 200 1
17 in base 8 => 15 | 0 200 1
52 in base 8 => 42 | 0 200 1
1C in base 16 => 28 | 0 200 1
A5 in base 16 => 165 | 0 200 1
S Every line is in base 2. Work out the sum before you touch. | Touch the right result.
101 + 11 is {111} [1000] {112}
110 + 110 is [1100] {1010} {220}
1001 + 1 is {1000} {1011} [1010]
111 + 111 is [1110] {1111} {222}
1000 - 1 is {1111} [111] {110}
1010 - 11 is {1001} {101} [111]
R Group the bits from the right: by 3 for octal, by 4 for hexadecimal. | Match each binary number with its short form.
1111 0000 => F0 in base 16
1010 0011 => A3 in base 16
0010 1110 => 2E in base 16
1001 1001 => 99 in base 16
111 000 => 70 in base 8
101 011 => 53 in base 8
010 110 => 26 in base 8
= cs4-gates Logic gates and truth tables
i AND gives 1 only if both inputs are 1. OR gives 1 if at least one input is 1. NOT reverses the input.
i NAND is AND followed by NOT; NOR is OR followed by NOT. XOR gives 1 when the two inputs are different.
S Each pair is A, then B. | On each line, touch every pair for which the gate gives 1.
AND gate: {0 0} {0 1} {1 0} [1 1]
OR gate: {0 0} [0 1] [1 0] [1 1]
XOR gate: {0 0} [0 1] [1 0] {1 1}
NAND gate: [0 0] [0 1] [1 0] {1 1}
NOR gate: [0 0] {0 1} {1 0} {1 1}
A AND NOT B: {0 0} {0 1} [1 0] {1 1}
NOT A OR B: [0 0] [0 1] {1 0} [1 1]
R Turn each safety rule into a gate. | Match each situation with the gate.
The press starts only if both hands are on the buttons => AND
The bell rings if the front door or the back door is opened => OR
The lamp is lit when the daylight sensor gives 0 => NOT
Two switches on a stair: either one changes the lamp => XOR
The alarm is silent only when both guards press => NAND
A green light shows if there is no fault and no smoke => NOR
G Picture the whole truth table, one row for each combination of the inputs. | Set the number of rows.
Truth table of A XOR B: rows where the output is 1 => 2 rows | 0 40 1
Truth table of A AND B AND C: rows where the output is 1 => 1 row | 0 40 1
Truth table of A OR B OR C: rows where the output is 1 => 7 rows | 0 40 1
Truth table of (A AND B) OR C: rows where the output is 1 => 5 rows | 0 40 1
Rows in the truth table of a circuit with 2 inputs => 4 rows | 0 40 1
Rows in the truth table of a circuit with 3 inputs => 8 rows | 0 40 1
Rows in the truth table of a circuit with 4 inputs => 16 rows | 0 40 1
V Read the inputs in the order A, B. | Complete with the name of the gate.
The output is 1 only for the inputs 1, 1: gate [AND].
The output is 0 only for the inputs 0, 0: gate [OR].
The output is 0 only for the inputs 1, 1: gate [NAND].
The output is 1 only for the inputs 0, 0: gate [NOR].
The output is 1 for 0, 1 and for 1, 0 only: gate [XOR].
There is only one input and the output is always its opposite: gate [NOT].
+ ALU ~ The ALU is a part of the processor, built from many gates. ; DIV ; IF
# Using and choosing systems
@ k04 Performance and file sizes
= cs4-performance A faster, better equipped computer
i Hardware helps: more RAM, a solid-state drive, more cores, a good fan. Software helps: fewer programs at start-up, regular updates, a clean disk, no malware.
i Defragmentation puts the pieces of files together on a hard disk with platters. It is useless on an SSD.
T Before you spend money, try what is free. | Sort each way of improving performance.
Software solution :: close the programs that nobody uses ; remove malware ; delete temporary files ; stop programs that open at start-up ; uninstall old games ; update the drivers
Hardware solution :: add a memory module ; replace the hard disk by an SSD ; change the noisy fan ; fit a graphics card ; choose a processor with more cores
V A computer in the staff room of a school in Nkongsamba is slow. | Complete each piece of advice.
The hard disk with platters holds files in many pieces: run a [defragmentation].
Hundreds of temporary files fill the disk: run a [disk cleaner].
Ten large programs are open and the disk is used in place of memory: add [RAM].
The machine takes four minutes to start from its old hard disk: fit an [SSD].
The computer slows down when it gets hot: clean the [fan].
Strange advertisements open by themselves: scan for [malware].
Three-dimensional drawings appear jerkily: fit a [graphics card].
+ scanner ; keyboard ; barcode
S A peripheral must suit the user and the place. | On each line, touch the best choice.
Print 2,000 pages a day in an office: {small inkjet printer} [laser printer] {plotter}
Point on a laptop in a bus: [touchpad] {large mouse} {graphics tablet}
Show a lesson to 80 students: {tablet} {small monitor} [projector]
Print forms with three carbon copies: {laser printer} [impact printer] {3D printer}
Read answer sheets of 5,000 candidates: {webcam} [OMR reader] {microphone}
Listen without disturbing the library: {loudspeaker} {projector} [headphones]
Check the temperature of a hatchery: [sensor] {scanner} {joystick}
B Time to start, in seconds, for a school computer. At the beginning: 160. After removing malware: 40 less. After closing the start-up programs: three quarters of the time before. After adding RAM: 10 less. After fitting an SSD: a quarter of the time before. The new laptop of the principal: half the time obtained with the SSD. | Raise each bar to the starting time.
At first = 160
No malware = 120
Fewer programs = 90
More RAM = 80
With SSD = 20
New laptop = 10
= cs4-storage Calculating the size of files
i Image size in bits = width * height * colour depth. Sound size in bits = samples per second * bits per sample * seconds * channels.
i Divide by 8 for bytes, then by 1,024 for KB, and again for MB. Lossless compression gives back every bit; lossy compression throws some detail away.
G Take 1 KB = 1,024 bytes. | Set each result.
Image of 100 by 80 pixels, 1 bit per pixel: size in bytes => 1000 bytes | 0 4000 50
Image of 40 by 20 pixels, 8 bits per pixel: size in bytes => 800 bytes | 0 4000 50
Image of 64 by 64 pixels, 8 bits per pixel: size in KB => 4 KB | 0 40 1
Text of 5,120 characters, 1 byte each: size in KB => 5 KB | 0 40 1
Number of colours with 4 bits per pixel => 16 | 0 64 1
Number of colours with 8 bits per pixel => 256 | 0 512 8
Sound: 8,000 samples per second, 8 bits each, 2 seconds, one channel => 16000 bytes | 0 20000 500
T A compressed file saves space, but at what cost? | Sort each statement or file.
Lossless compression :: the original comes back exactly ; suitable for a text or a program ; .zip ; .png
Lossy compression :: details that we hardly notice are removed ; suitable for a holiday video ; .mp3 ; .jpg
No compression :: every pixel is written in full ; .bmp ; every sample of the recorded sound is kept, as in a plain .wav file
O You want to know the size of a picture in kilobytes. | Put the steps in order.
Read the width and the height in pixels > Multiply the width by the height > The product is the number of pixels > Multiply the number of pixels by the colour depth > The product is the size in bits > Divide the size in bits by 8 > The quotient is the size in bytes > Divide the size in bytes by 1,024
V A choice of quality is a choice of size. | Complete each sentence.
More pixels for the same picture: the [resolution] is higher.
More bits for each pixel: the [colour depth] is greater.
More measurements of the sound in each second: the [sampling rate] is higher.
More pictures in each second of a video: the [frame rate] is higher.
Two different sounds for the left and the right ears: the recording is [stereo].
The number of bits used for one second of sound or video is the [bit rate].
+ brightness ; magnetic ; volume ~ It changes how loud the sound is, not the size of the file.
@ k05 Powerful spreadsheets
= cs4-references Cell references and the IF function
i When a formula is copied, a relative reference changes (B2 becomes B3 one row down). The sign $ fixes what follows it: $F$1 never changes.
i =IF(condition, result if true, result if false)
R A formula typed in row 2 is copied down the same column to row 6. | Match each formula with its copy in row 6.
=B2*C2 => =B6*C6
=B2*$F$1 => =B6*$F$1
=$F$1+10 => =$F$1+10
=B$1*C2 => =B$1*C6
=SUM(B$2:B2) => =SUM(B$2:B6)
=C2/C$9 => =C6/C$9
=$B2-C2 => =$B6-C6
S A formula in C3 is copied one column to the right, into D3. | On each line, touch the formula obtained in D3.
From =A3+B3: {=A3+B3} [=B3+C3] {=A4+B4}
From =$A3*2: [=$A3*2] {=$B3*2} {=B3*2}
From =A$1+A3: {=A$1+A3} {=A$2+A4} [=B$1+B3]
From =$A$1/B3: {=$B$1/C3} [=$A$1/C3] {=$A$1/B3}
From =B3-1: {=B4-1} {=B3-2} [=C3-1]
From =SUM(A1:A3): [=SUM(B1:B3)] {=SUM(A2:A4)} {=SUM(A1:B3)}
G A2 holds 15, B2 holds 4 and C2 holds 0. | Set the number shown by each formula.
=IF(A2>=10,1,0) => 1 | 0 100 1
=IF(A2<B2,50,20) => 20 | 0 100 1
=IF(C2=0,A2+B2,A2) => 19 | 0 100 1
=IF(AND(A2>10,B2>5),7,3) => 3 | 0 100 1
=IF(OR(A2>10,B2>5),7,3) => 7 | 0 100 1
=IF(A2>20,1,IF(A2>10,2,3)) => 2 | 0 100 1
=A2*IF(B2=4,2,1) => 30 | 0 100 1
V The marks out of 20 are in B2 to B31. The class average is in B33. Cell F1 holds the rate of a tax. | Complete each formula.
Write Pass from 10 upwards, if not Fail: =IF(B2[>=]10,"Pass","Fail")
Write Above if the mark beats the average, in a formula to be copied down: =IF(B2>[$B$33],"Above","Below")
Average of the 30 marks: =AVERAGE([B2:B31])
Tax on the price in C2, in a formula to be copied down: =C2*[$F$1]
Best mark: =[MAX](B2:B31)
Give 1 if both marks B2 and C2 reach 10: =IF([AND](B2>=10,C2>=10),1,0)
Number of marks typed: =[COUNT](B2:B31)
+ B33 ~ Without $, this reference would change when the formula is copied. ; F1 ~ Without $, this reference would change when the formula is copied. ; TOTAL
= cs4-conditional COUNTIF, SUMIF, AVERAGEIF
i COUNTIF(range, condition) counts the cells that meet the condition. SUMIF(range, condition, sum range) adds the matching cells of another range.
i A condition with a sign is written between quotation marks: ">=10".
G Rows 2 to 7. Column A, town: Buea, Kumba, Buea, Wum, Kumba, Buea. Column B, bags sold: 10, 20, 30, 5, 15, 20. | Set the result of each formula.
=COUNTIF(A2:A7,"Buea") => 3 | 0 100 1
=SUMIF(A2:A7,"Buea",B2:B7) => 60 | 0 100 1
=SUMIF(A2:A7,"Kumba",B2:B7) => 35 | 0 100 1
=AVERAGEIF(A2:A7,"Buea",B2:B7) => 20 | 0 100 1
=COUNTIF(B2:B7,">=15") => 4 | 0 100 1
=SUM(B2:B7) => 100 | 0 200 1
=COUNTIF(B2:B7,"<10") => 1 | 0 100 1
R Column A holds the sex (F or M), column B the marks and column C the club, for rows 2 to 50. | Match each question with its formula.
How many girls are there? => =COUNTIF(A2:A50,"F")
How many marks are 10 or more? => =COUNTIF(B2:B50,">=10")
What is the average mark of the girls? => =AVERAGEIF(A2:A50,"F",B2:B50)
What is the total of the girls' marks? => =SUMIF(A2:A50,"F",B2:B50)
How many members has the drama club? => =COUNTIF(C2:C50,"Drama")
What is the best mark of all? => =MAX(B2:B50)
What is the average of the whole class? => =AVERAGE(B2:B50)
B Six sales are recorded: fish 300, meat 500, fish 200, eggs 150, meat 100, eggs 250. | Raise each bar to the value given by the formula in words.
Total fish = 500
Total meat = 600
Total eggs = 400
Average meat = 300
Largest sale = 500
Smallest sale = 100
S Each formula is meant to count or add, but one piece is wrong. | Touch the wrong piece.
Count the marks below 10: {=COUNTIF(} {B2:B50,} ["<=10"] {)}
Count the word Yes: {=COUNTIF(} {C2:C50,} ["No"] {)}
Add column B: {=SUM(} [B2;B50] {)}
Average of column D: [=SUM(] {D2:D50} {)}
Count the marks of 16 or more: {=COUNTIF(} {B2:B50,} [">16"] {)}
Largest value of column E: [=MIN(] {E2:E50} {)}
# The connected society
@ k06 Connected objects and the law
= cs4-iot The Internet of Things and the cloud
i An embedded system does one precise job inside a machine. The Internet of Things (IoT) links such systems to the Internet so that they send data and receive orders.
i Cloud services: ready-to-use software (SaaS), a platform for developers (PaaS), rented machines and storage (IaaS).
O A cocoa farmer near Kumba has put sensors in his drying oven. | Put the path of the data in order.
The sensor in the oven measures the humidity > The sensor sends the value to a small controller > The controller sends the value to the cloud by the telephone network > The cloud server records the value > The server compares the value with the limit > The server sends an alert to the farmer's phone > The farmer presses "Fan" on the phone > The order reaches the fan of the oven
T Who looks after what in the cloud? | Sort each service.
Software (SaaS) :: e-mail read in a browser ; an online word processor ; a video meeting site ; an online form
Platform (PaaS) :: a service where a developer uploads code and the provider runs it ; ready-made tools for building an application, without managing servers ; a hosted environment for testing programs
Infrastructure (IaaS) :: virtual machines rented by the hour ; raw storage space rented by a company ; rented servers on which the client installs the operating system
S Sensor or actuator? | On each line, touch the actuator.
{thermometer probe} [water pump] {light cell}
[electric door lock] {fingerprint reader} {camera}
{rain gauge} {movement detector} [alarm siren]
{humidity probe} [heating element] {GPS receiver}
{smoke detector} [sprinkler valve] {gas detector}
[fan motor] {weight sensor} {microphone}
V Convenience has a price. | Complete each sentence.
If the network fails, files kept only in the cloud cannot be [reached].
Files in the cloud can be opened from any [device] with a connection.
The user pays for what he uses, often by the month: this is a [subscription].
The company that owns the servers is the [provider].
A camera protected by the password "admin" is an easy [target] for intruders.
A connected watch collects data on your [health]: find out who can read them.
When demand grows, more servers are added at once: the service is [scalable].
+ painter ; harvest ; paper
= cs4-regulation Laws and regulators of ICT
i In Cameroon, MINPOSTEL is the ministry in charge of telecommunications, the TRB (ART in French) regulates the operators and ANTIC promotes ICT, manages .cm names and watches over the security of networks.
i The law of 21 December 2010 deals with cybersecurity and cybercriminality; that of 23 December 2024 protects personal data.
R Who does what? | Match each body with its role.
MINPOSTEL => prepares the government's policy on posts and telecommunications
TRB (ART) => regulates the telephone operators
ANTIC => manages the .cm names and watches over network security
ITU => United Nations agency for telecommunications
INTERPOL => helps the police forces of many countries to work together
The courts => judge people accused of computer crimes
A telephone operator => sells calls and data to customers
F Laws and institutions, in Cameroon and in the world. | Place each event next to its date.
1865 @ Birth of the body that is now the ITU
1998 @ Cameroon's law on telecommunications creates the TRB
2000 @ Cameroon's law on copyright and neighbouring rights
2002 @ Creation of ANTIC
2010 @ Cameroon's law on cybersecurity and cybercriminality
2014 @ Malabo Convention of the African Union
2024 @ Cameroon's law on the protection of personal data
T The act looks small, but the law has a name for it. | Sort each example.
Illegal access :: opening a doctor's files with a stolen password ; entering a town hall's server at night without permission ; reading a neighbour's mail through her account
Fraud or forgery :: changing the marks in a school's database ; making a false electronic receipt ; using someone's card number to buy a phone
Attack on people :: publishing a private photo without consent ; threatening someone in messages ; spreading a false accusation
Attack on the work of authors :: selling copied films ; putting a singer's album online without permission ; selling pirated programs
X Rose keeps the records of a health centre in Bamenda. | Complete the rules that she follows.
She collects only the data that are [necessary] for the care.
She tells patients why their data are needed and asks for their [consent].
A patient may ask to see the file and have a mistake [corrected].
The files are protected by a password and are not kept for [ever].
Data on health are called [sensitive]: they need special care.
She never [sells] a list of patients to anyone.
+ useless ; printed ; painted
@ k07 Good citizens, healthy users
= cs4-netiquette Netiquette and false information
i Misinformation is false but shared without knowing it. Disinformation is false and spread on purpose to deceive.
i Check: who says it, when, with what proof, and what other independent sources say.
T Intention makes the difference. | Sort each case.
Misinformation: an honest mistake :: Grandmother forwards a false remedy that she believes in ; Joe shares an old photo, thinking it is from today ; Ada repeats a wrong date that she misread ; a fan announces a false score by mistake
Disinformation: a wish to deceive :: a group invents a scandal to ruin a candidate ; a site makes up a shortage to raise its prices ; someone changes a voice recording to accuse a rival ; a fake notice is written to empty a school
Reliable information :: the school publishes its own timetable ; three independent newspapers confirm the event ; the weather service gives its forecast
S Good manners online are the same as in the street. | On each line, touch the message or act that breaks netiquette.
{"I do not agree, here is why."} ["You are stupid."]
["ANSWER ME NOW!!!"] {"Could you answer by Friday, please?"}
{asking before adding a person to a group} [adding 200 strangers to a group]
[forwarding a private message to everyone] {keeping a secret}
{a clear subject line} [an e-mail with no subject and no name]
[thirty messages in one minute] {one complete message}
{thanking the person who helped} [posting a friend's photo without asking]
O A message says that a bridge near Tiko has collapsed. | Put the steps of a careful reader in order.
Receive the alarming message > Do not forward the message yet > Look for the author and the date of the message > Search for the photo of the bridge with a reverse image search > Discover that the photo is five years old and from another country > Read the news published by the local authorities > Conclude that the message is false > Warn the group politely, with the proof
V An emoji or a joke can be misunderstood. | Complete each rule.
A message has no tone of voice: before a joke, think of how it will be [read].
In a formal e-mail to an office, avoid [emojis].
Writing in capitals is felt as [shouting].
Give credit: quote the [source] of the picture you use.
If a discussion becomes heated, wait before you [reply].
Repeated insults online are called [cyberbullying].
Messages sent to thousands of people who did not ask for them are [spam].
+ netball ; software ; dance
= cs4-ergonomics Health at the computer
i Ergonomics fits the work place to the person: top of the screen at eye level, elbows at a right angle, feet flat, wrists straight.
i Repetitive strain injury (RSI) comes from repeating the same small movements. Carpal tunnel syndrome is a pressure on a nerve of the wrist.
R The body complains when the desk is badly arranged. | Match each trouble with its usual cause.
Sore neck => screen placed far too low
Pain in the wrist => typing for hours with bent hands
Dry, tired eyes => staring at the screen without a pause
Lower back pain => chair without any support, sitting bent forward
Headache => reflections of a window on the screen
Bad sleep => bright screen used late in bed
Loss of hearing => loud music in the earphones
G A few figures are worth remembering. | Set each value.
20-20-20 rule: look away every how many minutes? => 20 minutes | 0 60 5
20-20-20 rule: for how many seconds at least? => 20 seconds | 0 60 5
Good angle of the elbows when typing => 90 degrees | 0 180 5 | 2
Four hours of work, a break of 5 minutes at the end of each hour: rest in all => 20 minutes | 0 60 5
Two hours of games a day: hours in one week => 14 hours | 0 40 1
Screen distance of about an arm's length => 60 cm | 0 200 5 | 3
T A good laboratory protects people as well as machines. | Sort each measure by the danger that it reduces.
Eye strain :: place the screen sideways to the window ; enlarge the letters ; look into the distance from time to time ; adjust the brightness to the room
Muscle and back pain :: use an adjustable chair ; put the feet flat or on a footrest ; keep the wrists straight ; stand up every hour
Electric shock or fire :: change a cable with bare wires ; keep a fire extinguisher for electrical fires ; do not plug six machines into one socket ; keep water bottles outside
S Look at the way each person sits. | On each line, touch what is wrong.
{Ngala sits with a straight back}, but [his screen is at knee level].
[Mercy types with her wrists bent upwards], although {her chair is the right height}.
{The screen is at eye level}, but [the sun shines straight onto it].
[Peter has not moved for four hours], although {his chair is excellent}.
{The room is bright}, but [cables lie across the passage].
[Anita holds the phone between ear and shoulder], while {her feet are flat on the floor}.
`, { classe: { curriculum: "CM-EN", level: "FORM_4" } });
