import { Link } from '@tanstack/react-router';

import { WishlistOccasion } from '../../../gql';
import { SCREENS } from '../landing-screens';
import { OccasionPage } from './OccasionPage';

export const BirthPage = () => (
  <OccasionPage
    path="/liste-de-naissance"
    title="Une liste de naissance, toutes les boutiques"
    intro="La poussette d'un site, les pyjamas d'un autre, le mobile d'une créatrice : tout tient sur une seule liste. Vos proches choisissent, et rien n'arrive en double."
    action={
      <Link to="/lists/new" search={{ occasion: WishlistOccasion.Birth }}>
        Créer ma liste de naissance
      </Link>
    }
    screen={SCREENS.birth.phone}
    screenAlt="La liste de naissance de Louise : une combinaison en taille 6 mois, un plaid écru, un train en bois."
    steps={[
      {
        title: 'Ouvrez la liste',
        text: 'Un nom, la date prévue si vous voulez la partager, et un mot pour vos proches.',
      },
      {
        title: 'Ajoutez les articles',
        text: 'Collez leur lien, puis précisez la taille, la couleur ou le modèle. Sans lien, une simple description suffit.',
      },
      {
        title: 'Partagez le lien',
        text: "À la famille, aux amis, aux collègues. Chacun voit ce qui est déjà pris et réserve le cadeau qu'il veut offrir.",
      },
    ]}
    features={{
      title: 'Ce qui change quand on attend un bébé',
      items: [
        {
          title: 'Les bonnes tailles',
          text: 'Tout le monde offre du « naissance », porté quelques semaines. Demandez du 3 mois et du 6 mois, article par article.',
        },
        {
          title: 'Une liste tenue à deux',
          text: "Ajoutez l'autre parent comme co-gestionnaire : vous complétez la même liste, chacun depuis son téléphone.",
        },
        {
          title: 'Vous savez qui remercier',
          text: 'Par défaut, une liste de naissance montre qui offre quoi. Vous préférez la surprise ? Choisissez-la à la création.',
        },
        {
          title: "Le neuf, l'occasion et le fait main",
          text: 'Un lit prêté par une cousine, un gilet tricoté par une grand-mère : ajoutez-les sans lien, et réservez-les comme le reste.',
        },
      ],
    }}
    guide={{
      title: 'Que mettre sur une liste de naissance ?',
      intro: "Inutile de tout prévoir. Voici les grandes familles d'articles, pour n'en oublier aucune.",
      items: [
        {
          title: 'Dormir',
          text: 'Un lit et un matelas ferme à la bonne taille, des draps-housses, deux ou trois gigoteuses selon la saison.',
        },
        { title: 'Sortir', text: 'Un siège auto dès la maternité, une poussette, un porte-bébé, un sac à langer.' },
        {
          title: 'Se laver et se changer',
          text: 'Une baignoire, un matelas à langer, des capes de bain, des langes et des couches.',
        },
        {
          title: 'Manger',
          text: "Un coussin d'allaitement, des biberons, des bavoirs, et plus tard une chaise haute.",
        },
        {
          title: "S'habiller",
          text: "Des bodies et des pyjamas en 1, 3 et 6 mois, une combinaison pour l'hiver, des chaussettes qui tiennent.",
        },
        {
          title: 'Pour les parents',
          text: 'Des petits plats pour le congélateur, une heure de ménage, une soirée de garde : souvent les plus utiles.',
        },
      ],
    }}
    faq={[
      {
        question: 'Quand créer sa liste de naissance ?',
        answer:
          'Beaucoup de parents la commencent au deuxième trimestre et la partagent vers le sixième ou le septième mois. Vous pouvez la compléter à tout moment, le lien reste le même.',
      },
      {
        question: 'Est-ce vraiment gratuit ?',
        answer:
          'Oui, sans publicité ni commission. Vos proches achètent eux-mêmes sur le site de la boutique : aucun paiement ne passe par Wishlist.',
      },
      {
        question: 'Nos proches doivent-ils créer un compte ?',
        answer:
          'Pas pour voir la liste, ni ce qui est déjà pris quand elle ne garde pas la surprise. Un compte gratuit est demandé au moment de réserver un cadeau.',
      },
      {
        question: 'Peut-on demander une participation en argent ?',
        answer:
          'Wishlist ne gère pas de cagnotte. Si vous en avez ouvert une ailleurs, donnez son adresse dans le mot qui accompagne la liste.',
      },
    ]}
    genie="wishlist"
    closing="Bébé arrive, la liste aussi"
  />
);
