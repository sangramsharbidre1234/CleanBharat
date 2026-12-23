# CleanBharat

A citizen-powered civic platform tackling India's garbage problem — built for the **AI First Product Builder Hackathon 2026**.

Citizens report garbage, littering, and infrastructure gaps with a photo and a map pin. Reports that go unresolved past a real, GHMC-precedented SLA auto-escalate into a formal, legally-grounded complaint letter. Municipal staff get a live map and ticket queue to act on it. Everything is backed by a 45-city research dataset of real pollution, health, and regulatory data — not filler content.

## What it does

**Citizen app**
- **Home** — city-specific water body pollution facts, national waste stats, the SWM Rules 2026 bin-segregation guide, animal-impact framing, and the Indore proof-of-concept, all pulled live from the research dataset.
- **Report for Pickup** — photograph uncollected garbage, drop a map pin, file a request. Auto-escalates after **48 hours** (matching Indore Municipal Corporation's real, documented helpline SLA).
- **Report Littering** — photo evidence of littering/illegal dumping, framed as eligible for spot-fine action under the *Solid Waste Management Rules, 2026*. Auto-escalates after **24 hours**. Optional "animal impact" photo attachment.
- **Demand Bins/Toilets** — crowd-upvoted requests for public infrastructure, framed against the real Swachh Bharat Mission benchmark (1 toilet per 7km).
- **Book a Van** — schedule bulk/e-waste/construction-debris pickup.
- **My Reports** — track status, and once a report is genuinely escalated, generate a formal Right-to-Public-Services escalation letter with a real reference number.
- **Ask CleanBharat (AI chat bubble)** — floating assistant, citizen side only, that combines app navigation help ("where do I report littering?") with data-grounded Q&A using the research dataset (bin sorting, local water facts, SWM rules). Falls back to keyword-based navigation help if no AI API key is configured.
dir
**Municipal dashboard**
- Live map of all open reports, color-coded by status.
- Filterable ticket queue — mark in-progress/resolved, assign, issue fines on littering reports.
- Infrastructure demand tracker.
- Summary stats: totals, escalations, fines issued, formal complaints filed.

## Why the escalation logic is legally honest

The app never claims a citizen can personally fine a municipal officer — that would be misleading. Instead, once a report breaches its SLA, it auto-generates a formal escalation letter grounded in the **Right to Public Services Act** framework that most Indian states already have, which sets binding service-delivery deadlines and allows real per-day penalties on the responsible officer for delay. The 24h/48h SLA split isn't arbitrary either — 48h matches Indore Municipal Corporation's actual documented helpline resolution window; littering evidence gets 24h since photographic evidence and context are more time-sensitive.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + Vite + Tailwind CSS v4 + React Router |
| Maps | Leaflet + OpenStreetMap (no API key required) |
| Backend | FastAPI (Python) |
| Database | SQLite via SQLModel (upgrades to Postgres with zero model changes) |
| Icons | lucide-react |

## Project structure

```
cleanbharat/
├── backend/
│   ├── app/
│   │   ├── main.py          # all API routes
│   │   ├── models.py        # SQLModel tables: Report, InfraDemand, VanBooking
│   │   ├── database.py      # DB engine/session
│   │   └── escalation.py    # SLA logic + appeal letter generation
│   ├── data/
│   │   └── research_dataset.json   # 45-city sourced pollution/health/legal dataset
│   ├── uploads/              # report photos land here
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/citizen/    # Home, ReportForm, MyReports, DemandInfra, BookVan
│   │   ├── pages/municipal/  # Dashboard
│   │   ├── components/       # Navbar, MapPicker, MapView, StatusBadge, CityPickerModal
│   │   ├── context/          # AppContext (city, reporter identity, role)
│   │   └── api.js            # all backend calls
│   └── package.json
└── README.md
```

## Running it locally

**Backend:**
```bash
cd backend
pip install -r requirements.txt --break-system-packages   # drop the flag if not needed on your system
uvicorn app.main:app --reload --port 8000
```
API docs auto-generate at `http://localhost:8000/docs`.

**Frontend** (separate terminal):
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. The dev server proxies `/api` to the backend automatically — no CORS setup needed.

**Optional — live AQI:**
The `/api/aqi` endpoint proxies CPCB's real-time Air Quality Index via data.gov.in. Get a free key at [data.gov.in](https://data.gov.in) and set it before starting the backend:
```bash
export DATA_GOV_IN_API_KEY=your_key_here
```
Without a key, the endpoint returns a clear "not configured" message rather than fabricating a number.

**Optional — full AI assistant (citizen-side chat bubble):**
The floating "Ask CleanBharat" chat bubble (citizen side only) answers navigation questions and waste-management Q&A grounded in the research dataset. It needs an Anthropic API key to give full AI-generated answers:
```bash
export ANTHROPIC_API_KEY=your_key_here
```
Without a key, it still works — it falls back to genuinely useful keyword-based navigation help (e.g. "where do I report littering?" → points to the right page) rather than failing outright, and clearly tells the user it's running in basic mode.

## Using the app

1. On first launch, pick a city (all 45 researched cities are selectable).
2. As a **citizen**, file a report, demand infrastructure, or book a van.
3. Switch to **Municipal** in the top-right toggle to see the dashboard, act on tickets, and issue fines.
4. To see escalation in action without waiting 24-48 real hours: open `backend/app/escalation.py` to see the SLA logic, or manually backdate a report's `created_at` in the SQLite DB for a demo.

## Data sources

All facts in `backend/data/research_dataset.json` are sourced and dated — CPCB reports, peer-reviewed studies, PGIMER/ICMR research, government notifications (SWM Rules 2026), and named news outlets. Where research was incomplete for a city, entries are explicitly flagged as "research gap" or "lighter/fallback" rather than filled with invented claims — see the `_meta` block in the dataset for scope notes.

## Deploying to a public URL

The app is set up to deploy as two separate services — a Python backend and a static frontend — which is the standard, free-tier-friendly way to run a FastAPI + React app.

**1. Push the code to GitHub first** (both Render and Vercel deploy from a GitHub repo):
```bash
git remote add origin https://github.com/YOUR_USERNAME/cleanbharat.git
git branch -M main
git push -u origin main
```

**2. Deploy the backend on [Render](https://render.com) (free tier):**
- New → Web Service → connect your GitHub repo
- Render should auto-detect the included `render.yaml` blueprint (root dir `backend`, build/start commands preconfigured)
- After deploy, copy the URL Render gives you (e.g. `https://cleanbharat-backend.onrender.com`)
- **Free-tier caveats, honestly**: the service sleeps after 15 minutes of inactivity (first request after that takes ~30-50s to wake up), and the SQLite database resets on redeploy/restart since the free tier's disk isn't persistent. Fine for a hackathon demo; for real persistence later, swap SQLite for a proper Postgres add-on — the codebase uses SQLModel specifically so that swap needs no query changes, just a different `DATABASE_URL`.

**3. Deploy the frontend on [Vercel](https://vercel.com) (free tier):**
- New Project → import the same GitHub repo → set **Root Directory** to `frontend`
- Vercel auto-detects the Vite build settings
- In the project's Environment Variables, add: `VITE_API_URL` = your Render backend URL from step 2 (no trailing slash)
- Deploy — Vercel gives you a public `https://` link, shareable with anyone

That link is what you'd share for testing, or submit for the hackathon.

## What's next (not yet built)

- Real authentication (currently name-based, no password — fine for a hackathon demo, not for production)
- Real AI-based photo classification of waste type
- Drain monitoring, recycling marketplace, and hardware/IoT tracks (represented in the data model and pitch, not yet full features)
- Push notifications on status change

---
Built for the AI First Product Builder Hackathon 2026 — India's Garbage Problem track.
