# Design

## Purpose

This document is the concrete visual design context for Mementos DnD. It gives future product surfaces a stable visual reference without repeating product strategy, domain history, or technical implementation decisions.

Product and UX direction live in [Product Direction](PRODUCT_DIRECTION.md). Story-specific surfaces live in `docs/work/<milestone-story>/DESIGN.md`.

## Register

Mementos DnD uses a DnD-first product register. It should feel unmistakably like a campaign archive, field journal, and table record workspace, not a generic document SaaS with fantasy labels attached.

The authenticated app is a repeated-use workspace for private campaign material. Design should support reading, review, correction, publication, and state comprehension. It should not act like a marketing landing page, fantasy game UI, or decorative tabletop prop.

The stronger visual target is an `Adventurer's Dossier`: a productized campaign binder that borrows from DnD paper sheets, parchment handouts, dice, wax seals, map scraps, and rulebook/stat-block hierarchy while remaining an efficient SaaS workspace.

## Moodboard Direction

Use these cues as written references, not copied external images. The primary direction is `Adventurer's Dossier`: a DnD-native product workspace that feels like the table's living campaign binder and official record.

- a quiet document workspace for long-form review;
- a campaign archive with durable state and version history;
- a collaborative editorial review surface with calm annotations;
- `Tabletop Operations` cues for state-heavy flows: compact timelines, session ledgers, status tokens, and clear next actions;
- `Arcane Field Notes` cues for review flows: subtle annotation marks, source/evidence references, map-line dividers, and field-note labels;
- clear tabletop materiality through parchment-toned record sheets, character-sheet boxes, d20/dice status tokens, binder tabs, bookmark ribbons, ledger rows, map-grid traces, wax/seal-like status marks, and campaign/chapter/session language;
- private-team SaaS clarity for forms, actions, permissions, and state recovery.

Dice, parchment, sheet grids, and wax seals are allowed when they carry state, hierarchy, or identity. They should behave like product-system material, not loose decoration. Avoid novelty typefaces, unreadable fantasy chrome, dark blurred stock backgrounds, purple-blue gradients, glassmorphism, bokeh/orbs, and card grids that compete with reading.

Parchment and paper texture may be stronger than in the earlier direction, especially for campaign-log, official-record, session-ledger, and review surfaces. Keep app chrome calmer so the document surface can carry the DnD feeling without making every control feel aged or noisy.

## External Visual References

These references informed the visual direction only. Do not copy their images, templates, code, logos, names, or trade dress into the product.

