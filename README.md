# KasKita

**KasKita** is a cash book application for Micro, Small and Medium Enterprises (MSMEs). Owners and staff record income and expenses, attach receipt photos as proof, and see their balance and totals on a dashboard. It is available as an Android mobile app and as a web app.

Developed by Achmad Rifqi Al Fatih, XI RPL 1, SMK Taruna Bhakti (2026).

## Status

| Part | Technology | Status |
|---|---|---|
| Database | MySQL | Schema and seed files done |
| Backend API | Node.js, Express.js | In development |
| Mobile app | Flutter | In development |
| Web app | Next.js | In development |
| Documentation | SRS | Draft done |

## Features

- Register, log in and log out (JWT authentication, passwords hashed with bcrypt)
- Two roles with different access: **owner** and **cashier**
- Category management (income and expense categories), Owner only
- Add, view, edit and delete transactions, with confirmation before deleting
- Receipt image upload (JPG or PNG, up to 2 MB), stored on Cloudinary
- Dashboard with balance, total income and total expenses
- Input validation and clear success and error messages
- Optional: search and filter, monthly summary, user management by the Owner

### Roles

| Action | Owner | Staff |
|---|---|---|
| Record, edit and delete transactions | All transactions | Own transactions only |
| Upload and view receipts | Yes | Own transactions only |
| View dashboard summary | All data | Own data |
| Manage categories | Yes | No (view only) |
| Manage users (optional) | Yes | No |

Self-registration creates a cashier account. Only an existing owner can create owner accounts or change user roles.

## Tech stack

| Part | Technology | Hosting |
|---|---|---|
| Database | MySQL 8 | Aiven |
| Backend API | Node.js, Express.js (REST, JSON) | Vercel |
| Web app | Next.js | Vercel |
| Mobile app | Flutter (Android) | APK build |
| Image storage | Cloudinary | Cloudinary |
| Source control | Git, GitHub (feature branches) | GitHub |

## Project structure

```
KasKita/
├── backend/
│   ├── express_server/
│   │   ├── prisma/             # Prisma schema and migrations
│   │   ├── src/
│   │   │   ├── config/
│   │   │   ├── middlewares/
│   │   │   ├── modules/        # auth, users, categories, transactions
│   │   │   ├── types/
│   │   │   └── utils/
│   │   └── tests/
│   └── mysql_database/
│       ├── schema/
│       └── migrations/         # Manual upgrade SQL for an existing Aiven DB
├── frontend/
│   └── flutter_mobile/
└── info/                       # Product diagrams and documentation
```

## Database

The backend uses MySQL through Prisma. The schema contains `users`, `categories`, `transactions`, and `receipts`; roles are stored as the `owner`/`cashier` enum on each user. Transaction amounts use `DECIMAL(15,2)`. Receipts are separate rows and can be associated with a transaction; their Cloudinary public IDs are retained for cleanup.

For a **new database**, execute `backend/mysql_database/schema/schema.sql` and then `backend/mysql_database/schema/seed.sql` in the target MySQL database. The schema requires MySQL 8.0.16 or newer to enforce its amount `CHECK` constraint. Do not execute this fresh-install schema over an existing production database.

For the already deployed Aiven database, first make a backup and identify which schema is deployed. **Run only one** migration:

- Legacy backend schema: has `roles`, `users.role_id`, and `transactions.receipt_image`, but no `receipts` table. Run [`20261201_upgrade_to_erd.sql`](backend/mysql_database/migrations/20261201_upgrade_to_erd.sql).
- Original ERD schema: has `users.role`, `transactions.transaction_date`, and a `receipts` table. Run [`20261201_harden_erd_schema.sql`](backend/mysql_database/migrations/20261201_harden_erd_schema.sql).

For the legacy backend schema, run:

```sql
SELECT id, amount FROM transactions WHERE amount <= 0;
SELECT u.id, u.role_id, r.role_name
FROM users u LEFT JOIN roles r ON r.id = u.role_id
WHERE r.id IS NULL OR LOWER(r.role_name) NOT IN ('owner', 'cashier');
SELECT CONSTRAINT_NAME, TABLE_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('users', 'transactions')
  AND REFERENCED_TABLE_NAME IS NOT NULL;
SELECT id FROM transactions WHERE created_at IS NULL;
```

For the original ERD schema, check invalid, missing, and orphaned data before tightening its columns:

