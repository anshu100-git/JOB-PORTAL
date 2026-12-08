# Design System & UI/UX Specification — Job Portal

## 1. Design Philosophy

Job Portal uses a clean, high-contrast SaaS marketplace aesthetic built with **Tailwind CSS v4** (`@tailwindcss/vite`) and the **Outfit** typeface. Public pages emphasize fast scanning, bold hero search prominence, and airy card grids, while the Recruiter Dashboard switches to an operational sidebar + tabular layout.

---

## 2. Typography

- **Font Family:** `Outfit` (loaded in `client/src/index.css` from Google Fonts, weights `100..900`, applied globally via `* { font-family: outfit; }`).
- **Rich Text Content (`.rich-text`):** Styled in `client/src/index.css` for HTML job descriptions created in Quill:
  - Body text: `15px`, `#7A7B7D`, paragraph bottom margin `16px`.
  - Headings: `h1` (`36px`, `800`, `#252525`), `h2` (`22px`, `700`, `#252525`), `h3` (`18px`, `700`, `#333333`), `h4` (`16px`, `600`, `#444444`), `h5` (`14px`, `400`, `#555555`), `h6` (`12px`, `400`, `#666666`).
  - Lists: `ol` (decimal, `margin-left: 30px`), `ul` (disc, `margin-left: 30px`), `li` (`margin-bottom: 8px`).
- **Scrollbars:** Hidden WebKit scrollbars (`::-webkit-scrollbar { display: none }`), smooth scrolling enabled on `html`.

---

## 3. Color Palette & Semantic Tokens

| Role | Tailwind Class / Hex | Usage |
| --- | --- | --- |
| Primary Brand CTA | `bg-blue-600`, hover `bg-blue-700` | Login button, Search button, Apply Now button, Recruiter modal submit |
| Hero Gradient | `from-purple-800` to `bg-purple-950` | Hero banner background container |
| Job Header Surface | `bg-sky-50`, `border-sky-400` | `ApplyJob.jsx` top job summary card |
| Promo Banner Surface | `from-violet-50` | `AppDownload.jsx` mobile app promotion banner |
| Active Sidebar Nav | `bg-blue-100 border-r-4 border-blue-500` | Active `NavLink` in `Dashboard.jsx` |
| Location / Filter Chip | `bg-blue-50 border-blue-200` | `JobCard` location pill & title search chip |
| Level / Filter Chip | `bg-red-50 border-red-200` | `JobCard` level pill & location search chip |
| Positive Status Badge | `bg-green-100 text-green-700` | Accepted application status |
| Negative Status Badge | `bg-red-100 text-red-700` | Rejected application status |
| Pending / Neutral Badge | `bg-blue-100 text-blue-700` | Pending status & Resume link |
| Recruiter Primary CTA | `bg-black text-white` | `AddJob` submit & `ManageJobs` "Add new job" button |

---

## 4. Layout & Breakpoints

- **Container Widths:** `container mx-auto px-3 sm:px-4 2xl:px-20` on public views; `max-w-5xl` / `max-w-4xl` on dashboard tables.
- **Job Listing Grid (`Joblisting.jsx`):**
  - Desktop (`lg+`): 25% filter sidebar (`lg:w-1/4`) + 75% main grid (`lg:w-3/4`).
  - Card Grid: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4` displaying **6 cards per page**.
  - Mobile (`< lg`): Collapsible Filter toggle button hiding category/location checkboxes with `max-lg:hidden`.
- **Dashboard Shell (`Dashboard.jsx`):**
  - Full-height flex layout with top recruiter navbar, fixed-content left sidebar (`Add Job`, `Manage Jobs`, `View Applications` — icon-only on `max-sm`), and nested `<Outlet />` workspace.

---

## 5. Component Inventory (`client/src/components/` & `pages/`)

| Component | Responsibility | Key Visual Elements |
| --- | --- | --- |
| `Navbar.jsx` | Global top navigation | Brand logo, Clerk `UserButton` + "Applied Jobs" link (when signed in) or "Recruiter Login" + "Login" buttons |
| `Hero.jsx` | Job search entry & social proof | Purple gradient banner, title & location inputs, 6 partner logos (Microsoft, Accenture, Walmart, Samsung, Amazon, Adobe) |
| `Joblisting.jsx` | Faceted search & pagination | Current search removable tags, Category checkboxes, Location checkboxes, 3-column card grid, numbered pagination |
| `JobCard.jsx` | Job summary card | Company logo, title, location & level badges, truncated HTML description (`slice(0, 150)`), "Apply now" & "Learn more" buttons |
| `RecuriterLogin.jsx` | Modal recruiter auth | Backdrop blur overlay (`bg-black/30`), pill inputs with icons, 2-step Sign Up logo uploader (`upload_area`) |
| `Loading.jsx` | Suspense/async spinner | Centered `w-20 h-20` rotating border spinner |
| `AppDownload.jsx` | Mobile promo section | Violet gradient card with Google Play & App Store badges and `app_main_img.png` |
| `Footer.jsx` | Site footer | Logo, copyright notice (`@AnshuStack.dev`), Facebook/Twitter/Instagram icons |
| `ApplyJob.jsx` | Full job detail & apply view | Sky-blue header card, 2/3 `.rich-text` description + 1/3 related company jobs sidebar |
| `Applications.jsx` | Candidate resume & tracker | Resume PDF uploader/viewer + responsive applied jobs table |
| `AddJob.jsx` | Job creation form | Title input, Quill Snow rich-text editor, Category/Location/Level selects, numeric salary input |
| `ManageJobs.jsx` | Recruiter job inventory | Jobs table with applicant count and live visibility checkbox |
| `ViewApplication.jsx` | Applicant triage table | Applicant avatar, name, job title, location, resume PDF link, hover `...` Accept/Reject dropdown |

---

## 6. Known Visual & UX Rough Edges

Documented from inspecting the current component styles:
1. **Modal Positioning (`RecuriterLogin.jsx`):** Uses `absolute` instead of `fixed`, so if the user scrolls down before opening Recruiter Login, the overlay only covers the top viewport.
2. **Dropdown Trigger (`ViewApplication.jsx`):** Uses CSS `group-hover:block` for Accept/Reject actions, which can be difficult to trigger on touch devices compared to click-toggled state.
3. **Typography Typos in UI Copy:** `"Carrer"`, `"Searched by Catorgories"`, `"Get you desier job"`, `"Recuriter"`, `"Alreay"`, `"created account"`, `"No Job is Available pr posted"`, and CSS class typos (`borer`, `constainer`, `jusitfy-between`, `tp purple-50`, `mx-automy-20`).
4. **Status Badge Alignment (`Applications.jsx`):** Checks `.toLowerCase() === 'accept'` / `'reject'`, whereas `ViewApplication.jsx` writes `'Accepted'` / `'Rejected'`.
5. **Unstyled / Placeholder Links:** `Forgot Password?` in `RecuriterLogin.jsx` and store badges in `AppDownload.jsx` currently have no interactive handler or target URL.
