# Job Portal (MERN + Clerk)

A full-stack recruitment and job-discovery web application built with **React 19**, **Vite**, **Tailwind CSS v4**, **Express 5**, **MongoDB (Mongoose)**, **Clerk Authentication**, **Cloudinary**, and **Sentry**.

The platform supports two distinct user personas:
- **Job Seekers (Candidates):** Browse and filter visible jobs by title, location, and category; authenticate via Clerk; upload a PDF resume (hosted on Cloudinary); apply to jobs; and track application statuses (`Pending`, `Accepted`, `Rejected`).
- **Recruiters (Companies):** Register and log in via company-specific JWT authentication; upload company logos; publish rich-text job postings via Quill; toggle job visibility; and review candidate resumes and accept/reject applications.

---

## Repository Structure

```text
JOB-PORTAL/
├── client/                     # React + Vite frontend
│   ├── public/                 # Static icons
│   ├── src/
│   │   ├── assets/             # Logos, UI icons, categories, locations, sample resume
│   │   ├── components/         # Navbar, Hero, Joblisting, JobCard, RecuriterLogin, ProtectedRoute, AppDownload, Footer, Loading
│   │   ├── context/            # AppContext.jsx (global state & API calls)
│   │   ├── pages/              # Home, ApplyJob, Applications, Dashboard, AddJob, ManageJobs, ViewApplication
│   │   ├── App.jsx             # Route definitions
│   │   ├── index.css           # Tailwind CSS v4 + Outfit font + .rich-text styles
│   │   └── main.jsx            # ClerkProvider + BrowserRouter + AppContextProvider
│   ├── eslint.config.js
│   ├── package.json
│   └── vite.config.js
└── server/                     # Node.js + Express 5 API server
    ├── config/                 # db.js, cloudinary.js, instrument.js (Sentry), multer.js
    ├── controllers/            # company.controller.js, job.controller.js, user.controllers.js, webhooks.js
    ├── middlewares/            # authmiddleware.js (protectCompany), errorMiddleware.js
    ├── models/                 # UserSchema.module.js, company.module.js, job.module.js, jobApplication.module.js
    ├── routes/                 # company.routes.js, job.routes.js, user.routes.js
    ├── uploads/                # Temporary local disk storage for Multer
    ├── utils/                  # ApiError.js, generateToken.js
    ├── server.js               # App bootstrap, middlewares, routes, Sentry error handler
    ├── vercel.json             # Vercel serverless deployment config
    └── package.json
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React `19.3.1`, Vite `8.3.5`, React Router DOM `7.18.5`, Tailwind CSS `4.3.3` |
| UI & Rich Text | `quill`, `react-quill`, `react-toastify`, `moment`, `numeral` |
| Candidate Auth | `@clerk/react` (client), `@clerk/express` & `svix` webhooks (server) |
| Recruiter Auth | Custom `bcrypt` password hashing + `jsonwebtoken` (`30d` expiration) |
| Backend | Node.js (ESM), Express `5.3.0`, Mongoose `9.12.2` |
| Media & Resume Storage | `multer` + `cloudinary` |
| Observability | `@sentry/node` (`Sentry.mongooseIntegration()`, Express error handler) |

---

## Quick Start

### Prerequisites
- Node.js (v18+ or v20+ LTS)
- MongoDB Atlas or local MongoDB instance
- Clerk application (Publishable Key + Webhook Secret)
- Cloudinary account (`CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`)
- Sentry DSN (optional for local dev, configured in `server/config/instrument.js`)

### 1. Start the Backend (`server/`)

```bash
cd server
npm install
```

Configure the required environment variables in `server`:
- `PORT` (defaults to `5000`)
- `MONGODB_URL`
- `JWT_SECRET`
- `CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` (used by `@clerk/express`)
- `CLERK_WEBHOOK_SECRET` (used by `svix` in `/webhooks`)
- `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`
- `SENTRY_DSN`

Run the server:
```bash
npm run server   # Development with nodemon
# or
npm start        # Production start
```

### 2. Start the Frontend (`client/`)

```bash
cd client
npm install
```

Configure the required frontend environment variables:
- `VITE_CLERK_PUBLISHABLE_KEY`
- `VITE_BACKEND_URL` (e.g., `http://localhost:5000`)

Run the dev server:
```bash
npm run dev
```

---

## Available Scripts

### `client/package.json`
- `npm run dev` — Starts the Vite development server.
- `npm run build` — Produces the production bundle in `client/dist`.
- `npm run lint` — Runs ESLint across all `.js`/`.jsx` files.
- `npm run preview` — Previews the production build locally.

### `server/package.json`
- `npm run server` — Starts `server.js` using `nodemon`.
- `npm start` — Starts `server.js` using `node`.
- `npm test` — Runs `node --test`.

---

## Documentation Index

| Document | Purpose |
| --- | --- |
| [PRD.md](./PRD.md) | Product requirements, personas, user stories, and functional scope |
| [DESIGN.md](./DESIGN.md) | UI/UX design system, typography, colors, layouts, and component specs |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System topology, request flows, state management, and deployment architecture |
| [Database.md](./Database.md) | MongoDB schemas, relationships, indexing recommendations, and data lifecycle |
| [API.md](./API.md) | Complete REST API & webhook contract reference |
| [AGENTS.md](./AGENTS.md) | Coding conventions, repo guardrails, and instructions for AI coding agents |

| [Feature Development.md](./Feature%20Development.md) | Guidelines for extending features and resolving known UI/API gaps |
| [Authentication and Security.md](./Authentication%20and%20Security.md) | Dual-auth mechanics, webhook verification, and security hardening checklist |

| [Integration.md](./Integration.md) | Third-party integrations: Clerk, Svix, Cloudinary, MongoDB, Sentry, Vercel |
| [Testing & QA.md](./Testing%20%26%20QA.md) | Test strategy, manual QA matrix, and automated test roadmap |
| [Debugging.md](./Debugging.md) | Troubleshooting playbooks and known issues discovered in the codebase |
