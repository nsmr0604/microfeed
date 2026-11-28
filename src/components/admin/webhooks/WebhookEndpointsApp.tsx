import {
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  LockKeyholeIcon,
  RefreshCwIcon,
} from "lucide-react";
import {useState} from "react";

import AdminSectionCard from "@/components/admin/shared/AdminSectionCard";
import {Button} from "@/components/ui/button";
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
import {Switch} from "@/components/ui/switch";
import {showToast} from "@/client/ToastUtils";
import type {WebhookEndpointSummary} from "@/shared/Webhooks";
import {adminUrl, browserAdminPath} from "@/shared/AdminPath";
import {WEBHOOK_QUICKSTART_ENDPOINT_URL} from "@/shared/WebhookQuickstarts";
import {WEBHOOK_EVENT_TYPES, WEBHOOK_LIMITS, type WebhookEventType} from "@/shared/Webhooks";

interface Props {
  enabled: boolean;
  initialQuickstart?: boolean;
  initialEndpoints: WebhookEndpointSummary[];
}

interface FormValue {
  events: WebhookEventType[];
  name: string;
  url: string;
}

const selectableEvents = WEBHOOK_EVENT_TYPES.filter((event) => event !== "webhook.test");
const emptyForm: FormValue = {events: ["item.published"], name: "", url: ""};

function ajax(path: string): string {
  return adminUrl(`ajax/webhooks/${path}`, browserAdminPath());
}

async function requestJson(path: string, init?: RequestInit): Promise<any> {
  const response = await fetch(ajax(path), {
    ...init,
    headers: {"content-type": "application/json", ...init?.headers},
  });
  const payload = await response.json().catch(() => ({})) as {error?: string};
  if (!response.ok) throw new Error(payload.error ?? "Webhook リクエストに失敗しました。");
  return payload;
}

