const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];


function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => (
        { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
}


const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => toISO(new Date());
const parseISO = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const dayName = (iso) => DAY_NAMES[parseISO(iso).getDay()];

const minutesOf = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const toHHMM = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

function fmtTime(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return `${pad(h % 12 || 12)}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
}

function fmtDate(iso) {
    const d = parseISO(iso);
    const displayFormat = typeof api !== "undefined" && api.config ? api.config.dateFormat : "weekday";
    if (displayFormat === "day-month") return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    if (displayFormat === "month-day") return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function relativeDay(iso) {
    const t = todayISO();
    if (iso === t) return "Today";
    if (iso === addDays(t, 1)) return "Tomorrow";
    const d = parseISO(iso);
    return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}


function initials(name) {
    return String(name || "?").replace(/^Dr\.?\s*/i, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function ceImgFallback(img) {
    if (img.dataset.fallback === "hide") { img.style.display = "none"; return; }
    const box = document.createElement("div");
    box.className = `${img.className} avatar-fallback`;
    box.textContent = initials(img.alt);
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", img.alt);
    img.replaceWith(box);
}

function photoHTML(name, src, cls = "doc-photo") {
    return `<img class="${cls}" src="${esc(src)}" alt="${esc(name)}" onerror="ceImgFallback(this)" />`;
}


function toast(message, type = "info") {
    let box = $("#toasts");
    if (!box) {
        box = document.createElement("div");
        box.id = "toasts";
        box.setAttribute("aria-live", "polite");
        document.body.appendChild(box);
    }
    const t = document.createElement("div");
    t.className = `toast ${type}`;
    t.textContent = message;
    box.appendChild(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 250); }, type === "error" ? 4500 : 3000);
}


function openModal({ title, body, wide = false }) {
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML = `
    <div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="modal-x" aria-label="Close">&times;</button></div>
      <div class="modal-body"></div>
    </div>`;
    $(".modal-body", overlay).append(body);
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");

    const onKey = (e) => { if (e.key === "Escape") close(); };
    function close() {
        overlay.remove();
        document.removeEventListener("keydown", onKey);
        document.body.classList.remove("modal-open");
    }
    document.addEventListener("keydown", onKey);
    $(".modal-x", overlay).onclick = close;
    overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) close(); });
    return { close, el: overlay };
}

function confirmDialog({ title, message, confirmText = "Confirm", cancelText = "Go back", danger = false }) {
    return new Promise((resolve) => {
        const body = document.createElement("div");
        body.innerHTML = `
      <p class="modal-text">${esc(message)}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-no>${esc(cancelText)}</button>
        <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-yes>${esc(confirmText)}</button>
      </div>`;
        const m = openModal({ title, body });
        let done = false;
        const finish = (v) => { if (!done) { done = true; m.close(); resolve(v); } };
        $("[data-yes]", body).onclick = () => finish(true);
        $("[data-no]", body).onclick = () => finish(false);
        $(".modal-x", m.el).addEventListener("click", () => finish(false));
        m.el.addEventListener("mousedown", (e) => { if (e.target === m.el) finish(false); });
        $("[data-yes]", body).focus();
    });
}


async function withBusy(btn, fn) {
    if (!btn) return fn();
    const label = btn.textContent;
    btn.disabled = true;
    btn.classList.add("busy");
    btn.textContent = "Please wait…";
    try { return await fn(); }
    finally { btn.disabled = false; btn.classList.remove("busy"); btn.textContent = label; }
}


const statusBadge = (s) => `<span class="badge b-${esc(String(s).toLowerCase())}">${esc(s)}</span>`;
const emptyState = (name, title, text = "") => `
  <div class="empty"><div class="empty-ico">${icon(name, 24)}</div><strong>${esc(title)}</strong>${text ? `<p>${esc(text)}</p>` : ""}</div>`;
const loadingHTML = (text = "Loading…") => `<div class="loading"><span class="spinner"></span>${esc(text)}</div>`;


function downloadFile(filename, text, mime = "text/plain") {
    const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}


function makeICS(a, minutes = 30) {
    const stamp = (iso, hhmm) => `${iso.replace(/-/g, "")}T${hhmm.replace(":", "")}00`;
    const end = toHHMM(Math.min(minutesOf(a.time) + minutes, 23 * 60 + 59));
    return [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClinicEase//Appointments//EN", "BEGIN:VEVENT",
        `UID:${a.id}@clinicease`, `DTSTAMP:${stamp(todayISO(), "00:00")}`,
        `DTSTART:${stamp(a.date, a.time)}`, `DTEND:${stamp(a.date, end)}`,
        `SUMMARY:${a.service} with ${a.doctorName}`, `LOCATION:${a.clinic}`,
        `DESCRIPTION:Appointment ${a.id}. Reason: ${a.reason}`,
        "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:Clinic appointment in 1 hour", "END:VALARM",
        "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const makeCSV = (headers, rows) => [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");


function animateCount(el, to, ms = 900) {
    const decimals = String(to).includes(".") ? 1 : 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = to.toFixed(decimals); return; }
    const from = 0, t0 = performance.now();
    const step = (now) => {
        const p = Math.min((now - t0) / ms, 1);
        el.textContent = (from + (to - from) * (1 - Math.pow(1 - p, 3))).toFixed(decimals);
        if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}


function revealOnScroll(root = document) {
    const items = $$(".reveal:not(.in)", root);
    if (!("IntersectionObserver" in window)) { items.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    items.forEach((e) => io.observe(e));
}


function countUpOnScroll(root = document) {
    const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { animateCount(en.target, parseFloat(en.target.dataset.count)); io.unobserve(en.target); } });
    }, { threshold: 0.4 });
    $$("[data-count]", root).forEach((e) => io.observe(e));
}


function passwordStrength(pw) {
    let score = 0;
    if (pw.length >= 6) score++;
    if (pw.length >= 10) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
    return { score, label: ["Too short", "Weak", "Okay", "Good", "Strong"][pw.length ? score : 0] };
}

const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
