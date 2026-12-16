# Kilas design system

Kilas stands for Knowledge through Interactive Learning and Active Study. The **Graphic Editorial / Quietly Expressive** direction pairs prominent serif headlines and a geometric illustration with quieter controls and generous spacing.

## Foundations

[Tokens](../src/styles/tokens.css) are the source of truth. Use semantic variables in CSS Modules. Reserve palette colors for illustrations and identity.

- Light uses Cream for the canvas, Ivory for surfaces and Petrol for text. Dark uses deep green surfaces and Cream text. Vermilion and Mustard provide emphasis. Use `--color-primary` with `--color-on-primary` for actions.
- A compact header dropdown shows the current theme icon and switches between light, dark and system. The initial theme follows the OS. Explicit overrides last until reload.
- Libre Baskerville sets titles and headings, DM Sans sets body copy and controls, and IBM Plex Mono sets metadata. [Global styles](../src/styles/global.css) bundle the fonts locally.
- Soft Editorial geometry uses a 4 px grid. Page padding is 32 px at 1024 px and up, 24 px at 768–1023 px and 16 px below 768 px. Controls use 8 px corners and cards use 12 px.
- Use a fine border and low shadow for cards. Reserve floating elevation for overlays. Controls transition over 140 ms and panel changes over 220 ms. Reduced motion disables transitions.

## Editorial Workspace

The utility header provides theme selection and help. The floating sidebar owns all route navigation, including Library sections. The desktop sidebar starts expanded (240 px). The sidebar toggle switches between expanded and dock (64 px) modes. The choice persists across routes and reloads via `localStorage`. Icons stay aligned as the panel changes width over 240 ms. A sticky rail holds the bottom inset at the page padding. Only the top inset follows the visible header during scroll. Library scrolls within the space above Settings. Below 768 px the menu opens a modal drawer. The Study Player has a separate future layout boundary.

Library children pair a 16 px icon with a label. A surface fill marks the active item. In development, the Folders section previews colored folder icons. Use the plus button to try a new name and icon color until reload.

## Shared UI

- [Layout](../src/shared/ui/Layout.tsx) provides Stack for vertical flow, Cluster for wrapping controls, Grid for responsive columns and Card for grouped content. Deck cards stack a 40 px icon tile, the title and a muted count along the left edge.
- [Controls](../src/shared/ui/Controls.tsx) provides Modernist buttons (including the Mustard accent variant with Petrol text), labeled icon buttons, inputs, dropdowns, checkboxes, radio buttons, switches and status feedback. Dropdowns use native selects with a styled picker in supporting browsers. A soft green fill marks the selected option. Grid and List share a sliding indicator with a 220 ms eased transition that respects reduced motion. Use a visible input label and pass validation text through `error`.
- [Overlays](../src/shared/ui/Overlays.tsx) provides modal dialogs, the drawer and hover or focus tooltips. Give icon-only actions accessible names. Escape dismisses overlays.

Run `npm run dev` to open [Design Lab](../src/features/design-lab/DesignLab.tsx) at `/design-lab`. Change the theme, copy a swatch, inspect the type scale, open a dialog, or switch input and feedback states. The lab uses sample data and is excluded from production.
