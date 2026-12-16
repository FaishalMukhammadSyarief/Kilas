# Flashy

Flashy is the foundation for a local-first flashcard website. The root route renders a minimal React startup screen.

## Run locally

Use Node.js 22.13+ on the 22.x line, or Node.js 24+, with npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Validate

```sh
npm run typecheck
npm run lint
npm run build
```

Run `npm run preview` after building to serve `dist/` locally.

See the [repository guide](AGENTS.md), [architecture](docs/architecture.md), and [design system](docs/design-system.md).
