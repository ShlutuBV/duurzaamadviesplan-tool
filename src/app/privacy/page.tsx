export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const fr = lang === "fr";
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-3xl font-semibold text-[var(--navy)]">{fr ? "Déclaration de confidentialité" : "Privacyverklaring"}</h1>
      <p className="mt-4 leading-7">
        {fr
          ? "Shlutu BV utilise vos réponses et données de compteur pour produire le rapport. Les données de paiement sont traitées par Stripe. Un contact par un partenaire d'installation n'a lieu que si vous donnez un consentement séparé, non précoché. Vous pouvez retirer ce consentement. Cette page est un texte de travail et doit être relue par un juriste."
          : "Shlutu BV gebruikt uw antwoorden en meterdata om het rapport te maken. Betaalgegevens worden verwerkt door Stripe. Contact door een installatiepartner gebeurt alleen als u daar apart, niet vooraf aangevinkt, toestemming voor geeft. U kunt die toestemming intrekken. Deze pagina is een werktekst en moet door een jurist worden nagekeken."}
      </p>
      <p className="mt-4 text-sm text-[var(--muted)]">TODO: vul KVK, adres en contactgegevens van Shlutu BV in wanneer bekend.</p>
    </main>
  );
}
