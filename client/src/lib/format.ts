const numberFormat = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0
});

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric"
});

const shortDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric"
});

export function formatCurrency(value: number): string {
  return `\u09F3${numberFormat.format(Math.round(value || 0))}`;
}

export function formatDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

export function formatShortDate(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : shortDateFormat.format(date);
}

export function formatTime(value?: string): string {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return "--:--";
  }

  const [hours, minutes] = value.split(":").map(Number);
  const hour = hours % 12 || 12;
  const suffix = hours < 12 ? "AM" : "PM";

  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes < 1) {
    return "0m";
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  if (!hours) {
    return `${remaining}m`;
  }

  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}

export function formatCountdown(totalSeconds: number | null): string {
  if (totalSeconds === null) {
    return "--:--";
  }

  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(rest)}`
    : `${pad(minutes)}:${pad(rest)}`;
}

export function todayInDhaka(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function seatCoach(seat: string): string {
  return seat.split("-")[0] ?? "";
}

export function bookingStatusLabel(status: string): string {
  return status === "cancelled" ? "Cancelled" : "Confirmed";
}

export function bookingStatusVariant(status: string): string {
  return status === "cancelled"
    ? "text-rose-600 border-rose-100 bg-rose-50"
    : "text-emerald-600 border-emerald-100 bg-emerald-50";
}
