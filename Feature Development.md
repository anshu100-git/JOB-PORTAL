# Feature Development Guide — Job Portal

This guide outlines how to build new features cleanly in **Job Portal**, plus high-priority enhancements and bug fixes identified in the existing codebase.

---

## 1. Standard Feature Workflow

When implementing a new feature across the stack:
1. **Database Layer (`server/models/`):** Update or create a Mongoose schema (`*.module.js`) with explicit `required` constraints and indexes.
2. **Controller & Validation (`server/controllers/`):** Add handler logic, verify authentication (`getAuth(req)` or `req.company._id`) and resource ownership, and use `ApiError` or consistent HTTP status codes (`400`, `401`, `403`, `404`, `409`).
3. **Route Wiring (`server/routes/`):** Register the endpoint in `company.routes.js`, `job.routes.js`, or `user.routes.js`, attaching `protectCompany` or `upload.single(...)` where needed.
4. **Client State & UI (`client/src/`):** Add API calls to `AppContext.jsx` (if shared) or page components, handle loading/empty/error states with `react-toastify`, and verify responsive classes (`sm:`, `lg:`, `max-sm:`).
5. **Documentation & QA:** Update [API.md](./API.md), [Database.md](./Database.md), and [Testing & QA.md](./Testing%20%26%20QA.md).

---

## 2. Priority Bug Fixes & Stabilization Backlog

The following issues exist in the current implementation and should be prioritized before adding major features:

| Priority | File | Current Issue | Recommended Fix |
| --- | --- | --- | --- |
| **High** | `server/controllers/company.controller.js` | `ChangeJobApplicationsStatus` updates any application `_id` without verifying `application.companyId` belongs to `req.company._id` | Query `{ _id: id, companyId: req.company._id }` in `findOneAndUpdate` |
| **High** | `client/src/pages/Applications.jsx` & `ViewApplication.jsx` | `ViewApplication` sets status `'Accepted'` / `'Rejected'`, but `Applications.jsx` checks `.toLowerCase() === 'accept'` / `'reject'`, causing green/red badge colors to fail | Normalize check to `['accepted', 'accept'].includes(...)` and `['rejected', 'reject'].includes(...)` |
| **High** | `server/controllers/webhooks.js` | `user.updated` event logs `'USER UPDATED EVENT'` without updating MongoDB | Call `User.findByIdAndUpdate(data.id, { name, email, image })` |
| **Medium** | `client/src/pages/AddJob.jsx` & `company.controller.js` | `postJob` omits `message` in JSON response; `AddJob.jsx` catch calls `toast.response?.data?.message` (broken) and salary `<input>` is uncontrolled | Return `message: 'Job added successfully'` in `postJob`, fix catch to `toast.error(...)`, and bind `value={salary}` |
| **Medium** | `client/src/context/AppContext.jsx` | `fetchJobs` catch block reads `data.message` (imported from `react-router-dom`) instead of `error.message` | Replace with `error.response?.data?.message || error.message` and remove unused `data` import |
| **Medium** | `server/controllers/user.controllers.js` | `getUserJobApplications` returns `404` when `applications.length === 0`, causing an error toast for new users on login | Return `200` with `{ success: true, applications: [] }` |
| **Medium** | `client/src/pages/ApplyJob.jsx` | `checkAlreadyApplied` only runs when `userApplications.length > 0`, leaving stale `true` state when switching users or jobs | Always compute `setIsAlreadyApplied(...)` whenever `JobData` or `userApplications` updates |
| **Medium** | `client/vercel.json` | Contains `@vercel/node` `server.js` config instead of Vite static/SPA rewrite | Configure Vite build output `dist` and SPA fallback rewrite to `/index.html` |
| **Low** | `server/models/company.module.js` | Uses `require: true` instead of `required: true` | Change `require` to `required` on all schema fields |

---

## 3. Recommended Feature Roadmap

### 3.1 Recruiter Password Reset ("Forgot Password?")
- **UI Hook:** `RecuriterLogin.jsx` already renders a `"Forgot Password?"` link in Login mode.
- **Implementation:** Add `resetToken` / `resetTokenExpiry` to `Company`, create `POST /api/company/forgot-password` and `POST /api/company/reset-password`, and integrate an email provider (e.g., Resend or Nodemailer).

### 3.2 Job Editing, Deletion & Search Pagination on Server
- Add `PUT /api/company/job/:id` and `DELETE /api/company/job/:id` (with `protectCompany` + ownership check).
- Move `GET /api/jobs` filtering (`title`, `location`, `category`, `page`, `limit`) to MongoDB queries as job volume scales beyond client-side filtering.

### 3.3 Candidate Profile & Saved Jobs
- Allow candidates to bookmark jobs (`savedJobs: [ObjectId]` on `User`), preview uploaded PDF resumes inline, and receive status-change notifications.

### 3.4 Rich Application Workflow
- Support additional statuses (`Pending`, `Shortlisted`, `Interview`, `Accepted`, `Rejected`) with enum validation on `jobApplicationSchema.status`.
- Add optional cover letter or screening questions on `ApplyJob.jsx`.
