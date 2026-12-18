# Kilas design system

Kilas stands for Knowledge through Interactive Learning and Active Study. The **Graphic Editorial / Quietly Expressive** direction pairs prominent serif headlines and a geometric illustration with quieter controls and generous spacing.

## Foundations

[Tokens](../src/styles/tokens.css) are the source of truth. Use semantic variables in CSS Modules. Reserve palette colors for illustrations and identity.

- Light uses Cream for the canvas, Ivory for surfaces and Petrol for text. Dark uses deep green surfaces and Cream text. Vermilion and Mustard provide emphasis. Use `--color-primary` with `--color-on-primary` for actions.
- The Theme dropdown in Settings switches between light, dark and system. The initial theme follows the OS. Kilas stores the chosen theme, daily goal and flip direction in IndexedDB.
- Libre Baskerville sets titles and headings, DM Sans sets body copy and controls, and IBM Plex Mono sets metadata. [Global styles](../src/styles/global.css) bundle the fonts locally.
- Soft Editorial geometry uses a 4 px grid. Page padding is 32 px at 1024 px and up, 24 px at 768–1023 px and 16 px below 768 px. Controls use 8 px corners and cards use 12 px.
- Use a fine border and low shadow for cards. Reserve floating elevation for overlays. Controls transition over 140 ms and panel changes over 220 ms. Reduced motion disables decorative transitions and animations, including spinner rotation. Focus outlines appear immediately. Inputs add a soft ring and validation text fades in over 4 px.

## Sound

Button activation gets a short, dry click. An action with dedicated feedback takes priority, including writes that wait for confirmation. Hover, scrolling, page loads and typing stay quiet.

Card turns in either direction use a soft 356 ms whoosh. Ratings vary the damping of the same impact. The last accepted rating or Free Review finish plays a 3.24 s musical cue in place of the usual tap. Every action still has visual feedback.

`src/shared/sound/` caches Web Audio buffers on demand. The service worker precaches the two local study WAV files. Start audio from a user gesture and use `prepareSound()` before async work so the cue can wait for success. Settings and the player share the browser-local mute preference. The preview plays the completion sound.

Use the card flip as the quiet reference. `src/shared/sound/mix.ts` adjusts each cue in decibels before applying the user's volume, including mid-playback changes. Check short attacks and sustained levels when adjusting the mix. See [study clip credits](../src/shared/sound/audio/CREDITS.md).

## Motion preview

In Design Lab, choose 1×, 0.5× or 0.25×. Replay runs the completion example next to the button. Reduced motion takes precedence over speed and respects the system setting. The preview resets on leaving the lab.

Use the shared motion tokens for press (80 ms), state changes (140–220 ms), spring release (240 ms) and goal completion (620 ms). Keep the hit area stable when changing labels or selecting filters. Tooltips wait 400 ms on first hover and appear immediately for keyboard focus and nearby icons within 300 ms.

## Editorial Workspace

The floating sidebar groups the centered Kilas wordmark, workspace navigation, collection and Settings into separate surfaces. The page starts at the top inset beside the wordmark. The desktop sidebar starts expanded (240 px). The sidebar toggle switches between expanded and dock (64 px) modes. The choice persists across routes and reloads via `localStorage`. Icons stay aligned as the panel changes width over 240 ms. The wordmark contracts from `kilas.` to `k.` with the sidebar. The sidebar stays within the page padding during scroll, with Settings anchored at the bottom. Long folder lists scroll independently. Below 768 px the menu opens a drawer with the full wordmark. The Study Player uses a separate layout without the sidebar.

The workspace island contains Today and Library, plus Design Lab in development. The collection island places Bookmarks and Archive above a divider and Folders below it. The active highlight slides within each link group over 270 ms and fades between groups. Colored folder icons remain accessible with tooltips in dock mode. The plus button adds a folder. Use Edit deck to move a deck.

On route changes, sections fade in over 400 ms each with 70 ms between starts, capped at 280 ms of delay. Use `data-page-group` on layout wrappers to reveal their children separately. A deck gallery enters as one unit. Reduced motion skips these effects.

### Today and Library

Today pairs a Petrol review panel with a daily goal ring and seven days of activity. The ring and percentage fill together over 840 ms. The bars rise from left to right, 36 ms apart. The time estimate assumes 30 seconds per card. Study now opens Study Setup. The latest paused session has a direct resume row. Daily session progress uses the selected queue size.

Study Setup pairs three illustrated mode choices with separate card filters and size controls. On narrow screens each mode becomes a compact horizontal row. The selected treatment uses the semantic selection color and a check. The player keeps the card stack central, swaps the response area between browse controls and ratings, and repeats the chosen illustration on the summary. New collections and cleared queues use distinct illustrations.

