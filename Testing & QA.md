# Testing & QA Strategy — Job Portal

## 1. Current Test & Lint Tooling

| Workspace | Script | Tooling | Current Coverage |
| --- | --- | --- | --- |
| `client/` | `npm run lint` | ESLint 10 (`@eslint/js`, `react-hooks`, `react-refresh`) | Static linting across `**/*.{js,jsx}` (ignores `dist`) |
| `client/` | `npm run build` | Vite 8 + `@tailwindcss/vite` | Production bundle verification |
| `server/` | `npm test` | `node --test` | Script configured in `server/package.json`; no `*.test.js` files exist yet |

---

## 2. Manual End-to-End QA Checklist

### 2.1 Public Job Discovery
- [ ] `GET /api/jobs` populates `Home` -> `Joblisting` with only `visible: true` jobs.
- [ ] Hero search by job title and/or location displays removable filter chips under **Current Search**.
- [ ] Category checkboxes (`JobCategories`) and Location checkboxes (`JobLocations`) filter results accurately and reset pagination to page 1.
- [ ] Pagination renders 6 jobs per page and disables Previous/Next at boundaries.
- [ ] Clicking **Apply now** or **Learn more** navigates to `/apply-job/:id` and renders rich-text HTML description and up to 4 unapplied company jobs.

### 2.2 Candidate Authentication, Resume & Applications
- [ ] Clerk `openSignIn()` signs in a candidate and `<UserButton />` + `"Applied Jobs"` appear in `Navbar`.
- [ ] Clerk `user.created` webhook persists a new `User` document in MongoDB (verified via Svix).
- [ ] Visiting `/applications` without a resume opens the upload prompt; selecting a non-PDF shows `"Please upload a PDF file"`; uploading a valid PDF persists a Cloudinary `raw` URL.
- [ ] Clicking **Apply Now** without a resume redirects to `/applications` with `"Upload resume to apply"`.
- [ ] Clicking **Apply Now** with a resume creates a `JobApplication` (`201`) and updates the button to `"Already Applied"`.
- [ ] Re-applying to the same job returns `409 Already Applied`.

### 2.3 Recruiter Authentication & Dashboard
- [ ] Clicking **Recruiter Login** opens `RecuriterLogin` modal; switching to **Sign Up** validates text fields first (`next`), then requests company logo (`created account`).
- [ ] Unauthenticated navigation to `/dashboard` redirects to `/` via `ProtectedRoute`.
- [ ] Signing in stores `companyToken` in `localStorage` and redirects to `/dashboard/manage-jobs`.
- [ ] `/dashboard/add-job` creates a job with Quill rich text, category, location, level, and salary.
- [ ] `/dashboard/manage-jobs` toggles job `visible` state via `/api/company/change-visiblity` and updates public visibility on `/`.
- [ ] `/dashboard/view-application` lists applicants with downloadable resume links and updates `Pending` applications to `Accepted` or `Rejected`.
- [ ] Clicking company avatar -> **Logout** clears `companyToken` and redirects to `/`.

---

## 3. Recommended Automated Test Suite Roadmap

Because `server/package.json` already defines `"test": "node --test"`, tests can be added incrementally without extra frameworks (or paired with `supertest` for HTTP assertions and `vitest` + `@testing-library/react` on `client/`).

### 3.1 Priority Server Unit & Integration Tests
1. **Auth Middleware (`protectCompany`):** Rejects missing token (`401`), invalid/expired JWT (`401`), deleted company (`401`), and attaches `req.company` (without `password`) for valid tokens.
2. **Error Handling (`ApiError` & `errorMiddleware`):** Verifies status codes and JSON shape `{ success: false, message, errors }`.
3. **Duplicate Application Prevention (`applyForJob`):** Returns `409` if `(jobId, userId)` already exists.
4. **Webhook Signature Verification (`clerkWebhooks`):** Rejects tampered Svix headers (`500`) and creates/deletes `User` on valid `user.created` / `user.deleted` payloads.
5. **Authorization Ownership:** Verifies `changeVisibilty` returns `403` when another company attempts to toggle a job (and add equivalent test for `ChangeJobApplicationsStatus` once ownership check is added).

### 3.2 Priority Client Component Tests
1. **`ProtectedRoute`:** Redirects to `/` when `companyToken` is `null`; renders `<Outlet />` when set.
2. **`Joblisting`:** Filters by title, location, category, and paginates 6 items per page.
3. **`Applications`:** Blocks non-PDF uploads and renders status badges for `Pending`, `Accepted`, and `Rejected`.
