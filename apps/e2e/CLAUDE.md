# End-to-end tests (`apps/e2e`)

The few journeys that must never break, on a phone, with the built front, the real API and the emails it sends. The details stay in the unit and integration tests: a new test here is a whole journey, not one more case of a page.

## Running

- `bun test:e2e` — starts its own containers, API (port 8090) and front (port 4300), next to those of the development and of the integration tests
- `bun test:e2e secret-santa` — one file; `bun test:e2e --ui` to follow the steps, `bun test:e2e --trace on` to read them afterwards
- The first time: `bunx playwright install chromium`. With a Chromium already on the machine, set `CHROMIUM_PATH` instead

`run-tests.ts` starts the containers, then Playwright starts the two servers (`playwright.config.ts`). The front reads `apps/front/.env.e2e`.

## Writing a test

- Import `test` and `expect` from `src/support/test.ts`: `page` is a phone that has never opened the app, `openOtherPhone()` the one of somebody else
- The tests share one database and run in parallel: every person comes from `newPerson()`, never from a fixed address
- `api` prepares what the journey starts from; what the test is about goes through the pages
- `mailbox` reads the emails: follow the link that was sent, never build it
- Find elements as a user does, by role, label or text. No `waitForTimeout`: `expect(...)` waits by itself
- Nothing outside of `localhost` answers (fonts, Google, LaunchDarkly): every feature flag is off
