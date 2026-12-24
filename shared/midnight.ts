function localParts(ms: number, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(ms);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute"), second: get("second") };
}

/**
 * The instant it becomes 25 December where the tree's owner lives.
 * From the 25th to the 31st that is this year's (already past, so gifts open
 * right away); any other day it is the next one coming up.
 * Throws a RangeError for an unknown time zone.
 */
export function christmasMidnight(now: number, tz: string): number {
  const { year } = localParts(now, tz);
  const wanted = Date.UTC(year, 11, 25);
  let t = wanted;
  for (let i = 0; i < 2; i++) {
    const p = localParts(t, tz);
    t += wanted - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }
  return t;
}
