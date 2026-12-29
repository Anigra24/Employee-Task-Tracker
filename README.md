# Employee Task Tracker

Full-stack Employee Task Tracker built with Angular 19, Node.js 20, Express 5, Sequelize 6, and Oracle 19c (`oracledb` Thin mode).

## Database Migrations (Oracle 19c)

Table creation is managed exclusively by Sequelize migrations in `backend/migrations/` using the existing `.env` database configuration (`config/database.js`), tracked in Oracle's `"SequelizeMeta"` table.

Run all migration commands from `backend/`:

- **Check migration status (read-only):**
  ```powershell
  npm run db:migrate:status
  ```
- **Initialize a fresh database:**
  ```powershell
  npm run db:migrate
  ```
- **Adopt an already-initialized database safely (no data/table changes):**
  ```powershell
  npm run db:migrate:baseline
  npm run db:migrate
  ```
  `db:migrate:baseline` records already-existing tables in `"SequelizeMeta"` without altering tables or data, then `db:migrate` creates only any missing tables.
- **Roll back the latest migration (development only):**
  ```powershell
  npm run db:migrate:undo
  ```

> **Note:** `database/schema.sql` is deprecated. Do not execute it manually.

## Postman API Collection

- **Location:** `postman/Employee-Task-Tracker.postman_collection.json`

### Import into Postman

1. Open Postman and click **Import**.
2. Select `postman/Employee-Task-Tracker.postman_collection.json`.

### Configure Variables

Open the imported collection's **Variables** tab (no separate environment file is needed) and set:

- `baseUrl`: Backend URL (default `http://localhost:5000`)
- `adminEmail` / `adminPassword`: Admin account credentials
- `userEmail` / `userPassword`: Standard user account credentials

Leave `accessToken`, `employeeId`, `projectId`, and `taskId` empty; collection test scripts populate them automatically as you run requests.

### Authentication Flow & Cookie Handling

- **30-second Access JWT:** Running `1. Authentication -> Login as Admin` (or `Login as User`) saves the returned JWT into `accessToken`, which is automatically attached as a Bearer token on protected requests.
- **HttpOnly Refresh Cookie (`ett_refresh`):** The 8-hour absolute-expiry refresh token is issued as an `HttpOnly` cookie scoped to `/api/auth`. Postman's built-in **cookie jar** stores and sends this cookie automatically—never attempt to read it from scripts.
- **Refresh Rotation & Logout:** Run `1. Authentication -> Refresh Access Token (Cookie Rotation)` to rotate the cookie and update `accessToken`, or `Logout (Revoke Session & Clear Cookie)` to revoke the session in Oracle, clear the cookie jar entry, and reset `accessToken`.
