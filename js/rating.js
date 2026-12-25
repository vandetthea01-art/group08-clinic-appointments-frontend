(async () => {
  const cfg = window.CE_CONFIG;
  if (!cfg || !cfg.enabled) return;
  const token = localStorage.getItem("ce3_token");

  async function call(path, body) {
    const res = await fetch(cfg.baseUrl + "/api/ratings" + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    return data;
  }


  const summary = await call("/summary").catch(() => []);
  const showStars = () => summary.forEach((r) => {
    document.querySelectorAll("h2, h3, h4, strong").forEach((h) => {
      if (h.dataset.rated || h.textContent.trim() !== r.name) return;
      h.dataset.rated = "1";
      const tag = document.createElement("small");
      tag.textContent = ` ⭐️ ${r.average} (${r.count})`;
      h.appendChild(tag);
    });
  });
  showStars();
  new MutationObserver(showStars).observe(document.body, { childList: true, subtree: true });


  let user = null;
  try { user = JSON.parse(localStorage.getItem("ce3_remote_user")); } catch (e) { /* not logged in */ }
  if (!token || !user || user.role !== "patient") return;
  const [visit] = await call("/pending").catch(() => []);
  if (!visit) return;

  const box = document.createElement("div");
  box.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:9999;width:280px;max-width:calc(100% - 32px);padding:16px;border-radius:14px;background:#fff;color:#123;box-shadow:0 8px 30px rgba(0,0,0,.35)";
  box.innerHTML = `<strong></strong>
    <div class="s" style="font-size:30px;cursor:pointer;color:#f5a623"></div>
    <textarea placeholder="Comment (optional) / មតិយោបល់" maxlength="300" style="width:100%;box-sizing:border-box;color:#123;background:#fff"></textarea>
    <p class="m" style="color:#c00;margin:6px 0"></p>
    <button type="button" class="ok">Send / ផ្ញើ</button> <button type="button" class="no">Later / ពេលក្រោយ</button>`;
  box.querySelector("strong").textContent = `Rate ${visit.doctor} / វាយតម្លៃវេជ្ជបណ្ឌិត`;
  let chosen = 0;
  const row = box.querySelector(".s");
  const stars = [1, 2, 3, 4, 5].map((n) => {
    const star = document.createElement("span");
    star.textContent = "☆";
    star.onclick = () => { chosen = n; stars.forEach((s, i) => { s.textContent = i < n ? "★" : "☆"; }); };
    row.appendChild(star);
    return star;
  });
  box.querySelector(".no").onclick = () => box.remove();
  box.querySelector(".ok").onclick = async () => {
    try {
      await call("", { appointmentId: visit.id, stars: chosen, comment: box.querySelector("textarea").value });
      location.reload();
    } catch (e) { box.querySelector(".m").textContent = e.message; }
  };
  document.body.appendChild(box);
})();
