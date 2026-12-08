// =====================================================================
//  EDIT THIS FILE to match YOU. Everything the assistant says about you,
//  your working hours and your services lives here.
// =====================================================================
require('dotenv').config({ quiet: true });

module.exports = {
  OWNER_NAME: 'Aravind',

  // ---- Time and availability ----
  TIMEZONE: 'Asia/Kolkata',
  WORKING_DAYS: [1, 2, 3, 4, 5, 6], // 0 = Sunday, 1 = Monday ... 6 = Saturday
  WORKING_HOURS: { start: '10:00', end: '18:00' }, // 24-hour format
  SLOT_STEP_MINUTES: 30,      // slots are offered every 30 minutes (10:00, 10:30, ...)
  APPOINTMENT_MINUTES: 30,    // length of a personal appointment
  SERVICE_CALL_MINUTES: 30,   // length of a service discussion call
  MIN_NOTICE_MINUTES: 120,    // do not offer slots starting sooner than this from now
  MAX_DAYS_AHEAD: 30,         // do not book further than this many days ahead

  // ---- What the assistant says first when someone calls ----
  FIRST_MESSAGE:
    "Hi, I'm Aravind's personal assistant. Please tell me why you are calling him. Is it for a service booking, or a personal appointment?",

  // ---- Facts the assistant may share about you (EDIT THESE) ----
  // The assistant answers questions about you ONLY from this list.
  ABOUT_ME: [
    'Aravind is a full-stack developer and freelancer.',
    'He builds web applications and AI-powered apps, including AI agents and chatbots.',
    'He works mainly with the MERN stack (MongoDB, Express, React, Node.js).',
    'He is based in India.',
    // Add more: your experience, past projects, how you work, typical delivery time, pricing approach, etc.
  ],

  // ---- Services you offer as a freelancer (EDIT THESE) ----
  SERVICES: [
    { name: 'Full-stack web development', note: 'websites and web apps built end to end' },
    { name: 'AI agents and chatbots', note: 'chatbots, voice agents and AI automation for businesses' },
    { name: 'Landing pages and portfolio websites', note: 'fast, good-looking marketing sites' },
    { name: 'Custom project', note: 'anything else the caller describes' },
  ],
};
