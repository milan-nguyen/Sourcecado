# Design System — Sourcecado

> **"Warm Operator."** Attio/Linear density and speed, broken on exactly two axes
> (warm neutrals + avocado accent), with personality concentrated in the
> low-density moments. Fast and dense for long sessions, but it greets you like
> Codeology, not a Bloomberg terminal.

## Product Context
- **What this is:** A local desktop assistant that helps a sourcing director find people, prepare and approve outreach, keep conversations moving, and maintain durable person files.
- **Who it's for:** One Codeology Sourcing Director in the current spring (an operator, not a visitor), with records designed to be useful to the next officer. Long, dense work sessions.
- **Space/industry:** Sourcing/recruiting data tools. Peers: Gem, hireEZ, Clay, Apollo. Visual peers: Linear, Attio, Retool, Notion.
- **Project type:** Data-dense local desktop work app with chat as home.

## Aesthetic Direction
- **Direction:** Industrial/Utilitarian × Organic — "Warm Operator."
- **Decoration level:** Intentional. The dense table stays quiet and legible. Warmth and avocado character live in empty states, onboarding, the nav header, and run-ledger "win" moments. **Never decorate the table.**
- **Mood:** Calm, dense, fast, trustworthy — but warm and human. Confidence through restraint, not chrome.
- **Memorable thing:** "Warm, approachable, friendly, on-theme with avocado/Codeology." Every decision serves this. The painted owl with the avocado satchel is the mascot and dock icon. Masters live in `brand/`. The owl belongs in the dock, the rail mark, first-run welcome, and empty states — never on Contacts or other dense tables. One small pixel version of the owl stands on the top edge of the chat composer and shows what the run does (sprite in `frontend/src/chat/mascotSprite.ts`, design board in `brand/mascot/avo-owl-states.html`). The geometric avocado-pit motif remains a color/shape language, not the app icon.
- **Reference sites:** attio.com (density), linear.app (chrome restraint), clay.com (warmth concentrated in low-density zones).

## Typography
- **Display/Hero:** General Sans (500/600) — humanist grotesque, warm letterforms with real personality. Carries "friendly" without loosening density.
- **Body:** General Sans (400/500). 13px in dense surfaces, 14px in prose/marketing.
- **UI/Labels:** General Sans (same as body). Uppercase mono micro-labels use Geist Mono.
- **Data/Tables:** General Sans with `font-variant-numeric: tabular-nums` on any numeric column. Compact letterforms save horizontal space.
- **Code/IDs/Ledger figures:** Geist Mono — record IDs, Apollo credits, fit scores, run numbers, dates.
- **Loading:**
  - General Sans: `https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap`
  - Geist Mono: `https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap` (or self-host via `geist` npm package)
- **Scale (px):** display 40–52 / h1 24 / h2 18 / body 14 / dense-body 13 / metadata 12 / micro-label 11. Tracking: tight on display (-.025em), near-zero on body, +.04–.1em on uppercase mono labels.
- **Chat answers:** one prose scale. Body 15 (16 on narrow screens). Headings scale from the body, so none falls below it: h1 1.47em / h2 1.27em / h3 1.07em / h4 and below 1em, all semibold. Code and table text stay at 13–14. Fenced code uses Geist Mono 13 under a header with the language and a Copy icon button. Syntax colors reuse tokens, so both themes work: keyword `--warn`, string `--accent-deep`, number and literal `--error`, comment `--muted`. Token spans change color only.

