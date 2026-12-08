# Product Requirements Document (PRD) — Job Portal

## 1. Product Overview

**Job Portal** is a two-sided recruitment marketplace connecting **Job Seekers** with **Companies/Recruiters**. Candidates can discover, search, filter, and apply to open positions using a synced Clerk identity and uploaded PDF resume. Recruiters manage their company profile, publish rich-text job postings, control listing visibility, and review or update candidate application statuses through a dedicated dashboard.

---

## 2. Goals & Objectives

1. **Frictionless Candidate Discovery:** Allow unauthenticated visitors to browse, search (by title and location), and filter (by category and location) all visible job postings.
2. **Unified Candidate Identity & Resume Persistence:** Authenticate candidates with Clerk, synchronize accounts into MongoDB via Svix-verified webhooks, and store PDF resumes on Cloudinary so candidates can apply with one click.
3. **Self-Serve Recruiter Portal:** Provide companies with dedicated email/password registration, logo upload, JWT-authenticated dashboard routes, rich-text job authoring, visibility toggling, and applicant status management.
4. **Operational Visibility:** Capture backend runtime and database errors using Sentry (`@sentry/node`) and standardize API error responses.

---

## 3. Target Personas

### Persona A: Job Seeker (Candidate)
- **Needs:** Find relevant roles quickly, view complete job descriptions and compensation (CTC), upload/replace a PDF resume once, apply to multiple roles without duplicate submissions, and track application status (`Pending`, `Accepted`, `Rejected`).
- **Auth Model:** Clerk (`@clerk/react` modal sign-in on frontend; `@clerk/express` + `/webhooks` sync on backend).

### Persona B: Recruiter / Hiring Manager (Company)
- **Needs:** Register a company account with a logo, sign in securely, post formatted job descriptions (Quill editor), toggle whether a job is visible to candidates, see applicant counts per job, download candidate resumes, and accept/reject applications.
- **Auth Model:** Company-specific registration/login with `bcrypt` + `jsonwebtoken` (`30d` token stored in `localStorage` as `companyToken`).

---

## 4. Functional Requirements

### 4.1 Public Job Discovery (`/` and `/apply-job/:id`)
- **FR-1:** Display hero banner with title search input and location search input (`Hero.jsx`).
- **FR-2:** Display active search filter chips with one-click removal (`Joblisting.jsx`).
- **FR-3:** Support multi-select filtering by `JobCategories` (`Programming`, `Data Science`, `Designing`, `Networking`, `Management`, `Marketing`, `Cybersecurity`) and `JobLocations` (`Bangalore`, `Washington`, `Hyderabad`, `Mumbai`, `California`, `Chennai`, `New York`).
- **FR-4:** Paginate job cards at **6 jobs per page** in reverse chronological order (`jobs.slice().reverse()`).
- **FR-5:** Render job detail page (`/apply-job/:id`) showing company logo, title, company name, location, experience level, formatted salary (`CTC`), relative post date (`moment.fromNow()`), HTML description, and up to 4 unapplied "More jobs from \<Company\>" cards.

### 4.2 Candidate Account, Resume & Applications (`/applications`)
- **FR-6:** Sync Clerk `user.created` and `user.deleted` events to the MongoDB `User` collection via `POST /webhooks`.
- **FR-7:** Allow authenticated candidates to upload or replace a PDF resume (`accept="application/pdf"`), persisted on Cloudinary under `resumes/<userId>/<timestamp>.pdf`.
- **FR-8:** Prevent job application if user is not logged in or has no uploaded resume; redirect to `/applications` when resume is missing.
- **FR-9:** Prevent duplicate applications to the same job (`HTTP 409 Already Applied`) and display `"Already Applied"` state on the job detail page.
- **FR-10:** Display a table of applied jobs showing company logo/name, job title, location, application date, and color-coded status badge.

### 4.3 Recruiter Authentication & Dashboard (`/dashboard/*`)
- **FR-11:** Provide a two-step Recruiter Sign-Up modal (credentials first, then company logo upload) and Recruiter Login modal (`RecuriterLogin.jsx`).
- **FR-12:** Guard `/dashboard` routes via `ProtectedRoute.jsx` checking `companyToken`.
- **FR-13:** **Add Job (`/dashboard/add-job`):** Form with job title, Quill rich-text description, category, location, level (`Beginner level`, `Intermediate level`, `Senior level`), and numeric salary.
- **FR-14:** **Manage Jobs (`/dashboard/manage-jobs`):** Table displaying `#`, job title, formatted date, location, total applicant count, and live `visible` toggle checkbox.
- **FR-15:** **View Applications (`/dashboard/view-application`):** Table displaying `#`, candidate avatar and name, job title, location, resume download link, and action menu (`Accept` / `Reject`) for `Pending` applications.

---

## 5. Non-Functional Requirements

| Category | Requirement | Current State in Codebase |
| --- | --- | --- |
| **Security** | Password hashing & token verification | `bcrypt` (`genSalt(10)`) + JWT (`30d`) for companies; Clerk + Svix for users. |
| **Performance** | Paginated listings & CDN media | 6 cards/page client pagination; logos/resumes served via Cloudinary CDN. |
| **Observability** | Error tracking | Sentry initialized in `server/config/instrument.js` with `mongooseIntegration` (`tracesSampleRate: 0.1`). |
| **Responsiveness** | Mobile + Desktop support | Tailwind responsive breakpoints (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`, `max-sm:`, `max-lg:`). |

---

## 6. Out of Scope / Backlog Gaps (Observed in Current Build)

The following items are not yet implemented or require follow-up (detailed in [Feature Development.md](./Feature%20Development.md) and [Authentication and Security.md](./Authentication%20and%20Security.md)):
- Recruiter **"Forgot Password?"** flow (UI text exists in `RecuriterLogin.jsx`, no backend endpoint).
- **`user.updated`** Clerk webhook persistence (currently logs event only).
- **Mobile App Download** store links (`AppDownload.jsx` links currently point to `#`).
- **Status badge casing alignment** between `ViewApplication.jsx` (`Accepted`/`Rejected`) and `Applications.jsx` (`accept`/`reject` check).
- **Ownership verification** on `POST /api/company/change-status`.
- **HTML sanitization** on Quill job descriptions before `dangerouslySetInnerHTML`.
