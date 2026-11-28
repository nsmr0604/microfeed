import {
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import {useState} from "react";

import AdminSwitch from "@/components/admin/shared/AdminSwitch";
import {Button} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {showToast} from "@/client/ToastUtils";
import {
  API_KEY_SCOPES,
  type ApiAccessSettings,
  type ApiKeyRecord,
  type ApiKeyScope,
  updateApiAccessEnabled,
} from "@/shared/Api";
import {API_BASE_PATH} from "@/shared/ApiVersion";
import {ADMIN_URLS} from "@/shared/StringUtils";

interface Props {
  initialApiKeys: ApiKeyRecord[];
  initialSettings: ApiAccessSettings;
}

async function responseJson<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({})) as T & {error?: string};
  if (!response.ok) {
    throw new Error(body.error ?? "リクエストに失敗しました。");
  }
  return body;
}

function maskedApiKey(apiKey: string): string {
  return `${apiKey.slice(0, 3)}${"•".repeat(18)}${apiKey.slice(-6)}`;
}

export function shouldShowApiAccessControls(
  settings: ApiAccessSettings,
): boolean {
  return !settings.enabled;
}

export default function ApiAuthenticationApp({
  initialApiKeys,
  initialSettings,
}: Props) {
  const [apiKeys, setApiKeys] = useState(initialApiKeys);
  const [settings, setSettings] = useState(initialSettings);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<ApiKeyScope[]>(["content:read"]);
  const [createSettings, setCreateSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const openCreate = () => {
    setName("");
    setScopes(["content:read"]);
    setCreateSettings(settings);
    setCreateOpen(true);
  };

  const create = async () => {
    if (!createSettings.enabled) return;
    setSaving(true);
    try {
      const result = await responseJson<{
        apiKey: ApiKeyRecord;
        settings: ApiAccessSettings;
      }>(await fetch(ADMIN_URLS.ajaxApiKeys(), {
        body: JSON.stringify({name, scopes, settings: createSettings}),
        headers: {"content-type": "application/json"},
        method: "POST",
      }));
      setApiKeys((current) => [result.apiKey, ...current]);
      setSettings(result.settings);
      setRevealed((current) => new Set(current).add(result.apiKey.id));
      setCreateOpen(false);
      showToast("API キーを作成しました。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "API キーの作成に失敗しました。", "error");
    } finally {
      setSaving(false);
    }
  };

  const replaceApiKey = (next: ApiKeyRecord) => {
    setApiKeys((current) => current.map((entry) =>
      entry.id === next.id ? next : entry
    ));
  };

  const rename = async (apiKey: ApiKeyRecord) => {
    const nextName = window.prompt("この API キーの名前を入力してください", apiKey.name)?.trim();
    if (!nextName || nextName === apiKey.name) return;
    try {
      const result = await responseJson<{apiKey: ApiKeyRecord}>(
        await fetch(ADMIN_URLS.ajaxApiKey(apiKey.id), {
          body: JSON.stringify({name: nextName}),
          headers: {"content-type": "application/json"},
          method: "PATCH",
        }),
      );
      replaceApiKey(result.apiKey);
      showToast("API キーの名前を変更しました。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "API キーの名前変更に失敗しました。", "error");
    }
  };

  const rotate = async (apiKey: ApiKeyRecord) => {
    if (!window.confirm(
      `「${apiKey.name}」をローテーションしますか？ この API キーを使用している既存の連携は直ちに動作しなくなります。`,
    )) return;
    try {
      const result = await responseJson<{apiKey: ApiKeyRecord}>(
        await fetch(ADMIN_URLS.ajaxRotateApiKey(apiKey.id), {method: "POST"}),
      );
      replaceApiKey(result.apiKey);
      setRevealed((current) => new Set(current).add(apiKey.id));
      showToast("API キーをローテーションしました。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "API キーのローテーションに失敗しました。", "error");
    }
  };

  const revoke = async (apiKey: ApiKeyRecord) => {
    if (!window.confirm(
      `「${apiKey.name}」を無効化しますか？ この操作は取り消せず、この API キーを使用している連携は直ちに動作しなくなります。`,
    )) return;
    try {
      await responseJson<Record<string, never>>(
        await fetch(ADMIN_URLS.ajaxApiKey(apiKey.id), {method: "DELETE"}),
      );
      setApiKeys((current) => current.filter(({id}) => id !== apiKey.id));
      showToast("API キーを無効化しました。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "API キーの無効化に失敗しました。", "error");
    }
  };

  const copy = async (apiKey: string) => {
    await navigator.clipboard.writeText(apiKey);
    showToast("API キーをコピーしました。", "success");
  };

  return (
    <>
      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle>API キー</CardTitle>
              <CardDescription className="mt-1">
                連携ごとに名前付きの API キーを個別に作成すると、それぞれを独立してローテーションまたは無効化できます。
              </CardDescription>
            </div>
            <Button onClick={openCreate} type="button">
              <PlusIcon aria-hidden="true" />
              API キーを作成
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {apiKeys.length ? (
            <ul className="divide-y">
              {apiKeys.map((apiKey) => {
                const visible = revealed.has(apiKey.id);
                return (
                  <li className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center" key={apiKey.id}>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <KeyRoundIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                        <h2 className="truncate font-medium">{apiKey.name}</h2>
                      </div>
                      <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
                        <code className="max-w-full overflow-x-auto rounded-md bg-muted px-2 py-1 text-xs">
                          {visible ? apiKey.apiKey : maskedApiKey(apiKey.apiKey)}
                        </code>
                        <Button
                          aria-label={visible ? "API キーを非表示" : "API キーを表示"}
                          onClick={() => setRevealed((current) => {
                            const next = new Set(current);
                            if (next.has(apiKey.id)) next.delete(apiKey.id);
                            else next.add(apiKey.id);
                            return next;
                          })}
                          size="icon-sm"
                          type="button"
                          variant="ghost"
                        >
                          {visible ? <EyeOffIcon /> : <EyeIcon />}
                        </Button>
                        <Button aria-label="API キーをコピー" onClick={() => copy(apiKey.apiKey)} size="icon-sm" type="button" variant="ghost">
                          <CopyIcon />
                        </Button>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {apiKey.scopes.includes("content:write") ? "読み取りと書き込み" : "読み取りのみ"}
                        {" · "}作成日時 {new Date(apiKey.createdAtMs).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => rename(apiKey)} size="sm" type="button" variant="outline"><PencilIcon />名前変更</Button>
                      <Button onClick={() => rotate(apiKey)} size="sm" type="button" variant="outline"><RefreshCwIcon />ローテーション</Button>
                      <Button className="text-destructive hover:text-destructive" onClick={() => revoke(apiKey)} size="sm" type="button" variant="outline"><Trash2Icon />無効化</Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-10 text-center">
              <KeyRoundIcon aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-3 font-medium">API キーはまだありません。</p>
              <p className="mt-1 text-sm text-muted-foreground">連携を接続したり API Explorer を使用したりするには、API キーを作成してください。</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>API キーを作成</DialogTitle>
            <DialogDescription>
              この API キーを使用する連携が分かる名前を付けください。
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="api-key-name">名前</Label>
            <Input
              aria-describedby="api-key-name-examples"
              autoFocus
              className="mt-2"
              id="api-key-name"
              maxLength={80}
              placeholder="例: 公開の自動化"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <p
              className="mt-2 text-xs text-muted-foreground"
              id="api-key-name-examples"
            >
              例: 公開の自動化、AI コーディングエージェント、モバイルアプリ、コンテンツのバックアップなど。
            </p>
          </div>
          <fieldset>
            <legend className="text-sm font-medium">権限</legend>
            <div className="mt-2 grid gap-2 rounded-lg border p-3">
              {API_KEY_SCOPES.map((scope) => (
                <label className="flex items-start gap-3" key={scope}>
                  <input
                    checked={scopes.includes(scope)}
                    className="mt-1 size-4"
                    onChange={(event) => setScopes((current) =>
                      event.target.checked
                        ? [...new Set([...current, scope])]
                        : current.filter((value) => value !== scope)
                    )}
                    type="checkbox"
                  />
                  <span>
                    <span className="block text-sm font-medium">
                      {scope === "content:read" ? "コンテンツの読み取り" : "コンテンツの書き込み"}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {scope === "content:read"
                        ? "フィード、記事、Pages、Site Files、検索を読み取ります。"
                        : "コンテンツの作成、更新、公開、削除、およびアップロードの準備を行います。"}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {!scopes.length && (
              <p className="mt-2 text-xs text-destructive">
                権限を少なくとも 1 つ選択してください。
              </p>
            )}
          </fieldset>
          {shouldShowApiAccessControls(settings) && (
            <div className="grid gap-4 rounded-xl border bg-muted/30 p-4">
              <div>
                <AdminSwitch
                  checked={createSettings.enabled}
                  disabled={saving}
                  label="API アクセスを有効化"
                  onCheckedChange={(enabled) => setCreateSettings((current) =>
                    updateApiAccessEnabled(current, enabled)
                  )}
                />
                {!createSettings.enabled && (
                  <p className="mt-2 text-xs text-destructive">
                    API キーを作成するには、まず API アクセスを有効化する必要があります。
                  </p>
                )}
              </div>
              <div>
                <AdminSwitch
                  checked={createSettings.publicDocsEnabled}
                  disabled={saving}
                  label="API ドキュメントを公開"
                  onCheckedChange={(publicDocsEnabled) =>
                    setCreateSettings((current) =>
                      ({...current, publicDocsEnabled})
                    )}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  任意ですが、AI エージェントのワークフローで
                  {" "}<code>{API_BASE_PATH}llms-full.txt</code> を使用する場合は有効にすることをおすすめします。
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button disabled={saving} onClick={() => setCreateOpen(false)} type="button" variant="outline">キャンセル</Button>
            <Button disabled={saving || !createSettings.enabled || !name.trim() || !scopes.length} onClick={create} type="button">
              API キーを作成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
