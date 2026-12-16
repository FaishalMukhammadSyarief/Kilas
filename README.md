# Kilas

**Knowledge through Interactive Learning and Active Study**

Kilas is a local-first flashcard SPA. This milestone provides the visual foundation and responsive workspace.

## Run locally

Use Node.js 22.13+ on the 22.x line, or Node.js 24+, with npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Development starts at `/design-lab`, an interactive gallery with sample content. Production starts at `/today`. Today, Library and Settings are route placeholders for testing navigation.

## Validate

```sh
npm run typecheck
npm run lint
npm run build
npm run preview
```

Preview serves the production build from `dist/`.

See the [repository guide](AGENTS.md), [architecture](docs/architecture.md), and [design system](docs/design-system.md).
