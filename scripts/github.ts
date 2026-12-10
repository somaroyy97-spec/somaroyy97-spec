import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";
import { parseContributionPage, parseGraphqlDays } from "./contributions.js";
import type { ContributionDataset } from "./types.js";

const USERNAME = "somaroyy97-spec";
const ROOT = process.cwd();
const DATA_DIR = resolve(ROOT, "data");
const CONTRIBUTIONS_PATH = resolve(DATA_DIR, "contributions.json");
const AVATAR_PATH = resolve(DATA_DIR, "avatar.png");

async function writeAtomic(path: string, contents: string | Buffer): Promise<void> {
  const temporary = path + ".tmp";
  await writeFile(temporary, contents);
  await rename(temporary, path);
}

async function fetchProfileAvatar(): Promise<void> {
  const response = await fetch("https://api.github.com/users/" + USERNAME, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "Soma-Roy-profile-generator" },
    signal: AbortSignal.timeout(20_000)
  });
  if (!response.ok) throw new Error("GitHub profile API returned HTTP " + response.status);
  const profile = await response.json() as { login?: string; avatar_url?: string };
  if (profile.login?.toLowerCase() !== USERNAME || !profile.avatar_url) {
    throw new Error("GitHub profile API returned an unexpected account");
  }
  const imageResponse = await fetch(profile.avatar_url, {
    headers: { "User-Agent": "Soma-Roy-profile-generator" },
    signal: AbortSignal.timeout(20_000)
  });
  if (!imageResponse.ok) throw new Error("GitHub avatar request returned HTTP " + imageResponse.status);
  const image = Buffer.from(await imageResponse.arrayBuffer());
  if (image.length < 100 || image.length > 5_000_000) throw new Error("GitHub avatar size is outside the expected range");
  const png = await sharp(image).png().toBuffer();
  await writeAtomic(AVATAR_PATH, png);
  console.log("Avatar refreshed from the verified GitHub user profile.");
}

async function fetchPublicCalendar(): Promise<ContributionDataset> {
  const response = await fetch("https://github.com/users/" + USERNAME + "/contributions", {
    headers: { Accept: "text/html", "User-Agent": "Soma-Roy-profile-generator" },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error("GitHub contributions page returned HTTP " + response.status);
  return parseContributionPage(await response.text(), USERNAME);
}

async function fetchGraphqlCalendar(fallback: ContributionDataset): Promise<ContributionDataset | null> {
  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (!token) return null;
  const query = "query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}";
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      "User-Agent": "Soma-Roy-profile-generator"
    },
    body: JSON.stringify({
      query,
      variables: {
        login: USERNAME,
        from: fallback.period.from + "T00:00:00Z",
        to: fallback.period.to + "T23:59:59Z"
      }
    }),
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) {
    console.warn("GraphQL was unavailable; keeping the public calendar data.");
    return null;
  }
  const result = parseGraphqlDays(await response.json(), USERNAME);
  if (!result || result.period.from !== fallback.period.from ||
      result.period.to !== fallback.period.to || result.days.length !== fallback.days.length) {
    console.warn("GraphQL dates did not match the public calendar; keeping the public calendar data.");
    return null;
  }
  return result;
}

async function readCachedContributions(): Promise<ContributionDataset | null> {
  try {
    return JSON.parse(await readFile(CONTRIBUTIONS_PATH, "utf8")) as ContributionDataset;
  } catch {
    return null;
  }
}

async function readAvatarCache(): Promise<boolean> {
  try {
    const image = await readFile(AVATAR_PATH);
    await sharp(image).metadata();
    return image.length > 100;
  } catch {
    return false;
  }
}

export async function refreshGitHubData(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    await fetchProfileAvatar();
  } catch (error) {
    if (!(await readAvatarCache())) throw error;
    console.warn("Avatar refresh failed; preserving the existing verified avatar.");
  }

  let dataset = await readCachedContributions();
  try {
    const publicCalendar = await fetchPublicCalendar();
    dataset = await fetchGraphqlCalendar(publicCalendar) ?? publicCalendar;
  } catch (error) {
    if (!dataset) throw error;
    console.warn("Contribution refresh failed; preserving the last verified data.");
  }
  if (!dataset || dataset.username.toLowerCase() !== USERNAME) {
    throw new Error("No valid cached contribution data is available.");
  }
  await writeAtomic(CONTRIBUTIONS_PATH, JSON.stringify(dataset, null, 2) + "\n");
  console.log("Contribution source: " + dataset.source + " (" + dataset.days.length + " days).");
}

export { USERNAME };
