import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import { cardSurface, COLORS, escapeXml, FONT, svgDocument } from "./design-tokens.js";

const HEIGHT = 260;
const COLS = 90;
const RAMP = " .,:-=+*#%@";

export async function createAsciiPortrait(): Promise<string[]> {
  const image = await readFile(resolve(process.cwd(), "assets", "avatar.jpg"));
  const source = await sharp(image).rotate().removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  const pixels = source.data;
  let minX = source.info.width;
  let minY = source.info.height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < source.info.height; y += 1) {
    for (let x = 0; x < source.info.width; x += 1) {
      if (pixels[y * source.info.width + x] < 246) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  if (maxX <= minX || maxY <= minY) throw new Error("Avatar crop did not contain a visible portrait.");

  const margin = Math.round(Math.max(maxX - minX, maxY - minY) * 0.02);
  const left = Math.max(0, minX - margin);
  const top = Math.max(0, minY - margin);
  const right = Math.min(source.info.width - 1, maxX + margin);
  const portraitBottom = Math.round(minY + (maxY - minY) * 0.72);
  const bottom = Math.min(source.info.height - 1, portraitBottom + margin);
  const cropWidth = right - left + 1;
  const cropHeight = bottom - top + 1;
  const glyphRatio = 0.43;
  const rows = Math.max(24, Math.round(COLS * glyphRatio / (cropWidth / cropHeight)));
  const resized = await sharp(image)
    .rotate()
    .extract({ left, top, width: cropWidth, height: cropHeight })
    .greyscale()
    .normalize()
    .resize({ width: COLS, height: rows, fit: "fill", kernel: "lanczos3" })
    .linear(1.14, -18)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const output: string[] = [];
  for (let y = 0; y < rows; y += 1) {
    let line = "";
    for (let x = 0; x < COLS; x += 1) {
      const luminance = resized.data[y * COLS + x];
      if (luminance > 247) {
        line += " ";
      } else {
        const darkness = 1 - luminance / 255;
        line += RAMP[Math.min(RAMP.length - 1, Math.round(darkness * (RAMP.length - 1)))];
      }
    }
    output.push(line.replace(/\s+$/g, ""));
  }
  return output;
}

export function heroSvg(rows: string[]): string {
  const parts: string[] = [
    cardSurface(HEIGHT),
    '<text class="mono rise" x="28" y="36" font-size="11" letter-spacing="1.7" fill="' +
      COLORS.secondary + '" style="animation-delay:.04s">STUDENT DEVELOPER</text>',
    '<line x1="205" y1="30" x2="239" y2="30" stroke="' + COLORS.accent + '" stroke-width="2"/>',
    '<text class="mono rise" x="838" y="36" text-anchor="end" font-size="9" letter-spacing=".8" fill="' +
      COLORS.secondary + '" style="animation-delay:.06s">[ AVATAR PREVIEW ]</text>',
    '<text class="serif rise" x="24" y="104" font-size="70" fill="' + COLORS.text +
      '" style="animation-delay:.12s">Soma</text>',
    '<text class="serif rise" x="22" y="164" font-size="78" font-style="italic" fill="' +
      COLORS.accent + '" style="animation-delay:.2s">Roy</text>',
    '<text class="sans rise" x="28" y="198" font-size="15" fill="' + COLORS.secondary +
      '" style="animation-delay:.28s">BCA student at Brainware University exploring</text>',
    '<text class="sans rise" x="28" y="220" font-size="15" fill="' + COLORS.secondary +
      '" style="animation-delay:.34s">web development, AI and automation.</text>',
    '<path d="M39 239c-4 0-7 3-7 7 0 5 7 12 7 12s7-7 7-12c0-4-3-7-7-7zm0 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4" fill="' +
      COLORS.text + '"/>',
    '<text class="mono rise" x="54" y="254" font-size="10" letter-spacing=".45" fill="' +
      COLORS.secondary + '" style="animation-delay:.42s">kolkata, india — learn · build · evolve</text>'
  ];
  const fontSize = 6.7;
  const lineHeight = 4.45;
  const portraitWidth = COLS * fontSize * 0.62;
  const x = 660 - portraitWidth / 2;
  const startY = Math.max(40, (HEIGHT - rows.length * lineHeight) / 2 + fontSize);
  rows.forEach((row, index) => {
    parts.push('<text class="portrait-row" xml:space="preserve" x="' + x.toFixed(2) + '" y="' +
      (startY + index * lineHeight).toFixed(2) + '" font-family="' + FONT.mono + '" font-size="' +
      fontSize + '" fill="' + COLORS.text + '" style="animation-delay:' +
      (0.48 + index * 0.014).toFixed(3) + 's">' + escapeXml(row) + '</text>');
  });
  return svgDocument("Soma Roy — Student Developer, BCA student at Brainware University", HEIGHT,
    parts.join(""), ["serif", "serifItalic", "sans", "mono"]);
}
