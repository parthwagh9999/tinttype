const $ = (id) => document.getElementById(id);

const DEFAULT_RECENT = ["#4F46E5", "#10B981", "#EC4899", "#0F172A"];
const DEFAULT_FG = "#0F172A";
const DEFAULT_BG = "#FFFFFF";

let copyFmt = "hex";
let activeColor = "#4F46E5";
let currentPageColors = [];
let toastTimer = null;

function toast(msg, duration = 1800) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), duration);
}

function normalizeHex(val) {
  if (!val) return null;
  let s = val.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    s = s.split("").map((c) => c + c).join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
  return "#" + s.toUpperCase();
}

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function formatColor(hex) {
  if (copyFmt === "rgb") return `rgb(${hexToRgb(hex).join(", ")})`;
  if (copyFmt === "hsl") {
    const [h, s, l] = rgbToHsl(hexToRgb(hex));
    return `hsl(${h}, ${s}%, ${l}%)`;
  }
  return hex.toUpperCase();
}

async function copyColorValue(hex) {
  const formatted = formatColor(hex);
  try {
    await navigator.clipboard.writeText(formatted);
    toast(`Copied ${formatted}`);
    return true;
  } catch {
    toast("Saved to Recent — click swatch to copy", 2400);
    return false;
  }
}

function updateActivePill() {
  const pill = $("activeColorPill");
  if (!pill) return;
  pill.textContent = formatColor(activeColor);
  pill.style.borderColor = activeColor;
}

function renderRamp(hex) {
  activeColor = normalizeHex(hex) || activeColor;
  updateActivePill();
  const rampLabel = $("rampLabel");
  if (rampLabel) rampLabel.textContent = formatColor(activeColor);
  const [r, g, b] = hexToRgb(activeColor);
  const ramp = $("shadeRamp");
  if (!ramp) return;
  ramp.textContent = "";
  const weights = [0.82, 0.65, 0.45, 0.22, 0, -0.18, -0.36, -0.54, -0.72];
  weights.forEach((w) => {
    const mix = (c) => Math.max(0, Math.min(255, Math.round(w >= 0 ? c + (255 - c) * w : c * (1 + w))));
    const stepHex = "#" + [mix(r), mix(g), mix(b)].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    const cell = document.createElement("div");
    cell.style.background = stepHex;
    cell.style.borderRadius = "5px";
    cell.style.cursor = "pointer";
    cell.style.border = "1px solid rgba(128,128,128,0.22)";
    cell.title = `Copy ${formatColor(stepHex)}`;
    cell.addEventListener("click", () => {
      copyColorValue(stepHex);
    });
    ramp.appendChild(cell);
  });
}

function lum([r, g, b]) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function updateWcag(save = false) {
  const fg = normalizeHex($("fgCol").value) || DEFAULT_FG;
  const bg = normalizeHex($("bgCol").value) || DEFAULT_BG;
  $("fgHex").value = fg;
  $("bgHex").value = bg;
  const l1 = lum(hexToRgb(fg));
  const l2 = lum(hexToRgb(bg));
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const grade = ratio >= 7 ? "AAA Pass" : ratio >= 4.5 ? "AA Pass" : ratio >= 3 ? "AA Large" : "Fail";
  $("wcagOut").textContent = `${ratio.toFixed(2)}:1 · ${grade}`;
  const preview = $("contrastPreview");
  if (preview) {
    preview.style.color = fg;
    preview.style.backgroundColor = bg;
  }
  if (save) {
    chrome.storage.local.set({ ttContrast: { fg, bg } });
  }
}

function renderSwatches(container, colors, emptyText = "None yet") {
  container.textContent = "";
  if (!colors.length) {
    const empty = document.createElement("span");
    empty.className = "muted-note";
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }
  colors.forEach((hex) => {
    const sw = document.createElement("div");
    sw.className = "sw";
    sw.style.background = hex;
    sw.title = `Copy ${formatColor(hex)}`;
    sw.addEventListener("click", async () => {
      renderRamp(hex);
      await copyColorValue(hex);
    });
    container.appendChild(sw);
  });
}

