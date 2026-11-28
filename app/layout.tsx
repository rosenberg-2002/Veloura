import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getI18n } from "@/lib/i18n";
import "./globals.css";
import "./theme.css";
import "./programme.css";
import "./programme-pages.css";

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
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..100,400..900&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..600;1,8..60,400&display=swap" />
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
