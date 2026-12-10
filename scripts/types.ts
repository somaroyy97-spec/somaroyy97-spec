export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface ContributionDataset {
  username: string;
  source: string;
  fetchedAt: string;
  period: { from: string; to: string };
  totalContributions: number;
  days: ContributionDay[];
}

export interface MonthSummary {
  key: string;
  label: string;
  contributions: number;
}

export interface ActivitySummary {
  total: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  busiestDay: ContributionDay | null;
  months: MonthSummary[];
  peakMonth: string | null;
}
