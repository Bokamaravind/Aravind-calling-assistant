// Run:  npm run prompt
// Writes vapi/system-prompt.txt and vapi/tools.json so you can set up the assistant by hand in the Vapi dashboard.
const fs = require('fs');
const path = require('path');
const { buildSystemPrompt } = require('../src/prompt');
const tools = require('../src/tools');
const config = require('../config');

const dir = path.join(__dirname, '..', 'vapi');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'system-prompt.txt'), buildSystemPrompt());
fs.writeFileSync(path.join(dir, 'first-message.txt'), config.FIRST_MESSAGE);
fs.writeFileSync(path.join(dir, 'tools.json'), JSON.stringify(tools, null, 2));
console.log('Created: vapi/system-prompt.txt, vapi/first-message.txt, vapi/tools.json');
