window.CEManage = (function () {
  const PHONE_PATTERN = "[0-9+ ]{8,16}";
  const ROLE_LABEL = { patient: "Patient", doctor: "Doctor", admin: "Admin" };

  function field(f) {
    const id = `mf-${f.name}`;
    const req = f.req ? ' class="req"' : "";
    let control;
    if (f.type === "select") {
      control = `<select id="${id}" name="${f.name}" ${f.req ? "required" : ""}>${f.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(f.value ?? "") ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
    } else if (f.type === "textarea") {
      control = `<textarea id="${id}" name="${f.name}" rows="2" maxlength="${f.max || 300}" placeholder="${esc(f.placeholder || "")}">${esc(f.value ?? "")}</textarea>`;
    } else {
      control = `<input id="${id}" name="${f.name}" type="${f.type || "text"}" value="${esc(f.value ?? "")}" placeholder="${esc(f.placeholder || "")}" ${f.req ? "required" : ""} ${f.attrs || ""} />`;
    }
    return `<div class="fg"><label${req} for="${id}">${f.label}</label>${control}${f.hint ? `<small class="mng-hint">${f.hint}</small>` : ""}</div>`;
  }
  const row = (...fields) => `<div class="two-col">${fields.map(field).join("")}</div>`;

  function formModal({ title, html, submitText, wide = true, save, onSaved }) {
    const body = document.createElement("div");
    body.innerHTML = `<form class="mng-form" novalidate>${html}
      <div class="mng-error" role="alert" hidden></div>
      <div class="modal-actions"><button type="button" class="btn btn-ghost" data-cancel>Cancel</button>
      <button type="submit" class="btn btn-primary">${esc(submitText)}</button></div></form>`;
    const modal = openModal({ title, body, wide });
    if (window.CE_I18N) window.CE_I18N.refresh(body);
    const form = $("form", body);
    const err = $(".mng-error", body);
    $("[data-cancel]", body).onclick = modal.close;
    form.onsubmit = async (e) => {
      e.preventDefault();
      err.hidden = true;
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = Object.fromEntries(new FormData(form));
      await withBusy($("button[type=submit]", form), async () => {
        try {
          const result = await save(data);
          modal.close();
          if (onSaved) await onSaved(result);
        } catch (error) {
          err.textContent = error.message || "Something went wrong. Please try again.";
          err.hidden = false;
        }
      });
    };
    const first = $("input, select, textarea", form);
    if (first) first.focus();
    return modal;
  }

  async function doctorForm({ doctor = null, onSaved }) {
    const services = await api.getServices();
    const d = doctor || {};
    const html = `
      ${row({ name: "name", label: "Doctor name", req: 1, value: d.name, placeholder: "e.g. Dr. Sokha Lim", attrs: 'maxlength="60"' },
            { name: "specialty", label: "Specialty", req: 1, value: d.specialty, placeholder: "e.g. Dermatologist", attrs: 'maxlength="60"' })}
      ${row({ name: "service", label: "Service offered", type: "select", value: d.service, options: services.map((s) => ({ value: s.name, label: s.name })) },
            { name: "qualification", label: "Qualification", value: d.qualification, placeholder: "e.g. MD, Dermatology", attrs: 'maxlength="60"' })}
      ${row({ name: "years", label: "Years of experience", type: "number", req: 1, value: d.years ?? 5, attrs: 'min="0" max="60" step="1"' },
            { name: "fee", label: "Fee per visit (USD)", type: "number", req: 1, value: d.fee ?? 20, attrs: 'min="0" max="10000" step="1"' })}
      ${row({ name: "languages", label: "Languages", value: d.languages ?? "Khmer, English", attrs: 'maxlength="60"' },
            { name: "room", label: "Clinic room", value: d.room, placeholder: "e.g. Toul Kork · Room 210", attrs: 'maxlength="60"' })}
      ${field({ name: "skills", label: "Skills", value: (d.skills || []).join(", "), placeholder: "Separate with commas", type: "text", attrs: 'maxlength="200"' })}
      ${field({ name: "bio", label: "Short bio", type: "textarea", value: d.bio, placeholder: "One or two sentences patients will read", max: 200 })}
      ${doctor ? "" : `<fieldset class="mng-fieldset"><legend>Doctor login (optional)</legend>
        ${row({ name: "loginEmail", label: "Login email", type: "email", placeholder: "doctor@clinicease.com" },
              { name: "loginPassword", label: "Temporary password", type: "text", attrs: 'minlength="6"', hint: "At least 6 characters." })}
      </fieldset>`}`;
    formModal({
      title: doctor ? `Edit ${doctor.name}` : "Add doctor",
      html, submitText: doctor ? "Save changes" : "Add doctor",
      save: (data) => (doctor ? api.adminUpdateDoctor(doctor.id, data) : api.adminAddDoctor(data)),
      onSaved: async (saved) => { toast(doctor ? "Doctor updated." : "Doctor added.", "success"); if (onSaved) await onSaved(saved); }
    });
  }

  async function deleteDoctor(doctor, onDone) {
    const ok = await confirmDialog({ title: "Remove doctor", message: `Remove ${doctor.name} from the clinic? Their schedule and login will be deleted. Past appointments stay in the records.`, confirmText: "Remove doctor", danger: true });
    if (!ok) return;
    try { await api.adminDeleteDoctor(doctor.id); toast("Doctor removed.", "success"); if (onDone) await onDone(); }
    catch (error) { toast(error.message, "error"); }
  }

  function patientForm({ patient = null, onSaved }) {
    const p = patient || {};
    const html = `
      ${row({ name: "name", label: "Full name", req: 1, value: p.name, attrs: 'maxlength="60"' },
            { name: "email", label: "Email", type: "email", req: 1, value: p.email, attrs: patient ? "readonly" : "" })}
      ${row({ name: "phone", label: "Phone number", type: "tel", value: p.phone, placeholder: "+855 12 345 678", attrs: `pattern="${PHONE_PATTERN}"` },
            { name: "gender", label: "Gender", type: "select", value: p.gender, options: [{ value: "", label: "Not stated" }, { value: "Female", label: "Female" }, { value: "Male", label: "Male" }] })}
      ${row({ name: "dob", label: "Date of birth", type: "date", value: p.dob, attrs: `max="${todayISO()}"` },
            patient ? { name: "_", label: "Account", value: "Email cannot be changed", attrs: "readonly" }
                    : { name: "password", label: "Temporary password", type: "text", req: 1, attrs: 'minlength="6"', hint: "At least 6 characters." })}`;
    formModal({
      title: patient ? `Edit ${patient.name}` : "Add patient",
      html, submitText: patient ? "Save changes" : "Add patient",
      save: (data) => (patient ? api.adminUpdatePatient(patient.email, data) : api.adminCreatePatient(data)),
      onSaved: async (saved) => { toast(patient ? "Patient updated." : "Patient added.", "success"); if (onSaved) await onSaved(saved); }
    });
  }

 
  async function renderUsers(host) {
    host.innerHTML = loadingHTML("Loading accounts…");
    let users, doctors;
    try { [users, doctors] = await Promise.all([api.adminUsers(), api.getDoctors()]); }
    catch (error) { host.innerHTML = emptyState("alert", "Could not load accounts", error.message); return; }
    const me = CE.user.email;
    const doctorName = (id) => (doctors.find((d) => d.id === id) || {}).name || "—";
    const counts = { admin: 0, doctor: 0, patient: 0 };
    users.forEach((u) => { counts[u.role] = (counts[u.role] || 0) + 1; });
    const refresh = () => renderUsers(host);

    host.innerHTML = `
      <div class="app-head"><div><h2>Users &amp; roles</h2><p>Create accounts, change who can do what, and reset passwords.</p></div>
        <button type="button" class="btn btn-primary" id="userAdd">${icon("plus", 16)} Add user</button></div>
      <div class="mng-counts">${Object.entries(counts).map(([r, n]) => `<span class="mng-count role-${r}"><b>${n}</b> ${ROLE_LABEL[r]}${n === 1 ? "" : "s"}</span>`).join("")}</div>
      <section class="patient-table-card"><div class="patient-table-wrap">
        <table class="patient-table mng-table"><thead><tr><th>User</th><th>Role</th><th>Linked doctor</th><th class="patient-actions-heading">Actions</th></tr></thead>
        <tbody>${users.map((u) => `<tr>
          <td><span class="patient-directory-name-copy"><strong>${esc(u.name)}${u.email === me ? " (you)" : ""}</strong><small>${esc(u.email)}</small></span></td>
          <td><span class="mng-role role-${esc(u.role)}">${esc(ROLE_LABEL[u.role] || u.role)}</span></td>
          <td>${u.role === "doctor" ? esc(doctorName(u.doctorId)) : "—"}</td>
          <td class="patient-actions-cell"><div class="mng-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-role="${esc(u.email)}" ${u.email === me ? "disabled" : ""}>${icon("shield", 14)} Change role</button>
            <button type="button" class="btn btn-ghost btn-sm" data-pass="${esc(u.email)}">${icon("lock-keyhole", 14)} Reset password</button>
            <button type="button" class="btn btn-danger btn-sm" data-del="${esc(u.email)}" ${u.email === me ? "disabled" : ""}>${icon("x", 14)} Delete</button>
          </div></td></tr>`).join("")}</tbody></table></div></section>`;
    if (window.CE_I18N) window.CE_I18N.refresh(host);

    const find = (email) => users.find((u) => u.email === email);
    const roleOptions = (current) => ["patient", "doctor", "admin"].map((r) => ({ value: r, label: ROLE_LABEL[r] }));
    const doctorOptions = doctors.map((d) => ({ value: d.id, label: d.name }));

    $("#userAdd", host).onclick = () => {
      const modal = formModal({
        title: "Add user",
        html: `${row({ name: "name", label: "Full name", req: 1, attrs: 'maxlength="60"' }, { name: "email", label: "Email", type: "email", req: 1 })}
               ${row({ name: "role", label: "Role", type: "select", value: "patient", options: roleOptions() },
                     { name: "doctorId", label: "Linked doctor (doctors only)", type: "select", options: [{ value: "", label: "— None —" }, ...doctorOptions] })}
               ${row({ name: "password", label: "Temporary password", type: "text", req: 1, attrs: 'minlength="6"', hint: "At least 6 characters." },
                     { name: "phone", label: "Phone (optional)", type: "tel", attrs: `pattern="${PHONE_PATTERN}"` })}`,
        submitText: "Add user",
        save: (data) => api.adminCreateUser(data),
        onSaved: async () => { toast("User added.", "success"); await refresh(); }
      });
    };
    $$("[data-role]", host).forEach((b) => { b.onclick = () => {
      const u = find(b.dataset.role);
      formModal({
        title: `Change role — ${u.name}`, wide: false,
        html: `${field({ name: "role", label: "Role", type: "select", value: u.role, options: roleOptions() })}
               ${field({ name: "doctorId", label: "Linked doctor (doctors only)", type: "select", value: u.doctorId || "", options: [{ value: "", label: "— None —" }, ...doctorOptions] })}`,
        submitText: "Save role",
        save: (data) => api.adminSetRole(u.email, data.role, data.doctorId),
        onSaved: async () => { toast("Role updated.", "success"); await refresh(); }
      });
    }; });
    $$("[data-pass]", host).forEach((b) => { b.onclick = () => {
      const u = find(b.dataset.pass);
      formModal({
        title: `Reset password — ${u.name}`, wide: false,
        html: field({ name: "password", label: "New password", type: "text", req: 1, attrs: 'minlength="6"', hint: "At least 6 characters. Share it with the user safely." }),
        submitText: "Reset password",
        save: (data) => api.adminResetPassword(u.email, data.password),
        onSaved: async () => toast("Password reset.", "success")
      });
    }; });
    $$("[data-del]", host).forEach((b) => { b.onclick = async () => {
      const u = find(b.dataset.del);
      const ok = await confirmDialog({ title: "Delete account", message: `Delete the account for ${u.name} (${u.email})? This cannot be undone.`, confirmText: "Delete account", danger: true });
      if (!ok) return;
      try { await api.adminDeleteUser(u.email); toast("Account deleted.", "success"); await refresh(); }
      catch (error) { toast(error.message, "error"); }
    }; });
  }

  return { doctorForm, deleteDoctor, patientForm, renderUsers };
})();
