import type { Ingredient, ThemeMode } from '../types/game';

export type MaterialTextureId =
  | 'crystals'
  | 'cocoa-grain'
  | 'oil-droplets'
  | 'water-ripples'
  | 'leaf-veins'
  | 'sesame-crumb'
  | 'grill-char'
  | 'brushed-metal'
  | 'rubber-tread'
  | 'brick-bond'
  | 'cash-guilloche'
  | 'denim-twill'
  | 'wood-grain'
  | 'spark-grid'
  | 'bubble-fizz'
  | 'cloud-wisp';

export type MaterialPresetId =
  | 'sugar-crystal'
  | 'milk-cream'
  | 'cocoa-dark'
  | 'roasted-beef'
  | 'roasted-nut'
  | 'golden-oil'
  | 'cheese-gold'
  | 'honey-amber'
  | 'toasted-bun'
  | 'tomato-sauce'
  | 'pepperoni-red'
  | 'watermelon-red'
  | 'red-wine'
  | 'leaf-green'
  | 'avocado-green'
  | 'clear-water'
  | 'ocean-deep'
  | 'glacier-ice'
  | 'pure-gold'
  | 'silver-metal'
  | 'brushed-steel'
  | 'copper-metal'
  | 'rubber-charcoal'
  | 'carbon-black'
  | 'cedar-wood'
  | 'sand-desert'
  | 'earth-soil'
  | 'brick-housing'
  | 'cash-green'
  | 'asphalt-road'
  | 'denim-twill'
  | 'screen-cobalt'
  | 'electric-amber'
  | 'night-sleep'
  | 'pink-eraser'
  | 'coral-plastic'
  | 'berry-plum'
  | 'air-sky';

export interface MaterialPreset {
  id: MaterialPresetId;
  texture: MaterialTextureId;
  fillLight: string;
  fillBottomLight: string;
  inkLight: string;
  patternInkLight: string;
  fillDark: string;
  fillBottomDark: string;
  inkDark: string;
  patternInkDark: string;
  fallbacks: MaterialPresetId[];
}

export interface ResolvedIngredientVisual {
  presetId: MaterialPresetId;
  texture: MaterialTextureId;
  fill: string;
  fillBottom: string;
  ink: string;
  patternInk: string;
}

const DARK_INK = '#1E1712';
const LIGHT_INK = '#FAF7F1';

