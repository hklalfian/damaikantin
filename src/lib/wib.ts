/**
 * Asia/Jakarta (WIB, UTC+7) helpers — pure functions, no server-only imports,
 * so this module can be used from both server components and client components.
 *
 * WIB has no daylight saving, so shifting the instant by +7h and reading the
 * UTC components gives the wall-clock time in Jakarta reliably.
 */
export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000

export interface WibParts {
  year: number
  month: number // 1-12
  day: number
  hours: number
  minutes: number
}

/** Wall-clock date/time of `date` in Asia/Jakarta. */
export function getWibParts(date: Date): WibParts {
  const shifted = new Date(date.getTime() + WIB_OFFSET_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
  }
}

/**
 * The calendar date (in WIB) of `date` represented as a UTC-midnight Date.
 * The Attendance.attendanceDate column stores a DATE whose value equals the
 * WIB calendar date — other attendance queries use the same encoding, so they
 * always agree regardless of the server/browser timezone.
 */
export function toWibDate(date: Date): Date {
  const { year, month, day } = getWibParts(date)
  return new Date(Date.UTC(year, month - 1, day))
}

/** Today's date in WIB, encoded as a UTC-midnight Date. */
export function wibToday(): Date {
  return toWibDate(new Date())
}

/** "HH:mm" formatted WIB time (24-hour) for a given instant. */
export function formatWibTime(date: Date): string {
  const { hours, minutes } = getWibParts(date)
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

/** "YYYY-MM-DD" string of the WIB calendar date. */
export function formatWibDate(date: Date): string {
  const { year, month, day } = getWibParts(date)
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

/**
 * Parse a "YYYY-MM-DD" input value (from <input type="date">) into the date
 * encoding used for DATE columns: a UTC-midnight instant whose calendar date
 * equals the WIB calendar date the user picked. Prisma serializes these to
 * Postgres by taking the UTC date component, so DATE rows round-trip exactly.
 */
export function parseWibDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new Error(`Invalid date string: ${value}`)
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
}

/** Shift a date by whole days without leaving UTC (immune to local TZ/DST). */
export function addUtcDays(date: Date, days: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days))
}
