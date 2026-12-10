import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { analyzeContributions } from "./analytics.js";
import { activitySvg, identityCards, projectCards, projectsHeadingSvg } from "./cards.js";
import { calendarSvg } from "./contributions.js";
import { refreshGitHubData } from "./github.js";
import { heroSvg, createAsciiPortrait } from "./portrait.js";
import type { ContributionDataset } from "./types.js";

async function main(): Promise<void> {
  await refreshGitHubData();
  const dataset = JSON.parse(
    await readFile(resolve(process.cwd(), "data", "contributions.json"), "utf8")
  ) as ContributionDataset;
  const summary = analyzeContributions(dataset);
  const portrait = await createAsciiPortrait();
  const assets = resolve(process.cwd(), "assets");
  await mkdir(assets, { recursive: true });

  const generated: Record<string, string> = {
    "hero.svg": heroSvg(portrait),
    "contributions.svg": calendarSvg(dataset),
    "activity.svg": activitySvg(summary, dataset),
    ...identityCards(),
    "projects-heading.svg": projectsHeadingSvg(),
    ...projectCards()
  };
  for (const [name, content] of Object.entries(generated)) {
    await writeFile(resolve(assets, name), content, "utf8");
  }
  console.log("Generated " + Object.keys(generated).length + " animated SVG assets.");
  console.log("Verified contribution total: " + summary.total.toLocaleString("en-US") +
    "; active days: " + summary.activeDays + "; current streak: " + summary.currentStreak +
    "; longest streak: " + summary.longestStreak + ".");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
