// Release moment of the next book: 1 January 2027, 8:00 AM India time.
export const RELEASE_AT = new Date("2027-01-01T08:00:00+05:30");
export const RELEASE_LABEL = "1 January 2027 · 8:00 AM IST";

/** "1 January 2027 · 8:00 AM IST" for a release date set in the admin. */
export function releaseLabel(at?: string | Date | null) {
  if (!at) return RELEASE_LABEL;
  const d = new Date(at);
  const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })
    .format(d)
    .toUpperCase();
  return `${day} · ${time} IST`;
}

/** The release moment in Tamil, e.g. "1 ஜனவரி 2027, காலை 8:00 மணி (IST)". */
export function releaseLabelTa(at?: string | Date | null) {
  const d = at ? new Date(at) : RELEASE_AT;
  const tz = { timeZone: "Asia/Kolkata" } as const;
  const day = Number(new Intl.DateTimeFormat("en-IN", { ...tz, day: "numeric" }).format(d));
  const month = new Intl.DateTimeFormat("ta-IN", { ...tz, month: "long" }).format(d);
  const year = new Intl.DateTimeFormat("en-IN", { ...tz, year: "numeric" }).format(d);
  const [h, m] = new Intl.DateTimeFormat("en-GB", { ...tz, hour: "2-digit", minute: "2-digit", hour12: false })
    .format(d)
    .split(":")
    .map(Number);
  const part = h < 12 ? "காலை" : h < 16 ? "மதியம்" : h < 19 ? "மாலை" : "இரவு";
  const h12 = h % 12 || 12;
  return `${day} ${month} ${year}, ${part} ${h12}:${String(m).padStart(2, "0")} மணி (IST)`;
}
