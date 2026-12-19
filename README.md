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

## 3. Planned Frontend Structure (Reference from `clinicease-upgraded.zip`)
> Note: This structure reflects the planned/legacy bundle reference; actual source files have not all been committed to this repository yet.

```text
group08-clinic-appointments-frontend/
├── index.html, home.html, login.html, register.html
├── doctors.html, doctor.html, services.html, appointment.html
├── dashboard.html, admin.html, profile.html, notifications.html, settings.html
├── css/
│   ├── app.css
│   └── main.css
├── js/
│   ├── api.js, auth.js, layout.js, util.js, extra.js
│   ├── home.js, booking.js, slotpicker.js, doctor.js, dashboard.js, admin.js
│   └── i18n.js, icons.js, theme.js, bg-wallpaper.js
├── assets/
├── image/
└── README.md
