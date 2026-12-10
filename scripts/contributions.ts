import { COLORS, cardSurface, escapeXml, formatDate, svgDocument, WIDTH } from "./design-tokens.js";
import type { ContributionDataset, ContributionDay, ContributionLevel } from "./types.js";

function attribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp("\\b" + name + '="([^"]*)"'));
  return match?.[1] ?? null;
}

function cleanText(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ").trim();
}

export function parseContributionPage(html: string, username: string): ContributionDataset {
  const cells = html.match(/<td\b[^>]*class="[^"]*ContributionCalendar-day[^"]*"[^>]*>/gi) ?? [];
  const days: ContributionDay[] = [];
  for (const cell of cells) {
    const date = attribute(cell, "data-date");
    const levelText = attribute(cell, "data-level");
    const id = attribute(cell, "id");
    if (!date || !levelText || !id || !/^[0-4]$/.test(levelText) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      continue;
    }
    const tooltipPattern = new RegExp('<tool-tip\\b(?=[^>]*\\bfor="' + id +
      '")[^>]*>([\\s\\S]*?)</tool-tip>', "i");
    const tooltip = html.match(tooltipPattern)?.[1];
    if (!tooltip) throw new Error("Missing contribution tooltip for " + date);
    const label = cleanText(tooltip);
    let count: number;
    if (/no contributions/i.test(label)) {
      count = 0;
    } else {
      const countMatch = label.match(/([\d,]+)\s+contributions?/i);
      if (!countMatch) throw new Error("Could not read exact contribution count for " + date);
      count = Number(countMatch[1].replace(/,/g, ""));
    }
    days.push({ date, count, level: Number(levelText) as ContributionLevel });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 300) throw new Error("GitHub contribution calendar returned too few days");
  return {
    username,
    source: "GitHub public contributions calendar",
    fetchedAt: new Date().toISOString(),
    period: { from: days[0].date, to: days[days.length - 1].date },
    totalContributions: days.reduce((sum, day) => sum + day.count, 0),
    days
  };
}

export function parseGraphqlDays(
  payload: unknown,
  username: string,
  fetchedAt = new Date().toISOString()
): ContributionDataset | null {
  const root = payload as {
    data?: { user?: { contributionsCollection?: { contributionCalendar?: {
      totalContributions?: number;
      weeks?: Array<{ contributionDays?: Array<{ date: string; contributionCount: number; contributionLevel: string }> }>;
    } } } };
  };
  const calendar = root.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar?.weeks?.length) return null;
  const levelMap: Record<string, ContributionLevel> = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };
  const days = calendar.weeks.flatMap((week) => week.contributionDays ?? [])
    .map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: levelMap[day.contributionLevel] ?? 0
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 300 || days.some((day) => !Number.isFinite(day.count) || day.count < 0)) return null;
  const totalContributions = Number(calendar.totalContributions);
  if (!Number.isFinite(totalContributions) ||
      days.reduce((sum, day) => sum + day.count, 0) !== totalContributions) return null;
  return {
    username,
    source: "GitHub GraphQL contributionCalendar",
    fetchedAt,
    period: { from: days[0].date, to: days[days.length - 1].date },
    totalContributions,
    days
  };
}

export function calendarSvg(data: ContributionDataset): string {
  const height = 208;
  const cell = 10;
  const gap = 4;
  const x0 = 88;
  const y0 = 78;
  const dayMap = new Map(data.days.map((day) => [day.date, day]));
  const first = new Date(data.period.from + "T00:00:00Z");
  const start = new Date(first);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  const colors = [COLORS.level0, COLORS.level1, COLORS.level2, COLORS.level3, COLORS.level4];
  const parts: string[] = [cardSurface(height)];

  parts.push('<text class="serif rise" x="20" y="42" font-size="35" fill="' + COLORS.text +
    '" style="animation-delay:.04s">Every day, <tspan font-style="italic" fill="' +
    COLORS.accent + '">in code</tspan></text>');
  parts.push('<text class="mono rise" x="838" y="36" text-anchor="end" font-size="9" letter-spacing=".8" fill="' +
    COLORS.secondary + '" style="animation-delay:.12s">GITHUB CONTRIBUTIONS · ' +
    data.days.length + ' DAYS</text>');

  const monthLabels = new Map<number, string>();
  for (let offset = 0; offset < 371; offset += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + offset);
    const key = date.toISOString().slice(0, 10);
    const col = Math.floor(offset / 7);
    const row = (date.getUTCDay() + 6) % 7;
    if (date.getUTCDate() === 1) {
      monthLabels.set(col, new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(date).toUpperCase());
    }
    const day = dayMap.get(key);
    if (!day) continue;
    const delay = (col * 0.014 + row * 0.003).toFixed(3);
    parts.push('<g class="cell" style="animation-delay:' + delay + 's"><title>' +
      escapeXml(formatDate(day.date) + " · " + day.count + (day.count === 1 ? " contribution" : " contributions")) +
      '</title><rect x="' + (x0 + col * (cell + gap)) + '" y="' + (y0 + row * (cell + gap)) +
      '" width="' + cell + '" height="' + cell + '" rx="2.2" fill="' + colors[day.level] +
      '"/></g>');
  }

  for (const [col, label] of monthLabels) {
    parts.push('<text class="mono" x="' + (x0 + col * (cell + gap)) + '" y="68" font-size="8" fill="' +
      COLORS.secondary + '">' + label + '</text>');
  }
  const rowLabels: Array<[number, string]> = [[0, "Mon"], [1, "Tue"], [2, "Wed"],
    [3, "Thu"], [4, "Fri"], [5, "Sat"], [6, "Sun"]];
  for (const [row, label] of rowLabels) {
    parts.push('<text class="mono" x="78" y="' + (y0 + row * (cell + gap) + 8) +
      '" text-anchor="end" font-size="7" fill="' + COLORS.secondary + '">' + label + '</text>');
  }

  const legendY = 194;
  parts.push('<text class="mono" x="24" y="' + legendY + '" font-size="8" letter-spacing=".4" fill="' +
    COLORS.secondary + '">LESS</text>');
  colors.forEach((color, index) => {
    parts.push('<rect x="' + (58 + index * 15) + '" y="' + (legendY - 9) +
      '" width="10" height="10" rx="2" fill="' + color + '"/>');
  });
  parts.push('<text class="mono" x="140" y="' + legendY + '" font-size="8" letter-spacing=".4" fill="' +
    COLORS.secondary + '">MORE</text>');
  parts.push('<text class="mono" x="838" y="' + legendY + '" text-anchor="end" font-size="8" fill="' +
    COLORS.secondary + '">' + data.totalContributions.toLocaleString("en-US") +
    ' CONTRIBUTIONS · UPDATED ' + escapeXml(formatDate(data.fetchedAt.slice(0, 10)).toUpperCase()) + '</text>');
  return svgDocument("Every day, in code — GitHub contribution activity", height, parts.join(""),
    ["serif", "serifItalic", "mono"]);
}
