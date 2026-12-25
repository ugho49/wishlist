# `@wishlist/common` (`libs/common`)

Shared TypeScript used by both the API and the frontend. Keep it small.

## What belongs here

- **Branded IDs** (`src/ids.ts`) — `EventId`, `UserId`, `WishlistId`, … plus `gqlScalarIds` for GraphQL codegen
- **Auth interface** — `ICurrentUser` and related types
- **Constants / feature flags / utils** — `INPUT_LIMITS` holds what the API accepts (lengths, number of invitations), for its Zod schemas and the forms of the front
- **Secret Santa draw** service (pure logic, unit-tested here)
- **Remaining HTTP types** for the few REST multipart routes (`src/api/*.api.ts`), e.g. `CreateWishlistHttpRequest`

Types only: no decorators, no `class-validator`. The API validates the multipart bodies with Zod.

## What does not belong here

- Do **not** add REST DTOs for GraphQL operations. GraphQL types are generated in `apps/api` and `apps/front`.
- Do **not** put domain enums here. Domain enums live in `apps/api/src/{domain}/domain/`. The frontend uses GraphQL-generated enums.
- Do **not** put framework (Znight) or React code here, nor a helper that a single app uses: it lives in that app.

## IDs

Use branded types everywhere IDs cross the wire. GraphQL scalars map to these brands via `gqlScalarIds`.
