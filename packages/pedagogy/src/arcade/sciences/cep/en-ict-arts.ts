/** Class 6 : ICT, arts et travaux pratiques, sport, cultures nationales. Suit le curriculum officiel du niveau 3 (sous-système anglophone). */
import { fiches } from "./fiches";

export const EN_ICT = fiches("ICT", String.raw`
# The computer
@ n01 The computer and its parts
= ict-devices Ports and devices
i An input device sends information into the computer. An output device brings it out.
i A device is connected through a port, such as a USB port, or without a cable.
T In or out? | Sort each device.
Input :: keyboard ; mouse ; microphone ; scanner ; webcam
Output :: monitor ; printer ; loudspeaker ; headphones ; projector
R What is it for? | Match each device with its use.
keyboard => typing words
printer => putting a page on paper
microphone => recording a voice
monitor => showing the picture
USB drive => carrying files from one computer to another
webcam => filming the user
R Find the right port. | Match each device with its connection.
USB drive => USB port
projector => HDMI port
headphones => round audio socket
memory card => thin card slot
network cable => Ethernet port
O You use a USB drive. | Put the steps in order.
Plug the drive into the USB port > Open the drive on the screen > Copy your file > Eject the drive safely > Unplug the drive
= ict-os Operating systems
i The operating system starts the computer and runs the programs and the devices.
i Windows, macOS and Linux run computers. Android and iOS run phones and tablets.
T Operating system or application? | Sort each one.
Operating system :: Windows ; Linux ; Android ; macOS
Application :: a word processor ; a calculator ; a drawing program ; a chess game
R Which system runs it? | Match each machine with a system that it uses.
an iPhone => iOS
a Mac computer => macOS
many phones from different makers => Android
most office computers => Windows
O Start and stop the computer properly. | Put the steps in order.
Press the power button > Wait for the desktop > Open a program > Save your work > Close the program > Choose Shut down
T What does the operating system do? | Sort each job.
Job of the operating system :: starts the computer ; runs the printer ; keeps files in folders ; opens the programs
Job of the user :: chooses the title of a letter ; writes a story ; decides whom to write to
@ n02 Files and documents
= ict-folders Files and folders
i A file holds your work. A folder holds files. A clear name helps you to find them again.
i The end of a file name shows its type: .jpg for a photo, .mp3 for sound.
O Make a folder for your homework. | Put the steps in order.
Open the place where you want the folder > Right-click on an empty space > Choose New, then Folder > Type a name > Press Enter
T A good name says what is inside. | Sort each file name.
Clear name :: science-homework-plants ; letter-to-grandmother ; class6-timetable
Unclear name :: aaa ; new ; document1 ; xyz-2
R The ending shows the type. | Match each file with its type.
goat.jpg => a picture
song.mp3 => a sound
story.docx => a text document
marks.xlsx => a spreadsheet
dance.mp4 => a video
T Tidy the computer of the school. | Sort each file into its folder.
Music :: choir.mp3 ; drums.mp3 ; anthem.mp3
Pictures :: football-team.jpg ; school-gate.png ; mango-tree.jpg
Texts :: report.docx ; invitation.docx ; poem.docx
= ict-word Word processing
i Type first, then format: bold, size, colour, alignment. Save often.
i A red wavy line often shows a spelling mistake. Portrait pages are tall, landscape pages are wide.
R What does each tool do? | Match each tool with its effect.
Bold => makes the letters thicker
Italic => makes the letters lean
Underline => draws a line under the words
Undo => cancels the last action
Spelling check => finds misspelt words
Print => puts the page on paper
R Two keys do it faster. | Match each shortcut with its action.
Ctrl + C => copy
Ctrl + V => paste
Ctrl + S => save
Ctrl + Z => undo
Ctrl + P => print
O You type an invitation. | Put the steps in order.
Open a new document > Type the text > Correct the spelling > Choose the letters and colours > Save the file > Print the invitation
T Portrait or landscape? | Sort each page.
Portrait (tall) :: a letter ; a story ; an essay
Landscape (wide) :: a table with ten columns ; a certificate to hang on the wall ; a wide class photo
@ n03 Data
= ict-spreadsheet Spreadsheets and charts
i A spreadsheet has columns with letters and rows with numbers. Their crossing is a cell, such as B3.
i A formula starts with the equals sign. Sorting puts data in order.
R Learn the words. | Match each word with its meaning.
column => cells one above the other, named by a letter
row => cells side by side, named by a number
cell => one box of the table
formula => calculation that starts with =
chart => drawing made from numbers
R Cells B1 = 10, B2 = 20, B3 = 30. | Match each formula with its result.
=B1+B2 => 30
=B3-B1 => 20
=B1*B2 => 200
=B1+B2+B3 => 60
=B2/B1 => 2
T Which chart is best? | Sort each piece of information.
Bar chart (compare) :: number of pupils in each class ; bags of maize sold by four farmers ; books read by each group
Line graph (change over time) :: temperature hour after hour ; height of a plant week after week ; rainfall month after month
O You make a chart of the marks. | Put the steps in order.
Type the names and marks > Select the cells > Choose Insert, then Chart > Choose the kind of chart > Give the chart a title
= ict-scratch Scratch: variables and operators
i In Scratch, you build a program with blocks. The computer follows them one by one, from top to bottom.
i A variable is a box with a name that keeps a value, such as the score. Debugging is finding and correcting mistakes.
R What does each block do? | Match each block with its effect.
when green flag clicked => starts the program
move 10 steps => makes the sprite walk
repeat 4 => does the same thing four times
wait 1 second => makes a short pause
if ... then => acts only when a condition is true
set score to 0 => gives a value to the variable
R The variable score is 5. | Match each instruction with the new score.
change score by 1 => 6
set score to 0 => 0
set score to score * 2 => 10
change score by -2 => 3
set score to 10 - score + 2 => 7
O The cat must walk, stop, then say hello. | Put the blocks in order.
when green flag clicked > set score to 0 > move 50 steps > wait 1 second > say Hello!
O The program does not work. | Put the steps of debugging in order.
Run the program > Notice what goes wrong > Find the wrong block > Change the block > Test the program again
# Internet and safety
@ n04 The Internet
= ict-web Browsers, websites and search
i A browser is a program that opens websites. A search engine finds pages from keywords.
i Check information in at least two trustworthy places.
R Learn the words. | Match each word with its meaning.
browser => program that opens websites
website => group of pages on the Internet
search engine => tool that finds pages
keyword => important word typed in a search
link => word or picture that opens another page
download => copy a file from the Internet to your device
O You look for information on volcanoes. | Put the steps in order.
Open the browser > Go to a search engine > Type "volcanoes Cameroon" > Choose a trustworthy site > Read and take notes > Check on another site
T You want to know how bees make honey. | Sort each choice of keywords.
Good keywords :: how bees make honey ; bees honey ; making of honey by bees
Poor keywords :: animals ; I have homework please help ; insects and other things ; nice pictures
T Can you trust the page? | Sort each clue.
Trustworthy :: the author's name is given ; the date is recent ; other good sites say the same ; it is the site of a museum
Doubtful :: no author ; it promises money for a click ; many spelling mistakes ; it asks you to share it quickly to have luck
= ict-email E-mail
i An e-mail address has a name, the sign @, then the name of the service.
i To send a file with an e-mail, attach it. Do not open an attachment from someone you do not know.
R Every box has its use. | Match each part of an e-mail with its use.
To => address of the person who receives it
Subject => short title of the message
Attachment => file sent with the message
Send => button that posts the message
Reply => button to answer
O You send a photo to your aunt. | Put the steps in order.
Click on New message > Type your aunt's address > Write a subject > Write the message > Attach the photo > Click on Send
T Does it have the form of an e-mail address? | Sort each one.
Right form :: awa@example.com ; school6@example.org ; ngwa.paul@example.net
Wrong form :: awa.example.com ; awa@ ; www.example.com ; paul ngwa@example
T A message arrives. | Sort each one.
Can be opened :: your teacher sends the lesson you asked for ; your cousin sends holiday photos after calling you
Be careful, ask an adult :: you have won a car, click here ; a stranger asks for your password ; an unknown sender attaches a file ; your account will close in one hour, hurry
@ n05 Using ICT with care
= ict-social Social media and ethics
i Never give your password, address or school to a stranger online. Ask before you post a photo of someone.
i Be as polite online as you are face to face.
T Before you click, think. | Sort each action.
Responsible :: asking a friend before posting their photo ; telling an adult about a rude message ; keeping your password secret ; being polite in a group chat
Not responsible :: sharing a rumour ; posting your home address ; laughing at someone in a comment ; meeting an online stranger alone
R Dangers on the Internet have names. | Match each word with its meaning.
scam => trick to steal money
spam => unwanted messages sent to many people
cyberbullying => hurting someone online again and again
hacking => entering an account without permission
fake news => false information made to look true
O Someone sends you cruel messages. | Put the actions in order.
Do not answer > Keep a copy of the messages > Show them to an adult you trust > The adult reports the sender
T Is it a strong password? | Sort each one by the way it is made.
Strong :: long, with letters, numbers and signs ; four unrelated words joined with numbers ; different for each account
Weak :: your first name ; 123456 ; your date of birth ; the word password
= ict-copyright Copyright, viruses and care of devices
i Copyright protects the person who made a song, a photo or a text. Ask, or say where it comes from.
i A virus is a program that harms computers. An antivirus finds and removes it.
T Does it respect the author? | Sort each action.
Respects copyright :: naming the author of a poem ; asking to use a photo ; using a picture that is free to use ; taking your own photo
Breaks copyright :: copying a film to sell it ; copying a text and signing your own name ; selling copies of a song without permission
T Where do viruses come from? | Sort each action.
Protects the computer :: updating the antivirus ; scanning a USB drive ; downloading from official sites ; refusing unknown attachments
Puts it at risk :: opening every link ; using pirated games ; switching off the antivirus ; plugging in a USB drive found in the street
T Look after the equipment. | Sort each action.
Good care :: wiping the screen with a soft dry cloth ; covering the computer against dust ; washing hands before typing ; shutting down properly
Bad care :: drinking juice near the keyboard ; pulling out the plug to stop it ; leaving it in the sun ; piling books on the laptop
R Take care of yourself too. | Match each problem with a good habit.
tired eyes => look far away for a moment
sore back => sit up straight
sleeping badly => switch off screens before bedtime
hot laptop => keep the air holes clear
`, { level: "CLASS_6" });

