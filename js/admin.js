(async function () {
  if (!CE.ok) return;
  const view = $("#view");
  let doctors = await api.getDoctors();
  const STATUSES = ["Upcoming", "Completed", "Cancelled"];
  const COLORS = { Upcoming: "#16a34a", Completed: "#2563eb", Cancelled: "#ef4444" };
  const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const chartDateLabel = (iso, weekday = false) => window.CE_I18N?.formatChartDate?.(iso, weekday)
    || (weekday ? `${dayName(iso)} ${MONTH_NAMES[parseISO(iso).getMonth()]} ${parseISO(iso).getDate()}` : `${MONTH_NAMES[parseISO(iso).getMonth()]} ${parseISO(iso).getDate()}`);
  const chartMonthLabel = (month) => window.CE_I18N?.formatChartMonth?.(month) || month;
  const trendCaption = (note) => window.CE_I18N?.translateAdminTrend?.(note) || note;
  let overviewRange = "7";
  let reportRange = "7";
  let reportRows = [];
  let all = [];
  let notificationReadIds = new Set();
  let notificationFilter = "All";
  let notificationQuery = "";

  view.innerHTML = `
    <section id="view-dashboard">
      <header class="admin-hero">
        <div><span class="hero-kicker">${icon("sun", 15)} Clinic overview</span><h1>Welcome Back, Admin!</h1><p>Manage your clinic system efficiently and easily.</p></div>
        <button type="button" class="btn btn-ghost" id="csvBtn">${icon("download", 16)} Export CSV</button>
      </header>
      <div class="kpi-grid admin-kpis" id="adminKpis"></div>
      <div class="admin-row admin-middle">
        <section class="card admin-panel overview-panel">
          <div class="admin-panel-head"><div><h3>Appointment Overview</h3><p>Appointments compared with completed visits</p></div>
            <div class="range-pills" role="group" aria-label="Chart timeframe">
              <button type="button" class="active" data-range="7">7 Days</button><button type="button" data-range="30">30 Days</button><button type="button" data-range="90">3 Months</button><button type="button" data-range="365">1 Year</button>
            </div>
          </div>
          <div id="overviewChart">${loadingHTML()}</div>
        </section>
        <section class="card admin-panel quick-actions-panel">
          <div class="admin-panel-head"><div><h3>Quick Actions</h3><p>Common clinic tasks</p></div></div>
          <div class="quick-actions">
            <button type="button" data-action="book">${icon("calendar-plus", 21)}<span>Book Appointment</span></button>
            <a href="#doctors">${icon("stethoscope", 21)}<span>Manage Doctors</span></a>
            <a href="#patients">${icon("users", 21)}<span>View Patients</span></a>
            <a href="#reports">${icon("chart-no-axes-combined", 21)}<span>View Reports</span></a>
          </div>
        </section>
      </div>
      <div class="admin-row admin-bottom">
        <section class="card admin-panel recent-panel">
          <div class="admin-panel-head"><div><h3>Recent Appointments</h3><p>Latest bookings across your clinic</p></div><a class="text-link" href="#appointments">View All ${icon("arrow", 15)}</a></div>
          <div class="table-wrap recent-table-wrap"><table class="recent-table"><thead><tr><th>Patient</th><th>Doctor</th><th>Date &amp; Time</th><th>Status</th><th></th></tr></thead><tbody id="recentApptsBody"><tr><td colspan="5">${loadingHTML()}</td></tr></tbody></table></div>
        </section>
        <section class="card admin-panel top-doctors-panel">
          <div class="admin-panel-head"><div><h3>Top Doctors</h3><p>Most requested specialists</p></div><a class="text-link" href="#doctors">View All ${icon("arrow", 15)}</a></div>
          <div class="top-doctors-list" id="topDoctorsList"></div>
        </section>
      </div>
    </section>

    <section id="view-appointments" hidden>
      <div class="app-head">
        <div><h2>Manage appointments</h2><p>Search, filter and update every booking.</p></div>
        <div class="appointment-head-actions">
          <button type="button" class="btn btn-ghost" id="appointmentsCsvBtn">${icon("download", 16)} Export CSV</button>
          <button type="button" class="btn btn-primary" id="appointmentsBookBtn">${icon("calendar-plus", 16)} New Appointment</button>
        </div>
      </div>
      <div class="appointment-kpis" id="appointmentKpis"></div>
      <div class="appointment-toolbar-card">
        <div class="toolbar appointment-toolbar">
          <label class="appointment-search">${icon("search", 17)}<input type="search" id="qSearch" placeholder="Search patient name or ID..." aria-label="Search patient name or ID" /></label>
          <select id="qDoctor" aria-label="Filter by doctor"><option value="">All doctors</option>${doctors.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("")}</select>
          <label class="appointment-date-filter">${icon("calendar", 16)}<input type="date" id="qDate" aria-label="Filter by date" /></label>
          <button type="button" class="btn btn-ghost" id="qClear">${icon("x", 15)} Clear</button>
        </div>
        <div class="filters appointment-status-tabs" id="adminFilters"></div>
      </div>
      <div class="table-wrap appointment-table-wrap">
        <table class="appointment-table" id="appointmentsTable">
          <thead><tr><th>ID</th><th>Patient</th><th>Doctor</th><th>Date &amp; time</th><th>Reason</th><th>Status</th></tr></thead>
          <tbody id="adminApptsBody"></tbody>
        </table>
        <div class="appointment-empty" id="appointmentsEmpty" hidden></div>
      </div>
    </section>

    <section id="view-schedule" class="admin-schedule-view" hidden>
      <div class="app-head schedule-page-head">
        <div><span class="schedule-eyebrow">${icon("calendar-check", 14)} CLINIC OPERATIONS</span><h2>Doctor schedule</h2><p>Configure clinician availability and the appointment times patients can book.</p></div>
        <div class="schedule-active-doctor" id="scheduleActiveDoctor"></div>
      </div>
      <div class="schedule-doctor-switcher" id="docTabs" role="tablist" aria-label="Select clinician"></div>
      <div class="schedule-preset-bar">
        <div class="schedule-preset-copy"><strong>Quick presets</strong><small>Apply a starting template to the selected clinician.</small></div>
        <div class="schedule-preset-actions">
          <button type="button" class="schedule-preset-btn" id="schedulePresetWeekday">${icon("calendar", 14)} Weekday Standard</button>
          <button type="button" class="schedule-preset-btn" id="schedulePresetHalf">${icon("clock", 14)} Half Day</button>
          <button type="button" class="schedule-preset-btn" id="scheduleResetDefault">${icon("arrow", 14)} Reset Default</button>
          <button type="button" class="schedule-preset-btn copy" id="scheduleCopyAll">${icon("copy", 14)} Copy to All</button>
        </div>
      </div>
      <div class="schedule-kpi-grid" id="scheduleKpis"></div>
      <div class="schedule-workspace">
        <form class="schedule-config-card" id="scheduleForm" novalidate>
          <div class="schedule-card-heading"><span class="schedule-heading-icon">${icon("settings", 18)}</span><div><h3>Schedule configuration</h3><p>Set regular weekly working hours.</p></div><span class="schedule-draft-state" id="scheduleDraftState">Loading</span></div>
          <div class="schedule-field">
            <div class="schedule-field-heading"><label>Working days</label><span>Choose at least one day</span></div>
            <div class="schedule-day-grid" id="sDays">${WEEKDAYS.map((d) => `<label class="schedule-day-pill"><input type="checkbox" value="${d}"><span>${d}</span></label>`).join("")}</div>
          </div>
          <div class="schedule-time-grid">
            <div class="schedule-field"><label for="sStart">Start time</label><input type="time" id="sStart" required /></div>
            <div class="schedule-field"><label for="sEnd">End time</label><input type="time" id="sEnd" required /></div>
            <div class="schedule-field"><label for="sBreakStart">Break from</label><input type="time" id="sBreakStart" /></div>
            <div class="schedule-field"><label for="sBreakEnd">Break until</label><input type="time" id="sBreakEnd" /></div>
          </div>
          <div class="schedule-field schedule-duration-field"><label for="sDuration">Appointment length</label><select id="sDuration">${[15, 20, 30, 45, 60].map((m) => `<option value="${m}">${m} minutes</option>`).join("")}</select></div>
          <div class="schedule-validation" id="scheduleValidation" role="alert" hidden></div>
          <div class="schedule-form-footer">
            <button type="button" class="btn btn-ghost" id="scheduleRevert">${icon("arrow", 15)} Revert</button>
            <button type="submit" class="btn btn-primary" id="scheduleSave">${icon("check", 16)} Save schedule</button>
          </div>
        </form>
        <section class="schedule-coverage-card">
          <div class="schedule-card-heading"><span class="schedule-heading-icon teal">${icon("calendar-clock", 18)}</span><div><h3>Slots patients will see</h3><p id="scheduleSlotSummary">Loading availability…</p></div></div>
          <div class="schedule-slot-groups" id="scheduleSlotGroups"></div>
          <div class="schedule-coverage-divider"></div>
          <div class="schedule-coverage-heading"><div><h3>Weekly coverage</h3><p>Availability across the full week</p></div><span class="schedule-coverage-total" id="scheduleCoverageTotal"></span></div>
          <div class="schedule-coverage-table-wrap">
            <table class="schedule-coverage-table"><thead><tr><th>DAY</th><th>STATUS</th><th>HOURS</th><th>SLOTS</th></tr></thead><tbody id="scheduleCoverage"></tbody></table>
          </div>
          <div class="schedule-booking-note">${icon("shield", 16)}<p><strong>Existing bookings are protected.</strong> Changing a schedule never deletes appointments. If any upcoming bookings fall outside the new hours, you’ll see a warning after saving.</p></div>
        </section>
      </div>
    </section>
    <section id="view-patients" hidden>
      <header class="patient-directory-hero"><div class="patient-directory-hero-copy"><span class="patient-directory-eyebrow">${icon("users", 14)} Patient Care</span><h2>Patient directory</h2><p>One clear view of patient relationships, contact details, and care history.</p></div><div class="patient-directory-hero-actions"><button type="button" class="btn btn-ghost" id="patientExport">${icon("download", 16)} Export CSV</button><button type="button" class="btn btn-primary" id="patientAdd">${icon("plus", 16)} Add Patient</button></div></header>
      <div class="patient-directory-kpis" id="patientDirectoryKpis"></div>
      <div class="patient-directory-toolbar">
        <label class="patient-directory-search">${icon("search", 17)}<input type="search" id="patientSearch" placeholder="Search name, email or phone..." aria-label="Search patients by name, email or phone" /></label>
        <div class="patient-filter-pills" id="patientFilterPills" role="group" aria-label="Filter patients"></div>
        <label class="patient-sort-control"><span>Sort:</span><select id="patientSort" aria-label="Sort patients"><option value="name">Name A–Z</option><option value="visits">Most Visits</option><option value="latest">Latest Booking</option></select></label>
      </div>
      <section class="patient-table-card">
        <div class="patient-table-wrap" id="patientTableWrap">
          <table class="patient-table" id="patientsTable">
            <thead><tr><th>PATIENT</th><th>EMAIL</th><th>PHONE</th><th>TOTAL VISITS</th><th>LATEST BOOKING</th><th class="patient-actions-heading">ACTIONS</th></tr></thead>
            <tbody id="adminPatientsBody"></tbody>
          </table>
        </div>
        <div class="patient-empty" id="patientDirectoryEmpty" hidden></div>
      </section>
    </section>
    <section id="view-doctors" hidden>
      <div class="app-head doctor-directory-head">
        <div><span class="doctor-directory-eyebrow">${icon("stethoscope", 14)} CLINIC TEAM</span><h2>Doctor Directory</h2><p>Meet your care team and manage specialist availability.</p></div>
        <button type="button" class="btn btn-primary" id="doctorAddBtn">${icon("plus", 16)} Add Doctor</button>
      </div>
      <div class="doctor-directory-kpis" id="doctorDirectoryKpis"></div>
      <div class="doctor-directory-toolbar">
        <label class="doctor-directory-search">${icon("search", 17)}<input type="search" id="doctorSearch" placeholder="Search doctors or specialties..." aria-label="Search doctors or specialties" /></label>
        <div class="doctor-specialty-pills" id="doctorSpecialtyFilters" role="group" aria-label="Filter by specialty"></div>
        <button type="button" class="btn btn-ghost" id="doctorFilterClear">${icon("x", 15)} Clear</button>
      </div>
      <div class="extra-grid" id="adminDoctorsGrid"></div>
      <p class="doctor-directory-footnote">Add, edit or remove doctors here. Use Manage Schedule to review and update working hours.</p>
    </section>
    <section id="view-reports" class="admin-reports-view" hidden>
      <header class="report-hero"><div class="report-hero-copy"><span class="report-eyebrow">${icon("chart-no-axes-combined", 14)} Clinic Insights</span><h2>Reports &amp; Analytics</h2><p>Insights and statistics about your clinic performance</p></div><span class="report-hero-brand" role="img" aria-label="ClinicEase clinic illustration"></span></header>
      <div class="reports-kpi-grid" id="reportKpis"></div>
      <div class="report-chart-grid">
        <section class="report-chart-card report-trend-card">
          <div class="report-card-heading"><div class="report-heading-title"><span class="report-heading-icon blue">${icon("chart-no-axes-combined", 17)}</span><div><h3>Appointment Overview</h3><p>Bookings, completions, and cancellations over time</p></div></div><div class="report-timeframe-pills" id="reportTimeframes" role="group" aria-label="Chart timeframe">${[["7","7 Days"],["30","30 Days"],["90","3 Months"],["365","1 Year"]].map(([range,label]) => `<button type="button" data-report-range="${range}" class="${range === reportRange ? "active" : ""}">${label}</button>`).join("")}</div></div>
          <div id="reportTrendChart"></div>
          <div class="report-chart-legend"><span><i class="booking"></i>Booking</span><span><i class="completed"></i>Completed</span><span><i class="cancelled"></i>Cancelled</span></div>
        </section>
        <section class="report-chart-card report-status-card"><div class="report-card-heading"><div class="report-heading-title"><span class="report-heading-icon teal">${icon("chart", 17)}</span><div><h3>Appointment Status</h3><p>Distribution across all appointments</p></div></div></div><div id="reportStatusChart"></div></section>
      </div>
      <div class="report-bottom-grid">
        <section class="report-chart-card report-upcoming-card"><div class="report-card-heading"><div class="report-heading-title"><span class="report-heading-icon blue">${icon("calendar-clock", 17)}</span><h3>Upcoming Appointments</h3></div><a class="report-view-all" href="#appointments">View All ${icon("arrow-up-right", 14)}</a></div><div class="report-table-wrap"><table class="report-upcoming-table"><thead><tr><th>Patient</th><th>Doctor</th><th>Date &amp; Time</th><th>Status</th><th>Action</th></tr></thead><tbody id="reportUpcomingRows"></tbody></table></div></section>
        <section class="report-chart-card report-activity-card"><div class="report-card-heading"><div class="report-heading-title"><span class="report-heading-icon amber">${icon("clock", 17)}</span><h3>Recent Activities</h3></div><a class="report-view-all" href="#notifications">View All ${icon("arrow-up-right", 14)}</a></div><div class="report-activity-feed" id="reportActivityFeed"></div></section>
      </div>
    </section>
    <section id="view-notifications" class="admin-notifications-view" hidden>
      <header class="app-head notification-page-head">
        <div><span class="notification-eyebrow">${icon("bell", 14)} CARE OPERATIONS</span><h2>Notifications</h2><p>Appointment updates and visits that may need your attention.</p></div>
        <div class="notification-head-actions">
          <button type="button" class="btn btn-ghost" id="notificationRefresh">${icon("arrow", 15)} Refresh</button>
          <button type="button" class="btn btn-primary" id="notificationMarkAll">${icon("check-circle", 15)} Mark all read</button>
        </div>
      </header>
      <div class="notification-kpi-grid" id="notificationKpis"></div>
      <div class="notification-workspace">
        <section class="notification-feed-card">
          <div class="notification-toolbar">
            <label class="notification-search">${icon("search", 17)}<input type="search" id="notificationSearch" placeholder="Search patient, doctor or date..." aria-label="Search notifications by patient, doctor or date" /></label>
            <div class="notification-filter-tabs" id="notificationFilters" role="group" aria-label="Filter notifications"></div>
          </div>
          <div class="notification-feed-heading"><div><h3>Appointment activity</h3><p>Updates from your clinic bookings</p></div><span class="notification-feed-total" id="notificationFeedTotal"></span></div>
          <div class="notification-feed" id="notificationsList"></div>
        </section>
        <aside class="notification-side-stack">
          <section class="notification-summary-card">
            <div class="notification-side-heading"><span class="notification-side-icon">${icon("chart-no-axes-combined", 17)}</span><div><h3>Quick summary</h3><p>Current appointment activity</p></div></div>
            <div id="notificationSummary"></div>
            <div class="notification-clinicians-heading"><strong>By clinician</strong><span>Bookings</span></div>
            <div class="notification-clinician-list" id="notificationClinicians"></div>
          </section>
          <section class="notification-tips-card">
            <span class="notification-tip-icon">${icon("alert", 18)}</span><div><h3>Attention tips</h3><p id="notificationAttentionTips"></p></div>
          </section>
        </aside>
      </div>
    </section>
    <section id="view-settings" class="admin-settings-view" hidden>
      <header class="app-head settings-page-head">
        <div><span class="settings-eyebrow">${icon("settings", 14)} CLINIC CONFIGURATION</span><h2>Settings</h2><p>Manage booking rules, clinic preferences and local demo utilities.</p></div>
        <div class="settings-head-actions">
          <span class="settings-mode-badge" id="settingsModeBadge"></span>
          <button type="button" class="btn btn-ghost" id="settingsReset">${icon("arrow", 15)} Reset to Defaults</button>
          <button type="submit" class="btn btn-primary" id="settingsSave" form="settingsForm">${icon("check", 15)} Save Settings</button>
        </div>
      </header>
      <div class="settings-status-grid" id="settingsStatusGrid"></div>
      <form class="settings-workspace" id="settingsForm">
        <section class="settings-card settings-policy-card">
          <div class="settings-card-heading"><span class="settings-card-icon blue">${icon("calendar-clock", 17)}</span><div><h3>Booking &amp; clinic policies</h3><p>Configure booking limits and clinic display preferences.</p></div></div>
          <div class="settings-policy-fields">
            <label class="settings-field"><span>Booking window <small>Days patients can book ahead</small></span><span class="settings-input-suffix"><input id="settingsBookingWindow" type="number" min="1" max="365" step="1" required /><b>days</b></span></label>
            <label class="settings-field"><span>Patient change notice <small>Minimum notice before a visit</small></span><span class="settings-input-suffix"><input id="settingsChangeNotice" type="number" min="0" max="168" step="1" required /><b>hours</b></span></label>
            <label class="settings-field"><span>Clinic timezone <small>Appointment times use this clinic timezone</small></span><select id="settingsTimezone"><option value="Asia/Phnom_Penh">Phnom Penh · UTC+07:00</option><option value="Asia/Bangkok">Bangkok · UTC+07:00</option><option value="UTC">Coordinated Universal Time · UTC</option></select></label>
            <label class="settings-field"><span>Date display format <small>Preferred date format for clinic views</small></span><select id="settingsDateFormat"><option value="weekday">Fri, 18 Dec 2026</option><option value="day-month">18/12/2026</option><option value="month-day">Dec 18, 2026</option></select></label>
          </div>
          <div class="settings-divider"></div>
          <div class="settings-toggle-list">
            <label class="settings-toggle-row"><span><strong>Require phone verification</strong><small>Preference saved; a verification provider is not connected in demo mode.</small></span><input id="settingsPhoneVerification" type="checkbox" role="switch" /><i></i></label>
            <label class="settings-toggle-row"><span><strong>Allow weekend requests</strong><small>Enable booking requests on Saturday and Sunday.</small></span><input id="settingsWeekendRequests" type="checkbox" role="switch" /><i></i></label>
            <label class="settings-toggle-row"><span><strong>Auto-highlight conflict warnings</strong><small>Keep schedule conflict warnings visible during clinic operations.</small></span><input id="settingsConflictWarnings" type="checkbox" role="switch" /><i></i></label>
          </div>
        </section>
        <div class="settings-right-column">
          <section class="settings-card settings-api-card">
            <div class="settings-card-heading"><span class="settings-card-icon teal">${icon("settings", 17)}</span><div><h3>API configuration</h3><p>Current connection and data mode.</p></div><span class="settings-api-status" id="settingsApiStatus"></span></div>
            <div class="settings-api-details"><span>API mode</span><strong id="settingsApiMode">Demo</strong><span>Data adapter</span><strong id="settingsApiEndpoint"></strong></div>
            <p class="settings-readonly-note">${icon("shield", 14)} Server endpoints and credentials are server-managed and read-only here. This local demo uses browser storage.</p>
          </section>
          <section class="settings-card settings-preferences-card">
            <div class="settings-card-heading"><span class="settings-card-icon purple">${icon("bell", 17)}</span><div><h3>Notification &amp; badge preferences</h3><p>Choose which local reminders are enabled.</p></div></div>
            <div class="settings-toggle-list compact">
              <label class="settings-toggle-row"><span><strong>Unread alert badges</strong><small>Show unread counts in the admin navigation.</small></span><input id="settingsUnreadAlerts" type="checkbox" role="switch" /><i></i></label>
              <label class="settings-toggle-row"><span><strong>Same-day reminders</strong><small>Enable same-day reminder preference for clinic views.</small></span><input id="settingsSameDayReminders" type="checkbox" role="switch" /><i></i></label>
            </div>
          </section>
          <section class="settings-card settings-utilities-card">
            <div class="settings-card-heading"><span class="settings-card-icon amber">${icon("inbox", 17)}</span><div><h3>Demo data &amp; cache</h3><p>Safe utilities for this browser-based demo.</p></div></div>
            <div class="settings-demo-info"><strong>Optional demo-patient seed</strong><p>Clear only the three extra sample bookings added by “Seed Demo Patients”. Original sample bookings and accounts are left untouched.</p></div>
            <div class="settings-utility-actions"><button type="button" class="btn btn-ghost" id="settingsClearDemoSeed">${icon("x", 14)} Clear demo seed</button><button type="button" class="btn btn-ghost" id="settingsExportSnapshot">${icon("download", 14)} Export JSON snapshot</button></div>
            <p class="settings-privacy-note">The snapshot includes settings, clinic catalog and appointment totals only; patient names, contact details and visit notes are excluded.</p>
          </section>
        </div>
        <div class="settings-form-footer"><span id="settingsSaveStatus" role="status">Loading settings…</span><button type="submit" class="btn btn-primary" id="settingsSaveFooter">${icon("check", 15)} Save Settings</button></div>
      </form>
    </section>
    <section id="view-users" hidden><div id="adminUsers"></div></section>
    <section id="view-profile" class="admin-profile-view" hidden><div id="adminProfile"></div></section>`;

  if (window.CE_I18N) window.CE_I18N.refresh(view);

  function showView() {
    const allowed = ["dashboard","appointments","schedule","patients","doctors","reports","notifications","settings","users","profile"];
    const requested = location.hash.replace("#","");
    const raw = requested === "schedules" ? "schedule" : requested;
    const v = allowed.includes(raw) ? raw : "dashboard";
    allowed.forEach(key => { const section = $("#view-"+key); if(section) section.hidden = key !== v; });
    $$("#sidebar .side-link").forEach((l) => l.classList.toggle("active", l.dataset.key === v));
    if(v === "patients") renderPatients();
    if(v === "doctors") renderDoctors();
    if(v === "reports") renderReports();
    if(v === "notifications") renderNotifications();
    if(v === "settings") renderSettings();
    if(v === "users") CEManage.renderUsers($("#adminUsers"));
    if(v === "profile") renderProfile();
    window.scrollTo(0, 0);
  }
  async function renderPatients() {
    const table = $("#patientsTable");
    const empty = $("#patientDirectoryEmpty");
    $("#adminPatientsBody").innerHTML = `<tr><td colspan="6">${loadingHTML()}</td></tr>`;
    table.hidden = false;
    empty.hidden = true;
    try {
      const rows = await api.adminAppointments();
      const groups = new Map();
      rows.forEach((appointment) => {
        const email = appointment.email || appointment.userEmail || "";
        const name = appointment.patientName || "Patient";
        const key = email.toLowerCase() || `name:${name.toLowerCase()}`;
        if (!groups.has(key)) {
          groups.set(key, { key, name, email: email || "—", phone: appointment.phone || "—", appointments: [], latest: appointment });
        }
        const patient = groups.get(key);
        patient.appointments.push(appointment);
        if (!patient.phone || patient.phone === "—") patient.phone = appointment.phone || "—";
        if ((appointment.date + appointment.time) > (patient.latest.date + patient.latest.time)) patient.latest = appointment;
      });
      
      const accounts = await api.adminPatients().catch(() => []);
      accounts.forEach((account) => {
        const key = account.email.toLowerCase();
        if (!groups.has(key)) groups.set(key, { key, name: account.name, email: account.email, phone: account.phone || "—", appointments: [], latest: { date: "", time: "", status: "Upcoming", none: true } });
        groups.get(key).account = account;
      });
      const patients = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
      patients.forEach((patient, index) => { patient.patientId = `PT-${String(1001 + index).padStart(4, "0")}`; });
      const hasUpcoming = (patient) => patient.appointments.some((a) => a.status === "Upcoming" && a.date >= todayISO());
      const returningCount = patients.filter((patient) => patient.appointments.length > 1).length;
      const upcomingVisits = rows.filter((appointment) => appointment.status === "Upcoming" && appointment.date >= todayISO()).length;
      const completedVisits = rows.filter((appointment) => appointment.status === "Completed").length;
      $("#patientDirectoryKpis").innerHTML = [
        [icon("users", 18), "Total Patients", patients.length, "blue"],
        [icon("user", 18), "Returning Patients", returningCount, "teal"],
        [icon("calendar-clock", 18), "Upcoming Visits", upcomingVisits, "purple"],
        [icon("check-circle", 18), "Completed Visits", completedVisits, "green"]
      ].map(([ico, label, count, tone]) => `<article class="patient-directory-kpi ${tone}"><span>${ico}</span><div><small>${label}</small><b>${count}</b></div></article>`).join("");

      const filters = [
        { key: "all", label: "All", count: patients.length },
        { key: "returning", label: "Returning", count: returningCount },
        { key: "first", label: "First Visit", count: patients.filter((patient) => patient.appointments.length === 1).length },
        { key: "upcoming", label: "Upcoming Booking", count: patients.filter(hasUpcoming).length }
      ];
      const filterHost = $("#patientFilterPills");
      filterHost.innerHTML = filters.map((filter, index) => `<button type="button" class="patient-filter-pill ${index === 0 ? "active" : ""}" data-patient-filter="${filter.key}">${filter.label}<span>${filter.count}</span></button>`).join("");
      let activeFilter = "all";
      const searchInput = $("#patientSearch");
      searchInput.value = "";
      const sortInput = $("#patientSort");
      const statusLabel = (status) => STATUSES.includes(status) ? status : "Upcoming";
      let visiblePatients = patients;

      function renderRows() {
        const search = searchInput.value.trim().toLowerCase();
        const visible = patients.filter((patient) => {
          const matchesFilter = activeFilter === "all" ||
            (activeFilter === "returning" && patient.appointments.length > 1) ||
            (activeFilter === "first" && patient.appointments.length === 1) ||
            (activeFilter === "upcoming" && hasUpcoming(patient));
          const matchesSearch = !search || `${patient.name} ${patient.email} ${patient.phone}`.toLowerCase().includes(search);
          return matchesFilter && matchesSearch;
        });
        const dateKey = (patient) => patient.latest.date + patient.latest.time;
        visible.sort((a, b) => sortInput.value === "visits" ? b.appointments.length - a.appointments.length || a.name.localeCompare(b.name)
          : sortInput.value === "latest" ? dateKey(b).localeCompare(dateKey(a)) || a.name.localeCompare(b.name)
            : a.name.localeCompare(b.name));
        visiblePatients = visible;
        $("#patientExport").disabled = visible.length === 0;
        table.hidden = visible.length === 0;
        empty.hidden = visible.length > 0;
        if (!visible.length) {
          empty.innerHTML = patients.length
            ? `<div class="patient-empty-icon">${icon("search", 23)}</div><h3>No matching patients</h3><p>Try a different search or filter, or clear your filters to see the full directory.</p><button type="button" class="btn btn-ghost" data-patient-clear>${icon("x", 15)} Clear filters</button>`
            : `<div class="patient-empty-icon">${icon("users", 25)}</div><h3>No patient records yet</h3><p>Patient profiles appear here when appointments are booked. You can add safe sample bookings to preview the directory.</p><div class="patient-empty-actions"><a class="btn btn-ghost" href="#appointments">${icon("calendar-clock", 15)} Manage Appointments</a><button type="button" class="btn btn-primary" id="patientSeedDemo">${icon("plus", 15)} Seed Demo Patients</button></div><small class="patient-demo-note">Demo data only · adds sample bookings and never replaces existing records.</small>`;
          const clear = $("[data-patient-clear]", empty);
          if (clear) clear.onclick = () => {
            searchInput.value = "";
            activeFilter = "all";
            $$(".patient-filter-pill", filterHost).forEach((button, index) => button.classList.toggle("active", index === 0));
            renderRows();
          };
          const seed = $("#patientSeedDemo", empty);
          if (seed && api.config.mode === "backend") { seed.hidden = true; const note = $(".patient-demo-note", empty); if (note) note.hidden = true; }
          if (seed) seed.onclick = async () => {
            seed.disabled = true;
            try {
              const result = await api.adminSeedDemoPatients();
              toast(result.added ? `Added ${result.added} demo patient records.` : "Demo patient records already exist.", result.added ? "success" : "info");
              await renderPatients();
            } catch (error) {
              seed.disabled = false;
              toast(error.message || "Could not add demo patient records.", "error");
            }
          };
          return;
        }
        $("#adminPatientsBody").innerHTML = visible.map((patient, index) => {
          const latest = patient.latest;
          const status = statusLabel(latest.status);
          return `<tr>
            <td><span class="patient-directory-name"><i class="patient-directory-avatar tone-${Math.abs([...patient.key].reduce((sum, char) => sum + char.charCodeAt(0), 0)) % 4}">${esc(initials(patient.name))}</i><span class="patient-directory-name-copy"><strong>${esc(patient.name)}</strong><small>${esc(patient.patientId)}</small></span></span></td>
            <td><span class="patient-contact"><span class="ic">${icon("mail", 14)}</span>${esc(patient.email)}</span></td>
            <td><span class="patient-contact"><span class="ic">${icon("phone", 14)}</span>${esc(patient.phone)}</span></td>
            <td><span class="patient-visit-count">${patient.appointments.length} ${patient.appointments.length === 1 ? "visit" : "visits"}</span></td>
            <td>${latest.none ? `<span class="patient-latest-booking"><strong>No bookings yet</strong></span>` : `<span class="patient-latest-booking"><strong>${esc(fmtDate(latest.date))}</strong><small class="patient-booking-status status-${status.toLowerCase()}">${esc(status)}</small></span>`}</td>
            <td class="patient-actions-cell">${patient.account ? `<button type="button" class="patient-history-button" data-patient-edit="${esc(patient.key)}">${icon("edit", 14)} Edit</button>` : ""}<button type="button" class="patient-history-button" data-patient-history="${esc(patient.key)}">${icon("clock", 14)} View History</button><button type="button" class="patient-quick-action" data-patient-contact="${esc(patient.key)}" aria-label="Copy phone number" title="Copy phone number">${icon("copy", 14)}</button></td>
          </tr>`;
        }).join("");
        $$("[data-patient-history]", $("#adminPatientsBody")).forEach((button) => {
          button.onclick = () => {
            const patient = patients.find((item) => item.key === button.dataset.patientHistory);
            if (!patient) return;
            const history = [...patient.appointments].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
            const upcomingCount = patient.appointments.filter((a) => a.status === "Upcoming" && a.date >= todayISO()).length;
            const completedCount = patient.appointments.filter((a) => a.status === "Completed").length;
            const body = document.createElement("div");
            body.className = "patient-history-modal";
            body.innerHTML = `<header class="patient-history-profile"><i class="patient-directory-avatar tone-${Math.abs([...patient.key].reduce((sum, char) => sum + char.charCodeAt(0), 0)) % 4}">${esc(initials(patient.name))}</i><div><span class="patient-history-kicker">${esc(patient.patientId)}</span><span class="patient-history-record-label">Patient record</span><h2>${esc(patient.name)}</h2><span>${icon("mail", 14)} ${esc(patient.email)}</span><span>${icon("phone", 14)} ${esc(patient.phone)}</span></div></header>
              <div class="patient-history-kpis"><article><small>Total Visits</small><strong>${patient.appointments.length}</strong></article><article><small>Upcoming</small><strong>${upcomingCount}</strong></article><article><small>Completed</small><strong>${completedCount}</strong></article></div>
              <section class="patient-history-section"><div class="patient-history-heading"><span>${icon("calendar-clock", 17)}</span><div><h3>Appointment Timeline</h3><p>Chronological care history</p></div></div><div class="patient-history-list">${history.map((appointment) => { const status = statusLabel(appointment.status); return `<article class="patient-history-item"><i class="patient-history-dot"></i><div class="patient-history-item-copy"><strong>${esc(appointment.doctorName || "Clinic team")}</strong><small>${esc(appointment.service || appointment.specialty || "Consultation")} · ${esc(fmtTime(appointment.time))}</small><p>${esc(appointment.reason || "Consultation")}</p></div><div class="patient-history-date"><span>${esc(fmtDate(appointment.date))}</span><small class="patient-booking-status status-${status.toLowerCase()}">${esc(status)}</small></div></article>`; }).join("")}</div></section>`;
            openModal({ title: `${patient.name} · Visit History`, body, wide: true });
          };
        });
        $$("[data-patient-edit]", $("#adminPatientsBody")).forEach((button) => {
          button.onclick = () => {
            const patient = patients.find((item) => item.key === button.dataset.patientEdit);
            if (patient && patient.account) CEManage.patientForm({ patient: patient.account, onSaved: renderPatients });
          };
        });
        $$("[data-patient-contact]", $("#adminPatientsBody")).forEach((button) => {
          button.onclick = async () => {
            const patient = patients.find((item) => item.key === button.dataset.patientContact);
            if (!patient) return;
            try { await navigator.clipboard.writeText(patient.phone); toast("Phone number copied.", "success"); }
            catch { toast(patient.phone, "info"); }
          };
        });
      }

      filterHost.querySelectorAll(".patient-filter-pill").forEach((button) => {
        button.onclick = () => {
          activeFilter = button.dataset.patientFilter;
          filterHost.querySelectorAll(".patient-filter-pill").forEach((pill) => pill.classList.toggle("active", pill === button));
          renderRows();
        };
      });
      searchInput.oninput = renderRows;
      sortInput.onchange = renderRows;
      $("#patientExport").onclick = () => {
        if (!visiblePatients.length) return;
        const csv = makeCSV(["Patient ID", "Patient", "Email", "Phone", "Total Visits", "Latest Booking", "Latest Status"], visiblePatients.map((patient) => [patient.patientId, patient.name, patient.email, patient.phone, patient.appointments.length, `${patient.latest.date} ${patient.latest.time}`, statusLabel(patient.latest.status)]));
        downloadFile(`clinicease-patients-${todayISO()}.csv`, "\ufeff" + csv, "text/csv");
      };
      $("#patientAdd").onclick = () => CEManage.patientForm({ onSaved: renderPatients });
      renderRows();
    } catch (error) {
      toast(error.message || "Could not load patient records.", "error");
      table.hidden = true;
      empty.hidden = false;
      empty.innerHTML = `<div class="patient-empty-icon">${icon("alert", 23)}</div><h3>Unable to load patients</h3><p>${esc(error.message || "Please try again later.")}</p>`;
    }
  }
  function renderDoctorCards() {
    const search = $("#doctorSearch").value.trim().toLowerCase();
    const activeFilter = $("#doctorSpecialtyFilters .active");
    const specialty = activeFilter ? activeFilter.dataset.specialty : "";
    const filtered = directoryDoctors.filter((doctor) =>
      (!specialty || doctor.specialty === specialty) &&
      (!search || `${doctor.name} ${doctor.specialty} ${doctor.qualification} ${doctor.bio}`.toLowerCase().includes(search)));
    $("#adminDoctorsGrid").innerHTML = filtered.length ? filtered.map((d) => {
      const schedule = d.schedule;
      const accepting = !!(schedule && schedule.days && schedule.days.length);
      const days = schedule ? formatDoctorDays(schedule.days) : "Availability unavailable";
      const hours = schedule ? `${fmtTime(schedule.start)} – ${fmtTime(schedule.end)}` : "";
      return `
        <article class="card doctor-card admin-doctor-card">
          <div class="doctor-image-frame">
            ${photoHTML(d.name, d.photo, "doctor-large")}
            <span class="doctor-photo-status ${accepting ? "" : "unavailable"}"><i></i>${accepting ? "Accepting Patients" : "Unavailable"}</span>
          </div>
          <div class="doctor-card-content">
            <span class="pill admin-doctor-specialty doctor-specialty-${esc(d.id)}">${esc(d.specialty)}</span>
            <h3>${esc(d.name)}</h3>
            <p class="doctor-qualification">${esc(d.qualification)}</p>
            <p class="admin-doctor-bio">${esc(d.bio)}</p>
            <div class="doctor-meta admin-doctor-meta">
              <span>${icon("briefcase-medical", 15)}${esc(d.years)} years experience</span>
              <span>${icon("languages", 15)}${esc(d.languages)}</span>
              <span>${icon("calendar-check", 15)}${esc(days)}${hours ? ` <i>·</i> ${esc(hours)}` : ""}</span>
              <span class="doctor-consultation"><span>${icon("calendar", 15)}$${esc(d.fee)} / visit</span><span class="doctor-rating">${icon("star", 14)} ${esc(d.rating)} <small>(${esc(d.reviewCount)} reviews)</small></span></span>
            </div>
            <div class="admin-doctor-actions">
              <button type="button" class="btn btn-ghost btn-sm" data-doctor-view="${esc(d.id)}">${icon("eye", 15)} View Profile</button>
              <button type="button" class="btn btn-primary btn-sm" data-doctor-schedule="${esc(d.id)}">${icon("calendar-clock", 15)} Manage Schedule</button>
              <button type="button" class="btn btn-ghost btn-sm" data-doctor-edit="${esc(d.id)}">${icon("edit", 15)} Edit</button>
              <button type="button" class="btn btn-danger btn-sm" data-doctor-remove="${esc(d.id)}">${icon("x", 15)} Remove</button>
            </div>
          </div>
        </article>`;
    }).join("") : emptyState("search", "No doctors found", "Try changing the search or specialty filter.");

    $$("[data-doctor-view]", $("#adminDoctorsGrid")).forEach((button) => {
      button.onclick = () => {
        const doctor = directoryDoctors.find((item) => item.id === button.dataset.doctorView);
        if (!doctor) return;
        const scheduleLabel = doctor.schedule && doctor.schedule.days.length
          ? `${formatDoctorDays(doctor.schedule.days)} · ${fmtTime(doctor.schedule.start)} – ${fmtTime(doctor.schedule.end)}` : "Schedule unavailable";
        const list = (items) => items.map((item) => `<li>${esc(item)}</li>`).join("");
        const body = document.createElement("div");
        body.className = "doctor-profile-detail";
        body.innerHTML = `<div class="doctor-profile-banner">
            <div class="doctor-profile-avatar">${photoHTML(doctor.name, doctor.photo, "doctor-modal-photo")}</div>
            <div class="doctor-profile-heading"><span class="pill">${esc(doctor.specialty)}</span><h2>${esc(doctor.name)}</h2><strong>${esc(doctor.qualification)}</strong><div class="doctor-profile-status"><span class="doctor-profile-rating">★ ${esc(doctor.rating)} <small>(${esc(doctor.reviewCount)} reviews)</small></span><span class="doctor-profile-availability ${doctor.schedule && doctor.schedule.days.length ? "available" : "unavailable"}">${doctor.schedule && doctor.schedule.days.length ? "Accepting Patients" : "Unavailable"}</span></div></div>
          </div>
          <div class="doctor-profile-kpis"><article><small>Experience</small><strong>${esc(doctor.experienceYears)} years</strong></article><article><small>Fee/Visit</small><strong>$${esc(doctor.consultationFee)}</strong></article><article><small>Languages</small><strong>${esc(doctor.languages)}</strong></article><article><small>Room/Schedule</small><strong>${esc(doctor.room)}<br>${esc(scheduleLabel)}</strong></article></div>
          <div class="doctor-profile-columns">
            <section class="doctor-profile-section"><h3>Skills</h3><div class="doctor-profile-tags">${doctor.skills.map((skill) => `<span>${esc(skill)}</span>`).join("")}</div></section>
            <section class="doctor-profile-section"><h3>Education</h3><ol class="doctor-profile-list timeline">${list(doctor.education)}</ol></section>
            <section class="doctor-profile-section"><h3>Experience</h3><p>${esc(doctor.experienceSummary)}</p></section>
            <section class="doctor-profile-section"><h3>Certifications</h3><ul class="doctor-profile-list">${list(doctor.certifications)}</ul></section>
            <section class="doctor-profile-section doctor-profile-highlights"><h3>Care Highlights</h3><ul class="doctor-profile-list">${list(doctor.highlights)}</ul></section>
          </div>
          <div class="doctor-profile-actions"><button type="button" class="btn btn-ghost" data-profile-close>Close</button><button type="button" class="btn btn-primary" data-profile-schedule>Manage Schedule</button></div>`;
        const modal = openModal({ title: doctor.name, body, wide: true });
        $("[data-profile-close]", body).onclick = modal.close;
        $("[data-profile-schedule]", body).onclick = () => {
          modal.close(); docId = doctor.id; renderTabs(); location.hash = "schedule"; loadSchedule();
        };
      };
    });
    $$("[data-doctor-edit]", $("#adminDoctorsGrid")).forEach((button) => {
      button.onclick = () => CEManage.doctorForm({ doctor: directoryDoctors.find((item) => item.id === button.dataset.doctorEdit), onSaved: reloadDoctors });
    });
    $$("[data-doctor-remove]", $("#adminDoctorsGrid")).forEach((button) => {
      button.onclick = () => CEManage.deleteDoctor(directoryDoctors.find((item) => item.id === button.dataset.doctorRemove), reloadDoctors);
    });
    $$("[data-doctor-schedule]", $("#adminDoctorsGrid")).forEach((button) => {
      button.onclick = () => {
        docId = button.dataset.doctorSchedule;
        renderTabs();
        location.hash = "schedule";
        loadSchedule();
      };
    });

  }

  let directoryDoctors = [];
  function formatDoctorDays(days) {
    if (!days || !days.length) return "No availability";
    const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const ordered = week.filter((day) => days.includes(day));
    const indexes = ordered.map((day) => week.indexOf(day));
    if (ordered.length > 1 && indexes.every((index, i) => i === 0 || index === indexes[i - 1] + 1)) {
      return `${ordered[0]} – ${ordered[ordered.length - 1]}`;
    }
    return ordered.join(" · ");
  }

  async function reloadDoctors() {
    doctors = await api.getDoctors();
    if (!doctors.some((item) => item.id === docId)) docId = doctors[0] ? doctors[0].id : null;
    if (typeof renderTabs === "function") renderTabs();
    await renderDoctors();
  }
  async function renderDoctors() {
    const scheduleResults = await Promise.all(doctors.map(async (doctor) => {
      try {
        return { schedule: await api.getSchedule(doctor.id) };
      } catch (error) {
        return { error: error.message || "Schedule unavailable." };
      }
    }));
    const scheduleError = scheduleResults.find((result) => result.error);
    if (scheduleError) toast(`Some doctor schedules could not be loaded: ${scheduleError.error}`, "error");
    directoryDoctors = doctors.map((doctor, index) => ({ ...doctor, schedule: scheduleResults[index].schedule || null }));
    const availableCount = directoryDoctors.filter((doctor) => doctor.schedule && doctor.schedule.days.length).length;
    const departmentCount = new Set(doctors.map((doctor) => doctor.specialty)).size;
    $("#doctorDirectoryKpis").innerHTML = [
      [icon("users", 18), "Total Specialists", doctors.length, "blue"],
      [icon("check-circle", 18), "Active / Available", availableCount, "green"],
      [icon("briefcase-medical", 18), "Departments", departmentCount, "purple"]
    ].map(([ico, label, value, tone]) => `<article class="doctor-directory-kpi ${tone}"><span>${ico}</span><div><small>${label}</small><b>${value}</b></div></article>`).join("");
    $("#doctorSpecialtyFilters").innerHTML = `<button type="button" class="doctor-specialty-filter active" data-specialty="">All Specialties</button>${[...new Set(doctors.map((doctor) => doctor.specialty))].map((item) => `<button type="button" class="doctor-specialty-filter" data-specialty="${esc(item)}">${esc(item)}</button>`).join("")}`;
    $$(".doctor-specialty-filter", $("#doctorSpecialtyFilters")).forEach((button) => {
      button.onclick = () => {
        $$(".doctor-specialty-filter", $("#doctorSpecialtyFilters")).forEach((item) => item.classList.toggle("active", item === button));
        renderDoctorCards();
      };
    });
    $("#doctorSearch").oninput = renderDoctorCards;
    $("#doctorFilterClear").onclick = () => {
      $("#doctorSearch").value = "";
      $$(".doctor-specialty-filter", $("#doctorSpecialtyFilters")).forEach((button, index) => button.classList.toggle("active", index === 0));
      renderDoctorCards();
    };
    $("#doctorAddBtn").onclick = () => CEManage.doctorForm({ onSaved: reloadDoctors });
    renderDoctorCards();
  }
  function notificationFilterMatches(appointment, filter, today = todayISO()) {
    if (filter === "Unread") return !notificationReadIds.has(appointment.id);
    if (filter === "Today") return appointment.date === today;
    if (filter === "Upcoming") return appointment.status === "Upcoming" && appointment.date > today;
    if (filter === "Confirmed") return appointment.status === "Upcoming";
    if (filter === "Cancelled") return appointment.status === "Cancelled";
    return true;
  }

  function paintNotifications() {
    const today = todayISO();
    const unreadCount = all.filter((appointment) => !notificationReadIds.has(appointment.id)).length;
    const todayVisits = all.filter((appointment) => appointment.date === today && appointment.status !== "Cancelled").length;
    const confirmedCount = all.filter((appointment) => appointment.status === "Upcoming").length;
    const kpis = [
      ["bell", "Total Alerts", all.length, "all appointment updates", "blue"],
      ["bell", "Unread", unreadCount, "need your attention", "teal"],
      ["calendar-check", "Today's Visits", todayVisits, "excluding cancelled visits", "purple"],
      ["check-circle", "Confirmed", confirmedCount, "scheduled appointments", "green"]
    ];
    $("#notificationKpis").innerHTML = kpis.map(([ico, label, value, note, tone]) =>
      `<article class="notification-kpi ${tone}"><span>${icon(ico, 18)}</span><div><small>${label}</small><strong>${value}</strong><em>${note}</em></div></article>`).join("");

    const filters = ["All", "Unread", "Today", "Upcoming", "Confirmed", "Cancelled"];
    $("#notificationFilters").innerHTML = filters.map((filter) => {
      const count = all.filter((appointment) => notificationFilterMatches(appointment, filter, today)).length;
      return `<button type="button" class="notification-filter ${filter === notificationFilter ? "active" : ""}" data-notification-filter="${filter}" aria-pressed="${filter === notificationFilter}">${filter}<span>${count}</span></button>`;
    }).join("");
    $$("#notificationFilters .notification-filter").forEach((button) => {
      button.onclick = () => {
        notificationFilter = button.dataset.notificationFilter;
        paintNotifications();
      };
    });

    const query = notificationQuery.trim().toLowerCase();
    const rows = all.filter((appointment) => notificationFilterMatches(appointment, notificationFilter, today) &&
      (!query || [appointment.patientName, appointment.doctorName, appointment.date, fmtDate(appointment.date)]
        .some((value) => String(value || "").toLowerCase().includes(query))));
    const sorted = [...rows].sort((a, b) => {
      const aPast = a.date < today, bPast = b.date < today;
      if (aPast !== bPast) return aPast ? 1 : -1;
      const dayOrder = aPast ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
      return dayOrder || a.time.localeCompare(b.time);
    });
    const groups = new Map();
    sorted.forEach((appointment) => {
      if (!groups.has(appointment.date)) groups.set(appointment.date, []);
      groups.get(appointment.date).push(appointment);
    });
    const groupLabel = (date) => {
      if (date === today) return `Today · ${fmtDate(date)}`;
      if (date > today) return `Upcoming · ${fmtDate(date)}`;
      return `Past visits · ${fmtDate(date)}`;
    };
    $("#notificationsList").innerHTML = sorted.length ? [...groups.entries()].map(([date, appointments]) => `
      <section class="notification-day-group">
        <h4 class="notification-day-heading"><span>${esc(groupLabel(date))}</span><b>${appointments.length}</b></h4>
        <div class="notification-day-items">${appointments.map((appointment) => {
          const isRead = notificationReadIds.has(appointment.id);
          const status = appointment.status || "Pending";
          const statusLabel = status === "Upcoming" ? "Confirmed" : status;
          const statusClass = status === "Upcoming" ? "confirmed" : status.toLowerCase();
          return `<article class="notification-item ${isRead ? "" : "unread"}">
            <span class="notification-item-icon ${statusClass}">${icon(status === "Cancelled" ? "calendar" : "calendar-check", 18)}</span>
            <div class="notification-item-copy">
              <div class="notification-item-title"><strong>${esc(appointment.patientName || "Patient")}</strong><span>·</span><b>${esc(appointment.doctorName || "Clinic team")}</b>${isRead ? "" : `<i class="notification-unread-dot" aria-label="Unread"></i>`}</div>
              <div class="notification-item-meta"><span class="notification-date-pill">${icon("calendar-clock", 13)}${esc(fmtDate(appointment.date))} · ${esc(fmtTime(appointment.time))}</span>${appointment.date === today && status === "Upcoming" && api.config.sameDayReminders ? `<span class="notification-reminder-pill">Same-day reminder</span>` : ""}${appointment.reason ? `<span class="notification-reason" title="${esc(appointment.reason)}">${esc(appointment.reason)}</span>` : ""}</div>
            </div>
            <span class="notification-status ${statusClass}">${esc(statusLabel)}</span>
            <div class="notification-item-actions">
              <button type="button" class="notification-action-read" data-notification-read="${esc(appointment.id)}" data-read="${isRead}" aria-label="${isRead ? "Mark unread" : "Mark read"}">${icon(isRead ? "bell" : "check-circle", 14)}<span>${isRead ? "Mark unread" : "Mark read"}</span></button>
              <button type="button" class="notification-action-view" data-notification-view="${esc(appointment.id)}">${icon("arrow-up-right", 14)}<span>View booking</span></button>
            </div>
          </article>`;
        }).join("")}</div>
      </section>`).join("") : `<div class="notification-empty">${emptyState("search", "No notifications match", "Try another search or choose a different filter.")}</div>`;
    $("#notificationFeedTotal").textContent = `${rows.length} ${rows.length === 1 ? "alert" : "alerts"}`;
    $("#notificationMarkAll").disabled = unreadCount === 0;

    const summary = [
      ["Unread alerts", unreadCount, "unread"],
      ["Today's visits", todayVisits, "today"],
      ["Confirmed visits", confirmedCount, "confirmed"],
      ["Cancelled", all.filter((appointment) => appointment.status === "Cancelled").length, "cancelled"]
    ];
    $("#notificationSummary").innerHTML = summary.map(([label, count, tone]) =>
      `<div class="notification-summary-row"><span><i class="${tone}"></i>${label}</span><strong>${count}</strong></div>`).join("");
    const clinicianCounts = new Map();
    all.forEach((appointment) => {
      const name = appointment.doctorName || "Clinic team";
      clinicianCounts.set(name, (clinicianCounts.get(name) || 0) + 1);
    });
    const clinicians = [...clinicianCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
    $("#notificationClinicians").innerHTML = clinicians.length ? clinicians.map(([name, count], index) =>
      `<div class="notification-clinician-row"><i class="notification-clinician-avatar tone-${index % 3}">${esc(initials(name))}</i><span title="${esc(name)}">${esc(name)}</span><b>${count}</b></div>`).join("")
      : `<p class="notification-side-empty">No appointment activity yet.</p>`;
    const tips = [];
    if (unreadCount) tips.push(`${unreadCount} unread appointment update${unreadCount === 1 ? "" : "s"} ${unreadCount === 1 ? "is" : "are"} waiting for review.`);
    if (todayVisits) tips.push(`${todayVisits} visit${todayVisits === 1 ? "" : "s"} scheduled for today.`);
    $("#notificationAttentionTips").textContent = tips.join(" ") || "You're all caught up. New appointment updates will appear here.";

    const badgeCount = api.config.unreadAlerts ? unreadCount : 0;
    const count = $("#adminBellCount");
    const sideCount = $("#sideNotificationCount");
    if (count) { count.textContent = String(badgeCount); count.hidden = badgeCount === 0; }
    if (sideCount) { sideCount.textContent = String(badgeCount); sideCount.hidden = badgeCount === 0; }
    $$("[data-notification-read]").forEach((button) => {
      button.onclick = async () => {
        button.disabled = true;
        try {
          notificationReadIds = new Set(await api.adminSetNotificationRead(button.dataset.notificationRead, button.dataset.read !== "true"));
          paintNotifications();
        } catch (error) {
          button.disabled = false;
          toast(error.message, "error");
        }
      };
    });
    $$("[data-notification-view]").forEach((button) => {
      button.onclick = () => showAppointment(button.dataset.notificationView);
    });
  }

  async function renderNotifications() {
    try {
      notificationReadIds = new Set(await api.adminNotificationReads());
      paintNotifications();
    } catch (error) {
      toast(error.message || "Could not load notification read state.", "error");
    }
  }

  $("#notificationSearch").oninput = debounce((event) => {
    notificationQuery = event.target.value;
    paintNotifications();
  }, 140);
  $("#notificationRefresh").onclick = () => loadAppointments();
  $("#notificationMarkAll").onclick = async () => {
    const button = $("#notificationMarkAll");
    button.disabled = true;
    try {
      notificationReadIds = new Set(await api.adminMarkAllNotificationsRead());
      paintNotifications();
      toast("All notifications marked as read.", "success");
    } catch (error) {
      button.disabled = false;
      toast(error.message || "Could not mark notifications as read.", "error");
    }
  };
  function paintSettings(state) {
    const settings = state.settings;
    $("#settingsBookingWindow").value = settings.bookingWindowDays;
    $("#settingsChangeNotice").value = settings.changeNoticeHours;
    $("#settingsTimezone").value = settings.timezone;
    $("#settingsDateFormat").value = settings.dateFormat;
    $("#settingsPhoneVerification").checked = settings.requirePhoneVerification;
    $("#settingsWeekendRequests").checked = settings.allowWeekendRequests;
    $("#settingsConflictWarnings").checked = settings.autoHighlightConflicts;
    $("#settingsUnreadAlerts").checked = settings.unreadAlerts;
    $("#settingsSameDayReminders").checked = settings.sameDayReminders;

    const updated = state.updatedAt ? new Date(state.updatedAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Default values";
    const modeBadge = $("#settingsModeBadge");
    modeBadge.className = `settings-mode-badge ${state.isDefault ? "defaults" : "custom"}`;
    modeBadge.innerHTML = `${icon(state.isDefault ? "shield" : "check-circle", 13)} ${state.isDefault ? "API / demo defaults active" : "Custom settings active"}`;
    $("#settingsApiMode").textContent = api.config.mode === "backend" ? "Backend (REST API)" : state.mode;
    $("#settingsApiEndpoint").textContent = api.config.mode === "backend" ? ((window.CE_CONFIG && window.CE_CONFIG.baseUrl) || state.endpoint) : state.endpoint;
    $("#settingsApiStatus").textContent = state.endpointStatus;
    $("#settingsApiStatus").classList.toggle("offline", state.endpointStatus !== "Available");
    $("#settingsStatusGrid").innerHTML = [
      [icon("calendar-clock", 17), "Booking Window", `${settings.bookingWindowDays} days`, "blue"],
      [icon("clock", 17), "Change Notice", `${settings.changeNoticeHours} hours`, "teal"],
      [icon("settings", 17), "API Mode", state.mode, "purple"],
      [icon("calendar", 17), "Last Updated", updated, "green"]
    ].map(([ico, label, value, tone]) => `<article class="settings-status-card ${tone}"><span>${ico}</span><div><small>${label}</small><strong>${esc(value)}</strong></div></article>`).join("");
    const status = $("#settingsSaveStatus");
    status.textContent = state.isDefault ? "API defaults active · no custom settings saved" : `Saved locally · ${updated}`;
    status.classList.remove("unsaved");
  }

  async function renderSettings() {
    try {
      paintSettings(await api.adminGetSettings());
    } catch (error) {
      $("#settingsSaveStatus").textContent = "Could not load settings.";
      toast(error.message || "Could not load settings.", "error");
    }
  }

  const settingsForm = $("#settingsForm");
  settingsForm.addEventListener("input", () => {
    const status = $("#settingsSaveStatus");
    status.textContent = "Unsaved changes · save to apply";
    status.classList.add("unsaved");
  });
  settingsForm.addEventListener("change", () => {
    const status = $("#settingsSaveStatus");
    status.textContent = "Unsaved changes · save to apply";
    status.classList.add("unsaved");
  });
  settingsForm.onsubmit = async (event) => {
    event.preventDefault();
    const buttons = [$("#settingsSave"), $("#settingsSaveFooter")];
    const labels = buttons.map((button) => button.innerHTML);
    buttons.forEach((button) => { button.disabled = true; button.textContent = "Saving…"; });
    const settings = {
      bookingWindowDays: Number($("#settingsBookingWindow").value),
      changeNoticeHours: Number($("#settingsChangeNotice").value),
      timezone: $("#settingsTimezone").value,
      dateFormat: $("#settingsDateFormat").value,
      requirePhoneVerification: $("#settingsPhoneVerification").checked,
      allowWeekendRequests: $("#settingsWeekendRequests").checked,
      autoHighlightConflicts: $("#settingsConflictWarnings").checked,
      unreadAlerts: $("#settingsUnreadAlerts").checked,
      sameDayReminders: $("#settingsSameDayReminders").checked
    };
    try {
      paintSettings(await api.adminSaveSettings(settings));
      await renderNotifications();
      toast("Settings saved locally.", "success");
    } catch (error) {
      toast(error.message || "Could not save settings.", "error");
    } finally {
      buttons.forEach((button, index) => { button.disabled = false; button.innerHTML = labels[index]; });
    }
  };
  $("#settingsReset").onclick = async () => {
    const approved = await confirmDialog({
      title: "Reset settings to defaults?",
      message: "Custom clinic preferences will be removed and the API/demo defaults restored. Appointment data will not be changed.",
      confirmText: "Reset settings",
      danger: true
    });
    if (!approved) return;
    try {
      paintSettings(await api.adminResetSettings());
      await renderNotifications();
      toast("API/demo defaults restored.", "success");
    } catch (error) {
      toast(error.message || "Could not reset settings.", "error");
    }
  };
  if (api.config.mode === "backend") { const demoCard = $("#settingsClearDemoSeed").closest(".settings-card"); if (demoCard) demoCard.hidden = true; }
  if (api.config.mode === "backend") {   // these only work with demo data
    $("#settingsExportSnapshot").hidden = true;
    ["#settingsBookingWindow", "#settingsChangeNotice"].forEach((id) => { $(id).disabled = true; });
  }
  $("#settingsClearDemoSeed").onclick = async () => {
    const approved = await confirmDialog({
      title: "Clear optional demo-patient seed?",
      message: "Only the three extra sample bookings added by “Seed Demo Patients” will be removed. Original sample bookings and user accounts will remain untouched.",
      confirmText: "Clear demo seed",
      danger: true
    });
    if (!approved) return;
    const button = $("#settingsClearDemoSeed");
    button.disabled = true;
    try {
      const result = await api.adminClearDemoSeed();
      await loadAppointments();
      toast(result.removed ? `${result.removed} optional demo booking(s) removed.` : "No optional demo bookings were found.", "success");
    } catch (error) {
      toast(error.message || "Could not clear the optional demo seed.", "error");
    } finally {
      button.disabled = false;
    }
  };
  $("#settingsExportSnapshot").onclick = async () => {
    const button = $("#settingsExportSnapshot");
    button.disabled = true;
    try {
      const snapshot = await api.adminExportSnapshot();
      downloadFile(`clinicease-demo-snapshot-${todayISO()}.json`, JSON.stringify(snapshot, null, 2), "application/json");
      toast("Privacy-safe JSON snapshot downloaded.", "success");
    } catch (error) {
      toast(error.message || "Could not export the JSON snapshot.", "error");
    } finally {
      button.disabled = false;
    }
  };

  async function renderProfile() {
    const root = $("#adminProfile");
    root.innerHTML = loadingHTML("Loading administrator profile…");
    try {
      const user = await api.adminGetProfile();
      const avatarSource = (profile) => profile.avatar === "initials"
        ? ""
        : typeof profile.avatar === "string" && profile.avatar.indexOf("data:image/jpeg;base64,") === 0
          ? profile.avatar
          : "assets/admin-avatar.jpg";
      const syncAvatarElement = (element, profile) => {
        if (!element) return;
        const source = avatarSource(profile);
        element.replaceChildren();
        element.classList.toggle("is-fallback", !source);
        if (!source) {
          element.textContent = "CA";
          return;
        }
        const image = document.createElement("img");
        image.src = source;
        image.alt = `${profile.name || "Clinic Admin"} profile portrait`;
        image.onerror = () => {
          element.replaceChildren(document.createTextNode("CA"));
          element.classList.add("is-fallback");
        };
        element.appendChild(image);
      };
      const syncProfileChrome = (profile) => {
        CE.user = profile;
        const topAvatar = $("#topbar .admin-user-chip .av");
        const topName = $("#topbar .admin-user-chip .who");
        const sideAvatar = $("#sidebar .side-user .av");
        const sideName = $("#sidebar .side-user .who b");
        syncAvatarElement(topAvatar, profile);
        syncAvatarElement(sideAvatar, profile);
        const profileAvatar = $(".profile-identity-avatar");
        syncAvatarElement(profileAvatar, profile);
        if (topName) topName.innerHTML = `${esc(profile.name)}<small>Administrator</small>`;
        if (sideName) sideName.textContent = profile.name;
      };
      const paint = (profile) => {
        const formatTimestamp = (value) => {
          const date = value ? new Date(value) : null;
          return date && !Number.isNaN(date.getTime()) ? date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Active now";
        };
        const lastActive = formatTimestamp(profile.lastActiveAt);
        const sessionStarted = formatTimestamp(profile.sessionStartedAt);
        const timezone = api.config.timezone || "Asia/Phnom_Penh";
        const locale = navigator.language || "en";
        const metadata = [
          [icon("user", 17), "Account Role", "Clinic Administrator", "blue"],
          [icon("shield", 17), "Auth Mode", "Demo / API Auth", "teal"],
          [icon("pin", 17), "Clinic Scope", "All clinic locations", "purple"],
          [icon("calendar-check", 17), "Session Status", "Active", "green"]
        ];
        const permissions = [
          ["Doctors", "Read · Write", "teal"],
          ["Patients", "Read · Write", "blue"],
          ["Schedules", "Read · Write", "purple"],
          ["Reports", "Read · Export", "blue"],
          ["Notifications", "Read · Manage", "teal"],
          ["Settings", "Read · Write", "purple"]
        ];
        root.innerHTML = `
          <header class="app-head profile-page-head">
            <div><span class="profile-eyebrow">${icon("user", 14)} ACCOUNT &amp; IDENTITY</span><h2>Administrator profile</h2><p>Signed-in account details.</p></div>
            <div class="profile-head-actions"><button type="button" class="btn btn-ghost" id="profileEditBtn">${icon("edit", 15)} Edit Profile</button><button type="button" class="btn btn-primary profile-signout-btn" id="profileSignOut">${icon("logout", 15)} Sign Out</button></div>
          </header>
          <section class="profile-identity-banner">
            <span class="profile-identity-avatar" aria-label="Administrator profile portrait">${esc(initials(profile.name || "Clinic Admin"))}</span>
            <div class="profile-identity-copy"><span class="profile-identity-kicker">CLINICEASE ACCOUNT</span><h3>${esc(profile.name || "Clinic Admin")}</h3><p>${esc(profile.department || "Clinic Administration")} · ${esc(profile.email || "—")}</p></div>
            <div class="profile-identity-pills"><span class="active">${icon("check-circle", 13)} Active Session</span><span>${icon("shield", 13)} Clinic Administrator</span><span>${icon("shield", 13)} Demo / API Auth</span></div>
          </section>
          <div class="profile-meta-grid">${metadata.map(([ico, label, value, tone]) => `<article class="profile-meta-card ${tone}"><span>${ico}</span><div><small>${label}</small><strong>${esc(value)}</strong></div></article>`).join("")}</div>
          <div class="profile-layout">
            <div class="profile-primary-column">
              <section class="profile-card profile-account-card">
                <div class="profile-card-heading"><span class="profile-card-icon">${icon("user", 17)}</span><div><h3>Account &amp; contact details</h3><p>Administrator identity and clinic contact information.</p></div><span class="profile-readonly-pill">Verified account</span></div>
                <div class="profile-details-grid">
                  <div class="profile-detail"><span>Display name</span><strong>${esc(profile.name || "Clinic Admin")}</strong></div>
                  <div class="profile-detail"><span>Email address</span><div class="profile-email-value"><strong>${esc(profile.email || "—")}</strong><button type="button" id="profileCopyEmail" aria-label="Copy administrator email" title="Copy email">${icon("copy", 14)}</button></div></div>
                  <div class="profile-detail"><span>Phone</span><strong>${esc(profile.phone || "Not provided")}</strong></div>
                  <div class="profile-detail"><span>Department</span><strong>${esc(profile.department || "Clinic Administration")}</strong></div>
                  <div class="profile-detail"><span>Timezone</span><strong>${esc(timezone)}</strong></div>
                  <div class="profile-detail"><span>Locale</span><strong>${esc(locale)}</strong></div>
                  <div class="profile-detail"><span>Account role</span><strong>Clinic administrator</strong></div>
                </div>
              </section>
              <section class="profile-card profile-permissions-card">
                <div class="profile-card-heading"><span class="profile-card-icon teal">${icon("shield", 17)}</span><div><h3>Permissions &amp; access scope</h3><p>Capabilities assigned to this administrator role.</p></div></div>
                <div class="profile-permissions-list">${permissions.map(([label, access, tone]) => `<div class="profile-permission-row"><span>${esc(label)}</span><b class="${tone}">${esc(access)}</b></div>`).join("")}</div>
                <p class="profile-access-note">${icon("shield", 13)} Access is enforced by the ClinicEase administrator role.</p>
              </section>
            </div>
            <aside class="profile-aside">
              <section class="profile-card profile-session-card">
                <div class="profile-card-heading"><span class="profile-card-icon teal">${icon("shield", 17)}</span><div><h3>Session &amp; security</h3><p>Current browser authentication.</p></div></div>
                <div class="profile-session-status"><i></i><span><strong>Active browser session</strong><small>${api.config.mode === "backend" ? "Signed in with your clinic account" : "Authenticated with demo API credentials"}</small></span></div>
                <div class="profile-session-details"><span>Last active</span><strong>${esc(lastActive)}</strong><span>Session started</span><strong>${esc(sessionStarted)}</strong><span>Session type</span><strong>${api.config.mode === "backend" ? "Server session (token)" : "Local demo session"}</strong><span>Role protection</span><strong>Administrator only</strong></div>
                <a class="profile-settings-link" href="#settings">${icon("settings", 14)} Review clinic settings ${icon("arrow-up-right", 13)}</a>
              </section>
              <section class="profile-card profile-quick-card">
                <div class="profile-card-heading"><span class="profile-card-icon purple">${icon("arrow-up-right", 17)}</span><div><h3>Quick actions</h3><p>Jump to common admin tasks.</p></div></div>
                <div class="profile-quick-links">
                  <a href="#reports">${icon("chart-no-axes-combined", 15)}<span>Reports &amp; Analytics</span>${icon("arrow-up-right", 13)}</a>
                  <a href="#notifications">${icon("bell", 15)}<span>Notifications</span>${icon("arrow-up-right", 13)}</a>
                  <a href="#appointments">${icon("calendar-clock", 15)}<span>Manage Appointments</span>${icon("arrow-up-right", 13)}</a>
                  <button type="button" id="profileExportSnapshot">${icon("download", 15)}<span>Export Snapshot</span>${icon("arrow-up-right", 13)}</button>
                </div>
              </section>
            </aside>
          </div>`;

        syncProfileChrome(profile);
        $("#profileEditBtn").onclick = () => {
          const body = document.createElement("form");
          body.className = "profile-edit-form";
          let selectedAvatar = profile.avatar === "initials" ? "initials" :
            (typeof profile.avatar === "string" && profile.avatar.indexOf("data:image/jpeg;base64,") === 0 ? profile.avatar : "default");
          body.innerHTML = `<label><span>Display name</span><input name="name" maxlength="100" value="${esc(profile.name || "")}" required /></label>
            <label><span>Phone</span><input name="phone" type="tel" maxlength="40" value="${esc(profile.phone || "")}" /></label>
            <label><span>Department</span><input name="department" maxlength="80" value="${esc(profile.department || "Clinic Administration")}" required /></label>
            <fieldset class="profile-avatar-editor"><legend>Profile portrait</legend>
              <div class="profile-avatar-preview" id="profileAvatarPreview">${esc(initials(profile.name || "Clinic Admin"))}</div>
              <label class="profile-avatar-choice"><input type="radio" name="avatarChoice" value="default" ${selectedAvatar === "default" ? "checked" : ""} /><span>Use ClinicEase portrait</span></label>
              <label class="profile-avatar-choice"><input type="radio" name="avatarChoice" value="initials" ${selectedAvatar === "initials" ? "checked" : ""} /><span>Use initials</span></label>
              <label class="profile-avatar-choice"><input type="radio" name="avatarChoice" value="custom" ${selectedAvatar !== "default" && selectedAvatar !== "initials" ? "checked" : ""} /><span>Upload custom portrait</span></label>
              <input type="file" id="profileAvatarFile" accept="image/jpeg,image/png,image/webp" aria-label="Upload a profile portrait" />
              <small>JPG, PNG or WebP · images are resized to 512px and saved as compressed JPEG (max 500 KB).</small>
            </fieldset>
            <p>Email and account role are managed by administrator authentication.</p><button type="submit" class="btn btn-primary">${icon("check", 15)} Save profile</button>`;
          const modal = openModal({ title: "Edit administrator profile", body });
          const preview = $("#profileAvatarPreview", body);
          const fileInput = $("#profileAvatarFile", body);
          const updateAvatarPreview = () => {
            preview.replaceChildren();
            const src = selectedAvatar === "default" ? "assets/admin-avatar.jpg" :
              typeof selectedAvatar === "string" && selectedAvatar.indexOf("data:image/jpeg;base64,") === 0 ? selectedAvatar : "";
            if (!src) {
              preview.textContent = "CA";
              return;
            }
            const image = document.createElement("img");
            image.src = src;
            image.alt = "Selected profile portrait preview";
            image.onerror = () => { preview.replaceChildren(document.createTextNode("CA")); };
            preview.appendChild(image);
          };
          $$("input[name=avatarChoice]", body).forEach((input) => {
            input.onchange = () => {
              if (input.value === "custom" && !(typeof selectedAvatar === "string" && selectedAvatar.indexOf("data:image/jpeg;base64,") === 0)) {
                fileInput.click();
                return;
              }
              selectedAvatar = input.value === "custom" ? selectedAvatar : input.value;
              updateAvatarPreview();
            };
          });
          $("input[name=name]", body).oninput = () => {
            if (selectedAvatar === "initials") updateAvatarPreview();
          };
          fileInput.onchange = async () => {
            const file = fileInput.files && fileInput.files[0];
            if (!file) return;
            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
              fileInput.value = "";
              toast("Choose a JPG, PNG or WebP image smaller than 10 MB.", "error");
              return;
            }
            const imageUrl = URL.createObjectURL(file);
            try {
              const image = new Image();
              await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = () => reject(new Error("The selected image could not be decoded."));
                image.src = imageUrl;
              });
              const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
              const canvas = document.createElement("canvas");
              canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
              canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
              const context = canvas.getContext("2d");
              if (!context) throw new Error("Image compression is unavailable in this browser.");
              context.drawImage(image, 0, 0, canvas.width, canvas.height);
              const compressed = canvas.toDataURL("image/jpeg", 0.82);
              if (compressed.length > 700000) throw new Error("Compressed image exceeds the 500 KB limit. Choose a smaller portrait.");
              selectedAvatar = compressed;
              const customRadio = $('input[name="avatarChoice"][value="custom"]', body);
              customRadio.checked = true;
              updateAvatarPreview();
            } catch (error) {
              fileInput.value = "";
              toast(error.message || "Could not process the selected portrait.", "error");
            } finally {
              URL.revokeObjectURL(imageUrl);
            }
          };
          updateAvatarPreview();
          body.onsubmit = async (event) => {
            event.preventDefault();
            const submit = $("button[type=submit]", body);
            await withBusy(submit, async () => {
              try {
                const updated = await api.adminUpdateProfile({
                  name: $("input[name=name]", body).value,
                  phone: $("input[name=phone]", body).value,
                  department: $("input[name=department]", body).value,
                  avatar: selectedAvatar
                });
                modal.close();
                paint({ ...profile, ...updated });
                toast("Administrator profile updated.", "success");
              } catch (error) { toast(error.message || "Could not update administrator profile.", "error"); }
            });
          };
        };
        $("#profileSignOut").onclick = () => $("#adminLogoutNav").click();
        $("#profileCopyEmail").onclick = async () => {
          if (!navigator.clipboard || !navigator.clipboard.writeText) {
            toast("Clipboard access is unavailable in this browser.", "error");
            return;
          }
          try {
            await navigator.clipboard.writeText(profile.email || "");
            toast("Administrator email copied.", "success");
          } catch (error) {
            toast(error.message || "Could not copy administrator email.", "error");
          }
        };
        if (api.config.mode === "backend") $("#profileExportSnapshot").hidden = true;
        $("#profileExportSnapshot").onclick = async () => {
          const button = $("#profileExportSnapshot");
          button.disabled = true;
          try {
            const snapshot = await api.adminExportSnapshot();
            downloadFile(`clinicease-demo-snapshot-${todayISO()}.json`, JSON.stringify(snapshot, null, 2), "application/json");
            toast("Privacy-safe JSON snapshot downloaded.", "success");
          } catch (error) {
            toast(error.message || "Could not export the JSON snapshot.", "error");
          } finally {
            button.disabled = false;
          }
        };
      };
      paint(user);
    } catch (error) {
      root.innerHTML = `<div class="profile-load-error">${emptyState("user", "Profile unavailable", "Administrator account details could not be loaded.")}</div>`;
      toast(error.message || "Could not load administrator profile.", "error");
    }
  }
  async function renderReports() {
    $$("#reportTimeframes button").forEach((button) => {
      button.onclick = () => {
        reportRange = button.dataset.reportRange;
        $$("#reportTimeframes button").forEach((item) => item.classList.toggle("active", item === button));
        paintReportTrend();
      };
    });
    try {
      reportRows = await api.adminAppointments();
      paintReports();
    } catch (error) {
      toast(error.message || "Could not load clinic reports.", "error");
      $("#reportUpcomingRows").innerHTML = `<tr><td colspan="5" class="report-empty-cell">${esc(error.message || "Reports are temporarily unavailable.")}</td></tr>`;
    }
  }

  function paintReports() {
    const today = todayISO();
    const currentStart = addDays(today, -6);
    const previousStart = addDays(today, -13);
    const previousEnd = addDays(today, -7);
    const currentPeriod = reportRows.filter((item) => item.date >= currentStart && item.date <= today);
    const previousPeriod = reportRows.filter((item) => item.date >= previousStart && item.date <= previousEnd);
    const currentMetrics = [uniquePatientCount(currentPeriod), uniqueCount(currentPeriod, "doctorId"), currentPeriod.length, currentPeriod.filter((item) => item.status === "Completed").length];
    const previousMetrics = [uniquePatientCount(previousPeriod), uniqueCount(previousPeriod, "doctorId"), previousPeriod.length, previousPeriod.filter((item) => item.status === "Completed").length];
    const metrics = [
      [icon("users", 21), "Total Patients", uniquePatientCount(reportRows), "blue"],
      [icon("stethoscope", 21), "Total Doctors", doctors.length, "teal"],
      [icon("calendar-check", 21), "Total Appointments", reportRows.length, "purple"],
      [icon("check-circle", 21), "Completed Visits", reportRows.filter((item) => item.status === "Completed").length, "green"]
    ];
    $("#reportKpis").innerHTML = metrics.map(([ico, label, value, tone], index) => {
      const change = percentChange(currentMetrics[index], previousMetrics[index]);
      const isDown = change.startsWith("-");
      const numericChange = /^[+-]?\d+%$/.test(change);
      const labelChange = numericChange ? `${isDown ? "&darr;" : "&uarr;"} ${change.replace(/^[+-]/, "")}` : (currentMetrics[index] ? "&uarr; New" : "&uarr; 0%");
      return `<article class="report-kpi ${tone}"><span>${ico}</span><div><small>${label}</small><strong>${Number(value).toLocaleString()}</strong><em class="${isDown ? "down" : "up"}">${labelChange} <small>vs previous 7 days</small></em></div></article>`;
    }).join("");
    paintReportTrend();
    paintReportStatus();

    const upcoming = reportRows.filter((item) => item.status === "Upcoming" && item.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3);
    $("#reportUpcomingRows").innerHTML = upcoming.length ? upcoming.map((appointment, index) => `<tr>
      <td><span class="report-patient-cell"><i class="report-patient-avatar tone-${Math.abs(String(appointment.email || appointment.patientName).split("").reduce((sum, char) => sum + char.charCodeAt(0), 0)) % 4}">${esc(initials(appointment.patientName))}</i><strong>${esc(appointment.patientName)}</strong></span></td>
      <td>${esc(appointment.doctorName)}</td><td><span class="report-date-cell"><strong>${esc(fmtDate(appointment.date))}</strong><small>${esc(fmtTime(appointment.time))}</small></span></td>
      <td><span class="report-appointment-status confirmed">Confirmed</span></td><td><button type="button" class="report-view-button" data-report-view="${esc(appointment.id)}">View</button></td>
    </tr>`).join("") : `<tr><td colspan="5" class="report-empty-cell">No upcoming appointments.</td></tr>`;
    $$("[data-report-view]", $("#reportUpcomingRows")).forEach((button) => { button.onclick = () => showAppointment(button.dataset.reportView); });

    const activities = [...reportRows].sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)).slice(0, 4);
    const activityTime = (timestamp) => {
      if (!timestamp) return { label: "Recently" };
      const minutes = Math.max(0, Math.floor((Date.now() - Number(timestamp)) / 60000));
      if (minutes < 1) return { label: "Just now" };
      if (minutes < 60) return { amount: minutes, unit: minutes === 1 ? "minute" : "minutes" };
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return { amount: hours, unit: hours === 1 ? "hour" : "hours" };
      const days = Math.floor(hours / 24);
      return { amount: days, unit: days === 1 ? "day" : "days" };
    };
    const activityText = (appointment) => appointment.status === "Completed"
      ? "Visit completed for"
      : appointment.status === "Cancelled" ? "Appointment cancelled for" : "New appointment booked for";
    $("#reportActivityFeed").innerHTML = activities.length ? activities.map((appointment) => {
      const time = activityTime(appointment.createdAt);
      return `<article class="report-activity-item"><i class="${appointment.status === "Completed" ? "completed" : appointment.status === "Cancelled" ? "cancelled" : "booking"}"></i><p><span>${activityText(appointment)}</span> ${esc(appointment.patientName)}</p><time>${time.amount ? `<span>${time.amount} ${time.unit}</span> ago` : time.label}</time></article>`;
    }).join("") : `<p class="report-empty-cell">No recent activity.</p>`;
  }

  function paintReportTrend() {
    const today = todayISO();
    const range = Number(reportRange) || 7;
    const buckets = [];
    const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    if (range === 365) {
      const now = parseISO(today);
      for (let offset = 11; offset >= 0; offset--) {
        const first = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
        buckets.push({ start: iso(first), end: iso(last > now ? now : last), label: chartMonthLabel(MONTH_NAMES[first.getMonth()]) });
      }
    } else if (range === 90) {
      for (let index = 0; index < 13; index++) {
        const start = addDays(today, -90 + index * 7);
        const end = addDays(start, 6) > today ? today : addDays(start, 6);
        buckets.push({ start, end, label: chartDateLabel(start) });
      }
    } else {
      for (let offset = range - 1; offset >= 0; offset--) {
        const date = addDays(today, -offset);
        const parsed = parseISO(date);
        buckets.push({ start: date, end: date, label: chartDateLabel(date) });
      }
    }
    const data = buckets.map((bucket) => {
      const visits = reportRows.filter((item) => item.date >= bucket.start && item.date <= bucket.end);
      return { ...bucket, booking: visits.length, completed: visits.filter((item) => item.status === "Completed").length, cancelled: visits.filter((item) => item.status === "Cancelled").length };
    });
    const W = 760, H = 275, L = 48, R = 16, T = 18, B = 42;
    const innerW = W - L - R, innerH = H - T - B;
    const maxValue = Math.max(4, ...data.map((item) => Math.max(item.booking, item.completed, item.cancelled)));
    const step = Math.max(1, Math.ceil(maxValue / 4));
    const maxY = step * 4;
    const x = (index) => L + (data.length < 2 ? innerW / 2 : innerW * index / (data.length - 1));
    const y = (value) => T + innerH - innerH * value / maxY;
    const grid = [0, 1, 2, 3, 4].map((index) => `<line class="report-gridline" x1="${L}" x2="${W - R}" y1="${y(index * step)}" y2="${y(index * step)}"/><text class="report-axis-value" x="${L - 9}" y="${y(index * step) + 4}" text-anchor="end">${index * step}</text>`).join("");
    const series = [["booking", "Booking", "#3478f6"], ["completed", "Completed", "#10a982"], ["cancelled", "Cancelled", "#ee626b"]];
    const lines = series.map(([key, title, color]) => {
      const points = data.map((item, index) => `${x(index)},${y(item[key])}`).join(" ");
      const circles = data.map((item, index) => `<circle class="report-line-point ${key}" cx="${x(index)}" cy="${y(item[key])}" r="4" tabindex="0"><title>${esc(item.label)} - ${title}: ${item[key]}</title></circle>`).join("");
      return `<polyline class="report-line ${key}" points="${points}"/>${circles}`;
    }).join("");
    const labelEvery = range === 30 ? 5 : range === 90 ? 2 : 1;
    const labels = data.map((item, index) => index % labelEvery === 0 || index === data.length - 1 ? `<text class="report-x-label" x="${x(index)}" y="${H - 13}" text-anchor="middle">${esc(item.label)}</text>` : "").join("");
    $("#reportTrendChart").innerHTML = `<svg class="report-trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Booking, completed, and cancelled appointments over time">${grid}${lines}${labels}</svg>`;
  }

  function paintReportStatus() {
    const total = reportRows.length;
    const categories = [
      { label: "Confirmed", status: "Upcoming", tone: "confirmed", color: "#18b99a" },
      { label: "Completed", status: "Completed", tone: "completed", color: "#10a982" },
      { label: "Cancelled", status: "Cancelled", tone: "cancelled", color: "#ee626b" }
    ].map((item) => ({ ...item, count: reportRows.filter((appointment) => appointment.status === item.status).length }));
    const radius = 61, circumference = 2 * Math.PI * radius;
    let offset = 0;
    const ring = categories.map((item) => {
      const length = total ? circumference * item.count / total : 0;
      const circle = `<circle class="report-donut-segment ${item.tone}" cx="96" cy="96" r="${radius}" stroke-dasharray="${length} ${circumference - length}" stroke-dashoffset="${-offset}"><title>${item.label}: ${item.count} (${total ? Math.round(item.count / total * 100) : 0}%)</title></circle>`;
      offset += length;
      return circle;
    }).join("");
    const legend = categories.map((item) => `<div class="report-donut-legend-item"><i class="${item.tone}"></i><span>${item.label}</span><strong>${total ? Math.round(item.count / total * 100) : 0}%</strong></div>`).join("");
    $("#reportStatusChart").innerHTML = `<div class="report-donut-layout"><svg class="report-donut" viewBox="0 0 192 192" role="img" aria-label="Appointment status breakdown"><circle class="report-donut-track" cx="96" cy="96" r="${radius}"/>${ring}<text class="report-donut-total" x="96" y="91" text-anchor="middle">${total.toLocaleString()}</text><text class="report-donut-caption" x="96" y="112" text-anchor="middle">Total</text></svg><div class="report-donut-legend">${legend}</div></div>`;
  }

  window.addEventListener("hashchange", showView);
  window.addEventListener("clinicease:languagechange", () => {
    const overview = $("#overviewChart");
    if (overview) overview.innerHTML = overviewSvg(all);
    const reportTrend = $("#reportTrendChart");
    if (reportTrend) {
      $$("#reportTimeframes button").forEach((button) => button.classList.toggle("active", button.dataset.reportRange === reportRange));
      paintReportTrend();
    }
    $$(".range-pills button").forEach((button) => button.classList.toggle("active", button.dataset.range === overviewRange));
    $$("#adminKpis small[data-trend-key]").forEach((caption) => {
      const delta = caption.querySelector("b");
      if (delta) caption.replaceChildren(delta, document.createTextNode(` ${trendCaption(caption.dataset.trendKey)}`));
    });
  });
  showView();

  /* ---------- Charts: drawn as SVG strings (no chart library) ---------- */
  function stackedBars(data) {
    const W = 720, H = 282, L = 42, R = 15, B = 57, T = 18, innerH = H - B - T;
    const max = Math.max(4, ...data.map((d) => STATUSES.reduce((s, k) => s + d[k], 0)));
    const step = Math.ceil(max / 4);
    const top = step * 4;
    const slot = (W - L - R) / Math.max(data.length, 1), bw = Math.min(46, slot * 0.46);
    const grid = [0, 1, 2, 3, 4].map((i) => {
      const y = T + innerH - (innerH * i * step) / top;
      return `<line class="report-gridline" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text class="report-axis-value" x="${L - 8}" y="${y + 4}" text-anchor="end">${i * step}</text>`;
    }).join("");
    const bars = data.map((d, i) => {
      let y = T + innerH;
      const x = L + slot * i + (slot - bw) / 2;
      const parts = STATUSES.filter((k) => d[k]).map((k) => {
        const h = (innerH * d[k]) / top; y -= h;
        return `<rect class="report-bar" tabindex="0" x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${COLORS[k]}"><title>${esc(d.name)} · ${k}: ${d[k]}</title></rect>`;
      }).join("");
      const words = d.name.split(/\s+/);
      const labelLines = words.length > 2 ? [`${words[0]} ${words[1]}`, words.slice(2).join(" ")] : [words[0], words.slice(1).join(" ")];
      const label = labelLines.map((line, index) => `<tspan x="${x + bw / 2}" dy="${index ? 11 : 0}">${esc(line)}</tspan>`).join("");
      const shortLabel = words[words.length - 1];
      return `${parts}<text class="report-doctor-label report-doctor-label-desktop" x="${x + bw / 2}" y="${H - 29}" text-anchor="middle" title="${esc(d.name)}">${label}</text>
        <text class="report-doctor-label report-doctor-label-mobile" x="${x + bw / 2}" y="${H - 20}" text-anchor="middle" title="${esc(d.name)}">${esc(shortLabel)}</text>`;
    }).join("");
    return `<svg class="report-chart-svg report-doctor-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Appointments per clinician, stacked by status">${grid}${bars}</svg>`;
  }

  function simpleBars(items) {
    const W = 440, H = 248, L = 8, R = 8, B = 35, T = 27, innerH = H - B - T;
    const max = Math.max(3, ...items.map((item) => item.count));
    const slot = (W - L - R) / Math.max(items.length, 1), bw = slot * 0.48;
    const grid = [0, 1, 2, 3].map((i) => {
      const y = T + innerH - (innerH * i * max) / (max * 3);
      return `<line class="report-gridline" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/>`;
    }).join("");
    const bars = items.map((item, i) => {
      const h = (innerH * item.count) / max;
      const x = L + slot * i + (slot - bw) / 2;
      const y = T + innerH - h;
      const today = i === 0;
      const valueY = Math.max(2, y - 23);
      const valueFill = today ? "#dceaff" : item.count ? "#edf4ff" : "#f2f5f8";
      const valueText = today ? "#245fae" : "#52677f";
      return `<g class="report-week-bar ${today ? "today" : ""} ${item.count ? "has-visits" : ""}">
        ${today ? `<rect class="report-today-column" x="${L + slot * i + 2}" y="${T}" width="${slot - 4}" height="${innerH}" rx="8"/>` : ""}
        <rect class="report-bar" tabindex="0" x="${x}" y="${y}" width="${bw}" height="${Math.max(h, 2)}" rx="5" fill="${today ? "#2563d9" : item.count ? "#67a2e8" : "#cbd8e8"}"><title>${esc(fmtDate(item.date))} · ${item.count} upcoming visit${item.count === 1 ? "" : "s"}</title></rect>
        <rect x="${x + (bw - 29) / 2}" y="${valueY}" width="29" height="18" rx="9" fill="${valueFill}"/>
        <text class="report-value-badge" x="${x + bw / 2}" y="${valueY + 12}" text-anchor="middle" fill="${valueText}">${item.count}</text>
        <text class="report-week-label" x="${x + bw / 2}" y="${H - 11}" text-anchor="middle">${today ? "Today" : chartDateLabel(item.date, true).split(" ")[0]}</text>
      </g>`;
    }).join("");
    return `<svg class="report-chart-svg report-week-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Upcoming visits for the next 7 days">${grid}${bars}</svg>`;
  }

  function makeOverviewBins(range) {
    const today = parseISO(todayISO());
    if (range === "365") {
      return Array.from({ length: 12 }, (_, i) => {
        const start = new Date(today.getFullYear(), today.getMonth() - 11 + i, 1);
        const monthEnd = new Date(today.getFullYear(), today.getMonth() - 10 + i, 0);
        const end = i === 11 ? today : monthEnd;
        return { start: toISO(start), end: toISO(end), label: chartMonthLabel(MONTH_NAMES[start.getMonth()]) };
      });
    }
    const days = Number(range);
    const binSize = days === 7 ? 1 : days === 30 ? 6 : 7;
    const count = Math.ceil(days / binSize);
    const first = addDays(todayISO(), -(days - 1));
    return Array.from({ length: count }, (_, i) => {
      const start = addDays(first, i * binSize);
      const end = i === count - 1 ? todayISO() : addDays(start, binSize - 1);
      const date = parseISO(start);
      const label = chartDateLabel(start, days === 7);
      return { start, end, label };
    });
  }

  function overviewSvg(rows) {
    const bins = makeOverviewBins(overviewRange).map((bin) => {
      const visits = rows.filter((a) => a.date >= bin.start && a.date <= bin.end);
      return { ...bin, appointments: visits.length, completed: visits.filter((a) => a.status === "Completed").length };
    });
    const W = 760, H = 260, L = 42, R = 14, T = 18, B = 44;
    const max = Math.max(4, ...bins.map((b) => Math.max(b.appointments, b.completed)));
    const innerW = W - L - R, innerH = H - T - B;
    const points = (key) => bins.map((b, i) => ({
      x: L + (bins.length === 1 ? innerW / 2 : innerW * i / (bins.length - 1)),
      y: T + innerH - innerH * b[key] / max,
      value: b[key]
    }));
    const smoothPath = (pts) => pts.map((p, i) => {
      if (!i) return `M ${p.x} ${p.y}`;
      const prev = pts[i - 1], mid = (prev.x + p.x) / 2;
      return `C ${mid} ${prev.y}, ${mid} ${p.y}, ${p.x} ${p.y}`;
    }).join(" ");
    const appointments = points("appointments"), completed = points("completed");
    const grids = [0, 1, 2, 3, 4].map((i) => {
      const value = Math.ceil(max / 4) * i;
      const y = T + innerH - innerH * i / 4;
      return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#e9eef5"/><text x="${L - 10}" y="${y + 4}" text-anchor="end">${value}</text>`;
    }).join("");
    const dots = (pts, color, label) => pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#fff" stroke="${color}" stroke-width="2"><title>${esc(bins[i].label)} · ${label}: ${p.value}</title></circle>`).join("");
    const xLabels = bins.map((b, i) => {
      const x = L + (bins.length === 1 ? innerW / 2 : innerW * i / (bins.length - 1));
      const show = bins.length <= 13 || i % 2 === 0;
      return show ? `<text x="${x}" y="${H - 12}" text-anchor="middle">${esc(b.label)}</text>` : "";
    }).join("");
    return `<svg class="overview-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Appointments and completed visits over the selected timeframe">
      ${grids}<path d="${smoothPath(appointments)}" fill="none" stroke="#3478f6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${smoothPath(completed)}" fill="none" stroke="#24b89a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots(appointments, "#3478f6", "Appointments")}${dots(completed, "#24b89a", "Completed")}${xLabels}
      </svg><div class="overview-legend"><span><i class="legend-blue"></i>Appointments</span><span><i class="legend-green"></i>Completed</span></div>`;
  }

  const percentChange = (current, previous) => previous ? `${current >= previous ? "+" : ""}${Math.round((current - previous) / previous * 100)}%` : (current ? "—%" : "0%");
  const uniqueCount = (rows, key) => new Set(rows.map((a) => a[key]).filter(Boolean)).size;
  const uniquePatientCount = (rows) => new Set(rows.map((a) => a.email || a.userEmail || a.patientName).filter(Boolean)).size;

  function renderDashboard(stats, rows) {
    const today = todayISO();
    const currentFrom = addDays(today, -6);
    const previousFrom = addDays(today, -13);
    const previousTo = addDays(today, -7);
    const currentPeriod = rows.filter((a) => a.date >= currentFrom && a.date <= today);
    const previousPeriod = rows.filter((a) => a.date >= previousFrom && a.date <= previousTo);
    const completedToday = rows.filter((a) => a.date === today && a.status === "Completed").length;
    const completedYesterday = rows.filter((a) => a.date === addDays(today, -1) && a.status === "Completed").length;
    const cards = [
      { icon: "users", label: "Total Patients", value: stats.patients, delta: percentChange(uniquePatientCount(currentPeriod), uniquePatientCount(previousPeriod)), color: "blue", noteKey: "active vs prior week" },
      { icon: "stethoscope", label: "Total Doctors", value: stats.doctors, delta: percentChange(uniqueCount(currentPeriod, "doctorId"), uniqueCount(previousPeriod, "doctorId")), color: "teal", noteKey: "active vs prior week" },
      { icon: "calendar-check", label: "Total Appointments", value: stats.appointments, delta: percentChange(currentPeriod.length, previousPeriod.length), color: "purple", noteKey: "bookings vs prior week" },
      { icon: "check-circle", label: "Completed Today", value: completedToday, delta: percentChange(completedToday, completedYesterday), color: "green", noteKey: "vs yesterday" }
    ];
    $("#adminKpis").innerHTML = cards.map((k) => `<article class="kpi admin-kpi ${k.color}"><span class="k-ico">${icon(k.icon, 21)}</span><div class="kpi-copy"><span>${k.label}</span><strong>${k.value}</strong><small data-trend-key="${k.noteKey}"><b>${k.delta}</b> ${trendCaption(k.noteKey)}</small></div><i class="kpi-wave" aria-hidden="true"></i></article>`).join("");
    $("#overviewChart").innerHTML = overviewSvg(rows);
    renderRecent(rows);
    renderTopDoctors(rows);
    renderNotifications();
  }

  function renderRecent(rows) {
    const recent = [...rows].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 5);
    $("#recentApptsBody").innerHTML = recent.length ? recent.map((a) => {
      const label = a.status === "Upcoming" ? "Confirmed" : a.status;
      return `<tr><td><span class="recent-patient"><i>${esc(initials(a.patientName))}</i><strong>${esc(a.patientName)}</strong></span></td>
        <td>${esc(a.doctorName)}</td><td><strong>${esc(fmtDate(a.date))}</strong><small>${esc(fmtTime(a.time))}</small></td>
        <td><span class="appointment-status status-${a.status.toLowerCase()}">${esc(label)}</span></td>
        <td><button type="button" class="btn btn-ghost btn-sm" data-view-appt="${esc(a.id)}">View</button></td></tr>`;
    }).join("") : `<tr><td colspan="5"><div class="empty-state"><p>No appointments yet.</p></div></td></tr>`;
    $$("[data-view-appt]", $("#recentApptsBody")).forEach((button) => {
      button.onclick = () => showAppointment(button.dataset.viewAppt);
    });
  }

  function renderTopDoctors(rows) {
    const sorted = doctors.map((doctor) => ({
      doctor,
      visits: rows.filter((a) => a.doctorId === doctor.id).length
    })).sort((a, b) => b.visits - a.visits);
    $("#topDoctorsList").innerHTML = sorted.map(({ doctor, visits }) => `<article class="top-doctor">
      ${photoHTML(doctor.name, doctor.photo, "doctor-mini")}<div class="top-doctor-info"><strong>${esc(doctor.name)}</strong><small>${esc(doctor.specialty)}</small><span class="doctor-rating"><b>★ —</b> <span>No reviews yet</span></span></div><span class="doctor-visits">${visits}<small>visits</small></span>
      </article>`).join("");
  }

  function showAppointment(id) {
    const appointment = all.find((a) => a.id === id) || reportRows.find((a) => a.id === id);
    if (!appointment) return;
    const body = document.createElement("div");
    body.innerHTML = `<div class="appointment-detail"><p><span>Patient</span><strong>${esc(appointment.patientName)}</strong></p><p><span>Doctor</span><strong>${esc(appointment.doctorName)}</strong></p><p><span>Date &amp; time</span><strong>${esc(fmtDate(appointment.date))} · ${esc(fmtTime(appointment.time))}</strong></p><p><span>Reason</span><strong>${esc(appointment.reason || "—")}</strong></p><p><span>Status</span><strong>${esc(appointment.status)}</strong></p></div>`;
    openModal({ title: `Appointment ${appointment.id}`, body });
  }

  function openBookingModal() {
    const body = document.createElement("form");
    body.className = "admin-booking-form";
    body.innerHTML = `<div class="two-col"><div class="fg"><label for="quickPatient">Patient name</label><input id="quickPatient" name="patientName" required /></div><div class="fg"><label for="quickPhone">Phone</label><input id="quickPhone" name="phone" /></div></div>
      <div class="fg"><label for="quickEmail">Email</label><input id="quickEmail" name="email" type="email" required /></div>
      <div class="two-col"><div class="fg"><label for="quickDoctor">Doctor</label><select id="quickDoctor" name="doctorId" required>${doctors.map((d) => `<option value="${esc(d.id)}">${esc(d.name)} · ${esc(d.specialty)}</option>`).join("")}</select></div><div class="fg"><label for="quickDate">Date</label><input id="quickDate" name="date" type="date" min="${todayISO()}" value="${todayISO()}" required /></div></div>
      <div class="fg"><label for="quickTime">Available time</label><select id="quickTime" name="time" required><option value="">Choose a time</option></select></div>
      <div class="fg"><label for="quickReason">Reason for visit</label><input id="quickReason" name="reason" required /></div>
      <button type="submit" class="btn btn-primary btn-block">Create appointment</button>`;
    const modal = openModal({ title: "Book Appointment", body, wide: true });
    const doctorSelect = $("#quickDoctor", body);
    const dateInput = $("#quickDate", body);
    const timeSelect = $("#quickTime", body);
    const updateSlots = async () => {
      timeSelect.disabled = true;
      timeSelect.innerHTML = `<option value="">Loading available times…</option>`;
      try {
        const availability = await api.getSlots(doctorSelect.value, dateInput.value);
        const slots = availability.slots.filter((slot) => slot.status === "open");
        timeSelect.innerHTML = slots.length
          ? `<option value="">Choose a time</option>${slots.map((slot) => `<option value="${esc(slot.time)}">${esc(fmtTime(slot.time))}</option>`).join("")}`
          : `<option value="">No available times</option>`;
        timeSelect.disabled = !slots.length;
      } catch (err) {
        timeSelect.innerHTML = `<option value="">Unable to load times</option>`;
        toast(err.message, "error");
      }
    };
    doctorSelect.addEventListener("change", updateSlots);
    dateInput.addEventListener("change", updateSlots);
    body.addEventListener("submit", async (event) => {
      event.preventDefault();
      const selectedDoctor = doctors.find((doctor) => doctor.id === doctorSelect.value);
      if (!selectedDoctor) return;
      await withBusy($("button[type=submit]", body), async () => {
        try {
          await api.createAppointment({
            patientName: $("#quickPatient", body).value.trim(),
            phone: $("#quickPhone", body).value.trim(),
            email: $("#quickEmail", body).value.trim(),
            doctorId: selectedDoctor.id,
            service: selectedDoctor.service,
            date: dateInput.value,
            time: timeSelect.value,
            reason: $("#quickReason", body).value.trim()
          });
          modal.close();
          toast("Appointment created.", "success");
          await loadAppointments();
        } catch (err) { toast(err.message, "error"); }
      });
    });
    updateSlots();
  }

  $$(".range-pills button").forEach((button) => {
    button.onclick = () => {
      overviewRange = button.dataset.range;
      $$(".range-pills button").forEach((item) => item.classList.toggle("active", item === button));
      $("#overviewChart").innerHTML = overviewSvg(all);
    };
  });
  $("[data-action=book]").onclick = openBookingModal;
  $("#adminBellBtn").onclick = () => {
    const upcoming = all.filter((a) => a.status === "Upcoming").sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);
    const body = document.createElement("div");
    body.innerHTML = upcoming.length
      ? upcoming.map((a) => `<p class="bell-modal-item"><strong>${esc(a.patientName)}</strong><span>${esc(a.doctorName)} · ${esc(relativeDay(a.date))} at ${esc(fmtTime(a.time))}</span></p>`).join("")
      : `<p class="modal-text">No upcoming appointments.</p>`;
    openModal({ title: "Upcoming appointment notifications", body });
  };

  /* =====================  VIEW 1: APPOINTMENTS  ===================== */
  const filters = { status: "All", doctor: "", date: "", q: "" };

  async function loadAppointments() {
    $("#adminApptsBody").innerHTML = `<tr><td colspan="6">${loadingHTML("Loading appointments…")}</td></tr>`;
    try {
      const [stats, list] = await Promise.all([api.adminStats(), api.adminAppointments()]);
      all = list;
      renderDashboard(stats, list);
    } catch (err) { toast(err.message, "error"); }
    renderTable();
  }

  const visibleRows = () => {
    const q = filters.q.trim().toLowerCase();
    return all.filter((a) =>
      (filters.status === "All" || a.status === filters.status) &&
      (!filters.doctor || a.doctorId === filters.doctor) &&
      (!filters.date || a.date === filters.date) &&
      (!q || a.patientName.toLowerCase().includes(q) || a.id.toLowerCase().includes(q)));
  };

  function renderTable() {
    const rows = visibleRows();
    const counts = { All: all.length };
    STATUSES.forEach((s) => { counts[s] = all.filter((a) => a.status === s).length; });
    const summaries = [
      ["list", "All Bookings", counts.All, "all"],
      ["calendar-clock", "Upcoming", counts.Upcoming, "upcoming"],
      ["check-circle", "Completed", counts.Completed, "completed"],
      ["x", "Cancelled", counts.Cancelled, "cancelled"]
    ];
    $("#appointmentKpis").innerHTML = summaries.map(([ico, label, count, tone]) =>
      `<article class="appointment-kpi ${tone}"><span class="appointment-kpi-icon">${icon(ico, 18)}</span><span class="appointment-kpi-label">${label}</span><strong>${count}</strong></article>`).join("");
    $("#adminFilters").innerHTML = Object.keys(counts).map((s) =>
      `<button type="button" class="f-btn ${s === filters.status ? "active" : ""}" data-f="${s}">${s}<span class="ct">${counts[s]}</span></button>`).join("");
    $$("#adminFilters .f-btn").forEach((b) => { b.onclick = () => { filters.status = b.dataset.f; renderTable(); }; });

    $("#appointmentsTable").hidden = !rows.length;
    $("#appointmentsEmpty").hidden = rows.length > 0;
    $("#appointmentsEmpty").innerHTML = rows.length ? "" : emptyState("search", "No appointments match", "Try adjusting your filters or clearing the search.");
    $("#adminApptsBody").innerHTML = rows.map((a) => {
      const doctor = doctors.find((d) => d.id === a.doctorId);
      const doctorAvatar = doctor
        ? photoHTML(a.doctorName, doctor.photo, "appointment-doctor-avatar")
        : `<span class="appointment-doctor-avatar appointment-doctor-fallback">${esc(initials(a.doctorName))}</span>`;
      const isToday = a.date === todayISO();
      return `<tr>
        <td data-label="ID"><span class="appointment-id-badge">${esc(a.id)}</span></td>
        <td data-label="Patient"><span class="appointment-patient"><i>${esc(initials(a.patientName))}</i><span><strong>${esc(a.patientName)}</strong><small>${esc(a.phone || a.email || "Contact details unavailable")}</small></span></span></td>
        <td data-label="Doctor"><span class="appointment-doctor">${doctorAvatar}<span><strong>${esc(a.doctorName)}</strong><small>${esc(doctor ? doctor.specialty : a.service)}</small></span></span></td>
        <td data-label="Date &amp; time"><span class="appointment-when"><span class="appointment-date ${isToday ? "today" : ""}">${icon("calendar", 14)}${esc(isToday ? "Today" : fmtDate(a.date))}</span><small>${icon("clock", 13)}${esc(fmtTime(a.time))}</small></span></td>
        <td data-label="Reason"><span class="appointment-reason" title="${esc(a.reason || "")}">${esc(a.reason || "—")}</span></td>
        <td data-label="Status"><select class="status-select status-${a.status.toLowerCase()}" data-id="${esc(a.id)}" data-prev="${esc(a.status)}" aria-label="Status of ${esc(a.id)}">
          ${STATUSES.map((s) => `<option ${s === a.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
      </tr>`;
    }).join("");

    $$(".status-select").forEach((sel) => {
      sel.onchange = async () => {
        sel.className = `status-select status-${sel.value.toLowerCase()}`;
        try {
          await api.adminSetStatus(sel.dataset.id, sel.value);
          toast(`${sel.dataset.id} marked ${sel.value}.`, "success");
          loadAppointments();
        } catch (err) {
          sel.value = sel.dataset.prev;
          sel.className = `status-select status-${sel.dataset.prev.toLowerCase()}`;
          toast(err.message, "error");
        }
      };
    });
  }

  $("#qSearch").oninput = debounce((e) => { filters.q = e.target.value; renderTable(); }, 150);
  $("#adminTopSearch").oninput = debounce((e) => {
    filters.q = e.target.value;
    $("#qSearch").value = e.target.value;
    if (location.hash !== "#appointments") location.hash = "appointments";
    renderTable();
  }, 150);
  $("#qDoctor").onchange = (e) => { filters.doctor = e.target.value; renderTable(); };
  $("#qDate").onchange = (e) => { filters.date = e.target.value; renderTable(); };
  $("#qClear").onclick = () => {
    Object.assign(filters, { status: "All", doctor: "", date: "", q: "" });
    $("#qSearch").value = ""; $("#adminTopSearch").value = ""; $("#qDoctor").value = ""; $("#qDate").value = "";
    renderTable();
  };

  /* Export exactly what the filters show */
  function exportAppointmentRows(rows) {
    if (!rows.length) { toast("Nothing to export.", "error"); return; }
    const csv = makeCSV(["ID", "Patient", "Phone", "Doctor", "Service", "Date", "Time", "Reason", "Status"],
      rows.map((a) => [a.id, a.patientName, a.phone, a.doctorName, a.service, a.date, a.time, a.reason, a.status]));
    downloadFile(`clinicease-appointments-${todayISO()}.csv`, "\ufeff" + csv, "text/csv");
    toast(`Exported ${rows.length} appointment(s).`, "success");
  }
  $("#csvBtn").onclick = () => exportAppointmentRows(visibleRows());
  $("#appointmentsCsvBtn").onclick = () => $("#csvBtn").click();
  $("#appointmentsBookBtn").onclick = openBookingModal;

  /* =====================  VIEW 2: SCHEDULE  ===================== */
  let docId = doctors[0] ? doctors[0].id : null;
  const f = { start: $("#sStart"), end: $("#sEnd"), bs: $("#sBreakStart"), be: $("#sBreakEnd"), dur: $("#sDuration") };
  const checked = () => $$("#sDays input:checked").map((x) => x.value);
  const readForm = () => ({ days: checked(), start: f.start.value, end: f.end.value, breakStart: f.bs.value, breakEnd: f.be.value, duration: Number(f.dur.value) });
  let savedConfig = null;
  let scheduleLoadToken = 0;
  const normalizeSchedule = (config) => JSON.stringify({
    days: WEEKDAYS.filter((day) => config.days.includes(day)),
    start: config.start, end: config.end, breakStart: config.breakStart || "",
    breakEnd: config.breakEnd || "", duration: Number(config.duration)
  });

  function renderTabs() {
    $("#docTabs").innerHTML = doctors.map((doctor) => `<button type="button" class="schedule-doctor-tab ${doctor.id === docId ? "active" : ""}" id="schedule-tab-${esc(doctor.id)}" role="tab" aria-selected="${doctor.id === docId}" data-id="${esc(doctor.id)}">
      ${photoHTML(doctor.name, doctor.photo, "schedule-doctor-thumb")}<span><strong>${esc(doctor.name)}</strong><small>${esc(doctor.specialty)}</small></span></button>`).join("");
    $$("#docTabs .schedule-doctor-tab").forEach((button) => {
      button.onclick = () => {
        if (docId === button.dataset.id) return;
        docId = button.dataset.id;
        renderTabs();
        renderActiveDoctor();
        loadSchedule();
      };
    });
  }

  function renderActiveDoctor() {
    const doctor = doctors.find((item) => item.id === docId);
    if (!doctor) return;
    $("#scheduleActiveDoctor").innerHTML = `${photoHTML(doctor.name, doctor.photo, "schedule-active-thumb")}<span><strong>${esc(doctor.name)}</strong><small>${esc(doctor.specialty)}</small></span>`;
  }

  function scheduleState(config) {
    let issue = "";
    let slots = [];
    if (!config.start || !config.end) issue = "Enter both a start and end time.";
    else if (minutesOf(config.start) >= minutesOf(config.end)) issue = "End time must be after start time.";
    if (!issue && (config.breakStart || config.breakEnd)) {
      if (!config.breakStart || !config.breakEnd) issue = "Enter both break times, or clear both fields.";
      else if (minutesOf(config.breakStart) >= minutesOf(config.breakEnd)) issue = "Break until must be after break from.";
      else if (minutesOf(config.breakStart) < minutesOf(config.start) || minutesOf(config.breakEnd) > minutesOf(config.end)) {
        issue = "The break window must sit within the working hours.";
      }
    }
    if (!issue) {
      slots = api.previewSlots(config);
      if (!slots.length) issue = "These settings create no appointment slots. Check the break and appointment length.";
    }
    if (!issue && !config.days.length) issue = "Select at least one working day.";
    return { issue, slots };
  }

  function setForm(config) {
    $$("#sDays input").forEach((checkbox) => { checkbox.checked = config.days.includes(checkbox.value); });
    f.start.value = config.start;
    f.end.value = config.end;
    f.bs.value = config.breakStart || "";
    f.be.value = config.breakEnd || "";
    f.dur.value = String(config.duration);
    preview();
  }

  function breakLabel(config) {
    if (!config.breakStart && !config.breakEnd) return "No break";
    if (!config.breakStart || !config.breakEnd || minutesOf(config.breakEnd) <= minutesOf(config.breakStart)) return "Incomplete";
    const total = minutesOf(config.breakEnd) - minutesOf(config.breakStart);
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return hours && minutes ? `${hours}h ${minutes}m` : hours ? `${hours}h` : `${minutes}m`;
  }

  function renderScheduleKpis(config, slots) {
    const capacity = config.days.length * slots.length;
    const items = [
      [icon("calendar-check", 17), "Working Days / Wk", `${config.days.length} / 7`, "blue"],
      [icon("clock", 17), "Daily Slots", slots.length, "teal"],
      [icon("users", 17), "Weekly Capacity", capacity, "purple"],
      [icon("hourglass", 17), "Break Window", breakLabel(config), "amber"]
    ];
    $("#scheduleKpis").innerHTML = items.map(([ico, label, value, tone]) => `<article class="schedule-kpi ${tone}"><span>${ico}</span><div><small>${label}</small><strong>${value}</strong></div></article>`).join("");
  }

  function renderSlotsAndCoverage(config, slots) {
    const morning = slots.filter((time) => minutesOf(time) < 12 * 60);
    const afternoon = slots.filter((time) => minutesOf(time) >= 12 * 60);
    const slotSection = (label, values) => `<section class="schedule-slot-group"><div class="schedule-slot-group-head"><strong>${label}</strong><span>${values.length}</span></div><div class="schedule-slot-chips">${values.length ? values.map((time) => `<span class="schedule-slot-chip">${esc(fmtTime(time))}</span>`).join("") : `<span class="schedule-no-slots">No slots</span>`}</div></section>`;
    $("#scheduleSlotGroups").innerHTML = slotSection("Morning", morning) + slotSection("Afternoon", afternoon);
    const capacity = config.days.length * slots.length;
    $("#scheduleSlotSummary").textContent = config.days.length
      ? `${slots.length} slots per working day · ${capacity} weekly appointment slots`
      : `${slots.length} daily slots · choose working days to calculate weekly capacity`;
    $("#scheduleCoverageTotal").textContent = `${capacity} slots / week`;
    $("#scheduleCoverage").innerHTML = WEEKDAYS.map((day) => {
      const active = config.days.includes(day);
      const hours = active && config.start && config.end ? `${fmtTime(config.start)} – ${fmtTime(config.end)}` : "—";
      return `<tr class="${active ? "is-working" : ""}"><td><strong>${day}</strong></td><td><span class="schedule-day-status ${active ? "working" : "off"}"><i></i>${active ? "Working" : "Off"}</span></td><td>${hours}</td><td><span class="schedule-day-slots">${active ? `${slots.length} slots` : "—"}</span></td></tr>`;
    }).join("");
  }

  function preview() {
    const c = readForm();
    const state = scheduleState(c);
    const timeIsValid = !!c.start && !!c.end && minutesOf(c.start) < minutesOf(c.end);
    const visibleSlots = timeIsValid && (!state.issue || state.issue === "Select at least one working day.") ? state.slots : [];
    $("#scheduleValidation").hidden = !state.issue;
    $("#scheduleValidation").textContent = state.issue;
    renderScheduleKpis(c, visibleSlots);
    renderSlotsAndCoverage(c, visibleSlots);
    const dirty = savedConfig && normalizeSchedule(c) !== normalizeSchedule(savedConfig);
    $("#scheduleDraftState").textContent = dirty ? "Unsaved changes" : savedConfig ? "Saved schedule" : "Loading";
    $("#scheduleDraftState").classList.toggle("unsaved", !!dirty);
    $("#scheduleRevert").disabled = !dirty;
  }

  async function loadSchedule() {
    const requestedDoctor = docId;
    const token = ++scheduleLoadToken;
    $("#scheduleDraftState").textContent = "Loading";
    try {
      const config = await api.getSchedule(requestedDoctor);
      if (token !== scheduleLoadToken || requestedDoctor !== docId) return;
      savedConfig = { ...config, days: [...config.days] };
      setForm(savedConfig);
    } catch (error) {
      if (token !== scheduleLoadToken) return;
      savedConfig = null;
      preview();
      toast(error.message || "Could not load this schedule.", "error");
    }
  }

  [...Object.values(f), ...$$("#sDays input")].forEach((element) => {
    element.addEventListener("input", preview);
    element.addEventListener("change", preview);
  });

  $("#scheduleForm").onsubmit = async (e) => {
    e.preventDefault();
    const config = readForm();
    const state = scheduleState(config);
    if (state.issue) { toast(state.issue, "error"); return; }
    await withBusy($("#scheduleSave"), async () => {
      try {
        const res = await api.saveSchedule(docId, config);
        savedConfig = { ...res.schedule, days: [...res.schedule.days] };
        preview();
        toast("Schedule saved.", "success");
        if (res.outside) toast(`Warning: ${res.outside} existing booking(s) are outside the new hours. They were kept.`, "error");
        await loadAppointments();
      } catch (err) { toast(err.message, "error"); }
    });
  };

  $("#scheduleRevert").onclick = () => {
    if (savedConfig) {
      setForm(savedConfig);
      toast("Unsaved changes reverted.", "info");
    }
  };
  $("#schedulePresetWeekday").onclick = () => setForm({
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"], start: "08:30", end: "16:30",
    breakStart: "12:00", breakEnd: "13:00", duration: 30
  });
  $("#schedulePresetHalf").onclick = () => setForm({
    days: checked().length ? checked() : ["Mon", "Tue", "Wed", "Thu", "Fri"],
    start: "08:30", end: "12:30", breakStart: "", breakEnd: "", duration: 30
  });
  $("#scheduleResetDefault").onclick = async () => {
    await withBusy($("#scheduleResetDefault"), async () => {
      try {
        setForm(await api.getDefaultSchedule(docId));
        toast("Default values restored. Save to apply them.", "info");
      } catch (error) { toast(error.message || "Could not load the default schedule.", "error"); }
    });
  };
  $("#scheduleCopyAll").onclick = async () => {
    const config = readForm();
    const state = scheduleState(config);
    if (state.issue) { toast(state.issue, "error"); return; }
    const approved = await confirmDialog({
      title: "Copy schedule to all clinicians?",
      message: `This will save the current weekly schedule to all ${doctors.length} clinicians. Existing appointments will never be deleted; bookings outside the new hours will be reported after copying.`,
      confirmText: "Copy schedule"
    });
    if (!approved) return;
    await withBusy($("#scheduleCopyAll"), async () => {
      let saved = 0;
      let outside = 0;
      let failedDoctor = "";
      let failure = "";
      for (const doctor of doctors) {
        try {
          const result = await api.saveSchedule(doctor.id, config);
          saved += 1;
          outside += result.outside;
        } catch (error) {
          failedDoctor = doctor.name;
          failure = error.message || "Unknown error.";
          break;
        }
      }
      if (saved === doctors.length) {
        savedConfig = { ...config, days: [...config.days] };
        preview();
        toast(`Schedule copied to all ${saved} clinicians.`, "success");
        if (outside) toast(`Warning: ${outside} existing booking(s) fall outside the copied hours. They were kept.`, "error");
        await loadAppointments();
      } else {
        toast(`Schedule copied to ${saved} of ${doctors.length} clinicians. Stopped at ${failedDoctor}: ${failure}`, "error");
        if (saved && doctors.some((doctor) => doctor.id === docId)) {
          try {
            savedConfig = await api.getSchedule(docId);
            preview();
          } catch (error) { toast(error.message || "Could not refresh the selected schedule.", "error"); }
        }
      }
    });
  };

  renderTabs();
  renderActiveDoctor();
  loadSchedule();
  loadAppointments();
})();
