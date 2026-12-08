require('dotenv').config({ quiet: true });
const express = require('express');
const config = require('../config');
const d = require('./dates');
const cal = require('./calendar');

const app = express();
app.use(express.json({ limit: '5mb' }));

// ---------------- helpers ----------------
function cleanPhone(p) {
  if (!p) return null;
  const s = String(p).trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return (s.startsWith('+') ? '+' : '') + digits;
}

// pick up to n slots spread across the day (morning, midday, evening)
function pickSpread(slots, n = 4) {
  if (slots.length <= n) return slots;
  const out = [];
  for (let i = 0; i < n; i++) out.push(slots[Math.round((i * (slots.length - 1)) / (n - 1))]);
  return [...new Set(out)];
}

function slotsText(dateStr, slots) {
  const picked = pickSpread(slots, 4);
  return (
    `Free slots on ${d.speakDate(dateStr)} (${dateStr}): ${picked.map(d.speakTime).join(', ')}. ` +
    `Offer at most 3 of these to the caller. When booking use 24-hour times: ${picked.join(', ')}. ` +
    `If the caller asks for another time that day, you may try booking it.`
  );
}

// ---------------- tools ----------------
async function getAvailableSlots(args) {
  const dateStr = d.resolveDate(args.date);
  if (!dateStr) return 'I could not understand that date. Ask the caller for a clear date, like "next Monday" or "10 December".';

  const day = cal.checkDay(dateStr);
  if (!day.ok) return day.message;

  const slots = await cal.getFreeSlots(dateStr, config.APPOINTMENT_MINUTES);
  if (slots.length) return slotsText(dateStr, slots);

  const next = await cal.findNextAvailable(dateStr, config.APPOINTMENT_MINUTES);
  if (next) {
    return `No free slots on ${d.speakDate(dateStr)}. The next day with availability is ${slotsText(next.dateStr, next.slots)}`;
  }
  return `No free slots on ${d.speakDate(dateStr)} or in the next days. Apologise and say ${config.OWNER_NAME} will get back to them.`;
}

async function makeBooking({ kind, args, callerNumber }) {
  const name = (args.name || '').trim();
  if (!name) return "I still need the caller's name. Ask for it.";

  const dateStr = d.resolveDate(args.date);
  if (!dateStr) return 'I could not understand the date. Ask the caller for the day again.';
  const day = cal.checkDay(dateStr);
  if (!day.ok) return day.message;

  const time = d.parseTime(args.time);
  if (!time) return 'I could not understand the time. Ask the caller to choose one of the offered times again.';

  const phone = cleanPhone(args.phone) || callerNumber || 'not available';
  const isService = kind === 'service';
  const durationMin = isService ? config.SERVICE_CALL_MINUTES : config.APPOINTMENT_MINUTES;

  let title, description;
  if (isService) {
    const service = (args.service || 'Service enquiry').trim();
    title = `[SERVICE] ${service} - ${name}`;
    description = [
      'Type: Service booking',
      `Service: ${service}`,
      `Caller: ${name}`,
      `Phone: ${phone}`,
      `Details: ${args.details || 'not given'}`,
      'Booked by: AI phone assistant',
    ].join('\n');
  } else {
    title = `[APPOINTMENT] ${name}`;
    description = [
      'Type: Personal appointment',
      `Caller: ${name}`,
      `Phone: ${phone}`,
      `Reason: ${args.reason || 'not given'}`,
      'Booked by: AI phone assistant',
    ].join('\n');
  }

  const result = await cal.bookEvent({ dateStr, time, durationMin, title, description });

  if (result.ok) {
    return `Booked successfully: ${name} on ${d.speakDate(dateStr)} at ${d.speakTime(time)}. Confirm this to the caller and tell them ${config.OWNER_NAME} will speak with them then.`;
  }
  if (result.reason === 'outside_hours') {
    return `That time is outside working hours (${config.WORKING_HOURS.start} to ${config.WORKING_HOURS.end}). Offer a time within them.`;
  }
  if (result.reason === 'too_soon') {
    return `That time is too soon. Bookings need at least ${config.MIN_NOTICE_MINUTES} minutes notice. Offer a later time.`;
  }
  // slot was taken
  const slots = await cal.getFreeSlots(dateStr, durationMin);
  return slots.length
    ? `Sorry, that slot is no longer free. ${slotsText(dateStr, slots)}`
    : `Sorry, that slot is not free and the day is now full. Offer another day.`;
}

const HANDLERS = {
  get_available_slots: (args) => getAvailableSlots(args),
  book_appointment: (args, ctx) => makeBooking({ kind: 'appointment', args, callerNumber: ctx.callerNumber }),
  book_service: (args, ctx) => makeBooking({ kind: 'service', args, callerNumber: ctx.callerNumber }),
};

function parseArgs(raw) {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return raw;
}

// ---------------- routes ----------------
app.get('/', (req, res) => res.send(`${config.OWNER_NAME}'s calling agent server is running`));
app.get('/health', (req, res) => res.json({ ok: true }));

app.post('/vapi/webhook', async (req, res) => {
  // Only Vapi (which knows the secret) may call this
  const secret = process.env.WEBHOOK_SECRET;
  if (secret && req.headers['x-vapi-secret'] !== secret) {
    console.warn('Rejected request: wrong or missing x-vapi-secret');
    return res.status(401).json({ error: 'unauthorized' });
  }

  const message = req.body.message || {};
  try {
    if (message.type === 'tool-calls') {
      const calls =
        message.toolCallList ||
        message.toolCalls ||
        (message.toolWithToolCallList || []).map((t) => t.toolCall) ||
        [];
      const ctx = { callerNumber: message.call?.customer?.number || null };

      const results = [];
      for (const call of calls) {
        const name = call.name || call.function?.name;
        const args = parseArgs(call.arguments || call.parameters || call.function?.arguments);
        console.log(`[tool] ${name}`, JSON.stringify(args));

        let result;
        try {
          const handler = HANDLERS[name];
          result = handler ? await handler(args, ctx) : `Unknown tool: ${name}`;
        } catch (err) {
          console.error(`[tool error] ${name}:`, err.message);
          result = 'There was a system error. Apologise to the caller and say Aravind will get back to them.';
        }
        console.log(`[result] ${result}`);
        results.push({ toolCallId: call.id, result: String(result).replace(/\s+/g, ' ') });
      }
      return res.json({ results });
    }

    if (message.type === 'end-of-call-report') {
      console.log('--- CALL ENDED ---');
      console.log('Reason :', message.endedReason);
      console.log('Summary:', message.analysis?.summary || message.summary || '(none)');
    }
    return res.json({});
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(200).json({});
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
