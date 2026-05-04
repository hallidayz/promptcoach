# Prompt Coach — local run (team)

This folder is a **production build** of the CheckAlt Prompt Intelligence app (Next.js standalone). The **Bedrock API key is not included**; add it yourself so it never sits in a shared zip.

## Requirements

- **Node.js 18+ or 20+** ([nodejs.org](https://nodejs.org/)) on the machine that runs the server. No `npm install` is required in this folder; dependencies are bundled in `node_modules` inside the standalone output.

## One-time setup

1. Copy `env.example` to `.env` in **this same folder** (next to `server.js`).
2. Open `.env` and set at least:
   - `BEDROCK_API_KEY` — from AWS / your administrator (server-side only).
   - `AWS_REGION` — e.g. `us-east-1`.
   - `BEDROCK_MODEL_ID` — leave default or as directed by IT.
3. Optional: `ACCESS_PASSWORD`, `ALLOWED_IP_PREFIX`, `APP_URL` — see comments in `env.example`.

## Start the app

Launchers call `run.cjs`, which loads your `.env` and then starts the Next.js server (`server.js` alone does not load `.env`).

- **Windows:** double-click `Start-PromptCoach.cmd`, or in PowerShell: `.\Start-PromptCoach.ps1`
- **macOS / Linux:** `chmod +x start-prompt-coach.sh` then `./start-prompt-coach.sh`
- **Manual:** `node run.cjs` from this folder (after creating `.env`)

Then open **http://localhost:3000** in a browser.

## Security reminders

- Do not commit or email `.env`. Use your company vault or IT for the key.
- This process runs a **local server** on the machine; the key stays in environment variables for that process only, not in the browser bundle.

## Troubleshooting

- **Port in use:** set `PORT=3001` in `.env` or in the start script’s environment.
- **401 / password:** if `ACCESS_PASSWORD` is set in `.env`, use that password in the app.
- **Pricing file missing:** ensure the `data/` folder stayed next to `server.js` when unzipping.
