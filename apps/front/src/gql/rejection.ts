/**
 * Helpers for working with GraphQL result unions.
 *
 * Every query/mutation in the API returns a discriminated union of a success
 * type plus typed rejections (ValidationRejection, UnauthorizedRejection,
 * NotFoundRejection, ForbiddenRejection, BusinessRuleRejection,
 * InternalErrorRejection). GraphQL
 * always responds with HTTP 200, so rejections arrive as data, not errors:
 * every call site must narrow the union and decide what UI each case gets.
 *
 * Call sites match results with ts-pattern: success member(s) and noteworthy
 * rejections get their own `.with()` case, `rejectionPattern` catches the
 * remaining rejections with `rejectionMessage` as default user-facing message,
 * and `.exhaustive()` guarantees no case is ever missed:
 *
 *   match(res.changeUserPassword)
 *     .with({ __typename: 'VoidOutput' }, () => ...)
 *     .with({ __typename: 'ValidationRejection' }, () => ...)
 *     .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
 *     .exhaustive()
 *
 * `isRejection` narrows a result union outside of match expressions (e.g.
 * deriving query data).
 */

import { P } from 'ts-pattern';

import { BusinessRuleCode } from './__generated__/types';

const REJECTION_TYPENAMES = [
  'ValidationRejection',
  'BusinessRuleRejection',
  'UnauthorizedRejection',
  'ForbiddenRejection',
  'NotFoundRejection',
  'InternalErrorRejection',
] as const;

export type RejectionTypename = (typeof REJECTION_TYPENAMES)[number];

type WithTypename = { __typename: string };

export type RejectionOf<R extends WithTypename> = Extract<R, { __typename: RejectionTypename }>;
export type SuccessOf<R extends WithTypename> = Exclude<R, { __typename: RejectionTypename }>;

export function isRejection<R extends WithTypename>(result: R): result is RejectionOf<R> {
  return (REJECTION_TYPENAMES as readonly string[]).includes(result.__typename);
}

/**
 * ts-pattern pattern matching every rejection member of a result union,
 * whatever subset of rejection types the union declares.
 */
export const rejectionPattern = { __typename: P.string.endsWith('Rejection') } as const;

const DEFAULT_MESSAGES: Record<RejectionTypename, string> = {
  ValidationRejection: 'Certaines informations saisies sont invalides',
  BusinessRuleRejection: 'Cette action ne peut pas être effectuée',
  UnauthorizedRejection: 'Votre session a expiré. Reconnectez-vous pour effectuer cette action',
  ForbiddenRejection: "Vous n'avez pas les droits nécessaires pour effectuer cette action",
  NotFoundRejection: "Cette ressource n'existe pas ou a été supprimée",
  InternalErrorRejection: "Une erreur s'est produite. Veuillez réessayer plus tard",
};

