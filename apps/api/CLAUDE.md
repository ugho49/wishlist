# API (`apps/api`)

[Znight](https://znight-org.github.io/znight/) backend with Domain-Driven Design. GraphQL is the public API; REST is only for file uploads and health.

Znight resolves dependency injection **at build time**: the compiler (`@znight/compiler`) scans `src/`, binds every constructor parameter to a provider and writes `src/.znight/container.generated.ts` (git-ignored, never edited by hand). Wiring errors are `ZNIGHTxxx` diagnostics with a location. Decorators are markers (no-ops at runtime): no `reflect-metadata`, no `emitDecoratorMetadata`.

## API surface (GraphQL-first)

**GraphQL** (`@znight/graphql`, schema-first) at `POST /graphql`. Domain traffic (auth, users, events, wishlists, items, secret santa, admin, health) goes through GraphQL.

REST is **only** kept for multipart/form-data (GraphQL here is JSON-only) and a health check:

| Method | Path                             | Why REST                                                        |
| ------ | -------------------------------- | --------------------------------------------------------------- |
| `GET`  | `/health`                        | Database ping, 503 when down (also GraphQL `health`)            |
| `POST` | `/user/upload-picture`           | User avatar (`file` field)                                      |
| `POST` | `/admin/user/:id/upload-picture` | Admin avatar (`file` field)                                     |
| `POST` | `/wishlist`                      | Create wishlist with optional logo (`data` JSON + `image` file) |
| `POST` | `/wishlist/:id/upload-logo`      | Wishlist logo (`file` field)                                    |

Do **not** add new REST endpoints unless the operation requires a file upload. Swagger (`/swagger`, `@znight/openapi`) only documents the remaining REST.

## Architecture

- **DDD** — application, domain, and infrastructure layers. The domain imports no other layer and the application never the infrastructure (`noRestrictedImports` in `biome.jsonc` refuses it): what needs a library or a network goes behind an interface (`GoogleAccountProvider`, `AccessTokenSigner`)
- **Flat DI** — no modules: every `@Injectable()` class of `src/` is a provider. An interface with one implementation is injected without token (`constructor(private readonly eventRepository: EventRepository)` binds `PostgresEventRepository`)
- **Use cases** — `@Injectable()` classes (`@znight/core`) with `execute(input)`; resolvers inject them directly (no `CommandBus` / `QueryBus`)
- **`EventPublisher`** (`@znight/events`) — domain events and side effects (emails, etc.); listeners are `@OnEvent({ detached: true })` methods
- **GraphQL** — schema-first `.graphql` files, codegen types, Zod input validation, `BatchLoad` loaders for relations
- **Config** — `@Config` classes (`@znight/config`) read from the environment (Bun loads `.env`): `CoreConfig`, `DatabaseConfig`, `AuthConfig`, `QueueConfig`, `UserConfig`, `MailConfig`, `BucketConfig`, `PushConfig` (optional VAPID keys: without them push is off and every notification goes by email). A missing or invalid value fails the boot with `ZNIGHT006`
- **Core** — database (Drizzle), mail (react-email + Nodemailer, provider chosen by `MailFactory`), bucket (Firebase, `BucketFactory`), queues (BullMQ on Valkey), Web Push (`src/core/push/`: VAPID + aes128gcm encryption with WebCrypto, no dependency; `WebPushSender`, one queued job per device), feature flags (inject the `FeatureFlagProvider` interface, implemented with LaunchDarkly; the flag keys are the `FeatureFlags` of `@wishlist/common`, shared with the frontend), health, GraphQL
- **Web pages given by a user** (`src/core/public-page/`) — the API reads them through `PublicPageFetcher`, never with `fetch`: public Internet only (each redirect is checked again), one deadline, a size limit. What it returns is still untrusted: parse it tag by tag (`shop-page.parser.ts`), never into a tree
- **Domains** — auth (JWT + Google OAuth), user, event, attendee, wishlist, item, secret-santa, notification (per-user channel preferences and push subscriptions)
- **Notifications** — a listener that tells a user something goes through `Notifier.notify({ type, recipient, mail, push })`, never `MailService` directly: it follows the user's channel for that `NotificationType` (email, email + push, push, none) and falls back to the email when push is wanted but no device is subscribed. A new notification type needs the enum value, its push copy, the settings copy in the frontend (`notification-copy.tsx`) and a Postgres enum migration. Account emails (welcome, verification code, password, email change) stay on `MailService`
- **News** — the email that tells what changed in the app (`NotificationType.NEWS`, can be turned off). `libs/mail/src/templates/news.tsx` holds the current edition, `CURRENT_NEWS_EDITION` its id, its subject and the day its news went live. An admin sends it from `/admin/news`: a test to themselves, then the start, which only writes the row of `news_sending`. `DailyNewsProcessor` sends one batch a day while the row is there (`NEWS_DAILY_LIMIT`, the last seen first) and deletes it once everybody has it. `news_receipt` keeps who got which edition. The limit is half of the free plan of Resend, 100 emails a day, those of the accounts (codes, passwords) included. For a new edition: a new id, a new text, and new images next to the old ones
- **Refused emails** — over its quota, Resend refuses an email and keeps nothing: `ResendMailProvider` throws a `MailQuotaExceededError`, and `MailProcessor` puts the email off to another day (`PostponeJobError`, `PostponedMails`: 30 a day at most, for a week at most). A code or a link of the account is useless by then: its template goes in `SHORT_LIVED_TEMPLATES`, and it is lost. Any other refusal is tried again for about 10 minutes. `AdminAlerts` tells the admins on their devices, once a day for each subject, and `/admin` counts the emails that wait and those that are lost
- **Push devices** — a `PushSubscription` keeps the user agent of the request that sent it (read in the resolver, never from the input) and the device parsed from it (`parseUserAgent`, the same columns as `user_session`). `registerPushSubscription` runs only when the user turns push on (it creates the row or moves it to the current account); every visit then calls `syncPushSubscription`, which only refreshes a row of the current user and answers `NotFoundRejection` otherwise, so a device removed with `removePushDevice` (own devices only) never subscribes itself again. `PushDevice` (`notificationSettings.pushDevices`, `UserFull.pushDevices`) exposes the device and the push service (`pushServiceOf`), never the endpoint nor the keys
- **Admin view of notifications** — read only, on `UserFull`: `pushDevices` and `notificationPreferences`, both batched by the loaders of `notification.dataloader.ts`. No admin mutation on them
- **Verified emails** — signing up proves nothing about the address: `user.email_verified_at` stays null until the code sent there is typed (`verifyEmail`), or until a Google login or a password reset proves it. An invitation sent by email is only given to a verified account, through `EmailOwnership.confirm`: never match people by email with `findByEmail`, use `findVerifiedByEmails`. Admins read the date in `UserFull.emailVerifiedAt`: equal to `createdAt`, it means that no code was asked (Google, or an account older than this check), so never show it as the day of a proof. What emails other people (inviting to an event, reminding, naming a co-owner, launching a draw) starts with `User.assertCanEmailOthers()`, before anything is counted or saved: a new one does too, and its screen reads `useMustConfirmEmail()`. Filling an event or a Secret Santa sends nothing, so it stays open to everyone
- **Ways to sign in** — a new one (linking Google) asks for the password again with `IdentityConfirmation` and `@RateLimit('identityCheck')`, like a new email: a session left open is not enough. The last one cannot be removed (`ONLY_WAY_TO_SIGN_IN`)
- **Deleting an account** — by the user (`deleteAccount`, identity asked again by `IdentityConfirmation`) or by an admin, always through `AccountEraser`: it hands over what is shared (a list to its co-owner, an event to an admin of it or to another participant with an account) and deletes the rest, files of the bucket included. A new table or file that holds data about a user is deleted there, or by a cascade. In a draw already made, the attendee stays with `left_at` and neither user nor email (« Participant supprimé »), so that nobody loses the person they drew (`EventDeparture`): `Event.attendees` holds these too, `presentAttendees()` leaves them out, and cancelling the draw removes them
- **Inviting and leaving** — `AttendeeInviter` makes the attendees of invited people (account or pending address, daily quota), and `EventDeparture` takes someone, or everybody, out of an event: their place in the draw, then their lists. A list with items always stays with its owner, who is alone to see it when it is private and has no event left; an empty one goes with its last event
- **Guests without an account** — somebody else entered their address: every email they get says who (`MailFooters.forGuest`, `EmailFooterContent`) and links to the page that forgets it (`eraseGuest`, in every event at once, through `EventDeparture`). A recipient without `userId` has to give its `guest`, a type error until it is there. They get a single wishlist reminder
- **Who sees an email** — attending the same event shares a name, not an address. `User.email` and `EventAttendee.pendingEmail` are field resolvers (`VisibleEmailsByUserId`, `VisiblePendingEmailsByAttendeeId`), null unless the viewer is that user, organizes an event they attend, or is an admin of the site. A search or a business rule must not tell such an email either: someone of the circle is invited by their id (`InviteeEmails`). Only exception: whoever draws a guest without a name sees their address in place of it, as nothing else says who it is
- **Links that work without signing in** (`LinkSigner`) — the id and its signature, for one purpose, never stored and never expired: only for what is harmless to whoever holds the email (forget a guest, turn a notification off). The page asks before it acts, because some mailboxes open the links by themselves. What gives access to an account keeps a stored token that expires
- **Standalone Secret Santa** — a Secret Santa made without an event still lives in an `event`, a hidden container with `kind = SECRET_SANTA` (so attendees, draw, exclusions and emails are the same code). The event list takes a `kind` filter. `secret_santa.share_token` is the join link, shown to the organizers only: `setSecretSantaJoinLink` closes it or opens a new one, and removing a participant replaces it; `secret_santa_user.reveal_token` is the personal link that shows a draw to a participant without account, renewed by each draw and cleared by a cancellation. Every participant with an account has one list there, in `SURPRISE` mode: `openMySecretSantaWishlist` creates it the first time and gives it back afterwards, no other mode can be linked to such an event, and a list left empty goes away with the Secret Santa. Being added sends nothing, the draw is the first message a participant gets. The two token queries (`secretSantaInvitation`, `secretSantaGuestDraw`) are `@Public()` and must expose nothing more than their page shows
- **Public lists** — a wishlist with `is_public` is readable by anyone holding `public_token` (`publicWishlist`, `@Public()`), and needs no event. A private list may have none either: its managers are then alone to see it. The page never says who reserved, and hides the reservations from the managers of a `SURPRISE` list. Reserving needs an account and goes through `setPublicItemReservation`: it states the wanted result (a reservation asked before signing up is replayed on return) and allows one person per item, unlike `toggleItem` (whose optional `reserved` is the wanted result too: always give it). `WishlistRepository.hasAccess` is unchanged: holding the link does not open the signed-in list page. Reopening a list gives the same link again (it may be printed on an invitation), only `renewPublicWishlistLink` replaces it
- **Database** — PostgreSQL + Drizzle, branded UUIDs
- **Transactions** — `TransactionManager`
- **Clearing a field** — Drizzle skips `undefined` in an update: an optional column is written `value ?? null`, or emptying it does nothing
- **Calendar days** — `event_date` has no time: compare it with `isPastDay` (`src/core/common/calendar-day.ts`, day in France), never with `new Date()`, which ends the event as its day starts

Reference domain: `src/event/`.

### Bootstrap

- `src/app.ts` — `createPlugins()`: the plugins shared by `main.ts` and the integration tests (`ConfigPlugin`, `ObservabilityPlugin`, `EventsPlugin`, `HttpPlugin` with the guards and exception mappers, `GraphQLPlugin` with the result mappers, `OpenApiPlugin`)
- The HTTP adapter is `bunAdapter()` (`@znight/http/bun`): the API is served by `Bun.serve()` itself, so it only runs on Bun and a route cannot inject `@Res()` (return an `HttpResponse`). dd-trace traces `Bun.serve()` with its `http` plugin
- `HttpPlugin` compresses the text answers of 1 KB and more (`compression: true`, gzip): the proxy of the server does not do it
- `src/main.ts` — `createApplication({ plugins: createPlugins() })` from the generated module, then `app.start()` (SIGINT / SIGTERM stop it gracefully)
- `znight.config.ts` — compiler options (GraphQL schema-first: `schema: 'src/**/*.graphql'`), read by the Bun preload and `znight generate`
- Generation: the Bun preload `@znight/compiler/bun` (`serve`, `test:int`) or `bun nx run api:generate` (`znight generate`, also run by `typecheck`). The Docker image generates at build time

### Auth

- `AuthenticationGuard` (global HTTP guard) reads the bearer token (`TokenService`, `jose`) and stores the user or the token error in the request state; it never denies
- Route decisions of the required `access` group (`createRouteDecorator`): `@Public()`, `@Authenticated()`, `@IsAdmin()`. Every REST route and GraphQL root field must take one (`ZNIGHT023` at build time). Put `@Authenticated()` (or `@IsAdmin()`) on the resolver / controller class, `@Public()` on the open methods
- `AccessGuard` enforces them on routes and root fields (default deny); a missing or invalid token is an `UnauthorizedRejection`
- `@CurrentUser()` / `@CurrentUserId()` param decorators work on REST routes and GraphQL fields

## GraphQL conventions

### Schema

- Schema-first: `{domain}.graphql` under `src/{domain}/infrastructure/`
- Shared scalars, pagination, rejections: `src/core/graphql/base.graphql`
- The ids of the arguments have their schemas in `core/graphql/id.schema.ts`, a page and its filters in `common-type.schema.ts` (`PaginationFiltersSchema`, to extend) and `pagination.ts` (`toGqlPagination`)
- Operations return **result unions** (success + rejection types), not thrown GraphQL errors for expected failures
- Fields resolved via DataLoaders / field resolvers must be marked `@resolved`. Codegen strips those fields from generated parent types (`codegen-schema-transform.ts`) so mappers do not populate them

After schema changes: `nx run api:codegen` (from the repo root). Output: `src/gql/generated-types.ts` and `schema.graphql`.

### Errors

Result mappers (`src/core/graphql/rejection.mapper.ts`, Znight "errors as data") map the errors of a root field (guards, `@Args` validation, resolver) onto the rejection member of its result union (`data.<field>.__typename`). GraphQL still returns **HTTP 200**. A rejection the union does not declare falls back to `InternalErrorRejection`; an error of a nested field resolver stays in `errors[]`.

| Exception                                 | `__typename`             |
| ----------------------------------------- | ------------------------ |
| `@Args` schema failure (`BAD_USER_INPUT`) | `ValidationRejection`    |
| `BusinessRuleException`                   | `BusinessRuleRejection`  |
| `UnauthorizedException`                   | `UnauthorizedRejection`  |
| `NotFoundException`                       | `NotFoundRejection`      |
| `ForbiddenException`                      | `ForbiddenRejection`     |
| other `HttpException` / unexpected        | `InternalErrorRejection` |

- `UnauthorizedException` is only for the session (no token, wrong login): the front reads it as « votre session a expiré ». A signed-in user without the rights gets `ForbiddenException`
- A refusal the user can understand or fix is a `BusinessRuleException` with a code. A new code goes in the `BusinessRuleCode` enum of `base.graphql` (the type of the API comes from it, after `nx run api:codegen`) and in the messages of the front (`src/gql/rejection.ts`, a type error until it is there)
- The union of the field has to declare the rejection, otherwise the user gets « réessayez plus tard »
- What an argument alone can tell is wrong is refused by its `@Args` schema, and not checked again in the use case. Asking for what is already done (linking a list twice) is not an error

### Validation

- GraphQL inputs: Zod schemas in `{domain}.schema.ts`, passed to `@Args('input', Schema)` (the resolver receives the schema output). Lengths come from `INPUT_LIMITS` (`@wishlist/common`), shared with the forms of the front
- Remaining REST multipart bodies: `@Body(Schema)` (Zod) on the text fields, `@UploadedFile('file', { maxSize })` for the files (Web `File`); `ImageResizer.resize` checks the picture's magic numbers (never the declared media type) before re-encoding it to WebP. `UploadExceptionMapper` keeps the 400 + French messages and the `message: string[]` validation body

### Resolvers, mappers, loaders

- Query / mutation resolvers inject use cases (or loaders for by-id reads)
- Field resolvers load relations with `@Loader() users: Loader<UsersById>` (one DataLoader per operation)
- Mappers convert domain models to GraphQL types: `eventMapper.toGqlEvent(...)`
- Loaders are `BatchLoad` providers in `{domain}.dataloader.ts`; those that depend on the current user are `@Injectable({ scope: 'request' })` and read it from the `HttpContext`
- Resolver decorators come from `@znight/graphql` (`@Resolver`, `@Query`, `@Mutation`, `@ResolveField`, `@Parent`, `@Args`, `@Ctx`, `@Loader`); `@Resolver('Event')` binds the field resolvers of a type

## Database

- **Studio**: `bun nx run api:drizzle:studio`
- **Generate**: `bun nx run api:drizzle:generate <migration-name>`
- **Migrate**: `bun nx run api:drizzle:migrate`
- **Seed**: `bun nx run api:drizzle:seed`
- **Schema**: `drizzle/schema/` (barrel: `drizzle/schema/index.ts`)
- **Migrations**: `drizzle/migrations/`
- **Enums**: domain TypeScript string enums in `src/{domain}/domain/` → Postgres via `tsEnumToPgEnum()` from `drizzle/enum.ts`. Drizzle schemas import the domain enum file directly. The frontend uses GraphQL-generated enums, not domain enums.
- **ORM**: Drizzle only (no TypeORM)
- **Foreign keys**: each one needs an index that starts with its column, declared in the schema (a composite key or constraint starting with it counts). PostgreSQL adds none by itself: `foreign-key-indexes.int-spec.ts` lists the missing ones
- **Junction tables**: many-to-many (event_wishlist, attendee_exclusion)
- **Audit fields**: `createdAt` / `updatedAt` with timezone handling

## Running

- `bun serve:api` — API (`bun --watch` with the Znight preload)
- `bun serve:api:with-codegen` — API + GraphQL codegen in watch mode

## Unit tests

Business logic branches (every `throw`, guard clause, conditional, early return in `execute()`) belong in **unit tests**. Integration tests cover wiring: auth guards, Zod `@Args` validation, GraphQL round-trips, and database state. Do not re-test use-case branches in int-specs.

**A new use case is not done until it has a colocated unit spec.** Add `{name}.use-case.spec.ts` next to `{name}.use-case.ts` in the same PR. Cover every authorization check, business-rule `throw`, and happy path in `execute()`.

**Use-case specs** (`*.use-case.spec.ts`) live next to the use case:

```
src/item/application/command/toggle-item.use-case.ts
src/item/application/command/toggle-item.use-case.spec.ts
```

- `bun:test`, use `it()` (not `test()`), nested `describe` blocks
- Instantiate the use case in `beforeEach` (no `Test.createTestingModule`)
- Mock dependencies with `createMock<T>()` from `test-utils/mocks`
- `test-utils/mocks-setup.ts` (preloaded) empties every mock before each test: no reset to write. `mock.clearAllMocks()` keeps the unused `mockResolvedValueOnce`, which leak into the next test
- The tests run in a random order (`--randomize`). To replay a failure: `bun nx test api --seed=<seed>`, with the seed printed at the end of the run
- Default happy-path `mockResolvedValue` in `beforeEach`; error cases override with `mockResolvedValueOnce`
- Real domain models via builders; mock only repositories / `EventPublisher` / infrastructure
- A handler that sends an email has its spec too, with the real links (`createFrontendRoutes()` from `test-utils/frontend-routes`): a wrong link shows nowhere else
- Logs stay quiet: `test-utils/logger-setup.ts` (preloaded) sets a silent fallback logger for `getLogger()`

```typescript
describe('ToggleItemUseCase', () => {
  const itemRepository = createMock<WishlistItemRepository>();
  const wishlistRepository = createMock<WishlistRepository>();
  const userRepository = createMock<UserRepository>();

  let useCase: ToggleItemUseCase;
  let owner: User;
  let item: WishlistItem;

  beforeEach(() => {
    owner = new UserBuilder().withEmail('owner@test.fr').build();
    const wishlist = new WishlistBuilder().withOwner(owner).build();
    item = new WishlistItemBuilder().withWishlistId(wishlist.id).build();

    itemRepository.findByIdOrFail.mockResolvedValue(item);
    wishlistRepository.hasAccess.mockResolvedValue(true);
    wishlistRepository.findByIdOrFail.mockResolvedValue(wishlist);
    userRepository.findByIdOrFail.mockResolvedValue(owner);

    useCase = new ToggleItemUseCase(itemRepository, wishlistRepository, userRepository);
  });

  it('should reject when the user has no access to the wishlist', async () => {
    wishlistRepository.hasAccess.mockResolvedValueOnce(false);

    await expect(useCase.execute({ currentUser: toCurrentUser(owner), itemId: item.id })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(itemRepository.save).not.toHaveBeenCalled();
  });
});
```

**Builders** (`test-utils/builders/`) — fluent `with*()` / `as*()` methods, `build()` creates the domain model (`Model.create()` when possible). Keep auto-generated fields (`id`, `createdAt`, `updatedAt`) inside `build()`, not on the builder API. Convert a `User` to `ICurrentUser` with `toCurrentUser(user)`.

**Examples**

- `src/item/application/command/toggle-item.use-case.spec.ts`
- `src/item/application/command/delete-item.use-case.spec.ts`
- `src/event/application/command/add-attendee.use-case.spec.ts`

## Integration tests

Most int-specs target GraphQL resolvers (`*.resolver.int-spec.ts`). A few REST controller specs remain for multipart routes and `GET /health`.

- **Unit tests**: `bun nx run api:test`
- **Int tests**: `bun nx run api:test:int` (need docker to be up, auto create containers at start). `useTestApp()` boots the application with `TestApp` (`@znight/testing`) on a free port
- **Utilities**: `test-utils/` (`createMock`, builders for unit tests; `useTestApp` / fixtures for int tests)
- **No parallel files**: disabled for stability with shared resources
- **Auth**: `getRequest({ signedAs })` logs in via the GraphQL `login` mutation

### Principles

1. **Structure** — `.int-spec.ts` suffix. GraphQL: group by operation (`Query events`, `Mutation createEvent`). REST (uploads only): group by method and path. Always test unauthenticated requests first. `beforeEach` to reset fixtures.
2. **Utilities**

   ```typescript
   import { useTestApp } from '@wishlist/api-test-utils'

   const { getRequest, getFixtures, expectTable } = useTestApp()
   ```

   `getRequest({ signedAs: 'BASE_USER' | 'ADMIN_USER' | 'SUPERADMIN_USER' })` authenticates via GraphQL `login`. No push service in the tests: `WebPushSender.send` is replaced by a recorder, `getSentPushes()` returns what the push queue delivered.
   `expectMail()` and `getSentPushes()` first wait until the event listeners and the queues are idle: never add a fixed wait, and `hasNumberOfEmails(0)` proves that no email was sent. `expectMail().mailTo(address).hasLink(/…/)` reads the links of the email received.
3. **GraphQL** — HTTP 200 even for resolver-level rejections. Assert `__typename` (and still verify the database for mutations).
4. **Validation** — GraphQL failures are `ValidationRejection`, not HTTP 400 (invalid variables answer HTTP 200 with `errors[]`). Use `it.each`. REST multipart: HTTP 400 with `message: string[]`, JSON via `.field('data', JSON.stringify(payload))`.
5. **Database** — every create/update/delete **must** use `expectTable`.
6. **Permissions** — prefer **404 / `NotFoundRejection`** over 403 when the resource must stay hidden.
7. **REST multipart** — the guards run before the body is read, so an unauthenticated upload answers 401 whatever the body:

   ```typescript
   await request.post('/user/upload-picture').field('file', 'not-a-file').expect(401)
   ```
8. **Fixtures** — `fixtures.insertX()`, branded IDs, `DateTime.now().plus({ days: 1 })` / `.minus({ days: 1 })`.

### GraphQL pattern

```typescript
const GRAPHQL_PATH = '/graphql';

describe('Mutation createEvent', () => {
  const mutation = /* GraphQL */ `
    mutation CreateEvent($input: CreateEventInput!) {
      createEvent(input: $input) {
        __typename
        ... on Event { id title }
        ... on ValidationRejection { errors { field message } }
        ... on UnauthorizedRejection { message }
      }
    }
  `;

  it('should not succeed when not authenticated', async () => {
    const request = await getRequest();
    const res = await request
      .post(GRAPHQL_PATH)
      .send({ query: mutation, variables: { input: { title: 'My Event', eventDate: futureDate() } } })
      .expect(200);

    expect(res.body.data?.createEvent?.__typename).not.toBe('Event');
    await expectTable(Fixtures.EVENT_TABLE).hasNumberOfRows(0);
  });
});
```

### Checklist

- [ ] Unauthenticated case first (GraphQL: not the success `__typename`; REST: 401)
- [ ] Dynamic validation with `it.each`
- [ ] `expectTable` for all mutations
- [ ] Permission tests
- [ ] Response / `__typename` validation
- [ ] Non-existent resources
- [ ] Cascades where applicable
- [ ] Fixtures usage and cleanup

### Examples

- GraphQL: `src/event/infrastructure/resolvers/event-mutation.resolver.int-spec.ts`
- GraphQL: `src/user/infrastructure/resolvers/user.resolver.int-spec.ts`
- REST multipart: `src/wishlist/infrastructure/controllers/wishlist.controller.int-spec.ts`
- REST upload 401: `src/user/infrastructure/controllers/user.controller.int-spec.ts`

## Use-case implementation

No Command/Query classes and no `CommandBus`/`QueryBus`. Define `*Input` / `*Output` next to the use case.

### Folder layout

```
src/{domain-name}/
├── domain/
│   ├── event/            # Domain events (plain classes)
│   ├── model/
│   └── repository/       # Interfaces
├── application/
│   ├── command/
│   ├── event/            # Event listeners (@OnEvent({ detached: true }))
│   └── query/
└── infrastructure/
    ├── resolvers/
    ├── controllers/      # Only if a remaining REST upload lives here
    ├── {domain}.graphql
    ├── {domain}.schema.ts
    ├── {domain}.mapper.ts
    └── {domain}.dataloader.ts
```

The implementations of the repositories are the only ones out of their domain, all in `src/repositories/impl/` (`postgres-{entity}.repository.ts`): their queries join the tables of several domains. The enums sit at the root of `domain/`.

### Naming

- Use case: `{Action}{EntityName}UseCase` — `{kebab-case-action}-{kebab-case-entity}.use-case.ts`
- Input / output: `{Action}{EntityName}Input` / `{Action}{EntityName}Output`
- Event: `{EntityName}{PastTenseAction}Event` — listener class `{EntityName}{PastTenseAction}Handler` with an `@OnEvent({ detached: true }) handle(event)` method
- GraphQL: `{domain}.graphql`, `{domain}.schema.ts`, `{domain}.mapper.ts` (`toGql*` methods)
- Resolvers: `{entity}.resolver.ts`, `{entity}-mutation.resolver.ts`, `{entity}-admin.resolver.ts`, `{entity}.field-resolver.ts`

### Command use case

```typescript
@Injectable()
export class CreateEventUseCase {
  constructor(
    private readonly eventRepository: EventRepository, // the interface: bound to its single implementation
    private readonly eventBus: EventPublisher, // only if a domain event is published
  ) {}

  async execute(input: CreateEventInput): Promise<CreateEventOutput> {
    const event = Event.create({
      id: this.eventRepository.newId(),
      title: input.newEvent.title,
      description: input.newEvent.description,
      eventDate: input.newEvent.eventDate,
      attendees: [],
    });
    await this.eventRepository.save(event);
    return { event };
  }
}
```

### Mutation resolver

```typescript
@Mutation()
async createEvent(
  @Args('input', CreateEventInputSchema) input: CreateEventInput,
  @CurrentUser() currentUser: ICurrentUser,
): Promise<CreateEventResult> {
  const { event } = await this.createEventUseCase.execute({
    currentUser,
    newEvent: {
      title: input.title,
      description: input.description ?? undefined,
      eventDate: new Date(input.eventDate),
    },
  })
  return eventMapper.toGqlEvent(event)
}
```

REST controllers (uploads only) inject the same use cases and use the same `@CurrentUser()` / `@CurrentUserId()`.

Nothing to register: `@Injectable()` classes, resolvers, controllers and `@OnEvent` listeners are discovered by the compiler.

### Rules

1. **Security** — always pass `currentUser` (or `currentUserId`) on user-scoped use cases. Authorization in domain models (`event.canEdit`, `wishlist.isOwnerOrCoOwner`, `user.canBeManagedBy`). Return 404 / `NotFoundRejection` instead of 403.
2. **Types** — branded IDs, input/output next to the use case, readonly domain props. GraphQL parents must not include `@resolved` fields.
3. **Transactions** — `TransactionManager.runInTransaction` only for multiple SQL queries. Pass tx context when needed.
4. **Events** — `await this.eventBus.publish(...)` (`EventPublisher`) after successful commands; use for emails and other side effects.
5. **Errors** — domain / `@znight/http` exceptions (`BusinessRuleException`, `NotFoundException`). Validate GraphQL input with Zod on `@Args` in resolvers, not inside every use case.
6. **Tests** — every new use case **must** ship with a colocated `*.use-case.spec.ts` covering its branches. Integration tests cover GraphQL wiring, not those branches. See the unit-test section above.

### Simultaneous requests

- A command that reads a Secret Santa, its participants, an event's attendees, a list or an item, then writes what it computed, does both in one transaction, starting with `lockByIdOrFail(id, tx)`. Check the rules on what the lock returns, not on something read before.
- Lock in the same order everywhere, or two commands wait for each other: the Secret Santa, its event, then the lists.
- Pass `tx` to every read made under a lock: another connection could wait for one that waits for the lock.
- Publish events and send emails after the transaction, never inside it.
- `itemRepository.save` leaves the reservations alone; `saveReservation` writes the row of one person only.
- `secretSantaRepository.save` writes the participants too, and deletes those the model no longer has: change them through `addUsers`, `removeUser` or `updateUserExclusions`, on what the lock returned.

### Logging

`private readonly logger = getLogger(MyClass.name)` (`@znight/observability`): `info`, `warn`, `error`, `debug` with a message and an object of fields (`this.logger.error('Fail to send mail', { error })`). Request entries carry `requestId`, `ip` and `currentUser`; `/health` is not logged.

Log ids and counts, never a secret (password, token, code, link that holds one), the content of a message or who drew whom. `maskSecrets` (`src/core/logging/`) masks the known secret fields and links of every entry: it is a safety net, not a reason to log them. The same goes for the jobs of a queue: `MESSAGE_RETENTION` for those that hold a message to someone.

### Dependency injection

- Inject repositories by their interface (`private readonly eventRepository: EventRepository`): no token, no `@Inject`
- A dependency cycle is a build error (`ZNIGHT002`): break it with `Lazy<T>` (see `MailService`)
- Several implementations of a type (bucket, mail provider) are chosen by a `@Factory()` with `@Provides()` methods
