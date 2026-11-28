import Link from "next/link";
import type { ReactNode } from "react";
import { imageUrl } from "@/lib/tmdb";

type AwardsHeroProps = {
  running: string;
  meta?: string;
  title: string;
  intro?: string;
  /** TMDB backdrop of the film the caption names. */
  backdrop?: string | null;
  caption?: { label: string; film: string; href: string };
  children?: ReactNode;
};

/** The awards pages' head: the home hero's wash over the latest winner's still, at listing-page height. */
export function AwardsHero({ running, meta, title, intro, backdrop, caption, children }: AwardsHeroProps) {
  return (
    <header className="hero-feature awards-hero">
      {backdrop && (
        <img
          className="hero-feature-image"
          src={imageUrl(backdrop, "w1280") ?? undefined}
          srcSet={`${imageUrl(backdrop, "w780")} 780w, ${imageUrl(backdrop, "w1280")} 1280w, ${imageUrl(backdrop, "original")} 2560w`}
          sizes="100vw"
          alt=""
          fetchPriority="high"
        />
      )}
      <div className="content-shell awards-hero-inner">
        <div className="entry-running">
          <span>{running}</span>
          {meta && <span>{meta}</span>}
        </div>
        <h1 className="page-title">{title}</h1>
        {intro && <p className="page-intro">{intro}</p>}
        {caption && (
          <p className="awards-hero-caption">
            <span>{caption.label}</span>
            <Link href={caption.href}>{caption.film}</Link>
          </p>
        )}
        {children}
      </div>
    </header>
  );
}
