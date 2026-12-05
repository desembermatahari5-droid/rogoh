# YouTube Analytics Toolkit

A comprehensive Next.js application for YouTube content creators featuring **Keyword Research**, **Video Analysis**, **AI Content Generation**, and **Channel Analytics**. Built with plain JavaScript (no TypeScript, JSX, or TSX).

## 🚀 Features

### 1. 🎯 Keyword Research (`/`)
- **Niche-based research** - 11 pre-configured niches (Gaming, Tech, Education, Finance, Health, Lifestyle, Cooking, Beauty, Music, DIY, History & Mystery)
- **Custom keywords** - Enter your own comma-separated keywords (max 5)
- **Interest over time graphs** - SVG trend visualizations
- **Related topics & queries** - Rising and top related searches
- **Content ideas generator** - 5 video ideas per keyword
- **Multi-country support** - 14 regions including Indonesia, US, Worldwide
- **Flexible time ranges** - Past hour to past 5 years

### 2. 🔍 Video Analysis (`/video-analysis`)
Analyze any YouTube video using 9 specialized AI modules:
| Module | Description |
|--------|-------------|
| 🎣 **Hook Analyzer** | First 1-10s, curiosity gap, opening effectiveness |
| 📖 **Narrative Analyzer** | Story structure, conflict, climax, payoff |
| 🎭 **Storytelling Analyzer** | Narrative techniques, attention retention |
| 🎤 **Voice Analyzer** | Intonation, pace, emotion, pauses, emphasis |
| 👁️ **Visual Analyzer** | Composition, scene transitions, text & visuals |
| ✂️ **Editing Analyzer** | Cuts, zooms, transitions, pacing, sync |
| 🎨 **Style Analyzer** | Creator signature style, tone, diction patterns |
| 📊 **Retention Analyzer** | Predicted drop-off points & retention factors |
| 🔍 **YT-Anomali** | Niche detection, outlier filtering, 3 title patterns, 6 new title ideas |

**Input methods:** YouTube URL, Transcript/Script, or Video Description

### 3. 🤖 AI Generator (`/ai-generator`)
- Generate video scripts, titles, descriptions, tags
- Powered by configurable AI models

### 4. 📊 Analytics (`/analytics`)
- Channel performance tracking
- Video metrics visualization

## 🛠 Tech Stack

- **Next.js 14** (Pages Router)
- **React 18** (plain JavaScript with `React.createElement`)
- **google-trends-api** - Google Trends data fetching
- **googleapis** - YouTube Data API v3
- **axios** - HTTP client
- **Plain CSS** - No Tailwind, no CSS-in-JS
- **Python scripts** - Video analysis pipeline (Whisper, YOLO, PySceneDetect, OCR)

## 📦 Getting Started

### Prerequisites

- **Node.js 18+**
- **Python 3.10+** (for video analysis pipeline)
- **npm** or **yarn**
- **FFmpeg** (for video processing)
- **YouTube API credentials** (Google Cloud Console)

### Installation

```bash
# Clone repository
git clone https://github.com/yourusername/ytshort.git
cd ytshort

# Install Node.js dependencies
npm install

# Set up Python environment (for video analysis)
python -m venv .venv
.venv\Scripts\activate  # Windows
# source .venv/bin/activate  # Linux/Mac
pip install -r requirements.txt  # Create this file with: faster-whisper ultralytics opencv-python scenedetect pytesseract paddleocr torch

# Configure environment
cp .env.example .env.local
# Edit .env.local with your credentials
```

### Environment Variables (`.env.local`)