export const MATERIAL_PRESETS: Record<MaterialPresetId, MaterialPreset> = {
  'sugar-crystal': {
    id: 'sugar-crystal',
    texture: 'crystals',
    fillLight: '#F3EDE0',
    fillBottomLight: '#E5DCCB',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(130, 110, 82, 0.34)',
    fillDark: '#EAE2D2',
    fillBottomDark: '#D8CEBA',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(120, 100, 72, 0.34)',
    fallbacks: ['milk-cream', 'honey-amber', 'glacier-ice'],
  },
  'milk-cream': {
    id: 'milk-cream',
    texture: 'bubble-fizz',
    fillLight: '#F2EAD6',
    fillBottomLight: '#E3D7BD',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(135, 115, 86, 0.3)',
    fillDark: '#E6DEC9',
    fillBottomDark: '#D4C9AF',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(125, 105, 76, 0.32)',
    fallbacks: ['sugar-crystal', 'cheese-gold', 'clear-water'],
  },
  'cocoa-dark': {
    id: 'cocoa-dark',
    texture: 'cocoa-grain',
    fillLight: '#4E3124',
    fillBottomLight: '#3C2318',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 240, 224, 0.22)',
    fillDark: '#583729',
    fillBottomDark: '#44281D',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 240, 224, 0.24)',
    fallbacks: ['roasted-nut', 'roasted-beef', 'carbon-black'],
  },
  'roasted-beef': {
    id: 'roasted-beef',
    texture: 'grill-char',
    fillLight: '#6F3928',
    fillBottomLight: '#592B1C',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(28, 12, 8, 0.32)',
    fillDark: '#783E2B',
    fillBottomDark: '#612F1F',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(24, 10, 6, 0.34)',
    fallbacks: ['pepperoni-red', 'roasted-nut', 'cocoa-dark'],
  },
  'roasted-nut': {
    id: 'roasted-nut',
    texture: 'cocoa-grain',
    fillLight: '#7D4B28',
    fillBottomLight: '#653A1C',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 236, 210, 0.22)',
    fillDark: '#88532D',
    fillBottomDark: '#6E4121',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 236, 210, 0.24)',
    fallbacks: ['cedar-wood', 'cocoa-dark', 'honey-amber'],
  },
  'golden-oil': {
    id: 'golden-oil',
    texture: 'oil-droplets',
    fillLight: '#E5AB34',
    fillBottomLight: '#D19522',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 250, 226, 0.42)',
    fillDark: '#E6AF3C',
    fillBottomDark: '#D19826',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 250, 226, 0.4)',
    fallbacks: ['honey-amber', 'cheese-gold', 'toasted-bun'],
  },
  'cheese-gold': {
    id: 'cheese-gold',
    texture: 'oil-droplets',
    fillLight: '#EB9F2D',
    fillBottomLight: '#D6891B',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 245, 214, 0.38)',
    fillDark: '#ECA438',
    fillBottomDark: '#D78D22',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 245, 214, 0.38)',
    fallbacks: ['golden-oil', 'toasted-bun', 'milk-cream'],
  },
  'honey-amber': {
    id: 'honey-amber',
    texture: 'oil-droplets',
    fillLight: '#DE9224',
    fillBottomLight: '#C77C15',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 244, 214, 0.34)',
    fillDark: '#E0972C',
    fillBottomDark: '#C9811B',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 244, 214, 0.34)',
    fallbacks: ['golden-oil', 'sugar-crystal', 'cedar-wood'],
  },
  'toasted-bun': {
    id: 'toasted-bun',
    texture: 'sesame-crumb',
    fillLight: '#DFB169',
    fillBottomLight: '#CC9B50',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(92, 58, 22, 0.34)',
    fillDark: '#E0B46F',
    fillBottomDark: '#CD9E55',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(84, 52, 18, 0.34)',
    fallbacks: ['sand-desert', 'cedar-wood', 'golden-oil'],
  },
  'tomato-sauce': {
    id: 'tomato-sauce',
    texture: 'cocoa-grain',
    fillLight: '#B63728',
    fillBottomLight: '#9A2A1D',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 234, 226, 0.24)',
    fillDark: '#BD3D2E',
    fillBottomDark: '#A12E21',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 234, 226, 0.26)',
    fallbacks: ['pepperoni-red', 'brick-housing', 'watermelon-red'],
  },
  'pepperoni-red': {
    id: 'pepperoni-red',
    texture: 'grill-char',
    fillLight: '#852520',
    fillBottomLight: '#6E1C18',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 226, 220, 0.26)',
    fillDark: '#8F2924',
    fillBottomDark: '#761E1A',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 226, 220, 0.26)',
    fallbacks: ['tomato-sauce', 'roasted-beef', 'red-wine'],
  },
  'watermelon-red': {
    id: 'watermelon-red',
    texture: 'crystals',
    fillLight: '#BA3847',
    fillBottomLight: '#9F2B39',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(34, 12, 16, 0.32)',
    fillDark: '#C03F4E',
    fillBottomDark: '#A4303E',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(34, 12, 16, 0.32)',
    fallbacks: ['tomato-sauce', 'pink-eraser', 'red-wine'],
  },
  'red-wine': {
    id: 'red-wine',
    texture: 'bubble-fizz',
    fillLight: '#701F34',
    fillBottomLight: '#591628',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 225, 235, 0.24)',
    fillDark: '#7A243A',
    fillBottomDark: '#62192C',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 225, 235, 0.24)',
    fallbacks: ['berry-plum', 'pepperoni-red', 'clear-water'],
  },
  'leaf-green': {
    id: 'leaf-green',
    texture: 'leaf-veins',
    fillLight: '#336E41',
    fillBottomLight: '#265832',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(235, 255, 238, 0.24)',
    fillDark: '#387647',
    fillBottomDark: '#2A5E37',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(235, 255, 238, 0.26)',
    fallbacks: ['avocado-green', 'cash-green', 'earth-soil'],
  },
  'avocado-green': {
    id: 'avocado-green',
    texture: 'leaf-veins',
    fillLight: '#93BA58',
    fillBottomLight: '#7EA545',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(38, 62, 14, 0.26)',
    fillDark: '#96BE5C',
    fillBottomDark: '#82A948',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(38, 62, 14, 0.26)',
    fallbacks: ['leaf-green', 'golden-oil', 'clear-water'],
  },
  'clear-water': {
    id: 'clear-water',
    texture: 'water-ripples',
    fillLight: '#2B6E8E',
    fillBottomLight: '#205975',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(235, 250, 255, 0.28)',
    fillDark: '#2E7596',
    fillBottomDark: '#225D7A',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(235, 250, 255, 0.28)',
    fallbacks: ['ocean-deep', 'air-sky', 'glacier-ice'],
  },
  'ocean-deep': {
    id: 'ocean-deep',
    texture: 'water-ripples',
    fillLight: '#1F557D',
    fillBottomLight: '#164264',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(218, 244, 255, 0.26)',
    fillDark: '#245E89',
    fillBottomDark: '#1A496D',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(218, 244, 255, 0.26)',
    fallbacks: ['clear-water', 'screen-cobalt', 'glacier-ice'],
  },
  'glacier-ice': {
    id: 'glacier-ice',
    texture: 'crystals',
    fillLight: '#D0E6F0',
    fillBottomLight: '#BBD7E5',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 255, 255, 0.52)',
    fillDark: '#C8E1EC',
    fillBottomDark: '#B1D0DF',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 255, 255, 0.46)',
    fallbacks: ['air-sky', 'silver-metal', 'clear-water'],
  },
  'pure-gold': {
    id: 'pure-gold',
    texture: 'brushed-metal',
    fillLight: '#E3B93B',
    fillBottomLight: '#CFA128',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 248, 214, 0.42)',
    fillDark: '#E5BC42',
    fillBottomDark: '#D1A42B',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 248, 214, 0.4)',
    fallbacks: ['copper-metal', 'silver-metal', 'golden-oil'],
  },
  'silver-metal': {
    id: 'silver-metal',
    texture: 'brushed-metal',
    fillLight: '#C5CED7',
    fillBottomLight: '#B0BBC6',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 255, 255, 0.44)',
    fillDark: '#C0C9D3',
    fillBottomDark: '#AAB5C1',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 255, 255, 0.4)',
    fallbacks: ['brushed-steel', 'glacier-ice', 'pure-gold'],
  },
  'brushed-steel': {
    id: 'brushed-steel',
    texture: 'brushed-metal',
    fillLight: '#525E6A',
    fillBottomLight: '#404B56',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 255, 255, 0.22)',
    fillDark: '#596572',
    fillBottomDark: '#47525E',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 255, 255, 0.24)',
    fallbacks: ['silver-metal', 'asphalt-road', 'rubber-charcoal'],
  },
  'copper-metal': {
    id: 'copper-metal',
    texture: 'brushed-metal',
    fillLight: '#9E4B26',
    fillBottomLight: '#853C1C',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 228, 210, 0.26)',
    fillDark: '#A8522B',
    fillBottomDark: '#8D411F',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 228, 210, 0.28)',
    fallbacks: ['pure-gold', 'brick-housing', 'roasted-nut'],
  },
  'rubber-charcoal': {
    id: 'rubber-charcoal',
    texture: 'rubber-tread',
    fillLight: '#343940',
    fillBottomLight: '#262A30',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 255, 255, 0.16)',
    fillDark: '#3A4048',
    fillBottomDark: '#2B3037',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 255, 255, 0.18)',
    fallbacks: ['carbon-black', 'asphalt-road', 'brushed-steel'],
  },
  'carbon-black': {
    id: 'carbon-black',
    texture: 'cocoa-grain',
    fillLight: '#23262C',
    fillBottomLight: '#181A1F',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 255, 255, 0.16)',
    fillDark: '#292D34',
    fillBottomDark: '#1E2127',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 255, 255, 0.18)',
    fallbacks: ['rubber-charcoal', 'brushed-steel', 'night-sleep'],
  },
  'cedar-wood': {
    id: 'cedar-wood',
    texture: 'wood-grain',
    fillLight: '#CF9E5B',
    fillBottomLight: '#BA8746',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(92, 52, 16, 0.28)',
    fillDark: '#D1A261',
    fillBottomDark: '#BC8A4A',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(84, 46, 12, 0.28)',
    fallbacks: ['toasted-bun', 'roasted-nut', 'sand-desert'],
  },
  'sand-desert': {
    id: 'sand-desert',
    texture: 'cocoa-grain',
    fillLight: '#DEC184',
    fillBottomLight: '#CAAA6C',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(116, 86, 38, 0.28)',
    fillDark: '#DCC085',
    fillBottomDark: '#C8A96D',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(108, 78, 32, 0.28)',
    fallbacks: ['toasted-bun', 'cedar-wood', 'earth-soil'],
  },
  'earth-soil': {
    id: 'earth-soil',
    texture: 'cocoa-grain',
    fillLight: '#6B4B32',
    fillBottomLight: '#563B25',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(245, 226, 204, 0.22)',
    fillDark: '#745237',
    fillBottomDark: '#5E412A',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(245, 226, 204, 0.22)',
    fallbacks: ['roasted-nut', 'sand-desert', 'leaf-green'],
  },
  'brick-housing': {
    id: 'brick-housing',
    texture: 'brick-bond',
    fillLight: '#A84634',
    fillBottomLight: '#8E3727',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 238, 232, 0.22)',
    fillDark: '#B04B38',
    fillBottomDark: '#953C2B',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 238, 232, 0.24)',
    fallbacks: ['copper-metal', 'tomato-sauce', 'coral-plastic'],
  },
  'cash-green': {
    id: 'cash-green',
    texture: 'cash-guilloche',
    fillLight: '#28684A',
    fillBottomLight: '#1E5239',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(220, 252, 234, 0.22)',
    fillDark: '#2E7252',
    fillBottomDark: '#235A40',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(220, 252, 234, 0.24)',
    fallbacks: ['leaf-green', 'screen-cobalt', 'berry-plum'],
  },
  'asphalt-road': {
    id: 'asphalt-road',
    texture: 'rubber-tread',
    fillLight: '#495361',
    fillBottomLight: '#39424E',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(235, 240, 248, 0.2)',
    fillDark: '#515B6A',
    fillBottomDark: '#404855',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(235, 240, 248, 0.22)',
    fallbacks: ['brushed-steel', 'rubber-charcoal', 'screen-cobalt'],
  },
  'denim-twill': {
    id: 'denim-twill',
    texture: 'denim-twill',
    fillLight: '#315282',
    fillBottomLight: '#254068',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(220, 235, 255, 0.22)',
    fillDark: '#375B8E',
    fillBottomDark: '#2A4872',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(220, 235, 255, 0.24)',
    fallbacks: ['screen-cobalt', 'ocean-deep', 'night-sleep'],
  },
  'screen-cobalt': {
    id: 'screen-cobalt',
    texture: 'spark-grid',
    fillLight: '#2F5C92',
    fillBottomLight: '#234978',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(218, 238, 255, 0.22)',
    fillDark: '#35649C',
    fillBottomDark: '#284F80',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(218, 238, 255, 0.24)',
    fallbacks: ['denim-twill', 'night-sleep', 'ocean-deep'],
  },
  'electric-amber': {
    id: 'electric-amber',
    texture: 'spark-grid',
    fillLight: '#E89B2D',
    fillBottomLight: '#D3841D',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 248, 224, 0.36)',
    fillDark: '#EAA037',
    fillBottomDark: '#D58923',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 248, 224, 0.34)',
    fallbacks: ['pure-gold', 'honey-amber', 'screen-cobalt'],
  },
  'night-sleep': {
    id: 'night-sleep',
    texture: 'cloud-wisp',
    fillLight: '#2C3761',
    fillBottomLight: '#20294C',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(226, 232, 255, 0.22)',
    fillDark: '#333F6E',
    fillBottomDark: '#252F56',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(226, 232, 255, 0.24)',
    fallbacks: ['screen-cobalt', 'berry-plum', 'carbon-black'],
  },
  'pink-eraser': {
    id: 'pink-eraser',
    texture: 'cocoa-grain',
    fillLight: '#E28998',
    fillBottomLight: '#CF7383',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(110, 32, 46, 0.2)',
    fillDark: '#E38E9C',
    fillBottomDark: '#D07787',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(110, 32, 46, 0.2)',
    fallbacks: ['watermelon-red', 'coral-plastic', 'milk-cream'],
  },
  'coral-plastic': {
    id: 'coral-plastic',
    texture: 'spark-grid',
    fillLight: '#B6443B',
    fillBottomLight: '#9B352D',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(255, 234, 230, 0.22)',
    fillDark: '#BE4B42',
    fillBottomDark: '#A33A32',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(255, 234, 230, 0.24)',
    fallbacks: ['brick-housing', 'tomato-sauce', 'pink-eraser'],
  },
  'berry-plum': {
    id: 'berry-plum',
    texture: 'cash-guilloche',
    fillLight: '#6A3C79',
    fillBottomLight: '#542D61',
    inkLight: LIGHT_INK,
    patternInkLight: 'rgba(248, 230, 255, 0.2)',
    fillDark: '#734284',
    fillBottomDark: '#5C326B',
    inkDark: LIGHT_INK,
    patternInkDark: 'rgba(248, 230, 255, 0.22)',
    fallbacks: ['red-wine', 'screen-cobalt', 'brick-housing'],
  },
  'air-sky': {
    id: 'air-sky',
    texture: 'cloud-wisp',
    fillLight: '#93C4DF',
    fillBottomLight: '#7AAFD0',
    inkLight: DARK_INK,
    patternInkLight: 'rgba(255, 255, 255, 0.45)',
    fillDark: '#8EC0DC',
    fillBottomDark: '#74AACB',
    inkDark: DARK_INK,
    patternInkDark: 'rgba(255, 255, 255, 0.4)',
    fallbacks: ['glacier-ice', 'clear-water', 'silver-metal'],
  },
};

