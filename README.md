# SplitEase

SplitEase is a React + Express expense-splitting app backed by Neon PostgreSQL and Prisma. It records who paid, calculates each member's share, simplifies debts, and keeps group expenses and balances in sync with Neon Realtime.

## Features

- Email/password registration and login with bcrypt password hashing and 7-day JWTs
- Private, responsive React dashboard with expense charts and group summaries
- Create groups, invite registered users by email, and delete groups as the creator
- Add, edit, and delete expenses with equal or custom splits
- Group balances with a greedy minimum-transaction simplification
- Record partial or full settlements against current simplified debts
- Live group activity updates through membership-authorized Neon Realtime queries
- Request validation, group-membership authorization, Helmet, CORS, and auth rate limiting
- Seed script for a demo group and users

## Requirements

- Node.js 20 or newer and npm
- A Neon PostgreSQL project with pooled and direct connection strings

## Run locally

Open two terminals from the project root. Neon CLI setup stores the database and Realtime service values in the root `.env.local`; the API loads that file automatically. Do not copy `NEON_REALTIME_SECRET` into any `VITE_` variable.

### 1. Configure and run the API

```powershell
cd server
Copy-Item .env.example .env
# Set JWT_SECRET in server/.env (and use the Neon Realtime secret from root .env.local if it is not already set there)
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run dev
```

### 2. Configure and run the web app

```powershell
cd client
Copy-Item .env.example .env
# Set VITE_NEON_REALTIME_URL to the public Realtime URL from root .env.local
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The frontend reads the backend origin from `VITE_API_URL`; the default is `http://localhost:5000/api`.

To load the demo data, stop the API if running, then from the project root:

```powershell
cd server
npm run seed
```

Demo account: `alex@splitease.demo` / `splitease123`. The seed script only refreshes its own demo users and group.

## Environment

`server/.env`:

| Variable | Description |
| --- | --- |
| `PORT` | API port (defaults to `5000`) |
| `DATABASE_URL` | Neon pooled PostgreSQL connection string used by the app |
| `DATABASE_URL_UNPOOLED` | Neon direct PostgreSQL connection string used by Prisma Migrate |
| `JWT_SECRET` | Long, random signing key for JWTs |
| `CLIENT_URL` | Allowed frontend origin; comma-separate multiple origins |
| `NEON_REALTIME_SECRET` | Server-only Neon Realtime signing secret |

`client/.env`:

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | API base URL, including `/api` |
| `VITE_NEON_REALTIME_URL` | Public Neon Realtime WebSocket URL |

## API

All routes return JSON. Private routes require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register and receive a JWT |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `GET` | `/api/auth/me` | Get the authenticated user |
| `GET` | `/api/groups` | List groups the user belongs to |
| `POST` | `/api/groups` | Create a group |
| `GET` | `/api/groups/:id` | Get a group the user belongs to |
| `POST` | `/api/groups/:id/members` | Add a registered user by email |
| `DELETE` | `/api/groups/:id` | Delete a group (creator only) |
| `GET` | `/api/groups/:id/expenses` | List group expenses |
| `GET` | `/api/groups/:id/expenses/live` | Seal an authorized live activity query for the group |
| `POST` | `/api/groups/:id/expenses` | Create an expense |
| `PUT` | `/api/groups/:id/expenses/:expenseId` | Update an expense |
| `DELETE` | `/api/groups/:id/expenses/:expenseId` | Delete an expense |
| `GET` | `/api/groups/:id/balances` | Get member net balances and simplified transactions |
| `POST` | `/api/groups/:id/settle` | Record a settlement |
| `GET` | `/api/dashboard/stats` | Get totals, groups, and chart data |
| `GET` | `/api/health` | Health check |

Expense bodies include `title`, `amount`, `category`, `date`, `paidBy`, and `splits: [{ "user": "<id>", "amount": 12.34 }]`. Pass `splitMode: "equal"` to calculate equal shares on the server; otherwise split amounts must exactly equal the total in cents. Settlement bodies include `from`, `to`, `amount`, and optionally `date`.

## Deploy

### Render + Neon PostgreSQL

1. Create a Neon project and copy its pooled connection string (hostname includes `-pooler`) to `DATABASE_URL`; set the direct, non-pooled connection string to `DATABASE_URL_UNPOOLED`.
2. Deploy the repository to Render using `server/render.yaml`. Its build command is `npm install && npx prisma generate && npx prisma migrate deploy`; migrations use the direct connection configured in `directUrl`.
3. Configure both database variables, `JWT_SECRET` as a long random secret, `NEON_REALTIME_SECRET` as the Neon Realtime secret, and `CLIENT_URL` as the deployed Vercel origin in Render.

### Vercel

1. Import the repository in Vercel and set the project root to `client`.
2. Add `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
3. Add `VITE_NEON_REALTIME_URL` using the public Realtime URL from Neon.
4. Add the deployed Vercel origin to `allowedOrigins` in `neon.ts`, then run `neon deploy` so browsers on that origin can connect.

For local development, create the initial migration with `npx prisma migrate dev --name init` and generate the Prisma Client with `npx prisma generate`, both from `server`. Check migration files into source control so Render can apply them with `migrate deploy`. Keep database credentials in hosting environment settings; do not commit `.env` files.

The root `npm run build` command builds the Vite client. The app keeps the existing REST API for writes and initial page loads; Realtime broadcasts only opaque expense/settlement IDs and update timestamps, and the browser refreshes the normal authorized REST endpoints when group activity changes. Realtime queries check group membership both when sealed and while subscribed. Logging out reloads the page to discard the previous session's Realtime client.

The initial Prisma migration creates a new PostgreSQL schema; it does not copy existing records from a MongoDB database.

## Database IDs and frontend compatibility

The database uses UUID primary keys. API serializers keep the existing response keys (`_id` for groups, expenses, members, and split records; `id` for the auth user) and keep money values as JSON numbers. **No frontend field-name changes are required.** Treat IDs as opaque strings; do not rely on MongoDB ObjectId formatting.
