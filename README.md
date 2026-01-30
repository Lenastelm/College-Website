# UniFinder - University Search MVP

AI-powered university finder helping students discover and compare US universities based on personal criteria, costs, acceptance rates, and more.

![UniFinder Screenshot](docs/screenshot.png)

## Features

- 🔍 **Smart Search** - Filter universities by cost, location, climate, size, programs, and more
- 📊 **Transparent Scoring** - See exactly why each university matches your criteria
- 🤖 **AI Recommendations** - Get personalized reach/match/safety school suggestions
- 📈 **Side-by-Side Compare** - Compare up to 5 universities on all metrics
- 🌤️ **Live Weather** - See current weather and climate tags for each campus
- 💾 **Save & Track** - Save universities for later review

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL + Prisma ORM
- **AI**: OpenAI GPT-4o-mini
- **Weather**: OpenWeather API
- **Data**: US Department of Education College Scorecard

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database
- (Optional) OpenAI API key for AI recommendations
- (Optional) OpenWeather API key for weather data
- (Optional) College Scorecard API key for data import

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd unifinder

# Install dependencies
npm install

# Copy environment file
cp env.example.txt .env.local

# Edit .env.local with your values
# DATABASE_URL is required
# Other API keys are optional but enhance functionality
```

### Environment Variables

Create a `.env.local` file with:

```env
# Required
DATABASE_URL="postgresql://user:password@localhost:5432/unifinder?schema=public"

# Optional - for AI recommendations
OPENAI_API_KEY="sk-your-openai-api-key"

# Optional - for weather data
OPENWEATHER_API_KEY="your-openweather-api-key"

# Optional - for full data import
COLLEGE_SCORECARD_API_KEY="your-college-scorecard-api-key"

# Required for protected API endpoints
RATE_LIMIT_SECRET="your-secret-for-protected-endpoints"

# Optional
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Database Setup

```bash
# Generate Prisma client
npm run db:generate

# Run migrations (creates tables)
npm run db:migrate

# (Optional) View database in Prisma Studio
npm run db:studio
```

### Import Data

```bash
# Option 1: Import sample data (works without API keys)
npm run import:data -- --sample

# Option 2: Full import with College Scorecard API
npm run import:data

# Enrich with geo data (regions, climate estimates)
npm run import:geo

# Update weather data (requires OpenWeather API key)
npm run import:weather

# Or run all imports at once
npm run import:all
```

### Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Project Structure

```
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/               # API routes
│   │   │   ├── search/        # University search
│   │   │   ├── university/    # Single university details
│   │   │   ├── ai/recommend/  # AI recommendations
│   │   │   ├── compare/       # Compare universities
│   │   │   └── weather/       # Weather updates
│   │   ├── university/[id]/   # University detail page
│   │   ├── compare/           # Compare page
│   │   ├── saved/             # Saved universities page
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home/Search page
│   ├── components/            # React components
│   │   ├── ui/               # shadcn/ui base components
│   │   ├── FilterPanel.tsx   # Search filters
│   │   ├── UniversityCard.tsx # University card
│   │   ├── CompareTable.tsx  # Comparison table
│   │   ├── AIResults.tsx     # AI recommendations
│   │   └── ScoreDisplay.tsx  # Score visualization
│   ├── lib/                   # Utilities
│   │   ├── prisma.ts         # Prisma client
│   │   ├── scoring.ts        # Scoring algorithm
│   │   ├── validators.ts     # Zod schemas
│   │   └── utils.ts          # Helper functions
│   ├── store/                # Zustand state management
│   └── types/                # TypeScript types
├── scripts/                   # Data import scripts
│   ├── import_scorecard.ts   # College Scorecard import
│   ├── enrich_geo.ts         # Geo data enrichment
│   └── update_weather.ts     # Weather updates
├── prisma/
│   └── schema.prisma         # Database schema
└── env.example.txt           # Environment template
```

## API Routes

### `GET /api/search`

Search and filter universities.

**Query Parameters:**
- `query` - Text search (name, city, state)
- `states` - Comma-separated state codes
- `regions` - Comma-separated regions
- `climate` - warm, mild, or cold
- `budgetMax` - Maximum cost in USD
- `acceptanceRateMin/Max` - Acceptance rate range (0-1)
- `sizeCategory` - small, medium, or large
- `campusType` - urban, suburban, rural, college_town
- `programs` - Comma-separated program tags
- `gpa`, `satScore`, `actScore` - User profile for scoring
- `sortBy` - score, cost, acceptance, name, size
- `page`, `limit` - Pagination

### `GET /api/university/[id]`

Get detailed university information with score.

### `POST /api/ai/recommend`

Get AI-powered university recommendations.

**Body:**
```json
{
  "criteria": { /* same as search filters */ },
  "profile": {
    "gpa": 3.5,
    "satScore": 1200,
    "actScore": 26
  }
}
```

### `POST /api/compare`

Compare multiple universities.

**Body:**
```json
{
  "universityIds": ["id1", "id2", "id3"]
}
```

### `POST /api/weather/update` (Protected)

Update weather data. Requires `secret` in body.

## Scoring Algorithm

The scoring system is transparent and customizable:

1. **Metrics** are normalized to 0-100 scale
2. **Weights** can be adjusted by users
3. **Final score** = Σ(weight × metric)

Default weights:
- Cost: 20%
- Acceptance: 15%
- Weather: 10%
- Safety: 10%
- Outcomes: 20%
- Size: 5%
- Location: 10%
- Programs: 10%

Each score component includes an explanation visible to users.

## Data Sources

- **University Data**: [College Scorecard](https://collegescorecard.ed.gov/) (US Dept of Education)
- **Weather Data**: [OpenWeather API](https://openweathermap.org/)
- **Geo Data**: State-based regional classifications

## Updating Data

### Automated (Recommended)

Set up a cron job to run weather updates:

```bash
# Every 6 hours
0 */6 * * * cd /path/to/project && npm run import:weather
```

### Manual

```bash
# Full refresh
npm run import:data
npm run import:geo
npm run import:weather
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Disclaimer

Data provided is for informational purposes only. Always verify information directly with universities. Admission outcomes depend on many factors not captured in this tool.
