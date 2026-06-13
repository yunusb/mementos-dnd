# Visual Exploration And Imagegen

Use this when product direction needs concrete visual identity, moodboard, color, typography, or example product-surface exploration.

## Required Outputs

For new or materially changed visual identity, produce:

- Moodboard direction: 3-5 concrete references in words, not copied images.
- Color direction: foundation colors, accent roles, status roles, and contrast notes.
- Typography direction: personality, hierarchy, reading needs, and fallback constraints.
- Material/texture direction: what is allowed, restrained, or forbidden.
- Example image: at least one generated raster image using `imagegen`, unless the user explicitly declines.
- Interpretation notes: what the image demonstrates and what it does not decide.

For story-level design, generate an image only when layout, hierarchy, tone, or state presentation would otherwise remain ambiguous.

## Imagegen Use

Use the `imagegen` skill for concrete visual examples such as:

- moodboard-style product atmosphere;
- high-fidelity app-surface concept;
- visual identity exploration;
- responsive surface example;
- state-focused UI concept.

Generated examples must avoid implying production implementation details:

- no component library names;
- no framework-specific UI;
- no route/file structure;
- no fake technical architecture;
- no exact product text unless intentionally specified.

Save project-bound images in `docs/design/assets/` and record the final prompt in `docs/DESIGN.md`.

## Register Rule

Choose the visual register before generating:

- **Brand:** design is the deliverable, usually marketing, campaign, portfolio, editorial, or landing surfaces.
- **Product:** design serves the task, usually app UI, dashboards, tools, authenticated surfaces, and repeated workflows.

For Mementos DnD authenticated workspaces, default to product register unless a marketing surface is explicitly in scope.
