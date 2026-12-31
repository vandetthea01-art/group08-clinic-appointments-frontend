(async function () {
    if (!CE.ok) return;

    const isLogin = document.body.dataset.page === "login";
    const root = $("#authRoot");
    const savedSessionTarget = CE.user
        ? CE.user.role === "admin" ? "admin.html"
            : CE.user.role === "doctor" ? "doctor.html"
                : CE.user.role === "patient" ? "dashboard.html"
                    : ""
        : "";

    
    const FIELDS = [
        { id: "name", label: "Full name", type: "text", auto: "name", icon: "user", full: true, attrs: `minlength="2" maxlength="80"` },
        { id: "email", label: "Email address", type: "email", auto: "email", icon: "mail", attrs: `maxlength="160"` },
        { id: "phone", label: "Phone number", type: "tel", auto: "tel", icon: "phone", attrs: `placeholder="012 345 678" pattern="[0-9+ ]{8,16}"` },
        { id: "gender", label: "Gender", type: "select", icon: "users", options: ["Female", "Male", "Other"] },
        { id: "dob", label: "Date of birth", type: "date", auto: "bday", icon: "calendar", attrs: `max="${todayISO()}"` },
        { id: "password", label: "Password", type: "password", auto: "new-password", icon: "shield", attrs: `minlength="6"` },
        { id: "confirmPassword", label: "Confirm password", type: "password", auto: "new-password", icon: "shield", attrs: `minlength="6"` }
    ];

    const field = (f) => `
    <div class="fg">
      <label class="req" for="${f.id}">${f.label}</label>
      <div class="auth-input-wrap">
        ${icon(f.icon, 17)}
        ${f.type === "select"
            ? `<select id="${f.id}" name="${f.id}" required><option value="" selected disabled>Select ${f.label.toLowerCase()}</option>${f.options.map((o) => `<option>${o}</option>`).join("")}</select>`
            : `<input type="${f.type}" id="${f.id}" name="${f.id}" ${f.auto ? `autocomplete="${f.auto}"` : ""} ${f.attrs || ""} required />`}
      </div>
    </div>`;

    const pairs = [];
    for (let i = 1; i < FIELDS.length; i += 2) pairs.push(`<div class="two-col">${field(FIELDS[i])}${FIELDS[i + 1] ? field(FIELDS[i + 1]) : ""}</div>`);

    const BULLETS = [
        ["calendar-check", "See free times", "Open and booked slots are shown live."],
        ["shield", "No double booking", "A slot can only be taken once."],
        ["phone2", "Made for phones", "Book, change or cancel anywhere."]
    ];
    let loadError = "";   
    const doctors = await api.getDoctors().catch((e) => { loadError = e.message; return []; });
    const peek = doctors[0];

    const loginForm = `
    <div class="auth-form-head">
      <span class="auth-form-kicker"><i></i> SECURE PATIENT PORTAL</span>
      <h2>Welcome back</h2><p class="sub">Sign in to book and manage your clinic appointments.</p>
    </div>
    <div class="demo-box">
      <div class="demo-box-head"><span><b>Demo accounts</b><small>Choose a role to fill the sign-in form</small></span><i>QUICK FILL</i></div>
      <div class="row" role="group" aria-label="Demo account quick fill">
        <button type="button" class="auth-demo-pill" data-demo="patient" aria-pressed="false"><span>${icon("user", 15)}</span>Patient</button>
        <button type="button" class="auth-demo-pill" data-demo="doctor" aria-pressed="false"><span>${icon("stethoscope", 15)}</span>Doctor</button>
        <button type="button" class="auth-demo-pill" data-demo="admin" aria-pressed="false"><span>${icon("sliders", 15)}</span>Admin</button>
      </div>
    </div>
    <form id="authForm" novalidate>
      <div class="fg"><label class="req" for="email">Email address</label><div class="auth-input-wrap">${icon("mail", 17)}<input type="email" id="email" name="email" autocomplete="username" placeholder="you@example.com" required /></div></div>
      <div class="fg"><label class="req" for="password">Password</label>
        <div class="auth-input-wrap pw-wrap">${icon("shield", 17)}<input type="password" id="password" name="password" autocomplete="current-password" placeholder="Enter your password" required />
          <button type="button" class="pw-toggle" aria-label="Show password" aria-pressed="false">${icon("eye", 18)}</button></div></div>
      <div class="auth-form-options"><span>Protected sign-in</span><button type="button" id="forgotBtn" class="btn-link">Forgot password?</button></div>
      <button type="submit" class="btn btn-primary btn-lg btn-block auth-submit">Login</button>
    </form>
    ${savedSessionTarget ? `<a class="btn btn-ghost btn-block auth-continue" href="${savedSessionTarget}" aria-label="Continue with saved session as ${esc(CE.user.name)}">${icon("arrow-up-right", 16)}<span>Continue with saved session</span><small>${esc(CE.user.name)}</small></a>` : ""}
    <p id="authMsg" class="form-msg" role="alert" aria-live="polite"></p>
    <p class="hint auth-switch">New to ClinicEase? <a href="register.html" class="link">Create an account</a></p>`;

    const registerForm = `
    <div class="auth-form-head">
      <span class="auth-form-kicker"><i></i> PATIENT REGISTRATION</span>
      <h2>Create your account</h2><p class="sub">Set up your patient profile to book and manage visits.</p>
      <div class="auth-progress" aria-label="Patient registration, step 1 of 2"><span class="active"><b>01</b> Profile details</span><i></i><span><b>02</b> Secure access</span></div>
    </div>
    <form id="authForm" novalidate>
      ${field(FIELDS[0])}${pairs.join("")}
      <div class="auth-password-hint">${icon("shield", 14)}<span>At least 6 characters. Mix case, numbers, or symbols for a stronger password.</span></div>
      <div class="meter" id="meter" aria-live="polite"><i></i><i></i><i></i><i></i><span></span></div>
      <label class="auth-terms" for="terms"><input type="checkbox" id="terms" name="terms" required /><span>I agree to the demo terms and privacy policy.</span></label>
      <button type="submit" class="btn btn-primary btn-lg btn-block auth-submit">Create account</button>
    </form>
    <p id="authMsg" class="form-msg" role="alert" aria-live="polite"></p>
    <p class="hint auth-switch">Already registered? <a href="login.html" class="link">Sign in</a></p>`;

    root.innerHTML = `
    <div class="auth-split">
      <aside class="auth-side">
        <div class="auth-panel-waves" aria-hidden="true"><span class="auth-panel-wave auth-panel-wave-deep"></span><span class="auth-panel-wave auth-panel-wave-teal"></span><span class="auth-panel-wave auth-panel-wave-slate"></span></div>
        <div class="auth-brand">${renderClinicEaseLogo({ size: 42, wordmark: true, tagline: true })}</div>
        <div class="auth-side-copy"><span class="auth-side-eyebrow">CARE, CONNECTED</span><h2>${isLogin ? "Your clinic visit, planned in seconds." : "Join ClinicEase and book with confidence."}</h2><p>One trusted place to book, change, and track every appointment.</p></div>
        <ul>${BULLETS.map(([i, t, d]) => `<li>${icon(i, 18)}<span><b>${t}</b><small>${d}</small></span></li>`).join("")}</ul>
        <div class="auth-security-note">${icon("shield", 17)}<span><b>Secure patient access</b><small>Your account details stay protected.</small></span><i>ENCRYPTED</i></div>
        ${peek ? `<div class="doc-peek">${photoHTML(peek.name, peek.photo, "peek")}<span><small>FEATURED CLINICIAN</small><b>${esc(peek.name)}</b><em>${esc(peek.specialty)} · accepting patients</em></span><i>${icon("check-circle", 15)} Verified</i></div>` : ""}
      </aside>
      <section class="auth-form">${isLogin ? loginForm : registerForm}</section>
    </div>`;
    if (window.CETheme) window.CETheme.syncControls();
    if (window.CE_I18N) window.CE_I18N.refresh(root);

    const msg = $("#authMsg");
    const form = $("#authForm");
    const say = (text, kind = "err") => { msg.className = `form-msg ${kind}`; msg.textContent = text; };
    if (loadError) say(loadError);

    function afterLogin(user) {
        const next = new URLSearchParams(location.search).get("next");
        const safe = next && /^[\w-]+\.html([?#].*)?$/.test(next) ? next : null;
        const page = safe ? safe.split(/[?#]/)[0] : "";
        const home = user.role === "admin" ? "admin.html" : user.role === "doctor" ? "doctor.html" : "dashboard.html";
        const allowed = safe && (
            user.role === "admin" ? page === "admin.html" :
                user.role === "doctor" ? page === "doctor.html" :
                    page !== "admin.html" && page !== "doctor.html"
        );
        location.href = allowed ? safe : home;
    }

    $$("input, select", form).forEach((el) => el.addEventListener("blur", () => el.classList.add("touched")));

    function invalid(text) {
        $$("input, select", form).forEach((i) => i.classList.add("touched"));
        say(text);
    }

    if (isLogin) {
        $$("[data-demo]").forEach((b) => {
            b.onclick = () => {
                const demo = {
                    patient: ["patient@clinicease.com", "1234"],
                    admin: ["admin@clinicease.com", "admin"],
                    doctor: ["sarah@clinicease.com", "sarah"]
                }[b.dataset.demo];
                const [email, pw] = demo;
                $("#email").value = email; $("#password").value = pw;
                $$("[data-demo]").forEach((button) => {
                    const selected = button === b;
                    button.classList.toggle("active", selected);
                    button.setAttribute("aria-pressed", String(selected));
                });
                say("Demo details filled in. Press Login to continue.", "ok");
            };
        });
        $$("input", form).forEach((input) => input.addEventListener("input", () => {
            $$("[data-demo]").forEach((button) => {
                button.classList.remove("active");
                button.setAttribute("aria-pressed", "false");
            });
        }));
        const pw = $("#password");
        $(".pw-toggle").onclick = (e) => {
            const show = pw.type === "password";
            pw.type = show ? "text" : "password";
            e.currentTarget.style.color = show ? "var(--primary)" : "";
            e.currentTarget.setAttribute("aria-label", show ? "Hide password" : "Show password");
            e.currentTarget.setAttribute("aria-pressed", String(show));
        };
        $("#forgotBtn").onclick = () => {
            const email = prompt("Enter the email address for your ClinicEase account:");
            if (email === null) return;
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return say("Please enter a valid email address.");
            say("Password reset is a demo interface only. Email delivery needs a backend service.", "ok");
        };

        form.onsubmit = async (e) => {
            e.preventDefault(); say("");
            if (!form.checkValidity()) return invalid("Please enter your email and password.");
            await withBusy($("button[type=submit]", form), async () => {
                try { afterLogin(await api.login($("#email").value, $("#password").value)); }
                catch (err) { say(err.message); }
            });
        };
    } else {
       
        const meter = $("#meter");
        $("#password").addEventListener("input", (e) => {
            const { score, label } = passwordStrength(e.target.value);
            meter.className = `meter s${score}`;
            $$("i", meter).forEach((bar, i) => bar.classList.toggle("on", i < score));
            $("span", meter).textContent = e.target.value ? label : "";
        });

        form.onsubmit = async (e) => {
            e.preventDefault(); say("");
            if (!form.checkValidity()) return invalid("Please complete all required fields correctly, including the terms confirmation.");
            if ($("#name").value.trim().length < 2) return invalid("Please enter your full name.");
            if ($("#password").value !== $("#confirmPassword").value) return invalid("Passwords do not match.");
            const data = Object.fromEntries(new FormData(form));
            await withBusy($("button[type=submit]", form), async () => {
                try { afterLogin(await api.register(data)); }
                catch (err) { say(err.message); }
            });
        };
    }
})();
