(function () {
    const style = document.createElement("style");
    style.textContent = `
    body.is-admin .admin-promo {
      align-items: center;
      gap: 12px;
      padding: 12px 13px;
    }
    body.is-admin .admin-promo-mark {
      flex: 0 0 40px;
    }
    body.is-admin .admin-promo-mark > .ic {
      position: relative !important;
      inset: auto !important;
      display: block;
      flex: none;
      width: 19px !important;
      height: 19px !important;
      opacity: 1 !important;
    }
    body.is-admin .admin-promo-copy {
      flex: 1 1 auto;
      min-width: 0;
      gap: 4px;
    }
    body.is-admin .admin-promo-status {
      align-items: center;
      gap: 7px;
    }
    body.is-admin .admin-promo-status > strong,
    body.is-admin .admin-promo-copy > span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    body.is-admin #view-dashboard .admin-kpi.purple .kpi-copy > small {
      overflow: hidden;
      font-size: 11.5px;
      line-height: 1.35;
      text-overflow: ellipsis;
      white-space: nowrap;
      overflow-wrap: normal;
    }
    body.is-admin #adminBellBtn { position: relative; }
    body.is-admin #adminBellCount { top: -3px; right: -3px; }
    body.is-admin #view-dashboard { padding-bottom: 10px; }
    html:has(body[data-page="login"]),
    body[data-page="login"] {
      overflow-x: clip;
    }
    body[data-page="login"] #topbar {
      position: sticky;
      top: 0;
      z-index: 30;
    }
    body[data-page="login"] .auth-wrap {
      width: min(1080px, calc(100% - 40px));
      height: auto;
      min-height: calc(100vh - 56px);
      min-height: calc(100dvh - 56px);
      max-height: none;
      box-sizing: border-box;
      margin-inline: auto;
      padding: 24px 0 max(28px, env(safe-area-inset-bottom));
    }
    body[data-page="login"] .auth-split {
      width: 100%;
      max-width: 1080px;
      max-height: none;
      margin-inline: auto;
    }
    @media (min-width: 768px) and (max-width: 1180px) {
      body[data-page="login"] .auth-wrap {
        width: min(960px, calc(100% - 48px));
        min-height: calc(100dvh - 56px);
        padding-top: 28px;
        padding-bottom: 36px;
      }
      body[data-page="login"] .auth-split {
        grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr);
        min-height: 0;
        gap: 0;
      }
      body[data-page="login"] .auth-side,
      body[data-page="login"] .auth-form {
        min-width: 0;
      }
      body[data-page="login"] .auth-form {
        width: auto;
        max-width: none;
        margin: 0;
      }
    }
    @media (min-width: 768px) and (max-width: 900px) {
      body[data-page="login"] .auth-wrap { width: min(680px, calc(100% - 40px)); }
      body[data-page="login"] .auth-split {
        grid-template-columns: minmax(0, 1fr);
        overflow: hidden;
      }
      body[data-page="login"] .auth-side {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        padding: 22px 26px;
      }
      body[data-page="login"] .auth-form {
        width: calc(100% - 24px);
        max-width: 560px;
        margin: 12px auto;
      }
    }
    
    body[data-page="login"] #topbar {
      position: sticky;
      top: 0;
      z-index: 20;
    }
    body[data-page="login"] .auth-wrap {
      box-sizing: border-box;
      min-height: calc(100vh - 56px);
      padding-top: clamp(18px, 3vh, 34px);
      padding-bottom: max(24px, env(safe-area-inset-bottom));
    }
    body[data-page="login"] .auth-side ul {
      display: flex;
      flex-wrap: wrap;
      gap: 9px;
      align-items: stretch;
    }
    body[data-page="login"] .auth-side ul li {
      min-width: 0;
      flex: 1 1 145px;
    }
    body[data-page="login"] .demo-box .row {
      gap: 8px;
    }
    body[data-page="login"] .auth-demo-pill {
      min-width: 0;
      white-space: nowrap;
    }
    body[data-page="login"] .auth-submit {
      margin-top: 12px;
    }
    @media (min-width: 561px) and (max-width: 1100px) {
      body[data-page="login"] .auth-wrap { width: min(720px, calc(100% - 36px)); }
      body[data-page="login"] .auth-split { max-width: 720px; }
      body[data-page="login"] .auth-form { max-width: 560px; width: calc(100% - 24px); margin-inline: auto; }
    }
    @media (max-width: 560px) {
      body[data-page="login"] #topbar { position: sticky; }
      body[data-page="login"] .auth-wrap {
        width: calc(100% - 20px);
        min-height: calc(100svh - 60px);
        padding-top: 16px;
      }
      body[data-page="login"] .auth-side ul { gap: 8px; }
      body[data-page="login"] .auth-side ul li { flex-basis: 125px; }
      body[data-page="login"] .demo-box .row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
      body[data-page="login"] .auth-form .auth-submit { width: 100%; margin-top: 13px; }
    }
   
    body.is-admin #view-users,
    body.is-admin #view-users #adminUsers,
    body.is-admin #view-users .patient-table-card { min-width: 0; max-width: 100%; }
    body.is-admin #view-users .mng-counts { max-width: 100%; gap: 8px; }
    body.is-admin #view-users .mng-count { max-width: 100%; }
    body.is-admin #view-users .patient-table-wrap { max-width: 100%; }
    body.is-admin #view-users .mng-actions { min-width: 0; flex-wrap: wrap; gap: 6px; }
    @media (max-width: 720px) {
      body.is-admin #view-users .patient-table-card .patient-table.mng-table {
        display: block;
        width: 100% !important;
        min-width: 0 !important;
      }
      body.is-admin #view-users .mng-table thead { display: none; }
      body.is-admin #view-users .mng-table tbody,
      body.is-admin #view-users .mng-table tr { display: block; width: 100%; }
      body.is-admin #view-users .mng-table tr {
        padding: 10px 12px;
        border-bottom: 1px solid var(--border, #dce5ef);
      }
      body.is-admin #view-users .mng-table td {
        display: inline-block;
        box-sizing: border-box;
        width: 50%;
        min-width: 0;
        padding: 6px 5px;
        vertical-align: top;
      }
      body.is-admin #view-users .mng-table td:first-child,
      body.is-admin #view-users .mng-table td:last-child { width: 100%; }
      body.is-admin #view-users .mng-actions { justify-content: flex-start; }
    }
    
    body.is-doctor .doctor-welcome-copy { min-width: 0; }
    body.is-doctor .doctor-welcome h1 { margin-top: 16px; }
    body.is-doctor .crumb { min-width: 0; margin-inline: 6px; }
    body.is-doctor .doctor-status-holder,
    body.is-doctor .doctor-status {
      box-sizing: border-box;
      min-width: 104px;
    }
    body.is-doctor .doctor-status { width: 100%; padding-right: 26px; }
    @media (max-width: 720px) {
      body.is-doctor .crumb { margin-left: 2px; }
      body.is-doctor .doctor-welcome { align-items: center; gap: 14px; }
      body.is-doctor .doctor-welcome h1 { margin-top: 18px; }
    }
    @media (max-width: 480px) {
      body.is-doctor .doctor-welcome { align-items: flex-start; }
      body.is-doctor .doctor-welcome h1 { margin-top: 18px; }
      body.is-doctor .doctor-status-holder { min-width: 110px; }
    }
    /* Final login sizing overrides keep the auth panel centered at tablet widths. */
    @media (min-width: 768px) and (max-width: 1180px) {
      body[data-page="login"] .auth-wrap { width: min(960px, calc(100% - 48px)); }
      body[data-page="login"] .auth-split { max-width: 960px; }
      body[data-page="login"] .auth-form { width: auto; max-width: none; margin: 0; }
    }
    @media (min-width: 768px) and (max-width: 900px) {
      body[data-page="login"] .auth-wrap { width: min(680px, calc(100% - 40px)); }
      body[data-page="login"] .auth-split { grid-template-columns: minmax(0, 1fr); }
      body[data-page="login"] .auth-side { flex-direction: column; align-items: flex-start; }
      body[data-page="login"] .auth-form {
        width: calc(100% - 24px);
        max-width: 560px;
        margin: 12px auto;
      }
    }
    body[data-page="login"] #topbar {
      border-bottom: 1px solid rgba(148, 163, 184, .2);
      background: rgba(255, 255, 255, .76);
      -webkit-backdrop-filter: blur(16px);
      backdrop-filter: blur(16px);
      box-shadow: 0 8px 24px rgba(15, 23, 42, .06);
    }
    body[data-page="login"] #topbar .nav-actions { gap: 8px; }
    html[data-theme="morning"] body[data-page="login"] #topbar .auth-nav-link,
    html[data-theme="morning"] body[data-page="login"] #topbar .theme-switch {
      border: 1px solid rgba(100, 116, 139, .2);
      background: rgba(255, 255, 255, .74);
      color: #334155;
      box-shadow: 0 2px 8px rgba(15, 23, 42, .04);
      transition: background-color .18s ease, border-color .18s ease, box-shadow .18s ease, color .18s ease;
    }
    html[data-theme="morning"] body[data-page="login"] #topbar .ce-language-switch {
      border-color: rgba(100, 116, 139, .2);
      background: rgba(255, 255, 255, .72);
      color: #475569;
      transition: background-color .18s ease, border-color .18s ease, box-shadow .18s ease;
    }
    html[data-theme="morning"] body[data-page="login"] #topbar .auth-nav-link:hover,
    html[data-theme="morning"] body[data-page="login"] #topbar .theme-switch:hover {
      border-color: rgba(13, 148, 136, .38);
      background: #ffffff;
      color: #0f766e;
      box-shadow: 0 4px 12px rgba(15, 118, 110, .1);
    }
    html[data-theme="morning"] body[data-page="login"] #topbar .ce-language-switch button:hover {
      background: rgba(20, 184, 166, .08);
      color: #0f766e;
    }
    html[data-theme="morning"] body[data-page="login"] #topbar .ce-language-switch button.active,
    html[data-theme="morning"] body[data-page="login"] #topbar .ce-language-switch button[aria-pressed="true"] {
      border-color: rgba(13, 148, 136, .24);
      background: rgba(20, 184, 166, .12);
      color: #115e59;
    }
    html[data-theme="night"] body[data-page="login"] #topbar {
      border-bottom-color: rgba(148, 163, 184, .16);
      background: rgba(9, 17, 32, .72);
      box-shadow: 0 8px 28px rgba(2, 6, 23, .2);
    }
    html[data-theme="night"] body[data-page="login"] #topbar .auth-nav-link,
    html[data-theme="night"] body[data-page="login"] #topbar .theme-switch {
      transition: background-color .18s ease, border-color .18s ease, box-shadow .18s ease, color .18s ease;
    }
    html[data-theme="night"] body[data-page="login"] #topbar .ce-language-switch {
      transition: background-color .18s ease, border-color .18s ease, box-shadow .18s ease;
    }
    html[data-theme="night"] body[data-page="login"] #topbar .ce-language-switch button {
      transition: background-color .18s ease, color .18s ease, border-color .18s ease;
    }
    html[data-theme="night"] body[data-page="login"] #topbar .ce-language-switch button:hover {
      background: rgba(45, 212, 191, .1) !important;
      color: #f8fafc !important;
    }
    body[data-page="login"] #topbar .auth-nav-link:focus-visible,
    body[data-page="login"] #topbar .theme-switch:focus-visible,
    body[data-page="login"] #topbar .ce-language-switch button:focus-visible {
      outline: 2px solid #14b8a6;
      outline-offset: 2px;
      box-shadow: 0 0 0 4px rgba(20, 184, 166, .14) !important;
    }
    html[data-theme="night"] body.is-admin #view-users .app-head h2 {
      color: #f1f5f9 !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-count {
      border: 1px solid #344a68;
      background: #14243b !important;
      color: #e2eaf5 !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-count b {
      color: #ffffff !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-role {
      border: 1px solid rgba(148, 163, 184, .24);
      background: rgba(30, 41, 59, .78) !important;
      color: #e2e8f0 !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-role.role-admin {
      border-color: rgba(248, 113, 113, .3);
      background: rgba(127, 29, 29, .38) !important;
      color: #fecaca !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-role.role-doctor {
      border-color: rgba(45, 212, 191, .28);
      background: rgba(15, 118, 110, .32) !important;
      color: #99f6e4 !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-role.role-patient {
      border-color: rgba(96, 165, 250, .3);
      background: rgba(30, 64, 115, .4) !important;
      color: #bfdbfe !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-actions [data-role],
    html[data-theme="night"] body.is-admin #view-users .mng-actions [data-pass] {
      border: 1px solid #3a506c !important;
      background: #172a43 !important;
      color: #e6edf7 !important;
      box-shadow: none !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-actions [data-role]:hover,
    html[data-theme="night"] body.is-admin #view-users .mng-actions [data-pass]:hover {
      border-color: #58799f !important;
      background: #203955 !important;
      color: #ffffff !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-actions [data-del] {
      border: 1px solid #85444a !important;
      background: #3a202b !important;
      color: #fecaca !important;
      box-shadow: none !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-actions [data-del]:hover {
      border-color: #b85a63 !important;
      background: #512832 !important;
      color: #fff1f2 !important;
    }
    html[data-theme="night"] body.is-admin #view-users .mng-actions button:disabled {
      opacity: .55;
    }
    body.is-admin #view-doctors .admin-doctor-actions {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      grid-auto-rows: minmax(40px, auto);
      gap: 8px !important;
      width: 100%;
      min-width: 0;
    }
    body.is-admin #view-doctors .admin-doctor-actions > .btn {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      min-height: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      overflow: hidden;
      white-space: nowrap;
    }
    body.is-admin #view-doctors .admin-doctor-actions > .btn > span {
      display: block;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    @media (max-width: 640px) {
      html:has(body[data-page="login"]),
      body[data-page="login"],
      body[data-page="login"] #topbar,
      body[data-page="login"] #topbar .topbar-inner,
      body[data-page="login"] main.auth-wrap {
        overflow-x: clip !important;
      }
      body[data-page="login"] #topbar,
      body[data-page="login"] #topbar.topbar {
        height: auto !important;
        min-height: 0 !important;
      }
      body[data-page="login"] #topbar .topbar-inner {
        width: calc(100% - 24px) !important;
        height: auto !important;
        min-height: 0 !important;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 7px 8px;
        padding: 9px 0 10px;
      }
      body[data-page="login"] #topbar .topbar-inner > .logo {
        display: flex;
        flex: 1 0 100%;
        justify-content: center;
        min-width: 0;
        margin: 0;
      }
      body[data-page="login"] #topbar .topbar-inner > .nav-actions {
        display: flex;
        flex: 0 1 auto;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        min-width: 0;
      }
      body[data-page="login"] #topbar .auth-nav-link,
      body[data-page="login"] #topbar .theme-switch {
        box-sizing: border-box;
        flex: 0 0 auto;
        min-width: 0;
        height: 36px;
        min-height: 36px;
        padding-inline: 10px;
        font-size: 13px;
      }
      body[data-page="login"] #topbar .theme-switch {
        width: 36px;
        padding: 0;
      }
      body[data-page="login"] #topbar .ce-language-switch {
        flex: 0 0 auto;
        max-width: 100%;
        height: 36px;
        min-height: 36px;
        padding: 2px 4px;
      }
      body[data-page="login"] #topbar .ce-language-switch button {
        min-width: 29px;
        height: 30px;
        padding-inline: 5px;
        font-size: 12px;
      }
      body[data-page="login"] .auth-wrap {
        width: calc(100% - 20px);
        min-height: 0;
        padding-top: 25px;
        padding-bottom: max(24px, env(safe-area-inset-bottom));
      }
      body[data-page="login"] .auth-brand { display: none; }
      body[data-page="login"] .auth-split { max-width: 520px; }
    }
  `;
    document.head.appendChild(style);

    const polish = (root) => {
        if (!root) return;
        const groups = [];
        if (root.matches && root.matches(".admin-doctor-actions")) groups.push(root);
        if (root.querySelectorAll) groups.push(...root.querySelectorAll(".admin-doctor-actions"));
        groups.forEach((group) => {
            group.querySelectorAll(":scope > .btn").forEach((button) => {
                Array.from(button.childNodes).forEach((node) => {
                    if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return;
                    const label = document.createElement("span");
                    label.textContent = node.textContent.trim();
                    node.replaceWith(label);
                });
            });
        });
    };

    polish(document);
    const view = document.querySelector("#view");
    if (view) new MutationObserver((records) => records.forEach((record) =>
        record.addedNodes.forEach((node) => { if (node.nodeType === Node.ELEMENT_NODE) polish(node); })
    )).observe(view, { childList: true, subtree: true });
})();
