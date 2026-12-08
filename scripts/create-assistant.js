// // Run:  npm run create-assistant
// // Creates (or updates) your assistant inside Vapi using your API key.
// require('dotenv').config({ quiet: true });
// const config = require('../config');
// const { buildSystemPrompt } = require('../src/prompt');
// const toolDefs = require('../src/tools');

// const { VAPI_API_KEY, PUBLIC_URL, WEBHOOK_SECRET, VAPI_ASSISTANT_ID } = process.env;

// if (!VAPI_API_KEY) { console.error('Missing VAPI_API_KEY in .env'); process.exit(1); }
// if (!PUBLIC_URL || !PUBLIC_URL.startsWith('https://')) {
//   console.error('PUBLIC_URL in .env must be your https address (ngrok or deployed), for example https://abcd.ngrok-free.app');
//   process.exit(1);
// }

// const serverUrl = `${PUBLIC_URL.replace(/\/$/, '')}/vapi/webhook`;
// const server = { url: serverUrl, ...(WEBHOOK_SECRET ? { secret: WEBHOOK_SECRET } : {}) };

// const tools = [
//   ...toolDefs.map((t) => ({
//     type: 'function',
//     function: { name: t.name, description: t.description, parameters: t.parameters },
//     server,
//   })),
//   { type: 'endCall' },
// ];

// const assistant = {
//   name: `${config.OWNER_NAME} Personal Assistant`,
//   firstMessage: config.FIRST_MESSAGE,
//   model: {
//     provider: 'openai',
//     model: 'gpt-4o-mini',
//     temperature: 0.3,
//     messages: [{ role: 'system', content: buildSystemPrompt() }],
//     tools,
//   },
//   voice: { provider: 'vapi', voiceId: 'Elliot' },
//   transcriber: { provider: 'deepgram', model: 'nova-2', language: 'en-IN' },
//   server,
//   serverMessages: ['tool-calls', 'end-of-call-report'],
//   silenceTimeoutSeconds: 30,
//   maxDurationSeconds: 600,
// };

// (async () => {
//   const update = Boolean(VAPI_ASSISTANT_ID);
//   const url = update ? `https://api.vapi.ai/assistant/${VAPI_ASSISTANT_ID}` : 'https://api.vapi.ai/assistant';
//   const res = await fetch(url, {
//     method: update ? 'PATCH' : 'POST',
//     headers: { Authorization: `Bearer ${VAPI_API_KEY}`, 'Content-Type': 'application/json' },
//     body: JSON.stringify(assistant),
//   });
//   const data = await res.json();
//   if (!res.ok) {
//     console.error('Vapi returned an error:', JSON.stringify(data, null, 2));
//     console.error('\nDo not worry. Copy this error and ask for help, or use the manual setup in README Part E (Option B).');
//     process.exit(1);
//   }
//   console.log(update ? 'Assistant UPDATED.' : 'Assistant CREATED.');
//   console.log('Assistant id:', data.id);
//   if (!update) console.log('\nNow paste this into your .env file:\nVAPI_ASSISTANT_ID=' + data.id);
//   console.log('\nTool address set to:', serverUrl);
// })();

// Run:  npm run create-assistant
// Creates (or updates) your assistant inside Vapi using your API key.
require('dotenv').config({ quiet: true });
const config = require('../config');
const voice = require('../voice');
const { buildSystemPrompt } = require('../src/prompt');
const toolDefs = require('../src/tools');

const { VAPI_API_KEY, PUBLIC_URL, WEBHOOK_SECRET, VAPI_ASSISTANT_ID } = process.env;

if (!VAPI_API_KEY) { console.error('Missing VAPI_API_KEY in .env'); process.exit(1); }
if (!PUBLIC_URL || !PUBLIC_URL.startsWith('https://')) {
  console.error('PUBLIC_URL in .env must be your https address (ngrok or deployed), for example https://abcd.ngrok-free.app');
  process.exit(1);
}

const serverUrl = `${PUBLIC_URL.replace(/\/$/, '')}/vapi/webhook`;
const server = { url: serverUrl, ...(WEBHOOK_SECRET ? { secret: WEBHOOK_SECRET } : {}) };

const tools = [
  ...toolDefs.map((t) => ({
    type: 'function',
    function: { name: t.name, description: t.description, parameters: t.parameters },
    server,
  })),
  { type: 'endCall' },
];

const assistant = {
  name: `${config.OWNER_NAME} Personal Assistant`,
  firstMessage: config.FIRST_MESSAGE,
  // The assistant speaks first as soon as the caller connects (it does not wait for "hello")
  firstMessageMode: 'assistant-speaks-first',
  model: {
    provider: 'openai',
    model: 'gpt-4o-mini',
    temperature: 0.3,
    messages: [{ role: 'system', content: buildSystemPrompt() }],
    tools,
  },
  voice, // comes from voice.js
  transcriber: { provider: 'deepgram', model: 'nova-2', language: 'en-IN' },
  server,
  serverMessages: ['tool-calls', 'end-of-call-report'],
  silenceTimeoutSeconds: 30,
  maxDurationSeconds: 600,
};

(async () => {
  const update = Boolean(VAPI_ASSISTANT_ID);
  const url = update ? `https://api.vapi.ai/assistant/${VAPI_ASSISTANT_ID}` : 'https://api.vapi.ai/assistant';
  const res = await fetch(url, {
    method: update ? 'PATCH' : 'POST',
    headers: { Authorization: `Bearer ${VAPI_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(assistant),
  });
  const data = await res.json();
  if (!res.ok) {
    console.error('Vapi returned an error:', JSON.stringify(data, null, 2));
    console.error('\nDo not worry. Copy this error and ask for help.');
    process.exit(1);
  }
  console.log(update ? 'Assistant UPDATED.' : 'Assistant CREATED.');
  console.log('Assistant id:', data.id);
  console.log('Voice in use:', JSON.stringify(voice));
  if (!update) console.log('\nNow paste this into your .env file:\nVAPI_ASSISTANT_ID=' + data.id);
  console.log('\nTool address set to:', serverUrl);
})();
