# ShareHub: Community Resource Sharing

**Borrow it. Don't buy it.**

ShareHub is a web app for lending and borrowing items within a community (college, hostel, or residential society). Members list things they use only sometimes (books, tools, calculators, sports gear, electronics), request them for specific dates, and the owner approves, hands over, and marks the item returned.

Built as a hackathon-style full-stack project with **React (Vite) + FastAPI + MongoDB Atlas**.

---

## 1. Tech Stack

| Part | Used |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Tailwind CSS, `react-hot-toast`, `react-error-boundary`, `lucide-react` |
| Backend | Python 3.10+, FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, PyJWT, `bcrypt`, `slowapi`, Motor |
| Database | MongoDB Atlas (only), database `sharehub` |
| Files | Local `backend/uploads/` served by FastAPI `StaticFiles` |
| Architecture | Routes → Services → Repositories → MongoDB |

No Docker is used. The backend reads all secrets from `backend/.env`. Nothing is hardcoded.

---

## 2. Project Structure

```
ShareHub/
├── backend/
│   ├── .env                        # real local settings (gitignored)
│   ├── .env.example                # template
│   ├── requirements.txt
│   ├── seed.py                     # demo users, items, and requests
│   ├── uploads/                    # uploaded item photos (served at /uploads)
│   └── app/
│       ├── main.py                 # app, CORS, lifespan, handlers, /health, /uploads, 404 catch-all
│       ├── core/
│       │   ├── config.py           # pydantic-settings, reads backend/.env
│       │   ├── database.py         # Motor connection, ping, index creation
│       │   ├── security.py         # bcrypt hashing, JWT create/decode
│       │   └── logging.py          # timestamped logs with request ID
│       ├── common/
│       │   ├── deps.py             # get_current_user, get_optional_user
│       │   ├── errors.py           # AppError + standard error shape
│       │   ├── limiter.py          # slowapi limiter
│       │   └── utils.py            # ObjectId parsing, UTC dates, sanitizers, validation helpers
│       └── modules/
│           ├── users/              # routes.py, service.py, repository.py, schemas.py
│           ├── items/              # routes.py, service.py, repository.py, schemas.py
│           └── requests/           # routes.py, service.py, repository.py, schemas.py
├── frontend/
│   ├── .env                        # VITE_API_URL (gitignored)
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js          # design tokens: colors, radii, shadows, Inter
│   ├── postcss.config.js
│   ├── public/favicon.svg
│   └── src/
│       ├── main.jsx                # Router, ErrorBoundary, AuthProvider, CommunityProvider
│       ├── App.jsx                 # all routes, Toaster
│       ├── index.css               # Tailwind layers + shared classes
│       ├── constants.js            # API URL, status colors, options, keys
│       ├── categoryMeta.js         # category icons + pastel colors
│       ├── api/client.js           # Axios, JWT interceptor, 401 + network handling
│       ├── context/                # AuthContext, CommunityContext
│       ├── hooks/usePageTitle.js
│       ├── utils/format.js         # dates, time-ago, image URL resolver
│       ├── layouts/                # MainLayout, AuthLayout (split login with artwork)
│       ├── components/             # Navbar, Footer, ItemCard, BookingCalendar, ItemForm,
│       │                           # RequestsBoard, RequestCard, StatusBadge, ProgressTracker,
│       │                           # Modal, EmptyState, ErrorState, Skeleton, Toast, guards, etc.
│       └── pages/                  # Home, Browse, ItemDetail, AddItem, EditItem, Login, Signup,
│                                   # MyRequests, IncomingRequests, MyItems, 404, 403, 500, Placeholder
├── README.md
└── .gitignore
```

---

## 3. MongoDB Atlas Setup (do this first)

1. Sign in at <https://www.mongodb.com/atlas> and create a free cluster (shared M0 is enough).
2. **Database Access** → **Add New Database User** → choose Password authentication. Save the username and password.
3. **Network Access** → **Add IP Address** → add your current IP. For a quick hackathon demo you can allow access from anywhere, but remove that rule afterwards.
4. **Database** → **Connect** → **Drivers** → **Python** → copy the connection string (`mongodb+srv://...`).
5. Replace `<password>` in the string with your database user password. If the password has special characters, URL-encode them (`@` → `%40`, `#` → `%23`, and so on).
6. Open `backend/.env` and paste the string as `MONGODB_URI`. Keep `DB_NAME=sharehub`.
   - Never commit `backend/.env`. It is in `.gitignore`. Use `backend/.env.example` as the template.
