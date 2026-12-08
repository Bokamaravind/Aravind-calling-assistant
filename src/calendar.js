const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const config = require('../config');
const d = require('./dates');

const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID;
let client;

function loadCredentials() {
  if (process.env.GOOGLE_CREDENTIALS_JSON) {
    const c = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
    c.private_key = c.private_key.replace(/\\n/g, '\n');
    return c;
  }
  const file = path.resolve(__dirname, '..', process.env.GOOGLE_CREDENTIALS_FILE || 'google-credentials.json');
  if (!fs.existsSync(file)) {
    throw new Error(`Google key file not found at ${file}. Download it from Google Cloud and save it as google-credentials.json in the project folder.`);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function getCalendar() {
  if (!CALENDAR_ID) throw new Error('GOOGLE_CALENDAR_ID is missing in your .env file.');
  if (!client) {
    const auth = new google.auth.GoogleAuth({
      credentials: loadCredentials(),
      scopes: ['https://www.googleapis.com/auth/calendar'],
    });
    client = google.calendar({ version: 'v3', auth });
  }
  return client;
}

// Is this a day we can book? Returns { ok: true } or { ok: false, message }
function checkDay(dateStr) {
  const today = d.todayStr();
  if (dateStr < today) return { ok: false, message: 'That date is in the past. Ask the caller for a future date.' };
  if (dateStr > d.addDays(today, config.MAX_DAYS_AHEAD)) {
    return { ok: false, message: `Bookings are only possible up to ${config.MAX_DAYS_AHEAD} days ahead. Ask for an earlier date.` };
  }
  if (!config.WORKING_DAYS.includes(d.weekdayOf(dateStr))) {
    return { ok: false, message: `${config.OWNER_NAME} is not available on ${d.speakDate(dateStr)}. Offer another day.` };
  }
  return { ok: true };
}

// Busy periods on that day, straight from Google Calendar (real time)
async function getBusy(dateStr) {
  const cal = getCalendar();
  const timeMin = d.zonedTimeToUtc(dateStr, '00:00').toISOString();
  const timeMax = d.zonedTimeToUtc(d.addDays(dateStr, 1), '00:00').toISOString();
  const res = await cal.freebusy.query({
    requestBody: { timeMin, timeMax, timeZone: d.TZ, items: [{ id: CALENDAR_ID }] },
  });
  const entry = Object.values(res.data.calendars || {})[0];
  if (!entry) throw new Error('Google returned no calendar data.');
  if (entry.errors && entry.errors.length) {
    throw new Error(`Cannot read calendar "${CALENDAR_ID}": ${entry.errors[0].reason}. Did you share the calendar with the service account email?`);
  }
  return (entry.busy || []).map((b) => ({ start: new Date(b.start), end: new Date(b.end) }));
}

function slotWindow(dateStr, hhmm, minutes) {
  const start = d.zonedTimeToUtc(dateStr, hhmm);
  return { start, end: new Date(start.getTime() + minutes * 60000) };
}

const overlaps = (w, busy) => busy.some((b) => w.start < b.end && w.end > b.start);

// All free start times ("HH:MM") for a day
async function getFreeSlots(dateStr, durationMin) {
  const busy = await getBusy(dateStr);
  const minStart = new Date(Date.now() + config.MIN_NOTICE_MINUTES * 60000);
  const endM = d.toMin(config.WORKING_HOURS.end);
  const slots = [];
  for (let t = d.toMin(config.WORKING_HOURS.start); t + durationMin <= endM; t += config.SLOT_STEP_MINUTES) {
    const hhmm = d.fromMin(t);
    const w = slotWindow(dateStr, hhmm, durationMin);
    if (w.start < minStart) continue;
    if (overlaps(w, busy)) continue;
    slots.push(hhmm);
  }
  return slots;
}

// Look ahead for the next day that has free slots
async function findNextAvailable(fromDateStr, durationMin, days = 10) {
  for (let i = 1; i <= days; i++) {
    const dateStr = d.addDays(fromDateStr, i);
    if (!checkDay(dateStr).ok) continue;
    const slots = await getFreeSlots(dateStr, durationMin);
    if (slots.length) return { dateStr, slots };
  }
  return null;
}

// Makes sure two bookings never run at the exact same moment
let chain = Promise.resolve();
function withLock(fn) {
  const run = chain.then(() => fn());
  chain = run.catch(() => {});
  return run;
}

// Re-checks the slot is still free, then creates the Google Calendar event
function bookEvent({ dateStr, time, durationMin, title, description }) {
  return withLock(async () => {
    const cal = getCalendar();
    const endM = d.toMin(time) + durationMin;
    if (d.toMin(time) < d.toMin(config.WORKING_HOURS.start) || endM > d.toMin(config.WORKING_HOURS.end)) {
      return { ok: false, reason: 'outside_hours' };
    }
    const w = slotWindow(dateStr, time, durationMin);
    if (w.start < new Date(Date.now() + config.MIN_NOTICE_MINUTES * 60000)) {
      return { ok: false, reason: 'too_soon' };
    }
    const busy = await getBusy(dateStr);
    if (overlaps(w, busy)) return { ok: false, reason: 'taken' };

    const res = await cal.events.insert({
      calendarId: CALENDAR_ID,
      requestBody: {
        summary: title,
        description,
        start: { dateTime: w.start.toISOString(), timeZone: d.TZ },
        end: { dateTime: w.end.toISOString(), timeZone: d.TZ },
        reminders: { useDefault: true },
      },
    });
    return { ok: true, id: res.data.id, link: res.data.htmlLink };
  });
}

module.exports = { checkDay, getFreeSlots, findNextAvailable, bookEvent };
