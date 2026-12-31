(async function () {
    if (!CE.ok) return;
    const view = $("#view");
    const doctors = await api.getDoctors();
    const doctorOf = (a) => doctors.find((d) => d.id === a.doctorId);

    const hour = new Date().getHours();
    const hello = `${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}`;

    view.innerHTML = `
    <div class="app-head">
      <div><h2 id="greeting"></h2><p>Your next visit, reminders and booking history.</p></div>
      <a href="appointment.html" class="btn btn-primary btn-lg">${icon("plus", 16)} Book new appointment</a>
    </div>
    <div id="nextBox"></div>
    <div class="kpi-grid" id="patientKpis"></div>
    <div class="two-cards">
      <div class="card"><div class="card-head"><h3>Reminders</h3></div><div class="mini-list" id="patientNotifs"></div></div>
      <div class="card"><div class="card-head"><h3>My profile</h3><button type="button" class="btn btn-ghost btn-sm" id="editProfile">${icon("edit", 14)} Edit</button></div><div class="kv" id="patientInfo"></div></div>
    </div>
    <div class="app-head"><h3>Booking history</h3><div class="filters" id="filters"></div></div>
    <div class="table-wrap"><table>
      <thead><tr><th>ID</th><th>Doctor</th><th>Service</th><th>Date &amp; time</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody id="myApptsBody"></tbody>
    </table></div>`;
    if (window.CE_I18N) window.CE_I18N.refresh(view);


    function renderProfile() {
        const u = api.currentUser();
        $("#greeting").textContent = `${hello}, ${u.name.split(" ")[0]}`;
        const rows = [["user", u.name], ["mail", u.email], ["phone", u.phone || "—"], ["calendar", `${u.gender || "—"} · born ${u.dob ? fmtDate(u.dob) : "—"}`]];
        $("#patientInfo").innerHTML = rows.map(([i, t]) => `<div style="display:flex;gap:8px;align-items:center"><span style="color:var(--primary)">${icon(i, 15)}</span>${esc(t)}</div>`).join("");
    }

    $("#editProfile").onclick = () => {
        const u = api.currentUser();
        const body = document.createElement("form");
        body.noValidate = true;
        body.innerHTML = `
      <div class="fg"><label class="req" for="pName">Full name</label><input id="pName" name="name" value="${esc(u.name)}" required /></div>
      <div class="two-col">
        <div class="fg"><label class="req" for="pPhone">Phone</label><input id="pPhone" name="phone" value="${esc(u.phone || "")}" pattern="[0-9+ ]{8,16}" required /></div>
        <div class="fg"><label for="pGender">Gender</label><select id="pGender" name="gender">${["Female", "Male", "Other"].map((g) => `<option ${g === u.gender ? "selected" : ""}>${g}</option>`).join("")}</select></div>
      </div>
      <div class="fg"><label for="pDob">Date of birth</label><input type="date" id="pDob" name="dob" value="${esc(u.dob || "")}" max="${todayISO()}" /></div>
      <p class="hint">Your email (${esc(u.email)}) cannot be changed.</p>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-no>Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div>`;
        const m = openModal({ title: "Edit profile", body });
        $("[data-no]", body).onclick = m.close;
        body.onsubmit = async (e) => {
            e.preventDefault();
            await withBusy($("button[type=submit]", body), async () => {
                try { await api.updateProfile(Object.fromEntries(new FormData(body))); m.close(); renderProfile(); toast("Profile updated.", "success"); }
                catch (err) { toast(err.message, "error"); }
            });
        };
    };


    let all = [];
    let filter = "All";

    async function load() {
        $("#myApptsBody").innerHTML = `<tr><td colspan="7">${loadingHTML("Loading your appointments…")}</td></tr>`;
        try { all = await api.myAppointments(); }
        catch (err) { toast(err.message, "error"); all = []; }
        render();
    }
    const by = (s) => all.filter((a) => a.status === s);

    function render() {
        const upcoming = by("Upcoming");

        const next = upcoming[0];
        const nd = next && doctorOf(next);
        $("#nextBox").innerHTML = next ? `
      <div class="next-card">
        <div class="who">${photoHTML(next.doctorName, nd ? nd.photo : "", "avatar")}
          <div><small>NEXT APPOINTMENT</small><h3>${esc(next.doctorName)}</h3><p>${esc(next.service)} · ${esc(next.clinic)}</p></div></div>
        <div class="when">${icon("calendar", 15)} ${esc(relativeDay(next.date))}<br>${esc(fmtTime(next.time))}</div>
      </div>` : `
      <div class="card" style="margin-bottom:16px">${emptyState("calendar", "No upcoming appointment", "Book a visit and it will show up here.")}
        <div style="text-align:center"><a href="appointment.html" class="btn btn-primary">Book appointment</a></div></div>`;

        const kpis = [["calendar", "Total", all.length, ""], ["clock", "Upcoming", upcoming.length, "accent"],
        ["check-circle", "Completed", by("Completed").length, "t-green"], ["ban", "Cancelled", by("Cancelled").length, "t-red"]];
        $("#patientKpis").innerHTML = kpis.map(([i, l, n, c]) => `<div class="kpi ${c}"><span class="k-ico">${icon(i, 20)}</span><div><span>${l}</span><strong>${n}</strong></div></div>`).join("");

        const soon = upcoming.filter((a) => new Date(`${a.date}T${a.time}`) - Date.now() < 48 * 3600e3);
        $("#patientNotifs").innerHTML = upcoming.length
            ? upcoming.slice(0, 3).map((a) => `<div class="row ${soon.includes(a) ? "soon" : ""}">${icon(soon.includes(a) ? "alert" : "bell", 15)}
          <span>${soon.includes(a) ? "<b>Soon:</b> " : ""}${esc(a.doctorName)} · ${esc(relativeDay(a.date))} at ${esc(fmtTime(a.time))}</span></div>`).join("")
            : `<div class="row" style="color:var(--muted)">No reminders. You are all set.</div>`;

        const counts = { All: all.length, Upcoming: upcoming.length, Completed: by("Completed").length, Cancelled: by("Cancelled").length };
        $("#filters").innerHTML = Object.keys(counts).map((f) =>
            `<button type="button" class="f-btn ${f === filter ? "active" : ""}" data-f="${f}">${f}<span class="ct">${counts[f]}</span></button>`).join("");
        $$(".f-btn").forEach((b) => { b.onclick = () => { filter = b.dataset.f; render(); }; });

        const rows = filter === "All" ? all : by(filter);
        $("#myApptsBody").innerHTML = rows.length ? rows.map((a) => {
            const can = api.canModify(a);
            const lock = can ? "" : `disabled title="Changes are allowed until ${api.config.noticeHours} hours before the visit"`;
            return `
      <tr>
        <td data-label="ID"><strong>${esc(a.id)}</strong></td>
        <td data-label="Doctor"><span><strong>${esc(a.doctorName)}</strong><br><small>${esc(a.specialty)}</small></span></td>
        <td data-label="Service">${esc(a.service)}</td>
        <td data-label="When"><span>${esc(relativeDay(a.date))}<br><strong>${esc(fmtTime(a.time))}</strong></span></td>
        <td data-label="Reason"><span>${esc(a.reason)}${a.notes ? `<br><small>${esc(a.notes)}</small>` : ""}</span></td>
        <td data-label="Status">${statusBadge(a.status)}</td>
        <td class="actions-cell">${a.status === "Upcoming" ? `<div class="actions">
          <button class="btn btn-ghost btn-sm" data-act="ics" data-id="${esc(a.id)}" title="Add to calendar" aria-label="Add to calendar">${icon("calendar-check", 14)}</button>
          <button class="btn btn-ghost btn-sm" data-act="resched" data-id="${esc(a.id)}" ${lock}>Reschedule</button>
          <button class="btn btn-danger btn-sm" data-act="cancel" data-id="${esc(a.id)}" ${lock}>Cancel</button></div>` : "—"}</td>
      </tr>`;
        }).join("") : `<tr><td colspan="7">${emptyState("inbox", "Nothing here", filter === "All" ? "You have no appointments yet." : `No ${filter.toLowerCase()} appointments.`)}</td></tr>`;

        $$("[data-act=cancel]").forEach((b) => { b.onclick = () => cancel(b.dataset.id); });
        $$("[data-act=resched]").forEach((b) => { b.onclick = () => reschedule(b.dataset.id); });
        $$("[data-act=ics]").forEach((b) => { b.onclick = () => downloadFile(`${b.dataset.id}.ics`, makeICS(all.find((x) => x.id === b.dataset.id)), "text/calendar"); });
    }

    async function cancel(id) {
        const a = all.find((x) => x.id === id);
        const ok = await confirmDialog({
            title: "Cancel this appointment?",
            message: `${a.doctorName} · ${fmtDate(a.date)} at ${fmtTime(a.time)}. The time slot will become free for other patients.`,
            confirmText: "Yes, cancel it", cancelText: "Keep it", danger: true
        });
        if (!ok) return;
        try { await api.cancelAppointment(id); toast("Appointment cancelled.", "success"); }
        catch (err) { toast(err.message, "error"); }
        load();
    }

    function reschedule(id) {
        const a = all.find((x) => x.id === id);
        const body = document.createElement("div");
        body.innerHTML = `
      <p class="modal-text" style="margin-bottom:10px"><b>${esc(a.doctorName)}</b> · now ${esc(fmtDate(a.date))} at ${esc(fmtTime(a.time))}</p>
      <div id="rsPicker"></div>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-no>Close</button><button type="button" class="btn btn-primary" data-yes disabled>Save new time</button></div>`;
        const m = openModal({ title: "Reschedule appointment", body, wide: true });
        let value = { date: a.date, time: a.time };
        const save = $("[data-yes]", body);
        mountSlotPicker($("#rsPicker", body), {
            doctorId: a.doctorId, date: a.date, time: a.time, excludeId: a.id,
            onChange: (v) => { value = v; save.disabled = !(v.date && v.time && (v.date !== a.date || v.time !== a.time)); }
        });
        $("[data-no]", body).onclick = m.close;
        save.onclick = () => withBusy(save, async () => {
            try {
                await api.rescheduleAppointment(a.id, value.date, value.time);
                m.close();
                toast(`Moved to ${fmtDate(value.date)} at ${fmtTime(value.time)}.`, "success");
                load();
            } catch (err) { toast(err.message, "error"); }
        });
    }

    renderProfile();
    load();
})();
