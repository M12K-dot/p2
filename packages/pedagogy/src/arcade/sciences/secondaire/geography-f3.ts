import { fiches } from "../cep/fiches";

export const GEOGRAPHY_F3 = fiches("GEOGRAPHY", String.raw`
# Maps and weather
@ g01 The language of maps
= gy3-map-language Title, key, north and symbols
i A complete map has a title, a key (or legend) that explains the symbols, a scale, a north arrow or a grid, and the date and source of the information.
i Point symbols show a place (a well, a church), line symbols show something long (a road, a river), area symbols show a surface (a forest, a lake).
i The eight main compass points, clockwise from north: N, NE, E, SE, S, SW, W, NW. Each one is 45° from the next.
T Pupils in Kumba prepare the key of a map of their division. | Put each item in the group of symbols that suits it.
Point symbol :: a health centre ; a trigonometric station on a hilltop ; a post office ; a borehole
Line symbol :: the railway to Mbanga ; the River Mungo ; a footpath ; an electric line
Area symbol :: a rubber plantation ; Lake Barombi Mbo ; a swamp ; a built-up area
R A map without its margin is like a letter without an address. | Match each part of a map with the question it answers.
title => What is this map about, and where?
key => What does this little sign mean?
scale => How far is it really?
north arrow => Which way must I turn the sheet?
grid lines => How can I give the exact position of a place?
date of survey => Can this map still be trusted today?
source => Who collected the information?
S A map of Limbe drawn in a hurry is full of faults. | In each sentence, touch the fault.
{The title is clear}, but [the key does not explain the red squares].
{Rivers are blue lines}; [the sea is coloured brown like a mountain].
[North is at the bottom and no arrow says so], {although the names are easy to read}.
{The paper is good}, yet [nothing tells us how many metres one centimetre stands for].
[The hospital is shown by a line], {the coast road by another line}.
{Every village has its name}, but [the map of today shows a bridge that fell in 1990].
G Compass points can also be given as bearings, in degrees, clockwise from north. | Set the right bearing.
Bearing of east => 90 ° | 0 360 5
Bearing of south-west => 225 ° | 0 360 5
Bearing of north-west => 315 ° | 0 360 5
You walk south, then turn to face the opposite way. New bearing => 0 ° | 0 355 5
You face east and turn 45° clockwise. New bearing => 135 ° | 0 360 5
From A to B the bearing is 60°. From B back to A, add 180° => 240 ° | 0 360 5
= gy3-scale Scale and distance
i Scale = distance on the map ÷ real distance. At 1:50,000, 1 cm on the map is 50,000 cm on the ground, that is 500 m or 0.5 km.
i A scale can be given as a sentence (1 cm to 1 km), a fraction (1:100,000) or a line divided into kilometres (linear scale).
i A large-scale map (1:10,000) shows a small area in detail. A small-scale map (1:5,000,000) shows a large area with few details.
G A surveyor in Wum works with a 1:50,000 map, where 2 cm stand for 1 km. | Work out and set the value.
8 cm on the map. Real distance => 4 km | 0 20 0.5
3 cm on the map. Real distance => 1.5 km | 0 20 0.5
Two bridges are 6 km apart. Distance on the map => 12 cm | 0 30 0.5
Forest reserve: a square of 4 cm by 4 cm on the map. Area => 4 km² | 0 20 0.5
On a 1:100,000 map, 7 cm. Real distance => 7 km | 0 20 0.5
On another map, 5 cm stand for 1 km. Scale 1 to how many thousand? => 20 | 0 200 5
O The road from Tinto to Mamfe winds all the time: a ruler is not enough. | Put the steps in order to measure it with a piece of thread.
find the two ends of the road on the map > lay the end of a thread on the starting point > bend the thread along every curve of the road > mark the thread at the end of the road > stretch the thread along a ruler > read the length of the thread in centimetres > multiply the length by the scale > write the real distance in kilometres
T Three maps lie on the table: a plan of a school at 1:1,000, a sheet of Buea at 1:50,000 and a wall map of Africa at 1:10,000,000. | Put each remark with the right map.
Plan at 1:1,000 :: each classroom has its own outline ; 1 cm stands for 10 m ; it helps to choose the place of a new tap
Sheet at 1:50,000 :: 1 cm stands for 500 m ; it shows contours, footpaths and streams ; a hiker takes it on Mount Cameroon
Wall map at 1:10,000,000 :: 1 cm stands for 100 km ; Cameroon is as small as a hand ; it compares the size of countries
X Two cousins argue about maps in the bus to Kumbo. | Complete the text with the labels.
"My map is on a [larger] scale than yours: it shows my street and even my house.
- But mine shows the whole [country]. One centimetre is a hundred kilometres!
- Then you cannot see any footpath. To save space, your map has to [simplify]: small rivers and villages have been left out.
- True. If I want more detail, I need another [sheet]. If I enlarge mine with a photocopier, the lines only get [thicker].
- And be careful: once it is enlarged, the written scale is [wrong], but the [linear] scale grows with the map and stays right."
+ smaller ~ A smaller scale shows fewer details, not more. ; exact ~ The number was right only for the first size of the map. ; planet ; hotter
@ g02 Measuring the weather
= gy3-weather-station The weather station
i Weather is the state of the air at a place and at a given moment. Climate is the average weather of a place over a long period, usually 30 years.
i Instruments: thermometer (temperature), rain gauge (rainfall), barometer (pressure), wind vane (wind direction), anemometer (wind speed), hygrometer (humidity).
i Thermometers are kept in a Stevenson screen: a white wooden box with slatted sides, about 1.2 m above the grass, in the shade and in moving air.
R The weather station of a school in Kumba has a set of instruments. | Match each instrument with what it measures.
maximum and minimum thermometer => the highest and the lowest temperature of the day
rain gauge => the depth of water that has fallen, in millimetres
barometer => the weight of the air, in millibars
wind vane => the direction from which the wind blows
anemometer => the speed of the wind
hygrometer => the amount of water vapour in the air
sunshine recorder => the hours of bright sun, burnt as a line on a card
G Fill in the weather book of a school. | Work out and set the value.
Highest 31 °C, lowest 21 °C. Mean temperature of the day => 26 °C | 0 50 0.5
Highest 31 °C, lowest 21 °C. Range of the day => 10 °C | 0 50 0.5
Rain of the week: 0, 12, 0, 30, 5, 0, 3 mm. Total => 50 mm | 0 100 1
Wettest month 26 °C, hottest 29 °C, coolest 23 °C. Yearly range => 6 °C | 0 50 0.5
1 mm of rain on 1 m² is 1 litre. Water from 20 mm on a 10 m² roof => 200 litres | 0 500 10
Sky covered by half with clouds. Cloud cover in oktas (eighths) => 4 oktas | 0 8 1
S An inspector visits a new weather station. | In each sentence, touch the mistake.
{The rain gauge stands in the garden}, [under a big mango tree].
{The Stevenson screen is made of wood}, but [it is painted black].
{The thermometer is easy to read}: [it hangs on a wall in full sun].
{The screen stands on legs}, [in the middle of a tarred yard].
{The wind vane turns freely}, [below the roof, between two houses].
{The pupils read the instruments}: [today at 7 a.m., tomorrow at 3 p.m.].
{The rain is measured each day} and [the water is left in the gauge until Sunday].
T "It rained this morning" and "It rains a lot here" do not mean the same thing. | Decide what each sentence is about.
Weather :: a storm broke out at 4 p.m. ; the sky is cloudy over Nkambe today ; the match was stopped by hail ; tomorrow will be windy at Idenau ; last night was cold
Climate :: the dry season lasts five months ; Debundscha is one of the wettest places on earth ; August is usually the coolest month in Bamenda ; the south is humid all year ; rain has fallen here from March to October for generations
= gy3-temperature Why is it hotter here than there?
i Latitude: near the Equator the sun's rays fall almost straight and heat a small area; near the poles they slant and spread over a larger area.
i Altitude: temperature falls by about 6 °C for every 1,000 m.
i The sea keeps coasts mild; places far inland have hot days and cool nights. Ocean currents, clouds and winds also change the temperature.
G Use the rule: 6 °C less for each 1,000 metres of height. | Work out and set the value.
Tiko, near sea level: 27 °C. Temperature at 1,000 m => 21 °C | 0 40 0.5
Sea level: 27 °C. Temperature at 1,500 m => 18 °C | 0 40 0.5
Sea level: 27 °C. Temperature at 4,000 m => 3 °C | -10 40 0.5
Summit at 3,000 m: 9 °C. Temperature at sea level => 27 °C | 0 40 0.5
Two villages: 26 °C and 20 °C. Difference in height => 1000 m | 0 3000 100
Summit at 5,900 m, 0 °C reached at 4,500 m. Height of the zone below 0 °C => 1400 m | 0 3000 100
R One main reason explains each of these facts. | Match each fact with its main cause.
Buea is cooler than Limbe. => the height above sea level
Oslo is colder than Douala. => the sun's rays are more slanting far from the Equator
Maroua has cooler nights than Kribi. => the distance from the sea
The coast of Namibia is cool. => a cold ocean current
July is milder than March in Douala. => thick clouds that hide the sun
Lagos feels cooler in the afternoon. => a breeze that blows from the ocean
B On a dry-season day in Garoua, the class reads the thermometer every three hours. 6 a.m.: 18 °C, the lowest. 9 a.m.: 6 more. Noon: 31. 3 p.m.: the highest, twice the reading of 6 a.m. 6 p.m.: 32. 9 p.m.: 5 less than at noon. Midnight: 22. | Set each reading, in degrees.
6 a.m. = 18
9 a.m. = 24
Noon = 31
3 p.m. = 36
6 p.m. = 32
9 p.m. = 26
Midnight = 22
V Meteorologists use exact words. | Complete each sentence.
A line on a map that joins places with the same temperature is an [isotherm].
The difference between the highest and the lowest temperature is the [range].
The sun's energy that reaches the ground is called [insolation].
The side of a hill that faces the sun is warmer: slope direction is called [aspect].
On clear nights, the ground loses its heat quickly into [space].
Cloudy nights are warmer, because clouds act like a [blanket].
Land heats up and cools down faster than [water].
+ isohyet ~ An isohyet joins places with the same rainfall. ; mirror ; average ~ The average is found by adding and dividing. ; altitude
@ g03 Rain and wind
= gy3-rainfall Three ways to make rain
i Rain always needs air that rises: as it rises it cools, its water vapour condenses into droplets, and clouds form.
i Relief (orographic) rain: a mountain forces the air up. Convectional rain: the hot ground makes the air rise. Frontal (cyclonic) rain: warm air is pushed up over cold air.
i The sheltered side of a mountain is dry: it is the rain shadow.
O Wet wind from the ocean meets Mount Cameroon at Debundscha. | Put the stages of relief rain in order.
wind picks up water vapour over the warm ocean > the moist wind reaches the foot of the mountain > the mountain forces the moist air to rise > the rising air becomes cooler > the water vapour condenses into tiny droplets > the droplets join and form heavy clouds > rain falls on the slope that faces the wind > dry air sinks on the sheltered side
T Three kinds of rain fall on the world. | Put each clue in the right group.
Relief rain :: Debundscha is soaked by winds from the sea ; one side of the mountain is wet, the other is dry ; the air has to climb a slope
Convectional rain :: a violent storm breaks after a very hot morning ; it is typical of equatorial afternoons ; hot ground heats the air above it ; clouds grow like towers
Frontal rain :: warm air slides over a mass of cold air ; it falls for hours on Britain in winter ; two air masses meet
S The water cycle hides behind everyday scenes. | In each sentence, touch the words that show EVAPORATION or transpiration.
[The wet clothes dry on the line], {then clouds hide the sun}.
{Dew shines on the grass at dawn} and [is gone by nine o'clock].
[The puddle in the yard gets smaller], {although nobody touches it}.
{Rain runs down the path}, while [the leaves of the forest give off vapour].
{The stream sinks into the sand}; [the salt pans of the coast lose their water in the sun].
{Mist forms over the lake at night}; [in the hot afternoon, the level of the lake falls].
G Rainfall is measured in millimetres. | Work out and set the value.
Rain gauge: 15, 25 and 40 mm on three days. Total => 80 mm | 0 200 5
Yearly rain 1,800 mm. Average for one month => 150 mm | 0 500 10
Windward slope 4,000 mm, sheltered side 1,500 mm. Difference => 2500 mm | 0 5000 100
100 mm of rain on 1 hectare (10,000 m²). Volume of water => 1000 m³ | 0 2000 50
Out of 100 mm of rain, 60 evaporate and 15 sink in. Runoff => 25 mm | 0 100 5
= gy3-winds Pressure and winds
i Hot air rises and leaves low pressure at the ground; cold air sinks and gives high pressure. Wind blows from high to low pressure.
i Near the Equator, the trade winds from both hemispheres meet: this zone of cloud and rain moves north in July and south in January.
i Sea breeze: by day, from the sea to the warmer land. Land breeze: by night, from the cooler land to the sea.
T Fishermen at Down Beach, Limbe, use two breezes. | Put each fact with the right breeze.
Sea breeze :: it blows in the afternoon ; the land is hotter than the water ; low pressure lies over the land ; it cools people walking on the beach ; it helps canoes with sails to come home
Land breeze :: it blows at night ; the land has cooled down faster than the water ; low pressure lies over the sea ; it carries the smell of wood smoke out to sea ; it helps canoes with sails to leave before dawn
O Why does it start to blow around noon at Kribi? | Put the stages of the sea breeze in order.
the sun rises over the coast > the land heats up faster than the sea > the hot air above the land expands and rises > the pressure over the land becomes low > cooler air flows from the sea towards the land > people on the beach feel the breeze > the sun sets and the land cools quickly > the breeze dies and later turns round
X Every year, a battle in the sky decides when Cameroonian farmers sow. | Complete the text with the labels.
Two air masses meet over West Africa. One, the [monsoon], comes from the Gulf of Guinea and is moist. The other, the harmattan, comes from the [Sahara] and is dry.
Their meeting line follows the sun. In [July] it lies far in the north, and it rains even in Maroua.
In January it is near the [coast]: dusty air covers most of the country, and only the far south receives some rain.
That is why the rainy season [begins] in the south, in March, and reaches the Far North only [two] or three months later.
+ Pacific ; ends ~ In the south the rains begin early and end late. ; snow ; December ~ December is in the dry season of the Far North.
R Winds have names and habits. | Match each wind with its description.
the harmattan => a dry, dusty wind from the desert to the Gulf of Guinea
the south-west monsoon => a moist wind that brings the rains to West Africa
the trade winds => steady winds that blow from the tropics towards the Equator
the westerlies => winds that bring rain from the Atlantic to Europe
the mountain wind => cold air that slides down the slopes at night
the valley wind => warm air that climbs the slopes by day
# The earth's crust
@ g04 Rocks and mountain building
= gy3-rocks Three families of rocks
i Igneous rocks form when molten rock cools: slowly at depth (granite, large crystals) or quickly at the surface (basalt, tiny crystals).
i Sedimentary rocks form from layers of sand, mud, shells or plants pressed together: sandstone, clay, limestone, coal.
i Metamorphic rocks have been changed by heat and pressure: limestone becomes marble, granite becomes gneiss, sandstone becomes quartzite.
T A box of stones has been dropped in the geography room at Mamfe. | Put each sample back in its family.
Igneous :: black basalt from the slopes above Limbe ; granite with large pink crystals ; light pumice full of holes ; volcanic glass
Sedimentary :: sandstone made of grains stuck together ; limestone with shells inside ; coal made from old forests ; soft clay in thin layers
Metamorphic :: marble, once a limestone ; gneiss with light and dark bands ; quartzite, once a sandstone ; slate that splits into thin sheets
O A layer of sandstone keeps the memory of an old river. | Put its story in order.
rain and heat break up a granite hill > a stream carries the grains of sand away > the grains of sand settle on the bed of a lake > new layers of mud cover the sand > the weight of the layers squeezes the water out > minerals cement the grains into sandstone > movements of the crust lift the sandstone above the water > a quarry worker cuts blocks of sandstone
C Rocks and minerals have made some places famous. Limestone is dug for cement at Figuil, in the north; bauxite at Minim-Martap, south-west of Ngaoundere; gold around Betare-Oya, in the east; iron ore at Mbalam, near the Congo border; basalt covers Mount Cameroon. | Place each rock or mineral.
limestone @ 13.96 9.76
bauxite @ 13 6.9
gold @ 14.1 5.6
iron ore @ 13.8 2.3
basalt @ 9.17 4.22
S A good observer looks before giving a name. | In each sentence, touch the CLUE seen in the stone.
[Shells can be seen inside the block], {so this rock was formed under water}.
{This rock cooled slowly}, for [its crystals are as big as grains of maize].
[The stone is full of small gas holes], {so it came out of a volcano}.
{It must be a metamorphic rock}: [light and dark bands alternate].
[Black pieces of old leaves are still visible], {so this must be coal}.
{This layer comes from a river}, since [its pebbles are smooth and round].
= gy3-mountains Folds, faults and volcanoes
i When two plates push against each other, layers of rock bend into folds: this makes fold mountains such as the Alps, the Andes and the Himalayas.
i A fault is a break in the crust. Land that is raised between faults is a block mountain (horst); land that sinks between faults is a rift valley (graben).
i Volcanic mountains are built by lava and ash. A dormant volcano sleeps but may wake up; an extinct one will not erupt again.
L The ground trembles in a town although nothing has moved on the surface: everything began deep below. | Label the diagram of an earthquake.
seisme
+ crater ; delta ; lava flow
T Mountains are not all born in the same way. | Put each clue in the right group.
Fold mountains :: layers of rock bent like a cloth ; the Himalayas, where India pushes into Asia ; long chains such as the Andes ; sea fossils lifted to the summits
Block mountains and rift valleys :: a piece of crust raised between two faults ; the long trench of East Africa and its lakes ; steep straight walls called scarps
Volcanic mountains :: a cone of ash and lava ; Mount Cameroon ; a crater filled by a lake, as at Oku ; hot springs on the slopes
W Fold mountains lie along the edges of plates: the Rockies in the west of North America, the Andes along South America, the Alps in the middle of Europe, the Himalayas north of India. The great African Rift Valley, in the east of Africa, was made by faults. | Place each one.
Rockies @ -115 48
Andes @ -70 -20
Alps @ 9 46
Himalayas @ 85 28
Rift Valley @ 36 -1
V The crust has its own vocabulary. | Complete each sentence.
The top of an upfold, like an arch, is an [anticline].
The bottom of a downfold, like a bowl, is a [syncline].
A crack along which rocks have moved is a [fault].
Molten rock under the ground is called [magma].
When that molten rock reaches the surface, it is called [lava].
A volcano that may erupt again after a long sleep is [dormant].
A volcano that will never erupt again is [extinct].
+ fold ~ A fold bends the rock without breaking it. ; active ~ An active volcano has erupted recently and may do so again soon. ; glacier ; sediment
# Africa, our continent
@ g05 The face of Africa
= gy3-africa-relief Relief, rivers and lakes
i Africa is a vast plateau with narrow coastal plains. It is higher in the east and south, lower in the north and west.
i The main rivers are the Nile, the Congo, the Niger, the Zambezi and the Orange. Many have falls and rapids where they leave the plateau: good for electricity, bad for ships.
i The Rift Valley contains long, deep lakes such as Tanganyika and Malawi. Lake Victoria is wide and shallow, between two branches of the Rift.
A High lands and low lands of Africa: the Atlas in Morocco and Algeria; the Ethiopian Highlands; Kilimanjaro in Tanzania; the Drakensberg in South Africa; the Congo Basin, crossed by the Equator; the Chad Basin, in the middle of the northern half. | Place each one.
Atlas @ -3 32.5
Ethiopia High. @ 38.5 9.5
Kilimanjaro @ 37.4 -3.1
Drakensberg @ 29 -29.5
Congo Basin @ 21 -0.5
Chad Basin @ 15.5 14.5
B Length of the great rivers, in hundreds of kilometres, rounded to an even number. Nile: 66. Congo: 48. Niger: 6 less than the Congo. Zambezi: 40 less than the Nile. Orange: 4 less than the Zambezi. Senegal: a third of the Congo. | Set the length of each river.
Nile = 66
Congo = 48
Niger = 42
Zambezi = 26
Orange = 22
Senegal = 16
O The Niger is born near the Atlantic, but it takes the longest way to the sea. | Put the stages of its journey in order, from source to mouth.
the Guinea Highlands, close to Sierra Leone > Bamako, the capital of Mali > the wide inland delta and its fishermen > Timbuktu, at the edge of the desert > Niamey, the capital of Niger > Kainji Dam, in Nigeria > Lokoja, where the Benue joins the Niger > the mangroves of the Niger Delta > the Gulf of Guinea
R Each river or lake has something special. | Match each one with its description.
the Nile => flows north through the desert to the Mediterranean
the Congo => crosses the Equator twice and carries more water than any other African river
the Zambezi => drops over the Victoria Falls
the Orange => reaches the Atlantic between Namibia and South Africa
Lake Victoria => the largest lake in Africa, shared by Kenya, Uganda and Tanzania
Lake Tanganyika => a long and very deep lake in the Rift Valley
Lake Chad => a shallow lake whose size changes with the rains
= gy3-africa-climates Climates and vegetation
i The Equator cuts Africa almost in the middle, so climates are repeated north and south: equatorial, tropical, desert, Mediterranean.
i Each climate has its vegetation: rainforest, savanna, steppe and desert, Mediterranean bushes.
i The Sahel is the dry belt on the southern edge of the Sahara. Droughts and overuse of the land cause desertification there.
A Each town stands for one climate: Kisangani, in the middle of the Congo Basin, is equatorial; Bamako, in Mali, is tropical with a long dry season; Tamanrasset, in the south of Algeria, is a desert town; Algiers and Cape Town have a Mediterranean climate; Lusaka, in Zambia, is tropical on a high plateau. | Place each weather station.
Kisangani @ 25.2 0.5
Bamako @ -8 12.6
Tamanrasset @ 5.5 22.8
Algiers @ 3.1 36.7
Cape Town @ 18.4 -33.9
Lusaka @ 28.3 -15.4
O A satellite takes pictures from the Congo Basin northwards to the Mediterranean Sea. | Put the landscapes in order, from the Equator to the north coast.
the rainforest around the Equator > the patches of forest in tall grass > the savanna with scattered trees > the short-grass steppe of the Sahel > the dunes and stony plains of the Sahara > the dry southern slopes of the Atlas > the olive groves of the coastal hills > the beaches of the Mediterranean Sea
T A schoolbook gives clues about four African environments. | Put each clue in its environment.
Rainforest :: gorillas live among the lianas ; more than 1,500 mm of rain a year ; cocoa and rubber grow well
Savanna :: herds of zebras and antelopes ; a long dry season with yellow grass ; millet and groundnuts are harvested
Desert :: less than 250 mm of rain a year ; date palms around a well ; very hot days and cool nights
Mediterranean lands :: rain falls in winter ; vines and olive trees ; warm, dry summers at Cape Town
X In the Sahel, eleven countries have launched the Great Green Wall. | Complete the text with the labels.
From Senegal to Djibouti, people fight the advance of poor, bare land. This problem, called [desertification], has two causes: long [droughts] and overuse of the land.
Too many [animals] graze round the same wells, and trees are cut for [firewood].
At first, the plan was a long line of trees. Today, it is more a [patchwork]: gardens, village forests and restored fields.
Farmers dig small [half-moon] pits that keep the rain, and they protect the young trees that grow by themselves. Where people take part, the soil comes back to [life].
+ glaciers ; floods ~ The Sahel suffers above all from a lack of water. ; motorway ; whales
@ g06 The people of Africa and their work
= gy3-africa-people A young and varied population
i Africa had about 1.5 billion inhabitants in 2024, nearly one human being out of five. About 40 per cent of them are under 15.
i Peoples and languages are very many: more than 2,000 languages are spoken. Swahili, Hausa and Arabic are understood far beyond one country.
i Population is dense in the Nile valley, on the coast of West Africa and around the Great Lakes, and very low in the deserts.
B Population in 2024 (United Nations), in millions, rounded to 20. Eastern Africa: 500. Western Africa: 40 less. Northern Africa: 280. Middle Africa, where Cameroon is: 220. Southern Africa: 80. Two giants alone: Nigeria, 240; Ethiopia, 100 less than Nigeria. | Set the population of each one.
Eastern = 500
Western = 460
Northern = 280
Middle = 220
Southern = 80
Nigeria = 240
Ethiopia = 140
A Peoples do not always follow the borders drawn by colonial powers. The Hausa live in northern Nigeria and Niger, the Somali in the Horn of Africa, the Zulu in eastern South Africa, the Ashanti in Ghana, the Berbers in Morocco and Algeria, the Kongo near the mouth of the Congo. | Place each people.
Hausa @ 8 12.5
Somali @ 46.5 6
Zulu @ 30.8 -28.5
Ashanti @ -1.6 6.7
Berbers @ -5 32
Kongo @ 14.5 -5.5
G A country with many children must plan ahead. | Work out and set the value.
Out of 1,000 Africans, 400 are under 15. Aged 15 and over => 600 | 0 1000 10
Village of 500 people, 40 per cent under 15. Children => 200 | 0 500 10
World 8 billion, Africa 1.5 billion. Rest of the world => 6.5 billion | 0 10 0.5
Growth of 2.5 per cent a year. Doubling time, 70 ÷ 2.5 => 28 years | 0 100 1
Rwanda: 14 million on 26,000 km². Density, rounded to 20 => 540 per km² | 0 1000 20
Namibia: 3 million on 825,000 km². Density, about => 4 per km² | 0 100 1 | 1
S Many students repeat false ideas about Africa. | In each sentence, touch the false idea.
[Africa is one country], {with one flag for all its peoples}.
{There are 54 African States in the UN} and [everybody there speaks the same language].
{Africa is very large}, but [most of its inhabitants are over 60].
{People live in villages} and [there is not a single big city].
{The Sahara is thinly peopled}, and [so is the Nile valley].
{Swahili is spoken in East Africa}, and [nobody there speaks any other language].
{Many Africans migrate}, [nearly all of them to Europe].
= gy3-africa-resources Farming, mines and trade
i Africa sells cash crops (cocoa, coffee, cotton, tea) and minerals (oil, gold, copper, cobalt, diamonds, phosphates) to the rest of the world.
i Most of these goods leave as raw materials. Processing them at home would bring more jobs and more money: this is called added value.
i The African Continental Free Trade Area (AfCFTA), open for trade since 2021, wants African countries to trade more with one another.
A Rich ground: phosphates at Khouribga in Morocco; bauxite at Boke in Guinea; oil in the Niger Delta; copper and cobalt at Kolwezi, in the south of the DR Congo; diamonds in Botswana; gold near Johannesburg. | Place each resource.
phosphates @ -7 32.9
bauxite @ -14.3 11
oil @ 6 5
copper @ 25.5 -10.7
diamonds @ 24.5 -21.5
gold @ 28 -26.2
O A cocoa bean from Kumba may end its life as chocolate. | Put the stages in order.
the farmer cuts the ripe pods > the beans are taken out of the pods > the beans ferment under banana leaves > the beans dry in the sun > the beans travel in sacks to a factory > the factory roasts the beans > the roasted beans are ground into a paste > sugar is mixed with the cocoa paste > the chocolate is wrapped and sold
T Selling a product raw or selling it processed: the difference is worth jobs. | Put each export in the right group.
Raw material :: logs of iroko ; cocoa beans in sacks ; crude oil ; cotton in bales ; bauxite ore
Processed product :: wooden furniture ; bars of chocolate ; petrol from a refinery ; printed cloth ; aluminium sheets
G Added value is the difference between the price of the product and the price of what was used to make it. | Work out and set the value.
Log bought at 100,000 F, planks sold at 160,000 F. Added value, in thousands => 60 | 0 200 5
1 kg of beans 2,000 F, chocolate made from it 9,000 F. Added value => 7000 F | 0 10000 100
Exports 300, imports 400. Trade balance => -100 | -200 200 10
Out of 100 F of African trade, 15 between Africans. With other continents => 85 | 0 100 5
Import tax of 20 per cent on a 5,000 F shirt. Tax to pay => 1000 F | 0 5000 100
@ g07 Two giants: Nigeria and Egypt
= gy3-nigeria Nigeria, our great neighbour
i Nigeria is Africa's most populated country: about 232 million people in 2024. It is a federation of 36 states. Abuja has been the capital since 1991; Lagos remains the largest city.
i From south to north: mangrove and rainforest, savanna, then Sahel near Lake Chad. The Niger and the Benue meet at Lokoja.
i Oil from the Niger Delta gives most of the money earned abroad, but it has polluted rivers and creeks. Farming employs far more people.
T A traveller crosses Nigeria from the coast to the edge of the desert. | Put each clue in the right part of the country.
Coast and Niger Delta :: mangrove creeks ; oil and gas wells ; the port of Lagos ; fishing villages built on stilts
Forest belt of the south :: cocoa farms of the south-west ; oil palms among the yam fields ; the old Yoruba city of Ibadan
Savanna of the north :: groundnuts and cotton ; herds of cattle ; the old city walls of Kano ; the Hausa language in every market
F Nigeria has changed its shape and its capital. | Place each event beside its date.
1914 @ Northern and Southern Nigeria are joined by Britain
1956 @ Oil is found at Oloibiri, in the Niger Delta
1960 @ Nigeria becomes independent
1967 @ A civil war begins in the south-east
1970 @ The civil war ends
1975 @ Nigeria is among the founders of ECOWAS, in Lagos
1991 @ Abuja officially becomes the capital
1999 @ Elected civilians return to power
X Oil is both a treasure and a problem in the Niger Delta. | Complete the text with the labels.
Oil was found in 1956. It soon became the first [export] of the country, and roads and schools were built with the money.
But many young people left the [farms], and Nigeria began to import much of its food.
In the creeks, leaks from old [pipes] have killed fish and mangrove trees. The gas burnt beside the wells lights up the [night] and dirties the air.
When oil [prices] fall on the world market, the State has less money. So the government wants to support farming, [factories] and services too.
+ snow ; import ~ Nigeria sells crude oil to other countries. ; vineyards ; monks
G Compare Nigeria and Cameroon. | Work out and set the value.
Nigeria 232 million, Cameroon 29 million. How many times as many people? => 8 | 0 20 1
Nigeria: 232 million on 924,000 km². Density, about => 250 per km² | 0 500 10
From independence to the new capital, 1960 to 1991 => 31 years | 0 100 1
Lagos to Abuja 540 km, at 60 km per hour => 9 h | 0 24 1
Out of 100 workers, 36 are in farming. Others => 64 | 0 100 1
= gy3-egypt Egypt and the gift of the Nile
i Egypt is almost all desert. More than nine Egyptians out of ten live in the valley and the delta of the Nile, on about 5 per cent of the land.
i The White Nile comes from the region of Lake Victoria, the Blue Nile from Lake Tana in Ethiopia. They meet at Khartoum.
i The Aswan High Dam, finished in 1970, stores the flood in Lake Nasser. Water is shared with Sudan, Ethiopia and other countries upstream, which is a source of tension.
O Follow the water of the Nile from the heart of Africa to the sea. | Put the places in order, from upstream to downstream.
Lake Victoria, near the Equator > Lake Albert, on the border of Uganda > the great Sudd marshes, in South Sudan > Khartoum, where the Blue Nile joins > Lake Nasser, behind the High Dam > the temples of Luxor > Cairo, at the head of the delta > Alexandria, on the Mediterranean Sea
T The High Dam at Aswan changed the life of the valley. | Put each fact in the right group.
Before the dam :: the river flooded the fields every summer ; the flood left a layer of black mud on the soil ; one harvest a year on much of the land ; a weak flood could mean famine
Benefits of the dam :: water is available in every season ; two or three harvests a year ; electricity for towns and factories ; fishing on Lake Nasser
Problems caused by the dam :: fertile mud settles at the bottom of the lake ; farmers must buy fertilisers ; the sea eats away the coast of the delta ; many Nubian villages had to move
V Eleven countries share the Nile basin. | Complete each sentence.
The White Nile and the Blue Nile meet at [Khartoum].
The Blue Nile rises in the highlands of [Ethiopia].
The triangle of land where the river divides before the sea is its [delta].
The fine mud left by a flood is called [silt].
Bringing water to the fields through canals is [irrigation].
The country at the end of the river depends on those that lie [upstream].
The lake behind the High Dam is Lake [Nasser].
+ Chad ~ Lake Chad has no link with the Nile. ; estuary ~ An estuary is one wide mouth, without branches. ; Ghana ; downstream ~ Downstream means towards the sea.
S Three neighbours talk about the great dam opened in Ethiopia in 2025, on the Blue Nile. | In each sentence, touch the ADVANTAGE.
[Millions of homes will receive electricity], {but the lake took years to fill}.
{Egypt fears a lack of water in dry years}; [Ethiopia can sell power to its neighbours].
[Floods in Sudan should be less violent], {if the countries share their information}.
{No final agreement has been signed}, but [engineers have learned new skills].
{Some families had to leave their land}, while [others found work on the building site].
[The river level is steadier in the dry season], {though less mud reaches the fields}.
`, { classe: { curriculum: "CM-EN", level: "FORM_3" } });
