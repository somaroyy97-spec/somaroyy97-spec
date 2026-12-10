import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const WIDTH = 860;

export const COLORS = {
  background: "#0D1117",
  surface: "#10151B",
  surface2: "#161B22",
  border: "#30363D",
  text: "#F0F0EC",
  secondary: "#A1A1AA",
  accent: "#245BFF",
  highlight: "#3478FF",
  level0: "#21262D",
  level1: "#142B58",
  level2: "#1C4299",
  level3: "#245BFF",
  level4: "#6690FF"
} as const;

export const FONT = {
  serif: "'Instrument Serif', Georgia, serif",
  sans: "'Inter', Arial, sans-serif",
  mono: "'JetBrains Mono', Consolas, monospace"
} as const;

export type FontKey = "serif" | "serifItalic" | "sans" | "sansSemibold" | "mono";

const fontFiles: Record<FontKey, { family: string; style: string; path: string; weight?: string }> = {
  serif: { family: "Instrument Serif", style: "normal", path: "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2" },
  serifItalic: { family: "Instrument Serif", style: "italic", path: "@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2" },
  sans: { family: "Inter", style: "normal", path: "@fontsource/inter/files/inter-latin-400-normal.woff2" },
  sansSemibold: { family: "Inter", style: "normal", path: "@fontsource/inter/files/inter-latin-600-normal.woff2", weight: "600" },
  mono: { family: "JetBrains Mono", style: "normal", path: "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2" }
};

function fontCss(usedFonts: FontKey[]): string {
  return usedFonts.map((key) => {
    const font = fontFiles[key];
    const file = resolve(process.cwd(), "node_modules", font.path);
    const encoded = readFileSync(file).toString("base64");
    return "@font-face{font-family:'" + font.family + "';font-style:" + font.style +
      ";font-weight:" + (font.weight ?? "400") +
      ";src:url(data:font/woff2;base64," + encoded + ") format('woff2')}";
  }).join("\n");
}

export const MOTION_CSS = `
@keyframes pop-in{0%{opacity:0;transform:translateY(10px) scale(.96)}65%{opacity:1;transform:translateY(-1px) scale(1.01)}100%{opacity:1;transform:translateY(0) scale(1)}}
@keyframes rise-in{0%{opacity:0;transform:translateY(12px)}100%{opacity:1;transform:translateY(0)}}
@keyframes row-in{0%{opacity:0;transform:translateY(2px)}100%{opacity:1;transform:translateY(0)}}
@keyframes cell-in{0%{opacity:0;transform:scale(.72)}72%{opacity:1;transform:scale(1.04)}100%{opacity:1;transform:scale(1)}}
@keyframes bar-grow{0%{transform:scaleY(.02);opacity:.35}100%{transform:scaleY(1);opacity:1}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop-in 650ms cubic-bezier(.22,1,.36,1) both}
.rise{transform-box:fill-box;animation:rise-in 620ms cubic-bezier(.22,1,.36,1) both}
.portrait-row{animation:row-in 500ms cubic-bezier(.22,1,.36,1) both}
.cell{transform-box:fill-box;transform-origin:center;animation:cell-in 520ms cubic-bezier(.22,1,.36,1) both}
.bar{transform-box:fill-box;transform-origin:bottom;animation:bar-grow 700ms cubic-bezier(.22,1,.36,1) both}
@media (prefers-reduced-motion:reduce){.pop,.rise,.portrait-row,.cell,.bar{animation:none!important;opacity:1!important;transform:none!important}}
`;

export function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export function svgDocument(
  title: string,
  height: number,
  body: string,
  usedFonts: FontKey[] = ["serif", "serifItalic", "sans", "sansSemibold", "mono"]
): string {
  const styles = fontCss(usedFonts) + MOTION_CSS +
    "text{font-synthesis:none} .serif{font-family:" + FONT.serif + "}" +
    " .sans{font-family:" + FONT.sans + "}" +
    " .mono{font-family:" + FONT.mono + "}";
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + WIDTH + '" height="' + height +
    '" viewBox="0 0 ' + WIDTH + " " + height + '" role="img" aria-label="' +
    escapeXml(title) + '" preserveAspectRatio="xMidYMid meet"><title>' + escapeXml(title) +
    '</title><style>' + styles + '</style>' + body + '</svg>\n';
}

export function cardSurface(height: number, fill: string = COLORS.surface): string {
  return '<rect x="1" y="1" width="858" height="' + (height - 2) +
    '" rx="12" fill="' + fill + '" stroke="' + COLORS.border + '"/>';
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(date + "T00:00:00Z"));
}
