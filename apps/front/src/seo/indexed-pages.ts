export const SITE_URL = 'https://wishlistapp.fr';

type IndexedPage = {
  /** About 50 characters: the results cut the end, where the name of the site is added. */
  title: string;
  /** About 150 characters, shown under the title in the results. */
  description: string;
  /**
   * `false` for a page where people type as soon as it shows: only its title and its description are written in the HTML,
   * since the app erases what the build wrote when it starts.
   */
  prerendered: boolean;
};

/**
 * The pages that search engines may show, and nothing else: the others hold private data, or are only a step of the app.
 * The build writes each of them as a file, and lists them in the sitemap (see `prerender-pages.ts`).
 */
export const INDEXED_PAGES = {
  '/': {
    title: 'Liste de souhaits en ligne gratuite, à partager',
    description:
      'Créez votre liste de cadeaux et partagez-la avec vos proches. Ils se répartissent les cadeaux sans doublon, et vous gardez la surprise. Gratuit et sans publicité.',
    prerendered: true,
  },
  '/liste-de-noel': {
    title: 'Liste de Noël en ligne, gratuite et en famille',
    description:
      'Réunissez les listes de Noël de toute la famille au même endroit. Chacun réserve ses cadeaux sans doublon, et la surprise reste entière. Gratuit, sans publicité.',
    prerendered: true,
  },
  '/liste-anniversaire': {
    title: "Liste d'anniversaire en ligne gratuite, à partager",
    description:
      "Créez votre liste d'anniversaire, ou celle de votre enfant, et envoyez un seul lien. Vos proches réservent leur cadeau, et personne n'offre deux fois la même chose.",
    prerendered: true,
  },
  '/liste-de-naissance': {
    title: 'Liste de naissance en ligne gratuite, toutes boutiques',
    description:
      'Réunissez les articles de toutes les boutiques sur une seule liste de naissance, avec la bonne taille et la bonne couleur. Un lien à partager, sans doublon.',
    prerendered: true,
  },
  '/liste-de-mariage': {
    title: 'Liste de mariage en ligne gratuite, sans commission',
    description:
      "Une liste de mariage avec les cadeaux de n'importe quelle boutique, et un seul lien pour vos invités. Ils voient ce qui est déjà pris. Gratuit et sans commission.",
    prerendered: true,
  },
  '/tirage-secret-santa': {
    title: 'Secret Santa en ligne : tirage au sort gratuit',
    description:
      "Organisez votre Secret Santa : budget, exclusions, tirage au sort en ligne et résultat par email. Les participants ajoutés par email n'ont pas besoin de compte.",
    prerendered: true,
  },
  '/login': {
    title: 'Connexion',
    description: 'Connectez-vous à Wishlist pour retrouver vos listes, vos événements et les cadeaux que vous offrez.',
    prerendered: false,
  },
  '/register': {
    title: 'Créer un compte gratuit',
    description:
      'Créez votre compte Wishlist avec un email ou Google, et partagez votre liste de souhaits avec vos proches.',
    prerendered: false,
  },
  '/privacy': {
    title: 'Politique de confidentialité',
    description: 'Quelles données Wishlist garde, à quoi elles servent, qui les voit et comment les faire effacer.',
    prerendered: true,
  },
  '/terms': {
    title: "Conditions générales d'utilisation",
    description:
      "Les conditions d'utilisation de Wishlist : vos droits et vos obligations quand vous utilisez le service.",
    prerendered: true,
  },
  '/legal': {
    title: 'Mentions légales',
    description: 'Qui édite Wishlist, qui héberge le site et comment nous écrire.',
    prerendered: true,
  },
} as const satisfies Record<string, IndexedPage>;

export type IndexedPath = keyof typeof INDEXED_PAGES;

export const INDEXED_PATHS = Object.keys(INDEXED_PAGES) as IndexedPath[];

export const pageUrl = (path: IndexedPath) => `${SITE_URL}${path}`;