const MATCH_RULES: Array<{ test: RegExp; preset: MaterialPresetId }> = [
  // Specific iconic foods & drinks first
  { test: /\b(watermelon|cherry|strawberry|raspberry)\b/, preset: 'watermelon-red' },
  { test: /\b(avocado)\b/, preset: 'avocado-green' },
  { test: /\b(eraser|blush|rose)\b/, preset: 'pink-eraser' },
  { test: /\b(honey|nectar|syrup|maple)\b/, preset: 'honey-amber' },
  { test: /\b(wine|cabernet|tannin|grape)\b/, preset: 'red-wine' },
  { test: /\b(pepperoni|salami|bacon|ham)\b/, preset: 'pepperoni-red' },
  { test: /\b(cheese|cheddar|yolk|mustard)\b/, preset: 'cheese-gold' },
  { test: /\b(tomato|ketchup|salsa|sauce)\b/, preset: 'tomato-sauce' },
  { test: /\b(beef|pork|chicken|meat|poultry|turkey|steak)\b/, preset: 'roasted-beef' },
  { test: /\b(cocoa|chocolate|espresso|coffee|roast)\b/, preset: 'cocoa-dark' },
  { test: /\b(hazelnut|peanut|almond|walnut|nut paste)\b/, preset: 'roasted-nut' },
  { test: /\b(milk|cream|creme|mozzarella|dairy|yogurt|egg white)\b/, preset: 'milk-cream' },
  { test: /\b(sugar|sucrose|fructose|glucose|sweetener|icing)\b/, preset: 'sugar-crystal' },
  { test: /\b(oil|butter|lard|grease|fat|margarine)\b/, preset: 'golden-oil' },
  { test: /\b(bun|dough|crust|bread|flour|wheat|potato|starch|fries|pasta|cereal|rice|grain|wafer|pastry)\b/, preset: 'toasted-bun' },
  { test: /\b(lettuce|pickle|spinach|veggie|produce|salad|forest|rainforest|woodland|tree|leaf|chlorophyll|grass|pasture|farm|crop|plant|fiber|pulp|apple|food scraps|leftovers|peels)\b/, preset: 'leaf-green' },

  // Liquids, oceans, ice, sky
  { test: /\b(ocean|sea|seas|marine|freight|shipping|cargo)\b/, preset: 'ocean-deep' },
  { test: /\b(ice|glacier|snow|antarctica|greenland|frost)\b/, preset: 'glacier-ice' },
  { test: /\b(water|moisture|juice|rain|freshwater|shower|tap|liquid|aqua|humidity)\b/, preset: 'clear-water' },
  { test: /\b(air|nitrogen|oxygen|breath|exhale|helium|atmosphere|wind|gas|vapor)\b/, preset: 'air-sky' },

  // Metals, minerals, physical craft
  { test: /\b(gold|24k|14k|18k|bullion)\b/, preset: 'pure-gold' },
  { test: /\b(silver|aluminum|magnesium|zinc|tin|foil|chrome)\b/, preset: 'silver-metal' },
  { test: /\b(copper|bronze|brass)\b/, preset: 'copper-metal' },
  { test: /\b(steel|iron|alloy|metal|wire|rim|hinge|blade)\b/, preset: 'brushed-steel' },
  { test: /\b(soot|carbon black|manganese|charcoal|coal|crude oil|asphalt)\b/, preset: 'carbon-black' },
  { test: /\b(rubber|tire|tread|latex)\b/, preset: 'rubber-charcoal' },
  { test: /\b(wood|cedar|lumber|cardboard|paper|book|pages|cork|bark)\b/, preset: 'cedar-wood' },
  { test: /\b(sand|desert|silica|quartz|limestone|shell|calcium|chalk|clay|mineral|salt|ash)\b/, preset: 'sand-desert' },
  { test: /\b(soil|dirt|compost|landfill|trash|scrap|mud|wastewater|sewage)\b/, preset: 'earth-soil' },
  { test: /\b(glass|window|screen|display|lens)\b/, preset: 'glacier-ice' },
  { test: /\b(plastic|polymer|foam|mesh|synthetic|wrapper|packaging|nylon|polyester)\b/, preset: 'coral-plastic' },
  { test: /\b(denim|jeans|fabric|cotton|cloth|clothes|textile|textiles|thread|sewing)\b/, preset: 'denim-twill' },

  // Money, housing, work, life, energy
  { test: /\b(house|housing|rent|mortgage|home|building|venue|catering|brick)\b/, preset: 'brick-housing' },
  { test: /\b(car|transport|commute|transit|truck|flight|airline|fuel|gasoline|diesel|road|highway)\b/, preset: 'asphalt-road' },
  { test: /\b(electric|power|heat|heating|sun|solar|lightning|energy|battery|ac|lamp|bulb)\b/, preset: 'electric-amber' },
  { test: /\b(sleep|dream|rem|bed|night|rest|awakening)\b/, preset: 'night-sleep' },
  { test: /\b(marketing|brand|ad|ads|artist|label|music|entertainment|leisure|fun|movie|ticket|studio)\b/, preset: 'berry-plum' },
  { test: /\b(profit|retail|cash|money|tax|budget|interest|wage|labor|salary|tip|store|bank|fee|cost|price)\b/, preset: 'cash-green' },
  { test: /\b(tech|phone|circuit|chip|server|platform|healthcare|medical|insurance|social security|school|work|office)\b/, preset: 'screen-cobalt' },
];

