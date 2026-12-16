# Architecture

Flashy is a local-first SPA built with React, TypeScript, and Vite. `main.tsx` mounts React and `app/` connects the root route using React Router in declarative mode. Configure static hosting to serve `index.html` for client-side routes.

## Module boundaries

- `app/` composes routes, providers, and eventually the application shell. Feature-specific code lives with its feature.
- `features/` groups UI, CSS Modules, hooks, and feature logic by capability. Features can use `shared/`, `data/`, and `engine/`. The app composes features that need to work together.
- `shared/` holds components, hooks, and utilities used by multiple features. Shared modules stay independent of feature internals.
- `data/` will own persistence using IndexedDB through Dexie, including data models and versioned schemas. Features can subscribe to local queries with `dexie-react-hooks`.
- `engine/` will hold learning rules as plain TypeScript, independent of React and storage.
- `styles/` owns global CSS and theme tokens. Components colocate CSS Modules and use Lucide React for icons when needed.

`app/` and `styles/` contain the current implementation. Add the other directories with their first concrete modules.
