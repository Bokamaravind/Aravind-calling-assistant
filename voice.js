// =====================================================================
//  VOICE SETTINGS - change the assistant's voice here.
//  After saving this file, run:  npm run create-assistant
//
//  How to find a voice you like:
//   1) Vapi dashboard -> Assistants -> your assistant -> Voice tab
//   2) Pick a provider and voice, click "Talk to assistant" to hear it
//   3) Copy the provider name and the voice id into this file
// =====================================================================

// Current voice (the one you already hear):
module.exports = {
  provider: 'vapi',
  voiceId: 'Clara',
};

// voice.js
// module.exports = {
//   provider: '11labs',
//   voiceId: 'Xb7hH8MSUJpSbSDYk0k2',
//   model: 'eleven_flash_v2_5',
//   stability: 0.5,
//   similarityBoost: 0.75,
// };

// ---- Examples. To use one, delete the block above and remove the // from the example ----

// OpenAI voices (voiceId can be: alloy, echo, fable, onyx, nova, shimmer)
// module.exports = { provider: 'openai', voiceId: 'nova' };

// ElevenLabs (needs a voice id copied from the Vapi voice list, or from elevenlabs.io voice library)
// module.exports = { provider: '11labs', voiceId: 'PASTE-VOICE-ID-HERE' };