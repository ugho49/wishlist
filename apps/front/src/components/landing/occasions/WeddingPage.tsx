import { Link } from '@tanstack/react-router';

import { WishlistOccasion } from '../../../gql';
import { SCREENS } from '../landing-screens';
import { OccasionPage } from './OccasionPage';

export const WeddingPage = () => (
  <OccasionPage
    path="/liste-de-mariage"
    title="Une liste de mariage, un lien pour tous vos invités"
    intro="Choisissez des cadeaux dans toutes les boutiques, sans être liés à une enseigne. Vos invités ouvrent la liste sans s'inscrire et voient ce qui est déjà pris."
    action={
      <Link to="/lists/new" search={{ occasion: WishlistOccasion.Wedding }}>
        Créer notre liste de mariage
      </Link>
    }
    screen={SCREENS.wedding.phone}
    screenAlt="La liste de mariage de Camille et Paul, avec un bouton « Je l'offre » sous chaque idée."
    steps={[
      {
        title: 'Créez la liste à vos deux noms',
        text: 'La date du mariage, un mot pour vos invités, et la page existe. Vous pourrez y ajouter votre photo.',
      },
      {
        title: 'Choisissez vos cadeaux',
        text: "Le lien d'un article, d'un week-end ou d'un cours de cuisine. Les cœurs montrent ce qui vous tient le plus à cœur.",
      },
      {
        title: 'Glissez le lien dans le faire-part',
        text: "Ou sur votre site de mariage, ou dans le message d'invitation. Il reste le même tant que vous n'en créez pas un nouveau.",
      },
    ]}
    features={{
      title: 'Une liste libre, sans intermédiaire',
      items: [
        {
          title: 'Aucune commission',
          text: "Vos invités achètent directement dans la boutique. Rien ne passe par Wishlist, donc rien n'est prélevé.",
        },
        {
          title: 'Toutes les enseignes, et les autres',
          text: "Une grande marque, un artisan, une nuit dans un refuge : ce qui a une adresse sur internet s'ajoute, et le reste s'écrit.",
        },
        {
          title: 'Fini les trois grille-pain',
          text: "Dès qu'un invité réserve un cadeau, les autres le voient marqué « Déjà réservé ».",
        },
        {
          title: 'Des remerciements sans oubli',
          text: "Par défaut, vous voyez qui offre quoi. Pratique au moment d'écrire les cartes, après la fête.",
        },
      ],
    }}
    guide={{
      title: 'Bien préparer sa liste de mariage',
      intro: "Vos invités n'ont ni les mêmes goûts, ni le même budget. Une liste variée met tout le monde à l'aise.",
      items: [
        {
          title: 'Pour la table',
          text: "Un service, de beaux verres, un plat à partager : les classiques plaisent toujours à ceux qui aiment l'objet qui reste.",
        },
        {
          title: 'Pour la maison',
          text: 'Du linge de lit, une lampe, un robot de cuisine, la plante qui manque au salon.',
        },
        { title: 'À vivre à deux', text: 'Une nuit au bord de la mer, une dégustation, des places de concert.' },
        {
          title: 'Du plus petit au plus grand',
          text: 'Prévoyez des idées à 20 €, à 50 € et à 150 €, pour que chacun trouve la sienne.',
        },
        {
          title: 'Assez de choix',
          text: "Comptez à peu près une idée par couple d'invités, et complétez la liste si elle se vide.",
        },
        {
          title: 'Le bon moment',
          text: 'Ayez la liste prête quand partent les faire-part, en général trois à six mois avant.',
        },
      ],
    }}
    faq={[
      {
        question: "Nos invités doivent-ils s'inscrire ?",
        answer:
          "Pas pour voir la liste ni pour aller sur le site d'une boutique. Un compte gratuit est demandé pour réserver un cadeau : c'est ce qui évite les doublons.",
      },
      {
        question: 'Peut-on ajouter une cagnotte ?',
        answer:
          "Wishlist ne gère pas d'argent. Si vous avez ouvert une cagnotte ailleurs, pour le voyage de noces par exemple, donnez son adresse dans le mot qui accompagne la liste.",
      },
      {
        question: 'Pouvons-nous gérer la liste tous les deux ?',
        answer:
          'Oui. Tant que la liste ne garde pas la surprise, ce qui est le réglage par défaut pour un mariage, vous pouvez y ajouter un co-gestionnaire qui la complète comme vous.',
      },
      {
        question: 'Qui peut voir notre liste ?',
        answer:
          "Seulement ceux à qui vous donnez le lien. Elle n'apparaît pas dans Google, et vous pouvez fermer le lien quand vous voulez.",
      },
    ]}
    genie="hello"
    closing="Le oui, puis la liste"
  />
);
