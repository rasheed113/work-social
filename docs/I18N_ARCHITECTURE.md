# Work Social localization architecture

## Current supported languages

English is the default. Urdu is the only additional language currently enabled. Pashto is intentionally not enabled until Urdu localization is complete and verified.

Locale metadata lives in `src/i18n/types.ts`:

- language code and native display name
- writing direction (`ltr` or `rtl`)
- Intl locale used for dates and number formatting

The document direction is derived from this registry in `LanguageProvider`. Components must not hard-code language checks such as `language === 'ur' ? 'rtl' : 'ltr'`.

## Translation catalogs

- `src/i18n/messages.ts` contains the shared typed UI message catalog. Every enabled language must provide the same keys; the `Record<Language, ...>` contract makes missing catalogs a TypeScript error.
- `src/i18n/contractorMessages.ts` contains locale-keyed Contractor Overview copy catalogs and dynamic phrase translators. It currently retains a source-text adapter for the existing Contractor Overview implementation while that screen is migrated to stable keys.
- Language selectors render from `SUPPORTED_LANGUAGES` and `LOCALES`; adding a locale does not require adding another hard-coded button to Settings or the workspace menu.
- Locale-aware date/time and relative-presence labels read the locale registry or per-language label catalog.
- New UI should use typed message keys through `useLanguage().t(key, params)`, not language-specific conditionals or concatenated translated fragments.
- Use named parameters (for example `{ current }` and `{ total }`) for values embedded in sentences. Keep user-entered names, identifiers, money values, and counts as data; never translate them.

## Adding Pashto after Urdu is complete

1. Add `ps` to `SUPPORTED_LANGUAGES` and add its locale metadata to `LOCALES` (native name `پښتو`, direction `rtl`, and the selected Pashto Intl locale).
2. Add a complete `ps` catalog to `messages`. TypeScript will identify every missing language catalog/key.
3. Prepare an explicitly reviewed Supabase migration to extend the `preferred_language` allowed-value constraint from `en|ur` to include `ps`. Do not change the database constraint before Pashto is approved for release.
4. Add the Pashto Contractor catalog and its dynamic phrase translator to `contractorMessages.ts`.
5. Add parity tests for all shared message keys and Contractor UI strings, plus interpolation tests.
6. Verify persisted preference load/save, RTL layout, dates/numbers, accessibility labels, dialogs, empty/error/success states, and refresh/login persistence.
7. Only then expose Pashto in the language selector.

Do not add a partially translated language to the selector. A missing translation must be caught by tests before release; English fallback is only a runtime safety net, not evidence that localization is complete.

## Rules for feature authors

- Prefer stable, descriptive keys (use feature prefixes when adding feature-specific messages, e.g. `contractor.team.create.title`).
- Keep each language's catalog together; do not scatter translated literals through components.
- Do not build sentences by concatenating translated fragments. Translate a complete sentence with named parameters.
- Keep product data and user-generated content unchanged unless the feature explicitly supports content translation.
- Treat direction, date locale, number locale, and font selection as locale metadata, not feature-specific behavior.
- Add tests that fail when a rendered UI key has no translation.
