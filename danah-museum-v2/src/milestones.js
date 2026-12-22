/**
 * Date & Milestone calculations for Danah's Museum Dashboard.
 * Pure client-side math — updates live every second with zero dependencies.
 */

export function parseLocalDate(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return null;
  const parts = isoStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function formatNiceDate(isoStr) {
  const dt = parseLocalDate(isoStr);
  if (!dt) return 'Set date';
  return dt.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortBirthday(isoStr) {
  const dt = parseLocalDate(isoStr);
  if (!dt) return 'Set date';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getDaysKnownStats(isoStr, now = new Date()) {
  const start = parseLocalDate(isoStr);
  if (!start) {
    return { valid: false, totalDays: 0, years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isFuture: false };
  }
  const diffMs = now.getTime() - start.getTime();
  const isFuture = diffMs < 0;
  const absMs = Math.abs(diffMs);

  const totalSeconds = Math.floor(absMs / 1000);
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const totalHours = Math.floor(totalMinutes / 60);
  const hours = totalHours % 24;
  const totalDays = Math.floor(totalHours / 24);

  // Calendar years / months / days breakdown
  let a = isFuture ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let b = isFuture ? new Date(start.getFullYear(), start.getMonth(), start.getDate()) : new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let years = b.getFullYear() - a.getFullYear();
  let months = b.getMonth() - a.getMonth();
  let days = b.getDate() - a.getDate();

  if (days < 0) {
    months--;
    const prevMonthLastDay = new Date(b.getFullYear(), b.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years--;
    months += 12;
  }

  return { valid: true, totalDays, years, months, days, hours, minutes, seconds, isFuture };
}

export function getBirthdayCountdown(isoStr, now = new Date()) {
  const dt = parseLocalDate(isoStr);
  if (!dt) return { valid: false, label: 'Set date', daysUntil: null, isToday: false };

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), dt.getMonth(), dt.getDate());

  if (next.getTime() === today.getTime()) {
    return { valid: true, label: 'Happy Birthday today! 🎉', daysUntil: 0, isToday: true, dateText: formatShortBirthday(isoStr) };
  }
  if (next.getTime() < today.getTime()) {
    next = new Date(now.getFullYear() + 1, dt.getMonth(), dt.getDate());
  }
  const daysUntil = Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return {
    valid: true,
    label: daysUntil === 1 ? 'Tomorrow!' : `In ${daysUntil} days`,
    daysUntil,
    isToday: false,
    dateText: formatShortBirthday(isoStr),
  };
}
