# Kilas repository guide

- `src/main.tsx` mounts React and loads global styles. `src/app/` owns routes and workspace navigation. `src/features/settings/` owns theme selection and About.
- `src/features/` colocates UI, CSS Modules, hooks and logic by feature. `today/`, `library/` and the standalone `study/` player share the collection in `decks/`. `design-lab/` provides development-only previews.
- `src/shared/ui/` holds reusable layout, controls and overlays. `src/styles/` owns design tokens, fonts and global CSS.
- `src/data/` owns the Dexie schema, transactions, starter content and transfers. `src/engine/` holds framework-independent learning logic.

Start in the relevant module. Follow imports and callers as needed and avoid unnecessary whole-project scans.

See [architecture](docs/architecture.md) for boundaries and [design system](docs/design-system.md) for visual conventions.

Validate with `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`. Inspect UI changes at `/today`, `/library`, a deck and its study player, and `/design-lab` with `npm run dev`. Use a disposable browser profile for restore and migration checks. Database tests use fake-indexeddb.
