

function mountSlotPicker(root, opts) {
    const state = { doctorId: opts.doctorId, date: opts.date || null, time: opts.time || null, avail: [], token: 0 };

    root.innerHTML = `
    <div class="sp-label">Date <small>(next ${api.config.bookingWindowDays} days)</small></div>
    <div class="date-strip" role="listbox" aria-label="Choose a date"></div>
    <div class="sp-label">Time
      <span class="legend"><i class="lg open"></i>Open <i class="lg booked"></i>Booked <i class="lg sel"></i>Selected</span>
    </div>
    <div class="slot-area" aria-live="polite"></div>`;
    const strip = $(".date-strip", root);
    const area = $(".slot-area", root);

    const emit = () => opts.onChange && opts.onChange({ doctorId: state.doctorId, date: state.date, time: state.time });

    function renderStrip() {
        strip.innerHTML = state.avail.map((d) => {
            const dt = parseISO(d.date);
            const usable = d.working && d.open > 0;
            const note = !d.working ? "Closed" : d.open === 0 ? "Full" : `${d.open} open`;
            return `<button type="button" role="option" class="day ${d.date === state.date ? "sel" : ""} ${usable ? "" : "off"}" data-d="${d.date}" ${usable ? "" : "disabled"} aria-selected="${d.date === state.date}">
        <small>${DAY_NAMES[dt.getDay()]}</small><strong>${dt.getDate()}</strong><em>${MONTH_NAMES[dt.getMonth()]}</em><span>${note}</span></button>`;
        }).join("");
        $$(".day:not(.off)", strip).forEach((b) => {
            b.onclick = () => { state.date = b.dataset.d; state.time = null; renderStrip(); loadSlots(); emit(); };
        });
        const sel = $(".day.sel", strip);
        if (sel) strip.scrollTo({ left: sel.offsetLeft - strip.clientWidth / 2 + sel.clientWidth / 2 });
    }

    async function loadSlots() {
        const my = ++state.token;
        if (!state.date) { area.innerHTML = emptyState("calendar", "No dates available", "This doctor has no open slots in the next days."); return; }
        area.innerHTML = loadingHTML("Loading times…");
        const res = await api.getSlots(state.doctorId, state.date, opts.excludeId);
        if (my !== state.token) return; // user clicked something else meanwhile
        if (!res.working || !res.slots.length) { area.innerHTML = emptyState("ban", "Doctor is off this day", "Please choose another date."); return; }
        if (state.time && !res.slots.some((s) => s.time === state.time && s.status === "open")) { state.time = null; emit(); }
        area.innerHTML = `<div class="slot-grid">${res.slots.map((s) => {
            const busy = s.status !== "open";
            const label = s.status === "booked" ? "Booked" : s.status === "past" ? "Passed" : "";
            return `<button type="button" class="slot-btn ${busy ? "busy " + s.status : ""} ${s.time === state.time ? "sel" : ""}" ${busy ? "disabled" : ""} data-t="${s.time}">${fmtTime(s.time)}${label ? `<small>${label}</small>` : ""}</button>`;
        }).join("")}</div>`;
        $$(".slot-btn:not(.busy)", area).forEach((b) => {
            b.onclick = () => {
                state.time = b.dataset.t;
                $$(".slot-btn", area).forEach((x) => x.classList.toggle("sel", x === b));
                emit();
            };
        });
    }

    async function loadDoctor() {
        const my = ++state.token;
        strip.innerHTML = loadingHTML("Loading dates…");
        area.innerHTML = "";
        state.avail = await api.getAvailability(state.doctorId, opts.excludeId);
        if (my !== state.token) return;
        const usable = (iso) => state.avail.some((d) => d.date === iso && d.working && d.open > 0);
        if (!state.date || !usable(state.date)) {
            const first = state.avail.find((d) => d.working && d.open > 0);
            state.date = first ? first.date : null;
            state.time = null;
        }
        renderStrip();
        await loadSlots();
        emit();
    }

    loadDoctor();

    return {
        setDoctor(id) { state.doctorId = id; state.time = null; return loadDoctor(); },
        refresh() { return loadDoctor(); },
        value() { return { doctorId: state.doctorId, date: state.date, time: state.time }; }
    };
}
