import { fiches } from "../cep/fiches";

export const COMPUTER_F2 = fiches("COMPUTER_SCIENCE", String.raw`
# Inside and around the machine
@ k01 Hardware and its care
= cs2-hardware The families of hardware
i Hardware falls into families: input, processing, storage, output and communication devices.
i The processor carries out the instructions. Its speed is measured in gigahertz (GHz): 1 GHz means one thousand million beats per second.
T The technician of a school in Bafut lists all the equipment. | Sort each item into its family.
Input :: a barcode reader ; a digital camera ; a graphics tablet with its pen ; a keyboard
Storage :: a solid-state drive ; a memory card ; a DVD ; an external hard disk
Output :: a plotter for large plans ; a loudspeaker ; a video projector
Communication :: a modem ; a router ; a network card
R Printers do not all work in the same way. | Match each device with the way it works.
The inkjet printer => sprays tiny drops of liquid ink
The laser printer => fixes powder on the paper with heat
The dot-matrix printer => strikes an inked ribbon with small pins
The plotter => draws large plans with great precision
The 3D printer => builds an object layer by layer
The projector => throws the picture on a wall with a strong light
The scanner => passes light over a page to make a picture file
G Read the label before you buy. | Set each answer.
2 GHz means how many thousand million beats per second? => 2 | 0 10 1
Quad-core processor: number of cores => 4 | 0 16 1
Two memory modules of 4 GB. Total memory => 8 GB | 0 32 1
Drive of 256 GB with 96 GB used. Space free => 160 GB | 0 256 8
The printer makes 20 pages per minute. Pages in 5 minutes => 100 pages | 0 200 5
One battery charge gives 6 hours. Hours for 3 full charges => 18 hours | 0 48 1
S The buyer has a precise need. | On each line, touch the best device.
Print 300 letters fast: {dot-matrix printer} [laser printer] {webcam}
Print the large plan of a bridge: {joystick} {barcode reader} [plotter]
Read the price labels in a shop: [barcode reader] {plotter} {microphone}
Keep a second copy of all the school files: {loudspeaker} [external hard disk] {scanner}
Join the laboratory to the Internet: {projector} {memory card} [router]
Draw a picture by hand on the computer: [graphics tablet] {headphones} {fan}
Make a plastic model of a heart: {inkjet printer} [3D printer] {digital camera}
= cs2-maintenance Looking after a computer
i Preventive maintenance is done before the breakdown: cleaning, updates, copies. Corrective maintenance repairs what is already broken.
i Always switch off and unplug the machine before you open it or clean it.
T The computer teacher in Nkambe keeps a maintenance book. | Sort each action.
Preventive: before the trouble :: dust the fan every term ; cover the machines during the dry season ; update the antivirus every week ; make a copy of the files each Friday ; keep liquids away from the tables ; use a surge protector
Corrective: after the trouble :: replace a dead power supply ; reinstall a system that no longer starts ; remove a virus that blocks a program ; change a broken key ; repair a torn network cable
V A good technician starts with the simplest cause. | Complete with the first thing to check or do.
Nothing lights up at all: check the [power cable].
The system unit works but the picture is missing: check that the [monitor] is switched on.
The computer turns itself off when it is hot: clean the [fan].
The date and time are wrong at every start: replace the small [battery] of the motherboard.
Files disappear and strange messages come up: run the [antivirus].
The printer blinks and nothing comes out: look at the [paper] tray.
One program is frozen, but the rest works: [close] that program only.
+ carpet ; webcam ; calendar
O Dust can kill a computer. | Put the cleaning steps in order.
Save the work > Shut down the computer from its menu > Unplug the power cable > Open the case > Blow the dust out of the fan > Close the case > Plug the power cable in again > Start the computer and check that it works
S One detail makes each repair dangerous or useless. | Touch the mistake.
{Tanyi unplugs the machine}, then [he pours water on the keyboard].
[Ambe opens the case with the power on], although {he has the right screwdriver}.
{Sih updates the antivirus}, then [she switches it off for ever].
{Che copies his files}, but [he keeps the copy on the same disk].
[Nain hits the screen], because {the picture is slow}.
{Asong changes a fuse}, but [he puts in one that is ten times too strong].
@ k02 Software and connected objects
= cs2-software System software and application software
i System software makes the machine work: operating system, utilities and drivers. Application software helps the user to do a task.
i A driver is a small program that lets the operating system talk to one device.
T Without the first kind, the second kind cannot run. | Sort each program.
Operating system :: Linux ; Windows ; Android ; macOS
Utility: it cares for the machine :: an antivirus ; a program that compresses files ; a backup program ; a disk cleaner
Application: it does the user's task :: a word processor ; a photo editor ; a spreadsheet ; a chess game ; a web browser
R The operating system is the manager of the computer. | Match each of its jobs with an example.
Managing memory => giving each open program its own space
Managing files => letting you create, move and delete folders
Managing devices => sending your page to the printer
Managing users => asking for a name and a password
Offering an interface => showing windows, icons and menus
Managing the processor => sharing its time between a song and a game
Reporting errors => warning you that the disk is full
X A new printer arrives at the office of the principal in Mamfe. | Complete the story.
The secretary plugs it in, but nothing happens: the [driver] is missing.
She downloads this small program from the site of the [manufacturer].
The [operating system] can now recognise the device.
She types a letter in the [word processor] and prints it.
Later, she makes her large files smaller with a [compression] tool.
At the end of the week, a [backup] program copies everything to another disk.
+ joystick ; spreadsheet ~ A spreadsheet is for tables and sums, not for letters. ; fan ; barcode
O Between the power button and the desktop, a lot happens. | Put the starting steps, called the boot process, in order.
The user presses the power button > The power supply feeds the motherboard > The processor runs the start-up program kept in ROM > The start-up program tests the memory and the devices > The operating system is found on the disk > The operating system is loaded into the RAM > The login screen appears > The user types a password > The desktop appears
= cs2-sensors Sensors, embedded systems and the cloud
i A sensor measures something real: heat, light, movement, sound. An embedded system is a small computer hidden inside another machine.
i The Internet of Things joins such objects to the Internet. Cloud computing means using storage and programs on distant computers.
R A sensor is the eye, the ear or the skin of a machine. | Match each object with the sensor it needs.
An automatic door => movement sensor
A street lamp that lights itself at dusk => light sensor
An incubator for chicks => temperature sensor
A phone map that shows where you are => GPS receiver
An automatic watering system => soil moisture sensor
A machine that opens with your finger => fingerprint reader
A kitchen alarm => smoke detector
T A computer is not always a box with a screen. | Sort each object.
It contains an embedded system :: a washing machine with programs ; a digital watch ; a microwave oven with a display ; a bank card machine ; a modern car ; a traffic light controller
No computer inside :: a wooden mortar ; a charcoal iron ; a bicycle with a simple bell ; a grinding stone ; a paraffin lamp ; a hand saw
S Technology can also help people with disabilities: this is called assistive technology. | On each line, touch the tool that helps the person.
Ngwe cannot see: {large mouse pad} [screen reader that speaks the text] {colour printer}
Fola cannot hear: [captions written under the video] {louder music} {talking clock}
Atem cannot move his hands: {small keyboard} {joystick} [voice commands]
Yaya sees badly: {tiny screen} [screen magnifier] {closed curtains}
Kome reads with her fingers: [braille display] {projector} {touch screen without sound}
Dione cannot speak: [program that reads aloud what she types] {microphone} {headphones}
V Paul writes his report in the cloud. | Complete each sentence.
The file is kept on a distant [server], not on Paul's flash drive.
To reach the file, Paul needs a [connection] to the Internet.
Paul proves who he is with his [account] name and his password.
If his laptop is stolen, the file is still [safe] online.
Two classmates can write in the same document at the same [time].
Without any network, the cloud becomes [unreachable].
+ hammer ; lost ; printer ; heavier
# Working with applications
@ k03 Tables and presentations
= cs2-spreadsheet First steps with a spreadsheet
i A spreadsheet is made of columns (A, B, C) and rows (1, 2, 3). A cell takes the name of its column, then of its row: B3.
i A formula begins with the sign =. Use + for adding, - for taking away, * for multiplying and / for dividing.
G Column B holds quantities: B2 is 5, B3 is 8 and B4 is 2. Column C holds prices: C2 is 100, C3 is 50 and C4 is 300. | Set the result of each formula.
=B2*C2 => 500 | 0 1000 50
=B3*C3 => 400 | 0 1000 50
=B4*C4 => 600 | 0 1000 50
=B2+B3+B4 => 15 | 0 40 1
=SUM(C2:C4) => 450 | 0 1000 50
=C4/C2 => 3 | 0 20 1
=B3-B4 => 6 | 0 40 1
V Cell B2 holds the price of one egg and cell C2 the number of eggs. The marks of a student are in D2, D3 and D4. | Complete with the right cell or formula.
Total price of the eggs: [=B2*C2]
Sum of the three marks: [=D2+D3+D4]
The cell just below B2 is [B3].
The cell just to the right of C2 is [D2].
Price of one egg plus 5 francs: [=B2+5]
Half the number of eggs: [=C2/2]
+ B2*C2 ~ A formula must begin with the sign =. ; 2B ~ The column letter comes first. ; =B2xC2 ~ The sign for multiplying is *. ; =C2/B2
T Before you type, think about what the cell will hold. | Sort each cell content.
Text :: Name of student ; Bamenda ; Form 2B ; Total
Number :: 1500 ; 17.5 ; 2026 ; 0
Formula :: =A1+A2 ; =SUM(B2:B9) ; =C3*2 ; =D5/4
B A trader at the Muea market keeps this sheet. Yam: 10 sold at 500 F each. Eggs: 40 sold at 100 F each. Mangoes: 30 sold at 50 F each. Oil: 2 bottles at 1,500 F each. Beans: 5 cups at 600 F each. Salt: 5 bags at 200 F each. | Raise each bar to the amount received, in francs.
Yam = 5000
Eggs = 4000
Mangoes = 1500
Oil = 3000
Beans = 3000
Salt = 1000
= cs2-slides Slides, posters and leaflets
i Presentation software makes slides to support a speaker. Publishing software places text and pictures freely on a page: poster, card, leaflet.
i A good slide has one idea, few words, large letters and strong contrast.
S The audience must read the slide in five seconds. | On each line, touch the better choice.
[six short lines] {the whole chapter copied out}
{yellow letters on white} [black letters on white]
{letters of size 10} [letters of size 32]
[one clear picture] {nine tiny pictures}
{a different sound on each word} [no useless sound]
[a title on every slide] {no title at all}
{reading the slide word by word} [looking at the audience]
R Each part of the program has a precise use. | Match each term with its meaning.
A slide => one page of a presentation
A transition => effect when one slide replaces another
An animation => movement of a text or picture inside a slide
A template => ready-made design that you fill in
Speaker notes => reminders that only the speaker sees
A slide show => full-screen display in front of the audience
A handout => paper copy given to the listeners
O Form 2 must present the falls of the Menchum. | Put the steps in order.
Choose the subject > Look for facts and pictures > Write a plan > Create the slides that follow the plan > Add a few transitions between the finished slides > Rehearse the talk > Present the slide show to the class
T One job, one program. | Sort each task under the best software.
Word processor :: a letter to the mayor ; a story of five pages ; the minutes of a meeting
Spreadsheet :: the marks of forty students ; the budget of a journey ; the daily sales of a shop
Presentation software :: slides for a talk on malaria ; a slide show for prize-giving day ; pictures to support a speech
Publishing software :: a folded leaflet for the health centre ; a wedding card ; a poster in three columns
# Living and working online
@ k04 The Web and electronic mail
= cs2-web Reaching the Web
i To connect you need a device, a connection and an Internet service provider (ISP), a company that gives access to the Internet.
i A web address (URL) gives the protocol, the name of the site, then the page: https://www.example.cm/news.
R In https://www.example.cm/sport/results.html, nothing is there by chance. | Match each part of the address with its role.
https => the protected way of exchanging pages
www => usual first part of the name of a web site
example => the name chosen for the site
.cm => the ending for Cameroon
/sport => a folder on the site
/results.html => the page itself
F The Internet was not built in a day. | Place each event next to its date.
1969 @ First message on ARPANET, the ancestor of the Internet
1971 @ First e-mail sent between two computers
1983 @ ARPANET adopts the TCP/IP protocols
1989 @ Tim Berners-Lee proposes the World Wide Web
1991 @ The first web site is open to the public
1993 @ A browser that shows pictures makes the Web popular
2007 @ Phones with large touch screens carry the Web everywhere
S Connections and devices are often confused. | On each line, touch the word or group that answers the question.
Which one opens web pages? {word processor} [browser] {keyboard}
Which one gives you access to the Internet? [Internet service provider] {printer} {word processor}
Which one is a web address? {bih@example.cm} [www.example.cm] {example.docx}
Which one is a search tool? {calculator} {recycle bin} [search engine]
Which one needs no cable? [Wi-Fi] {power supply} {plugged headset}
Which one joins the home to the Internet? {scanner} [modem] {joystick}
V The browser has a button for each need. | Complete each sentence.
The page did not load well: click on [Refresh].
You want to see the page you have just left: click on [Back].
You want to find this page again next month: add a [bookmark].
You want to see the list of pages visited this week: open the [history].
You want a second page without closing the first: open a new [tab].
On a shared computer, nobody should see your visits: use a [private window].
You want to go straight to a site you know: type its [address].
+ volume ; hard disk ; font
= cs2-email E-mail and working together
i An e-mail address has a user name, the sign @ and the name of the server: bih@example.cm. It has no space.
i To: the main person. Cc: a copy that everybody sees. Bcc: a hidden copy. The subject tells what the message is about.
S Only one address on each line is well written. | Touch it.
[fon@example.cm] {fon.example.cm} {fon@}
{lem neba@example.cm} [lem.neba@example.cm] {lem@neba@example.cm}
{@example.org} {ayuk@example} [ayuk@example.org]
{club example.net} [club@example.net] {club@.net}
[form2@example.cm] {form2(a)example.cm} {www.form2}
{info@example,cm} {info @example.cm} [info@example.cm]
V You write to the head of the public library in Buea. | Complete with the right box or button.
The address of the head goes in the box [To].
Your teacher should get a copy that everybody can see: use [Cc].
Another person should get a copy without the others knowing: use [Bcc].
"Request to visit the library" goes in the box [Subject].
The photo of the group travels with the message: use [Attach].
You are not ready to send the message: keep it as a [draft].
The head answers you, and you answer back: click on [Reply].
You want a friend to read the answer you received: click on [Forward].
+ Delete ; Spam ~ Unwanted mail is put there. ; Print
T Three ways to work together at a distance. | Sort each situation under the best tool.
E-mail :: send a formal request with a file ; write to an office that is closed today ; keep a written record of an order
Chat :: ask a friend a short question ; tell the group that you are five minutes late ; send a quick thank you ; share a smile with a cousin
Videoconference :: see and hear a doctor in another town ; hold a meeting between Buea, Garoua and Paris ; show how to repair a pump, live ; let a sick student follow the lesson
O Four students of Kumbo write one report in a shared online document. | Put the steps in order.
Create the document online > Share the link with the group > Give each member one part to write > Each member writes the part received > Each member reads the parts of the others > Discuss the changes in the comments > Correct the final version > Send the report to the teacher
@ k05 Protecting data and reputation
= cs2-backup Passwords and copies
i Authentication means proving who you are: something you know (password), something you have (phone, card) or something you are (fingerprint).
i A backup is a second copy kept in another place. A copy on the same disk protects nothing.
T To open a door or an account, there are three kinds of proof. | Sort each proof.
Something you know :: a password ; a secret PIN ; the answer to a private question ; an unlock pattern drawn with the finger
Something you have :: a bank card ; a badge ; a phone that receives a code ; a small USB security key
Something you are :: a fingerprint ; the shape of your face ; your voice ; the iris of your eye
S A thief's program tries names, dates and common words first. | On each line, touch the strongest password.
{123456} {password} [Rain7!Drum-Goat]
{lum2013} [Koki+4Boats=Sea] {lum}
[Blue_Yam9;Sings] {qwerty} {iloveyou}
{football} {Football1} [8Birds&Tea%Moon]
{bamenda} [Hill3*Lamp?Fufu] {00000000}
[Fan5#Mango@Night] {admin} {24122012}
X On Friday, lightning struck near the office of a cooperative in Ndop and burnt the main computer. | Complete the story.
All the files on its hard disk were [lost].
Luckily, the secretary made a [backup] every evening.
One copy was on an [external] disk, locked in another building.
A second copy was kept [online], on a distant server.
On Monday, a new computer was installed and the files were [restored] in one hour.
Since then, a [surge] protector stands between the wall and the machine.
+ painted ; deleted ~ The files came back: nobody deleted them. ; same ; mouse
G Copies take space and time. | Set each answer.
Your files take 12 GB. Space needed for 2 full copies => 24 GB | 0 60 1
One 64 GB drive receives a copy of 40 GB. Space left => 24 GB | 0 64 1
You copy 2 GB per minute. Time to copy 30 GB => 15 minutes | 0 60 1
One copy every day, except Sunday. Copies in 2 weeks => 12 copies | 0 30 1
The last copy was made on Monday evening, the disk fails on Thursday evening. Days lost => 3 days | 0 10 1
One PIN has 4 figures from 0 to 9. Number of choices for each figure => 10 | 0 20 1
= cs2-identity Digital identity and reliable sources
i Everything you leave online forms your digital footprint. Active: what you post yourself. Passive: what sites record without asking you clearly.
i To judge a source, check the author, the date, the purpose, and compare with other sources.
T The Internet remembers for a long time. | Sort each trace.
Active footprint: you leave it on purpose :: a comment under a video ; a photo that you post ; a form that you fill in ; a message in a public group ; a video that you upload ; a profile that you write
Passive footprint: it is recorded without you :: the pages you visited ; the place where your phone was switched on ; the time you spent on a page ; the type of phone you use ; the address of your device on the network
V Two web pages talk about cocoa. | Complete each piece of advice.
Who wrote the page? A page without an [author] is less reliable.
When was it written? The [date] tells you if the figures are old.
Why was it written? A page that wants to [sell] a product shows only its good side.
Do other sites say the same? Always [compare] several sources.
Can you find where the figures come from? A serious page gives its [references].
"I think that cocoa is the best crop" is not a fact but an [opinion].
"Cocoa beans grow inside a pod" can be checked: it is a [fact].
+ colour ; password ; dance ; printer
S Read before you believe. | On each line, touch the more reliable source for the question.
Dates of the GCE: {a rumour on a chat group} [the site of the GCE Board] {an old poster}
How to treat a burn: [a health centre] {a comic video} {an advert for a cream}
Weather for tomorrow: {a song} {last month's newspaper} [the weather service]
Population of Cameroon: [the national institute of statistics] {a guess on a forum} {a novel}
Meaning of an English word: {a football page} [a dictionary] {a shop}
Rules of a scholarship: {a stranger's message} [the ministry in charge] {a dream}
O Before a scholarship interview, Fonyuy looks after her digital identity. | Put the steps in order.
Type your own name in a search engine > Read the results > List the photos and comments that harm you > Delete from the list everything that you posted yourself > Ask your friends to remove what is still on the list > Search for your name again a week later > Go to the interview with a clean profile
# Numbers in the machine
@ k06 Binary and units
= cs2-binary Counting with 0 and 1
i In base 2, from right to left, the places are worth 1, 2, 4, 8, 16. Add the places that hold a 1: 101 is 4 + 1 = 5.
i Each character has a code number. In the ASCII code, A is 65, B is 66, and so on in the order of the alphabet.
G Example: 110 in base 2 is 4 + 2 = 6. | Set the value of each binary number in base 10.
11 in base 2 => 3 | 0 32 1
100 in base 2 => 4 | 0 32 1
111 in base 2 => 7 | 0 32 1
1010 in base 2 => 10 | 0 32 1
1100 in base 2 => 12 | 0 32 1
10001 in base 2 => 17 | 0 32 1
V Look for the largest place that fits, then the next one. | Complete with the binary number.
In base 2, the number 2 is written [10].
In base 2, the number 5 is written [101].
In base 2, the number 6 is written [110].
In base 2, the number 8 is written [1000].
In base 2, the number 9 is written [1001].
In base 2, the number 11 is written [1011].
In base 2, the number 13 is written [1101].
+ 12 ~ The figure 2 does not exist in base 2. ; 111 ; 1111
R In the ASCII code, A = 65, B = 66, C = 67, and so on up to Z = 90. | Match each list of codes with the word it hides.
67, 65, 84 => CAT
68, 79, 71 => DOG
83, 85, 78 => SUN
66, 69, 68 => BED
82, 65, 84 => RAT
67, 85, 80 => CUP
66, 65, 84 => BAT
O Four lamps stand for the places 8, 4, 2, 1. A lit lamp is written 1. | Put the numbers in order, from the smallest to the largest.
0001 > 0010 > 0100 > 0110 > 1000 > 1010 > 1100 > 1111
= cs2-units Units of storage and time
i In class: 1 byte = 8 bits, 1 KB = 1,024 bytes, 1 MB = 1,024 KB, 1 GB = 1,024 MB, 1 TB = 1,024 GB.
i 1 minute = 60 seconds. A computer works in milliseconds: 1 second = 1,000 milliseconds.
G Going to a smaller unit, multiply. Going to a larger unit, divide. | Set each answer.
3 bytes, in bits => 24 bits | 0 64 1
40 bits, in bytes => 5 bytes | 0 64 1
2 KB, in bytes => 2048 bytes | 0 4096 64
3 GB, in MB => 3072 MB | 0 6144 64
4 minutes, in seconds => 240 seconds | 0 600 10
3 seconds, in milliseconds => 3000 milliseconds | 0 10000 100
S Look at the unit before you look at the number. | On each line, touch the largest quantity.
{900 KB} [2 MB] {500 bytes}
[1 TB] {900 GB} {5,000 MB}
{7 bits} {1 byte} [10 bits]
{600 MB} {700 KB} [1 GB]
[3 KB] {2,000 bytes} {8,000 bits}
{5 GB} [6,000 MB] {900,000 KB}
{50 seconds} [1 minute] {900 milliseconds}
B Here 1 KB = 1,024 bytes. A note: 1 KB. A poem: 2 KB. A letter: 4 KB. A recipe: half of a note. A list: a quarter of a note. A song text: three times a note. | Raise each bar to the size in bytes.
Note = 1024
Poem = 2048
Letter = 4096
Recipe = 512
List = 256
Song text = 3072
V Choose the unit that keeps the number small and easy to read. | Complete with the usual unit.
The size of one letter typed on the keyboard: 1 [byte].
The value 0 or 1 of a single switch: 1 [bit].
The storage of a phone: 128 [gigabytes].
The size of a photo from a phone: 3 [megabytes].
The size of a short text without pictures: 20 [kilobytes].
The storage of a large external disk: 2 [terabytes].
The speed of a processor: 2.4 [gigahertz].
+ kilometres ; litres ; degrees
# Computational thinking
@ k07 Solving problems and coding
= cs2-problem From the problem to the solution
i Four tools: cut the problem into parts (decomposition), look for what repeats (pattern), keep only what matters (abstraction), write the steps (algorithm).
i Then test the solution: does it work for every case?
R A bus company in Buea wants to draw up its timetable. | Match each tool with what the team does.
Decomposition => cut the work into routes, drivers, hours and prices
Pattern recognition => notice that buses are full every Friday evening
Abstraction => forget the colour of the buses, which changes nothing
Algorithm => write the steps for choosing the bus of each route
Testing => try the timetable for one week
Improving => add a bus where travellers were left behind
T To count the chairs needed for a meeting, some details matter and others do not. | Abstraction: sort each detail.
It matters :: the number of guests ; the size of the hall ; the number of chairs already there ; the seats kept for the speakers ; the number of broken chairs
It can be ignored :: the colour of the chairs ; the names of the guests ; the price of the drinks ; the age of the hall ; the music that will be played
G A rule produces each list of numbers. Find the pattern. | Set the next number.
2, 4, 6, 8, then => 10 | 0 100 1
5, 10, 20, 40, then => 80 | 0 100 1
50, 45, 40, 35, then => 30 | 0 100 1
1, 4, 9, 16, then => 25 | 0 100 1
3, 6, 9, 12, then => 15 | 0 100 1
1, 2, 4, 7, 11, then => 16 | 0 100 1
P An algorithm may contain a question: IF, THEN, ELSE. | Put the parts of each sentence in order.
IF it rains > THEN take the umbrella > ELSE leave it > then go out
IF the mark is 10 or more > THEN print "Pass" > ELSE print "Try again" > then read the next mark
IF the lamp is red > THEN stop > and wait for green > ELSE drive on
IF the battery is below 15 > THEN plug in the charger > and wait until it is full > ELSE keep working
IF the password is right > THEN open the account > and say welcome > ELSE ask for it again
IF the pot is empty > THEN fill it with water > and put it on the fire > ELSE put it straight on the fire
= cs2-blocks Variables and conditions in block programs
i A variable is a box with a name that holds a value. "Set x to 5" replaces the value; "change x by 2" adds 2 to it.
i An "if" block runs the blocks inside it only when its condition is true.
G Each variable starts as the first block says. | Set the final value.
set x to 5, change x by 2. Value of x => 7 | 0 50 1
set x to 10, change x by -4. Value of x => 6 | 0 50 1
set n to 0, repeat 5 times: change n by 3. Value of n => 15 | 0 50 1
set a to 4, set a to 9. Value of a => 9 | 0 50 1
set t to 1, repeat 4 times: set t to t * 2. Value of t => 16 | 0 50 1
set s to 20, if s is greater than 10: change s by -10. Value of s => 10 | 0 50 1
set s to 6, if s is greater than 10: change s by 5. Value of s => 6 | 0 50 1
B A game of catching mangoes has a score that starts at 0. A mango adds 2 and a stone takes away 1. The player catches 3 mangoes, then 1 stone, then 5 mangoes, then 3 stones, then 4 mangoes, then 2 stones. | Raise each bar to the score after each stage.
3 mangoes = 6
1 stone = 5
5 mangoes = 15
3 stones = 12
4 mangoes = 20
2 stones = 18
V The cat must catch the mouse. | Complete each block of the game.
The program starts [when green flag clicked].
The cat follows the mouse without stopping: use the block [forever].
The score begins at zero: [set] score to 0.
One more point when the cat touches the mouse: [change] score by 1.
The point is given only in one case: [if] touching mouse then.
The game ends after 30 seconds: [stop] all.
The mouse appears anywhere: go to a [random] position.
+ print paper ; erase disk ; colour
S A bug is a mistake in a program. | On each line, touch the block that contains the bug.
Count from 0 to 10 by ones: {set n to 0} {repeat 10} [change n by 2]
Draw a square: {repeat 4} {move 50} [turn 100 degrees]
Start with 3 lives: [set lives to 0] {if touching stone} {change lives by -1}
Say hello for two seconds: {when green flag clicked} [say Goodbye] {wait 2 seconds}
Play the drum five times: [repeat 50] {play drum} {end of repeat}
Win at 20 points: {if score = 20} [say You lose] {stop all}
Add 5 points for a star: {if touching star} {then} [change score by -5]
`, { classe: { curriculum: "CM-EN", level: "FORM_2" } });
