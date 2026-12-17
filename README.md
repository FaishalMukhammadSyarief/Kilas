# Kilas

**Knowledge through Interactive Learning and Active Study**

Kilas is a local-first flashcard app. Start a review on Today or build a deck in Library. A new collection includes 20 cards across three editable starter decks.

## Run locally

Use Node.js 22.13+ on the 22.x line, or Node.js 24+, with npm.

```sh
npm ci
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5279 --strictPort
```

Open [Today](http://127.0.0.1:5279/today). Keep the same browser profile, hostname and port to access the same IndexedDB collection. There is no account or cloud sync. Clearing site data deletes the local collection.

## Learn

- Open Library → New deck → Add cards. Paste two spreadsheet columns or write one `question :: answer` pair per line.
- Start a daily or single-deck review. Flip with Space, then rate with 1–4. Again returns the card to the queue. Hard schedules tomorrow. Good and Easy start at three and seven days, then extend the interval. A card counts as mastered at seven days.
- Escape or Exit leaves the session. Resume from Today or the deck. Practice all and Practice saved use 1–2 and leave scheduling and daily goals unchanged.
- Settings controls theme, daily goal and flip direction. Reopen the same editor in the same tab to recover a draft after navigation or reload. Draft recovery depends on session storage. If a deck changed, check the destination and choose **Use current deck** before saving new cards. For a conflicting edit, copy the draft before reopening the latest card.

## Transfer and recovery

- **Settings → Collection transfer** uses `kilas-decks-v1`. Import creates separate copies and preserves existing decks. Folder names match after trimming, Unicode normalization and lowercasing.
- **Settings → Full backup → Back up** downloads `kilas-backup-v1`. This includes decks, cards, folders, sessions, daily history and preferences with their IDs. Keep the plain JSON file private and outside the browser. The sidebar preference and unsaved drafts are outside IndexedDB.
- **Restore** validates the file and previews its contents. **Replace data** replaces all six tables. If the collection changes during preview, reopen the file. After success, use **Download pre-restore copy** to recover the previous collection. Local recovery holds one copy until the next successful restore or site data removal. Restore preserves IDs and invalidates pending edits and ratings from earlier tabs.
- If local records are invalid, **Back up** downloads a `kilas-recovery-v1` snapshot for manual recovery. Keep this file. Only a validated `kilas-backup-v1` file can be restored. The same controls appear if the collection cannot load. After replacing invalid data, use **Download raw pre-restore data** to save the previous records.

## Validate

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

Tests run against a separate in-memory IndexedDB. Preview serves the production build from `dist/` on a separate origin. Design Lab is available only in development at `/design-lab`.

See the [repository guide](AGENTS.md), [architecture](docs/architecture.md), and [design system](docs/design-system.md).
