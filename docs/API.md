# ClinicEase REST API contract

The frontend (`frontend/js/api.js`) already calls these routes with `fetch()` when `enabled: true` is set in
`frontend/js/config.js`. Build the Node.js + Express back-end to match this file and the pages work without changes.

- Base URL: `http://localhost:3000` (set in `config.js`)
- Format: JSON in, JSON out. Send `Content-Type: application/json`.
- Auth: `POST /api/auth/login` returns `{ token, user }`. The frontend sends `Authorization: Bearer <token>` on every later call.
- Errors: any non-2xx status returns `{ "message": "Text shown to the user" }`. The frontend shows `message` in a toast.
- Dates are `YYYY-MM-DD`, times are `HH:MM` (24 hour), status is `Upcoming | Completed | Cancelled`.
- Roles: `patient`, `doctor`, `admin`. Check the role on the server for every route marked below.

## Objects

```json
// user (never include the password)
{ "name": "Patient Demo", "email": "patient@clinicease.com", "phone": "+855 12 345 678", "gender": "Female", "dob": "2000-01-15", "role": "patient", "doctorId": "d1" }

// doctor
{ "id": "d1", "name": "Dr. Sarah Johnson", "specialty": "General Physician", "service": "General Checkup", "bio": "…", "photo": "image/doctors-opt/dr-sarah-johnson.webp",
  "years": 12, "experienceYears": 12, "experienceSummary": "…", "skills": [], "education": [], "certifications": [], "highlights": [],
  "room": "Toul Kork · Room 201", "languages": "Khmer, English", "qualification": "MD", "fee": 25, "consultationFee": 25, "rating": "4.9", "reviewCount": 128 }

// schedule
{ "days": ["Mon","Tue"], "start": "08:30", "end": "16:30", "duration": 30, "breakStart": "12:00", "breakEnd": "13:30" }

// appointment
{ "id": "CE-10001", "userEmail": "patient@clinicease.com", "patientName": "…", "phone": "…", "email": "…", "clinic": "ClinicEase — Toul Kork",
  "doctorId": "d1", "doctorName": "Dr. Sarah Johnson", "specialty": "General Physician", "service": "General Checkup",
  "date": "2026-12-24", "time": "09:30", "reason": "Routine checkup", "notes": "", "status": "Upcoming", "createdAt": 1766300000000 }
```

## Auth and profile

| Method | Path | Who | Body | Returns |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | anyone | `{ email, password }` | `{ token, user }` · 401 wrong email or password |
| POST | `/api/auth/register` | anyone | `{ name, email, phone, gender, dob, password, confirmPassword }` | `{ token, user }` (role is always `patient`) · 409 email already used |
| GET | `/api/me` | any user | — | `user` (the logged-in account; the admin profile page uses it) |
| PUT | `/api/me` | any user | `{ name, phone, gender, dob, department?, avatar? }` | `user` |

## Catalog and availability (any logged-in user)

| Method | Path | Returns |
| --- | --- | --- |
| GET | `/api/doctors` | `doctor[]` |
| GET | `/api/services` | `[{ icon, name, desc }]` |
| GET | `/api/clinics` | `["ClinicEase — Toul Kork", …]` |
| GET | `/api/doctors/:id/availability?exclude=<appointmentId>` | next 14 days: `[{ date, working, open }]` (`open` = number of free slots) |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD&exclude=<appointmentId>` | `{ working, slots: [{ time, status }] }` where status is `open`, `booked` or `past` |
| GET | `/api/doctors/:id/next-available` | `{ date, time }` or `null` |
| GET | `/api/doctors/:id/schedule` | `schedule` (admin, or the doctor who owns it) |
| PUT | `/api/doctors/:id/schedule` | body `schedule` → `{ schedule, outside }` where `outside` counts upcoming bookings that fall outside the new hours (admin) |

## Patient appointments

| Method | Path | Body | Returns / rules |
| --- | --- | --- | --- |
| GET | `/api/appointments/mine` | — | `appointment[]` for the logged-in patient |
| POST | `/api/appointments` | `{ doctorId, date, time, patientName, phone, email, clinic, service, reason, notes }` | `appointment` · **409 `"Sorry, this slot was just taken. Please pick another time."`** when the slot is not free (the main double-booking rule: enforce it with a UNIQUE constraint on doctor + date + time for `Upcoming` rows) |
| PUT | `/api/appointments/:id/cancel` | — | `appointment` · 400 when less than the notice period (default 2 h) before the visit |
| PUT | `/api/appointments/:id/reschedule` | `{ date, time }` | `appointment` · same 409 and 400 rules |

Other rules the frontend expects: booking window of 14 days ahead, a patient cannot hold two upcoming visits at the same time, reason is required.

## Doctor portal (role `doctor`)

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| GET | `/api/doctor/appointments` | — | `appointment[]` for the doctor linked to the account |
| PUT | `/api/doctor/appointments/:id` | `{ status?, notes? }` | `appointment` · 409 when setting back to `Upcoming` would clash with another booking |

## Admin (role `admin`)

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| GET | `/api/admin/stats` | — | `{ patients, doctors, appointments, upcoming, today }` |
| GET | `/api/admin/chart` | — | `{ byDoctor: [{ name, Upcoming, Completed, Cancelled }], week: [{ date, count }] }` |
| GET | `/api/admin/appointments` | — | `appointment[]` (all) |
| PUT | `/api/admin/appointments/:id/status` | `{ status }` | `appointment` |
| POST | `/api/admin/doctors` | `{ name, specialty, service, qualification, years, fee, languages, room, skills, bio, loginEmail?, loginPassword? }` | `doctor` · 400 name/specialty missing, 409 duplicate name or email |
| PUT | `/api/admin/doctors/:id` | same fields (no login) | `doctor` |
| DELETE | `/api/admin/doctors/:id` | — | `{ deleted }` · 400 when the doctor still has upcoming appointments |
| GET | `/api/admin/patients` | — | `user[]` with role `patient` |
| POST | `/api/admin/patients` | `{ name, email, phone, gender, dob, password }` | `user` · 409 email already used |
| PUT | `/api/admin/patients/:email` | `{ name, phone, gender, dob }` | `user` |
| GET | `/api/admin/users` | — | `user[]` (all roles) |
| POST | `/api/admin/users` | `{ name, email, password, role, doctorId?, phone? }` | `user` |
| PUT | `/api/admin/users/:email/role` | `{ role, doctorId? }` | `user` · 400 when role is `doctor` without `doctorId`, when an admin changes their own role, or when it would remove the last admin |
| PUT | `/api/admin/users/:email/password` | `{ password }` | `{ ok: true }` · password at least 6 characters |
| DELETE | `/api/admin/users/:email` | — | `{ deleted }` · 400 for own account, last admin, or a user with upcoming appointments |

## Server rules (not security done in the browser)

1. Hash passwords with bcrypt. Never return `password` in any response.
2. Check the role on the server for every `/api/admin/*` and `/api/doctor/*` route.
3. Validate every body on the server (the frontend checks are only for convenience).
4. Keep the double-booking rule in the database, not only in the API code.

## Still local for now

Admin notifications read state, admin settings, admin profile and the demo data utilities still use browser storage
(`adminSettings`, `adminNotificationReads`, …). Add routes for them if the team wants them stored on the server.

**Access:** `GET /api/doctors`, `/api/services`, `/api/doctors/:id/next-available` are public. `POST /api/appointments` also accepts an admin, who books for the patient matching `email`.
