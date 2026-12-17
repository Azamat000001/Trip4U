# 🏔️ Trip4U — AI-Powered Tour Aggregator & Smart Trip Planner for Kyrgyzstan

> **Discover Kyrgyzstan Your Way.** An AI-driven travel discovery platform that turns unstructured trip wishes in Russian, English, or Kyrgyz into transparent, ranked local tours in KGS — with explainable match scoring and zero price hallucinations.

**Hackathon:** Hack Bishkek 2026 • **Track:** Track 2 — Digital City & Community

[![Live Web Demo](https://img.shields.io/badge/Live_Demo-Trip4U_Web-2563eb?style=for-the-badge)](https://trip4u-frontend.onrender.com/)
[![Live Backend API](https://img.shields.io/badge/Backend_API-FastAPI_Swagger-10b981?style=for-the-badge)](https://trip4u-backend.onrender.com/docs)
[![Figma Prototype](https://img.shields.io/badge/UI%2FUX-Figma_13_Screens-f24e1e?style=for-the-badge)](https://www.figma.com/design/8BrcK7AqcKhNEiyGtyFOhR/Untitled?node-id=0-1&t=QMJ5kEcbSeWg8wcB-1)
[![Project Docs](https://img.shields.io/badge/Docs-Research_%26_Lean_Canvas-f59e0b?style=for-the-badge)](https://drive.google.com/drive/folders/16JIEMmZYq6TfVG95YDLxbiJOpNysKmC6)

## 📸 Live Product Screenshots

| Homepage & KGS Budget Search (`KG`) | Free-Text AI Trip Planner (`EN`) |
| :---: | :---: |
| ![Trip4U Homepage](docs/screenshots/Home.jpeg) | ![Trip4U AI Planner](docs/screenshots/Planner.jpeg) |

| Ranked Results & AI Concierge (`RU`) | Travel DNA Quiz Result (`RU`) |
| :---: | :---: |
| ![Trip4U Recommendations and AI Assistant](docs/screenshots/Result-ai-chat.jpeg) | ![Trip4U Travel DNA](docs/screenshots/Travel-dna.jpeg) |

## 1. The Problem & Real Customer Discovery Evidence

Planning a weekend trip or multi-day tour across Kyrgyzstan today is fragmented, slow, and opaque for both travelers and local tour operators:

- **B2C Evidence (6 In-Depth User Interviews in Bishkek):**
  - **83% (5 out of 6 respondents)** search for weekend tours manually across disconnected Instagram Stories and WhatsApp chats, spending **from 2 hours to a full day** messaging managers just to compare prices and dates.
  - **33% (2 out of 6 respondents)** encountered unexpected hidden fees on-site (such as extra charges for ski rentals and gear) due to unclear tour descriptions.
- **B2B Market Audit & Interview Outreach (10+ Kyrgyz Tour Agencies):**
  - We audited public Instagram and WhatsApp catalogs of **10+ local tour companies** and manually curated **10 real tours from 9 agencies** into the MVP database — directly confirming how fragmented pricing, dates, and inclusions are across platforms.
 - We sent **5–10 minute research interview requests** (Dec 15, 2026) via Instagram Direct and WhatsApp (`kettik.kg`, `in_tourists`, `Fun Travels`) and followed up by phone; after **47–48 hours of waiting** (control check Dec 17, 2026), **no interview responses had been received yet**. *Note: this tracks responses to our research interview request specifically, documented separately from customer booking inquiries.*
---

## 2. How Trip4U Works (Core Solution & User Flow)

Trip4U replaces hours of manual Instagram DMs with a 1-minute guided experience:

1. **5-Step Travel DNA Quiz (`/travel-dna`):** Identifies the traveler's archetype (*The Explorer*, *The Dreamer*, *The Storyteller*, *The Adventurer*) and maps preferences directly to local tours.
2. **AI Free-Text Trip Planner (`/planner`) & Trilingual AI Concierge (`POST /api/chat`):** Users describe their trip in natural language (**Russian, English, or Kyrgyz**), and the AI extracts budget (KGS), duration, departure city, and interests to return clickable tour cards.
3. **Explainable Weighted Recommendations (`POST /api/trips/recommend`):** Enforces the user's KGS budget as a hard ceiling, ranks matching tours using a transparent weighted formula (**40% Budget • 30% Interests • 20% Duration • 10% Departure City**) to compute a `0–100% match_score`, and displays match badges alongside human-readable `reasons`.
4. **Side-by-Side Comparison (`/compare`):** Lets travelers compare top tour candidates across price, duration, inclusions, and operator.
5. **1-Click Booking Request (`POST /api/applications`):** Captures structured, ready-to-book leads (name, phone, travel date, group size) directly in the database for local operators.

---

## 3. Why Trip4U Stands Out (Innovation & Uniqueness)

| Capability | Instagram / WhatsApp Search | Generic Tour Catalogs | **Trip4U** |
| :--- | :---: | :---: | :---: |
| Hard KGS budget ceiling & multi-criteria filters | ❌ | ⚠️ Basic | ✅ **Strict KGS filter + 4-factor scoring** |
| Trilingual UI & natural-language AI planner (RU / KY / EN) | ❌ | ❌ | ✅ **Full UI + Hybrid Gemini LLM / Rule-based NLP** |
| Explainable match ranking & reasoning | ❌ | ❌ | ✅ **Weighted scoring + clear reasons** |
| Interactive Travel DNA & side-by-side compare | ❌ | ❌ | ✅ **5-step Travel DNA + Compare view** |
| Grounded catalog (zero invented prices) | ⚠️ Manual | ✅ | ✅ **100% SQLite DB-grounded retrieval** |

---

## 4. AI & Smart Technology (Core Engine, Not a Chatbot Wrapper)

Trip4U is architected so the LLM **never hallucinates** tours, prices, dates, or links:

1. **Structured Trilingual NLP Extraction (`backend/ai_service.py`):**
   - Uses **Google Gemini (`gemini-3.1-flash-lite`)** with strict **Pydantic v2 schema validation** (`SearchParameters` / `ModelResult`) to extract typed constraints (`budget_kgs`, `duration_days`, `max_duration_days`, `people_count`, `departure_location`, `interests`, `destination`) and classify intent (`search`, `advice`, `clarify`).
   - Supports **Russian, English, and Kyrgyz** queries (including Kyrgyz travel morphology and Cyrillic/Latin location normalization).
2. **Deterministic Zero-Downtime Fallback:**
   - If the external LLM API is unavailable or rate-limited, a built-in rule-based NLP engine automatically extracts constraints and serves matching tours without downtime.
3. **Anti-Hallucination & Prompt-Injection Guardrails:**
   - User queries and catalog strings are sanitized against prompt-injection patterns; every tour card returned in chat is queried strictly from active SQLite records.
4. **Transparent Weighted Scoring Model:**
   $$\text{Match Score} = 40\% \text{ Budget} + 30\% \text{ Interests} + 20\% \text{ Duration} + 10\% \text{ Departure Location}$$
   *(Dynamically renormalized when optional preferences are omitted.)*
5. **Automated Unit Testing (`backend/tests/test_chat.py`):**
   - Verified with automated tests covering intent classification, RU/EN/KY parsing, hard budget caps, fallback resilience, and prompt-injection defense.

---

## 5. MVP Snapshot & Key Numbers

- **10** active local tours seeded in SQLite (`backend/trip4u.db`)
- **9** real Kyrgyz tour operators (*Boorsok travel, Kg.country, Fun Travel, In Tourists, Kettik KG, KYRGYZSTAN TOUR TRIP, Kyrgyzstan Tour, Barakat Sisters KG, AlaToo Trips KG*)
- **7** destinations (*Issyk-Kul, Enilchek, Karakol Ski Base, Kashka-Suu Ski Base, Ala-Too Resort, Ak-Say Canyon & Shatyly Panorama, Chunkurchak*)
- **15** REST API endpoints built with FastAPI
- **13** interactive UI/UX screens designed in Figma
- **3** supported languages across **both the full UI (`EN / RU / KG`) and AI Concierge (`RU / EN / KY`)**

---

## 6. Architecture & Tech Stack

```text
┌──────────────────────────────────────────────────────────────────┐
│                     Frontend (React 19 + Vite)                   │
│  Homepage • Travel DNA • AI Planner • Compare • Tour AI Widget   │
└────────────────────────────────┬─────────────────────────────────┘
                                 │ HTTPS REST / JSON
┌────────────────────────────────▼─────────────────────────────────┐
│                    Backend (FastAPI + Python)                    │
│  • /api/chat & /api/plan-trip ──► Gemini LLM + Deterministic NLP │
│  • /api/trips/recommend       ──► 40/30/20/10 Weighted Scorer    │
│  • /api/tours & /applications ──► SQLAlchemy ORM + Rate Limiter  │
└────────────────────────────────┬─────────────────────────────────┘
                                 │
┌────────────────────────────────▼─────────────────────────────────┐
│                SQLite Database (backend/trip4u.db)               │
│         9 Local Agencies • 7 Destinations • Active Tours         │
└──────────────────────────────────────────────────────────────────┘
```

- **Frontend:** React 19, Vite 8, React Router 7, Custom Responsive CSS, Trilingual UI (`EN` / `RU` / `KG`).
- **Backend:** Python, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, built-in client IP rate limiting.
- **AI & Testing:** Google Gemini API (`gemini-3.1-flash-lite`), rule-based trilingual NLP fallback, Python `unittest`.
- **Deployment:** Render (`trip4u-frontend.onrender.com` Static Site + `trip4u-backend.onrender.com` Web Service).

---

## 7. Project Artifacts & Links

| Resource | Link | Description |
| :--- | :--- | :--- |
| **Live Web Demo** | [trip4u-frontend.onrender.com](https://trip4u-frontend.onrender.com/) | Live interactive React web application |
| **Live Backend API** | [trip4u-backend.onrender.com/docs](https://trip4u-backend.onrender.com/docs) | Live FastAPI backend & Swagger documentation |
| **GitHub Repository** | [Azamat000001/Trip4U](https://github.com/Azamat000001/Trip4U) | Full source code (`backend/`, `frontend/`), tests & docs |
| **Figma Prototype** | [Figma 13-Screen Design](https://www.figma.com/design/8BrcK7AqcKhNEiyGtyFOhR/Untitled?node-id=0-1&t=QMJ5kEcbSeWg8wcB-1) | Complete UI/UX design system & Travel DNA flow |
| **Product & Research Docs** | [Google Drive Folder](https://drive.google.com/drive/folders/16JIEMmZYq6TfVG95YDLxbiJOpNysKmC6) | Problem Evidence v3, Lean Canvas, PM & Risk docs |
| **Task Board** | [Trello — Trip4U](https://trello.com/b/Dsw8oTgp/trip4u) | Agile/Kanban board & MoSCoW task tracking across roles |
| **Lean Canvas** | [Trip4U_Lean_Canvas_FINAL.pdf](Trip4U_Lean_Canvas_FINAL.pdf) | 9-block business model canvas |

---

## 8. Local Setup & Running

### Backend (FastAPI)
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env             # Optional: add GEMINI_API_KEY (fallback works without it)
python seed_data.py              # Seed 10 tours, 9 operators & 7 destinations
uvicorn main:app --reload --port 8000
```
- Run automated unit tests: `python -m unittest discover -s tests -v`

### Frontend (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env             # Set VITE_API_URL=[http://127.0.0.1:8000](http://127.0.0.1:8000)
npm run dev
```

---

## 9. Impact, Feasibility & Business Model

- **Target Audience:** Domestic weekend travelers in Bishkek/Osh (students, young professionals, families) and international tourists visiting Kyrgyzstan.
- **Monetization:** **10–15% B2B commission (CPA/CPS)** per confirmed booking lead from partner tour operators + featured placement & SaaS analytics dashboard for agencies, while remaining **100% free for travelers**.
- **Next Steps:** Instant Telegram/WhatsApp lead notifications for tour operators, live seat availability calendars, and verified traveler reviews.

---

## 10. Team — Trip4U (Track 2)

| Member | GitHub | Role & Ownership |
| :--- | :--- | :--- |
| **Esherova Umida** | `@uesherova-eng` | **Project Manager (PM) & Captain** — Customer discovery, product strategy, roadmap & pitch |
| **Asatbekov Azamat** | `@Azamat000001` | **Backend & AI Engineer** — FastAPI, SQLite, Gemini + fallback NLP, scoring engine & Render deploy |
| **Raiana Cholponkulova** | `@rayanayana06yana-create` | **Frontend Developer** — React UI, Travel DNA quiz, AI Planner, comparison & assistant widget |
| **Erlan Abdykaarov** | `@isakove1` | **UI/UX Designer** — Design system, Figma 13-screen prototype & visual branding |
| **Musaeva Erkaiim** | `@Erika-mus` | **Pitcher / Research** — User interviews support & pitch preparation |
