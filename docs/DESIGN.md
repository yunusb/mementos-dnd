# Design

## Purpose

This document is the concrete visual design context for Mementos DnD. It gives future product surfaces a stable visual reference without repeating product strategy, domain history, or technical implementation decisions.

Product and UX direction live in [Product Direction](PRODUCT_DIRECTION.md). Story-specific surfaces live in `docs/work/<milestone-story>/DESIGN.md`.

## Register

Mementos DnD uses a DnD-first product register. It should feel unmistakably like a campaign archive, field journal, and table record workspace, not a generic document SaaS with fantasy labels attached.

The authenticated app is a repeated-use workspace for private campaign material. Design should support reading, review, correction, publication, and state comprehension. It should not act like a marketing landing page, fantasy game UI, or decorative tabletop prop.

## Moodboard Direction

Use these cues as written references, not copied external images. The primary direction is `Campaign Archivist`: a DnD-native product workspace that feels like a trusted archive of the table's shared record.

- a quiet document workspace for long-form review;
- a campaign archive with durable state and version history;
- a collaborative editorial review surface with calm annotations;
- `Tabletop Operations` cues for state-heavy flows: compact timelines, session ledgers, status tokens, and clear next actions;
- `Arcane Field Notes` cues for review flows: subtle annotation marks, source/evidence references, map-line dividers, and field-note labels;
- clear tabletop materiality through archive panels, glyph-like icon tokens, field-note rails, ledger rows, map-grid traces, wax/seal-like status marks, and campaign/chapter/session language;
- private-team SaaS clarity for forms, actions, permissions, and state recovery.

Avoid novelty typefaces, dice hero art, dark blurred stock backgrounds, purple-blue gradients, glassmorphism, bokeh/orbs, and card grids that compete with reading. Parchment, medieval, or arcane cues are allowed only as restrained product-system material: texture, line work, tokens, rails, or section framing that improves hierarchy and never makes the UI feel like a theme park skin.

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
- Section headings inside work surfaces should be compact and scannable.
- Campaign-log body text should prioritize reading comfort.
- Transcript text should support dense scanning, timestamps, and speaker labels.
- Avoid novelty fantasy type and over-large hero typography inside authenticated workflow surfaces.

## Layout And Density

- Workspace-first layout with stable campaign/session context.
- The draft or published campaign log should have the clearest reading surface.
- Transcript, raw audio, vocabulary hints, processing details, and operational details are supporting surfaces.
- Avoid cards inside cards. Use panels, lists, document surfaces, tables, and inline states where they are clearer.
- Density should be useful for repeated review without becoming a spreadsheet.

## Elevation, Texture, And Motion

- Elevation should clarify layers, not decorate them.
- Texture should be subtle if used at all and must not reduce long-text readability.
- Motion should communicate async progress or state change, not atmosphere.

## Component Vocabulary

Use visual language such as:

- atomic product tokens for status, icons, section rhythm, and theme roles;
- stable app header;
- campaign/session context area;
- document-like campaign-log surface;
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

## M001 UI/UX Hardening Concept

Generated with `imagegen` on 2026-06-20 as a conversation preview. This prompt should guide `US-022` moodboard and wireframe work until a repo asset is intentionally added.

```text
Create one high-fidelity UI/UX moodboard image for a SaaS product called Mementos DnD. The moodboard should show a clean, mobile-adapted DnD campaign memory workspace, in between serious B2B SaaS and tabletop roleplaying atmosphere. Include four product UI frames in one image: campaign workspace, session upload/processing timeline, draft campaign-log review, and mobile session review. Visual direction: campaign archivist plus tabletop operations plus subtle arcane field notes. Use neutral document canvas, charcoal ink, muted brass/amber review accents, stable green published accents, restrained red failure accents, soft stone or map-line dividers, small token/map-pin/bookmark style cues, readable modern UI typography, dense but calm work surfaces, clear primary actions, and strong mobile readability. Keep the campaign log as the hero artifact, transcript as supporting evidence, and AI as draft assistance. Avoid parchment, medieval frames, dice hero art, novelty fantasy fonts, dark smoky backgrounds, purple AI gradients, glassmorphism, nested cards, marketing hero layout, and decorative fantasy ornament.
```

Interpretation:

- Make Mementos feel like a campaign archive and review desk, not a generic productivity app.
- Use DnD cues in structure, labels, and small visual motifs rather than large fantasy decoration.
- Let state-heavy flows borrow operational clarity from SaaS, especially upload, processing, retry, deletion, and access denial.
- Preserve mobile readability by making the session brief, material state, and primary action visible before secondary evidence.

## Do's And Don'ts

Do:

- make current campaign, session, access, and material state obvious;
- make the product visibly DnD-native through archive, field-note, map, seal, and ledger cues;
- put the campaign log ahead of transcript and raw audio when it exists;
- keep empty, denied, failed, loading, unavailable, and stale states specific;
- support long reading and review;
- provide light and dark theme variants from shared semantic tokens;
- validate mobile and desktop surfaces.

Do not:

- create a landing page when an app workspace is needed;
- use decorative fantasy visuals that reduce clarity or privacy;
- use repeated card grids where a document/list/table is clearer;
- hide access or privacy state;
- expose provider internals to regular table members;
- let generated image examples become accidental implementation scope.

## Relationship To Product Direction

`PRODUCT_DIRECTION.md` owns product strategy, actors, domain posture, UX principles, IA, state, responsive behavior, accessibility, and content tone.

This file owns concrete visual interpretation: mood, color roles, typography posture, density, elevation, texture, motion, and generated image examples.

## Readiness

This visual context is ready to guide story design and frontend implementation review. It should be revisited before major brand-facing surfaces, marketing pages, or visual-system implementation tasks.
