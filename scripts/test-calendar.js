// Run:  npm run test:calendar
// Checks that your Google Calendar connection works and prints free slots.
require('dotenv').config({ quiet: true });
const config = require('../config');
const d = require('../src/dates');
const cal = require('../src/calendar');

(async () => {
  try {
    console.log('Calendar ID :', process.env.GOOGLE_CALENDAR_ID);
    console.log('Today (IST) :', d.todayStr());
    let shown = 0;
    for (let i = 0; i <= 10 && shown < 3; i++) {
      const dateStr = d.addDays(d.todayStr(), i);
      if (!cal.checkDay(dateStr).ok) continue;
      const slots = await cal.getFreeSlots(dateStr, config.APPOINTMENT_MINUTES);
      console.log(`\n${d.speakDate(dateStr)} (${dateStr}) -> ${slots.length ? slots.map(d.speakTime).join(', ') : 'no free slots'}`);
      shown++;
    }
    console.log('\nSUCCESS: Google Calendar is connected.');
  } catch (err) {
    console.error('\nFAILED:', err.message);
    console.error('Check README Part B (Google Calendar setup).');
    process.exit(1);
  }
})();
