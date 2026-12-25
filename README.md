# Sonix Backend

Node.js (Express + MongoDB + JWT) backend for [Sonix Music](https://github.com/shikharyadav16/sonix-app), powering Google Sign-In authentication, user preference syncing, and server-driven app version checks.

---

## Features

- **Google Sign-In Verification** — verifies Google ID tokens server-side with `google-auth-library` (checks `email_verified` and audience), upserts users in MongoDB (`sonix_app.users`), and issues HS256 JWT session tokens.
- **User Preferences Sync** — stores and updates each user's preferred music language (`English` / `Hindi`).
- **App Version Check** — serves live `latestVersion`, `updateUrl`, and `message` from MongoDB (`sonix_app.app_config`) with `.env` fallback so the Flutter app can enforce major-version updates.
- **Security Hardening** — `helmet`, configurable `cors`, `express-rate-limit` on `/api/auth`, strict query mode, and stateless Bearer JWT auth.

---

## Setup

### Prerequisites

- Node.js `>= 20.0.0`
- MongoDB Atlas (or local MongoDB) connection string
- Google Cloud **Web application** OAuth Client ID

### Install & Run

1. **Clone the repository:**
   ```bash
   git clone https://github.com/shikharyadav16/sonix-backend.git
   cd sonix-backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create `.env` from `.env.example`:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Fill in:
   - `MONGODB_URI` — MongoDB connection string
   - `MONGODB_DB_NAME` — database name (default `sonix_app`)
   - `GOOGLE_WEB_CLIENT_ID` — Google Cloud Web OAuth Client ID (`...apps.googleusercontent.com`; comma-separated if supporting multiple IDs)
   - `JWT_SECRET` — strong random string (at least 32 characters)
   - `LATEST_APP_VERSION` — default version seeded into `app_config` on first start
   - `APP_UPDATE_URL` — official download URL returned to outdated clients

4. **Start the server:**
   ```bash
   npm run dev   # development (node --watch)
   npm start     # production
   ```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/wake-up` | Public | Lightweight keep-alive endpoint returning `{ "status": "ok" }`. |
| `GET` | `/health` | Public | Server, MongoDB connection, and Google config status. |
| `GET` | `/api/app/version` | Public | Returns `{ latestVersion, updateUrl, message }` from `sonix_app.app_config` (or `.env` fallback). |
| `POST` | `/api/auth/google` | Public | Verifies `{ idToken, language }`, upserts user in `sonix_app.users`, and returns `{ token, user }`. |
| `GET` | `/api/auth/me` | Bearer JWT | Returns `{ user }` for the authenticated session. |
| `PATCH` | `/api/auth/preferences` | Bearer JWT | Updates `language` (`English` or `Hindi`) and returns `{ user }`. |
| `POST` | `/api/auth/logout` | Bearer JWT | Stateless logout confirmation (`{ ok: true }`). |

---

## Project Structure

```text
sonix-backend/
├── src/
│   ├── config.js          # Environment loading & validation
│   ├── db.js              # Mongoose connection helpers
│   ├── server.js          # Express app, middleware, seeding & lifecycle
│   ├── middleware/
│   │   └── auth.js        # JWT signing & Bearer verification middleware
│   ├── models/
│   │   ├── AppConfig.js   # app_config schema for live version metadata
│   │   └── User.js        # users schema & public JSON serializer
│   └── routes/
│       ├── app.js         # /api/app/version route
│       └── auth.js        # /api/auth/* routes
├── .env.example           # Redacted environment variable template
├── .gitignore             # Excludes node_modules, .env, logs & secrets
├── package.json           # Dependencies & scripts
├── package-lock.json      # Locked dependency tree
└── README.md              # Documentation
```

---

## Security Notes

- Never commit `.env`, credentials, or private keys.
- Rotate `JWT_SECRET` and database credentials if ever exposed.
