export function atLocalHour(date: Date, hour: number, minute = 0): Date {
  const next = new Date(date);
  next.setHours(hour, minute, 0, 0);
  return next;
}

export function addLocalDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function nextSunday(now: Date): Date {
  const next = new Date(now);
  const daysUntilSunday = (7 - next.getDay()) % 7;
  if (daysUntilSunday === 0) return next;
  return addLocalDays(next, daysUntilSunday);
}