export const EN_ARTS = fiches("EDUCATION_ARTISTIQUE", String.raw`
# Visual arts
@ o01 Painting and photography
= art-painting Painting and colours
i The primary colours in painting are red, yellow and blue. Mix two of them to get a secondary colour.
i Red, orange and yellow are warm colours. Blue and green are cool colours.
R Mix two paints. | Match each mixture with its colour.
red and yellow => orange
blue and yellow => green
red and blue => purple
black and white => grey
red and white => pink
T Two families of colours. | Sort each colour.
Warm :: red ; orange ; yellow
Cool :: blue ; green ; blue-green
R The painter prepares. | Match each object with its use.
palette => mixing colours
brush => spreading paint
canvas => surface to paint on
easel => holding the picture upright
jar of water => rinsing the brush
O You paint a landscape. | Put the steps in order.
Look at the landscape > Draw a light sketch > Mix the colours > Paint the background > Paint the details > Let the picture dry
= art-photo Photography and architecture
i For a good photo: hold the camera still, put the light behind you, and choose what to show.
i An architect draws the plan of a house before it is built.
O You take a photo of your class. | Put the steps in order.
Choose a place with good light > Ask everyone to stand close together > Point the camera at the group > Press the button > Look at the result
T Good photo or bad photo? | Sort each choice.
Good photo :: the light falls on the faces ; the camera is held still ; the whole group is in the frame
Bad photo :: a finger is on the lens ; the heads are cut off ; the camera is moving ; the sun shines into the lens
R A house plan uses names. | Match each room with its use.
kitchen => cooking
bedroom => sleeping
living room => receiving visitors
bathroom => washing
veranda => sitting outside in the shade
O A house begins on paper. | Put the steps in order.
Measure the land > Draw the plan > Dig the foundations > Build the walls > Put on the roof > Paint the walls
# Performing arts
@ o02 Music, dance and theatre
= art-music Musical instruments
i Percussion instruments are struck or shaken. Wind instruments are blown. String instruments are plucked or bowed.
i In tonic sol-fa, the notes are doh, ray, me, fah, soh, lah, te, doh.
T How do we play it? | Sort each instrument.
Percussion :: drum ; xylophone ; rattle ; gong
Wind :: flute ; trumpet ; whistle ; animal horn
Strings :: guitar ; violin ; harp
O Sing the scale. | Put the notes in order, from the lowest to the highest.
doh > ray > me > fah > soh > lah > te
R Learn the words of music. | Match each word with its meaning.
rhythm => pattern of beats
melody => tune that you can sing
choir => group of singers
conductor => person who leads the musicians
chorus => part of a song that comes back
T Loud or soft, fast or slow? | Sort each clue.
Music for a lullaby :: slow ; soft ; gentle voice
Music for a celebration :: fast ; loud ; many drums ; clapping hands
= art-theatre Dance and drama
i A play has characters, a setting, dialogue and stage directions.
i In mime, the actor uses gestures and no words.
R Backstage, everyone has a job. | Match each person with the work.
actor => plays a character
director => guides the actors
playwright => writes the play
costume maker => prepares the clothes
audience => watches the show
T What do we find in a play? | Sort each item.
On stage :: costumes ; actors ; scenery ; props
Not on stage :: ticket seller ; audience ; poster on the street
O The class prepares a short play. | Put the steps in order.
Choose a story > Write the dialogue > Share out the parts > Learn the lines > Rehearse on stage > Perform for the parents
T Speech or gesture? | Sort each action of an actor.
Uses the voice :: whispering a secret ; shouting for help ; singing a song
Uses the body only :: pretending to climb a ladder ; waving goodbye ; bending like an old man
# Crafts and home
@ o03 Making things
= art-crafts Moulding, weaving and folding
i Clay is moulded when it is wet. It dries slowly in the shade, then it is fired to become hard.
i To weave, pass one strand over, then under the next.
O A potter makes a bowl. | Put the steps in order.
Dig the clay > Remove the stones > Knead the clay > Shape the bowl > Let it dry > Fire it > Decorate it with paint
R What do we make with it? | Match each material with an object.
clay => a pot
raffia => a mat
wood => a stool
wool => a knitted cap
palm fronds => a broom
R Each craft has its worker. | Match each craft with its worker.
making pots => potter
weaving cloth => weaver
carving masks => sculptor
making furniture => carpenter
sewing clothes => tailor
T Safe craft work. | Sort each action.
Safe :: cutting away from your body ; putting the blade back in its case ; working on a steady table ; picking up needles after work
Dangerous :: running with scissors ; leaving a blade on the floor ; testing a blade with a finger ; throwing a tool to a friend
= art-needlework Needlework and laundry
i A running stitch goes in and out in a line. A button needs several passes through its holes and a knot.
i Sort the clothes before washing: white clothes on one side, coloured ones on the other.
O A shirt has lost a button. | Put the steps in order.
Thread the needle > Tie a knot > Pass the needle through the holes several times > Tie a knot at the back > Cut the thread
O It is washing day. | Put the steps in order.
Sort the clothes by colour > Soak them > Wash them with soap > Rinse them in clean water > Wring them > Hang them in the sun > Iron them
R The sewing box. | Match each object with its use.
needle => pulls the thread through cloth
thimble => protects the finger
scissors => cut the cloth
tape measure => takes measurements
chalk => marks the cloth
zip => closes a skirt or a bag
T White or coloured? | Sort each piece of clothing into its basin.
Whites :: white school shirt ; white socks ; white tablecloth
Colours :: red dress ; blue jeans ; green football shirt ; black trousers
@ o04 Home and farm
= art-home Food, table and house care
i Wash hands, foods and tools before cooking. Keep raw meat away from cooked food.
i Food can be kept by drying, smoking, salting or cooling.
R Each room needs care. | Match each job with the tool.
sweeping the floor => broom
washing the floor => mop and bucket
dusting the shelves => soft cloth
cleaning the toilet => toilet brush
R How is it kept? | Match each food with a way of keeping it.
fish from the river => smoked
maize for the year => dried and stored
fresh milk => kept in the fridge
ripe mangoes => made into jam
T Clean kitchen, healthy family. | Sort each action.
Hygienic :: washing vegetables ; covering the pots ; washing hands before cooking ; using a clean knife
Not hygienic :: leaving meat with flies ; tasting and putting the spoon back in the pot ; using dirty water ; coughing over the food
O The table must be ready before the guests arrive. | Put the steps in order.
Wipe the table > Spread the tablecloth > Put out the plates > Add the cutlery and glasses > Bring the food > Call the guests
= art-farm Farming and keeping animals
i A good farmer clears, tills, plants, weeds, then harvests. Compost and animal dung feed the soil.
i Animals need clean water, food, a dry shelter and the vet when they are ill.
O A farmer grows maize. | Put the steps in order.
Clear the land > Till the soil > Plant the seeds > Weed the field > Harvest the cobs > Dry the grain
R Farm tools. | Match each tool with its use.
hoe => tilling the soil
cutlass => clearing the bush
watering can => watering the plants
wheelbarrow => carrying soil
rake => gathering dead leaves
R Every animal has a home. | Match each animal with its shelter.
pig => pigsty
hen => henhouse
rabbit => hutch
cow => cowshed
bee => beehive
T Look after the animals. | Sort each action.
Good :: giving clean water every day ; cleaning the shelter ; calling the vet for a sick animal ; keeping new animals apart at first
Bad :: leaving wet dirty straw ; giving mouldy food ; crowding too many hens ; hiding a sick goat among the others
`, { level: "CLASS_6" });

