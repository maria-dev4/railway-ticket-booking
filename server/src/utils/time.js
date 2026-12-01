const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function todayInDhaka() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

export function departureDate(date, time) {
  if (!isValidDateString(date) || !TIME_PATTERN.test(time)) {
    return null;
  }

  const value = new Date(`${date}T${time}:00+06:00`);
  return Number.isNaN(value.getTime()) ? null : value;
}

export function isDepartureInFuture(date, time) {
  const departure = departureDate(date, time);
  return Boolean(departure && departure.getTime() > Date.now());
}

export function minutesBetween(start, end) {
  if (!TIME_PATTERN.test(start) || !TIME_PATTERN.test(end)) {
    return 0;
  }

  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  let minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);

  if (minutes < 0) {
    minutes += 24 * 60;
  }

  return minutes;
}

export function formatDuration(minutes) {
  if (!minutes) {
    return "0m";
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) {
    return `${remaining}m`;
  }

  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}
