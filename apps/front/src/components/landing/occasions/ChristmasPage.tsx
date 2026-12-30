import { Link } from '@tanstack/react-router';

import { SCREENS } from '../landing-screens';
import { OccasionPage } from './OccasionPage';

export const ChristmasPage = () => (
  <OccasionPage
    path="/liste-de-noel"
    title="La liste de Noël de toute la famille"
    intro="Un seul événement réunit les listes de chacun, des grands-parents aux enfants. Vous vous répartissez les cadeaux, et personne ne voit ce qui l'attend sous le sapin."
    action={
      <Link to="/register" search={{ redirectUrl: '/events/new' }}>
        Préparer notre Noël
      </Link>
    }
    screen={SCREENS.christmas.phone}
    screenAlt="L'événement « Noël en famille » et les listes de ses participants."
    steps={[
      {
        title: 'Créez votre Noël',
        text: "Un nom, une date, et vous invitez la famille par email. L'invitation arrive aussi à ceux qui n'ont pas encore de compte.",
      },
      {
        title: 'Chacun remplit sa liste',
        text: "Le lien d'un article, ou juste une idée écrite à la main. Les cœurs disent ce qui ferait le plus plaisir.",
      },
      {
        title: 'Vous vous répartissez les cadeaux',
        text: 'Réservez ce que vous offrez. Toute la famille le voit, sauf la personne qui recevra le cadeau.',
      },
    ]}
    features={{
      title: 'Pensé pour les Noëls à plusieurs',
      items: [
        {
          title: 'La liste des enfants, tenue par les parents',
          text: 'Créez une liste au nom de votre enfant et gérez-la à deux. Vous voyez qui a pris quoi, et vous évitez le même jouet en double.',
        },
        {
          title: 'Un gros cadeau à plusieurs',
          text: "Un vélo, une console ? Plusieurs personnes peuvent participer au même cadeau, et chacun voit avec qui l'acheter.",
        },
        {
          title: 'Vos idées sur la liste des autres',
          text: 'Vous savez ce qui plairait à votre sœur ? Ajoutez une suggestion sur sa liste. Tout le monde la voit, sauf elle.',
        },
        {
          title: 'Un rappel pour les retardataires',
          text: "Il manque la liste de votre frère, comme chaque année ? L'organisateur lui envoie un rappel par email, en deux clics.",
        },
      ],
    }}
    guide={{
      title: 'Comment faire une bonne liste de Noël',
      intro: 'Une bonne liste laisse le choix à ceux qui offrent. Quelques habitudes suffisent.',
      items: [
        {
          title: 'Commencez tôt',
          text: 'Ouvrez la liste dès novembre. Vos proches ont le temps de comparer les prix, et de commander sans stress.',
        },
        {
          title: 'Variez les prix',
          text: 'Un livre, un pull, un gros cadeau à partager : chacun trouve une idée à son budget.',
        },
        {
          title: 'Soyez précis',
          text: 'La taille, la couleur, le modèle : tout ce qui évite un échange en janvier.',
        },
        {
          title: "Mettez plus d'idées que de cadeaux",
          text: 'Avec quelques idées en trop, vous ne pouvez pas deviner ce qui vous attend.',
        },
        {
          title: "Pensez à ce qui ne s'achète pas",
          text: 'Une sortie, un repas, un coup de main pour des travaux : écrivez-le, sans lien ni prix.',
        },
        {
          title: "Reprenez les idées de l'an dernier",
          text: 'Quelques mois après la fête, les souhaits de votre ancienne liste peuvent être repris dans la nouvelle.',
        },
      ],
    }}
    faq={[
      {
        question: 'Faut-il que toute la famille crée un compte ?',
        answer:
          "Oui, pour rejoindre l'événement et réserver des cadeaux. Il est gratuit et se crée avec un email ou un compte Google. Les enfants n'en ont pas besoin : un parent tient leur liste.",
      },
      {
        question: 'Et si je veux juste montrer ma liste, sans événement ?',
        answer:
          'Créez une liste partagée par un lien et envoyez-le dans votre groupe de famille. Vos proches la voient sans compte, et en créent un gratuit pour réserver un cadeau.',
      },
      {
        question: 'Vais-je voir ce que ma famille a réservé pour moi ?',
        answer:
          'Non. Sur votre propre liste, vous ne voyez ni les réservations, ni les idées ajoutées par vos proches. Les autres voient ce qui est déjà pris.',
      },
      {
        question: 'Peut-on faire un seul cadeau chacun ?',
        answer:
          "Oui, avec un Secret Santa. Il se lance depuis l'événement : chacun tire au sort la personne à qui offrir, et va voir sa liste pour choisir.",
      },
    ]}
    genie="calendar"
    closing="On s'y met avant décembre ?"
  />
);
