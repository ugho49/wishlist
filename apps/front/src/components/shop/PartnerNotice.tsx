import { cn } from '../../utils/cn';
import { partnerUrl } from './shop-link';

export type PartnerNoticeProps = { items: readonly { url?: string | null }[]; className?: string };

/** Under the wishes that people may buy, when one of their links is a partner link. */
export const PartnerNotice = ({ items, className }: PartnerNoticeProps) => {
  if (!items.some(item => item.url && partnerUrl(item.url))) return null;

  return (
    <p className={cn('mx-auto mt-8 max-w-xl text-pretty text-center text-muted-foreground text-xs', className)}>
      Les liens vers Amazon sont des liens partenaires&nbsp;: le prix ne change pas pour vous.{' '}
      {/* The words are those of Amazon, which asks for them as they are */}
      En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises.
    </p>
  );
};
