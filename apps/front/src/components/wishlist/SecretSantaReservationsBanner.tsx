import { Genie } from '../common/Genie';

/**
 * Shown above the items of a list when some of its reservers are anonymous: the owner takes part in a started
 * Secret Santa of one of the list's events, or did when the gifts were reserved.
 */
export const SecretSantaReservationsBanner = () => (
  <div role="note" className="mb-5 flex items-center gap-4 rounded-2xl border bg-muted px-4 py-3 md:px-5">
    <Genie variant="shh" size={64} />
    <div className="min-w-0">
      <p className="font-heading font-semibold leading-snug">Secret Santa : réservations anonymes</p>
      <p className="mt-1 text-muted-foreground text-sm leading-normal">
        {/* The long text takes six lines on a phone: one short sentence there */}
        <span className="max-sm:hidden">
          Pour ne pas dévoiler qui a tiré qui, les participants du tirage qui réservent sur cette liste restent
          anonymes. Vous voyez toujours ce qui est réservé, ainsi que vos propres réservations.
        </span>
        <span className="sm:hidden">Les participants du tirage qui réservent ici restent anonymes.</span>
      </p>
    </div>
  </div>
);
