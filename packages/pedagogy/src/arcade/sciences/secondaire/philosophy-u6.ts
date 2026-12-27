import { fiches } from "../cep/fiches";

export const PHILOSOPHY_U6 = fiches("PHILOSOPHY", String.raw`
# Formal logic
@ p01 The categorical syllogism
= ph7-syllogism Terms, moods and figures
i A categorical syllogism has three propositions and three terms, each used twice. The major term is the predicate of the conclusion, the minor term is its subject, the middle term appears in both premises only.
i Standard form: major premise, minor premise, conclusion. The mood is the list of the three forms (AAA, EIO...).
i The figure depends on the middle term: subject then predicate (1st), predicate twice (2nd), subject twice (3rd), predicate then subject (4th).
S The middle term links the two premises and disappears from the conclusion. | In each syllogism, touch the middle term in both premises.
All [mortals] are fragile. All kings are [mortals]. So all {kings} are {fragile}.
No {fish} are [mammals]. All {whales} are [mammals]. So no whales are fish.
All [carvers] are {artists}. Some [carvers] are {women}. So some women are artists.
All {traders} are [travellers]. Some {Bali people} are not [travellers]. So some Bali people are not traders.
No [cowards] are {heroes}. Some [cowards] are {soldiers}. So some soldiers are not heroes.
Some {jurists} are [poets]. All [poets] are {dreamers}. So some dreamers are jurists.
R Medieval students learned the valid moods through names whose vowels give the three propositions. | Match each name with its mood and figure.
Barbara => AAA, first figure
Celarent => EAE, first figure
Darii => AII, first figure
Camestres => AEE, second figure
Festino => EIO, second figure
Disamis => IAI, third figure
Bocardo => OAO, third figure
Fresison => EIO, fourth figure
O "Some farmers are not rich, for all rich people are landlords, and some farmers are not landlords." Put this ordinary argument into standard form. | Put the stages of the work in order.
find the conclusion: some farmers are not rich people > name the two terms of the conclusion: farmers (minor) and rich people (major) > find the remaining term, the middle term: landlords > write the major premise first: all rich people are landlords > write the minor premise next: some farmers are not landlords > write the conclusion under a line > read off the mood, AOO, and the figure, the second
G Numbers of the syllogism. | Set each answer.
Different terms in a categorical syllogism => 3 | 0 100 1
Times each term is used in the whole syllogism => 2 | 0 100 1
Possible figures => 4 | 0 100 1
Possible moods, with 4 forms for each of the 3 propositions => 64 | 0 100 1
Possible forms in all (64 moods x 4 figures) => 256 | 0 300 2
Forms valid without assuming that the classes have members => 15 | 0 100 1
Terms distributed in the premises of Barbara (two A propositions) => 2 | 0 100 1
= ph7-rules Rules, fallacies and Venn diagrams
i The middle term must be distributed at least once. A term distributed in the conclusion must be distributed in its premise.
i Two negative premises prove nothing. If one premise is negative, the conclusion is negative, and a negative conclusion needs a negative premise.
i In a Venn diagram, shading means "empty" and a cross means "at least one". Draw universal premises first, then read whether the conclusion is already there.
T Every invalid syllogism breaks a rule. | Sort each syllogism by the fault it commits.
Undistributed middle :: All cats are animals; all dogs are animals; so all dogs are cats. ; All Fons are leaders; Ben is a leader; so Ben is a Fon. ; Some poets are rich; some rich people are mean; so some poets are mean.
Illicit major (distributed only in the conclusion) :: All cats are animals; no dogs are cats; so no dogs are animals. ; All nurses are carers; no pilot is a nurse; so no pilot is a carer.
Two negative premises :: No fish are birds; no birds are snakes; so no snakes are fish. ; No poor are kings; some kings are not wise; so some wise are not poor.
Four terms, because a word changes meaning :: Light things float; the lamp gives light; so the lamp floats. ; Banks lend money; the river has banks; so the river lends money.
X Test this syllogism with a Venn diagram: "No reptiles are mammals. Some pets are reptiles. So some pets are not mammals." | Complete the method.
I draw three overlapping [circles]: P for pets, M for mammals, R for reptiles, the middle term.
I begin with the [universal] premise. It says that nothing is both reptile and mammal, so I [shade] the area common to R and M.
Then comes the [particular] premise: some pets are reptiles. I put a [cross] in the part common to P and R. Half of it is shaded; only the part outside [M] remains.
I read the diagram: there is at least one pet that is not a mammal. The conclusion was already drawn, so the argument is [valid].
+ squares ; invalid ~ The diagram does contain the conclusion. ; question ; erase
V An examiner gives you the diagnosis; you give the reason. | Complete each sentence.
AAA in the second figure fails: the [middle] term is never distributed.
EEE proves nothing: both premises are [negative].
AEE in the first figure commits an illicit [major].
If one premise is negative, the conclusion cannot be [affirmative].
From two particular premises, [nothing] follows.
A word with two meanings gives a syllogism of [four] terms.
In modern logic, a universal proposition does not claim that its subject [exists].
+ distributed ; everything ; coloured ; three ~ That is the correct number.
S A classmate starts every sentence well and ends it badly. | Touch the words at the end that make each sentence false.
A cross in a Venn diagram means that the area is [empty].
The premise to draw first in the diagram is the [particular] one.
In "All cats are animals", the predicate is [distributed].
The major term is, in the conclusion, the [subject].
The middle term appears [in the conclusion].
In the third figure, the middle term is twice the [predicate].
A syllogism with false premises is always [invalid].
@ p02 Compound arguments and symbols
= ph7-compound If, or, and the dilemma
i "If p then q": p is the antecedent, q the consequent. Valid: modus ponens (affirm p) and modus tollens (deny q). Fallacies: affirming the consequent, denying the antecedent.
i Disjunctive syllogism: p or q; not p; so q. If "or" is inclusive, affirming p tells us nothing about q.
i A dilemma offers two alternatives, or horns. One can go between the horns (find a third way), take it by the horns (reject one of the conditionals), or answer with a counter-dilemma.
T "If the bridge is open, the bus arrives." All depends on the second premise. | Sort each argument.
Valid: modus ponens :: The bridge is open, so the bus arrives. ; If it rains, I stay; it rains; so I stay.
Valid: modus tollens :: The bus does not arrive, so the bridge is not open. ; If he is guilty, he was in Wum; he was not in Wum; so he is not guilty.
Fallacy: affirming the consequent :: The bus arrives, so the bridge is open. ; If it rains, I stay; I stay; so it rains.
Fallacy: denying the antecedent :: The bridge is not open, so the bus does not arrive. ; If you study, you learn; you do not study; so you do not learn.
R Several forms have their own names in examinations. | Match each argument with its form.
If p then q; if q then r; so if p then r. => the pure hypothetical syllogism
p or q; not p; so q. => the disjunctive syllogism
If p then r; if q then r; p or q; so r. => the simple constructive dilemma
If p then q; if p then r; not q or not r; so not p. => the simple destructive dilemma
Ada is human, so Ada is mortal. => an enthymeme whose major premise is unstated
All men are mortal and Ada is human. => an enthymeme whose conclusion is unstated
S "If I speak the truth, men will hate me; if I lie, the gods will hate me. I must speak the truth or lie. So I shall be hated." | In each line, touch the reply that is not a valid way of answering a dilemma.
{Between the horns: I can stay silent.} [Your voice is unpleasant.]
{By the horns: honest men will not hate me for the truth.} [Everybody hates dilemmas.]
[The argument is false because it is old.] {A third choice exists.}
{Counter-dilemma: if I am truthful, the gods will love me.} [You are no god yourself.]
[I do not like the conclusion, so it is false.] {The first conditional is doubtful.}
{The disjunction is not complete.} [My teacher solved this one long ago.]
P Rebuild each argument: conditional premise, second premise, conclusion. | Put the pieces in order.
If the lake warms, > the fish go deeper. > The lake is warming, > so the fish are going deeper.
If she had left, > her lamp would be out. > Her lamp is not out, > so she has not left.
Either the court is independent > or justice is a show. > The court is not independent, > so justice is a show.
If man is free, > he can be blamed; > and if he can be blamed, > he can be punished. > So freedom > makes punishment possible.
No thief is honest. > But this clerk > is a thief. > Hence this clerk > is not honest.
If the soul has parts, > it can decay. > But it cannot decay, > so it has no parts.
= ph7-symbols Propositional logic
i A conjunction (p and q) is true only when both parts are true. An inclusive disjunction (p or q) is false only when both are false. Negation reverses the value.
i A material implication (if p then q) is false in one case only: p true and q false. A biconditional is true when both sides have the same value.
i With n different letters, a truth table has 2 to the power n rows. A form that is always true is a tautology; always false, a contradiction; otherwise, contingent.
T A stands for a true statement, X for a false one. | Sort each compound statement.
True :: A or X ; if X then A ; not X ; if X then X ; A if and only if not X ; not both A and X
False :: A and X ; if A then X ; not A ; A if and only if X ; X and not A ; neither A nor X
G Truth tables can be planned before they are drawn. | Set each answer.
Rows for a formula with 2 letters => 4 | 0 60 1
Rows for a formula with 3 letters => 8 | 0 60 1
Rows for a formula with 4 letters => 16 | 0 60 1
Rows for a formula with 5 letters => 32 | 0 60 1
With 2 letters, rows in which "p and q" is true => 1 | 0 60 1
With 2 letters, rows in which "if p then q" is true => 3 | 0 60 1
With 2 letters, rows in which "p if and only if q" is true => 2 | 0 60 1
R Ordinary language hides the connectives. p: you pass; q: you work. | Match each sentence with its logical form.
You pass only if you work. => if p then q
You pass if you work. => if q then p
You pass, but you do not work. => p and not q
You neither pass nor work. => not p and not q
You pass if and only if you work. => p is equivalent to q
You pass or you work, but not both. => p or q, and not both p and q
V Learn to move from one form to another. | Complete each sentence.
"Not (p and q)" is equivalent to "not p [or] not q".
"Not (p or q)" is equivalent to "not p [and] not q".
"If p then q" is equivalent to its contrapositive: "if not q then not [p]".
"p or not p" is a [tautology].
"p and not p" is a [contradiction].
In "if p then q", p is a [sufficient] condition for q.
In "if p then q", q is a [necessary] condition for p.
+ contingency ~ These two forms do not depend on the facts. ; useless ; plus
# Knowing
@ p03 Reason or experience?
= ph7-descartes Descartes: Discourse on Method (1637)
i Four rules: accept only what is evident; divide difficulties; go from the simple to the complex; review everything so as to omit nothing.
i Methodical doubt rejects whatever can be doubted, not in order to stay in doubt but to find something certain: "I think, therefore I am."
i Rationalism holds that reason, with its innate ideas, is the source of certain knowledge. For Descartes, clear and distinct ideas are guaranteed by a God who does not deceive.
T Four rules guide the mind. | Sort each action under the rule it applies.
Evidence: accept only the clear and distinct :: refusing a theorem one cannot yet see to be true ; setting aside what one has only been told
Division: break up the difficulty :: studying the engine part by part ; cutting a long proof into small problems
Order: from the simple to the complex :: beginning with straight lines before curves ; learning notes before melodies
Enumeration: leave nothing out :: going over each step of a sum again ; making a complete list of possible causes
O Part Four of the Discourse tells how Descartes found a first certainty. | Put the stages of his meditation in order.
Descartes decides to reject whatever leaves room for the least doubt > Descartes notes that the senses sometimes deceive us > Descartes adds that men make mistakes even in geometry > Descartes supposes that all his thoughts may be mere dreams > Descartes notices that he, who thinks this, must be something > Descartes accepts "I think, therefore I am" as the first principle > Descartes concludes that he is a substance whose nature is to think > Descartes finds in himself the idea of a perfect being
S The Discourse has six parts, and each has its subject. Students often distort it. | In each sentence, touch the error.
The Discourse was first published [in Latin] in 1637.
Descartes doubts because he wants [to remain in doubt].
The provisional morality tells him to [disobey] the laws of his country.
He resolves to change [the order of the world] rather than his desires.
According to him, good sense is [very rare] among men.
For Descartes, animals possess [a rational soul].
The first principle of his philosophy is [the existence of the body].
X The passage below was written for this lesson, in the manner of a rationalist. | Complete the text, then find its thesis for yourself.
"I look at a stick half plunged in the river: it appears [broken]. I pull it out: it is straight. My eyes gave me two contrary reports, and it was my [reason] that decided between them.
Take now the number seven. No one has ever [touched] it; we only touch seven stones or seven goats. Yet I know with [certainty] that seven is a prime number.
The senses wake the mind, but they do not [teach] it the necessary truths. Those are found by the mind [within] itself, provided that it goes forward in [order]."
+ outside ~ The rationalist seeks necessary truths elsewhere. ; painted ; stomach ; haste
= ph7-locke Locke and the empiricists
i Empiricism: all our knowledge comes from experience. For Locke, the mind at birth is like white paper; experience writes on it by sensation and reflection.
i Primary qualities (size, shape, motion) are in things; secondary qualities (colour, taste) are powers to produce sensations in us.
i Berkeley: to be is to be perceived. Hume: ideas are copies of impressions; our belief in cause and effect comes from habit.
T The quarrel concerns the origin of ideas. | Sort each statement.
Rationalism :: Some ideas are innate. ; Mathematics is the model of knowledge. ; The senses show us only confused appearances. ; Reason can discover truths without observing the world.
Empiricism :: A man born blind has no idea of red. ; Before any experience, the mind is empty. ; To test an idea, look for the impression it comes from. ; Science begins with observation.
S Locke describes a mango held in the hand. | In each sentence, touch the secondary quality.
The mango is as large as a fist and [yellow].
It is oval and [sweet].
There are two of them and they smell [fragrant].
It rolls across the table and feels [cool].
It weighs little and tastes [sour] near the stone.
It is solid and [green] at the top.
It lies still, but gives a [dull sound] when tapped.
V Each empiricist takes the principle a step further. | Complete each sentence.
Locke compares the newborn mind to [white paper].
The two sources of ideas in Locke are sensation and [reflection].
Combining ideas of colour, taste and shape, the mind makes a [complex] idea, such as "mango".
Berkeley denies the existence of [matter] independent of any mind.
Hume calls our lively and immediate perceptions [impressions].
According to Hume, seeing one ball strike another shows succession, never a necessary [connection].
Our expectation that the sun will rise rests on [habit], says Hume.
+ innate ~ Empiricists reject this kind of idea. ; revelation ; steel ; arithmetic
O For Locke, knowledge is built up from experience. Follow a child who learns what "fire" is. | Put the stages in order.
the mind of the child has no idea of fire at all > the child sees a glow and feels heat > simple ideas of light and warmth enter the mind > the child remembers these simple ideas the next day > the mind joins the simple ideas into the complex idea of one fire > the child compares several fires with one another > the child keeps what the fires have in common > the child gives a name to the general idea: fire
@ p04 From Kant to the scientists
= ph7-kant Kant's critical philosophy
i Kant agrees that all our knowledge begins with experience, but not that it all arises out of experience. The mind brings its own forms: space, time and categories such as cause.
i "Copernican revolution": it is objects that must conform to our knowledge. We know phenomena (things as they appear), not noumena (things in themselves).
i A priori: independent of experience; a posteriori: drawn from experience. Analytic: the predicate is contained in the subject; synthetic: it adds something.
T Kant crosses two distinctions. | Sort each judgement as Kant would.
Analytic a priori: explains without adding :: All bachelors are unmarried. ; All bodies are extended. ; A triangle has three angles.
Synthetic a posteriori: adds by experience :: This mango is ripe. ; It is raining in Buea. ; Some bodies are heavy.
Synthetic a priori: adds, yet is necessary :: Seven plus five makes twelve. ; Every event has a cause. ; The straight line is the shortest between two points.
R Kant's vocabulary must be precise in an essay. | Match each term with its meaning.
phenomenon => the thing as it appears to us
noumenon => the thing as it is in itself, beyond our knowledge
sensibility => the power to receive impressions in space and time
understanding => the power to think objects by means of concepts
category => a pure concept, such as cause or substance
critique => the examination of what reason can and cannot know
antinomy => two opposite theses that reason seems able to prove
P These ideas summarise the Critique of Pure Reason. | Put the words in order.
Thoughts > without content > are empty; > intuitions without concepts > are blind.
Experience tells us > what is, > but not > what must be.
We know > things > as they appear, > not as they are in themselves.
Space > is not a thing: > it is the form > of our outer perception.
Reason asks > questions > that it can neither > ignore > nor answer.
The mind > is not a mirror: > it organises > what the senses give.
X A comparison helps to understand Kant. | Complete the text.
Imagine a fisherman on the Wouri whose net has a mesh of five centimetres. He declares: "No fish in this river is smaller than five [centimetres]." He takes for a law of the river what is a property of his [net].
Our mind also has its net. Everything we meet is caught in space and [time] and linked by cause and effect. We can therefore be sure in advance that every event we experience will have a [cause].
But we must remain [modest]: what slips through the net, God, the soul, freedom, cannot be [known] by science. It may still be thought, and believed for reasons that belong to [morality].
+ boat ; proud ~ Kant sets limits to reason. ; eaten ; geography
= ph7-science Knowledge, science and pragmatism
i Traditional definition: knowledge is justified true belief. In 1963 Gettier showed cases in which all three conditions are met by luck.
i The problem of induction (Hume): no number of past cases proves that the future will be the same. Popper answers that a scientific theory must be falsifiable: it takes the risk of being refuted.
i Peirce, founder of pragmatism: the meaning of an idea lies in its conceivable practical effects. Theories of truth: correspondence with facts, coherence with other beliefs, success in practice.
F The theory of knowledge has a long modern history. | Place each work.
1620 @ Bacon praises experiment in the Novum Organum
1637 @ Descartes publishes the Discourse on Method
1739 @ Hume begins to publish his Treatise
1781 @ Kant publishes the Critique of Pure Reason
1878 @ Peirce explains how to make our ideas clear
1934 @ Popper proposes the criterion of falsifiability
1962 @ Kuhn describes scientific revolutions
1963 @ Gettier challenges the definition of knowledge
T For Popper, what matters is not whether a statement is true, but whether an observation could refute it. | Sort each statement.
Falsifiable, therefore scientific :: All copper conducts electricity. ; This vaccine halves the number of cases. ; Comets return at a calculated date. ; Every swan is white. ~ It is false, but it could be tested: that is what counts.
Not falsifiable :: Either it will rain tomorrow or it will not. ; An invisible spirit nobody can detect is in this room. ; Everything that happens was bound to happen. ; Your star brings you luck, except when it does not.
S "I know that the bus has left." Knowledge needs a belief, its truth and a justification. In each case something is missing or due to luck. | Touch the part that prevents us from speaking of knowledge.
{Achu is certain that the exam is on Monday}, but [it is on Tuesday].
{Mbah says four: the right answer}. [He chose it by throwing a die.]
[She does not really believe it], {though the fact is true and well proved}.
{The clock says noon and it is noon}, but [the clock stopped yesterday].
{He believes that his friend is honest, and it is so}, [without having any reason].
{The fortune-teller announced rain, and it rained}: [she says it every day].
O Science advances by conjectures and refutations, says Popper. | Put the stages in order.
doctors meet a problem: a fever that nobody can explain > a researcher proposes a bold hypothesis: a mosquito carries the fever > the researcher deduces a consequence: no mosquitoes, no fever > a team chooses two villages for a severe test > the team gives nets to only one of the two villages > the results are compared with the prediction > the hypothesis resists the test and is accepted for the time being > new facts raise a new problem
# Being, existing, believing
@ p05 Mind and existence
= ph7-mind Mind and body
i Dualism (Descartes): mind and body are two distinct substances, one that thinks, one that is extended. Interactionism says that each acts on the other.
i Materialism: only matter exists; mental states are states of the brain. Idealism: only minds and their ideas exist.
i Leibniz speaks of a harmony established in advance; epiphenomenalism makes the mind an effect of the body, without power of its own.
R You decide to raise your arm, and it goes up. How is that possible? | Match each theory with its answer.
interactionism => the mind acts on the body, and the body on the mind
materialism => the decision is itself an event in the brain
idealism => arm and movement exist only as perceived by a mind
pre-established harmony => God set mind and body like two clocks that agree
epiphenomenalism => the brain does everything; the thought is only a by-product
occasionalism => God moves the arm on the occasion of my wish
functionalism => a mental state is defined by the role it plays, not by its material
S Every theory has its weak point. | In each sentence, touch the objection.
{Dualism explains our inner life}, but [how can an unextended mind push a body?]
[A brain scan does not show the taste of a mango], {though every thought has traces in the brain}.
{Epiphenomenalism respects science}, yet [my fear really does seem to make me run].
[If I drink alcohol, my mind is disturbed too], {whereas dualism separates the two substances}.
{Idealism avoids the problem of matter}; [we still bump into things we did not expect].
[Appealing to God for each movement explains nothing], {even for a believer such as Malebranche}.
O Text written for this lesson: an author argues against materialism, step by step. | Put the steps of the reasoning in order.
"Some of my contemporaries claim that thinking is nothing but a movement in the brain." > "Let me grant that no thought occurs without such a movement." > "But a condition is not an identity: the lute's strings are not its music." > "Besides, a movement can be measured; can one measure the depth of a regret?" > "It will be objected that science may one day measure everything." > "I answer that it will measure the traces of the regret, not the regret as lived." > "The mind therefore depends on the brain without being reduced to it."
V Who am I, if my body and my ideas change? | Complete each sentence.
For Locke, personal identity rests on consciousness and [memory].
For Descartes, I am essentially a thinking [thing].
For many African thinkers, a person is defined by [relations] with others.
Hume finds only a [bundle] of perceptions, never a constant self.
The rebuilt ship of [Theseus] asks whether a thing whose parts are all replaced is still the same.
A person, unlike a thing, can be held [responsible].
Descartes believed that mind and body meet in the [pineal] gland.
+ salivary ; clock ; hostility ; Hercules
= ph7-existence Existentialism
i Kierkegaard: truth that matters is truth for which I can live and die. Three stages on life's way: aesthetic (pleasure), ethical (duty), religious (the leap of faith).
i Sartre: in human beings "existence precedes essence". There is no ready-made human nature: each person defines himself or herself by acts.
i We are "condemned to be free": not choosing is still a choice. Bad faith is lying to oneself in order to escape one's freedom.
T Kierkegaard describes three ways of living. | Sort each person.
Aesthetic stage :: Didi changes friends as soon as he is bored. ; Lea lives for parties and new sensations. ; Rex flees every promise.
Ethical stage :: Mr Tanku keeps his word, whatever the cost. ; Aunt Sala has cared for her family for thirty years. ; A judge applies the same rule to his own brother.
Religious stage :: Abraham trusts God beyond any rule he can explain. ; A nun gives up everything out of faith, with fear and trembling.
S For Sartre, the coward makes himself a coward. | In each sentence, touch the words that show bad faith.
{I drink too much}, but [I was born like this].
[A soldier has no choice], {he says, folding his letter}.
{I did not defend her}: [my character is timid by nature].
[It was destiny that decided our marriage], {she sighs}.
{I would like to study}, but [people like us never succeed].
[I am only a waiter, and nothing but a waiter], {he repeats with a perfect gesture}.
X Is existentialism a philosophy of despair? | Complete this paragraph from a good essay.
A carpenter thinks of a table before making it: its [essence] precedes its existence. But if no one has conceived man beforehand, man first [exists], and only then defines himself.
Hence a heavy [responsibility]: by choosing for myself, I propose an image of what a human being should be. From this comes [anguish].
Yet Sartre refuses the word pessimism. If nothing is written, everything can still be [done]. It is an ethic of [action], which leaves nobody the excuse of nature or [destiny].
+ comfort ; imitated ; furniture ; rest
P Learn to discuss Sartre, for and against. | Put the words in order.
If nothing > decides for me, > I must > answer for my acts.
Nobody chooses > his birthplace, > his body > or his mother tongue.
Hunger and prison > limit > what a free person > can do.
Freedom > without any situation > would be > an empty word.
A choice > can be sincere > and still > be cruel.
By saying > that others decided, > I hide > my own decision.
@ p06 God in question
= ph7-god Arguments about the existence of God
i Ontological argument (Anselm): a being than which nothing greater can be conceived must exist in reality. Kant answers that existence is not a predicate that adds to a concept.
i Cosmological argument (Aquinas): whatever moves or is caused depends on something else; there must be a first cause. Teleological argument (Paley): order in nature points to a designer, as a watch does to a watchmaker.
i Theism, deism, pantheism, agnosticism and atheism are positions; none should be caricatured in an essay.
T Look at the starting point of each argument: an idea, a fact about the world, its order, or our conscience. | Sort each statement.
Ontological argument :: The very idea of a perfect being includes its existence. ; If God existed only in the mind, a greater being could be conceived.
Cosmological argument :: Nothing comes into being without a cause, and the chain cannot be endless. ; Whatever may not exist needs something necessary to explain it.
Teleological argument :: The eye fits its purpose as well as any machine. ; The regular seasons suggest a mind that arranged them.
Moral argument :: Duty makes sense only if goodness and happiness meet one day. ; The voice of conscience points to a lawgiver.
R Objections are part of the subject. | Match each objection with its author or its source.
One could thus prove that a perfect island exists. => Gaunilo, against Anselm
Existence adds nothing to the concept of a thing. => Kant, against the ontological argument
The world looks as much like a plant as like a machine. => Hume, against the argument from design
Natural selection explains why organs fit their use. => a reader of Darwin, against Paley
Religion is the opium of the people. => Marx, on the social role of religion
God is the image of man, made larger. => Feuerbach, on the origin of the idea of God
V Positions on God must be named accurately. | Complete each sentence.
A personal God creates the world and acts in it: this is [theism].
God made the world but does not intervene in it: this is [deism].
God and nature are one and the same: this is [pantheism].
God does not exist: this is [atheism].
We cannot know whether God exists: this is [agnosticism].
Faith needs no support from reason: this is [fideism].
Pascal does not prove that God exists: he invites us to a [wager].
+ capitalism ; tribalism ; theorem ~ Pascal was a mathematician, but the text speaks of a bet. ; optimism
O Aquinas presents a way that starts from motion. | Put the steps of the reasoning in order.
we observe that some things in the world are in motion > whatever is in motion is moved by something else > the thing that moves another may itself be moved by a third > this series of movers cannot go back for ever > without a first mover, there would be no other movers > there must therefore be a first mover that nothing else moves > "and this everyone understands to be God," Aquinas concludes
= ph7-evil The problem of evil
i The problem: how can a God who is all-powerful and perfectly good allow evil? The question goes back to Epicurus, according to an ancient tradition.
i Moral evil comes from human choices (murder, slavery); natural evil comes from nature (earthquake, disease).
i Answers: Augustine sees evil as a lack of good, caused by the misuse of free will; Leibniz calls this the best of all possible worlds; John Hick sees the world as a place where souls are made.
T A distinction is needed before any discussion. | Sort each evil.
Moral evil :: the slave trade ; the torture of a prisoner ; the poisoning of a rival ; a lie that ruins an innocent woman
Natural evil :: the gas of Lake Nyos ; a child's congenital illness ; a landslide after the rains ; an earthquake
Both together :: a famine made worse by a blockade ; a flood in a town whose drains were never cleaned ; deaths from malaria where the net money was stolen
S After the disaster of a village, seven people try to make sense of it. | In each sentence, touch the attempt to justify God (theodicy).
{Fifty people have died}; [the trial will make our souls greater].
[God left us free, and freedom carries this risk], {says the catechist}.
{I weep for my son}, yet [evil is only the absence of a good].
[A world without any pain would have been worse as a whole], {a scholar claims}.
{The dam was badly built}, but [suffering teaches us compassion].
[We see one thread, God sees the whole cloth], {whispers a grandmother}.
{Nothing will console the mothers}; [another life will repair this injustice].
X Here is a balanced conclusion to the question: "Does evil prove that God does not exist?" | Complete the text.
The argument is strong. If God is all-[powerful], he can prevent evil; if he is perfectly [good], he wants to; yet evil exists.
The defence based on [freedom] explains human crimes, but hardly the death of a child in an [earthquake].
On the other side, showing that we cannot see a [reason] for suffering does not show that there is none.
Evil is thus a serious [objection], not a mathematical proof. The believer and the unbeliever at least share one [task]: to reduce suffering here and now.
+ weak ~ The difficulty comes from a power without limits. ; holiday ; amusement ; recipe
P Some sentences put each thesis in a nutshell. | Put the words in order.
Evil > is not a thing > but the lack > of a good.
A free being > can choose > evil as well > as good.
Without danger, > nobody > would ever learn > courage.
If all pain > were useful, > it would be wrong > to relieve it.
The rain > that feeds the field > may also > carry away the house.
Protesting > against evil > is already > believing in a good.
# Living together
@ p07 Power and justice
= ph7-contract The state and the social contract
i Hobbes (1651): the state of nature is a war of all against all; to be safe, people hand over their power to an absolute sovereign.
i Locke (1689): people already have natural rights to life, liberty and property; government is a trust, and the people may resist a tyrant.
i Rousseau (1762): sovereignty belongs to the people. Obedience to a law one has prescribed for oneself is freedom; the general will aims at the common good.
T Three contracts, three visions of power. | Sort each idea by its author.
Hobbes :: Without a common power, life is solitary, poor, nasty, brutish and short. ; Subjects may not judge or depose the sovereign. ; Fear of violent death makes people reasonable.
Locke :: Government exists to protect life, liberty and property. ; A ruler who breaks the trust may be removed. ; Labour gives a right to what it has transformed.
Rousseau :: The people cannot give up their sovereignty. ; The general will is not the sum of private wishes. ; Man is born free, and everywhere he is in chains.
F Political philosophy speaks to its time. | Place each work.
c. 375 BC @ Plato writes the Republic
1513 @ Machiavelli writes The Prince
1651 @ Hobbes publishes Leviathan
1689 @ Locke's Two Treatises of Government appear
1748 @ Montesquieu publishes The Spirit of Laws
1762 @ Rousseau publishes The Social Contract
1859 @ Mill publishes On Liberty
1971 @ Rawls publishes A Theory of Justice
S An essay on Hobbes, Locke and Rousseau has been marked in red. | In each sentence, touch the error.
For Hobbes, the state of nature is [a golden age].
Locke grants the ruler [unlimited] power.
For Rousseau, the general will aims at [private interest].
According to Locke, people receive their natural rights [from the king].
In Hobbes, people make the contract out of [boredom].
Rousseau thinks that sovereignty can be [sold to a prince].
The social contract is, for these authors, [a paper signed on a precise date].
O "Is the state the enemy of freedom?" Plan an answer worthy of the A Level. | Put the parts of the essay in order.
introduction: define the state and freedom, then state the problem > first part: show that every law takes away a possible action > support the first part with the anarchist who rejects all authority > turning point: ask what freedom is worth where the strongest rules > second part: show with Hobbes and Locke that law protects freedom > third part: state with Rousseau the condition, that citizens share in making the law > test the third part with the case of an unjust law > conclusion: answer the question and give its limits
= ph7-justice Law, justice and Marx
i Natural law: an unjust law is not fully a law. Legal positivism: a law is valid if it was properly made, whether just or unjust.
i Aristotle distinguishes distributive justice (sharing according to merit) from corrective justice (repairing a wrong). Rawls asks us to choose rules behind a "veil of ignorance", without knowing our place in society.
i Marx: the economic base shapes law, politics and ideas. History is moved by class struggle; under capitalism, the worker is alienated and part of his labour is not paid (surplus value).
T Why do we punish? Philosophers disagree. | Sort each reason.
Retribution: looks back at the wrong :: He deserves it, because he did it. ; The penalty must equal the fault. ; Not to punish would be unjust to the victim.
Deterrence: looks ahead to others :: Seeing him in prison, others will think twice. ; A severe fine empties the road of speeding drivers.
Reform: looks ahead to the offender :: In prison, he will learn a trade. ; Talks with a counsellor will change her view of life. ; The young should be educated rather than locked up.
G Marx analyses the working day. In an invented workshop, a labourer works 10 hours; in 6 hours, he produces the value of his wage. The rest is surplus labour. | Work out each answer.
Hours of unpaid labour each day => 4 hours | 0 100 1
Unpaid hours in a week of 6 days => 24 hours | 0 100 1
If the day grows to 12 hours, unpaid hours each day => 6 hours | 0 100 1
If machines let him produce his wage in 5 of 10 hours, unpaid hours => 5 hours | 0 100 1
Share of the 10-hour day that is unpaid, at the start => 40 % | 0 100 1
Unpaid hours of 5 such labourers in one day, at the start => 20 hours | 0 100 1
R Learn the vocabulary of justice and of Marx. | Match each term with its meaning.
corrective justice => giving back to the victim what was wrongly taken
distributive justice => sharing goods and honours in fair proportion
the veil of ignorance => choosing rules without knowing one's own place in society
alienation => the worker becomes a stranger to what he makes and to himself
surplus value => the value created by workers beyond their wage
ideology => ideas that present the interest of one class as that of all
civil disobedience => breaking an unjust law openly, without violence, accepting the penalty
S Several theses are discussed in class. Each speaker gives a thesis and an example. | In each sentence, touch the thesis.
[A law may be valid and yet unjust]: {apartheid was written in statutes}.
{The river belongs to no one}, for [what nature gives to all cannot be private].
[Equality is not always fairness]: {a sick child needs more care than a healthy one}.
{Gandhi walked to the sea and made salt}, because [one may openly break an unjust law].
[Property comes from labour]: {the farmer owns the yam he has grown}.
{The newspaper belongs to the mine owner}, and [the ruling ideas are those of the ruling class].
# African philosophy
@ p08 African philosophy in debate
= ph7-debate What is African philosophy?
i Ethnophilosophy (Tempels, Kagame, Mbiti) seeks a collective world-view in languages, customs and religions. Marcien Towa and Paulin Hountondji criticise it: a shared belief is not a personal, critical argument.
i Hountondji: African philosophy is a set of texts written by Africans and described as philosophical by their authors. Kwasi Wiredu calls for conceptual decolonisation: thinking in our own languages in order to test imported concepts.
i Henry Odera Oruka names four trends: ethnophilosophy, philosophic sagacity, nationalist-ideological philosophy, professional philosophy.
T Oruka's classification is a favourite of examiners. | Sort each work or attitude by its trend.
Ethnophilosophy :: Tempels draws one system of thought from the customs of a people. ; Kagame derives categories of being from the grammar of Kinyarwanda.
Philosophic sagacity :: A researcher questions a village thinker who criticises custom. ; Oruka publishes his interviews with Kenyan sages.
Nationalist-ideological philosophy :: Nkrumah seeks a doctrine for a free Africa. ; Nyerere founds socialism on the extended family.
Professional philosophy :: Hountondji demands signed and debated texts. ; Wiredu compares the concept of truth in Akan and in English.
F The debate is recent and lively. | Place each publication.
1945 @ Bantu Philosophy, by Placide Tempels
1956 @ Alexis Kagame's study of Bantu-Rwandan philosophy
1964 @ Consciencism, by Kwame Nkrumah
1969 @ African Religions and Philosophy, by John Mbiti
1971 @ Marcien Towa's essay on philosophy in Africa today
1976 @ Hountondji's book on African philosophy, in French
1980 @ Philosophy and an African Culture, by Kwasi Wiredu
1990 @ Sage Philosophy, by Henry Odera Oruka
S In a class debate, each student accuses a doctrine of a fault. | In each sentence, touch the objection raised.
{Mbiti collects many beliefs}, but [he presents them as if all Africans agreed].
[Demanding texts shuts out Socrates and our own sages], {someone tells Hountondji}.
{Towa wants Africa to master science}; [must it really give up its own past for that?]
[An interview with a sage is partly the interviewer's work], {one may answer Oruka}.
{Kagame starts from grammar}, yet [speaking a language does not mean holding its philosophy].
[Calling every proverb philosophy lowers our standards], {Bodunrin would say}.
X A question set at the A Level: "Is there an African philosophy?" Here is the heart of a good answer. | Complete the text.
The question is ambiguous. If philosophy means a view of the [world], then every people has one, and Africa is no exception.
If it means a [critical] discipline, in which someone signs a thesis and answers objections, then it cannot be credited to a whole [people]: only persons philosophise.
But this second sense does not close the door. Thinkers such as Wiredu, Hountondji and Towa [argue] with one another, and that is precisely what philosophy is.
As for the sages, writing is a [help], not a condition: Socrates left no [book]. African philosophy therefore exists, and its future depends on open [discussion].
+ obstacle ; sing ; uncritical ~ This is the opposite of a discipline that answers objections. ; sleep
= ph7-politics Freedom, community and democracy
i Nkrumah, Consciencism (1964): African conscience holds three influences, traditional, Islamic and Euro-Christian; they must be harmonised with the humanist and egalitarian spirit of traditional society.
i Nyerere's Ujamaa ("familyhood") bases socialism on mutual help; the Arusha Declaration dates from 1967. Negritude (Cesaire, Senghor, Damas) proclaims the value of black culture.
i Wiredu defends democracy by consensus: discuss until everyone can accept a decision, rather than letting a majority crush a minority.
R Behind each word there is an author and a struggle. | Match each concept with its meaning.
consciencism => harmonising three influences to serve the African revolution
Ujamaa => a socialism modelled on the solidarity of the extended family
negritude => the affirmation of black culture against colonial contempt
pan-Africanism => the unity of Africans and of people of African descent
neocolonialism => a state is free in law but directed from outside through its economy
consensus => a decision that every party can accept after discussion
ethnocentrism => judging other peoples by the standards of one's own
T Several criticisms have been addressed to these doctrines. | Sort each criticism by its target.
Negritude :: "The tiger does not proclaim its tigritude, it pounces." (Wole Soyinka) ; To give emotion to Africans and reason to Europeans is to repeat a prejudice. ; Marcien Towa asks: negritude or servitude?
Ujamaa :: Moving families into planned villages by force contradicts mutual help. ; An economy of a whole country is not run like a household.
Democracy by consensus :: Those who disagree may be pressed to keep silent. ; In a large modern state, can one talk until everyone agrees? ; Traditional councils often left out women and the young.
O In a village council, the elders seek a consensus on a new road. | Put the stages of the deliberation in order.
the chief states the question without giving his own opinion > each lineage sends a representative to speak > the representatives set out opposite positions > a break allows the representatives to consult their families > the speakers move closer by changing the route of the road > the remaining opponents state what they can accept > the chief sums up the agreement that has emerged > nobody objects, and the council carries out the decision
S "Is indigenous democracy a tenable form of government for Africans today?" Sort out the paragraph of a candidate. | In each sentence, touch the argument IN FAVOUR of indigenous democracy.
[Everyone could speak under the tree], {although slaves and women seldom did}.
{Some kings were absolute rulers}, but [a Fon could be restrained by his council of notables].
[The search for agreement avoids humiliating a minority], {even if it takes a long time}.
{Millions of voters cannot sit in one circle}, yet [local councils could use the method].
[A ruler had to answer for his acts before the community], {while others inherited power without merit}.
{Conflicts existed too}, but [the aim was to restore harmony, not to win].
`, { classe: { curriculum: "CM-EN", level: "UPPER_SIXTH" } });
