# SentinelIDS

SentinelIDS is a React + Express network security monitoring and incident management application.

## Run with Docker

1. Copy `server/.env.example` to `server/.env`.
2. Set `JWT_SECRET` to a random value with at least 32 characters.
3. Optionally configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` (minimum 12 characters) to seed an administrator.
4. From this repository root, run `docker compose up --build`.
5. Open `http://localhost:8080`. The API health endpoint is `http://localhost:5000/`.

Docker Compose provisions MongoDB locally. See [SETUP_FIXED.md](SETUP_FIXED.md) for separate frontend/backend development, environment variables, scanner-agent instructions and verification commands.

## Project folders

- `frontebd/`: React + Vite application.
- `server/`: Express API, MongoDB models, authentication, network scanner, reports and Socket.IO.
- `.github/workflows/ci-cd.yml`: GitHub Actions CI for frontend lint/build and backend syntax validation.

Never commit `.env` files or real credentials.
