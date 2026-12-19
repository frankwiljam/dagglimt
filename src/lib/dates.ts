export const dateIso = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const plusDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const dateObj = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
export const weekdays = [
  "söndag",
  "måndag",
  "tisdag",
  "onsdag",
  "torsdag",
  "fredag",
  "lördag",
];
export const months = [
  "januari",
  "februari",
  "mars",
  "april",
  "maj",
  "juni",
  "juli",
  "augusti",
  "september",
  "oktober",
  "november",
  "december",
];
export const formatLong = (s: string) => {
  const d = dateObj(s);
  return `${weekdays[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
};
export const formatShort = (s: string) => {
  const d = dateObj(s);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.`;
};

export function isoWeekNumber(date: string): number {
  // The Thursday determines the ISO week-year. UTC avoids daylight-saving shifts.
  const thursday = new Date(`${date}T00:00:00Z`);
  const weekday = thursday.getUTCDay() || 7;
  thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday);
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return Math.ceil(((thursday.getTime() - yearStart) / 86400000 + 1) / 7);
}

export function currentAge(birthDate: string, today: string): number | null {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(birthDate) ||
    birthDate > today ||
    birthDate < "0001-01-01"
  ) {
    return null;
  }
  const parsed = new Date(birthDate + "T12:00:00Z");
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== birthDate
  ) {
    return null;
  }
  const year = Number(today.slice(0, 4));
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const day = birthDate.slice(5);
  const anniversary = day === "02-29" && !leap ? "02-28" : day;
  return year - Number(birthDate.slice(0, 4)) - (today.slice(5) < anniversary ? 1 : 0);
}
