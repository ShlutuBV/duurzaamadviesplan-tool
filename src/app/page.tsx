import Link from "next/link";
import { REGIONS } from "@/lib/regions";

const cards = [
  {
    region: REGIONS.vlaanderen,
    text: "EPC-schatting, capaciteitstarief, Mijn VerbouwPremie 2026 en de renovatieplicht naar label D binnen 6 jaar.",
  },
  {
    region: REGIONS.nederland,
    text: "Energielabel-schatting, einde salderen op 1 januari 2027, ISDE en Nationaal Warmtefonds.",
  },
  {
    region: { ...REGIONS.wallonie, country: "Wallonië" },
    text: "Estimation PEB, Rénopack et Rénoprêt, compteur communicant et tarif prosumer.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="bg-[var(--navy)] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <div>
            <p className="text-sm tracking-[0.18em] text-emerald-200">DUURZAAMADVIESPLAN</p>
            <h1 className="text-2xl font-semibold">Stefan Schoemaker</h1>
          </div>
          <p className="hidden text-sm text-slate-200 sm:block">Persoonlijk · op maat · transparant</p>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--green)]">Drie regionale edities</p>
        <h2 className="mt-3 max-w-3xl text-4xl font-semibold leading-tight text-[var(--navy)]">
          Kies de regio. De vragenlijst, premies en het rapport volgen daarna de lokale regels.
        </h2>
        <p className="mt-4 max-w-2xl text-lg text-[var(--muted)]">
          Elke editie werkt zelfstandig. U beoordeelt woning, comfort, installaties, verbruik en plannen. Daarna volgt een verdieping en een adviesrapport dat u op het scherm kunt lezen of als PDF kunt bewaren.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.region.id}
              href={card.region.path}
              className="rounded-3xl border border-[var(--line)] bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-sm font-semibold text-[var(--green)]">{card.region.country}</p>
              <h3 className="mt-2 text-2xl font-semibold text-[var(--navy)]">{card.region.brand}</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">{card.region.domain}</p>
              <p className="mt-4 text-[15px] leading-6 text-[var(--ink)]">{card.text}</p>
              <span className="mt-6 inline-flex rounded-full bg-[var(--navy)] px-4 py-2 text-sm font-medium text-white">
                {card.region.locale === "fr" ? "Choisir un rapport" : "Kies een rapport"}
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-10 max-w-3xl text-sm leading-6 text-[var(--muted)]">
          De cijfers zijn indicatief op basis van de ingevoerde gegevens. Dit is geen offerte en geen officieel EPC, energielabel of certificat PEB. Er worden geen klantreviews getoond.
        </p>
      </section>
    </main>
  );
}
