import { RouterLink, TextLink } from '../common/RouterLink';
import { LegalContact, LegalContactLink, LegalPage, LegalSection } from './LegalPage';
import { MeasurementSwitch } from './MeasurementSwitch';

/** Everything here must match what the app does: change it with the code, and its date too. */
export const PrivacyPolicyPage = () => (
  <LegalPage title="Politique de confidentialité" updatedAt="30 décembre 2026">
    <p>
      Cette page dit quelles données Wishlist garde, à quoi elles servent, qui les voit et comment les faire effacer.
      Wishlist ne les vend pas et n'affiche pas de publicité.
    </p>

    <LegalSection title="1. Qui est responsable de vos données">
      <p>
        La personne qui édite Wishlist, nommée avec les hébergeurs dans les{' '}
        <RouterLink to="/legal">mentions légales</RouterLink>. Elle répond à l'adresse <LegalContactLink />.
      </p>
    </LegalSection>

    <LegalSection title="2. Les données que nous gardons">
      <ul>
        <li>
          <strong>Votre compte&nbsp;:</strong> prénom, nom, adresse email, et mot de passe sous une forme qui ne permet
          pas de le relire. Si vous les donnez&nbsp;: photo, date de naissance et comment vous avez connu Wishlist.
        </li>
        <li>
          <strong>La connexion avec Google</strong>, si vous l'utilisez&nbsp;: l'identifiant, le nom, l'adresse email et
          la photo de votre compte Google.
        </li>
        <li>
          <strong>Ce que vous créez&nbsp;:</strong> listes, souhaits, images, évènements, réservations et tirages de
          Secret Santa.
        </li>
        <li>
          <strong>Vos appareils&nbsp;:</strong> à chaque connexion, l'adresse IP, le navigateur, le système et le modèle
          de l'appareil, et l'abonnement aux notifications si vous l'activez.
        </li>
        <li>
          <strong>Votre usage du site&nbsp;:</strong> les pages ouvertes, les endroits touchés à l'écran et les actions
          faites, comme créer une liste ou réserver un cadeau, avec la boutique d'où vient un souhait. Jamais ce que
          vous écrivez, ni le nom d'une liste, d'un souhait ou d'une personne.
        </li>
        <li>
          <strong>Les journaux techniques&nbsp;:</strong> les demandes reçues par notre serveur, avec leur date,
          l'adresse IP et, si vous êtes connecté, l'identifiant et l'adresse email de votre compte.
        </li>
      </ul>
      <p>
        Une partie peut venir de quelqu'un d'autre&nbsp;: la personne qui vous invite saisit votre adresse email, et
        parfois votre prénom.
      </p>
    </LegalSection>

    <LegalSection title="3. À quoi elles servent">
      <ul>
        <li>
          <strong>Faire fonctionner Wishlist</strong> (compte, listes, évènements, tirages, emails et
          notifications)&nbsp;: c'est le service prévu par nos{' '}
          <RouterLink to="/terms">conditions d'utilisation</RouterLink>.
        </li>
        <li>
          <strong>Transmettre les invitations</strong> envoyées à quelqu'un qui n'a pas de compte&nbsp;: c'est l'intérêt
          légitime de la personne qui invite.
        </li>
        <li>
          <strong>Vous annoncer les nouveautés de Wishlist</strong>, de temps en temps&nbsp;: c'est notre intérêt
          légitime. Un lien en bas de chaque mail permet de ne plus les recevoir.
        </li>
        <li>
          <strong>Protéger les comptes et réparer les pannes</strong> (appareils connectés, journaux techniques)&nbsp;:
          c'est notre intérêt légitime.
        </li>
        <li>
          <strong>Savoir comment le site est utilisé et l'améliorer</strong> (mesure d'audience, activation progressive
          des nouveautés)&nbsp;: c'est notre intérêt légitime.
        </li>
      </ul>
      <p>
        Votre photo, votre date de naissance et la question sur la façon dont vous nous avez connus sont facultatives.
        La date de naissance sert à vous écrire 30 jours avant votre anniversaire.
      </p>
    </LegalSection>

    <LegalSection title="4. Qui voit quoi dans Wishlist">
      <ul>
        <li>
          <strong>Les participants de vos évènements</strong> voient votre nom, votre photo et les listes que vous y
          partagez. Ils peuvent retrouver votre nom pour vous inviter à un autre évènement.
        </li>
        <li>
          <strong>Votre adresse email</strong> n'est montrée qu'aux organisateurs des évènements auxquels vous
          participez.
        </li>
        <li>
          <strong>Une liste publique</strong> est lisible par toute personne qui a son lien, même sans compte&nbsp;:
          elle y voit les souhaits et le prénom de ceux qui gèrent la liste, jamais qui a réservé.
        </li>
        <li>
          <strong>Vos réservations</strong> sont visibles des autres participants, mais cachées à ceux qui gèrent une
          liste en mode surprise. Sans ce mode, ils voient aussi qui offre quoi.
        </li>
        <li>
          <strong>La personne qui administre le site</strong> peut consulter les comptes et leur contenu, pour vous
          aider ou traiter un abus.
        </li>
      </ul>
    </LegalSection>

    <LegalSection title="5. Les prestataires qui les reçoivent">
      <ul>
        <li>
          <strong>OVH</strong> (France)&nbsp;: le serveur de l'application.
        </li>
        <li>
          <strong>Google Firebase</strong>&nbsp;: le site, les photos de profil et les images que vous envoyez.
        </li>
        <li>
          <strong>Google</strong>&nbsp;: le bouton «&nbsp;Se connecter avec Google&nbsp;», chargé sur les pages de
          connexion, d'inscription et de profil.
        </li>
        <li>
          <strong>Google Analytics</strong>&nbsp;: la mesure d'audience (pages vues, appareil, région approximative).
        </li>
        <li>
          <strong>PostHog</strong> (société américaine, données gardées dans l'Union européenne)&nbsp;: la mesure de
          l'usage du site, avec le type d'appareil, la région approximative et les erreurs rencontrées. Si vous êtes
          connecté, il reçoit l'identifiant de votre compte, sans votre nom ni votre adresse email.
        </li>
        <li>
          <strong>Resend</strong> (États-Unis)&nbsp;: l'envoi des emails, donc votre adresse et le contenu du message.
        </li>
        <li>
          <strong>LaunchDarkly</strong> (États-Unis)&nbsp;: l'activation progressive des nouveautés. Si vous êtes
          connecté, il reçoit l'identifiant, le nom et l'adresse email de votre compte.
        </li>
        <li>
          <strong>Datadog</strong> (États-Unis)&nbsp;: les journaux techniques.
        </li>
        <li>
          <strong>L'éditeur de votre navigateur</strong> (Google, Apple, Mozilla ou Microsoft)&nbsp;: la livraison des
          notifications push, dont il ne peut pas lire le contenu.
        </li>
      </ul>
      <p>
        L'image d'un souhait peut venir du site du marchand. Votre navigateur la charge alors depuis ce site, qui voit
        votre adresse IP mais pas la page que vous regardez.
      </p>
      <p>
        Certaines de ces entreprises traitent des données hors de l'Union européenne, surtout aux États-Unis. Ces
        transferts s'appuient sur le cadre de protection des données UE-États-Unis (Data Privacy Framework) ou sur les
        clauses contractuelles types de la Commission européenne.
      </p>
    </LegalSection>

    <LegalSection title="6. Combien de temps elles sont gardées">
      <ul>
        <li>
          <strong>Votre compte et vos contenus&nbsp;:</strong> jusqu'à ce que vous les supprimiez. Un compte inactif
          n'est pas effacé automatiquement.
        </li>
        <li>
          <strong>Vos appareils&nbsp;:</strong> 6 mois après la déconnexion, et au plus tard à la suppression du compte.
        </li>
        <li>
          <strong>L'adresse d'un invité sans compte&nbsp;:</strong> jusqu'à ce que l'invitation ou l'évènement soit
          supprimé, ou que l'invité la fasse effacer.
        </li>
        <li>
          <strong>La mesure de l'usage du site par PostHog&nbsp;:</strong> un an.
        </li>
        <li>
          <strong>
            Les emails envoyés, la mesure d'audience par Google Analytics et les journaux techniques&nbsp;:
          </strong>{' '}
          pour la durée prévue par le prestataire qui les garde.
        </li>
      </ul>
    </LegalSection>

    <LegalSection title="7. Supprimer votre compte">
      <p>
        Vous pouvez le faire vous-même depuis votre profil, onglet Informations. C'est immédiat et définitif&nbsp;:
        votre compte, vos listes, vos images et vos réservations sont effacés.
      </p>
      <p>
        Ce que vous partagez reste aux autres&nbsp;: une liste gérée à deux revient à l'autre personne, et un évènement
        que vous organisez à un autre participant inscrit. Dans un Secret Santa déjà tiré, votre place reste, sans votre
        nom. La mesure de l'usage du site ne garde que l'identifiant d'un compte qui n'existe plus.
      </p>
    </LegalSection>

    <LegalSection title="8. Vous êtes invité sans avoir de compte">
      <p>
        Quelqu'un a saisi votre adresse pour vous convier à un évènement ou à un Secret Santa. Elle ne sert qu'à cela.
        Pour la faire effacer et ne plus recevoir ces emails, suivez le lien en bas de l'un d'eux, sans créer de compte,
        ou écrivez-nous.
      </p>
    </LegalSection>

    <LegalSection title="9. Vos droits">
      <p>
        Vous pouvez demander à consulter vos données, à les corriger, à les effacer, à en limiter l'usage ou à en
        recevoir une copie, et vous opposer aux usages fondés sur l'intérêt légitime. Écrivez à <LegalContactLink />
        &nbsp;: nous répondons dans un délai d'un mois.
      </p>
      <p>
        Si la réponse ne vous convient pas, vous pouvez vous adresser à la{' '}
        <TextLink href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">
          CNIL
        </TextLink>
        .
      </p>
    </LegalSection>

    <LegalSection title="10. Cookies et stockage sur votre appareil">
      <ul>
        <li>
          <strong>Wishlist</strong> ne dépose pas de cookie. Il garde dans votre navigateur ce qu'il faut pour rester
          connecté, le thème choisi et les formulaires commencés.
        </li>
        <li>
          <strong>Google Analytics</strong> dépose les cookies «&nbsp;_ga&nbsp;» et «&nbsp;_ga_…&nbsp;» à votre arrivée
          sur le site, pour deux ans au plus. Il n'est pas chargé sur les pages dont l'adresse est secrète, comme une
          liste publique ou un tirage.
        </li>
        <li>
          <strong>PostHog</strong> ne garde rien dans votre navigateur. Nos demandes vers lui passent par
          l'adresse&nbsp;p.wishlistapp.fr.
        </li>
        <li>
          <strong>LaunchDarkly</strong> garde dans votre navigateur un identifiant tiré au hasard.
        </li>
      </ul>
      <p>
        Vous pouvez refuser la mesure d'audience, par Google Analytics comme par PostHog. Le choix vaut pour cet
        appareil, et Wishlist fonctionne de la même façon sans elle.
      </p>
      <MeasurementSwitch />
    </LegalSection>

    <LegalSection title="11. Enfants">
      <p>
        Il faut avoir au moins 15 ans pour créer un compte. La liste d'un enfant plus jeune se tient depuis le compte
        d'un parent. Si un enfant a créé un compte, écrivez-nous et nous l'effacerons.
      </p>
    </LegalSection>

    <LegalSection title="12. Modifications">
      <p>Un changement important de cette page est annoncé par email ou sur le site.</p>
    </LegalSection>

    <LegalContact>Pour toute question sur vos données, écrivez à</LegalContact>
  </LegalPage>
);
