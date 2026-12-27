# Live voice

Google's Chirp 3 HD voices read the assistant's answers. For now only the owner
hears them; everyone else gets their browser's voice. The browser also takes
over whenever Google does not answer or `GOOGLE_TTS_API_KEY` is empty.

## Setup

1. In a [Google Cloud](https://console.cloud.google.com/) project with billing
   on, enable the
   [Cloud Text-to-Speech API](https://console.cloud.google.com/apis/library/texttospeech.googleapis.com).
2. Create an API key under
   [Credentials](https://console.cloud.google.com/apis/credentials) and restrict
   it to the Cloud Text-to-Speech API.
3. Save it as the secret `GOOGLE_TTS_API_KEY` and deploy again.
4. Set a [budget alert](https://console.cloud.google.com/billing/budgets). An
   alert only sends email; it does not stop spending.

## Voices and price

The list and the default are in `shared/voices.ts`. The owner can switch between
them in the assistant's panel; the choice is kept in that browser.

[Pricing](https://cloud.google.com/text-to-speech/pricing), checked 2026-12-27:
the first million characters a month are free, then $30 per million.

## Before opening it to visitors

- Count characters per user and for the whole site in the database. The limits
  in `server/rateLimit.ts` reset on every restart.
- Add Google to `/privacy`: it receives the text of the answers, not recordings.
- Change `speechProcedure` in `server/procedures.ts` and the `isOwner` check in
  `VoiceControl.tsx`.
