# API & Webhook Reference — Job Portal

Base URL (Local Development): `http://localhost:5000`

---

## 1. Authentication Headers

| Consumer | Mechanism | Header Format |
| --- | --- | --- |
| **Job Seeker (`/api/users/*`)** | Clerk Session JWT (`@clerk/express`) | `Authorization: Bearer <clerk_jwt>` |
| **Recruiter (`/api/company/*`)** | Custom JWT (`protectCompany`) | `token: <company_jwt>` |
| **Clerk Webhook (`/webhooks`)** | Svix Signature Verification | `svix-id`, `svix-timestamp`, `svix-signature` |
| **Public (`/api/jobs/*`)** | None | — |

---

## 2. Health & Diagnostic Endpoints (`server/server.js`)

| Method | Path | Description | Response |
| --- | --- | --- | --- |
| `GET` | `/` | Root health check | `'API Working'` (text) |
| `GET` | `/test` | JSON health check | `200` `{ success: true, message: 'Server is working' }` |
| `GET` | `/test-api-error` | Tests `ApiError` -> `errorMiddleware` | `404` `{ success: false, message: 'Job not found', errors: [] }` |
| `GET` | `/test-sentry` | Throws `ApiError(500)` to verify Sentry capture | `500` `{ success: false, message: 'Testing Sentry integration', errors: [] }` |

---

## 3. Webhook Endpoint (`server/controllers/webhooks.js`)

### `POST /webhooks`
Receives raw JSON (`express.raw({ type: 'application/json' })`) from Clerk via Svix.

- **Verified Events:**
  - `user.created`: Inserts a `User` document (`_id`, `email`, `name`, `image`, `resume: ''`).
  - `user.updated`: Logs `'USER UPDATED EVENT'` (no DB mutation yet).
  - `user.deleted`: Deletes `User` via `User.findByIdAndDelete(data.id)`.
- **Responses:**
  - `200` `{ success: true, message: 'Webhook processed successfully' }`
  - `500` `{ success: false, message: <error> }`

---

## 4. Public Job Endpoints (`server/routes/job.routes.js`)

### `GET /api/jobs`
Returns all jobs where `visible: true`, populated with company metadata (`-password`).
- **Response `200`:** `{ success: true, jobs: Job[] }`

### `GET /api/jobs/:id`
Returns a single job by MongoDB `_id`, populated with company metadata (`-password`).
- **Response `200`:** `{ success: true, job: Job }`
- **Response `404`:** `{ success: false, message: 'Job not found' }`

---

## 5. Candidate / User Endpoints (`server/routes/user.routes.js`)

All endpoints require a valid Clerk session evaluated via `getAuth(req)` (or `req.auth()` in `getUserJobApplications`).

### `GET /api/users/user`
Returns the authenticated user's MongoDB profile.
- **Response `200`:** `{ success: true, user: User }`
- **Response `401`:** `{ success: false, message: 'User not authenticated' }`
- **Response `404`:** `{ success: false, message: 'User not found' }`

### `POST /api/users/apply`
Submits a job application for the signed-in user.
- **Body (`application/json`):** `{ "jobId": "<ObjectId>" }`
- **Responses:**
  - `201` `{ success: true, message: 'Applied Successfully' }`
  - `401` `{ success: false, message: 'User not authenticated' }`
  - `404` `{ success: false, message: 'Job Not Found' }`
  - `409` `{ success: false, message: 'Already Applied' }`

### `GET /api/users/applications`
Returns all `JobApplication` records for the signed-in user, populated with `companyId` (`name email image`) and `jobId` (`title description location category level salary`).
- **Responses:**
  - `200` `{ success: true, applications: JobApplication[] }`
  - `401` `{ success: false, message: 'User not authenticated' }`
  - `404` `{ success: false, message: 'No job applications found for this user' }`

### `POST /api/users/update-resume`
Uploads a resume file via `multer` (`upload.single('resume')`), stores it on Cloudinary (`resource_type: 'raw'`, `public_id: resumes/<userId>/<timestamp><ext>`), and updates `User.resume`.
- **Body (`multipart/form-data`):** `resume` (file)
- **Responses:**
  - `200` `{ success: true, message: 'Resume Updated', resume: "<cloudinary_url>" }`
  - `400` `{ success: false, message: 'Please upload a resume' }`
  - `401` / `404` / `500` `{ success: false, message: "..." }`

---

## 6. Company / Recruiter Endpoints (`server/routes/company.routes.js`)

### `POST /api/company/register` *(Public)*
Registers a new company and uploads its logo to Cloudinary.
- **Body (`multipart/form-data`):** `name`, `email`, `password`, `image` (file)
- **Response `200`:**
  - Success: `{ success: true, company: { _id, name, email, image }, token }`
  - Validation/duplicate: `{ success: false, message: 'Missing Details' | 'Company Already Registered' }`

### `POST /api/company/login` *(Public)*
Authenticates an existing company via `bcrypt.compare`.
- **Body (`application/json`):** `{ "email": "...", "password": "..." }`
- **Responses:**
  - `200` `{ success: true, company: { _id, name, email, image }, token }`
  - `401` `{ success: false, message: 'Invalid email or password' }`

### `GET /api/company/company` *(Protected: `token`)*
Returns the authenticated company object (`req.company`, excluding `password`).
- **Response `200`:** `{ success: true, company: Company }`

### `POST /api/company/post-job` *(Protected: `token`)*
Creates a new job posting owned by `req.company._id`.
- **Body (`application/json`):** `{ title, description, location, salary, level, category }`
- **Response `200`:** `{ success: true, newJob: Job }`

### `GET /api/company/list-jobs` *(Protected: `token`)*
Lists all jobs created by the authenticated company, each augmented with an `applicants` integer count.
- **Response `200`:** `{ success: true, jobsData: Array<Job & { applicants: number }> }`

### `GET /api/company/applicants` *(Protected: `token`)*
Returns all `JobApplication` records where `companyId === req.company._id`, populated with `userId` (`name image resume`) and `jobId` (`title location category level salary`).
- **Response `200`:** `{ success: true, applications: JobApplication[] }`

### `POST /api/company/change-status` *(Protected: `token`)*
Updates a `JobApplication` status (e.g., `'Accepted'` or `'Rejected'`).
- **Body (`application/json`):** `{ "id": "<applicationId>", "status": "Accepted" | "Rejected" }`
- **Responses:**
  - `200` `{ success: true, message: 'Status changed successfully', application }`
  - `404` `{ success: false, message: 'Job application not found' }`

### `POST /api/company/change-visiblity` *(Protected: `token`)*
Toggles `job.visible` (`true` <-> `false`) after verifying `companyId === job.companyId`. *(Note spelling `change-visiblity` in route path.)*
- **Body (`application/json`):** `{ "id": "<jobId>" }`
- **Responses:**
  - `200` `{ success: true, job }`
  - `403` `{ success: false, message: 'Unauthorized access' }`
  - `404` `{ success: false, message: 'Job not found' }`
