## Project rules

- Do not rewrite published git history: no force pushing, and no rebasing, amending or squashing commits that are already pushed.
- Do not edit a file whose header says it is automatically generated, including src/routeTree.gen.ts.
- Never write to the Supabase database. No inserts, updates, deletes, and no test rows against the real project. If you need to know how a permission behaves, read the code or the migrations, or ask me.
- Frontend code only unless I say otherwise.
