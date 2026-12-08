// Pretends to be Vapi so you can test your server WITHOUT making a call.
//   1) start the server in another terminal:  npm start
//   2) npm run test:tools                     -> shows free slots for tomorrow
//   3) npm run test:tools -- book 11:00       -> books a TEST appointment tomorrow at 11:00 (delete it from your calendar after)
require('dotenv').config({ quiet: true });

const BASE = `http://localhost:${process.env.PORT || 3000}`;

async function callTool(name, args) {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.WEBHOOK_SECRET) headers['x-vapi-secret'] = process.env.WEBHOOK_SECRET;
  const res = await fetch(`${BASE}/vapi/webhook`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      message: {
        type: 'tool-calls',
        call: { customer: { number: '+910000000000' } },
        toolCallList: [{ id: 'test-1', name, arguments: args }],
      },
    }),
  });
  const data = await res.json();
  console.log(`\n[${name}]`, data.results ? data.results[0].result : data);
}

(async () => {
  try {
    const [, , action, time] = process.argv;
    await callTool('get_available_slots', { date: 'tomorrow' });
    if (action === 'book' && time) {
      await callTool('book_appointment', { name: 'Test Caller', date: 'tomorrow', time, reason: 'Testing the agent' });
    }
  } catch (err) {
    console.error('Could not reach the server. Is it running (npm start)?', err.message);
  }
})();
