const CE = { ok: false, user: null };
const languageSwitcherMarkup = () => {
    const language = window.CE_I18N ? window.CE_I18N.language : "en";
    return `<div class="ce-language-switch" role="group" aria-label="Language">
    <button type="button" data-ce-lang="en" aria-pressed="${language === "en"}" class="${language === "en" ? "active" : ""}">EN</button>
    <span aria-hidden="true">|</span>
    <button type="button" data-ce-lang="km" aria-pressed="${language === "km"}" class="${language === "km" ? "active" : ""}">ខ្មែរ</button>
  </div>`;
};
const themeSwitcherMarkup = () => `<button type="button" class="theme-switch" data-theme-toggle aria-label="Toggle morning or night theme" title="Morning / Night" aria-pressed="false"><span data-theme-icon aria-hidden="true">${icon("sun", 18)}</span></button>`;
CE.patientAvatarKey = (email) => `ce3_patient_avatar:${String(email || "").trim().toLowerCase()}`;
CE.patientAvatarSource = (email) => {
    const saved = localStorage.getItem(CE.patientAvatarKey(email));
    return typeof saved === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(saved)
        ? saved
        : "assets/patient-avatar.jpg";
};
CE.paintPatientAvatar = (element, profile) => {
    if (!element) return;
    const name = profile.name || "Patient";
    const fallback = document.createElement("span");
    fallback.className = "patient-avatar-initials";
    fallback.textContent = initials(name) || "PD";
    const image = new Image();
    image.alt = name;
    image.decoding = "async";
    image.onerror = () => {
        image.remove();
        element.classList.add("is-fallback");
    };
    image.src = CE.patientAvatarSource(profile.email);
    element.classList.remove("is-fallback");
    element.replaceChildren(fallback, image);
};

