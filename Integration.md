# Third-Party Integrations — Job Portal

This document details every external service integrated into **Job Portal**, where it is configured in the codebase, and its operational requirements.

---

## 1. Integration Summary

| Service | SDK / Package | Purpose | Configuration File(s) |
| --- | --- | --- | --- |
| **MongoDB** | `mongoose` (`^9.12.2`) | Primary NoSQL database | `server/config/db.js`, `server/models/*.js` |
| **Clerk** | `@clerk/react` (`^6.18.4`), `@clerk/express` (`^2.1.100`) | Candidate auth, session JWTs, UI widgets | `client/src/main.jsx`, `server/server.js`, `server/controllers/user.controllers.js` |
| **Svix** | `svix` (`^2.11.0`) | Clerk webhook signature verification | `server/controllers/webhooks.js`, `server/server.js` |
| **Cloudinary** | `cloudinary` (`^2.11.0`) | Storage & CDN for company logos and PDF resumes | `server/config/cloudinary.js`, `company.controller.js`, `user.controllers.js` |
| **Sentry** | `@sentry/node` (`^11.16.0`) | Error tracking & Mongoose performance tracing | `server/config/instrument.js`, `server/server.js` |
| **Quill** | `quill` (`^2.0.3`), `react-quill` (`^2.0.0`) | Rich-text job description editor | `client/src/pages/AddJob.jsx`, `client/src/App.jsx` |
| **Vercel** | `@vercel/node` | Serverless deployment target | `server/vercel.json`, `client/vercel.json` |

---

## 2. Clerk + Svix Integration

### Frontend (`client/`)
- `client/src/main.jsx` initializes `<ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>`.
- `Navbar.jsx` uses `useClerk().openSignIn()`, `useUser()`, and `<UserButton />`.
- `AppContext.jsx`, `ApplyJob.jsx`, and `Applications.jsx` call `useAuth().getToken()` to attach `Authorization: Bearer <token>` on `/api/users/*` requests.

### Backend (`server/`)
- `app.use(clerkMiddleware())` parses Clerk auth headers globally.
- **Webhook Sync (`POST /webhooks`):**
  - Requires raw body (`express.raw({ type: 'application/json' })`) mounted **before** `express.json()`.
  - Verifies headers `svix-id`, `svix-timestamp`, and `svix-signature` using `CLERK_WEBHOOK_SECRET`.
  - Handles `user.created` (inserts `User` with Clerk `data.id` as `_id`) and `user.deleted` (deletes `User`).
  - *Note:* `user.updated` currently logs only and does not update the MongoDB document.

---

## 3. Cloudinary Integration

- Initialized at server startup in `server/config/cloudinary.js` using `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_SECRET_KEY`, then verified immediately via `await cloudinary.api.ping()`.
- **Company Logos (`registerCompany`):** Uploaded via `cloudinary.uploader.upload(imageFile.path)`; `imageUpload.secure_url` is saved to `Company.image`.
- **Candidate Resumes (`updateUserResume`):** Uploaded with `{ resource_type: 'raw', public_id: 'resumes/' + userId + '/' + Date.now() + fileExtension }`; `resumeUpload.secure_url` is saved to `User.resume`.

---

## 4. MongoDB Integration

- `server/config/db.js` connects to `process.env.MONGODB_URL`.
- Uses `dns.setServers(['8.8.8.8', '1.1.1.1'])` to bypass local ISP/router DNS issues that commonly break `mongodb+srv://` SRV record resolution.
- Calls `process.exit(1)` if connection fails during boot.

---

## 5. Sentry Integration

- `server/config/instrument.js` runs before Express/Mongoose imports:
  - `dsn: process.env.SENTRY_DSN`
  - `integrations: [Sentry.mongooseIntegration()]`
  - `tracesSampleRate: 0.1`
- `Sentry.setupExpressErrorHandler(app)` in `server/server.js` captures unhandled route errors before `errorMiddleware` sends the HTTP JSON response.
- Verify connectivity using `GET /test-sentry` (which throws `new ApiError(500, 'Testing Sentry integration')`).

---

## 6. Deployment & Environment Variables Checklist

### Server Environment Variables
- `PORT` (optional, default `5000`)
- `MONGODB_URL`
- `JWT_SECRET`
- `CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY`
- `CLERK_WEBHOOK_SECRET`
- `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`
- `SENTRY_DSN`

### Client Environment Variables
- `VITE_CLERK_PUBLISHABLE_KEY`
- `VITE_BACKEND_URL`
