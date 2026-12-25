(async function () {
    if (!CE.ok) return;
    const view = $("#view");
    const page = document.body.dataset.nav;
    const user = api.currentUser();
    const doctors = await api.getDoctors();
    const services = await api.getServices();
    const panel = (title, subtitle, content) => `<div class="app-head"><div><p class="eyebrow">CLINICEASE PORTAL</p><h2>${title}</h2><p>${subtitle}</p></div></div>${content}`;

    if (page === "doctors") {
        view.innerHTML = panel("Our doctors", "Experienced professionals ready to support your care.", `
      <div class="extra-grid patient-doctor-grid">
        ${doctors.map((d) => `
          <article class="card doctor-card patient-doctor-card">
            <div class="patient-doctor-photo-frame">
              ${photoHTML(d.name, d.photo, "doctor-large")}
              <span class="patient-doctor-photo-vignette" aria-hidden="true"></span>
            </div>
            <div class="patient-doctor-content">
              <span class="pill patient-doctor-specialty">${esc(d.specialty)}</span>
              <h3>${esc(d.name)}</h3>
              <p class="patient-doctor-bio">${esc(d.bio)}</p>
              <div class="patient-doctor-meta">
                <span>${icon("briefcase-medical", 15)}<span>${esc(d.years)} years experience</span></span>
                <span>${icon("languages", 15)}<span>${esc(d.languages)}</span></span>
              </div>
              <a class="btn btn-primary btn-block patient-doctor-book" href="appointment.html">${icon("calendar-plus", 15)} Book appointment</a>
            </div>
          </article>`).join("")}
      </div>`);
    } else if (page === "services") {
        const presentation = {
            "General Checkup": { category: "Primary Care", theme: "checkup" },
            "Heart Care": { category: "Specialty", theme: "heart" },
            "Dental Care": { category: "Dental", theme: "dental" },
            "Family Medicine": { category: "Primary Care", theme: "family" },
            "Internal Medicine": { category: "Specialty", theme: "internal" },
            "Triage & Care": { category: "Primary Care", theme: "triage" },
            "Pediatric Care": { category: "Preventive", theme: "pediatric" },
            "Dermatology & Skin Care": { category: "Specialty", theme: "dermatology" },
            "Women's Health": { category: "Preventive", theme: "womens-health" }
        };
        const serviceCatalog = (Array.isArray(services) ? services : []).map((service) => {
            const info = presentation[service.name] || { category: "Primary Care", theme: "care" };
            const provider = doctors.find((doctor) => doctor.service === service.name);
            const params = new URLSearchParams({ service: service.name });
            if (provider) params.set("doctor", provider.id);
            return {
                ...service,
                category: info.category,
                theme: info.theme,
                description: service.desc || "Explore this care option and review appointment availability.",
                bookingUrl: `appointment.html?${params.toString()}`
            };
        });
        const categoryNames = ["All", "Primary Care", "Specialty", "Dental", "Preventive"];
        const artMarks = {
            checkup: "M0 68h92l16-16 18 42 21-70 20 48 16-13h113",
            heart: "M0 68h74l15-14 17 42 21-70 20 49 15-15h134",
            dental: "M0 72c28-30 52-30 80 0s52 30 80 0 52-30 80 0 40 20 66 0",
            family: "M0 78c45-47 88-47 133 0s88 47 133 0 46-40 66-20",
            internal: "M0 71h62l12-12 16 28 16-52 18 39 15-14h74l12-12 16 28 16-50 17 35h53",
            triage: "M0 74h58l14-13 18 34 18-61 20 47 15-16h72l12-12 18 28 15-47 17 34h54",
            pediatric: "M0 77c33-42 68-42 101 0s68 42 101 0 68-42 101 0",
            dermatology: "M0 74h66l15-14 16 32 19-62 18 42 17-11h62l12-10 15 24 16-39 17 26h76",
            "womens-health": "M0 78c34-43 68-43 102 0s68 43 102 0 68-43 102 0",
            care: "M0 74h76l16-16 18 35 19-58 18 42 16-12h124"
        };
        const serviceCard = (service) => `
      <article class="card service-card">
        <div class="service-art service-art--${service.theme}" aria-hidden="true">
          <svg class="service-art-pattern" viewBox="0 0 360 150" fill="none" focusable="false">
            <circle class="service-art-orbit" cx="285" cy="68" r="52" />
            <circle class="service-art-orbit service-art-orbit--small" cx="285" cy="68" r="30" />
            <path class="service-art-trace" d="${artMarks[service.theme] || artMarks.care}" />
            <path class="service-art-grid" d="M215 20v96M235 20v96M255 20v96M275 20v96M295 20v96M315 20v96M335 20v96M205 40h145M205 60h145M205 80h145M205 100h145" />
          </svg>
          <span class="service-art-category">${esc(service.category)}</span>
          <span class="service-art-icon">${icon(service.icon || "briefcase-medical", 30)}</span>
        </div>
        <div class="service-card-content">
          <div class="service-card-title-row">
            <span class="service-card-icon">${icon(service.icon || "briefcase-medical", 19)}</span>
            <h3>${esc(service.name)}</h3>
          </div>
          <p class="service-card-description">${esc(service.description)}</p>
          <div class="service-card-meta">
            <span>${icon("clock", 14)} Live provider availability</span>
            <span>${icon("calendar-check", 14)} Up to ${Number(api.config.bookingWindowDays) || 14} days ahead</span>
          </div>
          <a class="service-book-button" href="${service.bookingUrl}" aria-label="Book ${esc(service.name)}">
            <span>Book this service</span>${icon("arrow", 16)}
          </a>
        </div>
      </article>`;
        view.innerHTML = `
      <section class="services-page" aria-labelledby="servicesTitle">
        <header class="services-hero">
          <div class="services-hero-copy">
            <span class="services-kicker">${icon("heart-pulse", 15)} CLINICEASE PATIENT PORTAL</span>
            <h1 id="servicesTitle">Medical services</h1>
            <p>Thoughtful care pathways, clear booking details, and convenient appointments in one place.</p>
            <div class="services-hero-stats" aria-label="Booking information">
              <span>${icon("briefcase-medical", 15)} <b>${serviceCatalog.length}</b> Services</span>
              <span>${icon("clock", 15)} <b>30 min</b> standard slots</span>
              <span>${icon("calendar-check", 15)} Book up to <b>${Number(api.config.bookingWindowDays) || 14} days</b> ahead</span>
            </div>
          </div>
          <div class="services-hero-seal" aria-hidden="true">
            <span>${icon("shield", 25)}</span>
            <b>Care, connected</b>
            <small>Appointments made simpler</small>
          </div>
        </header>

        <section class="services-toolbar" aria-label="Search and filter services">
          <label class="services-search">
            ${icon("search", 19)}
            <input id="serviceSearch" type="search" placeholder="Search services..." aria-label="Search services" autocomplete="off" />
          </label>
          <div class="services-filter-list" role="group" aria-label="Filter by category">
            ${categoryNames.map((category) => `<button type="button" class="service-filter${category === "All" ? " active" : ""}" data-category="${esc(category)}" aria-pressed="${category === "All"}">${esc(category)}<span>${category === "All" ? serviceCatalog.length : serviceCatalog.filter((service) => service.category === category).length}</span></button>`).join("")}
          </div>
        </section>

        <div class="services-results-heading">
          <div><span class="services-section-kicker">CARE DIRECTORY</span><h2>Explore services</h2></div>
          <p id="serviceResultCount" aria-live="polite"></p>
        </div>
        <div class="extra-grid service-grid" id="serviceCatalogGrid"></div>
        <p class="services-disclaimer">${icon("shield", 14)} Service details are general information. Your selected clinic and provider will confirm available appointment times.</p>
      </section>`;

        const serviceGrid = $("#serviceCatalogGrid");
        const serviceSearch = $("#serviceSearch");
        const serviceResultCount = $("#serviceResultCount");
        let activeServiceCategory = "All";
        const renderServiceCatalog = () => {
            const query = serviceSearch.value.trim().toLocaleLowerCase();
            const matches = serviceCatalog.filter((service) => {
                const categoryMatches = activeServiceCategory === "All" || service.category === activeServiceCategory;
                const searchMatches = !query || `${service.name} ${service.description} ${service.category}`.toLocaleLowerCase().includes(query);
                return categoryMatches && searchMatches;
            });
            serviceGrid.innerHTML = matches.length
                ? matches.map(serviceCard).join("")
                : `<div class="card services-empty-state">${icon("search", 24)}<h3>No matching services</h3><p>Try another search or choose a different category.</p></div>`;
            serviceResultCount.textContent = `${matches.length} ${matches.length === 1 ? "service" : "services"}`;
        };
        serviceSearch.addEventListener("input", renderServiceCatalog);
        $$(".service-filter").forEach((button) => {
            button.addEventListener("click", () => {
                activeServiceCategory = button.dataset.category;
                $$(".service-filter").forEach((filter) => {
                    const selected = filter === button;
                    filter.classList.toggle("active", selected);
                    filter.setAttribute("aria-pressed", String(selected));
                });
                renderServiceCatalog();
            });
        });
        renderServiceCatalog();
    } else if (page === "notifications") {
        const readStorageKey = `ce3_patient_notification_reads:${String(user.email || "").trim().toLowerCase()}`;
        let appointments = [];
        let loadError = "";
        let readStateError = "";
        let feedback = "";
        let feedbackKind = "";
        let readIds = new Set();
        try {
            appointments = await api.myAppointments();
            if (!Array.isArray(appointments)) throw new Error("The notifications response is invalid.");
        } catch (error) {
            loadError = error.message || "Notifications could not be loaded.";
        }
        try {
            const savedReads = localStorage.getItem(readStorageKey);
            if (savedReads) {
                const parsedReads = JSON.parse(savedReads);
                if (!Array.isArray(parsedReads)) throw new Error("Saved notification read state is invalid.");
                readIds = new Set(parsedReads.filter((id) => typeof id === "string"));
            }
        } catch (error) {
            readStateError = error.message || "Saved notification read state could not be loaded.";
        }

        const alertTypes = {
            Upcoming: { tone: "upcoming", title: "Appointment scheduled", icon: "calendar-check" },
            Cancelled: { tone: "cancelled", title: "Appointment cancelled", icon: "circle-alert" },
            Completed: { tone: "completed", title: "Appointment completed", icon: "check-circle" }
        };
        const filters = ["All", "Upcoming", "Cancelled", "Completed"];
        let activeFilter = "All";
        view.innerHTML = `
      <section class="patient-notifications-page" aria-labelledby="notificationsTitle">
        <header class="notifications-hero">
          <div class="notifications-hero-copy">
            <span class="notifications-kicker">${icon("bell", 15)} CLINICEASE PATIENT PORTAL</span>
            <h1 id="notificationsTitle">Notifications</h1>
            <p>Your appointment updates, upcoming visits and care activity in one place.</p>
          </div>
          <div class="notifications-hero-actions">
            <button type="button" class="notifications-action secondary" id="refreshNotifications">${icon("refresh-cw", 16)} Refresh</button>
            <button type="button" class="notifications-action primary" id="markAllNotificationsRead">${icon("check-circle", 16)} Mark all as read</button>
          </div>
        </header>

        <section class="notification-summary-grid" aria-label="Notification summary">
          <article class="notification-summary-card">
            <span class="notification-summary-icon">${icon("bell", 18)}</span>
            <div><small>Total Alerts</small><strong id="totalAlertCount">—</strong><span>Appointment activity</span></div>
          </article>
          <article class="notification-summary-card upcoming">
            <span class="notification-summary-icon">${icon("calendar-clock", 18)}</span>
            <div><small>Upcoming Visits</small><strong id="upcomingAlertCount">—</strong><span>Scheduled appointments</span></div>
          </article>
          <article class="notification-summary-card cancelled">
            <span class="notification-summary-icon">${icon("circle-alert", 18)}</span>
            <div><small>Cancelled</small><strong id="cancelledAlertCount">—</strong><span>Cancelled appointments</span></div>
          </article>
          <article class="notification-summary-card completed">
            <span class="notification-summary-icon">${icon("check-circle", 18)}</span>
            <div><small>Completed</small><strong id="completedAlertCount">—</strong><span>Completed visits</span></div>
          </article>
        </section>

        <section class="notifications-toolbar" aria-label="Search and filter notifications">
          <div class="notifications-search">
            ${icon("search", 18)}
            <input id="notificationSearch" type="search" placeholder="Search doctor, service or date..." aria-label="Search notifications" autocomplete="off" />
            <button type="button" id="clearNotificationSearch" aria-label="Clear search" title="Clear search">${icon("x", 15)}</button>
          </div>
          <div class="notification-filter-pills" role="group" aria-label="Filter notifications by status">
            ${filters.map((filter) => `<button type="button" class="notification-filter${filter === "All" ? " active" : ""}" data-filter="${filter}" aria-pressed="${filter === "All"}">${filter}<span data-filter-count="${filter}">—</span></button>`).join("")}
          </div>
        </section>

        <section class="notifications-activity" aria-labelledby="notificationActivityTitle">
          <div class="notifications-activity-heading">
            <div><span class="notifications-section-kicker">CLINICAL ACTIVITY</span><h2 id="notificationActivityTitle">Recent updates</h2></div>
            <span id="notificationResultCount">—</span>
          </div>
          <p id="notificationFeedback" class="notification-feedback" role="status" aria-live="polite" hidden></p>
          <div id="notificationList" class="patient-notification-list"></div>
        </section>
      </section>`;

        const notificationSearch = $("#notificationSearch");
        const notificationList = $("#notificationList");
        const resultCount = $("#notificationResultCount");
        const setFeedback = (message, kind = "") => {
            feedback = message;
            feedbackKind = kind;
            const node = $("#notificationFeedback");
            node.textContent = feedback;
            node.className = `notification-feedback ${feedbackKind}`.trim();
            node.hidden = !feedback;
        };
        const getAlertType = (status) => alertTypes[status] || {
            tone: "upcoming",
            title: "Appointment update",
            icon: "calendar-clock"
        };
        const renderNotificationCard = (appointment) => {
            const alert = getAlertType(appointment.status);
            const isUnread = !readIds.has(String(appointment.id));
            const status = appointment.status || "Updated";
            const searchText = `${appointment.doctorName || ""} ${appointment.service || ""} ${appointment.date || ""} ${status}`.toLocaleLowerCase();
            return `
        <article class="patient-notification-card ${alert.tone}${isUnread ? " unread" : ""}" data-status="${esc(status)}" data-search="${esc(searchText)}">
          <span class="patient-notification-symbol">${icon(alert.icon, 20)}</span>
          <div class="patient-notification-main">
            <div class="patient-notification-title-row">
              <h3>${esc(alert.title)}</h3>
              ${isUnread ? '<span class="notification-unread-dot" role="img" aria-label="Unread"></span>' : ""}
              <span class="patient-notification-id">${esc(appointment.id || "")}</span>
            </div>
            <p class="patient-notification-doctor">${esc(appointment.doctorName || "Clinic team")} <span>·</span> ${esc(appointment.service || "Appointment")}</p>
            <div class="patient-notification-meta">
              <span>${icon("calendar", 14)} ${esc(fmtDate(appointment.date))}</span>
              <span>${icon("clock", 14)} ${esc(fmtTime(appointment.time))}</span>
            </div>
          </div>
          <span class="patient-notification-badge">${icon(alert.icon, 14)}${esc(status)}</span>
        </article>`;
        };
        const renderNotificationList = () => {
            const query = notificationSearch.value.trim().toLocaleLowerCase();
            const visibleAppointments = appointments.filter((appointment) => {
                const statusMatches = activeFilter === "All" || appointment.status === activeFilter;
                const searchText = `${appointment.doctorName || ""} ${appointment.service || ""} ${appointment.date || ""} ${appointment.status || ""}`.toLocaleLowerCase();
                return statusMatches && (!query || searchText.includes(query));
            });
            notificationList.innerHTML = loadError
                ? `<div class="notification-empty-state error">
            <svg viewBox="0 0 120 100" aria-hidden="true"><path d="M60 8 108 88H12L60 8Z"/><path d="M60 38v23M60 73h.1"/></svg>
            <h3>Notifications unavailable</h3><p>${esc(loadError)}</p><button type="button" class="notification-reset-filters" id="retryNotifications">Try again</button>
          </div>`
                : visibleAppointments.length
                    ? visibleAppointments.map(renderNotificationCard).join("")
                    : `<div class="notification-empty-state">
              <svg viewBox="0 0 120 100" aria-hidden="true"><rect x="28" y="25" width="64" height="58" rx="14"/><path d="M42 25a18 18 0 0 1 36 0M44 47h32M44 59h24M44 71h16"/><path d="m85 19 5 5 10-11"/></svg>
              <h3>${appointments.length ? "No matching alerts" : "You're all caught up"}</h3>
              <p>${appointments.length ? "Try another search or choose a different status filter." : "Appointment updates will appear here when available."}</p>
              ${appointments.length && (query || activeFilter !== "All") ? `<button type="button" class="notification-reset-filters" id="resetNotificationFilters">Clear filters</button>` : ""}
            </div>`;
            resultCount.textContent = loadError ? "Unable to load" : `${visibleAppointments.length} ${visibleAppointments.length === 1 ? "update" : "updates"}`;
            const unreadCount = appointments.filter((appointment) => !readIds.has(String(appointment.id))).length;
            const markAllButton = $("#markAllNotificationsRead");
            markAllButton.disabled = Boolean(loadError || readStateError || unreadCount === 0);
            $("#totalAlertCount").textContent = loadError ? "—" : appointments.length;
            $("#upcomingAlertCount").textContent = loadError ? "—" : appointments.filter((appointment) => appointment.status === "Upcoming").length;
            $("#cancelledAlertCount").textContent = loadError ? "—" : appointments.filter((appointment) => appointment.status === "Cancelled").length;
            $("#completedAlertCount").textContent = loadError ? "—" : appointments.filter((appointment) => appointment.status === "Completed").length;
            filters.forEach((filter) => {
                const count = filter === "All"
                    ? appointments.length
                    : appointments.filter((appointment) => appointment.status === filter).length;
                const countNode = $(`[data-filter-count="${filter}"]`);
                if (countNode) countNode.textContent = loadError ? "—" : count;
            });
            if (loadError) setFeedback(loadError, "error");
            else if (readStateError) setFeedback(`Read status could not be saved or loaded: ${readStateError}`, "error");
            else if (feedback) setFeedback(feedback, feedbackKind);
            else setFeedback("");
            const clearButton = $("#resetNotificationFilters");
            if (clearButton) clearButton.onclick = () => {
                notificationSearch.value = "";
                activeFilter = "All";
                $$(".notification-filter").forEach((button) => {
                    const selected = button.dataset.filter === "All";
                    button.classList.toggle("active", selected);
                    button.setAttribute("aria-pressed", String(selected));
                });
                renderNotificationList();
            };
            const retryButton = $("#retryNotifications");
            if (retryButton) retryButton.onclick = refreshNotifications;
        };
        const refreshNotifications = async () => {
            const button = $("#refreshNotifications");
            button.disabled = true;
            try {
                appointments = await api.myAppointments();
                if (!Array.isArray(appointments)) throw new Error("The notifications response is invalid.");
                loadError = "";
                setFeedback("Activity refreshed.", "success");
                renderNotificationList();
            } catch (error) {
                loadError = error.message || "Notifications could not be refreshed.";
                setFeedback(loadError, "error");
                renderNotificationList();
            } finally {
                button.disabled = false;
            }
        };
        $("#refreshNotifications").onclick = refreshNotifications;
        $("#markAllNotificationsRead").onclick = () => {
            try {
                const ids = appointments.map((appointment) => String(appointment.id));
                localStorage.setItem(readStorageKey, JSON.stringify(ids));
                readIds = new Set(ids);
                readStateError = "";
                setFeedback("All appointment alerts are marked as read.", "success");
                renderNotificationList();
            } catch (error) {
                readStateError = error.message || "Read status could not be saved.";
                setFeedback(`Could not mark notifications as read: ${readStateError}`, "error");
                renderNotificationList();
            }
        };
        $("#clearNotificationSearch").onclick = () => {
            notificationSearch.value = "";
            renderNotificationList();
            notificationSearch.focus();
        };
        notificationSearch.addEventListener("input", renderNotificationList);
        $$(".notification-filter").forEach((button) => {
            button.onclick = () => {
                activeFilter = button.dataset.filter;
                $$(".notification-filter").forEach((filter) => {
                    const selected = filter === button;
                    filter.classList.toggle("active", selected);
                    filter.setAttribute("aria-pressed", String(selected));
                });
                renderNotificationList();
            };
        });
        renderNotificationList();
    } else if (page === "profile") {
        let savedProfile = { ...user };
        const profileComplete = (profile) => Boolean(profile.name && profile.email && profile.phone);
        const profileStatus = profileComplete(savedProfile) ? "Complete" : "Needs details";
        view.innerHTML = `
      <section class="patient-profile-page">
        <header class="patient-profile-heading">
          <div>
            <span class="patient-profile-eyebrow">${icon("user", 14)} ACCOUNT &amp; IDENTITY</span>
            <h2>My profile</h2>
            <p>Manage your personal information, preferences and account security.</p>
          </div>
        </header>

        <section class="patient-profile-identity" aria-label="Patient identity">
          <span class="patient-profile-avatar patient-avatar-shell" id="patientProfileAvatar" role="img" aria-label="Patient profile photo"></span>
          <div class="patient-profile-identity-copy">
            <span class="patient-profile-kicker">CLINICEASE PORTAL</span>
            <h3 id="patientIdentityName">${esc(savedProfile.name)}</h3>
            <p id="patientIdentityEmail">${esc(savedProfile.email)}</p>
          </div>
          <div class="patient-profile-identity-tools">
            <div class="patient-profile-status-chips">
              <span class="active">${icon("check-circle", 13)} Active Session</span>
              <span>${icon("user", 13)} Patient Account</span>
              <span>${icon("shield", 13)} Demo / API Auth</span>
            </div>
            <div class="patient-avatar-actions">
              <input type="file" id="patientAvatarFile" accept="image/jpeg,image/png,image/webp" hidden />
              <button type="button" class="patient-avatar-action" id="changePatientAvatar">${icon("edit", 13)} Change photo</button>
              <button type="button" class="patient-avatar-action" id="resetPatientAvatar">Reset avatar</button>
            </div>
          </div>
        </section>

        <section class="patient-profile-kpis" aria-label="Account summary">
          <article class="patient-profile-kpi">
            <span>${icon("user", 17)}</span><div><small>Account Role</small><strong>Patient</strong></div>
          </article>
          <article class="patient-profile-kpi teal">
            <span>${icon("calendar", 17)}</span><div><small>Booking Window</small><strong>Up to ${api.config.bookingWindowDays} days</strong></div>
          </article>
          <article class="patient-profile-kpi blue">
            <span>${icon("pin", 17)}</span><div><small>Timezone</small><strong>${esc(api.config.timezone)}</strong></div>
          </article>
          <article class="patient-profile-kpi green">
            <span>${icon("check-circle", 17)}</span><div><small>Profile Status</small><strong id="patientProfileStatus">${profileStatus}</strong></div>
          </article>
        </section>

        <div class="patient-profile-layout">
          <div class="patient-profile-primary">
            <form class="patient-profile-card patient-profile-form" id="profileForm">
              <div class="patient-profile-card-heading">
                <span class="patient-profile-card-icon">${icon("user", 17)}</span>
                <div><h3>Account &amp; contact details</h3><p>Keep your contact information up to date.</p></div>
                <span class="patient-profile-verified">${icon("shield", 12)} Secure</span>
              </div>
              <div class="patient-profile-fields two-col">
                <div class="fg">
                  <label for="fullName">Full name</label>
                  <input id="fullName" name="name" type="text" autocomplete="name" value="${esc(savedProfile.name)}" required />
                </div>
                <div class="fg">
                  <label for="phone">Phone number</label>
                  <input id="phone" name="phone" type="tel" autocomplete="tel" value="${esc(savedProfile.phone || "")}" placeholder="012 345 678" pattern="[0-9+ ]{8,16}" required />
                </div>
                <div class="fg">
                  <label for="gender">Gender</label>
                  <select id="gender" name="gender" required>${["Female", "Male", "Other"].map((gender) => `<option value="${gender}" ${gender === savedProfile.gender ? "selected" : ""}>${gender}</option>`).join("")}</select>
                </div>
                <div class="fg">
                  <label for="dob">Date of birth</label>
                  <input type="date" id="dob" name="dob" value="${esc(savedProfile.dob || "")}" max="${todayISO()}" required />
                </div>
              </div>
              <div class="patient-profile-email-row">
                <div class="fg">
                  <label for="profileEmail">Email address</label>
                  <input id="profileEmail" type="email" value="${esc(savedProfile.email)}" readonly aria-describedby="profileEmailHelp" />
                  <small id="profileEmailHelp">Your email is linked to your sign-in and cannot be changed here.</small>
                </div>
                <button type="button" class="patient-profile-copy" id="copyProfileEmail" aria-label="Copy email address" title="Copy email address">${icon("copy", 16)}</button>
              </div>
              <div class="patient-profile-form-footer">
                <p class="form-msg" id="profileMsg" role="status" aria-live="polite"></p>
                <div>
                  <button class="btn btn-ghost" type="button" id="resetProfile">${icon("x", 14)} Reset</button>
                  <button class="btn btn-primary" type="submit" id="saveProfile">${icon("check", 14)} Save profile changes</button>
                </div>
              </div>
            </form>

            <section class="patient-profile-card patient-care-card">
              <div class="patient-profile-card-heading">
                <span class="patient-profile-card-icon teal">${icon("calendar-check", 17)}</span>
                <div><h3>Appointment &amp; care preferences</h3><p>Your clinic booking settings at a glance.</p></div>
              </div>
              <div class="patient-care-preferences">
                <div class="patient-care-row">
                  <span class="patient-care-icon">${icon("bell", 15)}</span>
                  <div><strong>Appointment reminders</strong><small>Manage visit reminder preferences in Settings.</small></div>
                  <a href="settings.html" aria-label="Manage appointment reminders">${icon("arrow-up-right", 14)}</a>
                </div>
                <div class="patient-care-policy">
                  <span>${icon("calendar", 14)} Book up to <strong>${api.config.bookingWindowDays} days</strong> ahead</span>
                  <span>${icon("clock", 14)} Changes allowed <strong>${api.config.noticeHours} hours</strong> before a visit</span>
                </div>
              </div>
            </section>
          </div>

          <aside class="patient-profile-aside">
            <section class="patient-profile-card patient-session-card">
              <div class="patient-profile-card-heading">
                <span class="patient-profile-card-icon teal">${icon("shield", 17)}</span>
                <div><h3>Session &amp; security</h3><p>Your account is protected on this device.</p></div>
              </div>
              <div class="patient-session-status"><i></i><div><strong>Active browser session</strong><small>Signed in as a patient</small></div></div>
              <dl class="patient-session-details">
                <div><dt>Session type</dt><dd>Local demo session</dd></div>
                <div><dt>Timezone</dt><dd>${esc(api.config.timezone)}</dd></div>
                <div><dt>Change notice</dt><dd>Up to ${api.config.noticeHours} hours before visit</dd></div>
              </dl>
              <a class="patient-settings-link" href="settings.html">${icon("settings", 14)} Review account settings ${icon("arrow-up-right", 13)}</a>
            </section>

            <section class="patient-profile-card patient-quick-card">
              <div class="patient-profile-card-heading">
                <span class="patient-profile-card-icon blue">${icon("arrow-up-right", 17)}</span>
                <div><h3>Quick actions</h3><p>Go to a patient portal task.</p></div>
              </div>
              <nav class="patient-profile-quick-links" aria-label="Quick actions">
                <a href="appointment.html">${icon("calendar-plus", 16)}<span>Book appointment</span>${icon("arrow-up-right", 13)}</a>
                <a href="dashboard.html">${icon("calendar-check", 16)}<span>My appointments / Dashboard</span>${icon("arrow-up-right", 13)}</a>
                <a href="notifications.html">${icon("bell", 16)}<span>Notifications</span>${icon("arrow-up-right", 13)}</a>
                <a href="settings.html">${icon("settings", 16)}<span>Settings</span>${icon("arrow-up-right", 13)}</a>
              </nav>
            </section>
          </aside>
        </div>
      </section>`;

        const profileForm = $("#profileForm");
        const profileMsg = $("#profileMsg");
        const setProfileFields = (profile) => {
            $("#fullName").value = profile.name || "";
            $("#phone").value = profile.phone || "";
            $("#gender").value = profile.gender || "Other";
            $("#dob").value = profile.dob || "";
            $("#profileEmail").value = profile.email || "";
        };
        const paintPatientAvatars = (profile) => {
            [
                $("#patientProfileAvatar"),
                $("#topbar .patient-top-chip .av"),
                $("#sidebar .side-user .av")
            ].forEach((avatarElement) => CE.paintPatientAvatar(avatarElement, profile));
        };
        const syncPatientIdentity = (profile) => {
            const name = profile.name || "Patient";
            $("#patientIdentityName").textContent = name;
            $("#patientIdentityEmail").textContent = profile.email || "";
            $("#profileEmail").value = profile.email || "";
            $("#patientProfileStatus").textContent = profileComplete(profile) ? "Complete" : "Needs details";
            const topWho = $("#topbar .patient-top-chip .who");
            const sidebarName = $("#sidebar .side-user .who b");
            paintPatientAvatars(profile);
            if (topWho) topWho.innerHTML = `${esc(name)}<small>Patient</small>`;
            if (sidebarName) sidebarName.textContent = name;
            CE.user = profile;
        };
        const showProfileMessage = (message, kind = "") => {
            profileMsg.textContent = message;
            profileMsg.className = `form-msg ${kind}`.trim();
        };
        paintPatientAvatars(savedProfile);
        $("#changePatientAvatar").onclick = () => $("#patientAvatarFile").click();
        $("#patientAvatarFile").onchange = async (event) => {
            const fileInput = event.currentTarget;
            const file = fileInput.files && fileInput.files[0];
            if (!file) return;
            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
                fileInput.value = "";
                const message = "Choose a JPG, PNG or WebP image smaller than 10 MB.";
                showProfileMessage(message, "err");
                toast(message, "error");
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
                if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40000000) {
                    throw new Error("The selected image dimensions are not supported.");
                }
                const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
                const context = canvas.getContext("2d");
                if (!context) throw new Error("Image compression is unavailable in this browser.");
                context.drawImage(image, 0, 0, canvas.width, canvas.height);
                const compressed = canvas.toDataURL("image/jpeg", 0.82);
                if (compressed.length > 700000) throw new Error("Compressed image exceeds the 500 KB limit. Choose a smaller portrait.");
                localStorage.setItem(CE.patientAvatarKey(savedProfile.email), compressed);
                paintPatientAvatars(savedProfile);
                showProfileMessage("Profile photo saved on this device.", "ok");
                toast("Profile photo updated.", "success");
            } catch (error) {
                showProfileMessage(error.message || "Could not process the selected portrait.", "err");
                toast(error.message || "Could not process the selected portrait.", "error");
            } finally {
                URL.revokeObjectURL(imageUrl);
                fileInput.value = "";
            }
        };
        $("#resetPatientAvatar").onclick = () => {
            try {
                localStorage.removeItem(CE.patientAvatarKey(savedProfile.email));
                paintPatientAvatars(savedProfile);
                showProfileMessage("Default patient portrait restored.", "ok");
                toast("Default patient portrait restored.", "success");
            } catch (error) {
                showProfileMessage(error.message || "Could not reset the profile portrait.", "err");
                toast(error.message || "Could not reset the profile portrait.", "error");
            }
        };
        $("#resetProfile").onclick = () => {
            setProfileFields(savedProfile);
            showProfileMessage("Unsaved changes were reset.", "info");
        };
        $("#copyProfileEmail").onclick = async () => {
            try {
                await navigator.clipboard.writeText(savedProfile.email);
                showProfileMessage("Email address copied.", "ok");
                toast("Email address copied.", "success");
            } catch (error) {
                showProfileMessage("Could not copy the email address. Select it to copy manually.", "err");
                toast("Could not copy the email address.", "error");
            }
        };
        profileForm.onsubmit = async (event) => {
            event.preventDefault();
            if (!profileForm.reportValidity()) return;
            const saveButton = $("#saveProfile");
            saveButton.disabled = true;
            try {
                const updatedProfile = await api.updateProfile(Object.fromEntries(new FormData(profileForm)));
                savedProfile = { ...updatedProfile };
                setProfileFields(savedProfile);
                syncPatientIdentity(savedProfile);
                showProfileMessage("Profile updated successfully.", "ok");
                toast("Profile updated successfully.", "success");
            } catch (error) {
                showProfileMessage(error.message, "err");
                toast(error.message, "error");
            } finally {
                saveButton.disabled = false;
            }
        };
    } else if (page === "settings") {
        const preferenceKey = "ce3_preferences";
        const defaultPreferences = { reminders: true, compact: false };
        let savedPreferences = { ...defaultPreferences };
        let preferenceLoadError = "";
        let settingsFeedback = "";
        let settingsFeedbackKind = "";
        try {
            const rawPreferences = localStorage.getItem(preferenceKey);
            if (rawPreferences) {
                const parsedPreferences = JSON.parse(rawPreferences);
                if (!parsedPreferences || typeof parsedPreferences !== "object" || Array.isArray(parsedPreferences)) {
                    throw new Error("Saved preferences are invalid.");
                }
                savedPreferences = {
                    reminders: typeof parsedPreferences.reminders === "boolean" ? parsedPreferences.reminders : defaultPreferences.reminders,
                    compact: typeof parsedPreferences.compact === "boolean" ? parsedPreferences.compact : defaultPreferences.compact
                };
            }
        } catch (error) {
            preferenceLoadError = error.message || "Preferences could not be loaded from this browser.";
        }

        view.innerHTML = `
      <section class="patient-settings-page" aria-labelledby="patientSettingsTitle">
        <header class="patient-settings-hero">
          <div class="patient-settings-hero-copy">
            <span class="patient-settings-kicker">${icon("settings", 15)} CLINICEASE PATIENT PORTAL</span>
            <h1 id="patientSettingsTitle">Settings</h1>
            <p>Personalize your portal experience and review how demo information is stored.</p>
          </div>
          <span class="patient-settings-sync${preferenceLoadError ? " error" : ""}" id="settingsSyncState">
            ${icon(preferenceLoadError ? "circle-alert" : "check-circle", 15)}
            <span>${preferenceLoadError ? "Preferences need attention" : "Preferences synced locally"}</span>
          </span>
        </header>

        <section class="patient-settings-summary" aria-label="Current settings summary">
          <article class="patient-settings-summary-card">
            <span class="patient-settings-summary-icon">${icon("bell", 17)}</span>
            <div><small>Reminders</small><strong id="reminderSummary">${savedPreferences.reminders ? "Enabled" : "Off"}</strong></div>
          </article>
          <article class="patient-settings-summary-card compact">
            <span class="patient-settings-summary-icon">${icon("sliders", 17)}</span>
            <div><small>Layout Density</small><strong id="densitySummary">${savedPreferences.compact ? "Compact" : "Standard"}</strong></div>
          </article>
          <article class="patient-settings-summary-card storage">
            <span class="patient-settings-summary-icon">${icon("database", 17)}</span>
            <div><small>Storage Mode</small><strong>Browser localStorage</strong></div>
          </article>
          <article class="patient-settings-summary-card timezone">
            <span class="patient-settings-summary-icon">${icon("globe", 17)}</span>
            <div><small>Timezone</small><strong>${esc(api.config.timezone).replace("/", "/<wbr>")}</strong></div>
          </article>
        </section>

        <div class="patient-settings-layout">
          <section class="patient-settings-card patient-preferences-card" aria-labelledby="preferencesHeading">
            <header class="patient-settings-card-heading">
              <span class="patient-settings-card-icon">${icon("sliders", 18)}</span>
              <div><h2 id="preferencesHeading">Preferences</h2><p>Choose how ClinicEase keeps you informed and displays your portal.</p></div>
              <span class="patient-settings-card-label">YOUR EXPERIENCE</span>
            </header>

            <div class="patient-setting-list">
              <label class="patient-setting-row theme-preference-row" for="settingTheme">
                <span class="patient-setting-icon blue">◐</span>
                <span class="patient-setting-copy"><strong>Appearance</strong><small>Choose Morning, Night, or let the theme follow the time.</small></span>
                <select id="settingTheme" data-theme-choice aria-label="Color theme"><option value="morning">Morning</option><option value="night">Night</option><option value="auto">Auto by time</option></select>
              </label>
              <label class="patient-setting-row" for="settingReminders">
                <span class="patient-setting-icon teal">${icon("bell", 18)}</span>
                <span class="patient-setting-copy"><strong>Appointment reminders</strong><small>Show reminders for upcoming visits in your patient portal.</small></span>
                <span class="patient-toggle-wrap">
                  <input type="checkbox" id="settingReminders" ${savedPreferences.reminders ? "checked" : ""} />
                  <span class="patient-toggle-track" aria-hidden="true"><i></i></span>
                </span>
              </label>
              <label class="patient-setting-row" for="settingCompact">
                <span class="patient-setting-icon blue">${icon("sliders", 18)}</span>
                <span class="patient-setting-copy"><strong>Compact layout</strong><small>Use a more condensed card layout across your portal.</small></span>
                <span class="patient-toggle-wrap">
                  <input type="checkbox" id="settingCompact" ${savedPreferences.compact ? "checked" : ""} />
                  <span class="patient-toggle-track" aria-hidden="true"><i></i></span>
                </span>
              </label>
            </div>

            <div class="patient-settings-actions">
              <button type="button" class="btn btn-primary patient-save-preferences" id="savePrefs">${icon("check", 15)} Save preferences</button>
              <button type="button" class="patient-reset-demo" id="resetDemo">${icon("alert", 15)} Reset demo data</button>
            </div>
            <p class="patient-settings-feedback" id="settingsMsg" role="status" aria-live="polite"></p>
            <p class="patient-settings-reset-note">${icon("lock-keyhole", 13)} Resetting demo data signs you out and clears demo accounts, appointments and schedules. Saved preferences and your patient portrait remain on this device.</p>
          </section>

          <aside class="patient-settings-aside">
            <section class="patient-settings-card patient-privacy-card" aria-labelledby="privacyHeading">
              <header class="patient-settings-card-heading">
                <span class="patient-settings-card-icon teal">${icon("shield", 18)}</span>
                <div><h2 id="privacyHeading">Privacy &amp; demo mode</h2><p>Understand where this demo keeps its data.</p></div>
              </header>
              <div class="patient-privacy-illustration" aria-hidden="true">
                <svg viewBox="0 0 180 128" fill="none">
                  <circle cx="92" cy="64" r="52" />
                  <circle cx="92" cy="64" r="38" />
                  <path d="M92 25 121 37v22c0 20-12 33-29 42-17-9-29-22-29-42V37l29-12Z" />
                  <rect x="78" y="52" width="28" height="22" rx="5" />
                  <path d="M84 52v-7a8 8 0 0 1 16 0v7M92 61v5" />
                  <path d="M20 96h25m91-61h24M34 34h17m100 69h12" />
                  <circle cx="34" cy="96" r="3" /><circle cx="151" cy="35" r="3" /><circle cx="151" cy="103" r="3" />
                </svg>
              </div>
              <div class="patient-privacy-copy">
                <h3>Your browser, your demo data</h3>
                <p>ClinicEase stores demo account and appointment information in this browser's localStorage. It is a student demo, not a live clinic system.</p>
              </div>
              <ul class="patient-privacy-tips">
                <li>${icon("check-circle", 15)} Avoid entering real medical or sensitive information.</li>
                <li>${icon("lock-keyhole", 15)} Sign out when using a shared device.</li>
                <li>${icon("database", 15)} Clearing browser data may remove saved demo information.</li>
              </ul>
            </section>

            <section class="patient-settings-card patient-settings-quick-card" aria-labelledby="settingsQuickHeading">
              <header class="patient-settings-card-heading">
                <span class="patient-settings-card-icon blue">${icon("arrow-up-right", 17)}</span>
                <div><h2 id="settingsQuickHeading">Quick links</h2><p>Return to your patient workspace.</p></div>
              </header>
              <nav class="patient-settings-quick-links" aria-label="Patient quick links">
                <a href="profile.html">${icon("user", 16)}<span>My profile</span>${icon("arrow-up-right", 14)}</a>
                <a href="notifications.html">${icon("bell", 16)}<span>Notifications</span>${icon("arrow-up-right", 14)}</a>
                <a href="dashboard.html">${icon("layout-dashboard", 16)}<span>Dashboard</span>${icon("arrow-up-right", 14)}</a>
              </nav>
            </section>
          </aside>
        </div>
      </section>`;

        const remindersToggle = $("#settingReminders");
        const compactToggle = $("#settingCompact");
        const settingsMsg = $("#settingsMsg");
        const showSettingsMessage = (message, kind = "") => {
            settingsFeedback = message;
            settingsFeedbackKind = kind;
            settingsMsg.textContent = settingsFeedback;
            settingsMsg.className = `patient-settings-feedback ${settingsFeedbackKind}`.trim();
        };
        const currentPreferences = () => ({ reminders: remindersToggle.checked, compact: compactToggle.checked });
        const renderSettingsPreview = () => {
            const current = currentPreferences();
            const dirty = current.reminders !== savedPreferences.reminders || current.compact !== savedPreferences.compact;
            $("#reminderSummary").textContent = current.reminders ? "Enabled" : "Off";
            $("#densitySummary").textContent = current.compact ? "Compact" : "Standard";
            const syncState = $("#settingsSyncState");
            syncState.classList.toggle("pending", dirty);
            syncState.classList.toggle("error", Boolean(preferenceLoadError));
            syncState.innerHTML = `${icon(preferenceLoadError ? "circle-alert" : dirty ? "alert" : "check-circle", 15)}<span>${preferenceLoadError ? "Preferences need attention" : dirty ? "Unsaved changes" : "Preferences synced locally"}</span>`;
            if (dirty) showSettingsMessage("You have unsaved changes. Save preferences to keep them on this device.", "info");
            else if (preferenceLoadError) showSettingsMessage(`Saved preferences could not be loaded: ${preferenceLoadError}`, "err");
            else if (settingsFeedbackKind === "info") showSettingsMessage("");
        };
        const savePreferences = () => {
            const saveButton = $("#savePrefs");
            saveButton.disabled = true;
            try {
                const current = currentPreferences();
                localStorage.setItem(preferenceKey, JSON.stringify(current));
                savedPreferences = { ...current };
                preferenceLoadError = "";
                renderSettingsPreview();
                showSettingsMessage("Preferences saved on this device.", "ok");
                toast("Preferences saved on this device.", "success");
            } catch (error) {
                preferenceLoadError = error.message || "Preferences could not be saved in this browser.";
                renderSettingsPreview();
                showSettingsMessage(preferenceLoadError, "err");
                toast(preferenceLoadError, "error");
            } finally {
                saveButton.disabled = false;
            }
        };
        const resetDemo = () => {
            if (!confirm("Reset ClinicEase demo accounts, appointments and schedules on this device? Your saved display preferences and patient portrait will remain.")) return;
            const resetButton = $("#resetDemo");
            resetButton.disabled = true;
            try {
                api.resetDemo();
                location.href = "login.html";
            } catch (error) {
                resetButton.disabled = false;
                showSettingsMessage(error.message || "Demo data could not be reset.", "err");
                toast(error.message || "Demo data could not be reset.", "error");
            }
        };
        remindersToggle.addEventListener("change", renderSettingsPreview);
        compactToggle.addEventListener("change", renderSettingsPreview);
        $("#savePrefs").addEventListener("click", savePreferences);
        $("#resetDemo").addEventListener("click", resetDemo);
        if (preferenceLoadError) showSettingsMessage(`Saved preferences could not be loaded: ${preferenceLoadError}`, "err");
    }
    if (window.CE_I18N) window.CE_I18N.refresh(view);
    hydrateIcons();
})();
