# Design

## Purpose

This document is the concrete visual design context for Mementos DnD. It gives future product surfaces one stable visual reference without repeating product strategy, domain history, or implementation decisions.

Product and experience direction live in [Product Direction](PRODUCT_DIRECTION.md). Story-specific structure and interaction live in `docs/work/<milestone-story>/DESIGN.md`.

## Direction Decision

The visual register is `Living Campaign Chronicle`.

Mementos should feel like the table's maintained campaign record: editorial, durable, and unmistakably related to tabletop play. It should not simulate a leather binder, parchment prop, character sheet, sourcebook page, or fantasy game interface.

This direction supersedes the earlier `Adventurer's Dossier` and `Productized DnD Sheet` directions as implementation guidance. Those explorations over-weighted parchment, dice, seals, and generated mockup atmosphere. They remain historical research only.

## Design Axes

- Calm over theatrical: repeated reading and review take priority over atmosphere.
- Editorial over dashboard-like: the campaign log is a record with structure, not a grid of metrics or cards.
- Operational where state matters: upload, processing, retry, conflict, publication, and access use direct product language and compact controls.
- Dense but breathable: repeated records and evidence scan efficiently; long prose keeps a comfortable measure.
- Restrained rather than immersive: DnD identity comes from campaign semantics, hierarchy, and a few authored cues, not from covering the UI in fantasy material.
- Expert-efficient with clear first use: returning table members move quickly, while empty and rare states still explain the next safe action.

## Register

The app combines three visual layers:

1. `Archive chrome` — quiet navigation, campaign/session context, actions, identity, privacy, and state.
2. `Chronicle artifact` — the draft or official campaign log as the primary editorial surface.
3. `Table evidence` — transcript, raw-audio metadata, processing detail, source references, and history as supporting material.

Only the chronicle artifact should carry a stronger authored personality. Controls and operational surfaces should remain plainly digital.

DnD identity should be visible through:

- campaign, session, chapter, table record, draft, and official-version language;
- compact session numbering and a campaign emblem or monogram;
- a readable old-style serif for campaign/session and chronicle headings;
- section glyphs and ruled editorial rhythm for the nine campaign-log sections;
- restrained ink, moss, oxblood, brass, bone, and slate roles;
- a single seal-like official marker where publication state genuinely matters.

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

## Typography Direction

- Use a readable old-style or book serif for the product wordmark, campaign/session titles, chronicle title, and major record section headings.
- Use a neutral sans for navigation, controls, forms, state copy, transcript tools, and dense metadata.
- Use tabular numerals for timestamps, durations, counts, and versions where alignment helps scanning.
- Keep body text comfortable for long reading; labels and helper copy should remain legible at mobile sizes.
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

## Spacing And Visual Rhythm

- Use a compact 4/8-based spacing rhythm for controls and metadata, with larger breaks only between genuine information groups.
- Prefer thin rules and whitespace over enclosing every group in a rounded rectangle.
- Keep corners modest. Repeated large-radius cards make the archive feel generic and reduce density.
- Section indexes, headings, and version markers should create a predictable vertical rhythm across long records.
- The first viewport should not be consumed by explanatory panels when the primary record or action is already available.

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

This revised visual context is ready to guide story-design reconciliation and frontend task breakdown. Existing UI and evidence must be reviewed against this direction; earlier `Adventurer's Dossier` screenshots do not prove conformance.
