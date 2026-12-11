/* Sample Health docs — theme store. One list of themes for the whole doc site:
   the built-in Sample Health theme (read-only) plus user themes saved in localStorage.
   - Playground: applies the active theme (or unsaved draft) to its preview iframe.
   - Home pages: the saved selection themes the content column (.sh-themed) and
     the template iframes inside it. The docs chrome is never themed. */
(function () {
  /* v2 = Theme Editor model. Themes saved under the old keys are not migrated. */
  const CUSTOM_KEY = "sh-themes-custom-v2";
  const CURRENT_KEY = "sh-theme-current";
  const DEFAULT = { id: "sample-health-default", name: "Sample Health", builtin: true, readonly: true };
  /* Starter themes: read-only (duplicate to edit) but deletable; "Restore starter themes" brings them back.
     Each one pushes a different corner of the system — color, type, scale, density, radius, shadow, shapes. */
  const W8 = (names, w) => Object.fromEntries(names.map((n) => [n + ".fontWeight", w]));
  const HEADS = ["style.display.1", "style.display.2", "style.display.3", "style.heading.h1", "style.heading.h2", "style.heading.h3"];
  const STARTERS = [
    { id: "starter-vega", name: "Vega", st: { brand: "#3538cd", success: "#067647", error: "#c01048", warning: "#b54708", info: "#3e4784", neutral: "#4b5565", text: "#0d121c", card: "#ffffff", surface: "#f2f4f7", heading: "Space Grotesk", body: "IBM Plex Sans", scale: "1.125", radius: 0, density: 0, shadow: 1, ov: { "component.badge.radius": "radius.xs" } } },
    { id: "starter-nova", name: "Nova", st: { brand: "#c4320a", success: "#087443", error: "#c01048", warning: "#a15c07", info: "#6927da", neutral: "#57534e", text: "#1f140f", card: "#ffffff", surface: "#fff6f0", heading: "Montserrat", body: "DM Sans", scale: "1.333", radius: 4, density: 2, shadow: 4, ov: { ...W8(HEADS, "800"), "component.button.radius": "radius.full", "component.input.radius": "radius.full" } } },
    { id: "starter-maia", name: "Maia", st: { brand: "#a4442a", success: "#3b7d4f", error: "#b42318", warning: "#b54708", info: "#475467", neutral: "#57534e", text: "#292524", card: "#fffdf9", surface: "#faf5ec", heading: "Lora", body: "Nunito Sans", scale: "1.200", radius: 3, density: 3, shadow: 2, ov: { "component.button.radius": "radius.xl", "component.modal.radius": "radius.3xl" } } },
    { id: "starter-lyra", name: "Lyra", st: { brand: "#6b2d5c", success: "#2f6b4f", error: "#a32020", warning: "#93370d", info: "#344054", neutral: "#4d4d57", text: "#1c1b22", card: "#ffffff", surface: "#f6f4f1", heading: "Playfair Display", body: "Source Sans 3", scale: "1.250", radius: 1, density: 4, shadow: 0, ov: { ...W8(HEADS, "500"), "component.button.radius": "radius.none", "component.input.radius": "radius.none", "component.badge.radius": "radius.none" } } },
    { id: "starter-mira", name: "Mira", st: { brand: "#0e7470", success: "#2b7a4b", error: "#c4320a", warning: "#b54708", info: "#2d5d8b", neutral: "#4a5654", text: "#13201e", card: "#ffffff", surface: "#f1f6f5", heading: "Manrope", body: "Plus Jakarta Sans", scale: "default", radius: 2, density: 3, shadow: 1, ov: { ...W8(HEADS, "700") } } },
    { id: "starter-luma", name: "Luma", st: { brand: "#6938ef", success: "#067647", error: "#d92d20", warning: "#c4320a", info: "#0e7090", neutral: "#545264", text: "#1d1838", card: "#ffffff", surface: "#f5f3ff", heading: "Bricolage Grotesque", body: "Figtree", scale: "1.200", radius: 4, density: 3, shadow: 2, ov: { "component.button.radius": "radius.full", "component.input.radius": "radius.xl", "component.dropdown.radius": "radius.xl" } } },
    { id: "starter-sera", name: "Sera", st: { brand: "#155b75", success: "#067647", error: "#b42318", warning: "#93370d", info: "#1849a9", neutral: "#475467", text: "#0c111d", card: "#ffffff", surface: "#eff4f7", heading: "Lexend", body: "Noto Sans", scale: "1.067", radius: 3, density: 4, shadow: 3, ov: { "component.button.radius": "radius.lg" } } },
    { id: "starter-rhea", name: "Rhea", st: { brand: "#4f6b2a", success: "#3f6212", error: "#b42318", warning: "#a15c07", info: "#505b6e", neutral: "#5a5448", text: "#23211b", card: "#fffefa", surface: "#f4f2e9", heading: "EB Garamond", body: "Work Sans", scale: "1.250", radius: 1, density: 1, shadow: 2, ov: { ...W8(HEADS, "500"), "component.badge.radius": "radius.sm" } } },
    /* Studied from bcbs.com (2026-12): BCBS blue #0072a7, navy #073557, grays #333/#505050, white cards on #f9f9f9,
       pill buttons, 8px cards, light shadows. The site sets Univers, a licensed Monotype font we don't have yet;
       Public Sans is the closest free match (97–100% of its width, near-identical proportions). Swap in Univers once licensed. */
    { id: "starter-bcbs", name: "BCBS", st: { brand: "#0072a7", success: "#067647", error: "#b42318", warning: "#b54708", info: "#073557", neutral: "#505050", text: "#333333", card: "#ffffff", surface: "#f9f9f9", heading: "Public Sans", body: "Public Sans",
      /* Official logo from bcbs.com, used with BCBS's permission. White-wordmark copy for brand-colored nav bars. */
      logo: { light: "assets/themes/bcbs/bcbs-logo.svg", dark: "assets/themes/bcbs/bcbs-logo-white.svg", navScale: 0.8 }, scale: "default", radius: 2, density: 2, shadow: 1, ov: { ...W8(HEADS, "700"), "component.button.radius": "radius.full" } } },
    /* Studied from hmsa.com (2026-12): HMSA blue #0061b5 (buttons) / #006eb3 (links), green #008068, red #9d261d,
       text #363636, white cards on #efefef, 4px corners, flat (no drop shadows), Source Sans Pro 400/600 — Google's
       Source Sans 3 is its current version. The logo is glyph U+E003 of hmsa.com's icon font, converted to SVG. */
    { id: "starter-hmsa", name: "HMSA", st: { brand: "#0061b5", success: "#008068", error: "#9d261d", warning: "#b54708", info: "#237ac5", neutral: "#595959", text: "#363636", card: "#ffffff", surface: "#efefef", heading: "Source Sans 3", body: "Source Sans 3",
      logo: { light: "assets/themes/hmsa/hmsa-logo.svg", dark: "assets/themes/hmsa/hmsa-logo-white.svg", navScale: 0.7 },
      /* HMSA client feedback: body text never below 16px. Body medium, body small and caption step up to 16/24;
         anything the templates size outside the type tokens is lifted by minText. */
      scale: "default", radius: 0, density: 2, shadow: 0, minText: 16,
      ov: { "style.body.md.regular.fontSize": "16px", "style.body.md.regular.lineHeight": "24px",
        "style.body.sm.regular.fontSize": "16px", "style.body.sm.regular.lineHeight": "24px",
        "style.caption.fontSize": "16px", "style.caption.lineHeight": "24px" } } },
    /* Sentara Forest / Indigo / Burgundy — studied from the Sentara Design System Storybook
       (storybook-static-cyan-nu.vercel.app, shp-tokens.css, 2026-12). The three differ only in brand color, one per
       brand primary in the tokens: Forest #227066 (the default --brand-primary), Indigo #3b3ba8 (the Sentara login),
       Burgundy #8e0000. Info is indigo (--color-info), or forest on the Indigo theme so it stays distinct from the brand.
       Shared: success/destructive/warning 600 steps, text #171717, warm neutral #5b5857, white cards on warm #f5f0ee,
       Literata for display/H1 (500/600) and Inter for body, pill buttons, light card shadows. Sentara sets H2–H5 in Inter;
       the Theme Editor has one heading font, so every heading is Literata.
       Logo: images/sentara-logo-common.svg from the Storybook, used with Sentara's permission; white-wordmark copy for the nav. */
    ...[["forest", "Sentara Forest", "#227066", "#3b3ba8"], ["indigo", "Sentara Indigo", "#3b3ba8", "#227066"], ["burgundy", "Sentara Burgundy", "#8e0000", "#3b3ba8"]].map(([key, name, brand, info]) => (
      { id: "starter-sentara-" + key, name, st: { brand, success: "#16a34a", error: "#dc2626", warning: "#d97706", info, neutral: "#5b5857", text: "#171717", card: "#ffffff", surface: "#f5f0ee", heading: "Literata", body: "Inter",
        logo: { light: "assets/themes/sentara/sentara-logo.svg", dark: "assets/themes/sentara/sentara-logo-white.svg", navScale: 0.9 },
        scale: "default", radius: 2, density: 2, shadow: 2, ov: { ...W8(["style.display.1", "style.display.2", "style.display.3", "style.heading.h2", "style.heading.h3", "style.heading.h4", "style.heading.h5", "style.heading.h6"], "500"), "component.button.radius": "radius.full" } } })),
    /* Gainwell CafeX — recreated from MDS_Theme_GWRx_CTMS.xlsx (the MDS theme sheet extracted from
       designs.cafex.com/gwcc/rx, 2026-12). The sheet's "New Value" columns map onto Sample Health as follows:
       primary 500 #2B3A44 → brand (Sample Health buttons sit on the 600 step, so the slate is placed there);
       info 500 #3B82F6, error #DC2626, warning 500 #EAB308 / text #D97706, success 500 #00EEAE / text #059669;
       neutral 25–950 (Tailwind gray) exact; surfaces canvas #F3F4F6, subtle #F9F9F9, hover #F3F4F6, active #E5E7EB,
       disabled #F3F4F6, inverse #2B3A44, overlay #00000080; borders default #E5E7EB, strong #D1D5DB, primary #2B3A44;
       text primary #212121, secondary #898989, tertiary/placeholder #9CA3AF, link + link hover #2563EB;
       radius xs4 sm6 md8 lg12 (lg overridden), spacing = Sample Health default, shadows ≈ Sample Health default;
       Roboto; H5 Medium 16/24, H6 Medium 14/20, body sm and caption 12/16.
       Not mapped (no Sample Health slot): accent #00EEAE (shown in the logo), text-on-success #1E293B, motion, z-index.
       Logo supplied by Gainwell (white wordmark + green mark), used with permission; footer copy recolors the
       wordmark to the slate brand. */
    { id: "starter-gainwell-cafex", name: "Gainwell CafeX", st: { brand: "#2b3a44", success: "#059669", error: "#dc2626", warning: "#d97706", info: "#2563eb", neutral: "#4b5563", text: "#212121", textSecondary: "#898989", card: "#ffffff", surface: "#f3f4f6", heading: "Roboto", body: "Roboto",
      logo: { light: "assets/themes/gainwell/gainwell-logo.svg", dark: "assets/themes/gainwell/gainwell-logo-white.svg", navScale: 0.8 },
      scale: "default", radius: 2, density: 2, shadow: 3,
      ov: { "component.button.radius": "radius.sm", "radius.lg": "12px",
        "style.heading.h5.fontWeight": "500", "style.heading.h5.fontSize": "16px", "style.heading.h5.lineHeight": "24px",
        "style.heading.h6.fontWeight": "500", "style.heading.h6.fontSize": "14px", "style.heading.h6.lineHeight": "20px",
        "style.body.sm.regular.lineHeight": "16px", "style.caption.lineHeight": "16px" },
      vars: {
        "--colors-gray-light-mode-25": "#fcfcfd", "--colors-gray-light-mode-50": "#f9fafb", "--colors-gray-light-mode-100": "#f3f4f6", "--colors-gray-light-mode-200": "#e5e7eb",
        "--colors-gray-light-mode-300": "#d1d5db", "--colors-gray-light-mode-400": "#9ca3af", "--colors-gray-light-mode-500": "#6b7280", "--colors-gray-light-mode-600": "#4b5563",
        "--colors-gray-light-mode-700": "#374151", "--colors-gray-light-mode-800": "#1f2937", "--colors-gray-light-mode-900": "#111827", "--colors-gray-light-mode-950": "#030712",
        "--colors-success-500": "#00eeae", "--colors-warning-500": "#eab308", "--colors-info-500": "#3b82f6",
        "--colors-background-bg-secondary-subtle": "#f9f9f9", "--colors-background-bg-primary-hover": "#f3f4f6", "--colors-background-bg-secondary-hover": "#f3f4f6",
        "--colors-background-bg-active": "#e5e7eb", "--colors-background-bg-disabled": "#f3f4f6", "--colors-background-bg-primary-solid": "#2b3a44", "--colors-background-bg-overlay": "#00000080",
        "--colors-border-border-secondary": "#e5e7eb", "--colors-border-border-primary": "#d1d5db", "--colors-border-border-brand": "#2b3a44",
        "--colors-text-text-tertiary-600": "#9ca3af", "--colors-text-text-placeholder": "#9ca3af", "--colors-text-text-primary-on-brand": "#ffffff",
        "--colors-text-text-brand-tertiary-600": "#2563eb", "--colors-text-text-brand-secondary-700": "#2563eb", "--colors-text-text-brand-secondary-hover": "#2563eb",
        "--colors-text-text-error-primary-600": "#dc2626", "--colors-text-text-warning-primary-600": "#d97706", "--colors-text-text-success-primary-600": "#059669"
      } } },
    /* Studied from essencehealthcare.com (2026-12, its WordPress color presets + computed styles): blue #0073ba on the
       header, footer, buttons and links; navy #005395 (medium-dark-blue) as info; darker-green #198754 success;
       vivid-red #cf2e2e error; gold #f4af23 as warning 500 with a darker amber for warning text; dark-gray #262626 text,
       medium-dark-gray #595959; white cards on light-blue #e5eaf6 sections; Merriweather 600 headings, Source Sans Pro
       (Google's Source Sans 3) body; 4px buttons and inputs; one soft card shadow.
       Logo: the site's essence-healthcare-logo-white.svg, used with Essence's permission; the site publishes only the
       white version (its header and footer are blue), so the footer copy is recolored to Essence blue. */
    { id: "starter-essence", name: "Essence", st: { brand: "#0073ba", success: "#198754", error: "#cf2e2e", warning: "#b54708", info: "#005395", neutral: "#595959", text: "#262626", card: "#ffffff", surface: "#e5eaf6", heading: "Merriweather", body: "Source Sans 3",
      logo: { light: "assets/themes/essence/essence-logo.svg", dark: "assets/themes/essence/essence-logo-white.svg", navScale: 1.3 },
      /* Essence requirement: body text never below 16px (Source Sans is a light face). Body medium, body small and
         caption step up to 16/24; anything the templates size outside the type tokens is lifted by minText below. */
      scale: "default", radius: 0, density: 2, shadow: 1, minText: 16,
      ov: { "style.body.md.regular.fontSize": "16px", "style.body.md.regular.lineHeight": "24px",
        "style.body.sm.regular.fontSize": "16px", "style.body.sm.regular.lineHeight": "24px",
        "style.caption.fontSize": "16px", "style.caption.lineHeight": "24px" },
      vars: { "--colors-warning-500": "#f4af23" } } }
  ].map((t) => ({ ...t, v: 2, starter: true, readonly: true, builtin: false, custom: false }))
    /* Client themes list first, straight after Sample Health Base; the eight generic starters follow. */
    .map((t, i) => ({ t, i, client: /^starter-(bcbs|hmsa|sentara-|gainwell|essence)/.test(t.id) }))
    .sort((a, b) => (b.client - a.client) || (a.i - b.i)).map((x) => x.t);
  const HIDDEN_KEY = "sh-themes-starters-hidden";
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  function loadCustom() {
    const raw = read(CUSTOM_KEY) || "[]";
    try { return JSON.parse(raw).filter((t) => t && t.id && t.v === 2).map((t) => ({ ...t, custom: true, readonly: false, builtin: false })); } catch (e) { return []; }
  }

  let custom = loadCustom();
  /* Retired themes: the old seeded "Sentara Green" (replaced by the Sentara Forest / Indigo / Burgundy starters) is
     dropped from saved themes on every load, so no browser keeps a stale copy. */
  const RETIRED = ["sentara-green"];
  if (custom.some((t) => RETIRED.includes(t.id))) { custom = custom.filter((t) => !RETIRED.includes(t.id)); write(CUSTOM_KEY, JSON.stringify(custom)); }  let hidden = (() => { try { return JSON.parse(read(HIDDEN_KEY) || "[]"); } catch (e) { return []; } })();
  let current = read(CURRENT_KEY) || DEFAULT.id;
  let draft = null;
  let version = 0;
  let started = false;
  const SCOPE = ".sh-themed";
  const subs = new Set();
  const all = () => [DEFAULT, ...STARTERS.filter((t) => !hidden.includes(t.id)), ...custom];
  const find = (id) => all().find((t) => t.id === id);
  if (!find(current)) current = DEFAULT.id;

  const active = () => draft || find(current) || DEFAULT;
  const saved = () => find(current) || DEFAULT;
  function persist() { write(CUSTOM_KEY, JSON.stringify(custom)); write(CURRENT_KEY, current); write(HIDDEN_KEY, JSON.stringify(hidden)); }
  function emit() {
    version++;
    if (started && window.SHTheme) window.SHTheme.applyScoped(document, saved(), SCOPE);
    subs.forEach((f) => f());
  }
  const slug = (s) => (s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "theme");

  window.SHThemes = {
    DEFAULT, all, find, active, saved, SCOPE,
    /* Called by the docs app on mount; pages that only load the DS bundle are untouched. */
    /* The second emit runs after the first commit, once .sh-themed exists, so
       tables that read live values re-render with the themed ones. */
    init() { if (!started) { started = true; emit(); requestAnimationFrame(() => requestAnimationFrame(emit)); } },
    /* Live value of a CSS variable inside the themed content column. Falls back to a
       hidden probe when the column isn't mounted yet (first render, route change). */
    liveVar(name) {
      if (!name) return null;
      let el = document.querySelector(SCOPE), probe = null;
      if (!el) { probe = el = document.createElement("div"); probe.className = SCOPE.slice(1); probe.hidden = true; document.body.appendChild(probe); }
      const v = getComputedStyle(el).getPropertyValue(name).trim() || null;
      if (probe) probe.remove();
      return v;
    },
    current: () => current,
    version: () => version,
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    select(id) { if (!find(id)) return; current = id; draft = null; persist(); emit(); },
    /* Live, unsaved theme; null clears it. */
    preview(t) { draft = t || null; emit(); },
    /* Saves over `id` if it is a user theme; otherwise adds a new theme. Returns its id. */
    save(t, id) {
      const clean = { ...t, custom: true, readonly: false, builtin: false };
      if (id && custom.some((x) => x.id === id)) { clean.id = id; custom = custom.map((x) => (x.id === id ? clean : x)); }
      else { clean.id = slug(clean.name) + "-" + Date.now().toString(36); custom = [...custom, clean]; }
      current = clean.id; draft = null; persist(); emit();
      return clean.id;
    },
    hiddenStarters: () => hidden.slice(),
    restoreStarters() { hidden = []; persist(); emit(); },
    remove(id) {
      if (STARTERS.some((x) => x.id === id)) { if (!hidden.includes(id)) hidden = [...hidden, id]; }
      custom = custom.filter((x) => x.id !== id);
      if (current === id) current = DEFAULT.id;
      draft = null; persist(); emit();
    }
  };

  /* React hook: re-render when the theme list or selection changes. */
  window.SH_useThemeVersion = function () {
    const R = window.React;
    const [, bump] = R.useState(0);
    R.useEffect(() => window.SHThemes.subscribe(() => bump((n) => n + 1)), []);
    return version;
  };
  /* Themed value helpers for docs tables. Return null on the default theme. */
  function toHex(v) {
    if (!v) return null;
    if (/^#[0-9a-f]{3,8}$/i.test(v)) return v.toUpperCase();
    const m = v.match(/^rgba?\(([^)]+)\)$/i);
    if (!m) return v;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    const hex = "#" + p.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase();
    return p.length > 3 && p[3] < 1 ? v : hex;
  }
  const st2 = () => (!saved().builtin && saved().v === 2 ? { ...window.SHTheme.V2.DEFAULTS, ...saved().st } : null);
  const kOf = (key) => { const s = st2(); return s ? window.SHTheme.V2.OPTS[key][s[key]].k : 1; };
  window.SH_themed = {
    isDefault: () => !!saved().builtin,
    color: (cssVar) => (saved().builtin || !cssVar ? null : toHex(window.SHThemes.liveVar(cssVar))),
    font: () => (st2() && st2().body) || "Inter",
    headingFont: () => (st2() && st2().heading) || "Inter",
    /* Resolved type style for a style.* token on the saved theme: { family, size, line, weight }. Null on the default theme. */
    type: (tok) => {
      const s = st2(); if (!s || !tok) return null;
      const V = window.SHTheme.V2, tv = V.flat(V.derive(s)), g = (p) => tv[tok + "." + p];
      if (g("fontSize") == null) return null;
      return { family: g("fontFamily"), size: parseInt(g("fontSize"), 10), line: parseInt(g("lineHeight"), 10), weight: +g("fontWeight") };
    },
    spacing: (px) => Math.round(px * kOf("density")),
    radius: (px) => Math.round(px * kOf("radius"))
  };
})();
