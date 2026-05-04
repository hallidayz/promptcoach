# CheckAlt Prompt Intelligence
### Internal AI Prompt Optimization Tool

> **Internal use only.** Do not distribute externally or commit API keys to version control.

---

## What This Is

A Next.js web application that lets CheckAlt employees submit any prompt and receive:
- An AI-optimized version with scoring
- Token usage and cost analysis
- Explanation of every improvement made
- Alternative prompt variations

The **AWS Bedrock** API key lives **only on the server** — it is never sent to employees' browsers.

---

## Team distribution — standalone folder (no `npm install` for recipients)

Build a self-contained package colleagues can unzip and run with **Node.js 18+** only:

```bash
npm install
npm run build:team
```

This runs `next build` and assembles `release/prompt-coach-standalone/`. **Zip that folder** and share it (do not commit `release/` to Git). The package includes `run.cjs` (loads `.env`), `Start-PromptCoach.cmd` / `.ps1` / `start-prompt-coach.sh`, and `README-TEAM.md`.

**Recipients:** copy `env.example` to `.env`, set `BEDROCK_API_KEY` and other values, then start with the launcher or `node run.cjs`. Open `http://localhost:3000`.

---

## Project Structure

```
prompt-coach/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── improve/route.js   ← Secure API proxy (API key lives here)
│   │   │   ├── auth/route.js      ← Optional password gate
│   │   │   └── health/route.js    ← Docker health check
│   │   ├── layout.js
│   │   ├── page.js
│   │   └── globals.css
│   └── components/
│       └── PromptCoach.js         ← Full React UI
├── nginx/
│   └── prompt-coach.conf          ← Nginx reverse proxy config
├── .env.example                   ← Copy to .env.local — fill in API key
├── Dockerfile
├── docker-compose.yml
├── next.config.js
└── package.json
```

---

## Prerequisites

| Requirement | Version |
|---|---|
| Node.js | 18.x or 20.x |
| npm | 9.x+ |
| Docker (optional) | 24.x+ |

---

## Option A — Run Locally (Development / Testing)

```bash
# 1. Clone / copy this folder to your machine
cd prompt-coach

# 2. Install dependencies
npm install

# 3. Set up environment
cp .env.example .env.local
# Open .env.local and set ANTHROPIC_API_KEY=sk-ant-...

# 4. Start dev server
npm run dev
# → App is live at http://localhost:3000
```

---

## Option B — Docker (Recommended for Server Deployment)

### Step 1 — Create your .env file
```bash
cp .env.example .env
# Edit .env and set:
#   ANTHROPIC_API_KEY=sk-ant-your-actual-key
#   ACCESS_PASSWORD=your-internal-password   (optional)
#   ALLOWED_IP_PREFIX=10.0.                  (optional, internal network only)
```

### Step 2 — Build and start
```bash
docker compose up -d --build
```

### Step 3 — Verify it's running
```bash
curl http://localhost:3000/api/health
# → {"status":"ok","timestamp":"..."}
```

### Step 4 — Update the app (when you get code changes)
```bash
git pull
docker compose up -d --build
```

### Useful Docker commands
```bash
docker compose logs -f          # Watch live logs
docker compose down             # Stop the app
docker compose restart          # Restart without rebuilding
```

---

## Option C — Direct Server (No Docker)

```bash
# On your Linux server:
npm install
npm run build

# Set environment variables
export ANTHROPIC_API_KEY=sk-ant-your-key

# Start (runs on port 3000)
npm start

# Or use PM2 to keep it alive:
npm install -g pm2
pm2 start "npm start" --name prompt-coach
pm2 save
pm2 startup
```

---

## Nginx Reverse Proxy (Production)

To serve the app at `https://tools.checkalt.internal/`:

```bash
# Copy the config
sudo cp nginx/prompt-coach.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/prompt-coach.conf /etc/nginx/sites-enabled/

# Update the server_name and SSL cert paths in the file, then:
sudo nginx -t       # test config
sudo nginx -s reload
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ Yes | Your Anthropic API key. Get from console.anthropic.com |
| `ACCESS_PASSWORD` | No | Shared password employees enter to access the tool |
| `ALLOWED_IP_PREFIX` | No | Restrict to internal IPs (e.g. `10.0.` or `192.168.1.`) |
| `APP_URL` | No | Your internal URL, shown in footer |

---

## API Key Security Best Practices

1. **Create a dedicated key** at [console.anthropic.com](https://console.anthropic.com/settings/keys)
   — don't use your personal or admin key

2. **Set a spend limit** in the Anthropic Console → Settings → Limits
   — recommended: start with $50/month and monitor usage

3. **Restrict the key** to `claude-sonnet-4` model only if the console allows it

4. **Never commit the key** — `.env.local` and `.env` are in `.gitignore`

5. **Rotate the key** if you suspect it's been exposed — takes 30 seconds in the console

---

## Giving Employees Access

Employees need only a web browser. Share the internal URL:

```
https://tools.checkalt.internal/prompt-coach
   — or —
http://your-server-ip:3000
```

No installation, no accounts, no API keys required on their end.

If `ACCESS_PASSWORD` is set, they'll see a login screen on first visit. The password is stored in a cookie for 24 hours.

---

## Updating the Model or Costs

If Anthropic releases a new model or pricing changes:

1. Open `src/app/api/improve/route.js`
2. Update the `model` field in the fetch body
3. Open `src/components/PromptCoach.js`
4. Update `INPUT_COST_PER_M` and `OUTPUT_COST_PER_M` constants at the top

Then rebuild: `docker compose up -d --build`

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| "API key not configured" error | Check `ANTHROPIC_API_KEY` is set in `.env` and container was restarted |
| "Access restricted to internal network" | Employee is on VPN or off-network — check `ALLOWED_IP_PREFIX` setting |
| App not responding | Run `docker compose logs -f` to check for errors |
| "Unauthorized" on every request | Clear browser cookies and re-enter the `ACCESS_PASSWORD` |
| Slow responses | Normal — Claude API calls take 3–8 seconds. Check your network if >30s |

---

## Contact

For issues with this tool, contact the team that deployed it.
For brand questions: Tiffany Rider — trider@checkalt.com
For API billing/keys: console.anthropic.com
