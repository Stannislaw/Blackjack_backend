# Render + MySQL (University Server) Guide

## Is your previous code correct for Render + MySQL?

Not fully. Your previous backend used SQLite (`database.sqlite` local file), which is great for local testing but not for connecting to a remote university MySQL server.

Now backend uses MySQL (`mysql2`) and reads DB settings from environment variables.

## What is API base URL?

`API_BASE_URL` is the backend server address that your frontend calls with `fetch(...)`.

Examples:

- Local backend: `http://localhost:3000`
- Render backend: `https://your-service-name.onrender.com`

In frontend JS we now switch automatically:

- local browser (`localhost` / `127.0.0.1`) -> `http://localhost:3000`
- any other host -> `https://your-render-backend.onrender.com`

Replace `https://your-render-backend.onrender.com` with your real Render URL.

## Where to enter MySQL host/user/password/database?

You never put these in frontend JS.

Put them in backend environment variables:

- local development: create `.env` based on `.env.example`
- Render: Dashboard -> your service -> **Environment** -> add variables:
  - `MYSQL_HOST`
  - `MYSQL_PORT`
  - `MYSQL_USER`
  - `MYSQL_PASSWORD`
  - `MYSQL_DATABASE`
  - `MYSQL_SSL` (`true` or `false`)
  - `CORS_ORIGIN`
  - `PORT` (optional on Render)

## What is `server.js`?

`server.js` is your backend entry point.

It does these jobs:

1. Starts Express server
2. Connects to MySQL
3. Creates `users` table if missing
4. Defines endpoints (API routes)
5. Validates input and sends JSON responses

## What are endpoints?

Endpoint = URL + HTTP method in backend.

In your app:

- `POST /api/register` -> creates account
- `POST /api/login` -> checks login data
- `GET /api/health` -> checks if API + DB are alive

How to use endpoint from frontend:

```javascript
fetch(`${API_BASE_URL}/api/register`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username, email, password })
});
```

## What does `package.json` do?

`package.json` is a Node project manifest.

It defines:

- project metadata (`name`, `version`)
- start command (`npm start` -> runs `node server.js`)
- dependencies (libraries to install with `npm install`)

## Deploy on Render (backend)

1. Push project to GitHub
2. Render -> New -> Web Service -> select repository
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables from section above
6. Deploy

## Important: university MySQL accessibility

Render must be able to reach your university MySQL host from the public internet.

If university DB is restricted to campus network/IP allowlist only, connection may fail unless admins allow Render IPs or provide VPN/tunnel.

## Quick test after deploy

- Open: `https://your-service-name.onrender.com/api/health`
- Expected JSON with `status: ok` and `database: connected`

If database is disconnected, check env vars, firewall, SSL requirements, and MySQL permissions.