async function renderRecent() {
  const data = await chrome.storage.local.get("ttRecent");
  let list = data.ttRecent;
  if (list === undefined) {
    list = DEFAULT_RECENT.slice();
    await chrome.storage.local.set({ ttRecent: list });
  }
  renderSwatches($("recentSwatches"), list, "No recent swatches — pick a color above");
  renderRamp(list[0] || activeColor);
}

async function setCopyFormat(fmt) {
  copyFmt = fmt;
  document.querySelectorAll("#fmtGroup .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.fmt === fmt);
  });
  await chrome.storage.local.set({ ttCopyFmt: fmt });
  renderRamp(activeColor);
  renderSwatches($("pageSwatches"), currentPageColors, "Unavailable on this page");
  const { ttRecent = [] } = await chrome.storage.local.get("ttRecent");
  renderSwatches($("recentSwatches"), ttRecent, "No recent swatches — pick a color above");
}

document.querySelectorAll("#fmtGroup .seg-btn").forEach((b) => {
  b.addEventListener("click", () => setCopyFormat(b.dataset.fmt));
});

$("activeColorPill").addEventListener("click", () => {
  copyColorValue(activeColor);
});

$("pickBtn").addEventListener("click", async () => {
  if (!window.EyeDropper) {
    toast("EyeDropper not supported in this browser");
    return;
  }
  try {
    const { sRGBHex } = await new EyeDropper().open();
    const hex = sRGBHex.toUpperCase();
    // Save to ttRecent BEFORE attempting clipboard write so blur/NotAllowedError never loses the color
    const data = await chrome.storage.local.get("ttRecent");
    const existing = Array.isArray(data.ttRecent) ? data.ttRecent : DEFAULT_RECENT;
    const next = [hex, ...existing.filter((c) => c !== hex)].slice(0, 16);
    await chrome.storage.local.set({ ttRecent: next });
    renderRamp(hex);
    renderSwatches($("recentSwatches"), next);

    const formatted = formatColor(hex);
    try {
      await navigator.clipboard.writeText(formatted);
      toast(`Picked & copied ${formatted}`);
    } catch {
      toast("Saved to Recent — click swatch to copy", 2400);
    }
  } catch (err) {
    if (err && err.name !== "AbortError") {
      toast("Color pick cancelled");
    }
  }
});

$("clearRecentBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ ttRecent: [] });
  renderSwatches($("recentSwatches"), [], "No recent swatches — pick a color above");
  toast("Cleared recent swatches");
});

