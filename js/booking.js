(async function () {
    if (!CE.ok) return;
    const user = CE.user;
    const params = new URLSearchParams(location.search);
    const view = $("#view");
    view.innerHTML = loadingHTML("Loading booking form…");

    const [doctors, services, clinics] = await Promise.all([api.getDoctors(), api.getServices(), api.getClinics()]);
    const byId = (id) => doctors.find((d) => d.id === id);
    let doctor = byId(params.get("doctor")) || doctors[0];
    let picked = { date: null, time: null };

    const DETAILS = [
        [{ id: "fName", name: "patientName", label: "Patient name", type: "text", req: 1, value: user.name },
        { id: "fPhone", name: "phone", label: "Phone number", type: "tel", req: 1, value: user.phone || "", attrs: `pattern="[0-9+ ]{8,16}"` }],
        [{ id: "fEmail", name: "email", label: "Email", type: "email", req: 1, value: user.email },
        { id: "fClinic", name: "clinic", label: "Clinic", type: "select", options: clinics }],
        [{ id: "fService", name: "service", label: "Service", type: "select", options: services.map((s) => s.name) },
        { id: "fSpecialty", label: "Specialty", type: "text", attrs: "readonly" }]
    ];
    const input = (f) => `
    <div class="fg"><label ${f.req ? 'class="req"' : ""} for="${f.id}">${f.label}</label>
      ${f.type === "select"
            ? `<select id="${f.id}" name="${f.name}">${f.options.map((o) => `<option>${esc(o)}</option>`).join("")}</select>`
            : `<input type="${f.type}" id="${f.id}" ${f.name ? `name="${f.name}"` : ""} value="${esc(f.value || "")}" ${f.attrs || ""} ${f.req ? "required" : ""} />`}
    </div>`;

    view.innerHTML = `
    <div class="app-head"><div><h2>Book an appointment</h2><p>Choose a doctor, pick a free time, then confirm.</p></div></div>
    <div id="bookView" class="book-grid">
      <div class="book-main">
        <section class="card step"><h3><span class="n">1</span>Choose a doctor</h3><div class="doc-pick" id="doctorList"></div></section>
        <section class="card step"><h3><span class="n">2</span>Pick a date and time</h3><div id="picker"></div></section>
        <form class="card step" id="bookingForm" novalidate>
          <h3><span class="n">3</span>Your details</h3>
          ${DETAILS.map((row) => `<div class="two-col">${row.map(input).join("")}</div>`).join("")}
          <div class="fg"><label class="req" for="fReason">Reason for visit</label><input type="text" id="fReason" name="reason" maxlength="120" placeholder="e.g. Routine checkup" required /></div>
          <div class="fg"><label for="fNotes">Notes <small style="color:var(--muted);font-weight:600">(optional)</small></label><textarea id="fNotes" name="notes" rows="2" maxlength="300" placeholder="Anything the doctor should know"></textarea></div>
        </form>
      </div>
      <aside class="card summary" id="summary" aria-live="polite"></aside>
    </div>
    <div id="confirmBox" class="card" hidden></div>`;
    if (window.CE_I18N) window.CE_I18N.refresh(view);

    /* Pre-fill from the home page links: ?service=… */
    const wantedService = services.find((s) => s.name === params.get("service"));
    function syncDoctorFields() {
        $("#fSpecialty").value = doctor.specialty;
        $("#fService").value = wantedService && !syncDoctorFields.used ? wantedService.name : doctor.service;
        syncDoctorFields.used = true;
    }
    syncDoctorFields();

  
    function renderDoctors() {
        $("#doctorList").innerHTML = doctors.map((d) => `
      <button type="button" class="doc-opt ${d.id === doctor.id ? "sel" : ""}" data-id="${esc(d.id)}" aria-pressed="${d.id === doctor.id}">
        ${photoHTML(d.name, d.photo, "avatar")}
        <span><strong>${esc(d.name)}</strong><small>${esc(d.specialty)}</small></span>
      </button>`).join("");
        $$(".doc-opt").forEach((b) => {
            b.onclick = () => {
                if (b.dataset.id === doctor.id) return;
                doctor = byId(b.dataset.id);
                picked = { date: null, time: null };
                syncDoctorFields();
                renderDoctors(); renderSummary();
                picker.setDoctor(doctor.id);
            };
        });
    }

    
    const wantedDate = params.get("date");
    const picker = mountSlotPicker($("#picker"), {
        doctorId: doctor.id,
        date: wantedDate && wantedDate >= todayISO() ? wantedDate : null,
        onChange: ({ date, time }) => { picked = { date, time }; renderSummary(); }
    });

    
    function renderSummary() {
        const row = (label, value) => `<div class="sum-row"><span>${label}</span>${value ? `<strong>${esc(value)}</strong>` : `<strong class="todo">Not chosen yet</strong>`}</div>`;
        const ready = picked.date && picked.time;
        $("#summary").innerHTML = `
      <h3>Your booking</h3>
      <div class="sum-doc">${photoHTML(doctor.name, doctor.photo, "avatar")}<span><strong>${esc(doctor.name)}</strong><small>${esc(doctor.specialty)}</small></span></div>
      ${row("Date", picked.date ? fmtDate(picked.date) : "")}
      ${row("Time", picked.time ? fmtTime(picked.time) : "")}
      <p class="sum-note">${icon("clock", 13)} You can reschedule or cancel up to ${api.config.noticeHours} hours before your visit.</p>
      <button type="submit" form="bookingForm" class="btn btn-primary btn-lg btn-block" id="confirmBtn" ${ready ? "" : "disabled"}>${icon("check", 16)} Confirm booking</button>
      ${ready ? "" : `<p class="hint t-center" style="text-align:center">Choose a date and time to continue.</p>`}`;
    }

    
    const form = $("#bookingForm");
    $$("input, select", form).forEach((el) => el.addEventListener("blur", () => el.classList.add("touched")));

    form.onsubmit = async (e) => {
        e.preventDefault();
        if (!picked.date || !picked.time) { toast("Please choose a date and time.", "error"); return; }
        if (!form.checkValidity()) {
            $$("input, select", form).forEach((i) => i.classList.add("touched"));
            form.reportValidity();
            return;
        }
        const fd = Object.fromEntries(new FormData(form));
        await withBusy($("#confirmBtn"), async () => {
            try {
                showConfirmation(await api.createAppointment({ ...fd, doctorId: doctor.id, date: picked.date, time: picked.time }));
            } catch (err) {
                toast(err.message, "error");
                picker.refresh(); // the slot may have been taken: reload the times
            }
        });
    };

    
    function showConfirmation(a) {
        $("#bookView").hidden = true;
        const box = $("#confirmBox");
        const rows = [["Appointment ID", a.id], ["Status", statusBadge(a.status), true], ["Patient", a.patientName], ["Doctor", a.doctorName],
        ["Service", a.service], ["Date", fmtDate(a.date)], ["Time", fmtTime(a.time)], ["Clinic", a.clinic]];
        box.hidden = false;
        box.innerHTML = `
      <div class="success">
        <div class="tick">${icon("check", 34)}</div>
        <h2>Booking successful</h2>
        <p style="color:var(--muted);font-size:15px;line-height:1.55">Your appointment is confirmed. Please arrive 10 minutes early.</p>
        <div class="kv">${rows.map(([k, v, raw]) => `<div><span>${k}</span><b>${raw ? v : esc(v)}</b></div>`).join("")}</div>
        <div class="actions">
          <a href="dashboard.html" class="btn btn-primary btn-lg">${icon("list", 16)} My appointments</a>
          <button type="button" class="btn btn-ghost btn-lg" id="icsBtn">${icon("calendar-check", 16)} Add to calendar</button>
          <button type="button" class="btn btn-ghost btn-lg" id="printBtn">${icon("print", 16)} Print</button>
          <a href="appointment.html" class="btn btn-ghost btn-lg">${icon("plus", 16)} Book another</a>
        </div>
      </div>`;
        $("#icsBtn").onclick = () => downloadFile(`${a.id}.ics`, makeICS(a), "text/calendar");
        $("#printBtn").onclick = () => window.print();
        window.scrollTo({ top: 0, behavior: "smooth" });
        toast("Appointment booked!", "success");
    }

    renderDoctors();
    renderSummary();
})();
