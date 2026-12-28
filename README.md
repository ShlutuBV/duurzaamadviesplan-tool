# Duurzaamadviesplan

Persoonlijk renovatieadvies voor drie regio's:

- `/vlaanderen` — Duurzaam Adviesplan
- `/nederland` — Duurzaam Adviesplan
- `/wallonie` — Plan Rénovation Durable

De rekenkern is deterministisch. AI schrijft alleen de toelichting. Zonder `XAI_API_KEY` of `OPENAI_API_KEY` gebruikt de app een lokale synthese.

## Lokaal

```bash
npm install
npm run dev
npm test
```

Rapporten worden bewaard in PGlite (`.pglite/`) of in Postgres wanneer `DATABASE_URL` gezet is.