7. The app appends `DB_NAME` itself. You do not need a database name inside the connection string.
8. Start the backend (step 4). On startup it pings Atlas and creates these indexes:
   - `users.email` (unique)
   - `items`: `(community, category)`, `(owner_id)`, text index on `(title, description)`
   - `borrow_requests`: `(item_id, status, start_date, end_date)`, `(borrower_id)`, `(owner_id)`
9. If Atlas cannot be reached, the backend exits immediately with a clear `STARTUP FAILED: Could not connect to MongoDB Atlas...` message. Check the password, the IP access list, and `MONGODB_URI`.

### Backend `.env` values

| Variable | Purpose | Default in `.env.example` |
|---|---|---|
| `MONGODB_URI` | Atlas connection string | placeholder |
| `DB_NAME` | Database name | `sharehub` |
| `JWT_SECRET` | Secret used to sign tokens | placeholder (replace it) |
| `JWT_ALGORITHM` | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Login lifetime in minutes | `1440` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `UPLOAD_DIR` | Upload folder, relative to `backend/` | `uploads` |
| `MAX_UPLOAD_SIZE_MB` | Maximum photo size | `2` |
| `MONGO_TIMEOUT_MS` | Atlas server selection timeout | `5000` |

---

## 4. Run the Backend

Use **Git Bash on Windows** (or any shell). Python 3.10+ is required.

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
source .venv/Scripts/activate          # Windows Git Bash
# .venv\Scripts\Activate.ps1           # Windows PowerShell
# source .venv/bin/activate            # macOS / Linux

python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Load demo data (optional, but recommended for the demo)

> **Warning:** `seed.py` clears the `users`, `items`, and `borrow_requests` collections in `DB_NAME`, then inserts 6 demo users, 19 items, and 12 borrow requests. Run it only on an empty or demo database. Do **not** run it on data you want to keep.

```bash
python seed.py
```

The demo dates are relative to the day you run the script, so the dashboard always has current loans, an overdue item, pending requests, and history.

### Start the API

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

If you prefer not to activate the venv:

```bash
.venv/Scripts/python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Check it:

- Health: <http://127.0.0.1:8000/health> → `{"status":"ok","database":"connected",...}`
- Swagger UI: <http://127.0.0.1:8000/docs>
- Unknown API route: <http://127.0.0.1:8000/does-not-exist> → JSON 404 with the standard error shape

---

## 5. Run the Frontend

Open a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>.

Production build check:

```bash
npm run build
npm run preview     # http://127.0.0.1:4173 (add this origin to CORS_ORIGINS if you use it)
```

`frontend/.env` already contains:

```env
VITE_API_URL=http://127.0.0.1:8000
```

The backend allows origins `http://localhost:5173` and `http://127.0.0.1:5173` by default. Use the dev server URL `http://127.0.0.1:5173` so the API and the CORS list match.

---

## 6. Demo Accounts (after `python seed.py`)

**Password for every account: `Password123`**

| Email | Name | Community | Useful for |
|---|---|---|---|
| `aarav@example.com` | Aarav Mehta | Greenwood College | Owner of the borrowed Casio calculator and of a pending drill request; borrower with approved/returned history |
| `priya@example.com` | Priya Sharma | Greenwood College | Borrower of the Casio calculator; owner of the Electric Kettle, badminton racket, and camping tent |
| `rohan@example.com` | Rohan Verma | Maple Hostel | Owner of the overdue cricket bat and of a book with no bookings |
| `sneha@example.com` | Sneha Iyer | Maple Hostel | Has an **overdue** cricket bat, so new requests are blocked until it is returned |
| `imran@example.com` | Imran Khan | Sunrise Society | Owner of the step ladder with a pending request |
| `kavya@example.com` | Kavya Nair | Sunrise Society | Borrower with returned history and an approved Pressure Cooker request |

Useful demo flows:

- Sign in as **Aarav** → Incoming badge shows `1` → approve the drill request → mark handed over → mark returned.
- Sign in as **Rohan** → Incoming shows the overdue cricket bat → Mark Returned.
- Sign in as **Sneha** → try to request Rohan's *Higher Engineering Mathematics* → blocked with an overdue message.
- Sign in as **Priya** → My Items shows pending request links → open *My Requests* / *Incoming Requests*.
- Browse or search for `Calculator`, `Drill`, `Cricket Bat`, or `Textbook`.

---

## 7. API Overview

Base URL: `http://127.0.0.1:8000`. All endpoints except `/health`, `/auth/signup`, `/auth/login`, `GET /items`, and `GET /items/{id}` need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API + database health |
| POST | `/auth/signup` | Create account → token + user |
| POST | `/auth/login` | Login → token + user |
| GET | `/auth/me` | Current user (used to restore/validate a session on refresh) |
| GET | `/items?q=&category=&available=&community=&sort=&page=&limit=` | Browse/search/filter/paginate active items |
| POST | `/items` | Create item (`multipart/form-data`, optional `image`) |
| GET | `/items/{id}` | Item detail, owner info, booked ranges; owner can also open their unlisted item |
| PUT | `/items/{id}` | Update own item (`multipart/form-data`, optional `image`, `remove_image`) |
| DELETE | `/items/{id}` | Soft-delete own item; blocked while it has an active request or loan |
| POST | `/requests` | Create a borrow request (status `PENDING`) |
| PATCH | `/requests/{id}/approve` | Owner: `PENDING → APPROVED` (re-checks overlap) |
| PATCH | `/requests/{id}/reject` | Owner: `PENDING → REJECTED` |
| PATCH | `/requests/{id}/handover` | Owner: `APPROVED → BORROWED` |
| PATCH | `/requests/{id}/return` | Owner: `BORROWED → RETURNED` (also allowed when overdue) |
| PATCH | `/requests/{id}/cancel` | Borrower: `PENDING/APPROVED → CANCELLED` |
| GET | `/me/items` | Own non-deleted items (including unlisted) + `pending_request_count` |
| GET | `/me/requests` | Requests the user made + status counts |
| GET | `/me/incoming` | Requests for the user's items + status counts (used for the pending badge) |
| GET | `/uploads/{filename}` | Uploaded photos (static) |

### Standard error shape

Every error uses the same JSON shape:

```json
{
  "error": {
    "code": "ITEM_NOT_FOUND",
    "message": "Item not found",
    "details": []
  }
}
```

Validation errors (`422`) add field-level details:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{ "field": "start_date", "message": "Start date cannot be in the past" }]
  }
}
```

Status codes used: `200/201/204` success, `400` malformed request/invalid ID, `401` missing/invalid/expired token, `403` not allowed, `404` missing resource/route, `409` conflict, `422` validation failed, `429` rate limited, `500` unexpected error, `503` database unavailable.

### Request state machine

```
PENDING ──approve──> APPROVED ──handover──> BORROWED ──return──> RETURNED
   │                     │
   ├──reject──> REJECTED └──cancel──> CANCELLED
   └──cancel──> CANCELLED