- [Etsy vintage DnD character journal listing](https://www.etsy.com/listing/1667433769/vintage-printable-dnd-character-journal): useful for parchment sheets, character-sheet boxes, spell-card/journal density, and printable handout feeling. The listing states personal use only, so it is inspiration only.
- [Black Chancery](https://fr.fontriver.com/font/black_chancery/): useful as a possible mood reference for display accents. Verify the exact license before bundling any font file; never use blackletter/chancery faces for dense body, controls, transcript, or error text.
- [Solbera DND5e fonts](https://github.com/jonathonf/solbera-dnd-fonts): useful as sourcebook typography inspiration, but the repository identifies the fonts as CC BY-SA 4.0. Treat bundling or deriving from them as a licensing decision, not a casual styling choice.
- [Homebrewery PHB-style references](https://www.reddit.com/r/homebrewery/comments/qubn28/phbstyle_including_title_page_credits_page/): useful for sourcebook-like section rhythm, cover/page concepts, and stat-block hierarchy. Do not copy Homebrewery templates or official Player's Handbook trade dress.
- [Wizards Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy) and [D&D SRD](https://www.dndbeyond.com/srd): do not use official Dungeons & Dragons logos, ampersands, official artwork, official setting/module/place names, monsters, or trademarks in generated examples or product fixtures without explicit legal/product acceptance.

## Color Direction

- Foundation: neutral canvas and ink tones that make long campaign-log text comfortable.
- Surface separation: subtle borders and background shifts, not heavy shadows or nested cards.
- Primary action: strong campaign-ink or table-green action color used consistently for active commands.
- Review state: warm review accent for draft, needs-attention, or in-review material.
- Success/publication: stable green or equivalent positive role for accepted, published, or looks-good states.
- Warning/failure: distinct warning and failure roles that include text labels and do not rely on color alone.
- Privacy/denied: neutral, explicit, and non-alarming unless the user must act.
- Light and dark modes should be first-class theme expressions using the same semantic roles, not separate one-off palettes.

The palette should not read as one-note beige/parchment, purple-gradient AI UI, dark slate dashboard, or fantasy game chrome. The right target is stronger DnD identity with enough hue contrast that state, action, and review roles stay legible.

## Typography Direction

- Product identity and campaign/session titles should be clear and confident.
- Display accents may use a restrained chancery, blackletter, or old-style fantasy serif feeling for the app wordmark, campaign title, session title, and major document headings.
- Section headings inside work surfaces should be compact and scannable.
- Campaign-log body text should prioritize reading comfort.
- Transcript text should support dense scanning, timestamps, and speaker labels.
- Avoid novelty fantasy type for body text, controls, tables, transcript, validation messages, and mobile labels. If a fantasy display face harms scanning at small sizes, replace it with a readable serif or sans.

## Layout And Density

- Workspace-first layout with stable campaign/session context.
- The draft or published campaign log should have the clearest reading surface.
- Transcript, raw audio, vocabulary hints, processing details, and operational details are supporting surfaces.
- Avoid cards inside cards. Use panels, lists, document surfaces, tables, and inline states where they are clearer.
- Density should be useful for repeated review without becoming a spreadsheet.

## Elevation, Texture, And Motion

- Elevation should clarify layers, not decorate them.
- Texture may be visible on document, ledger, and record surfaces: paper grain, parchment wash, worn edges, ink borders, binder tabs, and faint map lines are acceptable.
- Keep texture out of dense controls and transcript rows unless it remains quiet enough for small text.
- Motion should communicate async progress or state change, not atmosphere.

## Component Vocabulary

Use visual language such as:

- atomic product tokens for status, icons, section rhythm, and theme roles;
- stable app header;
- campaign/session context area;
- document-like campaign-log surface;
- parchment record sheet;
- character-sheet stat row or decision grid;
- d20/dice status token;
- binder tab or bookmark-ribbon section marker;
- wax/seal-like official-record marker;
- supporting transcript surface;
- review note or attention row;
- status badge with text;
- inline validation;
- deliberate publication confirmation;
- compact session list status.

Do not prescribe implementation component imports here.

## Generated Examples

![Mementos product UI concept](design/assets/mementos-product-ui-concept-2026-06-13.png)

### Prompt

Generated with `imagegen` on 2026-06-13.

```text
Create one high-fidelity product UI concept image for Mementos DnD. It should show the app as a calm shared campaign memory workspace: a session detail page with a draft campaign log as the primary reading surface, a supporting transcript area, processing/review state, and subtle tabletop atmosphere. Use product UI register, restrained warm document-aware styling, neutral foundation, clear review/publication accents, realistic workspace density, stable campaign/session context, no nested cards, no fantasy parchment, no medieval ornament, no purple-blue gradients, no glassmorphism, no route/file references, and no implementation details.
```

### Interpretation Notes

The image demonstrates:

- draft campaign log as the primary workspace artifact;
- transcript as supporting material;
- visible campaign/session context;
- restrained state accents for review and publication;
- product density suitable for repeated review work;
- tabletop flavor carried through content and subtle cues rather than ornament.

The image does not decide:

- final layout, routes, component library, or implementation files;
- exact copy, data model, or navigation labels;
- exact color tokens or typography implementation;
- production interaction behavior.

## M001 UI/UX Hardening Concepts

Generated with `imagegen` on 2026-06-21 and persisted as visual direction references for `US-022`. The stronger tabletop-sheet concepts supersede the earlier softer concepts as the primary DnD-feel reference.

### Productized DnD Sheet

![Productized DnD sheet concept](design/assets/mementos-concept-productized-dnd-sheet-2026-06-21.png)

Primary implementation-facing reference. This concept keeps the stronger parchment, dice, character-sheet, wax-seal, and campaign-binder language while preserving readable SaaS workflows.

Use this concept to guide:

- parchment-toned campaign-log and official-record surfaces;
- dice and seal tokens for status, review, publication, and failure;
- character-sheet boxes for decisions, outcomes, session metadata, and compact summaries;
- session ledger rows that feel like campaign entries rather than generic cards;
- mobile surfaces with the same tabletop identity but simpler density.

### Adventurer's Dossier

![Adventurer's Dossier concept](design/assets/mementos-concept-adventurers-dossier-2026-06-21.png)

Atmosphere reference. This concept captures the desired tabletop feeling: dice, parchment, character-sheet fragments, wax seals, blackletter accents, and campaign journal materiality.

Use this concept to guide:

- the upper bound of DnD atmosphere;
- paper, ink, seal, dice, and sheet motifs;
- campaign-log-as-artifact feeling;
- visual confidence that Mementos belongs at a tabletop.

Do not copy this concept literally into production. It is too prop-heavy for repeated workflow surfaces; production UI should translate its material language into the cleaner `Productized DnD Sheet` direction.

### Campaign Archivist

![Campaign Archivist concept](design/assets/mementos-concept-campaign-archivist-2026-06-21.png)

Earlier structure reference. This concept remains useful for archive navigation, session timeline, draft campaign log, official record workflow, version history, transcript evidence, and private-table cues.

Use this concept to guide:

- archive-first navigation and session ledger density;
- campaign-log-as-document hierarchy;
- official record workflow, version history, and review state treatment;
- subtle map, seal, field-note, and table-record motifs;
- stronger DnD feeling without decorative fantasy framing.

### Polished DnD SaaS Workspace

![Polished DnD SaaS workspace concept](design/assets/mementos-concept-polished-saas-2026-06-21.png)

Supporting desktop reference. This concept is useful for app-shell clarity, campaign/session context, transcript evidence placement, publish affordances, and readable review workspace density.

Use this concept to guide:

- desktop information architecture for campaign and session review;
- side-by-side campaign log, transcript evidence, and source material;
- clear draft, complete, and official-record state summaries;
- toolbar/action placement for repeated review work.

### Mobile Table Companion

![Mobile Table Companion concept](design/assets/mementos-concept-mobile-table-companion-2026-06-21.png)

Supporting mobile reference. This concept is useful for mobile hierarchy across campaign workspace, session review, and official record workflows.

Use this concept to guide:

- campaign/session identity before secondary evidence;
- compact session ledger rows with review and official states;
- tabbed or segmented access to log, evidence, transcript, and history;
- reachable save, publish, correction, and navigation actions;
- privacy and member-only messages that stay visible without exposing private content.

### Prompt Family

These concepts came from the same product direction: Mementos DnD as a campaign archivist workspace, balanced between serious SaaS operations and tabletop roleplaying atmosphere.

The prompt family emphasized:

- clean, mobile-adapted DnD campaign memory workspace;
- campaign archive, tabletop operations, and subtle arcane field-note cues;
- neutral document canvas, charcoal ink, muted brass/amber review accents, stable green published accents, and restrained red failure accents;
- campaign log as the hero artifact, transcript as supporting evidence, and AI as draft assistance;
- upload, processing, retry, deletion, access denial, review, publication, correction, and history states as first-class product surfaces.

The prompt family explicitly avoided:

- copying Etsy character sheets, Homebrewery templates, official Player's Handbook trade dress, or official Dungeons & Dragons logos/trademarks;
- official DnD setting, module, place, monster, or character names in product fixtures and generated examples;
- parchment-heavy full-app chrome that makes controls noisy;
- decorative medieval ornament that does not carry state or hierarchy;
- novelty fantasy fonts;
- dark smoky fantasy dashboards;
- purple AI gradients;
- glassmorphism;
- nested cards;
- marketing hero layout.

### Interpretation Notes

The images do not decide final routes, component imports, exact copy, data model, behavior, color token names, or implementation files. They are product-surface references for mood, hierarchy, state visibility, and DnD-native visual language.

Image text is not canonical. If image text conflicts with product direction, user stories, architecture direction, or accepted decisions, those docs win.

## Do's And Don'ts

Do:

- make current campaign, session, access, and material state obvious;
- make the product visibly DnD-native through parchment records, dice/status tokens, character-sheet grids, archive, field-note, map, seal, and ledger cues;
- use stronger parchment and paper-sheet material on campaign-log, official-record, session-ledger, and review surfaces;
- keep dice and seals functional: status, count, review, publication, failure, or identity;
- put the campaign log ahead of transcript and raw audio when it exists;
- keep empty, denied, failed, loading, unavailable, and stale states specific;
- support long reading and review;
- provide light and dark theme variants from shared semantic tokens;
- validate mobile and desktop surfaces.

Do not:

- create a landing page when an app workspace is needed;
- use decorative fantasy visuals that reduce clarity or privacy;
- copy official Dungeons & Dragons trade dress, logos, ampersands, artwork, names, monsters, or module references;
- copy Etsy sheets, Homebrewery templates, or sourcebook layouts;
- use chancery, blackletter, or novelty fantasy typography for dense body, transcript, controls, or small mobile labels;
- use repeated card grids where a document/list/table is clearer;
- hide access or privacy state;
- expose provider internals to regular table members;
- let generated image examples become accidental implementation scope.

## Relationship To Product Direction

`PRODUCT_DIRECTION.md` owns product strategy, actors, domain posture, UX principles, IA, state, responsive behavior, accessibility, and content tone.

This file owns concrete visual interpretation: mood, color roles, typography posture, density, elevation, texture, motion, and generated image examples.

## Readiness

This visual context is ready to guide story design and frontend implementation review. It should be revisited before major brand-facing surfaces, marketing pages, or visual-system implementation tasks.
