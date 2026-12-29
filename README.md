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

Op `localhost`, `127.0.0.1` en `*.vercel.app` blijft `/` de regiokeuze tonen.

## Vercel

Koppel de drie productiedomeinen aan hetzelfde project:

- `app.duurzaamadviesplan.nl` en andere subdomeinen van `duurzaamadviesplan.nl` openen `/nederland`
- `app.duurzaamadviesplan.be` en andere subdomeinen van `duurzaamadviesplan.be` openen `/vlaanderen`
- `app.planrenovationdurable.be` en andere subdomeinen van `planrenovationdurable.be` openen `/wallonie`

Directe links naar `/vlaanderen`, `/nederland`, `/wallonie` en `/rapport/...` blijven op elk domein werken. De rapportlink gebruikt de actuele origin van het domein waarop het rapport is gemaakt.

Optionele environment variables:

- `XAI_API_KEY` of `OPENAI_API_KEY`: nodig alleen voor live AI-tekst. Zonder sleutel blijft de lokale synthese werken.
- `DATABASE_URL`: nodig op Vercel om rapporten te bewaren. Zonder deze variabele kan een serverless deployment rapporten niet betrouwbaar teruglezen.

Geen van deze sleutels is verplicht om de vragenlijst en de rekenkern te openen.
