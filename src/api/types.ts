/** Shapes returned by the Bible App API (see the backend's *.types.ts files). */

export type Role = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  /** Reading reminders at 6 AM and 9 PM (Nigeria time), Monday to Saturday, until the day is ticked off. */
  remindersEnabled: boolean;
  createdAt: string;
  /**
   * When they accepted the BBRC Rules of Engagement. null for members who joined before the rules: the app asks them
   * to accept before carrying on. Missing (undefined) on a user saved by an older app version until /me answers.
   */
  rulesAcceptedAt?: string | null;
}

/** A user as shown on the admin's member list. */
export interface AdminUser extends User {
  active: boolean;
  /** null while the account is active. */
  deactivatedAt: string | null;
  deactivationReason: string | null;
}

export type UserStatusFilter = 'active' | 'deactivated' | 'all';

/** A deleted account that can still be restored, on the admin's Deleted accounts list. */
export interface DeletedUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  /** Who deleted it: the member themselves, or an admin. */
  requestedBy: 'user' | 'admin';
  /** The admin's id when requestedBy is 'admin'. */
  deletedBy: string | null;
  deletionReason: string | null;
  deletedAt: string;
  /** Erased for good after this; it can't be restored then. */
  purgeAfter: string;
  checkInCount: number;
}

/** Returned when the signed-in user deletes their own account. */
export interface AccountDeletion {
  deletedAt: string;
  /** Erased for good after this. */
  purgeAfter: string;
}

export interface SignInResult {
  token: string;
  user: User;
}

export interface MessageResult {
  message: string;
}

export type DayName = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

/**
 * read        - checked in
 * pending     - today, has a reading, not checked in yet
 * missed      - past day with a reading, not checked in
 * upcoming    - future day
 * no_reading  - today or a past day with nothing scheduled
 */
export type DayStatus = 'read' | 'pending' | 'missed' | 'upcoming' | 'no_reading';

export interface MyDay {
  date: string;
  day: DayName;
  /** null when the admin hasn't set this day's reading yet */
  passage: string | null;
  notes: string | null;
  status: DayStatus;
  /** True only for today when there is a reading. */
  canToggle: boolean;
}

/** A week (Monday to Saturday) with the signed-in user's status for each day. Dates are 'YYYY-MM-DD'. */
export interface MyWeek {
  /** Today in Nigeria time, decided by the server. */
  today: string;
  weekStart: string;
  weekEnd: string;
  daysRead: number;
  streak: number;
  days: MyDay[];
}

export interface TodayCheckIn {
  date: string;
  checkedIn: boolean;
  streak: number;
}

/** One day of a week's schedule. passage is null if the admin hasn't set it yet. */
export interface Day {
  date: string;
  day: DayName;
  passage: string | null;
  notes: string | null;
}

export interface Week {
  weekStart: string;
  weekEnd: string;
  days: Day[];
}

export interface WeekSummary {
  weekStart: string;
  weekEnd: string;
  daysScheduled: number;
}

export interface ReportUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Whether the account is active now (someone deactivated mid-week still appears for that week). */
  active: boolean;
  daysRead: number;
  checkedInDates: string[];
}

export interface ReportFilters {
  minDays?: number;
  maxDays?: number;
}

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  /** Days with a reading this week (normally 6). */
  daysScheduled: number;
  /** Totals over everyone, before filters. */
  summary: { totalUsers: number; readEveryDay: number; averageDaysRead: number };
  filters: { minDays: number | null; maxDays: number | null };
  /** Most days read first, then by name. */
  users: ReportUser[];
}

export type SaveWeekInput = Record<DayName, { passage: string; notes?: string }>;

/** A link to one of the club's community groups (e.g. WhatsApp). Managed on the server so it can change without an app update. */
export interface CommunityLink {
  id: string;
  /** e.g. 'whatsapp' or 'telegram'. Only used to pick an icon; unknown platforms get a generic one. */
  platform: string;
  title: string;
  description: string;
  buttonLabel: string;
  url: string;
}

/** One chapter (or verses within one chapter) of the day's reading. */
export interface PassageChapter {
  /** YouVersion passage id, e.g. 'GEN.16' or 'JHN.3.1-21' */
  id: string;
  /** e.g. 'Genesis 16' */
  reference: string;
  /** YouVersion Bible HTML (verse numbers, headings). Styled with YouVersion's bible.css. */
  html: string;
}

/** A day's reading in full, from GET /passages/today or /passages/week. */
export interface DayPassage {
  date: string;
  /** The reading as the admin entered it, e.g. 'Genesis 16-18' */
  passage: string;
  notes: string | null;
  version: {
    id: number;
    /** e.g. 'NIV' */
    abbreviation: string;
    title: string;
    /** Must always be shown with the text (publisher's licence). */
    copyright: string;
  };
  /** In reading order. */
  chapters: PassageChapter[];
  fetchedAt: string;
}

/** A reading week's text, from GET /passages/week (Mon–Sat: this week; Sunday: the coming week). */
export interface WeekPassages {
  weekStart: string;
  /** Scheduled days whose text loaded, in date order. */
  passages: DayPassage[];
  /** Scheduled days whose text couldn't be loaded right now; use GET /passages/today on the day. */
  unavailable: { date: string; passage: string; error: string }[];
}

/**
 * An admin rule for which email domains may register. 'block' bans the domain and its subdomains;
 * 'allow' overrides the built-in disposable-email list. The most specific rule wins.
 */
export interface EmailDomainRule {
  domain: string;
  action: 'block' | 'allow';
  reason: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Whether an email or domain would be allowed to register, and why. */
export interface EmailDomainCheck {
  domain: string;
  blocked: boolean;
  /** null when no list or rule matched, i.e. allowed by default. */
  source: 'admin_block' | 'admin_allow' | 'disposable_list' | null;
  /** The domain that matched, e.g. 'mailinator.com' for 'x.mailinator.com'. */
  matched: string | null;
}
