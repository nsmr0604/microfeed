import type {ReactNode} from "react";

import {Button} from "@/components/ui/button";
import type {
  AutosavePhase,
  AutosaveState,
} from "@/client/AutosaveCoordinator";

interface Props extends AutosaveState {
  buttonLabel?: string;
  children?: ReactNode;
  idleMessage?: string;
}

const STATUS_TEXT: Record<Exclude<AutosavePhase, "idle">, string> = {
  error: "保存できませんでした。変更内容はこのページに残っています。",
  pending: "未保存の変更があります",
  saved: "すべての変更を保存しました",
  saving: "保存中…",
};

export default function AdminSaveAction({
  buttonLabel = "今すぐ保存",
  children,
  dirty,
  idleMessage = "変更は 5 秒後に自動的に保存されます。",
  phase,
}: Props) {
  const message = phase === "idle" ? idleMessage : STATUS_TEXT[phase];
  const failed = phase === "error";
  const saving = phase === "saving";

  return (
    <div className="rounded-[14px] border bg-card p-5 text-center text-card-foreground shadow-xs">
      <p
        aria-live="polite"
        className={failed
          ? "text-sm text-destructive"
          : "text-sm text-muted-foreground"}
      >
        {message}
      </p>
      <Button
        className="mt-3 w-full"
        disabled={!dirty || saving}
        size="lg"
        type="submit"
      >
        {failed ? "保存を再試行" : buttonLabel}
      </Button>
      {children && <div className="mt-4 border-t pt-4">{children}</div>}
    </div>
  );
}
