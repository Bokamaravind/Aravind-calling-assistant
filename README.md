# Aravind's Calling Agent

When someone phones you, an AI assistant answers:

> "Hi, I'm Aravind's personal assistant. Please tell me why you are calling him. Is it for a service booking, or a personal appointment?"

Then it:
- answers questions about you (from `config.js`)
- reads your **Google Calendar in real time**, offers free slots
- books the slot the caller chooses and confirms it
- works for **personal appointments** and **freelance service bookings**

```
Caller -> Vapi (voice: hears + speaks) -> AI decides -> calls YOUR server -> Google Calendar
```

You build and run the server (this folder). Vapi handles the phone voice part.

---

## PART A - Install and run (15 min)

1. Install **Node.js 22 or newer** (nodejs.org, LTS version). Check: `node -v`
2. Unzip this folder, open it in VS Code, open the terminal in the folder.
3. Run: `npm install`
4. Copy `.env.example` to a new file named `.env` (same folder).
   Windows: `copy .env.example .env`   Mac/Linux: `cp .env.example .env`
5. In `.env`, change `WEBHOOK_SECRET` to any long random text.

## PART B - Connect Google Calendar (20 min, one time)

We use a *service account* (a robot Google user), so there is no login popup.

1. Go to https://console.cloud.google.com and sign in with your Google account.
2. Top bar -> project picker -> **New Project** -> name it `calling-agent` -> Create. Make sure it is selected.
3. Left menu -> **APIs & Services -> Library** -> search **Google Calendar API** -> **Enable**.
4. Left menu -> **IAM & Admin -> Service Accounts** -> **Create service account** -> name `calendar-bot` -> Create and continue -> Done (skip optional steps).
5. Click the service account you just made -> **Keys** tab -> **Add key -> Create new key -> JSON -> Create**. A file downloads.
6. Rename that file to `google-credentials.json` and put it in this project folder (next to `package.json`).
7. Open the file, copy the `client_email` value (looks like `calendar-bot@calling-agent-123.iam.gserviceaccount.com`).
8. Open https://calendar.google.com -> hover your calendar in the left list -> three dots -> **Settings and sharing**.
   - **Share with specific people** -> **Add people** -> paste the `client_email` -> permission **Make changes to events** -> Send.
   - Scroll to **Integrate calendar** and copy the **Calendar ID** (for your main calendar it is your Gmail address).
9. Put that Calendar ID in `.env` as `GOOGLE_CALENDAR_ID=...`
10. Test: `npm run test:calendar`
    You should see your free slots and `SUCCESS`. If it fails, the message tells you what is wrong.

## PART C - Customise (10 min)

Open `config.js` and edit: your facts (`ABOUT_ME`), your `SERVICES`, working days/hours, slot length.
**The assistant only knows what you write here.**

## PART D - Test the server without a phone

Terminal 1: `npm start`   (you should see "Server running on port 3000")
Terminal 2: `npm run test:tools`   (shows free slots for tomorrow)
Optional: `npm run test:tools -- book 11:00` books a TEST event at 11:00 tomorrow. Delete it from your calendar afterwards.

## PART E - Create the assistant in Vapi (20 min)

1. Create an account at https://vapi.ai
2. Install ngrok (ngrok.com), sign up, run the `ngrok config add-authtoken ...` command from their dashboard.
3. Keep `npm start` running. In another terminal run: `ngrok http 3000`
   Copy the `https://....ngrok-free.app` address.
4. In Vapi dashboard -> **API Keys** -> copy your **private** key.
5. In `.env` fill:
   ```
   VAPI_API_KEY=your-private-key
   PUBLIC_URL=https://....ngrok-free.app
   ```
6. Run `npm run create-assistant`
   It prints an assistant id. Put it in `.env` as `VAPI_ASSISTANT_ID=...`

**Option B (manual, if the script gives an error):**
Run `npm run prompt`. It creates `vapi/system-prompt.txt`, `vapi/first-message.txt`, `vapi/tools.json`.
In the Vapi dashboard create an assistant: paste the first message and system prompt, create 3 function tools using the names/descriptions/parameters in `tools.json`, set each tool's Server URL to `PUBLIC_URL/vapi/webhook` and add a custom header or secret `x-vapi-secret` = your `WEBHOOK_SECRET`.

