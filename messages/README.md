# Interface Message Contract

`fr.json` is the French base/fallback catalog. `en.json` contains the complete English equivalent. Both files must expose the same keys and compatible parameters.

- Use `snake_case` keys grouped by product meaning, not component path.
- Keep app-owned navigation, actions, form guidance, validation, state copy, accessible names, and document metadata in these catalogs.
- Pass campaign/session names, vocabulary hints, filenames, transcript text, campaign-log content, provider facts, and audit identifiers as unchanged parameters. Never copy private values into a catalog.
- Keep core/application errors language-neutral. Map typed result/error codes to messages in the presentation boundary.
- Pass raw numbers/dates/durations to locale formatters. Do not persist formatted values.
- Generated files under `src/lib/paraglide/` are build output and must not be edited.
- `npm run check:ui-copy` blocks new hardcoded app-owned copy above the checked-in migration baseline. `npm run check:ui-copy:zero` is the US-028 completion gate.
