# Backend setup (Node.js + SQLite)

## 1) Install Node.js

1. Download and install Node.js LTS: https://nodejs.org
2. Reopen terminal and verify:

```powershell
node -v
npm -v
```

## 2) Install dependencies

From project folder:

```powershell
npm install
```

## 3) Start backend server

```powershell
npm start
```

Server runs on:

- `http://localhost:3000`
- Health endpoint: `GET http://localhost:3000/api/health`

## 4) Test registration and login

- Open `register_window.html`, create account.
- Open `login_window.html`, log in with that account.

The backend stores users in local SQLite file:

- `database.sqlite`

## Implemented endpoints

- `POST /api/register` body:

```json
{
  "username": "john123",
  "email": "john@example.com",
  "password": "secret123"
}
```

- `POST /api/login` body:

```json
{
  "username": "john123",
  "password": "secret123"
}
```

## Notes

- Passwords are not stored as plain text (they are hashed with bcrypt).
- This is a good beginner setup for a local project.
- For production later, consider PostgreSQL + sessions/JWT + HTTPS + email verification.
