import {useState} from "react";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  CopyIcon,
  ExternalLinkIcon,
} from "lucide-react";

import {showToast} from "@/client/ToastUtils";
import AdminCodeEditor from "@/components/admin/shared/AdminCodeEditor";
import AdminSectionCard from "@/components/admin/shared/AdminSectionCard";
import {Button} from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {adminUrl, browserAdminPath} from "@/shared/AdminPath";
import {
  MICROFEED_MANAGE_COMMAND,
  managementCommand,
} from "@/shared/ManagementCli";
import {
  WEBHOOK_QUICKSTARTS,
  WEBHOOK_QUICKSTART_ENDPOINT_URL,
  type WebhookQuickstartLanguage,
} from "@/shared/WebhookQuickstarts";
import type {WebhookOverview} from "@/shared/Webhooks";
import {WEBHOOK_EVENT_TYPES, WEBHOOK_LIMITS} from "@/shared/Webhooks";

interface Props {
  deploymentEnvironment?: "preview" | "production";
  initialQuickstartMode?: FirstEndpointMode;
  instanceName?: string;
  localDevelopment?: boolean;
  overview: WebhookOverview;
}

function ajax(path: string): string {
  return adminUrl(`ajax/webhooks/${path}`, browserAdminPath());
}

async function requestJson(path: string, init?: RequestInit): Promise<any> {
  const response = await fetch(ajax(path), {
    ...init,
    headers: {"content-type": "application/json", ...init?.headers},
  });
  const payload = await response.json().catch(() => ({})) as {error?: string};
  if (!response.ok) {
    throw new Error(payload.error ?? "Webhook リクエストに失敗しました。");
  }
  return payload;
}

