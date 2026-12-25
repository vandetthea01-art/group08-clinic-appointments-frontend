/* api.js — the "fake backend" for ClinicEase.

   WHY THIS FILE EXISTS
   Every function below is async and returns plain data, exactly like a real REST API will.
   The pages never touch localStorage. They only call api.something().
   For now the data is saved in localStorage so the front-end can be finished and demoed.

   WHEN THE BACKEND IS READY
   Set enabled: true in js/config.js. The request() helper at the bottom of this file
   then sends each call with fetch() to the REST routes listed in docs/API.md.
   The pages do not need to change, because they already use await and try/catch.

   Needs: util.js (dates and formatting helpers) loaded first. */

const api = (() => {
  /* Backend switch: edit js/config.js (window.CE_CONFIG). Off = demo data in the browser. */
  const BACKEND = { enabled: false, baseUrl: "http://localhost:3000", ...(window.CE_CONFIG || {}) };
  /* ---------- Settings ---------- */
  const CFG = {
    bookingWindowDays: 14,   // patients can book up to 14 days ahead
    noticeHours: 24,         // reschedule/cancel only if the visit is 24+ hours (1 day) away
    timezone: "Asia/Phnom_Penh",
    dateFormat: "weekday",
    unreadAlerts: true,
    sameDayReminders: true,
    latencyMs: 120           // pretend the network takes a moment
  };
  const DEFAULT_ADMIN_SETTINGS = {
    bookingWindowDays: 14,
    changeNoticeHours: 24,
    timezone: "Asia/Phnom_Penh",
    dateFormat: "weekday",
    requirePhoneVerification: false,
    allowWeekendRequests: true,
    autoHighlightConflicts: true,
    unreadAlerts: true,
    sameDayReminders: true
  };

  const CLINICS = ["ClinicEase — Toul Kork", "ClinicEase — Chamkarmon", "ClinicEase — Siem Reap"];

  const DOCTORS = [
    { id: "d1", name: "Dr. Sarah Johnson", specialty: "General Physician", service: "General Checkup", bio: "Routine consultations and preventive care.", photo: "image/doctors-opt/dr-sarah-johnson.webp", years: 12, experienceYears: 12, experienceSummary: "12 years in primary care, with a focus on preventive screening, chronic disease follow-up, and practical care plans.", skills: ["Preventive health assessments", "Chronic condition follow-up", "Adult immunization", "Patient counseling"], education: ["MD, University of California, San Francisco", "Residency, Family Medicine, UCSF Medical Center"], certifications: ["California Physician and Surgeon License", "American Board of Family Medicine — Board Certified"], highlights: ["Uses shared decision making and plain language", "Coordinates referrals and continuity of care"], room: "Toul Kork · Room 201", languages: "Khmer, English", qualification: "MD, General Medicine", fee: 25, consultationFee: 25, rating: "4.9", reviewCount: 128 },
    { id: "d2", name: "Dr. Michael Chen", specialty: "Cardiologist", service: "Heart Care", bio: "Blood pressure and heart health screenings.", photo: "image/doctors-opt/dr-michael-chen.webp", years: 15, experienceYears: 15, experienceSummary: "15 years in cardiovascular care, emphasizing risk reduction, hypertension management, and coordinated cardiac evaluation.", skills: ["Cardiovascular risk assessment", "Hypertension management", "ECG interpretation", "Lifestyle counseling"], education: ["MD, Johns Hopkins University School of Medicine", "Internal Medicine Residency and Cardiology Fellowship, Johns Hopkins Hospital"], certifications: ["Maryland Physician License", "American Board of Internal Medicine — Cardiovascular Disease"], highlights: ["Explains test results and next steps clearly", "Partners with patients on sustainable heart health goals"], room: "Chamkarmon · Room 302", languages: "Khmer, English, Chinese", qualification: "MD, Cardiology", fee: 35, consultationFee: 35, rating: "4.8", reviewCount: 96 },
    { id: "d3", name: "Dr. Emily Carter", specialty: "Dental Specialist", service: "Dental Care", bio: "Dental exams and oral care guidance.", photo: "image/doctors-opt/dr-emily-carter.webp", years: 9, experienceYears: 9, experienceSummary: "9 years providing restorative and preventive dentistry, with particular care for anxious patients and long-term oral health.", skills: ["Comprehensive dental examinations", "Preventive cleaning", "Restorative fillings", "Oral health education"], education: ["DDS, University of Michigan School of Dentistry", "General Practice Residency, University of Michigan Health"], certifications: ["Cambodia Dental Council Registration", "Advanced Cardiac Life Support (ACLS)"], highlights: ["Offers calm, step-by-step explanations", "Creates prevention plans tailored to patient needs"], room: "Siem Reap · Dental Room 105", languages: "Khmer, English", qualification: "DDS, Dental Care", fee: 30, consultationFee: 30, rating: "4.9", reviewCount: 114 },
    { id: "d4", name: "Dr. David Miller", specialty: "Internal Medicine", service: "Internal Medicine", bio: "Experienced internal medicine care for adults and complex conditions.", photo: "image/doctors-opt/dr-david-miller.webp", years: 18, experienceYears: 18, experienceSummary: "18 years caring for adults with complex and chronic conditions, focused on evidence-based assessment and care coordination.", skills: ["Complex diagnostic assessment", "Diabetes and hypertension care", "Medication review", "Preventive screening"], education: ["MD, University of Toronto Faculty of Medicine", "Internal Medicine Residency, Toronto General Hospital", "Clinical Fellowship, General Internal Medicine, University Health Network"], certifications: ["Ontario Independent Practice License", "Royal College of Physicians and Surgeons of Canada — Internal Medicine"], highlights: ["Coordinates care across specialties", "Prioritizes clear follow-up plans and medication safety"], room: "Toul Kork · Room 204", languages: "English, French", qualification: "MD, FACP", fee: 40, consultationFee: 40, rating: "4.9", reviewCount: 103 },
    { id: "d5", name: "Nurse Claire Bennett", specialty: "Triage & Care Lead", service: "Triage & Care", bio: "Patient triage and coordinated nursing care with a personal touch.", photo: "image/doctors-opt/dr-claire-bennett.webp", years: 7, experienceYears: 7, experienceSummary: "7 years in clinical nursing and triage, supporting timely assessment, patient education, and coordinated clinic visits.", skills: ["Patient triage", "Vital signs assessment", "Care coordination", "Wound care and education"], education: ["BSN, University of British Columbia", "Clinical Nursing Residency, Vancouver General Hospital"], certifications: ["Cambodia Nursing Council Registration", "Basic Life Support (BLS)", "Triage and Acuity Assessment Certificate"], highlights: ["Welcomes patient concerns and escalates urgent symptoms", "Helps patients understand preparation and follow-up"], room: "Chamkarmon · Care Room 110", languages: "Khmer, English", qualification: "RN, BSN", fee: 15, consultationFee: 15, rating: "4.7", reviewCount: 92 },
    { id: "d6", name: "Sophia Chan", specialty: "Pediatric & Preventive Care", service: "Pediatric Care", bio: "Preventive consultations and pediatric wellness care.", photo: "image/doctors-opt/dr-sophia-chan.webp", years: 6, experienceYears: 6, experienceSummary: "6 years in pediatric and preventive care, supporting healthy development, family education, and routine wellness visits.", skills: ["Well-child assessments", "Growth and development screening", "Vaccination counseling", "Family health education"], education: ["MSN, Pediatric Nurse Practitioner, University of Washington", "Pediatric Primary Care Fellowship, Seattle Children’s Hospital"], certifications: ["Cambodia Nursing Council Registration", "Pediatric Advanced Life Support (PALS)", "Certified Pediatric Nurse Practitioner"], highlights: ["Builds a welcoming, age-appropriate visit experience", "Includes caregivers in practical wellness planning"], room: "Siem Reap · Pediatric Room 108", languages: "Khmer, English", qualification: "NP, MSN", fee: 20, consultationFee: 20, rating: "4.8", reviewCount: 84 }
  ];

  const SERVICES = [
    { icon: "stethoscope", name: "General Checkup", desc: "Routine checkups and consultation." },
    { icon: "heart-pulse", name: "Heart Care", desc: "Blood pressure and heart care." },
    { icon: "tooth", name: "Dental Care", desc: "Dental checkups and care." },
    { icon: "family", name: "Family Medicine", desc: "Care for patients across age groups." },
    { icon: "briefcase-medical", name: "Internal Medicine", desc: "Comprehensive care for adult health concerns." },
    { icon: "heart-pulse", name: "Triage & Care", desc: "Patient triage and coordinated nursing support." },
    { icon: "family", name: "Pediatric Care", desc: "Preventive care and wellness visits for children." },
    { icon: "shield", name: "Dermatology & Skin Care", desc: "Skin consultations, acne treatment, and routine screenings." },
    { icon: "heart-pulse", name: "Women's Health", desc: "Preventive screenings, wellness checks, and routine consultations." }
  ];

  const DEFAULT_SCHEDULES = {
    d1: { days: ["Mon", "Tue", "Wed", "Thu", "Fri"], start: "08:30", end: "16:30", duration: 30, breakStart: "12:00", breakEnd: "13:30" },
    d2: { days: ["Mon", "Wed", "Fri"], start: "09:00", end: "15:00", duration: 30, breakStart: "12:00", breakEnd: "13:00" },
    d3: { days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], start: "09:00", end: "17:00", duration: 45, breakStart: "12:00", breakEnd: "13:30" },
    d4: { days: ["Tue", "Wed", "Thu", "Fri", "Sat"], start: "08:00", end: "16:00", duration: 30, breakStart: "12:00", breakEnd: "13:00" },
    d5: { days: ["Mon", "Tue", "Wed", "Thu", "Fri"], start: "08:00", end: "17:00", duration: 30, breakStart: "12:00", breakEnd: "13:00" },
    d6: { days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], start: "08:30", end: "17:00", duration: 30, breakStart: "12:00", breakEnd: "13:00" }
  };

  const DEMO_DOCTOR_USER = {
    name: "Dr. Sarah Johnson", email: "sarah@clinicease.com", phone: "+855 12 345 678",
    password: "sarah", role: "doctor", doctorId: "d1"
  };

  /* ---------- Tiny storage layer (this is the only part that uses localStorage) ---------- */
  const K = { users: "ce3_users", appts: "ce3_appts", scheds: "ce3_scheds", session: "ce3_session", sessionStartedAt: "ce3_session_started_at", lastActiveAt: "ce3_last_active_at", seq: "ce3_seq", seeded: "ce3_seeded", notificationReads: "ce3_notification_reads", adminSettings: "ce3_admin_settings", doctors: "ce3_doctors", token: "ce3_token", remoteUser: "ce3_remote_user" };
  const read = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  /* The clinic team: the built-in catalog until an admin adds, edits or removes a doctor. */
  const doctorList = () => read(K.doctors, null) || DOCTORS;
  const wait = () => {
    if (read(K.session, null)) write(K.lastActiveAt, new Date().toISOString());
    return new Promise((r) => setTimeout(r, CFG.latencyMs));
  };
  const fail = (msg) => { throw new Error(msg); };
  const safeUser = (u) => { const { password, ...rest } = u; return rest; };
  const normalizeAdminSettings = (settings) => {
    if (!settings || typeof settings !== "object") fail("Settings data is invalid.");
    const bookingWindowDays = Number(settings.bookingWindowDays);
    const changeNoticeHours = Number(settings.changeNoticeHours);
    if (!Number.isInteger(bookingWindowDays) || bookingWindowDays < 1 || bookingWindowDays > 365) fail("Booking window must be between 1 and 365 days.");
    if (!Number.isInteger(changeNoticeHours) || changeNoticeHours < 0 || changeNoticeHours > 168) fail("Change notice must be between 0 and 168 hours.");
    if (!["Asia/Phnom_Penh", "Asia/Bangkok", "UTC"].includes(settings.timezone)) fail("Choose a supported clinic timezone.");
    if (!["weekday", "day-month", "month-day"].includes(settings.dateFormat)) fail("Choose a supported date display format.");
    const toggles = ["requirePhoneVerification", "allowWeekendRequests", "autoHighlightConflicts", "unreadAlerts", "sameDayReminders"];
    if (toggles.some((key) => typeof settings[key] !== "boolean")) fail("All preference switches must be enabled or disabled.");
    return {
      bookingWindowDays, changeNoticeHours, timezone: settings.timezone, dateFormat: settings.dateFormat,
      requirePhoneVerification: settings.requirePhoneVerification,
      allowWeekendRequests: settings.allowWeekendRequests,
      autoHighlightConflicts: settings.autoHighlightConflicts,
      unreadAlerts: settings.unreadAlerts,
      sameDayReminders: settings.sameDayReminders
    };
  };
  const storedAdminSettings = read(K.adminSettings, null);
  let activeAdminSettings = storedAdminSettings ? normalizeAdminSettings(storedAdminSettings) : { ...DEFAULT_ADMIN_SETTINGS };
  CFG.bookingWindowDays = activeAdminSettings.bookingWindowDays;
  CFG.noticeHours = activeAdminSettings.changeNoticeHours;
  CFG.timezone = activeAdminSettings.timezone;
  CFG.dateFormat = activeAdminSettings.dateFormat;
  CFG.unreadAlerts = activeAdminSettings.unreadAlerts;
  CFG.sameDayReminders = activeAdminSettings.sameDayReminders;
  if (BACKEND.enabled) { CFG.bookingWindowDays = 14; CFG.noticeHours = 24; }   // fixed by the server

  /* ---------- Validation helpers for admin forms ---------- */
  const ROLES = ["patient", "doctor", "admin"];
  const PHONE_RE = /^[0-9+ ]{8,16}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const GENERIC_SCHEDULE = { days: ["Mon", "Tue", "Wed", "Thu", "Fri"], start: "08:30", end: "16:30", duration: 30, breakStart: "12:00", breakEnd: "13:00" };
  const clean = (v) => String(v ?? "").trim();
  const normEmail = (v) => clean(v).toLowerCase();
  const lines = (v) => (Array.isArray(v) ? v : String(v ?? "").split(/[\n,]/)).map(clean).filter(Boolean);

  /* One place that checks a doctor form and builds the full doctor record. */
  function readDoctorForm(data, current, list) {
    const name = clean(data.name);
    const specialty = clean(data.specialty);
    if (!name) fail("Doctor name is required.");
    if (!specialty) fail("Specialty is required.");
    const fee = Number(data.fee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 10000) fail("Enter a consultation fee between 0 and 10,000.");
    const years = Number(data.years);
    if (!Number.isFinite(years) || years < 0 || years > 60) fail("Years of experience must be between 0 and 60.");
    if (list.some((d) => d.name.toLowerCase() === name.toLowerCase() && d.id !== current?.id)) fail("A doctor with this name already exists.");
    const nextNumber = Math.max(0, ...list.map((d) => Number(String(d.id).slice(1)) || 0)) + 1;
    const base = current || {
      id: `d${nextNumber}`, photo: "", rating: "New", reviewCount: 0,
      skills: [], education: [], certifications: [], highlights: []
    };
    const bio = clean(data.bio) || `${specialty} consultations at ClinicEase.`;
    return {
      ...base,
      name, specialty,
      service: clean(data.service) || specialty,
      bio,
      qualification: clean(data.qualification) || specialty,
      years, experienceYears: years,
      experienceSummary: base.experienceSummary || `${years} years in ${specialty.toLowerCase()}.`,
      languages: clean(data.languages) || "Khmer, English",
      room: clean(data.room) || "Room to be assigned",
      fee, consultationFee: fee,
      skills: data.skills !== undefined ? lines(data.skills) : base.skills,
      photo: data.photo !== undefined ? clean(data.photo) : base.photo
    };
  }

  /* Checks the fields of a new account (patient, doctor or admin). */
  function readAccountFields(data, users) {
    const name = clean(data.name);
    const email = normEmail(data.email);
    if (!name) fail("Name is required.");
    if (!EMAIL_RE.test(email)) fail("Enter a valid email address.");
    if (users.some((u) => u.email === email)) fail("This email is already registered.");
    if (String(data.password || "").length < 6) fail("Password must be at least 6 characters.");
    const role = data.role || "patient";
    if (!ROLES.includes(role)) fail("Choose a valid role.");
    const phone = clean(data.phone);
    if (phone && !PHONE_RE.test(phone)) fail("Phone number must be 8–16 digits (you can use + and spaces).");
    const u = { name, email, phone, gender: data.gender || "", dob: data.dob || "", password: data.password, role };
    if (role === "doctor") {
      if (!doctorList().some((d) => d.id === data.doctorId) && !data.doctorId) fail("Link this account to a doctor profile.");
      u.doctorId = data.doctorId;
    }
    return u;
  }

  /* ---------- Slot rules ---------- */
  function buildSlots(cfg) {
    const out = [];
    const step = Number(cfg.duration) || 30;
    const end = minutesOf(cfg.end);
    const bS = cfg.breakStart ? minutesOf(cfg.breakStart) : null;
    const bE = cfg.breakEnd ? minutesOf(cfg.breakEnd) : null;
    for (let t = minutesOf(cfg.start); t + step <= end; t += step) {
      const overlapsBreak = bS !== null && bE !== null && t < bE && t + step > bS;
      if (!overlapsBreak) out.push(toHHMM(t));
    }
    return out;
  }

  const nowMinutes = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const schedules = () => ({ ...DEFAULT_SCHEDULES, ...read(K.scheds, {}) });
  const appointments = () => read(K.appts, []);
  const startOf = (a) => { const [y, m, d] = a.date.split("-").map(Number); const [h, mi] = a.time.split(":").map(Number); return new Date(y, m - 1, d, h, mi); };

  /* Sync helper: can this appointment still be changed by the patient? */
  const canModify = (a) => a.status === "Upcoming" && startOf(a) - Date.now() >= CFG.noticeHours * 3600 * 1000;

  function slotsFor(doctorId, date, excludeId = null) {
    const cfg = schedules()[doctorId];
    if (!cfg || date < todayISO() || !cfg.days.includes(dayName(date))) return { working: false, slots: [] };
    if (!activeAdminSettings.allowWeekendRequests && ["Sat", "Sun"].includes(dayName(date))) return { working: false, slots: [] };
    const taken = new Set(appointments()
      .filter((a) => a.doctorId === doctorId && a.date === date && a.status === "Upcoming" && a.id !== excludeId)
      .map((a) => a.time));
    const isToday = date === todayISO();
    const slots = buildSlots(cfg).map((time) => ({
      time,
      status: taken.has(time) ? "booked" : (isToday && minutesOf(time) <= nowMinutes() ? "past" : "open")
    }));
    return { working: true, slots };
  }

  /* ---------- Demo data (first visit only) ---------- */
  function seed() {
    if (read(K.seeded, false)) return;
    const users = [
      { name: "Patient Demo", email: "patient@clinicease.com", phone: "+855 12 345 678", gender: "Female", dob: "2000-01-15", password: "1234", role: "patient" },
      { name: "Clinic Admin", email: "admin@clinicease.com", phone: "+855 12 999 888", gender: "Male", dob: "1995-05-10", password: "admin", role: "admin" },
      { ...DEMO_DOCTOR_USER },
      { name: "Sokha Chan", email: "sokha@example.com", phone: "+855 11 222 333", gender: "Male", dob: "1992-03-02", password: "sokha123", role: "patient" },
      { name: "Dara Meas", email: "dara@example.com", phone: "+855 97 444 555", gender: "Female", dob: "1998-09-21", password: "dara1234", role: "patient" },
      { name: "Lina Sok", email: "lina@example.com", phone: "+855 15 666 777", gender: "Female", dob: "2003-07-11", password: "lina1234", role: "patient" }
    ];
    write(K.users, users);
    write(K.scheds, DEFAULT_SCHEDULES);

    const nextWorkDay = (docId, from) => {
      for (let i = from; i < from + 14; i++) { const d = addDays(todayISO(), i); if (DEFAULT_SCHEDULES[docId].days.includes(dayName(d))) return d; }
      return addDays(todayISO(), from);
    };
    const doc = (id) => doctorList().find((d) => d.id === id);
    let seq = 10000;
    const make = (docId, date, slotIdx, u, status, reason) => {
      const d = doc(docId);
      const slots = buildSlots(DEFAULT_SCHEDULES[docId]);
      return {
        id: `CE-${++seq}`, userEmail: u.email, patientName: u.name, phone: u.phone, email: u.email,
        clinic: CLINICS[0], doctorId: d.id, doctorName: d.name, specialty: d.specialty, service: d.service,
        date, time: slots[slotIdx % slots.length], reason, notes: "", status, createdAt: Date.now() - seq * 1000
      };
    };
    const [demo, , , sokha, dara, lina] = users;
    const list = [
      make("d1", nextWorkDay("d1", 2), 2, demo, "Upcoming", "Routine checkup"),
      make("d2", addDays(todayISO(), -9), 1, demo, "Completed", "Blood pressure check"),
      make("d3", addDays(todayISO(), -4), 3, demo, "Cancelled", "Teeth cleaning"),
      make("d1", nextWorkDay("d1", 1), 0, sokha, "Upcoming", "Fever and cough"),
      make("d1", nextWorkDay("d1", 1), 1, dara, "Upcoming", "Health certificate"),
      make("d1", nextWorkDay("d1", 2), 4, lina, "Upcoming", "Headache"),
      make("d2", nextWorkDay("d2", 1), 0, sokha, "Upcoming", "Heart screening"),
      make("d2", nextWorkDay("d2", 1), 2, lina, "Upcoming", "Chest discomfort"),
      make("d3", nextWorkDay("d3", 1), 1, dara, "Upcoming", "Tooth pain"),
      make("d3", nextWorkDay("d3", 1), 2, sokha, "Upcoming", "Dental exam"),
      make("d3", addDays(todayISO(), -2), 0, dara, "Completed", "Filling")
    ];
    write(K.appts, list.reverse());
    write(K.seq, seq);
    write(K.seeded, true);
  }
  seed();
  const existingUsers = read(K.users, []);
  if (!existingUsers.some((u) => u.email === DEMO_DOCTOR_USER.email)) {
    write(K.users, [...existingUsers, { ...DEMO_DOCTOR_USER }]);
  }

  /* ---------- Session helpers ---------- */
  function me() {
    if (BACKEND.enabled) return read(K.remoteUser, null) || fail("Please log in first.");
    const email = read(K.session, null);
    const u = read(K.users, []).find((x) => x.email === email);
    if (!u) fail("Please log in first.");
    return u;
  }
  function adminOnly() { const u = me(); if (u.role !== "admin") fail("Admins only."); return u; }
  function doctorOnly() { const u = me(); if (u.role !== "doctor" || !u.doctorId) fail("Doctors only."); return u; }

  /* Does this patient already have another visit at the same time? */
  function clash(userEmail, date, time, excludeId = null) {
    return appointments().some((a) => a.userEmail === userEmail && a.date === date && a.time === time && a.status === "Upcoming" && a.id !== excludeId);
  }

  /* ---------- The public API (what the pages call) ---------- */
  const localApi = {
    config: CFG,
    canModify,

    /* Auth */
    currentUser() { // sync on purpose: pages need it instantly to draw the menu
      const email = read(K.session, null);
      const u = read(K.users, []).find((x) => x.email === email);
      return u ? safeUser(u) : null;
    },
    async login(email, password) {
      await wait();
      const u = read(K.users, []).find((x) => x.email === String(email).trim().toLowerCase() && x.password === password);
      if (!u) fail("Email or password is incorrect.");
      write(K.session, u.email);
      write(K.sessionStartedAt, new Date().toISOString());
      write(K.lastActiveAt, new Date().toISOString());
      return safeUser(u);
    },
    async register(data) {
      await wait();
      const email = String(data.email || "").trim().toLowerCase();
      const name = String(data.name || "").trim();
      if (!name || !email) fail("Name and email are required.");
      if (String(data.password || "").length < 6) fail("Password must be at least 6 characters.");
      if (data.password !== data.confirmPassword) fail("Passwords do not match.");
      const users = read(K.users, []);
      if (users.some((u) => u.email === email)) fail("This email is already registered. Please log in.");
      const u = { name, email, phone: String(data.phone || "").trim(), gender: data.gender, dob: data.dob, password: data.password, role: "patient" };
      write(K.users, [...users, u]);
      write(K.session, email);
      write(K.sessionStartedAt, new Date().toISOString());
      write(K.lastActiveAt, new Date().toISOString());
      return safeUser(u);
    },
    logout() { localStorage.removeItem(K.session); localStorage.removeItem(K.sessionStartedAt); localStorage.removeItem(K.lastActiveAt); },

    /* Catalog */
    async getDoctors() { await wait(); return clone(doctorList()); },
    async getServices() { await wait(); return clone(SERVICES); },
    async getClinics() { await wait(); return [...CLINICS]; },

    /* Availability */
    async getAvailability(doctorId, excludeId = null) {
      await wait();
      const t = todayISO();
      return Array.from({ length: CFG.bookingWindowDays }, (_, i) => {
        const date = addDays(t, i);
        const r = slotsFor(doctorId, date, excludeId);
        return { date, working: r.working, open: r.slots.filter((s) => s.status === "open").length };
      });
    },
    async getSlots(doctorId, date, excludeId = null) { await wait(); return clone(slotsFor(doctorId, date, excludeId)); },
    async nextAvailable(doctorId) {
      await wait();
      const t = todayISO();
      for (let i = 0; i < CFG.bookingWindowDays; i++) {
        const date = addDays(t, i);
        const open = slotsFor(doctorId, date).slots.find((s) => s.status === "open");
        if (open) return { date, time: open.time };
      }
      return null;
    },

    /* Patient: appointments */
    async myAppointments() {
      await wait();
      const u = me();
      const mine = appointments().filter((a) => a.userEmail === u.email);
      const key = (a) => a.date + a.time;
      const up = mine.filter((a) => a.status === "Upcoming").sort((a, b) => key(a).localeCompare(key(b)));
      const rest = mine.filter((a) => a.status !== "Upcoming").sort((a, b) => key(b).localeCompare(key(a)));
      return clone([...up, ...rest]);
    },
    async doctorAppointments() {
      await wait();
      const u = doctorOnly();
      return clone(appointments()
        .filter((a) => a.doctorId === u.doctorId)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));
    },
    async doctorUpdateAppointment(id, patch) {
      await wait();
      const u = doctorOnly();
      const list = appointments();
      const appointment = list.find((a) => a.id === id && a.doctorId === u.doctorId);
      if (!appointment) fail("Appointment not found.");
      if (patch.status !== undefined) {
        if (!["Upcoming", "Completed", "Cancelled"].includes(patch.status)) fail("Unknown status.");
        if (patch.status === "Upcoming") {
          const slot = slotsFor(appointment.doctorId, appointment.date, id).slots.find((s) => s.time === appointment.time);
          if (slot && slot.status === "booked") fail("Another patient already has this slot, so it cannot be set back to Upcoming.");
        }
        appointment.status = patch.status;
      }
      if (patch.notes !== undefined) appointment.notes = String(patch.notes);
      write(K.appts, list);
      return clone(appointment);
    },
    async createAppointment(p) {
      await wait();
      const u = me();
      const d = doctorList().find((x) => x.id === p.doctorId);
      if (!d) fail("Please choose a doctor.");
      if (!p.date || !p.time) fail("Please choose a date and time.");
      if (p.date > addDays(todayISO(), CFG.bookingWindowDays - 1)) fail(`You can book up to ${CFG.bookingWindowDays} days ahead.`);
      const slot = slotsFor(d.id, p.date).slots.find((s) => s.time === p.time);
      if (!slot) fail("The doctor does not work at that time.");
      if (slot.status === "booked") fail("Sorry, this slot was just taken. Please pick another time.");
      if (slot.status === "past") fail("That time has already passed.");
      if (clash(u.email, p.date, p.time)) fail("You already have another appointment at this time.");
      if (!String(p.reason || "").trim()) fail("Please write the reason for your visit.");

      const seq = read(K.seq, 10000) + 1;
      write(K.seq, seq);
      const appt = {
        id: `CE-${seq}`, userEmail: u.email,
        patientName: String(p.patientName || u.name).trim(), phone: String(p.phone || "").trim(), email: String(p.email || u.email).trim(),
        clinic: p.clinic || CLINICS[0], doctorId: d.id, doctorName: d.name, specialty: d.specialty,
        service: p.service || d.service, date: p.date, time: p.time,
        reason: String(p.reason).trim(), notes: String(p.notes || "").trim(), status: "Upcoming", createdAt: Date.now()
      };
      write(K.appts, [appt, ...appointments()]);
      return clone(appt);
    },
    async cancelAppointment(id) {
      await wait();
      const u = me();
      const list = appointments();
      const a = list.find((x) => x.id === id && x.userEmail === u.email);
      if (!a) fail("Appointment not found.");
      if (!canModify(a)) fail(`Appointments can only be changed at least ${CFG.noticeHours} hours before the visit.`);
      a.status = "Cancelled";
      write(K.appts, list);
      return clone(a);
    },
    async rescheduleAppointment(id, date, time) {
      await wait();
      const u = me();
      const list = appointments();
      const a = list.find((x) => x.id === id && x.userEmail === u.email);
      if (!a) fail("Appointment not found.");
      if (!canModify(a)) fail(`Appointments can only be changed at least ${CFG.noticeHours} hours before the visit.`);
      const slot = slotsFor(a.doctorId, date, id).slots.find((s) => s.time === time);
      if (!slot || slot.status !== "open") fail("That time is not available. Please pick another.");
      if (clash(u.email, date, time, id)) fail("You already have another appointment at this time.");
      a.date = date; a.time = time;
      write(K.appts, list);
      return clone(a);
    },

    /* Admin */
    async adminStats() {
      await wait(); adminOnly();
      const all = appointments();
      return {
        patients: read(K.users, []).filter((u) => u.role === "patient").length,
        doctors: doctorList().length,
        appointments: all.length,
        upcoming: all.filter((a) => a.status === "Upcoming").length,
        today: all.filter((a) => a.status === "Upcoming" && a.date === todayISO()).length
      };
    },
    async adminAppointments() {
      await wait(); adminOnly();
      return clone(appointments().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)));
    },
    async adminNotificationReads() {
      await wait(); adminOnly();
      const currentIds = new Set(appointments().map((appointment) => appointment.id));
      const stored = read(K.notificationReads, []);
      return clone(Array.isArray(stored) ? stored.filter((id) => currentIds.has(id)) : []);
    },
    async adminSetNotificationRead(id, isRead) {
      await wait(); adminOnly();
      if (typeof isRead !== "boolean") fail("Notification read state must be true or false.");
      const currentIds = new Set(appointments().map((appointment) => appointment.id));
      if (!currentIds.has(id)) fail("Appointment notification not found.");
      const stored = read(K.notificationReads, []);
      const readIds = new Set(Array.isArray(stored) ? stored.filter((storedId) => currentIds.has(storedId)) : []);
      if (isRead) readIds.add(id);
      else readIds.delete(id);
      write(K.notificationReads, [...readIds]);
      return clone([...readIds]);
    },
    async adminMarkAllNotificationsRead() {
      await wait(); adminOnly();
      const ids = appointments().map((appointment) => appointment.id);
      write(K.notificationReads, ids);
      return clone(ids);
    },
    async adminGetProfile() {
      await wait(); const admin = adminOnly();
      const users = read(K.users, []);
      const user = users.find((item) => item.email === admin.email);
      if (!user) fail("Administrator account not found.");
      let sessionStartedAt = read(K.sessionStartedAt, null);
      if (!sessionStartedAt) {
        sessionStartedAt = new Date().toISOString();
        write(K.sessionStartedAt, sessionStartedAt);
      }
      return clone({
        ...safeUser(user),
        department: user.department || "Clinic Administration",
        avatar: user.avatar || "default",
        sessionStartedAt,
        lastActiveAt: read(K.lastActiveAt, sessionStartedAt)
      });
    },
    async adminUpdateProfile(profile) {
      await wait(); const admin = adminOnly();
      if (!profile || typeof profile !== "object") fail("Profile details are invalid.");
      const name = String(profile.name || "").trim();
      const phone = String(profile.phone || "").trim();
      const department = String(profile.department || "").trim();
      const avatar = profile.avatar === undefined ? "default" : profile.avatar;
      if (!name || name.length > 100) fail("Display name must be between 1 and 100 characters.");
      if (phone.length > 40) fail("Phone number must be 40 characters or fewer.");
      if (!department || department.length > 80) fail("Department must be between 1 and 80 characters.");
      if (avatar !== "default" && avatar !== "initials" &&
        (typeof avatar !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(avatar) || avatar.length > 700000)) {
        fail("Choose the default portrait, initials, or a compressed JPEG image under 500 KB.");
      }
      const users = read(K.users, []);
      const user = users.find((item) => item.email === admin.email);
      if (!user) fail("Administrator account not found.");
      user.name = name;
      user.phone = phone;
      user.department = department;
      user.avatar = avatar;
      write(K.users, users);
      return clone({ ...safeUser(user), department: user.department, avatar: user.avatar });
    },
    async adminGetSettings() {
      await wait(); adminOnly();
      const stored = read(K.adminSettings, null);
      return clone({
        settings: stored ? normalizeAdminSettings(stored) : { ...DEFAULT_ADMIN_SETTINGS },
        isDefault: !stored,
        updatedAt: stored && typeof stored.updatedAt === "string" ? stored.updatedAt : null,
        mode: "Demo",
        endpoint: "Browser local storage adapter",
        endpointStatus: "Available"
      });
    },
    async adminSaveSettings(settings) {
      await wait(); adminOnly();
      const normalized = normalizeAdminSettings(settings);
      const saved = { ...normalized, updatedAt: new Date().toISOString() };
      write(K.adminSettings, saved);
      activeAdminSettings = normalized;
      CFG.bookingWindowDays = normalized.bookingWindowDays;
      CFG.noticeHours = normalized.changeNoticeHours;
      CFG.timezone = normalized.timezone;
      CFG.dateFormat = normalized.dateFormat;
      CFG.unreadAlerts = normalized.unreadAlerts;
      CFG.sameDayReminders = normalized.sameDayReminders;
      return clone({ settings: normalized, isDefault: false, updatedAt: saved.updatedAt, mode: "Demo", endpoint: "Browser local storage adapter", endpointStatus: "Available" });
    },
    async adminResetSettings() {
      await wait(); adminOnly();
      localStorage.removeItem(K.adminSettings);
      activeAdminSettings = { ...DEFAULT_ADMIN_SETTINGS };
      CFG.bookingWindowDays = DEFAULT_ADMIN_SETTINGS.bookingWindowDays;
      CFG.noticeHours = DEFAULT_ADMIN_SETTINGS.changeNoticeHours;
      CFG.timezone = DEFAULT_ADMIN_SETTINGS.timezone;
      CFG.dateFormat = DEFAULT_ADMIN_SETTINGS.dateFormat;
      CFG.unreadAlerts = DEFAULT_ADMIN_SETTINGS.unreadAlerts;
      CFG.sameDayReminders = DEFAULT_ADMIN_SETTINGS.sameDayReminders;
      return clone({ settings: { ...DEFAULT_ADMIN_SETTINGS }, isDefault: true, updatedAt: null, mode: "Demo", endpoint: "Browser local storage adapter", endpointStatus: "Available" });
    },
    async adminClearDemoSeed() {
      await wait(); adminOnly();
      const demoEmails = new Set(["demo.alex@clinicease.test", "demo.jamie@clinicease.test", "demo.taylor@clinicease.test"]);
      const current = appointments();
      const retained = current.filter((appointment) => !(
        appointment.reason === "Demo patient directory record" &&
        demoEmails.has(String(appointment.email || appointment.userEmail || "").toLowerCase())
      ));
      const removed = current.length - retained.length;
      if (removed) write(K.appts, retained);
      return { removed };
    },
    async adminExportSnapshot() {
      await wait(); adminOnly();
      const stored = read(K.adminSettings, null);
      const settings = stored ? normalizeAdminSettings(stored) : { ...DEFAULT_ADMIN_SETTINGS };
      const records = appointments();
      return clone({
        application: "ClinicEase",
        exportedAt: new Date().toISOString(),
        mode: "Demo",
        settings: { ...settings, isDefault: !stored, updatedAt: stored && typeof stored.updatedAt === "string" ? stored.updatedAt : null },
        clinicCatalog: { clinics: CLINICS, doctors: doctorList().map(({ id, name, specialty }) => ({ id, name, specialty })) },
        appointmentSummary: {
          total: records.length,
          upcoming: records.filter((appointment) => appointment.status === "Upcoming").length,
          completed: records.filter((appointment) => appointment.status === "Completed").length,
          cancelled: records.filter((appointment) => appointment.status === "Cancelled").length
        },
        privacyNote: "Patient names, contact details, appointment reasons, and notes are excluded from this snapshot."
      });
    },
    async adminSeedDemoPatients() {
      await wait(); adminOnly();
      const demoPatients = [
        { name: "Alex Morgan (Demo)", email: "demo.alex@clinicease.test", phone: "+855 12 300 001", doctorId: "d1" },
        { name: "Jamie Lee (Demo)", email: "demo.jamie@clinicease.test", phone: "+855 12 300 002", doctorId: "d2" },
        { name: "Taylor Sok (Demo)", email: "demo.taylor@clinicease.test", phone: "+855 12 300 003", doctorId: "d3" }
      ];
      const list = appointments();
      let sequence = Number(read(K.seq, 10000));
      const additions = [];
      for (const patient of demoPatients) {
        if (list.some((a) => a.email === patient.email || a.userEmail === patient.email)) continue;
        const doctor = doctorList().find((d) => d.id === patient.doctorId);
        if (!doctor) fail(`Could not find the demo doctor for ${patient.name}.`);
        let booking = null;
        for (let offset = 1; offset < CFG.bookingWindowDays && !booking; offset++) {
          const date = addDays(todayISO(), offset);
          const slot = slotsFor(patient.doctorId, date).slots.find((item) => item.status === "open");
          if (slot) booking = { date, time: slot.time };
        }
        if (!booking) fail(`Could not find an available demo booking for ${patient.name}.`);
        sequence += 1;
        additions.push({
          id: `CE-${sequence}`, userEmail: patient.email, email: patient.email, patientName: patient.name,
          phone: patient.phone, clinic: CLINICS[0], doctorId: doctor.id, doctorName: doctor.name,
          specialty: doctor.specialty, service: doctor.service, date: booking.date, time: booking.time,
          reason: "Demo patient directory record", notes: "", status: "Upcoming", createdAt: Date.now() + additions.length
        });
      }
      if (additions.length) {
        write(K.appts, [...list, ...additions]);
        write(K.seq, sequence);
      }
      return { added: additions.length };
    },
    async adminSetStatus(id, status) {
      await wait(); adminOnly();
      if (!["Upcoming", "Completed", "Cancelled"].includes(status)) fail("Unknown status.");
      const list = appointments();
      const a = list.find((x) => x.id === id);
      if (!a) fail("Appointment not found.");
      if (status === "Upcoming") {
        const r = slotsFor(a.doctorId, a.date, id).slots.find((s) => s.time === a.time);
        if (r && r.status === "booked") fail("Another patient already has this slot, so it cannot be set back to Upcoming.");
      }
      a.status = status;
      write(K.appts, list);
      return clone(a);
    },
    async getSchedule(doctorId) {
      await wait();
      const u = me();
      if (u.role !== "admin" && !(u.role === "doctor" && u.doctorId === doctorId)) fail("You cannot view this schedule.");
      const schedule = schedules()[doctorId];
      if (!schedule) fail("Schedule not found.");
      return clone(schedule);
    },
    async getDefaultSchedule(doctorId) {
      await wait(); adminOnly();
      const schedule = DEFAULT_SCHEDULES[doctorId] || GENERIC_SCHEDULE;
      return clone(schedule);
    },
    previewSlots(cfg) { return buildSlots(cfg); }, // sync, used for the live preview
    async saveSchedule(doctorId, cfg) {
      await wait(); adminOnly();
      if (!cfg.days.length) fail("Choose at least one working day.");
      if (minutesOf(cfg.start) >= minutesOf(cfg.end)) fail("End time must be after start time.");
      if ((cfg.breakStart || cfg.breakEnd) && (!cfg.breakStart || !cfg.breakEnd || minutesOf(cfg.breakStart) >= minutesOf(cfg.breakEnd))) fail("Break end must be after break start.");
      if (!buildSlots(cfg).length) fail("These settings create no slots. Check the times and duration.");
      const all = schedules();
      all[doctorId] = { ...cfg, duration: Number(cfg.duration) };
      write(K.scheds, all);
      const slots = new Set(buildSlots(all[doctorId]));
      const outside = appointments().filter((a) => a.doctorId === doctorId && a.status === "Upcoming" && a.date >= todayISO()
        && (!all[doctorId].days.includes(dayName(a.date)) || !slots.has(a.time))).length;
      return { schedule: clone(all[doctorId]), outside };
    },


    /* Patient profile */
    async updateProfile(patch) {
      await wait();
      const u = me();
      const name = String(patch.name || "").trim();
      if (!name) fail("Name cannot be empty.");
      if (!/^[0-9+ ]{8,16}$/.test(String(patch.phone || "").trim())) fail("Please enter a valid phone number.");
      const users = read(K.users, []);
      const row = users.find((x) => x.email === u.email);
      Object.assign(row, { name, phone: patch.phone.trim(), gender: patch.gender, dob: patch.dob });
      write(K.users, users);
      return safeUser(row);
    },

    /* Admin charts: counts per doctor and a 7-day outlook */
    async adminChart() {
      await wait(); adminOnly();
      const all = appointments();
      const byDoctor = doctorList().map((d) => ({
        name: d.name.replace("Dr. ", ""),
        Upcoming: all.filter((a) => a.doctorId === d.id && a.status === "Upcoming").length,
        Completed: all.filter((a) => a.doctorId === d.id && a.status === "Completed").length,
        Cancelled: all.filter((a) => a.doctorId === d.id && a.status === "Cancelled").length
      }));
      const week = Array.from({ length: 7 }, (_, i) => {
        const date = addDays(todayISO(), i);
        return { date, count: all.filter((a) => a.status === "Upcoming" && a.date === date).length };
      });
      return { byDoctor, week };
    },

    /* ---------- Admin: doctors, patients, users and roles ---------- */
    async adminAddDoctor(data) {
      await wait(); adminOnly();
      const list = doctorList();
      const doctor = readDoctorForm(data, null, list);
      let account = null;
      if (clean(data.loginEmail) || data.loginPassword) {
        account = readAccountFields({ name: doctor.name, email: data.loginEmail, password: data.loginPassword, role: "doctor", doctorId: doctor.id }, read(K.users, []));
      }
      write(K.doctors, [...list, doctor]);
      const all = schedules();
      all[doctor.id] = { ...GENERIC_SCHEDULE };
      write(K.scheds, all);
      if (account) write(K.users, [...read(K.users, []), account]);
      return clone(doctor);
    },
    async adminUpdateDoctor(id, data) {
      await wait(); adminOnly();
      const list = doctorList();
      const current = list.find((d) => d.id === id);
      if (!current) fail("Doctor not found.");
      const next = readDoctorForm(data, current, list);
      write(K.doctors, list.map((d) => (d.id === id ? next : d)));
      // keep existing bookings readable if the doctor was renamed
      write(K.appts, appointments().map((a) => (a.doctorId === id && a.status === "Upcoming"
        ? { ...a, doctorName: next.name, specialty: next.specialty } : a)));
      write(K.users, read(K.users, []).map((u) => (u.role === "doctor" && u.doctorId === id ? { ...u, name: next.name } : u)));
      return clone(next);
    },
    async adminDeleteDoctor(id) {
      await wait(); adminOnly();
      const list = doctorList();
      if (!list.some((d) => d.id === id)) fail("Doctor not found.");
      const upcoming = appointments().filter((a) => a.doctorId === id && a.status === "Upcoming").length;
      if (upcoming) fail(`This doctor has ${upcoming} upcoming appointment${upcoming === 1 ? "" : "s"}. Cancel or complete them first.`);
      write(K.doctors, list.filter((d) => d.id !== id));
      const all = schedules(); delete all[id]; write(K.scheds, all);
      write(K.users, read(K.users, []).filter((u) => !(u.role === "doctor" && u.doctorId === id)));
      return { deleted: id };
    },

    async adminPatients() {
      await wait(); adminOnly();
      return read(K.users, []).filter((u) => u.role === "patient").map(safeUser);
    },
    async adminCreatePatient(data) {
      await wait(); adminOnly();
      const u = readAccountFields({ ...data, role: "patient" }, read(K.users, []));
      write(K.users, [...read(K.users, []), u]);
      return safeUser(u);
    },
    async adminUpdatePatient(email, data) {
      await wait(); adminOnly();
      const users = read(K.users, []);
      const row = users.find((u) => u.email === normEmail(email) && u.role === "patient");
      if (!row) fail("Patient not found.");
      const name = clean(data.name);
      if (!name) fail("Patient name is required.");
      const phone = clean(data.phone);
      if (phone && !PHONE_RE.test(phone)) fail("Phone number must be 8–16 digits (you can use + and spaces).");
      Object.assign(row, { name, phone, gender: data.gender || row.gender, dob: data.dob || row.dob });
      write(K.users, users);
      return safeUser(row);
    },

    async adminUsers() {
      await wait(); adminOnly();
      return read(K.users, []).map(safeUser);
    },
    async adminCreateUser(data) {
      await wait(); adminOnly();
      const u = readAccountFields(data, read(K.users, []));
      write(K.users, [...read(K.users, []), u]);
      return safeUser(u);
    },
    async adminSetRole(email, role, doctorId = "") {
      const admin = (await wait(), adminOnly());
      const users = read(K.users, []);
      const row = users.find((u) => u.email === normEmail(email));
      if (!row) fail("User not found.");
      if (!ROLES.includes(role)) fail("Choose a valid role.");
      if (row.email === admin.email && role !== "admin") fail("You cannot remove your own admin access.");
      if (row.role === "admin" && role !== "admin" && users.filter((u) => u.role === "admin").length < 2) fail("The clinic needs at least one admin.");
      if (role === "doctor") {
        if (!doctorList().some((d) => d.id === doctorId)) fail("Link this account to a doctor profile.");
        row.doctorId = doctorId;
      } else { delete row.doctorId; }
      row.role = role;
      write(K.users, users);
      return safeUser(row);
    },
    async adminResetPassword(email, newPassword) {
      await wait(); adminOnly();
      if (String(newPassword || "").length < 6) fail("Password must be at least 6 characters.");
      const users = read(K.users, []);
      const row = users.find((u) => u.email === normEmail(email));
      if (!row) fail("User not found.");
      row.password = newPassword;
      write(K.users, users);
      return { ok: true };
    },
    async adminDeleteUser(email) {
      const admin = (await wait(), adminOnly());
      const key = normEmail(email);
      const users = read(K.users, []);
      const row = users.find((u) => u.email === key);
      if (!row) fail("User not found.");
      if (row.email === admin.email) fail("You cannot delete your own account.");
      if (row.role === "admin" && users.filter((u) => u.role === "admin").length < 2) fail("The clinic needs at least one admin.");
      const upcoming = appointments().filter((a) => a.userEmail === key && a.status === "Upcoming").length;
      if (upcoming) fail(`This person has ${upcoming} upcoming appointment${upcoming === 1 ? "" : "s"}. Cancel them first.`);
      write(K.users, users.filter((u) => u.email !== key));
      return { deleted: key };
    },

    /* Demo only: reset all demo data */
    resetDemo() { Object.values(K).forEach((k) => localStorage.removeItem(k)); }
  };

  /* ---------- Real backend mode (fetch) ----------
     Set enabled: true in js/config.js once the Node.js + Express API is running.
     Every call below is the REST route the back-end team must build — see docs/API.md.
     Calls that are not listed here keep using the local demo data. */
  function request(method, path, body) {
    const token = read(K.token, null);
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetch(BACKEND.baseUrl + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
      .catch(() => { throw new Error("Cannot reach the server. Check your connection and try again."); })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.status === 401 && token) {   // expired session: go back to the login page
          localStorage.removeItem(K.token); localStorage.removeItem(K.remoteUser);
          location.href = "login.html";
        }
        if (!res.ok) throw new Error(data.message || `Request failed (${res.status}).`);
        return data;
      });
  }
  const q = (params) => {
    const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString();
    return s ? `?${s}` : "";
  };
  const enc = encodeURIComponent;

  function buildApi(local) {
    if (!BACKEND.enabled) return local;
    const saveSession = ({ token, user }) => { write(K.token, token); write(K.remoteUser, user); return user; };
    const remote = {
      currentUser: () => read(K.remoteUser, null),
      logout() { localStorage.removeItem(K.token); localStorage.removeItem(K.remoteUser); },
      login: async (email, password) => saveSession(await request("POST", "/api/auth/login", { email, password })),
      register: async (data) => saveSession(await request("POST", "/api/auth/register", data)),

      getDoctors: () => request("GET", "/api/doctors"),
      getServices: () => request("GET", "/api/services"),
      getClinics: () => request("GET", "/api/clinics"),
      getAvailability: (doctorId, excludeId) => request("GET", `/api/doctors/${enc(doctorId)}/availability${q({ exclude: excludeId })}`),
      getSlots: (doctorId, date, excludeId) => request("GET", `/api/doctors/${enc(doctorId)}/slots${q({ date, exclude: excludeId })}`),
      nextAvailable: (doctorId) => request("GET", `/api/doctors/${enc(doctorId)}/next-available`),
      getSchedule: (doctorId) => request("GET", `/api/doctors/${enc(doctorId)}/schedule`),
      saveSchedule: (doctorId, cfg) => request("PUT", `/api/doctors/${enc(doctorId)}/schedule`, cfg),

      myAppointments: () => request("GET", "/api/appointments/mine"),
      createAppointment: (data) => request("POST", "/api/appointments", data),
      cancelAppointment: (id) => request("PUT", `/api/appointments/${enc(id)}/cancel`),
      rescheduleAppointment: (id, date, time) => request("PUT", `/api/appointments/${enc(id)}/reschedule`, { date, time }),
      updateProfile: (patch) => request("PUT", "/api/me", patch),

      doctorAppointments: () => request("GET", "/api/doctor/appointments"),
      doctorUpdateAppointment: (id, patch) => request("PUT", `/api/doctor/appointments/${enc(id)}`, patch),

      /* The admin profile page uses the logged-in account (GET/PUT /api/me). */
      adminGetProfile: async () => {
        const user = await request("GET", "/api/me");
        write(K.remoteUser, user);
        let sessionStartedAt = read(K.sessionStartedAt, null);
        if (!sessionStartedAt) { sessionStartedAt = new Date().toISOString(); write(K.sessionStartedAt, sessionStartedAt); }
        return { ...user, department: user.department || "Clinic Administration", avatar: user.avatar || "default", sessionStartedAt, lastActiveAt: read(K.lastActiveAt, sessionStartedAt) };
      },
      adminUpdateProfile: async (profile) => {
        const user = await request("PUT", "/api/me", profile);
        write(K.remoteUser, user);
        return { ...user, department: user.department || profile.department, avatar: user.avatar || profile.avatar };
      },
      /* Notification read state stays in the browser, matched against server appointment ids. */
      adminNotificationReads: async () => read(K.notificationReads, []),
      adminSetNotificationRead: async (id, isRead) => {
        const ids = new Set(read(K.notificationReads, []));
        if (isRead) ids.add(id); else ids.delete(id);
        write(K.notificationReads, [...ids]);
        return [...ids];
      },
      adminMarkAllNotificationsRead: async () => {
        const ids = (await request("GET", "/api/admin/appointments")).map((a) => a.id);
        write(K.notificationReads, ids);
        return ids;
      },
      adminStats: () => request("GET", "/api/admin/stats"),
      adminChart: () => request("GET", "/api/admin/chart"),
      adminAppointments: () => request("GET", "/api/admin/appointments"),
      adminSetStatus: (id, status) => request("PUT", `/api/admin/appointments/${enc(id)}/status`, { status }),
      adminAddDoctor: (data) => request("POST", "/api/admin/doctors", data),
      adminUpdateDoctor: (id, data) => request("PUT", `/api/admin/doctors/${enc(id)}`, data),
      adminDeleteDoctor: (id) => request("DELETE", `/api/admin/doctors/${enc(id)}`),
      adminPatients: () => request("GET", "/api/admin/patients"),
      adminCreatePatient: (data) => request("POST", "/api/admin/patients", data),
      adminUpdatePatient: (email, data) => request("PUT", `/api/admin/patients/${enc(email)}`, data),
      adminUsers: () => request("GET", "/api/admin/users"),
      adminCreateUser: (data) => request("POST", "/api/admin/users", data),
      adminSetRole: (email, role, doctorId) => request("PUT", `/api/admin/users/${enc(email)}/role`, { role, doctorId }),
      adminResetPassword: (email, password) => request("PUT", `/api/admin/users/${enc(email)}/password`, { password }),
      adminDeleteUser: (email) => request("DELETE", `/api/admin/users/${enc(email)}`)
    };
    return { ...local, ...remote, config: { ...local.config, mode: "backend" } };
  }

  return buildApi(localApi);
})();
