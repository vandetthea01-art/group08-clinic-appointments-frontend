(async function () {
    if (!CE.ok) return;

    
    const HOW = [
        ["search", "Choose a doctor", "See each doctor's specialty and the next free time."],
        ["calendar-check", "Pick a free slot", "Booked times are blocked, so two people can never take the same slot."],
        ["bell", "Get confirmation", "Check your status, reschedule or cancel from your dashboard."]
    ];
    
    const SURVEY = [
        [85.7, "waited because they did not know which times were open"],
        [50, "had two people book the same or overlapping time"],
        [64.3, "lost time or felt confused about appointment times"],
        [57.1, "want reminders about their appointment"]
    ];
    const FAQ = [
        ["How do I book an appointment?", "Create a free account, choose a doctor, pick a date and an open time, then press Confirm. You get your booking right away."],
        ["Can two people book the same time?", "No. When a slot is booked it turns red for everyone, and the system checks again at the moment of booking."],
        [`Can I change or cancel my booking?`, `Yes. You can reschedule or cancel from your dashboard up to ${api.config.noticeHours} hours before the visit.`],
        ["How far ahead can I book?", `Up to ${api.config.bookingWindowDays} days ahead, on the days each doctor works.`],
        ["Is this a real clinic?", "No. ClinicEase is a student project built for the JavaScript course (Group 8). The doctors and data are examples."]
    ];

    const page = $("#page");
    page.innerHTML = loadingHTML("Loading ClinicEase…");
    let doctors, services;
    try { [doctors, services] = await Promise.all([api.getDoctors(), api.getServices()]); }
    catch (e) { page.innerHTML = `<p role="alert" style="padding:48px;text-align:center">${esc(e.message)} <a href="login.html">Login</a></p>`; return; }
    const lead = doctors[0];

    page.innerHTML = `
    <section class="hero-x" id="home">
      <div class="container wrap">
        <div>
          <span class="eyebrow home-brand-eyebrow">${renderClinicEaseLogo({ size: 22 })}<span>CLINICEASE · APPOINTMENT SYSTEM</span></span>
          <h1>See open times. <em>Book in seconds.</em> No double booking.</h1>
          <p class="lead">Choose your doctor, pick a free time slot and get a confirmation right away. Reschedule or cancel from your phone.</p>
          <form class="quick-bar" id="homeQuickForm">
            <div class="q-field"><label for="hDoctor">${icon("stethoscope", 13)} Doctor</label>
              <select id="hDoctor"><option value="">Any doctor</option>${doctors.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("")}</select></div>
            <div class="q-div"></div>
            <div class="q-field"><label for="hDate">${icon("calendar", 13)} Date</label>
              <input type="date" id="hDate" min="${todayISO()}" max="${addDays(todayISO(), api.config.bookingWindowDays - 1)}" value="${todayISO()}" /></div>
            <button type="submit" class="btn btn-primary btn-lg">Find a slot</button>
          </form>
          <div class="hero-trust">
            <span>${icon("shield", 16)} No double booking</span>
            <span>${icon("phone2", 16)} Made for phones</span>
            <span>${icon("bell", 16)} Booking reminders</span>
          </div>
        </div>
        <div class="hero-art">
          <div class="blob"></div>
          ${photoHTML(lead.name, lead.photo, "portrait")}
          <div class="float-card ok fc-1"><span class="fi">${icon("check-circle", 18)}</span><div><b>Slot protected</b><small>Booked times are blocked</small></div></div>
          <div class="float-card fc-2"><span class="fi">${icon("clock", 18)}</span><div><b id="heroNext">Checking…</b><small>${esc(lead.name)}</small></div></div>
        </div>
      </div>
    </section>

    <section class="sec-x alt" id="how">
      <div class="container">
        <div class="sec-head reveal"><h2>How it works</h2><p>Three simple steps for patients.</p></div>
        <div class="how-grid">${HOW.map(([ico, title, text], i) => `
          <article class="card how reveal" style="transition-delay:${i * 90}ms">
            <div class="bubble">${icon(ico, 26)}</div><div class="step-no">STEP ${i + 1}</div><h3>${title}</h3><p>${text}</p>
          </article>`).join("")}</div>
      </div>
    </section>

    <section class="sec-x" id="doctors">
      <div class="container">
        <div class="sec-head reveal"><h2>Our doctors</h2><p>Select a specialist to book a visit.</p></div>
        <div class="doc-grid">${doctors.map((d, i) => `
          <article class="card doc-card reveal" style="transition-delay:${i * 90}ms">
            ${photoHTML(d.name, d.photo)}
            <div class="doc-body">
              <h3>${esc(d.name)}</h3><div class="role">${esc(d.specialty)}</div>
              <div class="doc-meta"><span>${icon("star", 13)} ${d.years} years</span><span>${icon("users", 13)} ${esc(d.languages)}</span></div>
              <div class="next-free none" id="next-${esc(d.id)}">${icon("clock", 13)} Checking next free time…</div>
              <a href="appointment.html?doctor=${encodeURIComponent(d.id)}" class="btn btn-primary btn-block">Book appointment ${icon("arrow", 15)}</a>
            </div>
          </article>`).join("")}</div>
      </div>
    </section>

    <section class="sec-x alt" id="services">
      <div class="container">
        <div class="sec-head reveal"><h2>Clinic services</h2><p>Choose the care you need.</p></div>
        <div class="svc-grid">${services.map((s, i) => `
          <article class="card svc reveal" style="transition-delay:${i * 70}ms">
            <div class="s-ico">${icon(s.icon, 24)}</div><h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p>
            <a href="appointment.html?service=${encodeURIComponent(s.name)}" class="btn btn-ghost btn-block">Select service</a>
          </article>`).join("")}</div>
      </div>
    </section>

    <section class="stat-band" id="why">
      <div class="container">
        <div class="sec-head reveal"><h2>Why we built ClinicEase</h2><p>We asked people how they book clinic visits today. This is what they told us.</p></div>
        <div class="stats">${SURVEY.map(([n, text]) => `
          <div class="stat reveal"><div class="num"><b data-count="${n}">0</b><sup>%</sup></div><p>${text}</p></div>`).join("")}</div>
        <p class="stat-note">Source: our own survey, 14 responses, 14–15 December 2026.</p>
      </div>
    </section>

    <section class="sec-x" id="faq">
      <div class="container">
        <div class="sec-head reveal"><h2>Frequently asked questions</h2><p>Quick answers before you book.</p></div>
        <div class="faq reveal">${FAQ.map(([q, a], i) => `<details ${i === 0 ? "open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
      </div>
    </section>

    <section class="sec-x" style="padding-top:0">
      <div class="container">
        <div class="cta reveal">
          <div><h2>Ready to see a doctor?</h2><p>Pick a free time in less than a minute.</p></div>
          <a href="${CE.user ? "appointment.html" : "register.html"}" class="btn btn-lg">${CE.user ? "Book appointment" : "Create free account"} ${icon("arrow", 16)}</a>
        </div>
      </div>
    </section>`;

    $("#homeQuickForm").onsubmit = (e) => {
        e.preventDefault();
        const q = new URLSearchParams();
        if ($("#hDoctor").value) q.set("doctor", $("#hDoctor").value);
        if ($("#hDate").value) q.set("date", $("#hDate").value);
        location.href = "appointment.html?" + q.toString();
    };

    const showNext = (d, next) => {
        const el = $(`#next-${d.id}`);
        if (!el) return;
        el.innerHTML = next ? `${icon("clock", 13)} Next free: ${esc(relativeDay(next.date))} · ${esc(fmtTime(next.time))}` : `${icon("clock", 13)} No free slots right now`;
        el.classList.toggle("none", !next);
    };
    doctors.forEach(async (d) => {
        const next = await api.nextAvailable(d.id);
        showNext(d, next);
        if (d.id === lead.id) $("#heroNext").textContent = next ? `Next free: ${relativeDay(next.date)} ${fmtTime(next.time)}` : "No free slots today";
    });

    revealOnScroll();
    countUpOnScroll();
})();
