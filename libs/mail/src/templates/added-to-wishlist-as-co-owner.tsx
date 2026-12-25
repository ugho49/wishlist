import { EmailLayout } from '../components/layout';
import { Panel, PanelRow, Paragraph, PrimaryButton, Strong, Title } from '../components/ui';

export interface AddedToWishlistAsCoOwnerEmailProps {
  readonly wishlistTitle: string;
  readonly wishlistUrl: string;
  readonly invitedBy: string;
}

export default function AddedToWishlistAsCoOwnerEmail({
  wishlistTitle,
  wishlistUrl,
  invitedBy,
}: AddedToWishlistAsCoOwnerEmailProps) {
  return (
    <EmailLayout genie="wishlist" preview={`${invitedBy} vous confie « ${wishlistTitle} »`}>
      <Title>Une liste à gérer à deux</Title>
      <Paragraph>
        <Strong>{invitedBy}</Strong> partage la gestion de sa liste avec vous. Vous pouvez y ajouter des souhaits, les
        modifier et les supprimer, comme si elle était la vôtre.
      </Paragraph>
      <Panel>
        <PanelRow icon="list" text="Vous êtes co-gestionnaire" title={wishlistTitle} />
      </Panel>
      <PrimaryButton href={wishlistUrl}>Ouvrir la liste</PrimaryButton>
    </EmailLayout>
  );
}

AddedToWishlistAsCoOwnerEmail.PreviewProps = {
  wishlistTitle: 'Ma liste de Noël',
  wishlistUrl: 'https://wishlistapp.fr/wishlists/preview',
  invitedBy: 'Marie Dupont',
} satisfies AddedToWishlistAsCoOwnerEmailProps;
