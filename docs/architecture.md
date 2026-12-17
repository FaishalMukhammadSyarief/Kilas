# Architecture

Kilas is a local-first React, TypeScript and Vite SPA. React Router places Today, Library, deck details and Settings in a persistent workspace. The Study Player at `/study/:id` is a sibling route with its own layout. Static hosts should serve `index.html` for client routes.

## Module boundaries

- `app/` composes routes, sidebar and mobile drawer. Bookmarks, Archive and folder routes share the Library view. Design Lab is lazy-loaded only during development.
- `features/decks/` owns the collection context, gallery, deck details and card editor. The provider subscribes to Dexie with a live query above both layouts. It refreshes the calendar date on focus and at 30-second intervals.
- `features/today/` derives the daily queue and recent decks. `features/library/` scopes results before filtering and sorting. `features/study/` manages a study round, shortcuts and completion. `features/settings/` handles preferences and file transfer.
- `data/` defines IndexedDB version 1. Starter decks are inserted only when creating the database. Deck counts derive from card records. Each review transaction checks the current session, updates the card schedule, removes overlapping scheduled work, and records completed reviews by local date. Daily history survives later collection edits.
- `engine/` defines calendar dates, rating intervals and queue order independently of React and storage. A repeat goes to the end. The other ratings remove the current card. Intervals are capped at 365 days.
- `shared/ui/` holds reusable primitives and `styles/` owns tokens and global CSS.

## Sessions and transfer

Daily reviews and each deck's review, practice and saved-card queues have independent identifiers. Resuming a review appends newly due cards after pending ones. Practice leaves the schedule and history untouched. Archiving a deck or deleting a card removes its pending questions.

The `kilas-decks-v1` JSON format contains decks with nested cards, folder names, bookmarks and schedules. Import validates the file, assigns fresh IDs and avoids name collisions in one transaction. Session history and preferences are browser-local.
