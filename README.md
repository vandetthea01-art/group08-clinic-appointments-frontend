# ClinicEase – Frontend Developer Guide

- **Role:** Frontend Developer
- **Project:** ClinicEase (Clinical Appointment Ecosystem)
- **Team:** Group 08
- **Members:** Vandet Thea, Sreypin Taing, Sreynich San
- **Frontend Repository:** `group08-clinic-appointments-frontend`
- **Backend Repository:** `group08-clinic-appointments-backend`

---

## 1. Your Role in This Project
You are responsible for implementing, maintaining, and integrating the frontend web application for **ClinicEase** so that users, doctors, and clinic administrators can interact smoothly with the appointment workflow and backend APIs.

Your responsibilities include:
- Designing and refining responsive user interfaces across patient, doctor, and admin views.
- Implementing appointment booking flows, doctor browsing, slot selection, and notifications.
- Connecting client-side services (`api.js`, `auth.js`, etc.) to backend REST APIs.
- Handling loading states, empty states, form validation, error messages, and success feedback.
- Maintaining localization/i18n (`i18n.js`), theming (`theme.js`), and shared layout components (`layout.js`).
- Testing cross-page navigation, responsiveness, and bug fixes prior to submission.
- Coordinating with the backend owner before changing shared API contracts or authentication behavior.

**Important:** Frontend code must not embed backend secrets, directly query databases, or treat mock/local data as completed backend integration.

---

## 2. System Overview
**ClinicEase** is a web-based clinical appointment ecosystem organized into three main operational areas:

### 2.1 Patient & Public Experience
- Discover the clinic, services, and available doctors.
- Register, log in, and manage user profiles.
- Book appointments using doctor selection and slot picking (`slotpicker.js`, `booking.js`).
- Track upcoming/past appointments and view notifications.

### 2.2 Doctor & Clinical Views
- Browse doctor listings and individual doctor profiles (`doctors.html`, `doctor.html`, `doctor.js`).
- Support role-aware presentation of schedules and consultation details.

### 2.3 Admin & Dispatch Operations
- Monitor clinic appointments and operational queues (`admin.html`, `admin.js`).
- Review status updates, filter records, and manage settings (`settings.html`).

---

## 3. Technology Stack
| Layer | Technology / File | Responsibility |
| :--- | :--- | :--- |
| Markup | HTML5 | Page structure and semantic layouts |
| Styling | CSS3 (`css/app.css`, `css/main.css`) | Design system, responsive grids, component styling |
| Scripting | Vanilla JavaScript (`js/*.js`) | Page logic, UI state, slot picking, DOM helpers |
| API Layer | `js/api.js` | Centralized HTTP requests and response/error handling |
| Auth Layer | `js/auth.js` | Client-side auth state and session flow |
| Localization | `js/i18n.js` | Multi-language labels and text support |
| Appearance | `js/theme.js`, `js/bg-wallpaper.js`, `js/icons.js` | Themes, backgrounds, and iconography |

---

## 4. UI & UX Standards
Every page in the frontend should consistently support:
- **States:** Loading states, empty states, error banners/messages, and confirmation feedback.
- **Forms:** Input validation, clear labels, disabled submit states during requests, and keyboard/focus accessibility.
- **Responsiveness:** Clean layout across desktop, tablet, and mobile viewports without broken navigation.
- **Consistency:** Reuse shared layout/utility modules (`layout.js`, `util.js`, `extra.js`) instead of duplicating logic across HTML files.

---

## 5. Frontend Folder Structure
```text
group08-clinic-appointments-frontend/
├── index.html
├── home.html
├── appointment.html
├── dashboard.html
├── admin.html
├── doctor.html
├── doctors.html
├── login.html
├── register.html
├── profile.html
├── notifications.html
├── services.html
├── settings.html
├── css/
│   ├── app.css
│   └── main.css
├── js/
│   ├── admin.js
│   ├── api.js
│   ├── auth.js
│   ├── bg-wallpaper.js
│   ├── booking.js
│   ├── dashboard.js
│   ├── doctor.js
│   ├── extra.js
│   ├── home.js
│   ├── i18n.js
│   ├── icons.js
│   ├── layout.js
│   ├── slotpicker.js
│   ├── theme.js
│   └── util.js
├── assets/
│   ├── admin-avatar.jpg
│   ├── admin-clinic-hero.svg
│   ├── doctor-clinic-hero.svg
│   ├── notifications-hero.svg
│   ├── patient-avatar.jpg
│   ├── services-hero.svg
│   └── settings-hero.svg
├── image/
│   ├── clinicease-logo.svg
│   ├── doctor-emily.svg
│   ├── doctor-michael.svg
│   ├── doctor-sarah.svg
│   └── doctors/
│       ├── dr-claire-bennett.png
│       ├── dr-david-miller.png
│       ├── dr-emily-carter.png
│       ├── dr-michael-chen.png
│       ├── dr-sarah-johnson.png
│       └── dr-sophia-chan.png
└── README.md