```env
# YouTube OAuth (Google Cloud Console → APIs & Services → Credentials)
YOUTUBE_CLIENT_ID=your_client_id
YOUTUBE_CLIENT_SECRET=your_client_secret
YOUTUBE_REDIRECT_URI=http://localhost:3000/api/auth/callback

# Nine Router API (optional - for AI features)
NINE_ROUTER_BASE_URL=http://localhost:20128/v1
NINE_ROUTER_API_KEY=your_api_key

# NextAuth
NEXTAUTH_SECRET=generate_random_string
NEXTAUTH_URL=http://localhost:3000
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Production Build

```bash
npm run build
npm start
```

## 📁 Project Structure

```
ytshort/
├── package.json
├── next.config.js
├── .gitignore
├── .env.example
├── README.md
├── YOUTUBE_API_SETUP.md
├── pages/
│   ├── _app.js                    # App wrapper with providers
│   ├── index.js                   # 🎯 Keyword Research
│   ├── video-analysis.js          # 🔍 Video Analysis (9 modules)
│   ├── ai-generator.js            # 🤖 AI Content Generator
│   ├── analytics.js               # 📊 Channel Analytics
│   ├── analytics-new.js           # New analytics UI
│   └── api/
│       ├── trends.js              # Google Trends endpoint
│       ├── auth/                  # YouTube OAuth
│       ├── video/
│       │   ├── analyze.js         # Video analysis modules
│       │   ├── yt-anomali.js      # YT-Anomali endpoint
│       │   ├── info.js            # Video metadata
│       │   ├── ingest.js          # URL ingestion (yt-dlp)
│       │   ├── transcribe.js      # Transcription
│       │   ├── ocr.js             # Text detection
│       │   ├── scenes/            # Scene detection
│       │   ├── visual/            # Visual analysis
│       │   └── ffmpeg/            # FFmpeg processing
│       └── youtube/               # YouTube Analytics API
├── scripts/                       # Python video analysis pipeline
│   ├── detect_scenes.py           # PySceneDetect
│   ├── ingest.py                  # yt-dlp download
│   ├── transcribe.py              # Faster-Whisper
│   ├── ocr.py                     # PaddleOCR/Tesseract
│   └── visual/
│       ├── extract_frames.py      # Frame extraction
│       ├── detect_objects.py      # YOLO detection
│       ├── text_detection.py      # EAST/Tesseract
│       ├── detect_faces.py        # Face detection
│       ├── motion_detection.py    # Optical flow
│       ├── scene_classification.py
│       ├── color_analysis.py
│       ├── blur_detection.py
│       ├── background_subtraction.py
│       └── optical_flow.py
├── styles/
│   ├── globals.css                # Main styles
│   ├── youtube-studio.css         # YouTube Studio theme
│   └── globals-youtube-studio.css
└── lib/
    └── skill-loader.js            # Skill system loader
```

## 🎯 Usage Guide

### Keyword Research
1. Select a niche tag (e.g., Gaming, Tech, Education)
2. Or enter custom keywords (comma-separated, max 5)
3. Choose time range (Past Hour → Past 5 Years)
4. Select country/region
5. Click **"Analyze Trends"**
6. Explore 3 tabs: **Interest Over Time**, **Related Topics**, **Keyword Ideas**

### Video Analysis
1. Go to `/video-analysis`
2. Choose input type: **YouTube URL**, **Transcript**, or **Description**
3. For **YT-Anomali**: Paste video titles with views (format: `Title | Views | Shorts/Long`)
4. Select analysis modules (all 9 by default)
5. Click **"Analyze"**
6. Switch between module tabs to view results
7. Results auto-saved to localStorage (last 20 analyses)

### YT-Anomali Input Format
```
Video Title 1 | 150000 | shorts
Video Title 2 | 89000 | long
Video Title 3 | 234000 | shorts
```

## 🔧 API Endpoints

### Google Trends
```
GET /api/trends?keywords=["kw1","kw2"]&timeRange=today 1-m&geo=ID
```

### Video Analysis
```
POST /api/video/analyze
{ "module": "hook", "input": "...", "inputType": "url", "videoData": {}, "skills": [...] }
```

### YT-Anomali
```
POST /api/video/yt-anomali
{ "videoTitles": [...], "channelName": "...", "videosData": [...] }
```

### YouTube OAuth
```
GET /api/auth/youtube          # Initiate OAuth
GET /api/auth/callback         # OAuth callback
```

## 📊 Video Analysis Pipeline (Python)

Run individual analysis scripts:

```bash
# Activate venv first
.venv\Scripts\activate

# Scene detection
python scripts/detect_scenes.py "video.mp4" 27.0 1.0

# Frame extraction
python scripts/visual/extract_frames.py "video.mp4" --interval 2 --max-frames 30

# Transcription
python scripts/transcribe.py "video.mp4" --model base --language id

# Object detection
python scripts/visual/detect_objects.py "video.mp4" --model yolov8n.pt --confidence 0.5

# Text detection (OCR)
python scripts/visual/text_detection.py "video.mp4" --model east --interval 30
```

Outputs saved to: `visual_frames/`, `visual_objects/`, `visual_text/`, `transcription/`, `scenes.csv`, `scene_images/`

## 🔐 YouTube API Setup

See [YOUTUBE_API_SETUP.md](YOUTUBE_API_SETUP.md) for detailed instructions:
1. Create Google Cloud Project
2. Enable YouTube Data API v3, YouTube Analytics API
3. Configure OAuth Consent Screen
4. Create OAuth 2.0 Client ID
5. Add credentials to `.env.local`

## ⚠️ Important Notes

- **Large files ignored**: `node_modules/`, `.venv/`, `.next/`, `visual_*/`, `*.mp4`, `*.pt` (see `.gitignore`)
- **Secrets protected**: `.env.local` is gitignored - never commit real credentials
- **Python deps**: Create `requirements.txt` for the video analysis pipeline
- **Model weights**: Download `yolov8n.pt` for object detection
- **FFmpeg required**: Install FFmpeg for video processing scripts

## 📝 License

MIT License - Feel free to use and modify for your projects.