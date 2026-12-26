import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";

// FE-7.1 (plan §3.7, decisions UI1/UI5): design tokens, fonts and card shadows.
// Reads the real index.css / index.html so a changed token value or a missing
// font link is caught without a browser. Vitest runs from the project root.
const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");

// Body of the first block whose opening line matches `opening` (e.g. "@theme {").
function firstBlock(source, opening) {
  const match = opening.exec(source);
  if (!match) throw new Error(`Missing block ${opening}`);
  const open = source.indexOf("{", match.index);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    else if (source[i] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  throw new Error(`Unclosed block ${opening}`);
}

function tokensIn(body) {
  const tokens = {};
  for (const [, name, value] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[name] = value.trim();
  }
  return tokens;
}

const light = tokensIn(firstBlock(css, /^@theme\s*\{/m));
const dark = tokensIn(firstBlock(css, /^\.dark\s*\{/m));

// Values as they were before FE-7.1: none of them may change.
const EXISTING_LIGHT = {
  "color-page": "#ffffff",
  "color-surface": "#ffffff",
  "color-ink": "#111827",
  "color-ink-hover": "#1f2937",
  "color-brand-500": "#22c55e",
  "color-brand-600": "#16a34a",
  "color-brand-700": "#15803d",
  "color-brand-800": "#166534",
  "color-danger-600": "#dc2626",
  "color-danger-700": "#b91c1c",
  "color-harvest-100": "#fef3c7",
  "color-harvest-500": "#f59e0b",
  "color-harvest-700": "#b45309",
  "color-soil-100": "#f3e8dc",
  "color-soil-500": "#8b5e3c",
  "color-soil-700": "#5c3d26",
  "color-leaf-100": "#ecfccb",
  "color-leaf-400": "#a3e635",
  "color-leaf-700": "#4d7c0f",
  "color-sky-100": "#e0f2fe",
  "color-sky-500": "#0ea5e9",
  "color-sky-700": "#0369a1",
};

const EXISTING_DARK = {
  "color-page": "#0b1220",
  "color-surface": "#131c2b",
  "color-ink": "#2a3544",
  "color-ink-hover": "#3b4757",
  "color-gray-50": "#0b1220",
  "color-gray-100": "#1a2332",
  "color-gray-200": "#2a3544",
  "color-gray-300": "#3b4757",
  "color-gray-400": "#6b7685",
  "color-gray-500": "#9aa3b0",
  "color-gray-600": "#c0c7d0",
  "color-gray-700": "#d6dbe1",
  "color-gray-800": "#e6e9ed",
  "color-gray-900": "#f3f5f7",
  "color-gray-950": "#fafbfc",
  "color-green-50": "#0d2a1a",
  "color-green-100": "#123821",
  "color-green-200": "#1a4d2e",
  "color-green-300": "#2f7a4a",
  "color-green-700": "#4ade80",
  "color-green-800": "#86efac",
  "color-green-900": "#bbf7d0",
  "color-emerald-50": "#062a1f",
  "color-red-50": "#2b1214",
  "color-red-100": "#3b1619",
  "color-red-200": "#5c1f24",
  "color-red-300": "#8a2c33",
  "color-red-700": "#fca5a5",
  "color-red-800": "#fecaca",
  "color-blue-50": "#0f1d33",
  "color-blue-100": "#142846",
  "color-blue-200": "#1d3a63",
  "color-blue-300": "#2b5288",
  "color-blue-700": "#93c5fd",
  "color-blue-800": "#bfdbfe",
  "color-purple-100": "#2a1a45",
  "color-purple-200": "#3b2560",
  "color-purple-700": "#d8b4fe",
  "color-purple-800": "#e9d5ff",
  "color-yellow-100": "#3a2e0b",
  "color-yellow-200": "#524012",
  "color-yellow-700": "#fde68a",
  "color-yellow-800": "#fef3c7",
  "color-teal-100": "#0f3330",
  "color-teal-700": "#5eead4",
  "color-orange-100": "#3d2209",
  "color-orange-700": "#fdba74",
  "color-harvest-100": "#3a2a08",
  "color-harvest-700": "#fcd34d",
  "color-soil-100": "#2e2118",
  "color-soil-700": "#d6b08f",
  "color-leaf-100": "#1f2e0b",
  "color-leaf-700": "#bef264",
  "color-sky-100": "#0b2a3d",
  "color-sky-700": "#7dd3fc",
};

const NEW_LIGHT = {
  "color-canvas": "#d5e6db",
  "color-workspace": "#f7f8f7",
  "font-display": '"Bricolage Grotesque", "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
  "font-prose": '"Instrument Sans", "Hind Siliguri", ui-sans-serif, system-ui, sans-serif',
  "shadow-card": "0 1px 2px rgb(16 24 40 / 0.06), 0 6px 12px -4px rgb(16 24 40 / 0.08), 0 16px 32px -12px rgb(22 101 52 / 0.22)",
  "shadow-card-hover": "0 2px 4px rgb(16 24 40 / 0.08), 0 10px 20px -6px rgb(16 24 40 / 0.1), 0 24px 44px -14px rgb(22 101 52 / 0.28)",
  "shadow-panel": "0 1px 2px rgb(16 24 40 / 0.04), 0 8px 20px -8px rgb(16 24 40 / 0.10)",
};

const NEW_DARK = {
  "color-canvas": "var(--color-page)",
  "color-workspace": "var(--color-page)",
  "shadow-card": "0 1px 2px rgb(0 0 0 / 0.35), 0 12px 28px -16px rgb(0 0 0 / 0.55)",
  "shadow-card-hover": "0 2px 4px rgb(0 0 0 / 0.4), 0 18px 36px -16px rgb(0 0 0 / 0.6)",
  "shadow-panel": "0 1px 2px rgb(0 0 0 / 0.30), 0 10px 24px -12px rgb(0 0 0 / 0.50)",
};

const extrasOf = (tokens, existing) =>
  Object.keys(tokens)
    .filter((name) => !(name in existing))
    .sort();

describe("FE-7.1 design tokens (src/index.css)", () => {
  it("adds the light tokens: canvas, workspace, display/prose fonts and card shadows", () => {
    for (const [name, value] of Object.entries(NEW_LIGHT)) {
      expect(light[name], name).toBe(value);
    }
    expect(extrasOf(light, EXISTING_LIGHT)).toEqual(Object.keys(NEW_LIGHT).sort());
  });

  it("keeps every existing light @theme token value unchanged", () => {
    for (const [name, value] of Object.entries(EXISTING_LIGHT)) {
      expect(light[name], name).toBe(value);
    }
  });

  it("dark mode only adds the canvas/workspace overrides and neutral black card shadows (UI5)", () => {
    for (const [name, value] of Object.entries(NEW_DARK)) {
      expect(dark[name], name).toBe(value);
    }
    expect(extrasOf(dark, EXISTING_DARK)).toEqual(Object.keys(NEW_DARK).sort());
  });

  it("keeps every existing .dark palette value unchanged", () => {
    for (const [name, value] of Object.entries(EXISTING_DARK)) {
      expect(dark[name], name).toBe(value);
    }
  });
});

const linkTags = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => tag);
const attr = (tag, name) => {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, "i"));
  return match ? match[1] : null;
};

