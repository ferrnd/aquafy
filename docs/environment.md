# Environment variables

All parts read one `.env` file at the root of the repository. Copy `.env.example` to create it. Git ignores `.env`. Variables set by the host take precedence.

## API

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | required | PostgreSQL connection. Also used by the migrations and the seed |
| `API_PORT` | `4000` | Port of the API |
| `CORS_ORIGINS` | `http://localhost:3000` | Origins allowed to call the API from a browser, separated by commas |
| `RATE_LIMIT_PER_MINUTE` | `120` | Requests per minute for each address |
| `TRUST_PROXY_HOPS` | `0` | Number of proxies in front of the API. With a wrong value, all visitors share one rate limit or can forge their address |
| `ADMIN_API_KEY` | empty | Enables creating, changing and deleting species. At least 16 characters. While empty, the API is read-only |
| `INTERNAL_API_KEY` | empty | Lets the site skip the rate limit when it renders pages. At least 16 characters, the same value in both |
| `LOG_LEVEL` | `info` | Level of the JSON logs |

The API stops at startup when a value is invalid.

## Site

| Variable | Default | Purpose |
| --- | --- | --- |
| `API_URL` | `http://localhost:4000` | Address the server uses to reach the API |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Address browsers use to reach the API |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Public address, used in canonical links, `hreflang` and sitemaps |
| `INTERNAL_API_KEY` | empty | Same value as in the API |
| `BUILD_STANDALONE` | empty | Any value makes the build produce a self-contained server, as the Docker image needs |

`NEXT_PUBLIC_*` values are written into the browser code during the build. Changing them requires a new build. Never put a secret in them.

## Importer

| Variable | Default | Purpose |
| --- | --- | --- |
| `IMPORTER_CONTACT` | empty | Address or email sent in the `User-Agent`. Wikimedia allows a higher rate to clients that identify themselves |

## Generating a key

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```
