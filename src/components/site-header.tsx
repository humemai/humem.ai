"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLockup } from "@/components/brand-logo";
import { githubOrgUrl, navigationItems } from "@/lib/site-data";
import styles from "./site-header.module.css";

export function SiteHeader() {
  const pathname = usePathname();
  // The menu is open for the page it was opened on, so a route change closes it without an effect.
  const [menuOpenedOn, setMenuOpenedOn] = useState<string | null>(null);
  const isMobileMenuOpen = menuOpenedOn === pathname;

  const closeMobileMenu = () => {
    setMenuOpenedOn(null);
  };

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link aria-label="HumemAI home" className={styles.logo} href="/">
          <BrandLockup />
        </Link>

        <nav className={styles.desktopNav} aria-label="Primary navigation">
          <ul className={styles.desktopList}>
            {navigationItems.map((item) => (
              <li className={styles.desktopItem} key={item.label}>
                <Link className={isActive(item.href) ? styles.activeNavLink : undefined} href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.ctaRow}>
          <a className={styles.primaryCta} href={githubOrgUrl} target="_blank" rel="noopener noreferrer">
            View GitHub
          </a>
        </div>

        <button
          aria-controls="mobile-navigation"
          aria-expanded={isMobileMenuOpen}
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          className={styles.mobileToggle}
          onClick={() => setMenuOpenedOn(isMobileMenuOpen ? null : pathname)}
          type="button"
        >
          <span className={styles.hamburgerLines} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>
      </div>

      {isMobileMenuOpen ? (
        <div className={styles.mobilePanelWrap}>
          <div className={styles.mobilePanel} id="mobile-navigation">
            {navigationItems.map((item) => (
              <div className={styles.mobileGroup} key={item.label}>
                <Link
                  className={isActive(item.href) ? styles.activeMobileLink : undefined}
                  href={item.href}
                  onClick={closeMobileMenu}
                >
                  {item.label}
                </Link>
              </div>
            ))}
            <div className={styles.mobileActions}>
              <a
                className={styles.mobilePrimaryCta}
                href={githubOrgUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
              >
                View GitHub
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
