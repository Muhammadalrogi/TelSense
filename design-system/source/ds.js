/* TelSense Design System V0.1 — specimen renderer.
   Reads every displayed value from the live CSS variables (generated from tokens.json),
   so the PDF cannot drift from tokens.css. */
(function () {
  const RTL = document.documentElement.dir === "rtl";

  /* ---------- Icons (Lucide paths, ISC license) ---------- */
  const I = {
    "layers": '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    "square": '<rect width="18" height="18" x="3" y="3" rx="2"/>',
    "bar-chart": '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    "languages": '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
    "check": '<path d="M20 6 9 17l-5-5"/>',
    "x": '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    "alert-triangle": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    "search": '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    "chevron-right": '<path d="m9 18 6-6-6-6"/>',
    "chevron-left": '<path d="m15 18-6-6 6-6"/>',
    "chevron-down": '<path d="m6 9 6 6 6-6"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    "arrow-down": '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    "filter": '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
    "more-horizontal": '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    "bell": '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    "plus": '<path d="M5 12h14"/><path d="M12 5v14"/>',
    "minus": '<path d="M5 12h14"/>',
    "circle-alert": '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    "message-square": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    "message-square-warning": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M12 7v2"/><path d="M12 13h.01"/>',
    "lightbulb": '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    "paperclip": '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    "flag": '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
    "map-pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    "tag": '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>',
    "globe": '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    "circle-dot": '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
    "list": '<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>',
    "columns": '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/>',
    "trending-up": '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    "trending-down": '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    "layout-dashboard": '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    "ticket": '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    "database": '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    "workflow": '<rect width="8" height="8" x="3" y="3" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect width="8" height="8" x="13" y="13" rx="2"/>',
    "clipboard-check": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    "clipboard-list": '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    "list-checks": '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    "map": '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
    "settings": '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    "moon": '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    "eye": '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    "user-check": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    "rotate-ccw": '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    "ban": '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    "info": '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    "circle-check": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    "circle-x": '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    "sparkles": '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    "loader-circle": '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    "clock": '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    "skip-forward": '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    "star": '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    "phone": '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    "file-up": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 12v6"/><path d="m15 15-3-3-3 3"/>',
    "hourglass": '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
    "pencil": '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    "cpu": '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    "building": '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    "calendar": '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    "file-json": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1"/><path d="M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1"/>',
    "code": '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    "book-open": '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n] || ""}</svg>`;
  const SYMBOL = '<svg viewBox="0 0 301 275" aria-hidden="true" style="width:100%;height:100%;display:block"><path fill="currentColor" d="M128 0H301V145H246V55H128Z M110 100H191V177H110Z M0 133H55V220H176V275H0Z"/></svg>';

  const css = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
  const root = document.documentElement;
  const darkProbe = document.createElement("div");
  darkProbe.setAttribute("data-theme", "dark");
  darkProbe.style.display = "none";
  document.body.appendChild(darkProbe);
  const v = (name, dark) => css(dark ? darkProbe : root, name).toUpperCase();
  const $ = (id) => document.getElementById(id);
  const swatch = (color, size = 22) => `<i style="width:${size}px;height:${size}px;border-radius:4px;border:1px solid var(--ts-border-default);background:${color};display:inline-block;flex:none"></i>`;

  /* ---------- P3: purple scale, neutrals, semantic ---------- */
  const purple = [["50", "added"], ["100", "added"], ["200", "brand"], ["300", "added"], ["400", "added"], ["500", "added"], ["700", "brand"], ["800", "added"], ["850", "added"], ["900", "added"], ["950", "graphic"]];
  if ($("purple-scale")) $("purple-scale").innerHTML = purple.map(([s, o]) => {
    const hex = v(`--ts-color-purple-${s}`);
    return `<div class="col" style="gap:2px"><div style="height:30px;border-radius:6px;background:${hex};border:1px solid var(--ts-border-subtle)"></div><span class="tiny" style="color:var(--ts-text-primary);font-weight:500">${s}${o === "brand" ? " ●" : ""}</span><span class="tiny mono" style="font-size:10px">${hex}</span><span class="tiny" style="font-size:10px">${o === "brand" ? "معتمد" : o === "graphic" ? "من الجرافيك" : "مضاف"}</span></div>`;
  }).join("");
  if ($("neutral-table")) {
    const rows = [["background", "Background", 1], ["surface", "Surface", 1], ["sunken", "Sunken", 0], ["hover", "Hover", 0], ["pressed", "Pressed", 0], ["divider", "Divider", 0], ["border", "Border", 1], ["border-strong", "Border strong", 0], ["disabled-text", "Disabled text", 0], ["muted-text", "Muted text", 1], ["text", "Text", 1]];
    const cell = (hex) => `<span class="row" style="gap:6px;flex-wrap:nowrap">${swatch(hex, 16)}<span class="mono" style="font-size:10.5px">${hex}</span></span>`;
    $("neutral-table").innerHTML = `<tr><th>الدور · Role</th><th>فاتح · Light</th><th>داكن · Dark</th></tr>` + rows.map(([k, l, b]) => `<tr><td>${l}${b ? " ●" : ""}</td><td>${cell(v(`--ts-color-neutral-light-${k}`))}</td><td>${cell(v(`--ts-color-neutral-dark-${k}`))}</td></tr>`).join("") + `<tr><td>Raised (dark)</td><td class="tiny">= Surface</td><td>${cell(v("--ts-color-neutral-dark-raised"))}</td></tr>`;
  }
  if ($("semantic-table")) {
    const rows = [["success", "نجاح · Success"], ["warning", "تحذير · Warning"], ["error", "خطأ · Error"], ["info", "معلومة · Info"]];
    $("semantic-table").innerHTML = `<tr><th>الدور</th><th>فاتح ●</th><th>خلفية</th><th>داكن ●</th><th>خلفية</th></tr>` + rows.map(([k, l]) =>
      `<tr><td style="white-space:nowrap">${l}</td><td>${swatch(v(`--ts-color-${k}-light`), 16)}<span class="mono" style="font-size:10px"> ${v(`--ts-color-${k}-light`)}</span></td><td>${swatch(v(`--ts-color-${k}-light-subtle`), 16)}</td><td>${swatch(v(`--ts-color-${k}-dark`), 16)}<span class="mono" style="font-size:10px"> ${v(`--ts-color-${k}-dark`)}</span></td><td>${swatch(v(`--ts-color-${k}-dark-subtle`), 16)}</td></tr>`).join("");
  }

  /* ---------- P4: theme tables ---------- */
  if ($("theme-tables")) {
    const groups = [
      ["الخلفيات · Backgrounds", ["bg-canvas", "bg-surface", "bg-raised", "bg-sunken", "bg-hover", "bg-pressed", "bg-selected", "bg-inverse", "bg-highlight"]],
      ["النصوص والحدود · Text & Border", ["text-primary", "text-secondary", "text-disabled", "text-brand", "text-on-brand", "border-subtle", "border-default", "border-strong", "border-focus"]],
      ["الإجراءات والحالات · Action & Status", ["action-primary", "action-primary-hover", "action-primary-active", "action-danger", "status-success-fg", "status-warning-fg", "status-error-fg", "status-info-fg", "status-brand-fg"]],
    ];
    $("theme-tables").innerHTML = groups.map(([title, toks]) => `<div class="panel" style="padding:10px 12px"><h3 style="font-size:13px;margin-bottom:4px">${title}</h3><table class="kv"><tr><th>Token <span class="mono" style="font-size:10px">--ts-…</span></th><th>Light</th><th>Dark</th></tr>${toks.map((t) => `<tr><td class="mono" style="font-size:10.5px">${t}</td><td><span class="row" style="gap:5px;flex-wrap:nowrap">${swatch(v(`--ts-${t}`), 14)}<span class="mono" style="font-size:10px">${v(`--ts-${t}`)}</span></span></td><td><span class="row" style="gap:5px;flex-wrap:nowrap">${swatch(v(`--ts-${t}`, true), 14)}<span class="mono" style="font-size:10px">${v(`--ts-${t}`, true)}</span></span></td></tr>`).join("")}</table></div>`).join("");
  }
  const chartRow = (dark) => [1, 2, 3, 4, 5, 6].map((i) => { const hex = v(`--ts-chart-series-${i}`, dark); return `<div class="col" style="gap:3px;align-items:center;flex:1"><div style="width:100%;height:26px;border-radius:4px;background:${hex}"></div><span class="tiny mono" style="font-size:10px">${i} · ${hex}</span></div>`; }).join("");
  if ($("chart-light")) $("chart-light").innerHTML = chartRow(false);
  if ($("chart-dark")) $("chart-dark").innerHTML = chartRow(true);

  /* ---------- P5: contrast ---------- */
  const C = window.TS_CONTRAST || [];
  const pick = ["text.primary|bg.surface", "text.secondary|bg.surface", "text.brand|bg.surface", "text.brand|bg.selected", "text.on-brand|action.primary", "action.on-danger|action.danger", "text.on-highlight|bg.highlight", "status.success-fg|status.success-bg", "status.warning-fg|status.warning-bg", "status.error-fg|status.error-bg", "status.info-fg|status.info-bg", "status.brand-fg|status.brand-bg", "border.strong|bg.surface", "border.focus|bg.surface", "chart.series-3|bg.surface", "text.disabled|bg.surface"];
  const ctable = (mode) => `<tr><th>${mode === "light" ? "فاتح · Light" : "داكن · Dark"}</th><th>عينة</th><th>النسبة</th><th>المطلوب</th><th></th></tr>` + pick.map((p) => {
    const [fg, bg] = p.split("|"); const c = C.find((x) => x.mode === mode && x.fg === fg && x.bg === bg); if (!c) return "";
    const sample = c.kind === "text" || c.kind.startsWith("exempt") ? `<span style="background:${c.bgHex};color:${c.fgHex};padding:0 6px;border-radius:3px;font-weight:500;font-size:11px;border:1px solid var(--ts-border-subtle)">نص Aa</span>` : `<span style="display:inline-block;width:44px;height:16px;background:${c.bgHex};border:2px solid ${c.fgHex};border-radius:3px"></span>`;
    return `<tr><td class="mono" style="font-size:10px">${fg} / ${bg}</td><td>${sample}</td><td class="mono" style="font-weight:600">${c.ratio.toFixed(2)}:1</td><td class="tiny">${c.min ? c.min + ":1" : "مستثنى"}</td><td class="pass">${c.min ? "✓" : "—"}</td></tr>`;
  }).join("");
  if ($("contrast-light")) $("contrast-light").innerHTML = ctable("light");
  if ($("contrast-dark")) $("contrast-dark").innerHTML = ctable("dark");
  if ($("contrast-summary")) { const req = C.filter((c) => c.min > 0); $("contrast-summary").textContent = `النتيجة: ${req.filter((c) => c.pass).length} من ${req.length} زوج ناجح.`; }

  /* ---------- P7: spacing + radius ---------- */
  if ($("space-table")) {
    const steps = ["0-5", "1", "2", "3", "4", "5", "6", "8", "10", "12", "16", "20"];
    $("space-table").innerHTML = `<tr><th>Token</th><th>القيمة</th><th></th></tr>` + steps.map((s) => { const val = css(root, `--ts-space-${s}`); return `<tr><td class="mono">--ts-space-${s}</td><td class="mono">${val}</td><td style="width:62%"><div class="bar-sp" style="width:${val}"></div></td></tr>`; }).join("");
  }
  if ($("radius-row")) {
    const rs = [["xs", "AI chip"], ["sm", "Tag"], ["md", "Button / Input"], ["lg", "Card / Table"], ["xl", "Modal"], ["full", "Pill / Switch"], ["none", "Graphic"]];
    $("radius-row").innerHTML = rs.slice(0, 8).map(([k, u]) => `<div class="col" style="gap:4px;align-items:center"><div style="width:54px;height:40px;border:2px solid var(--ts-border-brand);border-radius:var(--ts-radius-${k});background:var(--ts-bg-brand-subtle)"></div><span class="tiny mono">${k} · ${css(root, `--ts-radius-${k}`)}</span><span class="tiny">${u}</span></div>`).join("");
  }

  /* ---------- P9: icon grid + easing ---------- */
  if ($("icon-grid")) {
    const list = [["layout-dashboard", "لوحة التحكم"], ["ticket", "التذاكر"], ["database", "المصادر"], ["workflow", "مسارات AI"], ["clipboard-check", "الخطط"], ["list-checks", "المهام"], ["map", "الجغرافي"], ["bar-chart", "التقارير"], ["settings", "الإعدادات"], ["sparkles", "AI"], ["cpu", "النموذج"], ["building", "القسم"], ["user-check", "إسناد"], ["bell", "تنبيه"], ["globe", "البوابة"], ["phone", "المكالمات"]];
    $("icon-grid").innerHTML = list.map(([n, l]) => `<div class="col" style="align-items:center;gap:4px;padding:8px 2px;border:1px solid var(--ts-border-subtle);border-radius:6px"><span class="i" data-i="${n}"></span><span class="tiny" style="font-size:10px">${l}</span></div>`).join("");
  }
  if ($("ease-curves")) {
    const eases = [["standard", "الافتراضي"], ["enter", "الدخول"], ["exit", "الخروج"]];
    $("ease-curves").innerHTML = eases.map(([k, l]) => {
      const nums = css(root, `--ts-easing-${k}`).match(/[\d.]+/g).map(Number);
      const [x1, y1, x2, y2] = nums; const W = 100, H = 60;
      return `<div class="col" style="gap:2px;align-items:center"><svg viewBox="-4 -4 ${W + 8} ${H + 8}" style="height:64px"><rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="var(--ts-border-subtle)"/><path d="M0 ${H} C ${x1 * W} ${H - y1 * H}, ${x2 * W} ${H - y2 * H}, ${W} 0" fill="none" stroke="var(--ts-action-primary)" stroke-width="2"/></svg><span class="tiny">${l} · <span class="mono">${k}</span></span></div>`;
    }).join("");
  }

  /* ---------- P11: button matrix ---------- */
  if ($("btn-matrix")) {
    const variants = [["btn-primary", "أساسي · Primary"], ["btn-secondary", "ثانوي · Secondary"], ["btn-ghost", "شفاف · Ghost"], ["btn-danger", "خطير · Danger"]];
    const states = [["", "افتراضي · Default"], ["is-hover", "تمرير · Hover"], ["is-active", "ضغط · Active"], ["is-focus", "تركيز · Focus"], ["is-disabled", "معطّل · Disabled"], ["loading", "تحميل · Loading"]];
    const labels = { "btn-primary": "اعتماد الخطة", "btn-secondary": "تعديل", "btn-ghost": "عرض الكل", "btn-danger": "رفض" };
    $("btn-matrix").innerHTML = `<tr><th></th>${states.map(([, l]) => `<th style="text-align:center">${l}</th>`).join("")}</tr>` + variants.map(([cls, l]) => `<tr><td style="font-weight:500;white-space:nowrap">${l}</td>${states.map(([s]) => `<td style="text-align:center;padding:9px 4px">${s === "loading" ? `<button class="btn btn-sm ${cls}" aria-busy="true"><span class="i i-sm spin" data-i="loader-circle"></span>جارٍ…</button>` : `<button class="btn btn-sm ${cls} ${s}">${cls === "btn-primary" ? '<span class="i i-sm" data-i="check"></span>' : ""}${labels[cls]}</button>`}</td>`).join("")}</tr>`).join("");
  }

  /* ---------- P20: funnel ---------- */
  if ($("funnel")) {
    const rows = [["S1 · كل الملاحظات", 100, "$"], ["S2 · الصالحة فقط", 70, "$$"], ["S3 · تحتاج خطة جديدة", 15, "$$$"]];
    $("funnel").innerHTML = rows.map(([l, n, c]) => `<div><div class="row" style="justify-content:space-between;margin-bottom:3px"><span>${l}</span><b class="mono">${n} · ${c}</b></div><div style="height:12px;background:var(--ts-bg-sunken);border-radius:2px;overflow:hidden"><div style="height:100%;width:${n}%;background:var(--ts-chart-series-1);border-radius:2px"></div></div></div>`).join("");
  }

  /* ---------- Charts (SVG, colors via CSS vars) ---------- */
  const svgNS = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" role="img">${inner}</svg>`;
  function lineChart() {
    const el = $("line-chart"); if (!el) return;
    const W = 380, H = 170, L = 30, R = 10, T = 10, B = 22;
    const s = { 3: [52, 58, 55, 63, 70, 66, 74, 81, 78, 86, 92, 88], 2: [20, 22, 25, 23, 27, 30, 28, 33, 31, 35, 34, 38], 1: [14, 12, 15, 13, 16, 15, 17, 16, 18, 17, 19, 18] };
    const max = 100, n = 12, y = (val) => T + (1 - val / max) * (H - T - B);
    let g = "";
    [0, 25, 50, 75, 100].forEach((t) => { g += `<line x1="${RTL ? R : L}" x2="${RTL ? W - L : W - R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--ts-chart-grid)"/><text x="${RTL ? W - L + 6 : L - 6}" y="${y(t) + 3}" text-anchor="${RTL ? "start" : "end"}">${t}</text>`; });
    const xs = (i) => RTL ? (W - L) - (i * (W - L - R)) / (n - 1) : L + (i * (W - L - R)) / (n - 1);
    [0, 3, 6, 9, 11].forEach((i) => { g += `<text x="${xs(i)}" y="${H - 6}" text-anchor="middle">W${i + 1}</text>`; });
    Object.entries(s).forEach(([k, arr]) => {
      g += `<polyline fill="none" stroke="var(--ts-chart-series-${k})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${arr.map((val, i) => `${xs(i)},${y(val)}`).join(" ")}"/>`;
      g += `<circle cx="${xs(11)}" cy="${y(arr[11])}" r="4" fill="var(--ts-chart-series-${k})" stroke="var(--ts-bg-surface)" stroke-width="2"/>`;
    });
    g += `<text x="${xs(11) + (RTL ? 8 : -8)}" y="${y(88) - 8}" text-anchor="${RTL ? "start" : "end"}" style="fill:var(--ts-text-primary);font-weight:600">88</text>`;
    el.innerHTML = svgNS(W, H, g);
  }
  function deptChart() {
    const el = $("dept-chart"); if (!el) return;
    const d = [["الشبكات", 46], ["خدمة العملاء", 38], ["الفوترة", 27], ["تطبيقات الجوال", 19], ["المبيعات", 9]];
    const W = 300, H = 170, lab = 86, rowH = 30, max = 50;
    let g = "";
    d.forEach(([l, val], i) => {
      const y = 8 + i * rowH, w = ((W - lab - 30) * val) / max;
      const x0 = RTL ? W - lab : lab;
      g += `<text x="${RTL ? W : 0}" y="${y + 13}" text-anchor="${RTL ? "end" : "start"}" style="font-size:11px;fill:var(--ts-text-secondary)">${l}</text>`;
      g += `<rect x="${RTL ? x0 - w : x0}" y="${y + 2}" width="${w}" height="16" rx="2" fill="var(--ts-chart-series-1)"/>`;
      g += `<text x="${RTL ? x0 - w - 5 : x0 + w + 5}" y="${y + 14}" text-anchor="${RTL ? "end" : "start"}" style="fill:var(--ts-text-primary);font-weight:500;font-size:11px">${val}</text>`;
    });
    el.innerHTML = svgNS(W, H, g);
  }
  function stackChart() {
    const el = $("stack-chart"); if (!el) return;
    const d = [["الرياض", [64, 24, 12]], ["مكة المكرمة", [58, 27, 15]], ["الشرقية", [70, 18, 12]], ["عسير", [49, 33, 18]]];
    const W = 300, H = 140, lab = 74, rowH = 32, cols = [3, 2, 1];
    let g = "";
    d.forEach(([l, parts], i) => {
      const y = 6 + i * rowH; const span = W - lab; let acc = 0;
      g += `<text x="${RTL ? W : 0}" y="${y + 14}" text-anchor="${RTL ? "end" : "start"}" style="font-size:11px;fill:var(--ts-text-secondary)">${l}</text>`;
      parts.forEach((p, j) => {
        const w = (span * p) / 100 - 2; const xStart = RTL ? (W - lab) - acc - w : lab + acc;
        g += `<rect x="${xStart}" y="${y + 2}" width="${w}" height="18" rx="2" fill="var(--ts-chart-series-${cols[j]})"/>`;
        if (j === 0) g += `<text x="${xStart + (RTL ? w - 6 : 6)}" y="${y + 15}" text-anchor="${RTL ? "end" : "start"}" style="fill:var(--ts-color-white);font-weight:600;font-size:10.5px">${p}%</text>`;
        acc += w + 2;
      });
    });
    el.innerHTML = svgNS(W, H, g);
  }
  function baselineChart() {
    const el = $("baseline-chart"); if (!el) return;
    const d = [["الفعلية", 184.2, "var(--ts-chart-series-1)"], ["Baseline", 497.6, "var(--ts-chart-label)"]];
    const W = 420, H = 104, lab = 96, max = 500;
    let g = "";
    [0, 250, 500].forEach((t) => { const x = RTL ? (W - lab) - ((W - lab - 40) * t) / max : lab + ((W - lab - 40) * t) / max; g += `<line x1="${x}" x2="${x}" y1="0" y2="${H - 18}" stroke="var(--ts-chart-grid)"/><text x="${x}" y="${H - 4}" text-anchor="middle">$${t}</text>`; });
    d.forEach(([l, val, c], i) => {
      const y = 10 + i * 38, w = ((W - lab - 40) * val) / max, x0 = RTL ? W - lab : lab;
      g += `<text x="${RTL ? W : 0}" y="${y + 15}" text-anchor="${RTL ? "end" : "start"}" style="font-size:11px;fill:var(--ts-text-secondary)">${l}</text>`;
      g += `<rect x="${RTL ? x0 - w : x0}" y="${y + 2}" width="${w}" height="20" rx="2" fill="${c}" ${i === 1 ? 'fill-opacity=".35" stroke="var(--ts-chart-label)" stroke-dasharray="4 3"' : ""}/>`;
      g += `<text x="${RTL ? x0 - w - 6 : x0 + w + 6}" y="${y + 16}" text-anchor="${RTL ? "end" : "start"}" style="fill:var(--ts-text-primary);font-weight:600;font-size:11px">$${val.toFixed(2)}</text>`;
    });
    el.innerHTML = svgNS(W, H, g);
  }
  function stageCostChart() {
    const el = $("stage-cost-chart"); if (!el) return;
    const d = [["S1", 6.2], ["S2", 38.5], ["S3", 139.5]];
    const W = 420, H = 120, B = 20, max = 150, bw = 64;
    let g = "";
    [0, 50, 100, 150].forEach((t) => { const y = (H - B) - ((H - B - 8) * t) / max; g += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="var(--ts-chart-grid)"/><text x="${RTL ? W : 0}" y="${y - 3}" text-anchor="${RTL ? "end" : "start"}">$${t}</text>`; });
    d.forEach(([l, val], i) => {
      const cx = RTL ? W - (90 + i * 120) : 90 + i * 120; const h = ((H - B - 8) * val) / max;
      g += `<rect x="${cx - bw / 2}" y="${H - B - h}" width="${bw}" height="${h}" rx="2" fill="var(--ts-chart-series-1)"/>`;
      g += `<text x="${cx}" y="${H - B - h - 5}" text-anchor="middle" style="fill:var(--ts-text-primary);font-weight:600;font-size:11px">$${val.toFixed(2)}</text>`;
      g += `<text x="${cx}" y="${H - 5}" text-anchor="middle" style="font-weight:500">${l}</text>`;
    });
    el.innerHTML = svgNS(W, H, g);
  }
  lineChart(); deptChart(); stackChart(); baselineChart(); stageCostChart();

  /* ---------- P24: sequential legend + tile map ---------- */
  if ($("seq-legend")) $("seq-legend").innerHTML = [1, 2, 3, 4, 5].map((i) => `<div style="flex:1;height:14px;background:var(--ts-chart-seq-${i});border:1px solid var(--ts-border-strong)"></div>`).join("");
  if ($("map-tiles")) {
    // Schematic tile layout (5 cols, RTL): approximate relative positions of the 13 regions.
    const tiles = [
      ["", ""], ["الحدود الشمالية", 2], ["الجوف", 1], ["", ""], ["تبوك", 2],
      ["الشرقية", 4], ["القصيم", 2], ["حائل", 1], ["المدينة المنورة", 3], ["", ""],
      ["", ""], ["الرياض", 5], ["", ""], ["مكة المكرمة", 4], ["", ""],
      ["", ""], ["نجران", 1], ["عسير", 3], ["الباحة", 0], ["", ""],
      ["", ""], ["", ""], ["جازان", 2], ["", ""], ["", ""],
    ];
    $("map-tiles").innerHTML = tiles.map(([n, s]) => n === "" ? `<div class="empty"></div>` : `<div style="background:${s === 0 ? "var(--ts-chart-no-data)" : `var(--ts-chart-seq-${s})`};color:${s >= 4 ? "var(--ts-color-white)" : "var(--ts-text-primary)"};${s === 0 ? "border-style:dashed;" : ""}${n === "الرياض" ? "outline:2px solid var(--ts-border-focus);outline-offset:1px;" : ""}">${n}</div>`).join("");
  }

  /* ---------- P25: theme compare ---------- */
  if ($("theme-compare")) {
    const cluster = `
      <div class="grid g2" style="gap:10px">
        <div class="card kpi"><div class="lbl"><span class="sq"></span>خطط بانتظار الاعتماد</div><div class="val">5</div><span class="delta bad"><span class="i" data-i="trending-up"></span><bdi dir="ltr">+2</bdi> من أمس</span></div>
        <div class="card kpi"><div class="lbl"><span class="sq"></span>التوفير مقابل الـ Baseline</div><div class="val">63<small>%</small></div><span class="delta good"><span class="i" data-i="trending-down"></span>$313.40</span></div>
      </div>
      <div class="card" style="padding:12px;margin-top:10px">
        <div class="row" style="justify-content:space-between;margin-bottom:8px"><b style="font-size:14px">TS-10482 · انقطاع الإنترنت</b><span class="pill tone-warning">بانتظار الاعتماد</span></div>
        <div class="row" style="gap:6px;margin-bottom:10px"><span class="ttype"><span class="sw sw-3"></span>شكوى</span><span class="prio tone-error"><span class="bars" data-n="4"><i></i><i></i><i></i><i></i></span>حرجة</span><span class="aichip tone-success"><span class="ib"><span class="i" data-i="check"></span></span>S2 نجحت</span><span class="task-st tone-info"><span class="glyph half"></span>قيد التنفيذ</span></div>
        <div class="input" style="margin-bottom:10px"><span class="i" data-i="search"></span><span class="ph">ابحث في التذاكر…</span></div>
        <div class="alert tone-info" style="margin-bottom:10px"><span class="i" data-i="sparkles"></span><div><b>رؤية من الـ AI</b><span>38 تذكرة مشابهة بنفس الحي خلال أسبوع.</span></div></div>
        <div class="row" style="justify-content:flex-end"><button class="btn btn-danger-outline btn-sm">رفض</button><button class="btn btn-secondary btn-sm">تعديل</button><button class="btn btn-primary btn-sm"><span class="i i-sm" data-i="check"></span>اعتماد</button></div>
      </div>
      <div class="row" style="margin-top:10px;gap:14px"><span class="check"><span class="cbox on"><span class="i" data-i="check"></span></span>محدد</span><span class="check"><span class="switch on"></span>مفعّل</span><span class="tabs" style="flex:1;border:0;gap:12px"><span class="tab on" style="padding:4px 2px">الكل</span><span class="tab" style="padding:4px 2px">شكاوى</span></span></div>`;
    $("theme-compare").innerHTML = `<div class="theme-frame" data-theme="light"><div class="theme-tag"><span class="i i-sm" data-i="square"></span>Light · <span class="mono">data-theme="light"</span></div>${cluster}</div><div class="theme-frame" data-theme="dark"><div class="theme-tag"><span class="i i-sm" data-i="moon"></span>Dark · <span class="mono">data-theme="dark"</span></div>${cluster}</div>`;
  }

  /* ---------- finalize: icons, symbol, page numbers ---------- */
  document.querySelectorAll("[data-i]").forEach((el) => { el.innerHTML = icon(el.dataset.i); if (!el.classList.contains("i")) el.classList.add("i"); });
  document.querySelectorAll("[data-symbol]").forEach((el) => { el.innerHTML = SYMBOL; el.style.display = "inline-block"; el.style.flex = "none"; });
  document.querySelectorAll(".page").forEach((p, i) => { const pn = p.querySelector(".pn"); if (pn) pn.textContent = String(i + 1).padStart(2, "0"); });

  /* ---------- QA: report overflow (used by the render check) ---------- */
  window.TS_QA = () => {
    const issues = [];
    document.querySelectorAll(".page").forEach((p, i) => {
      const body = p.querySelector(".page-body"); const pr = p.getBoundingClientRect();
      p.querySelectorAll(".page-body *").forEach((el) => {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        if (r.bottom > pr.bottom - 26 || r.right > pr.right - 2 || r.left < pr.left + 2) issues.push(`p${i + 1}: ${el.className || el.tagName} ${Math.round(r.bottom - pr.bottom)}`);
      });
      if (body && body.scrollHeight > body.clientHeight + 1) issues.push(`p${i + 1}: page-body overflow ${body.scrollHeight - body.clientHeight}px`);
      p.querySelectorAll(".panel, .card, .stage, .input, .btn, .tag, .pill, .chip, .table td").forEach((el) => {
        if (el.scrollWidth > el.clientWidth + 1) issues.push(`p${i + 1}: h-overflow ${el.className} "${el.textContent.trim().slice(0, 30)}"`);
      });
    });
    return [...new Set(issues)];
  };
})();
