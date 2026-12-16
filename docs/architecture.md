# Architecture

Kilas is a local-first SPA built with React, TypeScript and Vite. `main.tsx` mounts React. React Router renders workspace routes through an outlet in `app/Workspace.tsx`. Reserve a sibling route for the future Study Player. Static hosts should serve `index.html` for client routes.

## Module boundaries

- `app/` composes routes, the utility header, theme selection and sidebar. Today, Library and Settings currently expose headings for shell validation.
- `features/` colocates components, CSS Modules, hooks and logic by capability. The Design Lab is lazy-loaded behind `import.meta.env.DEV`. Its sample state lives in memory.
- `shared/ui/` owns reusable primitives. Keep feature content and routing in their callers.
- `styles/` supplies the global baseline and semantic CSS variables. Local styles consume them through CSS Modules.
- Add `data/` with the first persistence use case. It will own Dexie models, IndexedDB schemas, migrations and queries. Features can subscribe through `dexie-react-hooks`.
- Add `engine/` with the first learning rules. Keep them independent of React and persistence.
