import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Duurzaam Adviesplan",
  description: "Persoonlijk renovatieadvies op maat voor Vlaanderen, Nederland en Wallonië.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body className={`${geistSans.variable} antialiased`}>{children}</body>
    </html>
  );
}
