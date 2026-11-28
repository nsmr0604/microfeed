import {BookOpenIcon, ExternalLinkIcon} from "lucide-react";

import {Button} from "@/components/ui/button";
import {
  MICROFEED_MANAGE_COMMAND,
  managementCommand,
} from "@/shared/ManagementCli";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const THEME_GUIDE_URL = "https://docs.microfeed.org/dashboard/themes/";
const THEME_COMMAND_REFERENCE_URL =
  "https://docs.microfeed.org/manage-cli/#yarn-manage-theme";

interface Props {
  instanceName: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

function Command({children}: {children: string}) {
  return (
    <code className="block overflow-x-auto rounded-lg bg-muted px-3 py-2 text-xs">
      {children}
    </code>
  );
}

export default function ThemeInstallHelpDialog({
  instanceName,
  onOpenChange,
  open,
}: Props) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl lg:max-w-3xl">
        <DialogHeader>
          <DialogTitle>テーマのインストール方法と変更方法</DialogTitle>
          <DialogDescription>
            信頼できるテーマパッケージを管理 CLI でインストールするか、インストール済みのテーマから新しい不変のバージョンを作成できます。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 text-sm leading-relaxed">
          <p className="rounded-lg border bg-muted/40 p-3 text-muted-foreground">
            これらのコマンドは任意のフォルダーで実行できます。このコンピューターにサイトの情報がまだ保存されていない場合は、まずローカルのコーディングエージェントに{" "}
            <code>{MICROFEED_MANAGE_COMMAND}</code> を渡し、既存の Worker に接続するよう依頼してください。
          </p>
          <section className="grid gap-3">
            <div>
              <h3 className="font-semibold">コミュニティのテーマをインストールする</h3>
              <p className="mt-1 text-muted-foreground">
                管理 CLI で公開されている GitHub リポジトリをインストールします。新しいバージョンは非アクティブな状態でインストールされるため、公開サイトに反映される前にプレビューできます。
              </p>
            </div>
            <Command>
              {managementCommand(`theme install https://github.com/owner/theme-repository --instance ${instanceName}`)}
            </Command>
          </section>

          <section className="grid gap-3">
            <div>
              <h3 className="font-semibold">組み込みテーマをインストールする</h3>
              <p className="mt-1 text-muted-foreground">
                デプロイ時に組み込みカタログが自動的に同期されます。管理 CLI で特定のリリースをインストールすることもでき、その場合もプレビュー用に非アクティブなままになります。
              </p>
            </div>
            <Command>
              {managementCommand(`theme install bundled:default --instance ${instanceName}`)}
            </Command>
          </section>

          <section>
            <h3 className="font-semibold">管理画面で新しいバージョンを作成する</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>インストール済みのテーマで <strong className="text-foreground">新しいバージョンを作成</strong> を選択します。</li>
              <li>別のバージョン下書きを編集し、保存してプレビューします。</li>
              <li><strong className="text-foreground">インストール</strong> を選択すると、不変で非アクティブなバージョンが作成されます。</li>
              <li>インストールしたバージョンをプレビューし、別途有効化します。</li>
            </ol>
            <p className="mt-2 text-muted-foreground">
              元のバージョンと現在アクティブなバージョンは、その場では変更されません。
            </p>
          </section>

          <section className="grid gap-3">
            <div>
              <h3 className="font-semibold">独自のテーマリポジトリを作成する</h3>
              <p className="mt-1 text-muted-foreground">
                このインスタンスで現在有効なテーマから、独立したリポジトリを初期化します。親ディレクトリが存在しない場合は自動的に作成されます。
              </p>
            </div>
            <Command>
              {managementCommand(`theme init ~/microfeed-themes/my-theme --instance ${instanceName}`)}
            </Command>
          </section>

          <div className="flex flex-wrap gap-2 border-t pt-4">
            <Button
              render={<a href={THEME_GUIDE_URL} rel="noopener noreferrer" target="_blank" />}
              variant="outline"
            >
              <BookOpenIcon aria-hidden="true" />
              テーマガイド
            </Button>
            <Button
              render={<a href={THEME_COMMAND_REFERENCE_URL} rel="noopener noreferrer" target="_blank" />}
              variant="outline"
            >
              <ExternalLinkIcon aria-hidden="true" />
              コマンドリファレンス
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