/** What to tell the user for each business rule. A call site only handles a code itself when it says or does more. */
const BUSINESS_RULE_MESSAGES: Record<BusinessRuleCode, string> = {
  [BusinessRuleCode.WrongOldPassword]: "L'ancien mot de passe est incorrect",
  [BusinessRuleCode.InvalidUserMerge]: 'Ces utilisateurs ne peuvent pas être fusionnés',
  [BusinessRuleCode.UserInStartedSecretSanta]:
    'Cette personne fait partie du Secret Santa déjà tiré : annulez le tirage avant de la retirer',
  [BusinessRuleCode.RateLimited]: 'Trop de tentatives. Veuillez réessayer plus tard',
  [BusinessRuleCode.EmailAlreadyTaken]: 'Cette adresse email est déjà utilisée par un autre compte',
  [BusinessRuleCode.InvalidWishlistManagement]:
    "Le co-propriétaire doit être différent du propriétaire, et le mode surprise n'en autorise pas",
  [BusinessRuleCode.NotificationCannotBeDisabled]: 'Cette notification ne peut pas être désactivée',
  [BusinessRuleCode.PushNotConfigured]: 'Les notifications ne sont pas disponibles pour le moment',
  [BusinessRuleCode.SecretSantaAlreadyStarted]: 'Le tirage est déjà fait : annulez-le pour changer les participants',
  [BusinessRuleCode.ItemAlreadyReserved]: "Quelqu'un a déjà réservé ce souhait",
  [BusinessRuleCode.EventHasWishlists]:
    'Des listes sont encore liées à cet évènement : retirez-les avant de le supprimer',
  [BusinessRuleCode.EventHasStartedSecretSanta]: "Annulez le tirage du Secret Santa avant de supprimer l'évènement",
  [BusinessRuleCode.EventFinished]: "La date est passée, ce n'est plus possible",
  [BusinessRuleCode.AttendeeAlreadyInvited]: 'Cette personne participe déjà à cet évènement',
  [BusinessRuleCode.EmailUnchanged]: "C'est déjà votre adresse email",
  [BusinessRuleCode.EmailChangeAlreadyPending]:
    'Un changement est déjà en attente : ouvrez le lien reçu par email, ou annulez-le',
  [BusinessRuleCode.IdentityNotConfirmed]: "Nous n'avons pas pu vérifier que c'est bien vous",
  [BusinessRuleCode.EmailNotVerified]: "Confirmez d'abord votre adresse email",
  [BusinessRuleCode.InvalidVerificationCode]: "Ce code n'est pas le bon, ou il n'est plus valable",
  [BusinessRuleCode.TooManyReservations]: 'Vous avez déjà réservé 10 cadeaux sur cette liste',
  [BusinessRuleCode.InvalidVerificationLink]: "Ce lien n'est plus valable, demandez-en un nouveau",
  [BusinessRuleCode.GoogleAccountAlreadyLinked]: 'Ce compte Google est déjà lié à un compte Wishlist',
  [BusinessRuleCode.GoogleEmailNotVerified]: "L'adresse email de ce compte Google n'est pas vérifiée",
  [BusinessRuleCode.SecretSantaDrawImpossible]:
    "Le tirage est impossible : avec ces exclusions, quelqu'un n'aurait personne à qui offrir",
  [BusinessRuleCode.TooManyEvents]: "Cette liste est déjà liée au nombre maximum d'évènements",
  [BusinessRuleCode.SurpriseListRequired]: 'Dans un Secret Santa sans évènement, les listes restent en mode surprise',
  [BusinessRuleCode.SecretSantaAlreadyExists]: 'Cet évènement a déjà un Secret Santa : actualisez la page pour le voir',
  [BusinessRuleCode.AlreadyInSecretSanta]: 'Une de ces personnes participe déjà au Secret Santa',
  [BusinessRuleCode.InvalidSecretSantaExclusion]: "On ne peut pas s'exclure soi-même du tirage",
  [BusinessRuleCode.GoogleProfileIncomplete]:
    'Google ne nous a pas donné votre nom complet ou votre adresse : inscrivez-vous plutôt avec votre email',
  [BusinessRuleCode.GoogleAccountUnknown]:
    "Aucun compte Wishlist n'utilise cette adresse Google : créez d'abord un compte",
  [BusinessRuleCode.PasswordCannotBeUnlinked]: 'La connexion par mot de passe ne peut pas être retirée',
  [BusinessRuleCode.OnlyWayToSignIn]: "C'est votre seul moyen de connexion : choisissez d'abord un mot de passe",
};

export type ExplainableRejection =
  | { __typename: Exclude<RejectionTypename, 'BusinessRuleRejection'> }
  // The document has to ask for the `code`: without it there is nothing to explain.
  | { __typename: 'BusinessRuleRejection'; code: BusinessRuleCode };

export function rejectionMessage(rejection: ExplainableRejection): string {
  return rejection.__typename === 'BusinessRuleRejection'
    ? BUSINESS_RULE_MESSAGES[rejection.code]
    : DEFAULT_MESSAGES[rejection.__typename];
}
