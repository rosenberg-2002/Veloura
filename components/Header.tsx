import Link from "next/link";
import { MobileTabBar } from "@/components/MobileTabBar";
import { MoviesSubNav, PrimaryNav } from "@/components/SectionNav";
import { SearchAutocomplete } from "@/components/SearchAutocomplete";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getI18n, LOCALE_NAMES, LOCALES } from "@/lib/i18n";
import styles from "./Header.module.css";

/** Plain links to /api/locale so switching language works without JavaScript. */
async function LanguageSwitcher() {
  const { locale, m } = await getI18n();
  return (
    <div className="language-switcher" role="group" aria-label={m.site.language}>
      {LOCALES.map((code) => (
        <a
          aria-current={code === locale ? "true" : undefined}
          href={`/api/locale?l=${code}`}
          hrefLang={code}
          key={code}
          lang={code}
          rel="nofollow"
          title={LOCALE_NAMES[code]}
        >
          {code.toUpperCase()}
        </a>
      ))}
    </div>
  );
}

export async function Header() {
  const { m } = await getI18n();
  const navigation = [
    { href: "/", label: m.site.nav.movies, section: "movies" as const },
    { href: "/tv", label: m.site.nav.tv, section: "tv" as const },
    { href: "/people", label: m.site.nav.people, section: "people" as const },
    { href: "/awards", label: m.site.nav.awards, section: "awards" as const },
  ];
  const moviePages = [
    { href: "/", label: m.site.sectionNav.overview },
    { href: "/discover", label: m.site.sectionNav.discover },
    { href: "/genres", label: m.site.sectionNav.genres },
    { href: "/productions", label: m.site.sectionNav.productions },
  ];
  const searchLabels = {
    placeholder: m.search.placeholder,
    label: m.search.label,
    searching: m.search.searching,
    unavailable: m.search.unavailable,
    noQuickMatch: m.search.noQuickMatch,
    allResults: m.search.allResults,
  };
  const themeLabels = { toDark: m.site.toDark, toLight: m.site.toLight };

  return (
    <header className="site-header">
      <div className={`header-inner ${styles.headerInner}`}>
        <Link className="brand" href="/" aria-label={m.site.homeLabel}>Veloura</Link>

        <PrimaryNav className={`desktop-nav ${styles.desktopNav}`} label={m.site.primaryNav} items={navigation} />

        <div className={`header-tools ${styles.tools}`}>
          <div className={`${styles.desktopSearch} header-autocomplete`}>
            <SearchAutocomplete labels={searchLabels} />
          </div>
          <span className="header-language"><LanguageSwitcher /></span>
          <span className="header-theme-toggle"><ThemeToggle labels={themeLabels} /></span>
        </div>

        {/* On phones the sections live in the bottom tab bar; this menu only holds settings. */}
        <details className={`mobile-menu ${styles.mobileMenu}`}>
          <summary aria-label={m.site.settings}>
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" height="22">
              <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
            </svg>
          </summary>
          <nav aria-label={m.site.settings}>
            <div className={styles.mobileNavTheme}>
              <span>{m.site.language}</span>
              <LanguageSwitcher />
            </div>
            <div className={styles.mobileNavTheme}>
              <span>{m.site.theme}</span>
              <ThemeToggle labels={themeLabels} />
            </div>
          </nav>
        </details>
      </div>
      <MoviesSubNav label={m.site.sectionNav.label} items={moviePages} />
      <MobileTabBar
        label={m.site.tabsLabel}
        tabs={[
          { href: "/", label: m.site.tabs.movies, section: "movies" },
          { href: "/tv", label: m.site.tabs.tv, section: "tv" },
          { href: "/people", label: m.site.tabs.people, section: "people" },
          { href: "/awards", label: m.site.tabs.awards, section: "awards" },
          { href: "/search", label: m.site.tabs.search, section: "search" },
        ]}
      />
    </header>
  );
}
