# YouTube Keyword Research Tool

A Next.js application for researching YouTube keywords using Google Trends data. Built with plain JavaScript (no TypeScript, JSX, or TSX).

## Features

- 🎯 **Niche-based keyword research** - Pre-configured niches (Gaming, Tech, Education, Finance, Health, Lifestyle, Cooking, Beauty, Music, DIY)
- 📈 **Interest over time graphs** - Visualize keyword trends with SVG charts
- 🔗 **Related topics & queries** - Discover rising and top related searches
- 🔑 **Content ideas generator** - Get video content suggestions for each keyword
- 🌍 **Multi-country support** - Research trends for specific countries/regions
- ⏱️ **Flexible time ranges** - From past hour to past 5 years

## Tech Stack

- **Next.js 14** (Pages Router)
- **React 18** (plain JavaScript with `React.createElement`)
- **google-trends-api** - Google Trends data fetching
- **Plain CSS** - No Tailwind, no CSS-in-JS

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
cd d:\ytshort
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```
ytshort/
├── package.json
├── next.config.js
├── pages/
│   ├── _app.js          # App wrapper
│   ├── index.js         # Main page (keyword research UI)
│   └── api/
│       └── trends.js    # API route for Google Trends data
├── styles/
│   └── globals.css      # Global styles
└── README.md
```

## Usage

1. **Select a niche** - Click on a niche tag (Gaming, Tech, Education, etc.)
2. **Or enter custom keywords** - Add your own comma-separated keywords
3. **Choose time range** - From past hour to past 5 years
4. **Select country/region** - Target specific markets
5. **Click "Analyze Trends"** - Fetch and visualize data

### Tabs

- **Interest Over Time** - SVG trend graphs for each keyword
- **Related Topics** - Rising and top related search topics
- **Keyword Ideas** - Content suggestions for each keyword

## API Endpoint

`GET /api/trends?keywords=["keyword1","keyword2"]&timeRange=today 1-m&geo=ID`

### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| keywords | JSON array | Yes | Array of keywords (max 5) |
| timeRange | string | No | Time range (default: `today 1-m`) |
| geo | string | No | Country code (default: `ID`) |

### Time Range Options

- `now 1-H` - Past hour
- `now 4-H` - Past 4 hours
- `now 1-d` - Past day
- `now 7-d` - Past 7 days
- `today 1-m` - Past 30 days
- `today 3-m` - Past 90 days
- `today 12-m` - Past 12 months
- `today 5-y` - Past 5 years

## Notes

- Google Trends has rate limits. If you get 429 errors, wait before retrying.
- Maximum 5 keywords per request (Google Trends limitation).
- Data is relative (0-100 scale), not absolute search volumes.
- The `google-trends-api` package is unofficial and may break if Google changes their API.

## License

MIT