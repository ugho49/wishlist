import type { DefaultValues, FieldValues } from 'react-hook-form';
import type { ZodType } from 'zod';
import type { DraftService } from '../core/services/draft.service';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { useIsSignedIn } from './useIsSignedIn';
import { useResumeAfterSignIn } from './useResumeAfterSignIn';

type DraftedFormOptions<T extends FieldValues> = {
  drafts: DraftService<T>;
  schema: ZodType<T, T>;
  emptyForm: () => T;
  /** A draft that is not about what this page was opened for. */
  isUnrelated?: (draft: T) => boolean;
  /** Back from signing up. */
  resume: boolean;
  create: (form: T) => Promise<void>;
};

/**
 * A form open to people without an account: they fill it first, sign up or sign in next, and come back to it.
 * What they typed is kept on the device all along, however they leave. With `resume`, it is sent right away.
 */
export function useDraftedForm<T extends FieldValues>({
  drafts,
  schema,
  emptyForm,
  isUnrelated,
  resume,
  create,
}: DraftedFormOptions<T>) {
  const isSignedIn = useIsSignedIn();
  const [draft] = useState(() => {
    const saved = drafts.read();
    return saved && isUnrelated?.(saved) ? undefined : saved;
  });
  const [toResume] = useState(() => (resume && isSignedIn && draft ? schema.safeParse(draft).data : undefined));
  const [resuming, setResuming] = useState(toResume !== undefined);

  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: (draft ?? emptyForm()) as DefaultValues<T>,
  });

  useResumeAfterSignIn(resuming, () => {
    // On failure the form shows up again, still filled
    if (toResume) void create(toResume).finally(() => setResuming(false));
  });

  useEffect(() => {
    if (isSignedIn) return;
    return form.subscribe({ formState: { values: true }, callback: ({ values }) => drafts.save(values) });
  }, [isSignedIn, form, drafts]);

  return { form, draft, resuming };
}
