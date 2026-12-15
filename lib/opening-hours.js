const open = (from, to) => ({ closed: false, windows: [{ from, to }] });
const closed = { closed: true, windows: [] };

export const defaultHours = {
  0: open('08:00', '13:00'),
  1: open('07:30', '13:00'),
  2: open('07:30', '19:30'),
  3: open('07:30', '19:30'),
  4: open('07:30', '19:30'),
  5: open('07:30', '19:30'),
  6: open('07:30', '19:30'),
};

export const specialHours = {
  '2026-12-20': open('07:00', '13:00'),
  '2026-12-21': open('07:00', '13:00'),
  '2026-12-24': open('07:00', '13:00'),
  '2026-12-25': closed,
  '2026-12-26': closed,
  '2026-12-27': closed,
  '2026-12-31': open('07:30', '13:00'),
  '2027-01-01': closed,
};

export function openingHoursFor(date, hours, closures) {
  if (Object.hasOwn(specialHours, date)) return specialHours[date];
  if (closures.some(({ from, to }) => date >= from && date <= to)) return closed;
  const day = hours[new Date(`${date}T12:00:00Z`).getUTCDay()];
  if (!day || day.closed) return closed;
  const windows = day.windows.filter(({ from, to }) => from && to && from < to);
  return windows.length ? { closed: false, windows } : closed;
}

export const openingHoursLabel = ({ windows }) =>
  windows.map(({ from, to }) => `${from} – ${to}`).join(' · ');