const FALLBACK_POOL: MaterialPresetId[] = [
  'clear-water',
  'cash-green',
  'electric-amber',
  'brick-housing',
  'screen-cobalt',
  'berry-plum',
  'cedar-wood',
  'silver-metal',
  'leaf-green',
  'copper-metal',
  'toasted-bun',
  'night-sleep',
];

function inferPresetCandidates(ing: Ingredient): MaterialPresetId[] {
  const candidates: MaterialPresetId[] = [];
  const nameLower = ing.name.toLowerCase();
  for (const rule of MATCH_RULES) {
    if (rule.test.test(nameLower) && !candidates.includes(rule.preset)) {
      candidates.push(rule.preset);
    }
  }
  const haystack = `${ing.descriptor} ${ing.id}`.toLowerCase();
  for (const rule of MATCH_RULES) {
    if (rule.test.test(haystack) && !candidates.includes(rule.preset)) {
      candidates.push(rule.preset);
    }
  }
  const fallbackByColor: Record<Ingredient['color'], MaterialPresetId> = {
    ochre: 'toasted-bun',
    cobalt: 'screen-cobalt',
    verdigris: 'cash-green',
    cinnabar: 'brick-housing',
    plum: 'berry-plum',
    amber: 'electric-amber',
    slate: 'asphalt-road',
  };
  const colorPick = fallbackByColor[ing.color] ?? 'asphalt-road';
  if (!candidates.includes(colorPick)) {
    candidates.push(colorPick);
  }
  return candidates;
}

