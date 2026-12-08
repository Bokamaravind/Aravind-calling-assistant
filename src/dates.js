const config = require('../config');

const TZ = config.TIMEZONE;
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

const pad = (n) => String(n).padStart(2, '0');

// Today's date in YYYY-MM-DD in your timezone
function todayStr() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ });
}

function isValidISO(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function weekdayOf(dateStr) {
  return new Date(dateStr + 'T00:00:00Z').getUTCDay();
}

const monthIndex = (name) => MONTHS.findIndex((m) => name.length >= 3 && m.startsWith(name));

// Understands: 2026-12-08, today, tomorrow, monday, next monday, 8 december, december 8, 8th dec 2026
function resolveDate(input) {
  if (!input) return null;
  const s = String(input).trim().toLowerCase().replace(/,/g, '');
  const today = todayStr();

  if (isValidISO(s)) return s;
  if (s === 'today') return today;
  if (s === 'tomorrow') return addDays(today, 1);
  if (s === 'day after tomorrow') return addDays(today, 2);

  const wd = s.match(/^(this\s+|next\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/);
  if (wd) {
    const target = WEEKDAYS.indexOf(wd[2]);
    let diff = (target - weekdayOf(today) + 7) % 7;
    if (diff === 0 && wd[1] && wd[1].startsWith('next')) diff = 7;
    return addDays(today, diff);
  }

  let day, mon, year;
  let m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]+)(?:\s+(\d{4}))?$/);
  if (m) {
    day = +m[1]; mon = monthIndex(m[2]); year = m[3] ? +m[3] : null;
  } else {
    m = s.match(/^([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?$/);
    if (m) { mon = monthIndex(m[1]); day = +m[2]; year = m[3] ? +m[3] : null; }
  }
  if (m && mon >= 0) {
    const thisYear = +today.slice(0, 4);
    let candidate = `${year || thisYear}-${pad(mon + 1)}-${pad(day)}`;
    if (!isValidISO(candidate)) return null;
    if (!year && candidate < today) candidate = `${thisYear + 1}-${pad(mon + 1)}-${pad(day)}`;
    return isValidISO(candidate) ? candidate : null;
  }
  return null;
}

// "10", "10:30", "2pm", "2:30 pm", "14:00"  ->  "HH:MM"
function parseTime(input) {
  const m = String(input || '').trim().toLowerCase().replace(/\./g, '').match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  if (m[3] === 'pm' && h < 12) h += 12;
  if (m[3] === 'am' && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fromMin = (t) => `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;

function speakTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return m ? `${h12}:${pad(m)} ${ap}` : `${h12} ${ap}`;
}

function speakDate(dateStr) {
  return new Date(dateStr + 'T00:00:00Z').toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  });
}

// Convert "date + time in YOUR timezone" into a real moment in time (UTC Date object)
function tzOffsetMs(utcMs, tz) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(dtf.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - utcMs;
}

function zonedTimeToUtc(dateStr, hhmm) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  return new Date(guess - tzOffsetMs(guess, TZ));
}

module.exports = {
  TZ, todayStr, addDays, weekdayOf, resolveDate, parseTime,
  toMin, fromMin, speakTime, speakDate, zonedTimeToUtc,
};
