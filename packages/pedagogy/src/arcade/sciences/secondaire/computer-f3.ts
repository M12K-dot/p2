import { fiches } from "../cep/fiches";

export const COMPUTER_F3 = fiches("COMPUTER_SCIENCE", String.raw`
# Hardware and software systems
@ k01 The processor and the memories
= cs3-processor The processor and its cycle
i The processor (CPU) has a control unit, which directs, an arithmetic and logic unit (ALU), which calculates and compares, and registers, which are tiny and very fast stores.
i It repeats the same cycle: fetch the instruction, decode it, execute it, store the result.
R Three teams share the work in a chip smaller than a biscuit. | Match each element with its job.
The control unit => decodes instructions and sends signals to the other parts
The arithmetic and logic unit => adds, subtracts and compares
The registers => hold the few values being used right now
The clock => gives the beat that all the parts follow
The cache => keeps close by the data that are used most often
A core => complete processing unit; a chip may contain several
A bus => set of wires that carries data between the parts
O The program says: add 7 to the number kept in memory. | Put the steps of the processor cycle in order.
The control unit asks the memory for the instruction > The instruction arrives in a register > The control unit decodes the instruction > The number is copied from the memory to a register > The ALU adds 7 to the number > The result is placed in a register > The result is written back to the memory
G Speed depends on the beat, but also on the number of cores. | Set each answer.
Clock of 3 GHz: thousand million beats per second => 3 | 0 10 1
Clock of 2.5 GHz, in MHz (1 GHz = 1,000 MHz) => 2500 MHz | 0 5000 100
Processor of 8 cores, 2 of them resting: cores at work => 6 | 0 16 1
One instruction takes 4 beats. Beats for 12 instructions => 48 | 0 100 1
Bus of 32 wires, one bit on each: bytes carried at a time => 4 bytes | 0 32 1
Two threads per core on 4 cores: threads in all => 8 | 0 16 1
X Lydia reads two adverts for laptops and is no longer sure which one is faster. | Complete the explanation of the seller.
The clock speed is given in [gigahertz]: it is the number of beats, not the number of tasks done.
Two processors with the same clock can differ, because one has more [cores].
A larger [cache] saves many trips to the main memory.
A wider data [bus] carries more bits at a time.
If the [RAM] is too small, the machine keeps going back to the disk and slows down.
A very fast processor also gets hot, so it needs a good [fan].
+ keyboard ; colour ; webcam
= cs3-memory Primary and secondary storage
i Primary memory is reached directly by the processor: RAM (read and write, volatile) and ROM (read only, not volatile).
i Secondary storage keeps programs and data without power: magnetic (hard disk, tape), optical (CD, DVD), solid state (SSD, flash drive, memory card).
T Volatile means that the content is lost without power. | Sort each statement.
RAM :: it holds the programs that are running ; its content disappears at shutdown ; adding more lets you open more programs ; you can write in it and read from it all day
ROM :: it holds the very first program used at start-up ; its content is fixed at the factory ; it is not volatile, but you do not store your files in it
Secondary storage :: a program must be copied from it before running ; it is counted in hundreds of gigabytes ; it can be a tape, a disc or a drive ; you can carry some types in your pocket
O Going down the storage hierarchy, each level is slower, cheaper for each gigabyte and usually larger. | Put them in order of speed, the fastest first.
register > level 1 cache > level 2 cache > main memory (RAM) > solid-state drive > hard disk > magnetic tape
S Magnetic, optical or solid state? | On each line, touch the odd one out.
{hard disk} {magnetic tape} [DVD]
{SSD} [hard disk with platters] {memory card}
{CD} {DVD} [flash drive]
{RAM} {ROM} [external disk]
{flash drive} [CD] {SSD}
[register] {hard disk} {DVD}
{magnetic tape} [memory card] {hard disk with platters}
V Each need has its best store. | Complete each sentence.
A village radio station archives 30 years of programmes at low cost: magnetic [tape].
A student carries his work on a small stick: a [flash drive].
A laptop that travels by motorbike needs a drive without moving parts: an [SSD].
The program that starts the machine must survive without power: it is in [ROM].
The text being typed at this moment is in [RAM].
A film is sold on a shiny disc read by a laser: a [DVD].
The processor keeps its next instructions in a small, very fast memory: the [cache].
+ printer ; modem ; ruler
@ k02 Capturing data and getting software
= cs3-capture Data capture and ports
i Direct data capture reads the data without typing: barcode, OMR (pencil marks), OCR (printed letters), MICR (magnetic ink on cheques), RFID tags, biometrics, sensors.
i Automatic capture is faster and makes fewer mistakes than typing.
R Thousands of papers, seconds to read them. | Match each technology with a situation.
Optical mark recognition (OMR) => reading the pencil marks on multiple-choice answer sheets
Optical character recognition (OCR) => turning a scanned book page into text you can edit
Magnetic ink character recognition (MICR) => reading the numbers at the bottom of a cheque
Barcode reader => finding the price of a tin at the checkout
Radio frequency identification (RFID) => opening a gate with a tag that touches nothing
Biometric reader => recognising a worker by a fingerprint
Magnetic stripe reader => reading the black band on the back of a card
Voice recognition => writing the words that someone dictates
T Look at the shape of the plug before you push. | Sort each device under the port it normally uses.
USB port :: a flash drive ; a mouse with a cable ; a printer without Wi-Fi ; a phone being charged from the computer
HDMI port :: a video projector ; a television used as a screen ; a second monitor
Ethernet port (RJ45) :: the cable of the local network ; the cable that comes from the switch
Audio jack :: a pair of simple headphones ; a small loudspeaker with a thin round plug ; a microphone with a thin round plug
G The candidates' answer sheets are read by a machine. | Set each answer.
Reader of 50 sheets per minute: sheets in 10 minutes => 500 sheets | 0 1000 10
Fifty questions with 4 boxes each: boxes on one sheet => 200 boxes | 0 400 5
Typing takes 2 minutes per sheet: time for 60 sheets, in hours => 2 hours | 0 10 1
One sheet in 100 is torn: torn sheets out of 1,500 => 15 sheets | 0 50 1
Barcode of 13 digits; the last one is a check digit: other digits => 12 digits | 0 20 1
Out of 200 typed names, 6 have a mistake: percentage of mistakes => 3 | 0 20 1
S Typing by hand is not always wise. | On each line, touch the best way to capture the data.
Marks on 9,000 answer sheets: {typing} [OMR] {microphone}
Temperature of a cold room, day and night: [sensor] {barcode reader} {keyboard}
Text of a printed page: {joystick} [OCR] {webcam game}
Arrival of 300 workers each morning: [fingerprint reader] {mouse} {plotter}
Items in a basket at the shop: {scanner for photos} {touchpad} [barcode reader]
Cheques received by a bank: [MICR] {microphone} {graphics tablet}
Answers of a patient to a doctor: {RFID gate} [form filled on a screen] {smoke detector}
= cs3-software Acquiring, installing and updating software
i Off-the-shelf software is ready made and sold to everybody. Bespoke software is written for one customer.
i The licence says what you may do. Open source: the source code can be read and changed. Freeware: free to use, but the code stays closed. Shareware: free trial, then you pay.
T The price is not everything: read the licence. | Sort each statement.
Open source software :: the source code can be read by anyone ; a programmer may adapt it to a local language ; improved versions may be shared
Freeware :: it costs nothing but its code is hidden ; you use it as it is, without paying or changing it
Shareware :: you try it for 30 days ; some functions are locked until you pay ; a message reminds you to buy
Bespoke software :: a clinic orders a program made only for its files ; it fits the customer exactly ; it costs a lot, because one customer pays for all the work
O The laboratory needs a program for drawing maps. | Put the steps of a safe installation in order.
Check that the computer is powerful enough > Download the program from the official site > Scan the file with the antivirus > Run the installer > Read and accept the licence > Choose the folder for the program > Wait for the end of the copy > Test the program > Install the updates
V Words of the trade. | Complete each sentence.
A small file that repairs a fault or a security hole is a [patch].
A new version with many more functions is an [upgrade].
Removing a program properly with all its parts is called [uninstalling] it.
The code to type in to prove that you bought the program is the [product key].
The right to use a program under certain conditions is a [licence].
Copying or selling a program without permission is software [piracy].
Using a program through a browser, without installing it, means that it is [web-based].
+ printing ; cleaning ; drawing
R A school, a bank and a trader do not buy in the same way. | Match each situation with the best choice.
A primary school needs a word processor but has no budget => open source office software
A bank has rules that no program on the market follows => bespoke software
A trader wants a common accounting program today => off-the-shelf software
A designer wants to test a program before buying => shareware
An association works from phones in five towns => web-based application
A ministry needs the same program on 500 computers => a licence for many computers
# Creating digital content
@ k03 Spreadsheets and documents
= cs3-spreadsheet Functions, sorting, filters and charts
i A range such as B2:B6 is a block of cells. SUM, AVERAGE, MAX, MIN and COUNT work on a range.
i Sorting changes the order of the rows. Filtering hides the rows that do not meet the condition.
G Cells B2 to B6 hold 10, 14, 8, 16 and 12. | Set the result of each formula.
=SUM(B2:B6) => 60 | 0 100 1
=AVERAGE(B2:B6) => 12 | 0 100 1
=MAX(B2:B6)-MIN(B2:B6) => 8 | 0 100 1
=COUNT(B2:B6) => 5 | 0 100 1
=SUM(B2:B4)/2 => 16 | 0 100 1
Number of cells in the range A2:C6 => 15 cells | 0 100 1
Number of cells in the range B1:D4 => 12 cells | 0 100 1
T Choose the chart after asking yourself what it must show. | Sort each set of data under the best chart.
Line chart: change over time :: the rainfall in Debundscha, month by month ; the weight of a baby each week ; the price of a tin of tomatoes over ten years
Bar chart: comparison :: the number of students in six schools ; the goals scored by five teams ; the length of four rivers
Pie chart: shares of a whole :: how a family spends its income, in per cent ; the share of each party in a vote ; how 24 hours of a day are used ; the types of trees in one forest, in per cent
S A filter shows only the rows that meet the condition. | On each line, touch every value that stays visible.
Marks of 10 or more: {8} [12] [10] {9}
Ages below 13: [11] {13} [12] {15}
Town = Kumba: [Kumba] {Limbe} [Kumba] {Buea}
Price above 500: {500} [750] {450} [1,200]
Stock equal to 0: [0] {10} {100} [0]
Names beginning with B: [Bih] {Lum} [Besong] {Abong}
Marks from 12 to 15: [12] {11} [15] {16}
B Sales in January: 40 bags. February: half as many. March: three times February. April: 10 more than January. May: the average of January and March. June: the maximum of the five months minus the minimum. | Raise each bar to the number of bags sold.
January = 40
February = 20
March = 60
April = 50
May = 50
June = 40
= cs3-documents Long documents, images and sound
i In a long document, heading styles give the structure: the table of contents is then made automatically.
i Mail merge joins one letter and a list of names to make many personal letters.
O The principal in Batibo invites 250 parents, each by name. | Put the steps of the mail merge in order.
Type the list of parents in a table > Save the table > Link the model letter to the saved table > Insert the fields for the name and the class > Preview a few letters > Merge the letters > Print the 250 merged letters
R A long report must look professional. | Match each tool with its use.
Header => text repeated at the top of every page
Footnote => small explanation at the bottom of one page
Heading style => prepares an automatic table of contents
Page break => makes the next part start on a new page
Caption => numbers and names a figure or a table
Tracked changes => shows what each person has corrected
Watermark => pale text or picture behind the words
T A file extension tells you what the file contains. | Sort each file by its content.
Still image :: field.png ; flag.jpg ; button.gif ; logo.svg
Sound :: interview.mp3 ; bell.wav ; song.ogg
Video :: ceremony.mp4 ; advert.avi ; lesson.mov
Compressed folder :: reports.zip ; photos.rar ; homework.7z
V The school magazine is being prepared on three computers. | Complete each sentence.
The photo is too wide: cut its edges with the [crop] tool.
The photo looks blurred when it is enlarged, because it has too few [pixels].
A logo that stays sharp at any size is a [vector] image.
The recorded voice is too quiet: raise the [volume].
The title must stand out: choose another [font] and a larger size.
The final file must look the same on every computer: export it as a [PDF].
The text must run in two narrow bands down the page: use [columns].
+ driver ; router ; barcode
# Communication networks
@ k04 Local networks and transmission
= cs3-lan Building a small local network
i A local area network (LAN) covers a room or a building; a wide area network (WAN) covers a country or the world.
i Topology is the layout of the links. Star: every device is joined to a central switch. Bus: all share one cable. Ring: each is linked to the next.
L The network of a school in Fundong has just been drawn. | Put each name in the right place.
reseau-local
+ printer ; modem ; repeater ; satellite dish
R Without the right device, the message stops on the way. | Match each device with its role.
The switch => sends each message only to the right computer of the local network
The router => joins the local network to other networks, such as the Internet
The network card => lets a computer connect to the network
The wireless access point => lets phones and laptops join without a cable
The server => keeps shared files and answers requests
The repeater => strengthens a signal that has travelled too far
The modem => adapts the signals of the line for the computer, and the other way round
T Draw the network, then remove one cable and see what happens. | Sort each statement by topology.
Star :: every cable goes to a central switch ; if one cable breaks, only one computer is cut off ; if the central device fails, everything stops
Bus :: all the computers share one main cable ; a terminator is placed at each end ; if the main cable breaks, the whole network fails
Ring :: each computer is linked to two neighbours ; the message passes from one computer to the next all the way round ; each device has exactly two links
Mesh :: there are several paths between two devices ; it needs the most cable ; the network survives when a link breaks
G Count the cables before you buy them. | Set each answer.
Star with 12 computers and one switch: cables to the switch => 12 cables | 0 40 1
Ring with 6 computers: links => 6 links | 0 40 1
Full mesh of 4 computers, one link for each pair: links => 6 links | 0 40 1
Full mesh of 5 computers, one link for each pair: links => 10 links | 0 40 1
Switch with 24 ports, 17 of them used: free ports => 7 ports | 0 40 1
Star with 9 computers, one cable cut: computers still connected => 8 | 0 40 1
= cs3-transmission Transmission media and modes
i Guided media: twisted pair, coaxial cable, optical fibre. Unguided media: radio waves, microwaves, infrared.
i Simplex: one direction only. Half duplex: both directions, but one at a time. Full duplex: both directions at the same time.
T Who can speak, and when? | Sort each example by transmission mode.
Simplex :: a radio broadcast ; a keyboard sending to the computer ; a television programme received by an aerial ; a loudspeaker announcement at a bus station
Half duplex :: a pair of walkie-talkies ; two people using one narrow bridge in turn ; a line where each side waits for the other to finish
Full duplex :: a telephone call ; a video call where both speak together ; a road with two lanes ; a modern cable that sends and receives together
R Choose the path that suits the place. | Match each medium with its description.
Twisted pair => copper wires wound together, used in most school laboratories
Coaxial cable => one copper core under a metal shield, used for television aerials
Optical fibre => glass thread that carries light over long distances
Bluetooth => very short radio link between a phone and an earpiece
Wi-Fi => radio link covering a house or a classroom
Infrared => light that cannot be seen, stopped by a wall, used in remote controls
Satellite link => reaches a village far from any cable by way of space
V Speed on a network is counted in bits, not in bytes. | Complete each sentence.
The greatest amount of data a line can carry in one second is its [bandwidth].
The delay before the message arrives is the [latency].
A signal that gets weaker with distance suffers from [attenuation].
Unwanted signals that disturb the message are called [noise].
A signal that takes only two values, 0 and 1, is [digital].
A signal that changes smoothly, like a voice in a wire, is [analogue].
Bits sent one after another on one wire: [serial] transmission.
Bits sent side by side on several wires: [parallel] transmission.
+ colour ; storage ; spelling
G One byte is 8 bits. Mb means megabit and MB means megabyte. | Set each answer.
File of 10 MB: size in megabits => 80 Mb | 0 200 1
Line of 40 Mb per second: megabytes per second => 5 MB | 0 50 1
File of 10 MB on a line of 8 Mb per second: time => 10 seconds | 0 60 1
Message of 600 bits at 100 bits per second: time => 6 seconds | 0 60 1
Line of 16 Mb per second shared equally by 4 users: each gets => 4 Mb | 0 50 1
Parallel cable of 8 wires, one bit per wire: beats to send 5 bytes => 5 | 0 50 1
# The digital society
@ k05 Intelligent machines, ethics and law
= cs3-ai Automation, artificial intelligence and robots
i An automated system works with little human help: sensors measure, a processor decides, actuators act.
i Artificial intelligence (AI) makes machines do tasks that seem to need intelligence: recognising, translating, predicting. It learns from data, so poor data give poor answers.
O A greenhouse in Santa keeps its tomatoes at the right temperature. | Put the steps of this control loop in order.
The sensor measures the temperature > The sensor sends the value to the controller > The controller compares the value with the limit of 28 °C > The controller finds that the value is too high > The controller starts the fan > The fan cools the greenhouse > The sensor measures a lower temperature > The controller stops the fan
T Sensors feel, controllers decide, actuators move. | Sort each part of an automated system.
Sensor: it measures :: a thermometer probe ; a movement detector ; a light cell ; a rain gauge that sends its reading
Controller: it decides :: a microprocessor ; the program that compares two values ; the small computer of a washing machine
Actuator: it acts :: a motor that opens a gate ; an electric valve ; a pump ; a heater ; a siren
S AI is a tool, not a magician. | On each line, touch the wise statement.
{AI is never wrong.} [An answer from AI must be checked.]
[A photo can be faked by AI.] {A photo is always a proof.}
{I hand in the AI essay as my own.} [I use AI to test myself before the exam.]
{Robots feel pain when they fall.} [Robots follow programs.]
[AI learns from many examples.] {AI knows things without any data.}
{I give a chatbot my mother's bank code.} [I never give private data to a chatbot.]
[Unfair data can make an unfair program.] {A program cannot be unfair.}
X A hospital in Bamenda tests several new technologies. | Complete the report.
A program reads X-ray pictures and marks the ones that look unusual: this is artificial [intelligence].
A [robot] arm sorts small tubes all night without getting tired.
Future surgeons wear a headset and practise in a completely computer-made room: this is [virtual] reality.
With another device, labels appear on top of what the nurse really sees: this is [augmented] reality.
Before any building work, a computer model shows how patients would move: this is a [simulation].
But the final decision always belongs to a [doctor].
+ carpenter ; robotics ~ This is the name of the science, not of the machine. ; printed ; typewriter
= cs3-law Intellectual property, computer crime, green computing
i Intellectual property protects creations of the mind: copyright (works, programs), patent (inventions), trademark (names and logos).
i Cameroon's copyright law dates from 2000. The law on cybersecurity and cybercriminality dates from 2010.
R Each creation has its form of protection. | Match each term with its example.
Copyright => a song belongs to the woman who composed it
Patent => an inventor alone may sell his new pump for some years
Trademark => a company protects its name and its logo
Creative Commons licence => a photographer allows copies if her name is given
Public domain => a very old story may be used freely by all
Digital rights management => a film file opens only on the buyer's device
Plagiarism => a student hands in someone else's text as his own
S Doing it with a computer does not make it legal. | On each line, touch the offence.
[Entering a company's server without permission] {reading its public web site}
{Sending a card to a friend} [sending a virus on purpose]
[Selling copied films] {lending a book}
{Changing your own password} [stealing somebody's password]
[Opening a page under a neighbour's name] {opening a page under your own name}
{Quoting two lines with the author's name} [copying a whole textbook to sell it]
[Threatening a classmate online] {disagreeing politely}
T A computer uses energy, metals and water before it even reaches the shop. | Green computing: sort each habit.
Good for the environment :: repair a laptop instead of throwing it away ; switch off the screens at night ; give an old computer to a club ; print on both sides ; take dead batteries to a collection point ; use a solar panel to charge a tablet
Bad for the environment :: burn old cables in the yard ; leave twenty computers on all weekend ; print every e-mail ; throw a battery into the river ; change phones every six months for fashion
F Rules arrive after the inventions. | Place each event next to its date.
1886 @ Berne Convention on the protection of authors
1988 @ The Morris worm spreads across the young Internet
2000 @ Cameroon's law on copyright and neighbouring rights
2001 @ Creative Commons is founded
2010 @ Cameroon's law on cybersecurity and cybercriminality
2017 @ The WannaCry ransomware hits many countries
2024 @ Cameroon's law on the protection of personal data
# Problem solving and coding
@ k06 Algorithms and languages
= cs3-algorithm Pseudocode and flowcharts
i An algorithm can be written in pseudocode (simple words) or drawn as a flowchart.
i Flowchart symbols: oval for start and end, parallelogram for input and output, rectangle for processing, diamond for a decision.
T Read each step, then imagine its symbol. | Sort each step under its flowchart symbol.
Oval :: Start ; Stop
Parallelogram :: READ price ; PRINT total ; READ name ; PRINT "Welcome"
Rectangle :: total ← price * 3 ; n ← n + 1 ; area ← length * width
Diamond :: Is the mark below 10? ; Is the stock empty? ; Is a greater than b?
P Pseudocode is read from top to bottom. | Put the lines of each algorithm in order.
START > READ length, width > area ← length * width > PRINT area > STOP
START > READ price > new_price ← price - 500 > PRINT new_price > STOP
START > READ minutes > seconds ← minutes * 60 > PRINT seconds > STOP
START > READ mark1, mark2 > total ← mark1 + mark2 > average ← total / 2 > PRINT average > STOP
START > READ kilometres > litres ← kilometres * 8 / 100 > cost ← litres * 800 > PRINT cost > STOP
START > READ side > area ← side * side > cost ← area * 2500 > PRINT cost > STOP
G The algorithm: READ a, READ b, s ← a + b, d ← 2 * s, PRINT d. | Set the value printed.
a = 3 and b = 4 => 14 | 0 100 1
a = 10 and b = 0 => 20 | 0 100 1
a = 25 and b = 5 => 60 | 0 100 1
a = 7 and b = 7 => 28 | 0 100 1
a = 1 and b = 2 => 6 | 0 100 1
a = 40 and b = 6 => 92 | 0 100 1
S One line on each row is wrong or badly placed. | Touch it.
{READ side} {area ← side * side} [PRINT side]: we want the area.
{START} [PRINT total] {READ a, b} {total ← a + b} {STOP}
{READ price} [total ← price + 3] {PRINT total}: we buy 3 loaves.
{READ day} {IF day = "Sunday"} [THEN PRINT "School day"]
{READ hours} [minutes ← hours / 60] {PRINT minutes}
{READ name} [name ← name * 2] {PRINT name}
= cs3-programming Languages, translators, variables, operators
i Machine language is made of 0 and 1. Assembly language uses short codes such as ADD. High-level languages (Python, C, Java) are close to human language.
i A compiler translates the whole program before running. An interpreter translates and runs it line by line. An assembler translates assembly language.
T From the machine to the human being, there are several levels. | Sort each statement.
Machine language :: it is written only with 0 and 1 ; the processor understands it directly ; it needs no translation
Assembly language :: it uses mnemonics such as ADD and MOV ; one instruction usually gives one machine instruction ; an assembler translates it
High-level language :: C, Python and Java are examples ; the same program can run on different types of machine ; it is the easiest for a person to read ; a compiler or an interpreter translates it
V Every value has its type. | Complete each sentence.
A whole number such as 45 is an [integer].
A number with a decimal part such as 12.5 is a [real].
A text such as "Kumba" is a [string].
One single symbol such as "B" is a [character].
TRUE or FALSE is a [Boolean].
A named place whose value can change is a [variable].
A named value that never changes, such as PI, is a [constant].
Giving a value to a name, as in x ← 5, is an [assignment].
+ keyboard ; diagram ; printer
G Multiplication and division are done before addition and subtraction; brackets come first. | Set the final value.
x ← 4 + 3 * 2. Value of x => 10 | 0 60 1
x ← (4 + 3) * 2. Value of x => 14 | 0 60 1
x ← 20 - 8 / 4. Value of x => 18 | 0 60 1
a ← 5, then a ← a + 1. Value of a => 6 | 0 60 1
a ← 6, b ← a, a ← 9. Value of b => 6 | 0 60 1
a ← 2, b ← 3, c ← a * b + b. Value of c => 9 | 0 60 1
O A program goes through several states before it helps anybody. | Put the steps in order.
Understand the problem > Write the algorithm > Type the source code in an editor > Compile the source code > Correct the syntax errors shown by the compiler > Run the program > Test the program with several values > Write the user guide
@ k07 First web pages
= cs3-html The structure of a web page
i HTML describes a page with tags. Most tags go in pairs: <p> opens a paragraph and </p> closes it.
i The head holds the title of the tab; the body holds what the visitor sees.
R A web page is read by the browser, tag by tag. | Match each tag with its role.
<title> => text shown on the tab of the browser
<h1> => largest heading of the page
<p> => paragraph
<br> => goes to a new line
<b> => text in bold
<i> => text in italics
<img> => picture
<a> => link to another page
P Every page has the same skeleton, and tags close in the reverse order. | Put the pieces in order.
<html> > <head> > <title>My town</title> > </head> > <body>Welcome</body> > </html>
<html> > <head></head> > <body> > <h1>Kumbo</h1> > </body> > </html>
<body> > <p> > This word is <b> > very </b> important. > </p> > </body>
<p> > <a href="map.html"> > See the map > </a> > </p>
<body> > <h1>Our club</h1> > <p> > We meet on Friday. > </p> > </body>
<html> > <head><title>Farm</title></head> > <body> > <h1>Our farm</h1> > <p>We grow beans.</p> > </body> > </html>
V The file photo.jpg and the page contact.html are in the same folder. | Complete each line of HTML.
Show the picture: <img [src]="photo.jpg">
Describe the picture for a blind visitor: <img src="photo.jpg" [alt]="Our school">
Link to the page: <a [href]="contact.html">Write to us</a>
Close the link: <a href="contact.html">Write to us[</a>]
Make the largest heading: [<h1>]Our school</h1>
Close the paragraph: <p>Welcome to Mamfe.[</p>]
Go to a new line inside a paragraph: Mamfe[<br>]South West Region
+ link ; <h9> ~ Headings go from h1 to h6. ; <paragraph> ; picture
S One piece of each line stops the page from working properly. | Touch it.
{<h1>} {Welcome} [<h1>]
{<p>} {We sell honey.} [<p/>]
[<img href="cow.jpg">] {<p>Our cow</p>}
{<b>} {Open on Monday} [</i>]
{<head>} [<h1>Home</h1>] {</head>}
[<a src="news.html">] {News} {</a>}
{<title>} {Our farm} [</head>]
= cs3-css Lists, tables and style
i <ol> makes a numbered list, <ul> a list with bullets; each item is in <li>. In a table, <tr> is a row and <td> a cell.
i CSS gives the style: colour, size, alignment. HTML gives the structure.
T Structure or appearance? | Sort each piece of code.
HTML: structure :: <ul> ; <td>Yam</td> ; <h2>Prices</h2> ; <li>Beans</li> ; <tr>
CSS: appearance :: color: green; ; font-size: 18px; ; text-align: center; ; background-color: yellow; ; font-weight: bold;
R The page of the Farmers' Club needs lists and tables. | Match each need with the code.
A list numbered 1, 2, 3 => <ol>
A list with bullets => <ul>
One item of a list => <li>
One row of a table => <tr>
One ordinary cell => <td>
A heading cell, in bold => <th>
The whole table => <table>
P Tags of a list or a table fit inside one another like boxes. | Put the pieces in order.
<ol> > <li>Dig the soil</li> > <li>Plant the seeds</li> > <li>Harvest</li> > </ol>
<table> > <tr> > <td>Yam</td><td>500</td> > </tr> > </table>
<ul> > <li> > Honey > </li> > </ul>
<table> > <tr><th>Town</th><th>Region</th></tr> > <tr><td>Buea</td> > <td>South West</td></tr> > </table>
<table> > <tr> > <th>Crop</th><th>Price</th> > </tr> > <tr><td>Maize</td><td>200</td></tr> > </table>
<body> > <h1>Steps</h1> > <ol> > <li>First</li><li>Last</li> > </ol> > </body>
G Read the code and imagine the result. | Set each number.
<ul> with 4 <li> elements inside: bullets shown => 4 | 0 20 1
Table of 3 <tr>, each with 4 <td>: cells => 12 cells | 0 40 1
Table with 1 row of headings and 5 other rows: <tr> elements => 6 | 0 40 1
<ol> with 7 <li> elements: number shown on the last line => 7 | 0 20 1
Page with 3 <p> and 2 <br> inside each: <br> elements => 6 | 0 20 1
Table of 5 rows and 2 columns, one cell empty: cells with text => 9 cells | 0 40 1
`, { classe: { curriculum: "CM-EN", level: "FORM_3" } });