export const EN_CULTURE = fiches("CULTURES_NATIONALES", String.raw`
# Our cultures
@ q01 Languages and culture
= cul-languages The languages of Cameroon
i Cameroon has more than 200 national languages, and two official languages: English and French.
i All languages have the same value. Learning another one helps us to understand each other.
R In which region is it mostly spoken? | Match each language with a region.
Lamnso => North West
Mokpwe => South West
Shupamem => West
Duala => Littoral
Ewondo => Centre
Bulu => South
Fulfulde => Adamawa
T Official or national? | Sort each language.
Official language :: English ; French
National language :: Lamnso ; Duala ; Ewondo ; Fulfulde ; Ghomala
T Why should we keep our languages alive? | Sort each sentence: true or false?
True :: Grandparents tell stories in them. ; They carry proverbs and songs. ; They can be written. ; A child can learn several languages.
False :: They cannot be written. ; Only one national language exists. ; Speaking one makes you forget English.
R Learn the words. | Match each word with its meaning.
mother tongue => first language a child learns at home
official language => language used by the state
bilingual => able to speak two languages
dialect => local form of a language
translator => person who puts a text into another language
= cul-symbols Symbols, dress and food
i Culture is a way of life: language, food, dress, music, dance, art and stories.
i Respect every culture, your own and that of others.
R Every area has well-known dishes. | Match each dish with its description.
achu => pounded cocoyam with yellow soup
eru => shredded leaves cooked with waterleaf
ndole => bitter leaves with groundnuts
fufu corn => stiff maize paste
koki => steamed bean pudding
R Objects tell a story. | Match each object with its use.
talking drum => sends messages
carved stool => seat of honour for a leader
toghu => embroidered cloth of the Grassfields
mask => worn during some ceremonies
calabash => holds water or palm wine
T Part of culture? | Sort each item.
Culture :: a wedding song ; a traditional dance ; a proverb ; a way of greeting
Nature :: a waterfall ; a volcano ; the rainy season ; a wild river
T Meeting another culture. | Sort each reaction.
Respectful :: asking questions politely ; tasting a new dish ; learning a greeting ; listening to the explanation
Not respectful :: mocking a dress ; refusing to greet ; laughing at a name
@ q02 Stories and wisdom
= cul-stories Folktales
i A folktale is passed on by word of mouth. Animals often speak and act like people.
i A folktale usually ends with a lesson.
R Animals play a part. | Match each animal with its usual character in folktales.
tortoise => clever and patient
lion => strong and proud
hare => quick and tricky
hyena => greedy
O Tortoise and the birds. | Put the story in order.
The birds are invited to a feast in the sky > Tortoise asks each bird for a feather > Tortoise flies up with them > Tortoise eats all the best food > The angry birds take back their feathers > Tortoise falls and his shell cracks
T Folktale or true report? | Sort each beginning.
Folktale :: Once upon a time, when animals could talk ; Long ago, the sky was so low that people could touch it ; In those days, the leopard had no spots
True report :: Yesterday, the council opened a new bridge ; The school has 300 pupils ; It rained for three hours on Monday
R What does the story teach? | Match each story with its lesson.
Hare laughs at Tortoise, then loses the race => Do not be too proud.
Two friends share their last yam => Sharing makes friends.
The greedy hyena eats until it cannot run => Greed brings trouble.
The ants carry a big leaf together => Together we are stronger.
= cul-proverbs Proverbs and customs
i A proverb is a short sentence full of wisdom. Its meaning is hidden behind a picture.
i Customs mark the great moments of life: birth, naming, marriage, death.
R Find the hidden meaning. | Match each proverb with its meaning.
One finger cannot tie a bundle. => We need each other.
Little by little, the bird builds its nest. => Be patient and keep going.
Look before you leap. => Think before you act.
A stitch in time saves nine. => Solve a small problem at once.
Too many cooks spoil the broth. => Too many leaders cause confusion.
T Which event is it? | Sort each custom.
Birth :: giving the baby a name ; visiting the new mother ; bringing gifts for the baby
Marriage :: the two families meet ; the bride and groom wear fine clothes ; guests dance for the couple
Mourning :: visiting a family that has lost someone ; sharing memories of the dead person
T Proverb or ordinary sentence? | Sort each sentence.
Proverb :: The early bird catches the worm. ; Where there is smoke, there is fire. ; All that glitters is not gold.
Ordinary sentence :: The bus leaves at seven. ; My uncle has four goats. ; The well is near the school.
R Which proverb fits? | Match each situation with a proverb.
The whole class cleans the yard in ten minutes. => Many hands make light work.
Paul arrives first and gets the best seat. => The early bird catches the worm.
Awa fails, tries again and succeeds. => If at first you do not succeed, try again.
Ali buys a shiny watch that breaks at once. => All that glitters is not gold.
`, { level: "CLASS_6" });

