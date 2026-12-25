/**
 * Fictional people and wishes shown in the landing page examples. Everything here must match
 * what the app really does: no prices (items have none), real labels, real behaviours.
 */
export type Wish = {
  emoji: string;
  name: string;
  details: string;
  /** Preference level, 1 to 5 hearts. */
  hearts: number;
  /** First names of the relatives offering it. Hidden from the list owner. */
  takers: string[];
};

export const LIST_OWNER = 'Léa';

export const BIRTHDAY_WISHES: Wish[] = [
  {
    emoji: '🎧',
    name: 'Casque audio sans fil',
    details: 'Coloris crème si possible',
    hearts: 5,
    takers: ['Camille', 'Thomas'],
  },
  { emoji: '👟', name: 'Baskets en toile', details: 'Pointure 39', hearts: 4, takers: ['Hugo'] },
  { emoji: '🪴', name: 'Monstera en pot', details: 'Environ 30 cm', hearts: 3, takers: [] },
];

/** On a list shared by link, guests see that a gift is taken, never by whom. */
export type PublicWish = Pick<Wish, 'emoji' | 'name' | 'details'> & { taken: boolean };

export const BABY_WISHES: PublicWish[] = [
  { emoji: '📚', name: 'Livres en tissu', details: 'Pour les premiers mois', taken: false },
  { emoji: '🧸', name: 'Doudou lapin', details: 'En coton bio', taken: true },
  { emoji: '🛏️', name: 'Gigoteuse', details: 'Taille 0-6 mois', taken: true },
];

export const WEDDING_WISHES: PublicWish[] = [
  { emoji: '🍽️', name: 'Service en grès', details: 'Six assiettes', taken: false },
  { emoji: '🍲', name: 'Cocotte en fonte', details: 'Ronde, 24 cm', taken: true },
  { emoji: '🧺', name: 'Panier en osier', details: 'Anses en cuir', taken: true },
];
