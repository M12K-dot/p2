import { fiches } from "../cep/fiches";

export const COMPUTER_F5 = fiches("COMPUTER_SCIENCE", String.raw`
# Data representation and logic
@ k01 Numbers and circuits
= cs5-conversions Conversions and binary arithmetic
i To go from hexadecimal to octal, pass through binary: 4 bits for each hexadecimal digit, then groups of 3 bits from the right.
i In binary addition 1 + 1 = 10: write 0, carry 1. In subtraction, borrowing one from the next place on the left gives 2.
G Papers often mix the bases in one question. | Set the value in base 10.
11011 in base 2 => 27 | 0 200 1
1110000 in base 2 => 112 | 0 200 1
73 in base 8 => 59 | 0 100 1
144 in base 8 => 100 | 0 200 1
3D in base 16 => 61 | 0 200 1
B4 in base 16 => 180 | 0 200 1
O To turn 2F from base 16 into base 8, binary is the bridge. | Put the steps in order.
2 becomes 0010 and F becomes 1111 > Side by side, the bits are 0010 1111 > The useless zeros on the left are removed: 101111 > The bits are grouped by three from the right: 101 111 > 101 becomes 5 and 111 becomes 7 > The answer is 57 in base 8 > Check in base 10: 5 * 8 + 7 = 47 and 2 * 16 + 15 = 47
V Every calculation is in base 2. | Complete with the result in base 2.
1011 + 110 = [10001]
1101 + 11 = [10000]
10110 + 1001 = [11111]
10000 - 11 = [1101]
11010 - 101 = [10101]
101 * 10 = [1010]
11 * 11 = [1001]
+ 1100 ; 1112 ~ The digit 2 does not exist in base 2. ; 10011 ; 1110
R The same number can wear three different clothes. | Match each hexadecimal number with its octal equivalent.
A => 12
F => 17
10 => 20
1B => 33
20 => 40
3F => 77
5F => 137
= cs5-logic Boolean expressions and logic circuits
i In an expression, AB means A AND B, A + B means A OR B, and NOT A gives the opposite of A.
i A truth table with n inputs has 2 to the power n rows. NAND and NOR are called universal gates: each can build all the others.
S The row gives A, B and C in this order. | On each line, touch every combination that gives the output 1.
AB + C: {000} [001] {100} [110]
A(B + C): {011} [101] {100} [111]
NOT A AND B: [010] {110} {000} [011]
A + BC: [100] {010} [011] {001}
NOT (A + B): [000] {010} {100} [001]
A XOR C: [100] {101} [001] {010}
ABC: {110} {101} [111] {011}
T In the controller of a grain dryer, the three sensors now give A = 1, B = 0 and C = 1. | Sort each expression by its value.
Value 1 :: A + B ; AC ; NOT B ; A XOR B ; AC + B ; (A + B)C ; NOT (AB)
Value 0 :: AB ; NOT A ; A XOR C ; NOT (A + B) ; BC ; B + NOT C ; A(NOT C)
R Replace the words by a circuit. | Match each description with the expression.
Both inputs are 1 => AB
At least one of the two inputs is 1 => A + B
The first input is 1 and the second is 0 => A AND NOT B
The two inputs are not both 1 => NOT (AB)
Neither input is 1 => NOT (A + B)
Exactly one of the two inputs is 1 => A XOR B
All three inputs are 1 => ABC
G Count before you draw. Inverters count as gates. | Set each number.
Rows in the truth table of a circuit with 5 inputs => 32 rows | 0 64 1
Different inputs in the expression AB + (A + B) => 2 inputs | 0 10 1
Two-input gates needed to draw AB + (A + B) as written => 3 gates | 0 10 1
Two-input NAND gates needed to make one NOT gate => 1 gate | 0 10 1
Two-input NAND gates needed to make one AND gate => 2 gates | 0 10 1
Rows where AB + (A + B) gives 1, out of 4 => 3 rows | 0 4 1
# Computer systems
@ k02 Inside the system
= cs5-cpu Buses, registers and access methods
i Address bus: which place in memory (one direction). Data bus: the data themselves (both directions). Control bus: signals such as "read" and "write".
i Serial access: everything before the item is read. Random or direct access: the item is reached at once.
R Registers are the pockets of the processor. | Match each one with its content.
Program counter (PC) => address of the next instruction
Memory address register (MAR) => address of the place about to be read or written
Memory data register (MDR) => data just read from memory or about to be written
Current instruction register (CIR) => instruction being decoded
Accumulator (ACC) => result of the latest calculation
Status register => flags, such as "the result is zero"
T Think of a cassette and of a dictionary. | Sort each example by the method of access.
Serial or sequential access :: a magnetic tape used for archives ; reading cheques one after another in their pile ; records kept in key order and read from the first ; a cassette of music
Direct or random access :: a hard disk that goes straight to a sector ; a memory card ; the main memory (RAM) ; choosing track 7 on a CD ; a flash drive ; a student record found at once by its number
X The processor of a small computer has to read the value kept at address 200. | Complete the description of the exchange.
The processor puts the number 200 on the [address] bus.
It sends the signal "read" on the [control] bus.
The [memory] looks for the content of this place.
The value travels back on the [data] bus.
It enters the processor and is kept in a [register].
If the program adds this value to another one, the [ALU] does the sum.
+ school ; printer ; yellow ; power
G With n address lines, 2 to the power n places can be reached. | Set each number.
Address bus of 4 lines: places that can be reached => 16 | 0 200 1
Address bus of 7 lines: places that can be reached => 128 | 0 200 1
Lines needed to reach 32 places => 5 lines | 0 20 1
Data bus of 16 lines: bytes carried at a time => 2 bytes | 0 20 1
Data bus of 8 lines: transfers needed for a 32-bit value => 4 | 0 20 1
Dual-core processor at 2 GHz: thousand million beats per second for each core => 2 | 0 20 1
= cs5-os The operating system
i The operating system manages the processor, the memory, the files, the devices and the users, and offers an interface.
i Virtual memory uses part of the disk as if it were RAM, so that programs larger than the RAM can run; it is slower than RAM.
O The power button is pressed: the bootstrap begins. | Put the steps in order.
Power reaches the motherboard > The processor runs the start-up program held in ROM > The power-on self-test checks the memory and the keyboard > The start-up program looks for a disk with an operating system > The kernel of the operating system is copied into RAM > The kernel loads the device drivers > The login screen is displayed > The user logs in > The desktop is displayed
T Not all systems have the same priorities. | Sort each situation under the best type of operating system or processing.
Real-time: an answer at once :: the brakes of a modern car ; the control of an aeroplane in flight ; the monitoring of a patient's heart
Batch: jobs wait and run together :: printing 5,000 electricity bills at night ; working out the pay of all teachers at the end of the month ; marking all the answer sheets in one run
Multi-user :: forty clerks working on the same mainframe ; students connected at the same time to one server
Embedded :: the program of a microwave oven ; the display of a digital scale ; the control of a washing machine
S Command line or graphical interface? | On each line, touch the statement that is true only of the command line.
{it runs programs} [commands must be typed from memory]
{icons are double-clicked} [the text cursor waits after a prompt]
[it uses very little memory] {windows overlap}
{menus drop down} [one spelling mistake and the command fails]
[an expert can automate a long task with a few lines] {the pointer is essential}
{it is easy for a beginner} [the screen shows almost only text]
V Name the function or the program. | Complete each sentence.
A program larger than the RAM can still run thanks to [virtual memory].
Print jobs wait in a queue on the disk: this is [spooling].
Running several programs that seem to work at the same time is [multitasking].
A program that lets the system talk to one device is a [driver].
Making a file smaller to save space is [compression].
The central part of the operating system, always in memory, is the [kernel].
A fault makes a program use a wrong part of memory, but the system stops it: this is memory [protection].
+ topology ; barcode ; validation
# Information and networks
@ k03 Databases and reliable data
= cs5-database Tables, records and keys
i Field: one kind of information (a column). Record: everything about one item (a row). File or table: all the records.
i A primary key identifies each record: it is unique and never empty. A foreign key is the primary key of another table.
O From the simplest to the most complex, data are organised like boxes inside boxes. | Put the levels in order.
bit > byte or character > field > record > file or table > database > all the databases of the organisation
S Touch the field that makes the best primary key. | On each line, touch one field.
STUDENT: {name} [registration number] {class} {town}
VEHICLE: {colour} {make} [plate number]
BOOK: {title} [ISBN] {author} {year}
PATIENT: {surname} {date of birth} [patient number]
PRODUCT: [barcode] {price} {quantity}
ORDER: {date} [order number] {total}
COUNTRY: {population} [country code] {continent}
G MEMBER (Id, Name, Town, Age): (1, Ako, Buea, 15), (2, Bih, Wum, 17), (3, Che, Buea, 14), (4, Dze, Kumbo, 16), (5, Eta, Buea, 17), (6, Fon, Wum, 15). | Set each number.
Fields in the table => 4 fields | 0 40 1
Records in the table => 6 records | 0 40 1
Records with Town = "Buea" => 3 records | 0 40 1
Records with Age > 15 => 3 records | 0 40 1
Records with Town = "Buea" AND Age < 16 => 2 records | 0 40 1
Records with Town = "Wum" OR Age = 14 => 3 records | 0 40 1
Id of the member with Town = "Buea" and Age = 17 => 5 | 0 40 1
V Two tables: CLASS (ClassCode, Room) and STUDENT (Number, Surname, BirthDate, FeesPaid, ClassCode). | Complete each sentence.
In CLASS, the field ClassCode is the [primary key].
In STUDENT, the field ClassCode is a [foreign key].
One class has many students: the relationship is [one-to-many].
The best data type for BirthDate is [date].
The best data type for FeesPaid (yes or no) is [Boolean].
The best data type for Surname is [text].
A question put to the database, such as "Which students have not paid?", is a [query].
A neat printed summary of the data is a [report].
+ spreadsheet cell ; topology ; one-to-one ~ Several students share one class. ; image
= cs5-datacheck Validation, verification and integrity
i Validation: the computer checks that the data are sensible and allowed. Verification: a check that the data were copied without error.
i Valid data may still be wrong: 15 instead of 16 is a possible age.
R Each check asks one question. | Match each check with its example.
Range check => a mark must lie between 0 and 20
Type check => letters are refused in the field Quantity
Length check => a registration code must have exactly 8 characters
Presence check => the field Surname cannot be left empty
Format check => a date must look like dd/mm/yyyy
List check => the region must be one of the ten regions
Check digit => the last figure of a barcode is worked out from the others
Double entry => the new password is typed twice and compared
T Sensible or faithful? | Sort each action.
Validation: is it possible? :: refusing 31 February ; refusing a negative price ; refusing a telephone number with only 3 figures ; refusing a class that does not exist ; refusing an empty name ; refusing the word "ten" in a field for numbers
Verification: was it copied well? :: typing an e-mail address twice ; reading the screen again and comparing it with the paper form ; a second clerk types the same data and the two versions are compared ; asking the customer to confirm the order shown
S Rules: name not empty, sex F or M, mark from 0 to 20, year of birth from 2005 to 2015. | On each line, touch the data that must be refused.
{Ayuk} {M} [24] {2010}
{Lum} [X] {15} {2009}
{Neh} {F} {0} [2101]
{Tata} {M} [-3] {2011}
{Enih} {F} [twelve] {2008}
{Suh} [male] {20} {2005}
{Mua} {F} {11.5} [1998]
V Three words are often confused in examination answers. | Complete each sentence.
The data have not been changed by accident or on purpose: this is data [integrity].
Only authorised people can read the data: this is data [confidentiality].
The system answers whenever it is needed: this is [availability].
The same address is stored in four files: this is data [redundancy].
The four copies of the address no longer agree: this is data [inconsistency].
A person's right to control information about himself or herself is [privacy].
The rule that no foreign key may point to a missing record is [referential] integrity.
+ velocity ; resolution ; bandwidth
@ k04 Networks and security
= cs5-networks Protocols, architectures, connections
i A protocol is a set of rules for communication: HTTP(S) for web pages, SMTP to send mail, IMAP and POP3 to receive it, FTP for files, TCP/IP for the transport.
i Client-server: a central machine offers services. Peer-to-peer: every machine is equal and shares its own resources.
R Many letters, one job each. | Match each abbreviation with its role.
HTTPS => fetches web pages with protection
SMTP => sends e-mail towards a server
IMAP => reads e-mail kept on a server
FTP => transfers files between two machines
DNS => finds the IP address that belongs to a site name
DHCP => gives an IP address automatically to a new machine
VoIP => carries telephone calls over the Internet
O You type www.example.cm and press Enter. | Put the events in order.
The browser reads the name of the site > The browser asks a DNS server for the IP address > The DNS server returns the IP address > The browser opens a connection with the web server > The browser sends a request for the page > The web server looks for the page > The web server sends the page back in packets > The browser puts the page together on the screen
S Touch the group that is valid or true. | On each line, touch only one group.
IPv4 address: {192.168.1.300} [192.168.1.30] {192.168.1}
IPv4 address: [10.0.0.7] {10.0.0.0.7} {ten.0.0.7}
Device that chooses the path between networks: {hub} [router] {repeater}
Device that sends a frame only to the right computer: [switch] {hub} {cable}
Physical address of a network card: {IP address} {web address} [MAC address]
Network covering the whole country: {LAN} [WAN] {PAN}
Private network of a company using web tools: {Internet} [intranet] {blog}
T How many machines, how many users, who is in charge? | Sort each statement.
Client-server :: accounts are managed in one place ; one central backup covers all the files ; it needs an administrator ; the failure of the central machine stops everybody ; suits a bank with 300 posts
Peer-to-peer :: each user decides what to share ; no dedicated server has to be bought ; the backup is the business of each user ; suits three computers in a small office ; security depends on every user
= cs5-security Threats and protection
i Main threats: malware, hacking, phishing, physical theft, fire, human error. Main measures: passwords, access rights, encryption, firewall, antivirus, backup, locks.
i Encryption turns plaintext into ciphertext with a key. Without the key, the stolen message is useless.
R Malware is a family with very different members. | Match each term with its description.
Virus => attaches itself to a program or a file and spreads when it is opened
Worm => spreads through the network by itself, without a host file
Trojan horse => looks useful but hides a harmful function
Spyware => secretly records what the user does
Ransomware => locks the files and asks for money
Phishing => imitates a trusted organisation to obtain secret codes
Denial of service => floods a server with requests until it stops answering
V The Caesar cipher moves every letter forward by the same number of places. With the key 1, A becomes B. | Complete with the ciphertext.
TIKO with the key 1 becomes [UJLP].
WUM with the key 2 becomes [YWO].
BUEA with the key 3 becomes [EXHD].
FISH with the key 2 becomes [HKUJ].
BEANS with the key 1 becomes [CFBOT].
CODE with the key 3 becomes [FRGH].
+ TIKP ; ABCD ; GJTI ~ The key 1 was used here instead of 2.
S Each message imitates a real one, with one clue that betrays it. | Touch the clue that proves the trick.
{Dear customer}, [reply with your PIN] {to keep your account}.
{The sender's name is that of the bank}, but [the address ends in free-prizes.example].
{Your parcel has arrived}, [pay by sending recharge codes].
{From: the principal}, [your account closes in five minutes], {best wishes}.
{Congratulations on your result}, [open the file result.exe].
{Click on the link of the ministry}: [minlstry-educ.example].
T One danger, one good answer. | Sort each measure by what it mainly protects against.
Loss of data :: a copy kept in another building ; an automatic backup each night ; a second disk with the same content
Unauthorised access :: a strong password ; a code sent to the phone at login ; access rights for each group of users ; a firewall
Theft or damage of the machine :: a steel cable that ties the laptop to the table ; burglar bars and a good lock ; a register of the people who enter ; a smoke detector
# Building systems
@ k05 Projects from idea to use
= cs5-sdlc The system development life cycle
i Stages of the SDLC: feasibility study and planning, analysis, design, development (coding), testing, implementation, maintenance.
i Changeover: direct (old one stops at once), parallel (both run together), pilot (one branch first), phased (one part after another).
O A hospital in Banso wants a computer system for its patient records. | Put the stages in order.
Study whether the project is feasible > Interview the staff and study the present system > Write the list of requirements > Design the screens and the database > Write the program > Test the program with sample data > Install the system and train the staff > Correct and improve the system during use
T Each method of changeover has its price and its risk. | Sort each description.
Direct :: on Monday the old system is switched off for good ; the cheapest, but there is no way back if it fails
Parallel :: the staff enter every record twice for a month ; the results of the two systems are compared ; the safest, but tiring and costly
Pilot :: only the Bamenda branch tries the new system first ; the other branches wait for the results of the first one ; one class out of ten uses the new marks program for a term
Phased :: first the module for sales, later the one for stock ; users learn one part before receiving the next
R To understand the present system, the analyst needs several tools. | Match each method with its main strength.
Interview => goes deep: the analyst can ask further questions face to face
Questionnaire => reaches hundreds of users quickly and cheaply
Observation => shows what people really do, not what they say they do
Study of documents => reveals the forms, registers and rules in use
Prototype => an early model that users can try and criticise
Feasibility report => tells the managers whether the project is worth doing
User manual => explains to the staff how to use the finished system
Technical documentation => helps the programmers who will maintain the system
S Each sentence puts one activity in the wrong stage. | Touch the wrong stage or activity.
During analysis, {the team interviews users} and [sells the old computers].
During design, {the team draws the screens} and [trains the final users].
During coding, {programmers write the modules} and [decide if the project is feasible].
During testing, {the team looks for errors} and [chooses the subject of the project].
During implementation, {the system is installed} and [the first interviews take place].
During maintenance, {errors are corrected} and [the first algorithm is drawn].
= cs5-project Planning a project
i A task that depends on another cannot start before the other has finished. A Gantt chart shows each task as a bar on a calendar.
i The critical path is the longest path through the tasks: it gives the shortest duration of the project. Slack is the delay a task can take without delaying the project.
B Tasks in days: A lasts 3. B lasts 4 and follows A. C lasts 2 and follows A. D lasts 5 and follows B. E lasts 3 and follows C. F lasts 1 and follows both D and E. The project starts on day 0. | Raise each bar to the day when the task can finish at the earliest.
A = 3
B = 7
C = 5
D = 12
E = 8
F = 13
G Same project: A 3 days; B 4, after A; C 2, after A; D 5, after B; E 3, after C; F 1, after D and E. | Set each answer.
Shortest duration of the whole project => 13 days | 0 30 1
Length of the path A, C, E, F => 9 days | 0 30 1
Slack of task E: delay possible without delaying the end => 4 days | 0 10 1
Slack of task B => 0 days | 0 10 1
D takes 2 days more than planned. New duration of the project => 15 days | 0 30 1
E takes 2 days more than planned. New duration of the project => 13 days | 0 30 1
V The project manager of a new school library speaks. | Complete each sentence.
What the project includes and what it leaves out is its [scope].
An important date, such as the end of the tests, is a [milestone].
The person or group who pays for the project is the [sponsor].
Money planned for the project: the [budget].
A chart with one bar for each task on a calendar: a [Gantt chart].
A task whose delay delays the whole project is on the [critical path].
What the team must hand over at the end is a [deliverable].
+ barcode ; pixel ; cable
O The computer club of a school in Limbe wants to build a web site for the school. | Put the steps of the project in order.
Agree on the aim of the site with the principal > Write the list of the pages wanted > Divide the work into tasks > Estimate the duration of each task > Draw the Gantt chart > Create the pages > Test the site with a few parents > Put the site online > Hold a meeting to draw lessons from the project
# Algorithms and programming
@ k06 Solving with pseudocode
= cs5-pseudocode Totals, counters, maximum and search
i A total starts at 0 and grows by a value; a counter starts at 0 and grows by 1; a maximum starts with the first value.
i An array holds several values under one name; T(3) is the third value when the index starts at 1.
P The array is called T and has n values. The first line gives the aim. | Put the lines in order.
aim: sum > s ← 0 > FOR i ← 1 TO n DO > s ← s + T(i) > ENDFOR > PRINT s
aim: largest value > max ← T(1) > FOR i ← 2 TO n DO > IF T(i) >= max THEN max ← T(i) ENDIF > ENDFOR > PRINT max
aim: count the zeros > c ← 0 > FOR i ← 1 TO n DO > IF T(i) = 0 THEN c ← c + 1 ENDIF > ENDFOR > PRINT c
aim: average > s ← 0 > FOR i ← 1 TO n DO > s ← s + T(i) > ENDFOR > PRINT s / n
aim: print backwards > i ← n > WHILE i >= 1 DO > PRINT T(i) > i ← i - 1 > ENDWHILE
aim: swap T(1) and T(2) > temp ← T(1) > T(1) ← T(2) > T(2) ← temp > PRINT T(1), T(2)
G The array T holds 4, 9, 2, 7, 9, 5, with an index from 1 to 6. | Set the value.
Value of T(3) + T(4) => 9 | 0 60 1
s ← 0, FOR i ← 1 TO 6 DO s ← s + T(i) ENDFOR. Value of s => 36 | 0 60 1
c ← 0, FOR i ← 1 TO 6 DO IF T(i) = 9 THEN c ← c + 1. Value of c => 2 | 0 60 1
m ← T(1), FOR i ← 2 TO 6 DO IF T(i) < m THEN m ← T(i). Value of m => 2 | 0 60 1
i ← 1, WHILE T(i) <> 7 DO i ← i + 1 ENDWHILE. Value of i => 4 | 0 60 1
s ← 0, FOR i ← 1 TO 3 DO s ← s + T(2 * i) ENDFOR. Value of s => 21 | 0 60 1
V Serial search of the value x in an array T of n values. | Complete each line.
At the beginning nothing has been found: found ← [FALSE]
The search begins with the first box: i ← [1]
Go on while it is not found and boxes remain: WHILE found = FALSE [AND] i <= n DO
The value of the box is the one we want: IF T(i) [=] x THEN
Remember the success: found ← [TRUE]
Otherwise move to the next box: ELSE i ← [i + 1]
After the loop, i is still a valid index if the value was found: IF found THEN PRINT [i]
+ OR ~ With OR, the search would not stop in time. ; x + 1 ; n * 2
S One line of each algorithm makes it wrong. | Touch it.
Sum of 10 numbers: {s ← 0} {FOR i ← 1 TO 10 DO} {READ x} [s ← x] {ENDFOR}
Number of girls: [c ← 1] {FOR i ← 1 TO n DO} {IF sex = "F" THEN c ← c + 1 ENDIF} {ENDFOR}
Largest of n marks: {max ← 0} {READ m} [IF m < max THEN max ← m ENDIF]
Countdown 5, 4, 3, 2, 1: {i ← 5} {WHILE i >= 1 DO} {PRINT i} [i ← i + 1] {ENDWHILE}
Average of 4 marks: {s ← 0} {FOR i ← 1 TO 4 DO READ m, s ← s + m ENDFOR} [PRINT s / 3]
Area of a circle: {CONSTANT PI = 3.14} {READ r} [area ← PI * r * 2] {PRINT area}
= cs5-testing Test data and trace tables
i Normal data: ordinary values that must be accepted. Boundary data: the limits themselves. Erroneous data: values that must be refused.
i A good set of tests has all three kinds, with the expected output written before running.
T A program accepts a whole mark from 0 to 20 and refuses all the rest. | Sort each test value.
Normal data :: 8 ; 13 ; 17 ; 5
Boundary data accepted :: 0 ; 20
Erroneous data :: 21 ; -1 ; "fifteen" ; 120 ; an empty entry
B Trace: x ← 1, y ← 40. While x < y, repeat: x ← x * 2, then y ← y - 5. | Raise each bar to the value found in the trace table.
x after turn 1 = 2
x after turn 3 = 8
x after turn 4 = 16
y after turn 2 = 30
y after turn 4 = 20
x at the end = 32
S Input for the average of two temperatures: IF temp1 < 0 OR temp2 < 0 THEN PRINT "Negative" ELSE PRINT (temp1 + temp2) / 2 ENDIF. | On each line, touch the output that you expect.
temp1 = 36, temp2 = 38: {36} [37] {Negative}
temp1 = -1, temp2 = 38: {18.5} {38} [Negative]
temp1 = 0, temp2 = 38: [19] {38} {Negative}
temp1 = 37, temp2 = 37: [37] {74} {Negative}
temp1 = 40, temp2 = -2: {19} [Negative] {42}
temp1 = 35, temp2 = 36: {71} {35} [35.5]
G A lift accepts at most 8 people and at most 600 kg. | Set each test value.
Largest number of people that must be accepted => 8 people | 0 20 1
Smallest number of people that must be refused => 9 people | 0 20 1
Heaviest whole weight that must be accepted => 600 kg | 500 700 1
Lightest whole weight that must be refused => 601 kg | 500 700 1
IF n > 5 THEN n ← 5 ENDIF. Output for n = 12 => 5 | 0 20 1
IF n > 5 THEN n ← 5 ENDIF. Output for n = 3 => 3 | 0 20 1
@ k07 Information systems and decisions
= cs5-infosystems Types of information system
i An information system brings together people, procedures, data, hardware and software.
i Clerks need a transaction processing system, managers need summaries and forecasts, and specialists may use an expert system.
R One organisation, several levels, several systems. | Match each system with its use.
Transaction processing system => records each sale at the cash desk
Management information system => prints the monthly summary of sales for the manager
Decision support system => compares several scenarios before opening a new branch
Expert system => suggests a diagnosis from facts and rules supplied by specialists
Geographic information system => shows the cases of cholera on a map
Library information system => tells which books are on loan and until when
Office automation system => helps with letters, diaries and meetings
X Mrs Enow runs a wholesale store in Mutengene. | Complete the description of her information system.
The [people] are the cashiers, the storekeeper and the manager.
The [hardware] is made of four computers, two printers and a barcode reader.
The [software] keeps the stock up to date.
The [data] are the prices, the quantities and the names of the suppliers.
The [procedures] say who may change a price, and when the stock must be counted.
At the end of the month, the raw figures become useful [information] for ordering goods.
+ buildings ; weather ; songs ; pixels
T Computers change work, for better and for worse. | Sort each effect on society.
Benefit :: patients receive their results by phone ; a farmer checks prices in three markets ; a student in Akwaya follows a lesson from Buea ; blind people listen to written pages ; a trader is paid at a distance
Problem :: some clerks lose their jobs ; private data are sold without consent ; those without electricity or a network are left behind ; young people sleep less because of screens ; old machines become electronic waste
O A barcode is read at the checkout of a supermarket in Douala. | Put the path of the transaction in order.
The cashier passes the tin in front of the reader > The reader turns the bars into a number > The number is sent to the server > The server finds the price of the tin in the database > The price is displayed at the checkout > The price is added to the bill > The customer pays the bill > The stock of tins is reduced
= cs5-modelling Modelling with a spreadsheet
i A model replaces a real situation by numbers and formulas. Change one input and everything is worked out again: this is a "what if" question.
i Break-even point: the quantity for which the income just covers the costs.
G Puff-puff stall: fixed cost 2,000 F, cost of one piece 25 F, price of one piece 50 F. Profit = quantity * (price - cost) - fixed cost. | Set each result.
Profit made on each piece before the fixed cost => 25 F | 0 100 5
Quantity needed to break even => 80 pieces | 0 200 5
Profit for 200 pieces => 3000 F | 0 10000 100
Profit for 100 pieces => 500 F | 0 10000 100
What if the price rises to 75 F? Quantity needed to break even => 40 pieces | 0 200 5
What if the fixed cost doubles, at 50 F a piece? Quantity to break even => 160 pieces | 0 200 5
S Cell B1 holds the price, B2 the cost of one piece, B3 the fixed cost and B4 the quantity. | On each line, touch the right formula.
Income: [=B1*B4] {=B1+B4} {=B4*B2}
Total cost: {=B2+B3*B4} [=B3+B2*B4] {=B2+B3+B4}
Profit on one piece before the fixed cost: {=B2-B1} [=B1-B2] {=B1*B2}
Break-even quantity: [=B3/(B1-B2)] {=B3/B1-B2} {=B1/B3}
Income after a price rise of 10%: {=B1*B4+10} [=B1*B4*1.1] {=B1*B4*0.1}
Message for a loss, with the profit in B7: {=IF(B7>0,"Loss","Gain")} [=IF(B7<0,"Loss","Gain")] {=MIN(B7)}
R A simulation lets you make mistakes without danger. | Match each model with the question it answers.
Flight simulator => how does a pilot react when an engine stops?
Model of the climate => how much warmer could the Earth be in fifty years?
Model of an epidemic => how many beds will the hospitals need next month?
Model of a bridge => how much weight can it bear before it breaks?
Budget in a spreadsheet => what remains at the end of the year if fuel becomes dearer?
Model of road traffic => where should a new roundabout be placed?
Model of a river => which quarters will be flooded after three days of rain?
T Fixed or variable? The question comes in every business plan. | Sort each cost of a small printing shop in Buea.
Fixed: it does not depend on the quantity printed :: the monthly rent ; the salary of the night guard ; the yearly licence of the software ; the monthly Internet subscription ; the fire insurance
Variable: it grows with the quantity printed :: the paper ; the ink ; the glue for the covers ; the plastic folders sold with each report ; the staples
`, { classe: { curriculum: "CM-EN", level: "FORM_5" } });
