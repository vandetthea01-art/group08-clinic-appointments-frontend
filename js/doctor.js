(function () {
    if (!CE.ok) return;

    const view = $("#view");
    const user = CE.user;
    const doctorId = user && user.doctorId;
    if (!doctorId) {
        toast("This doctor account is not linked to a doctor profile.", "error");
        return;
    }

    let doctor;
    let appointments = [];
    const today = todayISO();
    const pageTitles = {
        dashboard: "My Dashboard",
        appointments: "My Appointments",
        schedule: "My Schedule",
        profile: "Profile"
    };
    let appointmentFilter = "all";
    let appointmentSearch = "";
    const statusClass = (status) => status === "Completed" ? "done" : status === "Cancelled" ? "cancelled" : "upcoming";
    const appointmentStatuses = ["Upcoming", "Completed", "Cancelled"];
    const patientAvatar = (name) => `<span class="doctor-patient-avatar">${esc(initials(name))}</span>`;
    const appointmentRow = (a) => `
    <tr>
      <td data-label="Appointment"><span class="doctor-appointment-id"><i class="doctor-status-dot ${statusClass(a.status)}"></i><span class="doctor-id">#${esc(a.id)}</span></span></td>
      <td data-label="Patient"><div class="doctor-patient">${patientAvatar(a.patientName)}<span><b>${esc(a.patientName)}</b><small>${esc(a.phone || a.email || "Contact not provided")}</small></span></div></td>
      <td data-label="Date &amp; time"><span class="doctor-date-pill">${esc(relativeDay(a.date))}</span><span class="doctor-date-time">${icon("clock", 12)}${esc(fmtTime(a.time))}</span><small class="doctor-cell-sub">${esc(fmtDate(a.date))}${a.date === today ? " · Today" : ""}</small></td>
      <td data-label="Reason"><span class="doctor-reason" title="${esc(a.reason || "Consultation")}">${esc(a.reason || "Consultation")}</span><small class="doctor-reason-category">${esc(a.service || a.specialty || "Consultation")}</small></td>
      <td data-label="Status">
        <button type="button" class="doctor-status ${statusClass(a.status)}" data-appointment-status="${esc(a.id)}" data-previous="${esc(a.status)}" aria-label="Status for ${esc(a.patientName)}" aria-haspopup="listbox" aria-expanded="false">${esc(a.status)}<span class="doctor-status-chevron" aria-hidden="true"></span></button>
      </td>
      <td data-label="Clinical notes"><div class="doctor-note-control"><textarea data-appointment-note="${esc(a.id)}" rows="1" maxlength="1000" aria-label="Clinical notes for ${esc(a.patientName)}" placeholder="Add a note...">${esc(a.notes || "")}</textarea><button type="button" class="btn btn-ghost btn-sm" data-save-note="${esc(a.id)}">${icon("check", 13)} Save note</button></div></td>
    </tr>`;

    function kpi(label, value, iconName, color) {
        return `<article class="doctor-kpi ${color}"><span class="doctor-kpi-icon">${icon(iconName, 19)}</span><span><small>${label}</small><b>${value}</b></span></article>`;
    }

    function syncDoctorShellAvatars() {
        [$("#topbar .doctor-user-chip .av"), $("#sidebar .side-user .av")].forEach((avatar) => {
            if (avatar) avatar.innerHTML = photoHTML(doctor.name, doctor.photo, "doctor-shell-avatar");
        });
    }

    function tableMarkup(list, tableClass = "") {
        if (!list.length) {
            return `<div class="doctor-empty">${icon("calendar", 26)}<b>No appointments yet</b><span>Your appointments will appear here.</span></div>`;
        }
        return `<div class="doctor-table-wrap"><table class="doctor-table ${tableClass}">
      <thead><tr><th>Appointment</th><th>Patient</th><th>Date &amp; time</th><th>Reason</th><th>Status</th><th>Clinical notes &amp; action</th></tr></thead>
      <tbody>${list.map(appointmentRow).join("")}</tbody>
    </table></div>`;
    }

    function appointmentStat(label, value, detail, iconName, tone) {
        return `<article class="doctor-appointment-stat ${tone}"><span class="doctor-appointment-stat-icon">${icon(iconName, 18)}</span><div><small>${label}</small><strong>${value}</strong><span>${detail}</span></div></article>`;
    }

    function appointmentsMarkup() {
        const todayCount = appointments.filter((appointment) => appointment.date === today && appointment.status !== "Cancelled").length;
        const pendingNotes = appointments.filter((appointment) => appointment.status !== "Cancelled" && !String(appointment.notes || "").trim()).length;
        const completedCount = appointments.filter((appointment) => appointment.status === "Completed").length;
        const filters = [
            ["all", "All Appointments"],
            ["today", "Today"],
            ["upcoming", "Upcoming"],
            ["completed", "Completed"],
            ["cancelled", "Cancelled"]
        ];
        return `
      <section class="doctor-page" data-doctor-page="appointments">
        <header class="doctor-page-heading doctor-appointments-hero">
          <div><span class="doctor-eyebrow">${icon("users", 15)} YOUR PATIENTS</span><h1>My Appointments</h1><p>Review bookings, update attendance status, and log clinical patient notes.</p></div>
          <span class="doctor-appointments-hero-mark" aria-hidden="true">${icon("calendar-check", 30)}</span>
        </header>
        <div class="doctor-appointment-stats">
          ${appointmentStat("Total Booked", appointments.length, "Patient appointments", "briefcase-medical", "blue")}
          ${appointmentStat("Today's Appointments", todayCount, "Today", "calendar-check", "cyan")}
          ${appointmentStat("Pending Notes", pendingNotes, "Requiring notes", "edit", "amber")}
          ${appointmentStat("Completed Visits", completedCount, "Completed", "check-circle", "green")}
        </div>
        <section class="doctor-panel doctor-appointments-panel">
          <div class="doctor-appointments-panel-head"><div><h2>Appointment management</h2><p>Review your schedule and update patient records.</p></div><span id="doctorAppointmentsResult" aria-live="polite"></span></div>
          <div class="doctor-appointments-toolbar">
            <label class="doctor-appointments-search">${icon("search", 17)}<input type="search" id="doctorAppointmentSearch" placeholder="Search by patient name, ID, or reason..." aria-label="Search appointments by patient, ID, or reason" value="${esc(appointmentSearch)}" /></label>
            <div class="doctor-appointment-filters" role="group" aria-label="Filter appointments">
              ${filters.map(([key, label]) => `<button type="button" class="${appointmentFilter === key ? "active" : ""}" data-appointment-filter="${key}" aria-pressed="${appointmentFilter === key}">${label}</button>`).join("")}
            </div>
            <div class="doctor-appointment-actions">
              <button type="button" class="doctor-appointment-action" id="doctorAppointmentsRefresh">${icon("arrow", 14)} Refresh list</button>
              <button type="button" class="doctor-appointment-action primary" id="doctorAppointmentsExport">${icon("download", 14)} Export Schedule</button>
              <button type="button" class="doctor-appointment-action print" id="doctorAppointmentsPrint">${icon("print", 14)} Print</button>
            </div>
          </div>
          <div id="doctorAppointmentsTableHost"></div>
        </section>
      </section>`;
    }

    function dashboardMarkup() {
        const todayList = appointments.filter((a) => a.date === today).sort((a, b) => a.time.localeCompare(b.time));
        const upcoming = appointments.filter((a) => a.status === "Upcoming" && a.date >= today);
        const todayVisits = todayList.filter((a) => a.status !== "Cancelled").length;
        return `
      <section class="doctor-page" data-doctor-page="dashboard">
        <header class="doctor-welcome">
          <div class="doctor-welcome-copy">
            <span class="doctor-eyebrow">${icon("stethoscope", 15)} DOCTOR WORKSPACE</span>
            <h1>Welcome back, ${esc(doctor.name)}!</h1>
            <p>Here is your appointment overview and patient queue for today.</p>
            <a class="btn doctor-welcome-button" href="#appointments">${icon("calendar-clock", 16)} View my appointments</a>
          </div>
          <div class="doctor-welcome-photo">${photoHTML(doctor.name, doctor.photo, "doctor-portrait")}</div>
        </header>
        <div class="doctor-kpi-grid">
          ${kpi("Today's Visits", todayVisits, "calendar-check", "blue")}
          ${kpi("Upcoming", upcoming.length, "clock", "cyan")}
          ${kpi("Completed", appointments.filter((a) => a.status === "Completed").length, "check", "green")}
          ${kpi("Cancelled", appointments.filter((a) => a.status === "Cancelled").length, "ban", "rose")}
        </div>
        <section class="doctor-panel">
          <div class="doctor-panel-heading"><div><h2>Today's patient queue</h2><p>${esc(fmtDate(today))}</p></div><a href="#appointments">View all appointments ${icon("arrow", 15)}</a></div>
          ${tableMarkup(todayList)}
        </section>
      </section>
      ${appointmentsMarkup()}
      <section class="doctor-page" data-doctor-page="schedule">
        <header class="doctor-page-heading doctor-schedule-hero">
          <div><span class="doctor-eyebrow">${icon("calendar-check", 15)} WEEKLY AVAILABILITY</span><h1>My Schedule</h1><p>Your clinic shifts and appointment availability at a glance.</p></div>
          <span class="doctor-readonly">${icon("shield", 14)} Read only</span>
        </header>
        <div class="doctor-schedule-summary" id="doctorScheduleSummary">
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon">${icon("calendar-check", 18)}</span><div><small>Active Days</small><strong>—</strong><span>of 7 days</span></div></article>
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon">${icon("clock", 18)}</span><div><small>Slot Length</small><strong>—</strong><span>per appointment</span></div></article>
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon">${icon("briefcase-medical", 18)}</span><div><small>Daily Capacity</small><strong>—</strong><span>available slots</span></div></article>
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon">${icon("pin", 18)}</span><div><small>Timezone</small><strong>Phnom Penh</strong><span>Asia/Phnom_Penh</span></div></article>
        </div>
        <div class="doctor-schedule-grid" id="doctorSchedule"><div class="doctor-panel doctor-empty">${icon("calendar", 24)}<span>Loading your schedule...</span></div></div>
      </section>
      <section class="doctor-page" data-doctor-page="profile">
        <header class="doctor-profile-hero">
          <div class="doctor-profile-hero-content">
            <div class="doctor-profile-avatar">${photoHTML(doctor.name, doctor.photo, "doctor-profile-portrait")}</div>
            <div class="doctor-profile-hero-copy">
              <span class="doctor-eyebrow">${icon("user", 15)} ACCOUNT DETAILS</span>
              <h1>Profile</h1>
              <p>Clinician identity, credentials, and practice information.</p>
              <div class="doctor-profile-identity-name"><strong>${esc(doctor.name)}</strong><span class="doctor-specialty">${esc(doctor.specialty)}</span></div>
              <div class="doctor-profile-statuses">
                <span class="active">${icon("check-circle", 13)} Active Session</span>
                <span>${icon("shield", 13)} Verified Clinician</span>
                <span>${icon("briefcase-medical", 13)} Clinic Directory</span>
              </div>
            </div>
          </div>
          <div class="doctor-profile-record-badge"><span>${icon("shield", 20)}</span><small>CLINICIAN RECORD</small><strong>Active</strong></div>
        </header>
        <div class="doctor-profile-kpis">
          <article class="doctor-profile-kpi"><span class="doctor-profile-kpi-icon">${icon("briefcase-medical", 18)}</span><div><small>Experience</small><strong>${esc(doctor.years)} years</strong></div></article>
          <article class="doctor-profile-kpi"><span class="doctor-profile-kpi-icon cyan">${icon("languages", 18)}</span><div><small>Languages</small><strong>${esc(doctor.languages)}</strong></div></article>
          <article class="doctor-profile-kpi"><span class="doctor-profile-kpi-icon violet">${icon("stethoscope", 18)}</span><div><small>Specialty</small><strong>${esc(doctor.specialty)}</strong></div></article>
          <article class="doctor-profile-kpi"><span class="doctor-profile-kpi-icon teal">${icon("check-circle", 18)}</span><div><small>Directory Status</small><strong>Active</strong></div></article>
        </div>
        <div class="doctor-profile-layout">
          <section class="doctor-panel doctor-clinician-details">
            <div class="doctor-panel-heading"><div><h2>Clinical &amp; contact details</h2><p>Professional information listed in the clinic directory.</p></div>${icon("briefcase-medical", 18)}</div>
            <dl class="doctor-profile-details">
              <div><dt>Full name</dt><dd>${esc(doctor.name)}</dd></div>
              <div><dt>Role / Specialty</dt><dd>${esc(doctor.specialty)}</dd></div>
              <div><dt>Qualification</dt><dd>${esc(doctor.qualification || doctor.specialty)}</dd></div>
              <div class="email"><dt>Email address</dt><dd><span>${esc(user.email)}</span><button type="button" class="doctor-copy-email" id="doctorCopyEmail" aria-label="Copy email address">${icon("copy", 14)} Copy</button></dd></div>
              <div><dt>Languages</dt><dd>${esc(doctor.languages)}</dd></div>
              <div><dt>Consultation focus</dt><dd>${esc(doctor.service || doctor.specialty)}</dd></div>
            </dl>
            <div class="doctor-bio-summary"><span>${icon("heart-pulse", 15)} Professional summary</span><p>${esc(doctor.bio || "Clinical consultations and patient-centered care.")}</p></div>
          </section>
          <div class="doctor-profile-aside">
            <section class="doctor-panel doctor-workspace-card">
              <div class="doctor-panel-heading"><div><h2>Workspace &amp; session</h2><p>Your current clinical workspace</p></div>${icon("shield", 18)}</div>
              <dl class="doctor-profile-details compact">
                <div><dt>Portal</dt><dd>Doctor workspace</dd></div>
                <div><dt>Schedule</dt><dd id="doctorProfileSchedule">Loading schedule…</dd></div>
                <div><dt>Timezone</dt><dd>Asia/Phnom_Penh</dd></div>
              </dl>
              <div class="doctor-workspace-session"><span class="doctor-session-dot"></span><span><b>Active session</b><small>Signed in as ${esc(user.email)}</small></span></div>
            </section>
            <section class="doctor-panel doctor-profile-actions">
              <div class="doctor-panel-heading"><div><h2>Quick actions</h2><p>Jump to a workspace view</p></div></div>
              <a href="#dashboard">${icon("layout-dashboard", 17)}<span>View My Dashboard</span>${icon("arrow", 14)}</a>
              <a href="#appointments">${icon("calendar-clock", 17)}<span>My Appointments</span>${icon("arrow", 14)}</a>
              <a href="#schedule">${icon("calendar-check", 17)}<span>My Schedule</span>${icon("arrow", 14)}</a>
            </section>
          </div>
        </div>
      </section>`;
    }

    function activatePage() {
        const requested = location.hash.replace(/^#/, "") || "dashboard";
        const route = pageTitles[requested] ? requested : "dashboard";
        $$(".doctor-page", view).forEach((section) => { section.hidden = section.dataset.doctorPage !== route; });
        $$("#sidebar .side-link").forEach((link) => link.classList.toggle("active", link.dataset.key === route));
        const crumb = $("#crumb");
        if (crumb) crumb.textContent = pageTitles[route];
        if (route === "schedule") loadSchedule();
        if (route === "profile") loadProfileSchedule();
    }

    function visibleAppointments() {
        let rows = appointments;
        if (appointmentFilter === "today") rows = rows.filter((appointment) => appointment.date === today);
        if (appointmentFilter === "upcoming") rows = rows.filter((appointment) => appointment.status === "Upcoming");
        if (appointmentFilter === "completed") rows = rows.filter((appointment) => appointment.status === "Completed");
        if (appointmentFilter === "cancelled") rows = rows.filter((appointment) => appointment.status === "Cancelled");
        const query = appointmentSearch.trim().toLowerCase();
        if (query) {
            rows = rows.filter((appointment) => [
                appointment.patientName,
                appointment.id,
                appointment.reason,
                appointment.service,
                appointment.phone,
                appointment.email
            ].some((value) => String(value || "").toLowerCase().includes(query)));
        }
        return rows;
    }

    function renderAppointmentTable() {
        const host = $("#doctorAppointmentsTableHost");
        if (!host) return;
        const rows = visibleAppointments();
        const result = $("#doctorAppointmentsResult");
        if (result) result.textContent = `${rows.length} of ${appointments.length} appointments`;
        host.innerHTML = rows.length
            ? tableMarkup(rows, "doctor-appointments-table")
            : `<div class="doctor-appointments-empty">${icon("search", 24)}<strong>No appointments match</strong><span>Try a different search or filter.</span></div>`;
        hydrateIcons(host);
        bindAppointmentControls();
    }

    function exportAppointments() {
        const rows = visibleAppointments();
        const quote = (value) => `"${String(value || "").replace(/"/g, '""')}"`;
        const headers = ["Appointment ID", "Patient", "Phone", "Date", "Time", "Reason", "Service", "Status", "Clinical notes"];
        const csvRows = rows.map((appointment) => [
            appointment.id,
            appointment.patientName,
            appointment.phone,
            appointment.date,
            appointment.time,
            appointment.reason,
            appointment.service,
            appointment.status,
            appointment.notes
        ].map(quote).join(","));
        const csv = `\uFEFF${[headers.map(quote).join(","), ...csvRows].join("\r\n")}`;
        const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = `clinicease-appointments-${today}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
        toast("Schedule export prepared.", "success");
    }

    function bindAppointmentToolbar() {
        const search = $("#doctorAppointmentSearch");
        if (search) {
            search.oninput = () => {
                appointmentSearch = search.value;
                renderAppointmentTable();
            };
        }
        $$("[data-appointment-filter]", view).forEach((button) => {
            button.onclick = () => {
                appointmentFilter = button.dataset.appointmentFilter;
                $$("[data-appointment-filter]", view).forEach((filterButton) => {
                    const active = filterButton.dataset.appointmentFilter === appointmentFilter;
                    filterButton.classList.toggle("active", active);
                    filterButton.setAttribute("aria-pressed", String(active));
                });
                renderAppointmentTable();
            };
        });
        const refresh = $("#doctorAppointmentsRefresh");
        if (refresh) {
            refresh.onclick = async () => {
                refresh.disabled = true;
                await refreshAppointments();
                if (refresh.isConnected) refresh.disabled = false;
            };
        }
        const exportButton = $("#doctorAppointmentsExport");
        if (exportButton) exportButton.onclick = exportAppointments;
        const printButton = $("#doctorAppointmentsPrint");
        if (printButton) printButton.onclick = () => window.print();
        renderAppointmentTable();
    }

    async function loadSchedule() {
        const host = $("#doctorSchedule");
        if (!host || host.dataset.loaded === "true" || host.dataset.loading === "true") return;
        host.dataset.loading = "true";
        try {
            const schedule = await api.getSchedule(doctorId);
            const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
            const activeDays = Array.isArray(schedule.days) ? schedule.days : [];
            const summary = $("#doctorScheduleSummary");
            const capacity = api.previewSlots(schedule).length;
            const minutes = (time) => {
                const parts = String(time || "0:0").split(":").map(Number);
                return (parts[0] || 0) * 60 + (parts[1] || 0);
            };
            const start = minutes(schedule.start);
            const end = minutes(schedule.end);
            const hasBreak = Boolean(schedule.breakStart && schedule.breakEnd && minutes(schedule.breakEnd) > minutes(schedule.breakStart));
            const breakStart = hasBreak ? minutes(schedule.breakStart) : end;
            const breakEnd = hasBreak ? minutes(schedule.breakEnd) : end;
            const totalMinutes = Math.max(end - start, 1);
            const morningMinutes = Math.max(breakStart - start, 0);
            const breakMinutes = hasBreak ? Math.max(breakEnd - breakStart, 0) : 0;
            const afternoonMinutes = Math.max(end - breakEnd, 0);
            const percent = (value) => `${Math.max(0, Math.min(100, value / totalMinutes * 100)).toFixed(2)}%`;
            const timeLabel = (time) => esc(fmtTime(time));
            const noticeHours = Number(api.config.noticeHours);
            if (summary) {
                summary.innerHTML = `
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon">${icon("calendar-check", 18)}</span><div><small>Active Days</small><strong>${activeDays.length} / 7 days</strong><span>weekly availability</span></div></article>
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon cyan">${icon("clock", 18)}</span><div><small>Slot Length</small><strong>${esc(schedule.duration)} mins</strong><span>per appointment</span></div></article>
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon violet">${icon("briefcase-medical", 18)}</span><div><small>Daily Capacity</small><strong>${capacity} slots</strong><span>based on clinic hours</span></div></article>
          <article class="doctor-schedule-stat"><span class="doctor-schedule-stat-icon teal">${icon("pin", 18)}</span><div><small>Timezone</small><strong>Phnom Penh</strong><span>Asia/Phnom_Penh</span></div></article>`;
            }
            host.innerHTML = `
        <section class="doctor-panel doctor-hours-card">
          <div class="doctor-panel-heading"><div><h2>Weekly availability</h2><p>Your recurring clinic days and shift hours.</p></div><span class="doctor-readonly">${icon("shield", 14)} Read only</span></div>
          <div class="doctor-week">${days.map((day) => {
                const available = activeDays.includes(day);
                return `<div class="doctor-week-day ${available ? "working" : ""}"><span class="doctor-day-check">${icon(available ? "check" : "x", 13)}</span><b>${day}</b><span>${available ? "Available" : "Off"}</span></div>`;
            }).join("")}</div>
          <div class="doctor-timeline-heading"><div><h3>Daily shift timeline</h3><span>${timeLabel(schedule.start)} – ${timeLabel(schedule.end)}</span></div><small>${capacity} appointment slots</small></div>
          <div class="doctor-shift-track" role="img" aria-label="Clinic schedule from ${timeLabel(schedule.start)} to ${timeLabel(schedule.end)} with ${hasBreak ? `break from ${timeLabel(schedule.breakStart)} to ${timeLabel(schedule.breakEnd)}` : "no scheduled break"}">
            <span class="doctor-shift-segment morning" style="width:${percent(morningMinutes)}"></span>
            ${hasBreak ? `<span class="doctor-shift-segment break" style="width:${percent(breakMinutes)}"></span>` : ""}
            <span class="doctor-shift-segment afternoon" style="width:${percent(afternoonMinutes)}"></span>
          </div>
          <div class="doctor-shift-legend">
            <div><i class="morning"></i><span><b>Morning clinic</b><small>${timeLabel(schedule.start)} – ${timeLabel(schedule.breakStart || schedule.end)}</small></span></div>
            ${hasBreak ? `<div><i class="break"></i><span><b>Break</b><small>${timeLabel(schedule.breakStart)} – ${timeLabel(schedule.breakEnd)}</small></span></div>` : ""}
            ${hasBreak ? `<div><i class="afternoon"></i><span><b>Afternoon clinic</b><small>${timeLabel(schedule.breakEnd)} – ${timeLabel(schedule.end)}</small></span></div>` : ""}
          </div>
        </section>
        <div class="doctor-schedule-aside">
          <section class="doctor-panel doctor-shift-policy">
            <div class="doctor-panel-heading"><div><h2>Shift policy &amp; security</h2><p>Clinic schedule details</p></div>${icon("shield", 18)}</div>
            <div class="doctor-policy-note">${icon("shield", 15)}<span>Schedule is managed by clinic administration and is read only in this workspace.</span></div>
            <dl class="doctor-policy-list">
              <div><dt>Clinic hours</dt><dd>${timeLabel(schedule.start)} – ${timeLabel(schedule.end)}</dd></div>
              <div><dt>Break window</dt><dd>${hasBreak ? `${timeLabel(schedule.breakStart)} – ${timeLabel(schedule.breakEnd)}` : "No scheduled break"}</dd></div>
              <div><dt>Appointment length</dt><dd>${esc(schedule.duration)} minutes</dd></div>
            </dl>
            <p class="doctor-policy-footnote">${Number.isFinite(noticeHours) && noticeHours > 0 ? `Appointments require ${noticeHours} hours’ notice for changes or cancellation.` : `Appointments are scheduled in ${esc(schedule.duration)}-minute slots.`}</p>
          </section>
          <section class="doctor-panel doctor-schedule-actions">
            <div class="doctor-panel-heading"><div><h2>Quick actions</h2><p>Continue to your workspace</p></div></div>
            <a href="#appointments">${icon("calendar-clock", 17)}<span>View My Appointments</span>${icon("arrow", 14)}</a>
            <a href="#dashboard">${icon("layout-dashboard", 17)}<span>Back to My Dashboard</span>${icon("arrow", 14)}</a>
            <a href="#profile">${icon("edit", 17)}<span>Edit Profile</span>${icon("arrow", 14)}</a>
          </section>
        </div>`;
            hydrateIcons(host);
            host.dataset.loaded = "true";
        } catch (error) {
            toast(error.message || "Could not load your schedule.", "error");
            host.innerHTML = `<div class="doctor-empty">${icon("triangle-alert", 24)}<span>Unable to load your schedule. Please try again later.</span></div>`;
        } finally {
            host.dataset.loading = "false";
        }
    }

    async function loadProfileSchedule() {
        const host = $("#doctorProfileSchedule");
        if (!host || host.dataset.loaded === "true" || host.dataset.loading === "true") return;
        host.dataset.loading = "true";
        try {
            const schedule = await api.getSchedule(doctorId);
            const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
            const activeDays = week.filter((day) => Array.isArray(schedule.days) && schedule.days.includes(day));
            const indexes = activeDays.map((day) => week.indexOf(day));
            const consecutive = indexes.length > 1 && indexes.every((index, position) => position === 0 || index === indexes[position - 1] + 1);
            const dayLabel = consecutive ? `${activeDays[0]}–${activeDays[activeDays.length - 1]}` : activeDays.join(", ");
            host.textContent = `${dayLabel}, ${fmtTime(schedule.start)}–${fmtTime(schedule.end)}`;
            host.dataset.loaded = "true";
        } catch (error) {
            toast(error.message || "Could not load your profile schedule.", "error");
            host.textContent = "Unable to load current schedule";
        } finally {
            host.dataset.loading = "false";
        }
    }

    function bindProfileActions() {
        const copyButton = $("#doctorCopyEmail");
        if (!copyButton) return;
        copyButton.onclick = async () => {
            try {
                if (!navigator.clipboard || !navigator.clipboard.writeText) {
                    throw new Error("Clipboard access is unavailable in this browser.");
                }
                await navigator.clipboard.writeText(user.email);
                toast("Email address copied.", "success");
            } catch (error) {
                toast(error.message || "Could not copy the email address.", "error");
            }
        };
    }

    function bindAppointmentControls() {
        $$("[data-appointment-status]", view).forEach((button) => { button.onclick = () => openStatusMenu(button); });
        $$("[data-save-note]", view).forEach((button) => {
            button.onclick = async () => {
                const id = button.dataset.saveNote;
                const field = $$("[data-appointment-note]", view).find((note) => note.dataset.appointmentNote === id);
                if (!field) return;
                button.disabled = true;
                try {
                    await api.doctorUpdateAppointment(id, { notes: field.value });
                    toast("Doctor note saved.", "success");
                    await refreshAppointments();
                } catch (error) {
                    toast(error.message || "Could not save doctor note.", "error");
                } finally {
                    button.disabled = false;
                }
            };
        });
    }

    let activeStatusButton = null;
    let statusOutsideHandler = null;
    function closeStatusMenu(restoreFocus = false) {
        document.getElementById("doctorStatusMenu")?.remove();
        if (statusOutsideHandler) document.removeEventListener("pointerdown", statusOutsideHandler);
        statusOutsideHandler = null;
        if (activeStatusButton) {
            activeStatusButton.setAttribute("aria-expanded", "false");
            activeStatusButton.removeAttribute("aria-controls");
            if (restoreFocus && activeStatusButton.isConnected) activeStatusButton.focus();
        }
        activeStatusButton = null;
    }

    function openStatusMenu(button) {
        if (activeStatusButton === button) { closeStatusMenu(); return; }
        closeStatusMenu();
        activeStatusButton = button;
        const menu = document.createElement("div");
        menu.id = "doctorStatusMenu";
        menu.className = "doctor-status-menu";
        menu.setAttribute("role", "listbox");
        menu.setAttribute("aria-label", "Appointment status");
        menu.innerHTML = appointmentStatuses.map((status) => `<button type="button" role="option" aria-selected="${status === button.dataset.previous}" data-status-choice="${status}" class="doctor-status-option ${statusClass(status)}"><span class="doctor-status-option-dot"></span><span>${status}</span><span class="doctor-status-option-check">${status === button.dataset.previous ? icon("check", 15) : ""}</span></button>`).join("");
        document.body.appendChild(menu);
        button.setAttribute("aria-expanded", "true");
        button.setAttribute("aria-controls", menu.id);
        const rect = button.getBoundingClientRect();
        const menuHeight = menu.offsetHeight;
        menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8))}px`;
        menu.style.top = `${rect.bottom + menuHeight + 8 <= window.innerHeight ? rect.bottom + 6 : Math.max(8, rect.top - menuHeight - 6)}px`;
        const options = [...menu.querySelectorAll("[data-status-choice]")];
        (options.find((option) => option.getAttribute("aria-selected") === "true") || options[0]).focus();
        menu.addEventListener("keydown", (event) => {
            const index = options.indexOf(document.activeElement);
            if (event.key === "Escape") { event.preventDefault(); closeStatusMenu(true); }
            else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                options[(index + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length].focus();
            } else if (event.key === "Home" || event.key === "End") {
                event.preventDefault(); options[event.key === "Home" ? 0 : options.length - 1].focus();
            }
        });
        options.forEach((option) => option.addEventListener("click", () => chooseStatus(button, option.dataset.statusChoice)));
        menu.addEventListener("focusout", () => setTimeout(() => {
            if (activeStatusButton === button && !menu.contains(document.activeElement) && document.activeElement !== button) closeStatusMenu();
        }, 0));
        statusOutsideHandler = function outside(event) {
            if (!menu.contains(event.target) && event.target !== button) {
                closeStatusMenu();
            }
        };
        document.addEventListener("pointerdown", statusOutsideHandler);
        window.addEventListener("scroll", () => closeStatusMenu(), { once: true, capture: true });
    }

    async function chooseStatus(button, status) {
        const previous = button.dataset.previous;
        closeStatusMenu();
        button.dataset.previous = status;
        button.classList.remove("upcoming", "done", "cancelled");
        button.classList.add(statusClass(status));
        button.firstChild.textContent = status;
        button.disabled = true;
        try {
            await api.doctorUpdateAppointment(button.dataset.appointmentStatus, { status });
            toast("Appointment status updated.", "success");
            await refreshAppointments();
        } catch (error) {
            button.dataset.previous = previous;
            button.classList.remove("upcoming", "done", "cancelled");
            button.classList.add(statusClass(previous));
            button.firstChild.textContent = previous;
            toast(error.message || "Could not update appointment status.", "error");
        } finally {
            if (button.isConnected) button.disabled = false;
        }
    }

    async function refreshAppointments() {
        try {
            appointments = await api.doctorAppointments();
            view.innerHTML = dashboardMarkup();
            if (window.CE_I18N) window.CE_I18N.refresh(view);
            activatePage();
            bindAppointmentControls();
            hydrateIcons(view);
            bindAppointmentToolbar();
            bindProfileActions();
        } catch (error) {
            toast(error.message || "Could not load your appointments.", "error");
        }
    }

    async function init() {
        try {
            const doctors = await api.getDoctors();
            doctor = doctors.find((item) => item.id === doctorId);
            if (!doctor) {
                toast("Your account is not linked to an available doctor profile.", "error");
                return;
            }
            syncDoctorShellAvatars();
            await refreshAppointments();
        } catch (error) {
            toast(error.message || "Could not load the doctor portal.", "error");
        }
    }

    window.addEventListener("hashchange", activatePage);
    init();
})();
