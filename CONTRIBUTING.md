# Contributing

Corrections to the data are as welcome as code.

## Data

Open an issue with the **Data correction** template. Every correction needs a source other people can check. A value without a source is left empty.

To fix it yourself, edit the files in `apps/importer/editorial`, then rebuild the snapshot as described in [data sources](docs/data-sources.md). Do not edit the snapshot by hand.

Images need an author, a license that allows adaptation, and the address of the original. Cards accept only cutouts of real photos of the exact species.

## Code

1. Follow the [installation](docs/installation.md) guide.
2. Create a branch from `main`: `feat/…`, `fix/…`, `docs/…` or `chore/…`.
3. Make small commits that each do one thing.
4. Run `npm run lint`, `npm run typecheck` and `npm test`. For changes in the site, also run the [end-to-end tests](docs/testing.md).
5. Open a pull request and fill in the template.

### Commits

The project uses [Conventional Commits](https://www.conventionalcommits.org), in English: `feat(api): filter species by continent`. The scopes are `api`, `web`, `importer` and `database`.

### Conventions

- Code, documentation, branches and commits are in English.
- Interface texts live in `apps/web/messages`, always in both languages. A test fails when one is missing.
- A change in the API requires new generated files. See [changing the contract](docs/api.md#changing-the-contract).
- A new dependency needs a reason in the pull request.
- Pages must work with a keyboard and pass the accessibility checks.

### Versions

Releases follow [Semantic Versioning](https://semver.org). A breaking change in the API gets a new version in the address, such as `/api/v2`.

## Security

Do not describe a vulnerability in a public issue. Open an issue that only asks for a private contact, and the maintainer will answer with one.
