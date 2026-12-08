# System Architecture — Job Portal

## 1. High-Level Architecture

Job Portal follows a decoupled **Client–Server MERN architecture** with external managed services for candidate identity (**Clerk**), media/document storage (**Cloudinary**), database persistence (**MongoDB**), and error observability (**Sentry**).

```text
+-------------------------------------------------------------------+
|                        CLIENT (React + Vite)                      |
|  ClerkProvider -> BrowserRouter -> AppContextProvider -> Pages    |
|  - Candidate UI: Home, ApplyJob, Applications                     |
|  - Recruiter UI: RecuriterLogin, Dashboard (Add/Manage/View)      |
+-----------------+----------------------------------+--------------+
                  |                                  |
   Clerk Session  | Bearer JWT                       | Custom Header
   (getToken())   |                                  | (headers.token)
                  v                                  v
+-------------------------------------------------------------------+
|                     SERVER (Express 5 / Node ESM)                 |
|  - CORS + clerkMiddleware()                                       |
|  - POST /webhooks (express.raw -> Svix verify -> User sync)       |
|  - express.json()                                                 |
|  - /api/jobs     (Public job queries)                             |
|  - /api/users    (Clerk getAuth / req.auth + Multer -> Cloudinary)|
|  - /api/company  (protectCompany JWT + Multer -> Cloudinary)      |
|  - Sentry Express Error Handler + errorMiddleware                 |
+--------+---------------------+--------------------+---------------+
         |                     |                    |
         v                     v                    v
+----------------+   +------------------+   +---------------+
|    MongoDB     |   |    Cloudinary    |   |    Sentry     |
|  (Mongoose 9)  |   | Logos & Resumes  |   | Error & Trace |
+----------------+   +------------------+   +---------------+
```

---

## 2. Frontend Architecture (`client/`)

### 2.1 Provider Hierarchy (`client/src/main.jsx`)
1. `ClerkProvider` (`publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY`)
2. `BrowserRouter` (`react-router-dom`)
3. `AppContextProvider` (`client/src/context/AppContext.jsx`)
4. `App` (`client/src/App.jsx`)

### 2.2 Global State (`AppContext.jsx`)
`AppContext` centralizes shared client state and API side-effects:
- **Search & Discovery:** `searchFilter` (`{ title, location }`), `isSearched`, `jobs` (fetched on mount via `GET /api/jobs`).
- **Candidate State:** `userData` (`GET /api/users/user`), `userApplications` (`GET /api/users/applications`), triggered automatically when Clerk `user` resolves.
- **Recruiter State:** `showRecruiterLogin`, `companyToken` (initialized from `localStorage.getItem('companyToken')`), `companyData` (`GET /api/company/company`), triggered whenever `companyToken` changes.

### 2.3 Routing Topology (`client/src/App.jsx`)
| Path | Component | Access |
| --- | --- | --- |
| `/` | `Home` | Public |
| `/apply-job/:id` | `ApplyJob` | Public (Apply action requires Clerk user + resume) |
| `/applications` | `Applications` | Candidate (Clerk session used for fetch/upload) |
| `/dashboard` | `Dashboard` | Protected via `ProtectedRoute` (`companyToken` required) |
| `/dashboard/add-job` | `AddJob` | Protected (Nested `Outlet`) |
| `/dashboard/manage-jobs` | `ManageJobs` | Protected (Nested `Outlet`, default redirect target) |
| `/dashboard/view-application` | `ViewApplication` | Protected (Nested `Outlet`) |

---

## 3. Backend Architecture (`server/`)

