import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import { cardSurface, COLORS, escapeXml, svgDocument } from "./design-tokens.js";

const HEIGHT = 260;

export async function readAvatarPath(): Promise<string> {
  const original = await readFile(resolve(process.cwd(), "assets", "avatar.png"));
  const embedded = await sharp(original)
    .resize({ width: 900, withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer();
  return "data:image/jpeg;base64," + embedded.toString("base64");
}

export function heroSvg(avatarPath: string): string {
  const parts: string[] = [
    cardSurface(HEIGHT),
    '<image class="rise" x="488" y="7" width="370" height="246" preserveAspectRatio="xMidYMid meet" href="' +
      escapeXml(avatarPath) + '" style="animation-delay:.08s"/>',
    '<text class="mono rise" x="28" y="36" font-size="11" letter-spacing="1.7" fill="' +
      COLORS.secondary + '" style="animation-delay:.04s">STUDENT DEVELOPER</text>',
    '<line x1="205" y1="30" x2="239" y2="30" stroke="' + COLORS.accent + '" stroke-width="2"/>',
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
  return svgDocument("Soma Roy — Student Developer", HEIGHT, parts.join(""),
    ["serif", "serifItalic", "sans", "mono"]);
}
  
