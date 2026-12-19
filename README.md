# ClinicEase – Frontend README

- **Project:** ClinicEase (Clinical Appointment Ecosystem)
- **Class / Group:** Class A — Group 08
- **Current Status:** Documentation & architecture planning phase (full frontend code upload pending)
- **Frontend Repository:** `group08-clinic-appointments-frontend`
- **Backend Repository:** `group08-clinic-appointments-backend`

---

## 1. Team & Roles (Group 08)
| Member | Gender | Class | Position | Primary Focus |
| :--- | :---: | :---: | :--- | :--- |
| Vandet Thea | M | A | Team Lead | Architecture, API contract coordination, repo & release oversight |
| Sreypin Taing | F | A | Back-end | Server logic, database design, auth & REST API endpoints |
| Sreynich San | F | A | Front-end | UI/UX layout, booking/dashboard pages, client-side states |

---

## 2. Project Scope & Planned Features
**ClinicEase** is planned as a clinical appointment web platform with three main workflows:

### 2.1 Patient & Public Flow
- Clinic landing/overview and service discovery
- Account registration, login, and profile management
- Doctor browsing, slot selection, appointment booking, and notifications

### 2.2 Doctor & Schedule Flow
- Doctor directory and individual doctor profiles
- Schedule visibility and appointment status presentation

### 2.3 Admin & Operations Flow
- Appointment queue monitoring and filtering
- Clinic settings and status updates

---

## 3. Planned Tech Stack & Responsibility Matrix
| Layer | File / Module | Responsibility |
| :--- | :--- | :--- |
| Markup | HTML5 pages | Structure for public, patient, doctor, and admin views |
| Styling | `css/app.css`, `css/main.css` | Design tokens, layout grids, responsive components |
| API Client | `js/api.js` | Centralized HTTP requests, base URL, error handling |
| Auth Flow | `js/auth.js` | Session/token state and route guards |
| Localization | `js/i18n.js` | Multi-language labels and text switching |
| Appearance | `js/theme.js`, `js/bg-wallpaper.js`, `js/icons.js` | Theme switching, wallpapers, iconography |

---

## 4. Planned Frontend Structure (Reference from `clinicease-upgraded.zip`)
> Note: This tree reflects the planned/legacy bundle reference; actual source files have not all been committed to this repository yet.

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
