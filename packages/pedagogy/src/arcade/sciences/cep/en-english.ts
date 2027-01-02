/** Class 6 : English Language and Literature. Suit le curriculum officiel du niveau 3 (sous-système anglophone). */
import { fiches } from "./fiches";

export const EN_ENGLISH = fiches("ENGLISH_LANGUAGE", String.raw`
# Grammar: words
@ h01 Nouns
= eng-noun-kinds Kinds of nouns
i A common noun names any person, place or thing. A proper noun is a special name and starts with a capital letter.
i An abstract noun names something you cannot touch, like honesty. A collective noun names a group, like a team.
T Every noun has its family. | Sort each noun.
Common noun :: teacher ; river ; market ; goat ; village
Proper noun :: Bamenda ; Monday ; Awa ; Cameroon ; Mount Fako
Abstract noun :: courage ; honesty ; friendship ; hunger ; joy
T Can you touch it? | Sort each noun: concrete or abstract.
Concrete :: bucket ; mango ; blackboard ; drum ; shoe
Abstract :: patience ; fear ; wisdom ; freedom ; kindness
R A collective noun names a whole group. | Match each group with its collective noun.
cattle => a herd
bees => a swarm
players => a team
soldiers => an army
birds in the sky => a flock
fish swimming together => a shoal
R One word in each sentence is a noun of a certain kind. | Match each sentence with its noun.
Limbe is by the sea. => proper noun: Limbe
Honesty is always best. => abstract noun: honesty
The choir sang well. => collective noun: choir
She broke a cup. => concrete noun: cup
= eng-plurals Plurals of nouns
i Most nouns add s. Nouns in s, x, ch and sh add es. After a consonant, y becomes ies.
i Some plurals are irregular: child, children; tooth, teeth. Uncountable nouns, like water, have no plural.
R Form the plural. | Match each noun with its plural.
baby => babies
box => boxes
knife => knives
child => children
tooth => teeth
monkey => monkeys
hero => heroes
T Can we count it? | Sort each noun.
Countable :: orange ; bottle ; chair ; idea ; coin
Uncountable :: water ; rice ; advice ; furniture ; sand
T A pupil has written some plurals. | Sort them: right or wrong?
Right :: leaves ; women ; potatoes ; keys ; sheep
Wrong :: childs ~ The plural of child is children. ; mouses ~ The plural of mouse is mice. ; ladys ~ The plural of lady is ladies. ; foots ~ The plural of foot is feet. ; churchs ~ The plural of church is churches.
P The nouns have been put in the plural. | Put the words in order.
The babies > are > sleeping.
The women > carried > three boxes > to market.
Two mice > ate > the potatoes > in the kitchen > last night.
@ h02 Articles and adjectives
= eng-articles A, an and the
i Use a before a consonant sound and an before a vowel sound: a goat, an egg, an hour, a uniform.
i Use the when we know exactly which one we mean.
T Listen to the first sound, not only the first letter. | Sort each word: a or an?
a :: uniform ~ It begins with the sound "you". ; mango ; university ~ It begins with the sound "you". ; teacher ; house
an :: hour ~ The h is silent. ; orange ; umbrella ; honest man ~ The h is silent. ; elephant ; insect
R One article is missing in each sentence. | Match each sentence with its article.
... sun rises in the east. => the, because there is only one
I ate ... apple. => an, before a vowel sound
She is ... nurse. => a, before a consonant sound
Water is good for health. => no article, we speak of water in general
T A pupil has used articles. | Sort each phrase: right or wrong?
Right :: an egg ; a village ; the moon ; an old man ; a European
Wrong :: a orange ; an school ; a hour ; an yellow bag ; a ant
P Each group of words begins with an article. | Put the words in order.
The farmer > has > an old hoe.
A dog > chased > the goats > across the field.
An honest boy > returned > the purse > to the owner.
= eng-adjectives Adjectives and comparison
i An adjective describes a noun. To compare two things, use words like taller or more careful. To compare three or more, use the tallest or the most careful.
i Some adjectives are irregular: good, better, best; bad, worse, worst.
R Compare two things. | Match each adjective with its comparative.
good => better
bad => worse
tall => taller
happy => happier
big => bigger
beautiful => more beautiful
far => farther
T How many things are compared? | Sort each phrase.
Two things :: taller than Paul ; more careful than me ; worse than yesterday ; heavier than the bag ; better than before
Three things or more :: the tallest of all ; the most careful girl ; the worst storm this year ; the heaviest bag here ; the best in the class
T A proper adjective comes from a proper noun and takes a capital letter. | Sort each adjective.
Proper adjective :: Cameroonian ; African ; English ; Nigerian ; French
Common adjective :: brave ; round ; sweet ; noisy ; green
P These sentences compare people and things. | Put the words in order.
This bag > is heavier > than that one.
Bih > is > the fastest runner > in our class.
A lorry > is more expensive > than a motorbike > in every town.
@ h03 Pronouns
= eng-pronouns Subject and object pronouns
i A subject pronoun does the action: I, you, he, she, it, we, they.
i An object pronoun receives the action: me, you, him, her, it, us, them.
R A pronoun replaces a noun. | Match each group of words with its subject pronoun.
Ali and Bih => they
my sister => she
my father => he
the table => it
Paul and I => we
T Who does the action, who receives it? | Sort each pronoun.
Subject pronoun :: I ; he ; she ; we ; they
Object pronoun :: me ; him ; her ; us ; them
R Replace the last words by a pronoun. | Match each sentence with the short one.
I saw Paul. => I saw him.
I saw my mother. => I saw her.
I saw the pupils. => I saw them.
I saw the car. => I saw it.
Ali called my friend and me. => Ali called us.
T Two friends talk. | Sort each sentence: right or wrong?
Right :: She and I are friends. ; Give it to me. ; They helped us. ; He sat between Ali and me.
Wrong :: Me am tired. ; Her is my aunt. ; Him went home. ; Us like football. ; Give the book to she.
= eng-pronouns-more Possessive, reflexive and reciprocal pronouns
i Possessive: mine, yours, his, hers, ours, theirs. Reflexive: myself, yourself, himself, herself, itself, ourselves, themselves.
i Each other shows that two people do the same thing to one another.
R The book has an owner. | Match each sentence with the short one.
This is my book. => It is mine.
This is your book. => It is yours.
This is her book. => It is hers.
This is our book. => It is ours.
This is their book. => It is theirs.
R The person does the action to himself or herself. | Match each beginning with its end.
I washed => myself.
Paul hurt => himself.
Rose looked at => herself in the mirror.
We enjoyed => ourselves at the party.
The children dressed => themselves.
The cat licked => itself.
T Every pronoun has a job. | Sort each pronoun.
Possessive :: mine ; hers ; ours ; theirs
Reflexive :: myself ; herself ; ourselves ; themselves
T Read carefully. | Sort each sentence: right or wrong?
Right :: The two friends help each other. ; That bag is mine. ; She made the cake herself. ; The blue house is ours.
Wrong :: That bag is my. ; He cut hisself. ; They washed theirselves. ; This pen is her's.
@ h04 Verbs
= eng-regular-irregular Regular and irregular verbs
i A regular verb takes ed in the past: play, played. An irregular verb changes in its own way: go, went.
i Helping verbs, like be, have, do, can and will, work with a main verb.
R Say it in the past. | Match each verb with its past form.
go => went
eat => ate
buy => bought
write => wrote
teach => taught
see => saw
bring => brought
T Does it simply take ed? | Sort each verb.
Regular :: play ; wash ; help ; cook ; jump
Irregular :: run ; sing ; take ; drink ; sleep
T Find the job of the verb in capital letters. | Sort each sentence.
Helping verb :: She IS reading. ; They HAVE finished. ; We WILL travel. ; Ali CAN swim.
Main verb :: She READS well. ; They FINISHED early. ; We TRAVEL by bus. ; Ali SWIMS fast.
R After have or has, use the past participle. | Match each verb with its past participle.
write => written
break => broken
eat => eaten
drink => drunk
give => given
speak => spoken
= eng-simple-tenses Present, past and future
i Simple present: a habit. Simple past: a finished action. Simple future: will and the verb.
i With he, she or it, the simple present takes s: she walks.
T When does it happen? | Sort each sentence.
Present :: Mother sells fish. ; We go to school every day. ; The sun rises in the east.
Past :: Mother sold fish. ; We went to Kribi last year. ; The rain stopped at noon.
Future :: Mother will sell fish. ; We will go to Kribi. ; The rain will stop soon.
R A time word tells you the tense. | Match each beginning with its end.
Every morning, Ali => sweeps the yard.
Yesterday, Ali => swept the yard.
Tomorrow, Ali => will sweep the yard.
Right now, Ali => is sweeping the yard.
T Look at the subject and the verb. | Sort each sentence: right or wrong?
Right :: She walks to school. ; They play football. ; The dogs bark at night. ; He has a brother.
Wrong :: She walk to school. ; They plays football. ; The dog bark at night. ; He have a brother.
P The sentences tell what happened, happens or will happen. | Put the words in order.
We > will visit > our aunt > tomorrow.
The nurse > gave > the baby > a vaccine > yesterday.
My brothers > fetch > water > every evening.
@ h05 Perfect and continuous tenses
= eng-perfect The perfect tenses
i Present perfect: have or has and the past participle. The action is finished and still matters now.
i Past perfect: had and the past participle. It happened before another past action.
R Name the tense. | Match each sentence with its tense.
I have eaten. => present perfect
I had eaten. => past perfect
I will have eaten. => future perfect
I ate. => simple past
T Choose the right helping verb. | Sort each subject: have or has?
have :: I ; we ; the pupils ; Ali and Bih ; you
has :: she ; the teacher ; Ali ; it ; my mother
O Two actions, and one came first. | Put the story in order, from the first action to the last.
The train had left the station > We arrived too late > We sat down to wait > The next train came > We travelled home
T Read the verb group. | Sort each sentence: right or wrong?
Right :: She has written a letter. ; We had finished before noon. ; They have gone home. ; He has broken the cup.
Wrong :: She has wrote a letter. ; We had finish before noon. ; They has gone home. ; He have broken the cup.
= eng-continuous The continuous tenses
i Continuous tenses use be and the ing form: I am reading. The action goes on for some time.
i Past continuous: I was reading. Future continuous: I will be reading.
R Name the tense. | Match each sentence with its tense.
She is cooking. => present continuous
She was cooking. => past continuous
She will be cooking. => future continuous
She has been cooking. => present perfect continuous
T Add ing carefully. | Sort each word: right or wrong?
Right spelling :: running ; writing ; playing ; sitting ; dancing
Wrong spelling :: runing ; writeing ; siting on a chair ; danceing ; swiming
P Something is going on. | Put the words in order.
The girls > are > skipping.
The baby > was > sleeping > when the phone rang.
Tomorrow > at this time > we > will be > travelling.
T Is the action going on at that moment? | Sort each sentence.
Going on :: They are planting maize. ; He was fishing. ; I am listening. ; We will be singing.
Not shown as going on :: They planted maize. ; He fishes on Saturdays. ; I listened. ; We will sing.
@ h06 Adverbs and prepositions
= eng-adverbs Adverbs of manner, place and time
i An adverb tells how, where or when. Many adverbs of manner end in ly.
i An adverb can describe a verb, an adjective or another adverb.
T Ask how, where or when. | Sort each adverb.
How :: slowly ; carefully ; loudly ; well ; bravely
Where :: here ; outside ; upstairs ; everywhere ; there
When :: yesterday ; soon ; now ; today ; early
R From adjective to adverb. | Match each adjective with its adverb.
quick => quickly
happy => happily
good => well
gentle => gently
careful => carefully
fast => fast
T Adjective or adverb? Look at the word in capital letters. | Sort each sentence.
Adjective :: a QUICK runner ; a LOUD noise ; a HAPPY child ; a CAREFUL driver
Adverb :: she runs QUICKLY ; he shouts LOUDLY ; they sing HAPPILY ; drive CAREFULLY
P Each sentence has an adverb. | Put the words in order.
The tortoise > walks > slowly.
The children > played > happily > outside.
The old man > spoke > very softly > to the crowd > yesterday.
= eng-prepositions Prepositions
i A preposition links a noun to the rest of the sentence: place (in, on, under), direction (to, into), time (at, on, in).
i Time: at for an hour, on for a day, in for a month or a year.
R Choose the preposition of time. | Match each beginning with its end.
School starts at => half past seven.
We rest on => Sunday.
My birthday is in => August.
We sleep during => the night.
The shop is open from => eight to five.
T Place, direction or time? | Sort each phrase.
Place :: under the table ; behind the door ; between two trees ; on the roof
Direction :: into the room ; towards the river ; across the road ; up the hill
Time :: at noon ; on Monday ; in July ; before lunch
R Some words always go with the same preposition. | Match each beginning with its end.
She is good at => mathematics.
He is afraid of => snakes.
I am proud of => my sister.
We are waiting for => the bus.
They are listening to => the radio.
T Check the preposition. | Sort each sentence: right or wrong?
Right :: We met on Friday. ; The cat is under the bed. ; He arrived at six o'clock. ; She walked into the room.
Wrong :: We met in Friday. ; He arrived on six o'clock. ; I was born at 2015. ; She is good in singing at the choir.
@ h07 Conjunctions and interjections
= eng-conjunctions Conjunctions
i Coordinating conjunctions join equal parts: and, but, or, so.
i Subordinating conjunctions begin a part that cannot stand alone: because, although, when, if, until.
R Join the two ideas. | Match each beginning with its end.
I was tired, but => I finished my homework.
Take an umbrella because => it is raining.
Hurry up or => you will miss the bus.
If you study hard, => you will pass.
Wait here until => I come back.
He was hungry, so => he ate a banana.
T Two families of conjunctions. | Sort each conjunction.
Coordinating :: and ; but ; or ; so ; yet
Subordinating :: because ; although ; when ; if ; until ; unless
R What does the conjunction show? | Match each one with its meaning.
because => a reason
but => a contrast
or => a choice
if => a condition
when => a time
P Each sentence has a conjunction. | Put the parts in order.
Bih > sings > and > dances.
Although it was raining, > the farmers > went > to the field.
We > stayed > at home > because > the road > was flooded.
= eng-interjections Interjections
i An interjection is a short word that shows a strong feeling: Wow! Ouch! Hurrah!
i An interjection is often followed by an exclamation mark.
R What does the speaker feel? | Match each sentence with the feeling.
Ouch! That hurts. => pain
Hurrah! We won the match. => joy
Wow! What a huge fish! => surprise
Alas! The old tree has fallen. => sadness
Yuck! This milk is sour. => disgust
Bravo! Well done. => approval
T Find the interjections. | Sort each word.
Interjection :: Oh! ; Ouch! ; Hurrah! ; Alas! ; Hey!
Not an interjection :: quickly ; because ; under ; happy ; table
R Choose the word that fits. | Match each situation with an interjection.
You step on a thorn. => Ouch!
Your team scores. => Hurrah!
You want silence. => Shh!
You greet a friend. => Hello!
You see something amazing. => Wow!
T The feeling must fit the words. | Sort each sentence: does it make sense?
Makes sense :: Hurrah! We passed the test. ; Ouch! I cut my finger. ; Alas! We lost the match. ; Wow! What a view!
Does not make sense :: Hurrah! I have lost my bag. ; Ouch! This cake is sweet. ; Alas! I won a prize. ; Yuck! I love this soup.
# Sentences, spelling and vocabulary
@ h08 The sentence
= eng-sentence-types Four types of sentences
i Declarative: gives information. Interrogative: asks. Imperative: gives an order. Exclamatory: shows a strong feeling.
i The end mark helps you: a full stop, a question mark or an exclamation mark.
T Read each sentence aloud. | Sort it by type.
Declarative :: The market opens at six. ; Goats eat grass. ; My uncle is a driver.
Interrogative :: Where do you live? ; Who broke the cup? ; Is it raining?
Imperative :: Close the door. ; Wash your hands. ; Sit down, please.
Exclamatory :: What a lovely dress! ; How tall you are! ; What a noise!
R From a statement to a question. | Match each statement with its question.
She is ill. => Is she ill?
They live in Kumba. => Do they live in Kumba?
He sold the goat. => Did he sell the goat?
Bih can swim. => Can Bih swim?
We have finished. => Have we finished?
P Watch the capital letter and the end mark. | Put the words in order.
Where > is > my book?
Please > open > the window > for me.
What > a beautiful song > the choir > sang > today!
R A sentence has a subject and a predicate. | Match each subject with its predicate.
The baby => is crying in its cot.
Our farmers => harvest maize in July.
A bicycle => has two wheels.
The sun => rises in the east.
The pupils => wear a blue uniform.
= eng-sentence-structure Simple, compound and complex sentences
i A simple sentence has one main verb. A compound sentence joins two sentences with and, but, or, so.
i A complex sentence has a main clause and a part that depends on it, with because, when, if or although.
T Count the clauses. | Sort each sentence.
Simple :: The dog barked. ; My aunt sells fish in Tiko. ; We won.
Compound :: The dog barked and the thief ran. ; I called, but nobody answered. ; It was late, so we left.
Complex :: The dog barked because it saw a thief. ; When it rains, the river rises. ; If you call, I will come.
T Can this part stand alone? | Sort each group of words.
Main clause :: we stayed at home ; the bus was full ; she passed the test ; he fell asleep
Dependent clause :: because it was raining ; when the bell rang ; although she was ill ; if you are late
R Complete the complex sentence. | Match each main clause with the part that fits.
We used a lamp => because there was no light.
The pupils stood up => when the head teacher came in.
You will be late => if you do not hurry.
He went to work => although he was ill.
Stay in the shade => until the sun goes down.
P Join the clauses. | Put the parts in order.
The rain stopped, > so > we > went out.
When > the bell > rings, > the pupils > line up.
Although > he > was tired, > he > helped > his mother.
@ h09 Punctuation and capital letters
= eng-punctuation Punctuation marks
i A full stop ends a statement. A comma separates items in a list. An apostrophe shows a missing letter or the owner.
i Quotation marks show the exact words of a speaker.
R Name each mark. | Match each mark with its name.
. => full stop
, => comma
? => question mark
! => exclamation mark
' => apostrophe
; => semicolon
: => colon
R What is each mark for? | Match each mark with its job.
full stop => ends a statement
question mark => ends a question
comma => separates items in a list
apostrophe => shows a missing letter or an owner
quotation marks => show the exact words of a speaker
T Look at the end mark. | Sort each sentence: right or wrong?
Right :: How old are you? ; I am ten years old. ; What a surprise! ; Please sit down.
Wrong :: How old are you. ; I am ten years old? ; Where is my pen! ; Is it raining.
R Shorten the words. | Match each group of words with its short form.
do not => don't
I am => I'm
she is => she's
we will => we'll
cannot => can't
they are => they're
= eng-capitals Capital letters
i Use a capital letter at the start of a sentence, for I, and for names of people, places, days and months.
i Do not use a capital letter in the middle of a sentence for a common noun.
T Capital letter or not? The words are all written in small letters. | Sort each word.
Needs a capital letter :: bamenda ; monday ; august ; cameroon ; doctor ngwa
No capital letter :: river ; teacher ; morning ; market ; bicycle
T Proofread these phrases. | Sort each one: right or wrong?
Right :: on Tuesday morning ; my friend Awa ; the city of Garoua ; in December ; an English book
Wrong :: on tuesday morning ; my Friend Awa ; the city of garoua ; in december ; an english book
R Why is there a capital letter? | Match each example with its reason.
Yaounde => name of a place
Friday => name of a day
April => name of a month
Mrs Tabi => name of a person
The bus is late. => start of a sentence
P The capital letter shows the first word. | Put the words in order.
My cousin > lives > in Douala.
On Saturday > Paul > and I > went > to Limbe.
In December > the pupils > of our school > visited > Mount Fako.
@ h10 Spelling and sounds
= eng-spelling Spelling rules
i Double the last consonant after a short vowel: stop, stopped. Drop the silent e before ing: make, making.
i Write ie, but ei after c: field, receive.
R Add ing. | Match each verb with its ing form.
make => making
run => running
play => playing
lie => lying
write => writing
swim => swimming
T Only one spelling is right. | Sort each word.
Right :: believe ; receive ; friend ; beautiful ; Wednesday ; tomorrow
Wrong :: beleive ; recieve ; freind ; beautifull ; Wensday ; tommorow
R Some letters are silent. | Match each word with its silent letter.
knife => k
lamb => b
write => w
hour => h
listen => t
R Write numbers in words. | Match each number with its words.
5,001 => five thousand and one
5,100 => five thousand one hundred
6,014 => six thousand and fourteen
6,040 => six thousand and forty
9,999 => nine thousand nine hundred and ninety-nine
10,000 => ten thousand
= eng-homophones Homophones and rhymes
i Homophones sound the same but have different spellings and meanings: sea and see.
i Words rhyme when their endings sound the same: light and kite.
R Same sound, other spelling. | Match each word with its homophone.
sea => see
flour => flower
right => write
sun => son
hear => here
meet => meat
two => too
R Choose the right spelling. | Match each meaning with the word.
the opposite of day => night
a soldier on a horse long ago => knight
the opposite of strong => weak
seven days => week
a place on your body to smell with => nose
understands or is sure => knows
T Listen to the ending. | Sort each word by the word it rhymes with.
Rhymes with light :: kite ; night ; white ; right
Rhymes with day :: play ; they ; weigh ; stay
Rhymes with boat :: coat ; note ; goat ; wrote
T One sound changes the word. | Sort each word by its vowel sound.
Short i, as in ship :: sit ; hill ; fish ; big
Long ee, as in sheep :: seat ; heel ; leave ; green
@ h11 Building words
= eng-synonyms Synonyms and antonyms
i Synonyms have nearly the same meaning: big, large. Antonyms have opposite meanings: hot, cold.
i Choose a synonym to avoid repeating the same word.
R Same meaning. | Match each word with its synonym.
begin => start
large => big
quick => fast
purchase => buy
angry => cross
reply => answer
glad => happy
R Opposite meaning. | Match each word with its antonym.
arrive => leave
generous => selfish
ancient => modern
victory => defeat
accept => refuse
noisy => quiet
deep => shallow
T Look at each pair. | Sort it: synonyms or antonyms?
Synonyms :: shut / close ; ill / sick ; brave / bold ; silent / quiet
Antonyms :: wide / narrow ; guilty / innocent ; borrow / lend ; rough / smooth
T Which words can replace the word nice? | Sort each word.
Close to nice :: pleasant ; lovely ; kind ; charming
Opposite of nice :: nasty ; cruel ; horrible ; unkind
= eng-affixes Prefixes and suffixes
i A prefix goes before the word: unhappy. A suffix goes after the word: careful.
i Un, dis, im and in often give the opposite. Er often names a person: teacher.
R Form the opposite with a prefix. | Match each word with its opposite.
happy => unhappy
possible => impossible
honest => dishonest
regular => irregular
correct => incorrect
legal => illegal
R Name the person. | Match each action with the person.
teach => teacher
act => actor
paint => painter
science => scientist
music => musician
farm => farmer
T Where was a part added? | Sort each word.
Prefix :: rewrite ; disagree ; unkind ; misunderstand
Suffix :: hopeless ; kindness ; quickly ; useful
R Find the meaning of the prefix or suffix. | Match each word with its meaning.
rewrite => write again
careless => without care
preschool => before school
misspell => spell badly
helpful => giving help
# Reading and writing
@ h12 Reading
= eng-comprehension Understanding a text
i Read the text once to get the main idea, then again to find the details.
i The answer is often in the text. Sometimes you must put two clues together.
R Bih left home at dawn with a basket of tomatoes. By noon it was empty, and she smiled. | Match each question with its answer.
Who is the story about? => Bih
What was in the basket? => tomatoes
When did she leave? => early in the morning
Why did she smile? => she had sold everything
Where did she probably go? => to the market
T Read: "The sky turned black. Awa ran to bring in the clothes, but the first drops were already falling." | Sort each sentence: true or false?
True :: Rain is starting. ; The clothes were outside. ; Awa was in a hurry. ; The sky was dark.
False :: The sun is shining. ; Awa was asleep. ; It had been raining all day. ; The clothes were in the cupboard.
O A short story has lost its order. | Put the events in order.
Tortoise and Hare agreed to race > Hare ran far ahead > Hare lay down for a nap > Tortoise walked past the sleeping Hare > Tortoise reached the finish line first
R Every little story teaches something. | Match each story with its lesson.
A slow tortoise wins because it never stops. => Keep trying.
A boy lies so often that nobody believes him. => Always tell the truth.
Two goats fall because neither gives way. => Learn to give way.
A dog drops its bone to catch a reflection. => Do not be greedy.
= eng-text-types Stories, poems, plays and speeches
i A story tells what happened. A poem has lines, rhythm and sometimes rhymes. A play is written to be acted.
i A speech is spoken in front of people.
R What kind of text is it? | Match each text with its description.
story => tells what happened to characters
poem => is written in lines and verses
play => gives the words that actors say
speech => is spoken in front of a crowd
recipe => gives steps for cooking
T Look for the clues. | Sort each beginning: where does it come from?
A story :: Once upon a time, a hunter lived alone. ; One night, the drum was stolen. ; Long ago, the lion had no mane.
A letter :: Dear Grandmother, ; Yours sincerely, ; I am writing to ask for your help.
A set of instructions :: First, wash the beans. ; Then plug in the radio. ; Stir well and serve.
R Every part of a story has a name. | Match each word with its meaning.
characters => the people or animals in the story
setting => where and when it happens
plot => what happens, step by step
title => the name of the story
moral => the lesson we learn
T Prose or poetry? | Sort each clue.
Poetry :: lines and verses ; words that rhyme ; a rhythm you can clap
Prose :: chapters ; paragraphs ; sentences that fill the line
@ h13 Letters and conversation
= eng-letters Formal and informal letters
i An informal letter goes to a friend or relative. A formal letter goes to someone you write to officially.
i A formal letter has two addresses, a subject and a polite ending such as "Yours faithfully".
T To whom are you writing? | Sort each phrase.
Informal letter :: Dear Paul, ; Hi Bih, how are you? ; Lots of love, ; Give my love to everyone.
Formal letter :: Dear Sir, ; Yours faithfully, ; I wish to apply for ; I have the honour to request
O The parts of an informal letter are mixed up. | Put them in order from top to bottom.
Your address > The date > Dear Awa, > The body of the letter > Your friend, > Your name
T Choose the kind of letter. | Sort each situation.
Informal :: thanking your aunt for a gift ; telling a cousin about the holidays ; inviting a classmate to your birthday
Formal :: asking the head teacher for permission ; applying for a job ; reporting a broken road to the mayor
R Each part has a purpose. | Match each part with its purpose.
address => shows where the writer lives
date => shows when the letter was written
greeting => says hello to the reader
body => gives the message
signature => shows who wrote the letter
= eng-polite Polite language and introductions
i Use please, kindly, could you and thank you to be polite.
i To introduce someone, say: "This is my friend Paul" or "Meet my sister Rose".
R Answer politely. | Match each sentence with the right answer.
Thank you very much. => You are welcome.
How are you? => I am fine, thank you.
May I borrow your pen? => Yes, of course.
I am sorry I am late. => That is all right.
Meet my brother, Ali. => Pleased to meet you.
T How would you like to be spoken to? | Sort each sentence.
Polite :: Could you help me, please? ; Kindly close the door. ; May I come in? ; Excuse me, Sir.
Not polite :: Give me that! ; Get out of my way! ; Hey, you, come here! ; Shut up!
P Two people speak on the phone. | Put the conversation in order.
- Hello, this is Rose. > - Hello, Rose. It is Ali. > - How can I help you, Ali?
- Hello. May I speak to Paul, please? > - Who is calling, please? > - It is his friend Bih. > - Hold on, I will call him.
T A discussion has rules. | Sort each action.
Good discussion :: listening to others ; waiting for your turn ; giving a reason for your opinion ; saying "I see your point, but"
Bad discussion :: shouting ; interrupting ; laughing at an idea ; walking away while someone speaks
@ h14 Writing an essay
= eng-essays Four kinds of essays
i Narrative: tells a story. Descriptive: paints a picture with words. Persuasive: tries to convince. Argumentative: weighs both sides.
i Choose the kind that fits the title.
R Read the title. | Match each title with the kind of essay.
The day I got lost => narrative
My grandmother's kitchen => descriptive
Plant a tree with us today! => persuasive
Village life or city life: for and against => argumentative
T Each kind has its own language. | Sort each sentence.
Narrative :: Suddenly, the door opened. ; The next day, we set off. ; Then the hunter ran.
Descriptive :: The lake shone like glass. ; Her voice was soft and warm. ; Red roofs dot the green hill.
Persuasive :: You should join us now. ; Everyone must save water. ; Do not wait any longer!
T Is it a reason or an example? | Sort each sentence about school gardens.
Reason :: They provide fresh food. ; They teach pupils to work together. ; They make the school beautiful.
Example :: In our school, we grew forty cabbages. ; Last year, Class 6 sold tomatoes. ; My friend planted beans.
T Your essay is called "My best holiday". | Sort each idea: keep it or leave it out?
Keep :: where I went ; who travelled with me ; what I enjoyed most ; how I felt on the last day
Leave out :: the price of cement ; how a car engine works ; the rules of handball ; the names of all the planets
= eng-paragraphs Planning and linking
i An essay has an introduction, a body and a conclusion. Each paragraph has one main idea.
i Linking words guide the reader: first, then, however, finally.
O Writing is done in steps. | Put the steps in order.
Choose the title > Note your ideas > Put the ideas in order > Write a first draft > Correct the mistakes > Write the clean copy
T Where does the sentence belong? | Sort each sentence of an essay about cleaning the school.
Introduction :: Is our school really clean? ; This essay is about keeping our school clean.
Body :: First, we can sweep the classrooms every day. ; Next, each class can care for one part of the yard.
Conclusion :: To sum up, a clean school depends on us all. ; In short, let us start today.
R Linking words show the way. | Match each word with what it shows.
first => the beginning
however => a contrast
because => a reason
for example => an example
finally => the end
P Sentences are the bricks of a paragraph. | Put the words in order.
First, > wash > the rice.
Then > add > water > and salt > to the pot.
Finally, > serve > the rice > with > a hot stew.
@ h15 The English paper
= eng-dictionary Using a dictionary
i Words in a dictionary follow alphabetical order. If the first letters are the same, look at the next letter.
i A dictionary gives the spelling, the class of the word and its meaning.
O The dictionary follows the alphabet. | Sort the words in alphabetical order.
acorn > basket > candle > drum > engine > flute > garden
O All the words begin with the same letter. | Sort the words in alphabetical order.
mango > market > meat > milk > moon > mud
R Abbreviations save space in a dictionary. | Match each one with its meaning.
n. => noun
v. => verb
adj. => adjective
adv. => adverb
pl. => plural
prep. => preposition
T The guide words at the top of the page are "farm" and "fish". | Sort each word: is it on this page?
On this page :: feather ; fence ; ferry ; fever ; fire
Not on this page :: face ; fan ; flag ; food ; frog
= eng-errors Finding mistakes
i Read your work three times: once for the meaning, once for the verbs, once for spelling and punctuation.
i Check that the verb agrees with its subject.
T Read each sentence slowly. | Sort it: correct or not?
Correct :: My brothers are tall. ; She does not like fish. ; Neither of them is here. ; The news is good.
Not correct :: My brothers is tall. ; She do not like fish. ; The news are good. ; I has two pens.
R Correct each mistake. | Match each wrong sentence with the right one.
He go to school. => He goes to school.
We was happy. => We were happy.
She don't know. => She doesn't know.
I seen him. => I saw him.
Them are here. => They are here.
R Find what went wrong. | Match each sentence with its mistake.
I live in kumba. => missing capital letter
Where is he. => wrong end mark
She have a dog. => verb does not agree
I recieved a letter. => spelling
He goed home. => wrong past form
P Avoid mistakes: look at the capital letter and the full stop. | Put the words in order.
The news > on the radio > was good.
Each of the pupils > has > a new book > this year.
Neither Ali > nor Paul > was > at school > on Friday.
`, { level: "CLASS_6" });
