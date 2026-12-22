import type { ZodType } from 'zod';

const LS_DRAFT_PREFIX = 'wl_draft_';

/**
 * A form filled before having an account, kept on the device while its author signs up. One draft per form:
 * a new one replaces the previous one.
 */
export class DraftService<T> {
  private readonly lsKey: string;

  constructor(
    form: string,
    private readonly schema: ZodType<T>,
  ) {
    this.lsKey = `${LS_DRAFT_PREFIX}${form}`;
  }

  save(draft: T) {
    localStorage.setItem(this.lsKey, JSON.stringify(draft));
  }

  /** Undefined when there is none, or when it was saved by a version of the form that no longer fits. */
  read(): T | undefined {
    try {
      return this.schema.safeParse(JSON.parse(localStorage.getItem(this.lsKey) ?? 'null')).data;
    } catch {
      return undefined;
    }
  }

  clear() {
    localStorage.removeItem(this.lsKey);
  }
}