function pickUnusedPreset(
  candidates: MaterialPresetId[],
  used: Set<MaterialPresetId>,
): MaterialPresetId {
  for (const candidate of candidates) {
    if (!used.has(candidate)) return candidate;
  }

  const primary = candidates[0];
  const preset = MATERIAL_PRESETS[primary];
  for (const candidate of preset.fallbacks) {
    if (!used.has(candidate)) return candidate;
  }
  for (const candidate of FALLBACK_POOL) {
    if (!used.has(candidate)) return candidate;
  }
  for (const candidate of Object.keys(MATERIAL_PRESETS) as MaterialPresetId[]) {
    if (!used.has(candidate)) return candidate;
  }
  return primary;
}

export function resolvePuzzleVisuals(
  ingredients: Ingredient[],
  theme: ThemeMode,
): ResolvedIngredientVisual[] {
  const used = new Set<MaterialPresetId>();
  const isDark = theme === 'dark';

  return ingredients.map((ing) => {
    const candidates = inferPresetCandidates(ing);
    const chosenId = pickUnusedPreset(candidates, used);
    used.add(chosenId);
    const preset = MATERIAL_PRESETS[chosenId];

    return {
      presetId: chosenId,
      texture: preset.texture,
      fill: isDark ? preset.fillDark : preset.fillLight,
      fillBottom: isDark ? preset.fillBottomDark : preset.fillBottomLight,
      ink: isDark ? preset.inkDark : preset.inkLight,
      patternInk: isDark ? preset.patternInkDark : preset.patternInkLight,
    };
  });
}
