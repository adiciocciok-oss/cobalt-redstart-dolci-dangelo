import { adminReady, isAdmin } from '../lib/admin.js';
import { isSameSite, readJsonBody } from '../lib/request.js';
import { readOpeningSchedule, storeReady, writeOpeningSchedule } from '../lib/settings-store.js';

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function validSchedule(schedule) {
  const { hours, closures } = schedule ?? {};
  return (
    hours && Object.keys(hours).length === 7 &&
    Array.from({ length: 7 }, (_, index) => hours[index]).every((day) =>
      typeof day?.closed === 'boolean' && Array.isArray(day.windows) && day.windows.length <= 8 &&
      day.windows.every((window) => window &&
        (window.from === '' || timePattern.test(window.from)) &&
        (window.to === '' || timePattern.test(window.to))),
    ) &&
    Array.isArray(closures) && closures.length <= 365 &&
    closures.every((entry) => entry && typeof entry.id === 'string' && typeof entry.label === 'string' &&
      entry.label.length <= 200 && datePattern.test(entry.from) && datePattern.test(entry.to) && entry.from <= entry.to)
  );
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  if (req.method === 'POST' && (!isSameSite(req) || !adminReady() || !isAdmin(req))) {
    return res.status(403).json({ error: 'forbidden' });
  }
  if (!storeReady()) return res.status(503).json({ error: 'store_not_configured' });
  try {
    if (req.method === 'GET') return res.status(200).json({ schedule: await readOpeningSchedule() });
    const body = readJsonBody(req);
    if (!validSchedule(body)) return res.status(400).json({ error: 'invalid_schedule' });
    await writeOpeningSchedule({ hours: body.hours, closures: body.closures });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ error: 'store_error' });
  }
}
