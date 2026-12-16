# Flashy repository guide

- `src/main.tsx` mounts React and loads global styles. `src/app/` owns routing and app-wide composition.
- `src/features/` will colocate a feature's UI, CSS Modules, hooks, and logic. `src/shared/` will hold code reused across features.
- `src/data/` will own IndexedDB persistence, models, repositories, and migrations. `src/engine/` will hold framework-independent learning logic.
- `src/styles/` owns design tokens, theme defaults, fonts, and global CSS.

Start in the module relevant to the task. Follow its imports and callers as needed, and avoid whole-project scans when local context is sufficient. Create directories as their first real modules arrive.

See [architecture](docs/architecture.md) for dependency boundaries and [design system](docs/design-system.md) for visual conventions.

Validate changes with `npm run typecheck`, `npm run lint`, and `npm run build`.
