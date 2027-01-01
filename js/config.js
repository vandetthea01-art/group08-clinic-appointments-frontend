window.CE_CONFIG = {
  enabled: true,
​  baseUrl: "https://api.clinicease.store"
};

document.addEventListener("DOMContentLoaded", () => {
  const script = document.createElement("script");
  script.src = "js/rating.js";
  document.body.appendChild(script);
});

