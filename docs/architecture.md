# Architecture

Kilas is a local-first React, TypeScript and Vite SPA. React Router places Today, Library, deck details and Settings in a persistent workspace. The Study Player at `/study/:id` is a sibling route with its own layout. Static hosts should serve `index.html` for client routes.

## Module boundaries

- `app/` composes routes, sidebar and mobile drawer. Bookmarks, Archive and folder routes share the Library view. Design Lab is lazy-loaded only during development.
- `features/decks/` owns the collection context, gallery, deck details and card editor. The provider subscribes to Dexie with a live query above both layouts. It refreshes the calendar date on focus and at 30-second intervals.
- `features/today/` derives the daily queue and recent decks. `features/library/` scopes results before filtering and sorting. `features/study/` manages a study round, shortcuts and completion. `features/settings/` handles preferences and file transfer.
- `data/` defines IndexedDB version 2. Starter decks are inserted only when creating the database. Deck counts derive from card records. Each review transaction checks the current session, updates the card schedule, removes overlapping scheduled work, and records completed reviews by local date. Daily history survives later collection edits.
- `engine/` defines calendar dates, rating intervals and queue order independently of React and storage. A repeat goes to the end. The other ratings remove the current card. Intervals are capped at 365 days.
- `shared/ui/` holds reusable primitives and `styles/` owns tokens and global CSS.

## Integrity and session lifecycle

Version 2 assigns revision tokens to existing decks, cards, preferences and sessions. It keeps legacy IDs and distinguishes colliding folder and deck names with numeric suffixes. The upgrade keeps valid queue entries in order and removes duplicates and missing references from mixed queues. Unusable rows, including orphaned cards and sessions without a usable queue, remain available for raw recovery. Dexie runs the upgrade in one version-change transaction. Failed upgrades roll back.

Writes in `records.ts` validate the current row and references in the same transaction as the mutation. Conflicting edits require a fresh record. Archiving removes pending questions. Undo is offered only for reversible deck changes and checks the new revision before reverting.

A session scope is a mode and optional deck. Only daily review has no deck. Each new run gets a UUID. A nonempty queue resumes with the same ID. The player shows completion only for a valid session with an empty queue and positive completion count. Missing, malformed and ineligible sessions are unavailable. `queues.ts` checks scope, parent decks, card membership and saved status. Live review also checks due dates against the local day. An invalidated queue with no remaining questions is removed without recording completion.

Resuming a review appends newly due cards after pending ones. Practice leaves the schedule and history untouched. Rating checks the revision, counters and entire queue against the stored run and its current card and deck records. Rejection returns a reason and writes nothing. An edit rotates affected session revisions. A completed scheduled card leaves overlapping review queues. Each transaction uses one local calendar snapshot.

## Transfer and restore

The `kilas-decks-v1` collection format imports decks with fresh IDs. It omits session history and preferences.

Full backups use `kilas-backup-v1` with schema 2 and all six tables. Restore validates fields, IDs, references, queues and active scopes before preview and again at confirmation. A separate `kilas-recovery` database commits a safety copy first. A single read-write transaction compares the live tables with the preview, clears and replaces them, or rolls back in full. After success only the latest safety copy is retained. Restore keeps record IDs and business fields but assigns fresh revision tokens inside the transaction. Existing tabs cannot replay stale edits, Undo or ratings, even after restoring an identical backup.

The safety store takes a raw snapshot of all six local tables regardless of validation. A valid copy can be downloaded as a full backup. Invalid copies use `kilas-recovery-v1` for manual recovery only. The startup error view exposes the same controls when the collection cannot render. A failed safety write stops replacement.

Card drafts use per-tab session storage, keyed by deck and optional card ID. New cards require the deck revision from the editor or an explicit choice to use the latest deck. Existing cards require the original card revision. A synchronous submission lock covers keyboard and button saves.
