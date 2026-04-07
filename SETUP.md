# Expense Tracker — Setup Guide

## Running the Claude Bridge (host service)

The claude-bridge.py runs on the host and exposes the `claude` CLI to the Docker backend.

```bash
# Install deps (one-time):
pip3 install flask

# Start the bridge (keep running in background):
python3 claude-bridge.py

# Or run in background:
nohup python3 claude-bridge.py &
```

Bridge listens on port 5001. The backend connects via host.docker.internal:5001.

---

## Prerequisites
- Docker Desktop installed
- An Anthropic API key **or** Google Gemini API key (see below)
- Tailscale installed on your home server (for remote access)

---

## 1. Get an AI API Key

### Option A: Claude (Anthropic)
1. Go to https://console.anthropic.com
2. Sign up (separate from Claude Pro — API billing is pay-per-use)
3. Go to **API Keys** → Create key
4. Set a monthly spending limit of $5 (more than enough)
5. Copy the key: `sk-ant-api03-...`

### Option B: Gemini (Google)
1. Go to https://aistudio.google.com
2. Click **Get API key**
3. Copy the key: `AIza...`
4. Free tier is generous for family use

---

## 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your API key:
```env
AI_PROVIDER=claude          # or gemini
ANTHROPIC_API_KEY=sk-ant-api03-YOUR_KEY
# GEMINI_API_KEY=AIza-YOUR_KEY   # if using gemini
```

---

## 3. Start with Docker

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API docs (Swagger): http://localhost:8000/docs

---

## 4. Tailscale Remote Access

### On your home server:
```bash
# Install Tailscale
curl -fsSL https://tailscale.com/install.sh | sh

# Authenticate
sudo tailscale up

# Get your Tailscale IP
tailscale ip -4
# Example: 100.64.1.23
```

### Access from anywhere:
- Once your server is on Tailscale, install Tailscale on your iPhone/iPad
- Sign into the same Tailscale account
- Access the app at `http://100.64.1.23:3000` (use your actual IP)
- All traffic is encrypted via WireGuard — no HTTPS needed

### Add to iPhone Home Screen (PWA):
1. Open Safari on iPhone
2. Navigate to your Tailscale URL
3. Tap the **Share** button → **Add to Home Screen**
4. Name it "Expenses" → Add
5. Launches like a native app

---

## 5. Useful Commands

```bash
# View logs
docker compose logs -f backend

# Stop everything
docker compose down

# Reset database (DESTRUCTIVE)
docker compose down -v

# Check all services
docker compose ps
```

---

## Agents Available

Use these via `/agent <name>` in Claude Code:

| Agent | What it does |
|-------|-------------|
| `db-seeder` | Seed database with test data |
| `receipt-tester` | Test the receipt parsing pipeline |
| `backend-checker` | Health-check all API endpoints |
| `docker-ops` | Build/run/debug Docker services |
| `expense-reporter` | Generate spending reports |
| `schema-migrator` | Safely modify the database schema |
