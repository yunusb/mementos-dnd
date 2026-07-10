# Design

## Purpose

This document is the concrete visual design context for Mementos DnD. It gives future product surfaces one stable visual reference without repeating product strategy, domain history, or implementation decisions.

Product and experience direction live in [Product Direction](PRODUCT_DIRECTION.md). Story-specific structure and interaction live in `docs/work/<milestone-story>/DESIGN.md`.

## Direction Decision

The visual register is `Living Campaign Chronicle`. Its accepted composition is `Editorial Ledger`.

Mementos should feel like the table's maintained campaign record: editorial, durable, and unmistakably related to tabletop play. It should not simulate a leather binder, parchment prop, character sheet, sourcebook page, or fantasy game interface.

`Editorial Ledger` gives that register a recognizable signature: a compact running head, indexed ledger rows, a numbered section spine, and one continuous record folio. Campaign archive rows, chronicle sections, evidence excerpts, and official versions share this ruled rhythm. The identity comes from composition, typography, numbering, and language rather than cards, fantasy decoration, or badge color.

Archive chrome remains cool, flat, and plainly digital. Only the maintained Chronicle or official record receives the warmer folio surface and serif reading voice.

This direction supersedes the earlier `Adventurer's Dossier` and `Productized DnD Sheet` directions as implementation guidance. Those explorations over-weighted parchment, dice, seals, and generated mockup atmosphere. They remain historical research only.

The 2026-07-10 `Living Campaign Chronicle` implementation remains valid behavior and information-architecture history, but its visual execution is not the acceptance target. It was too dependent on rounded enclosures, pills, generic serif styling, and repeated summaries to feel authored.

## Design Axes

- Calm over theatrical: repeated reading and review take priority over atmosphere.
- Editorial over dashboard-like: the campaign log is a record with structure, not a grid of metrics or cards.
- Operational where state matters: upload, processing, retry, conflict, publication, and access use direct product language and compact controls.
- Dense but breathable: repeated records and evidence scan efficiently; long prose keeps a comfortable measure.
- Restrained rather than immersive: DnD identity comes from campaign semantics, hierarchy, and a few authored cues, not from covering the UI in fantasy material.
- Expert-efficient with clear first use: returning table members move quickly, while empty and rare states still explain the next safe action.

## Perceptual Standard

Within five seconds, a returning table member should describe the surface as a maintained campaign record before describing it as an admin dashboard.

- Campaign identity remains recognizable when status color is removed.
- One state and one next action dominate the current mode.
- The primary artifact begins in the first viewport; orientation copy does not postpone the work.
- Archive, Chronicle, Evidence, and History remain distinguishable in grayscale through composition and typography.
- Removing campaign terminology must not leave an interchangeable software template.
- Desktop and mobile feel like the same product, not a desktop layout followed by a compressed fallback.

Formal checklist conformance is insufficient when the rendered result still feels generic.

## Reference Principles

Use external references as lenses, not trade dress:

