# Architecture

This document describes the high-level architecture of the Singularity Index Dashboard.

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (React)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│  │   Home   │  │ NewsFeed │  │  JARVIS  │  │  Alerts   │  │
│  │  (HUD)   │  │  (RSS)   │  │ (Voice)  │  │(Detector) │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬─────┘  │
│       │              │              │               │        │
│       └──────────────┴──────────────┴───────────────┘        │
│                           tRPC Client                        │
└───────────────────────────────┬──────────────────────────────┘
                                │ HTTP (JSON-RPC)
┌───────────────────────────────┴──────────────────────────────┐
│                       SERVER (Express + tRPC)                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│  │  News    │  │  Alerts  │  │  JARVIS  │  │  Daily    │  │
│  │ Router   │  │  Router  │  │  Router  │  │  Update   │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬─────┘  │
│       │              │              │               │        │
│  ┌────┴─────┐  ┌────┴──────┐ ┌────┴─────┐  ┌─────┴─────┐  │
│  │newsParser│  │breakthrough│ │LLM/Voice │  │dailyUpdate│  │
│  │enricher  │  │ Detector  │ │  claude   │  │           │  │
│  └────┬─────┘  └────┬──────┘ │  gemini   │  └─────┬─────┘  │
│       │              │        └────┬─────┘         │        │
└───────┼──────────────┼─────────────┼───────────────┼────────┘
        │              │             │               │
   ┌────┴────┐    ┌────┴────┐  ┌────┴────┐    ┌────┴────┐
   │  MySQL  │    │  MySQL  │  │  Forge  │    │   S3    │
   │  (news) │    │ (alerts)│  │  (LLM)  │    │(storage)│
   └─────────┘    └─────────┘  └─────────┘    └─────────┘
```

## Data Flow

### News Pipeline

1. **Fetch** — `newsParser.ts` pulls RSS feeds from 25+ sources every hour
2. **Filter** — Noise keywords and category detection remove irrelevant content
3. **Store** — Articles saved to `news_articles` table with deduplication
4. **Enrich** — `newsEnricher.ts` uses LLM to add summaries, relevance scores, source tiers
5. **Detect** — `breakthroughDetector.ts` scores articles for breakthrough potential
6. **Alert** — High-scoring articles trigger notifications to the owner

### SRI Calculation (Client-side)

1. Static data points from `lib/data.ts` (historical metrics)
2. `sriCalculator.ts` fits a logistic curve to historical SRI values
3. Three scenarios (optimistic/base/conservative) extrapolate future dates
4. CountdownTimer displays the result with real-time countdown

### JARVIS Voice Flow

1. User activates via wake word ("JARVIS") or button press
2. Audio recorded via `useVoiceRecorder` hook (WebRTC)
3. Base64 audio sent to `jarvis.processVoice` mutation
4. Server: upload to S3 → Whisper transcription → LLM response
5. Client: Web Speech API synthesizes the response

## Key Design Decisions

| Decision           | Rationale                                               |
| ------------------ | ------------------------------------------------------- |
| tRPC over REST     | End-to-end type safety, no code generation needed       |
| Client-side SRI    | Instant scenario switching without server round-trips   |
| RSS over APIs      | Free, no rate limits, works with academic sources       |
| LLM enrichment     | Consistent quality scoring across heterogeneous sources |
| Lazy-loaded panels | Fast initial load for the HUD dashboard                 |
| SVG-based timer    | Pixel-perfect "eye" pattern impossible with CSS alone   |

## Database Schema

Two primary tables:

- `news_articles` — RSS articles with enrichment metadata
- `breakthrough_alerts` — Detected breakthroughs with severity scoring

See `drizzle/schema.ts` for the full schema definition.

## Testing Strategy

- **Unit tests** — Business logic (SRI calculator, breakthrough scoring, news parsing)
- **Integration tests** — tRPC procedures with mocked dependencies
- **114 tests** covering all critical paths

Run with `pnpm test`.