### 3.1 Initialization & Middleware Order (`server/server.js`)
The middleware pipeline order in `server.js` is critical for correctness:
1. `import 'dotenv/config'` — Loads environment variables first.
2. `import './config/instrument.js'` — Initializes Sentry (`@sentry/node`) before Express routes/models load so Mongoose instrumentation hooks properly.
3. `await connectDB()` — Connects to MongoDB via `server/config/db.js` (also configures public DNS servers `8.8.8.8` and `1.1.1.1` for SRV lookups).
4. `await connectCloudinary()` — Configures Cloudinary SDK and validates connectivity via `cloudinary.api.ping()`.
5. `app.use(cors())` — Enables cross-origin requests.
6. `app.use(clerkMiddleware())` — Parses Clerk session tokens on incoming requests.
7. `app.post('/webhooks', express.raw({ type: 'application/json' }), clerkWebhooks)` — **Registered before `express.json()`** so Svix can verify the raw unparsed request body signature.
8. `app.use(express.json())` — Parses JSON payloads for all remaining routes.
9. API Route Mounts:
   - `/api/company` -> `companyRoutes`
   - `/api/jobs` -> `jobRoutes`
   - `/api/users` -> `userRoutes`
10. Diagnostic Routes: `/`, `/test`, `/test-api-error`, `/test-sentry`.
11. `Sentry.setupExpressErrorHandler(app)` — Captures unhandled Express errors in Sentry.
12. `app.use(errorMiddleware)` — Formats error responses as `{ success: false, message, errors }`.

### 3.2 Layered Module Responsibilities
- **Routes (`server/routes/`):** Map HTTP paths, Multer single-file upload middleware (`upload.single(...)`), and `protectCompany` middleware to controller handlers.
- **Middlewares (`server/middlewares/`):**
  - `protectCompany`: Validates `req.headers.token` JWT against `JWT_SECRET`, fetches `Company` excluding `password`, and attaches `req.company`.
  - `errorMiddleware`: Converts thrown/forwarded errors into JSON responses.
- **Controllers (`server/controllers/`):** Execute Mongoose queries, `bcrypt` comparisons, Cloudinary uploads, and HTTP responses.
- **Models (`server/models/`):** Define Mongoose schemas for `User`, `Company`, `Job`, and `JobApplication`.
- **Utils (`server/utils/`):** `ApiError` custom error class and `generateToken(id)` JWT helper.

---

## 4. Key Data & Request Flows

### 4.1 Candidate Sync & Application Flow
1. User signs in with Clerk on the frontend.
2. Clerk sends a `user.created` webhook to `POST /webhooks`; `svix` verifies `svix-id`, `svix-timestamp`, and `svix-signature`, and `User.create()` stores the user with Clerk's `data.id` as `_id`.
3. Candidate uploads a PDF on `/applications` -> `POST /api/users/update-resume` with `Authorization: Bearer <clerkToken>` -> Multer writes temp file to `server/uploads/` -> Cloudinary uploads with `resource_type: 'raw'` -> `User.resume` saves `secure_url`.
4. Candidate clicks **Apply Now** on `/apply-job/:id` -> `POST /api/users/apply` -> checks duplicate `(jobId, userId)` -> creates `JobApplication` with `status: 'Pending'`.

### 4.2 Recruiter Job Lifecycle Flow
1. Recruiter registers (`POST /api/company/register`) or logs in (`POST /api/company/login`), receiving a 30-day JWT stored in `localStorage.companyToken`.
2. Recruiter creates a job (`POST /api/company/post-job`) with `headers: { token: companyToken }` -> stored in `Job` with `visible: true`.
3. Recruiter toggles visibility (`POST /api/company/change-visiblity`) or updates application status (`POST /api/company/change-status`).

---

## 5. Deployment Topology

- **Backend (`server/vercel.json`):** Configured for Vercel `@vercel/node` routing all paths `/(.*)` to `server.js`. Note: `app.listen(PORT)` is executed unconditionally in `server.js`; for pure serverless deployment, ensure environment variables and ephemeral filesystem behavior (`server/uploads/`) are accounted for.
- **Frontend (`client/`):** Built via `npm run build` (`vite build`) into `client/dist/`. Note: `client/vercel.json` currently duplicates the server Vercel config and should be updated to SPA rewrites when deploying the client independently on Vercel.
