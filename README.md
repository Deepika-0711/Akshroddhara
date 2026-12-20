# ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara)
### *ಅಳಿದ ಅಕ್ಷರಗಳಿಗೆ ಮರುಜೀವ*
**AI-Assisted Kannada Historical Document Restoration Web Application**

---

## 📜 Project Overview

**Aksharoddhaara** (ಅಕ್ಷರೋದ್ಧಾರ) is a specialized digital preservation platform engineered to improve the readability, extraction, and paleographic study of damaged Kannada historical records—including stone inscriptions (*ಶಿಲಾಶಾಸನ*), copper plates (*ತಾಮ್ರಶಾಸನ*), and palm-leaf manuscripts (*ತಾಳೆಗರಿ*).

Historical Kannada epigraphy spans more than 1,500 years—from the 5th-century Kadamba era (Halmidi inscription) through the Badami Chalukyas, Gangas, Rashtrakutas, Hoysalas, and Vijayanagara empires. With over 25,000 recorded inscriptions in Karnataka, countless documents suffer from natural weathering, lichen growth, fractures, ink fading, and physical erosion.

Aksharoddhaara applies modern computer vision, optical character recognition (OCR), and human-in-the-loop AI assistance while enforcing strict ethical boundaries: **AI hypotheses are never confused with original historical facts, and machine predictions never silently overwrite damaged sources.**

---

## ✨ Features

### Currently Implemented (Phase 1)
- **Bilingual Visual Identity & Cultural Aesthetics:**
  - Designed around warm ivory and parchment tones (`#FAF7F2`), deep forest green (`#143426`), and muted antique gold (`#C5A059`).
  - Native Kannada Unicode typography powered by Google Fonts (`Noto Serif Kannada` and `Anek Kannada`).
  - Elegant, responsive design optimized across desktop, tablet, and mobile breakpoints.
- **Scholarly Landing Page:**
  - **Hero Section:** Features authentic high-resolution digital preservation laboratory imagery juxtaposing ancient palm-leaf folios with spectral restoration scanning.
  - **Restoration Pipeline (4 Stages):** Explains the four key steps: Document Upload, Readability Enhancement, Kannada Text Extraction, and Uncertain Text Review.
  - **Preservation Principles:** Explicitly defines the four core ethical rules (Source Image Preservation, Separation of Hypotheses from Ground Truth, Mandatory Human Review Flags, and Zero Synthetic Hallucination).
  - **Historical & Epigraphical Context:** Documents Karnataka's epigraphical heritage and the mission to protect vulnerable inscriptions.
- **Interactive Document Workspace:**
  - **Drag-and-Drop Ingest:** Accepts standard image formats (`.png`, `.jpg`, `.jpeg`, `.webp`).
  - **File Size Validation:** Enforces a 15 MB limit with immediate user feedback.
  - **Live Image Preview & Inspection:** Computes and displays filename, exact natural pixel dimensions (`width × height`), aspect ratio, and formatted byte size.
  - **Full-Screen Modal Inspector:** Inspect delicate stone incisions and manuscript folios with full-screen zoom.
  - **Archival Specimen Selector:** Test immediately with bundled high-resolution specimens:
    1. *Chalukya Stone Epigraph* (Hangal, 7th–8th C. CE)
    2. *Halegannada Folio* (17th C. Paper Manuscript)
  - **Image Removal:** Easily discard and replace documents with clean memory disposal (`URL.revokeObjectURL`).
  - **Action Pipeline Controls:** "Enhance Image" and "Extract Kannada Text" (disabled when empty).
  - **Transparent Phase Roadmap Modal:** Displays live responses from backend integration endpoints without fabricating OCR results or false confidence metrics.
- **Express Backend Architecture:**
  - `GET /api/health`: Comprehensive health check with subsystem readiness mapping.
  - `GET /api/documents/status`: Document gateway status and processing capabilities.
  - `POST /api/documents/upload`: Multer-backed document upload with format & size verification.
  - `POST /api/documents/enhance`: Integration hook for Phase 2 image enhancement pipeline.
  - `POST /api/documents/extract-text`: Integration hook for Phase 2 Kannada OCR engine.
  - Centralized error handling, CORS configured for local Vite development, and request duration logging.

### Planned Features (Phase 2 & Phase 3)
- **Phase 2: Vision & OCR Engine:**
  - Local adaptive binarization (Sauvola / Niblack algorithms) tailored for unevenly weathered stone surfaces and palm leaves.
  - Shading correction, shadow suppression, and stroke edge recovery.
  - Specialized epigraphical Kannada OCR (Halegannada glyph segmentation, conjunct recognition, and ligature parsing).
  - Per-character confidence heatmaps.
- **Phase 3: Scholar Verification & Reconstruction:**
  - Side-by-side paleographer bench comparing raw document vs. enhanced layer vs. OCR output.
  - Contextual glyph reconstruction suggestions with strict provenance tags.
  - Export to TEI-XML, EpiDoc, and Unicode plaintext with confidence annotations.

---

## 🏛️ Preservation Principles

1. **Original Image Preserved:** The original document photograph or scan remains immutable.
2. **Strict Distinction:** Extracted historical characters are typographically separated from machine-suggested letters.
3. **Scholarly Flags:** Faded, uncertain, or fragmented characters trigger mandatory human review flags.
4. **No Automated Truth:** Machine hypotheses are investigative aids, never treated as historical fact.

---

## 📋 Prerequisites

- **Node.js**: v18.0.0 or later (Tested on Node.js v24.15.0)
- **npm**: v9.0.0 or later (Tested on npm 11.12.1)
- Modern web browser (Chrome, Edge, Firefox, Safari)

