# Kilas

**Knowledge through Interactive Learning and Active Study**

Kilas is a local-first flashcard app. Start a review on Today or build a deck in Library. A new collection includes 20 cards across three editable starter decks.

## Run locally

Use Node.js 22.13+ on the 22.x line, or Node.js 24+, with npm.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5279 --strictPort
```

Open [Today](http://127.0.0.1:5279/today). Keep the same browser profile, hostname and port to access the same IndexedDB collection. There is no account or cloud sync. Clearing site data deletes the local collection.

## Learn

- Open Library → New deck → Add cards. Paste two spreadsheet columns or write one `question :: answer` pair per line.
- Start a daily or single-deck review. Flip with Space, then rate with 1–4. Again returns the card to the queue. Hard schedules tomorrow. Good and Easy start at three and seven days, then extend the interval. A card counts as mastered at seven days.
- Escape or Exit leaves the session. Resume from Today or the deck. Practice all and Practice saved use 1–2 and leave scheduling and daily goals unchanged.
- Settings controls theme, daily goal and flip direction. Export saves decks, card text, bookmarks and schedules in a plain JSON file. Import creates copies. Activity history, sessions and settings stay local.

## Validate

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

Preview serves the production build from `dist/` on a separate origin. Design Lab is available only in development at `/design-lab`.

See the [repository guide](AGENTS.md), [architecture](docs/architecture.md), and [design system](docs/design-system.md).
