import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { XMLValidator } from "fast-xml-parser";
import sharp from "sharp";
import type { ContributionDataset } from "./types.js";

const ROOT = process.cwd();
const EXPECTED_SVGS = [
  "hero.svg",
  "contributions.svg",
  "activity.svg",
  "build.svg",
  "learn.svg",
  "linkedin.svg",
  "karate.svg",
  "projects-heading.svg",
  "project-wallet.svg",
  "project-fitness.svg",
  "project-attendance.svg"
];
const EXPECTED_LINKS = [
  "https://github.com/somaroyy97-spec/digital-wallet-application",
  "https://github.com/somaroyy97-spec/fitness-tracker-app",
  "https://github.com/somaroyy97-spec/student-attendance-management-system"
];

async function main(): Promise<void> {
  const assetDir = resolve(ROOT, "assets");
  const files = await readdir(assetDir);
  const svgFiles = files.filter((file) => file.endsWith(".svg")).sort();
  const expected = [...EXPECTED_SVGS].sort();
  if (JSON.stringify(svgFiles) !== JSON.stringify(expected)) {
    throw new Error("Expected eleven SVG assets; found: " + svgFiles.join(", "));
  }
  for (const file of EXPECTED_SVGS) {
    const content = await readFile(resolve(assetDir, file), "utf8");
    const validation = XMLValidator.validate(content);
    if (validation !== true) {
      throw new Error(file + " is invalid XML: " + JSON.stringify(validation));
    }
    if (file === "linkedin.svg") continue;
    if (!content.includes("prefers-reduced-motion:reduce") ||
        !content.includes("@keyframes") || content.includes("fonts.googleapis.com")) {
      throw new Error(file + " is missing animation accessibility or uses a remote font.");
    }
    const viewBox = content.match(/viewBox="0 0 (\d+) (\d+)"/);
    if (!viewBox || Number(viewBox[1]) > 860 || Number(viewBox[2]) < 60) {
      throw new Error(file + " has an unexpected canvas size.");
    }
  }

  const readme = await readFile(resolve(ROOT, "README.md"), "utf8");
  const imagePaths = [...readme.matchAll(/<img\s+src="\.\/assets\/([^"]+)"/g)]
    .map((match) => match[1]);
  for (const imagePath of imagePaths) {
    if (!EXPECTED_SVGS.includes(imagePath)) throw new Error("Unexpected README SVG path: " + imagePath);
    await readFile(resolve(assetDir, imagePath));
  }
  if (imagePaths.length !== 11) throw new Error("README must use all eleven SVG assets.");
  for (const link of EXPECTED_LINKS) {
    if (!readme.includes(link)) throw new Error("README is missing project link: " + link);
  }
  if (!readme.includes("mailto:somaroyy97@gmail.com")) {
    throw new Error("README is missing the supplied contact email.");
  }

  const dataset = JSON.parse(
    await readFile(resolve(ROOT, "data", "contributions.json"), "utf8")
  ) as ContributionDataset;
  const calculatedTotal = dataset.days.reduce((sum, day) => sum + day.count, 0);
  if (dataset.username !== "somaroyy97-spec" ||
      dataset.days.length < 300 ||
      dataset.totalContributions !== calculatedTotal) {
    throw new Error("Contribution data did not pass the identity, coverage, and total checks.");
  }
  const suppliedAvatar = await sharp(await readFile(resolve(assetDir, "avatar.png"))).metadata();
  if (suppliedAvatar.format !== "png" || !suppliedAvatar.width || !suppliedAvatar.height) {
    throw new Error("Supplied avatar is not a valid PNG image.");
  }
  const hero = await readFile(resolve(assetDir, "hero.svg"), "utf8");
  if (!hero.includes('data:image/jpeg;base64,')) {
    throw new Error("Generated hero does not embed the supplied avatar image.");
  }
  const cachedAvatar = await sharp(await readFile(resolve(ROOT, "data", "avatar.png"))).metadata();
  if (cachedAvatar.format !== "png" || !cachedAvatar.width || !cachedAvatar.height) {
    throw new Error("Cached GitHub avatar is not a valid PNG.");
  }
  console.log("Validated eleven SVG files, README links, project URLs, real contribution totals, and both avatar images.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
