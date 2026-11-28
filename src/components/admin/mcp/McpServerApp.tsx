import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Switch} from "@/components/ui/switch";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {showToast} from "@/client/ToastUtils";
import {adminUrl} from "@/shared/AdminPath";
import type {McpSettings} from "@/shared/Mcp";

interface Props {
  initialSettings: McpSettings;
  endpoint: string;
  adminPath: string;
  enablementError: string | null;
}

export default function McpServerApp({initialSettings, endpoint, adminPath, enablementError}: Props) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async (enabled: boolean) => {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(adminUrl("ajax/mcp/settings", adminPath), {
        method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({enabled}),
      });
      const data = await response.json() as {settings?: McpSettings; error?: string};
      if (!response.ok || !data.settings) throw new Error(data.error ?? "MCP 設定を更新できませんでした。");
      setSettings(data.settings);
      showToast(enabled ? "MCP サーバーを有効化しました。" : "MCP サーバーを無効化しました。", "success");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "MCP 設定を更新できませんでした。");
    } finally { setSaving(false); }
  };
  return <div className="grid gap-6">
    <Card>
      <CardHeader><CardTitle>MCP サーバー</CardTitle></CardHeader>
      <CardContent className="grid gap-5">
        <div className="flex items-start justify-between gap-5">
          <div><label className="font-medium" htmlFor="enable-mcp">MCP サーバーを有効化</label>
            <p className="mt-1 text-sm text-muted-foreground">サインインして権限を承認した後、AI アプリがこの microfeed を読み取り・管理できるようにします。この設定は REST API アクセスとは独立しています。</p>
          </div>
          <Switch id="enable-mcp" checked={settings.enabled} disabled={saving || Boolean(enablementError && !settings.enabled)} onCheckedChange={enabled => void save(enabled)} />
        </div>
        {enablementError && <p className="text-sm text-muted-foreground">{enablementError}</p>}
        <p className="text-sm">ステータス: <strong>{settings.enabled ? "有効" : "無効"}</strong></p>
        <div><p className="mb-2 text-sm font-medium">サーバー URL</p><div className="flex flex-wrap items-center gap-3">
          <code className="min-w-0 break-all rounded-md bg-muted px-3 py-2 text-sm">{endpoint}</code>
          <Button type="button" variant="outline" onClick={() => void navigator.clipboard.writeText(endpoint).then(() => showToast("サーバー URL をコピーしました。", "success"), () => setError("URL をコピーできませんでした。選択して手動でコピーしてください。"))}>URL をコピー</Button>
        </div></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
    <Card><CardHeader><CardTitle>アプリを接続する</CardTitle></CardHeader><CardContent className="grid gap-4 text-sm leading-6">
      <ol className="list-decimal space-y-2 pl-5"><li>MCP サーバーを有効化します。</li><li>Streamable HTTP を使用して、サーバー URL をデスクトップまたはホスティング型の AI アプリに追加します。</li><li>ブラウザーでこの microfeed にサインインし、[許可] を選ぶ前に権限を確認します。</li></ol>
      <p>新しい接続は読み取りと書き込みのアクセスを要求し、承認後にアプリが記事を作成できるようにします。読み取り権限ではコンテンツの検索ができます。書き込み権限には、記事、Pages、タグ、Site Files の作成、公開、更新、削除が含まれます。メディアツールはアップロードを準備し、実際のバイトのアップロードはアプリが個別に行います。</p>
      <p>接続の管理と取り消しは <a className="underline underline-offset-4" href={adminUrl("account", adminPath)}>アカウント設定 → アプリアクセス</a> で行えます。MCP サーバーをオフにすると、MCP リクエストは即時にブロックされます。</p>
      <p>他のブラウザーオリジンにあるアプリからの直接呼び出しはブロックされます。ダッシュボードの WebMCP ツールは別個のものです。</p>
      <a className="underline underline-offset-4" href="https://docs.microfeed.org/automation/mcp/" target="_blank" rel="noopener noreferrer">MCP 接続ガイド</a>
    </CardContent></Card>
  </div>;
}
