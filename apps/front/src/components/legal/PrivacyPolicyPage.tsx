import { RouterLink } from '../common/RouterLink';
import { LegalContact, LegalPage, LegalSection } from './LegalPage';

export const PrivacyPolicyPage = () => (
  <LegalPage title="Politique de Confidentialité" updatedAt="23 décembre 2026">
    <p>
      Chez Wishlist, nous nous engageons à protéger votre vie privée et vos données personnelles. Cette politique de
      confidentialité explique comment nous collectons, utilisons, stockons et protégeons vos informations lorsque vous
      utilisez notre plateforme.
    </p>

    <LegalSection title="1. Informations que nous collectons">
      <p>
        <strong>Informations d'identification :</strong> Nom, prénom, adresse e-mail, photo de profil (optionnelle).
      </p>

      <p>
        <strong>Informations de contenu :</strong> Listes de souhaits, descriptions d'articles, commentaires et
        informations relatives aux événements que vous créez ou auxquels vous participez.
      </p>

      <p>
        <strong>Informations techniques :</strong> Adresse IP, type de navigateur, système d'exploitation, données de
        connexion et d'utilisation du service.
      </p>
    </LegalSection>

    <LegalSection title="2. Comment nous utilisons vos informations">
      <p>Nous utilisons vos données personnelles pour :</p>

      <ul>
        <li>Fournir et améliorer nos services</li>
        <li>Créer et gérer votre compte utilisateur</li>
        <li>Faciliter le partage de listes de souhaits avec vos proches</li>
        <li>Organiser les événements et le système de Secret Santa</li>
        <li>Vous envoyer des notifications importantes concernant votre compte</li>
        <li>Assurer la sécurité de la plateforme</li>
      </ul>
    </LegalSection>

    <LegalSection title="3. Partage des informations">
      <p>
        Nous ne vendons jamais vos données personnelles. Nous pouvons partager vos informations uniquement dans les cas
        suivants :
      </p>

      <ul>
        <li>Avec les utilisateurs que vous invitez à vos événements (nom, listes de souhaits partagées)</li>
        <li>Avec nos prestataires de services techniques (hébergement, analytics)</li>
        <li>Si la loi l'exige ou pour protéger nos droits légaux</li>
      </ul>
      <p>
        Quand vous suivez un lien partenaire, la boutique voit que vous venez de Wishlist. Nous ne lui transmettons ni
        votre nom, ni votre e-mail, ni le nom de la personne à qui le cadeau est destiné. Sa propre politique de
        confidentialité s'applique ensuite.
      </p>
    </LegalSection>

    <LegalSection title="4. Conservation des données">
      <p>
        Nous conservons vos données personnelles aussi longtemps que votre compte est actif ou selon les besoins pour
        vous fournir nos services. Vous pouvez demander la suppression de votre compte et de vos données à tout moment.
      </p>
    </LegalSection>

    <LegalSection title="5. Sécurité">
      <p>
        Nous mettons en place des mesures de sécurité techniques et organisationnelles appropriées pour protéger vos
        données contre l'accès non autorisé, la modification, la divulgation ou la destruction. Cela inclut le
        chiffrement des données sensibles et l'accès restreint aux informations personnelles.
      </p>
    </LegalSection>

    <LegalSection title="6. Vos droits (RGPD)">
      <p>Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez des droits suivants :</p>

      <ul>
        <li>
          <strong>Droit d'accès :</strong> Connaître les données que nous détenons sur vous
        </li>
        <li>
          <strong>Droit de rectification :</strong> Corriger des données inexactes
        </li>
        <li>
          <strong>Droit à l'effacement :</strong> Demander la suppression de vos données
        </li>
        <li>
          <strong>Droit à la portabilité :</strong> Récupérer vos données dans un format lisible
        </li>
        <li>
          <strong>Droit d'opposition :</strong> Vous opposer au traitement de vos données
        </li>
      </ul>
    </LegalSection>

    <LegalSection title="7. Cookies">
      <p>
        Nous utilisons des cookies essentiels pour le fonctionnement du site (authentification, préférences). Nous
        n'utilisons pas de cookies publicitaires. Vous pouvez gérer les cookies dans les paramètres de votre navigateur.
      </p>
      <p>
        Pour certaines boutiques partenaires, le réseau d'affiliation Awin dépose un cookie quand vous ouvrez leur lien,
        afin de relier votre achat à Wishlist. Il ne le fait que si vous l'avez accepté. Nous gardons votre réponse six
        mois sur votre appareil, et vous pouvez la changer à tout moment sur la page{' '}
        <RouterLink to="/funding">Comment Wishlist reste gratuit</RouterLink>.
      </p>
    </LegalSection>

    <LegalSection title="8. Modifications de cette politique">
      <p>
        Nous pouvons mettre à jour cette politique de confidentialité occasionnellement. Nous vous informerons de tout
        changement significatif par e-mail ou via notre plateforme.
      </p>
    </LegalSection>
    <LegalContact>
      <p>
        Pour toute question concernant cette politique de confidentialité ou pour exercer vos droits, vous pouvez nous
        contacter à l'adresse <strong>contact@wishlistapp.fr</strong>
      </p>
    </LegalContact>
  </LegalPage>
);