$("fontBtn").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || !/^https?:|^file:/i.test(tab.url)) {
    toast("Open a web page to inspect fonts");
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        if (typeof window.__ttCleanup === "function") {
          window.__ttCleanup();
          return;
        }
        const host = document.createElement("div");
        host.id = "tinttype-inspector-host";
        const sh = host.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = `
          .outline {
            position: fixed;
            pointer-events: none;
            z-index: 2147483646;
            border: 2px solid #EC4899;
            background: rgba(236, 72, 153, 0.08);
            border-radius: 4px;
            transition: all 60ms ease-out;
          }
          .tip {
            position: fixed;
            bottom: 16px;
            left: 16px;
            z-index: 2147483647;
            max-width: 440px;
            background: #0F172A;
            color: #F8FAFC;
            font: 500 12px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            padding: 12px 14px;
            border-radius: 14px;
            border: 1px solid rgba(255,255,255,0.14);
            box-shadow: 0 14px 36px rgba(0,0,0,0.4);
          }
          .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
          .title { font-weight: 700; font-size: 13px; color: #F472B6; }
          .meta { color: #CBD5E1; margin-top: 3px; font-size: 11.5px; }
          .hint { color: #94A3B8; margin-top: 6px; font-size: 11px; }
          .actions { display: flex; gap: 6px; margin-top: 8px; }
          button {
            appearance: none;
            border: 1px solid rgba(255,255,255,0.2);
            background: rgba(255,255,255,0.08);
            color: #F8FAFC;
            font: 600 11px/1 sans-serif;
            padding: 6px 10px;
            border-radius: 999px;
            cursor: pointer;
          }
          button:hover { background: #EC4899; border-color: #EC4899; }
        `;
        const outline = document.createElement("div");
        outline.className = "outline";
        outline.style.display = "none";

        const tip = document.createElement("div");
        tip.className = "tip";

        const header = document.createElement("div");
        header.className = "row";
        const titleEl = document.createElement("span");
        titleEl.className = "title";
        titleEl.textContent = "TintType Font Inspector";
        const statusEl = document.createElement("span");
        statusEl.style.fontSize = "11px";
        statusEl.style.color = "#94A3B8";
        statusEl.textContent = "Hovering";
        header.append(titleEl, statusEl);

        const metaEl = document.createElement("div");
        metaEl.className = "meta";
        metaEl.textContent = "Hover any element to inspect typography";

        const hintEl = document.createElement("div");
        hintEl.className = "hint";
        hintEl.textContent = "Click element to lock · Esc to exit";

        const actions = document.createElement("div");
        actions.className = "actions";
        const copyCssBtn = document.createElement("button");
        copyCssBtn.textContent = "Copy Font CSS";
        const unlockBtn = document.createElement("button");
        unlockBtn.textContent = "Unlock";
        unlockBtn.style.display = "none";
        const closeBtn = document.createElement("button");
        closeBtn.textContent = "Exit";
        actions.append(copyCssBtn, unlockBtn, closeBtn);

        tip.append(header, metaEl, hintEl, actions);
        sh.append(style, outline, tip);

        let locked = false;
        let lastCss = "";

        const inspectTarget = (el) => {
          if (!el || el === host || host.contains(el)) return;
          const rect = el.getBoundingClientRect();
          outline.style.display = "block";
          outline.style.left = `${rect.left}px`;
          outline.style.top = `${rect.top}px`;
          outline.style.width = `${rect.width}px`;
          outline.style.height = `${rect.height}px`;

          const cs = getComputedStyle(el);
          const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
          titleEl.textContent = `${fam} · ${cs.fontWeight}`;
          metaEl.textContent = `${cs.fontSize} / ${cs.lineHeight} · letter-spacing: ${cs.letterSpacing} · color: ${cs.color}`;
          lastCss = [
            `font-family: ${cs.fontFamily};`,
            `font-size: ${cs.fontSize};`,
            `font-weight: ${cs.fontWeight};`,
            `line-height: ${cs.lineHeight};`,
            `letter-spacing: ${cs.letterSpacing};`,
            `color: ${cs.color};`
          ].join("\n");
        };

        const onMove = (e) => {
          if (locked) return;
          inspectTarget(e.target);
        };

        const onClick = (e) => {
          if (host.contains(e.target) || e.composedPath().includes(tip)) return;
          e.preventDefault();
          e.stopPropagation();
          locked = !locked;
          if (locked) {
            inspectTarget(e.target);
            statusEl.textContent = "Locked";
            unlockBtn.style.display = "inline-block";
            outline.style.borderColor = "#4F46E5";
          } else {
            statusEl.textContent = "Hovering";
            unlockBtn.style.display = "none";
            outline.style.borderColor = "#EC4899";
          }
        };

        const cleanup = () => {
          document.removeEventListener("mousemove", onMove, true);
          document.removeEventListener("click", onClick, true);
          document.removeEventListener("keydown", onKey, true);
          host.remove();
          delete window.__ttCleanup;
        };

        const onKey = (e) => {
          if (e.key === "Escape") cleanup();
        };

        copyCssBtn.addEventListener("click", async () => {
          if (!lastCss) return;
          try {
            await navigator.clipboard.writeText(lastCss);
            copyCssBtn.textContent = "Copied CSS!";
            setTimeout(() => { copyCssBtn.textContent = "Copy Font CSS"; }, 1400);
          } catch {
            copyCssBtn.textContent = "Copy failed";
          }
        });

        unlockBtn.addEventListener("click", () => {
          locked = false;
          statusEl.textContent = "Hovering";
          unlockBtn.style.display = "none";
          outline.style.borderColor = "#EC4899";
        });

        closeBtn.addEventListener("click", cleanup);

        window.__ttCleanup = cleanup;
        document.addEventListener("mousemove", onMove, { passive: true, capture: true });
        document.addEventListener("click", onClick, { capture: true });
        document.addEventListener("keydown", onKey, { capture: true });
        document.documentElement.appendChild(host);
      }
    });
    window.close();
  } catch {
    toast("Cannot inspect internal Chrome page");
  }
});