export default function WebhookEndpointsApp({
  enabled,
  initialEndpoints,
  initialQuickstart = false,
}: Props) {
  const [endpoints, setEndpoints] = useState(initialEndpoints);
  const [form, setForm] = useState<FormValue>(() => ({
    ...emptyForm,
    url: initialQuickstart ? WEBHOOK_QUICKSTART_ENDPOINT_URL : "",
  }));
  const [editingId, setEditingId] = useState<string>();
  const [formOpen, setFormOpen] = useState(
    initialQuickstart && initialEndpoints.length > 0,
  );
  const [busy, setBusy] = useState(false);
  const [secretBusy, setSecretBusy] = useState(false);
  const [secretEndpoint, setSecretEndpoint] = useState<WebhookEndpointSummary>();
  const [secretValue, setSecretValue] = useState<string>();
  const [secretVisible, setSecretVisible] = useState(false);

  const slotDescription = `${WEBHOOK_LIMITS.endpointCount} 件中 ${endpoints.length} 件のエンドポイント枠を使用中です。無効および自動一時停止のエンドポイントも、削除するまで枠に含まれます。`;
  const closeForm = () => {
    setFormOpen(false);
    setEditingId(undefined);
    setForm(emptyForm);
  };
  const openCreate = () => {
    setEditingId(undefined);
    setForm(emptyForm);
    setFormOpen(true);
  };
  const openEdit = (endpoint: WebhookEndpointSummary) => {
    setEditingId(endpoint.id);
    setForm({events: endpoint.events, name: endpoint.name, url: endpoint.url});
    setFormOpen(true);
  };
  const openSecret = (
    endpoint: WebhookEndpointSummary,
    secret?: string,
  ) => {
    setSecretEndpoint(endpoint);
    setSecretValue(secret);
    setSecretVisible(Boolean(secret));
  };
  const closeSecret = () => {
    if (secretBusy) return;
    setSecretEndpoint(undefined);
    setSecretValue(undefined);
    setSecretVisible(false);
  };

  const refresh = async () => {
    setEndpoints(await requestJson("endpoints"));
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await requestJson(
        editingId ? `endpoints/${editingId}` : "endpoints",
        {body: JSON.stringify(form), method: editingId ? "PUT" : "POST"},
      );
      await refresh();
      showToast(editingId ? "Webhook エンドポイントを更新しました。" : "Webhook エンドポイントを作成しました。", "success");
      closeForm();
      if (result.secret && result.endpoint) {
        openSecret(result.endpoint, result.secret);
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error), "error");
    } finally {
      setBusy(false);
    }
  };
  const action = async (endpoint: WebhookEndpointSummary, actionName: string) => {
    if (actionName === "delete" && !window.confirm(`${endpoint.name} を削除しますか？ 保留中の配信はキャンセルされます。`)) return;
    setBusy(true);
    try {
      const method = actionName === "delete" ? "DELETE" : "POST";
      await requestJson(
        `endpoints/${endpoint.id}${actionName === "delete" ? "" : `/${actionName}`}`,
        {body: method === "POST" ? "{}" : undefined, method},
      );
      await refresh();
      showToast(actionName === "test" ? "テスト配信をキューに追加しました。" : `エンドポイントの ${actionName} 処理が完了しました。`, "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error), "error");
    } finally {
      setBusy(false);
    }
  };
  const setStatus = async (
    endpoint: WebhookEndpointSummary,
    active: boolean,
  ) => {
    setBusy(true);
    try {
      await requestJson(`endpoints/${endpoint.id}`, {
        body: JSON.stringify({status: active ? "active" : "disabled"}),
        method: "PUT",
      });
      await refresh();
      showToast(active ? "エンドポイントを有効化しました。" : "エンドポイントを無効化しました。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error), "error");
    } finally {
      setBusy(false);
    }
  };
  const openTest = (endpoint: WebhookEndpointSummary) => {
    const query = new URLSearchParams({
      endpoint: endpoint.id,
      event: "webhook.test",
    });
    window.location.assign(
      `${adminUrl("webhooks/events", browserAdminPath())}?${query}`,
    );
  };
  const toggleSecret = async () => {
    if (!secretEndpoint) return;
    if (secretVisible) {
      setSecretVisible(false);
      return;
    }
    if (secretValue) {
      setSecretVisible(true);
      return;
    }
    setSecretBusy(true);
    try {
      const result = await requestJson(
        `endpoints/${secretEndpoint.id}/secret`,
      );
      setSecretValue(result.secret);
      setSecretVisible(true);
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error), "error");
    } finally {
      setSecretBusy(false);
    }
  };
  const copySecret = async () => {
    if (!secretValue) return;
    await navigator.clipboard.writeText(secretValue);
    showToast("署名シークレットをコピーしました。", "success");
  };
  const rotateSecret = async () => {
    if (!secretEndpoint || !window.confirm(
      `「${secretEndpoint.name}」の署名シークレットをローテーションしますか？ 現在のシークレットはレシーバーを更新できるよう 24 時間有効なままです。`,
    )) return;
    setSecretBusy(true);
    try {
      const result = await requestJson(
        `endpoints/${secretEndpoint.id}/rotate`,
        {body: "{}", method: "POST"},
      );
      if (!result.secret || !result.endpoint) {
        throw new Error("ローテーション後の署名シークレットが返されませんでした。");
      }
      setSecretEndpoint(result.endpoint);
      setSecretValue(result.secret);
      setSecretVisible(true);
      await refresh();
      showToast(
        "署名シークレットをローテーションしました。以前のシークレットは 24 時間有効です。",
        "success",
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error), "error");
    } finally {
      setSecretBusy(false);
    }
  };

  return (
    <div className="grid gap-6">
      <Dialog
        onOpenChange={(open) => {
          if (!open) closeSecret();
        }}
        open={Boolean(secretEndpoint)}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LockKeyholeIcon aria-hidden="true" className="size-4" />
              署名シークレット
            </DialogTitle>
            <DialogDescription>
              このエンドポイント固有のシークレットを使用して、Webhook イベントが microfeed からのものであることを検証します。ここで表示またはローテーションできます。
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-w-0 items-center gap-1 rounded-lg bg-muted p-2">
            <code className="min-w-0 flex-1 overflow-x-auto px-2 py-1 text-sm">
              {secretVisible && secretValue
                ? secretValue
                : `whsec_${"•".repeat(24)}`}
            </code>
            <Button
              aria-label={secretVisible ? "署名シークレットを非表示" : "署名シークレットを表示"}
              disabled={secretBusy}
              onClick={() => void toggleSecret()}
              size="icon-sm"
              title={secretVisible ? "署名シークレットを非表示" : "署名シークレットを表示"}
              type="button"
              variant="ghost"
            >
              {secretVisible ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
            </Button>
            <Button
              aria-label="署名シークレットをコピー"
              disabled={secretBusy || !secretValue}
              onClick={() => void copySecret()}
              size="icon-sm"
              title="署名シークレットをコピー"
              type="button"
              variant="ghost"
            >
              <CopyIcon aria-hidden="true" />
            </Button>
          </div>
          <p className="text-sm leading-6 text-muted-foreground">
            <code>MICROFEED_WEBHOOK_SECRET</code> に保存し、ソースコードやエンドポイント URL には絶対に含めないでください。署名自体が認証手段であり、別のパスコードや Bearer トークンは不要です。
          </p>
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/8 p-3 text-sm leading-6">
            ローテーションすると新しいシークレットが即時に作成されます。以前のシークレットは配信を中断せずにレシーバーを更新できるよう 24 時間有効です。
          </div>
          <DialogFooter>
            <Button
              disabled={secretBusy}
              onClick={() => void rotateSecret()}
              type="button"
              variant="outline"
            >
              <RefreshCwIcon aria-hidden="true" />
              署名シークレットをローテーション
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {endpoints.length === 0 && (
        <AdminSectionCard description={slotDescription} title="エンドポイントを追加">
          <EndpointForm
            busy={busy}
            editing={false}
            enabled={enabled}
            endpointCount={endpoints.length}
            form={form}
            onChange={setForm}
            onSubmit={submit}
          />
        </AdminSectionCard>
      )}

      {endpoints.length > 0 && (
        <Dialog
          onOpenChange={(open) => {
            if (!open && busy) return;
            if (open) setFormOpen(true);
            else closeForm();
          }}
          open={formOpen}
        >
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl lg:max-w-3xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "エンドポイントを編集" : "エンドポイントを追加"}</DialogTitle>
              <DialogDescription>{slotDescription}</DialogDescription>
            </DialogHeader>
            <EndpointForm
              busy={busy}
              editing={Boolean(editingId)}
              enabled={enabled}
              endpointCount={endpoints.length}
              form={form}
              onCancel={closeForm}
              onChange={setForm}
              onSubmit={submit}
            />
          </DialogContent>
        </Dialog>
      )}

      <AdminSectionCard
        action={endpoints.length > 0 ? (
          <Button
            disabled={busy || !enabled || endpoints.length >= WEBHOOK_LIMITS.endpointCount}
            onClick={openCreate}
            size="sm"
            type="button"
          >
            エンドポイントを追加
          </Button>
        ) : undefined}
        description={endpoints.length > 0
          ? <>{slotDescription} テストと再配信は 1 日あたりの配信予算に含まれます。</>
          : "テストと再配信は 1 日あたりの配信予算に含まれます。"}
        title="設定済みのエンドポイント"
      >
        {endpoints.length === 0 ? (
          <p className="text-sm text-muted-foreground">Webhook エンドポイントはまだ作成されていません。</p>
        ) : (
          <ul className="grid gap-4">
            {endpoints.map((endpoint) => (
              <li className="rounded-xl border p-4" key={endpoint.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{endpoint.name}</h3>
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={`${endpoint.name} のエンドポイント状態`}
                          checked={endpoint.status === "active"}
                          disabled={busy || endpoint.status === "auto_paused"}
                          id={`webhook-endpoint-status-${endpoint.id}`}
                          onCheckedChange={(checked) => void setStatus(endpoint, checked)}
                        />
                        <Label
                          className={endpoint.status === "auto_paused"
                            ? "text-amber-700 dark:text-amber-300"
                            : endpoint.status === "active"
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-muted-foreground"}
                          htmlFor={`webhook-endpoint-status-${endpoint.id}`}
                        >
                          {endpoint.status === "auto_paused"
                            ? "自動一時停止"
                            : endpoint.status === "active"
                            ? "有効"
                            : "無効"}
                        </Label>
                      </div>
                    </div>
                    <p className="mt-1 break-all text-sm text-muted-foreground">{endpoint.url}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{endpoint.events.join(", ")} · {endpoint.consecutiveTerminalFailures} 回連続の最終失敗</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} onClick={() => openEdit(endpoint)} size="sm" type="button" variant="outline">編集</Button>
                    <Button disabled={busy || endpoint.status === "disabled"} onClick={() => openTest(endpoint)} size="sm" type="button" variant="outline">テスト</Button>
                    <Button disabled={busy} onClick={() => openSecret(endpoint)} size="sm" type="button" variant="outline">署名シークレット</Button>
                    {endpoint.status === "auto_paused" ? (
                      <Button disabled={busy || !endpoint.resumeTestedAt} onClick={() => action(endpoint, "resume")} size="sm" type="button">再開</Button>
                    ) : null}
                    <Button disabled={busy} onClick={() => action(endpoint, "delete")} size="sm" type="button" variant="destructive">削除</Button>
                  </div>
                </div>
                {endpoint.status === "auto_paused" && <p className="mt-3 rounded-lg bg-amber-500/10 p-3 text-sm">このエンドポイントは 10 回連続で最終失敗したため一時停止しました。テストを成功させた後、明示的に再開してください。</p>}
              </li>
            ))}
          </ul>
        )}
      </AdminSectionCard>
    </div>
  );
}

