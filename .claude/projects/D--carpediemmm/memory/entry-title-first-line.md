---
name: entry-title-first-line
description: Untitled entries display their first non-empty line as the title, without persisting to the database
metadata:
  type: project
---

Added a display-only `entryTitle(entry)` helper in `src/lib/entries.ts`. When `entry.title` is empty it returns the first non-empty line of `entry.body`, trimmed to ~40 characters with an ellipsis (U+2026); otherwise it returns the title unchanged. Nothing is written to the `title` column — the database keeps an empty title.

Wired into:

- `src/components/EntryCard.tsx` — library card title (replaces `t("Untitled poem")`/`t("Untitled entry")` list fallbacks); preview now skips the first body line when there's no title so it isn't shown twice.
- `src/routes/_authenticated/entry.$id.tsx` — page `<h1>` (keeps `t("Untitled poem")`/`t("Untitled reading")`/`t("Untitled entry")` only as a last resort when there's no title and no body text) and browser-tab `head` (replaces `t("Notebook page")` fallback).

`t("Untitled poem...")`/`t("Untitled poem")` etc. remain only as title-field placeholders in `EntryEditor.tsx` and `read_.new.tsx`; they are no longer used as list labels.

Related: `[[home-tile-copy]]` — home tiles now show "N poems"/"N journal entries" via `t("poems")`/`t("journal entries")`; `[[mood-in-editor]]` — mood chips moved out of `<details>` into the editor body above the textarea.
