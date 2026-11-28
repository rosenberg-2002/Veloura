import Link from "next/link";
import { getI18n } from "@/lib/i18n";
import { pageItems } from "@/lib/search-params";

type PagerProps = {
  page: number;
  total: number;
  href: (page: number) => string;
  label: string;
};

export async function Pager({ page, total, href, label }: PagerProps) {
  if (total <= 1) return null;
  const { m } = await getI18n();

  return (
    <nav className="pager" aria-label={label}>
      {page > 1 ? <Link className="button button-ghost" href={href(page - 1)} rel="prev">{m.common.previous}</Link> : <span />}
      <ol className="pager-pages">
        {pageItems(page, total).map((item, index) => (
          <li key={item === "gap" ? `gap-${index}` : item}>
            {item === "gap"
              ? <span aria-hidden="true">…</span>
              : <Link aria-current={item === page ? "page" : undefined} href={href(item)}>{item}</Link>}
          </li>
        ))}
      </ol>
      {page < total ? <Link className="button button-ghost" href={href(page + 1)} rel="next">{m.common.next}</Link> : <span />}
      <p className="pager-status">{m.common.pageOf(page, total)}</p>
    </nav>
  );
}
