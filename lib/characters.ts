export type CharacterId = 'bunny' | 'fox' | 'cat' | 'golden'

export type Character = {
  id: CharacterId
  name: string
  /** Short descriptor shown under the polaroid */
  tagline: string
  /** Two-line handwritten caption beside the slide counter */
  caption: [string, string]
  /** Two-line paragraph under the slide title */
  body: string
  /** Handwritten caption on the front of the polaroid */
  frontCap: string
  /** Handwritten caption on the back of the polaroid */
  backCaption: string
  /** Large handwritten line on the back of the polaroid */
  note: string
  /** Small square crop used for list headers and avatars */
  image: string
  /** Mid-size square crop used for the All-friends grid */
  thumb: string
  /** Photo printed inside the front of the polaroid */
  photo: string
  /** Accent colour used for the ambient aura */
  accent: string
  /** Full gradient the slide is painted with */
  gradient: string
  /** Two-stop wash used for the slide background layers */
  wash: { from: string; via: string; to: string }
}

/** Group photo printed inside the back of every polaroid */
export const GROUP_PHOTO = '/group.svg'

export const characters: Character[] = [
  {
    id: 'bunny',
    name: 'Bunny',
    tagline: 'Sweet & curious',
    caption: ['Ceramic, linen, and', 'quiet sunlit mornings.'],
    body: 'Soft, useful things — nothing loud, nothing rushed.',
    frontCap: 'Bunny, 2026',
    backCaption: 'Cozy little treasures and quiet sunlit mornings.',
    note: 'Sweet & curious, and full of wishes',
    image: '/portraits/bunny-sm.jpg',
    thumb: '/portraits/bunny-md.jpg',
    photo: '/portraits/bunny.jpg',
    accent: '#E88B99',
    gradient: 'linear-gradient(145deg, #E88B99 0%, #B95A6D 52%, #5E2A38 100%)',
    wash: { from: '#8d6e75', via: '#69424d', to: '#3a212a' },
  },
  {
    id: 'fox',
    name: 'Fox',
    tagline: 'Clever & playful',
    caption: ['Waxed notebooks and', 'detours after dark.'],
    body: 'Trails, strong coffee, anything that folds flat or cooks well.',
    frontCap: 'Fox, 2026',
    backCaption: 'Warm autumn trails and midnight espresso.',
    note: 'Clever & playful, always up for detours',
    image: '/portraits/fox-sm.jpg',
    thumb: '/portraits/fox-md.jpg',
    photo: '/portraits/fox.jpg',
    accent: '#E87A35',
    gradient: 'linear-gradient(145deg, #E87A35 0%, #B8532A 52%, #6E331F 100%)',
    wash: { from: '#8a5e4b', via: '#643c2f', to: '#392023' },
  },
  {
    id: 'golden',
    name: 'Golden',
    tagline: 'Loyal & cheerful',
    caption: ['Long walks, shared', 'snacks, good company.'],
    body: 'Food, long walks, and anything better done with four people.',
    frontCap: 'Golden, 2026',
    backCaption: 'Long walks, shared snacks, and every good boy.',
    note: 'Loyal & cheerful, the heart of the group',
    image: '/portraits/golden-sm.jpg',
    thumb: '/portraits/golden-md.jpg',
    photo: '/portraits/golden.jpg',
    accent: '#E5B77B',
    gradient: 'linear-gradient(145deg, #E5B77B 0%, #C08F4F 52%, #7A5530 100%)',
    wash: { from: '#866e5c', via: '#634738', to: '#392425' },
  },
  {
    id: 'cat',
    name: 'Cat',
    tagline: 'Wise & mysterious',
    caption: ['Brass lamps and the', 'best seat in the house.'],
    body: 'Warm light, quiet corners, a proper cup \u2014 kept for years.',
    frontCap: 'Cat, 2026',
    backCaption: 'Quiet corners and the best seat in the house.',
    note: 'Wise & mysterious, secret keeper',
    image: '/portraits/cat-sm.jpg',
    thumb: '/portraits/cat-md.jpg',
    photo: '/portraits/cat.jpg',
    accent: '#B18CD9',
    gradient: 'linear-gradient(145deg, #B18CD9 0%, #8663B0 52%, #4A3468 100%)',
    wash: { from: '#76617d', via: '#503857', to: '#332030' },
  },
]

export const charactersById = Object.fromEntries(
  characters.map((c) => [c.id, c]),
) as Record<CharacterId, Character>

export function isCharacterId(value: string): value is CharacterId {
  return value in charactersById
}
