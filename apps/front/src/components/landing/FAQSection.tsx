import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';

/** Honest answers to the real objections: everything here must match what the app does. */
const FAQS = [
  {
    question: "C'est vraiment gratuit\u00a0?",
    answer: "Oui. Wishlist est entièrement gratuit et sans publicité, et il n'y a aucun paiement dans l'application.",
  },
  {
    question: "Vais-je voir ce qu'on va m'offrir\u00a0?",
    answer:
      "Non. Sur une liste faite pour vous, vous ne voyez ni les réservations ni les suggestions de vos proches. Même si vous supprimez un souhait déjà réservé, il reste visible pour ceux qui l'offrent.",
  },
  {
    question: 'Mes proches doivent-ils créer un compte\u00a0?',
    answer:
      "Oui, pour voir les listes. Invitez-les par email depuis votre événement\u00a0: ils s'inscrivent avec cette adresse (ou avec Google) et retrouvent l'événement automatiquement.",
  },
  {
    question: "Puis-je ajouter un produit de n'importe quel site\u00a0?",
    answer:
      "Oui, collez simplement le lien. L'image est récupérée automatiquement quand le site le permet\u00a0; le titre et les détails (taille, couleur…), c'est vous qui les écrivez.",
  },
  {
    question: 'Comment fonctionne le Secret Santa\u00a0?',
    answer:
      "Depuis un événement à venir, choisissez au moins deux participants parmi les invités, un budget et d'éventuelles exclusions, puis lancez le tirage. Chacun reçoit un email et découvre son destinataire dans l'app, caché dans une boule de Noël magique.",
  },
];

/** FAQPage structured data built from the same answers, so search engines never read stale copy. */
const FAQ_JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
}).replace(/</g, '\\u003c');

export const FAQSection = () => (
  <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-2xl px-4 py-16 md:py-24">
    {/* Rendered in place: search engines read JSON-LD anywhere in the page, <head> adds nothing. */}
    <script type="application/ld+json">{FAQ_JSON_LD}</script>
    <h2 id="faq-title" className="text-3xl md:text-4xl">
      Bon à savoir
    </h2>
    <Accordion type="single" collapsible className="mt-4">
      {FAQS.map(({ question, answer }) => (
        <AccordionItem key={question} value={question}>
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent className="text-base text-pretty">{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);