OVERDUE = stored status BORROWED and end_date < today (computed, never stored)
```

Rules enforced in the service layer:

- Owner only: approve, reject, hand over, mark returned. Borrower only: cancel.
- Invalid transitions return `409 INVALID_STATE_TRANSITION`.
- Cannot borrow your own item (`403 CANNOT_BORROW_OWN_ITEM`).
- Start date cannot be in the past; return date must be after the start date (`422` field details).
- No new request may overlap an `APPROVED` or `BORROWED` booking (`409 BOOKING_OVERLAP`). Approval checks again, so two overlapping pending requests cannot both be approved.
- A duplicate pending request by the same user for the same item and dates returns `409 DUPLICATE_REQUEST`.
- A borrower with any overdue loan cannot create a new request (`409 OVERDUE_ITEMS`).
- An item with a `PENDING`, `APPROVED`, or `BORROWED` request cannot be deleted (`409 ITEM_HAS_ACTIVE_REQUEST`).
- Only the owner can edit or delete an item (`403 FORBIDDEN`).
- Login and signup are rate-limited to 10 requests per minute per IP (`429 RATE_LIMITED`).
- Emails are trimmed and lowercased. Passwords are hashed with bcrypt and never returned. JWT expiry comes from `.env`.
- Uploads: JPG/PNG/WebP only, checked by content type, magic bytes, and size (2 MB default); stored under random UUID filenames.

---

## 8. Frontend Behavior

- **Home** (`/`): OLX-style landing page with pill search, popular searches, category circles, recently added carousel, pastel promo cards, trust strip, and footer.
- **Browse** (`/browse`): URL-driven filters (`q`, `category`, `available`, `community`, `sort`, `page`), debounced search (400 ms), pill chips, sort dropdown, pagination pills, loading skeletons, error + Retry, empty states with Clear filters.
- **Item detail** (`/items/:id`): large photo/placeholder, tags, description, owner card, sticky borrow card. The custom calendar disables past dates and approved/borrowed date ranges. Owner sees Edit/Delete instead of the borrow button.
- **Add/Edit item** (`/items/new`, `/items/:id/edit`): photo preview with type/size checks, required fields validated before submit, field errors from the server shown under the right field, loading submit button, availability switch, Cancel.
- **Login/Signup**: split layout with artwork, show/hide password, minimum 8-character password rule shown up front, black pill submit button, clear errors under fields, password preserved if submit fails.
- **My Requests** (`/requests`) and **Incoming Requests** (`/incoming`): Active/Past pill tabs with counts, request cards with status pill and 4-step tracker, owner/borrower actions only when valid, confirmation dialogs for Reject and Cancel.
- **My Items** (`/my-items`): pending-request links, Edit/Delete, unlisted badge for inactive listings.
- **Routing**: custom 404 for unknown URLs, item-not-found message for missing IDs, 403 page for editing someone else's item, 500 page and ErrorBoundary fallback with Retry, protected routes redirect to Login and return to the requested page afterwards, logged-in users visiting Login/Signup go home.
- **Session**: token and user are stored in `localStorage`; refresh keeps the user signed in and validates `/auth/me`. A `401` on a protected call clears the session, redirects to Login with **"Session expired, please log in again"**, and shows it as an inline banner and a toast.
- **Feedback**: success/error toasts (top-right, 4 s), skeleton loaders, empty states, retry buttons, network message **"Can't reach the server. Check your connection"**, disabled submit buttons with spinners.
- **Accessibility/responsive**: labels (visible or `sr-only`), alt text / placeholder roles, keyboard-usable buttons and modal Escape handling, visible focus outlines, mobile hamburger menu with search, responsive grids, horizontal category/carousel scrolling.

---

## 9. Final Test Checklist

Run the backend and frontend, then use <http://127.0.0.1:5173>. “API” checks can also be done at <http://127.0.0.1:8000/docs>.

### Happy path

- [ ] `GET /health` returns `200` with `"status":"ok"` and `"database":"connected"`.
- [ ] Sign up a new user with a community → redirected home (or to the page you came from) and logged in. Refresh the page → still logged in.
- [ ] Login with `aarav@example.com` / `Password123` → Home shows your community's listings, Incoming badge shows `1`.
- [ ] Home: use a popular search chip → Browse opens with that search in the URL and matching results.
- [ ] Browse: type in the search box and pause → URL updates once (debounced); change category, community, availability, sort, and page → results and URL update; use browser Back → state is restored.
- [ ] Login as `priya@example.com` → open *Electric Kettle* → pick a future start date and a later return date → **Request to Borrow** → toast "Request sent", page opens My Requests with a **Pending** request.
- [ ] Login as `aarav@example.com` → Incoming → **Approve** → card shows Approved and **Mark Handed Over** → click it → **Mark Returned** → toast and card moves to **Past** with status Returned.
- [ ] As the borrower, My Requests shows the same request moving through Pending → Approved → Borrowed → Returned (or Overdue), then in Past.
- [ ] My Items: pending request count appears on the item card; unlisted item (DSLR Camera Bag) shows **Not listed**; *Edit* and *Delete* work.
- [ ] Add item: submit empty form → red errors under Title, Category, Condition, Description. Fill them in and publish → item detail opens with owner controls. Edit it and save → changes show. Delete it → confirmation → toast, item gone.
- [ ] Overdue demo: login as `rohan@example.com` → Incoming shows the cricket bat with **Overdue** and **Mark Returned**; login as `sneha@example.com` → My Requests shows Overdue and no actions.
- [ ] Logout from the Account menu → token and user are cleared and you land on Login.

### Error paths (required)

- [ ] **Wrong password:** Login with `aarav@example.com` and a wrong password → red **"Invalid email or password"** (does not reveal which field is wrong). API: `401 INVALID_CREDENTIALS`.
- [ ] **Duplicate signup:** Sign up with an existing email (any letter case, with extra spaces) → **"Email already registered"** under Email. API: `409 EMAIL_ALREADY_REGISTERED`.
- [ ] **Expired / invalid token:** While logged in, open the browser console and run:
  ```js
  localStorage.setItem('sharehub_token', 'bad.token.value');
  location.href = '/my-items';
  ```
  → redirected to `/login?expired=1&next=%2Fmy-items` with the banner **"Session expired, please log in again"** and a toast; then log in and you return to `/my-items`.
  For real expiry, set `ACCESS_TOKEN_EXPIRE_MINUTES=1` in `backend/.env`, restart the API, log in, wait 60+ seconds, then try a protected action.
- [ ] **Bad URL (frontend):** open `/this-page-does-not-exist` → custom **404 Page not found** with **Go to Home**.
- [ ] **Bad item ID:** open `/items/000000000000000000000000` or `/items/not-an-id` → **Item not found** with a browse link. API: `404 ITEM_NOT_FOUND` or `400 INVALID_ID`.
- [ ] **Bad API route:** `GET /api/nope` or `POST /nope` → JSON 404 `ROUTE_NOT_FOUND`, not HTML.
- [ ] **Overlapping dates:** as `priya@example.com`, open *Yonex Badminton Racket* (it has an approved booking) → booked calendar dates are disabled/struck through; the "Already booked" line lists them. A forced API call for those dates returns `409 BOOKING_OVERLAP`.
- [ ] **Overlap at approval:** two different users request overlapping dates for the same free item (allowed while both are Pending). Approve one → `200`; approve the second → toast **"These dates overlap another approved or borrowed booking"**, `409 BOOKING_OVERLAP`, and it stays Pending.
- [ ] **Borrowing own item:** as `priya@example.com`, open her own *Electric Kettle* → no borrow button, only Edit/Delete. API: `POST /requests` for your own item → `403 CANNOT_BORROW_OWN_ITEM`.
- [ ] **Overdue block:** as `sneha@example.com`, request a free item (for example Rohan's *Higher Engineering Mathematics*) → toast **"You have overdue items. Return them before making a new request."**, API `409 OVERDUE_ITEMS`.
- [ ] **Delete blocked:** as `aarav@example.com`, try to delete *Casio FX-991EX Calculator* (active loan) → toast **"Cannot delete an item with an active request or loan"**, API `409 ITEM_HAS_ACTIVE_REQUEST`.
- [ ] **Not the owner:** open `/items/{priya-item-id}/edit` while logged in as Aarav → **403 Forbidden** page. API `PUT`/`DELETE` on another user's item → `403 FORBIDDEN`; borrower trying to approve or owner trying to cancel → `403 FORBIDDEN`.
- [ ] **Invalid state transition:** after a request is Returned, Rejected, or Cancelled, the action buttons disappear; a direct API call returns `409 INVALID_STATE_TRANSITION`.
- [ ] **Validation:** future start date is required (past dates are disabled); Return date must be after Start date; invalid dates report field-level `422` errors; Title < 3 characters, Description < 10 characters, missing Category/Condition → under-field errors.
- [ ] **Upload checks:** try a GIF/text file renamed as an image and a file over 2 MB → red error under the photo area; API also validates content type, magic bytes, and size.
- [ ] **Protected route:** logged out, open `/my-items` or `/requests` or `/items/new` → Login; after login you return to the page you asked for.
- [ ] **Logged-in auth pages:** while logged in, open `/login` or `/signup` → redirected home.
- [ ] **Double submit:** double-click Approve, Publish, or Request quickly → the button disables while loading and only one request is sent; a duplicate pending request returns `409 DUPLICATE_REQUEST`.
- [ ] **Rate limit:** submit the Login form with a wrong password 11+ times within a minute → `429 RATE_LIMITED` with **"Too many requests. Please try again later."** (wait a minute or restart the API to clear it).
- [ ] **Server unreachable:** stop the backend and reload a data page → **"Can't reach the server. Check your connection"** with a **Retry** button; restart and Retry works.
- [ ] **Unexpected UI error:** open `/500` → custom 500 page. An unexpected React render error is caught by the ErrorBoundary and shows **Something went wrong** with Retry and Go to Home.
- [ ] **Refresh:** reload any page while logged in → session and page data reload correctly.
- [ ] **Mobile:** at a narrow width (<640px) the navbar shows logo, search icon, hamburger; category row, carousel, and cards scroll or stack; the login artwork is hidden.

### API checks already exercised during development

The implementation was tested against a temporary MongoDB instance with 332 HTTP checks plus a rate-limit check. Covered areas: health, JSON 404s, malformed JSON, signup/login validation, email normalization, duplicate email, wrong password/unknown email, garbage/expired/bad-signature tokens, protected endpoints, pagination limits, search/filter/sort, item detail availability, booked ranges, inactive item visibility for owner vs guest, image upload accept/reject/serve, edit/delete ownership, soft delete, delete blocked by active request, full borrow state machine, duplicate requests, overlap at create and approve, overdue blocking and count, overdue owner actions, dashboard counts, CORS allow/reject, 429 body shape, and startup failure with an unreachable database.

---

## 10. Assumptions and Notes

1. **Brand name:** the UI uses **ShareHub** as the wordmark, matching the project folder.
2. **Communities:** the signup and filter dropdowns offer `Greenwood College`, `Maple Hostel`, and `Sunrise Society` (edit `frontend/src/constants.js` to add more). The backend accepts any trimmed community string of 2–60 characters.
3. **Community scoping:** every user and item belongs to one community. Browse is not hard-blocked by community; it defaults to the logged-in user's community and the filter/selector can switch to another community or All communities.
4. **Pending overlaps:** only `APPROVED` and `BORROWED` bookings block dates, as stated in the design. Multiple pending requests for the same dates are allowed, and approval re-checks overlap so only one can be approved.
5. **Soft delete:** an extra `deleted_at` field separates soft deletion from the owner's availability switch. `is_active=false` means "Not listed": hidden from Browse and from guests, still visible to the owner in My Items, and can be relisted by editing. Deleted items are hidden everywhere but request history still renders their item details.
6. **Dates:** booking dates are calendar dates with no time zone; they are stored as midnight UTC and compared consistently in UTC. `end_date` is inclusive. Overdue means `end_date` is before today.
7. **Return after overdue:** the owner can mark an overdue `BORROWED` loan as returned at any time. No scheduled job is needed.
8. **Extras added for the UI to work:** `GET /auth/me` (session restore/validation), `community` and `sort` query parameters on `GET /items`, and `display_status` / `permissions` fields on request responses so the frontend shows badges and buttons based on server-computed rules.
9. **Search:** case-insensitive substring match on title and description. The required MongoDB text index is still created on startup. The "Textbooks" popular chip searches for `Textbook` so it matches the demo titles.
10. **Uploads:** photos are optional. Seed items have no photo files, so the app shows pastel category placeholders. Uploaded files live in `backend/uploads/` and are not committed.
11. **Rate limits:** 10 requests per minute per IP for both login and signup. Storage is in-memory, so it resets when the API restarts and suits a single Uvicorn worker.
12. **Skipped optional/nice-to-have features:** ratings and reviews, notifications, wishlist/Saved hearts, chat, admin view, Google sign-in, the app-download banner, invite banner, and language selector. The navbar shows working **Requests**, **Incoming** (with pending count), **My Items**, and **Account** instead of non-working Notifications/Saved icons. The trust strip lists only the three implemented items.
13. **Unbuilt footer links:** About, Contact, Help, Safety Tips, Terms, Privacy, and Community Guidelines go to a simple in-app placeholder page, never a broken route.
14. **Demo data warning:** `seed.py` is destructive to the three collections in `DB_NAME`. Run it only on a database you are happy to reset.
15. **Secrets:** `backend/.env` and `frontend/.env` are gitignored. Only `.env.example` files should be shared. Replace `JWT_SECRET` with a long random value for anything beyond a local demo.
