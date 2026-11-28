import {atom, computed} from "nanostores";
import {ja} from "@/shared/i18n/ja";

export type AdminLocale = "en" | "ja";

const LOCALE_STORAGE_KEY = "microfeed-admin-locale";

function readInitialLocale(): AdminLocale {
  if (typeof localStorage === "undefined") return "ja";
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored === "en" || stored === "ja") return stored;
  } catch { /* Storage may be blocked. */ }
  return "ja";
}

export const adminLocale = atom<AdminLocale>(readInitialLocale());

export function setAdminLocale(locale: AdminLocale): void {
  adminLocale.set(locale);
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch { /* Storage may be blocked. */ }
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

/** Translation dictionary for the active locale. Japanese is the default. */
export const adminMessages = computed(adminLocale, (locale) =>
  locale === "ja" ? ja : {},
);

/**
 * Translate an admin UI string. Unknown strings are returned unchanged,
 * so migration to `t()` can happen one call site at a time.
 */
export function t(message: string): string {
  return ja[message] ?? message;
}
