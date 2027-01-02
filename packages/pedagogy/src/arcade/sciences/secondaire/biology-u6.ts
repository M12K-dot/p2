import { fiches } from "../cep/fiches";

export const BIOLOGY_U6 = fiches("BIOLOGY", String.raw`
# Transport and homeostasis
@ b01 The heart, the blood and the lymph
= by7-heart The cardiac cycle and its control
i The heartbeat is myogenic. The sino-atrial node (SAN) starts the wave, the atrioventricular node (AVN) delays it, then the bundle of His and the Purkyne fibres carry it to the apex.
i At 75 beats per minute: atrial systole 0.1 s, ventricular systole 0.3 s, diastole 0.4 s. Valves open and close according to pressure differences.
i "Lub": the atrioventricular valves close. "Dub": the semilunar valves close. The medulla oblongata adjusts the rate through the vagus nerve (slows) and the sympathetic nerve (speeds up).
O Follow one electrical wave from its start to the emptying of the ventricles. | Put the events in order.
The sino-atrial node depolarises > The wave spreads over the walls of both atria > The atria contract and fill the ventricles > The wave is delayed at the atrioventricular node > The bundle of His carries the wave to the apex > Purkyne fibres excite the ventricles from the apex upwards > The ventricles contract and the atrioventricular valves close > The semilunar valves open and blood enters the arteries
B The pressure in the left ventricle is read during one cycle, in kPa. At 0 s, 1. At the end of atrial systole (0.1 s), twice as much. At 0.15 s, when the aortic valve opens, 11. At 0.25 s, 5 more than at the opening of the valve. At 0.4 s, when the aortic valve closes, 3 less than at 0.25 s. At 0.5 s, the ventricle is relaxed: the same value as at 0 s. | Raise each bar to the pressure.
0 s = 1
0.1 s = 2
0.15 s = 11
0.25 s = 16
0.4 s = 13
0.5 s = 1
G Cardiac output = stroke volume × heart rate; one cycle lasts 60 ÷ heart rate seconds. | Set each value.
Heart rate 75 beats per minute. Length of one cycle => 0.8 s | 0 3 0.05
Heart rate 120 beats per minute. Length of one cycle => 0.5 s | 0 3 0.05
Stroke volume 75 mL, heart rate 80 beats per minute. Cardiac output => 6 L/min | 0 40 0.5
Cardiac output 5.6 L/min, heart rate 70 beats per minute. Stroke volume => 80 mL | 0 200 5
An athlete at rest: output 5 L/min, stroke volume 100 mL. Heart rate => 50 beats/min | 0 200 5
Total time the ventricles relax in 75 cycles at 0.5 s each => 37.5 s | 0 60 0.5
T Everything depends on pressure. | Sort each event of the left side of the heart.
Atrial systole :: the pressure in the atrium is slightly above that of the ventricle ; the last part of the blood is pushed into the ventricle
Ventricular systole :: the bicuspid valve closes: first heart sound ; the aortic valve opens ; the ventricle is at its highest pressure ; the tendinous cords stop the bicuspid valve turning inside out
Diastole :: the aortic valve closes: second heart sound ; the elastic recoil of the aorta keeps blood flowing ; blood from the pulmonary veins fills the atrium ; the coronary arteries receive most of their blood
= by7-fluid Tissue fluid, lymph and clotting
i At the arterial end of a capillary, blood pressure is greater than the pull of the plasma proteins: fluid leaves. At the venous end, water returns by osmosis.
i The excess enters lymph vessels and goes back to the blood near the heart. If this fails, tissues swell: oedema.
i Clotting is a cascade: thromboplastin and Ca²⁺ change prothrombin into thrombin, which changes soluble fibrinogen into fibrin.
G Net pressure = hydrostatic pressure of the blood − pull of the plasma proteins. Take a pull of 3.3 kPa. | Set each value.
Arterial end, hydrostatic pressure 4.3 kPa. Net outward pressure => 1 kPa | −5 5 0.1
Venous end, hydrostatic pressure 1.6 kPa. Net pressure (negative: inward) => −1.7 kPa | −5 5 0.1
Hypertension: 5.3 kPa at the arterial end. Net outward pressure => 2 kPa | −5 5 0.1
In kwashiorkor the pull drops to 2.3 kPa. Net pressure when the blood is at 4.3 kPa => 2 kPa | −5 5 0.1
20 L of fluid leave the capillaries a day and 17 L return directly. Lymph => 3 L | 0 20 0.5
O A nail wounds a mechanic in Ombe. | Put the events of clotting in order.
The nail breaks the wall of a blood vessel > Platelets stick to the exposed collagen > Platelets and damaged tissue release thromboplastin > Thromboplastin and calcium ions change prothrombin into thrombin > Thrombin changes fibrinogen into insoluble fibrin > A network of fibrin traps red blood cells > The clot shrinks and pulls the edges of the wound together
T Three fluids bathe the body; only one of them carries red blood cells. | Sort each description.
Blood plasma :: it is rich in large proteins ; it flows under pulses of high pressure in the arteries ; it surrounds red blood cells
Tissue fluid :: it bathes the cells directly ; it forms at the arterial end of the capillaries ; it gives oxygen and glucose to the cells ; it has no vessel of its own
Lymph :: it flows slowly in vessels with valves ; it passes through nodes full of lymphocytes ; it carries fats absorbed in the intestine ; it joins the blood in the subclavian veins
S Several clinical cases are discussed. | Touch the wrong word or group.
A child lacking protein has swollen feet because the plasma proteins are too [abundant].
In elephantiasis, parasitic worms block the [arteries], and fluid collects in the leg.
Haemophilia is due to the lack of a clotting [vitamin], usually factor VIII.
Aspirin in low doses [helps] platelets to stick together.
A blood sample does not clot if [sodium] ions are removed by citrate.
A clot in a coronary artery deprives the [lungs] of oxygen.
@ b02 Homeostasis
= by7-kidney The kidney and osmoregulation
i Ultrafiltration in the glomerulus (about 125 mL per minute); selective reabsorption, mainly in the proximal tubule: all the glucose, most of the water and salts.
i The loop of Henle (counter-current multiplier) makes the medulla very salty, so water can be drawn out of the collecting duct.
i ADH opens aquaporins in the wall of the collecting duct. This is negative feedback.
O A pupil plays football for two hours without drinking. | Put the events of the response in order.
Sweating lowers the volume of water in the blood > The water potential of the blood falls > Osmoreceptors in the hypothalamus shrink and send impulses > The posterior pituitary releases more ADH > ADH reaches the collecting ducts in the blood > Aquaporins are inserted into the membranes of the duct cells > More water is reabsorbed into the medulla > A small volume of concentrated urine is produced
G A laboratory studies the kidneys of a healthy adult. | Set each result.
Filtrate formed at 125 mL per minute in 24 hours => 180 L | 0 200 1
Filtrate 180 L, urine 1.8 L. Percentage of filtrate reabsorbed => 99 % | 0 100 1
Urea: 0.3 g/L in plasma, 21 g/L in urine. It is concentrated => 70 times | 0 200 1
Blood pressure 8 kPa in the glomerulus, opposing pressures 5.5 kPa. Net pressure => 2.5 kPa | 0 10 0.1
Glucose filtered 125 mg/min, all reabsorbed. Glucose in the urine => 0 mg/min | 0 200 1
Renal plasma flow 625 mL/min, filtrate 125 mL/min. Fraction filtered => 20 % | 0 100 1
B The concentration of the fluid is measured along a nephron in units of 100 mOsm per litre, in a person short of water. In Bowman's capsule: 3. At the end of the proximal tubule: the same. At the tip of the loop of Henle: four times as much. At the top of the ascending limb, after salts have been pumped out: 1. At the end of the collecting duct: the same as at the tip of the loop. In another person who has just drunk two litres of water, the end of the duct is at 1 less than the capsule. | Raise each bar to the concentration.
Capsule = 3
Proximal end = 3
Tip of loop = 12
Top of limb = 1
Duct, thirsty = 12
Duct, drank = 2
T Each part of the nephron has its cells and its function. | Sort each feature.
Glomerulus and Bowman's capsule :: podocytes leave slits between their feet ; blood arrives by an afferent arteriole wider than the efferent one ; proteins and cells are held back
Proximal convoluted tubule :: microvilli and many mitochondria line the wall ; all the glucose is taken back by co-transport ; about two thirds of the water is reabsorbed
Loop of Henle :: the ascending limb pumps out salts but is impermeable to water ; it is very long in the kangaroo rat of the deserts
Collecting duct :: its permeability to water depends on ADH ; the urine receives its final concentration
= by7-glucose Blood glucose and body temperature
i The islets of Langerhans: β cells secrete insulin when glucose rises, α cells secrete glucagon when it falls. The liver stores or releases glucose.
i Type 1 diabetes: the β cells are destroyed. Type 2: the target cells respond poorly to insulin.
i The hypothalamus is the thermostat. Endotherms produce heat by metabolism; ectotherms rely mainly on behaviour.
B Two volunteers drink the same sweet solution; blood glucose is measured in units of 10 mg per 100 mL. Healthy volunteer: 8 at the start, 14 after 30 min, 9 after 2 hours. Volunteer with diabetes: 6 more than the healthy one at the start, 8 more than the healthy one after 30 min, and twice the value of the healthy one after 2 hours. | Raise each bar to the blood glucose level.
Healthy, 0 = 8
Healthy, 30min = 14
Healthy, 2 h = 9
Diabetic, 0 = 14
Diabetic,30min = 22
Diabetic, 2 h = 18
T One hormone lowers blood glucose; several raise it. | Sort each effect.
Insulin :: more glucose carriers in the membranes of muscle cells ; glycogenesis: glucose is stored as glycogen ; more glucose is turned into fat ; its lack causes glucose to appear in the urine
Glucagon :: it is secreted by the α cells ; glycogenolysis in the liver between meals ; gluconeogenesis from amino acids ; it acts mostly on the liver
Adrenaline :: it is secreted by the adrenal medulla ; it raises blood glucose in case of danger ; it also makes the heart beat faster
X A traveller goes from Bamenda, where the evening is cool, to Garoua in April. | Complete the explanation.
In Bamenda, the arterioles of the skin narrow: this is [vasoconstriction].
Muscles contract and relax quickly: [shivering] produces heat.
In Garoua, thermoreceptors in the skin and in the [hypothalamus] detect the warming.
The arterioles dilate, and heat is lost by [radiation] from the skin.
Sweat takes [latent heat] from the skin as it evaporates.
A lizard moves into the shade: it is an [ectotherm] and uses its [behaviour].
+ endotherm ; cerebellum ; vasodilation ~ Vasodilation widens the arterioles and helps the loss of heat. ; condensation
O Glucagon acts on a liver cell without entering it. | Put the events of the cascade in order.
Glucagon binds to a receptor on the membrane of the liver cell > The activated receptor switches on a G protein > The G protein activates adenylate cyclase > Adenylate cyclase changes ATP into cyclic AMP > Cyclic AMP activates protein kinase A > Protein kinase A starts a chain of enzyme activations > Glycogen phosphorylase breaks down glycogen > Glucose leaves the liver cell and enters the blood
# Coordination
@ b03 Nerve impulse and synapse
= by7-impulse The nerve impulse
i At rest, the inside of the axon is at about −70 mV: the sodium-potassium pump and the greater permeability to K⁺ maintain this resting potential.
i Action potential: at threshold (about −55 mV), voltage-gated Na⁺ channels open and Na⁺ enters (depolarisation to about +40 mV); then K⁺ channels open and K⁺ leaves (repolarisation).
i All-or-nothing law. The refractory period makes impulses separate and one-way. In myelinated axons, the impulse jumps from node to node: saltatory conduction.
L The impulse is born near the cell body and travels to the other end. | Place the name of each part.
neurone
+ sarcomere ; synaptic cleft ; Schwann nucleus
O A stimulus reaches an axon at rest. | Put the events of one action potential in order.
The stimulus makes the inside of the axon slightly less negative > The membrane reaches its threshold potential > Voltage-gated sodium channels open and sodium rushes in > The inside of the axon becomes positive > The sodium channels close and the potassium channels open > Potassium leaves the axon and the inside becomes negative again > The membrane is briefly hyperpolarised > The membrane returns to its resting potential
G Read an oscilloscope trace with typical values. | Set each value.
Resting potential, about => −70 mV | −100 100 5 | 1
Threshold potential, about => −55 mV | −100 100 5 | 1
Peak of the action potential, about => 40 mV | −100 100 5 | 1
Change from −70 mV to +40 mV => 110 mV | 0 200 5
Impulse over 1.2 m in 10 ms. Speed => 120 m/s | 0 200 5
Refractory period 2 ms. Maximum frequency of impulses => 500 per second | 0 1000 50
B The speed of conduction is measured in different fibres, in metres per second. Unmyelinated fibre of 1 µm: 2. Unmyelinated giant axon of a squid, 500 µm: 24. Myelinated mammalian fibre of 5 µm: 6 more than the giant axon. Myelinated fibre of 10 µm: twice the speed of the 5 µm one. Same 10 µm fibre cooled to 20 °C: 24 less. Same 10 µm fibre after its myelin is destroyed by a disease: 4. | Raise each bar to the speed.
Plain, 1 µm = 2
Squid, 500 µm = 24
Myelin, 5 µm = 30
Myelin, 10 µm = 60
10 µm, cooled = 36
Myelin lost = 4
= by7-synapse Synaptic transmission
i The impulse opens Ca²⁺ channels in the presynaptic knob; vesicles release a neurotransmitter by exocytosis; it diffuses across the cleft and binds to receptors.
i Excitatory synapses depolarise the postsynaptic membrane (EPSP); inhibitory ones hyperpolarise it (IPSP). Summation, in space or in time, decides whether the threshold is reached.
i Synapses ensure one-way transmission, but drugs and poisons can disturb them.
L An electron micrograph of a synapse shows a gap of about 20 nm. | Place the name of each part.
synapse
+ sieve plate ; node of Ranvier ; Z line
O Acetylcholine carries a message from one neurone to the next. | Put the events in order.
An action potential arrives at the presynaptic knob > Calcium channels open and calcium ions enter the knob > Vesicles fuse with the presynaptic membrane > Acetylcholine is released into the cleft > Acetylcholine binds to receptors on the postsynaptic membrane > Sodium ions enter the postsynaptic neurone > An action potential starts if the threshold is reached > Acetylcholinesterase breaks down the acetylcholine
R Many poisons and medicines act on synapses. | Match each substance with its action.
Curare => blocks acetylcholine receptors of muscles: paralysis
Organophosphate insecticide => blocks acetylcholinesterase: lasting contractions
Nicotine => imitates acetylcholine at some receptors
Botulinum toxin => stops the release of acetylcholine
Cocaine => blocks the reuptake of dopamine, so addiction develops
Some antidepressants => slow the reuptake of serotonin
B A neurone at −70 mV fires if its potential rises by at least 15 mV. In a model, one impulse from A raises it by 4 mV, one from B by 8 mV, and one from the inhibitory neurone C lowers it by 4 mV. Give the total rise, in mV, for each combination. | Raise each bar to the total rise.
A alone = 4
A + B = 12
A + A + B = 16
B + B = 16
B + B + C = 12
A + B + C = 8
@ b04 Muscle and hormones
= by7-muscle Muscle contraction
i Sarcomere: from Z line to Z line. When it contracts, actin slides between myosin: the I band and H zone shorten, the A band keeps its length.
i Calcium released by the sarcoplasmic reticulum binds to troponin; tropomyosin moves and uncovers the binding sites of actin.
i ATP detaches the myosin head and recharges it. ATP is restored by creatine phosphate, glycolysis and aerobic respiration.
O A motor impulse reaches a fibre of the biceps. | Put the events in order.
Acetylcholine depolarises the sarcolemma > The action potential enters the T tubules > The sarcoplasmic reticulum releases calcium ions > Calcium ions bind to troponin > Tropomyosin uncovers the binding sites on actin > Myosin heads attach to actin > The myosin heads tilt and pull the actin filaments > New ATP molecules detach the myosin heads
G A sarcomere of 2.5 µm contains an A band of 1.6 µm. | Set each result.
Resting sarcomere: total length of the I band on both sides => 0.9 µm | 0 3 0.1
Sarcomere shortened to 2.0 µm: length of the A band => 1.6 µm | 0 3 0.1
Sarcomere shortened to 2.0 µm: total length of the I band => 0.4 µm | 0 3 0.1
Shortening from 2.5 to 2.0 µm, as a percentage of the resting length => 20 % | 0 100 1
Muscle fibre of 25 mm: number of 2.5 µm sarcomeres in line, in thousands => 10 | 0 50 1
T Not all fibres are made for the same race. | Sort each feature.
Slow-twitch fibre (marathon) :: rich in myoglobin, so it looks red ; many mitochondria and capillaries ; relies on aerobic respiration ; tires slowly
Fast-twitch fibre (sprint) :: pale and rich in glycogen ; relies mainly on anaerobic glycolysis ; tires quickly ; produces much lactate
Cardiac muscle :: branched cells joined by intercalated discs ; beats without a nervous stimulus ; never enters lasting contraction (tetanus) thanks to a long refractory period
S A candidate describes a contraction. | Touch the wrong word.
During contraction, the [A] band becomes shorter.
Calcium ions bind to [myosin] and set off the contraction.
After death, the lack of [calcium] leaves the myosin heads attached: rigor mortis.
Creatine phosphate restores ATP during the first [hours] of a sprint.
The two ends of a sarcomere are the [M] lines.
At a neuromuscular junction, the transmitter is [adrenaline].
= by7-hormones Hormones in animals and plants
i Peptide hormones and adrenaline bind to membrane receptors and use a second messenger. Steroid hormones enter the cell and act on genes.
i The hypothalamus controls the pituitary, which controls other glands. Negative feedback keeps levels steady.
i Plants: auxins, gibberellins, cytokinins, abscisic acid and ethene act together, sometimes against one another.
T The nature of a hormone decides how it acts. | Sort each statement.
Peptide hormone such as insulin or growth hormone :: it cannot cross the lipid bilayer ; it binds to a receptor on the cell surface ; it works through a second messenger or a cascade ; it is digested if swallowed
Steroid hormone such as oestrogen :: it is made from cholesterol ; it diffuses through the membrane ; its complex with the receptor switches genes on or off ; its effect often takes hours or days
Both :: they travel in the blood ; they act only on cells with the right receptor ; very small amounts are enough
O In the cold season on the Bamenda highlands, the thyroid works harder. | Put the events of regulation in order.
The hypothalamus detects cooler blood > The hypothalamus secretes TRH > TRH reaches the anterior pituitary > The anterior pituitary releases TSH > TSH stimulates the thyroid gland > The thyroid secretes more thyroxine > Thyroxine raises the metabolic rate and the production of heat > A high level of thyroxine inhibits the hypothalamus and pituitary
R A botanist can direct the growth of a plant with a few drops. | Match each plant hormone with its main action.
Auxin (IAA) => elongates shoot cells and keeps the tip dominant
Gibberellin => makes dwarf plants tall and starts amylase in germinating barley
Cytokinin => stimulates cell division and delays the ageing of leaves
Abscisic acid => closes stomata in dry weather and keeps seeds dormant
Ethene => ripens fruits and helps leaves to fall
Phytochrome (a pigment, not a hormone) => detects red light and day length
X Growth hormone and thyroxine work together during childhood. | Complete the text on growth.
Growth hormone is secreted by the anterior [pituitary].
It makes the liver release growth factors that act on the [cartilage] at the ends of long bones.
Too little in childhood causes [dwarfism]; too much causes [gigantism]; an excess in an adult causes [acromegaly].
Thyroxine contains [iodine]. Its lack before and after birth harms the development of the [brain]. Iodised salt has greatly reduced goitre in the highlands.
+ calcium ; diabetes ; pancreas ; skin colour
# Defence and health
@ b05 Immunity and tropical diseases
= by7-immunity The immune response
i Innate defence: skin, mucus, lysozyme, stomach acid, phagocytes, inflammation. Adaptive defence: B and T lymphocytes, specific and with memory.
i Humoral response: B cells, helped by T helper cells, become plasma cells that secrete antibodies. Cell-mediated response: cytotoxic T cells kill infected cells.
i Active immunity: the body makes its own antibodies (infection, vaccine). Passive: antibodies are received (placenta, milk, serum).
O A bacterium enters for the first time through a cut. | Put the events of the humoral response in order.
A macrophage engulfs the bacterium > The macrophage displays the antigen on its membrane > A T helper cell recognises the displayed antigen > The T helper cell secretes cytokines > The B lymphocyte with the matching receptor is activated > The B lymphocyte divides into a clone > Plasma cells secrete specific antibodies > Memory cells remain after the infection
B The level of antibodies is measured after two injections of the same antigen, in arbitrary units. First injection on day 0: 5 units on day 7, four times as much on day 14, and half of that on day 28. Second injection on day 28: 120 units on day 33, 80 more on day 38, and three quarters of the day 38 value on day 60. | Raise each bar to the level of antibodies.
Day 7 = 5
Day 14 = 20
Day 28 = 10
Day 33 = 120
Day 38 = 200
Day 60 = 150
T Immunity can be natural or artificial, active or passive. | Sort each situation.
Natural active :: recovery from measles leaves lifelong protection ; many adults resist severe malaria after repeated infections
Artificial active :: a child receives the BCG ; a traveller is vaccinated against yellow fever ; a girl receives the HPV vaccine
Natural passive :: antibodies cross the placenta ; first milk protects the gut of a baby
Artificial passive :: serum is injected after a snake bite ; antibodies against tetanus toxin are given to an unvaccinated wounded person ; monoclonal antibodies are given to a patient
S Correct this revision sheet on HIV and immunity. | Touch the wrong word.
HIV is a retrovirus: its genetic material is [DNA].
The virus attacks mostly [B plasma] cells carrying the CD4 marker.
The enzyme reverse [ligase] copies the RNA of the virus.
An antibody is a Y-shaped molecule made of [lipid].
A vaccine works because it leaves [platelet] cells with a long life.
In an autoimmune disease, the body attacks [foreign] cells.
= by7-disease Tropical diseases
i A vector carries a parasite from host to host. To control a disease, break the cycle: vector, reservoir, contact or infected person.
i Bilharzia: Schistosoma, freshwater snails, skin contact with water. River blindness: Onchocerca volvulus, blackflies near fast-flowing rivers. Sleeping sickness: Trypanosoma brucei, tsetse flies.
i The HbS allele persists in malarial regions because AS people resist severe malaria better: heterozygote advantage.
T Cameroon fights several parasitic diseases with community programmes. | Sort each fact.
Malaria :: the parasite invades liver cells, then red blood cells ; the vector is a female Anopheles mosquito ; treated nets are the first protection
Bilharzia :: the intermediate host is a freshwater snail ; larvae called cercariae bore through the skin ; blood appears in the urine or the stools
River blindness :: the vector is a blackfly that breeds in fast-flowing rivers ; tiny worms reach the skin and the eyes ; ivermectin is given to whole communities each year
Sleeping sickness :: the vector is the tsetse fly ; a flagellate lives in the blood, then reaches the brain
O A child bathes in the lake at Barombi Kotto, where bilharzia has long been studied. | Put the stages of the parasite's life cycle in order.
Eggs with a spine pass out in the urine of an infected person > The eggs hatch in fresh water into miracidia > A miracidium enters a freshwater snail > The parasite multiplies inside the snail > Thousands of cercariae leave the snail > A cercaria pierces the skin of a bather > The young worm travels in the blood and matures > Male and female worms pair and lay eggs in the veins of the bladder
R Each measure attacks one link of the chain. | Match each measure with the link that it breaks.
Building latrines and using them => eggs of worms no longer reach the water
Clearing water plants from the bank => freshwater snails lose their food and shelter
Setting blue cloth traps by the river => fewer tsetse flies bite the farmers
Giving ivermectin every year => fewer young worms in the skin for blackflies to pick up
Sleeping under a treated net => the night-biting mosquito cannot reach the sleeper
Adding chlorine to wells in an outbreak => cholera bacteria are killed in the water
G In a class exercise on public health, data come from an imaginary district of 5,000 people. | Set each result.
400 people carry the worm at the start of the year. Prevalence => 8 % | 0 100 1
250 new cases of malaria in a month among 5,000 people. Incidence => 50 per 1,000 | 0 200 5
Vaccine: 90 cases per 1,000 without it, 18 with it. Reduction => 80 % | 0 100 1
Both parents are AS. Children AS, protected from severe malaria => 50 % | 0 100 5
Schoolchildren infected: 60 before treatment, 15 after. Reduction => 75 % | 0 100 5
To protect 95% of 200 pupils, number to vaccinate => 190 | 0 200 5
# Reproduction
@ b06 Reproduction in humans and flowering plants
= by7-gametes Gametogenesis and hormonal control
i Spermatogenesis: continuous from puberty, four sperm per primary spermatocyte. Oogenesis: begins before birth, stops, then one egg cell and small polar bodies per primary oocyte.
i FSH makes the follicles grow; oestrogen thickens the endometrium; a peak of LH triggers ovulation; the corpus luteum secretes progesterone.
i The embryo secretes HCG, which keeps the corpus luteum active: pregnancy tests detect it.
L The sperm is a cell reduced to what is essential. | Place the name of each part.
spermatozoide
+ polar body ; ovarian follicle ; corpus luteum
O In the wall of a seminiferous tubule, a cell becomes a sperm. | Put the stages in order.
A spermatogonium divides by mitosis > The cell grows into a primary spermatocyte > The first meiotic division gives two secondary spermatocytes > The second meiotic division gives four spermatids > The spermatids are nourished by Sertoli cells > The spermatids lose cytoplasm and grow a flagellum > The sperm are released into the lumen of the tubule > The sperm mature in the epididymis
T Hormones answer one another in a cycle. | Sort each fact.
FSH and LH :: they come from the anterior pituitary ; a sudden peak triggers ovulation ; one of them stimulates the growth of the follicle
Oestrogen :: it is secreted by the growing follicle ; it repairs and thickens the endometrium after menstruation
Progesterone :: it is secreted mainly by the corpus luteum ; it keeps the endometrium rich in blood ; its fall brings on menstruation
HCG :: it is secreted by the young embryo ; it is detected in urine by a pregnancy test
G Compare the two kinds of gametogenesis. | Set each number.
Sperm formed from 25 primary spermatocytes => 100 | 0 200 1
Egg cells formed from 25 primary oocytes that complete meiosis => 25 | 0 200 1
Chromosomes in a human secondary spermatocyte => 23 | 0 100 1
Chromatids in a human secondary spermatocyte => 46 | 0 100 1
Cycle of 30 days: ovulation about 14 days before the next period, so on day => 16 | 1 35 1 | 1
Chromosomes in a human spermatogonium => 46 | 0 100 1
= by7-flower Reproduction and growth in flowering plants
i Double fertilisation: one male nucleus joins the egg cell (zygote, 2n), the other joins the two polar nuclei (endosperm, 3n).
i Photoperiodism: phytochrome exists as Pr and Pfr. Red light changes Pr to Pfr, far-red light changes Pfr to Pr. Short-day plants flower when the night is longer than a critical length.
i Growth curves are often sigmoid: slow, rapid, then slowing down.
O A grain of pollen lands on a compatible stigma of lily. | Put the events in order.
The pollen grain absorbs water and germinates > The pollen tube grows through the style, guided by its nucleus > The generative nucleus divides into two male nuclei > The tube enters the ovule by the micropyle > One male nucleus fuses with the egg cell and the other with the two polar nuclei > The zygote grows into an embryo while the triploid nucleus forms the endosperm > The integuments harden into the seed coat around the mature embryo
G Maize has 2n = 20. | Set the number of chromosomes, or the value asked.
Nucleus of a cell of the embryo => 20 | 0 100 1
Nucleus of a cell of the endosperm => 30 | 0 100 1
Nucleus of the egg cell => 10 | 0 100 1
Nucleus of a cell of the seed coat => 20 | 0 100 1
Haploid nuclei in a typical mature embryo sac => 8 | 0 20 1
Short-day plant, critical night 13 h: longest day that still lets it flower => 11 h | 0 24 1
B A maize plant is measured every ten days in a school farm, in centimetres. Day 10: 10. Day 20: twice as much. Day 30: 60. Day 40: 60 more than on day 30. Day 50: 180. Day 60: 30 more than on day 50. Day 70: 10 more than on day 60. Day 80: no change. | Raise each bar to the height.
Day 10 = 10
Day 20 = 20
Day 30 = 60
Day 40 = 120
Day 50 = 180
Day 60 = 210
Day 70 = 220
Day 80 = 220
T A short-day plant needs a night of at least 13 hours to flower. | Predict the result of each treatment.
It flowers :: a night of 15 hours without interruption ; a day of 10 hours and a night of 14 hours ; a long night cut by one flash of red, then one flash of far-red light ; a long day of 20 hours followed by a night of 14 hours
It does not flower :: a night of 10 hours ; a night of 15 hours cut in the middle by a flash of red light ; continuous light ; a long night cut by far-red, then red light ; a day of 14 hours and a night of 10 hours
The day length alone is not enough to tell :: a day of 9 hours, with nothing said about the night ; a plant whose species is not named
# Genetics and evolution
@ b07 Crosses, linkage and statistics
= by7-dihybrid Dihybrid crosses and gene interaction
i Independent assortment: AaBb × AaBb gives 9 A_B_ : 3 A_bb : 3 aaB_ : 1 aabb. The test cross AaBb × aabb gives 1:1:1:1.
i Multiply separate probabilities: the chance of aabb from AaBb × AaBb is 1/4 × 1/4 = 1/16.
i Epistasis: one gene hides another; the ratio 9:3:3:1 becomes 9:3:4 (recessive epistasis) or 9:7, 12:3:1, and so on.
B In peas, round (R) is dominant over wrinkled (r) and yellow (Y) over green (y). RrYy plants are self-pollinated and 320 seeds are harvested. Then RrYy is crossed with rryy and 320 seeds are harvested again. The genes are independent. | Raise each bar to the expected number of seeds.
F2 round yell. = 180
F2 round green = 60
F2 wrink yell. = 60
F2 wrink green = 20
Test rnd yell. = 80
Test wr. green = 80
G All the genes in these crosses are independent. | Set the expected value.
AaBb × AaBb: aabb out of 160 offspring => 10 | 0 200 1
AaBb × AaBb: AaBb out of 160 offspring => 40 | 0 200 1
AaBb × aabb: aaBb in % => 25 % | 0 100 1
AABb × aaBb: offspring showing both dominant characters, in % => 75 % | 0 100 1
Kinds of gametes made by AaBbCc => 8 | 0 50 1
Kinds of gametes made by AABbCc => 4 | 0 50 1
R A ratio in the offspring reveals the genetics of the parents. | Match each phenotypic ratio with its explanation.
3:1 => two heterozygotes for one gene with complete dominance
1:2:1 => two heterozygotes for one gene with incomplete dominance
2:1 => two heterozygotes when one homozygote dies as an embryo
9:3:3:1 => two double heterozygotes, independent genes
1:1:1:1 => a double heterozygote test-crossed, independent genes
9:3:4 => two double heterozygotes with recessive epistasis
9:7 => two double heterozygotes, both dominant alleles needed for colour
X In mice, gene C allows pigment to be made; gene B makes it black (B) or brown (b). Mice cc are white. | Complete the reasoning for the cross CcBb × CcBb.
The 9/16 that are C_B_ are [black].
The 3/16 that are C_bb are [brown].
All the mice cc, whatever their gene B, are [white]: they make up [4/16] of the litter.
Gene C hides the effect of gene B: this is called [epistasis].
Because two copies of c are needed, it is of the [recessive] type.
+ grey ; 1/16 ~ 1/16 is only the share of ccbb, but ccB_ mice are white as well. ; dominant ; crossing over
= by7-linkage Linkage, recombination and chi-squared
i Linked genes lie on the same chromosome. In a test cross, parental types are more frequent than recombinants.
i Recombination frequency = recombinants ÷ total × 100. 1% = 1 map unit (centimorgan).
i χ² = sum of (O − E)² ÷ E. Degrees of freedom = classes − 1. If χ² is below the critical value at 5%, the difference may be due to chance.
B In maize, a plant heterozygous for two genes, colour and shape, is test-crossed: 400 grains. If the genes were independent, each of the four classes would have the same number. In fact, coloured full: 180; colourless shrunken: 20 fewer than coloured full; coloured shrunken: 40; colourless full: half of coloured shrunken. | Raise each bar: the expected number for one class, then the numbers observed, then the total of recombinants.
Expected each = 100
Col. full = 180
Not c. shrunk. = 160
Col. shrunken = 40
Not c. full = 20
Recombinants = 60
G A cross gives O = 84, 36, 27 and 13 for a total of 160; the hypothesis is 9:3:3:1. | Set each step of the test.
Expected number in the largest class => 90 | 0 200 1
Expected number in the smallest class => 10 | 0 200 1
(O − E)² ÷ E for the largest class: O = 84 => 0.4 | 0 5 0.1
(O − E)² ÷ E for the second class: O = 36, E = 30 => 1.2 | 0 5 0.1
Total: 0.4 + 1.2 + 0.3 + 0.9. Value of χ² => 2.8 | 0 10 0.1
Degrees of freedom for four classes => 3 | 0 10 1
O Three genes are linked: A to B, 5 map units; B to C, 12; A to C, 17. | Put the steps of the reasoning in order, from the cross to the map.
Cross a plant heterozygous for the genes with a homozygous recessive plant > Count the offspring in each phenotypic class > Identify the two most frequent classes as the parental types > Add up the recombinants for each pair of genes > Divide the recombinants by the total to get each frequency > Convert each frequency into map units > Place the two genes with the greatest distance at the ends > Place the third gene between the two end genes
S Interpret the statistics without going too far. | Touch the wrong word or group.
χ² = 2.8 with a critical value of 7.82: we [reject] the hypothesis of a 9:3:3:1 ratio.
A recombination frequency of 15% means a distance of [85] map units.
Two genes on [the same] chromosomes always assort independently.
In a test cross with complete linkage, there are [four] phenotypic classes.
Crossing over during [mitosis] of the gamete-forming cells explains the recombinants.
The further apart two linked genes are, the [lower] their recombination frequency.
@ b08 Populations and evolution
= by7-hardy The Hardy-Weinberg principle
i For a gene with two alleles: p + q = 1 and p² + 2pq + q² = 1. q² is the frequency of the homozygous recessives.
i Allele frequencies stay constant if the population is large, mating is random, and there is no mutation, migration or selection.
i If the frequencies change, the population is evolving: selection, genetic drift, gene flow, mutation.
G Start from q², take the square root, then find p. | Set each value.
q² = 0.04. Frequency q of the recessive allele => 0.2 | 0 1 0.01
q = 0.2. Frequency p of the dominant allele => 0.8 | 0 1 0.01
p = 0.8, q = 0.2. Frequency of the heterozygotes => 0.32 | 0 1 0.01
p = 0.9. Frequency of the homozygous recessives => 0.01 | 0 1 0.01
Albinism: 1 birth in 10,000 has two recessive alleles. Frequency q => 0.01 | 0 1 0.01
51% of a population show the dominant character. Frequency q => 0.7 | 0 1 0.01
B In a class exercise, a population of 1,000 people is at Hardy-Weinberg equilibrium for HbA (p = 0.8) and HbS (q = 0.2). In a second, imaginary population of 1,000 people, p = 0.6 and q = 0.4. | Raise each bar to the expected number of people, at birth.
1: AA = 640
1: AS = 320
1: SS = 40
2: AA = 360
2: AS = 480
2: SS = 160
T A gene pool may stay still or move. | Sort each situation.
Keeps allele frequencies constant :: a very large population ; mating at random ; no migration in or out ; every genotype having the same number of offspring
Changes allele frequencies by selection :: AS people survive severe malaria better than AA people ; an insecticide kills only the sensitive mosquitoes ; the best-hidden moths leave more young
Changes allele frequencies without selection :: a storm leaves only ten lizards alive by chance ; a few birds found a colony on an island ; pollen arrives from another population ; a mutation creates a new allele
X In a coastal area with a lot of malaria, HbS stays common although SS people often die young. | Complete the explanation.
People SS suffer from sickle-cell disease: selection acts [against] this genotype.
People AA are more exposed to severe [malaria].
People AS resist better and leave more [offspring] on average.
This is called heterozygote [advantage].
Both alleles are therefore kept in the population: it is a [balanced] polymorphism.
Where malaria disappears, the frequency of HbS slowly [falls].
+ in favour of ; rises ; unstable ; influenza ; parents
= by7-species Speciation and evidence for evolution
i A species is a group of organisms that can interbreed and give fertile offspring. Speciation needs isolation, then divergence.
i Allopatric speciation: a geographical barrier. Sympatric speciation: isolation in the same place (season, behaviour, polyploidy).
i Evidence: fossils, comparative anatomy (homologous structures), embryology, biogeography, DNA and protein sequences.
O A river changes its course and cuts a population of rodents in two. | Put the events of allopatric speciation in order.
One population of rodents interbreeds freely > The river divides the population into two groups > Gene flow between the two groups stops > Different mutations appear in each group > Selection favours different alleles on each bank > The two gene pools become more and more different > The river dries up and the two groups meet again > The two groups can no longer produce fertile offspring
F The history of life is dated from rocks; the ages are rounded, in millions of years (Ma) before the present. | Place each event on the timeline, from the oldest.
4,550 Ma @ the Earth forms
3,500 Ma @ mats of bacteria leave the first clear fossils
2,400 Ma @ oxygen begins to build up in the air
540 Ma @ animals with hard parts become common in the sea
470 Ma @ the first plants colonise the land
230 Ma @ the first dinosaurs appear
66 Ma @ a mass extinction ends the reign of the dinosaurs
0.3 Ma @ Homo sapiens lives in Africa
R Every branch of biology gives its evidence. | Match each piece of evidence with what it shows.
Same bones in a human arm and a bat's wing => homologous structures: a common ancestor
Wings of a bird and of a butterfly => analogous structures: the same function, different origins
Reduced pelvic bones in a whale => a vestigial organ inherited from walking ancestors
Archaeopteryx, with feathers and teeth => a transitional fossil between two groups
Few differences between human and chimpanzee DNA => a recent common ancestor
Different finches on neighbouring islands => adaptive radiation from one ancestral species
S Natural selection takes several forms and is easily misunderstood. | Touch the wrong word or group.
Stabilising selection favours the [extreme] phenotypes.
Babies of average mass survive best: this is an example of [directional] selection.
Selection acts directly on the [genotype], through survival and reproduction.
Genetic drift has the strongest effect in [large] populations.
A mule is [fertile], so the horse and the donkey are separate species.
Resistance appears in bacteria [because they need it].
# Ecology
@ b09 Ecosystems and people
= by7-ecology Productivity and populations
i Net primary production: NPP = GPP − R (respiration of the producers). It is the energy available to consumers.
i A population grows with births and immigration and falls with deaths and emigration. Growth is exponential at first, then slows near the carrying capacity K.
i Density-dependent factors (food, disease, predators) act more strongly in a crowded population; density-independent ones (storm, fire) do not depend on numbers.
G Energy is in kJ per m² per year. | Set each result.
GPP 9,000, respiration of the plants 5,000. NPP => 4000 kJ | 0 10000 100
NPP 4,000. Energy taken by herbivores at 10% => 400 kJ | 0 1000 10
Herbivores take in 400, lose 240 in respiration and 120 in dung. Growth => 40 kJ | 0 1000 10
Mark and recapture: 40 marked, then 50 caught, 10 of them marked. Population => 200 | 0 1000 10
Mean of 8 plants per quadrat of 0.25 m². Plants per m² => 32 | 0 100 1
200 cane rats, 60 births, 20 deaths, 10 arrive, 30 leave. New number => 220 | 0 1000 10
B Yeast grows in a closed flask of sugar solution; the number of cells is given in millions per mL. At 0 h: 2. After 4 h: four times as many. After 8 h: 32. After 12 h: twice the number at 8 h. After 16 h: 8 more than at 12 h. After 20 h: the same as at 16 h. After 40 h, the sugar is used up and the ethanol is toxic: half of the number at 20 h. | Raise each bar to the number of cells.
0 h = 2
4 h = 8
8 h = 32
12 h = 64
16 h = 72
20 h = 72
40 h = 36
T Two ecologists discuss what limits a population of locusts. | Sort each factor or example.
Density-dependent :: a fungus that spreads quickly in a dense swarm ; competition for the same leaves ; birds that gather where locusts are numerous ; lack of space for laying eggs
Density-independent :: a sudden cold night ; a bush fire ; a long drought ; a flood that drowns the eggs
Interaction between two species :: mutualism between Rhizobium and a legume ; commensalism of an orchid on a tree ; parasitism of dodder on a hedge ; predation of antelopes by a lion
S Read the pyramids carefully. | Touch the wrong word or group.
A pyramid of [energy] may be upside down when a tree feeds many insects.
In the sea, a small biomass of plankton can feed a larger one of fish because plankton multiplies [slowly].
Net primary production is always [greater] than gross primary production.
Two species with exactly the same niche can [live together for ever] in the same place.
At the carrying capacity, births are about [twice] the deaths.
Nutrients flow in [one direction only] through an ecosystem.
= by7-succession Succession, pollution and conservation
i Primary succession starts on bare ground without soil (lava, rock); secondary succession on soil already formed (abandoned farm). It leads to a climax community.
i Pioneers tolerate harsh conditions and prepare the soil. Species diversity and biomass generally increase.
i Sewage and fertilisers: more decomposition, a higher biochemical oxygen demand (BOD), less dissolved oxygen. Conservation combines protected areas, seed banks, laws and work with communities.
O The lava flow of 1922 on Mount Cameroon is slowly becoming green. | Put the stages of a primary succession in order.
The lava cools and forms bare rock > Lichens settle and begin to break up the rock > Mosses grow in the first thin layer of soil > Ferns and grasses take root in deeper soil > Shrubs shade out the grasses > Fast-growing pioneer trees overtop the shrubs > Slow-growing forest trees replace the pioneer trees > A stable climax forest is established
B Sewage flows into a stream. Dissolved oxygen is measured as a percentage of saturation. 100 m upstream: 95. At the outlet of the sewage: 40 less than upstream. 200 m downstream: 20, the lowest value. 1 km downstream: twice as much as at 200 m. 3 km downstream: 30 more than at 1 km. 8 km downstream: 5 less than upstream. | Raise each bar to the percentage of saturation.
Upstream = 95
Outlet = 55
200 m = 20
1 km = 40
3 km = 70
8 km = 90
R Living things and simple measurements reveal the state of a river or the air. | Match each observation with its interpretation.
A high biochemical oxygen demand => much organic matter is being decomposed
Bloodworms and sludge worms only => water poor in oxygen
Mayfly and stonefly nymphs => clean water rich in oxygen
Bushy lichens on the trees => air with little sulphur dioxide
A thick green layer of algae => water enriched with nitrate and phosphate
Thin eggshells of birds of prey => accumulation of DDT along the food chain
T Conservation can take place in nature or away from it. | Sort each action.
In situ: in the natural habitat :: Korup National Park ; a no-fishing zone in a lagoon ; a sacred forest protected by the village ; a corridor linking two forests
Ex situ: away from the habitat :: a seed bank in cold storage ; Limbe Botanic Garden ; breeding in captivity of an endangered monkey ; tissue culture of a rare orchid
Reducing the pressure :: improved stoves that use less wood ; ecotourism that pays local guides ; farming cane rats to replace bushmeat ; checking timber permits on the roads
# Biotechnology and investigation
@ b10 Genes, tools and data
= by7-genetic Genetic engineering
i Recombinant DNA: a restriction enzyme cuts the gene and the vector, ligase joins them, a host cell multiplies the gene. A marker gene shows which cells were transformed.
i cDNA is made from mRNA with reverse transcriptase: it has no introns, so bacteria can use it.
i PCR copies DNA: 95 °C (strands separate), about 55 °C (primers bind), 72 °C (Taq polymerase extends). Electrophoresis separates fragments by size: the smallest travel farthest.
O A laboratory wants bacteria that make a human hormone. | Put the steps in order.
Extract the mRNA of the hormone from human cells > Make cDNA from the mRNA with reverse transcriptase > Add sticky ends to the cDNA > Cut a plasmid with a restriction enzyme giving the same sticky ends > Join the cDNA and the plasmid with DNA ligase > Mix the recombinant plasmids with bacteria treated with calcium ions > Grow the bacteria on a medium with an antibiotic to select them > Culture the selected bacteria in a fermenter > Purify the hormone from the culture
G PCR doubles the number of DNA molecules at each cycle. | Set each value.
Temperature that separates the two strands => 95 °C | 0 100 1 | 1
Temperature at which Taq polymerase works best => 72 °C | 0 100 1 | 1
One molecule at the start. After 5 cycles => 32 | 0 200 1
Three molecules at the start. After 4 cycles => 48 | 0 200 1
Cycles needed to go from 1 molecule to 1,024 => 10 | 0 40 1
Circular plasmid cut at 3 sites by one enzyme. Number of fragments => 3 | 0 10 1
F Biotechnology moved fast after the structure of DNA was known. | Place each event on the timeline.
1953 @ Watson and Crick publish the double helix
1973 @ Cohen and Boyer clone a recombinant plasmid
1982 @ human insulin made by bacteria is approved for sale
1984 @ Alec Jeffreys discovers DNA fingerprinting
1996 @ Dolly the sheep is born from an adult cell nucleus
2003 @ the Human Genome Project is declared complete
2012 @ CRISPR-Cas9 is shown to cut a chosen sequence of DNA
R Each tool of the molecular biologist has a precise job. | Match each tool with its job.
Restriction endonuclease => cuts DNA at a palindromic sequence
DNA ligase => reforms the sugar-phosphate backbone between fragments
Reverse transcriptase => makes DNA from an RNA template
Taq polymerase => copies DNA at a high temperature
Gel electrophoresis => separates DNA fragments according to their size
DNA probe => finds a complementary sequence by hybridisation
Marker gene => shows which cells have taken up the plasmid
= by7-data Sampling, statistics and critical thinking
i Random sampling avoids bias: coordinates from random numbers, quadrats, a running mean to choose the number of samples. A transect follows a gradient.
i The null hypothesis says that there is no difference or no association. If the calculated value exceeds the critical value at p = 0.05, we reject it.
i Correlation does not prove causation. The standard deviation measures the spread around the mean.
O A class compares the number of Tridax plants in mown and unmown parts of a school field. | Put the steps of the investigation in order.
State the null hypothesis > Mark out a grid with two tapes in each part > Choose the coordinates with random numbers > Place the quadrat at each pair of coordinates > Count the plants inside each quadrat > Calculate the mean and standard deviation for each part > Carry out the statistical test > Compare the result with the critical value > Accept or reject the null hypothesis
G Process the data as in the practical paper. | Set each result.
Quadrats: 3, 5, 4, 6 and 2 plants. Mean => 4 | 0 20 0.1
Quadrat of 1 m², mean 4 plants, field of 50 m². Estimated number of plants => 200 | 0 1000 10
χ² with 2 classes: O = 60 and 40, E = 50 and 50. Value of χ² => 4 | 0 20 0.1
Critical value at 5% for 1 degree of freedom (3.84), to one decimal place => 3.8 | 0 20 0.1
Species found in 15 of 60 quadrats. Percentage frequency => 25 % | 0 100 1
Estimates of cover: 30, 50 and 40%. Mean cover => 40 % | 0 100 1
V Choose the right method or word for each study. | Complete each sentence.
To study the zones of plants from the shore of Tiko to dry land, lay a [transect].
To estimate the number of grasshoppers in a field, use [mark and recapture].
To compare the abundance of a plant in two fields, place [quadrats] at random.
To know whether offspring fit a 3:1 ratio, use the [chi-squared] test.
A large [standard deviation] shows that the values are widely spread.
Two variables that rise together show a positive [correlation].
A group that receives no treatment is the [control].
+ experiment ; causation ~ Rising together does not prove that one causes the other. ; pitfall photograph ; bias
S Students draw conclusions too quickly. | Touch the part that is not justified by the data.
{The mean height was 12 cm with fertiliser and 9 cm without}, so [fertiliser helps every species of plant].
{Villages with more storks have more babies}, so [storks bring babies].
{χ² = 1.2 is below the critical value of 3.84}, so [the null hypothesis is certainly true].
{One smoker lived to 95}, so [smoking is harmless].
{The enzyme was fastest at 40 °C among 20, 40 and 60 °C}, so [its optimum is exactly 40 °C].
{Only one plant was grown in each pot, without repeats}, but [the result is reliable].
{Fish died after the rains}, so [the rain alone killed them].
`, { classe: { curriculum: "CM-EN", level: "UPPER_SIXTH" } });