(function () {
    const body = document.body;
    const user = api.currentUser();
    CE.user = user;

    const homeFor = (u) => (u.role === "admin" ? "admin.html" : u.role === "doctor" ? "doctor.html" : "dashboard.html");
    const here = () => (location.pathname.split("/").pop() || "index.html") + location.search + location.hash;
    const need = body.dataset.require;

    if (body.dataset.guestOnly !== undefined && user) { location.replace(homeFor(user)); return; }
    if (need) {
        if (!user) { location.replace("login.html?next=" + encodeURIComponent(here())); return; }
        if (need === "patient" && user.role !== "patient") { location.replace(homeFor(user)); return; }
        if (need === "admin" && user.role !== "admin") { location.replace(homeFor(user)); return; }
        if (need === "doctor" && user.role !== "doctor") { location.replace(homeFor(user)); return; }
    }
    CE.ok = true;

   
    const top = $("#topbar");
    if (top) {
        const page = body.dataset.page;
        const links = page === "home"
            ? `<nav class="nav-links" id="navLinks">
           <a href="#home">Home</a><a href="#how">How it works</a><a href="#doctors">Doctors</a><a href="#services">Services</a><a href="#faq">FAQ</a>
         </nav>
         <button type="button" class="burger" id="burger" aria-label="Menu" aria-expanded="false">${icon("list", 20)}</button>` : "";

        let actions;
        if (user) {
            actions = `
        ${user.role === "patient" ? `<div class="bell-wrap"><button type="button" class="icon-btn" id="bellBtn" aria-label="Notifications">${icon("bell", 18)}<span class="dot" id="bellDot" hidden></span></button><div class="bell-pop" id="bellPop" hidden></div></div>` : ""}
        <a class="user-chip" href="${homeFor(user)}" title="Go to my dashboard">
          <span class="av">${esc(initials(user.name))}</span>
          <span class="who">${esc(user.name)}<small>${user.role === "admin" ? "Administrator" : user.role === "doctor" ? "Doctor" : "Patient"}</small></span>
        </a>
        <button type="button" class="icon-btn" id="logoutBtn" aria-label="Logout" title="Logout">${icon("logout", 18)}</button>`;
        } else if (page === "login") {
            actions = `<a href="register.html" class="btn btn-ghost auth-nav-link">Create account</a>`;
        } else if (page === "register") {
            actions = `<a href="login.html" class="btn btn-ghost auth-nav-link">Sign in</a>`;
        } else {
            actions = `<a href="login.html" class="btn btn-ghost">Login</a><a href="appointment.html" class="btn btn-primary">${icon("calendar", 15)}Book Appointment</a>`;
        }

        if (page === "app" && user) {
            body.classList.add("is-app");
            const today = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
            top.className = "topbar app-top";
            if (user.role === "admin") {
                body.classList.add("is-admin");
                top.innerHTML = `
          <button type="button" class="icon-btn side-toggle" id="sideToggle" aria-label="Open menu">${icon("list", 20)}</button>
          <label class="admin-top-search">${icon("search", 18)}<input type="search" id="adminTopSearch" placeholder="Search anything..." aria-label="Search appointments and patients" /></label>
          <div class="nav-actions">
            <button type="button" class="icon-btn admin-bell" id="adminBellBtn" aria-label="Appointment notifications">
              ${icon("bell", 19)}<span id="adminBellCount" class="admin-bell-count">0</span>
            </button>
            <a class="user-chip admin-user-chip" href="#profile" title="Administrator profile">
              <span class="av">${esc(initials(user.name))}</span>
              <span class="who">${esc(user.name)}<small>Administrator</small></span>
            </a>
            <span class="date-chip">${icon("calendar", 15)}<span>${today}</span><b id="topbarTime"></b></span>
            ${themeSwitcherMarkup()}${languageSwitcherMarkup()}
          </div>`;
                const time = $("#topbarTime");
                const updateTime = () => { if (time) time.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };
                updateTime();
                window.setInterval(updateTime, 60000);
            } else if (user.role === "doctor") {
                body.classList.add("is-doctor");
                top.innerHTML = `
          <button type="button" class="icon-btn side-toggle" id="sideToggle" aria-label="Open menu">${icon("list", 20)}</button>
          <div class="crumb"><span>Doctor portal</span><i>/</i><b id="crumb"></b></div>
          <div class="nav-actions">
            <span class="date-chip">${icon("calendar", 15)}${today}</span>
            <a class="user-chip doctor-user-chip" href="#profile" title="My profile">
              <span class="av">${esc(initials(user.name))}</span>
              <span class="who">${esc(user.name)}<small>Doctor</small></span>
            </a>
            ${themeSwitcherMarkup()}${languageSwitcherMarkup()}
          </div>`;
            } else {
                top.innerHTML = `
          <button type="button" class="icon-btn side-toggle" id="sideToggle" aria-label="Open menu">${icon("list", 20)}</button>
          <div class="crumb"><span>Patient portal</span><i>/</i><b id="crumb"></b></div>
          <div class="nav-actions">
            <span class="date-chip">${icon("calendar", 15)}${today}</span>
            ${actions.split('<a class="user-chip"')[0]}
            <a class="user-chip patient-top-chip" href="profile.html" title="My profile">
              <span class="av patient-avatar-shell" aria-label="Patient avatar"></span>
              <span class="who">${esc(user.name)}<small>Patient</small></span>
            </a>
            ${themeSwitcherMarkup()}${languageSwitcherMarkup()}
          </div>`;
            }
        } else {
            top.className = "topbar";
            top.innerHTML = `
      <div class="container topbar-inner">
        <a href="home.html" class="logo" aria-label="ClinicEase home">${renderClinicEaseLogo({ size: 34, wordmark: true })}</a>
        ${links}
        <div class="nav-actions">${actions}${themeSwitcherMarkup()}${languageSwitcherMarkup()}</div>
      </div>`;
        }

        const burger = $("#burger");
        if (burger) {
            burger.onclick = () => {
                const open = $("#navLinks").classList.toggle("open");
                burger.setAttribute("aria-expanded", open);
            };
            $$("#navLinks a").forEach((a) => a.addEventListener("click", () => $("#navLinks").classList.remove("open")));
        }
    }

  
    const side = $("#sidebar");
    if (side && user) {
        const adminMenu = user.role === "admin";
        const doctorMenu = user.role === "doctor";
        const menu = adminMenu
            ? [["dashboard", "#dashboard", "layout-dashboard", "Dashboard"], ["appointments", "#appointments", "calendar-clock", "Manage Appointments"], ["doctors", "#doctors", "stethoscope", "Manage Doctors"], ["patients", "#patients", "users", "Manage Patients"], ["users", "#users", "shield", "Users & Roles"], ["schedule", "#schedule", "calendar-clock", "Doctor Schedules"], ["reports", "#reports", "chart-no-axes-combined", "Reports & Analytics"], ["notifications", "#notifications", "bell", "Notifications"], ["settings", "#settings", "settings", "Settings"], ["profile", "#profile", "user", "Profile"]]
            : doctorMenu
                ? [["dashboard", "#dashboard", "layout-dashboard", "My Dashboard"], ["appointments", "#appointments", "calendar-clock", "My Appointments"], ["schedule", "#schedule", "calendar-check", "My Schedule"], ["profile", "#profile", "user", "Profile"]]
                : [["dashboard", "dashboard.html", "calendar-check", "Dashboard"], ["book", "appointment.html", "plus", "Book appointment"], ["doctors", "doctors.html", "users", "Doctors"], ["services", "services.html", "briefcase-medical", "Medical services"], ["notifications", "notifications.html", "bell", "Notifications"], ["profile", "profile.html", "user", "My profile"], ["settings", "settings.html", "settings", "Settings"]];
        const normalizeActiveKey = () => {
            const requested = location.hash.replace("#", "");
            const normalized = requested === "schedules" ? "schedule" : requested;
            return (adminMenu || doctorMenu) && menu.some(([key]) => key === normalized) ? normalized : (adminMenu || doctorMenu) ? "dashboard" : body.dataset.nav;
        };
        const activeKey = normalizeActiveKey();
        side.innerHTML = `
      <a href="${adminMenu || doctorMenu ? "#dashboard" : "home.html"}" class="side-brand logo light" aria-label="ClinicEase — Clinic Appointment System">
        <span class="ce-side-lockup">${renderClinicEaseLogo({ size: 38, wordmark: true })}<small>Clinic Appointment System</small></span>
      </a>
      <div class="side-title">${adminMenu ? "Administration" : doctorMenu ? "Doctor workspace" : "Patient menu"}</div>
      <div class="side-menu">${menu.map(([key, href, ico, label]) =>
            `<a href="${href}" class="side-link ${activeKey === key ? "active" : ""}" data-key="${key}">${icon(ico, 18)}<span>${label}</span>${adminMenu && key === "notifications" ? `<b class="side-count" id="sideNotificationCount">0</b>` : ""}</a>`).join("")}
        ${adminMenu ? `<button type="button" class="side-link side-logout-link" id="adminLogoutNav">${icon("logout", 18)}<span>Logout</span></button>` : ""}
      </div>
      ${adminMenu
                ? `<div class="admin-promo" role="status" aria-label="Clinic online, booking active">
            <span class="admin-promo-mark" aria-hidden="true">${icon("plus", 19)}</span>
            <div class="admin-promo-copy"><div class="admin-promo-status"><b>LIVE</b><strong>Clinic Online</strong></div><span>24/7 booking active</span></div>
          </div>`
                : doctorMenu
                    ? `<div class="side-note doctor-side-note">
              <div class="doctor-side-note-head">${icon("calendar-check", 16)}<span>Shift status</span><b>ACTIVE</b></div>
              <p>Thank you for caring for our community.</p>
              <div class="doctor-shift-summary"><span>Mon–Fri · 08:30–16:30</span><b>30m slots</b></div>
            </div>`
                    : `<div class="side-note">
            ${icon("clock", 16)}
            <p>Book up to ${api.config.bookingWindowDays} days ahead. Change or cancel up to ${api.config.noticeHours} hours before your visit.</p>
          </div>`}
      <div class="side-user">
        <span class="${user.role === "patient" ? "av patient-avatar-shell" : "av"}" ${user.role === "patient" ? 'aria-label="Patient avatar"' : ""}>${user.role === "patient" ? "" : esc(initials(user.name))}</span>
        <span class="who"><b>${esc(user.name)}</b><small>${user.role === "admin" ? "Administrator" : doctorMenu ? "Doctor" : "Patient"}</small></span>
        <button type="button" class="side-out" id="logoutBtn" aria-label="Logout" title="Logout">${icon("logout", 18)}</button>
      </div>`;
        if (user.role === "patient") {
            $$(".patient-avatar-shell").forEach((avatar) => CE.paintPatientAvatar(avatar, user));
        }
        const setCrumb = () => { const a = $("#sidebar .side-link.active span"); const c = $("#crumb"); if (c) c.textContent = a ? a.textContent : ""; };
        const syncAdminActiveLink = () => {
            if (!adminMenu) return;
            const active = normalizeActiveKey();
            $$("#sidebar .side-link[data-key]").forEach((link) => link.classList.toggle("active", link.dataset.key === active));
        };
        if (adminMenu) window.addEventListener("hashchange", syncAdminActiveLink);
        setCrumb();
        new MutationObserver(setCrumb).observe(side, { subtree: true, attributes: true, attributeFilter: ["class"] });
        const tog = $("#sideToggle");
        const scrim = document.createElement("div"); scrim.className = "side-scrim"; document.body.appendChild(scrim);
        const closeSide = () => body.classList.remove("side-open");
        if (tog) tog.onclick = () => body.classList.toggle("side-open");
        scrim.onclick = closeSide;
        side.addEventListener("click", (e) => { if (e.target.closest(".side-link")) closeSide(); });
    }

  
    const foot = $("#footer");
    if (foot) {
        foot.className = "footer";
        foot.innerHTML = `
      <div class="container foot-grid">
        <div>
          <a href="home.html" class="logo light" aria-label="ClinicEase home">${renderClinicEaseLogo({ size: 34, wordmark: true })}</a>
          <p>Online appointment booking that shows real open times and never double-books.</p>
        </div>
        <div><h4>Patients</h4><a href="appointment.html">Book appointment</a><a href="dashboard.html">My appointments</a><a href="login.html">Login</a></div>
        <div><h4>Clinic</h4><a href="home.html#doctors">Our doctors</a><a href="home.html#services">Services</a><a href="home.html#faq">FAQ</a></div>
        <div><h4>Contact</h4><span>${icon("pin", 14)} Phnom Penh, Cambodia</span><span>${icon("phone", 14)} +855 12 345 678</span><span>${icon("mail", 14)} hello@clinicease.demo</span></div>
      </div>
      <div class="container foot-base"><span>© ${new Date().getFullYear()} ClinicEase · Group 8 · JavaScript Project, WEP Generation 2027</span><span>Student demo — not a real medical service</span></div>`;
    }

    const bell = $("#bellBtn");
    if (bell) {
        const pop = $("#bellPop");
        api.myAppointments().then((list) => {
            const up = list.filter((a) => a.status === "Upcoming");
            const soon = up.filter((a) => new Date(`${a.date}T${a.time}`) - Date.now() < 48 * 3600e3);
            $("#bellDot").hidden = !soon.length;
            pop.innerHTML = `<strong>Notifications</strong>` + (up.length
                ? up.slice(0, 4).map((a) => `<a href="dashboard.html" class="bell-item ${soon.includes(a) ? "soon" : ""}">${icon("calendar-check", 16)}<span><b>${esc(a.doctorName)}</b><br>${esc(relativeDay(a.date))} · ${esc(fmtTime(a.time))}</span></a>`).join("")
                : `<p class="bell-empty">No upcoming visits.</p>`);
        }).catch(() => { });
        bell.onclick = (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; };
        document.addEventListener("click", () => { pop.hidden = true; });
    }

    const out = $("#logoutBtn");
    const logout = () => { api.logout(); location.href = "login.html"; };
    if (out) out.onclick = logout;
    const adminLogout = $("#adminLogoutNav");
    if (adminLogout) adminLogout.onclick = logout;

    if (window.CE_I18N) window.CE_I18N.refresh(document.body);
    hydrateIcons();
})();
