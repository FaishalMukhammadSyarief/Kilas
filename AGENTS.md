# Kilas repository guide

- `src/main.tsx` mounts React and loads global styles. `src/app/` owns routes, workspace navigation and theme selection.
- `src/features/` colocates UI, CSS Modules, hooks and logic by feature. `design-lab/` provides development-only previews.
- `src/shared/ui/` holds reusable layout, controls and overlays. `src/styles/` owns design tokens, fonts and global CSS.
- Future `src/data/` owns IndexedDB persistence, models and migrations. Future `src/engine/` holds framework-independent learning logic.

Start in the relevant module. Follow imports and callers as needed and avoid unnecessary whole-project scans.

See [architecture](docs/architecture.md) for boundaries and [design system](docs/design-system.md) for visual conventions.

Validate with `npm run typecheck`, `npm run lint` and `npm run build`. Inspect UI changes at `/design-lab` with `npm run dev`.
