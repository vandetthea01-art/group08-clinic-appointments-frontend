window.CE_CONFIG = {
  enabled: true,
  baseUrl: "http://localhost:3000"
};

document.addEventListener("DOMContentLoaded", () => {
  const script = document.createElement("script");
  script.src = "js/rating.js";
  document.body.appendChild(script);
});