- [Google Design](https://design.google/library/minimal-meaningful) informs clear hierarchy, adaptive composition, accessibility, and the idea that restrained form still needs feeling. It does not make Mementos a Material-skinned product.
- [Impeccable](https://impeccable.style/docs/context/) informs critique discipline: distill each surface around its job, remove nested-card noise, establish a deliberate type and spacing system, and harden real states and responsive behavior.
- [Total TypeScript](https://www.totaltypescript.com/) is observed inspiration for confident editorial voice, short scannable units, and close-at-hand wayfinding. Its palette, illustrations, wizard identity, and sales-page composition are not references to copy.

## Register

The app combines three visual layers:

1. `Archive chrome` — quiet navigation, campaign/session context, actions, identity, privacy, and state.
2. `Chronicle artifact` — the draft or official campaign log as the primary editorial surface.
3. `Table evidence` — transcript, raw-audio metadata, processing detail, source references, and history as supporting material.

Only the chronicle artifact should carry a stronger authored personality. Controls and operational surfaces should remain plainly digital.

The signature composition is:

- `Archive ledger` — one continuous session list with a narrow numeric gutter and hairline separators. Sessions are rows, never individual cards.
- `Running head` — one compact campaign/session line containing identity, role or material state, selected mode, and one primary action. Do not repeat those facts in a summary-card band.
- `Chronicle folio` — one continuous reading surface whose nine sections use an `01–09` index gutter, serif headings, and ruled divisions. It is not a card containing smaller cards.
- `Evidence rail` — a narrow contextual rail on wide screens only when it directly supports the current work. It disappears rather than leaving dead space.
- `Operational ledgers` — Evidence and History reuse the numeric gutter and row rhythm while staying cooler and sans-led.

DnD identity should be visible through:

- campaign, session, chapter, table record, draft, and official-version language;
- compact session numbering and a campaign emblem or monogram;
- a readable old-style serif for campaign/session and chronicle headings;
- a numbered section spine and ruled editorial rhythm for the nine campaign-log sections;
- restrained ink, moss, oxblood, brass, bone, and slate roles;
- a single seal-like official marker where publication state genuinely matters.

Campaign emblems are unboxed monograms or authored marks. Repeated rounded-square icon tiles and decorative section glyph containers are not part of the identity system.

Do not use `Adventurer's Dossier` as a persistent subtitle. The product name, campaign identity, and current record should carry the hierarchy.

## Color Direction

Color is semantic before atmospheric.

- `Canvas`: low-chroma cool neutral; it recedes behind the work.
- `Surface`: neutral app panels and controls with clear boundaries.
- `Record`: a subtly warmer reading surface used only for the campaign log or official record.
- `Ink`: near-black or near-white text with a strong muted-text companion.
- `Primary action`: deep forest in light mode and a lighter moss expression in dark mode.
- `Draft / review`: restrained brass or amber.
- `Official / success`: stable moss or green, distinct from primary actions through shape and label.
- `Processing / supporting`: slate blue.
- `Failure / destructive`: oxblood or red.
- `Privacy / unavailable`: neutral slate unless action is urgent.

Every status combines color with text and, where useful, an icon. Light and dark themes use the same semantic roles. Warning, failure, muted, and disabled text must retain readable contrast against their actual rendered surfaces; translucent overlays must not inherit an incompatible foreground.

Avoid a one-note beige palette, a global blue-gray dashboard, saturated fantasy colors, purple AI gradients, and large tinted state panels when a compact status row will do.

Reference anchors for visual exploration are listed below. They are role targets, not permission to skip contrast testing or to expose raw values as implementation vocabulary.

| Role       | Light reference | Dark reference | Use                                        |
| ---------- | --------------- | -------------- | ------------------------------------------ |
| Canvas     | `#F1F3EF`       | `#141814`      | Cool background behind the work            |
| Surface    | `#FCFCF8`       | `#1C211D`      | Plainly digital chrome and controls        |
| Record     | `#FBF6E9`       | `#23231E`      | Chronicle and official-record content only |
| Ink        | `#1D211C`       | `#F2F0E8`      | Primary text                               |
| Forest     | `#234B3B`       | `#94BCA0`      | Current mode and primary action            |
| Brass      | `#966C2C`       | `#D5AD65`      | Draft and review attention                 |
| Moss       | `#3F664A`       | `#9BC19D`      | Official and success state                 |
| Slate blue | `#526A7A`       | `#91A9B9`      | Processing and evidence support            |
| Oxblood    | `#7A3436`       | `#DB8D89`      | Failure and destructive consequence        |

Neutral canvas and surfaces occupy most of every screen. Forest is not the color of every link or heading; brass is not decoration; moss does not compete with the primary action; status remains understandable without a tinted pill or background.

## Typography Direction

- Preferred pairing: `Newsreader` for record identity and `Public Sans` for application UI. An equivalent replacement must preserve the same reading character and role separation; a browser-default serif plus system sans is not the finished identity.
- Use Newsreader for the product wordmark, campaign/session titles, Chronicle title, section headings, and Chronicle reading prose.
- Use Public Sans for navigation, controls, forms, state copy, evidence, history, helper copy, and dense metadata.
- Use tabular numerals for timestamps, durations, counts, and versions where alignment helps scanning.
- Chronicle prose targets a 66–72 character measure and approximately `1.6` line height. It remains normal reading size on mobile rather than shrinking to helper-copy scale.
- Prefer regular or medium serif weights and medium or semibold sans weights. Avoid extra-bold display treatment and excessive uppercase micro-labels.
- The serif identifies table memory; the sans identifies product operation. Do not mix them arbitrarily inside the same visual role.
- Do not use blackletter, chancery, all-caps fantasy display faces, or imitation sourcebook typography in normal workflows.
- Do not mix multiple display faces. One editorial serif plus one UI sans is enough.

## Layout And Density

The layout follows the user's current mode instead of showing every capability in one document-length stack.

- Keep campaign and session context stable near the top of the workspace.
- Give one surface primary emphasis per mode: campaign ledger, session overview, chronicle, evidence, or history.
- Place directly related support beside the primary surface on wide screens; never leave a large empty secondary column after the first viewport.
- Use compact ledger rows for repeated sessions and versions. Avoid a separate large card and repeated button for every row.
- Use lists, ruled sections, split panes, tabs, disclosures, and inline state rows before card stacks.
- Keep the chronicle reading measure comfortable. Editing controls may use the available width, but prose should not stretch across the entire viewport.
- Do not put capture, processing, deletion, publication, history, transcript tools, and raw-audio metadata in one uninterrupted page sequence.

Desktop session review should normally use a primary chronicle pane and a narrower contextual evidence pane. Mobile should show one mode at a time with explicit `Chronicle`, `Evidence`, and `History` navigation and a reachable safe action area when edits exist.

### Responsive composition

- Preserve the Chronicle reading measure before adding a support rail. Collapse the rail instead of compressing the record.
- Mobile uses one mode and one content column. The folio runs nearly edge-to-edge inside the page gutter instead of sitting inside several nested surfaces.
- At a representative `390 × 844` viewport, campaign/session context, state, selected mode, one next action, and the beginning of the primary work are visible without scrolling through summary cards.
- Chronicle sections become ruled one-at-a-time disclosures on mobile while retaining their `01–09` identity.
- Ledger rows reflow into index, title/state, and action bands without turning into cards.
- Save and publish may use a non-obscuring safe-action bar while edits exist. Longer publication explanation opens progressively.

## Spacing And Visual Rhythm

- Use a compact 4/8-based spacing rhythm for controls and metadata, with larger breaks only between genuine information groups.
- Prefer thin rules and whitespace over enclosing every group in a rounded rectangle.
- Keep corners modest. Repeated large-radius cards make the archive feel generic and reduce density.
- Section indexes, headings, and version markers should create a predictable vertical rhythm across long records.
- The first viewport should not be consumed by explanatory panels when the primary record or action is already available.

## Shape And Enclosure Rules

- Hairline rules, alignment, and whitespace are the default grouping tools.
- Repeated records share one ledger boundary or no outer boundary; they do not become stacks of individually rounded cards.
- Do not nest bordered cards. One enclosure level is the maximum for ordinary workflow content.
- Controls use modest corners; record surfaces are nearly square. Full pills are reserved for filters or rare compact tokens, not routine metadata.
- Icons are inline and unboxed. The campaign emblem and one official marker are the only identity/state exceptions.
- Dashed borders belong to file drop targets only.
- A tinted panel is reserved for a warning requiring action, not explanatory prose.

## Elevation, Texture, And Motion

- App chrome and operational panels are flat or use a single subtle elevation level.
- The chronicle may use a slight warm surface shift, fine rule, or restrained inset edge to distinguish the record from the canvas.
- Do not use global graph paper, faux parchment grain, torn edges, leather, binder rings, map textures, wax-seal decoration, or scattered dice.
- A campaign emblem, section glyph, bookmark marker, or official seal is allowed only when it carries identity, navigation, or state.
- Motion communicates loading, progress, mode change, saved state, or conflict. It is never ambient fantasy decoration.

## Component Vocabulary

Use a coherent visual vocabulary such as:

- archive header with product identity and account/theme actions;
- campaign context bar with campaign emblem, access role, and primary action;
- compact session ledger row with number, title, state, recency, and next action;
- session mode navigation for Overview, Chronicle, Evidence, and History;
- chronicle header with draft/official state, save state, and publication action;
- chronicle section index and ruled record sections;
- evidence row with speaker, timestamp, excerpt, and source marker;
- compact processing stepper or state rail;
- version ledger with current/older hierarchy;
- inline field note for uncertainty or review attention;
- explicit empty, denied, unavailable, conflict, and failure states;
- one official-record seal marker, used sparingly.

These terms describe visual roles, not implementation components or imports.

## State Treatment

- State belongs close to the object it describes.
- Use a compact summary plus next action; avoid repeating the same state in multiple cards above the work.
- Processing communicates the current product step, durability, last update when meaningful, and whether the user can leave.
- Draft and official states remain visually distinct even without color.
- Unsaved and stale states stay visible near save/publish actions until resolved.
- Denied and unauthenticated states are calm, generic, and free of private campaign details.
- Destructive actions sit behind deliberate context and never compete visually with the primary review action.

## Historical Visual Explorations

The following generated concepts record earlier exploration. They are not implementation targets and their layouts, text, features, material effects, and decorative details are non-canonical:

- [Initial calm workspace concept](design/assets/mementos-product-ui-concept-2026-06-13.png)
- [Productized DnD sheet exploration](design/assets/mementos-concept-productized-dnd-sheet-2026-06-21.png)
- [Adventurer's Dossier exploration](design/assets/mementos-concept-adventurers-dossier-2026-06-21.png)
- [Campaign Archivist exploration](design/assets/mementos-concept-campaign-archivist-2026-06-21.png)
- [Polished SaaS exploration](design/assets/mementos-concept-polished-saas-2026-06-21.png)
- [Mobile companion exploration](design/assets/mementos-concept-mobile-table-companion-2026-06-21.png)

Future visual references must demonstrate in-scope product structure, realistic content density, accessible states, and mobile mode separation before they can guide implementation.

## Editorial Ledger Reference Gate

Before another full UI propagation, a coherent reference package must demonstrate:

- campaign archive on desktop and mobile;
- Chronicle on desktop and mobile, including the numbered spine and safe action treatment;
- Evidence and History as flat operational ledgers;
- light and dark typography, semantic color, focus, warning, and status treatments;
- the same sanitized campaign and session context across every frame.

Approval fails if the references use interchangeable card stacks, pill-shaped routine metadata, repeated rounded icon tiles, repeated session summaries, generic serif/system typography, a muddy brown dark-mode folio, or more than one visually primary action.

### Current reference package

- [Campaign archive — desktop and mobile](design/assets/mementos-editorial-ledger-archive-2026-07-10.svg)
- [Chronicle — desktop and mobile](design/assets/mementos-editorial-ledger-chronicle-2026-07-10.svg)
- [Evidence, History, dark Chronicle, semantic states, and focus](design/assets/mementos-editorial-ledger-operations-2026-07-10.svg)
- [Generated Editorial Ledger synthesis](design/assets/mementos-editorial-ledger-generated-synthesis-2026-07-10.png)
- [Internal rendered-reference review](design/editorial-ledger-reference-review-2026-07-10.md)

These references use one sanitized visual language and realistic density. They define hierarchy, proportion, typography roles, color roles, enclosure rules, and responsive composition; they are not executable specifications and do not add product scope.

The three SVG boards are canonical for exact structure, labels, and proportions. The generated PNG is a secondary synthesis for quickly communicating the overall visual character. It may contain small generated-text or spacing deviations and must not override the SVGs, this document, or the story design.

<details>
<summary>Generated synthesis prompt</summary>

```text
Use case: ui-mockup
Asset type: polished visual-direction board for the Mementos DnD responsive web application

Create one high-fidelity landscape UI concept board derived faithfully from the three Editorial Ledger reference images. Consolidate them into a coherent presentation with a desktop Campaign Archive, a desktop Chronicle, a mobile Chronicle, and compact supporting specimens for Evidence, History, and dark semantic states. This is the same accepted Editorial Ledger direction, not a new concept.

Use crisp, production-grade product-design presentation: flat digital surfaces, precise hairline rules, strong alignment, realistic responsive proportions, readable hierarchy, and restrained polish. Make the desktop Chronicle the largest hero frame, the desktop Campaign Archive the second major frame, and include a clearly legible mobile Chronicle. Add smaller supporting strips for flat Evidence and History ledgers and a cool-charcoal dark-mode state specimen. Keep every screen straight-on and undistorted.

Use Living Campaign Chronicle expressed as Editorial Ledger: continuous ruled ledgers, compact running heads, narrow numeric gutters, a visible 01–09 Chronicle spine, one warm reading folio, cool operational chrome, unboxed monograms, one current state, and one primary action. Use an elegant book/editorial serif in the character of Newsreader for product identity, campaign titles, Chronicle headings, and prose; use a neutral legible sans in the character of Public Sans for controls and metadata.

Use cool canvas #F1F3EF, near-white surface #FCFCF8, warm record #FBF6E9, ink #1D211C, forest #234B3B, brass #966C2C, moss #3F664A, slate blue #526A7A, and oxblood #7A3436. Dark mode uses cool near-black chrome #141814 and subtle warm charcoal record #23231E, never muddy brown.

Preserve the accepted information architecture and screen roles. Do not add features. Avoid nested card stacks, routine pill badges, rounded-square icon tiles, dashboard metric cards, generic gradients, glass effects, parchment texture, torn paper, leather, dice, fantasy maps, sourcebook imitation, wax seals, decorative illustrations, official Dungeons & Dragons trade dress, watermarks, and illegible filler text.
```

</details>

## Do's And Don'ts

Do:

- make campaign, session, access role, current state, primary action, and next step obvious;
- make the campaign log feel like the table's maintained record;
- let tabletop identity emerge from terminology, record hierarchy, typography, emblems, and section rhythm;
- keep the transcript and operational metadata visibly supporting;
- separate Overview, Chronicle, Evidence, and History modes;
- validate light/dark contrast and real mobile ergonomics on rendered screens;
- use sanitized or redacted content in durable evidence.

Do not:

- add a fantasy subtitle or decorative motif to compensate for weak information architecture;
- simulate parchment, leather, a character sheet, a sourcebook, or a virtual tabletop;
- cover the canvas in grid or map texture;
- stack every workflow and rare state into one scrolling page;
- use card grids where a ledger, record, split pane, or inline state is clearer;
- expose provider internals, raw identifiers, or private material to regular members;
- copy official Dungeons & Dragons trade dress, logos, ampersands, artwork, names, monsters, sourcebook layouts, Etsy sheets, or Homebrewery templates;
- treat generated concept images as executable specifications.

## Relationship To Product Direction

`PRODUCT_DIRECTION.md` owns product strategy, actors, product modes, information architecture, state behavior, responsive behavior, accessibility, and content tone.

This file owns the visual interpretation: register, semantic color, typography, density, rhythm, elevation, texture, motion, and shared visual vocabulary.

## Readiness

The Editorial Ledger reference package was accepted on 2026-07-10, the US-022 story design maps its surfaces and states to the references, and the reviewed T006C/T006D task breakdown is ready for implementation. Earlier `Adventurer's Dossier` and `Living Campaign Chronicle` implementation screenshots remain historical evidence; they do not prove conformance to the chosen Editorial Ledger composition.
