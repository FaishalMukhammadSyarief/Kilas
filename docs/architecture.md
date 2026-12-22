# Architecture

Kilas is a local-first React, TypeScript and Vite SPA. React Router places Today, Library, deck details and Settings in a persistent workspace. Study Setup at `/study` accepts an optional `deck` query parameter. The same study route renders the standalone player at `/study/:id`. Static hosts should serve `index.html` for client routes.

## Module boundaries

- `app/` composes routes, sidebar and mobile drawer. Bookmarks, Archive and folder routes share the Library view. Design Lab is lazy-loaded only during development.
- `features/decks/` owns the collection context, gallery, deck details and card editor. The provider subscribes to Dexie with a live query above both layouts. Writes refresh the snapshot. Focus, local midnight and the next scheduled review refresh time-dependent eligibility.
- `features/today/` derives the daily queue and recent decks. `features/library/` scopes results before filtering and sorting. `features/study/` manages a study round, shortcuts and completion. `features/settings/` handles preferences and file transfer.
- `data/` defines IndexedDB version 4. Starter decks are inserted only when creating the database. Deck counts derive from card records. Each review transaction checks the current session, updates the card schedule, removes overlapping scheduled work, and records completed reviews by local date. Daily history survives later collection edits.
- `engine/` owns local calendar days, shuffling, mastery order and the default `ts-fsrs` scheduler. Hints and committed ratings use the same function. FSRS due times and last review times persist as epoch milliseconds.
- `shared/ui/` holds reusable primitives and `styles/` owns tokens and global CSS.

## Integrity and session lifecycle

Version 2 assigns revision tokens to existing decks, cards, preferences and sessions. It keeps legacy IDs and distinguishes colliding folder and deck names with numeric suffixes. The upgrade keeps valid queue entries in order and removes duplicates and missing references from mixed queues. Unusable rows, including orphaned cards and sessions without a usable queue, remain available for raw recovery. Dexie runs the upgrade in one version-change transaction. Failed upgrades roll back.

Writes in `records.ts` validate the current row and references in the same transaction as the mutation. Conflicting edits require a fresh record. An archive that would change queues rolls back and asks for confirmation. Confirmation checks the deck and updates the current queues atomically. Undo is offered only for reversible deck changes and checks the new revision before reverting. Removing a folder clears membership and renews the revision of every affected deck, including archived decks, in the same transaction.

Library keeps up to 60 recent views in tab memory keyed by history entry. Each remembers search, filters, sort, layout and bookmark type. The route coordinator restores scroll and focus. Deck links carry their origin in navigation state. Direct card links use the card ID in the query string. Search covers the whole deck before the result list is rendered in batches of 60.

Version 3 adds the indexed review log. Legacy cards keep their due day, interval and ID. The first scheduled rating starts a fresh FSRS card without inferring past reviews. Later ratings advance the saved memory state. Daily totals remain separate from per-rating logs.

A run has a UUID, mode, optional deck and selection. Setup freezes the selected subset. Only scheduled review consumes the FSRS queue. A rating removes the card from overlapping scheduled runs, logs the result and next due time, and increments the local day's count in one transaction. Mastery logs attempts and repeats misses without touching the schedule. The latest rating sets the difficult flag. Free Review holds the draw, position, seen IDs and side preference in React state. It never saves a session or rating. Legacy Free Review rows remain recoverable but are excluded from the live collection.

The player resumes by ID. A valid empty queue with positive progress shows the summary. Invalid sessions are unavailable. Editing invalidates affected revisions. Unmarking removes cards from bookmarked runs. A single in-memory Undo checks affected revisions and restores queues, card, deck and daily count while removing its log. Reloading or leaving the player clears Undo. Historical logs retain original IDs when cards or interrupted runs are removed.

## Card content

The standalone Writing Desk at `/write/:deckId/:cardId?` lazy-loads ProseMirror for one-card editing. Each side owns a document, selection and undo history. [writing.ts](../src/features/decks/writing.ts) serializes both sides to the existing Markdown format. Plain legacy text is escaped before editing. Local images live in document attributes while editing and use the existing image keys when saved. The bulk input still accepts pairs of Markdown strings.

Version 4 adds `media`, keyed by card ID. One row holds both sides' local raster images. Card creation, edits, deletion and import update media atomically. Plain strings stay literal unless the card opts into Markdown. `CardContent` maps Markdown to React elements, renders math locally with KaTeX trust disabled, and resolves card-local image keys. HTML is treated as text. Only HTTP(S) links are clickable.

Vite generates a production service worker for the application shell and bundled assets, including math fonts. The cache is separate from IndexedDB and contains no collection data.

## Transfer and restore

The `kilas-decks-v1` collection format imports decks with fresh IDs. It remaps embedded images to the new card IDs and preserves the legacy due day and interval, omitting precise FSRS state, review history and preferences.

Full backups use `kilas-backup-v3` with schema 4 and all eight tables. The parser upgrades v1 and v2 backups in memory with empty log or media tables as needed. Restore validates fields, IDs, references, queues and active scopes before preview and again at confirmation. A separate `kilas-recovery` database commits a safety copy first. A single read-write transaction compares the live tables with the preview, clears and replaces them, or rolls back in full. After success only the latest safety copy is retained. Restore keeps record IDs and business fields but assigns fresh revision tokens inside the transaction. Existing tabs cannot replay stale edits, Undo or ratings, even after restoring an identical backup.

The safety store takes a raw snapshot of all eight local tables regardless of validation. A valid copy can be downloaded as a full backup. Invalid copies use `kilas-recovery-v1` for manual recovery only. The startup error view exposes the same controls when the collection cannot render. A failed safety write stops replacement.

Card drafts use per-tab session storage, keyed by deck and optional card ID. [drafts.ts](../src/features/decks/drafts.ts) restores the pending set and cursor, including older single-card drafts. Previous and Next stay inside this set. New card stages a pair in memory and Save writes the set in one transaction. New cards require the deck revision from the editor or an explicit choice to use the latest deck. Existing cards require the original card revision. A synchronous submission lock covers keyboard and button saves.
