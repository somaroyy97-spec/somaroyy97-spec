import { COLORS, cardSurface, escapeXml, formatDate, svgDocument } from "./design-tokens.js";
import type { ActivitySummary, ContributionDataset } from "./types.js";

const ACTIVITY_HEIGHT = 132;
const IDENTITY_HEIGHT = 350;
const PROJECT_HEIGHT = 320;

export function activitySvg(summary: ActivitySummary, data: ContributionDataset): string {
  const parts: string[] = [cardSurface(ACTIVITY_HEIGHT)];
  parts.push('<text class="serif rise" x="22" y="37" font-size="31" fill="' + COLORS.text +
    '" style="animation-delay:.04s">GitHub Activity</text>');
  parts.push('<line x1="239" y1="29" x2="273" y2="29" stroke="' + COLORS.accent +
    '" stroke-width="2"/>');
  parts.push('<text class="mono rise" x="838" y="31" text-anchor="end" font-size="9" letter-spacing=".8" fill="' +
    COLORS.secondary + '" style="animation-delay:.12s">ROLLING YEAR · THROUGH ' +
    escapeXml(data.period.to) + '</text>');

  const metrics: Array<[number, string, string, string]> = [
    [25, "TOTAL", summary.total.toLocaleString("en-US"), "contributions"],
    [131, "CURRENT", String(summary.currentStreak), "day streak"],
    [237, "LONGEST", String(summary.longestStreak), "day streak"]
  ];
  for (const [x, label, value, caption] of metrics) {
    parts.push('<g class="rise"><text class="mono" x="' + x + '" y="57" font-size="8" letter-spacing=".7" fill="' +
      COLORS.secondary + '">' + label + '</text><text class="serif" x="' + x + '" y="89" font-size="28" fill="' +
      COLORS.text + '">' + escapeXml(value) + '</text><text class="sans" x="' + x + '" y="106" font-size="10" fill="' +
      COLORS.secondary + '">' + caption + '</text></g>');
  }
  for (const x of [116, 222, 327]) {
    parts.push('<line x1="' + x + '" y1="48" x2="' + x + '" y2="114" stroke="' + COLORS.border + '"/>');
  }

  const chartX = 352;
  const chartWidth = 296;
  const baseline = 101;
  const chartHeight = 35;
  const months = summary.months;
  const slot = chartWidth / Math.max(1, months.length);
  const barWidth = Math.min(13, slot * 0.58);
  const maxValue = Math.max(1, ...months.map((month) => month.contributions));
  parts.push('<text class="mono" x="' + chartX + '" y="57" font-size="8" letter-spacing=".6" fill="' +
    COLORS.secondary + '">MONTHLY CONTRIBUTIONS</text>');
  months.forEach((month, index) => {
    const height = month.contributions > 0 ? Math.max(2, month.contributions / maxValue * chartHeight) : 0;
    const x = chartX + index * slot + (slot - barWidth) / 2;
    const y = baseline - height;
    if (height > 0) {
      parts.push('<rect class="bar" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' +
        barWidth.toFixed(2) + '" height="' + height.toFixed(2) + '" rx="2" fill="' +
        (month.key === summary.peakMonth ? COLORS.accent : COLORS.highlight) + '" style="animation-delay:' +
        (0.14 + index * 0.025).toFixed(3) + 's"><title>' +
        escapeXml(month.label + " · " + month.contributions.toLocaleString("en-US") + " contributions") +
        '</title></rect>');
    }
    const label = month.label.slice(0, 1);
    parts.push('<text class="mono" x="' + (chartX + index * slot + slot / 2).toFixed(2) +
      '" y="116" text-anchor="middle" font-size="8" fill="' + COLORS.secondary + '">' + label + '</text>');
  });
  parts.push('<line x1="' + chartX + '" y1="' + baseline + '" x2="' + (chartX + chartWidth) +
    '" y2="' + baseline + '" stroke="' + COLORS.border + '"/>');
  parts.push('<line x1="668" y1="48" x2="668" y2="115" stroke="' + COLORS.border + '"/>');
  parts.push('<text class="mono" x="690" y="57" font-size="8" letter-spacing=".5" fill="' +
    COLORS.secondary + '">ACTIVE DAYS</text><text class="serif" x="690" y="82" font-size="23" fill="' +
    COLORS.text + '">' + summary.activeDays + '</text><text class="sans" x="720" y="80" font-size="9" fill="' +
    COLORS.secondary + '">of ' + data.days.length + '</text>');
  const busiest = summary.busiestDay
    ? formatDate(summary.busiestDay.date).toUpperCase() + " · " + summary.busiestDay.count + " CONTRIBUTIONS"
    : "NO CONTRIBUTION DAY";
  parts.push('<text class="mono" x="690" y="98" font-size="8" letter-spacing=".3" fill="' +
    COLORS.secondary + '">BUSIEST DAY</text><text class="sans" x="690" y="113" font-size="9" fill="' +
    COLORS.text + '">' + escapeXml(busiest) + '</text>');
  return svgDocument("GitHub activity analytics for the last year", ACTIVITY_HEIGHT,
    parts.join(""), ["serif", "sans", "mono"]);
}

