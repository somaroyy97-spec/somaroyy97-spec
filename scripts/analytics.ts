import type { ActivitySummary, ContributionDataset } from "./types.js";

const dateOrdinal = (date: string): number => Date.parse(date + "T00:00:00Z") / 86_400_000;

function monthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month, 1)));
}

export function analyzeContributions(data: ContributionDataset, now = new Date()): ActivitySummary {
  const days = [...data.days].sort((a, b) => a.date.localeCompare(b.date));
  const activeDays = days.filter((day) => day.count > 0).length;
  let longestStreak = 0;
  let run = 0;
  let previousOrdinal: number | null = null;
  for (const day of days) {
    const ordinal = dateOrdinal(day.date);
    run = day.count > 0 ? (previousOrdinal === ordinal - 1 ? run + 1 : 1) : 0;
    longestStreak = Math.max(longestStreak, run);
    previousOrdinal = ordinal;
  }

  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  let currentStreak = 0;
  let index = days.length - 1;
  if (index >= 0) {
    const age = Math.round(today.getTime() / 86_400_000 - dateOrdinal(days[index].date));
    if (age > 1) {
      index = -1;
    } else if (days[index].count === 0) {
      index -= 1;
    }
  }
  while (index >= 0 && days[index].count > 0) {
    if (index < days.length - 1 &&
        dateOrdinal(days[index + 1].date) !== dateOrdinal(days[index].date) + 1) break;
    currentStreak += 1;
    index -= 1;
  }

  const monthly = new Map<string, number>();
  for (const day of days) {
    const key = day.date.slice(0, 7);
    monthly.set(key, (monthly.get(key) ?? 0) + day.count);
  }
  const months = [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, contributions]) => {
    const [yearText, monthText] = key.split("-");
    const year = Number(yearText);
    const month = Number(monthText) - 1;
    return {
      key,
      label: monthLabel(year, month).toUpperCase() + (year !== now.getUTCFullYear() ? " '" + yearText.slice(-2) : ""),
      contributions
    };
  });
  const busiestDay = days.reduce<(typeof days)[number] | null>(
    (best, day) => day.count > (best?.count ?? 0) ? day : best,
    null
  );
  const peakMonth = months.reduce<(typeof months)[number] | null>(
    (best, month) => month.contributions > (best?.contributions ?? 0) ? month : best,
    null
  );
  return {
    total: data.totalContributions,
    activeDays,
    currentStreak,
    longestStreak,
    busiestDay: busiestDay?.count ? busiestDay : null,
    months,
    peakMonth: peakMonth?.key ?? null
  };
}
