import {CloudUploadIcon} from "lucide-react";

import {Button, buttonVariants} from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {cn} from "@/lib/utils";
import {managementCommand} from "@/shared/ManagementCli";

type MediaStorageState = "disabled" | "pending" | "ready";

interface MediaStorageUnavailableDialogProps {
  dashboardUrl?: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  state?: MediaStorageState;
}

export function MediaStorageSetupInstructions({
  dashboardUrl,
  state,
}: {
  dashboardUrl?: string;
  state?: MediaStorageState;
}) {
  const local = !dashboardUrl;
  const command = local
    ? managementCommand("deploy --local --enable-r2")
    : managementCommand("deploy --enable-r2");

  return (
    <div className="rounded-lg border bg-muted/40 p-3">
      <div className="font-medium">ファイルアップロードを有効にする</div>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
        {dashboardUrl && (
          <li>
            {state === "pending"
              ? "Cloudflare で R2 を有効化し、Cloudflare から求められた場合は請求情報の設定を完了してください。"
              : "Cloudflare アカウントで R2 が有効になっていることを確認してください。"}
          </li>
        )}
        <li>
          任意のフォルダーで次のコマンドを実行します: {" "}
          <code className="rounded bg-background px-1.5 py-0.5 text-xs text-foreground ring-1 ring-foreground/10">
            {command}
          </code>
        </li>
        <li>デプロイ完了後にこのページを再読み込みしてください。</li>
      </ol>
    </div>
  );
}

export default function MediaStorageUnavailableDialog({
  dashboardUrl,
  onOpenChange,
  open,
  state,
}: MediaStorageUnavailableDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CloudUploadIcon aria-hidden="true" className="size-5" />
          </div>
          <DialogTitle>ファイルアップロードには R2 が必要です</DialogTitle>
          <DialogDescription>
            この microfeed は R2 メディアストレージなしで稼働しているため、直接のファイルアップロードは無効になっています。外部 URL を使用すると公開を続けられます。
          </DialogDescription>
        </DialogHeader>
        <MediaStorageSetupInstructions
          dashboardUrl={dashboardUrl}
          state={state}
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            閉じる
          </DialogClose>
          {dashboardUrl && (
            <a
              className={cn(buttonVariants(), "cursor-pointer")}
              href={dashboardUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              Cloudflare R2 を開く
            </a>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
