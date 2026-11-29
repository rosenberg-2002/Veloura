import type { Metadata } from "next";
import { Archivo, Source_Serif_4 } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getI18n } from "@/lib/i18n";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";
import "./theme.css";
import "./programme.css";
import "./programme-pages.css";

// Self-hosted at build time: no render-blocking Google Fonts request, and size-matched fallbacks limit layout shift.
// Only latin is preloaded; Vietnamese glyphs load on demand through unicode-range.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const sourceSerif = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], variable: "--font-source-serif", display: "swap" });

const themeScript = `
  (() => {
    try {
      const stored = localStorage.getItem("veloura-theme");
      const theme = stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    } catch {
      document.documentElement.dataset.theme = "dark";
      document.documentElement.style.colorScheme = "dark";
    }
  })();
`;

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: "Veloura", template: "%s · Veloura" },
    description: m.site.description,
    icons: {
      // ?v=2: browsers keep favicons in their own cache; a new URL makes them fetch the redesign.
      icon: [{ url: "/favicon.svg?v=2", type: "image/svg+xml" }],
      shortcut: "/favicon.svg?v=2",
      apple: [{ url: "/favicon.svg?v=2", type: "image/svg+xml" }],
    },
    openGraph: { title: "Veloura", description: m.site.description, type: "website" },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getI18n();
  return (
    <html lang={locale} className={`${archivo.variable} ${sourceSerif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Every poster, still and backdrop comes from TMDB: open the connection while the server renders. */}
        <link rel="preconnect" href="https://image.tmdb.org" />
      </head>
      <body>
        <Header />
        {children}
        <Footer />
        {/* Cookieless page views and real-user Core Web Vitals, shown in the Vercel dashboard. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
