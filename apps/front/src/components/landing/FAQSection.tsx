import { environment } from '../../environment';
import { Faq } from './Faq';

const PARTNER_LINKS_ANSWER =
  " Quand quelqu'un achète un cadeau sur Amazon depuis une liste, Amazon peut nous verser une commission\u00a0: c'est ce qui aide à payer les serveurs, et le prix reste le même.";

/** Honest answers to the real objections: everything here must match what the app does. */
const FAQS = [
  {
    question: "C'est vraiment gratuit\u00a0?",
    answer: `Oui. Wishlist est entièrement gratuit et sans publicité, et il n'y a aucun paiement dans l'application.${environment.amazonPartnerTag ? PARTNER_LINKS_ANSWER : ''}`,
  },
  {
    question: "Vais-je voir ce qu'on va m'offrir\u00a0?",
    answer:
      "Non, sauf si vous le demandez. Dans un événement, sur votre propre liste, vous ne voyez ni les réservations ni les suggestions de vos proches. Pour une liste partagée par un lien, c'est vous qui choisissez à la création\u00a0: garder la surprise, ou voir qui offre quoi.",
  },
  {
    question: 'Mes proches doivent-ils créer un compte\u00a0?',
    answer:
      'Pas pour regarder une liste partagée par un lien, ni pour recevoir leur tirage de Secret Santa par email. Un compte gratuit est nécessaire pour réserver un cadeau ou rejoindre un événement.',
  },
  {
    question: "Puis-je ajouter un produit de n'importe quel site\u00a0?",
    answer:
      "Oui, collez simplement le lien. L'image est récupérée automatiquement quand le site le permet\u00a0; le titre et les détails (taille, couleur…), c'est vous qui les écrivez.",
  },
  {
    question: 'Comment fonctionne le Secret Santa\u00a0?',
    answer:
      "Donnez-lui un nom et un budget, ajoutez les participants par email ou envoyez-leur un lien, puis lancez le tirage. Chacun reçoit un email et découvre son destinataire dans une boule de Noël magique, même sans compte. Seuls ceux qui passent par le lien s'inscrivent pour participer.",
  },
];

export const FAQSection = () => <Faq title="Bon à savoir" items={FAQS} />;
