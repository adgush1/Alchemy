import type {
  Ingredient,
  LayerColorToken,
  LayerPattern,
  Puzzle,
  PuzzleCategory,
} from '../types/game';

export const TOTAL_EDITIONS = 12;
export const ROUNDS_PER_EDITION = 5;
export const EPOCH_DATE_KEY = '2026-12-01';

export const CATEGORY_META: Record<
  PuzzleCategory,
  { label: string; shortLabel: string }
> = {
  food: { label: 'Food & Drink', shortLabel: 'Food' },
  materials: { label: 'Materials & Craft', shortLabel: 'Materials' },
  earth: { label: 'Earth & Cosmos', shortLabel: 'Earth' },
  money: { label: 'Money & Culture', shortLabel: 'Money' },
  life: { label: 'Life & Body', shortLabel: 'Life' },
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

export const PUZZLES: Puzzle[] = [
  // =========================================================================
  // EDITION 1
  // =========================================================================
  {
    id: 'ed1-nutella',
    title: 'Nutella',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'sugar',
        name: 'Sugar',
        descriptor: 'refined sucrose',
        percentage: 56,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'palm-oil',
        name: 'Palm Oil',
        descriptor: 'refined vegetable fat',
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
        descriptor: 'powdered solids & lecithin',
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
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'gold',
        name: 'Pure Gold',
        descriptor: '14 of 24 parts (Au)',
        percentage: 58,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'silver',
        name: 'Silver',
        descriptor: 'brightening alloy (Ag)',
        percentage: 24,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'copper',
        name: 'Copper',
        descriptor: 'warmth & hardness (Cu)',
        percentage: 18,
        color: 'cinnabar',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Pure 24k gold is too soft for daily jewelry, so standard 14k yellow gold blends 14 parts gold with silver and copper for strength and warm luster.',
    source: 'ASTM B562 & Standard Jewelry Alloy Metallurgy',
  },
  {
    id: 'ed1-earth-surface',
    title: "Earth's Surface Area",
    basis: 'By surface area',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'ocean',
        name: 'Ocean Water',
        descriptor: 'global saltwater cover',
        percentage: 71,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'habitable-land',
        name: 'Habitable Land',
        descriptor: 'forests, farms & plains',
        percentage: 21,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'glaciers-barren',
        name: 'Glaciers & Barren Rock',
        descriptor: 'ice sheets, deserts & peaks',
        percentage: 8,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Nearly a third of Earth’s land is locked under glaciers or barren desert, leaving just over one-fifth of the planet’s surface habitable for forests and farms.',
    source: 'UN FAO & Our World in Data Global Land Use Census',
  },
  {
    id: 'ed1-running-shoe',
    title: '$100 Running Shoe',
    basis: 'By retail price',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'retail-margin',
        name: 'Retail Margin',
        descriptor: 'storefront, staff & markdowns',
        percentage: 48,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'brand-marketing',
        name: 'Brand & Marketing',
        descriptor: 'R&D, ads, overhead & profit',
        percentage: 26,
        color: 'plum',
        pattern: 'stripes',
      },
      {
        id: 'factory-fob',
        name: 'Factory Materials & Labor',
        descriptor: 'foam, mesh & assembly',
        percentage: 18,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'freight-duties',
        name: 'Freight & Duties',
        descriptor: 'ocean shipping & tariffs',
        percentage: 8,
        color: 'slate',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Only about $18 of a $100 pair of running shoes pays for the actual physical materials and factory labor; nearly half goes to the retail store.',
    source: 'Solereview Footwear Supply Chain Cost Analysis',
  },
  {
    id: 'ed1-human-body-elements',
    title: 'Adult Human Body',
    basis: 'By elemental mass',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'oxygen',
        name: 'Oxygen',
        descriptor: 'mostly bound in water (O)',
        percentage: 65,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'carbon',
        name: 'Carbon',
        descriptor: 'organic molecule backbone (C)',
        percentage: 18,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'hydrogen',
        name: 'Hydrogen',
        descriptor: 'lightest atom by count (H)',
        percentage: 10,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'nitrogen-minerals',
        name: 'Nitrogen & Minerals',
        descriptor: 'N, calcium, phosphorus & salts',
        percentage: 7,
        color: 'ochre',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Although hydrogen makes up over 60% of the atoms in your body, each oxygen atom weighs 16 times more—making oxygen 65% of your total mass.',
    source: 'Encyclopaedia Britannica & NIST Reference Body Data',
  },

  // =========================================================================
  // EDITION 2
  // =========================================================================
  {
    id: 'ed2-honey',
    title: 'Natural Honey',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'fructose',
        name: 'Fructose',
        descriptor: 'fruit sugar',
        percentage: 39,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'glucose',
        name: 'Glucose',
        descriptor: 'dextrose sugar',
        percentage: 31,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'residual nectar moisture',
        percentage: 17,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'other-sugars',
        name: 'Maltose & Complex Sugars',
        descriptor: 'disaccharides & trace enzymes',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Bees fan nectar with their wings until water drops to roughly 17%—so low in moisture and high in sugar that bacteria cannot grow, keeping honey edible for millennia.',
    source: 'USDA FoodData Central & National Honey Board',
  },
  {
    id: 'ed2-stainless-304',
    title: '304 Stainless Steel',
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'iron',
        name: 'Iron',
        descriptor: 'base steel matrix (Fe)',
        percentage: 72,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'chromium',
        name: 'Chromium',
        descriptor: 'rust-blocking oxide shield (Cr)',
        percentage: 18,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'nickel',
        name: 'Nickel',
        descriptor: 'austenitic ductility (Ni)',
        percentage: 8,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'manganese-silicon',
        name: 'Manganese & Silicon',
        descriptor: 'deoxidizers & carbon trace',
        percentage: 2,
        color: 'ochre',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Kitchen-grade 304 is nicknamed "18/8 stainless" for its 18% chromium and 8% nickel, which form an invisible self-healing oxide skin just nanometers thick.',
    source: 'ASTM A240 Standard Alloy Specification',
  },
  {
    id: 'ed2-mars-atmosphere',
    title: 'Mars Atmosphere',
    basis: 'By volume',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'co2',
        name: 'Carbon Dioxide',
        descriptor: 'greenhouse gas (CO₂)',
        percentage: 95,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'nitrogen',
        name: 'Nitrogen',
        descriptor: 'molecular N₂',
        percentage: 3,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'argon',
        name: 'Argon',
        descriptor: 'inert noble gas (Ar)',
        percentage: 2,
        color: 'plum',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Mars’s razor-thin air is 95% carbon dioxide with less than 0.2% oxygen, yet NASA’s MOXIE experiment successfully split that CO₂ into breathable oxygen on the surface.',
    source: 'NASA Mars Science Laboratory (Curiosity SAM)',
  },
  {
    id: 'ed2-coffee-latte',
    title: '$5 Coffee Shop Latte',
    basis: 'By retail price',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'rent-utilities',
        name: 'Rent, Equipment & Fees',
        descriptor: 'lease, espresso machines & card fees',
        percentage: 42,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'labor',
        name: 'Barista Labor',
        descriptor: 'wages, payroll tax & prep',
        percentage: 28,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'cogs',
        name: 'Beans, Milk & Cup',
        descriptor: 'raw ingredients & takeaway lid',
        percentage: 22,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'profit',
        name: 'Net Profit',
        descriptor: 'owner take-home margin',
        percentage: 8,
        color: 'verdigris',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'The roasted coffee, steamed milk, and paper cup inside a $5 latte cost around $1.10; rent, labor, and commercial espresso infrastructure consume almost everything else.',
    source: 'Specialty Coffee Industry Cost Benchmarks',
  },
  {
    id: 'ed2-mammal-biomass',
    title: "Earth's Mammal Biomass",
    basis: 'By carbon mass',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'livestock',
        name: 'Livestock & Pets',
        descriptor: 'mostly cattle & pigs',
        percentage: 59,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'humans',
        name: 'Humans',
        descriptor: '8+ billion people',
        percentage: 36,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'wild-mammals',
        name: 'All Wild Mammals',
        descriptor: 'whales, elephants, deer & bats',
        percentage: 5,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Every wild mammal on land and in the sea—from whales to field mice—combined equals only about 5% of mammalian biomass; cattle, pigs, and humans make up the other 95%.',
    source: 'Bar-On et al., PNAS (2018) / Our World in Data',
  },

  // =========================================================================
  // EDITION 3
  // =========================================================================
  {
    id: 'ed3-mayonnaise',
    title: 'Mayonnaise',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'vegetable-oil',
        name: 'Vegetable Oil',
        descriptor: 'soybean or canola oil',
        percentage: 75,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'water-vinegar',
        name: 'Water & Vinegar',
        descriptor: 'acidic continuous phase',
        percentage: 15,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'egg-yolk',
        name: 'Egg Yolk',
        descriptor: 'lecithin emulsifier',
        percentage: 8,
        color: 'ochre',
        pattern: 'stripes',
      },
      {
        id: 'salt-sugar',
        name: 'Salt, Sugar & Mustard',
        descriptor: 'seasoning & stabilizer',
        percentage: 2,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Mayonnaise feels thick and creamy because microscopic droplets of oil—three-quarters of the jar—are packed so tightly into a thin film of water and egg yolk that they cannot slide past one another.',
    source: 'USDA FoodData Central & Emulsion Formulation Standards',
  },
  {
    id: 'ed3-borosilicate-glass',
    title: 'Borosilicate Glass (Pyrex)',
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'silica',
        name: 'Silica (SiO₂)',
        descriptor: 'quartz sand glass former',
        percentage: 81,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'boron-trioxide',
        name: 'Boron Trioxide (B₂O₃)',
        descriptor: 'thermal-shock reducer',
        percentage: 13,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'sodium-oxide',
        name: 'Sodium Oxide (Na₂O)',
        descriptor: 'fluxing agent',
        percentage: 4,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'alumina',
        name: 'Aluminum Oxide (Al₂O₃)',
        descriptor: 'chemical durability stabilizer',
        percentage: 2,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Replacing soda-lime’s calcium with 13% boron trioxide cuts thermal expansion by two-thirds, letting laboratory glassware move from freezer to Bunsen burner without cracking.',
    source: 'Corning Glass Code 7740 Specification',
  },
  {
    id: 'ed3-the-sun',
    title: 'The Sun',
    basis: 'By mass',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'hydrogen',
        name: 'Hydrogen',
        descriptor: 'nuclear fusion fuel',
        percentage: 73,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'helium',
        name: 'Helium',
        descriptor: 'primordial & fusion ash',
        percentage: 25,
        color: 'cinnabar',
        pattern: 'dots',
      },
      {
        id: 'heavy-elements',
        name: 'Oxygen, Carbon & Metals',
        descriptor: 'all elements heavier than He',
        percentage: 2,
        color: 'plum',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Every second, the Sun fuses 600 million tons of hydrogen into helium; yet even its tiny 2% trace of heavier elements outweighs Earth thousands of times over.',
    source: 'NASA Solar Fact Sheet',
  },
  {
    id: 'ed3-spotify-dollar',
    title: 'Spotify Streaming Dollar',
    basis: 'By revenue share',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'recording-rights',
        name: 'Labels & Recording Artists',
        descriptor: 'master recording rights',
        percentage: 58,
        color: 'plum',
        pattern: 'solid',
      },
      {
        id: 'platform',
        name: 'Streaming Platform',
        descriptor: 'app operations, tech & margin',
        percentage: 30,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'publishing',
        name: 'Songwriters & Publishers',
        descriptor: 'composition & lyric royalties',
        percentage: 12,
        color: 'ochre',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Roughly 70 cents of every streaming dollar leaves the platform as royalties—split about 5-to-1 between the recording owner (often a label) and the songwriter’s publisher.',
    source: 'Spotify Loud & Clear Royalty Report',
  },
  {
    id: 'ed3-chicken-egg',
    title: 'Whole Chicken Egg',
    basis: 'By weight',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'albumen',
        name: 'Albumen (Egg White)',
        descriptor: '88% water & 11% protein',
        percentage: 58,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'yolk',
        name: 'Yolk',
        descriptor: 'fats, cholesterol & vitamins',
        percentage: 31,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'shell',
        name: 'Shell & Membrane',
        descriptor: 'calcium carbonate armor',
        percentage: 11,
        color: 'ochre',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'More than a tenth of a whole egg’s weight is its porous calcium carbonate shell, which contains roughly 7,000 microscopic pores for gas exchange.',
    source: 'USDA Agricultural Research Service & Poultry Science Data',
  },

  // =========================================================================
  // EDITION 4
  // =========================================================================
  {
    id: 'ed4-butter',
    title: 'Salted Butter',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'milk-fat',
        name: 'Milk Fat',
        descriptor: 'butterfat globules',
        percentage: 80,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'dispersed droplets',
        percentage: 16,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'solids-salt',
        name: 'Milk Solids & Salt',
        descriptor: 'casein, lactose & ~2% sea salt',
        percentage: 4,
        color: 'ochre',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Butter is an inverted emulsion: churning cream forces water droplets to be trapped inside solidifying butterfat, which by US law must be at least 80% fat.',
    source: 'USDA Butter Standards & FoodData Central',
  },
  {
    id: 'ed4-bronze',
    title: 'Classic Tin Bronze',
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'copper',
        name: 'Copper',
        descriptor: 'ductile base metal (Cu)',
        percentage: 88,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'tin',
        name: 'Tin',
        descriptor: 'hardening alloy (Sn)',
        percentage: 10,
        color: 'slate',
        pattern: 'stripes',
      },
      {
        id: 'zinc-trace',
        name: 'Zinc & Trace Elements',
        descriptor: 'casting fluidity enhancers',
        percentage: 2,
        color: 'ochre',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Adding just 10% tin to soft copper transforms it into a hard, corrosion-proof alloy—an accidental discovery that launched the entire Bronze Age.',
    source: 'Copper Development Association (C90700 / Gear Bronze)',
  },
  {
    id: 'ed4-earth-crust',
    title: "Earth's Continental Crust",
    basis: 'By weight',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'oxygen',
        name: 'Oxygen',
        descriptor: 'locked inside silicate rocks',
        percentage: 47,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'silicon',
        name: 'Silicon',
        descriptor: 'quartz & feldspar backbone',
        percentage: 28,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'iron-metals',
        name: 'Iron, Calcium & Alkali Metals',
        descriptor: 'Fe, Ca, Na, K & Mg',
        percentage: 17,
        color: 'cinnabar',
        pattern: 'stipple',
      },
      {
        id: 'aluminum',
        name: 'Aluminum',
        descriptor: 'most abundant crustal metal',
        percentage: 8,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'The ground beneath your feet is nearly half oxygen by weight—not as gas, but chemically bonded with silicon and aluminum into solid rock minerals.',
    source: 'USGS & CRC Handbook of Chemistry and Physics',
  },
  {
    id: 'ed4-us-federal-budget',
    title: 'US Federal Budget (FY 2024)',
    basis: 'By total outlays',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'mandatory',
        name: 'Mandatory Programs',
        descriptor: 'Social Security, Medicare & Medicaid',
        percentage: 61,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'discretionary',
        name: 'Discretionary Spending',
        descriptor: 'defense, education, transit & agencies',
        percentage: 26,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'net-interest',
        name: 'Net Interest on Debt',
        descriptor: 'Treasury borrowing costs',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Out of $6.75 trillion in FY 2024 federal outlays, automatic mandatory programs consumed 61%—while interest on the national debt alone hit 13%, rivaling defense.',
    source: 'Congressional Budget Office (CBO) FY 2024 Summary',
  },
  {
    id: 'ed4-human-brain',
    title: 'Adult Human Brain',
    basis: 'By fresh wet weight',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'intracellular & cerebrospinal fluid',
        percentage: 78,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'lipids',
        name: 'Lipids (Fats)',
        descriptor: 'myelin sheaths & cell membranes',
        percentage: 11,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'proteins',
        name: 'Proteins',
        descriptor: 'receptors, enzymes & cytoskeleton',
        percentage: 8,
        color: 'plum',
        pattern: 'stripes',
      },
      {
        id: 'carbs-salts',
        name: 'Glucose, RNA & Salts',
        descriptor: 'soluble organics & electrolytes',
        percentage: 3,
        color: 'verdigris',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Fresh brain tissue is nearly 80% water; remove the water, however, and over half of what remains is fat—making the brain the fattiest organ in the body.',
    source: 'McIlwain & Bachelard, Biochemistry of the Central Nervous System',
  },

  // =========================================================================
  // EDITION 5
  // =========================================================================
  {
    id: 'ed5-peanut-butter',
    title: 'Natural Peanut Butter',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'fat',
        name: 'Fat & Peanut Oil',
        descriptor: 'mostly monounsaturated oleic acid',
        percentage: 50,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'protein',
        name: 'Protein',
        descriptor: 'plant amino acids',
        percentage: 25,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'carbs-fiber',
        name: 'Carbohydrates & Fiber',
        descriptor: 'starch, dietary fiber & natural sugars',
        percentage: 20,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'water-minerals',
        name: 'Water & Minerals',
        descriptor: 'trace moisture, potassium & salt',
        percentage: 5,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Peanuts are technically legumes, not tree nuts—and half of every spoonful of natural peanut butter is pure liquid fat suspended in ground protein and fiber.',
    source: 'USDA FoodData Central (Smooth Peanut Butter)',
  },
  {
    id: 'ed5-concrete',
    title: 'Structural Concrete',
    basis: 'By volume',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'gravel',
        name: 'Coarse Gravel',
        descriptor: 'crushed stone aggregate',
        percentage: 41,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'sand',
        name: 'Fine Sand',
        descriptor: 'gap-filling silica aggregate',
        percentage: 27,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'hydration & workability',
        percentage: 18,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'cement',
        name: 'Portland Cement',
        descriptor: 'chemical binder paste',
        percentage: 14,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Portland cement is only about 14% of concrete by volume—its job is simply to react with water and glue together cheap gravel and sand.',
    source: 'Portland Cement Association (PCA) Mix Design Manual',
  },
  {
    id: 'ed5-loam-soil',
    title: 'Ideal Loam Soil',
    basis: 'By volume',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'minerals',
        name: 'Mineral Particles',
        descriptor: 'sand, silt & clay grains',
        percentage: 45,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'water',
        name: 'Soil Water',
        descriptor: 'capillary film for roots',
        percentage: 25,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'air',
        name: 'Air Pore Space',
        descriptor: 'oxygen for roots & microbes',
        percentage: 25,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'organic-matter',
        name: 'Organic Humus',
        descriptor: 'decaying matter & living microbes',
        percentage: 5,
        color: 'plum',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Half of healthy garden soil is completely empty pore space filled with air and water; the dark organic humus that gives topsoil its richness is only 5%.',
    source: 'USDA Natural Resources Conservation Service',
  },
  {
    id: 'ed5-paperback-book',
    title: 'Print Paperback Book ($17)',
    basis: 'By list price',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'bookstore',
        name: 'Bookstore Margin',
        descriptor: 'retail shelf space & staff',
        percentage: 40,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'publisher-dist',
        name: 'Publisher & Distribution',
        descriptor: 'editing, warehousing, shipping & profit',
        percentage: 40,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'printing',
        name: 'Paper & Printing',
        descriptor: 'physical ink, binding & press run',
        percentage: 10,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'author',
        name: 'Author Royalty',
        descriptor: 'creator share after advance',
        percentage: 10,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Printing the physical paper book costs roughly the same (~10% of the cover price) as the author earns in royalties, while retail and wholesale distribution absorb over half.',
    source: 'Traditional Trade Publishing Economics (BookNet / Author Guild)',
  },
  {
    id: 'ed5-tree-trunk',
    title: 'Hardwood Tree Trunk',
    basis: 'By oven-dry weight',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'cellulose',
        name: 'Cellulose',
        descriptor: 'tensile glucose polymer fibers',
        percentage: 45,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'hemicellulose',
        name: 'Hemicellulose',
        descriptor: 'branched structural sugars',
        percentage: 28,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'lignin',
        name: 'Lignin',
        descriptor: 'rigid waterproof natural glue',
        percentage: 22,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
      {
        id: 'extractives',
        name: 'Extractives & Ash',
        descriptor: 'resins, tannins & minerals',
        percentage: 5,
        color: 'plum',
        pattern: 'solid',
      },
    ]),
    labNote:
      'Wood is a natural fiberglass: flexible cellulose fibers provide tensile strength while rigid lignin—roughly 22% of dry hardwood—cements the cell walls against gravity.',
    source: 'USDA Forest Products Laboratory Wood Handbook',
  },

  // =========================================================================
  // EDITION 6
  // =========================================================================
  {
    id: 'ed6-milk-chocolate',
    title: 'Classic Milk Chocolate',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'sugar',
        name: 'Cane Sugar',
        descriptor: 'finely milled sucrose',
        percentage: 45,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'milk-powder',
        name: 'Whole Milk Powder',
        descriptor: 'dairy solids & milkfat',
        percentage: 20,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'cocoa-butter',
        name: 'Added Cocoa Butter',
        descriptor: 'body-temperature melting fat',
        percentage: 20,
        color: 'amber',
        pattern: 'stipple',
      },
      {
        id: 'cocoa-liquor',
        name: 'Cocoa Liquor',
        descriptor: 'roasted cacao nib mass',
        percentage: 15,
        color: 'plum',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'In mainstream milk chocolate, pure roasted cacao nibs make up around 15%—the rest is sugar, dried milk, and extra cocoa butter engineered to melt right at 34°C.',
    source: 'FDA Standard of Identity (21 CFR 163) & Chocolate Confectionery Data',
  },
  {
    id: 'ed6-portland-cement',
    title: 'Portland Cement Powder',
    basis: 'By oxide weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'lime',
        name: 'Calcium Oxide (Lime)',
        descriptor: 'roasted limestone (CaO)',
        percentage: 64,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'silica',
        name: 'Silicon Dioxide (Silica)',
        descriptor: 'clay & shale sand (SiO₂)',
        percentage: 21,
        color: 'slate',
        pattern: 'dots',
      },
      {
        id: 'iron-gypsum',
        name: 'Iron Oxide & Gypsum',
        descriptor: 'flux & set-time regulator',
        percentage: 9,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
      {
        id: 'alumina',
        name: 'Aluminum Oxide (Alumina)',
        descriptor: 'rapid-setting clinker oxide',
        percentage: 6,
        color: 'cobalt',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Kiln-firing limestone at 1,450°C drives off CO₂ to produce the 64% calcium oxide in Portland cement—explaining why cement manufacturing alone generates ~8% of global CO₂.',
    source: 'ASTM C150 & Portland Cement Association',
  },
  {
    id: 'ed6-seawater-salts',
    title: 'Seawater Dissolved Salts',
    basis: 'By ion weight',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'chloride',
        name: 'Chloride (Cl⁻)',
        descriptor: 'dominant ocean anion',
        percentage: 55,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'sodium',
        name: 'Sodium (Na⁺)',
        descriptor: 'pairs with chloride as sea salt',
        percentage: 31,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'sulfate',
        name: 'Sulfate (SO₄²⁻)',
        descriptor: 'second major anion',
        percentage: 8,
        color: 'amber',
        pattern: 'stripes',
      },
      {
        id: 'magnesium-others',
        name: 'Magnesium, Calcium & Potassium',
        descriptor: 'bitter ocean cations',
        percentage: 6,
        color: 'plum',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Even though ocean salinity averages 3.5%, the ratio of dissolved ions is almost identical in every open ocean—with chloride and sodium together forming 86% of sea salt.',
    source: 'Millero et al., Deep-Sea Research / Oceanographic Standard',
  },
  {
    id: 'ed6-airline-ticket',
    title: 'US Domestic Airline Ticket',
    basis: 'By ticket price',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'labor',
        name: 'Crew & Airline Labor',
        descriptor: 'pilots, attendants, mechanics & staff',
        percentage: 32,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'aircraft-ops',
        name: 'Aircraft, Airports & Ops',
        descriptor: 'leases, gates, maintenance & IT',
        percentage: 30,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'jet-fuel',
        name: 'Jet Fuel',
        descriptor: 'kerosene-grade aviation fuel',
        percentage: 23,
        color: 'amber',
        pattern: 'stripes',
      },
      {
        id: 'taxes-profit',
        name: 'Taxes, Fees & Net Profit',
        descriptor: 'FAA excise, 9/11 fee & ~4% margin',
        percentage: 15,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'On a $400 domestic round-trip ticket, federal excise taxes and airport fees often exceed the airline’s entire net profit of roughly $15–$20 per passenger.',
    source: 'Airlines for America (A4A) & US Bureau of Transportation Statistics',
  },
  {
    id: 'ed6-biosphere-biomass',
    title: "Earth's Living Biosphere",
    basis: 'By carbon mass',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'plants',
        name: 'Plants',
        descriptor: 'mostly terrestrial trees',
        percentage: 82,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'bacteria',
        name: 'Bacteria',
        descriptor: 'soil & deep-subsurface microbes',
        percentage: 13,
        color: 'plum',
        pattern: 'dots',
      },
      {
        id: 'animals-protists',
        name: 'Animals, Protists & Archaea',
        descriptor: 'all insects, fish, humans & plankton',
        percentage: 3,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'fungi',
        name: 'Fungi',
        descriptor: 'mushrooms & subterranean mycelia',
        percentage: 2,
        color: 'ochre',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Every animal on Earth—all insects, fish, birds, livestock, and humans combined—accounts for less than 0.5% of total living carbon, dwarfed by trees (82%) and hidden soil bacteria (13%).',
    source: 'Bar-On, Phillips & Milo, PNAS (2018)',
  },

  // =========================================================================
  // EDITION 7
  // =========================================================================
  {
    id: 'ed7-ketchup',
    title: 'Tomato Ketchup',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'from tomatoes & vinegar',
        percentage: 68,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'sugars-carbs',
        name: 'Sugars & Carbohydrates',
        descriptor: 'syrup, sucrose & tomato sugars',
        percentage: 27,
        color: 'cinnabar',
        pattern: 'dots',
      },
      {
        id: 'tomato-salt',
        name: 'Tomato Fiber, Protein & Salt',
        descriptor: 'pectin thickeners & ~2% salt',
        percentage: 5,
        color: 'ochre',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Over a quarter of a bottle of classic tomato ketchup by weight is sugars and carbohydrates, while pectin and shear-thinning tomato fibers give it its famous pour resistance.',
    source: 'USDA FoodData Central (Tomato Ketchup)',
  },
  {
    id: 'ed7-rose-gold',
    title: '18-Karat Rose Gold',
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'gold',
        name: 'Pure Gold',
        descriptor: '18 of 24 parts (Au)',
        percentage: 75,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'copper',
        name: 'Copper',
        descriptor: 'blush-pink tinting metal (Cu)',
        percentage: 21,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'silver',
        name: 'Silver',
        descriptor: 'malleability balancer (Ag)',
        percentage: 4,
        color: 'slate',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Gold naturally reflects warm yellow light, so shifting the alloy to 21% copper pulls the reflected spectrum toward blush pink—creating 18k rose gold without any dye.',
    source: 'World Gold Council & Metallurgy Alloy Standards',
  },
  {
    id: 'ed7-bulk-earth',
    title: 'Whole Planet Earth',
    basis: 'By total mass',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'iron',
        name: 'Iron',
        descriptor: 'concentrated in inner & outer core',
        percentage: 32,
        color: 'cinnabar',
        pattern: 'solid',
      },
      {
        id: 'oxygen',
        name: 'Oxygen',
        descriptor: 'silicate mantle & crust minerals',
        percentage: 30,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'magnesium-others',
        name: 'Magnesium, Nickel & Sulfur',
        descriptor: 'mantle olivine & core alloys',
        percentage: 23,
        color: 'verdigris',
        pattern: 'crosshatch',
      },
      {
        id: 'silicon',
        name: 'Silicon',
        descriptor: 'rock-forming mantle silicates',
        percentage: 15,
        color: 'slate',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Take Earth as a whole planet—core, mantle, and crust—and iron edges out oxygen to become Earth’s single heaviest element at nearly one-third of planetary mass.',
    source: 'McDonough & Sun Geochemical Earth Model',
  },
  {
    id: 'ed7-global-energy',
    title: 'Global Primary Energy Mix',
    basis: 'By energy consumption',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'oil',
        name: 'Crude Oil',
        descriptor: 'transport, plastics & shipping',
        percentage: 30,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'coal',
        name: 'Coal',
        descriptor: 'power plants & steelmaking',
        percentage: 26,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
      {
        id: 'natural-gas',
        name: 'Natural Gas',
        descriptor: 'heating, industry & power',
        percentage: 23,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'renewables-nuclear',
        name: 'Renewables & Nuclear',
        descriptor: 'hydro, wind, solar, bio & nuclear',
        percentage: 21,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Despite rapid solar and wind growth in electricity, total global primary energy—including transport, industry, and heating—remains roughly 79% fossil fuels.',
    source: 'Energy Institute Statistical Review of World Energy (2024)',
  },
  {
    id: 'ed7-human-bone',
    title: 'Living Human Bone',
    basis: 'By wet weight',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'mineral',
        name: 'Hydroxyapatite Mineral',
        descriptor: 'calcium phosphate crystals',
        percentage: 63,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'collagen',
        name: 'Collagen & Organic Matrix',
        descriptor: 'flexible protein scaffolding',
        percentage: 25,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'water',
        name: 'Water',
        descriptor: 'nutrient & shock-absorbing fluid',
        percentage: 12,
        color: 'cobalt',
        pattern: 'solid',
      },
    ]),
    labNote:
      'Bone behaves like reinforced concrete: brittle calcium phosphate crystals resist compression, while a quarter-weight weave of collagen prevents shattering under tension.',
    source: 'National Institutes of Health (NIH) Bone Biology Reference',
  },

  // =========================================================================
  // EDITION 8
  // =========================================================================
  {
    id: 'ed8-cows-milk',
    title: "Whole Cow's Milk",
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'liquid continuous phase',
        percentage: 88,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'lactose',
        name: 'Lactose Sugar',
        descriptor: 'dissolved milk carbohydrate',
        percentage: 5,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'milk-fat',
        name: 'Milk Fat',
        descriptor: 'emulsified cream globules',
        percentage: 4,
        color: 'amber',
        pattern: 'stipple',
      },
      {
        id: 'protein-minerals',
        name: 'Casein, Whey & Minerals',
        descriptor: 'proteins & calcium salts',
        percentage: 3,
        color: 'plum',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Whole milk is 88% water—yet suspended casein protein micelles and fat globules scatter light so strongly across all wavelengths that the liquid looks opaque white.',
    source: 'USDA FoodData Central (Whole Milk, 3.25% Fat)',
  },
  {
    id: 'ed8-architectural-brass',
    title: 'Free-Machining Brass (C360)',
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'copper',
        name: 'Copper',
        descriptor: 'base metal (Cu)',
        percentage: 62,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'zinc',
        name: 'Zinc',
        descriptor: 'gold-toned alloy (Zn)',
        percentage: 35,
        color: 'slate',
        pattern: 'stripes',
      },
      {
        id: 'lead',
        name: 'Lead',
        descriptor: 'microscopic chip-breaking lubricant',
        percentage: 3,
        color: 'plum',
        pattern: 'dots',
      },
    ]),
    labNote:
      'The precision brass gears, valves, and keys made on high-speed lathes rely on 3% dispersed lead droplets that act as built-in chip breakers during cutting.',
    source: 'ASTM B16 / Copper Development Association (C36000)',
  },
  {
    id: 'ed8-jupiter',
    title: 'Jupiter (Bulk Planet)',
    basis: 'By mass',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'hydrogen',
        name: 'Hydrogen',
        descriptor: 'gas & liquid metallic H₂',
        percentage: 75,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'helium',
        name: 'Helium',
        descriptor: 'helium rain & gas envelope',
        percentage: 22,
        color: 'cinnabar',
        pattern: 'dots',
      },
      {
        id: 'heavy-core',
        name: 'Rock, Ice & Heavy Elements',
        descriptor: 'dilute planetary core',
        percentage: 3,
        color: 'cobalt',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Jupiter’s composition mirrors the primordial solar nebula—mostly hydrogen and helium—yet that "tiny" 3% heavy-element core still equals roughly 10 Earth masses.',
    source: 'NASA Juno Mission & Planetary Fact Sheet',
  },
  {
    id: 'ed8-landfill-trash',
    title: 'US Landfilled Trash',
    basis: 'By weight',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'metals-textiles-other',
        name: 'Metals, Textiles, Glass & Yard',
        descriptor: 'durables, clothes, cans & clippings',
        percentage: 37,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'food-waste',
        name: 'Food Waste',
        descriptor: 'single largest landfilled item',
        percentage: 24,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'paper-wood',
        name: 'Paper & Wood',
        descriptor: 'unrecycled cardboard & lumber',
        percentage: 20,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'plastics',
        name: 'Plastics',
        descriptor: 'packaging, films & containers',
        percentage: 19,
        color: 'cinnabar',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'After paper and metal recycling are diverted, uneaten food becomes the single largest component buried in US landfills—nearly a quarter of everything thrown away.',
    source: 'US EPA Advancing Sustainable Materials Management Report',
  },
  {
    id: 'ed8-human-molecular',
    title: 'Human Body (Molecular)',
    basis: 'By weight',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Total Body Water',
        descriptor: 'intracellular & blood fluids',
        percentage: 60,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'fat',
        name: 'Body Fat (Lipids)',
        descriptor: 'adipose & essential nerve lipids',
        percentage: 18,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'protein',
        name: 'Protein',
        descriptor: 'muscle, organs & collagen',
        percentage: 17,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'minerals',
        name: 'Bone & Electrolyte Minerals',
        descriptor: 'skeleton salts & dissolved ions',
        percentage: 5,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'In the classic 4-component clinical model, a healthy adult carries nearly equal weights of protein (~17%) and fat (~18%), floated inside 60% water.',
    source: 'Clinical 4-Component Body Composition Reference',
  },

  // =========================================================================
  // EDITION 9
  // =========================================================================
  {
    id: 'ed9-lager-beer',
    title: 'Lager Beer (5% ABV)',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'brewing liquor',
        percentage: 92,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'ethanol',
        name: 'Alcohol (Ethanol)',
        descriptor: '5% by volume ≈ 4% by weight',
        percentage: 4,
        color: 'amber',
        pattern: 'stripes',
      },
      {
        id: 'carbs-extract',
        name: 'Malt Carbs & Hops Extract',
        descriptor: 'unfermented dextrins & CO₂',
        percentage: 4,
        color: 'ochre',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Because ethanol is lighter than water (0.79 g/mL), a 5% ABV lager is actually only 4% alcohol by weight—and 92% pure brewing water.',
    source: 'USDA FoodData Central & Brewing Chemistry Reference',
  },
  {
    id: 'ed9-smartphone-mass',
    title: 'Typical Smartphone',
    basis: 'By mass (~200 g)',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'plastics',
        name: 'Plastics & Polymers',
        descriptor: 'frames, adhesives & speaker housing',
        percentage: 37,
        color: 'plum',
        pattern: 'dots',
      },
      {
        id: 'metals',
        name: 'Metals & Alloys',
        descriptor: 'aluminum, steel, copper & rare earths',
        percentage: 32,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'glass-ceramics',
        name: 'Display Glass & Ceramics',
        descriptor: 'aluminosilicate screen & substrates',
        percentage: 20,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'battery-chips',
        name: 'Lithium Cell & Semiconductors',
        descriptor: 'electrolytes, silicon & cathode foil',
        percentage: 11,
        color: 'verdigris',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'A pocket smartphone packs roughly 60 different elements from the periodic table into 200 grams—yet plastics and structural metals together account for over two-thirds of its weight.',
    source: 'Malvern Panalytical & Electronics Material Teardowns',
  },
  {
    id: 'ed9-universe-energy',
    title: 'The Universe',
    basis: 'By mass-energy',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'dark-energy',
        name: 'Dark Energy',
        descriptor: 'accelerates cosmic expansion',
        percentage: 68,
        color: 'plum',
        pattern: 'solid',
      },
      {
        id: 'dark-matter',
        name: 'Dark Matter',
        descriptor: 'invisible gravitational scaffold',
        percentage: 27,
        color: 'slate',
        pattern: 'stipple',
      },
      {
        id: 'ordinary-matter',
        name: 'Ordinary Matter',
        descriptor: 'all stars, planets, gas & us',
        percentage: 5,
        color: 'amber',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Everything humanity has ever touched or photographed through telescopes—every atom, star, and galaxy—makes up just 5% of the cosmos.',
    source: 'ESA Planck Mission Cosmological Parameters',
  },
  {
    id: 'ed9-global-electricity',
    title: 'Global Electricity Generation',
    basis: 'By terawatt-hours',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'coal',
        name: 'Coal',
        descriptor: 'largest single power fuel',
        percentage: 34,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'renewables',
        name: 'Renewables',
        descriptor: 'hydro (14%), wind (8%), solar (7%) & bio',
        percentage: 32,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'natural-gas',
        name: 'Natural Gas',
        descriptor: 'combined-cycle turbines',
        percentage: 22,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'nuclear-oil',
        name: 'Nuclear & Oil',
        descriptor: '9% nuclear fission + ~3% oil',
        percentage: 12,
        color: 'amber',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Renewables now generate nearly one-third of all electricity on Earth—overtaking natural gas globally, though coal still holds the top spot at 34%.',
    source: 'Ember Global Electricity Review (2024 / 2025)',
  },
  {
    id: 'ed9-skeletal-muscle',
    title: 'Skeletal Muscle Tissue',
    basis: 'By wet weight',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'intracellular sarcoplasm',
        percentage: 75,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'protein',
        name: 'Contractile Protein',
        descriptor: 'actin, myosin & collagen',
        percentage: 20,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'lipids-glycogen',
        name: 'Lipids, Glycogen & Electrolytes',
        descriptor: 'energy stores & potassium salts',
        percentage: 5,
        color: 'ochre',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Lean muscle feels dense and firm, yet three-quarters of its weight is water bound tightly around overlapping actin and myosin protein filaments.',
    source: 'Guyton & Hall Textbook of Medical Physiology',
  },

  // =========================================================================
  // EDITION 10
  // =========================================================================
  {
    id: 'ed10-rolled-oats',
    title: 'Dry Rolled Oats',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'carbs-fiber',
        name: 'Starch & Beta-Glucan Fiber',
        descriptor: '68g carbohydrates per 100g',
        percentage: 68,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'protein',
        name: 'Oat Protein',
        descriptor: 'avenalin & gliadin proteins',
        percentage: 13,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'moisture',
        name: 'Residual Water',
        descriptor: 'kiln-dried grain moisture',
        percentage: 11,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'fats-minerals',
        name: 'Oat Lipids & Minerals',
        descriptor: 'natural grain oils & ash',
        percentage: 8,
        color: 'amber',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Compared to wheat or rice, oats carry unusually high protein (13%) and natural lipid content (nearly 7% fat), which is why oat milk turns creamy without added cream.',
    source: 'USDA FoodData Central (Oats, Raw)',
  },
  {
    id: 'ed10-nmc811-cathode',
    title: 'NMC-811 EV Battery Cathode',
    basis: 'By elemental mass',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'nickel',
        name: 'Nickel (Ni)',
        descriptor: 'high energy density metal',
        percentage: 48,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'oxygen',
        name: 'Oxygen (O)',
        descriptor: 'layered oxide crystal lattice',
        percentage: 33,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'cobalt-manganese',
        name: 'Cobalt & Manganese',
        descriptor: 'structural stability (6% Co, 6% Mn)',
        percentage: 12,
        color: 'plum',
        pattern: 'crosshatch',
      },
      {
        id: 'lithium',
        name: 'Lithium (Li)',
        descriptor: 'mobile charge-carrying ions',
        percentage: 7,
        color: 'amber',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'In a "lithium-ion" NMC-811 EV cathode, lithium is actually the lightest ingredient at just 7% by mass—nickel and oxygen do almost all the heavy lifting.',
    source: 'Stoichiometry of LiNi₀.₈Mn₀.₁Co₀.₁O₂',
  },
  {
    id: 'ed10-lunar-regolith',
    title: 'Lunar Regolith (Moon Soil)',
    basis: 'By elemental mass',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'oxygen',
        name: 'Oxygen',
        descriptor: 'bound in silicate & oxide dust',
        percentage: 43,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'silicon',
        name: 'Silicon',
        descriptor: 'shattered volcanic glass & rock',
        percentage: 21,
        color: 'slate',
        pattern: 'stipple',
      },
      {
        id: 'iron-magnesium',
        name: 'Iron & Magnesium',
        descriptor: 'basalt mare minerals',
        percentage: 19,
        color: 'cinnabar',
        pattern: 'stripes',
      },
      {
        id: 'aluminum-calcium',
        name: 'Aluminum & Calcium',
        descriptor: 'pale highland feldspar',
        percentage: 17,
        color: 'ochre',
        pattern: 'dots',
      },
    ]),
    labNote:
      'The Moon has no air to breathe, yet lunar soil itself is 43% oxygen by weight—enough trapped inside Apollo dust to fuel rockets and lunar habitats if extracted.',
    source: 'NASA Apollo Sample Return Geochemistry',
  },
  {
    id: 'ed10-household-spending',
    title: 'US Household Spending',
    basis: 'By annual budget',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'other-essentials',
        name: 'Healthcare, Pensions & Everything Else',
        descriptor: 'insurance, utilities, apparel & savings',
        percentage: 37,
        color: 'plum',
        pattern: 'crosshatch',
      },
      {
        id: 'housing',
        name: 'Housing',
        descriptor: 'mortgage, rent & home upkeep',
        percentage: 33,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'transportation',
        name: 'Transportation',
        descriptor: 'vehicles, fuel & transit',
        percentage: 17,
        color: 'slate',
        pattern: 'stripes',
      },
      {
        id: 'food',
        name: 'Food',
        descriptor: 'groceries & dining out',
        percentage: 13,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Housing and transportation together consume exactly half of the average American household budget, while total food spending sits at just 13%.',
    source: 'US Bureau of Labor Statistics (BLS) Consumer Expenditure Survey',
  },
  {
    id: 'ed10-animal-biomass',
    title: "Earth's Animal Biomass",
    basis: 'By carbon mass',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'arthropods',
        name: 'Arthropods',
        descriptor: 'krill, copepods, insects & spiders',
        percentage: 46,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'fish',
        name: 'Fish',
        descriptor: 'wild marine & freshwater fish',
        percentage: 27,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'mollusks-worms',
        name: 'Mollusks, Worms & Jellyfish',
        descriptor: 'annelids, squid, clams & corals',
        percentage: 19,
        color: 'plum',
        pattern: 'dots',
      },
      {
        id: 'vertebrates',
        name: 'Humans, Livestock & Wild Land Vertebrates',
        descriptor: 'mammals, birds, reptiles & amphibians',
        percentage: 8,
        color: 'cinnabar',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Insects, ocean krill, and fish outweigh every mammal, bird, reptile, and human on Earth more than nine times over.',
    source: 'Bar-On, Phillips & Milo, PNAS (2018)',
  },

  // =========================================================================
  // EDITION 11
  // =========================================================================
  {
    id: 'ed11-avocado',
    title: 'Avocado Flesh',
    basis: 'By weight',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'water',
        name: 'Water',
        descriptor: 'cellular moisture',
        percentage: 73,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'fats',
        name: 'Plant Fats',
        descriptor: 'rich in oleic acid',
        percentage: 15,
        color: 'verdigris',
        pattern: 'dots',
      },
      {
        id: 'fiber-carbs',
        name: 'Dietary Fiber & Carbs',
        descriptor: 'mostly insoluble & soluble fiber',
        percentage: 9,
        color: 'ochre',
        pattern: 'stripes',
      },
      {
        id: 'protein-ash',
        name: 'Protein & Minerals',
        descriptor: 'potassium & plant protein',
        percentage: 3,
        color: 'amber',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Unlike sweet fruits packed with sugar, nearly 80% of an avocado’s carbohydrates are indigestible dietary fiber, paired with 15% creamy oleic fat.',
    source: 'USDA FoodData Central (Avocados, Raw)',
  },
  {
    id: 'ed11-car-tire',
    title: 'Passenger Car Tire',
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'rubber',
        name: 'Natural & Synthetic Rubber',
        descriptor: '27% synthetic + 14% tree latex',
        percentage: 41,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'carbon-black',
        name: 'Carbon Black Filler',
        descriptor: 'soot reinforcement & UV shield',
        percentage: 28,
        color: 'plum',
        pattern: 'stipple',
      },
      {
        id: 'textiles-oils',
        name: 'Fabric Cords, Oils & Silica',
        descriptor: 'polyester plies & curing sulfur',
        percentage: 17,
        color: 'ochre',
        pattern: 'dots',
      },
      {
        id: 'steel',
        name: 'High-Tensile Steel',
        descriptor: 'radial tread belts & bead wire',
        percentage: 14,
        color: 'cobalt',
        pattern: 'crosshatch',
      },
    ]),
    labNote:
      'Rubber makes up less than half of a car tire’s weight; over a quarter is ultra-fine carbon black soot that turns rubber tough—and turns tires black.',
    source: 'U.S. Tire Manufacturers Association (USTMA)',
  },
  {
    id: 'ed11-habitable-land',
    title: "Earth's Habitable Land",
    basis: 'By land area',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'agriculture',
        name: 'Agriculture & Pasture',
        descriptor: 'grazing (35%) & croplands (11%)',
        percentage: 46,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'forests',
        name: 'Forests',
        descriptor: 'tropical, temperate & boreal',
        percentage: 37,
        color: 'verdigris',
        pattern: 'crosshatch',
      },
      {
        id: 'shrubland',
        name: 'Shrubland & Savanna',
        descriptor: 'wild grasslands & scrub',
        percentage: 15,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'urban-freshwater',
        name: 'Cities, Roads & Freshwater',
        descriptor: 'all built urban area (~1%) + lakes',
        percentage: 2,
        color: 'slate',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'All cities, suburbs, roads, and towns combined cover roughly 1% of Earth’s habitable land—while farming and livestock pastures occupy nearly half.',
    source: 'UN FAO & Our World in Data Habitable Land Breakdown',
  },
  {
    id: 'ed11-gold-demand',
    title: 'Global Gold Demand (2024)',
    basis: 'By metric tons',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'jewelry',
        name: 'Jewelry Fabrication',
        descriptor: 'consumer rings, chains & bridal gold',
        percentage: 42,
        color: 'amber',
        pattern: 'solid',
      },
      {
        id: 'investment',
        name: 'Investment Bars & Coins',
        descriptor: 'physical bullion & ETFs',
        percentage: 27,
        color: 'ochre',
        pattern: 'stripes',
      },
      {
        id: 'central-banks',
        name: 'Central Bank Reserves',
        descriptor: 'sovereign monetary stockpiles',
        percentage: 24,
        color: 'cobalt',
        pattern: 'crosshatch',
      },
      {
        id: 'technology',
        name: 'Electronics & AI Hardware',
        descriptor: 'corrosion-proof chip bonding wire',
        percentage: 7,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Over 90% of newly demanded gold goes to jewelry, bullion vaults, and central bank reserves; only 7% is consumed by industrial electronics.',
    source: 'World Gold Council Gold Demand Trends (2024)',
  },
  {
    id: 'ed11-human-genome',
    title: 'Human Genome DNA',
    basis: 'By base pairs',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'transposons',
        name: 'Transposons & Repeats',
        descriptor: 'ancient viral & jumping DNA',
        percentage: 46,
        color: 'plum',
        pattern: 'solid',
      },
      {
        id: 'introns',
        name: 'Introns',
        descriptor: 'spliced-out spacers inside genes',
        percentage: 26,
        color: 'cobalt',
        pattern: 'dots',
      },
      {
        id: 'intergenic',
        name: 'Intergenic & Regulatory DNA',
        descriptor: 'switches, telomeres & spacers',
        percentage: 26,
        color: 'slate',
        pattern: 'stripes',
      },
      {
        id: 'exons',
        name: 'Protein-Coding Exons',
        descriptor: 'actual amino-acid blueprints',
        percentage: 2,
        color: 'cinnabar',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'Only about 1.5%–2% of your 3-billion-letter genome actually codes for proteins; almost half consists of ancient mobile genetic elements called transposons.',
    source: 'GENCODE / ENCODE Human Genome Annotation',
  },

  // =========================================================================
  // EDITION 12
  // =========================================================================
  {
    id: 'ed12-olive-oil',
    title: 'Extra-Virgin Olive Oil',
    basis: 'By fatty acid type',
    category: 'food',
    ingredients: makeIngredients([
      {
        id: 'oleic',
        name: 'Monounsaturated (Oleic)',
        descriptor: 'omega-9 heart-healthy fat',
        percentage: 73,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'saturated',
        name: 'Saturated Fats',
        descriptor: 'palmitic & stearic acids',
        percentage: 14,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'polyunsaturated',
        name: 'Polyunsaturated (Omega-6 & 3)',
        descriptor: 'linoleic & linolenic acids',
        percentage: 13,
        color: 'ochre',
        pattern: 'stripes',
      },
    ]),
    labNote:
      'Olive oil’s high oleic acid share (73%) gives it both its liquid stability at room temperature and a higher resistance to oxidation than polyunsaturated seed oils.',
    source: 'USDA FoodData Central (Olive Oil Fatty Acid Profile)',
  },
  {
    id: 'ed12-pewter',
    title: 'Modern Lead-Free Pewter',
    basis: 'By weight',
    category: 'materials',
    ingredients: makeIngredients([
      {
        id: 'tin',
        name: 'Tin',
        descriptor: 'low-melting base metal (Sn)',
        percentage: 92,
        color: 'slate',
        pattern: 'solid',
      },
      {
        id: 'antimony',
        name: 'Antimony',
        descriptor: 'hardness & crisp casting detail (Sb)',
        percentage: 6,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'copper',
        name: 'Copper',
        descriptor: 'strength & silver-gray sheen (Cu)',
        percentage: 2,
        color: 'cinnabar',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Roman pewter contained toxic lead, but modern food-safe Britannia pewter is over 90% pure tin stiffened with small additions of antimony and copper.',
    source: 'ASTM B560 Standard Specification for Modern Pewter',
  },
  {
    id: 'ed12-ocean-basins',
    title: 'Global Ocean Basins',
    basis: 'By surface area',
    category: 'earth',
    ingredients: makeIngredients([
      {
        id: 'pacific',
        name: 'Pacific Ocean',
        descriptor: 'covers ~32% of the entire planet',
        percentage: 45,
        color: 'cobalt',
        pattern: 'solid',
      },
      {
        id: 'atlantic',
        name: 'Atlantic Ocean',
        descriptor: 'second-largest basin',
        percentage: 22,
        color: 'verdigris',
        pattern: 'stripes',
      },
      {
        id: 'indian',
        name: 'Indian Ocean',
        descriptor: 'monsoon-driven southern basin',
        percentage: 20,
        color: 'amber',
        pattern: 'dots',
      },
      {
        id: 'polar-oceans',
        name: 'Southern & Arctic Oceans',
        descriptor: '10% Southern + 3% Arctic',
        percentage: 13,
        color: 'slate',
        pattern: 'stipple',
      },
    ]),
    labNote:
      'The Pacific Ocean alone holds 45% of all ocean surface area—wider than all of Earth’s continents combined and larger than the Atlantic and Indian oceans put together.',
    source: 'National Oceanic and Atmospheric Administration (NOAA)',
  },
  {
    id: 'ed12-restaurant-dollar',
    title: 'Average Restaurant Dollar',
    basis: 'By gross sales',
    category: 'money',
    ingredients: makeIngredients([
      {
        id: 'food-bev',
        name: 'Food & Beverage Cost',
        descriptor: 'wholesale ingredients & drinks',
        percentage: 33,
        color: 'ochre',
        pattern: 'solid',
      },
      {
        id: 'labor',
        name: 'Staff & Kitchen Payroll',
        descriptor: 'chefs, servers & benefits',
        percentage: 33,
        color: 'cobalt',
        pattern: 'stripes',
      },
      {
        id: 'overhead',
        name: 'Rent, Utilities & Overhead',
        descriptor: 'lease, insurance & supplies',
        percentage: 28,
        color: 'slate',
        pattern: 'crosshatch',
      },
      {
        id: 'profit',
        name: 'Pre-Tax Net Profit',
        descriptor: 'razor-thin hospitality margin',
        percentage: 6,
        color: 'verdigris',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Hospitality runs on a "thirds" rule: roughly one-third for ingredients, one-third for payroll, and nearly one-third for rent and overhead—leaving just ~6 cents per dollar as profit.',
    source: 'National Restaurant Association Industry Operations Report',
  },
  {
    id: 'ed12-forest-carbon',
    title: 'Global Forest Carbon Pools',
    basis: 'By metric tons of carbon',
    category: 'life',
    ingredients: makeIngredients([
      {
        id: 'soil-carbon',
        name: 'Forest Soil Carbon',
        descriptor: 'organic humus in top 1 meter',
        percentage: 44,
        color: 'ochre',
        pattern: 'stipple',
      },
      {
        id: 'live-biomass',
        name: 'Live Trees & Roots',
        descriptor: 'trunks, branches, leaves & roots',
        percentage: 42,
        color: 'verdigris',
        pattern: 'solid',
      },
      {
        id: 'deadwood',
        name: 'Standing & Fallen Deadwood',
        descriptor: 'decaying logs & snags',
        percentage: 9,
        color: 'cinnabar',
        pattern: 'crosshatch',
      },
      {
        id: 'litter',
        name: 'Forest Floor Litter',
        descriptor: 'fallen leaves, needles & twigs',
        percentage: 5,
        color: 'amber',
        pattern: 'dots',
      },
    ]),
    labNote:
      'Forests actually store slightly more carbon underground in their soils (44%) than in the living trees themselves (42%)—especially in cold northern boreal forests.',
    source: 'Pan et al., Science (2011) Global Forest Carbon Sink',
  },
];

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
 * Maps EPOCH_DATE_KEY ('2026-12-01') -> 1, '2026-12-10' -> 10, etc.
 */
export function getEditionNumberForDate(dateKey: string): number {
  const epochMs = parseDateKeyToUtcMs(EPOCH_DATE_KEY);
  const targetMs = parseDateKeyToUtcMs(dateKey);
  const diffDays = Math.round((targetMs - epochMs) / MS_PER_DAY);
  return Math.max(1, diffDays + 1);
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
 * Returns all puzzles, or puzzles filtered to a specific category, for Practice mode.
 */
export function getPracticePuzzles(
  category: PuzzleCategory | 'all' = 'all'
): Puzzle[] {
  if (category === 'all') {
    return [...PUZZLES];
  }
  return PUZZLES.filter((puzzle) => puzzle.category === category);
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