---

## 🚀 Installation & Setup

### 1. Clone or Open the Repository
```bash
cd Aksharoddhaara
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

---

## 💻 Running the Application

### Option A: Run Backend and Frontend in Separate Terminals

#### Terminal 1 — Backend (Express Server)
```bash
cd backend
npm start
```
*Backend will start on: `http://localhost:5000`*  
*Health Check: `http://localhost:5000/api/health`*

#### Terminal 2 — Frontend (Vite + React)
```bash
cd frontend
npm run dev
```
*Frontend will start on: `http://localhost:5173`*

Open your browser and navigate to **`http://localhost:5173`**.

---

## 📡 API Endpoints

| Method | Endpoint | Description | Phase |
|---|---|---|---|
| `GET` | `/api/health` | System health check, project info & capability map | Phase 1 (Active) |
| `GET` | `/api/documents/status` | Current processing engine status | Phase 1 (Active) |
| `POST` | `/api/documents/upload` | Validates document image, returns file metadata | Phase 1 (Active) |
| `POST` | `/api/documents/enhance` | Integration endpoint for image enhancement | Phase 2 Hook |
| `POST` | `/api/documents/extract-text` | Integration endpoint for Kannada OCR extraction | Phase 2 Hook |

---

## 📂 Project Directory Structure

```
Aksharoddhaara/
├── backend/
│   ├── .env.example                # Backend environment configuration template
│   ├── .env                        # Local environment variables
│   ├── package.json                # Express, Multer, CORS, Dotenv dependencies
│   └── src/
│       ├── server.js               # Express server entry point & middleware mounting
│       ├── config/
│       │   └── env.js              # Environment variable parser & config loader
│       ├── middleware/
│       │   ├── errorHandler.js     # Centralized error handler with Multer support
│       │   └── upload.js           # Multer upload config (limits & mime filter)
│       └── routes/
│           ├── health.js           # GET /api/health endpoint
│           └── documents.js        # Document upload and integration endpoints
├── frontend/
│   ├── index.html                  # HTML entry point with Kannada fonts & SEO tags
│   ├── package.json                # React 19, Vite, Tailwind CSS, Lucide dependencies
│   ├── vite.config.js              # Vite bundler config with /api proxy to :5000
│   ├── tailwind.config.js          # Custom parchment, forest green, and gold palette
│   ├── postcss.config.js           # PostCSS configuration
│   ├── public/
│   │   ├── favicon.svg             # Custom Kannada 'ಅ' brand favicon
│   │   ├── assets/
│   │   │   └── hero-manuscript.jpg # Hero laboratory manuscript visual
│   │   └── samples/
│   │       ├── chalukya-stone-epigraph.jpg        # Archival stone sample
│   │       └── halegannada-paper-manuscript.jpg  # Archival paper manuscript sample
│   └── src/
│       ├── main.jsx                # React root bootstrap
│       ├── App.jsx                 # App shell, routing state & layout manager
│       ├── index.css               # Global styles, parchment accents, fonts
│       ├── services/
│       │   └── api.js              # Fetch client communicating with Express backend
│       ├── pages/
│       │   ├── LandingPage.jsx     # Landing page (Hero, Workflow, Ethics, About)
│       │   └── WorkspacePage.jsx   # Document workspace & restoration laboratory
│       └── components/
│           ├── Navbar.jsx          # Header with branding, live API status, nav links
│           ├── HeroSection.jsx     # Hero section with headline and visual layout
│           ├── HowItWorks.jsx      # 4-stage restoration workflow breakdown
│           ├── PreservationPrinciples.jsx # Core epigraphical preservation ethics
│           ├── AboutSection.jsx    # Historical context from Halmidi to Vijayanagara
│           ├── Footer.jsx          # Comprehensive footer with links and attribution
│           ├── Toast.jsx           # Non-blocking feedback notification component
│           ├── PhaseRoadmapModal.jsx # Honest development roadmap status modal
│           └── workspace/
│               ├── Dropzone.jsx              # Drag-and-drop & file browser input
│               ├── ImagePreviewCard.jsx      # Image preview, natural dimensions, zoom
│               ├── SampleManuscriptPicker.jsx# Instant archival specimen selector
│               └── WorkspaceActions.jsx      # Enhance & OCR triggers with disabled states
└── README.md                       # Comprehensive project documentation
```

---

## ⚠️ Current Limitations (Phase 1)

1. **Computer Vision & Binarization:** In this phase, the enhancement algorithms (adaptive thresholding, illumination correction) are defined as integration endpoints; their numerical image processing pipelines are scheduled for Phase 2.
2. **OCR Engine:** Historical Kannada OCR models (character segmentation and confidence classification) are scheduled for Phase 2. No synthetic readings or fake OCR transcriptions are displayed.
3. **Database:** No database is required for Phase 1. Documents are handled in memory without persistent file retention.

---

## 🗺️ Next Steps (Roadmap to Phase 2)

1. **Image Processing Pipeline:** Integrate OpenCV / Sharp.js / Python-free WASM modules for Sauvola local adaptive binarization, de-skewing, and CLAHE contrast enhancement.
2. **Kannada Epigraphical OCR:** Implement Kannada optical character recognition (integrating Tesseract Kannada models or custom ONNX runtime models for Kadamba/Halegannada script variants).
3. **Paleographer Review Workbench:** Build the interactive character matrix enabling scholars to inspect low-confidence glyphs alongside zoomed manuscript fragments.
