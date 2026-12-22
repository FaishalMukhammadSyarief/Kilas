# Kilas repository guide

- `src/main.tsx` mounts React and loads global styles. `src/app/` owns routes and workspace navigation. `src/features/settings/` owns theme selection and About.
- `src/features/` colocates UI, CSS Modules, hooks and logic by feature. `today/`, `library/` and the standalone `study/` player share the collection in `decks/`. `design-lab/` provides development-only previews.
- `src/shared/ui/` holds reusable layout, controls and overlays. `src/styles/` owns design tokens, fonts and global CSS.
- `src/data/` owns the Dexie schema, transactions, starter content and transfers. `src/engine/` holds framework-independent learning logic.

Start in the relevant module. Follow imports and callers as needed and avoid unnecessary whole-project scans.

See [architecture](docs/architecture.md) for boundaries and [design system](docs/design-system.md) for visual conventions.

Validate with `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`. Inspect UI changes at `/today`, `/library`, a deck and its study player, and `/design-lab` with `npm run dev`. Use a disposable browser profile for restore and migration checks. Database tests use fake-indexeddb.

## UI reuse map

Start with the closest existing screen. Read its component, CSS Module and caller before adding UI. Extend the shared implementation when behavior matches, including focus, motion, gestures and reduced motion. Keep this map up to date when extracting shared pieces.

| Need | Start here | Existing behavior |
| --- | --- | --- |
| Screen composition | [StudySetup](src/features/study/StudySetup.tsx), [StudyPlayer](src/features/study/StudyPlayer.tsx) | Standalone headers, centered deck identity, input hierarchy and responsive spacing |
| Reversible cards | [FlashcardSurface](src/shared/ui/Study.tsx) and [styles](src/shared/ui/Study.module.css) | Shared typography, number position, flip, pointer drag, adjacent sheet, cancellation and keyboard action. Supply `onSwipe` and `adjacent` together |
| Stack navigation | [useCardStack](src/features/study/useCardStack.tsx), [DraftPreview](src/features/decks/DraftPreview.tsx) | Keeps outgoing sheet and incoming sheet in the same animation. Pass through drag distance and direction. Each caller owns its queue |
| Mode selector fan | [SessionCards](src/features/study/SessionCards.tsx) | Exposed side cards, mode changes, taps and swipes in setup |
| Card content and editing | [CardContent](src/shared/ui/CardContent.tsx), [RichField](src/features/decks/RichField.tsx), [writing](src/features/decks/writing.ts) | Markdown, local media and math rendering, ProseMirror commands and keyboard bindings |
| Illustrations | [Landscape](src/features/study/Landscape.tsx), [QuietLandscape](src/features/study/QuietLandscape.tsx), [CardPrint](src/features/study/CardPrint.tsx) | Layered SVG scenes, shared patterns, corner layouts and monochrome paper prints |
| Deck identity and navigation | [Deck](src/shared/ui/Deck.tsx), [usePageTransition](src/app/usePageTransition.ts), [navigation CSS](src/app/navigation.css) | DeckIcon with deckId, wordmark, shared tile and route transitions |
| Library navigation and folders | [DeckLink](src/shared/ui/Deck.tsx), [useEntryView](src/shared/ui/useEntryView.ts), [FolderForm](src/features/library/FolderForm.tsx) | Deck links, per-entry search and filter state in Library and deck details, shared folder creation and editing |
| Segmented views | [Segments](src/shared/ui/Deck.tsx), [useSegmentMotion](src/shared/ui/useSegmentMotion.ts), [revealSections](src/shared/ui/revealSections.ts) | Compact layout choices, prominent selectors and staggered entrances shared by workspace navigation and deck filters |
| Study entry and resume | [StudyPanel and ResumeButton](src/features/study/StudyPanel.tsx), [WideLandscape](src/features/study/Landscape.tsx) | Today and deck actions, time estimate, paused session progress, mode artwork and the selected Horizon or Imprint transition |
| Session progress | [progress](src/features/study/progress.ts) | Selected queue totals, free-review counts and time estimates shared by Today, deck details, Setup and Player |
| Inputs and feedback | [Controls](src/shared/ui/Controls.tsx), [Overlays](src/shared/ui/Overlays.tsx), [ActionMenu](src/shared/ui/ActionMenu.tsx), [Toast](src/shared/ui/Toast.tsx) | Buttons, choices, fields, tooltips, dialogs, menus and notices |
| Foundations | [Layout](src/shared/ui/Layout.tsx), [tokens](src/styles/tokens.css), [sound](src/shared/sound/sound.ts) | Layout primitives, colors, type, motion durations and sound preferences |

Include `/write/:deckId` when checking shared cards or editor changes. Compare against a live study session with the same viewport and theme.
