# SentinelIDS - corrected source setup

## Project folders

- `frontebd/` - the React + Vite frontend (this is the frontend to run)
- `server/` - the Express + MongoDB backend
- The unused starter `frontend/` folder has been removed to avoid running the wrong app.

## 1. Configure the backend

Open a terminal in `Training/server`:

```bash
npm install
```

Copy `.env.example` to `.env` and fill in the values:

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/sentinelids
JWT_SECRET=PASTE_A_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS
JWT_EXPIRES_IN=1d
COOKIE_SAME_SITE=lax
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD=use-a-unique-password-at-least-12-characters
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

Generate a strong JWT secret with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

If you do not have MongoDB locally, use a reachable MongoDB deployment and put its connection URI in `MONGO_URI`. The server still requires MongoDB because users, tasks, events, and audit data are stored there. This correction does not silently replace the database with temporary in-memory storage.

Start the backend:

```bash
npm run dev
```

Check `http://localhost:5000/`. It should return `SentinelIDS API is running!`.

## 2. Configure the frontend

Open a second terminal in `Training/frontebd`:

```bash
npm install
```

Copy `.env.example` to `.env`. For local development, use:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

## 3. Verify the source

In `Training/frontebd`:

```bash
npm run lint
npm run build
```

In `Training/server`:

```bash
node --check server.js
```

## Important security notes

- Real credentials from the uploaded `.env` files were deliberately not copied into this corrected archive. Fill in `server/.env` locally. Do not commit either `.env` file.
- The frontend `.env` must contain only browser-safe `VITE_` values. Never put `JWT_SECRET`, `MONGO_URI`, Gemini API keys, or Cloudinary API secrets in it.
- If the original uploaded credentials were pushed to a public or shared Git repository, rotate the JWT secret, MongoDB credentials, Cloudinary API secret, and Gemini API key. Removing them from the current files does not remove them from Git history.
- Admin seeding now happens only when both `ADMIN_EMAIL` and `ADMIN_PASSWORD` are explicitly configured. There is no default admin password.
- For a cross-site production frontend/backend deployment, use HTTPS for both, set `COOKIE_SAME_SITE=none`, and set `FRONTEND_URL` to the exact frontend origin. The cookie is then marked Secure and HttpOnly.
- The server still needs a reachable MongoDB instance. The archive does not include `node_modules`; run `npm install` in both folders.
