# Frontend (`apps/front`)

React app (Vite, Tailwind CSS, TanStack Router). Server data comes from GraphQL; REST is only used for the four multipart uploads.

## Running

- `bun serve:front` — React frontend (port 4200)
- `bun serve:front:with-codegen` — Frontend + GraphQL codegen in watch mode

## Architecture

- **Server state**: React Query via GraphQL codegen (`typescript-react-query`) from colocated `*.graphql` documents
- **Client state**: Redux Toolkit, for the auth session only. The profile is server state: `useCurrentUser()` to read it, `usePatchCurrentUser()` after changing it, `useCurrentUserId()` when only the id matters
- **UI**: own components in `src/components/ui`, in the shadcn/ui style: Radix primitives styled with Tailwind
- **Styling**: Tailwind CSS v4, colors and breakpoints set in `src/styles.css`
- **Routing**: TanStack Router, file-based, type-safe
- **Forms**: React Hook Form + Zod
- **Build**: Vite + SWC, SVGR for SVG imports
- **Uploads**: `src/api/upload.ts` for the remaining multipart REST calls

## Search params

Updating query params on the current route (page, search, sort, filter, tab) passes `replace: true`, so back leaves the page. A new history entry per change makes back step through each update and feels broken. Navigating to a different route still pushes an entry.

The enum of the tabs, filters or sorts of a page lives in its own small file next to the page (`edit-event-tab.ts`), never in the page: a route that imports a value from its page puts the whole page in the first bundle, without a warning.

## First load

Everybody downloads the entry of the build before seeing anything, often on a phone from a link. `initial-load-budget.ts` fails the build when its JavaScript goes over the limit of `vite.config.ts`, and lists the heaviest modules.

- What one page or one dialog needs comes with it. A big library behind a click is loaded on that click, as `EmojiSelector` does with `EmojiPicker`
- A window that every item of a list has is mounted at its first opening (`useHasOpened`): a list has up to a hundred cards
- Import lodash by function (`lodash/uniqBy`), never from `lodash`
- A screen is prepared as soon as its link is hovered or touched (`defaultPreload` in `src/router.ts`): a `beforeLoad` or a `loader` must have no side effect
- `firebase.json` keeps the files of `/assets` for a year, since their name changes with their content, and asks for the page again at each visit. A missing file answers 404, never the page

## Measuring the use of the app

