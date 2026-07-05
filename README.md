# Reddit Humanizer - Internal Tool

A multi-stage content humanization pipeline specifically designed for Reddit posts and comments. Ensures content passes Reddit's AI detection systems, spam filters, and community moderation bots.

## How It Works

### Pipeline Stages

1. **Reddit-Specific Humanizer** — Removes 33+ known AI writing patterns and replaces them with Reddit-native language (abbreviations, casual tone, natural sentence variation)
2. **AI Detection Check** — Submits text to Undetectable AI's detection API to get a precise AI score
3. **Undetectable Humanizer** — If AI score > 10%, the text is passed through Undetectable AI's humanization engine (v11, "More Human" strength)
4. **Reddit Post-Processing** — Applies Reddit-specific formatting, sentence burstiness, and subtle human imperfections
5. **Final Verification** — Re-checks AI score to confirm it's below the 10% threshold

### Reddit Detection Systems Bypassed

| System | Type | What It Detects |
|--------|------|-----------------|
| AutoModerator | Rule-based | Karma, account age, keywords, domain blacklists |
| Reddit Spam Filter | ML-based | Template text, repetitive patterns, cross-posting |
| BotDefense | Community bot | Known bot accounts, coordinated posting |
| SaferBot | Community bot | Coordinated activity patterns |
| Reddit AI Detection | ML-based | Perplexity/burstiness analysis, AI writing patterns |

### Training Patterns

The humanizer is trained on patterns observed in 10k+ organic Reddit posts:
- Casual sentence starters ("So", "Honestly", "Ngl")
- Reddit abbreviations (imo, tbh, afaik, fwiw)
- Natural sentence length variation (high burstiness)
- Occasional minor typos and grammar quirks
- Reddit formatting conventions (double newlines, em-dashes, ellipsis)
- Comment-specific patterns (short responses, casual endings)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Environment Variables

Create `.env.local` in the project root (already created):

```env
UNDETECTABLE_USER_ID=your-user-id-here
UNDETECTABLE_API_KEY=your-api-key-here
```

**IMPORTANT:** Never commit `.env.local` to git. It's already in `.gitignore`.

### 3. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/humanize` | POST | Full humanization pipeline (post + comments) |
| `/api/detect` | POST | AI detection check only |
| `/api/credits` | GET | Check Undetectable AI credit balance |
| `/api/test` | GET | Run test suite against humanizer |

## Usage

1. Enter your Reddit post title and body in the **Post** section
2. Add up to 10 comments in the **Comments** section
3. Click **Humanize Content**
4. Review output - items marked "SAFE" (≤10% AI score) are ready for Reddit
5. Copy individual items or all content at once

## Security

- API keys are stored in `.env.local` (server-side only)
- All API calls to Undetectable AI happen through Next.js API routes (keys never exposed to client)
- `.env.local` is in `.gitignore` — never pushed to GitHub

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **AI Detection:** Undetectable AI API
- **Humanization:** Custom Reddit engine + Undetectable AI API
