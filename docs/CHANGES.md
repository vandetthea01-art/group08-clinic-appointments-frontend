# What changed in this version

## New features (so the frontend matches the proposal)
- **Admin → Manage Doctors:** Add, Edit and Remove doctors (optional doctor login). A doctor with upcoming appointments cannot be removed.
- **Admin → Manage Patients:** real Add Patient and Edit Patient forms. Patients with an account but no booking now appear in the directory.
- **Admin → Users & Roles (new page):** create accounts, change roles, reset passwords, delete accounts. Protects your own account and the last admin.
- Khmer translations for all the new screens.

## Frontend ↔ backend connection
- `js/config.js` (new): one switch, `enabled: true/false`.
- `js/api.js`: a real `request()` helper using `fetch()` (bearer token, JSON errors, friendly "cannot reach the server" message). Every route is listed in `docs/API.md`.
- Tested against a stub server: login, bearer token, `409` slot-taken message and server-down message all work.

## Cleanup
- `css/app.css` (552 KB) split into 7 files by section, same order, pixel-identical on the patient pages.
- Removed unused files (`image/doctor-*.svg`, empty `image/doctors/`, the image script that needed missing source images).
- README rewritten; `.env.example` files match; `.gitignore` added; invisible character removed from `docs/proposal.md`.
- Backend repo: `cors` added, draft `schema.sql` (with the unique index for double-booking), `SCHEMA.md` updated.

## Still for the team
- Build the Express routes + PostgreSQL (`docs/API.md`, the backend repo `schema.sql`), `seed.sql`, Postman collection, deployment.
- Check that the survey figures in the proposal are your own real results.
- `js/admin.js` (130 KB) and `js/i18n.js` (100 KB) are still large single files.

## Backend-mode check (latest)
- All 20 pages (patient, doctor, admin) were run in backend mode against a stub API that returns the real data shapes: no JavaScript errors, no route outside `docs/API.md` was called.
- Fixed in backend mode: the admin Profile page now uses `GET/PUT /api/me`, and the demo-only tools (Seed/Clear demo data) are hidden.
- Added `GET /api/me` to `docs/API.md`.
