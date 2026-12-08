# Debugging & Troubleshooting Playbook — Job Portal

This guide covers common runtime issues, diagnostic endpoints, and known bugs observed in the **Job Portal** codebase.

---

## 1. Built-In Server Diagnostic Endpoints (`server/server.js`)

| Endpoint | Purpose | Expected Behavior |
| --- | --- | --- |
| `GET /` | Basic server check | Returns `'API Working'` |
| `GET /test` | JSON health check | `200 { success: true, message: 'Server is working' }` |
| `GET /test-api-error` | Verify `ApiError` -> `errorMiddleware` pipeline | `404 { success: false, message: 'Job not found', errors: [] }` |
| `GET /test-sentry` | Verify Sentry exception reporting | Throws `ApiError(500)` -> captured by Sentry -> `500` JSON |

---

## 2. Common Issues & Root Causes

### 2.1 Server Fails on Startup
- **`MONGODB_URL is missing` or `MongoDB Connection Failed`:**
  - `server/config/db.js` exits (`process.exit(1)`) if `MONGODB_URL` is missing or unreachable.
  - Note that `db.js` calls `dns.setServers(['8.8.8.8', '1.1.1.1'])` for Atlas SRV resolution; corporate VPNs or firewalls blocking outbound DNS over port 53 to `8.8.8.8`/`1.1.1.1` can cause timeouts.
- **Cloudinary Ping Error at Boot:**
  - `connectCloudinary()` calls `await cloudinary.api.ping()` during startup. Invalid `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, or `CLOUDINARY_SECRET_KEY` will crash server boot before `app.listen()`.

### 2.2 Clerk Auth & Webhook Sync Failures
- **`User not found` (`404`) on `GET /api/users/user` right after Clerk sign-up:**
  - **Cause:** The Clerk user exists in Clerk, but `POST /webhooks` (`user.created`) did not reach your backend (e.g., running on `localhost` without a tunnel like ngrok/cloudflared, or invalid `CLERK_WEBHOOK_SECRET`).
  - **Fix:** Expose local port `5000` via a tunnel, configure the Clerk Webhook endpoint to `<tunnel-url>/webhooks`, and ensure `POST /webhooks` stays mounted **before** `app.use(express.json())` so `express.raw` preserves the Svix signature payload.
- **User Name/Avatar Changes Not Reflected in MongoDB:**
  - **Cause:** `webhooks.js` `case 'user.updated'` currently only logs `'USER UPDATED EVENT'` without calling `User.findByIdAndUpdate`.

### 2.3 Client-Side Toast / UI Bugs Observed in Codebase
1. **Error Toast Shows Wrong Message on `GET /api/jobs` Failure (`AppContext.jsx`):**
   - `fetchJobs` catch block reads `error.response?.data?.message || data.message`, where `data` is an unused import from `react-router-dom` (instead of `error.message`).
2. **`"No job applications found for this user"` Error Toast on Login (`user.controllers.js` + `AppContext.jsx`):**
   - New candidates with zero applications receive HTTP `404` from `GET /api/users/applications`, triggering `toast.error(...)` in `AppContext.jsx`.
3. **Accepted/Rejected Status Badge Renders Blue Instead of Green/Red (`Applications.jsx`):**
   - `ViewApplication.jsx` submits `'Accepted'` / `'Rejected'`, while `Applications.jsx` checks `=== 'accept'` / `=== 'reject'`.
4. **`AddJob.jsx` Silent Error & Missing Success Message:**
   - `AddJob.jsx` catch block evaluates `toast.response?.data?.message || error.message` instead of calling `toast.error(...)`.
   - `postJob` returns `{ success: true, newJob }` without a `message` property, so `toast.success(data.message)` displays an empty toast.
   - Salary `<input>` lacks `value={salary}`, so resetting `setSalary(0)` does not clear the visible input box.
5. **Missing `"Already Applied"` State After Switching Jobs/Users (`ApplyJob.jsx`):**
   - `checkAlreadyApplied` only runs inside `if (userApplications.length > 0 && JobData)`.
6. **Recruiter Modal Offset When Page Is Scrolled (`RecuriterLogin.jsx`):**
   - Overlay uses `absolute` instead of `fixed`, placing the modal at the top of the document rather than the current viewport.
7. **Stale Local Uploads (`server/uploads/`):**
   - Multer saves uploaded logos/resumes into `server/uploads/` and never deletes them after Cloudinary upload; periodically clean this directory or unlink files after upload.

---

## 3. Debugging Checklist by Layer

- **Frontend Network Issues:** Open Browser DevTools -> Network tab; confirm `Authorization: Bearer <token>` on `/api/users/*`, `token` header on `/api/company/*`, and verify `VITE_BACKEND_URL` has no trailing slash (since `AppContext` concatenates `backendUrl + '/api/...'`).
- **Missing Clerk Key Error:** `"Missing Clerk Publishable Key"` in `client/src/main.jsx` indicates `VITE_CLERK_PUBLISHABLE_KEY` is undefined when Vite starts/builds.
- **Backend Exceptions:** Check terminal stdout (`nodemon server.js`) and your Sentry dashboard for Mongoose or Express stack traces.
