import { RouterLink } from '../common/RouterLink';
import { LegalContact, LegalPage, LegalSection } from './LegalPage';

export const TermsOfServicePage = () => (
  <LegalPage title="Conditions Générales d'Utilisation" updatedAt="23 décembre 2026">
    <p>
      Bienvenue sur Wishlist ! Ces conditions générales d'utilisation régissent votre accès et votre utilisation de
      notre plateforme de partage de listes de souhaits et d'organisation d'événements.
    </p>

    <p className="mt-4 rounded-2xl bg-info-soft px-4 py-3 font-medium">
      En utilisant Wishlist, vous acceptez d'être lié par ces conditions. Si vous n'acceptez pas ces termes, veuillez ne
      pas utiliser notre service.
    </p>

    <LegalSection title="1. Description du service">
      <p>Wishlist est une plateforme gratuite qui permet aux utilisateurs de :</p>

      <ul>
        <li>Créer et gérer des listes de souhaits personnalisées</li>
        <li>Organiser des événements et inviter famille et amis</li>
        <li>Partager des listes de souhaits pour des occasions spéciales</li>
        <li>Participer à des tirages au sort Secret Santa</li>
        <li>Réserver des cadeaux pour éviter les doublons</li>
      </ul>
    </LegalSection>

    <LegalSection title="2. Conditions d'utilisation">
      <p>
        <strong>Âge minimum :</strong> Vous devez avoir au moins 13 ans pour utiliser Wishlist. Les utilisateurs de
        moins de 16 ans doivent obtenir le consentement parental.
      </p>

      <p>
        <strong>Compte utilisateur :</strong> Vous êtes responsable de maintenir la confidentialité de vos identifiants
        de connexion et de toutes les activités qui se produisent sous votre compte.
      </p>

      <p>
        <strong>Utilisation appropriée :</strong> Vous vous engagez à utiliser Wishlist de manière respectueuse et
        légale, sans porter atteinte aux droits d'autrui.
      </p>
    </LegalSection>

    <LegalSection title="3. Contenu utilisateur">
      <p>
        <strong>Propriété :</strong> Vous conservez tous les droits sur le contenu que vous publiez (listes,
        descriptions, photos). En publiant du contenu, vous nous accordez une licence d'utilisation nécessaire au
        fonctionnement du service.
      </p>

      <p>
        <strong>Responsabilité :</strong> Vous êtes seul responsable du contenu que vous publiez. Vous garantissez que
        ce contenu ne porte pas atteinte aux droits de tiers et respecte la législation applicable.
      </p>

      <p>
        <strong>Contenu interdit :</strong> Il est strictement interdit de publier du contenu :
      </p>

      <ul>
        <li>Illégal, diffamatoire, ou portant atteinte aux droits d'autrui</li>
        <li>À caractère violent, haineux, ou discriminatoire</li>
        <li>Contenant des virus ou codes malveillants</li>
        <li>Violant la propriété intellectuelle de tiers</li>
      </ul>
    </LegalSection>

    <LegalSection title="4. Gratuité et financement du service">
      <p>
        Wishlist est actuellement un service entièrement gratuit. Nous nous réservons le droit d'introduire des
        fonctionnalités premium payantes à l'avenir, mais les fonctionnalités de base resteront gratuites.
      </p>
      <p>
        Certains liens vers des boutiques peuvent être des liens partenaires : si vous achetez après les avoir suivis,
        la boutique peut nous verser une commission, sans changer votre prix. La vente se conclut entre vous et la
        boutique, selon ses propres conditions. La page{' '}
        <RouterLink to="/funding">Comment Wishlist reste gratuit</RouterLink> explique ces liens et permet de les
        désactiver.
      </p>
    </LegalSection>

    <LegalSection title="5. Disponibilité du service">
      <p>
        Nous nous efforçons de maintenir Wishlist disponible 24h/24 et 7j/7, mais nous ne pouvons garantir une
        disponibilité ininterrompue. Des interruptions peuvent survenir pour maintenance, mises à jour, ou en cas de
        problèmes techniques.
      </p>
    </LegalSection>

    <LegalSection title="6. Protection des données">
      <p>
        Le traitement de vos données personnelles est régi par notre{' '}
        <RouterLink to="/privacy" className="underline">
          Politique de Confidentialité
        </RouterLink>
        . Nous nous engageons à protéger votre vie privée conformément au RGPD.
      </p>
    </LegalSection>

    <LegalSection title="7. Limitation de responsabilité">
      <p>Wishlist est fourni "en l'état". Nous déclinons toute responsabilité concernant :</p>

      <ul>
        <li>La perte de données utilisateur</li>
        <li>Les dommages indirects résultant de l'utilisation du service</li>
        <li>Les contenus publiés par d'autres utilisateurs</li>
        <li>Les interruptions temporaires du service</li>
      </ul>
    </LegalSection>

    <LegalSection title="8. Résiliation">
      <p>
        <strong>Par vous :</strong> Vous pouvez supprimer votre compte à tout moment depuis les paramètres de votre
        profil. Cette action entraînera la suppression définitive de vos données personnelles.
      </p>

      <p>
        <strong>Par nous :</strong> Nous nous réservons le droit de suspendre ou supprimer votre compte en cas de
        violation de ces conditions, avec ou sans préavis.
      </p>
    </LegalSection>

    <LegalSection title="9. Modifications des conditions">
      <p>
        Nous pouvons modifier ces conditions générales à tout moment. Les modifications importantes vous seront
        notifiées par e-mail ou via l'interface de l'application. Votre utilisation continue du service après
        modification constitue votre acceptation des nouvelles conditions.
      </p>
    </LegalSection>

    <LegalSection title="10. Droit applicable">
      <p>
        Ces conditions sont régies par le droit français. Tout litige sera soumis à la juridiction des tribunaux
        français compétents.
      </p>
    </LegalSection>
    <LegalContact>
      <p>
        Pour toute question concernant ces conditions générales d'utilisation, vous pouvez nous contacter à l'adresse{' '}
        <strong>contact@wishlistapp.fr</strong>
      </p>
    </LegalContact>
  </LegalPage>
);
