# AGENTS.md — AI Coding Agent & Contributor Guide

This file provides repository-specific context, boundaries, and conventions for AI coding agents and human contributors working inside `JOB-PORTAL`.

---

## 1. Repository Boundaries & Sensitive Files

- **Ignore / Do Not Modify Without Explicit Instruction:**
  - `01-props/` (reference/asset folder outside active build)
  - `.env` files (contain live secrets such as MongoDB, Clerk, Cloudinary, JWT, Sentry credentials)
  - `.gitignore`
- **Generated / Runtime Directories:**
  - `client/dist/` — Vite production build output (regenerate via `npm run build` in `client/`).
  - `server/uploads/` — Temporary Multer upload staging directory (do not commit uploaded binaries).

---

## 2. Tech & Codebase Conventions

### 2.1 Backend (`server/`)
- **Module System:** ES Modules (`"type": "module"`). Always include `.js` extensions on relative imports (e.g., `import Job from '../models/job.module.js'`).
- **Model Naming:** Files in `server/models/` follow `<entity>.module.js` / `UserSchema.module.js`.
- **Middleware Ordering (`server/server.js`):**
  1. `import 'dotenv/config'` and `import './config/instrument.js'` MUST remain at the very top of `server.js` so Sentry instruments Express and Mongoose before they are initialized.
  2. `POST /webhooks` uses `express.raw({ type: 'application/json' })` and MUST stay mounted **before** `app.use(express.json())`, or Svix signature verification will break.
  3. `Sentry.setupExpressErrorHandler(app)` MUST stay registered after routes and before `errorMiddleware`.
- **Auth Separation:**
  - **Candidates** use Clerk (`getAuth(req)` from `@clerk/express`) with `Authorization: Bearer <token>`.
  - **Companies** use `protectCompany` (`server/middlewares/authmiddleware.js`) expecting `req.headers.token`. Do not mix these two auth headers.

### 2.2 Frontend (`client/`)
- **Styling:** Tailwind CSS v4 via `@tailwindcss/vite` (`@import "tailwindcss";` in `client/src/index.css`). Keep `.rich-text` rules in `index.css` aligned with Quill output tags (`h1`–`h6`, `p`, `ul`, `ol`, `li`, `strong`).
- **State:** `AppContext` (`client/src/context/AppContext.jsx`) owns `jobs`, `companyToken`, `companyData`, `userData`, and `userApplications`.
- **Route Paths & API Typos to Respect Until Refactored:**
  - Component file `RecuriterLogin.jsx` (intentional spelling in current imports).
  - Backend route `/api/company/change-visiblity` (missing second `i` in `visibility`). Changing either requires updating both client and server simultaneously.

---

## 3. Common Commands

```bash
# Client
cd client && npm run dev       # Start Vite dev server
cd client && npm run lint      # Run ESLint
cd client && npm run build     # Build client/dist

# Server
cd server && npm run server    # Run nodemon server.js
cd server && npm start         # Run node server.js
cd server && npm test          # Run node --test
```

---

## 4. Guardrails for Changes

1. **Preserve Security:** Never log or expose `.env` secrets, `company.password`, or raw Svix secrets in responses or documentation.
2. **Verify Both Sides of API Contracts:** Any change to response shape (`jobsData`, `newJob`, `applications`, status strings `'Accepted'`/`'Rejected'`) must be reflected in `AppContext.jsx`, `ManageJobs.jsx`, `ViewApplication.jsx`, and `Applications.jsx`.
3. **Check Auth & Ownership:** When adding or updating `/api/company/*` endpoints, always attach `protectCompany` and verify `resource.companyId.toString() === req.company._id.toString()`.
4. **Update Docs Alongside Changes:** Keep [API.md](./API.md), [Database.md](./Database.md), and [Testing & QA.md](./Testing%20%26%20QA.md) synchronized when endpoints or schemas change.