export default function WebhookOverviewApp({
  deploymentEnvironment = "production",
  initialQuickstartMode = "no_code",
  instanceName = "<name>",
  localDevelopment = false,
  overview: initialOverview,
}: Props) {
  const [overview, setOverview] = useState(initialOverview);
  const remaining = Math.max(
    overview.dailyLimit - overview.deliveriesToday,
    0,
  );
  const endpointUrl = adminUrl("webhooks/endpoints", browserAdminPath());
  const endpointCreateUrl = `${endpointUrl}?quickstart=1`;
  const explorerUrl = `${adminUrl(
    "webhooks/events",
    browserAdminPath(),
  )}?event=webhook.test`;
  const deploymentLabel = deploymentEnvironment === "preview"
    ? "Preview"
    : "Production";
  const deploymentCommand = managementCommand(`deploy ${
    deploymentEnvironment === "preview" ? "--preview " : ""
  }--enable-webhooks --instance ${instanceName}`);
  const disableCommand = managementCommand(`deploy ${
    deploymentEnvironment === "preview" ? "--preview " : ""
  }--disable-webhooks --instance ${instanceName}`);
  const infrastructureState = overview.infrastructureState ??
    (overview.enabled ? "enabled" : "unprovisioned");
  const localSimulationEnabled = localDevelopment && overview.enabled &&
    infrastructureState === "enabled";
  const agentDeploymentPrompt =
    `まず \`${MICROFEED_MANAGE_COMMAND}\` を実行し、表示される指示にすべて従って、` +
    `既存の microfeed サイト "${instanceName}" で ${deploymentLabel} 環境の Webhook を有効化してください。` +
    `指示があったら \`${deploymentCommand}\` を実行してください。` +
    `他のサイトや環境は変更しないでください。` +
    `\`${managementCommand(`status --instance ${instanceName}`)}\` ` +
    "を実行して、Webhook の Queue とバインディングの準備が完了していることを確認するまで続けてください。";

  const copy = async (value: string, label: string) => {
    await navigator.clipboard.writeText(value);
    showToast(`${label} をコピーしました。`, "success");
  };

  return (
    <div className="grid gap-6">
      <AdminSectionCard
        action={<WebhookEnablementDialog
          agentPrompt={agentDeploymentPrompt}
          command={deploymentCommand}
          disableCommand={disableCommand}
          deploymentLabel={deploymentLabel}
          enabled={overview.enabled}
          endpointUrl={endpointUrl}
          infrastructureState={infrastructureState}
          localDevelopment={localDevelopment}
          onCopy={copy}
        />}
        description="コンテンツ連携や AI エージェント向けの、Queue ベースで署名された通知機能です。"
        title="Webhook の利用可否"
      >
        <div className="flex items-start gap-3">
          {localSimulationEnabled || overview.enabled
            ? <CheckCircle2Icon className="mt-0.5 size-5 text-emerald-600" aria-hidden="true" />
            : <AlertTriangleIcon className="mt-0.5 size-5 text-amber-600" aria-hidden="true" />}
          <div>
            <p className="font-medium">
              {localDevelopment
                ? localSimulationEnabled
                  ? "Webhook のシミュレーションがローカルで実行中です"
                  : "この実行では Webhook のシミュレーションが無効です"
                : overview.enabled
                ? `${deploymentLabel} 環境の Webhook が有効です`
                : infrastructureState === "disabled"
                ? `${deploymentLabel} 環境の Webhook が無効です`
                : `${deploymentLabel} 環境の Webhook はまだプロビジョニングされていません`}
            </p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {localDevelopment
                ? localSimulationEnabled
                  ? `${managementCommand("dev")} は Wrangler のローカル Queue シミュレーションを使用します。Cloudflare のリソースを作成せず、Queue の権限も要求せず、Cloudflare の課金も発生しません。`
                  : `この ${managementCommand("dev")} の実行ではローカル Queue と Cron のシミュレーションを省略しました。保存済みのプレビュー環境と本番環境の Webhook 設定は変更されていません。`
                : overview.enabled
                ? "配信は D1 に保存され、このデプロイ専用の Cloudflare Queue 経由で送信されます。エンドポイントが 1 つ以上設定されている間、調整処理は 1 時間ごと、クリーンアップは 1 日 1 回実行されます。"
                : infrastructureState === "disabled"
                ? "専用 Queue、署名シークレットの暗号化キー、エンドポイント設定、配信履歴は保持されます。Queue は一時停止して切り離され、この Worker には Queue コンシューマーや Cron トリガーはありません。"
                : "通常のデプロイでは Webhook はオフのままです。このデプロイで専用の Cloudflare Queue を作成して使用する準備ができた場合のみ、明示的に有効化してください。"}
            </p>
            {!localDevelopment && !overview.enabled && (
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-muted p-3">
                <code className="min-w-0 flex-1 overflow-x-auto text-xs">
                  {deploymentCommand}
                </code>
                <button
                  aria-label="デプロイコマンドをコピー"
                  className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground"
                  onClick={() => void copy(deploymentCommand, "デプロイコマンド")}
                  type="button"
                >
                  <CopyIcon aria-hidden="true" className="size-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </AdminSectionCard>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="エンドポイント" value={`${overview.endpoints} 件設定済み`}>
          <p>{overview.activeEndpoints} 件有効 · 上限 {overview.endpointLimit}</p>
          <a className="font-medium text-foreground underline underline-offset-4" href={endpointUrl}>
            エンドポイントを管理
          </a>
        </Metric>
        <BudgetMetric
          onUpdate={(dailyLimit) => setOverview((current) => ({
            ...current,
            dailyLimit,
          }))}
          overview={overview}
          remaining={remaining}
        />
        <Metric
          label="本日の推定 Queue 操作数"
          value={`~${overview.estimatedQueueOperationsToday.toLocaleString("en-US")}`}
        >
          <p>通常は 1 回の配信あたり 3 回ですが、再試行により最大 8 回になる場合があります。</p>
        </Metric>
        <Metric label="過去 24 時間の失敗" value={overview.recentFailures}>
          <p>設定されたすべての試行の後に失敗した配信数です。</p>
        </Metric>
      </div>

      {overview.alerts.length > 0 && (
        <AdminSectionCard
          description="以下の状態には管理者の確認が必要です。"
          title="Webhook の警告"
        >
          <ul className="grid gap-3">
            {overview.alerts.map((alert) => (
              <li className="rounded-lg border border-amber-500/35 bg-amber-500/8 p-3" key={alert.id}>
                <p className="font-medium">{alert.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">{new Date(alert.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        </AdminSectionCard>
      )}

      <FirstEndpointQuickstart
        endpointCreateUrl={endpointCreateUrl}
        endpointUrl={endpointUrl}
        explorerUrl={explorerUrl}
        initialMode={initialQuickstartMode}
        localDevelopment={localDevelopment}
        onCopy={copy}
      />

      <AdminSectionCard
        description={`このインスタンスで生成された OpenAPI 仕様には、バージョン管理された ${WEBHOOK_EVENT_TYPES.length} 種類のイベントタイプが記載されています。`}
        title="Webhook を安全に使用する"
      >
        <div className="grid gap-3 text-sm leading-6 text-muted-foreground">
          <p>リクエストの正確なバイト列に対して Standard Webhooks の署名を検証し、配信 ID を重複排除し、処理を永続的に保存し、モデルや外部ツールを実行する前に受領応答してください。</p>
          <p>1 日あたりの配信予算は、所有者が管理するコストの安全策であり、microfeed の料金プランではありません。ファンアウト、テスト、手動再配信は配信枠を消費します。再試行は別の配信枠を消費せず、Queue の読み取り回数が増えます。</p>
          <details>
            <summary className="cursor-pointer font-medium text-foreground">{WEBHOOK_EVENT_TYPES.length} 種類のイベントタイプ</summary>
            <p className="mt-2 font-mono text-xs">{WEBHOOK_EVENT_TYPES.join(", ")}</p>
          </details>
          <a className="inline-flex w-fit items-center gap-1.5 font-medium text-foreground underline underline-offset-4" href="https://docs.microfeed.org/automation/" rel="noreferrer" target="_blank">
            コンテンツ自動化ガイド <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </AdminSectionCard>
    </div>
  );
}

type FirstEndpointMode = "code" | "no_code";

const LOCAL_LISTENER_ENDPOINT_URL = "http://127.0.0.1:8978/webhook";
const PUBLIC_RECEIVER_ENDPOINT_EXAMPLE = "https://hooks.example.com/webhook";

function deployedReceiverSource(
  language: WebhookQuickstartLanguage,
): string {
  const source = WEBHOOK_QUICKSTARTS[language].source.replaceAll(
    "this local inspector",
    "this starter",
  );
  if (language === "javascript") {
    return source.replace(
      [
        'app.listen(3000, "127.0.0.1", () => {',
        '  console.log("Listening at http://127.0.0.1:3000/webhook");',
        "});",
        "",
      ].join("\n"),
      [
        "const port = Number(process.env.PORT ?? 3000);",
        "",
        'app.listen(port, "0.0.0.0", () => {',
        "  console.log(`Listening on port ${port}; expose /webhook through HTTPS.`);",
        "});",
        "",
      ].join("\n"),
    );
  }
  return source.replace(
    '    app.run(host="127.0.0.1", port=3000)',
    [
      '    port = int(os.environ.get("PORT", "3000"))',
      '    app.run(host="0.0.0.0", port=port)',
    ].join("\n"),
  );
}

function FirstEndpointQuickstart({
  endpointCreateUrl,
  endpointUrl,
  explorerUrl,
  initialMode,
  localDevelopment,
  onCopy,
}: {
  endpointCreateUrl: string;
  endpointUrl: string;
  explorerUrl: string;
  initialMode: FirstEndpointMode;
  localDevelopment: boolean;
  onCopy: (value: string, label: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<FirstEndpointMode>(initialMode);
  const [language, setLanguage] =
    useState<WebhookQuickstartLanguage>("javascript");
  const quickstart = WEBHOOK_QUICKSTARTS[language];
  const receiverSource = localDevelopment
    ? quickstart.source
    : deployedReceiverSource(language);

  return (
    <AdminSectionCard
      description={mode === "no_code"
        ? localDevelopment
          ? "ローカル CLI リスナーで署名付きイベントをすぐに確認できます。レシーバーのコードは不要です。"
          : "一時的な公開トンネル経由で、このコンピューターで実際の署名付き配信を確認できます。レシーバーのコードは不要です。"
        : localDevelopment
        ? "完全なローカル レシーバーを作成し、エンドポイントを登録して、実際の署名付きテストを送信します。"
        : "完全なレシーバーを出発点に、公開 HTTPS アドレスにデプロイし、実際の署名付きテストを送信します。"}
      title="最初のエンドポイントを作成してテストする"
    >
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Webhook テストモード">
        <Button
          aria-selected={mode === "no_code"}
          onClick={() => setMode("no_code")}
          role="tab"
          size="sm"
          type="button"
          variant={mode === "no_code" ? "default" : "outline"}
        >
          ノーコードでテスト
        </Button>
        <Button
          aria-selected={mode === "code"}
          onClick={() => setMode("code")}
          role="tab"
          size="sm"
          type="button"
          variant={mode === "code" ? "default" : "outline"}
        >
          コードで作成
        </Button>
      </div>

      {mode === "no_code"
        ? <NoCodeQuickstart
          endpointUrl={endpointUrl}
          explorerUrl={explorerUrl}
          localDevelopment={localDevelopment}
          onCopy={onCopy}
        />
        : <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(22rem,1.15fr)]">
          <div className="grid content-start gap-3 text-sm leading-6">
            <QuickstartStep
              description={`リポジトリのルートに ${quickstart.label} レシーバープロジェクトを作成します。`}
              number={1}
              title={`${quickstart.label} レシーバーを作成する`}
            >
              <p>
                microfeed リポジトリのルートで以下のコマンドを実行してください。書き込み先は無視対象の <code>.microfeed/webhooks/</code>
                {" "}ワークスペースで（<code>packages/cli/.microfeed/</code> ではありません）、インストールや起動は行いません。
              </p>
              <QuickstartCommand onCopy={onCopy} value={quickstart.scaffoldCommand} />
              {localDevelopment
                ? <p>
                  手順 3 で起動すると、このレシーバーは
                  {" "}<code>{WEBHOOK_QUICKSTART_ENDPOINT_URL}</code> で待ち受けます。
                </p>
                : <p>
                  デプロイ前に、生成されたサーバーファイルをここに示されている公開ホスト版に置き換えてください。これは
                  {" "}<code>0.0.0.0</code> にバインドし、ホスティングプラットフォームの
                  {" "}<code>PORT</code> に従います。<code>0.0.0.0</code> を
                  {" "}エンドポイント URL として登録しないでください。
                </p>}
            </QuickstartStep>

            <QuickstartStep
              description={localDevelopment
                ? "ローカル URL を登録し、署名シークレットを表示します。"
                : "レシーバーの公開 HTTPS URL を登録し、署名シークレットを表示します。"}
              number={2}
              title="Webhook エンドポイントを作成する"
            >
              <p>
                {localDevelopment
                  ? <>入力済みのエンドポイントフォームを開き、名前を入力して必要なイベントを選択し、<code>{WEBHOOK_QUICKSTART_ENDPOINT_URL}</code> のエンドポイントを作成してください。</>
                  : <>ホスティングプラットフォームで公開 HTTPS アドレスを確保または選択します（例: <code>{PUBLIC_RECEIVER_ENDPOINT_EXAMPLE}</code>）。[エンドポイント] を開いて [エンドポイントを追加] を選び、その公開 URL をそのまま貼り付けてください。</>}
              </p>
              <Button
                render={<a href={localDevelopment ? endpointCreateUrl : endpointUrl} rel="noreferrer" target="_blank" />}
                size="sm"
              >
                {localDevelopment ? "エンドポイントを作成" : "エンドポイントを開く"}
              </Button>
              <p>
                <strong>署名シークレット</strong> を開いて
                {" "}<code>whsec_…</code> の値を表示してください。
                {" "}<code>MICROFEED_WEBHOOK_SECRET</code> として保存します。これにより microfeed の認証とリクエストバイトの改ざん検知が行われるため、追加のパスコードは不要です。
              </p>
            </QuickstartStep>

            <QuickstartStep
              description={localDevelopment
                ? `${quickstart.label} の依存関係をインストールし、ループバックサーバーを起動します。`
                : `${quickstart.label} の依存関係をインストールし、公開レシーバーをデプロイします。`}
              number={3}
              title={localDevelopment
                ? `${quickstart.label} レシーバーをインストールして実行する`
                : `${quickstart.label} レシーバーを設定してデプロイする`}
            >
              <p>
                生成されたディレクトリに移動し、依存関係をインストールしてください。
              </p>
              <QuickstartCommand onCopy={onCopy} value={quickstart.directoryCommand} />
              {quickstart.installCommands.map((command) => (
                <QuickstartCommand key={command} onCopy={onCopy} value={command} />
              ))}
              {localDevelopment
                ? <>
                  <p><code>whsec_...</code> を手順 2 で表示したシークレットに置き換えてください。</p>
                  <QuickstartCommand onCopy={onCopy} value={quickstart.runCommand} />
                  <p>このターミナルは開いたままにしてください。<code>Listening at {WEBHOOK_QUICKSTART_ENDPOINT_URL}</code> と表示されるはずです。</p>
                </>
                : <>
                  <p>
                    ホスティングプラットフォームのシークレット設定で
                    {" "}<code>MICROFEED_WEBHOOK_SECRET</code> を追加し、起動コマンドに
                    {" "}<code>{language === "javascript" ? "yarn start" : "python server.py"}</code>
                    {" "}を指定してデプロイしてください。プラットフォーム側で HTTPS を終端し、<code>/webhook</code> をこのプロセスにルーティングする必要があります。
                  </p>
                  <p>
                    手順 2 の公開 URL が応答することを確認してください。シークレットはソースコード、エンドポイント URL、シェルコマンドに含めないでください。
                  </p>
                </>}
            </QuickstartStep>

            <TestEventStep explorerUrl={explorerUrl} />
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2" role="tablist" aria-label="レシーバーの言語">
                {(["javascript", "python"] as const).map((value) => (
                  <Button
                    aria-selected={language === value}
                    key={value}
                    onClick={() => setLanguage(value)}
                    role="tab"
                    size="sm"
                    type="button"
                    variant={language === value ? "default" : "outline"}
                  >
                    {WEBHOOK_QUICKSTARTS[value].label}
                  </Button>
                ))}
              </div>
              <Button
                onClick={() => void onCopy(receiverSource, `${quickstart.label} レシーバーのコード`)}
                size="sm"
                type="button"
                variant="outline"
              >
                <CopyIcon aria-hidden="true" className="size-4" />
                {quickstart.filename} をコピー
              </Button>
            </div>
            <AdminCodeEditor
              ariaLabel={`${quickstart.label} Webhook レシーバーのコード`}
              code={receiverSource}
              language={quickstart.highlightLanguage}
              maxHeight="36rem"
              minHeight="36rem"
              readOnly
            />
            <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/8 p-4 text-sm leading-6">
              <p className="font-medium">入門用レシーバーであり、本番向けの構成ではありません</p>
              <p className="mt-1 text-muted-foreground">
                再起動すると重複状態がリセットされ、ジョブは永続キューに入らず、本番向けの処理は意図的に含まれていません。本番で使用する前に、永続的な受領応答、バックグラウンド処理、冪等性、ループ防止、承認、監査ログ、コストアラートを追加してください。
              </p>
            </div>
          </div>
        </div>}
    </AdminSectionCard>
  );
}

function NoCodeQuickstart({
  endpointUrl,
  explorerUrl,
  localDevelopment,
  onCopy,
}: {
  endpointUrl: string;
  explorerUrl: string;
  localDevelopment: boolean;
  onCopy: (value: string, label: string) => Promise<void>;
}) {
  const listenCommand = localDevelopment
    ? "yarn microfeed webhook listen"
    : "yarn microfeed webhook listen --tunnel";

  return (
    <div className="grid max-w-4xl content-start gap-3 text-sm leading-6">
      <QuickstartStep
        description={localDevelopment
          ? "このコンピューターで検証済みインスペクターを起動します。"
          : "検証済みインスペクターを起動し、一時的な公開 URL で外部に公開します。"}
        number={1}
        title={localDevelopment
          ? "ローカル Webhook リスナーを起動する"
          : "一時的な Webhook リスナーを起動する"}
      >
        <p>
          microfeed リポジトリのルートで以下のコマンドを実行してください。検証済みインスペクターが起動し、エンドポイントの署名シークレットを待ち受けます。
          {!localDevelopment && <> 無料の Cloudflare Quick Tunnel も起動します。<code>cloudflared</code> が利用できない場合、CLI は承認を求めた上で固定バージョンの検証済みバイナリをダウンロードできます。</>}
        </p>
        <QuickstartCommand onCopy={onCopy} value={listenCommand} />
        {localDevelopment
          ? <p>ターミナルを署名シークレットの入力待ちのままにしておいてください。リスナーは <code>{LOCAL_LISTENER_ENDPOINT_URL}</code> を使用します。</p>
          : <p><strong>一時的な公開 Webhook エンドポイント</strong> を待ちます。CLI はシークレットを要求する前に <code>https://…trycloudflare.com/webhook</code> のような正確な URL を表示します。このターミナルは開いたままにしてください。</p>}
      </QuickstartStep>

      <QuickstartStep
        description={localDevelopment
          ? "ループバック URL を新しいエンドポイントに登録し、署名シークレットを表示します。"
          : "正確な Quick Tunnel URL を新しいエンドポイントに登録し、署名シークレットを表示します。"}
        number={2}
        title="Webhook エンドポイントを作成する"
      >
        {localDevelopment
          ? <>
            <p>この URL をコピーし、別タブで [エンドポイント] を開いて [エンドポイントを追加] を選び、[エンドポイント URL] に貼り付けてください。</p>
            <QuickstartCommand copyLabel="エンドポイント URL" onCopy={onCopy} value={LOCAL_LISTENER_ENDPOINT_URL} />
          </>
          : <p>
            手順 1 で表示された <code>https://…trycloudflare.com/webhook</code>
            {" "}の URL 全体をコピーしてください。別タブで [エンドポイント] を開き、
            {" "}[エンドポイントを追加] を選んで、その値をそのまま
            {" "}[エンドポイント URL] に貼り付けてください。この例は実際の URL ではありません。
          </p>}
        <Button
          render={<a href={endpointUrl} rel="noreferrer" target="_blank" />}
          size="sm"
        >
          エンドポイントを開く
        </Button>
        <p>
          作成後、一度だけ表示される <code>whsec_…</code> の署名シークレットをコピーしてください。
          閉じてしまった場合は、エンドポイントの <strong>署名シークレット</strong>
          {" "}操作で再度表示できます。
        </p>
      </QuickstartStep>

      <QuickstartStep
        description="リスナーが配信を受け付けたり表示したりする前に認証します。"
        number={3}
        title="署名シークレットを入力する"
      >
        <p>
          リスナーのターミナルに戻り、署名シークレットをプロンプトに貼り付けて送信してください。CLI はシークレットを表示しません。
          {" "}<strong>Listening for verified microfeed webhooks</strong> を待ちます。
        </p>
      </QuickstartStep>

      <TestEventStep explorerUrl={explorerUrl} />

      {!localDevelopment && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 p-4">
          <p className="font-medium">一時的なテスト専用です</p>
          <p className="mt-1 text-muted-foreground">
            Quick Tunnel は稼働保証がなく、デプロイ済みのレシーバーではありません。Ctrl+C を押すとリスナーとトンネルが停止します。後で一時的なエンドポイントを削除してください。次回の実行では新しい URL が割り当てられます。
          </p>
        </div>
      )}
    </div>
  );
}

function TestEventStep({explorerUrl}: {explorerUrl: string}) {
  return (
    <QuickstartStep
      description="署名付きの webhook.test を送信し、レシーバーに届くことを確認します。"
      number={4}
      title="テストイベントを送信して確認する"
    >
      <p>
        Event Explorer を開きます。手順 2 のエンドポイントと
        {" "}<code>webhook.test</code> を選択し、生成された例をそのまま使用して、
        {" "}<strong>テスト配信を送信</strong> を選び、予算内の配信を確認してください。
      </p>
      <Button
        render={<a href={explorerUrl} rel="noreferrer" target="_blank" />}
        size="sm"
        variant="outline"
      >
        Event Explorer を開く
      </Button>
      <p>
        ターミナルには配信 ID、イベントタイプ、
        {" "}<code>test: true</code>、重複ステータス、整形済みペイロードが表示されるはずです。
        <code>204</code> レスポンスは配信が受け付けられたことを示します。
      </p>
    </QuickstartStep>
  );
}

function QuickstartStep({
  children,
  description,
  number,
  title,
}: {
  children: React.ReactNode;
  description: string;
  number: number;
  title: string;
}) {
  return (
    <details className="group overflow-hidden rounded-xl border bg-card">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
          {number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium leading-6">{title}</span>
          <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
            {description}
          </span>
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="grid gap-3 border-t px-4 py-4 text-muted-foreground">
        {children}
      </div>
    </details>
  );
}

function QuickstartCommand({
  copyLabel = "Command",
  onCopy,
  value,
}: {
  copyLabel?: string;
  onCopy: (value: string, label: string) => Promise<void>;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-muted p-3 text-foreground">
      <code className="min-w-0 flex-1 overflow-x-auto text-xs leading-5">
        {value}
      </code>
      <button
        aria-label={copyLabel === "Command"
          ? `コマンドをコピー: ${value}`
          : `${copyLabel} をコピー`}
        className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground"
        onClick={() => void onCopy(value, copyLabel === "Command" ? "コマンド" : copyLabel)}
        type="button"
      >
        <CopyIcon aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

function Metric({
  children,
  label,
  value,
}: {
  children?: React.ReactNode;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {children && <div className="mt-3 grid gap-1 text-xs text-muted-foreground">{children}</div>}
    </div>
  );
}

function BudgetMetric({
  onUpdate,
  overview,
  remaining,
}: {
  onUpdate: (dailyLimit: number) => void;
  overview: WebhookOverview;
  remaining: number;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(overview.dailyLimit));
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const numericValue = value.trim() === "" ? Number.NaN : Number(value);
  const higherBudget = Number.isFinite(numericValue) &&
    numericValue > WEBHOOK_LIMITS.dailyDeliveries;
  const percentage = overview.dailyLimit > 0
    ? Math.min(100, overview.deliveriesToday / overview.dailyLimit * 100)
    : overview.deliveriesToday > 0 ? 100 : 0;

  const save = async () => {
    setBusy(true);
    try {
      const result = await requestJson("settings", {
        body: JSON.stringify({
          dailyDeliveryLimit: numericValue,
          highCostAcknowledged: acknowledged,
        }),
        method: "PATCH",
      });
      onUpdate(result.settings.dailyDeliveryLimit);
      setOpen(false);
      showToast("1 日あたりの配信予算を更新しました。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <p className="text-sm text-muted-foreground">1 日あたりの配信予算</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">
        {overview.deliveriesToday.toLocaleString("en-US")} / {overview.dailyLimit.toLocaleString("en-US")} 使用済み
      </p>
      <div
        aria-label="1 日あたりの配信予算の使用量"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(percentage)}
        aria-valuetext={`${overview.deliveriesToday.toLocaleString("en-US")} / ${overview.dailyLimit.toLocaleString("en-US")} 使用済み`}
        className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div className="h-full rounded-full bg-brand-light" style={{width: `${percentage}%`}} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {remaining.toLocaleString("en-US")} 件利用可能 · 00:00 UTC にリセット
      </p>
      <Dialog onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setValue(String(overview.dailyLimit));
          setAcknowledged(false);
        }
      }} open={open}>
        <DialogTrigger render={<Button className="mt-3" size="sm" type="button" variant="outline" />}>
          予算を変更
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>1 日あたりの配信予算を変更</DialogTitle>
            <DialogDescription>
              この所有者管理の安全策は、UTC 日ごとに新たに予約される配信数を制限します。microfeed の料金プランではなく、変更は即時反映されます。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="flex flex-wrap gap-2">
              {[0, 1_000, 10_000, 100_000].map((preset) => (
                <Button key={preset} onClick={() => setValue(String(preset))} size="sm" type="button" variant={value === String(preset) ? "default" : "outline"}>
                  {preset.toLocaleString("en-US")}
                </Button>
              ))}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="webhook-daily-budget">1 UTC 日あたりの配信数</Label>
              <Input id="webhook-daily-budget" max={WEBHOOK_LIMITS.maximumDailyDeliveries} min={0} onChange={(event) => {
                setValue(event.target.value);
                setAcknowledged(false);
              }} step={1} type="number" value={value} />
              <p className="text-xs text-muted-foreground">
                0 を選択すると新規予約を停止します。すでにキューに入っている配信と試行は続行されます。上限: {WEBHOOK_LIMITS.maximumDailyDeliveries.toLocaleString("en-US")}。
              </p>
            </div>
            {Number.isFinite(numericValue) && numericValue >= 0 && (
              <div className="rounded-xl bg-muted p-4 text-sm leading-6">
                <p>予想される通常の Queue 操作数: 予算を全額使用する 1 日あたり約 {(numericValue * 3).toLocaleString("en-US")} 回です。</p>
                <p>6 回の試行を行った場合の最悪値: 最大 {(numericValue * 8).toLocaleString("en-US")} 回です。</p>
              </div>
            )}
            {higherBudget && (
              <label className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/8 p-4 text-sm leading-6">
                <input checked={acknowledged} className="mt-1" onChange={(event) => setAcknowledged(event.target.checked)} type="checkbox" />
                <span>
                  Cloudflare Queue の無料枠はアカウント全体で共有され、再試行により操作数が増え、Worker の実行は別途課金され、この高い予算によって料金が発生する可能性があることを理解しています。
                </span>
              </label>
            )}
            <p className="text-xs text-muted-foreground">
              予算を本日の使用量未満に下げると、予算を上げるか 00:00 UTC にリセットされるまで、利用可能数は 0 になります。
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              現在 Cloudflare の Workers Free には 1 日あたり 10,000 回の Queue 操作が含まれています。Workers Paid では 1 か月あたり 1,000,000 回が含まれ、以降は 100 万回あたり $0.40 で課金されます。無料枠はアカウント全体で共有され、Worker の実行は別途であり、料金は変更される可能性があります。
            </p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || !Number.isInteger(numericValue) || numericValue < 0 || numericValue > WEBHOOK_LIMITS.maximumDailyDeliveries || higherBudget && !acknowledged} onClick={() => void save()} type="button">
                予算を保存
              </Button>
              <a className="inline-flex items-center gap-1.5 px-2 text-sm font-medium underline underline-offset-4" href="https://developers.cloudflare.com/queues/platform/pricing/" rel="noreferrer" target="_blank">
                現在の Queue 料金 <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WebhookEnablementDialog({
  agentPrompt,
  command,
  disableCommand,
  deploymentLabel,
  enabled,
  endpointUrl,
  infrastructureState,
  localDevelopment,
  onCopy,
}: {
  agentPrompt: string;
  command: string;
  disableCommand: string;
  deploymentLabel: "Preview" | "Production";
  enabled: boolean;
  endpointUrl: string;
  infrastructureState: WebhookOverview["infrastructureState"];
  localDevelopment: boolean;
  onCopy: (value: string, label: string) => Promise<void>;
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="sm" type="button" variant="outline" />}>
        {localDevelopment
          ? "ローカル シミュレーションの仕組み"
          : enabled
          ? "Webhook の有効化と停止"
          : infrastructureState === "disabled"
          ? `${deploymentLabel} 環境の Webhook を再度有効化`
          : `${deploymentLabel} 環境の Webhook を有効化`}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>ローカル シミュレーションとデプロイ済み Webhook の有効化</DialogTitle>
          <DialogDescription>
            ローカル開発は無料で自動的に行われます。Cloudflare へのデプロイはアカウントのリソースと使用量を変更するため、明示的に行う必要があります。
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 text-sm leading-6">
          <div className="rounded-xl border p-4">
            <p className="font-medium">ローカル開発</p>
            <p className="mt-1 text-muted-foreground">
              通常の <code>{managementCommand("dev")}</code> は、分離された D1 データベースとローカル シークレットで Wrangler のローカル Queue シミュレーションを実行します。Cloudflare の権限、リソース、デプロイ、支払いは不要です。
              <code> {managementCommand("dev --disable-webhooks")}</code> を使用すると、デプロイ済みサイトを変更せずに、その実行だけ Queue と Cron のシミュレーションを省略できます。
            </p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="font-medium">プレビュー環境と本番環境</p>
            <p className="mt-1 text-muted-foreground">
              明示的なデプロイオプションは Queue の認可を要求し、専用 Queue と Worker のバインディングを作成し、1 時間ごとの調整トリガーを有効化し、エンドポイント シークレットの暗号化キーを作成します。同じトリガーが 00:00 UTC に 1 日 1 回の保持期間クリーンアップを実行します。削除されていないエンドポイントが 1 つも設定されていない場合、D1 の存在確認を 1 回だけ行い、調整、クリーンアップ、Queue の使用なしで終了します。Queue の操作は Cloudflare アカウントの無料枠を共有し、Worker の実行は別途課金されます。Webhook を使用しないサイトではこれらのリソースをプロビジョニングしないでください。以前に無効化した環境を再び有効化すると、同じ Queue と暗号化シークレットが再利用されます。
            </p>
            <p className="mt-3 font-medium">手動で実行する</p>
            <QuickstartCommand copyLabel="デプロイコマンド" onCopy={onCopy} value={command} />
            <p className="mt-3 font-medium">コーディングエージェントに依頼する</p>
            <p className="mt-1 text-muted-foreground">
              信頼できる microfeed のチェックアウトで、このプロンプトをローカルのコーディングエージェントに渡してください。同じプロジェクト管理のデプロイフローに従います。
            </p>
            <QuickstartCommand copyLabel="コーディングエージェント用プロンプト" onCopy={onCopy} value={agentPrompt} />
          </div>
          <div className="rounded-xl border p-4">
            <p className="font-medium">Webhook 配信を停止する</p>
            <p className="mt-1 text-muted-foreground">
              Webhook インフラを無効化すると、専用 Queue を一時停止して消去し、保留中の配信をキャンセルし、Worker のバインディング、コンシューマー、Cron トリガーを削除します。エンドポイント設定、配信履歴、Queue の識別情報、暗号化シークレットは後で再び有効化できるよう保持されます。これは <a className="font-medium text-foreground underline underline-offset-4" href={endpointUrl}>Webhooks → エンドポイント</a> で個々のエンドポイントを無効化することとは異なります。
            </p>
            {!localDevelopment && (
              <QuickstartCommand copyLabel="無効化コマンド" onCopy={onCopy} value={disableCommand} />
            )}
          </div>
          {localDevelopment && (
            <p className="rounded-xl bg-emerald-500/10 p-4">
              ループバックでホストされている管理画面を表示しているため、Webhook の Queue の動作は現在ローカルでシミュレーションされています。
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