async function scanPagePalette() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || !/^https?:|^file:/i.test(tab.url)) {
    currentPageColors = [];
    renderSwatches($("pageSwatches"), [], "Unavailable on internal pages");
    return;
  }
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const counts = {};
        const toHex = (raw) => {
          if (!raw || raw === "transparent" || raw === "none") return null;
          // Handle rgb(...) / rgba(...) / modern space-separated rgb(r g b / a)
          const m = raw.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+%?))?\s*\)/i);
          if (m) {
            if (m[4] !== undefined) {
              const alpha = m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
              if (alpha <= 0.01) return null;
            }
            const hex = "#" + [m[1], m[2], m[3]].map((x) => Math.max(0, Math.min(255, Math.round(Number(x)))).toString(16).padStart(2, "0")).join("").toUpperCase();
            return hex;
          }
          if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw.trim())) {
            let s = raw.trim().slice(1);
            if (s.length === 3) s = s.split("").map((c) => c + c).join("");
            return "#" + s.toUpperCase();
          }
          return null;
        };

        const addColor = (raw, weight = 1) => {
          const h = toHex(raw);
          if (h) counts[h] = (counts[h] || 0) + weight;
        };

        // Extract CSS custom properties defined on :root
        try {
          for (const sheet of document.styleSheets) {
            let rules;
            try { rules = sheet.cssRules; } catch { continue; }
            if (!rules) continue;
            for (const rule of rules) {
              if (!rule.style) continue;
              for (let i = 0; i < rule.style.length; i++) {
                const prop = rule.style[i];
                if (prop.startsWith("--")) {
                  const val = rule.style.getPropertyValue(prop).trim();
                  if (/^(#|rgb)/i.test(val)) addColor(val, 2);
                }
              }
            }
          }
        } catch {}

        const all = document.querySelectorAll("*");
        const limit = Math.min(all.length, 2000);
        for (let i = 0; i < limit; i++) {
          const el = all[i];
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;
          addColor(cs.backgroundColor, 2);
          addColor(cs.color, 1);
          if (cs.borderTopWidth !== "0px") addColor(cs.borderTopColor, 1);
          if (el instanceof SVGElement) {
            addColor(cs.fill, 2);
            addColor(cs.stroke, 1);
          }
        }
        return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 14).map((x) => x[0]);
      }
    });
    currentPageColors = result || [];
    renderSwatches($("pageSwatches"), currentPageColors, "No visible colors detected");
  } catch {
    currentPageColors = [];
    renderSwatches($("pageSwatches"), [], "Cannot read page colors here");
  }
}

$("rescanBtn").addEventListener("click", async () => {
  await scanPagePalette();
  toast("Page palette rescanned");
});

$("fgCol").addEventListener("input", () => updateWcag(true));
$("bgCol").addEventListener("input", () => updateWcag(true));

$("fgHex").addEventListener("input", () => {
  const hex = normalizeHex($("fgHex").value);
  if (hex) {
    $("fgCol").value = hex;
    updateWcag(true);
  }
});

$("bgHex").addEventListener("input", () => {
  const hex = normalizeHex($("bgHex").value);
  if (hex) {
    $("bgCol").value = hex;
    updateWcag(true);
  }
});

$("swapContrastBtn").addEventListener("click", () => {
  const fg = $("fgCol").value;
  $("fgCol").value = $("bgCol").value;
  $("bgCol").value = fg;
  updateWcag(true);
  toast("Swapped FG & BG");
});

$("resetContrastBtn").addEventListener("click", () => {
  $("fgCol").value = DEFAULT_FG;
  $("bgCol").value = DEFAULT_BG;
  updateWcag(true);
  toast("Contrast checker reset");
});

(async () => {
  const { ttCopyFmt = "hex", ttContrast } = await chrome.storage.local.get(["ttCopyFmt", "ttContrast"]);
  copyFmt = ttCopyFmt;
  document.querySelectorAll("#fmtGroup .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.fmt === copyFmt);
  });
  if (ttContrast?.fg && normalizeHex(ttContrast.fg)) $("fgCol").value = normalizeHex(ttContrast.fg);
  if (ttContrast?.bg && normalizeHex(ttContrast.bg)) $("bgCol").value = normalizeHex(ttContrast.bg);
  updateWcag(false);
  await renderRecent();
  await scanPagePalette();
})();
