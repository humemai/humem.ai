import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "./brand-logo";
import styles from "./page-hero.module.css";

type HeroAction = {
  href: string;
  label: string;
  variant?: "primary" | "secondary";
};

type PageHeroProps = {
  layout?: "home" | "section" | "editorial";
  context?: ReactNode;
  meta?: ReactNode;
  eyebrow: string;
  title: string;
  intro: string;
  actions?: HeroAction[];
  titleVariant?: "default" | "feature";
};

function ActionLink({ href, label, variant }: HeroAction) {
  const className = variant === "secondary" ? styles.secondaryAction : styles.primaryAction;

  if (href.startsWith("/")) {
    return (
      <Link className={className} href={href}>
        {label}
      </Link>
    );
  }

  return (
    <a
      className={className}
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
    >
      {label}
    </a>
  );
}

export function PageHero({
  layout = "section",
  context,
  eyebrow,
  title,
  intro,
  meta,
  actions,
  titleVariant = "default",
}: PageHeroProps) {
  return (
    <section className={styles.root} data-page-hero={layout}>
      {context ? <div className={styles.context}>{context}</div> : null}
      <p className={styles.eyebrow}>
        {layout === "home" ? <BrandMark /> : null}
        {eyebrow}
      </p>
      <h1 className={titleVariant === "feature" ? styles.titleFeature : styles.title}>{title}</h1>
      <p className={styles.intro}>{intro}</p>
      {meta ? <div className={styles.meta}>{meta}</div> : null}
      {actions?.length ? (
        <div className={styles.actions}>
          {actions.map((action) => (
            <ActionLink key={`${action.href}-${action.label}`} {...action} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
