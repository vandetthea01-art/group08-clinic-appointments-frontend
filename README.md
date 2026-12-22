# ClinicEase — Clinic Appointment Booking System (Frontend)

> **Easy Booking, Better Healthcare.**

WEP A Generation 2027 · **Web A – Group 08** · Instructor: **HUT Sreypov**

ClinicEase helps patients see available times and book doctor appointments online, and helps clinic staff manage schedules without double booking.

Backend repository: **group08-clinic-appointments-backend**

## Team Members

| Member | Position | Responsibilities |
| --- | --- | --- |
| Vandet Thea | Team Lead & DevOps Support | Coordination, API planning, GitHub and deployment support |
| Sreypin Taing | Back-end & PostgreSQL/API | Database design, SQL, Node.js, Express API |
| Sreynich San | Front-end UI | User interface and frontend integration |

## Technologies

HTML, CSS, JavaScript (ES6+), DOM, Fetch API, async/await

## Run with the backend (default)

1. Start the backend (see its README). It runs on `http://localhost:3000`.
2. Open this folder in VS Code.
3. Right-click `index.html` → **Open with Live Server**.

## Run in demo mode (no backend)

Set `enabled: false` in `js/config.js`, then open with Live Server. Data is saved in the browser (`localStorage`).

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Patient | `patient@clinicease.com` | `1234` |
| Doctor | `sarah@clinicease.com` | `sarah` |
| Admin | `admin@clinicease.com` | `admin` |

## Features

**Patient:** register, log in/out, edit profile, view doctors and services, see free slots, book, check status, reschedule, cancel (up to 2 hours before), in-app notifications.

**Doctor:** log in, daily schedule and appointments, update status and notes, view working hours (the admin sets them), history.

**Admin:** dashboard and reports, manage all appointments (search, filter, status, CSV export), add / edit / remove doctors, doctor schedules, add / edit patients, **Users & Roles** (create accounts, change roles, reset passwords, delete), settings.

Safety rules: a doctor with upcoming appointments cannot be removed, you cannot change or delete your own account, and the clinic always keeps at least one admin.

## Structure

```text
index.html, login.html, register.html, home.html      public pages
dashboard.html, appointment.html, doctors.html,
services.html, notifications.html, profile.html,
settings.html                                         patient pages
doctor.html                                           doctor portal
admin.html                                            admin (views switch by #hash)
js/config.js        demo mode ↔ real backend switch
js/api.js           every data call: demo data + fetch() backend mode
js/admin.js, js/admin-manage.js   admin views and forms
js/util.js, icons.js, layout.js, i18n.js (EN/Khmer), booking.js, slotpicker.js, auth.js, ...
css/                main.css + app-*.css split by area (load order matters)
assets/, image/     images and fonts
docs/API.md         the frontend ↔ backend contract
docs/proposal.md    project proposal
docs/CHANGES.md     what changed in the latest version
```

## Demo-mode limits

- Passwords are plain text in `localStorage` and role checks run in the browser. The real backend hashes passwords and checks roles on the server.
- Double-booking is only blocked inside one browser in demo mode. The real rule is the database unique index.
- Reminders are in-app only (no email/SMS).
