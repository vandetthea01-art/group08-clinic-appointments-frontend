/* ClinicEase - doctor ratings
 *  - Shows the average stars next to each doctor's name.
 *  - In "Booking history", every COMPLETED visit gets a [Rate] button (patients only).
 *    Click it -> a window opens for THAT doctor/visit -> choose stars -> Send.
 *    After rating, the button becomes "Rated".
 */
(async () => {
  const cfg = window.CE_CONFIG;
  if (!cfg || !cfg.enabled) return;

  // api.js saves the token with JSON.stringify, so it is stored WITH quotes ("eyJ...").
  // Parse it first, otherwise the server receives  Bearer "eyJ..."  and rejects it (401).
  let token = localStorage.getItem("ce3_token");
  try { token = JSON.parse(token); } catch (e) { /* already plain text */ }

  async function call(path, body) {
    const res = await fetch(cfg.baseUrl + "/api/ratings" + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Request failed (${res.status}).`);
    return data;
  }

  // Show the real problem in the browser console (F12) instead of failing silently.
  const warn = (label) => (err) => { console.warn(`[rating] ${label}:`, err.message); return null; };


  /* ---------- 1) Average stars next to each doctor's name ---------- */
  let summary = (await call("/summary").catch(warn("could not load /summary (is the ratings table created?)"))) || [];
  const showStars = () => summary.forEach((r) => {
    document.querySelectorAll("h2, h3, h4, strong").forEach((h) => {
      if (h.dataset.rated || h.textContent.trim() !== r.name) return;
      h.dataset.rated = "1";
      const tag = document.createElement("small");
      tag.className = "cer-avg";
      tag.textContent = ` ⭐️ ${r.average} (${r.count})`;
      h.appendChild(tag);
    });
  });
  async function refreshStars() {            // called after a new rating is saved
    summary = (await call("/summary").catch(warn("could not refresh /summary"))) || summary;
    document.querySelectorAll("[data-rated]").forEach((h) => {
      h.querySelectorAll(".cer-avg").forEach((x) => x.remove());
      delete h.dataset.rated;
    });
    showStars();
  }


  /* ---------- 2) Rate buttons (patients only) ---------- */
  let user = null;
  try { user = JSON.parse(localStorage.getItem("ce3_remote_user")); } catch (e) { /* not logged in */ }
  const isPatient = !!(token && user && user.role === "patient");

  // visits that are Completed and not rated yet. null = could not load (then every Completed visit shows [Rate]).
  let pendingIds = null;
  if (isPatient) {
    const list = await call("/pending").catch(warn("could not load /pending"));
    if (list) pendingIds = new Set(list.map((v) => v.id));
  }
  const canRate = (id) => (pendingIds ? pendingIds.has(id) : true);

  const TEXT = {
    en: {
      rate: "Rate", rated: "Rated",
      kicker: "Rate your visit", ask: "How was your experience?",
      labels: ["Poor", "Fair", "Good", "Very good", "Excellent"],
      placeholder: "Add a comment (optional)",
      send: "Send rating", later: "Cancel", close: "Close",
      thanks: "Thank you for your feedback!"
    },
    km: {
      rate: "វាយតម្លៃ", rated: "បានវាយតម្លៃ",
      kicker: "វាយតម្លៃការពិនិត្យរបស់អ្នក", ask: "តើបទពិសោធន៍របស់អ្នកយ៉ាងដូចម្តេច?",
      labels: ["ខ្សោយ", "មធ្យម", "ល្អ", "ល្អណាស់", "ល្អប្រសើរ"],
      placeholder: "សរសេរមតិយោបល់ (មិនបង្ខំ)",
      send: "ផ្ញើការវាយតម្លៃ", later: "បោះបង់", close: "បិទ",
      thanks: "សូមអរគុណសម្រាប់ការវាយតម្លៃ!"
    }
  };
  const t = () => TEXT[document.documentElement.dataset.lang === "km" ? "km" : "en"];
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';

  // Colours come from the app's own theme variables, so it follows light / night mode automatically.
  if (!document.getElementById("cerStyle")) {
    const css = document.createElement("style");
    css.id = "cerStyle";
    css.textContent = `
      .cer-rate-btn{display:inline-flex;align-items:center;gap:6px}
      .cer-rate-btn svg{width:14px;height:14px;fill:#ffd166;stroke:#ffd166;stroke-width:1.5;stroke-linejoin:round}
      .cer-rated{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:700;color:#15803d;white-space:nowrap}
      html[data-theme="night"] .cer-rated{color:#4ade80}

      .cer-overlay{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;
        background:rgba(8,16,34,.55);backdrop-filter:blur(3px);animation:cerFade .15s ease}
      @keyframes cerFade{from{opacity:0}to{opacity:1}}
      @keyframes cerIn{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
      .cer{width:min(400px,100%);max-height:94vh;overflow:auto;padding:20px 20px 18px;border-radius:20px;
        background:var(--bg,#fff);color:var(--text,#334155);border:1px solid var(--border,#e2e8f0);
        box-shadow:var(--shadow-lg,0 22px 50px rgba(15,31,75,.22));font-family:inherit;animation:cerIn .22s ease}
      .cer *{box-sizing:border-box}
      .cer-head{display:flex;align-items:center;gap:12px}
      .cer-av{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;
        background:var(--grad,linear-gradient(135deg,#2f6fe4,#1547a3));color:#fff;font-weight:800;font-size:16px}
      .cer-who{flex:1;min-width:0}
      .cer-kicker{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#64748b)}
      .cer-doc{margin-top:1px;font-size:17px;font-weight:800;line-height:1.3;color:var(--navy,#0f1f4b)}
      .cer-meta{margin:2px 0 0;font-size:12.5px;line-height:1.45;color:var(--muted,#64748b)}
      .cer-x{align-self:flex-start;border:0;background:transparent;color:var(--muted,#64748b);font-size:24px;line-height:1;cursor:pointer;padding:0 4px;border-radius:8px}
      .cer-x:hover{color:var(--text,#334155)}
      .cer-ask{margin:18px 0 0;text-align:center;font-size:14px;font-weight:700;color:var(--text,#334155)}
      .cer-stars{display:flex;justify-content:center;gap:4px;margin:8px 0 2px}
      .cer-star{border:0;background:transparent;padding:3px;cursor:pointer;line-height:0;border-radius:10px;transition:transform .12s}
      .cer-star:hover{transform:scale(1.14)}
      .cer-star svg{width:40px;height:40px;display:block;fill:none;stroke:var(--muted,#94a3b8);stroke-width:1.6;stroke-linejoin:round;transition:fill .12s,stroke .12s}
      .cer-star.on svg{fill:#f5a623;stroke:#f5a623}
      .cer-label{min-height:22px;margin-bottom:10px;text-align:center;font-size:14px;font-weight:800;color:#d98a0b}
      /* !important: the app's base CSS forces a light border/background on every textarea */
      .cer .cer-text{display:block;width:100%;min-height:72px;resize:vertical;padding:10px 12px;
        border:1px solid var(--border,#e2e8f0) !important;border-radius:12px !important;
        background:var(--bg-soft,#f8faff) !important;color:var(--text,#334155);
        font:inherit;font-size:13.5px;line-height:1.5}
      .cer .cer-text::placeholder{color:var(--muted,#64748b);opacity:.85}
      .cer .cer-text:focus{outline:none;border-color:var(--primary,#1d5fd6) !important;box-shadow:0 0 0 3px rgba(29,95,214,.15) !important}
      .cer-msg{min-height:18px;margin:6px 0 0;font-size:12.5px;color:#d92d20}
      .cer-msg.ok{color:#15a06a;font-weight:700}
      .cer-actions{display:flex;gap:10px;margin-top:8px}
      .cer-btn{flex:1;padding:10px 14px;border-radius:11px;border:1px solid transparent;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
      .cer-send{background:var(--grad,linear-gradient(135deg,#2f6fe4,#1547a3));color:#fff}
      .cer-send:disabled{opacity:.45;cursor:not-allowed}
      .cer-later{background:transparent;color:var(--text,#334155);border-color:var(--border,#cbd5e1)}
      .cer-later:hover{background:var(--bg-soft,#f1f5f9)}`;
    document.head.appendChild(css);
  }

  function openRate(visit, opener) {
    const overlay = document.createElement("div");
    overlay.className = "cer-overlay";
    overlay.innerHTML = `
      <div class="cer" role="dialog" aria-modal="true">
        <div class="cer-head">
          <div class="cer-av"></div>
          <div class="cer-who"><div class="cer-kicker"></div><div class="cer-doc"></div><p class="cer-meta"></p></div>
          <button type="button" class="cer-x">×</button>
        </div>
        <p class="cer-ask"></p>
        <div class="cer-stars" role="radiogroup"></div>
        <div class="cer-label"></div>
        <textarea class="cer-text" maxlength="300"></textarea>
        <p class="cer-msg" aria-live="polite"></p>
        <div class="cer-actions">
          <button type="button" class="cer-btn cer-later"></button>
          <button type="button" class="cer-btn cer-send" disabled></button>
        </div>
      </div>`;
    const q = (s) => overlay.querySelector(s);
    const starsBox = q(".cer-stars"), label = q(".cer-label"), text = q(".cer-text"), msg = q(".cer-msg"),
          sendBtn = q(".cer-send"), laterBtn = q(".cer-later"), closeBtn = q(".cer-x");

    let chosen = 0, hover = 0, busy = false;
    const starBtns = [1, 2, 3, 4, 5].map((n) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cer-star";
      b.setAttribute("role", "radio");
      b.innerHTML = STAR;
      b.onclick = () => { chosen = n; sendBtn.disabled = false; paint(); };
      b.onmouseenter = () => { hover = n; paint(); };
      b.onmouseleave = () => { hover = 0; paint(); };
      starsBox.appendChild(b);
      return b;
    });
    function paint() {
      const shown = hover || chosen;
      starBtns.forEach((b, i) => {
        b.classList.toggle("on", i < shown);
        b.setAttribute("aria-checked", String(i + 1 === chosen));
        b.setAttribute("aria-label", `${i + 1}/5 - ${t().labels[i]}`);
      });
      label.textContent = shown ? t().labels[shown - 1] : "";
    }
    function applyText() {
      q(".cer-kicker").textContent = t().kicker;
      q(".cer-ask").textContent = t().ask;
      text.placeholder = t().placeholder;
      sendBtn.textContent = t().send;
      laterBtn.textContent = t().later;
      closeBtn.setAttribute("aria-label", t().close);
      paint();
    }
    q(".cer-doc").textContent = visit.doctor;
    q(".cer-meta").textContent = visit.meta;
    q(".cer-av").textContent = visit.doctor.replace(/^Dr\.?\s*/i, "").split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();

    const onKey = (e) => { if (e.key === "Escape") close(); };
    function close() {
      overlay.remove();
      window.removeEventListener("clinicease:languagechange", applyText);
      document.removeEventListener("keydown", onKey);
      if (opener && document.contains(opener)) opener.focus();
    }
    window.addEventListener("clinicease:languagechange", applyText);
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("mousedown", (e) => { if (e.target === overlay && !busy) close(); });
    closeBtn.onclick = close;
    laterBtn.onclick = close;

    sendBtn.onclick = async () => {
      if (!chosen || busy) return;
      busy = true;
      sendBtn.disabled = true;
      msg.className = "cer-msg";
      msg.textContent = "";
      try {
        await call("", { appointmentId: visit.id, stars: chosen, comment: text.value });
        msg.className = "cer-msg ok";
        msg.textContent = t().thanks;
        if (pendingIds) pendingIds.delete(visit.id); else (window.__cerRated = window.__cerRated || new Set()).add(visit.id);
        markAllCells();                       // [Rate] -> [Rated]
        refreshStars();                       // new average next to the doctor's name
        setTimeout(close, 1100);
      } catch (e) {
        busy = false;
        sendBtn.disabled = false;
        msg.textContent = e.message;
        if (/already rated/i.test(e.message)) { if (pendingIds) pendingIds.delete(visit.id); markAllCells(); }
      }
    };

    applyText();
    document.body.appendChild(overlay);
    starBtns[0].focus();
  }

  // Put [Rate] / [Rated] in the "Actions" cell of every Completed row in Booking history.
  const isRateable = (id) => canRate(id) && !(window.__cerRated && window.__cerRated.has(id));
  const cellText = (tr, label) => ((tr.querySelector(`td[data-label="${label}"]`) || {}).innerText || "").trim();

  function decorateRows() {
    if (!isPatient) return;
    document.querySelectorAll("#myApptsBody tr").forEach((tr) => {
      const cell = tr.querySelector("td.actions-cell");
      if (!cell || !tr.querySelector(".badge.b-completed")) return;
      const id = cellText(tr, "ID");
      const state = isRateable(id) ? "rate" : "rated";
      const lang = document.documentElement.dataset.lang === "km" ? "km" : "en";
      if (cell.dataset.cer === `${state}-${lang}`) return;
      cell.dataset.cer = `${state}-${lang}`;

      if (state === "rated") {
        const chip = document.createElement("span");
        chip.className = "cer-rated";
        chip.textContent = `✓ ${t().rated}`;
        cell.replaceChildren(chip);
        return;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-primary btn-sm cer-rate-btn";
      btn.innerHTML = `${STAR}<span></span>`;
      btn.lastChild.textContent = t().rate;
      btn.onclick = () => {
        const nameEl = tr.querySelector('td[data-label="Doctor"] strong');
        const doctor = ((nameEl && nameEl.firstChild && nameEl.firstChild.textContent) || "").trim();
        const specialty = ((tr.querySelector('td[data-label="Doctor"] > span > small') || {}).textContent || "").trim();
        const meta = [specialty, cellText(tr, "Service"), cellText(tr, "When").replace(/\s*\n\s*/g, " · ")].filter(Boolean).join(" · ");
        openRate({ id, doctor, meta }, btn);
      };
      cell.replaceChildren(btn);
    });
  }
  function markAllCells() {
    document.querySelectorAll("td.actions-cell[data-cer]").forEach((c) => delete c.dataset.cer);
    decorateRows();
  }

  /* ---------- 3) "My ratings" card on the doctor dashboard ---------- */
  let mine = null;
  if (token && user && user.role === "doctor") {
    mine = await call("/mine").catch(warn("could not load /mine"));
  }
  function showMine() {
    const page = document.querySelector('.doctor-page[data-doctor-page="dashboard"]');
    if (!mine || !page || page.querySelector(".cer-mine")) return;
    const add = (parent, tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;   // textContent keeps patient comments from running as HTML
      parent.appendChild(el);
      return el;
    };
    const box = document.createElement("section");
    box.className = "cer-mine";
    box.style.cssText = "margin-top:18px;padding:18px 20px;border-radius:16px;border:1px solid var(--border,#e2e8f0);background:var(--bg,#fff);color:var(--text,#334155)";
    add(box, "h3", "My Ratings");
    const avg = mine.reduce((sum, r) => sum + r.stars, 0) / (mine.length || 1);
    add(box, "p", mine.length ? `⭐ ${avg.toFixed(1)} / 5 (${mine.length})` : "No ratings yet.");
    mine.forEach((r) => {
      const row = add(box, "div", "");
      row.style.cssText = "padding:10px 0;border-top:1px solid var(--border,#e2e8f0)";
      add(row, "div", "★".repeat(r.stars) + "☆".repeat(5 - r.stars)).style.color = "#f5a623";
      if (r.comment) add(row, "div", r.comment);
      add(row, "small", `${r.id} · ${r.date}`);
    });
    page.appendChild(box);
  }

  const sync = () => { showStars(); decorateRows(); showMine(); };
  sync();
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("clinicease:languagechange", () => setTimeout(markAllCells, 0));
})();
