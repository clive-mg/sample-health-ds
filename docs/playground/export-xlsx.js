/* Sample Health — Playground Export to the MDS Theme template (.xlsx).
   Opens a copy of docs/playground/mds-theme-template.xlsx and writes the
   selected theme's values into the template's "New Value" columns. Every
   other cell (README, current MDS values, formatting) is left as it is.
   Token names are matched with SH_TOKENS (docs/v2/tokens.js); a token Sample
   Health does not define is left blank, which the template reads as "skip". */
(function () {
  const TEMPLATE = "docs/playground/mds-theme-template.xlsx";
  const JSZIP = { src: "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js", integrity: "sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG" };
  const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const WEIGHT = { thin: 100, extralight: 200, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
  const WNAME = {}; Object.keys(WEIGHT).forEach((k) => (WNAME[WEIGHT[k]] = k));
  const MONO = "Roboto Mono";

  let zipLib = null;
  function loadJSZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (zipLib) return zipLib;
    zipLib = new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = JSZIP.src; s.integrity = JSZIP.integrity; s.crossOrigin = "anonymous";
      s.onload = () => ok(window.JSZip); s.onerror = () => { zipLib = null; fail(new Error("Could not load JSZip")); };
      document.head.appendChild(s);
    });
    return zipLib;
  }

  /* ---- Colour values: resolve the foundation CSS variables the way the
     Playground preview does (:root aliases, then the theme's overrides). ---- */
  let ROOT = null;
  function rootVars() {
    if (ROOT) return ROOT;
    const light = {}, dark = {};
    const walk = (rules) => {
      for (const r of rules) {
        if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch (e) {} continue; }
        if (r.cssRules && !r.selectorText) { try { walk(r.cssRules); } catch (e) {} continue; }
        if (!r.selectorText || !r.style) continue;
        const sels = r.selectorText.split(",").map((s) => s.trim());
        const target = sels.some((s) => s === ":root" || s === "html") ? light : sels.some((s) => /^:root\[data-theme="?dark"?\]$/.test(s)) ? dark : null;
        if (!target) continue;
        for (let i = 0; i < r.style.length; i++) { const n = r.style[i]; if (n.indexOf("--") === 0) target[n] = r.style.getPropertyValue(n).trim(); }
      }
    };
    for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (e) {} }
    ROOT = { light, dark };
    return ROOT;
  }
  function resolve(map, name, depth) {
    let v = map[name];
    if (v == null || (depth || 0) > 20) return null;
    for (let i = 0; i < 20 && v.indexOf("var(") !== -1; i++) {
      v = v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, (_, n, fb) => { const r = resolve(map, n, (depth || 0) + 1); return r != null ? r : (fb || "").trim(); });
    }
    return v;
  }
  /* Colours go into the workbook as hex (#RRGGBB, or #RRGGBBAA when translucent). */
  const h2 = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");
  function hex(v) {
    if (!v) return "";
    if (/^#[0-9a-f]{3,8}$/i.test(v)) return (v.length === 4 ? "#" + v.slice(1).split("").map((c) => c + c).join("") : v).toUpperCase();
    const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(v);
    if (!m) return v;
    const a = m[4] == null ? 1 : /%$/.test(m[4]) ? parseFloat(m[4]) / 100 : +m[4];
    return ("#" + h2(+m[1]) + h2(+m[2]) + h2(+m[3]) + (a < 1 ? h2(a * 255) : "")).toUpperCase();
  }

  /* ---- Font face URLs: one Google Fonts (CSS2 API) link per family, weight and style. ---- */
  const fontUrl = (family, w, italic) => "https://fonts.googleapis.com/css2?family=" + family.replace(/\s+/g, "+") + (italic ? ":ital,wght@1," : ":wght@") + w + "&display=swap";
  /* Written like the template's Current Value ("Inter 400", "Inter Italic 400"), then a space and the URL in brackets. */
  const fontValue = (family, w, italic) => family + (italic ? " Italic " : " ") + w + " (" + fontUrl(family, w, italic) + ")";

  /* Every value the workbook can take, keyed by trimmed token name. */
  function values(theme) {
    const E = window.SHTheme, V2 = E.V2, T = window.SH_TOKENS;
    const st = { ...V2.DEFAULTS, ...(theme && theme.v === 2 ? theme.st || {} : {}) };
    const tv = V2.flat(V2.derive(st));
    const themeVars = E.themeToVars({ v: 2, st });
    const root = rootVars();
    const lightMap = { ...root.light, ...themeVars }, darkMap = { ...root.light, ...root.dark, ...themeVars };
    const color = {}, layout = {}, base = {}, styles = {};

    T.color.forEach((r) => { color[r.token] = { light: r.varLight ? hex(resolve(lightMap, r.varLight)) : "", dark: r.varDark ? hex(resolve(darkMap, r.varDark)) : "" }; });

    Object.keys(tv).forEach((n) => {
      const m = /^(shadow|radius|spacing)\.(.+)$/.exec(n); if (!m) return;
      layout[(m[1] === "spacing" ? "space." : m[1] + ".") + m[2]] = tv[n];
    });
    layout["radius.full"] = "9999px";

    const body = tv["font.face.base.regular"] || st.body;
    const faceFamily = (w) => tv["font.face.base." + w] || body;
    const face = (family, w, italic) => (family && V2.weightsOf(family).indexOf(WEIGHT[w]) !== -1 ? fontValue(family, WEIGHT[w], italic) : "");
    Object.keys(WEIGHT).forEach((w) => {
      base["font.face.base." + w] = face(faceFamily(w), w, false);
      /* Italic files are only confirmed for Inter; another family is left blank. */
      base["font.face.base." + w + ".italic"] = faceFamily(w) === "Inter" ? face("Inter", w, true) : "";
    });
    ["regular", "medium", "semibold", "bold"].forEach((w) => (base["font.face.mono." + w] = fontValue(MONO, WEIGHT[w], false)));
    ["regular", "semibold", "bold"].forEach((w) => (base["font.family.mono." + w + ".italic"] = fontValue(MONO, WEIGHT[w], true)));
    T.sizes.forEach((r) => (base[r.token] = r.value || ""));
    T.lineHeights.forEach((r) => (base[r.token] = r.value + "x"));
    T.letterSpacings.forEach((r) => (base[r.token] = r.value));

    /* Styles: the published mapping, then the theme's own size / weight for the
       styles the Theme Editor controls. */
    const sizeKey = {}; Object.keys(T.SIZES).forEach((k) => { if (T.SIZES[k]) sizeKey[T.SIZES[k]] = k; });
    const themed = {}; V2.TYPE.forEach((s) => (themed[s.token] = s));
    T.buildStyles().forEach((r) => {
      if (!r.family) { styles[r.token] = null; return; }
      let px = r.px, w = r.weight;
      const s = themed[r.token];
      if (s) { px = parseFloat(tv[s.token + ".fontSize"]) || px; w = +tv[s.token + ".fontWeight"] || w; }
      styles[r.token] = {
        face: "font.face." + (r.family === MONO ? "mono" : "base") + "." + WNAME[w],
        size: sizeKey[px] || px + "px",
        lh: r.lhToken, ls: r.lsToken
      };
    });
    styles["style.display"] = styles["style.display.1"];
    return { color, layout, base, styles };
  }

  /* ---- Workbook editing ---- */
  function sharedStrings(xml) {
    if (!xml) return [];
    const d = new DOMParser().parseFromString(xml, "application/xml");
    return Array.from(d.getElementsByTagNameNS(NS, "si")).map((si) => Array.from(si.getElementsByTagNameNS(NS, "t")).map((t) => t.textContent).join(""));
  }
  const colNum = (c) => c.split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  function cellText(c, ss) {
    if (!c) return "";
    const v = c.getElementsByTagNameNS(NS, "v")[0];
    if (c.getAttribute("t") === "s") return v ? ss[+v.textContent] || "" : "";
    if (c.getAttribute("t") === "inlineStr") return Array.from(c.getElementsByTagNameNS(NS, "t")).map((t) => t.textContent).join("");
    return v ? v.textContent : "";
  }
  function setCell(doc, row, col, value) {
    if (value == null || value === "") return;
    const ref = col + row.getAttribute("r");
    const cells = Array.from(row.getElementsByTagNameNS(NS, "c"));
    let c = cells.find((x) => x.getAttribute("r") === ref);
    if (!c) {
      c = doc.createElementNS(NS, "c"); c.setAttribute("r", ref);
      const after = cells.find((x) => colNum(x.getAttribute("r").replace(/\d+/g, "")) > colNum(col));
      row.insertBefore(c, after || null);
    }
    while (c.firstChild) c.removeChild(c.firstChild);
    c.setAttribute("t", "inlineStr");
    const is = doc.createElementNS(NS, "is"), t = doc.createElementNS(NS, "t");
    t.textContent = String(value); is.appendChild(t); c.appendChild(is);
  }
  /* Sheet name -> [token column, fill(row values) -> { column: value }] */
  function plan(v) {
    return {
      "Color Tokens": ["B", (k) => v.color[k] && { F: v.color[k].light, G: v.color[k].dark }],
      "Layout Tokens": ["B", (k) => v.layout[k] != null && { E: v.layout[k] }],
      "Typography - Base Tokens": ["C", (k) => v.base[k] != null && { F: v.base[k] }],
      "Typography - Style Tokens": ["D", (k) => v.styles[k] && { J: v.styles[k].face, K: v.styles[k].size, L: v.styles[k].lh, M: v.styles[k].ls }]
    };
  }

  async function exportXlsx(theme) {
    const [JSZip, buf] = await Promise.all([loadJSZip(), fetch(TEMPLATE).then((r) => { if (!r.ok) throw new Error("Template not found"); return r.arrayBuffer(); })]);
    const zip = await JSZip.loadAsync(buf);
    const ss = sharedStrings(await (zip.file("xl/sharedStrings.xml") || { async: () => "" }).async("string"));
    const wb = new DOMParser().parseFromString(await zip.file("xl/workbook.xml").async("string"), "application/xml");
    const rels = new DOMParser().parseFromString(await zip.file("xl/_rels/workbook.xml.rels").async("string"), "application/xml");
    const target = {}; Array.from(rels.getElementsByTagName("Relationship")).forEach((r) => (target[r.getAttribute("Id")] = r.getAttribute("Target")));
    const p = plan(values(theme));
    let filled = 0;
    for (const sheet of Array.from(wb.getElementsByTagNameNS(NS, "sheet"))) {
      const job = p[sheet.getAttribute("name")]; if (!job) continue;
      const rid = sheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
      const path = "xl/" + target[rid].replace(/^\/?(xl\/)?/, "");
      const doc = new DOMParser().parseFromString(await zip.file(path).async("string"), "application/xml");
      for (const row of Array.from(doc.getElementsByTagNameNS(NS, "row"))) {
        const key = cellText(Array.from(row.getElementsByTagNameNS(NS, "c")).find((c) => c.getAttribute("r") === job[0] + row.getAttribute("r")), ss).trim();
        if (!key) continue;
        const out = job[1](key); if (!out) continue;
        Object.keys(out).forEach((col) => { if (out[col]) { setCell(doc, row, col, out[col]); filled++; } });
      }
      zip.file(path, new XMLSerializer().serializeToString(doc));
    }
    const blob = await zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", compression: "DEFLATE" });
    const name = ((theme && theme.name) || "theme").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "theme";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name + "-mds-theme.xlsx";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return { filled, file: a.download };
  }

  window.SHExportXlsx = exportXlsx;
  window.SHExportXlsx.values = values;
})();
