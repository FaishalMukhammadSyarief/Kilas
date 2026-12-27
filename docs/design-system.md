# Kilas design system

Kilas stands for Knowledge through Interactive Learning and Active Study. The **Graphic Editorial / Quietly Expressive** direction pairs prominent serif headlines and a geometric illustration with quieter controls and generous spacing.

## Design principles

Use [Study Setup](../src/features/study/StudySetup.tsx) as the visual baseline for new work. Keep the same hierarchy, spacing, typography and interaction cues across screens, adapting the composition to each task.

- **One purpose per screen.** Library helps people find decks, a deck page manages its cards, Study Setup prepares a session, the player runs it, and the summary shows the outcome. Give the primary action clear priority.
- **Progressive disclosure.** Keep frequent choices and the effect of the current settings visible. Put secondary options behind a clearly named action like Customize. Show the result after Apply and preserve the previous settings on Cancel. See [Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/).
- **Segmented controls.** For a small set of mutually exclusive options that change the same view, use equal segments with short labels, an obvious active selection and immediate feedback. Support arrow keys and reduced motion. See [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/segmented-controls) and the [W3C radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/).
- **Clear interaction cues.** Give an actionable element a recognizable visual cue, a generous target and visible keyboard focus. Reserve hover and press feedback for actions. In Study Setup only the exposed side cards invite navigation. See [NN/g on recognizable controls](https://www.nngroup.com/articles/clickable-elements/).
- **Visual continuity.** Carry the deck icon, type hierarchy, palette and shared control motion across steps. Let the illustration establish the mood while the content stays legible. Recompose illustrations for narrow screens and check how much space the controls cover.

## Foundations

[Tokens](../src/styles/tokens.css) are the source of truth. Use semantic variables in CSS Modules. Reserve palette colors for illustrations and identity.

- Light uses Cream for the canvas, Ivory for surfaces and Petrol for text. Dark uses deep green surfaces and Cream text. Vermilion and Mustard provide emphasis. Use `--color-primary` with `--color-on-primary` for actions.
- The Theme dropdown in Settings switches between light, dark and system. The initial theme follows the OS. Kilas stores the chosen theme, daily goal, flip direction and session transition in IndexedDB.
- Libre Baskerville sets titles and headings, DM Sans sets body copy and controls, and IBM Plex Mono sets metadata. [Global styles](../src/styles/global.css) bundle the fonts locally.
- Soft Editorial geometry uses a 4 px grid. Page padding is 32 px at 1024 px and up, 24 px at 768–1023 px and 16 px below 768 px. Controls use 8 px corners and cards use 12 px.
- Use a fine border and low shadow for cards. Reserve floating elevation for overlays. Controls transition over 140 ms and panel changes over 220 ms. Reduced motion disables decorative transitions and animations, including spinner rotation. Focus outlines appear immediately. Inputs add a soft ring and validation text fades in over 4 px.

## Sound

Use [real playing cards](../src/shared/sound/audio/CREDITS.md) only for physical card movement and session boundaries. Menus, navigation, preferences, ratings, automatic advances, bookmarks, saves and Undo are silent. Each action retains visual feedback.

A turn lifts a single card, a manual swipe slides it and Shuffle briefly fans a packet. Keep cancelled gestures silent. Start, restart and resume follow the selected transition at ViewTransition.ready. Horizon spreads the cards. Imprint folds them together at the gold line before they reopen. Let the sound fade before reading begins.

On an accepted final rating or explicit Free Review finish, gather the cards as the stack closes. The same quiet release accompanies all three illustrations. Skip session sounds on reload, reduced motion and immediate transitions. Stop playback on mute, exit, Undo or a hidden tab.

Settings previews the card gestures, selected entrance and finish. Design Lab exposes the entire [catalogue](../src/shared/sound/clips.ts). Check peaks, short-term energy, mono playback and repeated interactions when editing the recordings. The service worker precaches all six WAV files.

## Motion preview

In Design Lab, choose 1×, 0.5× or 0.25×. Replay runs the completion example next to the button. Reduced motion takes precedence over speed and respects the system setting. The preview resets on leaving the lab.

Use the shared motion tokens for press (80 ms), state changes (140–220 ms), spring release (240 ms) and goal completion (620 ms). Keep the hit area stable when changing labels or selecting filters. Tooltips wait 700 ms on each mouse hover, including when moving between nearby icons. Keyboard focus shows them immediately.

## Editorial Workspace

The floating sidebar groups the centered Kilas wordmark, workspace navigation, collection and Settings into separate surfaces. The page starts at the top inset beside the wordmark. The desktop sidebar starts expanded (240 px). The sidebar toggle switches between expanded and dock (64 px) modes. The choice persists across routes and reloads via `localStorage`. Icons stay aligned as the panel changes width over 240 ms. The wordmark contracts from `kilas.` to `k.` with the sidebar. The sidebar stays within the page padding during scroll, with Settings anchored at the bottom. Long folder lists scroll independently. Below 768 px the menu opens a drawer with the full wordmark. The Study Player uses a separate layout without the sidebar.

The workspace island contains Today and Library, plus Design Lab in development. The collection island places Bookmarks and Archive above a divider and Folders below it. The active highlight slides within each link group over 270 ms and fades between groups. Colored folder icons remain accessible with tooltips in dock mode. The plus button adds a folder. Use Edit deck to move a deck.

### Page transitions

Use the relationship between screens to choose the movement. Follow [Material Design’s motion patterns](https://m2.material.io/design/motion/the-motion-system.html) and [Fluent’s guidance on timing and hierarchy](https://fluent2.microsoft.design/motion). Reveal related content together and give the eye time to follow the selected object.

- **Workspace** — Sidebar links show the full heading immediately. Only the period moves, following a 600 ms arc with a 9 px lift. Reveal the remaining sections in reading order over 400 ms each. Mark wrappers with `data-page-group` to reveal their children separately. Library decks enter individually in both grid and list layouts, including on return from a deck. Space entrances up to 70 ms apart and compress the interval for larger groups so the last visible item starts within 280 ms. Keep Today's gallery together.
- **Deck** — Move horizontally between a gallery and its detail page. Carry the selected tile to the heading and back. Allow 650 ms to open and 550 ms to return.
- **Study** — Fade the panel text as the camera moves past the foreground. Dissolve into the wider landscape, then lift and fan out the cards inside the frame. On return, tuck the cards away before bringing the panel text back. Carry a single desktop wordmark into the header as the sidebar withdraws. Allow 750 ms to enter and 650 ms to leave. Resume goes straight to the saved queue with the selected Horizon or Imprint entrance. From Today or deck details the selected Resume button becomes the stack. From Setup the preview fan closes as it does for a new session.

The [route coordinator](../src/app/usePageTransition.ts) waits for React to commit the next screen before capturing it. Browser history restores recent scroll positions. A new navigation can interrupt an animation. Same-page links and initial redirects skip the choreography. Reduced motion opens pages directly. Without the [View Transition API](https://developer.chrome.com/docs/web-platform/view-transitions/same-document), keep the gradual workspace entrance, use a 320 ms fade for deck and study navigation and open new sessions directly.

### Today and Library

Today pairs a Petrol review panel with a daily goal ring and seven days of activity. The ring and percentage fill together over 840 ms. The bars rise from left to right, 36 ms apart. Narrow screens disclose the week on demand. The goal counts scheduled ratings. Set up review opens Study Setup. An unfinished daily review takes priority with one Resume action, time based on its remaining queue at 30 seconds per card and a separate collection due count. The most recent other paused session has a direct resume row.

Study Setup centers the deck icon and title above a three-way mode selector. Changing modes updates the description immediately. The sky, distant scenery and foreground move at different depths over 760 ms. The stack starts rising 70% of the way through that transition and fans open 300 ms later. The full sequence takes about 1.35 seconds. Changing filters or session size skips this sequence. The fan shows up to three distinct cards with only the current question visible. Hover adds a warm glow to the exposed card without moving the paper or its hit area. On selection it slides out from behind the center, rises over it and settles into place as the previous card moves to the opposite side. Reduced motion switches cards immediately. Click a side card, use the arrow keys while focused or swipe to browse the selected questions. Answers, flips and ratings belong in the player.

The footer summarizes the session and estimated time. Customize opens the size presets and numeric stepper, plus filters and shuffle outside Spaced Repetition. Apply commits the changes and draws the shuffled order once. Browsing leaves the starting position and order intact. With at most one due card, Spaced Repetition shows daily progress instead of size controls. A matching unfinished queue changes Start session to Study now in the same footer position.

### Study Player

Quiet Landscape carries the selected mode into the session. Free Review uses the coast, Mastery Mode uses mountain peaks, and Spaced Repetition uses planets. Keep the two corner illustrations still during study and clear of the reading area. Preserve every element of the landscape on completion. New collections and cleared queues use distinct illustrations.

Start Session carries the deck icon into the player, gathers the side cards and expands the center sheet. The preview prompt clears before the first queued question appears, since browsing never changes the queue. Controls arrive in the second half. All decks changes the Library symbol into the first card’s deck icon. Reduced motion and browsers without view transitions open the player directly.

Session transition in Settings controls the entrance for new and resumed sessions. Horizon (950 ms) expands the sky, distant scenery and foreground at different speeds. Imprint (default, 1470 ms) keeps the scenery stationary as it recedes from the edges. The preview folds into a gold line and opens into the first sheet. Contours, details and shading appear in sequence on the paper. Free Review uses waves and a whale tail, Mastery Mode uses hills and birds, and Spaced Repetition traces a constellation.

Study now opens a two-action menu for the current deck, learning mode and filter. Resume shows the remaining count and returns directly to that queue. Restart replaces it with the current selection and preserves ratings and review dates. Escape dismisses the menu. Free Review always starts fresh and keeps progress only while the player is open.

Center the deck tile and heading over a stack up to 672 px wide. Give short prompts display type and long explanations a left-aligned reading column. Tap the card or press Space or Enter on the focused card to flip it. Reserve space for ratings so the stack stays in place. Reveal the two mastery or four recall actions only on the answer. Use paper buttons with action icons. A clockwise arrow means repeat, a check means remembered, double chevrons mean easy and a dumbbell means hard. Repeat these icons in the summary. On hover and keyboard focus, Mastery takes its orange from the distant ridge for Not yet and pale green from the foreground hill for Remembered. Spaced Repetition uses soft sky blue, sage, mustard and coral tints with muted borders. Spaced Repetition orders the buttons Easy, Good, Hard, Again. The keyboard meanings stay fixed (1 Again, 2 Hard, 3 Good, 4 Easy). Keep shortcuts accessible without printing them on the buttons. Free Review shows Shuffle and Reverse sides below the stack and counts unique cards seen in the header. Omit Shuffle for a single card.

Number cards in creation order within each full deck. Search, filtering, scheduling, shuffles, repeats and undo preserve those numbers. Deletion closes the gap. Keep the preview in Study Setup free of deck numbers. In the player place it opposite the bookmark and keep session progress in the page header.

Use neutral paper and soft shadows for the fan. On questions, anchor Planetary Horizon to the top-left corner. Draw the planet’s contours continuously beneath the number, with uniform ink and no mask. Use the same illustration size on all sheets of the stack regardless of prompt length. Reserve space below the print for scrolling long prompts. Match the monochrome ink of the answer illustration. Give short answers a coastal, mountain or orbital print at bottom right. Print the exposed corners of the rear sheets at rest, including on reload. Match the visible face when a drag replaces a sheet or returns it to the stack. Move the number and print together, including when the previous sheet lifts above the stack on narrow screens. Reserve the mint, apricot and celadon paper colors for answers in Free Review, Mastery Mode and Spaced Repetition respectively. Keep long passages and media clear of illustrations. Reverse sides flips the current card in place. Tint the rear sheets to match the new starting side. Shuffle cuts the stack into two packets, swaps their depth and fans them open again. Keep the side names available to screen readers and name the destination on the flip button.

Swipe right for the next card and left for the previous one. The arrow keys follow the same directions. Hold Shift while dragging to select text. Free Review navigates the full deck selection. In graded modes, swipes browse pending cards without recording an answer. Only a rating advances progress and commits the cursor to the queue. Undo restores the rated card.

Keep the fan centered. A rightward drag moves the front sheet and reveals the next card at its resting angle. Only after release does the next card straighten as the old one tucks behind it. A leftward drag pulls the rearmost card out with its deck number visible. On release it clears the fan and settles on top. Cancelled drags restore the same stack. Remove layers as the queue shrinks. Reduced motion swaps cards immediately.

On completion, replace the progress tracker with a centered mode name. Let the landscape move once with the completion cue. Rock the boat, lift the sun behind the peaks or carry the satellite around its ring. Start the center illustration while the scene is in motion, then reveal the outcome and controls. Return the scene to rest within 1.95 seconds. Skip the choreography for reduced motion. Use flat shapes to echo the sailboat, summit flag or planetary orbit in the center. Pair the illustration with a short outcome, a mode-specific breakdown where applicable, and actions to study again or leave.

### Library and decks

Library places search, filters, sorting and the layout switch above the results. [Deck](../src/shared/ui/Deck.tsx) provides the animated icon stack and segmented controls. The compact Grid/List switch moves in 220 ms. Bookmarks and Study Setup share the prominent selector with a 340 ms slide. Reduced motion skips the transitions. Deck links preserve the originating view. A bookmarked card link focuses its numbered row. Seven-day intervals describe scheduling progress and 100% requires every card to meet that threshold. Mastery Mode does not change the schedule.

Archive shows Restore directly. Folder headings repeat the sidebar color and offer rename, recolor and removal. The empty state offers creation and moving an existing deck. Deck menus can change membership directly. Tablet widths from 768 through 1023 px default to the dock until the user chooses a sidebar preference.

Today and deck details share [StudyPanel](../src/features/study/StudyPanel.tsx) for the count, time estimate, progress and resume actions. Today keeps its daily illustration. Decks reuse the landscapes from Study Setup with a planet for Spaced Repetition, a mountain for Mastery Mode and a sailboat for Free Review. Keep the deck title free of scheduling metrics. A paused deck shows the remaining count once, an estimate and a progress bar. Study options opens the paused practice mode and filter when available. Searchable numbered question and answer rows follow the panel. Long excerpts expand in place.

Deck details, Library, Bookmarks, Archive and folders share the same entrance for filter, Grid/List and Decks/Cards changes. Fade visible items in from 8 px below their resting position over 480 ms each. Stagger them by up to 100 ms with the final delay capped at 420 ms. Typing in search and reduced motion skip this sequence.

### Writing Desk

The standalone [card editor](../src/features/decks/CardEditor.tsx) carries the deck tile into the center of the header. Paper Valley uses the Study Player's two landscape corners, with folded hills and a paper plane. Fit the editor to the visible viewport. Allow long passages to scroll within their own sheet. Set both sides in DM Sans with list markers in the text color. Swap shuffles the question over the answer with a slight tilt. After the sheets cross, ease the last part of the shuffle into a flip along the study axis. Change colors and labels edge-on and skip movement for reduced motion. Use yellow Answer paper and the same PaperPrint illustrations in writing and preview. Keep Preview/Edit, New card and Save in stable positions. Focus Question on entry and after New card. Tab moves directly to Answer. Ctrl/Cmd+Enter saves the current set.

Type `/` at a word boundary for commands. Use arrows and Enter to choose, or Escape to dismiss. Ctrl/Cmd+B, I and E toggle bold, italic and inline code. A dash or a numbered marker such as `1.` followed by a space starts a list. Shift+Enter exits a code block. Render LaTeX on the sheet as it is edited. Keep images contained on the left alongside the text.

On an empty list item, Enter and Backspace return to the previous indentation level. Shift+Tab lifts an item. Preserve arrow keys for text editing. New card appends a draft. Previous, Next and swipes browse only the current drafts, with independent media and undo histories. Save the entire set together. Standalone edits keep the saved card’s deck number and have no draft pager.

The card filters and the Write cards / Paste multiple selector share the prominent Study Setup control. Arrow keys keep focus in the selector. Tab enters the selected editor. Switching views reveals the new content over 220 ms. Returning from the editor restores the deck's original history entry, search, filter and list position. Focus returns to the edited row or the button that opened the editor.

Preview uses the reversible [Study Player card](../src/shared/ui/Study.tsx) with Paper Valley prints, draft images, set numbering and chosen flip direction. Use the player’s card dimensions, capped by the space available above the editor footer. Reuse the player's [stack](../src/features/study/useCardStack.tsx) and pointer handling. Edit and Escape return focus to the field matching the visible face, including with reduced motion. In Paste multiple, step through the parsed pairs before saving. Browsing and previewing do not start a session. The preview, card list and Study Player use [CardContent](../src/shared/ui/CardContent.tsx). Saved images open in a wide shared dialog.

Settings separates additive collection transfer from full replacement. Restore uses a comparison table in the shared Dialog. The destructive confirmation is labeled Replace data. The card editor guards dismissal and keeps the other input mode open if it has unsaved text.

## Shared UI

- [Layout](../src/shared/ui/Layout.tsx) provides Stack for vertical flow, Cluster for wrapping controls, Grid for responsive columns and Card for grouped content. Deck cards stack a 40 px icon tile, the title and a muted count along the left edge.
- [Controls](../src/shared/ui/Controls.tsx) provides Modernist buttons (including the Mustard accent variant with Petrol text), labeled icon buttons, inputs, dropdowns, checkboxes, radio buttons, switches and status feedback. Dropdowns share the deck action menu panel. A check marks the selected option. Grid and List share a sliding indicator with a 220 ms eased transition that respects reduced motion. Use a visible input label and pass validation text through `error`.
- [Overlays](../src/shared/ui/Overlays.tsx) provides modal dialogs, the drawer and hover or focus tooltips. Give icon-only actions accessible names. Escape dismisses overlays. Mount Dialog while open. For actions inside the dialog, use its render callback's `close` function to finish the exit before unmounting and restoring focus.

On hover, filled and secondary buttons lift 1 px. Primary buttons with `arrow` expand the Mustard circle from 22 to 25 px and nudge the arrow diagonally. Icon buttons enlarge the glyph while keeping the target fixed. Favorite and Bookmark use `aria-pressed` and pop on activation only. Clickable deck previews lift 2 px together with their bookmark and menu buttons. Feedback fades in, with a small pop reserved for the success icon. Dropdowns and action menus share the same opening and closing transitions.

## Collection and study

- [Collection](../src/shared/ui/Collection.tsx) pairs status and count badges with filter chips and selectable rows. Use Dropdown to choose a value and [ActionMenu](../src/shared/ui/ActionMenu.tsx) for commands. Navigate menus with arrows, Home, End and Escape.
- [Toast](../src/shared/ui/Toast.tsx) floats above the page. It pauses on hover or focus. Supply Undo only when the caller can restore the change. Wait for the write to finish before showing confirmation. [EmptyState](../src/shared/ui/EmptyState.tsx) provides illustrations for decks, cards, search and reviews. No reviews plays a single 830 ms sunrise with a drawn check and a brief sparkle.
- Textarea shares input focus and error styles. [Dropzone](../src/shared/ui/Dropzone.tsx) handles file selection and drag gestures. The preview checks extensions only and simulates loading.
- [FlashcardSurface and RatingControls](../src/shared/ui/Study.tsx) provide reversible cards, long text, bookmarks and two rating scales. The Study Player reserves space below the stack for ratings and keeps interval estimates off the study surface. Design Lab exercises these components without saving reviews. In Design Lab, rating buttons keep a fixed hit area and use a border for selection. The surface stays shadow-free, lifts 2 px on hover, presses in 100 ms and returns over 320 ms. Again and Not yet turn the same icon clockwise by 180° per click, continuing from the current angle. Selection is immediate, with 340–400 ms icon animations. The flashcard preview uses a quiet canvas and two offset sheets. Choose vertical (460 ms) or horizontal (480 ms) for the next turn. The action labels share one grid cell to keep the icon stationary. Click the card or use the stationary flip button with Space or Enter. Reduced motion swaps the faces immediately. [Progress](../src/shared/ui/Progress.tsx) defaults to linear, with thin and circular variants. Changes animate over 220 ms.

Run `npm run dev` to open [Design Lab](../src/features/design-lab/DesignLab.tsx) at `/design-lab`. Change the theme in Settings, copy a swatch, inspect the type scale, open a dialog, or switch input and feedback states. The lab uses sample data and is excluded from production.
