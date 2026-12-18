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
- Use **Study now** on Today for the collection, or **Study deck** for one deck. Pick a mode, card selection and session size. Shuffle before starting to draw a random subset.
- **Free Review** lets you browse with ← and →, flip with Space, shuffle with S and swap sides with R. Finish shows how many distinct cards you viewed.
- **Mastery Mode** repeats a missed card at the end. After flipping, press 1 for Not yet or 2 for Remembered. Free Review and Mastery leave FSRS dates and the daily goal unchanged.
- **Spaced Repetition** takes due cards only. Flip with Space, then use 1–4 for Again, Hard, Good or Easy. The hints come from FSRS. Each rating counts toward the daily goal. Even a short delay like one minute means the card leaves this session and becomes available again when due.
- **Difficult** includes cards last rated Again, Hard or Not yet. Choose **Bookmarked** to study saved cards.
- Press Z to undo the latest rating while the player remains open, including on the summary screen. Escape or Exit pauses a session. Resume from Today, a deck or its setup screen.
- **Settings → Sound effects** previews the completion sound and adjusts volume. Card hovers are silent. Card flips play a quiet whoosh, and finishing a session plays a short musical theme. Use the speaker in the player for quick mute. Sound starts enabled at 40% and stays local to this browser.
- Settings controls theme, daily goal and flip direction. Reopen the same editor in the same tab to recover a draft after navigation or reload. Draft recovery depends on session storage. If a deck changed, check the destination and choose **Use current deck** before saving new cards. For a conflicting edit, copy the draft before reopening the latest card.

## Card content

- New single cards use Markdown. Existing cards and bulk input default to literal text. The Markdown switch applies to both sides. Select text before using a toolbar button, or type Markdown directly. Ctrl/Cmd+B and Ctrl/Cmd+I wrap a selection.
- Use `$x^2$` for inline math. Place `$$` on separate lines around display math. Use backticks for inline code or triple backticks on separate lines for code blocks. Each side allows 4,000 characters.
- Insert or paste PNG, JPEG or WebP images up to 12 MB each. Kilas resizes the longest edge to at most 1,600 pixels. Both sides share a limit of 3 million encoded image characters. Keep the generated `![description](image-1)` reference, edit its description or delete it to remove the image. Click a saved image to enlarge it. Remote images and raw HTML are disabled.
- After the production build loads online and finishes caching, it supports offline reloads on localhost or HTTPS. Keep the same origin and browser profile. Development mode requires Vite.

## Transfer and recovery

- **Settings → Collection transfer** uses `kilas-decks-v1`. Import creates separate copies and preserves existing decks. Folder names match after trimming, Unicode normalization and lowercasing. This portable format carries text, formatting, local images, due day and interval. Use full backups for precise FSRS times, memory state and logs.
- **Settings → Full backup → Back up** downloads `kilas-backup-v3`. This includes decks, cards with FSRS state, local images, folders, sessions, daily history, review logs and preferences with their IDs. Keep the plain JSON file private and outside the browser. Sidebar and sound preferences and unsaved drafts are outside IndexedDB.
- **Restore** validates the file and previews its contents. **Replace data** replaces all eight tables. Older v1 and v2 backups are accepted. Legacy due dates and intervals stay in place until the next scheduled rating starts FSRS. Older sessions have no detailed rating logs. If the collection changes during preview, reopen the file. After success, use **Download pre-restore copy** to recover the previous collection. Local recovery holds one copy until the next successful restore or site data removal. Restore preserves IDs and invalidates pending edits and ratings from earlier tabs.
- If local records are invalid, **Back up** downloads a `kilas-recovery-v1` snapshot for manual recovery. Keep this file. Only validated full backups can be restored. The same controls appear if the collection cannot load. After replacing invalid data, use **Download raw pre-restore data** to save the previous records.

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
