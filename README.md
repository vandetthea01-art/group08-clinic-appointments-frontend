# ClinicEase — Clinic Appointment Booking System (Frontend)

> Easy Booking, Better Healthcare.

WEP A Generation 2027 · Web A – Group 08 · Instructor: HUT Sreypov

ClinicEase helps patients see available times and book doctor appointments online, and helps clinic staff manage schedules without double booking.

- **Live website:** https://clinicease.store
- **API health check:** https://api.clinicease.store/api/health
- **Backend repository:** [group08-clinic-appointments-backend](https://github.com/vandetthea01-art/group08-clinic-appointments-backend)

## Team Members

| Member | Position | Responsibilities |
| --- | --- | --- |
| Vandet Thea | Team Lead & DevOps Support | Coordination, API planning, GitHub and deployment support |
| Sreypin Taing | Back-end & PostgreSQL/API | Database design, SQL, Node.js, Express API |
| Sreynich San | Front-end UI | User interface and frontend integration |

## Technologies

HTML, CSS, JavaScript (ES6+), DOM, Fetch API, async/await

## Deployment

- **Web server:** Nginx serves the frontend over HTTPS
- **API server:** Node.js + Express, 3 instances with PM2 cluster mode
- **Database server:** PostgreSQL

## Run Locally

By default, `js/config.js` points to the live API (`https://api.clinicease.store`).

1. To use a local backend, start it (see its README) and set `baseUrl` to `http://localhost:3000` in `js/config.js`. Do not commit this change.
2. Open this folder in VS Code.
3. Right-click `index.html` → **Open with Live Server**.

## Run in Demo Mode (No Backend)

Set `enabled: false` in `js/config.js`, then open with Live Server. Data is saved in the browser (localStorage).

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Patient | patient@clinicease.com | pati9ent425@ |
| Doctor | sarah@clinicease.com | doc9tor425@ |

Admin credentials are not published. Please contact the team.

## Features

**Patient:** register, log in/out, edit profile, view doctors and services, see free slots, book, check status, reschedule, cancel (at least 24 hours before the appointment), in-app notifications.

**Doctor:** log in, daily schedule and appointments, update status and notes, view working hours (set by the admin), history.

**Admin:** dashboard and reports, manage all appointments (search, filter, status, CSV export), add/edit/remove doctors, doctor schedules, add/edit patients, Users & Roles (create accounts, change roles, reset passwords, delete), settings.

**Safety rules:** a doctor with upcoming appointments cannot be removed, you cannot change or delete your own account, and the clinic always keeps at least one admin.

## Project Structure

```text
group08-clinic-appointments-frontend/
├── assets/
│   ├── fonts/
│   │   ├── Battambang-Bold.ttf
│   │   └── Battambang-Regular.ttf
│   ├── admin-avatar.jpg
│   ├── admin-clinic-hero.svg
│   ├── ambient-sky.js
│   ├── doctor-clinic-hero.svg
│   ├── notifications-hero.svg
│   ├── patient-avatar.jpg
│   ├── services-hero.svg
│   └── settings-hero.svg
├── css/
│   ├── admin-dashboard.css
│   ├── admin-directories.css
│   ├── admin-manage.css
│   ├── admin-operations.css
│   ├── app-base.css
│   ├── doctor-portal.css
│   ├── localization.css
│   ├── main.css
│   └── profiles.css
├── docs/
│   ├── API.md
│   ├── CHANGES.md
│   └── proposal.md
├── image/
│   ├── doctors-opt/
│   └── clinicease-logo.svg
├── js/
│   ├── admin-manage.js
│   ├── admin.js
│   ├── api.js
│   ├── auth.js
│   ├── bg-wallpaper.js
│   ├── booking.js
│   ├── config.js
│   ├── dashboard.js
│   ├── doctor.js
│   ├── extra.js
│   ├── home.js
│   ├── i18n.js
│   ├── icons.js
│   ├── layout.js
│   ├── rating.js
│   ├── slotpicker.js
│   ├── theme.js
│   ├── ui-polish.js
│   └── util.js
├── admin.html
├── appointment.html
├── dashboard.html
├── doctor.html
├── doctors.html
├── home.html
├── index.html
├── login.html
├── notifications.html
├── profile.html
├── register.html
├── services.html
├── settings.html
└── README.md
```

## Demo-Mode Limits

- Passwords are plain text in localStorage and role checks run in the browser. The real backend hashes passwords and checks roles on the server.
- Double booking is only blocked inside one browser in demo mode. The real rule is the database unique index.
- Reminders are in-app only (no email/SMS).