## Color
- **Approach:** Balanced — warm neutrals + one disciplined avocado accent + a terracotta "pit" secondary. Color is reserved and meaningful; the accent is not decoration.
- **Primary (Accent · Avocado):** `#5B8C2A` — primary buttons, focus rings, active nav, links, score bars. Tint `#EBF1DF` (selected row, success pill bg). Deep `#3E5E1C` (accent text on tint, hover).
- **Secondary (Pit · Terracotta):** `#C2703D` — sparing only: "needs attention," secondary highlights, the avocado-pit motif. Tint `#F7EADF`.
- **Neutrals (warm — never blue-gray):**
  - Canvas `#FAF8F3` (warm cream, the app background — not white)
  - Surface `#FEFDFB` (warm white — cards, tables, panels)
  - Raised `#F5F2EA` (hover/overlay step-up)
  - Text `#2B2722` (warm near-black — **never #000**)
  - Muted `#6B6259` (warm stone; darkened from #78716C to clear WCAG AA 4.5:1 on the cream canvas for body-sized supporting copy)
  - Border `#E7E3DA` (warm greige hairline)
- **Semantic (tinted-bg pills, dark text — never saturated dots):**
  - success: text `#3E5E1C` on `#EBF1DF` (reuses the green family)
  - warning: text `#92591B` on `#FBEFD8`
  - error: text `#9B3B2E` on `#FBE6E1` (warm brick, not pure red)
  - info: reuse muted/neutral or pit-tint; avoid introducing a cold blue
- **Dark mode (warm dark — brown-black, not blue-black; reduce saturation, brighten accent):**
  - Canvas `#1A1815` · Surface `#232019` · Raised `#2C2821`
  - Text `#F0EBE2` · Muted `#A8A096` · Border `#3A352D`
  - Accent `#8FBF5C` · Accent tint `#2C3320` · Accent deep `#B7DC8C`
  - Pit `#D98A57` · Pit tint `#36281D`
  - warning text `#E0B062` on `#3A2E16` · error text `#E08A77` on `#3A211B`
- **Anti-pattern guard:** no purple/violet gradients, no gradient CTAs, no cold #FFFFFF canvas, no beige-on-beige (keep text genuinely dark on cream).

## Spacing
- **Base unit:** 4px.
- **Density:** Compact. Body 13px, metadata 12px, table row height 36–38px, cell padding 8px horizontal / 0 vertical (height does the work).
- **Scale:** 2xs(2) xs(4) sm(8) md(16) lg(24) xl(32) 2xl(48) 3xl(64). Reserve generous spacing (24–32px) for *between zones* and empty states — never inside dense rows.

## Layout
- **Approach:** Hybrid, grid-disciplined app shell.
- **Shell:** Persistent global rail / center work surface / contextual inspector when evidence or a person brief needs detail. The inspector may collapse on narrow windows; it must never trap the operator away from the thread.
- **Hero object:** The conversation is home. Dense Contacts and person-file views are destinations in the rail; structured tool results appear inline when the assistant is doing sourcing work.
- **Grid:** Desktop-first shell with responsive collapse behavior. Content within panes uses a 4px rhythm and maintains usable composer and approval controls at narrow widths.
- **Border radius:** 8px cards/inputs/panels · 6px buttons · 4px tiny inline tags · full (9999px) pills/avatars/toggles. Friendly-precise band — avoid ≥12px (toy) and ≤4px (clinical).
- **Elevation:** Borders over shadows for dense surfaces (1px `#E7E3DA` hairlines). Reserve soft shadows for floating elements only — command palette, Gmail-draft popup, inspector.

## Motion
- **Approach:** Minimal-functional, with one allowance for warmth in low-density moments.
- **Use:** inspector slide-in, command-palette fade, row hover, filter-chip toggle. A gentle entrance is OK in ledger "win"/celebration moments only. Nothing that slows an operator.
- **Composer owl:** the one continuous animation in the app. It is a 40 x 34 pixel canvas at 8 frames a second, takes no layout room, takes a click only on the owl's body, and is hidden from assistive technology. With reduced motion it shows one still pose for each state.
- **Easing:** enter `ease-out` · exit `ease-in` · move `ease-in-out`. Tokens: `--ease-enter`, `--ease-exit`, `--ease-move`.
- **Duration:** micro 50–100ms · short 150–250ms · medium 250–400ms · long 400–700ms (low-density moments only). Tokens: `--motion-micro` 140ms, `--motion-short` 240ms, `--motion-medium` 320ms; switches move 14–48px.
- **How:** switches and closes (page changes, the Contacts preview, the command dialogs, People ⇄ Tasks, Person File tabs) run through `transition()` in `frontend/src/motion.ts`, a View Transition that names only that kind's elements; `frontend/src/styles/motion.css` holds the rules. Things that appear use keyframes on mount. Browsers without View Transitions switch instantly. Everything sits behind `prefers-reduced-motion: no-preference`.
- **Never animated:** table rows reordering on sort or filter, streaming text per token, anything over 250ms in dense surfaces.

## Design Decisions & Risks
- **Risk taken — warm cream/greige neutrals instead of cold white.** Gain: instant warmth and differentiation at zero density cost. Guard: keep text genuinely dark (`#2B2722`) so cream reads cozy, not muddy.
- **Risk taken — avocado green as primary accent (not cobalt/violet).** Gain: on-theme, memorable, rare in category. Guard: accent-green is deep/flesh; success uses tint+dark text so accent vs. semantic green don't collide.
- **Risk taken — General Sans, not Inter.** Gain: warmth in the text texture itself. Guard: verified legible at 13px in the preview.
- **Safe (category baseline, kept deliberately):** three-pane shell, spreadsheet-grade table with tinted pills, 13px dense rows + tabular numerals, hairline borders over shadows, keyboard-first affordances.

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-06-18 | Initial design system created ("Warm Operator") | Created by /design-consultation. Direction chosen: data-dense operator tool with warm/avocado character. Research-backed (Attio/Linear density + Clay warmth split). Approved after live HTML preview. |
| 2026-08-25 | Chat became the home surface | The sourcing-director job begins with a target and a conversation; Contacts reports active sequences and the person file preserves the full record. |
| 2026-08-26 | Local desktop became the active product | The React/Vite/Tauri shell and Python backend replaced the hosted web app as the implementation target. |
| 2026-11-02 | Contacts follows the Attio records-table pattern | One title row (name, count, icon actions, one Gmail status chip), one toolbar line (view tabs with counts, attention and sort chips, search), sentence-case headers with small icons, light gridlines, tinted pills, a count footer, and no eyebrow or narrating copy. The person preview header shows avatar, name, "N of M" record navigation and Close, as in Clay. All saved people appear; people kept before outreach show as Not started. |
| 2026-11-02 | Empty work stays behind one icon button | A description shows its text, owner and an Edit icon, or one "Add description" button; the editor opens only while editing. Outreach starts as one "Draft email" button. From 1100px the Contacts preview floats over the right of the table (420px, shadow) instead of narrowing it. The preview reuses the Person File sequence pill and Details list, and its attention flag sits behind a "Flag" button or a warn chip. |
| 2026-11-02 | Skills and Memory follow the Contacts pattern | One title row (name, count, one "New" button). Skills is a list beside the selected skill: name, `/command` chip, Built in or Edited pill, then description, use-when and instructions with no field labels; Edit and Delete or Reset are icon buttons, and editing happens in place. Memory is one hairline list: `#id`, text, date or a Review pill with Keep, and Edit and Delete icons. Deletes ask inline. No narrating copy. |
| 2026-12-01 | Account menu at the foot of the rail | The signed-in person (avatar, name, persona, an up arrow) is a button with a hover state; it opens a small menu above it with Settings and, when signed in, Log out. Neither shows in the rail until asked for. Escape, a click elsewhere or picking an item closes it and returns focus; arrow keys move between items. In the icon column the menu opens beside the rail. |
| 2026-12-01 | Customize agent group; Settings as one column of cards | Skills and Memory sit under one rail row, "Customize agent", that opens to show them indented (it opens itself on either page, and carries Memory's review count while closed). Settings is one centered column (820px) where every section is the same card with a 16px heading; label/value facts read left to right; persona choices sit side by side; connector actions are small buttons; text is 13px or larger except the uppercase channel micro-label. Supersedes the earlier rule that only the persona choice gets card chrome. |
| 2026-12-01 | Home: fewer tiles, newest people | Per Fisher's review: the No response and Median days tiles are gone (the Replies chart already shows non-response). Home now shows the four people most recently added to Contacts (real data, newest first): name, role and company, stage and ripeness, when added and the last email either way; each opens the person file, and "See all in Contacts" opens the list. |
| 2026-12-01 | Contacts rows are cards; the toolbar is one line; the rail resizes | Replaces the records-table gridlines: each person is a rounded card (hairline border, 8px gap, hover shadow, accent when selected) over a real `<table>`, with no column lines and quiet headers. The toolbar never wraps on desktop (search shrinks to its icon first, status filters scroll with a slim scrollbar); phones still stack. Default sort is Recently opened (saved views move to v2, keeping filters but adopting the new sort once). The full rail can be dragged from its right edge (200–360px, arrow keys on the focusable separator, double-click resets to 232px), remembered per browser; no handle in the icon column or the narrow sheet. |
| 2026-12-01 | Dashboard is the landing page | A bare visit opens `#/home` (links into the app are kept); the rail has a Dashboard item and the logo goes there too. The heading greets by first name from the Google profile ("Hello *Name*", the name in green italic Times New Roman; "there" when no name is known). Landing plays a slow ~2.5s reveal: tiles rise one by one with numbers counting up, the line draws, bars grow in turn, table rows fade in; semester switches replay quickly; reduced motion shows it all at once. A global `.sr-only` rule now hides screen-reader text that was showing on screen. |
| 2026-12-01 | Home dashboard behind the logo | The rail logo links to `#/home` (chat stays at `#/`). For leadership: a semester switch, stat tiles that compare to the semester before in words, a "People emailed" line (running total or per week; future weeks left empty, never zero) and a "Replies" stacked bar by month (Responded `--chart-responded`, No response `--chart-no-response`, validated for color-vision deficiency in both themes), each with hover and arrow-key tooltips and a table view. Semester numbers are labeled **Demo data** (`dashboard/mockStats.ts`) until a backend count replaces them. For operators: a "Needs you today" strip with real counts that opens Contacts on the right slice. |
| 2026-12-01 | Contacts table: one Next task column, no Summary | Next task and Attention merge: the task, then an Overdue or Due today pill (otherwise its date), then any other reason (flag, reply, suggestion); the task's own due reasons are not repeated. Summary leaves the table and stays in the preview and person file. Needs attention still filters. A "Recently opened" sort uses opens remembered in this browser, read when the sort is picked so the list never reorders mid-browse. |
| 2026-12-01 | Ripeness meter on Contacts | An avocado that ripens with the time since the last email: we wrote last → Unripe 0–3 days, Ripe 4–9, Overripe 10+; they wrote last → Ripe, Overripe from day 2. Only Open and In conversation ripen. In the table it is a data pill (icon + stage + days, never color alone), not decoration; the preview shows a meter with one sentence of why. Overripe counts as Needs attention, and Contacts can sort by ripeness. The meter fills on show (700ms, a low-density moment) and overripe pills pulse twice; reduced motion turns both off. |
| 2026-12-01 | Switches ease instead of cutting | Page changes, the Contacts preview (open, close, previous/next), ⌘K and Find saved person, People ⇄ Tasks and Person File tabs use 140–320ms View Transitions with motion tokens, visible enough to read as a change of place yet short enough that long sessions never wait on it; reduced motion turns it all off. |
| 2026-11-30 | A pixel owl stands on the chat composer | Fisher asked for a mascot that acts by itself, like the Claude crab. It has 14 states: breathe, laptop, coffee, music, snack and nap while idle; queued; thinking, searching, writing and approval during a run; success, error and stopped after a run. A click on the owl gets a hop, a wave or a heart. Three sounds, made in code: a knock for approval, a soft slide down for a failed run, a marimba note for a click. Settings has a switch that turns the sounds off. This is an approved exception to minimal motion. |
| 2026-08-28 | Owl mascot replaced the geometric avocado dock icon | New painted brand set: flight pose as the app icon, mapping pose on empty threads, meadow pose stored, landing-hero on first-run welcome, light social card on the README. |