export const EN_SPORT = fiches("EPS", String.raw`
# Moving and playing
@ p01 Athletics and games
= spo-athletics Athletics
i Warm up before sport, and cool down afterwards.
i Athletics has running, jumping and throwing events.
T Run, jump or throw? | Sort each event.
Running :: 100 metres ; relay race ; hurdles
Jumping :: long jump ; high jump ; triple jump
Throwing :: shot put ; javelin ; discus
O You take part in the long jump. | Put the actions in order.
Run up fast > Push off with one foot on the board > Fly with your body forward > Land in the sand with both feet > Walk out forwards
O The relay team is ready. | Put the actions in order.
The first runner hears the signal > The first runner sprints with the baton > The next runner starts to move > The baton passes from hand to hand > The last runner crosses the line
R What do we need? | Match each event with the equipment.
relay race => baton
high jump => bar and mat
shot put => heavy metal ball
100 metres => starting blocks
long jump => sandpit
= spo-games Team games
i Every team game has rules, a referee and fair play.
i Football has 11 players a side, handball 7, volleyball 6 and basketball 5.
R How many players are on the field for one team? | Match each game with the number.
football => 11
handball => 7
volleyball => 6
basketball => 5
R Every game has its goal. | Match each game with the way to score.
football => the ball crosses the goal line, without the hands
basketball => the ball drops through the hoop
volleyball => the ball touches the floor on the other side of the net
handball => the ball is thrown into the goal
T Hands or feet? | Sort each game.
Played mainly with the hands :: handball ; basketball ; volleyball
Played mainly with the feet :: football ; futsal
T Fair play counts more than the score. | Sort each behaviour.
Fair play :: shaking hands after the match ; accepting the referee's decision ; helping a fallen player ; congratulating the winners
Not fair play :: tripping an opponent ; insulting the referee ; pretending to be hurt ; hiding the ball
@ p02 Safe and healthy sport
= spo-warmup Warming up and the body
i A warm-up makes the heart beat faster and prepares the muscles.
i Drink water before, during and after exercise.
O A good sports lesson has an order. | Put the steps in order.
Put on sports clothes > Jog slowly to warm up > Stretch and turn the joints > Play the game > Walk and breathe calmly > Wash and change clothes
T What happens to the body during a race? | Sort each fact.
Increases :: the heartbeat ; the breathing ; the body heat ; the sweat
Decreases :: the water in the body ; the energy left in the muscles
R Every exercise trains something. | Match each exercise with what it improves.
long run => stamina
stretching => suppleness
lifting your own body => strength
standing on one foot => balance
short sprint => speed
T Before or after sport? | Sort each action.
Before :: warm up ; tie your laces ; check the ground for stones
After :: cool down ; have a wash ; put the equipment away
= spo-safety Safety in sport
i Play on a clean ground, with the right shoes, and stop when you feel pain.
i In water, never swim alone and never without an adult.
T Safe or dangerous? | Sort each action.
Safe :: removing stones from the pitch ; taking off a watch before playing ; swimming with an adult nearby ; resting when dizzy
Dangerous :: diving into water you do not know ; playing barefoot on broken glass ; throwing a javelin near other pupils ; running in the midday sun without water
O A player twists an ankle. | Put the actions in order.
Stop the game > Help the player to sit down > Take the weight off the foot > Cool the ankle with a cold cloth > Call an adult or a health worker
R Protect each part of the body. | Match each object with what it protects.
helmet => head
shin guards => lower legs
goalkeeper's gloves => hands
trainers => feet
R Something is wrong. | Match each sign with the right action.
very thirsty => drink water
bleeding knee => clean and cover it
chest pain => stop and call an adult
too hot => rest in the shade
`, { level: "CLASS_6" });
