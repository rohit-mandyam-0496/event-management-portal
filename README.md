# Event Management Portal

Node.js, Express, PostgreSQL and Sequelize API with a React frontend.

## Requirements

- Node.js 20.19+ or 22.13+
- PostgreSQL 13+ (or Docker: `docker compose up -d`)

## Run it

```bash
npm run install:all     # root, backend and frontend packages
npm run setup           # creates backend/.env with a random JWT secret
# edit backend/.env if your PostgreSQL user or password is not postgres/postgres
npm run db:setup        # creates the database, runs migrations, seeds demo data
npm run dev             # API on :4000, React app on :5173
```

Open <http://localhost:5173>.

| Username | Password    | Role  |
| -------- | ----------- | ----- |
| `admin`  | `Admin@123` | Admin |
| `alice`  | `User@123`  | User  |
| `bob`    | `User@123`  | User  |

These are demo accounts. The seed script refuses to run when `NODE_ENV=production`.

Single-server mode: `npm run build && npm start`, then open <http://localhost:4000>.

## Checks

```bash
npm run lint   # ESLint, backend and frontend
npm test       # API and WebSocket tests
```

Tests create and **wipe** a separate database named `<DB_NAME>_test`.
The PostgreSQL user needs permission to create databases.

## Try the single-login scenario

1. Sign in as `alice` in Safari.
2. Sign in as `alice` in Chrome.
3. Safari returns to the login screen at once with "You have logged in from another browser (Chrome)...".
4. Sign in again in Safari and Chrome is logged out the same way.

How it works: each login stores a new session id on the user and puts it in the JWT.
Every request and socket connection must match it, and older sockets are notified and closed.
If a socket is offline, the next request (or returning to the tab) logs that browser out.
Tabs of the same browser share one session.

## Publishing and time zones

- The creator enters date, time and time zone. The server converts them to UTC and stores `TIMESTAMPTZ`.
- The viewer's zone comes from the `X-Timezone` header (or `?timezone=`). It defaults to the browser
  zone in the UI and can be changed in the header.
- `GET /api/events` returns only events whose publish time has passed. The check happens on the server.
- A past publish time publishes immediately.
- Times skipped by a daylight-saving jump are rejected. For a repeated (ambiguous) time, Luxon picks one offset.
- Open event lists refresh every 30 seconds, so scheduled events appear without a reload.

## API

All routes except login and media need `Authorization: Bearer <token>`.

| Method | Route                                        | Description                                                             |
| ------ | -------------------------------------------- | ----------------------------------------------------------------------- |
| POST   | `/api/auth/login`                            | `{ username, password }`; rate limited                                  |
| GET    | `/api/auth/me`                               | Current user                                                            |
| POST   | `/api/auth/logout`                           | End the session                                                         |
| GET    | `/api/events`                                | Published events. `page`, `limit`, `categoryId`                         |
| GET    | `/api/events/mine`                           | Your events, including scheduled ones                                   |
| POST   | `/api/events`                                | Create (multipart, see below)                                           |
| DELETE | `/api/events/:id`                            | Temporary delete (owner or admin)                                       |
| GET    | `/api/admin/events`                          | `status=all\|published\|unpublished\|deleted`, with user and media info |
| DELETE | `/api/admin/events/:id?mode=soft\|permanent` | Delete                                                                  |
| POST   | `/api/admin/events/:id/restore`              | Restore a temporary delete                                              |
| GET    | `/api/categories`                            | Nested category tree                                                    |
| POST   | `/api/categories`                            | Admin: `{ name, parentId? }`                                            |
| DELETE | `/api/categories/:id`                        | Admin: only if it has no children or events                             |
| GET    | `/api/media/:id`                             | Photo, through the signed URL returned with events                      |

Errors look like `{ "message": "...", "code": "...", "details": [{ "field": "...", "message": "..." }] }`.

### curl example

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"User@123"}'

TOKEN=paste-the-token-here

curl -X POST http://localhost:4000/api/events \
  -H "Authorization: Bearer $TOKEN" -H 'X-Timezone: Asia/Kolkata' \
  -F title='React Meetup' -F description='Talks and networking' -F categoryId=1 \
  -F publishDate=2027-01-15 -F publishTime=18:30 -F timezone=Asia/Kolkata \
  -F photos=@one.jpg -F photos=@two.png

curl http://localhost:4000/api/events \
  -H "Authorization: Bearer $TOKEN" -H 'X-Timezone: America/New_York'
```

Logging in with curl counts as a new session and logs that user out of the browser.

## Structure

```
backend/src
  config/       environment and database
  db/           migrations and seed
  models/       Sequelize models and associations
  routes/       HTTP endpoints
  services/     events, categories, sessions, realtime
  middleware/   auth, validation, upload, errors
  validators/   zod schemas
frontend/src
  pages/        Login, Events, My events, Admin events, Categories
  components/   cards, forms, dialogs
  context/      auth and time zone
```

## Assumptions

- Any signed-in user can create events and delete their own. Admins can manage all of them.
- There is no sign-up screen because the brief asks only for login.
- Photos: JPEG, PNG, WebP or GIF, up to 10 per event, 5 MB each, stored in `backend/uploads`.

## Before real production use

- Serve over HTTPS and set a strong `JWT_SECRET`, database password and real accounts.
- The rate limiter and socket rooms live in memory. Running several API instances needs a shared
  store (for example Redis adapters for both).
- The token is kept in `localStorage`; an HttpOnly cookie with CSRF protection is the stricter option.
