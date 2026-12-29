# src/lib

- Only `dimac.be` hosts send to the backend (`src/lib/environment.ts`, called before the Supabase client is loaded) because staging and previews share the live database and mail; the Quickscan question/report version is switched only through `src/lib/quickscanActivation.ts`, after the compatible server is deployed (`docs/v14-activering.md`).
