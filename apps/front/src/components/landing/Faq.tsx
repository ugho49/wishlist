import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { StructuredData } from './StructuredData';

export type FaqItem = { question: string; answer: string };

type FaqProps = {
  title: string;
  /** Honest answers to the real objections: everything here must match what the app does. */
  items: FaqItem[];
};

export const Faq = ({ title, items }: FaqProps) => (
  <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-2xl px-4 py-16 md:py-24">
    <StructuredData
      data={{
        '@type': 'FAQPage',
        mainEntity: items.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      }}
    />
    <h2 id="faq-title" className="text-3xl md:text-4xl">
      {title}
    </h2>
    <Accordion type="single" collapsible className="mt-4">
      {items.map(({ question, answer }) => (
        <AccordionItem key={question} value={question}>
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent className="text-base text-pretty">{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);
