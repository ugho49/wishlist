# Frontend (`apps/front`)

React app (Vite, MUI, TanStack Router). Server data comes from GraphQL; REST is only used for the four multipart uploads.

## Running

- `bun serve:front` — React frontend (port 4200)
- `bun serve:front:with-codegen` — Frontend + GraphQL codegen in watch mode

## Architecture

- **Server state**: React Query via GraphQL codegen (`typescript-react-query`) from colocated `*.graphql` documents
- **Client state**: Redux Toolkit (auth token, profile, drawer — not API resources)
- **UI**: Material-UI with custom theming
- **Styling**: Prefer `styled()` over `sx` for reusable styles
- **Routing**: TanStack Router, file-based, type-safe
- **Forms**: React Hook Form + Zod
- **Build**: Vite + SWC, SVGR for SVG imports
- **Uploads**: `src/api/upload.ts` for the remaining multipart REST calls

## Search params

Updating query params on the current route (page, search, sort, filter, tab) passes `replace: true`, so back leaves the page. A new history entry per change makes back step through each update and feels broken. Navigating to a different route still pushes an entry.

## GraphQL

- Colocate operations next to the UI: `src/components/**/*.graphql`
- Generated hooks (`useCreateEventMutation`, …) from `src/gql`
- After changing documents or the API schema: `bun nx run front:codegen` (repo root), or `bun serve:front:with-codegen`
- Schema source: `apps/api/schema.graphql`

### Result unions

Every query/mutation returns a discriminated union (success type + typed rejections). GraphQL always responds with HTTP 200, so rejections arrive as **data**, not errors. Call sites **must** narrow `__typename` with ts-pattern.

Helpers: `src/gql/rejection.ts` (`rejectionPattern`, `rejectionMessage`, `isRejection`).

```typescript
match(res.changeUserPassword)
  .with({ __typename: 'VoidOutput' }, () => ...)
  .with({ __typename: 'ValidationRejection' }, () => ...)
  .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
  .exhaustive()
```

Rejection typenames: `ValidationRejection`, `BusinessRuleRejection`, `UnauthorizedRejection`, `ForbiddenRejection`, `NotFoundRejection`, `InternalErrorRejection`.

Frontend uses GraphQL-generated enums, not API domain enums.

## REST uploads

GraphQL is JSON-only here. File uploads stay on REST (`src/api/upload.ts`):

- `POST /user/upload-picture`
- `POST /admin/user/:id/upload-picture`
- `POST /wishlist` (create with optional logo)
- `POST /wishlist/:id/upload-logo`

Do not add new REST helpers unless the operation needs a file.

## Styling

- **Use `styled()`** whenever possible instead of `sx`
- **Reserve `sx`** for one-off styles or rapid prototyping
- Always use theme values via the `theme` parameter
- Breakpoints: `theme.breakpoints.up('md')`
- Naming: descriptive names with `Styled` suffix (`HeaderStyled`, `ContainerWrapper`)

## MUI (important)

- Be careful with `component` prop — it often causes TypeScript errors
- Button navigation: `component={Link}` may need type assertions. Prefer `onClick={() => navigate('/')}` with `useNavigate()`
- Lists: avoid `<Typography component="ul">`; use `<Box component="ul">`
- For simple navigation, `useNavigate()` is more reliable than `component` prop

## DOM structure

Avoid wrapper-only containers. Before adding a div, ask whether it adds unique structural, semantic, or styling value.

Problematic:

```jsx
<OuterContainer>
  <InnerList>
    {items.map(item => (
      <Item key={item.id} />
    ))}
  </InnerList>
</OuterContainer>;
```

If `OuterContainer` only contains `InnerList`, merge their styles into one component.

Nested containers are fine when they differ by semantics (`<section><ul>`), animation/positioning, reusability, state, or responsive behavior.

## Pages open without an account

- The pages opened from a link (`routes/lists`, `routes/secret-santas/new`, `join/$token`, `draw/$token`) are outside `_authenticated` and use `PublicPage` (header, « Se connecter » or « Mon espace »)
- **Fill first, sign up next**: a form filled without an account is saved on the device (`DraftService`), then `/register?redirectUrl=…` brings back to the page with a search param (`resume`, `join`, `reserve`) that finishes the action. `redirectUrl` always goes through `safeRedirectUrl`
- Profile picture and push prompts wait while the user is in the middle of such a flow (`MID_FLOW_PATH` in `AuthenticatedContainerOutlet`)
- A Secret Santa made on its own lives in an event of kind `SECRET_SANTA`: its page is `/secret-santas/$eventId` (`components/secret-santa/standalone`), and the lists of events ask for `EventKind.Event`
- **Public lists** (`components/wishlist/public`): `/lists/new` creates a list without an event, `/lists/$token` is what the link opens, with `reserve` as its return param. Their occasions (label, icon, colors, default of « Garder la surprise ») are in `wishlist-occasion.ts`. A list may have no event: never assume `events[0]`

## Onboarding

- New users land on `/welcome` (`components/onboarding`), unless `redirectUrl` takes them back to what they were doing: what they came for, then one optional screen (photo, birthday, signup source), then straight to that flow
- `START_INTENTS` (`start-intents.ts`) lists the ways to start; `StartIntentList` shows them there and on the events page while it is empty

## Shop links

- Every link to a shop is a `<ShopLink item={item}>` (`src/components/partner/`), never a plain `<a href={item.url}>`: it opens the partner link when there is one and the visitor allows it, and sets the right `rel`. Ask for `partnerLink { url needsConsent }` next to `url` in the query. Edit forms keep using `url`
- A page that shows shop links ends its list with `<PartnerNotice items={…} />`: the mention Amazon requires, and the consent for the Awin cookie, asked once. It renders nothing when no program is configured
- The choices live on the device (`partner-preference.ts`), since guests have no account. `/funding` explains them and lets people change them

## Push notifications

- `public/sw.js` (plain service worker, also the PWA fetch handler) shows the `push` messages and opens their `url` on click
- `usePushNotifications()` (`src/hooks/`) holds the device status shared by the page (`src/pwa/push-notifications.ts`: `unconfigured`, `install` on an iPhone browser tab, `unsupported`, `denied`, `off`, `on`) and the id of this browser's subscription (`currentDeviceId`), and enables, disables or tests push. While push is on, each visit calls `syncPushSubscription` once: when the API answers `NotFoundRejection` (device removed from another one), the browser unsubscribes and push shows off. Only the "Activer" tap calls `registerPushSubscription`. `Notification.requestPermission()` must run straight from a tap (Safari)
- `PushNotificationPrompt` asks on phones when the app opens (`AuthenticatedContainerOutlet`); "Plus tard" and turning push off are remembered per user on the device (`PushPromptService`)
- The profile Notifications tab sets one channel per notification type (`ChannelPicker`), saved right away with an optimistic update; logout forgets the device (`forgetPushSubscription`)
- `PushDeviceList` (in `PushDeviceCard`) lists the user's devices with push on: « Cet appareil » for this browser (it keeps the switch), « Retirer » (`removePushDevice`) for the others. Names, details and order come from `push-device.ts`, shared with the admin
- Admin, read only: the « Push » column of the users list, and the user page's Notifications tab (`AdminUserNotifications`: subscribed devices, channel per notification, no remove action). Channel labels and icons come from `CHANNEL_COPY` (`notification-copy.tsx`), shared with `ChannelPicker`

## Tests

Vitest. Run `bun test:unit` from the repo root, or `bun nx test front`.
