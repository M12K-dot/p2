import { fiches } from "../cep/fiches";

export const GEOGRAPHY_L6 = fiches("GEOGRAPHY", String.raw`
# Techniques in geography
@ g01 Map analysis and first statistics
= gy6-map-analysis Analysing relief and drainage on a map
i Strahler ordering: a stream without tributary is order 1; two streams of the same order make the next order; when orders differ, the higher one continues unchanged.
i Bifurcation ratio = number of streams of one order ÷ number of streams of the next order. Drainage density = total stream length ÷ basin area.
i A high drainage density suggests impermeable rock, steep slopes, heavy rain or little vegetation. Good description gives heights, slopes, landforms and grid references before any explanation.
O The 2017 paper asked candidates to rank the streams of a tributary of the Dibombe with Strahler's method. | Put the steps in order.
trace the watershed of the basin along the highest points > draw every stream inside the watershed > give order 1 to all the streams without a tributary > give order 2 where two streams of order 1 meet > give order 3 where two streams of order 2 meet > count the streams of each order > write the numbers in a frequency table > divide the number of each order by the number of the next order > explain what the bifurcation ratio suggests about floods
G Work on two small basins near Kumba. | Work out and set the value.
24 streams of order 1, 6 of order 2. Bifurcation ratio => 4 | 0 10 0.5
Ratios 4.5 and 3.5. Mean bifurcation ratio => 4 | 0 10 0.5
An order 2 stream meets an order 3 stream. Order downstream => 3 | 1 6 1
Two order 3 streams meet. Order downstream => 4 | 1 6 1
45 km of streams in a basin of 18 km². Drainage density => 2.5 km per km² | 0 10 0.5
Basin of 24 squares; 9 contain a building. Settled squares => 37.5 % | 0 100 0.5
R The pattern of streams betrays the rocks below. | Match each drainage pattern with the structure that explains it.
dendritic => rocks of equal resistance and a gentle regional slope
radial => a dome or a volcanic cone drained from the summit
centripetal => a closed basin or a crater towards which all streams run
trellis => parallel bands of hard and soft rock
rectangular => a network of joints and faults that cross at right angles
deranged => land recently left by an ice sheet, full of lakes and marshes
parallel => a long, steep, uniform slope
S Examiners complain that candidates explain before they describe. | In each sentence, touch the EXPLANATION.
{Heights go from 100 m in the south to 900 m in the north}, [the edge of an old volcanic plateau].
{Slopes exceed 1 in 5 along the scarp}, because [a layer of hard basalt protects the top].
[Permeable lava lets the rain sink in], {so only two streams cross square 4872}.
{The river meanders between 0451 and 0855}, since [its gradient there is almost nil].
{Marshes cover the south-west}: [clay beneath the alluvium prevents infiltration].
[Two resistant bands cross the valley], {where rapids are marked at 126663 and 131670}.
= gy6-statistics Summarising and drawing data
i Mean = sum ÷ number of values. Median = middle value once the data are ranked. Mode = most frequent value. An extreme value distorts the mean, not the median.
i Dispersion: range, interquartile range (Q3 - Q1), standard deviation. The larger the standard deviation, the more the values are spread round the mean.
i Choice of graph: line for continuous change over time, bars for separate categories, pie chart for shares of a total, scatter graph for the link between two variables, choropleth map for densities.
G Rainfall of seven wet days at Mamfe, in mm: 8, 10, 10, 14, 20, 28, 50. | Work out and set the value.
Mean of the seven values => 20 mm | 0 100 1
Median of the seven values => 14 mm | 0 100 1
Mode of the seven values => 10 mm | 0 100 1
Range of the seven values => 42 mm | 0 100 1
Lower quartile (2nd value) 10, upper quartile (6th value) 28. Interquartile range => 18 mm | 0 100 1
Without the day of 50 mm: mean of the other six => 15 mm | 0 100 1
Another set of data has a variance of 144. Standard deviation => 12 mm | 0 50 1
R Marks are lost each year for a graph that does not suit the data. | Match each set of data with the best way to show it.
temperature of each month for one station => line graph
rainfall of each month for the same station => vertical bars
share of each sector in the working population => pie chart
altitude and temperature of thirty stations => scatter graph
population density of each division of the country => choropleth map with a scale of shades
exact number of cattle, one mark for 500 animals => dot map
traffic on each road, by number of lorries => flow line map
wind directions recorded in a year => wind rose
B Forty farms around Nkambe are grouped by size to draw a histogram. Less than 1 hectare: 14 farms. From 1 to 2: 10. From 2 to 3: half as many as the group before. From 3 to 4: 4. From 4 to 5: 1 fewer than the group before. From 5 to 6: the farms that remain. | Set the number of farms in each class.
Below 1 ha = 14
1 to 2 ha = 10
2 to 3 ha = 5
3 to 4 ha = 4
4 to 5 ha = 3
5 to 6 ha = 4
X A teacher in Buea corrects a fieldwork report. | Complete the text with the labels.
"You asked only your neighbours. For fair results, you need a [sample] in which each household has the same chance of being chosen: that is [random] sampling. If the town has rich and poor quarters, share the interviews between them: this is [stratified] sampling.
Your mean income is very high because of one trader. Give the [median] as well, for it resists extreme values.
The two villages have the same mean, but in the first the farms are alike and in the second they are very different. Only the standard [deviation] shows this.
Finally, a map of densities needs classes that do not [overlap]: 10 to 20 and 20 to 30 are wrong, since 20 is in both."
+ mode ~ The mode is the most frequent value; for incomes that are all different it says nothing. ; systematic ~ Systematic sampling takes one house out of ten, for example. ; census ~ A census asks everybody. ; multiply
# Geomorphology and hydrology
@ g02 Plates and slopes
= gy6-plates Plate tectonics
i Constructive (divergent) margins: ocean ridges, rift valleys, basalt. Destructive (convergent) margins: trenches, island arcs, fold mountains, andesite, strong earthquakes. Conservative margins: transform faults, no volcanoes.
i Causes: heat from inside the earth, convection in the mantle, slab pull where a cold plate sinks, ridge push.
i Hot spots (Hawaii) make volcanoes far from plate margins. The Cameroon Volcanic Line is also inside a plate; its origin is still debated.
T A world map in the 2025 paper asked for a divergent zone, a subduction margin and a collision margin. | Put each fact with the right margin.
Constructive (divergent) :: the Mid-Atlantic Ridge ; fluid basalt pours from fissures ; the sea floor gets older on both sides as you move away ; Iceland grows wider
Destructive (subduction) :: the Peru-Chile Trench ; andesite volcanoes in a line ; earthquakes that get deeper under the continent
Collision :: the Himalayas ; two continents of light rock meet ; almost no volcano, but very thick crust
Conservative :: the San Andreas Fault ; crust is neither made nor destroyed
L Off the coast of Peru, an ocean floor 7 km thick meets a continent and dives beneath it. | Label the section through a subduction zone.
subduction
+ mid-ocean ridge ; hot spot ; transform fault
G The sea floor is a tape recorder that can be measured. | Work out and set the value.
Rock 400 km from the ridge, 20 million years old. Speed => 2 cm a year | 0 20 0.5
Plate moves 5 cm a year. Distance in 10 million years => 500 km | 0 2000 20
Volcano 3 million years old, 270 km from the hot spot. Plate speed => 9 cm a year | 0 20 0.5
Magnitude 7 compared with 5: amplitude on the seismograph multiplied by => 100 | 0 200 5
Opening 4 cm a year in all. Ocean 5,200 km wide. Age, in million years => 130 | 0 400 5
S Wegener was laughed at in 1912; the evidence came later. | In each sentence, touch the EVIDENCE.
{Africa and South America were joined}, for [fossils of the same land reptile are found in both].
[Magnetic stripes match on both sides of the ocean ridge], {which proves that the sea floor spreads}.
{India travelled north}: [marks of old ice sheets are found on hot Indian plains].
[Earthquakes lie along narrow belts], {so the crust is divided into plates}.
{Old crust is swallowed by the mantle}, since [the deep sea floor is never older than 200 million years].
{Plates still move today}: [satellites see stations move by centimetres every year].
= gy6-slopes Weathering, slopes and mass movement
i Chemical weathering is fastest in hot, wet climates, where the weathered layer (regolith) can be tens of metres deep. Frost action dominates in cold, moist climates.
i A slope fails when shear stress (weight, water, undercutting) becomes greater than shear strength (friction, cohesion, roots). Factor of safety = strength ÷ stress; below 1, the slope moves.
i Slope theories: Davis (slope decline), Penck (slope replacement), King (parallel retreat, which leaves pediments and inselbergs).
T Three scholars, three ideas of how a hillside grows old. | Put each statement with the right author.
W. M. Davis: slope decline :: the slope becomes gentler and gentler with time ; the final stage is a peneplain ; youth, maturity and old age ; the idea came from humid temperate lands
W. Penck: slope replacement :: a gentle foot of debris slowly covers the steep part ; the balance between uplift and erosion shapes the slope
L. C. King: parallel retreat :: the scarp keeps its angle while it moves back ; a pediment grows in front of the scarp ; inselbergs are the last remains ; the idea came from semi-arid southern Africa
G The stability of a slope can be put into numbers. | Work out and set the value.
Strength 120, stress 80. Factor of safety => 1.5 | 0 4 0.1
Strength falls from 120 to 72 after rain, stress 80. Factor of safety => 0.9 | 0 4 0.1
Weathered layer 40 m deep, formed in 2 million years. Rate per 1,000 years => 20 mm | 0 100 5
Soil creep 5 mm a year. A fence post moves in 60 years => 30 cm | 0 100 5
Slope rises 50 m over 100 m of flat distance. Gradient => 50 % | 0 200 5
V Weathering has a chemistry and a physics. | Complete each sentence.
Water reacts with feldspar and turns it into clay: this is [hydrolysis].
Oxygen reacts with iron and the rock turns rusty red: this is [oxidation].
Weak carbonic acid dissolves limestone: this is [carbonation].
Curved sheets peel off a bare granite dome: this is [exfoliation].
Water that freezes in cracks grows by about 9 per cent and causes frost [shattering].
Organic acids from roots and humus remove metals from the rock: this is [chelation].
The loose layer of weathered material above the solid rock is the [regolith].
+ saltation ~ Saltation is the jumping of grains carried by wind or water. ; subduction ; attrition ~ Attrition happens while fragments are being carried. ; eutrophication
S On 27 June 2001, floods and landslides killed people in Limbe. Engineers studied the slopes. | In each sentence, touch what increased the STRESS or reduced the STRENGTH of the slope.
{Roots hold the soil}, but [forest had been cleared for farms].
[More than 100 mm of rain had soaked the volcanic soil], {after a very wet month}.
{The road was needed}; [its cutting had removed the foot of the slope].
[New houses added their weight at the top], {with a fine view of the sea}.
{A drain had been planned}, yet [water from the roofs ran straight into the ground].
{The clay looked solid when dry}, although [it lost its cohesion once wet].
@ g03 Rivers as systems
= gy6-basin The drainage basin and the hydrograph
i Water balance: precipitation = discharge + evapotranspiration ± change in storage. The basin is an open system with inputs, stores, transfers and outputs.
i Paths to the river, from fastest to slowest: overland flow, throughflow in the soil, groundwater flow (baseflow).
i Lag time is the delay between peak rainfall and peak discharge. A short lag and a high peak make a "flashy" river: steep, impermeable, bare, urban or already wet basins.
B A storm bursts over a small stream near Dschang at noon. Discharge in cubic metres per second. Noon: 4, the baseflow. 1 p.m.: twice as much. 2 p.m.: 24. 3 p.m., the peak: 40. 4 p.m.: 8 less than the peak. 5 p.m.: 20. 6 p.m.: half of the figure at 2 p.m. | Set the bars of the hydrograph.
Noon = 4
1 p.m. = 8
2 p.m. = 24
3 p.m. = 40
4 p.m. = 32
5 p.m. = 20
6 p.m. = 12
T Two neighbouring basins receive the same storm. One river jumps, the other hardly moves. | Put each characteristic with the right hydrograph.
Short lag, high peak :: a round basin with steep slopes ; tarred roads and tin roofs ; granite covered with thin soil ; soil already full of water ; many small streams close together
Long lag, low peak :: a long, narrow, gentle basin ; thick forest that intercepts the rain ; permeable volcanic ash ; a big natural lake in the middle ; light rain spread over two days
G Accounts of a drainage basin. | Work out and set the value.
Rain 1,600 mm, discharge 500 mm, storage unchanged. Evapotranspiration => 1100 mm | 0 2000 20
Peak rainfall at 13:00, peak discharge at 18:30. Lag time => 5.5 h | 0 24 0.5
Runoff coefficient: 500 mm of discharge for 2,000 mm of rain => 25 % | 0 100 5
Channel 20 m wide, 1.5 m deep, speed 0.8 m/s. Discharge => 24 m³/s | 0 100 1
Discharge 24 m³/s, of which 9 baseflow. Stormflow => 15 m³/s | 0 100 1
Storm total 50 mm over 10 km². Volume, in thousands of m³ => 500 | 0 1000 10
X In June 2024, an examiner asked how human activities change the basin cycle. | Complete the text with the labels.
When forest is cleared, leaves no longer catch the drops: [interception] falls. Bare soil is beaten by the rain and forms a crust, so [infiltration] falls as well, and more water runs over the [surface].
When a dam is built, the reservoir evens out the seasons, but its wide sheet of water increases [evaporation].
When a town pumps too much from the ground, the [water] table goes down and springs dry up.
When crops are irrigated, water is taken from the river and returned to the air by [transpiration] through the leaves. Downstream, the [discharge] is smaller.
+ precipitation ~ These activities change what happens to the rain, not the rain itself. ; subduction ; condensation ~ Condensation takes place in the air. ; weathering
= gy6-channels Channel processes and long profile
i Erosion, transport and deposition depend on velocity and on the size of the load. Hjulstrom's curve: fine sand is picked up first; clay sticks together and needs a faster current, like gravel.
i Competence is the largest particle a river can carry; capacity is the total load it can carry.
i A graded river has a smooth concave long profile. If the base level falls or the land rises, the river cuts down again: rejuvenation (knickpoints, river terraces, incised meanders).
T The base level of a river has changed. Read the signs in the valley. | Put each landform or fact in the right group.
Signs of rejuvenation :: a knickpoint with rapids in the lower course ; paired terraces above the present flood plain ; meanders sunk deep into the rock ; a valley inside a wider valley
Signs of a flooded or filled valley :: a drowned estuary, or ria ; thick alluvium over an old deep channel ; a wide mouth where tides enter
Normal features of a graded river :: a smooth concave long profile ; meanders that wander over a flood plain ; load that becomes finer downstream
O The sea level falls by thirty metres. The river reacts slowly, from its mouth to its source. | Put the stages in order.
a graded river reaches the sea with a smooth profile > the sea level falls > the river has to flow down a new steep section at the coast > fast water cuts into the steep section > the knickpoint at the head of the steep section moves upstream > the old flood plain is left high and dry as a terrace > the river builds a new flood plain at a lower level > the long profile is smooth again, down to the new sea level
R Learn the exact terms before you draw the diagram. | Match each term with its meaning.
competence => the size of the largest stone the river can move
capacity => the total amount of load the river can carry
wetted perimeter => the length of bed and banks touched by the water
hydraulic radius => cross-section area divided by wetted perimeter
thalweg => the line of deepest, fastest flow along the channel
riffle => a shallow stretch with coarse stones, between two pools
base level => the lowest level to which a river can erode
G Is a channel efficient? Compare the area with the friction. | Work out and set the value.
Width 10 m, depth 2 m. Wetted perimeter of a rectangular channel => 14 m | 0 50 1
Cross-section 28 m², wetted perimeter 14 m. Hydraulic radius => 2 m | 0 10 0.1
Channel A: 1.8 m, channel B: 0.6 m of hydraulic radius. Ratio => 3 | 0 10 0.5
Straight distance 8 km, river length 14 km. Sinuosity => 1.75 | 1 3 0.05
From 900 m at the source to 0 m, over 180 km. Average fall => 5 m per km | 0 50 0.5
Suspended load 0.2 kg per m³, discharge 400 m³/s. Load each second => 80 kg | 0 200 5
@ g04 Coasts, deserts and ice
= gy6-coast-system The coast as a system
i Constructive waves: low, long, strong swash, they build beaches. Destructive waves: high, steep, strong backwash, they remove sand.
i Coasts of submergence: rias, fjords, estuaries. Coasts of emergence: raised beaches, relict cliffs, coastal plains.
i Coral needs warm (above about 18 °C, best 23 to 29 °C), clear, shallow, salty water. Darwin explained atolls by the sinking of volcanic islands.
T Two sorts of waves, two sorts of coasts. | Put each fact in the right group.
Constructive waves :: 6 to 8 waves a minute ; swash stronger than backwash ; a wide beach with a ridge of sand
Destructive waves :: 13 to 15 waves a minute ; they fall steeply and drag material down ; common during storms
Coast of submergence :: a drowned river valley ; a fjord with steep walls ; islands that were once hilltops
Coast of emergence :: a cliff that the sea no longer reaches ; a beach with shells 10 m above the tide
O Charles Darwin imagined the life of an atoll during his voyage on the Beagle. | Put the stages in order.
a volcano rises above a warm ocean > the volcano becomes extinct > coral grows in shallow water round the island > a fringing reef is attached to the shore > the volcanic island slowly sinks > coral keeps growing upwards at the edge > a wide lagoon separates the barrier reef from the island > the summit of the volcano disappears under the sea > a ring of coral, the atoll, surrounds an empty lagoon
G Follow the sand and the waves. | Work out and set the value.
Input 80, output 110, in thousands of m³ of sand a year. Sediment budget => -30 | -100 100 5
Waves break at 10 s intervals. Waves in one minute => 6 | 0 30 1
Wavelength 40 m, height 2 m. Steepness ratio 1 to... => 20 | 0 100 1
Wave base is half the wavelength. For 40 m => 20 m | 0 100 1
Beach narrowed from 60 m to 36 m in 12 years. Mean loss a year => 2 m | 0 10 0.5
Raised beach at 30 m, land rising 3 mm a year. Age => 10000 years | 0 20000 200
S A stretch of coast near Limbe must be managed. Every method has a cost for someone. | In each sentence, touch the DRAWBACK.
{A sea wall protects the hotel}, but [the waves it throws back dig away the beach].
[The next village receives less sand], {since groynes hold it in front of the town}.
{Pumped sand makes a fine beach}; [the work has to be repeated every few years].
{Mangrove costs little}, though [it takes ten years to grow].
[Families lose their land], {when the coast is left to retreat naturally}.
{Rock armour breaks big waves}, yet [fishermen can no longer land their canoes].
= gy6-arid-glacial Deserts and glaciers
i Causes of deserts: subtropical high pressure, cold currents, distance from the sea, rain shadow. In deserts, rare floods do more work than wind.
i Desert piedmont, from mountain to basin: scarp, pediment, alluvial fan or bajada, playa.
i Glaciers erode by plucking and abrasion: corries, aretes, pyramidal peaks, U-shaped valleys, hanging valleys. They deposit moraines, drumlins, erratics; melt-water leaves eskers and outwash plains.
T Drumlins, moraines and corries: which force was at work? | Put each landform in the right group.
Glacial erosion :: a corrie with a small round lake ; an arete, sharp as a knife ; a U-shaped trough ; a hanging valley with a waterfall
Glacial deposition :: a terminal moraine ; a drumlin, like half an egg ; a boulder of foreign rock, or erratic
Wind in deserts :: a barchan ; a yardang ; a desert pavement left after deflation
Floods in deserts :: an alluvial fan ; a wadi ; a playa with salt crust
R Not every desert is dry for the same reason. | Match each desert with its main cause.
Atacama => a cold ocean current along the coast and a high mountain wall
Gobi => the great distance from any ocean
Sahara => dry air that sinks in the subtropical high-pressure belt
Patagonia => the rain shadow of the southern Andes
Antarctica => air too cold to hold much water vapour
Mojave => the rain shadow of the Sierra Nevada
O Snow falls in a hollow near a mountain top. Thousands of years pass. | Put the birth of a corrie lake in order.
snow gathers in a shaded hollow > the snow of many years is packed into ice > the ice grows thick enough to move > the moving ice plucks the back wall and scrapes the floor of the hollow > the climate becomes warmer > the ice melts > water fills the deep hollow behind its rock lip
V Fill in the notes of a trip from Kilimanjaro to the Sahara. | Complete each sentence.
The balance between snow gained and ice lost is the glacier [budget].
The zone where a glacier gains more snow than it loses is the zone of [accumulation].
The zone where it loses more ice than it gains is the zone of [ablation].
Unsorted clay and stones left by ice form [till].
A long winding ridge of sand left by a stream under the ice is an [esker].
Fine dust carried far by the wind builds fertile deposits of [loess].
A gentle rock slope at the foot of a desert mountain is a [pediment].
+ delta ; karst ~ Karst is limestone country shaped by solution. ; saturation ; lava
# Climate, soils and ecosystems
@ g05 The atmosphere at work
= gy6-heat Heat budget, lapse rates and stability
i The atmosphere is heated mainly from below: the ground absorbs short-wave radiation from the sun, then passes heat to the air by long-wave radiation, conduction and convection.
i Unsaturated rising air cools by about 10 °C per 1,000 m (dry adiabatic lapse rate); saturated air cools more slowly, about 6 °C per 1,000 m, because condensation gives off latent heat.
i If the surrounding air (environmental lapse rate) cools faster than a rising parcel, the parcel stays warmer and keeps rising: the air is unstable. A temperature inversion is very stable.
G Use 10 °C per 1,000 m for dry air and 6 °C per 1,000 m for saturated air. | Work out and set the value.
Dry air at 30 °C rises 1,000 m. Its temperature => 20 °C | -20 50 0.5
Saturated air at 20 °C rises 2,000 m. Its temperature => 8 °C | -20 50 0.5
Air at 28 °C rises; its dew point is reached at 18 °C. Cloud base => 1000 m | 0 3000 50
Air sinks from 2,000 m to sea level, dry, starting at 8 °C. At sea level => 28 °C | -20 50 0.5
Parcel at 1,000 m: 20 °C; air around it: 17 °C. The parcel is warmer by => 3 °C | -10 10 0.5
Air can hold 20 g of vapour, it holds 15 g. Relative humidity => 75 % | 0 100 5
B Follow 100 units of solar energy that reach the top of the atmosphere (rounded averages). Clouds, dust and air send back 26 units into space. The ground sends back 4. Clouds and gases absorb 20. The ground absorbs all the rest. The ground then gives up 24 units by evaporation (latent heat) and 6 by conduction and convection. | Set the units for each flow.
Air reflects = 26
Land reflects = 4
Air absorbs = 20
Land absorbs = 50
Evaporation = 24
Convection = 6
T Will it rain this afternoon in Kumba? Ask the lapse rates. | Put each sign in the right group.
Unstable air :: the parcel is warmer than the air around it ; towering cumulonimbus clouds ; very hot ground at 2 p.m. ; cold air passes over warm land
Stable air :: mist lies in the valley at dawn ; smoke spreads flat at a low height ; temperature rises with height ; air sinks under high pressure
O "Heavy rain here, bright sunshine there": the 2025 paper asked for an explanation based on lapse rates. | Put the birth of a storm in order.
the sun heats a patch of bare ground > the ground warms the air just above it > the warm air rises because it is lighter > the rising air cools at the dry rate > the rising air reaches its dew point > cloud forms and latent heat is released > the saturated air cools more slowly and rises even faster > the cloud grows to a great height > lightning flashes and heavy rain falls
= gy6-circulation General circulation and tropical weather
i Each hemisphere has three cells: Hadley, Ferrel, Polar. Low pressure at the Equator, high pressure near 30°, low pressure near 60°, high pressure at the poles.
i The Coriolis force turns moving air to the right in the northern hemisphere and to the left in the southern hemisphere.
i The Inter-Tropical Convergence Zone (ITCZ) follows the overhead sun with a delay. In West Africa it separates the harmattan from the monsoon. Jet streams are fast winds high in the troposphere.
O Follow a parcel of air through the Hadley cell north of the Equator. | Put the stages in order.
strong sun heats the air near the Equator > the hot moist air rises to about 15 km > heavy rain falls from the tall equatorial clouds > the air moves away towards the north at high level > the air cools and sinks near 30° N > the sinking air warms up and dries the Sahara > the air returns towards the Equator near the ground > the Coriolis force turns this return flow into the north-east trade wind
T Imagine the earth with its belts of pressure and wind. | Put each item in the latitude where it belongs.
Near the Equator :: rising air and heavy showers ; weak winds, once feared by sailors ; the lowest pressure of the tropics
Near 30° N and 30° S :: sinking dry air ; most of the hot deserts ; the subtropical highs, such as the Azores High
Between 40° and 60° :: westerly winds ; moving depressions with warm and cold fronts ; the polar front jet high above
X In 1997-1998 and again in 2015-2016, the Pacific upset the weather of half the world. | Complete the text with the labels.
In normal years, trade winds push warm surface water towards [Indonesia]. Off Peru, cold water rises from the deep, rich in food for [fish].
During El Nino, the trade winds [weaken]. Warm water flows back to the east. Rain falls on the [desert] coast of Peru, while Australia and Indonesia suffer from [drought] and forest fires.
In southern Africa, maize harvests are often [poor] in those years.
The opposite phase, with very strong trade winds and a colder eastern Pacific, is called [La Nina].
+ snow ; strengthen ~ With stronger trade winds, warm water would stay in the west. ; the monsoon ~ The monsoon is a seasonal wind, not a phase of the Pacific. ; excellent
S A weather bulletin for West Africa in August mentions causes and effects. | In each sentence, touch the CAUSE.
[The overhead sun has moved north], {so the ITCZ lies over the Sahel}.
{Cyclones do not form on the Equator}, because [the Coriolis force is nil there].
{Squall lines cross Nigeria from east to west}: [the African easterly jet pushes them].
[Cool water lies along the coast of Ghana in August], {and the little dry season sets in}.
{The harmattan reaches Douala in January}, as [the Azores High and the Sahara high are at their strongest].
[Warm sea water above 26 °C supplies vapour], {and a cyclone grows}.
@ g06 Climate classification and soils
= gy6-climate-types Classifying climates
i Koppen used temperature, rainfall and vegetation: A tropical, B dry, C temperate, D cold continental, E polar. The second letter speaks of rain, the third of heat.
i Af: rain all year. Am: monsoon. Aw: dry winter. BW: desert. BS: steppe. Cs: dry summer. Cf: rain all year. ET: tundra.
i Any classification simplifies. Altitude modifies climates: Bamenda has a tropical highland climate, cooler than its latitude suggests.
R Letters save space, but you must be able to read them. | Match each type with the station that illustrates it.
Af => Singapore: hot, no month under 60 mm
Am => Douala: a short dry season, but over 3,000 mm of rain a year
Aw => Garoua: hot, with a dry winter
BWh => Khartoum: hot desert
BSh => the edge of the Sahel: hot, with a poor, short rainy season
Csa => Algiers: mild, with a hot, dry summer
Cfb => London: mild, damp at all seasons
Dfb => Moscow: snowy winter, warm summer
B Bamenda stands at about 1,250 m. Average rainfall in millimetres, 1991-2021, rounded to 10: January, 10; March, 130; May, 300; July, 60 more than May; September, the peak, 380; October, the same as May; November, 90; December, the same as January. | Set the rainfall of each month.
January = 10
March = 130
May = 300
July = 360
September = 380
October = 300
November = 90
December = 10
G Tests and calculations used in classification. | Work out and set the value.
Coldest month limit for type A climates in Koppen's system => 18 °C | -10 40 1
Warmest month of a tundra climate stays under => 10 °C | -10 40 1
Dry month in type A climates: rainfall under => 60 mm | 0 200 5
Station: hottest month 27.5 °C, coolest 24 °C. Annual range => 3.5 °C | 0 50 0.5
Garoua: 1,000 mm, of which 780 from June to September. Share => 78 % | 0 100 1
Rain 500 mm, potential evapotranspiration 2,000 mm. Ratio => 0.25 | 0 2 0.05
S A student criticises classifications in an essay. | In each sentence, touch the LIMIT of classification.
{Koppen's letters are easy to compare}, but [sharp lines on the map hide very gradual changes].
[Averages hide the years of drought], {which every farmer in Maroua remembers}.
{The system needs only temperature and rainfall}; [it says nothing about winds or air masses].
{Large regions fit well}, whereas [mountains change climate every few hundred metres].
{Data from many stations were used}, yet [vast regions had almost no weather station].
[The climate itself is changing], {so maps made in 1936 must be redrawn}.
= gy6-soils Soil formation and soil types
i Pedogenic processes: ferrallitisation (hot and wet: iron and aluminium remain), podzolisation (cool and wet: acids carry iron down), calcification (dry grassland: calcium collects), salinisation (dry: salt rises), gleying (waterlogged: grey, without air).
i Zonal soils reflect climate (ferrallitic soils, podzols, chernozems); intrazonal soils reflect local rock or water (rendzinas, gleys); azonal soils are young (alluvium, fresh volcanic ash).
i A catena is the series of soils from the top to the bottom of the same slope.
T The 2024 paper asked candidates to distinguish ferrallitisation from calcification. | Put each clue with the right process.
Ferrallitisation :: hot and wet all year ; silica is washed out ; red horizons rich in iron and aluminium oxides ; deep soils of the South Cameroon Plateau
Podzolisation :: needles give an acid humus ; an ash-grey layer above a rusty one ; cool, wet taiga
Calcification :: rain is just enough for grass ; white nodules of lime in the subsoil ; black earth of the Ukrainian steppe
Salinisation :: evaporation is stronger than rainfall ; a white crust in badly drained irrigated fields
V Work with soil vocabulary. | Complete each sentence.
The movement of dissolved minerals down through the soil is [leaching].
When fine clay is washed out of the upper layer, this loss is called [eluviation].
When this clay settles in the lower layer, the word is [illuviation].
The upward movement of water in dry conditions happens by [capillary] action.
The mixture of clay and humus that holds nutrients is the clay-humus [complex].
The series of soils down a single slope is a [catena].
A soil whose character comes mainly from climate and vegetation is a [zonal] soil.
A soil too young to have distinct layers is an [azonal] soil.
+ intrazonal ~ Intrazonal soils depend on local rock or drainage. ; gravity ; meander ; erosion ~ Erosion removes the soil itself.
G A soil laboratory in Dschang studies three samples. | Work out and set the value.
40 % sand, 35 % silt. Clay => 25 % | 0 100 1
Fresh soil 250 g, dried 200 g. Water, as a share of the dry soil => 25 % | 0 100 1
Dried soil 200 g, after burning 184 g. Organic matter => 8 % | 0 100 1
pH 5 compared with pH 6: acidity multiplied by => 10 | 0 20 1
Plot of 1,000 m² loses 2 t of soil. Loss per hectare => 20 t | 0 100 1
O Walk down a hill near Ebolowa: from the dry top to the wet bottom, the soil changes. | Put the parts of the catena in order.
the flat hilltop, with a hard iron crust > the edge of the hilltop, with broken blocks of crust > the steep upper slope, with thin stony soil > the middle slope, with deep red well-drained soil > the lower slope, with yellow soil enriched by material from above > the foot of the slope, with pale sandy soil > the valley floor, with grey waterlogged soil > the bed of the stream, with fresh sand and gravel
@ g07 Ecosystems and their conservation
= gy6-ecosystems Energy, nutrients and succession
i Energy flows one way and is lost as heat: only about 10 per cent passes from one trophic level to the next. Nutrients are recycled between biomass, litter and soil.
i Net primary productivity (NPP) is the new plant matter made in a year, after respiration. It depends on heat, light, water and nutrients.
i Succession: pioneer plants, seral stages, climatic climax. A subclimax or plagioclimax is kept by fire, grazing or people.
B Net primary productivity in grams of dry matter per square metre a year, rounded to 100 (after Whittaker). Tropical rainforest: 2,200. Temperate deciduous forest: 1,000 less. Savanna: 900. Taiga: 100 less than savanna. Temperate grassland: half of deciduous forest. Tundra and semi-desert: 100 each. | Set the productivity of each biome.
Rainforest = 2200
Deciduous = 1200
Savanna = 900
Taiga = 800
Grassland = 600
Tundra = 100
Semi-desert = 100
O In 1922, lava from Mount Cameroon reached the sea and left only black rock. | Put the stages of the plant succession in order.
hot lava cools into bare rock > lichens and algae settle on the rock > mosses hold the first grains of soil > ferns and small herbs take root > grasses and shrubs deepen the soil > fast-growing trees that love light shade the shrubs > slow-growing shade-loving trees replace the first trees > a layered rainforest reaches its balance with the climate
G Why are there so few lions? Follow the energy. | Work out and set the value.
Grass 20,000 kJ, 10 % passed on. Energy in the zebras => 2000 kJ | 0 5000 50
Zebras 2,000 kJ, 10 % passed on. Energy in the lions => 200 kJ | 0 5000 50
Gross production 100, respiration 55. Net production => 45 | 0 100 5
Grass 5,000 kJ, antelopes 400 kJ. Efficiency => 8 % | 0 100 1
Nutrients in a rainforest: 75 % in biomass, 5 % in litter. In the soil => 20 % | 0 100 5
S Gersmehl's circles show where nutrients are stored. | In each sentence, touch the CONSEQUENCE.
{In the rainforest, most nutrients are in the trees}, so [felling and removing them leaves a poor soil].
[Dead leaves disappear in a few weeks], {because heat and damp speed up decomposition}.
{In the taiga it is cold}, therefore [needles pile up in a thick litter].
{Savanna grass burns every year}, and [part of its nitrogen escapes into the air].
[Prairie soils are very fertile], {for grass roots die and rot in the ground each year}.
{Lions are hunted out}; [antelopes multiply and strip the pasture bare].
= gy6-conservation Protecting ecosystems
i Conservation is wise use, so that the resource lasts; preservation keeps an ecosystem untouched.
i Hot spots of biodiversity have very many endemic species and strong threats. The Congo Basin forest is the second largest tropical rainforest in the world, after the Amazon.
i Tools: protected areas, community forests, certification of timber, corridors for animals, environmental impact studies, environmental education, international agreements such as CITES (1973) and the Rio conventions (1992).
R Every tool has its own purpose. | Match each measure with its aim.
national park => protect whole landscapes and their wildlife, with controlled visits
community forest => give villages the management and income of the woods near them
timber certification => tell buyers that logs were cut legally and with care
corridor between two reserves => let animals move and breed with other groups
gene bank => keep the seeds of threatened plants
CITES => control trade in endangered plants and animals
impact study => foresee the damage before a road or a dam is built
T Two ministers of the environment have different ideas. | Put each action in the right group.
Preservation: nature untouched :: nobody may enter the core of the reserve ; no path, no hut, no cutting ; only scientists with a permit may collect samples
Conservation: careful use :: thirty trees are planted for each one felled ; honey is gathered under rules set by the village ; hunting is closed during the breeding season ; tourists pay a fee that repairs the track
Degradation: use without care :: dynamite is used to catch fish ; the slope is burnt twice a year ; waste oil is poured into the marsh
X How would you conserve the forest or grassland near your home? The question was set in 2025. A student from Kumbo writes. | Complete the text with the labels.
"The Kilum-Ijim forest crowns Mount Oku. It shelters a red and green bird, Bannerman's [turaco], found only in these highlands.
Farms and [fires] had been eating the forest away. Since the late 1980s, villagers, chiefs and scientists have marked a [boundary] together, planted trees and controlled grazing.
The forest now pays its guardians: the white [honey] of Oku is famous, and the bark of the pygeum tree is sold as [medicine], if it is not stripped all round.
My plan is simple: fire breaks before the dry season, a tree [nursery] in each school, and a village [committee] that shares the income openly."
+ penguin ; motorway ; oilfield ; snow
V Say it with the exact word. | Complete each sentence.
The variety of living things in a place is its [biodiversity].
A species that lives in one region only is [endemic].
Planting trees where there were none before is [afforestation].
Replanting a forest that has been cut is [reforestation].
Growing trees and crops on the same land is [agroforestry].
Illegal hunting is called [poaching].
The number of animals that a pasture can feed without damage is its carrying [capacity].
+ extinct ~ An extinct species has disappeared everywhere. ; deforestation ~ Deforestation removes the trees. ; magnitude ; urbanisation
# The physical geography of Cameroon
@ g08 Relief, climate and rivers of Cameroon
= gy6-cam-relief Relief regions and the Volcanic Line
i The Cameroon Volcanic Line is a chain of volcanoes and raised blocks about 1,600 km long, from the islands of Annobon, Sao Tome and Bioko to the mountains of the north. It has rift-like and hot spot features but no simple explanation.
i The South Cameroon Low Plateau (about 650 m) is an old crystalline surface with rounded hills. The Adamawa High Plateau (about 1,000 m) was raised between faults.
i The Western Highlands are a series of volcanic massifs, high lava plateaux, scarps, crater lakes and intermontane plains such as Ndop and Mbo.
C "Identify and locate the relief regions crossed by the Volcanic Line" (2016 paper). From south to north: Mount Cameroon; Mount Manengouba, near Nkongsamba; Mount Oku; Tchabal Mbabo, in Adamawa; the Mandara Mountains, near the Nigerian border. | Place each massif.
Mt Cameroon @ 9.17 4.22
Manengouba @ 9.83 5.03
Mount Oku @ 10.5 6.2
Tchabal Mbabo @ 12.05 7.25
Mandara Mts @ 13.7 10.6
T Paper 3 likes comparisons between regions. | Put each statement with the right region.
Western Highlands :: basalt plateaux broken by scarps ; the Bamenda Escarpment and the Ndop Plain ; crater lakes such as Oku and Nyos ; a landscape of great variety over short distances
South Cameroon Low Plateau :: half-orange hills of weathered gneiss ; inselbergs near Yaounde and Ebolowa ; a monotonous surface at about 650 m
Northern Lowlands :: the Benue Trough, filled with sandstone ; the Diamare Plain with its isolated rocky hills ; the flood plains, or yaeres, of the Logone
O Draw a section from the Atlantic to Lake Chad, through Bamenda and Ngaoundere. | Put the relief units in order.
the beaches and creeks of the coast > the low coastal plain > the scarp that leads up to the highlands > the volcanic plateaux round Bamenda > the Tikar Plain > the Adamawa High Plateau > the great northern cliff of the Adamawa Plateau > the Benue Trough > the Diamare Plain > the shore of Lake Chad
S An examiner has underlined errors in answers on relief. | In each sentence, touch the ERROR.
{The Volcanic Line begins in the ocean} and [follows the border with Gabon].
{Mount Cameroon is a composite volcano} that [has been extinct for a million years].
{The Adamawa Plateau was uplifted between faults} and [is made of coral limestone].
{The Benue Trough is a sunken zone} [higher than the Western Highlands].
{The Mandara Mountains have volcanic necks at Rhumsiki} and [permanent glaciers].
{The Ndop Plain lies among the highlands} [at sea level].
{The south plateau has deep weathered soils}, because [its climate is cold and dry].
= gy6-cam-climate Climates and river regimes
i Equatorial Guinea type (Yaounde): two rainy seasons, two dry seasons. Equatorial Cameroon type (Douala): one long rainy season with a single peak. Tropical: one rainy season, shorter towards the north.
i A river regime is the variation of discharge during the year. Rivers of the south (Ntem, Nyong) have two high-water periods; the Sanaga has one peak in October; northern mayos dry up.
i Explain with the ITCZ: it lies near Lake Chad in July-August and near or south of the coast in January.
B Monthly discharge of the Sanaga at Edea, average measured before the most recent dams, in hundreds of m³ per second, rounded to 2. January: 8. March, the low water: 6. May: 10. July: twice as much as May. September: 44. October, the peak: 54. November: 20 less than October. December: 14. | Set the discharge of each month.
January = 8
March = 6
May = 10
July = 20
September = 44
October = 54
November = 34
December = 14
T Regimes follow the rain, with a delay. | Put each fact with the right type of river.
South (Ntem, Nyong) :: two high-water periods in the year ; the higher one comes in October-November ; low water in February and again in August ; forest that slows the runoff
Centre (Sanaga) :: one long rise from May to October ; its tributaries come down from Adamawa ; reservoirs such as Mbakaou support the dry-season flow
Far North (mayos) :: a sandy bed for seven or eight months ; sudden floods in August ; bridges longer than the stream seems to need
R In Paper 3, a fact without a cause earns half the marks. | Match each fact with its explanation.
Debundscha receives around 10 metres of rain a year. => moist south-west winds climb Mount Cameroon directly
Yaounde has a little dry season in July-August. => the ITCZ is then far to the north
Douala has no dry break in July and August. => the coast and the mountain keep the monsoon rising
Buea has many foggy days. => clouds form at that height on the slope
Maroua has a very long dry season. => the harmattan covers it for most of the year
Ngaoundere is cooler than Garoua. => it stands about 900 m higher
X Compare two farmers: one near Tiko, the other near Mora. | Complete the text with the labels.
At Tiko, rain is so abundant that the first enemy is [excess] water. Plantations dig [drains], fungus attacks the banana leaves, and the soil loses its minerals by [leaching].
At Mora, everything depends on a rainy season of three or four months. If the first rains stop too early, the seedlings [wither]. The farmer chooses millet, which ripens fast, and builds small stone [dams] to slow the water.
Both suffer from the calendar: roads are [muddy] in the south when bananas must leave, and granaries are [empty] in the north just before the harvest.
+ frozen ; full ~ Before the harvest, the stock of last year has been eaten. ; frost ; dunes
`, { classe: { curriculum: "CM-EN", level: "LOWER_SIXTH" } });