export function identityCards(): Record<string, string> {
  const items = [
    {
      path: "build.svg",
      label: "BUILD",
      title: "Software Projects",
      lines: ["Turning ideas into practical", "web applications."],
      fill: COLORS.accent,
      delay: 0.08
    },
    {
      path: "learn.svg",
      label: "LEARN",
      title: "AI & Automation",
      lines: ["Exploring AI tools, agents", "and workflow automation."],
      fill: COLORS.surface,
      delay: 0.16
    },
    {
      path: "karate.svg",
      label: "KARATE",
      title: "International Medalist",
      lines: ["1st Dan Black Belt ·", "District Karate Judge."],
      fill: COLORS.surface,
      delay: 0.24
    }
  ];
  return Object.fromEntries(items.map((item) => {
    const sub = item.fill === COLORS.accent ? "#E8EDFF" : COLORS.secondary;
    const body = cardSurface(IDENTITY_HEIGHT, item.fill) +
      '<text class="mono rise" x="48" y="51" font-size="13" letter-spacing="2" fill="' + sub +
      '" style="animation-delay:' + item.delay + 's">' + item.label + '</text>' +
      '<text class="serif pop" x="48" y="112" font-size="55" fill="' + COLORS.text +
      '" style="animation-delay:' + (item.delay + 0.08) + 's">' + escapeXml(item.title) + '</text>' +
      '<text class="sans rise" x="50" y="186" font-size="29" fill="' + sub +
      '" style="animation-delay:' + (item.delay + 0.14) + 's">' + escapeXml(item.lines[0]) + '</text>' +
      '<text class="sans rise" x="50" y="218" font-size="29" fill="' + sub +
      '" style="animation-delay:' + (item.delay + 0.2) + 's">' + escapeXml(item.lines[1]) + '</text>' +
      '<path d="M790 298h22m-8-8 8 8-8 8" fill="none" stroke="' + sub +
      '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    return [item.path, svgDocument(item.title, IDENTITY_HEIGHT, body, ["serif", "sans", "mono"])];
  }));
}

export function projectsHeadingSvg(): string {
  const height = 70;
  const body = '<text class="serif rise" x="20" y="50" font-size="41" fill="' + COLORS.text +
    '" style="animation-delay:.08s">What I’m <tspan font-style="italic" fill="' + COLORS.accent +
    '">building</tspan></text><line class="rise" x1="386" y1="38" x2="420" y2="38" stroke="' +
    COLORS.accent + '" stroke-width="2" style="animation-delay:.14s"/>';
  return svgDocument("What I'm building — selected software projects", height, body,
    ["serif", "serifItalic"]);
}

export function projectCards(): Record<string, string> {
  const projects = [
    {
      path: "project-wallet.svg",
      title: "Digital Wallet",
      description: ["A browser wallet simulator with demo balances,", "activity filters and CSV export."],
      delay: 0.15
    },
    {
      path: "project-fitness.svg",
      title: "Fitness Tracker",
      description: ["A workout log for weekly activity, goals", "and browser-local entries."],
      delay: 0.23
    },
    {
      path: "project-attendance.svg",
      title: "Student Attendance",
      description: ["A sample class register for date-based", "attendance and summaries."],
      delay: 0.31
    }
  ];
  return Object.fromEntries(projects.map((project) => {
    const body = cardSurface(PROJECT_HEIGHT) +
      '<text class="serif pop" x="48" y="88" font-size="53" fill="' + COLORS.text +
      '" style="animation-delay:' + project.delay + 's">' + escapeXml(project.title) + '</text>' +
      '<text class="sans rise" x="50" y="143" font-size="27" fill="' + COLORS.secondary +
      '" style="animation-delay:' + (project.delay + 0.08) + 's">' +
      escapeXml(project.description[0]) + '</text>' +
      '<text class="sans rise" x="50" y="174" font-size="27" fill="' + COLORS.secondary +
      '" style="animation-delay:' + (project.delay + 0.14) + 's">' +
      escapeXml(project.description[1]) + '</text>' +
      '<path d="M790 276h22m-8-8 8 8-8 8" fill="none" stroke="' + COLORS.accent +
      '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    return [project.path, svgDocument(project.title + " — " + project.description.join(" "),
      PROJECT_HEIGHT, body, ["serif", "sans"])];
  }));
}
