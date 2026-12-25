import type { APIRequestContext } from '@playwright/test';
import type { Person } from './person';

import { API_URL } from '../../servers';

type Result = { __typename: string };
type Session = { accessToken: string };

/** Prepares what a journey starts from, without going through the pages it does not test. */
export class Api {
  constructor(private readonly request: APIRequestContext) {}

  async signUp(person: Person): Promise<Session> {
    const { email, password, firstName: firstname, lastName: lastname } = person;
    await this.call(
      'CurrentUser',
      'mutation ($input: RegisterUserInput!) { result: registerUser(input: $input) { __typename } }',
      { input: { email, password, firstname, lastname } },
    );
    return this.call<Session>(
      'LoginOutput',
      'mutation ($input: LoginInput!) { result: login(input: $input) { __typename ... on LoginOutput { accessToken } } }',
      { input: { email, password } },
    );
  }

  /** Answers the token of its invitation link. */
  async createSecretSanta(session: Session, title: string): Promise<string> {
    const { shareToken } = await this.call<{ shareToken: string }>(
      'SecretSanta',
      `mutation ($input: CreateStandaloneSecretSantaInput!) {
        result: createStandaloneSecretSanta(input: $input) { __typename ... on SecretSanta { shareToken } }
      }`,
      { input: { title, eventDate: nextYear(), participants: [] } },
      session,
    );
    return shareToken;
  }

  /** Answers the token of its public link. */
  async createPublicList(session: Session, title: string, itemNames: string[]): Promise<string> {
    const { id, publicToken } = await this.call<{ id: string; publicToken: string }>(
      'Wishlist',
      `mutation ($input: CreatePublicWishlistInput!) {
        result: createPublicWishlist(input: $input) { __typename ... on Wishlist { id publicToken } }
      }`,
      { input: { title, occasion: 'WEDDING', mode: 'SHARED' } },
      session,
    );
    for (const name of itemNames) {
      await this.call(
        'Item',
        'mutation ($input: CreateItemInput!) { result: createItem(input: $input) { __typename } }',
        { input: { wishlistId: id, name } },
        session,
      );
    }
    return publicToken;
  }

  /** Every operation answers a union: anything but the expected type stops the test. */
  private async call<T>(expected: string, query: string, variables: object, session?: Session): Promise<T> {
    const response = await this.request.post(`${API_URL}/graphql`, {
      data: { query, variables },
      headers: session ? { authorization: `Bearer ${session.accessToken}` } : {},
    });
    const body = (await response.json()) as { data?: { result: Result & T } };
    if (body.data?.result.__typename !== expected) {
      throw new Error(`Expected ${expected}, the API answered ${JSON.stringify(body)}`);
    }
    return body.data.result;
  }
}

function nextYear(): string {
  return `${new Date().getFullYear() + 1}-12-24`;
}
