// lib/schedule.ts

export const SCHEDULE_START = new Date(2026, 11, 20); // 20/12/2026
export const SCHEDULE_END = new Date(2026, 11, 30);   // 30/12/2026

export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 19;
export const SLOT_MINUTES = 30;

export function getAvailableDates(): Date[] {
  const dates: Date[] = [];
  const current = new Date(SCHEDULE_START);
  while (current <= SCHEDULE_END) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

export function getAvailableTimes(): string[] {
  const times: string[] = [];
  const totalMinutes = (CLOSE_HOUR - OPEN_HOUR) * 60;
  for (let m = 0; m <= totalMinutes; m += SLOT_MINUTES) {
    const hour = OPEN_HOUR + Math.floor(m / 60);
    const minute = m % 60;
    times.push(
      `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
    );
  }
  return times;
}

export function formatDateBR(date: Date): string {
  return date.toLocaleDateString("pt-BR");
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateISO(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function isDateAllowed(iso: string): boolean {
  if (!iso) return false;
  const date = parseDateISO(iso);
  const start = new Date(2026, 11, 20);
  const end = new Date(2026, 11, 30, 23, 59, 59);
  return date >= start && date <= end;
}

export function isTimeAllowed(time: string): boolean {
  if (!time) return false;
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return false;
  if (h < OPEN_HOUR || h > CLOSE_HOUR) return false;
  if (m !== 0 && m !== 30) return false;
  if (h === CLOSE_HOUR && m > 0) return false;
  return true;
}