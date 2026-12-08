// The "tools" the AI can use during a call. Names must match the handlers in server.js
module.exports = [
  {
    name: 'get_available_slots',
    description:
      "Check Aravind's Google Calendar and get the free time slots for a given date. Always call this before offering times to the caller.",
    parameters: {
      type: 'object',
      properties: {
        date: {
          type: 'string',
          description: 'The date in YYYY-MM-DD format. Words like "tomorrow" or "next monday" also work.',
        },
      },
      required: ['date'],
    },
  },
  {
    name: 'book_appointment',
    description:
      'Book a PERSONAL appointment with Aravind in his Google Calendar. Call only after the caller has chosen a time AND confirmed the details.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: "Caller's name" },
        date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
        time: { type: 'string', description: 'Start time in 24-hour HH:MM format, for example 14:30' },
        reason: { type: 'string', description: 'Short reason for the appointment' },
        phone: {
          type: 'string',
          description: "Only if the caller wants to be contacted on a different number than the one they are calling from",
        },
      },
      required: ['name', 'date', 'time'],
    },
  },
  {
    name: 'book_service',
    description:
      "Book a call about one of Aravind's freelance SERVICES in his Google Calendar. Call only after the caller has chosen a time AND confirmed the details.",
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: "Caller's name" },
        service: { type: 'string', description: 'Which service the caller wants, for example "AI agents and chatbots"' },
        details: { type: 'string', description: 'Short description of what the caller needs' },
        date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
        time: { type: 'string', description: 'Start time in 24-hour HH:MM format, for example 14:30' },
        phone: {
          type: 'string',
          description: "Only if the caller wants to be contacted on a different number than the one they are calling from",
        },
      },
      required: ['name', 'service', 'date', 'time'],
    },
  },
];