Library places search, filters, sorting and the layout switch above the results. Cards use [Deck](../src/shared/ui/Deck.tsx) for the same animated icon stack and sliding Grid/List selector as Design Lab. Bookmark icons toggle bookmarks, the menu edits or archives a deck, and the card opens the deck. The deck page pairs a Petrol study panel with searchable question and answer rows. The card editor accepts one card or multiple pasted pairs. Single-card editing pairs each side with a live preview, stacked under the source on mobile. Both previews, the card list and Study Player use [CardContent](../src/shared/ui/CardContent.tsx). Saved images open in a wide shared dialog. The compact list leaves detailed mastery in the overview on small screens.

Settings separates additive collection transfer from full replacement. Restore uses a comparison table in the shared Dialog. The destructive confirmation is labeled Replace data. The card editor guards dismissal and keeps the other input mode open if it has unsaved text.

## Shared UI

- [Layout](../src/shared/ui/Layout.tsx) provides Stack for vertical flow, Cluster for wrapping controls, Grid for responsive columns and Card for grouped content. Deck cards stack a 40 px icon tile, the title and a muted count along the left edge.
- [Controls](../src/shared/ui/Controls.tsx) provides Modernist buttons (including the Mustard accent variant with Petrol text), labeled icon buttons, inputs, dropdowns, checkboxes, radio buttons, switches and status feedback. Dropdowns use native selects with a styled picker in supporting browsers. A soft green fill marks the selected option. Grid and List share a sliding indicator with a 220 ms eased transition that respects reduced motion. Use a visible input label and pass validation text through `error`.
- [Overlays](../src/shared/ui/Overlays.tsx) provides modal dialogs, the drawer and hover or focus tooltips. Give icon-only actions accessible names. Escape dismisses overlays. Mount Dialog while open. For actions inside the dialog, use its render callback's `close` function to finish the exit before unmounting and restoring focus.

On hover, filled and secondary buttons lift 1 px. Primary buttons with `arrow` expand the Mustard circle from 22 to 25 px and nudge the arrow diagonally. Icon buttons enlarge the glyph while keeping the target fixed. Favorite and Bookmark use `aria-pressed` and pop on activation only. Clickable deck previews lift 2 px together with their bookmark and menu buttons. Feedback fades in, with a small pop reserved for the success icon. Native select pickers animate out where discrete transitions are supported.

## Collection and study

- [Collection](../src/shared/ui/Collection.tsx) pairs status and count badges with filter chips and selectable rows. Use the native dropdown to choose a value and [ActionMenu](../src/shared/ui/ActionMenu.tsx) for commands. Navigate menus with arrows, Home, End and Escape.
- [Toast](../src/shared/ui/Toast.tsx) floats above the page. It pauses on hover or focus. Supply Undo only when the caller can restore the change. Wait for the write to finish before showing confirmation. [EmptyState](../src/shared/ui/EmptyState.tsx) provides illustrations for decks, cards, search and reviews. No reviews plays a single 830 ms sunrise with a drawn check and a brief sparkle.
- Textarea shares input focus and error styles. [Dropzone](../src/shared/ui/Dropzone.tsx) handles file selection and drag gestures. The preview checks extensions only and simulates loading.
- [FlashcardSurface and RatingControls](../src/shared/ui/Study.tsx) provide reversible cards, long text, bookmarks and two rating scales. The Study Player reserves space below the flip button for rating controls and reveals interval hints after the flip. Design Lab exercises these components without saving reviews. Rating buttons keep a fixed hit area and use a border for selection. The surface stays shadow-free, lifts 2 px on hover, presses in 100 ms and returns over 320 ms. Again and Not yet turn the same icon clockwise by 180° per click, continuing from the current angle. Selection is immediate, with 340–400 ms icon animations. The flashcard preview uses a quiet canvas and two offset sheets. Choose vertical (460 ms) or horizontal (480 ms) for the next turn. The action labels share one grid cell to keep the icon stationary. Click the card or use the stationary flip button with Space or Enter. Reduced motion swaps the faces immediately. [Progress](../src/shared/ui/Progress.tsx) defaults to linear, with thin and circular variants. Changes animate over 220 ms.

Run `npm run dev` to open [Design Lab](../src/features/design-lab/DesignLab.tsx) at `/design-lab`. Change the theme in Settings, copy a swatch, inspect the type scale, open a dialog, or switch input and feedback states. The lab uses sample data and is excluded from production.
