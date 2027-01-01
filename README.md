# Duurzaamadviesplan

Persoonlijk renovatieadvies voor drie regio's:

- `/vlaanderen` — Duurzaam Adviesplan
- `/nederland` — Duurzaam Adviesplan
- `/wallonie` — Plan Rénovation Durable

De rekenkern is deterministisch. AI schrijft alleen de toelichting. Zonder `XAI_API_KEY` of `OPENAI_API_KEY` gebruikt de app een lokale synthese.

Na de vragenlijst ziet de klant een gratis samenvatting. Het volledige 9-delige rapport komt vrij na betaling. Verkoper en facturerende partij is **Shlutu BV**.

Elke regio heeft een keuzepagina, vergelijkingstabel, FAQ en korte checks:

- `/vlaanderen/batterij`, `/zonnepanelen`, `/warmtepomp`, `/renovatie`, `/plan`
- `/nederland/` dezelfde Nederlandse paden
- `/wallonie/batterie`, `/panneaux`, `/pompe-a-chaleur`, `/renovation`, `/plan`

Prijzen incl. btw: batterij/zon/warmtepomp € 49 (batterij gratis met ledencode), renovatiecheck € 79, volledig plan € 129 (€ 79 leden), + gesprek € 249, + huisbezoek € 349.

## Lokaal

```bash
npm install
npm run dev
npm test
```

Rapporten en betaalstatus worden bewaard in PGlite (`.pglite/`) of in Postgres wanneer `DATABASE_URL` gezet is.

Op `localhost`, `127.0.0.1` en `*.vercel.app` blijft `/` de regiokeuze tonen.

Zonder `STRIPE_SECRET_KEY` draait de betaalstap in **demomodus**: de knop simuleert een betaling, er wordt niets afgeschreven, en de pagina markeert dit duidelijk als demo.

## Betaling (Stripe Checkout)

Hosted Checkout, verkoper Shlutu BV. Locale `nl` voor `/vlaanderen` en `/nederland`, `fr` voor `/wallonie`. Betaalmethoden: Bancontact, iDEAL en kaart. Checkout vraagt e-mail, factuuradres, optionele bedrijfsnaam en btw-nummer, en maakt een Stripe-factuur/ontvangstbewijs.

Het rapport wordt pas ontgrendeld na webhook `checkout.session.completed` (of `checkout.session.async_payment_succeeded` bij Bancontact/iDEAL). De success-redirect alleen is niet genoeg.

### Pakketten en prijzen

Prijzen staan op één plek: `src/lib/payments/config.ts`. Standaard, inclusief btw, EUR:

- Digitaal AI-rapport: 129
- Digitaal AI-rapport voor leden: 79 (via ledencode, standaard `LEDEN`; geen ledenlogin)
- Rapport + telefonisch adviesgesprek: 249
- Rapport + adviesgesprek aan huis: 349

Overschrijven kan met `PRICE_DIGITAL_EUR`, `PRICE_DIGITAL_MEMBER_EUR`, `PRICE_PHONE_EUR`, `PRICE_HOME_EUR` en `MEMBER_DISCOUNT_CODE`.

Maak in Stripe een promotion code `LEDEN` (of de geconfigureerde code) die het digitale rapport naar de ledenprijs brengt. Zolang die code in Stripe nog niet bestaat, rekent Checkout bij een geldige lokale ledencode de ledenprijs via `price_data`.

Optioneel: `STRIPE_PRICE_DIGITAL`, `STRIPE_PRICE_PHONE`, `STRIPE_PRICE_HOME` als catalogusprijzen in Stripe.

### Environment variables op Vercel

Verplicht voor echte betalingen:

- `STRIPE_SECRET_KEY` — geheime Stripe-sleutel (`sk_test_…` of `sk_live_…`)
- `STRIPE_WEBHOOK_SECRET` — signing secret van het webhook-endpoint (`whsec_…`)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — publieke sleutel (`pk_test_…` of `pk_live_…`); hosted Checkout heeft die niet nodig om te redirecten, maar houd hem gelijk met de geheime sleutel
- `DATABASE_URL` — Postgres, nodig om rapporten én betaalstatus op Vercel te bewaren

Webhook-URL:

- Productie: `https://<uw-domein>/api/stripe/webhook`
- Per productiedomein hetzelfde pad, op de actuele host, bijvoorbeeld `https://duurzaamadviesplan.be/api/stripe/webhook` of een subdomein daarvan

Stuur minstens deze events: `checkout.session.completed` en `checkout.session.async_payment_succeeded`.

Zet in het Stripe-dashboard Bancontact, iDEAL en kaarten aan. Gebruik eerst testsleutels; dezelfde code werkt met live sleutels.

KVK, adres en btw-nummer van Shlutu BV zijn nog niet ingevuld. Placeholders: `SELLER_KVK`, `SELLER_ADDRESS`, `SELLER_VAT`. Vul die niet met verzonnen gegevens.

### Juridische teksten

De checkboxen vóór betaling (afstand van het herroepingsrecht voor het digitale rapport; 14 dagen herroepingsrecht en eerder starten bij gesprekspakketten) staan in `src/lib/payments/legal.ts`. **Deze teksten moeten door een jurist worden nagekeken vóór livegang.**

## Overige Vercel-instellingen

Koppel de drie productiedomeinen aan hetzelfde project:

De host-naar-regio mapping staat op één plek: `src/lib/host-region.ts` (`HOST_REGION_MAP`). Elk apex-domein, `www.` en elk subdomein (`app.`, `portal.`, `mijn.`, `mon.`, …) van:

- `duurzaamadviesplan.nl` opent `/nederland`
- `duurzaamadviesplan.be` opent `/vlaanderen`
- `planrenovationdurable.be` opent `/wallonie`

Directe links naar `/vlaanderen`, `/nederland`, `/wallonie` en `/rapport/...` blijven op elk domein werken. Canonical URLs, rapportlinks en Stripe success/cancel-URL's gebruiken altijd de actuele host van het verzoek.

Optionele environment variables:

- `XAI_API_KEY` of `OPENAI_API_KEY`: nodig alleen voor live AI-tekst. Zonder sleutel blijft de lokale synthese werken.
- `DATABASE_URL`: nodig op Vercel om rapporten en betaalstatus te bewaren. Zonder deze variabele kan een serverless deployment rapporten niet betrouwbaar teruglezen.

Geen van de AI-sleutels is verplicht om de vragenlijst en de rekenkern te openen. Stripe-sleutels zijn niet verplicht: zonder sleutels blijft de demomodus werken.
