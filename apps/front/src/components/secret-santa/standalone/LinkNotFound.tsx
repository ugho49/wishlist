import { Link } from '@tanstack/react-router';

import { Genie } from '../../common/Genie';
import { Button } from '../../ui/button';

/** For a link that was mistyped, or whose Secret Santa was removed. */
export const LinkNotFound = ({ text }: { text: string }) => (
  <div className="flex animate-fade-in-up flex-col items-center gap-4 pt-6 text-center">
    <Genie variant="lost" size={150} floating grounded eager />
    <h1 className="text-2xl">Ce lien ne mène nulle part</h1>
    <p className="max-w-sm text-muted-foreground">{text}</p>
    <Button asChild variant="outline">
      <Link to="/">Aller à l'accueil</Link>
    </Button>
  </div>
);
