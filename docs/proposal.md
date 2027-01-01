# ClinicEase — Clinic Appointment Booking System

Project Proposal | WEP & SNAC Generation 2027 | Web A – Group 08

Slogan: Easy Booking, Better Healthcare.

---

## 1. Project Information

| Item | Details |
|---|---|
| Project Name | ClinicEase – Clinic Appointment Booking System |
| Class / Group | Web A – Group 08 |
| Instructor | HUT Sreypov |
| Date | 15 December 2026 |
| Backend | Node.js + Express.js |
| Database | PostgreSQL |

### Team Members

| Member | Role | Main Responsibilities |
|---|---|---|
| Vandet Thea | Team Lead & DevOps Support | Team coordination, API planning, GitHub and deployment support |
| Sreypin Taing | Back-end & PostgreSQL/API | Database design, PostgreSQL, Node.js, Express API |
| Sreynich San | Front-end UI | Website design, booking pages, dashboard and responsive layout |

---

## 2. Introduction

When people need to visit a clinic, they often book appointments by walking in, calling, or sending messages through Telegram or Messenger.

However, patients cannot always see available appointment times before booking. This can cause long waiting times, overlapping bookings, and confusion about appointment schedules.

To understand these problems, our team conducted a Google Form survey and received 14 responses on 14–15 December 2026.

This proposal explains the problems, objectives, proposed solution, main features, technologies, team responsibilities, timeline, and risks of our ClinicEase project.

---

## 3. Problem Statement

Patients who book clinic appointments without seeing available time slots clearly often experience:

- Long waiting times.
- Unclear appointment availability.
- Two patients booking the same time.
- Difficulty finding a suitable appointment time.
- Confusion about appointment status.
- Difficulty changing or cancelling appointments.

### Survey Results

Our survey received 14 responses.

| Survey Finding | Result |
|---|---:|
| Book appointments in person | 50% |
| Book through Telegram or Messenger | 35.7% |
| Have never booked before | 14.3% |
| Wait because available slots are unclear | 85.7% |
| Experienced overlapping bookings | 50% |
| Had difficulty finding a suitable time | 35.7% |
| Lost time or felt confused | 64.3% |

These results show that patients need a more convenient and organized appointment booking system.

---

## 4. Project Objectives

By the final presentation in W1, ClinicEase aims to achieve these objectives:

| Objectives | How We Will Test |
|---|---|
| Patients can see available time slots | Check open and booked slots on the booking page |
| Prevent double booking | Try to book an already booked slot |
| Patients can manage appointments | View, reschedule and cancel appointments |
| Support mobile devices | Test the website on phone screens |
| Organize clinic schedules | Allow staff to manage doctor availability |

---

## 5. Proposed Solution

To solve these problems, our team proposes developing ClinicEase, a Clinic Appointment Booking System.

ClinicEase is a web application that allows patients to:

- Register and log in.
- View doctor information.
- Check available appointment slots.
- Book appointments online.
- Check appointment status.
- Reschedule or cancel appointments.
- Receive appointment reminders.

### How ClinicEase Works

1. Patients open the ClinicEase website.
2. Patients select a doctor and available date.
3. Patients choose an available appointment time.
4. The system checks whether the selected slot is available.
5. The system confirms the booking and marks the slot as booked.
6. Patients can view, reschedule, or cancel their appointments according to the allowed notice period.

The system will prevent two patients from booking the same appointment slot.

---

## 6. Main Features

### 6.1 Patient Features

- Create a new account.
- Log in and log out.
- Update personal information.
- Book doctor appointments online.
- View available appointment hours.
- View doctor information.
- Check appointment status.
- Change appointment date or time.
- Cancel appointments.
- Receive appointment reminders.
- ### 6.2 Doctor Features

- Log in to a doctor account.
- View and update doctor information.
- View daily appointment schedules.
- View related patient information.
- View available working hours set by the admin.
- Update appointment status.
- View appointment history.

### 6.3 Admin Features

- Log in to the admin account.
- View system summary.
- Add, view, update, and manage patients.
- Add, update, and delete doctor information.
- View and manage all appointments.
- Manage doctor schedules and available time slots.
- Manage accounts and user roles.
- View appointment reports.
- Prevent overlapping appointment bookings.

---

## 7. Technologies We Will Use

| Part | Technology |
|---|---|
| Front-end | HTML, CSS, JavaScript (ES6+), DOM, Fetch API, async/await |
| Back-end API | Node.js + Express.js |
| API Architecture | REST API (GET, POST, PUT, DELETE) |
| Database | PostgreSQL |
| Database Files | schema.sql and seed.sql |
| API Testing | Postman |
| Teamwork | GitHub Repository, GitHub Projects, Issues and Pull Requests |
| DevOps | AWS Server, Domain and Subdomain |

---

## 8. Why We Choose ClinicEase

We considered three options:

| Option | Advantages | Disadvantages |
|---|---|---|
| Book by Telegram, Messenger or phone | Free and easy to use | Unclear available slots and manual booking |
| Buy existing clinic software | Ready to use | May cost money and may be too complex |
| Build ClinicEase | Shows available slots, prevents double booking and supports mobile devices | Requires development and testing |

We selected the third option because ClinicEase addresses the problems identified in our survey and allows our team to practice JavaScript, REST API, PostgreSQL, and teamwork using GitHub.

---

## 9. Team Roles and Responsibilities

| Member | Position | Responsibilities |
|---|---|---|
| Vandet Thea | Team Lead & DevOps Support | Survey summary, proposal, GitHub board, team coordination and deployment support |
| Sreypin Taing | Back-end & PostgreSQL | Database tables, appointment conflict checking, Node.js and Express REST API |
| Sreynich San | Front-end UI | Booking page, slot picker, responsive layout, appointment status and API connection |

All team members will help with coding, documentation, testing, GitHub commits, and basic deployment when needed.

---

## 10. Project Timeline

| Week | Main Activities | Expected Results |
|---|---|---|
| W52 | Research, survey, proposal, GitHub setup, PostgreSQL and API setup | Proposal ready and initial development started |
| W53 | Complete booking API, conflict checking, rescheduling, cancellation, frontend connection and Postman testing | Main booking system working |
| W1 | Fix bugs, test on mobile, prepare slides and practice the demo | Final presentation and live demonstration |

---

## 11. Project Risks

| Risk | Likelihood | Solution |
|---|---|---|
| Two patients book the same time slot | Medium | Check availability in the API and PostgreSQL |
| Front-end and API cannot connect | Medium | Test API using Postman and agree on data fields |
| Website does not display correctly on phones | Medium | Use responsive design and test on mobile screens |
| Team member falls behind | Medium | Update GitHub Projects board and share tasks |
| Live demo has technical problems | Low | Test before presentation and prepare a backup video |

---

## 12. Conclusion

ClinicEase aims to make clinic appointment booking easier and more organized.

The system will allow patients to see available appointment times, book appointments online, and manage their bookings. It will also help clinic staff manage schedules and reduce overlapping bookings.

Through this project, our team will gain practical experience with HTML, CSS, JavaScript, Node.js, Express.js, PostgreSQL, Postman, GitHub, and AWS.

ClinicEase – Easy Booking, Better Healthcare.
