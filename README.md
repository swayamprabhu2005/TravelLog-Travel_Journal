# ✈ TRAVELLOG — AI Travel Memory Reconstruction System

**TravelLog** is a premium, full-stack travel journal web application powered by a cooperative **multi-agent AI pipeline** that synthesizes your travel photos, waypoint paths, and written stories into cinematic reconstructed memories.

The application features a stunning dark-themed UI with glassmorphism aesthetics, fluid hover micro-animations, dynamic visualizations, and a deeply integrated NVIDIA NIM AI backend.

---

## ✨ Key Features

### 🤖 AI Travel Memory Reconstruction System
A cooperative, multi-agent engine (NVIDIA NIM APIs) that analyzes your journals and reconstructs immersive travel stories:

- **Vision Agent** (`phi-4-multimodal-instruct`): Scans journal photos for atmosphere, lighting, mood, objects, and emotional resonance.
- **Memory Agent** (`nv-embed-v1` + `rerank-qa-mistral-4b`): Splits diaries into semantic vector chunks, indexes them into MongoDB, and executes high-fidelity cosine similarity reranking for RAG-based memory retrieval.
- **Timeline Agent** (`mistral-nemotron`): Maps path timelines and segments travels into cohesive life eras (e.g. "Solo Travel Era", "College Wanderings").
- **Emotion & Theme Agent** (`mistral-nemotron`): Tracks emotional waves over time, uncovers hidden memories, and maps travel personality traits.
- **Narrative Agent** (`mistral-nemotron`): Weaves multi-agent findings into high-quality stories across **five cinematic modes**: Cinematic, Reflective Memoir, Documentary Log, Adventure Timeline, and Letter to Future Self.

### 📓 Journal System
- Rich multi-section journal creation: Narrative, Transportation Tips, Hotels & Restaurants, Budget Breakdown, Safety & Warnings, Customs & Culture, Packing List.
- **Multi-image upload** per section: Narrative photos, Hotel/Food photos, Safety photos, and a General Gallery.
- **Live thumbnail previews** of selected images shown instantly beneath each upload card with photo count badge.
- Comma-separated **travel tags** with filter chips in the archive view.
- **Leaflet.js interactive map** for plotting multi-waypoint travel routes chronologically.
- Place search powered by OpenStreetMap Nominatim.
- Archive view with full-text search, tag filters, and ⭐ bookmark/favorites system.
- Glassmorphic **Journal Viewer Modal** with accordion drawers, read-only route map, and categorized photo carousels.

### 📊 Dashboard
- **Travel Mind Map**: Force-directed canvas graph connecting all logged locations chronologically.
- **GitHub-style Heatmap Calendar**: Travel frequency activity heatmap across the past year.
- **Dynamic Stats**: Total journals count + distinct cities/locations visited.
- **AI Memory Reconstruction Panel**: Full embedded multi-agent reconstruction UI with loading step animations, emotional wave chart, life chapters, waypoint timeline, and cross-journal semantic link cards.

### 👤 User Profiles
- Editable profile with bio, location, website, Instagram, and Twitter fields.
- Auto-generated color-gradient avatar from user initials.
- Favorites/bookmarks system for journals.

### 💬 Community Chat
- Real-time Socket.IO community chat rooms.
- Persistent message history via MongoDB.

### 🔐 Authentication
- Supabase Auth for secure user sessions.
- JWT-based API authorization on all protected routes.

---

## 🛠️ Tech Stack & AI Models

### AI-Agent Infrastructure (NVIDIA NIM APIs)
| Model | Role |
|---|---|
| `nvidia/nv-embed-v1` | 4096-dim semantic embeddings for RAG memory indexing |
| `microsoft/phi-4-multimodal-instruct` | Multimodal image scene analysis & caption generation |
| `nvidia/mistral-nemo-12b-instruct` | Emotion analysis, life chapter grouping, narrative synthesis |
| `nvidia/rerank-qa-mistral-4b` | Relevance-based reranking for semantic memory searches |

### Frontend
- **HTML5 & CSS3** — Glassmorphism cards, CSS variables, flex/grid systems, glowing animations
- **Vanilla JavaScript (ES Modules)** — Modular scripts, dynamic DOM rendering, Leaflet map integration
- **Supabase JS SDK** — Secure session management, JWT tokens
- **Leaflet.js** — Interactive travel route maps with custom marker pins

### Backend
- **Node.js & Express** — REST API server, AI agent pipeline orchestration
- **MongoDB (Mongoose)** — Document storage for journals, AI memory chunks, story outputs, relationships, user profiles
- **Multer (Disk Storage)** — Multi-field image uploads stored in `Backend/uploads/`
- **Socket.IO** — Real-time community chat rooms
- **Supabase Admin SDK** — Server-side JWT verification middleware

