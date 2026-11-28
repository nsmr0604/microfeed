import {CheckIcon, CopyIcon, ExternalLinkIcon, KeyRoundIcon} from "lucide-react";
import {useState} from "react";

import ApiDocsLinks from "@/components/admin/api/ApiDocsLinks";
import ApiTryIt from "@/components/admin/api/ApiTryIt";
import AdminSectionCard from "@/components/admin/shared/AdminSectionCard";
import {Button} from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {showToast} from "@/client/ToastUtils";
import type {ApiAccessSettings, ApiKeyRecord} from "@/shared/Api";
import {API_BASE_PATH} from "@/shared/ApiVersion";

interface Props {
  apiKeys: ApiKeyRecord[];
  authenticationUrl: string;
  explorerUrl: string;
  llmsFullUrl: string;
  settings: ApiAccessSettings;
  settingsUrl: string;
}

export default function ApiOverviewApp({
  apiKeys,
  authenticationUrl,
  explorerUrl,
  llmsFullUrl,
  settings,
  settingsUrl,
}: Props) {
  const [copied, setCopied] = useState(false);
  const prompt = `${llmsFullUrl} を読み込んで、この microfeed API について質問したり、この API を使って開発したりできるようにしてください。`;
  const promptAvailable = settings.enabled && settings.publicDocsEnabled;
  const copy = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    showToast("プロンプトをコピーしました。", "success");
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="grid gap-5 pb-[50vh]">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatusCard label="API アクセス" enabled={settings.enabled} />
        <StatusCard
          label="公開 API ドキュメント"
          enabled={settings.enabled && settings.publicDocsEnabled}
        />
        <Card size="sm">
          <CardHeader>
            <CardDescription>有効な API キー</CardDescription>
            <CardTitle className="text-2xl">{apiKeys.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminSectionCard
          description={
            <>
              API キーを作成し、ブラウザーでリクエストや生成された例を確認できます。
            </>
          }
          title="開発を始める"
        >
            <div className="flex flex-wrap gap-3">
              <Button render={<a href={authenticationUrl} />}>
                <KeyRoundIcon aria-hidden="true" />
                API キーを管理
              </Button>
              <Button render={<a href={explorerUrl} />} variant="outline">
                API Explorer を開く
                <ExternalLinkIcon aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-5 border-t pt-4">
              <p className="text-xs font-medium text-muted-foreground">
                人と AI エージェント向けの API ドキュメント
              </p>
              <ApiDocsLinks className="mt-2" />
            </div>
        </AdminSectionCard>

        <AdminSectionCard
          description={
            <>
              このプロンプトをコーディングエージェントに渡すと、このインスタンスの完全な API 仕様を理解できます。
            </>
          }
          title="AI コーディングエージェントで開発する"
        >
            <div className="relative rounded-xl border bg-muted/40 p-4 pr-14 pb-12 font-mono text-sm leading-6">
              {prompt}
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label="このプロンプトをコピー"
                      className="absolute right-3 bottom-3"
                      disabled={!promptAvailable}
                      onClick={copy}
                      size="icon-sm"
                      type="button"
                      variant="outline"
                    >
                      {copied
                        ? <CheckIcon aria-hidden="true" />
                        : <CopyIcon aria-hidden="true" />}
                    </Button>
                  }
                />
                <TooltipContent>このプロンプトをコピー</TooltipContent>
              </Tooltip>
            </div>
            {!promptAvailable && (
              <p className="mt-4 text-sm text-muted-foreground">
                <a className="underline underline-offset-4" href={settingsUrl}>
                  API アクセスを有効化し、API ドキュメントを公開する
                </a>{" "}
                と、このプロンプトを使用できます。
              </p>
            )}
        </AdminSectionCard>
      </div>

      <ApiTryIt
        apiKeys={apiKeys}
        authenticationUrl={authenticationUrl}
        endpointUrl={new URL(
          `${API_BASE_PATH}feed/?limit=3`,
          llmsFullUrl,
        ).toString()}
        settings={settings}
        settingsUrl={settingsUrl}
      />
    </div>
  );
}

function StatusCard({enabled, label}: {enabled: boolean; label: string}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className={enabled ? "text-emerald-600" : "text-muted-foreground"}>
          {enabled ? "有効" : "無効"}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