function EndpointForm({
  busy,
  editing,
  enabled,
  endpointCount,
  form,
  onCancel,
  onChange,
  onSubmit,
}: {
  busy: boolean;
  editing: boolean;
  enabled: boolean;
  endpointCount: number;
  form: FormValue;
  onCancel?: () => void;
  onChange: (form: FormValue) => void;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <form className="grid gap-5" onSubmit={onSubmit}>
      <div className="grid gap-2">
        <Label htmlFor="webhook-name">名前</Label>
        <Input id="webhook-name" maxLength={80} onChange={(event) => onChange({...form, name: event.target.value})} required value={form.name} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="webhook-url">エンドポイント URL</Label>
        <Input id="webhook-url" onChange={(event) => onChange({...form, url: event.target.value})} placeholder="https://automation.example.com/webhook" required type="url" value={form.url} />
        <p className="text-xs text-muted-foreground">デプロイ時は HTTPS が必要です。ローカル開発では http://127.0.0.1:&lt;port&gt;/webhook が許可されます。</p>
      </div>
      {!editing && (
        <div className="rounded-xl bg-muted p-4 text-sm leading-6">
          <p className="font-medium">認証</p>
          <p className="mt-1 text-muted-foreground">
            microfeed はこのエンドポイントに対して固有の Standard Webhooks 署名シークレットを 1 つ生成します。レシーバーはそのシークレットを使用して、生のリクエスト本体、配信 ID、タイムスタンプ、署名を検証します。後でエンドポイントの
            <strong>署名シークレット</strong> ダイアログで表示またはローテーションできます。
            <code>MICROFEED_WEBHOOK_SECRET</code> に設定してください。パスコード、Bearer トークン、URL の認証情報、カスタム認証ヘッダーは追加しないでください。
          </p>
        </div>
      )}
      <fieldset>
        <legend className="text-sm font-medium">購読イベント</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {selectableEvents.map((eventType) => (
            <label className="flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-sm" key={eventType}>
              <input
                checked={form.events.includes(eventType)}
                onChange={(event) => onChange({...form, events: event.target.checked ? [...form.events, eventType] : form.events.filter((value) => value !== eventType)})}
                type="checkbox"
              />
              <code>{eventType}</code>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !enabled || endpointCount >= WEBHOOK_LIMITS.endpointCount && !editing} type="submit">{editing ? "エンドポイントを保存" : "エンドポイントを作成"}</Button>
        {onCancel && <Button disabled={busy} onClick={onCancel} type="button" variant="outline">キャンセル</Button>}
      </div>
    </form>
  );
}