`src/core/usage`: PostHog, through our own address (`VITE_POSTHOG_HOST`, a proxy that blockers don't know). Off while `VITE_POSTHOG_PROJECT_TOKEN` is empty: only `.env.production` has them. Google Analytics is apart, in `src/core/analytics.ts`.

- A page and a mutation are measured by themselves. A new mutation that says something about the use of the app gets its line in `MUTATION_EVENTS` (`mutation-events.ts`); a mutation that the API refuses is already counted (`action_refused`). For the rest, `trackUsage('link_shared', { method })`
- An event is a past action in snake case, with counts, choices and yes or no. **Never a title, a name, an email, a full link or a text that somebody typed**: only the domain of a shop (`shopOf`)
- Every address goes out as the model of its page (`/lists/$token`), since some are secrets (`usage-privacy.ts`)
- Nothing is kept on the device: no cookie, so no consent banner. Session recordings, or anything stored, would need the consent of the visitor first (CNIL)
- `MeasurementSwitch`, on the privacy page, turns off PostHog and Google Analytics on the device
- The SDK is the slim one, with the parts we use inside, loaded two seconds after the page: the CSP refuses the scripts that PostHog would add. A new part comes with its import in `posthog.ts`
- PostHog drops what comes from a headless browser: to see events in a test, start Chromium with a normal `--user-agent`

## Forms

- React Hook Form + Zod. Never copy server data into the form with an effect: pass it as `values`, with `resetOptions: { keepDirtyValues: true }` in a dialog, so that a refetch never erases what is being typed
- A dialog closes once the save worked, not before: its submit handler answers `Promise<boolean>`
- `values` holding a `DateTime` go through `useMemo`: two dates of the same day are not always equal to React Hook Form, which would reset the form at every render
- The limits of a field are those of the API: `INPUT_LIMITS` (`@wishlist/common`), with `zodRequiredString`, `zodText`, `zodEmail` and `zodNewPassword` (`src/utils/validation.ts`). Never write a number in a form
- The same form in several places has one schema and one fields component, read from a `FormProvider`: `event-form.ts` and `EventFields`, `secret-santa-settings.ts` and `SecretSantaSettingsFields`

## Session

- `/login` and `/register` choose where to go after signing in; their layout only redirects people already signed in as they arrive
- Only a refusal of the API ends the session (`session-refresh.ts`). An error or no answer at all is a passing failure, tried again

## GraphQL

- Colocate operations next to the UI: `src/components/**/*.graphql`
- Generated hooks (`useCreateEventMutation`, …) from `src/gql`
- After changing documents or the API schema: `bun nx run front:codegen` (repo root), or `bun serve:front:with-codegen`
- Schema source: `apps/api/schema.graphql`
- Query keys are generated: `useWishlistPageQuery.getKey({ wishlistId })` for one, `[useWishlistPageQuery.rootKey]` for all its variants. Never write one by hand

### Failures

- **A query that fails with nothing to show replaces the page** with `RouteErrorScreen` (« Réessayer »), from the defaults of `core/query-client.ts`. A page never handles it, and never takes missing data for « introuvable » or an empty list: that is for `NotFoundRejection`, or an empty answer
- What a page can do without (a select, a badge, a dialog) spreads `OPTIONAL_QUERY` in its options, and shows `QueryErrorAlert` where the data was expected
- `fetchGql` throws a `ConnectionError` when no usable answer came back, an `InternalErrorRejection` to a query included

### Result unions

Every query/mutation returns a discriminated union (success type + typed rejections). GraphQL always responds with HTTP 200, so rejections arrive as **data**, not errors. Call sites **must** narrow `__typename`.

A mutation goes through `useSettle()` (`src/hooks`): rejections and network failures end in a toast, and it answers the success type, or undefined. No `onError`, no `try`:

```typescript
const settle = useSettle();

const updated = await settle(updateEvent({ id, input }), {
  success: 'Évènement mis à jour',
  messages: { [BusinessRuleCode.RateLimited]: INVITATIONS_RATE_LIMITED_MESSAGE }, // only when the usual words don't fit
});
if (updated) onClose();
```

When a rejection does more than a message (an error on a field, a rollback), match it with ts-pattern and `.exhaustive()`, with the helpers of `src/gql/rejection.ts` (`rejectionPattern`, `rejectionMessage`, `isRejection`):

```typescript
match(res.changeUserPassword)
  .with({ __typename: 'VoidOutput' }, () => ...)
  .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.WrongOldPassword }, () => setError('oldPassword', ...))
  .with(rejectionPattern, rejection => setError('root', { message: rejectionMessage(rejection) }))
  .exhaustive()
```

`rejectionMessage` says what each business rule means (`BUSINESS_RULE_MESSAGES`, one entry per `BusinessRuleCode`): a call site only handles a code when it does or says more. It needs the `code`, so a document always asks for `... on BusinessRuleRejection { code }` when the union has it.

Rejection typenames: `ValidationRejection`, `BusinessRuleRejection`, `UnauthorizedRejection`, `ForbiddenRejection`, `NotFoundRejection`, `InternalErrorRejection`.

Frontend uses GraphQL-generated enums, not API domain enums.

## Dates

An event has a day, not a time: `isPastDay(event.eventDate)` (`src/utils/date.utils.ts`) says whether it is over. The day itself is not past yet, as on the API.

The mutations of a screen live in the tab or dialog that uses them, not in the page above it. When several screens share them, they go in a hook (`useSecretSantaActions`, for the Secret Santa of an event, the one made on its own and the admin).

## REST uploads

GraphQL is JSON-only here. File uploads stay on REST (`src/api/upload.ts`):

- `POST /user/upload-picture`
- `POST /admin/user/:id/upload-picture`
- `POST /wishlist` (create with optional logo)
- `POST /wishlist/:id/upload-logo`

Do not add new REST helpers unless the operation needs a file.

A refused picture throws a `UserFacingError`, whose message is for the user (`errorMessage(error)` in the toast). Its texts are shared with the API (`PICTURE_REFUSALS` in `libs/common`).

## Styling

- Start from `src/components/ui` (button, field, dialog, select, tabs…) and `src/components/common` (Title, Card, PageHero, EmptyState…) before writing a new element
- **Mobile first**: classes without a prefix are the phone version, `sm:` / `md:` / `lg:` add to it. The side navigation replaces the bottom bar from `md`. The page covers the whole screen (`viewport-fit=cover`): anything fixed to an edge adds its `env(safe-area-inset-*)`, and what sits above the phone bar uses `--bottom-nav-space`. In JS, use `useBreakpoint('md')`, only when CSS can't do it
- **Colors are tokens** (`bg-card`, `text-muted-foreground`, `text-primary`, `border-input`…), never raw hex or Tailwind palette colors (`gray-200`): the tokens carry both themes, so `dark:` is rarely needed
- Merge classes with `cn()` (`src/utils/cn.ts`), and let a component accept `className`. Variants use `class-variance-authority`
- A page or a step that asks one question shows its answers as `ChoiceCard`
- `Dialog` is a bottom sheet on phones (`mobile="fullscreen"` for long forms)
- The fonts are served by the site (`src/fonts.css`, files in `public/fonts`), never by a font host. The script of Google loads with `GoogleProvider`, only around the pages that use it (login, sign-up, profile). A new outside host needs the `Content-Security-Policy` of `firebase.json`, and a line in the privacy policy
- Icons: `lucide-react`. An icon alone needs an `aria-label` on its button
- Layers: bars 30, sheet 40, dialog 50, popover and confirm 60, tooltip 70
- `ReactNode` tests: use `hasContent()` rather than `node &&`
- No floating button: it hides what is under it and crowds the phone bar. What adds to a list is on the line of its title (`AddLink`, in the `action` of `Title` or in a `SectionHeader`), or is an empty spot in the grid (`AddItemCard` for the wishes)
- `Card` is the only bordered block: `<Card asChild><section>` for a part of the page, `<Card asChild interactive><Link>` for a card that opens something. Never a `div` with an `onClick`: a link opens in a new tab

### Accessibility

- A page has one `PageMain`: `SkipLink` and `PageFocus` (in the root route) move the focus there, after the menus and at each change of page
- `Dialog`, `ConfirmDialog` and the date picker give the focus back to what opened them (`useReturnFocus`). A new kind of window uses the same hook
- The title of a step in a form in several steps takes the focus with `useStepFocus`
- Buttons repeated in a list say what they act on: `aria-label={`Réserver : ${item.name}`}`, starting with the visible text
- A `Button` that is `loading` is not `disabled`, so that it keeps the focus: it ignores the taps by itself
- The messages of `useToast` live outside of `#root` (`Notifications`): an open dialog hides the app to screen readers
- No opacity on the text, the border of a field or an icon that means something: the tokens alone reach the contrasts

### Dark mode

- The `dark` class on `<html>` switches the tokens. The choice (light, dark, automatic) is saved on the device by `src/theme/theme-preference.ts`; a script in `index.html` applies it before the first paint, so keep both in sync
- Check every screen in both themes. `Logo` picks its version from the theme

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

- The pages opened from a link (`routes/lists`, `routes/secret-santas/new`, `join/$token`, `draw/$token`) are outside `_authenticated` and use `PublicPage` (header, « Se connecter » or « Mon espace »), with `errorComponent: PublicRouteErrorScreen`
- **Fill first, sign up next**: a form filled without an account is saved on the device as it is typed (`useDraftedForm`, over `DraftService`), then `/register?redirectUrl=…` brings back to the page with a search param (`resume`, `join`, `reserve`) that finishes the action, once (`useResumeAfterSignIn`). The schema of a draft only checks types: a form half filled is a good draft. `redirectUrl` always goes through `safeRedirectUrl`
- `/secret-santas/new` first asks people signed in whether the Secret Santa goes in one of their events (`AttachToEventStep`): an event brings its own guests, so nothing of the form is needed. `standalone` in the address skips the question, for a link that already knows the answer (`START_INTENTS`). Without an account the form comes first, as there is no event to offer
- Profile picture and push prompts wait while the user is in the middle of such a flow (`MID_FLOW_PATH` in `AuthenticatedContainerOutlet`)
- A Secret Santa made on its own lives in an event of kind `SECRET_SANTA`: its page is `/secret-santas/$eventId` (`components/secret-santa/standalone`), and the lists of events ask for `EventKind.Event`. The participant's own list opens by itself there (`useMySecretSantaWishlist`): never ask to create or link one. It is read and edited on the page of any other list (`/wishlists/$wishlistId`), which `findListSecretSanta` adapts: way back to the Secret Santa, no events, no public link
- The draw is revealed by `components/secret-santa/reveal` (`DrawReveal`): a full-screen illustration, at night in both themes, so its colors are fixed. One animation loop (`reveal-scene.ts`) draws the WebGL bauble and the snow, and sets the CSS variables the styles follow. Without WebGL the bauble is a gradient; with reduced motion it opens on a tap
- **Public lists** (`components/wishlist/public`): `/lists/new` creates a list without an event, `/lists/$token` is what the link opens, with `reserve` as its return param. Their occasions (label, icon, colors, default of « Garder la surprise ») are in `wishlist-occasion.ts`. A list may have no event: never assume `events[0]`
- **Legal pages** (`components/legal`: `/privacy`, `/terms`, `/legal`) say what the app really does: a new kind of data, provider, tracker or who sees what changes the privacy policy in the same pull request, with its date

## Search engines

- `src/seo/indexed-pages.ts` lists the pages that Google may show, with their title and description. A page is there or it is `noindex`: `<SEO page="/liste-de-noel" />` for one of them, `<SEO title="…" />` for the others, which hold private data or are a step of the app
- `prerender-pages.ts` writes these pages as HTML files at each build, with the sitemap: engines and assistants that don't run the app read them too, and visitors see them before the JavaScript. Any other address answers `app.html`, the empty app (`firebase.json`). `vite preview` does the same; the dev server only has the app
- What these pages show can't depend on the visitor: at build time there is no `window`, no session and no theme. A picture that changes with the theme has both versions, chosen by `dark:` classes (`Logo`, `AppScreen`)
- The app replaces the written page with its own once it is ready (`main.tsx`), so what is typed before that is lost: a page with a form has `prerendered: false`, only its title and description are written
- `components/landing/occasions` has one page per occasion, for the people who search for it (« liste de naissance »…). A new one needs its own advice and answers, not the text of another with one word changed: a new `OCCASION_LINKS` entry, a route and an `INDEXED_PAGES` entry

## Landing page

- `components/landing` sells the app with real screens of it, in the theme of the page: `AppScreen` puts them in a phone, or in a browser window from `md`. The pictures are in `src/assets/landing`, listed in `landing-screens.ts`
- When one of these screens changes for good, take its pictures again: phone (390 × 844) and computer (1200 × 800, 960 × 640 for the event), at twice the size, in both themes, with invented people, no brand and photos free to use
- The texts only promise what the app does

## Onboarding

- New users land on `/welcome` (`components/onboarding`), unless `redirectUrl` takes them back to what they were doing: what they came for, then one optional screen (photo, birthday, signup source), then straight to that flow
- `START_INTENTS` (`start-intents.ts`) lists the ways to start; `StartIntentList` shows them there and on the events page while it is empty

## Without a network

`public/sw.js` opens every page from the network and shows `public/offline.html` when there is none. That page stands alone: no script (the security policy refuses it), its styles and its picture inside. After changing it, give `OFFLINE_CACHE` a new name in `sw.js`, or the installed apps keep the old one. The answers of the API are private: never put them in a cache of the service worker.

## Push notifications

- `public/sw.js` (plain service worker, also the PWA fetch handler) shows the `push` messages and opens their `url` on click
- `usePushNotifications()` (`src/hooks/`) holds the device status shared by the page (`src/pwa/push-notifications.ts`: `unconfigured`, `install` on an iPhone browser tab, `unsupported`, `denied`, `off`, `on`) and the id of this browser's subscription (`currentDeviceId`), and enables, disables or tests push. While push is on, each visit calls `syncPushSubscription` once: when the API answers `NotFoundRejection` (device removed from another one), the browser unsubscribes and push shows off. Only the "Activer" tap calls `registerPushSubscription`. `Notification.requestPermission()` must run straight from a tap (Safari)
- `PushNotificationPrompt` asks on phones when the app opens (`AuthenticatedContainerOutlet`); "Plus tard" and turning push off are remembered per user on the device (`PushPromptService`)
- The profile Notifications tab sets one channel per notification type (`ChannelPicker`), saved right away with an optimistic update; logout forgets the device (`forgetPushSubscription`)
- `PushDeviceList` (in `PushDeviceCard`) lists the user's devices with push on: « Cet appareil » for this browser (it keeps the switch), « Retirer » (`removePushDevice`) for the others. Names, details and order come from `push-device.ts`, shared with the admin
- Admin, read only: the « Push » column of the users list, and the user page's Notifications tab (`AdminUserNotifications`: subscribed devices, channel per notification, no remove action). Channel labels and icons come from `CHANNEL_COPY` (`notification-copy.tsx`), shared with `ChannelPicker`

## Tests

Vitest. Run `bun test:unit` from the repo root, or `bun nx test front`.

`bun typecheck` covers this app and its specs; `bun nx typecheck front` checks it alone.