```sql
SELECT id, role FROM users WHERE role IS NULL OR role NOT IN ('owner', 'cashier');
SELECT id FROM users
WHERE name IS NULL OR CHAR_LENGTH(name) > 120 OR email IS NULL
   OR CHAR_LENGTH(email) > 254 OR password IS NULL OR created_at IS NULL;
SELECT id FROM categories
WHERE name IS NULL OR CHAR_LENGTH(name) > 120 OR type IS NULL
   OR type NOT IN ('income', 'expense') OR created_at IS NULL;
SELECT id FROM transactions
WHERE user_id IS NULL OR category_id IS NULL OR amount IS NULL OR amount <= 0
   OR amount > 9999999999999.99 OR transaction_date IS NULL OR created_at IS NULL;
SELECT id FROM receipts
WHERE transaction_id IS NULL OR file_url IS NULL OR created_at IS NULL;
SELECT t.id FROM transactions t
LEFT JOIN users u ON u.id = t.user_id
LEFT JOIN categories c ON c.id = t.category_id
WHERE u.id IS NULL OR c.id IS NULL;
SELECT r.id FROM receipts r
LEFT JOIN transactions t ON t.id = r.transaction_id
WHERE t.id IS NULL;
```

Resolve any returned data issues first. The legacy migration copies `role_id` into the enum and moves `receipt_image` URLs into `receipts`, retaining the old columns/table for rollback. Both migrations expect the foreign-key names generated by the corresponding SQL (`users_ibfk_1`, `transactions_ibfk_1`, `transactions_ibfk_2`, and, for the ERD schema, `receipts_ibfk_1`); confirm them in `information_schema` before execution. Each script is one-time and must not be re-run.

Before running Prisma commands, configure `.env` with the Aiven `DATABASE_URL` shown in `backend/express_server/.env.example`. After applying the matching SQL migration, mark the Prisma baseline as applied once:

```powershell
cd backend/express_server
npx prisma migrate resolve --applied 20261201000000_initial
npx prisma migrate status
```

Use `npm run db:deploy` for subsequent Prisma migrations. Do not run `prisma db push` against the deployed database.

## Backend, web and mobile setup

Configure the backend environment using `backend/express_server/.env.example` as a reference. Set `DATABASE_URL` to the Aiven connection string, enable strict TLS (`sslaccept=strict`), and provide a random `JWT_SECRET` of at least 32 bytes. Keep all secrets out of Git.

Start the Express API:

```powershell
cd backend/express_server
npm install
npm run dev
```

Public registration always creates a cashier account. To bootstrap the first owner on a fresh database, set `OWNER_PASSWORD` temporarily through your deployment secret manager or process environment, then run `npm run create-owner -- "Owner Name" owner@example.com`. The command refuses to create another bootstrap owner once one exists. Owners can create and manage additional accounts through `/api/users`.

Run the Flutter app from `frontend/flutter_mobile`:

```
flutter pub get
flutter run
```

KasKita connects to `http://10.0.2.2:5000` by default (the Android emulator's
address for the host computer). On a physical phone, open **Account → Backend
connection** and enter the computer's LAN address, such as
`http://192.168.1.20:5000`. Use an HTTPS URL for a deployed API. The app keeps
the configured URL and signed-in session on the device.

The mobile app supports registration and sign-in, a balance/income/expense
overview, transaction listing and create/edit/delete actions, receipt image
uploads and previews, and category listing. Owners can also create, edit, and
delete categories. New registrations receive cashier access.

## Backend checks

From `backend/express_server`, run:

```powershell
npm test
npm run build
```

Receipt uploads require all three Cloudinary credentials. They are limited to JPEG/PNG files up to 2 MB, and the backend checks both the declared MIME type and file signature. CORS browser origins must be listed in `CORS_ORIGINS`; native mobile requests without an `Origin` header are accepted.

## Git workflow

The `main` branch holds the stable version. Each feature is built in its own branch, tested, and then merged into `main`:

- `feature/database`
- `feature/auth`
- `feature/categories`
- `feature/transactions`
- `feature/upload`
- `feature/flutter-app`
- `feature/web`

## Documentation

The Software Requirements Specification (SRS) is in the `docs/` folder: [link to be added].

## Deployment

| Part | Link |
|---|---|
| Web app | [link to be added] |
| Backend API | [link to be added] |
| Figma design | [link to be added] |
