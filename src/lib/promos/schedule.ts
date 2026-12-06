/**
 * Weekly promo schedule: whether a promo shows, which event it names, and the
 * date copy. Pure and dependency-free (no `@/` imports, no Intl) so it runs
 * under `node --test` and renders identically on the server and in the
 * browser. Intl month names can differ between Node's ICU and a browser,
 * which would be a hydration mismatch.
 *
 * Africa/Lagos is UTC+1 all year (no daylight saving), so a fixed offset is
 * exact, not an approximation.
 */

export interface PromoSchedule {
  enabled: boolean;
  /** ISO datetime with offset. Hidden before this. */
  showFrom: string;
  /** ISO datetime with offset, or null to run until disabled. */
  showUntil: string | null;
  /** YYYY-MM-DD, a Friday. The series repeats every 7 days from here. */
  firstEventDate: string;
  /** YYYY-MM-DD event dates that don't go ahead. */
  skipDates: readonly string[];
}

export interface PromoDates {
  /** YYYY-MM-DD of the event the banners name. */
  eventDate: string;
  /** True until the first edition that goes ahead is over. */
  beforeFirstEdition: boolean;
  /** "Every Friday from 18 December" / "Every Friday · Next: Friday 25 December" */
  long: string;
  /** "Every Friday from 18 Dec" / "Every Friday · Next: 25 Dec" (mobile eyebrow) */
  short: string;
  /** "18 Dec": the first edition, for the VIP card. */
  firstShort: string;
}

const DAY_MS = 86_400_000;
/** Search horizon for the next event: ten years of Fridays. */
const MAX_WEEKS = 520;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function parts(date: string): [number, number, number] {
  const [y, m, d] = date.split("-").map(Number);
  return [y, m - 1, d];
}

/** Calendar arithmetic on a YYYY-MM-DD date, in UTC so no local zone leaks in. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = parts(date);
  return new Date(Date.UTC(y, m, d + days)).toISOString().slice(0, 10);
}

/**
 * The instant an event date stops being "upcoming": 06:00 WAT the next
 * morning (the party runs till dawn). 06:00 at UTC+1 is 05:00 UTC.
 */
export function eventRolloverMs(date: string): number {
  const [y, m, d] = parts(date);
  return Date.UTC(y, m, d + 1, 5);
}

/** First date of the series that goes ahead (not in skipDates), or null. */
function firstEdition(s: PromoSchedule): string | null {
  const skip = new Set(s.skipDates);
  let date = s.firstEventDate;
  for (let i = 0; i < MAX_WEEKS; i++, date = addDays(date, 7)) {
    if (!skip.has(date)) return date;
  }
  return null;
}

/**
 * The event the banners should name at `now`: the first Friday on or after
 * firstEventDate that isn't skipped and hasn't rolled over yet. Null when
 * every candidate is skipped or past showUntil.
 */
export function nextEventDate(s: PromoSchedule, now: Date): string | null {
  const skip = new Set(s.skipDates);
  const t = now.getTime();
  const until = s.showUntil ? Date.parse(s.showUntil) : Infinity;
  let date = s.firstEventDate;
  for (let i = 0; i < MAX_WEEKS; i++, date = addDays(date, 7)) {
    if (skip.has(date) || eventRolloverMs(date) <= t) continue;
    // Never advertise an event that starts after the series has ended.
    return eventRolloverMs(date) - DAY_MS <= until ? date : null;
  }
  return null;
}

/**
 * Whether the promo renders at all. `envEnabled` is the build-time env
 * switch, passed in rather than read here so this stays testable.
 */
export function isPromoVisible(s: PromoSchedule, now: Date, envEnabled = true): boolean {
  if (!s.enabled || !envEnabled) return false;
  const t = now.getTime();
  if (t < Date.parse(s.showFrom)) return false;
  if (s.showUntil && t >= Date.parse(s.showUntil)) return false;
  return nextEventDate(s, now) !== null;
}

/** "Friday 25 December" */
export function formatWeekdayDayMonth(date: string): string {
  const [y, m, d] = parts(date);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m]}`;
}

/** "18 December" */
export function formatDayMonth(date: string): string {
  const [, m, d] = parts(date);
  return `${d} ${MONTHS[m]}`;
}

/** "18 Dec" */
export function formatDayMonthShort(date: string): string {
  const [, m, d] = parts(date);
  return `${d} ${MONTHS[m].slice(0, 3)}`;
}

/** Visibility plus every date string the banners need, or null when hidden. */
export function promoDates(s: PromoSchedule, now: Date, envEnabled = true): PromoDates | null {
  if (!isPromoVisible(s, now, envEnabled)) return null;
  const eventDate = nextEventDate(s, now);
  const first = firstEdition(s);
  if (!eventDate || !first) return null;
  const beforeFirstEdition = eventDate === first;
  return {
    eventDate,
    beforeFirstEdition,
    long: beforeFirstEdition
      ? `Every Friday from ${formatDayMonth(first)}`
      : `Every Friday · Next: ${formatWeekdayDayMonth(eventDate)}`,
    short: beforeFirstEdition
      ? `Every Friday from ${formatDayMonthShort(first)}`
      : `Every Friday · Next: ${formatDayMonthShort(eventDate)}`,
    firstShort: formatDayMonthShort(first),
  };
}
