import type { ISODate } from "./types";

/** Dates are plain YYYY-MM-DD strings; arithmetic is done in UTC so no timezone can shift a day. */
const DAY = 86_400_000;
const toUTC = (d: ISODate) => Date.parse(`${d}T00:00:00Z`);
const toISO = (ms: number): ISODate => new Date(ms).toISOString().slice(0, 10);

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Today in the clinic's timezone, whatever the device is set to. */
export const today = (): ISODate =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const nowTime = () =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());

export const addDays = (d: ISODate, n: number) => toISO(toUTC(d) + n * DAY);
export const diffDays = (a: ISODate, b: ISODate) => Math.round((toUTC(a) - toUTC(b)) / DAY);
export const weekday = (d: ISODate) => new Date(toUTC(d)).getUTCDay();
export const startOfMonth = (d: ISODate) => `${d.slice(0, 7)}-01`;
export const addMonths = (d: ISODate, n: number): ISODate => {
  const [y, m, day] = d.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return toISO(Date.UTC(y, m - 1 + n, Math.min(day, last)));
};
export const endOfMonth = (d: ISODate) => addDays(addMonths(startOfMonth(d), 1), -1);
/** Weeks run Monday to Sunday. */
export const startOfWeek = (d: ISODate) => addDays(d, -((weekday(d) + 6) % 7));
/** Indian financial year starts on 1 April. */
export const startOfFY = (d: ISODate) => {
  const y = Number(d.slice(0, 4));
  return Number(d.slice(5, 7)) >= 4 ? `${y}-04-01` : `${y - 1}-04-01`;
};

export const fmtDate = (d?: ISODate) => (d ? d.split("-").reverse().join("/") : "–");
export const fmtDay = (d: ISODate) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)}`;
export const fmtLong = (d: ISODate) =>
  `${WEEKDAYS[weekday(d)]}, ${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
export const fmtMonth = (d: ISODate) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
export const parseDMY = (s: string): ISODate | null => {
  const m = s.trim().match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const ms = toUTC(iso);
  return !Number.isNaN(ms) && toISO(ms) === iso ? iso : null;
};
export const relativeDay = (d: ISODate, base = today()) => {
  const n = diffDays(d, base);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
};

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const fmtTime = (t: string) => {
  const h = Number(t.slice(0, 2));
  return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};
export const ageOn = (dob: ISODate, on = today()) =>
  Number(on.slice(0, 4)) - Number(dob.slice(0, 4)) - (on.slice(5) < dob.slice(5) ? 1 : 0);
export const range = (from: ISODate, to: ISODate) =>
  Array.from({ length: Math.max(0, diffDays(to, from) + 1) }, (_, i) => addDays(from, i));
