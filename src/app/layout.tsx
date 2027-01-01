import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist } from "next/font/google";
import { requestOrigin } from "@/lib/host-region";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const origin = requestOrigin(headerStore);
  return {
    metadataBase: new URL(origin),
    title: "Duurzaam Adviesplan",
    description: "Persoonlijk renovatieadvies op maat voor Vlaanderen, Nederland en Wallonië.",
    alternates: { canonical: "./" },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body className={`${geistSans.variable} antialiased`}>{children}</body>
    </html>
  );
}
