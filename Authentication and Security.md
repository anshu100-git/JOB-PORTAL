# Authentication and Security — Job Portal

## 1. Dual Authentication Architecture

Job Portal intentionally separates authentication for **Candidates** and **Recruiters/Companies**:

### 1.1 Job Seekers (Clerk + Svix Webhooks)
- **Client (`client/src/main.jsx`, `Navbar.jsx`, `AppContext.jsx`):**
  - Wrapped in `<ClerkProvider publishableKey={VITE_CLERK_PUBLISHABLE_KEY}>`.
  - Sign-in triggered via `openSignIn()` from `useClerk()`; profile menu via `<UserButton />`.
  - Protected candidate API calls retrieve a short-lived Clerk session token via `await getToken()` and send `Authorization: Bearer <token>`.
- **Server (`server/server.js`, `user.controllers.js`, `webhooks.js`):**
  - `app.use(clerkMiddleware())` attaches Clerk auth context to every incoming request.
  - `getUserData`, `applyForJob`, and `updateUserResume` verify authentication via `const { isAuthenticated, userId } = getAuth(req)`.
  - `getUserJobApplications` reads `const { userId } = req.auth()`.
  - `POST /webhooks` uses `svix` (`Webhook(process.env.CLERK_WEBHOOK_SECRET)`) against the raw JSON buffer (`express.raw`) to verify `svix-id`, `svix-timestamp`, and `svix-signature` before mutating MongoDB `User` records.

### 1.2 Companies / Recruiters (Custom JWT + `bcrypt`)
- **Registration (`POST /api/company/register`):**
  - Hashes password with `bcrypt.genSalt(10)` and `bcrypt.hash(password, salt)`.
  - Issues a signed JWT via `generateToken(company._id)` (`expiresIn: '30d'`, signed with `process.env.JWT_SECRET`).
- **Login (`POST /api/company/login`):**
  - Validates email and compares plaintext password against `company.password` using `bcrypt.compare`.
- **Route Protection (`server/middlewares/authmiddleware.js`):**
  - `protectCompany` reads `req.headers.token`, verifies it with `jwt.verify(token, process.env.JWT_SECRET)`, loads `Company.findById(decoded.id).select('-password')`, and attaches `req.company`.
- **Client Guard (`client/src/components/ProtectedRoute.jsx`):**
  - Checks `companyToken` from `AppContext` (persisted in `localStorage` under `'companyToken'`) and redirects unauthenticated visitors to `/`.

---

## 2. Security Audit & Known Vulnerabilities in Current Code

The following security gaps were identified during codebase inspection and should be addressed before production hardening:

### 2.1 Critical & High Priority
1. **Missing Ownership Check on `POST /api/company/change-status` (IDOR):**
   - *Current code (`company.controller.js`):* `JobApplication.findOneAndUpdate({ _id: id }, { status })` does not filter by `companyId: req.company._id`. Any authenticated company with an application ID could alter another company's application status.
   - *Remediation:* Enforce `{ _id: id, companyId: req.company._id }` and validate `status` against an allowlist (`['Pending', 'Accepted', 'Rejected']`).
2. **Unsanitized HTML Rendering (`dangerouslySetInnerHTML` — XSS Risk):**
   - *Current code (`JobCard.jsx`, `ApplyJob.jsx`):* Renders `job.description` HTML directly via `dangerouslySetInnerHTML`. A malicious recruiter could inject `<script>` or `onerror` XSS payloads via `/api/company/post-job`.
   - *Remediation:* Sanitize HTML with `DOMPurify` on the client and/or `sanitize-html` on the server before saving `Job.description`.
3. **Unrestricted File Uploads (`server/config/multer.js`):**
   - *Current code:* `multer({ dest: 'uploads/' })` has no `limits.fileSize` or `fileFilter` MIME/extension validation, and temporary files in `server/uploads/` are never unlinked after uploading to Cloudinary.
   - *Remediation:* Enforce file size limits (e.g., 5 MB), validate MIME types (`application/pdf` for resumes; `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml` for logos), and delete local temp files in a `finally` block (`fs.unlink`).

### 2.2 Medium Priority
4. **Permissive CORS (`app.use(cors())`):**
   - Allows requests from any origin. Restrict `origin` to known frontend URLs via an `ALLOWED_ORIGINS` environment variable.
5. **Company JWT Stored in `localStorage`:**
   - `localStorage.getItem('companyToken')` is accessible to any JavaScript running on the origin. Mitigate XSS first (see #2) or migrate company sessions to `HttpOnly`, `Secure`, `SameSite` cookies.
6. **Clerk Token Verification Consistency (`user.routes.js`):**
   - Currently relies on controller-level `getAuth(req)` checks; consider adding `requireAuth()` middleware from `@clerk/express` directly on `user.routes.js` for defense-in-depth.
7. **Error Message Disclosure:**
   - Several `catch` blocks return raw `error.message` directly to clients (which can expose Mongoose or Cloudinary internals). Log full errors to Sentry/server logs and return generic messages in production.
8. **Missing Rate Limiting & Security Headers:**
   - Add `helmet` for HTTP security headers and `express-rate-limit` on `/api/company/login`, `/api/company/register`, and `/api/users/apply`.
