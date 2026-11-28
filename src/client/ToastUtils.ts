import {toast} from "sonner";
import {ja} from "@/shared/i18n/ja";

type ToastType = "error" | "info" | "success" | "warning";

const DEFAULT_TOAST_DURATION: Record<ToastType, number> = {
  error: 6000,
  info: 4000,
  success: 3000,
  warning: 5000,
};

/**
 * Translate exact dictionary hits; keep dynamic messages (e.g. interpolation
 * with filenames) intact so call sites don't need changes during migration.
 */
function translate(message: string): string {
  return ja[message] ?? message;
}

export function showToast(message: string, type: ToastType, duration?: number) {
  toast[type](translate(message), {duration: duration ?? DEFAULT_TOAST_DURATION[type]});
}
