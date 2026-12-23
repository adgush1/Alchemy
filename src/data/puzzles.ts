import type {
  Ingredient,
  LayerColorToken,
  LayerPattern,
  Puzzle,
  PuzzleCategory,
} from '../types/game';
import { EDITIONS_13_TO_22 } from './editions/editions13to22.js';
import { EDITIONS_23_TO_32 } from './editions/editions23to32.js';
import { EDITIONS_33_TO_42 } from './editions/editions33to42.js';
import { EDITIONS_43_TO_52 } from './editions/editions43to52.js';
import { EDITIONS_53_TO_62 } from './editions/editions53to62.js';

export const TOTAL_EDITIONS = 62;
export const ROUNDS_PER_EDITION = 5;
export const EPOCH_DATE_KEY = '2026-12-11';

export const CATEGORY_META: Record<
  PuzzleCategory,
  { label: string; shortLabel: string }
> = {
  food: { label: 'Food & Drink', shortLabel: 'Food' },
  materials: { label: 'Everyday Things', shortLabel: 'Things' },
  earth: { label: 'World & Nature', shortLabel: 'World' },
  money: { label: 'Money & Prices', shortLabel: 'Money' },
  life: { label: 'Daily Life & Body', shortLabel: 'Life' },
};

const MS_PER_DAY = 86_400_000;

interface IngredientInput {
  id: string;
  name: string;
  descriptor: string;
  percentage: number;
  color: LayerColorToken;
  pattern: LayerPattern;
}

