# SentinelIDS - run guide

## Project layout

- `frontebd/` - React + Vite frontend.
- `server/` - Express API, MongoDB models, authentication, scanner and Socket.IO.
- `docker-compose.yml` - local MongoDB, backend and production frontend containers.

## Option A: Run the complete application with Docker (recommended)

1. Install Docker Desktop and start it.
2. In the project root, create `server/.env` by copying `server/.env.example`.
3. In `server/.env`, set a random `JWT_SECRET` with at least 32 characters. Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) to create an administrator account. Provider keys are optional for features that use Cloudinary or Gemini.
4. Run from the project root:

   ```powershell
   docker compose up --build
   ```

5. Open `http://localhost:8080`. The API health endpoint is `http://localhost:5000/`.
6. Stop the application with `Ctrl+C`, then run `docker compose down` when needed. MongoDB data remains in the `sentinelids-mongo-data` volume. To remove the database permanently, use `docker compose down -v`.

Docker Compose starts a local MongoDB container. The backend uses `mongodb://mongo:27017/sentinelids` inside the Docker network, so an Atlas connection and hostel Wi-Fi access to Atlas are not required.

## Option B: Run frontend and backend separately

This option requires a local MongoDB server listening on `mongodb://127.0.0.1:27017`.

Backend terminal:

```powershell
cd server
Copy-Item .env.example .env
npm ci
npm run dev
```

Frontend terminal:

```powershell
cd frontebd
Copy-Item .env.example .env
npm ci
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## Environment configuration

Backend `server/.env` must contain at least:

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/sentinelids
JWT_SECRET=replace_with_a_random_secret_at_least_32_characters_long
COOKIE_SAME_SITE=lax
ADMIN_EMAIL=
ADMIN_PASSWORD=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

Frontend `frontebd/.env` contains only public browser configuration:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Never put `JWT_SECRET`, `MONGO_URI`, Cloudinary API secrets or Gemini API keys in frontend environment variables.

## Verification

Frontend:

```powershell
cd frontebd
npm run lint
npm run build
```

Backend:

```powershell
cd server
npm run check
```

## Local network scanner

The live LAN scanner is a separate local process. Start it from another terminal:

```powershell
cd server
node localScannerAgent.js
```

Keep that terminal open while using the scanner. The agent only offers directly connected private IPv4 subnets and requires explicit authorization in the UI. The cloud-hosted backend cannot scan a laptop's private LAN directly.

## Important notes

- The API requires MongoDB. It does not silently switch to in-memory storage.
- Admin seeding occurs only when both `ADMIN_EMAIL` and `ADMIN_PASSWORD` are configured.
- Uploaded `.env` files must never be committed. If any real credentials were shared or pushed, rotate them; deleting the files from a new archive does not remove secrets from Git history.
- For production deployment, use HTTPS, configure the exact frontend origin in `FRONTEND_URL`, and set `COOKIE_SAME_SITE=none` for cross-site frontend/API hosting. Ensure cookies are Secure in production.

## GitHub Actions: Jest tests and frontend checks

The repository workflow at `.github/workflows/ci-cd.yml` runs on pushes, pull requests, and manual dispatch. It has two jobs:

- **Frontend:** installs dependencies, runs ESLint, and builds the Vite application.
- **Backend:** installs dependencies, checks JavaScript syntax, runs Jest tests with coverage, and uploads the coverage report.

Snyk vulnerability scanning is intentionally not included. No Snyk account or GitHub secret is required.

### One-time backend test dependency setup

From the project root, run:

```powershell
cd server
npm install
npm run check
npm test
npm run test:ci
```

The backend package includes Jest and Supertest as development dependencies. `npm install` refreshes `server/package-lock.json` after those dependencies are added. Commit the updated `server/package-lock.json` together with `server/package.json`.
