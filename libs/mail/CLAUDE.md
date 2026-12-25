# `@wishlist/mail` (`libs/mail`)

react-email templates consumed by the API mail module.

## Layout

- `src/templates/` — one file per email; **default-export** the component (react-email preview discovers files that way). Also named-export the component and its props type for the API mapper.
- `src/components/` — shared shell (`EmailLayout`) and UI (title, panel, button, note)
- `src/styles.ts` — shared styles, on the same tokens as the app

## Commands

From the repo root: `bun mail:preview` (`bun nx run mail:preview`).

## Conventions

- Reuse `EmailLayout` and the UI primitives; do not duplicate header/footer markup in each template.
- Keep templates presentational. The API maps domain events to template props.
- The foot of an email depends on who receives it, not on the template: `EmailFooterProvider`, that the API puts around every template. Its links for a user (« Gérer mes notifications ») or a guest without an account (who entered their address, how to take it back) come from `MailFooters` in the API
- Export `render` from `react-email` via `src/index.ts` — that is the API entry point to turn a template into HTML.

## Design

- One email, one message: a `Title`, a short paragraph, the `Panel` with what it is about (event, list, address), one `PrimaryButton`. Say « vous », no emoji. The `preview` completes the subject, it never repeats it
- `news.tsx` is the only email with several subjects: the current edition of the news (see `apps/api/CLAUDE.md`)
- A genie for the good news, none in the security emails. The Secret Santa draw has its own header: the bauble of the reveal
- **Dark mode**: light colors are inline, the dark ones come from the `d-*` classes of `darkStyles`. A new element that has a color needs one of them. Icons keep their light tile in both
- **Phones**: `m-*` classes. react-email moves the padding of a `Section` to an inner cell that its class can't reach: put the padding on a `Column` when it has to change

## Images

In `apps/front/public/email`, served from `https://wishlistapp.fr/email`: a new image shows only once the front is deployed. **Never rename, replace or delete one that was sent** (`genie-*.png`, `wordmark.png` included, though no template uses them now): the emails already in the inboxes still load it. The same goes for the fonts, in `apps/front/public/fonts`.
