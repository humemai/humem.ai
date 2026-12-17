"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./cookie-consent.module.css";

export const COOKIE_CONSENT_KEY = "humem-cookie-consent";
export const COOKIE_CONSENT_EVENT = "humem-cookie-consent-change";
export const OPEN_COOKIE_SETTINGS_EVENT = "humem-open-cookie-settings";
const COOKIE_CONSENT_OFFSET_VAR = "--cookie-consent-offset";

type ConsentValue = "accepted" | "declined" | null;

// The choice made in this page session, set only when it could not be written to localStorage (blocked, or a failed write).
let sessionConsent: ConsentValue = null;

export function readConsent(): ConsentValue {
  if (typeof window === "undefined") {
    return null;
  }

  // The choice made in this session wins over storage. If a write of "declined" failed while storage still holds an older "accepted",
  // storage is stale: honoring it would turn analytics on against the visitor's latest choice.
  if (sessionConsent !== null) {
    return sessionConsent;
  }

  try {
    const value = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (value === "accepted" || value === "declined") {
      return value;
    }
  } catch {
    // Storage is blocked (site data blocked, some private modes): there is no stored choice to read.
  }
  return null;
}

function writeConsent(value: Exclude<ConsentValue, null>) {
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, value);
    // Storage took the choice and is authoritative again (another tab's change reaches this tab through it).
    sessionConsent = null;
  } catch {
    // The choice could not be stored: it applies for this session through sessionConsent, and the event below still fires.
    sessionConsent = value;
  }
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: value }));
}

export function CookieConsentBanner() {
  const [isOpen, setIsOpen] = useState(false);
  const bannerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const syncConsent = () => {
      const nextConsent = readConsent();
      setIsOpen(nextConsent === null);
    };

    const handleOpen = () => {
      setIsOpen(true);
    };

    syncConsent();
    window.addEventListener("storage", syncConsent);
    window.addEventListener(COOKIE_CONSENT_EVENT, syncConsent as EventListener);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);

    return () => {
      window.removeEventListener("storage", syncConsent);
      window.removeEventListener(COOKIE_CONSENT_EVENT, syncConsent as EventListener);
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    if (!isOpen) {
      root.style.removeProperty(COOKIE_CONSENT_OFFSET_VAR);
      return;
    }

    const element = bannerRef.current;
    if (!element) {
      return;
    }

    const updateOffset = () => {
      const { height } = element.getBoundingClientRect();
      root.style.setProperty(COOKIE_CONSENT_OFFSET_VAR, `${Math.ceil(height) + 32}px`);
    };

    updateOffset();

    const resizeObserver = new ResizeObserver(() => {
      updateOffset();
    });

    resizeObserver.observe(element);
    window.addEventListener("resize", updateOffset);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateOffset);
      root.style.removeProperty(COOKIE_CONSENT_OFFSET_VAR);
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <aside className={styles.banner} aria-live="polite" ref={bannerRef}>
      <p className={styles.copy}>
        This site uses analytics only if you say yes. See the <Link href="/privacy-policy">privacy policy</Link> for
        details.
      </p>
      <div className={styles.actions}>
        <button
          className={styles.choice}
          onClick={() => {
            writeConsent("accepted");
            setIsOpen(false);
          }}
          type="button"
        >
          Accept analytics
        </button>
        <button
          className={styles.choice}
          onClick={() => {
            writeConsent("declined");
            setIsOpen(false);
          }}
          type="button"
        >
          Decline
        </button>
      </div>
    </aside>
  );
}

export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      className={className ? `${styles.settings} ${className}` : styles.settings}
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))}
      type="button"
    >
      Cookie settings
    </button>
  );
}
