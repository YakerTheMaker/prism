export const DARK_STYLE_TEMPLATE_CHANGE_EVENT = 'prism-dark-style-template-change';
export const DARK_STYLE_TEMPLATE_STORAGE_KEY = 'prism-dark-style-template';

export const DARK_STYLE_TEMPLATES = [
  {
    id: 'expressive',
    name: 'Material 3 Expressive Dark',
    description: 'Android 17 default. Tonal charcoal, violet and cyan accents.',
    swatches: ['#121316', '#1C1D22', '#C7B8FF', '#7DE7F2'],
  },
  {
    id: 'oled',
    name: 'True OLED Midnight',
    description: 'Pure black, quiet borders, amber and teal highlights.',
    swatches: ['#000000', '#0D0F12', '#F6BD60', '#57D3C4'],
  },
  {
    id: 'warm',
    name: 'Warm Nightstand / e-Paper Dark',
    description: 'Warm espresso-charcoal, cream text, terracotta and sage.',
    swatches: ['#161311', '#211D19', '#EDE6DC', '#C98568'],
  },
  {
    id: 'glass',
    name: 'Frosted Glass & Blur',
    description: 'Translucent slate surfaces with subtle blur and color.',
    swatches: ['#10151D', '#29313D', '#AFC9FF', '#7CE0D2'],
  },
] as const;

export type DarkStyleTemplateId = (typeof DARK_STYLE_TEMPLATES)[number]['id'];
export const DEFAULT_DARK_STYLE_TEMPLATE: DarkStyleTemplateId = 'expressive';

export function isDarkStyleTemplate(value: unknown): value is DarkStyleTemplateId {
  return DARK_STYLE_TEMPLATES.some((template) => template.id === value);
}

export function applyDarkStyleTemplate(value: unknown): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.darkTemplate = isDarkStyleTemplate(value)
    ? value
    : DEFAULT_DARK_STYLE_TEMPLATE;
}
