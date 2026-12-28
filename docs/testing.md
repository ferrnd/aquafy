# Testing

| Level | Where | What it covers |
| --- | --- | --- |
| Unit | `apps/web/src`, `apps/importer/test` | Formatting, filters, both languages having the same messages, cleaning and classification of source data |
| API and data | `apps/api/test` | Every endpoint against a real database: contract, filters, languages, errors, permissions, rate limit, and data rules such as every photo having an author and a license |
| End to end | `apps/web/e2e` | Every page in both languages on a desktop and a phone screen, and the main flows |

## Unit and API tests

They need the seeded database described in [installation](installation.md):

```bash
npm test                              # all workspaces
npm test -w @aquafy/api               # one workspace
npx vitest --root apps/web src        # watch mode
```

The API tests create one species and delete it. They change nothing else.

## End-to-end tests

They run against the built site, because development mode hides caching problems. Build it, start both servers, then run Playwright:

```bash
npm run build -w @aquafy/api && npm start -w @aquafy/api
npm run build -w @aquafy/web && npm start -w @aquafy/web

npx playwright install --only-shell chromium     # once
npm run e2e -w @aquafy/web
npm run e2e -w @aquafy/web -- --project=phone    # one screen size
```

Set `INTERNAL_API_KEY` in `.env`, or the tests can reach the rate limit. `E2E_URL` points them at another address.

Each page is checked for:

- status, language, a single main heading, title and `hreflang` links
- no sideways scrolling and no errors in the console, in both themes
- the WCAG 2.2 A and AA rules that axe can verify

Automated rules find only part of the accessibility problems. Keyboard use and screen readers still need a person.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on `main`:

1. **Lint, types and contract**, with a check for known vulnerabilities in dependencies
2. **Unit, data and API tests**, on a new database with migrations and seed
3. **End-to-end tests**, on the production build
4. **Docker images**, which starts the whole stack and asks for one page and one record
