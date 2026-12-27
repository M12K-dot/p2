import { fiches } from "../cep/fiches";

export const GEOGRAPHY_F4 = fiches("GEOGRAPHY", String.raw`
# Working with topographic maps
@ g01 Grid references, contours and slopes
= gy4-grid Grid references and bearings
i The numbers of the vertical lines (eastings) are read first, those of the horizontal lines (northings) second: "along the corridor, then up the stairs".
i A four-figure reference (2356) gives a square. A six-figure reference (234567) gives a point: the third and the sixth figures are tenths of a square.
i A bearing is an angle measured clockwise from grid north, from 0° to 360°. The return bearing differs by 180°.
O A visitor asks for the six-figure reference of a church on the map of Bamenda. | Put the steps in order.
find the church on the map > read the number of the grid line just left of the church > estimate the tenths from the left grid line to the church > write down the three figures of the easting > read the number of the grid line just below the church > estimate the tenths from the lower grid line to the church > add the three figures of the northing > check the six figures with the key and the title
G In reference 234567, the easting is 234 and the northing 567. | Work out and set the value.
Church between lines 42 and 43, at 3 tenths. Easting => 423 | 400 500 1
Church between lines 17 and 18, at 8 tenths. Northing => 178 | 100 200 1
Points 420560 and 450560 at 1:50,000, squares of 1 km. Distance => 3 km | 0 20 0.5
Bearing from A to B: 70°. Bearing from B to A => 250 ° | 0 360 5
Bearing from C to D: 200°. Bearing from D to C => 20 ° | 0 360 5
Hill lying exactly north-east of the school. Bearing => 45 ° | 0 360 5
S In a slip test, a pupil made one mistake in each answer. | In each sentence, touch the mistake.
{Eastings are the vertical lines}, and [their numbers are read last].
{The reference 2356 has four figures}: [it gives an exact point].
{In 234567, the easting is 234} and [the third figure is a tenth of a kilogram].
{A bearing is an angle}: [it is measured from the south].
{East has a bearing of 90°} and [west has a bearing of 180°].
{On a 1:50,000 map, one square of 2 cm} [has a side of 5 km].
{To find a return bearing}, [you add 90°].
V Three norths, one corridor and many squares: get the words right. | Complete each sentence.
Vertical grid lines, numbered from west to east, are called [eastings].
Horizontal grid lines, numbered from south to north, are called [northings].
A reference with four figures gives a [square] on the map.
A reference with six figures gives a [point] on the map.
Bearings are measured in a [clockwise] direction.
The needle of a compass points to [magnetic] north.
The angle between true north and the north of the compass is the magnetic [declination].
+ contours ~ Contours join places of equal height. ; gradient ; anticlockwise ~ Bearings turn like the hands of a clock. ; legend
= gy4-contours Contours, gradient and cross-sections
i A contour joins places of the same height. The vertical interval is the difference in height between two neighbouring contours.
i Close contours: steep slope. Wide apart: gentle slope. Evenly spaced: uniform slope. V pointing uphill: valley. V pointing downhill: spur.
i Gradient = vertical rise ÷ horizontal distance, in the same unit. A rise of 100 m over 1,000 m is 1 in 10, or 10 per cent.
T Learn to see the hills through the lines. | Put each contour pattern in the right group.
Steep land :: contours packed close together ; lines that touch at a cliff ; ten contours within one centimetre
Flat or gentle land :: contours very far apart ; a wide area without any contour ; a swamp beside a winding river
A summit :: closed rings with the highest number in the middle ; a spot height inside the smallest ring ; a triangle marked 1,860 inside a small circle
A valley :: V shapes that point towards higher ground ; a blue line that crosses the bends of the contours
G Use the same unit above and below the line: metres with metres. | Work out and set the value.
Contours 1,200, 1,220, 1,240... Vertical interval => 20 m | 0 100 5
From 1,200 m to 1,500 m of height. Rise => 300 m | 0 1000 20
Rise of 300 m over 6 km. Gradient 1 in... => 20 | 0 100 1
Rise of 80 m over 400 m. Gradient => 20 % | 0 100 1
Gradient 1 in 25. Distance needed to climb 40 m => 1000 m | 0 2000 50
Cross-section 1:50,000 across, 1 cm for 100 m up. Vertical exaggeration => 5 times | 0 20 1
O A cross-section shows the land as if it had been cut with a knife. | Put the steps in order.
join points A and B on the map with a pencil line > lay the edge of a strip of paper along line AB > mark on the strip each contour that crosses line AB > write the height beside each mark on the strip > draw a frame with a vertical scale of heights > place the strip under the base of the frame > plot a point above each mark at the right height > join the plotted points with a smooth curve > write the title, both scales and the names of the hills and rivers
X A teacher and her class study the sheet of Bamenda before a hike. | Complete the text with the labels.
"In the west, the contours are far apart: this is a [gentle] slope, good for the first hour.
Then they become crowded. We must climb a steep wall, called an [escarpment].
Above it, there is a wide area with hardly any lines: we reach the [plateau]. Look at the V shapes that point uphill: each of them is a [valley], and the blue line in it is a stream.
Two closed rings with a low place between them show two summits and a [col], or saddle: our path goes through it. From there, we cannot see the village, because the slope is [convex]: it is gentle at the top and steep at the bottom and it hides the foot of the hill."
+ delta ; uniform ~ On a uniform slope, all the contours are evenly spaced. ; island ; volcano
# How landforms are made
@ g02 Rocks break down
= gy4-weathering Weathering and mass movement
i Weathering is the breaking up of rocks on the spot, without transport. Erosion wears the land away and carries the material off.
i Physical weathering breaks rock into pieces (heat and cold, frost, release of pressure). Chemical weathering changes its minerals (oxidation, carbonation, hydrolysis). Biological weathering is the work of living things.
i Mass movement is the downhill movement of soil and rock under gravity: soil creep (very slow), landslide, mudflow, rockfall (fast).
T Stand in front of a granite boulder near Kaele or a wall of laterite near Bertoua. | Put each example in the right type of weathering.
Physical :: the surface peels off like an onion after hot days and cool nights ; water freezes in a crack and splits the rock ; salt crystals grow and force the grains apart
Chemical :: iron in the rock rusts and turns red ; rainwater slowly dissolves limestone ; feldspar in granite turns into clay
Biological :: the roots of a fig tree open a crack ; lichens attack the stone with acids ~ The acid comes from a living thing. ; termites and moles bring fresh grains to the air
O After ten days of rain, a hillside gives way above a quarter of Limbe. | Put the events in order.
houses are cut into the foot of the slope > heavy rain falls for several days > water sinks into the deep soil > the wet soil becomes heavy and slippery > cracks open at the top of the slope > the mass of soil suddenly slides downhill > mud and trees cover the road below > rescuers search for the people trapped under the mud
R Gravity has several speeds. | Match each mass movement with its sign.
soil creep => fence posts and trees slowly lean downhill
landslide => a whole hillside of soil and rock slides down at once
mudflow => a river of wet earth rushes down a valley
rockfall => blocks drop from a cliff and pile up at its foot
slumping => a piece of river bank tilts backwards as it sinks
subsidence => the ground sinks above an old mine
S The council of Dschang wants to avoid another disaster. | In each sentence, touch the action that makes a landslide MORE likely.
{Drains lead the water away}, but [a neighbour digs out the foot of the slope].
[All the trees on the hill are cut], {although the notice forbids it}.
{Grass is planted on the bank} while [a pipe leaks into the ground all night].
[Three heavy houses are built on the edge], {near the new wall}.
{The geologist measures the cracks}; [the farmer ploughs up and down the slope].
{A wall of wire and stones is built}, and [lorries unload rubble at the top].
= gy4-limestone Limestone country
i Rainwater takes up carbon dioxide and becomes a weak acid. It slowly dissolves limestone: this is carbonation. The landscape it makes is called karst.
i At the surface: limestone pavements with grooves (grikes) and blocks (clints), swallow holes, dry valleys. Underground: caves and rivers.
i In caves, stalactites hang from the ceiling; stalagmites grow from the floor; together they can form a pillar.
X Follow a drop of water in the limestone hills of Slovenia, where the word "karst" was born. | Complete the text with the labels.
As it falls, the drop takes up carbon dioxide from the air, and more from the [soil]. It is now a weak [acid].
It enters a joint in the rock and widens it. Where several joints meet, a stream suddenly disappears into a [swallow] hole.
Deep below, the water has hollowed out a [cave]. Drops fall from the roof and leave a little [calcite] each time.
At last, the stream meets a layer of clay, which it cannot cross. It flows sideways and comes out in the daylight at a [spring].
+ delta ; crater ; granite ~ Granite does not dissolve in this way. ; permeable ~ Limestone lets water through; the drop itself is not permeable.
T The strangest part of a limestone region cannot be seen from the road. | Put each feature where it is found.
On the surface :: a pavement of bare blocks called clints ; deep grooves called grikes ; a dry valley ; a large hollow called a doline ; a swallow hole
Underground :: stalactites ; stalagmites ; a pillar joining roof and floor ; a river flowing in total darkness ; a vast chamber full of echoes
O How does a cave get its pillars? | Put the stages in order.
rain takes up carbon dioxide from the air and soil > acid rainwater enters the joints of the limestone > the joints grow into passages > the water level falls and leaves the cave full of air > drops of water hang from the ceiling > each drop leaves a ring of calcite on the ceiling > a stalactite grows downwards > a stalagmite rises from the floor below the stalactite > stalactite and stalagmite join into a pillar
G Life and work in a limestone region. | Work out and set the value.
Stalactite growing 0.2 mm a year. Growth in 1,000 years, in cm => 20 cm | 0 100 5
Stalactite 40 cm, stalagmite 25 cm, cave 200 cm high. Gap left => 135 cm | 0 200 5
Stream sinks at 620 m, comes out at 480 m. Drop in height => 140 m | 0 500 10
100 t of limestone give 55 t of lime. For 400 t => 220 t | 0 500 10
Well: water at 90 m, bucket raised 1.5 m per second. Time => 60 s | 0 120 5
@ g03 The work of a river
= gy4-river-upper The upper course: a young, energetic river
i A river erodes in four ways: hydraulic action (force of water), abrasion (stones scrape the bed), attrition (stones wear one another down), solution (minerals dissolve).
i Near the source the slope is steep and the river cuts downwards: V-shaped valley, interlocking spurs, rapids, potholes, waterfalls, gorges.
i The river carries its load by traction (rolling), saltation (jumping), suspension and solution.
O Ekom Falls drop about 80 metres near Melong. Many waterfalls grow in the same way. | Put the stages in order.
a river flows from hard rock onto soft rock > the soft rock is worn away faster than the hard rock > a step appears in the bed of the river > water falls over the step and digs a plunge pool > the plunge pool undercuts the hard rock > the overhanging hard rock breaks off > the waterfall moves back upstream > a steep-sided gorge is left below the waterfall
R The river uses four tools to wear its bed and four ways to move its load. | Match each term with its meaning.
hydraulic action => water forces itself into cracks and loosens blocks
abrasion => stones carried by the river scrape the bed and banks
attrition => stones hit one another and become small and round
solution => minerals such as calcium disappear in the water
traction => big boulders roll along the bed
saltation => pebbles move by little jumps
suspension => fine mud floats and makes the water brown
C Cameroon has many waterfalls: Lobe Falls drop straight into the ocean, south of Kribi; Ekom-Nkam is near Melong; Menchum Falls are south of Wum; Nachtigal Falls are on the Sanaga, north of Yaounde; Tello Falls are east of Ngaoundere. | Place each waterfall.
Lobe @ 9.9 2.88
Ekom-Nkam @ 10.03 5.06
Menchum @ 10 6.3
Nachtigal @ 11.63 4.35
Tello @ 13.95 7.23
V Walk up the Menchum River towards its source. | Complete each sentence.
The place where a river begins is its [source].
A small river that joins a larger one is a [tributary].
The point where two rivers meet is a [confluence].
In its upper course, the river cuts [downwards] more than sideways.
Its valley has the shape of the letter [V].
Ridges that fit together like the teeth of a zip are interlocking [spurs].
Pebbles turned round by the current drill round holes, called [potholes].
+ mouth ~ The mouth is where the river ends, in the sea or a lake. ; U ~ Glaciers carve valleys in the shape of a U. ; levees ; delta
= gy4-river-lower Meanders, flood plains and deltas
i In the middle and lower course the slope is gentle. The river erodes sideways and deposits: meanders, ox-bow lakes, flood plain, levees, braided channels, delta.
i In a meander, the water is fastest on the outside of the bend (erosion, river cliff) and slowest on the inside (deposition, slip-off slope).
i A delta forms where a river brings much sediment into calm water with weak tides and currents.
O From the air, half-moon lakes can be seen beside the River Benue. | Put the stages of an ox-bow lake in order.
the river flows in a gentle bend > the current wears away the outside of the bend > sand settles on the inside of the bend > the bend becomes a large loop > the neck of the loop becomes very narrow > a flood cuts through the narrow neck > the river takes the new straight channel > deposits close both ends of the old loop > the old loop becomes an ox-bow lake
T Does the river take away or does it give? | Put each feature in the right group.
Made mainly by erosion :: the river cliff on the outside of a bend ; a gorge ; a waterfall and its plunge pool ; a pothole
Made mainly by deposition :: a levee, a natural bank beside the channel ; an island of sand in a braided channel ; the black mud of a flood plain ; the branches and marshes of a delta ; the slip-off slope inside a bend
W Great deltas are often crowded farmland. The Nile delta is in the north of Egypt; the Niger delta in southern Nigeria; the Ganges and Brahmaputra delta in Bangladesh; the Mississippi delta on the Gulf of Mexico; the Mekong delta in southern Vietnam. | Place each delta.
Nile @ 31 31
Niger @ 6 5
Ganges @ 90 22.5
Mississippi @ -89.5 29.5
Mekong @ 106 10
G A class measures the River Mungo with a tape, a rope with knots and an orange that floats. | Work out and set the value.
Orange floats 30 m in 60 seconds. Speed => 0.5 m/s | 0 5 0.1
Channel 40 m wide, 2 m deep on average. Cross-section => 80 m² | 0 500 10
Cross-section 80 m², speed 0.5 m/s. Discharge => 40 m³/s | 0 200 5
Fall of 120 m over 60 km. Average slope => 2 m per km | 0 20 0.5
Meander bank wears back 3 m a year. House at 45 m: years left => 15 | 0 50 1
Delta grows by 40 m a year. Growth in 25 years => 1000 m | 0 2000 50
@ g04 Sea and desert
= gy4-coasts Waves at work
i Waves erode by hydraulic action, abrasion, attrition and solution. Their strength depends on the wind and on the fetch, the distance of open sea over which the wind blows.
i Erosion: cliffs, wave-cut platforms, caves, arches, stacks, stumps. Deposition: beaches, spits, bars, tombolos.
i Longshore drift: swash carries sand up the beach at an angle, backwash brings it straight down, so the sand moves along the coast.
O A headland of hard rock pushes out into the sea. | Put the stages of its destruction in order.
waves attack the weak lines of the headland > a small crack opens at the foot of the cliff > the crack grows into a cave > the cave breaks through and becomes an arch > the roof of the arch falls down > a lone tower of rock, the stack, stands in the sea > the stack is worn down to a stump > only the wave-cut platform remains at low tide
T The sea takes in one place and gives in another. | Put each landform in the right group.
Erosion :: a cliff undercut by a notch ; an arch in the rock ; a stack standing alone ; a wave-cut platform ; a cave at the foot of a headland
Deposition :: the black sand beach of Limbe ; a spit that grows from the coast like a finger ; a bar that closes a lagoon ; a tombolo joining an island to the land ; mud among mangrove roots
S At Kribi, the beach is getting narrower. The council has asked for ideas. | In each sentence, touch the solution that PROTECTS the coast.
[Young mangrove trees are planted in the mud], {while a lorry loads sand nearby}.
{A hotel is built at the water's edge}; [low walls called groynes keep the sand in place].
{Tourists walk on the dunes}, but [a fence protects the grass that fixes them].
[New houses must stand 100 m from the shore], {says the mayor before leaving}.
{Sand is sold for building} until [the law stops the digging of sand on the beach].
[Large blocks of rock break the force of the waves], {even if they hide the view}.
V The coast has its own words. | Complete each sentence.
The water that runs up the beach after a wave breaks is the [swash].
The water that returns to the sea is the [backwash].
The movement of sand along the coast is longshore [drift].
The distance of open water over which the wind has blown is the [fetch].
Shallow water separated from the sea by a bar of sand is a [lagoon].
Land that sticks out into the sea is a [headland].
A curve of the coast between two capes is a [bay].
+ current ~ A current is moving water, not moving sand. ; delta ; harmattan ; summit
= gy4-desert-landforms Wind and water in deserts
i Wind erodes by deflation (it blows away loose grains) and abrasion (it throws sand against the rock, mostly near the ground).
i Rare but violent rain also shapes deserts: wadis, canyons, alluvial fans, salt lakes (playas).
i Dunes: a barchan is a crescent whose horns point downwind; a seif dune is a long ridge parallel to the main winds.
T Many people think that the wind does everything in the desert. | Put each landform with the agent that mainly makes it.
Wind that erodes :: a mushroom rock, thin at the base ; a hollow dug by deflation ; yardangs, ridges like upturned boats ; polished stones with sharp edges
Wind that deposits :: a barchan with two horns ; long seif dunes ; a thick cover of fine loess far from the desert
Running water :: a wadi with steep sides ; an alluvial fan at the foot of the mountain ; a playa covered with salt ; a deep canyon
R Shapes tell the story of their making. | Match each landform with its description.
barchan => a crescent of sand with two horns pointing downwind
seif dune => a long ridge of sand that follows the main winds
wadi => a valley that is dry nearly all the time
playa => a flat plain where a shallow lake dries and leaves salt
mesa => a wide, flat-topped hill protected by hard rock
inselberg => a lone, rounded hill of hard rock on a plain
alluvial fan => stones and sand spread out where a torrent leaves the hills
X The Namib, on the Atlantic coast of southern Africa, is one of the driest places on earth. | Complete the text with the labels.
The cold Benguela [current] cools the air. The air becomes [foggy] but gives almost no rain.
The wind picks up [sand] from the coast and builds dunes, some of them more than 300 m high. On the gentle side, the grains climb; on the steep side, they [slide] down.
Between the dunes lie white clay pans, where a [river] sometimes arrives after a storm in the hills, then disappears.
At dawn, a small beetle stands on its head: drops of fog run down its [back] into its mouth.
+ monsoon ; snow ; ice ~ No glacier exists in the Namib. ; melt ~ Sand does not melt under the sun.
G Dunes move, wells dry up, tracks disappear. | Work out and set the value.
Barchan moving 15 m a year. Village at 600 m. Years before it arrives => 40 years | 0 100 1
Dune 30 m high, base 90 m long on the gentle side. Slope 1 in... => 3 | 0 20 1
Desert moves south 5 km a year, for 12 years => 60 km | 0 100 5
Lake of 40 km² shrinks to 10 km². Surface lost => 75 % | 0 100 5
Day 45 °C, night 8 °C. Daily range => 37 °C | 0 60 1
Rainfall 40 mm, possible evaporation 2,000 mm. How many times more? => 50 | 0 100 5
# Soils and vegetation
@ g05 Soils and the great biomes
= gy4-soils Soil: a living skin
i Soil is made of minerals (sand, silt, clay), organic matter (humus), water, air and living things. It forms very slowly.
i A soil profile shows layers called horizons, from the leaf litter at the top to the parent rock at the bottom.
i Five factors make a soil: parent rock, climate, living things, relief and time. Farmers protect it with terraces, contour ploughing, cover crops, manure and trees.
L A road is being cut through a hill near Mbengwi: the side of the cutting shows the layers of the soil. | Label the soil profile.
sol-profil
+ mantle ; canopy ; groundwater spring
T Rub some wet soil between your fingers. | Put each fact with the right soil.
Sandy soil :: it feels rough and the grains do not stick ; water runs through it quickly ; easy to dig but it dries fast ; good for groundnuts and carrots
Clay soil :: it can be rolled into a sausage ; water stays on top after rain ; it cracks in the dry season ; potters use it
Loam :: a balanced mixture of sand, silt and clay ; it holds water but still lets air in ; the farmer's favourite for most crops
S Farmers on the slopes of Mbouda share their methods. | In each sentence, touch what PROTECTS the soil.
{He burns the straw every year}, but [his ridges follow the contours].
[Beans cover the ground between the maize], {even though weeding takes longer}.
{Her cows walk on the wet field}; [rows of trees break the wind].
{He grows only maize}, while [his sister changes crops every season].
[Stone walls hold the terraces], {but the path crosses them straight down}.
{Chemical fertiliser gave a big harvest}, yet [the manure from the goats feeds the earthworms].
G Handle some figures about soil. | Work out and set the value.
Soil: 45 % minerals, 25 % water, 25 % air. Organic matter, about => 5 % | 0 100 5
1 cm of soil forms in 300 years. Time for 20 cm => 6000 years | 0 10000 100
Bare slope loses 50 t per hectare, covered slope 2 t. Saved on 5 ha => 240 t | 0 500 10
Sample of 200 g, 180 g once dry. Water in the sample => 10 % | 0 100 5
Harvest falls from 20 to 14 bags on tired soil. Loss => 30 % | 0 100 5
Topsoil 30 cm deep loses 5 mm a year. Gone in => 60 years | 0 100 5
= gy4-biomes The world's great biomes
i A biome is a large natural region with its own climate, plants, animals and soils.
i From the Equator to the poles: tropical rainforest, savanna, hot desert, Mediterranean woodland, temperate deciduous forest or grassland, coniferous forest (taiga), tundra.
i Climate decides the vegetation: heat and rain together allow forest; too little rain gives grassland or desert; too little heat gives tundra.
W Learn where the big biomes lie. The taiga covers Siberia; temperate grassland covers the prairies in the middle of North America; the rainforest covers the Amazon; hot desert covers Arabia; the savanna covers much of East Africa. | Place each biome.
taiga @ 100 62
prairie @ -101 45
rainforest @ -62 -4
hot desert @ 47 23
savanna @ 35 -3
T Plants cannot run away: they adapt. | Put each adaptation in its biome.
Taiga :: cone-shaped trees from which the snow slides ; needles instead of wide leaves ; the soil is frozen for months
Tundra :: tiny plants that grow close to the ground ; mosses and lichens ; hardly any tree at all
Savanna :: thick bark that resists fire ; baobabs that store water ; tall grass that turns yellow
Temperate deciduous forest :: oaks that drop their leaves in autumn ; four clear seasons ; flowers that bloom before the leaves shut out the light
O Fly north from Kisangani to the Arctic Ocean, more or less along 25° East. | Put the biomes in order, from the Equator to the Arctic.
the rainforest of the Congo Basin > the savanna of South Sudan > the Sahara Desert > the Mediterranean bushes of the Greek islands > the deciduous forests of central Europe > the coniferous forests of Finland > the tundra of northern Norway > the ice of the Arctic Ocean
R Climate writes, vegetation reads. | Match each climate with the vegetation it allows.
hot and rainy all through the year => evergreen forest in several layers
hot, with one wet and one dry season => tall grass with scattered trees
hot, with almost no rain => a few thorny bushes and cacti
dry summer and mild wet winter => olive trees, cork oaks and maquis
long, very cold winter and short, cool summer => endless forests of pine and spruce
no month warmer than 10 °C => mosses and dwarf shrubs
cold winter, warm summer, moderate rain far inland => prairie grass without trees
# People and places
@ g06 Population structure and migration
= gy4-structure Reading a population pyramid
i A population pyramid shows the number of males and females in each age group. Males are on the left, females on the right, children at the bottom.
i Wide base and pointed top: high birth rate, short lives (many African countries). Narrow base and wide top: few births, long lives (Japan, Italy).
i Dependency ratio = (people under 15 + people of 65 and over) ÷ people aged 15 to 64 × 100.
T Two pyramids are pinned to the wall: country A looks like a triangle, country B like a barrel with a heavy top. | Put each fact with the right country.
Country A (triangle) :: more than 40 per cent of the people are under 15 ; the government needs new primary schools every year ; women have five children on average ; vaccines for babies cost a lot
Country B (barrel) :: one person out of four is over 65 ; nursing homes are full and schools are closing ; workers pay high taxes for pensions ; more people die than are born
Both countries :: women live longer than men on average ; workers have to support the young and the old
G The dependency ratio shows how many people depend on 100 people of working age. | Work out and set the value.
45 young, 5 old, 50 of working age. Dependency ratio => 100 | 0 150 5
20 young, 20 old, 60 of working age. Dependency ratio, about => 67 | 0 150 1 | 1
1,000 people, 420 under 15 and 30 aged 65 and over. Working age => 550 | 0 1000 10
96 men and 100 women. Sex ratio: men for 100 women => 96 | 80 120 1
Village: 90 births, 30 deaths. Natural increase => 60 | 0 100 5
Country of 10 million, 300,000 births a year. Birth rate => 30 per 1,000 | 0 60 1
B A census in a village near Fundong counted people by age, from the youngest group to the oldest. 0 to 9 years: 360. 10 to 19: 60 fewer. 20 to 29: 180, because many young adults have left. 30 to 39: 20 fewer than the group before. 40 to 49: 140. 50 to 59: 100. 60 and over: the same as 50 to 59. | Set the number of people in each age group.
0-9 = 360
10-19 = 300
20-29 = 180
30-39 = 160
40-49 = 140
50-59 = 100
60 and over = 100
S A pyramid keeps the scars of history. | In each sentence, touch the CAUSE.
{There are few men aged 20 to 40}, because [they have gone to work in the mines].
[A war killed many soldiers], {so the left side of the pyramid has a notch}.
{The base becomes narrower}: [couples now choose to have two children].
[Thousands of young workers have arrived from abroad], {so the middle of the pyramid is swollen}.
{The top is getting wider}, since [medicine keeps old people alive for longer].
[A famine reduced the number of births for two years], {and a thin line can be seen in the pyramid}.
= gy4-migration People on the move
i Migration is a change of place of residence. Emigrants leave a place, immigrants enter it. Internal migration stays inside a country; international migration crosses a border.
i Push factors drive people away (unemployment, war, drought). Pull factors attract them (jobs, schools, safety).
i Net migration = immigrants - emigrants. A refugee flees danger in the home country and crosses a border; an internally displaced person flees but stays in the country.
T A radio programme invites five families to explain why they moved. | Put each reason in the right group.
Push factors :: the well has been dry for two years ; armed men attacked the village ; there is no work after the harvest ; the family land is too small
Pull factors :: a new factory is hiring in Limbe ; the university has opened a medical school ; my brother says his town is peaceful ; wages are three times higher there
V Precise words avoid false debates. | Complete each sentence.
A person who leaves her country to live elsewhere is an [emigrant] from it.
For the country where she arrives, she is an [immigrant].
A person who flees war and crosses a border is a [refugee].
A person who flees but stays inside the country is internally [displaced].
Moving from the village to the town is [rural-urban] migration.
Leaving for a few months, for the harvest, is [seasonal] migration.
When skilled doctors and engineers leave a country, we speak of brain [drain].
+ tourist ~ A tourist goes home after a short stay. ; permanent ~ Permanent migrants do not plan to return. ; census ; harbour
G Count the arrivals and the departures. | Work out and set the value.
12,000 arrive, 9,000 leave. Net migration => 3000 | -10000 10000 500
4,000 arrive, 7,000 leave. Net migration => -3000 | -10000 10000 500
Natural increase 25,000, net migration -5,000. Total change => 20000 | -40000 40000 1000
Migrant sends 40,000 F home each month. In a year, in thousands => 480 | 0 1000 10
304 million migrants in a world of 8.2 billion (2024). Share, about => 4 % | 0 100 1
R Migration changes the place people leave and the place they reach. | Match each fact with its effect.
Young adults leave the village. => Old people have to do the heavy farm work.
Money arrives from abroad every month. => A family builds a house and pays the school fees.
Ten thousand newcomers settle on the hill. => The water pipes are too small for the town.
Nurses are hired by foreign hospitals. => Clinics at home lack trained staff.
Workers arrive from many countries. => New foods, languages and music appear in the streets.
A migrant comes home with a new skill. => A modern workshop opens and trains young people.
@ g07 Villages and towns
= gy4-rural-settlement Site, situation and pattern
i Site: the exact land on which a settlement stands (hilltop, river bank, dry point). Situation: its position in relation to other places, roads and resources.
i Old settlers looked for water, dry land, fertile soil, wood, defence and shelter from the wind.
i Patterns: nucleated (round a well, for defence, on common land), dispersed (large farms, rough land), linear (along a road, river, coast or ridge).
T Two different questions: "What is it built on?" and "What is it close to?" | Put each statement in the right group.
Site :: the village stands on a small hill above the swamp ; the houses are built on a terrace of the river ; the ground is flat, dry and solid ; a spring comes out at the foot of the rock
Situation :: the town lies half-way between Kumba and Mamfe ; it is 10 km from the Nigerian border ; it is the crossing point of two main roads ; the coast can be reached in two hours
R Why did the founders choose that exact place? | Match each site with its main advantage.
a steep hill in the Mandara Mountains => enemies can be seen from far away
a dry point in the middle of a marsh => houses are safe from floods
a spring at the foot of a slope => there is clean water near the houses
a place where the river is shallow => people can cross without a boat
a deep, calm bay => ships are safe from the waves
the south slope of a hill, in Europe => more sun warms the houses in winter
S Look at the shape of each settlement. | In each sentence, touch the reason for its PATTERN.
{The houses stand close together}, because [there was only one well].
{The farms are far from each other}, for [each family bought a large piece of land].
[The road from Loum to Kumba attracts traders], {so the village is long and narrow}.
{The village is round and compact}: [it had to be defended against slave raiders].
[The river gives both fish and transport], {and the huts form a line along the bank}.
{Few houses are grouped}, since [the land is rough and poor].
X Ndop lies in a wide plain at the foot of green hills. | Complete the text with the labels.
The first families did not settle in the lowest part of the plain, because it is [flooded] in the rainy season. They chose the slightly higher land at its edge.
There they had water from the [streams] that come down the hills, [clay] for pots and bricks, and grass for the [cattle].
Later, the road from Bamenda to Kumbo gave the place a better [situation]: a market appeared, then shops, a hospital and schools.
Rice, grown in the wet land that was once [avoided], is now sold in many towns.
+ glaciers ; site ~ The site did not change; it is the position on the road network that improved. ; coal ; fertile ~ Fertile land would not keep settlers away.
= gy4-towns What towns do and how they are arranged
i Functions of towns: administrative, commercial, industrial, port, religious, educational, tourist, mining. Large towns have several.
i The central business district (CBD) has the highest land prices, tall buildings, shops and offices, and few residents.
i In Burgess's concentric model, a town grows outwards in rings: CBD, zone of transition, workers' homes, better housing, commuter zone.
R Every town has a main reason to exist. | Match each town with the function that made it famous.
Yaounde => the seat of government and the ministries
Kribi => a deep-water port and beaches
Edea => a factory that turns alumina into aluminium
Mecca => a holy city visited by pilgrims
Oxford => a university founded in the Middle Ages
Johannesburg => a town born from a gold rush in 1886
Venice => canals and palaces that attract millions of visitors
O Burgess drew his model after studying Chicago in the 1920s. | Put the zones in order, from the centre to the edge of the city.
the tallest towers, in the middle of the central business district > the smaller shops at the edge of the central business district > the zone of transition, where factories and poor lodgings mix > the zone of small workers' houses > the zone of better houses with gardens > the commuter zone, reached by train > the farmland beyond the city
B Price of one square metre of land in an imaginary town, in thousands of francs. In the CBD: 200. Beside the CBD, near the bus station: 160. In the industrial area: 60. In the rich suburb: twice the price of the industrial area. In the workers' estate: 50. In the unplanned quarter: 30. On the edge, among the fields: 10. | Set the price of the land.
CBD = 200
Bus station = 160
Industry = 60
Rich suburb = 120
Estate = 50
Unplanned = 30
Edge = 10
S The mayors of ten cities discuss urban growth. | In each sentence, touch the PROBLEM.
{The new bridge is open}, but [lorries still block the centre for hours].
[Rubbish fills the drains of the lower quarters], {while the main street is clean}.
{The factory gives work}; [its smoke makes the children cough].
{Trees shade the avenue}, but [thousands of families have no toilet].
[Rents rise faster than wages], {though many flats are being built}.
{The suburb is quiet}, yet [its clerks spend three hours a day on the road].
`, { classe: { curriculum: "CM-EN", level: "FORM_4" } });