### Key Backend Modules
| File | Purpose |
|---|---|
| `agents/visionAgent.js` | PHI-4 multimodal image analysis |
| `agents/memoryAgent.js` | NV-Embed chunking, indexing & reranked retrieval |
| `agents/timelineAgent.js` | Chronological journey reconstruction |
| `agents/emotionAgent.js` | Sentiment mapping & personality traits |
| `agents/narrativeAgent.js` | Cinematic story generation (5 modes) |
| `orchestration/orchestrator.js` | Pipeline coordinator & cross-journal linking |
| `middleware/gridfsStorage.js` | Disk-based multer upload configuration |
| `middleware/verifySupabase.js` | JWT auth middleware |
| `models/AIMemoryChunk.js` | Semantic vector storage |
| `models/AIStoryOutput.js` | Generated story persistence |
| `models/JournalRelationship.js` | Cross-journal semantic links |
| `models/GeneratedInsight.js` | Travel personality & life chapter insights |

---

## 🚀 How to Run Locally

### Prerequisites
- [Node.js](https://nodejs.org/en) v18+ installed
- A running **MongoDB** instance (local `mongod` on port `27017` or MongoDB Atlas URI)
- A **Supabase** project with Email auth enabled
- **NVIDIA NIM API keys** (set in `.env`)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/your-username/TravelLog-Travel_Journal.git
cd TravelLog-Travel_Journal/Backend
npm install
```

### 2. Configure Environment Variables

Create `Backend/.env` (already gitignored) with:

```env
MONGODB_URI=mongodb://localhost:27017/travellog
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-supabase-service-role-key
PORT=5000

# NVIDIA NIM API Keys
NV_EMBED_API=nvapi-...
PHI4_MULTIMODAL_API=nvapi-...
MISTRAL_NEMOTRON_API=nvapi-...
RERANK_QA_API=nvapi-...
```

### 3. Start MongoDB

Make sure your MongoDB instance is running:

```bash
# Local MongoDB
mongod
```

Or use a MongoDB Atlas connection string in your `.env`.

### 4. Start the Backend Server

```bash
cd Backend
npm start
# OR
node server.js
```

The server starts at **`http://localhost:5000`** and serves the frontend as static files automatically.

### 5. Open the App

Navigate to **`http://localhost:5000`** in your browser. No separate frontend server needed — Express serves all static files.

---

## 📁 Project Structure

```
TravelLog-Travel_Journal/
├── Backend/
│   ├── agents/
│   │   ├── visionAgent.js          # PHI-4 multimodal image analysis
│   │   ├── memoryAgent.js          # NV-Embed RAG memory system
│   │   ├── timelineAgent.js        # Journey timeline reconstruction
│   │   ├── emotionAgent.js         # Sentiment & personality mapping
│   │   └── narrativeAgent.js       # Cinematic story generation
│   ├── ai-services/                # NVIDIA NIM HTTP client
│   ├── controllers/                # Route controllers
│   ├── middleware/
│   │   ├── gridfsStorage.js        # Multer disk upload config
│   │   └── verifySupabase.js       # JWT auth middleware
│   ├── models/                     # Mongoose schemas
│   ├── orchestration/
│   │   └── orchestrator.js         # Multi-agent pipeline coordinator
│   ├── routes/                     # Express API routes
│   ├── socket/
│   │   └── chat.socket.js          # Real-time Socket.IO chat
│   ├── uploads/                    # Uploaded images (gitignored)
│   ├── db.js                       # MongoDB connection
│   ├── server.js                   # Express app entry point
│   └── .env                        # Environment config (gitignored)
├── Frontend/
│   ├── Css/
│   │   ├── aiReconstruction.css    # AI panel glassmorphic styles
│   │   ├── dashboard.css           # Dashboard, mind map, calendar
│   │   ├── journal.css             # Journal form, archive, viewer modal
│   │   ├── community.css           # Chat UI styles
│   │   ├── index.css               # Landing page styles
│   │   └── logreg.css              # Login / Register styles
│   ├── Js/
│   │   ├── aiReconstruction.js     # AI Memory Reconstruction UI logic
│   │   ├── auth.js                 # Supabase auth, avatar, session
│   │   ├── dashboard.js            # Mind map, calendar, profile
│   │   ├── journal.js              # Journal form, archive, viewer
│   │   ├── community.js            # Socket.IO chat client
│   │   ├── map.js                  # Leaflet map helpers
│   │   ├── modal.js                # Shared modal utilities
│   │   └── profile.js              # Profile edit logic
│   ├── dashboard.html
│   ├── journal.html
│   ├── community.html
│   ├── index.html
│   ├── login.html
│   └── register.html
└── README.md
```

---

## 🎨 Design System

- **Color Palette**: Cyan `#38bdf8` · Green `#22c55e` · Amber `#fbbf24` · Red `#f87171`
- **Background**: Multi-radial dark gradient (`#020617` → `#0f172a`)
- **Typography**: Poppins (400 / 500 / 600 / 700 / 800)
- **Cards**: Glassmorphism with `backdrop-filter: blur(14px)` and subtle glow borders
- **Animations**: CSS micro-animations, hover lifts, glowing transitions

---

## 🔑 Architecture Notes

- **`auth.js`**: Centrally handles all Supabase logic, auto-swaps Login buttons for user avatar badges, manages session tokens for all API calls.
- **Image uploads** use disk-based `multer` storage (`Backend/uploads/`) served via `GET /images/:filename`.
- **AI pipeline** runs asynchronously — journal indexing happens in the background after save so it never blocks the user.
- **Cross-journal memory linking** uses cosine similarity on NV-Embed vectors to automatically connect related trips across years.
