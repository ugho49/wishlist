import { Link } from '@tanstack/react-router';

import { WishlistOccasion } from '../../../gql';
import { SCREENS } from '../landing-screens';
import { OccasionPage } from './OccasionPage';

export const BirthdayPage = () => (
  <OccasionPage
    path="/liste-anniversaire"
    title="Une liste d'anniversaire à envoyer d'un lien"
    intro="« Qu'est-ce qui te ferait plaisir ? » Répondez une fois pour toutes. Vos proches choisissent dans votre liste, et personne n'arrive avec le même cadeau."
    action={
      <Link to="/lists/new" search={{ occasion: WishlistOccasion.Birthday }}>
        Créer ma liste d'anniversaire
      </Link>
    }
    screen={SCREENS.listOfOwner.phone}
    screenAlt="La liste de Léa sur un téléphone : un casque, une plante, des lunettes de soleil, sans aucune réservation."
    steps={[
      {
        title: 'Donnez un nom à votre liste',
        text: '« Les 30 ans de Camille », une date si vous voulez, un mot pour vos proches. Le compte se crée juste après.',
      },
      {
        title: 'Ajoutez vos envies',
        text: "Collez le lien d'un article de n'importe quelle boutique, ou décrivez l'idée. Notez de un à cinq cœurs celles qui comptent le plus.",
      },
      {
        title: 'Envoyez le lien',
        text: "Par message, par email ou dans le groupe des copains. Vos proches ouvrent la liste sans s'inscrire.",
      },
    ]}
    features={{
      title: 'Pour votre anniversaire, ou celui de votre enfant',
      items: [
        {
          title: 'La surprise reste une surprise',
          text: 'Tant que vous gardez la surprise, vous ne voyez ni ce qui est réservé, ni par qui. Vos proches connectés, eux, le voient.',
        },
        {
          title: 'Un goûter sans doublon',
          text: 'Pour un enfant, désactivez « Garder la surprise » : vous suivez ce que chaque invité a choisi, et vous savez qui remercier.',
        },
        {
          title: 'Les bons détails',
          text: 'La pointure, la couleur, le tome qui manque : précisez-les sous chaque idée, pour éviter les échanges.',
        },
        {
          title: 'Une fête à organiser ?',
          text: 'Créez un événement à la place : vous invitez tout le monde, et plusieurs invités peuvent se partager un gros cadeau.',
        },
      ],
    }}
    guide={{
      title: "Que mettre sur une liste d'anniversaire ?",
      intro:
        "Le plus simple : notez vos envies toute l'année, quand elles viennent. Il ne restera qu'à envoyer le lien.",
      items: [
        {
          title: 'Des petites idées',
          text: 'Un livre, une plante, un jeu de cartes : pour ceux qui passent boire un verre.',
        },
        {
          title: 'Des expériences',
          text: "Un concert, un cours de poterie, un restaurant. Elles ne prennent pas de place dans l'armoire.",
        },
        {
          title: 'Un cadeau commun',
          text: 'Pour un compte rond, une seule grande envie que vos amis offrent ensemble.',
        },
        {
          title: "Du neuf et de l'occasion",
          text: 'Pas besoin de lien pour ajouter une idée : un vinyle trouvé en brocante convient aussi.',
        },
        {
          title: 'Pour un enfant',
          text: "Son âge, sa taille et ce qu'il a déjà. Les autres parents vous diront merci.",
        },
        {
          title: 'Le bon moment',
          text: 'Envoyez la liste deux à trois semaines avant la date, le temps de choisir et de recevoir le colis.',
        },
      ],
    }}
    faq={[
      {
        question: 'Mes invités doivent-ils créer un compte ?',
        answer:
          "Pas pour ouvrir la liste et aller voir les articles en boutique. Un compte gratuit est demandé pour réserver un cadeau : c'est ce qui évite les doublons.",
      },
      {
        question: 'Puis-je savoir qui offre quoi ?',
        answer:
          "C'est vous qui choisissez, à la création de la liste. Par défaut, une liste d'anniversaire garde la surprise. Désactivez l'option si vous préférez tout voir. Ce choix est définitif.",
      },
      {
        question: 'Puis-je mélanger plusieurs boutiques ?',
        answer:
          "Oui, sans limite d'enseigne. L'image est récupérée automatiquement quand le site le permet ; le nom et les détails, c'est vous qui les écrivez.",
      },
      {
        question: "Et l'année prochaine ?",
        answer:
          'Ajoutez votre date de naissance à votre profil : un message vous rappelle de préparer votre liste 30 jours avant.',
      },
    ]}
    genie="hello"
    closing="C'est pour quand ?"
  />
);
