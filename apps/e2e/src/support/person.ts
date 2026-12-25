import { randomUUID } from 'node:crypto';

export type Person = { firstName: string; lastName: string; email: string; password: string };

/** Someone who has never used the app. The tests share one database: the address is a new one each time. */
export function newPerson(firstName: string): Person {
  return {
    firstName,
    lastName: 'Martin',
    email: `${randomUUID()}@example.com`,
    password: 'un-mot-de-passe-solide',
  };
}
