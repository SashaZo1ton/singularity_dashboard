# Singularity Index Dashboard

A real-time command center monitoring humanity's progress toward technological singularity. Built with a JARVIS-inspired HUD aesthetic, it aggregates data across six domains: **AI**, **Compute**, **Quantum Computing**, **Robotics**, **Nuclear Fusion**, and **Cybersecurity**.

## Overview

The dashboard calculates a **Singularity Readiness Index (SRI)** using a logistic extrapolation model fitted on 20+ historical data points. It provides three scenario projections (Optimistic, Base, Conservative) and a live countdown timer to the estimated singularity date.

Key features:

- **Real-time news aggregation** from 25+ curated RSS sources with LLM-powered enrichment
- **Breakthrough detection** — automatic alerts when significant advances are published
- **JARVIS voice assistant** — ask questions via voice (supports Russian and English)
- **Interactive visualizations** — radar charts, compute growth curves, fusion reactor status
- **Scenario modeling** — switch between optimistic/base/conservative projections
- **Audio-reactive UI** — ambient sounds, voice synthesis, wake-word activation

## Tech Stack

| Layer    | Technology                                                    |
| -------- | ------------------------------------------------------------- |
| Frontend | React 19, TypeScript, Tailwind CSS 4, Chart.js                |
| Backend  | Express 4, tRPC 11, Drizzle ORM                               |
| Database | MySQL (TiDB)                                                  |
| AI/LLM   | OpenAI GPT, Google Gemini, Anthropic Claude (via Manus Forge) |
| Voice    | Whisper (transcription), Web Speech API (synthesis)           |
| Storage  | AWS S3                                                        |
| Bundler  | Vite 6                                                        |
| Testing  | Vitest                                                        |

## Project Structure

```
├── client/src/
│   ├── components/       # UI components (CountdownTimer, NewsFeed, etc.)
│   ├── hooks/            # Custom hooks (useAudioEngine, useWakeWord, etc.)
│   ├── contexts/         # React contexts (ThemeContext)
│   ├── lib/              # Utilities (sriCalculator, data, trpc client)
│   └── pages/            # Page components (Home, NotFound)
├── server/
│   ├── routers/          # tRPC route modules (alerts, news, jarvis, dailyUpdate)
│   ├── routers.ts        # Root router composition
│   ├── newsParser.ts     # RSS feed aggregation & filtering
│   ├── newsEnricher.ts   # LLM-powered article enrichment
│   ├── breakthroughDetector.ts  # Breakthrough scoring & alerts
│   ├── dailyUpdate.ts    # Scheduled refresh & reporting
│   ├── db.ts             # Database query helpers
│   ├── storage.ts        # S3 file storage
│   └── _core/            # Framework internals (auth, LLM, SDK)
├── drizzle/              # Database schema & migrations
├── shared/               # Shared types & constants
└── vitest.config.ts      # Test configuration
```

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 9+

### Installation

```bash
pnpm install
```

### Environment Variables

Copy `.env.example` and fill in the required values:

```bash
cp .env.example .env
```

### Database Setup

```bash
pnpm db:push
```

### Development

```bash
pnpm dev
```

The app runs at `http://localhost:3000`.

### Testing

```bash
pnpm test
```

## News Sources

The dashboard aggregates news from authoritative first-party sources:

| Category      | Sources                                                                 |
| ------------- | ----------------------------------------------------------------------- |
| AI            | OpenAI Blog, HuggingFace, MIT Tech Review, TechCrunch AI, arXiv cs.AI   |
| Quantum       | The Quantum Insider, arXiv quant-ph, Nature Physics                     |
| Robotics      | The Robot Report, IEEE Spectrum Robotics, arXiv cs.RO                   |
| Fusion        | ANS Nuclear Newswire, World Nuclear News, Nature Energy                 |
| Compute       | Next Platform, Tom's Hardware, EE Times, Ars Technica                   |
| Cybersecurity | The Hacker News, SecurityWeek, BleepingComputer, Dark Reading, Schneier |

## SRI Calculation

The Singularity Readiness Index is computed as a weighted average of six domain scores:

| Domain        | Weight | Key Metrics                                    |
| ------------- | ------ | ---------------------------------------------- |
| AI            | 30%    | MMLU, SWE-bench, ARC-AGI, reasoning benchmarks |
| Compute       | 20%    | PetaFLOPs, cost per FLOP, cluster scale        |
| Quantum       | 15%    | Logical qubits, error rates, quantum volume    |
| Robotics      | 15%    | Unit count, autonomy level, cost per unit      |
| Fusion        | 10%    | Q-factor, plasma duration, investment          |
| Cybersecurity | 10%    | Incident frequency, AI safety maturity         |

Date extrapolation uses a logistic S-curve model with scenario-specific growth multipliers.

## License

Private — All rights reserved.
