import Link from "next/link";
import { getI18n } from "@/lib/i18n";

export async function Footer() {
  const { m } = await getI18n();
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div>
          <Link className="brand footer-brand" href="/">Veloura</Link>
        </div>
        <div className="footer-links">
          <Link href="/">{m.footer.links.movies}</Link>
          <Link href="/tv">{m.footer.links.tv}</Link>
          <Link href="/people">{m.footer.links.people}</Link>
          <Link href="/awards">{m.footer.links.awards}</Link>
          <Link href="/search">{m.footer.links.search}</Link>
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>
        </div>
      </div>
      <div className="footer-legal">
        <p>{m.footer.legal}</p>
        <p>{m.footer.rights}</p>
      </div>
    </footer>
  );
}
