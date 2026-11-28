import type { ReactNode } from "react";

type PageHeadProps = {
  /** Left side of the running head: which section of the programme this is. */
  running: string;
  /** Right side of the running head, usually a count. */
  meta?: ReactNode;
  title: ReactNode;
  intro?: string;
  children?: ReactNode;
};

/** The listing pages' version of the film entry block: running head, condensed title, serif intro. */
export function PageHead({ running, meta, title, intro, children }: PageHeadProps) {
  return (
    <header className="page-head content-shell">
      <div className="entry-running">
        <span>{running}</span>
        {meta && <span>{meta}</span>}
      </div>
      <h1 className="page-title">{title}</h1>
      {intro && <p className="page-intro">{intro}</p>}
      {children}
    </header>
  );
}
