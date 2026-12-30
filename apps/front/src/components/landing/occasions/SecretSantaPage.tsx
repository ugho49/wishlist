import { Link } from '@tanstack/react-router';

import { SCREENS } from '../landing-screens';
import { OccasionPage } from './OccasionPage';

export const SecretSantaPage = () => (
  <OccasionPage
    path="/tirage-secret-santa"
    title="Le tirage au sort de votre Secret Santa"
    intro="Un cadeau chacun, et le secret jusqu'au bout. Ajoutez les participants, lancez le tirage : chacun découvre par email à qui il offre son cadeau."
    action={<Link to="/secret-santas/new">Organiser mon Secret Santa</Link>}
    screen={SCREENS.secretSanta.phone}
    screenAlt="La boule de Noël qui révèle à qui offrir un cadeau."
    steps={[
      {
        title: 'Fixez les règles',
        text: "Un nom, la date de l'échange et un budget, pour que tout le monde joue dans la même cour.",
      },
      {
        title: 'Ajoutez les participants',
        text: 'Leurs prénoms et leurs emails, ou un lien à envoyer dans votre groupe : chacun rejoint le Secret Santa tout seul.',
      },
      {
        title: 'Lancez le tirage',
        text: 'Chacun reçoit un email et découvre son destinataire dans une boule de Noël. Même vous, vous ne saurez rien de plus.',
      },
    ]}
    features={{
      title: 'Plus simple que les papiers dans un chapeau',
      items: [
        {
          title: 'Les couples ne se tirent pas',
          text: "Dites qui ne doit pas tomber sur qui : les conjoints, les colocataires, ceux qui s'offrent déjà un cadeau.",
        },
        {
          title: 'Une liste pour chaque participant',
          text: 'Avec un compte gratuit, chacun note ce qui lui ferait plaisir. La personne qui a tiré son nom y trouve une idée, sans se dévoiler.',
        },
        {
          title: 'Organisez sans jouer',
          text: 'Vous pouvez lancer le tirage pour une équipe ou une classe sans y participer vous-même.',
        },
        {
          title: 'Un désistement ? On recommence',
          text: 'Annulez le tirage, changez les participants et relancez-le. Tout le monde est prévenu.',
        },
      ],
    }}
    guide={{
      title: 'Les règles du Secret Santa',
      intro:
        "On l'appelle aussi Père Noël secret ou cacahuète. Le principe est toujours le même, et il tient en quelques lignes.",
      items: [
        {
          title: 'Chacun tire un nom',
          text: 'Vous offrez un seul cadeau, à une seule personne, et vous en recevez un aussi.',
        },
        {
          title: 'Un budget pour tous',
          text: "Souvent 10 à 20 € entre collègues, un peu plus en famille. Annoncez-le dès l'invitation.",
        },
        {
          title: 'Le secret',
          text: "On ne dit rien avant l'échange. Certains le gardent même après, et laissent chercher.",
        },
        {
          title: 'Au bureau',
          text: "Préférez une idée qui plaît sans être intime : un café d'exception, un jeu, une plante.",
        },
        {
          title: 'En famille nombreuse',
          text: 'Un seul cadeau bien choisi remplace quinze petits, et les fêtes coûtent moins cher.',
        },
        {
          title: 'À distance',
          text: 'Le tirage se fait en ligne, les colis partent par la poste, et vous les ouvrez ensemble en visio.',
        },
      ],
    }}
    faq={[
      {
        question: 'Faut-il créer un compte ?',
        answer:
          "L'organisateur en crée un, gratuit, après avoir rempli le formulaire. Les participants ajoutés par email reçoivent leur tirage sans s'inscrire. Ceux qui passent par le lien d'invitation créent un compte pour rejoindre.",
      },
      {
        question: 'Combien faut-il être ?',
        answer:
          'Le tirage se lance à partir de deux participants. Mais à trois, chacun devine vite qui a tiré qui : pour un vrai secret, soyez au moins quatre.',
      },
      {
        question: "L'organisateur voit-il le résultat ?",
        answer: "Non. S'il participe, il ne voit que le nom qu'il a tiré, comme tout le monde.",
      },
      {
        question: 'Est-ce gratuit ?',
        answer: 'Oui, sans publicité et sans option payante, pour une famille comme pour une équipe.',
      },
    ]}
    genie="santa"
    closing="Qui tirera votre nom ?"
  />
);