**Test:** Vapi dashboard -> your assistant -> **Talk to assistant** (browser call). Say "I want a personal appointment tomorrow". Watch your server terminal: you will see `[tool] get_available_slots`. Check Google Calendar after booking.

Every time ngrok gives a new address, update `PUBLIC_URL` and run `npm run create-assistant` again (it updates the same assistant).

## PART F - Get a real phone number

Vapi dashboard -> **Phone Numbers** -> create a number -> attach your assistant. Anyone who calls that number reaches the agent. Check Vapi's current options and pricing for numbers in your country (Indian numbers usually need importing from a telephony provider).

## PART G - Deploy on Render (recommended)

This is a long-running Express webhook server, so use a Render **Web Service**. Netlify is mainly for static sites/functions, and Vercel would require adapting this server to its serverless function model. The included `render.yaml` configures the Render service and `/health` health check.

1. Create a new, empty **private** repository on GitHub (do not initialize it with a README). In PowerShell, from this project folder, run:
   ```powershell
   git init
   git add .
   git status
   ```
   Confirm `.env` and `google-credentials.json` are not listed as staged files. Both are listed in `.gitignore`; never put credentials in the repository. Then run:
   ```powershell
   git commit -m "Prepare calling agent for deployment"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```
   Replace the GitHub URL with the one for your repository.
2. In Render, choose **New + -> Blueprint**, connect the GitHub repository, and deploy the Blueprint. Render reads `render.yaml` and asks you to provide `GOOGLE_CALENDAR_ID` and `GOOGLE_CREDENTIALS_JSON`.
3. For `GOOGLE_CREDENTIALS_JSON`, paste the entire downloaded Google service-account JSON file. For `GOOGLE_CALENDAR_ID`, use the calendar ID from Part B. The Blueprint generates `WEBHOOK_SECRET` automatically; do not replace it with a public or guessable value.
4. Wait for the deploy to finish. Open `https://YOUR-SERVICE.onrender.com/health`; it should return `{"ok":true}`. The root URL should also say the calling agent server is running.
5. In your local `.env`, set `PUBLIC_URL` to the Render URL (no trailing slash), set `WEBHOOK_SECRET` to the value shown for the Render service, and fill in `VAPI_API_KEY`. Keep these values private. If you already created an assistant, also set its `VAPI_ASSISTANT_ID`.
6. From your project folder, run `npm run create-assistant`. It creates or updates the Vapi assistant with the deployed webhook URL and secret. Keep the printed assistant ID if creating it for the first time.
7. In Vapi, confirm a phone number is assigned to the assistant. Test it with a browser call, then a real call; check Render logs for `[tool]` entries and check that a test booking appears in Google Calendar.

The included Blueprint uses Render's free plan, which may spin down after inactivity and make the first request slow. For reliable calling, change the service to a paid always-on plan in Render. For each later code update, push to GitHub and let Render redeploy.

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm run test:calendar` says calendar not found / not shared | Redo Part B step 8 (share with the service account email, "Make changes to events") |
| Agent talks but no `[tool]` lines in the terminal | `PUBLIC_URL` is old or wrong. Update it and run `npm run create-assistant` again |
| `Rejected request: wrong or missing x-vapi-secret` | `WEBHOOK_SECRET` in `.env` differs from what Vapi has. Run `npm run create-assistant` again |
| Wrong day booked | Check `TIMEZONE` in `config.js` |
| Agent invents facts about you | Add the real facts to `ABOUT_ME` in `config.js`, run `npm run create-assistant` |

## Files

- `config.js` - YOUR details (edit this)
- `src/server.js` - receives tool requests from Vapi
- `src/calendar.js` - Google Calendar free/busy and booking
- `src/prompt.js` - the instructions the AI follows on calls
- `src/tools.js` - the three tools (get_available_slots, book_appointment, book_service)
- `scripts/` - test and setup helpers
