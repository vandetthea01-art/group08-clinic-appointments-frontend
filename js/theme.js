(function () {
    const KEY = "clinicease_theme";
    const valid = ["morning", "night", "auto"];
    const stored = localStorage.getItem(KEY);
    let preference = valid.includes(stored) ? stored : "morning";
    const resolve = () => preference === "auto"
        ? (new Date().getHours() >= 18 || new Date().getHours() < 6 ? "night" : "morning")
        : preference;
    function apply() {
        document.documentElement.dataset.theme = resolve();
        document.documentElement.style.colorScheme = resolve() === "night" ? "dark" : "light";
        document.dispatchEvent(new CustomEvent("clinicease:theme", { detail: { preference, theme: resolve() } }));
    }
    window.CETheme = {
        get preference() { return preference; },
        get theme() { return resolve(); },
        set(value) {
            if (!valid.includes(value)) return;
            preference = value;
            localStorage.setItem(KEY, value);
            apply();
            this.syncControls();
        },
        toggle() { this.set(resolve() === "morning" ? "night" : "morning"); },
        syncControls() {
            document.querySelectorAll("[data-theme-choice]").forEach((el) => { el.value = preference; });
            document.querySelectorAll("[data-theme-toggle]").forEach((el) => {
                const night = resolve() === "night";
                el.setAttribute("aria-pressed", String(night));
                el.setAttribute("aria-label", "Toggle morning or night theme");
                el.title = "Morning / Night";
                const icon = el.querySelector("[data-theme-icon]");
                if (icon && typeof window.icon === "function") icon.innerHTML = window.icon(night ? "moon" : "sun", 18);
            });
        }
    };
    apply();
    document.addEventListener("DOMContentLoaded", () => window.CETheme.syncControls());
    document.addEventListener("click", (event) => {
        if (event.target.closest("[data-theme-toggle]")) window.CETheme.toggle();
    });
    document.addEventListener("change", (event) => {
        if (event.target.matches("[data-theme-choice]")) window.CETheme.set(event.target.value);
    });
    window.setInterval(() => { if (preference === "auto") apply(); }, 60000);
})();
