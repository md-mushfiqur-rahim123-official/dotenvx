# dotenvx

**Validate, document, and manage .env files. Catch missing variables before they cause production bugs.**

```
dotenvx .env
```

## Why dotenvx?

Every project has `.env` files. Most developers never validate them. A missing env variable means a production outage at 2 AM.

`dotenvx` gives you visibility into your environment configuration:
- See all variables at a glance
- Detect empty or misconfigured values
- Compare environments (dev vs staging vs prod)
- Generate `.env.example` automatically
- Check nothing is missing before deployment

## Quick Start

```bash
npx dotenvx-cli .env
```

## Usage

```bash
# View all variables
dotenvx .env

# Generate .env.example from .env
dotenvx --example

# Check .env matches .env.example
dotenvx --check

# Compare two env files
dotenvx .env --diff .env.production

# Show what's missing for deployment
dotenvx .env --missing .env.production

# Sort variables alphabetically
dotenvx --sort

# JSON output for scripts
dotenvx --json
```

## Example

```
$ dotenvx .env

  .env — 12 variables

  DATABASE_URL=postgresql://localhost:5432/myapp
  API_KEY=sk-...
  NODE_ENV=development
  PORT=3000
  REDIS_URL=(empty)

  ⚠ 1 empty variable
    REDIS_URL
```

## Features

- **Validate** — find empty, missing, or misconfigured variables
- **Compare** — diff two .env files (dev vs prod)
- **Document** — generate `.env.example` automatically
- **Sort** — keep variables organized
- **Safe** — read-only by default, no network calls

## License

MIT
