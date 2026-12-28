import { COVER_IMAGES } from "./covers";

/** Original reading material. Sources support facts; no textbook passage is reproduced. */
export type LibraryQuestion = {
  question: string;
  expected: string;
  evidenceLine: number;
  reveal: string;
  learned: string;
};

export type LibraryTopic = {
  id: string;
  title: string;
  subject: "EVS" | "Science" | "Social Studies" | "Language Arts";
  kind: "lesson" | "story" | "poem";
  /** Portrait cover artwork; the title is live localized text. */
  image?: string;
  summary: string;
  lines: string[];
  /** Five evidence-linked questions are stored; the current coaching flow asks three. */
  questions: LibraryQuestion[];
  sources: string[];
};

export const LIBRARY: LibraryTopic[] = [
  {
    id: "essence-of-life", title: "Essence of Life: Water", subject: "EVS", kind: "lesson",
    image: COVER_IMAGES["essence-of-life"],
    summary: "Water travels through nature, supports living things, and must be used carefully. This lesson follows a drop from the sky to a home and back again.",
    lines: [
      "A drop of rain lands on a school roof. It rolls into a gutter, passes through a pipe, and enters a tank. Another drop falls on the soil and sinks down between tiny spaces in the ground.",
      "Some rainwater flows across the land into ponds and rivers. Some becomes groundwater. A well or hand pump can bring groundwater back to the surface, but the supply needs time and rain to refill.",
      "The Sun warms water in lakes, rivers, and seas. Some of that liquid water changes into an invisible gas called water vapour. This change is evaporation; wet clothes drying in sunlight show the same process.",
      "As water vapour rises, cooler air helps it change into tiny liquid droplets. The droplets gather to form clouds. When they become heavy enough, water falls as rain. This return is part of the water cycle.",
      "Plants take up water through their roots. They use it to stay firm, move nutrients, and make food with sunlight. Animals and people need water too. Our bodies use it to carry materials and keep cool.",
      "Water that looks clear is not always safe to drink. Germs may be too small to see. Families can use a reliable filter or boil water when local health guidance says that is needed, then store it in a clean, covered vessel.",
      "A dripping tap can waste many drops throughout a day. Turning it off while brushing, fixing leaks, and using only the water needed for washing or gardening leaves more for other people and living things.",
      "Rain falling on open soil can soak in and help refill groundwater. Paving every surface makes that harder. Gardens, trees, and safe rainwater collection can help a neighbourhood make better use of rain.",
      "The water cycle keeps water moving, but usable fresh water is not equally available everywhere or at every time. During a dry season, a family may have to walk farther or wait longer to collect it.",
      "That single drop on the roof is part of a much larger journey. We protect the journey when we keep water sources clean, store drinking water safely, and share this essential resource with care.",
    ],
    questions: [
      { question: "Where did the roof's rainwater go?", expected: "Through a gutter and pipe into a tank", evidenceLine: 1, reveal: "The rainwater moved through a gutter and pipe into a tank.", learned: "Your child understood how rainwater can be collected." },
      { question: "What makes liquid water become water vapour?", expected: "Heat from the Sun", evidenceLine: 3, reveal: "The Sun warms liquid water and some of it becomes water vapour.", learned: "Your child understood evaporation." },
      { question: "What happens when cloud droplets become heavy?", expected: "They fall as rain", evidenceLine: 4, reveal: "Heavy cloud droplets fall as rain.", learned: "Your child understood how rain returns water to the land." },
      { question: "Why can clear-looking water still be unsafe?", expected: "It may contain germs too small to see", evidenceLine: 6, reveal: "Clear-looking water may contain germs that are too small to see.", learned: "Your child understood why drinking water needs care." },
      { question: "How can a family save water at home?", expected: "Turn off taps, fix leaks, or use only what is needed", evidenceLine: 7, reveal: "Turning off taps and fixing leaks helps save water.", learned: "Your child understood a practical way to conserve water." },
    ],
    sources: ["https://www.ncert.nic.in/textbook/pdf/gecu107.pdf"],
  },
  {
    id: "amazing-energy", title: "Amazing Energy", subject: "Science", kind: "lesson",
    image: COVER_IMAGES["amazing-energy"],
    summary: "Energy helps things move, light up, and warm up. This lesson compares sources of energy and explains why using it wisely matters.",
    lines: [
      "At sunrise, Tara opens the curtains. Sunlight brightens the room without a lamp. Later, she eats breakfast and walks to school. Her body gets energy from food and uses it to move her muscles.",
      "Energy is the ability to cause change or do work. It appears in many forms. Light helps us see; heat makes things warmer; moving objects have motion energy; and sound travels when something vibrates.",
      "When Tara switches on a fan, electrical energy makes its blades turn. A speaker changes electrical energy into sound. A lamp changes some of it into light and some into heat. Energy can change form.",
      "Electricity is made in several ways. A solar panel uses sunlight. A wind turbine turns when moving air pushes its blades. Flowing water can turn a turbine at a hydroelectric station.",
      "Coal and petroleum are fossil fuels formed over very long periods. Burning them releases energy, but also adds gases and pollution to the air. Once used, these fuels cannot be replaced quickly.",
      "Sunlight and wind are renewed by natural processes. They are often called renewable sources. Yet a solar panel needs sunlight, a wind turbine needs wind, and every power system needs materials and careful planning.",
      "No source of energy is completely without an effect on people or nature. A dam changes a river's flow. Equipment needs land and materials. Comparing sources means asking where energy comes from and what it changes.",
      "Tara's class measures how long a classroom light stays on after everyone leaves. The light serves no one in an empty room. They make a rule: the last person checks lights and fans before leaving.",
      "Saving energy also means using daylight when possible, choosing efficient devices, and repairing equipment that wastes power. These small choices reduce demand and can help families spend less on electricity.",
      "When Tara walks home, she notices the Sun, wind, food, and electricity working in different ways. Energy does not look the same in each place, but understanding its source helps her use it responsibly.",
    ],
    questions: [
      { question: "Where does Tara's body get energy for walking?", expected: "From food", evidenceLine: 1, reveal: "Tara's body gets energy from food.", learned: "Your child understood that food gives the body energy." },
      { question: "What does electrical energy do in a fan?", expected: "It makes the blades turn", evidenceLine: 3, reveal: "Electrical energy makes the fan's blades turn.", learned: "Your child understood that energy can cause motion." },
      { question: "What turns a wind turbine?", expected: "Moving air or wind pushes its blades", evidenceLine: 4, reveal: "Moving air pushes the blades of a wind turbine.", learned: "Your child understood how wind can help make electricity." },
      { question: "Why are fossil fuels not quickly replaced?", expected: "They form over very long periods", evidenceLine: 5, reveal: "Fossil fuels take a very long time to form.", learned: "Your child understood why fossil fuels are limited." },
      { question: "What did Tara's class decide to check before leaving?", expected: "Lights and fans", evidenceLine: 8, reveal: "The class decided to check lights and fans before leaving.", learned: "Your child understood a way to avoid wasting energy." },
    ],
    sources: ["https://www.ncert.nic.in/textbook/pdf/hees101.pdf", "https://ncert.nic.in/textbook/pdf/gees101.pdf"],
  },
  {
    id: "bird-migration", title: "Bird Migration", subject: "EVS", kind: "lesson",
    image: COVER_IMAGES["bird-migration"],
    summary: "Some birds travel between seasonal homes. They need food, safe places to rest, and healthy habitats along the entire route.",
    lines: [
      "One cool morning, Isha sees unfamiliar birds beside the lake. Her grandfather explains that some birds visit only during part of the year. Their long, repeated journey between seasonal homes is called migration.",
      "Birds do not all migrate. Some live in one region throughout the year. Others travel because the seasons change the food, weather, or conditions they need to raise their young.",
      "Before a long flight, many migrating birds eat more and build up energy. A journey can cross fields, mountains, wetlands, and even stretches of sea. Different species follow different routes.",
      "A route used by many migrating birds is called a flyway. Along it, a wetland or lake may be a stopover: a place to rest, drink, and find food before flying onward.",
      "Some birds use the Sun and stars, the shape of the land, or Earth's magnetic field to help them find a direction. Scientists still study how these clues work together during difficult journeys.",
      "A bird may travel to a place with enough food and safer conditions for nesting, then return when the seasons change again. The exact timing and distance depend on its species and habitat.",
      "Migration is risky. Storms can delay a flight. Bright lights can confuse some birds at night. Loss of wetlands removes places where they can rest and feed, and power lines can be dangerous.",
      "Protecting only the nesting place is not enough. Birds also need safe stopovers and seasonal homes. People in different regions may have to work together because a flyway crosses many borders.",
      "At the lake, Isha watches without approaching the birds or feeding them. She records the date and draws what she sees. Over several months, her notes may show when the visitors arrive and leave.",
      "The lake is more than a pretty view. For a travelling bird, it can be a necessary place to recover before the next part of its journey. Caring for habitats helps those journeys continue.",
    ],
    questions: [
      { question: "What is a bird's repeated seasonal journey called?", expected: "Migration", evidenceLine: 1, reveal: "A bird's repeated journey between seasonal homes is called migration.", learned: "Your child understood the meaning of migration." },
      { question: "Why do some birds travel when seasons change?", expected: "Food, weather, or nesting conditions change", evidenceLine: 2, reveal: "Some birds travel because seasons change their food, weather, or nesting conditions.", learned: "Your child understood why some birds migrate." },
      { question: "What is a stopover for a migrating bird?", expected: "A place to rest, drink, and find food", evidenceLine: 4, reveal: "A stopover is a place where a migrating bird can rest and find food.", learned: "Your child understood why wetlands matter along a route." },
      { question: "Name one clue birds may use to find direction.", expected: "The Sun, stars, land, or Earth's magnetic field", evidenceLine: 5, reveal: "Birds may use the Sun, stars, land, or Earth's magnetic field to find direction.", learned: "Your child understood that birds use several navigation clues." },
      { question: "Why is protecting only a nesting place insufficient?", expected: "Birds also need safe stopovers and seasonal homes", evidenceLine: 8, reveal: "Migrating birds also need safe stopovers and seasonal homes.", learned: "Your child understood that migration depends on several habitats." },
    ],
    sources: ["https://www.birdlife.org/migratory-birds/", "https://www.birdlife.org/news/2022/05/14/why-do-birds-migrate-a-tale-of-myths-threats-and-conservation/"],
  },
  {
    id: "our-india", title: "Our India: Political and Cultural Life", subject: "Social Studies", kind: "lesson",
    image: COVER_IMAGES["our-india"],
    summary: "India has varied landscapes and cultures. Its Constitution and different levels of government help people make shared decisions.",
    lines: [
      "A map of India shows mountains, plains, plateaus, deserts, islands, and long coastlines. People live and work in all these regions. Their homes, crops, clothes, and daily routines often reflect the local climate and land.",
      "The Himalayan mountains rise in the north. Wide plains support many farms and cities. The Deccan Plateau covers much of southern India, while the Arabian Sea and the Bay of Bengal border different parts of the coast.",
      "People in India speak many languages and use several writing systems. Festivals, music, food, crafts, and stories vary across communities. These differences are part of a shared country, not a test of who belongs.",
      "India is a Union of States. States and Union Territories are parts of the country, and each has its own places and communities. A map helps us locate them, but borders and administrative details can change over time.",
      "The Constitution is the country's highest legal framework. It explains how government is organised and protects important rights. It also expresses values such as justice, liberty, equality, and fraternity.",
      "Government works at more than one level. The Union government handles matters for the whole country. State governments handle many matters within a state. Local bodies work near people's homes and neighbourhoods.",
      "At the local level, a village panchayat or an urban municipality may help with roads, streetlights, sanitation, and other shared needs. Citizens can raise concerns and ask their representatives how a problem will be addressed.",
      "In a democracy, eligible citizens choose representatives through elections. Representatives debate and make decisions, but people also take part by learning about issues, discussing them respectfully, and following public rules.",
      "Imagine a school exchange between children from Karnataka, Punjab, Tamil Nadu, and Assam. Each child brings a different song or story. They can compare them without saying one language or tradition is better than another.",
      "A political map helps us find states and their neighbours. A cultural map may show languages, festivals, and art, but cultures do not stop sharply at a line. Understanding both maps helps us understand India more fully.",
    ],
    questions: [
      { question: "Name one kind of landscape found in India.", expected: "Mountains, plains, plateaus, deserts, islands, or coastlines", evidenceLine: 1, reveal: "India has mountains, plains, plateaus, deserts, islands, and coastlines.", learned: "Your child understood that India's land is varied." },
      { question: "What is the country's highest legal framework?", expected: "The Constitution", evidenceLine: 5, reveal: "The Constitution is India's highest legal framework.", learned: "Your child understood the Constitution's place in government." },
      { question: "Which level of government works close to neighbourhoods?", expected: "Local government or local bodies", evidenceLine: 6, reveal: "Local bodies work close to people's homes and neighbourhoods.", learned: "Your child understood the role of local government." },
      { question: "What may a village panchayat or municipality help with?", expected: "Roads, streetlights, sanitation, or other local needs", evidenceLine: 7, reveal: "A panchayat or municipality may help with roads, streetlights, and sanitation.", learned: "Your child understood one local public responsibility." },
      { question: "How do eligible citizens choose representatives?", expected: "Through elections", evidenceLine: 8, reveal: "Eligible citizens choose representatives through elections.", learned: "Your child understood a basic part of democracy." },
    ],
    sources: ["https://ncert.nic.in/textbook/pdf/gees101.pdf", "https://ncert.nic.in/textbook/pdf/gees110.pdf"],
  },
  {
    id: "library-lantern", title: "The Library Lantern", subject: "Language Arts", kind: "story",
    image: COVER_IMAGES["library-lantern"],
    summary: "Nila and Kabir save their reading hour during a power cut by sharing a story, asking questions, and helping the whole class join in.",
    lines: [
      "Every Friday, Nila and Kabir visited the small library beside their school. The librarian kept a box of stories written by children. Some pages had careful drawings; others had only words and plenty of space for imagination.",
      "One rainy Friday, the lights went out just as their class arrived. The room was too dim to read the small print. A few children groaned and headed for the door, sure that reading hour was over.",
      "Nila remembered a short story she had read the day before. It was about a boat carrying a letter across a river. She offered to tell it aloud from memory while the class waited for the lights.",
      "Kabir listened and noticed that she had skipped the part about the boatman's promise. He did not interrupt. When Nila paused, he asked, 'What did the boatman promise the writer?'",
      "Nila thought for a moment. The boatman had promised to keep the letter dry, even if it rained. She told the missing part, and the class understood why he had wrapped the letter in a cloth.",
      "The librarian opened the curtains. Grey daylight reached the tables, though the shelves stayed dark. She invited everyone to sit near the window and take turns adding one sentence to a new story.",
      "The first child imagined a lantern on the boat. The second made it shine across the water. A third decided that the light helped the boatman see a fallen branch before the boat struck it.",
      "Soon the children were listening closely. If a sentence did not fit, someone asked a gentle question. They learned that a story needs events that connect: a problem, a choice, and a result.",
      "When the lights returned, nobody rushed to the shelves. Kabir wrote their new story on paper, and Nila drew the lantern by the window. They left both pages in the librarian's box for the next class.",
      "On the way home, Nila said the power cut had changed reading hour, but had not ended it. Kabir agreed. By remembering, listening, and asking, the whole class had become readers and storytellers together.",
    ],
    questions: [
      { question: "Why was the class unable to read the small print?", expected: "The lights went out and the room was dim", evidenceLine: 2, reveal: "The lights went out, so the room was too dim for small print.", learned: "Your child understood the problem at the start of the story." },
      { question: "What did Nila offer to do?", expected: "Tell a story aloud from memory", evidenceLine: 3, reveal: "Nila offered to tell a story aloud from memory.", learned: "Your child understood Nila's first idea." },
      { question: "What had the boatman promised?", expected: "To keep the letter dry", evidenceLine: 5, reveal: "The boatman promised to keep the letter dry.", learned: "Your child understood an important detail in the story." },
      { question: "Where did the librarian ask the children to sit?", expected: "Near the window", evidenceLine: 6, reveal: "The librarian asked the children to sit near the window.", learned: "Your child understood how the class used the daylight." },
      { question: "What three parts did the children learn a story needs?", expected: "A problem, a choice, and a result", evidenceLine: 8, reveal: "The children learned that a story connects a problem, a choice, and a result.", learned: "Your child understood how story events connect." },
    ],
    sources: [],
  },
  {
    id: "song-of-rain", title: "Song of the Rain", subject: "Language Arts", kind: "poem",
    image: COVER_IMAGES["song-of-rain"],
    summary: "An original poem follows rain through a town and ends with the small choices people make to care for water.",
    lines: [
      "The sky folds up its silver sheet,",
      "And rain begins to tap the street.",
      "It drums a roof, it fills a pail,",
      "It paints bright beads along a rail.",
      "A thirsty tree lifts every leaf,",
      "The garden breathes a cool relief.",
      "A narrow stream runs past the square,",
      "A paper boat goes dancing there.",
      "The clouds move on; the drops sink deep,",
      "In quiet soil where roots can keep.",
      "Some water rises with the Sun,",
      "The water cycle is never done.",
      "We close the tap, we mend the leak,",
      "We save the drops that others seek.",
      "The rain has travelled far to be",
      "A gift for you, the tree, and me.",
    ],
    questions: [
      { question: "What does the rain fill in the poem?", expected: "A pail", evidenceLine: 3, reveal: "The rain fills a pail.", learned: "Your child heard a detail from the poem." },
      { question: "What goes dancing along the stream?", expected: "A paper boat", evidenceLine: 8, reveal: "A paper boat goes dancing along the stream.", learned: "Your child followed the poem's moving picture." },
      { question: "Where do some raindrops sink?", expected: "Into the soil", evidenceLine: 9, reveal: "Some raindrops sink into the soil.", learned: "Your child understood where some rainwater goes." },
      { question: "What helps some water rise again?", expected: "The Sun", evidenceLine: 11, reveal: "The Sun helps some water rise again.", learned: "Your child connected the poem to the water cycle." },
      { question: "Name one way the poem says to save water.", expected: "Close the tap or mend a leak", evidenceLine: 13, reveal: "The poem says to close the tap and mend leaks.", learned: "Your child understood the poem's call to care for water." },
    ],
    sources: [],
  },
];

export const findLibraryTopic = (id: string) => LIBRARY.find((topic) => topic.id === id);