function makeIngredients(items: IngredientInput[]): Ingredient[] {
  return items;
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shufflePuzzleIngredients(puzzle: Puzzle): Puzzle {
  const rand = mulberry32(hashSeed(`concoct-order-v1:${puzzle.id}`));
  const items = [...puzzle.ingredients];
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return { ...puzzle, ingredients: items };
}

const RAW_PUZZLES: Puzzle[] = [
  // =========================================================================
  // EDITION 1 (2026-12-01)
  // =========================================================================
  {
    id: 'ed1-nutella',
    title: 'Nutella',
    prompt: "What's actually inside a jar of Nutella?",
    basis: 'By weight',
    category: 'food',
    illustration: 'nutella-jar',
    ingredients: makeIngredients([
      {
        id: 'sugar',
        name: 'Sugar',
        descriptor: 'sweet white sugar',
        percentage: 56,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'palm-oil',
        name: 'Palm Oil',
        descriptor: 'smooth vegetable oil',
        percentage: 19,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'hazelnuts',
        name: 'Hazelnuts',
        descriptor: 'roasted nut paste',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'cocoa-milk',
        name: 'Cocoa & Skim Milk',
        descriptor: 'cocoa powder & milk solids',
        percentage: 12,
        color: 'plum',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'More than half of every jar of Nutella by weight is pure sugar, while hazelnuts—the headline flavor—account for just 13%.',
    source: 'Ferrero Nutritional Disclosure & Hamburg Consumer Center',
  },
  {
    id: 'ed1-14k-gold',
    title: '14-Karat Yellow Gold',
    prompt: 'How much of a 14-karat gold ring is actually pure gold?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'gold-ring',
    ingredients: makeIngredients([
      {
        id: 'gold',
        name: 'Pure Gold',
        descriptor: '14 of 24 parts gold',
        percentage: 58,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'silver',
        name: 'Silver',
        descriptor: 'brightening metal mix',
        percentage: 24,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'copper',
        name: 'Copper',
        descriptor: 'warm color & strength',
        percentage: 18,
        color: 'cinnabar',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Pure 24k gold is too soft for everyday rings, so standard 14k yellow gold mixes 14 parts gold with silver and copper for durability and warm shine.',
    source: 'ASTM B562 & Standard Jewelry Alloy Metallurgy',
  },
  {
    id: 'ed1-world-population',
    title: 'World Population by Continent',
    prompt: "Where do Earth's 8.2 billion people actually live?",
    basis: 'By population',
    category: 'earth',
    illustration: 'people-globe',
    ingredients: makeIngredients([
      {
        id: 'asia',
        name: 'Asia',
        descriptor: 'nearly 4.8 billion people',
        percentage: 59,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'africa',
        name: 'Africa',
        descriptor: 'fastest-growing continent (~1.5B)',
        percentage: 19,
        color: 'amber',
        pattern: 'stripes',
      },
      {
        id: 'americas',
        name: 'The Americas',
        descriptor: 'North, Central & South America',
        percentage: 13,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'europe-oceania',
        name: 'Europe & Oceania',
        descriptor: 'Europe (~9%) & Australia/Pacific (~1%)',
        percentage: 9,
        color: 'cobalt',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Asia and Africa together are home to nearly 4 out of every 5 humans on Earth—while Europe and Oceania combined represent less than 10%.',
    source: 'UN World Population Prospects (2024)',
  },
  {
    id: 'ed1-coffee-latte',
    title: 'A $5 Coffee Shop Latte',
    prompt: 'Where does your $5 actually go when you buy a cafe latte?',
    basis: 'By retail price',
    category: 'money',
    illustration: 'coffee-cup',
    ingredients: makeIngredients([
      {
        id: 'rent-utilities',
        name: 'Rent, Machines & Card Fees',
        descriptor: 'store lease, espresso gear & utilities',
        percentage: 42,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'labor',
        name: 'Barista Labor',
        descriptor: 'wages, payroll tax & prep time',
        percentage: 28,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'cogs',
        name: 'Beans, Milk & Cup',
        descriptor: 'coffee, dairy & takeaway lid',
        percentage: 22,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'profit',
        name: 'Cafe Profit',
        descriptor: 'what the shop keeps at the end',
        percentage: 8,
        color: 'verdigris',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'The espresso beans, steamed milk, and paper cup inside a $5 latte cost only about $1.10; rent, labor, and shop overhead eat up almost everything else.',
    source: 'Specialty Coffee Industry Cost Benchmarks',
  },
  {
    id: 'ed1-human-lifetime',
    title: 'An Average Human Lifetime',
    prompt: 'Across an 80-year life, where do all your hours actually go?',
    basis: 'By lifetime hours',
    category: 'life',
    illustration: 'hourglass',
    ingredients: makeIngredients([
      {
        id: 'sleeping',
        name: 'Sleeping & Resting',
        descriptor: 'roughly 30 years in bed',
        percentage: 38,
        color: 'plum',
        pattern: 'solid',
      },
      {
        id: 'offline-life',
        name: 'Family, Eating, Chores & School',
        descriptor: 'offline free time, meals & childhood',
        percentage: 31,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'screens',
        name: 'Screens (Phones & TV)',
        descriptor: 'nearly 15 years looking at screens',
        percentage: 18,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'working',
        name: 'Working a Job',
        descriptor: 'about 10.5 years on the clock',
        percentage: 13,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Even though work dominates daily stress, childhood, weekends, and retirement mean paid work takes only ~13% of an 80-year life—less time than we spend on screens (~18%).',
    source: 'UN Time-Use Estimates & BLS Lifetime Work Calculations',
  },

  // =========================================================================
  // EDITION 2 (2026-12-02)
  // =========================================================================
  {
    id: 'ed2-pepperoni-pizza',
    title: 'Slice of Pepperoni Pizza',
    prompt: 'Put a slice of pepperoni pizza on a scale—how much is crust vs. cheese and toppings?',
    basis: 'By weight',
    category: 'food',
    illustration: 'pizza-slice',
    ingredients: makeIngredients([
      {
        id: 'crust',
        name: 'Dough & Crust',
        descriptor: 'baked wheat bread base',
        percentage: 52,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'mozzarella',
        name: 'Mozzarella Cheese',
        descriptor: 'melted cheese layer',
        percentage: 25,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'tomato-sauce',
        name: 'Tomato Sauce',
        descriptor: 'seasoned pizza sauce',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'pepperoni',
        name: 'Pepperoni Slices',
        descriptor: 'cured spiced rounds',
        percentage: 10,
        color: 'plum',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'More than half of a standard pepperoni slice’s weight is plain baked bread dough—mozzarella cheese provides another quarter, while pepperoni makes up just 10%.',
    source: 'USDA FoodData Central (14-Inch Hand-Tossed Pizza Slice)',
  },
  {
    id: 'ed2-laptop-computer',
    title: 'A Typical Laptop',
    prompt: 'What is a 3.7-pound laptop actually made of by weight?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'laptop',
    ingredients: makeIngredients([
      {
        id: 'metals',
        name: 'Aluminum, Magnesium & Steel',
        descriptor: 'body frame, hinges & copper pipes',
        percentage: 39,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'battery-chips',
        name: 'Battery & Circuit Boards',
        descriptor: 'lithium battery pack & motherboard',
        percentage: 24,
        color: 'verdigris',
        pattern: 'crosshatch',
      },
      {
        id: 'screen-glass',
        name: 'Display Screen Glass',
        descriptor: 'glass panel & display layers',
        percentage: 19,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'plastics',
        name: 'Plastics & Rubber',
        descriptor: 'keyboard, bezels & feet',
        percentage: 18,
        color: 'plum',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Even a plastic-bodied laptop gets nearly 40% of its weight from hidden internal magnesium, steel, and copper frames—and almost a fifth from its glass screen.',
    source: 'HP Notebook Lifecycle Assessment & Material Teardowns',
  },
  {
    id: 'ed2-habitable-land',
    title: "Earth's Habitable Land",
    prompt: 'Leaving out oceans, ice, and deserts, what covers Earth’s livable land?',
    basis: 'By land area',
    category: 'earth',
    illustration: 'tree-leaf',
    ingredients: makeIngredients([
      {
        id: 'agriculture',
        name: 'Farms & Livestock Pasture',
        descriptor: 'grazing land (35%) & crops (11%)',
        percentage: 46,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'forests',
        name: 'Forests',
        descriptor: 'rainforests, pinewoods & woodlands',
        percentage: 37,
        color: 'verdigris',
        pattern: 'crosshatch',
      },
      {
        id: 'shrubland',
        name: 'Wild Grasslands & Shrubs',
        descriptor: 'savannas & natural plains',
        percentage: 15,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'urban-freshwater',
        name: 'Cities, Roads & Lakes',
        descriptor: 'all towns (~1%) plus rivers & lakes',
        percentage: 2,
        color: 'slate',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Every city, suburb, highway, and town on Earth covers only about 1% of habitable land—while farming and livestock pastures occupy nearly half.',
    source: 'UN FAO & Our World in Data Global Land Use',
  },
  {
    id: 'ed2-us-federal-budget',
    title: 'US Federal Budget',
    prompt: 'Where does every dollar of US federal government spending go?',
    basis: 'By federal outlays',
    category: 'money',
    illustration: 'tax-ledger',
    ingredients: makeIngredients([
      {
        id: 'mandatory',
        name: 'Social Security & Healthcare',
        descriptor: 'Social Security, Medicare & Medicaid',
        percentage: 61,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'discretionary',
        name: 'Defense, Schools & Agencies',
        descriptor: 'military, highways, science & parks',
        percentage: 26,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'net-interest',
        name: 'Interest on National Debt',
        descriptor: 'interest paid on US borrowing',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Out of $6.75 trillion in annual US federal spending, automatic Social Security and healthcare programs take 61%—while debt interest alone hit 13%, rivaling defense.',
    source: 'Congressional Budget Office (CBO) FY 2024 Summary',
  },
  {
    id: 'ed2-sleep-stages',
    title: "Stages of a Night's Sleep",
    prompt: 'During an 8-hour night in bed, how long do you actually spend dreaming vs. in deep sleep?',
    basis: 'By night of sleep',
    category: 'life',
    illustration: 'sleep-moon',
    ingredients: makeIngredients([
      {
        id: 'light-sleep',
        name: 'Light Sleep',
        descriptor: 'transitional & middle sleep stages',
        percentage: 55,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'rem-sleep',
        name: 'REM Dream Sleep',
        descriptor: 'vivid dreaming & memory sorting',
        percentage: 22,
        color: 'plum',
        pattern: 'stripes',
      },
      {
        id: 'deep-sleep',
        name: 'Deep Restorative Sleep',
        descriptor: 'physical recovery & tissue repair',
        percentage: 18,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'awake',
        name: 'Brief Awakenings',
        descriptor: 'short micro-arousals you forget',
        percentage: 5,
        color: 'amber',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'You spend more than half of every healthy night in light sleep, while physically restorative deep sleep takes up less than a fifth—mostly before 3 a.m.',
    source: 'National Sleep Foundation & Sleep Study Benchmarks',
  },

  // =========================================================================
  // EDITION 3 (2026-12-03)
  // =========================================================================
  {
    id: 'ed3-watermelon',
    title: 'Fresh Watermelon',
    prompt: 'What is a juicy slice of red watermelon actually made of?',
    basis: 'By weight',
    category: 'food',
    illustration: 'watermelon',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'natural fruit juice & moisture',
        percentage: 91,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'natural-sugar',
        name: 'Natural Fruit Sugar',
        descriptor: 'sweetness (fructose, glucose & sucrose)',
        percentage: 6,
        color: 'cinnabar',
        pattern: 'dots',
      },
      {
        id: 'fiber-pulp',
        name: 'Fiber, Pulp & Vitamins',
        descriptor: 'crisp cell walls & plant nutrients',
        percentage: 3,
        color: 'verdigris',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Watermelon truly earns its name: 91% of the crisp red flesh is pure water, with just 6% natural sugar giving it that sweet summer flavor.',
    source: 'USDA FoodData Central (Watermelon, Raw)',
  },
  {
    id: 'ed3-car-tire',
    title: 'A Car Tire',
    prompt: 'How much of a black car tire is actually rubber?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'car',
    ingredients: makeIngredients([
      {
        id: 'rubber',
        name: 'Natural & Synthetic Rubber',
        descriptor: 'tree latex & man-made rubber',
        percentage: 41,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'carbon-black',
        name: 'Black Soot (Carbon Black)',
        descriptor: 'toughness booster & UV shield',
        percentage: 28,
        color: 'plum',
        pattern: 'stipple',
      },
      {
        id: 'cords-oils',
        name: 'Fabric Cords, Silica & Oils',
        descriptor: 'polyester belts & softeners',
        percentage: 17,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'steel',
        name: 'Steel Wire Belts',
        descriptor: 'woven metal tread & rim wires',
        percentage: 14,
        color: 'cobalt',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Rubber makes up less than half of a car tire’s weight; over a quarter is fine black soot (carbon black) mixed in to stop tread wear—which is why tires are black.',
    source: 'U.S. Tire Manufacturers Association (USTMA)',
  },
  {
    id: 'ed3-greenhouse-gases',
    title: 'Global Greenhouse Gases',
    prompt: 'Which human activities actually cause global greenhouse gas emissions?',
    basis: 'By emissions share',
    category: 'earth',
    illustration: 'earth-globe',
    ingredients: makeIngredients([
      {
        id: 'energy',
        name: 'Power, Heating & Transport',
        descriptor: 'electricity, cars, trucks & factory fuel',
        percentage: 73,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'agriculture',
        name: 'Farming & Deforestation',
        descriptor: 'livestock, crops & cleared forests',
        percentage: 19,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'industry-chem',
        name: 'Cement & Chemical Reactions',
        descriptor: 'direct fumes from making cement & steel',
        percentage: 5,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'waste',
        name: 'Landfills & Wastewater',
        descriptor: 'methane from rotting trash & sewage',
        percentage: 3,
        color: 'amber',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Burning fuel for electricity, heat, and transport drives nearly three-quarters of global emissions, while farming and land use contribute almost one-fifth.',
    source: 'Our World in Data & World Resources Institute',
  },
  {
    id: 'ed3-spotify-dollar',
    title: 'A Spotify Streaming Dollar',
    prompt: 'When you stream music on Spotify, who actually gets the money?',
    basis: 'By revenue share',
    category: 'money',
    illustration: 'headphone',
    ingredients: makeIngredients([
      {
        id: 'labels-artists',
        name: 'Record Labels & Artists',
        descriptor: 'owners of the recorded track',
        percentage: 58,
        color: 'plum',
        pattern: 'solid',
      },
      {
        id: 'spotify',
        name: 'Spotify Platform',
        descriptor: 'app servers, staff & operations',
        percentage: 30,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'songwriters',
        name: 'Songwriters & Publishers',
        descriptor: 'melody & lyric writing royalties',
        percentage: 12,
        color: 'ochre',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Roughly 70 cents of every streaming dollar leaves Spotify as royalties—split nearly 5-to-1 between the recording owner (often a label) and the songwriter.',
    source: 'Spotify Loud & Clear Royalty Report',
  },
  {
    id: 'ed3-chicken-egg',
    title: 'Whole Chicken Egg',
    prompt: 'Crack open a whole egg—how much of its weight is white, yolk, and shell?',
    basis: 'By weight',
    category: 'life',
    illustration: 'egg',
    ingredients: makeIngredients([
      {
        id: 'egg-white',
        name: 'Egg White',
        descriptor: 'mostly water & clear protein',
        percentage: 58,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'yolk',
        name: 'Egg Yolk',
        descriptor: 'rich yellow fats & vitamins',
        percentage: 31,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'shell',
        name: 'Shell & Membrane',
        descriptor: 'hard chalky calcium shell',
        percentage: 11,
        color: 'ochre',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'More than a tenth of a whole egg’s weight is its hard shell, which has roughly 7,000 tiny invisible pores so a developing chick could breathe.',
    source: 'USDA Agricultural Research Service & Poultry Science Data',
  },

  // =========================================================================
  // EDITION 4 (2026-12-04)
  // =========================================================================
  {
    id: 'ed4-french-fries',
    title: 'Order of French Fries',
    prompt: 'When potatoes hit the deep fryer, what ends up inside a serving of fries?',
    basis: 'By weight',
    category: 'food',
    illustration: 'fries',
    ingredients: makeIngredients([
      {
        id: 'potato-starch',
        name: 'Potato Starch & Fiber',
        descriptor: 'fluffy potato carbs',
        percentage: 43,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'moisture trapped inside the fry',
        percentage: 38,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'frying-oil',
        name: 'Frying Oil (Fat)',
        descriptor: 'oil soaked into the crispy crust',
        percentage: 15,
        color: 'amber',
        pattern: 'stripes',
      },
      {
        id: 'protein-salt',
        name: 'Protein & Salt',
        descriptor: 'natural potato protein & seasoning',
        percentage: 4,
        color: 'cinnabar',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'A raw potato is 79% water, but deep-frying boils half that moisture out and replaces it with 15% cooking oil—while leaving fries still nearly 40% water inside.',
    source: 'USDA FoodData Central (Restaurant French Fries)',
  },
  {
    id: 'ed4-window-glass',
    title: 'Clear Window Glass',
    prompt: 'What everyday ingredients get melted together to make clear window glass?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'lightbulb',
    ingredients: makeIngredients([
      {
        id: 'silica-sand',
        name: 'Silica Sand',
        descriptor: 'clean melted quartz sand',
        percentage: 72,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'soda-ash',
        name: 'Soda Ash',
        descriptor: 'lowers the melting temperature',
        percentage: 14,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'limestone',
        name: 'Limestone',
        descriptor: 'keeps glass from dissolving in rain',
        percentage: 9,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'alumina-magnesia',
        name: 'Magnesia & Clay Minerals',
        descriptor: 'added strength & clarity',
        percentage: 5,
        color: 'verdigris',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'About 90% of all glass ever made—from windows to mason jars—is almost three-quarters melted beach sand, mixed with soda ash so furnaces can melt it.',
    source: 'Corning Museum of Glass & Float Glass Standards',
  },
  {
    id: 'ed4-plastic-fate',
    title: 'Where Discarded Plastic Goes',
    prompt: 'Out of all the plastic thrown away worldwide, how much actually gets recycled?',
    basis: 'By plastic waste weight',
    category: 'earth',
    illustration: 'trash-bin',
    ingredients: makeIngredients([
      {
        id: 'landfilled',
        name: 'Buried in Landfills',
        descriptor: 'dumped in lined or open landfills',
        percentage: 50,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'mismanaged',
        name: 'Littered & Uncollected',
        descriptor: 'leaked into rivers, oceans & open pits',
        percentage: 22,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
      {
        id: 'incinerated',
        name: 'Burned (Incinerated)',
        descriptor: 'burned in waste-to-energy plants',
        percentage: 19,
        color: 'amber',
        pattern: 'stripes',
      },
      {
        id: 'recycled',
        name: 'Successfully Recycled',
        descriptor: 'turned back into usable plastic',
        percentage: 9,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Globally, half of all plastic waste ends up in landfills and more than a fifth leaks into the environment—while only 9% is actually recycled into new plastic.',
    source: 'OECD Global Plastics Outlook',
  },
  {
    id: 'ed4-blue-jeans',
    title: 'A $75 Pair of Blue Jeans',
    prompt: 'When you buy $75 jeans at a store, how much goes to fabric and sewing vs. markup?',
    basis: 'By retail price',
    category: 'money',
    illustration: 'jeans',
    ingredients: makeIngredients([
      {
        id: 'store-markup',
        name: 'Retail Store Markup',
        descriptor: 'store rent, staff, discounts & profit',
        percentage: 50,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'brand-overhead',
        name: 'Brand Design & Marketing',
        descriptor: 'ads, design, HQ & brand profit',
        percentage: 22,
        color: 'plum',
        pattern: 'stripes',
      },
      {
        id: 'fabric-trims',
        name: 'Denim, Zipper & Stone-Wash',
        descriptor: 'cloth, metal rivets & distressing',
        percentage: 21,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'sewing-shipping',
        name: 'Sewing Labor & Ocean Freight',
        descriptor: 'factory assembly & cargo shipping',
        percentage: 7,
        color: 'ochre',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'On a $75 pair of mass-market jeans, sewing the garment and shipping it across the ocean often costs around $5 total—half of the tag pays the retail store.',
    source: 'Apparel Manufacturing & Retail Margin Benchmarks',
  },
  {
    id: 'ed4-human-brain',
    title: 'Adult Human Brain',
    prompt: 'What is the three-pound brain inside your skull actually made of?',
    basis: 'By weight',
    category: 'life',
    illustration: 'sleep-moon',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'fluid inside and around brain cells',
        percentage: 78,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'brain-fats',
        name: 'Brain Fats',
        descriptor: 'nerve insulation & cell walls',
        percentage: 11,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'proteins',
        name: 'Proteins',
        descriptor: 'brain structure & signaling tools',
        percentage: 8,
        color: 'plum',
        pattern: 'stripes',
      },
      {
        id: 'sugars-salts',
        name: 'Sugars & Salts',
        descriptor: 'fuel & nerve-firing electrolytes',
        percentage: 3,
        color: 'verdigris',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'A fresh human brain is nearly 80% water; dry that water away, and more than half of what remains is pure fat—making the brain the fattiest organ in your body.',
    source: 'McIlwain & Bachelard, Biochemistry of the Nervous System',
  },

  // =========================================================================
  // EDITION 5 (2026-12-05)
  // =========================================================================
  {
    id: 'ed5-peanut-butter',
    title: 'Natural Peanut Butter',
    prompt: 'In a jar of natural peanut butter, how much is oil and fat vs. protein?',
    basis: 'By weight',
    category: 'food',
    illustration: 'peanut-jar',
    ingredients: makeIngredients([
      {
        id: 'fat',
        name: 'Peanut Oil & Fat',
        descriptor: 'natural plant oils',
        percentage: 50,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'protein',
        name: 'Protein',
        descriptor: 'plant protein from roasted peanuts',
        percentage: 25,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'carbs-fiber',
        name: 'Carbs & Fiber',
        descriptor: 'starch, natural sugars & fiber',
        percentage: 20,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'water-minerals',
        name: 'Water & Minerals',
        descriptor: 'trace moisture & natural salts',
        percentage: 5,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Peanuts are technically beans that grow underground—and exactly half of every spoonful of natural peanut butter is oil suspended in ground protein and fiber.',
    source: 'USDA FoodData Central (Smooth Peanut Butter)',
  },
  {
    id: 'ed5-wooden-pencil',
    title: 'A Standard #2 Pencil',
    prompt: 'Hold a yellow #2 pencil—how much of its weight is wood, eraser, metal, and lead?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'book',
    ingredients: makeIngredients([
      {
        id: 'cedar-wood',
        name: 'Cedar Wood Body',
        descriptor: 'painted wooden barrel',
        percentage: 65,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'ferrule',
        name: 'Metal Eraser Band',
        descriptor: 'aluminum or brass crimp collar',
        percentage: 17,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'eraser',
        name: 'Rubber Eraser',
        descriptor: 'pink synthetic rubber plug',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'dots',
      },
      {
        id: 'graphite-core',
        name: 'Graphite & Clay Core',
        descriptor: 'thin writing "lead" inside',
        percentage: 5,
        color: 'plum',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Even though the tiny metal collar holding the eraser looks insignificant, metal is so dense that it weighs more than the eraser—and over 3 times more than the graphite core.',
    source: 'Pencil Manufacturing & Component Weight Specs',
  },
  {
    id: 'ed5-garden-soil',
    title: 'Healthy Garden Soil',
    prompt: 'Grab a handful of rich garden soil—how much is dirt vs. water and empty air?',
    basis: 'By volume',
    category: 'earth',
    illustration: 'tree-leaf',
    ingredients: makeIngredients([
      {
        id: 'minerals',
        name: 'Sand, Silt & Clay',
        descriptor: 'tiny crushed rock particles',
        percentage: 45,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'water',
        name: 'Soil Water',
        descriptor: 'moisture clinging around grains',
        percentage: 25,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'air',
        name: 'Trapped Air Spaces',
        descriptor: 'tiny breathing pockets for roots',
        percentage: 25,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'organic-matter',
        name: 'Compost & Roots',
        descriptor: 'dark decaying leaves & microbes',
        percentage: 5,
        color: 'plum',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Half of healthy garden soil is completely empty space filled with air and water; the rich dark compost that makes soil fertile is only 5%.',
    source: 'USDA Natural Resources Conservation Service',
  },
  {
    id: 'ed5-paperback-book',
    title: 'A $17 Paperback Book',
    prompt: 'When you buy a $17 paperback, how much goes to the author and printer vs. stores?',
    basis: 'By cover price',
    category: 'money',
    illustration: 'book',
    ingredients: makeIngredients([
      {
        id: 'bookstore',
        name: 'Bookstore Cut',
        descriptor: 'retail shelf space, staff & shipping',
        percentage: 40,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'publisher',
        name: 'Publisher & Warehousing',
        descriptor: 'editing, cover design, marketing & profit',
        percentage: 40,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'printing',
        name: 'Paper & Printing',
        descriptor: 'ink, paper & binding press run',
        percentage: 10,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'author',
        name: 'Author Royalty',
        descriptor: 'the writer’s cut per book sold',
        percentage: 10,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Printing the physical book costs roughly the same (~$1.70) as the author earns in royalties, while the bookstore and publisher split the other 80%.',
    source: 'Traditional Trade Publishing Economics (BookNet / Authors Guild)',
  },
  {
    id: 'ed5-indoor-water',
    title: 'Home Indoor Water Use',
    prompt: 'Where does all the tap water used inside an average household actually go?',
    basis: 'By gallons used',
    category: 'life',
    illustration: 'water-drop',
    ingredients: makeIngredients([
      {
        id: 'showers-faucets',
        name: 'Showers, Baths & Faucets',
        descriptor: 'bathroom sinks, tubs & showerheads',
        percentage: 42,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'toilets',
        name: 'Toilets',
        descriptor: 'single biggest indoor fixture use',
        percentage: 27,
        color: 'slate',
        pattern: 'stripes',
      },
      {
        id: 'laundry-dishes',
        name: 'Laundry & Dishwashers',
        descriptor: 'washing machines (~17%) & dishwashers',
        percentage: 19,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'leaks',
        name: 'Hidden Plumbing Leaks',
        descriptor: 'dripping faucets & running toilets',
        percentage: 12,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Hidden household leaks—like a silently running toilet flapper—waste around 12% of an average home’s indoor water, nearly 10,000 gallons a year.',
    source: 'US EPA WaterSense Residential End Uses Study',
  },

  // =========================================================================
  // EDITION 6 (2026-12-06)
  // =========================================================================
  {
    id: 'ed6-milk-chocolate',
    title: 'Classic Milk Chocolate',
    prompt: 'Break off a square of milk chocolate—how much is real cocoa vs. sugar and dairy?',
    basis: 'By weight',
    category: 'food',
    illustration: 'chocolate-bar',
    ingredients: makeIngredients([
      {
        id: 'sugar',
        name: 'Cane Sugar',
        descriptor: 'finely ground sweet sugar',
        percentage: 45,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'milk-powder',
        name: 'Dried Whole Milk',
        descriptor: 'milk powder & dairy fat',
        percentage: 20,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'cocoa-butter',
        name: 'Added Cocoa Butter',
        descriptor: 'smooth melt-in-your-mouth fat',
        percentage: 20,
        color: 'amber',
        pattern: 'stipple',
      },
      {
        id: 'roasted-cocoa',
        name: 'Roasted Cocoa Mass',
        descriptor: 'ground dark cacao beans',
        percentage: 15,
        color: 'plum',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'In a standard milk chocolate bar, roasted dark cacao beans make up only ~15%—the rest is sugar, dried milk, and cocoa butter tuned to melt right at body heat.',
    source: 'FDA Standard of Identity (21 CFR 163) & Confectionery Data',
  },
  {
    id: 'ed6-concrete',
    title: 'A Concrete Sidewalk',
    prompt: 'What gets mixed together to pour a solid concrete sidewalk or driveway?',
    basis: 'By volume',
    category: 'materials',
    illustration: 'house-budget',
    ingredients: makeIngredients([
      {
        id: 'gravel',
        name: 'Crushed Gravel',
        descriptor: 'heavy stones for bulk & strength',
        percentage: 41,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'sand',
        name: 'Fine Sand',
        descriptor: 'fills gaps between gravel stones',
        percentage: 27,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'triggers hardening & lets mix pour',
        percentage: 18,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'cement',
        name: 'Cement Powder',
        descriptor: 'gray powder glue that binds rocks',
        percentage: 14,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'People often say "cement sidewalk," yet cement powder is just 14% of concrete—its sole job is to react with water and glue together cheap gravel and sand.',
    source: 'Portland Cement Association (PCA) Mix Design Manual',
  },
  {
    id: 'ed6-oil-demand',
    title: 'Where World Oil Goes',
    prompt: 'Out of every barrel of oil pumped worldwide, how much fuels cars vs. planes and plastics?',
    basis: 'By barrels consumed',
    category: 'earth',
    illustration: 'airplane',
    ingredients: makeIngredients([
      {
        id: 'road-transport',
        name: 'Cars, Trucks & Buses',
        descriptor: 'gasoline & diesel on highways',
        percentage: 45,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'heating-industry',
        name: 'Heating, Farms & Industry',
        descriptor: 'tractors, buildings & power',
        percentage: 30,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'plastics',
        name: 'Plastics & Chemicals',
        descriptor: 'raw oil turned into plastic goods',
        percentage: 16,
        color: 'plum',
        pattern: 'dots',
      },
      {
        id: 'planes-ships',
        name: 'Airplanes & Cargo Ships',
        descriptor: 'jet fuel & ocean shipping fuel',
        percentage: 9,
        color: 'cobalt',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Nearly half of all global oil goes straight into road vehicles, while about 1 in every 6 barrels isn’t burned at all—it gets turned into plastics and chemicals.',
    source: 'International Energy Agency (IEA) Oil Market Report',
  },
  {
    id: 'ed6-airline-ticket',
    title: 'US Domestic Airline Ticket',
    prompt: 'When you buy a $400 plane ticket, where does your fare actually go?',
    basis: 'By ticket price',
    category: 'money',
    illustration: 'ticket',
    ingredients: makeIngredients([
      {
        id: 'labor',
        name: 'Pilots, Crew & Staff',
        descriptor: 'flight crew, mechanics & gate agents',
        percentage: 32,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'planes-gates',
        name: 'Planes, Gates & Maintenance',
        descriptor: 'jet leases, airport gates & repairs',
        percentage: 30,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'jet-fuel',
        name: 'Jet Fuel',
        descriptor: 'aviation fuel burned in flight',
        percentage: 23,
        color: 'amber',
        pattern: 'stripes',
      },
      {
        id: 'taxes-profit',
        name: 'Taxes, Fees & Airline Profit',
        descriptor: 'airport taxes plus ~4% airline profit',
        percentage: 15,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'On a $400 US domestic flight, federal taxes and airport fees often exceed the airline’s entire net profit of around $15–$20 per passenger.',
    source: 'Airlines for America (A4A) & US Dept. of Transportation',
  },
  {
    id: 'ed6-human-body-weight',
    title: 'Adult Human Body',
    prompt: "Step on a bathroom scale—what actually makes up an average adult's body weight?",
    basis: 'By body weight',
    category: 'life',
    illustration: 'hourglass',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'inside blood, organs & cells',
        percentage: 60,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'body-fat',
        name: 'Body Fat',
        descriptor: 'stored energy & protective padding',
        percentage: 18,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'protein',
        name: 'Muscle & Protein',
        descriptor: 'muscles, skin & organs',
        percentage: 17,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'minerals',
        name: 'Bone & Body Minerals',
        descriptor: 'skeleton calcium & body salts',
        percentage: 5,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'A healthy adult carries nearly equal weights of protein (~17%) and body fat (~18%), floated inside 60% water—while your entire skeleton’s minerals weigh just 5%.',
    source: 'Clinical 4-Component Body Composition Reference',
  },

  // =========================================================================
  // EDITION 7 (2026-12-07)
  // =========================================================================
  {
    id: 'ed7-avocado',
    title: 'Hass Avocado',
    prompt: 'Scoop out a ripe avocado—how much is water vs. healthy fats and fiber?',
    basis: 'By weight',
    category: 'food',
    illustration: 'avocado',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'fresh fruit moisture',
        percentage: 73,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'fats',
        name: 'Healthy Plant Fats',
        descriptor: 'creamy heart-healthy fruit oils',
        percentage: 15,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'fiber-carbs',
        name: 'Dietary Fiber & Carbs',
        descriptor: 'mostly filling plant fiber',
        percentage: 9,
        color: 'ochre',
        pattern: 'stripes',
      },
      {
        id: 'protein-minerals',
        name: 'Protein & Potassium',
        descriptor: 'plant protein & natural minerals',
        percentage: 3,
        color: 'amber',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Unlike sweet fruits packed with sugar, avocados are nearly sugar-free—instead packing 15% creamy plant fat and 9% fiber into a surprisingly watery 73% fruit.',
    source: 'USDA FoodData Central (Avocados, Raw)',
  },
  {
    id: 'ed7-golf-ball',
    title: 'A Modern Golf Ball',
    prompt: 'Slice a modern golf ball in half—what are its internal layers made of by weight?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'golf-ball',
    ingredients: makeIngredients([
      {
        id: 'rubber-core',
        name: 'Bouncy Rubber Core',
        descriptor: 'solid high-bounce synthetic rubber',
        percentage: 70,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'mantle',
        name: 'Hard Plastic Mantle',
        descriptor: 'stiff middle shell controlling spin',
        percentage: 18,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'cover',
        name: 'Dimpled Outer Cover',
        descriptor: 'thin tough urethane or plastic skin',
        percentage: 12,
        color: 'slate',
        pattern: 'dots',
      },
    ]),
    labNote:
      'A regulation 1.62-ounce golf ball gets 70% of its weight from a dense synthetic rubber core—the dimpled outer skin that catches the air is only about 12%.',
    source: 'USGA Equipment Specs & Tour Golf Ball Teardowns',
  },
  {
    id: 'ed7-global-electricity',
    title: 'World Electricity Mix',
    prompt: 'How is all the electricity powering the world today actually generated?',
    basis: 'By electricity generated',
    category: 'earth',
    illustration: 'lightbulb',
    ingredients: makeIngredients([
      {
        id: 'coal',
        name: 'Coal',
        descriptor: 'still the #1 global power source',
        percentage: 34,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'renewables',
        name: 'Solar, Wind & Hydro',
        descriptor: 'dams (14%), wind (8%), solar (7%) & bio',
        percentage: 32,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'natural-gas',
        name: 'Natural Gas',
        descriptor: 'gas-fired power plants',
        percentage: 22,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'nuclear-oil',
        name: 'Nuclear & Oil',
        descriptor: 'nuclear fission (9%) & oil (3%)',
        percentage: 12,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Clean renewables now generate nearly a third of all electricity on Earth—overtaking natural gas worldwide, though coal still holds the top spot at 34%.',
    source: 'Ember Global Electricity Review (2024 / 2025)',
  },
  {
    id: 'ed7-wedding-budget',
    title: 'Average US Wedding Budget',
    prompt: 'Where does all the money go in an average American wedding?',
    basis: 'By total cost',
    category: 'money',
    illustration: 'wedding-rings',
    ingredients: makeIngredients([
      {
        id: 'venue-rentals',
        name: 'Venue & Rentals',
        descriptor: 'location fee, tables, chairs & tents',
        percentage: 29,
        color: 'plum',
        pattern: 'solid',
      },
      {
        id: 'catering-drinks',
        name: 'Food, Drinks & Cake',
        descriptor: 'dinner service, bar & wedding cake',
        percentage: 24,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'photo-music',
        name: 'Photos, Video & DJ/Band',
        descriptor: 'photographer, videographer & music',
        percentage: 16,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'flowers-attire-rings',
        name: 'Flowers, Outfits, Rings & Planner',
        descriptor: 'decor, dresses, suits, bands & rides',
        percentage: 31,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Just locking down the venue, tables, food, and drinks consumes more than half of the average US wedding budget—before a single flower or dress is bought.',
    source: 'The Knot Real Weddings Study',
  },
  {
    id: 'ed7-human-bone',
    title: 'Living Human Bone',
    prompt: 'Bones feel rock-solid, but how much is hard mineral vs. flexible protein and water?',
    basis: 'By weight',
    category: 'life',
    illustration: 'egg',
    ingredients: makeIngredients([
      {
        id: 'mineral',
        name: 'Calcium Bone Mineral',
        descriptor: 'hard chalky calcium crystals',
        percentage: 63,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'collagen',
        name: 'Flexible Collagen Protein',
        descriptor: 'bendy protein mesh inside bone',
        percentage: 25,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'shock-absorbing bone fluid',
        percentage: 12,
        color: 'cobalt',
        pattern: 'solid',
      },
    ]),
    labNote:
      'Living bone works like reinforced concrete: hard calcium mineral handles weight, while a quarter-weight weave of flexible collagen keeps bones from snapping like chalk.',
    source: 'National Institutes of Health (NIH) Bone Biology Reference',
  },

  // =========================================================================
  // EDITION 8 (2026-12-08)
  // =========================================================================
  {
    id: 'ed8-cows-milk',
    title: "Whole Cow's Milk",
    prompt: 'Pour a tall glass of whole milk—how much is actually water vs. cream and sugar?',
    basis: 'By weight',
    category: 'food',
    illustration: 'milk-carton',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'liquid milk base',
        percentage: 88,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'lactose',
        name: 'Natural Milk Sugar',
        descriptor: 'mildly sweet lactose',
        percentage: 5,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'milk-fat',
        name: 'Cream & Milk Fat',
        descriptor: 'butterfat droplets',
        percentage: 4,
        color: 'amber',
        pattern: 'stipple',
      },
      {
        id: 'protein-calcium',
        name: 'Protein & Calcium',
        descriptor: 'milk proteins & bone minerals',
        percentage: 3,
        color: 'plum',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Whole milk is 88% clear water—tiny suspended protein and fat droplets scatter every color of light equally, turning the liquid bright opaque white.',
    source: 'USDA FoodData Central (Whole Milk, 3.25% Fat)',
  },
  {
    id: 'ed8-smartphone',
    title: 'A Typical Smartphone',
    prompt: 'What is a 7-ounce pocket smartphone physically made of by weight?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'smartphone',
    ingredients: makeIngredients([
      {
        id: 'plastics',
        name: 'Plastics & Adhesives',
        descriptor: 'internal frames, glue & speaker parts',
        percentage: 37,
        color: 'plum',
        pattern: 'dots',
      },
      {
        id: 'metals',
        name: 'Aluminum, Steel & Copper',
        descriptor: 'outer rails, screws & wiring',
        percentage: 32,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'glass',
        name: 'Screen Glass & Ceramics',
        descriptor: 'tough front glass & camera lenses',
        percentage: 20,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'battery-chips',
        name: 'Battery & Microchips',
        descriptor: 'lithium battery cell & silicon chips',
        percentage: 11,
        color: 'verdigris',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'A single smartphone contains traces of roughly 60 elements, yet everyday plastics and structural metals still account for over two-thirds of its weight.',
    source: 'Malvern Panalytical & Smartphone Material Teardowns',
  },
  {
    id: 'ed8-ocean-basins',
    title: "World's Five Oceans",
    prompt: 'How is Earth’s ocean water divided between the Pacific, Atlantic, Indian, and polar seas?',
    basis: 'By surface area',
    category: 'earth',
    illustration: 'earth-globe',
    ingredients: makeIngredients([
      {
        id: 'pacific',
        name: 'Pacific Ocean',
        descriptor: 'wider than all continents combined',
        percentage: 45,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'atlantic',
        name: 'Atlantic Ocean',
        descriptor: 'separates Americas from Europe/Africa',
        percentage: 22,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'indian',
        name: 'Indian Ocean',
        descriptor: 'warm southern ocean basin',
        percentage: 20,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'polar-oceans',
        name: 'Southern & Arctic Oceans',
        descriptor: 'Antarctic (10%) & Arctic (3%) seas',
        percentage: 13,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'The Pacific Ocean alone holds 45% of all ocean surface area—larger than the Atlantic and Indian oceans put together.',
    source: 'National Oceanic and Atmospheric Administration (NOAA)',
  },
  {
    id: 'ed8-restaurant-dollar',
    title: 'Average Restaurant Dollar',
    prompt: 'When you pay $20 for a sit-down meal, how much goes to food vs. staff, rent, and profit?',
    basis: 'By gross sales',
    category: 'money',
    illustration: 'burger',
    ingredients: makeIngredients([
      {
        id: 'food-bev',
        name: 'Ingredients & Drinks',
        descriptor: 'wholesale groceries, meat & beverages',
        percentage: 33,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'labor',
        name: 'Kitchen & Server Payroll',
        descriptor: 'cooks, servers, dishwashers & benefits',
        percentage: 33,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'overhead',
        name: 'Rent, Utilities & Supplies',
        descriptor: 'lease, electricity, insurance & napkins',
        percentage: 28,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'profit',
        name: 'Restaurant Profit',
        descriptor: 'thin pre-tax owner margin',
        percentage: 6,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Restaurants live by a rough "rule of thirds": one-third for ingredients, one-third for payroll, and almost one-third for rent and bills—leaving just ~6 cents of profit per dollar.',
    source: 'National Restaurant Association Industry Operations Report',
  },
  {
    id: 'ed8-exhaled-breath',
    title: 'A Single Exhaled Breath',
    prompt: 'Every time you breathe out, how much of that air is nitrogen, leftover oxygen, and CO₂?',
    basis: 'By volume',
    category: 'life',
    illustration: 'sleep-moon',
    ingredients: makeIngredients([
      {
        id: 'nitrogen',
        name: 'Nitrogen',
        descriptor: 'inert air gas breathed in & right back out',
        percentage: 75,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'oxygen',
        name: 'Leftover Oxygen',
        descriptor: 'lungs only absorb ~1/4 of inhaled oxygen',
        percentage: 15,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'water-vapor',
        name: 'Warm Water Vapor',
        descriptor: 'moisture that fogs up cold mirrors',
        percentage: 6,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'co2',
        name: 'Carbon Dioxide (CO₂)',
        descriptor: 'metabolic exhaust (~100x room air)',
        percentage: 4,
        color: 'cinnabar',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Your lungs only extract about a quarter of the oxygen in each breath—leaving 15% oxygen in exhaled air, which is why mouth-to-mouth CPR works.',
    source: 'Respiratory Physiology Gas Exchange Standards',
  },

  // =========================================================================
  // EDITION 9 (2026-12-09)
  // =========================================================================
  {
    id: 'ed9-honey',
    title: 'Natural Honey',
    prompt: 'Squeeze out golden honey—how much is natural sugar vs. water?',
    basis: 'By weight',
    category: 'food',
    illustration: 'honey-jar',
    ingredients: makeIngredients([
      {
        id: 'fructose',
        name: 'Fructose (Fruit Sugar)',
        descriptor: 'extra-sweet natural sugar',
        percentage: 39,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'glucose',
        name: 'Glucose Sugar',
        descriptor: 'fast-crystallizing nectar sugar',
        percentage: 31,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'tiny amount of leftover moisture',
        percentage: 17,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'other-sugars',
        name: 'Complex Sugars & Enzymes',
        descriptor: 'maltose & bee nectar enzymes',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Bees fan flower nectar with their wings until water drops to 17%—so dry and sugary that bacteria cannot survive, keeping sealed honey edible for thousands of years.',
    source: 'USDA FoodData Central & National Honey Board',
  },
  {
    id: 'ed9-aa-battery',
    title: 'A AA Alkaline Battery',
    prompt: 'What materials are actually sealed inside a standard disposable AA battery?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'lightbulb',
    ingredients: makeIngredients([
      {
        id: 'manganese-oxide',
        name: 'Black Manganese Paste',
        descriptor: 'energy-storing powder inside the wall',
        percentage: 42,
        color: 'plum',
        pattern: 'stipple',
      },
      {
        id: 'steel-shell',
        name: 'Steel Shell & Brass Pin',
        descriptor: 'outer metal can, cap & label',
        percentage: 23,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'electrolyte',
        name: 'Alkaline Water Gel',
        descriptor: 'conductive liquid between electrodes',
        percentage: 18,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'zinc',
        name: 'Zinc Metal Powder',
        descriptor: 'center core that releases electrons',
        percentage: 17,
        color: 'verdigris',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Nearly half of a AA battery’s weight is dark manganese oxide paste packed inside the steel tube—with a watery alkaline gel carrying charge from the zinc core.',
    source: 'Energizer Battery Safety Data Sheet & Material Breakdown',
  },
  {
    id: 'ed9-global-energy',
    title: 'World Energy Consumption',
    prompt: 'Adding up cars, heating, factories, and power, where does Earth’s energy come from today?',
    basis: 'By total energy used',
    category: 'earth',
    illustration: 'car',
    ingredients: makeIngredients([
      {
        id: 'oil',
        name: 'Crude Oil',
        descriptor: 'gasoline, diesel, jet fuel & plastics',
        percentage: 30,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'coal',
        name: 'Coal',
        descriptor: 'power plants & steel mills',
        percentage: 26,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
      {
        id: 'natural-gas',
        name: 'Natural Gas',
        descriptor: 'home heating, stoves & power',
        percentage: 23,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'clean-energy',
        name: 'Renewables & Nuclear',
        descriptor: 'hydro, wind, solar, bio & nuclear',
        percentage: 21,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Even with rapid solar and wind growth in electricity, total world energy—counting cars, ships, steelmaking, and heating—still runs 79% on fossil fuels.',
    source: 'Energy Institute Statistical Review of World Energy (2024)',
  },
  {
    id: 'ed9-gold-demand',
    title: 'Global Gold Demand',
    prompt: 'When gold is mined and sold each year, how much becomes jewelry vs. bars and tech?',
    basis: 'By tons sold',
    category: 'money',
    illustration: 'gold-ring',
    ingredients: makeIngredients([
      {
        id: 'jewelry',
        name: 'Jewelry',
        descriptor: 'rings, necklaces & bridal gold',
        percentage: 42,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'investment',
        name: 'Gold Bars & Coins',
        descriptor: 'investor bullion & gold funds',
        percentage: 27,
        color: 'ochre',
        pattern: 'stripes',
      },
      {
        id: 'central-banks',
        name: 'Central Bank Vaults',
        descriptor: 'national government gold reserves',
        percentage: 24,
        color: 'cobalt',
        pattern: 'crosshatch',
      },
      {
        id: 'tech',
        name: 'Phones & Electronics',
        descriptor: 'tiny rust-proof chip connectors',
        percentage: 7,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'More than 90% of newly bought gold goes into jewelry, bullion bars, and central bank vaults—only 7% actually goes inside phones, computers, and electronics.',
    source: 'World Gold Council Gold Demand Trends (2024)',
  },
  {
    id: 'ed9-american-diet',
    title: 'Average Daily Calories (US)',
    prompt: 'Where do the calories in a typical American’s daily diet actually come from?',
    basis: 'By daily calories',
    category: 'life',
    illustration: 'fries',
    ingredients: makeIngredients([
      {
        id: 'grains-produce',
        name: 'Grains, Fruits & Veggies',
        descriptor: 'bread & flour (~23%) plus produce (~10%)',
        percentage: 33,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'meat-dairy',
        name: 'Meat, Dairy & Eggs',
        descriptor: 'beef, chicken, cheese, milk & eggs',
        percentage: 28,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'added-fats',
        name: 'Added Cooking Oils & Butter',
        descriptor: 'salad oils, frying oils & spreads',
        percentage: 23,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'added-sugars',
        name: 'Added Sugars & Sweeteners',
        descriptor: 'soda, candy & sweetened snacks',
        percentage: 16,
        color: 'plum',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Added cooking oils and added sugars together supply nearly 40% of the average American’s daily calories—more than all meat, eggs, and dairy combined.',
    source: 'USDA Economic Research Service Food Availability Data',
  },

  // =========================================================================
  // EDITION 10 (2026-12-10 — LIVE EDITION!)
  // =========================================================================
  {
    id: 'ed10-household-spending',
    title: 'US Household Spending',
    prompt: "Where does the average American household's annual budget actually go?",
    basis: 'By annual spending',
    category: 'money',
    illustration: 'house-budget',
    ingredients: makeIngredients([
      {
        id: 'other-essentials',
        name: 'Healthcare, Insurance & Everything Else',
        descriptor: 'medical, retirement, clothes & fun',
        percentage: 37,
        color: 'plum',
        pattern: 'crosshatch',
      },
      {
        id: 'housing',
        name: 'Housing',
        descriptor: 'rent, mortgage, utilities & upkeep',
        percentage: 33,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'transportation',
        name: 'Transportation',
        descriptor: 'car payments, gas, insurance & transit',
        percentage: 17,
        color: 'slate',
        pattern: 'stripes',
      },
      {
        id: 'food',
        name: 'Food & Groceries',
        descriptor: 'supermarket groceries & dining out',
        percentage: 13,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Housing and transportation alone swallow half of the average US household budget (~$78,500/year total), while all groceries and restaurant meals sit at 13%.',
    source: 'US Bureau of Labor Statistics (BLS) Consumer Expenditure Survey (2024)',
  },
  {
    id: 'ed10-big-mac',
    title: 'Big Mac Burger',
    prompt: 'Put a classic Big Mac on a kitchen scale—how much is beef, bun, cheese, and toppings?',
    basis: 'By ingredient weight',
    category: 'food',
    illustration: 'burger',
    ingredients: makeIngredients([
      {
        id: 'beef-patties',
        name: 'Beef Patties',
        descriptor: 'two all-beef patties',
        percentage: 38,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'sesame-bun',
        name: 'Three-Part Sesame Bun',
        descriptor: 'top, middle club & bottom bun',
        percentage: 31,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'lettuce-pickles',
        name: 'Lettuce, Pickles & Onions',
        descriptor: 'shredded lettuce & crunchy toppings',
        percentage: 17,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'sauce-cheese',
        name: 'Big Mac Sauce & Cheese',
        descriptor: 'special sauce & one slice of cheese',
        percentage: 14,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'By official build weight (240 g), that signature middle-bread Big Mac bun accounts for nearly a third of the whole burger—almost rivaling the two beef patties combined.',
    source: "McDonald's Official Component Weight Specifications",
  },
  {
    id: 'ed10-typical-weekday',
    title: 'A Typical 24-Hour Weekday',
    prompt: 'Across a 24-hour weekday, how does a working adult actually divide the clock?',
    basis: 'By hours in a day',
    category: 'life',
    illustration: 'clock-day',
    ingredients: makeIngredients([
      {
        id: 'sleeping',
        name: 'Sleeping',
        descriptor: 'roughly 8.4 hours of sleep',
        percentage: 35,
        color: 'plum',
        pattern: 'solid',
      },
      {
        id: 'working',
        name: 'Working',
        descriptor: 'about 8.4 hours on a workday',
        percentage: 35,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'eating-chores',
        name: 'Eating, Chores & Commuting',
        descriptor: 'meals, cooking, laundry & getting there',
        percentage: 16,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'screens-leisure',
        name: 'Screens & Free Time',
        descriptor: 'TV, phones, sports & relaxing',
        percentage: 14,
        color: 'verdigris',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'On a standard workday, sleeping (~8.4 hours) and working (~8.4 hours) tie at 35% each—leaving only about 3.4 hours for pure leisure and screen relaxation.',
    source: 'US Bureau of Labor Statistics American Time Use Survey (ATUS)',
  },
  {
    id: 'ed10-midsize-car',
    title: "A Midsize Car's Weight",
    prompt: 'A modern midsize car weighs around 3,500 pounds—what materials make up all that weight?',
    basis: 'By curb weight',
    category: 'materials',
    illustration: 'car',
    ingredients: makeIngredients([
      {
        id: 'steel-iron',
        name: 'Steel & Cast Iron',
        descriptor: 'safety frame, body panels & brake rotors',
        percentage: 56,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'glass-fluids',
        name: 'Glass, Fluids & Wiring',
        descriptor: 'windshield, oil, coolant, copper & battery',
        percentage: 18,
        color: 'cobalt',
        pattern: 'crosshatch',
      },
      {
        id: 'plastics-rubber',
        name: 'Plastics & Rubber',
        descriptor: 'bumpers, dashboard, seats & tires',
        percentage: 15,
        color: 'plum',
        pattern: 'dots',
      },
      {
        id: 'aluminum',
        name: 'Aluminum & Light Metals',
        descriptor: 'wheels, engine block & hood parts',
        percentage: 11,
        color: 'verdigris',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Plastics make up roughly half of a car’s interior and exterior volume, yet they weigh only ~10%—while steel still provides more than half of a midsize car’s total mass.',
    source: 'Society of Automotive Engineers (SAE) & AISI Material Data',
  },
  {
    id: 'ed10-earth-surface',
    title: "Earth's Surface",
    prompt: 'Look at our whole planet from space—how much is ocean, livable land, desert, and ice?',
    basis: 'By surface area',
    category: 'earth',
    illustration: 'earth-globe',
    ingredients: makeIngredients([
      {
        id: 'oceans',
        name: 'Oceans & Seas',
        descriptor: 'global saltwater cover',
        percentage: 71,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'habitable-land',
        name: 'Forests, Farms & Grasslands',
        descriptor: 'green, livable land on continents',
        percentage: 21,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'deserts-mountains',
        name: 'Deserts & High Mountains',
        descriptor: 'barren rock, dunes & steep peaks',
        percentage: 5,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'glaciers',
        name: 'Ice & Glaciers',
        descriptor: 'Antarctica, Greenland & mountain ice',
        percentage: 3,
        color: 'slate',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Nearly a third of Earth’s land is frozen under glaciers or locked in barren deserts—leaving only 21% of the entire globe as green, habitable land.',
    source: 'UN FAO & Our World in Data Global Surface Breakdown',
  },

  // =========================================================================
  // EDITION 11 (2026-12-11)
  // =========================================================================
  {
    id: 'ed11-oreo-cookie',
    title: 'Oreo Cookie',
    prompt: 'Break down a classic Oreo cookie—how much of its weight is sugar, flour, and oil?',
    basis: 'By weight',
    category: 'food',
    illustration: 'oreo-cookie',
    ingredients: makeIngredients([
      {
        id: 'sugar',
        name: 'Sugar',
        descriptor: 'sweet creme filling & wafer sugar',
        percentage: 41,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'flour-cocoa',
        name: 'Wheat Flour & Cocoa',
        descriptor: 'crunchy dark chocolate wafer base',
        percentage: 31,
        color: 'plum',
        pattern: 'crosshatch',
      },
      {
        id: 'oil',
        name: 'Palm & Canola Oil',
        descriptor: 'creamy filling & wafer fat',
        percentage: 21,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'protein-salt',
        name: 'Protein, Water & Salt',
        descriptor: 'trace moisture, wheat protein & salt',
        percentage: 7,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Physically, a classic Oreo is 71% wafer and 29% creme—yet looking inside the recipe by weight, refined sugar alone is the #1 ingredient at 41%.',
    source: 'USDA FoodData Central & Nabisco Nominal Cookie Specs',
  },
  {
    id: 'ed11-sneakers',
    title: 'A $100 Pair of Sneakers',
    prompt: 'When you pay $100 for sneakers, how much pays for the shoes vs. the store and brand?',
    basis: 'By retail price',
    category: 'money',
    illustration: 'sneaker',
    ingredients: makeIngredients([
      {
        id: 'retail-margin',
        name: 'Retail Store Markup',
        descriptor: 'storefront, staff, markdowns & profit',
        percentage: 48,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'brand-marketing',
        name: 'Brand Marketing & Profit',
        descriptor: 'athlete ads, design & corporate margin',
        percentage: 26,
        color: 'plum',
        pattern: 'stripes',
      },
      {
        id: 'factory-cost',
        name: 'Factory Materials & Labor',
        descriptor: 'foam sole, mesh upper & sewing',
        percentage: 18,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'freight-tariffs',
        name: 'Shipping & Import Tariffs',
        descriptor: 'ocean freight & customs duties',
        percentage: 8,
        color: 'slate',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Only about $18 out of a $100 pair of sneakers pays for the foam, fabric, and factory workers who built it—almost half goes to the store selling it.',
    source: 'Solereview Footwear Supply Chain Cost Analysis',
  },
  {
    id: 'ed11-home-electricity',
    title: 'Home Electricity Bill',
    prompt: 'Where does the electricity on an average US home’s monthly power bill actually go?',
    basis: 'By electricity used',
    category: 'life',
    illustration: 'lightbulb',
    ingredients: makeIngredients([
      {
        id: 'heating-cooling',
        name: 'Air Conditioning & Electric Heat',
        descriptor: 'AC (~19%) & electric heaters (~13%)',
        percentage: 32,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'appliances',
        name: 'Fridge, Washer, Dryer & Oven',
        descriptor: 'major round-the-clock home appliances',
        percentage: 30,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'electronics-lights',
        name: 'Lights, TVs & Chargers',
        descriptor: 'LED bulbs, screens & plug-in gadgets',
        percentage: 26,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'water-heating',
        name: 'Electric Water Heating',
        descriptor: 'hot showers, laundry & dish water',
        percentage: 12,
        color: 'cinnabar',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Running your AC and electric heaters takes nearly a third of the average home power bill, while LED bulbs have shrunk home lighting down to single digits.',
    source: 'US Energy Information Administration (EIA) RECS Survey',
  },
  {
    id: 'ed11-trash-bin',
    title: 'An Average Trash Bin',
    prompt:
      'Lift the lid on an average American outdoor trash bin (separate from recycling & yard bins)—what’s inside?',
    basis: 'By landfill weight',
    category: 'materials',
    illustration: 'trash-bin',
    ingredients: makeIngredients([
      {
        id: 'clothes-junk',
        name: 'Clothes, Diapers & Broken Junk',
        descriptor: 'worn clothes, shoes, diapers, broken items & wood scraps',
        percentage: 41,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'food-scraps',
        name: 'Food Scraps',
        descriptor: 'leftovers, spoiled food, peels & coffee grounds',
        percentage: 26,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'plastic-wrappers',
        name: 'Plastic Wrappers & Film',
        descriptor: 'snack bags, cling wrap, foam & dirty containers',
        percentage: 20,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'soiled-paper',
        name: 'Soiled Paper & Napkins',
        descriptor: 'paper towels, tissues, napkins & greasy boxes',
        percentage: 13,
        color: 'ochre',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Even when recycling and yard waste go into their own separate bins, food scraps still make up over a quarter of an outdoor landfill bin by weight—more than plastic wrappers or soiled paper.',
    source: 'US EPA Landfilled Municipal Solid Waste Data (excl. yard waste)',
  },
  {
    id: 'ed11-freshwater-use',
    title: 'World Freshwater Use',
    prompt: 'Out of all freshwater pumped from rivers and wells worldwide, how much goes to farms vs. homes?',
    basis: 'By water volume',
    category: 'earth',
    illustration: 'water-drop',
    ingredients: makeIngredients([
      {
        id: 'agriculture',
        name: 'Farming & Irrigation',
        descriptor: 'watering crops & raising livestock',
        percentage: 70,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'industry',
        name: 'Factories & Power Plants',
        descriptor: 'cooling turbines & manufacturing',
        percentage: 19,
        color: 'slate',
        pattern: 'stripes',
      },
      {
        id: 'households',
        name: 'Homes & Drinking Water',
        descriptor: 'showers, taps, lawns & city supply',
        percentage: 11,
        color: 'cobalt',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Even if every household cut its tap water in half, homes represent only 11% of global freshwater withdrawals—70% goes directly to growing food and watering livestock.',
    source: 'UN FAO AQUASTAT & UNESCO World Water Report',
  },

  // =========================================================================
  // EDITION 12 (2026-12-12)
  // =========================================================================
  {
    id: 'ed12-red-wine',
    title: 'Bottle of Red Wine',
    prompt: 'Uncork a bottle of dry red wine—how much is water vs. alcohol and grape compounds?',
    basis: 'By weight',
    category: 'food',
    illustration: 'wine-bottle',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'natural water from the wine grapes',
        percentage: 85,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'alcohol',
        name: 'Alcohol',
        descriptor: 'fermented grape sugars (~13% ABV)',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'tannins-acids',
        name: 'Acids, Tannins & Natural Sugars',
        descriptor: 'gives wine its color, dry grip & flavor',
        percentage: 2,
        color: 'plum',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Everything that makes a great red wine taste bold, fruity, and dry—all the tannins, pigments, tart acids, and flavors—comes from just 2% of the bottle.',
    source: 'UC Davis Enology & Wine Chemistry Reference',
  },
  {
    id: 'ed12-rose-gold',
    title: '18-Karat Rose Gold',
    prompt: 'Why does rose gold blush pink, and how much of it is pure gold?',
    basis: 'By weight',
    category: 'materials',
    illustration: 'wedding-rings',
    ingredients: makeIngredients([
      {
        id: 'gold',
        name: 'Pure Gold',
        descriptor: '18 of 24 parts pure gold',
        percentage: 75,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'copper',
        name: 'Copper',
        descriptor: 'adds pink-red blush color & hardness',
        percentage: 21,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'silver',
        name: 'Silver',
        descriptor: 'balances warmth & workability',
        percentage: 4,
        color: 'slate',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Rose gold uses zero paint or dye—mixing 21% reddish copper into 75% pure yellow gold naturally shifts the metal’s reflected color to blush pink.',
    source: 'World Gold Council & Metallurgy Alloy Standards',
  },
  {
    id: 'ed12-the-sun',
    title: 'The Sun',
    prompt: 'What is the blazing Sun at the center of our solar system actually made of?',
    basis: 'By mass',
    category: 'earth',
    illustration: 'earth-globe',
    ingredients: makeIngredients([
      {
        id: 'hydrogen',
        name: 'Hydrogen',
        descriptor: 'nuclear fusion fuel powering sunlight',
        percentage: 73,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'helium',
        name: 'Helium',
        descriptor: 'gas created by fusing hydrogen',
        percentage: 25,
        color: 'cinnabar',
        pattern: 'dots',
      },
      {
        id: 'heavy-elements',
        name: 'Oxygen, Carbon & Iron',
        descriptor: 'all heavier elements combined',
        percentage: 2,
        color: 'plum',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Every second, the Sun turns 600 million tons of hydrogen into helium—and even its tiny 2% trace of heavier elements outweighs planet Earth thousands of times over.',
    source: 'NASA Solar Fact Sheet',
  },
  {
    id: 'ed12-grocery-cart',
    title: 'Average US Grocery Cart',
    prompt: 'At the supermarket checkout, which aisles actually take the biggest share of your bill?',
    basis: 'By grocery spending',
    category: 'money',
    illustration: 'dollar-bill',
    ingredients: makeIngredients([
      {
        id: 'produce-dairy',
        name: 'Produce & Dairy',
        descriptor: 'fruits & veggies (~16%) + milk & cheese (~11%)',
        percentage: 27,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'drinks-snacks',
        name: 'Drinks, Snacks & Frozen Meals',
        descriptor: 'coffee, soda, chips, candy & frozen food',
        percentage: 25,
        color: 'plum',
        pattern: 'stripes',
      },
      {
        id: 'meat-seafood',
        name: 'Meat, Poultry, Fish & Eggs',
        descriptor: 'single priciest food group in the cart',
        percentage: 24,
        color: 'cinnabar',
        pattern: 'dots',
      },
      {
        id: 'bakery-pantry',
        name: 'Bread, Pasta & Pantry Staples',
        descriptor: 'cereal, rice, bread, oils & canned goods',
        percentage: 24,
        color: 'ochre',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Americans spend almost exactly as much at the grocery store on beverages, snacks, and frozen meals (25%) as they do on all meat, poultry, fish, and eggs combined (24%).',
    source: 'BLS Consumer Expenditure Survey & USDA Food Spending Data',
  },
  {
    id: 'ed12-green-leaf',
    title: 'A Green Tree Leaf',
    prompt: 'Pick a fresh green leaf off a tree—how much is water vs. fiber and green chlorophyll?',
    basis: 'By fresh weight',
    category: 'life',
    illustration: 'tree-leaf',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'keeps the leaf crisp & carries nutrients',
        percentage: 85,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'carbs-fiber',
        name: 'Plant Fiber & Sugars',
        descriptor: 'veins, cell walls & sun-made sugars',
        percentage: 10,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'protein',
        name: 'Plant Proteins',
        descriptor: 'sunlight-harvesting leaf enzymes',
        percentage: 3,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'chlorophyll-minerals',
        name: 'Minerals & Green Chlorophyll',
        descriptor: 'tiny trace of green pigment & leaf salts',
        percentage: 2,
        color: 'amber',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Chlorophyll paints every summer forest deep green, yet the pigment itself makes up less than 0.2% of a fresh leaf’s weight—over 85% is pure water.',
    source: 'USDA Leaf Composition & Plant Physiology Benchmarks',
  },
];

const ALL_RAW_PUZZLES: Puzzle[] = [
  ...RAW_PUZZLES,
  ...EDITIONS_13_TO_22,
  ...EDITIONS_23_TO_32,
  ...EDITIONS_33_TO_42,
  ...EDITIONS_43_TO_52,
  ...EDITIONS_53_TO_62,
];

export const PUZZLES: Puzzle[] = ALL_RAW_PUZZLES.map(shufflePuzzleIngredients);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseDateKeyToUtcMs(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return parseDateKeyToUtcMs(EPOCH_DATE_KEY);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

/**
 * Returns local calendar date formatted as `YYYY-MM-DD`.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Returns 1-based edition number (>= 1) for a YYYY-MM-DD date key.
 * Maps EPOCH_DATE_KEY ('2026-12-11') -> 1, '2026-12-12' -> 2, etc.
 */
export function getEditionNumberForDate(dateKey: string): number {
  const epochMs = parseDateKeyToUtcMs(EPOCH_DATE_KEY);
  const targetMs = parseDateKeyToUtcMs(dateKey);
  const diffDays = Math.round((targetMs - epochMs) / MS_PER_DAY);
  return Math.max(1, diffDays + 1);
}

/**
 * Returns the YYYY-MM-DD calendar date key assigned to a 1-based edition number.
 */
export function getDateKeyForEdition(editionNumber: number): string {
  const safeEdition = Number.isFinite(editionNumber)
    ? Math.max(1, Math.floor(editionNumber))
    : 1;
  const ms = parseDateKeyToUtcMs(EPOCH_DATE_KEY) + (safeEdition - 1) * MS_PER_DAY;
  const dt = new Date(ms);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/**
 * Returns the 5 balanced puzzles (one from each category) for a given 1-based edition number,
 * wrapping cleanly across TOTAL_EDITIONS.
 */
export function getEditionByNumber(editionNumber: number): Puzzle[] {
  const safeEdition = Number.isFinite(editionNumber)
    ? Math.max(1, Math.floor(editionNumber))
    : 1;
  const wrappedIndex =
    (((safeEdition - 1) % TOTAL_EDITIONS) + TOTAL_EDITIONS) % TOTAL_EDITIONS;
  const start = wrappedIndex * ROUNDS_PER_EDITION;
  return PUZZLES.slice(start, start + ROUNDS_PER_EDITION);
}

/**
 * Returns today's (or specified dateKey's) Daily Edition bundle.
 */
export function getDailyEdition(dateKey: string = getLocalDateKey()): {
  dateKey: string;
  editionNumber: number;
  puzzles: Puzzle[];
} {
  const editionNumber = getEditionNumberForDate(dateKey);
  return {
    dateKey,
    editionNumber,
    puzzles: getEditionByNumber(editionNumber),
  };
}

/**
 * Returns how many editions have been released as of `dateKey`, clamped to [1, TOTAL_EDITIONS].
 */
export function getReleasedEditionCount(
  dateKey: string = getLocalDateKey()
): number {
  return Math.max(1, Math.min(getEditionNumberForDate(dateKey), TOTAL_EDITIONS));
}

/**
 * Returns puzzles for Practice mode, optionally filtered by category and capped
 * to already-released editions (`maxEditionNumber`) so scheduled future daily
 * editions stay unspoiled until their release date.
 */
export function getPracticePuzzles(
  category: PuzzleCategory | 'all' = 'all',
  maxEditionNumber?: number
): Puzzle[] {
  const pool =
    maxEditionNumber !== undefined && Number.isFinite(maxEditionNumber)
      ? PUZZLES.slice(
          0,
          Math.max(1, Math.min(Math.floor(maxEditionNumber), TOTAL_EDITIONS)) *
            ROUNDS_PER_EDITION
        )
      : PUZZLES;
  if (category === 'all') {
    return [...pool];
  }
  return pool.filter((puzzle) => puzzle.category === category);
}

/**
 * Returns milliseconds remaining until the next local midnight.
 */
export function getMsUntilNextDaily(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}
