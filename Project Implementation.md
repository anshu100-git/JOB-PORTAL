# Project Implementation Guide — Job Portal

This document walks through how the **Job Portal** application is implemented end-to-end across `server/` and `client/`, explaining how every module connects in the current codebase.

---

## 1. Backend Implementation (`server/`)

### 1.1 Bootstrap & Startup (`server/server.js`)
1. Loads `.env` variables with `import 'dotenv/config'`.
2. Initializes Sentry instrumentation via `import './config/instrument.js'` (`Sentry.init` + `Sentry.mongooseIntegration()`).
3. Connects to MongoDB (`await connectDB()`) and verifies Cloudinary (`await connectCloudinary()`).
4. Registers global middlewares:
   - `cors()`
   - `clerkMiddleware()` from `@clerk/express`
5. Registers `POST /webhooks` with `express.raw({ type: 'application/json' })` **before** `app.use(express.json())` so Svix can verify the raw payload signature.
6. Mounts REST routers:
   - `/api/company` (`server/routes/company.routes.js`)
   - `/api/jobs` (`server/routes/job.routes.js`)
   - `/api/users` (`server/routes/user.routes.js`)
7. Attaches `Sentry.setupExpressErrorHandler(app)` and `errorMiddleware` before listening on `process.env.PORT || 5000`.

### 1.2 File Upload Pipeline (`server/config/multer.js` + `cloudinary.js`)
- `multer({ dest: 'uploads/' })` saves uploaded files temporarily to `server/uploads/`.
- Company logos (`registerCompany`) are uploaded via `cloudinary.uploader.upload(imageFile.path)`.
- Candidate resumes (`updateUserResume`) are uploaded with `resource_type: 'raw'` and `public_id: resumes/${userId}/${Date.now()}${fileExtension}` so PDFs retain their extension and raw downloadability.

### 1.3 Controllers & Business Logic
- **Company (`company.controller.js`):**
  - `registerCompany`: Checks duplicate `email`, hashes password with `bcrypt.genSalt(10)`, uploads logo to Cloudinary, creates `Company`, and returns a 30-day JWT (`generateToken`).
  - `loginCompany`: Verifies `email` and `bcrypt.compare(password, company.password)`, returns `{ company, token }`.
  - `getCompanyData`: Returns `req.company` populated by `protectCompany`.
  - `postJob`: Creates a `Job` with `date: Date.now()` and `companyId: req.company._id`.
  - `getCompanyPostedJobs`: Queries `Job.find({ companyId })` and enriches each job with `applicants: applicants.length` via `Promise.all`.
  - `getCompanyJobApplicants`: Queries `JobApplication.find({ companyId })` and populates `userId` (`name image resume`) and `jobId` (`title location category level salary`).
  - `ChangeJobApplicationsStatus`: Updates `JobApplication` status by `_id`.
  - `changeVisibilty`: Verifies `companyId` ownership and toggles `job.visible`.
- **Jobs (`job.controller.js`):**
  - `getJobs`: Fetches all `Job` documents with `visible: true` and populates `companyId` excluding `password`.
  - `getJobsbyId`: Fetches a single `Job` by `:id` with `companyId` populated (`-password`).
- **Users (`user.controllers.js`):**
  - Uses `getAuth(req)` (or `req.auth()` in `getUserJobApplications`) to extract Clerk `userId`.
  - `getUserData`: Returns the synced `User` record.
  - `applyForJob`: Prevents duplicate `(jobId, userId)` entries (`409`), validates `Job` existence (`404`), and creates `JobApplication`.
  - `getUserJobApplications`: Lists user applications populated with `companyId` and `jobId`.
  - `updateUserResume`: Uploads PDF to Cloudinary and persists `userData.resume`.

---

## 2. Frontend Implementation (`client/`)

### 2.1 Application Entry & Providers (`client/src/main.jsx` & `App.jsx`)
- `ClerkProvider` wraps the app using `VITE_CLERK_PUBLISHABLE_KEY`.
- `BrowserRouter` provides client-side routing.
- `AppContextProvider` supplies state and API helpers to all routes.
- `App.jsx` renders:
  - Conditional `<RecuriterLogin />` modal when `showRecruiterLogin === true`.
  - Global `<ToastContainer />` (`react-toastify`).
  - Public routes (`/`, `/apply-job/:id`, `/applications`) and `ProtectedRoute`-wrapped `/dashboard/*` nested routes.

### 2.2 Global Context (`client/src/context/AppContext.jsx`)
- On mount: calls `fetchJobs()` (`GET /api/jobs`).
- When `companyToken` is present: calls `fetchCompanyData()` (`GET /api/company/company` with `{ headers: { token: companyToken } }`).
- When Clerk `user` is present: calls `fetchUserData()` and `fetchUserApplications()` using `await getToken()` in `Authorization: Bearer <token>`.

### 2.3 Pages & Workflows
1. **Home (`Home.jsx`):** Combines `Navbar`, `Hero` (search refs updating `searchFilter` & `isSearched`), `Joblisting` (client-side category/location/title filtering + 6-per-page pagination), `AppDownload`, and `Footer`.
2. **Apply Job (`ApplyJob.jsx`):** Fetches `/api/jobs/:id`, renders `.rich-text` HTML job description, filters up to 4 unapplied jobs from the same company, checks `userApplications` for `"Already Applied"`, and posts to `/api/users/apply`.
3. **Applications (`Applications.jsx`):** Lets candidates select a PDF (`application/pdf`), upload via `/api/users/update-resume`, view their stored resume link, and inspect their submitted applications table.
4. **Recruiter Dashboard (`Dashboard.jsx`):**
   - Redirects to `/dashboard/manage-jobs` once `companyData` loads.
   - `AddJob.jsx`: Mounts a single `Quill` (`theme: 'snow'`) instance via `useRef`/`useEffect` and submits HTML (`quillRef.current.root.innerHTML`) to `/api/company/post-job`.
   - `ManageJobs.jsx`: Fetches `/api/company/list-jobs` and toggles visibility via `/api/company/change-visiblity`.
   - `ViewApplication.jsx`: Fetches `/api/company/applicants` and triggers `/api/company/change-status` (`'Accepted'` / `'Rejected'`).
