import { Link } from '@tanstack/react-router';

import { cn } from '../../utils/cn';
import { Button } from '../ui/button';

/** The page's only call to action, said the same way everywhere. */
export const SignUpButton = ({ className }: { className?: string }) => (
  <Button asChild size="lg" className={cn('w-full sm:w-auto', className)}>
    <Link to="/register">Créer ma liste gratuitement</Link>
  </Button>
);
