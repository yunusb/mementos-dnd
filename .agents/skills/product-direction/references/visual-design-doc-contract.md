# Visual Design Doc Contract

Use this when creating or updating `docs/DESIGN.md`.

## Purpose

`docs/DESIGN.md` is the concrete visual design context for the product. It gives future frontend work a stable visual reference without turning story docs into repeated brand explanations.

It answers:

- what visual register the product uses;
- how mood, color, typography, elevation, texture, and motion should work;
- what the design should avoid;
- what generated image examples demonstrate;
- how story-level surfaces should stay visually coherent.

## Boundary

Allowed:

- brand/product register;
- moodboard direction;
- color strategy and role names;
- typography direction;
- elevation, texture, motion, spacing, and visual rhythm;
- component vocabulary at the visual-system level;
- do/don't rules;
- generated image examples and prompts.

Forbidden:

- product scope decisions;
- architecture decisions;
- implementation tasks;
- component import paths;
- route or file structure;
- provider, storage, auth, or persistence choices.

## Suggested Structure

```markdown
# Design

## Purpose
## Register
## Moodboard Direction
## Color Direction
## Typography Direction
## Layout And Density
## Elevation, Texture, And Motion
## Component Vocabulary
## Generated Examples
## Do's And Don'ts
## Relationship To Product Direction
## Readiness
```

## Quality Bar

- Concrete enough to prevent generic UI output.
- Restrained enough that visual examples do not become accidental product scope.
- Accessible: contrast, text scale, and mobile readability are considered.
- Linked from `docs/PRODUCT_DIRECTION.md`.