describe("FE-7.1 fonts (index.html)", () => {
  it("preconnects to the Google Fonts hosts, crossorigin for the font files", () => {
    const preconnects = linkTags.filter((tag) => attr(tag, "rel") === "preconnect");
    expect(preconnects.some((tag) => attr(tag, "href") === "https://fonts.googleapis.com")).toBe(true);
    const fontFiles = preconnects.find((tag) => attr(tag, "href") === "https://fonts.gstatic.com");
    expect(fontFiles).toBeDefined();
    expect(fontFiles).toMatch(/\scrossorigin(?:\s|=|>)/);
  });

  it("loads Bricolage Grotesque, Instrument Sans and Hind Siliguri in one stylesheet with display=swap", () => {
    const stylesheets = linkTags.filter((tag) => attr(tag, "rel") === "stylesheet");
    expect(stylesheets).toHaveLength(1);
    const url = new URL(attr(stylesheets[0], "href"));
    expect(`${url.origin}${url.pathname}`).toBe("https://fonts.googleapis.com/css2");
    expect(url.searchParams.get("display")).toBe("swap");
    // Hind Siliguri is not a variable font: it lists its static weights instead of a range.
    expect(url.searchParams.getAll("family")).toEqual([
      "Bricolage Grotesque:wght@400..800",
      "Hind Siliguri:wght@400;500;600",
      "Instrument Sans:wght@400..600",
    ]);
  });
});
